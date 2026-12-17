/* v337: mapa de situação dos contratos fiscalizados pela supervisora (CT 393), desenhado no site.
   Porte do gerador de 04/12/2026 (revisoes/2026-12-04-mapas-situacao/gerar.py, matplotlib) para canvas: A4 deitada, 220 dpi por padrão.
   Eixo e km: snv-br230.js (SNV 202607A); travessia urbana: snv-ramais.js (230UPA1005); sedes: osm-br230.js;
   municípios, UFs, Rio Xingu e logos: mapa-base.js (carregado só aqui).
   API: SupMapa.carregar() → Promise; SupMapa.desenhar(contrato, opcoes) → Promise<{canvas, png: Uint8Array, w, h, municipios}>.
   contrato: { id, tipo: 'trecho'|'ramal'|'pontos'|'geral', numero, executora, objeto, lote, origem, destino, kmIni, kmFim,
               kmIniC, kmFimC, ext, snv, rotulo ('Ponto crítico'|'OAE'|'Obra'), faixaLote (bool: o lote em rosa por baixo dos pontos),
               pontos: [[nome, kmIni, kmFim, descrição] | {nome, kmIni, kmFim, desc, num, cor, corTxt}],
               v417: legenda ([[cor, texto]] depois do marcador), rotuloPino (texto do marcador na legenda), relNome (a relação com o nome como veio) }
   opcoes: { dpi: 220, geral: [contratos de conservação (tipo 'trecho') para o mapa do 393], geralLinhas: [[rótulo, texto]], elaborado: 'dezembro/2026' } */
