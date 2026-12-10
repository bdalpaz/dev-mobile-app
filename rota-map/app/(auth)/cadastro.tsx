import { useRouter } from 'expo-router';
import { useState } from 'react';
import { StyleSheet } from 'react-native';

import { BodyText } from '@/components/atoms/BodyText';
import { Card } from '@/components/atoms/Card';
import { PrimaryButton } from '@/components/atoms/PrimaryButton';
import { AuthFooter } from '@/components/molecules/AuthFooter';
import { SignUpForm } from '@/components/molecules/SignUpForm';
import { AuthLayout } from '@/components/organisms/AuthLayout';
import { useSessao } from '@/contexts/sessao';
import { CamposCadastro, ErrosDe, normalizarEmail, validarCadastro } from '@/utils/validacao';

const VAZIO: CamposCadastro = { nome: '', email: '', telefone: '', senha: '', confirmacao: '' };

export default function Cadastro() {
  const router = useRouter();
  const { cadastrar } = useSessao();
  const [campos, setCampos] = useState<CamposCadastro>(VAZIO);
  const [erros, setErros] = useState<ErrosDe<CamposCadastro>>({});
  const [enviando, setEnviando] = useState(false);
  const [falha, setFalha] = useState<string | null>(null);
  /** E-mail para onde foi o link de confirmação, quando o Supabase pede um. */
  const [confirmarEm, setConfirmarEm] = useState<string | null>(null);

  /** Corrigir um campo apaga o erro dele; os outros esperam o próximo envio. */
  function alterarCampo(campo: keyof CamposCadastro, valor: string) {
    setCampos((anteriores) => ({ ...anteriores, [campo]: valor }));
    setErros(({ [campo]: _removido, ...resto }) => resto);
    setFalha(null);
  }

  async function enviar() {
    if (enviando) return;
    const encontrados = validarCadastro(campos);
    setErros(encontrados);
    setFalha(null);
    if (Object.keys(encontrados).length > 0) return;

    setEnviando(true);
    const email = normalizarEmail(campos.email);
    try {
      const resultado = await cadastrar({
        nome: campos.nome.trim(),
        email,
        telefone: campos.telefone,
        senha: campos.senha,
      });
      // `entrou`: a sessão muda e as rotas protegidas levam ao mapa.
      if (resultado === 'confirmar-email') {
        setConfirmarEm(email);
        setEnviando(false);
      }
    } catch (erro) {
      setFalha(erro instanceof Error ? erro.message : 'Não foi possível criar a conta agora.');
      setEnviando(false);
    }
  }

  if (confirmarEm) {
    return (
      <AuthLayout title="QUASE LÁ!">
        <Card>
          <BodyText style={styles.centro}>
            Enviamos um link de confirmação para {confirmarEm}. Abra o e-mail, toque no link e
            depois entre com seu e-mail e senha.
          </BodyText>
        </Card>
        <PrimaryButton title="IR PARA O LOGIN" onPress={() => router.replace('/(auth)/login')} />
      </AuthLayout>
    );
  }

  return (
    <AuthLayout title="CADASTRO">
      <SignUpForm
        valores={campos}
        onChange={alterarCampo}
        erros={erros}
        onSubmit={enviar}
        enviando={enviando}
        falha={falha}
      />
      <AuthFooter
        question="Já tem login?"
        linkLabel="Login"
        onPressLink={() => router.replace('/(auth)/login')}
      />
    </AuthLayout>
  );
}

const styles = StyleSheet.create({
  centro: { textAlign: 'center' },
});
