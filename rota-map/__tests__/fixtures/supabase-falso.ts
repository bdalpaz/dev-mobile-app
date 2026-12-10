/**
 * Supabase de mentira para os testes: guarda tudo em memória e imita só o que
 * o app usa (sessão anônima, tabela `denuncias`, bucket de fotos e canal ao
 * vivo). Use com `jest.mock('@/lib/supabase', () => require('./fixtures/supabase-falso'))`.
 */
import type { LinhaDenuncia } from '@/contexts/denuncias';

type Retorno<T> = Promise<{ data: T; error: { message: string } | null }>;
type Mudanca = { eventType: 'INSERT' | 'UPDATE' | 'DELETE'; new: object; old: object };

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
  sessao: null as { user: { id: string } } | null,
  idAnonimo: 'usuario-da-pessoa',
  falharLogin: false,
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
  banco.idAnonimo = 'usuario-da-pessoa';
  banco.falharLogin = false;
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

/** Simula uma mudança vinda de outro aparelho ou da prefeitura. */
export function emitir(mudanca: Mudanca) {
  banco.ouvintes.forEach((ouvinte) => ouvinte(mudanca));
}

function erro(mensagem: string) {
  return { message: mensagem };
}

function tabelaDenuncias() {
  return {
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
            descricao: '',
            vistoria_em: null,
            obra_iniciada_em: null,
            obra_concluida_em: null,
            criada_em: new Date().toISOString(),
            ...(valores as Pick<
              LinhaDenuncia,
              'problema' | 'rua' | 'numero' | 'complemento' | 'bairro' | 'latitude' | 'longitude' | 'foto_path'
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
    signInAnonymously: () => {
      if (banco.falharLogin) return Promise.resolve({ data: { user: null }, error: erro('limite') });
      banco.sessao = { user: { id: banco.idAnonimo } };
      return Promise.resolve({ data: { user: banco.sessao.user }, error: null });
    },
    onAuthStateChange: () => ({ data: { subscription: { unsubscribe: () => {} } } }),
    startAutoRefresh: () => {},
    stopAutoRefresh: () => {},
  },
  from: (tabela: string) => {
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
