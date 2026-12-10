import { render, screen, userEvent } from '@testing-library/react-native';

import { ReportCard } from '@/components/molecules/ReportCard';
import type { Denuncia } from '@/constants/denuncias';

import { DENUNCIAS_EXEMPLO } from './fixtures/denuncias';

// Montada com spread para continuar compilando se `Denuncia` ganhar campos.
const DENUNCIA: Denuncia = {
  ...DENUNCIAS_EXEMPLO[0],
  problema: 'Falta de rampa',
  rua: 'Rua Marechal Deodoro',
  numero: '1991',
  bairro: 'Centro',
  protocolo: '2026-0481',
  data: '12/10/2026',
  status: 'execucao',
};

describe('ReportCard', () => {
  test('é um botão com o resumo completo da denúncia como nome', async () => {
    await render(<ReportCard denuncia={DENUNCIA} onPress={jest.fn()} />);

    expect(
      screen.getByRole('button', {
        name: 'Falta de rampa, Rua Marechal Deodoro, 1991, Centro. Protocolo 2026-0481.',
      })
    ).toBeOnTheScreen();
  });

  test('mostra situação, protocolo, problema, endereço e data', async () => {
    await render(<ReportCard denuncia={DENUNCIA} onPress={jest.fn()} />);

    expect(screen.getByText('Em execução')).toBeOnTheScreen();
    expect(screen.getByText('#2026-0481')).toBeOnTheScreen();
    expect(screen.getByText('Falta de rampa')).toBeOnTheScreen();
    expect(screen.getByText('Rua Marechal Deodoro, 1991 — Centro')).toBeOnTheScreen();
    expect(screen.getByText('12/10/2026')).toBeOnTheScreen();
  });

  test('o selo acompanha a situação da denúncia', async () => {
    await render(<ReportCard denuncia={{ ...DENUNCIA, status: 'resolvida' }} onPress={jest.fn()} />);

    expect(screen.getByText('Resolvida')).toBeOnTheScreen();
    expect(screen.queryByText('Em execução')).not.toBeOnTheScreen();
  });

  test('tocar no card chama onPress', async () => {
    const user = userEvent.setup();
    const onPress = jest.fn();
    await render(<ReportCard denuncia={DENUNCIA} onPress={onPress} />);

    await user.press(screen.getByRole('button'));

    expect(onPress).toHaveBeenCalledTimes(1);
  });
});
