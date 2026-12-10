import { useRouter } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { PrimaryButton } from '@/components/atoms/PrimaryButton';
import { DataState } from '@/components/molecules/DataState';
import { NeighborhoodSelect } from '@/components/molecules/NeighborhoodSelect';
import { StatTiles } from '@/components/molecules/StatTiles';
import { AppScreen } from '@/components/organisms/AppScreen';
import { MapaDenuncias } from '@/components/organisms/MapaDenuncias';
import { Cores, Espaco, Fontes } from '@/constants/rotamap';
import { contarPorStatus, useDenuncias } from '@/contexts/denuncias';

export default function Mapa() {
  const router = useRouter();
  const { todas, estado, recarregar } = useDenuncias();
  const [bairro, setBairro] = useState<string | null>(null);

  const noBairro = bairro
    ? todas.filter((denuncia) => denuncia.bairro === bairro).length
    : null;

  return (
    <AppScreen>
      <View style={styles.bloco}>
        <NeighborhoodSelect value={bairro} onChange={setBairro} />
        {bairro && estado === 'pronto' ? (
          <Text style={styles.aviso}>
            {noBairro === 0
              ? `Nenhuma denúncia registrada em ${bairro}. Seja a primeira pessoa a apontar um problema.`
              : `${noBairro} ${noBairro === 1 ? 'denúncia' : 'denúncias'} em ${bairro}.`}
          </Text>
        ) : null}
      </View>

      <DataState estado={estado} onTentarDeNovo={recarregar} />

      {/* O mapa mostra a cidade inteira; o bairro escolhido só muda o enquadramento. */}
      <MapaDenuncias denuncias={todas} bairro={bairro} style={styles.mapa} />

      <StatTiles
        dados={[
          { valor: todas.length, rotulo: 'Denúncias\nna cidade' },
          { valor: contarPorStatus(todas, 'execucao'), rotulo: 'Em\nexecução' },
          { valor: contarPorStatus(todas, 'resolvida'), rotulo: 'Já\nresolvidas' },
        ]}
      />

      <PrimaryButton title="DENUNCIAR" onPress={() => router.push('/denuncia')} />
    </AppScreen>
  );
}

const styles = StyleSheet.create({
  bloco: { gap: Espaco.sm },
  aviso: { fontFamily: Fontes.corpo, fontSize: 13, lineHeight: 18, color: Cores.preto },
  mapa: { flex: 1, minHeight: 300 },
});
