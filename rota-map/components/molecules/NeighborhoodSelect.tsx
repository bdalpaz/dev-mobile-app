import { Select } from '../atoms/Select';
import { NOMES_BAIRROS } from '@/constants/bairros';

/**
 * A lista agora mora em `constants/bairros`, junto com o centro de cada bairro
 * que o mapa usa. O nome antigo continua exportado para não quebrar quem já o
 * importava daqui.
 */
export { NOMES_BAIRROS as BAIRROS };

type NeighborhoodSelectProps = {
  value: string | null;
  onChange: (bairro: string) => void;
};

/** Molecule: o Select já preenchido com os bairros — reusado no mapa e na denúncia. */
export function NeighborhoodSelect({ value, onChange }: NeighborhoodSelectProps) {
  return (
    <Select
      placeholder="-Selecione o bairro-"
      options={NOMES_BAIRROS}
      value={value}
      onChange={onChange}
    />
  );
}
