/*
 * Mapa do trecho pelo SNV do DNIT: eixo da BR-230/PA, km inicial e final de cada ponto crítico,
 * ida a um km qualquer, arquivo KML e, onde o navegador libera a localização, o veículo ao vivo
 * e a rota até um ponto dentro do próprio app (com voz), seguindo a rodovia mesmo sem internet.
 * Usado pelo site local (index.html) e embutido na página online (build.js troca o marcador).
 * Precisa do Leaflet (window.L) e dos dados do SNV (window.SNV_BR230, arquivo snv-br230.js).
 *
 *   var m = MapaSNV({ host, snv, getContract, pointInfo, saveText, tiles, gps, notify, nomes });
 *   m.show(); m.render(); m.openFull(); m.closeFull(); m.isFull(); m.exportKml();
 * nomes: funções de nome do contrato do app.js; sem elas (página online), vale a cópia curta daqui.
 * fotos (v170, só no app): { pode, padrao, listar, mini, pedir, nomeCt, rotCt, trocaCt, abrirGaleria, verFoto }: as fotos da equipe no mapa.
 */
(function () {
  'use strict';

  var LEAFLET_CSS = ".leaflet-pane, .leaflet-tile, .leaflet-marker-icon, .leaflet-marker-shadow, .leaflet-tile-container, .leaflet-pane > svg, .leaflet-pane > canvas, .leaflet-zoom-box, .leaflet-image-layer, .leaflet-layer{position: absolute;left: 0;top: 0;} .leaflet-container{overflow: hidden;} .leaflet-tile, .leaflet-marker-icon, .leaflet-marker-shadow{-webkit-user-select: none;-moz-user-select: none;user-select: none;-webkit-user-drag: none;} .leaflet-tile::selection{background: transparent;} .leaflet-safari .leaflet-tile{image-rendering: -webkit-optimize-contrast;} .leaflet-safari .leaflet-tile-container{width: 1600px;height: 1600px;-webkit-transform-origin: 0 0;} .leaflet-marker-icon, .leaflet-marker-shadow{display: block;} .leaflet-container .leaflet-overlay-pane svg{max-width: none !important;max-height: none !important;} .leaflet-container .leaflet-marker-pane img, .leaflet-container .leaflet-shadow-pane img, .leaflet-container .leaflet-tile-pane img, .leaflet-container img.leaflet-image-layer, .leaflet-container .leaflet-tile{max-width: none !important;max-height: none !important;width: auto;padding: 0;} .leaflet-container img.leaflet-tile{mix-blend-mode: plus-lighter;} .leaflet-container.leaflet-touch-zoom{-ms-touch-action: pan-x pan-y;touch-action: pan-x pan-y;} .leaflet-container.leaflet-touch-drag{-ms-touch-action: pinch-zoom;touch-action: none;touch-action: pinch-zoom;} .leaflet-container.leaflet-touch-drag.leaflet-touch-zoom{-ms-touch-action: none;touch-action: none;} .leaflet-container{-webkit-tap-highlight-color: transparent;} .leaflet-container a{-webkit-tap-highlight-color: rgba(51, 181, 229, 0.4);} .leaflet-tile{filter: inherit;visibility: hidden;} .leaflet-tile-loaded{visibility: inherit;} .leaflet-zoom-box{width: 0;height: 0;-moz-box-sizing: border-box;box-sizing: border-box;z-index: 800;} .leaflet-overlay-pane svg{-moz-user-select: none;} .leaflet-pane{z-index: 400;} .leaflet-tile-pane{z-index: 200;} .leaflet-overlay-pane{z-index: 400;} .leaflet-shadow-pane{z-index: 500;} .leaflet-marker-pane{z-index: 600;} .leaflet-tooltip-pane{z-index: 650;} .leaflet-popup-pane{z-index: 700;} .leaflet-map-pane canvas{z-index: 100;} .leaflet-map-pane svg{z-index: 200;} .leaflet-vml-shape{width: 1px;height: 1px;} .lvml{display: inline-block;position: absolute;} .leaflet-control{position: relative;z-index: 800;pointer-events: visiblePainted;pointer-events: auto;} .leaflet-top, .leaflet-bottom{position: absolute;z-index: 1000;pointer-events: none;} .leaflet-top{top: 0;} .leaflet-right{right: 0;} .leaflet-bottom{bottom: 0;} .leaflet-left{left: 0;} .leaflet-control{float: left;clear: both;} .leaflet-right .leaflet-control{float: right;} .leaflet-top .leaflet-control{margin-top: 10px;} .leaflet-bottom .leaflet-control{margin-bottom: 10px;} .leaflet-left .leaflet-control{margin-left: 10px;} .leaflet-right .leaflet-control{margin-right: 10px;} .leaflet-fade-anim .leaflet-popup{opacity: 0;-webkit-transition: opacity 0.2s linear;-moz-transition: opacity 0.2s linear;transition: opacity 0.2s linear;} .leaflet-fade-anim .leaflet-map-pane .leaflet-popup{opacity: 1;} .leaflet-zoom-animated{-webkit-transform-origin: 0 0;-ms-transform-origin: 0 0;transform-origin: 0 0;} svg.leaflet-zoom-animated{will-change: transform;} .leaflet-zoom-anim .leaflet-zoom-animated{-webkit-transition: -webkit-transform 0.25s cubic-bezier(0,0,0.25,1);-moz-transition: -moz-transform 0.25s cubic-bezier(0,0,0.25,1);transition: transform 0.25s cubic-bezier(0,0,0.25,1);} .leaflet-zoom-anim .leaflet-tile, .leaflet-pan-anim .leaflet-tile{-webkit-transition: none;-moz-transition: none;transition: none;} .leaflet-zoom-anim .leaflet-zoom-hide{visibility: hidden;} .leaflet-interactive{cursor: pointer;} .leaflet-grab{cursor: -webkit-grab;cursor: -moz-grab;cursor: grab;} .leaflet-crosshair, .leaflet-crosshair .leaflet-interactive{cursor: crosshair;} .leaflet-popup-pane, .leaflet-control{cursor: auto;} .leaflet-dragging .leaflet-grab, .leaflet-dragging .leaflet-grab .leaflet-interactive, .leaflet-dragging .leaflet-marker-draggable{cursor: move;cursor: -webkit-grabbing;cursor: -moz-grabbing;cursor: grabbing;} .leaflet-marker-icon, .leaflet-marker-shadow, .leaflet-image-layer, .leaflet-pane > svg path, .leaflet-tile-container{pointer-events: none;} .leaflet-marker-icon.leaflet-interactive, .leaflet-image-layer.leaflet-interactive, .leaflet-pane > svg path.leaflet-interactive, svg.leaflet-image-layer.leaflet-interactive path{pointer-events: visiblePainted;pointer-events: auto;} .leaflet-container{background: #ddd;outline-offset: 1px;} .leaflet-container a{color: #0078A8;} .leaflet-zoom-box{border: 2px dotted #38f;background: rgba(255,255,255,0.5);} .leaflet-container{font-family: \"Helvetica Neue\", Arial, Helvetica, sans-serif;font-size: 12px;font-size: 0.75rem;line-height: 1.5;} .leaflet-bar{box-shadow: 0 1px 5px rgba(0,0,0,0.65);border-radius: 4px;} .leaflet-bar a{background-color: #fff;border-bottom: 1px solid #ccc;width: 26px;height: 26px;line-height: 26px;display: block;text-align: center;text-decoration: none;color: black;} .leaflet-bar a, .leaflet-control-layers-toggle{background-position: 50% 50%;background-repeat: no-repeat;display: block;} .leaflet-bar a:hover, .leaflet-bar a:focus{background-color: #f4f4f4;} .leaflet-bar a:first-child{border-top-left-radius: 4px;border-top-right-radius: 4px;} .leaflet-bar a:last-child{border-bottom-left-radius: 4px;border-bottom-right-radius: 4px;border-bottom: none;} .leaflet-bar a.leaflet-disabled{cursor: default;background-color: #f4f4f4;color: #bbb;} .leaflet-touch .leaflet-bar a{width: 30px;height: 30px;line-height: 30px;} .leaflet-touch .leaflet-bar a:first-child{border-top-left-radius: 2px;border-top-right-radius: 2px;} .leaflet-touch .leaflet-bar a:last-child{border-bottom-left-radius: 2px;border-bottom-right-radius: 2px;} .leaflet-control-zoom-in, .leaflet-control-zoom-out{font: bold 18px 'Lucida Console', Monaco, monospace;text-indent: 1px;} .leaflet-touch .leaflet-control-zoom-in, .leaflet-touch .leaflet-control-zoom-out{font-size: 22px;} .leaflet-control-layers{box-shadow: 0 1px 5px rgba(0,0,0,0.4);background: #fff;border-radius: 5px;} .leaflet-control-layers-toggle{width: 36px;height: 36px;} .leaflet-retina .leaflet-control-layers-toggle{background-size: 26px 26px;} .leaflet-touch .leaflet-control-layers-toggle{width: 44px;height: 44px;} .leaflet-control-layers .leaflet-control-layers-list, .leaflet-control-layers-expanded .leaflet-control-layers-toggle{display: none;} .leaflet-control-layers-expanded .leaflet-control-layers-list{display: block;position: relative;} .leaflet-control-layers-expanded{padding: 6px 10px 6px 6px;color: #333;background: #fff;} .leaflet-control-layers-scrollbar{overflow-y: scroll;overflow-x: hidden;padding-right: 5px;} .leaflet-control-layers-selector{margin-top: 2px;position: relative;top: 1px;} .leaflet-control-layers label{display: block;font-size: 13px;font-size: 1.08333em;} .leaflet-control-layers-separator{height: 0;border-top: 1px solid #ddd;margin: 5px -10px 5px -6px;} .leaflet-default-icon-path{} .leaflet-container .leaflet-control-attribution{background: #fff;background: rgba(255, 255, 255, 0.8);margin: 0;} .leaflet-control-attribution, .leaflet-control-scale-line{padding: 0 5px;color: #333;line-height: 1.4;} .leaflet-control-attribution a{text-decoration: none;} .leaflet-control-attribution a:hover, .leaflet-control-attribution a:focus{text-decoration: underline;} .leaflet-attribution-flag{display: inline !important;vertical-align: baseline !important;width: 1em;height: 0.6669em;} .leaflet-left .leaflet-control-scale{margin-left: 5px;} .leaflet-bottom .leaflet-control-scale{margin-bottom: 5px;} .leaflet-control-scale-line{border: 2px solid #777;border-top: none;line-height: 1.1;padding: 2px 5px 1px;white-space: nowrap;-moz-box-sizing: border-box;box-sizing: border-box;background: rgba(255, 255, 255, 0.8);text-shadow: 1px 1px #fff;} .leaflet-control-scale-line:not(:first-child){border-top: 2px solid #777;border-bottom: none;margin-top: -2px;} .leaflet-control-scale-line:not(:first-child):not(:last-child){border-bottom: 2px solid #777;} .leaflet-touch .leaflet-control-attribution, .leaflet-touch .leaflet-control-layers, .leaflet-touch .leaflet-bar{box-shadow: none;} .leaflet-touch .leaflet-control-layers, .leaflet-touch .leaflet-bar{border: 2px solid rgba(0,0,0,0.2);background-clip: padding-box;} .leaflet-popup{position: absolute;text-align: center;margin-bottom: 20px;} .leaflet-popup-content-wrapper{padding: 1px;text-align: left;border-radius: 12px;} .leaflet-popup-content{margin: 13px 24px 13px 20px;line-height: 1.3;font-size: 13px;font-size: 1.08333em;min-height: 1px;} .leaflet-popup-content p{margin: 17px 0;margin: 1.3em 0;} .leaflet-popup-tip-container{width: 40px;height: 20px;position: absolute;left: 50%;margin-top: -1px;margin-left: -20px;overflow: hidden;pointer-events: none;} .leaflet-popup-tip{width: 17px;height: 17px;padding: 1px;margin: -10px auto 0;pointer-events: auto;-webkit-transform: rotate(45deg);-moz-transform: rotate(45deg);-ms-transform: rotate(45deg);transform: rotate(45deg);} .leaflet-popup-content-wrapper, .leaflet-popup-tip{background: white;color: #333;box-shadow: 0 3px 14px rgba(0,0,0,0.4);} .leaflet-container a.leaflet-popup-close-button{position: absolute;top: 0;right: 0;border: none;text-align: center;width: 24px;height: 24px;font: 16px/24px Tahoma, Verdana, sans-serif;color: #757575;text-decoration: none;background: transparent;} .leaflet-container a.leaflet-popup-close-button:hover, .leaflet-container a.leaflet-popup-close-button:focus{color: #585858;} .leaflet-popup-scrolled{overflow: auto;} .leaflet-oldie .leaflet-popup-content-wrapper{-ms-zoom: 1;} .leaflet-oldie .leaflet-popup-tip{width: 24px;margin: 0 auto;-ms-filter: \"progid:DXImageTransform.Microsoft.Matrix(M11=0.70710678, M12=0.70710678, M21=-0.70710678, M22=0.70710678)\";filter: progid:DXImageTransform.Microsoft.Matrix(M11=0.70710678, M12=0.70710678, M21=-0.70710678, M22=0.70710678);} .leaflet-oldie .leaflet-control-zoom, .leaflet-oldie .leaflet-control-layers, .leaflet-oldie .leaflet-popup-content-wrapper, .leaflet-oldie .leaflet-popup-tip{border: 1px solid #999;} .leaflet-div-icon{background: #fff;border: 1px solid #666;} .leaflet-tooltip{position: absolute;padding: 6px;background-color: #fff;border: 1px solid #fff;border-radius: 3px;color: #222;white-space: nowrap;-webkit-user-select: none;-moz-user-select: none;-ms-user-select: none;user-select: none;pointer-events: none;box-shadow: 0 1px 3px rgba(0,0,0,0.4);} .leaflet-tooltip.leaflet-interactive{cursor: pointer;pointer-events: auto;} .leaflet-tooltip-top:before, .leaflet-tooltip-bottom:before, .leaflet-tooltip-left:before, .leaflet-tooltip-right:before{position: absolute;pointer-events: none;border: 6px solid transparent;background: transparent;content: \"\";} .leaflet-tooltip-bottom{margin-top: 6px;} .leaflet-tooltip-top{margin-top: -6px;} .leaflet-tooltip-bottom:before, .leaflet-tooltip-top:before{left: 50%;margin-left: -6px;} .leaflet-tooltip-top:before{bottom: 0;margin-bottom: -12px;border-top-color: #fff;} .leaflet-tooltip-bottom:before{top: 0;margin-top: -12px;margin-left: -6px;border-bottom-color: #fff;} .leaflet-tooltip-left{margin-left: -6px;} .leaflet-tooltip-right{margin-left: 6px;} .leaflet-tooltip-left:before, .leaflet-tooltip-right:before{top: 50%;margin-top: -6px;} .leaflet-tooltip-left:before{right: 0;margin-right: -12px;border-left-color: #fff;} .leaflet-tooltip-right:before{left: 0;margin-left: -12px;border-right-color: #fff;} @media print{.leaflet-control{-webkit-print-color-adjust: exact;print-color-adjust: exact;}}";
  var R = 6371008.8;
  var BASE_KEY = 'diagrama-linear.mapa-fundo';
  var BASES = {
    mapa: { name: 'Mapa', url: 'https://tile.openstreetmap.org/{z}/{x}/{y}.png', opt: { maxZoom: 19, maxNativeZoom: 19, attribution: '© colaboradores do OpenStreetMap' } },
    satelite: { name: 'Satélite', url: 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}', opt: { maxZoom: 19, maxNativeZoom: 17, attribution: 'Imagens © Esri, Maxar, Earthstar Geographics' } },
    offline: { name: 'Offline' }
  };

  // ------------------------------------------------------------------ mapa offline (OpenStreetMap embutido)
  // Linhas em "encoded polyline" (precisão 1e-5), geradas por online/osm_build.py.
  function decodePl(s) {
    var pts = [], i = 0, lat = 0, lon = 0, b, sh, r;
    while (i < s.length) {
      sh = 0; r = 0;
      do { b = s.charCodeAt(i++) - 63; r |= (b & 31) << sh; sh += 5; } while (b >= 32);
      lat += (r & 1) ? ~(r >> 1) : (r >> 1);
      sh = 0; r = 0;
      do { b = s.charCodeAt(i++) - 63; r |= (b & 31) << sh; sh += 5; } while (b >= 32);
      lon += (r & 1) ? ~(r >> 1) : (r >> 1);
      pts.push([lat / 1e5, lon / 1e5]);
    }
    return pts;
  }
  var OFF_STYLE = {
    agua: { color: '#7FB3D5', weight: 1, fillColor: '#AAD3DF', fillOpacity: 1 },
    rio: { color: '#4F8FCB', weight: 2.6 },
    corrego: { color: '#6FA6DA', weight: 1.4 },
    tronco: { color: '#D98A1F', weight: 4.5 },
    principal: { color: '#E0A93A', weight: 3.2 },
    vicinal: { color: '#8F8169', weight: 1.8 },
    rua: { color: '#A39B8B', weight: 1.2 },
    trilha: { color: '#9E937C', weight: 1.2, dashArray: '4 3' }
  };
  // zoom mínimo de cada camada e a ordem de desenho (de baixo para cima)
  var OFF_ORDER = ['agua', 'corrego', 'rio', 'trilha', 'rua', 'vicinal', 'principal', 'tronco', 'nigarape', 'nrio', 'vila', 'cidade'];
  var OFF_MINZ = { agua: 9, corrego: 10, rio: 7, trilha: 12, rua: 12, vicinal: 9, principal: 8, tronco: 6, nigarape: 12, nrio: 11, vila: 10, cidade: 7 };

  // ------------------------------------------------------------------ km SNV <-> coordenada
  // Cada vértice traz [lon, lat, km]. Dentro de um segmento do SNV o km cresce na proporção do comprimento.
  function Ref(snv) {
    var L = snv.linha, kmMin = L[0][2], kmMax = L[L.length - 1][2];
    function idxAt(km) {
      if (km <= kmMin) return 0;
      if (km >= kmMax) return L.length - 2;
      var lo = 0, hi = L.length - 1;
      while (hi - lo > 1) { var mid = (lo + hi) >> 1; if (L[mid][2] <= km) lo = mid; else hi = mid; }
      return lo;
    }
    function at(km) {
      km = Math.max(kmMin, Math.min(kmMax, km));
      var i = idxAt(km), a = L[i], b = L[i + 1], t = b[2] === a[2] ? 0 : (km - a[2]) / (b[2] - a[2]);
      return [a[1] + t * (b[1] - a[1]), a[0] + t * (b[0] - a[0])];
    }
    function slice(k1, k2) {
      if (k1 > k2) { var t = k1; k1 = k2; k2 = t; }
      k1 = Math.max(kmMin, k1); k2 = Math.min(kmMax, k2);
      var out = [at(k1)];
      for (var i = idxAt(k1) + 1; i < L.length && L[i][2] < k2; i++) out.push([L[i][1], L[i][0]]);
      out.push(at(k2));
      return out;
    }
    // ponto mais próximo do eixo: km, distância lateral (m) e lado (LE/LD no sentido crescente do km)
    function locate(lat, lon) {
      var k = Math.cos(lat * Math.PI / 180), f = Math.PI / 180 * R, best = null;
      for (var i = 0; i < L.length - 1; i++) {
        var ax = (L[i][0] - lon) * f * k, ay = (L[i][1] - lat) * f, bx = (L[i + 1][0] - lon) * f * k, by = (L[i + 1][1] - lat) * f;
        var dx = bx - ax, dy = by - ay, len2 = dx * dx + dy * dy, t = len2 ? -(ax * dx + ay * dy) / len2 : 0;
        t = t < 0 ? 0 : t > 1 ? 1 : t;
        var x = ax + t * dx, y = ay + t * dy, d = Math.sqrt(x * x + y * y);
        if (!best || d < best.dist) best = { dist: d, km: L[i][2] + t * (L[i + 1][2] - L[i][2]), side: (dx * -ay - dy * -ax) > 0 ? 'LE' : 'LD' };
      }
      return best;
    }
    return { at: at, slice: slice, locate: locate, kmMin: kmMin, kmMax: kmMax };
  }

  // ------------------------------------------------------------------ formatação
  function nf(n, d) { return Number(n).toLocaleString('pt-BR', { minimumFractionDigits: d, maximumFractionDigits: d }); }
  function km2(n) { return nf(n, 2); }
  function esc(s) { return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
  // coordenada no padrão do carimbo do DNIT: -03,85958/-54,05959
  function coordDnit(ll) {
    function f(v) { var s = Math.abs(v).toFixed(5).replace('.', ','); if (s.indexOf(',') < 2) s = '0' + s; return (v < 0 ? '-' : '') + s; }
    return f(ll[0]) + '/' + f(ll[1]);
  }
  function stamp(rodovia, loc) {
    var s = rodovia.replace('BR-', 'BR ') + ' - ' + km2(loc.km);
    if (loc.dist >= 10) s += ' - ' + loc.side + ' - DL: ' + Math.round(loc.dist) + ' m';
    return s;
  }
  function parseKm(v) {
    var t = String(v || '').trim().replace(/\s/g, '').replace(/^km/i, '');
    if (!t) return null;
    if (t.indexOf(',') >= 0) t = t.replace(/\./g, '').replace(',', '.');
    var n = Number(t);
    return isFinite(n) ? n : null;
  }
  function routeUrl(ll) { return 'https://www.google.com/maps/dir/?api=1&travelmode=driving&destination=' + ll[0].toFixed(6) + ',' + ll[1].toFixed(6); }
  function placeUrl(ll) { return 'https://www.google.com/maps/search/?api=1&query=' + ll[0].toFixed(6) + ',' + ll[1].toFixed(6); }
  function reduced() { try { return window.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { return false; } }
  function lsGet(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function lsSet(k, v) { try { localStorage.setItem(k, v); } catch (e) { /* sem armazenamento */ } }

  // ------------------------------------------------------------------ estilo
  var CSS = [
    '.mp{--mp-bg:var(--panel-2,var(--ground,#F1F3F1));--mp-panel:var(--panel,#FFFFFF);--mp-ink:var(--ink,#17201C);--mp-ink-2:var(--ink-2,#3B4540);--mp-ink-3:var(--ink-3,#5C6661);--mp-line:var(--line,#D5DAD6);--mp-accent:var(--accent,#1D4F91);--mp-accent-ink:var(--accent-ink,#FFFFFF);--mp-road:var(--ink,#17201C);--mp-road-case:var(--panel,#FFFFFF);--mp-ctx:var(--ink-3,#5C6661);',
    '  position:relative;height:100%;min-height:360px;border:1px solid var(--mp-line);border-radius:8px;overflow:hidden;background:var(--mp-bg);color:var(--mp-ink);font-size:13px;isolation:isolate}',
    '.mp-map{position:absolute;inset:0;background:var(--mp-bg);font:inherit}',
    '.mp .leaflet-container{background:var(--mp-bg);font:inherit;outline:0}',
    '.mp .leaflet-container.mp-tecl:focus::after{content:"";position:absolute;inset:0;z-index:1001;pointer-events:none;box-shadow:inset 0 0 0 2px var(--mp-accent)}',
    '.mp.sat{--mp-road:#FFE27A;--mp-road-case:#1B1B1B;--mp-ctx:#E8E8E8}',
    '.mp.osm{--mp-road:#17201C;--mp-road-case:#FFFFFF;--mp-ctx:#5C6661}',
    '.mp-road{stroke:var(--mp-road)}.mp-road-case{stroke:var(--mp-road-case)}.mp-ctx{stroke:var(--mp-ctx);stroke-dasharray:6 6}',
    '.mp-km{stroke:var(--mp-road-case);fill:var(--mp-road)}',
    '.mp-top{position:absolute;z-index:1001;left:10px;right:10px;top:10px;display:flex;align-items:flex-start;justify-content:space-between;gap:8px;pointer-events:none}',
    '.mp-top>*{pointer-events:auto}',
    '.mp [hidden]{display:none!important}',
    /* as colunas não seguram o toque nos vãos (no iPhone tapavam o X do popup) */
    '.mp-top>.mp-left,.mp-top>.mp-tools{pointer-events:none}.mp-left>*,.mp-tools>*{pointer-events:auto}',
    '.mp-left{display:flex;flex-direction:column;gap:6px;min-width:0;max-width:min(380px,100%)}',
    '.mp-title{background:var(--mp-panel);border:1px solid var(--mp-line);border-radius:8px;padding:6px 10px;box-shadow:0 1px 3px rgba(0,0,0,.12);min-width:0}',
    '.mp-title b{display:block;font-size:13px;line-height:1.25;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
    '.mp-title span{display:block;font-size:11.5px;color:var(--mp-ink-3);font-variant-numeric:tabular-nums}',
    '.mp-tools{display:flex;flex-direction:column;gap:6px;align-items:flex-end}',
    '.mp-btn{display:inline-flex;align-items:center;gap:6px;min-height:34px;padding:5px 10px;border:1px solid var(--mp-line);border-radius:8px;background:var(--mp-panel);color:var(--mp-ink);font:inherit;font-size:12.5px;font-weight:600;box-shadow:0 1px 3px rgba(0,0,0,.12);cursor:pointer;white-space:nowrap}',
    '.mp-btn:hover{border-color:var(--mp-ink-3)}',
    '.mp-btn[aria-pressed="true"]{background:var(--mp-accent);border-color:var(--mp-accent);color:var(--mp-accent-ink)}',
    '.mp-btn svg{width:16px;height:16px;flex:none}',
    '.mp-btn:focus-visible,.mp-chip:focus-visible{outline:2px solid var(--mp-accent);outline-offset:2px}',
    /* fundo do mapa: um botão só; as opções abrem ao lado e fecham ao escolher */
    '.mp-layers{position:relative}',
    '.mp-bases{position:absolute;right:calc(100% + 6px);top:0;display:flex;flex-direction:column;min-width:150px;background:var(--mp-panel);border:1px solid var(--mp-line);border-radius:10px;overflow:hidden;box-shadow:0 4px 14px rgba(0,0,0,.22)}',
    '.mp-bases .mp-btn{width:100%;justify-content:flex-start;border:0;border-radius:0;box-shadow:none;min-height:44px;padding:6px 12px;font-size:13.5px}',
    '.mp-bases .mp-btn+.mp-btn{border-top:1px solid var(--mp-line)}',
    '.mp-bases .mp-btn[aria-pressed="true"]{background:var(--mp-accent);color:var(--mp-accent-ink)}',
    '.mp-bottom{position:absolute;z-index:1001;left:10px;right:10px;bottom:22px;display:flex;flex-direction:column;gap:6px;pointer-events:none}',
    '.mp-bottom>*{pointer-events:auto}',
    '.mp-chips{display:flex;gap:6px;overflow-x:auto;padding:2px 2px 4px;scrollbar-width:thin;max-width:100%}',
    '.mp-chip{display:inline-flex;align-items:center;gap:6px;flex:none;min-height:32px;padding:4px 10px 4px 8px;border:1px solid var(--mp-line);border-radius:999px;background:var(--mp-panel);color:var(--mp-ink);font:inherit;font-size:12.5px;font-weight:600;box-shadow:0 1px 3px rgba(0,0,0,.12);cursor:pointer;font-variant-numeric:tabular-nums}',
    '.mp-chip i{width:10px;height:10px;border-radius:50%;background:var(--c);flex:none;box-shadow:0 0 0 2px var(--mp-panel),0 0 0 3px var(--c)}',
    '.mp-chip small{font-weight:500;color:var(--mp-ink-3)}',
    '.mp-chip.ex i{border-radius:2px;transform:rotate(45deg)}',
    '.mp-exm i{display:block;width:12px;height:12px;margin:3px;background:var(--c);border:2px solid #FFFFFF;border-radius:2px;transform:rotate(45deg);box-shadow:0 1px 3px rgba(0,0,0,.45)}',
    '.mp-camadas{display:flex;flex-wrap:wrap;gap:6px}',
    '.mp-cam{display:inline-flex;align-items:center;gap:7px;min-height:32px;padding:4px 12px 4px 8px;border:1px solid var(--mp-line);border-radius:8px;background:var(--mp-panel);color:var(--mp-ink-2);font:inherit;font-size:12.5px;font-weight:600;box-shadow:0 1px 3px rgba(0,0,0,.12);cursor:pointer;font-variant-numeric:tabular-nums}',
    '.mp-cam i{width:14px;height:14px;border-radius:3px;border:2px solid var(--c);box-sizing:border-box;flex:none}',
    '.mp-cam[aria-pressed="true"]{color:var(--mp-ink)}',
    '.mp-cam[aria-pressed="true"] i{background:var(--c);box-shadow:inset 0 0 0 2px var(--mp-panel)}',
    '.mp-cam small{font-weight:500;color:var(--mp-ink-3)}',
    '.mp-card{background:var(--mp-panel);border:1px solid var(--mp-line);border-radius:10px;padding:10px 12px;box-shadow:0 2px 10px rgba(0,0,0,.18);max-width:420px}',
    '.mp-stamp{font-family:var(--font-mono,ui-monospace,Consolas,monospace);font-size:15px;font-weight:600;letter-spacing:.01em;font-variant-numeric:tabular-nums}',
    '.mp-sub{font-size:12px;color:var(--mp-ink-3);font-variant-numeric:tabular-nums}',
    '.mp-next{font-size:13px;font-weight:600;margin-top:4px}',
    '.mp-card .mp-row{display:flex;flex-wrap:wrap;gap:6px;margin-top:8px}',
    '.mp-card p{margin:0 0 6px;font-size:12.5px;color:var(--mp-ink-2);line-height:1.45}',
    '.mp-card a{color:var(--mp-accent);font-weight:600}',
    '.mp-err{color:var(--danger,#B42318);font-weight:600}',
    '.mp-legend{display:flex;flex-wrap:wrap;gap:4px 10px;font-size:11.5px;color:var(--mp-ink-2);background:var(--mp-panel);border:1px solid var(--mp-line);border-radius:8px;padding:4px 8px;width:max-content;max-width:100%;box-shadow:0 1px 3px rgba(0,0,0,.12)}',
    '.mp-legend span{display:inline-flex;align-items:center;gap:5px}',
    '.mp-legend i{width:16px;height:5px;border-radius:3px;background:var(--c)}',
    '.mp .leaflet-tooltip.mp-lbl{background:var(--mp-panel);color:var(--mp-ink);border:1px solid var(--mp-line);border-radius:5px;padding:1px 6px;font:inherit;font-size:11.5px;font-weight:650;box-shadow:0 1px 2px rgba(0,0,0,.15);font-variant-numeric:tabular-nums}',
    '.mp .leaflet-tooltip.mp-lbl:before{display:none}',
    // v189: o nome da OAE fica acima das linhas dos contratos, com um fio tracejado até ela
    '.mp .leaflet-tooltip.mp-lbl-oae{overflow:visible}.mp .leaflet-tooltip.mp-lbl-oae:after{content:"";position:absolute;left:50%;top:100%;height:28px;border-left:1.5px dashed #59615D}',
    '.mp .leaflet-tooltip.mp-kml{background:transparent;border:0;box-shadow:none;color:var(--mp-ink-2);font-size:10.5px;font-weight:650;padding:0;text-shadow:0 0 3px var(--mp-panel),0 0 3px var(--mp-panel),0 0 2px var(--mp-panel)}',
    '.mp.sat .leaflet-tooltip.mp-kml{color:#FFFFFF;text-shadow:0 0 3px #000,0 0 3px #000}',
    '.mp .leaflet-tooltip.mp-kml:before{display:none}',
    '.mp .leaflet-tooltip.mp-loc{background:var(--mp-ink);color:var(--mp-panel);border:0;border-radius:4px;padding:2px 6px;font:inherit;font-size:10.5px;font-weight:700;letter-spacing:.04em}',
    '.mp .leaflet-tooltip.mp-loc:before{display:none}',
    '.mp-place{background:none;border:0}',
    '.mp-place span,.mp-rio span{position:absolute;left:0;top:0;transform:translate(-50%,-50%);white-space:nowrap;pointer-events:none;text-shadow:0 0 3px #F7F5EE,0 0 3px #F7F5EE,0 0 2px #F7F5EE}',
    '.mp-place span{font-weight:650;color:#3B4540}',
    '.mp-place.cidade span{font-size:14px;font-weight:750;color:#17201C;letter-spacing:.03em;text-transform:uppercase}',
    '.mp-place.vila span{font-size:12px}',
    '.mp-rio span{font-style:italic;font-weight:600;color:#2A67A3}',
    '.mp-rio.nrio span{font-size:12.5px}',
    '.mp-rio.nigarape span{font-size:11px}',
    '.mp .leaflet-popup-content-wrapper{background:var(--mp-panel);color:var(--mp-ink);border-radius:10px}',
    '.mp .leaflet-popup-tip{background:var(--mp-panel)}',
    '.mp .leaflet-popup-content{margin:12px 14px;font:inherit;font-size:13px;line-height:1.4;min-width:220px}',
    /* X do popup com área de toque de 44 px (o padrão de 24 px quase não pega no iPhone) */
    '.mp .leaflet-container a.leaflet-popup-close-button{width:44px;height:44px;font:26px/42px system-ui,-apple-system,sans-serif;color:var(--mp-ink-3);border-radius:0 10px 0 12px;touch-action:manipulation}',
    '.mp .leaflet-container a.leaflet-popup-close-button:active{background:var(--mp-line)}',
    '.mp-pop h3{margin:0 0 6px;padding-right:30px;font-size:15px;display:flex;align-items:center;justify-content:space-between;gap:8px}',
    '.mp-pop .tag{font-size:11px;font-weight:700;color:#FFFFFF;background:var(--c);border-radius:999px;padding:2px 8px;white-space:nowrap}',
    '.mp-pop dl{display:grid;grid-template-columns:repeat(3,auto);gap:2px 14px;margin:0 0 8px}',
    '.mp-pop dt{font-size:11px;color:var(--mp-ink-3)}',
    '.mp-pop dd{margin:0;font-weight:650;font-variant-numeric:tabular-nums}',
    '.mp-pop .co{font-family:var(--font-mono,ui-monospace,Consolas,monospace);font-size:12px;color:var(--mp-ink-2);margin:0 0 8px;user-select:all}',
    '.mp-pop ul{list-style:none;margin:0 0 8px;padding:0;display:grid;gap:2px}',
    '.mp-pop li{display:flex;justify-content:space-between;gap:10px;font-size:12px}',
    '.mp-pop li b{color:var(--c)}',
    '.mp-pop .links{display:flex;flex-wrap:wrap;gap:6px 12px;align-items:center}',
    '.mp-pop .links a{color:var(--mp-accent);font-weight:650}',
    '.mp-pop .rotas{display:flex;flex-wrap:wrap;gap:6px;margin:0 0 8px}',
    '.mp-pop .rotas .mp-btn{flex:1 1 auto;justify-content:center;min-height:40px;box-shadow:none;background:var(--mp-accent);border-color:var(--mp-accent);color:var(--mp-accent-ink)}',
    '.mp-pop .mp-pop-foto{margin-top:10px;width:100%;justify-content:center;box-shadow:none}',
    '.mp-pop .mp-pop-abrir{margin-top:8px;width:100%;justify-content:center;box-shadow:none;background:var(--mp-accent);border-color:var(--mp-accent);color:var(--mp-accent-ink);font-weight:600}',
    '.mp .leaflet-control-attribution{background:rgba(255,255,255,.8);color:#333;font-size:10px}',
    '.mp .leaflet-control-attribution a{color:#1D4F91}',
    '.mp .leaflet-bar a{background:var(--mp-panel);color:var(--mp-ink);border-color:var(--mp-line)}',
    '.mp .leaflet-bottom.leaflet-right{margin-bottom:58px}',
    '@media (pointer:coarse){.mp .leaflet-control-zoom{display:none}}',
    '.mp .leaflet-control-scale-line{background:rgba(255,255,255,.75);color:#222;border-color:#333}',
    '.mp-car{width:34px;height:34px;filter:drop-shadow(0 1px 2px rgba(0,0,0,.45))}',
    /* navegação: instrução em cima, distância e chegada embaixo (como no Google Maps) */
    '.mp-navtop{flex:1 1 auto;min-width:0;max-width:560px;display:flex;align-items:center;gap:12px;background:#0E6B47;color:#FFFFFF;border-radius:12px;padding:10px 14px;box-shadow:0 4px 14px rgba(0,0,0,.3)}',
    '.mp-navtop svg{width:42px;height:42px;flex:none}',
    '.mp-nav-txt{min-width:0}',
    '.mp-nav-txt b{display:block;font-size:24px;line-height:1.1;font-variant-numeric:tabular-nums}',
    '.mp-nav-txt span{display:block;font-size:15.5px;font-weight:650;line-height:1.25}',
    '.mp-nav-txt small{display:block;font-size:12.5px;line-height:1.3;opacity:.88;margin-top:2px}',
    '.mp-navbot b{display:block;font-size:19px;font-variant-numeric:tabular-nums}',
    '.mp-navbot small{display:block;font-size:12.5px;color:var(--mp-ink-3);font-variant-numeric:tabular-nums}',
    '.mp-btn.mp-fim{background:#B42318;border-color:#B42318;color:#FFFFFF}',
    '.mp-navon .mp-left,.mp-navon .mp-chips,.mp-navon .mp-camadas,.mp-navon .mp-legend,.mp-navon .mp-live{display:none!important}',
    '.mp-alvo{filter:drop-shadow(0 2px 3px rgba(0,0,0,.4))}',
    '.mp-car svg{width:34px;height:34px;transition:transform .4s}',
    '.mp-full{position:fixed;inset:0;z-index:2000;border:0;border-radius:0;min-height:0;height:auto}',
    '.mp-full .mp-top{top:calc(10px + env(safe-area-inset-top,0px));left:calc(10px + env(safe-area-inset-left,0px));right:calc(10px + env(safe-area-inset-right,0px))}',
    '.mp-full .mp-bottom{bottom:calc(22px + env(safe-area-inset-bottom,0px));left:calc(10px + env(safe-area-inset-left,0px));right:calc(10px + env(safe-area-inset-right,0px))}',
    '.mp-full .leaflet-bottom{bottom:env(safe-area-inset-bottom,0px)}',
    '@media (max-width:560px){.mp-btn .t{display:none}.mp-btn{padding:5px 8px}.mp-title b{font-size:12.5px}.mp-legend{display:none}}',
    /* dedo: botões, busca e pontos de baixo com 44 px; o nome do contrato quebra em 2 linhas em vez de cortar. Os pontos de baixo
       descem para a borda e os créditos e a escala sobem para cima deles (sem um cobrir o outro) */
    '@media (pointer:coarse),(max-width:700px){.mp-bottom{bottom:8px}.mp-full .mp-bottom{bottom:calc(8px + env(safe-area-inset-bottom,0px))}.mp .leaflet-bottom.leaflet-right{margin-bottom:62px}.mp-btn{min-height:44px;min-width:44px;justify-content:center}.mp-chip,.mp-cam{min-height:44px;padding:4px 14px 4px 10px}.mp-title b{white-space:normal}}',
    /* celular deitado: pouca altura. Fica a tela cheia e um botão que mostra as outras ferramentas; o nome do contrato já está na barra do topo */
    '.mp-mais{display:none}',
    '@media (max-height:500px) and (orientation:landscape) and (max-width:1100px){.mp-mais{display:inline-flex}.mp-tools:not(.abertas)>*:not([data-mp="full"]):not(.mp-mais){display:none}.mp-title,.mp-legend{display:none}}',
    /* navegação parecida com a do Google Maps: o mapa gira na direção do carro (o quadro do mapa fica maior que a tela e gira em
       volta da seta), a seta fica na parte de baixo da área livre; botões redondos à direita; deitado, os painéis vão para a esquerda */
    '.mp .leaflet-control-container{font-size:12px;line-height:1.5}',
    '.mp .leaflet-control-attribution{margin:0}',
    '.mp-map.mp-gira{inset:auto;transition:transform .9s linear;will-change:transform}',
    '.mp-girando .leaflet-tooltip{transform-origin:50% 50%}',
    '.mp-pinca .leaflet-tooltip-pane{visibility:hidden}',
    '.mp-girando .mp-place span{transform:translate(-50%,-50%) rotate(var(--mp-crot,0deg))}',
    '.mp-navcar{width:44px;height:44px;filter:drop-shadow(0 2px 3px rgba(0,0,0,.4))}',
    '.mp-navcar svg{width:44px;height:44px;transition:transform .9s linear}',
    '.mp-navtool{display:none}',
    /* o botão do fundo do mapa (camadas) fica sempre, com e sem navegação */
    '.mp.mp-navon .mp-tools>*:not(.mp-navtool):not([data-mp="full"]):not(.mp-layers){display:none!important}',
    '.mp.mp-navon .mp-tools>.mp-navtool{display:inline-flex!important}',
    '.mp.mp-navon .mp-tools>.mp-layers{display:block!important}',
    '.mp-navon .mp-tools>.mp-btn,.mp-navon .mp-tools>.mp-layers>.mp-btn{width:50px;height:50px;min-width:50px;min-height:50px;padding:0;border-radius:50%;justify-content:center;box-shadow:0 2px 6px rgba(0,0,0,.25)}',
    '.mp-navon .mp-tools>.mp-btn svg,.mp-navon .mp-tools>.mp-layers>.mp-btn svg{width:22px;height:22px}',
    '.mp-navon .mp-tools>.mp-btn .t,.mp-navon .mp-tools>.mp-layers>.mp-btn .t{display:none}',
    '.mp-navon .mp-tools>[data-mp="nav-voz"]{background:var(--mp-panel);border-color:var(--mp-line);color:var(--mp-ink)}',
    '.mp-navon .mp-tools>[data-mp="nav-voz"][aria-pressed="false"]{color:#B42318}',
    '.mp-navon .mp-tools>[data-mp="nav-norte"] svg{transition:transform .9s linear}',
    '.mp-navtop{padding:8px 14px 8px 10px}',
    '.mp-navtop svg{width:38px;height:38px}',
    '.mp-navbot{max-width:460px;padding:12px 14px}',
    '.mp-nb{display:flex;align-items:center;gap:12px}',
    '.mp-nb-t{flex:1 1 auto;min-width:0}',
    '.mp-navbot .mp-nb-t b{font-size:24px;line-height:1.15;color:#0E7A43}',
    '.mp-navbot .mp-nb-t small{font-size:14.5px;color:var(--mp-ink-2);margin-top:1px}',
    '.mp-nb .mp-fim{min-height:48px;padding:0 22px;border-radius:999px;font-size:16px}',
    '.mp-navbot .mp-nb-x{display:block;margin-top:6px;font-size:12px;color:var(--mp-ink-3);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
    '.mp-centro{align-self:flex-start;min-height:46px;padding:0 18px;border-radius:999px;font-size:15px;color:var(--mp-accent);box-shadow:0 2px 8px rgba(0,0,0,.25)}',
    '.mp-centro svg{width:18px;height:18px}',
    '.mp.mp-navon:not(.mp-lado) .leaflet-bottom.leaflet-right{margin-bottom:calc(var(--mp-nb-h,120px) + 16px)}',
    '.mp.mp-lado .mp-navtop{flex:0 1 auto;width:min(340px,42%)}',
    '.mp.mp-lado .mp-bottom{right:auto;width:min(340px,42%)}',
    '.mp.mp-lado .mp-navbot{max-width:none;padding:10px 12px}',
    '.mp.mp-lado .mp-nav-txt b{font-size:21px}',
    '.mp.mp-lado .mp-nav-txt span{font-size:14.5px}',
    '.mp.mp-lado .mp-nav-txt small{display:none}',
    '.mp.mp-lado .mp-navbot .mp-nb-t b{font-size:21px}',
    '.mp.mp-lado .mp-nb .mp-fim{min-height:44px;padding:0 16px}',
    '@media (prefers-reduced-motion:reduce){.mp-car svg,.mp-navcar svg,.mp-map.mp-gira,.mp-navon .mp-tools>[data-mp="nav-norte"] svg{transition:none}}',
    /* fotos da equipe no mapa (v170): quadrado com a miniatura da foto mais nova do grupo e a contagem */
    '.mp-ph{border:0;background:none;cursor:pointer}',
    '.mp-ph i{position:absolute;left:0;right:0;top:0;height:50px;border-radius:10px;border:2.5px solid #FFFFFF;background:#CFD6D1 url("data:image/svg+xml,%3Csvg xmlns=%27http://www.w3.org/2000/svg%27 viewBox=%270 0 24 24%27 fill=%27none%27 stroke=%27%235C6661%27 stroke-width=%272%27 stroke-linejoin=%27round%27%3E%3Crect x=%273%27 y=%275%27 width=%2718%27 height=%2714%27 rx=%272%27/%3E%3Cpath d=%27m3 16 5-5 4 4 3-3 6 5%27/%3E%3C/svg%3E") center/22px no-repeat;box-shadow:0 2px 8px rgba(23,32,28,.38);box-sizing:border-box}',
    '.mp-ph.um i{height:40px;border-radius:8px;border-width:2px}',
    '.mp-ph.md i{height:40px;border-radius:8px;border-width:2px}.mp-ph.md:not(.mp-phb)::after{height:14px}.mp-ph.md b{right:-9px;top:-9px;min-width:20px;height:20px;padding:0 5px;font-size:11px}',
    // de perto (v183), a miniatura fica levantada, presa por uma haste ao lugar da foto: o ponto e a linha embaixo ficam à vista
    '.mp-ph:not(.mp-phb)::after{content:"";position:absolute;left:50%;bottom:0;width:2px;height:30px;margin-left:-1px;background:#FFFFFF;box-shadow:0 0 0 1px rgba(23,32,28,.35)}',
    '.mp-ph:not(.mp-phb)::before{content:"";position:absolute;left:50%;bottom:-4px;width:8px;height:8px;margin-left:-4px;box-sizing:border-box;border-radius:50%;background:var(--mp-accent);border:2px solid #FFFFFF;z-index:1}',
    // de longe, uma bolinha com o número de fotos, acima do lugar e com a ponta nele (a miniatura cobria as linhas)
    '.mp-phb span{position:absolute;left:50%;bottom:9px;transform:translateX(-50%);display:flex;align-items:center;gap:4px;height:26px;padding:0 9px 0 7px;box-sizing:border-box;border:2px solid #FFFFFF;border-radius:13px;background:var(--mp-accent);color:var(--mp-accent-ink);font-size:12.5px;font-weight:700;line-height:1;white-space:nowrap;font-variant-numeric:tabular-nums;box-shadow:0 1px 4px rgba(23,32,28,.35)}',
    '.mp-phb span::after{content:"";position:absolute;left:50%;bottom:-6px;width:8px;height:8px;margin-left:-4px;box-sizing:border-box;background:var(--mp-accent);border-right:2px solid #FFFFFF;border-bottom:2px solid #FFFFFF;transform:rotate(45deg)}',
    '.mp-phb svg{flex:none}',
    '.mp-phb:focus-visible span,.mp-phb.sel span{outline:3px solid var(--mp-accent);outline-offset:2px}',
    '.mp-ph b{position:absolute;right:-8px;top:-8px;min-width:22px;height:22px;padding:0 6px;border-radius:11px;background:var(--mp-accent);color:var(--mp-accent-ink);font-size:12px;font-weight:700;line-height:1;display:flex;align-items:center;justify-content:center;border:2px solid #FFFFFF;box-sizing:border-box;font-variant-numeric:tabular-nums}',
    '.mp-ph:focus-visible{outline:0}.mp-ph:focus-visible i,.mp-ph.sel i{outline:3px solid var(--mp-accent);outline-offset:2px}',
    '.mp-fcard{position:absolute;z-index:1003;left:10px;right:10px;bottom:10px;max-width:420px;background:var(--mp-panel);color:var(--mp-ink);border:1px solid var(--mp-line);border-radius:14px;box-shadow:0 -2px 24px rgba(23,32,28,.22);padding:12px;display:flex;flex-direction:column;gap:10px}',
    '.mp-full .mp-fcard{bottom:calc(10px + env(safe-area-inset-bottom,0px))}',
    '.mp-fc-top{display:flex;gap:10px;align-items:flex-start}.mp-fc-top>div{flex:1;min-width:0;display:flex;flex-direction:column}',
    '.mp-fc-top b{font-size:15px;line-height:1.25}.mp-fc-top span{font-size:12.5px;color:var(--mp-ink-3)}',
    '.mp-fc-x{flex:none;width:40px;height:40px;border:1px solid var(--mp-line);border-radius:8px;background:var(--mp-panel);color:var(--mp-ink);font-size:20px;line-height:1;cursor:pointer}',
    '.mp-fc-tira{display:flex;align-items:flex-start;gap:6px;overflow-x:auto;padding-bottom:2px;scrollbar-width:thin}',
    '.mp-fc-f{flex:none;width:76px;border:0;padding:0;background:none;color:var(--mp-ink-3);font:inherit;font-size:11px;text-align:left;cursor:pointer}',
    '.mp-fc-f img,.mp-fc-mais{display:block;width:76px;height:76px;border-radius:8px;background:#CFD6D1;object-fit:cover}',
    '.mp-fc-f span{display:block;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;font-variant-numeric:tabular-nums;line-height:1.3}.mp-fc-f img+span{margin-top:2px}',
    '.mp-fc-f .mp-fc-mais{display:flex;align-items:center;justify-content:center;background:var(--mp-accent-soft,#E7EEF7);color:var(--mp-accent);font-weight:700;font-size:15px;line-height:1}',
    '.mp-fc-f .mp-fc-vt{margin-top:2px;color:var(--mp-accent);font-weight:600;text-align:center}',
    '.mp-fc-bt{display:flex;gap:8px}.mp-fc-bt .mp-btn{flex:1;justify-content:center;min-height:44px;box-shadow:none;font-size:13.5px}',
    '.mp-fc-bt .mp-fc-pri{background:var(--mp-accent);border-color:var(--mp-accent);color:var(--mp-accent-ink)}',
    /* mapa de todos os contratos (v174, opts.geral): sem título, busca, Trecho, KML e pontos do contrato (a visão geral tem os seus) */
    '.mp-geral .mp-title,.mp-geral [data-mp="fit"],.mp-geral [data-mp="kml"],.mp-geral .mp-chips,.mp-geral .mp-camadas{display:none!important}',
    /* v256 (C9): no celular, os botões do mapa de todos com o nome ao lado do ícone, todos da mesma largura */
    '.mp-btn .t2{display:none}',
    // v283: a caixa "Contratos" de dentro do mapa de todos saiu (padrão novo da barra de filtro); em tela cheia a legenda de baixo mostra os contratos
    '@media (min-width:561px){.mp-geral .mp-btn .t2{display:inline}.mp-geral .mp-bottom{bottom:46px}}',
    // v283: filtro de fotos no padrão novo (o cartão .bf é do index.html). No celular, no mapa de todos, a barra fica numa linha só dela
    '.mp-ffil{box-shadow:0 1px 3px rgba(0,0,0,.18)}.mp-ff-n{font-variant-numeric:tabular-nums}.mp-ff-cl{min-width:0;max-width:150px;overflow:hidden;text-overflow:ellipsis}',
    // v300: a lista de escolha do filtro de fotos (lsAbre). As cores vêm do site (a folha do celular fica fora do .mp)
    '.mp-ffil button.bf-p[aria-expanded="true"]{background:#F3F5F8}.mp-ffil button.bf-p[aria-expanded="true"] .bf-s{transform:rotate(180deg)}.mp-ffil .bf-s{transition:transform .15s}',
    '.mp-ls{box-sizing:border-box;display:flex;flex-direction:column;background:var(--panel,#FFFFFF);color:var(--ink,#17201C);font-size:13px;line-height:1.3;text-align:left}',
    '.mp-ls.pc{position:absolute;z-index:1005;width:330px;max-width:calc(100% - 20px);border:1px solid var(--line,#D5DAE0);border-radius:12px;box-shadow:0 12px 32px rgba(23,32,28,.24),0 2px 6px rgba(23,32,28,.08);overflow:hidden;animation:mpLsPc .14s ease-out}',
    '.mp-ls.pc.mp-ls-per{width:260px}',
    '.mp-ls-top{flex:none;display:flex;align-items:center;justify-content:space-between;gap:10px;padding:10px 14px 9px;border-bottom:1px solid var(--line-2,#E6E9EE)}',
    '.mp-ls-top>div{min-width:0}.mp-ls-top b{display:block;font-size:13.5px;font-weight:700}',
    '.mp-ls-top span{display:block;font-size:12px;color:var(--ink-3,#5C6661);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
    '.mp-ls-x{display:none}',
    '.mp-ls-l{flex:1 1 auto;min-height:0;overflow:auto;overscroll-behavior:contain;padding:4px 6px 6px}',
    '.mp-ls-cap{margin:10px 8px 3px;font-size:10.5px;font-weight:700;letter-spacing:.07em;text-transform:uppercase;color:var(--ink-3,#5C6661)}',
    '.mp-ls-i{display:flex;align-items:center;gap:10px;width:100%;min-height:44px;box-sizing:border-box;margin:0;padding:6px 8px;border:0;border-radius:8px;background:none;color:inherit;font:inherit;text-align:left;cursor:pointer}',
    '@media (hover:hover){.mp-ls-i:hover{background:#F3F5F8}}',
    '.mp-ls-i:focus-visible{outline:2px solid var(--accent,#1D4F91);outline-offset:-2px}',
    '.mp-ls-i[aria-checked="true"],.mp-ls-i[aria-checked="true"]:hover{background:var(--dnit-suave,#E9EDF6)}',
    '.mp-ls-i[aria-checked="true"] .mp-ls-n b{color:var(--dnit,#223264);font-weight:700}',
    '.mp-ls-q{flex:none;width:12px;height:12px;box-sizing:border-box;border-radius:3px;background:var(--c,#59615D)}',
    '.mp-ls-q.todos{background:none;border:2px solid var(--ink-3,#5C6661)}',
    '.mp-ls-n{flex:1 1 auto;min-width:0;display:flex;flex-wrap:wrap;align-items:center;column-gap:6px}',
    '.mp-ls-n b{min-width:0;max-width:100%;font-size:13.5px;font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
    '.mp-ls-tag{flex:none;padding:0 6px;border-radius:999px;background:var(--dnit,#223264);color:#FFFFFF;font-style:normal;font-size:10px;font-weight:700;line-height:16px}',
    '.mp-ls-bar{flex:0 0 100%;height:3px;margin-top:5px;border-radius:2px;background:var(--line-2,#E6E9EE);overflow:hidden}',
    '.mp-ls-bar span{display:block;height:100%;border-radius:2px;background:var(--c,#59615D)}',
    '.mp-ls-c{flex:none;min-width:36px;text-align:right;font-size:13px;font-weight:600;color:var(--ink-2,#3B4540);font-variant-numeric:tabular-nums}',
    '.mp-ls-c.zero{font-weight:400;color:var(--ink-3,#5C6661)}',
    '.mp-ls-ok{flex:none;display:flex;width:18px;color:var(--dnit,#223264);visibility:hidden}',
    '.mp-ls-i[aria-checked="true"] .mp-ls-ok{visibility:visible}',
    '@keyframes mpLsPc{from{opacity:0;transform:translateY(-4px)}to{opacity:1;transform:none}}',
    // no celular: folha de baixo, com o puxador, o título grande, o Fechar de 44 px e linhas de 52 px
    '.mp-ls-fundo{position:fixed;inset:0;z-index:2600;background:rgba(23,32,28,.42);animation:mpLsF .18s ease-out}',
    '.mp-ls.cel{position:fixed;z-index:2601;left:0;right:0;bottom:0;max-height:78vh;max-height:78dvh;padding:6px 8px calc(10px + env(safe-area-inset-bottom,0px));border-radius:16px 16px 0 0;box-shadow:0 -8px 30px rgba(23,32,28,.25);animation:mpLsCel .22s cubic-bezier(.2,.8,.2,1)}',
    '.mp-ls.cel::before{content:"";flex:none;align-self:center;width:40px;height:4px;margin:2px 0 6px;border-radius:2px;background:#C9D0CC}',
    '.mp-ls.cel .mp-ls-top{padding:2px 4px 10px 10px}',
    '.mp-ls.cel .mp-ls-top b{font-size:17px}.mp-ls.cel .mp-ls-top span{font-size:13px}',
    '.mp-ls.cel .mp-ls-x{display:flex;align-items:center;justify-content:center;flex:none;width:44px;height:44px;margin:0;padding:0;border:1px solid var(--line,#D5DAE0);border-radius:10px;background:var(--panel,#FFFFFF);color:var(--ink,#17201C);font:inherit;font-size:24px;line-height:1;cursor:pointer}',
    '.mp-ls.cel .mp-ls-l{padding:4px 0 0}',
    '.mp-ls.cel .mp-ls-i{min-height:54px;padding:8px 10px}',
    '.mp-ls.cel .mp-ls-n b{font-size:15.5px}.mp-ls.cel .mp-ls-c{font-size:15px}.mp-ls.cel .mp-ls-q{width:14px;height:14px}',
    '.mp-ls.cel .mp-ls-cap{margin:14px 10px 4px;font-size:11.5px}',
    '@keyframes mpLsCel{from{transform:translateY(100%)}to{transform:none}}@keyframes mpLsF{from{opacity:0}to{opacity:1}}',
    '@media (prefers-reduced-motion:reduce){.mp-ls,.mp-ls-fundo{animation:none}.mp-ffil .bf-s{transition:none}}',
    '@media (max-width:700px){.mp-geral.com-ff:not(.mp-navon) .mp-top{flex-wrap:wrap}.mp-geral.com-ff:not(.mp-navon) .mp-left{flex:0 0 100%;max-width:none}.mp-geral.com-ff:not(.mp-navon) .mp-tools{margin-left:auto}}',
    '@media (max-width:560px){.mp-geral:not(.mp-navon) .mp-tools{align-items:stretch}.mp-geral:not(.mp-navon) .mp-tools .mp-btn{width:100%;min-width:132px;min-height:44px;padding:5px 12px;justify-content:flex-start;gap:8px}.mp-geral:not(.mp-navon) .mp-tools .mp-btn .t{display:inline}.mp-geral .mp-btn .t .t2{display:none}}',
    '.mp-gct span{position:absolute;transform:translate(-50%,-50%);white-space:nowrap;padding:1px 8px;border-radius:999px;background:var(--mp-panel);border:1.5px solid var(--c);color:var(--mp-ink);font-size:11.5px;font-weight:700;line-height:18px;box-shadow:0 1px 3px rgba(0,0,0,.22)}',
    '.mp-ggr b{position:absolute;display:flex;align-items:center;justify-content:center;width:26px;height:26px;transform:translate(-50%,-50%);box-sizing:border-box;border-radius:50%;background:var(--mp-panel);border:2.5px solid var(--c);color:var(--mp-ink);font-size:11.5px;font-weight:700;box-shadow:0 1px 4px rgba(0,0,0,.35);cursor:pointer}',
    '.mp-gsm i{position:absolute;display:block;width:12px;height:12px;transform:translate(-50%,-50%) rotate(45deg);box-sizing:border-box;background:var(--c);border:2px solid #FFFFFF;border-radius:2px;box-shadow:0 1px 3px rgba(0,0,0,.45);cursor:pointer}',
    '.mp-gsm.oae i{width:14px;height:14px;border-radius:50%;transform:translate(-50%,-50%)}',
    '.mp-gsm.apag i{opacity:.35}',
    '.mp-glonge .mp-gsm i{width:9px;height:9px;border-width:1.5px}.mp-glonge .mp-gsm.oae i{width:10px;height:10px}',
    '.mp-glonge .mp-ggr b{width:21px;height:21px;border-width:2px;font-size:10.5px}',
    '.mp-glonge .mp-gct span{font-size:10.5px;padding:0 6px;line-height:16px;border-width:1px}',
    '.mp-gsel-tr i{visibility:hidden}',
    // v192 (opção C, pedido de 13/11/2026): com poucos contratos de pontos na tela, cada OAE ou ponto crítico ganha o número (ou o
    // nome curto, P1) num círculo; os que encostam viram um só ("15–18"); o nome ao lado quando cabe
    '.mp-gnum b{position:absolute;left:0;top:0;display:flex;align-items:center;justify-content:center;min-width:22px;height:22px;padding:0 6px;transform:translate(-50%,-50%);box-sizing:border-box;border-radius:11px;background:var(--c);border:2px solid #FFFFFF;color:#FFFFFF;font-size:11.5px;font-weight:700;line-height:1;white-space:nowrap;font-variant-numeric:tabular-nums;box-shadow:0 1px 4px rgba(0,0,0,.4);cursor:pointer}',
    '.mp-gnum b.cl{color:#17201C}.mp-gnum.apag b{opacity:.45}',
    '.mp-gnum b.sel{box-shadow:0 0 0 2px #FFFFFF,0 0 0 5px var(--mp-accent),0 1px 4px rgba(0,0,0,.4)}',
    '.mp-glonge .mp-gnum b{min-width:20px;height:20px;padding:0 5px;font-size:10.5px}',
    '.mp-gnm span{position:absolute;top:0;transform:translateY(-50%);white-space:nowrap;padding:1px 6px;border-radius:5px;background:var(--mp-panel);color:var(--mp-ink);font-size:11.5px;font-weight:600;line-height:17px;box-shadow:0 1px 3px rgba(0,0,0,.25);cursor:pointer}',
    '.mp-glonge .mp-gnm span{font-size:10.5px;line-height:15px;padding:0 5px}',
    '.mp-gct.leaflet-interactive span{cursor:pointer}',
    '.mp-gsel i{position:absolute;display:block;width:30px;height:30px;transform:translate(-50%,-50%);box-sizing:border-box;border-radius:50%;border:3px solid var(--mp-accent);background:rgba(255,255,255,.35);box-shadow:0 0 0 2px #FFFFFF}',
    '.mp-geral .mp-legend i.tr{height:4px;background:var(--c);box-shadow:0 0 0 1px #FFFFFF}.mp-geral .mp-legend i.tr.ts{height:2px;box-shadow:none;background:repeating-linear-gradient(90deg,var(--c) 0 3px,transparent 3px 6px)}',
    '.mp-gleg-fora:not(.mp-full) .mp-legend{display:none!important}',
    '.mp-geral .mp-legend i.pt{width:10px;height:10px;box-sizing:border-box;border-radius:50%;border:2px solid #FFFFFF;box-shadow:0 0 0 1px rgba(0,0,0,.3)}',
    '.mp-gleg{display:inline-flex;align-items:center;gap:5px;min-height:24px;padding:0 6px;border:0;border-radius:6px;background:transparent;font:inherit;font-weight:600;color:var(--mp-ink);cursor:pointer}.mp-gleg:hover,.mp-gleg:focus-visible{background:var(--mp-line)}',
    '.mp-gleg-s{color:var(--mp-ink-3);margin-left:4px}',
    '.mp-gsm.pt i{width:12px;height:12px;border-radius:50%;transform:translate(-50%,-50%)}.mp-glonge .mp-gsm.pt i{width:10px;height:10px}',
    /* item sem a cor da situação (conservação, sinalização, OAE do Proarte): vazado, com a borda na cor do contrato */
    '.mp-gsm.neu i{background:#FFFFFF;border:2.5px solid var(--c)}',
    // v185: a área de toque é um círculo maior que o desenho (24 px no ponto, 34 px no grupo), com o desenho no centro; o toque
    // que ainda assim cai fora de qualquer ponto vai para o mais perto, até 24 px no dedo (gAlvoPerto)
    '.mp-gsm.leaflet-marker-icon,.mp-ggr.leaflet-marker-icon{border-radius:50%}.mp-gsm i,.mp-ggr b{left:50%;top:50%}',
    '.mp-gpop p{margin:0 0 6px;font-size:13px;color:var(--mp-ink-2)}.mp-gpop h3{border-left:5px solid var(--c);padding-left:8px}.mp-gpop .mp-fc-bt{margin-top:4px}',
    // v189: "Abrir o contrato" na linha toda e os outros dois lado a lado embaixo (no celular o texto cortava)
    '.mp-gpop .mp-fc-bt{flex-wrap:wrap}.mp-gpop .mp-fc-bt .mp-fc-pri{flex:1 0 100%}',
    '.mp-dica{position:absolute;inset:0;z-index:1005;display:flex;align-items:center;justify-content:center;padding:20px;text-align:center;background:rgba(23,32,28,.5);color:#FFFFFF;font-size:15px;font-weight:600;pointer-events:none;opacity:0;transition:opacity .2s}',
    '.mp-dica.on{opacity:1}'
  ].join('\n');

  function injectStyle() {
    if (document.getElementById('mp-style')) return;
    var s = document.createElement('style');
    s.id = 'mp-style';
    s.textContent = LEAFLET_CSS + '\n' + CSS;
    document.head.appendChild(s);
  }

  // v283: a seta pequena das partes da barra de filtro que abrem uma lista
  var SETA_BF = '<span class="bf-s"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m5 9 7 7 7-7"/></svg></span>';
  var ICON = {
    full: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 9V4h5"/><path d="M20 9V4h-5"/><path d="M4 15v5h5"/><path d="M20 15v5h-5"/></svg>',
    exit: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 4v5H4"/><path d="M15 4v5h5"/><path d="M9 20v-5H4"/><path d="M15 20v-5h5"/></svg>',
    fit: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 17c4-1 5-9 9-10s5 6 9 4"/><circle cx="3" cy="17" r="1.5"/><circle cx="21" cy="11" r="1.5"/></svg>',
    gps: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3"/></svg>',
    cam: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.5"/></svg>',
    kml: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3v12"/><path d="m7 10 5 5 5-5"/><path d="M5 21h14"/></svg>',
    car: '<svg viewBox="0 0 34 34" aria-hidden="true"><circle cx="17" cy="17" r="15" fill="#1D63D8" stroke="#FFFFFF" stroke-width="3"/><path d="M17 7 L24.5 25 L17 21 L9.5 25 Z" fill="#FFFFFF"/></svg>',
    dot: '<svg viewBox="0 0 34 34" aria-hidden="true"><circle cx="17" cy="17" r="9" fill="#1D63D8" stroke="#FFFFFF" stroke-width="3"/></svg>',
    layers: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m12 3 9 5-9 5-9-5z"/><path d="m3 13 9 5 9-5"/></svg>',
    rota: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 11 21 3l-8 18-2-8z"/></svg>',
    busca: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><circle cx="11" cy="11" r="6.5"/><path d="m16 16 4.5 4.5"/></svg>',
    fotos: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 16 5-5 4 4 3-3 6 5"/><circle cx="15.5" cy="9.5" r="1.3"/></svg>',
    mais: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><circle cx="5" cy="12" r="2"/><circle cx="12" cy="12" r="2"/><circle cx="19" cy="12" r="2"/></svg>',
    // seta da navegação: aponta para cima; gira junto com o rumo do carro
    navcar: '<svg viewBox="0 0 44 44" aria-hidden="true"><circle cx="22" cy="22" r="19" fill="#FFFFFF" fill-opacity=".92"/><path d="M22 7 33 34 22 28.5 11 34Z" fill="#1A73E8" stroke="#FFFFFF" stroke-width="1.5" stroke-linejoin="round"/></svg>',
    bussola: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.5 16 12H8z" fill="#D93025"/><path d="M12 21.5 8 12h8z" fill="currentColor" opacity=".45"/></svg>',
    voz: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 9v6h4l5 4V5L8 9z"/><path d="M16.5 8.5a5 5 0 0 1 0 7"/><path d="M19 6a8.5 8.5 0 0 1 0 12"/></svg>',
    mudo: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 9v6h4l5 4V5L8 9z"/><path d="m16 9 6 6M22 9l-6 6"/></svg>',
    centro: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3 19 20 12 16 5 20z" fill="currentColor"/></svg>',
    pin: '<svg viewBox="0 0 30 38" aria-hidden="true"><path d="M15 37S3 26 3 16a12 12 0 0 1 24 0c0 10-12 21-12 21z" fill="#B42318" stroke="#FFFFFF" stroke-width="2.5"/><circle cx="15" cy="15.5" r="4.5" fill="#FFFFFF"/></svg>'
  };
  // setas das manobras (traço branco, sobre o verde da instrução)
  function navIco(d) { return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + d + '</svg>'; }
  var NAV_ICO = {
    reto: navIco('<path d="M12 21V4"/><path d="m6 10 6-6 6 6"/>'),
    dir: navIco('<path d="M7 21v-8a4 4 0 0 1 4-4h9"/><path d="m15 4 5 5-5 5"/>'),
    esq: navIco('<path d="M17 21v-8a4 4 0 0 0-4-4H4"/><path d="M9 4 4 9l5 5"/>'),
    ldir: navIco('<path d="M8 21v-7l9-9"/><path d="M10 5h7v7"/>'),
    lesq: navIco('<path d="M16 21v-7L7 5"/><path d="M14 5H7v7"/>'),
    volta: navIco('<path d="M8 21V10a5 5 0 0 1 10 0v7"/><path d="m14 13 4 4 4-4"/>'),
    rotat: navIco('<circle cx="12" cy="10" r="4"/><path d="M12 14v7"/><path d="m15 7 4-4"/><path d="M15 3h4v4"/>'),
    balsa: navIco('<path d="M3 18c2 0 2-1.5 4-1.5s2 1.5 4 1.5 2-1.5 4-1.5 2 1.5 4 1.5"/><path d="m5 14 2-5h10l2 5"/><path d="M12 9V5"/>'),
    chegada: navIco('<path d="M12 21s-7-6-7-11a7 7 0 0 1 14 0c0 5-7 11-7 11z"/><circle cx="12" cy="10" r="2.5"/>')
  };

  // nome do contrato no título do mapa e no KML: o app.js passa opts.nomes; esta cópia curta, com a mesma regra, vale na página
  // online, que embute este arquivo sem o app.js ("Pontos Críticos 314", "Conservação 437", "Proarte 424"; sem nº, o Lote)
  function nomesPadrao() {
    // sinal: a conservação com rotuloTipo 'sinal' (709) tem o nome "Sinalização" (por baixo, conservação)
    var PAL = { pc: 'Pontos Críticos', conserva: 'Conservação', oae: 'Proarte', sinal: 'Sinalização' };
    function lp(v) { return v == null ? '' : String(v).trim().replace(/\s+/g, ' '); }
    function nome(c) {
      if (!c) return '';
      var m = /(\d{3,})\s*\/\s*\d{4}/.exec(lp(c.numero)), w = PAL[c.tipo === 'oae' ? 'oae' : c.tipo === 'conserva' ? (c.rotuloTipo === 'sinal' ? 'sinal' : 'conserva') : 'pc'];
      return m ? w + ' ' + String(Number(m[1])) : lp(c.lote) || w;
    }
    function numeroCT(c) { var n = lp(c && c.numero); return n ? 'CT ' + n : ''; }
    return { nome: nome, numeroCT: numeroCT };
  }

  function MapaSNV(opts) {
    var Lf = window.L, snv = opts.snv;
    if (!Lf || !snv || !opts.host) return null;
    if (Lf.Tooltip && !Lf.Tooltip.prototype._mpGira) {
      // com o mapa girado o rótulo fica em pé (map._mpRot, gravado pelo giraLiga, sem procurar o quadro no DOM a cada rótulo)
      var tsp = Lf.Tooltip.prototype._setPosition, tup = Lf.Tooltip.prototype._updatePosition;
      Lf.Tooltip.prototype._setPosition = function (pos) {
        tsp.call(this, pos);
        var el = this._container, rot = this._map && this._map._mpRot;
        if (el && rot) el.style.transform += ' rotate(' + rot + ')';
      };
      // na pinça os rótulos ficam escondidos e não são reposicionados a cada quadro; voltam todos de uma vez no fim
      Lf.Tooltip.prototype._updatePosition = function () {
        if (this._map && this._map._mpPinca) return;
        return tup.apply(this, arguments);
      };
      Lf.Tooltip.prototype._mpGira = true;
    }
    injectStyle();
    var eixoRef = Ref(snv), ref = eixoRef, host = opts.host, rodovia = snv.rodovia || 'BR-230/PA';
    // contrato com km próprio (c.kmLocal, o 731 na travessia urbana de Altamira): o km e a linha vêm do segmento c.ramal
    // (snv-ramais.js), por dentro da cidade, e não do eixo, que contorna Altamira. ref passa a ser o do contrato aberto
    var ramais = opts.ramais || window.SNV_RAMAIS || {}, ramalRefs = {}, ramalAtivo = null;
    function refDe(c) {
      var r = c && c.kmLocal && c.ramal ? ramais[c.ramal] : null;
      if (!r || !r.linha || r.linha.length < 2) return eixoRef;
      return ramalRefs[c.ramal] || (ramalRefs[c.ramal] = Ref(r));
    }
    // "BR 230/PA · km local 3,71" no contrato de km próprio
    function stampL(loc) { var s = stamp(rodovia, loc); return ramalAtivo ? s.replace(/^(\S+ \S+) - /, '$1 · km local ') : s; }
    var notify = opts.notify || function () {}, nomes = opts.nomes || nomesPadrao();
    // "Pontos Críticos 314 · CT 02 00314/2026 · BR-230/PA"
    function titulo(c) { return [nomes.nome(c), nomes.numeroCT(c), c.rodovia || rodovia].filter(Boolean).join(' · '); }

    host.innerHTML =
      '<div class="mp" role="region" aria-label="Mapa do trecho">' +
        '<div class="mp-map"></div>' +
        '<div class="mp-top">' +
          '<div class="mp-navtop" role="status" aria-live="polite" hidden></div>' +
          '<div class="mp-left">' +
            '<div class="mp-title"><b class="mp-t1"></b><span class="mp-t2"></span></div>' +
            // v283: filtro de fotos no padrão novo: um cartão só, com o rótulo pequeno em cima e o valor embaixo. As listas são as
            // caixas de escolha de sempre, invisíveis por cima de cada parte (.bf-sel); o "Ir para km" foi para a busca do alto
            '<div class="mp-ffil bf" role="group" aria-label="Fotos no mapa" hidden>' +
              '<div class="bf-p az"><span class="bf-i">' + ICON.fotos + '</span><div class="bf-t"><span class="bf-r">No mapa</span><span class="bf-v mp-ff-n" aria-live="polite"></span></div></div>' +
              // v300: as listas são do site (lsAbre), iguais no computador (embaixo do botão) e no celular (folha de baixo), e não
              // mais a caixa de escolha do sistema
              '<button type="button" class="bf-p" data-mp="ff-per" aria-haspopup="menu" aria-expanded="false"><span class="bf-t"><span class="bf-r">Período</span><span class="bf-v mp-ff-pl">Tudo</span></span>' + SETA_BF + '</button>' +
              // v189: a barra mostra o nome curto ("Cons. 438"), igual à legenda; a lista, ao abrir, o nome completo
              '<button type="button" class="bf-p" data-mp="ff-ct" aria-haspopup="menu" aria-expanded="false"><span class="bf-t"><span class="bf-r">' + (opts.geral ? 'Contratos' : 'Contrato') + '</span><span class="bf-v"><i class="bf-q mp-ff-cq" hidden></i><span class="mp-ff-cl">Todos</span></span></span>' + SETA_BF + '</button></div>' +
          '</div>' +
          '<div class="mp-tools">' +
            '<button class="mp-btn" type="button" data-mp="full" title="Tela cheia">' + ICON.full + '<span class="t">Tela cheia</span></button>' +
            '<button class="mp-btn mp-navtool" type="button" data-mp="nav-norte" aria-pressed="false" title="Norte para cima" aria-label="Norte para cima">' + ICON.bussola + '</button>' +
            '<button class="mp-btn mp-navtool" type="button" data-mp="nav-voz" aria-pressed="true" title="Voz" aria-label="Voz">' + ICON.voz + '</button>' +
            '<button class="mp-btn mp-navtool" type="button" data-mp="nav-ver" title="Visão geral da rota" aria-label="Visão geral da rota">' + ICON.fit + '</button>' +
            '<button class="mp-btn" type="button" data-mp="fit" title="Ver o trecho inteiro">' + ICON.fit + '<span class="t">Trecho</span></button>' +
            '<button class="mp-btn" type="button" data-mp="gps" aria-pressed="false" title="Minha posição, ao vivo">' + ICON.gps + '<span class="t">Minha posição</span></button>' +
            (opts.onPhoto ? '<button class="mp-btn" type="button" data-mp="foto" title="Foto com carimbo">' + ICON.cam + '<span class="t">Foto</span></button>' : '') +
            '<button class="mp-btn" type="button" data-mp="kml" title="Baixar KML">' + ICON.kml + '<span class="t">KML</span></button>' +
            (opts.tiles ? '<div class="mp-layers"><button class="mp-btn" type="button" data-mp="bases" aria-expanded="false" aria-haspopup="true" title="Fundo do mapa">' + ICON.layers + '<span class="t mp-base-nome"></span></button>' +
              '<div class="mp-bases" role="group" aria-label="Fundo do mapa" hidden></div></div>' : '') +
            '<button class="mp-btn" type="button" data-mp="fotos" aria-pressed="false" title="Fotos da equipe no mapa" hidden>' + ICON.fotos + '<span class="t">Fotos<span class="t2"> no mapa</span></span></button>' +
            '<button class="mp-btn mp-mais" type="button" data-mp="mais" aria-expanded="false" aria-label="Mais ferramentas do mapa">' + ICON.mais + '</button>' +
          '</div>' +
        '</div>' +
        '<div class="mp-bottom">' +
          '<div class="mp-card mp-live" hidden></div>' +
          '<button class="mp-btn mp-centro" type="button" data-mp="follow" hidden>' + ICON.centro + 'Centralizar</button>' +
          '<div class="mp-card mp-navbot" hidden></div>' +
          '<div class="mp-legend"></div>' +
          '<div class="mp-camadas" role="group" aria-label="OAEs no mapa" hidden></div>' +
          '<div class="mp-chips" role="list" aria-label="Pontos do contrato"></div>' +
        '</div>' +
        '<div class="mp-fcard" role="dialog" aria-label="Fotos deste lugar" hidden></div>' +
      '</div>';
    var root = host.querySelector('.mp');
    function q(sel) { return root.querySelector(sel); }
    // v174: mapa de todos os contratos (a tela inicial em Mapa). opts.geral: { onSel(key), onMove([km0, km1]) }
    var G = opts.geral || null;
    if (G) {
      root.classList.add('mp-geral');
      root.setAttribute('aria-label', 'Mapa de todos os contratos');
      root.insertAdjacentHTML('beforeend', '<div class="mp-dica" aria-hidden="true">Use dois dedos para mover o mapa</div>');
    }

    var map = Lf.map(q('.mp-map'), { zoomControl: false, zoomSnap: 0.25, zoomDelta: 0.5, minZoom: 6, maxZoom: 19, worldCopyJump: false, tap: true });
    // criado fora da página (o mapa de todos, v174), o Leaflet não vê o CSS e põe position:relative no elemento, o que
    // anula o inset:0 (altura zero). O CSS do .mp-map já o posiciona
    if (q('.mp-map').style.position === 'relative') q('.mp-map').style.position = '';
    // anel do mapa só com o foco vindo do teclado: no clique ou toque o Leaflet foca o mapa por script, e :focus-visible também valeria
    (function (el) {
      el.addEventListener('keyup', function (e) { if (e.key === 'Tab' && e.target === el) el.classList.add('mp-tecl'); });
      ['mousedown', 'touchstart', 'blur'].forEach(function (t) { el.addEventListener(t, function () { el.classList.remove('mp-tecl'); }, { passive: true }); });
    })(map.getContainer());
    map.attributionControl.setPrefix(false);
    map.attributionControl.addAttribution('Eixo e km: SNV/DNIT ' + esc(snv.versao));
    Lf.control.zoom({ position: 'bottomright', zoomInTitle: 'Aproximar', zoomOutTitle: 'Afastar' }).addTo(map);
    // v257 (P5): no mapa de todos, fora do celular, a escala vai para a esquerda, longe do zoom
    Lf.control.scale({ imperial: false, position: G && window.matchMedia && window.matchMedia('(min-width:561px)').matches ? 'bottomleft' : 'bottomright', updateWhenIdle: true }).addTo(map);
    if (map._controlContainer) root.appendChild(map._controlContainer);
    map.createPane('mpRoad').style.zIndex = 410;
    map.createPane('mpRota').style.zIndex = 415;
    map.createPane('mpPts').style.zIndex = 420;
    map.createPane('mpCar').style.zIndex = 640;
    // mapa offline por baixo das imagens online (200): aparece no modo Offline e onde as imagens não carregam
    map.createPane('mpBg').style.zIndex = 140;
    map.getPane('mpBg').style.pointerEvents = 'none';
    map.createPane('mpBase').style.zIndex = 150;
    map.createPane('mpBaseLbl').style.zIndex = 160;
    map.getPane('mpBaseLbl').style.pointerEvents = 'none';

    // ---------------- fundo (só no site local; a página online não carrega imagens de outros sites)
    var baseLayer = null, baseKey = 'nenhum';
    function setBase(key) {
      if (key === 'nenhum') key = 'offline';   // versões anteriores guardavam "Sem fundo"
      if (!opts.tiles) key = 'offline';
      if (!BASES[key]) key = 'mapa';
      baseKey = key;
      if (baseLayer) { map.removeLayer(baseLayer); baseLayer = null; }
      if (BASES[key].url) baseLayer = Lf.tileLayer(BASES[key].url, BASES[key].opt).on(REDE_EV).addTo(map);
      pedeRede(0);
      root.classList.toggle('sat', key === 'satelite');
      root.classList.toggle('osm', key === 'mapa' || key === 'offline');
      var g = q('.mp-bases');
      if (g) g.innerHTML = ['mapa', 'satelite', 'offline'].map(function (k) {
        return '<button class="mp-btn" type="button" data-base="' + k + '" aria-pressed="' + (k === key) + '">' + BASES[k].name + '</button>';
      }).join('');
      var nb = q('.mp-base-nome');
      if (nb) nb.textContent = G ? 'Fundo' : BASES[key].name;   // v256: no mapa de todos o botão diz o que é (o nome do fundo escolhido fica na dica)
      var bb = q('[data-mp="bases"]');
      if (bb) bb.title = 'Fundo do mapa: ' + BASES[key].name;
      lsSet(BASE_KEY, key);
    }
    function basesMenu(abrir) {
      var g = q('.mp-bases'), bb = q('[data-mp="bases"]');
      if (!g || !bb) return;
      g.hidden = !abrir;
      bb.setAttribute('aria-expanded', String(!!abrir));
    }
    // ---------------- rede de segurança: com Mapa ou Satélite, a base offline e o fundo saem (as imagens online cobrem tudo
    // e o canvas embaixo era redesenhado à toa) e só voltam quando alguma imagem da vista falha ou demora mais de 1,5 s.
    // Não dá para confiar no navigator.onLine: com sinal fraco ele diz "online" e as imagens não chegam
    var offVis = false, rede = { t: null, q: 0, limpo: 0 };
    var REDE_EV = {
      tileloadstart: function (e) { e.tile._mpIni = Date.now(); e.tile._mpErro = false; pedeRede(100); },
      tileerror: function (e) { e.tile._mpErro = true; pedeRede(0); },
      load: function () { pedeRede(0); }
    };
    function pedeRede(ms) {
      var quando = Date.now() + ms;
      if (rede.t && rede.q <= quando) return;
      clearTimeout(rede.t); rede.q = quando; rede.t = setTimeout(confereRede, ms);
    }
    function confereRede() {
      rede.t = null;
      if (!baseLayer) { mostraOffline(true); return; }
      var falta = 0, espera = 0, agora = Date.now(), tl = baseLayer._tiles || {};
      for (var k in tl) {
        var t = tl[k], el = t.el;
        if (!t.current || !el || el.classList.contains('leaflet-tile-loaded')) continue;
        var idade = agora - (el._mpIni || agora);
        if (el._mpErro || idade >= 1500) falta++; else espera = Math.max(espera, 1500 - idade);
      }
      if (falta) { rede.limpo = 0; mostraOffline(true); }
      else if (espera) rede.limpo = 0;
      else if (offVis) {
        // sai só depois que as imagens novas terminam de aparecer (fade de 0,2 s), para não piscar
        if (!rede.limpo) rede.limpo = agora;
        if (agora - rede.limpo >= 400) mostraOffline(false); else espera = 450 - (agora - rede.limpo);
      }
      if (espera) pedeRede(espera + 50);
    }
    function mostraOffline(on) {
      if (on === offVis) return;
      offVis = on;
      buildOffline();
      syncOffline();
      syncFundo();
    }
    setBase(opts.tiles ? (lsGet(BASE_KEY) || 'mapa') : 'offline');

    // ---------------- fundo: cobertura do solo (MapBiomas) em imagens ao longo do eixo, carregadas conforme a vista; as que
    // ficam longe saem (antes só entravam e, percorrendo o trecho, juntavam até 48 imagens decodificadas)
    var fundo = opts.fundo || window.FUNDO_BR230 || null, bgOn = {};
    function syncFundo() {
      if (!fundo) return;
      var vb = offVis && map.getSize().x ? map.getBounds() : null, perto = vb && vb.pad(0.6), longe = vb && vb.pad(1);
      Object.keys(bgOn).forEach(function (k) {
        if (longe && bgOn[k].getBounds().intersects(longe)) return;
        map.removeLayer(bgOn[k]); delete bgOn[k];
      });
      if (!perto) return;
      fundo.pedacos.forEach(function (p) {
        if (bgOn[p[0]]) return;
        var bb = Lf.latLngBounds([p[1], p[2]], [p[3], p[4]]);
        if (!bb.intersects(perto)) return;
        bgOn[p[0]] = Lf.imageOverlay(p[5] || ((fundo.pasta || 'fundo/') + p[0]), bb, { pane: 'mpBg', interactive: false }).addTo(map);
      });
    }
    if (fundo) {
      map.attributionControl.addAttribution(esc(fundo.atribuicao || 'Cobertura do solo: MapBiomas'));
      map.on('moveend', syncFundo);
    }

    // ---------------- mapa offline: estradas, rios e localidades do OpenStreetMap, conforme o zoom. Montado só na primeira vez
    // que precisa aparecer (base Offline ou imagens online faltando)
    var osm = opts.osm || window.OSM_BR230 || null, off = null;
    // margem do canvas além da tela. Com o mapa girado o quadro já é bem maior que a tela, e com 0,4 o canvas passava do
    // limite do iPhone (16,7 Mpx: a base ficava em branco na rota) e ocupava 70 a 90 MB no Android
    function padOff() { return gira && gira.on ? 0.05 : 0.4; }
    function buildOffline() {
      if (!osm || off || !offVis) return;
      var rend = Lf.canvas({ pane: 'mpBase', padding: padOff() }), groups = {}, placed = {};
      // o Leaflet 1.9.4 cancela o desenho pendente ao tirar o canvas do mapa mas guarda o pedido: na volta nada seria desenhado
      rend.on('remove', function () { rend._redrawRequest = null; });
      function grp(k) { return groups[k] || (groups[k] = Lf.layerGroup()); }
      function line(pts, st, poly) {
        var o = { renderer: rend, interactive: false, pane: 'mpBase' };
        for (var k in st) o[k] = st[k];
        return poly ? Lf.polygon(pts, o) : Lf.polyline(pts, o);
      }
      function label(ll, html, cls, k) {
        Lf.marker(ll, { pane: 'mpBaseLbl', interactive: false, keyboard: false,
          icon: Lf.divIcon({ className: cls, html: html, iconSize: [0, 0] }) }).addTo(grp(k));
      }
      // nome do rio/igarapé no meio do trecho, acompanhando a direção da linha (sem repetir o nome a menos de 10 km / 4 km)
      function riverName(pts, nome, k) {
        var cl = Math.cos(pts[0][0] * Math.PI / 180), cum = [0];
        for (var i = 1; i < pts.length; i++) cum.push(cum[i - 1] + Math.hypot((pts[i][1] - pts[i - 1][1]) * cl, pts[i][0] - pts[i - 1][0]) * 111320);
        var tot = cum[cum.length - 1];
        if (tot < (k === 'nrio' ? 800 : 500)) return;
        var half = tot / 2, j = 1;
        while (j < cum.length - 1 && cum[j] < half) j++;
        var t = (half - cum[j - 1]) / ((cum[j] - cum[j - 1]) || 1);
        var mid = [pts[j - 1][0] + t * (pts[j][0] - pts[j - 1][0]), pts[j - 1][1] + t * (pts[j][1] - pts[j - 1][1])];
        var near = placed[nome] || (placed[nome] = []);
        var gap = k === 'nrio' ? 10000 : 4000;
        for (var n = 0; n < near.length; n++) if (Math.hypot((near[n][1] - mid[1]) * cl, near[n][0] - mid[0]) * 111320 < gap) return;
        near.push(mid);
        var a = Math.max(0, j - 2), z = Math.min(pts.length - 1, j + 1);
        var ang = -Math.atan2(pts[z][0] - pts[a][0], (pts[z][1] - pts[a][1]) * cl) * 180 / Math.PI;
        if (ang > 90) ang -= 180; else if (ang < -90) ang += 180;
        label(mid, '<span style="transform:translate(-50%,-50%) rotate(' + ang.toFixed(0) + 'deg)">' + esc(nome) + '</span>', 'mp-rio ' + k, k);
      }
      (osm.aguas || []).forEach(function (a) { line(decodePl(a[1]), OFF_STYLE.agua, true).addTo(grp('agua')); });
      (osm.rios || []).forEach(function (r) {
        var pts = decodePl(r[2]), k = r[0] === 'rio' ? 'rio' : 'corrego';
        line(pts, OFF_STYLE[k]).addTo(grp(k));
        if (r[1]) riverName(pts, r[1], k === 'rio' ? 'nrio' : 'nigarape');
      });
      (osm.vias || []).forEach(function (v) { line(decodePl(v[4]), OFF_STYLE[v[0]] || OFF_STYLE.vicinal).addTo(grp(v[0])); });
      // só municípios e vilas (povoados, bairros e sítios ficam de fora)
      (osm.lugares || []).forEach(function (l) {
        var k = l[0] === 'city' || l[0] === 'town' ? 'cidade' : l[0] === 'village' ? 'vila' : '';
        if (k) label([l[2], l[3]], '<span>' + esc(l[1]) + '</span>', 'mp-place ' + k, k);
      });
      off = { groups: groups, on: '', rend: rend };
      map.attributionControl.addAttribution(esc(osm.atribuicao || '© colaboradores do OpenStreetMap'));
    }
    function syncOffline() {
      if (!off) return;
      var z = map.getZoom(), want = offVis ? OFF_ORDER.filter(function (k) { return off.groups[k] && z >= OFF_MINZ[k]; }) : [], key = want.join(',');
      if (key === off.on) return;
      // tira tudo e põe de novo na ordem certa (o canvas desenha na ordem em que as camadas entram)
      OFF_ORDER.forEach(function (k) { if (off.groups[k] && map.hasLayer(off.groups[k])) map.removeLayer(off.groups[k]); });
      // escondida, a base solta também o canvas (memória e o redesenho a cada movimento)
      if (!want.length && map.hasLayer(off.rend)) map.removeLayer(off.rend);
      want.forEach(function (k) { off.groups[k].addTo(map); });
      off.on = key;
      if (want.length) pedeArrumar();   // v189: os nomes da base que acabaram de entrar também passam pela arrumação
    }
    map.on('zoomend', syncOffline);

    // ---------------- eixo do SNV inteiro (contexto) e localidades dos segmentos
    var full = snv.linha.map(function (v) { return [v[1], v[0]]; });
    // o nosso trecho da rodovia (opts.trecho: do menor km inicial ao maior km final dos contratos). O arquivo do SNV começa
    // no km 280,2, na ponte do Rio Pucuruí, antes de Novo Repartimento: esse pedaço fica escondido (eixo, marcas de km e
    // localidades), mas o arquivo não muda e a rota do Ao vivo continua passando por ele (pedido de 12/11/2026)
    function trechoEixo() {
      var t = typeof opts.trecho === 'function' ? opts.trecho() : null, a = eixoRef.kmMin, b = eixoRef.kmMax;
      if (t && isFinite(t[0]) && isFinite(t[1]) && t[1] > t[0]) { a = Math.max(a, t[0]); b = Math.min(b, t[1]); }
      return b > a ? [a, b] : [eixoRef.kmMin, eixoRef.kmMax];
    }
    // o eixo do trecho, tracejado fino (contexto), no mapa do contrato e no de todos: branco no satélite, cinza no fundo Mapa.
    // (v176 e v178 o trocaram por linha cheia no mapa de todos; o usuário preferiu o tracejado de antes, 12/11/2026)
    var ctxLinha = Lf.polyline(full, { pane: 'mpRoad', className: 'mp-ctx', weight: 2, interactive: false }).addTo(map), ctxFeito = '';
    function ctxAtualiza() {
      var t = trechoEixo(), chave = t.join(':');
      if (chave === ctxFeito) return;
      ctxFeito = chave;
      ctxLinha.setLatLngs(eixoRef.slice(t[0], t[1]));
      locs.forEach(function (x) {
        var dentro = x.km >= t[0] - 0.05 && x.km <= t[1] + 0.05;
        if (dentro && !locLayer.hasLayer(x.m)) locLayer.addLayer(x.m);
        else if (!dentro && locLayer.hasLayer(x.m)) locLayer.removeLayer(x.m);
      });
    }
    Object.keys(ramais).forEach(function (k) {
      var r = ramais[k];
      if (r && r.linha && r.linha.length > 1) Lf.polyline(r.linha.map(function (v) { return [v[1], v[0]]; }), { pane: 'mpRoad', className: 'mp-ctx', weight: 2, interactive: false }).addTo(map);
    });
    var locLayer = Lf.layerGroup().addTo(map), locs = [];
    var seen = {};
    // o SNV escreve "PONTE S/RIO ANAPÚ" e "P/VITÓRIA DO XINGU": no mapa sai "SOBRE O RIO" e "PARA VITÓRIA" (S/ lia como "sem rio")
    function locNome(t) { return String(t || '').replace(/(^|\s)S\/\s*(?=[A-ZÁ-Ú])/g, '$1SOBRE O ').replace(/(^|[\s(])P\/\s*(?=[A-ZÁ-Ú])/g, '$1PARA '); }
    snv.segmentos.forEach(function (s, i) {
      [[s.kmIni, s.de], [s.kmFim, s.ate]].forEach(function (pair, j) {
        if (j === 0 && i > 0) return;
        var key = pair[0].toFixed(1);
        if (seen[key]) return;
        seen[key] = true;
        var m = Lf.circleMarker(ref.at(pair[0]), { pane: 'mpPts', radius: 4, weight: 2, color: '#FFFFFF', fillColor: '#17201C', fillOpacity: 1 })
          .bindTooltip(esc(locNome(pair[1])) + ' · km ' + km2(pair[0]), { permanent: true, direction: 'left', offset: [-6, 0], className: 'mp-loc' });
        locs.push({ m: m, km: pair[0] });
      });
    });
    ctxAtualiza();

    // ---------------- camadas do contrato
    var ctLayer = Lf.layerGroup().addTo(map), ptsLayer = Lf.layerGroup().addTo(map), lblLayer = Lf.layerGroup(), kmLayer = Lf.layerGroup().addTo(map);
    var range = null, pts = [], lastCid = null, bounds = null, findMarker = null;
    // OAEs a mais (opts.extras: no 424, as da BR-230 não atendidas pelo Proarte): "Proarte" e "Não atendidas" ligam e desligam
    // cada grupo (as duas ligadas = todas). A escolha das não atendidas fica no aparelho; o Proarte volta ligado a cada contrato
    var EX_KEY = 'diagrama-linear.mapa-oaes-fora', camadas = { ct: true, ex: lsGet(EX_KEY) !== '0' };

    function contractRange(c) {
      var a = c.kmIni, b = c.kmFim;
      if (a == null || b == null) {
        var ks = [];
        c.pontos.forEach(function (p) { if (p.kmIni != null) ks.push(p.kmIni); if (p.kmFim != null) ks.push(p.kmFim); });
        if (!ks.length) return null;
        a = Math.min.apply(null, ks) - 2; b = Math.max.apply(null, ks) + 2;
      }
      a = Math.max(ref.kmMin, Math.min(a, b)); b = Math.min(ref.kmMax, Math.max(a, b));
      // kmFimMapa: o mapa para antes do fim do contrato (264: o contorno planejado de Altamira, 624,70 a 642,40, não existe;
      // decisão D-6). As folhas e os dados do contrato continuam com o km do contrato
      if (typeof c.kmFimMapa === 'number' && c.kmFimMapa > a && c.kmFimMapa < b) b = c.kmFimMapa;
      return b > a ? [a, b] : null;
    }

    function popupHtml(p, info) {
      var a = ref.at(p.kmIni), b = ref.at(p.kmFim != null ? p.kmFim : p.kmIni), len = p.kmFim != null ? Math.max(0, p.kmFim - p.kmIni) : null;
      var h = '<div class="mp-pop" style="--c:' + info.color + '">' +
        '<h3>' + esc(p.nome || 'Ponto') + '<span class="tag">' + esc(info.status) + (info.pctText ? ' · ' + esc(info.pctText) : '') + '</span></h3>' +
        '<dl><div><dt>km inicial</dt><dd>' + km2(p.kmIni) + '</dd></div><div><dt>km final</dt><dd>' + (p.kmFim != null ? km2(p.kmFim) : '-') + '</dd></div>' +
        '<div><dt>Extensão</dt><dd>' + (len != null ? nf(len, 2) + ' km' : '-') + '</dd></div></dl>' +
        '<p class="co">Início ' + coordDnit(a) + '<br>Fim ' + coordDnit(b) + '</p>';
      if (info.servs && info.servs.length) {
        h += '<ul>' + info.servs.map(function (s) { return '<li style="--c:' + s.color + '"><span>' + esc(s.label) + '</span><b>' + esc(s.text) + '</b></li>'; }).join('') + '</ul>';
      }
      var curto = len == null || len < 0.2;
      if (opts.gps) {
        h += '<div class="rotas">' + (curto
          ? botaoRota(p.kmIni, p.nome, p.id, 'Rota até aqui')
          : botaoRota(p.kmIni, p.nome + ' (início)', p.id, 'Rota até o início') + botaoRota(p.kmFim, p.nome + ' (fim)', p.id, 'Rota até o fim')) + '</div>';
        h += '<div class="links"><a href="' + routeUrl(a) + '" target="_blank" rel="noopener">Abrir no Google Maps</a></div>';
      } else {
        h += '<div class="links"><a href="' + routeUrl(a) + '" target="_blank" rel="noopener">Rota até o início</a><a href="' + routeUrl(b) + '" target="_blank" rel="noopener">Rota até o fim</a></div>';
      }
      if (opts.onPhoto) h += '<button class="mp-btn mp-pop-foto" type="button" data-mp="foto" data-pid="' + esc(p.id) + '">' + ICON.cam + 'Foto com carimbo</button>';
      if (opts.onOpen) h += '<button class="mp-btn mp-pop-abrir" type="button" data-mp="abrir" data-pid="' + esc(p.id) + '">' + esc(opts.openLabel ? opts.openLabel(p) : 'Abrir') + '</button>';
      h += '</div>';
      return h;
    }

    // OAE a mais (não atendida pelo Proarte): posição pela coordenada da planilha (a travessia de Altamira fica fora do eixo);
    // sem foto nem "Abrir" (não é ponto do contrato). Rota pelo eixo só com km na BR-230; senão, o Google Maps
    function llExtra(p) { return typeof p.lat === 'number' && typeof p.lon === 'number' ? [p.lat, p.lon] : p.kmIni != null ? ref.at(p.kmIni) : null; }
    function popupExtra(p, info) {
      var ll = llExtra(p), km = p.kmIni != null ? 'km ' + km2(p.kmIni) : p.kmLocal != null ? 'km local ' + km2(p.kmLocal) : '-';
      var h = '<div class="mp-pop" style="--c:' + info.color + '">' +
        '<h3>' + esc(p.nome || 'OAE') + '<span class="tag">' + esc(info.status) + '</span></h3>' +
        '<dl><div><dt>Posição</dt><dd>' + esc(km) + '</dd></div><div><dt>Extensão</dt><dd>' + (p.extensao ? nf(p.extensao, 1) + ' m' : '-') + '</dd></div>' +
        '<div><dt>Largura</dt><dd>' + (p.largura ? nf(p.largura, 2) + ' m' : '-') + '</dd></div></dl>' +
        '<p class="co">' + coordDnit(ll) + (p.municipio ? '<br>' + esc(p.municipio) + (p.snv ? ' · SNV ' + esc(p.snv) : '') : '') + '</p>';
      if (info.servs && info.servs.length) h += '<ul>' + info.servs.map(function (s) { return '<li style="--c:' + s.color + '"><span>' + esc(s.label) + '</span><b>' + esc(s.text) + '</b></li>'; }).join('') + '</ul>';
      if (p.obs) h += '<p class="co">' + esc(p.obs) + '</p>';
      if (opts.gps && p.kmIni != null) h += '<div class="rotas">' + botaoRota(p.kmIni, p.nome, '', 'Rota até aqui') + '</div>';
      h += '<div class="links"><a href="' + routeUrl(ll) + '" target="_blank" rel="noopener">' + (opts.gps ? 'Abrir no Google Maps' : 'Rota até aqui') + '</a></div></div>';
      return h;
    }

    // no celular o popup fica mais estreito, para caber entre a margem e a coluna de botões
    function popW() { return Math.max(220, Math.min(300, (root.clientWidth || 400) - 130)); }
    function botaoRota(km, nome, pid, rot) {
      return '<button class="mp-btn" type="button" data-mp="rota" data-km="' + km + '" data-nome="' + esc(nome) + '" data-pid="' + esc(pid || '') + '">' + ICON.rota + esc(rot) + '</button>';
    }
    function kmStep() {
      var lat = map.getCenter().lat, mpp = 156543.03 * Math.cos(lat * Math.PI / 180) / Math.pow(2, map.getZoom());
      var steps = [1, 2, 5, 10, 20, 50, 100];
      for (var i = 0; i < steps.length; i++) if (steps[i] * 1000 / mpp >= 78) return steps[i];
      return 100;
    }
    // marcas de km: só refaz quando o passo ou o trecho mudam, e só cria as que estão perto da vista (as de longe saem). Antes
    // apagava e recriava o contrato inteiro (até 151 rótulos) a cada zoom
    var kmFeito = { chave: '', k: {} };
    function drawKm() {
      var step = range ? kmStep() : 0, chave = range ? step + ':' + range[0] + ':' + range[1] : '';
      if (chave !== kmFeito.chave) { kmLayer.clearLayers(); kmFeito = { chave: chave, k: {} }; }
      if (!range || !map.getSize().x) return;
      var vb = map.getBounds(), perto = vb.pad(0.5), longe = vb.pad(1.5), feitos = kmFeito.k;
      Object.keys(feitos).forEach(function (k) {
        if (longe.contains(feitos[k].getLatLng())) return;
        kmLayer.removeLayer(feitos[k]); delete feitos[k];
      });
      for (var k = Math.ceil(range[0] / step) * step; k <= range[1] + 1e-9; k += step) {
        var id = nf(k, 0), ll = ref.at(k);
        if (feitos[id] || !perto.contains(ll)) continue;
        feitos[id] = Lf.circleMarker(ll, { pane: 'mpRoad', className: 'mp-km', radius: 3, weight: 1.5, fillOpacity: 1, interactive: false })
          .bindTooltip('km ' + id, { permanent: true, direction: 'right', offset: [5, 0], className: 'mp-kml' })
          .addTo(kmLayer);
      }
    }
    function toggleLabels() {
      var on = map.getZoom() >= 11;
      if (on && !map.hasLayer(lblLayer)) lblLayer.addTo(map);
      if (!on && map.hasLayer(lblLayer)) map.removeLayer(lblLayer);
    }
    function toggleLoc() {
      var on = map.getZoom() >= 9;
      if (on && !map.hasLayer(locLayer)) locLayer.addTo(map);
      if (!on && map.hasLayer(locLayer)) map.removeLayer(locLayer);
    }
    function fimPinca() { if (map._mpPinca) { map._mpPinca = false; root.classList.remove('mp-pinca'); giraRotulos(); } }
    map.on('zoomend', function () { toggleLabels(); toggleLoc(); fimPinca(); });
    // o Leaflet sempre manda um moveend depois do zoomend: os km entram aqui, também ao arrastar
    map.on('moveend', function () { fimPinca(); drawKm(); });
    // pinça com dois dedos: os rótulos somem enquanto os dedos mexem (cada quadro reposicionava centenas deles) e voltam no fim
    map.on('zoomstart', function () {
      if (map.touchZoom && map.touchZoom._zooming) { map._mpPinca = true; root.classList.add('mp-pinca'); }
    });
    // rótulos que se encostam: fica o mais importante (nome do ponto, depois localidade, km, cidade e rio) e os que caem
    // embaixo das caixas do mapa (título, busca, botões, pontos de baixo) somem até o mapa mexer de novo
    var arrumaPedido = false;
    var ROT_SEL = ['.mp-gct span', '.mp-gnm span', '.leaflet-tooltip.mp-lbl', '.leaflet-tooltip.mp-loc', '.leaflet-tooltip.mp-kml', '.mp-place span', '.mp-rio span'];
    function caixasFixas() {
      var caixas = Array.prototype.map.call(root.querySelectorAll('.mp-left>*:not([hidden]),.mp-tools>*,.mp-chips,.mp-legend:not([hidden]),.mp-card:not([hidden])' + (G ? ',.leaflet-control-scale,.leaflet-control-zoom' : '')), function (el) { return el.getBoundingClientRect(); })
        .filter(function (r) { return r.width && r.height; });
      // no mapa de todos, os círculos de quantidade ficam por cima dos nomes: o nome que bate num círculo sai
      if (G) Array.prototype.forEach.call(root.querySelectorAll('.mp-ggr b,.mp-gnum b'), function (el) { var r = el.getBoundingClientRect(); if (r.width) caixas.push(r); });
      // as fotos também (v183): a bolinha ou a miniatura, sem a haste
      Array.prototype.forEach.call(root.querySelectorAll('.mp-phb span,.mp-ph i'), function (el) { var r = el.getBoundingClientRect(); if (r.width) caixas.push(r); });
      return caixas;
    }
    function bateEm(r, l) { return l.some(function (o) { return r.left < o.right + 2 && r.right > o.left - 2 && r.top < o.bottom + 2 && r.bottom > o.top - 2; }); }
    function arrumaRotulos() {
      arrumaPedido = false;
      // v189: primeiro mede tudo, depois esconde (antes, mostrar e medir um a um recalculava a página a cada nome)
      var els = [], bx = G ? map.getContainer().getBoundingClientRect() : null;
      // v192: o nome ao lado do número que passaria da borda direita do mapa vai para a esquerda do número
      if (G) {
        var nms = root.querySelectorAll('.mp-gnm span'), vira = [];
        nms.forEach(function (el) { el.style.left = el.getAttribute('data-l') + 'px'; });
        nms.forEach(function (el) { var r = el.getBoundingClientRect(); if (r.width && r.right > bx.right - 6) vira.push([el, r.width]); });
        vira.forEach(function (a) { a[0].style.left = -(a[1] + Number(a[0].getAttribute('data-l'))) + 'px'; });
      }
      ROT_SEL.forEach(function (sel) { root.querySelectorAll(sel).forEach(function (el) { el.style.visibility = ''; els.push(el); }); });
      var vistos = caixasFixas(), some = [];
      els.forEach(function (el) {
        var r = el.getBoundingClientRect();
        if (!r.width) return;
        if (bx && el.parentNode.classList.contains('mp-gnm') && (r.left < bx.left + 2 || r.right > bx.right - 2)) { some.push(el); return; }
        if (bateEm(r, vistos)) some.push(el); else vistos.push(r);
      });
      some.forEach(function (el) { el.style.visibility = 'hidden'; });
    }
    function pedeArrumar() { if (!arrumaPedido) { arrumaPedido = true; requestAnimationFrame(arrumaRotulos); } }
    // v189: e de novo um instante depois de o mapa parar. A arrumação às vezes rodava com os rótulos ainda no lugar do
    // movimento e escondia o que não batia em nada (o nome da OAE sumia de perto)
    var arrumaT = 0;
    // Essa segunda vez só devolve o que foi escondido e agora cabe: lê todas as caixas antes de mexer em alguma (com milhares de
    // fotos, a arrumação inteira de novo pesava a cada parada do mapa)
    function reveRotulos() {
      var esc0 = [];
      ROT_SEL.forEach(function (sel) { root.querySelectorAll(sel).forEach(function (el) { if (el.style.visibility === 'hidden') esc0.push(el); }); });
      if (!esc0.length) return;
      var vistos = caixasFixas(), volta = [];
      ROT_SEL.forEach(function (sel) { root.querySelectorAll(sel).forEach(function (el) { if (el.style.visibility !== 'hidden') { var r = el.getBoundingClientRect(); if (r.width) vistos.push(r); } }); });
      esc0.forEach(function (el) { var r = el.getBoundingClientRect(); if (r.width && !bateEm(r, vistos)) { vistos.push(r); volta.push(el); } });
      volta.forEach(function (el) { el.style.visibility = ''; });
    }
    map.on('moveend', function () { pedeArrumar(); clearTimeout(arrumaT); arrumaT = setTimeout(function () { if (!arrumaPedido) reveRotulos(); }, 400); });
    // v189: ao entrar ou sair da tela cheia (e ao girar o celular) o mapa muda de tamanho sem mover: os rótulos que passaram a
    // se encostar (a cidade de Placas embaixo do "km 910", nas fotos do iPhone) eram deixados como estavam
    map.on('resize', pedeArrumar);

    function render() {
      ctxAtualiza();
      if (G) { gRender(); return; }
      var c = opts.getContract();
      ctLayer.clearLayers(); ptsLayer.clearLayers(); lblLayer.clearLayers();
      pts = [];
      ref = refDe(c); ramalAtivo = ref === eixoRef ? null : c.ramal;
      if (!c) { range = null; drawKm(); q('.mp-t1').textContent = 'Sem contrato'; q('.mp-t2').textContent = ''; q('.mp-title').hidden = false; q('.mp-chips').innerHTML = ''; return; }
      range = contractRange(c);
      q('.mp-t1').textContent = titulo(c);
      q('.mp-t2').textContent = range
        ? 'km ' + (ramalAtivo ? 'local ' : '') + km2(range[0]) + ' a ' + km2(range[1]) + (ramalAtivo ? ' · ' + ramalAtivo : '') + ' · SNV ' + snv.versao
        : c.kmLocal ? 'km próprio (' + (c.ramal || 'ramal') + '): o mapa ainda não desenha esta travessia' : 'Sem km cadastrado';
      // v283: o nome do contrato já está na barra de cima do app; o cartão fica só para avisar que o contrato não tem trecho no mapa
      q('.mp-title').hidden = !!range;
      var bFit = q('[data-mp="fit"]');
      if (bFit) bFit.title = 'Ver o trecho inteiro' + (range ? ': ' + q('.mp-t2').textContent : '');
      if (range) {
        var line = ref.slice(range[0], range[1]);
        Lf.polyline(line, { pane: 'mpRoad', className: 'mp-road-case', weight: 8, interactive: false }).addTo(ctLayer);
        Lf.polyline(line, { pane: 'mpRoad', className: 'mp-road', weight: 4, interactive: false }).addTo(ctLayer);
        bounds = Lf.latLngBounds(line).pad(0.06);
      }
      (c.marcos || []).forEach(function (m) {
        if (m.km == null || m.km < ref.kmMin || m.km > ref.kmMax) return;
        Lf.circleMarker(ref.at(m.km), { pane: 'mpPts', radius: 6, weight: 2, color: '#FFFFFF', fillColor: '#6B4E00', fillOpacity: 1 })
          .bindTooltip(esc(m.nome || 'Marco') + ' · km ' + km2(m.km), { direction: 'top', offset: [0, -6], className: 'mp-lbl' })
          .addTo(ctLayer);
      });
      // as OAEs a mais deste contrato (só no 424) e o que está ligado
      var ex = opts.extras ? opts.extras(c) : null;
      if (!ex || !ex.pontos.length) ex = null;
      if (c.id !== lastCid) camadas.ct = true;
      var verCt = !ex || camadas.ct;
      // conservação: os segmentos não entram no mapa até o passo 2.4 (só a linha do contrato e os marcos)
      var sorted = (c.tipo === 'conserva' || !verCt ? [] : c.pontos).filter(function (p) { return p.kmIni != null; }).sort(function (a, b) { return a.kmIni - b.kmIni; });
      sorted.forEach(function (p) {
        var info = opts.pointInfo(p), kf = p.kmFim != null ? p.kmFim : p.kmIni;
        var line = ref.slice(p.kmIni, kf), mid = ref.at((p.kmIni + kf) / 2);
        var group = Lf.featureGroup().addTo(ptsLayer);
        Lf.polyline(line, { pane: 'mpPts', color: '#FFFFFF', weight: 13, opacity: 0.95, lineCap: 'round', interactive: false }).addTo(group);
        var seg = Lf.polyline(line, { pane: 'mpPts', color: info.color, weight: 9, lineCap: 'round' }).addTo(group);
        [[p.kmIni, 'Início'], [kf, 'Fim']].forEach(function (e) {
          Lf.circleMarker(ref.at(e[0]), { pane: 'mpPts', radius: 5, weight: 2.5, color: info.color, fillColor: '#FFFFFF', fillOpacity: 1 })
            .bindTooltip(esc(p.nome) + ' · ' + e[1] + ' km ' + km2(e[0]), { direction: 'top', offset: [0, -6], className: 'mp-lbl' })
            .addTo(group);
        });
        (p.disp || []).forEach(function (d) {
          if (d.km == null) return;
          Lf.circleMarker(ref.at(d.km), { pane: 'mpPts', radius: 3.5, weight: 1.5, color: '#FFFFFF', fillColor: '#5C6661', fillOpacity: 1 })
            .bindTooltip(esc(d.desc || 'Dispositivo') + ' · km ' + km2(d.km), { direction: 'top', offset: [0, -4], className: 'mp-lbl' })
            .addTo(group);
        });
        seg.bindTooltip(esc(p.nome) + ' · km ' + km2(p.kmIni) + ' a ' + km2(kf), { sticky: true, className: 'mp-lbl' });
        // margens do autoPan: o popup não fica por baixo do título, da busca de km nem da coluna de botões
        group.bindPopup(function () { return popupHtml(p, opts.pointInfo(p)); }, { maxWidth: popW(), autoPanPaddingTopLeft: [12, 116], autoPanPaddingBottomRight: [64, 70] });
        Lf.marker(mid, { opacity: 0, interactive: false, keyboard: false, icon: Lf.divIcon({ className: '', iconSize: [0, 0] }) })
          .bindTooltip(esc(p.nome), { permanent: true, direction: 'top', offset: [0, -8], className: 'mp-lbl' })
          .addTo(lblLayer);
        pts.push({ p: p, info: info, group: group, kf: kf });
      });
      if (ex && camadas.ex) ex.pontos.forEach(function (p) {
        var ll = llExtra(p);
        if (!ll) return;
        var info = ex.info(p), group = Lf.featureGroup().addTo(ptsLayer);
        // losango: a OAE não é do contrato (as do contrato são trechos na cor da situação)
        Lf.marker(ll, { pane: 'mpPts', keyboard: false, icon: Lf.divIcon({ className: 'mp-exm', html: '<i style="--c:' + info.color + '"></i>', iconSize: [18, 18] }) })
          .bindTooltip(esc(p.nome) + ' · ' + esc(info.status), { direction: 'top', offset: [0, -8], className: 'mp-lbl' })
          .addTo(group);
        group.bindPopup(function () { return popupExtra(p, ex.info(p)); }, { maxWidth: popW(), autoPanPaddingTopLeft: [12, 116], autoPanPaddingBottomRight: [64, 70] });
        Lf.marker(ll, { opacity: 0, interactive: false, keyboard: false, icon: Lf.divIcon({ className: '', iconSize: [0, 0] }) })
          .bindTooltip(esc(p.nome), { permanent: true, direction: 'top', offset: [0, -10], className: 'mp-lbl' })
          .addTo(lblLayer);
        pts.push({ p: p, info: info, group: group, kf: p.kmFim != null ? p.kmFim : p.kmIni, ex: true });
      });
      // as duas listas juntas, pelo km (a travessia de Altamira, sem km no eixo, pelo km de onde ela sai)
      if (ex) pts.sort(function (a, b) { return kmOrd(a) - kmOrd(b); });
      renderCamadas(ex, c);
      renderChips();
      renderLegend();
      if (c.id !== lastCid) {
        // outro contrato: a marca do km procurado no contrato anterior sai
        lastCid = c.id;
        if (findMarker) { map.removeLayer(findMarker); findMarker = null; }
        fit();
      }
      drawKm();
      toggleLabels();
      if (live.loc) updateLive();
      pedeArrumar();
      fotosSync(c);
    }

    function kmOrd(x) { return x.p.kmIni != null ? x.p.kmIni : x.p.kmDesenho != null ? x.p.kmDesenho : 0; }
    // [Proarte · 36] [Não atendidas · 26]: só no contrato com OAEs a mais
    function renderCamadas(ex, c) {
      var el = q('.mp-camadas');
      el.hidden = !ex;
      if (!ex) { el.innerHTML = ''; return; }
      var nCt = c.pontos.filter(function (p) { return p.kmIni != null; }).length;
      el.innerHTML = [['ct', nomes.nome(c) || 'Contrato', nCt, ex.corCt || '#2B5797'], ['ex', ex.nome || 'Não atendidas', ex.pontos.length, ex.cor || '#7A3E9D']].map(function (k) {
        return '<button class="mp-cam" type="button" data-mp="cam" data-k="' + k[0] + '" aria-pressed="' + !!camadas[k[0]] + '" style="--c:' + k[3] + '"><i></i>' + esc(k[1]) + ' <small>' + k[2] + '</small></button>';
      }).join('');
    }
    function renderChips() {
      q('.mp-chips').innerHTML = pts.map(function (x, i) {
        var km = x.p.kmIni != null ? km2(x.p.kmIni) : x.p.kmLocal != null ? 'local ' + km2(x.p.kmLocal) : '';
        return '<button class="mp-chip' + (x.ex ? ' ex' : '') + '" type="button" role="listitem" data-i="' + i + '" style="--c:' + x.info.color + '" title="' + esc(x.p.nome + (x.ex ? ' · ' + x.info.status : ' · km ' + km2(x.p.kmIni) + ' a ' + km2(x.kf))) + '"><i></i>' + esc(x.p.nome) + ' <small>' + km + '</small></button>';
      }).join('');
    }
    function renderLegend() {
      var seenSt = {}, items = [];
      pts.forEach(function (x) { if (!seenSt[x.info.status]) { seenSt[x.info.status] = true; items.push(x.info); } });
      q('.mp-legend').innerHTML = items.map(function (i) { return '<span style="--c:' + i.color + '"><i></i>' + esc(i.status) + '</span>'; }).join('');
      q('.mp-legend').hidden = !items.length;
    }

    // ---------------- mapa de todos os contratos (v174, opts.geral: a tela inicial em Mapa). Itens e trechos vêm da visão geral
    // (visao.js) já filtrados, pelo geral(d); o toque num item chama G.onSel e a visão abre o cartão de sempre. O trecho de cada
    // contrato fica ao lado da rodovia, deslocado em pixels (refeito a cada zoom): lado 1 os pontos críticos, -1 a conservação,
    // -2 a sinalização, 0 (no eixo) as OAEs. Itens próximos na tela viram um círculo com a quantidade, como nas raias.
    // d: { itens: [{ key, c, p, km, kf, cor, neutro, st, peso, oae, apag, lado, nome, tip, num, nomeN }], cts: [{ c, f, lado, trilho, rot, cor }], sel, leg, ident }
    // v192: ident (poucos contratos de pontos escolhidos): os itens com num ganham o número, em qualquer régua (gNumeros)
    var gd = { itens: [], cts: [], sel: null, leg: [] }, gLayer = null, gRend = null, gJan = null, gRaf = 0, gArrasto = null, GLADO = 15, gAlvos = [], gCtSel = null;
    function gNum(v) { var n = Number(v); return v != null && v !== '' && isFinite(n) ? n : null; }
    // o 731 (km próprio) vai pelo ramal da travessia, com o km local; os outros pelo eixo, com o km do desenho (x.km)
    function gKm(x) {
      var r = refDe(x.c);
      if (r === eixoRef) return { r: r, a: x.km, b: x.kf };
      var a = gNum(x.p.kmIni), b = gNum(x.p.kmFim);
      return { r: r, a: a, b: b == null ? a : b };
    }
    function gLinha(x) {
      var p = x.p;
      if (p.kmIni == null && typeof p.lat === 'number' && typeof p.lon === 'number') return [[p.lat, p.lon]];
      var k = gKm(x);
      if (k.a == null || k.a < k.r.kmMin - 0.5 || k.a > k.r.kmMax + 0.5) return null;
      return k.b == null || Math.abs(k.b - k.a) < 1e-6 ? [k.r.at(k.a)] : k.r.slice(k.a, k.b);
    }
    // a linha deslocada d px para o lado (perpendicular, no zoom da tela). Um ponto só: a direção vem da rodovia em volta (viz)
    function gDesl(lls, d, viz) {
      if (!d) return lls;
      var z = map.getZoom(), pp = lls.map(function (ll) { return map.project(ll, z); }), dir = null;
      // de longe a rodovia tem vértices a menos de 1 px: o deslocamento de cada um fazia zigue-zague nas curvas
      if (pp.length > 2) pp = Lf.LineUtil.simplify(pp, z < 10 ? 2 : 1);
      if (pp.length < 2 && viz) { var va = map.project(viz[0], z), vb2 = map.project(viz[1], z); dir = [vb2.x - va.x, vb2.y - va.y]; }
      return pp.map(function (pt, i) {
        var dx, dy;
        if (dir) { dx = dir[0]; dy = dir[1]; }
        else { var a = pp[Math.max(0, i - 1)], b = pp[Math.min(pp.length - 1, i + 1)]; dx = b.x - a.x; dy = b.y - a.y; }
        var l = Math.sqrt(dx * dx + dy * dy) || 1;
        return map.unproject([pt.x - dy / l * d, pt.y + dx / l * d], z);
      });
    }
    function gViz(x) { var k = gKm(x), m = k.a == null ? null : (k.a + (k.b == null ? k.a : k.b)) / 2; return m == null ? null : [k.r.at(m - 0.15), k.r.at(m + 0.15)]; }
    function gPede() { if (!gRaf) gRaf = requestAnimationFrame(gDesenha); }
    function gDesenha() {
      gRaf = 0;
      if (!G) return;
      if (!gLayer) { gRend = Lf.canvas({ pane: 'mpPts', padding: 0.3, tolerance: 8 }); gLayer = Lf.layerGroup().addTo(map); }
      gLayer.clearLayers(); lblLayer.clearLayers(); gAlvos = [];
      if (!map.getSize().x) return;
      var z = map.getZoom(), vb = map.getBounds().pad(0.25), comNome = z >= 12, juntar = z < 17;
      // de longe (a rodovia inteira) tudo fica mais fino e mais perto da rodovia, sem a borda branca, e junta mais; de perto,
      // como antes (pedido de 12/11/2026: "muito aberto ficou muito grosseiro")
      var longe = z < 9.5, medio = !longe && z < 12;
      GLADO = longe ? 7 : medio ? 11 : 15;
      var enc = longe ? 22 : 16, cadeia = longe ? 4 : 3, wLin = longe ? 3 : medio ? 4.5 : 6, wBorda = longe ? 0 : medio ? 7 : 10;
      // a linha de cada contrato (pedido de 12/11/2026): um traço só, do km inicial ao final, na cor do contrato, sem corte nos
      // segmentos nem nos pontos. A situação de cada item fica num ponto ao lado da linha, só de perto (zoom 12 em diante)
      var wCt = longe ? 3.5 : medio ? 5 : 6, wCtB = longe ? 6 : medio ? 8 : 10, perto = !longe && !medio;
      root.classList.toggle('mp-glonge', longe);
      // o canvas desenha na ordem em que as linhas entram no mapa: primeiro as bordas, depois as cores e por fim as pontas
      function fila() { return { l: [], addLayer: function (x) { this.l.push(x); } }; }
      var bordas = fila(), cores = fila(), barras = fila(), pontas = fila(), corCt = {};
      gd.cts.forEach(function (k) { corCt[k.c.id] = k.cor; });
      // o toque na linha que cai perto de um ponto (o ponto fica a uns 14 px dela) é do ponto
      // v188 (pedido de 13/11/2026): o toque na linha ou no nome do contrato seleciona o contrato inteiro (contornado) e abre o
      // cartão dele. Os segmentos da conservação e da sinalização são divisão nossa, não do contrato: o toque não abre mais um só
      function ctClique(k) { return function (e) { if (e && e.originalEvent) Lf.DomEvent.stop(e.originalEvent); if (gAlvoToque(e)) return; gCtCartao(k, e.latlng); }; }
      var ctSelLinha = null, ctSelK = null;
      // trechos dos contratos: pontos críticos (1), conservação (-1) e a sinalização (-2, cinza fino tracejado)
      gd.cts.forEach(function (k) {
        if (!k.trilho || !k.f || !k.lado) return;
        var r = refDe(k.c), a = r === eixoRef ? k.f[0] : gNum(k.c.kmIni), b = r === eixoRef ? k.f[1] : gNum(k.c.kmFim);
        if (a == null || b == null) return;
        var raw = r.slice(a, b), line = gDesl(raw, k.lado * GLADO), cor = k.cor || '#3B4540', tipC = k.nome || k.rot;
        if (gCtSel && k.c.id === gCtSel) { ctSelLinha = line; ctSelK = k; }
        if (k.lado === -2) {
          Lf.polyline(line, { renderer: gRend, color: cor, weight: longe ? 1.5 : 2, opacity: 0.85, dashArray: longe ? '3 3' : '5 4', bubblingMouseEvents: false })
            .bindTooltip(esc(tipC), { sticky: true, className: 'mp-lbl' }).on('click', ctClique(k)).addTo(bordas);
        } else {
          // v192: no modo de identificação a linha dos pontos críticos fica fina e clara (o 267 tem 130 km de linha para 3 pontos);
          // o trecho de cada ponto vai por cima, na cor da situação
          var fraca = gd.ident && k.lado > 0;
          Lf.polyline(line, { renderer: gRend, color: '#FFFFFF', weight: fraca ? wCt : wCtB, opacity: k.apag ? 0.4 : fraca ? 0.6 : 0.9, lineCap: 'butt', interactive: false }).addTo(bordas);
          Lf.polyline(line, { renderer: gRend, color: cor, weight: fraca ? Math.max(2, wCt - 2.5) : wCt, opacity: k.apag ? 0.35 : fraca ? 0.5 : 1, lineCap: 'butt', bubblingMouseEvents: false })
            .bindTooltip(esc(tipC), { sticky: true, className: 'mp-lbl' }).on('click', ctClique(k)).addTo(cores);
          [line[0], line[line.length - 1]].forEach(function (ll) {
            Lf.circleMarker(ll, { renderer: gRend, radius: longe ? 3 : medio ? 4 : 5, weight: 2, color: cor, fillColor: '#FFFFFF', fillOpacity: 1, interactive: false }).addTo(pontas);
          });
        }
        // nome do contrato no meio do pedaço que está na tela, por fora do trilho
        var dentro = [];
        raw.forEach(function (ll, i) { if (vb.contains(ll)) dentro.push(i); });
        var i = dentro.length ? dentro[dentro.length >> 1] : raw.length >> 1;
        var em = gDesl(raw.slice(Math.max(0, i - 1), i + 2), k.lado * GLADO + (k.lado > 0 ? 1 : -1) * (longe ? 13 : perto ? 30 : 17)), ll = em[Math.min(em.length - 1, i > 0 ? 1 : 0)];
        // zIndexOffset: o Leaflet dá aos marcadores o z-index da posição na tela, negativo no alto do mapa, e aí o canvas das
        // linhas ficava por cima do nome e pegava o toque
        Lf.marker(ll, { pane: 'mpPts', keyboard: false, title: tipC, zIndexOffset: 100000, icon: Lf.divIcon({ className: 'mp-gct', html: '<span style="--c:' + cor + '" data-ct="' + esc(k.c.id) + '">' + esc(k.rot) + '</span>', iconSize: [0, 0] }) })
          .on('click', (function (ll2) { return function (e) { if (e && e.originalEvent) Lf.DomEvent.stop(e.originalEvent); gCtCartao(k, ll2); }; })(ll)).addTo(gLayer);
      });
      // itens por lado, em ordem de km; perto demais na tela (enc px) viram um círculo
      var lados = {}, selIt = null;
      gd.itens.forEach(function (x) {
        // itens dos contratos com linha: de longe não aparecem (a linha é o contrato); o do cartão aberto aparece sempre
        if (x.lado && !perto && x.key !== gd.sel && x.num == null) return;
        var ll = gLinha(x);
        if (!ll) return;
        var pp = ll.map(function (l) { return map.project(l, z); }), len = 0;
        for (var i = 1; i < pp.length; i++) len += pp[i].distanceTo(pp[i - 1]);
        var it = { x: x, ll: ll, len: len, pm: pp[pp.length >> 1], ord: x.km + x.kf };
        if (x.key === gd.sel) selIt = it;
        // v186 (pedido de 13/11/2026): conservação e sinalização sem ponto. O ponto vazado no meio do segmento não dizia nada
        // que a linha não diga; o toque na linha seleciona o contrato inteiro (v188)
        // v195: semPto (visão) também tira o ponto do segmento sem NC no modo NC
        if ((x.neutro || x.semPto) && x.lado < 0) return;
        (lados[x.lado || 0] = lados[x.lado || 0] || []).push(it);
      });
      function clique(x) { return function (e) { if (e && e.originalEvent) Lf.DomEvent.stop(e.originalEvent); if (gCtSel) { gCtSel = null; map.closePopup(); } if (G.onSel) G.onSel(x.key); }; }
      function noLado(ll, it, d) { return d ? gDesl(ll, d, ll.length < 2 ? gViz(it.x) : null) : ll; }
      // o nome do item, de perto. v189 (pedido de 13/11/2026): o da OAE (no eixo) só bem perto (zoom 15, a régua de 300 m), por
      // fora das linhas dos contratos e com um fio até ela; do zoom 16 em diante (régua de 200 m a 100 m) com a extensão
      function nomeIt(pt, x, kl, dy) {
        if (!comNome || !x.nome || !vb.contains(pt)) return;
        var oaeN = !Number(kl) && x.oae;
        if (oaeN && z < 15) return;
        var txt = x.nome, abaixo = Number(kl) < 0, off = abaixo ? dy : -dy, cls = 'mp-lbl';
        if (oaeN) {
          off = -(GLADO + wCtB / 2 + 18); cls = 'mp-lbl mp-lbl-oae';
          var m = Number(x.p.extensao) || (x.kf - x.km) * 1000;
          if (z >= 15.5 && m > 0.5) txt += ' · ' + nf(m, m < 100 ? 1 : 0) + ' m';
        }
        Lf.marker(pt, { opacity: 0, interactive: false, keyboard: false, icon: Lf.divIcon({ className: '', iconSize: [0, 0] }) })
          .bindTooltip(esc(txt), { permanent: true, direction: abaixo ? 'bottom' : 'top', offset: [0, off], className: cls }).addTo(lblLayer);
      }
      // v192: largura do círculo do número (para juntar os que encostam) e o texto escuro nas cores claras
      function numW(t) { return Math.max(22, 12 + String(t).length * (longe ? 6 : 6.6)); }
      function corClara(c) {
        var m = /^#?([0-9a-f]{6})$/i.exec(String(c || ''));
        if (!m) return false;
        var n = parseInt(m[1], 16), r = n >> 16 & 255, g = n >> 8 & 255, b = n & 255;
        return 0.299 * r + 0.587 * g + 0.114 * b > 165;
      }
      // os itens numerados de um lado: os que se encostam na tela viram um círculo só ("15–18"), com os nomes ao lado
      function gNumeros(kl, arr, d) {
        var lado = Number(kl), dN = lado ? d + (lado > 0 ? 5 : -5) : 0, gs = [];
        arr.forEach(function (it) {
          var x = it.x, w = numW(x.num), u = gs[gs.length - 1], s = x.key === gd.sel;
          // o trecho de cada ponto crítico, por cima da linha clara do contrato
          if (lado > 0 && it.ll.length > 1) {
            var lb = gDesl(it.ll, lado * GLADO);
            Lf.polyline(lb, { renderer: gRend, color: '#FFFFFF', weight: wCt + 6, opacity: x.apag ? 0.4 : 1, lineCap: 'butt', interactive: false }).addTo(barras);
            Lf.polyline(lb, { renderer: gRend, color: x.cor, weight: wCt + 2, opacity: x.apag ? 0.35 : 1, lineCap: 'butt', bubblingMouseEvents: false })
              .bindTooltip(esc(x.tip || x.nome || ''), { sticky: true, className: 'mp-lbl' }).on('click', clique(x)).addTo(barras);
          }
          // OAE comprida (mais de 5 px na tela): a linha dela no eixo, como antes
          if (!lado && it.len >= 5) {
            if (wBorda) Lf.polyline(it.ll, { renderer: gRend, color: '#FFFFFF', weight: wBorda, opacity: 0.95, lineCap: 'round', interactive: false }).addTo(bordas);
            Lf.polyline(it.ll, { renderer: gRend, color: x.neutro ? corCt[x.c.id] || x.cor : x.cor, weight: s ? wLin + 2 : wLin, opacity: x.apag ? 0.3 : 1, lineCap: 'round', bubblingMouseEvents: false })
              .bindTooltip(esc(x.tip || x.nome || ''), { sticky: true, className: 'mp-lbl' }).on('click', clique(x)).addTo(cores);
          }
          if (u && !s && !u.sel && juntar && it.pm.distanceTo(u.ult) < (u.w + w) / 2 + 4 && it.pm.distanceTo(u.ini) < 75) {
            // v224: itens de contratos diferentes no mesmo grupo (Proarte 424 e OAEs sem Proarte, cada um com a sua numeração):
            // em vez de "6–1", quantos são ("4 OAEs"), em cinza
            u.l.push(it); u.ult = it.pm; if (x.c !== u.l[0].x.c) u.mix = true;
            u.w = numW(u.mix ? u.l.length + (lado ? ' pontos' : ' OAEs') : u.l[0].x.num + '–' + x.num); return;
          }
          gs.push({ l: [it], ini: it.pm, ult: it.pm, w: w, sel: s });
        });
        gs.forEach(function (g) {
          var it = g.l[0], x = it.x, n = g.l.length, ult = g.l[n - 1].x, sx = 0, sy = 0, pior = null;
          g.l.forEach(function (y) { sx += y.pm.x; sy += y.pm.y; if (!pior || (y.x.peso || 0) > (pior.x.peso || 0)) pior = y; });
          var cen = n > 1 ? map.unproject([sx / n, sy / n], z) : it.ll[it.ll.length >> 1], pt = noLado([cen], it, dN)[0];
          if (!vb.contains(pt)) return;
          // OAE: a cor do contrato (no modo NC, a da situação); ponto crítico: a situação (a pior do grupo)
          var cor = g.mix ? '#59615D' : pior.x.neutro ? corCt[pior.x.c.id] || pior.x.cor : pior.x.cor;
          var txt = n > 1 ? (g.mix ? n + (lado ? ' pontos' : ' OAEs') : x.num + '–' + ult.num) : String(x.num);
          var nomes = g.l.map(function (y) { return y.x.nomeN; }).filter(Boolean);
          var tip = n > 1 ? n + ' itens: ' + g.l.map(function (y) { return y.x.num + (y.x.nomeN ? ' ' + y.x.nomeN : ''); }).join(', ') + '. Toque para aproximar' : (x.num + ' · ' + (x.tip || x.nome || ''));
          var f = n > 1 ? function (e) {
            if (e && e.originalEvent) Lf.DomEvent.stop(e.originalEvent);
            var bb = Lf.latLngBounds([]);
            g.l.forEach(function (y) { y.ll.forEach(function (l) { bb.extend(l); }); });
            map.fitBounds(bb.pad(0.3), { maxZoom: Math.min(18, Math.max(z + 2, 14)), animate: !reduced(), padding: [40, 40] });
          } : clique(x);
          gAlvos.push({ ll: pt, f: f });
          Lf.marker(pt, { pane: 'mpPts', keyboard: true, title: tip, alt: tip, zIndexOffset: g.sel ? 200000 : 150000,
            icon: Lf.divIcon({ className: 'mp-gnum' + (x.apag && n === 1 ? ' apag' : ''), html: '<b class="' + (corClara(cor) ? 'cl' : '') + (g.sel ? ' sel' : '') + '" style="--c:' + cor + '" data-key="' + esc(x.key) + '" data-n="' + n + '">' + esc(txt) + '</b>', iconSize: [0, 0] }) })
            .on('click', f).addTo(gLayer);
          // o nome ao lado, quando não bate em outro número nem em outro nome (arrumaRotulos); até 4 nomes no grupo
          if (!nomes.length) return;
          var tN = nomes.length <= 4 ? nomes.join(' · ') : nomes[0] + ' … ' + nomes[nomes.length - 1];
          Lf.marker(pt, { pane: 'mpPts', keyboard: false, zIndexOffset: 120000,
            icon: Lf.divIcon({ className: 'mp-gnm', html: '<span data-l="' + Math.round(numW(txt) / 2 + 4) + '" style="left:' + Math.round(numW(txt) / 2 + 4) + 'px">' + esc(tN) + '</span>', iconSize: [0, 0] }) })
            .on('click', f).addTo(gLayer);
        });
      }
      // o ponto do item fica ao lado da linha do contrato, por fora (sem tocar no traço)
      function dItem(kl) { var n = Number(kl); return n ? n * GLADO + (n > 0 ? 1 : -1) * (wCtB / 2 + 9) : 0; }
      Object.keys(lados).forEach(function (kl) {
        var d = dItem(kl), arr = lados[kl].sort(function (a, b) { return a.ord - b.ord; }), gs = [];
        var arrN = arr.filter(function (it) { return it.x.num != null; });
        if (arrN.length) { gNumeros(kl, arrN, d); arr = arr.filter(function (it) { return it.x.num == null; }); }
        arr.forEach(function (it) {
          // itens de contrato com linha são sempre um ponto (no meio do item); só as OAEs (no eixo) longas viram linha
          var longo = !Number(kl) && it.len >= 5;
          if (longo || !juntar || it.x.key === gd.sel) { gs.push({ t: longo ? 'linha' : 'simb', l: [it], fixo: true }); return; }
          var u = gs[gs.length - 1];
          if (u && !u.fixo && it.pm.distanceTo(u.ult) < enc && it.pm.distanceTo(u.ini) < cadeia * enc) { u.t = 'grupo'; u.l.push(it); u.ult = it.pm; return; }
          gs.push({ t: 'simb', l: [it], ini: it.pm, ult: it.pm });
        });
        gs.forEach(function (g) {
          var it = g.l[0], x = it.x;
          if (g.t === 'grupo') {
            var pior = null, sx = 0, sy = 0;
            g.l.forEach(function (y) { sx += y.pm.x; sy += y.pm.y; if (!pior || (y.x.peso || 0) > (pior.x.peso || 0)) pior = y; });
            var cen = map.unproject([sx / g.l.length, sy / g.l.length], z), ll = noLado([cen], it, d)[0];
            var tip = g.l.length + ' itens entre km ' + nf(g.l[0].x.km, 1) + ' e ' + nf(g.l[g.l.length - 1].x.kf, 1) + ': toque para aproximar';
            var abreG = function () {
              var bb = Lf.latLngBounds([]);
              g.l.forEach(function (y) { y.ll.forEach(function (l) { bb.extend(l); }); });
              map.fitBounds(bb.pad(0.3), { maxZoom: Math.min(18, Math.max(z + 2, 13)), animate: !reduced(), padding: [40, 40] });
            };
            gAlvos.push({ ll: ll, f: abreG });
            Lf.marker(ll, { pane: 'mpPts', keyboard: true, title: tip, alt: tip,
              icon: Lf.divIcon({ className: 'mp-ggr', html: '<b style="--c:' + ((pior.x.peso || 0) >= 2 ? pior.x.cor : '#3B4540') + '">' + g.l.length + '</b>', iconSize: [34, 34] }) })
              .on('click', abreG).addTo(gLayer);
            return;
          }
          var tipI = x.tip || x.nome || '';
          if (g.t === 'linha') {
            var line = noLado(it.ll, it, d);
            if (wBorda) Lf.polyline(line, { renderer: gRend, color: '#FFFFFF', weight: wBorda, opacity: x.apag ? 0.4 : 0.95, lineCap: 'round', interactive: false }).addTo(bordas);
            Lf.polyline(line, { renderer: gRend, color: x.cor, weight: x.key === gd.sel ? wLin + 2 : wLin, opacity: x.apag ? 0.3 : 1, lineCap: longe ? 'butt' : 'round', bubblingMouseEvents: false })
              .bindTooltip(esc(tipI), { sticky: true, className: 'mp-lbl' }).on('click', clique(x)).addTo(cores);
            nomeIt(line[line.length >> 1], x, kl, 8);
            return;
          }
          var pt = noLado([it.ll[it.ll.length >> 1]], it, d)[0];
          gAlvos.push({ ll: pt, f: clique(x) });
          Lf.marker(pt, { pane: 'mpPts', keyboard: true, title: tipI, alt: tipI,
            icon: Lf.divIcon({ className: 'mp-gsm' + (x.oae ? ' oae' : Number(kl) ? ' pt' : '') + (x.neutro ? ' neu' : '') + (x.apag ? ' apag' : ''), html: '<i style="--c:' + x.cor + '"></i>', iconSize: [24, 24] }) })
            .on('click', clique(x)).addTo(gLayer);
          nomeIt(pt, x, kl, 9);
        });
      });
      bordas.l.forEach(function (x) { x.addTo(gLayer); });
      cores.l.forEach(function (x) { x.addTo(gLayer); });
      barras.l.forEach(function (x) { x.addTo(gLayer); });
      pontas.l.forEach(function (x) { x.addTo(gLayer); });
      // v188: o contrato selecionado (toque na linha ou no nome) fica contornado inteiro, como o trecho do item aberto
      if (ctSelLinha) {
        var wK = ctSelK.lado === -2 ? 2 : wCt;
        Lf.polyline(ctSelLinha, { renderer: gRend, color: '#FFFFFF', weight: wK + 13, opacity: 1, lineCap: 'round', interactive: false }).addTo(gLayer);
        Lf.polyline(ctSelLinha, { renderer: gRend, color: '#1D4F91', weight: wK + 8, opacity: 1, lineCap: 'round', interactive: false }).addTo(gLayer);
        Lf.polyline(ctSelLinha, { renderer: gRend, color: ctSelK.cor || '#3B4540', weight: wK + 1, opacity: 1, lineCap: 'round', interactive: false }).addTo(gLayer);
        root.setAttribute('data-sel-ct', gCtSel);
      } else root.removeAttribute('data-sel-ct');
      // o item do cartão aberto (v187, pedido de 13/11/2026): o trecho dele contornado em azul. Ponto crítico, conservação e
      // sinalização na linha do contrato; OAE no eixo. Trecho curto demais na tela (menos de 12 px) ou sem km final: o anel
      if (selIt) {
        var xs = selIt.x, ladoS = xs.lado || 0;
        if (selIt.ll.length > 1 && selIt.len >= 12) {
          var kS = ladoS ? gd.cts.filter(function (k) { return k.c === xs.c || k.c.id === xs.c.id; })[0] : null;
          var lSg = ladoS ? gDesl(selIt.ll, ladoS * GLADO) : selIt.ll, corS = ladoS && kS && kS.cor ? kS.cor : xs.cor;
          var wS = ladoS ? wCt : wLin;
          Lf.polyline(lSg, { renderer: gRend, color: '#FFFFFF', weight: wS + 13, opacity: 1, lineCap: 'round', interactive: false }).addTo(gLayer);
          Lf.polyline(lSg, { renderer: gRend, color: '#1D4F91', weight: wS + 8, opacity: 1, lineCap: 'round', interactive: false }).addTo(gLayer);
          Lf.polyline(lSg, { renderer: gRend, color: corS, weight: wS + 1, opacity: 1, lineCap: 'round', interactive: false }).addTo(gLayer);
          // o meio do trecho, sem desenho: o enquadrar do celular e os roteiros acham o item por ele
          Lf.marker(lSg[lSg.length >> 1], { pane: 'mpGsel', interactive: false, keyboard: false, icon: Lf.divIcon({ className: 'mp-gsel mp-gsel-tr', html: '<i></i>', iconSize: [0, 0] }) }).addTo(gLayer);
          root.setAttribute('data-sel', 'trecho');
        } else {
          // sem ponto (conservação e sinalização): o anel fica na própria linha do contrato
          var dS = (xs.neutro || xs.semPto) && ladoS < 0 ? ladoS * GLADO : dItem(ladoS) + (xs.num != null && ladoS ? (ladoS > 0 ? 5 : -5) : 0), lS = noLado(selIt.ll, selIt, dS), cS = ladoS ? noLado([selIt.ll[selIt.ll.length >> 1]], selIt, dS)[0] : lS[lS.length >> 1];
          Lf.marker(cS, { pane: 'mpGsel', interactive: false, keyboard: false, icon: Lf.divIcon({ className: 'mp-gsel', html: '<i></i>', iconSize: [0, 0] }) }).addTo(gLayer);
          root.setAttribute('data-sel', 'anel');
        }
      } else root.removeAttribute('data-sel');
      // quantos itens e contratos estão no mapa (os roteiros de teste leem daqui; as linhas ficam no canvas, fora do DOM)
      root.setAttribute('data-itens', String(gd.itens.length));
      root.setAttribute('data-cts', String(gd.cts.length));
      toggleLabels();
      pedeArrumar();
    }
    // v185: o toque que não acertou nenhum ponto vai para o ponto (ou grupo) mais perto, até 24 px com o dedo e 12 px com o mouse
    function gAlvoToque(e) {
      if (!G || !gAlvos.length || !e || !e.containerPoint) return false;
      var dedo = !e.originalEvent || e.originalEvent.pointerType !== 'mouse' && !(window.matchMedia && matchMedia('(hover:hover) and (pointer:fine)').matches);
      var r = dedo ? 24 : 12, m = null, dm = r + 1;
      gAlvos.forEach(function (a) { var dd = map.latLngToContainerPoint(a.ll).distanceTo(e.containerPoint); if (dd < dm) { dm = dd; m = a; } });
      if (!m) return false;
      m.f(e);
      return true;
    }
    // toque na linha de um contrato: o cartão dele, com Abrir o contrato (G.onCt) e Enquadrar
    function gCtCartao(k, ll) {
      // v194: um cartão por vez: o do contrato fecha a folha do item aberto na visão (antes ficavam os dois, de contratos diferentes)
      if (G.onCtCartao) G.onCtCartao(k.c.id);
      var c = k.c, n = (c.pontos || []).length, cor = k.cor || '#3B4540', id = esc(c.id), nome = (nomes.nome && nomes.nome(c)) || k.rot;
      var o2 = n === 1 ? ' ponto' : ' pontos';
      var html = '<div class="mp-pop mp-gpop" style="--c:' + cor + '"><h3>' + esc(nome) + '</h3>' +
        '<p>' + (c.numero ? esc(c.numero) + ' · ' : '') + 'km ' + km2(k.f[0]) + ' a ' + km2(k.f[1]) + ' · ' + nf(k.f[1] - k.f[0], 1) + ' km</p>' +
        (k.lado > 0 ? '<p>' + n + o2 + (perto() ? '' : ' · a situação de cada um aparece de perto') + '</p>' : '') +
        '<div class="mp-fc-bt">' + (G.onCt ? '<button type="button" class="mp-btn mp-fc-pri" data-mp="gct-abre" data-id="' + id + '">Abrir o contrato</button>' : '') +
        (G.temFotos && G.temFotos() ? '<button type="button" class="mp-btn" data-mp="gct-fotos" data-id="' + id + '">Ver as fotos</button>' : '') +
        '<button type="button" class="mp-btn" data-mp="gct-enq" data-id="' + id + '">Enquadrar</button></div></div>';
      // à direita, a coluna de botões do mapa (52 px): o cartão não fica embaixo dela
      var pop = Lf.popup({ autoPanPaddingTopLeft: [12, 70], autoPanPaddingBottomRight: [60, 40], maxWidth: Math.max(220, Math.min(320, map.getSize().x - 100)) }).setLatLng(ll).setContent(html).openOn(map);
      // o contorno do contrato vale enquanto o cartão está aberto (Enquadrar mantém, ver gCtAcao)
      gCtSel = c.id; gPede();
      pop.on('remove', function () { if (gCtSel === c.id && !gCtFica) { gCtSel = null; gPede(); } });
      function perto() { return map.getZoom() >= 12; }
    }
    var gCtFica = false;
    function gCtAcao(act, id) {
      var k = gd.cts.filter(function (y) { return y.c.id === id; })[0];
      if (!k) return;
      // Enquadrar (do cartão ou da legenda) deixa o contrato contornado; o toque fora do mapa tira
      gCtFica = act === 'gct-enq'; map.closePopup(); gCtFica = false;
      if (act === 'gct-enq') { gCtSel = id; gPede(); }
      if (act === 'gct-abre') { if (G.onCt) G.onCt(id); return; }
      if (act === 'gct-fotos') { if (G.onFotosCt) G.onFotosCt(id); return; }
      var r = refDe(k.c), a = r === eixoRef ? k.f[0] : gNum(k.c.kmIni), b = r === eixoRef ? k.f[1] : gNum(k.c.kmFim);
      if (a == null || b == null || !(b > a)) return;
      map.fitBounds(Lf.latLngBounds(r.slice(a, b)), { animate: !reduced(), paddingTopLeft: [16, 64], paddingBottomRight: [16, 40], maxZoom: 16 });
    }
    // legenda: os contratos, cada um com a sua cor (tocar enquadra o trecho), e a situação dos pontos que aparecem de perto
    function gLegenda() {
      var el = q('.mp-legend'), tr = '';
      gd.cts.forEach(function (k) {
        if (!k.trilho || !k.lado || !k.f) return;
        tr += '<button type="button" class="mp-gleg" data-mp="gct-enq" data-id="' + esc(k.c.id) + '" style="--c:' + (k.cor || '#3B4540') + '" title="Enquadrar ' + esc(k.nome || k.rot) + '"><i class="tr' + (k.lado === -2 ? ' ts' : '') + '"></i>' + esc(k.rot) + '</button>';
      });
      var st2 = (gd.leg || []).map(function (s) { return '<span style="--c:' + s.cor + '"><i class="pt"></i>' + esc(s.txt) + '</span>'; }).join('');
      el.innerHTML = tr + (st2 ? '<span class="mp-gleg-s">' + (gd.ident ? 'Situação:' : 'De perto:') + '</span>' + st2 : '');
      el.hidden = !el.innerHTML;
      el.classList.toggle('so-ct', !st2);
      root.classList.toggle('mp-gleg-fora', !!G.legendaFora);
    }
    function gRender() {
      ref = eixoRef; ramalAtivo = null; range = trechoEixo(); pts = [];
      gLegenda();
      drawKm();
      gPede();
      fotosSync(null);
    }
    // o trecho do eixo que está na tela, em km (o "km … na tela" e a lista da visão); nenhum pedaço do eixo na tela: null
    function gFaixa() {
      if (!map.getSize().x) return null;
      var b = map.getBounds(), L = snv.linha, a = Infinity, z = -Infinity, t = trechoEixo();
      for (var i = 0; i < L.length; i++) if (L[i][2] >= t[0] && L[i][2] <= t[1] && b.contains([L[i][1], L[i][0]])) { if (L[i][2] < a) a = L[i][2]; if (L[i][2] > z) z = L[i][2]; }
      return isFinite(a) ? [a, z] : null;
    }
    // enquadra o km a–b do eixo (das raias para o mapa, "Ver no mapa", busca de km). Escondido: fica para quando aparecer
    function gAplicaJan() {
      if (!gJan) return;
      var s = map.getSize();
      if (!s.x || !s.y) return;
      var tj = trechoEixo(), a = Math.max(tj[0], gJan[0]), b = Math.min(tj[1], gJan[1]);
      gJan = null;
      if (!(b > a)) return;
      map.fitBounds(Lf.latLngBounds(eixoRef.slice(a, b)), { animate: false, paddingTopLeft: [16, 64], paddingBottomRight: [16, 40], maxZoom: 16 });
    }
    if (G) {
      // vista inicial (a rodovia inteira): o Leaflet precisa de centro e zoom antes de desenhar; a visão enquadra o trecho dela
      // quando o mapa aparece (janela/show)
      var t0 = trechoEixo();
      map.setView(eixoRef.at((t0[0] + t0[1]) / 2), 7, { animate: false });
      // o anel do item aberto fica por cima das fotos (430), sem segurar o toque
      map.createPane('mpGsel').style.zIndex = 436;
      map.getPane('mpGsel').style.pointerEvents = 'none';
      map.on('zoomend', gPede);
      // a cada movimento: os círculos e os nomes acompanham a tela (e o primeiro desenho, que espera o mapa ter tamanho)
      map.on('moveend', function () {
        gPede();
        if (G.onMove) { var f = gFaixa(); if (f) G.onMove(f); }
      });
      // celular e tablet: um dedo rola a página, dois dedos movem e aproximam o mapa. Em tela cheia, um dedo move
      var dedos = { t: 0 };
      var gToque = function () { try { return window.matchMedia('(pointer: coarse)').matches; } catch (e) { return false; } };
      gArrasto = function () { if (gToque() && !isFull) map.dragging.disable(); else map.dragging.enable(); };
      gArrasto();
      q('.mp-map').addEventListener('touchmove', function (e) {
        if (!gToque() || isFull || e.touches.length !== 1) return;
        var dc = q('.mp-dica');
        dc.classList.add('on');
        clearTimeout(dedos.t);
        dedos.t = setTimeout(function () { dc.classList.remove('on'); }, 1300);
      }, { passive: true });
      q('.mp-map').addEventListener('touchstart', function (e) { if (e.touches.length > 1) { clearTimeout(dedos.t); q('.mp-dica').classList.remove('on'); } }, { passive: true });
    }

    // enquadrar com o mapa escondido (tamanho zero) dá zoom 19 no lugar errado: fica pendente até ele aparecer
    var fitPend = false;
    function fit() {
      var z = map.getSize();
      fitPend = !z.x || !z.y;
      if (bounds) map.fitBounds(bounds, { animate: false, paddingTopLeft: [10, 90], paddingBottomRight: [10, 70] });
      else { var tf = trechoEixo(); map.fitBounds(Lf.latLngBounds(eixoRef.slice(tf[0], tf[1])), { animate: false }); }
    }
    function focusPoint(i) {
      var x = pts[i];
      if (!x) return;
      var b = x.group.getBounds();
      map.fitBounds(b, { maxZoom: 16, animate: !reduced(), paddingTopLeft: [20, 120], paddingBottomRight: [20, 90] });
      x.group.openPopup(b.getCenter());
    }
    function goKm(v) {
      var k = parseKm(v);
      if (k == null) { notify('Digite um km, por exemplo 812,40.'); return; }
      var lim = ref === eixoRef ? trechoEixo() : [ref.kmMin, ref.kmMax];
      if (k < lim[0] || k > lim[1]) { notify('O mapa cobre do km ' + km2(lim[0]) + ' ao km ' + km2(lim[1]) + '.'); return; }
      var ll = ref.at(k);
      if (findMarker) map.removeLayer(findMarker);
      findMarker = Lf.circleMarker(ll, { pane: 'mpCar', radius: 8, weight: 3, color: '#FFFFFF', fillColor: '#6B4E00', fillOpacity: 1 })
        .bindPopup('<div class="mp-pop"><h3>km ' + km2(k) + '</h3><p class="co">' + coordDnit(ll) + '</p>' +
          (opts.gps ? '<div class="rotas">' + botaoRota(k, 'km ' + km2(k), '', 'Rota até aqui') + '</div><div class="links"><a href="' + routeUrl(ll) + '" target="_blank" rel="noopener">Abrir no Google Maps</a></div>'
            : '<div class="links"><a href="' + routeUrl(ll) + '" target="_blank" rel="noopener">Rota até aqui</a><a href="' + placeUrl(ll) + '" target="_blank" rel="noopener">Ver no Google Maps</a></div>') + '</div>',
          { autoPanPaddingTopLeft: [12, 116], autoPanPaddingBottomRight: [64, 70] })
        .addTo(map);
      map.setView(ll, Math.max(map.getZoom(), 15), { animate: !reduced() });
      findMarker.openPopup();
    }

    // ---------------- KML (Google Earth, Google My Maps, Organic Maps)
    function kmlColor(hex, alpha) {
      var h = String(hex || '#59615D').replace('#', '');
      if (h.length === 3) h = h.replace(/(.)/g, '$1$1');
      return (alpha || 'ff') + h.slice(4, 6) + h.slice(2, 4) + h.slice(0, 2);
    }
    function kmlCoords(lls) { return lls.map(function (ll) { return ll[1].toFixed(6) + ',' + ll[0].toFixed(6) + ',0'; }).join(' '); }
    function xml(s) { return esc(s).replace(/'/g, '&apos;'); }
    function buildKml() {
      var c = opts.getContract();
      if (!c) return null;
      render();
      var styles = {}, out = [];
      pts.forEach(function (x) { styles[x.info.color] = true; });
      out.push('<?xml version="1.0" encoding="UTF-8"?>');
      out.push('<kml xmlns="http://www.opengis.net/kml/2.2"><Document>');
      out.push('<name>' + xml(titulo(c)) + '</name>');
      // o que o contrato tem: pontes (424), segmentos de conservação (437, 438) ou pontos críticos (314, 315)
      var itensKml = c.tipo === 'oae' ? 'OAEs' : c.tipo === 'conserva' ? 'Segmentos de conservação' : 'Pontos críticos';
      out.push('<description>' + xml(itensKml + ' com km pelo SNV do DNIT, versão ' + snv.versao + '. Gerado em ' + new Date().toLocaleString('pt-BR') + '.') + '</description>');
      out.push('<Style id="rodovia"><LineStyle><color>ff1c2017</color><width>4</width></LineStyle></Style>');
      out.push('<Style id="km"><IconStyle><scale>0.5</scale><Icon><href>http://maps.google.com/mapfiles/kml/shapes/placemark_circle.png</href></Icon></IconStyle><LabelStyle><scale>0.7</scale></LabelStyle></Style>');
      Object.keys(styles).forEach(function (col, i) {
        out.push('<Style id="st' + i + '"><LineStyle><color>' + kmlColor(col) + '</color><width>8</width></LineStyle><IconStyle><color>' + kmlColor(col) + '</color><scale>0.9</scale><Icon><href>http://maps.google.com/mapfiles/kml/shapes/placemark_circle.png</href></Icon></IconStyle></Style>');
        styles[col] = 'st' + i;
      });
      out.push('<Folder><name>' + xml(itensKml) + '</name>');
      pts.forEach(function (x) {
        if (x.ex) return;
        var p = x.p, st = '#' + styles[x.info.color], a = ref.at(p.kmIni), b = ref.at(x.kf);
        var desc = 'km ' + km2(p.kmIni) + ' a ' + km2(x.kf) + ' (' + nf(Math.max(0, x.kf - p.kmIni), 2) + ' km)\n' +
          x.info.status + (x.info.pctText ? ' · ' + x.info.pctText : '') + '\nInício ' + coordDnit(a) + '\nFim ' + coordDnit(b) +
          (x.info.servs || []).map(function (s) { return '\n' + s.label + ': ' + s.text; }).join('') + (p.obs ? '\n' + p.obs : '');
        out.push('<Placemark><name>' + xml(p.nome) + '</name><description>' + xml(desc) + '</description><styleUrl>' + st + '</styleUrl><LineString><tessellate>1</tessellate><coordinates>' + kmlCoords(ref.slice(p.kmIni, x.kf)) + '</coordinates></LineString></Placemark>');
        out.push('<Placemark><name>' + xml(p.nome + ' início · km ' + km2(p.kmIni)) + '</name><description>' + xml(desc) + '</description><styleUrl>' + st + '</styleUrl><Point><coordinates>' + kmlCoords([a]) + '</coordinates></Point></Placemark>');
        out.push('<Placemark><name>' + xml(p.nome + ' fim · km ' + km2(x.kf)) + '</name><styleUrl>' + st + '</styleUrl><Point><coordinates>' + kmlCoords([b]) + '</coordinates></Point></Placemark>');
      });
      out.push('</Folder>');
      var exs = pts.filter(function (x) { return x.ex; });
      if (exs.length) {
        out.push('<Folder><name>' + xml(exs[0].info.status) + '</name>');
        exs.forEach(function (x) {
          var p = x.p, ll = llExtra(p);
          var desc = (p.kmIni != null ? 'km ' + km2(p.kmIni) : p.kmLocal != null ? 'km local ' + km2(p.kmLocal) + (p.snv ? ' (' + p.snv + ')' : '') : '') + '\n' + x.info.status + '\n' + coordDnit(ll) +
            (x.info.servs || []).map(function (s) { return '\n' + s.label + ': ' + s.text; }).join('') + (p.obs ? '\n' + p.obs : '');
          out.push('<Placemark><name>' + xml(p.nome) + '</name><description>' + xml(desc) + '</description><styleUrl>#' + styles[x.info.color] + '</styleUrl><Point><coordinates>' + kmlCoords([ll]) + '</coordinates></Point></Placemark>');
        });
        out.push('</Folder>');
      }
      if (range) {
        out.push('<Folder><name>' + xml(rodovia + (ramalAtivo ? ' (travessia urbana, SNV ' + ramalAtivo + ')' : ' (eixo SNV)')) + '</name><Placemark><name>' + xml(rodovia + ' · km ' + (ramalAtivo ? 'local ' : '') + km2(range[0]) + ' a ' + km2(range[1])) + '</name><styleUrl>#rodovia</styleUrl><LineString><tessellate>1</tessellate><coordinates>' + kmlCoords(ref.slice(range[0], range[1])) + '</coordinates></LineString></Placemark></Folder>');
        out.push('<Folder><name>Marcos de km (SNV)</name>');
        for (var k = Math.ceil(range[0] / 5) * 5; k <= range[1]; k += 5) {
          out.push('<Placemark><name>km ' + nf(k, 0) + '</name><styleUrl>#km</styleUrl><Point><coordinates>' + kmlCoords([ref.at(k)]) + '</coordinates></Point></Placemark>');
        }
        out.push('</Folder>');
      }
      out.push('</Document></kml>');
      // "Mapa - Pontos Críticos 314 - CT 02 00314-2026.kml" (a barra do nº vira hífen)
      var name = ('Mapa - ' + [nomes.nome(c), nomes.numeroCT(c)].filter(Boolean).join(' - ')).replace(/[\/\\:*?"<>|]+/g, '-') + '.kml';
      return { name: name, text: out.join('\n') };
    }
    function exportKml() {
      var k = buildKml();
      if (k && opts.saveText) opts.saveText(k.name, k.text, 'application/vnd.google-earth.kml+xml');
    }

    // ---------------- tela cheia
    var isFull = false;
    function setFullBtn() {
      var b = q('[data-mp="full"]');
      b.innerHTML = (isFull ? ICON.exit : ICON.full) + '<span class="t">' + (isFull ? 'Sair' : 'Tela cheia') + '</span>';
      b.title = isFull ? 'Sair da tela cheia' : 'Tela cheia';
    }
    function openFull() {
      if (isFull) return;
      isFull = true;
      root.classList.add('mp-full');
      // v189: a página inteira em tela cheia (e não só o mapa), para o cartão do ponto (fora do mapa) aparecer por cima dele
      document.documentElement.classList.add('mp-cheio');
      document.documentElement.style.overflow = 'hidden';
      setFullBtn();
      if (gArrasto) gArrasto();
      // no app do iPhone a tela cheia do sistema mostra aviso e um X por cima: lá fica só a de página, que já cobre tudo
      var nativo = window.Capacitor && window.Capacitor.isNativePlatform && window.Capacitor.isNativePlatform();
      if (!nativo) try { var de = document.documentElement, r = de.requestFullscreen && de.requestFullscreen({ navigationUI: 'hide' }); if (r && r.catch) r.catch(function () {}); } catch (e) { /* sem tela cheia do navegador: fica a de página */ }
      setTimeout(function () { map.invalidateSize(); }, 60);
    }
    function closeFull() {
      if (!isFull) return;
      isFull = false;
      root.classList.remove('mp-full');
      document.documentElement.classList.remove('mp-cheio');
      document.documentElement.style.overflow = '';
      setFullBtn();
      if (gArrasto) gArrasto();
      try { if (document.fullscreenElement && document.exitFullscreen) { var r = document.exitFullscreen(); if (r && r.catch) r.catch(function () {}); } } catch (e) { /* nada */ }
      setTimeout(function () { map.invalidateSize(); }, 60);
    }
    document.addEventListener('fullscreenchange', function () {
      if (!document.fullscreenElement && isFull) closeFull();
      setTimeout(function () { map.invalidateSize(); }, 60);
    });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && isFull && !document.querySelector('.gl')) closeFull(); });

    // ---------------- posição ao vivo
    var live = { watch: null, loc: null, ll: null, follow: true, marker: null, acc: null, hist: [], heading: null, wake: null, speed: null, accuracy: null, err: '' };
    function liveCard(html) { var el = q('.mp-live'); el.innerHTML = html; el.hidden = !html; }
    function noGpsCard() {
      liveCard('<p><b>Posição ao vivo</b></p>' +
        '<p>Dentro do link do Claude o navegador não libera a localização do aparelho. Para acompanhar o veículo:</p>' +
        '<p>1. Toque em um ponto e use <b>Rota até o início</b>: abre o Google Maps com a sua posição e o caminho até o ponto.</p>' +
        '<p>2. Ou baixe o <b>KML</b> e abra no Google Earth ou no Organic Maps (funciona sem internet). Os pontos aparecem com o km e o carro anda ao vivo.</p>' +
        '<div class="mp-row"><button class="mp-btn" type="button" data-mp="kml">' + ICON.kml + 'Baixar KML</button><button class="mp-btn" type="button" data-mp="close-live">Fechar</button></div>');
    }
    function setGpsBtn() { q('[data-mp="gps"]').setAttribute('aria-pressed', String(!!live.watch || (!opts.gps && !q('.mp-live').hidden))); }
    function wakeOn() {
      try { if (navigator.wakeLock && !live.wake) navigator.wakeLock.request('screen').then(function (w) { live.wake = w; w.addEventListener('release', function () { live.wake = null; }); }, function () {}); } catch (e) { /* sem wake lock */ }
    }
    document.addEventListener('visibilitychange', function () { if (live.watch && document.visibilityState === 'visible') wakeOn(); });
    function bearing(a, b) {
      var f1 = a[0] * Math.PI / 180, f2 = b[0] * Math.PI / 180, dl = (b[1] - a[1]) * Math.PI / 180;
      var y = Math.sin(dl) * Math.cos(f2), x = Math.cos(f1) * Math.sin(f2) - Math.sin(f1) * Math.cos(f2) * Math.cos(dl);
      return (Math.atan2(y, x) * 180 / Math.PI + 360) % 360;
    }
    function dist(a, b) {
      var k = Math.cos(a[0] * Math.PI / 180), dx = (b[1] - a[1]) * Math.PI / 180 * R * k, dy = (b[0] - a[0]) * Math.PI / 180 * R;
      return Math.sqrt(dx * dx + dy * dy);
    }
    // ---------------- bússola do aparelho: parado ou devagar, a seta (e o mapa, na navegação) gira com o celular,
    // como no Google Maps; andando, vale o rumo do GPS
    var bus = { h: null, t: 0, ligada: false, ult: 0 };
    function anguloTela() {
      var a = 0;
      try { a = screen.orientation && typeof screen.orientation.angle === 'number' ? screen.orientation.angle : (typeof window.orientation === 'number' ? window.orientation : 0); } catch (e) { a = 0; }
      return a || 0;
    }
    function onBussola(e) {
      var h = null;
      if (typeof e.webkitCompassHeading === 'number' && isFinite(e.webkitCompassHeading)) h = e.webkitCompassHeading;   // iPhone
      else if (e.absolute && typeof e.alpha === 'number' && isFinite(e.alpha)) h = 360 - e.alpha;                        // Android
      if (h == null) return;
      h = ((h + anguloTela()) % 360 + 360) % 360;
      // suaviza (a bússola treme) pela menor volta
      if (bus.h == null || Date.now() - bus.t > 3000) bus.h = h;
      else { var d = ((h - bus.h) % 360 + 540) % 360 - 180; bus.h = ((bus.h + d * 0.35) % 360 + 360) % 360; }
      bus.t = Date.now();
      if (Date.now() - bus.ult < 200) return;
      bus.ult = Date.now();
      aplicaBussola();
    }
    function ligaBussola() {
      if (bus.ligada || typeof window.DeviceOrientationEvent === 'undefined') return;
      function escuta() {
        if (bus.ligada) return;
        bus.ligada = true;
        bus.ev = 'ondeviceorientationabsolute' in window ? 'deviceorientationabsolute' : 'deviceorientation';
        window.addEventListener(bus.ev, onBussola);
      }
      try {
        if (typeof DeviceOrientationEvent.requestPermission === 'function') {
          DeviceOrientationEvent.requestPermission().then(function (r) { if (r === 'granted') escuta(); }, function () {});
        } else escuta();
      } catch (e) { /* sem bússola: fica o rumo do GPS */ }
    }
    // o sensor manda cerca de 60 eventos por segundo: desliga junto com o Ao vivo (antes ficava ligado até fechar o app)
    function desligaBussola() {
      if (!bus.ligada) return;
      window.removeEventListener(bus.ev, onBussola);
      bus.ligada = false; bus.h = null;
    }
    function andando() { return live.heading != null && (live.speed || 0) > 1.5; }
    function bussolaFresca() { return bus.h != null && Date.now() - bus.t < 3000; }
    // rumo da seta fora da navegação
    function rumoLivre() { return andando() ? live.heading : bussolaFresca() ? bus.h : live.heading; }
    function aplicaBussola() {
      if (!live.marker || andando() || !bussolaFresca()) return;
      if (nav) {
        if (!nav.rota || nav.chegou) return;
        nav.rumo = bus.h;
        desenhaSeta();
        if (live.follow && !norteCima && gira.on) giraLiga(nav.rumo);
        return;
      }
      var el = live.marker.getElement(), sv = el && el.querySelector('svg');
      if (!sv || !el.querySelector('path')) { live.marker.setIcon(iconeLivre()); return; }
      sv.style.transform = 'rotate(' + Math.round(bus.h) + 'deg)';
    }
    function startGps() {
      ligaBussola();
      if (!navigator.geolocation) { live.err = 'Este navegador não informa a localização.'; updateLive(); return; }
      live.follow = true; live.err = ''; live.hist = [];
      liveCard('<div class="mp-stamp">Procurando o GPS…</div><div class="mp-sub">Permita o acesso à localização quando o navegador perguntar.</div>');
      live.watch = navigator.geolocation.watchPosition(onFix, onFixError, { enableHighAccuracy: true, maximumAge: 2000, timeout: 30000 });
      wakeOn();
      setGpsBtn();
    }
    function stopGps() {
      if (nav) { nav.gpsNosso = false; navStop(); }
      if (live.watch != null && navigator.geolocation) navigator.geolocation.clearWatch(live.watch);
      live.watch = null; live.loc = null; live.ll = null;
      if (live.marker) { map.removeLayer(live.marker); live.marker = null; }
      if (live.acc) { map.removeLayer(live.acc); live.acc = null; }
      if (live.wake) { try { live.wake.release(); } catch (e) { /* nada */ } live.wake = null; }
      desligaBussola();
      liveCard('');
      setGpsBtn();
    }
    function onFixError(e) {
      var nat = window.Capacitor && window.Capacitor.isNativePlatform && window.Capacitor.isNativePlatform();
      live.err = e && e.code === 1 ? (nat ? 'A localização foi bloqueada. Libere nos Ajustes do aparelho, nas permissões do app VIA-230, e toque em Minha posição de novo.'
        : 'A localização foi bloqueada. Libere a localização para este site nas permissões do navegador e toque em Minha posição de novo.')
        : e && e.code === 3 ? 'O GPS ainda não respondeu. Fique em local aberto; a busca continua.'
        : 'Sem sinal de localização no momento.';
      if (e && e.code === 1) { if (live.watch != null) navigator.geolocation.clearWatch(live.watch); live.watch = null; if (!nav) desligaBussola(); setGpsBtn(); }
      updateLive();
    }
    function onFix(pos) {
      var c = pos.coords, ll = [c.latitude, c.longitude];
      live.err = '';
      if (live.ll && dist(live.ll, ll) > 4) live.heading = bearing(live.ll, ll);
      if (c.heading != null && isFinite(c.heading) && (c.speed || 0) > 1) live.heading = c.heading;
      live.ll = ll; live.speed = c.speed; live.accuracy = c.accuracy;
      live.loc = ref.locate(ll[0], ll[1]);
      live.hist.push(live.loc.km);
      if (live.hist.length > 6) live.hist.shift();
      var icon = nav ? null : iconeLivre();
      if (!live.marker) {
        if (!icon) icon = iconeLivre();
        live.acc = Lf.circle(ll, { pane: 'mpCar', radius: c.accuracy || 0, weight: 1, color: '#1D63D8', fillColor: '#1D63D8', fillOpacity: 0.12, interactive: false }).addTo(map);
        live.marker = Lf.marker(ll, { pane: 'mpCar', icon: icon, keyboard: false, interactive: false }).addTo(map);
        map.setView(ll, Math.max(map.getZoom(), 15), { animate: !reduced() });
      } else {
        live.marker.setLatLng(ll);
        if (icon) { live.marker.setIcon(icon); live.navIco = false; }
        live.acc.setLatLng(ll).setRadius(c.accuracy || 0);
        if (live.follow && !nav && !jaEsta(ll)) map.panTo(ll, { animate: !reduced(), duration: 0.6 });
      }
      // na navegação o navTick já desenha o painel (o updateLive desenhava de novo)
      if (nav) navTick(); else updateLive();
    }
    // o ponto já está no centro (até 2 px) e no zoom pedido: mover para o mesmo lugar ainda dispara moveend (fundo, km, rótulos
    // e o canvas), e com o GPS parado isso acontecia a cada posição, uma vez por segundo
    function jaEsta(ll, z) {
      if (z != null && Math.abs(map.getZoom() - z) > 1e-6) return false;
      var p = map.latLngToContainerPoint(ll), m = map.getSize().divideBy(2);
      return Math.abs(p.x - m.x) <= 2 && Math.abs(p.y - m.y) <= 2;
    }
    function iconeLivre() {
      var r = rumoLivre();
      return Lf.divIcon({ className: 'mp-car', iconSize: [34, 34], iconAnchor: [17, 17], html: r == null ? ICON.dot : ICON.car.replace('<svg ', '<svg style="transform:rotate(' + Math.round(r) + 'deg)" ') });
    }
    function direction() {
      var h = live.hist;
      if (h.length < 2) return 0;
      var d = h[h.length - 1] - h[0];
      return Math.abs(d) < 0.015 ? 0 : d > 0 ? 1 : -1;
    }
    function updateLive() {
      if (nav) { navUi(); return; }
      if (!live.watch && !live.err) return;
      if (live.err && !live.loc) { liveCard('<p class="mp-err">' + esc(live.err) + '</p><div class="mp-row"><button class="mp-btn" type="button" data-mp="close-live">Fechar</button></div>'); return; }
      var loc = live.loc;
      if (!loc) return;
      var h = '';
      if (loc.dist > 2000) {
        h += '<div class="mp-stamp">Fora da ' + esc(rodovia) + '</div><div class="mp-sub">' + nf(loc.dist / 1000, 1) + ' km do eixo · ponto mais próximo no km ' + km2(loc.km) + '</div>';
      } else {
        h += '<div class="mp-stamp">' + esc(stampL(loc)) + '</div>';
        h += '<div class="mp-sub">' + coordDnit(live.ll) + (live.speed != null && isFinite(live.speed) ? ' · ' + Math.round(live.speed * 3.6) + ' km/h' : '') + (live.accuracy ? ' · precisão ' + Math.round(live.accuracy) + ' m' : '') + '</div>';
        var dir = direction(), here = null, ahead = null, behind = null;
        pts.forEach(function (x) {
          if (loc.km >= x.p.kmIni - 0.02 && loc.km <= x.kf + 0.02) here = x;
          if (x.p.kmIni > loc.km && (!ahead || x.p.kmIni < ahead.p.kmIni)) ahead = x;
          if (x.kf < loc.km && (!behind || x.kf > behind.kf)) behind = x;
        });
        if (here) h += '<div class="mp-next" style="color:' + here.info.color + '">Você está no ' + esc(here.p.nome) + ' · km ' + km2(here.p.kmIni) + ' a ' + km2(here.kf) + '</div>';
        var next = dir < 0 ? behind : ahead;
        if (next) {
          var kmTo = dir < 0 ? next.kf : next.p.kmIni;
          h += '<div class="mp-next">' + (dir === 0 ? 'Próximo no sentido do km crescente: ' : 'Próximo: ') + esc(next.p.nome) + ' em ' + nf(Math.abs(kmTo - loc.km), 1) + ' km (km ' + km2(kmTo) + ')</div>';
        }
      }
      if (live.err) h += '<p class="mp-err">' + esc(live.err) + '</p>';
      h += '<div class="mp-row"><button class="mp-btn" type="button" data-mp="follow" aria-pressed="' + live.follow + '">Seguir veículo</button><button class="mp-btn" type="button" data-mp="gps-stop">Parar</button></div>';
      liveCard(h);
    }
    map.on('dragstart', function () { if (live.watch && live.follow) { live.follow = false; updateLive(); } });

    // ---------------- rota dentro do app
    // Na BR-230 a rota segue o eixo do SNV e funciona sem internet. Fora da rodovia, com internet, o caminho vem do OSRM
    // (servidor público com os dados do OpenStreetMap), com as manobras em português; sem internet, vai em linha reta até
    // o ponto mais próximo da rodovia e segue por ela. Saindo da rota, recalcula.
    var VOZ_KEY = 'diagrama-linear.nav-voz', NORTE_KEY = 'diagrama-linear.nav-norte';
    var OSRM = ['https://router.project-osrm.org/route/v1/driving/', 'https://routing.openstreetmap.de/routed-car/route/v1/driving/'];
    var nav = null;
    // cidades ao longo do eixo (nomes do SNV), para o "em direção a"
    var cidades = [], travessias = [];
    snv.segmentos.forEach(function (s) {
      [[s.kmIni, s.de], [s.kmFim, s.ate]].forEach(function (pr) {
        var t = String(pr[1] || ''), m = /\(([^)]+)\)/.exec(t), n = m ? m[1] : (/^(INÍCIO|INICIO|FIM|FINAL|ENTR|AV\.)/.test(t) ? '' : t);
        if (/^P\s*\//.test(n)) n = '';
        n = n.replace(/^ACESSO (LESTE|OESTE) /, '').toLowerCase().replace(/(^|\s)(\S)/g, function (a, b, c2) { return b + c2.toUpperCase(); }).replace(/ (De|Do|Da|Dos|Das) /g, function (a) { return a.toLowerCase(); });
        if (n && !cidades.some(function (x) { return x.n === n; })) cidades.push({ km: pr[0], n: n });
      });
      if (/^IN[ÍI]CIO TRAVESSIA/.test(s.de || '')) travessias.push({ km: s.kmIni, n: (/RIO ([^(]+)/.exec(s.de) || [0, ''])[1].trim() });
    });
    function sentido(kmA, kmB) {
      if (ramalAtivo) return kmB >= kmA ? 'o acesso oeste de Altamira' : 'o acesso leste de Altamira';   // travessia: km crescente para oeste
      var up = kmB >= kmA, c = cidades.filter(function (x) { return up ? x.km > kmA + 0.5 : x.km < kmA - 0.5; }).sort(function (a, b) { return up ? a.km - b.km : b.km - a.km; })[0];
      return c ? c.n : (up ? 'km crescente' : 'km decrescente');
    }
    function fmtDist(m) { return m < 1000 ? Math.max(10, Math.round(m / 10) * 10) + ' m' : nf(m / 1000, m < 10000 ? 1 : 0) + ' km'; }
    function fmtTempo(s) { var m = Math.max(1, Math.round(s / 60)); return m < 60 ? m + ' min' : Math.floor(m / 60) + ' h' + (m % 60 ? ' ' + (m % 60) + ' min' : ''); }
    function hora(s) { var d = new Date(Date.now() + s * 1000); return String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0'); }
    function montaRota(pts, passos, fonte, dur) {
      var cum = [0];
      for (var i = 1; i < pts.length; i++) cum.push(cum[i - 1] + dist(pts[i - 1], pts[i]));
      return { pts: pts, cum: cum, total: cum[cum.length - 1] || 0, passos: passos, fonte: fonte, dur: dur };
    }
    // ponto da rota mais perto da posição: distância lateral (d) e quanto já andou na rota (s)
    function naRota(rt, ll) {
      var k = Math.cos(ll[0] * Math.PI / 180), f = Math.PI / 180 * R, best = null;
      for (var i = 0; i < rt.pts.length - 1; i++) {
        var A = rt.pts[i], B = rt.pts[i + 1];
        var ax = (A[1] - ll[1]) * f * k, ay = (A[0] - ll[0]) * f, bx = (B[1] - ll[1]) * f * k, by = (B[0] - ll[0]) * f;
        var dx = bx - ax, dy = by - ay, l2 = dx * dx + dy * dy, t = l2 ? -(ax * dx + ay * dy) / l2 : 0;
        t = t < 0 ? 0 : t > 1 ? 1 : t;
        var x = ax + t * dx, y = ay + t * dy, d = Math.sqrt(x * x + y * y);
        if (!best || d < best.d) best = { d: d, i: i, t: t, s: rt.cum[i] + t * (rt.cum[i + 1] - rt.cum[i]) };
      }
      return best || { d: 0, i: 0, t: 0, s: 0 };
    }
    // rota pelo eixo do SNV (sem internet); deLl: posição fora da rodovia, ligada em linha reta
    function rotaEixo(kmA, alvo, deLl) {
      var kmB = alvo.km, line = ref.slice(kmA, kmB);
      if (kmB < kmA) line.reverse();
      var pts = deLl ? [deLl].concat(line) : line, passos = [], rod = 'pela ' + rodovia + ' em direção a ' + sentido(kmA, kmB);
      if (deLl) passos.push({ s: 0, t: 'Vá até a ' + rodovia + ' (' + fmtDist(dist(deLl, line[0])) + ' em linha reta)', tipo: 'reto', sub: 'Sem internet para calcular o caminho até a rodovia' });
      var rt = montaRota(pts, passos, deLl ? 'reta' : 'eixo', null);
      rt.passos.push({ s: deLl ? dist(deLl, line[0]) : 0, t: (deLl ? 'Na rodovia, siga ' : 'Siga ') + rod, tipo: deLl ? (kmB >= kmA ? 'dir' : 'esq') : 'reto' });
      travessias.forEach(function (tv) {
        if ((tv.km - kmA) * (tv.km - kmB) < 0) rt.passos.push({ s: naRota(rt, ref.at(tv.km)).s, t: 'Travessia do rio ' + (tv.n ? tv.n.charAt(0) + tv.n.slice(1).toLowerCase() : '') + ' (balsa)', tipo: 'balsa' });
      });
      rt.passos.push({ s: rt.total, t: 'Chegada: ' + alvo.nome, tipo: 'chegada' });
      rt.passos.sort(function (a, b) { return a.s - b.s; });
      return rt;
    }
    var MOD = { uturn: 'Faça o retorno', 'sharp right': 'Vire bem à direita', right: 'Vire à direita', 'slight right': 'Mantenha-se à direita', straight: 'Siga em frente', 'slight left': 'Mantenha-se à esquerda', left: 'Vire à esquerda', 'sharp left': 'Vire bem à esquerda' };
    var MOD_ICO = { uturn: 'volta', 'sharp right': 'dir', right: 'dir', 'slight right': 'ldir', straight: 'reto', 'slight left': 'lesq', left: 'esq', 'sharp left': 'esq' };
    function manobra(m, rua) {
      var na = rua ? ' na ' + rua : '', pela = rua ? ' pela ' + rua : '', mod = m.modifier || '';
      switch (m.type) {
        case 'depart': return { t: 'Siga' + pela, tipo: 'reto' };
        case 'arrive': return { t: 'Chegada ao destino', tipo: 'chegada' };
        case 'roundabout': case 'rotary': case 'roundabout turn': case 'exit roundabout': case 'exit rotary':
          return { t: 'Na rotatória, pegue a ' + (m.exit ? m.exit + 'ª saída' : 'saída') + (rua ? ' para ' + rua : ''), tipo: 'rotat' };
        case 'new name': case 'continue': return MOD[mod] && mod !== 'straight' ? { t: MOD[mod] + na, tipo: MOD_ICO[mod] } : { t: 'Continue' + pela, tipo: 'reto' };
        case 'merge': return { t: 'Entre' + na, tipo: MOD_ICO[mod] || 'reto' };
        case 'on ramp': return { t: 'Pegue o acesso' + (rua ? ' para ' + rua : ''), tipo: MOD_ICO[mod] || 'ldir' };
        case 'off ramp': return { t: 'Pegue a saída' + (rua ? ' para ' + rua : ''), tipo: MOD_ICO[mod] || 'ldir' };
        case 'fork': return { t: (mod.indexOf('left') >= 0 ? 'Na bifurcação, mantenha-se à esquerda' : mod.indexOf('right') >= 0 ? 'Na bifurcação, mantenha-se à direita' : 'Na bifurcação, siga') + na, tipo: MOD_ICO[mod] || 'reto' };
        default: return { t: (MOD[mod] || 'Siga') + na, tipo: MOD_ICO[mod] || 'reto' };
      }
    }
    function rotaOsrm(r, alvo) {
      var pts = r.geometry.coordinates.map(function (c) { return [c[1], c[0]]; }), s = 0, passos = [];
      ((r.legs && r.legs[0] && r.legs[0].steps) || []).forEach(function (st) {
        var mb = manobra(st.maneuver || {}, st.ref || st.name || '');
        if ((st.maneuver || {}).type === 'arrive') mb.t = 'Chegada: ' + alvo.nome;
        passos.push({ s: s, t: mb.t, tipo: mb.tipo });
        s += st.distance || 0;
      });
      var rt = montaRota(pts, passos, 'osrm', r.duration);
      if (!passos.length || passos[passos.length - 1].tipo !== 'chegada') rt.passos.push({ s: rt.total, t: 'Chegada: ' + alvo.nome, tipo: 'chegada' });
      return rt;
    }
    function pedeOsrm(de, para, i) {
      i = i || 0;
      var url = OSRM[i] + de[1].toFixed(6) + ',' + de[0].toFixed(6) + ';' + para[1].toFixed(6) + ',' + para[0].toFixed(6) + '?overview=full&geometries=geojson&steps=true&alternatives=false';
      var ctl = window.AbortController ? new AbortController() : null, tm = setTimeout(function () { if (ctl) ctl.abort(); }, 9000);
      return fetch(url, ctl ? { signal: ctl.signal } : {}).then(function (r) {
        clearTimeout(tm);
        if (!r.ok) throw new Error('http ' + r.status);
        return r.json();
      }).then(function (j) {
        if (!j || j.code !== 'Ok' || !j.routes || !j.routes[0]) throw new Error('sem rota');
        return j.routes[0];
      }).catch(function (e) {
        clearTimeout(tm);
        if (i + 1 < OSRM.length) return pedeOsrm(de, para, i + 1);
        throw e;
      });
    }
    function fala(t) {
      if (!nav || !nav.voz || !window.speechSynthesis || !window.SpeechSynthesisUtterance) return;
      try {
        var u = new SpeechSynthesisUtterance(String(t).replace(/BR-(\d+)\/[A-Z]{2}/g, 'BR $1').replace(/km (\d+),(\d+)/g, 'quilômetro $1 vírgula $2'));
        u.lang = 'pt-BR';
        window.speechSynthesis.cancel();
        window.speechSynthesis.speak(u);
      } catch (e) { /* sem voz */ }
    }
    function distFala(m) { return m >= 1000 ? nf(m / 1000, m >= 10000 ? 0 : 1).replace(/,0$/, '') + ' quilômetros' : Math.max(50, Math.round(m / 50) * 50) + ' metros'; }
    function startNav(alvo) {
      if (!opts.gps || !navigator.geolocation) { notify('A rota dentro do app precisa da localização do aparelho. Use o link do Google Maps.'); return; }
      if (alvo.km == null || !isFinite(alvo.km)) return;
      if (nav) navStop();
      map.closePopup();
      alvo.ll = ref.at(alvo.km);
      nav = { alvo: alvo, rota: null, pedindo: false, ultPlano: 0, fora: 0, falou: {}, voz: lsGet(VOZ_KEY) !== '0', gpsNosso: !live.watch, chegou: false, s: 0 };
      nav.lay = {
        caso: Lf.polyline([], { pane: 'mpRota', color: '#FFFFFF', weight: 12, opacity: 0.95, interactive: false, lineJoin: 'round', lineCap: 'round' }).addTo(map),
        linha: Lf.polyline([], { pane: 'mpRota', color: '#1A73E8', weight: 7, interactive: false, lineJoin: 'round', lineCap: 'round' }).addTo(map),
        alvo: Lf.marker(alvo.ll, { pane: 'mpCar', keyboard: false, interactive: false, icon: Lf.divIcon({ className: 'mp-alvo', iconSize: [30, 38], iconAnchor: [15, 36], html: ICON.pin }) }).addTo(map)
      };
      if (nav.voz) fala('Calculando a rota');   // dentro do toque: libera a voz no iPhone
      ligaBussola();
      if (!live.watch) startGps(); else live.follow = true;
      if (!isFull && window.matchMedia && window.matchMedia('(pointer:coarse)').matches) openFull();
      navUi();
      if (live.ll) planeja(false);
    }
    function planeja(re) {
      if (!nav || !live.ll || nav.pedindo) return;
      var n = nav, alvo = n.alvo, de = live.ll, loc = live.loc;
      n.pedindo = true; n.ultPlano = Date.now(); n.fora = 0;
      function pronto(rt) {
        if (nav !== n) return;
        n.pedindo = false; n.rota = rt; n.falou = {};
        if (!re) live.follow = true;
        navTick();
        var p0 = rt.passos.filter(function (p) { return p.s > 15; })[0], atual = rt.passos[0];
        if (atual && atual.tipo !== 'chegada') fala((re ? 'Rota recalculada. ' : '') + atual.t + '. Destino a ' + distFala(rt.total) + '.');
        else if (p0) fala(p0.t);
      }
      var noEixo = loc && loc.dist <= 300;
      if (noEixo) { pronto(rotaEixo(loc.km, alvo, null)); return; }
      navUi();
      var semNet = function () { pronto(rotaEixo(loc ? loc.km : ref.locate(de[0], de[1]).km, alvo, de)); };
      if (navigator.onLine === false) { semNet(); return; }
      pedeOsrm(de, alvo.ll).then(function (r) { pronto(rotaOsrm(r, alvo)); }, semNet);
    }
    function navTick() {
      if (!nav || !live.ll) return;
      var n = nav;
      if (!n.rota) { planeja(false); navUi(); return; }
      if (n.chegou) { n.carLL = live.ll; desenhaSeta(); navUi(); if (live.follow) segue(16); return; }
      var rt = n.rota, pr = naRota(rt, live.ll), lim = Math.max(60, (live.accuracy || 0) * 1.5);
      n.fora = pr.d > lim ? n.fora + 1 : 0;
      if (n.fora >= 3 && Date.now() - n.ultPlano > 20000) { planeja(true); }
      n.s = pr.s;
      n.resta = Math.max(0, rt.total - pr.s);
      if (n.resta < 40 || dist(live.ll, n.alvo.ll) < 35) { chegou(); return; }
      var idx = -1;
      for (var i = 0; i < rt.passos.length; i++) if (rt.passos[i].s > pr.s + 15) { idx = i; break; }
      if (idx < 0) idx = rt.passos.length - 1;
      n.idx = idx;
      n.prox = rt.passos[idx];
      n.atual = rt.passos[Math.max(0, idx - 1)];
      n.dProx = Math.max(0, n.prox.s - pr.s);
      // falta da rota: do ponto atual até o fim
      var A = rt.pts[pr.i], B = rt.pts[Math.min(pr.i + 1, rt.pts.length - 1)], aqui = [A[0] + pr.t * (B[0] - A[0]), A[1] + pr.t * (B[1] - A[1])];
      // a seta fica sobre a rota quando o GPS está perto dela; parado, aponta para o sentido da rota
      n.carLL = pr.d <= lim ? aqui : live.ll;
      n.rumo = andando() ? live.heading : bussolaFresca() ? bus.h : dist(A, B) > 1 ? bearing(A, B) : (live.heading || 0);
      desenhaSeta();
      var resto = [aqui].concat(rt.pts.slice(pr.i + 1));
      n.lay.caso.setLatLngs(resto);
      n.lay.linha.setLatLngs(resto);
      // voz: a 2 km (em trechos longos), a 500 m e na hora da manobra
      if (n.voz && idx > 0) {
        var ths = [2000, 500, 90], leg = n.prox.s - (rt.passos[idx - 1] ? rt.passos[idx - 1].s : 0);
        for (var j = ths.length - 1; j >= 0; j--) {
          if (n.dProx <= ths[j]) {
            var key = idx + ':' + ths[j];
            if (!n.falou[key]) {
              for (var j2 = 0; j2 <= j; j2++) n.falou[idx + ':' + ths[j2]] = 1;
              if (!(ths[j] === 2000 && leg < 3000)) fala(ths[j] === 90 ? n.prox.t : 'Em ' + distFala(n.dProx) + ', ' + n.prox.t.charAt(0).toLowerCase() + n.prox.t.slice(1));
            }
            break;
          }
        }
      }
      navUi();
      if (live.follow) segue();
    }
    function chegou() {
      if (!nav || nav.chegou) return;
      nav.chegou = true;
      nav.lay.caso.setLatLngs([]);
      nav.lay.linha.setLatLngs([]);
      fala('Você chegou. ' + nav.alvo.nome);
      navUi();
    }
    function navStop() {
      if (!nav) return;
      var n = nav;
      nav = null;
      if (n.lay) { map.removeLayer(n.lay.caso); map.removeLayer(n.lay.linha); map.removeLayer(n.lay.alvo); }
      giraDesliga();
      if (live.marker && live.ll) { live.marker.setLatLng(live.ll).setIcon(iconeLivre()); live.navIco = false; }
      try { if (window.speechSynthesis) window.speechSynthesis.cancel(); } catch (e) { /* nada */ }
      navUi();
      if (n.gpsNosso && live.watch) stopGps(); else updateLive();
    }
    function navUi() {
      var top = q('.mp-navtop'), bot = q('.mp-navbot'), centro = q('.mp-centro');
      root.classList.toggle('mp-navon', !!nav);
      root.classList.toggle('mp-lado', !!nav && root.clientWidth > root.clientHeight * 1.15);
      top.hidden = bot.hidden = !nav;
      centro.hidden = !nav || live.follow || !live.ll;
      if (!nav) { top.innerHTML = bot.innerHTML = ''; return; }
      var n = nav, bv = q('[data-mp="nav-voz"]'), bn = q('[data-mp="nav-norte"]');
      bv.setAttribute('aria-pressed', String(n.voz)); bv.innerHTML = n.voz ? ICON.voz : ICON.mudo;
      bv.title = n.voz ? 'Voz ligada (toque para silenciar)' : 'Voz desligada (toque para ligar)'; bv.setAttribute('aria-label', bv.title);
      bn.setAttribute('aria-pressed', String(norteCima));
      bn.title = norteCima ? 'Norte para cima (toque para a direção do carro)' : 'Direção do carro para cima (toque para norte)'; bn.setAttribute('aria-label', bn.title);
      if (n.chegou) {
        top.innerHTML = NAV_ICO.chegada + '<div class="mp-nav-txt"><b>Você chegou</b><span>' + esc(n.alvo.nome) + '</span></div>';
        bot.innerHTML = (live.loc && live.loc.dist < 2000 ? '<div class="mp-stamp">' + esc(stampL(live.loc)) + '</div>' : '') +
          '<div class="mp-row">' + (opts.onPhoto ? '<button class="mp-btn" type="button" data-mp="foto" data-pid="' + esc(n.alvo.pid || '') + '">' + ICON.cam + 'Foto com carimbo</button>' : '') +
          '<button class="mp-btn mp-fim" type="button" data-mp="nav-fim">Encerrar</button></div>';
        return;
      }
      if (!n.rota) {
        top.innerHTML = NAV_ICO.rotat.replace('<circle', '<circle opacity=".5"') + '<div class="mp-nav-txt"><span>' + (live.err && !live.ll ? esc(live.err) : live.ll ? 'Calculando a rota…' : 'Procurando o GPS…') + '</span><small>Até ' + esc(n.alvo.nome) + '</small></div>';
        bot.innerHTML = '<div class="mp-row"><button class="mp-btn mp-fim" type="button" data-mp="nav-fim">Cancelar</button></div>';
        return;
      }
      var rt = n.rota, longe = n.dProx > 1500, ico = NAV_ICO[(longe ? n.atual : n.prox).tipo] || NAV_ICO.reto;
      var sub = longe && n.atual && n.atual !== n.prox ? n.atual.t : (n.prox.sub || '');
      top.innerHTML = ico + '<div class="mp-nav-txt"><b>' + fmtDist(n.dProx) + '</b><span>' + esc(n.prox.t) + '</span>' + (sub ? '<small>' + esc(sub) + '</small>' : '') + '</div>';
      var seg = rt.dur ? rt.dur * n.resta / Math.max(1, rt.total) : n.resta / (55 / 3.6);
      var fonte = rt.fonte === 'osrm' ? 'Caminho pelo OpenStreetMap' : rt.fonte === 'reta' ? 'Sem internet: linha reta até a rodovia' : 'Pela ' + rodovia + ' (eixo do SNV), funciona sem internet';
      // como no Google Maps: o tempo em destaque, distância e hora de chegada embaixo, e o Sair ao lado
      bot.innerHTML = '<div class="mp-nb"><div class="mp-nb-t"><b>' + fmtTempo(seg) + '</b><small>' + fmtDist(n.resta) + ' · chegada ' + hora(seg) + '</small></div>' +
        '<button class="mp-btn mp-fim" type="button" data-mp="nav-fim">Sair</button></div>' +
        '<small class="mp-nb-x">' + esc(n.alvo.nome) + (live.loc && live.loc.dist < 2000 ? ' · você no km ' + km2(live.loc.km) : '') + ' · ' + esc(fonte) + '</small>';
      // créditos e escala do mapa sobem para cima do cartão (em pé)
      root.style.setProperty('--mp-nb-h', bot.offsetHeight + 'px');
    }
    function visaoGeral() {
      if (!nav) return;
      live.follow = false;
      giraDesliga();
      navUi();
      var b = nav.rota && nav.rota.pts.length > 1 ? Lf.latLngBounds(nav.rota.pts) : Lf.latLngBounds([nav.alvo.ll].concat(live.ll ? [live.ll] : []));
      var L = livre(), W = root.clientWidth, H = root.clientHeight;
      map.fitBounds(b, { animate: !reduced(), paddingTopLeft: [L.x0 + 12, L.y0 + 12], paddingBottomRight: [W - L.x1 + 12, H - L.y1 + 12], maxZoom: 16 });
    }

    // ---------------- câmera da navegação
    // área do mapa que nenhum painel cobre (px dentro do .mp); a seta fica na parte de baixo dela
    var norteCima = lsGet(NORTE_KEY) === '1';
    var gira = { on: false, ang: 0, P: null, S: 0 }, mapEl = q('.mp-map');
    function livre() {
      var W = root.clientWidth, H = root.clientHeight, rr = root.getBoundingClientRect();
      var t = q('.mp-navtop').getBoundingClientRect(), b = q('.mp-navbot').getBoundingClientRect(), tl = q('.mp-tools').getBoundingClientRect();
      if (root.classList.contains('mp-lado')) {
        var x0 = Math.max(t.width ? t.right : 0, b.width ? b.right : 0) - rr.left;
        return { x0: x0 + 8, x1: (tl.width ? tl.left - rr.left : W) - 8, y0: 8, y1: H - 8 };
      }
      return { x0: 8, x1: W - 8, y0: (t.height ? t.bottom - rr.top : 0) + 8, y1: (b.height ? b.top - rr.top : H) - 8 };
    }
    function pontoCarro() {
      var L = livre();
      return root.classList.contains('mp-lado') ? [Math.round((L.x0 + L.x1) / 2), Math.round(L.y0 + (L.y1 - L.y0) * 0.68)]
        : [Math.round(root.clientWidth / 2), Math.round(L.y0 + (L.y1 - L.y0) * 0.72)];
    }
    // o quadro do mapa vira um quadrado em volta da seta, grande o bastante para cobrir a tela em qualquer ângulo, e gira
    function giraLiga(ang) {
      var P = pontoCarro(), W = root.clientWidth, H = root.clientHeight;
      var r = Math.ceil(Math.max(Math.hypot(P[0], P[1]), Math.hypot(W - P[0], P[1]), Math.hypot(P[0], H - P[1]), Math.hypot(W - P[0], H - P[1]))) + 8;
      if (!gira.on || !gira.P || Math.abs(gira.P[0] - P[0]) > 20 || Math.abs(gira.P[1] - P[1]) > 20 || gira.S < 2 * r) {
        gira.on = true; gira.P = P; gira.S = 2 * r;
        if (off) off.rend.options.padding = padOff();
        root.classList.add('mp-girando'); mapEl.classList.add('mp-gira');
        mapEl.style.width = mapEl.style.height = gira.S + 'px';
        mapEl.style.left = (P[0] - r) + 'px'; mapEl.style.top = (P[1] - r) + 'px';
        map.invalidateSize({ pan: false });
      }
      // pela menor volta: o ângulo acumula (de 359° para 1° gira 2°, não 358°)
      var d = ((ang - gira.ang) % 360 + 540) % 360 - 180;
      if (Math.abs(d) < 1 && mapEl.style.transform) return;
      gira.ang += d;
      mapEl.style.transform = 'rotate(' + (-gira.ang).toFixed(1) + 'deg)';
      map._mpRot = gira.ang.toFixed(1) + 'deg';
      root.style.setProperty('--mp-crot', map._mpRot);
      bussola();
      if (Math.abs(d) >= 2) giraRotulos();
    }
    function giraDesliga() {
      if (!gira.on) return;
      var car = nav && nav.carLL || live.ll, P = gira.P, z = map.getZoom();
      gira.on = false; gira.ang = 0; gira.P = null; gira.S = 0;
      if (off) off.rend.options.padding = padOff();
      root.classList.remove('mp-girando'); mapEl.classList.remove('mp-gira');
      mapEl.style.cssText = '';
      root.style.removeProperty('--mp-crot');
      map._mpRot = null;
      map.invalidateSize({ pan: false });
      if (car && P) centraEm(car, P, z, false);
      bussola();
      giraRotulos();
    }
    // põe o ponto ll na posição P da tela (mapa reto)
    function centraEm(ll, P, z, anim) {
      var W = root.clientWidth, H = root.clientHeight, pt = map.project(ll, z).subtract(Lf.point(P[0] - W / 2, P[1] - H / 2)), c = map.unproject(pt, z);
      if (!jaEsta(c, z)) map.setView(c, z, { animate: !!anim && !reduced() });
    }
    // os nomes (km, pontos, lugares) ficam em pé com o mapa girado
    function giraRotulos() {
      map.eachLayer(function (l) { var tt = l.getTooltip && l.getTooltip(); if (tt && tt._map && tt._container && tt._latlng) tt._updatePosition(); });
    }
    function bussola() {
      var sv = q('[data-mp="nav-norte"] svg');
      if (sv) sv.style.transform = gira.on ? 'rotate(' + (-gira.ang).toFixed(1) + 'deg)' : '';
    }
    function desenhaSeta() {
      if (!nav || !live.marker) return;
      var ll = nav.carLL || live.ll;
      if (!live.navIco) { live.marker.setIcon(Lf.divIcon({ className: 'mp-navcar', iconSize: [44, 44], iconAnchor: [22, 22], html: ICON.navcar })); live.navIco = true; live.rumoSeta = 0; }
      live.marker.setLatLng(ll);
      var d = (((nav.rumo || 0) - (live.rumoSeta || 0)) % 360 + 540) % 360 - 180;
      live.rumoSeta = (live.rumoSeta || 0) + d;
      var sv = live.marker.getElement() && live.marker.getElement().querySelector('svg');
      if (sv) sv.style.transform = 'rotate(' + live.rumoSeta.toFixed(1) + 'deg)';
    }
    // a câmera segue a seta: perto quando devagar, mais longe na estrada
    function segue(zFixo) {
      var ll = nav && nav.carLL || live.ll;
      if (!ll) return;
      var v = live.speed || 0, z = zFixo || (v > 22 ? 15 : v > 11 ? 16 : 17);
      if (norteCima || !nav) { giraDesliga(); centraEm(ll, pontoCarro(), z, true); return; }
      giraLiga(nav.rumo || 0);
      if (!jaEsta(ll, z)) map.setView(ll, z, { animate: !reduced() });
    }
    window.addEventListener('resize', function () { if (nav) { gira.P = null; setTimeout(function () { navUi(); if (live.follow) segue(); }, 150); } });
    // tocar no mapa girado: para de seguir e o mapa volta reto (o toque do Leaflet já conta com o quadro normal)
    root.addEventListener('pointerdown', function (e) {
      if (gira.on && e.target.closest && e.target.closest('.mp-map')) { live.follow = false; giraDesliga(); navUi(); }
    }, true);

    // ---------------- fotos da equipe no mapa (v170). opts.fotos vem do app: pode() (quem vê a aba Equipe da galeria),
    // padrao() (ligada no computador, desligada no celular, até a pessoa escolher), listar(), mini(id), pedir(ids),
    // nomeCt(cid), abrirGaleria(ids, nome). De longe, um quadrado por grupo com a contagem; de perto, os grupos se abrem
    // até a foto. Só os grupos na tela viram marcador e só a capa de cada um pede a miniatura. Desligada, não baixa nada.
    var FOTOS_KEY = 'diagrama-linear.mapa-fotos', fo = opts.fotos || null;
    var fot = { ini: false, on: false, lista: null, em: 0, carregando: null, dias: 0, ct: '', ctDe: null, z: null, proj: null, grupos: [], sel: null, hist: false, pula: false, depois: null, pedindo: {}, sem: {}, pedido: 0 };
    var fotosLayer = Lf.layerGroup().addTo(map);
    // três degraus (v185): de longe (régua de 100 km ou mais) bolinha com o número; a partir da régua de 50 km, miniatura
    // pequena de 40 px com haste curta; de perto (zoom 12, régua de 3 km ou menos), a miniatura grande com haste. A régua
    // (100 px no máximo) passa de 100 km para 50 km quando 100 px ficam abaixo de 100 km: menos de 1.000 m por pixel
    var FOTO_MEIO = 8, FOTO_PERTO = 12, MEIO_MPP = 1000, CAM = '<svg width="13" height="13" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true"><path d="M2 5h3l1.5-2h3L11 5h3v8H2z"/><circle cx="8" cy="9" r="2.3"/></svg>';
    map.createPane('mpFotos').style.zIndex = 430;
    function fotosPode() { return !!(fo && fo.pode && fo.pode()); }
    function fotosLigada0() { var v = lsGet(FOTOS_KEY); return v === '1' ? true : v === '0' ? false : !!(fo && fo.padrao && fo.padrao()); }
    function fotosCarrega(forca) {
      if (!fotosPode()) return Promise.resolve(null);
      if (fot.carregando) return fot.carregando;
      if (fot.lista && !forca && Date.now() - fot.em < 300000) return Promise.resolve(fot.lista);
      fotosConta();
      fot.carregando = Promise.resolve().then(function () { return fo.listar(); }).then(function (arr) {
        fot.lista = (arr || []).map(function (f) {
          var km = f.km != null && f.km !== '' && isFinite(f.km) ? Number(f.km) : null;
          var temLl = typeof f.lat === 'number' && typeof f.lng === 'number' && isFinite(f.lat) && isFinite(f.lng) && !(f.lat === 0 && f.lng === 0);
          var ll = temLl ? [f.lat, f.lng] : km != null && km >= eixoRef.kmMin && km <= eixoRef.kmMax ? eixoRef.at(km) : null;
          return ll ? { id: f.id, ll: ll, km: km, cid: f.cid || '', pnome: f.pnome || '', t: Date.parse(f.em) || 0 } : null;
        }).filter(Boolean).sort(function (a, b) { return (a.km == null ? 1e9 : a.km) - (b.km == null ? 1e9 : b.km); });
        fot.em = Date.now(); fot.z = null; fot.carregando = null;
        fotosOpcoes();
        return fot.lista;
      }, function () {
        fot.carregando = null;
        if (fot.on && !fot.lista) notify('Sem conexão com o banco: as fotos da equipe aparecem no mapa quando a conexão voltar.');
        fotosConta();
        return fot.lista;
      });
      return fot.carregando;
    }
    function fotosFiltradas() {
      var lim = fot.dias ? Date.now() - fot.dias * 86400000 : 0, ct = fot.ct;
      return (fot.lista || []).filter(function (f) { return (!lim || f.t >= lim) && (!ct || f.cid === ct); });
    }
    function fotosConta() {
      var el = q('.mp-ff-n');
      if (!el) return;
      if (!fot.lista) { el.textContent = fot.carregando ? 'Carregando fotos…' : 'Fotos'; return; }
      var n = fotosFiltradas().length;
      el.textContent = nf(n, 0) + (n === 1 ? ' foto' : ' fotos');
    }
    // contrato do mapa primeiro; depois os outros com foto, do que tem mais para o que tem menos
    // v300: os contratos com foto (e o do mapa, mesmo sem foto) ficam em fot.cts; a lista é montada ao abrir (lsAbre)
    function fotosOpcoes() {
      var ks = {};
      (fot.lista || []).forEach(function (f) { ks[f.cid] = 1; });
      if (fot.ctDe) ks[fot.ctDe] = 1;
      fot.cts = Object.keys(ks);
      if (fot.ct && !ks[fot.ct]) fot.ct = '';
      fotosCtRot();
      if (lsAb) lsFecha(false);
    }
    function fotosCtRot() {
      var cl = q('.mp-ff-cl'), cq = q('.mp-ff-cq'), cor = fot.ct && fo.corCt ? fo.corCt(fot.ct) : '';
      if (cl) cl.textContent = fot.ct ? ((fo.rotCt && fo.rotCt(fot.ct)) || (fo.nomeCt && fo.nomeCt(fot.ct)) || fot.ct) : 'Todos';
      if (cq) { cq.hidden = !cor; cq.style.background = cor || ''; }   // v283: o quadradinho da cor do contrato escolhido
    }
    var PERIODOS = [[0, 'Tudo', 'Todas as fotos'], [15, '15 dias', 'Últimos 15 dias'], [7, '7 dias', 'Últimos 7 dias']];
    function fotosPerRot() {
      var pl = q('.mp-ff-pl'), p = PERIODOS.filter(function (x) { return x[0] === fot.dias; })[0];
      if (pl) pl.textContent = p ? p[1] : 'Tudo';
    }
    function escolhePer(v) { fot.dias = Number(v) || 0; fot.z = null; fotosPerRot(); fotosFecha(); fotosAtualiza(); }
    // um contrato escolhido aqui vira o contrato do mapa (trecho, km, pontos e o nome no alto); "Todos" só tira o filtro
    function escolheCt(v) {
      fot.ct = v; fot.z = null; fotosFecha(); fotosCtRot();
      if (v && v !== fot.ctDe && fo.trocaCt && fo.trocaCt(v)) return;   // o render do contrato novo chama fotosSync
      fotosAtualiza();
      // o mapa ficou no contrato aberto (a Supervisora, que vale no trecho todo, ou um contrato sem mapa para a pessoa):
      // a vista vai até as fotos do filtro
      var ls = v && v !== fot.ctDe ? fotosFiltradas() : [];
      if (ls.length) map.fitBounds(Lf.latLngBounds(ls.map(function (f) { return f.ll; })).pad(0.1), { maxZoom: 16, animate: !reduced(), paddingTopLeft: [20, 120], paddingBottomRight: [20, 60] });
    }

    // ---------------- v300: a lista de escolha do filtro de fotos (Período e Contrato), no lugar da caixa do sistema.
    // No computador abre embaixo do botão, dentro do mapa; no celular, uma folha de baixo com fundo escuro. Os contratos vêm
    // por grupo, na ordem do resto do site (Pontos críticos, OAEs, Sinalização, Conservação, Supervisora), cada um com a cor,
    // o nome completo, quantas fotos tem no período escolhido e uma barrinha do tamanho dessa quantidade
    var GR_FOTO = [['pc', 'Pontos críticos'], ['oae', 'OAEs Proarte'], ['oaesp', 'OAEs sem Proarte'], ['sinal', 'Sinalização'], ['conserva', 'Conservação'], ['sup', 'Supervisora']];
    var OK_SVG = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m5 12.5 4.5 4.5L19 7.5"/></svg>';
    var lsAb = null;
    function lsCelular() { try { return window.matchMedia('(max-width:560px)').matches; } catch (e) { return false; } }
    function lsConta(dias, ct) {
      var lim = dias ? Date.now() - dias * 86400000 : 0, n = 0;
      (fot.lista || []).forEach(function (f) { if ((!lim || f.t >= lim) && (!ct || f.cid === ct)) n++; });
      return n;
    }
    function lsItem(v, on, cor, nome, n, extra) {
      return '<button type="button" class="mp-ls-i" role="menuitemradio" aria-checked="' + on + '" data-v="' + esc(v) + '"' + (cor ? ' style="--c:' + esc(cor) + '"' : '') + '>' +
        (cor !== null ? '<i class="mp-ls-q' + (cor ? '' : ' todos') + '" aria-hidden="true"></i>' : '') +
        '<span class="mp-ls-n"><b>' + esc(nome) + '</b>' + (extra || '') + '</span>' +
        '<span class="mp-ls-c' + (n ? '' : ' zero') + '">' + nf(n, 0) + '<span class="sr-only"> ' + (n === 1 ? 'foto' : 'fotos') + '</span></span><span class="mp-ls-ok">' + OK_SVG + '</span></button>';
    }
    function lsHtml(qual) {
      var per = PERIODOS.filter(function (x) { return x[0] === fot.dias; })[0] || PERIODOS[0], h, tit, sub;
      if (qual === 'per') {
        tit = 'Período das fotos';
        sub = 'Contrato: ' + (fot.ct ? (fo.nomeCt ? fo.nomeCt(fot.ct) : fot.ct) : 'todos');
        h = PERIODOS.map(function (p) { return lsItem(String(p[0]), p[0] === fot.dias, null, p[2], lsConta(p[0], fot.ct)); }).join('');
      } else {
        tit = 'Fotos por contrato';
        sub = 'Período: ' + per[2].toLowerCase();
        var n = {}, max = 1, grs = {};
        (fot.cts || []).forEach(function (k) { n[k] = lsConta(fot.dias, k); if (n[k] > max) max = n[k]; });
        h = lsItem('', !fot.ct, '', 'Todos os contratos', lsConta(fot.dias, ''));
        (fot.cts || []).forEach(function (k) { var g = (fo.grupoCt && fo.grupoCt(k)) || ''; (grs[g] = grs[g] || []).push(k); });
        var ordem = GR_FOTO.concat([['', 'Outros']]).filter(function (g) { return grs[g[0]]; });
        ordem.forEach(function (g) {
          var ks = grs[g[0]].sort(function (a, b) { return n[b] - n[a] || String(fo.nomeCt ? fo.nomeCt(a) : a).localeCompare(String(fo.nomeCt ? fo.nomeCt(b) : b), 'pt-BR'); });
          if (ordem.length > 1 || g[0]) h += '<div class="mp-ls-cap" role="presentation">' + esc(g[1]) + '</div>';
          h += ks.map(function (k) {
            var cor = (fo.corCt && fo.corCt(k)) || '#59615D', w = Math.round(100 * n[k] / max);
            var tag = k === fot.ctDe && !G ? '<em class="mp-ls-tag">este mapa</em>' : '';
            return lsItem(k, k === fot.ct, cor, ((fo.nomeCt ? fo.nomeCt(k) : k) || 'Sem contrato'), n[k],
              tag + '<span class="mp-ls-bar" aria-hidden="true"><span style="width:' + (n[k] ? Math.max(3, w) : 0) + '%"></span></span>');
          }).join('');
        });
      }
      return '<div class="mp-ls-top"><div><b>' + esc(tit) + '</b><span>' + esc(sub) + '</span></div>' +
        '<button type="button" class="mp-ls-x" data-ls="x" aria-label="Fechar">×</button></div>' +
        '<div class="mp-ls-l" role="menu" aria-label="' + esc(tit) + '">' + h + '</div>';
    }
    function lsFora(e) { if (lsAb && !lsAb.el.contains(e.target) && !lsAb.btn.contains(e.target)) lsFecha(false); }
    function lsFecha(foco) {
      if (!lsAb) return;
      var a = lsAb;
      lsAb = null;
      document.removeEventListener('pointerdown', lsFora, true);
      window.removeEventListener('resize', lsReposiciona);
      if (a.el.parentNode) a.el.parentNode.removeChild(a.el);
      if (a.fundo && a.fundo.parentNode) a.fundo.parentNode.removeChild(a.fundo);
      a.btn.setAttribute('aria-expanded', 'false');
      if (foco) { try { a.btn.focus({ preventScroll: true }); } catch (e) { /* navegador antigo */ } }
    }
    // no computador: embaixo do botão, sem sair do mapa (a altura que sobra embaixo vira a altura máxima, com rolagem)
    function lsReposiciona() {
      if (!lsAb || lsAb.cel) return;
      var rr = root.getBoundingClientRect(), br = lsAb.btn.getBoundingClientRect(), el = lsAb.el;
      var w = Math.min(el.offsetWidth, rr.width - 20), left = Math.max(10, Math.min(br.left - rr.left, rr.width - w - 10)), top = br.bottom - rr.top + 6;
      el.style.left = left + 'px';
      el.style.top = top + 'px';
      el.style.maxHeight = Math.max(180, rr.height - top - 12) + 'px';
    }
    function lsAbre(qual, btn) {
      if (lsAb) { var era = lsAb.qual; lsFecha(false); if (era === qual) return; }
      if (!fot.lista) return;
      var cel = lsCelular(), el = document.createElement('div');
      el.className = 'mp-ls ' + (cel ? 'cel' : 'pc') + ' mp-ls-' + qual;
      el.setAttribute('role', 'dialog');
      el.setAttribute('aria-label', qual === 'per' ? 'Período das fotos' : 'Contrato das fotos');
      el.innerHTML = lsHtml(qual);
      var fundo = null;
      if (cel) {
        // fora do mapa (que corta o que passa da borda), por cima de tudo, até da tela cheia
        fundo = document.createElement('div');
        fundo.className = 'mp-ls-fundo';
        document.body.appendChild(fundo);
        document.body.appendChild(el);
      } else root.appendChild(el);
      lsAb = { qual: qual, btn: btn, el: el, fundo: fundo, cel: cel };
      btn.setAttribute('aria-expanded', 'true');
      lsReposiciona();
      window.addEventListener('resize', lsReposiciona);
      setTimeout(function () { if (lsAb && lsAb.el === el) document.addEventListener('pointerdown', lsFora, true); }, 0);
      el.addEventListener('click', function (e) {
        if (e.target.closest('[data-ls="x"]')) { lsFecha(true); return; }
        var it = e.target.closest('.mp-ls-i');
        if (!it) return;
        var v = it.getAttribute('data-v');
        lsFecha(true);
        if (qual === 'per') escolhePer(v); else escolheCt(v);
      });
      el.addEventListener('keydown', function (e) {
        var its = [].slice.call(el.querySelectorAll('.mp-ls-i')), i = its.indexOf(document.activeElement);
        if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); lsFecha(true); }
        else if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); var j = i < 0 ? 0 : (i + (e.key === 'ArrowDown' ? 1 : its.length - 1)) % its.length; its[j].focus(); }
        else if (e.key === 'Home' || e.key === 'End') { e.preventDefault(); its[e.key === 'Home' ? 0 : its.length - 1].focus(); }
        else if (e.key === 'Tab') lsFecha(false);
      });
      var sel = el.querySelector('.mp-ls-i[aria-checked="true"]') || el.querySelector('.mp-ls-i');
      if (sel) {
        try { sel.focus({ preventScroll: true }); } catch (e2) { sel.focus(); }
        if (sel.scrollIntoView && sel !== el.querySelector('.mp-ls-i')) sel.scrollIntoView({ block: 'nearest' });
      }
    }
    // marcadores por grupo (capa, quantidade e posição): ao arrastar, os grupos que não mudaram ficam como estão
    var fotMks = {};
    function fotosLimpa() { fotosLayer.clearLayers(); fotMks = {}; fot.grupos = []; }
    function fotosDesenha() {
      fot.grupos = [];
      if (!fot.on || !fot.lista) { fotosLimpa(); return; }
      var z = map.getZoom(), mpp = 40075016.686 * Math.cos(map.getCenter().lat * Math.PI / 180) / (256 * Math.pow(2, z));
      var longe = mpp >= MEIO_MPP, medio = !longe && z < FOTO_PERTO;
      if (fot.z !== z || !fot.proj) {
        fot.z = z;
        fot.proj = fotosFiltradas().map(function (f) { var p = map.project(f.ll, z); return { f: f, x: p.x, y: p.y }; });
      }
      // grupos: cada foto entra no primeiro grupo a menos de 64 px; as fotos vêm na ordem do km, então os grupos seguem a rodovia
      var pb = map.getPixelBounds(), PAD = 90, R2 = 64 * 64, gs = [];
      fot.proj.forEach(function (o) {
        if (o.x < pb.min.x - PAD || o.x > pb.max.x + PAD || o.y < pb.min.y - PAD || o.y > pb.max.y + PAD) return;
        for (var i = 0; i < gs.length; i++) {
          var g = gs[i], dx = o.x - g.x0, dy = o.y - g.y0;
          if (dx * dx + dy * dy < R2) { g.l.push(o.f); g.sx += o.x; g.sy += o.y; if (o.f.t > g.capa.t) g.capa = o.f; return; }
        }
        gs.push({ x0: o.x, y0: o.y, sx: o.x, sy: o.y, l: [o.f], capa: o.f });
      });
      var selId = fot.sel ? fot.sel.capa.id : '';   // o grupo aberto continua marcado se o mapa se mexer (pela foto da capa)
      var novos = {}, mudou = false;
      gs.forEach(function (g) {
        var n = g.l.length, um = n === 1, cx = g.sx / n, cy = g.sy / n;
        var key = z + '|' + g.capa.id + '|' + n + '|' + Math.round(cx) + ',' + Math.round(cy), mk = fotMks[key];
        var w = longe ? 64 : medio || um ? 40 : 50, h = longe ? 36 : w + (medio ? 14 : 30);
        g.ll = map.unproject([cx, cy], z);
        if (!mk) {
          mudou = true;
          var m = fo.mini(g.capa.id), r = fotosResumo(g);
          mk = Lf.marker(g.ll, {
            pane: 'mpFotos', keyboard: true, riseOnHover: true, title: r.tit + ' · ' + r.l1,
            icon: Lf.divIcon({ className: 'mp-ph' + (longe ? ' mp-phb' : medio ? ' md' : um ? ' um' : ''), iconSize: [w, h], iconAnchor: [w / 2, h],
              html: longe ? '<span>' + CAM + nf(n, 0) + '</span>'
                : '<i' + (m ? ' style="background-image:url(&quot;' + m + '&quot;);background-size:cover"' : '') + '></i>' + (um ? '' : '<b>' + nf(n, 0) + '</b>') })
          }).addTo(fotosLayer);
          mk.on('click', function () { var g1 = mk._mpG; if (g1.l.length === 1 && fo.verFoto) { fotosFecha(); fotosVer(g1, g1.l[0].id); } else fotosAbre(g1); });
          var el0 = mk.getElement();
          if (el0) { el0.setAttribute('role', 'button'); el0.setAttribute('aria-label', (um ? '1 foto' : nf(n, 0) + ' fotos') + ': ' + r.tit); }
        }
        delete fotMks[key];
        novos[key] = mk;
        mk._mpG = g;
        var el = mk.getElement();
        if (el) el.classList.toggle('sel', !!selId && g.l.some(function (f) { return f.id === selId; }));
        g.mk = mk;
        fot.grupos.push(g);
      });
      Object.keys(fotMks).forEach(function (k) { mudou = true; fotosLayer.removeLayer(fotMks[k]); });
      fotMks = novos;
      // de longe não há miniatura: nada é baixado até aproximar
      if (!longe) fotosPedeMinis(fot.grupos.map(function (g) { return g.capa.id; }));
      if (mudou) pedeArrumar();   // os nomes e os km que caem embaixo de uma foto saem (arrumaRotulos)
    }
    function fotosPedeMinis(ids) {
      var falta = ids.filter(function (id) { return !fo.mini(id) && !fot.pedindo[id] && !fot.sem[id]; });
      if (!falta.length || !fo.pedir) return;
      falta.forEach(function (id) { fot.pedindo[id] = 1; });
      Promise.resolve().then(function () { return fo.pedir(falta); }).then(function () {
        falta.forEach(function (id) { delete fot.pedindo[id]; if (!fo.mini(id)) fot.sem[id] = 1; });
        fotosPoeMinis();
      }, function () { falta.forEach(function (id) { delete fot.pedindo[id]; }); });
    }
    function fotosPoeMinis() {
      fot.grupos.forEach(function (g) {
        var m = fo.mini(g.capa.id), el = g.mk && g.mk.getElement(), i = el && el.querySelector('i');
        if (m && i && !i.style.backgroundSize) { i.style.backgroundImage = "url('" + m + "')"; i.style.backgroundSize = 'cover'; }
      });
      Array.prototype.forEach.call(root.querySelectorAll('.mp-fc-f img[data-id]'), function (im) {
        var m = fo.mini(im.dataset.id);
        if (m && im.getAttribute('src') !== m) im.src = m;
      });
    }
    var fotosRaf = 0;
    function fotosAtualiza() { if (fotosRaf) return; fotosRaf = requestAnimationFrame(function () { fotosRaf = 0; fotosDesenha(); fotosConta(); }); }
    map.on('moveend', function () { if (fot.on) fotosAtualiza(); });
    function fotosLiga(on, semGuardar) {
      fot.on = !!on && fotosPode();
      var bt = q('[data-mp="fotos"]');
      if (bt) bt.setAttribute('aria-pressed', String(fot.on));
      q('.mp-ffil').hidden = !fot.on;
      root.classList.toggle('com-ff', fot.on);   // v283: no celular, no mapa de todos, a barra ganha uma linha só dela
      if (!semGuardar) lsSet(FOTOS_KEY, fot.on ? '1' : '0');
      if (!fot.on) { lsFecha(false); fotosFecha(); fotosLimpa(); pedeArrumar(); return; }
      fotosConta();
      fotosCarrega().then(function () { fot.z = null; if (fot.on) { fotosDesenha(); fotosConta(); } pedeArrumar(); });
    }
    // a cada render: mostra o botão para quem pode; no contrato novo, as fotos vêm filtradas nele
    function fotosSync(c) {
      var pode = fotosPode(), bt = q('[data-mp="fotos"]');
      if (bt) bt.hidden = !pode;
      if (!pode) { if (fot.on) fotosLiga(false, true); fot.ini = false; fot.lista = null; return; }
      var cid = c ? c.id : '';
      if (cid !== fot.ctDe) { fot.ctDe = cid; fot.ct = cid; fot.z = null; fotosFecha(); fotosOpcoes(); }
      if (!fot.ini) { fot.ini = true; fotosLiga(fotosLigada0(), true); return; }
      if (fot.on) { fotosCarrega().then(function () { if (fot.on) fotosAtualiza(); }); fotosAtualiza(); }
    }
    function quando(t) {
      if (!t) return '';
      var d = Math.floor((new Date().setHours(0, 0, 0, 0) - new Date(t).setHours(0, 0, 0, 0)) / 86400000);
      return d <= 0 ? 'hoje' : d === 1 ? 'ontem' : 'há ' + d + ' dias';
    }
    function fotosResumo(g) {
      var nomesP = [], cts = {}, k0 = Infinity, k1 = -Infinity, tmax = 0;
      g.l.forEach(function (f) {
        if (f.pnome && nomesP.indexOf(f.pnome) < 0) nomesP.push(f.pnome);
        cts[f.cid] = (cts[f.cid] || 0) + 1;
        if (f.km != null) { if (f.km < k0) k0 = f.km; if (f.km > k1) k1 = f.km; }
        if (f.t > tmax) tmax = f.t;
      });
      var cl = Object.keys(cts).sort(function (a, b) { return cts[b] - cts[a]; }).map(function (k) { return (fo.nomeCt ? fo.nomeCt(k) : k) || 'Sem contrato'; });
      var tit = nomesP.length === 1 ? nomesP[0] : nomesP.length > 1 ? nomesP.slice(0, 2).join(', ') + (nomesP.length > 2 ? ' e mais ' + (nomesP.length - 2) : '') : cl[0];
      if (nomesP.length === 1 && /^P\s?\d+$/i.test(nomesP[0]) && cl.length === 1) tit = nomesP[0] + ' · ' + cl[0];
      var n = g.l.length;
      return {
        tit: tit,
        l1: (n === 1 ? '1 foto' : nf(n, 0) + ' fotos') + (k0 <= k1 ? ' · km ' + km2(k0) + (k1 - k0 >= 0.005 ? ' a ' + km2(k1) : '') : ''),
        l2: cl.slice(0, 2).join(' e ') + (cl.length > 2 ? ' e mais ' + (cl.length - 2) : '') + (tmax ? ' · ' + (n === 1 ? 'tirada ' : 'a última ') + quando(tmax) : ''),
        km: k0 <= k1 ? [k0, k1] : null
      };
    }
    function fotosAbre(g) {
      fot.sel = g;
      var r = fotosResumo(g), largo = root.clientWidth > 700, max = largo ? 12 : 9, l = g.l.slice().sort(function (a, b) { return b.t - a.t; });
      var tira = l.slice(0, max).map(function (f) {
        var m = fo.mini(f.id), d = f.t ? new Date(f.t) : null;
        var dia = d ? String(d.getDate()).padStart(2, '0') + '/' + String(d.getMonth() + 1).padStart(2, '0') : '';
        return '<button class="mp-fc-f" type="button" data-mp="' + (fo.verFoto ? 'fc-foto' : 'fc-gal') + '" data-id="' + esc(f.id) + '" aria-label="Abrir a foto' + (dia ? ' de ' + esc(dia) : '') + '"><img alt="" data-id="' + esc(f.id) + '"' + (m ? ' src="' + m + '"' : '') + '><span>' + esc(dia) + '</span>' + (f.km != null ? '<span>km ' + esc(km2(f.km)) + '</span>' : '') + '</button>';
      }).join('') + (l.length > max ? '<button class="mp-fc-f" type="button" data-mp="fc-gal" aria-label="Ver as ' + nf(l.length, 0) + ' fotos na galeria"><span class="mp-fc-mais">+' + nf(l.length - max, 0) + '</span><span class="mp-fc-vt">ver todas</span></button>' : '');
      var el = q('.mp-fcard');
      el.innerHTML = '<div class="mp-fc-top"><div><b>' + esc(r.tit) + '</b><span>' + esc(r.l1) + '</span><span>' + esc(r.l2) + '</span></div>' +
        '<button class="mp-fc-x" type="button" data-mp="fc-fecha" aria-label="Fechar">×</button></div>' +
        '<div class="mp-fc-tira">' + tira + '</div>' +
        '<div class="mp-fc-bt"><button class="mp-btn mp-fc-pri" type="button" data-mp="fc-gal">' + (l.length === 1 ? 'Abrir na galeria' : 'Ver as ' + nf(l.length, 0) + ' na galeria') + '</button>' +
        (l.length > 1 || map.getZoom() < 15 ? '<button class="mp-btn" type="button" data-mp="fc-perto">Aproximar</button>' : '') + '</div>';
      el.hidden = false;
      // o Voltar do celular fecha o cartão (app.js chama voltar() no popstate)
      if (!fot.hist) { try { history.pushState({ mpFoto: 1 }, ''); fot.hist = true; } catch (e) { /* sem histórico */ } }
      fotosPedeMinis(l.slice(0, max).map(function (f) { return f.id; }));
      fotosAtualiza();
    }
    function fotosFecha(porVoltar, depois) {
      var el = q('.mp-fcard'), aberto = !!fot.sel || (el && !el.hidden);
      fot.sel = null;
      if (el) { el.hidden = true; el.innerHTML = ''; }
      if (aberto && fot.on) fotosAtualiza();
      if (fot.hist && !porVoltar) {
        fot.hist = false; fot.pula = true; fot.depois = depois || null;
        var n = ++fot.pedido;
        setTimeout(function () { if (fot.pula && n === fot.pedido) { fot.pula = false; var d = fot.depois; fot.depois = null; if (d) d(); } }, 700);
        try { history.back(); } catch (e) { fot.pula = false; fot.depois = null; if (depois) depois(); }
        return;
      }
      fot.hist = false;
      if (depois) depois();
    }
    // popstate: true = era o cartão (ou a volta que ele mesmo pediu) e já foi tratado
    function voltar() {
      if (fot.pula) { fot.pula = false; var d = fot.depois; fot.depois = null; if (d) d(); return true; }
      if (fot.sel) {
        var vis = root.getClientRects().length > 0;
        fot.hist = false; fotosFecha(true);
        return vis;   // com o mapa escondido (outra página por cima), o app trata a volta
      }
      return false;
    }
    function fotosNome(g) {
      var r = fotosResumo(g);
      return 'Mapa · ' + (r.km ? 'km ' + nf(r.km[0], 1) + (r.km[1] - r.km[0] >= 0.05 ? ' a ' + nf(r.km[1], 1) : '') : r.tit);
    }
    // "Ir para o lugar": fecha o cartão (se estiver aberto) e aproxima onde a foto foi tirada
    function fotosVer(g, id) {
      var l = g.l.slice().sort(function (a, b) { return b.t - a.t; });
      fo.verFoto(l.map(function (f) { return f.id; }), id || l[0].id, fotosNome(g), function (idF) {
        var f = l.filter(function (x) { return x.id === idF; })[0];
        if (!f) return;
        var vai = function () { map.setView(f.ll, Math.max(map.getZoom(), 18), { animate: !reduced() }); };
        if (fot.sel) fotosFecha(false, vai); else vai();
      });
    }
    function fotosAcao(act, b) {
      if (act === 'fotos') { fotosLiga(!fot.on); return; }
      if (act === 'fc-fecha') { fotosFecha(); return; }
      var g = fot.sel;
      if (!g) return;
      if (act === 'fc-perto') {
        var bb = Lf.latLngBounds(g.l.map(function (f) { return f.ll; }));
        fotosFecha();
        // pelo menos dois degraus de zoom (e nunca abaixo das miniaturas): num grupo longo, que já caberia na tela, centra na
        // foto do meio pelo km (o centro do grupo pode cair fora da rodovia)
        var zMin = Math.min(18, Math.max(FOTO_MEIO, map.getZoom() + 2));
        if (map.getBoundsZoom(bb.pad(0.15), false, Lf.point(40, 180)) < zMin) map.setView(g.l[Math.floor(g.l.length / 2)].ll, zMin, { animate: !reduced() });
        else map.fitBounds(bb.pad(0.15), { maxZoom: 18, animate: !reduced(), paddingTopLeft: [20, 120], paddingBottomRight: [20, 60] });
        return;
      }
      // v191: a foto abre por cima do mapa, na ordem do cartão (a mais nova primeiro); o cartão continua aberto embaixo
      if (act === 'fc-foto' && fo.verFoto) { fotosVer(g, b.getAttribute('data-id')); return; }
      if (act === 'fc-gal' && fo.abrirGaleria) {
        var ids = g.l.map(function (f) { return f.id; }), nome = fotosNome(g);
        fotosFecha(false, function () { fo.abrirGaleria(ids, nome); });
      }
    }
    root.addEventListener('keydown', function (e) { if (e.key === 'Escape' && fot.sel) { e.stopPropagation(); fotosFecha(); } });

    // ---------------- eventos
    root.addEventListener('click', function (e) {
      var chip = e.target.closest('.mp-chip');
      if (chip) { focusPoint(Number(chip.dataset.i)); return; }
      var base = e.target.closest('[data-base]');
      if (base) { setBase(base.dataset.base); basesMenu(false); return; }
      var b = e.target.closest('[data-mp]');
      if (!(b && b.dataset.mp === 'bases')) basesMenu(false);
      if (!b) return;
      var act = b.dataset.mp;
      if (act === 'bases') { var g = q('.mp-bases'); basesMenu(g && g.hidden); return; }
      if (act === 'rota') { startNav({ km: Number(b.dataset.km), nome: b.dataset.nome || 'destino', pid: b.dataset.pid || '' }); return; }
      if (act === 'nav-fim') { navStop(); return; }
      if (act === 'nav-ver') { visaoGeral(); return; }
      if (act === 'nav-norte') { norteCima = !norteCima; lsSet(NORTE_KEY, norteCima ? '1' : '0'); live.follow = true; navUi(); segue(); return; }
      if (act === 'nav-voz') { if (nav) { nav.voz = !nav.voz; lsSet(VOZ_KEY, nav.voz ? '1' : '0'); if (!nav.voz) try { window.speechSynthesis.cancel(); } catch (e2) { /* nada */ } navUi(); } return; }
      if (act === 'mais') { var tl = q('.mp-tools'), ab = !tl.classList.contains('abertas'); tl.classList.toggle('abertas', ab); b.setAttribute('aria-expanded', String(ab)); pedeArrumar(); return; }
      if (act === 'ff-per' || act === 'ff-ct') { lsAbre(act === 'ff-per' ? 'per' : 'ct', b); return; }
      if (act === 'fotos' || act.indexOf('fc-') === 0) { fotosAcao(act, b); return; }
      if (act === 'gct-abre' || act === 'gct-enq' || act === 'gct-fotos') { gCtAcao(act, b.dataset.id || ''); return; }
      if (act === 'full') { if (isFull) closeFull(); else openFull(); }
      else if (act === 'fit') fit();
      else if (act === 'kml') exportKml();
      else if (act === 'foto') { if (opts.onPhoto) opts.onPhoto(b.dataset.pid || ''); }
      else if (act === 'abrir') { if (opts.onOpen) { map.closePopup(); opts.onOpen(b.dataset.pid || ''); } }
      // Proarte / Não atendidas: desligar o único grupo ligado liga o outro (o mapa nunca fica sem OAE nenhuma)
      else if (act === 'cam') {
        var k = b.dataset.k, o2 = k === 'ct' ? 'ex' : 'ct';
        camadas[k] = !camadas[k];
        if (!camadas[k] && !camadas[o2]) camadas[o2] = true;
        lsSet(EX_KEY, camadas.ex ? '1' : '0');
        map.closePopup(); render();
      }
      else if (act === 'gps') {
        if (!opts.gps) { if (q('.mp-live').hidden) noGpsCard(); else liveCard(''); setGpsBtn(); }
        else if (live.watch) stopGps(); else startGps();
      }
      else if (act === 'gps-stop') stopGps();
      else if (act === 'close-live') { live.err = ''; liveCard(''); setGpsBtn(); }
      else if (act === 'follow') { live.follow = !live.follow; if (live.follow && live.ll) { if (nav) { navUi(); segue(); } else map.panTo(live.ll, { animate: !reduced() }); } updateLive(); }
    });
    map.on('click', function (e) { basesMenu(false); if (fot.sel) { fotosFecha(); return; } if (gAlvoToque(e)) return; if (gCtSel) { gCtSel = null; gPede(); } });

    return {
      render: render,
      show: function () { setTimeout(function () { map.invalidateSize(); if (G) { gAplicaJan(); gPede(); } else if (!bounds || fitPend) fit(); }, 30); },
      // v174, mapa de todos os contratos: geral(d) troca os itens e trechos (da visão geral) e redesenha; janela(a, b) enquadra o
      // km a–b do eixo; faixa() diz o km do eixo na tela; foca(key) traz à vista o item escolhido na lista ou na busca
      geral: function (d) { gd = d || gd; if (G) render(); },
      janela: function (a, b) { gJan = [a, b]; gAplicaJan(); },
      // a legenda da visão geral (debaixo do mapa): tocar num contrato enquadra o trecho dele
      enquadra: function (id) { gCtAcao('gct-enq', id); },
      // v189: o cartão (fora do mapa) leva a outra tela: sai da tela cheia antes
      sairCheia: function () { closeFull(); },
      faixa: gFaixa,
      // area: { top, bottom } da tela que fica à vista (no celular, entre a barra do topo e a folha do cartão): o item vai para lá
      // perto (v235, "Ver no mapa" do cartão da tela inicial): aproxima sempre no item (um ponto, até a régua de uns 2 km;
      // um trecho, até ele caber na parte livre da tela)
      foca: function (key, area, perto) {
        // v194: o item aberto pela lista ou pela busca também fecha o cartão do contrato (o toque no mapa já fechava, em clique)
        if (gCtSel) { gCtSel = null; map.closePopup(); gPede(); }
        var x = null;
        gd.itens.forEach(function (y) { if (y.key === key) x = y; });
        var ll = x && gLinha(x);
        if (!ll || !map.getSize().x) return;
        var bb = Lf.latLngBounds(ll), vb = map.getBounds().pad(-0.12), dentro = vb.contains(bb);
        // v192: com os números (poucos contratos de pontos), aproxima até o nome aparecer (régua de 1 km ou menos)
        var zI = x.num != null ? Math.max(map.getZoom(), Math.min(15, map.getBoundsZoom(bb.pad(0.6)))) : 0;
        var zP = 0;
        if (perto) {
          var cR = map.getContainer().getBoundingClientRect();
          var livre = area ? Math.max(120, Math.min(cR.bottom, area.bottom) - Math.max(cR.top, area.top) - 66) : cR.height;
          zP = Math.max(zI, Math.min(ll.length > 1 ? 15 : 14, map.getBoundsZoom(bb.pad(0.4), false, Lf.point(48, Math.min(Math.max(0, cR.height - 80), Math.max(0, cR.height - livre) + 64)))));
        }
        if (area) {
          if (zP) map.setView(bb.getCenter(), zP, { animate: false });
          else if (zI && map.getZoom() < zI) map.setView(bb.getCenter(), zI, { animate: false });
          else if (!dentro) map.setView(bb.getCenter(), Math.max(map.getZoom(), 11), { animate: false });
          var c = map.getContainer().getBoundingClientRect(), p = map.latLngToContainerPoint(bb.getCenter());
          var y = c.top + p.y, x0 = c.left + p.x, topo = Math.max(c.top, area.top) + 36, base = Math.min(c.bottom, area.bottom) - 30;
          if (base - topo < 50) return;
          var dy = perto || y < topo || y > base ? y - (topo + base) / 2 : 0, dx = x0 < c.left + 30 || x0 > c.right - 70 ? x0 - (c.left + c.right) / 2 : 0;
          if (dx || dy) map.panBy([dx, dy], { animate: !reduced() });
          return;
        }
        if (zP) { map.setView(bb.getCenter(), zP, { animate: !reduced() }); return; }
        if (zI && (map.getZoom() < zI || !dentro)) { map.setView(bb.getCenter(), zI, { animate: !reduced() }); return; }
        if (dentro) return;
        if (map.getZoom() < 11) map.fitBounds(bb.pad(0.5), { maxZoom: 13, animate: !reduced(), paddingTopLeft: [16, 64], paddingBottomRight: [16, 40] });
        else map.panTo(bb.getCenter(), { animate: !reduced() });
      },
      // saiu do Mapa: desliga o GPS ao vivo e a tela sempre acesa (gastavam bateria sem ninguém ver). true = estava ligado
      pausa: function () { if (live.watch == null && !nav) return false; stopGps(); return true; },
      invalidate: function () { map.invalidateSize(); },
      openFull: openFull,
      closeFull: closeFull,
      isFull: function () { return isFull; },
      exportKml: exportKml,
      buildKml: buildKml,
      // v283: o km escrito na busca do alto ("Ver no mapa") marca o km e leva o mapa até ele
      irKm: function (v) { goKm(v); },
      // abre o ponto pelo id (vindo da visão geral)
      foco: function (id) { for (var j = 0; j < pts.length; j++) if (pts[j].p.id === id) { focusPoint(j); return true; } return false; },
      // liga as OAEs a mais (da tela inicial, faixa "OAEs 230") e, com id, abre a escolhida
      extras: function (id) {
        camadas.ex = true; lsSet(EX_KEY, '1'); render();
        for (var j = 0; id && j < pts.length; j++) if (pts[j].ex && pts[j].p.id === id) { focusPoint(j); return true; }
        return false;
      },
      // Voltar do celular com o cartão das fotos aberto (true = tratado aqui)
      voltar: voltar,
      ref: ref,
      map: map
        };
  }

  MapaSNV.Ref = Ref;
  window.MapaSNV = MapaSNV;
})();
