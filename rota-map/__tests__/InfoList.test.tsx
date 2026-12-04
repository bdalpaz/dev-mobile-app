import { render, screen } from '@testing-library/react-native';

import { InfoList } from '@/components/molecules/InfoList';

const DADOS = [
  { rotulo: 'Protocolo', valor: '2026-0481' },
  { rotulo: 'Bairro', valor: 'Centro' },
  { rotulo: 'Data', valor: '12/10/2026' },
];

describe('InfoList', () => {
  test('mostra cada rótulo e valor', async () => {
    await render(<InfoList dados={DADOS} />);

    for (const { rotulo, valor } of DADOS) {
      expect(screen.getByText(rotulo)).toBeOnTheScreen();
      expect(screen.getByText(valor)).toBeOnTheScreen();
    }
  });

  test('o leitor de tela lê cada par como um item só, "rótulo: valor"', async () => {
    await render(<InfoList dados={DADOS} />);

    for (const { rotulo, valor } of DADOS) {
      const linha = screen.getByLabelText(`${rotulo}: ${valor}`);
      expect(linha).toHaveProp('accessible', true);
      expect(linha).toHaveTextContent(`${rotulo}${valor}`);
    }
  });

  test('lista vazia não mostra nada', async () => {
    await render(<InfoList dados={[]} />);

    expect(screen.queryByText(/.+/)).not.toBeOnTheScreen();
  });
});
