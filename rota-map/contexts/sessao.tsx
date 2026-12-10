import { ReactNode, createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';

import { supabase } from '@/lib/supabase';

type EstadoSessao = 'carregando' | 'pronta' | 'erro';

type ContextoSessao = {
  /** Id da conta anônima deste aparelho; `null` enquanto ela não existe. */
  usuarioId: string | null;
  estado: EstadoSessao;
  tentarDeNovo: () => void;
};

const Contexto = createContext<ContextoSessao | null>(null);

/**
 * Garante que o aparelho tenha uma conta, sem pedir nada à pessoa: reaproveita
 * a sessão guardada ou cria uma conta anônima no Supabase. É essa conta que
 * separa "minhas denúncias" das outras e que as regras do banco conferem.
 */
export function SessaoProvider({ children }: { children: ReactNode }) {
  const [usuarioId, setUsuarioId] = useState<string | null>(null);
  const [estado, setEstado] = useState<EstadoSessao>('carregando');
  const [tentativa, setTentativa] = useState(0);

  useEffect(() => {
    let ativo = true;

    async function garantirConta() {
      setEstado('carregando');
      const { data: guardada } = await supabase.auth.getSession();
      if (guardada.session) {
        if (ativo) {
          setUsuarioId(guardada.session.user.id);
          setEstado('pronta');
        }
        return;
      }

      const { data, error } = await supabase.auth.signInAnonymously();
      if (!ativo) return;
      if (error || !data.user) {
        setEstado('erro');
        return;
      }
      setUsuarioId(data.user.id);
      setEstado('pronta');
    }

    garantirConta().catch(() => ativo && setEstado('erro'));

    // Se a sessão expirar sem renovação, a próxima tentativa cria outra conta.
    const { data: inscricao } = supabase.auth.onAuthStateChange((_evento, sessao) => {
      if (ativo && sessao) setUsuarioId(sessao.user.id);
    });

    return () => {
      ativo = false;
      inscricao.subscription.unsubscribe();
    };
  }, [tentativa]);

  const tentarDeNovo = useCallback(() => setTentativa((valor) => valor + 1), []);

  const valor = useMemo(() => ({ usuarioId, estado, tentarDeNovo }), [usuarioId, estado, tentarDeNovo]);

  return <Contexto.Provider value={valor}>{children}</Contexto.Provider>;
}

export function useSessao() {
  const contexto = useContext(Contexto);
  if (!contexto) {
    throw new Error('useSessao precisa estar dentro de <SessaoProvider>.');
  }
  return contexto;
}
