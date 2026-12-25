/* v473 (canvas "O que o site pode preencher", parte 4): o croqui dos pontos críticos, na escala do km, pelo cadastro do contrato.
   Só desenha: recebe os pontos, o SNV (superfície) e as cidades, e devolve o SVG que vai na tela e no Word dos Produtos 14. */
(function (raiz) {
  'use strict';
  // cidades da BR-230/PA na UL Altamira, no km do SNV 202607A (as mesmas da visão geral)
  var CID = [['Novo Repartimento', 301.3], ['Pacajá', 406.9], ['Anapu', 488.5], ['Altamira', 624.7], ['Brasil Novo', 697.8], ['Medicilândia', 741.7], ['Uruará', 848.8], ['Placas', 909.8], ['Rurópolis', 999.8]];
  var SUP = { IMP: ['#e46c0a', 'Revestimento primário'], PAV: ['#8a8f98', 'Pavimentado'], PLA: ['#cfd3d9', 'Planejado (SNV)'], TRV: ['#a9c7e8', 'Travessia'], '': ['#e6e8ec', 'Sem dado no SNV'] };
  function esc(t) { return String(t == null ? '' : t).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function n1(v, d) { return Number(v).toFixed(d).replace('.', ','); }
  function r1(v) { return Math.round(v * 10) / 10; }
  // o nome como cabe no desenho: sem caractere que o SVG não aceita e, se for comprido, com reticências
  function nome(t) { t = String(t || '').replace(/[\u0000-\u001f\u007f-\u009f\ud800-\udfff\ufffe\uffff]/g, '').trim() || '?'; return t.length > 18 ? t.slice(0, 17).trim() + '…' : t; }
  function validos(pts) {
    return (pts || []).map(function (p) { var a = p && p.kmIni != null && p.kmIni !== '' ? Number(p.kmIni) : NaN, b = p && p.kmFim != null && p.kmFim !== '' ? Number(p.kmFim) : a; return { nome: nome(p && p.nome), a: Math.min(a, b), b: Math.max(a, b) }; })
      .filter(function (p) { return isFinite(p.a) && isFinite(p.b); }).sort(function (x, y) { return x.a - y.a || x.b - y.b; });
  }
  // o trecho desenhado: o do contrato, com todos os pontos dentro, uma folga onde algo fica na ponta e 12 km no mínimo
  function trecho(pts, ki, kf, cid) {
    var A = pts[0].a, B = pts[0].b; pts.forEach(function (p) { A = Math.min(A, p.a); B = Math.max(B, p.b); });
    if (isFinite(ki) && isFinite(kf) && kf > ki) { A = Math.min(A, ki); B = Math.max(B, kf); }
    var f = Math.max((B - A) * 0.08, 0.5), perto = (B - A) * 0.04, ms = pts.map(function (p) { return (p.a + p.b) / 2; }).concat(cid.filter(function (c) { return c[1] >= A && c[1] <= B; }).map(function (c) { return c[1]; })), a0 = A, b0 = B;
    if (ms.some(function (m) { return m - a0 <= perto; })) A -= f; if (ms.some(function (m) { return b0 - m <= perto; })) B += f;
    if (B - A < 12) { var m = (A + B) / 2; A = m - 6; B = m + 6; }
    return [A, B];
  }
  function desenha(o) {   // o: { num, pontos, ki, kf, snv: [{kmIni, kmFim, superficie}], cid?, nota? }
    var pts = validos(o.pontos); if (!pts.length) return null;
    var cid = o.cid || CID, T = trecho(pts, Number(o.ki), Number(o.kf), cid), A = T[0], B = T[1], X = function (k) { return 50 + (k - A) / (B - A) * 900; }, Y = 250, H = 26, s = '', usa = {};
    // a pista, pela superfície do SNV
    var tr = (o.snv || []).filter(function (g) { return g.kmFim > A && g.kmIni < B; }).map(function (g) { return { a: Math.max(A, g.kmIni), b: Math.min(B, g.kmFim), t: SUP[g.superficie] ? g.superficie : '' }; }).sort(function (x, y) { return x.a - y.a; }), at = A, pista = [];
    tr.forEach(function (g) { if (g.a > at + 0.001) pista.push({ a: at, b: g.a, t: '' }); if (g.b > at) { pista.push({ a: Math.max(at, g.a), b: g.b, t: g.t }); at = g.b; } }); if (at < B - 0.001) pista.push({ a: at, b: B, t: '' });
    // a folga da ponta que passa do fim da rodovia no SNV não é estrada (só some se não há ponto ali)
    if (tr.length) pista = pista.filter(function (g, i) { return g.t || (i > 0 && i < pista.length - 1) || pts.some(function (p) { return p.b > g.a + 0.001 && p.a < g.b - 0.001; }); });
    var rA = pista.length ? pista[0].a : A, rB = pista.length ? pista[pista.length - 1].b : B;
    pista.forEach(function (g) { usa[g.t] = 1; s += '<rect x="' + r1(X(g.a)) + '" y="' + (Y - H / 2) + '" width="' + r1(X(g.b) - X(g.a) + 0.3) + '" height="' + H + '" fill="' + SUP[g.t][0] + '"/>'; });
    // as cidades dentro do trecho
    var dentro = cid.filter(function (c) { return c[1] >= A && c[1] <= B; }), oc = [];   // oc: o que já ocupa espaço { l: x0, r: x1, t: y0, b: y1 }
    var bate = function (q, so) { return oc.some(function (z) { return !(so && (z.los || (so > 1 && !z.nm))) && q.l < z.r && q.r > z.l && q.t < z.b && q.b > z.t; }); };
    // para que lado ficam as cidades de fora (o lugar delas é reservado antes)
    var esq = cid.filter(function (c) { return c[1] < A; }).pop(), dir = cid.filter(function (c) { return c[1] > B; })[0];
    if (esq) oc.push({ l: 58, r: 232, t: 62, b: 90, nm: 1 }); if (dir) oc.push({ l: 768, r: 942, t: 62, b: 90, nm: 1 });
    dentro.forEach(function (c) {
      var u = X(c[1]), nm = c[0].toUpperCase() + '/PA', w = nm.length * 5.9 + 6, tx, y; [0, 25, -25, 50, -50, 75, -75].some(function (d) { tx = Math.min(Math.max(u + d, w + 6), 994 - w); y = [112, 74, 156].filter(function (v) { return !bate({ l: tx - w, r: tx + w, t: v - 17, b: v + 24 }); })[0]; return y; }); if (!y) { tx = Math.min(Math.max(u, w + 6), 994 - w); y = 112; }
      s += '<line x1="' + r1(u) + '" y1="' + (Y - 20) + '" x2="' + r1(u) + '" y2="' + (y + 26) + '" stroke="#222"/><path d="M' + r1(u) + ' ' + (Y - 20) + 'l15 20l-15 20l-15 -20z" fill="#ff0" stroke="#222"/><text x="' + r1(tx) + '" y="' + y + '" font-size="17" font-weight="700" text-anchor="middle">' + esc(nm) + '</text><text x="' + r1(Math.abs(tx - u) > w - 20 ? tx : u) + '" y="' + (y + 18) + '" font-size="12" text-anchor="middle">km ' + n1(c[1], 1) + '</text>';
      oc.push({ l: tx - w, r: tx + w, t: y - 17, b: y + 24, nm: 1 }, { l: u - 5, r: u + 5, t: y + 20, b: Y - 13 }, { l: u - 17, r: u + 17, t: Y - 22, b: Y + 22, los: 1 });
    });
    // os pontos: o nome vai no primeiro lugar livre, alternando em cima e embaixo; a linha não atravessa outro nome
    var CIMA = [175, 145, 112], BAIXO = [335, 365, 385], fios = [], vez = 0, ap = 0;
    pts.forEach(function (p, i) {
      var x = X((p.a + p.b) / 2), w = Math.max(12, p.nome.length * 4.6 + 3), sob = pts.some(function (q, j) { return j < i && q.b > p.a + 0.0001 && q.a < p.b; }), lug = null, lx = x;
      s += '<rect x="' + r1(X(p.a)) + '" y="' + (Y - H / 2) + '" width="' + r1(Math.max(2.5, X(p.b) - X(p.a))) + '" height="' + H + '" fill="' + (sob ? '#1f4e9c' : '#5b8fd9') + '"/>';
      var ys = []; for (var k = 0; k < 3; k++) ys = ys.concat(vez % 2 ? [BAIXO[k], CIMA[k]] : [CIMA[k], BAIXO[k]]);
      // 1ª volta: a linha do ponto só não pode cruzar nome nem outra linha (o losango da cidade ao lado não conta); 2ª: apertado, basta o nome não cair em cima de outro
      [1, 2].some(function (so) { return [0, 14, -14, 26, -26, 40, -40, 56, -56, 72, -72].some(function (d) { return ys.some(function (y) {
        var tx = Math.min(Math.max(x + d, w + 6), 994 - w), up = y < Y, q = { l: tx - w, r: tx + w, t: y - 13, b: y + 3 }, y1 = up ? Y - H / 2 - 18 : Y + H / 2 + 30, y2 = up ? y + 6 : y - 14, fio = [{ l: x - 1.5, r: x + 1.5, t: Math.min(y1, up ? Y - 14 : Y + 14), b: Math.max(y1, up ? Y - 14 : Y + 14) }];
        for (var z = 0; z <= 6; z++) { var fx = x + (tx - x) * z / 6, fy = y1 + (y2 - y1) * z / 6; fio.push({ l: fx - 2, r: fx + 2, t: fy - 3, b: fy + 3 }); }
        if (bate(q, so > 1 ? 2 : 0) || (so < 2 && fio.some(function (g) { return bate(g, 1); }))) return false;
        lug = { y: y, up: up, y1: y1, y2: y2 }; lx = tx; q.nm = 1; oc.push(q); fio.forEach(function (g) { oc.push(g); }); if (!up) fios.push(x); return true;
      }); }); });
      if (!lug) { ap++; lug = { y: 175, up: true, y1: Y - 31, y2: 181 }; lx = x; }   // apertado demais: sai mesmo assim, por cima
      vez = lug.up ? 1 : 0;
      s += '<path d="M' + r1(x) + ' ' + (lug.up ? Y - H / 2 : Y + H / 2) + 'L' + r1(x) + ' ' + lug.y1 + 'L' + r1(lx) + ' ' + lug.y2 + '" fill="none" stroke="#222"/><text x="' + r1(lx) + '" y="' + lug.y + '" font-size="14" font-weight="700" text-anchor="middle">' + esc(p.nome) + '</text>';
    });
    // a régua do km (o número sai do caminho das linhas)
    var pas = [1, 2, 5, 10, 20, 50, 100].filter(function (q) { return (B - A) / q <= 14; })[0] || 100, rg = '';
    for (var k = Math.ceil(A / pas) * pas; k <= B + 1e-6; k += pas) { if (k < rA - 1e-6 || k > rB + 1e-6) continue; var kx = X(k), livre = fios.every(function (q) { return Math.abs(q - kx) > 15; }) && dentro.every(function (c) { return Math.abs(X(c[1]) - kx) > 17; }); rg += '<line x1="' + r1(kx) + '" y1="' + (Y + H / 2) + '" x2="' + r1(kx) + '" y2="' + (Y + H / 2 + 9) + '" stroke="#444"/>' + (livre ? '<text x="' + r1(kx) + '" y="' + (Y + H / 2 + 22) + '" font-size="11.5" text-anchor="middle" fill="#444">' + k + '</text>' : ''); }
    s = rg + s;
    if (esq) s += '<path d="M230 84H60m0 0l10 -5m-10 5l10 5" stroke="#222" stroke-width="1.6" fill="none"/><text x="145" y="76" font-size="13" text-anchor="middle">' + esc(esq[0].toUpperCase()) + '/PA</text>';
    if (dir) s += '<path d="M770 84H940m0 0l-10 -5m10 5l-10 5" stroke="#222" stroke-width="1.6" fill="none"/><text x="855" y="76" font-size="13" text-anchor="middle">' + esc(dir[0].toUpperCase()) + '/PA</text>';
    // a legenda só com o que aparece
    var lg = [['Ponto crítico', '#5b8fd9']]; ['IMP', 'PAV', 'PLA', 'TRV', ''].forEach(function (t) { if (usa[t]) lg.push([SUP[t][1], SUP[t][0]]); }); if (dentro.length) lg.push(['Cidade', '']);
    var alt = 24 + lg.length * 23, y0 = 398; s += '<rect x="360" y="' + y0 + '" width="280" height="' + alt + '" fill="#fff" stroke="#222"/><rect x="360" y="' + y0 + '" width="280" height="20" fill="#111"/><text x="500" y="' + (y0 + 14) + '" font-size="12" font-weight="700" fill="#fff" text-anchor="middle">LEGENDA</text>';
    lg.forEach(function (l, i) { var y = y0 + 25 + i * 23; s += '<text x="372" y="' + (y + 13) + '" font-size="12.5">' + l[0] + '</text>' + (l[1] ? '<rect x="540" y="' + y + '" width="80" height="15" fill="' + l[1] + '"/>' : '<path d="M580 ' + (y - 2) + 'l10 10l-10 10l-10 -10z" fill="#ff0" stroke="#222"/>'); });
    var ext = pts.reduce(function (q, p) { return q + p.b - p.a; }, 0), alto = y0 + alt + 12, sub = [o.num ? 'CT ' + o.num : '', pts.length + (pts.length === 1 ? ' ponto' : ' pontos'), ext > 0.0005 ? n1(ext, ext < 0.995 || Math.abs(ext * 100 - Math.round(ext * 100)) > 0.01 ? 3 : 2) + ' km' : '', o.nota || ''].filter(Boolean).join(' · ');
    var K0 = Number(o.ki), K1 = Number(o.kf), longe = K1 > K0 ? pts.filter(function (p) { return p.a < K0 - 5 || p.b > K1 + 5; }).map(function (p) { return p.nome; }) : [];
    return { n: pts.length, ext: ext, longe: longe, apertado: ap, fora: (o.pontos || []).length - pts.length, svg: '<svg xmlns="http://www.w3.org/2000/svg" width="1000" height="' + alto + '" viewBox="0 0 1000 ' + alto + '" font-family="Arial, Helvetica, sans-serif" role="img" aria-label="Croqui dos pontos críticos: ' + esc(sub) + '"><rect x="1" y="1" width="998" height="' + (alto - 4) + '" fill="#fff" stroke="#222"/><text x="500" y="30" font-size="19" font-weight="700" text-anchor="middle">LEVANTAMENTO DOS PONTOS CRÍTICOS - CROQUI</text><text x="500" y="50" font-size="13" text-anchor="middle">' + esc(sub) + '</text>' + s + '</svg>' };
  }
  raiz.SupCroqui = { desenha: desenha, _t: { validos: validos, trecho: trecho } };
})(typeof window !== 'undefined' ? window : globalThis);
