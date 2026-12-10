import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';

import { Card } from '../atoms/Card';
import { ErrorText } from '../atoms/ErrorText';
import { PrimaryButton } from '../atoms/PrimaryButton';
import { Cores, Espaco, Fontes } from '@/constants/rotamap';
import type { EstadoDenuncias } from '@/contexts/denuncias';

type DataStateProps = {
  estado: EstadoDenuncias;
  onTentarDeNovo: () => void;
  /** Texto exibido enquanto os dados chegam. */
  carregando?: string;
};

/**
 * Molecule: o aviso de "carregando" e o de falha com a ação de tentar de novo.
 * Com os dados prontos, não mostra nada. O texto é anunciado pelo leitor de
 * tela, já que o indicador girando sozinho não diz nada a quem não enxerga.
 */
export function DataState({ estado, onTentarDeNovo, carregando = 'Carregando denúncias…' }: DataStateProps) {
  if (estado === 'pronto') return null;

  if (estado === 'carregando') {
    return (
      <Card>
        <View style={styles.linha} accessible accessibilityLiveRegion="polite" accessibilityLabel={carregando}>
          <ActivityIndicator color={Cores.preto} />
          <Text style={styles.texto}>{carregando}</Text>
        </View>
      </Card>
    );
  }

  return (
    <Card style={styles.erro}>
      <ErrorText>Não foi possível falar com o servidor. Confira a internet.</ErrorText>
      <PrimaryButton title="TENTAR DE NOVO" onPress={onTentarDeNovo} />
    </Card>
  );
}

const styles = StyleSheet.create({
  linha: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: Espaco.sm },
  texto: { fontFamily: Fontes.corpo, fontSize: 15, color: Cores.preto },
  erro: { gap: Espaco.md },
});
