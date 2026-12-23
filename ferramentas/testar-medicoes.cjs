/* Testes locais, sem banco, navegador ou dependências. Executar: node ferramentas/testar-medicoes.cjs
 * Usa os JSONs de ../dados quando disponíveis, além dos casos pequenos abaixo.
 * O DOM mínimo exercita o HTML e os eventos; não substitui inspeção visual no navegador.
 */
'use strict';
var assert = require('node:assert/strict');
var fs = require('node:fs');
var path = require('node:path');
var vm = require('node:vm');
var cp = require('node:child_process');
var raiz = path.resolve(__dirname, '..'), testes = 0;
function ok(x, msg) { assert.ok(x, msg); testes++; }
function igual(a, b, msg) { assert.deepEqual(a, b, msg); testes++; }
function copia(x) { return JSON.parse(JSON.stringify(x)); }
function escape(s) { return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
function dinheiro(n) { return 'R$ ' + Number(n).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 }); }
function texto(h) { return h.replace(/<[^>]*>/g, ''); }
// o "hoje" do teste é 20/10/2026; com argumentos vale a data pedida (antes a data pedida era ignorada e todo prazo dava "vence hoje")
function dataFixa() { return arguments.length ? new (Function.prototype.bind.apply(Date, [null].concat([].slice.call(arguments))))() : new Date(2026, 9, 20); }
dataFixa.now = function () { return new Date(2026, 9, 20).getTime(); }; dataFixa.UTC = Date.UTC; dataFixa.parse = Date.parse;
function elemento() {
  return { innerHTML: '', hidden: false, style: { setProperty: function () {} }, dataset: {}, events: {},
    classList: { toggle: function () {}, contains: function () { return false; }, add: function () {}, remove: function () {} },
    addEventListener: function (k, fn) { this.events[k] = fn; },
    querySelector: function () { return null; }, querySelectorAll: function () { return []; },
    contains: function () { return true; }, setAttribute: function () {}, removeAttribute: function () {},
    hasAttribute: function () { return false; }, focus: function () {}, getBoundingClientRect: function () { return { top: 0 }; }
  };
}
function dom() {
  var els = {}, doc = { activeElement: null, addEventListener: function () {}, body: elemento(), documentElement: elemento(), querySelector: function () { return null; }, querySelectorAll: function () { return []; },
    getElementById: function (id) { if (id === 'pgNav') return null; if (!els[id]) els[id] = elemento(); return els[id]; },
    createElement: function () { return { getContext: function () { return { measureText: function (t) { return { width: String(t).length * 5 }; } }; } }; }
  };
  return { document: doc, els: els };
}
function appBanco() {
  return { analise: function () { return Promise.resolve(null); } };
}
function motor(source) {
  var d = dom(), store = {}, loc = { hash: '', pathname: '/', search: '' }, banco = appBanco();
  var storage = { getItem: function (k) { return store[k] || null; }, setItem: function (k, v) { store[k] = v; }, removeItem: function (k) { delete store[k]; } };
  var w = { Banco: banco, scrollTo: function () {}, addEventListener: function () {}, matchMedia: function () { return { matches: false }; }, VisaoGeral: function () { return { render: function () {} }; } };
  var ctx = { window: w, document: d.document, localStorage: storage, sessionStorage: storage, location: loc,
    history: { state: null, replaceState: function (_, t, u) { loc.hash = u.indexOf('#') >= 0 ? u.slice(u.indexOf('#')) : ''; } },
    navigator: {}, console: console, Intl: Intl, Promise: Promise, Date: Date, setTimeout: setTimeout, clearTimeout: clearTimeout };
  vm.createContext(ctx);
  vm.runInContext(fs.readFileSync(path.join(raiz, 'medicoes.js'), 'utf8'), ctx);
  // Expõe as funções privadas só nesta cópia em memória; não altera o app nem a API publicada.
  var seam = "  window.Teste = { configurar: function (cts, dados, papel, acesso) { state = normalize(clone({contracts: cts, activeId: cts[0] && cts[0].id})); banco.on = true; banco.login = papel ? {codigo:'tk_teste', papel:papel} : null; banco.acesso = acesso || null; analise = {dados:dados || {}, estado:{}}; Object.keys(analise.dados).forEach(function (id) { analise.estado[id] = 'ok'; }); visaoOn = true; }, papel: function (p, a) { banco.login = p ? {codigo:'tk_teste',papel:p} : null; banco.acesso = a || null; podarAnalise(); }, parte:parte, anOf:anOf, anCalc:anCalc, carregar:carregarAnalise, abrir: typeof abrirMedicoes === 'function' ? abrirMedicoes : function(){}, render:renderAll, sair: function(){setVisao(false);renderAll();}, visao: function(){setVisao(true);renderAll();}, folhas:function(id){return renderSheets(contractById(id));}, dados:function(){return analise.dados;}, resetEstado: function(id){delete analise.estado[id];}, estado: function(id){return analise.estado[id];} }; renderEditor = function(){}; renderPreview = function(){}; save = function(){};\n";
  // o app.js termina com "function comeca() {" e o init dentro dela (v453; antes, "if (init() !== false) {" e "init();"): a costura entra antes e o init não roda
  source = source.replace(/^  init\(\);\r?\n/m, seam).replace(/^  if \(init\(\) !== false\) \{\r?\n/m, seam + '  if (false) {\n').replace(/^  function comeca\(\) \{\r?\n    if \(init\(\) === false\) return;\r?\n/m, seam + '  function comeca() {\n    return;\n');
  vm.runInContext(source, ctx);
  return { api: w.Teste, w: w, doc: d.document, els: d.els, banco: banco, loc: loc };
}
function cto(id, tipo) { return { id: id, numero: id + '/2026', tipo: tipo || 'conserva', kmIni: 1, kmFim: 5, lote: 'Lote 01', pontos: [], valores: [], prazos: [] }; }
function analise(ms) { return { tipo: 'conserva', medicoes: ms, servicos: [{ id: 'a', cod: '50821', nome: 'Base solo-brita', un: 'm3', g: 'revprim' }], porMedicao: {}, pontes: {}, alertas: [], cobertura: {} }; }
function med(n, ref, v, e) { return { n: n, ref: ref, mes: ref, total: v, etapa: e || 1 }; }
function tela(cts, dados, extras) {
  var host = elemento(), doc = { activeElement: null, getElementById: function () { return null; }, addEventListener: function () {}, head: { appendChild: function () {} } }, w = { scrollTo: function () {} };
  if (extras && extras.cel) w.matchMedia = function () { return { matches: true, addEventListener: function () {} }; };   // v431: o celular (até 700 px)
  var ctxT = { window: w, document: doc, Promise: Promise, setTimeout: setTimeout, Date: dataFixa, TextEncoder: TextEncoder, Blob: Blob, DataView: DataView, ArrayBuffer: ArrayBuffer, Uint32Array: Uint32Array };
  vm.createContext(ctxT);
  vm.runInContext(fs.readFileSync(path.join(raiz, 'medicoes.js'), 'utf8'), ctxT);
  // v220: o gerador de planilha já carregado (no app ele vem por <script> na hora do clique)
  vm.runInContext(fs.readFileSync(path.join(raiz, 'planilha.js'), 'utf8'), ctxT);
  var permit = {}, estados = {}, calls = {}, on = true;
  cts.forEach(function (c) { permit[c.id] = true; estados[c.id] = dados[c.id] ? 'ok' : 'vazia'; });
  var op = {
    host: host, contratos: function () { return cts; }, pode: function (c) { return !!permit[c.id]; }, ativa: function () { return on; },
    base: function (c) { return dados[c.id]; }, analise: function (c) { calls[c.id] = (calls[c.id] || 0) + 1; return engine.api.anCalc(dados[c.id]); },
    estado: function (c) { return estados[c.id]; }, online: function () { return false; }, carregar: function () { return Promise.resolve(); }, repetir: function (c) { delete estados[c.id]; },
    nome: function (c) { return 'CT ' + c.numero; }, pontos: function (c) { return c.pontos || []; }, grupos: function () { return [{ key: 'revprim', label: 'Pista' }]; },
    esc: escape, fmtN: function (n) { return Number(n).toLocaleString('pt-BR', { maximumFractionDigits: 2 }); }, dinheiro: dinheiro,
    medTxt: function (an, n) { var m = an.medicoes.filter(function (x) { return String(x.n) === String(n); })[0]; return n + 'ª (' + (m && m.ref || '') + ')'; },
    etapaInfo: function (an, n) { return an.etapas.filter(function (e) { return e.etapa === n; })[0]; }, unTxt: function (u) { return u; }, semLocal: { short: 'Sem local' }, data: function (s) { return String(s).replace(/^(\d{4})-(\d{2})-(\d{2})$/, '$3/$2/$1'); }, diagrama: function () {}
  };
  Object.assign(op, extras || {});
  var area = w.Medicoes(op);
  function click(act, data) {
    var ds = Object.assign({ md: act }, data || {}), b = { dataset: ds, focus: function () {} };
    host.events.click({ target: { closest: function () { return b; } } });
  }
  area.render();
  return { area: area, host: host, click: click, calls: calls, permit: permit, estados: estados, doc: doc, op: op, desativar: function () { on = false; } };
}
var atual = fs.readFileSync(path.join(raiz, 'app.js'), 'utf8'), engine = motor(atual);

function calculos() {
  var c = cto('teste'), a = analise([med(1, '2026-01', 100), med(2, '2026-02', 200), med(3, '2026-04', 0), med(4, '2026-05', 300), med(5, '2026-06', 400), med(6, '2026-07', 500), med(7, '2026-08', 600)]);
  c.valores = [{ rotulo: 'PI vigente', valor: 10000 }]; c.prazos = [{ fim: 'exec', data: '2027-08-31' }, { fim: 'vig', data: '2030-01-01' }];
  a.porMedicao[7] = { a: [2, 600] };
  a.cobertura[7] = [200, 400];
  var t = tela([c], { teste: a }), h = t.host.innerHTML;
  ok(h.includes('R$ 2.100,00'), 'soma PI'); ok(h.includes('21%'), 'percentual PI');
  ok(h.includes('R$ 7.900,00'), 'saldo PI'); ok(h.includes('R$ 333,33/mês'), 'ritmo usa seis competências, incluindo zero e excluindo lacuna');
  ok(h.includes('chega a <b>61% em ago/27</b>') && h.includes('previsão: <b>ago/27 → 61%</b>'), 'projeção entre última competência e prazo de execução (v430: frase inteira e rótulo embaixo da barra)');
  igual(t.calls.teste, 1, 'um cálculo por análise');
  t.click('abrir', { cid: 'teste' }); h = t.host.innerHTML;
  ok(h.includes('+20,0% em relação à 6ª (R$ 500,00)'), 'variação vs anterior com uma casa');
  ok(h.includes('R$ 200,00 (33,3%)'), 'cobertura antiga localizado + semLocal');
  ok(!h.includes('Com reajuste'), 'sem SIAC não exibe reajuste');
  t.click('aba', { v: 'segmentos' }); t.click('aba', { v: 'grupos' });
  igual(t.calls.teste, 1, 'toques não recalculam análise');
  t.click('grupo', { g: 'revprim' }); ok(!t.host.innerHTML.includes('<tbody>'), 'grupo fechado não monta tabela');
  t.click('grupo', { g: 'revprim' }); ok(t.host.innerHTML.includes('<tbody>'), 'grupo aberto monta tabela');
  t.click('med', { n: '3' }); ok(t.host.innerHTML.includes('Medição registrada com valor zero'), 'zero é medição registrada');
  t.click('med', { n: '4' }); ok(t.host.innerHTML.includes('anterior zerada'), 'variação sem dividir por zero');
  t.click('voltar'); t.click('modo', { v: 'mes' });
  ok(t.host.innerHTML.includes('md-zero'), 'matriz diferencia zeradas');
  ok(t.host.innerHTML.includes('md-ausente'), 'matriz diferencia lacunas');
  // o detalhe do mês virou a seção md-mes-det (v109): título só com o mês e a contagem na linha de baixo
  function detMes() { return (t.host.innerHTML.match(/<section class="card md-card md-mes-det[^"]*">([\s\S]*?)<\/section>/) || [])[1] || ''; }
  t.click('mes', { v: String(2026 * 12 + 6) }); ok(detMes().includes('<h2 id="mdMesLista" tabindex="-1">jul/26</h2>') && detMes().includes('R$ 500,00 (PI)'), 'toque no mês troca o detalhe');
  t.click('mes', { v: String(2026 * 12 + 7) });
  ok(detMes().includes('<h2 id="mdMesLista" tabindex="-1">ago/26</h2>') && detMes().includes('1 contrato mediu · 1 medição') && detMes().includes('R$ 600,00 (PI)'), 'detalhe mensal');
  t.click('celula', { cid: 'teste', v: String(2026 * 12 + 7) }); ok(t.host.innerHTML.includes('7ª medição'), 'célula abre medição exata');
  t.click('voltar'); t.click('modo', { v: 'contrato' });
  c.valores = []; t.area.render(); ok(t.host.innerHTML.includes('falta o PI'), 'sem PI não inventa base');
  a.siac = { ficha: { pi_vigente: 3000 }, medicoes: { 7: { total: 750, reaj: 150, processado: '2026-09-10' } } };
  // a análise do banco é substituída, como numa atualização real
  var novo = copia(a), dados = { teste: novo }; t = tela([c], dados);
  ok(t.host.innerHTML.includes('PI vigente (SIAC)'), 'base SIAC vence cadastro');
  ok(t.host.innerHTML.includes('o PI acaba em <b>nov/26</b>, antes do fim (ago/27).') && t.host.innerHTML.includes('previsão: <b>nov/26 → 100%</b>'), 'esgotamento do PI (v430: frase inteira e rótulo da barra)');
  t.click('abrir', { cid: 'teste' });
  // v202: com dados do SIAC, a medição aberta mostra a soma (PI + Reajuste = Total da medição) e o andamento no SIAC
  ok(t.host.innerHTML.includes('<span class="md-label">Preços iniciais (PI)</span><b>R$ 600,00</b>') && t.host.innerHTML.includes('<span class="md-label">Total da medição</span><strong class="md-total">R$ 750,00</strong>'), 'total com reajuste separado do PI');
  ok(t.host.innerHTML.includes('<span class="md-label">Reajuste</span><b>R$ 150,00</b>'), 'reajuste da medição');
  ok(texto(t.host.innerHTML).includes('Andamento no SIACProcessada no SIAC10/09/2026'), 'data de processamento do SIAC');
  novo.alertas = [{ tipo: 'siac', n: 7, motivo: '<conferir>' }]; t = tela([c], { teste: copia(novo) }); t.click('abrir', { cid: 'teste' }); t.click('aba', { v: 'avisos' });
  ok(t.host.innerHTML.includes('SIAC · conferir com a fiscalização'), 'SIAC destacado');
  ok(t.host.innerHTML.includes('&lt;conferir&gt;'), 'texto de dados escapado');
  t.permit.teste = false; t.area.render(); igual(t.host.innerHTML, '', 'revogação remove HTML');
  t.click('abrir', { cid: 'teste' }); igual(t.host.innerHTML, '', 'evento antigo não reabre contrato revogado');
}
function acessos() {
  var cs = [cto('liberado'), cto('restrito')], dados = { liberado: analise([med(1, '2026-05', 1)]), restrito: analise([med(1, '2026-05', 999)]) };
  var chamadas = 0;
  engine.banco.analise = function () { chamadas++; return Promise.resolve(null); };
  ['engenheiro', 'auxiliar', 'criador', 'equipe', 'responsavel'].forEach(function (p) {
    engine.api.configurar(cs, dados, p); ok(engine.api.parte(cs[0], 'med'), p + ' tem med');
    engine.api.abrir(); ok(engine.els.medicoesHost.innerHTML.includes('restrito/2026'), p + ' vê cartões');
    ok(engine.els.layout.hidden && engine.els.visaoHost.hidden && engine.els.btnPdf.hidden, 'área esconde contrato/visão/PDF');
    engine.api.visao(); ok(engine.els.medicoesHost.hidden && !engine.els.visaoHost.hidden, 'volta à visão geral');
  });
  ['fiscal', null].forEach(function (p) {
    engine.api.configurar(cs, dados, p); engine.api.render(); engine.api.abrir();
    ok(!engine.api.parte(cs[0], 'med'), 'fiscal/público sem med');
    ok(!engine.els.tabs.innerHTML.includes('tab-medicoes'), 'sem aba');
    // v230: "Medições" saiu do menu (item 13 dos Caminhos); o acesso sem medições se confere pela aba do alto, acima
    ok(!engine.api.anOf(cs[0]), 'anOf nega análise');
    engine.api.carregar(cs[0], true); igual(chamadas, 0, 'fiscal/público não chama Banco.analise');
  });
  // v126: o contrato liberado vale para tudo (a marca Liberado grava {med, acomp}; med ou acomp antigos também liberam);
  // o contrato fora de banco.acesso continua restrito
  engine.api.configurar(cs, dados, 'analista', { liberado: { med: true, acomp: true } }); engine.api.abrir();
  ok(engine.els.medicoesHost.innerHTML.includes('liberado/2026'), 'analista vê permitido');
  ok(!engine.els.medicoesHost.innerHTML.includes('restrito/2026'), 'analista não recebe HTML restrito');
  ok(!engine.api.parte(cs[1], 'med') && !engine.api.parte(cs[1], 'acomp'), 'contrato não liberado fica sem as duas partes');
  engine.api.configurar(cs, dados, 'analista', { liberado: { med: true }, restrito: { acomp: true } }); engine.api.abrir();
  ok(engine.els.medicoesHost.innerHTML.includes('liberado/2026') && engine.els.medicoesHost.innerHTML.includes('restrito/2026'), 'liberado antigo (só med ou só acomp) vale para as medições');
  // podarAnalise (a cada leitura do banco) usa a mesma regra: o liberado antigo só com acomp não perde as medições do aparelho
  engine.api.papel('analista', { liberado: { med: true }, restrito: { acomp: true } });
  ok(!!engine.api.dados().liberado && !!engine.api.dados().restrito, 'nova leitura do banco mantém as medições do liberado antigo');
  engine.api.papel('analista', {}); engine.api.render();
  igual(engine.els.medicoesHost.innerHTML, '', 'revogação limpa área e cache');
  engine.api.configurar(cs, dados, 'engenheiro'); engine.loc.hash = '#medicoes'; engine.api.render();
  ok(!engine.els.medicoesHost.hidden, 'deep link abre área');
  engine.api.sair(); igual(engine.loc.hash, '', 'sair limpa deep link');
}
function reais() {
  var pasta = path.resolve(raiz, '..', 'dados'), arq = path.join(pasta, 'analise_ct-437.json');
  if (!fs.existsSync(arq)) { console.log('JSONs reais não presentes: casos de amostra ignorados.'); return; }
  var c = cto('437'), d = JSON.parse(fs.readFileSync(arq));
  c.numero = '02 00437/2021';
  var t = tela([c], { 437: d });
  ok(t.host.innerHTML.includes('R$ 44.715.865,80'), '437 acumulado real');
  ok(texto(t.host.innerHTML).includes('R$ 1,06 mi/mês'), '437 ritmo compacto real das últimas seis competências');
  ok(texto(t.host.innerHTML).includes('R$ 44,72 mi medidode R$ 66,24 mi (PI vigente)'), '437 linha de medido conforme desenho');
  ok(texto(t.host.innerHTML).includes('com reajuste R$ 62,89 mi (SIAC)'), '437 reajuste real compacto e secundário');
  ok(texto(t.host.innerHTML).includes('92% do PI até ago/27'), '437 projeção inteira no cartão');
  ok(t.host.innerHTML.includes('R$ 1.062.699,11/mês · 6 competências'), '437 base completa do ritmo no title');
  ok(t.host.innerHTML.includes('6 competências, dez/25 a mai/26'), '437 período das competências no title');
  t.click('abrir', { cid: '437' });
  ok(t.host.innerHTML.includes('Fonte: MP (medição consolidada) · processada no SIAC em 16/06/2026</small><small>PROVISÓRIA · índices DEFINITIVOS'), '437 fonte e processamento juntos, situação abaixo');
  ok(texto(t.host.innerHTML).includes('R$ 6,38 mi'), '437 cabeçalho da quinta etapa compacto');
  ok(t.host.innerHTML.includes('−43,8% em relação à 56ª (R$ 1.157.014,54)'), '437 variação real');
  ok(t.host.innerHTML.includes('R$ 300.136,17 (46,1%)'), '437 cobertura real');
  ok(t.host.innerHTML.includes('R$ 350.420,69'), '437 sem local real');
  var res = elemento(); t.doc.getElementById = function (id) { return id === 'mdBuscaRes' ? res : null; };
  t.host.events.input({ target: { id: 'mdBusca', value: '50821' } });
  ok(res.innerHTML.includes('Base estabilizada solo-brita'), 'busca real por código');
  ok(res.innerHTML.includes('54ª'), 'busca lista medições');
  var semSiac = copia(d); delete semSiac.siac;
  semSiac.medicoes[semSiac.medicoes.length - 1].processado = '16/06/2026';
  semSiac.medicoes[semSiac.medicoes.length - 1].situacao = 'PROVISÓRIA';
  semSiac.medicoes[semSiac.medicoes.length - 1].indices = 'DEFINITIVOS';
  var legado = tela([c], { 437: semSiac }); legado.click('abrir', { cid: '437' });
  ok(legado.host.innerHTML.includes('processada no SIAC em 16/06/2026</small><small>PROVISÓRIA · índices DEFINITIVOS'), 'metadados antigos na medição continuam funcionando');
  ['419', '558', '665'].forEach(function (id) {
    var x = JSON.parse(fs.readFileSync(path.join(pasta, 'analise_ct-' + id + '.json'))), cc = cto(id), dd = {}; dd[id] = x;
    var u = tela([cc], dd);
    u.click('abrir', { cid: id });
    ok(!u.host.innerHTML.includes('NaN'), id + ' sem NaN');
    if (id === '419' || id === '558') {
      ok(u.host.innerHTML.includes('Sem localização: esta análise vem só do Resumo da Medição do SIAC (sem km).'), id + ' explica fonte sem km');
      ok(!u.host.innerHTML.includes('data-v="segmentos"'), id + ' sem aba por segmento');
      ok(!u.host.innerHTML.includes('md-local-bar'), id + ' sem barra de cobertura');
      u.click('aba', { v: 'segmentos' }); ok(!u.host.innerHTML.includes('md-segmentos'), id + ' evento antigo não abre segmento');
      if (id === '419') ok(u.host.innerHTML.includes('Tapa buraco - conservação de pista de rolamento'), 'capítulos SIAC em frase e sem prefixo');
    }
    if (id === '665') { u.click('med', { n: '1' }); ok(u.host.innerHTML.includes('retificada'), '665 retificação'); }
  });
  var cs = [], ds = {};
  ['264', '310', '419', '437', '438', '558', '665'].forEach(function (id) { cs.push(cto(id)); ds[id] = JSON.parse(fs.readFileSync(path.join(pasta, 'analise_ct-' + id + '.json'))); });
  cs.push(cto('424', 'oae'));
  // O JSON do 424 não veio no pedido: só seu total conhecido entra nesta amostra de agregação.
  ds[424] = analise([med(27, '2026-09', 10444658.80)]);
  var conjunto = tela(cs, ds), faixa = texto(conjunto.host.innerHTML.match(/<div class="md-resumo card">([\s\S]*?)<\/strong><\/div><\/div>/)[1]);
  ok(faixa.includes('Medido nos 8 contratos carregados (PI)R$ 256,01 mi'), 'resumo de oito contratos com valor compacto');
  ok(faixa.includes('set/26 OAEs · jun/26 conservação'), 'resumo considera 419 entre todos os contratos reais fornecidos');
}
// Proarte (tipo oae, CT 424): na tela, o que era "ponte(s)" agora diz "OAE(s)". Os nomes internos (an.pontes, data-md="ponte",
// semponte) não mudaram. Os nomes das OAEs e do serviço são neutros, para nenhum texto visível dizer ponte.
function oaes() {
  var c = cto('424', 'oae'), vistos = [];
  c.pontos = [{ id: 'p1', nome: 'Rio Verde', codigo: 'P01', kmIni: 2, serv: {} }, { id: 'p2', nome: 'Córrego Fundo', kmIni: 3, serv: {} }];
  // 2ª medição: R$ 150,00 na OAE e R$ 50,00 sem OAE (administração local, mobilização e canteiro); a 1ª é zerada
  var a = { medicoes: [med(1, '2026-08', 0), med(2, '2026-09', 200)], pontes: { p1: { meses: { 2: 150 }, grupos: {}, servicos: [{ nome: 'Junta de dilatação', cod: '10', g: 'juntas', un: 'm', q: 3, v: 150, meds: '2ª', por: { 2: [3, 150] } }] } } };
  var t = tela([c], { 424: a }, { fotos: function () { return true; } });
  function h() { vistos.push(t.host.innerHTML); return t.host.innerHTML; }
  t.click('abrir', { cid: '424' });
  ok(h().includes('Junta de dilatação') && h().includes('Rio Verde'), '424 detalhe por .por sem consolidado');
  ok(h().includes(' · OAEs · Lote 01'), '424 caminho diz OAEs');
  ok(h().includes('>Por OAE</button>') && h().includes('Com local nas OAEs: R$ 150,00 (75,0%)'), '424 aba Por OAE e local nas OAEs');
  ok(h().includes('<b>Sem OAE</b>'), '424 grupo Sem OAE');
  t.click('grupo', { g: 'semponte' }); ok(h().includes('R$ 50,00</td><td>Sem OAE</td>'), '424 serviço sem OAE na tabela');
  t.click('aba', { v: 'segmentos' }); ok(h().includes('Rio Verde') && h().includes('R$ 150,00'), '424 por OAE');
  ok(texto(h()).includes('Onde ficam · 2 OAEs no trecho, 1 com valor nesta medição'), '424 régua conta OAEs');
  ok(h().includes('>Mostrar as 1 sem valor nesta medição</button>') && h().includes('Toque numa OAE para ver o km e as medições.'), '424 lista de OAEs');
  t.click('ponte', { p: 'p1' }); ok(h().includes('<small>OAE · P01</small>') && h().includes('>Fotos da OAE</button>'), '424 painel da OAE');
  t.click('med', { n: '1' }); ok(h().includes('Esta medição não tem valores localizados nas OAEs.'), '424 medição sem valor nas OAEs');
  t.click('voltar'); ok(/<h2><button type="button" class="md-ct-link" data-md="abrir"[^>]*>CT 424\/2026 <span aria-hidden="true">›<\/span><\/button><\/h2><small>OAEs<\/small>/.test(h()), '424 cartão diz OAEs');   // v266: o nome do contrato é o link que abre as medições
  t.click('modo', { v: 'mes' }); ok(h().includes('>CT 424<small>OAEs</small>') && h().includes('<small>OAEs · 2ª medição</small>'), '424 matriz e mês dizem OAEs');
  ok(!vistos.some(function (x) { return /ponte/i.test(texto(x)) || /(?:aria-label|title)="[^"]*ponte/i.test(x); }), '424 nenhum texto diz ponte');
}
function desenho() {
  var c = cto('437'), vazio = cto('314'), sem = cto('315'), oae = cto('424', 'oae'), cons = cto('419');
  c.numero = '02 00437/2021'; vazio.numero = '02 00314/2026'; sem.numero = '02 00315/2026';
  var a = analise([med(56, '2026-04', 1157014.54), med(57, '2026-05', 650556.86)]);
  a.siac = { consulta: '2026-10-20', ficha: { pi_vigente: 66241772.27, termino_execucao: '2027-08-30' }, medicoes: {} };
  a.porMedicao[57] = { a: [1, 650556.86] }; a.cobertura[57] = [300136.17, 350420.69];
  a.servicos[0].cod = ''; a.servicos[0].grupo = '15,0 - 1ª ADEQUAÇÃO - TRANSPORTES';
  var t = tela([c, vazio, sem, oae, cons], { 437: a, 314: analise([]), 424: analise([med(27, '2026-09', 729968.92)]), 419: analise([med(35, '2026-06', 2389506.69)]) });
  var h = t.host.innerHTML, visivel = texto(h), cards = h.match(/<section class="md-cards"[^>]*>([\s\S]*?)<\/section>/)[1];
  ok(visivel.includes('CT 437/2021'), 'nome curto sem 02 nem zeros');
  ok(!visivel.includes('02 00437'), 'nome original só fica fora da área');
  ok(!cards.includes('CT 314') && !cards.includes('CT 315'), 'vazia e sem análise ficam fora dos cartões');
  ok(/md-sem-pill">CT 314\/2026/.test(h) && /md-sem-pill">CT 315\/2026/.test(h), 'contratos vazios em pílulas tracejadas');
  // v297: a faixa de resumo abre em "Detalhes" a última medição no SIAC por tipo, um item por tipo (nome, mês e situação)
  ok(h.includes('<div class="mr-tipo"><span>Conservação</span><b>jun/26</b>') && h.includes('<div class="mr-tipo"><span>OAEs</span><b>set/26</b>'), 'resumo usa competência mais recente por tipo, incluindo 419');
  ok(visivel.includes('R$ 1,81 mi medidode R$ 66,24 mi (PI vigente)'), 'medido e PI compactos na mesma linha');
  ok(h.includes('title="R$ 1.807.571,40" aria-label="R$ 1.807.571,40"'), 'valor compacto guarda valor completo em title e aria-label');
  ok(h.includes('Última <b>57ª · mai/26</b></span><b><span title="R$ 650.556,86"'), 'última medição na caixa do SIAC, com o valor completo no title (v430)');
  // v430 (item 8): o contrato a PI em cima (com o ritmo na frase da previsão, em todos) e a caixa do SIAC embaixo; sem SIAC (o 424), a caixa das medições carregadas
  ok(h.includes('R$ 730,0 mil/mês'), 'ritmo abaixo de milhão em mil com uma casa');
  ok(h.includes('R$ 903,8 mil/mês') && h.includes('No SIAC · com reajuste') && h.includes('Pagamento da última: —') && h.includes('Fim da execução <b>30/08/2027 · faltam 314 dias</b>'), 'cartão com SIAC: caixa do SIAC, pagamento e fim da execução na parte do contrato');
  ok(h.includes('Medições · sem leitura do SIAC') && h.includes('1 medição (1 com valor) · avisos da leitura: <b>0</b>'), 'cartão sem SIAC: caixa das medições carregadas');
  ok(h.includes('md-leg-topo') && h.includes('previsão no ritmo atual até o fim do prazo') && h.includes('onde a previsão para') && !h.includes('<p class="md-legenda">'), 'legenda única no alto da lista (v430)');
  ok(/<span class="md-selos"><span class="md-chip-ct at"[^>]*>4 meses sem medição no SIAC<\/span>/.test(h), 'selo de 3+ meses sem medição no SIAC no alto do cartão (v430)');
  ok(h.includes('<span class="md-selo-ok">Em dia no SIAC e no prazo</span>'), 'sem alerta: em dia (v430)');
  // v430 (8d): Compactos; tocar abre o cartão inteiro no lugar e Recolher volta
  t.click('vista', { v: 'compactos' }); var hc = t.host.innerHTML;
  ok(hc.includes('<section class="md-cards md-compactos"') && /<button type="button" class="card md-comp md-borda-at" data-md="expande" data-cid="437" aria-expanded="false"/.test(hc) && hc.includes('4 m sem SIAC') && !hc.includes('md-card-desktop'), 'modo compacto com borda âmbar e selo curto');
  ok(/data-md="vista" data-v="compactos" aria-pressed="true"/.test(hc), 'botão Compactos marcado');
  t.click('expande', { cid: '437' }); hc = t.host.innerHTML;
  ok(hc.includes('md-card-aberto') && hc.includes('id="mdCt-437"') && hc.includes('>Recolher <span') && hc.includes('No SIAC · com reajuste'), 'tocar no compacto abre o cartão inteiro');
  t.click('expande', { cid: '437' }); ok(!t.host.innerHTML.includes('md-card-aberto'), 'Recolher volta ao compacto');
  t.click('vista', { v: 'cartoes' }); h = t.host.innerHTML; ok(!h.includes('md-compactos') && h.includes('md-card-desktop'), 'volta aos cartões');
  ok(!cards.includes('Abrir contrato'), 'abrir o contrato só com o contrato aberto');
  ok(visivel.includes('Sem medição no SIAC desde mai/26 (4 meses)'), 'aviso curto de atraso');
  ok(visivel.includes('Em dia: medição de set/26 no SIAC'), 'aviso em dia');
  var cel = h.match(/<button[^>]*md-card-cel[^>]*data-cid="437"[^>]*>([\s\S]*?)<\/button>/)[1];
  ok(cel.includes('Última: <b>57ª · mai/26') && cel.includes('md-proj'), 'cartão inteiro é botão e mostra última e projeção');
  ok(!cel.includes('<dl') && !cel.includes('<button') && !cel.includes('medido</span>'), 'cartão celular sem dl, botões internos ou linha desktop');
  t.click('abrir', { cid: '437' }); h = t.host.innerHTML;
  ok(h.includes('md-caminho-ct">CT 437/2021'), 'caminho usa nome curto');
  ok(h.includes('R$ 1,81 mi') && h.includes('md-etapa-btn'), 'cabeçalho da etapa compacto');
  ok(h.includes('1ª Adequação - transportes') && !texto(h).includes('15,0 -'), 'capítulo sem prefixo numérico em frase');
  ok(h.includes('md-local-bar') && h.includes('md-com-local') && h.includes('md-sem-local-cor'), 'cobertura com dois blocos e legenda');
  t.estados[437] = 'erro'; t.area.render();
  ok(t.host.innerHTML.includes('Tentar novamente'), 'erro ao atualizar pode ser tentado no contrato aberto, inclusive no celular');
  t.estados[437] = 'ok';
  t.click('voltar');
  var res = elemento(); t.doc.getElementById = function (id) { return id === 'mdBuscaRes' ? res : null; };
  t.host.events.input({ target: { id: 'mdBusca', value: 'solo-brita' } });
  ok(res.innerHTML.includes('CT 437/2021 · Base solo-brita') && !res.innerHTML.includes('·  ·'), 'busca sem separadores vazios quando falta código');
  t.click('modo', { v: 'mes' }); h = t.host.innerHTML;
  var tabela = h.match(/<table class="md-matriz">([\s\S]*?)<\/table>/)[1];
  ok(tabela.includes('>CT 437<small>Lote 01 · conservação'), 'matriz com CT curto e subtítulo de lote e tipo');
  ok(!tabela.includes('CT 314') && !tabela.includes('CT 315'), 'vazios fora da matriz');
  ok(h.includes('CT 314/2026, CT 315/2026'), 'linha de vazios abaixo da tabela');
  // v431: a legenda embaixo da grade diz a data da consulta ao SIAC
  ok(h.includes('<span class="md-leg-cons">SIAC (consulta de 20/10/2026)</span>'), 'legenda usa consulta do SIAC em DD/MM/AAAA');
  var matriz = { scrollLeft: 0, scrollWidth: 1200, clientWidth: 400 }, montada = false;
  t.host.querySelector = function (q) { return q === '.md-matriz-scroll' && montada ? matriz : null; };
  Object.defineProperty(t.host, 'innerHTML', { get: function () { return h; }, set: function (v) { h = v; montada = true; matriz.scrollLeft = 0; } });
  t.area.render(); igual(matriz.scrollLeft, 1200, 'matriz inicia rolada para o fim');
  matriz.scrollLeft = 230; t.click('mes', { v: '24320' }); igual(matriz.scrollLeft, 230, 'seleção de mês preserva rolagem manual');
  t.estados[314] = 'carregando'; t.click('modo', { v: 'contrato' });
  ok(t.host.innerHTML.includes('Carregando medições…'), 'placeholder continua enquanto análise vazia está carregando');
  a.servicos[0].grupo = '<img src=x onerror=1>'; a.servicos[0].nome = '<script>teste</script>';
  t = tela([c], { 437: copia(a) }); t.click('abrir', { cid: '437' });
  ok(t.host.innerHTML.includes('&lt;img') && !t.host.innerHTML.includes('<img'), 'capítulo escapado');
  ok(t.host.innerHTML.includes('&lt;script&gt;') && !t.host.innerHTML.includes('<script>'), 'serviço escapado');
}
// A folha do Proarte passou a dizer "OAE"/"OAEs" no lugar de "ponte"/"pontes". Na base ainda antiga, só esses
// textos são trocados (sem efeito quando a base já diz OAE); o desenho fora dos <text> segue byte a byte, e o x
// de um texto só pode mudar na linha em que um rótulo trocado mudou de tamanho ("Pontes: " → "OAEs: " no TOTAL GERAL).
function trocaOae(t) {
  return t.replace(/^PONTES COM NC$/, 'OAEs COM NC').replace(/^PONTES$/, 'OAEs').replace(/^PONTE$/, 'OAE')
    .replace(/^Pontes: $/, 'OAEs: ').replace(/^Pontes com NC: $/, 'OAEs com NC: ').replace(/Extensão das pontes/, 'Extensão das OAEs')
    .replace(/abertas na ponte/, 'abertas na OAE').replace(/Nenhuma ponte/, 'Nenhuma OAE').replace(/ m de pontes$/, ' m de OAEs')
    .replace(/(\d) pontes\b/g, '$1 OAEs').replace(/(\d) ponte\b/g, '$1 OAE')
    // a parte da análise (roxa): título, ALERTAS sem alerta e as notas
    .replace(/^MEDIDO NA PONTE$/, 'MEDIDO NA OAE').replace(/^nenhuma ponte$/, 'nenhuma OAE')
    .replace(/o serviço na ponte \(/, 'o serviço na OAE (').replace(/alerta = ponte atendida/, 'alerta = OAE atendida');
}
function igualA3Oae(atual, base, msg) {
  var re = /<text\b([^>]*)>([^<]*)<\/text>/g, linhas = {}, trocou = {};
  function textos(fs) { var o = []; fs.join('\n').replace(re, function (a, at, t) { o.push([at, t]); return a; }); return o; }
  function linha(at) { return (at.match(/ y="([^"]*)"/) || [])[1]; }
  function semX(x) { return [linhas[linha(x[0])] ? x[0].replace(/ x="[^"]*"/, '') : x[0], x[1]]; }
  var a = textos(atual), b = textos(base).map(function (x, i) { var t = trocaOae(x[1]); if (t !== x[1]) trocou[i] = true; if (t.length !== x[1].length) linhas[linha(x[0])] = true; return [x[0], t]; });
  // nota cortada com "...": com "OAE" (mais curto que "ponte") cabem mais letras na linha; só nos textos trocados,
  // compara até onde os dois chegam
  var ac = a.map(function (y, i) {
    var x = b[i]; if (!trocou[i] || !x || !/\.\.\.$/.test(x[1]) || !/\.\.\.$/.test(y[1])) return y;
    var n = Math.min(x[1].length, y[1].length) - 3; b[i] = [x[0], x[1].slice(0, n) + '...']; return [y[0], y[1].slice(0, n) + '...'];
  });
  igual(JSON.stringify(atual).replace(re, '<text/>'), JSON.stringify(base).replace(re, '<text/>'), msg + ' (desenho)');
  igual(ac.map(semX), b.map(semX), msg + ' (textos, com ponte → OAE na base)');
  ok(!a.some(function (x) { return /ponte/i.test(x[1]); }), msg + ' (nenhum texto diz ponte)');
}
// A folha A3 não muda com a área de Medições. A base era o commit 687b22a (o app antes das Medições), que não existe
// neste repositório e cujas folhas ficaram para trás de propósito (NC no lugar da vistoria, v121 a v125). Agora a base é
// o HEAD (ou o app.js passado como argumento): o que ainda não foi gravado no app.js não altera as folhas, fora
// ponte → OAE no Proarte, e abrir as Medições também não.
function a3() {
  var base = process.argv[2] ? fs.readFileSync(path.resolve(process.argv[2]), 'utf8') : cp.execFileSync('git', ['show', 'HEAD:app.js'], { cwd: raiz, encoding: 'utf8', maxBuffer: 2000000 }), antes = motor(base);
  var cs = [cto('pc', null), cto('cons'), cto('oae', 'oae'), cto('oae0', 'oae'), cto('oaean', 'oae')]; cs[0].tipo = null;
  cs.slice(0, 3).concat(cs[4]).forEach(function (c) { c.pontos = [{ id: c.id + '-p', nome: 'Trecho de teste', codigo: 'P1', kmIni: 2, kmFim: 3, serv: {}, obs: '', extensao: 1 }]; });
  cs[4].pontos.push({ id: 'oaean-q', nome: 'Outro trecho', codigo: 'P2', kmIni: 4, kmFim: 4.1, serv: {}, obs: '', extensao: 1 });
  // oaean: Proarte com análise, para a folha mostrar também a parte das medições (MEDIDO NA OAE, ALERTAS e as notas)
  var dados = { oaean: { tipo: 'oae', medicoes: [med(1, '2026-03', 100), med(2, '2026-04', 200), med(3, '2026-06', 300)],
    pontes: { 'oaean-p': { meses: { 1: 100, 3: 300 }, grupos: { juntas: 400 }, servicos: [{ nome: 'Junta de dilatação', cod: '10', g: 'juntas', un: 'm', q: 3, v: 400, meds: '1ª, 3ª', por: { 1: [1, 100], 3: [2, 300] } }] } } } };
  var real = path.resolve(raiz, '..', 'dados', 'analise_ct-437.json');
  if (fs.existsSync(real)) {
    dados.cons = JSON.parse(fs.readFileSync(real));
    cs[1].pontos = Object.keys(dados.cons.pontes).map(function (id, i) { return { id: id, nome: 'Segmento ' + (i + 1), kmIni: 1 + i, kmFim: 2 + i, serv: {} }; });
  }
  function compara(msg) {
    cs.forEach(function (c) {
      if (c.tipo === 'oae') igualA3Oae(engine.api.folhas(c.id), antes.api.folhas(c.id), msg + c.id);
      else igual(JSON.stringify(engine.api.folhas(c.id)), JSON.stringify(antes.api.folhas(c.id)), msg + c.id);
    });
  }
  antes.api.configurar(cs, dados, 'engenheiro'); engine.api.configurar(cs, dados, 'engenheiro');
  ok(engine.api.folhas('oaean').join('').includes('>MEDIDO NA OAE</text>'), 'A3 do Proarte com análise mostra a parte das medições');
  compara('A3 idêntico ao HEAD: ');
  engine.api.abrir();
  compara('A3 idêntico com medições abertas: ');
}
function corrida() {
  var resolve, chamadas = 0, c = cto('corrida');
  engine.api.configurar([c], {}, 'engenheiro');
  engine.banco.analise = function () { chamadas++; return new Promise(function (r) { resolve = r; }); };
  var p = engine.api.carregar(c), p2 = engine.api.carregar(c);
  igual(p, p2, 'leitura em andamento é compartilhada'); igual(chamadas, 1, 'sem chamadas duplicadas');
  engine.api.papel('fiscal'); resolve({ dados: analise([med(1, '2026-05', 9999)]) });
  return p.then(function () { ok(!engine.api.dados().corrida, 'resposta tardia não restaura dados sem permissão'); });
}
function pontosCriticos() {
  var c = cto('314'); c.tipo = null;
  engine.api.configurar([c], {}, 'engenheiro');
  var chamadas = 0;
  engine.banco.analise = function () { chamadas++; return Promise.resolve({ dados: analise([med(1, '2026-06', 1234)]) }); };
  return engine.api.carregar(c, true).then(function () {
    igual(chamadas, 1, 'área consulta todos os tipos com a API existente');
    ok(!engine.api.anOf(c), 'pontos críticos mantêm comportamento anterior fora da área');
    engine.api.abrir(); ok(engine.els.medicoesHost.innerHTML.includes('R$ 1.234,00'), 'pontos críticos com análise aparecem na área');
  });
}
function fila() {
  var cs = [cto('a'), cto('b'), cto('c')], dados = {}, emCurso = 0, maximo = 0, feitas = [], espera = [];
  var t = tela(cs, dados, { online: function () { return true; }, carregar: function (c) {
    emCurso++; maximo = Math.max(maximo, emCurso); feitas.push(c.id); t.estados[c.id] = 'carregando';
    return new Promise(function (r) { espera.push(function () { dados[c.id] = analise([med(1, '2026-05', 1)]); t.estados[c.id] = 'ok'; emCurso--; r(); }); });
  } });
  cs.forEach(function (c) { delete t.estados[c.id]; });
  t.area.carregar(); igual(feitas.join(','), 'a', 'primeira leitura');
  t.area.carregar(); igual(feitas.length, 1, 'fila não duplica');
  return new Promise(function (resolve, reject) {
    function avanca() {
      try {
        if (espera.length) espera.shift()();
        if (feitas.length === 3 && emCurso === 0) { igual(maximo, 1, 'leituras sequenciais'); igual(feitas.join(','), 'a,b,c', 'todos carregados'); resolve(); }
        else setTimeout(avanca, 5);
      } catch (e) { reject(e); }
    }
    avanca();
  });
}
// v430 (revisão do Neon): as bordas do cartão. O "hoje" do teste é 20/10/2026
function bordas430() {
  function cartaoDe(id, meds, pi, fim, siac) {
    var c = cto(id), a = analise(meds);
    c.valores = [{ rotulo: 'PI vigente', valor: pi }]; c.prazos = fim ? [{ fim: 'exec', data: fim }] : [];
    if (siac) a.siac = siac;
    var h = tela([c], { [id]: a }).host.innerHTML;
    return h.slice(h.indexOf('<article'), h.indexOf('</article>'));
  }
  // 1. fim em 56 dias: vermelho no selo e na linha "Fim da execução"
  var h = cartaoDe('f56', [med(1, '2026-09', 100)], 10000, '2026-12-15');
  ok(/<span class="md-chip-ct dg"[^>]*>Fim em 56 dias<\/span>/.test(h) && h.includes('Fim da execução <b class="md-tom-dg">15/12/2026 · faltam 56 dias</b>'), 'fim em 56 dias vermelho no selo e na linha do fim');
  h = cartaoDe('f100', [med(1, '2026-09', 100)], 10000, '2027-01-28');
  ok(/<span class="md-chip-ct at"[^>]*>Fim em 100 dias<\/span>/.test(h) && h.includes('Fim da execução <b class="md-tom-at">'), 'fim em 100 dias âmbar no selo e na linha do fim');
  // 2. empenho contra a última zerada: sem comparação
  h = cartaoDe('emp0', [med(1, '2026-08', 500), med(2, '2026-09', 0)], 10000, '2027-12-31', { ficha: { pi_vigente: 10000 }, medicoes: { 2: { total: 0 } }, empenho: { saldo: 0 } });
  ok(h.includes('Saldo de empenho <b>') && !h.includes('uma medição como a última'), 'última zerada: sem "cobre uma medição como a última"');
  h = cartaoDe('emp1', [med(1, '2026-08', 500), med(2, '2026-09', 400)], 10000, '2027-12-31', { ficha: { pi_vigente: 10000 }, medicoes: { 2: { total: 400 } }, empenho: { saldo: 100 } });
  ok(h.includes('não cobre uma medição como a última (R$ 400,00)'), 'última com valor: compara o empenho');
  // 5a. o PI acaba depois do fim do prazo; e a última medição já depois do fim
  h = cartaoDe('dep', [med(1, '2026-07', 500), med(2, '2026-09', 600)], 1000, '2026-08-31');
  ok(h.includes('o PI acaba em <b>set/26</b>, depois do fim do prazo (ago/26).'), 'PI acaba depois do fim: a frase diz "depois do fim"');
  h = cartaoDe('dep2', [med(1, '2026-07', 100), med(2, '2026-09', 100)], 10000, '2026-08-31');
  ok(h.includes('é anterior à última medição (set/26); medido até aqui: <b>2%</b>.'), 'última medição depois do fim: sem prever até um mês que passou');
  ok(h.includes('prazo <b>ago/26</b> já passou') && !h.includes('previsão: <b>ago/26'), 'última medição depois do fim: o rótulo da barra diz que o prazo passou (Neon, 2ª)');
  ok(/aria-label="[^"]*prazo ago\/26 já passou"/.test(h), 'última medição depois do fim: o leitor de tela ouve o mesmo');
  // 5b. tudo zerado: o traço fica dentro da barra
  h = cartaoDe('zero', [med(1, '2026-08', 0), med(2, '2026-09', 0)], 1000, '2027-12-31');
  ok(h.includes('class="md-traco" style="left:clamp(0px,calc(0.00% - 1px),calc(100% - 2px))"'), 'previsão zerada: traço preso dentro da barra');
  // 5c. ritmo negativo (estorno): nunca % negativo
  h = cartaoDe('neg', [med(1, '2026-08', 100), med(2, '2026-09', -300)], 1000, '2027-12-31');
  ok(h.includes('chega a <b>0% em dez/27</b>') && h.includes('previsão: <b>dez/27 → 0%</b>') && !/→ -\d/.test(h), 'ritmo negativo: previsão em 0%, sem % negativo');
}
// v431 (item 10): aba Por mês. O "hoje" do teste é 20/10/2026 (out/26 é o mês em andamento)
function porMes431() {
  var M = function (a, m) { return a * 12 + m - 1; };
  function ct(id, ms, fim, siac) {
    var c = cto(id), a = analise(ms);
    c.valores = [{ rotulo: 'PI vigente', valor: 10000 }]; c.prazos = fim ? [{ fim: 'exec', data: fim }] : [];
    if (siac) a.siac = siac;
    return { c: c, a: a };
  }
  // A: zerada em jun, a pagar em jul, empenho zerado, fim em 56 dias; B: fim em ago (já passou), empenho R$ 12.345,00; C: sem SIAC, fim em 100 dias
  var A = ct('A', [med(1, '2026-05', 1000), med(2, '2026-06', 0), med(3, '2026-07', 2000)], '2026-12-15', { ficha: { pi_vigente: 10000 }, consulta: '2026-10-20', empenho: { saldo: 0 }, medicoes: { 3: { total: 2000, pagamento: { situacao: 'AES emitido', data: '2026-09-01' } } } });
  var B = ct('B', [med(1, '2026-06', 500), med(2, '2026-07', 700), med(3, '2026-08', 300)], '2026-08-31', { ficha: { pi_vigente: 10000 }, empenho: { saldo: 12345 }, medicoes: { 3: { total: 300, pagamento: { situacao: 'Processo de pagamento aprovado', data: '2026-09-20' } } } });
  var C = ct('C', [med(1, '2026-07', 100)], '2027-01-28');
  var cs = [A.c, B.c, C.c], dados = { A: A.a, B: B.a, C: C.a };
  var t = tela(cs, dados), h = t.host.innerHTML;
  // a mesma conta do cartão (aba Por contrato): %, empenho e fim
  function card(id) { return h.slice(h.indexOf('<article class="card md-card md-card-desktop md-card-abre" data-md="abrir" data-cid="' + id + '"'), h.indexOf('</article>', h.indexOf('data-cid="' + id + '"'))); }
  var cA = card('A'), cB = card('B'), cC = card('C');
  ok(cA.includes('30,0% do valor medido (PI)') && cB.includes('15,0% do valor medido (PI)') && cC.includes('1,0% do valor medido (PI)'), 'cartão: % medido de A, B e C');
  ok(cA.includes('Saldo de empenho <b>') && cA.includes('R$ 0,00') && cB.includes('R$ 12,3 mil') && !cC.includes('Saldo de empenho'), 'cartão: empenho de A (zero), B e C (sem SIAC)');
  ok(cA.includes('<b class="md-tom-dg">15/12/2026') && cB.includes('<b class="md-tom-dg">31/08/2026') && cC.includes('<b class="md-tom-at">28/01/2027'), 'cartão: fim vermelho até 90 dias ou vencido');
  t.click('modo', { v: 'mes' }); h = t.host.innerHTML;
  function linha(id) { var i = h.indexOf('<tr data-cid="' + id + '">'); return h.slice(i, h.indexOf('</tr>', i)); }
  function quad(id, mes) { var l = linha(id), m = l.match(new RegExp('<button type="button" class="btn ([^"]*)" data-md="(\\w+)" data-cid="' + id + '" data-v="' + mes + '" aria-label="([^"]*)" title="[^"]*">([^<]*)</button>')); return m ? { cls: m[1], act: m[2], nome: m[3], txt: m[4] } : null; }
  // 1. número da medição no quadrado; valor e pagamento no nome falado
  var q = quad('A', M(2026, 7));
  ok(q && q.txt === '3ª' && /\bmd-med\b/.test(q.cls) && /\bmd-apagar\b/.test(q.cls) && q.act === 'celula', 'quadrado mostra o número da medição (3ª), marca a pagar e abre a medição');
  ok(q.nome === 'CT A/2026, 3ª medição, jul/26: R$ 2.000,00 PI, AES emitido em 01/09/2026', 'nome falado: contrato, medição, mês, valor e pagamento (' + q.nome + ')');
  ok(quad('B', M(2026, 8)).nome.includes('R$ 300,00 PI, paga em 20/09/2026'), 'nome falado com o pagamento feito');
  ok(!/>\d[\d.]*<\/button><\/td>/.test(linha('A')) && !linha('A').includes('>2<') , 'o valor em R$ mil saiu do quadrado');
  // 2. zerada: borda e fundo branco, com o número
  q = quad('A', M(2026, 6));
  ok(q.txt === '2ª' && /\bmd-zero\b/.test(q.cls) && !/\bmd-med\b/.test(q.cls) && q.nome.includes('R$ 0,00 PI, zerada'), 'medição zerada: quadrado md-zero com o número 2ª');
  // 3. mês do fim (borda vermelha): B termina em ago/26, no quadrado da 3ª; depois dele, mês fechado sem medição
  q = quad('B', M(2026, 8));
  ok(/\bmd-med\b/.test(q.cls) && /\bmd-mesfim\b/.test(q.cls) && q.nome.endsWith('; mês do fim da execução (31/08/2026)'), 'mês do fim: borda vermelha no quadrado do mês do fim');
  ok(linha('B').split('md-mesfim').length === 2 && !linha('A').includes('md-mesfim'), 'só um mês do fim por contrato; o de A (dez/26) fica fora da janela');
  q = quad('B', M(2026, 9));
  ok(/md-pend md-depois/.test(q.cls) && q.nome.includes('depois do fim da execução (ago/26)'), 'depois do fim: mês fechado sem medição, explicado no nome');
  ok(/\bmd-pend\b/.test(quad('A', M(2026, 8)).cls) && quad('A', M(2026, 8)).nome.includes('ainda não saiu no SIAC (consulta de 20/10/2026)'), 'depois da última: mês fechado sem medição, ainda não saiu no SIAC');
  ok(/\bmd-antes\b/.test(quad('C', M(2026, 5)).cls) && quad('C', M(2026, 5)).txt === '', 'antes da 1ª medição: quadrado vazio');
  // 4. o mês em andamento (out/26): asterisco no alto e quadrado listrado, sem "faltam"
  ok(/\bmd-andam\b/.test(quad('A', M(2026, 10)).cls) && quad('A', M(2026, 10)).nome.endsWith('out/26: mês em andamento'), 'mês em andamento: quadrado md-andam');
  ok(h.includes('>out/26*<small>&nbsp;</small>') && h.includes('aria-label="out/26, mês em andamento, 0 de 2 contratos com medição"'), 'mês em andamento no alto com asterisco e sem faltam');
  // 5. as três colunas iguais às do cartão
  function cols(id) { var l = linha(id), x = l.slice(l.indexOf('<td class="md-x md-x-med">')); return texto(x).replace(/\s+/g, ' ').trim(); }
  ok(cols('A') === '30,0%zerado15/12/2026' && linha('A').includes('<b class="md-tom-dg">zerado</b>') && linha('A').includes('<b class="md-tom-dg">15/12/2026</b>'), 'colunas de A: 30,0%, empenho zerado em vermelho, fim em 56 dias em vermelho (' + cols('A') + ')');
  ok(cols('B') === '15,0%R$ 12,3 mil31/08/2026' && linha('B').includes('<b class="md-tom-dg">31/08/2026</b>') && !linha('B').includes('md-tom-dg">R$'), 'colunas de B: empenho como no cartão, fim vencido em vermelho');
  ok(cols('C') === '1,0%—Sem leitura do SIAC28/01/2027' && linha('C').includes('<b><span aria-hidden="true">—</span><span class="sr-only">Sem leitura do SIAC</span></b>') && linha('C').includes('<b>28/01/2027</b>'), 'colunas de C: sem SIAC "—" (com nome falado) e fim em 100 dias sem vermelho');
  ok(linha('A').includes('<span class="md-bar" aria-hidden="true"><i style="width:30.00%"></i></span><b>30,0%</b>'), 'mini barra do medido com a mesma largura do %');
  ok(h.includes('>Medido (PI)<small>do contrato</small></th>') && h.includes('>Empenho<small>saldo no SIAC</small></th>') && h.includes('>Fim<small>da execução</small></th>') && !h.includes('12 meses') && !h.includes('Última<small>'), 'colunas novas no lugar de "12 meses" e "Última"');
  // 6. resumo do mês: abre no último mês fechado com todos no SIAC (jul/26: A, B e C), somado à mão
  function res() { var i = h.indexOf('<section class="card md-mes-res"'); return h.slice(i, h.indexOf('</section>', i)).replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim(); }
  ok(res().startsWith('Mês escolhido: jul/26 R$ 2,8 mil medido (PI) no mês 3 de 3 contratos com medição no mês Ver a lista do mês'), 'resumo de jul/26 (2.000 + 700 + 100 = R$ 2,8 mil, 3 de 3): ' + res());
  ok(h.includes('title="R$ 2.800,00 (PI)"') && /data-md="mes" data-v="24318" aria-pressed="true" aria-label="jul\/26, 3 de 3 contratos com medição"/.test(h), 'mês escolhido com aria-pressed e o valor inteiro no title');
  ok(res().includes('Clique no nome de um mês para trocar. Passe sobre um quadrado para ver valor e pagamento'), 'frase de ajuda do computador');
  ok(/<td class="md-csel"><button[^>]*data-cid="A" data-v="24318"/.test(h), 'coluna do mês escolhido marcada');
  t.click('mes', { v: String(M(2026, 8)) }); h = t.host.innerHTML;
  ok(res().startsWith('Mês escolhido: ago/26 R$ 300,00 medido (PI) no mês 1 de 3 contratos com medição no mês'), 'clique no mês troca o resumo (ago/26: só B, 1 de 3): ' + res());
  ok(h.includes('<h2 id="mdMesLista" tabindex="-1">ago/26'), 'a lista do mês acompanha o mês escolhido');
  t.click('mes', { v: String(M(2026, 9)) }); h = t.host.innerHTML;
  ok(res().startsWith('Mês escolhido: set/26 R$ 0,00 medido (PI) no mês 0 de 2 contratos com medição no mês'), 'depois do fim o contrato não conta no mês (set/26: 0 de 2)');
  t.click('mes', { v: String(M(2026, 10)) }); h = t.host.innerHTML;
  ok(res().startsWith('Mês escolhido: out/26 (em andamento) R$ 0,00 medido (PI) no mês 0 de 2'), 'mês em andamento no resumo');
  // 7. legenda embaixo da grade
  var leg = h.slice(h.indexOf('<div class="md-legenda md-leg-mes"'), h.indexOf('</div>', h.indexOf('<div class="md-legenda md-leg-mes"')));
  ok(h.indexOf('md-leg-mes') > h.indexOf('</table>') && ['medição no SIAC (número)', 'medição zerada', 'mês fechado sem medição', 'antes da 1ª medição', 'mês do fim (SIAC)', '* out/26, mês em andamento', 'a pagar no SIAC (AES emitido)'].every(function (x) { return leg.includes('</i>' + x + '</span>'); }), 'legenda embaixo da grade com os sete itens');
  ok(!h.includes('md-tom1') && !h.includes('até 250'), 'a escala de cor por valor saiu');
  // 8. o clique no quadrado abre a medição
  t.click('celula', { cid: 'B', v: String(M(2026, 7)) }); ok(t.host.innerHTML.includes('2ª medição'), 'quadrado abre a medição');
  // 9. celular: 6 meses e a linha curta embaixo de cada contrato
  t = tela(cs, dados, { cel: true }); t.click('modo', { v: 'mes' }); h = t.host.innerHTML;
  var ln = h.slice(h.indexOf('<tr class="md-ln" data-cid="A">'), h.indexOf('</tr>', h.indexOf('<tr class="md-ln" data-cid="A">')));
  ok(texto(ln).replace(/\s+/g, ' ') === 'CT A/2026: Medido 30,0%Empenho zeradoFim 15/12/2026' && ln.includes('colspan="7"'), 'celular: linha curta embaixo do contrato (' + texto(ln) + ')');
  ok(!h.includes('md-x-med') && res().includes('Toque no nome de um mês para trocar.'), 'celular: sem as colunas à direita e com a frase "Toque…"');
}
// v431, revisão do Neon: o fim da grade é o da coluna Fim, cabeçalho k/m, mês padrão, quadrado com várias medições, retificada
function porMes431Neon() {
  var M = function (a, m) { return a * 12 + m - 1; };
  function ct(id, ms, prazos, siac) { var c = cto(id), a = analise(ms); c.valores = [{ rotulo: 'PI vigente', valor: 10000 }]; c.prazos = prazos || []; if (siac) a.siac = siac; return { c: c, a: a }; }
  function abreMes(lista) { var dados = {}; lista.forEach(function (x) { dados[x.c.id] = x.a; }); var t = tela(lista.map(function (x) { return x.c; }), dados); t.click('modo', { v: 'mes' }); return t; }
  function quadDe(h, id, mes) { var i = h.indexOf('<tr data-cid="' + id + '">'), l = h.slice(i, h.indexOf('</tr>', i)); var m = l.match(new RegExp('<button type="button" class="btn ([^"]*)" data-md="(\\w+)" data-cid="' + id + '" data-v="' + mes + '" aria-label="([^"]*)" title="[^"]*">([^<]*)</button>')); return m ? { cls: m[1], act: m[2], nome: m[3], txt: m[4] } : null; }
  function resDe(h) { var i = h.indexOf('<section class="card md-mes-res"'); return h.slice(i, h.indexOf('</section>', i)).replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim(); }
  function subDe(h) { return (h.match(/<p class="md-mes-sub">([^<]*)<\/p>/) || [])[1] || ''; }
  // 1a. prazo previsto (prev) em ago/27 e SIAC em ago/26: a grade segue a coluna Fim (ago/26); a previsão do cartão segue com o prazo previsto
  var D = ct('D', [med(1, '2026-06', 100), med(2, '2026-07', 100), med(3, '2026-08', 100)], [{ fim: 'exec', data: '2027-08-31', sit: 'prev' }], { ficha: { pi_vigente: 10000, termino_execucao: '2026-08-31' } });
  var X = ct('X', [med(1, '2026-06', 100), med(2, '2026-09', 100)], [{ fim: 'exec', data: '2027-12-31' }]);
  var t = abreMes([D, X]), h = t.host.innerHTML, q = quadDe(h, 'D', M(2026, 9));
  ok(/md-pend md-depois/.test(q.cls) && q.nome.includes('depois do fim da execução (ago/26)'), 'prazo previsto: set/26 do D é depois do fim, pelo fim da coluna Fim (ago/26)');
  ok(/\bmd-mesfim\b/.test(quadDe(h, 'D', M(2026, 8)).cls) && h.includes('<b class="md-tom-dg">31/08/2026</b>'), 'prazo previsto: borda vermelha em ago/26 e coluna Fim 31/08/2026, as duas iguais');
  t.click('mes', { v: String(M(2026, 9)) }); h = t.host.innerHTML;
  ok(resDe(h).includes('1 de 1 contrato com medição no mês') && !h.includes('>set/26<small>falta'), 'prazo previsto: o D não conta no "de M" nem no "faltam" de set/26');
  ok(quadDe(h, 'D', M(2026, 10)).nome.endsWith('mês em andamento, depois do fim da execução (ago/26)'), 'mês em andamento depois do fim diz o fim no nome falado (item 7)');
  t.click('modo', { v: 'contrato' });
  ok(/ago\/27/.test(t.host.innerHTML.slice(t.host.innerHTML.indexOf('data-cid="D"'))), 'cartão: a previsão continua com o prazo previsto (d.fim, ago/27)');
  // 1b. prazo antigo confirmado em ago/26 e aditivo do SIAC em dez/26: set/26 é mês que falta, não depois do fim
  var E = ct('E', [med(1, '2026-06', 100), med(2, '2026-08', 100)], [{ fim: 'exec', data: '2026-08-31' }], { ficha: { pi_vigente: 10000, termino_execucao: '2026-12-31' } });
  t = abreMes([E, X]); h = t.host.innerHTML; q = quadDe(h, 'E', M(2026, 9));
  ok(/\bmd-pend\b/.test(q.cls) && !/md-depois/.test(q.cls) && q.nome.includes('ainda não saiu no SIAC') && !/\bmd-mesfim\b/.test(quadDe(h, 'E', M(2026, 8)).cls), 'aditivo no SIAC: set/26 do E ainda falta (fim em dez/26, como a coluna Fim)');
  // 3. cabeçalho k/m e singular: G1 mede mai, jun, jul; G2 mede mai, jul, ago (buraco em jun)
  var G1 = ct('G1', [med(1, '2026-05', 100), med(2, '2026-06', 100), med(3, '2026-07', 100)], [{ fim: 'exec', data: '2027-12-31' }]);
  var G2 = ct('G2', [med(1, '2026-05', 100), med(2, '2026-07', 100), med(3, '2026-08', 100)], [{ fim: 'exec', data: '2027-12-31' }]);
  t = abreMes([G1, G2]); h = t.host.innerHTML;
  ok(h.includes('>jun/26<small>1/2</small>') && h.includes('aria-label="jun/26, 1 de 2 contratos com medição"'), 'cabeçalho com buraco: 1/2 e "1 de 2 contratos" (antes 1/1)');
  ok(h.includes('>ago/26<small>falta 1</small>') && h.includes('aria-label="ago/26, 1 de 2 contratos com medição, falta 1 no SIAC"'), 'cabeçalho no singular: "falta 1"');
  t.click('mes', { v: String(M(2026, 6)) }); h = t.host.innerHTML;
  ok(resDe(h).includes('1 de 2 contratos com medição no mês') && subDe(h) === '1 de 2 contratos já mediu · 1 medição', 'lista do mês com o mesmo "de M" do resumo: ' + subDe(h));
  t.click('tipomes', { v: 'conserva' });
  t = abreMes([G1]); h = t.host.innerHTML;
  ok(h.includes('aria-label="jun/26, 1 de 1 contrato com medição"') && resDe(h).includes('1 de 1 contrato com medição no mês'), 'um contrato só: "1 de 1 contrato"');
  // 4a. o mês padrão é refeito enquanto os contratos chegam; depois da escolha, fica
  var P1 = ct('P1', [med(1, '2026-06', 100), med(2, '2026-07', 100)], [{ fim: 'exec', data: '2027-12-31' }]);
  var P2 = ct('P2', [med(1, '2026-05', 100), med(2, '2026-06', 100)], [{ fim: 'exec', data: '2027-12-31' }]);
  var dados = { P1: P1.a };
  t = tela([P1.c, P2.c], dados); t.click('modo', { v: 'mes' });
  ok(resDe(t.host.innerHTML).startsWith('Mês escolhido: jul/26'), 'só P1 carregado: abre em jul/26');
  dados.P2 = P2.a; t.estados.P2 = 'ok'; t.area.render();
  ok(resDe(t.host.innerHTML).startsWith('Mês escolhido: jun/26'), 'P2 chegou (sem jul/26): o mês padrão é refeito para jun/26');
  t.click('mes', { v: String(M(2026, 5)) }); t.area.render();
  ok(resDe(t.host.innerHTML).startsWith('Mês escolhido: mai/26'), 'depois da escolha da pessoa, o mês fica');
  // 4b. só os 12 últimos meses fechados: um contrato parado desde dez/24 não puxa o mês para trás
  var H = ct('H', [med(1, '2024-11', 100), med(2, '2024-12', 100)]);
  var I = ct('I', [med(1, '2026-08', 100), med(2, '2026-09', 100)], [{ fim: 'exec', data: '2027-12-31' }]);
  t = abreMes([H, I]); h = t.host.innerHTML;
  ok(resDe(h).startsWith('Mês escolhido: set/26') && h.includes('data-v="' + M(2026, 9) + '" aria-pressed="true"'), 'nenhum mês completo nos 12 últimos: abre no mais recente (set/26), não em dez/24');
  // 6. quadrado com duas medições, estorno, retificada
  var R = ct('R', [med(1, '2026-06', 100), med(2, '2026-07', 100), med(3, '2026-07', -100), med(4, '2026-08', 0), med(5, '2026-08', 0), med(6, '2026-09', 500)], [{ fim: 'exec', data: '2027-12-31' }]);
  R.a.medicoes[5].retificada = true;
  t = abreMes([R]); h = t.host.innerHTML;
  q = quadDe(h, 'R', M(2026, 7));
  ok(q.txt === '2ª +1' && /\bmd-med\b/.test(q.cls) && !/md-zero/.test(q.cls), 'estorno que soma zero (100 e -100) não é zerada (6b)');
  q = quadDe(h, 'R', M(2026, 8));
  ok(q.txt === '4ª +1' && /\bmd-zero\b/.test(q.cls), 'duas medições zeradas no mês: zerada');
  q = quadDe(h, 'R', M(2026, 9));
  ok(q.nome.includes('6ª medição, set/26: retificada, R$ 500,00 PI'), 'retificada no nome falado e no title (6c): ' + q.nome);
  t.click('mes', { v: String(M(2026, 9)) }); h = t.host.innerHTML;
  ok(h.includes('· 6ª medição · retificada</small>') && h.includes('aria-label="Abrir a 6ª medição (retificada) de CT R/2026'), 'retificada na lista do mês (6c)');
  t.click('celula', { cid: 'R', v: String(M(2026, 7)) }); h = t.host.innerHTML;
  ok(!h.includes('md-caminho-ct') && resDe(h).startsWith('Mês escolhido: jul/26') && h.includes('<h2 id="mdMesLista" tabindex="-1">jul/26'), 'quadrado com duas medições escolhe o mês e fica na lista dele (6a)');
}
try { calculos(); acessos(); reais(); oaes(); desenho(); a3(); bordas430(); porMes431(); porMes431Neon(); } catch (e) { console.error(e); process.exitCode = 1; }
if (!process.exitCode) corrida().then(pontosCriticos).then(fila).then(function () { console.log(testes + ' verificações de medições passaram.'); }, function (e) { console.error(e); process.exitCode = 1; });
