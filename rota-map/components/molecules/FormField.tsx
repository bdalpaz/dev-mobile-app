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
export function FormField({ label, erro, ref, style, ...props }: FormFieldProps) {
  return (
    <View style={styles.grupo}>
      <View style={[styles.linha, props.multiline && styles.linhaMultilinha]}>
        <Text style={styles.rotulo}>{label}:</Text>
        <InputField
          ref={ref}
          style={[
            styles.campo,
            props.multiline ? styles.multilinha : null,
            erro ? styles.campoComErro : null,
            style,
          ]}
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
  // Texto longo: o rótulo fica no alto, alinhado à primeira linha do campo.
  linhaMultilinha: { alignItems: 'flex-start' },
  campo: { flex: 1 },
  multilinha: { minHeight: 96, borderRadius: 18, paddingTop: 12, paddingBottom: 12, textAlignVertical: 'top' },
  campoComErro: { borderWidth: 3 },
  erro: { marginLeft: LARGURA_ROTULO + ESPACO_ROTULO },
});
