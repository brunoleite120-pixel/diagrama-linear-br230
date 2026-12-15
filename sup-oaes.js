/* v382 (Sup 48, resto da etapa 5, 12/12/2026): a evolução das NCs. A inspeção seguinte da OAE traz, na aba Danos, as NCs abertas antes
   dela como "danos já conhecidos" (igual, piorou, melhorou ou corrigida, com observação e figuras), guardadas em s.evol com a NC como
   estava no dia; corrigida leva à NC no contrato para o Corrigida ✓; a aba Inspeções mostra a "Evolução das não conformidades" da OAE,
   com as fotos de antes e de depois; no croqui, a NC dada por corrigida e ainda aberta avisa "falta fechar no contrato".
   v381 (Sup 48, etapa 5, 12/12/2026): NC ligada ao elemento. Nos danos da inspeção, a coluna "Não conformidade" (estado 1 ou 2 sugere
   "Abrir NC", já preenchida: grupo, itens, elementos, quantidade, fotos e a origem); no croqui, o losango de cada NC no elemento; na NC
   (app.js), o "Onde" pelos elementos do cadastro (SupOaes.elementos e elemGrupo).
   v380 (Sup 49, resto da etapa 4, 12/12/2026): na lista, "Volume e planilha resumo": escolher as inspeções (por mês ou uma a uma) e gerar o
   volume de várias OAEs em Word (modelo do volume enviado em 01/12/2026, com índice, mapa de situação, quadro, metodologia com as tabelas da Norma,
   as OAEs e o resumo 7.0) e a planilha resumo em Excel; o resumo 7.0 vem dos pares "patologia → intervenção" da inspeção (s.pares).
   v379 (Sup 47 e Sup 49, etapa 4, 12/12/2026): na inspeção aberta (Norma 010/2024), "Relatório (Word)" e "Ficha A e B (Excel)", no modelo
   do relatório que a equipe envia (sup-oae-rel.js), com o croqui das fotos e o lugar de cada foto (relatório fotográfico situado).
   v377 (Sup 42 e Sup 46, 12/12/2026): Nova inspeção e editor do Anexo B pelo site (computador e celular, nota final calculada pela
   regra do Anexo C, conferida nas 25 inspeções da equipe), as fotos ligadas à Galeria e marcadas no croqui (cinco vistas, partes
   com nome, número da figura e seta), lugar sugerido pela legenda da equipe.
   v376 (pranchas Sup 39–49 do canvas de Medições, aprovadas em 12/12/2026: "sim para todas, pode implantar"): OAEs · P09 e P14A.
   Item novo em Cadastros da Medição da supervisora. As 61 OAEs do site (36 do Proarte, CT 424, e 25 sem Proarte) com:
     - o cadastro (Anexo A da Norma DNIT 010/2024): identificação, tramos, famílias de elementos e os números do croqui;
     - o croqui cadastral desenhado pelo site a partir desses números (a planta do QD-01 da equipe);
     - as inspeções com a data de cada ida a campo: as da Norma 010/2024 (Anexo B) e as fichas do modelo antigo, só para consulta;
     - a medida que vale no P09: a de campo; o cadastro do site aparece ao lado, com aviso quando difere (decisão de 12/12).
   "Conferir a carga" (Sup 45): o arquivo carga-oaes.json, montado das pastas da equipe sem mexer nelas, é conferido na tela e
   gravado OAE por OAE. Nada que já está no site é sobrescrito (versão 0 = só grava o que ainda não existe).
   Banco: tabela sup_oae (migração 37), uma linha por OAE e registro ('cad' ou 'i-aaaa-mm-dd'). Editam Administrador, engenheiro e
   auxiliar (como o resto da Supervisão); tudo fica em sup_hist, com quem mudou e quando.
   Tudo o que vem de supervisora.js chega pelo objeto x (oaCtx()). As próximas versões: v377 croqui com as fotos e a inspeção
   pelo celular; v379 relatórios (P14A, P09, relatório fotográfico situado); v380 volume e planilha resumo; v381 a NC ligada ao elemento; v382 a evolução das NCs na inspeção seguinte; v383 medição e pacote. */
