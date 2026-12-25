// v467: as regras do montador dos relatórios por demanda (sup-montador.js), sem navegador. Uso: node ferramentas/testar-montador.cjs
const fs = require('fs'), path = require('path'), assert = require('assert');
global.window = {};
for (const a of ['sup-demandas.js', 'sup-montador.js']) new Function('window', fs.readFileSync(path.join(__dirname, '..', a), 'utf8'))(global.window);
const M = window.SupMont; let n = 0;
const eq = (a, b, m) => { assert.deepStrictEqual(a, b, m); n++; }, ok = (a, m) => { assert.ok(a, m); n++; };
const ct = (id, c, q, o) => Object.assign({ id, o: 'ct', cod: c, ct: 'ct-315' }, q === undefined ? {} : { q }, o || {});
const rod = (id, c, q, loc) => Object.assign({ id, o: 'rod', cod: c, loc: loc || { t: 'ero', km0: 743.4 } }, q === undefined ? {} : { q });

eq(M.CODS.slice().sort(), ['12', '13', '15C', '15D', '15E', '17A', '17B', '17C', '17D', '17E']);
for (const c of M.CODS) { ok(M.P[c].gav.length || M.P[c].cons); for (const k of M.P[c].tx) ok(M.TX[k + c] || M.TX[k] || M.TX[k + '15'], c + ' ' + k); }
// o nome do relatório: cabe no banco (a chave de med_sup_pdf) e não muda
const okId = i => /^[0-9A-Za-z_-]{1,24}$/.test(i);
eq(M.idDe('15E', ct('aaaa', '15E')), '15E-315');
for (const c of ['ct-315', 'ct-061', 'ct-oaesp', 'ct-rio', 'ct-x9', 'ct-um-nome-muito-comprido-de-contrato', 'ct-ação']) { const i = M.idDe('17E', { o: 'ct', ct: c }); ok(okId(i), c + ' ' + i); eq(i, M.idDe('17E', { o: 'ct', ct: c })); }
ok(okId(M.idDe('17C', rod('demanda-comprida-01', '17C')))); ok(M.idDe('17C', rod('aaaa', '17C')) !== M.idDe('17C', rod('aaab', '17C')), 'dois locais, dois relatórios');
ok(M.idDe('17C', { o: 'ct', ct: 'ct-rio' }).indexOf('17C-x') === 0, 'contrato que começa com r não se confunde com local');
// os relatórios da medição
eq(M.regs(undefined), []); eq(M.regs([ct('aaaa', '15E')]), [], 'sem quantidade não entra');
eq(M.regs([ct('aaaa', '15E', 0)]).length, 1, '0 sai sem ser medido'); eq(M.regs([ct('aaaa', '16', 1)]), [], 'produto sem montador');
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
const V = { ped: {}, pt: {}, tx: {}, fora: {}, emp: {} };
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
  // ---- v468: P13, P17B e P17D
  for (const [a, b] of [['22.212,75', 22212.75], ['22212,75', 22212.75], ['22212.75', 22212.75], ['1.500', 1500], ['R$ 88.096,83', 88096.83], ['12', 12], [7.5, 7.5], ['0,5 m²', 0.5]]) eq(M.numBr(a), b, String(a));
  for (const a of ['', 'abc', '1,2,3', '1.2.3', '12,', ',5', '1.23,4', null, '-3', '1e5']) ok(isNaN(M.numBr(a)), String(a));
  eq(M.limpa({ tp: 'xx', nm: ' a ', junto: true, mok: '1|2|3', emp: { p1: ' E ', v1: '10,5', v2: -1, nfv: 'x', nfd: '1/2', lixo: 1 }, pt: { P1: { ar: '22.212,75' }, P2: { ar: 0 } } }), { ped: {}, pt: { P1: { sol: '', am: '', ar: 22212.75, fora: {}, fotos: [] }, P2: { sol: '', am: '', ar: null, fora: {}, fotos: [] } }, tx: {}, fora: {}, nm: 'a', emp: { p1: 'E', v1: 10.5 } });
  const semPdf = { sit: () => ({ ok: false, envia: 1, key: 'k' }) }, ent = { ped: { ent: '2026-09-20' } }, novo = (cod, q, m, o, dx) => { const i = M.idDe(cod, ct('aaaa', cod)), ms = { [iso]: { mont: { [i]: Object.assign({}, ent, cod === '13' ? { emp: { p1: 'Empresa' } } : {}, m) } } }; return { i, ms, w: mk([ct('aaaa', cod, q, Object.assign({ pts: ['P1', 'P2'], puxa: ['dados', 'mapa', 'fotos'] }, dx || {}))], ms, iso, null, o) }; };
  const h1 = (w, i) => w.T.corpo(w.T.blocos(i, iso), { n: 50, iso }).filter(x => x.t === 'h1').map(x => x.x), anx = (w, i) => w.T.corpo(w.T.blocos(i, iso), { n: 50, iso }).filter(x => x.t === 'anexo').map(x => x.tp);
  // P17B: a área é a soma dos locais e tem de bater com a quantidade
  { const { i, ms, w } = novo('17B', 300, { tx: { le: { t: 'a' }, me: { t: 'a' } } }); eq(w.bl(i, 'mtmed').rot, 'faltam 2'); eq(w.mao(i), ['a área levantada (m²): Ponto 01, Ponto 02']);
    w.poe(i, 'pt|P1|ar', '100,5'); w.poe(i, 'pt|P2|ar', 'abc'); await w.bt('mont-ok', i); ok(w.T.mudei(), 'número errado não grava'); eq(ms[iso].mont[i].pt, undefined);
    w.poe(i, 'pt|P2|ar', '199,5'); await w.bt('mont-ok', i); eq(ms[iso].mont[i].pt.P1.ar, 100.5, 'grava número'); ok(!w.T.mudei()); eq(w.mao(i), []); eq(w.bl(i, 'mtmed').rot, 'automático');
    w.poe(i, 'pt|P1|ar', '100,50'); ok(!w.T.mudei(), 'o mesmo número escrito de outro jeito não é mudança');
    w.poe(i, 'pt|P2|ar', '250'); await w.bt('mont-ok', i); eq(w.bl(i, 'mtmed').rot, 'conferir'); eq(w.mao(i).length, 1); await w.bt('mont-medcerto', i, '350.5|300'); eq(w.mao(i), [], 'conferido'); ok(JSON.stringify(w.T.corpo(w.T.blocos(i, iso), { n: 50, iso })).includes('Nesta medição são cobrados 300 m² dos 350,5 m² levantados.'));
    w.poe(i, 'pt|P2|ar', '260'); await w.bt('mont-ok', i); eq(w.mao(i).length, 1, 'mudou a área: confere de novo'); }
  { const { i, w } = novo('17B', 300, { tx: { le: { t: 'a' }, me: { t: 'a' } } }, null, { pts: ['P1'] }); eq(w.mao(i), [], 'um local só: a área é a quantidade da medição'); eq(w.T._t.medida(w.T._t.ctx(i, iso)).l[0].v, 300); }
  { const { i, w } = novo('17B', 0, {}, null, { pts: ['P1'] }); eq(w.bl(i, 'mtmed').rot, 'falta 1', 'sem medir: a área é digitada'); }
  // gaveta opcional não falta; um PDF só com todos os pontos
  { const { i, w } = novo('17B', 300, {}, semPdf), g = w.bl(i, 'mtp-P1'); eq(g.rot, 'falta 1'); eq(g.det, '0 de 1 PDF'); eq(anx(w, i), ['pp-pP1', 'pp-pP2']); await w.bt('mont-seg', i, '1', 'junto'); eq(anx(w, i), ['ppg']); eq(w.bl(i, 'mtp-P1').rot, 'completo'); eq(w.bl(i, 'mtd-ppg').rot, 'falta 1'); ok(/1 PDF falta/.test(w.T.sub(i, iso))); await w.bt('mont-seg', i, '', 'junto'); eq(anx(w, i), ['pp-pP1', 'pp-pP2']); }
  { const { i, w } = novo('17B', 300, {}); eq(anx(w, i), ['mm-pP1', 'tr-pP1', 'pp-pP1', 'mm-pP2', 'tr-pP2', 'pp-pP2'], 'com o PDF, o opcional entra no ponto dele'); }
  // P17D: os km dos locais (0,60 + 0,50) e a quantidade
  { const { i, w } = novo('17D', 1.1, { tx: { ca: { t: 'a' }, me: { t: 'a' }, co: { t: 'a' } } }); eq(w.bl(i, 'mtmed').rot, 'automático'); eq(w.mao(i), []); }
  { const { i, w } = novo('17D', 11, { tx: { ca: { t: 'a' }, me: { t: 'a' }, co: { t: 'a' } } }); eq(w.bl(i, 'mtmed').rot, 'conferir'); ok(/11 km\) é diferente da soma dos locais \(1,1 km/.test(w.mao(i)[0]), w.mao(i)[0]); }
  // P13: o que foi feito manda nos textos e no título; propostas e nota só lembram
  { const { i, ms, w } = novo('13', 0.03, {}, semPdf); eq(w.bl(i, 'mttp').rot, 'falta 1'); eq(w.bl(i, 'mtemp').rot, 'lembrete'); eq(w.bl(i, 'mtd-nf').rot, 'lembrete'); ok(w.mao(i).includes('o que foi feito: levantamento com drone, outro levantamento ou ensaio')); eq(anx(w, i), ['lv-pP1', 'lv-pP2'], 'a nota sem PDF não abre página'); ok(h1(w, i).includes('EMPRESA QUE FEZ O SERVIÇO'));
    await w.bt('mont-seg', i, 'dro', 'tp'); eq(w.T._t.txs(w.T._t.ctx(i, iso)), ['ap', 'me', 're']); ok(h1(w, i).includes('LEVANTAMENTO TOPOGRÁFICO E FOTOGRAMETRIA')); eq(w.mao(i).length, 2, 'os dois textos sugeridos pedem conferência'); await w.bt('mont-certo', i, 'me'); await w.bt('mont-certo', i, 're'); eq(w.mao(i), []);
    w.poe(i, 'emp|p1', 'Drone Ltda'); w.poe(i, 'emp|v1', '10.000,00'); w.poe(i, 'emp|p2', 'Outra'); w.poe(i, 'emp|v2', '9.000'); await w.bt('mont-ok', i); eq(ms[iso].mont[i].emp, { p1: 'Drone Ltda', v1: 10000, p2: 'Outra', v2: 9000 }); eq(w.T._t.empresa(w.T._t.ctx(i, iso)).maior, true); eq(w.T._t.empresa(w.T._t.ctx(i, iso)).falta, ['1 proposta', 'a nota fiscal']); eq(w.mao(i), [], 'não trava'); ok(h1(w, i).includes('EMPRESA E PROPOSTAS'));
    await w.bt('mont-seg', i, 'ens', 'tp'); eq(w.T._t.txs(w.T._t.ctx(i, iso)), ['ap', 'me', 're', 'co']); ok(h1(w, i).includes('ENSAIOS')); }
  // P13: as coordenadas saem do eixo do SNV; sem o eixo, o quadro simples
  { const eixo = { eixo: () => ({ linha: [[-53, -3, 870], [-54, -4, 880], [-55, -4, 890]], versao: 'V' }) }, { i, w } = novo('13', 0.03, { tp: 'ens' }, eixo), c = w.T._t.coord; eq(c(875), ['-3,500000', '-53,500000']); eq(c(870), ['-3,000000', '-53,000000']); eq(c(869.9), null); eq(c(891), null); eq(c(null), null); eq(novo('13', 0.03, {}).w.T._t.coord(875), null);
    const t = JSON.stringify(w.T.corpo(w.T.blocos(i, iso), { n: 50, iso })); ok(t.includes('(SNV V)')); ok(!JSON.stringify(novo('13', 0.03, {}).w.T.corpo(novo('13', 0.03, {}).w.T.blocos(i, iso), { n: 50, iso })).includes('eixo da rodovia')); }
  // trocar o tipo depois de escrever: os textos e o nome do outro tipo pedem conferência
  { const { i, ms, w } = novo('13', 1, {}, semPdf), X9 = () => w.T._t.tx(w.T._t.ctx(i, iso), 'me'); await w.bt('mont-seg', i, 'dro', 'tp'); w.poe(i, 'nm', 'Levantamento com VANT'); await w.bt('mont-ok', i); await w.bt('mont-certo', i, 'me'); await w.bt('mont-certo', i, 're'); eq(w.mao(i), []); eq(ms[iso].mont[i].tx.me.tp, 'dro');
    await w.bt('mont-seg', i, 'ens', 'tp'); eq(X9().st, 'conf'); eq(w.bl(i, 'mttp').rot, 'conferir'); const f = w.mao(i); eq(f.filter(x => /outro tipo de serviço/.test(x)).length, 3, JSON.stringify(f)); await w.bt('mont-certo', i, 'me'); eq(X9().st, 'ok'); await w.bt('mont-nmcerto', i); eq(w.bl(i, 'mttp').rot, 'preenchido');
    w.poe(i, 'tx|me', 'escrito como ensaio'); await w.bt('mont-seg', i, 'dro', 'tp'); await w.bt('mont-ok', i); eq(X9().st, 'conf', 'o rascunho leva o tipo de quando foi escrito'); eq(M.limpa({ nm: 'a', nmt: 'XX', tx: { a: { t: 'b', tp: 9 } } }).nmt, undefined); }
  // "Está certo" num rascunho de outro tipo: grava, tira o rascunho e fica pronto
  { const { i, ms, w } = novo('13', 1, { tp: 'ens', nm: 'x', nmt: 'ens' }, semPdf), X9 = k => w.T._t.tx(w.T._t.ctx(i, iso), k || 'me'); w.poe(i, 'tx|me', 'meu texto'); await w.bt('mont-seg', i, 'dro', 'tp'); eq(X9().st, 'conf'); await w.bt('mont-certo', i, 'me'); eq(X9().st, 'ok'); eq(ms[iso].mont[i].tx.me.tp, 'dro'); ok(!w.T.mudei(), 'não sobra rascunho');
    await w.bt('mont-semtx', i, 'me'); eq(X9().st, 'sem'); await w.bt('mont-seg', i, 'ens', 'tp'); ok(X9().st !== 'sem', 'deixado fora no drone volta a ser pedido no ensaio'); }
  // escrito antes de dizer o tipo: fica com o primeiro escolhido
  { const { i, ms, w } = novo('13', 1, {}, semPdf), X9 = () => w.T._t.tx(w.T._t.ctx(i, iso), 'me'); w.poe(i, 'tx|me', 'texto'); await w.bt('mont-ok', i); w.poe(i, 'nm', 'Com VANT'); await w.bt('mont-seg', i, 'dro', 'tp'); eq(X9().st, 'ok'); eq([ms[iso].mont[i].nm, ms[iso].mont[i].nmt, ms[iso].mont[i].tx.me.tp], ['Com VANT', 'dro', 'dro']); ok(!w.T.mudei());
    w.poe(i, 'nm', 'Outro VANT'); await w.bt('mont-seg', i, 'ens', 'tp'); eq(X9().st, 'conf'); eq(ms[iso].mont[i].nmt, 'dro', 'o nome em rascunho fica com o tipo de antes'); eq(w.bl(i, 'mttp').rot, 'conferir'); }
  // o aviso do PDF único aparece na caixa do próprio PDF
  { const { i, w } = novo('13', 1, { tp: 'dro', junto: 1, jp: 'P1' }); ok(/O PDF tem os 2 pontos/.test(w.T.caixa(i, 'mtd-lvg', iso))); await w.bt('mont-jcerto', i); ok(!/mudaram/.test(w.T.caixa(i, 'mtd-lvg', iso))); }
  // v469: sem a empresa que fez o serviço, marca amarela; as propostas e a nota só lembram
  { const { i, ms, w } = novo('13', 1, { emp: { v1: 10, p2: 'B', v2: 9 } }); eq(w.bl(i, 'mtemp').rot, 'falta 1'); eq(w.bl(i, 'mtemp').st, 'mao'); ok(w.mao(i).includes('a empresa que fez o serviço')); ok(h1(w, i).includes('EMPRESA E PROPOSTAS'));
    w.poe(i, 'emp|p1', 'Consórcio'); await w.bt('mont-ok', i); eq(ms[iso].mont[i].emp.p1, 'Consórcio'); eq(w.bl(i, 'mtemp').rot, 'lembrete'); ok(!w.mao(i).some(x => /empresa|proposta|nota/.test(x))); w.poe(i, 'emp|p1', ' '); await w.bt('mont-ok', i); eq(w.bl(i, 'mtemp').rot, 'falta 1', 'apagou: volta a faltar'); }
  { const { i, w } = novo('13', 1, { emp: { p1: 'Consórcio' } }), s = JSON.stringify(w.T.corpo(w.T.blocos(i, iso), { n: 50, iso })); ok(!/Propostas apresentadas|EMPRESA E PROPOSTAS/.test(s), 'sem proposta, sem tabela de propostas'); ok(s.includes('O serviço foi feito por Consórcio.')); }
  { const { i, w } = novo('13', 1, { emp: { p1: 'A', v1: 5 } }); ok(JSON.stringify(w.T.corpo(w.T.blocos(i, iso), { n: 50, iso })).includes('Propostas apresentadas')); }
  // cada demanda de P13 é um relatório, mesmo no mesmo contrato
  { const r = M.regs([ct('aaaa', '13', 1, { pts: ['P1'] }), ct('bbbb', '13', 1, { pts: ['P2'] })]); eq(r.length, 2); ok(r[0].id !== r[1].id && okId(r[0].id)); }
  // sem o nome, "outro levantamento" e "ensaio" não vão para a capa
  { const { i, w } = novo('13', 1, { tp: 'lev' }); ok(w.mao(i).includes('o nome do levantamento, que sai na capa')); eq(w.bl(i, 'mttp').rot, 'falta 1'); ok(!/Outro levantamento/.test(JSON.stringify(w.T.corpo(w.T.blocos(i, iso), { n: 50, iso })))); }
  // o PDF único e um ponto a mais na demanda
  { const { i, ms, w } = novo('13', 1, { tp: 'dro' }); await w.bt('mont-seg', i, '1', 'junto'); eq(ms[iso].mont[i].jp, 'P1,P2'); eq(w.bl(i, 'mtd-lvg').rot, 'enviado'); ms[iso].mont[i].jp = 'P1'; eq(w.bl(i, 'mtd-lvg').rot, 'conferir'); ok(w.mao(i).some(x => /os pontos da demanda mudaram/.test(x))); await w.bt('mont-jcerto', i); eq(w.bl(i, 'mtd-lvg').rot, 'enviado'); }
  // drone em ponte pede a identificação da obra, no local e no contrato de OAE
  { const { i, w } = novo('13', 1, { tp: 'dro' }), q = w.T._t.ctx(i, iso); eq(w.T._t.txs(q).includes('ob'), false); q.c = Object.assign({}, q.c, { tipo: 'oae' }); eq(w.T._t.txs(q).includes('ob'), true); }
  // P17D: local sem km inicial e final tem a extensão digitada; três casas
  { const { i, ms, w } = novo('17D', 1.125, {}, null, { pts: ['P3'] }); eq(w.bl(i, 'mtmed').rot, 'falta 1'); w.poe(i, 'pt|P3|ar', '1,125'); await w.bt('mont-ok', i); eq(ms[iso].mont[i].pt.P3.ar, 1.125); eq(w.bl(i, 'mtmed').rot, 'automático'); ok(JSON.stringify(w.T.corpo(w.T.blocos(i, iso), { n: 50, iso })).includes('1,125')); }
  // trecho em que o km do SNV não acompanha a pista: sem coordenada
  { const s = g => [{ codigo: 'a', kmIni: 870, kmFim: 890, comprimentoGeometria: g }], e = { eixo: () => ({ linha: [[-53, -3, 870], [-54, -4, 890]], versao: 'V' }) }; eq(novo('13', 1, {}, Object.assign({ snv: () => s(20.5) }, e)).w.T._t.coord(880), ['-3,500000', '-53,500000']); eq(novo('13', 1, {}, Object.assign({ snv: () => s(13) }, e)).w.T._t.coord(880), null); }
  eq(M.numBr('22.212,75 m2'), 22212.75); eq(M.limpa({ pt: { a: { fotos: [{ id: 'x', la: -3.5, lo: -53 }, { id: 'y', la: '1' }] } } }).pt.a.fotos.map(f => f.la), [-3.5, undefined]);
  // o texto do caso (resultados) não vem de outro mês; a metodologia vem, se for do mesmo tipo
  { const i = M.idDe('13', ct('aaaa', '13')), ms = { '2026-06-01': { mont: { [i]: { tp: 'ens', tx: { me: { t: 'normas de junho' }, re: { t: 'resultado de junho' } } } } }, [iso]: { mont: { [i]: { tp: 'ens' } } } }, w = mk([ct('aaaa', '13', 1, { pts: ['P1'] })], ms, iso), q = () => w.T._t.ctx(i, iso); eq(w.T._t.tx(q(), 'me').t, 'normas de junho'); eq(w.T._t.tx(q(), 're').st, 'falta'); ms[iso].mont[i].tp = 'dro'; ok(/^O levantamento foi feito com aeronave/.test(w.T._t.tx(q(), 'me').t)); }
  // ---- v470: P12, P15C, P15D e P17A
  { const q = t => { const o = M.quads(t); return [o.l.map(x => x.g || [x.c, x.d, x.u, x.q].join('|')), o.ruim]; }, T = (...c) => c.join('\t'), ruim = x => { const [l, r] = q(x); eq(l, [], x); eq(r.length, 1, x); };
    eq(q(['CÓDIGO\tDESCRIÇÃO\tUN\tQUANTIDADE', '1 - PRELIMINARES', T('5502985', 'Limpeza', 'm²', '1.250,00'), '', '"Solo-cimento"; m³; 12,5', T('', 'Tubo de 2"', 'm', '3')].join('\r\n')), [['1 - PRELIMINARES', '5502985|Limpeza|m²|1250', '|Solo-cimento|m³|12.5', '|Tubo de 2"|m|3'], []]); eq(M.quads(null), { l: [], n: 0, ruim: [] });
    for (const x of [T('Limpeza', 'm²', '1.250,00', '0,52'), T('', 'Limpeza', 'm²', '1.250,00', '0,52'), T('55', 'Limpeza', 'm²', '1.250,00', '0,52', '650'), T('1', 'SERVIÇOS PRELIMINARES', '10.000,00'), T('1', 'SERVIÇOS PRELIMINARES', '', '10.000,00'), T('5502985', 'Tubo de concreto', '12,00'), T('5502985', 'Tubo de concreto', '', '12,00'), T('55', 'Limpeza', 'm²', '#REF!'), T('55', 'Limpeza', 'm²'), 'Carga; transporte; m³; 10', '5; Carga; transporte; m³; 10', '12', 'a;b', T('55', 'Limpeza', 'm²', '', '0,52'), T('', 'Limpeza', 'm²', '', '0,52'), T('55', 'Limpeza', 'm²', '', '', '650'), T('5502985', 'Limpeza'), 'Tubo DN 600; classe PA-1; m; 12']) ruim(x);
    eq(q(T('', '"Escavação\ne carga"', 'm³', '7'))[0], ['|Escavação e carga|m³|7'], 'quebra dentro da célula'); eq(q(T('55', 'Carga; transporte', 'm³', '7'))[0], ['55|Carga; transporte|m³|7'], 'ponto e vírgula na descrição'); eq(q(T('55', 'Descrição e quantitativo da brita', 'm³', '7'))[0], ['55|Descrição e quantitativo da brita|m³|7'], 'não é cabeçalho');
    eq(q(T('55', 'Mescladas', '', '', 'm³', '7'))[0], ['55|Mescladas|m³|7']); eq(q(T('1', 'SERVIÇOS PRELIMINARES'))[0], ['1 - SERVIÇOS PRELIMINARES']); eq(q(T('CÓDIGO', 'DISCRIMINAÇÃO', 'UN', 'QUANT.') + '\n' + T('SERVIÇO', 'QTDE')), [[], []]); eq(q(T('"3/4', 'x', 'm', '1') + '\n' + T('5', 'Tubo 2"', 'm', '2'))[0].length, 2, 'aspas soltas não engolem linhas'); }
  const tudo = (w, i) => w.T.corpo(w.T.blocos(i, iso), { n: 50, iso }), txt9 = (w, i) => JSON.stringify(tudo(w, i));
  { const { i, ms, w } = novo('12', 1, {}, semPdf); eq(w.bl(i, 'mtped').rot, 'lembrete'); eq(w.bl(i, 'mtemp').rot, 'falta 1'); eq(w.bl(i, 'mtd-par').rot, 'falta 1'); eq(w.bl(i, 'mtd-cur').rot, 'lembrete'); eq(anx(w, i), ['par'], 'os currículos sem PDF não abrem página'); eq(w.mao(i), ['o nome do consultor que fez o parecer', 'o texto "Atividades do consultor"', 'o texto "Conclusões e recomendações"']);
    ok(!/nota fiscal/i.test(w.T.caixa(i, 'mtemp', iso)), 'o P12 não tem nota fiscal'); for (const [k, v] of [['emp|p1', 'Fulano'], ['emp|es', 'engenheiro, doutor'], ['emp|v1', '16.000,00'], ['emp|p2', 'Beltrano'], ['emp|v2', '15.000'], ['tx|at', 'visita'], ['tx|co', 'fim']]) w.poe(i, k, v); await w.bt('mont-ok', i); eq(w.mao(i), []); eq(ms[iso].mont[i].emp.es, 'engenheiro, doutor');
    ok(txt9(w, i).includes('O parecer foi elaborado por Fulano (engenheiro, doutor).')); ok(h1(w, i).includes('PROPOSTAS APRESENTADAS')); eq(w.T._t.empresa(w.T._t.ctx(i, iso)).falta, ['1 proposta']); eq(w.T._t.empresa(w.T._t.ctx(i, iso)).maior, true); }
  { const r = M.regs([ct('aaaa', '12', 1), ct('bbbb', '12', 1)]); eq(r.length, 2, 'cada parecer é um relatório'); ok(!JSON.stringify(novo('12', 1, { emp: { p1: 'A' } }).w.T.corpo(novo('12', 1, { emp: { p1: 'A' } }).w.T.blocos(novo('12', 1).i, iso), { n: 50, iso })).includes('PROPOSTAS APRESENTADAS')); }
  { const t9 = { sa: { t: 'a' }, ci: { t: 'a' }, pg: { t: 'a' }, es: { t: 'a' } }, pts = { P1: { sol: 'rip rap' }, P2: { sol: 'cortina' } }, { i, ms, w } = novo('15C', 1, { fase: 'bas', tx: t9, pt: pts }, semPdf); eq(w.bl(i, 'mtqd').rot, 'falta 1'); eq(w.mao(i), ['o quadro de quantidades']); eq(w.bl(i, 'mtd-orc').rot, 'opcional', 'no básico o orçamento não falta'); eq(anx(w, i), ['pl-pP1', 'pl-pP2', 'artp']);
    w.poe(i, 'qd', '55; Limpeza; m²; 10\nruim; x'); await w.bt('mont-ok', i); eq(w.bl(i, 'mtqd').rot, 'conferir'); eq(w.mao(i), ['conferir: 1 linha do quadro de quantidades que o site não conseguiu ler']); w.poe(i, 'qd', '55; Limpeza; m²; 10'); await w.bt('mont-ok', i); eq(w.mao(i), []); eq(w.bl(i, 'mtqd').det, '1 serviço'); ok(txt9(w, i).includes('"10,00"'));
    await w.bt('mont-seg', i, 'exe', 'fase'); eq(w.bl(i, 'mtd-orc').rot, 'falta 1', 'no executivo o orçamento falta'); ok(anx(w, i).includes('orc')); await w.bt('mont-fora', i, 'fora|orc'); ok(!anx(w, i).includes('orc')); await w.bt('mont-seg', i, '1', 'junto'); eq(anx(w, i), ['plg', 'artp']); eq(ms[iso].mont[i].qd, '55; Limpeza; m²; 10'); }
  // as especificações em PDF: o texto deixa de faltar; escrito, vão os dois
  { const { i, w } = novo('15C', 1, { fase: 'be' }), q = () => w.T._t.ctx(i, iso); eq(w.T._t.tx(q(), 'es').st, 'sem'); eq(w.T._t.tx(q(), 'es').pdf, 1); eq(anx(w, i), ['pl-pP1', 'pl-pP2', 'esp', 'qtp', 'orc', 'artp']); eq(w.bl(i, 'mtqd').rot, 'preenchido'); ok(!w.mao(i).some(x => /quantidades|Especificações/.test(x))); w.poe(i, 'tx|es', 'escrito'); await w.bt('mont-ok', i); eq(w.T._t.tx(q(), 'es').st, 'ok'); eq(tudo(w, i).filter(x => /^ESPECIFICAÇÕES/.test(x.x)).map(x => x.t + x.x), ['h1ESPECIFICAÇÕES DE SERVIÇO A SER EXECUTADO', 'h2ESPECIFICAÇÕES COMPLEMENTARES']); await w.bt('mont-fora', i, 'fora|esp'); eq(anx(w, i).includes('esp'), false); }
  { const { i, w } = novo('15D', 1, { fase: 'bas', tx: { sa: { t: 'a' }, ci: { t: 'a' } }, pt: { P1: { sol: 'a' }, P2: { sol: 'b' } } }, semPdf); eq(w.mao(i), []); eq(w.bl(i, 'mtqd').rot, 'opcional'); eq(anx(w, i), ['mem-pP1', 'mem-pP2', 'artp']); ok(!h1(w, i).includes('QUANTIDADES')); }
  { const eixo = { eixo: () => ({ linha: [[-53, -3, 870], [-54, -4, 890]], versao: 'V' }) }, { i, w } = novo('17A', 1, { tx: { cl: { t: 'a' }, me: { t: 'a' } } }, Object.assign({}, semPdf, eixo)); eq(w.mao(i), ['a vazão e obra indicada: Ponto 01, Ponto 02']); eq(anx(w, i), ['est-pP1', 'est-pP2']); const t = txt9(w, i); ok(/LATITUDE/.test(t) && /VAZÃO E OBRA INDICADA/.test(t) && !/EXT\. \(KM\)/.test(t)); ok(t.includes('(SNV V)'));
    w.poe(i, 'pt|P1|sol', '29,54 m³/s'); w.poe(i, 'pt|P2|sol', 'x'); await w.bt('mont-ok', i); eq(w.mao(i), []); }
  // a vazão é do estudo: não vem de outro relatório nem de outro mês; o clima vem de outro mês, para conferir
  { const i = '17A-315', ms = { '2026-06-01': { mont: { [i]: { tx: { cl: { t: 'chuva de junho' } }, pt: { P1: { sol: 'velha' } } } } }, [iso]: { mont: { '15E-315': { pt: { P1: { sol: 'greide' } } } } } }, w = mk([ct('aaaa', '17A', 1, { pts: ['P1'] })], ms, iso), q = w.T._t.ctx(i, iso); eq(w.T._t.sol(q, q.pts[0]).t, ''); eq(w.T._t.tx(q, 'cl'), { t: 'chuva de junho', st: 'conf', de: 'o de 2026-06' }); }
  // e a vazão não vira a solução do projeto do mesmo ponto, no mês nem de outro mês
  for (const c of ['15C', '15D', '15E', '17E']) for (const m0 of [iso, '2026-06-01']) { const ms = { [m0]: { mont: { '17A-315': { pt: { P1: { sol: '29,54 m³/s' } } } } } }, w = mk([ct('aaaa', c, 1, { pts: ['P1'] })], ms, iso), q = w.T._t.ctx(c + '-315', iso); eq(w.T._t.sol(q, q.pts[0]).t, '', c + m0); }
  // texto e quadro grandes: avisa e não corta
  { const { i, ms, w } = novo('15C', 1, {}, semPdf), q0 = Array.from({ length: 215 }, (_, k) => '55\tServiço ' + 'x'.repeat(100) + k + '\tm²\t1.250,00').join('\n'), t0 = 'a'.repeat(12000); w.poe(i, 'qd', q0); w.poe(i, 'tx|es', t0); await w.bt('mont-ok', i); eq(ms[iso].mont[i].qd.length, q0.length); eq(ms[iso].mont[i].tx.es.t.length, 12000); eq(w.T._t.quant(w.T._t.ctx(i, iso)).n, 215);
    w.poe(i, 'qd', q0 + q0.repeat(3)); await w.bt('mont-ok', i); ok(w.T.mudei(), 'grande demais: não grava'); eq(ms[iso].mont[i].qd.length, q0.length); eq(w.T._t.ctx(i, iso).m.qd.length, q0.length * 4, 'e fica inteiro na tela'); }
  for (const c of ['15C', '15D']) { const { i, w } = novo(c, 1, { qd: '1 - SERVIÇOS\n5502985 Limpeza m² 10,00' }, semPdf), o = w.T._t.quant(w.T._t.ctx(i, iso)); eq([o.n, o.st], [0, 'falta'], c + ' colado de PDF'); ok(/só achou títulos/.test(w.T.caixa(i, 'mtqd', iso))); ok(w.mao(i).some(x => /quadro de quantidades/.test(x))); }
  { const { i, w } = novo('15C', 1, {}); ok(/Um PDF só com todos/.test(w.T.caixa(i, 'mtsol', iso)), 'a escolha do PDF único'); }
  // da rodovia, com o relatório da empresa puxado: o parecer, o estudo e o da projetista já são ele
  for (const c of ['12', '15D', '17A']) { const d = rod('aaaa', c, 1, { t: 'oac', km0: 743.4 }); d.fez = 'emp'; d.puxa = ['dados', 'rel']; const i = M.idDe(c, d), w = mk([d], { [iso]: { mont: { [i]: {} } } }, iso, null, semPdf); ok(!anx(w, i).includes('rel'), c); ok(w.T.caixa(i, 'mtp-L', iso)); for (const g of w.T.blocos(i, iso)) for (const b of g.bl) ok(typeof w.T.caixa(i, b.k, iso) === 'string', c + b.k); }
  console.log('montador: ' + n + ' conferências, 0 erros');
})().catch(e => { console.error(e); process.exit(1); });
