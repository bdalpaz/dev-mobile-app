import { act, renderHook, waitFor } from '@testing-library/react-native';
import { ReactNode } from 'react';

import { centroDoBairro } from '@/constants/bairros';
import {
  DenunciasProvider,
  LinhaDenuncia,
  NovaDenuncia,
  contarPorStatus,
  useDenuncias,
} from '@/contexts/denuncias';
import { SessaoProvider, useSessao } from '@/contexts/sessao';

import { DENUNCIAS_EXEMPLO } from './fixtures/denuncias';
import { banco, emitir, linhasDeExemplo, reiniciarBanco } from './fixtures/supabase-falso';

jest.mock('@/lib/supabase', () => require('./fixtures/supabase-falso'));

function Provedores({ children }: { children: ReactNode }) {
  return (
    <SessaoProvider>
      <DenunciasProvider>{children}</DenunciasProvider>
    </SessaoProvider>
  );
}

/** Monta os dois contextos, como as telas veem, e espera a lista chegar. */
async function montar() {
  const hook = await renderHook(() => ({ denuncias: useDenuncias(), sessao: useSessao() }), {
    wrapper: Provedores,
  });
  await waitFor(() => expect(hook.result.current.denuncias.estado).toBe('pronto'));
  await waitFor(() => expect(hook.result.current.sessao.estado).toBe('pronta'));
  return hook;
}

function novaDenuncia(campos: Partial<NovaDenuncia> = {}): NovaDenuncia {
  return {
    problema: '  Calçada quebrada ',
    rua: ' Rua Uruguai',
    numero: '300 ',
    complemento: '',
    bairro: 'Efapi',
    ...campos,
  };
}

const respostaDaFoto = {
  arrayBuffer: () => Promise.resolve(new ArrayBuffer(8)),
  headers: { get: () => null },
} as unknown as Response;

beforeEach(() => {
  reiniciarBanco();
  jest.spyOn(global, 'fetch').mockResolvedValue(respostaDaFoto);
});

afterEach(() => {
  jest.restoreAllMocks();
});

describe('sessão anônima', () => {
  test('sem sessão guardada, cria uma conta anônima', async () => {
    const { result } = await montar();

    expect(result.current.sessao.usuarioId).toBe('usuario-da-pessoa');
    expect(banco.sessao).not.toBeNull();
  });

  test('com sessão guardada, reaproveita a mesma conta', async () => {
    banco.sessao = { user: { id: 'conta-antiga' } };
    banco.idAnonimo = 'conta-nova';

    const { result } = await montar();

    expect(result.current.sessao.usuarioId).toBe('conta-antiga');
  });

  test('se o login anônimo falha, fica em erro e tenta de novo quando pedido', async () => {
    banco.falharLogin = true;
    const { result } = await renderHook(() => useSessao(), { wrapper: Provedores });
    await waitFor(() => expect(result.current.estado).toBe('erro'));
    expect(result.current.usuarioId).toBeNull();

    banco.falharLogin = false;
    await act(async () => result.current.tentarDeNovo());

    await waitFor(() => expect(result.current.estado).toBe('pronta'));
    expect(result.current.usuarioId).toBe('usuario-da-pessoa');
  });
});