(function () {
  'use strict';
  var FONTE = 'Arial, "Liberation Sans", Helvetica, sans-serif';
  var VERM = '#B22222', CINZA_R = '#8A8A8A';
  var CORES_GERAL = ['#B22222', '#1F5FA8', '#2E7D32', '#C77700', '#6A3D9A', '#00838F', '#AD1457', '#5D4037', '#E65100', '#283593', '#558B2F', '#00695C', '#880E4F', '#37474F', '#9E9D24'];   // v340: mais cores para seleções grandes (as 8 primeiras são as de sempre)
  var MESES = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
  var D = null;   // dados já decodificados

  // ---------------- carga
  function script(src, ok) {
    if (ok()) return Promise.resolve();
    return new Promise(function (res, rej) {
      var s = document.createElement('script'); s.src = src; s.onload = function () { res(); }; s.onerror = function () { rej(new Error('não carregou ' + src)); };
      document.head.appendChild(s);
    });
  }
  function imagem(src) {
    return new Promise(function (res, rej) { var i = new Image(); i.onload = function () { res(i); }; i.onerror = function () { rej(new Error('logo')); }; i.src = src; });
  }
  function dec(s) {   // polyline, precisão 1e-4
    var out = [], i = 0, x = 0, y = 0;
    while (i < s.length) {
      var v = [0, 0];
      for (var k = 0; k < 2; k++) {
        var sh = 0, r = 0, b;
        do { b = s.charCodeAt(i++) - 63; r |= (b & 0x1f) << sh; sh += 5; } while (b >= 0x20);
        v[k] = (r & 1) ? ~(r >> 1) : (r >> 1);
      }
      x += v[0]; y += v[1]; out.push([x / 1e4, y / 1e4]);
    }
    return out;
  }
  function carregar() {
    if (D) return Promise.resolve(D);
    return Promise.all([
      script('snv-br230.js', function () { return !!window.SNV_BR230; }),
      script('snv-ramais.js', function () { return !!window.SNV_RAMAIS; }),
      script('osm-br230.js', function () { return !!window.OSM_BR230; }),
      script('mapa-base.js', function () { return !!window.MAPA_BASE; })
    ]).then(function () {
      var B = window.MAPA_BASE, S = window.SNV_BR230, R = window.SNV_RAMAIS['230UPA1005'];
      var rl = typeof R.linha === 'string' ? JSON.parse(R.linha) : R.linha;
      var d = {
        LINHA: S.linha.map(function (p) { return [+p[0], +p[1], +p[2]]; }),
        SEGS: S.segmentos,
        RAMAL: rl.map(function (p) { return [+p[0], +p[1], +p[2]]; }),
        SEDES: window.OSM_BR230.lugares.filter(function (l) { return l[0] === 'city' || l[0] === 'town'; }).map(function (l) { return [l[1], l[2], l[3]]; }),
        MUN: B.mun.map(function (m) { return [m[0], m[1].map(dec)]; }),
        UFS: B.ufs.map(function (u) { return [u[0], u[1].map(dec)]; }),
        XINGU: dec(B.xingu)
      };
      d.MUN.forEach(function (m) { m.push(m[1].map(caixaDe)); });
      return Promise.all([imagem(B.logoDnit), imagem(B.logoCons)]).then(function (ls) { d.LOGO_D = ls[0]; d.LOGO_C = ls[1]; D = d; return d; });
    });
  }

  // ---------------- números e geometria
  function fkm(v, c) {
    if (c == null) c = 1;
    var e = Math.pow(10, c), m = Math.abs(v) * e, fl = Math.floor(m);
    if (m - fl === 0.5) m = fl % 2 ? fl + 1 : fl; else m = Math.round(m);   // como o format do Python (metade para o par)
    var s = (m / e).toFixed(c).split('.'), i = s[0].replace(/\B(?=(\d{3})+(?!\d))/g, '.');
    return (v < 0 && Number(v.toFixed(c)) !== 0 ? '-' : '') + i + (c ? ',' + s[1] : '');
  }
  function kmpt(k, lin) {
    lin = lin || D.LINHA;
    if (k <= lin[0][2]) return [lin[0][0], lin[0][1]];
    for (var i = 0; i < lin.length - 1; i++) {
      var a = lin[i], b = lin[i + 1];
      if (a[2] <= k && k <= b[2]) { var t = b[2] === a[2] ? 0 : (k - a[2]) / (b[2] - a[2]); return [a[0] + t * (b[0] - a[0]), a[1] + t * (b[1] - a[1])]; }
    }
    var z = lin[lin.length - 1]; return [z[0], z[1]];
  }
  function trecho(a, b, lin) {
    lin = lin || D.LINHA;
    var out = [kmpt(a, lin)];
    lin.forEach(function (p) { if (a < p[2] && p[2] < b) out.push([p[0], p[1]]); });
    out.push(kmpt(b, lin)); return out;
  }
  function partesPla(a, b) {
    var cs = {}; cs[a] = 1; cs[b] = 1;
    D.SEGS.forEach(function (sg) { [+sg.kmIni, +sg.kmFim].forEach(function (x) { if (a < x && x < b) cs[x] = 1; }); });
    var cortes = Object.keys(cs).map(Number).sort(function (x, y) { return x - y; }), out = [];
    for (var i = 0; i < cortes.length - 1; i++) {
      var k0 = cortes[i], k1 = cortes[i + 1], m = (k0 + k1) / 2;
      var pla = D.SEGS.some(function (sg) { return sg.superficie === 'PLA' && +sg.kmIni <= m && m <= +sg.kmFim; });
      if (out.length && out[out.length - 1][1] === pla) out[out.length - 1][0] = out[out.length - 1][0].concat(trecho(k0, k1).slice(1));
      else out.push([trecho(k0, k1), pla]);
    }
    return out;
  }
  function caixaDe(a) {
    var r = [Infinity, Infinity, -Infinity, -Infinity];
    a.forEach(function (q) { if (q[0] < r[0]) r[0] = q[0]; if (q[1] < r[1]) r[1] = q[1]; if (q[0] > r[2]) r[2] = q[0]; if (q[1] > r[3]) r[3] = q[1]; });
    return r;
  }
  function dentro(a, cx, x, y) {   // ponto no polígono (anel), com a caixa para descartar rápido
    if (cx && (x < cx[0] || x > cx[2] || y < cx[1] || y > cx[3])) return false;
    var c = false;
    for (var i = 0, j = a.length - 1; i < a.length; j = i++) {
      var xi = a[i][0], yi = a[i][1], xj = a[j][0], yj = a[j][1];
      if (((yi > y) !== (yj > y)) && (x < (xj - xi) * (y - yi) / (yj - yi) + xi)) c = !c;
    }
    return c;
  }
  function hyp(a, b) { return Math.sqrt(a * a + b * b); }
  function quebra(t, n) {   // textwrap.wrap do Python: mantém os espaços de dentro, corta só entre palavras (e após hífen entre letras)
    var ch = String(t).replace(/\s/g, ' ').split(/( +)/).filter(Boolean), pd = [];
    ch.forEach(function (c) { if (c[0] === ' ') pd.push(c); else c.split(/(?<=[A-Za-zÀ-ÿ]{2}-)(?=[A-Za-zÀ-ÿ])/).forEach(function (x) { pd.push(x); }); });
    var ls = [], cur = [], len = 0;
    pd.reverse();
    while (pd.length) {
      cur = []; len = 0;
      if (pd[pd.length - 1][0] === ' ' && ls.length) pd.pop();   // tira o espaço do começo da linha
      while (pd.length) { var c = pd[pd.length - 1]; if (len + c.length <= n) { cur.push(pd.pop()); len += c.length; } else break; }
      if (pd.length && pd[pd.length - 1].length > n) { var c2 = pd.pop(), sl = Math.max(1, n - len); cur.push(c2.slice(0, sl)); pd.push(c2.slice(sl)); }
      if (cur.length && cur[cur.length - 1][0] === ' ') cur.pop();
      if (cur.length) ls.push(cur.join(''));
    }
    return ls.length ? ls : [''];
  }


  // ---------------- figura e eixos (como o matplotlib: pontos, frações da figura, dados)
  function Figura(dpi) {
    var W = 11.69, H = 8.27, cv = document.createElement('canvas');
    cv.width = Math.floor(W * dpi); cv.height = Math.floor(H * dpi);   // como o Agg do matplotlib (2571 × 1819 a 220 dpi)
    var f = { cv: cv, ctx: cv.getContext('2d'), W: cv.width, H: cv.height, k: dpi / 72, dpi: dpi, wIn: W, hIn: H, depois: [] };
    f.P = function (pt) { return pt * f.k; };
    f.fx = function (u) { return u * f.W; };
    f.fy = function (v) { return (1 - v) * f.H; };
    return f;
  }
  // eixo: ret = [l, b, w, h] em fração da figura; ylim pode ser invertido
  function Eixo(f, ret, xl, yl, op) {
    op = op || {};
    var a = { f: f, ops: [], x0: xl[0], x1: xl[1], y0: yl[0], y1: yl[1], fc: op.fc || null };
    a.l = ret[0] * f.W; a.w = ret[2] * f.W; a.h = ret[3] * f.H; a.t = (1 - ret[1] - ret[3]) * f.H;
    if (op.igual) {   // aspect 'equal' com adjustable 'box', ancorado no centro
      var sx = a.w / Math.abs(a.x1 - a.x0), sy = a.h / Math.abs(a.y1 - a.y0), s = Math.min(sx, sy);
      var nw = s * Math.abs(a.x1 - a.x0), nh = s * Math.abs(a.y1 - a.y0);
      a.l += (a.w - nw) / 2; a.t += (a.h - nh) / 2; a.w = nw; a.h = nh;
    }
    a.X = function (x) { return a.l + (x - a.x0) / (a.x1 - a.x0) * a.w; };
    a.Y = function (y) { return a.t + (a.y1 - y) / (a.y1 - a.y0) * a.h; };
    a.U = function (u) { return a.l + u * a.w; };   // fração do eixo
    a.V = function (v) { return a.t + (1 - v) * a.h; };
    a.add = function (z, fn) { a.ops.push([z, a.ops.length, fn]); };
    a.render = function (clip) {
      var c = f.ctx;
      c.save();
      if (clip !== false) { c.beginPath(); c.rect(a.l, a.t, a.w, a.h); c.clip(); }
      if (a.fc) { c.fillStyle = a.fc; c.fillRect(a.l, a.t, a.w, a.h); }
      a.ops.sort(function (p, q) { return p[0] - q[0] || p[1] - q[1]; }).forEach(function (o) { c.save(); o[2](c); c.restore(); });
      c.restore();
    };
    return a;
  }
  // desenho básico (em pixels)
  function traco(c, pts, cor, lw, dash, cap, alpha) {
    if (pts.length < 2) return;
    c.beginPath(); c.moveTo(pts[0][0], pts[0][1]);
    for (var i = 1; i < pts.length; i++) c.lineTo(pts[i][0], pts[i][1]);
    c.strokeStyle = cor; c.lineWidth = lw; c.lineJoin = 'round'; c.lineCap = dash ? 'butt' : (cap || 'square');
    c.setLineDash(dash || []); if (alpha != null) c.globalAlpha = alpha;
    c.stroke(); c.setLineDash([]); c.globalAlpha = 1;
  }
  function poligono(c, pts, fc, ec, lw) {
    c.beginPath(); c.moveTo(pts[0][0], pts[0][1]);
    for (var i = 1; i < pts.length; i++) c.lineTo(pts[i][0], pts[i][1]);
    c.closePath();
    if (fc) { c.fillStyle = fc; c.fill(); }
    if (ec && lw) { c.strokeStyle = ec; c.lineWidth = lw; c.lineJoin = 'round'; c.stroke(); }
  }
  function retang(c, x, y, w, h, fc, ec, lw, alpha) {
    if (alpha != null) c.globalAlpha = alpha;
    if (fc) { c.fillStyle = fc; c.fillRect(x, y, w, h); }
    c.globalAlpha = 1;
    if (ec && lw) { c.strokeStyle = ec; c.lineWidth = lw; c.strokeRect(x, y, w, h); }
  }
  function marcador(f, c, x, y, tipo, ms, fc, ec, mew) {
    var r = f.P(ms) / 2;
    c.beginPath();
    if (tipo === 's') c.rect(x - r, y - r, 2 * r, 2 * r);
    else if (tipo === '^') { c.moveTo(x, y - r * 1.15); c.lineTo(x + r, y + r * 0.75); c.lineTo(x - r, y + r * 0.75); c.closePath(); }
    else c.arc(x, y, r, 0, Math.PI * 2);
    c.fillStyle = fc; c.fill();
    if (ec && mew) { c.strokeStyle = ec; c.lineWidth = f.P(mew); c.stroke(); }
  }
  // texto como o matplotlib: fs em pontos; ha/va; várias linhas; halo; caixa (round/square, pad em frações do fs)
  // caixa do texto como o Text._get_layout do matplotlib: altura e descida de cada linha pela tinta dos glifos, no mínimo as de "lp";
  // linha seguinte a max((h_lp − d_lp)·esp, (h − d)·esp) abaixo da descida da anterior
  var lpCache = {};
  // altura e descida de "lp" no matplotlib (Arial, 220 dpi, em px; o FreeType arredonda os tamanhos em degraus): usadas como mínimo de cada linha
  var LP220 = { 4.6: [14, 3], 4.9: [14, 3], 5.5: [15, 3], 5.6: [15, 3], 5.8: [18, 4], 5.9: [18, 4], 6.0: [18, 4], 6.2: [18, 4], 6.3: [18, 4], 6.4: [19, 4], 6.5: [19, 4],
    6.6: [19, 4], 6.8: [19, 4], 7: [19, 4], 7.2: [20, 4], 7.4: [20, 4], 7.6: [20, 4], 8: [23, 5], 11: [31, 7], 15: [43, 9] };
  function mede(f, s, o) {
    var c = f.ctx, fs = f.P(o.fs || 10), fonte = (o.bold ? 'bold ' : '') + fs + 'px ' + FONTE, esp = o.ls || 1.2;
    c.font = fonte;
    var lp = lpCache[fonte];
    if (!lp) {
      var tb = LP220[o.fs || 10], t = c.measureText('lp');
      lp = lpCache[fonte] = tb ? [tb[0] * f.dpi / 220, tb[1] * f.dpi / 220] : [t.actualBoundingBoxAscent + t.actualBoundingBoxDescent, t.actualBoundingBoxDescent];
    }
    var ls = String(s).split('\n'), ws = [], ys = [], y = 0, d = 0, minDy = (lp[0] - lp[1]) * esp;
    ls.forEach(function (l, i) {
      var t = l ? c.measureText(l) : null, h = t ? t.actualBoundingBoxAscent + t.actualBoundingBoxDescent : 0;
      d = Math.max(t ? t.actualBoundingBoxDescent : 0, lp[1]); h = Math.max(h, lp[0]);
      ws.push(t ? t.width : 0);
      if (i === 0) y = h - d; else y += Math.max(minDy, (h - d) * esp);
      ys.push(y); y += d;
    });
    return { ls: ls, ws: ws, ys: ys, w: Math.max.apply(null, ws), h: y, fs: fs };
  }
  function caixaTexto(f, x, y, s, o) {
    var m = mede(f, s, o), ha = o.ha || 'left', va = o.va || 'baseline';
    var left = ha === 'center' ? x - m.w / 2 : ha === 'right' ? x - m.w : x;
    var top = va === 'center' ? y - m.h / 2 : va === 'top' ? y : va === 'bottom' ? y - m.h : y - m.ys[m.ys.length - 1];
    return { m: m, l: left, t: top, w: m.w, h: m.h };
  }
  function texto(f, c, x, y, s, o) {
    o = o || {};
    var b = caixaTexto(f, x, y, s, o), m = b.m, ha = o.ha || 'left';
    if (o.rot) {   // 90° (lendo de baixo para cima): ha vale para a caixa já girada, que tem a altura do texto como largura
      var cx = (o.ha || 'center') === 'right' ? x - m.h / 2 : (o.ha === 'left' ? x + m.h / 2 : x);
      c.save(); c.translate(cx, y); c.rotate(-Math.PI / 2);
      var o2 = {}; for (var k in o) o2[k] = o[k]; o2.rot = 0; o2.ha = 'center'; o2.va = 'center';
      texto(f, c, 0, 0, s, o2); c.restore(); return b;
    }
    if (o.box) {
      var pd = (o.box.pad == null ? 0.3 : o.box.pad) * m.fs, bx = b.l - pd, by = b.t - pd, bw = b.w + 2 * pd, bh = b.h + 2 * pd;
      c.beginPath();
      if (o.box.round) { var r = pd; c.moveTo(bx + r, by); c.arcTo(bx + bw, by, bx + bw, by + bh, r); c.arcTo(bx + bw, by + bh, bx, by + bh, r); c.arcTo(bx, by + bh, bx, by, r); c.arcTo(bx, by, bx + bw, by, r); c.closePath(); }
      else c.rect(bx, by, bw, bh);
      c.fillStyle = o.box.fc || '#fff'; c.fill();
      c.strokeStyle = o.box.ec || '#000'; c.lineWidth = f.P(o.box.lw == null ? 1 : o.box.lw); c.stroke();
      b.caixa = [bx, by, bw, bh];
    }
    c.font = (o.bold ? 'bold ' : '') + m.fs + 'px ' + FONTE; c.textBaseline = 'alphabetic'; c.textAlign = 'left';
    m.ls.forEach(function (l, i) {
      var lx = ha === 'center' ? b.l + (m.w - m.ws[i]) / 2 : ha === 'right' ? b.l + m.w - m.ws[i] : b.l, ly = b.t + m.ys[i];
      if (o.halo) { c.strokeStyle = '#fff'; c.lineWidth = f.P(o.halo); c.lineJoin = 'round'; c.strokeText(l, lx, ly); }
      c.fillStyle = o.cor || '#000'; c.fillText(l, lx, ly);
    });
    return b;
  }
  // anotação: linha do ponto até a borda da caixa do texto (shrinkA da caixa, shrinkB do ponto, em pontos)
  function anota(f, c, xy, xt, s, o) {
    var tmp = caixaTexto(f, xt[0], xt[1], s, o), pd = (o.box.pad == null ? 0.3 : o.box.pad) * tmp.m.fs;
    var bx = tmp.l - pd, by = tmp.t - pd, bw = tmp.w + 2 * pd, bh = tmp.h + 2 * pd, cx = bx + bw / 2, cy = by + bh / 2;
    var dx = xy[0] - cx, dy = xy[1] - cy, L = hyp(dx, dy);
    if (L > 0) {
      var tx = dx ? (bw / 2) / Math.abs(dx) : Infinity, ty = dy ? (bh / 2) / Math.abs(dy) : Infinity, t = Math.min(tx, ty, 1);
      var sa = f.P(o.shrinkA == null ? 2 : o.shrinkA) / L, sb = f.P(o.shrinkB == null ? 2 : o.shrinkB) / L;
      var t0 = t + sa, t1 = 1 - sb;
      if (t1 > t0) traco(c, [[cx + dx * t0, cy + dy * t0], [cx + dx * t1, cy + dy * t1]], o.seta || '#000', f.P(o.setaLw || 0.8), null, 'butt');
    }
    texto(f, c, xt[0], xt[1], s, o);
  }

  // ---------------- detalhes (como o mapa das OAEs)
  function planejaDetalhes(c, pts, x0, x1, y0, y1) {
    if (c.tipo !== 'pontos' || !pts.length) return [];
    var U = pts.map(function (p) { return [(p[5][0] - x0) / (x1 - x0), (p[5][1] - y0) / (y1 - y0)]; });
    var poucos = pts.length <= 6, lim = poucos ? 0.08 : (pts.length > 20 ? 0.02 : 0.03), grupos = [];
    for (var j = 0; j < pts.length; j++) {
      var perto = grupos.filter(function (g) { return g.some(function (k) { return hyp(U[j][0] - U[k][0], U[j][1] - U[k][1]) < lim; }); });
      var novo = [j]; perto.forEach(function (g) { novo = novo.concat(g); });
      grupos = grupos.filter(function (g) { return perto.indexOf(g) < 0; }).concat([novo.sort(function (a, b) { return a - b; })]);
    }
    var esc;
    if (poucos) esc = grupos.slice().sort(function (a, b) { return b.length - a.length; }).slice(0, 3);
    else esc = grupos.filter(function (g) { return g.length >= 2; }).sort(function (a, b) { return (b.length - a.length) || (pts[a[0]][2] - pts[b[0]][2]); }).slice(0, 3);
    esc.sort(function (a, b) { return U[a[0]][0] - U[b[0]][0]; });
    var n = esc.length; if (!n) return [];
    var wh = { 1: [0.40, 0.36], 2: [0.36, 0.33], 3: [0.31, 0.29] }[n], w = wh[0], h = wh[1];
    var obs = [];
    for (var i = 0; i < D.LINHA.length - 1; i++) {
      var A = D.LINHA[i], B = D.LINHA[i + 1];
      var ua = (A[0] - x0) / (x1 - x0), va = (A[1] - y0) / (y1 - y0), ub = (B[0] - x0) / (x1 - x0), vb = (B[1] - y0) / (y1 - y0);
      if (Math.max(ua, ub) < 0 || Math.min(ua, ub) > 1 || Math.max(va, vb) < 0 || Math.min(va, vb) > 1) continue;
      var kk = Math.max(1, Math.floor(hyp(ub - ua, vb - va) / 0.01));
      for (var t = 0; t < kk; t++) obs.push([ua + (ub - ua) * t / kk, va + (vb - va) * t / kk]);
    }
    obs = obs.concat(U).concat(D.SEDES.map(function (s) { return [(s[2] - x0) / (x1 - x0), (s[1] - y0) / (y1 - y0)]; }));
    var proib = [[0, 0.72, 0.12, 0.28], [0.58, 0, 0.42, 0.17]];
    function sobrepoe(r, q, m) { if (m == null) m = 0.015; return !(r[0] + r[2] + m < q[0] || q[0] + q[2] + m < r[0] || r[1] + r[3] + m < q[1] || q[1] + q[3] + m < r[1]); }
    var fontes = esc.map(function (g) {
      var xs = [], ys = [];
      g.forEach(function (k) { var a = pts[k][2], b = pts[k][3]; (b > a ? trecho(a, b) : [kmpt(a)]).forEach(function (q) { xs.push(q[0]); ys.push(q[1]); }); });
      var razao = (w * (x1 - x0)) / (h * (y1 - y0));
      var lw_ = Math.max((Math.max.apply(null, xs) - Math.min.apply(null, xs)) * 1.7, (Math.max.apply(null, ys) - Math.min.apply(null, ys)) * 1.7 * razao, 0.035), hh_ = lw_ / razao;
      var cx_ = (Math.min.apply(null, xs) + Math.max.apply(null, xs)) / 2, cy_ = (Math.min.apply(null, ys) + Math.max.apply(null, ys)) / 2;
      return [(cx_ - lw_ / 2 - x0) / (x1 - x0), (cy_ - hh_ / 2 - y0) / (y1 - y0), lw_ / (x1 - x0), hh_ / (y1 - y0)];
    });
    proib = proib.concat(fontes);
    var saida = [];
    esc.forEach(function (g) {
      var gx = 0, gy = 0; g.forEach(function (k) { gx += U[k][0]; gy += U[k][1]; }); gx /= g.length; gy /= g.length;
      var melhor = null;
      for (var i2 = 0; i2 < 13; i2++) for (var k2 = 0; k2 < 13; k2++) {
        var r = [0.015 + (0.97 - w) * i2 / 12, 0.015 + (0.97 - h) * k2 / 12, w, h];
        if (proib.some(function (q) { return sobrepoe(r, q, 0); }) || saida.some(function (d) { return sobrepoe(r, d.rect); })) continue;
        var den = 0; obs.forEach(function (o) { if (r[0] - 0.02 < o[0] && o[0] < r[0] + w + 0.02 && r[1] - 0.02 < o[1] && o[1] < r[1] + h + 0.02) den++; });
        var sc = den * 10 + hyp(r[0] + w / 2 - gx, r[1] + h / 2 - gy);
        if (!melhor || sc < melhor[0]) melhor = [sc, r];
      }
      if (melhor) saida.push({ grupo: g, rect: melhor[1] });
    });
    return saida;
  }
  function desenhaDetalhe(f, ax, c, pts, d, cruzados, coslat, corN) {
    corN = corN || {};
    var g = d.grupo, r = d.rect, xs = [], ys = [];
    g.forEach(function (k) { var a = pts[k][2], b = pts[k][3]; (b > a ? trecho(a, b) : [kmpt(a)]).forEach(function (q) { xs.push(q[0]); ys.push(q[1]); }); });
    var razao = (r[2] * (ax.x1 - ax.x0)) / (r[3] * (ax.y1 - ax.y0));
    var cx_ = (Math.min.apply(null, xs) + Math.max.apply(null, xs)) / 2, cy_ = (Math.min.apply(null, ys) + Math.max.apply(null, ys)) / 2;
    var lw_ = Math.max((Math.max.apply(null, xs) - Math.min.apply(null, xs)) * 1.7, (Math.max.apply(null, ys) - Math.min.apply(null, ys)) * 1.7 * razao, 0.035);
    var dx0 = cx_ - lw_ / 2, dx1 = cx_ + lw_ / 2, dh_ = lw_ / razao / 2, dy0 = cy_ - dh_, dy1 = cy_ + dh_;
    // o eixo do detalhe, em fração da figura
    var fl = (ax.l + r[0] * ax.w) / f.W, fb = 1 - (ax.t + (1 - r[1] - r[3]) * ax.h + r[3] * ax.h) / f.H;
    var axd = Eixo(f, [fl, fb, r[2] * ax.w / f.W, r[3] * ax.h / f.H], [dx0, dx1], [dy0, dy1], { fc: '#F1F1F1' });
    var X = axd.X, Y = axd.Y, P = f.P, pp = function (l) { return l.map(function (q) { return [X(q[0]), Y(q[1])]; }); };
    D.MUN.forEach(function (m) {
      var perto = m[1].some(function (a) { for (var i = 0; i < a.length; i += 25) { var q = a[i]; if (dx0 - 1 < q[0] && q[0] < dx1 + 1 && dy0 - 1 < q[1] && q[1] < dy1 + 1) return true; } return false; });
      if (!perto) return;
      m[1].forEach(function (a) { axd.add(1, function (cx) { poligono(cx, pp(a), cruzados.indexOf(m[0]) >= 0 ? '#D2D2D2' : '#F3F3F3', '#7F7F7F', P(0.7)); }); });
    });
    axd.add(2, function (cx) { traco(cx, pp(D.XINGU), '#AFC6D9', P(7), null, 'round'); });
    D.SEGS.forEach(function (sg) {
      var lin = pp(trecho(+sg.kmIni, +sg.kmFim));
      axd.add(3, function (cx) { traco(cx, lin, '#fff', P(4.6)); });
      axd.add(4, function (cx) { traco(cx, lin, CINZA_R, P(2.4), sg.superficie === 'PLA' ? [P(2.4 * 3), P(2.4 * 2)] : null); });
    });
    axd.add(4, function (cx) { traco(cx, pp(D.RAMAL), CINZA_R, P(2.0)); });
    if (c.faixaLote) axd.add(5, function (cx) { traco(cx, pp(trecho(c.kmIni, c.kmFim)), '#E8A9A9', P(5), null, 'round'); });
    D.SEDES.forEach(function (s) {
      var nome = s[0], la = s[1], lo = s[2];
      if (dx0 < lo && lo < dx1 && dy0 < la && la < dy1) axd.add(10, function (cx) {
        marcador(f, cx, X(lo), Y(la), 's', 4.4, '#000', '#fff', 0.6);
        texto(f, cx, X(lo + lw_ * 0.012), Y(la - (dy1 - dy0) * 0.035), nome, { fs: 6.8, va: 'center', halo: 2.4 });
      });
    });
    var raio = lw_ * 0.03, postos = [], poucos = g.length <= (pts.length > 20 ? 3 : 4);
    g.slice().sort(function (a, b) { return pts[a][2] - pts[b][2]; }).forEach(function (k) {
      var pk = pts[k], num = pk[0], nome = pk[1], a = pk[2], b = pk[3], p = pk[5];
      if (b - a > 0.02) { var lin = pp(trecho(a, b)); axd.add(7, function (cx) { traco(cx, lin, VERM, P(4.2), null, 'round'); }); }
      var q = p, t = 0;
      while (postos.some(function (z) { return hyp(q[0] - z[0], q[1] - z[1]) < raio * 1.9; }) && t < 8) { t++; var sg = t % 2 ? 1 : -1; q = [p[0], p[1] + sg * raio * 2.3 * Math.floor((t + 1) / 2)]; }
      if (q !== p) { var l2 = pp([p, q]); axd.add(8, function (cx) { traco(cx, l2, '#2B2B2B', P(0.7)); }); }
      postos.push(q);
      var qx = X(q[0]), qy = Y(q[1]);
      var cn = corN[num];
      axd.add(9, function (cx) { marcador(f, cx, qx, qy, 'o', 10, cn ? cn.c : '#2B2B2B', cn ? '#111' : '#fff', cn ? 0.9 : 1.1); });
      axd.add(10, function (cx) { texto(f, cx, qx, qy, String(num), { fs: 6.2, cor: cn ? cn.t : '#fff', bold: true, ha: 'center', va: 'center' }); });
      if (poucos) {
        var km = 'km ' + fkm(a, 2) + (b - a > 0.05 ? ' a ' + fkm(b, 2) : '');
        var rot = (c.rotulo === 'OAE' && !c.relNome ? nome.split(' ').slice(2).join(' ') : nome) + '\n' + km;
        var ddy = (dy1 - dy0) * (postos.length % 2 ? 0.20 : -0.20), tx = X(q[0]), ty = Y(q[1] + ddy);
        axd.add(11, function (cx) { anota(f, cx, [qx, qy], [tx, ty], rot, { fs: 6.0, ha: 'center', va: 'center', ls: 1.2, box: { round: true, pad: 0.28, fc: '#fff', ec: '#404040', lw: 0.7 }, seta: '#404040', setaLw: 0.7, shrinkA: 0, shrinkB: 5 }); });
      }
    });
    var nums = g.map(function (k) { return pts[k][0]; }).sort(function (a, b) { return a - b; }), rot_ = c.rotulo || 'Ponto';
    var plural = { 'Ponto crítico': 'Pontos', 'OAE': 'OAEs', 'Obra': 'Obra' }[rot_] || 'Pontos', sing = { 'Ponto crítico': 'Ponto', 'OAE': 'OAE', 'Obra': 'Obra' }[rot_] || 'Ponto', tit;
    var seguidos = nums.every(function (v, i) { return v === nums[0] + i; });
    if (nums.length === 1) tit = rot_ !== 'Obra' ? 'DETALHE – ' + sing + ' ' + nums[0] : 'DETALHE – Obra';
    else if (seguidos && nums.length > 2) tit = 'DETALHE – ' + plural + ' ' + nums[0] + ' a ' + nums[nums.length - 1];
    else tit = 'DETALHE – ' + plural + ' ' + nums.slice(0, -1).join(', ') + ' e ' + nums[nums.length - 1];
    axd.add(12, function (cx) { texto(f, cx, axd.U(0.012), axd.V(0.975), tit, { fs: 6.8, bold: true, ha: 'left', va: 'top', box: { pad: 0.25, fc: '#fff', ec: '#404040', lw: 0.6 } }); });
    var kmdeg = 111.32 * coslat, alvo = lw_ * kmdeg * 0.25, esc = 0.5;
    if (alvo > 0.5) esc = [0.5, 1, 2, 5, 10, 20, 50].filter(function (v) { return v >= alvo; })[0] || 50;
    var sw = esc / kmdeg, ex = dx1 - lw_ * 0.05 - sw, ey = dy0 + (dy1 - dy0) * 0.06, hb = (dy1 - dy0) * 0.012;
    axd.add(11, function (cx) {
      var x = X(ex - sw * 0.12), y = Y(ey - (dy1 - dy0) * 0.035 + (dy1 - dy0) * 0.115);
      retang(cx, x, y, X(ex - sw * 0.12 + sw * 1.24) - x, Y(ey - (dy1 - dy0) * 0.035) - y, '#fff', null, 0, 0.9);
      retang(cx, x, y, X(ex - sw * 0.12 + sw * 1.24) - x, Y(ey - (dy1 - dy0) * 0.035) - y, null, '#777', P(0.5));
    });
    axd.add(12, function (cx) {
      retang(cx, X(ex), Y(ey + hb), X(ex + sw / 2) - X(ex), Y(ey) - Y(ey + hb), '#000', '#000', P(0.5));
      retang(cx, X(ex + sw / 2), Y(ey + hb), X(ex + sw) - X(ex + sw / 2), Y(ey) - Y(ey + hb), '#fff', '#000', P(0.5));
      [['0', ex], [fkm(esc / 2, esc >= 2 ? 0 : 1), ex + sw / 2], [fkm(esc, esc >= 1 ? 0 : 1) + ' km', ex + sw]].forEach(function (v) {
        texto(f, cx, X(v[1]), Y(ey + hb + (dy1 - dy0) * 0.012), v[0], { fs: 5.6, ha: 'center', va: 'bottom' });
      });
    });
    // indicação no mapa (retângulo e linhas tracejadas até o quadro)
    var rx0 = ax.X(dx0), rx1 = ax.X(dx1), ry0 = ax.Y(dy0), ry1 = ax.Y(dy1);   // ry0 embaixo (pixel maior)
    ax.add(4.99, function (cx) { retang(cx, rx0, ry1, rx1 - rx0, ry0 - ry1, null, '#202020', P(0.9)); });
    var bl = axd.l, br = axd.l + axd.w, bt = axd.t, bb = axd.t + axd.h;
    // como o matplotlib 3.10 (InsetIndicator._update_connectors): a escolha das duas linhas usa a caixa do retângulo passada
    // duas vezes pela transformação do retângulo (unidade → dados), então compara (x0 + x·w, y0 + y·h) com o quadro
    var lw2 = dx1 - dx0, lh2 = dy1 - dy0;
    var qx0 = ax.X(dx0 + dx0 * lw2), qx1 = ax.X(dx0 + dx1 * lw2), qy0 = ax.Y(dy0 + dy0 * lh2), qy1 = ax.Y(dy0 + dy1 * lh2);
    var X0 = qx0 < bl, X1 = qx1 < br, Y0 = qy0 > bb, Y1 = qy1 > bt;
    var cantos = [[[rx0, ry0], [bl, bb], X0 !== Y0], [[rx0, ry1], [bl, bt], X0 === Y1], [[rx1, ry0], [br, bb], X1 === Y0], [[rx1, ry1], [br, bt], X1 !== Y1]];
    ax.add(4.99, function (cx) { cantos.forEach(function (k) { if (k[2]) traco(cx, [k[0], k[1]], '#404040', P(0.6), [P(0.6 * 4), P(0.6 * 3)]); }); });
    // o quadro fica por cima de tudo (zorder 20 no matplotlib): desenhado depois do mapa
    f.depois.push(function () { axd.render(); f.ctx.strokeStyle = '#000'; f.ctx.lineWidth = P(1.0); f.ctx.strokeRect(axd.l, axd.t, axd.w, axd.h); });
  }

  // ---------------- o mapa
  function desenhaMapa(c, op) {
    op = op || {};
    var dpi = op.dpi || 220, f = Figura(dpi), P = f.P, ctx = f.ctx, tipo = c.tipo, pts = [], corN = {};
    if ((c.kmIni == null || c.kmFim == null) && op.so !== 'sel') {   // sem km (o 393): o trecho inteiro da BR-230 na UL
      var cc = {}; for (var k in c) cc[k] = c[k]; c = cc; c.kmIni = D.LINHA[0][2]; c.kmFim = D.LINHA[D.LINHA.length - 1][2];
    }
    (c.pontos || []).forEach(function (p, i) {
      var pc = Array.isArray(p) ? null : p;
      if (!Array.isArray(p)) p = [p.nome, p.kmIni, p.kmFim, p.desc || '', p.num];
      var nome = String(p[0]), a = +p[1], b = +p[2], desc = p[3] || '', num = p[4];
      if (num == null) {
        if (c.rotulo === 'OAE' && /^OAE\s+\d+/i.test(nome)) num = parseInt(nome.split(/\s+/)[1], 10);
        else if (/^P\d+$/.test(nome)) num = parseInt(nome.slice(1), 10);
        else num = i + 1;
      }
      if (pc && pc.cor) corN[num] = { c: pc.cor, t: pc.corTxt || '#fff' };   // v417: o número na cor da nota (mapa do Relatório P14A)
      pts.push([num, nome, a, b, desc, kmpt((a + b) / 2)]);
    });
    var geo = tipo === 'ramal' ? D.RAMAL.map(function (p) { return [p[0], p[1]]; }) : c.kmIni != null ? trecho(c.kmIni, c.kmFim) : [];
    if (tipo === 'geral' && op.so === 'sel' && (op.sel || []).some(function (d) { return d.id === '731'; })) geo = geo.concat(D.RAMAL.map(function (p) { return [p[0], p[1]]; }));
    var xs = geo.map(function (p) { return p[0]; }).concat(pts.map(function (p) { return p[5][0]; }));
    var ys = geo.map(function (p) { return p[1]; }).concat(pts.map(function (p) { return p[5][1]; }));
    var W = 11.69, H = 8.27, AX = [0.047, 0.072, 0.640, 0.885];
    var mnx = Math.min.apply(null, xs), mxx = Math.max.apply(null, xs), mny = Math.min.apply(null, ys), mxy = Math.max.apply(null, ys);
    var cx = (mnx + mxx) / 2, cy = (mny + mxy) / 2, coslat = Math.cos(-cy * Math.PI / 180);
    var largura = Math.max((mxx - mnx) * 1.30, (mxy - mny) * 1.30 / coslat * (AX[2] * W) / (AX[3] * H), tipo === 'ramal' ? 0.16 : 0.9);
    var x0 = cx - largura / 2, x1 = cx + largura / 2, hh = largura * (AX[3] * H) / (AX[2] * W) / 2 * coslat, y0 = cy - hh, y1 = cy + hh;
    ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, f.W, f.H);
    var ax = Eixo(f, AX, [x0, x1], [y0, y1], { fc: '#F1F1F1' }), X = ax.X, Y = ax.Y;
    var pp = function (l) { return l.map(function (q) { return [X(q[0]), Y(q[1])]; }); };
    var insets = planejaDetalhes(c, pts, x0, x1, y0, y1);
    function emInset(u, v, m) { if (m == null) m = 0.02; return insets.some(function (d) { var r = d.rect; return r[0] - m < u && u < r[0] + r[2] + m && r[1] - m < v && v < r[1] + r[3] + m; }); }
    // municípios: cinza os que o contrato atravessa
    var amostra = tipo === 'pontos' ? pts.map(function (p) { return p[5]; }) : geo.filter(function (_, i) { return i % Math.max(1, Math.floor(geo.length / 400)) === 0; });
    var cruzados = [];
    D.MUN.forEach(function (m) {
      var hit = m[1].some(function (a, ia) { return amostra.some(function (q) { return dentro(a, m[2][ia], q[0], q[1]); }); });
      if (hit) cruzados.push(m[0]);
      var vis = m[2].some(function (b) { return !(b[2] < x0 || b[0] > x1 || b[3] < y0 || b[1] > y1); });
      if (vis) m[1].forEach(function (a) { ax.add(1, function (k) { poligono(k, pp(a), hit ? '#D2D2D2' : '#F3F3F3', '#7F7F7F', P(0.6)); }); });
    });
    // rótulos dos municípios no lugar mais livre
    var rotMun = [], sx_ = 1 / (x1 - x0), sy_ = 1 / (y1 - y0);
    function denso(lin) {
      var out = [], passo = (x1 - x0) / 120;
      for (var i = 0; i < lin.length - 1; i++) {
        var a = lin[i], b = lin[i + 1];
        if (!(Math.min(a[0], b[0]) < x1 && Math.max(a[0], b[0]) > x0 && Math.min(a[1], b[1]) < y1 && Math.max(a[1], b[1]) > y0)) continue;
        var n = Math.max(1, Math.floor(hyp(b[0] - a[0], b[1] - a[1]) / passo));
        for (var t = 0; t < n; t++) out.push([a[0] + (b[0] - a[0]) * t / n, a[1] + (b[1] - a[1]) * t / n]);
      }
      return out;
    }
    var obst = denso(D.LINHA).concat(denso(D.RAMAL)).concat(denso(D.XINGU)).concat(D.SEDES.map(function (s) { return [s[2], s[1]]; })).concat(pts.map(function (p) { return p[5]; }));
    var O = obst.map(function (q) { return [(q[0] - x0) * sx_, (q[1] - y0) * sy_]; });
    function rotuloMun(a, cxa, nome) {
      var bx0 = Math.max(cxa[0], x0), bx1 = Math.min(cxa[2], x1), by0 = Math.max(cxa[1], y0), by1 = Math.min(cxa[3], y1);
      if (bx1 <= bx0 || by1 <= by0) return null;
      var passo = Math.max(1, Math.floor(a.length / 300)), Bn = [];
      for (var i = 0; i < a.length; i += passo) Bn.push([(a[i][0] - x0) * sx_, (a[i][1] - y0) * sy_]);
      var meia = nome.length * 0.0062, melhor = null;
      for (var iy = 0; iy < 40; iy++) for (var ix = 0; ix < 40; ix++) {
        var gx = bx0 + (bx1 - bx0) * ix / 39, gy = by0 + (by1 - by0) * iy / 39;
        if (!dentro(a, cxa, gx, gy)) continue;
        var u = (gx - x0) * sx_, v = (gy - y0) * sy_;
        var dE = Math.min(u - 0.03, 0.97 - u, (v - 0.03) * 1.6, (0.97 - v) * 1.6);
        var canto = (u > 0.58 && v < 0.17) || (u < 0.1 && v > 0.8), sc;
        if (canto || emInset(u, v, 0.03 + meia * 0.6)) sc = -1;
        else {
          var dB = Infinity, dO = O.length ? Infinity : 1;
          Bn.forEach(function (q) { var d = hyp(u - q[0], v - q[1]); if (d < dB) dB = d; });
          O.forEach(function (q) { var d = hyp(u - q[0], v - q[1]); if (d < dO) dO = d; });
          sc = Math.min(dE - meia * 0.5, dB - meia * 0.6, dO * 1.4);
        }
        if (!melhor || sc > melhor[0]) melhor = [sc, gx, gy];
      }
      return melhor && melhor[0] > 0.012 ? [melhor[1], melhor[2]] : null;
    }
    D.MUN.forEach(function (m) {
      var ia = 0; m[1].forEach(function (a, i) { if (a.length > m[1][ia].length) ia = i; });
      var r = rotuloMun(m[1][ia], m[2][ia], m[0]); if (!r) return;
      rotMun.push(r);
      var cr = cruzados.indexOf(m[0]) >= 0;
      ax.add(5, function (k) { texto(f, k, X(r[0]), Y(r[1]), m[0].toLocaleUpperCase('pt-BR'), { fs: cr ? 7.6 : 6.6, cor: cr ? '#3A3A3A' : '#8A8A8A', ha: 'center', va: 'center', bold: true, halo: 2.4 }); });
    });
    ax.add(2, function (k) { traco(k, pp(D.XINGU), '#AFC6D9', P(4.0), null, 'round'); });
    D.SEGS.forEach(function (s) {
      var lin = pp(trecho(+s.kmIni, +s.kmFim));
      ax.add(3, function (k) { traco(k, lin, '#fff', P(3.4)); });
      ax.add(4, function (k) { traco(k, lin, CINZA_R, P(1.7), s.superficie === 'PLA' ? [P(1.7 * 3), P(1.7 * 2)] : null); });
    });
    ax.add(4, function (k) { traco(k, pp(D.RAMAL), CINZA_R, P(1.4)); });
    var leg = [], rotIni = [], listaGeral = [];
    function distMin(q, ev, extra) {
      var m = extra == null ? Infinity : extra;
      ev.forEach(function (e) { var d = hyp((q[0] - e[0]) / (x1 - x0), (q[1] - e[1]) / (y1 - y0)); if (d < m) m = d; });
      return m === Infinity ? 1 : m;
    }
    var sedesXY = D.SEDES.map(function (s) { return [s[2], s[1]]; });
    function rotuloPerto(m, ev0, dys, txt, cor, fs) {   // caixa com o número, ligada por um traço, no lugar mais livre em volta
      var cands = [];
      dys.forEach(function (dy) { [0, 0.03, -0.03].forEach(function (dx) { cands.push([m[0] + dx * (x1 - x0), m[1] + dy * (y1 - y0)]); }); });
      var q = cands[0], best = -1;
      cands.forEach(function (cd) { var v = distMin(cd, ev0); if (v > best) { best = v; q = cd; } });
      var l2 = pp([m, q]);
      ax.add(8, function (k) { traco(k, l2, cor, P(0.7)); });
      ax.add(9, function (k) { texto(f, k, X(q[0]), Y(q[1]), txt, { fs: fs || 8, bold: true, cor: cor, ha: 'center', va: 'center', box: { round: true, pad: 0.2, fc: '#fff', ec: cor, lw: 0.9 } }); });
      return q;
    }
    var AMAR = '#F2C94C';
    function nomeCurto(e) { var w = String(e || '').split(' (')[0].split(' '); return /^Cons[oó]rcio$/i.test(w[0]) ? 'Cons. ' + String(w[1] || '').split('/')[0] : w[0]; }
    if (tipo === 'geral') {
      // v340: o mapa geral, o dos pontos críticos e o de uma seleção montada na tela (Mapas de situação) saem do mesmo desenho
      var modo = op.so || 'tudo', esc_ = op.sel || [], tem = function (id) { return esc_.some(function (d) { return d.id === id; }); };
      var trs = modo === 'pc' ? [] : (modo === 'sel' ? esc_ : (op.geral || [])).filter(function (d) { return d.tipo === 'trecho' && d.id !== '709'; });
      var pcs = modo === 'pc' ? (op.pc || []) : modo === 'sel' ? esc_.filter(function (d) { return d.tipo === 'pontos' && d.id !== '424'; }) : [];
      var com731 = modo === 'tudo' || (modo === 'sel' && tem('731')), l709 = modo === 'tudo' || (modo === 'sel' && tem('709')), l424 = modo === 'tudo' || (modo === 'sel' && tem('424'));
      var rotGeral = [], ncor = 0, totPc = 0, lk = op.loteKm || [c.kmIni, c.kmFim];
      var naTela = function (p) { return p[0] > x0 && p[0] < x1 && p[1] > y0 && p[1] < y1; };
      trs.forEach(function (d) {
        var cor = CORES_GERAL[ncor++ % CORES_GERAL.length];
        partesPla(d.kmIni, d.kmFim).forEach(function (pt) {
          var lin = pp(pt[0]);
          if (pt[1]) { ax.add(6, function (k) { traco(k, lin, cor, P(1.8), [P(1.8 * 2.5), P(1.8 * 1.6)]); }); return; }
          ax.add(5, function (k) { traco(k, lin, '#fff', P(5.2)); });
          ax.add(6, function (k) { traco(k, lin, cor, P(3.0)); });
        });
        var m = kmpt((d.kmIni + d.kmFim) / 2), cands = [];
        [0.045, -0.045, 0.075, -0.075].forEach(function (dy) { [0, 0.03, -0.03].forEach(function (dx) { cands.push([m[0] + dx * (x1 - x0), m[1] + dy * (y1 - y0)]); }); });
        var ev = sedesXY.concat(rotGeral), q = cands[0], best = -1;
        cands.forEach(function (cd) { var v = distMin(cd, ev); if (v > best) { best = v; q = cd; } });
        rotGeral.push(q);
        var lin2 = pp([m, q]), id = String(d.id).replace(/^ct-/, '');
        ax.add(8, function (k) { traco(k, lin2, cor, P(0.7)); });
        ax.add(9, function (k) { texto(f, k, X(q[0]), Y(q[1]), id, { fs: 8, bold: true, cor: cor, ha: 'center', va: 'center', box: { round: true, pad: 0.2, fc: '#fff', ec: cor, lw: 0.9 } }); });
        listaGeral.push([cor, id, d.numero + ' · ' + String(d.executora || '').split(' ')[0] + ' · km ' + fkm(d.kmIni) + '–' + fkm(d.kmFim)]);
      });
      if (com731) {
        ax.add(7, function (k) { traco(k, pp(D.RAMAL), '#000', P(2.6)); });
        listaGeral.push(['#000000', '731', op.geralTravessia || '02 00731/2022 · LCM · travessia urbana (km local 0–15,2)']);
        rotGeral.push(rotuloPerto(D.RAMAL[Math.floor(D.RAMAL.length / 2)], sedesXY.concat(rotGeral), [-0.06, -0.09, 0.09], '731', '#000'));
      }
      pcs.forEach(function (d) {
        var cor = CORES_GERAL[ncor++ % CORES_GERAL.length], ps = (d.pontos || []).map(function (x) { return Array.isArray(x) ? x : [x.nome, x.kmIni, x.kmFim]; });
        totPc += ps.length;
        if (d.ext) { var lb = pp(trecho(d.kmIni, d.kmFim)); ax.add(4.6, function (k) { k.globalAlpha = 0.35; traco(k, lb, cor, P(9), null, 'round'); k.globalAlpha = 1; }); }
        ps.forEach(function (x) {
          var a = +x[1], b = +x[2], q = kmpt((a + b) / 2);
          if (b - a > 0.3) { var ls = pp(trecho(a, b)); ax.add(6, function (k) { traco(k, ls, cor, P(4)); }); }
          ax.add(7, function (k) { marcador(f, k, X(q[0]), Y(q[1]), 'o', 6.2, cor, '#fff', 0.9); });
        });
        if (!ps.length) return;
        var m = kmpt((+ps[0][1] + +ps[ps.length - 1][2]) / 2);
        rotGeral.push(rotuloPerto(m, sedesXY.concat(rotGeral), [0.06, -0.06, 0.09, -0.09], String(d.id), cor));
        listaGeral.push([cor, d.id, d.numero + ' · ' + nomeCurto(d.executora) + ' · ' + ps.length + (ps.length > 1 ? ' pontos' : ' ponto') + ' · km ' + fkm(d.kmIni) + '–' + fkm(d.kmFim)]);
      });
      op.totPc = totPc;
      // lotes únicos do 709 (sinalização) e do 424 (OAEs): faixa amarela do início ao fim (fora do contorno planejado; pela travessia), Início e Fim, OAEs em triângulo
      var quais = (l709 ? ['709'] : []).concat(l424 ? ['424'] : []);
      if (quais.length) {
        partesPla(lk[0], lk[1]).filter(function (pt) { return !pt[1]; }).map(function (pt) { return pp(pt[0]); }).concat([pp(D.RAMAL)]).forEach(function (linU) {
          ax.add(4.6, function (k) { traco(k, linU, AMAR, P(10), null, 'round'); });
        });
        if (l424) (op.oaes || []).forEach(function (x) {
          var q = kmpt((+x[1] + +x[2]) / 2);
          ax.add(7.5, function (k) { marcador(f, k, X(q[0]), Y(q[1]), '^', 4.4, '#1A1A1A', '#fff', 0.5); });
        });
        var pl = quais.length > 1;
        [[lk[0], (pl ? 'Início dos lotes únicos\n709 e 424' : 'Início do lote único\n' + quais[0]) + ' · km ' + fkm(lk[0])], [lk[1], (pl ? 'Fim dos lotes únicos' : 'Fim do lote único') + '\nkm ' + fkm(lk[1])]].forEach(function (e) {
          var p = kmpt(e[0]); if (!naTela(p)) return;
          var cands = [];
          [0.10, -0.10, 0.14, -0.14].forEach(function (dy) { [0, 0.05, -0.05].forEach(function (dx) { cands.push([p[0] + dx * (x1 - x0), p[1] + dy * (y1 - y0)]); }); });
          var ev = sedesXY.concat(rotGeral).concat(rotMun), q = cands[0], best = -1;
          cands.forEach(function (cd) { var v = distMin(cd, ev, 0.09); if (v > best) { best = v; q = cd; } });
          rotGeral.push(q);
          var px_ = X(p[0]), py_ = Y(p[1]);
          ax.add(8, function (k) { marcador(f, k, px_, py_, 'o', 7, '#fff', '#B8860B', 2); });
          ax.add(9, function (k) { anota(f, k, [px_, py_], [X(q[0]), Y(q[1])], e[1], { fs: 6.6, ha: 'center', va: 'center', box: { round: true, pad: 0.25, fc: '#FFF8E1', ec: '#B8860B', lw: 0.9 }, seta: '#B8860B', setaLw: 0.8 }); });
        });
        if (modo === 'sel') {
          if (l709) listaGeral.push([AMAR, '709', '02 00709/2021 · Sinalisa · lote único (faixa amarela)']);
          if (l424) listaGeral.push([AMAR, '424', '02 00424/2024 · Plennus · lote único, 36 OAEs (triângulos)']);
        }
      }
      if (trs.length) {
        leg.push(['linha', CORES_GERAL[0], 'Trecho de conservação (cor conforme a relação)']);
        leg.push(['tracv', CORES_GERAL[3], 'Parte no contorno planejado (sem pista)']);
      } else if (com731) leg.push(['linha', '#000', 'Travessia urbana de Altamira (731)']);
      if (quais.length) leg.push(['faixa', AMAR, pl ? 'Lote único do 709 (sinalização) e do 424 (OAEs)' : quais[0] === '709' ? 'Lote único do 709 (sinalização)' : 'Lote único do 424 (OAEs)']);
      if (l424 && (op.oaes || []).length) leg.push(['tri', '#1A1A1A', 'OAE do contrato 424']);
      if (pcs.length) {
        leg.push(['bola', CORES_GERAL[0], 'Ponto crítico (cor conforme a relação)']);
        var comLote = pcs.filter(function (d) { return d.ext; }).map(function (d) { return d.id; });
        if (comLote.length) leg.push(['faixa', CORES_GERAL[1], 'Lote do contrato (' + comLote.join(' e ') + ')']);
      }
    } else if (tipo === 'trecho' || tipo === 'ramal') {
      var partes = tipo === 'ramal' ? [[geo, false]] : partesPla(c.kmIni, c.kmFim);
      partes.forEach(function (pt) {
        var lin = pp(pt[0]);
        if (pt[1]) ax.add(6, function (k) { traco(k, lin, VERM, P(2.2), [P(2.2 * 2.5), P(2.2 * 1.6)]); });
        else { ax.add(5, function (k) { traco(k, lin, '#fff', P(6.0), null, 'round'); }); ax.add(6, function (k) { traco(k, lin, VERM, P(3.4), null, 'round'); }); }
      });
      [[c.kmIni, 'Início'], [c.kmFim, 'Fim']].forEach(function (e) {
        var lin = tipo === 'ramal' ? D.RAMAL : D.LINHA, p = kmpt(e[0], lin), cands = [];
        (e[1] === 'Início' ? [0.07, -0.07, 0.11, -0.11] : [-0.07, 0.07, -0.11, 0.11]).forEach(function (dy) { [0, 0.05, -0.05].forEach(function (dx) { cands.push([p[0] + dx * (x1 - x0), p[1] + dy * (y1 - y0)]); }); });
        var ev = sedesXY.concat(rotIni).concat(rotMun), q = cands[0], best = -1;
        cands.forEach(function (cd) { var v = distMin(cd, ev, 0.09); if (v > best) { best = v; q = cd; } });
        rotIni.push(q);
        var px_ = X(p[0]), py_ = Y(p[1]);
        ax.add(8, function (k) { marcador(f, k, px_, py_, 'o', 7, '#fff', VERM, 2); });
        ax.add(9, function (k) { anota(f, k, [px_, py_], [X(q[0]), Y(q[1])], e[1] + '\nkm ' + fkm(e[0], tipo === 'ramal' ? 2 : 1), { fs: 7, ha: 'center', va: 'center', box: { round: true, pad: 0.25, fc: '#fff', ec: VERM, lw: 0.8 }, seta: VERM, setaLw: 0.8 }); });
      });
      leg.push(['linha', VERM, 'Trecho do contrato']);
      if (partes.some(function (p) { return p[1]; })) leg.push(['tracv', VERM, 'Parte no contorno planejado (sem pista)']);
    } else {
      if (c.faixaLote) {
        var linL = pp(trecho(c.kmIni, c.kmFim));
        ax.add(5, function (k) { traco(k, linL, '#E8A9A9', P(4.2), null, 'round'); });
        leg.push(['linha', '#E8A9A9', 'Lote do contrato (km ' + fkm(c.kmIni) + ' a ' + fkm(c.kmFim) + ')']);
      }
      var raio = (x1 - x0) * (pts.length < 20 ? 0.0125 : 0.0095), postos = [], emDet = {};
      insets.forEach(function (d) { d.grupo.forEach(function (j) { emDet[j] = 1; }); });
      pts.forEach(function (pk, j) {
        if (emDet[j]) return;
        var p = pk[5], q = p, k = 0;
        while (postos.some(function (r) { return hyp(q[0] - r[0], q[1] - r[1]) < raio * 1.9; }) && k < 8) { k++; var sg = k % 2 ? 1 : -1; q = [p[0], p[1] + sg * raio * 2.2 * Math.floor((k + 1) / 2)]; }
        if (q !== p) { var l2 = pp([p, q]); ax.add(7, function (kx) { traco(kx, l2, '#2B2B2B', P(0.7)); }); }
        postos.push(q); pts[j] = pk.slice(0, 5).concat([q]);
      });
      pts.forEach(function (pk, j) {
        var a = pk[2], b = pk[3], qx = X(pk[5][0]), qy = Y(pk[5][1]);
        if (b - a > 0.3) { var lin = pp(trecho(a, b)); ax.add(7, function (kx) { traco(kx, lin, VERM, P(4)); }); }
        if (emDet[j]) { ax.add(8, function (kx) { marcador(f, kx, qx, qy, 'o', 4.6, '#2B2B2B', '#fff', 0.7); }); return; }
        var cn = corN[pk[0]];
        ax.add(8, function (kx) { marcador(f, kx, qx, qy, 'o', pts.length < 20 ? 9 : 7.2, cn ? cn.c : '#2B2B2B', cn ? '#111' : '#fff', cn ? 0.9 : 1.1); });
        ax.add(9, function (kx) { texto(f, kx, qx, qy, String(pk[0]), { fs: pts.length < 20 ? 5.6 : 4.6, cor: cn ? cn.t : '#fff', bold: true, ha: 'center', va: 'center' }); });
      });
      leg.push(['pino', null, c.rotuloPino || (c.rotulo || 'Ponto') + ' (nº conforme a relação)']);
      (c.legenda || []).forEach(function (l) { leg.push(['bola', l[0], l[1]]); });
    }
    leg.push(['linha', CINZA_R, 'BR-230/PA (eixo SNV 202607A)']);
    function visivel(lin) { return lin.some(function (p) { return x0 < p[0] && p[0] < x1 && y0 < p[1] && p[1] < y1; }); }
    if (D.SEGS.some(function (sg) { return sg.superficie === 'PLA' && visivel(trecho(+sg.kmIni, +sg.kmFim)); })) leg.push(['trac', CINZA_R, 'BR-230 planejada (contorno de Altamira)']);
    D.SEDES.forEach(function (s) {
      var nome = s[0], la = s[1], lo = s[2];
      if (!(x0 < lo && lo < x1 && y0 < la && la < y1)) return;
      var dir_ = lo > x1 - (x1 - x0) * 0.16;
      ax.add(10, function (k) {
        marcador(f, k, X(lo), Y(la), 's', 4.4, '#000', '#fff', 0.6);
        texto(f, k, X(lo + (x1 - x0) * (dir_ ? -0.008 : 0.008)), Y(la - (y1 - y0) * 0.018), nome, { fs: 7.2, ha: dir_ ? 'right' : 'left', va: 'center', halo: 2.4 });
      });
    });
    leg = leg.concat([['sede', null, 'Sede municipal']]).concat(visivel(D.XINGU) ? [['xingu', null, 'Rio Xingu']] : [])
      .concat([['fill', '#D2D2D2', tipo === 'pontos' ? 'Municípios dos pontos' : 'Municípios atravessados'], ['fill', '#F3F3F3', 'Demais municípios']]);
    // escudo BR-230
    var vis = D.LINHA.filter(function (p) {
      return x0 + (x1 - x0) * 0.08 < p[0] && p[0] < x1 - (x1 - x0) * 0.08 && y0 + (y1 - y0) * 0.1 < p[1] && p[1] < y1 - (y1 - y0) * 0.1 && !emInset((p[0] - x0) / (x1 - x0), (p[1] - y0) / (y1 - y0), 0.04);
    });
    var sedesV = sedesXY.concat(rotIni);
    (vis.length > 40 ? [0.2, 0.8] : (vis.length ? [0.5] : [])).forEach(function (fr) {
      var jan = vis.slice(Math.max(0, Math.floor(vis.length * (fr - 0.15))), Math.max(1, Math.floor(vis.length * (fr + 0.15))));
      var p = jan[0], best = -1;
      jan.forEach(function (v) { var d = distMin([v[0], v[1] - 0.035 * (y1 - y0)], sedesV, 1); if (d > best) { best = d; p = v; } });
      ax.add(7, function (k) { texto(f, k, X(p[0]), Y(p[1] - (y1 - y0) * 0.035), 'BR-230', { fs: 6.3, bold: true, cor: '#555', ha: 'center', va: 'center', box: { round: true, pad: 0.22, fc: '#fff', ec: '#777', lw: 0.8 } }); });
    });
    // grade, norte e escala
    var passo = largura > 2.5 ? 0.5 : (largura > 1 ? 0.25 : (largura > 0.4 ? 0.1 : 0.05)), gx = [], gy = [];
    for (var v = Math.ceil(x0 / passo); v <= Math.floor(x1 / passo); v++) gx.push(v * passo);
    for (v = Math.ceil(y0 / passo); v <= Math.floor(y1 / passo); v++) gy.push(v * passo);
    function gms(v, h) { var d = Math.floor(Math.abs(v) + 1e-9), m = Math.round((Math.abs(v) - d) * 60); return d + '°' + (m < 10 ? '0' : '') + m + "'" + h; }
    ax.add(1.5, function (k) {   // a grade do matplotlib fica no zorder do eixo (1,5), por cima dos municípios
      gx.forEach(function (x) { traco(k, [[X(x), ax.t], [X(x), ax.t + ax.h]], '#9A9A9A', P(0.4), [P(0.4), P(1.65 * 0.4)]); });
      gy.forEach(function (y) { traco(k, [[ax.l, Y(y)], [ax.l + ax.w, Y(y)]], '#9A9A9A', P(0.4), [P(0.4), P(1.65 * 0.4)]); });
    });
    var nx = x0 + (x1 - x0) * 0.055, ny = y1 - (y1 - y0) * 0.10;
    ax.add(12, function (k) {
      // seta '-|>' do annotate: shrinkA/B de 2 pt e a ponta recuada 0,5·lw/sen(θ) para o canto em esquadria não passar do ponto
      var hl = P(0.4 * 16), hw = P(0.2 * 16), recuo = 0.5 * P(1.6) / (hw / hyp(hl, hw));
      var xa = X(nx), ya = Y(ny - (y1 - y0) * 0.03) - P(2), yb = Y(ny + (y1 - y0) * 0.045) + P(2) + recuo;
      traco(k, [[xa, ya], [xa, yb + hl * 0.6]], '#000', P(1.6), null, 'butt');
      k.beginPath(); k.moveTo(xa, yb); k.lineTo(xa - hw, yb + hl); k.lineTo(xa + hw, yb + hl); k.closePath(); k.fillStyle = '#000'; k.fill();
      k.lineWidth = P(1.6); k.strokeStyle = '#000'; k.lineJoin = 'miter'; k.stroke();
      texto(f, k, xa, Y(ny + (y1 - y0) * 0.06), 'N', { fs: 11, bold: true, ha: 'center', va: 'bottom' });
    });
    var kmdeg = 111.32 * coslat, alvo = (x1 - x0) * kmdeg * 0.20, esc = 0.5;
    if (alvo > 1) esc = [0.5, 1, 2, 5, 10, 20, 25, 50, 100, 200].filter(function (v) { return v >= alvo / 2; })[0] || 200;
    var seg = esc / kmdeg / 2, sx = x1 - (x1 - x0) * 0.05 - 4 * seg, sy = y0 + (y1 - y0) * 0.05;
    ax.add(11, function (k) { var yt = Y(sy - (y1 - y0) * 0.025 + (y1 - y0) * 0.085); retang(k, X(sx - seg * 0.35), yt, X(sx - seg * 0.35 + 4.7 * seg) - X(sx - seg * 0.35), Y(sy - (y1 - y0) * 0.025) - yt, '#fff', '#555', P(0.7)); });
    ax.add(12, function (k) {
      for (var i = 0; i < 4; i++) { var yt = Y(sy + (y1 - y0) * 0.011); retang(k, X(sx + i * seg), yt, X(sx + (i + 1) * seg) - X(sx + i * seg), Y(sy) - yt, i % 2 === 0 ? '#000' : '#fff', '#000', P(0.6)); }
      for (i = 0; i < 5; i++) texto(f, k, X(sx + i * seg), Y(sy + (y1 - y0) * 0.022), fkm(i * esc / 2, esc >= 2 ? 0 : 1), { fs: 6.3, ha: 'center', va: 'bottom' });
      texto(f, k, X(sx + 2 * seg), Y(sy - (y1 - y0) * 0.013), 'quilômetros', { fs: 6.3, ha: 'center', va: 'top' });
    });
    insets.forEach(function (d) { desenhaDetalhe(f, ax, c, pts, d, cruzados, coslat, corN); });
    // moldura da folha
    ctx.strokeStyle = '#000'; ctx.lineWidth = P(1.2); ctx.strokeRect(f.fx(0.012), f.fy(0.017 + 0.966), 0.976 * f.W, 0.966 * f.H);
    ax.render();
    f.depois.forEach(function (fn) { fn(); });
    // bordas, marcas e rótulos da grade
    ctx.strokeStyle = '#000'; ctx.lineWidth = P(0.8); ctx.strokeRect(ax.l, ax.t, ax.w, ax.h);
    var tl = P(3), pad = P(3.5);
    gx.forEach(function (x) {
      var px = X(x); traco(ctx, [[px, ax.t + ax.h], [px, ax.t + ax.h + tl]], '#000', P(0.8), null, 'butt'); traco(ctx, [[px, ax.t], [px, ax.t - tl]], '#000', P(0.8), null, 'butt');
      texto(f, ctx, px, ax.t + ax.h + tl + pad, gms(x, 'W'), { fs: 7, ha: 'center', va: 'top' });
      texto(f, ctx, px, ax.t - tl - pad, gms(x, 'W'), { fs: 7, ha: 'center', va: 'bottom' });
    });
    gy.forEach(function (y) {
      var py = Y(y); traco(ctx, [[ax.l, py], [ax.l - tl, py]], '#000', P(0.8), null, 'butt'); traco(ctx, [[ax.l + ax.w, py], [ax.l + ax.w + tl, py]], '#000', P(0.8), null, 'butt');
      texto(f, ctx, ax.l - tl - pad, py, gms(y, 'S'), { fs: 7, rot: 90, ha: 'right' });
    });
    // painel da direita
    var px = 0.705, pw = 0.265;
    function caixa(y, h) { ctx.strokeStyle = '#000'; ctx.lineWidth = P(0.9); ctx.strokeRect(f.fx(px), f.fy(y + h), pw * f.W, h * f.H); }
    function ftexto(u, v, s, o) { return texto(f, ctx, f.fx(u), f.fy(v), s, o); }
    function logo(img, ret) {
      var e = Eixo(f, ret, [0, img.width], [img.height, 0], { igual: true });
      ctx.imageSmoothingQuality = 'high'; ctx.drawImage(img, e.l, e.t, e.w, e.h);
    }
    caixa(0.862, 0.095);
    logo(D.LOGO_D, [px + 0.012, 0.872, 0.12, 0.075]);
    logo(D.LOGO_C, [px + pw - 0.105, 0.872, 0.095, 0.075]);
    caixa(0.742, 0.115);
    ftexto(px + pw / 2, 0.823, 'MAPA DE SITUAÇÃO', { fs: 15, bold: true, ha: 'center', va: 'center' });
    var sub = tipo === 'geral' ? (op.so === 'sel' ? (op.titulo || 'Contratos escolhidos, fiscalizados pela supervisora (CT 02 00393/2022)') : op.so === 'pc' ? 'Contratos de pontos críticos fiscalizados pela supervisora (CT 02 00393/2022)' : 'Contratos fiscalizados pela supervisora (CT 02 00393/2022)') : 'Contrato nº ' + c.numero + ' – ' + c.executora;
    ftexto(px + pw / 2, 0.789, quebra(sub, 58).join('\n'), { fs: 7.4, ha: 'center', va: 'center', ls: 1.3 });
    ftexto(px + pw / 2, 0.757, 'BR-230/PA  –  Unidade Local de Altamira/PA', { fs: 7.4, ha: 'center', va: 'center' });
    caixa(0.582, 0.155);
    ftexto(px + 0.008, 0.726, 'LOCALIZAÇÃO NO BRASIL', { fs: 7, bold: true, va: 'center' });
    var ai = Eixo(f, [px + 0.035, 0.588, 0.20, 0.125], [-74.5, -34], [-34.5, 6], { igual: true });
    D.UFS.forEach(function (u) { u[1].forEach(function (a) { ai.add(1, function (k) { poligono(k, a.map(function (q) { return [ai.X(q[0]), ai.Y(q[1])]; }), u[0] === '15' ? '#B9B9B9' : '#F1F1F1', '#6F6F6F', P(0.35)); }); }); });
    ai.add(5, function (k) { retang(k, ai.X(x0), ai.Y(y1), ai.X(x1) - ai.X(x0), ai.Y(y0) - ai.Y(y1), null, VERM, P(1.1)); });
    ai.add(6, function (k) { texto(f, k, ai.X(-52.5), ai.Y(-6.5), 'PA', { fs: 6.5, bold: true, ha: 'center' }); });
    ai.render(false);
    caixa(0.398, 0.179);
    ftexto(px + 0.008, 0.563, 'LEGENDA', { fs: 7, bold: true, va: 'center' });
    var al = Eixo(f, [px + 0.004, 0.402, pw - 0.008, 0.150], [0, 10], [leg.length + 0.2, -0.2]);
    leg.forEach(function (it, i) {
      var y = i + 0.5, t = it[2], k = it[0], cor = it[1];
      al.add(1, function (g) {
        var a = [al.X(0.4), al.Y(y)], b = [al.X(1.5), al.Y(y)];
        if (k === 'linha') traco(g, [a, b], cor, P(3));
        else if (k === 'trac') traco(g, [a, b], cor, P(1.7), [P(1.7 * 3), P(1.7 * 2)]);
        else if (k === 'tracv') traco(g, [a, b], cor, P(2.2), [P(2.2 * 2.5), P(2.2 * 1.6)]);
        else if (k === 'pino') { marcador(f, g, al.X(0.95), al.Y(y), 'o', 8, '#2B2B2B', '#fff', 1); texto(f, g, al.X(0.95), al.Y(y), 'n', { fs: 5.5, cor: '#fff', ha: 'center', va: 'center' }); }
        else if (k === 'sede') marcador(f, g, al.X(0.95), al.Y(y), 's', 4.4, '#000', '#fff', 1);
        else if (k === 'faixa') { if (cor !== AMAR) g.globalAlpha = 0.35; traco(g, [a, b], cor, P(8)); g.globalAlpha = 1; if (cor === AMAR) traco(g, [a, b], CORES_GERAL[0], P(2.2)); }
        else if (k === 'tri') marcador(f, g, al.X(0.95), al.Y(y), '^', 5.5, cor, '#fff', 0.5);
        else if (k === 'bola') marcador(f, g, al.X(0.95), al.Y(y), 'o', 6.2, cor, '#fff', 0.9);
        else if (k === 'xingu') traco(g, [a, b], '#AFC6D9', P(4));
        else if (k === 'fill') retang(g, al.X(0.4), al.Y(y - 0.3), al.X(1.5) - al.X(0.4), al.Y(y + 0.3) - al.Y(y - 0.3), cor, '#7F7F7F', P(0.6));
        texto(f, g, al.X(1.9), al.Y(y), t, { fs: leg.length < 11 ? 6.6 : 5.9, va: 'center' });
      });
    });
    al.render(false);
    caixa(0.140, 0.253);
    var linhas, y;
    if (tipo === 'trecho' || tipo === 'ramal' || tipo === 'geral') {
      ftexto(px + 0.008, 0.378, tipo !== 'geral' ? 'DADOS DO CONTRATO' : 'CONTRATOS', { fs: 7, bold: true, va: 'center' });
      if (tipo === 'geral') {
        y = 0.360;
        var dyL = Math.min(0.0128, 0.165 / Math.max(1, listaGeral.length)), fsL = dyL < 0.0128 ? 5.4 : 6.0;   // v340: seleção grande ainda cabe na caixa
        listaGeral.forEach(function (l) {
          ctx.fillStyle = l[0]; ctx.fillRect(f.fx(px + 0.009), f.fy(y - 0.0085 + 0.0042), 0.022 * f.W, 0.0042 * f.H);
          ftexto(px + 0.036, y - 0.0065, l[2], { fs: fsL, va: 'center' }); y -= dyL;
        });
        linhas = op.so === 'sel' ? [['Trecho no mapa', c.kmIni != null ? 'km ' + fkm(c.kmIni) + ' a ' + fkm(c.kmFim) + ' (SNV 202607A)' : 'travessia urbana de Altamira']].concat(op.totPc ? [['Pontos', op.totPc + ' pontos críticos e obras localizadas']] : [])
          : op.so === 'pc' ? [['Pontos', (op.totPc || 0) + ' pontos críticos e obras localizadas, pelo km do cadastro do VIA-230'],
          ['Trecho', 'Novo Repartimento – Rurópolis, km 301,1 a 999,8 (SNV 202607A)']]
          : op.geralLinhas || [['Sinalização', '02 00709/2021 · Sinalisa · lote único, do início ao fim (faixa amarela)'], ['OAEs', '02 00424/2024 · Plennus · lote único, 36 OAEs do início ao fim (triângulos)'],
          ['Pontos críticos', '267, 314, 315, 385 e 061 (no mapa dos pontos críticos)'],
          ['Trecho', 'Novo Repartimento – Rurópolis, km 301,1 a 999,8 (SNV 202607A)']];
        y -= 0.006;
      } else {
        linhas = [['Contrato', c.numero], ['Executora', c.executora], ['Objeto', c.objeto || '—'], ['Lote', c.lote || '—'],
          ['Trecho', (c.origem || '') + ' – ' + (c.destino || '')],
          ['km do site', tipo === 'ramal' ? 'km ' + fkm(c.kmIni, 2) + ' a ' + fkm(c.kmFim, 2) + ' (km local do SNV)' : 'km ' + fkm(c.kmIni) + ' a ' + fkm(c.kmFim) + ' (SNV 202607A)']];
        if (c.kmIniC != null && tipo !== 'ramal') linhas.push(['km do contrato', 'km ' + fkm(c.kmIniC) + ' a ' + fkm(c.kmFimC) + ' (' + (c.snv || '') + ')']);
        if (c.ext) linhas.push(['Extensão', fkm(c.ext, 2) + ' km']);
        linhas.push(['Municípios', cruzados.slice().sort(cmpPt).join(', ')]);
        y = 0.358;
      }
      var qb = linhas.map(function (l) { return [l[0], quebra(l[1], 44)]; }), nl = 0;
      qb.forEach(function (q) { nl += q[1].length; });
      var h = Math.min(0.0165, (y - 0.150 - 0.0045 * qb.length) / nl), fs_ = h > 0.0125 ? 6.4 : 5.9;
      qb.forEach(function (q) {
        ftexto(px + 0.008, y, q[0], { fs: fs_, bold: true, va: 'top' });
        ftexto(px + 0.085, y, q[1].join('\n'), { fs: fs_, va: 'top', ls: 1.25 });
        y -= h * q[1].length + 0.0045;
      });
    } else {
      ftexto(px + 0.008, 0.378, c.rotulo !== 'OAE' ? 'RELAÇÃO DOS PONTOS' : 'RELAÇÃO DAS OAEs', { fs: 7, bold: true, va: 'center' });
      ftexto(px + 0.008, 0.362, quebra(c.numero + ' · ' + c.executora + ' · ' + (c.objeto || ''), 70).join('\n'), { fs: 5.8, va: 'top', cor: '#333', ls: 1.2 });
      var ordem = pts.slice().sort(function (a, b) { return a[0] - b[0]; });
      if (c.relNome) relComNota(ordem); else {
      var ncol = ordem.length > 20 ? 3 : (ordem.length > 9 ? 2 : 1), porcol = Math.ceil(ordem.length / ncol), y0t = 0.322;
      var dy = Math.min(0.0158, 0.150 / porcol), fs = ncol === 1 ? 6.3 : (ncol === 2 ? 5.9 : 4.9), yy1 = y0t;
      ordem.forEach(function (pk, i) {
        var num = pk[0], nome = pk[1], a = pk[2], b = pk[3], desc = pk[4], col = Math.floor(i / porcol), lin = i % porcol;
        var xx = px + 0.008 + col * (pw - 0.012) / ncol, yy = ncol > 1 ? y0t - lin * dy : yy1, t;
        if (c.rotulo === 'OAE') t = (num < 10 ? ' ' : '') + num + '  ' + nome.split(' ').slice(2).join(' ') + '  km ' + fkm(a, 2);
        else if (ncol === 1) t = num + '  ' + nome + '  ·  km ' + fkm(a, 2) + (b - a > 0.05 ? ' a ' + fkm(b, 2) : '') + (desc ? '  ·  ' + desc : '');
        else t = nome + '  km ' + fkm(a, 2) + (b - a > 0.05 ? '–' + fkm(b, 2) : '');
        var tt = ncol === 1 ? quebra(t, 66).join('\n') : t;
        ftexto(xx, yy, tt, { fs: fs, va: 'top', ls: 1.2 });
        yy1 -= dy * (tt.split('\n').length) * 0.9 + dy * 0.25;
      });
      }
      ftexto(px + 0.008, 0.146, quebra('Municípios: ' + cruzados.slice().sort(cmpPt).join(', '), 88).join('\n'), { fs: 5.6, va: 'bottom', cor: '#333', ls: 1.2 });
    }
    // v417 (Relatório P14A): a relação com o nome e a nota, uma letra só para todas as linhas; até 3 colunas.
    //   (Neon) o fim da lista fica acima dos "Municípios" (que pode ter 2 linhas) e nenhuma linha passa da coluna.
    function relComNota(ordem) {
      var n = ordem.length, mlin = quebra('Municípios: ' + cruzados.slice().sort(cmpPt).join(', '), 88).length;
      var y0t = 0.322, util = y0t - (0.146 + mlin * 0.0115 + 0.006), dois = ordem.some(function (pk) { return pk[0] > 9; });
      var txt = function (q) { return q.a + q.nome + q.b; };
      // v418: para 1, 2 e 3 colunas, a letra que cabe na altura e na largura; fica a de letra maior (empate: menos colunas)
      var plano = function (ncol) {
        var porcol = Math.ceil(n / ncol), dy = Math.min(0.0158, util / porcol), fs = Math.min(6.3, Math.floor(dy * 8.27 * 72 / 1.3 * 10) / 10);
        var cw = ((pw - 0.016) / ncol - (ncol > 1 ? 0.006 : 0)) * f.W;
        var ps = ordem.map(function (pk) { return { a: (dois && pk[0] < 10 ? '  ' : '') + pk[0] + '  ', nome: pk[1], b: '  km ' + fkm(pk[2], 2) + (pk[4] ? '  ·  ' + pk[4] : '') }; });
        var larga = function (z) { return ps.some(function (q) { return mede(f, txt(q), { fs: z }).w > cw; }); };
        if (larga(fs) && larga(Math.max(4.2, fs - 0.8))) ps.forEach(function (q) { q.b = q.b.replace(/(  ·  Nota \d) – [^·]*$/, '$1'); });   // só o nome da nota sai (a legenda diz)
        while (fs > 4.2 && larga(fs)) fs = Math.round((fs - 0.1) * 10) / 10;
        var cheio = ps.every(function (q) { return / – /.test(q.b) || !/Nota/.test(q.b); });
        return { ncol: ncol, porcol: porcol, dy: dy, fs: fs, cw: cw, ps: ps, nota: cheio };
      };
      var P = [plano(1), plano(2), plano(3)].reduce(function (m, q) { return q.fs > m.fs + 0.05 || (Math.abs(q.fs - m.fs) <= 0.05 && q.nota && !m.nota) ? q : m; });
      P.ps.forEach(function (q) { while (q.nome.length > 4 && mede(f, txt(q), { fs: P.fs }).w > P.cw) q.nome = q.nome.slice(0, -2).replace(/\s+$/, '') + '…'; });   // ainda larga: o nome encurta com reticências
      P.ps.forEach(function (q, i) {
        var col = Math.floor(i / P.porcol), lin = i % P.porcol;
        ftexto(px + 0.008 + col * (pw - 0.012) / P.ncol, y0t - lin * P.dy, txt(q), { fs: P.fs, va: 'top' });
      });
    }
    caixa(0.030, 0.105);
    ftexto(px + 0.008, 0.123, 'NOTAS', { fs: 7, bold: true, va: 'center' });
    ftexto(px + 0.008, 0.111, 'Coordenadas geográficas – Datum SIRGAS 2000. Limites municipais:\nIBGE (malhas territoriais). Eixo e quilometragem da BR-230:\nSNV DNIT 202607A (VGeo). Sedes municipais: OpenStreetMap.\nPontos e OAEs pelo km do cadastro do VIA-230.', { fs: 5.9, va: 'top', ls: 1.3 });
    ftexto(px + 0.008, 0.040, 'Consórcio Magna-Enecon', { fs: 6.4, va: 'center' });
    var hj = new Date(), elab = op.elaborado || (MESES[hj.getMonth()] + '/' + hj.getFullYear());
    ftexto(px + pw - 0.008, 0.040, 'Elaborado em ' + elab, { fs: 6.4, bold: true, ha: 'right', va: 'center' });
    return { f: f, municipios: cruzados.slice().sort(cmpPt) };
  }
  function cmpPt(a, b) { return a.localeCompare(b, 'pt-BR'); }

  function desenhar(c, op) {
    return carregar().then(function () {
      var r = desenhaMapa(c, op || {}), cv = r.f.cv;
      return new Promise(function (res, rej) {
        cv.toBlob(function (b) {
          if (!b) return rej(new Error('não deu para gerar a imagem do mapa'));
          b.arrayBuffer().then(function (buf) { res({ canvas: cv, png: new Uint8Array(buf), w: cv.width, h: cv.height, municipios: r.municipios }); }, rej);
        }, 'image/png');
      });
    });
  }
  // o mapa de um contrato pelo número curto ('558', '393'...), com os dados do gerador; o 393 leva os trechos de conservação
  function doContrato(id, op) {
    return carregar().then(function () {
      var L = window.MAPA_BASE.cts || [], pc = String(id) === '393pc', sel = String(id) === 'sel', c = L.filter(function (x) { return x.id === (pc || sel ? '393' : String(id)); })[0];
      if (!c) throw new Error('sem os dados do contrato ' + id + ' para o mapa');
      var o = {}; for (var k in (op || {})) o[k] = op[k];
      if (c.tipo === 'geral' && !o.geral) o.geral = L;
      if (c.tipo === 'geral') {
        var oae = L.filter(function (x) { return x.id === '424'; })[0];
        if (!o.oaes && oae) o.oaes = oae.pontos || [];
        if (pc) { o.so = 'pc'; o.pc = L.filter(function (x) { return x.tipo === 'pontos' && x.id !== '424'; }); }
        if (sel) {   // v340: seleção montada na tela: { ids: ['558', '314'...], enq: 'esc' (só os escolhidos) | 'br', titulo }
          var ids = (o.ids || []).map(String);
          o.so = 'sel'; o.sel = L.filter(function (x) { return x.id !== '393' && ids.indexOf(x.id) >= 0; });
          if (!o.sel.length) throw new Error('marque pelo menos um contrato');
          o.loteKm = [c.kmIni, c.kmFim]; c = JSON.parse(JSON.stringify(c));
          if (o.enq !== 'br') {
            var ks = [];
            o.sel.forEach(function (x) {
              if (x.id === '709' || x.id === '424') { ks.push(c.kmIni, c.kmFim); return; }
              if (x.tipo === 'ramal') return;
              if (x.tipo === 'pontos' && !x.ext) (x.pontos || []).forEach(function (p) { ks.push(+p[1], +p[2]); });
              else ks.push(x.kmIni, x.kmFim);
            });
            if (ks.length) { c.kmIni = Math.min.apply(null, ks); c.kmFim = Math.max.apply(null, ks); } else { c.kmIni = null; c.kmFim = null; }
          }
        }
      }
      if (c.tipo === 'pontos' && !c.rotulo) c.rotulo = String(id) === '424' ? 'OAE' : 'Ponto crítico';
      if ((String(id) === '314' || String(id) === '315') && c.faixaLote == null) c.faixaLote = true;
      return desenhar(c, o);
    });
  }
  window.SupMapa = { carregar: carregar, desenhar: desenhar, doContrato: doContrato, _int: { fkm: fkm, kmpt: kmpt, quebra: quebra } };
})();
