import { Stack } from 'expo-router';

import { DenunciasProvider } from '@/contexts/denuncias';
import { SessaoProvider } from '@/contexts/sessao';

export default function RootLayout() {
  return (
    <SessaoProvider>
      <DenunciasProvider>
        <Stack screenOptions={{ headerShown: false }} />
      </DenunciasProvider>
    </SessaoProvider>
  );
}
