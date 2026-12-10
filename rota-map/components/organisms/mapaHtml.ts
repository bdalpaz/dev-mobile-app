import { CENTRO_CHAPECO, Coordenadas } from '@/constants/bairros';
import { STATUS, StatusDenuncia } from '@/constants/denuncias';
import { ALVO_TOQUE, Cores } from '@/constants/rotamap';

/**
 * A página do mapa, compartilhada pela WebView (Android e iOS) e pelo iframe
 * (navegador). As duas variantes só mudam o canal de mensagens; o mapa em si é
 * o mesmo HTML.
 *
 * Por que Leaflet + OpenStreetMap: não exige chave de API nem conta, e cabe numa
 * página só. O Leaflet vem de CDN com versão fixa e hash de integridade (SRI),
 * então o mapa precisa de internet — os tiles precisariam de qualquer forma.
 */

/** Versão fixa do Leaflet. Trocar a versão exige recalcular os dois hashes. */
export const LEAFLET = {
  css: 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.css',
  cssHash: 'sha256-p4NxAoJBhIIN+hmNHrzRCf9tD/miZyoHS5obTRR9BMY=',
  js: 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.js',
  jsHash: 'sha256-20nQCchB9co0qIjJZRGuk2/Z9VM+kNiyxNV1lvTlZBo=',
};

/** Zoom de abertura, antes de a página receber o enquadramento da cidade. */
export const ZOOM_CIDADE = 13;
/** Zoom máximo ao enquadrar um bairro: perto o bastante para ler o nome das ruas. */
export const ZOOM_BAIRRO = 15;

/** O que o mapa precisa saber de cada denúncia: só o que aparece no marcador e no popup. */
export type MarcadorMapa = {
  id: string;
  problema: string;
  endereco: string;
  status: StatusDenuncia;
  latitude: number;
  longitude: number;
};

/** Mensagens do React Native para a página. */
export type MensagemParaMapa =
  | { tipo: 'denuncias'; marcadores: MarcadorMapa[] }
  /** Ajusta a vista para caber todos os pontos [latitude, longitude], sem passar do zoom máximo. */
  | { tipo: 'enquadrar'; pontos: [number, number][]; zoomMaximo: number };

/** Mensagens da página para o React Native. */
export type MensagemDoMapa =
  | { tipo: 'pronto' }
  | { tipo: 'detalhes'; id: string }
  | { tipo: 'link'; url: string };

/**
 * Valida o que chega da página. Na web qualquer janela pode mandar `message`,
 * então nada é usado sem conferir o formato.
 */
