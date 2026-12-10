import { useRouter } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { ErrorText } from '@/components/atoms/ErrorText';
import { PrimaryButton } from '@/components/atoms/PrimaryButton';
import { Title } from '@/components/atoms/Title';
import { BackLink } from '@/components/molecules/BackLink';
import { NeighborhoodSelect } from '@/components/molecules/NeighborhoodSelect';
import { PhotoUpload } from '@/components/molecules/PhotoUpload';
import { CamposEndereco, ReportForm } from '@/components/molecules/ReportForm';
import { AppScreen } from '@/components/organisms/AppScreen';
import { Cores, Espaco, Fontes } from '@/constants/rotamap';
import { useDenuncias } from '@/contexts/denuncias';

type Campo = keyof CamposEndereco | 'bairro';
type Erros = Partial<Record<Campo, string>>;

const VAZIO: CamposEndereco = { problema: '', rua: '', numero: '', complemento: '' };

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
  /** URI local da foto (câmera ou galeria). Só em memória até existir backend. */
  const [fotoUri, setFotoUri] = useState<string | null>(null);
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
  }

  function alterarBairro(valor: string) {
    setBairro(valor);
    limparErro('bairro');
  }

  async function concluir() {
    if (enviando) return;
    const encontrados = validar(bairro, campos);
    setErros(encontrados);
    setFalhaEnvio(null);
    if (Object.keys(encontrados).length > 0 || !bairro) return;

    setEnviando(true);
    try {
      const denuncia = await registrar({ ...campos, bairro, fotoUri: fotoUri ?? undefined });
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
});
