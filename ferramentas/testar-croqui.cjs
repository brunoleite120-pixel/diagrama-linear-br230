// v473: o croqui dos pontos e a conta do que mudou nas notas, sem navegador. Uso: node ferramentas/testar-croqui.cjs
const fs = require('fs'), path = require('path'), assert = require('assert'), R = path.join(__dirname, '..');
global.window = {}; for (const f of ['snv-br230.js', 'sup-croqui.js', 'sup-notas.js']) new Function('window', fs.readFileSync(path.join(R, f), 'utf8'))(global.window);
const C = window.SupCroqui, N = window.SupNotas, snv = window.SNV_BR230.segmentos; let n = 0; const eq = (a, b, m) => { assert.deepStrictEqual(a, b, m); n++; }, ok = (a, m) => { assert.ok(a, m); n++; };
const P = l => l.map((x, i) => ({ nome: 'P' + (i + 1), kmIni: x[0], kmFim: x[1] })), tx = s => [...s.matchAll(/<text x="([\d.]+)" y="([\d.]+)" font-size="14"[^>]*>([^<]*)</g)].map(m => [+m[1], +m[2], m[3]]);
const L314 = [[748.41, 750.41], [758.04, 758.54], [761.83, 762.83], [765.53, 767.53], [766.78, 767.53], [772.14, 775.14], [782.17, 783.17], [793.48, 794.48], [794.5, 795.5], [801.2, 802.2], [805.87, 806.87], [812.79, 813.79], [822.06, 823.26], [824.99, 827.99], [829.49, 831.49], [837.64, 838.14], [835.67, 835.92], [842.07, 843.07]];
const a = C.desenha({ num: '02 00314/2026', ki: 743.8, kf: 848.8, pontos: P(L314), snv }); eq(a.n, 18); eq(a.ext.toFixed(2), '23.20'); ok(/18 pontos · 23,20 km/.test(a.svg)); ok(/URUARÁ\/PA/.test(a.svg) && /MEDICILÂNDIA\/PA/.test(a.svg) && /PLACAS\/PA/.test(a.svg)); ok(/Revestimento primário/.test(a.svg) && !/Pavimentado/.test(a.svg));
// os nomes nunca ficam um em cima do outro, com 18 e 30 pontos
const livre = s => { const t = tx(s); return t.every((p, i) => t.every((q, j) => j <= i || Math.abs(p[1] - q[1]) > 13 || Math.abs(p[0] - q[0]) >= 20)); };
ok(livre(a.svg)); ok(livre(C.desenha({ ki: 700, kf: 860, pontos: P(Array.from({ length: 30 }, (_, i) => [703 + i * 5, 704 + i * 5])), snv }).svg));
// cada ponto cai no km dele
const T = C._t.trecho(C._t.validos(P(L314)), 743.8, 848.8, [['Uruará', 848.8]]); ok(T[0] === 743.8 && T[1] > 848.8);
// sem km, sem ponto, km trocado, nome com marca
eq(C.desenha({ pontos: [], snv }), null); eq(C.desenha({ pontos: [{ nome: 'P1' }], snv }), null); eq(C.desenha({ pontos: [{ nome: 'P1' }, { nome: 'P2', kmIni: 800 }], snv }).fora, 1); eq(C._t.validos([{ kmIni: 810, kmFim: 800 }])[0].a, 800); ok(!/<b>/.test(C.desenha({ pontos: [{ nome: '<b>x', kmIni: 800, kmFim: 801 }], snv }).svg));
ok(/Pavimentado/.test(C.desenha({ ki: 399.6, kf: 455, pontos: P([[399.6, 399.6], [455, 455]]), snv }).svg)); ok(!/Sem dado/.test(C.desenha({ ki: 997.6, kf: 998.1, pontos: P([[997.6, 998.1]]), snv }).svg)); ok(/km Atualizado/.test(C.desenha({ pontos: P([[700, 701]]), snv, nota: 'km Atualizado (SNV x)' }).svg));
// revisão da v473: ponto junto da cidade, ponto fora do trecho, nome comprido ou com emoji, e 2.000 sorteios sem nome em cima de nome
const j = C.desenha({ ki: 848.8, kf: 999.8, pontos: P([[989, 990], [996.6, 997.6], [998.2, 998.6]]), snv }); ok(livre(j.svg)); eq(j.longe, []);
eq(C.desenha({ ki: 743.8, kf: 848.8, pontos: P([[750, 751], [7484, 7485]]), snv }).longe, ['P2']); eq(C._t.validos([{ nome: 'Ponto crítico 01 - km 750', kmIni: 750 }])[0].nome, 'Ponto crítico 01…'); ok(!/[\ud800-\udfff\u0000]/.test(C.desenha({ pontos: [{ nome: 'P1\u0000 😀', kmIni: 750 }], snv }).svg));
let se = 7; const rnd = () => (se = (se * 16807) % 2147483647) / 2147483647, tudo = s => [...s.matchAll(/<text x="([\d.]+)" y="([\d.]+)" font-size="(\d+)"(?: font-weight="700")? text-anchor="middle">([^<]*)</g)].map(m => ({ x: +m[1], y: +m[2], w: m[4].length * m[3] * 0.33, h: +m[3] * 0.8, t: m[4] })).filter(q => q.y > 60 && q.y < 390);
for (let q = 0; q < 2000; q++) { const ki = 310 + rnd() * 560, kf = ki + 20 + rnd() * 180, l = Array.from({ length: 1 + Math.floor(rnd() * 14) }, () => { const a = ki + rnd() * (kf - ki); return [a, a + rnd() * 2]; }), T9 = tudo(C.desenha({ ki, kf, pontos: P(l), snv }).svg); T9.forEach((p, i) => T9.forEach((z, k) => { if (k > i && Math.abs(p.x - z.x) < p.w + z.w && p.y - p.h < z.y && z.y - z.h < p.y) assert.fail(p.t + ' em cima de ' + z.t + ' ' + ki + ' ' + kf); })); }
n++;
eq(a.apertado, 0); ok(C.desenha({ ki: 750, kf: 850, pontos: Array.from({ length: 12 }, (_, i) => ({ nome: 'Ponto crítico ' + (10 + i), kmIni: 800 + i * 0.6 })), snv }).apertado > 0);
// notas: quantas respostas do check list mudaram
eq(N.difCk({ itens: { 1: 's', 2: 'n' } }, { itens: { 1: 's', 2: 's', 3: 'n' } }), 2); eq(N.difCk({ itens: {} }, null), null); eq(N.difCk({ itens: { 1: '' } }, { itens: {} }), 0);
console.log(n + ' conferências, 0 falhas');
