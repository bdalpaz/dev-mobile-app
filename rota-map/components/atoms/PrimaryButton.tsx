import { Pressable, StyleSheet, Text } from 'react-native';

import { ALVO_TOQUE, Cores, Fontes } from '@/constants/rotamap';

type PrimaryButtonProps = {
  title: string;
  onPress: () => void;
  /** Desativado ignora toques; usado enquanto um envio está em andamento. */
  disabled?: boolean;
};

/** Ação principal da tela. O atom recebe o título e a ação; a tela decide o efeito. */
export function PrimaryButton({ title, onPress, disabled = false }: PrimaryButtonProps) {
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={title}
      accessibilityState={{ disabled }}
      style={({ pressed }) => [
        styles.botao,
        pressed && !disabled && styles.pressionado,
        disabled && styles.desativado,
      ]}>
      <Text style={styles.texto}>{title}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  botao: {
    minHeight: ALVO_TOQUE + 8,
    backgroundColor: Cores.branco,
    borderWidth: 1,
    borderColor: Cores.preto,
    borderRadius: (ALVO_TOQUE + 8) / 2,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 24,
  },
  pressionado: { backgroundColor: Cores.cinzaClaro },
  // Cinza claro em vez de transparência: o texto preto mantém o contraste.
  desativado: { backgroundColor: Cores.cinzaClaro, borderStyle: 'dashed' },
  texto: { fontFamily: Fontes.corpo, fontSize: 22, color: Cores.preto },
});
