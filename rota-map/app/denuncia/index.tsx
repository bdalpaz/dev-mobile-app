import * as Location from 'expo-location';
import { useRouter } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { ErrorText } from '@/components/atoms/ErrorText';
import { PrimaryButton } from '@/components/atoms/PrimaryButton';
import { SecondaryButton } from '@/components/atoms/SecondaryButton';
import { SectionTitle } from '@/components/atoms/SectionTitle';
import { Title } from '@/components/atoms/Title';
import { BackLink } from '@/components/molecules/BackLink';
import { NeighborhoodSelect } from '@/components/molecules/NeighborhoodSelect';
import { PhotoUpload } from '@/components/molecules/PhotoUpload';
import { CamposEndereco, ReportForm } from '@/components/molecules/ReportForm';
import { AppScreen } from '@/components/organisms/AppScreen';
import { SeletorLocal } from '@/components/organisms/SeletorLocal';
import { ZOOM_RUA } from '@/components/organisms/seletorHtml';
import { AlvoSeletor } from '@/components/organisms/useSeletorLocal';
import { Coordenadas, centroDoBairro, pertoDeChapeco } from '@/constants/bairros';
import { Cores, Espaco, Fontes } from '@/constants/rotamap';
import { useDenuncias } from '@/contexts/denuncias';
import { buscarEndereco } from '@/lib/geocodificacao';
import { EnderecoDoPonto } from '@/utils/endereco';

type Campo = keyof CamposEndereco | 'bairro';
type Erros = Partial<Record<Campo, string>>;

const VAZIO: CamposEndereco = { problema: '', rua: '', numero: '', complemento: '', descricao: '' };

/** Zoom ao escolher o bairro: mostra as ruas em volta para a pessoa achar a dela. */
const ZOOM_BAIRRO = 16;

/**
 * Pausa entre o alfinete parar e a busca do endereço. Evita uma consulta a
 * cada ajuste fino e respeita o limite de uma por segundo do Nominatim.
 */
const ESPERA_ENDERECO_MS = 900;

function validar(bairro: string | null, campos: CamposEndereco): Erros {
  const erros: Erros = {};
  if (!bairro) erros.bairro = 'Escolha o bairro do problema.';
  if (!campos.problema.trim()) erros.problema = 'Diga qual é o problema.';
  if (!campos.rua.trim()) erros.rua = 'Informe a rua.';
  if (!campos.numero.trim()) erros.numero = 'Informe o número mais próximo.';
  return erros;
}

