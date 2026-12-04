import {
  digitosTelefone,
  emailValido,
  formatarTelefone,
  nomeValido,
  normalizarEmail,
  resumoDeErros,
  senhaValida,
  telefoneValido,
  validarCadastro,
  validarLogin,
} from '@/utils/validacao';

/** Simula a digitação: cada tecla passa pela máscara, como no onChangeText. */
function digitar(teclas: string, inicial = ''): string {
  let valor = inicial;
  for (const tecla of teclas) valor = formatarTelefone(valor + tecla);
  return valor;
}

/** Simula o backspace: tira o último caractere e passa pela máscara. */
function apagar(valor: string, vezes = 1): string {
  let atual = valor;
  for (let i = 0; i < vezes; i += 1) atual = formatarTelefone(atual.slice(0, -1));
  return atual;
}

describe('e-mail', () => {
  it.each(['josefino433@gmail.com', 'ana.souza+rotamap@chapeco.sc.gov.br', 'a@b.co'])(
    'aceita %s',
    (email) => expect(emailValido(email)).toBe(true),
  );

  it.each([
    '',
    'josefino',
    'josefino@',
    '@gmail.com',
    'josefino@gmail',
    'josefino@gmail.c',
    'josefino@@gmail.com',
    'josefino@gmail..com',
    'josefino@.gmail.com',
    'josefino@gmail.com.',
  ])('recusa %p', (email) => expect(emailValido(email)).toBe(false));

  it('ignora espaços nas pontas, comuns depois do autocompletar', () => {
    expect(emailValido('  josefino433@gmail.com ')).toBe(true);
    expect(emailValido('\tjosefino433@gmail.com\n')).toBe(true);
    expect(normalizarEmail('  josefino433@gmail.com ')).toBe('josefino433@gmail.com');
  });

  it('recusa espaço no meio do endereço', () => {
    expect(emailValido('jose fino@gmail.com')).toBe(false);
    expect(emailValido('josefino@gmail .com')).toBe(false);
  });
});

describe('senha e nome', () => {
  it('exige ao menos 8 caracteres na senha', () => {
    expect(senhaValida('1234567')).toBe(false);
    expect(senhaValida('12345678')).toBe(true);
  });

  it('conta espaço como caractere da senha', () => {
    expect(senhaValida('abc defg')).toBe(true);
  });

  it('conta emoji como um caractere só', () => {
    // 7 caracteres, mas 8 unidades UTF-16.
    expect(senhaValida('abcdef🔒')).toBe(false);
  });

  it('exige nome com ao menos 3 caracteres, sem contar espaços das pontas', () => {
    expect(nomeValido('Ana')).toBe(true);
    expect(nomeValido('  Al  ')).toBe(false);
    expect(nomeValido('')).toBe(false);
  });
});

describe('formatarTelefone', () => {
  it('formata celular completo', () => {
    expect(formatarTelefone('49999998888')).toBe('(49) 9 9999-8888');
  });

  it('formata fixo completo', () => {
    expect(formatarTelefone('4933221100')).toBe('(49) 3322-1100');
  });

  it('aplica a máscara de celular tecla a tecla', () => {
    const passos: string[] = [];
    let valor = '';
    for (const tecla of '49999998888') {
      valor = formatarTelefone(valor + tecla);
      passos.push(valor);
    }
    expect(passos).toEqual([
      '(4',
      '(49',
      '(49) 9',
      '(49) 9 9',
      '(49) 9 99',
      '(49) 9 999',
      '(49) 9 9999',
      '(49) 9 9999-8',
      '(49) 9 9999-88',
      '(49) 9 9999-888',
      '(49) 9 9999-8888',
    ]);
  });

  it('aplica a máscara de fixo tecla a tecla', () => {
    expect(digitar('493322')).toBe('(49) 3322');
    expect(digitar('4933221')).toBe('(49) 3322-1');
    expect(digitar('4933221100')).toBe('(49) 3322-1100');
  });

  it('não deixa passar do tamanho da máscara', () => {
    expect(digitar('1', '(49) 9 9999-8888')).toBe('(49) 9 9999-8888');
    expect(digitar('1', '(49) 3322-1100')).toBe('(49) 3322-1100');
  });

  it('mantém o DDD 55 ao digitar um dígito a mais', () => {
    expect(digitar('1', '(55) 9 9234-5678')).toBe('(55) 9 9234-5678');
  });

  it('limpa caracteres estranhos de um número colado', () => {
    expect(formatarTelefone('49 99999.8888')).toBe('(49) 9 9999-8888');
    expect(formatarTelefone('tel: (49)99999-8888 ')).toBe('(49) 9 9999-8888');
    expect(formatarTelefone('49/3322/1100 ramal')).toBe('(49) 3322-1100');
    expect(formatarTelefone('abc')).toBe('');
  });

  it('tira o código do país e o zero de longa distância de um número colado', () => {
    expect(formatarTelefone('+55 (49) 99999-8888')).toBe('(49) 9 9999-8888');
    expect(formatarTelefone('+55 49 3322-1100')).toBe('(49) 3322-1100');
    expect(formatarTelefone('5549999998888')).toBe('(49) 9 9999-8888');
    expect(formatarTelefone('049 99999-8888')).toBe('(49) 9 9999-8888');
    expect(formatarTelefone('+55 049 99999-8888')).toBe('(49) 9 9999-8888');
  });

  it('não confunde o DDD 55 com o código do país', () => {
    expect(formatarTelefone('55999998888')).toBe('(55) 9 9999-8888');
    expect(formatarTelefone('5533221100')).toBe('(55) 3322-1100');
  });

  it('não põe separador depois do último dígito', () => {
    expect(formatarTelefone('49')).toBe('(49');
    expect(formatarTelefone('499')).toBe('(49) 9');
    expect(formatarTelefone('4999999')).toBe('(49) 9 9999');
    expect(formatarTelefone('493322')).toBe('(49) 3322');
  });

  describe('apagando', () => {
    it('apaga o número inteiro até esvaziar o campo', () => {
      const cheio = '(49) 9 9999-8888';
      let valor = cheio;
      let backspaces = 0;
      while (valor && backspaces < cheio.length) {
        valor = apagar(valor);
        backspaces += 1;
      }
      expect(valor).toBe('');
    });

    it('a cada backspace sai um dígito, sem ficar preso num separador', () => {
      expect(apagar('(49) 9 9999-8')).toBe('(49) 9 9999');
      expect(apagar('(49) 9 9999')).toBe('(49) 9 999');
      expect(apagar('(49) 9 9')).toBe('(49) 9');
      expect(apagar('(49) 9')).toBe('(49');
      expect(apagar('(49')).toBe('(4');
      expect(apagar('(4')).toBe('');
      expect(apagar('(49) 3322-1')).toBe('(49) 3322');
    });

    it('apagar um separador no meio não muda os dígitos', () => {
      // Sem o "-", os dígitos são os mesmos e a máscara volta inteira.
      expect(formatarTelefone('(49) 9 99998888')).toBe('(49) 9 9999-8888');
      expect(formatarTelefone('(49 9 9999-8888')).toBe('(49) 9 9999-8888');
    });

    it('apagar o 9 do celular troca para a máscara de fixo', () => {
      expect(formatarTelefone('(49)  3322-1100')).toBe('(49) 3322-1100');
    });

    it('esvaziar tudo de uma vez volta ao campo vazio', () => {
      expect(formatarTelefone('')).toBe('');
      expect(formatarTelefone('(')).toBe('');
      expect(formatarTelefone('() -')).toBe('');
    });
  });
});

