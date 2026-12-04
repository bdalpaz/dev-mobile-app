import { useRef } from 'react';
import { StyleSheet, TextInput, View } from 'react-native';

import { ErrorText } from '../atoms/ErrorText';
import { PrimaryButton } from '../atoms/PrimaryButton';
import { FormField } from './FormField';
import { CamposLogin, ErrosDe, resumoDeErros } from '@/utils/validacao';

type LoginFormProps = {
  valores: CamposLogin;
  onChange: (campo: keyof CamposLogin, valor: string) => void;
  erros: ErrosDe<CamposLogin>;
  onSubmit: () => void;
};

/**
 * Molecule: dois campos de entrada e um atom de ação.
 *
 * Campos controlados: os valores e os erros vêm da tela, que valida no envio,
 * como na nova denúncia. Aqui fica só o que é do formulário em si: a tecla
 * "próximo" do teclado leva ao campo seguinte e a do último campo envia.
 */
export function LoginForm({ valores, onChange, erros, onSubmit }: LoginFormProps) {
  const senhaRef = useRef<TextInput>(null);
  const resumo = resumoDeErros(Object.keys(erros).length, 'entrar');

  return (
    <View style={styles.grupo}>
      <FormField
        label="Email"
        placeholder="josefino433@gmail.com"
        keyboardType="email-address"
        autoCapitalize="none"
        autoCorrect={false}
        autoComplete="email"
        textContentType="emailAddress"
        value={valores.email}
        onChangeText={(valor) => onChange('email', valor)}
        erro={erros.email}
        returnKeyType="next"
        // "submit" mantém o teclado aberto na troca de campo, sem fechar e reabrir.
        submitBehavior="submit"
        onSubmitEditing={() => senhaRef.current?.focus()}
      />
      <FormField
        ref={senhaRef}
        label="Senha"
        placeholder="••••••••"
        secureTextEntry
        autoComplete="current-password"
        textContentType="password"
        value={valores.senha}
        onChangeText={(valor) => onChange('senha', valor)}
        erro={erros.senha}
        returnKeyType="done"
        onSubmitEditing={onSubmit}
      />
      {resumo ? <ErrorText style={styles.resumo}>{resumo}</ErrorText> : null}
      <PrimaryButton title="Login" onPress={onSubmit} />
    </View>
  );
}

const styles = StyleSheet.create({
  grupo: { gap: 12 },
  resumo: { alignSelf: 'center' },
});
