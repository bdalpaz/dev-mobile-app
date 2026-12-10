import { mensagemDeErroAuth } from '@/utils/mensagensAuth';

describe('mensagemDeErroAuth', () => {
  test('traduz os códigos conhecidos do Supabase', () => {
    expect(mensagemDeErroAuth({ code: 'invalid_credentials' }, 'entrar')).toBe(
      'E-mail ou senha incorretos. Confira e tente de novo.'
    );
    expect(mensagemDeErroAuth({ code: 'email_exists' }, 'cadastrar')).toContain('Já existe uma conta');
    expect(mensagemDeErroAuth({ code: 'email_not_confirmed' }, 'entrar')).toContain('Confirme seu e-mail');
  });

  test('sem resposta do servidor, fala da conexão', () => {
    expect(mensagemDeErroAuth({ name: 'AuthRetryableFetchError', status: 0 }, 'entrar')).toContain(
      'Sem conexão'
    );
  });

  test('código desconhecido cai numa mensagem genérica da ação', () => {
    expect(mensagemDeErroAuth({ code: 'algo_novo' }, 'entrar')).toContain('Não foi possível entrar');
    expect(mensagemDeErroAuth(null, 'cadastrar')).toContain('Não foi possível criar a conta');
  });
});
