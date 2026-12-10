import { useEffect, useState } from 'react';
import { Linking, ViewStyle } from 'react-native';

import { MensagemParaSeletor, gerarHtmlSeletor, lerMensagemDoSeletor } from './seletorHtml';
import { Coordenadas } from '@/constants/bairros';

/** Gerado uma vez só: mudar o HTML recarregaria a página e o ponto escolhido se perderia. */
const HTML_SELETOR = gerarHtmlSeletor();

/** Para onde o app quer levar o alfinete. A `chave` repete o pedido mesmo para o mesmo ponto. */
export type AlvoSeletor = Coordenadas & { zoom: number; chave: number };

export type SeletorLocalProps = {
  /** Muda quando o app quer mover o mapa (bairro escolhido, GPS). */
  alvo: AlvoSeletor | null;
  /** Ponto sob o alfinete a cada parada do mapa. `manual`: a pessoa arrastou ou deu zoom. */
  onMover: (ponto: Coordenadas, manual: boolean) => void;
  style?: ViewStyle;
};

type Opcoes = Omit<SeletorLocalProps, 'style'> & {
  /** Entrega a mensagem à página. Precisa ser estável, como no mapa principal. */
  enviar: (mensagem: MensagemParaSeletor) => void;
};

/** O que as variantes do seletor (WebView e iframe) têm em comum. */
export function useSeletorLocal({ alvo, onMover, enviar }: Opcoes) {
  /** Quantas vezes a página avisou que está pronta (ela pode recarregar). */
  const [carregamentos, setCarregamentos] = useState(0);

  useEffect(() => {
    if (carregamentos === 0 || !alvo) return;
    enviar({ tipo: 'centralizar', latitude: alvo.latitude, longitude: alvo.longitude, zoom: alvo.zoom });
  }, [carregamentos, alvo, enviar]);

  function receber(dado: unknown) {
    const mensagem = lerMensagemDoSeletor(dado);
    if (!mensagem) return;
    if (mensagem.tipo === 'pronto') {
      setCarregamentos((anterior) => anterior + 1);
    } else if (mensagem.tipo === 'centro') {
      onMover({ latitude: mensagem.latitude, longitude: mensagem.longitude }, mensagem.manual);
    } else {
      Linking.openURL(mensagem.url).catch(() => {});
    }
  }

  return { html: HTML_SELETOR, receber };
}
