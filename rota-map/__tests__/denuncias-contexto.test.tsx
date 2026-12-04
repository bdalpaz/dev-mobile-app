import { act, renderHook } from '@testing-library/react-native';
import { ReactNode } from 'react';

import { DENUNCIAS_INICIAIS, Denuncia } from '@/constants/denuncias';
import {
  DenunciasProvider,
  NovaDenuncia,
  contarPorStatus,
  useDenuncias,
} from '@/contexts/denuncias';

function ProvedorDeTeste({ children }: { children: ReactNode }) {
  return <DenunciasProvider>{children}</DenunciasProvider>;
}

/** Monta o hook dentro do provider, como as telas fazem. */
function montarContexto() {
  return renderHook(() => useDenuncias(), { wrapper: ProvedorDeTeste });
}

/**
 * Base das denúncias novas: uma de exemplo que não é da pessoa logada e não
 * está em análise, para provar que `registrar` define esses campos por conta
 * própria em vez de copiá-los.
 */
const BASE =
  DENUNCIAS_INICIAIS.find((denuncia) => !denuncia.minha && denuncia.status !== 'analise') ??
  DENUNCIAS_INICIAIS[0];

/**
 * Dados de uma denúncia nova. Parte de uma denúncia de exemplo (com spread)
 * para continuar válida se `NovaDenuncia` ganhar campos (foto, coordenadas…);
 * os testes só fixam os campos de texto.
 */
function novaDenuncia(campos: Partial<NovaDenuncia> = {}): NovaDenuncia {
  return {
    ...BASE,
    problema: 'Calçada quebrada',
    rua: 'Rua Uruguai',
    numero: '300',
    complemento: '',
    bairro: 'Efapi',
    ...campos,
  };
}

describe('contexto de denúncias: estado inicial', () => {
  test('todas começa com as denúncias de exemplo, na mesma ordem', async () => {
    const { result } = await montarContexto();

    expect(result.current.todas).toEqual(DENUNCIAS_INICIAIS);
  });

  test('minhas traz só as denúncias com minha: true', async () => {
    const { result } = await montarContexto();
    const esperadas = DENUNCIAS_INICIAIS.filter((denuncia) => denuncia.minha);

    expect(result.current.minhas).toEqual(esperadas);
    expect(result.current.minhas.length).toBeGreaterThan(0);
    expect(result.current.minhas.length).toBeLessThan(DENUNCIAS_INICIAIS.length);
    expect(result.current.minhas.every((denuncia) => denuncia.minha)).toBe(true);
  });

  test('useDenuncias fora do provider lança um erro explicativo', async () => {
    // O React registra o erro no console; o silêncio deixa a saída do Jest limpa.
    const silenciarConsole = jest.spyOn(console, 'error').mockImplementation(() => {});

    await expect(renderHook(() => useDenuncias())).rejects.toThrow(
      'useDenuncias precisa estar dentro de <DenunciasProvider>.'
    );

    silenciarConsole.mockRestore();
  });
});

describe('contexto de denúncias: buscar', () => {
  test('encontra a denúncia pelo id', async () => {
    const { result } = await montarContexto();
    const alvo = DENUNCIAS_INICIAIS[2];

    expect(result.current.buscar(alvo.id)).toEqual(alvo);
  });

  test('devolve undefined para id inexistente ou ausente', async () => {
    const { result } = await montarContexto();

    expect(result.current.buscar('999')).toBeUndefined();
    expect(result.current.buscar(undefined)).toBeUndefined();
  });
});

