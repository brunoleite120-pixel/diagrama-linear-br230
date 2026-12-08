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
    var NAV = [['geral', 'Visão geral'], ['fichas', 'Fichas dos contratos'], ['km', 'Km nos relatórios'], ['mestra', 'Lista mestra']];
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
        cartao('Lista mestra', cs.length + ' contratos', 'a tabela do Produto 01, feita das fichas', 'mestra') + '</div>' +
        '<div class="sup-prox"><b>Nas próximas versões</b><ul><li>Equipe da supervisora, assinaturas e DIPs</li><li>Equipes das construtoras, avaliações, check lists e textos, mês a mês (o mês começa igual ao anterior)</li>' +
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
      pg = v || 'geral'; sujo = false;
      f = api.modal(html(), null, 'sup-box', function () { f = null; });
      f.addEventListener('click', function (e) {
        var b = e.target.closest('[data-s]');
        if (!b) return;
        var a = b.dataset.s;
        if (a === 'pg') ir(b.dataset.v);
        else if (a === 'gravar') gravar(b.dataset.cid);
        else if (a === 'copiar') copiar();
        else if (a === 'med') { var md = api.medicoes(); if (md) api.closeModal(md); }
      });
      f.addEventListener('keydown', function (e) {
        var r = e.target.closest && e.target.closest('tr[data-s]');
        if (r && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); ir(r.dataset.v); }
      });
      f.addEventListener('input', function (e) {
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
    return { abrir: abrir, aberto: function () { return !!(f && f.isConnected); }, atualiza: function () { if (f && f.isConnected && !sujo) desenha('manter'); },
      _t: { kmTexto: kmTexto, prazo: prazo, mestraLinhas: mestraLinhas } };
  };
})();
