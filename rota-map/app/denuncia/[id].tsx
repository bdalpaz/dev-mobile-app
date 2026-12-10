import { Feather } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { BodyText } from '@/components/atoms/BodyText';
import { Card } from '@/components/atoms/Card';
import { SectionTitle } from '@/components/atoms/SectionTitle';
import { StatusBadge } from '@/components/atoms/StatusBadge';
import { Title } from '@/components/atoms/Title';
import { BackLink } from '@/components/molecules/BackLink';
import { DataState } from '@/components/molecules/DataState';
import { InfoList } from '@/components/molecules/InfoList';
import { PainelAndamento } from '@/components/molecules/PainelAndamento';
import { StatusTimeline } from '@/components/molecules/StatusTimeline';
import { AppScreen } from '@/components/organisms/AppScreen';
import { VisualizadorFoto } from '@/components/organisms/VisualizadorFoto';
import { Cores, Espaco, Fontes } from '@/constants/rotamap';
import { useDenuncias } from '@/contexts/denuncias';
import { useSessao } from '@/contexts/sessao';

export default function DetalheDenuncia() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { buscar, estado, recarregar, avancarEtapa, desfazerEtapa } = useDenuncias();
  const admin = useSessao().perfil?.admin === true;
  const denuncia = buscar(id);
  const [fotoAberta, setFotoAberta] = useState(false);
  const [salvando, setSalvando] = useState(false);
  const [falha, setFalha] = useState<string | null>(null);

  /** Avança ou desfaz uma etapa; a tela atualiza sozinha quando o banco responde. */
  async function mudarAndamento(acao: (id: string) => Promise<void>) {
    if (!denuncia || salvando) return;
    setSalvando(true);
    setFalha(null);
    try {
      await acao(denuncia.id);
    } catch (erro) {
      setFalha(erro instanceof Error ? erro.message : 'Não foi possível atualizar o andamento.');
    } finally {
      setSalvando(false);
    }
  }

  // Aberta por link direto, a tela pode chegar antes da lista.
  if (!denuncia && estado !== 'pronto') {
    return (
      <AppScreen>
        <BackLink onPress={() => router.back()} />
        <DataState estado={estado} onTentarDeNovo={recarregar} carregando="Carregando denúncia…" />
      </AppScreen>
    );
  }

  if (!denuncia) {
    return (
      <AppScreen>
        <BackLink onPress={() => router.back()} />
        <Title>NÃO ENCONTRADA</Title>
        <BodyText style={styles.centralizado}>
          Esta denúncia não existe ou foi removida.
        </BodyText>
      </AppScreen>
    );
  }

  const descricaoFoto = `Fotografia do local denunciado: ${denuncia.problema}, ${denuncia.rua}, ${denuncia.numero}`;

  return (
    <AppScreen>
      <BackLink onPress={() => router.back()} />

      <View style={styles.cabecalho}>
        <StatusBadge status={denuncia.status} />
        <Text style={styles.problema}>{denuncia.problema}</Text>
        <Text style={styles.protocolo}>Protocolo #{denuncia.protocolo}</Text>
      </View>

      {denuncia.fotoUri ? (
        <>
          <Pressable
            onPress={() => setFotoAberta(true)}
            accessibilityRole="imagebutton"
            accessibilityLabel={`${descricaoFoto}. Toque para ver em tela cheia.`}
            style={({ pressed }) => [styles.moldura, pressed && styles.molduraPressionada]}>
            <Image source={{ uri: denuncia.fotoUri }} style={styles.foto} contentFit="cover" transition={150} />
            <View style={styles.ampliar}>
              <Feather name="maximize-2" size={16} color={Cores.preto} />
              <Text style={styles.ampliarTexto}>Ampliar</Text>
            </View>
          </Pressable>
          <VisualizadorFoto
            uri={denuncia.fotoUri}
            descricao={descricaoFoto}
            visivel={fotoAberta}
            onFechar={() => setFotoAberta(false)}
          />
        </>
      ) : (
        <Card>
          <Text style={styles.semFoto}>Denúncia registrada sem fotografia.</Text>
        </Card>
      )}

      <View style={styles.bloco}>
        <SectionTitle>Local</SectionTitle>
        <Card>
          <InfoList
            dados={[
              { rotulo: 'Rua', valor: `${denuncia.rua}, ${denuncia.numero}` },
              ...(denuncia.complemento
                ? [{ rotulo: 'Complemento', valor: denuncia.complemento }]
                : []),
              { rotulo: 'Bairro', valor: denuncia.bairro },
              { rotulo: 'Registro', valor: denuncia.data },
            ]}
          />
        </Card>
      </View>

      {denuncia.descricao ? (
        <View style={styles.bloco}>
          <SectionTitle>Descrição</SectionTitle>
          <Card>
            <BodyText>{denuncia.descricao}</BodyText>
          </Card>
        </View>
      ) : null}

      <View style={styles.bloco}>
        <SectionTitle>Andamento</SectionTitle>
        <Card>
          <StatusTimeline etapas={denuncia.historico} />
        </Card>
        {admin ? (
          <PainelAndamento
            denuncia={denuncia}
            onAvancar={() => mudarAndamento(avancarEtapa)}
            onDesfazer={() => mudarAndamento(desfazerEtapa)}
            enviando={salvando}
            falha={falha}
          />
        ) : null}
      </View>
    </AppScreen>
  );
}

const styles = StyleSheet.create({
  cabecalho: { gap: Espaco.xs },
  problema: { fontFamily: Fontes.titulo, fontSize: 28, lineHeight: 34, color: Cores.preto },
  protocolo: { fontFamily: Fontes.corpo, fontSize: 13, color: Cores.placeholder },
  moldura: {
    height: 200,
    backgroundColor: Cores.oliva,
    borderWidth: 1,
    borderColor: Cores.preto,
    borderRadius: 14,
    overflow: 'hidden',
  },
  molduraPressionada: { opacity: 0.85 },
  foto: { flex: 1 },
  ampliar: {
    position: 'absolute',
    right: 10,
    bottom: 10,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: Cores.preto,
    backgroundColor: Cores.amarelo,
  },
  ampliarTexto: { fontFamily: Fontes.corpo, fontSize: 13, fontWeight: '700', color: Cores.preto },
  semFoto: { fontFamily: Fontes.corpo, fontSize: 14, color: Cores.placeholder, textAlign: 'center' },
  bloco: { gap: Espaco.sm },
  centralizado: { textAlign: 'center' },
});
