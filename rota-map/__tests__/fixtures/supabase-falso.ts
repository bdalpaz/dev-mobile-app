/**
 * Supabase de mentira para os testes: guarda tudo em memória e imita só o que
 * o app usa (login com e-mail e senha, tabelas `denuncias` e `perfis`, bucket
 * de fotos e canal ao vivo). Use com `jest.mock('@/lib/supabase', () => require('./fixtures/supabase-falso'))`.
 */
import type { LinhaDenuncia } from '@/contexts/denuncias';

type Retorno<T> = Promise<{ data: T; error: { message: string } | null }>;
type Mudanca = { eventType: 'INSERT' | 'UPDATE' | 'DELETE'; new: object; old: object };

type UsuarioFalso = {
  id: string;
  email: string;
  is_anonymous: boolean;
  created_at: string;
  user_metadata: Record<string, unknown>;
};
type Sessao = { user: UsuarioFalso };
type Conta = { senha: string; usuario: UsuarioFalso };
type PerfilFalso = { nome: string; telefone: string; admin: boolean; criado_em: string };

export function usuarioFalso(id: string, extras: Partial<UsuarioFalso> = {}): UsuarioFalso {
  return {
    id,
    email: `${id}@exemplo.com`,
    is_anonymous: false,
    created_at: '2026-09-14T13:00:00Z',
    user_metadata: {},
    ...extras,
  };
}

export const BUCKET_FOTOS = 'fotos';

/** Linhas como o banco devolve: uma de outra pessoa e uma resolvida com foto. */
export function linhasDeExemplo(): LinhaDenuncia[] {
  return [
    {
      id: 2,
      protocolo: '2026-0477',
      autor: null,
      problema: 'Calçada obstruída',
      rua: 'Avenida Getúlio Vargas',
      numero: '420',
      complemento: null,
      bairro: 'Centro',
      latitude: -27.1023,
      longitude: -52.6151,
      descricao: 'Mesas de bar ocupam a calçada.',
      foto_path: null,
      vistoria_em: null,
      obra_iniciada_em: null,
      obra_concluida_em: null,
      criada_em: '2026-10-09T13:00:00Z',
    },
    {
      id: 1,
      protocolo: '2026-0459',
      autor: 'usuario-da-pessoa',
      problema: 'Piso tátil interrompido',
      rua: 'Rua Nereu Ramos',
      numero: '877',
      complemento: 'Ponto de ônibus',
      bairro: 'Bela Vista',
      latitude: -27.0791,
      longitude: -52.6193,
      descricao: '',
      foto_path: 'usuario-da-pessoa/1.jpg',
      vistoria_em: '2026-10-04',
      obra_iniciada_em: '2026-10-07',
      obra_concluida_em: '2026-10-14',
      criada_em: '2026-10-02T13:00:00Z',
    },
  ];
}

/** Estado do banco falso. Os testes mexem aqui para montar cada cenário. */
export const banco = {
  sessao: null as Sessao | null,
  /** Contas cadastradas, pela chave do e-mail. */
  contas: {} as Record<string, Conta>,
  perfis: {} as Record<string, PerfilFalso>,
  /** Simula o projeto com "Confirm email" ligado: o cadastro não devolve sessão. */
  exigirConfirmacao: false,
  saidas: 0,
  ouvintesAuth: [] as ((evento: string, sessao: Sessao | null) => void)[],
  falharAtualizacao: false,
  /** Simula a regra de update do banco: só admins alteram o andamento. */
  admin: false,
  atualizadas: [] as { id: number; valores: Record<string, unknown> }[],
  falharLeitura: false,
  falharInsercao: false,
  falharUpload: false,
  linhas: [] as LinhaDenuncia[],
  inseridas: [] as Record<string, unknown>[],
  uploads: [] as { caminho: string; tipo: string | undefined }[],
  proximoProtocolo: 482,
  ouvintes: [] as ((mudanca: Mudanca) => void)[],
  canaisRemovidos: 0,
};

export function reiniciarBanco() {
  banco.sessao = null;
  banco.contas = {};
  banco.perfis = {};
  banco.exigirConfirmacao = false;
  banco.saidas = 0;
  banco.ouvintesAuth = [];
  banco.falharAtualizacao = false;
  banco.admin = false;
  banco.atualizadas = [];
  banco.falharLeitura = false;
  banco.falharInsercao = false;
  banco.falharUpload = false;
  banco.linhas = linhasDeExemplo();
  banco.inseridas = [];
  banco.uploads = [];
  banco.proximoProtocolo = 482;
  banco.ouvintes = [];
  banco.canaisRemovidos = 0;
}

/** Deixa a pessoa logada antes de montar os contextos, como uma sessão guardada no aparelho. */
export function entrarComo(id: string, extras: Partial<UsuarioFalso> = {}) {
  banco.sessao = { user: usuarioFalso(id, extras) };
}

function mudarSessao(evento: string, sessao: Sessao | null) {
  banco.sessao = sessao;
  banco.ouvintesAuth.forEach((ouvinte) => ouvinte(evento, sessao));
}

/** Simula uma mudança vinda de outro aparelho ou da prefeitura. */
export function emitir(mudanca: Mudanca) {
  banco.ouvintes.forEach((ouvinte) => ouvinte(mudanca));
}

function erro(mensagem: string, code?: string) {
  return { message: mensagem, code };
}

