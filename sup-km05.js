/* v465: os km do P05A e do P05B quando um contrato novo entra no produto (v466: e do P08A e do P08B).
   O Boletim mede km fixos (451,92 no P05A e 256 no P05B, a tabela de trechos do contrato 393). Contrato novo não soma sozinho: o site diz quanto do
   trecho ainda não é contado e a pessoa confirma. O decidido fica na medição, em dados.km5 = { A: [['ct-x', 12.3]], B: [] } (0 = não soma), e vale
   para as seguintes: dados.km5t é o total da cadeia (o da anterior com o desta por cima). ['ct-x', 0, 's'] = tirado porque o contrato saiu do
   produto: se ele voltar, pergunta de novo. Regras puras, sem tela nem banco.
   v466: C = P08A e D = P08B, na mesma lista. O Termo de Referência manda contar no P08A os dois sentidos percorridos (não as faixas), e no P08B um só:
   o guardado é o que se mede (no P08A, 2 x a extensão). Os produtos se comparam aos pares (A com B, C com D): o mesmo trecho entra no P05A e no P08A. */
(function (raiz) {
  'use strict';
  var CTID = /^ct-[A-Za-z0-9\-]{1,40}$/, PR = ['A', 'B', 'C', 'D'], TETO = 2000;
  var NM = { A: '05A', B: '05B', C: '08A', D: '08B' }, GR = { A: 5, B: 5, C: 8, D: 8 }, X = { A: 1, B: 1, C: 2, D: 1 };   // o produto, o par com que se compara e quantas vezes a extensão conta
  // os contratos que já estão nos km fixos e o trecho de cada um no km do site (l: o eixo próprio da travessia de Altamira, 230UPA1005)
  var BASE = {
    A: { 'ct-558': [301.3, 383.6], 'ct-310': [383.6, 488.5], 'ct-419': [488.5, 563.7], 'ct-264': [564.1, 642.4], 'ct-665': [642.4, 743.8], 'ct-731': [0, 15.22, 'l'] },
    B: { 'ct-437': [743.8, 865.8], 'ct-438': [865.8, 999.8] }
  };
  BASE.C = {}; Object.keys(BASE.A).forEach(function (id) { if (id !== 'ct-731') BASE.C[id] = BASE.A[id]; }); BASE.D = BASE.B;   // a travessia do 731 nunca entrou no P08A: não é levantada
  function vz() { return { A: [], B: [], C: [], D: [] }; }
  function par(p) { return PR.filter(function (q) { return GR[q] === GR[p]; }); }
  function r2(v) { return Math.round((v + Number.EPSILON) * 100) / 100; }
  function num(v) { return typeof v === 'number' && isFinite(v); }
  function limpa(x) {   // só o que tem o formato; nada decidido = null
    if (!x || typeof x !== 'object') return null;
    var o = vz(), n = 0;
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
    var a = limpa(ant) || vz(), b = limpa(eu) || vz(), o = {}; PR.forEach(function (p) { o[p] = a[p].concat(b[p]); });
    return limpa(o);
  }
  function acha(x, p, cid) { var l = x && x[p] || []; for (var i = 0; i < l.length; i++) if (l[i][0] === cid) return l[i][1]; return null; }
  function saiu(x, p, cid) { return (x && x[p] || []).some(function (y) { return y[0] === cid && y[2] === 's'; }); }
  function poe(x, p, cid, km, m) {   // km null = tira a decisão desta medição; m = 's' quando os km saem porque o contrato saiu do produto
    var o = limpa(x) || vz(); o[p] = o[p].filter(function (y) { return y[0] !== cid; }); if (km != null) o[p].push(m ? [cid, km, m] : [cid, km]); return limpa(o);
  }
  function soma(x, p) { return r2((x && x[p] || []).reduce(function (a, y) { return a + y[1]; }, 0)); }
  function sig(x) { var o = limpa(x); return o ? PR.filter(function (p) { return o[p].length; }).map(function (p) { return p + o[p].map(function (y) { return y[0] + '=' + y[1] + (y[2] || ''); }).sort().join(','); }).join('|') : ''; }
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
  // sug = o que se mede (no P08A, 2 x); livre, ext e por = km de estrada
  // o que dizer do contrato: { ext, fx, livre, por, sug, sem, vel, st: 'livre' | 'parte' | 'contado' | 'semkm' }. foi(id, p) = o contrato já não está
  // no produto: não desconta, mas vai em vel se ainda soma km deste trecho. sem = os que somam km e não têm trecho para comparar
  function caso(c, prod, tot, ctDe, conv, foi) {
    var fx = faixa(c, conv), o = { ext: ext(c, fx), fx: fx, livre: null, por: [], sug: null, sem: [], vel: [], st: 'semkm' }; if (!fx) return o;
    var out = [], ido = []; par(prod).forEach(function (p) {
      Object.keys(BASE[p]).forEach(function (id) { out.push({ id: id, p: p, fx: BASE[p][id] }); });   // inclusive ele mesmo, se já está nos km fixos do outro produto
      (tot && tot[p] || []).forEach(function (y) { if (!(y[1] > 0) || (y[0] === c.id && p === prod)) return;
        var z = { id: y[0], p: p, fx: y[0] === c.id ? fx : faixa(ctDe(y[0]), conv) }; if (!z.fx) o.sem.push({ id: z.id, p: p }); else (foi && foi(y[0], p) ? ido : out).push(z);
      });
    });
    var L = livre(fx, out); o.livre = L.km; o.por = L.por; o.vel = livre(fx, ido).por;
    if (L.km <= 0.05) { o.st = 'contado'; o.sug = 0; o.livre = 0; }
    else if (L.por.length) { o.st = 'parte'; o.sug = L.km; }
    else { o.st = 'livre'; o.sug = o.ext != null ? o.ext : L.km; }
    o.sug = r2(o.sug * X[prod]);
    return o;
  }
  // os já confirmados que, juntos, medem um trecho duas vezes: { 'A|ct-x': [{ id, p }] }. Acontece quando a seguinte foi decidida antes da anterior, ou
  // quando o km do cadastro muda depois, ou quando o que saiu continua somando e o que entrou no lugar também. A folga é a diferença entre a extensão do contrato e a do km do site
  function dobro(tot, ctDe, conv) {
    var l = [], base = [], r = {}, poeR = function (x, y) { var k = x.p + '|' + x.id; (r[k] = r[k] || []).push({ id: y.id, p: y.p }); };
    PR.forEach(function (p) {
      Object.keys(BASE[p]).forEach(function (id) { base.push({ id: id, p: p, fx: BASE[p][id] }); });
      (tot && tot[p] || []).forEach(function (y) { var c = ctDe(y[0]), fx = y[1] > 0 ? faixa(c, conv) : null; if (fx) l.push({ id: y[0], p: p, fx: fx, km: y[1] / X[p], folga: Math.max(0, r2(ext(c, fx) - (fx[1] - fx[0]))) + 0.05 }); });
    });
    var bs = function (x) { return base.filter(function (y) { return GR[y.p] === GR[x.p]; }); };
    l.forEach(function (x) { var L = livre(x.fx, bs(x)); x.max = L.km + x.folga; if (x.km > x.max && L.por.length) L.por.forEach(function (y) { poeR(x, y); }); });
    l.forEach(function (x, i) { l.slice(i + 1).forEach(function (y) {
      if (GR[x.p] !== GR[y.p]) return; var L = livre(y.fx, bs(x).concat([x])); if (!L.por.some(function (z) { return z.id === x.id && z.p === x.p; })) return;
      if (Math.min(x.km, x.max) + Math.min(y.km, y.max) > x.max + L.km + y.folga) { poeR(x, y); poeR(y, x); }
    }); });
    return r;
  }
  // ---- v466: reparte o levantado entre os contratos confirmados que dividem trecho. gs = [{ km, de: [ids que passam ali] }]; cs = [{ id, km (o teto), pri }]
  // devolve { id: km }: o total é o maior possível; quando falta, falta para quem tem a prioridade menor (quem soma só uma parte do trecho dele)
  function reparte(gs, cs) {
    var E = 1e-9, liv = gs.map(function (g) { return g.km; }), f = {}, o = {}, n = 0;
    cs = cs.slice().sort(function (a, b) { return b.pri - a.pri || (a.id < b.id ? -1 : 1); });
    cs.forEach(function (c) { f[c.id] = gs.map(function () { return 0; }); o[c.id] = 0; });
    cs.forEach(function (c) {
      while (c.km - o[c.id] > E && n++ < 5000) {
        var fila = [{ id: c.id, cam: [] }], vG = {}, vC = {}, fim = null; vC[c.id] = 1;
        while (fila.length && !fim) {
          var a = fila.shift();
          gs.forEach(function (g, i) {
            if (fim || vG[i] || g.de.indexOf(a.id) < 0) return; vG[i] = 1; var cam = a.cam.concat([[a.id, i]]);
            if (liv[i] > E) { fim = cam; return; }
            g.de.forEach(function (id) { if (f[id] && !vC[id] && f[id][i] > E) { vC[id] = 1; fila.push({ id: id, cam: cam }); } });   // cheio: quem está ali pode ir para outro pedaço dele
          });
        }
        if (!fim) break;
        var q = Math.min(c.km - o[c.id], liv[fim[fim.length - 1][1]]); for (var j = 1; j < fim.length; j++) q = Math.min(q, f[fim[j][0]][fim[j - 1][1]]);
        fim.forEach(function (x, k) { f[x[0]][x[1]] += q; if (k) f[x[0]][fim[k - 1][1]] -= q; }); liv[fim[fim.length - 1][1]] -= q; o[c.id] += q;
      }
    });
    Object.keys(o).forEach(function (id) { o[id] = r2(o[id]); }); return o;
  }
  // ---- v466: até que medição o saldo do item dá. sd = saldo depois desta; k = quanto se mede por mês; n = esta medição; nf = a última do contrato (0 = não se sabe)
  // { ate: última medição com saldo para o mês inteiro, resto: o que ainda sobra depois dela, falta: o que falta até nf, sobra: o que sobra em nf, mes: a sobra por mês }
  function dura(sd, k, n, nf) {
    if (!num(sd) || !num(k) || !(k > 0) || !(n > 0)) return null;
    sd = Math.max(0, sd); var m = Math.floor(sd / k + 1e-9), rs = Math.max(0, sd - m * k), o = { ate: n + m, resto: rs < 1e-6 * k ? 0 : rs, falta: 0, sobra: 0, mes: 0 };
    if (nf > n) { var d = sd - (nf - n) * k; if (d < -1e-6 * k) o.falta = -d; else { o.sobra = Math.max(0, d); o.mes = o.sobra / (nf - n); } } else if (nf) o.sobra = sd;
    return o;
  }
  // a última medição do contrato: a do mês em que a execução termina. ref = 'AAAA-MM' da medição n, fim = 'AAAA-MM-DD'
  function ultima(n, ref, fim) {
    var a = /^(\d{4})-(\d\d)/.exec(String(ref || '')), b = /^(\d{4})-(\d\d)/.exec(String(fim || '')); if (!a || !b || !(n > 0)) return 0;
    var d = (b[1] - a[1]) * 12 + (b[2] - a[2]); return d >= 0 ? n + d : 0;
  }
  raiz.SupKm05 = { NM: NM, X: X, par: par, reparte: reparte, dura: dura, ultima: ultima, BASE: BASE, PR: PR, TETO: TETO, limpa: limpa, une: une, acha: acha, poe: poe, soma: soma, sig: sig, faixa: faixa, ext: ext, livre: livre, caso: caso, saiu: saiu, dobro: dobro };
  if (typeof module !== 'undefined' && module.exports) module.exports = raiz.SupKm05;
})(typeof window !== 'undefined' ? window : globalThis);