describe('leitura das denúncias', () => {
  test('converte as linhas do banco para a forma das telas', async () => {
    const { result } = await montar();
    const [obstruida, piso] = result.current.denuncias.todas;

    expect(obstruida).toMatchObject({
      id: '2',
      protocolo: '2026-0477',
      status: 'analise',
      data: '09/10/2026',
      complemento: undefined,
      fotoUri: undefined,
      coordenadas: { latitude: -27.1023, longitude: -52.6151 },
    });
    expect(piso.complemento).toBe('Ponto de ônibus');
    expect(piso.fotoUri).toBe(
      'https://exemplo.supabase.co/storage/v1/object/public/fotos/usuario-da-pessoa/1.jpg'
    );
  });

  test('a situação sai das datas do andamento', async () => {
    banco.linhas = [
      { ...linhasDeExemplo()[0], id: 10, obra_iniciada_em: '2026-10-10' },
      { ...linhasDeExemplo()[0], id: 11, obra_iniciada_em: '2026-10-10', obra_concluida_em: '2026-10-20' },
      { ...linhasDeExemplo()[0], id: 12, vistoria_em: '2026-10-05' },
    ];

    const { result } = await montar();

    expect(result.current.denuncias.todas.map((denuncia) => denuncia.status)).toEqual([
      'execucao',
      'resolvida',
      'analise',
    ]);
  });

  test('o histórico marca as etapas com data e formata as datas', async () => {
    const { result } = await montar();
    const piso = result.current.denuncias.buscar('1');

    expect(piso?.historico).toEqual([
      { etapa: 'Denúncia recebida', data: '02/10/2026', concluida: true },
      { etapa: 'Vistoria no local', data: '04/10/2026', concluida: true },
      { etapa: 'Obra em andamento', data: '07/10/2026', concluida: true },
      { etapa: 'Obra concluída', data: '14/10/2026', concluida: true },
    ]);
    expect(result.current.denuncias.buscar('2')?.historico.slice(1).every((etapa) => !etapa.concluida)).toBe(
      true
    );
  });

  test('minhas traz só as denúncias com o autor deste aparelho', async () => {
    const { result } = await montar();

    expect(result.current.denuncias.minhas.map((denuncia) => denuncia.id)).toEqual(['1']);
    expect(result.current.denuncias.buscar('2')?.minha).toBe(false);
  });

  test('buscar devolve undefined para id desconhecido ou ausente', async () => {
    const { result } = await montar();

    expect(result.current.denuncias.buscar('999')).toBeUndefined();
    expect(result.current.denuncias.buscar(undefined)).toBeUndefined();
  });

  test('se a leitura falha, fica em erro e recarregar busca de novo', async () => {
    banco.falharLeitura = true;
    const { result } = await renderHook(() => useDenuncias(), { wrapper: Provedores });
    await waitFor(() => expect(result.current.estado).toBe('erro'));
    expect(result.current.todas).toEqual([]);

    banco.falharLeitura = false;
    await act(async () => result.current.recarregar());

    await waitFor(() => expect(result.current.estado).toBe('pronto'));
    expect(result.current.todas).toHaveLength(2);
  });
});

describe('registrar', () => {
  async function registrar(hook: Awaited<ReturnType<typeof montar>>, dados: NovaDenuncia) {
    let criada;
    await act(async () => {
      criada = await hook.result.current.denuncias.registrar(dados);
    });
    if (!criada) throw new Error('registrar não devolveu a denúncia');
    return criada as Awaited<ReturnType<typeof hook.result.current.denuncias.registrar>>;
  }

  test('envia só os campos do formulário, aparados, com o centro do bairro', async () => {
    const hook = await montar();

    await registrar(hook, novaDenuncia());

    const { latitude, longitude } = centroDoBairro('Efapi');
    expect(banco.inseridas).toEqual([
      {
        problema: 'Calçada quebrada',
        rua: 'Rua Uruguai',
        numero: '300',
        complemento: null,
        bairro: 'Efapi',
        latitude,
        longitude,
        foto_path: null,
      },
    ]);
  });

  test('devolve a denúncia do banco, marcada como minha, e a põe no topo', async () => {
    const hook = await montar();

    const criada = await registrar(hook, novaDenuncia({ complemento: ' Apto 12 ' }));

    expect(criada).toMatchObject({ protocolo: '2026-0482', status: 'analise', minha: true, complemento: 'Apto 12' });
    expect(hook.result.current.denuncias.todas[0].id).toBe(criada.id);
    expect(hook.result.current.denuncias.minhas[0].id).toBe(criada.id);
    expect(hook.result.current.denuncias.todas).toHaveLength(3);
  });

  test('com foto, envia o arquivo para a pasta da pessoa antes de registrar', async () => {
    const hook = await montar();

    const criada = await registrar(hook, novaDenuncia({ fotoUri: 'file:///cache/foto.PNG' }));

    expect(global.fetch).toHaveBeenCalledWith('file:///cache/foto.PNG');
    expect(banco.uploads).toHaveLength(1);
    expect(banco.uploads[0].caminho).toMatch(/^usuario-da-pessoa\/\d+\.png$/);
    expect(banco.uploads[0].tipo).toBe('image/png');
    expect(banco.inseridas[0].foto_path).toBe(banco.uploads[0].caminho);
    expect(criada.fotoUri).toContain(banco.uploads[0].caminho);
  });

  test('foto sem extensão (navegador) usa o tipo do arquivo', async () => {
    jest.spyOn(global, 'fetch').mockResolvedValue({
      ...respostaDaFoto,
      headers: { get: () => 'image/webp' },
    } as unknown as Response);
    const hook = await montar();

    await registrar(hook, novaDenuncia({ fotoUri: 'blob:http://localhost/abc' }));

    expect(banco.uploads[0]).toMatchObject({ tipo: 'image/webp' });
    expect(banco.uploads[0].caminho).toMatch(/\.webp$/);
  });

  test('se a foto não sobe, não registra e explica o motivo', async () => {
    banco.falharUpload = true;
    const hook = await montar();

    await expect(
      hook.result.current.denuncias.registrar(novaDenuncia({ fotoUri: 'file:///foto.jpg' }))
    ).rejects.toThrow('Não foi possível enviar a foto');
    expect(banco.inseridas).toEqual([]);
  });

  test('se o banco recusa, rejeita com mensagem e a lista não muda', async () => {
    banco.falharInsercao = true;
    const hook = await montar();

    await expect(hook.result.current.denuncias.registrar(novaDenuncia())).rejects.toThrow(
      'Não foi possível registrar a denúncia'
    );
    expect(hook.result.current.denuncias.todas).toHaveLength(2);
  });

  test('sem sessão, não tenta registrar', async () => {
    banco.falharLogin = true;
    const { result } = await renderHook(() => useDenuncias(), { wrapper: Provedores });
    await waitFor(() => expect(result.current.estado).toBe('pronto'));

    await expect(result.current.registrar(novaDenuncia())).rejects.toThrow('Ainda conectando');
    expect(banco.inseridas).toEqual([]);
  });
});

