import { fireEvent, render, screen } from '@testing-library/react-native';

import { ItemAlternavel, ToggleList } from '@/components/molecules/ToggleList';

function montarItens(): ItemAlternavel[] {
  return [
    {
      rotulo: 'Andamento das denúncias',
      descricao: 'Avisa quando a situação muda.',
      ligado: true,
      onChange: jest.fn(),
    },
    {
      rotulo: 'Novidades do app',
      descricao: 'Avisa sobre funções novas.',
      ligado: false,
      onChange: jest.fn(),
    },
  ];
}

describe('ToggleList', () => {
  test('mostra um interruptor por item, nomeado pelo rótulo', async () => {
    await render(<ToggleList itens={montarItens()} />);

    expect(screen.getAllByRole('switch')).toHaveLength(2);
    expect(screen.getByRole('switch', { name: 'Andamento das denúncias' })).toBeOnTheScreen();
    expect(screen.getByRole('switch', { name: 'Novidades do app' })).toBeOnTheScreen();
  });

  test('mostra rótulo e descrição, e usa a descrição como dica do interruptor', async () => {
    await render(<ToggleList itens={montarItens()} />);

    expect(screen.getByText('Avisa quando a situação muda.')).toBeOnTheScreen();
    expect(screen.getByHintText('Avisa quando a situação muda.')).toBe(
      screen.getByRole('switch', { name: 'Andamento das denúncias' })
    );
  });

  test('o interruptor reflete se o item está ligado', async () => {
    await render(<ToggleList itens={montarItens()} />);

    expect(screen.getByRole('switch', { name: 'Andamento das denúncias' })).toBeChecked();
    expect(screen.getByRole('switch', { name: 'Novidades do app' })).not.toBeChecked();
  });

  test('alternar chama o onChange do item certo com o novo valor', async () => {
    const itens = montarItens();
    await render(<ToggleList itens={itens} />);

    await fireEvent(screen.getByRole('switch', { name: 'Novidades do app' }), 'valueChange', true);

    expect(itens[1].onChange).toHaveBeenCalledWith(true);
    expect(itens[0].onChange).not.toHaveBeenCalled();
  });
});
