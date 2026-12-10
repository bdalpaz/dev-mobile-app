import { useCallback, useRef, useState } from 'react';
import { Linking, StyleSheet, View } from 'react-native';
import { WebView } from 'react-native-webview';

import { MensagemParaSeletor } from './seletorHtml';
import { SeletorLocalProps, useSeletorLocal } from './useSeletorLocal';
import { Cores } from '@/constants/rotamap';

/** Mesmo endereço fictício do mapa principal (ver MapaDenuncias.tsx). */
const URL_BASE = 'https://rotamap.local/';

/**
 * Organism: mapa com alfinete fixo no centro para a pessoa apontar onde fica o
 * problema. A variante `.web.tsx` faz o mesmo num iframe.
 *
 * Quem não enxerga o mapa tem o botão "usar minha localização" e o endereço
 * digitado; o seletor em si é um complemento visual.
 */
export function SeletorLocal({ alvo, onMover, style }: SeletorLocalProps) {
  const webview = useRef<WebView>(null);
  const [instancia, setInstancia] = useState(0);

  const enviar = useCallback((mensagem: MensagemParaSeletor) => {
    const texto = JSON.stringify(JSON.stringify(mensagem));
    webview.current?.injectJavaScript(`window.rotaMap && window.rotaMap.receber(${texto}); true;`);
  }, []);

  const { html, receber } = useSeletorLocal({ alvo, onMover, enviar });

  return (
    <View style={[styles.moldura, style]}>
      <WebView
        key={instancia}
        ref={webview}
        source={{ html, baseUrl: URL_BASE }}
        originWhitelist={['*']}
        onMessage={(evento) => receber(evento.nativeEvent.data)}
        onShouldStartLoadWithRequest={({ url }) => {
          if (!/^https?:/.test(url) || url.startsWith(URL_BASE)) return true;
          Linking.openURL(url).catch(() => {});
          return false;
        }}
        setSupportMultipleWindows={false}
        // O formulário rola: sem isto o ScrollView do Android rouba o arraste do mapa.
        nestedScrollEnabled
        bounces={false}
        applicationNameForUserAgent="RotaMap/1.0"
        onContentProcessDidTerminate={() => setInstancia((anterior) => anterior + 1)}
        onRenderProcessGone={() => setInstancia((anterior) => anterior + 1)}
        accessibilityLabel="Mapa para escolher o ponto exato do problema"
        accessibilityHint="Arraste o mapa até o alfinete do centro ficar sobre o local."
        style={styles.webview}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  moldura: {
    borderWidth: 1,
    borderColor: Cores.preto,
    borderRadius: 14,
    overflow: 'hidden',
    backgroundColor: Cores.cinzaClaro,
  },
  webview: { flex: 1, backgroundColor: Cores.cinzaClaro },
});
