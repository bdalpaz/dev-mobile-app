import { useRouter } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import { PrimaryButton } from '@/components/atoms/PrimaryButton';
import { SectionTitle } from '@/components/atoms/SectionTitle';
import { Title } from '@/components/atoms/Title';
import { DataState } from '@/components/molecules/DataState';
import { MenuList } from '@/components/molecules/MenuList';
import { ProfileIdentity } from '@/components/molecules/ProfileIdentity';
import { StatTiles } from '@/components/molecules/StatTiles';
import { AppScreen } from '@/components/organisms/AppScreen';
import { Espaco } from '@/constants/rotamap';
import { contarPorStatus, useDenuncias } from '@/contexts/denuncias';
import { useSessao } from '@/contexts/sessao';

export default function Perfil() {
  const router = useRouter();
  const { minhas, estado, recarregar } = useDenuncias();
  const { perfil, email, sair } = useSessao();
  const bairros = new Set(minhas.map((denuncia) => denuncia.bairro)).size;

  return (
    <AppScreen>
      <Title>PERFIL</Title>

      <ProfileIdentity
        nome={perfil?.nome || 'Sem nome'}
        email={email ?? ''}
        desde={perfil?.desde ?? ''}
        admin={perfil?.admin}
      />

      <View style={styles.bloco}>
        <SectionTitle>Minha contribuição</SectionTitle>
        <DataState estado={estado} onTentarDeNovo={recarregar} />
        <StatTiles
          dados={[
            { valor: minhas.length, rotulo: 'Denúncias\nenviadas' },
            { valor: contarPorStatus(minhas, 'resolvida'), rotulo: 'Problemas\nresolvidos' },
            { valor: bairros, rotulo: 'Bairros\nalcançados' },
          ]}
        />
      </View>

      <View style={styles.bloco}>
        <SectionTitle>Ajustes</SectionTitle>
        <MenuList
          itens={[
            { icone: 'user', rotulo: 'Dados pessoais', onPress: () => router.push('/ajustes/dados') },
            { icone: 'bell', rotulo: 'Notificações', onPress: () => router.push('/ajustes/notificacoes') },
            { icone: 'eye', rotulo: 'Acessibilidade', onPress: () => router.push('/ajustes/acessibilidade') },
            { icone: 'file-text', rotulo: 'Termos de uso', onPress: () => router.push('/ajustes/termos') },
            { icone: 'info', rotulo: 'Sobre o Rota Map', onPress: () => router.push('/ajustes/sobre') },
          ]}
        />
      </View>

      {/* Ao sair, as rotas protegidas levam de volta ao login. */}
      <PrimaryButton title="SAIR" onPress={sair} />
    </AppScreen>
  );
}

const styles = StyleSheet.create({
  bloco: { gap: Espaco.sm },
});
