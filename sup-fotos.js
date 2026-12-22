/* v441 (22/12/2026, correção 5): fotos repetidas nos anexos da medição da supervisora.
   Lê as fotos de um PDF (as imagens de cada página), tira de cada uma uma impressão de 256 bits (o contorno claro/escuro da foto reduzida a
   17 × 16) e compara com as dos meses já entregues. A foto salva de novo, em outro tamanho ou qualidade, continua com a impressão quase
   igual; por arquivo idêntico não se acharia nenhuma (teste do P05A de julho × junho da equipe: 14 repetidas, nenhuma com o mesmo arquivo).
   Precisa de lib/pdf-lib.min.js (global PDFLib). Nada sai do computador. */
(function (raiz) {
  'use strict';
  var W = 17, H = 16, LIM = 14, MIN = 180;   // LIM: bits diferentes (de 256) para ainda ser a mesma foto; MIN: menor lado que conta como foto
  function P() { var x = raiz.PDFLib; if (!x) throw new Error('a biblioteca de PDF não carregou'); return x; }
  function nome(d, k) { return d.lookup(P().PDFName.of(k)); }
  function num(v) { return v && v.asNumber ? v.asNumber() : 0; }
  // as imagens de cada página: { ref: { obj, pags: [1, 2…] } }, entrando também nos formulários (Form XObject)
  function imagens(doc) {
    var L = P(), out = {};
    doc.getPages().forEach(function (pag, i) {
      var vis = {}, anda = function (res, nivel) {
        if (!res || nivel > 6) return;
        var xo = nome(res, 'XObject'); if (!xo || !xo.entries) return;
        xo.entries().forEach(function (e) {
          var ref = e[1], ob = doc.context.lookup(ref); if (!ob || !ob.dict) return;
          var id = ref && ref.objectNumber != null ? String(ref.objectNumber) : null; if (!id || vis[id]) return; vis[id] = 1;
          var st = String(nome(ob.dict, 'Subtype') || '');
          if (st === '/Image') { var g = out[id] || (out[id] = { obj: ob, pags: [] }); if (g.pags.indexOf(i + 1) < 0) g.pags.push(i + 1); }
          else if (st === '/Form') anda(nome(ob.dict, 'Resources'), nivel + 1);
        });
      };
      var rs = null; try { rs = pag.node.Resources(); } catch (e) { rs = null; }
      anda(rs instanceof L.PDFDict ? rs : null, 0);
    });
    return out;
  }
  function filtros(ob) { var f = nome(ob.dict, 'Filter'); if (!f) return []; if (f.asArray) return f.asArray().map(String); return [String(f)]; }
  function infla(u) { return new Response(new Blob([u]).stream().pipeThrough(new DecompressionStream('deflate'))).arrayBuffer().then(function (b) { return new Uint8Array(b); }); }
  // a imagem pronta para desenhar (ImageBitmap); null quando o formato não dá para ler
  function abre(ob) {
    var fs = filtros(ob), w = num(nome(ob.dict, 'Width')), h = num(nome(ob.dict, 'Height')), ult = fs[fs.length - 1], u = ob.contents;
    if (!u) return Promise.resolve(null);
    if (ult === '/DCTDecode') {
      var p = fs.length === 1 ? Promise.resolve(u) : fs.length === 2 && fs[0] === '/FlateDecode' ? infla(u) : Promise.resolve(null);
      return p.then(function (b) { return b ? createImageBitmap(new Blob([b], { type: 'image/jpeg' })) : null; }).catch(function () { return null; });
    }
    if (ult !== '/FlateDecode' || fs.length !== 1 || num(nome(ob.dict, 'BitsPerComponent')) !== 8 || w * h > 40e6) return Promise.resolve(null);
    var cs = nome(ob.dict, 'ColorSpace'), n = 0;
    if (cs && cs.asArray) { var a0 = String(cs.lookup(0)); if (a0 === '/ICCBased') { var st = cs.lookup(1); n = st && st.dict ? num(nome(st.dict, 'N')) : 0; } else if (a0 === '/CalRGB') n = 3; else if (a0 === '/CalGray') n = 1; }
    else n = String(cs) === '/DeviceRGB' ? 3 : String(cs) === '/DeviceGray' ? 1 : 0;
    if (n !== 1 && n !== 3) return Promise.resolve(null);
    return new Promise(function (ok) { ok(P().decodePDFRawStream(ob).decode()); }).then(function (d) {
      if (d.length < w * h * n) return null;
      var im = new ImageData(w, h), o = im.data;
      for (var i = 0, j = 0; i < w * h; i++, j += n) { o[i * 4] = d[j]; o[i * 4 + 1] = d[n === 3 ? j + 1 : j]; o[i * 4 + 2] = d[n === 3 ? j + 2 : j]; o[i * 4 + 3] = 255; }
      return createImageBitmap(im);
    }).catch(function () { return null; });
  }
  function tela(w, h) { var c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
  // a impressão da foto: 256 bits (cada ponto é mais claro que o vizinho da direita?) e o contraste, para pular folha em branco
  function impressao(bm) {
    var E = 8, c = tela(W * E, H * E), g = c.getContext('2d', { willReadFrequently: true });
    g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high'; g.drawImage(bm, 0, 0, W * E, H * E);
    var d = g.getImageData(0, 0, W * E, H * E).data, m = [], x, y, i, j, s, br = 0, pr = 0, tt = W * E * H * E;
    for (i = 0; i < d.length; i += 4) { if (d[i] > 238 && d[i + 1] > 238 && d[i + 2] > 238) br++; else if (d[i] < 14 && d[i + 1] < 14 && d[i + 2] < 14) pr++; }
    for (y = 0; y < H; y++) for (x = 0; x < W; x++) {
      s = 0; for (j = 0; j < E; j++) for (i = 0; i < E; i++) { var k = ((y * E + j) * W * E + x * E + i) * 4; s += d[k] * 0.299 + d[k + 1] * 0.587 + d[k + 2] * 0.114; }
      m.push(s / (E * E));
    }
    var med = m.reduce(function (a, b) { return a + b; }, 0) / m.length, dp = Math.sqrt(m.reduce(function (a, b) { return a + (b - med) * (b - med); }, 0) / m.length), hx = '', q = 0, nb = 0;
    for (y = 0; y < H; y++) for (x = 0; x < W - 1; x++) { q = q * 2 + (m[y * W + x] > m[y * W + x + 1] ? 1 : 0); if (++nb === 4) { hx += q.toString(16); q = 0; nb = 0; } }
    return { h: hx, dp: dp, br: br / tt, pr: pr / tt };   // br e pr: parte branca e parte preta
  }
  function abreDoc(bytes) { return P().PDFDocument.load(bytes, { ignoreEncryption: true, updateMetadata: false, throwOnInvalidObject: false }).then(function (d) { if (d.isEncrypted) throw new Error('está protegido'); return d; }); }
  // as fotos do PDF: { fotos: [[página, objeto, impressão]], semLer, folhas } · folhas: páginas digitalizadas inteiras (a comparação é da folha, não de cada foto)
  function ler(bytes) {
    return abreDoc(bytes).then(function (doc) {
      var im = imagens(doc), ids = Object.keys(im), r = { fotos: [], semLer: 0, folhas: 0 }, c = Promise.resolve();
      ids.forEach(function (id, nz) {
        var g = im[id], w = num(nome(g.obj.dict, 'Width')), h = num(nome(g.obj.dict, 'Height'));
        if (Math.min(w, h) < MIN || g.pags.length > 3) return;   // marca, carimbo e cabeçalho
        c = c.then(function () { return abre(g.obj); }).then(function (bm) {
          if (!bm) { r.semLer++; return; }
          var z = impressao(bm); if (bm.close) bm.close();
          var a = Math.max(w, h) / Math.min(w, h), fo = Math.max(w, h) >= 1500 && a > 1.38 && a < 1.45 && doc.getPageCount() > 1;
          // assinatura, carimbo, tabela e gráfico (quase tudo branco ou preto) não são foto; a folha digitalizada pode ser bem branca
          if (z.dp < 6 || z.br > (fo ? 0.85 : 0.5) || z.pr > 0.7) return;
          if (fo) r.folhas++;
          r.fotos.push([g.pags[0], Number(id), z.h]);
          if (nz % 8 === 7) return new Promise(function (ok) { setTimeout(ok, 0); });   // a tela continua respondendo
        });
      });
      return c.then(function () { r.fotos.sort(function (a, b) { return a[0] - b[0] || a[1] - b[1]; }); return r; });
    });
  }
  // miniaturas das fotos pedidas (números dos objetos): { objeto: 'data:image/jpeg…' }
  function minis(bytes, ids) {
    return abreDoc(bytes).then(function (doc) {
      var im = imagens(doc), out = {}, c = Promise.resolve();
      ids.forEach(function (id) {
        c = c.then(function () { return im[id] ? abre(im[id].obj) : null; }).then(function (bm) {
          if (!bm) return; var e = Math.min(1, 420 / Math.max(bm.width, bm.height)), cv = tela(Math.max(1, Math.round(bm.width * e)), Math.max(1, Math.round(bm.height * e)));
          cv.getContext('2d').drawImage(bm, 0, 0, cv.width, cv.height); if (bm.close) bm.close(); out[id] = cv.toDataURL('image/jpeg', 0.78);
        });
      });
      return c.then(function () { return out; });
    });
  }
  var BITS = []; for (var b0 = 0; b0 < 16; b0++) BITS.push((b0 & 1) + (b0 >> 1 & 1) + (b0 >> 2 & 1) + (b0 >> 3 & 1));
  function dist(a, b, lim) { var n = 0; for (var i = 0; i < a.length; i++) { n += BITS[parseInt(a[i], 16) ^ parseInt(b[i], 16)]; if (n > lim) return n; } return n; }
  // cada foto de agora com a mais parecida de antes: [{ a: índice em agora, b: índice em antes, d }]
  function pares(agora, antes) {
    var out = [];
    agora.forEach(function (x, i) { var m = null; antes.forEach(function (y, j) { var d = dist(x[2], y[2], LIM); if (d <= LIM && (!m || d < m.d)) m = { a: i, b: j, d: d }; }); if (m) out.push(m); });
    return out;
  }
  raiz.SupFotos = { ler: ler, abre: abre, minis: minis, pares: pares, dist: dist, LIM: LIM };
})(typeof window !== 'undefined' ? window : globalThis);
