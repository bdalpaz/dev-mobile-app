/**
 * Leitura do endereço que o Nominatim (OpenStreetMap) devolve para um ponto.
 * Módulo puro, para testar sem rede; a consulta em si fica em lib/geocodificacao.ts.
 */

export type EnderecoDoPonto = {
  rua?: string;
  numero?: string;
  /** Um dos bairros da lista do app, com a grafia da lista. */
  bairro?: string;
  /** Bairro que o mapa achou mas que não está na lista do app. */
  bairroForaDaLista?: string;
};

/** Sem acento e sem diferença de maiúsculas: "SAO CRISTOVAO" acha "São Cristóvão". */
function normalizar(texto: string) {
  return texto.normalize('NFD').replace(/[̀-ͯ]/g, '').trim().toLowerCase();
}

/**
 * Converte a resposta do Nominatim (formato jsonv2 com addressdetails). O
 * bairro costuma vir em `suburb`; `neighbourhood` às vezes traz um loteamento
 * dentro dele (ex.: "Colatto", na Efapi), então só serve se bater com a lista.
 * O número vem só às vezes e pode ser uma faixa ("120-130"): fica o primeiro.
 */
export function lerEnderecoNominatim(resposta: unknown, bairros: readonly string[]): EnderecoDoPonto {
  if (typeof resposta !== 'object' || resposta === null) return {};
  const endereco = (resposta as { address?: Record<string, unknown> }).address;
  if (typeof endereco !== 'object' || endereco === null) return {};

  const texto = (chave: string) => {
    const valor = endereco[chave];
    return typeof valor === 'string' && valor.trim() ? valor.trim() : undefined;
  };

  const resultado: EnderecoDoPonto = {};

  const rua = texto('road') ?? texto('pedestrian') ?? texto('footway');
  if (rua) resultado.rua = rua;

  const numero = texto('house_number')?.match(/\d+[A-Za-z]?/)?.[0];
  if (numero) resultado.numero = numero;

  const candidatos = ['suburb', 'city_district', 'quarter', 'neighbourhood']
    .map(texto)
    .filter((valor): valor is string => valor !== undefined);
  const daLista = candidatos
    .map((candidato) => bairros.find((bairro) => normalizar(bairro) === normalizar(candidato)))
    .find((bairro) => bairro !== undefined);
  if (daLista) resultado.bairro = daLista;
  else if (candidatos[0]) resultado.bairroForaDaLista = candidatos[0];

  return resultado;
}
