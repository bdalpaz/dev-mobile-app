import { Feather } from '@expo/vector-icons';
import { Pressable, StyleSheet, Text } from 'react-native';

import { ALVO_TOQUE, Cores, Espaco, Fontes } from '@/constants/rotamap';

type PhotoActionButtonProps = {
  icone: keyof typeof Feather.glyphMap;
  titulo: string;
  onPress: () => void;
  /** Quando o texto visível sozinho não diz o efeito (ex.: "Remover" o quê?). */
  label?: string;
};

/**
 * Ação secundária da etapa da foto (tirar, escolher, trocar, remover). Fundo
 * branco com borda e texto pretos: o contraste não depende do amarelo da marca
 * (texto 18:1 sobre o branco, borda bem acima de 3:1 sobre o amarelo — WCAG
 * 1.4.3 e 1.4.11). Ícone e texto juntos, para não depender só do ícone.
 */
export function PhotoActionButton({ icone, titulo, onPress, label }: PhotoActionButtonProps) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={label ?? titulo}
      style={({ pressed }) => [styles.botao, pressed && styles.pressionado]}>
      <Feather name={icone} size={20} color={Cores.preto} />
      <Text style={styles.texto}>{titulo}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  botao: {
    flexGrow: 1,
    flexBasis: 140,
    minHeight: ALVO_TOQUE,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Espaco.sm,
    paddingHorizontal: Espaco.md,
    backgroundColor: Cores.branco,
    borderWidth: 1,
    borderColor: Cores.preto,
    borderRadius: ALVO_TOQUE / 2,
  },
  pressionado: { backgroundColor: Cores.cinzaClaro },
  texto: { fontFamily: Fontes.corpo, fontSize: 15, fontWeight: '700', color: Cores.preto },
});
