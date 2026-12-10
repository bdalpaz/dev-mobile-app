import { useCallback, useEffect, useRef } from 'react';
import { StyleSheet, View } from 'react-native';

import { MensagemParaSeletor } from './seletorHtml';
import { SeletorLocalProps, useSeletorLocal } from './useSeletorLocal';
import { Cores } from '@/constants/rotamap';

/** Variante do navegador, com o mesmo isolamento do MapaDenuncias.web.tsx. */
export function SeletorLocal({ alvo, onMover, style }: SeletorLocalProps) {
  const quadro = useRef<HTMLIFrameElement>(null);

  const enviar = useCallback((mensagem: MensagemParaSeletor) => {
    quadro.current?.contentWindow?.postMessage(JSON.stringify(mensagem), '*');
  }, []);

  const { html, receber } = useSeletorLocal({ alvo, onMover, enviar });

  useEffect(() => {
    function aoReceber(evento: MessageEvent) {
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
        title="Mapa para escolher o ponto exato do problema"
        style={estiloQuadro}
      />
    </View>
  );
}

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
