import { Coordenadas, NOMES_BAIRROS } from '@/constants/bairros';
import { EnderecoDoPonto, lerEnderecoNominatim } from '@/utils/endereco';

/**
 * Endereço de um ponto pelo Nominatim, o serviço de busca do OpenStreetMap.
 * Gratuito e sem chave, mas a política de uso pede: no máximo uma consulta por
 * segundo, identificação do app e nada de consultas em massa. O formulário só
 * consulta quando o alfinete para, depois de uma pausa (ver app/denuncia/index.tsx).
 *
 * https://operations.osmfoundation.org/policies/nominatim/
 */
const NOMINATIM = 'https://nominatim.openstreetmap.org/reverse';

/** Rejeita se a rede falhar ou o serviço recusar; quem chama mostra um aviso e segue sem preencher. */
export async function buscarEndereco(
  { latitude, longitude }: Coordenadas,
  sinal?: AbortSignal
): Promise<EnderecoDoPonto> {
  const parametros = new URLSearchParams({
    format: 'jsonv2',
    lat: String(latitude),
    lon: String(longitude),
    // 18: nível de prédio, para vir a rua e, quando houver, o número.
    zoom: '18',
    addressdetails: '1',
    'accept-language': 'pt-BR',
  });
  const resposta = await fetch(`${NOMINATIM}?${parametros}`, {
    signal: sinal,
    // No celular o User-Agent identifica o app; o navegador ignora este cabeçalho
    // e manda o próprio, junto com o Referer da página.
    headers: { 'User-Agent': 'RotaMap/1.2 (projeto academico)', Accept: 'application/json' },
  });
  if (!resposta.ok) throw new Error(`Nominatim respondeu ${resposta.status}`);
  return lerEnderecoNominatim(await resposta.json(), NOMES_BAIRROS);
}
