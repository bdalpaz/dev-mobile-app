import { ReactNode, createContext, useCallback, useContext, useMemo, useRef, useState } from 'react';

import { centroDoBairro } from '@/constants/bairros';
import { DENUNCIAS_INICIAIS, Denuncia, StatusDenuncia } from '@/constants/denuncias';

/** O que a tela de nova denúncia coleta. O resto (protocolo, data, status) nasce aqui. */
export type NovaDenuncia = {
  problema: string;
  rua: string;
  numero: string;
  complemento: string;
  bairro: string;
  /** URI local da foto, se a pessoa anexou. Com backend, é o arquivo a enviar. */
  fotoUri?: string;
};

type ContextoDenuncias = {
  /** Todas as denúncias da cidade, das mais recentes para as mais antigas. */
  todas: Denuncia[];
  /** Só as registradas pela pessoa logada. */
  minhas: Denuncia[];
  buscar: (id: string | undefined) => Denuncia | undefined;
  registrar: (nova: NovaDenuncia) => Denuncia;
};

const Contexto = createContext<ContextoDenuncias | null>(null);

function hoje() {
  const data = new Date();
  const dia = String(data.getDate()).padStart(2, '0');
  const mes = String(data.getMonth() + 1).padStart(2, '0');
  return `${dia}/${mes}/${data.getFullYear()}`;
}

/** Próximo protocolo do ano, no formato AAAA-NNNN usado pela prefeitura. */
function proximoProtocolo(lista: Denuncia[]) {
  const ano = String(new Date().getFullYear());
  const ultimo = lista
    .filter((denuncia) => denuncia.protocolo.startsWith(`${ano}-`))
    .reduce((maior, denuncia) => Math.max(maior, Number(denuncia.protocolo.slice(5))), 0);
  return `${ano}-${String(ultimo + 1).padStart(4, '0')}`;
}

/**
 * Guarda as denúncias em memória enquanto o app está aberto. Na maquete é o
 * que faz uma denúncia nova aparecer no mapa, na lista e no perfil; com
 * backend, `registrar` vira o POST e `todas` a resposta do GET.
 */
export function DenunciasProvider({ children }: { children: ReactNode }) {
  const [todas, setTodas] = useState<Denuncia[]>(DENUNCIAS_INICIAIS);
  /**
   * Cópia sempre atual da lista. `registrar` precisa devolver a denúncia na
   * hora, então não dá para calcular id e protocolo dentro do `setTodas`; e o
   * `todas` do último render não enxerga uma chamada feita logo antes, o que
   * gerava id e protocolo repetidos em dois registros seguidos.
   */
  const atual = useRef(todas);

  const registrar = useCallback(
    (nova: NovaDenuncia) => {
      const lista = atual.current;
      const data = hoje();
      const denuncia: Denuncia = {
        id: String(Math.max(0, ...lista.map((item) => Number(item.id))) + 1),
        protocolo: proximoProtocolo(lista),
        problema: nova.problema.trim(),
        rua: nova.rua.trim(),
        numero: nova.numero.trim(),
        complemento: nova.complemento.trim() || undefined,
        bairro: nova.bairro,
        // O formulário não pede o ponto exato, então o marcador nasce no centro
        // do bairro. Com geocodificação do endereço, troca-se só esta linha.
        coordenadas: centroDoBairro(nova.bairro),
        data,
        status: 'analise',
        descricao: '',
        // Na maquete a foto fica só como URI local. Com backend, o arquivo sobe
        // aqui (upload) e `fotoUri` passa a ser a URL devolvida pelo servidor.
        foto: Boolean(nova.fotoUri),
        fotoUri: nova.fotoUri,
        minha: true,
        historico: [
          { etapa: 'Denúncia recebida', data, concluida: true },
          { etapa: 'Vistoria no local', data: null, concluida: false },
          { etapa: 'Obra em andamento', data: null, concluida: false },
          { etapa: 'Obra concluída', data: null, concluida: false },
        ],
      };
      atual.current = [denuncia, ...lista];
      setTodas(atual.current);
      return denuncia;
    },
    []
  );

  const valor = useMemo<ContextoDenuncias>(
    () => ({
      todas,
      minhas: todas.filter((denuncia) => denuncia.minha),
      buscar: (id) => todas.find((denuncia) => denuncia.id === id),
      registrar,
    }),
    [todas, registrar]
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
