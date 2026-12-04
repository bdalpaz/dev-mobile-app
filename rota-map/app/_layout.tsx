import { Stack } from 'expo-router';

import { DenunciasProvider } from '@/contexts/denuncias';

export default function RootLayout() {
  return (
    <DenunciasProvider>
      <Stack screenOptions={{ headerShown: false }} />
    </DenunciasProvider>
  );
}
