/**
 * Regras de validação do login e do cadastro.
 *
 * Módulo puro, sem nenhum import de React Native: assim dá para testar com o
 * Jest sem simular a plataforma, e as mesmas regras podem ir para o backend
 * quando ele existir. As mensagens seguem a WCAG 2.2, critério 3.3.3: dizem o
 * que corrigir, não só que algo deu errado.
 */

export const NOME_MINIMO = 3;
export const SENHA_MINIMO = 8;

/** Erros por campo, no mesmo formato que a nova denúncia usa. */
export type ErrosDe<Campos> = Partial<Record<keyof Campos, string>>;

export type CamposLogin = { email: string; senha: string };

export type CamposCadastro = {
  nome: string;
  email: string;
  telefone: string;
  senha: string;
  confirmacao: string;
};

/*
 * E-mail: algo antes do @, um domínio com pelo menos um ponto e terminação de
 * duas letras ou mais. Não tenta cobrir a RFC 5322 inteira: o objetivo é pegar
 * erro de digitação; quem confirma que o endereço existe é o e-mail de ativação.
 */
const FORMATO_EMAIL = /^[^\s@]+@(?:[^\s@.]+\.)+[^\s@.]{2,}$/;

/**
 * Espaços nas pontas saem: o teclado do celular costuma pôr um depois da
 * sugestão de autocompletar, e a pessoa não vê. Espaço no meio continua erro.
 */
export function normalizarEmail(email: string): string {
  return email.trim();
}

export function emailValido(email: string): boolean {
  return FORMATO_EMAIL.test(normalizarEmail(email));
}

/**
 * Senha vale do jeito que foi digitada, espaços inclusive. Conta caracteres e
 * não unidades UTF-16, para um emoji não valer por dois.
 */
export function senhaValida(senha: string): boolean {
  return Array.from(senha).length >= SENHA_MINIMO;
}

export function nomeValido(nome: string): boolean {
  return Array.from(nome.trim()).length >= NOME_MINIMO;
}

/**
 * Extrai os dígitos de um telefone brasileiro (DDD + número), descartando o
 * que veio junto ao colar de outro lugar: parênteses, traços, pontos, letras,
 * o zero de longa distância e o +55 do país.
 *
 * O 55 só é tratado como código do país quando vem com "+" ou quando sobram
 * 13 dígitos. Sem essas pistas ele pode ser o DDD 55 (centro do RS).
 *
 * Celular tem 11 dígitos e o número começa com 9; fixo tem 10. O excesso é
 * cortado para o campo não crescer além da máscara.
 */
export function digitosTelefone(texto: string): string {
  let digitos = texto.replace(/\D/g, '').replace(/^0+/, '');
  const temCodigoPais = texto.trim().startsWith('+') || digitos.length >= 13;
  if (temCodigoPais && digitos.startsWith('55')) {
    digitos = digitos.slice(2).replace(/^0+/, '');
  }
  const limite = digitos[2] === '9' ? 11 : 10;
  return digitos.slice(0, limite);
}

/**
 * Máscara aplicada enquanto se digita: (49) 9 9999-9999 para celular e
 * (49) 9999-9999 para fixo. O tipo é decidido pelo primeiro dígito depois do
 * DDD, então a máscara já nasce certa em vez de pular de forma no 11º dígito.
 *
 * Nenhum separador é posto depois do último dígito. Se fosse, apagar o ")" ou
 * o "-" não mudaria os dígitos, a máscara voltaria igual e a pessoa ficaria
 * presa sem conseguir apagar.
 */
export function formatarTelefone(texto: string): string {
  const digitos = digitosTelefone(texto);
  if (!digitos) return '';

  const ddd = digitos.slice(0, 2);
  const numero = digitos.slice(2);
  if (!numero) return `(${ddd}`;

  if (numero.startsWith('9')) {
    const meio = numero.slice(1, 5);
    const fim = numero.slice(5, 9);
    return `(${ddd}) 9${meio ? ` ${meio}` : ''}${fim ? `-${fim}` : ''}`;
  }

  const meio = numero.slice(0, 4);
  const fim = numero.slice(4, 8);
  return `(${ddd}) ${meio}${fim ? `-${fim}` : ''}`;
}

/**
 * DDD sem zero (vão de 11 a 99); celular com 11 dígitos começando por 9;
 * fixo com 10 dígitos começando de 2 a 8. Um número de 10 dígitos que começa
 * com 9 é um celular incompleto, e não um fixo.
 */
export function telefoneValido(texto: string): boolean {
  const digitos = digitosTelefone(texto);
  if (!/^[1-9]{2}/.test(digitos)) return false;
  if (digitos.length === 11) return digitos[2] === '9';
  if (digitos.length === 10) return /[2-8]/.test(digitos[2]);
  return false;
}

export function validarLogin({ email, senha }: CamposLogin): ErrosDe<CamposLogin> {
  const erros: ErrosDe<CamposLogin> = {};
  if (!normalizarEmail(email)) erros.email = 'Informe seu e-mail.';
  else if (!emailValido(email)) erros.email = 'Confira o e-mail. Ele segue o modelo nome@exemplo.com.';
  if (!senha) erros.senha = 'Informe sua senha.';
  return erros;
}

export function validarCadastro(campos: CamposCadastro): ErrosDe<CamposCadastro> {
  const erros: ErrosDe<CamposCadastro> = {};

  if (!campos.nome.trim()) erros.nome = 'Informe seu nome.';
  else if (!nomeValido(campos.nome)) erros.nome = `O nome precisa ter pelo menos ${NOME_MINIMO} letras.`;

  if (!normalizarEmail(campos.email)) erros.email = 'Informe seu e-mail.';
  else if (!emailValido(campos.email)) erros.email = 'Confira o e-mail. Ele segue o modelo nome@exemplo.com.';

  if (!digitosTelefone(campos.telefone)) erros.telefone = 'Informe seu telefone com DDD.';
  else if (!telefoneValido(campos.telefone)) {
    erros.telefone = 'Confira o telefone. Use DDD e número, como (49) 9 9999-9999.';
  }

  if (!campos.senha) erros.senha = 'Crie uma senha.';
  else if (!senhaValida(campos.senha)) {
    erros.senha = `A senha precisa ter pelo menos ${SENHA_MINIMO} caracteres.`;
  }

  if (!campos.confirmacao) erros.confirmacao = 'Repita a senha.';
  else if (campos.confirmacao !== campos.senha) erros.confirmacao = 'As senhas não são iguais.';

  return erros;
}

/**
 * Resumo acima do botão, como na nova denúncia. Quem usa leitor de tela ouve
 * quantos campos faltam sem precisar percorrer o formulário inteiro.
 */
export function resumoDeErros(quantidade: number, objetivo: string): string | null {
  if (quantidade <= 0) return null;
  return quantidade === 1
    ? `Falta 1 informação para ${objetivo}.`
    : `Faltam ${quantidade} informações para ${objetivo}.`;
}
