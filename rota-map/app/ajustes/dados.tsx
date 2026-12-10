import { useRouter } from 'expo-router';
import { StyleSheet } from 'react-native';

import { BodyText } from '@/components/atoms/BodyText';
import { Card } from '@/components/atoms/Card';
import { Title } from '@/components/atoms/Title';
import { BackLink } from '@/components/molecules/BackLink';
import { InfoList } from '@/components/molecules/InfoList';
import { AppScreen } from '@/components/organisms/AppScreen';
import { useSessao } from '@/contexts/sessao';

export default function DadosPessoais() {
  const router = useRouter();
  const { perfil, email } = useSessao();

  return (
    <AppScreen>
      <BackLink onPress={() => router.back()} label="Perfil" />
      <Title>DADOS PESSOAIS</Title>

      <Card>
        <InfoList
          dados={[
            { rotulo: 'Nome', valor: perfil?.nome || '—' },
            { rotulo: 'E-mail', valor: email ?? '—' },
            { rotulo: 'Telefone', valor: perfil?.telefone || '—' },
            { rotulo: 'Conta', valor: perfil?.admin ? 'Equipe da prefeitura' : 'Cidadão' },
          ]}
        />
      </Card>

      <BodyText style={styles.nota}>
        Seus dados não aparecem no mapa nem para outras pessoas: as denúncias são públicas, mas sem o
        nome de quem registrou. Nesta versão de demonstração eles não podem ser alterados pelo app.
      </BodyText>
    </AppScreen>
  );
}

const styles = StyleSheet.create({
  nota: { textAlign: 'center' },
});
