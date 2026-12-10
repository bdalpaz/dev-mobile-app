import { useRouter } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import { BodyText } from '@/components/atoms/BodyText';
import { Card } from '@/components/atoms/Card';
import { SectionTitle } from '@/components/atoms/SectionTitle';
import { Title } from '@/components/atoms/Title';
import { BackLink } from '@/components/molecules/BackLink';
import { AppScreen } from '@/components/organisms/AppScreen';
import { Espaco } from '@/constants/rotamap';

/** Texto provisório da maquete. A versão publicada precisa de revisão jurídica. */
const SECOES = [
  {
    titulo: '1. O que é o Rota Map',
    texto:
      'Um canal para apontar barreiras de acessibilidade nas ruas de Chapecó e acompanhar o encaminhamento de cada uma até a solução.',
  },
  {
    titulo: '2. O que você pode denunciar',
    texto:
      'Problemas em calçadas, rampas, travessias, sinalização, vagas reservadas e outros obstáculos ao deslocamento de pessoas com deficiência ou mobilidade reduzida.',
  },
  {
    titulo: '3. Sua responsabilidade',
    texto:
      'As informações enviadas devem ser verdadeiras. Evite fotografar o rosto de outras pessoas ou placas de veículos.',
  },
  {
    titulo: '4. Seus dados',
    texto:
      'Nome, e-mail e telefone informados no cadastro servem só para identificar sua conta, conforme a Lei Geral de Proteção de Dados (Lei 13.709/2018). As denúncias aparecem no mapa sem o nome de quem registrou. Você pode pedir a exclusão da conta a qualquer momento.',
  },
  {
    titulo: '5. Emergências',
    texto:
      'O Rota Map não substitui os canais de emergência. Em situação de risco imediato, ligue 190 ou 193.',
  },
];

export default function Termos() {
  const router = useRouter();

  return (
    <AppScreen>
      <BackLink onPress={() => router.back()} label="Perfil" />
      <Title>TERMOS DE USO</Title>

      <BodyText style={styles.aviso}>Texto provisório da versão de demonstração.</BodyText>

      {SECOES.map(({ titulo, texto }) => (
        <View key={titulo} style={styles.bloco}>
          <SectionTitle>{titulo}</SectionTitle>
          <Card>
            <BodyText>{texto}</BodyText>
          </Card>
        </View>
      ))}
    </AppScreen>
  );
}

const styles = StyleSheet.create({
  aviso: { textAlign: 'center', fontWeight: '700' },
  bloco: { gap: Espaco.sm },
});