export default function NovaDenuncia() {
  const router = useRouter();
  const { registrar } = useDenuncias();
  const [bairro, setBairro] = useState<string | null>(null);
  const [campos, setCampos] = useState<CamposEndereco>(VAZIO);
  /** URI local da foto (câmera ou galeria). Sobe para o bucket só no envio. */
  const [fotoUri, setFotoUri] = useState<string | null>(null);
  /** Ponto sob o alfinete do mapa; `null` até o mapa responder. */
  const [ponto, setPonto] = useState<Coordenadas | null>(null);
  /** Para onde o app pede que o mapa vá (bairro escolhido, GPS). */
  const [alvo, setAlvo] = useState<AlvoSeletor | null>(null);
  /** A pessoa já mexeu no mapa ou usou o GPS: trocar o bairro não move mais o alfinete. */
  const [ajustado, setAjustado] = useState(false);
  const [localizando, setLocalizando] = useState(false);
  const [avisoLocal, setAvisoLocal] = useState<string | null>(null);
  /** Busca de endereço em andamento: a espera antes dela e o cancelamento da requisição. */
  const buscaEndereco = useRef<{ espera?: ReturnType<typeof setTimeout>; controle?: AbortController }>({});
  const [buscandoEndereco, setBuscandoEndereco] = useState(false);
  const [preenchidoPeloMapa, setPreenchidoPeloMapa] = useState(false);
  /**
   * Rua e número digitados à mão: o endereço do mapa não passa por cima deles.
   * Ref, e não estado, porque só a busca lê, e ler estado ali refaria a busca a cada tecla.
   */
  const digitados = useRef({ rua: false, numero: false });
  const [erros, setErros] = useState<Erros>({});
  const [enviando, setEnviando] = useState(false);
  /** Falha do servidor (rede, foto). Diferente dos erros de campo: não some ao editar. */
  const [falhaEnvio, setFalhaEnvio] = useState<string | null>(null);

  /** Corrigir um campo apaga o erro dele; os outros esperam o próximo envio. */
  function limparErro(campo: Campo) {
    setErros(({ [campo]: _removido, ...resto }) => resto);
  }

  function alterarCampo(campo: keyof CamposEndereco, valor: string) {
    setCampos((anteriores) => ({ ...anteriores, [campo]: valor }));
    limparErro(campo);
    // Apagar o campo devolve ele ao preenchimento pelo mapa.
    if (campo === 'rua' || campo === 'numero') digitados.current[campo] = valor.trim() !== '';
  }

  /** Põe nos campos o que o mapa achou, sem tocar no que a pessoa digitou. */
  function preencherComEndereco(achado: EnderecoDoPonto) {
    const { rua: ruaDigitada, numero: numeroDigitado } = digitados.current;
    setCampos((anteriores) => ({
      ...anteriores,
      // Sem número no mapa, o automático anterior sai: era de outro ponto.
      rua: ruaDigitada ? anteriores.rua : (achado.rua ?? ''),
      numero: numeroDigitado ? anteriores.numero : (achado.numero ?? ''),
    }));
    if (achado.rua && !ruaDigitada) limparErro('rua');
    if (achado.numero && !numeroDigitado) limparErro('numero');
    if (achado.bairro) {
      // setBairro direto: alterarBairro moveria o mapa de volta ao centro do bairro.
      setBairro(achado.bairro);
      limparErro('bairro');
    } else if (achado.bairroForaDaLista) {
      setAvisoLocal(
        `Este ponto fica no bairro ${achado.bairroForaDaLista}, que ainda não está na lista. Escolha o bairro mais próximo.`
      );
    }
    setPreenchidoPeloMapa(Boolean(achado.rua || achado.bairro));
  }

  /**
   * Busca o endereço quando o alfinete para. Mover de novo antes da resposta
   * cancela a busca anterior, e só o último ponto preenche o formulário.
   */
  function agendarBuscaDeEndereco(alvoDaBusca: Coordenadas) {
    const busca = buscaEndereco.current;
    clearTimeout(busca.espera);
    busca.controle?.abort();
    const controle = new AbortController();
    busca.controle = controle;
    busca.espera = setTimeout(async () => {
      setBuscandoEndereco(true);
      try {
        preencherComEndereco(await buscarEndereco(alvoDaBusca, controle.signal));
      } catch {
        if (controle.signal.aborted) return;
        setPreenchidoPeloMapa(false);
        setAvisoLocal('Não foi possível achar o endereço deste ponto. Preencha a rua e o número.');
      } finally {
        if (!controle.signal.aborted) setBuscandoEndereco(false);
      }
    }, ESPERA_ENDERECO_MS);
  }

  // Ao sair da tela, nada de busca pendente tentando preencher um formulário que não existe.
  useEffect(() => {
    const busca = buscaEndereco.current;
    return () => {
      clearTimeout(busca.espera);
      busca.controle?.abort();
    };
  }, []);

  function alterarBairro(valor: string) {
    setBairro(valor);
    limparErro('bairro');
    if (!ajustado) setAlvo({ ...centroDoBairro(valor), zoom: ZOOM_BAIRRO, chave: Date.now() });
  }

  function aoMoverMapa(novo: Coordenadas, manual: boolean) {
    setPonto(novo);
    if (manual) {
      setAjustado(true);
      setAvisoLocal(null);
      agendarBuscaDeEndereco(novo);
    }
  }

  async function usarMinhaLocalizacao() {
    if (localizando) return;
    setLocalizando(true);
    setAvisoLocal(null);
    try {
      const permissao = await Location.requestForegroundPermissionsAsync();
      if (!permissao.granted) {
        setAvisoLocal('Sem permissão para usar a localização. Arraste o mapa para marcar o ponto.');
        return;
      }
      const { coords } = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.High });
      const aqui = { latitude: coords.latitude, longitude: coords.longitude };
      if (!pertoDeChapeco(aqui)) {
        setAvisoLocal('Sua localização fica fora de Chapecó. Arraste o mapa até o local do problema.');
        return;
      }
      setAlvo({ ...aqui, zoom: ZOOM_RUA, chave: Date.now() });
      setAjustado(true);
      agendarBuscaDeEndereco(aqui);
    } catch {
      setAvisoLocal('Não foi possível achar sua localização. Confira se o GPS está ligado ou arraste o mapa.');
    } finally {
      setLocalizando(false);
    }
  }

  async function concluir() {
    if (enviando) return;
    const encontrados = validar(bairro, campos);
    setErros(encontrados);
    setFalhaEnvio(null);
    if (Object.keys(encontrados).length > 0 || !bairro) return;

    setEnviando(true);
    try {
      const denuncia = await registrar({
        ...campos,
        bairro,
        // Sem resposta do mapa (sem internet para os tiles), vale o centro do bairro.
        coordenadas: ponto ?? centroDoBairro(bairro),
        fotoUri: fotoUri ?? undefined,
      });
      router.replace({ pathname: '/denuncia/sucesso', params: { id: denuncia.id } });
    } catch (erro) {
      setFalhaEnvio(erro instanceof Error ? erro.message : 'Não foi possível registrar a denúncia.');
      setEnviando(false);
    }
  }

  const quantidadeErros = Object.keys(erros).length;

  return (
    <AppScreen>
      <BackLink onPress={() => router.back()} label="Voltar ao mapa" />
      <Title>DENÚNCIA</Title>

      <View style={styles.bloco}>
        <NeighborhoodSelect value={bairro} onChange={alterarBairro} />
        {erros.bairro ? <ErrorText>{erros.bairro}</ErrorText> : null}
      </View>

      <View style={styles.bloco}>
        <SectionTitle>Onde fica exatamente?</SectionTitle>
        <Text style={styles.instrucao}>
          Arraste o mapa até a ponta do alfinete ficar sobre o problema. A rua, o número e o bairro
          são preenchidos sozinhos; confira antes de enviar.
        </Text>
        <SeletorLocal alvo={alvo} onMover={aoMoverMapa} style={styles.mapa} />
        <SecondaryButton
          title={localizando ? 'Procurando sua localização…' : 'Usar minha localização'}
          icone="crosshair"
          onPress={usarMinhaLocalizacao}
          disabled={localizando}
        />
        {avisoLocal ? <ErrorText>{avisoLocal}</ErrorText> : null}
        {/* Região viva: o leitor de tela avisa quando o endereço é preenchido. */}
        <Text style={styles.confirmacao} accessibilityLiveRegion="polite">
          {buscandoEndereco
            ? 'Buscando o endereço deste ponto…'
            : preenchidoPeloMapa
              ? 'Endereço preenchido pelo mapa. Confira os campos abaixo.'
              : ajustado
                ? 'Ponto marcado no mapa.'
                : 'Sem ajuste, a denúncia fica no centro do bairro.'}
        </Text>
      </View>

      <View style={styles.bloco}>
        <ReportForm valores={campos} onChange={alterarCampo} erros={erros} />
      </View>


      <View style={styles.bloco}>
        <PhotoUpload uri={fotoUri} onChange={setFotoUri} />
        <Text style={styles.confirmacao}>
          {fotoUri ? 'Fotografia anexada.' : 'Fotografia opcional, mas ajuda a vistoria.'}
        </Text>
      </View>

      <View style={styles.bloco}>
        {quantidadeErros > 0 ? (
          <ErrorText style={styles.resumo}>
            {quantidadeErros === 1
              ? 'Falta 1 informação para enviar.'
              : `Faltam ${quantidadeErros} informações para enviar.`}
          </ErrorText>
        ) : null}
        {falhaEnvio ? <ErrorText style={styles.resumo}>{falhaEnvio}</ErrorText> : null}
        <PrimaryButton title={enviando ? 'ENVIANDO…' : 'CONCLUIR'} onPress={concluir} disabled={enviando} />
      </View>
    </AppScreen>
  );
}

const styles = StyleSheet.create({
  bloco: { gap: Espaco.sm },
  confirmacao: {
    fontFamily: Fontes.corpo,
    fontSize: 13,
    fontWeight: '700',
    color: Cores.preto,
    textAlign: 'center',
  },
  resumo: { alignSelf: 'center' },
  instrucao: { fontFamily: Fontes.corpo, fontSize: 14, lineHeight: 20, color: Cores.preto },
  mapa: { height: 280 },
});
