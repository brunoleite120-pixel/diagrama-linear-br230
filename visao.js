// Visão geral: todos os contratos numa rodovia só, em escala de km. Só na tela; o PDF oficial continua em cada contrato.
// Uma faixa por contrato. O trecho aparece com o comprimento real quando cabe (3 px ou mais); curto demais para a escala
// vira um símbolo; símbolos que se encostam viram um círculo com a quantidade (tocar aproxima). Zoom pelos botões,
// pinça, Ctrl + roda do mouse; arrastar para os lados. O cartão do ponto leva ao contrato (editor) ou ao mapa.
// Na barra do desenho, [Tudo] [Contratos ▾]: a caixa seletora marca os contratos mostrados (cada marcação filtra e
// enquadra na hora; nada marcado = "Tudo"). A escolha fica guardada no aparelho; desenho, cartões, chips e lista a seguem.
(function () {
  'use strict';

  // localidades tiradas dos nomes dos segmentos do SNV (202607A), só para orientar: não são divisas municipais
  var LOCAIS = [['Novo Repartimento', 301.3], ['Pacajá', 406.9], ['Anapu', 488.5], ['Belo Monte', 563.7], ['Altamira', 624.7],
    ['Brasil Novo', 697.8], ['Medicilândia', 741.7], ['Uruará', 848.8], ['Placas', 909.8], ['Rurópolis', 999.8]];
  // situações na ordem dos filtros, com as cores do app (STATUS e OAE_STATUS em app.js)
  var SIT_C = [['Concluído', '#1E9E55', 'concluído', 'concluídos'], ['Ativo', '#2B5797', 'ativo', 'ativos'],
    ['Parado', '#D93025', 'parado', 'parados'], ['Sem atividade', '#7A8580', 'sem atividade', 'sem atividade']];
  // pontes e segmentos da conservação (v121): as não conformidades (NC) da supervisão, nas cores de app.js (pointInfo)
  var SIT_O = [['Não conformidade aberta', '#F2A93B', 'com NC aberta', 'com NC aberta'], ['NC em correção', '#2B5797', 'com NC em correção', 'com NC em correção'],
    ['Sem não conformidade', '#7A8580', 'sem NC', 'sem NC']];
  // tela inicial no modo Medições (o padrão): pontes e segmentos pela medição (verde = serviço medido ali)
  var SIT_M = [['Medido', '#1E9E55', 'medido', 'medidos'], ['Sem medição', '#7A8580', 'sem medição', 'sem medição']];
  // a pior situação de um grupo pinta a borda do círculo
  var PESO = { 'Parado': 4, 'Não conformidade aberta': 4, 'Ativo': 2, 'NC em correção': 2, 'Sem atividade': 1, 'Sem não conformidade': 1, 'Medido': 1, 'Sem medição': 1 };
  var COR = {};
  SIT_C.concat(SIT_O, SIT_M).forEach(function (s) { COR[s[0]] = s[1]; });
  var MIN_KM = 1.5;   // menor trecho na tela, em km
  // km plausível na rodovia: fora disso é erro de digitação (ex.: 84880 em vez de 848,80) e não entra no desenho
  // (a faixa do eixo SNV com 50 km de folga; sem o eixo, 0 a 5.000)
  var KMS = null;
  function noKm(v) {
    if (!KMS) { var s = window.SNV_BR230 && window.SNV_BR230.segmentos; KMS = s && s.length ? [s[0].kmIni - 50, s[s.length - 1].kmFim + 50] : [0, 5000]; }
    return v != null && v >= KMS[0] && v <= KMS[1];
  }

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; });
  }
  // um formatador por número de casas: toLocaleString cria um Intl.NumberFormat novo a cada chamada (pesa no arrasto)
  var NF = {};
  function nf(n, d) { var f = NF[d] || (NF[d] = new Intl.NumberFormat('pt-BR', { minimumFractionDigits: d, maximumFractionDigits: d })); return f.format(Number(n)); }
  // km como no mapa: "794,5", "794.5", "km 794,5", "1.006,9" ou estaca "794+500"; sem km, null
  function kmBusca(q) {
    var t = String(q).replace(/\s/g, '').replace(/^(km|estaca)/i, ''), est = /^(\d+)\+(\d{1,3})$/.exec(t);
    if (!est && t.indexOf(',') >= 0) t = t.replace(/\./g, '').replace(',', '.');
    var n = est ? Number(est[1]) + Number(est[2]) / 1000 : Number(t);
    return t && isFinite(n) && /\d/.test(q) ? n : null;
  }
  function pc(v) { return (Math.round(v * 1000) / 1000) + '%'; }
  function num(v) { var n = Number(v); return v != null && v !== '' && isFinite(n) ? n : null; }
  // 731 (c.kmLocal): km próprio do ramal. Só no desenho, a raia começa no c.posEixo (624,70, sob o contorno planejado do 264);
  // os textos mostram o km local
  function kmVis(c, k) { return k != null && c.kmLocal && typeof c.posEixo === 'number' ? c.posEixo + (k - (c.kmIni || 0)) : k; }
  function kmDesl(c) { return c.kmLocal && typeof c.posEixo === 'number' ? c.posEixo - (c.kmIni || 0) : 0; }
  // 709 (o.kmMp, do app.js): os textos mostram o km das MPs (o do contrato pela régua); o km do site fica só no desenho. Sem o
  // km das MPs (outro contrato, ou sem a régua no aparelho), null
  var kmMpFn = null;
  function kmMp(c, k) { var v = kmMpFn && k != null ? kmMpFn(c, k) : null; return typeof v === 'number' && isFinite(v) ? v : null; }
  function kmTxt(x, ate) {
    if (x.p.kmLocal != null && x.p.kmIni == null) return 'km local ' + nf(x.p.kmLocal, 2);   // OAE na travessia de Altamira
    var d = kmDesl(x.c), a = kmMp(x.c, x.km);
    if (a != null) return 'km MP ' + nf(a, 2) + (ate ? ' a ' + (kmMp(x.c, x.kf) != null ? nf(kmMp(x.c, x.kf), 2) : '?') : '');
    return (d ? 'km local ' : 'km ') + (x.p.kmConferir ? '~' : '') + nf(x.km - d, 2) + (ate ? ' a ' + nf(x.kf - d, 2) : '');
  }
  // faixa de km do contrato no cartão e na caixa "Contratos": "km 301,3 – 999,8"; no 709, a das MPs ("km MP 301,1 – 999,6")
  function kmFaixaTxt(c, f) {
    var a = kmMp(c, f[0]), b = kmMp(c, f[1]);
    return a != null && b != null ? 'km MP ' + nf(a, 1) + ' – ' + nf(b, 1) : 'km ' + nf(f[0], 1) + ' – ' + nf(f[1], 1);
  }
  // nomes do contrato: o app.js passa os seus em o.nomes. Esta cópia curta, com a mesma regra, vale quando eles não vêm:
  // nome de tela pelo tipo e número ("Pontos Críticos 314"), nome formal com o Lote da licitação e o nº do CT, ordem fixa
  // dos tipos (pontos críticos, conservação, pontes) e os rótulos da caixa "Contratos" e das raias
  function nomesPadrao() {
    // sinal: o grupo da conservação com rotuloTipo 'sinal' (709), "Sinalização" no nome e logo antes das pontes
    var PAL = { pc: 'Pontos Críticos', conserva: 'Conservação', oae: 'Proarte', sinal: 'Sinalização' }, ORD = ['pc', 'conserva', 'oae'], GRS = ['pc', 'conserva', 'sinal', 'oae'];
    var CUR = { pc: 'p. críticos', conserva: 'conserv.', oae: 'OAEs', sinal: 'sinaliz.' };
    function lp(v) { return v == null ? '' : String(v).trim().replace(/\s+/g, ' '); }
    function tipo(c) { return c && c.tipo === 'oae' ? 'oae' : c && c.tipo === 'conserva' ? 'conserva' : 'pc'; }
    function grupo(c) { return c && c.rotuloTipo === 'sinal' && tipo(c) === 'conserva' ? 'sinal' : tipo(c); }
    function tp(x) { return typeof x === 'string' ? (PAL[x] ? x : 'pc') : grupo(x); }
    function numeroCurto(c) { var m = /(\d{3,})\s*\/\s*\d{4}/.exec(lp(c && c.numero)); return m ? String(Number(m[1])) : ''; }
    function nome(c) { if (!c) return ''; var n = numeroCurto(c); return n ? PAL[grupo(c)] + ' ' + n : lp(c.lote) || PAL[grupo(c)]; }
    function loteReal(c) { var l = lp(c && c.lote); return /^lote\b/i.test(l) ? l : ''; }
    function numeroCT(c) { var n = lp(c && c.numero); return n ? 'CT ' + n : ''; }
    function formal(c) { return c ? [loteReal(c), numeroCT(c)].filter(Boolean).join(' · ') || nome(c) : ''; }
    function completo(c) { var out = []; [nome(c), loteReal(c), numeroCT(c)].forEach(function (x) { if (x && out.indexOf(x) < 0) out.push(x); }); return out.join(' · '); }
    // a conservação vai pela posição no eixo (km inicial, ou posEixo no contrato fora do eixo), como ctOrdem no app.js
    function ordem(lista) {
      return (lista || []).map(function (c, i) {
        var t = grupo(c), k = t !== 'conserva' ? null : typeof c.posEixo === 'number' ? c.posEixo : typeof c.kmIni === 'number' ? c.kmIni : null;
        return { c: c, i: i, t: GRS.indexOf(t), k: k, n: Number(numeroCurto(c)) || Infinity };
      })
        .sort(function (a, b) {
          return a.t - b.t || (a.k == null) - (b.k == null) || (a.k != null && a.k !== b.k ? a.k - b.k : 0) || (a.n < b.n ? -1 : a.n > b.n ? 1 : 0) || a.i - b.i;
        })
        .map(function (x) { return x.c; });
    }
    return { tipo: tipo, grupo: grupo, grupos: GRS.slice(), numeroCurto: numeroCurto, nome: nome, loteReal: loteReal, numeroCT: numeroCT, formal: formal, completo: completo, ordem: ordem,
      tipos: ORD.slice(), palavra: function (t) { return PAL[tp(t)]; }, curto: function (t) { return CUR[tp(t)]; } };
  }
  // filtro de situação por tipo de contrato: cada tipo conta à parte (antes o 'c:' juntava tudo que não era ponte)
  var PRE = { pc: 'c:', conserva: 's:', oae: 'o:' };
  var SIT_GR = [['pc', 'Pontos críticos · situação'], ['conserva', 'Conservação · segmentos'], ['oae', 'Proarte · OAEs']];
  // a busca não liga para acento nem maiúscula ("conservacao", "criticos")
  function semAc(s) { s = String(s == null ? '' : s).toLowerCase(); return s.normalize ? s.normalize('NFD').replace(/[\u0300-\u036f]/g, '') : s; }
  // "A", "A e B", "A, B e C"
  function eLista(a) { return a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' e ' + a[a.length - 1]; }
  function mapaDe(a) { if (!a) return null; var m = {}; a.forEach(function (k) { m[k] = true; }); return m; }
  // escolha da caixa "Contratos", guardada no aparelho (sem armazenamento, vale só nesta visita):
  // sel = ids marcados (null = Tudo); vistos = ids que existiam na última escolha (os que chegarem depois são "novo")
  function idsDe(v) { return Array.isArray(v) ? v.filter(function (x) { return typeof x === 'string' && x; }) : null; }
  function lerFiltro(chave) {
    try {
      var j = JSON.parse(localStorage.getItem(chave) || 'null'), s = j && idsDe(j.sel);
      return { sel: s && s.length ? s : null, vistos: (j && idsDe(j.vistos)) || null };
    } catch (e) { return { sel: null, vistos: null }; }
  }
  function gravarFiltro(chave, f) { try { localStorage.setItem(chave, JSON.stringify(f)); } catch (e) { /* sem armazenamento: vale só nesta visita */ } }
  // km de atuação: a união dos trechos (sem contar duas vezes o que se sobrepõe)
  function uniao(xs) {
    var a = xs.map(function (x) { return [x.km, x.kf]; }).sort(function (u, w) { return u[0] - w[0]; }), t = 0, s = null, e = null;
    a.forEach(function (r) { if (e == null || r[0] > e) { if (e != null) t += e - s; s = r[0]; e = r[1]; } else e = Math.max(e, r[1]); });
    return e == null ? 0 : t + e - s;
  }

  function VisaoGeral(o) {
    // mais: <details> "Serviços" do cartão (null = padrão do aparelho); ct: a caixa seletora "Contratos" aberta
    // (fica aberta entre os redesenhos, enquanto a pessoa marca vários)
    var host = o.host, st = { k0: null, k1: null, sel: null, off: {}, q: '', mais: null, ct: false, lst: {} };
    var W = 0, F = [0, 100], raf = 0, ptrs = {}, gesto = null, semClique = 0, cacheIt = null, ultW = 0;
    // grupoDe: item → data-fid do grupo que o contém no último desenho (ao fechar o cartão, o foco volta a ele);
    // ptrTipo/toque: o clique veio do dedo ou da caneta (o foco não volta ao campo de busca: o teclado virtual reabriria);
    // avisado: o #vgAviso tem texto (o render() só o limpa quando há o que limpar, e não a cada quadro do arrasto);
    // ptrEm: hora do último toque ou clique; refoco: o render() está devolvendo o foco (nenhum dos dois fecha a caixa)
    var grupoDe = {}, ptrTipo = '', toque = false, avisado = false, ptrEm = 0, refoco = false;
    // N: funções de nome (as do app.js por cima da cópia curta). filtro: a escolha da caixa "Contratos"; selM e vistosM são
    // os mesmos ids como mapa, para o "está no filtro?" ser uma consulta por id
    var N = nomesPadrao();
    if (o.nomes) Object.keys(o.nomes).forEach(function (k) { N[k] = o.nomes[k]; });
    // cor de cada contrato (pedido de 12/11/2026), a mesma no mapa de todos, nas raias, na caixa "Contratos" e nos cartões.
    // Fixas para os contratos de hoje; vizinhos do mesmo lado da rodovia nunca parecidos; sem o verde, o azul e o vermelho
    // da situação. Contrato novo de pontos críticos ou conservação: a próxima cor livre, na ordem do km. A sinalização
    // (709) e as pontes ficam neutras (null): cobrem a rodovia toda
    var COR_CT = { 'ct-267': '#00ACC1', 'ct-314': '#C2185B', 'ct-315': '#F9A825', 'ct-558': '#7E57C2', 'ct-310': '#EF8A00', 'ct-419': '#00897B',
      'ct-264': '#6D4C41', 'ct-665': '#9E9D24', 'ct-437': '#3949AB', 'ct-438': '#D4572A',
      // 731 (travessia urbana de Altamira): rosa claro, longe do roxo do 558 e das OAEs não atendidas (pedido de 12/11/2026)
      'ct-731': '#F06292' };
    var COR_LIVRE = ['#8E24AA', '#00838F', '#AD1457', '#5D4037', '#E65100', '#283593', '#00695C', '#827717'], CORES = {};
    function grupoCt(c) { return c.oaes230 ? 'oae' : N.grupo ? N.grupo(c) : N.tipo(c); }
    // v225 (pedido de 27/11/2026): o nome da OAE na visão geral com "Ponte" na frente ("Butique" → "Ponte Butique"), nas raias,
    // no cartão, nas listas, na busca e no mapa; a que já diz o que é (ponte, pontilhão, viaduto, passarela, passagem, bueiro,
    // galeria, túnel) fica igual. O cadastro não muda; ponto crítico e segmento ficam como estão
    function nomeP(x) {
      var n = x.p.nome;
      if (!x.oae || n == null || !String(n).trim()) return n;
      n = String(n).trim();
      return /^(ponte|pontilh[aã]o|viaduto|passarela|passagem|bueiro|galeria|t[uú]nel)(\s|$)/i.test(n) ? n : 'Ponte ' + n;
    }
    function coresCt(todos) {
      var m = {}, usadas = {};
      todos.forEach(function (c) { if (COR_CT[c.id]) { m[c.id] = COR_CT[c.id]; usadas[COR_CT[c.id]] = true; } });
      var livres = COR_LIVRE.filter(function (h) { return !usadas[h]; }), i = 0;
      todos.filter(function (c) { var g = grupoCt(c); return !m[c.id] && (g === 'pc' || g === 'conserva'); })
        .sort(function (a, b) { return (num(a.kmIni) || 0) - (num(b.kmIni) || 0) || String(a.id).localeCompare(String(b.id)); })
        .forEach(function (c) { m[c.id] = livres.length ? livres[i++ % livres.length] : '#3B4540'; });
      return m;
    }
    function corCt(c) { return (c && CORES[c.id]) || null; }
    // a cor bem clara (faixa do contrato na raia): mistura com o branco
    function clara(h, t) {
      var n = parseInt(String(h).slice(1), 16);
      if (!isFinite(n)) return '';
      var r = n >> 16, g = (n >> 8) & 255, b = n & 255, f = function (v) { return Math.round(v + (255 - v) * t); };
      return 'rgb(' + f(r) + ',' + f(g) + ',' + f(b) + ')';
    }
    kmMpFn = typeof o.kmMp === 'function' ? o.kmMp : null;
    var FILTRO_KEY = 'diagrama-linear-visao-contratos-' + ((window.AMBIENTE && window.AMBIENTE.nome) || 'oficial');
    var filtro = lerFiltro(FILTRO_KEY), selM = mapaDe(filtro.sel), vistosM = mapaDe(filtro.vistos);
    // modo das pontes e da conservação: 'med' (Medições, o padrão) ou 'nc' (Não conformidades: só as NC acesas). Quem não
    // vê as medições fica no 'nc'. Os pontos críticos não mudam. A tela sempre abre em Medições (combinado em 26/10/2026):
    // o 'nc' vale só nesta aba (sessionStorage); guardado no aparelho, prendia a tela em "sem NC", toda cinza (28/10/2026)
    var MODO_KEY = 'diagrama-linear-visao-modo';
    try { localStorage.removeItem(MODO_KEY); } catch (e) { /* sem armazenamento */ }
    st.modo = (function () { try { return sessionStorage.getItem(MODO_KEY) === 'nc' ? 'nc' : 'med'; } catch (e) { return 'med'; } })();
    // o botão só aparece para quem tem as duas partes: só as medições fica em 'med', só o acompanhamento em 'nc'
    function temMed() { return !!(o.temMed && o.temMed()); }
    function temNC() { return o.temNC ? !!o.temNC() : !(o.publico && o.publico()); }
    function doisModos() { return temMed() && temNC(); }
    // sem nenhuma das duas (sem código): '' (nada apagado e sem a legenda de cores)
    function modo() { return temMed() && temNC() ? st.modo : temMed() ? 'med' : temNC() ? 'nc' : ''; }
    function sitsDe(tp) { return tp === 'pc' ? SIT_C : modo() === 'med' ? SIT_M : SIT_O; }
    // faixa "OAEs 230" (c.oaes230, montada pelo app.js): 'na' só as não atendidas pelo Proarte (o padrão) ou 'todas', também
    // as do 424 (p._at). A escolha fica no aparelho
    var M230_KEY = 'diagrama-linear-visao-oaes230';
    st.m230 = (function () { try { return localStorage.getItem(M230_KEY) === 'todas' ? 'todas' : 'na'; } catch (e) { return 'na'; } })();
    // "Todas" só vale com o Proarte 424 fora da tela: com ele mostrado, as do 424 ficam só na faixa dele (pedido de 28/10/2026)
    function todas230(d, c) { return st.m230 === 'todas' && !(c && d.dentro[c.de]); }
    function m230(v) { st.m230 = v === 'todas' ? 'todas' : 'na'; try { localStorage.setItem(M230_KEY, st.m230); } catch (e) { /* vale só nesta visita */ } }
    // [Só não atendidas] [Todas] (na caixa "Contratos" e no cartão da faixa)
    function botoes230(fid) {
      return '<div class="vg-m230" role="group" aria-label="OAEs 230 mostradas">' + [['na', 'Só não atendidas'], ['todas', 'Todas (com as do 424)']].map(function (m) {
        return '<button type="button" data-vg="m230" data-m="' + m[0] + '" data-fid="' + fid + ':' + m[0] + '" aria-pressed="' + (st.m230 === m[0]) + '">' + m[1] + '</button>';
      }).join('') + '</div>';
    }

    // v174: Raias | Mapa. No computador o botão no alto da visão escolhe, e o aparelho guarda a escolha; no celular e no tablet
    // a barra de baixo do app escolhe (o.formaFixa: Geral = raias, Mapa = mapa). Sem o mapa (sem código, ou sem o Leaflet), raias.
    // O mapa (mapa.js, opts.geral) é criado uma vez, na primeira vez que alguém escolhe Mapa (o.mapa), e fica fora do
    // host.innerHTML: o render() o põe de volta no lugar a cada desenho, sem recriar o Leaflet
    var FORMA_KEY = 'diagrama-linear-visao-forma', MG = null, MGfalhou = false;
    st.forma = (function () { try { return localStorage.getItem(FORMA_KEY) === 'mapa' ? 'mapa' : 'raias'; } catch (e) { return 'raias'; } })();
    function temMapaG() { return !!o.mapa && !!(typeof o.temMapa === 'function' ? o.temMapa() : o.temMapa); }
    function formaFixa() { var f = o.formaFixa ? o.formaFixa() : null; return f === 'mapa' || f === 'raias' ? f : null; }
    function forma() { return !temMapaG() ? 'raias' : formaFixa() || st.forma; }
    function mapaG() {
      if (!MG && !MGfalhou && o.mapa) {
        MG = o.mapa({ legendaFora: true, onSel: seguro(noMapaSel), onMove: seguro(noMapaMove),
          onCt: seguro(function (id) { o.contratos().forEach(function (c) { if (c.id === id) o.onAbrir(c, null); }); }),
          // v194: o cartão de um contrato abriu no mapa: a folha do item fecha (um cartão por vez)
          onCtCartao: seguro(function () { if (st.sel) fechar(); }),
          temFotos: function () { return !!(o.onFotosCt && o.temFotos && o.temFotos()); },
          onFotosCt: seguro(function (id) { o.contratos().forEach(function (c) { if (c.id === id && o.onFotosCt) o.onFotosCt(c); }); }) }) || null;
        if (!MG) MGfalhou = true;
      }
      return MG;
    }
    var CAM_S = '<svg width="11" height="11" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M2 5h3l1.5-2h3L11 5h3v8H2z"/><circle cx="8" cy="9" r="2.3"/></svg>';
    function cel() { return !!(window.matchMedia && window.matchMedia('(max-width: 700px)').matches); }
    // a lista do último desenho: achar(), a busca e os cliques usam a mesma, sem recalcular a situação de cada ponto.
    // lista: os itens de todos os contratos (a busca procura em todos); on: só os dos contratos mostrados (x.on).
    // todos: os contratos na ordem fixa (tipo e número); mostra: os do filtro. Os contadores (sem km, km fora) e a faixa
    // de km de cada contrato (fx) saem aqui, uma vez por desenho, e não a cada quadro do arrasto
    function itens() {
      if (cacheIt) return cacheIt;
      var out = [], dentro = [], semKm = 0, fora = 0, foraC = 0, fx = {}, por = {}, on = {}, novos = {};
      var todos = N.ordem(o.contratos()), mostra = selM ? todos.filter(function (c) { return selM[c.id]; }) : todos, md = modo();
      CORES = coresCt(todos);
      // escolha: há contratos marcados aqui (todos marcados continuam marcados: mostra tudo, sem "fora do filtro");
      // ativo: a escolha deixa algum de fora. Nenhum dos escolhidos está aqui (excluído, ou ainda não chegou do banco):
      // mostra todos, com aviso, e a escolha continua guardada (uma carga parcial não a apaga). Com um contrato só não há
      // caixa: o guardado não vale, sem ser apagado
      var escolha = !!selM && mostra.length > 0 && todos.length > 1, ativo = escolha && mostra.length < todos.length;
      var aviso = !!selM && !mostra.length && todos.length > 1;
      if (!escolha) mostra = todos;
      mostra.forEach(function (c) { on[c.id] = true; });
      todos.forEach(function (c) {
        var oae = o.isOae(c), pre = PRE[N.tipo(c)], ok = !!on[c.id], xs = [];
        // chegou depois da última escolha e não está nela: fica desligado, com a marca "novo", até a pessoa mexer no filtro
        // (o guardado que chega depois, como na carga parcial, aparece escolhido e sem a marca)
        if (ativo && vistosM && !vistosM[c.id] && !ok) novos[c.id] = true;
        // km do contrato fora da rodovia: não entra na faixa (faixaDe), mas entra no aviso
        if (ok && [c.kmIni, c.kmFim].some(function (v) { var n = kmVis(c, num(v)); return n != null && !noKm(n); })) foraC++;
        // conservação (passo 2.4): os segmentos entram como trechos, na cor da pior situação do segmento
        c.pontos.forEach(function (p) {
          if (c.oaes230 && p._at && (st.m230 !== 'todas' || on[c.de])) return;
          // travessia de Altamira (km próprio): desenhada em p.kmDesenho, como a raia do 731
          var km = p.kmDesenho != null ? num(p.kmDesenho) : kmVis(c, num(p.kmIni)), kf = p.kmDesenho != null ? km : kmVis(c, num(p.kmFim));
          if (km == null) { if (ok) semKm++; return; }
          if (!noKm(km)) { if (ok) fora++; return; }
          if (kf != null && !noKm(kf)) { if (ok) fora++; kf = null; }   // km final fora da rodovia: avisa e desenha só no km inicial
          if (kf == null || kf < km) kf = km;
          var inf = o.info(p, md);
          // no modo NC, o que não tem NC fica apagado
          xs.push({ c: c, p: p, oae: oae, km: km, kf: kf, key: c.id + ':' + p.id, st: inf.status, cor: inf.color, inf: inf, fk: pre + inf.status, on: ok,
            nc: inf.nc || null, apag: md === 'nc' && !inf.nc && !c.oaes230 });   // v272 (D2): vale também para os pontos críticos
        });
        fx[c.id] = faixaDe(c, xs);
        por[c.id] = xs;
        out.push.apply(out, xs);
        if (ok) dentro.push.apply(dentro, xs);
      });
      return (cacheIt = { lista: out, on: dentro, semKm: semKm, fora: fora, foraC: foraC, todos: todos, mostra: mostra, dentro: on,
        escolha: escolha, ativo: ativo, aviso: aviso, novos: novos, fx: fx, por: por });
    }
    // OAE do 424 repetida na faixa "OAEs 230" (modo Todas, p._at): na lista do trecho e na busca fica só a do Proarte 424.
    // A cópia só aparece sozinha quando o 424 está fora do filtro e a faixa OAEs 230 está mostrada
    function copia230(x, d) { return !!(x.c.oaes230 && x.p._at && (d.dentro[x.c.de] || !x.on)); }
    // nomes em cima das marcas de uma raia, sem um cobrir o outro: o escolhido primeiro; os outros, da esquerda para a
    // direita, no centro da marca ou empurrados até quase a ponta do nome (o nome continua em cima da marca). Antes só
    // cabia centrado, e dois nomes vizinhos a 60 px (Pilão e Para Pedro, 1,5 km) perdiam um deles (28/10/2026).
    // Sem lugar em cima, o nome vai para a linha de baixo da marca (Paraná, Penetecal II, P5 do 314; 29/10/2026)
    function rotulos(cand) {
      var ocup = [[], []], h = '';
      function livre(l, a, b) { return ocup[l].every(function (o) { return b + 4 <= o[0] || a >= o[1] + 4; }); }
      function poe(r) {
        var folga = Math.max(0, r.lw / 2 - 8), lim0 = -2 + r.lw / 2, lim1 = W + 2 - r.lw / 2;
        var tenta = [0], k, l;
        for (k = 2; k <= folga; k += 2) tenta.push(k, -k);
        for (l = 0; l < (r.sel ? 1 : 2); l++) {
          for (k = 0; k < tenta.length; k++) {
            var c = r.cx + tenta[k];
            if (c < lim0 || c > lim1 || !livre(l, c - r.lw / 2, c + r.lw / 2)) continue;
            ocup[l].push([c - r.lw / 2, c + r.lw / 2]);
            h += '<span class="vg-rot' + (l ? ' baixo' : '') + (r.sel ? ' sel' : '') + '" style="left:' + pc(c / W * 100) + '">' + esc(r.txt) + '</span>';
            return;
          }
        }
      }
      cand.filter(function (r) { return r.sel; }).forEach(poe);
      cand.filter(function (r) { return !r.sel; }).forEach(poe);
      return h;
    }
    function faixaDe(c, its) {
      var a = kmVis(c, num(c.kmIni)), b = kmVis(c, num(c.kmFim));
      if (!noKm(a)) a = null;
      if (!noKm(b)) b = null;
      if (a != null && b != null && a > b) { var t = a; a = b; b = t; }   // km do contrato digitado no sentido inverso
      its.forEach(function (x) { if (x.c === c) { a = a == null ? x.km : Math.min(a, x.km); b = b == null ? x.kf : Math.max(b, x.kf); } });
      return a == null || b == null ? null : [a, b];
    }
    // a faixa total (limite do zoom, do arrasto e do minimapa) é a dos contratos mostrados (cs), pela faixa já medida (fx).
    // Marcar contratos enquadra esta faixa: a folga (3% do trecho, pelo menos 0,5 km e uns 16 px) não corta o círculo da ponta
    function faixaTotal(cs, fx, wpx) {
      var a = Infinity, b = -Infinity;
      cs.forEach(function (c) { var f = fx[c.id]; if (f) { a = Math.min(a, f[0]); b = Math.max(b, f[1]); } });
      if (!isFinite(a) || !isFinite(b) || b - a < MIN_KM) return [isFinite(a) ? a - 5 : 0, isFinite(a) ? a + 5 : 100];
      var pad = Math.max((b - a) * 0.03, 0.5, (b - a) * 16 / Math.max(wpx, 200));
      return [a - pad, b + pad];
    }
    // faixa do desenho: a dos contratos mostrados; se nenhum deles tem km (contrato novo), a de todos (o desenho não cai
    // na janela 0–100) e o render() avisa
    function semFaixa(d) { return d.ativo && !d.mostra.some(function (c) { return d.fx[c.id]; }); }
    function faixaMostrada(d) { return faixaTotal(semFaixa(d) ? d.todos : d.mostra, d.fx, W); }
    // o trecho dos contratos (sem a folga do desenho); nenhum com km: null
    function envoltoria(cs, fx) {
      var a = Infinity, b = -Infinity;
      cs.forEach(function (c) { var f = fx[c.id]; if (f) { a = Math.min(a, f[0]); b = Math.max(b, f[1]); } });
      return isFinite(a) && isFinite(b) ? [a, b] : null;
    }
    function lim(a, b) {
      // janela curta demais: completa em volta do centro (e não só para a direita)
      if (b - a < MIN_KM) { var m = (a + b) / 2; a = m - MIN_KM / 2; b = m + MIN_KM / 2; }
      var r = b - a;
      if (r >= F[1] - F[0]) return F.slice();
      if (a < F[0]) a = F[0];
      b = a + r;
      if (b > F[1]) { b = F[1]; a = b - r; }
      return [a, b];
    }
    function ir(a, b) { var r = lim(a, b); st.k0 = r[0]; st.k1 = r[1]; render(); }
    // um desenho por quadro no arrasto, na pinça e na roda; os dados não mudam no gesto: reaproveita a lista (itens)
    function agenda() { if (!raf) raf = requestAnimationFrame(seguro(function () { raf = 0; render(false, true); })); }
    // erro num evento da visão (dado estranho): volta a busca, o cartão e a caixa ao padrão e o app mostra o contrato,
    // como no renderAll
    function seguro(f) {
      return function (e) { try { return f(e); } catch (er) { if (!o.onErro) throw er; st.q = ''; st.sel = null; st.ct = false; o.onErro(er); } };
    }
    function achar(key) { var r = null; itens().lista.forEach(function (x) { if (x.key === key) r = x; }); return r; }
    function trk() { return host.querySelector('.vg-trk'); }

    function render(medido, gesto) {
      if (!medido && !gesto) cacheIt = null;
      var mob = cel(), d = itens(), its = d.on, cs = d.mostra;
      ultW = host.clientWidth;
      if (!W) W = Math.max(200, host.clientWidth - (mob ? 24 + 26 + 54 : 40 + 34 + 168 + (st.sel ? 420 : 0)));
      // estava em "Tudo" (a janela cobria a faixa anterior): acompanha a faixa nova (dados do banco, cartão aberto, tela girada)
      var ep = (F[1] - F[0]) * 1e-9, eraTudo = st.k0 != null && st.k0 <= F[0] + ep && st.k1 >= F[1] - ep;
      F = faixaMostrada(d);
      // no mapa, o trecho na tela é o que o mapa mostra (onMove): não passa pelo limite das raias. Mudou por aqui (Ver no mapa,
      // busca de km, filtro, troca de Raias para Mapa): o mapa enquadra o novo trecho depois do desenho
      var noMapa = forma() === 'mapa' && !!mapaG();
      if (noMapa !== !!st.ultMapa) { st.mpK = null; st.ultMapa = noMapa; }
      var segue = noMapa && !!st.mpK && st.k0 === st.mpK[0] && st.k1 === st.mpK[1], mk0 = st.k0, mk1 = st.k1;
      if (st.k0 == null || eraTudo) { st.k0 = F[0]; st.k1 = F[1]; } else { var r0 = lim(st.k0, st.k1); st.k0 = r0[0]; st.k1 = r0[1]; }
      if (segue) { st.k0 = mk0; st.k1 = mk1; }
      var k0 = st.k0, k1 = st.k1, R = k1 - k0, FR = F[1] - F[0];
      var X = function (km) { return (km - k0) / R * 100; }, P = function (km) { return (km - k0) / R * W; };
      var vis = its.filter(function (x) { return x.kf >= k0 && x.km <= k1 && !st.off[x.fk]; });
      var tem = {};   // tipos com contrato mostrado: só eles ganham chips de situação e legenda
      cs.forEach(function (c) { tem[N.tipo(c)] = true; });
      // o contrato do ponto aberto saiu do filtro: o cartão fecha (o foco fica na marcação da caixa, pelo data-fid)
      var sel = st.sel ? achar(st.sel) : null;
      if (sel && !sel.on) sel = null;
      if (st.sel && !sel) { st.sel = null; st.mais = null; }
      var h = '';

      // título; o aviso de km fora da rodovia junta pontos (km inicial ou final) e limites de contrato
      var rod = String((d.todos[0] && d.todos[0].rodovia) || 'BR-230/PA'), nT = d.todos.length;
      var ruins = [d.fora ? d.fora + (d.fora === 1 ? ' item' : ' itens') : '', d.foraC ? d.foraC + (d.foraC === 1 ? ' contrato' : ' contratos') : ''].filter(Boolean).join(' e ');
      var bForma = temMapaG() && !formaFixa() ? '<div class="vg-forma" role="group" aria-label="Forma do desenho">' + [['raias', 'Raias', '<path d="M2 4h12M2 8h12M2 12h12"/>'], ['mapa', 'Mapa', '<path d="M1.5 3.5l4.3-1.5 4.4 1.5 4.3-1.5v10.5l-4.3 1.5-4.4-1.5-4.3 1.5z M5.8 2v10.5 M10.2 3.5V14"/>']].map(function (f) {
        return '<button type="button" data-vg="forma" data-f="' + f[0] + '" data-fid="fm:' + f[0] + '" aria-pressed="' + (forma() === f[0]) + '"><svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true">' + f[2] + '</svg>' + f[1] + '</button>';
      }).join('') + '</div>' : '';
      // v238 (item 11 dos Caminhos): Foto e Galeria na tela inicial do computador, ao lado de Raias | Mapa, fazendo o mesmo
      // que a barra de baixo do celular (a Foto pergunta de qual contrato é; a Galeria abre com todos os contratos). No
      // celular e no tablet a barra de baixo já tem os dois (formaFixa() diz que ela está lá)
      // v278: no computador a barra do alto ganhou a Foto e a Galeria (o.fgNaBarra): aqui não repete
      var naBarra = !!(o.fgNaBarra && o.fgNaBarra());
      var fgF = !formaFixa() && !naBarra && o.onFoto && o.podeFoto && o.podeFoto(), fgG = !formaFixa() && !naBarra && o.onGaleria && o.temFotos && o.temFotos();
      var bFg = fgF || fgG ? '<div class="vg-fg">' +
        (fgF ? '<button type="button" data-vg="foto" data-fid="fg:foto"><svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><path d="M2 5.5h2.3l1-1.5h5.4l1 1.5H14v7H2z"/><circle cx="8" cy="8.8" r="2.3"/></svg>Foto</button>' : '') +
        (fgG ? '<button type="button" data-vg="galeria" data-fid="fg:galeria"><svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><rect x="2" y="2" width="5" height="5" rx="1"/><rect x="9" y="2" width="5" height="5" rx="1"/><rect x="2" y="9" width="5" height="5" rx="1"/><rect x="9" y="9" width="5" height="5" rx="1"/></svg>Galeria</button>' : '') + '</div>' : '';
      if (bFg) bForma = '<div class="vg-head-a">' + bFg + bForma + '</div>';
      h += '<div class="vg-head' + (bForma ? ' com-forma' : '') + '"><div><h2>' + esc(rod) + ' · ' + (d.ativo ? cs.length + ' de ' + nT + (nT === 1 ? ' contrato' : ' contratos') : 'todos os contratos') + '</h2>' +
        '<p>' + (noMapa ? 'No mapa, pelo eixo do SNV.' : 'Em escala de km.') + ' Só na tela: o PDF oficial continua dentro de cada contrato.</p></div>' + bForma +
        '<span class="vg-tot">' + its.length + (its.length === 1 ? ' item' : ' itens') + ' no desenho' + (d.semKm ? ' · <b>' + d.semKm + ' sem km</b> (não aparecem)' : ' · nenhum sem km') +
        (ruins ? ' · <b>' + ruins + ' com km fora da rodovia</b> (confira a vírgula)' : '') + '</span></div>';
      // v207: sem acesso, a tela diz que o conteúdo pede código e mostra o Entrar (no celular ele só existia dentro do menu)
      if (o.publico && o.publico()) {
        h += '<div class="vg-entrar"><div><b>Este conteúdo pede o seu código.</b><span>Os contratos, as fotos e as medições aparecem depois de entrar. Quem não tem código pede ao responsável pela conta.</span></div>' +
          '<button type="button" class="btn primary" data-vg="entrar">Entrar</button></div>';
      }
      // v218: as não conformidades abertas e em correção (no lugar do "Para conferir" das medições), com as de prioridade
      // e desde quando está aberta a mais antiga; abre a lista das NC
      var ncFx = o.ncFaixa ? o.ncFaixa() : null;
      if (ncFx && ncFx.n) {
        var ncFxP = function (n, um, varios) { return n + ' ' + (n === 1 ? um : varios); };
        var ncFxT = [ncFx.ab ? ncFxP(ncFx.ab, 'aberta', 'abertas') : '', ncFx.co ? ncFx.co + ' em correção' : '', ncFx.pri ? ncFxP(ncFx.pri, 'com prioridade', 'com prioridade') : '',
          ncFx.ci ? ncFxP(ncFx.ci, 'com correção informada', 'com correção informada') : ''].filter(Boolean).join(' · ');
        var ncFxD = ncFx.desde ? (ncFx.n === 1 ? 'aberta desde ' : 'a mais antiga desde ') + ncFx.desde + (ncFx.dias ? ' (' + (ncFx.dias === 1 ? '1 dia' : ncFx.dias + ' dias') + ')' : '')
          : '';   // v271 (D3): sem data de abertura, a faixa não diz "antes de…" (a nota da lista explica)
        h += '<button type="button" class="vg-conf vg-nc' + (ncFx.pri ? ' dg' : '') + '" data-vg="lista-nc"><b>' + ncFx.n + (ncFx.n === 1 ? ' não conformidade' : ' não conformidades') + '</b><span class="vg-nc-t">· ' + esc(ncFxT) + '</span>' +
          (ncFxD ? '<span class="vg-nc-d">· ' + esc(ncFxD) + '</span>' : '') + '<span class="vg-conf-ir">Ver<span class="vg-nc-l"> a lista</span> ›</span></button>';   // v242 (C3): uma linha no celular
      }

      // desenho, antes dos cartões e da busca: marcar um contrato só muda o que está embaixo da barra
      // passo da régua pela distância entre marcas: no máximo uma a cada 60–70 px, qualquer que seja a faixa
      var alvoT = R * (mob ? 60 : 70) / W, step = [1, 2, 5, 10, 20, 50, 100, 200, 500].filter(function (t) { return t >= alvoT; })[0] || Math.pow(10, Math.ceil(Math.log10(alvoT))), ticks = [];
      for (var t = Math.ceil(k0 / step) * step; t <= k1; t += step) ticks.push(t);
      // barra: [Tudo] [Contratos ▾] (com um contrato só não há o que escolher), o zoom e o trecho na tela
      if (nT < 2) st.ct = false;
      // Medições | Não conformidades (N): só com pontes ou conservação na tela e para quem vê as medições
      // v236 (item 9 dos Caminhos): o par diz "Pintar por: Medido | Não conformidades" (no celular, "Medido | NC"): o botão
      // muda a cor do desenho e não leva a outro lugar. "Medições" fica só para a área Medições
      var dm = noMapa ? dadosMapa(d, its) : null;
      var nNC = its.filter(function (x) { return x.nc; }).length, md = modo();
      var nGr = its.reduce(function (t, x) { return t + (x.nc && x.inf.ncN || 0); }, 0);   // as NC desses locais (a legenda do modo NC diz os dois)
      var nBt = Math.max(nGr, nNC);   // o botão diz "Não conformidades": conta as NC, como a legenda (4 locais · 5 NC → 5), não os locais
      var bMod = (tem.conserva || tem.oae) && doisModos() ? '<div class="vg-modo" role="group" aria-label="Pintar OAEs e segmentos por">' +
        '<span class="vg-modo-r" aria-hidden="true">Pintar por</span>' +
        '<button type="button" data-vg="modo" data-m="med" data-fid="md:med" aria-pressed="' + (md === 'med') + '">Medido</button>' +
        '<button type="button" data-vg="modo" data-m="nc" data-fid="md:nc" aria-pressed="' + (md === 'nc') + '" aria-label="Não conformidades, ' + nBt + '"><span class="vg-ncl">Não conformidades</span><span class="vg-ncc">NC</span> <b>' + nBt + '</b></button></div>' : '';
      // v211: a lista com todas as NC (abertas e em correção) dos contratos, no modo Não conformidades
      if (md === 'nc' && nBt > 0 && o.onListaNc && !(ncFx && ncFx.n)) bMod += '<button type="button" class="btn small vg-lnc" data-vg="lista-nc">Lista das NC</button>';
      var nRasc = o.rascunhos ? o.rascunhos() : 0;
      h += '<div class="vg-meio"><section class="vg-box vg-diag" tabindex="-1" aria-label="Diagrama em escala"><div class="vg-bar">' + (nT > 1 ? caixaContratos(d) : '') + bMod +
        (nRasc ? '<button type="button" class="vg-rasc" data-vg="rasc">' + nRasc + (nRasc === 1 ? ' rascunho' : ' rascunhos') + ' neste aparelho</button>' : '') +
        // v287: o trecho na tela, as setas e o zoom num cartão só (padrão novo da barra de filtro). No celular, no Mapa, o trecho
        // continua um texto: não há botões para pôr no cartão
        (noMapa && cel() ? '<span class="vg-faixa">' + faixaTxt(k0, k1, true) + '</span>' :
          '<div class="bf vg-fxbf"><div class="bf-p fl"><div class="bf-t"><span class="bf-r">' + (noMapa ? 'No mapa' : 'Na tela') + '</span><span class="bf-v"><span class="vg-faixa" data-curto="1">' + faixaTxt(k0, k1, noMapa, true) + '</span></span></div>' +
          (noMapa ? '' : '<span class="bf-bs vg-zoom" role="group" aria-label="Zoom"><button type="button" class="bf-b" data-vg="esq" aria-label="Para a esquerda">‹</button><button type="button" class="bf-b" data-vg="menos" aria-label="Afastar">−</button>' +
          '<button type="button" class="bf-b" data-vg="mais" aria-label="Aproximar">+</button><button type="button" class="bf-b" data-vg="dir" aria-label="Para a direita">›</button></span>') + '</div></div>') + '</div>' +
        (d.aviso ? '<p class="vg-av">Os contratos escolhidos não estão aqui; mostrando todos.</p>' : '') +
        (semFaixa(d) ? '<p class="vg-nokm">' + esc(eLista(cs.map(function (c) { return N.nome(c); }))) + (cs.length === 1 ? ' ainda não tem km' : ' ainda não têm km') +
          ': o desenho mostra o trecho de todos os contratos.</p>' : '');
      // no mapa: o lugar do mapa (o render() põe o mapa ali depois do innerHTML)
      // v242 (C3): no celular a legenda curta fica sempre à vista embaixo das raias (antes só existia recolhida, atrás da barra
      // de baixo); o botão da legenda completa sobe para a linha da escala
      var bLeg = '<button type="button" class="btn small" data-vg="leg" aria-expanded="' + !!st.leg + '" aria-controls="vgLegs">Legenda' +
        '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg></button>';
      var legT = function (cor, t) { return '<span><i style="--c:' + cor + '"></i>' + t + '</span>'; };
      var tira = !mob ? '' : '<div class="vg-legt">' + (md === 'nc' ? legT('#F2A93B', 'NC aberta') + legT('#2B5797', 'Em correção')
        : md === 'med' && (tem.conserva || tem.oae) ? legT('#1E9E55', 'Medido') + legT('#7A8580', 'Sem medição') : '') +
        '<span><i class="vg-legt-g" aria-hidden="true">5</i>= vários juntos</span></div>';
      if (noMapa) h += '<div class="vg-mapa-slot"></div>';
      else {
      // a rodovia inteira, com a parte que está na tela
      var XF = function (km) { return (km - F[0]) / FR * 100; };
      // uma linha por contrato com faixa; com muitos contratos as linhas afinam para caber nos 22 px do botão
      var mini = cs.map(function (c) { return { c: c, f: d.fx[c.id] }; }).filter(function (m) { return m.f; });
      var nM = mini.length, passo = Math.min(6, 16 / Math.max(nM, 1)), alt = Math.max(1, Math.min(4, passo - 1)), top0 = (22 - ((nM - 1) * passo + alt)) / 2;
      // com filtro, o minimapa mostra (e enquadra) só o trecho dos escolhidos
      h += '<button type="button" class="vg-mini" data-vg="tudo" aria-label="' + (d.ativo ? 'Trecho dos contratos escolhidos' : 'Rodovia inteira') + ': toque para ver tudo">' + mini.map(function (m, i) {
        return '<span style="left:' + pc(XF(m.f[0])) + ';width:' + pc((m.f[1] - m.f[0]) / FR * 100) + ';top:' + (top0 + i * passo).toFixed(1) + 'px;height:' + alt.toFixed(1) + 'px;background:' + (o.isOae(m.c) ? '#9AA39E' : '#5C6661') + '"></span>';
      }).join('') + '<span class="vg-jan" style="left:' + pc(XF(k0)) + ';width:' + pc(R / FR * 100) + '"></span></button>';

      h += '<div class="vg-plot">';
      // localidades do SNV, em duas linhas para não encavalar. Perto da borda o nome encosta nela (em vez de sumir);
      // as cidades das pontas (Novo Repartimento e Rurópolis), fora da tela, ficam na borda com a seta do sentido
      // as pontas na tela entram primeiro, para não perderem o lugar para as do meio; as setas das pontas fora da tela, por último
      var ocup = [[], []], loc = '', nL = LOCAIS.length, dentro = function (i) { return LOCAIS[i][1] >= k0 && LOCAIS[i][1] <= k1; };
      var ordem = [0, nL - 1].filter(dentro).concat(LOCAIS.map(function (l, i) { return i; }).slice(1, -1), [0, nL - 1].filter(function (i) { return !dentro(i); }));
      ordem.forEach(function (i) {
        var l = LOCAIS[i], ponta = i === 0 ? -1 : i === LOCAIS.length - 1 ? 1 : 0, fora = l[1] < k0 || l[1] > k1;
        if (fora && !(ponta === -1 && l[1] < k0) && !(ponta === 1 && l[1] > k1)) return;
        var nome = fora ? (ponta < 0 ? '← ' + l[0] : l[0] + ' →') : l[0];
        var x = fora ? (ponta < 0 ? 0 : W) : P(l[1]), w = nome.length * (mob ? 5.8 : 6.4) + 10, a = x - w / 2, tr = 'translateX(-50%)', lx = x;
        if (a < 0) { lx = Math.max(0, x - 4); a = lx; tr = 'none'; }
        else if (x + w / 2 > W) { lx = Math.min(W, x + 4); a = lx - w; tr = 'translateX(-100%)'; }
        if (a < 0 || a + w > W) return;
        var livre = function (r) { return ocup[r].every(function (q) { return a + w <= q[0] || a >= q[1]; }); };
        var row = livre(0) ? 0 : livre(1) ? 1 : -1;
        if (row < 0) return;
        ocup[row].push([a, a + w]);
        loc += '<span' + (fora ? ' class="vg-loc-ponta"' : '') + ' style="left:' + pc(lx / W * 100) + ';top:' + (row ? 15 : 0) + 'px;transform:' + tr + '">' + esc(nome) + '</span>' +
          (fora ? '' : '<i style="left:' + pc(X(l[1])) + ';top:' + (row ? 32 : 17) + 'px;bottom:0"></i>');
      });
      h += '<div class="vg-row vg-loc"><div class="vg-lab vg-lab-s">Localidades (SNV)</div><div class="vg-trk">' + loc + '</div></div>';
      h += '<div class="vg-row vg-rod"><div class="vg-lab"><b>' + esc(rod.split('/')[0]) + '</b></div><div class="vg-trk"><span class="vg-asf"></span></div></div>';
      var grade = ticks.map(function (t) { return '<i class="vg-grade" style="left:' + pc(X(t)) + '"></i>'; }).join('');
      var enc = mob ? 20 : 14;   // símbolos mais perto que isso (px) viram um círculo com a quantidade
      // v258 (C4): no celular, barra mais fina que isto (px) não se acerta com o dedo: as coladas viram um círculo, como os pontos
      var fina = mob ? 12 : 0;
      // um grupo que nem no zoom máximo se separa (itens no mesmo km): o toque passa pelos itens um a um
      function preso(g) { return R <= MIN_KM * 1.001 || (g.b - g.a) / MIN_KM * W < enc; }
      grupoDe = {};
      // uma raia por contrato mostrado, na ordem fixa (tipo e número), e não na ordem em que foram marcados
      cs.forEach(function (c) {
        // por km; no mesmo km, a barra mais longa antes, para a curta ficar por cima e continuar visível
        var tp = N.tipo(c), oae = o.isOae(c), xs = vis.filter(function (x) { return x.c === c; }).sort(function (a, b) { return a.km - b.km || (b.kf - b.km) - (a.kf - a.km); });
        function agrupar(fixo) {
          var gs = [];
          xs.forEach(function (x, i) {
            var w = P(x.kf) - P(x.km), cx = P((x.km + x.kf) / 2);
            if (w >= 3 && (w >= fina || x.key === fixo)) { gs.push({ t: 'barra', xs: [x], a: x.km, b: x.kf, fim: P(x.kf) }); return; }
            if (w >= 3) {
              // barra fina: junta à barra fina (ou ao grupo delas) que encosta; sozinha, continua barra
              var uf = gs[gs.length - 1];
              if (uf && uf.fina && cx - uf.fim < enc && cx - uf.ini < 3 * enc) { uf.t = 'grupo'; uf.xs.push(x); uf.b = Math.max(uf.b, x.kf); uf.fim = cx; uf.soma += cx; return; }
              gs.push({ t: 'barra', xs: [x], a: x.km, b: x.kf, ini: cx, fim: cx, soma: cx, fina: true }); return;
            }
            // o escolhido fica sozinho (com destaque), a não ser que o grupo dele não se separe mais
            if (x.key === fixo) { gs.push({ t: oae ? 'pino' : 'simb', xs: [x], a: x.km, b: x.kf, ini: cx, fim: cx, soma: cx, fixo: true }); return; }
            var u = gs[gs.length - 1];
            // junta ao anterior se encosta nele, sem deixar o grupo crescer em cadeia (o círculo fica perto dos itens)
            if (u && u.t !== 'barra' && !u.fina && !u.fixo && cx - u.fim < enc && cx - u.ini < 3 * enc) { u.t = 'grupo'; u.xs.push(x); u.b = Math.max(u.b, x.kf); u.fim = cx; u.soma += cx; return; }
            gs.push({ t: oae ? 'pino' : 'simb', xs: [x], a: x.km, b: x.kf, ini: cx, fim: cx, soma: cx });
          });
          return gs;
        }
        var gs = agrupar(null);
        if (st.sel && gs.some(function (g) { return g.t === 'grupo' && !preso(g) && g.xs.some(function (y) { return y.key === st.sel; }); })) gs = agrupar(st.sel);
        var rot = '', mk = '', cand = [];
        gs.forEach(function (g) {
          var x = g.xs[0];
          if (g.t === 'grupo') {
            var km = k0 + g.soma / g.xs.length / W * R, pior = null, n = g.xs.length, nome = oae ? ' OAEs' : N.tipo(x.c) === 'conserva' ? ' segmentos' : ' pontos';
            g.xs.forEach(function (y) { if (!pior || (PESO[y.st] || 0) > (PESO[pior.st] || 0)) pior = y; });
            var apG = g.xs.every(function (y) { return y.apag; }) ? ' apag' : '';
            var estilo = ' style="left:' + pc(X(km)) + ';border-color:' + ((PESO[pior.st] || 0) >= 2 ? pior.cor : '#3B4540') + '"';
            var fidG = (preso(g) ? 'gp:' : 'ga:') + x.key;
            g.xs.forEach(function (y) { grupoDe[y.key] = fidG; });
            if (preso(g)) {
              // escolhe o próximo depois do que está aberto (na ordem por km), e volta ao primeiro no fim
              var iSel = -1, idx = function (y) { return xs.indexOf(y); };
              xs.forEach(function (y, i) { if (y.key === st.sel) iSel = i; });
              var dentro = g.xs.some(function (y) { return y.key === st.sel; });
              var prox = g.xs.filter(function (y) { return idx(y) > iSel; })[0] || g.xs[0], tipG = n + nome + ' no km ' + nf(g.a, 2) + ': toque para ver um a um (também na lista abaixo)';
              mk += '<button type="button" class="vg-mk grupo' + apG + (dentro ? ' sel' : '') + '" data-vg="sel" data-fid="gp:' + esc(g.xs[0].key) + '" data-key="' + esc(prox.key) + '"' + estilo + ' title="' + esc(tipG) + '" aria-label="' + esc(tipG) + '">' + n + '</button>';
              return;
            }
            // o toque aproxima pelo menos à metade da tela, centrado no grupo
            var pad = Math.max((g.b - g.a) * 0.4, 1), alvo = Math.min(g.b - g.a + 2 * pad, R / 2), meio = (g.a + g.b) / 2, tipA = n + nome + ' entre km ' + nf(g.a, 1) + ' e ' + nf(g.b, 1) + ': toque para aproximar';
            mk += '<button type="button" class="vg-mk grupo' + apG + '" data-vg="ir" data-fid="ga:' + esc(g.xs[0].key) + '" data-a="' + (meio - alvo / 2) + '" data-b="' + (meio + alvo / 2) + '"' + estilo + ' title="' + esc(tipA) + '" aria-label="' + esc(tipA) + '">' + n + '</button>';
            return;
          }
          var mid = (x.km + x.kf) / 2, nome = String(nomeP(x) || x.p.codigo || (x.oae ? 'OAE' : 'Ponto')), lw = nome.length * (mob ? 6.2 : 6.6) + 10, cx = P(mid);
          // sem nome (visão pública, que não recebe os nomes): sem rótulo, em vez de um "?" em cima de cada marca
          var temNome = !!(x.p.nome || x.p.codigo);
          if (temNome) cand.push({ cx: cx, lw: lw, txt: nome + (x.p.kmConferir ? ' ~' : ''), sel: st.sel === x.key });
          var tip = (x.oae ? nome + (x.p.codigo ? ' · ' + x.p.codigo : '') : nome) + ' · ' + kmTxt(x, g.t === 'barra') + ' · ' + x.st;
          mk += '<button type="button" class="vg-mk ' + g.t + (x.apag ? ' apag' : '') + (st.sel === x.key ? ' sel' : '') + '" data-vg="sel" data-key="' + esc(x.key) + '" title="' + esc(tip) + '" aria-label="' + esc(tip) + '" style="left:' + pc(X(g.t === 'barra' ? x.km : mid)) +
            (g.t === 'barra' ? ';width:' + pc((x.kf - x.km) / R * 100) : '') + ';background:' + x.cor + '"></button>';
        });
        rot = rotulos(cand);
        var f = d.fx[c.id], a = f ? Math.max(f[0], k0) : 0, b = f ? Math.min(f[1], k1) : 0;
        // a faixa do contrato na raia, num tom bem claro da cor dele (as pontes ficam no cinza)
        var corC = corCt(c), banda = f && b > a ? '<i class="vg-banda' + (oae ? ' oae' : '') + '" style="left:' + pc(X(a)) + ';width:' + pc((b - a) / R * 100) + (corC && !oae ? ';background:' + clara(corC, 0.78) : '') + '"></i>' : '';
        // computador: "Pontos Críticos 314" e "p. críticos · 18 na tela"; celular (coluna estreita): "314" e "p. críticos"
        var rotT = !mob && tp === 'conserva' ? N.palavra(c).toLowerCase() : N.curto(c);   // pelo contrato: a sinalização (709) tem nome próprio
        // "OAEs 230": no celular "OAEs" e "BR-230"; no computador, o que está mostrando (só as não atendidas ou todas)
        var lb = c.oaes230 ? (mob ? 'OAEs' : 'OAEs 230') : mob ? N.numeroCurto(c) || N.nome(c) : N.nome(c);
        if (c.oaes230) rotT = mob ? 'BR-230' : todas230(d, c) ? 'todas da BR-230' : 'não atendidas';
        // v272 (D2): no modo NC, a raia em que nada tem NC fica pálida e diz por quê (a nota fica ao lado da faixa do contrato)
        var semNc = modo() === 'nc' && xs.length > 0 && xs.every(function (y) { return y.apag; }), notaNc = '';
        if (semNc && f && b > a) {
          var xa = X(a), xb = X(b);
          notaNc = xa > 22 ? '<span class="vg-semnc" style="right:' + pc(100 - xa) + '">sem NC neste contrato</span>' : xb < 78 ? '<span class="vg-semnc" style="left:' + pc(xb) + '">sem NC neste contrato</span>' : '';
        }
        h += '<div class="vg-row vg-lane' + (semNc ? ' sem-nc' : '') + '"><div class="vg-lab" title="' + esc(c.oaes230 ? 'OAEs da BR-230 ' + (todas230(d, c) ? '(todas)' : 'não atendidas pelo Proarte') : N.completo(c)) + '"><b>' + (corC ? '<i class="vg-cor" style="--c:' + corC + '" aria-hidden="true"></i>' : '') + esc(lb) + '</b><small>' +
          esc(rotT) + (c.kmLocal ? ' · km próprio' : '') + (mob ? '' : ' · ' + xs.length + ' na tela') + '</small></div>' +
          '<div class="vg-trk">' + grade + banda + rot + mk + notaNc + '</div></div>';
      });
      h += '<div class="vg-row vg-eixo"><div class="vg-lab"></div><div class="vg-trk">' + ticks.map(function (t) {
        var x = P(t), tr = x > W - 30 ? 'translateX(-100%)' : x < 30 ? 'none' : 'translateX(-50%)';
        return '<i style="left:' + pc(X(t)) + '"></i><span style="left:' + pc(X(t)) + ';transform:' + tr + '">km ' + nf(t, 0) + '</span>';
      }).join('') + '</div></div>';
      h += '<div class="vg-row vg-esc' + (mob ? ' com-leg' : '') + '"><div class="vg-lab vg-lab-s">Escala</div><div class="vg-trk"><i style="width:' + pc(step / R * 100) + '"></i><span>' + nf(step, 0) + ' km</span>' + (mob ? bLeg : '') + '</div></div>';
      h += '</div>';
      }
      // legenda dos contratos mostrados: trecho e losango só com pontos críticos ou conservação; "OAE" só com OAEs
      h += (noMapa ? legMapa() : '<div class="vg-legbar">' + (mob ? tira : '<!--vgchips-->' + bLeg) +
        (md === 'nc' && nNC ? '<span class="vg-leg-n">' + nNC + (nNC === 1 ? ' local' : ' locais') + ' · ' + nGr + ' NC</span>' : '') + '</div><div class="vg-legs" id="vgLegs"' + (st.leg ? '' : ' hidden') + '><div class="vg-leg">' + (tem.pc || tem.conserva ? '<span><i style="width:18px;height:10px;border-radius:2px;background:#2B5797"></i>Trecho no tamanho real</span>' +
        '<span><i style="width:9px;height:9px;transform:rotate(45deg);border-radius:1px;background:#3B4540"></i>Ponto curto demais para esta escala</span>' : '') +
        (tem.oae ?'<span><i style="width:11px;height:11px;border-radius:50%;background:#7A8580"></i>OAE</span>' : '') +
        // faixa "OAEs 230": as cores dela (não atendida e, em "Todas", a do 424)
        leg230() +
        '<span><i style="width:16px;height:16px;border-radius:50%;border:2px solid #D93025;box-sizing:border-box"></i>Vários juntos (borda: a pior situação); toque para aproximar</span>' +
        '<span>“~” km a conferir</span>' + (noMapa ? (tem.pc && tem.conserva ? '<span>Pontos críticos de um lado da rodovia, conservação do outro</span>' : '') +
          '<span>' + (mob ? 'Dois dedos movem e aproximam o mapa' : 'Roda do mouse aproxima; arraste para mover') + '</span>'
          : mob ? '' : '<span>Ctrl + roda do mouse aproxima; arraste para os lados</span>') + '</div>' +
        // conservação e pontes: o que cada cor quer dizer, no modo da tela
        ((tem.conserva || tem.oae) && md ? '<div class="vg-leg vg-leg-c">' + (md === 'med'
          ? '<span><i style="width:14px;height:10px;border-radius:2px;background:#1E9E55"></i>Medido (serviço medido ali)</span>' +
            '<span><i style="width:14px;height:10px;border-radius:2px;background:#7A8580"></i>Sem medição</span>' +
            (doisModos() ? '<span>Onde estão as não conformidades: botão Não conformidades, acima</span>' : '')
          : '<span><i style="width:14px;height:10px;border-radius:2px;background:#F2A93B"></i>Não conformidade aberta</span>' +
            '<span><i style="width:14px;height:10px;border-radius:2px;background:#2B5797"></i>NC em correção</span>' +
            '<span><i style="width:14px;height:10px;border-radius:2px;background:#7A8580;opacity:.25"></i>Sem NC (apagado)</span>') + '</div>' : '') + '</div>') + '</section>';
      // no Mapa (v183), a legenda é a do mapa: os contratos na cor de cada um (tocar enquadra), a situação dos pontos de perto,
      // o ponto vazado, os grupos e as fotos. A das raias (trecho no tamanho real, losango, medido) não vale para o mapa
      function legMapa() {
        var grupos = [['pc', 'Pontos críticos', 'acima da rodovia'], ['conserva', 'Conservação', 'abaixo da rodovia'], ['sinal', 'Sinalização', 'mais afastada, abaixo']], out = '', pri = true;
        grupos.forEach(function (g) {
          var cs = dm.cts.filter(function (k) { return k.trilho && k.f && grupoCt(k.c) === g[0]; });
          if (!cs.length) return;
          out += '<div class="vg-lgg"><span class="vg-lgh"><b>' + g[1] + '</b> · ' + g[2] + (pri ? ' · toque para enquadrar' : '') + '</span><div class="vg-lgc">' +
            cs.map(function (k) {
              return '<button type="button" class="vg-lch" data-vg="leg-ct" data-cid="' + esc(k.c.id) + '" style="--c:' + esc(k.cor) + '" title="Enquadrar ' + esc(k.nome) + '"><i' + (k.lado === -2 ? ' class="ts"' : '') + '></i>' + esc(k.rot) + '</button>';
            }).join('') + '</div></div>';
          pri = false;
        });
        // v224 (pedido de 27/11/2026): o grupo das OAEs (Proarte 424 e as sem Proarte), como os dos contratos com linha; o toque
        // abre logo abaixo a lista numerada das OAEs dele (a mesma da v192) e põe os números no mapa
        var oaes = d.mostra.filter(function (c) { return grupoCt(c) === 'oae' && d.on.some(function (x) { return x.c === c && !copia230(x, d); }); });
        if (oaes.length) {
          var naT = {}, idt = identDe(d), abertas = oaes.filter(function (c) { return listaOn(d, c); });
          vis.forEach(function (x) { naT[x.key] = true; });
          out += '<div class="vg-lgg"><span class="vg-lgh"><b>OAEs</b> · na rodovia · toque para ver a lista</span><div class="vg-lgc">' +
            oaes.map(function (c) {
              var on = listaOn(d, c);
              return '<button type="button" class="vg-lch oae' + (on ? ' on' : '') + '" data-vg="leg-oae" data-fid="lg:' + esc(c.id) + '" data-cid="' + esc(c.id) + '" aria-expanded="' + on + '" style="--c:' + esc(corOae(d, c)) + '" title="' + (on ? 'Esconder' : 'Ver') + ' a lista de ' + esc(nomeOae(d, c)) + '"><i></i>' + esc(nomeOae(d, c)) +
                '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg></button>';
            }).join('') + '</div>' +
            (idt ? abertas.map(function (c) { return listaCt(d, idt, c, naT, listaTodasT(idt, naT), true); }).join('') : '') + '</div>';
        }
        var neu = dm.itens.some(function (x) { return x.neutro; }), mob = cel();
        var numOae = '', numPc = false;
        dm.itens.forEach(function (x) { if (x.num == null) return; if (x.lado) numPc = true; else if (!numOae) dm.cts.forEach(function (k) { if (k.c === x.c) numOae = k.cor; }); });
        var sts = dm.legT.map(function (s0) { return '<span><i class="vg-lpt" style="--c:' + esc(s0.cor) + '"></i>' + esc(s0.txt) + '</span>'; }).join('');
        return '<div class="vg-leg vg-leg-m">' + out +
          '<div class="vg-lgg vg-lgp"><span class="vg-lgh"><b>' + (dm.ident ? 'Nos pontos' : 'De perto, nos pontos') + '</b>' + (md === 'nc' && nNC ? ' · ' + nNC + (nNC === 1 ? ' local' : ' locais') + ' · ' + nGr + ' NC' : '') + '</span>' +
          (sts ? '<div class="vg-lgs">' + (md !== 'nc' && neu ? '<small>Pontos críticos: a cor é a situação</small>' : '') + sts + '</div>' : '') +
          (numOae ? '<span><b class="vg-in" style="--c:' + esc(numOae) + '">1</b>OAEs: o número pela ordem do km, como na lista aberta acima</span>' : '') +
          (numPc ? '<span><b class="vg-in" style="--c:#2B5797">P1</b>Pontos críticos: o nome na cor da situação; o trecho de cada um marcado na linha do contrato</span>' : '') +
          (numOae || numPc ? '<span><b class="vg-in" style="--c:#59615D">2–5</b>Os que se encostam viram um só; toque para aproximar</span>' : '') +
          (dm.itens.some(function (x) { return x.neutro && !(x.lado < 0) && x.num == null; }) ? '<span><i class="vg-lpt oco" style="--c:#59615D"></i>OAEs: ponto vazado, na cor do contrato</span>' : '') +
          // v188: conservação e sinalização sem ponto; o toque na linha ou no nome destaca o contrato inteiro
          (md !== 'nc' && dm.cts.some(function (k) { return k.trilho && k.lado < 0; }) ? '<span><i style="display:inline-block;flex:none;width:18px;height:4px;border-radius:2px;background:#3949AB"></i>Conservação e sinalização: toque na linha ou no nome para destacar o contrato inteiro</span>' : '') +
          (dm.itens.some(function (x) { return x.num == null; }) ? '<span><i class="vg-lgr"></i>Vários juntos (borda: a pior situação); toque para aproximar</span>' : '') +
          (o.temFotos && o.temFotos() ? '<span><i class="vg-lft">' + CAM_S + '12</i>Fotos (botão no mapa): de longe o número, de perto a miniatura</span>' : '') +
          '<span>“~” km a conferir · ' + (mob ? 'Dois dedos movem e aproximam o mapa' : 'Roda do mouse aproxima; arraste para mover') + '</span></div></div>';
      }

      function leg230() {
        var vistos = {}, out = '';
        its.forEach(function (x) {
          if (!x.c.oaes230 || vistos[x.st]) return;
          vistos[x.st] = true;
          out += '<span><i style="width:11px;height:11px;border-radius:50%;background:' + esc(x.cor) + '"></i>' + esc(x.st) + '</span>';
        });
        return out;
      }
      // v231 (item 1 dos Caminhos): no cartão, "última medição: 27ª (set/26)" é um botão que abre Medições nesse item e nessa
      // medição, com os serviços (para quem vê as medições do contrato; sem isso, o texto de sempre)
      function sitCartao(x, inf) {
        if (inf.medN == null || !o.onMedicao || x.c.oaes230) return esc(x.st) + (inf.pctText ? ' · ' + esc(inf.pctText) : '');
        return '<span>' + esc(x.st) + (inf.antes ? ' · ' + esc(inf.antes) : '') + '</span>' +
          '<button type="button" class="vg-med" data-vg="medicao" data-n="' + esc(inf.medN) + '" aria-label="' + esc('Abrir a ' + inf.medN + 'ª medição ' + (x.oae ? 'desta OAE' : 'deste item') + ' em Medições, com os serviços') + '">' +
          esc(inf.medTxt) + '<span aria-hidden="true"> ›</span></button>' + (inf.depois ? '<span>' + esc(inf.depois) + '</span>' : '');
      }
      // cartão do ponto escolhido (no celular, sobe da parte de baixo)
      if (sel) {
        // sem código (o.publico): o banco manda só a posição; o cartão diz só o km e pede o código para abrir
        var pub = !!(o.publico && o.publico());
        var x = sel, inf = x.inf, nomeS = pub ? (x.oae ? 'OAE' : 'Ponto') : x.oae ? (nomeP(x) || '?') + (x.p.codigo ? ' · ' + x.p.codigo : '') : (x.p.nome || '?');
        var kmS = x.oae ? (x.p.kmLocal != null && x.p.kmIni == null ? kmTxt(x) : 'km ' + (x.p.kmConferir ? '~' : '') + nf(x.km, 2)) + (Number(x.p.extensao) ? ' · ' + nf(x.p.extensao, 1) + ' m de OAE' : '')
          : kmTxt(x, true) + ' · ' + nf(x.kf - x.km, 2) + ' km';
        var servs = (inf.servs || []).map(function (s) {
          return '<div class="vg-sv"><span>' + esc(s.label) + '</span><b><i style="background:' + esc(s.color) + '"></i>' + esc(s.text) + '</b></div>';
        }).join('');
        // faixa "OAEs 230": a do 424 abre no contrato; a não atendida, no item OAEs sem Proarte (sem ele, vai ao mapa)
        var c230 = !!x.c.oaes230, do424 = c230 && !!x.p._at, naSp = c230 && !do424 && !pub && !!(o.temSemProarte && o.temSemProarte());
        h += '<aside class="vg-box vg-card" aria-label="Ponto escolhido" data-key="' + esc(x.key) + '"><div class="vg-card-top"><div><small>' + esc(c230 ? 'OAEs 230 · ' + (do424 ? 'Proarte 424' : 'não atendida pelo Proarte') : N.completo(x.c)) + '</small>' +
          '<h3>' + esc(nomeS) + '</h3><span>' + kmS + '</span></div><button type="button" class="vg-x" data-vg="fechar" aria-label="Fechar">×</button></div>' +
          (pub ? '<p class="vg-obs">A situação e os detalhes aparecem para quem entra com o código.</p>' : '<div class="vg-st"><i style="background:' + esc(x.cor) + '"></i>' + sitCartao(x, inf) + '</div>') +
          (!pub && (servs || x.p.obs) ? '<details class="vg-mais"' + ((st.mais != null ? st.mais : !mob) ? ' open' : '') + '><summary>' + (servs ? 'Serviços' + (x.p.obs ? ' e observações' : '') : 'Observações') + '</summary>' + servs +
            (x.p.obs ? '<p class="vg-obs">' + esc(x.p.obs) + '</p>' : '') + '</details>' : '') +
          '<div class="vg-acoes">' + (c230 && !do424 && !naSp ? '' : '<button type="button" class="btn primary" data-vg="abrir">' + (pub ? 'Entrar para ver' : do424 ? 'Abrir no Proarte 424' : naSp ? 'Abrir em OAEs sem Proarte' : 'Abrir no contrato') + '</button>') +
          (!x.c.kmLocal && (typeof o.temMapa === 'function' ? o.temMapa() : o.temMapa) ? '<button type="button" class="btn' + (c230 && !do424 && !naSp ? ' primary' : '') + '" data-vg="mapa">' + (noMapa ? 'Mapa do contrato' : 'Ver no mapa') + '</button>' : '') +
          (o.temFotos && o.temFotos() ? '<button type="button" class="btn" data-vg="fotos">Ver as fotos</button>' : '') + '</div></aside>';
      }
      h += '</div>';

      // até quando a supervisão conferiu (a última medição carregada); 3 meses ou mais sem medição, em alerta.
      // Conservação, pontes e, desde a v166, os pontos críticos
      function medLinha(c, tp) {
        if (tp !== 'conserva' && tp !== 'oae' && tp !== 'pc') return '';
        var m = o.medContrato ? o.medContrato(c) : null;
        if (!m) return '';
        return m.atraso >= 3 ? '<div class="vg-ct-m al">Última med.: ' + esc(m.n + 'ª · ' + m.txt) + ' · há ' + m.atraso + ' meses</div>'
          : '<div class="vg-ct-m">✓ Conferido até a ' + esc(m.n + 'ª med.' + (m.txt ? ' · ' + m.txt : '')) + '</div>';
      }
      // v210 (item 44): o que veio do SIAC, numa linha: medido, fim da execução e o que há para conferir (as fichas da Situação)
      function siacLinha(c) {
        var r = o.siac ? o.siac(c) : null;
        if (!r || (!r.pct && !r.exe)) return '';
        var t = [r.pct ? '<b>' + esc(r.pct) + '</b> medido' : '', r.exe ? 'execução até <b>' + esc(r.exe) + '</b>' : ''].filter(Boolean).join(' · ');
        return '<div class="vg-ct-siac"><span>SIAC: ' + t + '</span>' + (r.conferir && r.conferir.length ? '<span>' + r.conferir.map(function (x) {
          return x.x && mob ? '<button type="button" class="md-chip-ct vg-sc ' + esc(x.tom) + '" data-vg="sc-aj" data-x="' + esc(x.x) + '" aria-expanded="false">' + esc(x.t) + '<i aria-hidden="true">?</i></button>'
            : '<span class="md-chip-ct ' + esc(x.tom) + '"' + (x.x ? ' title="' + esc(x.x) + '"' : '') + '>' + esc(x.t) + '</span>';
        }).join('') + '</span>' : '') + '</div>';
      }
      // modo Medições: quantos segmentos ou pontes têm NC; o toque passa para o modo Não conformidades
      function ncLinha(c, tp, xs) {
        if (md !== 'med' || !doisModos() || (tp !== 'conserva' && tp !== 'oae')) return '';
        var k = xs.filter(function (x) { return x.nc; }).length;
        return k ? '<button type="button" class="vg-ct-nc" data-vg="modo" data-m="nc" data-fid="nc:' + esc(c.id) + '"><span class="nc-bdg">' + k +
          (tp === 'oae' ? (k === 1 ? ' OAE com NC' : ' OAEs com NC') : (k === 1 ? ' segmento com NC' : ' segmentos com NC')) + '</span><span>ver onde</span></button>' : '';
      }
      // resumo por contrato (só os mostrados); embaixo, quantos ficaram fora do filtro
      // cartão da faixa "OAEs 230": quantas não atendidas, por material e por nota, e o seletor (só elas ou todas)
      function card230(c, f) {
        var na = c.pontos.filter(function (p) { return p._na; }), nAt = c.pontos.length - na.length, por = {}, nt = {};
        na.forEach(function (p) {
          var m = semAc(p.material).indexOf('madeira') >= 0 ? 'madeira' : semAc(p.material).indexOf('mista') >= 0 ? 'mistas' : 'concreto';
          por[m] = (por[m] || 0) + 1;
          var k = p.nota != null ? p.nota : 'sem';
          nt[k] = (nt[k] || 0) + 1;
        });
        var ext = na.reduce(function (t, p) { return t + (Number(p.extensao) || 0); }, 0) / 1000, semEixo = na.filter(function (p) { return p.kmIni == null; }).length;
        var NT = [[4, 'boa', '#1E9E55'], [3, 'regular', '#F2A93B'], [2, 'problemática', '#D93025'], ['sem', 'sem nota', '#7A8580']];
        var segs = NT.filter(function (s) { return nt[s[0]]; }).map(function (s) { return '<i style="flex:' + nt[s[0]] + ' 1 0;background:' + s[2] + '"></i>'; }).join('');
        var pad = f ? Math.max((f[1] - f[0]) * 0.03, 0.5) : 0;
        return '<article class="vg-box vg-ct oae"><div class="vg-ct-h"><h3>OAEs 230</h3><span>BR-230 · fora do Proarte</span></div>' +
          (f ? '<div class="vg-ct-t">' + kmFaixaTxt(c, f) + '</div>' : '') +
          '<div class="vg-ct-n"><b>' + na.length + ' não atendidas</b><span>' + nf(ext, 2) + ' km de OAEs' + (nAt && todas230(d, c) ? ' · mais ' + nAt + ' do Proarte 424' : nAt && st.m230 === 'todas' ? ' · as do 424 ficam na faixa do Proarte 424' : '') + '</span></div>' +
          '<div class="vg-seg" aria-hidden="true">' + segs + '</div><div class="vg-ct-s">' +
          ['madeira', 'concreto', 'mistas'].filter(function (m) { return por[m]; }).map(function (m) { return por[m] + ' ' + m; }).join(' · ') + ' · nota proposta: ' +
          NT.filter(function (s) { return nt[s[0]]; }).map(function (s) { return nt[s[0]] + ' ' + s[1]; }).join(', ') + '</div>' +
          (semEixo ? '<div class="vg-ct-s">' + semEixo + ' na travessia de Altamira (km próprio), desenhadas junto da raia do 731</div>' : '') +
          botoes230('m2') +
          '<div class="vg-ct-a">' + (f ? '<button type="button" class="btn small" data-vg="ir" data-fid="vd:' + esc(c.id) + '" data-a="' + (f[0] - pad) + '" data-b="' + (f[1] + pad) + '">' + (noMapa ? 'Ver no mapa' : 'Ver no desenho') + '</button>' : '') +
          ((typeof o.temMapa === 'function' ? o.temMapa() : o.temMapa) ? '<button type="button" class="btn small ghost" data-vg="mapa230" data-cid="' + esc(c.id) + '">Abrir no Mapa →</button>' : '') + '</div></article>';   // v241: não repete o "Ver no mapa" do lado (que aproxima aqui); este vai à tela Mapa
      }
      h += '<section class="vg-cards" aria-label="Resumo dos contratos mostrados">' + cs.map(function (c) {
        if (c.oaes230) return card230(c, d.fx[c.id]);
        var tp = N.tipo(c), oae = tp === 'oae', xs = d.por[c.id] || [], sits = sitsDe(tp), n = {}, f = d.fx[c.id];
        xs.forEach(function (x) { n[x.st] = (n[x.st] || 0) + 1; });
        var tot = tp === 'conserva' ? xs.length : c.pontos.length, ext = oae ? c.pontos.reduce(function (t, p) { return t + (Number(p.extensao) || 0); }, 0) / 1000 : uniao(xs);
        var segs = sits.filter(function (s) { return n[s[0]]; }).map(function (s) { return '<i style="flex:' + n[s[0]] + ' 1 0;background:' + s[1] + '"></i>'; }).join('');
        var txt = sits.filter(function (s) { return n[s[0]]; }).map(function (s) { return n[s[0]] + ' ' + (n[s[0]] === 1 ? s[2] : s[3]); }).join(' · ');
        var pad = f ? Math.max((f[1] - f[0]) * 0.03, 0.5) : 0, nome = N.nome(c) || 'Contrato', formal = N.formal(c);
        return '<article class="vg-box vg-ct ' + tp + (mob ? ' vg-ct-abre" data-vg="ct" data-cid="' + esc(c.id) + '"' : '"') + (corCt(c) ? ' style="--vg-t:' + corCt(c) + '"' : '') + '><div class="vg-ct-h"><h3>' +
          (mob ? '<button type="button" class="vg-ct-tit" data-vg="ct" data-cid="' + esc(c.id) + '" aria-label="Abrir o contrato ' + esc(nome) + '">' + esc(nome) + ' <span aria-hidden="true">›</span></button>' : esc(nome)) + '</h3>' + (formal && formal !== nome ? '<span>' + esc(formal) + '</span>' : '') + '</div>' +
          (f ? '<div class="vg-ct-t">' + kmFaixaTxt(c, f) + (c.origem || c.destino ? ' · ' + esc(c.origem || '?') + ' → ' + esc(c.destino || '?') : '') + '</div>' : '') +
          '<div class="vg-ct-n"><b>' + tot + (oae ? (tot === 1 ? ' OAE' : ' OAEs') : tp === 'conserva' ? (tot === 1 ? ' segmento' : ' segmentos') : (tot === 1 ? ' ponto' : ' pontos')) + '</b><span>' + nf(ext, 2) + (oae ? ' km de OAEs' : ' km de atuação') + '</span></div>' +
          '<div class="vg-seg" aria-hidden="true">' + segs + '</div><div class="vg-ct-s">' + (txt || 'sem itens com km') + '</div>' + medLinha(c, tp) + ncLinha(c, tp, xs) + siacLinha(c) +
          '<div class="vg-ct-a">' + (f ? '<button type="button" class="btn small" data-vg="ir" data-fid="vd:' + esc(c.id) + '" data-a="' + (f[0] - pad) + '" data-b="' + (f[1] + pad) + '">' + (noMapa ? 'Ver no mapa' : 'Ver no desenho') + '</button>' : '') +
          (mob ? '' : '<button type="button" class="btn small ghost" data-vg="ct" data-cid="' + esc(c.id) + '">Abrir contrato →</button>') + '</div></article>';
      }).join('') + '</section>';
      var nFora = nT - cs.length;
      if (d.ativo && nFora > 0) h += '<div class="vg-fora"><span>' + nFora + (nFora === 1 ? ' contrato fora do filtro' : ' contratos fora do filtro') + '</span>' +
        '<button type="button" class="btn small" data-vg="ftodos" data-fid="ft:fora">Mostrar todos</button></div>';

      // busca e filtros por situação: contam só os contratos mostrados (as duas escolhas, contrato e situação, se somam)
      var conta = {};
      its.forEach(function (x) { conta[x.fk] = (conta[x.fk] || 0) + 1; });
      function chips(sits, pre, oae) {
        return sits.map(function (s) {
          var fk = pre + s[0], on = !st.off[fk];
          return '<button type="button" class="vg-chip' + (oae ? ' oae' : '') + '" data-vg="chip" data-fk="' + esc(fk) + '" aria-pressed="' + on + '"><i style="background:' + s[1] + '"></i>' + esc(s[0]) + ' <b>' + (conta[fk] || 0) + '</b></button>';
        }).join('');
      }
      // v270 (P4): no computador, nas Raias, os filtros de situação ficam logo abaixo do desenho (são também a legenda das cores)
      var chTopo = !mob && !noMapa, capG = function (g) { return esc(g[1]).replace(/\bOAEs\b/g, '<span class="sigla">OAEs</span>'); };
      h = h.replace('<!--vgchips-->', chTopo ? '<div class="vg-chips-l" role="group" aria-label="Filtros por situação">' + SIT_GR.filter(function (g) { return tem[g[0]]; }).map(function (g) {
        return '<span class="vg-chg"><span class="vg-cap">' + ({ pc: 'Pontos críticos', conserva: 'Conservação', sinal: 'Sinalização', oae: '<span class="sigla">OAEs</span>' }[g[0]] || capG(g)) + '</span>' + chips(sitsDe(g[0]), PRE[g[0]], g[0] === 'oae') + '</span>';
      }).join('') + '</div>' : '');
      h += '<section class="vg-box vg-filtros" aria-label="' + (chTopo ? 'Busca' : 'Busca e filtros') + '"><div class="vg-busca"><label class="vg-cap" for="vgBusca">' + (mob ? 'Buscar' : 'Ir para o km') + '</label>' +
        '<input id="vgBusca" type="search" autocomplete="off" placeholder="km (ex.: 794,5), ponto, OAE ou contrato" value="' + esc(st.q) + '"><div class="vg-res" id="vgRes">' + resultados() + '</div></div>' +
        (chTopo ? [] : SIT_GR).filter(function (g) { return tem[g[0]]; }).map(function (g) {
          return '<div class="vg-chips"><span class="vg-cap">' + esc(g[1]).replace(/\bOAEs\b/g, '<span class="sigla">OAEs</span>') + '</span><div>' + chips(sitsDe(g[0]), PRE[g[0]], g[0] === 'oae') + '</div></div>';
        }).join('') + '</section>';

      // lista do trecho da tela (no mapa, do trecho do mapa)
      h += listaSec(d, vis, mob, noMapa);

      // o redesenho troca tudo: guarda o foco (busca, botão ou marcação da caixa) e a rolagem do cartão do mesmo ponto e da
      // caixa "Contratos" aberta. data-fid é a identidade de controles repetidos (marcações, "Ver no desenho", grupos,
      // linhas da lista); se o controle some (resultado da busca, grupo que aproximou, ×, caixa fechada), o foco vai para
      // a busca, para o botão "Contratos" ou para o desenho. Depois do toque de dedo num resultado, vai para o desenho:
      // o campo de busca focado no toque reabriria o teclado (Android)
      var ae = document.activeElement, foco = null, dv = ae && ae.dataset || {};
      if (ae && ae !== host && host.contains(ae)) {
        foco = { q: dv.fid ? '[data-fid="' + cssEsc(dv.fid) + '"]' : ae.id ? '#' + ae.id : ae.tagName === 'SUMMARY' ? '.vg-mais summary' :
          dv.vg ? '[data-vg="' + dv.vg + '"]' + (dv.key ? '[data-key="' + cssEsc(dv.key) + '"]' : dv.fk ? '[data-fk="' + cssEsc(dv.fk) + '"]' : dv.cid ? '[data-cid="' + cssEsc(dv.cid) + '"]' : '') : null,
          alt: ae.closest && ae.closest('.vg-res') && !toque ? '#vgBusca' : ae.closest && ae.closest('.vg-fora') ? '[data-fid="ft:todos"]' :
            ae.closest && ae.closest('.vg-ctw') ? '[data-fid="ft:ct"]' : '.vg-diag' };
        if (ae.id === 'vgBusca') { foco.s = ae.selectionStart; foco.e = ae.selectionEnd; }
      }
      var cd0 = host.querySelector('.vg-card'), topo0 = cd0 && sel && cd0.dataset.key === sel.key ? cd0.scrollTop : 0;
      var pl0 = st.ct && host.querySelector('.vg-pnl-l'), rol0 = pl0 ? pl0.scrollTop : 0;
      host.innerHTML = '<div class="vg' + (sel ? ' com-card' : '') + (noMapa ? ' vg-com-mapa' : '') + '">' + h + '</div>';
      if (noMapa) {
        var slot = host.querySelector('.vg-mapa-slot');
        if (slot) slot.parentNode.replaceChild(MG.el, slot);
        // v256 (C9): no celular o mapa termina logo acima da barra de baixo (a altura fixa deixava o pé dele atrás da barra)
        if (cel()) {
          var pnM = document.getElementById('pgNav'), navM = pnM && pnM.getClientRects().length ? pnM.getBoundingClientRect().height : 0;
          MG.el.style.height = Math.max(300, Math.round(window.innerHeight - (MG.el.getBoundingClientRect().top + (window.scrollY || 0)) - navM - 12)) + 'px';
        } else MG.el.style.height = '';
        MG.geral(dm);
        if (!segue) { MG.janela(st.k0, st.k1); st.mpK = [st.k0, st.k1]; }
        MG.show();
      }
      balao();
      if (!sel) avisa('');   // cartão fechado (×, Esc, ponto que sumiu): o "Cartão aberto." não fica para trás
      if (topo0) { var cd1 = host.querySelector('.vg-card'); if (cd1) cd1.scrollTop = topo0; }
      if (rol0) { var pl1 = host.querySelector('.vg-pnl-l'); if (pl1) pl1.scrollTop = rol0; }
      if (foco) {
        var fn = (foco.q && host.querySelector(foco.q)) || host.querySelector(foco.alt);
        // a marcação ficou na caixa fechada (escondida, sem foco): o foco vai ao botão "Contratos"
        if (fn && fn.closest && fn.closest('.vg-pnl[hidden]')) fn = host.querySelector('[data-fid="ft:ct"]');
        refoco = true;
        if (fn) { try { fn.focus({ preventScroll: true }); if (foco.s != null) fn.setSelectionRange(foco.s, foco.e); } catch (e) { /* navegador antigo */ } }
        refoco = false;
      }
      // a largura real da faixa decide trecho, símbolo e grupo: se mudou (cartão aberto, tela girada), desenha de novo
      var tk = trk(), w = tk ? tk.clientWidth : 0;
      if (w && Math.abs(w - W) > 3 && !medido) { W = w; render(true); return; }
      folga();
    }
    // lista "No trecho da tela" (no mapa, "No trecho do mapa": o onMove a refaz sozinha quando o mapa mexe)
    function listaSec(d, vis, mob, noMapa) {
      if (noMapa && (identDe(d) || {}).auto) return listaIdent(d, vis);
      var visL = vis.filter(function (x) { return !copia230(x, d); });
      var ord = visL.sort(function (a, b) { return a.km - b.km; }), max = mob ? 8 : 12;
      return '<section class="vg-box vg-lista" aria-label="Itens no trecho da tela"><div class="vg-lista-h"><h3>' + (noMapa ? 'No trecho do mapa' : 'No trecho da tela') + '</h3><span>' + visL.length + (visL.length === 1 ? ' item' : ' itens') + ', por km</span></div><div class="vg-tab">' +
        (mob ? '' : '<div class="vg-tr h"><span>Contrato</span><span>Ponto ou OAE</span><span class="n">km</span><span class="n">Extensão</span><span>Situação</span></div>') +
        ord.slice(0, max).map(function (x) {
          var nome = x.oae ? (nomeP(x) || '?') + (x.p.codigo ? ' · ' + x.p.codigo : '') : (x.p.nome || '?'), km = kmTxt(x).replace(/^km (local |MP )?/, '');
          var sit = '<i style="background:' + esc(x.cor) + '"></i>' + esc(x.st) + (!x.oae && x.inf.pctText ? ' · ' + esc(x.inf.pctText) : '');
          // celular: "314 · P1"; computador: o nome do contrato na primeira coluna
          if (mob) return '<button type="button" class="vg-tr m' + (st.sel === x.key ? ' sel' : '') + '" data-vg="sel" data-fid="li:' + esc(x.key) + '" data-key="' + esc(x.key) + '"><span><b>' + esc((N.numeroCurto(x.c) || N.nome(x.c)) + ' · ' + nome) + '</b><small class="s">' + sit + '</small></span><span class="n">km ' + km + '</span></button>';
          return '<button type="button" class="vg-tr' + (st.sel === x.key ? ' sel' : '') + '" data-vg="sel" data-fid="li:' + esc(x.key) + '" data-key="' + esc(x.key) + '"><span>' + esc(N.nome(x.c)) + '</span><span><b>' + esc(nome) + '</b></span>' +
            '<span class="n">' + km + '</span><span class="n">' + (x.oae ? (Number(x.p.extensao) ? nf(x.p.extensao, 1) + ' m' : '–') : nf(x.kf - x.km, 2) + ' km') + '</span><span class="s">' + sit + '</span></button>';
        }).join('') + '</div>' + (ord.length > max ? '<span class="vg-resto">e mais ' + (ord.length - max) + ' no trecho da tela; aproxime para ver menos</span>' : '') + '</section>';
    }
    // v192: a lista numerada de cada contrato de pontos escolhido (opção C): número, nome, km e extensão; as que estão no mapa
    // ficam marcadas e a aberta mais forte. Tocar abre o cartão e aproxima o mapa (mostrar → focaMapa → MG.foca)
    function listaIdent(d, vis) {
      var idt = identDe(d), naTela = {};
      vis.forEach(function (x) { naTela[x.key] = true; });
      var todasT = listaTodasT(idt, naTela);
      // v224: as listas das OAEs passaram para a legenda do mapa, embaixo do botão de cada uma; aqui ficam as dos pontos críticos
      return idt.cts.filter(function (c) { return grupoCt(c) === 'pc'; }).map(function (c) { return listaCt(d, idt, c, naTela, todasT, false); }).join('');
    }
    function listaTodasT(idt, naTela) { return idt.cts.every(function (c) { return idt.por[c.id].every(function (x) { return naTela[x.key] || st.off[x.fk]; }); }); }
    // a lista de um contrato; naLeg: dentro da legenda do mapa (as das OAEs), sem a moldura de seção
    function listaCt(d, idt, c, naTela, todasT, naLeg) {
      if (!idt.por[c.id]) return '';
      var pc = grupoCt(c) === 'pc', xs = idt.por[c.id].filter(function (x) { return !st.off[x.fk]; }), tit = pc ? N.nome(c) : nomeOae(d, c);
      var oQue = pc ? (xs.length === 1 ? 'ponto crítico' : 'pontos críticos') : xs.length === 1 ? 'OAE' : 'OAEs';
      return (naLeg ? '<div class="vg-lgl vg-ident" role="region"' : '<section class="vg-box vg-lista vg-ident"') + ' aria-label="' + esc(tit) + ': ' + oQue + ' numerados"><div class="vg-lista-h"><h3>' + esc(tit) + '</h3><span>' + xs.length + ' ' + oQue + ', pela ordem do km · tocar abre no mapa</span></div>' +
        '<div class="vg-il' + (pc ? ' pc' : xs.some(function (x) { return String(idt.nome[x.key] || '').length > 16; }) ? ' longo' : '') + '">' + xs.map(function (x) {
          var n = idt.num[x.key], nm = idt.nome[x.key], c0 = pc || modo() === 'nc' ? x.cor : idt.cor[c.id];
          var ext = x.oae ? (Number(x.p.extensao) ? nf(x.p.extensao, 0) + ' m' : '') : x.kf > x.km ? nf(x.kf - x.km, 2) + ' km' : '';
          var km = 'km ' + nf(x.km, 1) + (!x.oae && x.kf - x.km >= 0.05 ? ' a ' + nf(x.kf, 1) : '');
          var dt = km + (ext ? ' · ' + ext : '') + (pc ? ' · ' + x.st + (x.inf && x.inf.pctText ? ' ' + x.inf.pctText : '') : '');
          return '<button type="button" class="vg-ir' + (st.sel === x.key ? ' sel' : '') + (naTela[x.key] && !todasT ? ' tela' : '') + '" data-vg="sel" data-fid="li:' + esc(x.key) + '" data-key="' + esc(x.key) + '">' +
            '<b class="vg-in' + (claro(c0) ? ' cl' : '') + '" style="--c:' + esc(c0) + '">' + esc(n) + '</b>' + (nm ? '<b class="vg-inm">' + esc(nm) + '</b>' : '') + '<span class="vg-ikm">' + esc(dt) + '</span></button>';
        }).join('') + '</div>' + (naLeg ? '</div>' : '</section>');
    }
    // v224: a lista das OAEs de um contrato está aberta? O toque no botão da legenda decide; sem toque, aberta só quando o
    // contrato foi escolhido no filtro (o modo dos números da v192)
    function listaOn(d, c) {
      if (st.lst[c.id] != null) return !!st.lst[c.id];
      var idt = identDe(d);
      return !!(idt && idt.auto && idt.por[c.id]);
    }
    // a cor de cada faixa de OAEs (sem cor de contrato nas raias), fixa pela ordem dos contratos: a mesma no botão, no número e na lista
    function corOae(d, c) {
      if (corCt(c)) return corCt(c);
      var usadas = {};
      Object.keys(CORES).forEach(function (k) { usadas[CORES[k]] = true; });
      var livres = COR_LIVRE.filter(function (h) { return !usadas[h]; }).sort(function (a, b) { return (b === '#00838F') - (a === '#00838F'); });
      var i = d.todos.filter(function (k) { return grupoCt(k) === 'oae' && !corCt(k); }).indexOf(c);
      return (i >= 0 && livres[i]) || '#3B4540';
    }
    // "OAEs 230" só com as não atendidas na tela: "OAEs sem Proarte" (o nome do item no app); com todas, "OAEs 230"
    function nomeOae(d, c) { return c.oaes230 ? (todas230(d, c) ? 'OAEs 230' : 'OAEs sem Proarte') : N.nome(c); }
    function claro(c) {
      var m = /^#?([0-9a-f]{6})$/i.exec(String(c || ''));
      if (!m) return false;
      var n = parseInt(m[1], 16);
      return 0.299 * (n >> 16 & 255) + 0.587 * (n >> 8 & 255) + 0.114 * (n & 255) > 165;
    }
    // "km 794 – 840 · 46 km na tela" (no mapa, "no mapa")
    // curto (v287): dentro do cartão, que já diz "Na tela" ou "No mapa" no rótulo
    function faixaTxt(k0, k1, noMapa, curto) {
      var R = k1 - k0, c = R < 20 ? 1 : 0;
      return 'km ' + nf(k0, c) + ' – ' + nf(k1, c) + ' · ' + nf(R, c) + ' km' + (curto ? '' : noMapa ? ' no mapa' : ' na tela');
    }
    // o que o mapa desenha: os itens dos contratos mostrados, com os filtros de situação (sem a cópia das OAEs 230), e o
    // trecho de cada contrato. Lado da rodovia: pontos críticos 1, conservação -1, sinalização -2, OAEs no eixo (0)
    // v192 (opção C, pedido de 13/11/2026): com até 3 contratos escolhidos, os de pontos (pontos críticos e OAEs) ganham o modo
    // de identificação: número no mapa e a lista numerada embaixo. Com todos os contratos, o mapa fica como era.
    // Números: OAEs pela ordem do km (1 a N); pontos críticos pelo nome (P1), ou P e a ordem quando o nome é comprido
    function identDe(d) {
      if (d._ident !== undefined) return d._ident;
      // v224: fora desse modo (auto), só as OAEs cuja lista foi aberta pelo botão da legenda do mapa (st.lst)
      var auto = !!(d.ativo && d.mostra.length <= 3);
      var cs = d.mostra.filter(function (c) { var g = grupoCt(c); return auto ? g === 'pc' || g === 'oae' : g === 'oae' && st.lst[c.id] === true; });
      if (!cs.length) return (d._ident = null);
      var r = { cts: cs, num: {}, nome: {}, por: {}, cor: {}, auto: auto };
      cs.forEach(function (c) {
        var pc = grupoCt(c) === 'pc', xs = d.on.filter(function (x) { return x.c === c && !copia230(x, d); }).sort(function (a, b) { return a.km - b.km || a.kf - b.kf; });
        r.por[c.id] = xs;
        // OAEs (sem cor de contrato nas raias): uma cor livre, para o número e a lista
        r.cor[c.id] = pc ? corCt(c) || '#3B4540' : corOae(d, c);
        xs.forEach(function (x, i) {
          var nm = String(nomeP(x) || x.p.codigo || '').trim();
          // v197: OAE sem o "sobre o" ("Ponte sobre o Rio Pacajá" → "Ponte Rio Pacajá"; "Ponte Ambé I" fica igual;
          // pedido de 17/11/2026, depois da v196 sem o "Ponte"); só na lista e no rótulo do mapa, o cadastro fica igual
          if (!pc) nm = nm.replace(/^(ponte)\s+sobre\s+(o|a)\s+/i, '$1 ');
          // v224/v225: as do Proarte com "Ponte" na frente, como as sem Proarte (nomeP, acima)
          if (pc && nm && nm.length <= 6) { r.num[x.key] = nm; r.nome[x.key] = ''; }
          else { r.num[x.key] = pc ? 'P' + (i + 1) : String(i + 1); r.nome[x.key] = nm; }
        });
      });
      return (d._ident = r);
    }
    function dadosMapa(d, its) {
      var idt = identDe(d), ladoDe = {}, cts = [], vistos = {}, leg = [], ordem = SIT_C.concat(SIT_O, SIT_M).map(function (s0) { return s0[0]; });
      d.mostra.forEach(function (c) {
        var g = grupoCt(c), lado = g === 'pc' ? 1 : g === 'conserva' ? -1 : g === 'sinal' ? -2 : 0;
        ladoDe[c.id] = lado;
        // cada contrato com linha na cor dele; a sinalização em cinza (fino e tracejado no mapa)
        cts.push({ c: c, f: d.fx[c.id], lado: lado, trilho: lado !== 0, cor: (idt && idt.cor[c.id]) || corCt(c) || (lado === -2 ? '#5C6661' : '#3B4540'), nome: N.nome(c),
          rot: (g === 'pc' ? 'PC ' : g === 'conserva' ? 'Cons. ' : g === 'sinal' ? 'Sinal. ' : '') + (N.numeroCurto(c) || N.nome(c)) });
      });
      // no mapa (não nas raias), as cores da situação das medições só nos pontos críticos (pedido de 12/11/2026): os itens da
      // conservação e da sinalização ficam na cor do contrato e as OAEs do Proarte num cinza só. As não atendidas pelo Proarte
      // (categoria, não situação) e o modo Não conformidades continuam como estão
      var md = modo();
      var itM = its.filter(function (x) { return !st.off[x.fk] && !copia230(x, d); }).map(function (x) {
        var semSit = md !== 'nc' && grupoCt(x.c) !== 'pc' && !x.c.oaes230, lado = ladoDe[x.c.id] || 0;
        var cor = semSit ? corCt(x.c) || (lado === -2 ? '#5C6661' : '#59615D') : x.cor;
        if (!semSit && !vistos[x.st]) { vistos[x.st] = true; leg.push({ cor: x.cor, txt: x.st }); }
        var nome = x.p.nome || x.p.codigo ? String(nomeP(x) || x.p.codigo) : '';
        // v195 (pedido de 16/11/2026): no modo NC, segmento sem NC também fica sem ponto (só a linha do contrato); o ponto cinza
        // de "sem NC" em cada segmento não informava nada. Com NC aberta ou em correção, o ponto continua
        var semPto = semSit || (md === 'nc' && x.st === 'Sem não conformidade');
        return { key: x.key, c: x.c, p: x.p, km: x.km, kf: x.kf, cor: cor, neutro: semSit, semPto: semPto, st: x.st, peso: semSit ? 0 : PESO[x.st] || 0, oae: x.oae, apag: x.apag, lado: lado,
          nome: nome, num: idt && idt.num[x.key] != null ? idt.num[x.key] : null, nomeN: idt ? idt.nome[x.key] || '' : '', tip: (nome || (x.oae ? 'OAE' : 'Ponto')) + (x.oae && x.p.codigo && x.p.nome ? ' · ' + x.p.codigo : '') + ' · ' + kmTxt(x, x.kf > x.km) + (x.st ? ' · ' + x.st : '') };
      });
      leg.sort(function (a, b) { return ordem.indexOf(a.txt) - ordem.indexOf(b.txt); });
      return { itens: itM, cts: cts, sel: st.sel, leg: modo() ? leg : [], legT: leg, ident: !!(idt && idt.auto) };
    }
    // toque num item do mapa: abre (ou fecha) o mesmo cartão das raias, sem mexer no trecho do mapa
    function noMapaSel(key) {
      var x = achar(key);
      if (!x) return;
      if (st.sel === key) { fechar(); return; }
      st.mais = null; st.sel = key;
      render();
      avisa(String(nomeP(x) || x.p.codigo || 'Ponto') + ', km ' + nf(x.km, 2) + ', ' + x.st + '. Cartão aberto.');
      if (cel()) { enquadrar(); focaMapa(key); } else { verTopo(host.querySelector('.vg-card')); if (identDe(itens()) && MG) MG.foca(key); }
    }
    // o item do cartão à vista no mapa. Celular: depois da rolagem do enquadrar(), na faixa entre a barra do topo e a folha
    // perto (v235, "Ver no mapa" do cartão): aproxima sempre no item, e não só quando ele está fora da tela
    function focaMapa(key, perto) {
      if (!st.ultMapa || !MG) return;
      if (!cel()) {
        if (!perto) { MG.foca(key); return; }
        // o mapa acabou de entrar na tela: espera ele ter tamanho e enquadrar o trecho (show, 30 ms)
        setTimeout(function () { if (st.sel === key && MG && st.ultMapa) MG.foca(key, null, true); }, 90);
        return;
      }
      setTimeout(function () {
        if (st.sel !== key || !MG) return;
        if (perto) enquadrar(true);   // confere de novo: uma rolagem suave que ainda corria (a do toque no item) pode ter passado do ponto
        var tb = document.querySelector('.topbar'), cd = host.querySelector('.vg-card');
        MG.foca(key, { top: tb ? tb.getBoundingClientRect().bottom : 0, bottom: cd ? cd.getBoundingClientRect().top : window.innerHeight }, perto);
      }, 450);
    }
    // o mapa mexeu: o trecho dele vira o trecho da visão (volta para as raias no mesmo km) e a lista acompanha, sem redesenhar
    // o resto (o foco e a caixa "Contratos" ficam como estão)
    function noMapaMove(f) {
      if (!st.ultMapa || !f || !(f[1] >= f[0])) return;
      st.k0 = f[0]; st.k1 = f[1]; st.mpK = [f[0], f[1]];
      var d = itens(), vis = d.on.filter(function (x) { return x.kf >= f[0] && x.km <= f[1] && !st.off[x.fk]; });
      // v192: na lista numerada só as marcas "no mapa" mudam (a lista fica onde está, com a rolagem e o foco)
      var idt = identDe(d);
      if (idt) {
        var naT = {};
        vis.forEach(function (x) { naT[x.key] = true; });
        var bs = host.querySelectorAll('.vg-ident .vg-ir'), todas = [].every.call(bs, function (b) { return naT[b.getAttribute('data-key')]; });
        bs.forEach(function (b) { b.classList.toggle('tela', !todas && !!naT[b.getAttribute('data-key')]); });
      }
      // v224: com a lista de OAEs aberta pela legenda (sem o modo dos números), a lista "No trecho do mapa" continua embaixo
      if (!idt || !idt.auto) {
        var li = host.querySelector('.vg-lista:not(.vg-ident)');
        if (li && !li.contains(document.activeElement)) li.outerHTML = listaSec(d, vis, cel(), true);
      }
      var fx = host.querySelector('.vg-faixa');
      if (fx) fx.textContent = faixaTxt(f[0], f[1], true, !!fx.getAttribute('data-curto'));
    }
    // v269 (P3): fora do celular, nas Raias, o cartão é um balão logo abaixo do item escolhido, com a ponta nele.
    // O desenho não perde largura: nada muda de lugar ao abrir. Sem o item à vista, o balão fica no canto de cima, à direita
    function balao() {
      var cd = host.querySelector('.vg-card'), meio = host.querySelector('.vg-meio');
      if (!cd || !meio) return;
      cd.classList.remove('seta');
      ['--bx', '--by', '--sx'].forEach(function (p) { cd.style.removeProperty(p); });
      if (cel() || host.querySelector('.vg-com-mapa')) return;
      var k = cd.dataset.key, mk = host.querySelector('.vg-mk.sel');
      if (!mk && grupoDe[k]) mk = host.querySelector('[data-fid="' + cssEsc(grupoDe[k]) + '"]');
      var rm = meio.getBoundingClientRect(), w = Math.min(400, rm.width - 16);
      if (!mk || !mk.getClientRects().length) { cd.style.setProperty('--bx', Math.round(rm.width - w - 16) + 'px'); cd.style.setProperty('--by', '64px'); return; }
      var r = mk.getBoundingClientRect(), cx = r.left + r.width / 2 - rm.left, esq = Math.max(8, Math.min(rm.width - w - 8, cx - 48));
      cd.style.setProperty('--bx', Math.round(esq) + 'px');
      cd.style.setProperty('--by', Math.round(r.bottom - rm.top + 14) + 'px');
      cd.style.setProperty('--sx', Math.round(Math.max(18, Math.min(w - 18, cx - esq))) + 'px');
      cd.classList.add('seta');
    }
    function cssEsc(s) { return window.CSS && CSS.escape ? CSS.escape(s) : String(s).replace(/["\\]/g, '\\$&'); }
    // leitor de tela: o aviso fica fora do host, que é trocado a cada desenho (index.html #vgAviso); '' limpa
    function avisa(t) {
      if (!t && !avisado) return;
      var av = document.getElementById('vgAviso');
      avisado = !!t;
      if (av) av.textContent = t;
    }
    // no celular o cartão é uma folha presa embaixo: o fim da página ganha a altura dela, para nada ficar escondido
    function folga() {
      var vg = host.firstChild, cd = host.querySelector('.vg-card');
      if (vg && vg.style) vg.style.paddingBottom = cel() && cd ? (cd.offsetHeight + 12) + 'px' : '';
    }

    // [Tudo] [Contratos ▾] e a caixa seletora logo abaixo, por cima do desenho: os contratos por tipo, na ordem fixa, cada um
    // com o símbolo da raia (losango: pontos críticos; faixa: conservação; círculo: pontes) e o trecho de km. Sem escolha,
    // nada marcado e "Tudo" escuro (também no aviso: a escolha guardada não chegou e a tela mostra todos); com escolha, o
    // botão escuro diz os números (até 3) ou quantos. A caixa é sempre desenhada (escondida quando fechada), para o
    // aria-controls apontar para ela
    function caixaContratos(d) {
      var ms = d.escolha ? d.mostra : [], n = ms.length;
      // v189 (pedido de 13/11/2026): uma lista só, "Contratos: Todos ▾", sem o "Tudo" ao lado (parecia um par e era uma lista);
      // "Mostrar todos", na caixa, desfaz a escolha
      var vis = 'Contratos: ' + (n ? (n <= 3 ? ms.map(function (c) { return N.numeroCurto(c) || N.nome(c); }).join(', ') : n) : 'Todos');
      // o nome acessível começa pelo texto visível, para o comando de voz achar o botão
      var nomeB = vis + ', mostrando ' + (n ? eLista(ms.map(function (c) { return N.nome(c); })) : 'todos');
      // v287: o botão no padrão novo da barra de filtro (.bf do index.html): "Contratos" em cima, a escolha embaixo; com escolha, em azul claro
      var s = '<div class="vg-ctw"><div class="bf vg-ctbf" role="group" aria-label="Contratos mostrados">' +
        '<button type="button" class="bf-p fl vg-ctb' + (n ? ' az' : '') + '" data-vg="painel" data-fid="ft:ct" aria-expanded="' + !!st.ct + '" aria-controls="vgCts" aria-label="' + esc(nomeB) + '">' +
        '<span class="bf-t"><span class="bf-r">Contratos</span><span class="bf-v">' + esc(vis.replace(/^Contratos: /, '')) + '</span></span><i class="bf-s"></i></button></div>' +
        '<div class="vg-pnl" id="vgCts" role="group" aria-label="Escolher os contratos mostrados"' + (st.ct ? '' : ' hidden') + '><div class="vg-pnl-l">';
      // por grupo (a sinalização, 709, à parte, com a cor da conservação); sem N.grupo (nomes antigos), pelo tipo
      var grs = N.grupo ? N.grupos || N.tipos : N.tipos, grDe = N.grupo || N.tipo;
      grs.forEach(function (t) {
        var cs = d.todos.filter(function (c) { return grDe(c) === t; }), tc = t === 'sinal' ? 'conserva' : t;
        if (!cs.length) return;
        s += '<fieldset class="vg-pg ' + tc + '"><legend class="vg-cap">' + esc(N.palavra(t)) + '</legend>' + cs.map(function (c) {
          var on = d.escolha && !!d.dentro[c.id], f = d.fx[c.id];
          return '<label class="vg-op' + (on ? ' on' : '') + '" title="' + esc(N.completo(c)) + '"><input type="checkbox" data-ck="' + esc(c.id) + '" data-fid="ck:' + esc(c.id) + '"' + (on ? ' checked' : '') + '>' +
            '<span class="vg-op-s" aria-hidden="true"><i class="vg-sb ' + tc + '"' + (corCt(c) ? ' style="--vg-t:' + corCt(c) + '"' : '') + '></i></span><span class="vg-op-t"><b>' + esc(N.nome(c) || 'Contrato') + '</b><small>' + (c.kmLocal ? 'km local ' + nf(c.kmIni, 1) + ' – ' + nf(c.kmFim, 1) + ' (km próprio)' : f ? kmFaixaTxt(c, f) : 'sem km') + '</small></span>' +
            (d.novos[c.id] ? '<small class="vg-novo">novo</small>' : '') + '</label>' +
            // "OAEs 230" marcada: logo abaixo, só as não atendidas ou todas
            (c.oaes230 && (on || !d.escolha) ? botoes230('m1') : '');
        }).join('') + '</fieldset>';
      });
      // "Mostrar todos" (só com algo marcado: no aviso a tela já mostra todos e o "Tudo" basta) desmarca tudo sem fechar a
      // caixa; "Pronto" fecha
      return s + '</div><div class="vg-pnl-p">' + (d.escolha ? '<button type="button" class="btn small ghost" data-vg="ftodos" data-fid="ft:limpa">Mostrar todos</button>' : '') +
        '<button type="button" class="btn small" data-vg="pronto" data-fid="ft:pronto">Pronto</button></div></div></div>';
    }
    // fecha a caixa; com foco (Esc, "Pronto"), ele volta ao botão "Contratos"
    function fechaCaixa(foco) {
      st.ct = false;
      render();
      var b = foco && host.querySelector('[data-fid="ft:ct"]');
      if (b) { try { b.focus({ preventScroll: true }); } catch (e) { /* navegador antigo */ } }
    }
    // marcar ou desmarcar um contrato. A escolha que vale é a da tela (d.mostra): os guardados que ainda não chegaram não
    // contam aqui (aplicaFiltro os devolve). Sem escolha, marcar mostra só ele; desmarcar o último volta a "Tudo"
    function escolhidos() { var d = itens(); return d.escolha ? d.mostra.map(function (c) { return c.id; }) : null; }
    function marcar(id, on) {
      var s = (escolhidos() || []).filter(function (x) { return x !== id; });
      return on ? s.concat([id]) : s;
    }
    // nova escolha (null = Tudo): guarda no aparelho com os contratos que existem agora (os que chegarem depois são "novo").
    // Todos marcados continuam marcados (a escolha fica explícita; um contrato novo entra desmarcado). Os guardados que
    // ainda não chegaram do banco continuam na escolha. A faixa total passa a ser a dos escolhidos
    function aplicaFiltro(s) {
      var d = itens(), aqui = d.todos.map(function (c) { return c.id; });
      if (s && !s.length) s = null;
      if (s && d.escolha) filtro.sel.forEach(function (i) { if (aqui.indexOf(i) < 0 && s.indexOf(i) < 0) s.push(i); });
      filtro = { sel: s, vistos: aqui };
      selM = mapaDe(s); vistosM = mapaDe(aqui);
      gravarFiltro(FILTRO_KEY, filtro);
      cacheIt = null;
      F = faixaMostrada(itens());
    }
    function anuncio() { var d = itens(); return 'Mostrando ' + (d.ativo ? eLista(d.mostra.map(function (c) { return N.nome(c); })) : 'todos os contratos') + '.'; }
    // o filtro mudou: enquadra a união dos escolhidos (a faixa total, com folga) e o leitor de tela diz o que ficou
    // v224: a troca do filtro esquece as listas de OAEs fechadas à mão (com o contrato escolhido no filtro, a lista dele volta aberta);
    // as abertas à mão continuam
    function mudaFiltro(s) { aplicaFiltro(s); st.k0 = null; Object.keys(st.lst).forEach(function (k) { if (!st.lst[k]) delete st.lst[k]; }); render(); avisa(anuncio()); }

    // v239 (item 6 dos Caminhos): a parte da busca por nome ficou à parte, para servir também à busca de qualquer tela
    // (buscar, pedida pelo app). cts: os contratos em que todos os termos batem (o "OAEs 230" não é contrato)
    function acharNome(q, d) {
      // o nº de um contrato ("315", sem "km"): os pontos dele vêm antes do botão de km (o Enter escolhe o primeiro)
      var ehCt = /^\d+$/.test(q) && d.todos.some(function (c) { return N.numeroCurto(c) === String(Number(q)); });
      // nome: cada palavra em qualquer ordem ("Lote 02 P1", "315 P1", "proarte"), sem ligar para acento; procura em todos
      // os contratos, também nos fora do filtro. Ordem: nome igual a um termo (2) e termo que é parte do nome do contrato
      // ou o nº curto dele (1) valem mais; o nome igual ao digitado vem primeiro
      var ql = semAc(q), termos = ql.split(/\s+/).filter(Boolean), max = 6;
      // "lote 02" ou "lote 2" filtra pelo número do lote da licitação (o "02" do nº do contrato não traz o outro lote; o
      // "CT 424 · OAEs" do 424 não é lote); os outros termos continuam livres. Se nenhum contrato tem esse lote, vale como texto comum
      var lm = /(?:^|\s)lote\s*0*(\d+)(?=\s|$)/.exec(ql), nl = lm ? Number(lm[1]) : null;
      var nLote = function (c) { var m = /\d+/.exec(N.loteReal(c)); return m ? Number(m[0]) : null; };
      if (nl != null && d.todos.some(function (c) { return nLote(c) === nl; })) termos = ql.replace(lm[0], ' ').split(/\s+/).filter(Boolean); else nl = null;
      // texto de cada contrato para a busca, uma vez por busca: Lote, nº, nome de tela e nome formal (String(): lote ou nº
      // numérico, de backup ou do banco, não pode quebrar a busca)
      var txt = {};
      d.todos.forEach(function (c) { txt[c.id] = semAc([c.lote, c.numero, N.nome(c), N.formal(c), N.tipo(c) === 'oae' ? 'pontes oae oaes' : '', c.oaes230 ? 'nao atendidas fora proarte' : ''].map(function (v) { return v == null ? '' : String(v); }).join(' ')); });
      function nota(x) {
        var nome = semAc(x.p.nome), nomeC = semAc(nomeP(x)), cod = semAc(x.p.codigo), ctw = txt[x.c.id].split(/\s+/), ct = N.numeroCurto(x.c);
        return termos.reduce(function (t, w) { return t + (w === nome || w === cod || ql === nome || ql === nomeC || ql === cod ? 2 : ctw.indexOf(w) >= 0 || w === ct ? 1 : 0); }, 0);
      }
      var ach = d.lista.filter(function (x) {
        if (copia230(x, d) || (nl != null && nLote(x.c) !== nl)) return false;
        var s = semAc((nomeP(x) || '') + ' ' + (x.p.codigo || '')) + ' ' + txt[x.c.id];
        return termos.every(function (w) { return s.indexOf(w) >= 0; });
      }).map(function (x) { return { x: x, n: nota(x) }; }).sort(function (a, b) { return b.n - a.n || b.x.on - a.x.on || a.x.km - b.x.km; }).map(function (r) { return r.x; });
      var cts = d.todos.filter(function (c) {
        return !c.oaes230 && (nl == null || nLote(c) === nl) && (termos.length > 0 || nl != null) && termos.every(function (w) { return txt[c.id].indexOf(w) >= 0; });
      });
      return { ehCt: ehCt, ach: ach, cts: cts };
    }
    // a busca de qualquer tela: por km (o que está no km, com 500 m de folga; sem nada ali, os 4 mais próximos) e por nome,
    // em todos os contratos, sem mexer no desenho nem no filtro. Devolve dados; quem desenha e abre é o app
    function buscar(q, max) {
      q = String(q == null ? '' : q).trim();
      if (!q) return null;
      if (!gesto) cacheIt = null;
      var d = itens(), n = kmBusca(q), r = acharNome(q, d), FOLGA = 0.5, longe = false;
      var dist = function (x) { return n >= x.km && n <= x.kf ? 0 : Math.min(Math.abs(n - x.km), Math.abs(n - x.kf)); };
      var noKm = n == null ? [] : d.lista.filter(function (x) { return !copia230(x, d); }).sort(function (a, b) { return dist(a) - dist(b) || a.km - b.km; });
      var perto = noKm.filter(function (x) { return dist(x) <= FOLGA; });
      if (n != null && !perto.length && !r.ach.length && noKm.length) { perto = noKm.slice(0, 4); longe = true; }
      var vistos = {}, its = [];
      (r.ehCt ? r.ach.concat(perto) : perto.concat(r.ach)).forEach(function (x) { if (!vistos[x.key]) { vistos[x.key] = true; its.push(x); } });
      return { km: n, longe: longe, cts: r.cts, total: its.length, itens: its.slice(0, max || 8).map(function (x) {
        return { key: x.key, c: x.c, p: x.p, ct: N.nome(x.c), nome: String(nomeP(x) || '?') + (x.p.codigo && String(nomeP(x) || '').indexOf(x.p.codigo) < 0 ? ' · ' + x.p.codigo : ''),
          kmT: kmTxt(x, x.kf > x.km), st: x.st || '', medN: x.inf && x.inf.medN != null ? x.inf.medN : null };
      }) };
    }
    function resultados() {
      var q = (st.q || '').trim();
      if (!q) return '';
      var d = itens();
      var out = [], kmB = [], n = kmBusca(q);
      if (n != null) {
        // fora do trecho dos contratos escolhidos (sem a folga do desenho; nenhum deles com km conta como fora), mas no
        // trecho dos outros: mostra todos e vai ao km
        var FT = d.ativo ? faixaTotal(d.todos, d.fx, W) : F, U = d.ativo ? envoltoria(d.mostra, d.fx) : F;
        if (U && n >= U[0] && n <= U[1]) kmB.push('<button type="button" data-vg="km" data-km="' + n + '">Ir ao km ' + nf(n, n % 1 ? 2 : 0) + '</button>');
        else if (n >= FT[0] && n <= FT[1]) kmB.push('<button type="button" data-vg="kmtodos" data-km="' + n + '">Mostrar todos e ir ao km ' + nf(n, n % 1 ? 2 : 0) + '</button>');
        else kmB.push('<span class="vg-res-n">O desenho vai do km ' + nf(FT[0], 0) + ' ao km ' + nf(FT[1], 0) + '.</span>');
      }
      var rN = acharNome(q, d), ehCt = rN.ehCt, ach = rN.ach, max = 6;
      // resultado de contrato fora do filtro (no mesmo peso, depois dos de dentro): "· fora do filtro"; ao escolher, o
      // contrato entra no filtro
      ach.slice(0, max).forEach(function (x) {
        out.push('<button type="button" data-vg="achar" data-key="' + esc(x.key) + '">' + esc(N.nome(x.c) + ' · ' + (nomeP(x) || '?') + (x.p.codigo ? ' · ' + x.p.codigo : '') + ' · km ' + nf(x.km, 2)) +
          (x.on ? '' : '<span class="vg-res-f"> · fora do filtro</span>') + '</button>');
      });
      if (ach.length > max) out.push('<span class="vg-res-n">e mais ' + (ach.length - max) + '; digite também o número do contrato</span>');
      out = ehCt && ach.length ? out.concat(kmB) : kmB.concat(out);
      return out.length ? out.join('') : '<span class="vg-res-n">Nada encontrado.</span>';
    }
    // pre: o que o leitor de tela diz antes (o contrato que entrou no filtro); baixo: veio da busca ou da lista, embaixo
    // do desenho (no computador, o cartão que abriu lá em cima vem à vista)
    // v235 (item 8 dos Caminhos): "Ver no mapa" do cartão, nas raias, fica na tela inicial: troca para o mapa de todos os
    // contratos, aproximado no item, com o cartão aberto (antes abria o mapa do contrato). No computador é a troca
    // Raias | Mapa (sem gravar a preferência); no celular e no tablet, a parte Mapa da barra de baixo (o app troca, e o
    // Voltar volta às raias). Já no mapa, o botão é "Mapa do contrato" e abre o contrato, como antes. false = não deu
    function verNoMapa(x) {
      if (forma() === 'mapa' || !temMapaG() || !mapaG() || st.off[x.fk] || copia230(x, itens())) return false;
      var key = x.key;
      if (formaFixa()) { if (!o.onVerMapa || !o.onVerMapa()) return false; }
      else { st.forma = 'mapa'; render(); if (o.onForma) o.onForma('mapa'); }
      if (forma() !== 'mapa' || !st.ultMapa || st.sel !== key) return true;
      avisa('No mapa de todos os contratos, em ' + String(nomeP(x) || x.p.codigo || 'item') + '. Cartão aberto.');
      if (cel()) enquadrar(true);   // celular: o mapa sobe para logo abaixo da barra do topo (o cartão cobre a parte de baixo)
      focaMapa(key, true);
      return true;
    }
    function mostrar(x, pre, baixo) {
      // escolhido fora da tela: centraliza nele, mantendo o zoom
      if (x.kf < st.k0 || x.km > st.k1) { var R = st.k1 - st.k0, m = (x.km + x.kf) / 2, r = lim(m - R / 2, m + R / 2); st.k0 = r[0]; st.k1 = r[1]; }
      if (st.sel !== x.key) st.mais = null;
      st.sel = x.key;
      render();
      avisa((pre || '') + String(nomeP(x) || x.p.codigo || 'Ponto') + ', km ' + nf(x.km, 2) + ', ' + x.st + '. Cartão aberto.');
      if (cel()) enquadrar(); else if (baixo) verTopo(host.querySelector('.vg-card'));
      focaMapa(x.key);
    }
    // fecha o cartão. Com o foco no cartão, solto na página ou no marcador do próprio ponto, ele vai ao marcador do ponto
    // (ou ao grupo que o contém, ou à linha da lista; senão, ao desenho). Num controle de fora do cartão (busca, filtro,
    // enquadrar, grupo, outro marcador), fica onde está: o render() o devolve ao mesmo controle
    function fechar() {
      var k = st.sel, ae = document.activeElement;
      var mover = !ae || ae === document.body || (host.contains(ae) && !!ae.closest && (!!ae.closest('.vg-card') || (ae.classList.contains('vg-mk') && ae.dataset.key === k)));
      st.sel = null; st.mais = null; render();
      if (!mover || !k) return;
      var q = '[data-vg="sel"][data-key="' + cssEsc(k) + '"]';
      // no grupo do mesmo km, o data-key é o próximo item, não o que estava aberto: acha o grupo pelo grupoDe do desenho
      var m = host.querySelector('.vg-mk' + q) || (grupoDe[k] && host.querySelector('[data-fid="' + cssEsc(grupoDe[k]) + '"]')) || host.querySelector(q) || host.querySelector('.vg-diag');
      if (m) { try { m.focus({ preventScroll: true }); } catch (e) { /* navegador antigo */ } }
    }
    // celular: mostra o desenho entre a barra do topo (fixa) e a folha do cartão; se o marcador já está à vista, não rola
    function enquadrar(ja) {
      var dg = host.querySelector('.vg-diag');
      if (!dg) return;
      var tb = document.querySelector('.topbar'), card = host.querySelector('.vg-card'), mk = host.querySelector('.vg-mk.sel');
      // sem o cartão, o fim da faixa livre é o alto da barra de baixo do app (v127), quando ela está lá
      var nb = document.getElementById('pgNav'), fim = nb && !nb.hidden && getComputedStyle(nb).position === 'fixed' ? nb.getBoundingClientRect().top : window.innerHeight;
      var topo = (tb ? tb.getBoundingClientRect().bottom : 0) + 8, base = (card ? card.getBoundingClientRect().top : fim) - 8;
      var rd = dg.getBoundingClientRect(), dy;
      if (mk) {
        var rm = mk.getBoundingClientRect();
        if (rm.top >= topo && rm.bottom <= base) return;
        // cabe com os botões do topo do desenho: o desenho logo abaixo da barra; senão, o marcador no meio da faixa livre
        dy = rm.bottom - rd.top <= base - topo ? rd.top - topo : (rm.top + rm.bottom) / 2 - (topo + base) / 2;
      } else dy = rd.top - topo;
      if (Math.abs(dy) > 2) window.scrollBy({ top: dy, behavior: ja ? 'auto' : rolagem() });   // ja (v235): a tela acabou de trocar, sem animação
    }
    // computador: o desenho e o cartão ficam em cima, e a busca, a lista e os cartões dos contratos embaixo. A ação feita lá
    // embaixo rola até o topo do desenho ou do cartão só se ele passou para cima da tela (o html{scroll-padding-top}
    // desconta a barra do topo); à vista, não rola
    function rolagem() { try { return window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth'; } catch (e) { return 'smooth'; } }
    function verTopo(el) {
      var tb = document.querySelector('.topbar'), topo = tb ? tb.getBoundingClientRect().bottom : 0;
      if (el && el.scrollIntoView && el.getBoundingClientRect().top < topo) el.scrollIntoView({ block: 'start', behavior: rolagem() });
    }
    // o desenho mudou por uma ação lá de baixo ("Ver no desenho", "Ir ao km", "Mostrar todos"): ele vem à vista
    function verDesenho() { if (cel()) enquadrar(); else verTopo(host.querySelector('.vg-diag')); }
    // a caixa abriu passando do pé da tela (tela baixa, como o celular deitado): rola até ela aparecer; se não cabe, o topo
    // dela fica logo abaixo da barra do topo. À vista, não rola
    function verCaixa() {
      var p = host.querySelector('.vg-pnl');
      if (p && p.scrollIntoView && p.getBoundingClientRect().bottom > window.innerHeight) p.scrollIntoView({ block: 'nearest', behavior: rolagem() });
    }

    // dedo (pointer: coarse): um toque até 12 px de um marcador conta nele, sem mudar o desenho em escala.
    // O toque no corpo de um marcador nem chega aqui; entre vizinhos, ganha o mais perto
    function perto(e) {
      var tk = e.target.closest('.vg-lane .vg-trk'), m0 = null, d0 = 12;
      if (!tk || !(window.matchMedia && window.matchMedia('(pointer: coarse)').matches)) return null;
      Array.prototype.forEach.call(tk.querySelectorAll('.vg-mk'), function (mk) {
        var r = mk.getBoundingClientRect(), dd = Math.max(r.left - e.clientX, e.clientX - r.right, r.top - e.clientY, e.clientY - r.bottom);
        if (dd < d0) { d0 = dd; m0 = mk; }
      });
      return m0;
    }
    host.addEventListener('click', seguro(function (e) {
      var b = e.target.closest('[data-vg]') || perto(e);
      if (!b || Date.now() < semClique) return;
      // Enter ou Espaço (o clique do teclado não tem "detail") abrindo o cartão: o foco entra nele, no ×
      var a = b.dataset.vg, R = st.k1 - st.k0, m = (st.k0 + st.k1) / 2, x, tecl = e.detail === 0 && !st.sel;
      // dedo ou caneta (o tipo vem no clique, senão do pointerdown; sem nenhum dos dois, pela tela de toque): vale
      // para os render() deste clique
      var tipo = e.pointerType || ptrTipo || (window.matchMedia && window.matchMedia('(pointer: coarse)').matches ? 'touch' : '');
      toque = e.detail !== 0 && /touch|pen/.test(tipo);
      // no computador o cartão fica no fluxo, acima da lista: rola só o necessário para o × ficar à vista
      // (o html{scroll-padding-top} desconta a barra do topo); no celular a folha é fixa e o enquadrar() cuida do desenho
      var focoX = function () {
        var bx = tecl && host.querySelector('.vg-card .vg-x'), cd = bx && host.querySelector('.vg-card');
        if (bx) { try { bx.focus({ preventScroll: true }); if (!cel() && cd.scrollIntoView) cd.scrollIntoView({ block: 'nearest' }); } catch (er) { /* navegador antigo */ } }
      };
      // veio de baixo do desenho (busca, lista, cartões dos contratos, "fora do filtro"): o resultado aparece lá em cima
      var baixo = !b.closest('.vg-meio');
      if (a === 'ir') { ir(Number(b.dataset.a), Number(b.dataset.b)); if (baixo) verDesenho(); }   // "Ver no desenho" dos cartões
      else if (a === 'tudo') { st.k0 = null; render(); }
      else if (a === 'mais') ir(m - R / 4, m + R / 4);
      else if (a === 'menos') ir(m - R, m + R);
      else if (a === 'esq') ir(st.k0 - R * 0.4, st.k1 - R * 0.4);
      else if (a === 'dir') ir(st.k0 + R * 0.4, st.k1 + R * 0.4);
      else if (a === 'chip') { st.off[b.dataset.fk] = !st.off[b.dataset.fk]; render(); }
      else if (a === 'sc-aj') {
        var cx = b.closest('.vg-ct-siac'), nota = cx && cx.querySelector('.vg-sc-x'), era = b.getAttribute('aria-expanded') === 'true';
        if (!cx) return;
        Array.prototype.forEach.call(cx.querySelectorAll('.vg-sc'), function (y) { y.setAttribute('aria-expanded', 'false'); });
        if (nota) nota.parentNode.removeChild(nota);
        if (!era) {
          b.setAttribute('aria-expanded', 'true');
          nota = document.createElement('p'); nota.className = 'vg-sc-x'; nota.setAttribute('role', 'note'); nota.textContent = b.dataset.x || '';
          cx.appendChild(nota);
        }
      }
      else if (a === 'sc-aj') {
        var cx = b.closest('.vg-ct-siac'), nota = cx && cx.querySelector('.vg-sc-x'), era = b.getAttribute('aria-expanded') === 'true';
        if (!cx) return;
        Array.prototype.forEach.call(cx.querySelectorAll('.vg-sc'), function (y) { y.setAttribute('aria-expanded', 'false'); });
        if (nota) nota.parentNode.removeChild(nota);
        if (!era) {
          b.setAttribute('aria-expanded', 'true');
          nota = document.createElement('p'); nota.className = 'vg-sc-x'; nota.setAttribute('role', 'note'); nota.textContent = b.dataset.x || '';
          cx.appendChild(nota);
        }
      }
      else if (a === 'sc-aj') {
        var cx = b.closest('.vg-ct-siac'), nota = cx && cx.querySelector('.vg-sc-x'), era = b.getAttribute('aria-expanded') === 'true';
        if (!cx) return;
        Array.prototype.forEach.call(cx.querySelectorAll('.vg-sc'), function (y) { y.setAttribute('aria-expanded', 'false'); });
        if (nota) nota.parentNode.removeChild(nota);
        if (!era) {
          b.setAttribute('aria-expanded', 'true');
          nota = document.createElement('p'); nota.className = 'vg-sc-x'; nota.setAttribute('role', 'note'); nota.textContent = b.dataset.x || '';
          cx.appendChild(nota);
        }
      }
      // Medições | Não conformidades; do cartão de um contrato, o desenho sobe para a tela
      else if (a === 'modo') { st.modo = b.dataset.m === 'nc' ? 'nc' : 'med'; try { sessionStorage.setItem(MODO_KEY, st.modo); } catch (e) { /* vale só nesta visita */ } render(); if (baixo) verDesenho(); }
      // "Tudo": limpa a escolha e fecha a caixa; sem escolha (só com zoom), enquadra tudo. "Contratos" abre ou fecha a
      // caixa; "Mostrar todos" (na caixa e embaixo dos cartões) limpa a escolha. As marcações vêm pelo 'change'
      else if (a === 'ftudo') { st.ct = false; if (filtro.sel) mudaFiltro(null); else { st.k0 = null; render(); } }
      else if (a === 'painel') { st.ct = !st.ct; render(); if (st.ct) verCaixa(); }
      else if (a === 'pronto') fechaCaixa(true);
      else if (a === 'ftodos') { mudaFiltro(null); if (baixo) verDesenho(); }
      // faixa "OAEs 230": só as não atendidas ou todas; e o mapa do 424 com as não atendidas ligadas
      else if (a === 'm230') {
        m230(b.dataset.m); render();
        var d2 = itens(), c2 = d2.todos.filter(function (c) { return c.oaes230; })[0];
        avisa(todas230(d2, c2) ? 'OAEs 230: mostrando todas, com as do Proarte 424.' : st.m230 === 'todas' ? 'OAEs 230: o Proarte 424 está na tela, então as dele aparecem só na faixa do 424.'
          : 'OAEs 230: mostrando só as não atendidas pelo Proarte.');
      }
      else if (a === 'rasc') { if (o.onRascunho) o.onRascunho(); }
      else if (a === 'entrar') { if (o.onEntrar) o.onEntrar(); }
      else if (a === 'lista-nc') { if (o.onListaNc) o.onListaNc(); }
      // v210: a legenda abre e fecha sem redesenhar a tela
      else if (a === 'leg') { st.leg = !st.leg; b.setAttribute('aria-expanded', String(st.leg)); var lg = host.querySelector('#vgLegs'); if (lg) lg.hidden = !st.leg; }
      // Raias | Mapa: o trecho na tela continua o mesmo, e o cartão aberto continua aberto
      else if (a === 'forma') {
        var fm = b.dataset.f === 'mapa' ? 'mapa' : 'raias';
        if (fm !== forma()) {
          st.forma = fm;
          try { localStorage.setItem(FORMA_KEY, fm); } catch (e2) { /* vale só nesta visita */ }
          render();
          avisa(forma() === 'mapa' ? 'Mostrando o mapa de todos os contratos.' : 'Mostrando as raias em escala de km.');
          if (o.onForma) o.onForma(forma());
        }
      }
      else if (a === 'mapa230') { o.contratos().forEach(function (c) { if (c.id === b.dataset.cid) o.onMapa(c, null); }); }
      else if (a === 'fechar') fechar();
      // legenda do mapa: enquadra o contrato e traz o mapa à vista (no celular, a legenda fica abaixo dele)
      else if (a === 'leg-ct') { if (MG && MG.enquadra) { MG.enquadra(b.dataset.cid); if (MG.el && MG.el.scrollIntoView) MG.el.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); } }
      // v224: botão das OAEs na legenda do mapa: abre ou fecha a lista numerada dele, logo abaixo
      else if (a === 'leg-oae') {
        var dl = itens(), cl = null;
        dl.mostra.forEach(function (c) { if (c.id === b.dataset.cid) cl = c; });
        if (cl) { st.lst[cl.id] = !listaOn(dl, cl); cacheIt = null; render(); avisa('Lista de ' + nomeOae(dl, cl) + (st.lst[cl.id] ? ' aberta, abaixo do botão.' : ' fechada.')); }
      }
      // o grupo no mesmo km passa pelos itens um a um: o foco fica nele
      else if (a === 'sel') { x = achar(b.dataset.key); if (x) { if (st.sel === x.key && b.classList.contains('vg-mk')) fechar(); else { mostrar(x, '', baixo); if (!b.classList.contains('grupo')) focoX(); } } }
      else if (a === 'km' || a === 'kmtodos') {
        // km fora dos contratos escolhidos: antes mostra todos
        if (a === 'kmtodos') aplicaFiltro(null);
        var k = Number(b.dataset.km), d = Math.min(6, (F[1] - F[0]) / 2);
        st.q = ''; ir(k - d, k + d);
        if (a === 'kmtodos') avisa(anuncio());
        verDesenho();
      } else if (a === 'achar') {
        x = achar(b.dataset.key);
        // o achado aparece no desenho mesmo com a situação dele desligada nos filtros: religa aquele filtro.
        // Contrato fora do filtro: é marcado (a faixa total muda antes de enquadrar o ponto); se com ele ficam todos
        // marcados, o leitor de tela diz que mostra todos
        var pre = '';
        if (x && !x.on) {
          aplicaFiltro(marcar(x.c.id, true));
          pre = itens().ativo ? N.nome(x.c) + ' entrou no filtro. ' : 'Mostrando todos os contratos. ';
          x = achar(b.dataset.key);
        }
        if (x) { var pd = Math.max(2, (x.kf - x.km) * 3), r = lim(x.km - pd, x.kf + pd); st.q = ''; st.k0 = r[0]; st.k1 = r[1]; delete st.off[x.fk]; mostrar(x, pre, baixo); focoX(); }
      } else if (a === 'abrir' || a === 'mapa' || a === 'fotos') {
        x = st.sel ? achar(st.sel) : null;
        var ficou = !!x && a === 'mapa' && verNoMapa(x);   // v235: ficou na tela inicial, no mapa de todos os contratos
        if (x && !ficou && MG && MG.sairCheia) MG.sairCheia();
        if (x && !ficou) (a === 'abrir' ? o.onAbrir : a === 'mapa' ? o.onMapa : o.onFotos)(x.c, x.p);
      } else if (a === 'foto') { if (o.onFoto) o.onFoto();          // v238: Foto e Galeria da tela inicial do computador
      } else if (a === 'galeria') { if (o.onGaleria) o.onGaleria();
      } else if (a === 'medicao') {
        x = st.sel ? achar(st.sel) : null;
        if (x && MG && MG.sairCheia) MG.sairCheia();
        if (x && o.onMedicao) o.onMedicao(x.c, x.p, b.dataset.n);
      } else if (a === 'ct') {
        o.contratos().forEach(function (c) { if (c.id === b.dataset.cid) o.onAbrir(c, null); });
      }
      toque = false;
    }));
    // busca: atualiza só a lista de resultados, para não perder o foco do campo
    host.addEventListener('input', seguro(function (e) {
      if (e.target.id !== 'vgBusca') return;
      st.q = e.target.value;
      var r = host.querySelector('#vgRes');
      if (r) r.innerHTML = resultados();
    }));
    // marcação da caixa "Contratos": vale na hora (filtra e enquadra); a caixa continua aberta
    host.addEventListener('change', seguro(function (e) {
      var id = e.target.dataset && e.target.dataset.ck;
      if (id) mudaFiltro(marcar(id, !!e.target.checked));
    }));
    host.addEventListener('keydown', function (e) {
      if (e.target.id === 'vgBusca' && e.key === 'Enter') { var f = host.querySelector('#vgRes button'); if (f) { e.preventDefault(); f.click(); } }
    });
    // Esc fecha a caixa "Contratos" (o foco volta ao botão) ou, sem ela, o cartão; com o foco na visão ou solto na página
    // (depois de um redesenho)
    document.addEventListener('keydown', seguro(function (e) {
      if (e.key !== 'Escape' || !(st.ct || st.sel) || !host.offsetParent) return;
      var a = document.activeElement;
      if (a && a !== document.body && !host.contains(a)) return;
      if (st.ct) fechaCaixa(true); else fechar();
    }));
    // caixa aberta: um toque ou clique fora dela só a fecha (não abre um ponto nem mexe no desenho; fora da visão, como
    // nas abas do topo, o clique segue). O fim de um arrasto não conta. A captura vem antes do clique do host
    document.addEventListener('pointerdown', function () { ptrEm = Date.now(); }, true);
    document.addEventListener('click', seguro(function (e) {
      if (!st.ct || !host.offsetParent || Date.now() < semClique) return;
      var t = e.target, dentro = host.contains(t);
      if (dentro && t.closest && t.closest('.vg-ctw')) return;
      if (dentro) { e.preventDefault(); e.stopPropagation(); }
      st.ct = false;
      render();
    }), true);
    // o teclado (Tab) saiu da caixa e do botão: ela fecha. Só conta o foco que veio de dentro deles (relatedTarget): a
    // janela que volta a ter foco o devolve a um controle de fora (ex.: o × do cartão) sem a pessoa sair da caixa. O foco
    // que segue um toque ou clique (tratado acima) e o que o render() devolve também não contam
    document.addEventListener('focusin', seguro(function (e) {
      if (!st.ct || refoco || Date.now() - ptrEm < 1000 || !host.offsetParent) return;
      var t = e.target, de = e.relatedTarget, naCaixa = function (x) { return !!x && host.contains(x) && !!x.closest && !!x.closest('.vg-ctw'); };
      if (naCaixa(t) || !naCaixa(de)) return;
      st.ct = false;
      render();
    }));
    // abrir ou fechar "Serviços" vale para os redesenhos seguintes do mesmo ponto ('toggle' não sobe: captura)
    host.addEventListener('toggle', function (e) {
      if (e.target.classList && e.target.classList.contains('vg-mais')) { st.mais = e.target.open; folga(); }
    }, true);
    // arrastar para os lados; dois dedos aproximam ou afastam (pinça)
    function kmEm(clientX) { var tk = trk(), r = tk ? tk.getBoundingClientRect() : null; return r ? st.k0 + (clientX - r.left) / r.width * (st.k1 - st.k0) : (st.k0 + st.k1) / 2; }
    function fracEm(clientX) { var tk = trk(), r = tk ? tk.getBoundingClientRect() : null; return r ? (clientX - r.left) / r.width : 0.5; }
    host.addEventListener('pointerdown', function (e) {
      ptrTipo = e.pointerType || '';   // para o clique que vem depois (nem todo navegador põe o tipo no clique)
      if (!e.target.closest('.vg-plot') || (e.pointerType === 'mouse' && e.button !== 0)) return;
      // primeiro dedo de um gesto novo: esquece dedos que ficaram sem pointerup (senão um dedo vira "pinça")
      if (e.isPrimary) { ptrs = {}; gesto = null; }
      ptrs[e.pointerId] = e.clientX;
      var ids = Object.keys(ptrs);
      if (ids.length === 1) gesto = { tipo: 'arrasto', x0: e.clientX, k0: st.k0, k1: st.k1, mexeu: false };
      else if (ids.length === 2) {
        var xs = ids.map(function (i) { return ptrs[i]; }), cx = (xs[0] + xs[1]) / 2;
        gesto = { tipo: 'pinca', d0: Math.max(20, Math.abs(xs[0] - xs[1])), R0: st.k1 - st.k0, kc: kmEm(cx), fc: fracEm(cx), mexeu: true };
        ids.forEach(prender);
      }
    });
    // o redesenho troca o elemento tocado; preso ao host (que nunca é trocado), o gesto continua recebendo os eventos.
    // Só quando o gesto começa de fato: preso já no toque, o clique iria para o host e não abriria o ponto
    function prender(id) { try { host.setPointerCapture(Number(id)); } catch (e) { /* ponteiro já solto */ } }
    window.addEventListener('pointermove', function (e) {
      if (!gesto || !(e.pointerId in ptrs)) return;
      ptrs[e.pointerId] = e.clientX;
      if (gesto.tipo === 'arrasto') {
        var dx = e.clientX - gesto.x0;
        if (!gesto.mexeu && Math.abs(dx) < 6) return;
        if (!gesto.mexeu) prender(e.pointerId);
        gesto.mexeu = true;
        var dk = -dx / Math.max(W, 1) * (gesto.k1 - gesto.k0), r = lim(gesto.k0 + dk, gesto.k1 + dk);
        st.k0 = r[0]; st.k1 = r[1]; agenda();
      } else {
        var ids = Object.keys(ptrs);
        if (ids.length < 2) return;
        var d = Math.max(20, Math.abs(ptrs[ids[0]] - ptrs[ids[1]])), R = Math.min(F[1] - F[0], Math.max(MIN_KM, gesto.R0 * gesto.d0 / d));
        var a = gesto.kc - gesto.fc * R, rr = lim(a, a + R);
        st.k0 = rr[0]; st.k1 = rr[1]; agenda();
      }
    });
    function solta(e) {
      if (!(e.pointerId in ptrs)) return;
      delete ptrs[e.pointerId];
      if (gesto && gesto.mexeu) semClique = Date.now() + 250;   // o fim do arrasto não vale como toque num ponto
      if (!Object.keys(ptrs).length) gesto = null;
      else if (gesto && gesto.tipo === 'pinca') { var id = Object.keys(ptrs)[0]; gesto = { tipo: 'arrasto', x0: ptrs[id], k0: st.k0, k1: st.k1, mexeu: true }; }
    }
    window.addEventListener('pointerup', solta);
    window.addEventListener('pointercancel', solta);
    // Ctrl + roda (e a pinça do touchpad) aproxima no ponto do mouse; rolar para os lados anda
    host.addEventListener('wheel', function (e) {
      if (!e.target.closest('.vg-plot')) return;
      var R = st.k1 - st.k0;
      if (e.ctrlKey || e.metaKey) {
        e.preventDefault();
        var kc = kmEm(e.clientX), fc = fracEm(e.clientX), nR = Math.min(F[1] - F[0], Math.max(MIN_KM, R * Math.exp(e.deltaY * 0.0025))), a = kc - fc * nR, r = lim(a, a + nR);
        st.k0 = r[0]; st.k1 = r[1]; agenda();
      } else if (Math.abs(e.deltaX) > Math.abs(e.deltaY)) {
        e.preventDefault();
        var dk = e.deltaX / Math.max(W, 1) * R, r2 = lim(st.k0 + dk, st.k1 + dk);
        st.k0 = r2[0]; st.k1 = r2[1]; agenda();
      }
    }, { passive: false });
    // só a largura muda o desenho: teclado e barra do navegador (só altura) não redesenham, para não fechar a busca
    var rt = 0;
    window.addEventListener('resize', function () {
      clearTimeout(rt);
      rt = setTimeout(seguro(function () { var w = host.clientWidth; if (host.offsetParent && w && w !== ultW) render(); else folga(); }), 120);
    });
    // saiu da visão (o app esconde o host: contrato, mapa, abas do topo): o aviso do cartão não fica para trás na página
    // e a caixa "Contratos" volta fechada
    if (window.MutationObserver) new window.MutationObserver(function () { if (host.hidden) { avisa(''); st.ct = false; } }).observe(host, { attributes: true, attributeFilter: ['hidden'] });

    // sel(): o item do cartão aberto ({ c, p }) ou null; a Foto da barra põe o contrato dele em primeiro (app.js escolheCt)
    // modoNc(): a tela inicial está em Não conformidades (também para quem só tem esse modo, como o fiscal): a lista do contrato abre só com as NC
    return { render: render,
      // v276: a cor do contrato (a mesma da raia e do mapa), para o quadradinho do botão do contrato no cabeçalho do celular
      cor: function (c) { if (c && !CORES[c.id]) { try { CORES = coresCt(N.ordem(o.contratos())); } catch (e) { /* sem cor */ } } return corCt(c); },
      forma: forma, sel: function () { var x = st.sel ? achar(st.sel) : null; return x ? { c: x.c, p: x.p } : null; }, modoNc: function () { return modo() === 'nc'; }, buscar: buscar };
  }

  VisaoGeral.locais = LOCAIS;   // v302: as localidades do SNV também na régua da coluna do computador
  VisaoGeral.kmBusca = kmBusca;   // a busca da lista do contrato (app.js) usa as mesmas formas de km
  window.VisaoGeral = VisaoGeral;
})();
