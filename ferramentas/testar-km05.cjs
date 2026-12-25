// v465: as regras dos km do P05A e do P05B (sup-km05.js), sem navegador. Uso: node ferramentas/testar-km05.cjs
const assert = require('assert'), K = require('../sup-km05.js'); let n = 0; const ch = b => b && b.A && b.B && !b.C ? Object.assign({}, b, { C: [], D: [] }) : b, ig = (a, b, m) => { assert.deepStrictEqual(a, ch(b), m); n++; };   // v466: o esperado da v465 ganha os dois do P08, vazios
const ct = (id, a, b, o) => Object.assign({ id, kmIni: a, kmFim: b }, o || {}), nada = () => null;
// limpar, juntar, somar
ig(K.limpa(null), null); ig(K.limpa({ A: [], B: [] }), null); ig(K.limpa({ A: [['x', 1]] }), null, 'id errado');
ig(K.limpa({ A: [['ct-558', 5]] }), null, 'quem está na base nunca soma'); ig(K.limpa({ A: [['ct-9', -1], ['ct-9', '3'], ['ct-9', NaN], ['ct-9', 9999]] }), null);
ig(K.limpa({ A: [['ct-9', 1], ['ct-9', 2.345]] }), { A: [['ct-9', 2.35]], B: [] }, 'o último vale, com 2 casas');
ig(K.limpa({ A: [['ct-9', 0]] }), { A: [['ct-9', 0]], B: [] }, '0 é decisão'); ig(K.limpa({ B: [['ct-558', 4]] }), { A: [], B: [['ct-558', 4]] }, 'base do A pode entrar no B');
ig(K.une({ A: [['ct-9', 12.3]], B: [] }, { A: [['ct-9', 0]], B: [['ct-8', 3]] }), { A: [['ct-9', 0]], B: [['ct-8', 3]] }, 'o desta medição vence');
ig(K.une(null, null), null); ig(K.une({ A: [['ct-9', 12.3]] }, null), { A: [['ct-9', 12.3]], B: [] }, 'herda');
ig(K.soma({ A: [['ct-9', 0.1], ['ct-8', 0.2]] }, 'A'), 0.3); ig(K.soma(null, 'A'), 0); ig(K.soma({ A: [['ct-9', 1]] }, 'B'), 0);
ig(K.poe(null, 'A', 'ct-9', 3), { A: [['ct-9', 3]], B: [] }); ig(K.poe({ A: [['ct-9', 3]] }, 'A', 'ct-9', null), null); ig(K.acha({ A: [['ct-9', 0]] }, 'A', 'ct-9'), 0); ig(K.acha(null, 'A', 'ct-9'), null);
ig(K.sig({ A: [['ct-9', 1], ['ct-8', 2]] }), K.sig({ A: [['ct-8', 2], ['ct-9', 1]] }), 'a ordem não importa'); ig(K.sig(null), '');
// a base cobre os km do site sem sobrepor
const b = Object.values(K.BASE.A).filter(x => !x[2]).concat(Object.values(K.BASE.B)).sort((x, y) => x[0] - y[0]); for (let i = 1; i < b.length; i++) ig(b[i][0] >= b[i - 1][1], true, 'base sem sobreposição');
// o trecho
const c = (a, z, o, t, p) => K.caso(ct('ct-9', a, z, o), p || 'A', t || null, nada, null);
ig([c(1000, 1012.3).st, c(1000, 1012.3).sug], ['livre', 12.3], 'fora da base'); ig([c(1012.3, 1000).sug], [12.3], 'km invertido');
ig([c(1000, 1012.3, { kmIniContrato: 1007, kmFimContrato: 1020 }).sug], [13], 'todo livre: a extensão do contrato');
let x = c(400, 410); ig([x.st, x.sug, x.livre, x.por], ['contado', 0, 0, [{ id: 'ct-310', p: 'A', km: 10 }]], 'dentro do 310');
x = c(480, 500); ig([x.st, x.por.map(q => q.id)], ['contado', ['ct-310', 'ct-419']], 'em dois contratos');
x = c(290, 310); ig([x.st, x.sug, x.ext, x.por], ['parte', 11.3, 20, [{ id: 'ct-558', p: 'A', km: 8.7 }]], 'só o que sobra');
x = c(560, 566); ig([x.st, x.sug], ['parte', 0.4], 'o vão entre o 419 e o 264'); x = c(750, 760); ig([x.st, x.por[0].p], ['contado', 'B'], 'já contado no P05B');
x = c(563.72, 564.08); ig([x.st, x.por.length], ['livre', 0]); x = c(999.8, 1005); ig([x.st, x.sug], ['livre', 5.2], 'encosta e não sobrepõe'); x = c(999.77, 1005); ig([x.st, x.por.length], ['livre', 0], '3 centésimos não contam');
ig(c(null, null).st, 'semkm'); ig(c(5, 5).st, 'semkm'); ig(c(2, 8, { kmLocal: true }).st, 'contado', 'na travessia, o 731'); ig(c(20, 25, { kmLocal: true }).st, 'livre'); ig(c(2, 8).st, 'livre', 'km 2 a 8 da rodovia não é a travessia');
// contratos já confirmados
const de = { 'ct-8': ct('ct-8', 1000, 1010) }, C = (t, p) => K.caso(ct('ct-9', 1005, 1015), p || 'A', t, id => de[id] || null, null);
ig([C({ A: [['ct-8', 10]] }).st, C({ A: [['ct-8', 10]] }).sug], ['parte', 5], 'desconta o confirmado'); ig(C({ B: [['ct-8', 10]] }).st, 'parte', 'e o confirmado no outro produto'); ig(C({ A: [['ct-8', 0]] }).st, 'livre', 'o que não soma não conta');
ig(C({ A: [['ct-9', 10]] }).st, 'livre', 'ele mesmo não se desconta'); ig(C({ B: [['ct-9', 10]] }).st, 'contado', 'o mesmo contrato nos dois'); ig(C({ A: [['ct-7', 10]] }).st, 'livre', 'confirmado que saiu do cadastro');
// a régua da versão do SNV
x = K.caso({ id: 'ct-9', kmIniContrato: 900, kmFimContrato: 910 }, 'A', null, nada, k => k - 9.2); ig([x.fx, x.st, x.por[0].id], [[890.8, 900.8, ''], 'contado', 'ct-438']);
ig(K.caso({ id: 'ct-9', kmIniContrato: 900, kmFimContrato: 910 }, 'A', null, nada, () => null).st, 'semkm', 'fora da régua'); ig(K.caso({ id: 'ct-9', kmIniContrato: 900, kmFimContrato: 910 }, 'A', null, nada, () => null).ext, 10, 'mas a extensão do contrato aparece');
// revisão de 24/12: já nos km fixos do outro produto
const bs = (id, p) => { const f = K.BASE[p === 'A' ? 'B' : 'A'][id]; return K.caso({ id: id, kmIni: f[0], kmFim: f[1], kmLocal: f[2] ? true : null }, p, null, nada, null); };
ig([bs('ct-437', 'A').st, bs('ct-437', 'A').sug, bs('ct-437', 'A').por[0].p], ['contado', 0, 'B'], '437 no P05A'); ig(bs('ct-558', 'B').st, 'contado'); ig(bs('ct-731', 'B').st, 'contado');
// quem saiu não desconta, e avisa; quem não tem trecho não some calado
const D2 = { 'ct-8': ct('ct-8', 1000, 1012.3), 'ct-7': ct('ct-7', null, null), 'ct-6': ct('ct-6', 1010, 1030), 'ct-9': ct('ct-9', 1000, 1012.3) }, d2 = id => D2[id] || null, E = (t, foi) => K.caso(D2['ct-9'], 'A', t, d2, null, foi);
x = E({ A: [['ct-8', 12.3]] }, id => id === 'ct-8'); ig([x.st, x.sug, x.vel.map(q => q.id)], ['livre', 12.3, ['ct-8']], 'substitui o que saiu'); ig(E({ A: [['ct-8', 12.3]] }).vel, []);
ig(K.caso(D2['ct-9'], 'B', { A: [['ct-9', 12.3]] }, d2, null, (id, p) => p === 'A').st, 'livre', 'mudou do P05A para o P05B'); x = E({ A: [['ct-7', 10]] }); ig([x.st, x.sem], ['livre', [{ id: 'ct-7', p: 'A' }]], 'sem trecho: diz'); ig(E({ A: [['ct-7', 0]] }).sem, []);
// a marca de tirado porque saiu
ig(K.poe(null, 'A', 'ct-9', 0, 's'), { A: [['ct-9', 0, 's']], B: [] }); ig(K.saiu({ A: [['ct-9', 0, 's']] }, 'A', 'ct-9'), true); ig(K.saiu({ A: [['ct-9', 0]] }, 'A', 'ct-9'), false); ig(K.limpa({ A: [['ct-9', 3, 's']] }), { A: [['ct-9', 3]], B: [] });
ig(K.une({ A: [['ct-9', 0, 's']] }, { A: [['ct-9', 5]] }), { A: [['ct-9', 5]], B: [] }, 'confirmou de novo'); ig(K.une({ A: [['ct-9', 5]] }, { A: [['ct-9', 0, 's']] }), { A: [['ct-9', 0, 's']], B: [] }); ig(K.sig({ A: [['ct-9', 0]] }) === K.sig({ A: [['ct-9', 0, 's']] }), false);
// medido em dobro entre os confirmados
const G = t => K.dobro(t, d2, null), kk = o => Object.keys(o).sort();
ig(kk(G({ A: [['ct-8', 12.3], ['ct-9', 12.3]] })), ['A|ct-8', 'A|ct-9'], 'os dois inteiros'); ig(kk(G({ A: [['ct-8', 12.3]], B: [['ct-8', 12.3]] })), ['A|ct-8', 'B|ct-8'], 'o mesmo nos dois produtos');
ig(kk(G({ A: [['ct-8', 12.3], ['ct-6', 17.7]] })), [], 'sobrepostos, com o desconto feito'); ig(kk(G({ A: [['ct-8', 10], ['ct-6', 20]] })), [], 'o desconto no outro'); ig(kk(G({ A: [['ct-8', 12.3], ['ct-6', 20]] })), ['A|ct-6', 'A|ct-8'], 'sem o desconto');
x = K.caso(D2['ct-9'], 'A', { A: [['ct-7', 10]] }, d2, null, id => id === 'ct-7'); ig(x.sem, [{ id: 'ct-7', p: 'A' }], 'saiu e não tem trecho: diz'); ig(kk(G({ A: [['ct-8', 12.3], ['ct-9', 0]] })), []); ig(kk(G(null)), []);
ig(K.dobro({ A: [['ct-5', 10]] }, () => ct('ct-5', 400, 410), null), { 'A|ct-5': [{ id: 'ct-310', p: 'A' }] }, 'por cima da base'); ig(kk(K.dobro({ A: [['ct-5', 13]] }, () => ct('ct-5', 1000, 1012, { kmIniContrato: 0, kmFimContrato: 13 }), null)), [], 'a extensão do contrato é maior');
// v466: o P08A conta os dois sentidos e o P08B um; os pares não se misturam
x = K.caso(ct('ct-9', 1000, 1012.3), 'C', null, nada, null); ig([x.st, x.livre, x.sug], ['livre', 12.3, 24.6], 'P08A: 2 x'); ig(K.caso(ct('ct-9', 1000, 1012.3), 'D', null, nada, null).sug, 12.3, 'P08B: 1 x');
ig(K.caso(ct('ct-9', 1000, 1012.3), 'A', null, nada, null).sug, 12.3, 'P05A: 1 x');
x = K.caso(ct('ct-9', 379.6, 389.6), 'C', null, nada, null); ig([x.st, x.por.map(y => y.p)], ['contado', ['C', 'C']], 'já contado no P08A');
x = K.caso(ct('ct-9', 995, 1005), 'C', null, nada, null); ig([x.st, x.livre, x.sug, x.por], ['parte', 5.2, 10.4, [{ id: 'ct-438', p: 'D', km: 4.8 }]], 'parte dele é do P08B');
ig(K.caso(ct('ct-9', 1000, 1012.3), 'C', { A: [['ct-9', 12.3]] }, d2, null).st, 'livre', 'estar no P05A não tira do P08A');
ig(K.caso(ct('ct-731', 0, 15.22, { kmLocal: true }), 'C', null, nada, null).sug, 30.44, 'a travessia não está nos km fixos do P08A'); ig(K.limpa({ A: [['ct-731', 15]] }), null); ig(K.limpa({ C: [['ct-731', 30.44]] }).C, [['ct-731', 30.44]]);
ig(K.soma({ A: [['ct-9', 1]], C: [['ct-9', 24.6]] }, 'C'), 24.6); ig(K.une({ A: [['ct-9', 1]] }, { C: [['ct-9', 2]] }), { A: [['ct-9', 1]], B: [], C: [['ct-9', 2]], D: [] }, 'o da v465 com o da v466');
ig(kk(G({ C: [['ct-8', 24.6]] })), [], '2 x a extensão não é dobro'); ig(kk(G({ C: [['ct-8', 24.6], ['ct-9', 24.6]] })), ['C|ct-8', 'C|ct-9']); ig(kk(G({ A: [['ct-8', 12.3]], C: [['ct-8', 24.6]] })), [], 'no P05A e no P08A não é dobro'); ig(kk(G({ C: [['ct-8', 24.6]], D: [['ct-8', 12.3]] })), ['C|ct-8', 'D|ct-8']);
// repartir o levantado entre os que dividem trecho: o total é o máximo, sem depender da ordem
const g8 = { km: 10, de: ['8'] }, g89 = { km: 10, de: ['8', '9'] }, g9 = { km: 10, de: ['9'] }, c8 = { id: '8', km: 20, pri: 1 }, c9 = { id: '9', km: 10, pri: 0.5 };
ig(K.reparte([g8, g89, g9], [c8, c9]), { 8: 20, 9: 10 }); ig(K.reparte([g9, g89, g8], [c9, c8]), { 8: 20, 9: 10 }, 'a ordem não muda'); ig(K.reparte([g8, g89], [c9, c8]), { 8: 20, 9: 0 }, 'falta a parte do 9: falta para o 9');
ig(K.reparte([g89], [c8, { id: '9', km: 10, pri: 2 }]), { 8: 0, 9: 10 }); ig(K.reparte([], [c8]), { 8: 0 }); ig(K.reparte([g8], []), {}); ig(K.reparte([{ km: 5, de: ['8'] }, { km: 7, de: ['8', '9'] }], [{ id: '9', km: 7, pri: 1 }, { id: '8', km: 12, pri: 0.9 }]), { 8: 5, 9: 7 });
{ // sorteios contra a conta por subconjuntos (o corte mínimo): o total repartido é sempre o máximo, e ninguém passa do teto
  let sd = 7; const rn = k => (sd = (sd * 16807) % 2147483647) % k;
  for (let i = 0; i < 3000; i++) {
    const cs = ['a', 'b', 'c', 'd'].slice(0, 1 + rn(4)).map(id => ({ id, km: rn(30), pri: rn(10) })), gs = Array.from({ length: 1 + rn(6) }, () => ({ km: rn(20), de: cs.map(c => c.id).filter(() => rn(2)) })).filter(g => g.de.length), r = K.reparte(gs, cs);
    let mx = Infinity; for (let m = 0; m < 1 << cs.length; m++) { let v = 0; cs.forEach((c, j) => { if (m >> j & 1) v += c.km; }); gs.forEach(g => { if (g.de.some(id => !(m >> cs.findIndex(c => c.id === id) & 1))) v += g.km; }); mx = Math.min(mx, v); }
    assert.ok(Math.abs(cs.reduce((a, c) => a + r[c.id], 0) - mx) < 1e-6 && cs.every(c => r[c.id] <= c.km + 1e-6 && r[c.id] >= 0), JSON.stringify([gs, cs, r, mx])); n++;
  }
}
// até quando dá o saldo (números do Boletim da 46ª)
ig(K.ultima(47, '2026-06', '2027-08-14'), 61); ig(K.ultima(47, '2026-06', ''), 0); ig(K.ultima(47, '2026-06', '2026-05-01'), 0); ig(K.ultima(47, '2026-06', '2026-06-30'), 47);
const du = (a, b, c, d) => { const z = K.dura(a, b, c, d); return z && [z.ate, +z.resto.toFixed(2), +z.falta.toFixed(2), +z.sobra.toFixed(2), +z.mes.toFixed(2)]; };
ig(du(6843.84 - 451.92, 451.92, 47, 61), [61, 65.04, 0, 65.04, 4.65], 'P05A'); ig(du(4746.78 - 451.92, 451.92, 47, 61), [56, 227.58, 2032.02, 0, 0], 'P06'); ig(du(12, 1, 47, 61), [59, 0, 2, 0, 0], 'P07');
ig(du(0, 5, 47, 61), [47, 0, 70, 0, 0], 'acabou nesta'); ig(du(10, 0, 47, 61), null, 'sem quantidade no mês'); ig(du(100, 10, 47, 0), [57, 0, 0, 0, 0], 'sem o fim do contrato'); ig(du(30.000000001, 10, 47, 50), [50, 0, 0, 0, 0]); ig(du(-3, 10, 61, 61), [61, 0, 0, 0, 0]);
console.log('km do P05A e do P05B, do P08A e do P08B: ' + n + ' conferências, tudo certo');
