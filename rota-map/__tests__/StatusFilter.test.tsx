import { render, screen, userEvent } from '@testing-library/react-native';

import { StatusFilter } from '@/components/molecules/StatusFilter';

const ROTULOS = ['Todas', 'Em análise', 'Em execução', 'Resolvidas'];

describe('StatusFilter', () => {
  test('mostra uma opção por situação, mais "Todas"', async () => {
    await render(<StatusFilter value={null} onChange={jest.fn()} />);

    expect(screen.getAllByRole('button')).toHaveLength(ROTULOS.length);
    for (const rotulo of ROTULOS) {
      expect(screen.getByRole('button', { name: rotulo })).toBeOnTheScreen();
    }
  });

  test('sem filtro, só "Todas" aparece selecionada', async () => {
    await render(<StatusFilter value={null} onChange={jest.fn()} />);

    expect(screen.getByRole('button', { name: 'Todas' })).toBeSelected();
    expect(screen.getByRole('button', { name: 'Em análise' })).not.toBeSelected();
    expect(screen.getByRole('button', { name: 'Em execução' })).not.toBeSelected();
    expect(screen.getByRole('button', { name: 'Resolvidas' })).not.toBeSelected();
  });

  test('a situação filtrada é a única com accessibilityState.selected', async () => {
    await render(<StatusFilter value="execucao" onChange={jest.fn()} />);

    expect(screen.getByRole('button', { name: 'Em execução', selected: true })).toBeOnTheScreen();
    expect(screen.getAllByRole('button', { selected: true })).toHaveLength(1);
    expect(screen.getByRole('button', { name: 'Todas' })).not.toBeSelected();
  });

  test('"Todas" chama onChange(null)', async () => {
    const user = userEvent.setup();
    const onChange = jest.fn();
    await render(<StatusFilter value="analise" onChange={onChange} />);

    await user.press(screen.getByRole('button', { name: 'Todas' }));

    expect(onChange).toHaveBeenCalledTimes(1);
    expect(onChange).toHaveBeenCalledWith(null);
  });

  test.each([
    ['Em análise', 'analise'],
    ['Em execução', 'execucao'],
    ['Resolvidas', 'resolvida'],
  ])('"%s" chama onChange com "%s"', async (rotulo, valor) => {
    const user = userEvent.setup();
    const onChange = jest.fn();
    await render(<StatusFilter value={null} onChange={onChange} />);

    await user.press(screen.getByRole('button', { name: rotulo }));

    expect(onChange).toHaveBeenCalledWith(valor);
  });
});
