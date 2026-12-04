import { useCallback, useEffect, useRef } from 'react';
import { StyleSheet, View } from 'react-native';

import type { MapaDenunciasProps } from './MapaDenuncias';
import { MensagemParaMapa } from './mapaHtml';
import { useMapaDenuncias } from './useMapaDenuncias';
import { Cores } from '@/constants/rotamap';

/**
 * Variante do navegador. O react-native-webview não roda na web, então o mesmo
 * HTML vai num iframe (srcDoc) e as mensagens trafegam por `postMessage`.
 *
 * O `sandbox` sem `allow-same-origin` deixa a página do mapa com origem opaca:
 * ela executa o Leaflet, mas não lê nada do app (cookies, armazenamento, DOM).
 */
export function MapaDenuncias({ denuncias, bairro, style }: MapaDenunciasProps) {
  const quadro = useRef<HTMLIFrameElement>(null);

  // Estável de propósito: o hook reenvia tudo quando `enviar` muda.
  // O destino '*' é inevitável com origem opaca; o conteúdo não é sigiloso.
  const enviar = useCallback((mensagem: MensagemParaMapa) => {
    quadro.current?.contentWindow?.postMessage(JSON.stringify(mensagem), '*');
  }, []);

  const { html, descricao, receber } = useMapaDenuncias({ denuncias, bairro, enviar });

  useEffect(() => {
    function aoReceber(evento: MessageEvent) {
      // Só o nosso iframe fala com o mapa; qualquer outra janela é ignorada.
      if (!quadro.current || evento.source !== quadro.current.contentWindow) return;
      receber(evento.data);
    }
    window.addEventListener('message', aoReceber);
    return () => window.removeEventListener('message', aoReceber);
  }, [receber]);

  return (
    <View style={[styles.moldura, style]}>
      <iframe
        ref={quadro}
        srcDoc={html}
        sandbox="allow-scripts"
        // O title é o nome acessível de um iframe (WCAG 4.1.2).
        title={descricao}
        style={estiloQuadro}
      />
    </View>
  );
}

/** Absoluto para ocupar a moldura inteira mesmo sem altura definida no pai. */
const estiloQuadro = {
  position: 'absolute',
  inset: 0,
  width: '100%',
  height: '100%',
  border: 0,
  display: 'block',
} as const;

const styles = StyleSheet.create({
  moldura: {
    borderWidth: 1,
    borderColor: Cores.preto,
    borderRadius: 14,
    overflow: 'hidden',
    backgroundColor: Cores.cinzaClaro,
  },
});
