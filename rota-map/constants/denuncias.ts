/**
 * Forma da denúncia que as telas consomem. Os dados vêm do Supabase e são
 * convertidos em `contexts/denuncias.tsx` (a tabela está em supabase/schema.sql).
 */

export type StatusDenuncia = 'analise' | 'execucao' | 'resolvida';

export type EtapaHistorico = {
  etapa: string;
  data: string | null;
  concluida: boolean;
};

export type Denuncia = {
  id: string;
  protocolo: string;
  problema: string;
  rua: string;
  numero: string;
  complemento?: string;
  bairro: string;
  /**
   * Ponto do marcador no mapa. Nos exemplos, posição aproximada na rua indicada;
   * nas denúncias registradas pelo app, o centro do bairro escolhido.
   */
  coordenadas: { latitude: number; longitude: number };
  data: string;
  status: StatusDenuncia;
  /** Vazia quando a pessoa não detalhou o problema. */
  descricao: string;
  /** URL pública da foto no bucket do Supabase, se a pessoa anexou uma. */
  fotoUri?: string;
  /**
   * Se foi este aparelho (a conta anônima dele) que registrou. O mapa mostra as
   * denúncias de toda a cidade; a aba Denúncias e o perfil, só as dele.
   */
  minha: boolean;
  historico: EtapaHistorico[];
};

/** Rótulo e ícone de cada status. O ícone evita depender só da cor (WCAG 1.4.1). */
export const STATUS: Record<
  StatusDenuncia,
  { rotulo: string; icone: 'clock' | 'tool' | 'check'; tom: 'claro' | 'marca' | 'escuro' }
> = {
  analise: { rotulo: 'Em análise', icone: 'clock', tom: 'claro' },
  execucao: { rotulo: 'Em execução', icone: 'tool', tom: 'marca' },
  resolvida: { rotulo: 'Resolvida', icone: 'check', tom: 'escuro' },
};

/** Perfil fictício: o login é anônimo, então não há nome nem e-mail de verdade. */
export const USUARIO = {
  nome: 'Josefino Augusto',
  email: 'josefino433@gmail.com',
  telefone: '(49) 9 4002-8922',
  bairro: 'Centro',
  desde: 'setembro de 2026',
} as const;
