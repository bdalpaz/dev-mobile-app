import { render, screen, userEvent } from '@testing-library/react-native';

import { Chip } from '@/components/atoms/Chip';

describe('Chip', () => {
  test('é um botão nomeado pelo rótulo', async () => {
    await render(<Chip label="Centro" selected={false} onPress={jest.fn()} />);

    expect(screen.getByRole('button', { name: 'Centro' })).toBeOnTheScreen();
    expect(screen.getByText('Centro')).toBeOnTheScreen();
  });

  test('informa ao leitor de tela se está selecionado', async () => {
    await render(<Chip label="Centro" selected onPress={jest.fn()} />);

    expect(screen.getByRole('button', { name: 'Centro' })).toBeSelected();
  });

  test('informa quando não está selecionado', async () => {
    await render(<Chip label="Centro" selected={false} onPress={jest.fn()} />);

    expect(screen.getByRole('button', { name: 'Centro' })).not.toBeSelected();
  });

  test('tocar chama onPress', async () => {
    const user = userEvent.setup();
    const onPress = jest.fn();
    await render(<Chip label="Centro" selected={false} onPress={onPress} />);

    await user.press(screen.getByRole('button', { name: 'Centro' }));

    expect(onPress).toHaveBeenCalledTimes(1);
  });
});
