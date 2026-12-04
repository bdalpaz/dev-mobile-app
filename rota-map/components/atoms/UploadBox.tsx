import { Feather } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { Pressable, StyleSheet, View } from 'react-native';

import { Cores } from '@/constants/rotamap';

type UploadBoxProps = {
  onPress: () => void;
  label: string;
  /** Dica do leitor de tela: o que acontece ao tocar (abre o menu ou o seletor). */
  dica?: string;
  /** Se o menu de origem da foto, controlado por quem usa o atom, está aberto. */
  expandido?: boolean;
  /** URI local da foto escolhida. Com ela a área vira pré-visualização. */
  uri?: string | null;
  /** Descrição da pré-visualização para o leitor de tela. */
  descricaoFoto?: string;
};

/**
 * Área de envio de foto. O atom só desenha e avisa o toque; quem usa decide a
 * origem da imagem. Com foto, deixa de ser botão e mostra a pré-visualização —
 * trocar e remover ficam em botões próprios, com rótulo, fora da imagem.
 */
export function UploadBox({ onPress, label, dica, expandido, uri, descricaoFoto }: UploadBoxProps) {
  if (uri) {
    return (
      <View style={styles.caixa}>
        <Image
          source={{ uri }}
          style={StyleSheet.absoluteFill}
          contentFit="cover"
          transition={150}
          accessible
          accessibilityLabel={descricaoFoto ?? 'Pré-visualização da fotografia'}
        />
      </View>
    );
  }

  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityHint={dica}
      accessibilityState={expandido === undefined ? undefined : { expanded: expandido }}
      style={({ pressed }) => [styles.caixa, pressed && styles.pressionada]}>
      <Feather name="download" size={72} color={Cores.branco} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  caixa: {
    height: 190,
    overflow: 'hidden',
    backgroundColor: Cores.oliva,
    borderTopWidth: 3,
    borderBottomWidth: 3,
    borderColor: Cores.preto,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pressionada: { opacity: 0.85 },
});
