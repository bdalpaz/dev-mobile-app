import { Feather } from '@expo/vector-icons';
import { StyleSheet, Text, View, ViewStyle } from 'react-native';

import { Cores, Fontes } from '@/constants/rotamap';

/**
 * Mensagem de erro de um campo. Preto com ícone em vez de vermelho: o vermelho
 * se perde no amarelo da marca e a cor sozinha não basta (WCAG 1.4.1). O leitor
 * de tela anuncia a mensagem assim que ela aparece.
 */
export function ErrorText({ children, style }: { children: string; style?: ViewStyle }) {
  return (
    <View
      style={[styles.linha, style]}
      accessible
      accessibilityRole="alert"
      accessibilityLabel={children}
      accessibilityLiveRegion="polite">
      <Feather name="alert-circle" size={14} color={Cores.preto} />
      <Text style={styles.texto}>{children}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  linha: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  texto: { flexShrink: 1, fontFamily: Fontes.corpo, fontSize: 13, fontWeight: '700', color: Cores.preto },
});
