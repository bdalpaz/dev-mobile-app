import { useRouter } from 'expo-router';
import { useState } from 'react';

import { AuthFooter } from '@/components/molecules/AuthFooter';
import { LoginForm } from '@/components/molecules/LoginForm';
import { SocialAuthOptions } from '@/components/molecules/SocialAuthOptions';
import { AuthLayout } from '@/components/organisms/AuthLayout';
import { CamposLogin, ErrosDe, validarLogin } from '@/utils/validacao';

const VAZIO: CamposLogin = { email: '', senha: '' };

export default function Login() {
  const router = useRouter();
  const [campos, setCampos] = useState<CamposLogin>(VAZIO);
  const [erros, setErros] = useState<ErrosDe<CamposLogin>>({});

  /** Corrigir um campo apaga o erro dele; os outros esperam o próximo envio. */
  function alterarCampo(campo: keyof CamposLogin, valor: string) {
    setCampos((anteriores) => ({ ...anteriores, [campo]: valor }));
    setErros(({ [campo]: _removido, ...resto }) => resto);
  }

  function entrar() {
    const encontrados = validarLogin(campos);
    setErros(encontrados);
    if (Object.keys(encontrados).length > 0) return;

    // Aqui entra a chamada de autenticação, com normalizarEmail(campos.email) e
    // a senha. Sem backend, qualquer combinação em formato válido entra.
    router.replace('/(tabs)');
  }

  return (
    <AuthLayout title="BEM VINDO!">
      <LoginForm valores={campos} onChange={alterarCampo} erros={erros} onSubmit={entrar} />
      <SocialAuthOptions onPress={() => router.replace('/(tabs)')} />
      <AuthFooter
        question="Não tem login?"
        linkLabel="Cadastre-se"
        onPressLink={() => router.push('/(auth)/cadastro')}
      />
    </AuthLayout>
  );
}
