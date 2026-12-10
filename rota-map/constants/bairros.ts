import type { Denuncia } from './denuncias';

export type Coordenadas = Denuncia['coordenadas'];

export type Bairro = {
  nome: string;
  /**
   * Centro aproximado: o ponto do rótulo do bairro no OpenStreetMap
   * (Nominatim), arredondado. Serve para aproximar o mapa no bairro e para
   * posicionar a denúncia nova enquanto o formulário não pede o ponto exato
   * (nem há geocodificação do endereço).
   */
  centro: Coordenadas;
};

/** Centro aproximado da área urbana de Chapecó: onde o mapa abre e o ponto de reserva. */
export const CENTRO_CHAPECO: Coordenadas = { latitude: -27.1004, longitude: -52.6152 };

/**
 * Bairros de Chapecó presentes no mapa do Figma, em ordem alfabética porque é
 * assim que aparecem na lista de escolha.
 */
export const BAIRROS_CHAPECO: readonly Bairro[] = [
  { nome: 'Água Santa', centro: { latitude: -27.0562, longitude: -52.6506 } },
  { nome: 'Alvorada', centro: { latitude: -27.0804, longitude: -52.6428 } },
  { nome: 'Araras', centro: { latitude: -27.0892, longitude: -52.694 } },
  { nome: 'Bela Vista', centro: { latitude: -27.0791, longitude: -52.6298 } },
  { nome: 'Bom Pastor', centro: { latitude: -27.1016, longitude: -52.5933 } },
  { nome: 'Centro', centro: { latitude: -27.1043, longitude: -52.6146 } },
  { nome: 'Efapi', centro: { latitude: -27.0991, longitude: -52.6756 } },
  { nome: 'Jardim Itália', centro: { latitude: -27.1059, longitude: -52.6224 } },
  { nome: 'Presidente Médici', centro: { latitude: -27.0928, longitude: -52.6032 } },
  { nome: 'São Cristóvão', centro: { latitude: -27.0895, longitude: -52.6277 } },
];

/** Só os nomes, na forma que o `Select` espera. */
export const NOMES_BAIRROS: readonly string[] = BAIRROS_CHAPECO.map((bairro) => bairro.nome);

/**
 * Centro do bairro pelo nome. Cai no centro da cidade se o nome não estiver na
 * lista, para que uma denúncia nunca fique sem posição no mapa.
 */
export function centroDoBairro(nome: string): Coordenadas {
  return BAIRROS_CHAPECO.find((bairro) => bairro.nome === nome)?.centro ?? CENTRO_CHAPECO;
}

/**
 * Se um ponto cai na região de Chapecó (uns 25 km em volta do centro). Serve
 * para recusar uma localização do GPS que levaria o alfinete para outra cidade.
 */
export function pertoDeChapeco({ latitude, longitude }: Coordenadas): boolean {
  return (
    Math.abs(latitude - CENTRO_CHAPECO.latitude) <= 0.22 &&
    Math.abs(longitude - CENTRO_CHAPECO.longitude) <= 0.25
  );
}
