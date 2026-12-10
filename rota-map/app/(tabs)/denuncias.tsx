import { useRouter } from 'expo-router';
import { useMemo, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { Card } from '@/components/atoms/Card';
import { Title } from '@/components/atoms/Title';
import { DataState } from '@/components/molecules/DataState';
import { ReportCard } from '@/components/molecules/ReportCard';
import { FiltroStatus, StatusFilter } from '@/components/molecules/StatusFilter';
import { AppScreen } from '@/components/organisms/AppScreen';
import { Cores, Espaco, Fontes } from '@/constants/rotamap';
import { useDenuncias } from '@/contexts/denuncias';
import { useSessao } from '@/contexts/sessao';

export default function Denuncias() {
  const router = useRouter();
  const { todas, minhas, estado, recarregar } = useDenuncias();
  const admin = useSessao().perfil?.admin === true;
  const [filtro, setFiltro] = useState<FiltroStatus>(null);

  // A equipe da prefeitura acompanha a cidade inteira; quem denuncia, as suas.
  const base = admin ? todas : minhas;
  const lista = useMemo(
    () => (filtro ? base.filter((denuncia) => denuncia.status === filtro) : base),
    [filtro, base]
  );

  return (
    <AppScreen>
      <Title>{admin ? 'DENÚNCIAS DA CIDADE' : 'MINHAS DENÚNCIAS'}</Title>
      <View style={styles.bloco}>
        <StatusFilter value={filtro} onChange={setFiltro} />
        {estado === 'pronto' ? (
          <Text style={styles.contagem}>
            {lista.length === 1 ? '1 denúncia' : `${lista.length} denúncias`}
          </Text>
        ) : null}
      </View>

      {estado !== 'pronto' ? (
        <DataState estado={estado} onTentarDeNovo={recarregar} />
      ) : lista.length === 0 ? (
        <Card>
          <Text style={styles.vazio}>
            {admin
              ? 'Nenhuma denúncia nesta situação.'
              : filtro
                ? 'Nenhuma denúncia sua nesta situação.'
                : 'Você ainda não registrou denúncias.'}
          </Text>
        </Card>
      ) : (
        <View style={styles.lista}>
          {lista.map((denuncia) => (
            <ReportCard
              key={denuncia.id}
              denuncia={denuncia}
              onPress={() =>
                router.push({ pathname: '/denuncia/[id]', params: { id: denuncia.id } })
              }
            />
          ))}
        </View>
      )}
    </AppScreen>
  );
}

const styles = StyleSheet.create({
  bloco: { gap: Espaco.sm },
  contagem: { fontFamily: Fontes.corpo, fontSize: 13, fontWeight: '700', color: Cores.preto },
  lista: { gap: Espaco.sm },
  vazio: { fontFamily: Fontes.corpo, fontSize: 15, color: Cores.placeholder, textAlign: 'center' },
});
