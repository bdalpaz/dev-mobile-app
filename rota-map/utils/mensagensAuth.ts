/**
 * Traduz os erros do login do Supabase para mensagens em pt-BR que dizem o que
 * fazer (WCAG 3.3.3). Módulo puro: recebe só o que interessa do erro, para
 * poder ser testado sem o cliente do Supabase.
 *
 * Os códigos estão em https://supabase.com/docs/guides/auth/debugging/error-codes
 */

type ErroDeAuth = { code?: string; status?: number; name?: string } | null | undefined;

const POR_CODIGO: Record<string, string> = {
  invalid_credentials: 'E-mail ou senha incorretos. Confira e tente de novo.',
  email_not_confirmed: 'Confirme seu e-mail pelo link que enviamos antes de entrar.',
  user_already_exists: 'Já existe uma conta com este e-mail. Faça login.',
  email_exists: 'Já existe uma conta com este e-mail. Faça login.',
  weak_password: 'Senha fraca demais. Use pelo menos 8 caracteres, misturando letras e números.',
  email_address_invalid: 'Este e-mail não é aceito. Confira o endereço ou use outro.',
  over_email_send_rate_limit: 'Muitos cadastros seguidos. Espere alguns minutos e tente de novo.',
  over_request_rate_limit: 'Muitas tentativas seguidas. Espere alguns minutos e tente de novo.',
  signup_disabled: 'O cadastro de contas está desligado no momento.',
};

export function mensagemDeErroAuth(erro: ErroDeAuth, acao: 'entrar' | 'cadastrar'): string {
  if (erro?.code && POR_CODIGO[erro.code]) return POR_CODIGO[erro.code];
  // Sem resposta do servidor: o fetch falhou antes de chegar ao Supabase.
  if (erro?.name === 'AuthRetryableFetchError' || erro?.status === 0) {
    return 'Sem conexão com o servidor. Confira a internet e tente de novo.';
  }
  return acao === 'entrar'
    ? 'Não foi possível entrar agora. Tente de novo em instantes.'
    : 'Não foi possível criar a conta agora. Tente de novo em instantes.';
}
