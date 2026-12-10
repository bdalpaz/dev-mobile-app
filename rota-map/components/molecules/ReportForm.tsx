import { StyleSheet, View } from 'react-native';

import { FormField } from './FormField';

export type CamposEndereco = {
  problema: string;
  rua: string;
  numero: string;
  complemento: string;
  /** Opcional: o que a vistoria precisa saber e a foto não mostra. */
  descricao: string;
};

type ReportFormProps = {
  valores: CamposEndereco;
  onChange: (campo: keyof CamposEndereco, valor: string) => void;
  erros: Partial<Record<keyof CamposEndereco, string>>;
};

/**
 * Molecule: os campos de endereço da denúncia, reaproveitando o FormField do login.
 *
 * Número e complemento ficam em linhas próprias: lado a lado, os dois rótulos
 * somados não cabem na largura do celular e o segundo campo saía da tela.
 */
export function ReportForm({ valores, onChange, erros }: ReportFormProps) {
  return (
    <View style={styles.grupo}>
      <FormField
        label="Problema"
        placeholder="Falta de rampa"
        value={valores.problema}
        onChangeText={(valor) => onChange('problema', valor)}
        erro={erros.problema}
      />
      <FormField
        label="Rua"
        placeholder="Nome da rua"
        value={valores.rua}
        onChangeText={(valor) => onChange('rua', valor)}
        erro={erros.rua}
      />
      <FormField
        label="Número"
        placeholder="1991"
        keyboardType="number-pad"
        value={valores.numero}
        onChangeText={(valor) => onChange('numero', valor)}
        erro={erros.numero}
      />
      <FormField
        label="Complemento"
        placeholder="Apto 12"
        value={valores.complemento}
        onChangeText={(valor) => onChange('complemento', valor)}
      />
      <FormField
        label="Descrição"
        placeholder="Opcional. Ex.: a rampa termina num degrau de 15 cm."
        multiline
        maxLength={1000}
        value={valores.descricao}
        onChangeText={(valor) => onChange('descricao', valor)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  grupo: { gap: 12 },
});
