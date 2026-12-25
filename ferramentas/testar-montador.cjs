// v467: as regras do montador dos relatórios por demanda (sup-montador.js), sem navegador. Uso: node ferramentas/testar-montador.cjs
const fs = require('fs'), path = require('path'), assert = require('assert');
global.window = {};
for (const a of ['sup-demandas.js', 'sup-montador.js']) new Function('window', fs.readFileSync(path.join(__dirname, '..', a), 'utf8'))(global.window);
const M = window.SupMont; let n = 0;
const eq = (a, b, m) => { assert.deepStrictEqual(a, b, m); n++; }, ok = (a, m) => { assert.ok(a, m); n++; };
const ct = (id, c, q, o) => Object.assign({ id, o: 'ct', cod: c, ct: 'ct-315' }, q === undefined ? {} : { q }, o || {});
const rod = (id, c, q, loc) => Object.assign({ id, o: 'rod', cod: c, loc: loc || { t: 'ero', km0: 743.4 } }, q === undefined ? {} : { q });

eq(M.CODS, ['15E', '17C', '17E']);
for (const c of M.CODS) { ok(M.P[c].gav.length); for (const k of M.P[c].tx) ok(M.TX[k + c] || M.TX[k] || M.TX[k + '15'], c + ' ' + k); }
// o nome do relatório: cabe no banco (a chave de med_sup_pdf) e não muda
const okId = i => /^[0-9A-Za-z_-]{1,24}$/.test(i);
eq(M.idDe('15E', ct('aaaa', '15E')), '15E-315');
for (const c of ['ct-315', 'ct-061', 'ct-oaesp', 'ct-rio', 'ct-x9', 'ct-um-nome-muito-comprido-de-contrato', 'ct-ação']) { const i = M.idDe('17E', { o: 'ct', ct: c }); ok(okId(i), c + ' ' + i); eq(i, M.idDe('17E', { o: 'ct', ct: c })); }
ok(okId(M.idDe('17C', rod('demanda-comprida-01', '17C')))); ok(M.idDe('17C', rod('aaaa', '17C')) !== M.idDe('17C', rod('aaab', '17C')), 'dois locais, dois relatórios');
ok(M.idDe('17C', { o: 'ct', ct: 'ct-rio' }).indexOf('17C-x') === 0, 'contrato que começa com r não se confunde com local');
// os relatórios da medição
eq(M.regs(undefined), []); eq(M.regs([ct('aaaa', '15E')]), [], 'sem quantidade não entra');
eq(M.regs([ct('aaaa', '15E', 0)]).length, 1, '0 sai sem ser medido'); eq(M.regs([ct('aaaa', '13', 1)]), [], 'produto sem montador');
{ const r = M.regs([rod('dddd', '17C', 1), ct('bbbb', '17E', 1, { pts: ['P2'] }), ct('aaaa', '15E', 0.5, { pts: ['P1', 'P2'], puxa: ['fotos'] }), ct('cccc', '15E', 0.5, { pts: ['P2', 'P3'], puxa: ['mapa'] })]);
  eq(r.map(x => x.cod), ['15E', '17C', '17E']); eq(r[0].pts, ['P1', 'P2', 'P3'], 'duas demandas do mesmo contrato, um relatório'); eq(r[0].ds.length, 2); eq(r[0].todos, false); eq(r[0].puxa, { fotos: 1, mapa: 1 }); }
