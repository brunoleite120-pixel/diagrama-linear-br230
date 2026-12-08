/*
 * v305 (proposta de 08/12/2026, pranchas Sup 5 e Sup 6): a Supervisão (CT 02 00393/2022, Consórcio Magna/Enecon) numa tela
 * própria, aberta pela coluna do computador, pela lista de todos os contratos e pelos Contratos do celular.
 *   - Visão geral: o que a supervisora já tem cadastrado para montar a medição e o que vem depois.
 *   - Fichas dos contratos: o que os relatórios repetem de cada contrato e o SIAC não traz (edital, processo SEI, SNV, OS,
 *     vigência, ART, CAT, fiscal, responsável técnico). Cadastrado uma vez; cada troca fica no histórico ("vale desde").
 *   - Km nos relatórios ("os dois"): o km do contrato e, entre parênteses, a série que os relatórios enviados usam.
 *   - Lista mestra: a tabela do Produto 01, feita das fichas e dos prazos do site.
 * A ficha mora no próprio contrato (campo "ficha", sobe pela fila de sempre, como os prazos e os valores):
 *   c.ficha = { campo: [{ v, desde, fonte, por, em }, ...] }   o último item é o que vale; os anteriores são o histórico.
 * Editam: Administrador, engenheiro e auxiliar (nível 2 ou mais). Os outros só leem.
 *
 *   var s = Supervisora(api); s.abrir('fichas')
 *   api: modal(html, onSubmit, cls), closeModal(depois), esc, toast, contratos(), sup(), pode() (editar), nome() (quem edita),
 *        salvar(c) (grava o contrato), ctNome(c), ctNumero(c), ctCor(c), conserva(c), semContrato(c), medicoes() (null ou função
 *        que abre as Medições do 393), copiar(texto)
 */
