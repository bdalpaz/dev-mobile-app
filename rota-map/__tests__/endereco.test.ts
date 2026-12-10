import { NOMES_BAIRROS } from '@/constants/bairros';
import { lerEnderecoNominatim } from '@/utils/endereco';

/** Respostas reais do Nominatim para pontos de Chapecó, só com o que importa. */
const CENTRO = {
  address: { house_number: '46', road: 'Rua Marechal Deodoro da Fonseca - D', suburb: 'Centro', city: 'Chapecó' },
};
const EFAPI_SEM_NUMERO = {
  address: { road: 'Rua André Moro', neighbourhood: 'Colatto', suburb: 'Efapi', city: 'Chapecó' },
};

describe('lerEnderecoNominatim', () => {
  test('traz rua, número e bairro da lista', () => {
    expect(lerEnderecoNominatim(CENTRO, NOMES_BAIRROS)).toEqual({
      rua: 'Rua Marechal Deodoro da Fonseca - D',
      numero: '46',
      bairro: 'Centro',
    });
  });

  test('sem número, não inventa um; loteamento não atrapalha o bairro', () => {
    expect(lerEnderecoNominatim(EFAPI_SEM_NUMERO, NOMES_BAIRROS)).toEqual({
      rua: 'Rua André Moro',
      bairro: 'Efapi',
    });
  });

  test('acha o bairro mesmo sem acento ou em maiúsculas, com a grafia da lista', () => {
    const resposta = { address: { road: 'Rua Olavo Bilac', suburb: 'SAO CRISTOVAO' } };
    expect(lerEnderecoNominatim(resposta, NOMES_BAIRROS).bairro).toBe('São Cristóvão');
  });

  test('bairro fora da lista volta separado, para o aviso', () => {
    const resposta = { address: { road: 'Rua X', suburb: 'Passo dos Fortes' } };
    expect(lerEnderecoNominatim(resposta, NOMES_BAIRROS)).toEqual({
      rua: 'Rua X',
      bairroForaDaLista: 'Passo dos Fortes',
    });
  });

  test('faixa de números vira o primeiro número', () => {
    const resposta = { address: { road: 'Rua Y', house_number: '120-130', suburb: 'Centro' } };
    expect(lerEnderecoNominatim(resposta, NOMES_BAIRROS).numero).toBe('120');
  });

  test('resposta vazia ou estranha não quebra', () => {
    expect(lerEnderecoNominatim(null, NOMES_BAIRROS)).toEqual({});
    expect(lerEnderecoNominatim({ error: 'Unable to geocode' }, NOMES_BAIRROS)).toEqual({});
    expect(lerEnderecoNominatim({ address: { road: '  ' } }, NOMES_BAIRROS)).toEqual({});
  });
});
