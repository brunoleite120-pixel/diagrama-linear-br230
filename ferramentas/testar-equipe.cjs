// conferências do leitor da planilha da equipe (sup-equipe.js), com um Boletim pequeno de mentira. node ferramentas/testar-equipe.cjs
var E = require('../sup-equipe.js'), a = require('assert'), n = 0, ok = function (x, y, m) { a.deepStrictEqual(x, y, m); n++; };
var H = ['ITEM', 'DESCRIÇÃO', '', '', 'QTDE', 'UNIDADE', 'P.UNIT', 'TOTAL', 'EXECUTADO ANTERIOR', '', 'EXECUTADO NO MÊS', '', 'ACUMULADO', ''];
function bol(k13, k14, med) { return [{ nome: 'Capa', linhas: [['47ª MEDIÇÃO']] }, { nome: 'Boletim nº 01', linhas: [[null, med || '47ª MEDIÇÃO PARCIAL'], H, ['1', 'PRODUTO 13 - Levantamentos'], ['1.1', 'PRODUTO 13 - 2ª ADEQUAÇÃO - Levantamentos', '', '', 2, 'UD2', 100, 200, 1, 100, k13, k13 * 100, 1 + k13, 100 + k13 * 100], ['1.2', 'PRODUTO 14-C - Contenções', '', '', 18, 'unid.', 10, 180, 15, 150, k14, k14 * 10, 15 + k14, 150 + k14 * 10]] },
  { nome: 'Produto 13', linhas: [['Produto', '', 'Contrato  ', 'Medição ', 'Serviço executado', 'Unid.', 'Total'], ['ANTIGO', '', '393', '46ª MEDIÇÃO PARCIAL', 'X', 1, 1], ['DRONE', '', '393', '47ª MEDIÇÃO PARCIAL', 'LOTE 01', 0.03, 0.05], [null, null, null, null, 'LOTE 02', 0.02], [null, null, null, null, null, 'MEDIDO ACUMULADO', 1.05]] }]; }
var e = E.ler(bol(0.05, 1), '47ª Medição.xlsx'); ok(e.n, 47); ok(e.nNome, 47); ok(e.linhas.length, 2, 'o título do grupo fica fora'); ok(e.total, 15); ok(e.ant, 250);
ok(e.mem['13'], { t: 'DRONE', li: [{ e: 'LOTE 01', q: 0.03 }, { e: 'LOTE 02', q: 0.02 }], tot: 0.05 });
ok([E.cod('PRODUTO 14-C'), E.cod('Produto 15-E'), E.cod('PRODUTO 05A -4ª'), E.cod('PRODUTO 09 - Levantamentos'), E.cod('ESTORNO')], ['14C', '15E', '5A', '9', '']);
var it = function (l, d, ia, k, p) { return { l: l, d: d, ia: ia, ja: ia * p, k: k, lv: k * p, p: p }; }, D13 = 'PRODUTO 13 -  2ª ADEQUAÇÃO - Levantamentos', D14 = 'PRODUTO 14-C - Contenções';
var r = E.comparar([it(4, D13, 1, 0, 100), it(5, D14, 15, 1, 10)], e); ok(r.pares.map(function (p) { return [p.it.l, p.dk, p.dv]; }), [[4, 0.05, 5], [5, 0, 0]]); ok(r.ant, []); ok(r.total, 10);
r = E.comparar([it(9, D13, 1, 0.05, 100), it(5, D14, 14, 1, 10)], e); ok(r.pares[0].eq.r, 4, 'linha mudou: vale a descrição'); ok(r.ant.map(function (x) { return [x.it.l, x.d, x.arred]; }), [[5, 1, false]]);
r = E.comparar([it(4, 'PRODUTO 99 - Outro', 1, 1, 1)], e); ok(r.semPar.length, 1); ok(r.sobra.length, 2);
a.throws(function () { E.ler([{ nome: 'Plan1', linhas: [['x']] }], 'x.xlsx'); }, /Boletim/); n++;
a.throws(function () { E.ler([{ nome: 'Boletim', linhas: [H, ['1', 'PRODUTO 13 - A', '', '', 2, 'x', 1, 1, null, null, null, null, null, null]] }], 'x.xlsx'); }, /abra no Excel/); n++;
console.log(n + ' verificações da comparação com a equipe passaram.');
