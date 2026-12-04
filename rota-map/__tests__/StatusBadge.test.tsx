import { render, screen } from '@testing-library/react-native';

import { StatusBadge } from '@/components/atoms/StatusBadge';
import { StatusDenuncia } from '@/constants/denuncias';

// Os ícones vêm do mock em jest.setup.ts, com testID "icone-<nome>".
const CASOS: [StatusDenuncia, string, string][] = [
  ['analise', 'Em análise', 'clock'],
  ['execucao', 'Em execução', 'tool'],
  ['resolvida', 'Resolvida', 'check'],
];

describe('StatusBadge', () => {
  test.each(CASOS)('status %s mostra o rótulo "%s" e o ícone %s', async (status, rotulo, icone) => {
    await render(<StatusBadge status={status} />);

    expect(screen.getByText(rotulo)).toBeOnTheScreen();
    expect(screen.getByTestId(`icone-${icone}`)).toBeOnTheScreen();
  });

  test('cada situação tem um ícone diferente, para não depender só da cor', () => {
    const icones = CASOS.map(([, , icone]) => icone);

    expect(new Set(icones).size).toBe(CASOS.length);
  });
});