describe('atualização ao vivo', () => {
  const deOutroAparelho = (): LinhaDenuncia => ({
    ...linhasDeExemplo()[0],
    id: 50,
    protocolo: '2026-0500',
    autor: 'outra-pessoa',
    criada_em: '2026-12-01T13:00:00Z',
  });

  test('denúncia de outro aparelho aparece no topo e não é minha', async () => {
    const { result } = await montar();

    await act(async () => emitir({ eventType: 'INSERT', new: deOutroAparelho(), old: {} }));

    expect(result.current.denuncias.todas[0]).toMatchObject({ id: '50', minha: false });
  });

  test('andamento atualizado pela prefeitura muda a situação sem duplicar', async () => {
    const { result } = await montar();

    await act(async () =>
      emitir({
        eventType: 'UPDATE',
        new: { ...linhasDeExemplo()[0], obra_iniciada_em: '2026-12-05' },
        old: {},
      })
    );

    expect(result.current.denuncias.todas).toHaveLength(2);
    expect(result.current.denuncias.buscar('2')?.status).toBe('execucao');
  });

  test('o aviso da própria inserção não duplica a denúncia', async () => {
    const hook = await montar();
    let criada;
    await act(async () => {
      criada = await hook.result.current.denuncias.registrar(novaDenuncia());
    });

    await act(async () => emitir({ eventType: 'INSERT', new: banco.linhas[0], old: {} }));

    expect(hook.result.current.denuncias.todas.filter((denuncia) => denuncia.id === criada!.id)).toHaveLength(1);
  });

  test('denúncia apagada some da lista', async () => {
    const { result } = await montar();

    await act(async () => emitir({ eventType: 'DELETE', new: {}, old: { id: 2 } }));

    expect(result.current.denuncias.buscar('2')).toBeUndefined();
  });

  test('ao desmontar, sai do canal', async () => {
    const { unmount } = await montar();

    await act(async () => unmount());

    expect(banco.canaisRemovidos).toBe(1);
  });
});

describe('contarPorStatus', () => {
  test('conta as denúncias de exemplo por situação', () => {
    expect(contarPorStatus(DENUNCIAS_EXEMPLO, 'analise')).toBe(2);
    expect(contarPorStatus(DENUNCIAS_EXEMPLO, 'execucao')).toBe(2);
    expect(contarPorStatus(DENUNCIAS_EXEMPLO, 'resolvida')).toBe(2);
  });

  test('devolve zero quando não há nenhuma na situação', () => {
    expect(contarPorStatus([{ ...DENUNCIAS_EXEMPLO[0], status: 'analise' }], 'resolvida')).toBe(0);
  });
});
