import { render, screen, userEvent } from '@testing-library/react-native';
import { Text } from 'react-native';

import { Card } from '@/components/atoms/Card';

describe('Card', () => {
  test('sem onPress é só uma superfície, sem papel de botão', async () => {
    await render(
      <Card accessibilityLabel="Resumo">
        <Text>Conteúdo</Text>
      </Card>
    );

    expect(screen.getByText('Conteúdo')).toBeOnTheScreen();
    expect(screen.queryByRole('button')).not.toBeOnTheScreen();
  });

  test('com onPress vira um botão com o rótulo informado', async () => {
    await render(
      <Card onPress={jest.fn()} accessibilityLabel="Abrir resumo">
        <Text>Conteúdo</Text>
      </Card>
    );

    expect(screen.getByRole('button', { name: 'Abrir resumo' })).toBeOnTheScreen();
    expect(screen.getByText('Conteúdo')).toBeOnTheScreen();
  });

  test('tocar no card clicável chama onPress', async () => {
    const user = userEvent.setup();
    const onPress = jest.fn();
    await render(
      <Card onPress={onPress} accessibilityLabel="Abrir resumo">
        <Text>Conteúdo</Text>
      </Card>
    );

    await user.press(screen.getByRole('button', { name: 'Abrir resumo' }));

    expect(onPress).toHaveBeenCalledTimes(1);
  });
});
