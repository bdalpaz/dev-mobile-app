import { Feather } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { Fragment } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { BodyText } from '@/components/atoms/BodyText';
import { Card } from '@/components/atoms/Card';
import { Title } from '@/components/atoms/Title';
import { BackLink } from '@/components/molecules/BackLink';
import { AppScreen } from '@/components/organisms/AppScreen';
import { Cores, Espaco, Fontes } from '@/constants/rotamap';

type Recurso = { icone: keyof typeof Feather.glyphMap; titulo: string; texto: string };

/** O que o app já faz. Cada item corresponde a uma decisão registrada nos componentes. */
const RECURSOS: Recurso[] = [
  {
    icone: 'sun',
    titulo: 'Contraste alto',
    texto: 'Textos e botões passam da razão 4,5:1 sobre o amarelo da marca (WCAG 2.2 AA).',
  },
  {
    icone: 'maximize',
    titulo: 'Áreas de toque grandes',
    texto: 'Botões, campos e itens de lista têm pelo menos 48 pontos de altura.',
  },
  {
    icone: 'tag',
    titulo: 'Informação além da cor',
    texto: 'A situação de cada denúncia aparece com ícone e texto, não só com cor.',
  },
  {
    icone: 'volume-2',
    titulo: 'Leitores de tela',
    texto: 'Botões, campos e imagens têm descrição para o TalkBack e o VoiceOver.',
  },
  {
    icone: 'type',
    titulo: 'Tamanho do texto',
    texto: 'O app acompanha o tamanho de fonte escolhido nas configurações do celular.',
  },
];

export default function Acessibilidade() {
  const router = useRouter();

  return (
    <AppScreen>
      <BackLink onPress={() => router.back()} label="Perfil" />
      <Title>ACESSIBILIDADE</Title>

      <BodyText style={styles.centro}>
        Um app sobre inclusão precisa ser usável por todo mundo. Estes recursos já vêm ligados:
      </BodyText>

      <Card>
        {RECURSOS.map(({ icone, titulo, texto }, indice) => (
          <Fragment key={titulo}>
            {indice > 0 ? <View style={styles.divisor} /> : null}
            <View style={styles.linha} accessible accessibilityLabel={`${titulo}. ${texto}`}>
              <Feather name={icone} size={20} color={Cores.preto} />
              <View style={styles.textos}>
                <Text style={styles.titulo}>{titulo}</Text>
                <Text style={styles.texto}>{texto}</Text>
              </View>
            </View>
          </Fragment>
        ))}
      </Card>
    </AppScreen>
  );
}

const styles = StyleSheet.create({
  centro: { textAlign: 'center' },
  linha: { flexDirection: 'row', alignItems: 'flex-start', gap: 14 },
  textos: { flex: 1 },
  titulo: { fontFamily: Fontes.corpo, fontSize: 15, fontWeight: '700', color: Cores.preto },
  texto: { fontFamily: Fontes.corpo, fontSize: 13, lineHeight: 18, color: Cores.placeholder, marginTop: 2 },
  divisor: { height: 1, backgroundColor: Cores.cinzaClaro, marginVertical: Espaco.md },
});
