import { useRouter } from 'expo-router';
import { useState } from 'react';

import { AuthFooter } from '@/components/molecules/AuthFooter';
import { LoginForm } from '@/components/molecules/LoginForm';
import { AuthLayout } from '@/components/organisms/AuthLayout';
import { useSessao } from '@/contexts/sessao';
import { CamposLogin, ErrosDe, normalizarEmail, validarLogin } from '@/utils/validacao';

const VAZIO: CamposLogin = { email: '', senha: '' };

export default function Login() {
  const router = useRouter();
  const { entrar } = useSessao();
  const [campos, setCampos] = useState<CamposLogin>(VAZIO);
  const [erros, setErros] = useState<ErrosDe<CamposLogin>>({});
  const [enviando, setEnviando] = useState(false);
  const [falha, setFalha] = useState<string | null>(null);

  /** Corrigir um campo apaga o erro dele; os outros esperam o próximo envio. */
  function alterarCampo(campo: keyof CamposLogin, valor: string) {
    setCampos((anteriores) => ({ ...anteriores, [campo]: valor }));
    setErros(({ [campo]: _removido, ...resto }) => resto);
    setFalha(null);
  }

  async function enviar() {
    if (enviando) return;
    const encontrados = validarLogin(campos);
    setErros(encontrados);
    setFalha(null);
    if (Object.keys(encontrados).length > 0) return;

    setEnviando(true);
    try {
      // Deu certo: a sessão muda e as rotas protegidas levam ao mapa.
      await entrar(normalizarEmail(campos.email), campos.senha);
    } catch (erro) {
      setFalha(erro instanceof Error ? erro.message : 'Não foi possível entrar agora.');
      setEnviando(false);
    }
  }

  return (
    <AuthLayout title="BEM VINDO!">
      <LoginForm
        valores={campos}
        onChange={alterarCampo}
        erros={erros}
        onSubmit={enviar}
        enviando={enviando}
        falha={falha}
      />
      <AuthFooter
        question="Não tem login?"
        linkLabel="Cadastre-se"
        onPressLink={() => router.push('/(auth)/cadastro')}
      />
    </AuthLayout>
  );
}
