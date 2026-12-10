import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { useEffect } from 'react';

import { DenunciasProvider } from '@/contexts/denuncias';
import { SessaoProvider, useSessao } from '@/contexts/sessao';

// A abertura amarela fica na tela até a sessão guardada ser lida, para o app
// não piscar o login antes de saber que a pessoa já entrou.
SplashScreen.preventAutoHideAsync().catch(() => {});

/**
 * Rotas protegidas: sem login só existem as telas de acesso; com login, só as
 * do app. Quando a sessão muda (entrar, cadastrar, sair), o Expo Router tira a
 * pessoa da tela que deixou de existir e o `app/index.tsx` a manda ao lugar certo.
 */
function Navegacao() {
  const { usuarioId, estado } = useSessao();
  const logado = usuarioId !== null;

  useEffect(() => {
    if (estado === 'pronta') SplashScreen.hide();
  }, [estado]);

  if (estado === 'carregando') return null;

  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Screen name="index" />
      <Stack.Protected guard={logado}>
        <Stack.Screen name="(tabs)" />
        <Stack.Screen name="denuncia/index" />
        <Stack.Screen name="denuncia/[id]" />
        <Stack.Screen name="denuncia/sucesso" />
        <Stack.Screen name="ajustes/dados" />
        <Stack.Screen name="ajustes/notificacoes" />
        <Stack.Screen name="ajustes/acessibilidade" />
        <Stack.Screen name="ajustes/termos" />
        <Stack.Screen name="ajustes/sobre" />
      </Stack.Protected>
      <Stack.Protected guard={!logado}>
        <Stack.Screen name="(auth)/login" />
        <Stack.Screen name="(auth)/cadastro" />
      </Stack.Protected>
    </Stack>
  );
}

export default function RootLayout() {
  return (
    <SessaoProvider>
      <DenunciasProvider>
        <Navegacao />
      </DenunciasProvider>
    </SessaoProvider>
  );
}
