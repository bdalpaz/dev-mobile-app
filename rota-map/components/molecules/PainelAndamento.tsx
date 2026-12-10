import { Feather } from '@expo/vector-icons';
import { StyleSheet, Text, View } from 'react-native';

import { BodyText } from '../atoms/BodyText';
import { Card } from '../atoms/Card';
import { ErrorText } from '../atoms/ErrorText';
import { LinkText } from '../atoms/LinkText';
import { PrimaryButton } from '../atoms/PrimaryButton';
import { ACOES_ANDAMENTO, Denuncia, proximaEtapa } from '@/constants/denuncias';
import { Cores, Espaco, Fontes } from '@/constants/rotamap';

type PainelAndamentoProps = {
  denuncia: Denuncia;
  onAvancar: () => void;
  onDesfazer: () => void;
  enviando: boolean;
  falha: string | null;
};

/**
 * Molecule: o que só a equipe da prefeitura vê na denúncia. Um botão marca a
 * próxima etapa com a data de hoje; o link desfaz a última, para corrigir um
 * toque errado. Quem denunciou vê a mudança na hora, pelo canal ao vivo.
 */
export function PainelAndamento({ denuncia, onAvancar, onDesfazer, enviando, falha }: PainelAndamentoProps) {
  const proxima = proximaEtapa(denuncia);
  const algumaMarcada = denuncia.historico.slice(1).some((etapa) => etapa.concluida);

  return (
    <Card style={styles.cartao}>
      <View style={styles.titulo}>
        <Feather name="shield" size={16} color={Cores.preto} />
        <Text style={styles.tituloTexto} accessibilityRole="header">
          Equipe da prefeitura
        </Text>
      </View>

      {proxima === null ? (
        <BodyText>Todas as etapas foram concluídas.</BodyText>
      ) : (
        <PrimaryButton
          title={enviando ? 'SALVANDO…' : ACOES_ANDAMENTO[proxima]}
          onPress={onAvancar}
          disabled={enviando}
        />
      )}

      {falha ? <ErrorText>{falha}</ErrorText> : null}

      {algumaMarcada && !enviando ? (
        <View style={styles.desfazer}>
          <LinkText onPress={onDesfazer}>Desfazer última etapa</LinkText>
        </View>
      ) : null}
    </Card>
  );
}

const styles = StyleSheet.create({
  cartao: { gap: Espaco.sm },
  titulo: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  tituloTexto: { fontFamily: Fontes.corpo, fontSize: 15, fontWeight: '800', color: Cores.preto },
  desfazer: { alignItems: 'center' },
});