eq(M.regs([ct('aaaa', '15E', 1, { pts: ['P1'] }), ct('bbbb', '15E', 1)])[0].todos, true, 'uma delas é o contrato inteiro');
// os pontos
const C = { kmIni: 848.8, kmFim: 999.8, pontos: [{ id: 'P2', nome: 'Ponto 2', kmIni: 881.57, kmFim: 882.07 }, { id: 'P1', nome: 'P-01', kmIni: 873.89, kmFim: 874.49 }, { id: 'P3', nome: 'Aterro do rio', kmLocal: 2.5 }] };
const R = (o) => Object.assign({ ct: 'ct-315', pts: [], todos: false }, o);
eq(M.pontos(R({ todos: true }), C).map(p => [p.id, p.nome, p.n]), [['P1', 'Ponto 01', 1], ['P2', 'Ponto 02', 2], ['P3', 'Aterro do rio', 3]], 'em ordem de km, sem km no fim');
eq(M.pontos(R({ todos: true }), C, 19).map(p => p.nome), ['Ponto 19', 'Ponto 20', 'Ponto 21']); eq(M.pontos(R({ todos: true }), C)[2].loc, 2.5);
eq(M.pontos(R({ pts: ['P2', 'P9'] }), C).map(p => [p.id, !!p.fora]), [['P2', false], ['P9', true]], 'ponto que saiu do cadastro aparece, marcado');
eq(M.pontos(R({ todos: true }), { kmIni: 1, kmFim: 2, pontos: [] })[0], { id: 'T', nome: 'Contrato inteiro', a: 1, b: 2, n: 1 }); eq(M.pontos(R({ todos: true }), null)[0].id, 'T');
eq(M.pontos({ ct: '', loc: { t: 'ero', km0: 743.4 } })[0], { id: 'L', nome: 'Erosão', a: 743.4, b: 743.4, n: 1 });
eq(M.pontos({ ct: '', loc: { t: 'tre', nome: 'Serra', km0: 1, km1: 3 } })[0].b, 3);
// o que vem do banco: só o formato conhecido, e limpar duas vezes dá o mesmo
const V = { ped: {}, pt: {}, tx: {}, fora: {} };
for (const x of [undefined, null, 3, [], 'a', { pt: [], tx: 1, ped: 'x', fora: [] }]) eq(M.limpa(x), V);
{ const f = i => ({ id: 'f' + i, km: 1, d: '2026-06-01', t: 'x' }), s = { lixo: 1, ped: { tem: 'talvez', os: '  12 ', dt: '01/06/2026', ent: '2026-06-28' }, fase: 'bas', n0: 19, fora: { osd: 1, artp: 2 }, tx: { a: { t: ' oi ', por: 'B' }, b: { t: ' ' }, c: { sem: 1, t: 'x' } },
    pt: { P1: { sol: ' s ', am: 5, fora: { pl: 1, cub: true }, fotos: [f(1), f(1), null, { id: 5 }, { id: 'z', km: 'a', d: 'x' }].concat(Array.from({ length: 20 }, (_, i) => f(i + 10))) } } }, a = M.limpa(s);
  eq(a.ped, { os: '12', ent: '2026-06-28' }); eq(a.fase, 'bas'); eq(a.n0, 19); eq(a.fora, { osd: 1 }); eq(a.tx, { a: { t: 'oi', por: 'B' }, c: { sem: 1, por: '' } });
  eq(a.pt.P1.sol, 's'); eq(a.pt.P1.am, ''); eq(a.pt.P1.fora, { pl: 1 }); eq(a.pt.P1.fotos.length, 12); eq(a.pt.P1.fotos.map(x => x.id).slice(0, 3), ['f1', 'z', 'f10']); eq(a.pt.P1.fotos[1], { id: 'z', km: null, d: '', t: '' });
  eq(M.limpa(JSON.parse(JSON.stringify(a))), a); eq(JSON.stringify(s).includes('lixo'), true, 'não mexe no que recebeu'); }
for (const x of [0, -1, 1.5, 900, '19', NaN]) eq(M.limpa({ n0: x }).n0, undefined);
// a chave da gaveta de cada ponto
eq(M.tipoAnx('pl', 'P4'), 'pl-pP4'); ok(!/-\d{3}-/.test(M.tipoAnx('pl', 'km-123-4')), 'sem nada que pareça o contrato no meio da chave');
{ const p = M.pontos(R({ pts: ['P1', 'zz-apagado'] }), C, 5); eq(p.map(x => x.nome), ['Ponto 05', 'Ponto fora do cadastro'], 'sem o código interno'); }
eq(M.pontos(R({ todos: true }), { pontos: [{ id: 'a', nome: 'P1', kmIni: 1 }, { id: 'b', nome: 'Aterro', kmIni: 2 }, { id: 'c', nome: 'P2', kmIni: 3 }] }).map(p => p.n), [1, 3, 2], 'ponto sem número leva o próximo livre');

