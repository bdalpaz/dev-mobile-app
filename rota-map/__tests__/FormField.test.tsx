import { render, screen, userEvent } from '@testing-library/react-native';

import { FormField } from '@/components/molecules/FormField';

describe('FormField', () => {
  test('mostra o rótulo e identifica o campo por ele', async () => {
    await render(<FormField label="E-mail" placeholder="nome@exemplo.com" />);

    expect(screen.getByText('E-mail:')).toBeOnTheScreen();
    expect(screen.getByLabelText('E-mail')).toBe(screen.getByPlaceholderText('nome@exemplo.com'));
  });

  test('repassa as propriedades ao campo de texto', async () => {
    const user = userEvent.setup();
    const onChangeText = jest.fn();
    await render(<FormField label="Nome" value="Ana" onChangeText={onChangeText} />);

    const campo = screen.getByLabelText('Nome');
    expect(campo).toHaveDisplayValue('Ana');

    await user.type(campo, 'x');
    expect(onChangeText).toHaveBeenCalled();
  });

  test('sem erro, não mostra mensagem, ícone de erro nem dica de acessibilidade', async () => {
    await render(<FormField label="E-mail" />);

    expect(screen.queryByTestId('icone-alert-circle')).not.toBeOnTheScreen();
    expect(screen.getByLabelText('E-mail')).not.toHaveProp('accessibilityHint', expect.anything());
  });

  test('com erro, mostra o ErrorText com ícone e repete a mensagem como dica do campo', async () => {
    await render(<FormField label="E-mail" erro="Informe um e-mail válido." />);

    expect(screen.getByText('Informe um e-mail válido.')).toBeOnTheScreen();
    expect(screen.getByTestId('icone-alert-circle')).toBeOnTheScreen();
    expect(screen.getByHintText('Informe um e-mail válido.')).toBe(screen.getByLabelText('E-mail'));
  });

  test('a mensagem de erro fica numa região viva, anunciada assim que aparece', async () => {
    await render(<FormField label="E-mail" erro="Informe um e-mail válido." />);

    // O ErrorText é uma View com role "alert", mas sem `accessible`; por isso
    // `getByRole('alert')` não a encontra e a busca parte do texto.
    const regiao = screen.getByText('Informe um e-mail válido.').parent;
    expect(regiao).toHaveProp('accessibilityLiveRegion', 'polite');
    expect(regiao).toHaveProp('accessibilityRole', 'alert');
  });
});
