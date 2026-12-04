import { render, screen, userEvent } from '@testing-library/react-native';

import { ItemMenu, MenuList } from '@/components/molecules/MenuList';

function montarItens(): ItemMenu[] {
  return [
    { icone: 'user', rotulo: 'Dados pessoais', onPress: jest.fn() },
    { icone: 'bell', rotulo: 'Notificações', onPress: jest.fn() },
    { icone: 'eye', rotulo: 'Acessibilidade', onPress: jest.fn() },
  ];
}

describe('MenuList', () => {
  test('mostra um botão por item, nomeado pelo rótulo', async () => {
    await render(<MenuList itens={montarItens()} />);

    expect(screen.getAllByRole('button')).toHaveLength(3);
    expect(screen.getByRole('button', { name: 'Dados pessoais' })).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'Notificações' })).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'Acessibilidade' })).toBeOnTheScreen();
  });

  test('cada item mostra o seu ícone', async () => {
    await render(<MenuList itens={montarItens()} />);

    expect(screen.getByTestId('icone-user')).toBeOnTheScreen();
    expect(screen.getByTestId('icone-bell')).toBeOnTheScreen();
    expect(screen.getByTestId('icone-eye')).toBeOnTheScreen();
  });

  test('tocar num item chama só o onPress dele', async () => {
    const user = userEvent.setup();
    const itens = montarItens();
    await render(<MenuList itens={itens} />);

    await user.press(screen.getByRole('button', { name: 'Notificações' }));

    expect(itens[1].onPress).toHaveBeenCalledTimes(1);
    expect(itens[0].onPress).not.toHaveBeenCalled();
    expect(itens[2].onPress).not.toHaveBeenCalled();
  });
});
