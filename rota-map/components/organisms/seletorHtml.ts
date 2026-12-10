import { LEAFLET, paraScript } from './mapaHtml';
import { CENTRO_CHAPECO, Coordenadas } from '@/constants/bairros';
import { ALVO_TOQUE, Cores } from '@/constants/rotamap';

/**
 * Página do seletor de local da nova denúncia, no estilo "confirme no mapa":
 * o alfinete fica parado no meio e a pessoa arrasta o mapa por baixo dele até
 * a ponta cair sobre o problema. Mesmo Leaflet e mesmos tiles do mapa
 * principal (ver mapaHtml.ts).
 */

/** Zoom de rua: perto o bastante para ver calçadas e esquinas. */
export const ZOOM_RUA = 18;

/** Mensagens do React Native para a página. */
export type MensagemParaSeletor = { tipo: 'centralizar'; latitude: number; longitude: number; zoom: number };

/** Mensagens da página para o React Native. */
export type MensagemDoSeletor =
  | { tipo: 'pronto' }
  /** Ponto sob o alfinete. `manual`: foi a pessoa que mexeu, não o app. */
  | { tipo: 'centro'; latitude: number; longitude: number; manual: boolean }
  | { tipo: 'link'; url: string };

/** Valida o que chega da página, como `lerMensagemDoMapa`. */
export function lerMensagemDoSeletor(dado: unknown): MensagemDoSeletor | null {
  if (typeof dado !== 'string') return null;
  let mensagem: unknown;
  try {
    mensagem = JSON.parse(dado);
  } catch {
    return null;
  }
  if (typeof mensagem !== 'object' || mensagem === null) return null;
  const { tipo, latitude, longitude, manual, url } = mensagem as Record<string, unknown>;
  if (tipo === 'pronto') return { tipo };
  if (
    tipo === 'centro' &&
    typeof latitude === 'number' &&
    typeof longitude === 'number' &&
    Number.isFinite(latitude) &&
    Number.isFinite(longitude)
  ) {
    return { tipo, latitude, longitude, manual: manual === true };
  }
  if (tipo === 'link' && typeof url === 'string' && /^https?:\/\//.test(url)) return { tipo, url };
  return null;
}

export function gerarHtmlSeletor(centro: Coordenadas = CENTRO_CHAPECO) {
  const configuracao = { centro: [centro.latitude, centro.longitude], zoom: 14 };

  return `<!DOCTYPE html>
<html lang="pt-BR">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Escolha o ponto exato do problema</title>
<link rel="stylesheet" href="${LEAFLET.css}" integrity="${LEAFLET.cssHash}" crossorigin="">
<style>
  html, body, #mapa { height: 100%; margin: 0; }
  body {
    font-family: system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif;
    color: ${Cores.preto};
    background: ${Cores.cinzaClaro};
  }
  .leaflet-container { font: inherit; }
  #erro {
    position: absolute; inset: 0; margin: 0; padding: 24px;
    display: flex; align-items: center; justify-content: center;
    text-align: center; font-size: 15px; line-height: 1.4;
  }
  #erro[hidden] { display: none; }

  /*
   * O alfinete não é um marcador do Leaflet: é um desenho fixo sobre o mapa,
   * com a ponta exatamente no centro. pointer-events: none deixa o arraste
   * passar para o mapa.
   */
  #alfinete {
    position: absolute; left: 50%; top: 50%; z-index: 500;
    width: 40px; height: 52px; margin-left: -20px; margin-top: -52px;
    pointer-events: none; transition: transform 120ms ease-out;
  }
  #alfinete.levantado { transform: translateY(-8px); }
  #sombra {
    position: absolute; left: 50%; top: 50%; z-index: 499;
    width: 12px; height: 6px; margin-left: -6px; margin-top: -3px;
    border-radius: 50%; background: rgba(0,0,0,0.35); pointer-events: none;
  }
  @media (prefers-reduced-motion: reduce) {
    #alfinete { transition: none; }
    #alfinete.levantado { transform: none; }
  }

  .leaflet-touch .leaflet-bar a, .leaflet-bar a {
    width: ${ALVO_TOQUE - 4}px; height: ${ALVO_TOQUE - 4}px; line-height: ${ALVO_TOQUE - 4}px;
    font-size: 22px; color: ${Cores.preto};
  }
  .leaflet-control-attribution { font-size: 11px; }
  .leaflet-control-attribution a { color: ${Cores.preto}; text-decoration: underline; }
</style>
</head>
<body>
<div id="mapa"></div>
<div id="sombra" aria-hidden="true"></div>
<svg id="alfinete" viewBox="0 0 40 52" aria-hidden="true">
  <path d="M20 50 C20 50 4 30 4 18 A16 16 0 0 1 36 18 C36 30 20 50 20 50 Z"
        fill="${Cores.amarelo}" stroke="${Cores.preto}" stroke-width="3" stroke-linejoin="round"/>
  <circle cx="20" cy="18" r="6" fill="${Cores.preto}"/>
</svg>
<p id="erro" role="alert" hidden>Não foi possível carregar o mapa. Confira a conexão com a internet.</p>
<script src="${LEAFLET.js}" integrity="${LEAFLET.jsHash}" crossorigin=""></script>
<script>
(function () {
  var CONFIG = ${paraScript(configuracao)};

  function enviar(mensagem) {
    var texto = JSON.stringify(mensagem);
    if (window.ReactNativeWebView) {
      window.ReactNativeWebView.postMessage(texto);
    } else if (window.parent !== window) {
      window.parent.postMessage(texto, '*');
    }
  }

  document.addEventListener('click', function (evento) {
    var link = evento.target.closest && evento.target.closest('a[href]');
    var destino = link && link.getAttribute('href');
    if (!destino || !/^https?:\\/\\//.test(destino)) return;
    evento.preventDefault();
    enviar({ tipo: 'link', url: destino });
  }, true);

  if (!window.L) {
    document.getElementById('erro').hidden = false;
    document.getElementById('alfinete').style.display = 'none';
    document.getElementById('sombra').style.display = 'none';
    return;
  }

  var reduzirMovimento = window.matchMedia &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  var mapa = L.map('mapa', { zoomControl: false }).setView(CONFIG.centro, CONFIG.zoom);
  L.control.zoom({ position: 'topright', zoomInTitle: 'Aproximar', zoomOutTitle: 'Afastar' }).addTo(mapa);
  mapa.attributionControl.setPrefix('<a href="https://leafletjs.com">Leaflet</a>');
  L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
    maxZoom: 19,
    attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">colaboradores do OpenStreetMap</a>'
  }).addTo(mapa);

  /* O alfinete "levanta" enquanto o mapa se move e "pousa" no ponto escolhido. */
  var alfinete = document.getElementById('alfinete');
  mapa.on('movestart', function () { alfinete.classList.add('levantado'); });

  /*
   * Movimento pedido pelo app (bairro, GPS) não conta como ajuste da pessoa.
   * O setView sempre termina num moveend, até quando o ponto não muda.
   */
  var porCodigo = false;
  mapa.on('moveend', function () {
    alfinete.classList.remove('levantado');
    var centro = mapa.getCenter();
    enviar({ tipo: 'centro', latitude: centro.lat, longitude: centro.lng, manual: !porCodigo });
    porCodigo = false;
  });

  function receber(dado) {
    var mensagem = typeof dado === 'string' ? JSON.parse(dado) : dado;
    if (!mensagem || mensagem.tipo !== 'centralizar') return;
    porCodigo = true;
    mapa.setView([mensagem.latitude, mensagem.longitude], mensagem.zoom, { animate: !reduzirMovimento });
  }

  window.rotaMap = { receber: receber };
  window.addEventListener('message', function (evento) {
    if (window.parent === window || evento.source !== window.parent) return;
    try { receber(evento.data); } catch (erro) { /* mensagem malformada: ignora */ }
  });

  enviar({ tipo: 'pronto' });
})();
</script>
</body>
</html>`;
}