export function lerMensagemDoMapa(dado: unknown): MensagemDoMapa | null {
  if (typeof dado !== 'string') return null;
  let mensagem: unknown;
  try {
    mensagem = JSON.parse(dado);
  } catch {
    return null;
  }
  if (typeof mensagem !== 'object' || mensagem === null) return null;
  const { tipo, id, url } = mensagem as Record<string, unknown>;
  if (tipo === 'pronto') return { tipo };
  if (tipo === 'detalhes' && typeof id === 'string') return { tipo, id };
  if (tipo === 'link' && typeof url === 'string' && /^https?:\/\//.test(url)) return { tipo, url };
  return null;
}

/**
 * Ícones do Feather (os mesmos do StatusBadge) em SVG, porque a página não
 * tem acesso às fontes de ícone do app.
 */
const ICONES_SVG: Record<(typeof STATUS)[StatusDenuncia]['icone'], string> = {
  clock: '<circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/>',
  tool: '<path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z"/>',
  check: '<polyline points="20 6 9 17 4 12"/>',
};

/**
 * Forma de cada situação. Junto com o ícone, garante que a situação não dependa
 * só da cor (WCAG 1.4.1): círculo para o que aguarda, losango — o formato das
 * placas de obra — para o que está em execução, e quadrado para o resolvido.
 */
const FORMAS: Record<StatusDenuncia, 'circulo' | 'losango' | 'quadrado'> = {
  analise: 'circulo',
  execucao: 'losango',
  resolvida: 'quadrado',
};

/** Mesmos tons do StatusBadge, para o marcador e o selo do popup baterem com o resto do app. */
const TONS = {
  claro: { fundo: Cores.cinzaClaro, tinta: Cores.preto },
  marca: { fundo: Cores.amarelo, tinta: Cores.preto },
  escuro: { fundo: Cores.preto, tinta: Cores.branco },
} as const;

function estiloDaSituacao(status: StatusDenuncia) {
  const { rotulo, icone, tom } = STATUS[status];
  return { rotulo, forma: FORMAS[status], icone: ICONES_SVG[icone], ...TONS[tom] };
}

/**
 * Serializa um valor para dentro de um `<script>`. Escapar `<` impede que um
 * texto com `</script>` feche a tag antes da hora.
 */
export function paraScript(valor: unknown) {
  return JSON.stringify(valor)
    .replace(/</g, '\\u003c')
    .replace(/\u2028/g, '\\u2028')
    .replace(/\u2029/g, '\\u2029');
}

type OpcoesHtml = {
  /** Onde o mapa abre antes de qualquer bairro ser escolhido. */
  centro?: Coordenadas;
  zoom?: number;
};

/**
 * Gera a página do mapa. Os marcadores não entram aqui de propósito: chegam
 * por mensagem depois do aviso de `pronto`, para que uma denúncia nova atualize
 * o mapa sem recarregar a página nem baixar o Leaflet e os tiles de novo.
 */
export function gerarHtmlMapa({ centro = CENTRO_CHAPECO, zoom = ZOOM_CIDADE }: OpcoesHtml = {}) {
  const configuracao = {
    centro: [centro.latitude, centro.longitude],
    zoom,
    situacoes: {
      analise: estiloDaSituacao('analise'),
      execucao: estiloDaSituacao('execucao'),
      resolvida: estiloDaSituacao('resolvida'),
    },
  };

  return `<!DOCTYPE html>
<html lang="pt-BR">
<head>
<meta charset="utf-8">
<!-- Sem user-scalable=no: a pinça já é tratada pelo Leaflet, e travar o zoom fere a WCAG 1.4.4. -->
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Mapa de denúncias de Chapecó</title>
<link rel="stylesheet" href="${LEAFLET.css}" integrity="${LEAFLET.cssHash}" crossorigin="">
<style>
  html, body, #mapa { height: 100%; margin: 0; }
  body {
    font-family: system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif;
    color: ${Cores.preto};
    background: ${Cores.cinzaClaro};
  }
  .leaflet-container { font: inherit; }
  .sr {
    position: absolute; width: 1px; height: 1px; overflow: hidden;
    clip: rect(0 0 0 0); white-space: nowrap;
  }
  #erro {
    position: absolute; inset: 0; margin: 0; padding: 24px;
    display: flex; align-items: center; justify-content: center;
    text-align: center; font-size: 15px; line-height: 1.4;
  }
  #erro[hidden] { display: none; }

  /* Marcador: área clicável de ${ALVO_TOQUE}px, desenho de 32px por dentro. */
  .marcador-mapa:focus-visible { outline: 3px solid ${Cores.preto}; outline-offset: 0; border-radius: 50%; }
  .marcador {
    position: relative; width: 100%; height: 100%;
    display: flex; align-items: center; justify-content: center;
  }
  .forma {
    position: absolute; top: 50%; left: 50%; transform: translate(-50%, -50%);
    width: 32px; height: 32px; box-sizing: border-box;
    border: 2px solid ${Cores.preto};
    /* Anel branco: separa o marcador das ruas e do verde dos tiles. */
    box-shadow: 0 0 0 2px ${Cores.branco};
  }
  .forma-circulo { border-radius: 50%; }
  .forma-quadrado { border-radius: 5px; }
  .forma-losango {
    width: 28px; height: 28px; border-radius: 4px;
    transform: translate(-50%, -50%) rotate(45deg);
  }
  .marcador svg, .selo svg, .legenda svg {
    position: relative; fill: none; stroke: currentColor;
    stroke-width: 2.5; stroke-linecap: round; stroke-linejoin: round;
  }
  .marcador svg { width: 17px; height: 17px; }

  /* Popup e controles com alvos de toque de ${ALVO_TOQUE}px (WCAG 2.5.8). */
  .leaflet-popup-content-wrapper { border: 1px solid ${Cores.preto}; border-radius: 14px; }
  .leaflet-popup-content { margin: 16px; font-size: 14px; line-height: 1.35; }
  .leaflet-container a.leaflet-popup-close-button {
    width: ${ALVO_TOQUE}px; height: ${ALVO_TOQUE}px; font: 26px/${ALVO_TOQUE}px sans-serif;
    color: ${Cores.preto};
  }
  .popup p { margin: 0 0 8px; }
  .popup-problema { font-weight: 700; font-size: 16px; padding-right: 32px; }
  .popup-endereco { color: ${Cores.placeholder}; }
  .selo {
    display: inline-flex; align-items: center; gap: 6px;
    border: 1px solid ${Cores.preto}; border-radius: 999px;
    padding: 4px 10px; font-size: 12px; font-weight: 700;
  }
  .selo svg { width: 13px; height: 13px; }
  .popup-botao {
    display: block; width: 100%; min-height: ${ALVO_TOQUE}px; margin-top: 4px;
    font: inherit; font-size: 15px; font-weight: 700; color: ${Cores.preto};
    background: ${Cores.amarelo}; border: 1px solid ${Cores.preto}; border-radius: ${ALVO_TOQUE / 2}px;
    cursor: pointer;
  }
  .popup-botao:active { background: ${Cores.cinzaClaro}; }
  .popup-botao:focus-visible { outline: 3px solid ${Cores.preto}; outline-offset: 2px; }
  .leaflet-touch .leaflet-bar a, .leaflet-bar a {
    width: ${ALVO_TOQUE - 4}px; height: ${ALVO_TOQUE - 4}px; line-height: ${ALVO_TOQUE - 4}px;
    font-size: 22px; color: ${Cores.preto};
  }
  .leaflet-control-attribution { font-size: 11px; }
  .leaflet-control-attribution a { color: ${Cores.preto}; text-decoration: underline; }

  .legenda {
    background: ${Cores.branco}; border: 1px solid ${Cores.preto}; border-radius: 10px;
    padding: 6px 8px; font-size: 12px; line-height: 1;
  }
  .legenda ul { list-style: none; margin: 0; padding: 0; display: grid; gap: 4px; }
  .legenda li { display: flex; align-items: center; gap: 6px; }
  .legenda .marcador { width: 22px; height: 22px; }
  .legenda .forma { width: 18px; height: 18px; box-shadow: none; border-width: 1.5px; }
  .legenda .forma-losango { width: 15px; height: 15px; }
  .legenda svg { width: 11px; height: 11px; }
</style>
</head>
<body>
<div id="mapa"></div>
<p id="erro" role="alert" hidden>Não foi possível carregar o mapa. Confira a conexão com a internet e abra a tela de novo.</p>
<script src="${LEAFLET.js}" integrity="${LEAFLET.jsHash}" crossorigin=""></script>
<script>
(function () {
  var CONFIG = ${paraScript(configuracao)};

  /* Na WebView existe window.ReactNativeWebView; no iframe da web, a janela pai. */
  function enviar(mensagem) {
    var texto = JSON.stringify(mensagem);
    if (window.ReactNativeWebView) {
      window.ReactNativeWebView.postMessage(texto);
    } else if (window.parent !== window) {
      window.parent.postMessage(texto, '*');
    }
  }

  /*
   * Links (a atribuição do OSM) abrem fora do mapa. Sem isso, tocar neles
   * trocaria a página da WebView pelo site e o mapa sumiria.
   */
  document.addEventListener('click', function (evento) {
    var link = evento.target.closest && evento.target.closest('a[href]');
    var destino = link && link.getAttribute('href');
    if (!destino || !/^https?:\\/\\//.test(destino)) return;
    evento.preventDefault();
    enviar({ tipo: 'link', url: destino });
  }, true);

  if (!window.L) {
    document.getElementById('erro').hidden = false;
    return;
  }

  var reduzirMovimento = window.matchMedia &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  var mapa = L.map('mapa', { zoomControl: false }).setView(CONFIG.centro, CONFIG.zoom);
  L.control.zoom({ zoomInTitle: 'Aproximar', zoomOutTitle: 'Afastar' }).addTo(mapa);
  mapa.attributionControl.setPrefix('<a href="https://leafletjs.com">Leaflet</a>');

  /* A atribuição do OpenStreetMap é exigida pela licença ODbL dos dados. */
  L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
    maxZoom: 19,
    attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">colaboradores do OpenStreetMap</a>'
  }).addTo(mapa);

  function elemento(tag, classe, texto) {
    var el = document.createElement(tag);
    if (classe) el.className = classe;
    if (texto) el.textContent = texto;
    return el;
  }

  function icone(situacao) {
    var svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('viewBox', '0 0 24 24');
    svg.setAttribute('aria-hidden', 'true');
    svg.innerHTML = situacao.icone;
    return svg;
  }

  function desenho(situacao) {
    var caixa = elemento('span', 'marcador');
    var forma = elemento('span', 'forma forma-' + situacao.forma);
    forma.style.background = situacao.fundo;
    caixa.style.color = situacao.tinta;
    caixa.appendChild(forma);
    caixa.appendChild(icone(situacao));
    return caixa;
  }

  /* Legenda visível: quem não conhece as formas descobre o que cada uma quer dizer. */
  var Legenda = L.Control.extend({
    onAdd: function () {
      var caixa = elemento('div', 'legenda');
      var lista = elemento('ul');
      lista.setAttribute('aria-label', 'Legenda do mapa');
      ['analise', 'execucao', 'resolvida'].forEach(function (chave) {
        var situacao = CONFIG.situacoes[chave];
        var item = elemento('li');
        item.appendChild(desenho(situacao));
        item.appendChild(elemento('span', '', situacao.rotulo));
        lista.appendChild(item);
      });
      caixa.appendChild(lista);
      L.DomEvent.disableClickPropagation(caixa);
      return caixa;
    }
  });
  new Legenda({ position: 'bottomleft' }).addTo(mapa);

  /* Texto do usuário entra só por textContent: nada do que se digita vira HTML. */
  function conteudoDoPopup(marcador, situacao) {
    var caixa = elemento('div', 'popup');
    caixa.appendChild(elemento('p', 'popup-problema', marcador.problema));
    caixa.appendChild(elemento('p', 'popup-endereco', marcador.endereco));
    var linha = elemento('p');
    var selo = elemento('span', 'selo');
    selo.style.background = situacao.fundo;
    selo.style.color = situacao.tinta;
    selo.appendChild(icone(situacao));
    selo.appendChild(elemento('span', '', situacao.rotulo));
    linha.appendChild(selo);
    caixa.appendChild(linha);
    var botao = elemento('button', 'popup-botao', 'Ver detalhes');
    botao.type = 'button';
    botao.setAttribute('aria-label', 'Ver detalhes: ' + marcador.problema);
    botao.addEventListener('click', function () {
      enviar({ tipo: 'detalhes', id: marcador.id });
    });
    caixa.appendChild(botao);
    return caixa;
  }

  var camada = L.layerGroup().addTo(mapa);

  function desenharMarcadores(marcadores) {
    camada.clearLayers();
    marcadores.forEach(function (marcador) {
      var situacao = CONFIG.situacoes[marcador.status];
      if (!situacao) return;
      var nome = marcador.problema + ', ' + situacao.rotulo + ', ' + marcador.endereco;
      var caixa = desenho(situacao);
      caixa.appendChild(elemento('span', 'sr', nome));
      L.marker([marcador.latitude, marcador.longitude], {
        title: nome,
        icon: L.divIcon({
          html: caixa,
          className: 'marcador-mapa',
          iconSize: [${ALVO_TOQUE}, ${ALVO_TOQUE}],
          iconAnchor: [${ALVO_TOQUE / 2}, ${ALVO_TOQUE / 2}],
          popupAnchor: [0, -${ALVO_TOQUE / 2 - 6}]
        })
      })
        .bindPopup(conteudoDoPopup(marcador, situacao), { minWidth: 220, maxWidth: 260 })
        .addTo(camada);
    });
  }

  /* O Leaflet só traz o rótulo do X do popup em inglês. */
  mapa.on('popupopen', function (evento) {
    var fechar = evento.popup.getElement().querySelector('.leaflet-popup-close-button');
    if (fechar) fechar.setAttribute('aria-label', 'Fechar');
  });

  function receber(dado) {
    var mensagem = typeof dado === 'string' ? JSON.parse(dado) : dado;
    if (!mensagem) return;
    if (mensagem.tipo === 'denuncias') {
      desenharMarcadores(mensagem.marcadores || []);
    } else if (mensagem.tipo === 'enquadrar' && mensagem.pontos && mensagem.pontos.length) {
      mapa.closePopup();
      /* Margem que cabe o marcador inteiro (metade dele) e um respiro. */
      mapa.fitBounds(L.latLngBounds(mensagem.pontos), {
        padding: [${ALVO_TOQUE}, ${ALVO_TOQUE}],
        maxZoom: mensagem.zoomMaximo,
        animate: !reduzirMovimento
      });
    }
  }

  /* WebView: o app chama window.rotaMap.receber por injectJavaScript. */
  window.rotaMap = { receber: receber };
  /* Web: o app manda postMessage para o iframe; só a janela pai é ouvida. */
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