// ---- a tela, sem navegador (X de mentira): o que falta, o que pede conferência e o que é gravado
function mk(dem, meses, iso, E, o) {
  const MT = {}; M.regs(dem).forEach(r => { MT[r.id] = r; }); const w = { per: [], sim: true };
  const cts = { 'ct-393': { id: 'ct-393', numero: '02 00393/2022' }, 'ct-315': Object.assign({ id: 'ct-315', numero: '02 00315/2026' }, C) }, nada = () => {};
  w.X = Object.assign({ esc: x => String(x == null ? '' : x), ctX: i => cts[i] || null, km: v => Number(v).toFixed(2).replace('.', ','), dBr: v => v ? String(v).slice(0, 10).split('-').reverse().join('/') : '', dias: () => 1000, mesNome: i => i.slice(0, 7), prazo: () => '2022-01-01', qtd: v => String(v), descServ: x => x, montaMod: (a, l) => ({ L: l }), modHtml: () => '', erroTxt: e => e.message, tam: v => String(v), toast: nada, nome: () => 'Ana',
    numCt: c => c.numero, num3: i => i.slice(3), reg: i => MT[i] || null, snv: () => [], valor: () => '1', txt393: () => ({ tre: 't', sub: 's', seg: 'g', ext: 1, obj: 'o' }), mes: i => meses[i] || {}, pergunta: t => { w.per.push(t); return w.sim; },
    antes: (i0, fn) => { let v = null, k = ''; Object.keys(meses).filter(z => z < i0).sort().reverse().some(i => { v = fn(meses[i], i); k = i; return !!v; }); return v ? { v, iso: k } : null; },
    dados: () => ({}), erro: () => '', carrega: nada, chuva: nada, corpoChuva: nada, sit: () => ({ ok: true, arqs: [{ tamanho: 1 }], key: 'k' }), entregas: () => E || { l: [], ant: 0, acum: 0, qc: 0 }, rf: () => ({ n: 50, iso }), env: () => '', iso: () => iso, pode: () => true, entregue: () => false, mudou: nada, desenha: nada, foco: nada, redes: nada, minis: nada,
    grava: (i, f) => { const d = JSON.parse(JSON.stringify(meses[i] || {})); f(d); meses[i] = d; return Promise.resolve(); } }, o || {});
  w.T = M.tela(w.X); w.bl = (id, k) => [].concat(...w.T.blocos(id, iso).map(g => g.bl)).filter(b => b.k === k)[0]; w.mao = id => w.T.corpo(w.T.blocos(id, iso), { n: 50, iso }).filter(i => i.t === 'mao').map(i => i.x);
  w.bt = (a, id, v, k) => w.T.acao(a, { getAttribute: z => z === 'data-v' ? v || '' : z === 'data-k' ? k || '' : null }, id);
  w.poe = (id, ca, v) => w.T.campo({ value: v, getAttribute: () => ca, closest: () => null }, false, id); return w;
}
(async () => {
  const iso = '2026-09-01', id = '15E-315', tx = {}, fo = [{ id: 'f1', km: 1, d: '2026-09-01', t: '' }]; ['j1', 'j2', 'j3', 'to', 'me', 'ps'].forEach(k => { tx[k] = { t: 'a' }; });
  const dem = [ct('aaaa', '15E', 1, { pts: ['P1', 'P2'], puxa: ['dados', 'fotos', 'mapa'] })], cheio = () => ({ fase: 'bas', ped: { ent: '2026-09-20' }, tx: JSON.parse(JSON.stringify(tx)), pt: { P1: { sol: 'greide', fotos: fo }, P2: { sol: 'bueiro', fotos: fo } } });
  const mes = m => ({ outra: 7, mont: { [id]: m } });
  { const w = mk(dem, { [iso]: mes(cheio()) }, iso); eq(w.mao(id), [], 'tudo preenchido: nenhuma marca'); ok(/2 completos/.test(w.T.sub(id, iso))); }
  // a solução de outro mês não sai como certa; a do outro relatório do mesmo mês, sim
  { const m = cheio(); delete m.pt.P1.sol; const ms = { '2026-06-01': { mont: { '17E-315': { pt: { P1: { sol: 'de junho' } } } } }, [iso]: mes(m) }, w = mk(dem, ms, iso);
    eq(w.bl(id, 'mtsol').st, 'copia'); eq(w.mao(id).length, 1); ok(/^conferir: a solução de outro mês: Ponto 01$/.test(w.mao(id)[0]), w.mao(id)[0]);
    await w.bt('mont-solcerto', id, '1'); eq(ms[iso].mont[id].pt.P1.sol, 'de junho'); eq(ms[iso].outra, 7, 'as outras chaves do mês ficam'); eq(w.bl(id, 'mtsol').st, 'auto'); eq(w.mao(id), []);
    delete ms[iso].mont[id].pt.P1.sol; ms[iso].mont['17E-315'] = { pt: { P1: { sol: 'deste mês' } } }; eq(w.bl(id, 'mtsol').st, 'auto'); eq(w.mao(id), []); }
  // ponto que saiu do cadastro: marca, falta e nome neutro
  { const m = cheio(); m.pt['zz-apagado'] = { sol: 'x', fotos: fo }; const w = mk([ct('aaaa', '15E', 1, { pts: ['P1', 'zz-apagado'], puxa: ['fotos'] })], { [iso]: mes(m) }, iso);
    ok(w.mao(id).some(x => /ponto fora do cadastro não está mais no cadastro do 315/.test(x))); ok(/1 completo/.test(w.T.sub(id, iso))); eq(w.bl(id, 'mtp-zz-apagado').rot, 'falta 1'); ok(!JSON.stringify(w.T.corpo(w.T.blocos(id, iso), { n: 50, iso }).filter(i => i.t === 'h1')).includes('APAGADO')); }
  // a fase e a data da entrega são cobradas
  { const m = cheio(); delete m.ped; delete m.fase; const w = mk(dem, { [iso]: mes(m) }, iso); eq(w.bl(id, 'mtent').rot, 'faltam 2'); eq(w.mao(id), ['a fase do projeto (básico ou executivo)', 'a data da entrega']); }
  // o quadro da entrega: a sobra só se chama "até a Nª" quando é mesmo de antes
  { const d = dem[0], r = M.regs(dem)[0], q = meio => { let L; const w = mk(dem, { [iso]: mes(cheio()) }, iso, { l: [{ n: 47, d, r, m: {} }, { n: 49, d, r, m: {} }], ant: 1, acum: 3, qc: 5, meio }); w.T._t.entrega(w.T._t.ctx(id, iso, true), { n: 49, iso }, [], () => {}, (l, m) => { L = m.L; }, () => {}); return L[1].cels.map(c => c.t).slice(0, 2); };
    eq(q(false), ['Até a 46ª', 'medições anteriores']); eq(q(true), ['Outras', 'medições sem demanda na lista']); }
  // a apresentação escrita à mão pede conferência quando a demanda muda
  { const ms = { [iso]: mes(cheio()) }, w = mk(dem, ms, iso); w.poe(id, 'tx|ap', 'O consórcio apresenta os 2 pontos.'); await w.bt('mont-ok', id); eq(ms[iso].mont[id].tx.ap.t, 'O consórcio apresenta os 2 pontos.'); eq(w.mao(id), []); eq(w.bl(id, 'mttx').rot, 'pronto');
    ms[iso].mont[id].pt.P3 = { sol: 'x', fotos: fo }; const w2 = mk([Object.assign({}, dem[0], { pts: ['P1', 'P2', 'P3'] })], ms, iso); eq(w2.bl(id, 'mttx').rot, 'conferir'); eq(w2.mao(id).length, 1); await w2.bt('mont-certo', id, 'ap'); eq(w2.mao(id), [], 'conferida de novo'); }
  // outra pessoa guardou no mesmo campo: pergunta antes de trocar
  { const ms = { [iso]: mes(cheio()) }, w = mk(dem, ms, iso); w.poe(id, 'pt|P1|sol', 'a minha'); ms[iso].mont[id].pt.P1.sol = 'a da Bia'; ms[iso].mont[id].por = 'Bia'; ms[iso].mont[id].pt.P2.sol = 'outra da Bia'; w.sim = false; await w.bt('mont-ok', id);
    eq(w.per.length, 1); ok(/^Outra pessoa guardou outra coisa neste mesmo campo/.test(w.per[0])); eq(ms[iso].mont[id].pt.P1.sol, 'a da Bia', 'cancelou: fica o dela'); ok(w.T.mudei(), 'e o meu continua na tela');
    w.sim = true; await w.bt('mont-ok', id); eq(ms[iso].mont[id].pt.P1.sol, 'a minha'); eq(ms[iso].mont[id].pt.P2.sol, 'outra da Bia', 'o que eu não mexi fica'); ok(!w.T.mudei());
    w.poe(id, 'pt|P1|sol', 'b'); await w.bt('mont-ok', id); eq(w.per.length, 2, 'sem troca de ninguém, não pergunta'); }
  // o banco devolve as chaves em outra ordem: não é mudança de ninguém. O aviso do texto diz quem escreveu
  { const ms = { [iso]: mes(cheio()) }, w = mk(dem, ms, iso), vira = o => Array.isArray(o) ? o.map(vira) : o && typeof o === 'object' ? Object.keys(o).reverse().reduce((a, k) => (a[k] = vira(o[k]), a), {}) : o;
    w.poe(id, 'tx|j1', 'um'); await w.bt('mont-ok', id); w.poe(id, 'tx|j1', 'dois'); ms[iso] = vira(ms[iso]); await w.bt('mont-ok', id); eq(w.per.length, 0, 'sem alarme falso'); eq(ms[iso].mont[id].tx.j1.t, 'dois');
    w.poe(id, 'tx|j1', 'três'); ms[iso].mont[id].tx.j1 = { t: 'o da Bia', por: 'Bia' }; ms[iso].mont[id].por = 'Caio'; w.sim = false; await w.bt('mont-ok', id); ok(/^Bia guardou/.test(w.per[0])); eq(ms[iso].mont[id].tx.j1.t, 'o da Bia'); }
  { const r = M.regs(dem)[0], q = m => { const P = [], w = mk(dem, { [iso]: mes(cheio()) }, iso, { l: [{ n: 47, d: dem[0], r, m }], ant: 0, acum: 1, qc: 5 }); w.T._t.entrega(w.T._t.ctx(id, iso, true), { n: 49, iso }, [], t => P.push(t), () => {}, () => {}); return P.some(x => /^O traço/.test(x)); }; eq(q({}), true); eq(q({ fase: 'bas', ped: { ent: '2026-06-28' } }), false); }
  console.log('montador: ' + n + ' conferências, 0 erros');
})().catch(e => { console.error(e); process.exit(1); });
