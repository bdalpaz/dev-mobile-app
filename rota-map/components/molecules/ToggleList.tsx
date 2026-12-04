import { Fragment } from 'react';
import { StyleSheet, Switch, Text, View } from 'react-native';

import { Card } from '../atoms/Card';
import { ALVO_TOQUE, Cores, Fontes } from '@/constants/rotamap';

export type ItemAlternavel = {
  rotulo: string;
  descricao: string;
  ligado: boolean;
  onChange: (ligado: boolean) => void;
};

/** Molecule: preferências liga/desliga dentro de um único card, no padrão da MenuList. */
export function ToggleList({ itens }: { itens: ItemAlternavel[] }) {
  return (
    <Card style={styles.card}>
      {itens.map(({ rotulo, descricao, ligado, onChange }, indice) => (
        <Fragment key={rotulo}>
          {indice > 0 ? <View style={styles.divisor} /> : null}
          <View style={styles.linha}>
            <View style={styles.textos}>
              <Text style={styles.rotulo}>{rotulo}</Text>
              <Text style={styles.descricao}>{descricao}</Text>
            </View>
            <Switch
              value={ligado}
              onValueChange={onChange}
              accessibilityLabel={rotulo}
              accessibilityHint={descricao}
              trackColor={{ false: Cores.cinzaClaro, true: Cores.preto }}
              thumbColor={ligado ? Cores.amarelo : Cores.branco}
              ios_backgroundColor={Cores.cinzaClaro}
            />
          </View>
        </Fragment>
      ))}
    </Card>
  );
}

const styles = StyleSheet.create({
  card: { paddingVertical: 0, paddingHorizontal: 0, overflow: 'hidden' },
  linha: {
    minHeight: ALVO_TOQUE,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  textos: { flex: 1 },
  rotulo: { fontFamily: Fontes.corpo, fontSize: 15, fontWeight: '700', color: Cores.preto },
  descricao: { fontFamily: Fontes.corpo, fontSize: 12, lineHeight: 16, color: Cores.placeholder, marginTop: 2 },
  divisor: { height: 1, backgroundColor: Cores.cinzaClaro, marginHorizontal: 16 },
});
