import { render, screen, userEvent } from '@testing-library/react-native';

import { PrimaryButton } from '@/components/atoms/PrimaryButton';

describe('PrimaryButton', () => {
  test('é um botão nomeado pelo título', async () => {
    await render(<PrimaryButton title="Enviar denúncia" onPress={jest.fn()} />);

    expect(screen.getByRole('button', { name: 'Enviar denúncia' })).toBeOnTheScreen();
    expect(screen.getByText('Enviar denúncia')).toBeOnTheScreen();
  });

  test('tocar chama onPress uma vez', async () => {
    const user = userEvent.setup();
    const onPress = jest.fn();
    await render(<PrimaryButton title="Enviar denúncia" onPress={onPress} />);

    await user.press(screen.getByRole('button', { name: 'Enviar denúncia' }));

    expect(onPress).toHaveBeenCalledTimes(1);
  });
});
