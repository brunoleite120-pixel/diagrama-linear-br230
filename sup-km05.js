/* v465: os km do P05A e do P05B quando um contrato novo entra no produto.
   O Boletim mede km fixos (451,92 no P05A e 256 no P05B, a tabela de trechos do contrato 393). Contrato novo não soma sozinho: o site diz quanto do
   trecho ainda não é contado e a pessoa confirma. O decidido fica na medição, em dados.km5 = { A: [['ct-x', 12.3]], B: [] } (0 = não soma), e vale
   para as seguintes: dados.km5t é o total da cadeia (o da anterior com o desta por cima). ['ct-x', 0, 's'] = tirado porque o contrato saiu do
   produto: se ele voltar, pergunta de novo. Regras puras, sem tela nem banco. */
(function (raiz) {
  'use strict';
  var CTID = /^ct-[A-Za-z0-9\-]{1,40}$/, PR = ['A', 'B'], TETO = 2000;
  // os contratos que já estão nos km fixos e o trecho de cada um no km do site (l: o eixo próprio da travessia de Altamira, 230UPA1005)
  var BASE = {
    A: { 'ct-558': [301.3, 383.6], 'ct-310': [383.6, 488.5], 'ct-419': [488.5, 563.7], 'ct-264': [564.1, 642.4], 'ct-665': [642.4, 743.8], 'ct-731': [0, 15.22, 'l'] },
    B: { 'ct-437': [743.8, 865.8], 'ct-438': [865.8, 999.8] }
  };
  function r2(v) { return Math.round((v + Number.EPSILON) * 100) / 100; }
  function num(v) { return typeof v === 'number' && isFinite(v); }
  function limpa(x) {   // só o que tem o formato; nada decidido = null
    if (!x || typeof x !== 'object') return null;
    var o = { A: [], B: [] }, n = 0;
    PR.forEach(function (p) {
      var ja = {}; (Array.isArray(x[p]) ? x[p] : []).forEach(function (y) {
        if (!Array.isArray(y) || typeof y[0] !== 'string' || !CTID.test(y[0]) || BASE[p][y[0]] || !num(y[1]) || y[1] < 0 || y[1] > TETO) return;
        var z = [y[0], r2(y[1])]; if (y[2] === 's' && !z[1]) z.push('s');
        if (ja[y[0]] != null) o[p][ja[y[0]]] = z; else { ja[y[0]] = o[p].length; o[p].push(z); n++; }
      });
    });
    return n ? o : null;
  }
  function une(ant, eu) {   // o da anterior com o desta por cima, contrato a contrato
    var a = limpa(ant) || { A: [], B: [] }, b = limpa(eu) || { A: [], B: [] };
    return limpa({ A: a.A.concat(b.A), B: a.B.concat(b.B) });
  }
  function acha(x, p, cid) { var l = x && x[p] || []; for (var i = 0; i < l.length; i++) if (l[i][0] === cid) return l[i][1]; return null; }
  function saiu(x, p, cid) { return (x && x[p] || []).some(function (y) { return y[0] === cid && y[2] === 's'; }); }
  function poe(x, p, cid, km, m) {   // km null = tira a decisão desta medição; m = 's' quando os km saem porque o contrato saiu do produto
    var o = limpa(x) || { A: [], B: [] }; o[p] = o[p].filter(function (y) { return y[0] !== cid; }); if (km != null) o[p].push(m ? [cid, km, m] : [cid, km]); return limpa(o);
  }
  function soma(x, p) { return r2((x && x[p] || []).reduce(function (a, y) { return a + y[1]; }, 0)); }
  function sig(x) { var o = limpa(x); return o ? PR.map(function (p) { return p + o[p].map(function (y) { return y[0] + '=' + y[1] + (y[2] || ''); }).sort().join(','); }).join('|') : ''; }
  // o trecho do contrato no km do site; sem ele, pela régua da versão do SNV (conv(km, contrato) -> km do site); null = a ficha não diz
  function faixa(c, conv) {
    if (!c) return null; var a = c.kmIni, b = c.kmFim, ca = c.kmIniContrato, cb = c.kmFimContrato, l = c.kmLocal ? 'l' : '';
    if ((!num(a) || !num(b)) && !l && conv && num(ca) && num(cb)) { a = conv(ca, c); b = conv(cb, c); }
    if (!num(a) || !num(b) || Math.abs(a - b) < 0.005) return null;
    return [Math.min(a, b), Math.max(a, b), l];
  }
  function ext(c, fx) {   // a extensão que o contrato escreve; sem ela, a do km do site
    if (c && num(c.kmIniContrato) && num(c.kmFimContrato) && Math.abs(c.kmIniContrato - c.kmFimContrato) >= 0.005) return r2(Math.abs(c.kmFimContrato - c.kmIniContrato));
    return fx ? r2(fx[1] - fx[0]) : null;
  }
  // quanto do trecho ainda não é contado, e quem já conta o resto. outros = [{ id, p, fx }]
  function livre(fx, outros) {
    var p = fx[0], s = 0, por = [];
    outros.filter(function (o) { return o.fx && (o.fx[2] || '') === (fx[2] || ''); }).sort(function (x, y) { return x.fx[0] - y.fx[0]; }).forEach(function (o) {
      var a = Math.max(fx[0], o.fx[0]), b = Math.min(fx[1], o.fx[1]); if (b - a < 0.005) return;
      if (b - a > 0.05) por.push({ id: o.id, p: o.p, km: r2(b - a) });
      if (a > p) s += a - p; p = Math.max(p, b);
    });
    if (p < fx[1]) s += fx[1] - p;
    return { km: r2(s), por: por };
  }
  // o que dizer do contrato: { ext, fx, livre, por, sug, sem, vel, st: 'livre' | 'parte' | 'contado' | 'semkm' }. foi(id, p) = o contrato já não está
  // no produto: não desconta, mas vai em vel se ainda soma km deste trecho. sem = os que somam km e não têm trecho para comparar
  function caso(c, prod, tot, ctDe, conv, foi) {
    var fx = faixa(c, conv), o = { ext: ext(c, fx), fx: fx, livre: null, por: [], sug: null, sem: [], vel: [], st: 'semkm' }; if (!fx) return o;
    var out = [], ido = []; PR.forEach(function (p) {
      Object.keys(BASE[p]).forEach(function (id) { out.push({ id: id, p: p, fx: BASE[p][id] }); });   // inclusive ele mesmo, se já está nos km fixos do outro produto
      (tot && tot[p] || []).forEach(function (y) { if (!(y[1] > 0) || (y[0] === c.id && p === prod)) return;
        var z = { id: y[0], p: p, fx: y[0] === c.id ? fx : faixa(ctDe(y[0]), conv) }; if (!z.fx) o.sem.push({ id: z.id, p: p }); else (foi && foi(y[0], p) ? ido : out).push(z);
      });
    });
    var L = livre(fx, out); o.livre = L.km; o.por = L.por; o.vel = livre(fx, ido).por;
    if (L.km <= 0.05) { o.st = 'contado'; o.sug = 0; o.livre = 0; }
    else if (L.por.length) { o.st = 'parte'; o.sug = L.km; }
    else { o.st = 'livre'; o.sug = o.ext != null ? o.ext : L.km; }
    return o;
  }
  // os já confirmados que, juntos, medem um trecho duas vezes: { 'A|ct-x': [{ id, p }] }. Acontece quando a seguinte foi decidida antes da anterior, ou
  // quando o km do cadastro muda depois, ou quando o que saiu continua somando e o que entrou no lugar também. A folga é a diferença entre a extensão do contrato e a do km do site
  function dobro(tot, ctDe, conv) {
    var l = [], base = [], r = {}, poeR = function (x, y) { var k = x.p + '|' + x.id; (r[k] = r[k] || []).push({ id: y.id, p: y.p }); };
    PR.forEach(function (p) {
      Object.keys(BASE[p]).forEach(function (id) { base.push({ id: id, p: p, fx: BASE[p][id] }); });
      (tot && tot[p] || []).forEach(function (y) { var c = ctDe(y[0]), fx = y[1] > 0 ? faixa(c, conv) : null; if (fx) l.push({ id: y[0], p: p, fx: fx, km: y[1], folga: Math.max(0, r2(ext(c, fx) - (fx[1] - fx[0]))) + 0.05 }); });
    });
    l.forEach(function (x) { var L = livre(x.fx, base); x.max = L.km + x.folga; if (x.km > x.max && L.por.length) L.por.forEach(function (y) { poeR(x, y); }); });
    l.forEach(function (x, i) { l.slice(i + 1).forEach(function (y) {
      var L = livre(y.fx, base.concat([x])); if (!L.por.some(function (z) { return z.id === x.id && z.p === x.p; })) return;
      if (Math.min(x.km, x.max) + Math.min(y.km, y.max) > x.max + L.km + y.folga) { poeR(x, y); poeR(y, x); }
    }); });
    return r;
  }
  raiz.SupKm05 = { BASE: BASE, PR: PR, TETO: TETO, limpa: limpa, une: une, acha: acha, poe: poe, soma: soma, sig: sig, faixa: faixa, ext: ext, livre: livre, caso: caso, saiu: saiu, dobro: dobro };
  if (typeof module !== 'undefined' && module.exports) module.exports = raiz.SupKm05;
})(typeof window !== 'undefined' ? window : globalThis);
