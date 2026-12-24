/* v457 (23/12/2026): Produto 06 (sinalização, contrato 709) pelo site, primeira parte.
   Os blocos da tela, o miolo do Word e as duas conferências da pessoa (as marcas por trecho do SNV e o check list dos serviços).
   Sai do que o site já guarda: fichas do 393 e do 709, SIAC, a medição da Sinalisa por trecho e a chuva. A tabela das placas e as fotos do
   levantamento seguem como anexo, do jeito que a equipe faz hoje (o que fazer com elas ainda não foi decidido).
   As conferências ficam no mês do 709: sup_mes.dados.p06 = { marcas: { mp, x: { '1400': 'vdm' }, por, em }, check: { mp, l: { chave: { st, nc, obs } }, por, em } }.
   mp = as medições usadas (número.versão): se a medição mudar, a conferência deixa de valer e o bloco volta a pedir.
   Uso: window.SupP06(X), com as funções da supervisora.js. */
window.SupP06 = function (X) {
  'use strict';
  var CT = 'ct-709', TNR = 'Times New Roman', CZ = '#D9D9D9', CZ2 = '#F2F2F2', TOL = 0.0005;
  // os 19 trechos do SNV, com o km do contrato (o do relatório enviado); o km de hoje vem de window.SNV_BR230 pelo código
  var SNV = [['1400', 301.1, 383.4], ['1405', 383.4, 388.4], ['1410', 388.4, 406.7], ['1420', 406.7, 488.3], ['1440', 488.3, 555.1], ['1460', 555.1, 563.5], ['1470', 563.5, 563.9], ['1480', 563.9, 573.2], ['1482', 573.2, 573.8],
    ['1485', 573.8, 624.5], ['1495', 624.5, 626.6], ['1497', 626.6, 642.2], ['1500', 642.2, 697.6], ['1520', 697.6, 741.5], ['1525', 741.5, 743.6], ['1530', 743.6, 776.6], ['1540', 776.6, 848.6], ['1550', 848.6, 909.6], ['1580', 909.6, 999.6]];
  // Tabela 1 do relatório enviado
  var ROD = [['301,10', '563,50', '262,40', 'ENTR BR-422 (NOVO REPARTIMENTO) - INÍCIO TRAVESSIA RIO XINGÚ (BELO MONTE)', '230BPA1400 - 230BPA1460'], ['0,00', '15,22', '15,22', 'ENTR BR-158/230/PA-415(P/VITÓRIA DO XINGÚ) - ENTR BR-230 - FIM TRAVESSIA DE ALTAMIRA', '230UPA1005'],
    ['642,20', '999,60', '357,40', 'FIM TRAVESSIA URBANA DE ALTAMIRA - ENTR BR-163(A) (RURÓPOLIS)', '230BPA1500 - 230BPA1580'], ['563,90', '624,50', '60,60', 'FIM TRAVESSIA RIO XINGÚ - ENTR BR-158/PA-415(A)', '230BPA1480 - 230BPA1485']];
  // a extensão pavimentada medida (Boletim, a mesma do P05A): 451,92 km
  var EXT = [[['ct-310', 'ct-419'], 390.7, 570.8], [['ct-264', 'ct-665'], 571.2, 745.5], [['ct-558'], 308.4, 390.7], [['ct-731'], 0, 15.22]], EXT_TOT = 451.92;
  // as colunas das marcas: a letra guardada, o nome na tela
  var COL = [['a', 'Pintura mecânica'], ['n', 'Pintura manual'], ['v', 'Placas'], ['d', 'Defensas'], ['m', 'Manutenção']];
  var FAM = { a: 'Sinalização Horizontal', n: 'Sinalização Horizontal', h: 'Sinalização Horizontal', v: 'Sinalização Vertical', d: 'Dispositivos de Segurança', m: 'Manutenção' };
  // o check list do relatório enviado: [chave, pergunta]; as famílias na ordem
  var CK = [['Sinalização Horizontal', [['h1', 'As larguras das faixas correspondem ao projeto? Adotar critério de amostragem da norma ABNT NBR 14723'], ['h2', 'A retrorrefletância do BD é superior a mínima exigida?'], ['h3', 'A retrorrefletância do E é superior a mínima exigida?'], ['h4', 'A retrorrefletância do BE é superior a mínima exigida?'],
    ['h5', 'As cadências correspondem ao projeto?'], ['h6', 'As tachas correspondem ao projeto?'], ['h7', 'Os tachões correspondem ao projeto?'], ['h8', 'As marcas correspondem ao projeto?']]],
    ['Sinalização Vertical', [['v1', 'O posicionamento corresponde ao projeto?'], ['v2', 'A altura da placa está adequada?'], ['v3', 'O afastamento lateral está adequado?'], ['v4', 'As dimensões da placa correspondem ao projeto?'], ['v5', 'A diagramação da placa corresponde ao projeto?'], ['v6', 'A placa possui no verso os dados de implantação?'],
      ['v7', 'A retrorrefletância é superior a mínima exigida?'], ['v8', 'O substrato corresponde ao projeto?'], ['v9', 'A película corresponde ao projeto?'], ['v10', 'O tipo de suporte corresponde ao projeto?'], ['v11', 'A quantidade de suporte corresponde ao projeto?']]],
    ['Dispositivos de Segurança', [['d1', 'O posicionamento corresponde ao projeto?'], ['d2', 'Os terminais de entrada e saída estão de acordo com o projeto?'], ['d3', 'Os refletivos estão presentes e adequados?'], ['d4', 'As lâminas estão instaladas corretamente?'], ['d5', 'Os postes estão instalados corretamente?'], ['d6', 'Existem lâminas abalroadas?'], ['d7', 'Existem terminais abalroados?']]],
    ['Acompanhamento da Manutenção', [['m1', 'A capina foi realizada de forma adequada?'], ['m2', 'As defensas metálicas estão limpas?'], ['m3', 'A manutenção e a limpeza da sinalização horizontal está adequada?'], ['m4', 'A manutenção e a limpeza da sinalização vertical está adequada?'], ['m5', 'A manutenção das tachas e tachões está adequada?']]]];
  var RUIM_SIM = { d6: 1, d7: 1 };   // nestas duas, "sim" é que é o problema
  var esc = X.esc;
  var R = null, oc = {}, grav = false, perdeu = '', todos = false, outras = false;   // R: o que a pessoa mudou e ainda não guardou { iso, mp, marcas, check, em: a conferência que valia quando ela começou }

  function br(v, c) { return Number(v).toLocaleString('pt-BR', { minimumFractionDigits: c, maximumFractionDigits: c }); }
  function qtx(q) { var v = Math.round(q * 1000) / 1000; return br(v, Math.abs(v * 100 - Math.round(v * 100)) > 1e-6 ? 3 : 2); }
  function qun(q, u) { var t = un(u), v = Math.round(q * 1000) / 1000; return (t === 'und' && v === Math.round(v) ? br(v, 0) : qtx(q)) + ' ' + t; }   // na tela: "37 und"
  function dia(em) { var d = new Date(em), z = function (v) { return String(v).padStart(2, '0'); }; return isNaN(d) ? '' : z(d.getDate()) + '/' + z(d.getMonth() + 1) + '/' + d.getFullYear(); }   // o dia de quem conferiu, não o de Londres
  function un(u) { u = String(u || '').trim(); return { m2: 'm²', m3: 'm³', un: 'und' }[u.toLowerCase()] || u; }
  function limpa(t) { return X.descServ(t).replace(/^(?:RETRORREFLETIVA TIPO [IVX+ ]+|- AREIA E BRITA COMERCIAIS)\s+(?=FORNECIMENTO|PÓRTICO)/i, ''); }
  function mudei() { return !!R; }

  // ---------------------------------------------------------------- a medição do mês, por trecho do SNV
  function meds(iso) { var r = X.dados(CT); return r ? (r.mps || []).filter(function (x) { return X.mpRef(x) === iso.slice(0, 7); }).sort(function (a, b) { return a.n - b.n; }) : null; }
  function sig(ms) { return ms.map(function (x) { return x.n + '.' + (x.v || 1); }).join(','); }
  function snvHoje() { var l = (window.SNV_BR230 && window.SNV_BR230.segmentos) || [], o = {}; l.forEach(function (s) { o[s.codigo] = s; }); return SNV.map(function (s) { var h = o['230BPA' + s[0]]; return h ? [Number(h.kmIni), Number(h.kmFim)] : [s[1] + 0.2, s[2] + 0.2]; }); }
  // quanto de um intervalo (ou de um ponto) cai em cada trecho: { índice: parte }
  function partes(H, ki, kf) {
    var o = {}, t = 0; if (kf == null || Math.abs(kf - ki) < 1e-9) { H.forEach(function (h, i) { if (ki >= h[0] - 1e-9 && ki < h[1] - 1e-9) o[i] = 1; }); return o; }
    var a = Math.min(ki, kf), b = Math.max(ki, kf); H.forEach(function (h, i) { var c = Math.min(b, h[1]) - Math.max(a, h[0]); if (c > 0.005) { o[i] = c; t += c; } });
    Object.keys(o).forEach(function (i) { o[i] /= t; }); return o;
  }
  // as ocorrências (km a km) de um segmento que pega mais de um trecho; ficam na memória enquanto a medição for a mesma
  function ocorr(s, ini, fim) {
    var k = s + '|' + ini + '|' + fim, o = oc[k]; if (o) return o;
    o = oc[k] = { lendo: 1 };
    var prazo = setTimeout(function () { if (oc[k] === o) { oc[k] = { erro: 'demorou demais' }; X.redes(); } }, 30000);   // um pedido que nunca responde não fica "lendo" para sempre
    X.ocorr(CT, ini, fim).then(function (l) { clearTimeout(prazo); oc[k] = { l: Array.isArray(l) ? l : [] }; }, function (e) { clearTimeout(prazo); oc[k] = { erro: (e && e.message) || 'erro' }; }).then(function () { X.redes(); });
    return o;
  }
  function tenta() { Object.keys(oc).forEach(function (k) { if (oc[k].erro) delete oc[k]; }); }
  function letra(g, nome) {
    if (g === 'sinhpint') return /setas|zebrad/i.test(nome) ? 'n' : 'a';
    return { sinhtacha: 'h', sinvplaca: 'v', defensa: 'd', faixadom: 'm', cerca: 'm' }[g] || '';
  }
  // { lendo | erro | sem | ns, mp, lin: [{ i, cod, nome, l, un, q }], sobra: [{ nome, un, q }], tot: { cod: { q, nome, g, un } }, x: { '1400': 'vdm' } }
  function mes(iso) {
    var r = X.dados(CT); if (!r) return X.erro(CT) ? { erro: 'não deu para ler as medições do 709' } : { lendo: 1 };
    var ms = meds(iso); if (!ms.length) return { sem: 1 };
    var s = sig(ms), H = snvHoje(), G = {}, S = {}, o = { ns: ms.map(function (x) { return x.n; }), ms: ms, mp: s, lin: [], sobra: [], tot: {}, x: {} }, soma = {}, usado = {}, lendo = 0, erro = '';
    (r.mps || []).forEach(function (m) { var sv = (m.dados && m.dados.serv) || {}; Object.keys(sv).forEach(function (k) { var y = sv[k], c = String(y.cod || k.split('|')[0]); if (!S[c]) S[c] = y; }); });
    ((r.base && r.base.segmentos) || []).forEach(function (g) { G[g.id] = g; });
    ms.forEach(function (m) {
      var pts = (m.dados && m.dados.pontes) || {}, pm = (m.dados && m.dados.porMedicao) || {};
      Object.keys(pm).forEach(function (c) { var y = S[c] || {}, t = o.tot[c] = o.tot[c] || { q: 0, nome: y.nome || '', g: y.g || '', un: y.un || '' }; t.q += Number(pm[c][0]) || 0; });
      Object.keys(pts).forEach(function (pid) {
        var g = G[pid], l = (pts[pid].s || []).filter(function (t) { return Math.abs(Number(t[1]) || 0) > TOL; }); if (!g || !l.length) return;
        var ki = Number(g.kmIni), kf = Number(g.kmFim), pa = partes(H, ki, kf), is = Object.keys(pa), oq = null;
        if (is.length > 1) { oq = ocorr(s, ki, kf); if (oq.lendo) { lendo = 1; return; } if (oq.erro) { erro = oq.erro; return; } }
        l.forEach(function (t) {
          var ch = String(t[0] || ''), c = ch.split('|')[0], sv = (m.dados.serv || {})[ch] || S[c] || {}, q = Number(t[1]) || 0, pe = null;
          if (is.length === 1) { pe = {}; pe[is[0]] = 1; }
          else if (is.length) {   // pelo km de cada ocorrência desta medição e deste serviço
            var so = {}, st = 0; oq.l.forEach(function (z) { if (Number(z[0]) !== Number(m.n) || String(z[1]) !== c) return; var a = Number(z[2]), b = z[3] == null ? a : Number(z[3]), lo = Math.max(Math.min(a, b), ki), hi = Math.min(Math.max(a, b), kf), tam = Math.abs(b - a); if (hi < lo - 1e-6) return; var qz = Math.abs(Number(z[5]) || 0) * (tam > 1e-9 ? Math.max(0, hi - lo) / tam : 1), pz = partes(H, lo, tam > 1e-9 ? hi : null); Object.keys(pz).forEach(function (i) { so[i] = (so[i] || 0) + qz * pz[i]; st += qz * pz[i]; }); });
            if (st > 0) { pe = {}; Object.keys(so).forEach(function (i) { pe[i] = so[i] / st; }); } else { (o.semKm = o.semKm || {})[String(sv.nome || ch)] = 1; return; }   // sem a ocorrência não dá para dizer em qual trecho foi: fica na sobra, com aviso
          } else return;   // fora da BR-230 do contrato
          Object.keys(pe).forEach(function (i) {
            var k = i + '|' + c, le = letra(sv.g, sv.nome || ch), z = usado[k]; if (!z) { z = usado[k] = { i: Number(i), cod: c, nome: sv.nome || ch.split('|').pop(), l: le, un: sv.un || '', q: 0 }; o.lin.push(z); }
            z.q += q * pe[i]; soma[c] = (soma[c] || 0) + q * pe[i];
          });
        });
      });
    });
    if (erro) return { erro: 'não deu para ler o km dos serviços do 709 (' + erro + ')' };
    if (lendo) return { lendo: 1 };
    // o suporte de placa não tem km na medição da Sinalisa (a carga reparte pelas placas): não é trecho medido, vai para "sem o km"
    // e o que se conta por unidade (tacha, placa) não sai com fração quando o segmento pega dois trechos: arredonda sem mudar a soma do serviço
    var pc = {}; o.lin.forEach(function (z) { if (!/^suporte/i.test(z.nome) && /^(un|und|unid)$/i.test(z.un)) (pc[z.cod] = pc[z.cod] || []).push(z); });
    Object.keys(pc).forEach(function (c) {
      var l = pc[c], falta = Math.round(l.reduce(function (a, z) { return a + z.q; }, 0)), r = l.map(function (z) { var b = Math.floor(z.q + 1e-6); falta -= b; return { z: z, b: b, f: z.q - b }; }).sort(function (a, b) { return b.f - a.f; });
      r.forEach(function (x) { x.z.q = x.b + (falta > 0 ? 1 : 0); if (falta > 0) falta--; }); soma[c] = l.reduce(function (a, z) { return a + z.q; }, 0);
    });
    o.lin = o.lin.filter(function (z) { if (/^suporte/i.test(z.nome)) { soma[z.cod] = 0; return false; } return Math.abs(z.q) > TOL; }).sort(function (a, b) { return a.i - b.i || 'anhvdm'.indexOf(a.l || 'z') - 'anhvdm'.indexOf(b.l || 'z') || (a.nome < b.nome ? -1 : a.nome > b.nome ? 1 : 0); });
    o.lin.forEach(function (z) { if (z.q > TOL && 'anvdm'.indexOf(z.l) >= 0 && z.l) { var c = SNV[z.i][0]; if ((o.x[c] || '').indexOf(z.l) < 0) o.x[c] = (o.x[c] || '') + z.l; } });
    Object.keys(o.tot).forEach(function (c) { var d = o.tot[c].q - (soma[c] || 0); if (Math.abs(d) > 0.01) o.sobra.push({ cod: c, nome: o.tot[c].nome || nomeSiac(r, ms, c) || c, un: o.tot[c].un || unSiac(r, ms, c), q: d }); });
    return o;
  }
  function doSiac(r, c) { var sv = r.base && r.base.siac && r.base.siac.servicos; return sv && sv.itens ? sv.itens.filter(function (it) { return String(it[0]) === c; })[0] || sv.itens.filter(function (it) { return String(it[0]).split('-')[0] === c.split('-')[0]; })[0] || null : null; }
  function nomeSiac(r, ms, c) { var it = doSiac(r, c); return it ? limpa(it[2]) : ''; }
  function unSiac(r, ms, c) { var it = doSiac(r, c); return it ? it[3] || '' : ''; }

  // ---------------------------------------------------------------- as conferências guardadas
  function guardado(iso) { var p = X.parte(CT, iso, 'p06'); return p && typeof p === 'object' ? p : {}; }
  function marcas(iso, m) {   // as que valem agora: { x, ok, por, em, mudou }
    var g = guardado(iso).marcas, vale = g && g.mp === m.mp;
    if (R && R.iso === iso && R.mp === m.mp && R.marcas) return { x: R.marcas, ok: false, edita: 1 };
    return vale ? { x: g.x || {}, ok: true, por: g.por, em: g.em } : { x: m.x, ok: false, mudou: !!g };
  }
  function check(iso, m) {
    var g = guardado(iso).check, vale = g && g.mp === m.mp;
    if (R && R.iso === iso && R.mp === m.mp && R.check) return { l: R.check, ok: false, edita: 1 };
    return vale ? { l: g.l || {}, ok: true, por: g.por, em: g.em } : { l: {}, ok: false, mudou: !!g };
  }
  // a quantidade de cada pergunta, pela medição do mês: { chave: { q, un } }; a chave que está aqui precisa de resposta
  function qtds(m) {
    var o = {}, s = function (re, g, nao, uns) { var t = 0, u = ''; Object.keys(m.tot).forEach(function (c) { var y = m.tot[c]; if (y.g !== g || !re.test(y.nome) || (nao && nao.test(y.nome)) || (uns && y.un !== uns)) return; t += y.q; u = u || y.un; }); return t > TOL ? { q: t, un: u } : null; };
    var pe = function (ks, v) { if (v) ks.forEach(function (k) { o[k] = v; }); };
    var fx = s(/faixa/i, 'sinhpint'), dz = s(/setas|zebrad/i, 'sinhpint'), pl = s(/^placa/i, 'sinvplaca', null, 'un'), pm = s(/^placa/i, 'sinvplaca', null, 'm2'), su = s(/^suporte/i, 'sinvplaca'), df = s(/^defensa/i, 'defensa'), an = s(/^ancoragem/i, 'defensa');
    if (pl && pm) pl.mais = pm; pl = pl || pm || s(/^pórtico/i, 'sinvplaca');   // placas contadas e placas por área no mesmo mês: as duas quantidades
    pe(['h1', 'h2', 'h3', 'h4', 'h5'], fx); pe(['h8'], dz); pe(['h6'], s(/^tacha /i, 'sinhtacha')); pe(['h7'], s(/^tachão/i, 'sinhtacha'));
    pe(['v1', 'v2', 'v3', 'v4', 'v5', 'v6', 'v7', 'v8', 'v9'], pl); pe(['v10', 'v11'], su);
    pe(['d1', 'd3', 'd4', 'd5'], df); pe(['d2'], an); if (df) o.d6 = {}; if (an) o.d7 = {};
    pe(['m1'], s(/^roçada/i, 'faixadom') || s(/^capina/i, 'faixadom')); pe(['m2'], df); pe(['m3'], s(/^manutenção/i, 'sinhpint')); pe(['m4'], s(/^recomposição/i, 'sinvplaca'));
    return o;
  }
  function faltam(q, l) { return Object.keys(q).filter(function (k) { return !(l[k] && l[k].st); }); }

  // ---------------------------------------------------------------- as tabelas
  function T(w, L) { return X.montaMod(w, L, TNR); }
  function cab(ts, h) { return { h: h || 30, cels: ts.map(function (t, j) { return { c: j, t: t, b: 1, fill: CZ }; }) }; }
  function modRod() {
    var L = [{ h: 22, cels: [{ c: 0, cs: 7, t: 'DADOS DA RODOVIA BR-230 PARÁ', b: 1, fill: CZ }] }, cab(['UF', 'Via', 'KM Inicial', 'KM Final', 'Extensão', 'Subtrecho', 'PNV Inicial - Final'], 22)];
    ROD.forEach(function (x) { L.push({ cels: ['PA', 'BR-230', x[0], x[1], x[2], x[3], x[4]].map(function (t, j) { return { c: j, t: t, al: j === 5 ? 'l' : null }; }) }); });
    return T([34, 54, 60, 60, 60, 250, 120], L);
  }
  function modExt(iso) {
    var L = [cab(['Contratos de conservação', 'km inicial', 'km final', 'Extensão (km)'], 22)];
    EXT.forEach(function (x) { L.push({ cels: [{ c: 0, t: x[0].map(function (id) { var c = X.ctX(id); return c ? X.numCt(c) + ' - ' + String(c.executora || '').split(' (')[0].toUpperCase() : id.replace('ct-', ''); }).join('\n'), al: 'l' }, { c: 1, t: br(x[1], 2) }, { c: 2, t: br(x[2], 2) }, { c: 3, t: br(x[2] - x[1], 2) }] }); });
    L.push({ cels: [{ c: 0, cs: 3, t: 'TOTAL', b: 1, al: 'l', fill: CZ2 }, { c: 3, t: br(EXT_TOT, 2), b: 1, fill: CZ2 }] });
    return T([360, 90, 90, 100], L);
  }
  function rodape(cs, m) {
    var c = X.ctX(CT), u = m.ms[m.ms.length - 1], sx = (u.dados && u.dados.siac) || {}, p0 = (m.ms[0].dados && m.ms[0].dados.siac) || {};
    return { cels: [{ c: 0, cs: cs, al: 'l', t: 'CONTRATADA: ' + empresa(c) + '\nCONTRATO: ' + X.numCt(c) + '\nSERVIÇOS DE SINALIZAÇÃO RODOVIÁRIA (MANUTENÇÃO)\nINÍCIO DOS SERVIÇOS: ' + X.dBr(X.prazo(c, 'ini')) + '\nMEDIÇÃO: ' + m.ns.map(function (n) { return n + 'ª MP'; }).join(' e ') + (sx.fim ? '\nPERÍODO LÍQUIDO: ' + X.dBr(p0.inicio || sx.inicio) + ' a ' + X.dBr(sx.fim) : '') }] };
  }
  function empresa(c) { return String((c && c.executora) || '').split(' (')[0].toUpperCase(); }
  function modInsp(m, x) {
    var gr = { h: 34, cels: [{ c: 0, rs: 2, t: 'Rodovia', b: 1, fill: CZ }, { c: 1, rs: 2, t: 'Código SNV', b: 1, fill: CZ }, { c: 2, rs: 2, t: 'km inicial', b: 1, fill: CZ }, { c: 3, rs: 2, t: 'km final', b: 1, fill: CZ }, { c: 4, rs: 2, t: 'Extensão', b: 1, fill: CZ },
      { c: 5, cs: 2, t: 'Extensão Inspecionada (km)', b: 1, fill: CZ }, { c: 7, cs: 2, t: 'Sinalização Horizontal', b: 1, fill: CZ }, { c: 9, cs: 2, t: 'Sinalização Vertical', b: 1, fill: CZ }, { c: 11, t: 'Dispositivos de Segurança', b: 1, fill: CZ }, { c: 12, t: 'Manutenção', b: 1, fill: CZ }] };
    var L = [{ h: 22, cels: [{ c: 0, cs: 13, t: 'SERVIÇOS INSPECIONADOS', b: 1, fill: CZ }] }, gr,
      { h: 66, cels: ['km inicial', 'km final', 'Análise da Pintura Mecânica', 'Análise da Pintura Manual', 'Análise da Localização', 'Conformidade das Placas', 'Acompanhamento dos desempenhos dos dispositivos', 'Acompanhamento da Manutenção'].map(function (t, j) { return { c: 5 + j, t: t, b: 1, fill: CZ }; }) }];
    SNV.forEach(function (s, i) {
      var k = x[s[0]] || '', t = function (l) { return k.indexOf(l) >= 0 ? 'X' : ''; }, a = br(s[1], 1), b = br(s[2], 1), cs = ['230BPA' + s[0], a, b, br(s[2] - s[1], 1), a, b, t('a'), t('n'), t('v'), t('v'), t('d'), t('m')].map(function (y, j) { return { c: j + 1, t: y }; });
      if (!i) cs.unshift({ c: 0, rs: SNV.length, t: 'BR-230/PA' }); L.push({ cels: cs });
    });
    L.push({ cels: [{ c: 0, cs: 13, t: 'LEGENDA: Realizado = X', b: 1, al: 'l' }] }, rodape(13, m));
    return T([60, 84, 44, 44, 58, 44, 44, 66, 60, 78, 90, 104, 104], L);
  }
  function modCheck(m, q, l) {
    var L = [{ h: 22, cels: [{ c: 0, cs: 9, t: 'CHECKLIST DOS SERVIÇOS MEDIDOS', b: 1, fill: CZ }] },
      { h: 20, cels: [{ c: 0, rs: 2, t: 'FAMÍLIA', b: 1, fill: CZ }, { c: 1, rs: 2, t: 'SERVIÇOS', b: 1, fill: CZ }, { c: 2, cs: 2, t: 'ANALISADA', b: 1, fill: CZ }, { c: 4, cs: 2, t: 'STATUS', b: 1, fill: CZ }, { c: 6, cs: 2, t: 'NÃO CONFORME', b: 1, fill: CZ }, { c: 8, rs: 2, t: 'OBSERVAÇÕES', b: 1, fill: CZ }] },
      { h: 20, cels: ['Qtd.', 'Unidade', 'Sim', 'Não', 'Qtd.', '%'].map(function (t, j) { return { c: 2 + j, t: t, b: 1, fill: CZ }; }) }];
    CK.forEach(function (g) {
      g[1].forEach(function (p, i) {
        var y = l[p[0]] || {}, z = q[p[0]] || {}, nc = typeof y.nc === 'number' ? y.nc : null;
        var cs = [{ c: 1, t: p[1], al: 'l' }, { c: 2, t: z.q ? qtx(z.q) + (z.mais ? '\n' + qtx(z.mais.q) : '') : '' }, { c: 3, t: z.q ? un(z.un) + (z.mais ? '\n' + un(z.mais.un) : '') : '' }, { c: 4, t: y.st === 'sim' ? 'X' : '' }, { c: 5, t: y.st === 'nao' ? 'X' : '' }, { c: 6, t: nc == null ? '' : qtx(nc) + (z.mais ? ' ' + un(z.un) : '') }, { c: 7, t: nc != null && z.q ? br(nc / z.q * 100, 2) + '%' : '' }, { c: 8, t: y.obs || '', al: 'l' }];
        if (!i) cs.unshift({ c: 0, rs: g[1].length, t: g[0], b: 1 }); L.push({ cels: cs });
      });
    });
    L.push(rodape(9, m));
    return T([110, 330, 70, 60, 40, 40, 66, 60, 170], L);
  }
  function modServ(m) {
    var L = [{ h: 22, cels: [{ c: 0, cs: 9, t: 'CONTROLE DOS SERVIÇOS EXECUTADOS', b: 1, fill: CZ }] }, cab(['Família', 'Rodovia', 'Código SNV', 'km inicial', 'km final', 'Extensão', 'Descrição', 'Unidade', 'Quantidade'], 24)];
    m.lin.forEach(function (z) { var s = SNV[z.i]; L.push({ cels: [{ c: 0, t: FAM[z.l] || 'Outros', al: 'l' }, { c: 1, t: 'BR-230/PA' }, { c: 2, t: '230BPA' + s[0] }, { c: 3, t: br(s[1], 1) }, { c: 4, t: br(s[2], 1) }, { c: 5, t: br(s[2] - s[1], 1) }, { c: 6, t: z.nome, al: 'l' }, { c: 7, t: un(z.un) }, { c: 8, t: qtx(z.q), al: 'r' }] }); });
    if (m.sobra.length) {
      L.push({ cels: [{ c: 0, cs: 9, t: 'Serviços sem o km na memória da medição', b: 1, al: 'l', fill: CZ2 }] });
      m.sobra.forEach(function (z) { L.push({ cels: [{ c: 0, cs: 7, t: z.nome, al: 'l' }, { c: 7, t: un(z.un) }, { c: 8, t: qtx(z.q), al: 'r' }] }); });
    }
    L.push(rodape(9, m));
    return T([130, 66, 76, 56, 56, 60, 330, 56, 80], L);
  }
  // o resumo da medição: o quadro com os valores do SIAC e os serviços do mês
  function resumo(m, c, sv) {
    var kv = [['Contrato', X.numCt(c) + ' - ' + empresa(c)]], L = null, u = m.ms[m.ms.length - 1], falta = [];
    m.ms.forEach(function (x) {
      var s = (x.dados && x.dados.siac) || {}, d = (x.dados && x.dados.med) || {}, pi = s.pi != null ? s.pi : d.total, v = m.ms.length > 1 ? x.n + 'ª: ' : '';
      kv.push([v + 'Medição', x.n + 'ª' + (s.inicio ? ' · ' + X.dBr(s.inicio) + ' a ' + X.dBr(s.fim) : '')], [v + 'Processo SEI', s.processo || ''], [v + 'Processada no SIAC em', s.processado ? X.dBr(s.processado) : d.processado || ''], [v + 'Valor da medição (PI)', pi != null ? X.dinheiro(Number(pi)) : ''], [v + 'Reajustamento', s.reaj != null ? X.dinheiro(Number(s.reaj)) : ''], [v + 'Total (PI + R)', s.total != null ? X.dinheiro(Number(s.total)) : '']);
    });
    kv.forEach(function (x) { if (!String(x[1] || '').trim()) falta.push(x[0].toLowerCase()); });
    var o = { kv: X.relModKv(kv), falta: falta, serv: null, n: u.n };
    if (sv && sv.itens && sv.med && m.ns.every(function (n) { return sv.med[n]; })) {
      var rs = X.serv14(sv, u.n), ql = {}, vl = {}; m.ns.forEach(function (n) { (sv.med[n].l || []).forEach(function (y) { ql[y[0]] = (ql[y[0]] || 0) + (y[1] || 0); vl[y[0]] = (vl[y[0]] || 0) + (y[2] || 0); }); });
      var mv = rs.filter(function (r) { return Math.abs(ql[r.i] || 0) > TOL || Math.abs(vl[r.i] || 0) > 0.004; }), t = 0; L = [cab(['Serviço', 'Descrição', 'Unidade', 'Quantidade no mês', 'Valor no mês (PI)', 'Quantidade acumulada', '% acumulado'])];
      mv.forEach(function (r) { t += vl[r.i] || 0; L.push({ cels: [{ c: 0, t: String(r.it[0]) }, { c: 1, t: limpa(r.it[2]), al: 'l' }, { c: 2, t: un(r.it[3]) }, { c: 3, t: qtx(ql[r.i] || 0), al: 'r' }, { c: 4, t: X.dinheiro(vl[r.i] || 0).replace('R$ ', ''), al: 'r' }, { c: 5, t: qtx(r.qa), al: 'r' }, { c: 6, t: r.qc ? X.p14(r.qa / r.qc) : '', al: 'r' }] }); });
      L.push({ cels: [{ c: 0, cs: 4, t: 'TOTAL DA MEDIÇÃO', b: 1, al: 'l', fill: CZ2 }, { c: 4, t: X.dinheiro(t).replace('R$ ', ''), b: 1, al: 'r', fill: CZ2 }, { c: 5, cs: 2, t: '', fill: CZ2 }] });
      o.serv = T([80, 400, 60, 90, 100, 100, 80], L); o.nServ = mv.length; o.tot = Math.round(t * 100) / 100;
      o.pi = m.ms.reduce(function (a, x) { var s = (x.dados && x.dados.siac) || {}, d = (x.dados && x.dados.med) || {}; return a + (Number(s.pi != null ? s.pi : d.total) || 0); }, 0);
      o.fis = fisico(c, sv, rs, u.n, sv.med[u.n]);
    }
    return o;
  }
  // o controle físico do SIAC até a medição (contratado × acumulado), por serviço
  function fisico(c, sv, rs, n, md) {
    var L = [{ h: 22, cels: [{ c: 0, cs: 9, t: 'RELATÓRIO DE CONTROLE FÍSICO', b: 1, fill: '#BFBFBF' }] }, { cels: [{ c: 0, cs: 9, al: 'l', t: 'CONTRATO: ' + X.numCt(c) + ' - ' + empresa(c) + '\nPeríodo líquido: ' + (md.ini ? X.dBr(md.ini) + ' - ' + X.dBr(md.fim) : '') + '   ·   ' + n + 'ª medição' }] },
      cab(['Serviço', 'Descrição', 'Unidade', 'Quantidade Contratada', 'Valor Contratado', 'Quantidade Líquida', '% Líquido', 'Quantidade Acumulada', '% Acumulado'])];
    var g = -1, vc = 0, va = 0, din = function (v) { return X.dinheiro(v || 0).replace('R$ ', ''); }, pc = function (a, b) { return b ? br(a / b * 100, 2) : '0,00'; };
    rs.forEach(function (o) {
      vc += o.vc || 0; va += o.va || 0;
      if (o.it[1] !== g) { g = o.it[1]; L.push({ cels: [{ c: 0, cs: 9, t: String(sv.grupos[g] || ''), b: 1, fill: CZ2, al: 'l' }] }); }
      L.push({ cels: [{ c: 0, t: String(o.it[0] || '') }, { c: 1, t: limpa(o.it[2]), al: 'l' }, { c: 2, t: un(o.it[3]) }, { c: 3, t: br(o.qc || 0, 3), al: 'r' }, { c: 4, t: din(o.vc), al: 'r' }, { c: 5, t: br(o.ql || 0, 3), al: 'r' }, { c: 6, t: pc(o.ql, o.qc), al: 'r' }, { c: 7, t: br(o.qa || 0, 3), al: 'r' }, { c: 8, t: pc(o.qa, o.qc), al: 'r' }] });
    });
    L.push({ cels: [{ c: 0, cs: 4, t: 'TOTAL', b: 1, al: 'l' }, { c: 4, t: din(vc), b: 1, al: 'r' }, { c: 5, cs: 4, t: 'acumulado: ' + X.p14(vc ? va / vc : 0) + ' do valor', b: 1, al: 'r' }] });
    return { m: T([70, 330, 50, 90, 100, 90, 60, 90, 70], L), vc: vc, va: va, n: rs.length };
  }
  function nDias(c, tipo, fx, campo, fim) { var d = X.prazo(c, tipo), i = X.prazo(c, 'ini'), k = Number(fx[campo]); var v = !d ? '' : k && String(fx[fim] || '').slice(0, 10) === String(d).slice(0, 10) ? k : i ? X.dias(i, d) : ''; return v ? v + ' dias' : ''; }
  function dadosSup(c, fx) {
    // o registro é o da ART: só entra se o responsável for o profissional dela
    var prof = X.artLinha(c, 'PROFISSIONAL'), rt = X.val(c, 'artResp') || prof || X.val(c, 'resp'), crea = prof && String(rt).trim().toUpperCase() === prof.trim().toUpperCase() ? X.artLinha(c, 'CREA Nº') : '';
    return [['Edital nº', X.val(c, 'edital')], ['Extensão (km)', '698,50'], ['Modalidade da Licitação', 'RDC'], ['Data da Licitação', '23/02/2022'], ['Data Base', X.val(c, 'dataBase')], ['Data da Publicação do Resultado no DOU', X.dBr(fx.publicacao) || '12/08/2022'], ['Número do Contrato', X.numCt(c)], ['Nº do Processo Administrativo Base', X.val(c, 'processo')],
      ['Data de Assinatura do Contrato', X.dBr(fx.assinatura) || '10/08/2022'], ['Prazo de Vigência', nDias(c, 'vig', fx, 'prazo_vigencia', 'termino_vigencia')], ['Prazo de Execução', nDias(c, 'exec', fx, 'dias_execucao', 'termino_execucao')], ['Data da Ordem de Início', X.dBr(X.prazo(c, 'ini'))], ['Data de Término', X.dBr(X.prazo(c, 'exec'))], ['Fiscal do Contrato', X.val(c, 'fiscal')],
      ['Nome da Empresa', 'CONSÓRCIO MAGNA/ENECON'], ['CNPJ', '33.980.905/0001-24'], ['Endereço', 'Rua Dom Pedro II, nº 331, Porto Alegre/RS'], ['Telefone', '(11) 2104-0310 / 2104-0000'], ['Responsável', X.val(c, 'repNome')], ['Função', X.val(c, 'repFunc') || 'Representante Legal'], ['Responsável Técnico', String(rt || '').toUpperCase()], ['Nº de Registro Profissional', crea]];
  }
  function dadosEmp(c, fx) {
    var din = function (v) { return v == null || v === '' ? '' : X.dinheiro(Number(v)); };
    return [['Edital nº', X.val(c, 'edital')], ['Lote Nº', 'ÚNICO'], ['Extensão (km)', '698,50'], ['Data Base', X.val(c, 'dataBase')], ['Número do Contrato', X.numCt(c)], ['Nº do Processo Administrativo Base', X.val(c, 'processo')], ['Prazo de Vigência', nDias(c, 'vig', fx, 'prazo_vigencia', 'termino_vigencia')], ['Prazo de Execução', nDias(c, 'exec', fx, 'dias_execucao', 'termino_execucao')],
      ['Data da Ordem de Início', X.dBr(X.prazo(c, 'ini'))], ['Data de Término', X.dBr(X.prazo(c, 'exec'))], ['Valor do Contrato (PI)', din(fx.pi_vigente)], ['Total de Reajustamento', din(fx.total_reajuste)], ['Valor do Contrato (PI + R)', din(fx.total_pi_r)], ['Fiscal do Contrato', X.val(c, 'fiscal')], ['Nome da Empresa', empresa(c)], ['CNPJ', '42.147.421/0001-90'],
      ['Endereço', 'Rua Presidente Barão de Guajará, 266 - 03107-030 - Mooca - São Paulo/SP'], ['Telefone', '(5511) 2813-3900'], ['Responsável', X.val(c, 'repNome')], ['Função', X.val(c, 'repFunc') || 'Gerente Comercial'], ['Responsável Técnico', X.val(c, 'resp')], ['Nº de Registro Profissional', X.val(c, 'respReg')]];
  }
  function vazios(kv) { return kv.filter(function (x) { return !String(x[1] || '').trim(); }).map(function (x) { return x[0].toLowerCase(); }); }

  // ---------------------------------------------------------------- os blocos da tela (prancha P06 · 3)
  function blocos(iso) {
    var c = X.ctX(CT), s = X.ctX('ct-393'), M = X.mesNome(iso), M2 = X.mesNome(iso, true), out = [];
    if (!c || !s) return [{ c: c || s || { id: CT, numero: '709' }, k3: c ? '709' : '393', falta: true, cd: { blocos: {} }, bl: [{ k: 'cad', nome: 'Contrato no site', st: 'falta', det: 'o contrato ' + (c ? '393' : '709') + ' não está no cadastro do site' }] }];
    if (R && R.iso !== iso) R = null;
    if (R) { var mR = mes(iso); if (mR.ns && mR.mp !== R.mp) { R = null; perdeu = iso; X.mudou(false); } }   // a medição do 709 mudou no meio: o rascunho não vale mais, e a tela diz isso
    X.carrega(CT); X.carrega('ct-393');
    var r = X.dados(CT), r3 = X.dados('ct-393'), er = X.erro(CT), er3 = X.erro('ct-393'), m = mes(iso), t = m.ns ? m.ns.map(function (n) { return n + 'ª'; }).join(' e ') : '';
    var lei = function (e, o) { o = o || {}; o.lendo = !e; o.naoLeu = !!e; return o; }, L3 = !r3 && (X.passado() || !X.fichaSiac(s)), L7 = !r && !X.fichaSiac(c);
    // 1) a supervisora
    var b1 = [], d1 = { blocos: {} }, kv1 = dadosSup(s, X.fichaSiac(s) || {}), f1 = vazios(kv1);
    d1.sup = X.relModKv(kv1);
    b1.push(L3 ? lei(er3, { k: 'sup', nome: 'Capa, índice e dados da supervisora', st: er3 ? 'falta' : 'igual', det: er3 ? 'não deu para ler o SIAC do 393' : 'lendo o SIAC do 393…' })
      : { k: 'sup', nome: 'Capa, índice e dados da supervisora', st: f1.length ? 'mao' : 'auto', det: 'ficha do 393, com o prazo de hoje' + (f1.length ? ' · falta na ficha: ' + f1.join(', ') : ''), m: d1.sup });
    d1.ext = modExt(iso);
    b1.push({ k: 'ext', nome: 'Memória da extensão medida', st: 'auto', det: '451,92 km = 180,10 + 174,30 + 82,30 + 15,22', m: d1.ext });
    d1.rod = modRod(); b1.push({ k: 'rod', nome: 'Rodovias e mapa de localização', st: 'auto', det: 'desenhado pelo site', m: d1.rod });
    var bl = null;
    if (m.lendo || m.erro) b1.push(bl = lei(m.erro, { k: 'p6insp', nome: 'Serviços inspecionados', st: m.erro ? 'falta' : 'igual', det: m.erro || 'lendo a medição do 709…' }));
    else if (m.sem) b1.push({ k: 'p6insp', nome: 'Serviços inspecionados', st: 'falta', det: 'a medição de ' + M2 + ' do 709 ainda não está no site' });
    else {
      var mk = marcas(iso, m); d1.insp = modInsp(m, mk.x); d1.inspOk = mk.ok;
      b1.push({ k: 'p6insp', nome: 'Serviços inspecionados', st: mk.ok ? 'auto' : 'copia', rot: mk.ok ? 'conferido' : 'a conferir', det: 'da ' + t + ' MP do 709, por trecho' + (mk.ok ? ' · conferido por ' + (mk.por || '?') + (mk.em ? ' em ' + dia(mk.em) : '') : mk.mudou ? ' · a medição mudou depois da conferência' : ''), m: d1.insp, p06: 1 });
    }
    d1.m = m;
    out.push({ c: s, k3: '393', bl: b1, cd: d1 });
    // 2) a sinalização: o levantamento da equipe, como hoje
    out.push({ c: s, k3: 'sin', tit: 'SINALIZAÇÃO', sub: 'PLACAS, PINTURA E DEFENSAS', cd: { blocos: {} }, bl: [
      { k: 'p6cond', nome: 'Condições iniciais do trecho', st: 'anexo', det: 'a tabela das placas, em PDF: envie em Relatórios e anexos' },
      { k: 'p6fot', nome: 'Levantamento fotográfico', st: 'anexo', det: 'as folhas de fotos da equipe, em PDF: envie em Relatórios e anexos' }] });
    // 3) a executora
    var b3 = [], d3 = { blocos: {} }, fx = X.fichaSiac(c) || {}, kv3 = dadosEmp(c, fx), f3 = vazios(kv3);
    d3.emp = X.relModKv(kv3);
    b3.push(L7 ? lei(er, { k: 'ct', nome: 'Dados da empresa e do contrato', st: er ? 'falta' : 'igual', det: er ? 'não deu para ler o SIAC do 709' : 'lendo o SIAC do 709…' })
      : { k: 'ct', nome: 'Dados da empresa e do contrato', st: f3.length ? 'mao' : 'auto', det: 'ficha do SIAC' + (f3.length ? ' · falta na ficha: ' + f3.join(', ') : ''), m: d3.emp });
    b3.push({ k: 'anexo', nome: 'Diário de obra', st: 'anexo', det: 'PDF da construtora (aba Arquivos): entra no PDF final' });
    var p = r ? X.pvParam(c, r) : null, ls = r ? X.relLs(r, p, iso) : null, sv = r && r.base && r.base.siac && r.base.siac.servicos;
    if (!r || m.lendo || m.erro) ['p6res|Resumo da medição', 'p6curva|Curva S', 'p6ck|Check list dos serviços', 'p6fin|Controle físico-financeiro'].forEach(function (x) { x = x.split('|'); b3.push(lei(er || m.erro, { k: x[0], nome: x[1], st: er || m.erro ? 'falta' : 'igual', det: er || m.erro ? 'não deu para ler as medições do 709' : 'lendo as medições do 709…' })); });
    else {
      var nao = 'a medição de ' + M2 + ' do 709 ainda não está no site';
      if (m.sem) b3.push({ k: 'p6res', nome: 'Resumo da medição', st: 'falta', det: nao });
      else {
        var rs = d3.res = resumo(m, c, sv), bate = rs.serv ? Math.abs(rs.tot - rs.pi) <= 1 : true;
        d3.naoBate = bate ? '' : 'a soma dos serviços do SIAC (' + X.dinheiro(rs.tot) + ') não bate com o valor da medição (' + X.dinheiro(rs.pi) + ')';
        b3.push({ k: 'p6res', nome: 'Resumo da medição', st: !rs.serv || rs.falta.length ? 'mao' : bate ? 'auto' : 'copia', rot: rs.serv && !rs.falta.length && !bate ? 'a conferir' : null, det: t + ' MP, ' + X.dinheiro(rs.pi || m.ms.reduce(function (a, x) { return a + (Number(((x.dados || {}).med || {}).total) || 0); }, 0)) + (rs.falta.length ? ' · falta: ' + rs.falta.join(', ') : '') + (rs.serv ? ' · ' + rs.nServ + ' serviços' + (bate ? '' : ' · ' + d3.naoBate) : ' · os serviços desta medição ainda não foram lidos do SIAC: ficam para preencher no Word'), m: rs.serv || rs.kv });
      }
      var pF = Number(fx.pi_vigente) || 0, piDif = pF && p.pi && Math.abs(p.pi - pF) > 1 ? 'o previsto usa o PI de ' + X.dinheiro(p.pi) + ' e o SIAC informa ' + X.dinheiro(pF) + ': confira o PI do 709' : ''; d3.piDif = piDif; d3.piTx = piDif ? 'O previsto usa o PI de ' + X.dinheiro(p.pi) + '; o SIAC informa o PI de ' + X.dinheiro(pF) + '.' : '';
      if (ls.length) { d3.curva = X.pvCurva(c, p, ls); b3.push({ k: 'p6curva', nome: 'Curva S', st: piDif ? 'copia' : 'auto', rot: piDif ? 'a conferir' : null, det: piDif || 'previsto (PI ÷ prazo) e executado do SIAC, até a ' + ls[ls.length - 1].n + 'ª', svg: d3.curva }); }
      else b3.push({ k: 'p6curva', nome: 'Curva S', st: 'mao', det: 'nenhuma medição do SIAC até ' + M2 });
      if (m.sem) b3.push({ k: 'p6ck', nome: 'Check list dos serviços', st: 'falta', det: nao });
      else {
        var q = qtds(m), ck = check(iso, m), fq = faltam(q, ck.l); d3.ck = modCheck(m, q, ck.l); d3.ckOk = ck.ok;
        b3.push({ k: 'p6ck', nome: 'Check list dos serviços', st: ck.ok ? 'auto' : 'copia', rot: ck.ok ? 'conferido' : 'a conferir', det: ck.ok ? 'conferido por ' + (ck.por || '?') + (ck.em ? ' em ' + dia(ck.em) : '') : 'quantidades prontas; a pessoa confere' + (fq.length ? ' · ' + fq.length + (fq.length === 1 ? ' pergunta' : ' perguntas') + ' sem resposta' : '') + (ck.mudou ? ' · a medição mudou depois da conferência' : ''), m: d3.ck, p06: 1 });
      }
      if (!ls.length) b3.push({ k: 'p6fin', nome: 'Controle físico-financeiro', st: 'mao', det: 'nenhuma medição do SIAC até ' + M2 });
      else {
        d3.fin = X.pvModFin(c, ls); if (!m.sem) d3.serv = modServ(m);
        var fi = d3.res && d3.res.fis, pi = Number(fx.pi_vigente) || 0, cobre = !fi || !pi || Math.abs(fi.vc - pi) <= Math.max(1, pi * 0.005), sk = m.semKm ? Object.keys(m.semKm) : [];
        d3.cobre = cobre ? '' : 'a soma dos serviços do contrato lidos do SIAC (' + X.dinheiro(fi.vc) + ') não é o PI vigente da ficha (' + X.dinheiro(pi) + '): os serviços precisam ser lidos de novo no SIAC';
        d3.cobreTx = cobre ? '' : 'Os serviços do quadro a seguir somam ' + X.dinheiro(fi.vc) + ', como lidos do SIAC; o PI vigente do contrato, com os termos aditivos, é de ' + X.dinheiro(pi) + '.';
        d3.semKm = sk.length ? 'sem o km na medição, ' + (sk.length === 1 ? 'este serviço ficou' : 'estes serviços ficaram') + ' fora dos trechos: ' + sk.join('; ') : '';
        var av = [d3.cobre, d3.semKm].filter(Boolean);
        b3.push({ k: 'p6fin', nome: 'Controle físico-financeiro', st: m.sem ? 'mao' : av.length ? 'copia' : 'auto', rot: !m.sem && av.length ? 'a conferir' : null, det: 'acumulado até a ' + ls[ls.length - 1].n + 'ª' + (m.sem ? ' · ' + nao + ': os serviços por trecho ficam para o Word' : '') + (av.length ? ' · ' + av.join(' · ') : ''), m: d3.fin });
      }
    }
    X.chuva(c, iso, b3, d3); b3.forEach(function (b) { if (b.k === 'chuva') b.nome = 'Chuva de ' + M.split(' ')[0]; });
    b3.push({ k: 'termo', nome: 'Termo de encerramento', st: 'auto', det: 'número de páginas contado pelo Word' });
    var ev = X.evtDe(CT, iso); if (ev.length) b3.push({ k: 'evt', nome: 'Eventos do mês', st: 'copia', det: ev.map(function (x) { return x.tipo + ': ' + x.txt; }).join('; ') + ' (citar no texto)' });
    out.push({ c: c, k3: '709', bl: b3, cd: d3 });
    return out;
  }

  // ---------------------------------------------------------------- o miolo do Word, na ordem do relatório enviado
  function corpo(bs, rf) {
    var C = [], por = {}; bs.forEach(function (x) { por[x.k3] = x; });
    var s = por['393'], e = por['709']; if (!s || !e || s.falta || e.falta) return [{ t: 'h1', x: 'SUPERVISÃO' }, { t: 'mao', x: 'o contrato 393 ou o 709 não está no cadastro do site' }];
    var iso = rf.iso, c = e.c, num = X.numCt(c), a = s.cd, d = e.cd, m = a.m || {}, M2 = X.mesNome(iso), mp = m.ns ? m.ns.map(function (n) { return n + 'ª'; }).join(' e ') : '';
    var P = function (t, o) { var it = { t: 'p', x: t }; for (var q in o || {}) it[q] = o[q]; C.push(it); }, H = function (n, t) { C.push({ t: 'h' + n, x: t }); }, TB = function (leg, mod, k) { C.push({ t: 'leg', x: leg }, { t: 'tab', m: mod, cab: k || 0 }); };
    var MAO = function (t) { C.push({ t: 'mao', x: t }); }, CF = function (t) { C.push({ t: 'mao', x: 'conferir: ' + t, bl: 1 }); }, OBS = function () { P(X.relObsSiac([CT, 'ct-393'])); }, sem = 'sem a medição de ' + M2 + ' do contrato 709 no site';
    H(1, 'SUPERVISÃO');
    H(2, 'Dados Empresa Supervisora'); C.push({ t: 'tab', m: a.sup, larg: 8400 });
    H(2, 'Relação das Rodovias Supervisionadas'); TB('Dados das Rodovias', a.rod, 2);
    P('A extensão pavimentada medida neste produto é de 451,92 km, a mesma do Produto 05A, somada pelos trechos dos contratos de conservação (km do Boletim de Medição):');
    TB('Memória da extensão medida', a.ext, 1);
    H(2, 'Mapa de localização'); P('A figura a seguir apresenta a abrangência do contrato ' + num + ', cujo objeto é sinalização rodoviária.');
    C.push({ t: 'mapa', ct: '709' }, { t: 'leg', tipo: 'Figura', x: 'Mapa de Localização' });
    if (a.insp) C.push({ t: 'quebra' }); H(2, 'Serviços Inspecionados');
    if (a.insp) { if (!a.inspOk) CF('as marcas por trecho vieram da medição ' + mp + ' do 709 e ninguém confirmou ainda (Produto 06, Serviços inspecionados)'); TB('Serviços Inspecionados', a.insp, 3); } else MAO('serviços inspecionados por trecho (' + sem + ')');
    H(2, 'Condições Iniciais do Trecho BR-230'); C.push({ t: 'anexo', nome: 'Condições iniciais do trecho', ct: '393', det: 'a tabela das placas do levantamento da equipe' });
    H(2, 'Relatório Fotográfico BR-230 Sinalização Horizontal e Vertical'); C.push({ t: 'anexo', nome: 'Levantamento fotográfico da sinalização', ct: '393', det: 'as folhas de fotos da equipe' });
    H(1, 'EXECUTORA'); H(2, 'Lote ÚNICO');
    H(3, 'Dados da empresa (Sinalisa Segurança Viária LTDA)'); C.push({ t: 'tab', m: d.emp, larg: 8400 });
    H(3, 'Registro de Campo (RDO)'); C.push({ t: 'anexo', nome: 'Diário de obra', ct: '709' }); OBS();
    C.push({ t: 'paisagem', on: true });
    H(3, 'Resumo da Medição');
    if (d.res) { C.push({ t: 'tab', m: d.res.kv, larg: 9000 }); if (d.res.falta.length) MAO('no resumo da medição: ' + d.res.falta.join(', ')); if (d.naoBate) CF(d.naoBate); if (d.res.serv) TB('Serviços da ' + mp + ' medição – ' + num, d.res.serv, 1); else MAO('serviços da ' + mp + ' medição do 709 (os desta medição ainda não foram lidos do SIAC)'); } else MAO('resumo da medição (' + sem + ')');
    OBS();
    H(3, 'Curva "S"'); if (d.piDif && d.curva) P(d.piTx);
    if (d.curva) C.push({ t: 'leg', tipo: 'Figura', x: 'Curva "S" – ' + num }, { t: 'img', png: (function (g) { return function () { return X.relPng(g); }; })({ svg: d.curva }), nome: 'Curva S do ' + num }); else MAO('Curva S do ' + num);
    OBS();
    H(3, 'Checklist dos Serviços Verificados');
    if (d.ck) { if (!d.ckOk) CF('o check list saiu só com as quantidades da medição; falta responder e confirmar (Produto 06, Check list dos serviços)'); C.push({ t: 'tab', m: d.ck, cab: 3 }); } else MAO('check list dos serviços (' + sem + ')');
    OBS();
    H(3, 'Controle Físico-Financeiro - Executor');
    if (d.fin) TB('Controle financeiro – ' + num, d.fin, 4); else MAO('controle financeiro do ' + num);
    if (d.res && d.res.fis) { if (d.cobre) P(d.cobreTx); TB('Controle físico – ' + num + ' (SIAC, ' + d.res.n + 'ª medição)', d.res.fis.m, 3); } else if (d.fin) MAO('controle físico do ' + num + ' por serviço');
    OBS();
    H(3, 'Controle dos serviços executados');
    if (d.serv) { if (d.semKm) P(d.semKm.charAt(0).toUpperCase() + d.semKm.slice(1) + '.'); C.push({ t: 'tab', m: d.serv, cab: 2 }); } else MAO('serviços executados por trecho (' + sem + ')');
    OBS();
    H(3, 'Relatório Pluviométrico'); X.corpoChuva(C, P, c, d, iso); OBS();
    C.push({ t: 'paisagem', on: false });
    return C;
  }

  // ---------------------------------------------------------------- as duas conferências na tela
  function pode(iso) { return X.pode() && !X.entregue(iso); }
  function bt(a, t, x, cls, dis) { return '<button type="button" class="btn small' + (cls ? ' ' + cls : '') + '" data-s="p6-' + a + '"' + (x || '') + (dis || grav ? ' disabled' : '') + '>' + t + '</button>'; }
  function caixa(k, iso) { var m = mes(iso); return m.ns ? k === 'p6insp' ? cxMarcas(iso, m) : cxCheck(iso, m) : ''; }
  // outra pessoa conferiu enquanto esta respondia: mostra quem foi e só troca com um toque dito
  function outro(iso, m, qual) { var g = guardado(iso)[qual]; return R && R.iso === iso && R.mp === m.mp && R[qual] && g && String(g.em || '') !== String((R.em || {})[qual] || '') ? g : null; }
  function cxOutro(o, m) { return o ? '<p class="sup-nota sup-falta" role="alert">' + esc(o.por || 'Outra pessoa') + ' conferiu enquanto você respondia' + (o.em ? ' (' + esc(dia(o.em)) + ')' : '') + '. ' + (o.mp !== m.mp ? 'Foi por outra versão da medição do 709: leia a medição de novo antes de conferir.' : 'O que você marcou ainda não foi guardado.') + '</p>' : ''; }
  function btGuarda(qual, o, dis, m) { return o && o.mp !== m.mp ? bt('rele', 'Ler a medição de novo', '', 'primary') : o ? bt('volta', 'Ficar com a de ' + esc(o.por || 'outra pessoa'), ' data-v="' + qual + '"', 'primary') + bt('ok-' + qual, grav ? 'Gravando…' : 'Trocar pela minha', ' data-t="troca"', '', dis) : bt('ok-' + qual, grav ? 'Gravando…' : 'Está certo', '', 'primary', dis); }
  function cxPerdeu(iso) { return perdeu && perdeu === iso ? '<p class="sup-nota sup-falta" role="alert">A medição do 709 mudou enquanto você respondia: o que ainda não tinha sido guardado saiu. Confira de novo.</p>' : ''; }
  function txVolta(iso, m, qual) { var g = guardado(iso)[qual]; return g && g.mp === m.mp ? 'Voltar ao que estava conferido' : qual === 'marcas' ? 'Voltar às da medição' : 'Desfazer as respostas'; }
  function quem(o) { return '<p class="sup-nota sup-ok">✓ Conferido por ' + esc(o.por || '?') + (o.em ? ' em ' + esc(dia(o.em)) : '') + '. O relatório sai com estas respostas.</p>'; }
  function cxMarcas(iso, m) {
    var mk = marcas(iso, m), o9 = outro(iso, m, 'marcas'), ed = pode(iso) && !mk.ok, t = m.ns.map(function (n) { return n + 'ª'; }).join(' e '), tem = SNV.filter(function (s) { return todos || mk.x[s[0]] || m.x[s[0]]; }), n0 = SNV.length - tem.length;
    return '<div class="sup-p6">' + cxPerdeu(iso) + cxOutro(o9, m) + '<p class="sup-nota">O site marca sozinho onde a ' + esc(t) + ' medição da Sinalisa teve serviço.' + (ed ? ' Toque numa marca para tirar ou pôr.' : '') + '</p>' + (mk.mudou ? '<p class="sup-nota sup-falta">A medição mudou depois da última conferência: confira de novo.</p>' : '') +
      '<div class="sup-tab"><table class="sup-p6-m"><thead><tr><th scope="col">SNV</th><th scope="col">km</th>' + COL.map(function (c) { return '<th scope="col">' + c[1] + '</th>'; }).join('') + '</tr></thead><tbody>' + tem.map(function (s) {
        var v = mk.x[s[0]] || '', o = m.x[s[0]] || '';
        return '<tr><th scope="row">230BPA' + s[0] + '</th><td>' + br(s[1], 1) + ' a ' + br(s[2], 1) + '</td>' + COL.map(function (c) {
          var on = v.indexOf(c[0]) >= 0, dif = on !== (o.indexOf(c[0]) >= 0), r = c[1] + ' no 230BPA' + s[0];
          return '<td data-l="' + (c[0] === 'm' ? 'Manut.' : c[1]) + '">' + (ed ? '<button type="button" class="sup-p6-x' + (on ? ' on' : '') + (dif ? ' dif' : '') + '" data-s="p6-marca" data-v="' + s[0] + c[0] + '" aria-pressed="' + on + '" aria-label="' + r + '"' + (grav ? ' disabled' : '') + '>' + (on ? '×' : '') + '</button>' : '<span role="img" aria-label="' + r + ': ' + (on ? 'marcado' : 'sem marca') + (dif ? ', mudado pela pessoa' : '') + '"' + (dif ? ' class="dif" title="mudado pela pessoa: diferente da medição"' : '') + '>' + (on ? '×' : dif ? '–' : '') + '</span>') + '</td>';
        }).join('') + '</tr>';
      }).join('') + '</tbody></table></div><p class="sup-nota">' + (n0 ? (n0 === 1 ? 'O outro trecho fica' : 'Os outros ' + n0 + ' trechos ficam') + ' sem marca no mês. ' : '') + 'No relatório, a tabela sai completa, com os 19. <button type="button" class="sup-lnk" data-s="p6-todos" aria-expanded="' + todos + '">' + (todos ? 'Mostrar só os que têm serviço' : 'Ver os 19') + '</button></p>' +
      (mk.ok ? quem(mk) + (pode(iso) ? '<div class="sup-ms-lb">' + bt('mudar', 'Mudar', ' data-v="marcas"') + '</div>' : '') : pode(iso) ? '<div class="sup-ms-lb">' + btGuarda('marcas', o9, false, m) + (mk.edita && !o9 ? bt('volta', txVolta(iso, m, 'marcas'), ' data-v="marcas"') : '') + '</div>' : '') + '</div>';
  }
  function cxCheck(iso, m) {
    var ck = check(iso, m), o9 = outro(iso, m, 'check'), q = qtds(m), ed = pode(iso) && !ck.ok, fq = faltam(q, ck.l), nO = 0, h = '';
    var lin = function (p) {
      var y = ck.l[p[0]] || {}, z = q[p[0]], ruim = y.st && (y.st === 'sim') === !!RUIM_SIM[p[0]], bs = function (v, t) { return '<button type="button" data-s="p6-st" data-k="' + p[0] + '" data-v="' + v + '" aria-pressed="' + (y.st === v) + '"' + (grav ? ' disabled' : '') + '>' + t + '</button>'; };
      return '<tr' + (z && !y.st ? ' class="fal"' : '') + '><td><b>' + esc(p[1]) + '</b></td><td class="n">' + (z && z.q ? esc(qun(z.q, z.un) + (z.mais ? ' + ' + qun(z.mais.q, z.mais.un) : '')) : '—') + '</td><td>' + (ed ? '<span class="sup-seg" role="group" aria-label="' + esc(p[1]) + '">' + bs('sim', 'Sim') + bs('nao', 'Não') + '</span>' : y.st ? (y.st === 'sim' ? 'Sim' : 'Não') : '—') +
        '</td><td class="ob">' + (ed ? (ruim ? '<label>Não conforme' + (z && z.un ? ' (' + esc(un(z.un)) + ')' : '') + ' <input type="text" inputmode="decimal" data-p6="nc" data-k="' + p[0] + '" value="' + esc(y.nct != null ? y.nct : y.nc != null ? qtx(y.nc) : '') + '"></label>' : '') + '<input type="text" data-p6="obs" data-k="' + p[0] + '" value="' + esc(y.obs || '') + '" placeholder="observação" aria-label="Observação: ' + esc(p[1]) + '" maxlength="200">' : esc((y.nc != null ? 'não conforme: ' + qtx(y.nc) + (y.obs ? ' · ' : '') : '') + (y.obs || ''))) + '</td></tr>';
    };
    CK.forEach(function (g) {
      var l = g[1].filter(function (p) { var ap = q[p[0]] || (ck.l[p[0]] && ck.l[p[0]].st); if (!ap) nO++; return ap || outras; });
      if (l.length) h += '<tr class="g"><th colspan="4" scope="colgroup">' + esc(g[0]) + '</th></tr>' + l.map(lin).join('');
    });
    return '<div class="sup-p6">' + cxPerdeu(iso) + cxOutro(o9, m) + '<p class="sup-nota">As quantidades vêm da ' + esc(m.ns.map(function (n) { return n + 'ª'; }).join(' e ')) + ' medição.' + (ed ? ' Responda pelo que a equipe viu no trecho.' : '') + '</p>' + (ck.mudou ? '<p class="sup-nota sup-falta">A medição mudou depois da última conferência: confira de novo.</p>' : '') +
      '<div class="sup-tab"><table class="sup-p6-c"><thead><tr><th scope="col">Pergunta</th><th scope="col" class="n">Quantidade</th><th scope="col">Resposta</th><th scope="col">Observação</th></tr></thead><tbody>' + (h || '<tr><td colspan="4">A medição do mês não tem serviço que peça resposta.</td></tr>') + '</tbody></table></div>' +
      (nO || outras ? '<p class="sup-nota">' + (outras ? '' : (nO === 1 ? '1 pergunta é' : nO + ' perguntas são') + ' de serviço que não houve no mês: ' + (nO === 1 ? 'sai' : 'saem') + ' em branco no relatório. ') + '<button type="button" class="sup-lnk" data-s="p6-outras" aria-expanded="' + outras + '">' + (outras ? 'Mostrar só as do mês' : 'Ver todas') + '</button></p>' : '') +
      (ck.ok ? quem(ck) + (pode(iso) ? '<div class="sup-ms-lb">' + bt('mudar', 'Mudar', ' data-v="check"') + '</div>' : '') : pode(iso) ? '<div class="sup-ms-lb">' + btGuarda('check', o9, fq.length, m) + (fq.some(function (k) { return !RUIM_SIM[k]; }) ? bt('sim', 'Sim nas que faltam') : '') + (ck.edita && !o9 ? bt('volta', txVolta(iso, m, 'check'), ' data-v="check"') : '') +
        (fq.length ? '<span class="sup-nota">' + (fq.length === 1 ? 'Falta 1 resposta' : 'Faltam ' + fq.length + ' respostas') + '</span>' : '') + '</div>' : '') + '</div>';
  }
  function copia(o) { return JSON.parse(JSON.stringify(o || {})); }
  function rasc(iso, m, qual) {   // abre o rascunho do que vai mudar, a partir do que vale agora
    if (!R || R.iso !== iso || R.mp !== m.mp) R = { iso: iso, mp: m.mp, em: {} };
    perdeu = ''; if (!R[qual]) R.em[qual] = (guardado(iso)[qual] || {}).em || '';
    if (!R[qual]) R[qual] = copia(qual === 'marcas' ? marcas(iso, m).x : check(iso, m).l);
    return R[qual];
  }
  function larga(qual) { if (!R) return; if (qual) delete R[qual]; if (!qual || (!R.marcas && !R.check)) R = null; }
  function acao(a, b) {
    var iso = X.iso(), m = iso ? mes(iso) : {}, v = b.getAttribute('data-v') || '', k = b.getAttribute('data-k') || '';
    if (a === 'p6-todos') { todos = !todos; return X.desenha(); }
    if (a === 'p6-outras') { outras = !outras; return X.desenha(); }
    if (!m.ns || grav || !pode(iso)) return;
    if (a === 'p6-marca') { var x = rasc(iso, m, 'marcas'), c = v.slice(0, 4), l = v.slice(4), t = x[c] || ''; t = t.indexOf(l) >= 0 ? t.replace(l, '') : t + l; if (t) x[c] = t; else delete x[c]; }
    else if (a === 'p6-st') { var y = rasc(iso, m, 'check'), z = y[k] = y[k] || {}; if (z.st === v) delete z.st; else z.st = v; if (!z.st || (z.st === 'sim') !== !!RUIM_SIM[k]) { delete z.nc; delete z.nct; } if (!z.st && !z.obs) delete y[k]; }
    else if (a === 'p6-sim') { var w = rasc(iso, m, 'check'); faltam(qtds(m), w).forEach(function (j) { if (!RUIM_SIM[j]) (w[j] = w[j] || {}).st = 'sim'; }); }
    else if (a === 'p6-mudar') rasc(iso, m, v);
    else if (a === 'p6-volta') larga(v);
    else if (a === 'p6-rele') { larga(); X.rele(CT); }
    else if (a === 'p6-ok-marcas' || a === 'p6-ok-check') { var ql = a.slice(6), oq = outro(iso, m, ql); if (oq && (oq.mp !== m.mp || b.getAttribute('data-t') !== 'troca')) return X.desenha(); return guarda(iso, m, ql); }
    X.mudou(mudei()); X.desenha(); X.foco('.sup-p6 [data-s^="p6-ok-"]:not([disabled]), .sup-p6 [data-s="p6-mudar"], .sup-p6 .sup-seg button, .sup-p6 button');
  }
  function campo(t) {
    var iso = X.iso(), m = iso ? mes(iso) : {}, k = t.getAttribute('data-k'); if (!m.ns || !pode(iso)) return;
    var y = rasc(iso, m, 'check'), z = y[k] = y[k] || {};
    if (t.getAttribute('data-p6') === 'obs') { z.obs = t.value.slice(0, 200); if (!z.obs.trim()) delete z.obs; }
    else { z.nct = t.value; var v = X.kmN(t.value); if (v == null) delete z.nc; else z.nc = v; if (!t.value.trim()) delete z.nct; }
    if (!z.st && !z.obs) delete y[k];
    X.mudou(mudei());
  }
  function guarda(iso, m, qual) {
    var q = qtds(m), v, er = '';
    if (qual === 'marcas') v = copia(marcas(iso, m).x);
    else {
      v = copia(check(iso, m).l); if (faltam(q, v).length) return;
      CK.forEach(function (g) { g[1].forEach(function (p) { var y = v[p[0]]; if (!y) return; if (y.nct != null && (typeof y.nc !== 'number' || !isFinite(y.nc) || y.nc < 0)) er = er || 'escreva só o número em "Não conforme": ' + p[1]; else if (y.nc != null && q[p[0]] && q[p[0]].q && y.nc > q[p[0]].q + TOL) er = er || 'o não conforme passa da quantidade medida: ' + p[1]; else if (y.st && (y.st === 'sim') === !!RUIM_SIM[p[0]] && y.nc == null && !String(y.obs || '').trim()) er = er || 'diga quanto não está conforme ou escreva uma observação: ' + p[1]; delete y.nct; if (y.obs) y.obs = y.obs.trim(); }); });
      if (er) { X.toast(er, 7000); return; }
    }
    grav = true; X.desenha();
    X.grava(CT, iso, function (d) { d.p06 = d.p06 && typeof d.p06 === 'object' ? d.p06 : {}; var o = { mp: m.mp, por: X.nome(), em: new Date().toISOString() }; o[qual === 'marcas' ? 'x' : 'l'] = v; d.p06[qual] = o; })
      .then(function () { larga(qual); X.toast(qual === 'marcas' ? 'Serviços inspecionados conferidos.' : 'Check list conferido.', 4000); }, function (e) { X.toast('Não deu para gravar: ' + X.erroTxt(e) + '.', 6000); })
      .then(function () { grav = false; X.mudou(mudei()); X.desenha(); X.foco('.sup-p6 [data-s="p6-mudar"], .sup-p6 [data-s="p6-ok-' + qual + '"]'); });
  }
  return { blocos: blocos, corpo: corpo, caixa: caixa, acao: acao, campo: campo, mudei: mudei, larga: function () { R = null; perdeu = ''; todos = outras = false; }, tenta: tenta, _t: { mes: mes, qtds: qtds, partes: partes, limpa: limpa, SNV: SNV, EXT: EXT, CK: CK } };
};
