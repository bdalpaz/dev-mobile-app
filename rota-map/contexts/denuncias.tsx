import { ReactNode, createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';

import { Coordenadas } from '@/constants/bairros';
import { Denuncia, StatusDenuncia } from '@/constants/denuncias';
import { BUCKET_FOTOS, supabase } from '@/lib/supabase';

import { useSessao } from './sessao';

/** O que a tela de nova denúncia coleta. O resto (protocolo, data, situação) vem do banco. */
export type NovaDenuncia = {
  problema: string;
  rua: string;
  numero: string;
  complemento: string;
  bairro: string;
  /** Opcional: detalhes que ajudam a vistoria. */
  descricao: string;
  /** Ponto que a pessoa confirmou no mapa do formulário. */
  coordenadas: Coordenadas;
  /** URI local da foto, se a pessoa anexou. É enviada ao bucket antes do registro. */
  fotoUri?: string;
};

/** Uma linha da tabela `denuncias`, como o Supabase devolve (ver supabase/schema.sql). */
export type LinhaDenuncia = {
  id: number;
  protocolo: string;
  autor: string | null;
  problema: string;
  rua: string;
  numero: string;
  complemento: string | null;
  bairro: string;
  latitude: number;
  longitude: number;
  descricao: string;
  foto_path: string | null;
  vistoria_em: string | null;
  obra_iniciada_em: string | null;
  obra_concluida_em: string | null;
  criada_em: string;
};

export type EstadoDenuncias = 'carregando' | 'pronto' | 'erro';

type ContextoDenuncias = {
  /** Todas as denúncias da cidade, das mais recentes para as mais antigas. */
  todas: Denuncia[];
  /** Só as registradas pela conta logada. */
  minhas: Denuncia[];
  estado: EstadoDenuncias;
  recarregar: () => void;
  buscar: (id: string | undefined) => Denuncia | undefined;
  /** Envia a foto (se houver) e grava a denúncia. Rejeita com mensagem em pt-BR. */
  registrar: (nova: NovaDenuncia) => Promise<Denuncia>;
  /**
   * Só para administradores: marca a próxima etapa do andamento com a data de
   * hoje, ou desfaz a última marcada. Rejeitam com mensagem em pt-BR.
   */
  avancarEtapa: (id: string) => Promise<void>;
  desfazerEtapa: (id: string) => Promise<void>;
};

/** Colunas do andamento, na ordem das etapas 2, 3 e 4 do histórico. */
const COLUNAS_ETAPAS = ['vistoria_em', 'obra_iniciada_em', 'obra_concluida_em'] as const;

/** Hoje no fuso do aparelho, no formato das colunas `date`. */
function hoje() {
  const agora = new Date();
  const mes = String(agora.getMonth() + 1).padStart(2, '0');
  const dia = String(agora.getDate()).padStart(2, '0');
  return `${agora.getFullYear()}-${mes}-${dia}`;
}

const Contexto = createContext<ContextoDenuncias | null>(null);

/** "2026-10-15" → "15/10/2026", sem passar por Date para não sofrer com fuso. */
function formatarDia(dia: string | null) {
  if (!dia) return null;
  const [ano, mes, data] = dia.slice(0, 10).split('-');
  return `${data}/${mes}/${ano}`;
}

/** Instante → dia no fuso do aparelho, que é o da pessoa. */
function formatarInstante(instante: string) {
  const data = new Date(instante);
  const dia = String(data.getDate()).padStart(2, '0');
  const mes = String(data.getMonth() + 1).padStart(2, '0');
  return `${dia}/${mes}/${data.getFullYear()}`;
}

/** A situação não é guardada no banco: sai das datas do andamento. */
function situacao(linha: LinhaDenuncia): StatusDenuncia {
  if (linha.obra_concluida_em) return 'resolvida';
  if (linha.obra_iniciada_em) return 'execucao';
  return 'analise';
}

export function converterLinha(linha: LinhaDenuncia, usuarioId: string | null): Denuncia {
  const recebida = formatarInstante(linha.criada_em);
  const vistoria = formatarDia(linha.vistoria_em);
  const obraIniciada = formatarDia(linha.obra_iniciada_em);
  const obraConcluida = formatarDia(linha.obra_concluida_em);

  return {
    id: String(linha.id),
    protocolo: linha.protocolo,
    problema: linha.problema,
    rua: linha.rua,
    numero: linha.numero,
    complemento: linha.complemento ?? undefined,
    bairro: linha.bairro,
    coordenadas: { latitude: linha.latitude, longitude: linha.longitude },
    data: recebida,
    status: situacao(linha),
    descricao: linha.descricao,
    fotoUri: linha.foto_path
      ? supabase.storage.from(BUCKET_FOTOS).getPublicUrl(linha.foto_path).data.publicUrl
      : undefined,
    minha: usuarioId !== null && linha.autor === usuarioId,
    historico: [
      { etapa: 'Denúncia recebida', data: recebida, concluida: true },
      { etapa: 'Vistoria no local', data: vistoria, concluida: vistoria !== null },
      { etapa: 'Obra em andamento', data: obraIniciada, concluida: obraIniciada !== null },
      { etapa: 'Obra concluída', data: obraConcluida, concluida: obraConcluida !== null },
    ],
  };
}

const TIPOS_FOTO: Record<string, string> = {
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  png: 'image/png',
  webp: 'image/webp',
  heic: 'image/heic',
};

/**
 * Tipo e extensão da foto. No celular a URI termina com a extensão; no
 * navegador é um `blob:` sem extensão, e o tipo vem do próprio arquivo.
 */
function tipoDaFoto(uri: string, tipoInformado: string | null) {
  const extensao = uri.split('?')[0].split('.').pop()?.toLowerCase() ?? '';
  if (TIPOS_FOTO[extensao]) return { extensao: extensao === 'jpeg' ? 'jpg' : extensao, tipo: TIPOS_FOTO[extensao] };
  const porTipo = Object.entries(TIPOS_FOTO).find(([, tipo]) => tipo === tipoInformado);
  return porTipo ? { extensao: porTipo[0], tipo: porTipo[1] } : { extensao: 'jpg', tipo: 'image/jpeg' };
}

/** Insere ou atualiza pela chave, mantendo a lista da mais recente para a mais antiga. */
function mesclar(lista: LinhaDenuncia[], linha: LinhaDenuncia) {
  const outras = lista.filter((item) => item.id !== linha.id);
  return [linha, ...outras].sort((a, b) => b.criada_em.localeCompare(a.criada_em));
}

export function DenunciasProvider({ children }: { children: ReactNode }) {
  const { usuarioId } = useSessao();
  const [linhas, setLinhas] = useState<LinhaDenuncia[]>([]);
  const [estado, setEstado] = useState<EstadoDenuncias>('carregando');
  const [tentativa, setTentativa] = useState(0);

  // Carga inicial e atualização ao vivo: denúncia nova de outro aparelho ou
  // andamento atualizado pela prefeitura aparece sem recarregar.
  useEffect(() => {
    let ativo = true;

    async function carregar() {
      setEstado('carregando');
      const { data, error } = await supabase
        .from('denuncias')
        .select('*')
        .order('criada_em', { ascending: false });
      if (!ativo) return;
      if (error) {
        setEstado('erro');
        return;
      }
      setLinhas(data as LinhaDenuncia[]);
      setEstado('pronto');
    }

    carregar().catch(() => ativo && setEstado('erro'));

    const canal = supabase
      .channel('denuncias')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'denuncias' }, (mudanca) => {
        if (mudanca.eventType === 'DELETE') {
          const removida = mudanca.old as Partial<LinhaDenuncia>;
          setLinhas((lista) => lista.filter((item) => item.id !== removida.id));
        } else {
          setLinhas((lista) => mesclar(lista, mudanca.new as LinhaDenuncia));
        }
      })
      .subscribe();

    return () => {
      ativo = false;
      supabase.removeChannel(canal);
    };
  }, [tentativa]);

  const recarregar = useCallback(() => setTentativa((valor) => valor + 1), []);

  const registrar = useCallback(
    async (nova: NovaDenuncia) => {
      if (!usuarioId) {
        throw new Error('Entre na sua conta para registrar uma denúncia.');
      }

      let fotoPath: string | null = null;
      if (nova.fotoUri) {
        const arquivo = await fetch(nova.fotoUri);
        const conteudo = await arquivo.arrayBuffer();
        const { extensao, tipo } = tipoDaFoto(nova.fotoUri, arquivo.headers.get('content-type'));
        // A pasta com o id da pessoa é exigida pela regra do bucket.
        const caminho = `${usuarioId}/${Date.now()}.${extensao}`;
        const { error } = await supabase.storage
          .from(BUCKET_FOTOS)
          .upload(caminho, conteudo, { contentType: tipo, upsert: false });
        if (error) throw new Error('Não foi possível enviar a foto. Confira a internet e tente de novo.');
        fotoPath = caminho;
      }

      const { latitude, longitude } = nova.coordenadas;
      const { data, error } = await supabase
        .from('denuncias')
        .insert({
          problema: nova.problema.trim(),
          rua: nova.rua.trim(),
          numero: nova.numero.trim(),
          complemento: nova.complemento.trim() || null,
          bairro: nova.bairro,
          latitude,
          longitude,
          descricao: nova.descricao.trim(),
          foto_path: fotoPath,
        })
        .select()
        .single();
      if (error || !data) {
        throw new Error('Não foi possível registrar a denúncia. Confira a internet e tente de novo.');
      }

      const linha = data as LinhaDenuncia;
      setLinhas((lista) => mesclar(lista, linha));
      return converterLinha(linha, usuarioId);
    },
    [usuarioId]
  );

  /** Grava uma coluna do andamento. Quem não é admin é barrado pela regra do banco. */
  const gravarEtapa = useCallback(
    async (id: string, coluna: (typeof COLUNAS_ETAPAS)[number], valor: string | null) => {
      const { data, error } = await supabase
        .from('denuncias')
        .update({ [coluna]: valor })
        .eq('id', Number(id))
        .select()
        .single();
      // Sem linha de volta: a regra de update recusou (conta sem permissão).
      if (error || !data) {
        throw new Error(
          error?.code === 'PGRST116'
            ? 'Só a equipe da prefeitura pode atualizar o andamento.'
            : 'Não foi possível atualizar o andamento. Confira a internet e tente de novo.'
        );
      }
      setLinhas((lista) => mesclar(lista, data as LinhaDenuncia));
    },
    []
  );

  const avancarEtapa = useCallback(
    async (id: string) => {
      const linha = linhas.find((item) => String(item.id) === id);
      const proxima = linha && COLUNAS_ETAPAS.find((coluna) => !linha[coluna]);
      if (!proxima) return;
      await gravarEtapa(id, proxima, hoje());
    },
    [linhas, gravarEtapa]
  );

  const desfazerEtapa = useCallback(
    async (id: string) => {
      const linha = linhas.find((item) => String(item.id) === id);
      const ultima = linha && [...COLUNAS_ETAPAS].reverse().find((coluna) => linha[coluna]);
      if (!ultima) return;
      await gravarEtapa(id, ultima, null);
    },
    [linhas, gravarEtapa]
  );

  const todas = useMemo(() => linhas.map((linha) => converterLinha(linha, usuarioId)), [linhas, usuarioId]);

  const valor = useMemo<ContextoDenuncias>(
    () => ({
      todas,
      minhas: todas.filter((denuncia) => denuncia.minha),
      estado,
      recarregar,
      buscar: (id) => todas.find((denuncia) => denuncia.id === id),
      registrar,
      avancarEtapa,
      desfazerEtapa,
    }),
    [todas, estado, recarregar, registrar, avancarEtapa, desfazerEtapa]
  );

  return <Contexto.Provider value={valor}>{children}</Contexto.Provider>;
}

export function useDenuncias() {
  const contexto = useContext(Contexto);
  if (!contexto) {
    throw new Error('useDenuncias precisa estar dentro de <DenunciasProvider>.');
  }
  return contexto;
}

export function contarPorStatus(lista: Denuncia[], status: StatusDenuncia) {
  return lista.filter((denuncia) => denuncia.status === status).length;
}
