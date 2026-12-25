// v472: as regras do diário de obra da supervisora (sup-diario.js), sem navegador. Uso: node ferramentas/testar-diario.cjs
const fs = require('fs'), path = require('path'), assert = require('assert');
global.window = {}; new Function('window', fs.readFileSync(path.join(__dirname, '..', 'sup-diario.js'), 'utf8'))(global.window);
const D = window.SupDiario; let n = 0; const eq = (a, b, m) => { assert.deepStrictEqual(a, b, m); n++; }, ok = (a, m) => { assert.ok(a, m); n++; };
// feriados: a Páscoa de 10 anos, conferida com o calendário (Sexta-feira Santa e Corpus Christi)
for (const [s, c] of [['2022-04-15', '2022-06-16'], ['2023-04-07', '2023-06-08'], ['2024-03-29', '2024-05-30'], ['2025-04-18', '2025-06-19'], ['2026-04-03', '2026-06-04'], ['2027-03-26', '2027-05-27'], ['2028-04-14', '2028-06-15'], ['2029-03-30', '2029-05-31'], ['2030-04-19', '2030-06-20'], ['2031-04-11', '2031-06-12']]) { eq(D.feriado(s), 'Sexta-feira Santa'); eq(D.feriado(c), 'Corpus Christi'); }
for (const [d, f] of [['2026-05-01', 'Dia do Trabalho'], ['2026-08-15', 'Adesão do Pará'], ['2026-11-20', 'Consciência Negra'], ['2026-06-05', ''], ['2026-07-09', '']]) eq(D.feriado(d), f);
eq(D.exp('2026-05-01', 1, {}).tx, 'Sem Expediente - Feriado'); eq(D.exp('2026-05-01', 2, {}).tx, 'Meio Expediente - Sábado'); eq(D.exp('2026-05-01', 3, {}).tx, 'Sem Expediente - Domingo'); eq(D.exp('2026-05-01', 4, {}).tx, '');
eq(D.exp('2026-05-01', 1, { ex: 'n' }).tx, ''); eq(D.exp('2026-05-01', 4, { ex: 's', mot: 'Luto oficial' }).tx, 'Sem Expediente - Luto oficial'); eq(D.exp('2026-05-01', 4, { ex: 's' }).tx, 'Sem Expediente');
// o que vem do banco é limpo
eq(D.limpaDia({ m: 'x', t: 'c', tf: [3, 1, 1, 12, 'a'], rs: null, ct: { 'ct-558': '  Fresagem ', 'ct-310': '' } }), { m: '', t: 'c', ex: '', mot: '', obs: '', cons: '', tf: [1, 3], rs: [], ct: { 'ct-558': 'Fresagem' } }); eq(D.limpaDia(null).tf, []);
// a linha do contrato: o que a pessoa escreveu, depois o expediente, depois o semanal, depois a frase
const c = { id: 'ct-558', n: '558', num: '02 00558/2025', emp: 'ETHOS' }, B = { sem: [{ ini: '2026-06-01', fim: '2026-06-06', arq: '171.pdf', cts: { 558: ['Recorte e fresagem;', 'Aplicação de CBUQ.'], 731: [] } }, { ini: '2026-06-29', fim: '2026-07-04', arq: 'julho.pdf', cts: { 558: ['Limpeza'] } }] }, li = (d, r, k) => D.linha(B, '2026-06-01', d, D.limpaDia(r), k || c);
eq(li(2, {}), { t: 'Semana de 01 a 06/06: recorte e fresagem; aplicação de CBUQ.', de: 'semanal 171', k: 'sem' }); eq(li(30, {}).t, 'Semana de 29/06 a 04/07: limpeza.'); eq(li(30, {}).de, 'semanal');
eq(li(2, {}, { id: 'ct-731', n: '731' }).t, 'Sem atividades na semana de 01 a 06/06.'); eq(li(2, {}, { id: 'ct-9', n: '9' }).t, D.SEMRDO); eq(li(10, {}).k, 'nada'); eq(li(4, {}).t, 'Sem Expediente - Feriado'); eq(li(7, {}).t, 'Sem Expediente - Domingo');
eq(li(2, { ct: { 'ct-558': 'Tapa buraco' } }).t, 'Tapa buraco'); eq(li(4, { ct: { 'ct-558': 'Desvio aberto' } }).k, 'mao');
// o que falta em cada dia
eq(D.pronto('2026-06-01', 2, D.limpaDia({})).length, 3); eq(D.pronto('2026-06-01', 2, D.limpaDia({ m: 's', t: 'n', tf: [0] })), []); eq(D.pronto('2026-06-01', 7, D.limpaDia({ m: 's', t: 's' })), []); eq(D.pronto('2026-06-01', 2, D.limpaDia({ m: 's', t: 's', ex: 's', mot: 'Chuva forte' })), []);
// as folhas: prazo do SIAC (vigência) e tempo decorrido da folha enviada na 46ª (5 de maio de 2026: 1.358 dias, saldo 557)
const cab = { num: '02 00393/2022', emp: 'X', ini: '2022-08-16', fim: '2027-11-06', prazo: 1915, resp: 'R' }, M = D.mes({}, '2026-05-01', [c], cab); eq(M.length, 31); eq([M[4].dec, M[4].sal, M[4].data], [1358, 557, 'terça-feira, 05 de maio de 2026']); eq([M[0].obs, M[0].l[0][1]], ['Sem Expediente - Feriado', 'Sem Expediente - Feriado']); eq(M[0].tf, []);
eq(D.mes({}, '2028-02-01', [c], cab).length, 29); eq(D.mes({}, '2026-05-01', [c], { num: '', emp: '' })[0].dec, null);
// a marca do envio muda com o conteúdo e não muda sem ele; quem lançou e quando não contam
const L = (x, k) => D.imp(D.mes(x, '2026-05-01', [c], k || cab), k || cab), a = { dias: { 4: { m: 's', t: 's', tf: [1] } } }; eq(L(a), L(JSON.parse(JSON.stringify(a)))); eq(L(a), L({ dias: { 4: { m: 's', t: 's', tf: [1], por: 'Z', em: '2026' } } })); ok(L(a) !== L({ dias: { 4: { m: 's', t: 'c', tf: [1] } } })); ok(L(a) !== L({ dias: { 4: { m: 's', t: 's', tf: [1], ct: { 'ct-558': 'a' } } } })); ok(L(a) !== L(a, Object.assign({}, cab, { fim: '2027-12-01' })));
// o semanal lido: os serviços sem repetir; sem a lista, as legendas das fotos
const R = D.daLeitura({ ini: '2026-06-01', fim: '2026-06-06', nome: '171.pdf', cts: { 558: { serv: ['Fresagem;', 'fresagem', 'CBUQ.'], fotos: [] }, 437: { serv: [], fotos: [{ leg: 'Solo brita' }, { leg: 'SOLO BRITA.' }] }, 731: { serv: [], fotos: [] } } }); eq(R.cts, { 437: ['Solo brita'], 558: ['Fresagem', 'CBUQ'], 731: [] });
// revisão da v472: fotos sem texto não viram "sem atividades"; a mesma semana em dois PDFs; tarefas sem registro
const F = D.daLeitura({ ini: '2026-06-01', fim: '2026-06-06', nome: '171.pdf', avisos: ['capa com outra semana'], cts: { 437: { serv: [], fotos: [{ leg: '' }, { leg: '' }] }, 731: { serv: [], fotos: [] } } });
ok(!('437' in F.cts)); eq(F.cts['731'], []); eq(F.av.length, 2); ok(/CT 437/.test(F.av[1]));
const w1 = { ini: '2026-06-01', fim: '2026-06-06', arq: '171a.pdf', cts: { 558: ['a'], 310: ['b'] } }, w2 = { ini: '2026-06-01', fim: '2026-06-06', arq: '171b.pdf', cts: { 310: ['c'] } }, w3 = { ini: '2026-06-01', fim: '2026-06-06', arq: '171a.pdf', cts: { 558: ['z'] } };
eq(D.juntaSem([w1], [w2]).map(s => s.cts), [{ 558: ['a'] }, { 310: ['c'] }]); eq(D.juntaSem([w1], [w3]).map(s => s.cts), [{ 558: ['z'] }]); eq(w1.cts[310], ['b']);
eq(D.pronto('2026-06-01', 2, D.limpaDia({ m: 's', t: 's', st: 1 })), []); eq(D.limpaDia({ st: 1, tf: [2] }).st, undefined); ok(L({ dias: { 4: { m: 's', t: 's' } } }) !== L({ dias: { 4: { m: 's', t: 's', st: 1 } } }));
console.log(n + ' conferências, 0 falhas');
