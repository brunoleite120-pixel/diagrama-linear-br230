/* v464 (24/12/2026, pranchas E1 a E7 do canvas "Lugar dos 24 produtos"): as demandas do mês.
   Um produto por demanda nasce da obra ou do serviço de um contrato que se encaixa nele, ou de um caso da rodovia (ponte, bueiro, erosão, trecho).
   A lista fica na medição da supervisora: med_sup.dados.dem = [{ id, o: 'ct' | 'rod', cod: '15E', ct, cn (número do contrato na hora da escolha), pts: ['P1'],
     loc: { t: 'oae' | 'oac' | 'ero' | 'tre', k, nome, km0, km1 }, f: 'obra' | 'proj' | 'topo' | 'sond' | 'lev' | 'cons', l (item do Boletim escolhido à mão),
     q (sem q = falta a quantidade; 0 = sai sem ser medido), puxa: ['dados'], fez: 'nos' | 'emp', pediu, tx }].
   { id, cod, ct, nao: 1 } = o contrato marcado na ficha que ficou de fora neste mês. O P14C, o P14D e o P14E continuam em dados.p14x.
   Aqui ficam as regras (sem tela, testadas em ferramentas/testar-demandas.cjs) e a tela; a conta do Boletim continua em supervisora.js. */
window.SupDem = (function () {
  'use strict';
  var NOMES = { '12': 'Consultor especial', '13': 'Levantamentos e ensaios', '14A': 'Vistoria de emergência', '14B': 'Obras de passarelas', '14C': 'Contenções', '14D': 'Geotecnia', '14E': 'Pontos críticos e emergência',
    '15A': 'Termo de vistoria e anteprojeto', '15B': 'Projeto de passarelas', '15C': 'Projeto de contenções', '15D': 'Projeto de obras geotécnicas', '15E': 'Projeto de pontos críticos', '15F': 'Projeto de restauração', '15G': 'Projeto de reabilitação de OAE',
    '15H': 'Projeto de fundação de passarelas', '15I': 'Atualização da sinalização (BR Legal)', '15J': 'Projeto de sinalização (BR Legal)', '16': 'Análise de projetos do RDC', '17A': 'Estudos hidrológicos', '17B': 'Levantamentos topográficos', '17C': 'Topografia em ponto localizado',
    '17D': 'Estudos geológicos e geotécnicos', '17E': 'Geotecnia em ponto localizado', '18A': 'Amostras de jazidas e ensaios', '18B': 'Sondagem mista em solo', '18C': 'Sondagem em solo com pedregulho', '18D': 'Sondagem em rocha pouco abrasiva',
    '18E': 'Rotativa, rocha medianamente abrasiva', '18F': 'Rotativa, rocha muito abrasiva', '18G': 'Sondagem em solo, com água (A.N.)', '18H': 'Pedregulho, com A.N.', '18I': 'Rocha pouco abrasiva, com A.N.', '18J': 'Medianamente abrasiva, com A.N.', '18K': 'Muito abrasiva, com A.N.' };
  var CODS = Object.keys(NOMES), D14 = { '14C': 1, '14D': 1, '14E': 1 }, FICHA = ['14C', '14D', '14E', '15C', '15E', '17C', '17E'];   // FICHA: os que aparecem primeiro na ficha do contrato
  CODS.sort();
  // como se mede cada um (o que a pessoa precisa saber para pôr a quantidade)
  var MEDE = { '12': 'pela proposta aprovada', '13': 'pela nota fiscal da empresa, com três cotações', '14A': 'uma unidade por obra vistoriada', '14B': 'pela parte da obra executada no mês', '14C': 'pela parte da obra executada no mês', '14D': 'pela parte da obra executada no mês', '14E': 'pela parte da obra executada no mês',
    '15A': 'uma unidade por obra', '15F': 'por km: 60% no básico e 40% no executivo', '15G': 'por m² de tabuleiro: 60% no básico e 40% no executivo', '16': 'uma unidade por obra: análise do básico 0,6 e do executivo 0,4', '17A': 'por unidade', '17B': 'por m²', '17C': 'por unidade', '17D': 'por km', '17E': 'por unidade' };
  ['15B', '15C', '15D', '15E', '15H'].forEach(function (c) { MEDE[c] = 'por unidade: básico 0,6 e executivo 0,4'; });
  MEDE['15I'] = 'por km de projeto atualizado'; MEDE['15J'] = 'por km de projeto: 60% no básico e 40% no executivo';   // v466: o Termo de Referência mede os dois por km
  CODS.forEach(function (c) { if (/^18/.test(c)) MEDE[c] = 'por metro furado'; });
  // v466 (decisão de 25/12/2026, estudo em revisoes/2026-12-25-como-se-cobra): o que nunca foi medido o site não sugere; a pessoa escolhe, com a quantidade vazia
  var CUIDA = { '15F': 'O DNIT mandou suprimir este produto em 2022, para não pagar em dobro projeto de restauração. Só use com autorização escrita da fiscalização.', '15A': 'Só depois de um P14A de emergência aceito no mesmo local, com a ordem de serviço.',
    '15G': 'Só com projeto de reabilitação pedido e aceito. O levantamento da ponte é do P09.', '18E': 'Só com boletim de sondagem que classifique a rocha.', '18F': 'Só com boletim de sondagem que classifique a rocha.' };
  ['18G', '18H', '18I', '18J', '18K'].forEach(function (c) { CUIDA[c] = 'É sondagem feita dentro do rio, com flutuante.'; });
  var FEITO = [['obra', 'Obra acompanhada'], ['proj', 'Projeto'], ['topo', 'Topografia ou estudo'], ['sond', 'Sondagem'], ['lev', 'Levantamento ou ensaio'], ['cons', 'Consultoria']];
  var LOCAL = [['oae', 'Ponte (OAE)', 'ponte'], ['oac', 'Bueiro (OAC)', 'bueiro'], ['ero', 'Erosão', 'erosão'], ['tre', 'Trecho', 'trecho']];
  var PUXA_CT = [['dados', 'Dados do contrato', 'empresa, prazos e valor', 1], ['pts', 'Pontos e km', '', 1], ['fotos', 'Fotos da Galeria', '', 1], ['mapa', 'Mapa de situação', '', 1], ['serv', 'Serviços medidos no mês', '', 0], ['diario', 'Diário de obra', '', 0], ['chuva', 'Chuva', '', 0], ['ensaio', 'Controle tecnológico', '', 0]];
  var PUXA_ROD = [['dados', 'Dados do local', '', 1], ['fotos', 'Fotos da Galeria', 'do local, no mês', 1], ['mapa', 'Mapa de situação', '', 1], ['tx', 'Descrição do que foi feito', 'você escreve', 1], ['rel', 'Relatório da empresa', 'PDF', 1], ['nf', 'Nota fiscal e cotações', 'PDF', 1]];
  var PUXAS = {}; PUXA_CT.concat(PUXA_ROD).forEach(function (x) { PUXAS[x[0]] = 1; });
  var CTID = /^ct-[A-Za-z0-9_-]{2,40}$/, MAXQ = 1e8;

  function p15(x) { return Number(Number(x).toPrecision(15)); }
  function tem(l, v) { return l.some(function (x) { return x[0] === v; }); }
  function txt(v, n) { return typeof v === 'string' ? v.slice(0, n) : ''; }
  function numero(v, min, max) { return typeof v === 'number' && isFinite(v) && v >= min && v < max; }

  // só passa o que tem o formato da demanda (vem do banco ou de uma cópia guardada no aparelho); as chaves saem sempre na mesma ordem
  function limpa(x) {
    if (!Array.isArray(x)) return null;
    var o = [], ids = {}, fora = {};
    x.slice(0, 200).forEach(function (d) {
      if (!d || typeof d !== 'object' || o.length >= 80 || typeof d.cod !== 'string' || !NOMES.hasOwnProperty(d.cod) || typeof d.id !== 'string' || !/^[a-z0-9]{4,24}$/.test(d.id) || ids[d.id]) return;
      var ct = typeof d.ct === 'string' && d.ct !== 'ct-393' && CTID.test(d.ct) ? d.ct : '';
      if (d.nao === 1) { if (!ct || fora[ct + '|' + d.cod]) return; fora[ct + '|' + d.cod] = 1; ids[d.id] = 1; o.push({ id: d.id, cod: d.cod, ct: ct, nao: 1 }); return; }
      if (D14[d.cod] || (d.o !== 'ct' && d.o !== 'rod') || (d.o === 'ct' && !ct)) return;
      var z = { id: d.id, o: d.o, cod: d.cod }, L = d.loc;
      if (d.o === 'ct') {
        z.ct = ct; if (txt(d.cn, 40)) z.cn = txt(d.cn, 40);
        var ps = (Array.isArray(d.pts) ? d.pts : []).filter(function (p, i, l) { return typeof p === 'string' && /^[A-Za-z0-9_.\-]{1,60}$/.test(p) && l.indexOf(p) === i; }).slice(0, 60); if (ps.length) z.pts = ps;
      } else {
        if (!L || typeof L !== 'object' || !tem(LOCAL, L.t)) return;
        var g = { t: L.t }; if (typeof L.k === 'string' && /^ct-[A-Za-z0-9_\-]{1,40}:[A-Za-z0-9_.\-]{1,60}$/.test(L.k)) g.k = L.k;
        if (txt(L.nome, 120).trim()) g.nome = txt(L.nome, 120).trim();
        if (numero(L.km0, 0, 5000)) g.km0 = L.km0; if (numero(L.km1, 0, 5000)) g.km1 = L.km1;
        if (!g.nome && g.km0 == null) return;
        z.loc = g;
      }
      if (tem(FEITO, d.f)) z.f = d.f;
      if (numero(d.l, 1, 100000) && Math.floor(d.l) === d.l) z.l = d.l;
      if (numero(d.q, 0, MAXQ)) z.q = p15(d.q);
      var pu = (Array.isArray(d.puxa) ? d.puxa : []).filter(function (p, i, l) { return PUXAS[p] === 1 && l.indexOf(p) === i; }); if (pu.length) z.puxa = pu.sort();
      if (d.fez === 'nos' || d.fez === 'emp') z.fez = d.fez;
      if (txt(d.pediu, 120).trim()) z.pediu = txt(d.pediu, 120).trim();
      if (txt(d.tx, 2000).trim()) z.tx = txt(d.tx, 2000).trim();
      ids[d.id] = 1; o.push(z);
    });
    return o.length ? o : null;
  }
  // a comparação entre duas versões: não depende da ordem das chaves (o banco devolve em outra) nem da ordem das linhas
  function sig(x) { x = limpa(x); return x ? JSON.stringify(x.sort(function (a, b) { return a.id < b.id ? -1 : 1; })) : ''; }
  function casos(x) { return (limpa(x) || []).filter(function (d) { return !d.nao; }); }
  function vale(x) { return casos(x).filter(function (d) { return typeof d.q === 'number'; }); }
  function fora(x, ct, cod) { return (limpa(x) || []).some(function (d) { return d.nao && d.ct === ct && d.cod === cod; }); }
  function semNumero(x) { return casos(x).filter(function (d) { return d.q == null; }); }
  // os produtos em que a quantidade vem das demandas: uma demanda com número manda no produto inteiro (todas as etapas do Boletim)
  function manda(x) { var o = {}; vale(x).forEach(function (d) { o[d.cod] = 1; }); return o; }
  function saldo(b) { return p15((b.qc || 0) - (b.m || 0)); }
  // o item do Boletim que recebe a demanda: o escolhido; no P14A, o mesmo das pontes; senão o primeiro com saldo. H = { cod: descrição -> código, l14: item do P14A }
  function item(its, d, H) {
    var ls = (its || []).filter(function (b) { return H.cod(b.d) === d.cod; });
    if (d.cod === '14A' && H.l14 != null) return H.l14;
    if (d.l != null && ls.some(function (b) { return b.l === d.l; })) return d.l;
    var c = ls.filter(function (b) { return b.qc > 0 && saldo(b) > 1e-9; })[0] || ls.filter(function (b) { return b.qc > 0; })[0] || ls[0];
    return c ? c.l : null;
  }
  // { por: { linha: soma }, cod: { '15E': 1 }, sem: ['17C'] (não existe no Boletim) }; null = nenhuma demanda com número
  function mapa(its, x, H) {
    var v = vale(x); if (!v.length) return null;
    var o = { por: {}, cod: {}, sem: [] };
    v.forEach(function (d) { o.cod[d.cod] = 1; var l = item(its, d, H); if (l == null) { if (o.sem.indexOf(d.cod) < 0) o.sem.push(d.cod); } else o.por[l] = p15((o.por[l] || 0) + d.q); });
    return o;
  }

  // ---- o produto sugerido. F = { o, f, lt (o que é o local), fez, pts: n }, c = o tipo do contrato (tipoDe). Só sugere: quem decide é a pessoa
  function tipoDe(c, p14) {   // p14: o Produto 14 que o contrato já teve (a lista da 46ª)
    if (!c) return '';
    var t = String(c.objeto || '').toLowerCase();
    if (/passarela/.test(t)) return 'pas';
    if (/rdc|contrata[çc][ãa]o integrada/.test(t) && !c.tipo) return 'rdc';
    if (c.superficie === 'sinalizacao' || c.rotuloTipo === 'sinal') return 'sinal';
    if (c.tipo === 'conserva') return 'conserva';
    if (c.tipo === 'oae') return 'oae';
    if (p14) return p14;
    if (/conten[çc]|muro|cortina|gabi[ãa]o/.test(t)) return '14C';
    if (/geot[ée]cn|talude|estabiliza/.test(t)) return '14D';
    return '14E';
  }
  var NAO15F = 'Projeto de restauração de trecho é o P15F, que o DNIT mandou suprimir em 2022: o site não sugere. Se foi de um ponto só, é o P15E.', NAO15G = 'Projeto de reabilitação de ponte é o P15G: o site não sugere. Se o projeto foi pedido e aceito, escolha o P15G.';
  function sugere(F, tc) {
    var r = function (cod, por) { return { cod: cod, por: por }; }, nao = function (por) { return { cod: '', por: por }; };   // nao: o site não sugere e diz por quê
    if (!F || !F.f) return null;
    if (F.f === 'cons') return tc === 'rdc' && F.o === 'ct' ? nao('Análise de projeto de contrato integrado (RDC) é o P16: o site não sugere. Se foi parecer de um especialista, é o P12.') : r('12', 'Parecer ou apoio de um especialista.');
    if (F.f === 'sond') return r('18B', 'Sondagem: o P18B é o furo em solo. Se o furo passou por pedregulho ou rocha, troque pelo P18C ou pelo P18D, conforme o boletim.');
    if (F.o === 'ct') {
      if (!tc) return null;
      if (F.f === 'obra') return tc === 'pas' ? nao('Obra de passarela é o P14B: o site não sugere.') : D14[tc] ? r(tc, tc === '14C' ? 'A obra do contrato é contenção.' : tc === '14D' ? 'A obra do contrato é geotécnica.' : 'O contrato é de pontos críticos.')
        : r('14E', tc === 'conserva' || tc === 'sinal' ? 'O contrato já entra todo mês nos produtos dele. Uma obra num ponto localizado ou de emergência entra aqui.' : 'Obra num ponto localizado ou de emergência.');
      if (F.f === 'proj') return tc === 'pas' ? nao('Projeto de passarela é o P15B, e o da fundação, o P15H: o site não sugere.') : tc === '14C' ? r('15C', 'O contrato é de contenção e o trabalho foi projeto.') : tc === '14D' ? r('15D', 'O contrato é geotécnico e o trabalho foi projeto.')
        : tc === 'conserva' ? F.pts ? r('15E', 'Projeto num ponto localizado.') : nao(NAO15F) : tc === 'oae' ? nao(NAO15G) : r('15E', tc === '14E' ? 'O contrato é de pontos críticos e o trabalho foi projeto.' : 'Projeto num ponto localizado.');
      if (F.f === 'topo') return tc === 'conserva' && !F.pts ? r('17B', 'Topografia do trecho. Num ponto só, é o P17C; geotecnia é o P17D ou o P17E; hidrologia, o P17A.') : r('17C', 'Topografia num ponto localizado. Geotecnia num ponto é o P17E; hidrologia, o P17A.');
      return r('13', 'Levantamento ou ensaio: mede pela nota fiscal, com três cotações.');
    }
    var nm = { oae: 'ponte', oac: 'bueiro', ero: 'erosão', tre: 'trecho' }[F.lt] || 'local';
    if (F.f === 'lev') return F.fez === 'nos' ? r('14A', 'Vistoria feita pela nossa equipe, numa emergência. Se foi empresa contratada por nós, é o P13.') : F.fez === 'emp' ? r('13', 'Levantamento em ' + nm + ' feito por empresa contratada: mede pela nota fiscal, com três cotações. Se foi a nossa equipe, numa emergência, o site sugere o P14A.') : null;
    if (F.f === 'obra') return r('14A', 'Sem contrato, o que se mede é a vistoria da obra ou da emergência. Se a obra é de um contrato, volte ao passo 1.');
    if (F.f === 'proj') return F.lt === 'oae' ? nao(NAO15G) : F.lt === 'tre' ? nao(NAO15F) : r('15E', 'Projeto num ponto localizado. Se é a continuação de um P14A aceito, troque pelo P15A.');
    return F.lt === 'tre' ? r('17B', 'Topografia do trecho. Geotecnia é o P17D; hidrologia, o P17A.') : r('17C', 'Topografia num ponto localizado. Geotecnia num ponto é o P17E; hidrologia, o P17A.');
  }
  // o que a ficha de um contrato novo poderia marcar: { mes: ['05A'], dem: ['14E'], por } (nunca grava sozinho)
  function sugereFicha(c, p14) {
    var t = tipoDe(c, p14); if (!t || t === 'rdc') return null;
    if (t === 'conserva') return c.superficie === 'pavimentada' ? { mes: ['01', '02', '05A', '08A'], dem: [], por: 'Conservação em pista pavimentada' } : { mes: ['01', '02', '05B', '08B'], dem: [], por: 'Conservação sem superfície no cadastro (o site lê como revestimento primário): confira' };
    if (t === 'sinal') return { mes: ['01'], dem: [], por: 'Sinalização' };
    if (t === 'oae') return { mes: ['07'], dem: [], por: 'OAEs' };
    if (t === 'pas') return null;   // v466: o P14B nunca foi medido
    return { mes: [], dem: [t], por: t === '14C' ? 'Obra de contenção' : t === '14D' ? 'Obra geotécnica' : 'Obra de pontos críticos' };
  }
  function listaFicha(v) { var o = []; String(v || '').split(',').forEach(function (c) { if (NOMES.hasOwnProperty(c) && o.indexOf(c) < 0 && !(D14[c] && o.some(function (y) { return D14[y]; }))) o.push(c); }); return o; }   // um contrato entra num P14C, D ou E só

  return { NOMES: NOMES, CODS: CODS, D14: D14, FICHA: FICHA, MEDE: MEDE, CUIDA: CUIDA, FEITO: FEITO, LOCAL: LOCAL, PUXA_CT: PUXA_CT, PUXA_ROD: PUXA_ROD, CTID: CTID, limpa: limpa, sig: sig, casos: casos, vale: vale, fora: fora, semNumero: semNumero, manda: manda, saldo: saldo, item: item, mapa: mapa,
    tipoDe: tipoDe, sugere: sugere, sugereFicha: sugereFicha, listaFicha: listaFicha };
})();

