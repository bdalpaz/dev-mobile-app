import { useRef } from 'react';
import { StyleSheet, TextInput, View } from 'react-native';

import { ErrorText } from '../atoms/ErrorText';
import { PrimaryButton } from '../atoms/PrimaryButton';
import { FormField } from './FormField';
import { CamposCadastro, ErrosDe, formatarTelefone, resumoDeErros } from '@/utils/validacao';

type SignUpFormProps = {
  valores: CamposCadastro;
  onChange: (campo: keyof CamposCadastro, valor: string) => void;
  erros: ErrosDe<CamposCadastro>;
  onSubmit: () => void;
  /** Enquanto o servidor responde, o botão avisa e não aceita outro toque. */
  enviando?: boolean;
  /** Recusa do servidor (senha errada, e-mail já usado, sem internet). */
  falha?: string | null;
};

/**
 * Molecule: os campos do cadastro reaproveitando o mesmo FormField do login.
 *
 * Controlado como o LoginForm: a tela guarda os valores e valida no envio. A
 * máscara do telefone fica aqui porque é o jeito de exibir o campo; a tela já
 * recebe o valor formatado.
 */
export function SignUpForm({ valores, onChange, erros, onSubmit, enviando = false, falha }: SignUpFormProps) {
  const emailRef = useRef<TextInput>(null);
  const telefoneRef = useRef<TextInput>(null);
  const senhaRef = useRef<TextInput>(null);
  const confirmacaoRef = useRef<TextInput>(null);
  const resumo = resumoDeErros(Object.keys(erros).length, 'concluir o cadastro');

  return (
    <View style={styles.grupo}>
      <FormField
        label="Nome"
        placeholder="Josefino Augusto"
        autoCapitalize="words"
        autoComplete="name"
        textContentType="name"
        value={valores.nome}
        onChangeText={(valor) => onChange('nome', valor)}
        erro={erros.nome}
        returnKeyType="next"
        // "submit" mantém o teclado aberto na troca de campo, sem fechar e reabrir.
        submitBehavior="submit"
        onSubmitEditing={() => emailRef.current?.focus()}
      />
      <FormField
        ref={emailRef}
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
        submitBehavior="submit"
        onSubmitEditing={() => telefoneRef.current?.focus()}
      />
      <FormField
        ref={telefoneRef}
        label="Telefone"
        placeholder="(49) 9 4002-8922"
        keyboardType="phone-pad"
        autoComplete="tel"
        textContentType="telephoneNumber"
        value={valores.telefone}
        onChangeText={(valor) => onChange('telefone', formatarTelefone(valor))}
        erro={erros.telefone}
        returnKeyType="next"
        submitBehavior="submit"
        onSubmitEditing={() => senhaRef.current?.focus()}
      />
      <FormField
        ref={senhaRef}
        label="Senha"
        placeholder="••••••••"
        secureTextEntry
        autoComplete="new-password"
        textContentType="newPassword"
        value={valores.senha}
        onChangeText={(valor) => onChange('senha', valor)}
        erro={erros.senha}
        returnKeyType="next"
        submitBehavior="submit"
        onSubmitEditing={() => confirmacaoRef.current?.focus()}
      />
      <FormField
        ref={confirmacaoRef}
        label="Confirmar senha"
        placeholder="••••••••"
        secureTextEntry
        autoComplete="new-password"
        textContentType="newPassword"
        value={valores.confirmacao}
        onChangeText={(valor) => onChange('confirmacao', valor)}
        erro={erros.confirmacao}
        returnKeyType="done"
        onSubmitEditing={onSubmit}
      />
      {resumo ? <ErrorText style={styles.resumo}>{resumo}</ErrorText> : null}
      {falha ? <ErrorText style={styles.resumo}>{falha}</ErrorText> : null}
      <PrimaryButton title={enviando ? 'CADASTRANDO…' : 'Cadastrar-se'} onPress={onSubmit} disabled={enviando} />
    </View>
  );
}

const styles = StyleSheet.create({
  grupo: { gap: 12 },
  resumo: { alignSelf: 'center' },
});
