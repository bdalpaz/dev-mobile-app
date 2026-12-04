import type { Ref } from 'react';
import { StyleSheet, Text, TextInput, TextInputProps, View } from 'react-native';

import { ErrorText } from '../atoms/ErrorText';
import { InputField } from '../atoms/InputField';
import { Cores, Fontes } from '@/constants/rotamap';

type FormFieldProps = TextInputProps & {
  label: string;
  /** Mensagem exibida abaixo do campo quando o valor não passa na validação. */
  erro?: string;
  /** Opcional: repassado ao campo para o formulário poder dar foco a ele. */
  ref?: Ref<TextInput>;
};

const LARGURA_ROTULO = 96;
const ESPACO_ROTULO = 10;

/**
 * Molecule: rótulo + campo lado a lado, como no Figma.
 * Combinação com uma função clara — identificar e capturar um dado.
 */
export function FormField({ label, erro, ref, ...props }: FormFieldProps) {
  return (
    <View style={styles.grupo}>
      <View style={styles.linha}>
        <Text style={styles.rotulo}>{label}:</Text>
        <InputField
          ref={ref}
          style={[styles.campo, erro ? styles.campoComErro : null]}
          accessibilityLabel={label}
          accessibilityHint={erro}
          {...props}
        />
      </View>
      {erro ? <ErrorText style={styles.erro}>{erro}</ErrorText> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  grupo: { gap: 4 },
  linha: { flexDirection: 'row', alignItems: 'center', gap: ESPACO_ROTULO },
  rotulo: {
    fontFamily: Fontes.corpo,
    fontSize: 17,
    color: Cores.preto,
    textAlign: 'right',
    minWidth: LARGURA_ROTULO,
  },
  campo: { flex: 1 },
  campoComErro: { borderWidth: 3 },
  erro: { marginLeft: LARGURA_ROTULO + ESPACO_ROTULO },
});