// a tela: a seção "Demandas do mês" da Nossa medição e o "Juntar demanda". X = as funções da supervisora.js
window.SupDem.tela = function (X) {
  'use strict';
  var D = window.SupDem, esc = X.esc, qtd = X.qtd, F = null, K14 = ['14C', '14D', '14E'];   // F: o "Juntar demanda" aberto; fica aqui porque a página se redesenha a cada leitura
  function trav() { return X.gravando() ? ' data-trav-grav disabled' : ''; }
  function pl(n, um, dois) { return n + ' ' + (n === 1 ? um : dois); }
  function empresa(c) { return c ? String(c.executora || '').split(' (')[0] : ''; }
  function rotCt(cid, cn) { var c = X.ctX(cid); return c ? 'CT ' + X.numCt(c) : 'CT ' + (cn || cid.replace('ct-', '')); }
  function un(u) { u = String(u || '').trim(); return /^un(id)?\.?$/i.test(u) ? 'un.' : u; }
  function pontos(cid) { var c = X.ctX(cid); return c ? (c.pontos || []).filter(function (p) { return p && p.id; }).slice().sort(function (a, b) { return (a.kmIni == null ? 1e6 : a.kmIni) - (b.kmIni == null ? 1e6 : b.kmIni); }) : []; }
  function ptRot(p) { var a = p.kmIni, b = p.kmFim; return (p.nome || p.id) + (typeof a === 'number' ? ' · km ' + X.kmTxt(a) + (typeof b === 'number' && Math.abs(b - a) > 0.004 ? ' a ' + X.kmTxt(b) : '') : ''); }
  function onde(d) {   // o subtítulo da linha
    if (d.o === 'rod') { var L = d.loc; return [L.nome || '', L.km0 != null ? 'km ' + X.kmTxt(L.km0) + (L.km1 != null && Math.abs(L.km1 - L.km0) > 0.004 ? ' a ' + X.kmTxt(L.km1) : '') : '', d.fez === 'emp' ? 'empresa contratada' : d.fez === 'nos' ? 'nossa equipe' : '', d.pediu ? 'pedido: ' + d.pediu : ''].filter(Boolean).join(' · '); }
    if (d.pts) { var ps = pontos(d.ct).filter(function (p) { return d.pts.indexOf(p.id) >= 0; }); return d.pts.length === 1 && ps[0] ? ptRot(ps[0]) : pl(d.pts.length, 'ponto escolhido', 'pontos escolhidos'); }
    var c = X.ctX(d.ct); return [empresa(c), X.p14Km(c)].filter(Boolean).join(' · ');
  }
  function origem(d) { return d.o === 'rod' ? 'Rodovia · ' + D.LOCAL.filter(function (x) { return x[0] === d.loc.t; })[0][2] : rotCt(d.ct, d.cn); }
  function memoria(d) {   // a linha da memória de cálculo da planilha
    if (d.o === 'rod') return [d.loc.nome || (D.LOCAL.filter(function (x) { return x[0] === d.loc.t; })[0] || ['', '', ''])[2], d.loc.km0 != null ? 'km ' + X.kmTxt(d.loc.km0) + (d.loc.km1 != null && d.loc.km1 !== d.loc.km0 ? ' a ' + X.kmTxt(d.loc.km1) : '') : ''].filter(Boolean).join(' - ');
    var ps = d.pts ? pontos(d.ct).filter(function (p) { return d.pts.indexOf(p.id) >= 0; }) : [], km = X.p14Km(X.ctX(d.ct));
    return rotCt(d.ct, d.cn) + (ps.length ? ' - ' + ps.map(ptRot).join('; ') : km ? ' - ' + km : '');
  }
  function iso(e) { return String(e.ref || '').slice(0, 7) + '-01'; }

  // as linhas do mês: os P14 escolhidos, as demandas, as que a ficha traz e o que está no Boletim sem ninguém ter dito de onde veio
  function linhas(u, e, c) {
    var v = X.p14Limpa(e.dados.p14x), its = (u.dados && u.dados.itens) || [], H = X.H(its, e.dados), rs = [];
    K14.forEach(function (k) { ((v && v[k]) || []).forEach(function (y, i) { rs.push({ t: '14', cod: k, ct: y[0], q: y[1], l: X.p14Item(u, e, k), pri: !i, nome: rotCt(y[0]), sub: onde({ o: 'ct', ct: y[0] }) }); }); });
    D.casos(e.dados.dem).forEach(function (d) { rs.push({ t: 'dem', cod: d.cod, ct: d.ct || '', d: d, q: d.q, l: D.item(its, d, H), nome: origem(d), sub: onde(d) }); });
    X.der(e.n, e.ref, e.dados).forEach(function (z) { rs.push({ t: 'der', cod: z.cod, ct: z.ct, l: D.D14[z.cod] ? X.p14Item(u, e, z.cod) : D.item(its, z, H), nome: rotCt(z.ct), sub: onde({ o: 'ct', ct: z.ct }) }); });
    c.itens.forEach(function (it) { var k = X.pCod(it.d); if (it.mao && D.NOMES[k] && !D.D14[k]) rs.push({ t: 'sem', cod: k, ct: '', q: it.k, l: it.l, lv: it.lv, nome: 'Sem demanda', sub: (e.dados.cop || {})[it.l] ? 'quantidade copiada da ' + X.ordinal(u.n) : 'quantidade digitada no Boletim' }); });
    // o valor de cada linha; a última do mesmo item leva a diferença dos centavos, para a soma dar o valor do Boletim
    var por = {}; rs.forEach(function (r) { if (r.t !== 'sem' && r.q != null && r.l != null) (por[r.l] = por[r.l] || []).push(r); });
    Object.keys(por).forEach(function (l) {
      var it = c.itens.filter(function (x) { return String(x.l) === l; })[0], g = por[l]; if (!it) return;
      g.forEach(function (r) { r.lv = X.r2(X.valorItem(it, r.q)); });
      var so = g.reduce(function (a, r) { return a + r.q; }, 0), ult = g.filter(function (r) { return r.q > 0; }).pop();
      if (ult && Math.abs(so - it.k) < 1e-9) ult.lv = X.r2(it.lv - g.reduce(function (a, r) { return a + (r === ult ? 0 : r.lv); }, 0));
    });
    return rs.map(function (r, i) { r.i = i; return r; }).sort(function (a, b) { return a.cod < b.cod ? -1 : a.cod > b.cod ? 1 : a.i - b.i; });
  }
  function nunca(u, cod) { var ls = ((u.dados && u.dados.itens) || []).filter(function (b) { return X.pCod(b.d) === cod; }); return ls.length > 0 && !ls.some(function (b) { return b.m > 1e-9; }); }   // em nenhuma etapa do Boletim, até a anterior
  function cuida(u, cod) { return [nunca(u, cod) ? 'Nunca foi medido neste contrato.' : '', D.CUIDA[cod] || ''].filter(Boolean).join(' '); }
  function cor(r) { return r.ct ? X.ctCor(r.ct) : r.t === 'sem' ? '#9AA3AF' : '#223264'; }
  // v466: as duas contas do P14C, P14D e P14E. A prática mediu 1 por mês; o Termo de Referência manda valor medido no mês ÷ valor total da obra (com várias
  // obras no produto, soma dos medidos ÷ soma dos totais x número de obras). Nada é preenchido
  function contas(u, e, c, r, b) {
    var din = function (q) { return X.dinheiro(X.r2(X.valorItem(b, q))); }, mes = X.refNome(e.ref), k = X.p14Conta(r.ct, e.ref), f4 = function (v) { return String(Math.round(v * 1e4) / 1e4).replace('.', ','); };
    var h = '<small class="dm-ct"><b>Pela prática:</b> 1 por mês, ' + din(1) + '.</small><small class="dm-ct"><b>Pela norma:</b> ' + (k.st === 'ok' ? f4(k.f) + ', ' + din(Math.round(k.f * 1e4) / 1e4) + '. A obra mediu ' + X.dinheiro(k.v) + ' de ' + X.dinheiro(k.t) + ' em ' + mes + '.' :
      k.st === 'lendo' ? 'lendo o valor do contrato…' : k.st === 'semmed' ? 'a medição da obra de ' + mes + ' ainda não está no site.' : k.st === 'erro' ? 'não deu para ler o valor do contrato.' : k.st === 'fora' ? 'o contrato não está liberado para este acesso, ou saiu do cadastro.' : 'falta o valor do contrato no cadastro.') + '</small>';
    var os = linhas(u, e, c).filter(function (x) { return x.cod === r.cod && x.t !== 'sem' && x.q !== 0; }), ks = os.map(function (x) { return X.p14Conta(x.ct, e.ref); });
    if (os.length > 1 && os[os.length - 1].ct === r.ct && ks.every(function (x) { return x.st === 'ok'; })) {
      var q = Math.round(ks.reduce(function (a, x) { return a + x.v; }, 0) / ks.reduce(function (a, x) { return a + x.t; }, 0) * os.length * 1e4) / 1e4;
      h += '<small class="dm-ct">As ' + os.length + ' obras do P' + r.cod + ' juntas, pela norma: ' + f4(q) + ', ' + din(q) + '.</small>';
    }
    return h.replace(/R\$ /g, 'R$\u00a0');
  }
  function linHtml(u, e, c, r, pode) {
    var its = (u.dados && u.dados.itens) || [], ls = its.filter(function (b) { return X.pCod(b.d) === r.cod; }), b = ls.filter(function (x) { return x.l === r.l; })[0], it = c.itens.filter(function (x) { return x.l === r.l; })[0], tr = trav();
    var resta = b ? Math.max(0, D.saldo(b)) : 0, passa = !!(b && it && b.qc > 0 && it.k > D.saldo(b) + 1e-9), livre = ls.filter(function (x) { return x.qc > 0 && D.saldo(x) > 1e-9; }), u0 = un(b && b.un), quem = r.nome + ' no P' + r.cod;
    var et = function (x) { return String(x.d).split(' - ')[0].replace(/^PRODUTO\s*\d+\s*-?\s*(?:[A-Z](?![A-Za-zÀ-ú]))?\s*-?\s*/i, '').trim() || (/4ª e 5ª ETAPA|\d+ª ADEQUAÇÃO/i.exec(x.d) || ['contrato original'])[0].toLowerCase(); };
    var pr = '<b>P' + r.cod + '</b> · ' + esc(D.NOMES[r.cod]) +
      (!b ? '<small class="sup-falta">o Boletim da ' + X.ordinal(u.n) + ' não tem este item</small>' : passa ? '<small class="sup-falta">passa do saldo: restam ' + qtd(resta) + ' ' + esc(u0) + '</small>' : !(D.saldo(b) > 1e-9) ? '<small class="sup-falta">sem saldo neste item</small>' : '<small>restam ' + qtd(resta) + ' ' + esc(u0) + (r.t === 'dem' && D.MEDE[r.cod] ? ' · ' + esc(D.MEDE[r.cod]) : '') + '</small>');
    if (D.D14[r.cod] && r.t !== 'sem' && b) pr += contas(u, e, c, r, b);
    if (cuida(u, r.cod)) pr += '<small class="sup-falta">' + esc(cuida(u, r.cod)) + '</small>';
    if (pode && b && r.t !== 'der' && r.t !== 'sem' && r.cod !== '14A' && (r.t !== '14' || r.pri) && (livre.length > 1 || (livre.length && !(D.saldo(b) > 1e-9))))
      pr += '<label class="sup-ms-oae-it">Entra no item <select ' + (r.t === '14' ? 'data-p14l="' + r.cod + '"' : 'data-dml="' + esc(r.d.id) + '"') + tr + '>' + ls.filter(function (x) { return x.qc > 0; }).map(function (x) { return '<option value="' + x.l + '"' + (x.l === r.l ? ' selected' : '') + '>' + esc(et(x) + ' · saldo ' + qtd(Math.max(0, D.saldo(x)))) + '</option>'; }).join('') + '</select></label>';
    var chave = r.t === '14' ? 'data-p14q="' + r.cod + '|' + esc(r.ct) + '"' : 'data-dmq="' + esc(r.t === 'der' ? 'f|' + r.ct + '|' + r.cod : 'd|' + (r.d ? r.d.id : '')) + '"';
    var mais = r.q == null ? '' : X.qtdMais(r.q);
    var q = r.t === 'sem' || !pode ? '<b>' + (r.q == null ? '—' : mais) + '</b>' : '<input ' + chave + ' inputmode="decimal" value="' + esc(mais) + '" placeholder="0" aria-label="Quantidade do ' + esc(quem) + '"' + tr + '>';
    var val = r.q == null ? '<span class="sup-falta">' + (r.cod === '13' ? 'falta a nota' : r.t === 'der' ? 'confirme a quantidade' : 'falta a quantidade') + '</span>' : r.q === 0 ? '<span class="sup-cinza">sem medir</span>' : X.dinheiro(r.lv);
    var volta = r.t === 'sem' ? (pode ? '<button type="button" class="sup-lnk" data-s="ms-dm-dizer" data-v="' + r.l + '"' + tr + '>Dizer de onde vem</button>' : '') : r.ct && X.naFicha(r.ct, X.mesSoma(iso(e), 1)).indexOf(r.cod) >= 0 ? 'sim, pela ficha' : 'não';
    var tira = !pode || r.t === 'sem' ? '' : '<button type="button" class="sup-x" ' + (r.t === '14' ? 'data-s="ms-p14-tira" data-k="' + r.cod + '" data-v="' + esc(r.ct) + '"' : 'data-s="ms-dm-tira" data-v="' + esc(r.t === 'der' ? 'f|' + r.ct + '|' + r.cod : 'd|' + r.d.id) + '"') + ' aria-label="Tirar o ' + esc(quem) + '"' + tr + '>×</button>';
    return '<tr' + (r.t === 'sem' ? ' class="dm-sem"' : '') + '><td><span class="dm-o"><i style="background:' + cor(r) + '"></i><span><b>' + esc(r.nome) + '</b><small>' + esc(r.sub) + '</small></span></span></td><td>' + pr + '</td><td class="n sup-ms-q">' + q + ' <small class="dm-u">' + esc(u0) + '</small></td><td class="n">' + val + '</td><td>' + volta + '</td><td>' + tira + '</td></tr>';
  }
  function sec(u, e, c, pode) {
    if (e.n <= 46) return '';
    if (F && F.n !== e.n) F = null;
    var v = X.p14Limpa(e.dados.p14x), rs = linhas(u, e, c), n = rs.filter(function (r) { return r.t !== 'sem'; }).length, tr = trav(), dec = !v;
    var cop = v ? [] : K14.map(function (k) { var q = X.p15(X.p14Lin(u, k).reduce(function (a, b) { return a + (Number((e.dados.k || {})[b.l]) || 0); }, 0)); return q ? 'P' + k + ' ' + qtd(q) : ''; }).filter(Boolean);
    var chip = n ? '<span class="sup-sel ok">' + pl(n, 'demanda', 'demandas') + '</span>' : dec ? '' : '<span class="sup-sel az">nenhuma neste mês</span>';
    if (dec) chip += '<span class="sup-sel lar">' + (n ? 'P14 a decidir' : 'decidir') + '</span>';
    var foraL = (D.limpa(e.dados.dem) || []).filter(function (d) { return d.nao && X.naFicha(d.ct, iso(e)).indexOf(d.cod) >= 0; });
    return '<section class="sup-mes-sec sup-ms-oae" id="supMs14"><div class="sup-mes-sh"><h4>Demandas do mês</h4>' + chip +
      (pode && dec ? '<button type="button" class="btn" data-s="ms-p14-nada"' + tr + '>Nenhum P14 neste mês</button>' : '') + (pode && !F ? '<button type="button" class="btn primary" data-s="ms-dm-abre"' + tr + '>Juntar demanda</button>' : '') + '</div>' +
      '<p class="sup-nota">O que aconteceu no mês e entra num produto por demanda: a obra ou o serviço de um contrato, ou um caso da rodovia. Cada linha vira um relatório; com quantidade 0, ele sai sem ser medido.</p>' +
      (cop.length ? '<p class="sup-nota sup-falta">Este rascunho ainda tem quantidades copiadas da ' + X.ordinal(u.n) + ' (' + esc(cop.join(' · ')) + '), sem contrato. Elas contam no valor até alguém juntar as demandas ou marcar que não há P14 neste mês.</p>' : '') +
      (F && pode ? form(u, e) : '') +
      (rs.length ? '<div class="sup-tab"><table class="dm-l"><thead><tr><th>De onde vem</th><th>Produto</th><th class="n">Quantidade</th><th class="n">Valor</th><th>Volta no mês que vem</th><th><span class="sr-only">Tirar</span></th></tr></thead><tbody>' + rs.map(function (r) { return linHtml(u, e, c, r, pode); }).join('') + '</tbody></table></div>' : '<p class="sup-nota">Nenhuma demanda na ' + X.ordinal(e.n) + '.</p>') +
      (foraL.length ? '<p class="sup-nota">Fora deste mês, embora na ficha: ' + foraL.map(function (d) { return esc('P' + d.cod + ' do ' + rotCt(d.ct)) + (pode ? ' <button type="button" class="sup-lnk" data-s="ms-dm-volta" data-v="' + esc(d.id) + '"' + tr + '>trazer de volta</button>' : ''); }).join(' · ') + '</p>' : '') + '</section>';
  }

  // ---- Juntar demanda
  function novo(e) { return { n: e.n, o: 'ct', ct: '', pm: false, pts: {}, lt: 'oae', lk: '', nome: '', k0: '', k1: '', fez: '', pediu: '', f: '', cod: '', troca: false, px: {}, volta: false, q: null, ql: null, qo: [], div: '', tx: '', err: '' }; }
  function escolhe() {   // o produto: o que a pessoa trocou ou o sugerido
    var nP = Object.keys(F.pts).filter(function (k) { return F.pts[k]; }).length, s = D.sugere({ o: F.o, f: F.f, lt: F.lt, fez: F.fez, pts: F.pm ? nP : 0 }, F.o === 'ct' && F.ct ? D.tipoDe(X.ctX(F.ct), X.tec(F.ct)) : '');
    F.nao = !F.cod && s && !s.cod ? s.por : ''; return F.cod ? { cod: F.cod, por: 'Escolhido por você.', meu: 1 } : s && s.cod ? s : null;
  }
  function op(k, v, t, s, on) { return '<button type="button" data-s="ms-dm-op" data-k="' + k + '" data-v="' + v + '" aria-pressed="' + !!on + '"' + (on ? ' class="on"' : '') + trav() + '>' + esc(t) + (s ? '<small>' + esc(s) + '</small>' : '') + '</button>'; }
  function selo(k, l, v, vz) { return '<select data-dmf="' + k + '"' + trav() + '>' + (vz ? '<option value="">' + esc(vz) + '</option>' : '') + l.map(function (x) { return '<option value="' + esc(x[0]) + '"' + (x[0] === v ? ' selected' : '') + '>' + esc(x[1]) + '</option>'; }).join('') + '</select>'; }
  function campoTx(k, r, ph, cl) { return '<label' + (cl ? ' class="' + cl + '"' : '') + '>' + esc(r) + ' <input data-dmf="' + k + '" value="' + esc(F[k]) + '" maxlength="120" placeholder="' + esc(ph || '') + '"' + (/^k[01]$/.test(k) ? ' inputmode="decimal"' : '') + trav() + '></label>'; }
  function form(u, e) {
    var ct = F.o === 'ct', h = '<div class="dm-p" role="group" aria-label="Juntar demanda"><h5>1 · De onde vem</h5><div class="dm-op">' + op('o', 'ct', 'Um contrato', 'a empresa fez, nós inspecionamos', ct) + op('o', 'rod', 'A rodovia', 'ponte, bueiro, erosão, trecho', !ct) + '</div>';
    if (ct) {
      var cs = X.lista().filter(function (c) { return X.podeCt(c, iso(e)); }), ps = F.ct ? pontos(F.ct) : [];
      h += '<div class="dm-cp"><label>Contrato ' + selo('ct', cs.map(function (c) { return [c.id, 'CT ' + X.numCt(c) + (empresa(c) ? ' · ' + empresa(c) : '')]; }), F.ct, 'Escolher…') + '</label>' +
        (F.ct ? '<label>Onde ' + selo('pm', [['', 'O contrato inteiro']].concat(ps.length ? [['1', 'Escolher os pontos…']] : []), F.pm ? '1' : '') + '</label>' : '') + '</div>' +
        (F.ct && F.pm ? '<div class="dm-ck dm-pts">' + ps.map(function (p) { return '<label><input type="checkbox" data-dmp="' + esc(p.id) + '"' + (F.pts[p.id] ? ' checked' : '') + trav() + '><span>' + esc(ptRot(p)) + '</span></label>'; }).join('') + '</div>' : '');
    } else {
      h += '<div class="dm-cp"><label>O que é ' + selo('lt', D.LOCAL.map(function (x) { return [x[0], x[1]]; }), F.lt) + '</label>' +
        (F.lt === 'oae' ? '<label>Qual ' + selo('lk', X.oaes().map(function (x) { return [x.k, x.nome + (x.km != null ? ' · km ' + X.kmTxt(x.km) : x.kmLocal != null ? ' · km local ' + X.kmTxt(x.kmLocal) : '')]; }), F.lk, 'Escolher na lista das OAEs…') + '</label>' : campoTx('nome', 'Qual', F.lt === 'tre' ? 'ex.: Altamira a Brasil Novo' : 'ex.: erosão na saída do bueiro') + campoTx('k0', F.lt === 'tre' ? 'Km inicial' : 'Km', 'ex.: 812,4', 'dm-km') + (F.lt === 'tre' ? campoTx('k1', 'Km final', 'ex.: 830', 'dm-km') : '')) +
        '<label>Quem fez ' + selo('fez', [['emp', 'Empresa contratada por nós'], ['nos', 'Nossa equipe']], F.fez, 'Escolher…') + '</label>' + campoTx('pediu', 'Quem pediu', 'opcional: DNIT, ofício, nós vimos') + '</div>';
    }
    h += '<h5>2 · O que foi feito</h5><div class="dm-op">' + D.FEITO.map(function (x) { return op('f', x[0], x[1], '', F.f === x[0]); }).join('') + '</div>';
    var p = escolhe(), d14 = !!(p && D.D14[p.cod]);
    h += '<h5>3 · Produto</h5>' + (p ? '<div class="dm-sug"><b>P' + p.cod + ' · ' + esc(D.NOMES[p.cod]) + '.</b> ' + esc(p.por) + (D.MEDE[p.cod] && p.por.indexOf('mede pela') < 0 ? ' Mede ' + esc(D.MEDE[p.cod]) + '.' : '') + (cuida(u, p.cod) ? ' <span class="sup-falta">' + esc(cuida(u, p.cod)) + '</span>' : '') + ' <button type="button" class="sup-lnk" data-s="ms-dm-op" data-k="troca" data-v="1"' + trav() + '>Trocar</button></div>' : '<div class="dm-sug">' + (F.nao ? esc(F.nao) : F.f ? ct ? 'Escolha o contrato para o site sugerir o produto.' : 'Diga quem fez para o site sugerir o produto.' : 'Diga o que foi feito para o site sugerir o produto.') + ' <button type="button" class="sup-lnk" data-s="ms-dm-op" data-k="troca" data-v="1"' + trav() + '>Escolher o produto</button></div>') +
      (F.troca ? '<div class="dm-cp"><label>Produto ' + selo('cod', D.CODS.filter(function (k) { return (ct || !D.D14[k] && k !== '14B' && k !== '16') && !/^15[IJ]$/.test(k); }).map(function (k) { return [k, 'P' + k + ' · ' + D.NOMES[k]]; }), F.cod, 'O que o site sugere') + '</label></div>' : '');
    var nP = Object.keys(F.pts).filter(function (k) { return F.pts[k]; }).length;
    h += '<h5>4 · ' + (ct ? 'O que puxar do contrato' : 'O que entra no relatório') + '</h5><div class="dm-ck">' + (ct ? D.PUXA_CT : D.PUXA_ROD).map(function (x) {
      var on = d14 ? x[0] !== 'ensaio' : F.px[x[0]] != null ? F.px[x[0]] : !!x[3], s = x[2];
      if (x[0] === 'pts') s = F.pm && nP ? pl(nP, 'ponto', 'pontos') : 'o contrato inteiro'; if (x[0] === 'fotos' && ct) s = F.pm && nP ? 'dos pontos escolhidos' : 'do contrato, no mês'; if (x[0] === 'dados' && !ct && F.lt === 'oae') s = 'do cadastro das OAEs';
      return '<label><input type="checkbox" data-dmx="' + x[0] + '"' + (on ? ' checked' : '') + (d14 ? ' disabled' : trav()) + '><span>' + esc(x[0] === 'dados' && !ct && F.lt === 'oae' ? 'Dados da ponte' : x[1]) + (s ? '<small>' + esc(s) + '</small>' : '') + '</span></label>';
    }).join('') + '</div><p class="sup-nota">' + (d14 ? 'O relatório do P' + p.cod + ' já sai com estas partes, do contrato inteiro.' : p && window.SupMont && window.SupMont.P[p.cod] ? 'O site monta o relatório do P' + p.cod + ' com estas partes, em Relatórios e anexos.' : 'A escolha fica guardada para quando o site montar este relatório. Por enquanto ele entra com o PDF pronto, em Relatórios e anexos.') + '</p>';
    if (!ct && (F.px.tx == null || F.px.tx)) h += '<label class="dm-tx">Descrição do que foi feito <textarea data-dmf="tx" rows="2" maxlength="2000"' + trav() + '>' + esc(F.tx) + '</textarea></label>';
    h += '<h5>5 · Volta no mês que vem?</h5><div class="dm-op">' + op('volta', '0', 'Não, só neste mês', '', !F.volta || !ct) + (ct ? op('volta', '1', 'Sim: marcar o produto na ficha do contrato', '', F.volta) : '') + '</div>' +
      (F.q != null ? '<p class="sup-nota">Leva a quantidade que já está no Boletim: <b>' + esc([F.q].concat(p && p.cod === F.qc ? F.qo.map(function (x) { return x.q; }) : []).map(X.qtdMais).join(' e ')) + '</b>' + (p && p.cod !== F.qc ? ', que sai do P' + F.qc : F.qo.length ? ', uma linha para cada item do Boletim' : '') + '.</p>' : '') + '<p class="sup-falta dm-err" role="alert">' + esc(F.err) + '</p>' +
      '<div class="dm-bt"><button type="button" class="btn primary" data-s="ms-dm-ok"' + trav() + '>Juntar</button><button type="button" class="btn" data-s="ms-dm-fecha"' + trav() + '>Cancelar</button></div></div>';
    return h;
  }
  function novoId(dem) { var id; do { id = 'd' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6); } while ((dem || []).some(function (d) { return d.id === id; })); return id; }
  function junta(u, e) {   // devolve o erro, ou '' quando juntou
    var ct = F.o === 'ct', p = escolhe(), dem = D.limpa(e.dados.dem) || [], i0 = iso(e), z, av = '', d1 = '', d2 = '';
    var solta = function () { if (F.q != null && p.cod !== F.qc) { delete (e.dados.k || {})[F.ql]; delete (e.dados.cop || {})[F.ql]; } };   // trocou o produto: o número sai do item de onde veio, senão contaria nos dois
    if (ct && !F.ct) return 'Escolha o contrato no passo 1.';
    var pts = ct && F.pm ? pontos(F.ct).filter(function (x) { return F.pts[x.id]; }).map(function (x) { return x.id; }) : [];
    if (ct && F.pm && !pts.length) return 'Marque os pontos, ou volte para "O contrato inteiro".';
    if (!F.f) return 'Diga o que foi feito no passo 2.';
    if (!ct && !F.fez) return 'Diga quem fez no passo 1.';
    if (!p) return 'Escolha o produto no passo 3.';
    if (D.D14[p.cod]) {
      var nv = X.p14Copia(e), ja = K14.filter(function (k) { return nv[k].some(function (y) { return y[0] === F.ct; }); })[0];
      if (!ct) return 'O P' + p.cod + ' é a obra de um contrato: escolha o contrato no passo 1.';
      if (ja) return 'O ' + rotCt(F.ct) + ' já está no P' + ja + ' deste mês, e um contrato entra num P14 só.';
      if (!X.numUnico(F.ct)) return 'Há outro contrato no site com este mesmo número: o relatório do P' + p.cod + ' misturaria as fotos e os documentos dos dois. Confira o cadastro.';
      solta(); nv[p.cod].push([F.ct, F.q != null && F.q < 1000 ? F.q : null]);   // v466: sem quantidade até a pessoa pôr
      delete nv.ok; X.muda(e, dem.filter(function (d) { return !(d.nao && d.ct === F.ct && D.D14[d.cod]); }), []); d2 = X.p14Muda(e, nv, [p.cod]);
    } else {
      z = { id: novoId(dem), o: F.o, cod: p.cod, f: F.f };
      if (ct) { z.ct = F.ct; z.cn = X.numCt(X.ctX(F.ct)); z.pts = pts; if (p.cod === '14A' && pts.some(function (x) { return X.oaeNoMes(e, F.ct + ':' + x); })) return 'Uma destas pontes já entra no P14A pelas OAEs do mês: aqui ela seria medida duas vezes.'; }
      else {
        var L = { t: F.lt }, a = X.kmN(F.k0), b = F.lt === 'tre' ? X.kmN(F.k1) : null;
        if (F.lt === 'oae') { var o = X.oaes().filter(function (x) { return x.k === F.lk; })[0]; if (!o) return 'Escolha a ponte no passo 1.'; L.k = o.k; L.nome = o.nome; if (o.km != null) L.km0 = o.km; }
        else {
          if (!F.nome.trim() && a == null) return 'Diga qual é o local (nome ou km) no passo 1.';
          if ((a != null && !(a >= 0 && a < 5000)) || (b != null && !(b >= 0 && b < 5000))) return 'Km inválido: use número com vírgula (ex.: 812,4).';
          if (F.lt === 'tre' && (a == null || b == null)) return 'Diga o km inicial e o final do trecho.';
          L.nome = F.nome.trim(); if (a != null) L.km0 = b != null ? Math.min(a, b) : a; if (b != null) L.km1 = Math.max(a, b);
        }
        if (p.cod === '14A' && L.k && X.oaeNoMes(e, L.k)) return 'Esta ponte já entra no P14A pelas OAEs do mês: aqui ela seria medida duas vezes.';
        z.loc = L; z.fez = F.fez; z.pediu = F.pediu; if (F.px.tx == null || F.px.tx) z.tx = F.tx;
      }
      z.puxa = (ct ? D.PUXA_CT : D.PUXA_ROD).filter(function (x) { return F.px[x[0]] != null ? F.px[x[0]] : x[3]; }).map(function (x) { return x[0]; });
      var its = (u.dados && u.dados.itens) || [], H = X.H(its, e.dados), mais = [];
      if (F.q != null) { z.q = F.q; if (F.ql != null && F.qc === p.cod) { z.l = F.ql; mais = F.qo; } }
      var igual = function (d) { return d.cod === z.cod && d.o === z.o && (ct ? d.ct === z.ct && (d.pts || []).slice().sort().join() === pts.slice().sort().join() : d.loc.t === z.loc.t && (d.loc.k || '') === (z.loc.k || '') && (d.loc.nome || '') === (z.loc.nome || '') && d.loc.km0 === z.loc.km0); };
      var rep = D.casos(dem).filter(igual), usa = rep.map(function (d) { return D.item(its, d, H); });
      if (rep.length) {   // a mesma demanda só se repete para dividir a quantidade entre dois itens do Boletim (o primeiro acaba no meio)
        var ou = p.cod === '14A' ? null : its.filter(function (b) { return X.pCod(b.d) === p.cod && b.qc > 0 && D.saldo(b) > 1e-9 && usa.indexOf(b.l) < 0; })[0], cv = p.cod + '|' + (ct ? F.ct + '|' + pts.join() : JSON.stringify(z.loc));
        if (!ou) return 'Esta demanda já está na lista, no P' + p.cod + '.';
        if (F.div !== cv) { F.div = cv; return 'Esta demanda já está na lista, no P' + p.cod + '. Para dividir a quantidade com o outro item do Boletim, toque em Juntar de novo.'; }
        z.l = ou.l; mais = [];
      }
      if (D.casos(dem).length >= 60) return 'A lista já tem 60 demandas.';
      var nv2 = dem.filter(function (d) { return !(d.nao && d.ct === z.ct && d.cod === z.cod); }).concat([z]);
      mais.forEach(function (x) { var y = JSON.parse(JSON.stringify(z)); y.id = novoId(nv2); y.l = x.l; y.q = x.q; delete y.tx; nv2.push(y); });
      solta(); d1 = X.muda(e, nv2, [p.cod]);
      var jaN = p.cod === '14A' ? (ct ? pts.map(function (x) { return F.ct + ':' + x; }) : [z.loc.k]).map(function (k) { return k ? X.oaeAntes(k, e.n) : 0; }).filter(Boolean)[0] : 0;
      if (jaN) av += ' Esta ponte já foi medida no P14A da ' + X.ordinal(jaN) + ': confira se é outra vistoria.';
      if (X.naoAplica(p.cod, i0)) av += ' O P' + p.cod + ' está marcado como "não se aplica" no Pacote para o SEI: mude lá para o PDF entrar.';
    }
    var fi = ct && F.volta ? X.marcaFicha(F.ct, p.cod, i0) : '';
    X.toast('P' + p.cod + ' juntado. ' + (fi ? 'A ficha do contrato já ficou marcada. ' : '') + 'Falta Salvar.' + av + [d1, d2].filter(Boolean).map(function (x) { return ' ' + x; }).join(''), av || d1 || d2 ? 9000 : 4500);
    F = null; return '';
  }

  // os botões e os campos; quem chama já conferiu a permissão e se há gravação no meio
  function acao(a, b) {
    var u = X.ult(), e = X.edita(), v = b.dataset.v || ''; if (!u || !e || e.n <= 46) return;
    if (a === 'ms-dm-abre') { F = novo(e); X.desenha(); X.mostra('.dm-p'); return; }
    if (a === 'ms-dm-dizer') {
      var it = X.itens(u, e).filter(function (x) { return String(x.l) === v; })[0], k = it && X.pCod(it.d); if (!it || !D.NOMES[k]) return;
      F = novo(e); F.cod = k; F.troca = true; F.q = it.k; F.ql = it.l; F.qc = k; F.qo = X.itens(u, e).filter(function (x) { return x.mao && x.l !== it.l && X.pCod(x.d) === k; }).map(function (x) { return { l: x.l, q: x.k }; });   // qo: o mesmo produto digitado também em outro item do Boletim
      F.f = /^15/.test(k) ? 'proj' : /^17/.test(k) ? 'topo' : /^18/.test(k) ? 'sond' : k === '13' ? 'lev' : k === '12' || k === '16' ? 'cons' : 'obra';
      X.desenha(); X.mostra('.dm-p'); return;
    }
    if (a === 'ms-dm-fecha') F = null;
    else if (a === 'ms-dm-op' && F) {
      var c = b.dataset.k; F.err = '';
      if (c === 'o' && /^(ct|rod)$/.test(v) && F.o !== v) { F.o = v; F.volta = false; if (F.cod && F.q == null) F.cod = ''; F.px = {}; }
      else if (c === 'f') { F.f = v; if (F.q == null) F.cod = ''; }
      else if (c === 'troca') F.troca = !F.troca;
      else if (c === 'volta') F.volta = v === '1';
    } else if (a === 'ms-dm-ok' && F) { F.err = junta(u, e); }
    else if (a === 'ms-dm-tira') {
      var p = v.split('|'), dem = D.limpa(e.dados.dem) || [], cod;
      if (p[0] === 'f') {   // a quantidade pode ter sido digitada um instante antes: aí a linha já é uma demanda (ou um P14)
        var n4 = X.p14Copia(e); if (D.D14[p[2]] && n4[p[2]].some(function (y) { return y[0] === p[1]; })) { n4[p[2]] = n4[p[2]].filter(function (y) { return y[0] !== p[1]; }); X.p14Muda(e, n4, [p[2]]); }
        var fica = dem.filter(function (d) { return d.nao || d.ct !== p[1] || d.cod !== p[2]; }); if (fica.length < dem.length) X.muda(e, fica, [p[2]]);
        X.dispensa(e, p[1], p[2]);
      }
      else { var d0 = dem.filter(function (d) { return d.id === p[1]; })[0]; if (!d0) return; cod = d0.cod; dem = dem.filter(function (d) { return d !== d0; }); X.muda(e, dem, [cod]); if (d0.o === 'ct' && !D.casos(dem).some(function (d) { return d.ct === d0.ct && d.cod === cod; }) && X.naFicha(d0.ct, iso(e)).indexOf(cod) >= 0) X.dispensa(e, d0.ct, cod); }
    } else if (a === 'ms-dm-volta') { X.muda(e, (D.limpa(e.dados.dem) || []).filter(function (d) { return d.id !== v; }), []); }
    X.desenha();
  }
  // devolve 'redes' (redesenha já), 'tarde' (redesenha daqui a pouco: o clique logo depois de digitar não se perde) ou ''
  function campo(t, mudou) {
    var u = X.ult(), e = X.edita(); if (!u || !e || e.n <= 46) return '';
    if (t.hasAttribute('data-dmf')) {
      if (!F) return ''; var k = t.getAttribute('data-dmf'), v = t.value; F.err = '';
      if (k === 'pm') { F.pm = v === '1'; return mudou ? 'redes' : ''; }
      if (!F.hasOwnProperty(k)) return ''; if (F[k] === v) return mudou && t.tagName === 'SELECT' ? 'redes' : '';   // a lista avisa duas vezes (input e change): o segundo aviso é o que redesenha
      F[k] = v; if (k === 'ct') { F.pts = {}; F.pm = false; }
      return mudou && t.tagName === 'SELECT' ? 'redes' : '';
    }
    if (t.hasAttribute('data-dmp')) { if (F) F.pts[t.getAttribute('data-dmp')] = t.checked; return mudou && F ? 'redes' : ''; }
    if (t.hasAttribute('data-dmx')) { if (F) F.px[t.getAttribute('data-dmx')] = t.checked; return mudou && F ? 'redes' : ''; }
    if (!mudou) return '';
    var dem = D.limpa(e.dados.dem) || [];
    if (t.hasAttribute('data-dml')) {
      var dl = dem.filter(function (d) { return d.id === t.getAttribute('data-dml'); })[0], l = Number(t.value); if (!dl || !((u.dados && u.dados.itens) || []).some(function (b) { return b.l === l && X.pCod(b.d) === dl.cod; })) return '';
      dl.l = l; X.muda(e, dem, [dl.cod]); return 'redes';
    }
    if (!t.hasAttribute('data-dmq')) return '';
    var p = t.getAttribute('data-dmq').split('|'), q = X.kmN(t.value), f14 = p[0] === 'f' && D.D14[p[2]], d = p[0] === 'd' ? dem.filter(function (x) { return x.id === p[1]; })[0] : null;
    if (q != null && (!isFinite(q) || q < 0 || q >= (f14 ? 1000 : 1e8))) { t.value = d && d.q != null ? X.qtdMais(d.q) : ''; X.toast('Quantidade inválida: use número com vírgula (ex.: 0,5). Com 0, o relatório sai sem ser medido.', 5000); return ''; }
    if (p[0] === 'f') {   // a que veio da ficha só passa a existir na medição quando alguém confirma a quantidade
      if (q == null || !X.der(e.n, e.ref, e.dados).some(function (z) { return z.ct === p[1] && z.cod === p[2]; })) return '';
      if (f14) { var nv = X.p14Copia(e); nv[p[2]].push([p[1], X.p15(q)]); delete nv.ok; X.p14Muda(e, nv, [p[2]]); }
      else { var c = X.ctX(p[1]); X.muda(e, dem.concat([{ id: novoId(dem), o: 'ct', cod: p[2], ct: p[1], cn: c ? X.numCt(c) : '', q: q }]), [p[2]]); }
      return 'tarde';
    }
    if (!d) return ''; if (d.q === (q == null ? undefined : X.p15(q))) return '';
    if (q == null) delete d.q; else d.q = q;
    X.muda(e, dem, [d.cod]); return 'tarde';
  }
  function resumo(d, n) {   // a medição fechada diz de onde veio cada produto por demanda
    var v = n > 46 ? X.p14Limpa(d && d.p14x) : null, cs = n > 46 ? D.casos(d && d.dem) : []; if (!v && !cs.length) return '';
    var l = []; K14.forEach(function (k) { ((v && v[k]) || []).forEach(function (y) { l.push([k, rotCt(y[0]), y[1], 'un.']); }); });
    cs.forEach(function (x) { var it = ((d && d.itens) || []).filter(function (b) { return X.pCod(b.d) === x.cod; })[0]; l.push([x.cod, origem(x) + (onde(x) ? ' · ' + onde(x) : ''), x.q, un(it && it.un)]); });
    l.sort(function (a, b) { return a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : 0; });
    return '<section class="sup-mes-sec"><div class="sup-mes-sh"><h4>' + X.ordinal(n) + ' · Demandas do mês</h4></div>' + (l.length ? '<ul class="sup-plist">' + l.map(function (x) { return '<li><b>P' + x[0] + '</b> · ' + esc(x[1]) + ' · ' + (x[2] ? X.qtdMais(x[2]) + ' ' + esc(x[3]) : x[2] === 0 ? 'relatório sem medir' : 'sem quantidade: não foi medida') + '</li>'; }).join('') + '</ul>' : '<p class="sup-nota">Nenhuma neste mês.</p>') + '</section>';
  }
  return { sec: sec, acao: acao, campo: campo, resumo: resumo, origem: origem, onde: onde, memoria: memoria, rotCt: rotCt, novoId: novoId, larga: function () { F = null; }, mostra: function () { X.mostra('.dm-p'); }, aberto: function () { return !!F; } };
};