describe('contexto de denúncias: registrar', () => {
  afterEach(() => {
    jest.useRealTimers();
  });

  /** Registra dentro de `act` e devolve a denúncia criada. */
  async function registrar(
    contexto: Awaited<ReturnType<typeof montarContexto>>,
    dados: NovaDenuncia
  ): Promise<Denuncia> {
    let criada: Denuncia | undefined;
    await act(async () => {
      criada = contexto.result.current.registrar(dados);
    });
    if (!criada) throw new Error('registrar não devolveu a denúncia');
    return criada;
  }

  test('gera o próximo protocolo do ano e o id seguinte', async () => {
    jest.useFakeTimers({ now: new Date(2026, 9, 20, 10, 30) });
    const contexto = await montarContexto();

    const criada = await registrar(contexto, novaDenuncia());

    // O maior protocolo de 2026 nos dados de exemplo é 2026-0481; o maior id é 6.
    expect(criada.protocolo).toBe('2026-0482');
    expect(criada.id).toBe('7');
  });

  test('protocolos e ids seguem em sequência a cada novo registro', async () => {
    jest.useFakeTimers({ now: new Date(2026, 9, 20, 10, 30) });
    const contexto = await montarContexto();

    const primeira = await registrar(contexto, novaDenuncia());
    const segunda = await registrar(contexto, novaDenuncia({ problema: 'Rampa íngreme' }));

    expect(primeira.protocolo).toBe('2026-0482');
    expect(segunda.protocolo).toBe('2026-0483');
    expect(segunda.id).toBe('8');
  });

  test('no ano novo a numeração do protocolo volta a 0001', async () => {
    jest.useFakeTimers({ now: new Date(2027, 0, 2, 9, 0) });
    const contexto = await montarContexto();

    const primeira = await registrar(contexto, novaDenuncia());
    const segunda = await registrar(contexto, novaDenuncia());

    expect(primeira.protocolo).toBe('2027-0001');
    expect(segunda.protocolo).toBe('2027-0002');
    // O id não depende do ano: continua a partir do maior existente.
    expect(primeira.id).toBe('7');
  });

  test('registra com a data de hoje no formato dd/mm/aaaa', async () => {
    jest.useFakeTimers({ now: new Date(2026, 2, 5, 8, 0) });
    const contexto = await montarContexto();

    const criada = await registrar(contexto, novaDenuncia());

    expect(criada.data).toBe('05/03/2026');
  });

  test('nasce em análise, marcada como da pessoa logada', async () => {
    const contexto = await montarContexto();

    const criada = await registrar(contexto, novaDenuncia());

    expect(criada.status).toBe('analise');
    expect(criada.minha).toBe(true);
  });

  test('apara os espaços dos textos', async () => {
    const contexto = await montarContexto();

    const criada = await registrar(
      contexto,
      novaDenuncia({
        problema: '  Falta de rampa  ',
        rua: '\tRua Uruguai ',
        numero: ' 300 ',
        complemento: '  Esquina  ',
      })
    );

    expect(criada.problema).toBe('Falta de rampa');
    expect(criada.rua).toBe('Rua Uruguai');
    expect(criada.numero).toBe('300');
    expect(criada.complemento).toBe('Esquina');
    expect(criada.bairro).toBe('Efapi');
  });

  test('complemento vazio ou só com espaços vira undefined', async () => {
    const contexto = await montarContexto();

    const vazio = await registrar(contexto, novaDenuncia({ complemento: '' }));
    const soEspacos = await registrar(contexto, novaDenuncia({ complemento: '   ' }));

    expect(vazio.complemento).toBeUndefined();
    expect(soEspacos.complemento).toBeUndefined();
  });

  test('o histórico começa com "Denúncia recebida" concluída na data de hoje', async () => {
    jest.useFakeTimers({ now: new Date(2026, 9, 20, 10, 30) });
    const contexto = await montarContexto();

    const criada = await registrar(contexto, novaDenuncia());
    const [primeira, ...demais] = criada.historico;

    expect(primeira).toEqual({ etapa: 'Denúncia recebida', data: '20/10/2026', concluida: true });
    expect(demais.length).toBeGreaterThan(0);
    expect(demais.every((etapa) => !etapa.concluida && etapa.data === null)).toBe(true);
  });

  test('a denúncia nova entra no topo de todas e de minhas', async () => {
    const contexto = await montarContexto();

    const criada = await registrar(contexto, novaDenuncia());

    expect(contexto.result.current.todas).toHaveLength(DENUNCIAS_INICIAIS.length + 1);
    expect(contexto.result.current.todas[0]).toEqual(criada);
    expect(contexto.result.current.todas.slice(1)).toEqual(DENUNCIAS_INICIAIS);
    expect(contexto.result.current.minhas[0]).toEqual(criada);
  });

  test('a denúncia nova pode ser buscada pelo id', async () => {
    const contexto = await montarContexto();

    const criada = await registrar(contexto, novaDenuncia());

    expect(contexto.result.current.buscar(criada.id)).toEqual(criada);
  });

  // BUG (baixa gravidade): `registrar` calcula id e protocolo a partir de
  // `todas` capturado no último render. Duas chamadas no mesmo ciclo (antes de
  // o React renderizar de novo) geram o mesmo id e o mesmo protocolo. Na tela
  // atual é difícil acontecer, mas com backend ou envio em lote vira duplicata.
  // Quando o contexto passar a calcular dentro do `setTodas`, troque
  // `test.failing` por `test`.
  test.failing('duas denúncias registradas no mesmo ciclo recebem ids e protocolos diferentes', async () => {
    const contexto = await montarContexto();
    const criadas: Denuncia[] = [];

    await act(async () => {
      criadas.push(contexto.result.current.registrar(novaDenuncia()));
      criadas.push(contexto.result.current.registrar(novaDenuncia()));
    });

    expect(criadas[0].id).not.toBe(criadas[1].id);
    expect(criadas[0].protocolo).not.toBe(criadas[1].protocolo);
  });
});

describe('contarPorStatus', () => {
  test('conta as denúncias de exemplo por situação', () => {
    expect(contarPorStatus(DENUNCIAS_INICIAIS, 'analise')).toBe(2);
    expect(contarPorStatus(DENUNCIAS_INICIAIS, 'execucao')).toBe(2);
    expect(contarPorStatus(DENUNCIAS_INICIAIS, 'resolvida')).toBe(2);
  });

  test('conta só a situação pedida e devolve zero quando não há nenhuma', () => {
    const lista: Denuncia[] = [
      { ...DENUNCIAS_INICIAIS[0], status: 'resolvida' },
      { ...DENUNCIAS_INICIAIS[1], status: 'resolvida' },
      { ...DENUNCIAS_INICIAIS[2], status: 'analise' },
    ];

    expect(contarPorStatus(lista, 'resolvida')).toBe(2);
    expect(contarPorStatus(lista, 'analise')).toBe(1);
    expect(contarPorStatus(lista, 'execucao')).toBe(0);
  });

  test('lista vazia dá zero', () => {
    expect(contarPorStatus([], 'analise')).toBe(0);
  });
});
