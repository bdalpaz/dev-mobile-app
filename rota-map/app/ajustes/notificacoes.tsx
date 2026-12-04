import { useRouter } from 'expo-router';
import { useState } from 'react';
import { StyleSheet } from 'react-native';

import { BodyText } from '@/components/atoms/BodyText';
import { Title } from '@/components/atoms/Title';
import { BackLink } from '@/components/molecules/BackLink';
import { ToggleList } from '@/components/molecules/ToggleList';
import { AppScreen } from '@/components/organisms/AppScreen';

export default function Notificacoes() {
  const router = useRouter();
  const [andamento, setAndamento] = useState(true);
  const [bairro, setBairro] = useState(false);
  const [novidades, setNovidades] = useState(false);

  return (
    <AppScreen>
      <BackLink onPress={() => router.back()} label="Perfil" />
      <Title>NOTIFICAÇÕES</Title>

      <ToggleList
        itens={[
          {
            rotulo: 'Andamento das minhas denúncias',
            descricao: 'Avisa quando a vistoria acontece e quando a obra começa ou termina.',
            ligado: andamento,
            onChange: setAndamento,
          },
          {
            rotulo: 'Denúncias no meu bairro',
            descricao: 'Avisa quando alguém aponta um problema perto de você.',
            ligado: bairro,
            onChange: setBairro,
          },
          {
            rotulo: 'Novidades do Rota Map',
            descricao: 'Recursos novos e campanhas de acessibilidade na cidade.',
            ligado: novidades,
            onChange: setNovidades,
          },
        ]}
      />

      <BodyText style={styles.nota}>
        Nesta versão de demonstração nenhum aviso é enviado e as escolhas não ficam salvas.
      </BodyText>
    </AppScreen>
  );
}

const styles = StyleSheet.create({
  nota: { textAlign: 'center' },
});
