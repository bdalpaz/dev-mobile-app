import * as ImagePicker from 'expo-image-picker';
import { useState } from 'react';
import { Linking, Platform, StyleSheet, View } from 'react-native';

import { BodyText } from '../atoms/BodyText';
import { ErrorText } from '../atoms/ErrorText';
import { LinkText } from '../atoms/LinkText';
import { PhotoActionButton } from '../atoms/PhotoActionButton';
import { Title } from '../atoms/Title';
import { UploadBox } from '../atoms/UploadBox';

import { Espaco } from '@/constants/rotamap';

/**
 * No navegador não há câmera via expo-image-picker: a "câmera" vira o mesmo
 * seletor de arquivo da galeria (que, no celular, já oferece a câmera). Mostrar
 * as duas opções lá seria repetir o mesmo botão, então só a galeria aparece.
 */
const TEM_CAMERA = Platform.OS !== 'web';

/**
 * Qualidade 0.7: a foto só precisa mostrar o problema na vistoria, e o arquivo
 * menor pesa menos na memória agora e no envio ao servidor depois.
 */
const OPCOES_FOTO: ImagePicker.ImagePickerOptions = { mediaTypes: ['images'], quality: 0.7 };

const CAMINHO_AJUSTES = Platform.select({
  ios: 'Ajustes > Rota Map > Câmera',
  default: 'Configurações > Apps > Rota Map > Permissões > Câmera',
});

const AVISO_CAMERA_NEGADA = `Sem permissão para usar a câmera. Para liberar, abra ${CAMINHO_AJUSTES} e permita o acesso. Você também pode escolher uma foto da galeria.`;
const AVISO_FALHA = 'Não foi possível abrir as fotos. Tente de novo ou confira as permissões do Rota Map nas configurações do aparelho.';

type Origem = 'camera' | 'galeria';
type Aviso = { texto: string; mostrarAjustes: boolean };

type PhotoUploadProps = {
  /** URI local da foto escolhida, ou null sem foto. */
  uri: string | null;
  onChange: (uri: string | null) => void;
};

/**
 * Molecule: título, instrução, área de envio e ações da etapa da foto da
 * denúncia. Escolhe a foto (câmera ou galeria) e devolve só a URI local; a tela
 * guarda o estado. O envio do arquivo ao servidor fica para o backend, no
 * `registrar` de `contexts/denuncias.tsx`.
 */
export function PhotoUpload({ uri, onChange }: PhotoUploadProps) {
  const [menuAberto, setMenuAberto] = useState(false);
  const [aviso, setAviso] = useState<Aviso | null>(null);

  async function escolher(origem: Origem) {
    setMenuAberto(false);
    setAviso(null);
    try {
      if (origem === 'camera') {
        // Só a câmera pede permissão. A galeria usa o seletor do sistema
        // (Photo Picker no Android, PHPicker no iOS), que não exige acesso à
        // biblioteca inteira — pedir seria uma permissão a mais sem motivo.
        const permissao = await ImagePicker.requestCameraPermissionsAsync();
        if (!permissao.granted) {
          setAviso({ texto: AVISO_CAMERA_NEGADA, mostrarAjustes: true });
          return;
        }
      }
      const resultado =
        origem === 'camera'
          ? await ImagePicker.launchCameraAsync(OPCOES_FOTO)
          : await ImagePicker.launchImageLibraryAsync(OPCOES_FOTO);
      // Cancelar mantém a foto anterior: "Trocar foto" desistido não apaga nada.
      if (!resultado.canceled && resultado.assets[0]) onChange(resultado.assets[0].uri);
    } catch {
      setAviso({ texto: AVISO_FALHA, mostrarAjustes: TEM_CAMERA });
    }
  }

  /**
   * Com uma origem só (web), abre o seletor direto: o navegador só abre o
   * seletor de arquivo no mesmo toque do usuário, e um menu de uma opção seria
   * um passo a mais à toa.
   */
  function abrirOpcoes() {
    if (!TEM_CAMERA) {
      escolher('galeria');
      return;
    }
    setAviso(null);
    setMenuAberto((aberto) => !aberto);
  }

  function remover() {
    setMenuAberto(false);
    setAviso(null);
    onChange(null);
  }

  return (
    <View style={styles.grupo}>
      <Title>IMAGEM</Title>
      <BodyText style={styles.instrucao}>
        Apresente uma fotografia do local denunciado
      </BodyText>
      <UploadBox
        onPress={abrirOpcoes}
        label="Enviar fotografia do local denunciado"
        dica={TEM_CAMERA ? 'Mostra as opções: tirar foto ou escolher da galeria.' : 'Abre o seletor de arquivos.'}
        expandido={TEM_CAMERA ? menuAberto : undefined}
        uri={uri}
        descricaoFoto="Pré-visualização da fotografia anexada do local denunciado"
      />

      {uri && !menuAberto ? (
        <View style={styles.acoes}>
          <PhotoActionButton
            icone="refresh-cw"
            titulo="Trocar foto"
            label="Trocar a fotografia anexada"
            onPress={abrirOpcoes}
          />
          <PhotoActionButton
            icone="trash-2"
            titulo="Remover"
            label="Remover a fotografia anexada"
            onPress={remover}
          />
        </View>
      ) : null}

      {menuAberto ? (
        <View style={styles.acoes}>
          <PhotoActionButton icone="camera" titulo="Tirar foto" onPress={() => escolher('camera')} />
          <PhotoActionButton
            icone="image"
            titulo="Escolher da galeria"
            onPress={() => escolher('galeria')}
          />
          {uri ? (
            <PhotoActionButton
              icone="x"
              titulo="Cancelar"
              label="Manter a fotografia atual"
              onPress={() => setMenuAberto(false)}
            />
          ) : null}
        </View>
      ) : null}

      {aviso ? (
        <View style={styles.aviso}>
          <ErrorText>{aviso.texto}</ErrorText>
          {aviso.mostrarAjustes ? (
            <LinkText onPress={() => Linking.openSettings()}>Abrir configurações</LinkText>
          ) : null}
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  grupo: { gap: Espaco.sm },
  instrucao: { textAlign: 'center', marginBottom: Espaco.sm },
  acoes: { flexDirection: 'row', flexWrap: 'wrap', gap: Espaco.sm },
  aviso: { gap: Espaco.xs },
});
