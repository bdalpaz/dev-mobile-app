import AsyncStorage from '@react-native-async-storage/async-storage';
import { createClient } from '@supabase/supabase-js';
import { AppState, Platform } from 'react-native';

const url = process.env.EXPO_PUBLIC_SUPABASE_URL;
const chave = process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

if (!url || !chave) {
  throw new Error(
    'Faltam EXPO_PUBLIC_SUPABASE_URL e EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY. ' +
      'Confira o arquivo .env na pasta rota-map (modelo em .env.example).'
  );
}

/**
 * No celular a sessão fica no AsyncStorage. No navegador o próprio Supabase usa
 * o localStorage; e durante a geração estática do site (Node, sem `window`)
 * não há o que guardar nem token para renovar.
 */
const noNavegadorOuCelular = Platform.OS !== 'web' || typeof window !== 'undefined';

export const supabase = createClient(url, chave, {
  auth: {
    ...(Platform.OS !== 'web' ? { storage: AsyncStorage } : {}),
    autoRefreshToken: noNavegadorOuCelular,
    persistSession: noNavegadorOuCelular,
    // Android e iOS não têm URL de onde ler uma sessão.
    detectSessionInUrl: false,
  },
});

/**
 * Renova o token só com o app em primeiro plano, como recomenda a
 * documentação do Expo: em segundo plano o laço gastaria bateria à toa.
 */
if (Platform.OS !== 'web') {
  AppState.addEventListener('change', (estado) => {
    if (estado === 'active') {
      supabase.auth.startAutoRefresh();
    } else {
      supabase.auth.stopAutoRefresh();
    }
  });
}

export const BUCKET_FOTOS = 'fotos';