(function () {
  'use strict';

  var CAMPOS = [
    ['edital', 'Nº do edital', 'ex.: 000508/2023-00'],
    ['processo', 'Processo SEI base', 'ex.: 50602.000040/2023-45'],
    ['snvIni', 'SNV inicial', 'ex.: KM 613,50: 230BPA1485'],
    ['snvFim', 'SNV final', 'ex.: KM 744: 230BPA1530'],
    ['pontos', 'Pontos críticos / trecho', 'ex.: KM 613,50; 743,40; 744'],
    ['os', 'Ordem de serviço', ''],
    ['iniVig', 'Início da vigência', 'dd/mm/aaaa'],
    ['prevTerm', 'Prev. inicial do término', 'dd/mm/aaaa'],
    ['art', 'ART', ''],
    ['cat', 'CAT', ''],
    ['fiscal', 'Fiscal do contrato', 'titular / substituto'],
    ['resp', 'Responsável técnico', 'da construtora']
  ];
  var KMREL = [['kmRelIni', 'Km inicial nos relatórios'], ['kmRelFim', 'Km final nos relatórios']];
  var MESES = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];

  window.Supervisora = function (api) {
    var esc = api.esc, f = null, pg = 'geral', cidAb = '', sujo = false;

    function hoje() { var d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }
    function dBr(iso) { var m = /^(\d{4})-(\d{2})-(\d{2})/.exec(iso || ''); return m ? m[3] + '/' + m[2] + '/' + m[1] : ''; }
    function km(v) { return typeof v === 'number' && isFinite(v) ? v.toFixed(2).replace('.', ',') : ''; }
    function kmN(t) { var s = String(t == null ? '' : t).trim().replace(/\./g, '').replace(',', '.'); if (!s) return null; var n = Number(s); return isFinite(n) ? n : NaN; }
    function dinheiro(v) { return typeof v === 'number' && isFinite(v) ? 'R$ ' + v.toFixed(2).replace('.', ',').replace(/\B(?=(\d{3})+(?!\d))/g, '.') : '—'; }
    function lista() { return api.contratos().filter(function (c) { return !api.semContrato(c); }); }
    function ct(id) { return lista().filter(function (c) { return c.id === id; })[0] || null; }
    function hist(c, k) { var h = c && c.ficha && c.ficha[k]; return Array.isArray(h) ? h : []; }
    function val(c, k) { var h = hist(c, k); return h.length ? h[h.length - 1].v : ''; }
    function camposDe(c) { return CAMPOS.concat(api.conserva(c) ? KMREL : []); }
    function cheios(c) { var cs = camposDe(c); return { n: cs.filter(function (x) { return String(val(c, x[0]) || '').trim(); }).length, t: cs.length }; }
    // os prazos e valores que o site já tem (do SIAC): o início, o fim da execução e da vigência confirmados, o PI inicial e o vigente
    function prazo(c, tipo) {
      var l = (Array.isArray(c.prazos) ? c.prazos : []).filter(function (x) { return x && x.sit === 'conf' && x.data; }), r = null;
      l.forEach(function (x) {
        if (tipo === 'ini' && !x.fim && /in[ií]cio/i.test(x.rotulo || '')) r = r || x.data;
        if (tipo === 'exec' && (x.fim === 'exec' || x.fim === 'ambos')) r = x.data;
        if (tipo === 'vig' && (x.fim === 'vig' || x.fim === 'ambos')) r = x.data;
      });
      return r || '';
    }
    function valor(c, tipo) {
      var l = (Array.isArray(c.valores) ? c.valores : []).filter(function (x) { return x && x.sit === 'conf' && typeof x.valor === 'number'; }), r = null;
      l.forEach(function (x) {
        var ro = String(x.rotulo || '').toLowerCase();
        if (tipo === 'ini' && /inicial/.test(ro)) r = r == null ? x.valor : r;
        if (tipo === 'vig' && /vigente|inicial/.test(ro) && !/reajuste/.test(ro)) r = x.valor;
      });
      return r;
    }
    // como o SIAC conta (558: 03/10/2025 a 01/10/2028 = 1.095 dias): o primeiro dia entra
    function dias(a, b) { if (!a || !b) return ''; var d = Math.round((Date.parse(b) - Date.parse(a)) / 864e5) + 1; return isFinite(d) ? String(d) : ''; }
    function tipoTxt(c) { return api.conserva(c) ? (c.rotuloTipo === 'sinal' ? 'Sinalização' : 'Conservação') : c.tipo === 'oae' ? 'OAEs (Proarte)' : 'Pontos críticos'; }

    // ---------------- desenho
    var NAV = [['geral', 'Visão geral'], ['fichas', 'Fichas dos contratos'], ['km', 'Km nos relatórios'], ['mestra', 'Lista mestra'], ['equipe', 'Equipe e DIPs']];
    function html() {
      var on = pg.indexOf('ficha:') === 0 ? 'fichas' : pg;
      return '<div class="sup-top"><i class="sup-cor" aria-hidden="true"></i><div class="sup-tt"><h2 id="modalTitle">Supervisão 393</h2><small>CT 02 00393/2022 · Consórcio Magna/Enecon · fichas e cadastros para a nossa medição</small></div>' +
        '<button type="button" class="esc-x" data-close aria-label="Fechar">×</button></div>' +
        '<div class="sup-corpo"><nav class="sup-nav" aria-label="Partes da Supervisão">' + NAV.map(function (x) {
          return '<button type="button" data-s="pg" data-v="' + x[0] + '"' + (on === x[0] ? ' aria-current="page"' : '') + '>' + esc(x[1]) + '</button>';
        }).join('') + '</nav><div class="sup-pg">' + corpo() + '</div></div>';
    }
    function corpo() {
      if (pg === 'fichas') return fichas();
      if (pg.indexOf('ficha:') === 0) return ficha(ct(pg.slice(6)));
      if (pg === 'km') return kmRel();
      if (pg === 'mestra') return mestra();
      if (pg === 'equipe') return equipe();
      return geral();
    }
    function tit(t, d, bts) { return '<div class="sup-h"><div><h3>' + esc(t) + '</h3>' + (d ? '<p>' + d + '</p>' : '') + '</div>' + (bts || '') + '</div>'; }
    function geral() {
      var cs = lista(), compl = cs.filter(function (c) { var x = cheios(c); return x.n === x.t; }).length, cons = cs.filter(api.conserva);
      var kmOk = cons.filter(function (c) { return String(val(c, 'kmRelIni')).trim() && String(val(c, 'kmRelFim')).trim(); }).length;
      var semFiscal = cs.filter(function (c) { return !String(val(c, 'fiscal')).trim(); }).map(api.ctNumero);
      var md = api.medicoes();
      var cartao = function (t, n, d, ir) { return '<button type="button" class="sup-card" data-s="pg" data-v="' + ir + '"><b>' + esc(t) + '</b><strong>' + esc(n) + '</strong><span>' + d + '</span></button>'; };
      return tit('Visão geral', 'O que a supervisora já tem no site para montar a medição. ' + (api.pode() ? 'Você pode editar.' : 'Só leitura: quem edita é o Administrador, o engenheiro ou o auxiliar.'),
        md ? '<button type="button" class="btn" data-s="med">Medições do 393 ›</button>' : '') +
        '<div class="sup-cards">' +
        cartao('Fichas dos contratos', compl + ' de ' + cs.length + ' completas', semFiscal.length ? 'Sem fiscal: ' + esc(semFiscal.join(', ')) : 'Todos com fiscal', 'fichas') +
        cartao('Km nos relatórios', kmOk + ' de ' + cons.length, 'conservação: a série que os relatórios enviados usam', 'km') +
        cartao('Lista mestra', cs.length + ' contratos', 'a tabela do Produto 01, feita das fichas', 'mestra') +
        cartao('Equipe e DIPs', eqAtual().pessoas.length + ' pessoas', eqAtual().dips.length + ' DIPs por mês · Magna e Enecon', 'equipe') + '</div>' +
        '<div class="sup-prox"><b>Nas próximas versões</b><ul><li>Equipes das construtoras, avaliações, check lists e textos, mês a mês (o mês começa igual ao anterior)</li>' +
        '<li>ICM (planilha do ICMWeb), chuva e previsto (SIAC e cronograma de cada contrato)</li><li>Fotos com fase, serviço medido, sinalização e estrutura</li><li>A medição da supervisora e os 12 relatórios</li></ul></div>';
    }
    function fichas() {
      var cs = lista();
      var lin = cs.map(function (c) {
        var x = cheios(c), fz = String(val(c, 'fiscal')).trim(), rs = String(val(c, 'resp')).trim();
        return '<tr data-s="pg" data-v="ficha:' + esc(c.id) + '" tabindex="0"><td><span class="sup-ct"><i style="background:' + api.ctCor(c) + '"></i><b>' + esc(api.ctNumero(c) || api.ctNome(c)) + '</b></span><small>' + esc(api.ctNome(c)) + '</small></td>' +
          '<td>' + esc(c.executora || '') + '</td><td>' + (fz ? esc(fz) : '<em class="sup-falta">a preencher</em>') + '</td><td>' + (rs ? esc(rs) : '<em class="sup-falta">a preencher</em>') + '</td>' +
          '<td class="n">' + esc(dBr(prazo(c, 'exec'))) + '</td><td class="n"><span class="sup-sel' + (x.n === x.t ? ' ok' : '') + '">' + x.n + ' de ' + x.t + '</span></td></tr>';
      }).join('');
      return tit('Fichas dos contratos', 'Uma por contrato. O que vem do SIAC continua vindo do SIAC (prazos e valores); o resto é cadastrado uma vez e cada troca fica guardada. Toque num contrato para abrir a ficha.') +
        '<div class="sup-tab sup-fichas"><table><thead><tr><th>Contrato</th><th>Empresa</th><th>Fiscal</th><th>Responsável técnico</th><th class="n">Término (SIAC)</th><th class="n">Ficha</th></tr></thead><tbody>' + lin + '</tbody></table></div>';
    }
    function siacHtml(c) {
      var xs = [['Nº do contrato', c.numero || ''], ['Empresa executora', c.executora || ''], ['Km do contrato', c.kmIniContrato != null ? km(c.kmIniContrato) + ' a ' + km(c.kmFimContrato) : c.kmIni != null ? km(c.kmIni) + ' a ' + km(c.kmFim) : ''],
        ['Início dos serviços', dBr(prazo(c, 'ini'))], ['Fim da execução', dBr(prazo(c, 'exec'))], ['Fim da vigência', dBr(prazo(c, 'vig'))],
        ['PI inicial', valor(c, 'ini') != null ? dinheiro(valor(c, 'ini')) : ''], ['PI vigente', valor(c, 'vig') != null ? dinheiro(valor(c, 'vig')) : '']];
      return '<div class="sup-grid">' + xs.map(function (x) { return '<div class="sup-f ro"><span>' + esc(x[0]) + '</span><b>' + (x[1] ? esc(x[1]) : '<em class="sup-falta">não há no site</em>') + '</b><small class="sup-orig az">site / SIAC</small></div>'; }).join('') + '</div>';
    }
    function ficha(c) {
      if (!c) return tit('Ficha', 'Contrato não encontrado.');
      var ed = api.pode(), cs = camposDe(c);
      var campos = cs.map(function (x) {
        var h = hist(c, x[0]), at = h.length ? h[h.length - 1] : null, ant = h.slice(0, -1).reverse();
        var id = 'sf-' + x[0];
        return '<div class="sup-f"><label for="' + id + '">' + esc(x[1]) + '</label>' +
          (ed ? '<input id="' + id + '" data-sf="' + x[0] + '" type="text" value="' + esc(at ? at.v : '') + '" placeholder="' + esc(x[2] || '') + '" autocomplete="off">' +
            '<span class="sup-desde"><label>vale desde <input type="date" data-sd="' + x[0] + '" value="' + esc(at && at.desde ? at.desde : '') + '"></label></span>'
            : '<b>' + (at ? esc(at.v) : '<em class="sup-falta">a preencher</em>') + '</b>') +
          (at ? '<small class="sup-orig">' + esc((at.fonte || 'cadastro') + (at.desde ? ' · desde ' + dBr(at.desde) : '') + (at.por ? ' · ' + at.por : '')) + '</small>' : '') +
          (ant.length ? '<details class="sup-hist"><summary>Histórico (' + ant.length + ')</summary>' + ant.map(function (y) {
            return '<div>' + esc(y.v || '(vazio)') + ' <small>' + esc((y.desde ? 'desde ' + dBr(y.desde) : 'sem data') + ' · ' + (y.fonte || 'cadastro') + (y.por ? ' · ' + y.por : '')) + '</small></div>';
          }).join('') + '</details>' : '') + '</div>';
      }).join('');
      var prev = api.conserva(c) ? '<div class="sup-prev"><b>Como o km sai no relatório</b><p>' + esc(kmTexto(c)) + '</p></div>' : '';
      return tit(api.ctNome(c) + ' · ficha', esc(api.ctNumero(c) + ' · ' + tipoTxt(c)), '<button type="button" class="btn" data-s="pg" data-v="fichas">‹ Fichas</button>') +
        '<h4 class="sup-sub">Do SIAC, já no site</h4>' + siacHtml(c) +
        '<h4 class="sup-sub">Do cadastro</h4>' + (ed ? '<p class="sup-nota">Mudou de verdade (novo fiscal, aditivo, ART nova)? Troque o valor e a data em "vale desde": o anterior fica no histórico. Só corrigindo um erro de digitação? Troque o valor e deixe a data como está.</p>' : '') +
        '<div class="sup-grid">' + campos + '</div>' + prev +
        (ed ? '<div class="sup-pe"><span class="sup-st" role="status"></span><button type="button" class="btn" data-s="pg" data-v="fichas">Cancelar</button><button type="button" class="btn primary" data-s="gravar" data-cid="' + esc(c.id) + '">Salvar a ficha</button></div>' : '');
    }
    // o km no texto do relatório: o do contrato e, se a série dos relatórios for outra, ela entre parênteses ("os dois", 08/12)
    function kmTexto(c, ki, kf) {
      var a = c.kmIniContrato != null ? c.kmIniContrato : c.kmIni, b = c.kmFimContrato != null ? c.kmFimContrato : c.kmFim;
      var ri = kmN(ki != null ? ki : val(c, 'kmRelIni')), rf = kmN(kf != null ? kf : val(c, 'kmRelFim'));
      var t = 'com início no Km ' + km(a) + ' e término no Km ' + km(b);
      if (ri != null && rf != null && isFinite(ri) && isFinite(rf) && (Math.abs(ri - a) > 0.001 || Math.abs(rf - b) > 0.001)) t += ' (Km ' + km(ri) + ' ao Km ' + km(rf) + ' nos relatórios anteriores)';
      return '… ' + t + ', tendo sua extensão de ' + km(Math.round((b - a) * 100) / 100) + ' Km na BR 230/PA …';
    }
    function kmRel() {
      var cs = lista().filter(api.conserva);
      var lin = cs.map(function (c) {
        var a = c.kmIniContrato != null ? c.kmIniContrato : c.kmIni, b = c.kmFimContrato != null ? c.kmFimContrato : c.kmFim;
        var ri = val(c, 'kmRelIni'), rf = val(c, 'kmRelFim'), dif = ri && rf && (Math.abs(kmN(ri) - a) > 0.001 || Math.abs(kmN(rf) - b) > 0.001);
        return '<tr data-s="pg" data-v="ficha:' + esc(c.id) + '" tabindex="0"><td><span class="sup-ct"><i style="background:' + api.ctCor(c) + '"></i><b>' + esc(api.ctNumero(c)) + '</b></span></td><td><b>' + km(a) + ' a ' + km(b) + '</b></td>' +
          '<td>' + (ri && rf ? esc(ri + ' a ' + rf) + (dif ? ' <span class="sup-sel lar">diferente</span>' : '') : '<em class="sup-falta">a preencher</em>') + '</td><td class="sup-cinza">' + (c.kmIni != null ? km(c.kmIni) + ' a ' + km(c.kmFim) : '') + '</td></tr>';
      }).join('');
      var ex = cs.filter(function (c) { return val(c, 'kmRelIni') && val(c, 'kmRelFim'); })[0] || cs[0];
      return tit('Km nos relatórios: "os dois"', 'O km do contrato e, entre parênteses, a série que os relatórios enviados usam. Quando as duas são iguais, o parêntese não aparece. Toque num contrato para mudar.') +
        '<div class="sup-tab"><table><thead><tr><th>Contrato</th><th>Km do contrato</th><th>Série dos relatórios</th><th>Km Atualizado (SNV)</th></tr></thead><tbody>' + lin + '</tbody></table></div>' +
        (ex ? '<div class="sup-prev"><b>Exemplo · ' + esc(api.ctNumero(ex)) + '</b><p>' + esc(kmTexto(ex)) + '</p></div>' : '');
    }
    var COLS = ['BR', 'TIPO DE CONTRATO', 'INICIAL', 'FINAL', 'EXTENSÃO', 'Nº CONTRATO', 'CONTRATADA', 'PRAZO (DIAS)', 'INÍCIO', 'TÉRMINO', 'FISCAL', 'RESP. TÉCNICO'];
    function mestraLinhas() {
      return lista().map(function (c) {
        var a = c.kmIniContrato != null ? c.kmIniContrato : c.kmIni, b = c.kmFimContrato != null ? c.kmFimContrato : c.kmFim, ini = prazo(c, 'ini'), fim = prazo(c, 'exec');
        return ['BR-230', tipoTxt(c).toUpperCase(), km(a), km(b), a != null && b != null ? km(Math.round((b - a) * 100) / 100) : '', String(c.numero || ''),
          String(c.executora || '').split(' (')[0].toUpperCase(), dias(ini, fim), dBr(ini), dBr(fim), String(val(c, 'fiscal') || ''), String(val(c, 'resp') || '')];
      });
    }
    function mestra() {
      var l = mestraLinhas(), falta = l.filter(function (r) { return !r[8] || !r[9] || !r[10]; }).length;
      var d = new Date(), mes = MESES[d.getMonth()] + ' de ' + d.getFullYear();
      return tit('Lista mestra', 'A tabela "Identificação dos contratos supervisionados" do Produto 01, feita das fichas e dos prazos confirmados do site (' + esc(mes) + '). ' +
        (falta ? '<b>' + falta + ' contrato' + (falta > 1 ? 's' : '') + ' com dado faltando</b> (em âmbar).' : 'Nada faltando.'),
        '<button type="button" class="btn" data-s="copiar">Copiar a tabela</button>') +
        '<div class="sup-tab sup-mestra"><table><thead><tr>' + COLS.map(function (x) { return '<th>' + esc(x) + '</th>'; }).join('') + '</tr></thead><tbody>' + l.map(function (r) {
          return '<tr>' + r.map(function (x, i) { return '<td' + (!x && i >= 7 ? ' class="vaz"' : '') + '>' + esc(x || '—') + '</td>'; }).join('') + '</tr>';
        }).join('') + '</tbody></table></div><p class="sup-nota">Copiar leva a tabela para colar no Word ou no Excel. O término é o fim da execução confirmado no site (com os aditivos), e não o do contrato original.</p>';
    }

    // ---------------- equipe da supervisora, assinaturas e DIPs (v306, Sup 7)
    // ct-393.dados.equipeSup = { pessoas: [{id, nome, empresa: magna|enecon, local, funcao, campo}], dips: [{p, prod}] (na ordem do relatório),
    //   produtos: {cód: título}, empresas: {magna|enecon: {nome, cnpj, end}}, equip: [{nome, qtd}], local, fonte, por, em }
    // A imagem da assinatura fica à parte (tabela sup_assinaturas): só o Administrador vê e troca.
    var eqR = null, eqSujo = false, assin = null, assinErr = '', assinVai = false, imgs = {}, dipVer = null, dipCfg = null;
    var OBJETO = 'EXECUÇÃO DE SERVIÇOS TÉCNICOS ESPECIALIZADOS DE SUPERVISÃO E APOIO À FISCALIZAÇÃO NA EXECUÇÃO DAS AÇÕES DE MANUTENÇÃO E RESTAURAÇÃO RODOVIÁRIA, SOB A JURISDIÇÃO DA SUPERINTENDENCIA REGIONAL DO DNIT NO ESTADO DO PARÁ.';
    function eqVazia() { return { pessoas: [], dips: [], produtos: {}, empresas: {}, equip: [] }; }
    function eqAtual() {
      var c = api.sup393 && api.sup393(), e = c && c.equipeSup && typeof c.equipeSup === 'object' ? c.equipeSup : null;
      if (!e) return eqVazia();
      return { pessoas: Array.isArray(e.pessoas) ? e.pessoas : [], dips: Array.isArray(e.dips) ? e.dips : [], produtos: e.produtos || {}, empresas: e.empresas || {},
        equip: Array.isArray(e.equip) ? e.equip : [], ultima: e.ultima || null, local: e.local || 'Altamira – Pará', fonte: e.fonte || '', por: e.por || '', em: e.em || '' };
    }
    function eqT() { return eqR || eqAtual(); }
    function pessoa(e, id) { return e.pessoas.filter(function (p) { return p.id === id; })[0] || null; }
    function prodsDe(e, id) { return e.dips.filter(function (d) { return d.p === id; }).map(function (d) { return d.prod; }); }
    function codigos(e) { return Object.keys(e.produtos).sort(function (a, b) { return a.localeCompare(b, 'pt', { numeric: true }); }); }
    function empNome(e, k) { var x = e.empresas[k]; return x ? x.nome : ''; }
    // a medição do mês anterior (46ª = maio/2026), o período e a data (dia 1 do mês seguinte), editáveis na tela
    var MES_EXT = MESES;
    // a seguinte à última enviada (equipeSup.ultima = {n, ini}; na falta, a 46ª de maio/2026): mês seguinte, data no dia 1 do outro
    function cfgPadrao() {
      var u = eqAtual().ultima || {}, un = Number(u.n) || 46, um = /^(\d{4})-(\d{2})/.exec(u.ini || '') || [0, '2026', '05'];
      var py = Number(um[1]), pm = Number(um[2]) + 1; if (pm > 12) { pm = 1; py++; }
      var fim = new Date(py, pm, 0).getDate(), dy = pm === 12 ? py + 1 : py, dm = pm === 12 ? 1 : pm + 1;
      return { n: String(un + 1), ini: py + '-' + String(pm).padStart(2, '0') + '-01', fim: py + '-' + String(pm).padStart(2, '0') + '-' + String(fim).padStart(2, '0'),
        data: dy + '-' + String(dm).padStart(2, '0') + '-01' };
    }
    function dataExt(iso) { var m = /^(\d{4})-(\d{2})-(\d{2})/.exec(iso || ''); return m ? m[3] + ' de ' + MES_EXT[Number(m[2]) - 1] + ' de ' + m[1] : ''; }
    function carregaAssin(forca) {
      if (assinVai || (assin && !forca) || !api.assinLista) return;
      assinVai = true;
      api.assinLista().then(function (r) {
        assin = {}; (r || []).forEach(function (x) { assin[x.pessoa] = x; }); assinErr = '';
      }, function (e) { assin = assin || {}; assinErr = 'Não deu para ler as assinaturas agora (' + (e && e.message ? e.message : 'sem conexão') + ').'; })
        .then(function () { assinVai = false; if (pg === 'equipe') desenha('manter'); });
    }
    function assinSel(id) {
      if (!assin) return '<span class="sup-cinza">…</span>';
      return assin[id] ? '<span class="sup-sel ok">com imagem</span>' : '<span class="sup-sel lar">sem imagem</span>';
    }
    function equipe() {
      var e = eqT(), ed = !!eqR, adm = api.admin && api.admin(), cods = codigos(e);
      if (!dipCfg) dipCfg = cfgPadrao();
      carregaAssin();
      var nComImg = assin ? e.pessoas.filter(function (p) { return assin[p.id]; }).length : null;
      var bts = ed ? '' : (api.pode() ? '<button type="button" class="btn" data-s="eq-ed">Editar a equipe</button>' : '');
      var linha = function (p, i) {
        var pr = prodsDe(e, p.id);
        if (!ed) {
          var emp = p.empresa === 'enecon' ? 'Enecon' : p.empresa === 'magna' ? 'Magna' : '';
          return '<tr><td class="n">' + (i + 1) + '</td><td><b>' + esc(p.nome) + '</b>' + (p.campo ? '<small>' + esc([p.local, p.funcao].filter(Boolean).join(' · ')) + '</small>' : '') + (emp ? '<small class="sup-cel">' + esc(emp) + '</small>' : '') + '</td>' +
            '<td>' + esc(p.empresa === 'enecon' ? 'Enecon' : p.empresa === 'magna' ? 'Magna' : '—') + '</td><td>' + (pr.length ? esc(pr.join(', ')) : '<span class="sup-cinza">nenhuma</span>') + '</td>' +
            '<td>' + assinSel(p.id) + (adm ? '<span class="sup-as"><label class="btn small">Enviar<input type="file" accept="image/png,image/jpeg" data-assin-up="' + esc(p.id) + '" hidden></label>' +
              (assin && assin[p.id] ? '<button type="button" class="btn small" data-s="as-ver" data-p="' + esc(p.id) + '">Ver</button><button type="button" class="btn small" data-s="as-rm" data-p="' + esc(p.id) + '">Apagar</button>' : '') + '</span>' : '') + '</td></tr>';
        }
        return '<tr><td class="n">' + (i + 1) + '</td><td><input type="text" data-eq="nome" data-i="' + i + '" value="' + esc(p.nome) + '" aria-label="Nome"></td>' +
          '<td><select data-eq="empresa" data-i="' + i + '" aria-label="Empresa"><option value="magna"' + (p.empresa === 'magna' ? ' selected' : '') + '>Magna</option><option value="enecon"' + (p.empresa === 'enecon' ? ' selected' : '') + '>Enecon</option></select></td>' +
          '<td><label class="sup-ck"><input type="checkbox" data-eq="campo" data-i="' + i + '"' + (p.campo ? ' checked' : '') + '> equipe de campo</label>' +
          '<input type="text" data-eq="local" data-i="' + i + '" value="' + esc(p.local || '') + '" placeholder="Local (Campo, Escritório…)" aria-label="Local"><input type="text" data-eq="funcao" data-i="' + i + '" value="' + esc(p.funcao || '') + '" placeholder="Função" aria-label="Função"></td>' +
          '<td><div class="sup-prods">' + cods.map(function (k) { return '<label><input type="checkbox" data-eqp="' + esc(k) + '" data-i="' + i + '"' + (pr.indexOf(k) >= 0 ? ' checked' : '') + '>' + esc(k) + '</label>'; }).join('') + '</div></td>' +
          '<td><button type="button" class="btn small" data-s="eq-rm" data-i="' + i + '">Tirar</button></td></tr>';
      };
      var tabela = function (l, off) { return '<div class="sup-tab sup-eq"><table><thead><tr><th class="n">Nº</th><th>Nome</th><th>Empresa</th><th>' + (ed ? 'Equipe de campo' : 'DIPs (produtos)') + '</th>' + (ed ? '<th>DIPs (produtos)</th>' : '') + '<th>' + (ed ? '' : 'Assinatura') + '</th></tr></thead><tbody>' + l.map(function (p, i) { return linha(p, off + i); }).join('') + '</tbody></table></div>'; };
      // fora da edição, a equipe de campo primeiro
      var corpoP = ed ? '' :
        '<h4 class="sup-sub">Equipe de campo (Produto 01, item 2.4)</h4>' + tabela(e.pessoas.filter(function (p) { return p.campo; }), 0) +
        '<h4 class="sup-sub">Outras pessoas que assinam DIP</h4>' + tabela(e.pessoas.filter(function (p) { return !p.campo; }), e.pessoas.filter(function (p) { return p.campo; }).length);
      if (ed) {   // na edição a tabela é uma só: a linha i é e.pessoas[i]
        corpoP = '<div class="sup-tab sup-eq ed"><table><thead><tr><th class="n">Nº</th><th>Nome</th><th>Empresa</th><th>Equipe de campo</th><th>DIPs (produtos)</th><th></th></tr></thead><tbody>' +
          e.pessoas.map(function (p, i) { return linha(p, i); }).join('') + '</tbody></table></div><div><button type="button" class="btn" data-s="eq-add">+ Pessoa</button></div>';
      }
      var eqp = '<div class="sup-tab"><table><thead><tr><th>Equipamento</th><th class="n">Qtd.</th>' + (ed ? '<th></th>' : '') + '</tr></thead><tbody>' + e.equip.map(function (x, i) {
        return ed ? '<tr><td><input type="text" data-eqq="nome" data-i="' + i + '" value="' + esc(x.nome) + '" aria-label="Equipamento"></td><td class="n"><input type="text" inputmode="numeric" class="qtd" data-eqq="qtd" data-i="' + i + '" value="' + esc(String(x.qtd == null ? '' : x.qtd)) + '" aria-label="Quantidade"></td><td><button type="button" class="btn small" data-s="eqq-rm" data-i="' + i + '">Tirar</button></td></tr>'
          : '<tr><td>' + esc(x.nome) + '</td><td class="n">' + esc(String(x.qtd == null ? '' : x.qtd)) + '</td></tr>';
      }).join('') + '</tbody></table></div>' + (ed ? '<div><button type="button" class="btn" data-s="eqq-add">+ Equipamento</button></div>' : '');
      var dips = ed ? '' : '<h4 class="sup-sub">DIPs do mês (' + e.dips.length + ')</h4>' +
        '<div class="sup-dipcfg"><label>Medição <input type="text" inputmode="numeric" data-dc="n" value="' + esc(dipCfg.n) + '">ª</label><label>de <input type="date" data-dc="ini" value="' + esc(dipCfg.ini) + '"></label>' +
        '<label>a <input type="date" data-dc="fim" value="' + esc(dipCfg.fim) + '"></label><label>Data <input type="date" data-dc="data" value="' + esc(dipCfg.data) + '"></label>' +
        (adm ? '<button type="button" class="btn primary" data-s="dip-imp">Abrir as ' + e.dips.length + ' DIPs para imprimir</button>' : '') + '</div>' +
        '<p class="sup-nota">O texto é o das DIPs enviadas na 46ª; o site troca a medição, o período, a data, o produto e a pessoa. ' + (adm ? 'A assinatura entra pela imagem guardada de cada pessoa.' : 'A imagem da assinatura só o Administrador vê; aqui a DIP aparece sem ela.') + '</p>' +
        '<div class="sup-dips">' + cods.map(function (k) {
          var l = e.dips.filter(function (d) { return d.prod === k; });
          if (!l.length) return '';
          return '<div class="sup-dipg"><b>' + esc(k) + '</b><span>' + esc(e.produtos[k]) + '</span><div>' + l.map(function (d) {
            var p = pessoa(e, d.p); return p ? '<button type="button" class="sup-dipb' + (dipVer && dipVer.p === d.p && dipVer.prod === k ? ' on' : '') + '" data-s="dip" data-p="' + esc(d.p) + '" data-prod="' + esc(k) + '">' + esc(p.nome) + (assin && !assin[d.p] ? ' <i class="sup-sem" title="sem imagem da assinatura">•</i>' : '') + '</button>' : '';
          }).join('') + '</div></div>';
        }).join('') + '</div>' +
        (dipVer && pessoa(e, dipVer.p) ? '<div class="sup-dipv"><div class="sup-dipv-h"><b>DIP · ' + esc(pessoa(e, dipVer.p).nome) + ' · ' + esc(dipVer.prod) + '</b><button type="button" class="btn small" data-s="dip-x">Fechar</button></div>' +
          '<style>' + DIP_CSS + '</style><div class="sup-dipv-pg"><div class="sup-dipv-esc">' + dipHtml(e, pessoa(e, dipVer.p), dipVer.prod, adm ? imgs[dipVer.p] : null) + '</div></div></div>' : '');
      return tit('Equipe e DIPs', 'As pessoas do contrato 393, a empresa de cada uma e em que produtos assinam a Declaração Individual de Participação. ' +
          (e.fonte ? 'Base: ' + esc(e.fonte) + '. ' : '') + (nComImg != null ? nComImg + ' de ' + e.pessoas.length + ' com a imagem da assinatura.' : ''), bts) +
        (assinErr ? '<p class="sup-nota sup-falta">' + esc(assinErr) + '</p>' : '') +
        (!e.pessoas.length && !ed ? '<p class="sup-nota">Nenhuma pessoa cadastrada ainda.</p>' : corpoP) +
        '<h4 class="sup-sub">Equipamentos da supervisora</h4>' + eqp + dips +
        (ed ? '<div class="sup-pe"><span class="sup-st" role="status">' + (eqSujo ? 'Mudanças não salvas' : '') + '</span><button type="button" class="btn" data-s="eq-cancela">Cancelar</button><button type="button" class="btn primary" data-s="eq-grava">Salvar a equipe</button></div>' : '');
    }
    // uma DIP como sai no relatório (formato do Produto 01 da 46ª)
    function dipHtml(e, p, prod, img) {
      var L = window.SUP_DIP_LOGOS || {}, emp = e.empresas[p.empresa] || {}, nome = String(p.nome || '').toUpperCase(), c = dipCfg || cfgPadrao();
      return '<div class="dip">' + (L.cab ? '<img class="dip-cab" src="' + L.cab + '" alt="">' : '') + '<hr class="dip-l">' +
        (L.cons ? '<img class="dip-cons" src="' + L.cons + '" alt="">' : '') +
        '<p class="dip-t">DECLARAÇÃO INDIVIDUAL DE PARTICIPAÇÃO</p>' +
        '<p class="dip-eu">Eu, &nbsp;<b>' + esc(nome) + '</b></p>' +
        '<p class="dip-j">Venho pelo presente DECLARAR ter trabalhado no decorrente mês na empresa ' + esc(emp.nome || '') + ', inscrita no CNPJ sob número ' + esc(emp.cnpj || '') + ', localizada na ' + esc(emp.end || '') + ', e atesto os serviços por mim realizados.</p>' +
        '<p>Contrato nº 02 00393/2022</p><p class="dip-j">Objeto: ' + esc(OBJETO) + '</p>' +
        '<p class="dip-pr"><b>' + esc(e.produtos[prod] || prod) + '</b></p>' +
        '<table class="dip-m"><tr><td>Medição:</td><td><b>' + esc(c.n) + 'ª</b> &nbsp;&nbsp;&nbsp; <b>Medição Parcial</b></td></tr><tr><td>Período:</td><td><b>' + esc(dBr(c.ini) + ' a ' + dBr(c.fim)) + '</b></td></tr></table>' +
        '<p class="dip-d">' + esc((e.local || 'Altamira – Pará') + ',  ' + dataExt(c.data)) + '</p>' +
        '<div class="dip-as">' + (img ? '<img src="' + img + '" alt="">' : '') + '<div class="dip-as-l"><b>' + esc(nome) + '</b><span>' + esc(emp.nome || '') + '</span></div></div>' +
        '<div class="dip-rod">Supervisão e Apoio à Fiscalização na Execução das Ações de Manutenção e Restauração Rodoviária, sob a jurisdição da Superintendência Regional no Estado do Pará.<br>Direitos Autorais - Lei nº 9.610/98 - Art. 7º, Itens X e XI.</div></div>';
    }
    var DIP_CSS = '.dip{position:relative;box-sizing:border-box;width:210mm;height:297mm;padding:12mm 47mm 16mm 46mm;background:#fff;color:#111;font-family:Calibri,Carlito,"Segoe UI",Arial,sans-serif;font-size:10pt;line-height:1.35}' +
      '.dip-cab{display:block;width:164mm;max-width:none;height:auto;margin-left:-15mm}.dip-l{border:0;border-top:1px solid #999;margin:2mm 0 0 -22mm;width:174mm}.dip-cons{display:block;width:40mm;margin:24mm -5mm 0 auto}' +
      '.dip-t{text-align:center;font-weight:700;text-decoration:underline;margin:2mm 0 9mm}.dip p{margin:0 0 3.2mm}.dip-j{text-align:justify}.dip-pr{margin-top:5mm!important}' +
      '.dip-m{border-collapse:collapse;margin:5mm 0 8mm}.dip-m td{padding:0 6mm 1mm 0}.dip-d{margin-bottom:12mm!important}' +
      '.dip-as{position:relative;width:82mm;margin:0 auto;text-align:center}.dip-as img{position:absolute;left:50%;bottom:7.5mm;transform:translateX(-50%);max-width:90mm;max-height:24mm}' +
      '.dip-as-l{border-top:1px solid #111;padding-top:1mm;margin-top:24mm;display:flex;flex-direction:column}.dip-as-l span{font-size:9.5pt}' +
      '.dip-rod{position:absolute;left:24mm;right:12mm;bottom:10mm;border-top:1px solid #999;padding-top:2mm;text-align:center;font-family:"Times New Roman",serif;font-size:8pt;color:#444}';
    function dipImprimir() {
      var e = eqT(), ids = e.dips.map(function (d) { return d.p; }).filter(function (x, i, a) { return a.indexOf(x) === i; });
      var w = window.open('', '_blank');
      if (!w) { api.toast('O navegador bloqueou a janela nova. Libere as janelas deste site e tente de novo.', 6000); return; }
      w.document.write('<!doctype html><meta charset="utf-8"><title>DIPs</title><p style="font:16px sans-serif;padding:20px">Montando as DIPs…</p>');
      api.assinLer(ids).then(function (r) {
        (r || []).forEach(function (x) { imgs[x.pessoa] = x.img; });
        var pags = e.dips.map(function (d) { var p = pessoa(e, d.p); return p ? dipHtml(e, p, d.prod, imgs[d.p]) : ''; }).join('');
        var sem = ids.filter(function (id) { return !imgs[id]; }).length;
        w.document.open();
        w.document.write('<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"><title>DIPs · ' + esc((dipCfg || cfgPadrao()).n) + 'ª medição</title><style>@page{size:A4;margin:0}body{margin:0;background:#888}' + DIP_CSS +
          '.dip{margin:0 auto 6mm;page-break-after:always}@media print{body{background:#fff}.dip{margin:0}.av{display:none}}.av{font:14px sans-serif;background:#FFF4D6;padding:10px 14px}</style></head><body>' +
          (sem ? '<div class="av">' + sem + ' pessoa' + (sem > 1 ? 's' : '') + ' ainda sem a imagem da assinatura: a DIP sai com a linha em branco.</div>' : '') + pags + '</body></html>');
        w.document.close();
        setTimeout(function () { try { w.focus(); w.print(); } catch (x) { /* a pessoa imprime pelo menu */ } }, 600);
      }, function (er) { w.close(); api.toast('Não deu para ler as assinaturas: ' + (er && er.message ? er.message : 'sem conexão') + '.', 6000); });
    }
    // a imagem enviada vira PNG com fundo transparente (o branco some), no máximo 900 × 300
    function prepAssin(file) {
      return new Promise(function (ok, falha) {
        var rd = new FileReader();
        rd.onerror = function () { falha(new Error('não deu para ler o arquivo')); };
        rd.onload = function () {
          var im = new Image();
          im.onerror = function () { falha(new Error('o arquivo não é uma imagem')); };
          im.onload = function () {
            var esc2 = Math.min(1, 900 / im.width, 300 / im.height), w = Math.max(1, Math.round(im.width * esc2)), h = Math.max(1, Math.round(im.height * esc2));
            var cv = document.createElement('canvas'); cv.width = w; cv.height = h;
            var cx = cv.getContext('2d'); cx.drawImage(im, 0, 0, w, h);
            var d = cx.getImageData(0, 0, w, h), a = d.data;
            for (var i = 0; i < a.length; i += 4) { var lum = (a[i] + a[i + 1] + a[i + 2]) / 3; if (lum > 225) a[i + 3] = 0; else if (lum > 180) a[i + 3] = Math.round(a[i + 3] * (225 - lum) / 45); }
            cx.putImageData(d, 0, 0);
            var url = cv.toDataURL('image/png');
            if (url.length > 390000) { var c2 = document.createElement('canvas'); c2.width = Math.round(w / 2); c2.height = Math.round(h / 2); c2.getContext('2d').drawImage(cv, 0, 0, c2.width, c2.height); url = c2.toDataURL('image/png'); }
            if (url.length > 390000) { falha(new Error('a imagem ficou grande demais')); return; }
            ok(url);
          };
          im.src = rd.result;
        };
        rd.readAsDataURL(file);
      });
    }
    function assinEnviar(id, file) {
      var p = pessoa(eqT(), id); if (!p || !file) return;
      api.toast('Enviando a assinatura de ' + p.nome + '…');
      prepAssin(file).then(function (url) {
        return api.assinGravar(id, p.nome, url).then(function () { imgs[id] = url; api.toast('Assinatura de ' + p.nome + ' guardada.'); carregaAssin(true); });
      }).catch(function (er) { api.toast('Não deu para guardar a assinatura: ' + (er && er.message ? er.message : 'erro') + '.', 6000); });
    }
    function assinVer(id, prod) {
      var p = pessoa(eqT(), id); if (!p) return;
      var mostra = function () { dipVer = { p: id, prod: prod || prodsDe(eqT(), id)[0] || codigos(eqT())[0] || '01' }; desenha('manter'); var v = f && f.querySelector('.sup-dipv'); if (v) v.scrollIntoView({ block: 'nearest' }); };
      if (imgs[id] || !api.assinLer) { mostra(); return; }
      api.assinLer([id]).then(function (r) { (r || []).forEach(function (x) { imgs[x.pessoa] = x.img; }); mostra(); }, function () { mostra(); });
    }
    function assinApagar(id) {
      var p = pessoa(eqT(), id); if (!p || !window.confirm('Apagar a imagem da assinatura de ' + p.nome + '?')) return;
      api.assinGravar(id, p.nome, null).then(function () { delete imgs[id]; api.toast('Assinatura apagada.'); carregaAssin(true); }, function (er) { api.toast('Não deu para apagar: ' + (er && er.message ? er.message : 'erro') + '.', 6000); });
    }
    function eqEdita() { eqR = JSON.parse(JSON.stringify(eqAtual())); eqSujo = false; dipVer = null; desenha('manter'); }
    function eqGrava() {
      var e = eqR; if (!e) return;
      var st = f.querySelector('.sup-st'), vaz = e.pessoas.filter(function (p) { return !String(p.nome || '').trim(); }).length;
      if (vaz) { if (st) st.textContent = vaz + (vaz > 1 ? ' pessoas sem nome.' : ' pessoa sem nome.'); return; }
      e.pessoas.forEach(function (p) { p.nome = String(p.nome).trim().replace(/\s+/g, ' '); });
      e.equip = e.equip.filter(function (x) { return String(x.nome || '').trim(); });
      e.por = api.nome(); e.em = new Date().toISOString();
      if (!api.gravarSup('equipeSup', e)) { if (st) st.textContent = 'Não foi possível salvar (sem permissão, ou o site está só para consulta nesta aba).'; return; }
      eqR = null; eqSujo = false;
      api.toast('Equipe da supervisora salva.');
      desenha('manter');
    }
    function eqCampo(t) {
      var e = eqR, i = Number(t.getAttribute('data-i'));
      if (!e) return;
      if (t.hasAttribute('data-eq')) {
        var k = t.getAttribute('data-eq'), p = e.pessoas[i]; if (!p) return;
        p[k] = t.type === 'checkbox' ? t.checked : t.value;
      } else if (t.hasAttribute('data-eqp')) {
        var pr = t.getAttribute('data-eqp'), pid = e.pessoas[i] && e.pessoas[i].id; if (!pid) return;
        var j = -1; e.dips.forEach(function (d, n) { if (d.p === pid && d.prod === pr) j = n; });
        if (t.checked && j < 0) { var ult = -1; e.dips.forEach(function (d, n) { if (d.prod === pr) ult = n; }); e.dips.splice(ult < 0 ? e.dips.length : ult + 1, 0, { p: pid, prod: pr }); }
        if (!t.checked && j >= 0) e.dips.splice(j, 1);
      } else if (t.hasAttribute('data-eqq')) {
        var q = e.equip[i]; if (!q) return;
        if (t.getAttribute('data-eqq') === 'qtd') { var n = parseInt(t.value, 10); q.qtd = isFinite(n) ? n : null; } else q.nome = t.value;
      } else return;
      eqSujo = true;
      var st = f.querySelector('.sup-st'); if (st) st.textContent = 'Mudanças não salvas';
    }
    function eqAcao(a, b) {
      var e = eqR, i = Number(b.dataset.i);
      if (a === 'eq-ed') { eqEdita(); return; }
      if (a === 'eq-cancela') { if (eqSujo && !window.confirm('Descartar as mudanças na equipe?')) return; eqR = null; eqSujo = false; desenha('manter'); return; }
      if (a === 'eq-grava') { eqGrava(); return; }
      if (a === 'dip') { if (api.admin && api.admin()) assinVer(b.dataset.p, b.dataset.prod); else { dipVer = { p: b.dataset.p, prod: b.dataset.prod }; desenha('manter'); } return; }
      if (a === 'dip-x') { dipVer = null; desenha('manter'); return; }
      if (a === 'dip-imp') { dipImprimir(); return; }
      if (a === 'as-ver') { assinVer(b.dataset.p); return; }
      if (a === 'as-rm') { assinApagar(b.dataset.p); return; }
      if (!e) return;
      if (a === 'eq-add') e.pessoas.push({ id: 'ps-' + Date.now().toString(36), nome: '', empresa: 'magna', local: '', funcao: '', campo: false });
      else if (a === 'eq-rm') { var p = e.pessoas[i]; if (!p) return; e.pessoas.splice(i, 1); e.dips = e.dips.filter(function (d) { return d.p !== p.id; }); }
      else if (a === 'eqq-add') e.equip.push({ nome: '', qtd: 1 });
      else if (a === 'eqq-rm') e.equip.splice(i, 1);
      else return;
      eqSujo = true; desenha('manter');
      if (a === 'eq-add') { var ins = f.querySelectorAll('[data-eq="nome"]'); if (ins.length) ins[ins.length - 1].focus(); }
    }

    // ---------------- ações
    function desenha(foco) {
      if (!f || !f.isConnected) return;
      var pgEl = f.querySelector('.sup-pg'), y = pgEl ? pgEl.scrollTop : 0;
      f.innerHTML = html();
      var p2 = f.querySelector('.sup-pg');
      if (p2 && foco === 'manter') p2.scrollTop = y;
      else if (p2) p2.scrollTop = 0;
    }
    function ir(v) {
      if (sujo && pg.indexOf('ficha:') === 0 && v !== pg && !window.confirm('A ficha tem mudanças não salvas. Sair sem salvar?')) return;
      if (eqR && eqSujo && v !== pg && !window.confirm('A equipe tem mudanças não salvas. Sair sem salvar?')) return;
      if (v !== pg) { eqR = null; eqSujo = false; dipVer = null; }
      sujo = false; pg = v; desenha();
      var h = f && f.querySelector('.sup-pg h3'); if (h) { h.setAttribute('tabindex', '-1'); try { h.focus({ preventScroll: true }); } catch (e) { /* navegador antigo */ } }
    }
    function gravar(cid) {
      var c = ct(cid);
      if (!c || !api.pode()) return;
      var fi = JSON.parse(JSON.stringify(c.ficha && typeof c.ficha === 'object' ? c.ficha : {})), mud = 0, err = '', em = new Date().toISOString(), por = api.nome();
      camposDe(c).forEach(function (x) {
        var i = f.querySelector('[data-sf="' + x[0] + '"]'), d = f.querySelector('[data-sd="' + x[0] + '"]');
        if (!i) return;
        var v = i.value.trim(), desde = d ? d.value : '', h = Array.isArray(fi[x[0]]) ? fi[x[0]] : [], at = h.length ? h[h.length - 1] : null;
        if (x[0] === 'kmRelIni' || x[0] === 'kmRelFim') { var n = kmN(v); if (v && !isFinite(n)) { err = x[1] + ': escreva só o número (ex.: 383,40).'; return; } }
        if (at && at.v === v && (at.desde || '') === desde) return;
        if (!at && !v) return;
        if (at && (at.desde || '') === desde) { h[h.length - 1] = { v: v, desde: desde, fonte: 'cadastro', por: por, em: em }; }   // correção: o mesmo "vale desde"
        else h.push({ v: v, desde: desde || hoje(), fonte: 'cadastro', por: por, em: em });
        fi[x[0]] = h; mud++;
      });
      var st = f.querySelector('.sup-st');
      if (err) { if (st) st.textContent = err; return; }
      if (!mud) { if (st) st.textContent = 'Nada mudou.'; return; }
      c.ficha = fi;
      api.salvar(c);
      sujo = false;
      api.toast('Ficha de ' + (api.ctNumero(c) || api.ctNome(c)) + ' salva (' + mud + (mud === 1 ? ' campo' : ' campos') + ').');
      desenha('manter');
    }
    function copiar() {
      var t = [COLS].concat(mestraLinhas()).map(function (r) { return r.join('\t'); }).join('\n');
      api.copiar(t).then(function () { api.toast('Lista mestra copiada: cole no Word ou no Excel.', 4000); }, function () { api.toast('Não foi possível copiar neste aparelho.', 5000); });
    }
    function abrir(v) {
      pg = v || 'geral'; sujo = false; eqR = null; eqSujo = false; dipVer = null; assin = null; assinErr = '';
      f = api.modal(html(), null, 'sup-box', function () { f = null; });
      f.addEventListener('click', function (e) {
        var b = e.target.closest('[data-s]');
        if (!b) return;
        var a = b.dataset.s;
        if (a === 'pg') ir(b.dataset.v);
        else if (a === 'gravar') gravar(b.dataset.cid);
        else if (a === 'copiar') copiar();
        else if (a === 'med') { var md = api.medicoes(); if (md) api.closeModal(md); }
        else if (/^(eq|eqq|dip|as)-|^dip$/.test(a)) eqAcao(a, b);
      });
      f.addEventListener('change', function (e) {
        var t = e.target;
        if (t.hasAttribute && t.hasAttribute('data-assin-up')) { var fl = t.files && t.files[0]; assinEnviar(t.getAttribute('data-assin-up'), fl); t.value = ''; return; }
        if (t.hasAttribute && (t.hasAttribute('data-eq') || t.hasAttribute('data-eqp'))) eqCampo(t);
        if (t.hasAttribute && t.hasAttribute('data-dc')) { dipCfg = dipCfg || cfgPadrao(); dipCfg[t.getAttribute('data-dc')] = t.value; if (dipVer) desenha('manter'); }
      });
      f.addEventListener('keydown', function (e) {
        var r = e.target.closest && e.target.closest('tr[data-s]');
        if (r && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); ir(r.dataset.v); }
      });
      f.addEventListener('input', function (e) {
        if (e.target.hasAttribute('data-eq') && e.target.type !== 'checkbox' || e.target.hasAttribute('data-eqq')) { eqCampo(e.target); return; }
        if (e.target.hasAttribute('data-sf') || e.target.hasAttribute('data-sd')) {
          sujo = true;
          var st = f.querySelector('.sup-st'); if (st) st.textContent = 'Mudanças não salvas';
          if (/^kmRel/.test(e.target.getAttribute('data-sf') || '')) {
            var c = ct(pg.slice(6)), p = f.querySelector('.sup-prev p'), ki = f.querySelector('[data-sf="kmRelIni"]'), kf = f.querySelector('[data-sf="kmRelFim"]');
            if (c && p && ki && kf) p.textContent = kmTexto(c, ki.value, kf.value);
          }
        }
      });
    }
    return { abrir: abrir, aberto: function () { return !!(f && f.isConnected); }, atualiza: function () { if (f && f.isConnected && !sujo && !eqR) desenha('manter'); },
      _t: { kmTexto: kmTexto, prazo: prazo, mestraLinhas: mestraLinhas, dipHtml: dipHtml, cfgPadrao: cfgPadrao, eqAtual: eqAtual } };
  };
})();
