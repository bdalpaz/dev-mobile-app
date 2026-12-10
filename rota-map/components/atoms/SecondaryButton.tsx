import { Feather } from '@expo/vector-icons';
import type { ComponentProps } from 'react';
import { Pressable, StyleSheet, Text } from 'react-native';

import { ALVO_TOQUE, Cores, Fontes } from '@/constants/rotamap';

type SecondaryButtonProps = {
  title: string;
  onPress: () => void;
  /** Ícone opcional do Feather à esquerda do rótulo. */
  icone?: ComponentProps<typeof Feather>['name'];
  disabled?: boolean;
};

/** Ação de apoio: menor e mais discreta que o PrimaryButton, ao lado dele. */
export function SecondaryButton({ title, onPress, icone, disabled = false }: SecondaryButtonProps) {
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
      {icone ? <Feather name={icone} size={18} color={Cores.preto} /> : null}
      <Text style={styles.texto}>{title}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  botao: {
    minHeight: ALVO_TOQUE,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    backgroundColor: Cores.branco,
    borderWidth: 1,
    borderColor: Cores.preto,
    borderRadius: ALVO_TOQUE / 2,
    paddingHorizontal: 20,
  },
  pressionado: { backgroundColor: Cores.cinzaClaro },
  // Mesmo tratamento do PrimaryButton: cinza com borda tracejada, texto ainda legível.
  desativado: { backgroundColor: Cores.cinzaClaro, borderStyle: 'dashed' },
  texto: { fontFamily: Fontes.corpo, fontSize: 14, fontWeight: '600', color: Cores.preto },
});
