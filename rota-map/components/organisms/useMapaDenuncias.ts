import { useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { Linking } from 'react-native';

import {
  MarcadorMapa,
  MensagemParaMapa,
  ZOOM_BAIRRO,
  ZOOM_CIDADE,
  gerarHtmlMapa,
  lerMensagemDoMapa,
} from './mapaHtml';
import { BAIRROS_CHAPECO, Coordenadas, centroDoBairro } from '@/constants/bairros';
import { Denuncia } from '@/constants/denuncias';

/** Gerado uma vez só: mudar o HTML recarregaria a página e o mapa voltaria ao zoom inicial. */
const HTML_MAPA = gerarHtmlMapa();

/** Uns 30 metros em graus: afasta marcadores empilhados sem tirá-los do quarteirão. */
const AFASTAMENTO = 0.0003;

/**
 * Converte as denúncias no formato do mapa.
 *
 * Denúncias novas nascem no centro do bairro, então várias podem cair no mesmo
 * ponto e ficar escondidas umas sob as outras. As repetidas são espalhadas numa
 * espiral curta. A conta parte da mais antiga para que a chegada de uma nova
 * não mude a posição das que já estavam no mapa.
 */
export function paraMarcadores(denuncias: Denuncia[]): MarcadorMapa[] {
  const repeticoes = new Map<string, number>();
  const posicoes = new Map<string, { latitude: number; longitude: number }>();

  for (const denuncia of [...denuncias].reverse()) {
    const { latitude, longitude } = denuncia.coordenadas;
    const chave = `${latitude},${longitude}`;
    const ordem = repeticoes.get(chave) ?? 0;
    repeticoes.set(chave, ordem + 1);
    const raio = AFASTAMENTO * Math.sqrt(ordem);
    // Ângulo de ouro: cada ponto novo cai no maior vão entre os anteriores.
    const angulo = ordem * 2.39996;
    posicoes.set(denuncia.id, {
      latitude: latitude + raio * Math.sin(angulo),
      longitude: longitude + raio * Math.cos(angulo),
    });
  }

  return denuncias.map((denuncia) => ({
    id: denuncia.id,
    problema: denuncia.problema,
    endereco: `${denuncia.rua}, ${denuncia.numero} — ${denuncia.bairro}`,
    status: denuncia.status,
    ...(posicoes.get(denuncia.id) ?? denuncia.coordenadas),
  }));
}

function ponto({ latitude, longitude }: Coordenadas): [number, number] {
  return [latitude, longitude];
}

/**
 * Para onde o mapa olha. Sem bairro, a cidade inteira (todos os bairros e todas
 * as denúncias). Com bairro, o centro dele mais as denúncias registradas nele:
 * enquadrar só o centro esconderia as que ficam na borda do bairro, e a
 * contagem da tela diria que existem sem que apareçam.
 */
export function enquadramento(denuncias: Denuncia[], bairro: string | null): MensagemParaMapa {
  if (!bairro) {
    return {
      tipo: 'enquadrar',
      pontos: [...BAIRROS_CHAPECO.map((item) => item.centro), ...denuncias.map((d) => d.coordenadas)].map(ponto),
      zoomMaximo: ZOOM_CIDADE,
    };
  }
  const doBairro = denuncias.filter((denuncia) => denuncia.bairro === bairro);
  return {
    tipo: 'enquadrar',
    pontos: [centroDoBairro(bairro), ...doBairro.map((d) => d.coordenadas)].map(ponto),
    zoomMaximo: ZOOM_BAIRRO,
  };
}

function juntarComE(itens: string[]) {
  return itens.length > 1 ? `${itens.slice(0, -1).join(', ')} e ${itens[itens.length - 1]}` : itens[0];
}

/**
 * Resumo do mapa para leitores de tela. Quem não enxerga os marcadores fica
 * sabendo quantas denúncias há e onde, sem precisar explorar a página do mapa.
 */
export function descreverMapa(denuncias: Denuncia[], bairro: string | null) {
  const total = denuncias.length;
  const foco = bairro ? ` Mapa aproximado no bairro ${bairro}.` : '';
  if (total === 0) return `Mapa de Chapecó, ainda sem denúncias registradas.${foco}`;

  const porBairro = new Map<string, number>();
  for (const denuncia of denuncias) {
    porBairro.set(denuncia.bairro, (porBairro.get(denuncia.bairro) ?? 0) + 1);
  }
  const bairros = [...porBairro].map(([nome, quantidade]) => `${nome} (${quantidade})`);

  return (
    `Mapa de Chapecó com ${total} ${total === 1 ? 'denúncia' : 'denúncias'}, ` +
    `${bairros.length === 1 ? 'no bairro' : 'nos bairros'} ${juntarComE(bairros)}.${foco}`
  );
}

type OpcoesMapa = {
  denuncias: Denuncia[];
  bairro: string | null;
  /**
   * Entrega uma mensagem à página (injectJavaScript na WebView, postMessage no
   * iframe). Precisa ser estável entre renderizações: se mudar, os efeitos
   * abaixo rodam de novo e o mapa perde o zoom de quem está olhando.
   */
  enviar: (mensagem: MensagemParaMapa) => void;
};

/**
 * O que as duas variantes do mapa têm em comum: o HTML, o resumo acessível, o
 * envio dos marcadores e do bairro e o tratamento do que a página responde.
 */
export function useMapaDenuncias({ denuncias, bairro, enviar }: OpcoesMapa) {
  const router = useRouter();
  /**
   * Quantas vezes a página avisou que está pronta. Zero: nada para quem mandar.
   * Conta em vez de ser booleano porque a página pode recarregar (o sistema
   * mata o processo da WebView, por exemplo) e precisa receber tudo de novo.
   */
  const [carregamentos, setCarregamentos] = useState(0);

  useEffect(() => {
    if (carregamentos === 0) return;
    enviar({ tipo: 'denuncias', marcadores: paraMarcadores(denuncias) });
  }, [carregamentos, denuncias, enviar]);

  useEffect(() => {
    if (carregamentos === 0) return;
    enviar(enquadramento(denuncias, bairro));
  }, [carregamentos, bairro, denuncias, enviar]);

  function receber(dado: unknown) {
    const mensagem = lerMensagemDoMapa(dado);
    if (!mensagem) return;

    if (mensagem.tipo === 'pronto') {
      setCarregamentos((anterior) => anterior + 1);
    } else if (mensagem.tipo === 'detalhes') {
      router.push({ pathname: '/denuncia/[id]', params: { id: mensagem.id } });
    } else {
      // Sem navegador disponível não há o que fazer; o mapa continua de pé.
      Linking.openURL(mensagem.url).catch(() => {});
    }
  }

  return { html: HTML_MAPA, descricao: descreverMapa(denuncias, bairro), receber };
}
