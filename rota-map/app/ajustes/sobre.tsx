import Constants from 'expo-constants';
import { useRouter } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import { BodyText } from '@/components/atoms/BodyText';
import { Card } from '@/components/atoms/Card';
import { Logo } from '@/components/atoms/Logo';
import { BackLink } from '@/components/molecules/BackLink';
import { InfoList } from '@/components/molecules/InfoList';
import { AppScreen } from '@/components/organisms/AppScreen';

export default function Sobre() {
  const router = useRouter();
  const versao = Constants.expoConfig?.version ?? '—';

  return (
    <AppScreen>
      <BackLink onPress={() => router.back()} label="Perfil" />

      <View style={styles.marca}>
        <Logo />
      </View>

      <BodyText style={styles.centro}>
        O Rota Map mapeia as barreiras de acessibilidade nas ruas de Chapecó. Qualquer pessoa aponta
        o problema, com endereço e foto, e acompanha o caminho dele até a obra concluída.
      </BodyText>

      <Card>
        <InfoList
          dados={[
            { rotulo: 'Versão', valor: versao },
            { rotulo: 'Cidade', valor: 'Chapecó (SC)' },
            { rotulo: 'Situação', valor: 'Demonstração, com dados fictícios' },
          ]}
        />
      </Card>
    </AppScreen>
  );
}

const styles = StyleSheet.create({
  marca: { alignItems: 'center', paddingVertical: 8 },
  centro: { textAlign: 'center' },
});
