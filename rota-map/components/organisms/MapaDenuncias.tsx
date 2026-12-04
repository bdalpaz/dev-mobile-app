import { useCallback, useRef, useState } from 'react';
import { Linking, StyleSheet, View, ViewStyle } from 'react-native';
import { WebView } from 'react-native-webview';

import { MensagemParaMapa } from './mapaHtml';
import { useMapaDenuncias } from './useMapaDenuncias';
import { Denuncia } from '@/constants/denuncias';
import { Cores } from '@/constants/rotamap';

/**
 * Endereço fictício da página. Sem ele a página nasce em about:blank e os
 * pedidos de tiles saem sem Referer, que a política de uso dos servidores do
 * OpenStreetMap pede para identificar quem consome os mapas.
 */
const URL_BASE = 'https://rotamap.local/';

export type MapaDenunciasProps = {
  denuncias: Denuncia[];
  /** Bairro escolhido no NeighborhoodSelect; o mapa aproxima nele. */
  bairro: string | null;
  style?: ViewStyle;
};

/**
 * Organism: o mapa de Chapecó com um marcador por denúncia, numa WebView com
 * Leaflet. A variante `.web.tsx` faz o mesmo com um iframe no navegador.
 */
export function MapaDenuncias({ denuncias, bairro, style }: MapaDenunciasProps) {
  const webview = useRef<WebView>(null);
  /**
   * Trocar a chave recria a WebView. É a saída quando o sistema encerra o
   * processo que desenha a página: a instância antiga não volta a funcionar.
   */
  const [instancia, setInstancia] = useState(0);

  // Estável de propósito: o hook reenvia tudo quando `enviar` muda.
  const enviar = useCallback((mensagem: MensagemParaMapa) => {
    const texto = JSON.stringify(JSON.stringify(mensagem));
    // O `true` final evita o aviso do iOS sobre o valor de retorno do script.
    webview.current?.injectJavaScript(`window.rotaMap && window.rotaMap.receber(${texto}); true;`);
  }, []);

  const { html, descricao, receber } = useMapaDenuncias({ denuncias, bairro, enviar });

  return (
    <View style={[styles.moldura, style]}>
      <WebView
        key={instancia}
        ref={webview}
        source={{ html, baseUrl: URL_BASE }}
        originWhitelist={['*']}
        onMessage={(evento) => receber(evento.nativeEvent.data)}
        onShouldStartLoadWithRequest={({ url }) => {
          // Rede de segurança para links que escaparem do interceptador da
          // página: abrem no navegador em vez de tirar o mapa da tela.
          if (!/^https?:/.test(url) || url.startsWith(URL_BASE)) return true;
          Linking.openURL(url).catch(() => {});
          return false;
        }}
        setSupportMultipleWindows={false}
        // A tela rola: sem isto o ScrollView do Android rouba o arraste do mapa.
        nestedScrollEnabled
        bounces={false}
        // A política de tiles do OSM pede que o app se identifique no User-Agent.
        applicationNameForUserAgent="RotaMap/1.0"
        onContentProcessDidTerminate={() => setInstancia((anterior) => anterior + 1)}
        onRenderProcessGone={() => setInstancia((anterior) => anterior + 1)}
        accessibilityLabel={descricao}
        accessibilityHint="Toque num marcador para ver o problema e abrir os detalhes da denúncia."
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
