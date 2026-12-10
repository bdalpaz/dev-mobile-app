import { Feather } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { Modal, Pressable, StyleSheet, Text, useWindowDimensions } from 'react-native';
import { Gesture, GestureDetector, GestureHandlerRootView } from 'react-native-gesture-handler';
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ALVO_TOQUE, Cores, Fontes } from '@/constants/rotamap';

type VisualizadorFotoProps = {
  uri: string;
  /** Descrição da foto para leitores de tela. */
  descricao: string;
  visivel: boolean;
  onFechar: () => void;
};

const ZOOM_MAXIMO = 5;
const ZOOM_TOQUE_DUPLO = 2.5;

/** Quanto dá para arrastar sem a borda da foto descolar da borda da tela. */
function limitar(valor: number, tamanho: number, zoom: number) {
  'worklet';
  const folga = (tamanho * (zoom - 1)) / 2;
  return Math.min(folga, Math.max(-folga, valor));
}

/**
 * Organism: a foto da denúncia em tela cheia, sobre fundo preto.
 *
 * Pinça amplia até 5x; com a foto ampliada, arrastar passeia por ela; toque
 * duplo alterna entre ampliada e inteira. O botão Fechar e o voltar do Android
 * saem da tela. As animações respeitam o "reduzir movimento" do sistema (é o
 * padrão do Reanimated).
 */
export function VisualizadorFoto({ uri, descricao, visivel, onFechar }: VisualizadorFotoProps) {
  const { width: largura, height: altura } = useWindowDimensions();
  const margens = useSafeAreaInsets();

  const escala = useSharedValue(1);
  const escalaInicial = useSharedValue(1);
  const x = useSharedValue(0);
  const y = useSharedValue(0);
  const xInicial = useSharedValue(0);
  const yInicial = useSharedValue(0);

  function voltarAoInicio() {
    'worklet';
    escala.set(withTiming(1));
    escalaInicial.set(1);
    x.set(withTiming(0));
    y.set(withTiming(0));
    xInicial.set(0);
    yInicial.set(0);
  }

  const pinca = Gesture.Pinch()
    .onStart(() => {
      escalaInicial.set(escala.get());
    })
    .onUpdate((evento) => {
      escala.set(Math.min(ZOOM_MAXIMO, Math.max(1, escalaInicial.get() * evento.scale)));
    })
    .onEnd(() => {
      if (escala.get() <= 1.05) {
        voltarAoInicio();
        return;
      }
      // Ao reduzir, a foto pode ter ficado fora do lugar: traz de volta para dentro.
      x.set(withTiming(limitar(x.get(), largura, escala.get())));
      y.set(withTiming(limitar(y.get(), altura, escala.get())));
    });

  const arrasto = Gesture.Pan()
    .averageTouches(true)
    .onStart(() => {
      xInicial.set(x.get());
      yInicial.set(y.get());
    })
    .onUpdate((evento) => {
      if (escala.get() <= 1) return;
      x.set(limitar(xInicial.get() + evento.translationX, largura, escala.get()));
      y.set(limitar(yInicial.get() + evento.translationY, altura, escala.get()));
    });

  const toqueDuplo = Gesture.Tap()
    .numberOfTaps(2)
    .onEnd(() => {
      if (escala.get() > 1) {
        voltarAoInicio();
      } else {
        escala.set(withTiming(ZOOM_TOQUE_DUPLO));
      }
    });

  const gestos = Gesture.Simultaneous(pinca, arrasto, toqueDuplo);

  const estiloFoto = useAnimatedStyle(() => ({
    transform: [{ translateX: x.get() }, { translateY: y.get() }, { scale: escala.get() }],
  }));

  function fechar() {
    // Na próxima abertura a foto volta inteira.
    escala.set(1);
    x.set(0);
    y.set(0);
    onFechar();
  }

  return (
    <Modal
      visible={visivel}
      onRequestClose={fechar}
      animationType="fade"
      statusBarTranslucent
      navigationBarTranslucent
      supportedOrientations={['portrait', 'landscape']}>
      {/* No Android o Modal é outra janela: os gestos precisam da própria raiz. */}
      <GestureHandlerRootView style={styles.fundo}>
        <GestureDetector gesture={gestos}>
          <Animated.View style={[styles.palco, estiloFoto]}>
            <Image
              source={{ uri }}
              style={styles.foto}
              contentFit="contain"
              accessible
              accessibilityLabel={descricao}
            />
          </Animated.View>
        </GestureDetector>

        <Text style={[styles.dica, { bottom: margens.bottom + 16 }]} importantForAccessibility="no">
          Use dois dedos ou toque duas vezes para ampliar
        </Text>

        <Pressable
          onPress={fechar}
          accessibilityRole="button"
          accessibilityLabel="Fechar foto"
          hitSlop={8}
          style={({ pressed }) => [
            styles.fechar,
            { top: margens.top + 12 },
            pressed && styles.fecharPressionado,
          ]}>
          <Feather name="x" size={26} color={Cores.preto} />
        </Pressable>
      </GestureHandlerRootView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  fundo: { flex: 1, backgroundColor: Cores.preto },
  palco: { flex: 1 },
  foto: { flex: 1 },
  fechar: {
    position: 'absolute',
    right: 16,
    width: ALVO_TOQUE,
    height: ALVO_TOQUE,
    borderRadius: ALVO_TOQUE / 2,
    backgroundColor: Cores.amarelo,
    borderWidth: 2,
    borderColor: Cores.branco,
    alignItems: 'center',
    justifyContent: 'center',
  },
  fecharPressionado: { backgroundColor: Cores.cinzaClaro },
  dica: {
    position: 'absolute',
    alignSelf: 'center',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
    overflow: 'hidden',
    backgroundColor: 'rgba(0,0,0,0.6)',
    color: Cores.branco,
    fontFamily: Fontes.corpo,
    fontSize: 13,
  },
});
