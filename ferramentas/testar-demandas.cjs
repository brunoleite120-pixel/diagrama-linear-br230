// v464: as regras das demandas do mês (sup-demandas.js), sem navegador. Uso: node ferramentas/testar-demandas.cjs
const fs = require('fs'), path = require('path'), assert = require('assert');
global.window = {};
new Function('window', fs.readFileSync(path.join(__dirname, '..', 'sup-demandas.js'), 'utf8'))(global.window);
const D = window.SupDem; let n = 0;
const eq = (a, b, m) => { assert.deepStrictEqual(a, b, m); n++; }, ok = (a, m) => { assert.ok(a, m); n++; };
const cod = d => { const m = /^PRODUTO\s*0?(\d+)\s*-?\s*([A-K])?(?![A-Za-zÀ-ú])/i.exec(String(d).trim()); return m ? (m[1].length < 2 ? '0' + m[1] : m[1]) + (m[2] || '').toUpperCase() : ''; };
const its = [{ l: 33, d: 'PRODUTO 15 - E PROJETO', qc: 10, m: 0.5 }, { l: 124, d: 'PRODUTO 15E - 2ª ADEQUAÇÃO', qc: 3, m: 0 }, { l: 24, d: 'PRODUTO 14 - A', qc: 5, m: 5 }, { l: 115, d: 'PRODUTO 14A', qc: 4, m: 1 }, { l: 40, d: 'PRODUTO 17C', qc: 2, m: 2 }, { l: 41, d: 'PRODUTO 17C', qc: 2, m: 0 }];
const H = { cod, l14: 115 };
const ct = (id, c, q, o) => Object.assign({ id, o: 'ct', cod: c, ct: 'ct-314' }, q === undefined ? {} : { q }, o || {});
const rod = (id, c, q, loc) => Object.assign({ id, o: 'rod', cod: c, loc: loc || { t: 'ero', km0: 700 } }, q === undefined ? {} : { q });

