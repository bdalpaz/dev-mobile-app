import { useRouter } from 'expo-router';
import { StyleSheet } from 'react-native';

import { BodyText } from '@/components/atoms/BodyText';
import { Card } from '@/components/atoms/Card';
import { Title } from '@/components/atoms/Title';
import { BackLink } from '@/components/molecules/BackLink';
import { InfoList } from '@/components/molecules/InfoList';
import { AppScreen } from '@/components/organisms/AppScreen';
import { USUARIO } from '@/constants/denuncias';

export default function DadosPessoais() {
  const router = useRouter();

  return (
    <AppScreen>
      <BackLink onPress={() => router.back()} label="Perfil" />
      <Title>DADOS PESSOAIS</Title>

      <Card>
        <InfoList
          dados={[
            { rotulo: 'Nome', valor: USUARIO.nome },
            { rotulo: 'E-mail', valor: USUARIO.email },
            { rotulo: 'Telefone', valor: USUARIO.telefone },
            { rotulo: 'Bairro', valor: USUARIO.bairro },
          ]}
        />
      </Card>

      <BodyText style={styles.nota}>
        Seus dados aparecem só para a equipe da prefeitura que analisa as denúncias. Nesta versão de
        demonstração eles não podem ser alterados.
      </BodyText>
    </AppScreen>
  );
}

const styles = StyleSheet.create({
  nota: { textAlign: 'center' },
});
