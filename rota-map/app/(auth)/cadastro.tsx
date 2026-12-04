import { useRouter } from 'expo-router';
import { useState } from 'react';

import { AuthFooter } from '@/components/molecules/AuthFooter';
import { SignUpForm } from '@/components/molecules/SignUpForm';
import { SocialAuthOptions } from '@/components/molecules/SocialAuthOptions';
import { AuthLayout } from '@/components/organisms/AuthLayout';
import { CamposCadastro, ErrosDe, validarCadastro } from '@/utils/validacao';

const VAZIO: CamposCadastro = { nome: '', email: '', telefone: '', senha: '', confirmacao: '' };

export default function Cadastro() {
  const router = useRouter();
  const [campos, setCampos] = useState<CamposCadastro>(VAZIO);
  const [erros, setErros] = useState<ErrosDe<CamposCadastro>>({});

  /** Corrigir um campo apaga o erro dele; os outros esperam o próximo envio. */
  function alterarCampo(campo: keyof CamposCadastro, valor: string) {
    setCampos((anteriores) => ({ ...anteriores, [campo]: valor }));
    setErros(({ [campo]: _removido, ...resto }) => resto);
  }

  function cadastrar() {
    const encontrados = validarCadastro(campos);
    setErros(encontrados);
    if (Object.keys(encontrados).length > 0) return;

    // Aqui entra a criação da conta no backend. Sem ele, o cadastro válido
    // entra direto no app, como antes.
    router.replace('/(tabs)');
  }

  return (
    <AuthLayout title="CADASTRO">
      <SignUpForm valores={campos} onChange={alterarCampo} erros={erros} onSubmit={cadastrar} />
      <SocialAuthOptions onPress={() => router.replace('/(tabs)')} />
      <AuthFooter
        question="Já tem login?"
        linkLabel="Login"
        onPressLink={() => router.replace('/(auth)/login')}
      />
    </AuthLayout>
  );
}