eq(D.CODS.length, 34); ok(D.FICHA.every(c => D.NOMES[c])); ok(D.CODS.every(c => D.MEDE[c]), 'todo produto diz como se mede');
// limpa: formato
eq(D.limpa(null), null); eq(D.limpa([]), null); eq(D.limpa({ a: 1 }), null);
eq(D.limpa([null, 3, { id: 'aaaa' }, ct('aaaa', '99', 1), ct('a!aa', '15E', 1), ct('aaaa', 'constructor', 1)]), null);
eq(D.limpa([ct('aaaa', '14E', 1)]), null, 'os P14C, D e E não moram aqui');
eq(D.limpa([ct('aaaa', '15E', 1, { ct: 'ct-393' })]), null); eq(D.limpa([ct('aaaa', '15E', 1, { ct: 'ct-<b>' })]), null);
eq(D.limpa([rod('aaaa', '13', 1, { t: 'xx', nome: 'a' })]), null); eq(D.limpa([rod('aaaa', '13', 1, { t: 'oae' })]), null, 'sem nome e sem km não é local');
eq(D.limpa([ct('aaaa', '15E', 1), ct('aaaa', '17C', 1)]).length, 1, 'id repetido');
for (const q of [NaN, Infinity, -1, '1', null, 1e9]) eq('q' in D.limpa([ct('aaaa', '15E', q)])[0], false);
eq(D.limpa([ct('aaaa', '15E', 0)])[0].q, 0, '0 é número: sai sem ser medido');
eq(D.limpa([ct('aaaa', '15E', 0.1 + 0.2)])[0].q, 0.3);
eq(D.limpa(Array.from({ length: 120 }, (_, i) => ct('id' + (1000 + i), '15E', 1))).length, 80);
eq(D.limpa([ct('aaaa', '15E', 1, { puxa: ['pts', 'dados', 'xx', 'dados'], fez: 'x', lixo: 1, pts: ['P1', 'P1', 5, '<i>'] })])[0], { id: 'aaaa', o: 'ct', cod: '15E', ct: 'ct-314', pts: ['P1'], q: 1, puxa: ['dados', 'pts'] });
{ const a = D.limpa([ct('aaaa', '15E', 1, { tx: ' x ', pediu: 'y' }), rod('bbbb', '13'), { id: 'cccc', cod: '14E', ct: 'ct-061', nao: 1 }]); eq(D.limpa(JSON.parse(JSON.stringify(a))), a, 'limpar duas vezes dá o mesmo'); }
// comparação
eq(D.sig([ct('aaaa', '15E', 1), ct('bbbb', '17C', 1)]), D.sig([{ q: 1, ct: 'ct-314', cod: '17C', o: 'ct', id: 'bbbb' }, ct('aaaa', '15E', 1)]));
ok(D.sig([ct('aaaa', '15E', 1)]) !== D.sig([ct('aaaa', '15E', 2)])); ok(D.sig([ct('aaaa', '15E')]) !== D.sig([ct('aaaa', '15E', 0)])); eq(D.sig(undefined), '');
// conta
eq(D.mapa(its, [ct('aaaa', '15E')], H), null, 'sem número não entra na conta');
eq(D.mapa(its, [ct('aaaa', '15E', 0.6), ct('bbbb', '15E', 0.4, { ct: 'ct-315' })], H), { por: { 33: 1 }, cod: { '15E': 1 }, sem: [] });
eq(D.mapa(its, [ct('aaaa', '15E', 0.6), ct('bbbb', '15E', 0.4, { l: 124 })], H).por, { 33: 0.6, 124: 0.4 });
eq(D.mapa(its, [ct('aaaa', '15E', 1, { l: 9999 })], H).por, { 33: 1 }, 'item que não existe mais: o primeiro com saldo');
eq(D.mapa(its, [ct('aaaa', '17C', 1)], H).por, { 41: 1 }, 'pula o item sem saldo');
eq(D.mapa(its, [rod('aaaa', '14A', 1)], H).por, { 115: 1 }, 'a vistoria cai no item das pontes'); eq(D.mapa(its, [rod('aaaa', '14A', 1)].map(x => Object.assign(x, { l: 24 })), H).por, { 115: 1 });
eq(D.mapa(its, [ct('aaaa', '16', 1)], H), { por: {}, cod: { '16': 1 }, sem: ['16'] });
eq(D.mapa(its, [ct('aaaa', '15E', 0)], H), { por: { 33: 0 }, cod: { '15E': 1 }, sem: [] });
eq(D.manda([ct('aaaa', '15E'), ct('bbbb', '17C', 0)]), { '17C': 1 });
{ const x = [{ id: 'cccc', cod: '15E', ct: 'ct-061', nao: 1 }, ct('aaaa', '15E')]; ok(D.fora(x, 'ct-061', '15E')); ok(!D.fora(x, 'ct-061', '17C')); eq(D.casos(x).length, 1); eq(D.semNumero(x).length, 1); eq(D.vale(x).length, 0); }
// ficha
eq(D.listaFicha('15E,17C,15E,xx,'), ['15E', '17C']); eq(D.listaFicha('14C,14E'), ['14C']); eq(D.listaFicha(null), []);
eq(D.sugereFicha({ tipo: 'conserva', superficie: 'pavimentada' }).mes, ['01', '02', '05A', '08A']); eq(D.sugereFicha({ tipo: 'conserva' }).mes, ['01', '02', '05B', '08B']);
eq(D.sugereFicha({ objeto: 'Construção de muro de contenção' }).dem, ['14C']); eq(D.sugereFicha({ objeto: 'Obra' }, '14D').dem, ['14D']); eq(D.sugereFicha(null), null);
const NUNCA = ['14B', '15A', '15B', '15F', '15G', '15H', '16', '18E', '18F', '18G', '18H', '18I', '18J', '18K'];
// sugestão: a inspeção subaquática depende de quem fez
eq(D.sugere({ o: 'rod', lt: 'oae', f: 'lev' }), null); eq(D.sugere({ o: 'rod', lt: 'oae', f: 'lev', fez: 'emp' }).cod, '13'); eq(D.sugere({ o: 'rod', lt: 'oae', f: 'lev', fez: 'nos' }).cod, '14A');
eq(D.sugere({ o: 'ct', f: 'obra' }, 'conserva').cod, '14E'); eq(D.sugere({ o: 'ct', f: 'proj' }, '14E').cod, '15E'); eq(D.sugere({ o: 'ct', f: 'topo', pts: 1 }, 'conserva').cod, '17C'); eq(D.sugere({ o: 'ct', f: 'topo', pts: 0 }, 'conserva').cod, '17B');
for (const o of ['ct', 'rod']) for (const f of D.FEITO) for (const lt of D.LOCAL) for (const tc of ['pas', 'rdc', 'sinal', 'conserva', 'oae', '14C', '14D', '14E']) for (const fez of ['nos', 'emp']) { for (const pts of [0, 1]) { const r = D.sugere({ o, f: f[0], lt: lt[0], fez, pts }, tc); ok(r && r.por && (r.cod === '' || D.NOMES[r.cod]), [o, f[0], lt[0], tc].join()); ok(NUNCA.indexOf(r.cod) < 0, 'nunca medido não se sugere: ' + r.cod + ' ' + [o, f[0], lt[0], tc, pts].join()); } }
// v466: por que não sugere; como se mede (Termo de Referência)
eq(D.sugere({ o: 'ct', f: 'obra' }, 'pas').cod, ''); eq(D.sugere({ o: 'ct', f: 'proj', pts: 0 }, 'conserva').cod, ''); ok(/suprimir em 2022/.test(D.sugere({ o: 'ct', f: 'proj', pts: 0 }, 'conserva').por)); eq(D.sugere({ o: 'ct', f: 'proj', pts: 2 }, 'conserva').cod, '15E'); eq(D.sugere({ o: 'rod', lt: 'tre', f: 'proj', fez: 'emp' }).cod, ''); eq(D.sugere({ o: 'ct', f: 'proj' }, 'oae').cod, '');
eq(D.sugereFicha({ objeto: 'Construção de passarela' }), null); ok(/por km/.test(D.MEDE['15I']) && /por km/.test(D.MEDE['15J']) && /metro/.test(D.MEDE['18A']) && /60%/.test(D.MEDE['15G'])); ok(Object.keys(D.CUIDA).every(c => D.NOMES[c] && NUNCA.indexOf(c) >= 0));
console.log('demandas: ' + n + ' conferências, tudo certo');
