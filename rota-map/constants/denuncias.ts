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
   * nas denúncias registradas pelo app, o ponto que a pessoa confirmou no mapa.
   */
  coordenadas: { latitude: number; longitude: number };
  data: string;
  status: StatusDenuncia;
  /** Vazia quando a pessoa não detalhou o problema. */
  descricao: string;
  /** URL pública da foto no bucket do Supabase, se a pessoa anexou uma. */
  fotoUri?: string;
  /**
   * Se foi a conta logada que registrou. O mapa mostra as denúncias de toda a
   * cidade; a aba Denúncias e o perfil, só as da pessoa.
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

/**
 * Rótulo do botão que marca cada etapa do andamento, na ordem do histórico.
 * A primeira etapa ("Denúncia recebida") nasce marcada e não tem botão.
 */
export const ACOES_ANDAMENTO = ['REGISTRAR VISTORIA', 'INICIAR OBRA', 'CONCLUIR OBRA'] as const;

/** Índice da próxima etapa a marcar (0 a 2 em ACOES_ANDAMENTO), ou `null` se tudo já foi feito. */
export function proximaEtapa(denuncia: Denuncia): number | null {
  const indice = denuncia.historico.findIndex((etapa, posicao) => posicao > 0 && !etapa.concluida);
  return indice === -1 ? null : indice - 1;
}
