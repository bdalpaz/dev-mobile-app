import { Redirect } from 'expo-router';

import { useSessao } from '@/contexts/sessao';

/** Porta de entrada: quem já entrou vai ao mapa; quem não, ao login. */
export default function Index() {
  const { usuarioId } = useSessao();
  return <Redirect href={usuarioId ? '/(tabs)' : '/(auth)/login'} />;
}
