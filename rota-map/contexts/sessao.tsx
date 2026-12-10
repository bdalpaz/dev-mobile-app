import type { User } from '@supabase/supabase-js';
import { ReactNode, createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';

import { supabase } from '@/lib/supabase';
import { mensagemDeErroAuth } from '@/utils/mensagensAuth';

/** O que a pessoa informou no cadastro e o papel dela (ver tabela `perfis`). */
export type Perfil = {
  nome: string;
  telefone: string;
  /** Equipe da prefeitura: pode atualizar o andamento das denúncias. */
  admin: boolean;
  /** Mês e ano em que a conta foi criada, como "setembro de 2026". */
  desde: string;
};

export type DadosCadastro = { nome: string; email: string; telefone: string; senha: string };

/**
 * `entrou`: a conta já está logada. `confirmar-email`: o projeto do Supabase
 * pede confirmação por e-mail, e a pessoa só entra depois de clicar no link.
 */
export type ResultadoCadastro = 'entrou' | 'confirmar-email';

type ContextoSessao = {
  /** Id da conta logada; `null` quando ninguém entrou. */
  usuarioId: string | null;
  email: string | null;
  /** `null` sem login. Logo depois de entrar, vem dos dados da conta até a tabela responder. */
  perfil: Perfil | null;
  /** `carregando` só na abertura do app, enquanto a sessão guardada é lida. */
  estado: 'carregando' | 'pronta';
  /** Rejeitam com mensagem em pt-BR, pronta para mostrar na tela. */
  entrar: (email: string, senha: string) => Promise<void>;
  cadastrar: (dados: DadosCadastro) => Promise<ResultadoCadastro>;
  sair: () => Promise<void>;
};

const Contexto = createContext<ContextoSessao | null>(null);

const MESES = [
  'janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho',
  'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro',
];

/** "2026-09-14T…" → "setembro de 2026", no fuso do aparelho. */
export function mesEAno(instante: string) {
  const data = new Date(instante);
  return `${MESES[data.getMonth()]} de ${data.getFullYear()}`;
}

/** Perfil a partir do que o cadastro guardou na própria conta. */
function perfilDaConta(usuario: User): Perfil {
  const dados = usuario.user_metadata ?? {};
  return {
    nome: typeof dados.nome === 'string' ? dados.nome : '',
    telefone: typeof dados.telefone === 'string' ? dados.telefone : '',
    admin: false,
    desde: mesEAno(usuario.created_at),
  };
}

/** A versão 1.1 criava contas anônimas; elas não registram mais nada e contam como "sem login". */
function contaValida(usuario: User | null | undefined) {
  return usuario && !usuario.is_anonymous ? usuario : null;
}

/**
 * Conta da pessoa: lê a sessão guardada no aparelho, entra, cadastra e sai.
 * O perfil (nome, telefone e se é da prefeitura) vem da tabela `perfis`.
 */
export function SessaoProvider({ children }: { children: ReactNode }) {
  const [usuario, setUsuario] = useState<User | null>(null);
  const [estado, setEstado] = useState<'carregando' | 'pronta'>('carregando');
  const [perfil, setPerfil] = useState<Perfil | null>(null);

  useEffect(() => {
    let ativo = true;

    /*
     * Troca o usuário só quando a conta muda. A renovação do token (a cada
     * hora) traz um objeto novo da mesma conta, e isso não deve recarregar o
     * perfil nem as telas.
     */
    function definir(novo: User | null) {
      setUsuario((anterior) => (anterior?.id === novo?.id ? anterior : novo));
    }

    async function lerSessaoGuardada() {
      const { data } = await supabase.auth.getSession();
      const guardada = data.session?.user;
      if (guardada?.is_anonymous) await supabase.auth.signOut({ scope: 'local' });
      if (!ativo) return;
      definir(contaValida(guardada));
      setEstado('pronta');
    }

    // Sem sessão legível (armazenamento corrompido, por exemplo), segue sem login.
    lerSessaoGuardada().catch(() => ativo && setEstado('pronta'));

    // Só guarda o estado: chamar o Supabase aqui dentro pode travar o cliente.
    const { data: inscricao } = supabase.auth.onAuthStateChange((_evento, sessao) => {
      if (ativo) definir(contaValida(sessao?.user));
    });

    return () => {
      ativo = false;
      inscricao.subscription.unsubscribe();
    };
  }, []);

  useEffect(() => {
    if (!usuario) {
      setPerfil(null);
      return;
    }
    let ativo = true;
    setPerfil(perfilDaConta(usuario));

    // Sem resposta (rede, perfil ausente), fica o perfil da conta, sem admin.
    supabase
      .from('perfis')
      .select('nome, telefone, admin, criado_em')
      .eq('id', usuario.id)
      .maybeSingle()
      .then(({ data }) => {
        if (!ativo || !data) return;
        setPerfil({
          nome: data.nome || perfilDaConta(usuario).nome,
          telefone: data.telefone,
          admin: data.admin === true,
          desde: mesEAno(data.criado_em),
        });
      });

    return () => {
      ativo = false;
    };
  }, [usuario]);

  const entrar = useCallback(async (email: string, senha: string) => {
    const { error } = await supabase.auth.signInWithPassword({ email, password: senha });
    if (error) throw new Error(mensagemDeErroAuth(error, 'entrar'));
  }, []);

  const cadastrar = useCallback(async ({ nome, email, telefone, senha }: DadosCadastro) => {
    const { data, error } = await supabase.auth.signUp({
      email,
      password: senha,
      // Vai para raw_user_meta_data; o gatilho do banco copia para `perfis`.
      options: { data: { nome, telefone } },
    });
    if (error) throw new Error(mensagemDeErroAuth(error, 'cadastrar'));
    // Com confirmação de e-mail ligada, um e-mail já usado volta sem erro e
    // sem identidades, para não revelar quem tem conta.
    if (data.user && data.user.identities?.length === 0) {
      throw new Error(mensagemDeErroAuth({ code: 'user_already_exists' }, 'cadastrar'));
    }
    return data.session ? 'entrou' : 'confirmar-email';
  }, []);

  const sair = useCallback(async () => {
    // `local`: sai deste aparelho mesmo sem internet.
    await supabase.auth.signOut({ scope: 'local' });
  }, []);

  const valor = useMemo<ContextoSessao>(
    () => ({
      usuarioId: usuario?.id ?? null,
      email: usuario?.email ?? null,
      perfil,
      estado,
      entrar,
      cadastrar,
      sair,
    }),
    [usuario, perfil, estado, entrar, cadastrar, sair]
  );

  return <Contexto.Provider value={valor}>{children}</Contexto.Provider>;
}

export function useSessao() {
  const contexto = useContext(Contexto);
  if (!contexto) {
    throw new Error('useSessao precisa estar dentro de <SessaoProvider>.');
  }
  return contexto;
}