function tabelaPerfis() {
  return {
    select: () => ({
      eq: (_coluna: string, id: string) => ({
        maybeSingle: (): Retorno<PerfilFalso | null> =>
          Promise.resolve({ data: banco.perfis[id] ?? null, error: null }),
      }),
    }),
  };
}

function tabelaDenuncias() {
  return {
    update: (valores: Record<string, unknown>) => ({
      eq: (_coluna: string, id: number) => ({
        select: () => ({
          single: (): Retorno<LinhaDenuncia | null> => {
            if (banco.falharAtualizacao) return Promise.resolve({ data: null, error: erro('sem rede') });
            if (!banco.admin) {
              return Promise.resolve({ data: null, error: { message: 'nenhuma linha', code: 'PGRST116' } });
            }
            banco.atualizadas.push({ id, valores });
            const linha = banco.linhas.find((item) => item.id === id);
            if (!linha) return Promise.resolve({ data: null, error: erro('não achou') });
            Object.assign(linha, valores);
            return Promise.resolve({ data: { ...linha }, error: null });
          },
        }),
      }),
    }),
    select: () => ({
      order: (): Retorno<LinhaDenuncia[] | null> =>
        Promise.resolve(
          banco.falharLeitura
            ? { data: null, error: erro('sem rede') }
            : { data: [...banco.linhas], error: null }
        ),
    }),
    insert: (valores: Record<string, unknown>) => ({
      select: () => ({
        single: (): Retorno<LinhaDenuncia | null> => {
          if (banco.falharInsercao) return Promise.resolve({ data: null, error: erro('recusado') });
          banco.inseridas.push(valores);
          const linha: LinhaDenuncia = {
            id: Math.max(0, ...banco.linhas.map((item) => item.id)) + 1,
            protocolo: `2026-${String(banco.proximoProtocolo++).padStart(4, '0')}`,
            autor: banco.sessao?.user.id ?? null,
            vistoria_em: null,
            obra_iniciada_em: null,
            obra_concluida_em: null,
            criada_em: new Date().toISOString(),
            ...(valores as Pick<
              LinhaDenuncia,
              | 'problema'
              | 'rua'
              | 'numero'
              | 'complemento'
              | 'bairro'
              | 'latitude'
              | 'longitude'
              | 'descricao'
              | 'foto_path'
            >),
          };
          banco.linhas = [linha, ...banco.linhas];
          return Promise.resolve({ data: linha, error: null });
        },
      }),
    }),
  };
}

export const supabase = {
  auth: {
    getSession: () => Promise.resolve({ data: { session: banco.sessao }, error: null }),
    signInWithPassword: ({ email, password }: { email: string; password: string }) => {
      const conta = banco.contas[email];
      if (!conta || conta.senha !== password) {
        return Promise.resolve({ data: { session: null }, error: erro('Invalid', 'invalid_credentials') });
      }
      mudarSessao('SIGNED_IN', { user: conta.usuario });
      return Promise.resolve({ data: { session: banco.sessao }, error: null });
    },
    signUp: ({
      email,
      password,
      options,
    }: {
      email: string;
      password: string;
      options?: { data?: Record<string, unknown> };
    }) => {
      if (banco.contas[email]) {
        return Promise.resolve({ data: { user: null, session: null }, error: erro('existe', 'user_already_exists') });
      }
      const usuario = usuarioFalso(`id-${email}`, { email, user_metadata: options?.data ?? {} });
      banco.contas[email] = { senha: password, usuario };
      if (banco.exigirConfirmacao) {
        return Promise.resolve({ data: { user: { ...usuario, identities: [{}] }, session: null }, error: null });
      }
      mudarSessao('SIGNED_IN', { user: usuario });
      return Promise.resolve({ data: { user: { ...usuario, identities: [{}] }, session: banco.sessao }, error: null });
    },
    signOut: () => {
      banco.saidas += 1;
      mudarSessao('SIGNED_OUT', null);
      return Promise.resolve({ error: null });
    },
    onAuthStateChange: (ouvinte: (evento: string, sessao: Sessao | null) => void) => {
      banco.ouvintesAuth.push(ouvinte);
      return {
        data: {
          subscription: {
            unsubscribe: () => {
              banco.ouvintesAuth = banco.ouvintesAuth.filter((item) => item !== ouvinte);
            },
          },
        },
      };
    },
    startAutoRefresh: () => {},
    stopAutoRefresh: () => {},
  },
  from: (tabela: string) => {
    if (tabela === 'perfis') return tabelaPerfis();
    if (tabela !== 'denuncias') throw new Error(`tabela inesperada: ${tabela}`);
    return tabelaDenuncias();
  },
  storage: {
    from: () => ({
      upload: (caminho: string, _conteudo: unknown, opcoes?: { contentType?: string }) => {
        if (banco.falharUpload) return Promise.resolve({ data: null, error: erro('grande demais') });
        banco.uploads.push({ caminho, tipo: opcoes?.contentType });
        return Promise.resolve({ data: { path: caminho }, error: null });
      },
      getPublicUrl: (caminho: string) => ({
        data: { publicUrl: `https://exemplo.supabase.co/storage/v1/object/public/fotos/${caminho}` },
      }),
    }),
  },
  channel: () => {
    const canal = {
      on: (_tipo: string, _filtro: object, ouvinte: (mudanca: Mudanca) => void) => {
        banco.ouvintes.push(ouvinte);
        return canal;
      },
      subscribe: () => canal,
    };
    return canal;
  },
  removeChannel: () => {
    banco.canaisRemovidos += 1;
    banco.ouvintes = [];
  },
};
