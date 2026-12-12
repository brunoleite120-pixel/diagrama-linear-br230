/* v376 (pranchas Sup 39–49 do canvas de Medições, aprovadas em 12/12/2026: "sim para todas, pode implantar"): OAEs · P09 e P14A.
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
   pelo celular; v378 relatórios (P14A, P09, relatório fotográfico situado); v379 a NC ligada ao elemento; v380 medição e pacote. */
(function () {
  'use strict';

  var NOTA = { 1: 'Crítica', 2: 'Ruim', 3: 'Regular', 4: 'Boa', 5: 'Excelente' };
  var ORIG_CARGA = 'carga de 12/12/2026 (pastas da equipe)';
  // o que se edita no cadastro: [caminho, rótulo, tipo ('n' número | 't' texto), dica]
  var IDENT = [['ident.sge', 'Código SGE', 't'], ['ident.snv', 'SNV', 't'], ['ident.municipio', 'Município', 't'], ['ident.tipo', 'Tipo de estrutura', 't'],
    ['ident.material', 'Material', 't'], ['ident.ext', 'Extensão medida em campo (m)', 'n'], ['ident.larg', 'Largura medida em campo (m)', 'n'], ['anexoA.coord_croqui', 'Coordenadas (croqui)', 't']];
  var CROQ = [['croqui.comp', 'Comprimento (m)', 'n'], ['croqui.larg', 'Largura do tabuleiro (m)', 'n'], ['croqui.apoios', 'Linhas de apoio', 'n'], ['croqui.pilares', 'Pilares por linha', 'n'],
    ['croqui.vigas', 'Longarinas', 'n'], ['croqui.de', 'Sentido: de', 't'], ['croqui.para', 'Sentido: para', 't'], ['croqui.data', 'Data do levantamento', 'd']];
  var TRAMO = [['tramo', 'Tramo'], ['tipo_estrutura', 'Tipo de estrutura'], ['sistema_construtivo', 'Sistema construtivo'], ['extensao', 'Extensão (m)']];
  var ELEM = [['familia', 'Família de elementos'], ['detalhe', 'Detalhe'], ['individuais', 'Elementos']];

  var S = { lista: null, listaErr: '', lendo: false, fil: 'todas', aba: 'cad', oae: {}, ed: null, edOae: '', grav: false, insp: '', iaba: 'notas', carga: null, cFil: 'todas', cMarca: {}, cVai: null, ses: 0 };
  function zera() { S = { lista: null, listaErr: '', lendo: false, fil: 'todas', aba: 'cad', oae: {}, ed: null, edOae: '', grav: false, insp: '', iaba: 'notas', carga: null, cFil: 'todas', cMarca: {}, cVai: null, ses: S.ses + 1 }; }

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
  function oaes(x) {
    var l = [];
    (x.api.contratos() || []).forEach(function (c) {
      if (c.tipo !== 'oae') return;
      var sp = !!c.semProarte;
      (c.pontos || []).forEach(function (p) {
        var km = p.kmIni != null ? Number(p.kmIni) : p.kmLocal != null ? Number(p.kmLocal) : null;
        l.push({ k: c.id + ':' + p.id, cid: c.id, pid: p.id, nome: p.nome || p.codigo || p.id, codigo: p.codigo || '', km: km, ext: nLe(p.extensao), larg: nLe(p.largura),
          material: p.material || '', municipio: p.municipio || '', snv: p.snv || '', nota: p.nota != null ? p.nota : null, sp: sp, ct: sp ? 'Sem Proarte' : 'Proarte 424' });
      });
    });
    return l.sort(function (a, b) { return (a.km == null ? 9999 : a.km) - (b.km == null ? 9999 : b.km); });
  }
  function conta(x) { return oaes(x).length; }
  function acha(x, k) { return oaes(x).filter(function (o) { return o.k === k; })[0] || null; }

  // a lista resumida do banco (uma linha por OAE e registro, sem o miolo)
  // lê uma vez; com erro, para e mostra "Tentar de novo" (não tenta sozinha); "forca" relê mesmo com outra leitura no meio (vale a última)
  function carregaLista(x, forca) {
    if (!forca && (S.lendo || S.lista || S.listaErr)) return;
    var se = S.ses, rq = S.lreq = (S.lreq || 0) + 1, vale = function () { return se === S.ses && rq === S.lreq; };
    S.lendo = true; S.listaErr = '';
    x.api.oaeLer(null).then(function (r) { if (vale()) S.lista = Array.isArray(r) ? r : []; }, function (e) { if (vale()) S.listaErr = x.erroTxt(e); })
      .then(function () { if (!vale()) return; S.lendo = false; if (!S.ed) x.redesenha(); });
  }
  function resumoDe(k) {
    var rs = (S.lista || []).filter(function (r) { return r.oae === k; }), cad = rs.filter(function (r) { return r.id === 'cad'; })[0] || null;
    var ins = rs.filter(function (r) { return r.id !== 'cad'; }).sort(function (a, b) { return a.id < b.id ? 1 : a.id > b.id ? -1 : 0; });
    return { cad: cad, insp: ins };
  }
  function carregaOae(x, k, forca) {
    var o = S.oae[k]; if (o && !forca && (o.lendo || o.rows || o.erro)) return;
    var se = S.ses, rq = (o && o.rq || 0) + 1, vale = function () { return se === S.ses && S.oae[k] && S.oae[k].rq === rq; };
    S.oae[k] = { lendo: true, rows: o && o.rows, rq: rq };
    x.api.oaeLer(k).then(function (r) { if (vale()) S.oae[k] = { rows: Array.isArray(r) ? r : [], rq: rq }; }, function (e) { if (vale()) S.oae[k] = { erro: x.erroTxt(e), rows: o && o.rows, rq: rq }; })
      .then(function () { if (vale() && !S.ed) x.redesenha(); });   // com o cadastro em edição não redesenha (a tela nova aparece ao salvar ou cancelar)
  }
  function linhas(k) { var o = S.oae[k]; return o && o.rows ? o.rows : null; }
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
  var FILS = [['todas', 'Todas'], ['i26', 'Inspecionadas em 2026'], ['n12', 'Nota 1 ou 2'], ['sem', 'Sem inspeção nova'], ['p424', 'Proarte 424'], ['sp', 'Sem Proarte']];
  function passa(f, o, rs) {
    // inspeção nova = na Norma 010/2024 (as fichas antigas são só consulta)
    var ult = rs.insp[0], nt = ult && ult.resumo ? notaN(ult.resumo.nota) : notaN(o.nota);
    var nova = rs.insp.filter(function (r) { return r.resumo && r.resumo.tipo !== 'antiga'; }), em26 = nova.some(function (r) { return /^2026/.test(r.resumo.data || ''); });
    return f === 'todas' || (f === 'i26' && em26) || (f === 'n12' && (nt === 1 || nt === 2)) || (f === 'sem' && !nova.length) || (f === 'p424' && !o.sp) || (f === 'sp' && o.sp);
  }
  function lista(x) {
    carregaLista(x);
    var os = oaes(x), carregada = !!S.lista;
    var bts = (x.api.pode() ? '<button type="button" class="btn" data-s="pg" data-v="oaes-carga">Conferir a carga das pastas</button>' : '');
    var h = x.tit('OAEs · P09 e P14A', 'As pontes da BR-230 com o cadastro (Anexo A), o croqui e as inspeções (Anexo B) da Norma DNIT 010/2024. Vale todo mês; a medição só escolhe quais entram.', bts);
    if (S.listaErr) h += '<p class="sup-nota sup-falta">Não deu para ler o cadastro das OAEs (' + x.esc(S.listaErr) + '). <button type="button" class="btn small" data-s="oa-rele">Tentar de novo</button></p>';
    var cont = {}; FILS.forEach(function (f) { cont[f[0]] = os.filter(function (o) { return passa(f[0], o, resumoDe(o.k)); }).length; });
    h += '<div class="sup-chips sup-oa-fil" role="tablist" aria-label="Filtro das OAEs">' + FILS.map(function (f) { return '<button type="button" role="tab" data-s="oa-fil" data-v="' + f[0] + '" aria-selected="' + (S.fil === f[0]) + '">' + x.esc(f[1]) + ' (' + cont[f[0]] + ')</button>'; }).join('') + '</div>';
    var ls = os.filter(function (o) { return passa(S.fil, o, resumoDe(o.k)); });
    var lin = ls.map(function (o) {
      var rs = resumoDe(o.k), ult = rs.insp[0], m = resMedidas(o, rs.cad), sge = rs.cad && rs.cad.resumo && rs.cad.resumo.sge ? rs.cad.resumo.sge : (/^\d{6}$/.test(o.codigo) ? o.codigo : '');
      var nt = ult && ult.resumo ? notaHtml(x, ult.resumo.nota) : o.nota != null ? notaHtml(x, o.nota) + '<small>do cadastro</small>' : notaHtml(x, '');
      var ins = ult && ult.resumo ? x.esc(dBr(ult.resumo.data)) + '<small>' + (ult.resumo.tipo === 'antiga' ? 'ficha antiga' : 'Norma 010/2024') + (rs.insp.length > 1 ? ' · ' + rs.insp.length + ' no total' : '') + '</small>' : '<em class="sup-falta">' + (carregada ? 'nenhuma' : '…') + '</em>';
      var cr = rs.cad && rs.cad.resumo && rs.cad.resumo.croqui ? '<span class="sup-sel ok">desenhado</span>' : '<span class="sup-sel cin">' + (carregada ? 'faltam números' : '…') + '</span>';
      return '<tr data-s="pg" data-v="oae:' + x.esc(o.k) + '" tabindex="0"><td>' + (sge ? x.esc(sge) : '<em class="sup-falta">sem código</em>') + '</td><td><b>' + x.esc(o.nome) + '</b><small>' + x.esc(o.ct) + (o.codigo && !/^\d{6}$/.test(o.codigo) ? ' · ' + x.esc(o.codigo) : '') + '</small></td>' +
        '<td class="n">' + (o.km != null ? nBr(o.km, 2) : '—') + '</td><td class="n">' + (m ? nBr(m.ext) + ' × ' + nBr(m.larg) : '—') + '</td><td class="n">' + (m ? nBr(m.ext * m.larg) : '—') + '</td>' +
        '<td>' + nt + '</td><td>' + ins + '</td><td>' + cr + '</td></tr>';
    }).join('');
    h += '<div class="sup-tab sup-oa-lista"><table><thead><tr><th>Código SGE</th><th>OAE</th><th class="n">km</th><th class="n">Ext. × larg. (m)</th><th class="n">Área P09 (m²)</th><th>Última nota</th><th>Inspeção</th><th>Croqui</th></tr></thead><tbody>' +
      (lin || '<tr><td colspan="8"><em class="sup-falta">Nenhuma OAE neste filtro.</em></td></tr>') + '</tbody></table></div>';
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
    var h = '<div class="sup-oa-volta"><button type="button" class="btn small" data-s="pg" data-v="oaes">‹ OAEs</button></div>' + x.tit(i.nome || o.nome, sub, '');
    if (st.erro) h += '<p class="sup-nota sup-falta">Não deu para ler esta OAE (' + x.esc(st.erro) + '). <button type="button" class="btn small" data-s="oa-rele-oae" data-v="' + x.esc(k) + '">Tentar de novo</button></p>';
    if (!st.rows) return h + (st.erro ? '' : '<p class="sup-nota sup-cinza">Lendo o cadastro e as inspeções…</p>');   // sem ler, não mostra cadastro vazio nem "Editar"
    var nf = ins.length, nfotos = ins[0] && ins[0].dados && ins[0].dados.fotos ? ins[0].dados.fotos.length : 0;
    var ABAS = [['cad', 'Cadastro (Anexo A)'], ['croqui', 'Croqui'], ['insp', 'Inspeções (' + nf + ')']];
    if (S.insp && !ins.some(function (r) { return r.id === S.insp; })) S.insp = '';
    h += '<nav class="sup-seg sup-oa-abas" aria-label="Partes da OAE">' + ABAS.map(function (a) { return '<button type="button" data-s="oa-aba" data-v="' + a[0] + '" aria-pressed="' + (S.aba === a[0]) + '">' + x.esc(a[1]) + '</button>'; }).join('') + '</nav>';
    if (S.aba === 'croqui') return h + abaCroqui(x, o, k, d, edita, cr);
    if (S.aba === 'insp') return h + (S.insp ? inspecao(x, o, k, ins.filter(function (r) { return r.id === S.insp; })[0]) : abaInsp(x, o, k, ins));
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
      return '<div class="sup-tab"><table><thead><tr>' + cols.map(function (c) { return '<th>' + x.esc(c[1]) + '</th>'; }).join('') + (edita ? '<th></th>' : '') + '</tr></thead><tbody>' + l.map(function (r, j) {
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
    if (!m) return '<p class="sup-nota"><em class="sup-falta">Faltam a extensão e a largura.</em></p>';
    var a = m.ext * m.larg, h = '<p class="sup-oa-p09">Área: ' + nBr(m.ext) + ' × ' + nBr(m.larg) + ' = <b>' + nBr(a) + ' m²</b><small>' + x.esc(m.de) + '</small></p>';
    if (pos(o.ext) && pos(o.larg) && m.de !== 'cadastro do site') {
      var b = o.ext * o.larg;
      if (Math.abs(a - b) / b > 0.01) h += '<p class="sup-nota sup-falta">O cadastro do site diz ' + nBr(o.ext) + ' × ' + nBr(o.larg) + ' = ' + nBr(b) + ' m². Vale a medida de campo (decisão de 12/12/2026).</p>';
    }
    return h;
  }

  // ---------------- o croqui (Sup 43): a planta do QD-01 desenhada com os números do cadastro
  function croquiSvg(x, o, d, mini) {
    var c = d.croqui || {}, i = d.ident || {}, w = 860, h = 520, e = x.esc;
    var comp = isFinite(c.comp) && c.comp ? c.comp : isFinite(i.ext) && i.ext ? i.ext : o.ext, larg = isFinite(c.larg) && c.larg ? c.larg : isFinite(i.larg) && i.larg ? i.larg : o.larg;
    var ap = Math.max(0, Math.min(40, Math.round(Number(c.apoios) || 0))), vg = Math.max(0, Math.min(12, Math.round(Number(c.vigas) || 0))), pl = Math.max(0, Math.min(8, Math.round(Number(c.pilares) || 0)));
    var falta = []; if (!c.apoios) falta.push('linhas de apoio'); if (!c.vigas) falta.push('longarinas'); if (!c.pilares) falta.push('pilares por linha');
    var s = ['<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + w + ' ' + h + '" class="sup-oa-svg" role="img" aria-label="Croqui cadastral (planta) de ' + e(i.nome || o.nome) + '" font-family="Arial, Helvetica, sans-serif">',
      '<defs><pattern id="oaq" width="10" height="10" patternUnits="userSpaceOnUse"><path d="M10 0H0V10" fill="none" stroke="#D9DEE5" stroke-width=".6"/></pattern></defs>',
      '<rect width="' + w + '" height="' + h + '" fill="url(#oaq)"/><rect x="1" y="1" width="' + (w - 2) + '" height="' + (h - 2) + '" fill="none" stroke="#111" stroke-width="2"/>',
      '<rect x="1" y="1" width="' + (w - 2) + '" height="34" fill="#fff" stroke="#111" stroke-width="1.5"/><text x="' + (w / 2) + '" y="24" text-anchor="middle" font-size="16" font-weight="700">' + e(String(i.nome || o.nome).toUpperCase()) + '   km: ' + (o.km != null ? nBr(o.km, 2) : '—') + '</text>'];
    if (c.de || c.para) s.push('<g font-size="12" font-weight="700"><rect x="30" y="50" width="150" height="22" fill="#fff" stroke="#111"/><text x="105" y="65" text-anchor="middle">← ' + e(String(c.de || '').toUpperCase()) + '</text>' +
      '<rect x="' + (w - 180) + '" y="50" width="150" height="22" fill="#fff" stroke="#111"/><text x="' + (w - 105) + '" y="65" text-anchor="middle">' + e(String(c.para || '').toUpperCase()) + ' →</text></g>');
    [[70, c.c1], [w - 250, c.c2]].forEach(function (p) { if (p[1] && (p[1][0] || p[1][1])) s.push('<g font-size="11.5"><rect x="' + p[0] + '" y="84" width="180" height="38" fill="#fff" stroke="#111"/><text x="' + (p[0] + 8) + '" y="99">S: ' + e(p[1][0] || '') + '</text><text x="' + (p[0] + 8) + '" y="116">W: ' + e(p[1][1] || '') + '</text></g>'); });
    var X0 = 110, X1 = w - 100, Y0 = 175, Y1 = 345;
    s.push('<rect x="' + X0 + '" y="' + Y0 + '" width="' + (X1 - X0) + '" height="' + (Y1 - Y0) + '" fill="#fff" stroke="#111" stroke-width="2.4"/>');
    var j, k, y, xx;
    for (j = 0; j < vg; j++) { y = vg === 1 ? (Y0 + Y1) / 2 : Y0 + 14 + j * (Y1 - Y0 - 28) / (vg - 1); s.push('<rect x="' + (X0 + 6) + '" y="' + (y - 5) + '" width="' + (X1 - X0 - 12) + '" height="10" fill="#E5E7EB" stroke="#6B7280" stroke-width=".7"/><text x="' + (X0 - 28) + '" y="' + (y + 4) + '" text-anchor="end" font-size="11">VL-' + String(j + 1).padStart(2, '0') + '</text>'); }
    for (j = 0; j < ap; j++) {
      xx = ap === 1 ? (X0 + X1) / 2 : X0 + 26 + j * (X1 - X0 - 52) / (ap - 1);
      s.push('<rect x="' + (xx - 16) + '" y="' + (Y0 + 4) + '" width="32" height="' + (Y1 - Y0 - 8) + '" fill="#CBD0D6" stroke="#6B7280" stroke-width=".7" opacity=".85"/><text x="' + xx + '" y="' + (Y0 - 8) + '" text-anchor="start" font-size="10.5" transform="rotate(-90 ' + xx + ' ' + (Y0 - 8) + ')">VT-' + String(j + 1).padStart(2, '0') + '</text>');
      for (k = 0; k < pl; k++) { y = pl === 1 ? (Y0 + Y1) / 2 : Y0 + 14 + k * (Y1 - Y0 - 28) / (pl - 1); s.push('<rect x="' + (xx - 12) + '" y="' + (y - 9) + '" width="24" height="18" fill="#fff" stroke="#111"/><text x="' + xx + '" y="' + (y + 4) + '" text-anchor="middle" font-size="10">P' + (j * pl + k + 1) + '</text>'); }
    }
    var ym = (Y0 + Y1) / 2;
    s.push('<text x="' + (X0 - 12) + '" y="' + ym + '" font-size="10.5" transform="rotate(-90 ' + (X0 - 12) + ' ' + ym + ')" text-anchor="middle">ENCONTRO 1</text><text x="' + (X1 + 16) + '" y="' + ym + '" font-size="10.5" transform="rotate(90 ' + (X1 + 16) + ' ' + ym + ')" text-anchor="middle">ENCONTRO 2</text>');
    if (comp) s.push('<path d="M' + (X0 + 20) + ' ' + (Y1 + 22) + 'H' + (X1 - 20) + 'M' + (X0 + 20) + ' ' + (Y1 + 16) + 'v12M' + (X1 - 20) + ' ' + (Y1 + 16) + 'v12" stroke="#111"/><text x="' + (w / 2) + '" y="' + (Y1 + 18) + '" text-anchor="middle" font-size="12">' + nBr(comp) + ' m</text>');
    if (larg) s.push('<path d="M' + (X1 + 50) + ' ' + Y0 + 'V' + Y1 + 'M' + (X1 + 44) + ' ' + Y0 + 'h12M' + (X1 + 44) + ' ' + Y1 + 'h12" stroke="#111"/><text x="' + (X1 + 64) + '" y="' + ym + '" font-size="12" transform="rotate(90 ' + (X1 + 64) + ' ' + ym + ')" text-anchor="middle">' + nBr(larg) + ' m</text>');
    s.push('<text x="' + (X0 - 40) + '" y="' + (Y0 - 10) + '" font-size="11">LE</text><text x="' + (X0 - 40) + '" y="' + (Y1 + 18) + '" font-size="11">LD</text>');
    var ob1 = comp && larg ? 'Comprimento ' + nBr(comp) + ' m; largura ' + nBr(larg) + ' m' + (pos(o.ext) && pos(o.larg) ? ' (cadastro do site: ' + nBr(o.ext) + ' × ' + nBr(o.larg) + ').' : '.') : 'Faltam o comprimento e a largura.';
    var ob2 = 'Desenho do site a partir do cadastro: ' + (ap ? ap + ' linhas de apoio, ' : '') + (vg ? vg + ' longarinas, ' : '') + (pl ? pl + ' pilares por linha.' : '');
    s.push('<g font-size="11.5"><rect x="60" y="' + (h - 92) + '" width="250" height="76" fill="#fff" stroke="#111"/><text x="185" y="' + (h - 77) + '" text-anchor="middle" font-weight="700">INFORMAÇÕES</text>' +
      '<text x="70" y="' + (h - 60) + '">Data do levantamento: ' + e(dBr(c.data) || '—') + '</text><text x="70" y="' + (h - 44) + '">Precisão do GPS: 3 m</text><text x="70" y="' + (h - 28) + '">Rotineira:   ·   Cadastral: X</text>' +
      '<rect x="330" y="' + (h - 92) + '" width="' + (w - 390) + '" height="76" fill="#fff" stroke="#111"/><text x="' + (330 + (w - 390) / 2) + '" y="' + (h - 77) + '" text-anchor="middle" font-weight="700">OBSERVAÇÕES</text>' +
      '<text x="340" y="' + (h - 60) + '">' + e(ob1) + '</text><text x="340" y="' + (h - 44) + '">' + e(ob2.replace(/, $/, '.')) + '</text>' +
      (falta.length ? '<text x="340" y="' + (h - 28) + '" fill="#B45309">Faltam: ' + e(falta.join(', ')) + '.</text>' : '<text x="340" y="' + (h - 28) + '">Muda o número e o desenho acompanha.</text>') + '</g>');
    s.push('</svg>');
    return s.join('');
  }
  function abaCroqui(x, o, k, d, edita, cr) {
    var par = '<section class="sup-pcard sup-oa-par"><div class="sup-oa-h"><b>Os números que desenham</b>' + barraEd(x, k, edita, cr) + '</div><div class="sup-grid sup-oa-grid2">' +
      CROQ.map(function (f) { return campo(x, d, f[0], f[1], f[2], edita); }).join('') +
      (edita ? ['c1', 'c2'].map(function (p, n) { return ['0', '1'].map(function (q) { return campo(x, d, 'croqui.' + p + '.' + q, 'Cabeceira ' + (n + 1) + ' · ' + (q === '0' ? 'S (latitude)' : 'W (longitude)'), 't', true); }).join(''); }).join('')
        : ['c1', 'c2'].map(function (p, n) { var c = (d.croqui || {})[p]; return '<div class="sup-f ro"><span>Cabeceira ' + (n + 1) + '</span><b>' + (c && (c[0] || c[1]) ? 'S ' + x.esc(c[0] || '') + ' · W ' + x.esc(c[1] || '') : '<em class="sup-falta">a preencher</em>') + '</b></div>'; }).join('')) +
      '</div><p class="sup-nota sup-cinza">Pontes fora do padrão (arco, estaiada, curva) continuam com o croqui da equipe, enviado como anexo.' +
      ((d.croquis || []).length ? ' Croquis da equipe: ' + d.croquis.map(function (c) { return x.esc(dBr(c.data) || 'sem data') + ' (' + x.esc(c.fonte || '') + ')'; }).join(', ') + '.' : '') + '</p></section>';
    return '<div class="sup-oa-cq">' + par + '<section class="sup-pcard sup-oa-desenho"><div class="sup-oa-h"><b>Croqui cadastral · planta</b><small>QD-01</small></div>' + croquiSvg(x, o, d, false) + '</section></div>';
  }

  // ---------------- as inspeções (lista e uma aberta, Sup 42 no computador; o editor e o celular vêm na v377)
  function abaInsp(x, o, k, ins) {
    if (!ins.length) return '<p class="sup-nota"><em class="sup-falta">Nenhuma inspeção desta OAE no site.</em></p>';
    return '<div class="sup-tab"><table><thead><tr><th>Data</th><th>Tipo</th><th>Nota</th><th class="n">Danos</th><th class="n">Fotos</th><th>De onde veio</th></tr></thead><tbody>' + ins.map(function (r) {
      var s = r.dados || {}, nd = s.tipo === 'antiga' ? ((s.ficha || {}).danos || []).length : (s.danos || []).length;
      return '<tr data-s="oa-insp" data-v="' + x.esc(r.id) + '" tabindex="0"><td><b>' + x.esc(dBr(s.data)) + '</b></td><td>' + (s.tipo === 'antiga' ? 'Ficha antiga<small>só consulta</small>' : 'Rotineira expedita<small>Norma DNIT 010/2024 · Anexo B</small>') + '</td>' +
        '<td>' + notaHtml(x, notaInsp(s)) + '</td><td class="n">' + nd + '</td><td class="n">' + (s.fotos || []).length + '</td><td>' + x.esc(s.origem || r.por || '') + '<small>' + x.esc(r.por || '') + (r.em ? ' · ' + x.esc(new Date(r.em).toLocaleDateString('pt-BR')) : '') + '</small></td></tr>';
    }).join('') + '</tbody></table></div>';
  }
  function tabela(x, cols, l) {
    if (!l || !l.length) return '<p class="sup-nota"><em class="sup-falta">Nada registrado.</em></p>';
    return '<div class="sup-tab"><table><thead><tr>' + cols.map(function (c) { return '<th>' + x.esc(c[1]) + '</th>'; }).join('') + '</tr></thead><tbody>' + l.map(function (r) {
      return '<tr>' + cols.map(function (c) { var v = Array.isArray(r) ? r[c[0]] : r[c[0]]; return '<td>' + (c[2] ? c[2](v, r) : x.esc(v == null ? '' : v)) + '</td>'; }).join('') + '</tr>';
    }).join('') + '</tbody></table></div>';
  }
  function texto(x, t) { if (Array.isArray(t)) return t.length ? '<ul class="sup-oa-tx">' + t.map(function (p) { return '<li>' + x.esc(p) + '</li>'; }).join('') + '</ul>' : ''; return t ? '<p class="sup-oa-tx">' + x.esc(t) + '</p>' : ''; }
  function inspecao(x, o, k, r) {
    if (!r) return '';
    var s = r.dados || {}, f = s.ficha || {}, antiga = s.tipo === 'antiga';
    var h = '<div class="sup-oa-volta"><button type="button" class="btn small" data-s="oa-insp" data-v="">‹ Inspeções</button></div>' +
      '<div class="sup-h"><div><h4 class="sup-oa-h4">Inspeção de ' + x.esc(dBr(s.data)) + '</h4><p>' + (antiga ? 'Ficha "Inspeção Rotineira" no modelo antigo · só consulta (a Norma pede ver a evolução das anomalias)' : 'Rotineira expedita · Norma DNIT 010/2024 · Anexo B') +
      (f.consultor ? ' · consultor: ' + x.esc(f.consultor) : '') + '</p></div></div>';
    var abas = antiga ? [['notas', 'Condições'], ['danos', 'Danos (' + (f.danos || []).length + ')'], ['insuf', 'Insuficiências (' + (f.insuf || []).length + ')'], ['laudo', 'Observações e recomendações'], ['fotos', 'Fotos (' + (s.fotos || []).length + ')']]
      : [['notas', 'Notas'], ['danos', 'Danos (' + (s.danos || []).length + ')'], ['insuf', 'Insuficiências (' + (s.insuf || []).length + ')'], ['laudo', 'Laudo e recomendações'], ['fotos', 'Fotos (' + (s.fotos || []).length + ')']];
    if (!abas.some(function (a) { return a[0] === S.iaba; })) S.iaba = 'notas';
    h += '<nav class="sup-seg sup-oa-abas" aria-label="Partes da inspeção">' + abas.map(function (a) { return '<button type="button" data-s="oa-iaba" data-v="' + a[0] + '" aria-pressed="' + (S.iaba === a[0]) + '">' + x.esc(a[1]) + '</button>'; }).join('') + '</nav>';
    var nf = s.nota_final != null ? Number(s.nota_final) : notaN(f.nota);
    var fin = nf ? '<div class="sup-oa-fin n' + nf + '"><b>' + nf + '</b><span><strong>Nota ' + (antiga ? '' : 'final') + ': ' + nf + ' – ' + x.esc(NOTA[nf] || '') + '</strong><small>' +
      (antiga ? x.esc([f.estabilidade ? 'estabilidade: ' + f.estabilidade : '', f.conservacao ? 'conservação: ' + f.conservacao : ''].filter(Boolean).join(' · ')) : 'a menor nota entre os elementos com função estrutural (Anexo C da Norma 010/2024)') + '</small></span></div>' : '';
    var dE = function (v) { return ecHtml(x, v); }, nE = function (v) { return notaHtml(x, typeof v === 'number' ? v : v); };
    if (S.iaba === 'notas') {
      if (antiga) return h + fin + '<section class="sup-pcard"><b>Observações</b>' + texto(x, f.obs) + '</section>';
      return h + fin + (s.identificacao ? '<section class="sup-pcard"><b>Identificação</b>' + texto(x, s.identificacao.caracterizacao) + (s.identificacao.elementos_inspecionados ? '<p class="sup-oa-tx"><small>Elementos inspecionados: ' + x.esc(s.identificacao.elementos_inspecionados) + '</small></p>' : '') + '</section>' : '') +
        '<section class="sup-pcard"><b>Nota técnica por família</b>' + tabela(x, [['regiao', 'Região'], ['familia', 'Família de elementos'], ['individuais', 'Elementos'], ['nota', 'Nota', nE]], s.notas) + '</section>';
    }
    if (S.iaba === 'danos') {
      if (antiga) return h + tabela(x, [['elemento', 'Elemento'], ['dano', 'Dano'], ['unid', 'Unid.'], ['quant', 'Quant.'], ['ext_relativa', 'Ext. relativa'], ['localizacao', 'Localização']], f.danos);
      return h + tabela(x, [['regiao', 'Região'], ['familia', 'Família'], ['individuais', 'Elem.'], ['dano', 'Dano'], ['quant', 'Quant.'], ['localizacao', 'Localização'], ['ec', 'Estado (Anexo D)', dE]], s.danos);
    }
    if (S.iaba === 'insuf') {
      if (antiga) return h + tabela(x, [['elemento', 'Elemento'], ['insuficiencia', 'Insuficiência'], ['causa', 'Causa provável'], ['comentario', 'Comentários']], (f.insuf || []).filter(function (z) { return z.elemento || z.insuficiencia; }));
      return h + tabela(x, [['regiao', 'Região'], ['familia', 'Família'], ['individuais', 'Elem.'], ['insuficiencia', 'Insuficiência'], ['causa', 'Causa provável']], s.insuf);
    }
    if (S.iaba === 'laudo') {
      if (antiga) return h + ['descricao', 'Descrição sucinta da obra', 'problemas', 'Problemas principais observados', 'diagnostico', 'Diagnóstico', 'rec_ef', 'Recomendações · estético-funcionais', 'rec_est', 'Recomendações · estruturais', 'rec_comp', 'Recomendações complementares']
        .reduce(function (a, v, j, l) { if (j % 2) return a; var t = f[v]; return (t && (t.length || t)) ? a + '<section class="sup-pcard"><b>' + x.esc(l[j + 1]) + '</b>' + texto(x, t) + '</section>' : a; }, '');
      return h + [['laudo', 'Laudo'], ['resultados', 'Resultados'], ['avaliacao', 'Avaliação'], ['recomendacoes', 'Recomendações']].map(function (p) { return s[p[0]] && s[p[0]].length ? '<section class="sup-pcard"><b>' + x.esc(p[1]) + '</b>' + texto(x, s[p[0]]) + '</section>' : ''; }).join('');
    }
    // fotos: a legenda e o arquivo; a ligação com a Galeria e o lugar no croqui vêm na v377 (Sup 46)
    return h + tabela(x, [['n', 'Nº'], ['legenda', 'Legenda'], ['km', 'km'], ['arquivo', 'Arquivo da equipe', function (v) { return '<small>' + x.esc(v || '') + '</small>'; }]], s.fotos) +
      '<p class="sup-nota sup-cinza">As fotos de 2026 foram tiradas pelo site e estão na Galeria; na próxima versão elas se ligam a esta inspeção e ganham o lugar no croqui.</p>';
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
    res.forEach(function (r) { if (S.cMarca[r.oae] === undefined) S.cMarca[r.oae] = est(r.oae).novas > 0 && !!site[r.oae]; });
    var marc = res.filter(function (r) { return S.cMarca[r.oae] && site[r.oae] && est(r.oae).novas > 0; });
    var nReg = marc.reduce(function (a, r) { return a + est(r.oae).novas; }, 0);
    h += '<div class="sup-oa-tot">' + [[res.length, 'OAEs no arquivo'], [C.linhas.filter(function (l) { return l.id !== 'cad'; }).length, 'inspeções com data'], [res.filter(function (r) { return r.casou === 'nome'; }).length, 'casaram só pelo nome (conferir)'], [(C.sem_casar || []).length, 'pastas sem OAE no site']]
      .map(function (t) { return '<div><b>' + t[0] + '</b><span>' + x.esc(t[1]) + '</span></div>'; }).join('') + '</div>';
    if (S.cVai) h += '<p class="sup-nota" role="status">Gravando ' + S.cVai.feitas + ' de ' + S.cVai.tot + '…' + (S.cVai.erros.length ? ' (' + S.cVai.erros.length + ' com erro)' : '') + '</p>';
    else if (C.fim) h += '<p class="sup-nota ' + (C.fim.erros.length ? 'sup-falta' : '') + '" role="status">' + x.esc(C.fim.txt) + '</p>';
    h += '<div class="sup-oa-cbar"><div class="sup-chips" role="tablist" aria-label="Filtro da carga">' + FC.map(function (f) { return '<button type="button" role="tab" data-s="oa-cfil" data-v="' + f[0] + '" aria-selected="' + (S.cFil === f[0]) + '">' + x.esc(f[1]) + ' (' + res.filter(function (r) { return pf(f[0], r); }).length + ')</button>'; }).join('') + '</div>' +
      '<button type="button" class="btn primary" data-s="oa-cgrava"' + (!nReg || S.cVai ? ' disabled' : '') + '>Gravar as ' + marc.length + ' marcadas (' + nReg + ' registros)</button></div>';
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
    if (S.grav) { if (S.api) S.api.toast('Espere terminar de salvar o cadastro da OAE.', 4000); return false; }
    if (S.cVai) {
      if (!window.confirm('A carga ainda está gravando (' + S.cVai.feitas + ' de ' + S.cVai.tot + '). Sair agora para a gravação no meio? O que já foi gravado fica; o resto você grava depois, pela mesma tela.')) return false;
      S.ses++; S.cVai = null; S.lendo = false; S.lista = null; S.listaErr = ''; S.cMarca = {}; S.oae = {}; if (S.carga) S.carga.fim = null;   // relê tudo ao voltar
    }
    return !(S.ed && S.edSujo) || window.confirm('O cadastro da OAE tem mudanças não salvas. Sair sem salvar?');
  }
  function campoMuda(x, t) {
    if (!S.ed || S.grav) return;
    var cam = t.getAttribute('data-oa'), tp = t.getAttribute('data-oat'), v = t.value;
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

  function acao(x, a, b) {
    var v = b.getAttribute('data-v');
    if (a === 'oa-fil') { S.fil = v; x.redesenha(); }
    else if (a === 'oa-rele') { S.listaErr = ''; carregaLista(x, true); x.redesenha(); }
    else if (a === 'oa-rele-oae') { carregaOae(x, v, true); x.redesenha(); }
    else if (a === 'oa-aba') { if (S.aba !== v) { S.aba = v; S.insp = ''; } x.redesenha(); }
    else if (a === 'oa-insp') { S.aba = 'insp'; S.insp = v || ''; S.iaba = 'notas'; x.redesenha(); }
    else if (a === 'oa-iaba') { S.iaba = v; x.redesenha(); }
    else if (a === 'oa-ed') { if (!x.api.pode()) return; var cr = cadDe(v); S.ed = clone(cr ? cr.dados : { origem: 'cadastro pelo site', ident: {}, tramos: [], elementos: [], croqui: {} }); S.ed.croqui = S.ed.croqui || {}; S.edOae = v; S.edVer = cr ? cr.versao : 0; S.edSujo = false; S.edBad = {}; S.edMsg = ''; x.redesenha(); }
    else if (S.grav && /^oa-(cancela|mais|tira)$/.test(a)) return;
    else if (a === 'oa-cancela') { if (S.edSujo && !window.confirm('Descartar as mudanças do cadastro?')) return; S.ed = null; S.edOae = ''; S.edSujo = false; S.edBad = {}; x.redesenha(); }
    else if (a === 'oa-salva') salva(x, v);
    else if (a === 'oa-mais' && S.ed) { (S.ed[v] = S.ed[v] || []).push(v === 'tramos' ? { tramo: String(S.ed[v].length + 1) } : {}); S.edSujo = true; x.redesenha(); }
    else if (a === 'oa-tira' && S.ed) { (S.ed[v] || []).splice(Number(b.getAttribute('data-i')), 1); S.edSujo = true; x.redesenha(); }
    else if (a === 'oa-cfil') { S.cFil = v; x.redesenha(); }
    else if (a === 'oa-cgrava') cargaGrava(x);
  }
  function muda(x, t) {
    if (t.hasAttribute('data-oa-arq')) { var fl = t.files && t.files[0]; t.value = ''; cargaLe(x, fl); return; }
    if (t.hasAttribute('data-oa-ck')) {
      var ck = t.getAttribute('data-oa-ck'); S.cMarca[ck] = t.checked; x.redesenha();
      var n = [].filter.call(document.querySelectorAll('[data-oa-ck]'), function (z) { return z.getAttribute('data-oa-ck') === ck; })[0]; if (n) n.focus();
      return;
    }
    if (t.hasAttribute('data-oa')) campoMuda(x, t);
  }
  function pagina(x) {
    var p = x.pg(); S.api = x.api;
    if (p === 'oaes-carga') return pagCarga(x);
    if (p.indexOf('oae:') === 0) { var k = p.slice(4); if (S.edOae && S.edOae !== k) { S.ed = null; S.edOae = ''; S.edSujo = false; S.edBad = {}; } if (S.vista !== k) { S.vista = k; S.aba = 'cad'; S.insp = ''; } return pagOae(x, k); }
    S.vista = '';
    return lista(x);
  }
  function sujo() { return !!(S.ed && S.edSujo); }
  function editando() { return !!(S.ed || S.cVai); }
  function sai() { S.ed = null; S.edOae = ''; S.edSujo = false; S.edBad = {}; S.edMsg = ''; }

  window.SupOaes = { pagina: pagina, acao: acao, muda: muda, campo: campoMuda, conta: conta, zera: zera, sujo: sujo, editando: editando, sai: sai, podeSair: podeSair,
    _t: { nLe: nLe, nBr: nBr, medidas: medidas, croquiSvg: croquiSvg, oaes: oaes, poe: poe, notaN: notaN } };
})();