(function () {
  'use strict';

  var NOTA = { 1: 'Crítica', 2: 'Ruim', 3: 'Regular', 4: 'Boa', 5: 'Excelente' };
  function notaTxt0(n) { var m = Number(n); return m >= 1 && m <= 5 ? m + ' - ' + NOTA[m] : String(n); }
  var ORIG_CARGA = 'carga de 12/12/2026 (pastas da equipe)';
  // o que se edita no cadastro: [caminho, rótulo, tipo ('n' número | 't' texto), dica]
  var IDENT = [['ident.sge', 'Código SGE', 't'], ['ident.snv', 'SNV', 't'], ['ident.municipio', 'Município', 't'], ['ident.tipo', 'Tipo de estrutura', 't'],
    ['ident.material', 'Material', 't'], ['ident.ext', 'Extensão medida em campo (m)', 'n'], ['ident.larg', 'Largura medida em campo (m)', 'n'], ['anexoA.coord_croqui', 'Coordenadas (croqui)', 't']];
  var CROQ = [['croqui.comp', 'Comprimento (m)', 'n'], ['croqui.larg', 'Largura do tabuleiro (m)', 'n'], ['croqui.apoios', 'Linhas de apoio', 'n'], ['croqui.pilares', 'Pilares por linha', 'n'],
    ['croqui.vigas', 'Longarinas', 'n'], ['croqui.de', 'Sentido: de', 't'], ['croqui.para', 'Sentido: para', 't'], ['croqui.data', 'Data do levantamento', 'd']];
  var TRAMO = [['tramo', 'Tramo'], ['tipo_estrutura', 'Tipo de estrutura'], ['sistema_construtivo', 'Sistema construtivo'], ['extensao', 'Extensão (m)']];
  var ELEM = [['familia', 'Família de elementos'], ['detalhe', 'Detalhe'], ['individuais', 'Elementos']];

  var S = { lista: null, listaErr: '', lendo: false, fil: 'todas', aba: 'cad', oae: {}, ed: null, edOae: '', grav: false, insp: '', iaba: 'notas', carga: null, cFil: 'todas', cMarca: {}, cVai: null, ses: 0, ie: null, ieOae: '', ieId: '', ieVer: 0, ieNova: false, ieSujo: false, ieMsg: '', fp: {}, cq: { insp: '', vista: 'planta', sel: null, parte: null, partes: [] } };
  function zera() { S = { lista: null, listaErr: '', lendo: false, fil: 'todas', aba: 'cad', oae: {}, ed: null, edOae: '', grav: false, insp: '', iaba: 'notas', carga: null, cFil: 'todas', cMarca: {}, cVai: null, ses: S.ses + 1, ie: null, ieOae: '', ieId: '', ieVer: 0, ieNova: false, ieSujo: false, ieMsg: '', fp: {}, cq: { insp: '', vista: 'planta', sel: null, parte: null, partes: [] } }; }

  function clone(o) { return JSON.parse(JSON.stringify(o)); }
  function nBr(v, d) { if (v === null || v === undefined || v === '' || !isFinite(Number(v))) return ''; return Number(v).toLocaleString('pt-BR', { minimumFractionDigits: d == null ? 2 : d, maximumFractionDigits: d == null ? 2 : d }); }
  // número escrito como no Brasil (1.234,56 ou 1234,56 ou 1234.56); vazio = null; o resto (negativo, 1e5, 0x10, letras) = NaN
  function nLe(t) {
    var s = String(t == null ? '' : t).replace(/\s/g, ''); if (!s) return null;
    if (/,/.test(s)) s = s.replace(/\./g, '').replace(',', '.');
    return /^\d+(\.\d+)?$/.test(s) ? Number(s) : NaN;
  }
  var INTEIRO = { 'croqui.apoios': 1, 'croqui.pilares': 1, 'croqui.vigas': 1 };
  function pos(v) { return typeof v === 'number' && isFinite(v) && v > 0; }
  // a nota da inspeção: a final da Norma, senão a da ficha
  function notaInsp(s) { return s ? (s.nota_final != null ? s.nota_final : s.ficha && s.ficha.nota) : null; }
  function pega(o, cam) { return cam.split('.').reduce(function (a, k) { return a == null ? undefined : a[k]; }, o); }
  function poe(o, cam, v) { var ks = cam.split('.'), a = o; ks.slice(0, -1).forEach(function (k, i) { if (a[k] == null || typeof a[k] !== 'object') a[k] = /^\d+$/.test(ks[i + 1]) ? [] : {}; a = a[k]; }); a[ks[ks.length - 1]] = v; }
  function notaN(t) { var m = /^\s*([1-5])/.exec(String(t == null ? '' : t)); return m ? Number(m[1]) : null; }
  function notaHtml(x, t) {
    var n = notaN(t); if (!t && t !== 0) return '<span class="sup-sel cin">—</span>';
    var tx = typeof t === 'number' ? t + ' - ' + NOTA[t] : String(t);
    return '<span class="sup-oa-nota n' + (n || 0) + '">' + x.esc(tx) + '</span>';
  }
  // Estado de condição (Anexo D): 4 Bom, 3 Razoável, 2 Ruim, 1 Severo
  function ecHtml(x, t) { var n = notaN(t), c = n === 1 || n === 2 ? 'n2' : n === 3 ? 'n3' : n === 4 ? 'n4' : 'n0'; return t ? '<span class="sup-oa-nota ' + c + '">' + x.esc(t) + '</span>' : ''; }
  function dBr(iso) { var m = /^(\d{4})-(\d{2})-(\d{2})/.exec(iso || ''); return m ? m[3] + '/' + m[2] + '/' + m[1] : ''; }

  // ---------------- as OAEs do site (pontos do 424 e das OAEs sem Proarte)
  // v408 (O13): o km e o cadastro incompleto pela regra única de supervisora.js (window.SupKm), a mesma do Produto 07
  function kmNum(v) { return window.SupKm.num(v); }
  function incMotivo(km, nome) { return window.SupKm.motivo(km, nome); }
  function oaes(x) {
    var l = [];
    (x.api.contratos() || []).forEach(function (c) {
      if (c.tipo !== 'oae') return;
      var sp = !!c.semProarte;
      (c.pontos || []).forEach(function (p) {
        var km = kmNum(p.kmIni); if (km == null) km = kmNum(p.kmLocal);   // v408 (O13): vazio ou texto não vira km 0
        l.push({ k: c.id + ':' + p.id, cid: c.id, pid: p.id, nome: p.nome || p.codigo || p.id, codigo: p.codigo || '', km: km, ext: nLe(p.extensao), larg: nLe(p.largura),
          material: p.material || '', municipio: p.municipio || '', snv: p.snv || '', nota: p.nota != null ? p.nota : null, sp: sp, ct: sp ? 'Sem Proarte' : 'Proarte 424',
          inc: incMotivo(km, p.nome) });   // v408 (O13/F14): sem km ou ainda "Nova OAE" (o "+ OAE" do diagrama) = cadastro incompleto, fora das contas
      });
    });
    return l.sort(function (a, b) { return (a.km == null ? 9999 : a.km) - (b.km == null ? 9999 : b.km); });
  }
  function conta(x) { return oaes(x).filter(function (o) { return !o.inc; }).length; }   // v408 (O13): só as de cadastro completo
  function acha(x, k) { return oaes(x).filter(function (o) { return o.k === k; })[0] || null; }

  // a lista resumida do banco (uma linha por OAE e registro, sem o miolo)
  // lê uma vez; com erro, para e mostra "Tentar de novo" (não tenta sozinha); "forca" relê mesmo com outra leitura no meio (vale a última)
  function carregaLista(x, forca) {
    if (!forca && (S.lendo || S.lista || S.listaErr)) return;
    var se = S.ses, rq = S.lreq = (S.lreq || 0) + 1, vale = function () { return se === S.ses && rq === S.lreq; };
    S.lendo = true; S.listaErr = '';
    x.api.oaeLer(null).then(function (r) { if (vale()) S.lista = Array.isArray(r) ? r : []; }, function (e) { if (vale()) S.listaErr = x.erroTxt(e); })
      .then(function () { if (!vale()) return; S.lendo = false; if (podeRedesenhar()) x.redesenha(); });
  }
  function resumoDe(k) {
    var rs = (S.lista || []).filter(function (r) { return r.oae === k; }), cad = rs.filter(function (r) { return r.id === 'cad'; })[0] || null;
    var ins = rs.filter(function (r) { return r.id !== 'cad'; }).sort(function (a, b) { return a.id < b.id ? 1 : a.id > b.id ? -1 : 0; });
    return { cad: cad, insp: ins };
  }
  // a inspeção em edição sumiu do banco (outra pessoa tirou)
  function ieOrfa(k) { var l = linhas(k); return !!(S.ie && S.ieOae === k && !S.ieNova && l && !l.some(function (r) { return r.id === S.ieId; })); }
  function carregaOae(x, k, forca) {
    var o = S.oae[k]; if (o && !forca && (o.lendo || o.rows || o.erro)) return;
    var se = S.ses, rq = (o && o.rq || 0) + 1, vale = function () { return se === S.ses && S.oae[k] && S.oae[k].rq === rq; };
    S.oae[k] = { lendo: true, rows: o && o.rows, rq: rq };
    x.api.oaeLer(k).then(function (r) { if (vale()) S.oae[k] = { rows: normRows(r), rq: rq }; }, function (e) { if (vale()) S.oae[k] = { erro: x.erroTxt(e), rows: o && o.rows, rq: rq }; })
      .then(function () { if (vale() && (podeRedesenhar() || ieOrfa(k))) x.redesenha(); });   // com o cadastro em edição não redesenha (a tela nova aparece ao salvar ou cancelar)
  }
  function linhas(k) { var o = S.oae[k]; return o && o.rows ? o.rows : null; }
  // v377: o número da figura vira inteiro positivo e único (ele entra no HTML e no desenho); o resto do que vem do banco passa por x.esc
  function normFotos(d) {
    if (!d || typeof d !== 'object' || !Array.isArray(d.fotos)) return d;
    var vistos = {}, mx = 0;
    d.fotos = d.fotos.filter(function (f) { return f && typeof f === 'object'; });
    d.fotos.forEach(function (f) { var n = parseInt(f.n, 10); f.n = isFinite(n) && n > 0 && n < 100000 && !vistos[n] ? n : 0; if (f.n) { vistos[f.n] = 1; mx = Math.max(mx, f.n); } });
    d.fotos.forEach(function (f) { if (!f.n) { f.n = ++mx; vistos[f.n] = 1; } });
    return d;
  }
  function normRows(r) { return (Array.isArray(r) ? r : []).map(function (z) { if (z && z.dados) normFotos(z.dados); return z; }); }
  function cadDe(k) { var r = (linhas(k) || []).filter(function (r) { return r.id === 'cad'; })[0]; return r || null; }
  function inspsDe(k) { return (linhas(k) || []).filter(function (r) { return r.id !== 'cad'; }).sort(function (a, b) { return a.id < b.id ? 1 : a.id > b.id ? -1 : 0; }); }

  // as medidas que valem (P09: a de campo; sem ela, a do croqui; sem ele, a do cadastro do site)
  function medidas(o, cad) {
    var d = cad || {}, i = d.ident || {}, c = d.croqui || {};
    if (pos(i.ext) && pos(i.larg)) return { ext: i.ext, larg: i.larg, de: 'medida em campo (Norma 010/2024)' };
    if (pos(c.comp) && pos(c.larg)) return { ext: c.comp, larg: c.larg, de: 'croqui cadastral' + (c.data ? ' de ' + dBr(c.data) : '') };
    if (o && pos(o.ext) && pos(o.larg)) return { ext: o.ext, larg: o.larg, de: 'cadastro do site' };
    return null;
  }
  function resMedidas(o, r) {   // a mesma conta com o resumo da lista
    var s = r && r.resumo ? r.resumo : null;
    if (s && pos(s.ext) && pos(s.larg)) return { ext: s.ext, larg: s.larg };
    return o && pos(o.ext) && pos(o.larg) ? { ext: o.ext, larg: o.larg } : null;
  }

  // ---------------- a lista (Sup 41, à esquerda)
  var FILS = [['todas', 'Todas'], ['i26', 'Inspecionadas no ano'], ['n12', 'Nota 1 ou 2'], ['sem', 'Sem inspeção nova'], ['p424', 'Proarte 424'], ['sp', 'Sem Proarte'], ['inc', 'Cadastro incompleto']];
  function anoAtual() { return String(new Date().getFullYear()); }   // v408 (O18): o ano de hoje, não 2026 fixo
  function filNome(f) { return f[0] === 'i26' ? 'Inspecionadas em ' + anoAtual() : f[1]; }
  function passa(f, o, rs) {
    // inspeção nova = na Norma 010/2024 (as fichas antigas são só consulta)
    var ult = rs.insp[0], nt = ult && ult.resumo ? notaN(ult.resumo.nota) : notaN(o.nota);
    var nova = rs.insp.filter(function (r) { return r.resumo && r.resumo.tipo !== 'antiga'; }), ano = anoAtual(), em26 = nova.some(function (r) { return String(r.resumo.data || '').slice(0, 4) === ano; });
    if (f === 'inc') return !!o.inc;
    if (o.inc) return false;   // v408 (O13): a incompleta só aparece no filtro dela e fica fora das contas
    return f === 'todas' || (f === 'i26' && em26) || (f === 'n12' && (nt === 1 || nt === 2)) || (f === 'sem' && !nova.length) || (f === 'p424' && !o.sp) || (f === 'sp' && o.sp);
  }
  function lista(x) {
    carregaLista(x);
    var os = oaes(x), carregada = !!S.lista;
    var bts = '<button type="button" class="btn" data-s="pg" data-v="oaes-vol">Volume e planilha resumo</button> ' + (x.api.pode() ? '<button type="button" class="btn" data-s="pg" data-v="oaes-carga">Conferir a carga das pastas</button>' : '');
    var h = x.tit('OAEs · P09 e P14A', 'As pontes da BR-230 com o cadastro (Anexo A), o croqui e as inspeções (Anexo B) da Norma DNIT 010/2024. Vale todo mês; a medição só escolhe quais entram.', bts);
    if (S.listaErr) h += '<p class="sup-nota sup-falta">Não deu para ler o cadastro das OAEs (' + x.esc(S.listaErr) + '). <button type="button" class="btn small" data-s="oa-rele">Tentar de novo</button></p>';
    var cont = {}; FILS.forEach(function (f) { cont[f[0]] = os.filter(function (o) { return passa(f[0], o, resumoDe(o.k)); }).length; });
    h += '<div class="sup-chips sup-oa-fil" role="tablist" aria-label="Filtro das OAEs">' + FILS.map(function (f) { return '<button type="button" role="tab" data-s="oa-fil" data-v="' + f[0] + '" aria-selected="' + (S.fil === f[0]) + '">' + x.esc(filNome(f)) + ' (' + cont[f[0]] + ')</button>'; }).join('') + '</div>';
    var nInc = cont.inc;
    h += '<p class="sup-nota sup-oa-conta">' + os.length + ' OAEs no inventário · ' + (os.length - nInc) + ' com cadastro completo' + ' · ' + (nInc ? '<b class="sup-falta">' + nInc + ' com cadastro incompleto</b> (sem km ou ainda "Nova OAE": fora das contas, do volume e da medição até completar o ponto no diagrama)' : '0 com cadastro incompleto') + '.</p>';
    var ls = os.filter(function (o) { return passa(S.fil, o, resumoDe(o.k)); });
    var lin = ls.map(function (o) {
      var rs = resumoDe(o.k), ult = rs.insp[0], m = resMedidas(o, rs.cad), sge = rs.cad && rs.cad.resumo && rs.cad.resumo.sge ? rs.cad.resumo.sge : (/^\d{6}$/.test(o.codigo) ? o.codigo : '');
      var nt = ult && ult.resumo ? notaHtml(x, ult.resumo.nota) : o.nota != null ? notaHtml(x, o.nota) + '<small>do cadastro</small>' : notaHtml(x, '');
      var ins = ult && ult.resumo ? x.esc(dBr(ult.resumo.data)) + '<small>' + (ult.resumo.tipo === 'antiga' ? 'ficha antiga' : 'Norma 010/2024') + (rs.insp.length > 1 ? ' · ' + rs.insp.length + ' no total' : '') + '</small>' : '<em class="sup-falta">' + (carregada ? 'nenhuma' : '…') + '</em>';
      var cr = rs.cad && rs.cad.resumo && rs.cad.resumo.croqui ? '<span class="sup-sel ok">desenhado</span>' : '<span class="sup-sel cin">' + (carregada ? 'faltam números' : '…') + '</span>';
      var cod = sge ? x.esc(sge) : o.codigo ? '<span class="sup-cinza">' + x.esc(o.codigo) + '</span><small>sem SGE</small>' : '<em class="sup-falta">sem código</em>';   // v408 (O14): o código do ponto em cinza; laranja só quando não há nenhum
      return '<tr role="row" data-s="pg" data-v="oae:' + x.esc(o.k) + '" tabindex="0"><td role="cell" data-r="Código SGE">' + cod + '</td><td role="cell" data-r="OAE"><b>' + x.esc(o.nome) + '</b><small>' + x.esc(o.ct) + (o.codigo && !/^\d{6}$/.test(o.codigo) && sge ? ' · ' + x.esc(o.codigo) : '') + (o.inc ? ' · <span class="sup-falta">cadastro incompleto</span>' : '') + '</small></td>' +
        '<td role="cell" class="n" data-r="km">' + (o.km != null ? nBr(o.km, 2) : '—') + '</td><td role="cell" class="n" data-r="Ext. × larg. (m)">' + (m ? nBr(m.ext) + ' × ' + nBr(m.larg) : '—') + '</td><td role="cell" class="n" data-r="Área P09 (m²)">' + (m && !o.inc ? nBr(m.ext * m.larg) : '—') + '</td>' +
        '<td role="cell" data-r="Última nota">' + nt + '</td><td role="cell" data-r="Inspeção">' + ins + '</td><td role="cell" data-r="Croqui">' + cr + '</td></tr>';
    }).join('');
    h += '<div class="sup-tab sup-oa-lista sup-oa-cartoes"><table role="table" aria-label="OAEs"><thead role="rowgroup"><tr role="row"><th role="columnheader">Código SGE</th><th role="columnheader">OAE</th><th role="columnheader" class="n">km</th><th role="columnheader" class="n">Ext. × larg. (m)</th><th role="columnheader" class="n">Área P09 (m²)</th><th role="columnheader">Última nota</th><th role="columnheader">Inspeção</th><th role="columnheader">Croqui</th></tr></thead><tbody role="rowgroup">' +
      (lin || '<tr role="row"><td role="cell" colspan="8" class="sup-oa-vazio"><em class="sup-falta">Nenhuma OAE neste filtro.</em></td></tr>') + '</tbody></table></div>';   // v408 (O12): os papéis ARIA mantêm a tabela para o leitor de tela quando vira cartão
    if (!carregada && !S.listaErr) h += '<p class="sup-nota sup-cinza">Lendo o cadastro e as inspeções…</p>';
    else if (carregada && !S.lista.length) h += '<p class="sup-nota">Nenhuma OAE com cadastro no site ainda. ' + (x.api.pode() ? 'Comece por "Conferir a carga das pastas", que traz o que a equipe já fez.' : '') + '</p>';
    else h += '<p class="sup-nota sup-cinza">As que não têm inspeção nova mostram a nota do cadastro do site. A área do P09 usa a medida de campo; sem ela, a do croqui; sem ele, a do cadastro.</p>';
    return h;
  }

  // ---------------- a OAE aberta (Sup 41, à direita)
  function pagOae(x, k) {
    var o = acha(x, k);
    if (!o) return x.tit('OAE não encontrada', 'Esta OAE não está entre as do site (CT 424 e OAEs sem Proarte).') + '<button type="button" class="btn" data-s="pg" data-v="oaes">‹ OAEs</button>';
    carregaOae(x, k);
    var st = S.oae[k] || {}, cr = cadDe(k), cad = cr ? cr.dados : null, ins = inspsDe(k);
    var edita = S.ed && S.edOae === k, d = edita ? S.ed : cad || {};
    var i = d.ident || {}, m = medidas(o, d);
    var sub = [i.sge || (/^\d{6}$/.test(o.codigo) ? o.codigo : ''), 'BR-230/PA km ' + (o.km != null ? nBr(o.km, 2) : '—'), i.material || o.material, (d.tramos || []).length ? d.tramos.length + (d.tramos.length === 1 ? ' tramo' : ' tramos') : '', o.ct].filter(Boolean).map(x.esc).join(' · ');
    var h = '<div class="sup-oa-volta"><button type="button" class="btn small" data-s="pg" data-v="oaes">‹ OAEs</button></div>' + x.tit(i.nome || o.nome, sub, x.api.pode() && st.rows && !S.ed && !S.ie ? '<button type="button" class="btn primary" data-s="oa-inova">Nova inspeção</button>' : '');
    if (o.inc) h += '<p class="sup-nota sup-falta sup-oa-inc" role="note">Cadastro incompleto: ' + x.esc(o.inc) + '. Até completar o ponto no diagrama do contrato, esta OAE fica fora das contas, do volume e da medição.</p>';   // v408 (F14)
    if (st.erro) h += '<p class="sup-nota sup-falta">Não deu para ler esta OAE (' + x.esc(st.erro) + '). <button type="button" class="btn small" data-s="oa-rele-oae" data-v="' + x.esc(k) + '">Tentar de novo</button></p>';
    if (!st.rows) return h + (st.erro ? '' : '<p class="sup-nota sup-cinza">Lendo o cadastro e as inspeções…</p>');   // sem ler, não mostra cadastro vazio nem "Editar"
    var nf = ins.length, nfotos = ins[0] && ins[0].dados && ins[0].dados.fotos ? ins[0].dados.fotos.length : 0;
    var ABAS = [['cad', 'Cadastro (Anexo A)'], ['croqui', 'Croqui'], ['insp', 'Inspeções (' + nf + ')']];
    if (S.insp && !ins.some(function (r) { return r.id === S.insp; })) S.insp = '';
    h += '<nav class="sup-seg sup-oa-abas" aria-label="Partes da OAE">' + ABAS.map(function (a) { return '<button type="button" data-s="oa-aba" data-v="' + a[0] + '" aria-pressed="' + (S.aba === a[0]) + '">' + x.esc(a[1]) + '</button>'; }).join('') + '</nav>';
    var orfa = !!(S.ie && S.ieOae === k && !S.ieNova && !ins.some(function (r) { return r.id === S.ieId; }));
    if (orfa && S.aba !== 'insp') h += '<p class="sup-nota sup-falta" role="alert">A inspeção de ' + x.esc(dBr(S.ie.data)) + ' que você editava foi tirada por outra pessoa. O rascunho (com as marcações do croqui) continua com você: abra para salvar como uma inspeção nova, ou descarte. <button type="button" class="btn small" data-s="oa-aba" data-v="insp">Abrir o rascunho</button> <button type="button" class="btn small" data-s="oa-icancela">Descartar</button></p>';
    if (S.aba === 'croqui') return h + (orfa ? '' : abaCroqui(x, o, k, d, edita, cr));
    if (S.aba === 'insp') return h + (S.ie && S.ieOae === k && (S.ieNova || orfa) ? inspEd(x, o, k, orfa) : S.insp ? inspecao(x, o, k, ins.filter(function (r) { return r.id === S.insp; })[0]) : abaInsp(x, o, k, ins));
    return h + abaCad(x, o, k, d, edita, cr, ins, m, nfotos);
  }
  function campo(x, d, cam, rot, tp, edita, dica) {
    var bad = edita && S.edBad && S.edBad[cam] !== undefined, v = pega(d, cam), vt = bad ? S.edBad[cam] : tp === 'n' ? nBr(v, cam === 'croqui.apoios' || cam === 'croqui.pilares' || cam === 'croqui.vigas' ? 0 : 2) : tp === 'd' ? (edita ? (v || '') : dBr(v)) : (v == null ? '' : String(v));
    if (!edita) return '<div class="sup-f ro"><span>' + x.esc(rot) + '</span><b>' + (vt ? x.esc(vt) : '<em class="sup-falta">a preencher</em>') + '</b>' + (dica ? '<small class="sup-orig">' + dica + '</small>' : '') + '</div>';
    return '<div class="sup-f"><label for="oa-' + cam + '">' + x.esc(rot) + '</label><input type="' + (tp === 'd' ? 'date' : 'text') + '" id="oa-' + cam + '" data-oa="' + cam + '" data-oat="' + tp + '"' + (tp === 'n' ? ' inputmode="decimal"' : '') + (bad ? ' aria-invalid="true"' : '') + (S.grav ? ' disabled' : '') + ' value="' + x.esc(vt) + '">' + (dica ? '<small class="sup-orig">' + dica + '</small>' : '') + '</div>';
  }
  function barraEd(x, k, edita, cr) {
    if (!x.api.pode()) return '';
    if (!edita) return '<button type="button" class="btn small" data-s="oa-ed" data-v="' + x.esc(k) + '">Editar o cadastro</button>';
    return '<span class="sup-oa-edb"><button type="button" class="btn small primary" data-s="oa-salva" data-v="' + x.esc(k) + '"' + (S.grav ? ' disabled' : '') + '>' + (S.grav ? 'Salvando…' : 'Salvar') + '</button> <button type="button" class="btn small" data-s="oa-cancela"' + (S.grav ? ' disabled' : '') + '>Cancelar</button> <span class="sup-st" role="status">' + (S.edMsg ? x.esc(S.edMsg) : S.edSujo ? 'Mudanças não salvas' : '') + '</span></span>';
  }
  function abaCad(x, o, k, d, edita, cr, ins, m, nfotos) {
    var i = d.ident || {};
    var dica = function (cam) {
      if (cam === 'ident.ext' && pos(i.extCad) && pos(i.ext) && Math.abs(i.ext - i.extCad) > 0.05) return 'cadastro ' + nBr(i.extCad);
      if (cam === 'ident.larg' && pos(i.largCad) && pos(i.larg) && Math.abs(i.larg - i.largCad) > 0.05) return 'cadastro ' + nBr(i.largCad);
      return '';
    };
    var site = '<div class="sup-f ro"><span>km (site)</span><b>' + (o.km != null ? nBr(o.km, 2) : '—') + '</b><small class="sup-orig az">site</small></div>' +
      '<div class="sup-f ro"><span>Extensão × largura no cadastro do site (m)</span><b>' + (pos(o.ext) && pos(o.larg) ? nBr(o.ext) + ' × ' + nBr(o.larg) : '—') + '</b><small class="sup-orig az">site</small></div>';
    var ident = '<div class="sup-grid sup-oa-grid">' + site + IDENT.map(function (f) { return campo(x, d, f[0], f[1], f[2], edita, dica(f[0])); }).join('') + '</div>';
    var tab = function (nome, cols, l) {
      if (!edita && !l.length) return '<p class="sup-nota"><em class="sup-falta">Nada cadastrado.</em>' + (x.api.pode() ? ' Use "Editar o cadastro".' : '') + '</p>';
      return '<p class="sup-desliza">Deslize a tabela para o lado para ver todas as colunas.</p><div class="sup-tab sup-fix1"><table><thead><tr>' + cols.map(function (c) { return '<th>' + x.esc(c[1]) + '</th>'; }).join('') + (edita ? '<th></th>' : '') + '</tr></thead><tbody>' + l.map(function (r, j) {   /* v409 (M3): tramos e afins: aviso e 1ª coluna presa no celular */
        return '<tr>' + cols.map(function (c) { return '<td>' + (edita ? '<input type="text" data-oa="' + nome + '.' + j + '.' + c[0] + '" data-oat="t"' + (S.grav ? ' disabled' : '') + ' value="' + x.esc(r[c[0]] == null ? '' : r[c[0]]) + '" aria-label="' + x.esc(c[1]) + ' ' + (j + 1) + '">' : x.esc(r[c[0]] == null ? '' : r[c[0]])) + '</td>'; }).join('') +
          (edita ? '<td><button type="button" class="btn small" data-s="oa-tira" data-v="' + nome + '" data-i="' + j + '"' + (S.grav ? ' disabled' : '') + ' aria-label="Tirar a linha ' + (j + 1) + '">Tirar</button></td>' : '') + '</tr>';
      }).join('') + '</tbody></table></div>' + (edita ? '<button type="button" class="btn small" data-s="oa-mais" data-v="' + nome + '"' + (S.grav ? ' disabled' : '') + '>+ Linha</button>' : '');
    };
    var av = (d.avisos || []).length ? '<p class="sup-nota sup-falta">Da carga: ' + d.avisos.map(x.esc).join('; ') + '. Confira o croqui.</p>' : '';
    var esq = '<section class="sup-pcard"><div class="sup-oa-h"><b>Identificação</b>' + barraEd(x, k, edita, cr) + '</div>' + ident + av + '</section>' +
      '<section class="sup-pcard"><div class="sup-oa-h"><b>Tramos</b><small>' + (d.tramos || []).length + '</small></div>' + tab('tramos', TRAMO, d.tramos || []) + '</section>' +
      '<section class="sup-pcard"><div class="sup-oa-h"><b>Famílias de elementos</b><small>' + (d.elementos || []).length + '</small></div>' + tab('elementos', ELEM, d.elementos || []) + '</section>';
    var ult = ins[0];
    var dir = '<section class="sup-pcard"><div class="sup-oa-h"><b>Croqui</b><small>desenhado pelo site</small></div><div class="sup-oa-mini">' + croquiSvg(x, o, d, true) + '</div><div><button type="button" class="btn small" data-s="oa-aba" data-v="croqui">Abrir o croqui</button></div></section>' +
      '<section class="sup-pcard"><div class="sup-oa-h"><b>Inspeções</b><small>' + ins.length + '</small></div>' + (ins.length ? '<ul class="sup-oa-il">' + ins.slice(0, 4).map(function (r) {
        var s = r.dados || {};
        return '<li><button type="button" class="sup-oa-ib" data-s="oa-insp" data-v="' + x.esc(r.id) + '"><b>' + x.esc(dBr(s.data)) + '</b> · ' + (s.tipo === 'antiga' ? 'ficha antiga (só consulta)' : 'Rotineira · Norma 010/2024') + ' · ' + notaHtml(x, notaInsp(s)) + ' · ' + ((s.fotos || []).length) + ' fotos</button></li>';
      }).join('') + '</ul>' : '<p class="sup-nota"><em class="sup-falta">Nenhuma inspeção no site.</em></p>') + '</section>' +
      '<section class="sup-pcard"><div class="sup-oa-h"><b>Na medição</b><small>P09</small></div>' + p09(x, o, d, m) + '</section>';
    return '<div class="sup-oa-2"><div>' + esq + (edita ? '' : x.histHtml('sup_oae', k + '|cad', 'do cadastro')) + '</div><div>' + dir + '</div></div>';
  }
  function p09(x, o, d, m) {
    if (o && o.inc) return '<p class="sup-nota"><em class="sup-falta">Fora da medição enquanto o cadastro estiver incompleto (' + x.esc(o.inc) + '). As medidas continuam no cadastro, para consulta.</em></p>';   // v408 (O13)
    if (!m) return '<p class="sup-nota"><em class="sup-falta">Faltam a extensão e a largura.</em></p>';
    var a = m.ext * m.larg, h = '<p class="sup-oa-p09">Área: ' + nBr(m.ext) + ' × ' + nBr(m.larg) + ' = <b>' + nBr(a) + ' m²</b><small>' + x.esc(m.de) + '</small></p>';
    if (pos(o.ext) && pos(o.larg) && m.de !== 'cadastro do site') {
      var b = o.ext * o.larg;
      if (Math.abs(a - b) / b > 0.01) h += '<p class="sup-nota sup-falta">O cadastro do site diz ' + nBr(o.ext) + ' × ' + nBr(o.larg) + ' = ' + nBr(b) + ' m². Vale a medida de campo (decisão de 12/12/2026).</p>';
    }
    return h;
  }

  // ---------------- o croqui (Sup 43): a planta do QD-01 desenhada com os números do cadastro
  // v377 (Sup 46): cinco vistas (planta, vista inferior, elevação LE e LD, seção) com as partes que se tocam (cada uma com o nome:
  // VL-03 no vão 3, P13, VT-02, Encontro 1...) e as fotos da inspeção como um círculo com o número da figura e a ponta para onde a
  // câmera olhava. op = { vista, marca (partes tocáveis), pins, sel (nº da foto escolhida), parte ('el|vão' escolhida) }; sem op = o
  // desenho do cadastro, como na v376. As partes desenhadas ficam em op.partes (a lista do "Onde" e a posição das fotos).
  var VISTAS = [['planta', 'Planta (de cima)'], ['inferior', 'Vista inferior'], ['elev_le', 'Elevação LE'], ['elev_ld', 'Elevação LD'], ['secao', 'Seção']];
  var AZP = '#1E4E9C', LARP = '#C2410C';
  function geo(o, d) {
    var c = d.croqui || {}, i = d.ident || {};
    return { c: c, comp: pos(c.comp) ? c.comp : pos(i.ext) ? i.ext : o && o.ext, larg: pos(c.larg) ? c.larg : pos(i.larg) ? i.larg : o && o.larg,
      ap: Math.max(0, Math.min(40, Math.round(Number(c.apoios) || 0))), vg: Math.max(0, Math.min(12, Math.round(Number(c.vigas) || 0))), pl: Math.max(0, Math.min(8, Math.round(Number(c.pilares) || 0))) };
  }
  function dois(n) { return String(n).padStart(2, '0'); }
  function r1(v) { return Math.round(v * 10) / 10; }
  function apoiosX(ap, X0, X1) { var l = []; for (var j = 0; j < ap; j++) l.push(ap === 1 ? (X0 + X1) / 2 : X0 + 26 + j * (X1 - X0 - 52) / (ap - 1)); return l; }
  // os vãos: entre uma linha de apoio e a seguinte (vão n = entre VT-n e VT-n+1); sem as linhas, a ponte inteira é um vão só
  // a meia largura da linha de apoio (VT) cabe no espaço entre linhas (com 20 ou mais linhas o desenho afina, sem largura negativa)
  function meiaVt(XA) { return XA.length < 2 ? 16 : Math.max(2, Math.min(16, (XA[1] - XA[0]) * 0.3)); }
  function vaos(XA, X0, X1) { var l = [], m = meiaVt(XA); if (XA.length < 2) return [[1, X0 + 10, X1 - 10]]; for (var v = 1; v < XA.length; v++) l.push([v, XA[v - 1] + m, XA[v] - m]); return l; }
  function lugarTxt(l) {
    if (!l || !l.el) return '';
    var t = String(l.el);
    if (/^Junta E[12]$/.test(t)) t = 'Junta do Encontro ' + t.slice(-1); else if (/^Talude E[12]$/.test(t)) t = 'Talude do Encontro ' + t.slice(-1); else if (/^Coluna \d+$/.test(t)) t = 'Pilar (coluna ' + t.slice(7) + ' da linha)';
    return t + (l.vao ? ', vão ' + l.vao : '');
  }
  function vistaTxt(v) { var a = VISTAS.filter(function (z) { return z[0] === v; })[0]; return a ? a[1] : ''; }
  function chave(l) { return l.el + '|' + (l.vao || ''); }
  function parte(P, el, vao, x0, y0, w0, h0) { P.push({ el: el, vao: vao || null, x: r1(x0 + w0 / 2), y: r1(y0 + h0 / 2), r: [r1(x0), r1(y0), r1(w0), r1(h0)] }); }
  function camadaToque(x, P, op) {
    if (!op || !op.marca) return '';
    // v410 (Astra): a área de toque de cada parte tem pelo menos op.hit unidades (≈ 24 px no celular, conforme o zoom); as maiores
    // vão embaixo, assim a junta e a longarina estreitas ficam por cima e continuam tocáveis
    // v410 (2ª revisão do Astra): a área cresce no máximo um quarto do vão livre até a parte vizinha da mesma família (VL com VL,
    // VT com VT, P com P...), assim pelo menos metade do vão continua da parte de baixo (a pista entre as longarinas, a laje)
    // v410 (3ª revisão): cada lado tem o seu limite. Até a vizinha da mesma família, no máximo um quarto do vão livre (as duas juntas, metade); numa vizinha de outra
    // família que fica por baixo (maior), no máximo 10% da medida dela (a pista sobre a laje, na seção, quase não entra na laje).
    // O que um lado não pode crescer, o outro cresce (a junta encostada no encontro cresce para o lado da pista)
    var mh = op.hit || 0, fam = function (e) { return String(e).replace(/[\s-]*[A-Z]?\d+$/, ''); };
    var dentro = function (a, b) { return a.r[0] >= b.r[0] - 0.01 && a.r[1] >= b.r[1] - 0.01 && a.r[0] + a.r[2] <= b.r[0] + b.r[2] + 0.01 && a.r[1] + a.r[3] <= b.r[1] + b.r[3] + 0.01; };
    return '<g class="sup-oa-hit">' + P.map(function (p) {
      var nx = Math.max(0, mh - p.r[2]), ny = Math.max(0, mh - p.r[3]), L = nx, R = nx, T = ny, B = ny, ap = p.r[2] * p.r[3];
      if (nx || ny) P.forEach(function (q) {
        if (q === p || dentro(p, q) || dentro(q, p)) return;
        var mesma = fam(q.el) === fam(p.el); if (!mesma && q.r[2] * q.r[3] < ap) return;   // a menor fica por cima dela: não perde nada
        var sx = Math.min(p.r[0] + p.r[2], q.r[0] + q.r[2]) - Math.max(p.r[0], q.r[0]), sy = Math.min(p.r[1] + p.r[3], q.r[1] + q.r[3]) - Math.max(p.r[1], q.r[1]);
        if (sy > 0 && sx <= 0) {   // ao lado
          var lim = Math.max(0, mesma ? -sx / 4 : -sx + q.r[2] / 10);
          if (q.r[0] >= p.r[0] + p.r[2] - 0.01) R = Math.min(R, lim); else L = Math.min(L, lim);
        } else if (sx > 0 && sy <= 0) {   // em cima ou embaixo
          var lm = Math.max(0, mesma ? -sy / 4 : -sy + q.r[3] / 10);
          if (q.r[1] >= p.r[1] + p.r[3] - 0.01) B = Math.min(B, lm); else T = Math.min(T, lm);
        } else if (sx > 0 && sy > 0) {
          // v410 (4ª revisão): já se cruzam no desenho (a junta sobre o encontro, nas elevações). Se o que já cruza passa do que se
          // permite, não cresce mais para aquele lado. O lado é o eixo em que se cruzam menos
          var pcx = p.r[0] + p.r[2] / 2, qcx = q.r[0] + q.r[2] / 2, pcy = p.r[1] + p.r[3] / 2, qcy = q.r[1] + q.r[3] / 2;
          if (sx / Math.max(p.r[2], 0.01) <= sy / Math.max(p.r[3], 0.01)) { var lx = Math.max(0, mesma ? 0 : q.r[2] / 10 - sx); if (qcx >= pcx) R = Math.min(R, lx); else L = Math.min(L, lx); }
          else { var ly = Math.max(0, mesma ? 0 : q.r[3] / 10 - sy); if (qcy >= pcy) B = Math.min(B, ly); else T = Math.min(T, ly); }
        }
      });
      var reparte = function (n, a, b) { var x1 = Math.min(a, n / 2), x2 = Math.min(b, n - x1); return [Math.min(a, n - x2), x2]; };
      var hx = reparte(nx, L, R), hy = reparte(ny, T, B); L = hx[0]; R = hx[1]; T = hy[0]; B = hy[1];
      return { p: p, r: [r1(p.r[0] - L), r1(p.r[1] - T), r1(p.r[2] + L + R), r1(p.r[3] + T + B)], a: ap };
    }).sort(function (a, b) { return b.a - a.a; }).map(function (q) {
      var p = q.p, k = chave(p);
      return '<rect x="' + q.r[0] + '" y="' + q.r[1] + '" width="' + q.r[2] + '" height="' + q.r[3] + '" data-s="oa-cq-p" data-v="' + x.esc(k) + '"' + (op.parte === k ? ' class="on"' : '') + '><title>' + x.esc(lugarTxt(p)) + '</title></rect>';
    }).join('') + '</g>';
  }
  function camadaFotos(x, P, op) {
    if (!op || !op.pins) return '';
    // v410 (4ª e 5ª revisões): as setas ficam embaixo de todos os números e seguram o toque (sem ação): o toque na seta não atravessa
    // para a parte de baixo, que mudaria a foto de lugar
    var out = [], cham = [], setas = [], postos = [], K = op.k || 1, R = 11 * K;   // cham: as linhas de chamada, desenhadas antes (embaixo) de todos os números
    op.pins.forEach(function (q) {
      var l = q.lugar || q.sug; if (!l || l.vista !== op.vista) return;
      var pt = P.filter(function (p) { return p.el === l.el && (p.vao || null) === (l.vao || null); })[0];
      var cx = pt ? pt.x : Number(l.x), cy = pt ? pt.y : Number(l.y); if (!isFinite(cx) || !isFinite(cy)) return;
      // v379: K aumenta o pino (relatório). O pino que encostaria noutro já posto vai para o lado (o primeiro lugar livre ao redor) e
      // ganha uma linha fina até o lugar de verdade
      // v410 (3ª revisão): o número (e a ponta da seta) não sai do desenho; nas beiradas o lugar livre fica para dentro
      var a0 = semDir(l) ? null : (Number(l.ang) || 0) * Math.PI / 180, bx = op.box || [Infinity, Infinity], mg = R + 2 * K + 2;
      var cabe = function (px, py) { if (px < mg || py < mg || px > bx[0] - mg || py > bx[1] - mg) return false; if (a0 == null) return true; var tx = px + 30 * K * Math.cos(a0), ty = py + 30 * K * Math.sin(a0); return tx >= 2 && ty >= 2 && tx <= bx[0] - 2 && ty <= bx[1] - 2; };
      // v410 (5ª revisão): a seta também não pode sumir embaixo de outro número (nem a de um número já posto embaixo deste)
      var RR = R + 2 * K, pontos = function (px, py, an) { return an == null ? [] : [14, 22, 30].map(function (d) { return [px + d * K * Math.cos(an), py + d * K * Math.sin(an)]; }); };
      var d2 = function (a, b) { return Math.pow(a[0] - b[0], 2) + Math.pow(a[1] - b[1], 2); };
      // v410 (6ª revisão): uma seta também não pode cruzar a de outro número (as duas pontas se confundiriam). O triângulo é o mesmo
      // que se desenha embaixo; confere-se o eixo e os cantos de cada seta dentro do triângulo da outra
      var tri = function (px, py, an) { return an == null ? null : [[px + 10 * K * Math.cos(an + 0.55), py + 10 * K * Math.sin(an + 0.55)], [px + 30 * K * Math.cos(an), py + 30 * K * Math.sin(an)], [px + 10 * K * Math.cos(an - 0.55), py + 10 * K * Math.sin(an - 0.55)]]; };
      var amostra = function (px, py, an, t) { return an == null ? [] : [10, 14, 18, 22, 26, 30].map(function (d) { return [px + d * K * Math.cos(an), py + d * K * Math.sin(an)]; }).concat([t[0], t[2]]); };
      var dentroTri = function (q, t) {
        var s1 = (t[1][0] - t[0][0]) * (q[1] - t[0][1]) - (t[1][1] - t[0][1]) * (q[0] - t[0][0]), s2 = (t[2][0] - t[1][0]) * (q[1] - t[1][1]) - (t[2][1] - t[1][1]) * (q[0] - t[1][0]), s3 = (t[0][0] - t[2][0]) * (q[1] - t[2][1]) - (t[0][1] - t[2][1]) * (q[0] - t[2][0]);
        return (s1 >= 0 && s2 >= 0 && s3 >= 0) || (s1 <= 0 && s2 <= 0 && s3 <= 0);
      };
      var cruza = function (pa, ta, pb, tb) { return !!(ta && tb) && (pa.some(function (q) { return dentroTri(q, tb); }) || pb.some(function (q) { return dentroTri(q, ta); })); };
      var ox = cx, oy = cy, livre = function (px, py) {
        if (!cabe(px, py)) return false;
        var meus = pontos(px, py, a0), mt = tri(px, py, a0), ma = mt ? amostra(px, py, a0, mt) : [];
        return postos.every(function (z) {
          return d2(z, [px, py]) >= Math.pow(2 * R + 2 * K, 2) && meus.every(function (m) { return d2(m, z) > RR * RR; }) && z[2].every(function (m) { return d2(m, [px, py]) > RR * RR; }) &&
            !cruza(ma, mt, z[4], z[3]);
        });
      };
      // as voltas ao redor do lugar: círculos de 26 em 26 (× K), com 8, 16, 24... pontos (antes só as 8 direções de 45°)
      var achou = false;
      if (livre(ox, oy)) achou = true;
      for (var vz = 1; vz <= 9 && !achou; vz++) for (var j0 = 0; j0 < 8 * vz && !achou; j0++) {
        var an0 = j0 * 2 * Math.PI / (8 * vz), px = r1(ox + 26 * vz * K * Math.cos(an0)), py = r1(oy + 26 * vz * K * Math.sin(an0));
        if (livre(px, py)) { cx = px; cy = py; achou = true; }
      }
      if (!achou && isFinite(bx[0])) {   // sem lugar livre perto: dentro do desenho, com a seta, mesmo encostando noutro número
        var ax0 = mg, ax1 = bx[0] - mg, ay0 = mg, ay1 = bx[1] - mg;
        if (a0 != null) { var dx = 30 * K * Math.cos(a0), dy = 30 * K * Math.sin(a0); ax0 = Math.max(ax0, 2 - dx); ax1 = Math.min(ax1, bx[0] - 2 - dx); ay0 = Math.max(ay0, 2 - dy); ay1 = Math.min(ay1, bx[1] - 2 - dy); }
        cx = r1(Math.min(Math.max(cx, ax0), ax1)); cy = r1(Math.min(Math.max(cy, ay0), ay1));
      }
      var tf = tri(cx, cy, a0); postos.push([cx, cy, pontos(cx, cy, a0), tf, tf ? amostra(cx, cy, a0, tf) : []]);
      var sel = op.sel === q.n, sug = !q.lugar, cor = sel ? LARP : AZP, temDir = !semDir(l), a = (Number(l.ang) || 0) * Math.PI / 180;
      if (cx !== ox || cy !== oy) cham.push('<path d="M' + r1(ox) + ' ' + r1(oy) + 'L' + cx + ' ' + cy + '" stroke="' + cor + '" stroke-width="' + r1(1.2 * K) + '"/><circle cx="' + r1(ox) + '" cy="' + r1(oy) + '" r="' + r1(2.2 * K) + '" fill="' + cor + '"/>');
      var t = [cx + 30 * K * Math.cos(a), cy + 30 * K * Math.sin(a)], b1 = [cx + 10 * K * Math.cos(a + 0.55), cy + 10 * K * Math.sin(a + 0.55)], b2 = [cx + 10 * K * Math.cos(a - 0.55), cy + 10 * K * Math.sin(a - 0.55)];
      if (temDir) setas.push('<path data-n="' + q.n + '" d="M' + r1(b1[0]) + ' ' + r1(b1[1]) + 'L' + r1(t[0]) + ' ' + r1(t[1]) + 'L' + r1(b2[0]) + ' ' + r1(b2[1]) + 'Z" fill="' + cor + '"' + (sug ? ' opacity=".55"' : '') + '/>');
      out.push('<g class="sup-oa-pin' + (sel ? ' sel' : '') + '"' + (op.toca || op.marca ? ' data-s="oa-cq-sel" data-v="' + q.n + '"' : '') + '><title>Fig. ' + q.n + (sug ? ' (sugerido)' : '') + ' · ' + x.esc(lugarTxt(l)) + '</title>' +
        '<circle cx="' + cx + '" cy="' + cy + '" r="' + r1(11 * K) + '" fill="' + (sug ? '#fff' : cor) + '" stroke="' + cor + '" stroke-width="' + r1(2 * K) + '"' + (sug ? ' stroke-dasharray="3 2"' : '') + '/>' +
        '<text x="' + cx + '" y="' + r1(cy + 3.8 * K) + '" text-anchor="middle" font-size="' + r1(10.5 * K) + '" font-weight="800" fill="' + (sug ? cor : '#fff') + '">' + q.n + '</text></g>');
    });
    return (cham.length ? '<g class="sup-oa-cham">' + cham.join('') + '</g>' : '') + (setas.length ? '<g class="sup-oa-setas">' + setas.join('') + '</g>' : '') + out.join('');
  }
  function moldura(x, o, d, titulo, w, h) {
    var i = d.ident || {}, e = x.esc;
    return ['<defs><pattern id="oaq" width="10" height="10" patternUnits="userSpaceOnUse"><path d="M10 0H0V10" fill="none" stroke="#D9DEE5" stroke-width=".6"/></pattern></defs>',
      '<rect width="' + w + '" height="' + h + '" fill="url(#oaq)"/><rect x="1" y="1" width="' + (w - 2) + '" height="' + (h - 2) + '" fill="none" stroke="#111" stroke-width="2"/>',
      '<rect x="1" y="1" width="' + (w - 2) + '" height="34" fill="#fff" stroke="#111" stroke-width="1.5"/><text x="' + (w / 2) + '" y="24" text-anchor="middle" font-size="16" font-weight="700">' + e(String(i.nome || o.nome).toUpperCase()) + '   km: ' + (o.km != null ? nBr(o.km, 2) : '—') + (titulo ? '   ·   ' + e(titulo) : '') + '</text>'].join('');
  }
  function croquiSvg(x, o, d, mini, op) {
    if (op && (op.vista === 'elev_le' || op.vista === 'elev_ld')) return elevSvg(x, o, d, op);
    if (op && op.vista === 'secao') return secaoSvg(x, o, d, op);
    var G = geo(o, d), c = G.c, i = d.ident || {}, w = 860, h = 520, e = x.esc, inv = !!(op && op.vista === 'inferior');
    var comp = G.comp, larg = G.larg, ap = G.ap, vg = G.vg, pl = G.pl;
    var falta = []; if (!c.apoios) falta.push('linhas de apoio'); if (!c.vigas) falta.push('longarinas'); if (!c.pilares) falta.push('pilares por linha');
    var s = ['<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + w + ' ' + h + '" class="sup-oa-svg" role="img" aria-label="Croqui cadastral (' + (inv ? 'vista inferior' : 'planta') + ') de ' + e(i.nome || o.nome) + '" font-family="Arial, Helvetica, sans-serif">',
      moldura(x, o, d, inv ? 'VISTA INFERIOR' : '', w, h)];
    if (c.de || c.para) s.push('<g font-size="12" font-weight="700"><rect x="30" y="50" width="150" height="22" fill="#fff" stroke="#111"/><text x="105" y="65" text-anchor="middle">← ' + e(String(c.de || '').toUpperCase()) + '</text>' +
      '<rect x="' + (w - 180) + '" y="50" width="150" height="22" fill="#fff" stroke="#111"/><text x="' + (w - 105) + '" y="65" text-anchor="middle">' + e(String(c.para || '').toUpperCase()) + ' →</text></g>');
    [[70, c.c1], [w - 250, c.c2]].forEach(function (p) { if (p[1] && (p[1][0] || p[1][1])) s.push('<g font-size="11.5"><rect x="' + p[0] + '" y="84" width="180" height="38" fill="#fff" stroke="#111"/><text x="' + (p[0] + 8) + '" y="99">S: ' + e(p[1][0] || '') + '</text><text x="' + (p[0] + 8) + '" y="116">W: ' + e(p[1][1] || '') + '</text></g>'); });
    var X0 = 110, X1 = w - 100, Y0 = 175, Y1 = 345, fy = function (y) { return inv ? Y0 + Y1 - y : y; };
    var XA = apoiosX(ap, X0, X1), P = [];
    s.push('<rect x="' + X0 + '" y="' + Y0 + '" width="' + (X1 - X0) + '" height="' + (Y1 - Y0) + '" fill="#fff" stroke="#111" stroke-width="2.4"/>');
    var j, k, y, xx, VY = [];
    for (j = 0; j < vg; j++) { y = r1(fy(vg === 1 ? (Y0 + Y1) / 2 : Y0 + 14 + j * (Y1 - Y0 - 28) / (vg - 1))); VY.push(y); s.push('<rect x="' + (X0 + 6) + '" y="' + (y - 5) + '" width="' + (X1 - X0 - 12) + '" height="10" fill="#E5E7EB" stroke="#6B7280" stroke-width=".7"/><text x="' + (X0 - 28) + '" y="' + (y + 4) + '" text-anchor="end" font-size="11">VL-' + dois(j + 1) + '</text>'); }
    var PIL = [];
    var mv = r1(meiaVt(XA)), mp = r1(Math.min(12, mv * 0.75));
    for (j = 0; j < ap; j++) {
      xx = r1(XA[j]);
      s.push('<rect x="' + r1(xx - mv) + '" y="' + (Y0 + 4) + '" width="' + r1(2 * mv) + '" height="' + (Y1 - Y0 - 8) + '" fill="#CBD0D6" stroke="#6B7280" stroke-width=".7" opacity=".85"/><text x="' + xx + '" y="' + (Y0 - 8) + '" text-anchor="start" font-size="10.5" transform="rotate(-90 ' + xx + ' ' + (Y0 - 8) + ')">VT-' + dois(j + 1) + '</text>');
      for (k = 0; k < pl; k++) { y = r1(fy(pl === 1 ? (Y0 + Y1) / 2 : Y0 + 14 + k * (Y1 - Y0 - 28) / (pl - 1))); PIL.push([j * pl + k + 1, xx, y]); s.push('<rect x="' + r1(xx - mp) + '" y="' + (y - 9) + '" width="' + r1(2 * mp) + '" height="18" fill="#fff" stroke="#111"/><text x="' + xx + '" y="' + (y + 4) + '" text-anchor="middle" font-size="' + (mp < 10 ? 7 : 10) + '">P' + (j * pl + k + 1) + '</text>'); }
    }
    var ym = (Y0 + Y1) / 2;
    s.push('<text x="' + (X0 - 12) + '" y="' + ym + '" font-size="10.5" transform="rotate(-90 ' + (X0 - 12) + ' ' + ym + ')" text-anchor="middle">ENCONTRO 1</text><text x="' + (X1 + 16) + '" y="' + ym + '" font-size="10.5" transform="rotate(90 ' + (X1 + 16) + ' ' + ym + ')" text-anchor="middle">ENCONTRO 2</text>');
    if (comp) s.push('<path d="M' + (X0 + 20) + ' ' + (Y1 + 22) + 'H' + (X1 - 20) + 'M' + (X0 + 20) + ' ' + (Y1 + 16) + 'v12M' + (X1 - 20) + ' ' + (Y1 + 16) + 'v12" stroke="#111"/><text x="' + (w / 2) + '" y="' + (Y1 + 18) + '" text-anchor="middle" font-size="12">' + nBr(comp) + ' m</text>');
    if (larg) s.push('<path d="M' + (X1 + 50) + ' ' + Y0 + 'V' + Y1 + 'M' + (X1 + 44) + ' ' + Y0 + 'h12M' + (X1 + 44) + ' ' + Y1 + 'h12" stroke="#111"/><text x="' + (X1 + 64) + '" y="' + ym + '" font-size="12" transform="rotate(90 ' + (X1 + 64) + ' ' + ym + ')" text-anchor="middle">' + nBr(larg) + ' m</text>');
    s.push('<text x="' + (X0 - 40) + '" y="' + (Y0 - 10) + '" font-size="11">' + (inv ? 'LD' : 'LE') + '</text><text x="' + (X0 - 40) + '" y="' + (Y1 + 18) + '" font-size="11">' + (inv ? 'LE' : 'LD') + '</text>');
    var ob1 = comp && larg ? 'Comprimento ' + nBr(comp) + ' m; largura ' + nBr(larg) + ' m' + (pos(o.ext) && pos(o.larg) ? ' (cadastro do site: ' + nBr(o.ext) + ' × ' + nBr(o.larg) + ').' : '.') : 'Faltam o comprimento e a largura.';
    var ob2 = 'Desenho do site a partir do cadastro: ' + (ap ? ap + ' linhas de apoio, ' : '') + (vg ? vg + ' longarinas, ' : '') + (pl ? pl + ' pilares por linha.' : '');
    s.push('<g font-size="11.5"><rect x="60" y="' + (h - 92) + '" width="250" height="76" fill="#fff" stroke="#111"/><text x="185" y="' + (h - 77) + '" text-anchor="middle" font-weight="700">INFORMAÇÕES</text>' +
      '<text x="70" y="' + (h - 60) + '">Data do levantamento: ' + e(dBr(c.data) || '—') + '</text>' + (op && op.exporta ? '' : '<text x="70" y="' + (h - 44) + '">Precisão do GPS: 3 m</text>') + '<text x="70" y="' + (h - 28) + '">Rotineira:   ·   Cadastral: X</text>' +
      '<rect x="330" y="' + (h - 92) + '" width="' + (w - 390) + '" height="76" fill="#fff" stroke="#111"/><text x="' + (330 + (w - 390) / 2) + '" y="' + (h - 77) + '" text-anchor="middle" font-weight="700">OBSERVAÇÕES</text>' +
      '<text x="340" y="' + (h - 60) + '">' + e(ob1) + '</text><text x="340" y="' + (h - 44) + '">' + e(ob2.replace(/, $/, '.')) + '</text>' +
      (falta.length ? '<text x="340" y="' + (h - 28) + '" fill="#B45309">Faltam: ' + e(falta.join(', ')) + '.</text>' : (op && op.exporta ? '' : '<text x="340" y="' + (h - 28) + '">Muda o número e o desenho acompanha.</text>')) + '</g>');
    if (op) {
      // as partes, da maior para a menor (a de cima ganha o toque)
      parte(P, 'Talude E1', null, 24, Y0 - 10, X0 - 60, Y1 - Y0 + 20); parte(P, 'Talude E2', null, X1 + 36, Y0 - 10, w - 24 - X1 - 36, Y1 - Y0 + 20);
      parte(P, 'Encontro 1', null, X0 - 34, Y0, 32, Y1 - Y0); parte(P, 'Encontro 2', null, X1 + 2, Y0, 32, Y1 - Y0);
      vaos(XA, X0, X1).forEach(function (v) {
        parte(P, inv ? 'Laje' : 'Pista', v[0], v[1], Y0 + 3, v[2] - v[1], Y1 - Y0 - 6);
        if (!inv) { parte(P, 'Guarda-corpo LE', v[0], v[1], Y0 - 8, v[2] - v[1], 12); parte(P, 'Guarda-corpo LD', v[0], v[1], Y1 - 4, v[2] - v[1], 12); }
        VY.forEach(function (yy, n) { parte(P, 'VL-' + dois(n + 1), v[0], v[1], yy - 6, v[2] - v[1], 12); });
      });
      XA.forEach(function (xa, n) { parte(P, 'VT-' + dois(n + 1), null, xa - mv, Y0 + 4, 2 * mv, Y1 - Y0 - 8); });
      PIL.forEach(function (p) { parte(P, 'P' + p[0], null, p[1] - mp, p[2] - 9, 2 * mp, 18); });
      parte(P, 'Junta E1', null, X0 + 1, Y0, 8, Y1 - Y0); parte(P, 'Junta E2', null, X1 - 9, Y0, 8, Y1 - Y0);
      op.box = [w, h]; s.push(camadaToque(x, P, op), camadaNc(x, P, op), camadaFotos(x, P, op)); op.partes = P;
    }
    s.push('</svg>');
    return s.join('');
  }
  // elevação: o lado esquerdo (LE, o Encontro 1 à esquerda) ou o direito (LD, espelhado: o Encontro 2 à esquerda)
  function elevSvg(x, o, d, op) {
    var G = geo(o, d), c = G.c, i = d.ident || {}, w = 860, h = 520, e = x.esc, ld = op.vista === 'elev_ld';
    var X0 = 110, X1 = w - 100, YT = 196, YB = 220, YG = 400, ap = G.ap, pl = G.pl, XA = apoiosX(ap, X0, X1), P = [];
    var fx = function (v) { return r1(ld ? X0 + X1 - v : v); }, rx = function (x0, w0) { return ld ? X0 + X1 - x0 - w0 : x0; };
    var pts = function (l) { return l.map(function (p) { return fx(p[0]) + ',' + p[1]; }).join(' '); };
    var s = ['<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + w + ' ' + h + '" class="sup-oa-svg" role="img" aria-label="Croqui (elevação ' + (ld ? 'LD' : 'LE') + ') de ' + e(i.nome || o.nome) + '" font-family="Arial, Helvetica, sans-serif">',
      moldura(x, o, d, 'ELEVAÇÃO ' + (ld ? 'LD' : 'LE'), w, h)];
    var esq = ld ? c.para : c.de, dir = ld ? c.de : c.para;
    if (esq || dir) s.push('<g font-size="12" font-weight="700"><rect x="30" y="50" width="150" height="22" fill="#fff" stroke="#111"/><text x="105" y="65" text-anchor="middle">← ' + e(String(esq || '').toUpperCase()) + '</text>' +
      '<rect x="' + (w - 180) + '" y="50" width="150" height="22" fill="#fff" stroke="#111"/><text x="' + (w - 105) + '" y="65" text-anchor="middle">' + e(String(dir || '').toUpperCase()) + ' →</text></g>');
    s.push('<path d="M24 300L' + (X0 - 10) + ' 300L' + (X0 + 60) + ' ' + YG + 'L' + (X1 - 60) + ' ' + YG + 'L' + (X1 + 10) + ' 300L' + (w - 24) + ' 300" fill="none" stroke="#8B6F47" stroke-width="2"/>');
    s.push('<polygon points="' + pts([[X0 - 34, YT], [X0 + 8, YT], [X0 + 8, 330], [X0 - 34, 300]]) + '" fill="#E5E7EB" stroke="#111"/><polygon points="' + pts([[X1 - 8, YT], [X1 + 34, YT], [X1 + 34, 300], [X1 - 8, 330]]) + '" fill="#E5E7EB" stroke="#111"/>');
    s.push('<rect x="' + X0 + '" y="' + YT + '" width="' + (X1 - X0) + '" height="' + (YB - YT) + '" fill="#E5E7EB" stroke="#111" stroke-width="1.6"/>');
    s.push('<path d="M' + X0 + ' ' + (YT - 14) + 'H' + X1 + '" stroke="#111" stroke-width="1.4"/>');
    for (var gx = X0; gx <= X1; gx += 30) s.push('<path d="M' + gx + ' ' + (YT - 14) + 'V' + YT + '" stroke="#111" stroke-width=".8"/>');
    s.push('<text x="' + fx(X0 - 14) + '" y="' + (YT - 26) + '" text-anchor="middle" font-size="10.5">E1</text><text x="' + fx(X1 + 14) + '" y="' + (YT - 26) + '" text-anchor="middle" font-size="10.5">E2</text>');
    var mt = r1(Math.min(22, meiaVt(XA) * 1.375)), mc = r1(Math.min(9, mt * 0.4));
    for (var j = 1; j < ap - 1; j++) {
      var xx = fx(XA[j]), np = pl ? (ld ? j * pl + pl : j * pl + 1) : 0;
      s.push('<rect x="' + r1(xx - mt) + '" y="' + YB + '" width="' + r1(2 * mt) + '" height="12" fill="#CBD0D6" stroke="#111"/><rect x="' + r1(xx - mc) + '" y="' + (YB + 12) + '" width="' + r1(2 * mc) + '" height="' + (YG - YB - 12) + '" fill="#fff" stroke="#111"/>' +
        '<text x="' + xx + '" y="' + (YG + 16) + '" text-anchor="middle" font-size="10">' + (np ? 'P' + np : 'VT-' + dois(j + 1)) + '</text>');
    }
    vaos(XA, X0, X1).forEach(function (v) { s.push('<text x="' + fx((v[1] + v[2]) / 2) + '" y="' + (YB + 14) + '" text-anchor="middle" font-size="10" fill="#6B7280">vão ' + v[0] + '</text>'); });
    s.push('<text x="' + (w / 2) + '" y="' + (h - 40) + '" text-anchor="middle" font-size="11.5" fill="#374151">Elevação ' + (ld ? 'do lado direito (LD), vista de fora: o Encontro 2 fica à esquerda' : 'do lado esquerdo (LE), vista de fora: o Encontro 1 fica à esquerda') + '. Desenho esquemático, a partir do cadastro.</text>');
    parte(P, 'Talude E1', null, rx(24, X0 - 24), 270, X0 - 24, 90); parte(P, 'Talude E2', null, rx(X1, w - 24 - X1), 270, w - 24 - X1, 90);
    parte(P, 'Encontro 1', null, rx(X0 - 34, 42), YT, 42, 134); parte(P, 'Encontro 2', null, rx(X1 - 8, 42), YT, 42, 134);
    vaos(XA, X0, X1).forEach(function (v) {
      parte(P, 'Laje', v[0], rx(v[1], v[2] - v[1]), YT, v[2] - v[1], YB - YT);
      parte(P, 'Guarda-corpo ' + (ld ? 'LD' : 'LE'), v[0], rx(v[1], v[2] - v[1]), YT - 18, v[2] - v[1], 16);
    });
    for (j = 1; j < ap - 1; j++) {
      parte(P, 'VT-' + dois(j + 1), null, rx(XA[j] - mt, 2 * mt), YB, 2 * mt, 12);
      if (pl) parte(P, 'P' + (ld ? j * pl + pl : j * pl + 1), null, rx(XA[j] - mc, 2 * mc), YB + 12, 2 * mc, YG - YB - 12);
    }
    parte(P, 'Junta E1', null, rx(X0 + 1, 8), YT - 4, 8, YB - YT + 8); parte(P, 'Junta E2', null, rx(X1 - 9, 8), YT - 4, 8, YB - YT + 8);
    op.box = [w, h]; s.push(camadaToque(x, P, op), camadaNc(x, P, op), camadaFotos(x, P, op), '</svg>'); op.partes = P;
    return s.join('');
  }
  // seção transversal típica: o LE à esquerda, as longarinas na ordem do cadastro, a travessa e as colunas de uma linha de apoio
  function secaoSvg(x, o, d, op) {
    var G = geo(o, d), i = d.ident || {}, w = 860, h = 520, e = x.esc, vg = G.vg, pl = G.pl, XL = 230, XR = 630, P = [], j, xv;
    var s = ['<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + w + ' ' + h + '" class="sup-oa-svg" role="img" aria-label="Croqui (seção transversal) de ' + e(i.nome || o.nome) + '" font-family="Arial, Helvetica, sans-serif">',
      moldura(x, o, d, 'SEÇÃO TRANSVERSAL', w, h)];
    s.push('<text x="' + (XL - 40) + '" y="168" font-size="12" font-weight="700">LE</text><text x="' + (XR + 24) + '" y="168" font-size="12" font-weight="700">LD</text>');
    s.push('<rect x="' + XL + '" y="168" width="' + (XR - XL) + '" height="10" fill="#9CA3AF" stroke="#111" stroke-width=".8"/><rect x="' + XL + '" y="178" width="' + (XR - XL) + '" height="22" fill="#E5E7EB" stroke="#111" stroke-width="1.4"/>');
    s.push('<rect x="' + (XL - 4) + '" y="140" width="10" height="28" fill="#fff" stroke="#111"/><rect x="' + (XR - 6) + '" y="140" width="10" height="28" fill="#fff" stroke="#111"/>');
    var XV = []; for (j = 0; j < vg; j++) XV.push(r1(vg === 1 ? (XL + XR) / 2 : XL + 40 + j * (XR - XL - 80) / (vg - 1)));
    XV.forEach(function (xx, n) { s.push('<path d="M' + (xx - 14) + ' 200h28v5h-11v50h11v5h-28v-5h11v-50h-11z" fill="#CBD0D6" stroke="#111" stroke-width=".8"/><text x="' + xx + '" y="278" text-anchor="middle" font-size="10">VL-' + dois(n + 1) + '</text>'); });
    s.push('<rect x="' + (XL + 20) + '" y="290" width="' + (XR - XL - 40) + '" height="20" fill="#CBD0D6" stroke="#111"/>');
    var XP = []; for (j = 0; j < pl; j++) XP.push(r1(pl === 1 ? (XL + XR) / 2 : XL + 60 + j * (XR - XL - 120) / (pl - 1)));
    XP.forEach(function (xx, n) { s.push('<rect x="' + (xx - 10) + '" y="310" width="20" height="100" fill="#fff" stroke="#111"/><text x="' + xx + '" y="426" text-anchor="middle" font-size="10">coluna ' + (n + 1) + '</text>'); });
    s.push('<path d="M150 410H710" stroke="#8B6F47" stroke-width="2"/>');
    if (pos(G.larg)) s.push('<path d="M' + XL + ' 122H' + XR + 'M' + XL + ' 116v12M' + XR + ' 116v12" stroke="#111"/><text x="' + ((XL + XR) / 2) + '" y="114" text-anchor="middle" font-size="12">' + nBr(G.larg) + ' m</text>');
    s.push('<text x="' + (w / 2) + '" y="' + (h - 40) + '" text-anchor="middle" font-size="11.5" fill="#374151">Seção típica (vale para todos os vãos), vista de quem vai para ' + e(String(G.c.para || 'o fim da ponte')) + '. Desenho esquemático, a partir do cadastro.</text>');
    parte(P, 'Pista', null, XL, 166, XR - XL, 12); parte(P, 'Laje', null, XL, 178, XR - XL, 22);
    parte(P, 'Guarda-corpo LE', null, XL - 8, 136, 18, 34); parte(P, 'Guarda-corpo LD', null, XR - 10, 136, 18, 34);
    XV.forEach(function (xx, n) { parte(P, 'VL-' + dois(n + 1), null, xx - 14, 200, 28, 62); });
    parte(P, 'Travessa', null, XL + 20, 290, XR - XL - 40, 20);
    XP.forEach(function (xx, n) { parte(P, 'Coluna ' + (n + 1), null, xx - 10, 310, 20, 100); });
    op.box = [w, h]; s.push(camadaToque(x, P, op), camadaNc(x, P, op), camadaFotos(x, P, op), '</svg>'); op.partes = P;
    return s.join('');
  }
  // o lugar sugerido pela legenda da equipe ("Fig. 17 - PILAR - P13", "VIGA - VL-03, vão 3"): só quando ela diz a peça
  function sugere(leg, d) {
    var L = String(leg || ''), U = L.toUpperCase(), G = geo(null, d || {}), m, cat = ((/^FIG\.?\s*\d+\s*[-–]\s*([^-–]+?)\s*[-–]/i.exec(L) || [])[1] || '').toUpperCase();
    var vao = (m = /V[ÃA]O\s*(\d{1,2})/.exec(U)) ? Number(m[1]) : null, nv = Math.max(1, G.ap - 1);
    if (vao && (vao < 1 || vao > nv)) vao = null;
    if ((m = /\bVL-?\s?(\d{1,2})\b/.exec(U)) && Number(m[1]) >= 1 && Number(m[1]) <= G.vg && vao) return { vista: 'inferior', el: 'VL-' + dois(Number(m[1])), vao: vao, ang: null };
    if ((m = /\bVT-?\s?(\d{1,2})\b/.exec(U)) && Number(m[1]) >= 1 && Number(m[1]) <= G.ap) return { vista: 'inferior', el: 'VT-' + dois(Number(m[1])), vao: null, ang: null };
    if ((m = /\bP\s?(\d{1,3})\b/.exec(U)) && /PILAR|TRAVESSA|COLUNA/.test(cat + ' ' + U) && Number(m[1]) >= 1 && Number(m[1]) <= G.ap * G.pl) return { vista: 'inferior', el: 'P' + Number(m[1]), vao: null, ang: null };
    if ((m = /ENCONTRO\s*([12])\b/.exec(U) || /\bE([12])\b/.exec(L))) {
      var n = m[1] || m[2], qual = cat || U;   // sem a categoria entre traços, vale o texto da legenda
      if (/JUNTA/.test(qual)) return { vista: 'planta', el: 'Junta E' + n, vao: null, ang: null };
      if (/TALUDE|ATERRO/.test(qual)) return { vista: 'planta', el: 'Talude E' + n, vao: null, ang: null };
      return { vista: 'planta', el: 'Encontro ' + n, vao: null, ang: null };
    }
    if (vao && /LAJE/.test(cat)) return { vista: 'inferior', el: 'Laje', vao: vao, ang: null };
    if (vao && /PAVIMENTO|PISTA/.test(cat)) return { vista: 'planta', el: 'Pista', vao: vao, ang: null };
    return null;
  }
  // para onde a câmera olhava, em palavras (a ponta da seta): 0° = para a direita do desenho
  // sem direção definida (sugestão ou marcação nova): a seta só aparece depois de girar
  function semDir(l) { return !l || l.ang === null || l.ang === undefined || l.ang === ''; }
  function olhaTxt(l, c) {
    if (!l) return '';
    if (semDir(l)) return 'Direção a confirmar (gire a seta)';
    var a = ((Math.round(Number(l.ang) || 0) % 360) + 360) % 360, de = c.de || 'o início da ponte', pa = c.para || 'o fim da ponte', D;
    if (l.vista === 'planta' || l.vista === 'inferior') { D = { 0: 'para ' + pa, 180: 'para ' + de }; D[l.vista === 'inferior' ? 90 : 270] = 'para o lado esquerdo (LE)'; D[l.vista === 'inferior' ? 270 : 90] = 'para o lado direito (LD)'; }
    else if (l.vista === 'elev_ld') D = { 0: 'para ' + de, 180: 'para ' + pa, 90: 'para baixo', 270: 'para cima' };
    else if (l.vista === 'elev_le') D = { 0: 'para ' + pa, 180: 'para ' + de, 90: 'para baixo', 270: 'para cima' };
    else D = { 0: 'para o LD', 180: 'para o LE', 90: 'para baixo', 270: 'para cima' };
    if (D[a]) return D[a];
    var a1 = Math.floor(a / 90) * 90, a2 = (a1 + 90) % 360;
    return D[a1] + ' e ' + String(D[a2]).replace(/^para /, '');
  }
  function parNumeros(x, k, d, edita, cr) {
    return '<div class="sup-oa-h"><b>Os números que desenham</b>' + barraEd(x, k, edita, cr) + '</div><div class="sup-grid sup-oa-grid2">' +
      CROQ.map(function (f) { return campo(x, d, f[0], f[1], f[2], edita); }).join('') +
      (edita ? ['c1', 'c2'].map(function (p, n) { return ['0', '1'].map(function (q) { return campo(x, d, 'croqui.' + p + '.' + q, 'Cabeceira ' + (n + 1) + ' · ' + (q === '0' ? 'S (latitude)' : 'W (longitude)'), 't', true); }).join(''); }).join('')
        : ['c1', 'c2'].map(function (p, n) { var c = (d.croqui || {})[p]; return '<div class="sup-f ro"><span>Cabeceira ' + (n + 1) + '</span><b>' + (c && (c[0] || c[1]) ? 'S ' + x.esc(c[0] || '') + ' · W ' + x.esc(c[1] || '') : '<em class="sup-falta">a preencher</em>') + '</b></div>'; }).join('')) +
      '</div><p class="sup-nota sup-cinza">Pontes fora do padrão (arco, estaiada, curva) continuam com o croqui da equipe, enviado como anexo.' +
      ((d.croquis || []).length ? ' Croquis da equipe: ' + d.croquis.map(function (c) { return x.esc(dBr(c.data) || 'sem data') + ' (' + x.esc(c.fonte || '') + ')'; }).join(', ') + '.' : '') + '</p>';
  }
  // v377 (Sup 46): o croqui da OAE com as fotos da inspeção. Toque numa parte e escolha a foto (ou o contrário); o número da figura
  // entra no desenho e a seta gira pelo botão. As marcações são um rascunho da inspeção (S.ie) até "Salvar as marcações".
  function abaCroqui(x, o, k, d, edita, cr) {
    if (edita) return '<div class="sup-oa-cq"><section class="sup-pcard sup-oa-par">' + parNumeros(x, k, d, edita, cr) + '</section><section class="sup-pcard sup-oa-desenho"><div class="sup-oa-h"><b>Croqui cadastral · planta</b><small>QD-01</small></div>' + croquiSvg(x, o, d, false) + '</section></div>';
    var ns = inspsDe(k).filter(function (r) { return r.dados && r.dados.tipo !== 'antiga'; }), C = S.cq, emIe = !!(S.ie && S.ieOae === k && !S.ieNova);
    if (emIe) C.insp = S.ieId;
    if (!ns.some(function (r) { return r.id === C.insp; })) C.insp = ns[0] ? ns[0].id : '';
    var r = ns.filter(function (z) { return z.id === C.insp; })[0] || null, s = r ? (emIe ? S.ie : r.dados) : null;
    var pode = x.api.pode() && !!r && !(S.ie && S.ieNova) && !S.ed;
    if (r) carregaFotos(x, k);
    var arr = fotosDe(k), fotos = s ? (s.fotos || []) : [];
    if (C.sel != null && !fotos.some(function (f) { return f.n === C.sel; })) C.sel = null;
    var pins = fotos.map(function (f) { return { n: f.n, lugar: f.lugar || null, sug: f.lugar ? null : sugere(f.legenda, d) }; });
    var cel = !!(window.matchMedia && window.matchMedia('(max-width: 700px)').matches);   // v410 (O9): no celular o pino e o número saem 1,5 vez maiores
    var Z = ZOOM.indexOf(C.zoom) >= 0 ? C.zoom : 1, zi = ZOOM.indexOf(Z);
    var ncs = ncsDe(x, o), op = { vista: C.vista, marca: pode, toca: !!r, pins: pins, sel: C.sel, parte: C.parte, ncs: ncs, k: cel ? 1.5 : 1, hit: Math.min(30, 24 * 860 / ((cqLargUsada = cqLarg() || (cel ? 340 : 600)) * Z)) }, svg = croquiSvg(x, o, d, false, op);   // v381: os losangos das NCs
    C.partes = op.partes || [];
    if (pode) cqVigia(x);   // v410 (3ª revisão): com a largura nova do quadro (tela cheia, girar o aparelho), as áreas de toque se refazem
    var vis = '<nav class="sup-seg sup-oa-vis" aria-label="Vista do croqui">' + VISTAS.map(function (v) { return '<button type="button" data-s="oa-cq-vista" data-v="' + v[0] + '" aria-pressed="' + (C.vista === v[0]) + '">' + x.esc(v[1]) + '</button>'; }).join('') + '</nav>';
    var selI = ns.length > 1 ? '<label class="sup-oa-cqi">Inspeção <select data-oa="cq:insp"' + (emIe && S.ieSujo ? ' disabled' : '') + '>' + ns.map(function (z) { return '<option value="' + x.esc(z.id) + '"' + (z.id === C.insp ? ' selected' : '') + '>' + x.esc(dBr(z.dados.data)) + '</option>'; }).join('') + '</select></label>' : '';
    var leg = r ? '<div class="sup-oa-leg"><span><svg width="18" height="18" aria-hidden="true"><circle cx="9" cy="9" r="8" fill="' + AZP + '"/></svg>foto da inspeção (nº = Fig.)</span><span><svg width="18" height="18" aria-hidden="true"><circle cx="9" cy="9" r="8" fill="' + LARP + '"/></svg>a foto escolhida</span>' +
      '<span><svg width="18" height="18" aria-hidden="true"><circle cx="9" cy="9" r="7.5" fill="#fff" stroke="' + AZP + '" stroke-width="1.6" stroke-dasharray="3 2"/></svg>lugar sugerido pela legenda (confirme)</span><span>a ponta mostra para onde a câmera olhava</span>' +
      (ncs.length ? '<span><svg width="18" height="18" aria-hidden="true"><path d="M9 1L17 9L9 17L1 9Z" fill="#C62828"/></svg>não conformidade (azul: em correção)</span>' : '') + '</div>' : '';
    var barra = emIe ? '<div class="sup-oa-ieb"><button type="button" class="btn small primary" data-s="oa-isalva"' + (S.grav || !S.ieSujo ? ' disabled' : '') + '>' + (S.grav ? 'Salvando…' : 'Salvar as marcações') + '</button> <button type="button" class="btn small" data-s="oa-icancela"' + (S.grav ? ' disabled' : '') + '>Descartar</button> <span class="sup-st" role="status">' + x.esc(S.ieMsg || (S.ieSujo ? 'Marcações não salvas' : '')) + '</span></div>' : '';
    var tit = r ? 'Croqui · inspeção de ' + dBr(s.data) : 'Croqui cadastral';
    /* v410 (O9, O10, F13): ampliar (100% a 400%, o desenho rola de lado com o dedo), tela cheia e, no celular e na tela cheia, a faixa
       das fotos logo abaixo do desenho, com a foto escolhida e os botões de marcar à mão (antes ficavam lá embaixo, longe do desenho) */
    var zb = '<div class="sup-oa-zb" role="group" aria-label="Tamanho do croqui"><button type="button" class="btn small" data-s="oa-cq-zoom" data-v="-1" aria-label="Diminuir o croqui"' + (zi === 0 ? ' disabled' : '') + '>−</button>' +
      '<span class="sup-oa-zv">' + Math.round(Z * 100) + '%</span><button type="button" class="btn small" data-s="oa-cq-zoom" data-v="1" aria-label="Ampliar o croqui"' + (zi === ZOOM.length - 1 ? ' disabled' : '') + '>+</button>' +
      '<button type="button" class="btn small" data-s="oa-cq-zoom" data-v="0"' + (Z === 1 ? ' disabled' : '') + '>Ajustar</button>' +
      '<button type="button" class="btn small sup-oa-zch" data-s="oa-cq-cheia" aria-pressed="' + !!C.cheia + '"' + (C.cheia ? ' data-esc-fecha="1"' : '') + '>' + (C.cheia ? 'Sair da tela cheia' : 'Tela cheia') + '</button></div>';
    var tira = '', linha = '';
    if (r) {
      tira = fotos.length ? '<div class="sup-oa-tira" data-k="' + x.esc(k + '|' + C.insp) + '" role="group" aria-label="Fotos desta inspeção">' + fotos.map(function (z) {
        var id = fidDe(z, arr), p = pins.filter(function (q) { return q.n === z.n; })[0] || {}, st = z.lugar ? 'ok' : p.sug ? 'az' : 'lar';
        var tt = z.lugar ? lugarTxt(z.lugar) : p.sug ? 'sugerido: ' + lugarTxt(p.sug) : 'sem lugar';
        return '<button type="button" class="sup-oa-tb" data-s="oa-cq-sel" data-v="' + z.n + '" aria-pressed="' + (C.sel === z.n) + '" aria-label="Fig. ' + z.n + ' · ' + x.esc(tt) + '">' + (id ? '<span class="nc-ft" data-foto="' + x.esc(id) + '"><img alt=""></span>' : '<span class="nc-ft sem"></span>') +
          '<span class="sup-oa-tbn"><i class="sup-oa-tbd ' + st + '" aria-hidden="true"></i>Fig. ' + z.n + '</span></button>';
      }).join('') + '</div>' : '';
      var fS = fotos.filter(function (z) { return z.n === C.sel; })[0], tst, tac = '';
      if (fS) {
        var lS = fS.lugar || null, sgS = lS ? null : sugere(fS.legenda, d);
        tst = '<b>Fig. ' + fS.n + '</b> · ' + (lS ? x.esc(lugarTxt(lS)) + (lS.vista !== C.vista ? ' (na ' + x.esc(vistaTxt(lS.vista).toLowerCase()) + ')' : '') : sgS ? 'sugerido: ' + x.esc(lugarTxt(sgS)) : 'sem lugar') +
          (pode ? (C.recem === fS.n ? '. Marcada.' : '. Toque no lugar dela no desenho.') : '');
        var vv2 = {}, opt2 = (C.partes || []).filter(function (p) { var kk = chave(p); if (vv2[kk]) return false; vv2[kk] = 1; return true; })
          .map(function (p) { return '<option value="' + x.esc(chave(p)) + '"' + (lS && lS.vista === C.vista && chave(lS) === chave(p) ? ' selected' : '') + '>' + x.esc(lugarTxt(p)) + '</option>'; }).join('');
        if (pode) tac = '<select class="sup-oa-tsel" data-oa="cq:onde" aria-label="Lugar da Fig. ' + fS.n + ' na ' + x.esc(vistaTxt(C.vista).toLowerCase()) + '"' + (S.grav ? ' disabled' : '') + '><option value="">' + (lS && lS.vista === C.vista ? '' : 'ou escolha a parte') + '</option>' + opt2 + '</select>' + (sgS ? '<button type="button" class="btn small" data-s="oa-cq-conf"' + (S.grav ? ' disabled' : '') + '>Confirmar o sugerido</button>' : '') +
          (lS ? '<button type="button" class="btn small" data-s="oa-cq-gira" data-v="45"' + (S.grav ? ' disabled' : '') + '>' + (semDir(lS) ? 'Pôr a seta' : 'Girar a seta ↻') + '</button>' : '') +
          '<button type="button" class="btn small" data-s="oa-cq-fim">' + (C.recem === fS.n ? 'Próxima foto' : 'Soltar a foto') + '</button>';
      } else if (C.parte && pode) { var pq = C.parte.split('|'); tst = 'Você tocou em <b>' + x.esc(lugarTxt({ el: pq[0], vao: pq[1] ? Number(pq[1]) : null })) + '</b>. Agora toque na foto.'; tac = '<button type="button" class="btn small" data-s="oa-cq-solta">Cancelar</button>'; }
      else tst = fotos.length ? (pode ? 'Toque na foto e depois no lugar do croqui.' : 'Toque numa foto para ver onde ela fica.') : 'Esta inspeção não tem fotos.';
      linha = '<div class="sup-oa-tl"><p class="sup-oa-tst" role="status">' + tst + '</p>' + (tac ? '<div class="sup-oa-tac">' + tac + '</div>' : '') + '</div>';
    }
    var esq = '<section class="sup-pcard sup-oa-desenho sup-oa-cqd' + (C.cheia ? ' sup-oa-cheia' : '') + '" data-k="' + x.esc(k + '|' + C.insp) + '"' + (C.cheia ? ' role="dialog" aria-modal="true" data-esc-proprio="1" aria-label="' + x.esc(tit) + ' em tela cheia"' : '') + '><div class="sup-oa-h"><b>' + x.esc(tit) + '</b><small>' + (pode ? 'toque numa parte da ponte' : r ? (x.api.pode() ? 'salve a outra edição para marcar' : 'só consulta') : 'as fotos entram pela inspeção na Norma 010/2024') + '</small>' + selI + '</div>' +
      vis + zb + '<div class="sup-oa-svgw' + (Z > 1 ? ' sup-oa-zoom' : '') + '" data-k="' + x.esc(k + '|' + C.insp + '|' + C.vista) + '"><div class="sup-oa-svgz sup-oa-z' + Math.round(Z * 100) + '">' + svg + '</div></div>' +
      (tira || linha || barra ? '<div class="sup-oa-tw">' + tira + linha + barra + '</div>' : '') + leg + ncLista(x, ncs, k) + '</section>';
    var dir = r ? painelFoto(x, o, k, d, s, fotos, pins, op, arr) : '<section class="sup-pcard"><p class="sup-nota">Esta OAE ainda não tem inspeção na Norma 010/2024 no site. ' + (x.api.pode() ? 'Comece por "Nova inspeção"; as fotos dela entram aqui.' : '') + '</p></section>';
    return '<div class="sup-oa-cq2"><div>' + esq + '</div><div>' + dir + '<details class="sup-pcard sup-oa-numd"' + (!r ? ' open' : '') + '><summary>Os números que desenham</summary>' + parNumeros(x, k, d, false, cr) + '</details></div></div>';
  }
  var ZOOM = [1, 1.5, 2, 3, 4];
  // v410 (O10): a foto escolhida fica à vista: o desenho volta para a tela (quando a escolha veio da lista lá embaixo) e, ampliado,
  // rola até o pino dela
  // v410 (2ª revisão): a largura útil do quadro do desenho, para a área de toque mínima em px de verdade (0 antes do 1º desenho)
  var cqLargUsada = 0;
  var cqRO = null, cqROel = null, cqROn = 0;
  function cqVigia(x) {
    if (typeof ResizeObserver === 'undefined') return;
    setTimeout(function () {
      var w = document.querySelector('.sup-pg .sup-oa-svgw'); if (!w || w === cqROel) return;
      if (cqRO) cqRO.disconnect(); cqROel = w; cqROn = 0;
      cqRO = new ResizeObserver(function () {
        var l = cqLarg(); if (!l || !cqLargUsada || Math.abs(l - cqLargUsada) <= cqLargUsada * 0.08 || !w.isConnected || S.grav || cqROn > 3) return;
        // o redesenho mede de novo (cqLargUsada = a largura de agora): não volta a disparar. O foco volta ao mesmo botão
        var fa = document.activeElement, fs = fa && fa.getAttribute && fa !== document.body ? (fa.getAttribute('data-s') ? '[data-s="' + fa.getAttribute('data-s') + '"]' : fa.getAttribute('data-oa') ? '[data-oa="' + fa.getAttribute('data-oa') + '"]' : '') : '';
        if (fs && fa.hasAttribute('data-v')) fs += '[data-v="' + String(fa.getAttribute('data-v')).replace(/["\\]/g, '\\$&') + '"]';
        if (fs) fs = fa.tagName.toLowerCase() + fs;   // o pino do desenho (um <g>) tem o mesmo data-s da foto na lista: só o botão
        var fz = fs ? (fa.closest('.sup-oa-tw') ? '.sup-oa-tw' : fa.closest('.sup-oa-cq2') && !fa.closest('.sup-oa-cqd') ? '.sup-oa-cq2 > div + div' : '') : '';   // as mesmas zonas do clique
        cqROn++; x.redesenha();
        if (fs) refoca(fs, fz);
      });
      cqRO.observe(w);
    }, 0);
  }
  function cqLarg() {
    var w = document.querySelector('.sup-pg .sup-oa-svgw'); if (!w) return 0;
    var st = getComputedStyle(w); return Math.max(0, w.clientWidth - parseFloat(st.paddingLeft || 0) - parseFloat(st.paddingRight || 0));
  }
  function cqVeSel(longe) {
    var w = document.querySelector('.sup-pg .sup-oa-svgw'); if (!w) return;
    var cheia = w.closest('.sup-oa-cheia'), ti = document.querySelector('.sup-pg .sup-oa-tira'), tb = ti && ti.querySelector('.sup-oa-tb[aria-pressed="true"]');
    if (tb && ti.getClientRects().length) { var tr = ti.getBoundingClientRect(), br = tb.getBoundingClientRect(); if (br.left < tr.left || br.right > tr.right) ti.scrollLeft += (br.left + br.width / 2) - (tr.left + ti.clientWidth / 2); }   // a foto escolhida à vista na faixa
    if (longe && !cheia) {
      var pg = w.closest('.sup-pg'), r = w.getBoundingClientRect(), pr = pg ? pg.getBoundingClientRect() : { top: 0, bottom: window.innerHeight };
      if (r.top < pr.top - 1 || r.top > pr.bottom - 120) (document.querySelector('.sup-pg .sup-oa-zb') || w).scrollIntoView({ block: 'start' });
    }
    var c = w.querySelector('.sup-oa-pin.sel circle'); if (!c) return;
    var q = c.getBoundingClientRect(), wr = w.getBoundingClientRect();
    if (w.scrollWidth > w.clientWidth + 1) w.scrollLeft += (q.left + q.width / 2) - (wr.left + w.clientWidth / 2);
    if (cheia && cheia.scrollHeight > cheia.clientHeight + 1) {
      var lim = cqLimites(cheia);
      if (q.top < lim[0] + 4 || q.bottom > lim[1] - 4) cheia.scrollTop += (q.top + q.height / 2) - (lim[0] + lim[1]) / 2;
    } else if (!cheia) {
      // v410 (2ª revisão): fora da tela cheia, o pedaço da página que se vê (sem a barra de cima nem a de baixo do app)
      var pg2 = w.closest('.sup-pg'), p2 = pg2 ? pg2.getBoundingClientRect() : { top: 0, bottom: window.innerHeight }, t2 = Math.max(0, p2.top), b2 = Math.min(window.innerHeight, p2.bottom);
      [].forEach.call(document.querySelectorAll('.pgnav, .topbar, .pt-faixa, #ctBar'), function (z) { var zr = z.getBoundingClientRect(); if (!zr.height || getComputedStyle(z).position !== 'fixed') return; if (zr.top > window.innerHeight / 2) b2 = Math.min(b2, zr.top); else t2 = Math.max(t2, zr.bottom); });
      var q2 = c.getBoundingClientRect();
      if (b2 - t2 > 60 && (q2.top < t2 + 8 || q2.bottom > b2 - 8)) {
        var dy = (q2.top + q2.height / 2) - (t2 + b2) / 2, sc = pg2 && pg2.scrollHeight > pg2.clientHeight + 1 && /(auto|scroll)/.test(getComputedStyle(pg2).overflowY) ? pg2 : null;
        if (sc) sc.scrollTop += dy; else window.scrollBy(0, dy);
      }
    }
  }
  // o pedaço da tela cheia em que o desenho aparece: entre a barra de tamanho (presa no alto) e a faixa (presa embaixo)
  function cqLimites(cheia) {
    var cr = cheia.getBoundingClientRect(), zb = cheia.querySelector('.sup-oa-zb'), tw = cheia.querySelector('.sup-oa-tw');
    var t = zb ? Math.max(cr.top, zb.getBoundingClientRect().bottom) : cr.top, b = tw ? Math.min(cr.bottom, tw.getBoundingClientRect().top) : cr.bottom;
    return b - t > 40 ? [t, b] : [cr.top, cr.bottom];
  }
  // o ponto do desenho no meio do que se vê (frações da largura e da altura), para ampliar sem perder o lugar
  function cqMeio() {
    var w = document.querySelector('.sup-pg .sup-oa-svgw'), z = w && w.querySelector('.sup-oa-svgz'); if (!z) return null;
    var cheia = w.closest('.sup-oa-cheia'), wr = w.getBoundingClientRect(), zr = z.getBoundingClientRect(), vx = wr.left + w.clientWidth / 2, vy;
    if (cheia) { var lim = cqLimites(cheia); vy = (Math.max(lim[0], zr.top) + Math.min(lim[1], zr.bottom)) / 2; }
    else { var pg = w.closest('.sup-pg'), pr = pg ? pg.getBoundingClientRect() : { top: 0, bottom: window.innerHeight }; vy = (Math.max(pr.top, 0, zr.top) + Math.min(pr.bottom, window.innerHeight, zr.bottom)) / 2; }   // v410 (2ª revisão): só o que cabe na janela
    return { fx: (vx - zr.left) / zr.width, fy: (vy - zr.top) / zr.height, vx: vx, vy: vy };
  }
  function cqPoeMeio(m) {
    var w = document.querySelector('.sup-pg .sup-oa-svgw'), z = w && w.querySelector('.sup-oa-svgz'); if (!z || !m) return;
    var zr = z.getBoundingClientRect(); w.scrollLeft += (zr.left + m.fx * zr.width) - m.vx;
    var rol = w.closest('.sup-oa-cheia') || w.closest('.sup-pg'); zr = z.getBoundingClientRect();
    var dy = (zr.top + m.fy * zr.height) - m.vy;
    // v410 (2ª revisão): no computador quem rola é a janela, não a .sup-pg
    if (rol && (rol.classList.contains('sup-oa-cheia') || (rol.scrollHeight > rol.clientHeight + 1 && /(auto|scroll)/.test(getComputedStyle(rol).overflowY)))) rol.scrollTop += dy;
    else window.scrollBy(0, dy);
  }
  function legPartes(leg) {
    var m = /^(?:Fig\.?|Foto)\s*(\d+)\s*[-–]\s*([^-–]+?)\s*[-–]\s*(.*)$/i.exec(String(leg || ''));   // v398 (O2): a ficha antiga escreve "Foto 01 -"
    return m ? { cat: m[2], tx: m[3] } : { cat: '', tx: String(leg || '').replace(/^(?:Fig\.?|Foto)\s*\d+\s*[-–]?\s*/i, '') };
  }
  function painelFoto(x, o, k, d, s, fotos, pins, op, arr) {
    var C = S.cq, pode = op.marca, c = d.croqui || {}, h = '', f = fotos.filter(function (z) { return z.n === C.sel; })[0];
    if (f) {
      var fid = fidDe(f, arr), l = f.lugar || null, sg = l ? null : sugere(f.legenda, d), ll = l || sg, lp = legPartes(f.legenda), vv = {};
      var opts = (C.partes || []).filter(function (p) { var kk = chave(p); if (vv[kk]) return false; vv[kk] = 1; return true; })
        .map(function (p) { return '<option value="' + x.esc(chave(p)) + '"' + (l && l.vista === C.vista && chave(l) === chave(p) ? ' selected' : '') + '>' + x.esc(lugarTxt(p)) + '</option>'; }).join('');
      var entre = ll && ll.vao && /^(VL-|Laje|Pista|Guarda)/.test(ll.el) && geo(o, d).ap >= 2 ? ' (entre VT-' + dois(ll.vao) + ' e VT-' + dois(ll.vao + 1) + ')' : '';
      h += '<section class="sup-pcard sup-oa-fsel"><div class="sup-oa-fsel-t">' + (fid ? '<button type="button" class="sup-oa-fbig" data-s="oa-fver" data-v="' + x.esc(fid) + '" aria-label="Ver a Fig. ' + f.n + ' na Galeria"><span class="nc-ft" data-foto="' + x.esc(fid) + '"><img alt=""></span></button>' : '<span class="nc-ft sem sup-oa-fbig" title="Esta foto não está na Galeria do site"></span>') +
        '<div><b>Fig. ' + f.n + (lp.cat ? ' · ' + x.esc(lp.cat) : '') + '</b><small>' + x.esc(lp.tx) + '</small>' +
        '<div class="sup-f ro"><span>Onde</span><b>' + (ll ? x.esc(lugarTxt(ll) + entre) + '<small class="sup-orig">' + x.esc(vistaTxt(ll.vista)) + (sg ? ' · sugerido pela legenda' : '') + '</small>' : '<em class="sup-falta">sem lugar no croqui</em>') + '</b></div>' +
        (ll ? '<div class="sup-f ro"><span>Para onde olha</span><b>' + x.esc(olhaTxt(ll, c)) + '</b></div>' : '') + '</div></div>';
      if (pode) h += '<div class="sup-f"><label for="oa-cq-onde">' + (l ? 'Mudar o lugar' : 'Lugar') + ' na ' + x.esc(vistaTxt(C.vista).toLowerCase()) + '</label><select id="oa-cq-onde" data-oa="cq:onde"' + (S.grav ? ' disabled' : '') + '><option value="">' + (l && l.vista === C.vista ? '' : 'escolha a parte (ou toque no desenho)') + '</option>' + opts + '</select></div>' +
        '<div class="sup-oa-fbt">' + (sg ? '<button type="button" class="btn small" data-s="oa-cq-conf"' + (S.grav ? ' disabled' : '') + '>Confirmar o lugar sugerido</button>' : '') +
        (l ? '<button type="button" class="btn small" data-s="oa-cq-gira" data-v="-45"' + (S.grav ? ' disabled' : '') + ' aria-label="Girar a seta para a esquerda">↺</button><button type="button" class="btn small" data-s="oa-cq-gira" data-v="45"' + (S.grav ? ' disabled' : '') + '>' + (semDir(l) ? 'Pôr a seta' : 'Girar a seta ↻') + '</button><button type="button" class="btn small" data-s="oa-cq-tira"' + (S.grav ? ' disabled' : '') + '>Tirar do croqui</button>' : '') +
        (l && l.vista !== C.vista ? '<button type="button" class="btn small" data-s="oa-cq-vista" data-v="' + x.esc(l.vista) + '">Ir para a ' + x.esc(vistaTxt(l.vista).toLowerCase()) + '</button>' : '') +
        '<button type="button" class="btn small" data-s="oa-cq-fim">' + (C.recem === f.n ? 'Pronto, próxima foto' : 'Escolher outra foto') + '</button></div>' +
        (C.recem === f.n ? '<p class="sup-nota" role="status">Marcada. Gire a seta se quiser; o próximo toque noutra parte do desenho começa a próxima foto.</p>' : '');
      h += '</section>';
    } else if (C.parte && pode) {
      var pp = C.parte.split('|');
      h += '<section class="sup-pcard"><p class="sup-nota" role="status">Você tocou em <b>' + x.esc(lugarTxt({ el: pp[0], vao: pp[1] ? Number(pp[1]) : null })) + '</b>. Agora escolha a foto na lista abaixo. <button type="button" class="btn small" data-s="oa-cq-solta">Trocar</button></p></section>';
    } else h += '<section class="sup-pcard"><p class="sup-nota">' + (pode ? 'Toque numa parte do desenho e escolha a foto, ou escolha a foto e depois a parte. O número da figura entra sozinho; a seta gira pelo botão.' : 'Escolha uma foto para ver onde ela fica.') + '</p></section>';
    var nNo = fotos.filter(function (z) { return z.lugar; }).length, nSug = pins.filter(function (p) { return p.sug; }).length, st = S.fp[k] || {};
    h += '<section class="sup-pcard"><div class="sup-oa-h"><b>Fotos desta inspeção</b><small>' + fotos.length + ' · ' + nNo + ' no croqui' + (nSug ? ' · ' + nSug + ' sugeridas' : '') + '</small>' +
      (pode && nSug ? '<button type="button" class="btn small" data-s="oa-cq-confall"' + (S.grav ? ' disabled' : '') + '>Confirmar as ' + nSug + ' sugeridas</button>' : '') + '</div>' +
      (fotos.length ? '<ul class="sup-oa-fl">' + fotos.map(function (z) {
        var id = fidDe(z, arr), p = pins.filter(function (q) { return q.n === z.n; })[0] || {};
        var pill = z.lugar ? '<span class="sup-sel ok">' + x.esc(lugarTxt(z.lugar)) + '</span>' : p.sug ? '<span class="sup-sel az">sugerido: ' + x.esc(lugarTxt(p.sug)) + '</span>' : '<span class="sup-sel lar">sem lugar</span>';
        return '<li><button type="button" class="sup-oa-fi" data-s="oa-cq-sel" data-v="' + z.n + '" aria-pressed="' + (C.sel === z.n) + '">' + (id ? '<span class="nc-ft" data-foto="' + x.esc(id) + '"><img alt=""></span>' : '<span class="nc-ft sem"></span>') +
          '<span class="sup-oa-fit"><b>Fig. ' + z.n + '</b> · ' + x.esc(curta(z.legenda)) + '</span>' + pill + '</button></li>';
      }).join('') + '</ul>' : '<p class="sup-nota"><em class="sup-falta">Esta inspeção não tem fotos.</em>' + (x.api.pode() ? ' Elas entram pela aba Fotos da inspeção ("Editar a inspeção").' : '') + '</p>') +
      (st.lendo ? '<p class="sup-nota sup-cinza">Lendo as fotos da Galeria…</p>' : st.erro ? '<p class="sup-nota sup-falta">Não deu para ler as fotos da Galeria (' + x.esc(st.erro) + '). <button type="button" class="btn small" data-s="oa-frele">Tentar de novo</button></p>' : st.sem ? '<p class="sup-nota sup-cinza">As miniaturas vêm da Galeria da equipe, que este acesso não vê.</p>' : '') + '</section>';
    return h;
  }

  // ---------------- as inspeções (Sup 42): a lista, uma aberta e, desde a v377, o editor (no computador e no celular)
  var REG = ['Superestrutura', 'Mesoestrutura', 'Infraestrutura'];
  var EC = ['4 - Bom', '3 - Razoável', '2 - Ruim', '1 - Severo'];
  var NAO_EST = /PAVIMENTO|CAL[CÇ]ADA|PASSEIO|JUNTA|ATERRO|TALUDE|GUARDA|BARREIRA|DEFENSA|DRENAGEM|PINGADEIRA|SINALIZA|ILUMINA|PLACA/i;
  // Anexo C da Norma 010/2024: a nota final é a menor das famílias com função estrutural. Nas 25 inspeções da equipe (out/2026)
  // ela nunca passa de 4 (com todas as notas 5, a final é 4): o site faz igual (conferido nas 25 em 12/12/2026)
  function notaFinal(notas) {
    var l = (notas || []).filter(function (n) { return n && String(n.familia || '').trim() && !NAO_EST.test(n.familia) && notaN(n.nota); }).map(function (n) { return notaN(n.nota); });
    return l.length ? Math.min(4, Math.min.apply(null, l)) : null;
  }
  function dLoc(em) { var t = new Date(em); return isFinite(t.getTime()) ? t.getFullYear() + '-' + dois(t.getMonth() + 1) + '-' + dois(t.getDate()) : ''; }
  function hLoc(em) { var t = new Date(em); return isFinite(t.getTime()) ? dois(t.getHours()) + 'h' + dois(t.getMinutes()) : ''; }
  // a foto da Galeria de uma foto da inspeção: a ligada (fid) ou, nas da carga, pelo nome do arquivo ("… 16h02 (2).jpg" = a 2ª com esse nome)
  function nomeBase(a) {
    var s0 = String(a || ''), i = s0.lastIndexOf(' · '); if (i >= 0) s0 = s0.slice(i + 3);
    var m = /^(.*?)(?: \((\d+)\))?(\.jpe?g)$/i.exec(s0);
    return m ? { nome: (m[1] + m[3]).toLowerCase(), i: m[2] ? Number(m[2]) : 1 } : { nome: s0.toLowerCase(), i: 1 };
  }
  function fidAuto(f, arr) {
    if (!f || !arr || !f.arquivo) return null;
    var b = nomeBase(f.arquivo), l = arr.filter(function (z) { return String(z.nome || '').toLowerCase() === b.nome; }).sort(function (p, q) { return p.em < q.em ? -1 : p.em > q.em ? 1 : 0; });
    var z = l[b.i - 1];   // as apagadas ficam na lista para não mudar a posição; se a escolhida foi apagada, fica sem foto
    return z && !z.del ? z.id : null;
  }
  function fidDe(f, arr) {
    if (f && f.fid !== undefined && f.fid !== null) { if (!f.fid) return null; return fotoApagada(f) ? null : f.fid; }
    return fidAuto(f, arr && S.vista ? fotosTodas(S.vista) || arr : arr);
  }
  // a foto ligada foi apagada da Galeria: o vínculo fica guardado, mas não se abre
  function fotoApagada(f) { var all = f && f.fid && S.vista ? fotosTodas(S.vista) : null, z = all ? all.filter(function (q) { return q.id === f.fid; })[0] : null; return !!(z && z.del); }
  function curta(leg) { var t = legPartes(leg); t = (t.cat ? t.cat + ' – ' : '') + t.tx; return t.length > 64 ? t.slice(0, 62) + '…' : t; }
  function carregaFotos(x, k, forca) {   // v399 (O7): forca = "Atualizar fotos" (lê a Galeria agora, não a cópia de 5 min)
    var f = S.fp[k]; if (f && (f.lendo || (!forca && (f.arr || f.erro) && Date.now() - (f.em || 0) < 300000))) return;
    var o = acha(x, k); if (!o || !x.api.oaeFotos) { S.fp[k] = { arr: [], sem: true }; return; }
    var se = S.ses; S.fp[k] = { lendo: true };
    Promise.resolve().then(function () { return x.api.oaeFotos(o.cid, o.pid, !!forca); }).then(function (l) { if (se !== S.ses) return; S.fp[k] = l == null ? { arr: [], sem: true, em: Date.now() } : { arr: l, em: Date.now() }; ligaFids(k); }, function (e) { if (se === S.ses) S.fp[k] = { erro: x.erroTxt(e), em: Date.now() }; })
      .then(function () { if (se !== S.ses) return; if (podeRedesenhar()) x.redesenha(); else depoisDoCampo(x, se); });
  }
  // (Astra, v399) a leitura terminou com alguém digitando: redesenha quando o campo perder o foco (antes ficava "Lendo…")
  function depoisDoCampo(x, se) {
    if (S.fpAdiado) return; S.fpAdiado = true;
    document.addEventListener('focusout', function vai() {
      setTimeout(function () {
        if (!podeRedesenhar()) return;   // foi para outro campo: espera o próximo
        document.removeEventListener('focusout', vai); S.fpAdiado = false;
        if (se === S.ses) x.redesenha();
      }, 0);
    });
  }
  function fotosDe(k) { var f = S.fp[k]; return f && f.arr ? f.arr.filter(function (z) { return !z.del; }) : null; }
  function fotosTodas(k) { var f = S.fp[k]; return f && f.arr ? f.arr : null; }
  // as leituras que chegam depois não redesenham por cima do cadastro em edição nem de um campo da inspeção com o cursor
  function podeRedesenhar() { if (S.ed) return false; var a = document.activeElement; return !(S.ie && a && /^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName)); }
  function ligaFids(k) { if (!S.ie || S.ieOae !== k) return; var arr = fotosTodas(k); if (!arr) return; (S.ie.fotos || []).forEach(function (f) { if (f.fid === undefined || f.fid === null) { var id = fidAuto(f, arr); if (id) f.fid = id; } }); }
  function abaInsp(x, o, k, ins) {
    var nova = '';   /* v409 (M6): "Nova inspeção" fica só no alto da OAE (era repetido aqui: dois azuis) */
    if (!ins.length) return nova + '<p class="sup-nota"><em class="sup-falta">Nenhuma inspeção desta OAE no site.</em></p>';
    var TH = ['Data', 'Tipo', 'Nota', 'Danos', 'Fotos', 'No croqui', 'De onde veio'];
    return nova + '<div class="sup-tab sup-oa-cartoes sup-oa-c2"><table role="table" aria-label="Inspeções"><thead role="rowgroup"><tr role="row">' + TH.map(function (c, j) { return '<th role="columnheader"' + (j >= 3 && j <= 5 ? ' class="n"' : '') + '>' + c + '</th>'; }).join('') + '</tr></thead><tbody role="rowgroup">' + ins.map(function (r) {
      var s = r.dados || {}, nd = s.tipo === 'antiga' ? ((s.ficha || {}).danos || []).length : (s.danos || []).length, nc = (s.fotos || []).filter(function (f) { return f.lugar; }).length;
      return '<tr role="row" data-s="oa-insp" data-v="' + x.esc(r.id) + '" tabindex="0"><td role="cell" class="sup-oa-ct" data-r="Data"><b>' + x.esc(dBr(s.data)) + '</b></td><td role="cell" data-r="Tipo">' + (s.tipo === 'antiga' ? 'Ficha antiga<small>só consulta</small>' : 'Rotineira expedita<small>Norma DNIT 010/2024 · Anexo B</small>') + '</td>' +
        '<td role="cell" data-r="Nota">' + notaHtml(x, notaInsp(s)) + '</td><td role="cell" class="n" data-r="Danos">' + nd + '</td><td role="cell" class="n" data-r="Fotos">' + (s.fotos || []).length + '</td><td role="cell" class="n" data-r="No croqui">' + (s.tipo === 'antiga' ? '—' : nc) + '</td><td role="cell" data-r="De onde veio">' + x.esc(s.origem || r.por || '') + '<small>' + x.esc(r.por || '') + (r.em ? ' · ' + x.esc(new Date(r.em).toLocaleDateString('pt-BR')) : '') + '</small></td></tr>';
    }).join('') + '</tbody></table></div>' + evolHist(x, o, k);   // v382: a evolução das NCs da OAE
  }
  function tabela(x, cols, l, cls) {
    if (!l || !l.length) return '<p class="sup-nota"><em class="sup-falta">Nada registrado.</em></p>';
    /* v409 (M3/F13): no celular cada linha vira um cartão (a 1ª coluna no alto, as outras com o rótulo), com os papéis da tabela */
    /* campo vazio = "—" (também no alto do cartão); com só 2 colunas, o cartão tem uma coluna só */
    return '<div class="sup-tab sup-oa-cartoes ' + (cols.length <= 2 ? 'sup-oa-c1' : 'sup-oa-c2') + (cls ? ' ' + cls : '') + '"><table role="table"><thead role="rowgroup"><tr role="row">' + cols.map(function (c) { return '<th role="columnheader">' + x.esc(c[1]) + '</th>'; }).join('') + '</tr></thead><tbody role="rowgroup">' + l.map(function (r) {
      return '<tr role="row">' + cols.map(function (c, j) { var v = r[c[0]], h = c[2] ? c[2](v, r) : x.esc(v == null ? '' : v); return '<td role="cell" data-r="' + x.esc(c[1]) + '"' + (j ? '' : ' class="sup-oa-ct"') + '>' + (String(h).trim() ? h : '<span class="sup-cinza">—</span>') + '</td>'; }).join('') + '</tr>';
    }).join('') + '</tbody></table></div>';
  }
  function texto(x, t) { if (Array.isArray(t)) return t.length ? '<ul class="sup-oa-tx">' + t.map(function (p) { return '<li>' + x.esc(p) + '</li>'; }).join('') + '</ul>' : ''; return t ? '<p class="sup-oa-tx">' + x.esc(t) + '</p>' : ''; }
  function finHtml(x, s, antiga, ed) {
    var f = s.ficha || {}, nf = ed ? notaFinal(s.notas) : s.nota_final != null ? Number(s.nota_final) : notaN(f.nota);
    if (!nf) return ed ? '<div class="sup-oa-fin"><b>—</b><span><strong>Nota final: falta dar nota às famílias estruturais</strong><small>a menor nota entre as famílias com função estrutural (Anexo C da Norma 010/2024); o site calcula</small></span></div>' : '';
    return '<div class="sup-oa-fin n' + nf + '"><b>' + nf + '</b><span><strong>Nota ' + (antiga ? '' : 'final') + ': ' + nf + ' – ' + x.esc(NOTA[nf] || '') + '</strong><small>' +
      (antiga ? x.esc([f.estabilidade ? 'estabilidade: ' + f.estabilidade : '', f.conservacao ? 'conservação: ' + f.conservacao : ''].filter(Boolean).join(' · ')) : 'a menor nota entre as famílias com função estrutural (Anexo C da Norma 010/2024)' + (ed ? ', no máximo 4 como nas inspeções da equipe; o site calcula, não se digita' : '')) + '</small></span></div>';
  }
  // v398 (O5): sem acesso à Galeria, as figuras em lista (legenda, lugar e o croqui), sem quadros riscados
  function fotosVerLista(x, r, l) {
    return '<ol class="sup-oa-flist">' + l.map(function (f) { var lp = legPartes(f.legenda); return '<li><b>Fig. ' + f.n + (lp.cat ? ' · ' + x.esc(lp.cat) : '') + '</b> ' + x.esc(lp.tx) + ' <small class="sup-cinza">' + (f.lugar ? 'Local: ' + x.esc(lugarTxt(f.lugar)) : 'sem lugar no croqui') + '</small> <button type="button" class="btn small" data-s="oa-cq-ir" data-v="' + x.esc(r.id) + '" data-n="' + f.n + '">' + (f.lugar ? 'Ver no croqui' : 'Abrir o croqui') + '</button></li>'; }).join('') + '</ol>';
  }
  function fotosVer(x, k, r, s, antiga) {
    carregaFotos(x, k);
    var arr = fotosDe(k), l = s.fotos || [], st = S.fp[k] || {};
    if (!l.length) return '<p class="sup-nota"><em class="sup-falta">Nenhuma foto nesta inspeção.</em></p>';
    if (antiga) {   // v398 (O1, O2): a ficha antiga não tem as imagens no site: lista sem quadros, com o aviso no alto
      return '<p class="sup-nota sup-cinza">As fotos das fichas antigas estão só nas pastas da equipe (não foram tiradas pelo site).</p><ol class="sup-oa-flist">' + l.map(function (f) {
        var lp = legPartes(f.legenda), arq = String(f.arquivo || ''), semExt = arq.replace(/\.[a-z0-9]{2,4}$/i, '');
        var igual = semExt && String(f.legenda || '').trim().toLowerCase() === semExt.trim().toLowerCase();
        return '<li><b>Fig. ' + f.n + (lp.cat ? ' · ' + x.esc(lp.cat) : '') + '</b> ' + x.esc(lp.tx) + (arq && !igual ? ' <small class="sup-cinza">' + x.esc(arq) + '</small>' : '') + (f.km ? ' <small class="sup-cinza">km ' + x.esc(f.km) + '</small>' : '') + '</li>';
      }).join('') + '</ol>';
    }
    if (st.sem) return '<p class="sup-nota sup-cinza">Este acesso não vê as fotos da Galeria: as figuras aparecem para quem vê as fotos da equipe.</p>' + fotosVerLista(x, r, l);   // v398 (O5)
    return '<div class="sup-oa-fg">' + l.map(function (f) {
      var id = antiga ? null : fidDe(f, arr), lp = legPartes(f.legenda);
      return '<figure class="sup-oa-fc">' + (id ? '<button type="button" class="sup-oa-fbig" data-s="oa-fver" data-v="' + x.esc(id) + '" aria-label="Ver a Fig. ' + f.n + ' na Galeria"><span class="nc-ft" data-foto="' + x.esc(id) + '"><img alt=""></span></button>' : '<span class="nc-ft sem sup-oa-fbig"></span>') +
        '<figcaption><b>Fig. ' + f.n + (lp.cat ? ' · ' + x.esc(lp.cat) : '') + '</b>' + x.esc(lp.tx) + '<small>' + (fotoApagada(f) ? '<span class="sup-falta">foto apagada da Galeria</span> · ' : '') + (f.lugar ? 'Local: ' + x.esc(lugarTxt(f.lugar)) + ' (' + x.esc(vistaTxt(f.lugar.vista).toLowerCase()) + ')' : antiga ? x.esc(f.arquivo || '') : 'sem lugar no croqui') + (f.km ? ' · km ' + x.esc(f.km) : '') + '</small>' +
        (!antiga ? '<button type="button" class="btn small" data-s="oa-cq-ir" data-v="' + x.esc(r.id) + '" data-n="' + f.n + '">' + (f.lugar ? 'Ver no croqui' : x.api.pode() ? 'Marcar no croqui' : 'Abrir o croqui') + '</button>' : '') + '</figcaption></figure>';
    }).join('') + '</div>' + (antiga ? '<p class="sup-nota sup-cinza">As fotos das fichas antigas estão só nas pastas da equipe (não foram tiradas pelo site).</p>' : st.lendo ? '<p class="sup-nota sup-cinza">Lendo as fotos da Galeria…</p>' : st.erro ? '<p class="sup-nota sup-falta">Não deu para ler as fotos da Galeria (' + x.esc(st.erro) + '). <button type="button" class="btn small" data-s="oa-frele">Tentar de novo</button></p>' : '');
  }
  // v392 (N29): a mensagem final espera o salvamento: salvo, baixado, compartilhar oferecido, cancelado ou erro
  function salvou(x, nm, blob, toastTxt, oque, fim, txt) {
    var a = /^(Ficha|Planilha)/.test(oque) ? 'a' : 'o';   // (Neon, v392) Ficha e Planilha no feminino
    var p = x.api.salvarArq(nm, blob, toastTxt);
    return Promise.resolve(p).then(function (st) {
      if (st === 'cancelado') { fim(oque + ' montad' + a + ', mas o salvamento foi cancelado: monte de novo para salvar.', true); return; }
      if (st === 'erro') { fim(oque + ' montad' + a + ', mas não foi possível salvar o arquivo.', true); return; }
      if (st === 'oferecido') { fim(txt(oque + ' pront' + a + ' (toque em "Salvar / compartilhar" para salvar)')); return; }
      fim(txt(oque + (st === 'baixado' ? ' baixad' + a : ' salv' + a)));
    });
  }
  function inspecao(x, o, k, r) {
    if (!r) return '';
    if (S.ie && S.ieOae === k && S.ieId === r.id && !S.ieNova) return inspEd(x, o, k);
    var s = r.dados || {}, f = s.ficha || {}, antiga = s.tipo === 'antiga';
    var bt = (!antiga && x.api.pode() && !S.ed && !S.ie ? '<button type="button" class="btn small" data-s="oa-ied" data-v="' + x.esc(r.id) + '">Editar a inspeção</button>' : '') +
      (!antiga && x.api.oaeApaga && x.api.oaeApaga() && !S.ed && !S.ie ? ' <button type="button" class="btn small" data-s="oa-iapaga" data-v="' + x.esc(r.id) + '">Tirar esta inspeção</button>' : '');   // v388 (N09): a ficha antiga é só consulta
    var h = '<div class="sup-oa-volta"><button type="button" class="btn small" data-s="oa-insp" data-v="">‹ Inspeções</button></div>' +
      '<div class="sup-h"><div><h4 class="sup-oa-h4">Inspeção de ' + x.esc(campoTxt(s)) + '</h4><p>' + (antiga ? 'Ficha "Inspeção Rotineira" no modelo antigo · só consulta (a Norma pede ver a evolução das anomalias)' : 'Rotineira expedita · Norma DNIT 010/2024 · Anexo B') +
      (f.consultor ? ' · consultor: ' + x.esc(f.consultor) : '') + (s.equipe ? ' · equipe: ' + x.esc(s.equipe) : '') + '</p></div>' + (bt ? '<div class="sup-oa-ibt">' + bt + '</div>' : '') + '</div>' +
      (!antiga && !S.ie && !S.ed ? relBarra(x, k, r) : '');
    var abas = antiga ? [['notas', 'Condições'], ['danos', 'Danos (' + (f.danos || []).length + ')'], ['insuf', 'Insuficiências (' + (f.insuf || []).length + ')'], ['laudo', 'Observações e recomendações'], ['fotos', 'Fotos (' + (s.fotos || []).length + ')']]
      : [['notas', 'Notas'], ['danos', 'Danos (' + (s.danos || []).length + ')'], ['insuf', 'Insuficiências (' + (s.insuf || []).length + ')'], ['laudo', 'Laudo e recomendações'], ['fotos', 'Fotos (' + (s.fotos || []).length + ')']];
    if (!abas.some(function (a) { return a[0] === S.iaba; })) S.iaba = 'notas';
    h += '<nav class="sup-seg sup-oa-abas" aria-label="Partes da inspeção">' + abas.map(function (a) { return '<button type="button" data-s="oa-iaba" data-v="' + a[0] + '" aria-pressed="' + (S.iaba === a[0]) + '">' + x.esc(a[1]) + '</button>'; }).join('') + '</nav>';
    var fin = finHtml(x, s, antiga, false), pe = x.histHtml('sup_oae', k + '|' + r.id, 'da inspeção');
    var dE = function (v) { return ecHtml(x, v); }, nE = function (v) { return notaHtml(x, v); };
    if (S.iaba === 'notas') {
      if (antiga) return h + fin + '<section class="sup-pcard"><b>Observações</b>' + texto(x, f.obs) + '</section>' + pe;
      return h + fin + (s.identificacao ? '<section class="sup-pcard"><b>Identificação</b>' + texto(x, s.identificacao.caracterizacao) + (s.identificacao.elementos_inspecionados ? '<p class="sup-oa-tx"><small>Elementos inspecionados: ' + x.esc(s.identificacao.elementos_inspecionados) + '</small></p>' : '') + '</section>' : '') +
        '<section class="sup-pcard"><b>Nota técnica por família</b>' + tabela(x, [['regiao', 'Região'], ['familia', 'Família de elementos'], ['individuais', 'Elementos'], ['nota', 'Nota', nE]], s.notas) + '</section>' + pe;
    }
    if (S.iaba === 'danos') {
      if (antiga) return h + tabela(x, [['elemento', 'Elemento'], ['dano', 'Dano'], ['unid', 'Unid.'], ['quant', 'Quant.'], ['ext_relativa', 'Ext. relativa'], ['localizacao', 'Localização']], f.danos);
      var ncs = o && o.cid ? ncsDe(x, o) : [];   // v381 (Sup 48): o dano com estado 1 ou 2 sugere abrir a NC, já preenchida
      return h + evolVer(x, o, k, s) + tabela(x, [['regiao', 'Região'], ['familia', 'Família'], ['individuais', 'Elem.'], ['dano', 'Dano'], ['quant', 'Quant.'], ['localizacao', 'Localização'], ['fig', 'Fig.'], ['ec', 'Estado (Anexo D)', dE],
        ['_i', 'Não conformidade', function (v, z) { return ncCel(x, o, k, s, z, v, ncs); }]], (s.danos || []).map(function (z, i) { return Object.assign({}, z, { _i: i }); }), 'sup-oa-tdanos') +
        (ncs.length ? ncLista(x, ncs, k) : '');
    }
    if (S.iaba === 'insuf') {
      if (antiga) return h + tabela(x, [['elemento', 'Elemento'], ['insuficiencia', 'Insuficiência'], ['causa', 'Causa provável'], ['comentario', 'Comentários']], (f.insuf || []).filter(function (z) { return z.elemento || z.insuficiencia; }));
      return h + tabela(x, [['regiao', 'Região'], ['familia', 'Família'], ['individuais', 'Elem.'], ['insuficiencia', 'Insuficiência'], ['causa', 'Causa provável']], s.insuf);
    }
    if (S.iaba === 'laudo') {
      if (antiga) return h + ['descricao', 'Descrição sucinta da obra', 'problemas', 'Problemas principais observados', 'diagnostico', 'Diagnóstico', 'rec_ef', 'Recomendações · estético-funcionais', 'rec_est', 'Recomendações · estruturais', 'rec_comp', 'Recomendações complementares']
        .reduce(function (a, v, j, l) { if (j % 2) return a; var t = f[v]; return (t && (t.length || t)) ? a + '<section class="sup-pcard"><b>' + x.esc(l[j + 1]) + '</b>' + texto(x, t) + '</section>' : a; }, '');
      return h + [['laudo', 'Laudo'], ['resultados', 'Resultados'], ['avaliacao', 'Avaliação'], ['recomendacoes', 'Recomendações'], ['laudo_esp', '5. Laudo especializado']].map(function (p) { return s[p[0]] && s[p[0]].length ? '<section class="sup-pcard"><b>' + x.esc(p[1]) + '</b>' + texto(x, s[p[0]]) + '</section>' : ''; }).join('') +
        (s.nota_sge != null && s.nota_sge !== '' ? '<section class="sup-pcard"><b>Nota SGE de referência</b><p>' + x.esc(notaTxt0(s.nota_sge)) + '</p></section>' : '') +
        ((s.pares || []).length ? '<section class="sup-pcard"><b>Resumo 7.0: patologias e intervenções</b>' + (s.pares_conferir ? '<p class="sup-nota sup-falta">Os danos ou as recomendações mudaram depois deste resumo: confira em Editar.</p>' : '') +
          tabela(x, [['patologia', 'Patologia'], ['intervencao', 'Intervenção sugerida']], s.pares) + '</section>' : '');
    }
    return h + fotosVer(x, k, r, s, antiga);
  }

  // ---------------- o editor da inspeção (Anexo B): notas por família, danos com o estado (Anexo D), insuficiências, laudo e fotos
  function novaInsp(x, k) {
    var cr = cadDe(k), cad = cr ? cr.dados : {}, ns = inspsDe(k).filter(function (r) { return r.dados && r.dados.tipo !== 'antiga'; }), ant = ns[0] ? ns[0].dados : null;
    var regDe = function (fam) { var a = ant && (ant.notas || []).filter(function (n) { return n.familia === fam; })[0]; return a && a.regiao ? a.regiao : regPalpite(fam); };
    var notas = (cad.elementos || []).filter(function (e) { return e && e.familia; }).map(function (e) { return { regiao: regDe(e.familia), familia: e.familia, individuais: e.individuais || '', nota: null }; });
    if (!notas.length && ant) notas = (ant.notas || []).map(function (n) { return { regiao: n.regiao || '', familia: n.familia || '', individuais: n.individuais || '', nota: null }; });
    return { tipo: 'rotineira', norma: '010/2024', data: dLoc(new Date().toISOString()), origem: 'inspeção pelo site', equipe: '', notas: notas, danos: [], insuf: [], laudo: '', resultados: [], avaliacao: [], recomendacoes: [], fotos: [] };
  }
  // a região pelo nome da família, como nas 25 inspeções da equipe (só um palpite: o editor deixa trocar)
  function regPalpite(fam) {
    var f = String(fam || '').toUpperCase();
    if (/TRAVESSA|PILAR|APARELHO|COLUNA/.test(f)) return 'Mesoestrutura';
    if (/ENCONTRO|CORTINA|TUBUL|ESTAC|BLOCO|SAPATA|ATERRO|TALUDE|FUNDA/.test(f)) return 'Infraestrutura';
    if (/LAJE|VIGA|LONGARINA|TRANSVERSINA|PAVIMENTO|CAL[CÇ]ADA|JUNTA|GUARDA|BARREIRA|DRENAGEM|PINGADEIRA|TABULEIRO/.test(f)) return 'Superestrutura';
    return '';
  }
  function idLivre(k, data) {
    var base = 'i-' + data, ids = {}; (linhas(k) || []).forEach(function (r) { ids[r.id] = 1; });
    if (!ids[base]) return base;
    for (var n = 2; n < 100; n++) if (!ids[base + '-' + n]) return base + '-' + n;
    return null;
  }
  function selE(x, cam, opts, v, lab, tp) {
    var tem = opts.some(function (o) { return String(o[0]) === String(v == null ? '' : v); });
    if (!tem && v != null && v !== '') opts = opts.concat([[v, v]]);
    return '<select data-oa="' + cam + '" data-oat="' + (tp || 't') + '"' + (S.grav ? ' disabled' : '') + (lab ? ' aria-label="' + x.esc(lab) + '"' : '') + '>' + opts.map(function (o) { return '<option value="' + x.esc(o[0]) + '"' + (String(v == null ? '' : v) === String(o[0]) ? ' selected' : '') + '>' + x.esc(o[1]) + '</option>'; }).join('') + '</select>';
  }
  function edTab(x, nome, cols, l, mais) {
    var dis = S.grav ? ' disabled' : '';
    return '<div class="sup-tab sup-oa-edt"><table><thead><tr>' + cols.map(function (c) { return '<th>' + x.esc(c[1]) + '</th>'; }).join('') + '<th><span class="sr-only">Tirar</span></th></tr></thead><tbody>' + (l || []).map(function (r, j) {
      return '<tr>' + cols.map(function (c) {
        var cam = 'i:' + nome + '.' + j + '.' + c[0], v = r[c[0]], lab = c[1] + ' ' + (j + 1);
        var inp = c[2] === 's' ? selE(x, cam, c[3](r), v, lab, c[4]) : c[2] === 'a' ? '<textarea data-oa="' + cam + '" data-oat="t" rows="2" aria-label="' + x.esc(lab) + '"' + dis + '>' + x.esc(v == null ? '' : v) + '</textarea>'
          : '<input type="text" data-oa="' + cam + '" data-oat="t" value="' + x.esc(v == null ? '' : v) + '" aria-label="' + x.esc(lab) + '"' + dis + '>';
        return '<td data-l="' + x.esc(c[1]) + '">' + inp + '</td>';
      }).join('') + '<td><button type="button" class="btn small" data-s="oa-itira" data-v="' + nome + '" data-i="' + j + '"' + dis + ' aria-label="Tirar a linha ' + (j + 1) + '">Tirar</button></td></tr>';
    }).join('') + '</tbody></table></div><button type="button" class="btn small" data-s="oa-imais" data-v="' + nome + '"' + dis + '>' + x.esc(mais) + '</button>';
  }
  function inspEd(x, o, k, orfa) {
    var s = S.ie, nova = S.ieNova, dis = S.grav ? ' disabled' : '';
    if (orfa) S.ieOrfaOk = S.ieId;   // o aviso está na tela: "Salvar como nova" já pode gravar
    var regs = function () { return [['', '—']].concat(REG.map(function (r) { return [r, r]; })); };
    var fams = function () { var v = {}; return [['', '—']].concat((s.notas || []).filter(function (n) { if (!n.familia || v[n.familia]) return false; v[n.familia] = 1; return true; }).map(function (n) { return [n.familia, n.familia]; })); };
    var notas = function () { return [['', '—']].concat([1, 2, 3, 4, 5].map(function (n) { return [n, n + ' - ' + NOTA[n]]; })); };
    var ecs = function () { return [['', '—']].concat(EC.map(function (e) { return [e, e]; })); };
    var h = '<div class="sup-oa-volta">' + (nova ? '' : '<button type="button" class="btn small" data-s="oa-insp" data-v="">‹ Inspeções</button>') + '</div>' +
      '<div class="sup-h"><div><h4 class="sup-oa-h4">' + (nova ? 'Nova inspeção' : 'Inspeção de ' + x.esc(campoTxt(s))) + '</h4><p>Rotineira expedita · Norma DNIT 010/2024 · Anexo B · as famílias vêm do cadastro da OAE</p></div></div>' +
      (orfa ? '<p class="sup-nota sup-falta" role="alert">Esta inspeção foi tirada por outra pessoa enquanto você editava. O que está na tela continua com você: "Salvar" grava como uma inspeção nova (com outro número, se a data já tiver uma), ou cancele para descartar.</p>' : '');
    h += '<div class="sup-oa-ieb sup-oa-ietop">' + (nova ? '<div class="sup-f"><label for="oa-i-data">Data da ida a campo</label><input type="date" id="oa-i-data" data-oa="i:data" data-oat="t" value="' + x.esc(s.data || '') + '"' + dis + '></div>' : '') +
      '<div class="sup-f"><label for="oa-i-ate">Até (se durou mais de um dia)</label><input type="date" id="oa-i-ate" data-oa="i:data_ate" data-oat="t" value="' + x.esc(s.data_ate || '') + '"' + (s.data ? ' min="' + x.esc(s.data) + '"' : '') + dis + '></div>' +   // v399 (O8)
      '<div class="sup-f sup-oa-ieq"><label for="oa-i-eq">Equipe (campo e consultor)</label><input type="text" id="oa-i-eq" data-oa="i:equipe" data-oat="t" value="' + x.esc(s.equipe || '') + '"' + dis + '></div>' +
      '<span class="sup-oa-ibt"><button type="button" class="btn small primary" data-s="oa-isalva"' + dis + '>' + (S.grav ? 'Salvando…' : orfa ? 'Salvar como nova' : 'Salvar') + '</button> <button type="button" class="btn small" data-s="oa-icancela"' + dis + '>Cancelar</button> <span class="sup-st" role="status">' + x.esc(S.ieMsg || (S.ieSujo ? 'Mudanças não salvas' : '')) + '</span></span></div>';
    var abas = [['notas', 'Notas'], ['danos', 'Danos (' + (s.danos || []).length + ')'], ['insuf', 'Insuficiências (' + (s.insuf || []).length + ')'], ['laudo', 'Laudo e recomendações'], ['fotos', 'Fotos (' + (s.fotos || []).length + ')']];
    if (!abas.some(function (a) { return a[0] === S.iaba; })) S.iaba = 'notas';
    h += '<nav class="sup-seg sup-oa-abas" aria-label="Partes da inspeção">' + abas.map(function (a) { return '<button type="button" data-s="oa-iaba" data-v="' + a[0] + '" aria-pressed="' + (S.iaba === a[0]) + '">' + x.esc(a[1]) + '</button>'; }).join('') + '</nav>';
    if (S.iaba === 'notas') return h + finHtml(x, s, false, true) + '<section class="sup-pcard"><b>Nota técnica por família</b><p class="sup-nota sup-cinza">De 1 (crítica) a 5 (excelente). Pavimento, calçada, junta, guarda-corpo, drenagem e aterro não entram na nota final.</p>' +
      edTab(x, 'notas', [['regiao', 'Região', 's', regs], ['familia', 'Família de elementos', 't'], ['individuais', 'Elementos', 't'], ['nota', 'Nota', 's', notas, 'nota']], s.notas, '+ Família') + '</section>';
    if (S.iaba === 'danos') return h + evolEd(x, o, k, s) + '<section class="sup-pcard"><b>Danos aos elementos</b><p class="sup-nota sup-cinza">Estado de condição pelo Anexo D (4 Bom, 3 Razoável, 2 Ruim, 1 Severo). Em "Fig." vão os números das fotos (ex.: 20, 26).</p>' +
      edTab(x, 'danos', [['familia', 'Família (a região vem dela)', 's', fams], ['individuais', 'Elementos', 't'], ['dano', 'Dano', 't'], ['quant', 'Quant.', 't'], ['localizacao', 'Localização', 'a'], ['ec', 'Estado (Anexo D)', 's', ecs], ['fig', 'Fig.', 't']], s.danos, '+ Dano') + '</section>';
    if (S.iaba === 'insuf') return h + '<section class="sup-pcard"><b>Insuficiências</b>' +
      edTab(x, 'insuf', [['regiao', 'Região', 's', regs], ['familia', 'Família', 's', fams], ['individuais', 'Elementos', 't'], ['insuficiencia', 'Insuficiência', 'a'], ['causa', 'Causa provável', 'a']], s.insuf, '+ Insuficiência') + '</section>';
    if (S.iaba === 'laudo') return h + [['laudo', 'Laudo', 't', 5], ['resultados', 'Resultados (um parágrafo por linha)', 'p', 6], ['avaliacao', 'Avaliação (um parágrafo por linha)', 'p', 4], ['recomendacoes', 'Recomendações (uma por linha)', 'p', 5],
      ['laudo_esp', '5. Laudo especializado (em branco: “Não se aplica (inspeção rotineira).”; com nota 2 ou menor, o texto de laudo necessário)', 't', 3]].map(function (p) {
      var v = s[p[0]], t = Array.isArray(v) ? v.join('\n') : (v || '');
      return '<section class="sup-pcard sup-oa-txe"><label for="oa-i-' + p[0] + '"><b>' + x.esc(p[1]) + '</b></label><textarea id="oa-i-' + p[0] + '" data-oa="i:' + p[0] + '" data-oat="' + p[2] + '" rows="' + p[3] + '"' + dis + '>' + x.esc(t) + '</textarea></section>';
    }).join('') +   // v380: a nota SGE de referência e o resumo 7.0 (volume e planilha resumo)
      '<section class="sup-pcard"><label for="oa-i-nsge"><b>Nota SGE de referência</b> <small>(coluna "Nota SGE" da planilha resumo; em branco = a do cadastro do contrato)</small></label> ' +
      selE(x, 'i:nota_sge', notas(), s.nota_sge, 'Nota SGE de referência', 'nota').replace('<select ', '<select id="oa-i-nsge" ') + '</section>' +
      '<section class="sup-pcard"><b>Resumo 7.0: patologias e intervenções</b><p class="sup-nota">O que vai ao item 7.0 do volume e à planilha resumo, uma linha por patologia. Sem linhas, sai um resumo dos danos e das recomendações.</p>' +
      (s.pares_conferir ? '<p class="sup-nota sup-falta">Os danos ou as recomendações mudaram depois deste resumo: confira as linhas. Se estiverem certas, toque em "Resumo conferido" e salve. <button type="button" class="btn small" data-s="oa-pares-ok"' + dis + '>Resumo conferido</button></p>' : '') +
      edTab(x, 'pares', [['patologia', 'Patologia', 'a'], ['intervencao', 'Intervenção sugerida', 'a']], s.pares, '+ Linha do resumo') + '</section>';
    // fotos: as desta inspeção e as da Galeria tiradas nesta OAE no dia (o carimbo do site já traz o km e a hora)
    carregaFotos(x, k);
    var arr = fotosDe(k), st = S.fp[k] || {}, dia = (arr || []).filter(function (z) { return noCampo(dLoc(z.em), s); }).sort(function (p, q) { return p.em < q.em ? -1 : p.em > q.em ? 1 : 0; }), usados = {};
    (s.fotos || []).forEach(function (f) { var id = fidDe(f, arr); if (id) usados[id] = 1; });
    var prox = proxFig(s);
    var lst = (s.fotos || []).map(function (f, j) {
      var id = fidDe(f, arr);
      return '<div class="sup-oa-fe">' + (id ? '<button type="button" class="sup-oa-fbig sup-oa-fsm" data-s="oa-fver" data-v="' + x.esc(id) + '" aria-label="Ver a Fig. ' + f.n + '"><span class="nc-ft" data-foto="' + x.esc(id) + '"><img alt=""></span></button>' : '<span class="nc-ft sem"></span>') +
        '<div class="sup-f"><label for="oa-i-fl' + j + '">Fig. ' + f.n + ' · legenda</label><input type="text" id="oa-i-fl' + j + '" data-oa="i:fotos.' + j + '.legenda" data-oat="t" value="' + x.esc(f.legenda || '') + '"' + dis + '></div>' +
        (dia.length || id ? '<div class="sup-f sup-oa-fgal"><label>Foto da Galeria</label>' + selE(x, 'i:fotos.' + j + '.fid', [['', '— sem foto —']].concat(dia.map(function (z) { return [z.id, diaRot(z, s) + hLoc(z.em) + (z.km != null ? ' · km ' + nBr(z.km, 3) : '')]; })), id || '', 'Foto da Galeria da Fig. ' + f.n) + '</div>' : '') +
        '<button type="button" class="btn small" data-s="oa-itira" data-v="fotos" data-i="' + j + '"' + dis + '>Tirar</button></div>';
    }).join('');
    var gal = dia.filter(function (z) { return !usados[z.id]; });
    return h + '<section class="sup-pcard"><div class="sup-oa-h"><b>Fotos desta inspeção</b><small>' + (s.fotos || []).length + '</small></div>' + (lst || '<p class="sup-nota"><em class="sup-falta">Nenhuma foto ainda.</em></p>') + '</section>' +
      '<section class="sup-pcard"><div class="sup-oa-h"><b>Na Galeria, desta OAE em ' + x.esc(campoTxt(s) || '—') + '</b><small>' + gal.length + ' sem uso</small> <button type="button" class="btn small" data-s="oa-fatual"' + (st.lendo ? ' disabled' : '') + '>Atualizar fotos</button></div>' +
      (st.lendo ? '<p class="sup-nota sup-cinza">Lendo as fotos da Galeria…</p>' : st.erro ? '<p class="sup-nota sup-falta">Não deu para ler as fotos da Galeria (' + x.esc(st.erro) + '). <button type="button" class="btn small" data-s="oa-frele">Tentar de novo</button></p>' : st.sem ? '<p class="sup-nota sup-cinza">Este acesso não vê a Galeria da equipe.</p>' :
        gal.length ? '<div class="sup-oa-gal">' + gal.map(function (z, n) { return '<button type="button" data-s="oa-fadd" data-v="' + x.esc(z.id) + '"' + dis + '><span class="nc-ft" data-foto="' + x.esc(z.id) + '"><img alt=""></span><span>' + x.esc(diaRot(z, s) + hLoc(z.em) + (z.km != null ? ' · km ' + nBr(z.km, 2) : '')) + '</span><b>+ Fig. ' + prox + '</b></button>'; }).join('') + '</div>'
          : '<p class="sup-nota">Nenhuma foto desta OAE ' + (ateDe(s) !== s.data ? 'nesse período' : 'nesse dia') + ' na Galeria. Tire as fotos pelo botão Foto do site, na OAE: elas aparecem aqui com o km e a hora.</p>') + '</section>';
  }

  // ---------------- conferir a carga (Sup 45)
  function pagCarga(x) {
    carregaLista(x);
    var h = '<div class="sup-oa-volta"><button type="button" class="btn small" data-s="pg" data-v="oaes">‹ OAEs</button></div>';
    var bts = x.api.pode() ? '<label class="btn sup-anx-up' + (S.cVai ? ' sup-anx-off' : '') + '">Escolher o arquivo da carga<input type="file" accept=".json,application/json" data-oa-arq="1"' + (S.cVai ? ' disabled' : '') + '></label>' : '';
    h += x.tit('Conferir a carga das OAEs', 'O arquivo da carga junta o que a equipe já fez (croquis de 2022, fichas antigas de dez/2024 a ago/2026 e as inspeções na Norma 010/2024), lido das pastas sem mexer nelas. Nada grava antes de você conferir; o que já está no site não é trocado.', bts);
    if (!x.api.pode()) return h + '<p class="sup-nota">Só Administrador, engenheiro e auxiliar gravam a carga.</p>';
    var C = S.carga;
    if (!C) return h + '<p class="sup-nota">Escolha o arquivo <b>carga-oaes.json</b>.</p>';
    if (S.listaErr) h += '<p class="sup-nota sup-falta">Não deu para ler o que já está no site (' + x.esc(S.listaErr) + '). <button type="button" class="btn small" data-s="oa-rele">Tentar de novo</button></p>';
    if (!S.lista && S.listaErr) return h;
    if (!S.lista) return h + '<p class="sup-nota sup-cinza">Lendo o que já está no site…</p>';
    var ja = {}; (S.lista || []).forEach(function (r) { ja[r.oae + '|' + r.id] = 1; });
    var site = {}; oaes(x).forEach(function (o) { site[o.k] = o; });
    var por = {}; C.linhas.forEach(function (l) { (por[l.oae] = por[l.oae] || []).push(l); });
    var res = (C.oaes || []).filter(function (r) { return por[r.oae]; });
    var est = function (k) { var ls = por[k] || [], n = ls.filter(function (l) { return !ja[k + '|' + l.id]; }).length; return { novas: n, tot: ls.length }; };
    var FC = [['todas', 'Todas'], ['sge', 'Casou pelo código SGE'], ['nkm', 'Pelo nome e o km'], ['nome', 'Só pelo nome (conferir)'], ['norma', 'Com Norma 010/2024'], ['ja', 'Já no site'], ['aviso', 'Com aviso']];
    var pf = function (f, r) { var ls = por[r.oae] || [], e = est(r.oae); return f === 'todas' || (f === 'sge' && r.casou === 'código SGE') || (f === 'nkm' && r.casou === 'nome e km') || (f === 'nome' && r.casou === 'nome') || (f === 'norma' && ls.some(function (l) { return l.dados.tipo === 'rotineira'; })) || (f === 'ja' && e.novas < e.tot) || (f === 'aviso' && (r.avisos || []).length); };
    res.forEach(function (r) { if (S.cMarca[r.oae] === undefined) S.cMarca[r.oae] = est(r.oae).novas > 0 && !!site[r.oae] && r.casou !== 'nome'; });   // v388 (N11, decisão de 14/12): só pelo nome vem desmarcada
    var marc = res.filter(function (r) { return S.cMarca[r.oae] && site[r.oae] && est(r.oae).novas > 0; });
    var nReg = marc.reduce(function (a, r) { return a + est(r.oae).novas; }, 0);
    h += '<div class="sup-oa-tot">' + [[res.length, 'OAEs no arquivo'], [C.linhas.filter(function (l) { return l.id !== 'cad'; }).length, 'inspeções com data'], [res.filter(function (r) { return r.casou === 'nome'; }).length, 'casaram só pelo nome (conferir)'], [(C.sem_casar || []).length, 'pastas sem OAE no site']]
      .map(function (t) { return '<div><b>' + t[0] + '</b><span>' + x.esc(t[1]) + '</span></div>'; }).join('') + '</div>';
    if (S.cVai) h += '<p class="sup-nota" role="status">Gravando ' + S.cVai.feitas + ' de ' + S.cVai.tot + '…' + (S.cVai.erros.length ? ' (' + S.cVai.erros.length + ' com erro)' : '') + '</p>';
    else if (C.fim) h += '<p class="sup-nota ' + (C.fim.erros.length ? 'sup-falta' : '') + '" role="status">' + x.esc(C.fim.txt) + '</p>';
    h += '<div class="sup-oa-cbar"><div class="sup-chips" role="tablist" aria-label="Filtro da carga">' + FC.map(function (f) { return '<button type="button" role="tab" data-s="oa-cfil" data-v="' + f[0] + '" aria-selected="' + (S.cFil === f[0]) + '">' + x.esc(f[1]) + ' (' + res.filter(function (r) { return pf(f[0], r); }).length + ')</button>'; }).join('') + '</div>' +
      '<button type="button" class="btn primary" data-s="oa-cgrava"' + (!nReg || S.cVai ? ' disabled' : '') + '>Gravar as ' + marc.length + ' marcadas (' + nReg + ' registros)</button></div>' +
      (res.some(function (r) { return r.casou === 'nome'; }) ? '<p class="sup-nota">As OAEs que casaram só pelo nome vêm desmarcadas: confira cada uma e marque se for a mesma.</p>' : '');
    var lin = res.filter(function (r) { return pf(S.cFil, r); }).map(function (r) {
      var e = est(r.oae), o = site[r.oae], ins = (r.insp || []), ant = ins.slice(0, -1).pop(), nov = ins[ins.length - 1];
      var it = function (i) { return i ? x.esc(dBr(i[0])) + ' · ' + (i[1] === 'antiga' ? 'ficha antiga' : 'Norma 010/2024') + ' · ' + notaHtml(x, i[2]) + '<small>' + (Number(i[3]) || 0) + ' fotos</small>' : '—'; };
      return '<tr><td><input type="checkbox" data-oa-ck="' + x.esc(r.oae) + '"' + (S.cMarca[r.oae] && e.novas ? ' checked' : '') + (!e.novas || !o || S.cVai ? ' disabled' : '') + ' aria-label="Gravar ' + x.esc(r.nome) + '"></td>' +
        '<td><b>' + x.esc(o ? o.nome : r.nome) + '</b><small>km ' + x.esc(String(r.km).replace('.', ',')) + (o ? '' : ' · <span class="sup-falta">não está no site</span>') + '</small>' + ((r.avisos || []).length ? '<small class="sup-falta">' + r.avisos.map(x.esc).join('; ') + '</small>' : '') + '</td>' +
        '<td>' + x.esc(r.sge || '—') + '</td><td>' + (r.casou === 'código SGE' ? '<span class="sup-sel ok">código SGE</span>' : r.casou === 'nome e km' ? '<span class="sup-sel az">nome e km</span>' : '<span class="sup-sel lar">só o nome · conferir</span>') + '</td>' +
        '<td>' + (r.croquis || []).map(function (c) { return x.esc(dBr(c)); }).join('<br>') + '</td><td>' + it(ant) + '</td><td>' + it(nov) + '</td>' +
        '<td>' + (e.novas === e.tot ? '<span class="sup-sel az">nova</span>' : e.novas ? '<span class="sup-sel lar">' + e.novas + ' de ' + e.tot + ' novos</span>' : '<span class="sup-sel ok">já no site</span>') + '</td></tr>';
    }).join('');
    h += '<div class="sup-tab sup-oa-carga"><table><thead><tr><th><span class="sr-only">Gravar</span></th><th>OAE</th><th>Código SGE</th><th>Casou por</th><th>Croquis</th><th>Inspeção anterior</th><th>Inspeção mais nova</th><th>No site</th></tr></thead><tbody>' + lin + '</tbody></table></div>';
    if ((C.sem_casar || []).length) h += '<section class="sup-pcard"><b>Pastas que não casaram com nenhuma OAE do site</b><ul class="sup-oa-tx">' + C.sem_casar.map(function (z) { return '<li>' + x.esc(z[0]) + ': ' + x.esc(z[1]) + '</li>'; }).join('') + '</ul><p class="sup-nota sup-cinza">No site há uma "Ponte sobre o Rio Maribondo" só; a equipe tem a I e a II. Fica para decidir com a equipe (cadastrar a II no site ou juntar).</p></section>';
    return h;
  }
  function cargaLe(x, file) {
    if (!file || S.cVai) return;   // com uma carga gravando, não troca o arquivo
    var rd = new FileReader();
    rd.onload = function () {
      var j = null; try { j = JSON.parse(String(rd.result || '')); } catch (e) { j = null; }
      if (!j || j.tipo !== 'carga-oaes' || !Array.isArray(j.linhas)) { x.api.toast('Este arquivo não é a carga das OAEs (carga-oaes.json).', 6000); return; }
      var ok = j.linhas.filter(function (l) { return l && /^ct-[A-Za-z0-9_-]{2,40}:[A-Za-z0-9_.-]{1,60}$/.test(l.oae || '') && (l.id === 'cad' || /^i-\d{4}-\d{2}-\d{2}(-\d{1,2})?$/.test(l.id || '')) && l.dados && typeof l.dados === 'object'; });
      if (ok.length !== j.linhas.length) x.api.toast((j.linhas.length - ok.length) + ' linhas do arquivo foram deixadas de fora (formato errado).', 6000);
      ok.forEach(function (l) { normFotos(l.dados); });
      j.linhas = ok; S.carga = j; S.cMarca = {}; S.cFil = 'todas'; S.lista = null; carregaLista(x, true); x.redesenha();   // as marcas saem da lista relida
    };
    rd.onerror = function () { x.api.toast('Não deu para ler o arquivo.', 5000); };
    rd.readAsText(file);
  }
  function cargaGrava(x) {
    var C = S.carga; if (!C || S.cVai || !x.api.pode()) return;
    var ja = {}; (S.lista || []).forEach(function (r) { ja[r.oae + '|' + r.id] = 1; });
    var site = {}; oaes(x).forEach(function (o) { site[o.k] = 1; });
    var fila = C.linhas.filter(function (l) { return S.cMarca[l.oae] && site[l.oae] && !ja[l.oae + '|' + l.id]; });
    if (!fila.length) return;
    var se = S.ses, v = S.cVai = { tot: fila.length, feitas: 0, ok: 0, oas: {}, erros: [], ja: 0 };
    x.redesenha();
    var i = 0;
    (function vai() {
      if (se !== S.ses) return;
      if (i >= fila.length) {
        var oas = Object.keys(v.oas);
        C.fim = { erros: v.erros, txt: 'Carga gravada: ' + v.ok + ' registros de ' + oas.length + ' OAEs' + (v.ja ? '; ' + v.ja + ' já estavam no site (não trocados)' : '') + (v.erros.length ? '; ' + v.erros.length + ' com erro: ' + v.erros.slice(0, 3).join('; ') + (v.erros.length > 3 ? '…' : '') : '') + '.' };
        S.cVai = null; fila.forEach(function (l) { delete S.oae[l.oae]; }); S.cMarca = {}; carregaLista(x, true); x.api.toast(C.fim.txt, 8000); x.redesenha(); return;
      }
      var l = fila[i++];
      x.api.oaeGravar(l.oae, l.id, l.dados, 0, C.origem || ORIG_CARGA).then(function () { v.feitas++; v.ok++; v.oas[l.oae] = 1; }, function (e) {
        v.feitas++; if (/conflito/.test(e && e.message || '')) v.ja++; else v.erros.push(l.oae + ' ' + l.id + ': ' + x.erroTxt(e));
      }).then(function () { if (se === S.ses) { if (v.feitas % 5 === 0 || v.feitas === v.tot) x.redesenha(); vai(); } });
    })();
  }

  // ---------------- edição do cadastro
  function podeSair() {
    if (S.grav) { if (S.api) S.api.toast('Espere terminar de salvar.', 4000); return false; }
    if (S.cVai) {
      if (!window.confirm('A carga ainda está gravando (' + S.cVai.feitas + ' de ' + S.cVai.tot + '). Sair agora para a gravação no meio? O que já foi gravado fica; o resto você grava depois, pela mesma tela.')) return false;
      S.ses++; S.cVai = null; S.lendo = false; S.lista = null; S.listaErr = ''; S.cMarca = {}; S.oae = {}; if (S.carga) S.carga.fim = null;   // relê tudo ao voltar
    }
    if (S.ed && S.edSujo && !window.confirm('O cadastro da OAE tem mudanças não salvas. Sair sem salvar?')) return false;
    return !(S.ie && S.ieSujo) || window.confirm(S.ieNova ? 'A nova inspeção não foi salva. Sair sem salvar?' : 'A inspeção tem mudanças não salvas (ou marcações do croqui). Sair sem salvar?');
  }
  function campoMuda(x, t) {
    var cam = t.getAttribute('data-oa') || '';
    if (cam === 'vol:capa') { if (S.vol) S.vol.capa = t.value; return; }   // v380
    if (cam === 'cq:insp') { if (S.ie && S.ieSujo) return; if (S.ie && !S.ieNova) ieSai(); if (S.cq.insp !== t.value) { S.cq.insp = t.value; S.cq.sel = null; S.cq.parte = null; x.redesenha(); } return; }
    if (cam === 'cq:onde') { if (t.value && S.cq.sel != null && !S.grav) { cqPoe(x, S.cq.sel, t.value); x.redesenha(); cqVeSel(false); refoca('select[data-oa="cq:onde"]', t.closest('.sup-oa-tw') ? '.sup-oa-tw' : '.sup-oa-fsel'); } return; }
    if (cam.indexOf('i:') === 0) { ieCampo(x, t, cam.slice(2)); return; }
    if (!S.ed || S.grav) return;
    var tp = t.getAttribute('data-oat'), v = t.value;
    S.edBad = S.edBad || {};
    if (tp === 'n') {   // número errado não entra no cadastro: fica marcado até ser consertado (e o Salvar avisa)
      var n = nLe(v), ok = v.trim() === '' || (isFinite(n) && (!INTEIRO[cam] || n === Math.floor(n)));
      if (ok) { poe(S.ed, cam, v.trim() === '' ? null : n); delete S.edBad[cam]; t.removeAttribute('aria-invalid'); } else { S.edBad[cam] = v; t.setAttribute('aria-invalid', 'true'); }
    }
    else poe(S.ed, cam, v);
    S.edSujo = true; S.edMsg = '';
    var st = document.querySelector('.sup-oa-edb .sup-st'); if (st) st.textContent = 'Mudanças não salvas';
    // o croqui acompanha o número enquanto se escreve (troca só o desenho; o campo fica com o foco)
    var dz = document.querySelector('.sup-oa-desenho .sup-oa-svg, .sup-oa-mini .sup-oa-svg'), o = acha(x, S.edOae);
    if (dz && o && /^(croqui\.|ident\.(ext|larg))/.test(cam)) dz.outerHTML = croquiSvg(x, o, S.ed, !!dz.closest('.sup-oa-mini'));
  }

  // ---------------- v377: a inspeção em edição (S.ie): nova, editada ou com as fotos marcadas no croqui
  function drSig(s) {   // v380: os danos e as recomendações, só pelo que se escreve (sem linhas vazias nem a região calculada ao salvar)
    var t = function (v) { return String(v == null ? '' : v).replace(/\s+/g, ' ').trim(); };
    return JSON.stringify([(s.danos || []).map(function (r) { return r ? ['familia', 'individuais', 'dano', 'quant', 'localizacao', 'ec', 'fig'].map(function (c) { return t(r[c]); }) : []; }).filter(function (a) { return a.join(''); }),
      (Array.isArray(s.recomendacoes) ? s.recomendacoes : [s.recomendacoes]).map(t).filter(Boolean)]);
  }
  function paresSig(l) { return JSON.stringify((l || []).map(function (p) { return [String((p || {}).patologia || '').replace(/\s+/g, ' ').trim(), String((p || {}).intervencao || '').replace(/\s+/g, ' ').trim()]; })); }   // v380: só o texto conta
  // (Astra, v399) a data pela metade no "Até" nem sempre avisa o site: ao sair do campo (trocar de aba, tocar em Salvar), guarda que está errada
  document.addEventListener('focusout', function (e) { var t = e.target; if (t && t.id === 'oa-i-ate' && S.ie && t.validity && t.validity.badInput) S.ieAteRuim = true; }, true);   // só marca; quem desmarca é a edição do campo
  function ieSai() { S.ie = null; S.ieOae = ''; S.ieId = ''; S.ieVer = 0; S.ieNova = false; S.ieSujo = false; S.ieMsg = ''; S.ieAteRuim = false; if (S.cq) { S.cq.recem = null; S.cq.parte = null; } }   // v410: descartar não deixa "Marcada" para trás
  function ieCampo(x, t, cam) {
    if (!S.ie || S.grav) return;
    var tp = t.getAttribute('data-oat'), v = t.value;
    var me = /^ev:(.+):(obs|fig)$/.exec(cam);   // v382: a observação e as figuras da evolução da NC
    if (me) {
      var en = evEntra(x, me[1]); if (!en) return;
      en[me[2]] = v; S.ieSujo = true; S.ieMsg = '';
      var st0 = document.querySelector('.sup-oa-ieb .sup-st'); if (st0) st0.textContent = 'Mudanças não salvas';
      return;
    }
    if (cam === 'data_ate') {   // v399 (O8): o período muda as fotos que a aba Fotos oferece
      S.ie.data_ate = v; S.ieSujo = true; S.ieMsg = '';
      S.ieAteRuim = !!(t.validity && t.validity.badInput);   // (Astra, v399) data incompleta no campo do aparelho: vem vazia, mas não é "um dia só"
      var h4 = !S.ieNova && document.querySelector('.sup-oa-ieb') ? document.querySelector('.sup-oa-h4') : null; if (h4) h4.textContent = 'Inspeção de ' + campoTxt(S.ie);
      var stA = document.querySelector('.sup-oa-ieb .sup-st'); if (stA) stA.textContent = 'Mudanças não salvas';
      var od2 = (S.ie.fotos || []).filter(function (f) { var df = diaFoto(f, S.ieOae); return df && !noCampo(df, S.ie); }).map(function (f) { return f.n; });
      if (od2.length) x.api.toast('As fotos das figuras ' + od2.join(', ') + ' ficam fora do período. Troque ou tire na aba Fotos.', 7000);
      if (S.iaba === 'fotos') { x.redesenha(); refoca('#oa-i-ate'); }
      return;
    }
    if (cam === 'data') {
      if (!S.ieNova) return; S.ie.data = v;
      var ateEl = document.getElementById('oa-i-ate'); if (ateEl) ateEl.min = v || '';   // (Astra, v399)
      var od = (S.ie.fotos || []).filter(function (f) { var df = diaFoto(f, S.ieOae); return df && !noCampo(df, S.ie); }).map(function (f) { return f.n; });
      if (od.length) x.api.toast('As fotos das figuras ' + od.join(', ') + ' são de outro dia. Troque ou tire na aba Fotos.', 7000);
      if (S.iaba === 'fotos' || S.iaba === 'danos') { S.ieSujo = true; x.redesenha(); refoca('#oa-i-data'); return; }   // v382: as NCs conhecidas dependem da data
    }
    else if (tp === 'p') poe(S.ie, cam, String(v).split(/\n/).map(function (z) { return z.trim(); }).filter(Boolean));
    else if (tp === 'nota') poe(S.ie, cam, v ? Number(v) : null);
    else poe(S.ie, cam, v);
    var mr = /^(danos|insuf)\.(\d+)\.familia$/.exec(cam);   // família trocada: a região antiga sai (volta a da família ao salvar)
    if (mr) {   // a região passa a ser a da família (a das notas, senão o palpite); a insuficiência mostra o campo já trocado
      var lr = (S.ie[mr[1]] || [])[Number(mr[2])], nr = (S.ie.notas || []).filter(function (q) { return q && q.familia === v && q.regiao; })[0];
      if (lr) lr.regiao = nr ? nr.regiao : regPalpite(v);
      if (mr[1] === 'insuf') { x.redesenha(); refoca('[data-oa="i:' + cam + '"]'); }
    }
    S.ieSujo = true; S.ieMsg = '';
    var st = document.querySelector('.sup-oa-ieb .sup-st'); if (st) st.textContent = 'Mudanças não salvas';
    if (/^notas\./.test(cam)) { var fe = document.querySelector('.sup-oa-fin'); if (fe) fe.outerHTML = finHtml(x, S.ie, false, true); }
    var mf = /^fotos\.(\d+)\.fid$/.exec(cam);
    if (mf) {   // a foto da Galeria trocou: o arquivo e o km passam a ser os dela (o da carga fica guardado em arquivo0)
      var fo = (S.ie.fotos || [])[Number(mf[1])], z = v ? (fotosDe(S.ieOae) || []).filter(function (q) { return q.id === v; })[0] : null;
      if (fo && fo.lugar && z && !window.confirm('A Fig. ' + fo.n + ' já está marcada no croqui (' + lugarTxt(fo.lugar) + '). Manter essa marcação para a foto nova? (Cancelar tira a marcação.)')) delete fo.lugar;
      if (fo && z) { if (!fo.site && fo.arquivo0 === undefined) { fo.arquivo0 = fo.arquivo || ''; fo.km0 = fo.km || ''; } fo.arquivo = (z.autor ? z.autor + ' · ' : '') + (z.nome || ''); fo.km = z.km != null ? nBr(z.km, 2) : ''; fo.data_foto = dLoc(z.em); }
      else if (fo && !v) {   // sem foto: a da carga volta ao que era; a trazida pelo site fica sem arquivo e sem km
        if (fo.arquivo0 !== undefined) { fo.arquivo = fo.arquivo0; fo.km = fo.km0 || ''; delete fo.arquivo0; delete fo.km0; }
        else if (fo.site) { fo.arquivo = ''; fo.km = ''; }
        delete fo.data_foto;
      }
      x.redesenha(); refoca('[data-oa="i:' + cam + '"]');
    }
  }
  function comecaIe(x, k, id) {
    if (S.ed) { x.api.toast('Salve ou cancele o cadastro da OAE antes.', 5000); return false; }
    if (S.ie) { if (S.ieOae === k && S.ieId === id && !S.ieNova) return true; x.api.toast('Salve ou cancele a outra inspeção antes.', 5000); return false; }
    var r = inspsDe(k).filter(function (z) { return z.id === id; })[0]; if (!r || !r.dados || r.dados.tipo === 'antiga') return false;
    S.ie = clone(r.dados); S.ieOae = k; S.ieId = id; S.ieVer = r.versao || 0; S.ieNova = false; S.ieSujo = false; S.ieMsg = ''; S.ieAteRuim = false; S.ieOrfaOk = ''; ligaFids(k);
    S.ieNums0 = {}; (S.ie.fotos || []).forEach(function (f) { S.ieNums0[f.n] = 1; });
    S.ieFalta0 = faltasRef(S.ie);   // citações que já vinham sem foto no documento da equipe: toleradas
    S.ieBase = { dr: drSig(S.ie), p: paresSig(S.ie.pares) }; S.ieParesOk = '';   // v380: o resumo 7.0 fica a conferir quando os danos mudam e ele não
    return true;
  }
  // o próximo número de figura: depois do maior que já existiu nesta inspeção (um número tirado não volta)
  // os números citados depois de "Fig."/"Figs."/"Figura", em lista com vírgula ou "e" ("Fig. 6, 7, 8 e 9")
  // o dia da foto da Galeria ligada à figura: o guardado na figura, senão o da Galeria (null = não deu para saber)
  // v399 (O8): a ida a campo pode durar mais de um dia (data até data_ate); as fotos valem no período
  function ateDe(s) { return s && /^\d{4}-\d{2}-\d{2}$/.test(s.data_ate || '') && s.data_ate > s.data ? s.data_ate : (s && s.data) || ''; }
  function diaReal(iso) { var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso || ''), t = m ? new Date(Date.UTC(+m[1], m[2] - 1, +m[3])) : null; return !!t && t.getUTCMonth() === m[2] - 1 && t.getUTCDate() === +m[3]; }
  function diaRot(z, s) { return ateDe(s) !== s.data ? dBr(dLoc(z.em)).slice(0, 5) + ' ' : ''; }   // (Astra, v399) período de vários dias: o dia vem antes da hora
  function noCampo(dia, s) { return !!dia && !!(s && s.data) && dia >= s.data && dia <= ateDe(s); }
  function campoTxt(s) { var a = ateDe(s); return a && a !== s.data ? dBr(s.data) + ' a ' + dBr(a) : dBr(s.data); }
  function diaFoto(f, k) { if (f.data_foto) return f.data_foto; var z = f.fid ? (fotosTodas(k) || []).filter(function (q) { return q.id === f.fid; })[0] : null; return z ? dLoc(z.em) : null; }
  function figsCitadas(t) {
    var out = [], tx = String(t || ''), re = /\b(?:FIG(?:URA)?S?\.?|FOTOS?)\s*(\d+(?:\s*(?:[,;\/]|\be\b|\ba\b|até|[-–—])\s*\d+)*)/gi, m;
    while ((m = re.exec(tx))) {
      // "FOTOS 4 e 7 do relatório de 28/08" (ou de inspeção/vistoria anterior) são de outro documento: não contam
      // de outro documento só quando ele vem identificado: com data ("do relatório de 28/08/2026") ou como anterior/passado
      if (/^\s*(?:(?:d[oae]s?\s+(?:relat[óo]rio|inspe[çc][ãa]o|vistoria|ficha)\b[^.;:()]{0,30}?(?:\d{1,2}\/\d{1,2}|\b(?:19|20)\d{2}\b|anterior|passad))|anterior)/i.test(tx.slice(re.lastIndex, re.lastIndex + 60))) continue;
      m[1].split(/\s*(?:[,;\/]|\be\b)\s*/i).forEach(function (it) {   // "9 a 13" = 9, 10, 11, 12, 13
        var ab = it.split(/\s*(?:\ba\b|até|[-–—])\s*/i).map(Number), i0 = ab[0], i1 = ab.length > 1 ? ab[ab.length - 1] : ab[0];
        if (!(i0 > 0) || !(i1 >= i0) || i1 - i0 > 60) i1 = i0;
        for (var n = i0; n <= i1; n++) if (n && out.indexOf(n) < 0) out.push(n);
      });
    }
    return out;
  }
  // a coluna Fig. ("20, 26", "9 a 13", "6;7") lida como uma enumeração depois de "Fig."
  // "9-13"/"9 – 13" = intervalo; "12 14" = lista; e todo número escrito na célula conta, mesmo num formato que a leitura não entenda
  function figsCol(t) {
    var c = String(t || '').replace(/^\s*FIG(?:URA)?S?\.?\s*/i, '').replace(/[;/]/g, ',').replace(/(\d)\s*[-–—]\s*(?=\d)/g, '$1 a ').replace(/(\d)\s+(?=\d)/g, '$1, ');
    var l = figsCitadas('Fig. ' + c);
    c.split(/[^0-9]+/).filter(Boolean).forEach(function (n) { n = Number(n); if (n && l.indexOf(n) < 0) l.push(n); });
    return l;
  }
  function figsDoDano(r) { var l = figsCitadas(r && r.localizacao); figsCol(r && r.fig).forEach(function (n) { if (l.indexOf(n) < 0) l.push(n); }); return l; }
  // onde a figura n é citada: danos e textos do laudo (resultados, avaliação, recomendações)
  var TXT_LAUDO = [['laudo', 'laudo'], ['resultados', 'resultados'], ['avaliacao', 'avaliação'], ['recomendacoes', 'recomendações'], ['laudo_esp', 'laudo especializado'], ['pares', 'resumo 7.0']];
  function txtLaudo(s, c) {
    var v = s && s[c];
    if (c === 'pares') return (Array.isArray(v) ? v : []).map(function (p) { return p ? (p.patologia || '') + '\n' + (p.intervencao || '') : ''; }).join('\n');   // v380
    return Array.isArray(v) ? v.join('\n') : String(v || '');
  }
  function ondeCita(s, nf) {
    var l = [], nd = (s.danos || []).filter(function (r) { return figsDoDano(r).indexOf(nf) >= 0; }).length;
    if (nd) l.push(nd + (nd === 1 ? ' dano' : ' danos'));
    TXT_LAUDO.forEach(function (c) { if (figsCitadas(txtLaudo(s, c[0])).indexOf(nf) >= 0) l.push(c[1]); });
    var ne = (s.evol || []).filter(function (e) { return e && e.ev && figsCol(e.fig).indexOf(nf) >= 0; }).length;   // v382
    if (ne) l.push(ne + (ne === 1 ? ' NC já conhecida' : ' NCs já conhecidas'));
    return l;
  }
  // as figuras citadas (danos e laudo) que não estão nas fotos da inspeção
  function faltasRef(s) {
    var nums = {}, out = {}; (s.fotos || []).forEach(function (f) { if (f) nums[f.n] = 1; });
    (s.danos || []).forEach(function (r) { figsDoDano(r).forEach(function (n) { if (!nums[n]) out[n] = 1; }); });
    TXT_LAUDO.forEach(function (c) { figsCitadas(txtLaudo(s, c[0])).forEach(function (n) { if (!nums[n]) out[n] = 1; }); });
    return out;
  }
  function proxFig(s) { return Math.max(Number(s && s.fig_max) || 0, ((s && s.fotos) || []).reduce(function (m, f) { return Math.max(m, Number(f.n) || 0); }, 0)) + 1; }
  function cqLugarVer(n) {
    var src = S.ie && S.ieId === S.cq.insp ? S.ie : ((inspsDe(S.vista).filter(function (z) { return z.id === S.cq.insp; })[0] || {}).dados || null);
    var f = src ? (src.fotos || []).filter(function (z) { return z.n === n; })[0] : null; if (!f) return null;
    var cd = cadDe(S.vista); return f.lugar || sugere(f.legenda, cd ? cd.dados : {});
  }
  function cqFoto(n) { return S.ie ? (S.ie.fotos || []).filter(function (f) { return f.n === n; })[0] || null : null; }
  function cqPoe(x, n, kk) {
    var k = S.vista, C = S.cq; if (!x.api.pode() || !C.insp || !comecaIe(x, k, C.insp)) return;
    var f = cqFoto(n), pp = String(kk).split('|'), el = pp[0], vao = pp[1] ? Number(pp[1]) : null;
    var pt = (C.partes || []).filter(function (p) { return p.el === el && (p.vao || null) === vao; })[0];
    if (!f || !pt) return;
    f.lugar = { vista: C.vista, el: el, vao: vao, x: pt.x, y: pt.y, ang: f.lugar && f.lugar.vista === C.vista && !semDir(f.lugar) ? Number(f.lugar.ang) || 0 : null };
    S.ieSujo = true; S.ieMsg = ''; C.sel = n; C.parte = null; C.recem = n;
  }
  function salvaInsp(x, k) {
    if (!S.ie || S.grav || S.ieOae !== k) return;
    var d = clone(S.ie), o = acha(x, k), msg = function (m) { S.ieMsg = m; var e = document.querySelector('.sup-oa-ieb .sup-st'); if (e) e.textContent = m; };
    if (!/^\d{4}-\d{2}-\d{2}$/.test(d.data || '')) return msg('Escolha a data da ida a campo.');
    if (d.data_ate === d.data) d.data_ate = '';   // v399 (O8): "Até" igual ao dia = um dia só
    if (!diaReal(d.data)) return msg('Confira a data da ida a campo.');
    var ateEl = document.getElementById('oa-i-ate');   // a data pela metade no campo do aparelho não chega a avisar o site: confere o campo também
    if (S.ieAteRuim || (ateEl && ateEl.validity && ateEl.validity.badInput) || (d.data_ate && !diaReal(d.data_ate))) return msg('Confira a data do "Até".');
    if (d.data_ate && d.data_ate < d.data) return msg('O "Até" é antes da data da ida a campo.');
    if (d.data_ate && (Date.parse(d.data_ate + 'T00:00:00Z') - Date.parse(d.data + 'T00:00:00Z')) / 864e5 > 14) return msg('A ida a campo passa de 15 dias: confira o "Até" (ou faça duas inspeções).');
    if (!d.data_ate) delete d.data_ate;
    if (!S.ieNova && !inspsDe(k).some(function (z) { return z.id === S.ieId; })) {   // tirada por outra pessoa: vira nova, mas só depois de a pessoa ver o aviso
      if (S.ieOrfaOk !== S.ieId) { S.ieOrfaOk = S.ieId; S.aba = 'insp'; S.ieMsg = 'Esta inspeção foi tirada por outra pessoa. Confira e toque em "Salvar como nova" para gravar o rascunho como uma inspeção nova.'; x.redesenha(); return; }
      S.ieNova = true; S.ieVer = 0;
    }
    var id = S.ieNova ? idLivre(k, d.data) : S.ieId; if (!id) return msg('Já há inspeções demais nesse dia.');
    var tem = function (r, cs) { return r && cs.some(function (c) { return String(r[c] == null ? '' : r[c]).trim(); }); };
    d.notas = (d.notas || []).filter(function (r) { return tem(r, ['familia', 'nota']); });
    var semNome = d.notas.filter(function (r) { return !String(r.familia || '').trim(); }).length;
    if (semNome) return msg('Escreva o nome da família nas ' + semNome + ' linha(s) de nota sem família (ou tire a linha).');
    d.danos = (d.danos || []).filter(function (r) { return tem(r, ['familia', 'individuais', 'dano', 'quant', 'localizacao', 'ec', 'fig']); });
    d.insuf = (d.insuf || []).filter(function (r) { return tem(r, ['familia', 'individuais', 'insuficiencia', 'causa']); });
    d.pares = (d.pares || []).filter(function (r) { return tem(r, ['patologia', 'intervencao']); });   // v380
    if (!d.pares.length) { delete d.pares; delete d.pares_conferir; }
    if (d.nota_sge === '' || d.nota_sge == null || isNaN(d.nota_sge)) delete d.nota_sge;
    if (!String(d.laudo_esp || '').trim()) delete d.laudo_esp;
    d.fotos = (d.fotos || []).filter(Boolean);
    // v382: só as NCs conhecidas com resposta, como estavam no dia (a observação e as figuras só quando escritas)
    d.evol = (Array.isArray(d.evol) ? d.evol : []).filter(function (e) { return e && e.id && EV.some(function (v) { return v[0] === e.ev; }) && evVale(e, d.data); }).map(function (e) {
      var z = { id: e.id, nid: e.nid || '', key: e.key, nome: e.nome || '', desde: e.desde || '', st: e.st || '', elem: e.elem || [], oque: e.oque || '', fotos: e.fotos || [], ev: e.ev };
      if (e.orig) z.orig = e.orig;
      if (String(e.obs || '').trim()) z.obs = String(e.obs).replace(/\s+/g, ' ').trim();
      if (String(e.fig || '').trim()) z.fig = String(e.fig).trim();
      return z;
    });
    if (!d.evol.length) delete d.evol;
    var semFam = d.danos.filter(function (r) { return !String(r.familia || '').trim(); }).length + d.insuf.filter(function (r) { return !String(r.familia || '').trim(); }).length;
    if (semFam) return msg('Escolha a família nas ' + semFam + ' linha(s) de dano ou insuficiência sem família (ou tire a linha).');
    var regDe = {}; d.notas.forEach(function (r) { if (r.familia && r.regiao && !regDe[r.familia]) regDe[r.familia] = r.regiao; });
    var semReg = {};
    // a região: a da família nas notas; senão a que a linha já tinha (some quando a família é trocada no editor); senão o palpite pelo nome
    d.danos.forEach(function (r) { r.regiao = regDe[r.familia] || r.regiao || regPalpite(r.familia); if (!r.regiao) semReg[r.familia] = 1; });
    d.insuf.forEach(function (r) { r.regiao = r.regiao || regDe[r.familia] || regPalpite(r.familia); if (!r.regiao) semReg[r.familia] = 1; });   // a insuficiência tem o campo Região: vale o que está nele
    if (Object.keys(semReg).length) return msg('Escolha a região (aba Notas) da família: ' + Object.keys(semReg).join(', ') + '. Os danos e as insuficiências usam a região dela.');
    // toda figura citada (coluna Fig. e localização dos danos, laudo, resultados, avaliação, recomendações) precisa estar nas fotos;
    // a exceção são as citações que já vinham sem foto no documento da equipe quando a edição começou (S.ieFalta0)
    var nums = {}; d.fotos.forEach(function (f) { nums[f.n] = 1; });
    var tol = S.ieFalta0 || {}, falta = [];
    d.danos.forEach(function (r) {
      figsCol(r.fig).forEach(function (n) { if (!nums[n] && !tol[n] && falta.indexOf(n) < 0) falta.push(n); });
      figsCitadas(r.localizacao).forEach(function (n) { if (!nums[n] && !tol[n] && falta.indexOf(n) < 0) falta.push(n); });
    });
    TXT_LAUDO.forEach(function (c) { figsCitadas(txtLaudo(d, c[0])).forEach(function (n) { if (!nums[n] && !tol[n] && falta.indexOf(n) < 0) falta.push(n); }); });
    (d.evol || []).forEach(function (e) { figsCol(e.fig).forEach(function (n) { if (!nums[n] && falta.indexOf(n) < 0) falta.push(n); }); });   // v382: sem a tolerância das citações antigas
    if (falta.length) return msg('A inspeção cita figuras que não estão nas fotos dela: Fig. ' + falta.sort(function (a, b) { return a - b; }).join(', ') + '. Acrescente a foto na aba Fotos ou acerte a coluna "Fig.", a localização dos danos, o laudo, o resumo 7.0 e as NCs já conhecidas.');
    var vazias = d.fotos.filter(function (f) { return f.site && !f.fid; }).map(function (f) { return f.n; });
    if (vazias.length) return msg('A' + (vazias.length > 1 ? 's figuras ' : ' Fig. ') + vazias.join(', ') + (vazias.length > 1 ? ' estão' : ' está') + ' sem foto: escolha uma foto da Galeria ou tire a figura (aba Fotos).');
    // 17: foto trazida pela Galeria que é de outro dia
    var outroDia = [], semDia = [];
    d.fotos.forEach(function (f) { if (!f.fid || (!f.site && !f.data_foto)) return; var df = diaFoto(f, k);   /* (Astra, v399) também a figura antiga ligada à mão a uma foto da Galeria */ if (!df) semDia.push(f.n); else if (!noCampo(df, d)) outroDia.push(f.n); });
    if ((outroDia.length || semDia.length) && !window.confirm((outroDia.length ? 'As fotos da Galeria das figuras ' + outroDia.join(', ') + ' não são de ' + campoTxt(d) + ' (a ida a campo). ' : '') + (semDia.length ? 'Não deu para conferir o dia das fotos das figuras ' + semDia.join(', ') + '. ' : '') + 'Salvar mesmo assim?')) return msg('Confira as fotos das figuras ' + outroDia.concat(semDia).join(', ') + ' (outro dia ou dia não conferido).');
    if (d.pares && S.ieParesOk && paresSig(d.pares) === S.ieBase.p) {   // "Resumo conferido": vale para os danos e as recomendações daquele momento
      if (drSig(d) === S.ieParesOk) delete d.pares_conferir; else d.pares_conferir = true;
    }
    else if (d.pares && S.ieBase && !S.ieNova) {   // v380: resumo 7.0 mexido = conferido; danos ou recomendações mudados com o resumo parado = a conferir
      if (paresSig(d.pares) !== S.ieBase.p) delete d.pares_conferir;
      else if (drSig(d) !== S.ieBase.dr) d.pares_conferir = true;
    }
    d.fig_max = Math.max(Number(d.fig_max) || 0, d.fotos.reduce(function (m, f) { return Math.max(m, f.n); }, 0));
    d.nota_final = notaFinal(d.notas);
    d.resumo = { data: d.data, tipo: 'rotineira', nota: d.nota_final, nfotos: d.fotos.length };
    var nova = S.ieNova, se = S.ses, croq = S.aba === 'croqui';
    S.grav = true; S.ieMsg = ''; x.redesenha();
    x.api.oaeGravar(k, id, d, nova ? 0 : (S.ieVer || 0), nova ? 'inspeção nova pelo site' : croq ? 'fotos marcadas no croqui' : 'inspeção editada pelo site').then(function (r) {
      if (se !== S.ses) return;
      var st = S.oae[k] = S.oae[k] || { rows: [] }, rows = (st.rows || []).filter(function (z) { return z.id !== id; });
      rows.push({ oae: k, id: id, dados: d, versao: r && r.versao ? r.versao : (nova ? 1 : (S.ieVer || 0) + 1), em: new Date().toISOString(), por: x.api.nome() }); st.rows = rows;
      ieSai(); x.histLimpa('sup_oae', k + '|' + id);
      if (!croq) { S.aba = 'insp'; S.insp = id; }
      x.api.toast((croq ? 'Marcações do croqui salvas' : nova ? 'Inspeção de ' + dBr(d.data) + ' criada' : 'Inspeção salva') + (o ? ' · ' + o.nome : '') + '.', 4000); carregaLista(x, true);
    }, function (e) {
      if (se !== S.ses) return;
      var cf = /conflito/.test(e && e.message || '');
      S.ieMsg = 'Não deu para salvar (' + x.erroOae(e) + ').' + (cf ? ' O que está na tela continua com você: copie o que precisar, cancele e edite de novo sobre o que a outra pessoa salvou.' : '');
      if (cf) { carregaOae(x, k, true); carregaLista(x, true); }
      x.api.toast(S.ieMsg, 9000);
    }).then(function () { if (se === S.ses) { S.grav = false; x.redesenha(); } });
  }
  function apagaInsp(x, k, id) {
    var r = inspsDe(k).filter(function (z) { return z.id === id; })[0];
    if (!r || (r.dados && r.dados.tipo === 'antiga') || !x.api.oaeApaga || !x.api.oaeApaga() || S.grav || S.ed || S.ie) return;   // v388 (N09)
    if (!window.confirm('Tirar a inspeção de ' + dBr(r.dados && r.dados.data) + '? O conteúdo fica no histórico da OAE.')) return;
    var se = S.ses; S.grav = true; x.redesenha();
    x.api.oaeApagar(k, id, r.versao).then(function () {
      if (id === 'cad' && x.api.oaeElLimpa) x.api.oaeElLimpa(k);
      if (se !== S.ses) return;
      var st = S.oae[k]; if (st && st.rows) st.rows = st.rows.filter(function (z) { return z.id !== id; });
      S.insp = ''; x.api.toast('Inspeção tirada (fica no histórico).', 5000); carregaLista(x, true);
    }, function (e) { if (se !== S.ses) return; x.api.toast('Não deu para tirar (' + x.erroOae(e) + ').', 8000); if (/conflito/.test(e && e.message || '')) carregaOae(x, k, true); })
      .then(function () { if (se === S.ses) { S.grav = false; x.redesenha(); } });
  }
  function salva(x, k) {
    if (!S.ed || S.grav || S.edOae !== k) return;
    var d = clone(S.ed), o = acha(x, k), bad = [];
    IDENT.concat(CROQ).forEach(function (f) { if (S.edBad && S.edBad[f[0]] !== undefined) bad.push(f[1]); });
    if (bad.length) { S.edMsg = 'Escreva só o número (sem sinal; linhas, pilares e longarinas sem vírgula) em: ' + bad.join(', ') + '.'; var st0 = document.querySelector('.sup-oa-edb .sup-st'); if (st0) st0.textContent = S.edMsg; return; }
    ['c1', 'c2'].forEach(function (p) { var c = d.croqui && d.croqui[p]; if (c && !String(c[0] || '').trim() && !String(c[1] || '').trim()) d.croqui[p] = null; });
    d.tramos = (d.tramos || []).filter(function (r) { return r && TRAMO.some(function (c) { return String(r[c[0]] || '').trim(); }); });
    d.elementos = (d.elementos || []).filter(function (r) { return r && ELEM.some(function (c) { return String(r[c[0]] || '').trim(); }); });
    var m = medidas(o, d), cr = d.croqui || {};
    var mm = m && m.de !== 'cadastro do site' ? m : null;   // a medida do site não se copia: ela pode mudar no cadastro do ponto
    d.resumo = { sge: (d.ident || {}).sge || '', croqui: !!(cr.comp || cr.apoios || cr.vigas), ext: mm ? mm.ext : null, larg: mm ? mm.larg : null, elementos: d.elementos.length };
    var se = S.ses; S.grav = true; S.edMsg = ''; x.redesenha();
    x.api.oaeGravar(k, 'cad', d, S.edVer || 0).then(function (r) {
      if (x.api.oaeElLimpa) x.api.oaeElLimpa(k);   // v381: o "Onde" das NCs passa a usar o cadastro novo
      if (se !== S.ses) return;
      // o que foi gravado já vale na tela (sem esperar a releitura)
      var st = S.oae[k] = S.oae[k] || { rows: [] }, rows = (st.rows || []).filter(function (z) { return z.id !== 'cad'; });
      rows.push({ oae: k, id: 'cad', dados: d, versao: r && r.versao ? r.versao : (S.edVer || 0) + 1, em: new Date().toISOString(), por: x.api.nome() }); st.rows = rows;
      S.ed = null; S.edOae = ''; S.edSujo = false; S.edBad = {}; S.edMsg = ''; x.histLimpa('sup_oae', k + '|cad');
      x.api.toast('Cadastro de ' + (o ? o.nome : k) + ' salvo.', 4000); carregaLista(x, true);
    }, function (e) {
      if (se !== S.ses) return;
      var cf = /conflito/.test(e && e.message || '');
      S.edMsg = 'Não deu para salvar (' + x.erroOae(e) + ').' + (cf ? ' O que está na tela continua com você: copie o que precisar, cancele e edite de novo sobre o que a outra pessoa salvou.' : '');
      if (cf) { carregaOae(x, k, true); carregaLista(x, true); }
      x.api.toast(S.edMsg, 9000);
    })
      .then(function () { if (se === S.ses) { S.grav = false; x.redesenha(); } });
  }

  // v410 (3ª revisão): depois de "Próxima foto" ou "Cancelar", o foco vai para uma miniatura que se vê (a seguinte à que estava
  // escolhida, se estiver à vista), senão para a lista ao lado, senão para o tamanho
  function focoFaixa(n0) {
    var ti = [].filter.call(document.querySelectorAll('.sup-pg .sup-oa-tira'), function (z) { return z.getClientRects().length; })[0], alvo = null;
    if (ti) {
      var tr = ti.getBoundingClientRect(), l = [].slice.call(ti.querySelectorAll('.sup-oa-tb')), ve = function (z) { var q = z.getBoundingClientRect(); return q.left >= tr.left - 1 && q.right <= tr.right + 1; };
      var i = l.map(function (z) { return Number(z.getAttribute('data-v')); }).indexOf(n0), nx = i >= 0 ? l[i + 1] || l[i] : null;
      alvo = nx && ve(nx) ? nx : l.filter(ve)[0] || null;
    }
    if (!alvo) { var fl = [].filter.call(document.querySelectorAll('.sup-pg .sup-oa-fl [data-s="oa-cq-sel"]'), function (z) { return z.getClientRects().length; }), j = fl.map(function (z) { return Number(z.getAttribute('data-v')); }).indexOf(n0); alvo = j >= 0 ? fl[j + 1] || fl[j] : null; }
    if (!alvo) alvo = [].filter.call(document.querySelectorAll('.sup-pg [data-s="oa-cq-zoom"]:not([disabled])'), function (z) { return z.getClientRects().length; })[0] || null;
    if (alvo) {
      alvo.focus({ preventScroll: true });
      // v410 (4ª revisão): se o destino está acima ou abaixo do que se vê (a faixa ficou para trás), a página rola só o necessário
      var aq = alvo.getBoundingClientRect(), pg = alvo.closest('.sup-pg'), pr = pg ? pg.getBoundingClientRect() : { top: 0, bottom: window.innerHeight };
      var ch = alvo.closest('.sup-oa-cheia'), cr = ch ? ch.getBoundingClientRect() : null, t0 = Math.max(0, pr.top, cr ? cr.top : 0), b0 = Math.min(window.innerHeight, pr.bottom, cr ? cr.bottom : Infinity);
      if (aq.top < t0 || aq.bottom > b0) alvo.scrollIntoView({ block: 'nearest', inline: 'nearest' });
    }
  }
  function refoca(sel, zona) {
    var a = document.activeElement; if (a && a !== document.body && a.isConnected && !a.hasAttribute('data-foco-auto')) return;   // v410 (3ª revisão): o destino de reserva do redesenho não conta
    // v410 (Astra): o botão à vista e, havendo o mesmo botão em dois lugares (a faixa sob o croqui e o painel), o do lugar tocado
    var l = []; try { l = [].filter.call(document.querySelectorAll(sel), function (z) { return z.getClientRects().length; }); } catch (e) { l = []; }
    var n = (zona && l.filter(function (z) { return z.closest(zona); })[0]) || l[0];
    if (n && n.focus) n.focus({ preventScroll: true });
    var ch = document.querySelector('.sup-pg .sup-oa-cheia');   // na tela cheia o foco não fica fora dela
    if (ch && !ch.contains(document.activeElement)) { var fb = ch.querySelector('.sup-oa-tb[aria-pressed="true"]') || ch.querySelector('[data-esc-fecha]'); if (fb) fb.focus({ preventScroll: true }); }
  }
  // ---------------- v379 (Sup 47 e Sup 49, etapa 4): o relatório da inspeção em Word (modelo do que a equipe envia) e a ficha dos
  // Anexos A e B em Excel. Os arquivos que montam (planilha.js, sup-oae-logos.js e sup-oae-rel.js) só carregam quando alguém pede.
  var JS_P = {};
  function carregaJs(glob) {
    if (window[glob]) return Promise.resolve();
    if (JS_P[glob]) return JS_P[glob];
    JS_P[glob] = new Promise(function (ok, no) {
      var sc = document.createElement('script');
      sc.onload = function () { if (window[glob]) ok(); else { JS_P[glob] = null; sc.remove(); no(new Error('arquivo incompleto')); } };
      sc.onerror = function () { JS_P[glob] = null; sc.remove(); no(new Error('sem sinal para carregar o montador do relatório')); };
      if (glob === 'Planilha') sc.src = 'planilha.js'; else if (glob === 'SUP_OAE_LOGOS') sc.src = 'sup-oae-logos.js'; else if (glob === 'SUP_OAE_NORMA') sc.src = 'sup-oae-norma.js'; else sc.src = 'sup-oae-rel.js';
      document.head.appendChild(sc);
    });
    return JS_P[glob];
  }
  // o croqui (SVG do site) em PNG, com fundo branco; qualquer falha rejeita (o botão não fica preso em "Desenhando")
  function svgPng(svg, larg) {
    return new Promise(function (ok, no) {
      var im = new Image(), vb = /viewBox="0 0 ([\d.]+) ([\d.]+)"/.exec(svg), w0 = vb ? Number(vb[1]) : 860, h0 = vb ? Number(vb[2]) : 520, H = Math.round(larg * h0 / w0);
      im.onload = function () {
        try {
          var cv = document.createElement('canvas'); cv.width = larg; cv.height = H;
          var g = cv.getContext('2d'); if (!g) throw new Error('o aparelho não desenhou o croqui (sem memória)');
          g.fillStyle = '#fff'; g.fillRect(0, 0, larg, H); g.drawImage(im, 0, 0, larg, H);
          cv.toBlob(function (b) {
            cv.width = cv.height = 0;
            if (!b) { no(new Error('o croqui não virou imagem')); return; }
            b.arrayBuffer().then(function (ab) { ok({ bytes: new Uint8Array(ab), w: larg, h: H, tipo: 'png' }); }, no);
          }, 'image/png');
        } catch (e) { no(e); }
      };
      im.onerror = function () { no(new Error('o croqui não virou imagem')); };
      im.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
    });
  }
  // a foto inteira da Galeria, de pé como foi tirada, reduzida a 1280 px (como o gerador da equipe) em JPEG
  function fotoJpg(blob) {
    if (typeof createImageBitmap !== 'function') return Promise.reject(new Error('este aparelho não abre a foto'));
    return createImageBitmap(blob, { imageOrientation: 'from-image' }).catch(function () { return createImageBitmap(blob); }).then(function (bm) {
      return new Promise(function (ok, no) {
        try {
          var k = Math.min(1, 1280 / Math.max(bm.width, bm.height)), W = Math.max(1, Math.round(bm.width * k)), H = Math.max(1, Math.round(bm.height * k));
          var cv = document.createElement('canvas'); cv.width = W; cv.height = H;
          var g = cv.getContext('2d'); if (!g) throw new Error('o aparelho não abriu a foto (sem memória)');
          g.drawImage(bm, 0, 0, W, H); if (bm.close) bm.close();
          cv.toBlob(function (b) {
            cv.width = cv.height = 0;
            if (!b) { no(new Error('a foto não abriu')); return; }
            b.arrayBuffer().then(function (ab) { ok({ bytes: new Uint8Array(ab), w: W, h: H, tipo: 'jpeg' }); }, no);
          }, 'image/jpeg', 0.85);
        } catch (e) { if (bm.close) bm.close(); no(e); }
      });
    }, function () { throw new Error('a foto não abre (arquivo corrompido)'); });
  }
  var MES3 = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];
  // o lugar da foto em palavras, para a lista e para embaixo da foto: "Pilar P13, vista inferior, olhando para Belo-Monte"
  function localTxt(o, cad, f) {
    var l = f.lugar || sugere(f.legenda, cad); if (!l) return { t: '', sug: false, l: null };
    var c = cad.croqui || {}, entre = l.vao && /^(VL-|Laje|Pista|Guarda)/.test(l.el) && geo(o, cad).ap >= 2 ? ' (entre VT-' + dois(l.vao) + ' e VT-' + dois(l.vao + 1) + ')' : '';
    return { t: lugarTxt(l) + entre + ', ' + vistaTxt(l.vista).toLowerCase() + (semDir(l) ? '' : ', olhando ' + olhaTxt(l, c)), sug: !f.lugar, l: l };
  }
  // a nota da inspeção, uma regra só para o relatório inteiro; teto = as famílias estruturais têm 5 e a final ficou 4 (Anexo C, como a equipe)
  function notaRel(s) {
    var nf = s.nota_final != null && s.nota_final !== '' ? notaN(s.nota_final) : notaN((s.ficha || {}).nota);
    var est = (s.notas || []).filter(function (n) { return n && String(n.familia || '').trim() && !NAO_EST.test(n.familia) && notaN(n.nota); }).map(function (n) { return notaN(n.nota); });
    return { nf: nf, teto: nf === 4 && est.length > 0 && Math.min.apply(null, est) === 5 };
  }
  function relDados(x, o, k, s, cad) {
    var i = cad.ident || {}, m = medidas(o, cad), ano = String(s.data || '').slice(0, 4), rel = [], meses = {}, N = notaRel(s);
    s.nota_final = N.nf;
    oaes(x).forEach(function (o2) {
      if (o2.inc) return;   // v408 (O13): incompleta fora do quadro do relatório, também a própria
      var rs = resumoDe(o2.k), ult = rs.insp.filter(function (r) { return r.resumo && r.resumo.tipo !== 'antiga' && String(r.resumo.data || '').slice(0, 4) === ano; })[0];
      if (o2.k === k) ult = { resumo: { nota: N.nf, data: s.data } };
      if (!ult) return;
      var cr = rs.cad && rs.cad.resumo ? rs.cad.resumo : {}, mm = o2.k === k && m ? { ext: m.ext, larg: m.larg } : resMedidas(o2, rs.cad);
      var dt = String(ult.resumo.data || ''); if (dt.length >= 7) meses[dt.slice(0, 7)] = 1;
      rel.push({ nome: o2.k === k ? (i.nome || o2.nome) : o2.nome, sge: (o2.k === k ? i.sge : cr.sge) || o2.codigo, km: o2.km, ext: mm && mm.ext, larg: mm && mm.larg, nota: notaN(ult.resumo.nota), atual: o2.k === k });
    });
    var ms = Object.keys(meses).sort().map(function (z) { return MES3[Number(z.slice(5, 7)) - 1] + '/' + z.slice(0, 4); });
    // as dimensões pelos números de agora (o texto da carga pode ter ficado para trás depois de uma correção)
    var cE = pos(i.extCad) ? i.extCad : o.ext, cL = pos(i.largCad) ? i.largCad : o.larg;
    var dim = pos(i.ext) && pos(i.larg) ? 'Medidas em campo: comprimento ' + nBr(i.ext) + ' m; largura ' + nBr(i.larg) + ' m.' + (pos(cE) && pos(cL) ? ' Cadastro: ' + nBr(cE) + ' m x ' + nBr(cL) + ' m.' : '')
      : m ? 'Comprimento ' + nBr(m.ext) + ' m; largura ' + nBr(m.larg) + ' m (' + m.de + ').' : 'Não informado';
    // as figuras da coluna "Fig." do dano entram na localização (as que ela ainda não cita)
    s.danos = (s.danos || []).map(function (z) {
      if (!z) return z;
      var cit = figsCitadas(z.localizacao), mais = figsCol(z.fig).filter(function (n) { return cit.indexOf(n) < 0; }), y = clone(z);
      if (mais.length) y.localizacao = String(z.localizacao || '').replace(/\s+$/, '') + (String(z.localizacao || '').trim() ? ' ' : '') + '(Fig. ' + (mais.length > 1 ? mais.slice(0, -1).join(', ') + ' e ' + mais[mais.length - 1] : mais[0]) + ')';
      y.figs = figsDoDano(z).join(', ');
      return y;
    });
    var fotos = (s.fotos || []).slice().sort(function (a, b) { return a.n - b.n; }).map(function (f) {
      var lt = localTxt(o, cad, f), lp = legPartes(f.legenda);
      return { n: f.n, legenda: f.legenda || 'Fig. ' + f.n, km: f.km || '', arquivo: f.arquivo || '', local: lt.t, sug: lt.sug, lugar: lt.l, mostra: (lp.cat ? lp.cat + ' – ' : '') + lp.tx, f: f };
    });
    return { oae: { nome: i.nome || o.nome, km: o.km != null ? o.km : i.km, sge: i.sge || o.codigo, municipio: i.municipio || o.municipio, snv: i.snv || o.snv, versaoSnv: i.versaoSnv || '', lat: i.lat, lon: i.lon },
      data: dBr(s.data), hoje: new Date(), s: s, cad: cad, nota: N.nf, teto: N.teto, dimTxt: dim, comp: m && m.ext, larg: m && m.larg, dimDe: m && m.de, rel: rel,
      campanha: ano + (ms.length ? ' (vistorias de ' + (ms.length > 1 ? ms.slice(0, -1).join(', ') + ' e ' + ms[ms.length - 1] : ms[0]) + ')' : ''), croquis: [], fotos: fotos };
  }
  // a foto da Galeria de cada figura, pela lista inteira desta OAE (com as apagadas, que contam na ordem dos nomes repetidos),
  // tirada antes de começar: não depende da OAE que está aberta na tela
  function fidRel(f, todas) {
    if (f.fid !== undefined && f.fid !== null) { if (!f.fid) return null; var z = todas.filter(function (q) { return q.id === f.fid; })[0]; return z && z.del ? null : f.fid; }
    return fidAuto(f, todas);
  }
  // os croquis (uma figura por vista com foto) e, por foto, o croqui pequeno e a foto da Galeria
  function relImagens(x, o, k, R, msg, vale) {
    var cad = R.cad, pins = R.fotos.filter(function (f) { return f.lugar && !f.sug; }).map(function (f) { return { n: f.n, lugar: f.lugar }; }), fila = Promise.resolve();   // v388 (N10): só o lugar confirmado
    VISTAS.forEach(function (v) {
      var pv = pins.filter(function (p) { return p.lugar.vista === v[0]; }); if (!pv.length) return;
      fila = fila.then(function () { if (!vale()) throw new Error('parado'); msg('Desenhando o croqui: ' + v[1].toLowerCase() + '…'); return svgPng(croquiSvg(x, o, cad, false, { vista: v[0], pins: pv, k: 1.5, exporta: true }), 1720); })
        .then(function (img) { R.croquis.push({ titulo: 'Croqui com as fotos · ' + v[1], img: img }); });
    });
    R.fotos.forEach(function (f) {
      if (!f.lugar || f.sug) return;   // v388 (N10)
      fila = fila.then(function () { if (!vale()) throw new Error('parado'); return svgPng(croquiSvg(x, o, cad, false, { vista: f.lugar.vista, pins: [{ n: f.n, lugar: f.lugar }], sel: f.n, k: 2.6, exporta: true }), 900); }).then(function (img) { f.mini = img; });
    });
    return fila.then(function () {
      if (!vale()) throw new Error('parado');
      msg('Lendo as fotos da Galeria…');
      return x.api.oaeFotos ? x.api.oaeFotos(o.cid, o.pid) : null;
    }).then(function (arr) {
      var todas = Array.isArray(arr) ? arr.slice() : [], n = 0, tot = R.fotos.length;
      R.fotos.forEach(function (f) { f.id = fidRel(f.f, todas); });
      // v380: três fotos de cada vez; a que falha tenta de novo uma vez (a falha passageira do Drive)
      var fila2 = R.fotos.slice(), uma = function (f) {
        if (!f.id) { f.erro = arr == null ? 'sem acesso às fotos da equipe' : 'sem a foto na Galeria'; return Promise.resolve(); }
        if (!x.api.oaeFotoArquivo) { f.erro = 'esta versão não baixa a foto'; return Promise.resolve(); }
        var pega = function () { return x.api.oaeFotoArquivo(f.id).then(fotoJpg); };
        return pega().catch(function () { if (!vale()) throw new Error('parado'); return new Promise(function (ok) { setTimeout(ok, 1500); }).then(function () { if (!vale()) throw new Error('parado'); return pega(); }); })
          .then(function (img) { f.img = img; }, function (e) { if (e && e.message === 'parado') throw e; f.erro = x.erroTxt(e); });
      };
      var vez = function () {
        var f = fila2.shift(); if (!f) return Promise.resolve();
        if (!vale()) return Promise.reject(new Error('parado'));
        return uma(f).then(function () { n++; msg('Baixando as fotos: ' + n + ' de ' + tot + '…'); return vez(); });
      };
      if (tot) msg('Baixando as fotos: 0 de ' + tot + '…');
      return Promise.all([vez(), vez(), vez()]);
    });
  }
  function relNome(R, ext) { return ('RELATÓRIO_INSPEÇÃO_NORMA_010-2024_' + String(R.oae.nome).toUpperCase().replace(/^PONTE SOBRE O /, 'PONTE ') + ' (' + R.data.replace(/\//g, '-') + ', site).' + ext).replace(/[\/\\:*?"<>|\u0000-\u001F]/g, '-'); }
  function estavel(v) { return JSON.stringify(v, function (k, x) { return x && typeof x === 'object' && !Array.isArray(x) ? Object.keys(x).sort().reduce(function (o, q) { o[q] = x[q]; return o; }, {}) : x; }); }   // v393: o conteúdo sem depender da ordem das chaves
  function relMonta(x, k, id, tipo) {
    if ((S.rel && S.rel.ocupado) || (S.vol && S.vol.ocupado) || S.ed || S.ie) return;   // com o cadastro ou a inspeção em edição, o relatório sairia com o que está no banco
    var o = acha(x, k), r = inspsDe(k).filter(function (z) { return z.id === id; })[0], cr = cadDe(k);
    if (!o || !r || !r.dados || r.dados.tipo === 'antiga') return;
    var s = clone(r.dados), cad = cr && cr.dados ? clone(cr.dados) : {}, se = S.ses, eu = S.rel = { k: k, id: id, ocupado: true, msg: 'Preparando…' };
    var vale = function () { return se === S.ses && S.rel === eu; };
    var msg = function (t) { if (!vale()) return; eu.msg = t; var el = document.getElementById('oa-rel-st'); if (el) el.textContent = t; };
    var fim = function (t, erro) { if (!vale()) return; eu.ocupado = false; eu.msg = t; eu.erro = !!erro; if (podeRedesenhar()) x.redesenha(); };
    x.redesenha();
    // v393 (N18): relê a OAE no banco antes de montar; se a inspeção ou o cadastro mudou em outro aparelho, a tela é atualizada e o relatório não sai com a versão velha
    // (Neon, v393) versão e conteúdo (o mesmo id recriado com a versão 1); sem cadastro = -1; a montagem usa o que veio do banco
    var vI = r.versao || 0, vC = cr ? cr.versao || 0 : -1, dI = estavel(r.dados), dC = cr ? estavel(cr.dados) : '';
    x.api.oaeLer(k).then(function (rows) {
      if (!vale()) throw new Error('parado');
      var nr = normRows(rows), ri = nr.filter(function (z) { return z.id === id; })[0], rc = nr.filter(function (z) { return z.id === 'cad'; })[0];
      var muda = function () { S.oae[k] = { rows: nr, rq: ((S.oae[k] && S.oae[k].rq) || 0) + 1 }; carregaLista(x, true); };
      if (!ri || !ri.dados || ri.dados.tipo === 'antiga') { muda(); throw new Error('sumiu'); }
      if ((ri.versao || 0) !== vI || (rc ? rc.versao || 0 : -1) !== vC || estavel(ri.dados) !== dI || (rc ? estavel(rc.dados) : '') !== dC) { muda(); throw new Error('mudou'); }
      s = clone(ri.dados); cad = rc && rc.dados ? clone(rc.dados) : {};
    }).then(function () { return S.lista ? null : x.api.oaeLer(null).then(function (l) { if (se === S.ses) S.lista = Array.isArray(l) ? l : []; }); })
      .then(function () { return carregaJs('Planilha'); }).then(function () { return tipo === 'xlsx' ? null : carregaJs('SUP_OAE_LOGOS'); }).then(function () { return carregaJs('SupOaeRel'); })
      .then(function () {
        if (!vale()) return;
        var R = relDados(x, o, k, s, cad), nSug = R.fotos.filter(function (f) { return f.sug; }).length, nSem = R.fotos.filter(function (f) { return !f.lugar; }).length;
        var fl = faltasRef(s), ca = cad.anexoA || {};   // as citadas que não estão nas fotos (danos, laudo e textos; e o Anexo A)
        [].concat(ca.aspectos_especiais || [], ca.deficiencias_funcionais || []).forEach(function (t) { figsCitadas(t).forEach(function (n) { if (!(s.fotos || []).some(function (f) { return f.n === n; })) fl[n] = 1; }); });
        fl = Object.keys(fl).map(Number).sort(function (a, b) { return a - b; });
        var flT = fl.length ? ' Há referências a figuras que não estão nas fotos da inspeção (' + (fl.length > 1 ? fl.slice(0, -1).join(', ') + ' e ' + fl[fl.length - 1] : fl[0]) + '): confira a relação fotográfica.' : '';
        var lug = (nSug ? nSug + (nSug === 1 ? ' foto com o lugar só sugerido pela legenda' : ' fotos com o lugar só sugerido pela legenda') + ' (confirme no Croqui)' : '') + (nSem ? (nSug ? '; ' : '') + nSem + (nSem === 1 ? ' foto sem lugar no croqui' : ' fotos sem lugar no croqui') : '');
        if (tipo === 'xlsx') {
          var nm = relNome(R, 'xlsx').replace('RELATÓRIO_INSPEÇÃO', 'FICHA_ANEXOS_A_B');
          return salvou(x, nm, window.SupOaeRel.excel(R), 'Ficha dos Anexos A e B salva: ' + nm, 'Ficha em Excel', fim, function (q) { return q + ': ' + nm + '.' + flT; });
        }
        return relImagens(x, o, k, R, msg, vale).then(function () { msg('Montando o Word…'); return window.SupOaeRel.word(R); }).then(function (res) {
          if (!vale()) return;
          var nm = relNome(R, 'docx'), semF = R.fotos.filter(function (f) { return !f.img; }).length, outros = res.avisos.filter(function (a) { return !/^Fig\./.test(a); });
          return salvou(x, nm, res.blob, 'Relatório salvo: ' + nm, 'Word', fim, function (q) { return q + ': ' + nm + ' (' + R.fotos.length + ' fotos' + (semF ? ', ' + semF + ' sem a imagem' : '') + ', ' + R.croquis.length + (R.croquis.length === 1 ? ' croqui' : ' croquis') + ').' +
            (lug ? ' Atenção: ' + lug + '.' : '') + flT + (outros.length ? ' ' + outros.map(function (t) { return t.replace(/\.?\s*$/, '.'); }).join(' ') : '') + ' Para o PDF, abra no Word e salve como PDF.'; });
        });
      })
      .catch(function (e) {   // (Neon, v393) sumiu: aviso fora da inspeção; mudou: aviso também fora dela
        if (e && e.message === 'parado') return; if (e && e.message === 'sumiu') { fim('', false); x.api.toast('Esta inspeção foi tirada em outro aparelho: a lista foi atualizada.', 7000); return; } if (e && e.message === 'mudou') { var aviso = 'A inspeção ou o cadastro desta OAE mudou em outro aparelho: a tela foi atualizada com a versão do banco. Confira e monte de novo.'; fim(aviso, true); if (S.vista !== k || S.aba !== 'insp' || S.insp !== id || !document.getElementById('oa-rel-st')) x.api.toast(aviso, 8000); return; } fim('Não deu para montar: ' + x.erroTxt(e), true); });
  }
  function relBarra(x, k, r) {
    var R0 = S.rel && S.rel.k === k && S.rel.id === r.id ? S.rel : null, oc = !!(S.rel && S.rel.ocupado);
    return '<div class="sup-oa-rel"><button type="button" class="btn small" data-s="oa-rel" data-v="' + x.esc(r.id) + '"' + (oc ? ' disabled' : '') + '>Relatório (Word)</button> ' +
      '<button type="button" class="btn small" data-s="oa-ficha" data-v="' + x.esc(r.id) + '"' + (oc ? ' disabled' : '') + '>Ficha A e B (Excel)</button>' +
      (R0 ? ' <span id="oa-rel-st" class="sup-st' + (R0.erro ? ' sup-falta' : '') + '" role="status">' + x.esc(R0.msg) + '</span>' : '') + '</div>';
  }
  // ---------------- v380: o volume de várias OAEs e a planilha resumo (Sup 49, etapa 4; modelo do volume enviado em 01/12/2026)
  var EXT = ['zero', 'uma', 'duas', 'três', 'quatro', 'cinco', 'seis', 'sete', 'oito', 'nove', 'dez', 'onze', 'doze', 'treze', 'catorze', 'quinze', 'dezesseis', 'dezessete', 'dezoito', 'dezenove', 'vinte'];
  var MESX = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
  var NCOR = { 1: '#C00000', 2: '#ED7D31', 3: '#FFC000', 4: '#70AD47', 5: '#548235' };   // as cores do mapa de situação da equipe
  function eLista(l) { return l.length > 1 ? l.slice(0, -1).join(', ') + ' e ' + l[l.length - 1] : l[0] || ''; }
  // as inspeções na Norma de cada OAE (a lista resumida do banco)
  function volInsp(x) {
    var l = [];
    oaes(x).forEach(function (o) {
      if (o.inc) return;   // v408 (O13): incompleta fora do volume
      resumoDe(o.k).insp.forEach(function (r) { if (r.resumo && r.resumo.tipo !== 'antiga' && /^\d{4}-\d{2}-\d{2}$/.test(String(r.resumo.data || ''))) l.push({ k: o.k, id: r.id, o: o, data: r.resumo.data, nota: notaN(r.resumo.nota), nfotos: r.resumo.nfotos || 0 }); });
    });
    return l;
  }
  // de começo: a mais nova de cada OAE, do ano mais recente
  function volPadrao(l) {
    var ano = l.reduce(function (m, r) { return r.data.slice(0, 4) > m ? r.data.slice(0, 4) : m; }, ''), sel = {}, visto = {};
    l.slice().sort(function (a, b) { return a.data < b.data ? 1 : a.data > b.data ? -1 : 0; }).forEach(function (r) { if (r.data.slice(0, 4) === ano && !visto[r.k]) { visto[r.k] = 1; sel[r.k + '|' + r.id] = 1; } });
    return sel;
  }
  function volEscolhidas(x) {
    var V = S.vol || {}, sel = V.sel || {};
    return volInsp(x).filter(function (r) { return sel[r.k + '|' + r.id]; }).sort(function (a, b) { return (a.o.km == null ? 9999 : a.o.km) - (b.o.km == null ? 9999 : b.o.km); });
  }
  // "Inspeção de campo: 29/10/2026" ou "Inspeções de campo: 03-04/09/2026 e 28-29/10/2026"
  function volDatas(esc) {
    var por = {};
    esc.forEach(function (r) { var m = r.data.slice(0, 7); (por[m] = por[m] || {})[r.data.slice(8, 10)] = 1; });
    var ms = Object.keys(por).sort();
    return ms.map(function (m) { var d = Object.keys(por[m]).sort(); return { m: m, dias: d, txt: (d.length > 2 ? d.slice(0, -1).join(', ') + ' e ' + d[d.length - 1] : d.join('-')) + '/' + m.slice(5, 7) + '/' + m.slice(0, 4) }; });
  }
  function volCapa(esc) {
    var ds = volDatas(esc), l = [];
    if (esc.length && esc.length <= 6) l.push(eLista(esc.map(function (r) { return String(r.o.nome).replace(/^Ponte sobre (o|a) (Rio|Igarapé|Canal)\s+/i, '').replace(/^Ponte sobre (o|a) /i, ''); })));
    if (ds.length) l.push((ds.length > 1 || ds[0].dias.length > 1 ? 'Inspeções de campo: ' : 'Inspeção de campo: ') + eLista(ds.map(function (d) { return d.txt; })));
    return l;
  }
  function volFatos(esc, Rs) {
    var ds = volDatas(esc), n = esc.length, mun = [];
    Rs.forEach(function (R) { var m = (R.oae || {}).municipio; if (m && mun.indexOf(m) < 0) mun.push(m); });
    var anos = {}; ds.forEach(function (d) { anos[d.m.slice(0, 4)] = 1; });
    var varios = Object.keys(anos).length > 1;   // de anos diferentes: cada mês leva o seu ano
    var dias = ds.map(function (d) { return eLista(d.dias.map(Number)) + ' de ' + MESX[Number(d.m.slice(5, 7)) - 1] + (varios ? ' de ' + d.m.slice(0, 4) : ''); });
    var quando = (ds.length === 1 && ds[0].dias.length === 1 ? 'No dia ' : 'Nos dias ') + eLista(dias) + (varios || !ds.length ? '' : ' de ' + ds[0].m.slice(0, 4));
    var kms = Rs.map(function (R) { var v = (R.oae || {}).km; return v == null || v === '' ? NaN : Number(v); }).filter(isFinite);
    return quando + ' a equipe técnica da Supervisora realizou a vistoria de campo de ' + n + ' (' + (EXT[n] || n) + ') ' + (n === 1 ? 'OAE' : 'OAEs') + ' da BR-230/PA' +
      (kms.length ? ', entre o km ' + nBr(Math.min.apply(null, kms)) + ' e o km ' + nBr(Math.max.apply(null, kms)) : '') +
      (mun.length ? (mun.length > 1 ? ', nos municípios de ' : ', no município de ') + eLista(mun) : '') +
      '. Para cada estrutura foram registrados, por elemento, os danos, as quantidades e as notas técnicas, ' +
      (Rs.every(function (R) { return /^medida em campo/.test(R.dimDe || ''); }) ? 'medidos o comprimento e a largura da OAE ' : Rs.some(function (R) { return /^medida em campo/.test(R.dimDe || ''); }) ? 'medidos o comprimento e a largura das OAEs indicadas no item 4.0 ' : '') +
      'e realizado registro fotográfico datado e georreferenciado.';
  }
  // o mapa de situação (Figura 1): as OAEs pelas coordenadas do cadastro, ligadas na ordem do km, com o número do item 4.0 e a cor da nota
  function volMapaSvg(Rs, titulo) {
    var pts = Rs.map(function (R, i) { var o = R.oae || {}; return { i: i + 1, lat: Number(o.lat), lon: Number(o.lon), nome: String(o.nome || '').replace(/^Ponte sobre (o|a) /i, ''), nota: Number(R.nota) }; })
      .filter(function (p) { return isFinite(p.lat) && isFinite(p.lon) && p.lat && p.lon; });
    if (!pts.length) return null;
    titulo = titulo.replace(/^Localização das \d+ OAEs/, 'Localização das ' + pts.length + (pts.length === 1 ? ' OAE' : ' OAEs'));
    var W = 1000, H = 720, L = 90, T = 60, Wd = W - L - 40, Hd = H - T - 120;
    var x0 = Math.min.apply(null, pts.map(function (p) { return p.lon; })), x1 = Math.max.apply(null, pts.map(function (p) { return p.lon; }));
    var y0 = Math.min.apply(null, pts.map(function (p) { return p.lat; })), y1 = Math.max.apply(null, pts.map(function (p) { return p.lat; }));
    var mx = Math.max(0.12, (x1 - x0) * 0.25), my = Math.max(0.08, (y1 - y0) * 0.25); x0 -= mx; x1 += mx; y0 -= my; y1 += my;
    // a mesma escala nos dois eixos (graus), para o desenho não deformar
    var esc = Math.min(Wd / (x1 - x0), Hd / (y1 - y0)), cx = (x0 + x1) / 2, cy = (y0 + y1) / 2;
    var X = function (v) { return r1(L + Wd / 2 + (v - cx) * esc); }, Y = function (v) { return r1(T + Hd / 2 - (v - cy) * esc); };
    var e = function (t) { return String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;'); }, g = '';
    var passo = function (a, b) { var d = (b - a) / 5, p = Math.pow(10, Math.floor(Math.log(d) / Math.LN10)), m = d / p; return (m < 1.5 ? 1 : m < 3.5 ? 2 : m < 7.5 ? 5 : 10) * p; };
    var vx0 = cx - Wd / 2 / esc, vx1 = cx + Wd / 2 / esc, vy0 = cy - Hd / 2 / esc, vy1 = cy + Hd / 2 / esc, px = passo(vx0, vx1), py = passo(vy0, vy1);
    for (var v = Math.ceil(vx0 / px) * px; v <= vx1; v += px) g += '<line x1="' + X(v) + '" y1="' + T + '" x2="' + X(v) + '" y2="' + (T + Hd) + '" stroke="#ddd"/><text x="' + X(v) + '" y="' + (T + Hd + 20) + '" text-anchor="middle" font-size="13" fill="#444">' + v.toFixed(px < 0.1 ? 2 : 1).replace('.', ',') + '</text>';
    for (var u = Math.ceil(vy0 / py) * py; u <= vy1; u += py) g += '<line x1="' + L + '" y1="' + Y(u) + '" x2="' + (L + Wd) + '" y2="' + Y(u) + '" stroke="#ddd"/><text x="' + (L - 8) + '" y="' + (Y(u) + 4) + '" text-anchor="end" font-size="13" fill="#444">' + u.toFixed(py < 0.1 ? 2 : 1).replace('.', ',') + '</text>';
    g += '<rect x="' + L + '" y="' + T + '" width="' + Wd + '" height="' + Hd + '" fill="none" stroke="#888"/>';
    g += '<polyline points="' + pts.map(function (p) { return X(p.lon) + ',' + Y(p.lat); }).join(' ') + '" fill="none" stroke="#9a9a9a" stroke-width="2"/>';
    pts.forEach(function (p, j) {
      g += '<circle cx="' + X(p.lon) + '" cy="' + Y(p.lat) + '" r="9" fill="' + (NCOR[p.nota] || '#bbb') + '" stroke="#000" stroke-width="1.3"/>' +
        '<text x="' + (X(p.lon) + 12) + '" y="' + (Y(p.lat) + (j % 2 ? 20 : -10)) + '" font-size="14" font-weight="700" fill="#111">' + e(p.i + ' – ' + p.nome) + '</text>';
    });
    var notas = [1, 2, 3, 4, 5].filter(function (n) { return pts.some(function (p) { return p.nota === n; }); }), NM = { 1: 'Crítica', 2: 'Ruim', 3: 'Regular', 4: 'Boa', 5: 'Excelente' };
    var lg = '<line x1="' + (L + 10) + '" y1="' + (H - 62) + '" x2="' + (L + 40) + '" y2="' + (H - 62) + '" stroke="#9a9a9a" stroke-width="2"/><text x="' + (L + 48) + '" y="' + (H - 58) + '" font-size="13">BR-230/PA (ligação entre as OAEs)</text>';
    notas.forEach(function (n, i) { var xx = L + 300 + i * 150; lg += '<circle cx="' + xx + '" cy="' + (H - 62) + '" r="8" fill="' + NCOR[n] + '" stroke="#000"/><text x="' + (xx + 14) + '" y="' + (H - 58) + '" font-size="13">Nota ' + n + ' - ' + NM[n] + '</text>'; });
    return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + W + ' ' + H + '" width="' + W + '" height="' + H + '" font-family="Arial, sans-serif"><rect width="100%" height="100%" fill="#fff"/>' +
      '<text x="' + (W / 2) + '" y="34" text-anchor="middle" font-size="18" font-weight="700">' + e(titulo) + '</text>' + g +
      '<text x="' + (L + Wd / 2) + '" y="' + (T + Hd + 44) + '" text-anchor="middle" font-size="13">Longitude (°)</text><text transform="translate(22 ' + (T + Hd / 2) + ') rotate(-90)" text-anchor="middle" font-size="13">Latitude (°)</text>' + lg + '</svg>';
  }
  // o resumo 7.0: o da inspeção (pares escritos pela equipe); sem ele, os danos e as recomendações da inspeção, em uma linha
  function volResumo(R, o) {
    var s = R.s || {}, ps = (Array.isArray(s.pares) ? s.pares : []).filter(function (p) { return p && (String(p.patologia || '').trim() || String(p.intervencao || '').trim()); });
    var proprio = ps.length > 0;
    if (!proprio) {
      var ds = (s.danos || []).filter(function (z) { return z && z.dano; }).map(function (z) { return z.dano + (z.familia ? ' – ' + z.familia : '') + (z.quant ? ' (' + z.quant + ')' : ''); });
      var rc = (Array.isArray(s.recomendacoes) ? s.recomendacoes : []).filter(function (t) { return String(t || '').trim(); });
      ps = ds.length || rc.length ? [{ patologia: ds.join('\n') || '-', intervencao: rc.join('\n') || '-' }] : [];
    }
    var ns = s.nota_sge != null && s.nota_sge !== '' ? s.nota_sge : o.nota;   // a nota SGE de referência gravada na inspeção; senão a do cadastro do contrato
    return { sge: (R.oae || {}).sge, nome: (R.oae || {}).nome, municipio: (R.oae || {}).municipio, km: (R.oae || {}).km, nota: R.nota, notaSge: ns, pares: ps, proprio: proprio, conferir: proprio && !!s.pares_conferir };
  }
  function volNome(n, ext, hoje) {
    var d = dBr(hoje.toISOString().slice(0, 10)).replace(/\//g, '-');
    return (ext === 'docx' ? 'RELATÓRIO DE INSPEÇÃO DE OAEs - UL ALTAMIRA-PA - ' : 'PLANILHA RESUMO PATOLOGIAS E INTERVENÇÕES - UL ALTAMIRA - ') + n + (n === 1 ? ' OAE' : ' OAEs') + ' (' + d + ', site).' + ext;
  }
  // fora da página do volume, a montagem para (e o botão volta)
  function volPara() { var V = S.vol; if (V && V.ocupado) { V.job = null; V.ocupado = false; V.erro = true; V.msg = 'Parou: a página foi trocada antes de terminar. Toque de novo para montar.'; } }
  function volMonta(x, tipo) {
    var V0 = S.vol; if (!V0 || V0.ocupado) return;
    if ((S.rel && S.rel.ocupado) || S.ed || S.ie) { x.api.toast('Termine o relatório ou a edição aberta antes de montar o volume.', 5000); return; }
    var esc = volEscolhidas(x); if (!esc.length) return;
    var se = S.ses, eu = V0.job = {}, hoje = new Date();
    var vale = function () { return se === S.ses && S.vol === V0 && V0.job === eu; };
    var msg = function (t) { if (!vale()) return; V0.msg = t; var el = document.getElementById('oa-vol-st'); if (el) el.textContent = t; };
    var fim = function (t, erro) { if (!vale()) return; V0.ocupado = false; V0.msg = t; V0.erro = !!erro; x.redesenha(); };
    V0.ocupado = true; V0.erro = false; V0.msg = 'Preparando…'; x.redesenha();
    var Rs = [], res = [], semRes = [], aConf = [], faltaFig = [], lidos = {};
    carregaJs('Planilha').then(function () { return tipo === 'xlsx' ? null : carregaJs('SUP_OAE_LOGOS'); }).then(function () { return tipo === 'xlsx' ? null : carregaJs('SUP_OAE_NORMA'); }).then(function () { return carregaJs('SupOaeRel'); })
      .then(function () {
        // lê cada OAE (cadastro e inspeção inteiros), uma por vez
        return esc.reduce(function (p, r, i) {
          return p.then(function () {
            if (!vale()) throw new Error('parado');
            msg('Lendo as OAEs: ' + (i + 1) + ' de ' + esc.length + '…');
            return lidos[r.k] ? lidos[r.k] : x.api.oaeLer(r.k).then(function (rows) { lidos[r.k] = normRows(rows); return lidos[r.k]; });
          }).then(function (rows) {
            var ins = (rows || []).filter(function (z) { return z.id === r.id; })[0], cr = (rows || []).filter(function (z) { return z.id === 'cad'; })[0];
            if (!ins || !ins.dados) throw new Error('a inspeção de ' + dBr(r.data) + ' da ' + r.o.nome + ' não está mais no banco');
            var cad = cr && cr.dados ? clone(cr.dados) : {}, R = relDados(x, r.o, r.k, clone(ins.dados), cad);
            R.tipoEstr = (cad.ident || {}).material || r.o.material || ((cad.tramos || [])[0] || {}).tipo_estrutura || '';
            R.k = r.k; R.o = r.o; Rs.push(R);
            var fl = faltasRef(ins.dados), ca = cad.anexoA || {}, fs0 = ins.dados.fotos || [];   // v380: as figuras citadas que não estão nas fotos, como no relatório de uma OAE
            [].concat(ca.aspectos_especiais || [], ca.deficiencias_funcionais || []).forEach(function (t) { figsCitadas(t).forEach(function (n) { if (!fs0.some(function (f) { return f && f.n === n; })) fl[n] = 1; }); });
            fl = Object.keys(fl).map(Number).sort(function (a, b) { return a - b; });
            if (fl.length) faltaFig.push(String(r.o.nome).replace(/^Ponte sobre (o|a) /i, '') + ' (Fig. ' + eLista(fl.map(String)) + ')');
            var z = volResumo(R, r.o); res.push(z); if (!z.proprio) semRes.push(r.o.nome); if (z.conferir) aConf.push(r.o.nome);
          });
        }, Promise.resolve());
      })
      .then(function () {
        if (!vale()) return;
        var nm = volNome(Rs.length, tipo, hoje), ms = volDatas(esc).map(function (d) { return MES3[Number(d.m.slice(5, 7)) - 1] + '/' + d.m.slice(0, 4); });
        var avRes = (semRes.length ? ' Sem o resumo 7.0 da equipe (' + semRes.length + '): ' + eLista(semRes) + '; saiu com os danos e as recomendações da inspeção.' : '') +
          (aConf.length ? ' Resumo 7.0 a conferir (os danos mudaram depois dele): ' + eLista(aConf) + '.' : '') +
          (faltaFig.length ? ' Referências a figuras que não estão nas fotos da inspeção: ' + eLista(faltaFig) + '; confira a relação fotográfica.' : '');
        var semXY = Rs.filter(function (R) { var o = R.oae || {}; return !(isFinite(Number(o.lat)) && isFinite(Number(o.lon)) && Number(o.lat) && Number(o.lon)); }).map(function (R) { return R.oae.nome; });
        var V = { oaes: Rs, resumo: res, hoje: hoje, capa: String(V0.capa || '').trim() ? String(V0.capa).split(/\n/).filter(function (t) { return t.trim(); }) : volCapa(esc),
          fatos: volFatos(esc, Rs), mesesTxt: eLista(ms), tituloPlanilha: 'PLANILHA RESUMO DE PATOLOGIAS E INTERVENÇÕES DE MANUTENÇÃO SUGERIDAS – UL ALTAMIRA/PA – BR-230/PA – INSPEÇÃO ' + eLista(ms).toUpperCase() };
        if (tipo === 'xlsx') return salvou(x, nm, window.SupOaeRel.resumoXlsx(V), 'Planilha resumo salva: ' + nm, 'Planilha resumo', fim, function (q) { return q + ': ' + nm + '.' + avRes; });
        // o mapa, a assinatura e, OAE por OAE, os croquis e as fotos da Galeria
        var nFotos = Rs.reduce(function (t, R) { return t + R.fotos.length; }, 0);
        msg('Desenhando o mapa de situação…');
        var svg = volMapaSvg(Rs, 'Localização das ' + Rs.length + ' OAEs – UL Altamira/PA – BR-230/PA (' + eLista(ms) + ')');
        V.mapaMotivo = svg ? '' : 'as OAEs não têm coordenadas no cadastro';
        return (svg ? svgPng(svg, 1600).then(function (im) { V.mapa = im; }, function () { V.mapa = null; V.mapaMotivo = 'não foi possível desenhar o mapa neste aparelho'; }) : Promise.resolve())
          .then(function () { if (!vale()) throw new Error('parado'); var fa = x.assin ? x.assin() : null; return fa ? fa().then(function (a) { V.assin = { bytes: a.bytes, w: a.w, h: a.h, tipo: 'png' }; }, function () { V.assin = null; }) : null; })
          .then(function () {
            var feitas = 0;
            return Rs.reduce(function (p, R, i) {
              return p.then(function () {
                if (!vale()) throw new Error('parado');
                var pre = (i + 1) + '/' + Rs.length + ' ' + String(R.oae.nome).replace(/^Ponte sobre (o|a) /i, '') + ': ';
                return relImagens(x, R.o, R.k, R, function (t) { msg(pre + t.charAt(0).toLowerCase() + t.slice(1) + ' (' + feitas + ' de ' + nFotos + ' fotos no volume)'); }, vale)
                  .then(function () { feitas += R.fotos.length; });
              });
            }, Promise.resolve());
          })
          .then(function () { if (!vale()) throw new Error('parado'); msg('Montando o Word…'); return window.SupOaeRel.volume(V); })
          .then(function (r) {
            if (!vale()) return;
            var semF = Rs.reduce(function (t, R) { return t + R.fotos.filter(function (f) { return !f.img; }).length; }, 0), outros = r.avisos.filter(function (a) { return !/^Fig\./.test(a); });
            return salvou(x, nm, r.blob, 'Volume salvo: ' + nm, 'Word', fim, function (q) { return q + ': ' + nm + ' (' + Rs.length + ' OAEs, ' + nFotos + ' fotos' + (semF ? ', ' + semF + ' sem a imagem' : '') + (V.mapa ? (semXY.length ? ', fora do mapa por falta de coordenadas: ' + eLista(semXY) : '') : semXY.length === Rs.length ? ', sem o mapa: faltam as coordenadas' : ', sem o mapa: não deu para desenhar') + (V.assin ? '' : ', assinatura em branco') + ').' + avRes +
              (outros.length ? ' ' + outros.map(function (t) { return t.replace(/\.?\s*$/, '.'); }).join(' ') : '') + ' Ao abrir, o Word pergunta se atualiza os campos: responda Sim (é o índice). Para o PDF, salve como PDF no Word.'; });
          });
      })
      .catch(function (e) { if (e && e.message === 'parado') return; fim('Não deu para montar: ' + x.erroTxt(e), true); });
  }
  function pagVol(x) {
    carregaLista(x);
    var h = '<div class="sup-oa-volta"><button type="button" class="btn small" data-s="pg" data-v="oaes">‹ OAEs</button></div>' +
      x.tit('Volume e planilha resumo', 'O relatório de várias OAEs num arquivo só (capa, índice, mapa de situação, quadro das OAEs, metodologia, a ficha, as fotos e a avaliação de cada uma e o resumo das patologias e intervenções) e a planilha resumo, no modelo do volume enviado em 01/12/2026.');
    if (S.listaErr) return h + '<p class="sup-nota sup-falta">Não deu para ler o cadastro das OAEs (' + x.esc(S.listaErr) + '). <button type="button" class="btn small" data-s="oa-rele">Tentar de novo</button></p>';
    if (!S.lista) return h + '<p class="sup-nota sup-cinza">Lendo o cadastro e as inspeções…</p>';
    var l = volInsp(x);
    if (!l.length) return h + '<p class="sup-nota">Nenhuma inspeção na Norma 010/2024 no site ainda.</p>';
    if (!S.vol) S.vol = { sel: volPadrao(l), capa: '', ocupado: false, msg: '' };
    var V = S.vol, esc = volEscolhidas(x), oc = !!V.ocupado;
    // atalhos por mês: escolhe a inspeção mais nova de cada OAE naquele mês
    var meses = {}; l.forEach(function (r) { var m = r.data.slice(0, 7); meses[m] = (meses[m] || 0) + 1; });
    h += '<div class="sup-chips sup-oa-fil" role="group" aria-label="Escolher pelo mês da inspeção">' + Object.keys(meses).sort().reverse().map(function (m) {
      return '<button type="button" data-s="oa-vol-mes" data-v="' + m + '"' + (oc ? ' disabled' : '') + '>' + MES3[Number(m.slice(5, 7)) - 1] + '/' + m.slice(0, 4) + ' (' + meses[m] + ')</button>';
    }).join('') + '<button type="button" data-s="oa-vol-mes" data-v=""' + (oc ? ' disabled' : '') + '>Nenhuma</button></div>';
    var lin = l.slice().sort(function (a, b) { return (a.o.km == null ? 9999 : a.o.km) - (b.o.km == null ? 9999 : b.o.km) || (a.data < b.data ? 1 : -1); }).map(function (r) {
      var key = r.k + '|' + r.id;
      return '<tr><td><input type="checkbox" data-oa-ck="vol|' + x.esc(key) + '"' + (V.sel[key] ? ' checked' : '') + (oc ? ' disabled' : '') + ' aria-label="Pôr no volume: ' + x.esc(r.o.nome) + ', ' + x.esc(dBr(r.data)) + '"></td>' +
        '<td><b>' + x.esc(r.o.nome) + '</b><small>' + x.esc(r.o.ct) + '</small></td><td class="n">' + (r.o.km != null ? nBr(r.o.km, 2) : '—') + '</td><td>' + x.esc(dBr(r.data)) + '</td><td>' + notaHtml(x, r.nota) + '</td><td class="n">' + (r.nfotos || 0) + '</td></tr>';
    }).join('');
    var nF = esc.reduce(function (t, r) { return t + (r.nfotos || 0); }, 0), dup = {}, rep = esc.filter(function (r) { if (dup[r.k]) return true; dup[r.k] = 1; return false; });
    h += '<div class="sup-tab sup-oa-lista"><table><thead><tr><th><span class="sr-only">No volume</span></th><th>OAE</th><th class="n">km</th><th>Inspeção</th><th>Nota</th><th class="n">Fotos</th></tr></thead><tbody>' + lin + '</tbody></table></div>';
    h += '<div class="sup-f sup-oa-volcapa"><label for="oa-vol-capa">Linhas da capa (uma por linha; em branco = automático)</label><textarea id="oa-vol-capa" rows="2" data-oa="vol:capa"' + (oc ? ' disabled' : '') + ' placeholder="' + x.esc(volCapa(esc).join('\n')) + '">' + x.esc(V.capa || '') + '</textarea></div>';
    h += '<div class="sup-oa-rel"><button type="button" class="btn small primary" data-s="oa-vol-word"' + (oc || !esc.length ? ' disabled' : '') + '>Volume (Word)</button> ' +
      '<button type="button" class="btn small" data-s="oa-vol-xlsx"' + (oc || !esc.length ? ' disabled' : '') + '>Planilha resumo (Excel)</button>' +
      ' <span id="oa-vol-st" class="sup-st' + (V.erro ? ' sup-falta' : '') + '" role="status">' + x.esc(V.msg || (esc.length + (esc.length === 1 ? ' inspeção escolhida' : ' inspeções escolhidas') + ', ' + nF + ' fotos.' + (rep.length ? ' Atenção: ' + eLista(rep.map(function (r) { return r.o.nome; })) + ' com mais de uma inspeção escolhida.' : '') + (nF > 150 ? ' Com tantas fotos, use o computador: o volume fica grande e demora para baixar as fotos.' : ''))) + '</span></div>';
    return h;
  }
  // ---------------- v381 (Sup 48): as NCs das OAEs ligadas ao cadastro, ao croqui e à inspeção
  // os elementos da OAE pelo croqui (os mesmos nomes das partes onde as fotos se põem), na ordem da planta e das outras vistas
  function elementos(o, cad) {
    var l = [], xx = { esc: function (t) { return String(t == null ? '' : t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;'); } };
    VISTAS.forEach(function (v) {
      var op = { vista: v[0], marca: true };
      try { croquiSvg(xx, o || {}, cad || {}, false, op); } catch (e) { return; }
      (op.partes || []).forEach(function (p) { if (p && p.el && !/^Coluna \d+$/.test(p.el) && l.indexOf(p.el) < 0) l.push(p.el); });
    });
    return l;
  }
  // os elementos que fazem sentido em cada grupo de NC (os 7 grupos do contrato, Sup 48)
  var EL_GRUPO = { juntas: /^Junta/, apoios: /^(Encontro|VT-|P\d)/, concreto: /^(Laje|VL-|VT-|Travessa|P\d|Encontro)/, pintura: /^(VL-|VT-|Guarda-corpo|Laje|Travessa|P\d|Encontro)/,
    drenagem: /^(Pista|Laje|Encontro)/, rotina: /^(Pista|Laje|Encontro|Talude)/, pista: /^(Pista|Guarda-corpo|Talude|Encontro|Junta)/ };
  function elemGrupo(key, l) { var re = EL_GRUPO[key]; return (l || []).filter(function (e) { return re ? re.test(e) : true; }); }
  var NC_NOME = { juntas: 'Juntas', apoios: 'Aparelhos de apoio', concreto: 'Concreto', pintura: 'Pintura', drenagem: 'Drenagem', rotina: 'Rotina', pista: 'Pista / guarda-corpo' };
  // o grupo da NC pelo dano da inspeção (família de elementos da Norma e o texto do dano)
  function grupoDoDano(z) {
    var f = String(z.familia || '').toUpperCase(), d = String(z.dano || '');
    if (/JUNTA/.test(f)) return 'juntas';
    if (/APARELHO/.test(f)) return 'apoios';   // sujeira ou detritos no aparelho: item do grupo (apoios.sujeira)
    if (/DRENAG/.test(f)) return 'drenagem';
    if (/vegeta|lixo|entulho|assore|galho|detrito/i.test(d)) return 'rotina';
    if (/PAVIMENTO|GUARDA|BARREIRA|CAL[ÇC]ADA|ATERRO|TALUDE|PASSARELA|ACESSO|DEFENSA|EL[ÉE]TRIC|ILUMINA/.test(f)) return 'pista';
    if (/concreto|armadura|desagreg|nicho|lascad|desplac/i.test(d)) return 'concreto';   // o dano no concreto, mesmo em família metálica (junto ao encontro)
    if (/MET[ÁA]LIC/.test(f) || /pintura|picha/i.test(d)) return 'pintura';
    return 'concreto';
  }
  var IT_RE = {
    juntas: [['berco', /ber[çc]o/i], ['vedacao', /veda[çc]/i], ['pingadeira', /pingadeira/i], ['asfalto', /asfalt|pavimento/i], ['degrau', /degrau/i]],
    apoios: [['sujeira', /sujeira|detrito/i], ['deslocado', /desloc/i], ['rompido', /romp|deform/i], ['berco_ap', /ber[çc]o/i]],
    concreto: [['armadura', /armadura/i], ['desplacamento', /desplac|desagreg|lascad|segrega/i], ['fissuras', /fissur|trinc/i], ['infiltracao', /infiltr|eflores|umidade|mancha|escorr/i]],
    pintura: [['desgastada', /desgast/i], ['manchas', /mancha|sujeira/i], ['pichacao', /picha/i], ['corrosao', /corros|oxida|ferrugem/i]],
    drenagem: [['entupido', /entup|obstru/i], ['quebrado', /quebr|ausen/i], ['curto', /curto/i]],
    rotina: [['lixo', /lixo|entulho|detrito|galho/i], ['assoreamento', /assore/i]],   // a vegetação: tabuleiro ou encontros pela família e pelo lugar (ncPre)
    pista: [['guarda', /guarda|barreira/i], ['buraco', /buraco|trinca|pavimento|panela/i], ['erosao', /eros/i], ['degrau_cab', /degrau/i]]
  };
  var UN_GRUPO = { concreto: 'm²', juntas: 'm', pista: 'm', apoios: 'un', drenagem: 'un' };
  // os elementos citados no dano ("VL-01 a VL-06", "P10 e P11", "P01 a P12", "Encontro 2", "LD e LE"), só os que a OAE tem
  function elemDoDano(z, key, todos) {
    var t = String(z.individuais || '') + ' ; ' + String(z.localizacao || ''), f = String(z.familia || '').toUpperCase(), l = [];
    var poe = function (e) { if (todos.indexOf(e) >= 0 && l.indexOf(e) < 0) l.push(e); };
    var nome = function (pre, n) { return pre === 'P' ? 'P' + Number(n) : pre + '-' + dois(Number(n)); };
    t.replace(/\b(VL|VT|P)-?0*(\d{1,2})\s*(?:a|até)\s*(?:VL|VT|P)?-?0*(\d{1,2})\b/gi, function (m, pre, a, b) {
      pre = pre.toUpperCase(); for (var n = Number(a); n <= Number(b) && n - Number(a) < 60; n++) poe(nome(pre, n)); return m;
    }).replace(/\b(VL|VT|P)-?0*(\d{1,2})\b/gi, function (m, pre, a) { poe(nome(pre.toUpperCase(), a)); return m; });
    var enc = [];
    if (/\bE\s*1\b|Encontro\s*1|E1\b/i.test(t)) enc.push('1');
    if (/\bE\s*2\b|Encontro\s*2|E2\b/i.test(t)) enc.push('2');
    if (/E1 e E2|ambos os (encontros|acessos)/i.test(t)) enc = ['1', '2'];
    enc.forEach(function (n) { poe(key === 'juntas' ? 'Junta E' + n : key === 'pista' || key === 'rotina' ? (/TALUDE|ATERRO/.test(f) ? 'Talude E' + n : 'Encontro ' + n) : 'Encontro ' + n); });
    if (/\bLD\b/.test(t) && (key === 'pista' || key === 'pintura') && /GUARDA|BARREIRA/.test(f)) poe('Guarda-corpo LD');   // a calçada não é o guarda-corpo: fica no texto
    if (/\bLE\b/.test(t) && (key === 'pista' || key === 'pintura') && /GUARDA|BARREIRA/.test(f)) poe('Guarda-corpo LE');
    if (/LAJE/.test(f)) poe('Laje');
    if (/TRAVESSA/.test(f)) poe('Travessa');
    if (/PAVIMENTO/.test(f)) poe('Pista');
    if (/^\s*tod[oa]s?\s*$/i.test(String(z.individuais || ''))) {   // "Todos": todos os do tipo da família (o lugar, "junto ao Encontro 2", fica no texto)
      var pre = /VIGA I|LONGARINA|VIGA MET/.test(f) ? /^VL-/ : /TRANSVERSINA/.test(f) ? /^VT-/ : /PILAR/.test(f) ? /^P\d/ : null;
      if (pre) { l = []; todos.forEach(function (e) { if (pre.test(e)) poe(e); }); }
    }
    return todos.filter(function (e) { return l.indexOf(e) >= 0; });   // na ordem do cadastro
  }
  // a foto de uma figura para a NC: só a que está na lista da Galeria lida agora e não foi apagada (todas: a lista inteira, com as apagadas)
  function ncFid(f, todas) {
    if (!f || !Array.isArray(todas) || !todas.length) return null;
    if (f.fid !== undefined && f.fid !== null) { if (!f.fid) return null; var z = todas.filter(function (q) { return q && q.id === f.fid; })[0]; return z && !z.del ? f.fid : null; }
    return fidAuto(f, todas);
  }
  function ncPre(o, k, s, i, cad, arr) {
    var z = (s.danos || [])[i]; if (!z) return null;
    var key = grupoDoDano(z), d = String(z.dano || ''), f = String(z.familia || '').toUpperCase(), its = [];
    (IT_RE[key] || []).forEach(function (p) { if (p[1].test(d)) its.push(p[0]); });
    if (key === 'rotina' && /vegeta/i.test(d)) its.unshift(/TALUDE|ATERRO|ENCONTRO|CORTINA/.test(f) || /encontro|talude|cabeceira|aterro/i.test(String(z.localizacao || '') + ' ' + String(z.individuais || '')) ? 'veg_encontros' : 'veg_tabuleiro');
    if (key === 'concreto') { var on = /LAJE/.test(f) ? 'laje' : /PILAR|COLUNA/.test(f) ? 'pilar' : /TRAVESSA/.test(f) ? 'travessa' : /ENCONTRO|CORTINA/.test(f) ? 'encontro' : /VIGA|LONGARINA|TRANSVERSINA/.test(f) ? 'viga' : ''; if (on) its.push(on); }
    var q = null, mq = /^\s*~?\s*(\d[\d. ]*(?:,\d+)?)\s*(m²|m2|m³|m3|m|un)\.?\s*$/i.exec(String(z.quant || ''));   // a quantidade inteira ("2 a 5 m" não entra)
    if (mq) mq[1] = mq[1].trim();
    if (mq && /\./.test(mq[1]) && !/^\d{1,3}(\.\d{3})+(,\d+)?$/.test(mq[1]) && !/^\d+\.\d{1,2}$/.test(mq[1])) mq[1] = 'x';   // "1.23,45" e "1.2,5": digitação errada, fica em branco
    if (mq) mq[1] = /^\d{1,3}( \d{3})+(,\d+)?$/.test(mq[1]) ? mq[1].replace(/ /g, '') : /\s/.test(mq[1]) ? 'x' : mq[1];   // "1 234,50": milhar com espaço
    if (mq) {   // "7,15", "7.15" e "1.234,50" pelo nLe; "1.234" sem vírgula é ambíguo (mil ou um e pouco): fica para a pessoa
      var un = mq[2].replace('2', '²').replace('3', '³').toLowerCase(), v = /^\d{1,3}\.\d{3}$/.test(mq[1]) ? NaN : nLe(mq[1]);
      if (isFinite(v) && v > 0 && UN_GRUPO[key] === un) q = v;
    }
    var todos = elementos(o, cad), fotos = []; arr = arr || [];
    figsDoDano(z).forEach(function (n) { var fo = (s.fotos || []).filter(function (q2) { return q2 && q2.n === n; })[0], id = fo ? ncFid(fo, arr) : null; if (id && fotos.indexOf(id) < 0) fotos.push(id); });
    var el = elemDoDano(z, key, todos), ind = String(z.individuais || '').trim();
    // "Elementos" fica no texto, menos quando diz nada ("Todos", "-") ou é só uma lista de códigos toda marcada (VL-01 a VL-04, P10 e P11)
    var cods = [], resto = ind.replace(/\b(VL|VT|P)-?0*(\d{1,2})\s*(?:a|até)\s*(?:VL|VT|P)?-?0*(\d{1,2})\b/gi, function (m, pre, a, b) { pre = pre.toUpperCase(); for (var q2 = Number(a); q2 <= Number(b) && q2 - Number(a) < 60; q2++) cods.push(pre === 'P' ? 'P' + q2 : pre + '-' + dois(q2)); return ' '; })
      .replace(/\b(VL|VT|P)-?0*(\d{1,2})\b/gi, function (m, pre, a) { pre = pre.toUpperCase(); cods.push(pre === 'P' ? 'P' + Number(a) : pre + '-' + dois(Number(a))); return ' '; });
    var soCods = cods.length && /^[\s,;e]*$/i.test(resto) && cods.every(function (c) { return el.indexOf(c) >= 0; });
    var indTx = !ind || soCods || /^(-+|—|não identificad[oa]s?|não individualizad[oa]s?)$/i.test(ind) || (el.length && /^tod[oa]s?$/i.test(ind)) ? '' : ind;   // "Todas" sem nada marcado fica no texto
    var n = (d + (indTx ? ' (' + indTx + ')' : '') + (String(z.localizacao || '').trim() ? ' – ' + String(z.localizacao).trim() : '')).replace(/\s+/g, ' ').trim();
    return { key: key, itens: its, n: n.length > 140 ? n.slice(0, 139) + '…' : n, q: q, elem: el, fotos: fotos, orig: { data: s.data, ec: z.ec || '', dano: i } };
  }
  // a coluna "Não conformidade" dos danos da inspeção: estado 1 ou 2 sugere abrir; 3 abre se quiser; 4 nada
  function ncCel(x, o, k, s, z, i, ncs) {
    var key = grupoDoDano(z), nc = ncs.filter(function (q) { return q.key === key; })[0], ec = notaN(z.ec);
    if (!ec || ec >= 4) return '<small class="sup-cinza">—</small>';   // estado 4 ou "A confirmar": nada, mesmo com NC no grupo
    if (nc) return '<span class="sup-oa-ncj">NC ' + x.esc(nc.st.toLowerCase()) + ' · ' + x.esc(NC_NOME[key]) + '</span>';
    if (!x.api.ncDoDano || !x.api.pode() || S.ed || S.ie) return ec <= 2 ? '<small>sugere NC · ' + x.esc(NC_NOME[key]) + '</small>' : '<small class="sup-cinza">—</small>';
    return '<button type="button" class="btn small' + (ec <= 2 ? ' sup-oa-ncb' : '') + '" data-s="oa-ncdano" data-v="' + i + '" title="Abre a NC na OAE, já preenchida com o dano, para conferir e salvar">Abrir NC · ' + x.esc(NC_NOME[key]) + '</button>';
  }
  function ncsDe(x, o) { return x.api.ncDaOae && o ? x.api.ncDaOae(o.cid, o.pid) : []; }
  function elTxt(l) {
    var out = [], i = 0, m = function (e) { return /^(VL-|VT-|P)(\d+)$/.exec(String(e)); };
    while (i < l.length) {
      var a = m(l[i]), j = i;
      if (a) while (j + 1 < l.length) { var b = m(l[j + 1]); if (!b || b[1] !== a[1] || Number(b[2]) !== Number(m(l[j])[2]) + 1) break; j++; }
      out.push(j - i >= 2 ? l[i] + ' a ' + l[j] : j > i ? l[i] + ', ' + l[j] : lugarTxt({ el: l[i] }));
      i = j + 1;
    }
    return out.length > 1 ? out.slice(0, -1).join(', ') + ' e ' + out[out.length - 1] : out[0] || '';
  }
  // o losango vermelho das NCs no croqui (um por elemento, na parte do meio quando o elemento tem várias), sem pegar o toque
  function camadaNc(x, P, op) {
    if (!op || !op.ncs || !op.ncs.length || op.exporta) return '';
    var out = [], porEl = {};
    op.ncs.forEach(function (nc) { (nc.elem || []).forEach(function (e) { (porEl[e] = porEl[e] || []).push(nc.key); }); });
    op.ncs.forEach(function (nc) {
      (nc.elem || []).forEach(function (e) {
        var ps = P.filter(function (p) { return p.el === e; }); if (!ps.length) return;
        var R = 9, lado = porEl[e], j = lado.indexOf(nc.key), p = ps[Math.floor((ps.length - 1) / 2)];   // duas NCs no mesmo elemento: lado a lado
        var cx = r1(p.x + (j - (lado.length - 1) / 2) * (2 * R + 3)), cy = r1(p.y - Math.min(18, p.r[3] / 2 + 4));
        out.push('<g><title>NC ' + x.esc(nc.st.toLowerCase()) + ' · ' + x.esc(nc.nome) + ' · ' + x.esc(lugarTxt({ el: e })) + '</title><path d="M' + cx + ' ' + r1(cy - R) + 'L' + r1(cx + R) + ' ' + cy + 'L' + cx + ' ' + r1(cy + R) + 'L' + r1(cx - R) + ' ' + cy + 'Z" fill="' + (nc.st === 'Em correção' ? '#2B5797' : '#C62828') + '" stroke="#fff" stroke-width="1.5"/></g>');
      });
    });
    return out.length ? '<g class="sup-oa-nc" pointer-events="none">' + out.join('') + '</g>' : '';
  }
  function ncLista(x, ncs, k) {
    if (!ncs.length) return '';
    var ult = evUltima(k);   // v382: a NC dada por corrigida na última inspeção que a avaliou, ainda aberta no contrato
    return '<div class="sup-oa-ncl"><b>Não conformidades desta OAE</b><ul>' + ncs.map(function (nc) {
      var u = ult[ncId(nc)];
      return '<li><span class="sup-oa-ncd' + (nc.st === 'Em correção' ? ' co' : '') + '" aria-hidden="true"></span><b>' + x.esc(nc.nome) + '</b> · ' + x.esc(nc.st.toLowerCase()) + (nc.desde ? ' desde ' + x.esc(dBr(nc.desde)) : '') +
        ' · ' + (nc.elem.length ? x.esc(elTxt(nc.elem)) : '<em>sem elemento marcado</em>') +
        (u && u.ev === 'corrigida' ? ' · <span class="sup-oa-evt corrigida">corrigida na inspeção de ' + x.esc(dBr(u.data)) + '</span> <small class="sup-cinza">falta fechar no contrato</small>' : '') + '</li>';
    }).join('') + '</ul></div>';
  }

  // ---------------- v382 (Sup 48): a evolução das NCs na inspeção seguinte. A inspeção guarda em s.evol, para cada NC aberta antes dela
  // (os danos já conhecidos), a NC como estava naquele dia (grupo, o que, onde, desde, as fotos de antes) e a evolução: igual, piorou,
  // melhorou ou corrigida, com a observação e as figuras desta inspeção (as fotos de depois). Corrigida não fecha a NC sozinha: o botão
  // leva até ela no contrato, onde a pessoa toca em Corrigida ✓ (o fluxo de sempre, com o Desfazer). A NC fechada sai do croqui e fica na
  // "Evolução das não conformidades" da aba Inspeções, com a data e as fotos de antes e de depois.
  var EV = [['igual', 'Igual'], ['piorou', 'Piorou'], ['melhorou', 'Melhorou'], ['corrigida', 'Corrigida']];
  function evNome(v) { var a = EV.filter(function (e) { return e[0] === v; })[0]; return a ? a[1] : 'Não avaliada'; }
  function ncId(nc) { return nc.nid || nc.key + '|' + (nc.desde || ''); }   // a ocorrência (nid desde a v382; grupo|desde nas NCs antigas)
  // conhecida = aberta antes do dia da inspeção, e não nascida de um dano desta mesma inspeção. Sem a data de abertura vale a do dano
  // de origem; sem as duas, é das NCs antigas (abertas antes de 24/11/2026, quando a data passou a ser gravada)
  var NC_SEM_DATA = '2026-11-24';
  function evVale(e, data) {
    if (!e) return false;
    var lim = e.desde || (e.orig && e.orig.data) || NC_SEM_DATA;
    return (!data || lim < data) && !(e.orig && e.orig.data && e.orig.data === data);
  }
  function evFoto(nc) { return { id: ncId(nc), nid: nc.nid || '', key: nc.key, nome: nc.nome, desde: nc.desde || '', st: nc.st, elem: (nc.elem || []).slice(0, 80), oque: nc.oque || '', fotos: (nc.fotos || []).slice(0, 12), orig: nc.orig && nc.orig.data ? { data: nc.orig.data, ec: nc.orig.ec || '' } : null }; }
  // as NCs conhecidas da inspeção: as gravadas nela e, em edição, as abertas agora (a gravada fica como estava no dia)
  function evolLista(x, o, s, ed) {
    var l = (s.evol || []).filter(function (e) { return e && e.id && (ed ? evVale(e, s.data) : !!e.ev); }), ids = {};
    l.forEach(function (e) { ids[e.id] = 1; });
    if (ed && o && o.cid) ncsDe(x, o).forEach(function (nc) { var e = evFoto(nc); if (!ids[e.id] && evVale(e, s.data)) { ids[e.id] = 1; l.push(e); } });
    return l;
  }
  function evEntra(x, id) {   // a entrada da NC no rascunho (S.ie.evol), criada na primeira resposta
    if (!S.ie) return null;
    var l = S.ie.evol = Array.isArray(S.ie.evol) ? S.ie.evol : [], e = l.filter(function (z) { return z && z.id === id; })[0];
    if (e) return evVale(e, S.ie.data) ? e : null;
    var c = evolLista(x, acha(x, S.ieOae), S.ie, true).filter(function (z) { return z.id === id; })[0];
    if (!c) return null;
    e = clone(c); e.ev = ''; l.push(e); return e;
  }
  // a última avaliação de cada NC (inspsDe vem da mais nova para a mais antiga)
  function evUltima(k) {
    var u = {}; if (!k) return u;
    inspsDe(k).forEach(function (r) { var s = r.dados || {}; if (s.tipo === 'antiga') return; (s.evol || []).forEach(function (e) { if (e && e.id && e.ev && !u[e.id]) u[e.id] = { ev: e.ev, data: s.data }; }); });
    return u;
  }
  function evAbertas(x, o) { var m = {}; if (o && o.cid) ncsDe(x, o).forEach(function (nc) { m[ncId(nc)] = nc; }); return m; }
  function evDiam(e, nc) { return '<span class="sup-oa-ncd' + (!nc ? ' ok' : nc.st === 'Em correção' ? ' co' : '') + '" aria-hidden="true"></span>'; }
  function evolEd(x, o, k, s) {
    var l = evolLista(x, o, s, true); if (!l.length) return '';
    var dis = S.grav ? ' disabled' : '', feitas = l.filter(function (e) { return e.ev; }).length;
    return '<section class="sup-pcard sup-oa-evs"><div class="sup-oa-h"><b>Danos já conhecidos: as NCs abertas antes desta inspeção</b><small>' + feitas + ' de ' + l.length + ' avaliada' + (l.length > 1 ? 's' : '') + '</small></div>' +
      '<p class="sup-nota sup-cinza">Como está cada NC agora? Em "Fig." vão os números das fotos desta inspeção que mostram como ficou. A NC sem resposta não entra na inspeção. Corrigida não fecha a NC sozinha: depois de salvar, feche no contrato (Corrigida ✓).</p>' +
      l.map(function (e) {
        var id = x.esc(e.id), pid = 'oa-ev-' + String(e.id).replace(/[^\w-]/g, '_');
        return '<div class="sup-oa-ev"><div class="sup-oa-evh1">' + evDiam(e, e) + '<b>' + x.esc(e.nome) + '</b> · ' + x.esc(String(e.st || 'Aberta').toLowerCase()) + (e.desde ? ' desde ' + x.esc(dBr(e.desde)) : '') + ' · ' + (e.elem && e.elem.length ? x.esc(elTxt(e.elem)) : '<em>sem elemento marcado</em>') +
          (e.oque ? '<small>' + x.esc(e.oque) + '</small>' : '') + '</div>' +
          '<div class="sup-seg sup-oa-evb" role="group" aria-label="Evolução da NC ' + x.esc(e.nome) + '">' + EV.map(function (v) { return '<button type="button" data-s="oa-ev" data-v="' + id + '" data-i="' + v[0] + '" aria-pressed="' + (e.ev === v[0]) + '"' + dis + '>' + v[1] + '</button>'; }).join('') + '</div>' +
          (e.ev ? '<div class="sup-oa-evc"><div class="sup-f"><label for="' + pid + '-o">Observação</label><input type="text" id="' + pid + '-o" data-oa="i:ev:' + id + ':obs" data-oat="t" maxlength="300" value="' + x.esc(e.obs || '') + '"' + dis + '></div>' +
            '<div class="sup-f sup-oa-evfig"><label for="' + pid + '-f">Fig.</label><input type="text" id="' + pid + '-f" data-oa="i:ev:' + id + ':fig" data-oat="t" maxlength="60" value="' + x.esc(e.fig || '') + '"' + dis + '></div></div>' : '') + '</div>';
      }).join('') + '</section>';
  }
  function evolVer(x, o, k, s) {
    var l = evolLista(x, o, s, false); if (!l.length) return '';
    var ab = evAbertas(x, o), livre = !S.ed && !S.ie && x.api.ncIr, ult = evUltima(k);
    return '<section class="sup-pcard sup-oa-evs"><div class="sup-oa-h"><b>Evolução das NCs já conhecidas</b><small>' + l.length + '</small></div>' +
      tabela(x, [['nome', 'Grupo', function (v, e) { return evDiam(e, ab[e.id]) + '<b>' + x.esc(v || '') + '</b>' + (e.desde ? '<small>aberta desde ' + x.esc(dBr(e.desde)) + '</small>' : ''); }],
        ['elem', 'Onde', function (v) { return v && v.length ? x.esc(elTxt(v)) : '<small class="sup-cinza">—</small>'; }],
        ['ev', 'Evolução', function (v) { return '<span class="sup-oa-evt ' + x.esc(v) + '">' + x.esc(evNome(v)) + '</span>'; }],
        ['obs', 'Observação'], ['fig', 'Fig.'],
        ['id', 'No contrato', function (v, e) {
          var nc = ab[v]; if (!nc) return '<small class="sup-cinza">fechada</small>';
          var u = ult[v], fecha = e.ev === 'corrigida' && u && u.ev === 'corrigida' && x.api.pode();   // só a última avaliação da NC manda fechar
          var bt = !livre ? '' : ' <button type="button" class="btn small' + (fecha ? ' sup-oa-ncb' : '') + '" data-s="oa-ncir" data-v="' + x.esc(v) + '"' + (fecha ? ' data-i="fecha"' : '') + '>' + (fecha ? 'Fechar a NC' : 'Ver a NC') + '</button>';
          return '<small>' + x.esc(nc.st.toLowerCase()) + (e.ev === 'corrigida' && u && u.ev !== 'corrigida' ? ' · depois: ' + x.esc(evNome(u.ev).toLowerCase()) + ' em ' + x.esc(dBr(u.data)) : '') + '</small>' + bt;
        }]], l) + '</section>';
  }
  // o histórico da OAE: cada NC avaliada, inspeção por inspeção, com as fotos de antes (as da NC) e as de depois (as figuras da avaliação)
  function evolHist(x, o, k) {
    var g = {}, ordem = [];
    inspsDe(k).slice().reverse().forEach(function (r) {   // da mais antiga para a mais nova
      var s = r.dados || {}; if (s.tipo === 'antiga') return;
      (s.evol || []).forEach(function (e) {
        if (!e || !e.id || !e.ev) return;
        var h = g[e.id]; if (!h) { h = g[e.id] = { e: e, passos: [] }; ordem.push(e.id); }
        h.e = e;   // o nome, o onde e o que: como na avaliação mais recente
        h.passos.push({ data: s.data, ev: e.ev, obs: e.obs || '', fig: e.fig || '', s: s, e: e });
      });
    });
    if (!ordem.length) return '';
    carregaFotos(x, k);
    var todas = fotosTodas(k), ab = evAbertas(x, o);
    var viva = function (id) { var z = todas ? todas.filter(function (q) { return q.id === id; })[0] : null; return !!(z && !z.del); };
    var mini = function (id, rot) { return '<button type="button" class="sup-oa-fbig sup-oa-fsm" data-s="oa-fver" data-v="' + x.esc(id) + '" aria-label="' + x.esc(rot) + '"><span class="nc-ft" data-foto="' + x.esc(id) + '"><img alt=""></span></button>'; };
    return '<section class="sup-pcard sup-oa-evhist"><div class="sup-oa-h"><b>Evolução das não conformidades</b><small>' + ordem.length + '</small></div>' +
      '<p class="sup-nota sup-cinza">Cada NC desta OAE, inspeção por inspeção. As fotos de antes são as da NC; as de depois, as figuras da inspeção que a deu por corrigida (ou da última que a avaliou).</p><ul class="sup-oa-evl">' + ordem.map(function (id) {
        var h = g[id], e = h.e, nc = ab[id], ult = h.passos[h.passos.length - 1];
        // antes: as fotos da NC na primeira avaliação que as tem (ainda na Galeria); depois: as figuras da correção mais recente que
        // ainda têm foto, senão as da avaliação mais recente com foto
        var antes = [], dAntes = '', depois = [], dDepois = '';
        if (todas) {
          h.passos.some(function (p) { var l = ((p.e && p.e.fotos) || []).filter(viva).slice(0, 4); if (l.length) { antes = l; dAntes = p.data; } return l.length; });
          var figsDe = function (p) { var l = []; figsCol(p.fig).forEach(function (n) { var fo = (p.s.fotos || []).filter(function (q) { return q && q.n === n; })[0], fid = !fo ? null : fo.fid !== undefined && fo.fid !== null ? fo.fid || null : fidAuto(fo, todas); if (fid && viva(fid) && l.indexOf(fid) < 0 && l.length < 4) l.push(fid); }); return l; };
          var rev = h.passos.slice().reverse();
          rev.filter(function (p) { return p.ev === 'corrigida'; }).concat(rev.filter(function (p) { return p.ev !== 'corrigida'; })).some(function (p) { var l = p.fig ? figsDe(p) : []; if (l.length) { depois = l; dDepois = p.data; } return l.length; });
        }
        var sit = nc ? (nc.st === 'Em correção' ? 'em correção no contrato' : 'aberta no contrato') + (ult.ev === 'corrigida' ? ' · falta fechar (Corrigida ✓)' : '') : 'fechada no contrato';
        return '<li>' + evDiam(e, nc) + '<div class="sup-oa-evi"><div><b>' + x.esc(e.nome) + '</b>' + (e.desde ? ' · aberta em ' + x.esc(dBr(e.desde)) : '') + ' · ' + (e.elem && e.elem.length ? x.esc(elTxt(e.elem)) : '<em>sem elemento marcado</em>') + (e.oque ? '<small>' + x.esc(e.oque) + '</small>' : '') + '</div>' +
          '<ol class="sup-oa-evp">' + h.passos.map(function (p) { return '<li><b>' + x.esc(dBr(p.data)) + '</b> <span class="sup-oa-evt ' + x.esc(p.ev) + '">' + x.esc(evNome(p.ev)) + '</span>' + (p.obs ? ' ' + x.esc(p.obs) : '') + (p.fig ? ' <small>(Fig. ' + x.esc(p.fig) + ')</small>' : '') + '</li>'; }).join('') + '</ol>' +
          (antes.length || depois.length ? '<div class="sup-oa-evf">' + (antes.length ? '<span>Antes (fotos da NC na inspeção de ' + x.esc(dBr(dAntes)) + ')</span>' + antes.map(function (f, j) { return mini(f, 'Foto ' + (j + 1) + ' da NC ' + e.nome + ' (antes)'); }).join('') : '') +
            (depois.length ? '<span>Depois (inspeção de ' + x.esc(dBr(dDepois)) + ')</span>' + depois.map(function (f, j) { return mini(f, 'Foto ' + (j + 1) + ' da NC ' + e.nome + ' (depois)'); }).join('') : '') + '</div>' : '') +
          '<small class="sup-oa-evsit">' + x.esc(sit) + '</small></div></li>';
      }).join('') + '</ul></section>';
  }
  function ncDoDanoAcao(x, k, i) {
    var o = acha(x, k), r = inspsDe(k).filter(function (z) { return z.id === S.insp; })[0], cr = cadDe(k);
    if (!o || !r || !r.dados || !x.api.ncDoDano) return;
    var z = (r.dados.danos || [])[Number(i)], figs = z ? figsDoDano(z) : [], semFotos = false;
    var ins = S.insp;
    if (S.ncVai && S.ncVai.k === k && S.ncVai.ins === ins && S.ncVai.i === String(i)) return;   // o mesmo toque duas vezes; outro dano ou outra inspeção troca a operação
    var se = S.ses, eu = S.ncVai = { k: k, ins: ins, i: String(i) };
    var vale = function () { return se === S.ses && S.ncVai === eu && S.vista === k && S.insp === ins && !S.ie && !S.ed; };   // e ninguém começou a editar   // a mesma pessoa, a mesma OAE e a mesma inspeção
    // as fotos do dano: a lista da Galeria lida agora (a figura sem o id gravado se acha pelo nome; a apagada não entra)
    (figs.length && x.api.oaeFotos ? Promise.resolve(x.api.oaeFotos(o.cid, o.pid, true)).then(function (l) { if (!Array.isArray(l)) { semFotos = true; return []; } return l; }, function () { semFotos = true; return []; }) : Promise.resolve([]))
      .then(function (arr) {
        if (!vale()) return;   // trocou a pessoa, a OAE ou a inspeção no meio: não abre nada
        var pre = ncPre(o, k, r.dados, Number(i), cr && cr.dados ? cr.dados : {}, arr); if (!pre) return;
        return x.api.ncDoDano(o.cid, o.pid, pre.key, pre).then(function (ja) {
          if (se !== S.ses) return;
          if (ja === 'ja') x.api.toast('Já há NC ' + NC_NOME[pre.key] + ' aberta nesta OAE: ela está aberta na tela.', 6000);
          else x.api.toast('NC em rascunho, preenchida com o dano' + (semFotos ? ' (não deu para conferir as fotos da Galeria: ponha na NC se precisar)' : figs.length && !pre.fotos.length ? ' (as fotos do dano não estão na Galeria)' : '') + '. Confira e toque em Salvar.', 8000);
        });
      }).catch(function (e) { if (se === S.ses) x.api.toast('Não deu para abrir a NC: ' + x.erroTxt(e), 6000); }).then(function () { if (S.ncVai === eu) S.ncVai = null; });
  }
  function acao(x, a, b) {
    var v = b.getAttribute('data-v');
    if (a !== 'oa-ncdano') S.ncVai = null;   // v381: qualquer outro toque na página (editar, cancelar, voltar, trocar de aba) cancela a abertura pendente da NC
    var es = function (t) { return window.CSS && CSS.escape ? CSS.escape(t) : t; }, di = b.getAttribute('data-i');
    var zona = !b.closest ? null : b.closest('.sup-oa-tw') ? '.sup-oa-tw' : b.closest('.sup-oa-cq2') && !b.closest('.sup-oa-cqd') ? '.sup-oa-cq2 > div + div' : null;
    try { acao0(x, a, b, v); } finally { if (b.tagName === 'BUTTON' || b.tagName === 'TR') refoca(b.tagName.toLowerCase() + '[data-s="' + a + '"]' + (v != null ? '[data-v="' + es(v) + '"]' : '') + (di != null ? '[data-i="' + es(di) + '"]' : ''), zona); else refoca('.sup-oa-cheia [data-esc-fecha]'); }
  }
  function acao0(x, a, b, v) {
    if (a === 'oa-fil') { S.fil = v; x.redesenha(); }
    else if (a === 'oa-rele') { S.listaErr = ''; carregaLista(x, true); x.redesenha(); }
    else if (a === 'oa-rele-oae') { carregaOae(x, v, true); x.redesenha(); }
    else if (a === 'oa-aba') { if (S.aba !== v) { S.aba = v; S.insp = ''; S.cq.cheia = false; } x.redesenha(); }
    else if (a === 'oa-insp') { S.aba = 'insp'; S.insp = v || ''; S.iaba = 'notas'; x.redesenha(); }
    else if (a === 'oa-iaba') { S.iaba = v; x.redesenha(); }
    else if (a === 'oa-ed' && S.ie) { x.api.toast('Salve ou cancele a inspeção antes de editar o cadastro.', 5000); }
    else if (a === 'oa-ed') { if (!x.api.pode()) return; var cr = cadDe(v); S.ed = clone(cr ? cr.dados : { origem: 'cadastro pelo site', ident: {}, tramos: [], elementos: [], croqui: {} }); S.ed.croqui = S.ed.croqui || {}; S.edOae = v; S.edVer = cr ? cr.versao : 0; S.edSujo = false; S.edBad = {}; S.edMsg = ''; x.redesenha(); }
    else if (S.grav && /^oa-(cancela|mais|tira)$/.test(a)) return;
    else if (a === 'oa-cancela') { if (S.edSujo && !window.confirm('Descartar as mudanças do cadastro?')) return; S.ed = null; S.edOae = ''; S.edSujo = false; S.edBad = {}; x.redesenha(); }
    else if (a === 'oa-salva') salva(x, v);
    else if (a === 'oa-mais' && S.ed) { (S.ed[v] = S.ed[v] || []).push(v === 'tramos' ? { tramo: String(S.ed[v].length + 1) } : {}); S.edSujo = true; x.redesenha(); }
    else if (a === 'oa-tira' && S.ed) { (S.ed[v] || []).splice(Number(b.getAttribute('data-i')), 1); S.edSujo = true; x.redesenha(); }
    else if (a === 'oa-cfil') { S.cFil = v; x.redesenha(); }
    // v377: a inspeção pelo site e as fotos no croqui
    else if (a === 'oa-inova') { if (!x.api.pode()) return; if (S.ed || S.ie) { x.api.toast('Salve ou cancele o que está em edição antes.', 5000); return; } S.ie = novaInsp(x, S.vista); S.ieNums0 = {}; S.ieFalta0 = {}; S.ieOrfaOk = ''; S.ieOae = S.vista; S.ieId = ''; S.ieVer = 0; S.ieNova = true; S.ieSujo = false; S.ieMsg = ''; S.ieAteRuim = false; S.aba = 'insp'; S.insp = ''; S.iaba = 'notas'; x.redesenha(); }
    else if (a === 'oa-ied') { if (!x.api.pode()) return; if (comecaIe(x, S.vista, v)) { S.insp = v; S.aba = 'insp'; x.redesenha(); } }
    else if (a === 'oa-iapaga') apagaInsp(x, S.vista, v);
    else if (a === 'oa-rel' || a === 'oa-ficha') relMonta(x, S.vista, v, a === 'oa-rel' ? 'docx' : 'xlsx');
    else if (a === 'oa-pares-ok' && S.ie && !S.grav) { S.ieParesOk = drSig(S.ie); S.ie.pares_conferir = false; S.ieSujo = true; x.redesenha(); }   // v380
    else if (a === 'oa-ncdano') ncDoDanoAcao(x, S.vista, v);   // v381
    else if (a === 'oa-ev') {   // v382: a evolução da NC já conhecida (tocar de novo na marcada tira a resposta)
      if (!S.ie || S.grav || S.ieOae !== S.vista) return;
      var ev = evEntra(x, v), evv = b.getAttribute('data-i'); if (!ev || !EV.some(function (q) { return q[0] === evv; })) return;
      ev.ev = ev.ev === evv ? '' : evv; S.ieSujo = true; S.ieMsg = ''; x.redesenha();
    }
    else if (a === 'oa-ncir') {   // v382: leva até a NC no contrato (fechar é com o Corrigida ✓ de lá)
      if (S.ed || S.ie) { x.api.toast('Salve ou cancele o que está em edição antes.', 5000); return; }
      var oi = acha(x, S.vista), ne = evAbertas(x, oi)[v], rr = ne && x.api.ncIr ? x.api.ncIr(oi.cid, oi.pid, ne.key, v) : false;
      if (rr === 'outra') { x.api.toast('A NC deste grupo não é mais a avaliada nesta inspeção (foi fechada ou trocada).', 7000); x.redesenha(); return; }
      if (!rr) { x.api.toast('Não deu para abrir a NC no contrato.', 5000); return; }
      x.api.toast(rr === 'rasc' ? 'A NC está aberta na tela, com mudanças em rascunho neste aparelho: salve ou descarte o rascunho antes de marcar Corrigida ✓.' : b.getAttribute('data-i') === 'fecha' ? 'A NC está aberta na tela: toque em Corrigida ✓ para fechar.' : 'A NC está aberta na tela.', 9000);
    }
    else if (a === 'oa-vol-word' || a === 'oa-vol-xlsx') volMonta(x, a === 'oa-vol-word' ? 'docx' : 'xlsx');   // v380
    else if (a === 'oa-vol-mes') { if (S.vol && !S.vol.ocupado) { var l0 = volInsp(x), sel = {}, vi = {}; if (v) l0.filter(function (r) { return r.data.slice(0, 7) === v; }).sort(function (p, q) { return p.data < q.data ? 1 : -1; }).forEach(function (r) { if (!vi[r.k]) { vi[r.k] = 1; sel[r.k + '|' + r.id] = 1; } }); S.vol.sel = sel; S.vol.msg = ''; S.vol.erro = false; x.redesenha(); } }
    else if (a === 'oa-fver') { var fl = (fotosDe(S.vista) || []).map(function (z) { return z.id; }), oo = acha(x, S.vista); if (fl.indexOf(v) < 0) { x.api.toast('Esta foto não está mais na Galeria.', 5000); return; } if (x.api.oaeVerFoto) x.api.oaeVerFoto(fl, v, 'Fotos de ' + (oo ? oo.nome : 'OAE')); }
    else if (a === 'oa-cq-vista') { S.cq.vista = v; S.cq.parte = null; x.redesenha(); cqVeSel(false); }
    else if (a === 'oa-cq-zoom') {
      var z0 = ZOOM.indexOf(S.cq.zoom) >= 0 ? S.cq.zoom : 1, i0 = ZOOM.indexOf(z0), z1 = v === '0' ? 1 : ZOOM[Math.max(0, Math.min(ZOOM.length - 1, i0 + Number(v)))];
      if (z1 === z0) return;
      var m0 = cqMeio();   // o ponto do desenho no meio do que se vê continua no meio (nos dois sentidos); o zoom não pula para o pino
      S.cq.zoom = z1; x.redesenha(); cqPoeMeio(m0);
      var mz = '[data-s="oa-cq-zoom"][data-v="' + v + '"]:not([disabled])';   // v410 (2ª revisão): no limite (400% ou 100%) o foco vai para o outro botão
      refoca([].some.call(document.querySelectorAll('.sup-pg ' + mz), function (z) { return z.getClientRects().length; }) ? mz : '[data-s="oa-cq-zoom"]:not([disabled])');
    }
    else if (a === 'oa-cq-cheia') { S.cq.cheia = !S.cq.cheia; x.redesenha(); cqVeSel(false); refoca('[data-s="oa-cq-cheia"]'); }
    else if (a === 'oa-cq-solta') { S.cq.parte = null; x.redesenha(); focoFaixa(S.cq.sel); }
    else if (a === 'oa-frele') { delete S.fp[S.vista]; carregaFotos(x, S.vista); x.redesenha(); }
    else if (a === 'oa-fatual') { var kf = (S.ie && S.ieOae) || S.vista; delete S.fp[kf]; carregaFotos(x, kf, true); x.redesenha(); }   // v399 (O7)
    else if (a === 'oa-cq-ir' && S.ie && (S.ieNova || S.ieId !== v)) { x.api.toast('Salve ou descarte a inspeção em edição' + (S.ie.data ? ' (' + dBr(S.ie.data) + ')' : '') + ' antes de marcar as fotos de outra.', 6000); }
    else if (a === 'oa-cq-ir') {
      var rr = inspsDe(S.vista).filter(function (z) { return z.id === v; })[0], nn = Number(b.getAttribute('data-n')), src = S.ie && S.ieId === v ? S.ie : rr && rr.dados, ff = src ? (src.fotos || []).filter(function (f) { return f.n === nn; })[0] : null;
      S.aba = 'croqui'; S.cq.insp = v; S.cq.sel = nn; S.cq.parte = null; S.cq.recem = null; if (ff && ff.lugar && ff.lugar.vista) S.cq.vista = ff.lugar.vista; x.redesenha(); cqVeSel(true);
    }
    else if (S.grav && /^oa-(i(cancela|mais|tira)|fadd|cq-(sel|p|gira|tira|conf|confall))$/.test(a)) return;
    else if (a === 'oa-cq-sel') {
      var n = Number(v);
      var doPino = !!(b.closest && b.closest('svg'));   // v410 (2ª revisão): o pino já no desenho só escolhe a foto, não a muda de lugar
      if (S.cq.parte && x.api.pode() && !doPino) { cqPoe(x, n, S.cq.parte); S.cq.sel = n; }
      else if (doPino && S.cq.parte) { S.cq.parte = null; S.cq.sel = n; S.cq.recem = null; }
      else if (S.cq.sel === n) { S.cq.sel = null; S.cq.recem = null; }   // tocar de novo na foto escolhida solta a escolha (o lugar fica)
      else {
        S.cq.sel = n; S.cq.recem = null;
        var lv = cqLugarVer(n); if (lv && lv.vista && lv.vista !== S.cq.vista) { S.cq.vista = lv.vista; S.cq.parte = null; }   // v410 (Astra): a vista do lugar (ou da sugestão) da foto
      }
      x.redesenha(); cqVeSel(!!(b.closest && b.closest('.sup-oa-fl')));
    }
    else if (a === 'oa-cq-fim') { var n0 = S.cq.sel; S.cq.sel = null; S.cq.recem = null; S.cq.parte = null; x.redesenha(); focoFaixa(n0); }
    else if (a === 'oa-cq-p') {
      if (!x.api.pode()) return;
      // a foto escolhida acabou de ser marcada: o toque noutra parte começa a próxima (para mudar o lugar dela, escolha a foto de novo)
      if (S.cq.sel != null && S.cq.recem === S.cq.sel) { S.cq.sel = null; S.cq.recem = null; S.cq.parte = v; }
      else if (S.cq.sel != null) cqPoe(x, S.cq.sel, v); else S.cq.parte = v;
      x.redesenha();
    }
    else if (/^oa-cq-(gira|tira|conf|confall)$/.test(a)) {
      if (!x.api.pode() || !comecaIe(x, S.vista, S.cq.insp)) return;
      var cd = cadDe(S.vista), dd = cd ? cd.dados : {};
      if (a === 'oa-cq-confall') (S.ie.fotos || []).forEach(function (f) { if (!f.lugar) { var g = sugere(f.legenda, dd); if (g) { f.lugar = g; if (f.n === S.cq.sel) S.cq.recem = f.n; } } });
      else {
        var f = cqFoto(S.cq.sel); if (!f) return;
        if (a === 'oa-cq-gira') { if (!f.lugar) return; f.lugar.ang = semDir(f.lugar) ? 0 : ((Number(f.lugar.ang) || 0) + Number(v) + 360) % 360; }   // o 1º toque mostra a seta (para frente); os outros giram
        else if (a === 'oa-cq-tira') { delete f.lugar; S.cq.recem = null; }
        else { var g2 = sugere(f.legenda, dd); if (!g2) return; f.lugar = g2; S.cq.vista = g2.vista; S.cq.recem = f.n; }   // confirmada: o próximo toque começa outra foto
      }
      S.ieSujo = true; S.ieMsg = ''; x.redesenha(); if (a === 'oa-cq-conf') cqVeSel(false);
    }
    else if (a === 'oa-isalva') salvaInsp(x, S.ieOae);
    else if (a === 'oa-icancela') { if (S.ieSujo && !window.confirm(S.ieNova ? 'Descartar a nova inspeção?' : 'Descartar as mudanças da inspeção?')) return; var nv = S.ieNova; ieSai(); if (nv) S.insp = ''; x.redesenha(); }
    else if (a === 'oa-imais' && S.ie) { (S.ie[v] = S.ie[v] || []).push(v === 'notas' ? { regiao: '', familia: '', individuais: '', nota: null } : {}); S.ieSujo = true; x.redesenha(); }
    else if (a === 'oa-itira' && S.ie) {
      var ii = Number(b.getAttribute('data-i')), lst = S.ie[v] || [];
      if (v === 'fotos' && lst[ii]) {
        var nf = lst[ii].n, onde = ondeCita(S.ie, nf);
        if (onde.length && !window.confirm('A Fig. ' + nf + ' é citada em: ' + onde.join(', ') + '. Tirar mesmo assim? (O número ' + nf + ' não será usado de novo nesta inspeção; acerte os textos que a citam.)')) return;
        S.ie.fig_max = Math.max(Number(S.ie.fig_max) || 0, nf);
      }
      lst.splice(ii, 1); S.ieSujo = true; x.redesenha();
    }
    else if (a === 'oa-fadd' && S.ie) {
      var z = (fotosDe(S.ieOae) || []).filter(function (q) { return q.id === v; })[0]; if (!z) return;
      if (!noCampo(dLoc(z.em), S.ie)) { x.api.toast('Esta foto é de outro dia (' + dBr(dLoc(z.em)) + '); a ida a campo é de ' + campoTxt(S.ie) + '. Se durou mais de um dia, preencha o "Até".', 7000); x.redesenha(); return; }
      var n2 = proxFig(S.ie); S.ie.fig_max = n2; (S.ieNums0 = S.ieNums0 || {})[n2] = 1;
      (S.ie.fotos = S.ie.fotos || []).push({ n: n2, legenda: 'Fig. ' + n2 + ' - ', arquivo: (z.autor ? z.autor + ' · ' : '') + (z.nome || ''), km: z.km != null ? nBr(z.km, 2) : '', fid: z.id, site: true, data_foto: dLoc(z.em) });
      S.ieSujo = true; x.redesenha();
    }
    else if (a === 'oa-cgrava') cargaGrava(x);
  }
  function muda(x, t) {
    if (t.hasAttribute('data-oa-arq')) { var fl = t.files && t.files[0]; t.value = ''; cargaLe(x, fl); return; }
    if (t.hasAttribute('data-oa-ck') && /^vol\|/.test(t.getAttribute('data-oa-ck'))) {   // v380: as inspeções do volume
      var vk = t.getAttribute('data-oa-ck'), vkk = vk.slice(4), vo = vkk.split('|')[0];
      if (S.vol && !S.vol.ocupado) {
        if (t.checked) { Object.keys(S.vol.sel).forEach(function (q) { if (q.split('|')[0] === vo) delete S.vol.sel[q]; }); S.vol.sel[vkk] = 1; }   // uma inspeção por OAE: a outra da mesma OAE sai
        else delete S.vol.sel[vkk];
        S.vol.msg = ''; S.vol.erro = false; x.redesenha();
      }
      var nv = [].filter.call(document.querySelectorAll('[data-oa-ck]'), function (z) { return z.getAttribute('data-oa-ck') === vk; })[0]; if (nv) nv.focus();
      return;
    }
    if (t.hasAttribute('data-oa-ck')) {
      var ck = t.getAttribute('data-oa-ck'); S.cMarca[ck] = t.checked; x.redesenha();
      var n = [].filter.call(document.querySelectorAll('[data-oa-ck]'), function (z) { return z.getAttribute('data-oa-ck') === ck; })[0]; if (n) n.focus();
      return;
    }
    if (t.hasAttribute('data-oa')) campoMuda(x, t);
  }
  function pagina(x) {
    var p = x.pg(); S.api = x.api;
    if (p !== 'oaes-vol') volPara();   // v380: fora da página do volume, a montagem para
    if (p !== 'oae:' + S.vista) S.ncVai = null;   // v381: outra página (lista, carga, volume, outra OAE) cancela a abertura pendente da NC
    if (p === 'oaes-carga') return pagCarga(x);
    if (p === 'oaes-vol') return pagVol(x);
    if (p.indexOf('oae:') === 0) { var k = p.slice(4); if (S.edOae && S.edOae !== k) { S.ed = null; S.edOae = ''; S.edSujo = false; S.edBad = {}; } if (S.ieOae && S.ieOae !== k) ieSai(); if (S.vista !== k) { S.vista = k; S.aba = 'cad'; S.insp = ''; S.cq = { insp: '', vista: 'planta', sel: null, parte: null, partes: [] }; } return pagOae(x, k); }
    S.vista = '';
    return lista(x);
  }
  function sujo() { return !!((S.ed && S.edSujo) || (S.ie && S.ieSujo)); }
  function editando() { return !!(S.ed || S.ie || S.cVai); }
  function sai() { volPara(); S.ncVai = null; S.ed = null; S.edOae = ''; S.edSujo = false; S.edBad = {}; S.edMsg = ''; ieSai(); }

  window.SupOaes = { kmNum: kmNum, incMotivo: incMotivo, pagina: pagina, acao: acao, muda: muda, campo: campoMuda, conta: conta, zera: zera, sujo: sujo, editando: editando, sai: sai, podeSair: podeSair, elementos: elementos, elemGrupo: elemGrupo,
    _t: { nLe: nLe, nBr: nBr, medidas: medidas, croquiSvg: croquiSvg, oaes: oaes, poe: poe, notaN: notaN, notaFinal: notaFinal, sugere: sugere, nomeBase: nomeBase, fidAuto: fidAuto, olhaTxt: olhaTxt, figsCitadas: figsCitadas, grupoDoDano: grupoDoDano, elemDoDano: elemDoDano, ncPre: ncPre, elTxt: elTxt, evVale: evVale, evFoto: evFoto, figsCol: figsCol } };
})();