describe('telefoneValido e digitosTelefone', () => {
  it('aceita celular com 11 dígitos e fixo com 10', () => {
    expect(telefoneValido('(49) 9 9999-8888')).toBe(true);
    expect(telefoneValido('(49) 3322-1100')).toBe(true);
    expect(digitosTelefone('(49) 9 9999-8888')).toBe('49999998888');
  });

  it('recusa número incompleto', () => {
    expect(telefoneValido('')).toBe(false);
    expect(telefoneValido('(49) 9 9999-888')).toBe(false);
    expect(telefoneValido('(49) 3322-110')).toBe(false);
  });

  it('recusa DDD com zero', () => {
    expect(telefoneValido('10999998888')).toBe(false);
    expect(telefoneValido('(01) 3322-1100')).toBe(false);
  });

  it('recusa fixo que começa com 0 ou 1', () => {
    expect(telefoneValido('4913221100')).toBe(false);
  });
});

describe('validarLogin', () => {
  it('não acusa nada quando e-mail e senha estão certos', () => {
    expect(validarLogin({ email: ' josefino433@gmail.com ', senha: 'x' })).toEqual({});
  });

  it('exige e-mail e senha', () => {
    expect(validarLogin({ email: '   ', senha: '' })).toEqual({
      email: 'Informe seu e-mail.',
      senha: 'Informe sua senha.',
    });
  });

  it('diferencia e-mail vazio de e-mail fora do formato', () => {
    const erros = validarLogin({ email: 'josefino', senha: '123' });
    expect(erros.email).toMatch(/nome@exemplo\.com/);
    expect(erros.senha).toBeUndefined();
  });
});

describe('validarCadastro', () => {
  const valido = {
    nome: 'Josefino Augusto',
    email: 'josefino433@gmail.com',
    telefone: '(49) 9 4002-8922',
    senha: 'rampa-ja-2026',
    confirmacao: 'rampa-ja-2026',
  };

  it('não acusa nada num cadastro completo', () => {
    expect(validarCadastro(valido)).toEqual({});
  });

  it('acusa todos os campos vazios', () => {
    const erros = validarCadastro({ nome: '', email: '', telefone: '', senha: '', confirmacao: '' });
    expect(Object.keys(erros).sort()).toEqual(['confirmacao', 'email', 'nome', 'senha', 'telefone']);
    expect(erros.telefone).toBe('Informe seu telefone com DDD.');
  });

  it('acusa cada regra com uma mensagem própria', () => {
    const erros = validarCadastro({
      nome: 'Al',
      email: 'josefino@gmail',
      telefone: '(49) 9 4002',
      senha: 'curta',
      confirmacao: 'outra',
    });
    expect(erros).toEqual({
      nome: 'O nome precisa ter pelo menos 3 letras.',
      email: 'Confira o e-mail. Ele segue o modelo nome@exemplo.com.',
      telefone: 'Confira o telefone. Use DDD e número, como (49) 9 9999-9999.',
      senha: 'A senha precisa ter pelo menos 8 caracteres.',
      confirmacao: 'As senhas não são iguais.',
    });
  });

  it('compara a confirmação com a senha exatamente como foi digitada', () => {
    expect(validarCadastro({ ...valido, confirmacao: 'rampa-ja-2026 ' }).confirmacao).toBe(
      'As senhas não são iguais.',
    );
  });
});

describe('resumoDeErros', () => {
  it('concorda com a quantidade e some sem erros', () => {
    expect(resumoDeErros(0, 'entrar')).toBeNull();
    expect(resumoDeErros(1, 'entrar')).toBe('Falta 1 informação para entrar.');
    expect(resumoDeErros(3, 'concluir o cadastro')).toBe('Faltam 3 informações para concluir o cadastro.');
  });
});
