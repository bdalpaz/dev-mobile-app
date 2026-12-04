import { render, screen, userEvent } from '@testing-library/react-native';

import { Select } from '@/components/atoms/Select';

const BAIRROS = ['Centro', 'Efapi', 'Passo dos Fortes'] as const;

describe('Select', () => {
  test('mostra o placeholder como nome do botão e explica o que ele faz', async () => {
    await render(
      <Select placeholder="Escolha o bairro" options={BAIRROS} value={null} onChange={jest.fn()} />
    );

    const campo = screen.getByRole('button', { name: 'Escolha o bairro' });
    expect(campo).toBeOnTheScreen();
    expect(screen.getByHintText('Abre a lista de opções')).toBe(campo);
  });

  test('com valor escolhido, o botão é anunciado pelo valor', async () => {
    await render(
      <Select placeholder="Escolha o bairro" options={BAIRROS} value="Efapi" onChange={jest.fn()} />
    );

    expect(screen.getByRole('button', { name: 'Efapi' })).toBeOnTheScreen();
    expect(screen.queryByRole('button', { name: 'Escolha o bairro' })).not.toBeOnTheScreen();
  });

  test('a lista só aparece depois de tocar no campo', async () => {
    const user = userEvent.setup();
    await render(
      <Select placeholder="Escolha o bairro" options={BAIRROS} value={null} onChange={jest.fn()} />
    );

    expect(screen.queryByRole('button', { name: 'Passo dos Fortes' })).not.toBeOnTheScreen();

    await user.press(screen.getByRole('button', { name: 'Escolha o bairro' }));

    for (const bairro of BAIRROS) {
      expect(screen.getByRole('button', { name: bairro })).toBeOnTheScreen();
    }
  });

  test('escolher uma opção chama onChange e fecha a lista', async () => {
    const user = userEvent.setup();
    const onChange = jest.fn();
    await render(
      <Select placeholder="Escolha o bairro" options={BAIRROS} value={null} onChange={onChange} />
    );

    await user.press(screen.getByRole('button', { name: 'Escolha o bairro' }));
    await user.press(screen.getByRole('button', { name: 'Passo dos Fortes' }));

    expect(onChange).toHaveBeenCalledTimes(1);
    expect(onChange).toHaveBeenCalledWith('Passo dos Fortes');
    expect(screen.queryByRole('button', { name: 'Passo dos Fortes' })).not.toBeOnTheScreen();
  });

  test('a opção do valor atual aparece selecionada na lista', async () => {
    const user = userEvent.setup();
    await render(
      <Select placeholder="Escolha o bairro" options={BAIRROS} value="Efapi" onChange={jest.fn()} />
    );

    await user.press(screen.getByRole('button', { name: 'Efapi' }));

    expect(screen.getByRole('button', { name: 'Efapi', selected: true })).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'Centro' })).not.toBeSelected();
  });

  test('tocar fora da lista fecha sem escolher nada', async () => {
    const user = userEvent.setup();
    const onChange = jest.fn();
    await render(
      <Select placeholder="Escolha o bairro" options={BAIRROS} value={null} onChange={onChange} />
    );

    await user.press(screen.getByRole('button', { name: 'Escolha o bairro' }));
    await user.press(screen.getByLabelText('Fechar lista'));

    expect(onChange).not.toHaveBeenCalled();
    expect(screen.queryByRole('button', { name: 'Centro' })).not.toBeOnTheScreen();
  });

  // BUG de acessibilidade: o fundo "Fechar lista" é um Pressable, que por padrão
  // é `accessible`, e as opções ficam dentro dele. No iOS um elemento acessível
  // agrupa os filhos, então o VoiceOver só encontra "Fechar lista" e não chega
  // às opções. A correção é deixar o fundo e a lista como irmãos (ou marcar o
  // fundo com `accessible={false}` e dar outra saída acessível). Quando
  // corrigir, troque `test.failing` por `test`.
  test.failing('as opções não ficam escondidas dentro de outro elemento acessível', async () => {
    const user = userEvent.setup();
    await render(
      <Select placeholder="Escolha o bairro" options={BAIRROS} value={null} onChange={jest.fn()} />
    );

    await user.press(screen.getByRole('button', { name: 'Escolha o bairro' }));

    let ancestral = screen.getByRole('button', { name: 'Centro' }).parent;
    while (ancestral) {
      expect(ancestral.props.accessible).not.toBe(true);
      ancestral = ancestral.parent;
    }
  });
});
