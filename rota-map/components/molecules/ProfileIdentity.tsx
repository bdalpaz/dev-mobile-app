import { Feather } from '@expo/vector-icons';
import { StyleSheet, Text, View } from 'react-native';

import { Card } from '../atoms/Card';
import { Cores, Espaco, Fontes } from '@/constants/rotamap';

type ProfileIdentityProps = {
  nome: string;
  email: string;
  desde: string;
  /** Conta da equipe da prefeitura. */
  admin?: boolean;
};

/** Molecule: o cartão de identificação no topo do perfil. */
export function ProfileIdentity({ nome, email, desde, admin = false }: ProfileIdentityProps) {
  return (
    <Card>
      <View style={styles.linha}>
        <View style={styles.avatar}>
          <Feather name="user" size={34} color={Cores.preto} />
        </View>
        <View style={styles.textos}>
          <Text style={styles.nome}>{nome}</Text>
          <Text style={styles.email} numberOfLines={1}>
            {email}
          </Text>
          {admin ? (
            <View style={styles.papel}>
              <Feather name="shield" size={12} color={Cores.branco} />
              <Text style={styles.papelTexto}>Equipe da prefeitura</Text>
            </View>
          ) : null}
          <Text style={styles.desde}>No Rota Map desde {desde}</Text>
        </View>
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  linha: { flexDirection: 'row', alignItems: 'center', gap: Espaco.md },
  avatar: {
    width: 64,
    height: 64,
    borderRadius: 32,
    borderWidth: 2,
    borderColor: Cores.preto,
    backgroundColor: Cores.amarelo,
    alignItems: 'center',
    justifyContent: 'center',
  },
  textos: { flex: 1 },
  nome: { fontFamily: Fontes.corpo, fontSize: 19, fontWeight: '800', color: Cores.preto },
  email: { fontFamily: Fontes.corpo, fontSize: 13, color: Cores.placeholder, marginTop: 2 },
  papel: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: 4,
    marginTop: 6,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 999,
    backgroundColor: Cores.preto,
  },
  papelTexto: { fontFamily: Fontes.corpo, fontSize: 11, fontWeight: '700', color: Cores.branco },
  desde: { fontFamily: Fontes.corpo, fontSize: 11, color: Cores.placeholder, marginTop: 6 },
});
