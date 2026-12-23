/* Medições dos contratos: só na tela, com a análise e o acesso fornecidos pelo app.
 * Os resumos ficam por contrato; serviços e locais são montados só para a medição aberta.
 * Nenhuma leitura ou gravação de banco aqui (carregarAnalise continua no app.js).
 */
(function () {
  'use strict';

  window.Medicoes = function (op) {
    var host = op.host, esc = op.esc, fmtN = op.fmtN, dinheiro = op.dinheiro;
    var cache = {}, cid = '', med = null, modo = 'contrato', aba = 'grupos', zeradas = false, semValor = false;
    var segAberto = '', segTodas = false, segServ = false, segXls = false, segSem = null, segOrdem = 'km';
    var segRola = false;   // v231: veio do cartão do item (irItem): depois de desenhar, rola até ele e até os serviços
    // v202: o contrato aberto tem as partes Medições e Pagamentos; na tabela dos pagamentos, todas as linhas ou só as não pagas
    var secao = 'med', pagTodas = false, pagAbertas = false, ordSit = 'prazo', servAte = null, servTodos = false;
    var etapas = {}, grupo = null, busca = '', ordem = 'km', mesSel = null, mesManual = false, janela = null, fila = false, geracao = 0, resumoCel = false, resDet = false, matrizScroll = null, tipoMes = '', folha = false, folhaHist = false, folhaPula = false;
    // v430 (item 8): Cartões | Compactos, lembrado neste aparelho; abertos: os contratos com o cartão inteiro aberto no lugar
    var VISTA_KEY = 'diagrama-linear.medicoes-vista', vista = vistaLer(), abertos = {};
    var mqCel = window.matchMedia ? window.matchMedia('(max-width:700px)') : null;
    var meses = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];

    function numero(v) { return v == null || v === '' || !isFinite(Number(v)) ? null : Number(v); }
    function valor(v) { return numero(v) || 0; }
    function idx(ref) {
      var m = /^(\d{4})-(\d{2})(?:-|$)/.exec(String(ref || ''));
      return m && Number(m[2]) >= 1 && Number(m[2]) <= 12 ? Number(m[1]) * 12 + Number(m[2]) - 1 : null;
    }
    function mesTxt(i) { return i == null ? 'competência não informada' : meses[i % 12] + '/' + String(Math.floor(i / 12)).slice(-2); }
    function hoje() { var d = new Date(); return d.getFullYear() * 12 + d.getMonth(); }
    function pct(v) { return fmtN(v) + '%'; }
    function nMed(n) { return n + (n === 1 ? ' medição' : ' medições'); }
    function largura(v) { return Math.max(0, Math.min(100, valor(v))).toFixed(2); }
    function nome(c) {
      var n = /^\s*(?:CT\s*)?(?:\d{2}\s+)?0*(\d+)(\/\d{4})?\s*$/i.exec(String(c.numero || ''));
      return n ? 'CT ' + Number(n[1]) + (n[2] || '') : op.nome(c);
    }
    // v228 (item 4 dos Caminhos): o botão que sai de Medições para o contrato diz para onde vai ("Abrir contrato 424")
    function rotAbrirCt(c) {
      var n = /^\s*(?:CT\s*)?(?:\d{2}\s+)?0*(\d+)(\/\d{4})?\s*$/i.exec(String(c.numero || ''));
      return n ? 'Abrir contrato ' + Number(n[1]) : 'Abrir o contrato';
    }
    function decimal(v, casas) { return Number(v).toFixed(casas).replace('.', ','); }
    function pctCurto(v) { return decimal(v, 1) + '%'; }
    function compacto(v) {
      return Math.abs(v) >= 1000000 ? 'R$ ' + decimal(v / 1000000, 2) + ' mi' : Math.abs(v) >= 1000 ? 'R$ ' + decimal(v / 1000, 1) + ' mil' : dinheiro(v);
    }
    function moeda(v, sufixo) {
      var completo = dinheiro(v) + (sufixo || '');
      return '<span title="' + esc(completo) + '" aria-label="' + esc(completo) + '">' + esc(compacto(v) + (sufixo || '')) + '</span>';
    }
    // sinalização (709): conservação por baixo, com nome próprio (op.grupoNome, do app.js) e o km das MPs (op.kmMp; nos outros, null)
    function sinal(c) { return !!(op.grupoNome && op.grupoNome(c) === 'Sinalização'); }
    function kmMp(c, k) { var v = op.kmMp && k != null ? op.kmMp(c, k) : null; return typeof v === 'number' && isFinite(v) ? v : null; }
    // Supervisora (CT 393, tipo 'sup', v173): mede por produtos, sem km; vem numa seção própria no fim, sem diagrama
    function ehSup(c) { return !!(c && c.tipo === 'sup'); }
    function tipoCurto(c) { return ehSup(c) ? 'supervisão' : c.tipo === 'oae' ? 'OAEs' : sinal(c) ? 'sinalização' : c.tipo === 'conserva' ? 'conservação' : 'pontos críticos'; }
    function tipo(c) { return ehSup(c) ? 'Supervisão · todo o trecho' : c.tipo === 'oae' ? 'OAEs' : sinal(c) ? 'Sinalização · todo o eixo' : c.tipo === 'conserva' ? 'Conservação' + (c.superficie === 'pavimentada' ? ' · pista pavimentada' : ' · revestimento primário') : 'Pontos críticos'; }
    function faixa(c) {
      if (ehSup(c)) return c.supervisora || '';
      var a = kmMp(c, c.kmIni), b = kmMp(c, c.kmFim);
      return [c.lote, a != null && b != null ? op.kmRotulo(c) + ' ' + fmtN(a) + ' a ' + fmtN(b) : c.kmIni != null && c.kmFim != null ? 'km ' + fmtN(c.kmIni) + ' a ' + fmtN(c.kmFim) : ''].filter(Boolean).join(' · ');
    }
    function botao(act, txt, attrs, cls) { return '<button type="button" class="btn' + (cls ? ' ' + cls : '') + '" data-md="' + act + '"' + (attrs || '') + '>' + txt + '</button>'; }
    function vazio(txt) { return '<p class="md-vazio">' + esc(txt) + '</p>'; }
    function permitidos() { return op.contratos().filter(function (c) { return op.pode(c); }); }
    function contrato(id) { var r = null; permitidos().forEach(function (c) { if (c.id === id) r = c; }); return r; }
    function dado(c) {
      if (!c || !op.pode(c)) return null;
      var raw = op.base(c), cad = JSON.stringify([c.valores, c.prazos]), x = cache[c.id];
      if (!raw) { delete cache[c.id]; return null; }
      if (x && x.raw === raw && x.cad === cad) return x;
      var an = op.analise(c);
      if (!an) return null;
      var ms = (an.medicoes || []).slice().sort(function (a, b) { return (idx(a.ref) || 0) - (idx(b.ref) || 0) || a.n - b.n; });
      var porMes = {}, total = 0, comValor = 0, max = 0;
      ms.forEach(function (m) {
        total += valor(m.total); if (valor(m.total) !== 0) comValor++;
        max = Math.max(max, Math.abs(valor(m.total)));
        var i = idx(m.ref);
        if (i == null) return;
        if (!porMes[i]) porMes[i] = { total: 0, ms: [] };
        porMes[i].total += valor(m.total); porMes[i].ms.push(m);
      });
      var siac = an.siac || null, pi = siac && siac.ficha ? numero(siac.ficha.pi_vigente) : null, base = 'PI vigente (SIAC)';
      // item do cadastro marcado como base (base: true, ex.: PI com um TA que o SIAC ainda não registrou) vale antes do SIAC
      var marcado = (c.valores || []).filter(function (v) { return v && v.base === true && numero(v.valor) != null; });
      if (marcado.length) { var vb = marcado[marcado.length - 1]; pi = numero(vb.valor); base = String(vb.rotulo || 'PI') + ' (cadastro' + (vb.sit === 'conf' ? '' : ', previsto') + ')'; }
      if (pi == null) {
        ['pi vigente', 'pi inicial'].some(function (rotulo) {
          var vs = (c.valores || []).filter(function (v) { return String(v.rotulo || '').trim().toLowerCase() === rotulo && numero(v.valor) != null; });
          if (!vs.length) return false;
          pi = numero(vs[vs.length - 1].valor); base = rotulo === 'pi vigente' ? 'PI vigente (cadastro)' : 'PI inicial (cadastro)'; return true;
        });
      }
      var fim = null;
      (c.prazos || []).forEach(function (p) { var i = idx(p.data); if ((p.fim === 'exec' || p.fim === 'ambos') && i != null && (fim == null || i > fim)) fim = i; });
      if (fim == null && siac && siac.ficha) fim = idx(siac.ficha.termino_execucao);
      var comps = Object.keys(porMes).map(Number).sort(function (a, b) { return a - b; }), ult = ms.length ? ms[ms.length - 1] : null;
      var seis = comps.slice(-6), ritmo = seis.length ? seis.reduce(function (s, i) { return s + porMes[i].total; }, 0) / seis.length : null;
      var ultima = ult ? idx(ult.ref) : null, proje = fim != null && ultima != null && ritmo != null ? total + ritmo * Math.max(0, fim - ultima) : null;
      var reaj = null, nReaj = 0;
      if (siac && siac.medicoes) Object.keys(siac.medicoes).forEach(function (n) {
        var v = numero(siac.medicoes[n].total); if (v != null) { reaj = (reaj || 0) + v; nReaj++; }
      });
      x = { raw: raw, cad: cad, an: an, ms: ms, porMes: porMes, comps: comps, total: total, comValor: comValor, max: max, ult: ult,
        pi: pi, base: base, fim: fim, ritmo: ritmo, seis: seis, ultima: ultima, proje: proje, reaj: reaj, nReaj: nReaj, detalhes: {}, indice: null };
      cache[c.id] = x;
      return x;
    }
    function baseTxt(d) { return d.pi != null && d.pi > 0 ? pct(d.total / d.pi * 100) + ' de ' + dinheiro(d.pi) + ' · ' + d.base : 'falta o PI' + (d.pi === 0 ? ' (base igual a zero)' : ''); }
    function projTxt(d, inteiro) {
      if (!d.ult) return 'Sem medições para projetar';
      if (!(d.pi > 0)) return 'Projeção: falta o PI';
      if (d.fim == null) return 'Projeção: falta o fim da execução';
      if (d.proje == null) return 'Projeção: falta a competência';
      if (d.proje > d.pi && d.ritmo > 0) return 'PI acaba por ' + mesTxt(d.ultima + Math.ceil(Math.max(0, d.pi - d.total) / d.ritmo)) + ' (prazo ' + mesTxt(d.fim) + ')';
      return (inteiro ? Math.round(d.proje / d.pi * 100) + '%' : pct(d.proje / d.pi * 100)) + ' do PI até ' + mesTxt(d.fim);
    }
    function ritmoTxt(d) { return d.ritmo == null ? 'Sem base' : dinheiro(d.ritmo) + '/mês · ' + d.seis.length + (d.seis.length === 1 ? ' competência, ' : ' competências, ') + mesTxt(d.seis[0]) + ' a ' + mesTxt(d.seis[d.seis.length - 1]); }
    function falta(d) {
      if (d.ultima == null) return 'Sem medição carregada';
      var n = Math.max(0, hoje() - 1 - d.ultima);
      return n ? 'Sem medição no SIAC desde ' + mesTxt(d.ultima) + ' (' + n + (n === 1 ? ' mês)' : ' meses)') : 'Em dia: medição de ' + mesTxt(d.ultima) + ' no SIAC';
    }
    function reajHtml(d) { return d.reaj == null ? '' : '<small title="' + esc('Com reajuste ' + dinheiro(d.reaj) + ' · totais de ' + nMed(d.nReaj) + ' no SIAC') + '">com reajuste ' + moeda(d.reaj) + ' (SIAC)</small>'; }
    // v202: o que a consulta ao SIAC gravou de cada medição (med_mp.dados.siac): PI, reajuste, total, datas, processo e pagamento
    var IC_OK = '<svg class="md-ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>';
    var IC_REL = '<svg class="md-ic" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>';
    var IC_BAIXA = '<svg class="md-ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 4v11"/><path d="m7 10 5 5 5-5"/><path d="M5 20h14"/></svg>';
    var IC_COP = '<svg class="md-ic" viewBox="0 0 24 24" aria-hidden="true"><rect x="9" y="9" width="11" height="11" rx="2"/><path d="M5 15V6a2 2 0 0 1 2-2h9"/></svg>';
    function sMed(d, n) { var x = d.an.siac && d.an.siac.medicoes; return x && x[n] || null; }
    function totalMed(d, m) { var x = sMed(d, m.n); return x && numero(x.total) != null ? numero(x.total) : valor(m.total); }
    function reajMed(d, m) { var x = sMed(d, m.n); return x && numero(x.reaj) != null ? numero(x.reaj) : null; }
    // paga: processo de pagamento aprovado · apagar: AES emitido e com valor · zerada: nada a pagar · outra: outra situação do SIAC
    function pagSit(d, m) {
      var x = sMed(d, m.n), pg = x && x.pagamento;
      if (!pg || !pg.situacao) return '';
      if (/^processo de pagamento aprovado/i.test(pg.situacao)) return 'paga';
      if (!totalMed(d, m)) return 'zerada';
      return /aes emitid/i.test(pg.situacao) ? 'apagar' : 'outra';
    }
    function pagTxt(d, m) {
      var x = sMed(d, m.n), pg = x && x.pagamento, st = pagSit(d, m), dt = pg && pg.data ? ' em ' + dataTxt(pg.data) : '';
      return st === 'paga' ? 'Paga' + dt : st === 'apagar' ? 'AES emitido' + dt : st === 'zerada' ? 'Zerada, nada a pagar' : st ? pg.situacao + dt : '';
    }
    function pagIc(d, m) {
      var st = pagSit(d, m);
      return st === 'paga' ? '<span class="md-pg-ic paga">' + IC_OK + '</span>' : st === 'apagar' ? '<span class="md-pg-ic apagar">' + IC_REL + '</span>' : '<span class="md-pg-ic"></span>';
    }
    function pags(d) {
      if (d.pags) return d.pags;
      var r = { pi: 0, reaj: 0, nReaj: 0, tot: 0, pago: 0, nPago: 0, aPagar: 0, abertas: [], com: 0 };
      d.ms.forEach(function (m) {
        var t = totalMed(d, m), rj = reajMed(d, m), st = pagSit(d, m);
        r.pi += valor(m.total); r.tot += t;
        if (rj != null) { r.reaj += rj; r.nReaj++; }
        if (st) r.com++;
        if (st === 'paga') { r.pago += t; r.nPago++; } else if (st === 'apagar') { r.aPagar += t; r.abertas.push(m); }
      });
      d.pags = r;
      return r;
    }
    // média do total (PI + reajuste) das 6 últimas medições: a régua para dizer se o saldo de empenho cobre a próxima
    function media6(d) { var u = d.ms.slice(-6); return u.length ? u.reduce(function (s, m) { return s + totalMed(d, m); }, 0) / u.length : null; }
    function n2(v) { return dinheiro(v).replace(/^R\$\s*/, ''); }
    function consultaSiac(d) { var q = d.an.siac && d.an.siac.consulta; return q ? dataTxt(q) : ''; }
    function periodoTxt(a, b) {
      var x = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(a || '')), y = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(b || ''));
      if (!x || !y) return '';
      return (x[1] === y[1] && x[2] === y[2] ? x[3] : dataTxt(a)) + ' a ' + dataTxt(b);
    }
    function copiarBtn(txt, rotulo, comTexto) { return botao('copiar', IC_COP + (comTexto ? '<span>Copiar</span>' : ''), ' data-txt="' + esc(txt) + '" aria-label="' + esc(rotulo) + '" title="' + esc(rotulo) + '"', 'md-copiar' + (comTexto ? ' com-txt' : '')); }
    function copiar(txt, ok) {
      function falhou() {
        var t = document.createElement('textarea'); t.value = txt; t.setAttribute('readonly', ''); t.style.position = 'fixed'; t.style.opacity = '0';
        document.body.appendChild(t); t.select();
        var deu = false; try { deu = document.execCommand('copy'); } catch (e) { deu = false; }
        document.body.removeChild(t);
        if (op.toast) op.toast(deu ? ok : 'Não deu para copiar neste aparelho.');
      }
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(txt).then(function () { if (op.toast) op.toast(ok); }, falhou);
      else falhou();
    }
    function avisos(d, n) { return (d.an.alertas || []).filter(function (a) { return n == null || a.n == null || String(a.n) === String(n); }); }
    function estadoHtml(c) {
      var e = op.estado(c);
      if (e === 'erro') return vazio('Não foi possível atualizar a análise.') + botao('tentar', 'Tentar novamente', ' data-cid="' + esc(c.id) + '"');
      return vazio(e === 'carregando' || (!e && op.online()) ? 'Carregando medições…' : e === 'vazia' ? 'Ainda sem medições carregadas.' : 'Análise indisponível neste aparelho. Conecte-se para carregar.');
    }

    // uma leitura de cada vez. A próxima começa em outra tarefa, deixando a tela responder entre os contratos
    function carregar() {
      if (fila || !op.ativa()) return;
      var cs = permitidos(), pend = cs.filter(function (c) { return !op.estado(c) || op.estado(c) === 'carregando'; });
      if (!pend.length || !op.online()) return;
      fila = true;
      var jaLendo = pend.filter(function (c) { return op.estado(c) === 'carregando'; });
      var c = jaLendo[0] || pend[0], g = geracao;
      Promise.resolve(op.carregar(c)).then(terminou, terminou);
      function terminou() {
        fila = false;
        if (!op.ativa()) return;
        if (g !== geracao) { setTimeout(carregar, 0); return; }
        render();
        setTimeout(carregar, 0);
      }
    }
    function cabecalho(cs) {
      var carregados = cs.filter(function (c) { var d = dado(c); return d && d.ms.length; }).length;
      return '<div class="md-top"><div><h1>' + (modo === 'mes' ? 'Medições por mês' : modo === 'sit' ? 'Situação no SIAC' : 'Medições dos contratos') + '</h1><p>' + carregados + ' de ' + cs.length + ' contratos com medições carregadas.' + (modo === 'sit' ? ' Pagamento, empenho, prazos e garantia.' : ' Valores a preços iniciais (PI).') + '</p></div>' +
        '<div class="seg md-modo" role="group" aria-label="Organização">' + [['contrato', 'Por contrato'], ['mes', 'Por mês'], ['sit', 'Situação']].map(function (x) {
          return '<button type="button" data-md="modo" data-v="' + x[0] + '" aria-pressed="' + (modo === x[0]) + '">' + x[1] + '</button>';
        }).join('') + '</div></div>';
    }
    // v430 (item 8, pranchas Melhora 1, 3, 4 e 5): o cartão do contrato em ordem (nome, selos, números), a barra que se explica
    // (previsão no ritmo atual, traço onde ela para e rótulos embaixo), a parte do contrato a PI separada da caixa do SIAC e o
    // modo compacto (Cartões | Compactos; no celular, Cartões | Lista). Tocar no compacto, ou no cartão curto do celular, abre
    // o cartão inteiro no lugar (abertos[cid]); a escolha do modo fica guardada neste aparelho
    function vistaLer() { try { return localStorage.getItem(VISTA_KEY) === 'compactos' ? 'compactos' : 'cartoes'; } catch (e) { return 'cartoes'; } }
    function vistaGravar(v) { try { localStorage.setItem(VISTA_KEY, v); } catch (e) { } }
    // onde a previsão no ritmo atual para: o mês em que o PI acaba (antes do fim do prazo) ou o % no fim do prazo
    function prevInfo(d) {
      if (!d.ult || !(d.pi > 0) || d.fim == null || d.proje == null) return null;
      if (d.proje > d.pi && d.ritmo > 0) return { mes: d.ultima + Math.ceil(Math.max(0, d.pi - d.total) / d.ritmo), pct: 100, acaba: true, larg: 100 };
      return { mes: d.fim, pct: Math.max(0, Math.round(d.proje / d.pi * 100)), acaba: false, larg: Number(largura(d.proje / d.pi * 100)) };
    }
    // (Neon, 2ª) se a última medição já é de depois do fim do prazo, não há previsão: o rótulo diz que o prazo passou
    function prazoPassou(d, pv) { return pv && !pv.acaba && d.ultima > d.fim; }
    function prevRot(d) { var pv = prevInfo(d); return pv ? (prazoPassou(d, pv) ? 'prazo ' + mesTxt(d.fim) + ' já passou' : 'previsão: ' + mesTxt(pv.mes) + ' → ' + pv.pct + '%') : projTxt(d); }
    function prevFrase(d) {
      var pv = prevInfo(d);
      if (!pv) return (d.ritmo != null ? 'Ritmo das 6 últimas medições: ' + moeda(d.ritmo, '/mês') + '. ' : '') + esc(projTxt(d)) + '.';
      var r = d.ritmo != null ? ' (' + moeda(d.ritmo, '/mês') + ')' : '';
      if (pv.acaba) return 'No ritmo atual' + r + ', o PI acaba em <b>' + esc(mesTxt(pv.mes)) + '</b>' + (pv.mes < d.fim ? ', antes do fim (' + esc(mesTxt(d.fim)) + ').' : pv.mes > d.fim ? ', depois do fim do prazo (' + esc(mesTxt(d.fim)) + ').' : ', no fim do prazo (' + esc(mesTxt(d.fim)) + ').');
      // a última medição já é de depois do fim do prazo: não há o que prever até lá
      if (d.ultima > d.fim) return 'O fim do prazo usado na conta (' + esc(mesTxt(d.fim)) + ') é anterior à última medição (' + esc(mesTxt(d.ultima)) + '); medido até aqui: <b>' + pv.pct + '%</b>.';
      return 'No ritmo atual' + r + ', chega a <b>' + pv.pct + '% em ' + esc(mesTxt(pv.mes)) + '</b>, o fim do prazo.';
    }
    function barraPrev(d, rot) {
      if (!(d.pi > 0)) return '';
      var pv = prevInfo(d), hj = pctCurto(d.total / d.pi * 100);
      var b = '<span class="md-barra"><span class="md-bar" role="img" aria-label="' + esc('Medido hoje ' + hj + ' (' + baseTxt(d) + '); ' + (pv ? prevRot(d) + (prazoPassou(d, pv) ? '' : ' no ritmo atual') : projTxt(d))) + '">' +
        (pv ? '<i class="md-proj" style="width:' + pv.larg.toFixed(2) + '%"></i>' : '') + '<i style="width:' + largura(d.total / d.pi * 100) + '%"></i></span>' +
        (pv ? '<i class="md-traco" style="left:clamp(0px,calc(' + pv.larg.toFixed(2) + '% - 1px),calc(100% - 2px))" aria-hidden="true"></i>' : '') + '</span>';
      if (!rot) return b;
      return b + '<span class="md-bar-rot" aria-hidden="true"><span>hoje <b>' + esc(hj) + '</b></span><span>' + (pv ? (prazoPassou(d, pv) ? 'prazo <b>' + esc(mesTxt(d.fim)) + '</b> já passou' : 'previsão: <b>' + esc(mesTxt(pv.mes) + ' → ' + pv.pct + '%') + '</b>') : esc(projTxt(d))) + '</span></span>';
    }
    // os selos do alto: fim do prazo (vermelho até 90 dias ou vencido, âmbar até 120), 3+ meses sem medição no SIAC e o que está a pagar
    function selosLista(c, d) {
      var p = prazosCt(c, d), ne = dias(p.exe), ms = mesesSem(d), r = [];
      if (ne != null && ne < 0) r.push({ t: 'Fim já passou', k: 'Fim passou', tom: 'dg', x: 'O prazo de execução terminou em ' + dataTxt(p.exe) + '.' });
      else if (ne != null && ne <= 120) r.push({ t: ne === 0 ? 'Fim hoje' : 'Fim em ' + ne + (ne === 1 ? ' dia' : ' dias'), k: ne === 0 ? 'Fim hoje' : 'Fim em ' + ne + ' d', tom: ne <= 90 ? 'dg' : 'at', x: 'O prazo de execução termina em ' + dataTxt(p.exe) + '.' });
      if (ms != null && ms >= 3) r.push({ t: ms + ' meses sem medição no SIAC', k: ms + ' m sem SIAC', tom: 'at', x: 'A última medição no SIAC é de ' + mesTxt(d.ultima) + '.' });
      pags(d).abertas.forEach(function (m) { r.push({ t: m.n + 'ª a pagar', k: m.n + 'ª a pagar', tom: 'at', ic: IC_REL, x: 'A ' + m.n + 'ª medição tem a autorização de pagamento (AES) emitida no SIAC e espera o pagamento.' }); });
      return { l: r, borda: ne != null && ne <= 90 ? 'dg' : ms != null && ms >= 3 ? 'at' : '' };
    }
    function selosHtml(c, d, curto) {
      var s = selosLista(c, d).l;
      if (!s.length) return '<span class="md-selos"><span class="md-selo-ok">' + (curto ? 'em dia' : 'Em dia no SIAC e no prazo') + '</span></span>';
      return '<span class="md-selos">' + s.map(function (x) { return '<span class="md-chip-ct ' + x.tom + '" title="' + esc(x.x) + '">' + (x.ic || '') + esc(curto ? x.k : x.t) + '</span>'; }).join('') + '</span>';
    }
    function selosTxt(c, d) { var s = selosLista(c, d).l; return s.length ? s.map(function (x) { return x.t; }).join(', ') : 'em dia no SIAC e no prazo'; }
    function pctSaldo(d, tag) {
      return '<' + tag + ' class="md-saldo"><b class="md-accent">' + esc(d.pi > 0 ? pctCurto(d.total / d.pi * 100) + ' do valor medido (PI)' : 'falta o PI') + '</b><span>Saldo <b>' + (d.pi != null ? moeda(d.pi - d.total) : 'falta o PI') + '</b></span></' + tag + '>';
    }
    // a parte de cima: o contrato a preços iniciais
    function parteContrato(c, d) {
      // vermelho até 90 dias, como o selo e o compacto (revisão do Neon da v430)
      var p = prazosCt(c, d), ne = dias(p.exe), tn = tomDias(ne, 90, 120);
      return '<div class="md-parte-pi"><span class="md-parte">Contrato · a preços iniciais (PI)</span>' + pctSaldo(d, 'div') + barraPrev(d, true) +
        '<div class="md-medido"><span><b>' + moeda(d.total) + '</b> medido</span><span title="' + esc(d.base) + '">' + (d.pi != null ? 'de ' + moeda(d.pi) + ' (' + esc(d.base.replace(/ \(.+\)$/, '')) + ')' : 'falta o PI') + '</span></div>' +
        '<p class="md-prev" title="' + esc('Ritmo: ' + ritmoTxt(d)) + '">' + prevFrase(d) + '</p>' +
        (p.exe ? '<p class="md-fim">Fim da execução <b' + (tn && tn !== 'ok' ? ' class="md-tom-' + tn + '"' : '') + '>' + esc(dataTxt(p.exe) + ' · ' + diasTxt(ne)) + '</b></p>' : '') + '</div>';
    }
    // a caixa de baixo: o que o SIAC diz (com reajuste); sem leitura do SIAC, as medições carregadas
    function caixaSiac(c, d) {
      var ult = d.ult.n + 'ª · ' + mesTxt(d.ultima), atr = mesesSem(d) >= 3 ? ' md-aviso' : '';
      if (!d.an.siac) return '<div class="md-caixa"><span class="md-parte">Medições · sem leitura do SIAC</span>' +
        '<div class="md-cx-l"><span>Última <b>' + esc(ult) + '</b></span><b>' + moeda(d.ult.total) + '</b></div>' +
        '<div class="md-cx-s">' + esc(nMed(d.ms.length) + ' (' + d.comValor + ' com valor)') + ' · avisos da leitura: <b>' + avisos(d).length + '</b></div>' +
        '<small class="md-cx-falta' + atr + '">' + esc(falta(d)) + '</small></div>';
      var st = pagSit(d, d.ult), pt = pagTxt(d, d.ult), e = empMed(d), tu = totalMed(d, d.ult);
      var h = '<div class="md-caixa"><span class="md-parte">No SIAC · com reajuste</span>' +
        '<div class="md-cx-l"><span>Última <b>' + esc(ult) + '</b></span><b>' + moeda(tu) + '</b></div>' +
        '<div class="md-cx-s"><span' + (st === 'apagar' ? ' class="md-tom-at"' : '') + '>' + esc(pt || 'Pagamento da última: —') + '</span>' +
        (d.reaj != null ? ' · <span class="md-nw" title="' + esc('Com reajuste ' + dinheiro(d.reaj) + ' · totais de ' + nMed(d.nReaj) + ' no SIAC') + '">medido com reajuste <b>' + moeda(d.reaj) + '</b></span>' : '') + '</div>' +
        '<small class="md-cx-falta' + atr + '">' + esc(falta(d)) + '</small>';
      h += '<div class="md-cx-emp"><span>Saldo de empenho <b>' + (e ? moeda(e.saldo) : '—') + '</b></span>' +
        (e && tu > 0 ? '<small class="' + (e.saldo < tu ? 'md-tom-at' : '') + '">' + esc((e.saldo < tu ? 'não cobre' : 'cobre') + ' uma medição como a última (' + compacto(tu) + ')') + '</small>' : '') + '</div>';
      return h + '</div>';
    }
    function cartao(c) {
      var d = dado(c), attrs = ' data-cid="' + esc(c.id) + '"', aberto = !!abertos[c.id];
      // v266 (P12): com medições, o cartão inteiro abre as medições; o nome é o link (teclado e leitor de tela)
      var abre = !!(d && d.ms.length);
      var h = '<article class="card md-card md-card-desktop' + (aberto ? ' md-card-aberto' : '') + (abre ? ' md-card-abre" data-md="abrir"' + attrs : '"') + (aberto ? ' id="mdCt-' + esc(c.id) + '"' : '') + '><div class="md-top"><div><h2>' +
        (abre ? '<button type="button" class="md-ct-link" data-md="abrir"' + attrs + ' title="Abrir as medições de ' + esc(nome(c)) + '">' + esc(nome(c)) + ' <span aria-hidden="true">›</span></button>' : esc(nome(c))) +
        '</h2><small>' + esc(tipo(c)) + '</small><small>' + esc(faixa(c)) + '</small></div>' +
        (aberto ? botao('expande', 'Recolher <span aria-hidden="true">▴</span>', attrs + ' aria-expanded="true"', 'ghost md-recolher' + (vista === 'compactos' ? '' : ' md-so-cel')) : '') + '</div>';
      if (!d || !d.ms.length) h += d && !d.ms.length && op.estado(c) === 'ok' ? vazio('Ainda sem medições carregadas.') : estadoHtml(c);
      else {
        var fs = foraSiac(c);
        h += selosHtml(c, d) + parteContrato(c, d) + caixaSiac(c, d);
        h += '<div class="md-acoes">' + (fs.length ? '<small class="md-nota"><svg class="md-ic" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7.5v.5"/></svg><span>Fora do SIAC: ' + esc(fs.map(function (x) { return x.t; }).join('; ')) + '</span></small>' : '<span></span>') +
          botao('abrir', 'Abrir medições →', attrs) + '</div>';
        if (op.estado(c) === 'carregando') h += '<small role="status">Atualizando a análise…</small>';
        if (op.estado(c) === 'erro') h += estadoHtml(c);
      }
      h += '</article>';
      if (!d || !d.ms.length) return h.replace('md-card-desktop', 'md-card-estado');
      var ult = d.ult.n + 'ª · ' + mesTxt(d.ultima), rot = 'Mostrar o cartão inteiro de ' + nome(c) + '; última: ' + ult + '; ' + baseTxt(d) + '; saldo: ' + (d.pi != null ? dinheiro(d.pi - d.total) : 'falta o PI') + '; ' + selosTxt(c, d) + '; ' + prevRot(d);
      if (vista === 'compactos') return aberto ? h : compacto1(c, d, rot);
      if (aberto) return h;
      return h + '<button type="button" class="card md-card md-card-cel" data-md="expande"' + attrs + ' aria-expanded="false" aria-label="' + esc(rot) + '"><span class="md-cel-top"><b>' + esc(nome(c)) + '</b><span>Última: <b>' + esc(ult) + '</b></span></span>' +
        selosHtml(c, d) + barraPrev(d, true) + pctSaldo(d, 'span') + '</button>';
    }
    // o compacto: nome, tipo, selos, %, saldo, barra com a previsão e a linha da última medição
    function compacto1(c, d, rot) {
      var s = selosLista(c, d), p = prazosCt(c, d), ne = dias(p.exe), x = sMed(d, d.ult.n), pg = x && x.pagamento, st = pagSit(d, d.ult);
      var paga = st === 'paga' && pg.data && /^\d{4}-\d{2}-\d{2}/.test(pg.data) ? 'paga ' + dataTxt(pg.data).slice(0, 5) : st === 'apagar' ? 'a pagar' : '';
      var tp = tipoCurto(c);
      return '<button type="button" class="card md-comp' + (s.borda ? ' md-borda-' + s.borda : '') + '" data-md="expande" data-cid="' + esc(c.id) + '" aria-expanded="false" aria-label="' + esc(rot) + '">' +
        '<span class="md-comp-top"><b>' + esc(nome(c)) + ' <span aria-hidden="true">›</span></b><small>' + esc(tp.charAt(0).toUpperCase() + tp.slice(1)) + '</small></span>' +
        selosHtml(c, d, true) + '<span class="md-comp-num"><b class="md-accent">' + esc(d.pi > 0 ? pctCurto(d.total / d.pi * 100) : 'falta o PI') + '</b><span>Saldo <b>' + (d.pi != null ? moeda(d.pi - d.total) : '—') + '</b></span></span>' +
        barraPrev(d, false) +
        '<span class="md-comp-ult">Última <b>' + esc(d.ult.n + 'ª · ' + mesTxt(d.ultima)) + '</b><span class="md-comp-mais">' + (paga ? ' · ' + esc(paga) : '') +
        (p.exe ? ' · <span class="md-nw">fim <b' + (ne != null && ne <= 90 ? ' class="md-tom-dg"' : '') + '>' + esc(dataTxt(p.exe)) + '</b></span>' : '') + '</span></span></button>';
    }
    function semMedicoes(c) {
      var d = dado(c);
      return op.estado(c) !== 'carregando' && (d ? !d.ms.length : op.estado(c) === 'vazia');
    }
    function semMedicoesHtml(cs, pilulas) {
      var csSem = cs.filter(semMedicoes);
      return !csSem.length ? '' : '<div class="md-sem-med"><span>Ainda sem medições carregadas:</span> ' + (pilulas ? csSem.map(function (c) { return '<span class="md-sem-pill">' + esc(nome(c)) + '</span>'; }).join('') : esc(csSem.map(nome).join(', '))) + '</div>';
    }
    function inicioHtml(cs) {
      var soma = 0, n = 0, al = 0, ultTipos = {}, apg = 0, napg = 0, emp = 0, nemp = 0;
      cs.forEach(function (c) { var d = dado(c), t = tipoCurto(c); if (d && d.ms.length) { soma += d.total; n++; al += avisos(d).length; var pg0 = pags(d), e0 = empMed(d); apg += pg0.aPagar; napg += pg0.abertas.length; if (e0) { emp += e0.saldo; nemp++; } if (d.ultima != null && (ultTipos[t] == null || d.ultima > ultTipos[t])) ultTipos[t] = d.ultima; } });
      // v297: faixa fina do resumo (proposta "Resumo 4" de 04/12): medido com o PI somado, a pagar, empenho, quantos estão há 3+
      // meses sem medição no SIAC; "Detalhes" abre a última competência por tipo. Substitui a frase da "Última competência"
      var piSoma = 0, nPi = 0, nBaixo = 0, n3 = 0, porTipo = {};
      cs.forEach(function (c) {
        var d = dado(c), t = tipoCurto(c);
        if (!d || !d.ms.length) return;
        if (d.pi > 0) { piSoma += d.pi; nPi++; }
        var e1 = empMed(d), tu1 = d.ult ? totalMed(d, d.ult) : 0; if (e1 && tu1 > 0 && e1.saldo < tu1) nBaixo++;   // (Neon, 2ª) como na caixa do SIAC: só com a última > 0
        var ms = mesesSem(d), pt = porTipo[t] || (porTipo[t] = { n: 0, atr: 0 });
        pt.n++; if (ms != null && ms >= 3) { pt.atr++; n3++; }
      });
      // v284: a busca e a ordem num cartão só (padrão novo da barra de filtro, .bf do index.html). A lista da ordem é a caixa de
      // escolha de sempre, invisível por cima da parte
      var ORDENS = [['km', 'pelo km'], ['saldo', 'menor saldo'], ['antiga', 'medição mais antiga'], ['avisos', 'mais avisos']];
      var LUPA = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><circle cx="11" cy="11" r="6.5"/><path d="m16 16 4.5 4.5"/></svg>';
      // v430 (8d): Mostrar Cartões | Compactos entre a busca e o Ordenar (no celular, Cartões | Lista numa linha acima da lista)
      var vistaBts = function (cls) {
        return '<span class="md-vista' + cls + '" role="group" aria-label="Mostrar os contratos como">' + [['cartoes', 'Cartões', 'Cartões'], ['compactos', 'Compactos', 'Lista']].map(function (x) {
          return '<button type="button" class="md-vista-b' + (cls ? ' md-vista-bl' : '') + '" data-md="vista" data-v="' + x[0] + '" aria-pressed="' + (vista === x[0]) + '"><span class="md-so-pc">' + x[1] + '</span><span class="md-so-cel">' + x[2] + '</span></button>';
        }).join('') + '</span>';
      };
      var h = cabecalho(cs) + '<div class="md-filtros"><div class="bf cheia"><div class="bf-p fl"><span class="bf-i">' + LUPA + '</span><div class="bf-t fl"><label class="bf-r" for="mdBusca">Buscar serviço</label>' +
        '<input type="search" class="bf-in" id="mdBusca" placeholder="Nome ou código: roçada, 50821…" value="' + esc(busca) + '"></div></div>' +
        '<div class="bf-p md-vista-p"><div class="bf-t"><span class="bf-r">Mostrar</span>' + vistaBts('') + '</div></div>' +
        '<div class="bf-p"><div class="bf-t"><span class="bf-r">Ordenar</span><span class="bf-v" aria-hidden="true">' + esc((ORDENS.filter(function (x) { return x[0] === ordem; })[0] || ORDENS[0])[1]) + '</span></div><i class="bf-s"></i>' +
        '<select id="mdOrdem" class="bf-sel" aria-label="Ordenar os contratos">' + ORDENS.map(function (x) { return '<option value="' + x[0] + '"' + (ordem === x[0] ? ' selected' : '') + '>' + x[1] + '</option>'; }).join('') + '</select></div></div></div>' +
        '<div id="mdBuscaRes" aria-live="polite">' + buscaHtml(cs) + '</div>' + resumoHtml();
      function resumoHtml() {
        var pctT = nPi === n && piSoma > 0 ? soma / piSoma * 100 : null;
        var r = '<section class="md-resumo card" aria-label="Resumo dos contratos"><div class="mr-faixa">' +
          '<div class="mr-seg mr-med"' + (pctT != null ? ' title="' + esc('de ' + dinheiro(piSoma) + ' (PI vigente somado dos ' + n + ' contratos)') + '"' : '') + '><span class="md-label">Medido (PI)</span><span class="mr-v"><strong>' + moeda(soma) + '</strong>' +
          (pctT != null ? '<span class="mr-bar" aria-hidden="true"><i style="width:' + largura(pctT) + '%"></i></span><b class="md-accent">' + pctCurto(pctT) + '</b>' : '') + '</span></div>';
        if (nemp) {
          r += '<button type="button" class="mr-seg mr-btn" data-md="modo" data-v="sit" aria-label="' + esc('A pagar no SIAC: ' + (napg ? compacto(apg) + ', ' + nMed(napg) : 'nada') + '. Abrir a Situação') + '"><span class="md-label">A pagar no SIAC</span><span class="mr-v"><span class="mr-lc">a pagar </span><strong>' + (napg ? moeda(apg) : 'Nada') + '</strong>' + (napg ? '<small> · ' + nMed(napg) + '</small>' : '') + '</span></button>' +
            '<div class="mr-seg"><span class="md-label">Saldo de empenho</span><span class="mr-v"><span class="mr-lc">empenho </span><strong>' + moeda(emp) + '</strong>' + (nBaixo ? '<small class="mr-at"> · menor que a última em ' + nBaixo + '</small>' : '') + '</span></div>';
        } else r += '<div class="mr-seg"><span class="md-label">Avisos para conferir</span><span class="mr-v"><strong>' + al + '</strong></span></div>';
        r += '<div class="mr-seg' + (n3 ? ' mr-at' : '') + '"><span class="md-label">Sem medição no SIAC há 3+ meses</span><span class="mr-v"><strong>' + n3 + ' de ' + n + '</strong><small> contratos</small><span class="mr-lc"> com 3+ meses sem SIAC</span></span></div>' +
          '<button type="button" class="mr-det" data-md="resdet" aria-expanded="' + resDet + '" aria-controls="mdResDet">' + (resDet ? 'Fechar ▴' : 'Detalhes ▾') + '</button></div>';
        var tipos = ['supervisão', 'conservação', 'pontos críticos', 'OAEs', 'sinalização'].filter(function (t) { return ultTipos[t] != null; });
        r += '<div class="mr-tipos" id="mdResDet"' + (resDet ? '' : ' hidden') + '><span class="md-label">Última medição no SIAC, por tipo</span><div class="mr-tlist">' + tipos.map(function (t) {
          var pt = porTipo[t];
          return '<div class="mr-tipo"><span>' + esc(t.charAt(0).toUpperCase() + t.slice(1)) + '</span><b>' + esc(mesTxt(ultTipos[t])) + '</b>' +
            (pt.atr ? '<small class="mr-chip at">' + pt.atr + ' de ' + pt.n + ' com 3+ meses</small>' : '<small class="mr-chip">em dia</small>') + '</div>';
        }).join('') + '</div></div>';
        return r + '</section>';
      }
      var list = cs.slice().sort(function (a, b) {
        var da = dado(a), db = dado(b), va, vb;
        if (ordem === 'saldo') { va = da && da.pi != null ? da.pi - da.total : Infinity; vb = db && db.pi != null ? db.pi - db.total : Infinity; }
        else if (ordem === 'antiga') { va = da && da.ultima != null ? da.ultima : Infinity; vb = db && db.ultima != null ? db.ultima : Infinity; }
        else if (ordem === 'avisos') { va = da ? -avisos(da).length : 0; vb = db ? -avisos(db).length : 0; }
        else { va = a.kmIni == null ? Infinity : valor(a.kmIni); vb = b.kmIni == null ? Infinity : valor(b.kmIni); }
        return va - vb || nome(a).localeCompare(nome(b));
      });
      var obras = list.filter(function (c) { return !ehSup(c); }), sups = list.filter(ehSup), comp = vista === 'compactos' ? ' md-compactos' : '';
      var nCom = list.filter(function (c) { return !semMedicoes(c); }).length;
      // v430 (8b): a legenda única da barra, no alto da lista; no celular, curta numa linha
      h += '<div class="md-leg-topo" aria-label="Como ler a barra dos contratos"><span><i class="md-swatch medido"></i>medido</span>' +
        '<span><i class="md-swatch proj"></i><span class="md-so-pc">previsão no ritmo atual até o fim do prazo</span><span class="md-so-cel">previsão até o fim</span></span>' +
        '<span><i class="md-swatch resto"></i><span class="md-so-pc">ficaria sem medir</span><span class="md-so-cel">fica sem medir</span></span>' +
        '<span class="md-so-pc"><i class="md-swatch traco"></i>onde a previsão para</span>' +
        '<span class="md-so-pc md-leg-ritmo" title="Média das últimas 6 competências registradas; zeradas contam, lacunas não contam">ritmo = média das 6 últimas medições</span></div>' +
        '<div class="md-vista-cel"><span>' + esc(nCom + (nCom === 1 ? ' contrato, ' : ' contratos, ') + (ORDENS.filter(function (x) { return x[0] === ordem; })[0] || ORDENS[0])[1]) + '</span>' + vistaBts(' md-vista-l') + '</div>';
      h += '<section class="md-cards' + comp + '" aria-label="Contratos">' + obras.filter(function (c) { return !semMedicoes(c); }).map(cartao).join('') + '</section>' + semMedicoesHtml(obras, true);
      if (sups.length) h += '<h2 class="md-sec">Supervisão</h2><section class="md-cards' + comp + '" aria-label="Supervisão">' + sups.filter(function (c) { return !semMedicoes(c); }).map(cartao).join('') + '</section>' + semMedicoesHtml(sups, true);
      return h;
    }

    // a lista completa de serviços por medição: a própria análise (porMedicao) ou, na análise por ponte (424), a do Resumo da
    // Medição do SIAC (siac.itens), que traz também a administração local, a mobilização e o canteiro
    function consol(an) {
      if (an.porMedicao) return { servicos: an.servicos || [], porMedicao: an.porMedicao, nomeCod: {} };
      var it = an.siac && an.siac.itens;
      return it && it.porMedicao ? { servicos: it.servicos || [], porMedicao: it.porMedicao, nomeCod: it.nomeCod || {} } : null;
    }
    // as duas formas existentes: consolidado porMedicao (ou siac.itens), ou só os serviços .por de cada ponte
    function linhas(d, n) {
      if (d.detalhes[n]) return d.detalhes[n];
      var an = d.an, cs = consol(an), rows = [], ix = {}, locais = {}, pts = op.pontos(contrato(cid) || {}), nomes = {};
      pts.forEach(function (p) { nomes[p.id] = p.nome || p.codigo || p.id; });
      Object.keys(an.pontes || {}).forEach(function (pid) {
        var p = an.pontes[pid];
        (p.servicos || []).forEach(function (s) {
          var qv = s.por && s.por[n]; if (!qv || (!valor(qv[0]) && !valor(qv[1]))) return;
          // o nome curto do serviço da ponte e, com siac.itens, os códigos do SIAC a que ele corresponde
          [String(s.id || s.cod || s.nome)].concat(cs && cs.nomeCod[s.nome] || []).forEach(function (k) {
            if (!locais[k]) locais[k] = [];
            if (locais[k].indexOf(nomes[pid] || p.nome || pid) < 0) locais[k].push(nomes[pid] || p.nome || pid);
          });
        });
      });
      var pm = cs && cs.porMedicao[n];
      if (pm) {
        cs.servicos.forEach(function (s) { ix[s.id || s.cod] = s; });
        cs.servicos.forEach(function (s) { if (s.cod && !ix[s.cod]) ix[s.cod] = s; });
        Object.keys(pm).forEach(function (k) {
          var s = ix[k] || { cod: k, nome: k }, qv = pm[k];
          rows.push({ id: k, s: s, q: valor(qv[0]), v: valor(qv[1]), locais: locais[k] || locais[s.cod] || [] });
        });
        // capítulos/grupos do catálogo sem serviço nesta competência ficam recolhidos, com valor zero
        cs.servicos.forEach(function (s) {
          var k = String(s.id || s.cod);
          if (!Object.prototype.hasOwnProperty.call(pm, k) && !rows.some(function (r) { return r.s === s; })) rows.push({ id: k, s: s, q: 0, v: 0, locais: [] });
        });
      } else {
        Object.keys(an.pontes || {}).forEach(function (pid) {
          (an.pontes[pid].servicos || []).forEach(function (s) {
            var qv = s.por && s.por[n]; if (!qv) return;
            var k = String(s.id || s.cod || s.nome), r = ix[k];
            if (!r) { r = ix[k] = { id: k, s: s, q: 0, v: 0, locais: locais[k] || [] }; rows.push(r); }
            r.q += valor(qv[0]); r.v += valor(qv[1]);
          });
        });
        // análise por ponte (424): a administração local, a mobilização e o canteiro não têm ponte e entram só no total da
        // medição; a diferença vira um grupo próprio, para os grupos fecharem com o total
        var mt = null, soma = 0;
        d.ms.forEach(function (m) { if (String(m.n) === String(n)) mt = valor(m.total); });
        rows.forEach(function (r) { soma += r.v; });
        if (mt != null && Math.abs(mt - soma) > 1) rows.push({ id: '_semponte', s: { cod: '', nome: 'Administração local, mobilização e canteiro (a análise não detalha por serviço)', un: '', g: 'semponte' }, q: null, v: mt - soma, locais: [], semPonte: true });
      }
      rows.sort(function (a, b) { return b.v - a.v; });
      var gs = [], gi = {}, labels = {};
      op.grupos(contrato(cid) || {}).forEach(function (g) { labels[g.key] = g.label || g.short; });
      rows.forEach(function (r) {
        var s = r.s, k = s.grupo ? 'cap:' + s.grupo : s.g || 'semlocal';
        if (!gi[k]) { gi[k] = { key: k, nome: s.grupo ? nomeGrupo(s.grupo) : labels[k] || (k === 'semlocal' ? op.semLocal.short : k === 'semponte' ? 'Sem OAE' : k), rows: [], v: 0 }; gs.push(gi[k]); }
        gi[k].rows.push(r); gi[k].v += r.v;
      });
      gs.sort(function (a, b) { return b.v - a.v; });
      var dt = { rows: rows, grupos: gs };
      d.detalhes[n] = dt;
      return dt;
    }
    function buscaHtml(cs) {
      if (!busca.trim()) return '';
      var q = normal(busca), rs = [];
      cs.forEach(function (c) {
        var d = dado(c); if (!d) return;
        if (!d.indice) {
          var ag = {}, si = {}, cb = consol(d.an);
          (cb ? cb.servicos : []).forEach(function (s) { si[s.id || s.cod] = s; });
          (cb ? cb.servicos : []).forEach(function (s) { if (s.cod && !si[s.cod]) si[s.cod] = s; });
          function soma(s, k, n, qv) {
            if (!valor(qv[0]) && !valor(qv[1])) return;
            if (!ag[k]) ag[k] = { s: s, q: 0, v: 0, ns: [] };
            ag[k].q += valor(qv[0]); ag[k].v += valor(qv[1]);
            if (ag[k].ns.indexOf(n) < 0) ag[k].ns.push(n);
          }
          d.ms.forEach(function (m) {
            var pm = cb && cb.porMedicao[m.n];
            if (pm) Object.keys(pm).forEach(function (k) { soma(si[k] || { cod: k, nome: k }, k, m.n, pm[k]); });
            else Object.keys(d.an.pontes || {}).forEach(function (pid) { (d.an.pontes[pid].servicos || []).forEach(function (s) { if (s.por && s.por[m.n]) soma(s, s.id || s.cod || s.nome, m.n, s.por[m.n]); }); });
          });
          d.indice = Object.keys(ag).map(function (k) { return ag[k]; });
        }
        d.indice.forEach(function (r) { if (normal((r.s.cod || '') + ' ' + r.s.nome).indexOf(q) >= 0) rs.push({ c: c, d: d, r: r }); });
      });
      return '<section class="card md-card"><h2>' + rs.length + ' serviços encontrados</h2><small>Totais nas medições carregadas; a busca se completa conforme as análises chegam.</small>' +
        (rs.length ? rs.map(function (x) { var r = x.r; return '<div class="md-resultado"><b>' + esc([nome(x.c), String(r.s.cod || '').trim(), r.s.nome].filter(Boolean).join(' · ')) + '</b><span>' + esc(fmtN(r.q)) + ' ' + esc(op.unTxt(r.s.un)) + ' · ' + esc(dinheiro(r.v)) + ' (PI)</span><div class="md-links">' + r.ns.map(function (n) { return botao('abrir', esc(op.medTxt(x.d.an, n)), ' data-cid="' + esc(x.c.id) + '" data-n="' + esc(n) + '"'); }).join('') + '</div></div>'; }).join('') : vazio('Nenhum serviço encontrado nos contratos carregados.')) + '</section>';
    }
    function normal(s) { return String(s || '').toLowerCase().replace(/[áàâãä]/g, 'a').replace(/[éêèë]/g, 'e').replace(/[íìîï]/g, 'i').replace(/[óòôõö]/g, 'o').replace(/[úùûü]/g, 'u').replace(/ç/g, 'c'); }
    // o tipo do grupo, sem o número e sem "PONTO 01 - KM 873,89 AO 874,49 - " (planilhas por ponto, como a do 315)
    function grupoTipo(g) { return nomeGrupo(String(g || '').replace(/^[\d,.]+\s*-\s*/, '').replace(/^ponto\s*\d+\s*-\s*km\s*[\d.,]+\s*(ao|a|-)\s*(km\s*)?[\d.,]+\s*-\s*/i, '')); }
    function nomeGrupo(s) {
      s = String(s || '').replace(/^[\d,.]+\s*-\s*/, '').trim().toLowerCase();
      return s.replace(/[a-záàâãäéêèëíìîïóòôõöúùûüç]/, function (letra) { return letra.toUpperCase(); });
    }

    function kpi(t, v, s, cls) { return '<div class="card md-kpi' + (cls ? ' ' + cls : '') + '"><span class="md-label">' + esc(t) + '</span><strong>' + v + '</strong><small>' + s + '</small></div>'; }
    // a lista por etapa: a do computador e a da folha do celular
    function etapasHtml(d) {
      var h = '';
      (d.an.etapas || []).slice().reverse().forEach(function (et) {
        var key = String(et.etapa), aberto = Object.prototype.hasOwnProperty.call(etapas, key) ? etapas[key] : et.etapa === d.ult.etapa;
        h += '<div class="md-etapa">' + botao('etapa', '<span><b>' + esc(et.etapa != null ? et.etapa + 'ª etapa' : 'Etapa não informada') + '</b><small>' + esc(et.de + ' a ' + et.ate) + ' · ' + esc(nMed(et.ns.length)) + '</small></span><span>' + moeda(et.total) + (aberto ? ' ▾' : ' ▸') + '</span>', ' data-e="' + esc(key) + '" aria-expanded="' + aberto + '"', 'md-etapa-btn');
        if (aberto) h += '<div>' + d.ms.slice().reverse().filter(function (x) { return x.etapa === et.etapa && (!zeradas || valor(x.total)); }).map(function (x) {
          var rotulo = op.medTxt(d.an, x.n) + (x.retificada ? ' · retificada' : '') + ' · ' + (valor(x.total) ? dinheiro(x.total) : 'zerada');
          var comPag = pags(d).com > 0, pt = comPag ? pagTxt(d, x) : '';
          if (pt) rotulo += ' · ' + pt + (pagSit(d, x) === 'apagar' ? ', a pagar' : '');
          return botao('med', '<b>' + esc(x.n + 'ª' + (x.retificada ? '*' : '')) + '</b><span>' + esc(mesTxt(idx(x.ref))) + '</span><span class="md-bar" aria-hidden="true"><i style="width:' + largura(Math.abs(valor(x.total)) / (d.max || 1) * 100) + '%"></i></span><span class="md-med-valor' + (!valor(x.total) ? ' md-zerada' : '') + '">' + esc(valor(x.total) ? dinheiro(x.total) : 'zerada') + '</span>' + (comPag ? pagIc(d, x) : ''), ' data-n="' + esc(x.n) + '" aria-label="' + esc(rotulo) + '" title="' + esc(rotulo) + '" aria-pressed="' + (String(x.n) === String(med)) + '"', 'md-med-row' + (comPag ? ' com-pag' : ''));
        }).join('') + '</div>';
        h += '</div>';
      });
      return h;
    }
    function aberta(d) { var r = null; d.ms.forEach(function (x) { if (String(x.n) === String(med)) r = x; }); return r; }
    // a anterior e a próxima à vista ("Esconder as zeradas"); a aberta pode ser uma das escondidas
    function vizinhas(d, m) {
      var i = d.ms.indexOf(m), r = {};
      d.ms.forEach(function (x, j) { if (zeradas && !valor(x.total)) return; if (j < i) r.ant = x; else if (j > i && !r.prox) r.prox = x; });
      return r;
    }
    function medCurta(m) { return m.n + 'ª, ' + mesTxt(idx(m.ref)); }
    // celular: "‹ 41ª* · mai/26 ▾ ›"; ‹ e › somem nas pontas
    function seletorHtml(d, m) {
      var rotulo = m.n + 'ª' + (m.retificada ? '*' : '') + ' · ' + mesTxt(idx(m.ref));
      if (d.ms.length < 2) return '<div class="md-sel"><span class="md-sel-rot">' + esc(rotulo) + '</span></div>';
      var v = vizinhas(d, m);
      return '<nav class="md-sel" aria-label="Trocar de medição">' +
        (v.ant ? botao('passo', '‹', ' data-v="-1" aria-label="' + esc('Medição anterior: ' + medCurta(v.ant)) + '"', 'md-sel-ant') : '') +
        botao('folha', '<span>' + esc(rotulo) + '</span><span aria-hidden="true">▾</span>', ' aria-haspopup="dialog" aria-label="' + esc('Escolher a medição. Aberta: ' + medCurta(m) + (m.retificada ? ', retificada' : '')) + '"', 'md-sel-ir') +
        (v.prox ? botao('passo', '›', ' data-v="1" aria-label="' + esc('Próxima medição: ' + medCurta(v.prox)) + '"', 'md-sel-prox') : '') + '</nav>';
    }
    function folhaHtml(c, d) {
      return '<div class="esc md-folha"><div class="esc-f" role="dialog" aria-modal="true" aria-labelledby="mdFolhaT" tabindex="-1"><div class="esc-top"><div><h2 id="mdFolhaT">Escolher a medição</h2><p>' + esc(nome(c) + ' · ' + nMed(d.ms.length)) + '</p></div><button type="button" class="esc-x" data-md="folha-x" aria-label="Fechar">×</button></div><div class="md-etapas">' + etapasHtml(d) + '</div></div></div>';
    }
    // v433 (Neon, 3ª): a entrada de uma folha (a de escolher a medição e a do "Baixar e ver") é um passo a mais no histórico: n
    // (passos desde a base, a Visão geral quando casa) soma 1, como em toda entrada empilhada pelo app (mdAbriu, irPg, marcaEntrada).
    // Assim, se a entrada ficar para trás ou for reaproveitada (sair de Medições ou trocar de contrato com a folha aberta), o
    // history.go(-n) de "Geral" (irInicio) e de irParteGeral ainda chega à Visão geral
    // v433 (Neon, 4ª): o histórico das duas folhas (escolher a medição e "Baixar e ver") segue três regras:
    //  1. abrir empilha uma entrada { ...estado, mdFolha: 1, n + 1 };
    //  2. fechar pelo usuário (×, fundo, Esc, escolher na folha, Ver todos) ou na mesma tela sem passo novo (dados que chegam, a
    //     busca ou o Ctrl+K no mesmo contrato) tira a entrada com history.back(), e o passo é engolido (folhaPula). Ninguém mais
    //     mexe no histórico nesse instante (abrirMedicoes não toca numa entrada com mdFolha);
    //  3. saída ou troca de tela (outro contrato, "← Medições", sair de Medições, outra pessoa) fecha na hora, sem back
    //     (soltaFolhas): se a entrada é reaproveitada, perde o mdFolha e o sub; se o app empilha outra tela, ela fica para trás
    //     com o mdFolha, e o Voltar a pula (voltar(): sem folha aberta, entrada mdFolha de outra tela, volta mais um).
    // O voltar() cede a qualquer camada de cima (janela, Ctrl+K, escolha do app), e com uma delas aberta o fechamento não volta
    // o histórico (a entrada de cima é a dela). Quem sai sem empilhar nem reaproveitar pelo caminho de Medições tira a marca da
    // entrada ele mesmo: a troca de pessoa (limpar + limparDadosAparelho) e o "+ Contrato" (abrirNovoContrato)
    function soltaFolhas(reaproveita) {
      if (!folha && !bv) return;
      if (reaproveita) tiraMdFolha();
      fechaFolha(true); fechaBv(false, true);
    }
    function estadoFolha() {
      var s = Object.assign({}, history.state || {}, { mdFolha: 1 });
      if (typeof s.n === 'number') s.n++;
      return s;
    }
    function abreFolha() {
      var c = contrato(cid), d = dado(c), m = d && aberta(d);
      if (!m || folha) return;
      // só a etapa da medição aberta vem aberta
      etapas = {}; etapas[String(d.ult.etapa)] = false; etapas[String(m.etapa)] = true;
      folha = true;
      // o Voltar do Android fecha a folha (e não sai da tela)
      try { history.pushState(estadoFolha(), ''); folhaHist = true; } catch (e) { folhaHist = false; }
      host.insertAdjacentHTML('beforeend', folhaHtml(c, d));
      var f = host.querySelector('.md-folha .esc-f'), s = f.querySelector('.md-med-row[aria-pressed="true"]');
      f.focus({ preventScroll: true });
      if (s) f.scrollTop += s.getBoundingClientRect().top - f.getBoundingClientRect().top - (f.clientHeight - s.offsetHeight) / 2;
    }
    function focaSeletor() {
      var v = host.querySelector('[data-md="folha"]'), t = host.querySelector('#mdTituloMed');
      if (v && v.offsetParent) v.focus({ preventScroll: true }); else if (t) t.focus({ preventScroll: true });
    }
    // viaVoltar: o Voltar já tirou a entrada do histórico
    function fechaFolha(viaVoltar) {
      if (!folha) return;
      folha = false;
      var el = host.querySelector('.md-folha'), d = dado(contrato(cid)), l = host.querySelector('.md-lista .md-etapas');
      if (el) el.parentNode.removeChild(el);
      if (d && l) l.innerHTML = etapasHtml(d);
      if (folhaHist && !viaVoltar && history.state && history.state.mdFolha && !(op.camada && op.camada())) { folhaPula = true; try { history.back(); } catch (e) { folhaPula = false; } }
      folhaHist = false;
      focaSeletor();
    }
    // v203: a parte Contrato: valor em cascata, o que já está assinado e ainda fora do SIAC, prazos, aditivos e apostilas, garantia e processo base
    function fichaS(d) { return d.an.siac && d.an.siac.ficha || null; }
    function diaIso(s) { var x = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(s || '')); return x ? new Date(+x[1], +x[2] - 1, +x[3]) : null; }
    function hojeDia() { var h = new Date(); return new Date(h.getFullYear(), h.getMonth(), h.getDate()); }
    function dias(s) { var t = diaIso(s); return t ? Math.round((t - hojeDia()) / 86400000) : null; }
    function diasTxt(n) { return n == null ? '' : n === 0 ? 'vence hoje' : n > 0 ? 'faltam ' + n + (n === 1 ? ' dia' : ' dias') : 'venceu há ' + (-n) + (n === -1 ? ' dia' : ' dias'); }
    function tomDias(n, a, b) { return n == null ? '' : n <= a ? 'dg' : n <= b ? 'at' : 'ok'; }
    function chipTom(txt, tom, ic) { return '<span class="md-chip-ct ' + (tom || 'n') + '">' + (ic || '') + esc(txt) + '</span>'; }
    function aditivos(d) { var a = d.an.siac && d.an.siac.aditivos; return Array.isArray(a) ? a.filter(function (x) { return x && x.num; }) : []; }
    function ehTA(x) { return x.tipo ? x.tipo === 'ta' : /^ta/i.test(x.num); }
    function foraSiac(c) {
      return (c.valores || []).filter(function (v) { return v && v.sit === 'prev'; }).map(function (v) { return { t: v.rotulo, v: numero(v.valor) != null ? dinheiro(v.valor) : '', nota: v.nota, fonte: v.fonte, data: v.data }; })
        .concat((c.prazos || []).filter(function (p) { return p && p.sit === 'prev'; }).map(function (p) { return { t: p.rotulo, v: p.data ? dataTxt(p.data) : '', nota: p.nota, fonte: p.fonte, data: null }; }));
    }
    function temContrato(c, d) { return !!(fichaS(d) || (c.valores || []).length || (c.prazos || []).length); }
    function prazosCt(c, d) {
      var f = fichaS(d) || {}, conf = (c.prazos || []).filter(function (p) { return p && p.sit !== 'prev' && diaIso(p.data); }), ini = null;
      conf.forEach(function (p) { if (!p.fim && /in[ií]cio/i.test(p.rotulo || '') && !ini) ini = p.data; });
      var ult = function (tipos, base) { var r = diaIso(base) ? base : null; conf.forEach(function (p) { if (tipos.indexOf(p.fim) >= 0 && (!r || p.data > r)) r = p.data; }); return r; };
      return { ini: ini || (diaIso(f.inicio_servicos) ? f.inicio_servicos : null), exe: ult(['exec', 'ambos'], f.termino_execucao), vig: ult(['vig', 'ambos'], f.termino_vigencia) };
    }
    function cascataHtml(c, d) {
      var f = fichaS(d), ads = aditivos(d), lin = function (r, v, tipo, sub) {
        return '<div class="md-cas-l ' + tipo + '"><span><span class="md-cas-r">' + esc(r) + '</span>' + (sub ? '<small>' + esc(sub) + '</small>' : '') + '</span><span class="md-cas-v">' + (tipo === 'ad' && v >= 0 ? '+ ' : '') + esc(dinheiro(v)) + '</span></div>';
      };
      if (!f) {
        var vs = (c.valores || []).filter(function (v) { return v && v.sit !== 'prev' && numero(v.valor) != null; });
        if (!vs.length) return '';
        return '<div class="md-cas">' + vs.map(function (v) { return lin(v.rotulo || 'Valor', numero(v.valor), 'tot', v.fonte || ''); }).join('') + '</div>';
      }
      var pii = numero(f.pi_inicial), piv = numero(f.pi_vigente), rj = numero(f.total_reajuste) || 0, pir = numero(f.total_pi_r), tad = numero(f.total_aditivos);
      if (pir == null && piv != null) pir = piv + rj;
      if (tad == null && piv != null && pii != null) tad = piv - pii;
      var tas = ads.filter(function (x) { return ehTA(x) && numero(x.valor); }), aps = ads.filter(function (x) { return !ehTA(x); });
      var somaTas = tas.reduce(function (s2, x) { return s2 + numero(x.valor); }, 0), partes = [];
      if (pii != null) partes.push([pii, 'md-cs-ini', 'PI inicial']);
      if (tas.length && tad != null && Math.abs(somaTas - tad) < 1) tas.forEach(function (x, i) { partes.push([numero(x.valor), 'md-cs-ta' + (i % 2), x.num]); });
      else if (tad) partes.push([tad, 'md-cs-ta0', 'aditivos']);
      if (rj) partes.push([rj, 'md-cs-rj', 'reajuste']);
      var h = '';
      if (pir > 0) {
        var med = d.total, mp = Math.max(0, Math.min(100, med / pir * 100));
        h += '<div class="md-cas-barra"><div class="md-cas-seg" role="img" aria-label="' + esc(partes.map(function (p) { return p[2] + ' ' + dinheiro(p[0]); }).join(', ') + '; medido até aqui ' + dinheiro(med)) + '">' +
          partes.filter(function (p) { return p[0] > 0; }).map(function (p) { return '<i class="' + p[1] + '" style="width:' + (p[0] / pir * 100).toFixed(2) + '%"></i>'; }).join('') + '</div>' +
          '<span class="md-cas-med" style="left:' + mp.toFixed(2) + '%" aria-hidden="true"></span>' +
          '<div class="md-cas-leg"><span><b>Medido até aqui: ' + esc(dinheiro(med)) + '</b>' + (piv > 0 ? ' (' + esc(pct(med / piv * 100)) + ' do PI vigente)' : '') + '</span><span class="md-cas-cores">' +
          partes.filter(function (p) { return p[0] > 0; }).map(function (p) { return '<span><i class="' + p[1] + '"></i>' + esc(p[2]) + '</span>'; }).join('') + '</span></div></div>';
      }
      h += '<div class="md-cas">';
      if (pii != null) h += lin('PI inicial', pii, 'ini', '');
      if (tas.length && Math.abs(somaTas - (tad || 0)) < 1) tas.forEach(function (x) { h += lin(x.num + (x.objeto ? ' · ' + objCurto(x) : ''), numero(x.valor), 'ad', x.assinatura ? 'assinado em ' + dataTxt(x.assinatura) : ''); });
      else if (tad) h += lin('Termos aditivos', tad, 'ad', tas.length ? tas.map(function (x) { return x.num; }).join(', ') : '');
      if (piv != null) h += lin('PI vigente', piv, 'tot', '');
      if (rj || aps.length) h += lin('Reajuste' + (aps.length ? ' · ' + aps.length + (aps.length === 1 ? ' apostila' : ' apostilas') : ''), rj, 'ad', aps.length ? aps[0].num + (aps.length > 1 ? ' a ' + aps[aps.length - 1].num : '') : '');
      if (pir != null) h += lin('PI + reajuste', pir, 'tot', '');
      return h + '</div>';
    }
    function objCurto(x) {
      var o = String(x.objeto || '').toLowerCase();
      if (/renova/.test(o)) return 'renovação';
      if (/prorroga/.test(o)) return 'prorrogação';
      if (/reajust/.test(o)) return 'reajustamento';
      return o.length > 40 ? o.slice(0, 38) + '…' : o;
    }
    function foraHtml(c) {
      var fs = foraSiac(c);
      if (!fs.length) return '';
      return '<div class="md-fora" aria-label="Ainda fora do SIAC"><span class="md-chip-ct az">Ainda fora do SIAC</span>' + fs.map(function (x) {
        return '<p><b>' + esc(x.t || '') + (x.v ? ': ' + x.v : '') + '</b>' + (x.nota ? '<span>' + esc(x.nota) + '</span>' : '') + (x.fonte ? '<small>' + esc(x.fonte) + '</small>' : '') + '</p>';
      }).join('') + '</div>';
    }
    function prazosHtml(c, d) {
      var p = prazosCt(c, d), ne = dias(p.exe), nv = dias(p.vig), cel = celular();
      if (!p.exe && !p.vig) return '';
      var tom = tomDias(ne, 45, 120), chip = ne == null ? '' : ne < 0 ? chipTom('execução vencida', 'dg') : tom === 'ok' ? chipTom('em dia', 'ok', IC_OK) : chipTom('execução ' + diasTxt(ne).replace(/^faltam/, 'em'), tom, IC_REL);
      var h = '<section class="card md-ct-card" aria-label="Prazos"><div class="md-pg-tit"><h3>Prazos</h3>' + chip + '</div>';
      var a = diaIso(p.ini), z = diaIso(p.vig || p.exe), hj = hojeDia();
      if (a && z && z > a) {
        var fimB = Math.max(z, hj), tot = fimB - a, ph = Math.max(0, Math.min(100, (hj - a) / tot * 100)), pe = diaIso(p.exe) ? (diaIso(p.exe) - a) / tot * 100 : null;
        h += '<div class="md-tl" aria-hidden="true"><div class="md-tl-trilho"></div><div class="md-tl-feito" style="width:' + ph.toFixed(1) + '%"></div>' + (pe != null ? '<i class="md-tl-exe" style="left:' + pe.toFixed(1) + '%"></i>' : '') +
          '<i class="md-tl-hoje" style="left:' + ph.toFixed(1) + '%"></i><span class="md-tl-rot" style="left:' + Math.max(8, Math.min(92, ph)).toFixed(1) + '%">hoje · ' + esc(dataTxt(isoDe(hj))) + '</span></div>';
      }
      var marco = function (r, v, sub, t) { return v ? '<div class="md-marco' + (t && t !== 'ok' ? ' ' + t : '') + '"><span class="md-label">' + esc(r) + '</span><strong>' + esc(dataTxt(v)) + '</strong><small>' + esc(sub) + '</small></div>' : ''; };
      var ni = dias(p.ini);
      h += '<div class="md-marcos' + (cel ? ' cel' : '') + '">' + marco('Início dos serviços', p.ini, ni == null ? '' : ni <= 0 ? 'há ' + (-ni) + (ni === -1 ? ' dia' : ' dias') : 'começa em ' + ni + ' dias') +
        marco('Fim da execução', p.exe, diasTxt(ne), tom) + marco('Fim da vigência', p.vig, diasTxt(nv), tomDias(nv, 45, 120)) + '</div>';
      if (a && diaIso(p.exe) && diaIso(p.exe) > a) {
        var dec = Math.max(0, (hj - a) / (diaIso(p.exe) - a) * 100);
        h += '<p class="md-ct-nota"><b>' + esc(pct(Math.min(dec, 999))) + ' do prazo de execução decorrido</b>' + (d.pi > 0 ? ' e <b>' + esc(pct(d.total / d.pi * 100)) + ' do PI medido</b>' : '') + '. ' + esc(projTxt(d)) + '.</p>';
      } else h += '<p class="md-ct-nota">' + esc(projTxt(d)) + '.</p>';
      return h + '</section>';
    }
    function isoDe(t) { return t.getFullYear() + '-' + ('0' + (t.getMonth() + 1)).slice(-2) + '-' + ('0' + t.getDate()).slice(-2); }
    function aditivosHtml(d) {
      var ads = aditivos(d), cel = celular();
      if (!ads.length) return '';
      var nT = ads.filter(ehTA).length, nA = ads.length - nT, cont = [nT ? nT + (nT === 1 ? ' aditivo' : ' aditivos') : '', nA ? nA + (nA === 1 ? ' apostila' : ' apostilas') : ''].filter(Boolean).join(' · ');
      var h = '<section class="card md-ct-card md-ct-ad" aria-label="Termos aditivos e apostilas"><div class="md-pg-tit"><h3>Termos aditivos e apostilas</h3><small>' + esc(cont) + '</small></div>';
      var sub = function (x) { return [x.objeto ? x.objeto.charAt(0) + x.objeto.slice(1).toLowerCase() : '', numero(x.dias) ? x.dias + ' dias' : ''].filter(Boolean).join(' · '); };
      if (cel) return h + '<ul class="md-ad-lista">' + ads.map(function (x) {
        return '<li><span><b>' + esc(x.num) + '</b>' + (x.assinatura ? ' · ' + esc(dataTxt(x.assinatura)) : '') + '<small>' + esc([sub(x), x.sei ? 'SEI ' + x.sei : ''].filter(Boolean).join(' · ')) + '</small></span><span class="md-cas-v">' + (numero(x.valor) ? esc((numero(x.valor) > 0 ? '+ ' : '') + n2(x.valor)) : '—') + '</span></li>';
      }).join('') + '</ul></section>';
      return h + '<div class="md-scroll" tabindex="0" role="region" aria-label="Termos aditivos e apostilas, tabela com rolagem"><table class="md-tabela md-ad-tabela"><thead><tr><th scope="col">Nº</th><th scope="col">Assinatura</th><th scope="col">Objeto</th><th scope="col" class="md-num">Valor (R$)</th><th scope="col">Documento</th></tr></thead><tbody>' + ads.map(function (x) {
        return '<tr><td><b>' + esc(x.num) + '</b></td><td>' + esc(x.assinatura ? dataTxt(x.assinatura) : '—') + (x.publicacao ? '<small>publicado em ' + esc(dataTxt(x.publicacao)) + '</small>' : '') + '</td><td class="md-ad-obj">' + esc(sub(x) || '—') + '</td><td class="md-num">' + (numero(x.valor) ? esc((numero(x.valor) > 0 ? '+ ' : '') + n2(x.valor)) : '—') + '</td><td>' + esc(x.sei ? 'SEI ' + x.sei : '—') + '</td></tr>';
      }).join('') + '</tbody></table></div></section>';
    }
    function garantiaHtml(d) {
      var g = d.an.siac && d.an.siac.garantia;
      if (!g || (!g.vencimento && !g.situacao)) return '';
      var n = dias(g.vencimento), tom = tomDias(n, 30, 90), sit = g.situacao || '';
      var chip = n != null && n < 0 ? chipTom('vencida', 'dg') : tom && tom !== 'ok' ? chipTom(diasTxt(n).replace(/^faltam/, 'vence em'), tom, IC_REL) : sit ? chipTom(sit, /liberad|vigente|ativ/i.test(sit) ? 'ok' : 'n', /liberad|vigente|ativ/i.test(sit) ? IC_OK : '') : '';
      return '<section class="card md-ct-card" aria-label="Garantia"><div class="md-pg-tit"><h3>Garantia</h3>' + chip + '</div>' +
        (g.vencimento ? '<div class="md-emp-l"><span>Vence em</span><span><b>' + esc(dataTxt(g.vencimento)) + '</b>' + (n != null ? ' · ' + esc(diasTxt(n)) : '') + '</span></div>' : '') +
        (numero(g.valor) ? '<div class="md-emp-l"><span>Valor</span><span>' + esc(dinheiro(g.valor)) + '</span></div>' : '') +
        (g.modalidade ? '<div class="md-emp-l"><span>Modalidade</span><span>' + esc(g.modalidade) + '</span></div>' : '') +
        (sit && tom && tom !== 'ok' ? '<div class="md-emp-l"><span>Situação no SIAC</span><span>' + esc(sit) + '</span></div>' : '') +
        (g.nota ? '<small class="md-emp-notas">' + esc(g.nota) + '</small>' : '') + '</section>';
    }
    function fonteCtHtml(d) {
      var s = d.an.siac || {}, pb = s.processo_base, q = consultaSiac(d);
      if (!pb && !q) return '';
      return '<section class="card md-ct-card md-ct-fonte" aria-label="Processo base e fonte">' + (pb ? '<div class="md-proc"><span>Processo base (SEI)</span><b>' + esc(pb) + '</b>' + copiarBtn(pb, 'Copiar o processo base', celular()) + '</div>' : '') +
        (q ? '<small>' + esc(lista(['ficha'].concat(aditivos(d).length ? ['aditivos e apostilas'] : [], s.empenho ? ['empenho'] : [], s.garantia ? ['garantia'] : [])).replace(/^f/, 'F') + ' verificados no SIAC em ' + q + '.') + '</small>' : '') + '</section>';
    }
    function lista(xs) { return xs.length < 2 ? xs.join('') : xs.slice(0, -1).join(', ') + ' e ' + xs[xs.length - 1]; }
    function contratoAbaHtml(c, d) {
      var f = fichaS(d), q = consultaSiac(d), emp = d.an.siac && d.an.siac.empenho;
      var vc = '<section class="card md-ct-card" aria-label="Valor do contrato"><div class="md-pg-tit"><h3>Valor do contrato</h3><small>' + esc(f ? 'Ficha do SIAC' + (q ? ' · ' + q : '') : 'Cadastro') + '</small></div>' + cascataHtml(c, d) + foraHtml(c) + '</section>';
      if (celular()) return '<div class="md-ct-grid"><div class="md-ct-col">' + vc + prazosHtml(c, d) + aditivosHtml(d) + (emp ? empenhoHtml(d, emp) : '') + garantiaHtml(d) + fonteCtHtml(d) + '</div></div>';
      var esq = vc + aditivosHtml(d), dir = prazosHtml(c, d) + (emp ? empenhoHtml(d, emp) : '') + garantiaHtml(d) + fonteCtHtml(d);
      return '<div class="md-ct-grid"><div class="md-ct-col">' + esq + '</div><div class="md-ct-col">' + dir + '</div></div>';
    }
    // v205: Situação (3ª organização), cartões com o SIAC e marca de a pagar em Por mês; o "Para conferir" saiu na v218
    function empMed(d) {
      var e = d.an.siac && d.an.siac.empenho, sd = e ? numero(e.saldo) : null;
      if (sd == null) return null;
      var p = pags(d), md = media6(d);
      return { saldo: sd, sobra: sd - p.aPagar, media: md, cobre: md == null ? null : sd - p.aPagar >= md };
    }
    function mesesSem(d) { return d.ultima == null ? null : Math.max(0, hoje() - 1 - d.ultima); }
    // v209: o que o painel do contrato (app.js) mostra; as mesmas contas da Situação
    function resumoCt(c) {
      var d = dado(c);
      if (!d || !d.ms.length) return null;
      var p = prazosCt(c, d), ne = dias(p.exe), e = empMed(d), f = fichaS(d) || {}, g = d.an.siac && d.an.siac.garantia, s = d.an.siac;
      return {
        pct: d.pi > 0 ? pctCurto(d.total / d.pi * 100) : '', medido: compacto(d.total), pi: d.pi > 0 ? compacto(d.pi) : '', n: d.ms.length,
        ult: d.ult.n + 'ª · ' + mesTxt(d.ultima), ultValor: dinheiro(totalMed(d, d.ult)), ultPag: pagTxt(d, d.ult) || '', semMeses: mesesSem(d),
        exe: p.exe ? dataTxt(p.exe) : '', vig: p.vig ? dataTxt(p.vig) : '', dias: ne, tomPrazo: tomDias(ne, 45, 120),
        emp: e ? compacto(e.saldo) : '', cobre: e ? e.cobre : null, empEm: e && s.empenho.consulta ? dataTxt(String(s.empenho.consulta).slice(0, 10)) : '',
        conferir: (function () {
          var ch = [], ng = g ? dias(g.vencimento) : null, ms = mesesSem(d);
          // v273 (D4): x é a frase que explica a etiqueta (o "?" do celular; no computador, ao parar o mouse)
          if (ne != null && ne < 0) ch.push({ t: 'execução vencida', tom: 'dg', x: 'O prazo de execução do contrato terminou em ' + dataTxt(p.exe) + ' (data do SIAC).' });
          else if (ne != null && ne <= 120) ch.push({ t: 'execução em ' + ne + (ne === 1 ? ' dia' : ' dias'), tom: ne <= 45 ? 'dg' : 'at', x: 'O prazo de execução do contrato termina em ' + dataTxt(p.exe) + ' (data do SIAC). O aviso aparece quando faltam 120 dias ou menos.' });
          if (ng != null && ng <= 90) ch.push({ t: ng < 0 ? 'garantia vencida' : 'garantia em ' + ng + (ng === 1 ? ' dia' : ' dias'), tom: ng <= 30 ? 'dg' : 'at', x: (ng < 0 ? 'A garantia do contrato venceu em ' : 'A garantia do contrato vence em ') + dataTxt(g.vencimento) + ' (SIAC). O aviso aparece quando faltam 90 dias ou menos.' });
          pags(d).abertas.forEach(function (x) { ch.push({ t: x.n + 'ª a pagar', tom: 'at', x: 'A ' + x.n + 'ª medição já tem a autorização de pagamento (AES) emitida no SIAC e ainda espera o pagamento.' }); });
          if (ms >= 4) ch.push({ t: ms + ' meses sem medição', tom: 'at', x: 'A última medição que saiu no SIAC é de ' + mesTxt(d.ultima) + ': são ' + ms + ' meses sem medição nova.' });
          var fs = foraSiac(c);
          if (fs.length) ch.push({ t: 'fora do SIAC', tom: 'az', x: 'Previsto e ainda não lançado no SIAC: ' + fs.map(function (y) { return y.t; }).filter(Boolean).join(', ') + '. Os detalhes estão em Medições, no contrato.' });
          return ch;
        })(),
        siac: s ? { consulta: s.consulta ? dataTxt(s.consulta) : '', pi: numero(f.pi_vigente) != null ? dinheiro(numero(f.pi_vigente)) : '', exe: diaIso(f.termino_execucao) ? dataTxt(f.termino_execucao) : '',
          vig: diaIso(f.termino_vigencia) ? dataTxt(f.termino_vigencia) : '', garantia: g ? [g.situacao, g.vencimento ? 'vence em ' + dataTxt(g.vencimento) : ''].filter(Boolean).join(' · ') : '' } : null
      };
    }
    function sitTd(v, sub, tom) { return '<td><div class="md-sit-c"><span>' + v + '</span>' + (sub ? '<small class="' + (tom && tom !== 'ok' ? tom : '') + '">' + esc(sub) + '</small>' : '') + '</div></td>'; }
    function pagUlt(d) {
      var st = pagSit(d, d.ult), t = pagTxt(d, d.ult);
      return st === 'apagar' ? '<span class="md-chip-pg apagar">' + IC_REL + esc(t) + '</span>' : st === 'paga' ? '<span class="md-pg-ok">' + IC_OK + esc(t) + '</span>' : esc(t || '—');
    }
    function sitOrd(cs) {
      var k = function (c) { var d = dado(c), v = d ? dias(prazosCt(c, d).exe) : null; return v == null ? 1e9 : v; };
      return cs.slice().sort(function (a, b) { return ordSit === 'prazo' ? k(a) - k(b) || nome(a).localeCompare(nome(b)) : nome(a).localeCompare(nome(b)); });
    }
    function sitLinhaHtml(c) {
      var d = dado(c), p = prazosCt(c, d), ne = dias(p.exe), nv = dias(p.vig), g = d.an.siac && d.an.siac.garantia, ng = g ? dias(g.vencimento) : null, e = empMed(d), ms = mesesSem(d);
      return '<tr>' + '<th scope="row">' + botao('abrir-ab', '<b>' + esc(nome(c)) + '</b><small>' + esc(tipoNome(c, 1) + (c.executora ? ' · ' + String(c.executora).split(/\s+/)[0] : '')) + '</small>', ' data-cid="' + esc(c.id) + '" data-ab="ct" aria-label="' + esc('Abrir ' + nome(c) + ' em Contrato') + '"', 'ghost md-sit-ct') + '</th>' +
        sitTd(d.pi > 0 ? esc(pctCurto(d.total / d.pi * 100)) : '—', d.pi > 0 ? 'de ' + compacto(d.pi) : 'falta o PI') +
        sitTd(esc(d.ult.n + 'ª · ' + mesTxt(d.ultima)), ms ? 'há ' + ms + (ms === 1 ? ' mês' : ' meses') : 'em dia', ms >= 4 ? 'at' : '') +
        '<td>' + pagUlt(d) + '</td>' +
        sitTd(e ? esc(dinheiro(e.saldo)) : '—', '', '') +
        sitTd(p.exe ? esc(dataTxt(p.exe)) : '—', diasTxt(ne), tomDias(ne, 45, 120)) +
        sitTd(p.vig ? esc(dataTxt(p.vig)) : '—', diasTxt(nv), tomDias(nv, 45, 120)) +
        sitTd(g && g.vencimento ? esc(dataTxt(g.vencimento)) : '—', diasTxt(ng), tomDias(ng, 30, 90)) + '</tr>';
    }
    function sitCartaoHtml(c) {
      var d = dado(c), p = prazosCt(c, d), ne = dias(p.exe), g = d.an.siac && d.an.siac.garantia, ng = g ? dias(g.vencimento) : null, e = empMed(d), ms = mesesSem(d), ch = '';
      if (ne != null && ne < 0) ch += chipTom('execução vencida', 'dg');
      else if (ne != null && ne <= 120) ch += chipTom('execução em ' + ne + ' dias', ne <= 45 ? 'dg' : 'at');
      if (ng != null && ng <= 90) ch += chipTom(ng < 0 ? 'garantia vencida' : 'garantia em ' + ng + ' dias', ng <= 30 ? 'dg' : 'at');
      pags(d).abertas.forEach(function (m) { ch += chipTom(m.n + 'ª a pagar', 'at', IC_REL); });
      if (ms >= 4) ch += chipTom(ms + ' meses sem medição', 'at');
      if (foraSiac(c).length) ch += chipTom('fora do SIAC', 'az');
      if (!ch) ch = chipTom('em dia', 'ok', IC_OK);
      return '<li>' + botao('abrir-ab', '<span class="md-sit-top"><span><b>' + esc(nome(c)) + '</b><small>' + esc(tipoNome(c, 1) + (c.executora ? ' · ' + String(c.executora).split(/\s+/)[0] : '')) + '</small></span><span class="md-sit-dir"><b>' + esc(d.pi > 0 ? pctCurto(d.total / d.pi * 100) : '—') + '</b> medido<small>' + esc(d.ult.n + 'ª · ' + mesTxt(d.ultima)) + '</small></span></span>' +
        '<span class="md-sit-chips">' + ch + '</span><span class="md-sit-pe"><span>Empenho <b>' + esc(e ? compacto(e.saldo) : '—') + '</b></span><span>Execução até <b>' + esc(p.exe ? dataTxt(p.exe) : '—') + '</b></span></span>',
        ' data-cid="' + esc(c.id) + '" data-ab="ct" aria-label="' + esc('Abrir ' + nome(c) + ' em Contrato') + '"', 'md-sit-card') + '</li>';
    }
    function situacaoHtml(cs) {
      var com = cs.filter(function (c) { var d = dado(c); return d && d.ms.length; }), obras = sitOrd(com.filter(function (c) { return !ehSup(c); })), sups = sitOrd(com.filter(ehSup)), cel = celular();
      var qs = [];
      com.forEach(function (c) { var q = dado(c).an.siac && dado(c).an.siac.consulta; if (q && qs.indexOf(q) < 0) qs.push(q); });
      var h = cabecalho(cs);
      h += '<div class="md-sit-ctl"><h2>Contratos</h2><small>' + esc(com.length + ' contratos' + (qs.length ? ' · consulta ao SIAC de ' + qs.sort().map(dataTxt).join(', ') : '')) + '</small><div class="bf md-ordenar"><div class="bf-p fl"><div class="bf-t"><span class="bf-r">Ordem</span><span class="bf-v" aria-hidden="true">' + (ordSit === 'nome' ? 'número do contrato' : 'fim da execução mais perto') + '</span></div><i class="bf-s"></i>' +
        '<select id="mdOrdSit" class="bf-sel" aria-label="Ordem dos contratos"><option value="prazo"' + (ordSit === 'prazo' ? ' selected' : '') + '>fim da execução mais perto</option><option value="nome"' + (ordSit === 'nome' ? ' selected' : '') + '>número do contrato</option></select></div></div></div>';   // v284
      if (cel) {
        h += '<ul class="md-sit-lista">' + obras.map(sitCartaoHtml).join('') + '</ul>';
        if (sups.length) h += '<h2 class="md-sec">Supervisão</h2><ul class="md-sit-lista">' + sups.map(sitCartaoHtml).join('') + '</ul>';
      } else {
        h += '<div class="card md-scroll md-sit-tab" tabindex="0" role="region" aria-label="Situação dos contratos, tabela com rolagem"><table class="md-tabela md-sit-tabela"><thead><tr><th scope="col">Contrato</th><th scope="col">Medido ÷ PI vigente</th><th scope="col">Última medição</th><th scope="col">Pagamento da última</th><th scope="col">Saldo de empenho</th><th scope="col">Fim da execução</th><th scope="col">Fim da vigência</th><th scope="col">Garantia até</th></tr></thead><tbody>' +
          obras.map(sitLinhaHtml).join('') + (sups.length ? '<tr class="md-sit-sep"><th scope="rowgroup" colspan="8">Supervisão</th></tr>' + sups.map(sitLinhaHtml).join('') : '') + '</tbody></table></div>';
      }
      h += semMedicoesHtml(cs, true);
      return h + '<p class="md-legenda">Saldo de empenho comparado com a média das 6 últimas medições (PI + reajuste), depois do que está a pagar. Prazos: vermelho até 45 dias ou vencido, amarelo até 120 (garantia: 30 e 90). Os prazos são os do cadastro conferido; quando o SIAC ainda não tem o termo, o item aparece em "Fora do SIAC". Tocar no contrato abre a aba Contrato.</p>';
    }
    // v331: Andamento por serviço. Relatórios A (Resumo da Medição) e C (Controle Físico) do SIAC de todas as medições, em
    // med_base.dados.siac.servicos: grupos; itens [código, grupo, descrição, unidade, qtd contratada, valor contratado, preço PI];
    // med[n] = { l: [[item, qtd na medição, valor PI, reajuste, ajuste contratual, acumulado como o SIAC mostra]], ini, fim, tipo,
    // eng (quem atestou), idx (índices de reajuste: I0, I1, K), qc (quantidade contratada daquela medição, quando era outra) }
    function servDe(d) { var s = d && d.an && d.an.siac && d.an.siac.servicos; return s && s.itens && s.med ? s : null; }
    function servNs(sv) { return Object.keys(sv.med).map(Number).sort(function (a, b) { return a - b; }); }
    function qtdTxt(v) { return v == null || !isFinite(v) ? '' : Number(v).toLocaleString('pt-BR', { maximumFractionDigits: 3 }); }
    // escala do preço: nos itens em %, o preço é o de 100% (valor = qtd × preço ÷ 100)
    function servEsc(it) { var q = it[4], pu = it[6], v = it[5]; return pu && q && Math.abs(q * pu / 100 - v) < Math.abs(q * pu - v) ? 0.01 : 1; }
    // a situação de cada serviço até a medição n: contratado, na medição, acumulado (quantidade e valor PI), reajuste acumulado
    function servAteN(sv, n) {
      var r = sv.itens.map(function (it, i) { return { i: i, it: it, qc: it[4], ql: 0, qa: 0, vl: 0, va: 0, rj: 0, aj: 0 }; });
      servNs(sv).forEach(function (k) {
        if (k > n) return;
        var m = sv.med[k];
        (m.l || []).forEach(function (x) {
          var o = r[x[0]]; if (!o) return;
          o.va += x[2] || 0; o.rj += x[3] || 0; o.aj += x[4] || 0; o.qa = x[5] != null ? x[5] : o.qa + (x[1] || 0);
          if (k === n) { o.ql = x[1] || 0; o.vl = x[2] || 0; }
        });
      });
      var mq = sv.med[n] && sv.med[n].qc;
      (mq || []).forEach(function (x) { if (r[x[0]]) r[x[0]].qc = x[1]; });
      r.forEach(function (o) { var e = servEsc(o.it), pu = o.it[6] || 0; o.vc = mq && o.qc !== o.it[4] ? o.qc * pu * e : o.it[5]; o.pct = o.qc ? o.qa / o.qc : null; o.saldo = o.vc - o.va; });
      return r;
    }
    function servicosHtml(c, d, sv) {
      var ns = servNs(sv), n = servAte != null && sv.med[servAte] ? Number(servAte) : ns[ns.length - 1], m = sv.med[n] || {};
      var r = servAteN(sv, n), vc = 0, va = 0, vl = 0, rj = 0, aj = 0;
      r.forEach(function (o) { vc += o.vc; va += o.va; vl += o.vl; rj += o.rj; aj += o.aj; });
      var mostra = r.filter(function (o) { return servTodos || o.qa || o.ql || o.va; });
      var h = '<section class="md-kpis" aria-label="Resumo por serviço">' +
        kpi('Contratado (PI)', dinheiro(vc), esc(sv.itens.length + ' serviços na planilha')) +
        kpi('Medido até a ' + n + 'ª (PI)', dinheiro(va), esc(vc ? pctCurto(va / vc * 100) + ' do contratado' : '')) +
        kpi('Saldo (PI)', dinheiro(vc - va), esc('reajuste até a ' + n + 'ª: ' + dinheiro(rj) + (Math.abs(aj) >= 0.01 ? ' · ajuste contratual: ' + dinheiro(aj) : ''))) +
        kpi('Na ' + n + 'ª medição (PI)', dinheiro(vl), esc([m.ini && m.fim ? 'período ' + periodoTxt(m.ini, m.fim) : '', m.tipo || ''].filter(Boolean).join(' · '))) + '</section>';
      h += '<section class="card md-serv"><div class="md-pg-tit"><h3>Andamento por serviço</h3><small>' + esc('SIAC, relatórios A e C de cada medição' + (sv.lido ? ' · lidos em ' + dataTxt(sv.lido) : '')) + '</small></div>';
      h += '<div class="md-serv-ctl"><label class="md-serv-ate">Até a medição <select id="mdServAte">' + ns.slice().reverse().map(function (k) {
        var ms = d.ms.filter(function (y) { return Number(y.n) === k; })[0];   // a competência do site; sem ela, o mês do período do SIAC
        var x = sv.med[k], mi = ms && idx(ms.ref) != null ? idx(ms.ref) : x && x.ini ? idx(x.ini) : null;
        return '<option value="' + k + '"' + (k === n ? ' selected' : '') + '>' + k + 'ª' + (mi != null ? ' · ' + esc(mesTxt(mi)) : '') + '</option>';
      }).join('') + '</select></label>' + botao('serv-todos', servTodos ? 'Só os medidos' : 'Mostrar todos (' + sv.itens.length + ')', ' aria-pressed="' + servTodos + '"', 'small') +
        (op.salvar ? botao('serv-xls', IC_BAIXA + '<span>Baixar Excel</span>', ' title="Andamento até a medição escolhida, quantidade, valor e reajuste de cada medição e os índices"', 'small md-aba-arq') : '') + '</div>';
      if (m.eng) h += '<p class="md-serv-eng">' + esc('Na ' + n + 'ª, serviços atestados pelo engenheiro ' + m.eng + ' (relatório A do SIAC).') + '</p>';
      h += '<div class="md-scroll" tabindex="0" role="region" aria-label="Serviços, tabela com rolagem"><table class="md-tabela md-serv-tab"><thead><tr><th scope="col">Serviço</th><th scope="col">Un.</th><th scope="col">Contratado</th><th scope="col">Na ' + n + 'ª</th><th scope="col">Acumulado</th><th scope="col">Executado</th><th scope="col">Saldo (PI)</th></tr></thead><tbody>';
      var g = -1;
      mostra.forEach(function (o) {
        if (o.it[1] !== g) { g = o.it[1]; h += '<tr class="md-serv-g"><th colspan="7" scope="rowgroup">' + esc(sv.grupos[g] || '') + '</th></tr>'; }
        var p = o.pct == null ? null : Math.max(0, Math.min(1.2, o.pct));
        h += '<tr><td><span class="md-serv-cod">' + esc(o.it[0]) + '</span> ' + esc(o.it[2] || '') + '</td><td>' + esc(o.it[3] || '') + '</td>' +
          '<td class="n">' + esc(qtdTxt(o.qc)) + '<small>' + esc(dinheiro(o.vc)) + '</small></td>' +
          '<td class="n">' + (o.ql ? esc(qtdTxt(o.ql)) + '<small>' + esc(dinheiro(o.vl)) + '</small>' : '–') + '</td>' +
          '<td class="n">' + esc(qtdTxt(o.qa)) + '<small>' + esc(dinheiro(o.va)) + '</small></td>' +
          '<td class="md-serv-pct">' + (p == null ? '' : '<span class="md-serv-barra' + (o.pct > 1.0001 ? ' acima' : '') + '"><i style="width:' + Math.round(Math.min(1, p) * 100) + '%"></i></span><b>' + esc(pctCurto(o.pct * 100)) + '</b>') + '</td>' +
          '<td class="n">' + (Math.abs(o.saldo) < 0.5 ? '–' : esc(dinheiro(o.saldo))) + '</td></tr>';
      });
      if (!mostra.length) h += '<tr><td colspan="7">' + vazio('Nenhum serviço medido até esta medição.') + '</td></tr>';
      h += '</tbody></table></div><p class="md-legenda">Quantidades e valores a preços iniciais (PI), como nos relatórios do SIAC. Acumulado e contratado da medição escolhida; acima de 100% fica em âmbar.</p></section>';
      return h;
    }
    function baixarServ(c, d) {
      var sv = servDe(d); if (!sv) return;
      comPlanilha().then(function (P) {
        var E = P.E, ns = servNs(sv), n = servAte != null && sv.med[servAte] ? Number(servAte) : ns[ns.length - 1], r = servAteN(sv, n), num = /0*(\d+)\//.exec(String(c.numero || ''));
        var cab = function (l) { return l.map(function (t) { return { v: t, e: E.cab }; }); };
        var a1 = [[{ v: nome(c) + ' · andamento por serviço até a ' + n + 'ª medição', e: E.titulo }], [{ v: 'SIAC: relatórios A (Resumo da Medição) e C (Controle Físico), valores a preços iniciais (PI)' + (sv.lido ? '; lidos em ' + dataTxt(sv.lido) : ''), e: E.sub }], [],
          cab(['Grupo', 'Código', 'Serviço', 'Un.', 'Preço unitário (PI)', 'Qtd contratada', 'Valor contratado', 'Qtd na ' + n + 'ª', 'Valor na ' + n + 'ª', 'Qtd acumulada', 'Executado', 'Valor acumulado', 'Reajuste acumulado', 'Ajuste contratual acumulado', 'Saldo (qtd)', 'Saldo (PI)'])];
        r.forEach(function (o) {
          a1.push([{ v: sv.grupos[o.it[1]] || '', e: E.txt }, { v: o.it[0], e: E.centro }, { v: o.it[2] || '', e: E.txt }, { v: o.it[3] || '', e: E.centro }, { v: o.it[6] || 0, e: E.qtd },
            { v: o.qc, e: E.qtd }, { v: o.vc, e: E.rs }, { v: o.ql, e: E.qtd }, { v: o.vl, e: E.rs }, { v: o.qa, e: E.qtd }, { v: o.pct == null ? '' : o.pct, e: E.pct }, { v: o.va, e: E.rs }, { v: o.rj, e: E.rs }, { v: o.aj, e: E.rs }, { v: o.qc - o.qa, e: E.qtd }, { v: o.saldo, e: E.rs }]);
        });
        var tt = function (k) { return r.reduce(function (s, o) { return s + (o[k] || 0); }, 0); };
        a1.push([{ v: 'Total', e: E.totTxt }, '', '', '', '', '', { v: tt('vc'), e: E.totRs }, '', { v: tt('vl'), e: E.totRs }, '', '', { v: tt('va'), e: E.totRs }, { v: tt('rj'), e: E.totRs }, { v: tt('aj'), e: E.totRs }, '', { v: tt('vc') - tt('va'), e: E.totRs }]);
        var matriz = function (titulo, f, est) {
          var l = [[{ v: nome(c) + ' · ' + titulo, e: E.titulo }], [{ v: 'Uma coluna por medição; traço = sem movimento.', e: E.sub }], [], cab(['Grupo', 'Código', 'Serviço', 'Un.'].concat(ns.map(function (k) { return k + 'ª'; })).concat(['Total']))];
          var por = sv.itens.map(function () { return {}; });
          ns.forEach(function (k) { (sv.med[k].l || []).forEach(function (x) { if (por[x[0]]) por[x[0]][k] = f(x); }); });
          sv.itens.forEach(function (it, i) {
            var tem = ns.some(function (k) { return por[i][k]; }); if (!tem) return;
            var tot = 0, lin = [{ v: sv.grupos[it[1]] || '', e: E.txt }, { v: it[0], e: E.centro }, { v: it[2] || '', e: E.txt }, { v: it[3] || '', e: E.centro }];
            ns.forEach(function (k) { var v = por[i][k] || 0; tot += v; lin.push(v ? { v: v, e: est } : { v: '–', e: E.centro }); });
            lin.push({ v: tot, e: est }); l.push(lin);
          });
          return { nome: titulo.slice(0, 31), cols: [28, 10, 60, 6].concat(ns.map(function () { return 13; })).concat([15]), linhas: l };
        };
        var temAj = ns.some(function (k) { return (sv.med[k].l || []).some(function (x) { return x[4]; }); });
        var idxN = [], gs = {};
        ns.forEach(function (k) { Object.keys(sv.med[k].idx || {}).forEach(function (g) { gs[g] = 1; }); });
        gs = Object.keys(gs).sort();
        idxN.push([{ v: nome(c) + ' · índices de reajuste e medições', e: E.titulo }], [{ v: 'I0 = índice inicial, I1 = índice do período, K = fator de reajuste (relatório A).', e: E.sub }], []);
        var h1 = ['Medição', 'Início', 'Fim', 'Tipo', 'Atestado pelo engenheiro'];
        gs.forEach(function (g) { h1.push(g + ' I0', g + ' I1', g + ' K'); });
        idxN.push(cab(h1));
        ns.forEach(function (k) {
          var x = sv.med[k], lin = [{ v: k, e: E.ordinal }, x.ini ? dataTxt(x.ini) : '', x.fim ? dataTxt(x.fim) : '', x.tipo || '', x.eng || ''];
          gs.forEach(function (g) { var v = (x.idx || {})[g]; lin.push(v ? v[0] : '', v ? v[1] : '', v ? { v: v[2], e: E.qtd } : ''); });
          idxN.push(lin);
        });
        var abas = [{ nome: 'Andamento até ' + n + 'ª', cols: [28, 10, 60, 6, 14, 14, 16, 13, 15, 14, 10, 16, 16, 16, 14, 16], linhas: a1, filtro: 'A4:P' + (a1.length - 1) },
          matriz('Quantidade por medição', function (x) { return x[1]; }, E.qtd), matriz('Valor por medição (PI)', function (x) { return x[2]; }, E.rs),
          matriz('Reajuste por medição', function (x) { return x[3] || 0; }, E.rs),
          temAj ? matriz('Ajuste contratual por medição', function (x) { return x[4] || 0; }, E.rs) : null,
          { nome: 'Índices e medições', cols: [9, 11, 11, 11, 34].concat(gs.map(function () { return 10; }).concat(gs.map(function () { return 10; })).concat(gs.map(function () { return 10; }))), linhas: idxN }];
        abas = abas.filter(Boolean);
        var nm = [num ? 'CT' + num[1] : slug(nome(c)), 'servicos_ate_' + n + 'a'].join('_') + '.xlsx';
        return op.salvar(nm, P.xlsx(abas), 'Planilha pronta: ' + nm);
      }).catch(function (e) { op.toast('Não foi possível montar a planilha: ' + ((e && e.message) || e), 6000); });
    }
    function contratoHtml(c) {
      var d = dado(c), h = '<div class="md-caminho">' + botao('voltar', '← Medições') + '<span class="md-caminho-ct">' + esc(nome(c)) + '<span class="md-caminho-info">' + esc(' · ' + tipo(c) + ' · ' + faixa(c)) + '</span></span>' + (ehSup(c) ? (op.abreSup ? botao('sup', 'Supervisão 393 ›', '', 'md-diagrama') : '') : botao('diagrama', esc(rotAbrirCt(c)) + ' ›', ' data-cid="' + esc(c.id) + '"', 'md-diagrama')) + '</div>';
      if (!d || !d.ms.length) return h + '<section class="card md-card"><h1>' + esc(nome(c)) + '</h1>' + (d && !d.ms.length && op.estado(c) === 'ok' ? vazio('Ainda sem medições carregadas.') : estadoHtml(c)) + '</section>';
      var m = null;
      d.ms.forEach(function (x) { if (String(x.n) === String(med)) m = x; });
      if (!m) { m = d.ult; med = m.n; }
      var e = op.etapaInfo(d.an, d.ult.etapa), ems = e ? d.ms.filter(function (x) { return x.etapa === e.etapa; }) : [], pg = pags(d);
      if (op.estado(c) === 'erro') h += estadoHtml(c);
      // v202: com o SIAC lido, o contrato aberto ganha a parte Pagamentos
      var tc = temContrato(c, d), abas = [['med', 'Medições', String(d.ms.length)]];
      if (pg.com) abas.push(['pag', 'Pagamentos', pg.abertas.length ? pg.abertas.length + ' a pagar' : '']);
      if (tc) abas.push(['ct', 'Contrato', '']);
      var sv = servDe(d);   // v331: andamento por serviço (relatórios A e C do SIAC)
      if (sv) abas.push(['serv', celular() ? 'Serviços' : 'Andamento por serviço', '']);
      if ((secao === 'pag' && !pg.com) || (secao === 'ct' && !tc) || (secao === 'serv' && !sv)) secao = 'med';
      if (abas.length > 1) h += '<div class="md-secoes" role="group" aria-label="Partes do contrato">' + abas.map(function (x) {
        return botao('secao', esc(x[1]) + (x[2] ? ' <small' + (x[0] === 'pag' ? ' class="md-sec-at"' : '') + '>' + esc(x[2]) + '</small>' : ''), ' data-v="' + x[0] + '" aria-pressed="' + (secao === x[0]) + '"');
      }).join('') + '</div>';
      if (secao === 'pag') return h + pagamentosHtml(c, d);
      if (secao === 'ct') return h + contratoAbaHtml(c, d);
      if (secao === 'serv') return h + servicosHtml(c, d, sv);
      var ultSm = sMed(d, d.ult.n), q = consultaSiac(d);
      var kpi3 = pg.nReaj ? kpi('Reajuste medido', dinheiro(pg.reaj), esc('Total com reajuste ' + dinheiro(pg.tot))) :
        kpi(e && e.etapa != null ? e.etapa + 'ª etapa · atual' : 'Etapa não informada', e ? dinheiro(e.total) : '—', e ? esc(e.de + ' a ' + e.ate) + ' · ' + nMed(ems.length) + ', ' + ems.filter(function (x) { return !valor(x.total); }).length + ' zeradas' : '');
      var kpi4 = ultSm ? kpi('No SIAC', esc(d.ult.n + 'ª · ' + mesTxt(d.ultima)), esc([pagTxt(d, d.ult), d.ultima < hoje() - 3 ? falta(d) : '', q ? 'consulta de ' + q : ''].filter(Boolean).join(' · ')), pagSit(d, d.ult) === 'apagar' || d.ultima < hoje() - 3 ? 'at' : '') :
        kpi('Última carregada', esc(op.medTxt(d.an, d.ult.n)), esc(falta(d)));
      if (!tc) h += '<div class="md-resumo-ctl">' + botao('resumo', (resumoCel ? '▾' : '▸') + ' Resumo do contrato', ' aria-expanded="' + resumoCel + '" aria-controls="mdKpis"') + '</div>';
      // v265 (P11): no computador o andamento da medição já diz o que o cartão "No SIAC" dizia
      var semK4 = !!ultSm && !celular() && !(d.ultima < hoje() - 3);
      h += '<section class="md-kpis' + (semK4 ? ' md-kpis3' : '') + (resumoCel || tc ? '' : ' md-kpis-fechado') + (tc ? ' md-kpis-sem-cel' : '') + '" id="mdKpis" aria-label="Resumo do contrato">' + kpi('Medido (acumulado PI)', dinheiro(d.total), esc(baseTxt(d)) + (pg.nReaj ? '' : reajHtml(d))) +
        kpi('Saldo (PI)', d.pi != null ? dinheiro(d.pi - d.total) : 'falta o PI', esc(projTxt(d))) + kpi3 + (semK4 ? '' : kpi4) + '</section>';
      h += '<div class="md-contrato"><section class="card md-lista" aria-label="Medições do contrato"><div class="md-lista-top"><h2>' + nMed(d.ms.length) + '</h2><label><input type="checkbox" id="mdZeradas"' + (zeradas ? ' checked' : '') + '> Esconder as zeradas</label></div><div class="md-etapas">';
      h += etapasHtml(d) + '</div>' + seletorHtml(d, m) + '</section><section class="card md-detalhe" id="mdDetalhe" aria-label="Medição escolhida">' + medicaoHtml(c, d, m) + '</section></div>';
      return h + (folha ? folhaHtml(c, d) : '');
    }
    // situação do pagamento lida na consulta da medição no SIAC, com o processo de suporte e a data da consulta
    function pagamentoHtml(sm) {
      var p = sm && sm.pagamento;
      if (!p || !p.situacao) return '';
      return '<small class="md-pagamento">' + esc('SIAC: ' + p.situacao + (p.data ? ' em ' + dataTxt(p.data) : '') +
        (sm.processo ? ' · processo ' + sm.processo : '') + (p.consultado ? ' (consultado em ' + dataTxt(p.consultado) + ')' : '')) + '</small>';
    }
    // v202: período, processamento, AES e pagamento em trilha, com o processo de suporte (SEI) para copiar
    function trilhaHtml(c, d, m, sm) {
      var pg = sm.pagamento || {}, st = pagSit(d, m), ps = [], q = pg.consultado ? dataTxt(pg.consultado) : consultaSiac(d);
      var per = periodoTxt(sm.inicio, sm.fim);
      if (per) ps.push(['Período medido', per, 1]);
      if (sm.processado) ps.push(['Processada no SIAC', dataTxt(sm.processado), 1]);
      if (st === 'paga') ps.push(['Pagamento aprovado', pg.data ? dataTxt(pg.data) : '', 1]);
      else if (st === 'apagar') { ps.push(['AES emitido', pg.data ? dataTxt(pg.data) : '', 1]); ps.push(['Pagamento aprovado', 'aguardando', 0]); }
      else if (st === 'zerada') ps.push(['Sem valor a pagar', pg.situacao + (pg.data ? ' em ' + dataTxt(pg.data) : ''), 1]);
      else if (pg.situacao) ps.push([pg.situacao, pg.data ? dataTxt(pg.data) : '', 1]);
      var etH = etapasSiacHtml(d, m);
      if (!ps.length && !sm.processo && !etH) return '';
      var chip = st === 'apagar' ? '<span class="md-chip-pg apagar">' + IC_REL + 'a pagar</span>' : st === 'paga' ? '<span class="md-chip-pg paga">' + IC_OK + 'paga</span>' : '';
      var pc1 = !celular();   // v265 (P11): no computador, uma faixa baixa: o processo vai para a linha do título
      var procH = sm.processo ? '<div class="md-proc"><span>' + (pc1 ? 'Processo (SEI)' : 'Processo de suporte (SEI)') + '</span><b>' + esc(sm.processo) + '</b>' + copiarBtn(sm.processo, 'Copiar o número do processo', celular()) + '</div>' : '';
      var h = '<section class="md-trilha-box' + (st === 'apagar' ? ' apagar' : '') + (pc1 ? ' pc1' : '') + '" aria-label="Andamento no SIAC"><div class="md-trilha-top"><b>Andamento no SIAC</b>' + chip + (pc1 ? procH : '') + (q ? '<small>consultado em ' + esc(q) + '</small>' : '') + '</div>';
      if (ps.length) h += '<ol class="md-trilha">' + ps.map(function (x) {
        return '<li class="' + (x[2] ? 'feito' : 'falta') + '"><span class="md-trilha-bola" aria-hidden="true">' + (x[2] ? IC_OK : '') + '</span><span class="md-trilha-txt"><b>' + esc(x[0]) + '</b><small>' + esc(x[1]) + '</small></span></li>';
      }).join('') + '</ol>';
      if (!pc1) h += procH;
      return h + etH + '</section>';
    }
    // v331: as etapas da medição no SIAC, lidas nas telas Pendências e Aprovar Medição (só leitura), em med_mp.dados.siac.etapas:
    // pend = 18 sinais '+'/'-' (diário, memória, medição, avanço físico, BDP, PGQ, liberada, aprovação e, em pares provisório e
    // definitivo, nota fiscal, AES, montagem do processo, ofício e aprovação do processo de pagamento); apr = situação de cada parte
    // na aprovação (medição, BDP, avanço físico, pluviometria, PGQ, NCV), 6 justificativas e a situação geral; aud = última atualização
    var ET_PAR = [['Nota fiscal', 8], ['AES', 10], ['Montagem do processo', 12], ['Ofício de pagamento', 14], ['Processo de pagamento aprovado', 16]];
    var ET_APR = ['medição', 'BDP', 'avanço físico', 'pluviometria', 'PGQ', 'NCV'];
    function etapasSiacHtml(d, m) {
      var sm = sMed(d, m.n) || {}, et = sm.etapas, sv = servDe(d), eng = sv && sv.med[m.n] && sv.med[m.n].eng;
      if (!et && !eng) return '';
      var h = '<div class="md-etapas">';
      if (et && et.pend && et.pend.length >= 18) {
        var p = String(et.pend), ok = function (i) { return p.charAt(i) === '+'; }, ch = [], prov = false, def = false;
        // diário de obra, memória de cálculo, avanço físico e PGQ vêm '-' em todas as medições lidas: ficam fora
        ch.push(['Medição lançada', ok(2)], ['BDP', ok(4)], ['Liberada para aprovação', ok(6)], ['Medição aprovada', ok(7)]);
        ET_PAR.forEach(function (x) { var pv = ok(x[1]), df = ok(x[1] + 1); prov = prov || pv; def = def || df; ch.push([x[0], pv || df]); });
        var feitas = ch.filter(function (x) { return x[1]; }).length, cad = def && prov ? 'pelos índices provisórios e depois pelos definitivos' : def ? 'pelos índices definitivos' : prov ? 'pelos índices provisórios' : '';
        h += '<div class="md-etapas-tit"><b>Etapas no SIAC</b><small>' + esc(feitas + ' de ' + ch.length + ' feitas' + (cad ? ', pagamento ' + cad : '') + ' · tela Pendências' + (et.lido ? ', lida em ' + dataTxt(et.lido) : '')) + '</small></div><ul class="md-et-lista">' +
          ch.map(function (x) { return '<li class="' + (x[1] ? 'feito' : 'falta') + '"><span aria-hidden="true">' + (x[1] ? '✓' : '·') + '</span>' + esc(x[0]) + '<span class="sr-only">' + (x[1] ? ': feita' : ': pendente') + '</span></li>'; }).join('') + '</ul>';
      }
      var ap = et && Array.isArray(et.apr) ? et.apr : null, linhas = [];
      if (ap) {
        var sit = String(ap[12] || '').trim(), partes = ET_APR.map(function (n, i) { var v = String(ap[i] || '').trim(); return v ? n + ' ' + v.toLowerCase() : ''; }).filter(Boolean);
        if (sit || partes.length) linhas.push('Aprovação' + (sit ? ': ' + sit.toLowerCase() : '') + (partes.length ? ' (' + partes.join(', ') + ')' : ''));
        // justificativas na mesma ordem das partes (medição, BDP, avanço físico, pluviometria, PGQ, NCV); a mesma frase em várias partes sai uma vez
        var js = {}, jo = [];
        ap.slice(6, 12).forEach(function (v, i) { v = String(v || '').trim(); if (!v || /^(não cadastrado|sem justificativa)$/i.test(v)) return; if (!js[v]) { js[v] = []; jo.push(v); } js[v].push(ET_APR[i]); });
        if (jo.length) linhas.push('Justificativa: ' + jo.map(function (v) { return js[v].join(' e ') + ', ' + v; }).join(' · '));
      }
      if (et && et.aud) linhas.push(String(et.aud).replace(/^Última atualização em /i, 'Atualizada no SIAC em ').replace(/ - (\d)/, ' às $1'));
      if (eng) linhas.push('Serviços atestados pelo engenheiro ' + eng + ' (relatório A)');
      if (linhas.length) h += '<p class="md-et-notas">' + linhas.map(esc).join('<br>') + '</p>';
      return h + '</div>';
    }
    function resumoMedTxt(c, d, m, sm) {
      var t = nome(c) + ' · ' + m.n + 'ª medição (' + mesTxt(idx(m.ref)) + '): ';
      t += sm && numero(sm.reaj) != null && numero(sm.total) != null ? 'PI ' + dinheiro(m.total) + ' + reajuste ' + dinheiro(sm.reaj) + ' = ' + dinheiro(sm.total) : dinheiro(m.total) + ' (PI)';
      var pt = pagTxt(d, m);
      if (pt) t += '. SIAC: ' + pt;
      if (sm && sm.processo) t += '. Processo ' + sm.processo;
      return t + '.';
    }
    // v233 (item 5 dos Caminhos): o Excel da medição inteira no alto dela, sem depender da aba "Por OAE" nem dos dados do
    // SIAC. O rótulo diz como a planilha é dividida ("por OAE", "por segmento", "por ponto"). A conta é a mesma do botão da aba
    // v240: na conservação os segmentos são uma divisão do site, não da medição: o Excel sai do contrato inteiro, numa aba só
    // v433: quantos pontos (OAEs, segmentos) têm serviço nesta medição: as abas do Excel da medição inteira
    function xlsPontosN(d, m) {
      var pts = d.an.pontes || {};
      return Object.keys(pts).filter(function (pid) {
        var x = pts[pid] || {};
        return valor(x.meses && x.meses[m.n]) !== 0 && (x.servicos || []).some(function (sv) { return temQv(sv, m.n); });
      }).length;
    }
    function xlsTopoHtml(c, d, m, curto) {
      var bt = function (nome, dica) {
        return curto ? botao('seg-xls', IC_BAIXA + '<span>Excel</span>', ' data-n="' + esc(m.n) + '" aria-label="' + esc(nome) + '" title="' + esc(nome + '. ' + dica) + '"', 'md-copiar com-txt md-xls-c')
          : '<div class="md-med-acoes">' + botao('seg-xls', nome, ' data-n="' + esc(m.n) + '" title="' + esc(dica) + '"', 'small') + '</div>';
      };
      if (!op.salvar || soSiac(d)) return '';
      var pts = d.an.pontes || {}, oae = c.tipo === 'oae', cons = c.tipo === 'conserva';
      if (cons) {
        var nc = xlsCtoN(d, m);
        return nc ? bt('Baixar Excel da ' + m.n + 'ª', xlsCtoDica(nc)) : '';
      }
      var n = xlsPontosN(d, m);
      if (!n) return '';
      var dica = 'Uma aba para ' + (oae ? 'cada OAE' : cons ? 'cada segmento' : 'cada ponto') + ' com serviço nesta medição (' + n + '), com código, serviço, unidade e quantidade, um resumo na frente e ' + XLS_ACUM + (oae || cons ? '' : ', e a relação de serviços do Produto 14E') + '.';
      return bt('Baixar Excel da ' + m.n + 'ª · ' + (oae ? 'por OAE' : cons ? 'por segmento' : 'por ponto'), dica);
    }
    function medicaoHtml(c, d, m) {
      var sm = d.an.siac && d.an.siac.medicoes && d.an.siac.medicoes[m.n], anterior = d.ms[d.ms.indexOf(m) - 1], v = valor(m.total), als = avisos(d, m.n);
      var processado = sm && sm.processado || m.processado, situacao = sm && sm.situacao || m.situacao, indices = sm && sm.indices || m.indices;
      var semKm = soSiac(d);
      if (semKm && aba === 'segmentos') aba = 'grupos';
      var varTxt = anterior ? (valor(anterior.total) ? (v - valor(anterior.total) >= 0 ? '+' : '−') + pctCurto(Math.abs((v - valor(anterior.total)) / valor(anterior.total)) * 100) : 'Variação percentual sem base (anterior zerada)') + ' em relação à ' + anterior.n + 'ª (' + dinheiro(anterior.total) + ')' : '';
      var h;
      if (sm && (sm.pagamento || sm.processo || numero(sm.reaj) != null)) {
        var rj = numero(sm.reaj), tt = numero(sm.total), sit = [situacao ? 'medição ' + String(situacao).toLowerCase() : '', indices ? 'índices ' + String(indices).toLowerCase() : ''].filter(Boolean).join(' · ');
        h = '<div class="md-top"><div><small>' + esc((m.etapa != null ? m.etapa + 'ª etapa · ' : '') + 'competência ' + mesTxt(idx(m.ref))) + '</small><h2 id="mdTituloMed" tabindex="-1">' + esc(m.n + 'ª medição' + (m.retificada ? ' · retificada' : '')) + '</h2>' +
          (varTxt ? '<small>' + esc(varTxt) + '</small>' : '') + (sit ? '<small>' + esc(sit.charAt(0).toUpperCase() + sit.slice(1)) + '</small>' : '') + '</div><div class="md-soma">' +
          (rj != null && tt != null ? '<div><span class="md-label">Preços iniciais (PI)</span><b>' + esc(dinheiro(v)) + '</b></div><span class="md-op" aria-hidden="true">+</span><div><span class="md-label">Reajuste</span><b>' + esc(dinheiro(rj)) + '</b></div><span class="md-op md-op-ig" aria-hidden="true">=</span><div class="md-soma-tot"><span class="md-label">Total da medição</span><strong class="md-total">' + esc(dinheiro(tt)) + '</strong></div>'
            : '<div class="md-soma-tot"><span class="md-label">Preços iniciais (PI)</span><strong class="md-total">' + esc(dinheiro(v)) + '</strong></div>') +
          copiarBtn(resumoMedTxt(c, d, m, sm), 'Copiar o resumo da medição') + (celular() ? '' : xlsTopoHtml(c, d, m, true)) + '</div></div>';
        if (celular()) h += xlsTopoHtml(c, d, m);
        h += trilhaHtml(c, d, m, sm);
      } else {
      h = '<div class="md-top"><div><small>' + esc((m.etapa != null ? m.etapa + 'ª etapa · ' : '') + 'Competência ' + (m.mes || mesTxt(idx(m.ref)))) + '</small><h2 id="mdTituloMed" tabindex="-1">' + esc(m.n + 'ª medição' + (m.retificada ? ' · retificada' : '')) + '</h2><small>' + esc('Fonte: ' + (m.fonte || d.an.sobre && d.an.sobre.fonte || 'não informada') + ' · processada no SIAC em ' + (processado ? dataTxt(processado) : 'data não informada')) + '</small>' +
        (situacao ? '<small>' + esc(situacao + (indices ? ' · índices ' + indices : '')) + '</small>' : '') + pagamentoHtml(sm) + '</div><div class="md-direita"><strong class="md-total">' + esc(dinheiro(v)) + '</strong><small>Preços iniciais (PI)</small>';
      if (sm && numero(sm.total) != null) h += '<small>Com reajuste ' + dinheiro(sm.total) + '</small>';
      if (sm && numero(sm.reaj) != null) h += '<small>Reajuste da medição: ' + dinheiro(sm.reaj) + '</small>';
      if (anterior) h += '<small>' + esc(varTxt) + '</small>';
      h += '</div></div>';
      h += xlsTopoHtml(c, d, m);
      }
      // As análises antigas trazem [localizado, semLocal]; as novas podem trazer [localizado, total].
      // O total PI da medição é a base em ambos os casos; nunca se soma uma segunda vez o que já é total.
      var cob = d.an.cobertura && d.an.cobertura[m.n], local = cob ? numero(cob[0]) : null;
      if (local == null) { local = 0; Object.keys(d.an.pontes || {}).forEach(function (pid) { local += valor(d.an.pontes[pid].meses && d.an.pontes[pid].meses[m.n]); }); }
      if (semKm) h += '<p class="md-sem-local">' + (ehSup(c) ? 'A Supervisão mede por produtos, sem km: os valores vêm do Resumo da Medição do SIAC.' : 'Sem localização: esta análise vem só do Resumo da Medição do SIAC (sem km).') + '</p>';
      else h += '<div class="md-local"><div class="md-local-bar" role="img" aria-label="' + esc(dinheiro(local) + ' com local; ' + dinheiro(v - local) + ' sem local; base ' + dinheiro(v) + ' PI') + '"><span class="md-com-local" style="width:' + largura(v > 0 ? local / v * 100 : 0) + '%"></span><span class="md-sem-local-cor" style="width:' + largura(v > 0 ? (v - local) / v * 100 : 100) + '%"></span></div><div class="md-local-legenda"><span><i class="md-swatch md-com-local"></i>' + esc('Com local n' + (c.tipo === 'oae' ? 'as OAEs' : c.tipo === 'conserva' ? 'os segmentos' : 'os pontos') + ': ' + dinheiro(local) + ' (' + (v > 0 ? pctCurto(local / v * 100) : 'sem base percentual') + ')') + '</span><span><i class="md-swatch md-sem-local-cor"></i>' + esc('Sem local: ' + dinheiro(v - local)) + '</span></div></div>';
      // v299: a 4ª aba, Arquivos; no celular as quatro encurtam para caber numa linha
      // v433 (item 17): o botão "Baixar e ver (N)" na ponta da barra; as abas ficam como estão
      var cel4 = celular(), nArq = nArquivos(c, d, m), bvIt = bvItens(c, d, m);
      bvCarregaDepois(c, m);
      h += '<div class="md-abas-l"><div class="md-abas" role="group" aria-label="Ver a medição">' + [['grupos', cel4 ? 'Grupos' : 'Grupos e serviços'], ['segmentos', c.tipo === 'oae' ? (cel4 ? 'OAEs' : 'Por OAE') : c.tipo === 'conserva' ? (cel4 ? 'Segmentos' : 'Por segmento') : (cel4 ? 'Pontos' : 'Por ponto')], ['avisos', cel4 ? 'Avisos ' + als.length : 'Avisos (' + als.length + ')'], ['arquivos', IC_BAIXA + '<span>' + (cel4 ? 'Arquivos' : 'Arquivos (' + nArq + ')') + '</span>']].filter(function (a) { return !semKm || a[0] !== 'segmentos'; }).map(function (a) { return botao('aba', a[0] === 'arquivos' ? a[1] : esc(a[1]), ' data-v="' + a[0] + '" aria-pressed="' + (aba === a[0]) + '"' + (a[0] === 'arquivos' ? ' aria-label="' + esc('Arquivos da medição (' + nArq + ')') + '"' : ''), a[0] === 'arquivos' ? 'md-aba-arq' : ''); }).join('') + '</div>' + bvBotaoHtml(c, d, m, nArq, bvIt) + '</div>';
      if (aba === 'arquivos') return h + arquivosHtml(c, d, m, sm, als);
      if (aba === 'avisos') return h + avisosHtml(als);
      if (aba === 'segmentos') return h + segmentosHtml(c, d, m);
      return h + gruposHtml(d, m);
    }
    // v202: a parte Pagamentos do contrato aberto: totais, gráfico por medição, empenho (quando lido do SIAC) e a tabela
    // v268 (D11): a medição lida no gráfico (a tocada; sem toque, a que está a pagar ou a última)
    var grafSel = null;
    function grafMed(d) {
      var m = null;
      d.ms.forEach(function (x) { if (grafSel != null && String(x.n) === String(grafSel)) m = x; });
      if (!m) d.ms.forEach(function (x) { if (pagSit(d, x) === 'apagar') m = x; });
      return m || d.ms[d.ms.length - 1];
    }
    function grafLinha(d) {
      var m = grafMed(d), st = pagSit(d, m), pg = st && st !== 'zerada' ? (st === 'apagar' ? 'a pagar' : pagTxt(d, m)) : st === 'zerada' ? 'zerada' : '';
      return '<span class="md-g-lt"><b>' + esc(m.n + 'ª · ' + mesTxt(idx(m.ref))) + '</b><span>' + moeda(totalMed(d, m)) + (reajMed(d, m) != null ? ' <small>com reajuste</small>' : ' <small>PI</small>') + '</span>' +
        (pg ? '<span class="' + (st === 'apagar' ? 'md-g-lap' : 'md-g-lpg') + '">' + esc(pg) + '</span>' : '') + '</span>' +
        botao('abrir', 'Abrir ›', ' data-cid="' + esc(cid) + '" data-n="' + esc(m.n) + '" aria-label="' + esc('Abrir a ' + m.n + 'ª medição') + '"', 'small md-g-abrir');
    }
    function graficoHtml(d) {
      var cel = celular(), W = cel ? 340 : 760, H = cel ? 170 : 230, L = 40, B = 22, T = 8, ms = d.ms, n = ms.length;
      var mx = 0; ms.forEach(function (m) { mx = Math.max(mx, valor(m.total) + Math.max(0, reajMed(d, m) || 0), totalMed(d, m)); });
      if (!n || !(mx > 0)) return '';
      var bruto = mx / 4, pot = Math.pow(10, Math.floor(Math.log(bruto) / Math.LN10)), passo = [1, 2, 2.5, 5, 10].map(function (k) { return k * pot; }).filter(function (k) { return k >= bruto; })[0], topo = passo * 4;
      var selG = grafMed(d);
      var g = '', bw = (W - L - 4) / n, y0 = H - B, alt = H - B - T, cada = Math.max(1, Math.ceil(n / (cel ? 5 : 9)));
      for (var k = 1; k <= 4; k++) { var y = (T + alt * (1 - k / 4)).toFixed(1); g += '<line x1="' + L + '" y1="' + y + '" x2="' + W + '" y2="' + y + '" class="md-g-grade"/><text x="' + (L - 5) + '" y="' + (Number(y) + 4) + '" text-anchor="end" class="md-g-txt">' + esc(fmtN(Math.round(passo * k / 1000))) + '</text>'; }
      ms.forEach(function (m, i) {
        var x = L + i * bw + bw * 0.16, w = Math.max(1, bw * 0.68), pi = Math.max(0, valor(m.total)), rj = Math.max(0, reajMed(d, m) || 0), hp = alt * pi / topo, hr = alt * rj / topo, st = pagSit(d, m);
        var tip = m.n + 'ª · ' + mesTxt(idx(m.ref)) + ': PI ' + dinheiro(m.total) + (reajMed(d, m) != null ? ' + reajuste ' + dinheiro(reajMed(d, m)) + ' = ' + dinheiro(totalMed(d, m)) : '') + (st ? ' · ' + pagTxt(d, m) : '');
        g += '<g class="md-g-col' + (m === selG ? ' sel' : '') + '" data-md="graf" data-n="' + esc(m.n) + '" role="button" tabindex="0" aria-label="' + esc(tip) + '"><title>' + esc(tip) + '</title>' +
          '<rect x="' + (L + i * bw).toFixed(1) + '" y="' + T + '" width="' + bw.toFixed(1) + '" height="' + alt.toFixed(1) + '" class="md-g-alvo"/>' + (st === 'apagar' ? '<rect x="' + x.toFixed(1) + '" y="' + (y0 - hp - hr).toFixed(1) + '" width="' + w.toFixed(1) + '" height="' + Math.max(1, hp + hr).toFixed(1) + '" class="md-g-apagar"/>' :
          '<rect x="' + x.toFixed(1) + '" y="' + (y0 - hp).toFixed(1) + '" width="' + w.toFixed(1) + '" height="' + Math.max(0, hp).toFixed(1) + '" class="md-g-pi"/>' + (hr >= 0.5 ? '<rect x="' + x.toFixed(1) + '" y="' + (y0 - hp - hr).toFixed(1) + '" width="' + w.toFixed(1) + '" height="' + hr.toFixed(1) + '" class="md-g-rj"/>' : '')) + '</g>';
        if ((n - 1 - i) % cada === 0) g += '<text x="' + (i === n - 1 ? x + w : x + w / 2).toFixed(1) + '" y="' + (H - 6) + '" text-anchor="' + (i === n - 1 ? 'end' : 'middle') + '" class="md-g-txt">' + esc(mesTxt(idx(m.ref))) + '</text>';
      });
      g += '<line x1="' + L + '" y1="' + y0 + '" x2="' + W + '" y2="' + y0 + '" class="md-g-eixo"/>';
      var p = pags(d);
      return '<section class="card md-grafico"><div class="md-pg-tit"><h3>Por medição, em R$ mil</h3><span class="md-g-leg"><span><i class="md-g-pi"></i>PI</span>' + (p.nReaj ? '<span><i class="md-g-rj"></i>reajuste</span>' : '') + (p.abertas.length ? '<span><i class="md-g-apagar"></i>a pagar</span>' : '') + '</span></div>' +
        '<div class="md-g-ler" aria-live="polite">' + grafLinha(d) + '</div>' +
        '<svg class="md-g-svg" viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="' + esc('Valor de cada uma das ' + n + ' medições, em mil reais' + (p.nReaj ? ', PI e reajuste' : '') + (p.abertas.length ? '; a medição a pagar aparece tracejada' : '')) + '">' + g + '</svg></section>';
    }
    function empenhoHtml(d, emp) {
      var p = pags(d), md = media6(d), saldo = numero(emp.saldo), sobra = saldo == null ? null : saldo - p.aPagar, prox = d.ultima != null ? mesTxt(d.ultima + 1) : 'a próxima', aviso = '', tom = '';
      var lin = function (t, v, forte) { return v == null ? '' : '<div class="md-emp-l' + (forte ? ' forte' : '') + '"><span>' + esc(t) + '</span><span>' + esc(dinheiro(v)) + '</span></div>'; };
      if (sobra != null) {
        var antes = p.abertas.length ? 'Depois da ' + p.abertas.map(function (m) { return m.n + 'ª'; }).join(' e da ') + ' sobram ' + dinheiro(Math.max(0, sobra)) + '.' : 'Saldo de ' + dinheiro(saldo) + '.';
        if (sobra < 0) { aviso = 'O saldo não cobre ' + (p.abertas.length > 1 ? 'as medições a pagar' : 'a medição a pagar') + ': faltam ' + dinheiro(-sobra) + '.'; tom = 'dg'; }
        else if (md != null && sobra >= md) { aviso = antes + ' Cobre a medição de ' + prox + ' (média das 6 últimas: ' + dinheiro(md) + ').'; tom = 'ok'; }
        else if (md != null) { aviso = antes + ' Não cobre a medição de ' + prox + ': a média das 6 últimas é ' + dinheiro(md) + '.'; tom = 'at'; }
        else aviso = antes;
      }
      var notas = (emp.notas || []).filter(function (x) { return x && x.ne; });
      return '<section class="card md-emp" aria-label="Empenho"><div class="md-pg-tit"><h3>Empenho</h3><small>' + esc('SIAC' + (emp.atualizado ? ' · atualizado em ' + dataTxt(emp.atualizado) : '') + (emp.consulta ? ' · verificado em ' + dataTxt(emp.consulta) : '')) + '</small></div>' +
        lin('Empenhado', numero(emp.empenhado)) + lin('Ajustes', numero(emp.ajustes)) + lin('Consumido (medições pagas)', numero(emp.consumido)) + lin('Saldo', saldo, true) +
        (notas.length ? '<small class="md-emp-notas">' + esc((notas.length === 1 ? 'Nota com saldo: ' : 'Notas com saldo: ') + notas.map(function (x) { return x.ne + (numero(x.saldo) != null ? ' (' + dinheiro(x.saldo) + ')' : ''); }).join(' e ')) + '</small>' : '') +
        (aviso ? '<p class="md-emp-aviso ' + tom + '">' + esc(aviso) + '</p>' : '') + '</section>';
    }
    function pagLinhas(d) {
      return d.ms.slice().reverse().filter(function (m) { var st = pagSit(d, m); return !pagAbertas || st === 'apagar' || st === 'outra'; });
    }
    function pagTabelaTxt(c, d) {
      var br = function (v) { return v == null ? '' : (v < 0 ? '-' : '') + decimal(Math.abs(v), 2).replace(/\B(?=(\d{3})+(?!\d))/g, '.'); };
      return [['Contrato', 'Medição', 'Competência', 'PI', 'Reajuste', 'Total', 'Processada', 'Pagamento', 'Processo de suporte'].join('\t')].concat(pagLinhas(d).map(function (m) {
        var x = sMed(d, m.n) || {};
        return [nome(c), m.n + 'ª', mesTxt(idx(m.ref)), br(valor(m.total)), br(reajMed(d, m)), br(totalMed(d, m)), x.processado ? dataTxt(x.processado) : '', pagTxt(d, m), x.processo || ''].join('\t');
      })).join('\n');
    }
    function pagamentosHtml(c, d) {
      var p = pags(d), f = d.an.siac && d.an.siac.ficha, pir = f && numero(f.total_pi_r), emp = d.an.siac && d.an.siac.empenho, cel = celular();
      var ab = p.abertas.map(function (m) { return m.n + 'ª · ' + pagTxt(d, m); }).join(' · ');
      var h = '<section class="md-kpis md-kpis5" aria-label="Pagamentos do contrato">' +
        kpi('Medido (PI)', dinheiro(p.pi), esc(nMed(d.ms.length) + (d.ms.length - d.comValor ? ', ' + (d.ms.length - d.comValor) + ' zeradas' : ''))) +
        kpi('Reajuste', p.nReaj ? dinheiro(p.reaj) : '—', esc(p.nReaj && p.pi ? pctCurto(p.reaj / p.pi * 100) + ' sobre o PI medido' : 'sem reajuste no SIAC')) +
        kpi('Total medido (PI + R)', dinheiro(p.tot), esc(pir ? 'de ' + dinheiro(pir) + ' (PI + R do contrato)' : 'PI + reajuste das medições')) +
        kpi('Pago', dinheiro(p.pago), esc(nMed(p.nPago) + ' com pagamento aprovado'), 'ok') +
        kpi('A pagar', p.abertas.length ? dinheiro(p.aPagar) : 'Nada', esc(p.abertas.length ? ab : 'todas as medições com valor estão pagas'), p.abertas.length ? 'at' : '') + '</section>';
      h += '<div class="md-pg-meio' + (emp ? '' : ' so') + '">' + graficoHtml(d) + (emp ? empenhoHtml(d, emp) : '') + '</div>';
      var linhas = pagLinhas(d), mostra = pagTodas ? linhas : linhas.slice(0, 12), q = consultaSiac(d);
      h += '<section class="card md-pg-tab" aria-label="Medições e pagamentos"><div class="md-pg-tit"><h3>Medições e pagamentos</h3><small>' + esc((mostra.length < linhas.length ? mostra.length + ' de ' : '') + nMed(linhas.length) + (pagAbertas ? ' não pagas' : '') + ' · mais recentes primeiro' + (q ? ' · SIAC, consulta de ' + q : '')) + '</small>' +
        '<span class="md-pg-ctl">' + botao('pag-abertas', 'Só as não pagas', ' aria-pressed="' + pagAbertas + '"', 'small') + (cel ? '' : botao('pag-copiar', IC_COP + '<span>Copiar tabela</span>', '', 'small md-copiar com-txt')) + '</span></div>';
      if (!linhas.length) h += vazio('Nenhuma medição a pagar.');
      else if (cel) h += '<ul class="md-pg-lista">' + mostra.map(function (m) {
        var st = pagSit(d, m), rj = reajMed(d, m);
        return '<li>' + botao('pag-med', '<span><b>' + esc(m.n + 'ª · ' + mesTxt(idx(m.ref))) + '</b><small>' + esc(rj != null ? 'PI ' + n2(valor(m.total)) + ' + reaj. ' + n2(rj) : 'PI') + '</small></span><span class="md-pg-dir"><b>' + esc(dinheiro(totalMed(d, m))) + '</b>' + (st ? '<span class="md-chip-pg ' + st + '">' + (st === 'paga' ? IC_OK : st === 'apagar' ? IC_REL : '') + esc(pagTxt(d, m)) + '</span>' : '') + '</span>',
          ' data-n="' + esc(m.n) + '" aria-label="' + esc('Abrir a ' + m.n + 'ª medição, ' + mesTxt(idx(m.ref)) + ', ' + dinheiro(totalMed(d, m)) + (st ? ', ' + pagTxt(d, m) : '')) + '"', 'md-pg-linha' + (st === 'apagar' ? ' apagar' : '')) + '</li>';
      }).join('') + '</ul>';
      else h += '<div class="md-scroll" tabindex="0" role="region" aria-label="Medições e pagamentos, tabela com rolagem"><table class="md-tabela md-pg-tabela"><thead><tr><th scope="col">Med.</th><th scope="col">Competência</th><th scope="col" class="md-num">PI</th><th scope="col" class="md-num">Reajuste</th><th scope="col" class="md-num">Total</th><th scope="col" class="md-num">Processada</th><th scope="col">Pagamento</th><th scope="col">Processo de suporte (SEI)</th></tr></thead><tbody>' + mostra.map(function (m) {
        var x = sMed(d, m.n) || {}, st = pagSit(d, m), rj = reajMed(d, m);
        return '<tr' + (st === 'apagar' ? ' class="apagar"' : '') + '><td>' + botao('pag-med', esc(m.n + 'ª'), ' data-n="' + esc(m.n) + '" aria-label="' + esc('Abrir a ' + m.n + 'ª medição') + '"', 'small ghost md-pg-n') + '</td><td>' + esc(mesTxt(idx(m.ref))) + '</td><td class="md-num">' + esc(n2(valor(m.total))) + '</td><td class="md-num">' + esc(rj == null ? '—' : n2(rj)) + '</td><td class="md-num"><b>' + esc(n2(totalMed(d, m))) + '</b></td><td class="md-num">' + esc(x.processado ? dataTxt(x.processado) : '—') + '</td>' +
          '<td>' + (st === 'apagar' ? '<span class="md-chip-pg apagar">' + IC_REL + esc(pagTxt(d, m)) + '</span>' : st === 'paga' ? '<span class="md-pg-ok">' + IC_OK + esc(pagTxt(d, m).replace(/^Paga/, 'Aprovado')) + '</span>' : esc(pagTxt(d, m) || '—')) + '</td><td>' + (x.processo ? '<span class="md-pg-proc">' + esc(x.processo) + copiarBtn(x.processo, 'Copiar o processo da ' + m.n + 'ª') + '</span>' : '—') + '</td></tr>';
      }).join('') + '</tbody>' + (pagAbertas ? '' : '<tfoot><tr><td colspan="2"><b>' + esc(nMed(d.ms.length)) + '</b></td><td class="md-num"><b>' + esc(n2(p.pi)) + '</b></td><td class="md-num"><b>' + esc(p.nReaj ? n2(p.reaj) : '—') + '</b></td><td class="md-num"><b>' + esc(n2(p.tot)) + '</b></td><td colspan="3"></td></tr></tfoot>') + '</table></div>';
      if (linhas.length > 12) h += botao('pag-todas', pagTodas ? 'Mostrar só as 12 mais recentes ▴' : 'Ver as ' + nMed(linhas.length) + ' ▾', '', 'ghost md-accent md-pg-mais');
      return h + '</section>';
    }
    function dataTxt(s) { return /^\d{4}-\d{2}-\d{2}/.test(String(s)) ? op.data(s) : String(s); }
    function soSiac(d) {
      var ks = Object.keys(d.an.cobertura || {});
      return !Object.keys(d.an.pontes || {}).length && ks.length > 0 && ks.every(function (k) { return numero(d.an.cobertura[k][0]) === 0; }) &&
        (!!d.an.siac || d.ms.some(function (m) { return /siac/i.test(m.fonte || ''); }));
    }
    function gruposHtml(d, m) {
      var dt = linhas(d, m.n), gs = dt.grupos.filter(function (g) { return semValor || g.v !== 0; });
      if (grupo == null && gs.length) grupo = gs[0].key;
      var h = '<div class="md-grupos">' + gs.map(function (g) {
        var aberto = grupo === g.key, pc = valor(m.total) ? g.v / valor(m.total) * 100 : 0;
        return '<div class="md-grupo">' + botao('grupo', '<span><b>' + esc(g.nome) + '</b><span class="md-bar" aria-hidden="true"><i style="width:' + largura(pc) + '%"></i></span></span><span class="md-direita"><b>' + dinheiro(g.v) + '</b><small>' + pct(pc) + ' da medição</small></span>', ' data-g="' + esc(g.key) + '" aria-expanded="' + aberto + '"', 'md-grupo-btn') + (aberto ? tabelaHtml(semValor || !g.v ? g.rows : g.rows.filter(function (r) { return r.v || r.q; })) : '') + '</div>';
      }).join('') + '</div>';
      if (!dt.rows.length) h += vazio(valor(m.total) ? 'O detalhamento por serviço desta medição não está disponível na análise.' : 'Medição registrada com valor zero.');
      var zero = dt.grupos.filter(function (g) { return !g.v; }).length;
      if (zero) h += botao('semvalor', (semValor ? 'Esconder' : 'Mostrar') + ' os ' + zero + ' grupos sem valor nesta medição', ' aria-pressed="' + semValor + '"', 'ghost');
      var soma = dt.rows.reduce(function (s, r) { return s + r.v; }, 0);
      if (dt.rows.length && Math.abs(soma - valor(m.total)) > 1) h += '<p class="md-aviso">Os serviços detalhados somam ' + dinheiro(soma) + '; o total PI da medição é ' + dinheiro(m.total) + '. O detalhamento disponível não fecha com o total.</p>';
      return h;
    }
    function tabelaHtml(rows) {
      return '<div class="md-scroll" tabindex="0" role="region" aria-label="Serviços do grupo, tabela com rolagem"><table class="md-tabela"><caption class="sr-only">Serviços da medição escolhida</caption><thead><tr><th scope="col">Código</th><th scope="col">Serviço</th><th scope="col">Quantidade</th><th scope="col">Valor (PI)</th><th scope="col">Onde</th></tr></thead><tbody>' + rows.map(function (r) {
        return '<tr><td>' + esc(r.s.cod || '—') + '</td><td>' + esc(r.s.nome) + '</td><td class="md-num">' + (r.q == null ? '—' : fmtN(r.q) + ' ' + esc(op.unTxt(r.s.un))) + '</td><td class="md-num">' + dinheiro(r.v) + '</td><td>' + esc(r.locais.length ? r.locais.join(' · ') : r.semPonte ? 'Sem OAE' : 'Sem local informado') + '</td></tr>';
      }).join('') + '</tbody></table></div>';
    }
    // Por OAE / por segmento / por ponto: o km de cada um na lista, a régua do trecho do contrato e, ao tocar,
    // o painel com km inicial e final, a extensão e todas as medições que ele teve (o mesmo dado da lista: an.pontes[pid].meses)
    function segmentosHtml(c, d, m) {
      var cons = c.tipo === 'conserva', oae = c.tipo === 'oae', casas = cons ? 1 : 3, ps = op.pontos(c), an = d.an.pontes || {}, info = {}, ordemKm = {};
      ps.forEach(function (p, i) { info[p.id] = p; ordemKm[p.id] = i; });
      function vm(pid, n) { var x = an[pid]; return valor(x && x.meses && x.meses[n]); }
      function nomeP(pid) { var p = info[pid]; return (p && (p.nome || p.codigo)) || (an[pid] && an[pid].nome) || pid; }
      function kms(pid) { var p = info[pid] || {}; var ki = numero(p.kmIni), kf = numero(p.kmFim); if (ki == null) ki = kf; if (kf == null) kf = ki; return ki == null ? null : [Math.min(ki, kf), Math.max(ki, kf)]; }
      function ext(k) { var e = k[1] - k[0]; return e < 1 ? Math.round(e * 1000) + ' m' : decimal(e, 1) + ' km'; }
      // km para o texto: no 709, o das MPs ("km MP 301,1"); nos outros, o do site
      var mpK = kmMp(c, c.kmIni) != null, kmP = mpK ? 'km MP ' : 'km ';
      function kt(v, cs) { return kmTxt(mpK ? kmMp(c, v) : v, cs); }
      function nMeds(pid) { return d.ms.filter(function (x) { return vm(pid, x.n) !== 0; }).length; }
      var todos = Object.keys(an).concat(ps.map(function (p) { return p.id; }).filter(function (id) { return !an[id]; }));
      var com = todos.filter(function (pid) { return vm(pid, m.n) !== 0; });
      if (!com.length) return vazio('Esta medição não tem valores localizados ' + (oae ? 'nas OAEs' : cons ? 'nos segmentos' : 'nos pontos') + '.');
      var mostrarSem = segSem == null ? cons : segSem;
      var lista = (mostrarSem ? todos.filter(function (pid) { return an[pid] || info[pid]; }) : com).slice().sort(function (x, y) {
        if (segOrdem === 'valor') return vm(y, m.n) - vm(x, m.n);
        return (ordemKm[x] == null ? 1e9 : ordemKm[x]) - (ordemKm[y] == null ? 1e9 : ordemKm[y]);
      });
      if (segAberto && lista.indexOf(segAberto) < 0) { if (todos.indexOf(segAberto) >= 0) lista.push(segAberto); else segAberto = ''; }
      var rot = oae ? 'OAEs' : cons ? 'segmentos' : 'pontos', h = '';
      // régua: do km inicial ao final do contrato, cada um no seu lugar
      var ka = numero(c.kmIni), kb = numero(c.kmFim);
      ps.forEach(function (p) { var k = kms(p.id); if (!k) return; if (ka == null || k[0] < ka) ka = k[0]; if (kb == null || k[1] > kb) kb = k[1]; });
      var noTrecho = ps.filter(function (p) { return kms(p.id); });
      if (ka != null && kb > ka && noTrecho.length) {
        var L = kb - ka;
        h += '<div class="md-regua-box"><div class="md-regua-top"><span><b>' + (cons ? 'Os ' + noTrecho.length + ' segmentos no trecho' : 'Onde ficam') + '</b> · ' + (cons ? '' : noTrecho.length + ' ' + rot + ' no trecho, ') + com.length + ' com valor nesta medição</span>' +
          (cons ? '<span>tamanho de cada bloco = extensão do segmento</span>' : '<span><i class="md-leg on"></i>com valor<i class="md-leg"></i>sem valor<i class="md-leg sel"></i>aberto</span>') + '</div>';
        h += '<div class="md-regua' + (cons ? ' md-regua-blocos' : '') + '">' + noTrecho.map(function (p) {
          var k = kms(p.id), v = vm(p.id, m.n), cls = (v ? 'on' : '') + (segAberto === p.id ? ' sel' : '');
          var tip = nomeP(p.id) + ', ' + kmP + kt(k[0], casas) + (k[1] > k[0] ? ' a ' + kt(k[1], casas) : '') + ', ' + (v ? dinheiro(v) : 'sem valor nesta medição');
          var st = cons ? 'flex-grow:' + Math.max(k[1] - k[0], .1).toFixed(2) : 'left:' + ((k[0] - ka) / L * 100).toFixed(2) + '%;width:' + Math.max((k[1] - k[0]) / L * 100, .4).toFixed(2) + '%';
          return '<button type="button" class="' + cls + '" data-md="ponte" data-p="' + esc(p.id) + '" style="' + st + '" title="' + esc(tip) + '" aria-label="' + esc(tip) + '">' + (cons ? esc(nomeP(p.id)) : '') + '</button>';
        }).join('') + '</div><div class="md-regua-eixo"><span>' + kmP + kt(ka, 1) + (cons ? ' · início do contrato' : '') + '</span><span>' + kmP + kt(kb, 1) + (cons ? ' · fim' : '') + '</span></div></div>';
      }
      // v222: a medição aberta inteira num Excel, uma aba por OAE/segmento/ponto (no formato da planilha de uma medição)
      var nXls = op.salvar && !cons ? com.filter(function (pid) { return ((an[pid] || {}).servicos || []).some(function (sv) { return temQv(sv, m.n); }); }).length : 0;
      // v240: na conservação, o mesmo arquivo do alto da medição (o contrato inteiro), sem aba por segmento
      var nCto = op.salvar && cons ? xlsCtoN(d, m) : 0;
      if (nCto) h += '<div class="md-seg-xls">' + botao('seg-xls', 'Baixar Excel da ' + esc(m.n + 'ª'), ' data-n="' + esc(m.n) + '"', 'small') + '<small>' + esc(xlsCtoDica(nCto)) + '</small></div>';
      if (nXls) h +='<div class="md-seg-xls">' + botao('seg-xls', 'Baixar Excel da ' + esc(m.n + 'ª') + ' · ' + (oae ? 'todas as OAEs' : cons ? 'todos os segmentos' : 'todos os pontos'), ' data-n="' + esc(m.n) + '"', 'small') +
        '<small>' + esc('Uma aba para ' + (oae ? 'cada OAE' : cons ? 'cada segmento' : 'cada ponto') + ' com serviço nesta medição (' + nXls + '), com código, serviço, unidade e quantidade, um resumo na frente e ' + XLS_ACUM + (oae || cons ? '' : ', e a relação de serviços do Produto 14E') + '.') + '</small></div>';
      h += '<div class="md-segs md-segmentos' + (segAberto ? ' aberto' : '') + '">';
      lista.forEach(function (pid) {
        var k = kms(pid), v = vm(pid, m.n), on = segAberto === pid, nm = nMeds(pid);
        var faixaKm = k ? (cons ? kmP + kt(k[0], casas) + ' → ' + kmP + kt(k[1], casas) : 'km ' + kmTxt(k[0], casas) + (k[1] > k[0] ? ' a ' + kmTxt(k[1], casas) : '')) : 'sem km no cadastro';
        var resto = (k && k[1] > k[0] ? ext(k) + ' · ' : '') + nMed(nm);
        var nomeH = cons ? '<span class="md-seg-nome cons"><b>' + esc(nomeP(pid)) + '</b><span><strong>' + esc(faixaKm) + '</strong><small>' + esc(resto) + '</small></span></span>'
          : '<span class="md-seg-nome"><b>' + esc(nomeP(pid)) + '</b><small>' + esc(faixaKm + ' · ' + resto) + '</small></span>';
        h += '<button type="button" class="md-seg-btn' + (on ? ' on' : '') + '" data-md="ponte" data-p="' + esc(pid) + '" aria-expanded="' + on + '">' + nomeH +
          '<span class="md-seg-v' + (v ? '' : ' zero') + '">' + (v ? dinheiro(v) : 'sem valor') + '</span><span class="md-seg-seta" aria-hidden="true">' + (on ? '‹' : '›') + '</span></button>';
        if (on) h += painelHtml(pid);
      });
      var nSem = todos.filter(function (pid) { return (an[pid] || info[pid]) && vm(pid, m.n) === 0; }).length;
      h += '<div class="md-seg-mais">' + (nSem ? botao('ponte-sem', mostrarSem ? 'Esconder ' + (oae ? 'as ' : 'os ') + nSem + ' sem valor nesta medição' : 'Mostrar ' + (oae ? 'as ' : 'os ') + nSem + ' sem valor nesta medição', ' data-v="' + (mostrarSem ? '0' : '1') + '"', 'small ghost') : '') +
        botao('ponte-ordem', segOrdem === 'valor' ? 'Ordenar pelo km' : 'Ordenar por valor', '', 'small ghost') + '</div></div>';
      return h + '<small>' + (oae || cons ? 'Valores localizados na memória de cálculo.' : 'Valores pelo ponto de cada capítulo do SIAC.') + ' Serviços sem local entram apenas no total da medição. Toque ' + (oae ? 'numa OAE' : cons ? 'num segmento' : 'num ponto') + ' para ver o km e as medições.</small>';

      function painelHtml(pid) {
        var p = info[pid], k = kms(pid), v = vm(pid, m.n), lin = d.ms.filter(function (x) { return vm(pid, x.n) !== 0; }), acum = 0, mx = 0;
        lin.forEach(function (x) { acum += vm(pid, x.n); mx = Math.max(mx, Math.abs(vm(pid, x.n))); });
        var tit = oae ? 'OAE' + (p && p.codigo && p.codigo !== p.nome ? ' · ' + p.codigo : '') : cons ? 'Segmento · ' + nome(c) : 'Ponto · ' + nome(c);
        var h = '<section class="md-painel" aria-label="' + esc(nomeP(pid) + ': km e medições') + '"><div class="md-painel-top"><div><small>' + esc(tit) + '</small><h3>' + esc(nomeP(pid)) + '</h3></div>' +
          botao('ponte', '✕', ' data-p="' + esc(pid) + '" aria-label="Fechar"', 'small ghost') + '</div>';
        // v184: corpo e pé separados. No computador, o painel preso ao lado da lista tem a altura da tela: o corpo rola
        // dentro dele e o pé (Acumulado e botões) fica sempre à vista (antes, só aparecia quando a lista acabava)
        var pe = '';
        h += '<div class="md-painel-corpo"><div class="md-painel-kpis">' + [[kmP + 'inicial', k ? kt(k[0], 3) : '—'], [kmP + 'final', k ? kt(k[1], 3) : '—'], ['extensão', k && k[1] > k[0] ? ext(k) : '—']].map(function (x) {
          return '<div><small>' + x[0] + '</small><b>' + esc(x[1]) + '</b></div>'; }).join('') + '</div>';
        h += '<p class="md-painel-txt">Entrou em <b>' + lin.length + ' de ' + d.ms.length + '</b> medições · ' + (v ? 'nesta (' + m.n + 'ª) ' + esc(dinheiro(v)) + (valor(m.total) ? ', ' + pctCurto(v / valor(m.total) * 100) + ' da medição' : '') : 'sem valor nesta medição') + '</p>';
        if (lin.length) {
          h += '<div class="md-col" aria-hidden="true">' + d.ms.map(function (x) {
            var y = vm(pid, x.n);
            return '<i class="' + (y ? '' : 'zero') + (String(x.n) === String(m.n) ? ' atual' : '') + '" style="height:' + (y ? Math.max(Math.abs(y) / (mx || 1) * 100, 4).toFixed(1) + '%' : '2px') + '" title="' + esc(x.n + 'ª · ' + mesTxt(idx(x.ref)) + ': ' + (y ? dinheiro(y) : 'sem valor')) + '"></i>';
          }).join('') + '</div><div class="md-regua-eixo"><span>' + esc(d.ms[0].n + 'ª · ' + mesTxt(idx(d.ms[0].ref))) + '</span><span>' + esc(d.ms[d.ms.length - 1].n + 'ª · ' + mesTxt(idx(d.ms[d.ms.length - 1].ref))) + '</span></div>';
          var desc = lin.slice().reverse(), mostra = segTodas ? desc : desc.filter(function (x, i) { return i < 8 || String(x.n) === String(m.n); });
          h += '<div><div class="md-hist-cab"><span>Med.</span><span>Competência</span><span></span><span>Valor (PI)</span></div>' + mostra.map(function (x) {
            var y = vm(pid, x.n);
            return botao('med', '<b>' + esc(x.n + 'ª' + (x.retificada ? '*' : '')) + '</b><span>' + esc(mesTxt(idx(x.ref))) + '</span><span class="md-bar" aria-hidden="true"><i style="width:' + largura(Math.abs(y) / (mx || 1) * 100) + '%"></i></span><span class="md-num">' + esc(dinheiro(y)) + '</span>',
              ' data-n="' + esc(x.n) + '" aria-pressed="' + (String(x.n) === String(m.n)) + '" aria-label="' + esc('Abrir a ' + x.n + 'ª medição, ' + mesTxt(idx(x.ref)) + ': ' + dinheiro(y)) + '"', 'md-hist');
          }).join('') + '</div>';
          if (desc.length > 8) h += botao('ponte-todas', segTodas ? 'Mostrar só as 8 últimas ▴' : 'Ver as ' + desc.length + ' medições ▾', '', 'small ghost md-accent');
          pe += '<div class="md-hist-acum"><span>Acumulado</span><span>' + esc(dinheiro(acum)) + '</span></div>';
        }
        var xs = lin.length && op.salvar && !cons ? xlsConta(c, d, pid, m) : null;   // v240: segmento da conservação não tem Excel próprio
        pe += '<div class="md-painel-acoes">' + (p && op.diagramaPonto ? botao('ponte-diag', 'Abrir ' + (oae ? 'OAE' : cons ? 'segmento' : 'ponto') + ' no contrato', ' data-p="' + esc(pid) + '"', 'small primary') : '') +
          (p && op.fotos && op.fotos(c) ? botao('ponte-fotos', 'Fotos ' + (oae ? 'da OAE' : cons ? 'do segmento' : 'do ponto'), ' data-p="' + esc(pid) + '"', 'small') : '') +
          botao('ponte-serv', 'Serviços nesta medição', ' data-p="' + esc(pid) + '" aria-pressed="' + segServ + '"', 'small') +
          (xs && xs.todas ? botao('ponte-xls', 'Baixar Excel ' + (segXls ? '▴' : '▾'), ' data-p="' + esc(pid) + '" aria-expanded="' + segXls + '"', 'small') : '') + '</div>';
        // v220: as duas planilhas (todas as medições dele, marcada; ou só a medição aberta, no formato simples)
        if (xs && xs.todas && segXls) pe += '<div class="md-xls" role="group" aria-label="Baixar Excel">' +
          botao('ponte-xls-ir', '<b>Todas as medições ' + (oae ? 'desta OAE' : cons ? 'deste segmento' : 'deste ponto') + '</b><small>' + esc(nMed(xs.meds) + ' · ' + xs.todas + (xs.todas === 1 ? ' serviço' : ' serviços') + ' · resumo, uma aba por medição, serviços × medições e lançamentos') + '</small>', ' data-p="' + esc(pid) + '" data-q="todas" data-n="' + esc(m.n) + '"', 'md-xls-op on') +
          botao('ponte-xls-ir', '<b>Só a ' + esc(m.n + 'ª') + ' medição</b><small>' + esc(xs.med ? xs.med + (xs.med === 1 ? ' serviço' : ' serviços') + ' · código, serviço, unidade e quantidade' : 'sem serviço localizado nesta medição') + '</small>', ' data-p="' + esc(pid) + '" data-q="med" data-n="' + esc(m.n) + '"' + (xs.med ? '' : ' disabled'), 'md-xls-op') + '</div>';
        if (segServ) {
          h += '<h4 class="md-painel-sv">Serviços nesta medição (' + esc(m.n + 'ª') + ')</h4>';
          var rows = ((an[pid] && an[pid].servicos) || []).map(function (s) { var qv = s.por && s.por[m.n]; return qv && (valor(qv[0]) || valor(qv[1])) ? { s: s, q: numero(qv[0]), v: valor(qv[1]) } : null; }).filter(Boolean)
            .sort(function (x, y) { return y.v - x.v; });
          h += rows.length ? '<div class="md-scroll" tabindex="0" role="region" aria-label="Serviços nesta medição"><table class="md-tabela md-tabela-p"><thead><tr><th scope="col">Serviço</th><th scope="col">Quantidade</th><th scope="col">Valor (PI)</th></tr></thead><tbody>' + rows.map(function (r) {
            var cod = servInfo(c, r.s).cod;
            return '<tr><td>' + esc((cod ? cod + ' · ' : '') + (r.s.nome || r.s.id || '')) + '</td><td class="md-num">' + (r.q == null ? '—' : fmtN(r.q) + ' ' + esc(op.unTxt(r.s.un))) + '</td><td class="md-num">' + dinheiro(r.v) + '</td></tr>';
          }).join('') + '</tbody></table></div>' : vazio('Sem serviços localizados nesta medição.');
        }
        return h + '</div><div class="md-painel-pe">' + pe + '</div></section>';
      }
    }
    function kmTxt(v, casas) { return v == null ? '—' : decimal(v, casas); }

    // ---------------- v220: Baixar Excel no painel da OAE, do segmento ou do ponto (pedido de 26/11/2026)
    // Código e nome completo: os da análise; no 424, que só tem o nome curto, os do cadastro do contrato (c.catServ, tirado
    // do relatório de controle financeiro do SIAC: { "nome curto": [código, nome completo, unidade] })
    function servInfo(c, s) {
      var cat = c && c.catServ && (c.catServ[s.nome] || (s.id && c.catServ[s.id])) || null;
      return { cod: String(s.cod || (cat && cat[0]) || '').trim(), nome: String((cat && cat[1]) || s.nome || s.id || ''), un: op.unTxt(s.un || (cat && cat[2]) || '') };
    }
    function temQv(s, n) { var qv = s.por && s.por[n]; return !!(qv && (valor(qv[0]) || valor(qv[1]))); }
    function xlsConta(c, d, pid, m) {
      var ss = ((d.an.pontes || {})[pid] || {}).servicos || [], meds = d.ms.filter(function (x) { return ss.some(function (s) { return temQv(s, x.n); }); }).length;
      return { meds: meds, todas: ss.filter(function (s) { return d.ms.some(function (x) { return temQv(s, x.n); }); }).length, med: ss.filter(function (s) { return temQv(s, m.n); }).length };
    }
    function semAcento(t) { return String(t || '').normalize('NFD').replace(/[̀-ͯ]/g, ''); }
    function slug(t) { return semAcento(t).replace(/[^A-Za-z0-9]+/g, '_').replace(/^_+|_+$/g, '').slice(0, 40); }
    function dois(n) { return ('0' + n).slice(-2); }
    function cmpTxt(a, b) { return a < b ? -1 : a > b ? 1 : 0; }
    function codXls(cod) { return /^\d{1,15}$/.test(cod) ? Number(cod) : cod || '—'; }
    function pontoXls(c, d, pid) {
      var p = op.pontos(c).filter(function (x) { return x.id === pid; })[0] || null, an = (d.an.pontes || {})[pid] || {};
      var nm = (p && (p.nome || p.codigo)) || an.nome || pid, ki = p ? numero(p.kmIni) : null, kf = p ? numero(p.kmFim) : null;
      if (ki == null) ki = kf; if (kf == null) kf = ki;
      var mp = kmMp(c, c.kmIni) != null, km = function (v) { return mp ? kmMp(c, v) : v; };
      var k = ki == null ? null : [Math.min(ki, kf), Math.max(ki, kf)];
      return { nome: nm, cod: p && p.codigo && p.codigo !== nm ? p.codigo : '', tipo: c.tipo === 'oae' ? 'OAE' : c.tipo === 'conserva' ? 'Segmento' : 'Ponto',
        kmR: mp ? 'km MP ' : 'km ', k: k ? [km(k[0]), km(k[1])] : null, ext: k && k[1] > k[0] ? (k[1] - k[0] < 1 ? Math.round((k[1] - k[0]) * 1000) + ' m' : decimal(k[1] - k[0], 1) + ' km') : '',
        servs: an.servicos || [], meses: an.meses || {} };
    }
    function arquivoXls(c, pt, fim) {
      var n = /(\d+)/.exec(nome(c));
      return [n ? 'CT' + n[1] : slug(nome(c)), slug(pt.cod).replace(/_/g, ''), slug(pt.nome), fim].filter(Boolean).join('_') + '.xlsx';
    }
    // só a medição aberta: Código | Serviço | Unidade | Quantidade, na ordem do código (como a tabela de referência)
    // v221: a mesma tabela vira uma aba por medição no "todas as medições" (pedido de 26/11/2026)
    function abaMed(P, c, pt, m, nomeAba) {
      var E = P.E, rows = pt.servs.filter(function (s) { return temQv(s, m.n); }).map(function (s) { return { i: servInfo(c, s), q: numero(s.por[m.n][0]) }; });
      if (!rows.length) return null;
      rows.sort(function (a, b) { return cmpTxt(a.i.cod || '￿', b.i.cod || '￿') || cmpTxt(a.i.nome, b.i.nome); });
      var tit = [nome(c), pt.tipo + ' ' + pt.nome + (pt.k ? ' (' + pt.kmR + decimal(pt.k[0], 3) + ')' : ''), m.n + 'ª medição', mesTxt(idx(m.ref))].join(' · ');
      var linhasX = [[{ v: tit, e: E.sTitulo }], [], ['Código', 'Serviço', 'Unidade', 'Quantidade'].map(function (t) { return { v: t, e: E.sCab }; })];
      rows.forEach(function (r) { linhasX.push([{ v: codXls(r.i.cod), e: E.sCentro }, { v: r.i.nome, e: E.sTxt }, { v: r.i.un, e: E.sCentro }, { v: r.q, e: E.sQtd }]); });
      return { nome: nomeAba, cols: [10, 62, 10, 14], linhas: linhasX, mesclar: ['A1:D1'] };
    }
    function xlsMed(P, c, d, pid, m) {
      var pt = pontoXls(c, d, pid), aba = abaMed(P, c, pt, m, pt.nome + ' ' + m.n + 'ª'), ref = String(m.ref || '').slice(0, 7);
      return aba ? { nome: arquivoXls(c, pt, m.n + 'a' + (ref ? '_' + ref : '')), abas: [aba] } : null;
    }
    // todas as medições dele: Resumo, uma aba por medição (v221), Serviços × medições e Lançamentos (os totais em fórmula, com o valor já calculado)
    function xlsTodas(P, c, d, pid) {
      var E = P.E, col = P.col, pt = pontoXls(c, d, pid), ordG = {}, rotG = {};
      (op.grupos(c) || []).forEach(function (g, i) { ordG[g.key] = i; rotG[g.key] = g.short || g.label || g.key; });
      var ms = d.ms.filter(function (m) { return pt.servs.some(function (s) { return temQv(s, m.n); }); });
      if (!ms.length) return null;
      var sv = pt.servs.filter(function (s) { return ms.some(function (m) { return temQv(s, m.n); }); }).map(function (s) {
        return { s: s, i: servInfo(c, s), o: ordG[s.g] == null ? 999 : ordG[s.g], gn: rotG[s.g] || 'Outros' };
      }).sort(function (a, b) { return a.o - b.o || cmpTxt(a.gn, b.gn) || cmpTxt(a.i.nome, b.i.nome); });
      function qv(x, n) { var r = x.s.por && x.s.por[n]; return r ? [numero(r[0]) || 0, valor(r[1])] : [0, 0]; }
      var LA = "'Lançamentos'!";
      // Lançamentos: uma linha por serviço em cada medição
      var lan = [['Medição', 'Competência', 'Etapa', 'Grupo', 'Código', 'Serviço', 'Un', 'Quantidade', 'Valor (PI)', 'Preço unitário (PI)', 'Processo SEI', 'Pagamento'].map(function (t) { return { v: t, e: E.cab }; })];
      var porMed = {}, total = 0;
      ms.forEach(function (m) {
        var x = sMed(d, m.n) || {}, pg = pagTxt(d, m) || '—';
        porMed[m.n] = 0;
        sv.forEach(function (it) {
          if (!temQv(it.s, m.n)) return;
          var a = qv(it, m.n), r = lan.length + 1;
          porMed[m.n] += a[1]; total += a[1];
          lan.push([{ v: Number(m.n), e: E.ordinal }, { v: mesTxt(idx(m.ref)), e: E.centro }, { v: m.etapa ? m.etapa + 'ª' : '', e: E.centro }, { v: it.gn, e: E.txt },
            { v: codXls(it.i.cod), e: E.centro }, { v: it.i.nome, e: E.txtQ }, { v: it.i.un, e: E.centro }, { v: a[0], e: E.qtd }, { v: a[1], e: E.rs },
            { f: 'IFERROR(I' + r + '/H' + r + ',0)', v: a[0] ? a[1] / a[0] : 0, e: E.rs }, { v: x.processo || '—', e: E.centro }, { v: pg, e: E.txt }]);
        });
      });
      var nl = lan.length;
      lan.push([{ e: E.tot }, { e: E.tot }, { e: E.tot }, { e: E.tot }, { e: E.tot }, { v: 'Total', e: E.totTxt }, { e: E.tot }, { e: E.tot }, { f: 'SUBTOTAL(9,I2:I' + nl + ')', v: total, e: E.totRs }, { e: E.tot }, { e: E.tot }, { e: E.tot }]);
      // Serviços × medições: grupos da vistoria, quantidade e valor em cada medição e o acumulado
      var mx = [[{ v: 'Quantidade e valor (PI) de cada serviço em cada medição', e: E.sTitulo }], [{ v: 'Traço = serviço não medido naquela medição.', e: E.sub }], []];
      var c1 = [{ v: 'Grupo', e: E.cab }, { v: 'Código', e: E.cab }, { v: 'Serviço', e: E.cab }, { v: 'Un', e: E.cab }], c2 = [{ e: E.cab }, { e: E.cab }, { e: E.cab }, { e: E.cab }], mes = ['A4:A5', 'B4:B5', 'C4:C5', 'D4:D5'];
      ms.concat([null]).forEach(function (m, j) {
        var cc = 4 + j * 2;
        c1.push({ v: m ? m.n + 'ª · ' + mesTxt(idx(m.ref)) : 'Acumulado', e: E.cab }, { e: E.cab });
        c2.push({ v: 'Qtd', e: E.cab }, { v: 'Valor', e: E.cab });
        mes.push(col(cc) + '4:' + col(cc + 1) + '4');
      });
      mx.push(c1, c2);
      var ultG = null, ncol = 4 + (ms.length + 1) * 2, ini = mx.length + 1;
      sv.forEach(function (it) {
        if (it.gn !== ultG) { ultG = it.gn; var g = [{ v: it.gn, e: E.grupo }]; for (var k = 1; k < ncol; k++) g.push({ e: E.grupo }); mx.push(g); }
        var r = mx.length + 1, l = [{ e: E.txt }, { v: codXls(it.i.cod), e: E.centro }, { v: it.i.nome, e: E.txtQ }, { v: it.i.un, e: E.centro }], sq = 0, sv2 = 0, fq = [], fv = [];
        ms.forEach(function (m, j) {
          var a = qv(it, m.n), cc = 4 + j * 2;
          sq += a[0]; sv2 += a[1]; fq.push(col(cc) + r); fv.push(col(cc + 1) + r);
          l.push({ v: a[0], e: E.qtd }, { v: a[1], e: E.rs });
        });
        l.push({ f: fq.join('+'), v: sq, e: E.qtdB }, { f: fv.join('+'), v: sv2, e: E.rsB });
        mx.push(l);
      });
      var fimM = mx.length, tl = [{ e: E.tot }, { e: E.tot }, { v: 'Total', e: E.totTxt }, { e: E.tot }];
      ms.concat([null]).forEach(function (m, j) {
        var cv = col(4 + j * 2 + 1);
        tl.push({ e: E.tot }, { f: 'SUM(' + cv + ini + ':' + cv + fimM + ')', v: m ? porMed[m.n] : total, e: E.totRs });
      });
      mx.push(tl);
      var cm = [18, 10, 56, 6];
      ms.concat([null]).forEach(function () { cm.push(10, 14); });
      // Resumo
      var hoje = new Date(), res = [[{ v: pt.tipo + ' ' + pt.nome + ' · serviços medidos', e: E.titulo }], [{ v: [nome(c), tipo(c)].join(' · '), e: E.sub }], []];
      [[pt.tipo, pt.nome + (pt.cod ? ' (' + pt.cod + ')' : '')], [pt.kmR + 'inicial', pt.k ? decimal(pt.k[0], 3) : '—'], [pt.kmR + 'final', pt.k ? decimal(pt.k[1], 3) : '—'],
        ['Extensão', pt.ext || '—'], ['Medições com serviço', nMed(ms.length) + ' de ' + d.ms.length], ['Valores', 'Preço inicial (PI), sem reajuste'],
        ['Fonte', 'Memória de cálculo das medições no VIA-230; processo e pagamento conforme a consulta ao SIAC'],
        ['Gerado em', dois(hoje.getDate()) + '/' + dois(hoje.getMonth() + 1) + '/' + hoje.getFullYear()]].forEach(function (x) { res.push([{ v: x[0], e: E.sub }, x[1]]); });
      res.push([]);
      res.push(['Medição', 'Competência', 'Etapa', 'Processo SEI', 'Pagamento', 'Valor (PI)', '% do acumulado'].map(function (t) { return { v: t, e: E.cab }; }));
      var r0 = res.length + 1, rt = r0 + ms.length, difs = [];
      ms.forEach(function (m) {
        var x = sMed(d, m.n) || {}, r = res.length + 1, vMes = valor(pt.meses[m.n]);
        if (Math.abs(vMes - porMed[m.n]) > 1) difs.push(m.n + 'ª: ' + dinheiro(vMes) + ' na análise, ' + dinheiro(porMed[m.n]) + ' nos serviços');
        res.push([{ v: Number(m.n), e: E.ordinal }, { v: mesTxt(idx(m.ref)), e: E.centro }, { v: m.etapa ? m.etapa + 'ª' : '', e: E.centro }, { v: x.processo || '—', e: E.centro },
          { v: pagTxt(d, m) || '—', e: E.txt }, { f: 'SUMIF(' + LA + '$A:$A,' + Number(m.n) + ',' + LA + '$I:$I)', v: porMed[m.n], e: E.rs },
          { f: 'IFERROR(F' + r + '/$F$' + rt + ',0)', v: total ? porMed[m.n] / total : 0, e: E.pct }]);
      });
      res.push([{ v: 'Acumulado', e: E.totTxt }, { e: E.tot }, { e: E.tot }, { e: E.tot }, { e: E.tot }, { f: 'SUM(F' + r0 + ':F' + (rt - 1) + ')', v: total, e: E.totRs }, { e: E.tot }]);
      res.push([]);
      res.push([{ v: 'Medição registra quantidade e valor; não comprova execução.', e: E.sub }]);
      if (difs.length) res.push([{ v: 'Valor da medição diferente da soma dos serviços (' + difs.join('; ') + ').', e: E.sub }]);
      return { nome: arquivoXls(c, pt, 'servicos_' + hoje.getFullYear() + '-' + dois(hoje.getMonth() + 1) + '-' + dois(hoje.getDate())), abas: [
        { nome: 'Resumo', cols: [24, 13, 8, 24, 26, 18, 15], linhas: res, paisagem: true },
      ].concat(ms.map(function (m) { return abaMed(P, c, pt, m, m.n + 'ª · ' + mesTxt(idx(m.ref)).replace('/', '-')); }).filter(Boolean), [
        { nome: 'Serviços × medições', cols: cm, linhas: mx, mesclar: mes, paisagem: true },
        { nome: 'Lançamentos', cols: [9, 12, 7, 20, 10, 60, 6, 12, 15, 17, 23, 22], linhas: lan, filtro: 'A1:L' + nl, paisagem: true }
      ]) };
    }
    var planilhaP = null;
    function comPlanilha() {
      if (window.Planilha) return Promise.resolve(window.Planilha);
      if (planilhaP) return planilhaP;
      planilhaP = new Promise(function (ok, no) {
        var s = document.createElement('script');
        s.src = 'planilha.js';
        s.onload = function () { if (window.Planilha) ok(window.Planilha); else no(new Error('gerador incompleto')); };
        s.onerror = function () { planilhaP = null; s.remove(); no(new Error('sem sinal para carregar o gerador')); };
        document.head.appendChild(s);
      });
      return planilhaP;
    }
    // v222: uma medição, todas as OAEs (segmentos, pontos): Resumo e uma aba por OAE com serviço nesta medição, na ordem do km
    function xlsMedTodas(P, c, d, m, sup) {
      var E = P.E, an = d.an.pontes || {}, ordem = op.pontos(c).map(function (p) { return p.id; });
      var pids = ordem.filter(function (id) { return an[id]; }).concat(Object.keys(an).filter(function (id) { return ordem.indexOf(id) < 0; }))
        .filter(function (id) { return (an[id].servicos || []).some(function (s) { return temQv(s, m.n); }); });
      if (!pids.length) return null;
      var rot = c.tipo === 'oae' ? 'OAE' : c.tipo === 'conserva' ? 'Segmento' : 'Ponto', abas = [], linhasR = [], tot = 0;
      linhasR.push([{ v: [nome(c), m.n + 'ª medição', mesTxt(idx(m.ref)), 'serviços por ' + (c.tipo === 'oae' ? 'OAE' : rot.toLowerCase())].join(' · '), e: E.sTitulo }], [{ v: tipo(c) + ' · valores em preço inicial (PI), sem reajuste', e: E.sub }], []);
      linhasR.push([rot, 'Código', 'km inicial', 'km final', 'Serviços', 'Valor (PI)', 'Aba'].map(function (t) { return { v: t, e: E.cab }; }));
      var r0 = linhasR.length + 1;
      pids.forEach(function (pid) {
        var pt = pontoXls(c, d, pid), nomeA = (pt.cod && pt.cod !== pt.nome ? pt.cod + ' ' : '') + pt.nome, aba = abaMed(P, c, pt, m, nomeA);
        abas.push(aba);
        var ss = pt.servs.filter(function (s) { return temQv(s, m.n); }), v = ss.reduce(function (a, s) { return a + valor(s.por[m.n][1]); }, 0);
        v = Math.round(v * 100) / 100; tot = Math.round((tot + v) * 100) / 100;
        linhasR.push([{ v: pt.nome, e: E.txt }, { v: pt.cod || '—', e: E.centro }, { v: pt.k ? decimal(pt.k[0], 3) : '—', e: E.centro }, { v: pt.k ? decimal(pt.k[1], 3) : '—', e: E.centro },
          { v: ss.length, e: E.centro }, { v: v, e: E.rs }, { v: '', e: E.centro, aba: aba }]);
      });
      var rt = linhasR.length;
      linhasR.push([{ v: 'Total ' + (c.tipo === 'oae' ? 'nas OAEs' : c.tipo === 'conserva' ? 'nos segmentos' : 'nos pontos'), e: E.totTxt }, { e: E.tot }, { e: E.tot }, { e: E.tot }, { e: E.tot }, { f: 'SUM(F' + r0 + ':F' + rt + ')', v: tot, e: E.totRs }, { e: E.tot }]);
      linhasR.push([]);
      var tm = valor(m.total);
      linhasR.push([{ v: 'Total da medição (PI)', e: E.sub }, null, null, null, null, { v: tm, e: E.rs }]);
      if (Math.abs(tm - tot) > 1) linhasR.push([{ v: 'Sem local (administração, mobilização, canteiro e o que a memória não localiza)', e: E.sub }, null, null, null, null, { f: 'F' + (rt + 3) + '-F' + (rt + 1), v: Math.round((tm - tot) * 100) / 100, e: E.rs }]);
      linhasR.push([{ v: 'Medição registra quantidade e valor; não comprova execução.', e: E.sub }]);
      var ref = String(m.ref || '').slice(0, 7), num = /(\d+)/.exec(nome(c));
      var acum = abaAcum(P, c, d, m);   // v315b: a aba do acumulado logo depois do resumo
      var r14 = c.tipo !== 'oae' && c.tipo !== 'conserva' && P.E.i2 != null ? abaRel14(P, c, d, m) : null;   // v317: a relação de serviços no texto do Produto 14E
      var todasAbas = [{ nome: 'Resumo', cols: [34, 10, 11, 11, 10, 17, 24], linhas: linhasR, paisagem: true }].concat(acum ? [acum] : [], r14 ? [r14] : [], abasProdutos(P, c, d, m, sup), abas);   // v319: as abas dos produtos antes das dos pontos
      comProduto(c, m, todasAbas);
      P.nomes(todasAbas);   // nomes finais das abas (sem repetir), para a coluna "Aba" do resumo
      linhasR.forEach(function (l) { l.forEach(function (x) { if (x && x.aba) { var lk = P.link(x.aba.nome); x.f = lk.f; x.v = lk.v; delete x.aba; } }); });
      return { nome: [num ? 'CT' + num[1] : slug(nome(c)), m.n + 'a' + (ref ? '_' + ref : ''), c.tipo === 'oae' ? 'OAEs' : c.tipo === 'conserva' ? 'segmentos' : 'pontos'].join('_') + '.xlsx', abas: todasAbas };
    }
    // v315b (pedido de 08/12/2026): a aba "Acumulado" no Excel da medição, em todos os contratos com planilha. Entram os itens
    // medidos na medição baixada, cada um com a quantidade dela e a soma da 1ª até ela (inclusive, na ordem das medições do
    // site); embaixo, separado, o que já tinha sido medido antes e não entrou nesta. Pontos críticos e OAEs: ponto (OAE) ×
    // serviço, com o valor (PI) como no resumo, e o total por serviço. Conservação: o contrato inteiro (v240), por serviço,
    // só a quantidade, como a aba da medição
    var XLS_ACUM = 'uma aba com o acumulado por serviço (todos os pontos somados), da 1ª medição até esta, e as abas dos produtos (informações administrativas, acompanhamento financeiro, Curva S, empenho, BDP, pluviometria, avaliações, check lists, equipe e textos do mês), cada uma com o produto no nome (P01, P02, P05, P07, P14)';
    function ateMed(d, m) {   // os números das medições da 1ª até m, inclusive, sem repetir
      var i = d.ms.indexOf(m), ns = [];
      (i < 0 ? [m] : d.ms.slice(0, i + 1)).forEach(function (x) { if (ns.indexOf(String(x.n)) < 0) ns.push(String(x.n)); });
      return ns;
    }
    function arrQ(q) { return Math.round(q * 1e6) / 1e6; }
    function arrV(v) { return Math.round(v * 100) / 100; }
    function tituloAcum(c, m) { return [nome(c), 'acumulado até a ' + m.n + 'ª medição (' + mesTxt(idx(m.ref)) + ')'].join(' · '); }
    function deAteTxt(m, ns) { return ns.length > 1 ? 'da ' + ns[0] + 'ª à ' + m.n + 'ª (' + nMed(ns.length) + ')' : 'só na ' + m.n + 'ª (a primeira com registro)'; }
    function abaAcum(P, c, d, m) {
      var E = P.E, ns = ateMed(d, m), an = d.an.pontes || {}, oae = c.tipo === 'oae', rot = oae ? 'OAE' : 'Ponto', rots = oae ? 'OAEs' : 'pontos';
      var ordem = op.pontos(c).map(function (p) { return p.id; });
      var pids = ordem.filter(function (id) { return an[id]; }).concat(Object.keys(an).filter(function (id) { return ordem.indexOf(id) < 0; }));
      var agora = [], antes = [], comAlgo = {};
      pids.forEach(function (pid, ip) {
        var pt = pontoXls(c, d, pid);
        pt.servs.forEach(function (s) {
          var q = 0, v = 0, tem = false;
          ns.forEach(function (n) { var qv = s.por && s.por[n]; if (qv && (valor(qv[0]) || valor(qv[1]))) { tem = true; q += valor(qv[0]); v += valor(qv[1]); } });
          if (!tem) return;
          comAlgo[pid] = 1;
          var ja = temQv(s, m.n), qm = ja ? s.por[m.n] : null;
          (ja ? agora : antes).push({ ip: ip, pt: pt, i: servInfo(c, s), qm: ja ? valor(qm[0]) : 0, vm: ja ? valor(qm[1]) : 0, qa: arrQ(q), va: arrV(v) });
        });
      });
      if (!agora.length) return null;
      var ord = function (a, b) { return a.ip - b.ip || cmpTxt(a.i.cod || '￿', b.i.cod || '￿') || cmpTxt(a.i.nome, b.i.nome); };
      agora.sort(ord); antes.sort(ord);
      // v324 (pedido de 08/12/2026): a aba fica só com o total por serviço, somando todos os pontos (sem a lista ponto × serviço).
      // Entram os serviços medidos da 1ª até esta, também os que não tiveram nada nesta (com zero na coluna do mês), como na 14E
      var nm = m.n + 'ª', porS = {}, lsS = [];
      var semNota = function (t) { return String(t || '').replace(/\s*\([^()]*\)\s*$/, ''); };   // "(pedra do enrocamento)": nota do site no ponto, o item da planilha é um só
      agora.concat(antes).forEach(function (r) {
        var k = [semNota(r.i.nome).toUpperCase().replace(/["“”]/g, '').replace(/\s+/g, ' ').trim(), String(r.i.un || '').toLowerCase()].join('|'), x = porS[k];
        if (!x) { x = porS[k] = { i: { cod: r.i.cod, nome: semNota(r.i.nome), un: r.i.un }, pts: [], qm: 0, qa: 0, vm: 0, va: 0 }; lsS.push(x); }
        if (x.pts.indexOf(r.pt.nome) < 0) x.pts.push(r.pt.nome);
        x.qm += r.qm; x.qa += r.qa; x.vm += r.vm; x.va += r.va;
      });
      lsS.sort(function (a, b) { return (b.qm ? 1 : 0) - (a.qm ? 1 : 0) || cmpTxt(a.i.cod || '￿', b.i.cod || '￿') || cmpTxt(a.i.nome, b.i.nome); });
      var L = [[{ v: tituloAcum(c, m), e: E.sTitulo }],
        [{ v: tipo(c) + ' · total por serviço, somando ' + (oae ? 'todas as OAEs' : 'todos os pontos') + ': quantidade e valor (PI, sem reajuste) nesta medição e somados ' + deAteTxt(m, ns), e: E.sub }], []];
      L.push(['Código', 'Serviço', 'Un', 'Nº de ' + rots, 'Qtd na ' + nm, 'Qtd acumulada', 'Valor (PI) na ' + nm, 'Valor (PI) acumulado'].map(function (t) { return { v: t, e: E.cab }; }));
      var r0 = L.length + 1, tm = 0, ta = 0;
      lsS.forEach(function (x) {
        tm += x.vm; ta += x.va;
        L.push([{ v: codXls(x.i.cod), e: E.centro }, { v: x.i.nome, e: E.txtQ }, { v: x.i.un, e: E.centro }, { v: x.pts.length, e: E.centro },
          { v: arrQ(x.qm), e: E.qtd }, { v: arrQ(x.qa), e: E.qtdB }, { v: arrV(x.vm), e: E.rs }, { v: arrV(x.va), e: E.rsB }]);
      });
      var r1 = L.length;
      L.push([{ v: oae ? 'Total nas OAEs' : 'Total nos pontos', e: E.totTxt }, { e: E.tot }, { e: E.tot }, { e: E.tot }, { e: E.tot }, { e: E.tot },
        { f: 'SUBTOTAL(9,G' + r0 + ':G' + r1 + ')', v: arrV(tm), e: E.totRs }, { f: 'SUBTOTAL(9,H' + r0 + ':H' + r1 + ')', v: arrV(ta), e: E.totRs }]);
      L.push([]);
      var semNada = ordem.filter(function (id) { return !comAlgo[id]; }).length;
      if (semNada) L.push([{ v: (semNada === 1 ? '1 ' + rot.toLowerCase() + ' do contrato não tem serviço medido ' : semNada + ' ' + rots + ' do contrato não têm serviço medido ') + deAteTxt(m, ns).replace(/ \(.*\)$/, '') + '.', e: E.sub }]);
      L.push([{ v: 'Fora daqui ficam administração local, mobilização e canteiro, que a memória não localiza em ' + (oae ? 'OAE' : 'ponto') + (oae ? ' (estão no total da medição).' : ' (estão na aba ' + nomeAba14(c, m) + ' e no total da medição).'), e: E.sub }]);
      L.push([{ v: 'Medição registra quantidade e valor; não comprova execução.', e: E.sub }]);
      return { nome: 'Acumulado', cols: [10, 62, 6, 10, 14, 15, 16, 18], linhas: L, filtro: 'A' + (r0 - 1) + ':H' + r1, paisagem: true };
    }
    // v317 (pedido de 08/12/2026): "6. SERVIÇOS EXECUTADOS" do Produto 14E em texto, pronto para colar no Word: identificação,
    // grupos de serviço da medição, orçamento inicial e, para cada serviço já medido até ela (na ordem da planilha do contrato),
    // o acumulado até o mês anterior, o do mês e o acumulado até o mês, com a unidade
    var MESES_G = ['JANEIRO', 'FEVEREIRO', 'MARÇO', 'ABRIL', 'MAIO', 'JUNHO', 'JULHO', 'AGOSTO', 'SETEMBRO', 'OUTUBRO', 'NOVEMBRO', 'DEZEMBRO'];
    function qTxt(v) { var n = Math.round(valor(v) * 1000) / 1000; return n.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 3 }); }
    function servAteMed(c, d, m) {   // v428: o nome servAte é também a medição escolhida no Andamento por serviço (v331), que apagava esta função
      var ns = ateMed(d, m), cs = consol(d.an), ord = {}, ix = {}, ls = [];
      (cs ? cs.servicos : []).forEach(function (s, i) { var k = String(s.id || s.cod); if (ord[k] == null) ord[k] = i; });
      // v323: o serviço entra uma vez só, somando todas as linhas da planilha com o mesmo nome e unidade (no 315 a planilha tem
      // as linhas de cada ponto e o mesmo serviço aparece em vários pontos e grupos); os grupos viram o tipo (sem "PONTO 01 - KM ...")
      var chave = function (r) { var i = servInfo(c, r.s); return [String(i.nome || '').toUpperCase().replace(/["“”]/g, '').replace(/\s+/g, ' ').trim(), String(i.un || '').toLowerCase().replace(/[³3]$/, '3').replace(/[²2]$/, '2')].join('|'); };
      ns.forEach(function (n) {
        linhas(d, n).rows.forEach(function (r) {
          if (r.semPonte || !(valor(r.q) || valor(r.v))) return;
          var k = chave(r), x = ix[k], o = ord[r.id] != null ? ord[r.id] : 1e6 + ls.length;
          if (!x) { x = ix[k] = { id: r.id, s: r.s, ant: 0, mes: 0, o: o, gs: [] }; ls.push(x); }
          if (o < x.o) x.o = o;
          var g = r.s.grupo ? grupoTipo(r.s.grupo) : '';
          if (String(n) === String(m.n)) { x.mes += valor(r.q); if (g && valor(r.q) && x.gs.indexOf(g) < 0) x.gs.push(g); } else x.ant += valor(r.q);
        });
      });
      ls.sort(function (a, b) { return a.o - b.o; });
      ls.forEach(function (x) { x.i = servInfo(c, x.s); x.g = x.gs[0] || (x.s.grupo ? grupoTipo(x.s.grupo) : ''); });
      return ls;
    }
    function abaRel14(P, c, d, m) {
      var E = P.E, ls = servAteMed(c, d, m);
      if (!ls.some(function (x) { return x.mes; })) return null;
      var sm = sMed(d, m.n) || {}, fx = (d.an.siac && d.an.siac.ficha) || {}, L = [];
      var pz = (Array.isArray(c.prazos) ? c.prazos : []).filter(function (x) { return x && x.sit === 'conf' && x.data; });
      var ini = (pz.filter(function (x) { return !x.fim && /in[ií]cio/i.test(x.rotulo || ''); })[0] || {}).data || (sMed(d, d.ms[0] && d.ms[0].n) || {}).inicio || '';
      var fe = pz.filter(function (x) { return x.fim === 'exec' || x.fim === 'ambos'; }).map(function (x) { return x; }).pop() || null;
      var dd = fe && /(\d+)\s*dias/.exec(fe.nota || ''), dias = dd ? Number(dd[1]) : null;
      if (dias == null && ini && (fe || fx.termino_execucao)) { var t0 = Date.parse(String(ini).slice(0, 10)), t1 = Date.parse(String(fe ? fe.data : fx.termino_execucao).slice(0, 10)); if (isFinite(t0) && isFinite(t1)) dias = Math.round((t1 - t0) / 864e5) + 1; }
      var pi0 = numero(fx.pi_inicial);
      if (pi0 == null) (Array.isArray(c.valores) ? c.valores : []).forEach(function (x) { if (pi0 == null && x && typeof x.valor === 'number' && /PI\s*inicial/i.test(x.rotulo || '')) pi0 = x.valor; });
      var ki = numero(c.kmIniContrato != null ? c.kmIniContrato : c.kmIni), kf = numero(c.kmFimContrato != null ? c.kmFimContrato : c.kmFim);
      var ref = /^(\d{4})-(\d{2})/.exec(String(m.ref || '')), mesG = ref ? MESES_G[Number(ref[2]) - 1] + '/' + ref[1] : '';
      var t = function (v, e) { L.push([{ v: v, e: e }]); }, it = function (v) { t('•  ' + v, E.i1); }, sub = function (v) { t('o  ' + v, E.i2); };
      t('6.  SERVIÇOS EXECUTADOS', E.n1); t('6.1  RESUMO DOS SERVIÇOS EXECUTADOS', E.n1);
      t('6.1.1  IDENTIFICAÇÃO DO PROJETO', E.n1);
      it('Título: Serviços de Solução dos Pontos Localizados – BR-230/PA' + (ki != null && kf != null ? ' (Km ' + decimal(Math.min(ki, kf), 2) + ' ao ' + decimal(Math.max(ki, kf), 2) + ')' : ''));
      it('Contrato: ' + String(c.numero || nome(c)).replace(/^CT\s*/i, '') + '.');
      it('Contratada: ' + String(c.executora || '').toUpperCase());
      it('Início dos serviços: ' + (ini ? dataTxt(String(ini).slice(0, 10)) : '—'));
      it('Medição: ' + m.n + 'ª MP - ' + mesG + '.');
      it('Período líquido: ' + (sm.inicio && sm.fim ? dataTxt(sm.inicio) + ' a ' + dataTxt(sm.fim) : '—') + '.');
      t('6.1.2  SERVIÇOS EXECUTADOS POR PONTO LOCALIZADO', E.n1);
      var gs = [];
      ls.forEach(function (x) { if (x.mes) x.gs.forEach(function (g) { if (gs.indexOf(g) < 0) gs.push(g); }); });
      var tc = function (g) { return String(g).toLowerCase().split(' ').map(function (w, i) { return i && /^(de|da|do|das|dos|e|em|a|o|com)$/.test(w) ? w : w.replace(/^./, function (l) { return l.toUpperCase(); }); }).join(' '); };
      if (gs.length) gs.forEach(function (g) { it(tc(g) + ';'); }); else it('—');
      t('6.1.3  ORÇAMENTO FÍSICO-FINANCEIRO', E.n1);
      it('Planejamento Inicial');
      sub('Orçamento de ' + (pi0 != null ? dinheiro(pi0) : '—') + ';');
      sub('Prazo de Execução: ' + (dias != null ? dias + ' dias' : '—') + '.');
      t('6.1.4  QUANTITATIVOS EXECUTADOS', E.n1);
      ls.forEach(function (x) {
        var u = x.i.un ? ' ' + String(x.i.un).replace(/^m3$/i, 'm³').replace(/^m2$/i, 'm²') : '';   // como no Produto 14E
        it(String(x.i.nome).toUpperCase().replace(/^"(.*)"$/, '$1'));
        sub('Acumulado até o mês anterior: ' + qTxt(x.ant) + u);
        sub('No mês: ' + qTxt(x.mes) + u);
        sub('Acumulado até o mês: ' + qTxt(x.ant + x.mes) + u);
      });
      L.push([]);
      t('Feito pelo site com as medições carregadas: serviços medidos da 1ª até a ' + m.n + 'ª, na ordem da planilha do contrato. Medição registra quantidade; não comprova execução.', E.sub);
      return { nome: 'Serviços', cols: [110], linhas: L };
    }
    // ---------------- v319 (pedido de 08/12/2026): as abas dos nossos produtos no Excel da medição, no padrão dos relatórios
    // enviados ao SEI: Informações administrativas (P01), Acompanhamento financeiro contratual e Curva S (P01/P02, previsto =
    // PI ÷ prazo, como na 46ª), Empenho (P01), BDP (seis últimas, Volume 1) e Pluviometria (P02, P05 e P14, do SIAC). Tudo até a
    // medição baixada. Cada aba só entra se o site tiver o dado.
    function fichaV(c, k) { var h = c && c.ficha && c.ficha[k]; return Array.isArray(h) && h.length ? h[h.length - 1].v : ''; }
    function tituloCt(c) {
      var t = fichaV(c, 'tabTit') || (window.SUP_TAB_TIT || {})[c.id];
      return t || ('CONSTRUÇÃO - ' + (c.lote || 'LOTE ÚNICO') + ' - DNIT/PA - ' + (c.executora || '') + ' - CONTRATO ' + String(c.numero || nome(c)).replace(/^CT\s*/i, '')).toUpperCase();
    }
    function prazoCt(c, tipo) {
      var r = '';
      (Array.isArray(c.prazos) ? c.prazos : []).forEach(function (x) {
        if (!x || x.sit !== 'conf' || !x.data) return;
        if (tipo === 'ini' && !x.fim && /in[ií]cio/i.test(x.rotulo || '')) r = r || x.data;
        if (tipo === 'exec' && (x.fim === 'exec' || x.fim === 'ambos')) r = x.data;
        if (tipo === 'vig' && (x.fim === 'vig' || x.fim === 'ambos')) r = x.data;
      });
      return r;
    }
    function piCt(c, d) {
      var r = null, fx = (d.an.siac && d.an.siac.ficha) || {};
      (Array.isArray(c.valores) ? c.valores : []).forEach(function (x) { if (x && x.sit === 'conf' && typeof x.valor === 'number' && /^PI(\s|$)/i.test(String(x.rotulo || '').trim()) && !/reajuste/i.test(x.rotulo)) r = x.valor; });
      return r != null ? r : numero(fx.pi_vigente);
    }
    function numBr(t) { var s = String(t == null ? '' : t).trim().replace(/R\$|\s/g, '').replace(/\./g, '').replace(',', '.'); var n = Number(s); return s && isFinite(n) ? n : null; }
    // o previsto igual ao da tela "Previsto e realizado" (v314): PI ÷ prazo em meses, ou os da ficha (prevPi, prevMeses)
    function prevCt(c, d) {
      var ms0 = sMed(d, d.ms[0] && d.ms[0].n) || {}, fx = (d.an.siac && d.an.siac.ficha) || {};
      var ini = prazoCt(c, 'ini') || ms0.inicio || '', fim = prazoCt(c, 'exec') || fx.termino_execucao || '';
      var t0 = Date.parse(String(ini).slice(0, 10)), t1 = Date.parse(String(fim).slice(0, 10)), mS = isFinite(t0) && isFinite(t1) && t1 > t0 ? Math.max(1, Math.round(((t1 - t0) / 864e5 + 1) / 30.4375)) : 0;   // v343: dias com o último, como na tela
      var pi = numBr(fichaV(c, 'prevPi')) || piCt(c, d), me = numBr(fichaV(c, 'prevMeses')) || mS;
      return { ini: ini, fim: fim, pi: pi, m: me, mensal: pi && me ? Math.round(pi / me * 100) / 100 : null };
    }
    function finLinhas(c, d, m) {
      var p = prevCt(c, d), ate = d.ms.indexOf(m), acP = 0, acE = 0, acR = 0, acT = 0, r2 = function (v) { return Math.round(v * 100) / 100; };
      var ls = (ate < 0 ? d.ms : d.ms.slice(0, ate + 1)).map(function (x, i) {
        var s = sMed(d, x.n) || {}, e = numero(s.pi) != null ? numero(s.pi) : valor(x.total), rj = valor(s.reaj), tot = numero(s.total) != null ? numero(s.total) : e + rj;
        var aj = r2(tot - e - rj), prev = p.mensal != null && i < p.m ? p.mensal : 0, t = r2(e + rj + aj);
        acP = r2(acP + prev); acE = r2(acE + e); acR = r2(acR + rj + aj); acT = r2(acT + t);
        return { n: x.n, ref: String(x.ref || s.inicio || '').slice(0, 7), prev: prev, acP: acP, e: e, acE: acE, rj: rj, aj: aj, acR: acR, t: t, acT: acT, s: s };
      });
      return { p: p, ls: ls };
    }
    function mesCurto(ref) { var x = /^(\d{4})-(\d{2})/.exec(ref || ''); return x ? meses[Number(x[2]) - 1] + '/' + x[1].slice(2) : ''; }
    function faixaXls(E, t, n, e) { var l = [{ v: t, e: e }], k; for (k = 1; k < n; k++) l.push({ e: e }); return l; }
    // v320 (08/12/2026): cada quadro copia o do produto enviado ao SEI (46ª, maio/26): Informações administrativas como a Tabela 3 do
    // P01 (faixas azuis, rótulos em cinza), financeiro como a Tabela 4 do P01 e a 17 do P02, empenho como a Tabela 5 do P01, BDP como o
    // quadro do P01, Curva S como a do P02 (previsto azul, realizado vermelho, "Prazos e tendências") e pluviometria como o formulário
    // do DNIT que vai no P02 (cabeçalho do ministério, dados do contrato, DIA × manhã/tarde/noite e a convenção). Tudo com borda preta.
    function abaAdm(P, c, d, m) {
      var E = P.E, fx = (d.an.siac && d.an.siac.ficha) || {}, s = sMed(d, m.n) || {}, L = [], mg = [], R = function () { return L.length; };
      var dt = function (iso) { return iso ? dataTxt(String(iso).slice(0, 10)) : '—'; }, dtF = function (v) { var b = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec(String(v).trim()); return b ? dt(b[3] + '-' + b[2].padStart(2, '0') + '-' + b[1].padStart(2, '0')) : String(v); }, vz = function (v) { return v == null || v === '' ? '—' : v; };
      var band = function (t) { L.push(faixaXls(E, t, 6, E.az)); mg.push('A' + R() + ':F' + R()); };
      var largo = function (a, b) { L.push([{ v: a, e: E.bc }, { v: vz(b), e: E.bT }, { e: E.bT }, { e: E.bT }, { e: E.bT }, { e: E.bT }]); mg.push('B' + R() + ':F' + R()); };
      var ki = numero(c.kmIniContrato != null ? c.kmIniContrato : c.kmIni), kf = numero(c.kmFimContrato != null ? c.kmFimContrato : c.kmFim);
      var ext = numero(c.extensaoContrato) != null ? numero(c.extensaoContrato) : ki != null && kf != null ? Math.abs(kf - ki) : null;
      band('Informações Administrativas');
      L.push([{ v: 'Processo Nº', e: E.bc }, { v: vz(fichaV(c, 'processo') || (d.an.siac && d.an.siac.processo_base) || ''), e: E.b }, { e: E.b }, { v: 'Mês do Relatório', e: E.bc }, { v: mesCurto(m.ref), e: E.b }, { e: E.b }]);
      mg.push('B' + R() + ':C' + R(), 'E' + R() + ':F' + R());
      band('Dados da Executora');
      L.push([{ v: 'Contrato', e: E.bc }, { v: String(c.numero || nome(c)).replace(/^CT\s*/i, ''), e: E.b }, { v: 'Empresa', e: E.bc }, { v: String(c.executora || '—').toUpperCase(), e: E.b }, { v: 'Data de início', e: E.bc }, { v: dt(prazoCt(c, 'ini')), e: E.b }]);
      largo('Objeto', c.objeto || tipo(c));
      L.push(['Início Vigência', 'Término Vigência', '', 'Início Serviços', 'Término Serviços', ''].map(function (t) { return { v: t, e: E.bc }; }));
      mg.push('B' + R() + ':C' + R(), 'E' + R() + ':F' + R());
      L.push([{ v: fichaV(c, 'iniVig') ? dtF(fichaV(c, 'iniVig')) : dt(prazoCt(c, 'ini')), e: E.b }, { v: dt(prazoCt(c, 'vig') || fx.termino_vigencia), e: E.b }, { e: E.b }, { v: dt(prazoCt(c, 'ini')), e: E.b }, { v: dt(prazoCt(c, 'exec') || fx.termino_execucao), e: E.b }, { e: E.b }]);
      mg.push('B' + R() + ':C' + R(), 'E' + R() + ':F' + R());
      largo('Rodovias', 'BR-230/PA');
      largo('Trecho', ki != null && kf != null ? 'km ' + decimal(Math.min(ki, kf), 2) + ' ao km ' + decimal(Math.max(ki, kf), 2) : '');
      largo('Extensão', ext != null ? decimal(ext, 2) + ' Km' : '');
      largo('Fiscal do Contrato', fichaV(c, 'fiscal'));
      L.push(['Data Base', 'Valor PI+Aditivo', '', 'Valor Reajuste', '(PI+R)', ''].map(function (t) { return { v: t, e: E.bc }; }));
      mg.push('B' + R() + ':C' + R(), 'E' + R() + ':F' + R());
      L.push([{ v: vz(fichaV(c, 'dataBase')), e: E.b }, { v: numero(fx.pi_vigente), e: E.bRs }, { e: E.b }, { v: numero(fx.total_reajuste), e: E.bRs }, { v: numero(fx.total_pi_r), e: E.bRs }, { e: E.b }]);
      mg.push('B' + R() + ':C' + R(), 'E' + R() + ':F' + R());
      L.push([{ v: 'Última Medição', e: E.bc }, { v: 'Número', e: E.bc }, { e: E.bc }, { v: 'Mês/Ano', e: E.bc }, { v: 'Medição Valor (PI+R)', e: E.bc }, { e: E.bc }]);
      var r1 = R();
      L.push([{ e: E.bc }, { v: m.n, e: E.b }, { e: E.b }, { v: mesCurto(m.ref), e: E.b }, { v: numero(s.total) != null ? numero(s.total) : valor(m.total), e: E.bRs }, { e: E.b }]);
      mg.push('A' + r1 + ':A' + R(), 'B' + r1 + ':C' + r1, 'E' + r1 + ':F' + r1, 'B' + R() + ':C' + R(), 'E' + R() + ':F' + R());
      L.push([]);
      L.push([{ v: 'Observação: Estas são as informações disponíveis no SIAC até fechamento do presente relatório.', e: E.txt }]);
      return { nome: 'Informações adm.', cols: [20, 18, 18, 22, 18, 18], linhas: L, mesclar: mg };
    }
    function abaFin(P, c, d, m, fl) {
      var E = P.E, ls = fl.ls, pi = c.id === 'ct-393' ? '(PREÇO INICIAL)' : '(PI)';
      var L = [faixaXls(E, tituloCt(c), 11, E.cz), faixaXls(E, 'ACOMPANHAMENTO FINANCEIRO CONTRATUAL', 11, E.czE)];
      L.push([{ v: 'MEDIÇÃO Nº', e: E.czE }, { v: 'PERÍODO', e: E.czE }, { v: 'VALORES PREVISTOS ' + pi, e: E.czE }, { e: E.czE }, { v: 'VALORES EXECUTADOS ' + pi, e: E.czE }, { e: E.czE }, { v: 'REAJUSTAMENTO', e: E.czE }, { e: E.czE }, { e: E.czE }, { v: 'TOTAL', e: E.czE }, { v: 'TOTAL ACUMULADO', e: E.czE }]);
      L.push([{ e: E.czE }, { e: E.czE }].concat(['PREVISTO', 'PREVISTO ACUMULADO', 'EXECUTADO', 'EXECUTADO ACUMULADO', 'MÊS', 'AJUSTE CONTRATUAL', 'ACUMULADO'].map(function (t) { return { v: t, e: E.czE }; }), [{ e: E.czE }, { e: E.czE }]));
      ls.forEach(function (x) {
        L.push([{ v: x.n, e: E.b }, { v: mesCurto(x.ref), e: E.b }, { v: x.prev, e: E.bRs }, { v: x.acP, e: E.bRs }, { v: x.e, e: E.bRs }, { v: x.acE, e: E.bRs }, { v: x.rj, e: E.bRs }, { v: x.aj, e: E.bRs }, { v: x.acR, e: E.bRs }, { v: x.t, e: E.bRs }, { v: x.acT, e: E.bRs }]);
      });
      L.push([]);
      L.push([{ v: 'Observação: Estas são as informações disponíveis no SIAC até fechamento do presente relatório.', e: E.txt }]);
      L.push([{ v: 'Previsto do mês = PI ' + (fl.p.pi ? dinheiro(fl.p.pi) : '—') + ' ÷ ' + (fl.p.m || '—') + ' meses (como na tela "Previsto e realizado"). Executado, reajuste e ajuste: SIAC.', e: E.sub }]);
      return { nome: 'Acomp. financeiro', cols: [10, 9, 16, 18, 16, 19, 15, 14, 16, 16, 18], linhas: L, paisagem: true,
        mesclar: ['A1:K1', 'A2:K2', 'A3:A4', 'B3:B4', 'C3:D3', 'E3:F3', 'G3:I3', 'J3:J4', 'K3:K4'] };
    }
    // a Curva S do P02: "Curva de faturamento acumulado", previsto (azul) até o fim do prazo e realizado (vermelho) até a medição
    function abaCurva(P, c, d, m, fl) {
      var E = P.E, p = fl.p, ls = fl.ls, n = Math.max(p.m || 0, ls.length), L = [], k;
      // os meses depois da última medição seguem dela, um a um (sem medição, conta do início do prazo)
      var ul = ls.length && /^(\d{4})-(\d{2})/.exec(ls[ls.length - 1].ref), x0 = /^(\d{4})-(\d{2})/.exec(p.ini || ''), refDe = function (i) {
        if (ls[i]) return ls[i].ref; var b = ul || x0, t; if (!b) return '';
        t = Number(b[1]) * 12 + Number(b[2]) - 1 + (ul ? i - ls.length + 1 : i); return Math.floor(t / 12) + '-' + ('0' + (t % 12 + 1)).slice(-2); };
      L.push(faixaXls(E, tituloCt(c), 8, E.cz)); L.push(faixaXls(E, 'CURVA DE FATURAMENTO ACUMULADO (PI)', 8, E.czE));
      L.push(['MÊS', 'MEDIÇÃO', 'PREVISTO NO MÊS', 'PREVISTO ACUMULADO', 'REALIZADO NO MÊS', 'REALIZADO ACUMULADO', '% PREVISTO ACUM.', '% REALIZADO ACUM.'].map(function (t) { return { v: t, e: E.czE }; }));
      var r0 = L.length + 1, ac = 0;
      for (k = 0; k < n; k++) {
        var x = ls[k], pv = p.mensal != null && k < p.m ? p.mensal : 0; ac = Math.round((ac + pv) * 100) / 100;
        L.push([{ v: mesCurto(refDe(k)), e: E.b }, { v: x ? x.n : '', e: E.b }, { v: pv, e: E.bRs }, { v: ac, e: E.bRs }, x ? { v: x.e, e: E.bRs } : { v: '', e: E.b }, x ? { v: x.acE, e: E.bRs } : { v: '', e: E.b },
          { v: p.pi ? ac / p.pi : 0, e: E.bPct }, x && p.pi ? { v: x.acE / p.pi, e: E.bPct } : { v: '', e: E.b }]);
      }
      var r1 = L.length, ini = p.ini ? String(p.ini).slice(0, 10) : '', fim = p.fim ? String(p.fim).slice(0, 10) : '', t0 = Date.parse(ini), t1 = Date.parse(fim);
      L.push([]);
      L.push([{ v: 'PRAZOS E TENDÊNCIAS', e: E.czE }, { e: E.czE }]);
      var rp = L.length;
      L.push([{ v: 'DATA DE INÍCIO', e: E.bT }, { v: ini ? dataTxt(ini) : '—', e: E.b }]);
      L.push([{ v: 'DATA DE TÉRMINO', e: E.bT }, { v: fim ? dataTxt(fim) : '—', e: E.b }]);
      L.push([{ v: 'PRAZO', e: E.bT }, { v: isFinite(t0) && isFinite(t1) && t1 > t0 ? (Math.round((t1 - t0) / 864e5) + 1) + ' DIAS' : '—', e: E.b }]);
      L.push([]);
      L.push([{ v: 'Observação: Estas são as informações disponíveis no SIAC até fechamento do presente relatório.', e: E.txt }]);
      L.push([{ v: 'Previsto: PI ÷ prazo em meses, até o fim do prazo. Realizado: SIAC, da 1ª até a ' + m.n + 'ª medição.', e: E.sub }]);
      var nl = Math.max(1, Math.min(r1, r0 - 1 + ls.length));
      return { nome: 'Curva S', cols: [16, 10, 17, 19, 17, 20, 15, 16], linhas: L, mesclar: ['A1:H1', 'A2:H2', 'A' + rp + ':B' + rp],
        graficos: n ? [{ titulo: 'CURVA DE FATURAMENTO ACUMULADO', tipo: 'linha', categorias: 'A' + r0 + ':A' + r1,
          series: [{ nome: 'PREVISTO', ref: 'D' + r0 + ':D' + r1, cor: '4472C4' }, { nome: 'REALIZADO', ref: 'F' + r0 + ':F' + nl, cor: 'C0504D' }],
          de: { col: 9, lin: 2 }, ate: { col: 21, lin: 26 }, eixoY: 'R$ #,##0' }] : [] };
    }
    // Tabela 5 do P01: as notas de empenho com UG, número e valores, e o total. O SIAC lido pelo site traz o total e só as notas com saldo
    function abaEmp(P, c, d) {
      var E = P.E, e = d.an.siac && d.an.siac.empenho;
      if (!e) return null;
      var L = [faixaXls(E, tituloCt(c), 6, E.czC), faixaXls(E, 'ACOMPANHAMENTO EMPENHO CONTRATUAL', 6, E.czC)];
      L.push(['UnidadeGestora', 'Número doDocumento', 'Valor doEmpenho', 'ValorAjustes', 'ValorConsumido', 'Saldo'].map(function (t) { return { v: t, e: E.bc }; }));
      // v367: com a lista inteira das notas do SIAC (empenho.linhas), cada nota sai com valor, ajustes, consumido e saldo; sem ela, só as notas com saldo
      var lin = Array.isArray(e.linhas) && e.linhas.length ? e.linhas : null;
      if (lin) lin.forEach(function (x) { L.push([{ v: x.ug || '393003', e: E.b }, { v: x.ne || '', e: E.b }, { v: numero(x.valor), e: E.bRs }, { v: numero(x.ajustes), e: E.bRs }, { v: numero(x.consumido), e: E.bRs }, { v: numero(x.saldo), e: E.bRs }]); });
      else (Array.isArray(e.notas) ? e.notas : []).forEach(function (x) { L.push([{ v: '393003', e: E.b }, { v: x.ne || '', e: E.b }, { v: '—', e: E.b }, { v: '—', e: E.b }, { v: '—', e: E.b }, { v: numero(x.saldo), e: E.bRs }]); });
      var rt = L.length + 1;
      L.push([{ v: 'TOTAL', e: E.czC }, { e: E.czC }, { v: numero(e.empenhado), e: E.czRs }, { v: numero(e.ajustes), e: E.czRs }, { v: numero(e.consumido), e: E.czRs }, { v: numero(e.saldo), e: E.czRs }]);
      L.push([]);
      L.push([{ v: 'Observação: Estas são as informações disponíveis no SIAC até fechamento do presente relatório.', e: E.txt }]);
      var dl = lin ? (e.linhas_consulta || e.consulta) : null;
      if (lin) L.push([{ v: 'Notas de empenho do contrato no SIAC' + (dl ? ', lidas em ' + dataTxt(String(dl).slice(0, 10)) : '') + '.', e: E.sub }]);
      else L.push([{ v: 'O site lê do SIAC o total e as notas que ainda têm saldo' + (e.atualizado ? ' (atualizado em ' + dataTxt(String(e.atualizado).slice(0, 10)) + ')' : '') + '; as notas já zeradas não aparecem nas linhas, mas estão no total.', e: E.sub }]);
      return { nome: 'Empenho', cols: [16, 22, 18, 18, 18, 18], linhas: L, mesclar: ['A1:F1', 'A2:F2', 'A' + rt + ':B' + rt] };
    }
    function abaBdp(P, c, d, m) {
      var E = P.E, i = d.ms.indexOf(m), l = [];
      (i < 0 ? d.ms : d.ms.slice(0, i + 1)).forEach(function (x) { var b = (sMed(d, x.n) || {}).bdp; if (b && typeof b.nota === 'number') l.push({ n: x.n, ref: String(x.ref || '').slice(0, 7), b: b }); });
      l = l.slice(-6);
      if (!l.length) return null;
      var L = [faixaXls(E, tituloCt(c), 4, E.cz), faixaXls(E, 'BOLETIM DE DESEMPENHO PARCIAL - SEIS ÚLTIMAS MEDIÇÕES PROCESSADAS NO SIAC', 4, E.czC)];
      L.push(['MÊS', 'MEDIÇÃO Nº', 'NOTA (BDP)', 'BOLETIM DE DESEMPENHO PARCIAL SEI Nº'].map(function (t) { return { v: t, e: E.bc }; }));
      var r0 = L.length + 1;
      l.forEach(function (x) { L.push([{ v: mesCurto(x.ref), e: E.b }, { v: x.n + 'ª', e: E.b }, { v: x.b.nota, e: E.bN2 }, { v: String(x.b.sei || x.b.sei_fiscal || ''), e: E.b }]); });
      var r1 = L.length, med = l.reduce(function (a, x) { return a + x.b.nota; }, 0) / l.length;
      L.push([{ v: 'NOTA MÉDIA', e: E.czC }, { e: E.czC }, { f: 'AVERAGE(C' + r0 + ':C' + r1 + ')', v: Math.round(med * 100) / 100, e: E.bN2B }, { e: E.czC }]);
      L.push([]); L.push([{ v: 'Nota e SEI do BDP processado no SIAC (2ª via). Sem o SEI do processado, vai o da ficha do fiscal.', e: E.sub }]);
      return { nome: 'BDP', cols: [14, 14, 14, 40], linhas: L, mesclar: ['A1:D1', 'A2:D2', 'A' + (r1 + 1) + ':B' + (r1 + 1)] };
    }
    // o formulário "PLUVIOMETRIA" do DNIT (P02): cabeçalho do ministério, dados do contrato, DIA × manhã, tarde e noite, e a convenção
    function abaChuva(P, c, d, m, ch) {
      if (!ch || !(ch.m || ch.t || ch.n)) return null;
      var E = P.E, k, dias = 0, cB = 0, cC = 0, cI = 0, lc = [], L = [], mg = [], R = function () { return L.length; }, vazia = function (n) { var l = [], j; for (j = 0; j < n; j++) l.push({ e: E.normal }); return l; };
      for (k = 0; k < 31; k++) {
        var x = [ch.m, ch.t, ch.n].map(function (s) { return (s || '')[k] || '-'; });
        if (x.every(function (v) { return v === '-'; })) continue;
        dias++;
        if (x.indexOf('I') >= 0) cI++; else if (x.indexOf('C') >= 0) { cC++; lc.push(k + 1); } else cB++;
      }
      ['MINISTÉRIO DOS TRANSPORTES', 'DEPARTAMENTO NACIONAL DE INFRA-ESTRUTURA DE TRANSPORTES', 'SUPERINTENDÊNCIA REGIONAL NO ESTADO DO PARÁ', 'UNIDADE LOCAL DE ALTAMIRA'].forEach(function (t) {
        L.push([{ v: t, e: E.n1c }]); mg.push('A' + R() + ':AF' + R());
      });
      L.push(faixaXls(E, 'PLUVIOMETRIA', 32, E.czC)); mg.push('A' + R() + ':AF' + R());
      var s = sMed(d, m.n) || {}, ki = numero(c.kmIniContrato != null ? c.kmIniContrato : c.kmIni), kf = numero(c.kmFimContrato != null ? c.kmFimContrato : c.kmFim);
      var ini = s.inicio ? dataTxt(String(s.inicio).slice(0, 10)) : '', fim = s.fim ? dataTxt(String(s.fim).slice(0, 10)) : '';
      var esq = [['Contrato:', String(c.numero || nome(c)).replace(/^CT\s*/i, '')], ['Rodovia:', 'BR-230/PA'], ['Trecho:', c.trecho || ''], ['Subtrecho:', c.subtrecho || ''],
        ['Segmento:', ki != null && kf != null ? 'KM ' + decimal(Math.min(ki, kf), 1) + ' - KM ' + decimal(Math.max(ki, kf), 1) : '']];
      var dir = [['Empresa:', String(c.executora || '').toUpperCase()], ['Ordem de Serviço:', prazoCt(c, 'ini') ? dataTxt(String(prazoCt(c, 'ini')).slice(0, 10)) : ''], ['Data:', ''],
        ['Medição:', m.n + 'ª MEDIÇÃO'], ['Período:', ini && fim ? ini + ' A ' + fim : mesCurto(m.ref)]];
      esq.forEach(function (a, i) {
        var l = vazia(32); l[0] = { v: a[0], e: E.normal }; l[2] = { v: a[1], e: E.n1 }; l[15] = { v: dir[i][0], e: E.normal }; l[20] = { v: dir[i][1], e: E.n1 };
        L.push(l); mg.push('A' + R() + ':B' + R(), 'C' + R() + ':N' + R(), 'P' + R() + ':T' + R(), 'U' + R() + ':AF' + R());
      });
      var cab = [{ v: 'DIA', e: E.bc }]; for (k = 1; k <= 31; k++) cab.push({ v: k, e: E.bc }); L.push(cab);
      [['MANHÃ', ch.m], ['TARDE', ch.t], ['NOITE', ch.n]].forEach(function (r) {
        var l = [{ v: r[0], e: E.bc }]; for (k = 0; k < 31; k++) { var v = (r[1] || '')[k]; l.push({ v: v && v !== '-' ? v : '', e: E.b }); } L.push(l);
      });
      L.push([]);
      L.push([{ v: 'CONVENÇÃO:', e: E.n1 }]);
      var cv = function (a, b, ea, eb) { var l = [{ v: a, e: ea }, { e: ea }, { e: ea }, { v: b, e: eb }], j; for (j = 0; j < 6; j++) l.push({ e: eb }); L.push(l); mg.push('A' + R() + ':C' + R(), 'D' + R() + ':J' + R()); };
      cv('TEMPO', 'LEGENDA - LETRA:', E.bc, E.bc);
      [['BOM', '"B"'], ['CHUVA', '"C"'], ['IMPRATICÁVEL', '"I"']].forEach(function (a) {
        cv(a[0], a[1], E.bT, E.b);
      });
      L.push([]);
      L.push([{ v: 'No mês, ' + cB + (cB === 1 ? ' dia' : ' dias') + ' de tempo bom, ' + cC + (cC === 1 ? ' dia' : ' dias') + ' com chuva' + (lc.length ? ' (' + lc.join(', ') + ')' : '') + ' e ' + cI + (cI === 1 ? ' dia impraticável' : ' dias impraticáveis') + ', em ' + dias + ' dias com registro.', e: E.txt }]);
      L.push([{ v: 'Fonte: ' + (ch.fonte || 'SIAC') + (ch.arquivo ? ' · ' + ch.arquivo : '') + '. As assinaturas e a marca do DNIT ficam no formulário original.', e: E.sub }]);
      var cols = [9]; for (k = 0; k < 31; k++) cols.push(3.6);
      return { nome: 'Pluviometria', cols: cols, linhas: L, mesclar: mg, paisagem: true };
    }
    // v326 (pedido de 08/12/2026): o nome da aba diz também em que produto ela entra (P01 e P02 da conservação, P05 dos serviços,
    // P07 das OAEs, P14C/D/E dos pontos críticos), como nos relatórios enviados ao SEI da 46ª; sem produto conhecido, fica só o nome
    function prodsDe(c, m) {
      var p14 = m && String(m.ref || '').slice(0, 7) > '2026-05' ? 'P14' : { 'ct-267': 'P14D', 'ct-061': 'P14C' }[c.id] || 'P14E';   // v446: a letra depende do contrato escolhido no mês
      if (c.tipo === 'oae') return { 'Acumulado': 'P07' };
      if (c.tipo === 'conserva' && sinal(c)) return { 'Informações adm.': 'P01', 'Acomp. financeiro': 'P01', 'Empenho': 'P01', 'Equipe': 'P01' };
      if (c.tipo === 'conserva') return { 'Informações adm.': 'P01', 'Acomp. financeiro': 'P01 e P02', 'Curva S': 'P02', 'Empenho': 'P01', 'BDP': 'P01 e P02', 'Pluviometria': 'P02',
        'Avaliações': 'P02', 'Check list geral': 'P02', 'Check list drenagem': 'P02', 'Check list ambiental': 'P02', 'Equipe': 'P01', 'Textos do mês': 'P02 e P05' };
      return { 'Informações adm.': p14, 'Serviços': p14, 'Acumulado': p14, 'Pluviometria': p14, 'Equipe': p14 };
    }
    function comProduto(c, m, abas) {
      var pr = prodsDe(c, m);
      abas.forEach(function (a) { if (a && pr[a.nome]) a.nome = a.nome + ' (' + pr[a.nome] + ')'; });
      return abas;
    }
    function nomeAba14(c, m) { var p = prodsDe(c, m)['Serviços']; return 'Serviços' + (p ? ' (' + p + ')' : ''); }
    // v342: aba que dá erro não some mais em silêncio: o aviso aparece quando a planilha fica pronta
    var abaErros = [];
    function abaFalhou(nome, e) { abaErros.push(nome + (e && e.message ? ' (' + e.message + ')' : '')); }
    function avisaAbas() { if (abaErros.length && op.toast) op.toast('A planilha saiu sem: ' + abaErros.join('; ') + '. Tente de novo; se continuar, avise.', 9000); abaErros = []; }
    function abasProdutos(P, c, d, m, sup) {
      var fl = finLinhas(c, d, m), r = [], nomes = ['Avaliações', 'Check list geral', 'Check list de drenagem', 'Check list ambiental', 'Equipe', 'Textos do mês'];
      try { r.push(abaAdm(P, c, d, m)); } catch (e) { abaFalhou('Informações administrativas', e); }
      // v343 (Neon): cada aba por conta própria; a que der erro sai da planilha e entra no aviso
      var tenta = function (nm, fn) { try { var a = fn(); if (a) r.push(a); } catch (e) { abaFalhou(nm, e); } };
      if (fl.ls.length) { tenta('Financeiro', function () { return abaFin(P, c, d, m, fl); }); tenta('Curva S', function () { return abaCurva(P, c, d, m, fl); }); }
      tenta('Empenhos', function () { return abaEmp(P, c, d); }); tenta('BDP', function () { return abaBdp(P, c, d, m); }); tenta('Chuva', function () { return abaChuva(P, c, d, m, sup && sup.mes && sup.mes.chuva); });
      [function () { return abaAval(P, c, m, sup); }, function () { return abaCk(P, c, m, sup, 'check'); }, function () { return abaCk(P, c, m, sup, 'dren'); },
        function () { return abaCk(P, c, m, sup, 'amb'); }, function () { return abaEquipe(P, c, m, sup); }, function () { return abaTextos(P, c, m, sup); }]
        .forEach(function (f, i) { try { r.push(f()); } catch (e) { abaFalhou(nomes[i], e); } });
      if (sup && sup.erro) abaFalhou('Construtoras no mês', sup.erro);
      return r.filter(Boolean);
    }
    // ---------------- v321 (08/12/2026): o que a supervisora lança no mês (Supervisão › Construtoras no mês, tabela sup_mes) no padrão
    // dos produtos: Avaliações (Tabela 19 do P02, ano do contrato, nota colorida e média), Check list geral, de drenagem e ambiental
    // (Tabelas 20 a 22 do P02, janeiro a dezembro, marca colorida), Equipe e equipamentos (Quadros 5 e 6 do P01) e os textos do mês.
    // sup = { mes: dados do mês da medição, meses: { 'AAAA-MM': dados } }. As listas vêm de window.SUP_QUADROS (supervisora.js).
    function mesMais(ym, n) { var t = Number(ym.slice(0, 4)) * 12 + Number(ym.slice(5, 7)) - 1 + n; return Math.floor(t / 12) + '-' + ('0' + (t % 12 + 1)).slice(-2); }
    function empresaCt(c) { return String(c.executora || '').toUpperCase(); }
    function numCt(c) { return String(c.numero || nome(c)).replace(/^CT\s*/i, ''); }
    var NOTA_E = { '3': 'vAz', '2': 'vOu', '1': 'vVm', '0': 'b', 'x': 'b' }, MEDIA_E = { '3': 'mAz', '2': 'mOu', '1': 'mVm' };
    function abaAval(P, c, m, sup) {
      var Q = window.SUP_QUADROS, E = P.E, ym = String(m.ref || '').slice(0, 7);
      if (!Q || !sup || !/^\d{4}-\d{2}$/.test(ym)) return null;
      var ini = String(prazoCt(c, 'ini') || '').slice(0, 7), de = /^\d{4}-\d{2}$/.test(ini) ? ini : ym.slice(0, 4) + '-01';
      while (de > ym) de = mesMais(de, -12);
      while (mesMais(de, 12) <= ym) de = mesMais(de, 12);   // o ano do contrato que contém o mês da medição
      var ms = []; for (var k = 0; k < 12; k++) ms.push(mesMais(de, k));
      var av = function (x) { var d = sup.meses[x]; return x <= ym && d && d.aval || null; };
      if (!ms.some(av)) return null;
      var L = [], mg = [], R = function () { return L.length; };
      var bloco = function (tit, lista, chave) {
        L.push(faixaXls(E, tit, 13, E.czA)); mg.push('A' + R() + ':M' + R());
        L.push(faixaXls(E, (empresaCt(c).split(' ')[0] + ' (' + numCt(c) + ')').trim(), 13, E.czA)); mg.push('A' + R() + ':M' + R());
        L.push([{ v: 'Empresa Executora', e: E.bL }].concat(ms.map(function (x) { return { v: mesCurto(x), e: E.bc }; })));
        lista.forEach(function (it) {
          L.push([{ v: it[1], e: E.bL }].concat(ms.map(function (x) { var a = av(x), v = a && a[chave] ? a[chave][it[0]] : null; v = v == null ? '' : String(v); return { v: v, e: E[NOTA_E[v] || 'b'] }; })));
        });
        L.push([{ v: 'AVALIAÇÃO MÉDIA', e: E.czAL }].concat(ms.map(function (x) {
          var a = av(x), ns = a && a[chave] ? lista.map(function (it) { return Number(a[chave][it[0]]); }).filter(function (n) { return isFinite(n); }) : [];
          var md = ns.length ? String(Math.round(ns.reduce(function (s, n) { return s + n; }, 0) / ns.length)) : '';
          return { v: md, e: E[MEDIA_E[md] || 'czA'] };
        })));
        L.push([]);
      };
      bloco('AVALIAÇÃO DAS CONDIÇÕES TÉCNICAS E OPERACIONAIS', Q.AV_COND, 'cond');
      bloco('AVALIAÇÃO DOS SERVIÇOS EXECUTADOS', Q.AV_SERV, 'serv');
      L.push([{ v: 'LEGENDA', e: E.czC }, { e: E.czC }, { e: E.czC }, { e: E.czC }, { e: E.czC }]); mg.push('A' + R() + ':E' + R());
      L.push([{ v: 'NOTA', e: E.bc }, { v: 'CONDIÇÃO', e: E.bc }, { e: E.bc }, { e: E.bc }, { e: E.bc }]); mg.push('B' + R() + ':E' + R());
      [['x', 'NÃO SE APLICA'], ['0', 'PÉSSIMO'], ['1', 'INSATISFATÓRIO'], ['2', 'SATISFATÓRIO'], ['3', 'BOM']].forEach(function (a) { L.push([{ v: a[0], e: E[NOTA_E[a[0]]] }, { v: a[1], e: E.b }, { e: E.b }, { e: E.b }, { e: E.b }]); mg.push('B' + R() + ':E' + R()); });
      var fonte = ms.map(av).filter(Boolean).map(function (a) { return a.fonte; }).filter(Boolean).pop();
      L.push([]); L.push([{ v: 'Lançado em Supervisão › Construtoras no mês' + (fonte ? ' (o último veio de: ' + fonte + ')' : '') + '. Meses depois da ' + m.n + 'ª medição ficam em branco.', e: E.sub }]);
      return { nome: 'Avaliações', cols: [30, 9, 9, 9, 9, 9, 9, 9, 9, 9, 9, 9, 9], linhas: L, mesclar: mg, paisagem: true };
    }
    var CK_MARCA = { s: ['✓', 'vVd'], n: ['✗', 'vVm'], na: ['!', 'vAm'], b: ['✓', 'vVd'], r: ['—', 'vMa'], u: ['✗', 'vVm'] };
    function abaCk(P, c, m, sup, k) {
      var Q = window.SUP_QUADROS, E = P.E, ym = String(m.ref || '').slice(0, 7), ck = Q && Q.CKS[k];
      if (!ck || !sup || !/^\d{4}-\d{2}$/.test(ym)) return null;
      var ms = []; for (var j = 1; j <= 12; j++) ms.push(ck.ano === false ? mesMais(ym, j - 12) : ym.slice(0, 4) + '-' + ('0' + j).slice(-2));
      var dd = function (x) { var d = sup.meses[x]; return x <= ym && d && d[k] && d[k].itens || null; };
      if (!ms.some(dd)) return null;
      var tit = { check: 'CHECK LIST', dren: 'ELEMENTOS DE DRENAGEM SUPERFICIAL', amb: 'CHECK LIST' }[k];
      var L = [], mg = [], R = function () { return L.length; };
      L.push([{ v: 'ITEM', e: E.czA }, { v: tit, e: E.czA }, { v: ('CONTRATO ' + numCt(c) + ' - ' + empresaCt(c).split(' ')[0]).replace(/ - $/, ''), e: E.czA }].concat(ms.slice(1).map(function () { return { e: E.czA }; })));
      mg.push('A1:A2', 'B1:B2', 'C1:N1');
      L.push([{ e: E.czA }, { e: E.czA }].concat(ms.map(function (x) { return { v: mesCurto(x), e: E.czA }; })));
      ck.itens.forEach(function (t, i) {
        var n = ck.n0 + i;
        L.push([{ v: n, e: E.b }, { v: t, e: E.bT }].concat(ms.map(function (x) { var d = dd(x), v = d ? d[String(n)] : null, mk = v && CK_MARCA[v]; return mk ? { v: mk[0], e: E[mk[1]] } : { v: '', e: E.b }; })));
      });
      L.push([]);
      L.push([{ v: 'LEGENDA', e: E.czA }, { e: E.czA }]); mg.push('A' + R() + ':B' + R());
      L.push([{ v: 'CONDIÇÃO', e: E.czA }, { e: E.czA }]); mg.push('A' + R() + ':B' + R());
      (k === 'dren' ? [['b', 'BOM'], ['r', 'REGULAR'], ['u', 'RUIM'], ['na', 'NÃO SE APLICA']] : [['na', 'NÃO SE APLICA'], ['s', 'SIM'], ['n', 'NÃO']]).forEach(function (a) {
        L.push([{ v: CK_MARCA[a[0]][0], e: E[CK_MARCA[a[0]][1]] }, { v: a[1], e: E.b }]);
      });
      L.push([]); L.push([{ v: 'Lançado em Supervisão › Construtoras no mês. Meses depois da ' + m.n + 'ª medição ficam em branco.', e: E.sub }]);
      return { nome: { check: 'Check list geral', dren: 'Check list drenagem', amb: 'Check list ambiental' }[k], cols: [7, 46, 7, 7, 7, 7, 7, 7, 7, 7, 7, 7, 7, 7], linhas: L, mesclar: mg, paisagem: true };
    }
    function abaEquipe(P, c, m, sup) {
      var E = P.E, q = sup && sup.mes && sup.mes.equipe;
      if (!q || !((q.pessoas || []).length || (q.equip || []).length)) return null;
      var L = [], mg = [], R = function () { return L.length; }, cab = 'DA CONSTRUTORA - ' + (empresaCt(c) ? empresaCt(c) + ' - ' : '') + 'CT ' + numCt(c).replace(/^02\s*/, '');
      var quadro = function (tit, cols, rows) {
        L.push(faixaXls(E, tit + ' ' + cab, 4, E.bc)); mg.push('A' + R() + ':D' + R());
        L.push(cols.map(function (t) { return { v: t, e: E.b }; }));
        rows.forEach(function (r, i) { L.push([{ v: i + 1, e: E.b }].concat(r.map(function (v) { return { v: v == null ? '' : v, e: E.b }; }))); });
        L.push([]);
      };
      if ((q.pessoas || []).length) quadro('QUADRO RESUMO DA EQUIPE', ['Nº', 'NOME', 'FRENTE DE SERVIÇO', 'FUNÇÃO'], q.pessoas.map(function (p) { return [p.nome, p.frente, p.funcao]; }));
      if ((q.equip || []).length) quadro('QUADRO RESUMO DOS EQUIPAMENTOS', ['Nº', 'ALUGUEL DE EQUIPAMENTOS', 'FRENTE DE SERVIÇO', 'QUANTIDADE'], q.equip.map(function (x) { return [x.nome, x.frente, numero(x.qtd)]; }));
      L.push([{ v: 'Equipe e equipamentos de ' + mesCurto(m.ref) + ', lançados em Supervisão › Construtoras no mês.', e: E.sub }]);
      return { nome: 'Equipe', cols: [7, 44, 22, 30], linhas: L, mesclar: mg };
    }
    function abaTextos(P, c, m, sup) {
      var E = P.E, t = sup && sup.mes && sup.mes.textos;
      var ab = t && (t.intro46 || (op.introTxt ? op.introTxt(c.id, String(m.ref || '').slice(0, 7) + '-01') : ''));   // v343: da 47ª em diante, a abertura pela ficha
      if (!t || !(ab || (t.servicos || []).length || t.ambiental || t.oae)) return null;
      var L = [[{ v: [nome(c), m.n + 'ª medição', mesTxt(idx(m.ref)), 'textos do mês para os relatórios'].join(' · '), e: E.sTitulo }], []];
      if (ab) { L.push([{ v: 'Abertura', e: E.n1 }]); L.push([{ v: ab, e: E.i1 }]); L.push([]); }
      if ((t.servicos || []).length) { L.push([{ v: 'Serviços executados no mês', e: E.n1 }]); t.servicos.forEach(function (s) { L.push([{ v: '• ' + s, e: E.i2 }]); }); L.push([]); }
      if (t.ambiental) { L.push([{ v: 'Componente ambiental', e: E.n1 }]); L.push([{ v: t.ambiental, e: E.i1 }]); L.push([]); }
      if (t.oae) { L.push([{ v: 'OAE', e: E.n1 }]); L.push([{ v: t.oae, e: E.i1 }]); L.push([]); }
      L.push([{ v: 'Lançados em Supervisão › Construtoras no mês' + (t.fonte ? ' (' + t.fonte + ')' : '') + '. Prontos para colar no Word.', e: E.sub }]);
      return { nome: 'Textos do mês', cols: [110], linhas: L };
    }
    // conservação: por serviço do contrato inteiro, com a mesma lista da aba da medição (sem a linha "sem ponte")
    function abaAcumCto(P, c, d, m) {
      var E = P.E, ns = ateMed(d, m), ix = {}, ls = [];
      ns.forEach(function (n) {
        linhas(d, n).rows.forEach(function (r) {
          if (r.semPonte || !(valor(r.q) || valor(r.v))) return;
          var x = ix[r.id];
          if (!x) { x = ix[r.id] = { s: r.s, qa: 0, qm: 0, ja: false }; ls.push(x); }
          x.qa += valor(r.q);
          if (n === String(m.n)) { x.qm += valor(r.q); x.ja = true; x.s = r.s; }
        });
      });
      ls.forEach(function (x) { x.i = servInfo(c, x.s); });
      var agora = ls.filter(function (x) { return x.ja; }), antes = ls.filter(function (x) { return !x.ja; });
      if (!agora.length) return null;
      var ord = function (a, b) { return cmpTxt(a.i.cod || '￿', b.i.cod || '￿') || cmpTxt(a.i.nome, b.i.nome); };
      agora.sort(ord); antes.sort(ord);
      var nm = m.n + 'ª', cab = ['Código', 'Serviço', 'Unidade', 'Qtd na ' + nm, 'Qtd acumulada'];
      var L = [[{ v: tituloAcum(c, m), e: E.sTitulo }], [{ v: tipo(c) + ' · o contrato inteiro: quantidade nesta medição e somada ' + deAteTxt(m, ns), e: E.sub }], []];
      function bloco(rs) {
        L.push(cab.map(function (t) { return { v: t, e: E.sCab }; }));
        rs.forEach(function (x) { L.push([{ v: codXls(x.i.cod), e: E.sCentro }, { v: x.i.nome, e: E.sTxt }, { v: x.i.un, e: E.sCentro }, x.ja ? { v: arrQ(x.qm), e: E.sQtd } : { v: '—', e: E.sCentro }, { v: arrQ(x.qa), e: E.sQtd }]); });
      }
      bloco(agora);
      var fim = L.length;
      if (antes.length) {
        L.push([], [{ v: 'Medidos antes, sem quantidade na ' + nm, e: E.sTitulo }]);
        bloco(antes);
      }
      L.push([], [{ v: 'Medição registra quantidade; não comprova execução.', e: E.sub }]);
      return { nome: 'Acumulado', cols: [10, 62, 10, 14, 16], linhas: L, mesclar: ['A1:E1'], filtro: 'A4:E' + fim };
    }
    // v240 (pedido de 30/11/2026): conservação. Os segmentos são uma divisão feita no site; a medição é do contrato. O Excel
    // da medição traz a lista completa dela (a mesma de "Grupos e serviços", com o que a memória não localiza em segmento),
    // numa aba só: Código | Serviço | Unidade | Quantidade, na ordem do código. Vale para todo contrato do tipo 'conserva'
    // (437, 438, 558, 310, 419, 264, 665, 731 e 709). Pontos críticos e OAEs seguem com uma aba por ponto ou OAE
    function xlsCtoRows(d, m) { return linhas(d, m.n).rows.filter(function (r) { return !r.semPonte && (valor(r.q) || valor(r.v)); }); }
    function xlsCtoN(d, m) { return xlsCtoRows(d, m).length; }
    function xlsCtoDica(n) { return 'A medição do contrato inteiro numa aba: código, serviço, unidade e quantidade (' + n + (n === 1 ? ' serviço' : ' serviços') + '), e ' + XLS_ACUM + '.'; }
    function xlsContrato(P, c, d, m, sup) {
      var E = P.E, rows = xlsCtoRows(d, m).map(function (r) { return { i: servInfo(c, r.s), q: numero(r.q) }; });
      if (!rows.length) return null;
      rows.sort(function (a, b) { return cmpTxt(a.i.cod || '￿', b.i.cod || '￿') || cmpTxt(a.i.nome, b.i.nome); });
      var linhasX = [[{ v: [nome(c), tipo(c), m.n + 'ª medição', mesTxt(idx(m.ref))].join(' · '), e: E.sTitulo }], [], ['Código', 'Serviço', 'Unidade', 'Quantidade'].map(function (t) { return { v: t, e: E.sCab }; })];
      rows.forEach(function (r) { linhasX.push([{ v: codXls(r.i.cod), e: E.sCentro }, { v: r.i.nome, e: E.sTxt }, { v: r.i.un, e: E.sCentro }, { v: r.q, e: E.sQtd }]); });
      var ref = String(m.ref || '').slice(0, 7), num = /(\d+)/.exec(nome(c));
      return { nome: [num ? 'CT' + num[1] : slug(nome(c)), m.n + 'a' + (ref ? '_' + ref : '')].join('_') + '.xlsx', abas: [{ nome: m.n + 'ª medição', cols: [10, 62, 10, 14], linhas: linhasX, mesclar: ['A1:D1'] }].concat(comProduto(c, m, [abaAcumCto(P, c, d, m)].filter(Boolean).concat(abasProdutos(P, c, d, m, sup)))) };
    }
    // v433: soMontar devolve {nome, blob} sem salvar (o .zip do "Baixar e ver" leva a mesma planilha do "Baixar Excel")
    function baixarXls(c, d, pid, m, todas, soMontar) {
      abaErros = [];
      // v319: a pluviometria do mês da medição vem do banco (sup_mes); se não vier, a planilha sai sem essa aba
      var mes = /^\d{4}-\d{2}/.test(String(m && m.ref || '')) ? String(m.ref).slice(0, 7) + '-01' : null;
      // v321: os 24 meses até a medição (avaliações e check lists mostram o ano inteiro)
      var sup = todas === 'med' && mes && op.supMes ? op.supMes(mesMais(mes.slice(0, 7), -23) + '-01', mes).then(function (l) {
        var o = { mes: null, meses: {} };
        (l || []).forEach(function (r) { if ((r.contrato || r.contrato_id) === c.id && r.dados) o.meses[String(r.mes).slice(0, 7)] = r.dados; });
        o.mes = o.meses[mes.slice(0, 7)] || null; return o;
      }, function (e) { return { mes: null, meses: {}, erro: e || new Error('sem conexão') }; }) : Promise.resolve(null);
      return Promise.all([comPlanilha(), sup]).then(function (rr) {
        var P = rr[0], sd = rr[1];
        var x = todas === 'med' ? (c.tipo === 'conserva' ? xlsContrato(P, c, d, m, sd) : xlsMedTodas(P, c, d, m, sd)) : todas ? xlsTodas(P, c, d, pid) : xlsMed(P, c, d, pid, m);
        if (!x) { abaErros = []; if (soMontar) return null; op.toast('Sem serviços localizados para a planilha.'); return; }
        if (soMontar) return { nome: x.nome, blob: P.xlsx(x.abas) };
        var sv = op.salvar(x.nome, P.xlsx(x.abas), 'Planilha pronta: ' + x.nome);
        return Promise.resolve(sv).then(function (v) { avisaAbas(); return v; }, function (er) { avisaAbas(); throw er; });   // v345 (Sol): o aviso sai depois deste download
      }).catch(function (e) { if (soMontar) throw e; op.toast('Não foi possível montar a planilha: ' + ((e && e.message) || e), 6000); });
    }
    function avisosHtml(als) {
      // os avisos para a fiscalização (SIAC × MP e os de vistoria) vêm primeiro e em destaque
      var fisc = function (a) { return a.tipo === 'siac' || a.tipo === 'fiscal' ? 1 : 0; };
      var nomes = { siac: 'SIAC · conferir com a fiscalização', fiscal: 'Conferir com a fiscalização', despacho: 'MP × despacho', dimensao: 'Dimensão fora do comum',
        fora: 'Fora do trecho', memoria: 'Memória de cálculo', repetido: 'Linha repetida', retificacao: 'Retificação' };
      return als.length ? '<div class="md-avisos">' + als.slice().sort(function (a, b) { return fisc(b) - fisc(a); }).map(function (a) {
        return '<article class="md-alerta' + (fisc(a) ? ' siac' : '') + '"><b>' + esc(nomes[a.tipo] || a.tipo || 'Aviso') + (a.cod ? ' · ' + esc(a.cod) : '') + '</b><p>' + esc(a.motivo || 'Sem descrição') + '</p></article>';
      }).join('') + '</div>' : vazio('Nenhum aviso registrado para esta medição.');
    }

    // ---------------- v299 (pedido de 04/12/2026, proposta "Downloads 1"): aba Arquivos da medição. Três blocos: o que o site faz
    // na hora (planilha, ocorrências km a km, avisos, desempenho, resumo), o que veio do SIAC e os documentos do processo da medição
    // no SEI. Os dois últimos ficam no Drive da equipe (pasta "Documentos das medições BR-230" / contrato / "08ª medição (2026-05)" /
    // assunto), lidos e enviados pelo script do Drive (docs_*). Veem: Administrador, engenheiro, auxiliar e analista (nos contratos
    // dele); enviam: Administrador e engenheiro. Ver abre por cima da tela; Baixar salva; .zip junta os documentos.
    var docs = {}, docsCache = {}, docsVelhas = {}, envia = null, envPlano = null, docBusy = '', verFecha = null;   // verFecha: fecha o visor aberto (v433: o limpar() fecha)
    var ASSUNTOS = [['0 SIAC', 'Do SIAC'], ['1 Cálculo e desempenho', 'Cálculo e desempenho'], ['2 Execução', 'Execução'], ['3 Pagamento', 'Pagamento'],
      ['4 Relatórios do SIAC', 'Relatórios do SIAC no processo'], ['5 Documentos da empresa', 'Documentos da empresa'], ['6 Trâmite no DNIT', 'Trâmite no DNIT'], ['7 Anexos dos relatórios', 'Anexos dos relatórios (página Anexos da Supervisão)'], ['9 Outros', 'Outros']];
    var DOC_PESADO = 10 * 1048576, ENV_PARTE = 4 * 1048576;
    function docsOk() { return !!(op.docs && op.docs.pode && op.docs.pode()); }
    function docsKey(c, m) { return c.id + '|' + m.n; }
    function tamTxt(b) { return b >= 1048576 ? String(Math.round(b / 104857.6) / 10).replace('.', ',') + ' MB' : Math.max(1, Math.round(b / 1024)) + ' KB'; }
    function semAc(t) { t = String(t || ''); return t.normalize ? t.normalize('NFD').replace(/[̀-ͯ]/g, '') : t; }
    function assuntoDe(nm) {
      var n = semAc(nm).toLowerCase();
      if (/^siac_|resumo_?da_?medicao/.test(n)) return '0 SIAC';
      if (/rdo|fotografic|diario_de_obra/.test(n)) return '2 Execução';
      if (/(^|[^a-z])mp([^a-z]|$)|memoria|boletim_de_desempenho|check_?_?list/.test(n)) return '1 Cálculo e desempenho';
      if (/nota.{0,6}fiscal|issqn|atesto|fatura/.test(n)) return '3 Pagamento';
      if (/^\[\d+\]-\d+_relatorio/.test(n)) return '4 Relatórios do SIAC';
      if (/(^|[^a-z])(art|cno|cnd)([^a-z]|$)|atestado|declarac|trabalhist|fgts|inss|certid|gfip/.test(n)) return '5 Documentos da empresa';
      if (/oficio|despacho|justificativa|memorando|requerimento|nota_tecnica|carta/.test(n)) return '6 Trâmite no DNIT';
      return '9 Outros';
    }
    // "[22]-25131099_Anexo_RETIFICADA___08__MP___MAIO_2026___CT_558_ETHOS.pdf" -> "RETIFICADA 08 MP MAIO 2026 CT 558 ETHOS"
    function docNum(nm) { var m = /^\[(\d+)\]/.exec(nm); return m ? Number(m[1]) : null; }
    var PALAVRAS = [[/\bNota s Fiscal is\b/gi, 'Nota fiscal'], [/\bRelatorio\b/gi, 'Relatório'], [/\bMedicoes\b/gi, 'Medições'], [/\bMedicao\b/gi, 'Medição'], [/\bOficio\b/gi, 'Ofício'],
      [/\bFotografico\b/gi, 'Fotográfico'], [/\bExecucao\b/gi, 'Execução'], [/\bServicos\b/gi, 'Serviços'], [/\bDeclaracoes\b/gi, 'Declarações'], [/\bDocumentacao\b/gi, 'Documentação'],
      [/\bContratole\b/gi, 'Controle'], [/\bFisico\b/gi, 'Físico'], [/\bFormulario\b/gi, 'Formulário'], [/\bCheck List\b/gi, 'Check list'], [/\bDespacho DNIT\b/gi, 'Despacho (DNIT)']];
    function docBonito(nm) {
      var r = /^SIAC_Resumo_Medicao_(\d+)_([a-z]+)_(\d{4})-(\d{2})-(\d{2})/i.exec(String(nm));
      if (r) return 'Resumo da Medição do SIAC · ' + Number(r[1]) + 'ª · índices ' + r[2].toLowerCase() + ' · baixado em ' + r[5] + '/' + r[4] + '/' + r[3];
      var s = String(nm).replace(/\.[A-Za-z0-9]{2,5}$/, '').replace(/^\[\d+\]-\d+_/, '').replace(/_+/g, ' ').replace(/^Anexo\s+/i, '').replace(/\s+/g, ' ').trim();
      PALAVRAS.forEach(function (p) { s = s.replace(p[0], p[1]); });
      return s || nm;
    }
    // a mesma peça em outra versão (retificação): o nome sem o número do SEI, sem números soltos e sem "retificada"
    function docBase(nm) { return semAc(docBonito(nm)).toLowerCase().replace(/retificad[ao]|\(\d+\)|\b\d+\b/g, ' ').replace(/\s+/g, ' ').trim(); }
    function docFmt(f) {
      var n = String(f.nome || '').toLowerCase(), mm = String(f.mime || '');
      return /pdf/.test(mm) || /\.pdf$/.test(n) ? 'PDF' : /html/.test(mm) || /\.html?$/.test(n) ? 'SEI' : /sheet|excel/.test(mm) || /\.xlsx?$/.test(n) ? 'XLS' : /image/.test(mm) ? 'IMG' : (n.split('.').pop() || 'ARQ').slice(0, 4).toUpperCase();
    }
    function fmtTag(t) { return '<span class="md-fmt md-fmt-' + esc(t.toLowerCase()) + '" aria-hidden="true">' + esc(t) + '</span>'; }
    function docsCarregar(c, m, forca) {
      var k = docsKey(c, m);
      if (!docsOk() || (docs[k] && docs[k].estado !== 'erro' && !forca)) return;
      docs[k] = { estado: 'carregando' };
      // v433 (Neon): a resposta é de quem pediu: se outra pessoa entrou no meio (limpar, geracao++), ela é jogada fora
      var g = geracao;
      op.docs.post({ acao: 'docs_listar', contrato: c.id, pasta: op.docs.pasta(c), n: Number(m.n) }).then(function (r) {
        if (g !== geracao) return;
        if (!r || !r.ok) { docs[k] = { estado: 'erro', erro: (r && r.erro) || 'erro' }; return; }
        docs[k] = { estado: 'ok', l: r.arquivos || [], processo: r.processo || '', envia: !!r.envia };
      }, function () { if (g === geracao) docs[k] = { estado: 'erro', erro: 'rede' }; }).then(function () {
        // só redesenha se esta medição ainda é a aberta (trocar de medição no meio não redesenha a outra)
        if (g !== geracao || !bvAqui(c, m)) return;
        if (aba === 'arquivos' || bv) render(); else bvAtualiza(c, m);   // v433: fora da aba Arquivos, só o número do botão e da aba
      });
    }
    // as versões: a de número do SEI maior vale; as outras ficam em "versões anteriores"
    function docsGrupos(l) {
      var g = {};
      l.forEach(function (f) { (g[f.assunto] = g[f.assunto] || []).push(f); });
      return ASSUNTOS.filter(function (a) { return g[a[0]]; }).map(function (a) {
        var fs = g[a[0]].slice().sort(function (x, y) { return (docNum(y.nome) || 0) - (docNum(x.nome) || 0) || cmpTxt(x.nome, y.nome); }), vistos = {}, atuais = [], velhas = [];
        fs.forEach(function (f) { var b = docBase(f.nome); if (b && vistos[b]) velhas.push(f); else { vistos[b] = 1; atuais.push(f); } });
        atuais.sort(function (x, y) { return (docNum(x.nome) || 999) - (docNum(y.nome) || 999) || cmpTxt(x.nome, y.nome); });
        return { k: a[0], nome: a[1], atuais: atuais, velhas: velhas };
      });
    }
    function linhaArq(t, titulo, sub, acoes) {
      return '<li class="md-arq-li">' + fmtTag(t) + '<span class="md-arq-t"><b>' + titulo + '</b>' + (sub ? '<small>' + sub + '</small>' : '') + '</span><span class="md-arq-ac">' + acoes + '</span></li>';
    }
    function docLinha(f) {
      var n = docNum(f.nome), sub = (n != null ? '[' + dois(n) + '] no SEI · ' : '') + tamTxt(f.tamanho || 0);
      return linhaArq(docFmt(f), esc(docBonito(f.nome)), esc(sub), botao('doc-ver', 'Ver', ' data-id="' + esc(f.id) + '" aria-label="' + esc('Ver ' + docBonito(f.nome)) + '"', 'small') +
        botao('doc-baixar', IC_BAIXA + '<span>Baixar</span>', ' data-id="' + esc(f.id) + '" aria-label="' + esc('Baixar ' + docBonito(f.nome)) + '"', 'small md-arq-bx'));
    }
    function nArquivos(c, d, m) {
      var x = docsOk() ? docs[docsKey(c, m)] : null, n = 1 + (xlsTopoHtml(c, d, m) ? 1 : 0) + (op.salvar && c.tipo === 'conserva' && op.ocorr && !soSiac(d) ? 1 : 0) + (op.salvar && avisos(d, m.n).length ? 1 : 0) + (op.salvar && d.an.desempenho && d.an.desempenho[m.n] && d.an.desempenho[m.n].ind ? 1 : 0);
      if (x && x.estado === 'ok') docsGrupos(x.l).forEach(function (g) { n += g.atuais.length; });
      return n;
    }
    function arquivosHtml(c, d, m, sm, als) {
      var h = '<div class="md-arq">', site = [], dd = d.an.desempenho && d.an.desempenho[m.n], k = docsKey(c, m), x;
      if (xlsTopoHtml(c, d, m)) site.push(linhaArq('XLS', 'Planilha da ' + esc(m.n) + 'ª medição', esc(c.tipo === 'conserva' ? xlsCtoDica(xlsCtoN(d, m)) : 'Uma aba para cada ' + (c.tipo === 'oae' ? 'OAE' : 'ponto') + ' com serviço nesta medição, um resumo na frente e ' + XLS_ACUM + (c.tipo === 'oae' ? '' : ', e a relação de serviços do Produto 14E') + '.'), botao('seg-xls', IC_BAIXA + '<span>Baixar</span>', ' data-n="' + esc(m.n) + '"', 'small md-arq-bx')));
      if (op.salvar && c.tipo === 'conserva' && op.ocorr && !soSiac(d)) site.push(linhaArq('XLS', 'Ocorrências km a km', 'Onde cada serviço foi medido: serviço, km inicial e final, lado, quantidade e página da memória.', botao('arq-ocorr', IC_BAIXA + '<span>Baixar</span>', ' data-n="' + esc(m.n) + '"', 'small md-arq-bx')));
      if (op.salvar && als.length) site.push(linhaArq('XLS', 'Avisos da conferência', esc(als.length + (als.length === 1 ? ' aviso' : ' avisos') + ' desta medição, com o tipo e o código do serviço.'), botao('arq-avisos', IC_BAIXA + '<span>Baixar</span>', ' data-n="' + esc(m.n) + '"', 'small md-arq-bx')));
      if (op.salvar && dd && dd.ind) site.push(linhaArq('XLS', 'Desempenho da ' + esc(m.n) + 'ª', esc('Extensão ' + fmtN(dd.ext) + ' km' + (dd.atendida != null ? ' · atendida ' + fmtN(dd.atendida) + ' km' : '') + ', por indicador (coeficiente, peso e fator).'), botao('arq-desemp', IC_BAIXA + '<span>Baixar</span>', ' data-n="' + esc(m.n) + '"', 'small md-arq-bx')));
      site.push(linhaArq('TXT', 'Resumo da medição', 'PI, reajuste e total, situação no SIAC e processo, pronto para colar.', copiarBtn(resumoMedTxt(c, d, m, sm), 'Copiar o resumo da medição', true)));
      if (docBusy && !bv) h += '<p class="md-arq-prog" id="mdArqProg" role="status">' + esc(docBusy) + '</p>';   // v433: com o "Baixar e ver" aberto, o andamento fica nele
      h += '<section class="md-arq-bl"><header><b>Feitos pelo site agora</b><small>com os dados carregados da medição</small></header><ul>' + site.join('') + '</ul></section>';
      if (!docsOk()) return h + '</div>';
      if (!docs[k]) docsCarregar(c, m);
      x = docs[k];
      if (!x || x.estado === 'carregando') h += '<p class="md-arq-msg">Procurando os documentos desta medição no Drive da equipe…</p>';
      else if (x.estado === 'erro') h += '<p class="md-arq-msg">' + esc(x.erro === 'sem_permissao' ? 'Seu acesso não abre os documentos deste contrato.' : 'Não consegui ler o Drive agora.') + ' ' + botao('doc-tentar', 'Tentar de novo', '', 'small') + '</p>';
      else {
        var gs = docsGrupos(x.l), atuais = 0, tot = 0, leve = 0;
        gs.forEach(function (g) { g.atuais.forEach(function (f) { atuais++; tot += f.tamanho || 0; if ((f.tamanho || 0) <= DOC_PESADO) leve += f.tamanho || 0; }); });
        if (!x.l.length) h += '<p class="md-arq-msg">Os documentos do SEI e do SIAC desta medição ainda não estão no Drive da equipe.' + (x.envia ? ' Use "Enviar documentos", abaixo.' : '') + '</p>';
        else {
          var proc = String(x.processo || '').replace(/^Processo da medição no SEI:\s*/, '').trim() || String((sm && sm.processo) || '').trim();   // v428: sem a descrição da pasta no Drive, o processo gravado no banco
          h += '<div class="md-arq-topo"><span>' + esc(atuais + (atuais === 1 ? ' documento' : ' documentos') + ' no Drive · ' + tamTxt(tot)) + (proc ? ' · processo da medição no SEI <b>' + esc(proc) + '</b>' : '') + '</span>' +
            (tot > leve && leve ? botao('doc-zip', IC_BAIXA + '<span>' + esc('Só os leves (.zip) · ' + tamTxt(leve)) + '</span>', ' data-v="leve"', 'small') : '') +
            botao('doc-zip', IC_BAIXA + '<span>' + esc('Todos (.zip) · ' + tamTxt(tot)) + '</span>', ' data-v="todos"', 'small md-arq-pri') + '</div>';
          gs.forEach(function (g) {
            var vk = k + '|' + g.k, ab = !!docsVelhas[vk];
            h += '<section class="md-arq-bl"><header><b>' + esc(g.nome) + '</b><small>' + esc(g.atuais.length + (g.atuais.length === 1 ? ' documento' : ' documentos')) + '</small></header><ul>' + g.atuais.map(docLinha).join('') + '</ul>' +
              (g.velhas.length ? botao('doc-velhas', esc((ab ? 'Esconder' : 'Ver') + ' as versões anteriores (' + g.velhas.length + ')') + (ab ? ' ▴' : ' ▾'), ' data-v="' + esc(vk) + '" aria-expanded="' + ab + '"', 'small md-arq-velhas') +
                (ab ? '<ul class="md-arq-ant">' + g.velhas.map(docLinha).join('') + '</ul>' : '') : '') + '</section>';
          });
        }
        if (x.envia) h += envioHtml(c, m);
      }
      return h + '</div>';
    }
    // envio (Administrador e engenheiro): os arquivos desta medição, ou a pasta do contrato inteiro com as pastas "Medicao_08_2026-05_<processo>"
    function envioHtml(c, m) {
      if (envia) return '<section class="md-arq-env"><b>Enviando ao Drive…</b><p id="mdArqEnv" role="status">' + esc(envia.txt || '') + '</p>' + botao('doc-env-x', 'Parar depois deste arquivo', '', 'small') + '</section>';
      if (envPlano) {
        var ms = {}, tot = 0;
        envPlano.l.forEach(function (x) { ms[x.n] = (ms[x.n] || 0) + 1; tot += x.f.size; });
        var lista = Object.keys(ms).sort(function (a, b) { return a - b; }).map(function (n) { return n + 'ª: ' + ms[n]; }).join(' · ');
        return '<section class="md-arq-env"><b>' + esc(envPlano.l.length + (envPlano.l.length === 1 ? ' arquivo' : ' arquivos') + ' para o Drive · ' + tamTxt(tot)) + '</b><p>' + esc('Por medição: ' + (lista || 'nenhum') + '. ' + (envPlano.fora ? envPlano.fora + ' fora de uma pasta de medição ficam de fora. ' : '') + 'O que já está no Drive (mesmo nome e tamanho) não sobe de novo.') + '</p>' +
          '<div class="md-arq-env-bt">' + (envPlano.l.length ? botao('doc-env-ok', 'Enviar', '', 'small md-arq-pri') : '') + botao('doc-env-x', 'Cancelar', '', 'small') + '</div></section>';
      }
      return '<section class="md-arq-env"><b>Enviar documentos</b><p>Os arquivos da pasta do processo no SEI e o Resumo da Medição do SIAC. O site separa por assunto pelo nome do arquivo. Na pasta do contrato inteiro, cada pasta "Medicao_08_2026-05_…" vai para a medição dela.</p><div class="md-arq-env-bt">' +
        '<label class="btn small md-arq-file">Arquivos desta medição (' + esc(m.n) + 'ª)<input type="file" id="mdArqArqs" multiple></label>' +
        '<label class="btn small md-arq-file">Pasta do contrato inteiro<input type="file" id="mdArqPasta" webkitdirectory multiple></label></div></section>';
    }
    // "…/Medicao_08_2026-05_50602.001562-2026-15/[02]-x.pdf" -> {n: 8, ref: '2026-05', processo: '50602.001562/2026-15'}
    function pastaMed(caminho) {
      var r = /(?:^|\/)Medi[cç][aã]o_(\d{1,3})_(\d{4}-\d{2})(?:_([0-9.]+)-(\d{4})-(\d{2}))?(?:\/|$)/i.exec(String(caminho || ''));
      return r ? { n: Number(r[1]), ref: r[2], processo: r[3] ? r[3] + '/' + r[4] + '-' + r[5] : '' } : null;
    }
    function planoEnvio(files, c, m, pasta) {
      var l = [], fora = 0;
      [].forEach.call(files, function (f) {
        if (/^(desktop\.ini|thumbs\.db|\.ds_store)$/i.test(f.name) || !f.size) return;
        var pm = pastaMed(f.webkitRelativePath || '');
        if (pasta && !pm) { fora++; return; }
        var mm = pm || { n: Number(m.n), ref: String(m.ref || '').slice(0, 7), processo: '' };
        l.push({ f: f, n: mm.n, ref: mm.ref, processo: mm.processo, assunto: assuntoDe(f.name) });
      });
      l.sort(function (a, b) { return a.n - b.n || cmpTxt(a.f.name, b.f.name); });
      return { c: c, l: l, fora: fora };
    }
    function b64De(blob) {
      return new Promise(function (ok, no) { var r = new FileReader(); r.onload = function () { var s = String(r.result); ok(s.slice(s.indexOf(',') + 1)); }; r.onerror = function () { no(r.error); }; r.readAsDataURL(blob); });
    }
    function deB64(s) { var bin = atob(s), u = new Uint8Array(bin.length); for (var i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i); return u; }
    function envAviso(t) { if (envia) envia.txt = t; var e = document.getElementById('mdArqEnv'); if (e) e.textContent = t; }
    function tentar(fn, n) { return fn().catch(function (e) { if (n > 0 && !(e && e.fatal)) return new Promise(function (ok) { setTimeout(ok, 3000); }).then(function () { return tentar(fn, n - 1); }); throw e; }); }
    function postOk(corpo, ms) {
      return op.docs.post(corpo, ms).then(function (r) {
        if (!r || !r.ok) { var e = new Error((r && r.erro) || 'erro'); e.fatal = /codigo_invalido|sem_permissao|so_engenheiro|pasta_invalida|contrato_invalido|faltam_dados/.test(e.message); throw e; }
        return r;
      });
    }
    function enviarPlano() {
      var p = envPlano, c = p.c, feitos = 0, ja = 0, bytes = 0, tot = 0, i = 0;
      p.l.forEach(function (x) { tot += x.f.size; });
      envPlano = null; envia = { txt: 'Começando…', parar: false }; render();
      var g = geracao;
      function aviso(t) { if (g === geracao) envAviso(t); }   // v433 (Neon, 2ª): o andamento de quem saiu não vai para a tela de quem entrou
      function um() {
        if (i >= p.l.length || !envia || envia.parar || g !== geracao) return Promise.resolve();   // v433: outra pessoa entrou, o envio para
        var x = p.l[i++], f = x.f, n0 = docNum(f.name);
        aviso('Arquivo ' + i + ' de ' + p.l.length + ' (' + x.n + 'ª medição): ' + f.name + ' · ' + tamTxt(bytes) + ' de ' + tamTxt(tot));
        return tentar(function () {
          return postOk({ acao: 'docs_enviar_inicio', contrato: c.id, pasta: op.docs.pasta(c), n: x.n, ref: x.ref, processo: x.processo, assunto: x.assunto, nome: f.name, tamanho: f.size,
            mime: f.type || 'application/octet-stream', descricao: (n0 != null ? '[' + dois(n0) + '] ' : '') + (x.processo ? 'SEI ' + x.processo + ' · ' : '') + x.n + 'ª medição de ' + nome(c) }, 120000);
        }, 2).then(function (r) {
          if (r.ja) { ja++; bytes += f.size; return; }
          var desde = 0;
          function parte() {
            if (desde >= f.size || g !== geracao) return Promise.resolve();   // v433 (Neon, 2ª): outra pessoa entrou, para no pedaço
            var fim = Math.min(f.size, desde + ENV_PARTE);
            return tentar(function () {
              return b64De(f.slice(desde, fim)).then(function (s) { return postOk({ acao: 'docs_enviar_parte', up: r.up, desde: desde, total: f.size, dados: s }, 300000); });
            }, 3).then(function (r2) {
              bytes += fim - desde; desde = fim;
              aviso('Arquivo ' + i + ' de ' + p.l.length + ' (' + x.n + 'ª medição): ' + f.name + ' · ' + tamTxt(bytes) + ' de ' + tamTxt(tot));
              if (r2.fim) { desde = f.size; return; }
              return parte();
            });
          }
          return parte().then(function () { feitos++; });
        }).then(um);
      }
      um().then(function () {
        if (g !== geracao) return;   // v433 (Neon, 2ª): o fim de um envio de quem saiu não mexe na lista nem avisa quem entrou
        var t = feitos + (feitos === 1 ? ' arquivo enviado' : ' arquivos enviados') + (ja ? ', ' + ja + ' já estava' + (ja === 1 ? '' : 'm') + ' no Drive' : '') + (envia.parar ? '. Parado no meio: o resto fica para depois.' : '.');
        envia = null; docs = {}; op.toast(t, 7000);
      }, function (e) {
        if (g !== geracao) return;
        var t = 'O envio parou no arquivo ' + i + ' de ' + p.l.length + ': ' + ((e && e.message) || 'erro') + '. O que subiu fica; mande de novo para continuar.';
        envia = null; docs = {}; op.toast(t, 9000);
      }).then(function () { if (g === geracao && op.ativa()) render(); });
    }
    function docsDe(k) { return (docs[k] && docs[k].l) || []; }
    function docBlob(c, f, prog) {
      if (!docsOk()) return Promise.reject(new Error('sem acesso aos documentos'));
      if (docsCache[f.id]) return Promise.resolve(docsCache[f.id]);
      var partes = [], desde = 0, vazios = 0, g = geracao;   // v433 (Neon): pedaço que chega depois de outra pessoa entrar é jogado fora
      // v348: um pedaço vazio no meio (falha da rede ou do Google) é pedido de novo; arquivo que não chegou inteiro não é guardado nem usado
      function vai() {
        return tentar(function () { return postOk({ acao: 'docs_baixar', contrato: c.id, pasta: op.docs.pasta(c), driveId: f.id, desde: desde }, 300000); }, 2).then(function (r) {
          if (g !== geracao) { var e0 = new Error('outra pessoa entrou'); e0.fatal = true; throw e0; }
          var u = r.dados ? deB64(r.dados) : new Uint8Array(0), tot = Number(r.total);
          if (!isFinite(tot) || tot < 0) throw new Error('o Drive não disse o tamanho do arquivo');
          if (!u.length && desde < tot) {
            if (++vazios > 3) throw new Error('o Drive mandou o arquivo pela metade (' + tamTxt(desde) + ' de ' + tamTxt(tot) + '); tente de novo');
            return new Promise(function (ok) { setTimeout(ok, 1500 * vazios); }).then(vai);
          }
          vazios = 0; partes.push(u); desde += u.length;
          if (prog) prog(desde, tot);
          if (desde < tot) return vai();
          if (desde !== tot) throw new Error('o arquivo veio com ' + tamTxt(desde) + ' e devia ter ' + tamTxt(tot) + '; tente de novo');
          var b = new Blob(partes, { type: r.mime || f.mime || 'application/octet-stream' });
          if (b.size !== tot) throw new Error('o arquivo não chegou inteiro; tente de novo');
          var ks = Object.keys(docsCache); if (ks.length >= 4) delete docsCache[ks[0]];
          docsCache[f.id] = b;
          return b;
        });
      }
      return vai();
    }
    function ocupa(t) {
      docBusy = t; var e = document.getElementById('mdArqProg');
      if (e && e.closest('.md-bv')) { e.textContent = t; return; }   // v433: no "Baixar e ver" a linha existe sempre (vazia some)
      if (e && t) e.textContent = t; else if (op.ativa() && cid && aba === 'arquivos') render();
    }
    function docAcha(id) { var r = null; Object.keys(docs).forEach(function (k) { docsDe(k).forEach(function (f) { if (f.id === id) r = f; }); }); return r; }
    function docBaixar(c, f, ver) {
      if (docBusy) { op.toast('Espere o arquivo que está vindo do Drive.'); return; }
      var g = geracao;   // v433 (Neon, 2ª): o que chega depois de outra pessoa entrar não mexe no andamento nem avisa quem entrou
      ocupa('Trazendo do Drive: ' + docBonito(f.nome) + '…');
      docBlob(c, f, function (a, t) { if (g === geracao) ocupa('Trazendo do Drive: ' + docBonito(f.nome) + ' · ' + tamTxt(a) + ' de ' + tamTxt(t)); }).then(function (b) {
        if (g !== geracao) return;
        ocupa('');
        if (ver) verDoc(f, b); else op.salvar(f.nome, b, 'Arquivo pronto: ' + f.nome);
      }, function (e) { if (g !== geracao) return; ocupa(''); op.toast('Não consegui trazer o arquivo do Drive: ' + ((e && e.message) || 'erro') + '.', 7000); });
    }
    // Ver: PDF e imagem no visor do navegador; a página do SEI (HTML) num quadro sem scripts e sem acesso ao site
    function verDoc(f, b) {
      var t = docFmt(f), url = null;
      if (t !== 'SEI' && t !== 'PDF' && t !== 'IMG') { op.salvar(f.nome, b, 'Arquivo pronto: ' + f.nome); return; }
      var cx = document.createElement('div'), volta = document.activeElement;
      cx.className = 'md-ver'; cx.setAttribute('role', 'dialog'); cx.setAttribute('aria-modal', 'true'); cx.setAttribute('aria-label', docBonito(f.nome));
      cx.innerHTML = '<div class="md-ver-top"><b>' + esc(docBonito(f.nome)) + '</b><span>' + esc(tamTxt(b.size)) + '</span><button type="button" class="btn small" data-v="baixar">Baixar</button><button type="button" class="btn small" data-v="fechar">Fechar</button></div><div class="md-ver-corpo"></div>';
      var corpo = cx.querySelector('.md-ver-corpo');
      function tecla(ev) { if (ev.key === 'Escape') { ev.preventDefault(); ev.stopPropagation(); fecha(); } }
      function fecha() { if (verFecha === fecha) verFecha = null; document.removeEventListener('keydown', tecla, true); cx.remove(); if (url) URL.revokeObjectURL(url); if (volta && volta.focus && document.contains(volta)) volta.focus({ preventScroll: true }); }
      cx.addEventListener('click', function (ev) { var v = ev.target.closest('[data-v]'); if (!v) return; if (v.dataset.v === 'fechar') fecha(); else op.salvar(f.nome, b, 'Arquivo pronto: ' + f.nome); });
      document.addEventListener('keydown', tecla, true);
      if (t === 'SEI') {
        b.arrayBuffer().then(function (ab) {
          var u8 = new Uint8Array(ab), txt = new TextDecoder('utf-8').decode(u8), cs = /<meta[^>]+charset=["']?([\w-]+)/i.exec(txt.slice(0, 3000));
          if (cs && !/utf-?8/i.test(cs[1])) { try { txt = new TextDecoder(cs[1]).decode(u8); } catch (e) { /* fica em utf-8 */ } }
          var fr = document.createElement('iframe'); fr.setAttribute('sandbox', ''); fr.setAttribute('title', docBonito(f.nome)); fr.srcdoc = txt; corpo.appendChild(fr);
        });
      } else {
        url = URL.createObjectURL(b);
        if (t === 'IMG') corpo.innerHTML = '<img alt="' + esc(docBonito(f.nome)) + '" src="' + url + '">';
        else { var fr2 = document.createElement('iframe'); fr2.setAttribute('title', docBonito(f.nome)); fr2.src = url; corpo.appendChild(fr2); }
      }
      if (verFecha) verFecha();   // um visor por vez
      document.body.appendChild(cx); verFecha = fecha;
      cx.querySelector('[data-v="fechar"]').focus();
    }
    function ctSlug(c) { var r = /(\d+)/.exec(nome(c)); return r ? 'CT' + r[1] : slug(nome(c)); }
    function docZip(c, m, leve) {
      var gs = docsGrupos(docsDe(docsKey(c, m))), l = [];
      gs.forEach(function (g) { g.atuais.forEach(function (f) { if (!leve || (f.tamanho || 0) <= DOC_PESADO) l.push({ f: f, pasta: g.nome }); }); });
      if (!l.length || docBusy) return;
      var arqs = [], i = 0, g = geracao;   // v433 (Neon, 2ª): outra pessoa entrou no meio, o .zip para sem tocar no andamento dela
      function vai() {
        if (g !== geracao) { var e0 = new Error('outra pessoa entrou'); e0.fatal = true; return Promise.reject(e0); }
        if (i >= l.length) return Promise.resolve();
        var x = l[i++];
        ocupa('Juntando os documentos: ' + i + ' de ' + l.length + ' · ' + docBonito(x.f.nome));
        return docBlob(c, x.f).then(function (b) { return b.arrayBuffer(); }).then(function (ab) { arqs.push([x.pasta + '/' + x.f.nome, new Uint8Array(ab)]); }).then(vai);
      }
      vai().then(function () { return comPlanilha(); }).then(function (P) {
        if (g !== geracao) return;
        ocupa('');
        var nm = [ctSlug(c), m.n + 'a_medicao', String(m.ref || '').slice(0, 7), leve ? 'leves' : 'documentos'].filter(Boolean).join('_') + '.zip';
        return op.salvar(nm, P.zip(arqs), 'Pacote pronto: ' + nm);
      }).catch(function (e) { if (g !== geracao) return; ocupa(''); op.toast('Não consegui montar o .zip: ' + ((e && e.message) || 'erro') + '.', 7000); });
    }
    // ---------------- v433 (item 17, prancha Downloads 5): botão "Baixar e ver (N)" na ponta da barra das abas da medição aberta.
    // N é o total da aba Arquivos (o mesmo número). No computador abre uma janelinha presa ao botão; no celular, uma folha de baixo.
    // Os 5 mais usados, pelo tipo do documento (o nome, como na aba Arquivos), só os que existem nesta medição: a planilha que o
    // site faz (a mesma do "Baixar Excel"), a memória de cálculo (MP), o Resumo da Medição do SIAC, o boletim de desempenho e o
    // relatório fotográfico do mês. Os documentos vêm do Drive pelo mesmo caminho da aba Arquivos (docs_listar, docs_baixar).
    // "Tudo (.zip)": a planilha e os documentos atuais até 10 MB (DOC_PESADO); os maiores ficam de fora e o pacote diz quais.
    // Veem o botão os mesmos que veem a aba Arquivos; os documentos, os mesmos que veem os do Drive nela (docsOk)
    var bv = false, bvChave = '', bvHist = false, bvTimer = null, bvVisto = false, bvCtx = null;
    // o nome sem a extensão, sem acento, em minúsculas, com hífen, sublinhado e espaços juntos num espaço só
    function bvNome(f) { return semAc(String(f.nome || '').replace(/\.[A-Za-z0-9]{2,5}$/, '')).toLowerCase().replace(/[-_\s]+/g, ' ').trim(); }
    function bvExt(f) { var r = /\.([A-Za-z0-9]{2,5})$/.exec(String(f.nome || '')); return r ? r[1].toLowerCase() : ''; }
    function bvDocs(c, m) { if (!docsOk()) return null; var x = docs[docsKey(c, m)]; return x && x.estado === 'ok' ? x.l : null; }
    function bvNum(f) { var n = docNum(f.nome); return n == null ? -1 : n; }
    function bvData(f) { var r = String(f.nome).match(/\d{4}-\d{2}-\d{2}/g); return r ? r[r.length - 1] : ''; }
    // (Neon) MP, boletim e fotos nunca vêm de trâmite, pagamento, documento da empresa, SIAC, vídeo ou áudio
    var BV_MIDIA = /^(mp4|mp3|m4a|mov|avi|wmv|mkv|3gp|wav|ogg|webm)$/, BV_TRAMITE = /oficio|despacho|memorando|nota tecnica|justificativa|requerimento|carta|atesto|notas? fiscal|nota s fiscal|fatura|issqn|video|audio/;
    var BV_FORA = ['0 SIAC', '3 Pagamento', '4 Relatórios do SIAC', '5 Documentos da empresa', '6 Trâmite no DNIT'];
    var BV_MP = /(^| )mp( |$)|memoria de calculo/, BV_EXEC = /(^| )rdo( |$)|diario de obra|fotografic/;
    // os documentos dos cinco, de uma lista do Drive (sem a planilha, que é do site); ref: a competência da medição. Sem efeito colateral
    // (o c17 testa com os nomes reais da pasta do Drive e com os casos da revisão do Neon)
    function bvEscolhe(l, ref) {
      var r = [], usados = {};
      if (!l || !l.length) return r;
      var ordem = function (a, b) { return bvNum(b) - bvNum(a) || cmpTxt(bvData(b), bvData(a)) || cmpTxt(b.nome, a.nome); };
      var limpo = function (n, f) { return !BV_MIDIA.test(bvExt(f)) && !BV_TRAMITE.test(n) && BV_FORA.indexOf(f.assunto) < 0; };
      var cand = function (fn, ord) { return l.filter(function (f) { return !usados[f.id] && fn(bvNome(f), f); }).sort(ord || ordem); };
      var sei = function (f) { var n = docNum(f.nome); return n != null ? 'SEI [' + dois(n) + ']' : ''; };
      var junta = function () { return [].filter.call(arguments, Boolean).join(' · '); };
      var doc = function (f, t, sub) { usados[f.id] = 1; r.push({ k: 'doc', f: f, fmt: docFmt(f), t: t, sub: sub }); };
      var mp = cand(function (n, f) { return limpo(n, f) && BV_MP.test(n) && !/boletim|check ?list/.test(n) && !BV_EXEC.test(n); })[0];
      if (mp) doc(mp, 'Memória de cálculo (MP)' + (/retificad/.test(bvNome(mp)) ? ' retificada' : ''), junta(sei(mp), tamTxt(mp.tamanho || 0)));
      // o Resumo do SIAC: primeiro o baixado do SIAC pelo site (SIAC_Resumo_Medicao_..._AAAA-MM-DD, o retrato mais novo), pela data e, na
      // mesma data, o de índices definitivos; depois o "Relatório Resumo de Medição" juntado ao SEI, pelo maior número do SEI
      var def = function (f) { var n = bvNome(f); return /definitiv/.test(n) ? 2 : /provisori/.test(n) ? 0 : 1; }, doSite = function (f) { return /^siac resumo medicao/.test(bvNome(f)) ? 1 : 0; };
      var rs = cand(function (n, f) { return !BV_MIDIA.test(bvExt(f)) && !BV_TRAMITE.test(n) && /^siac resumo medicao|resumo d[ae] medicao/.test(n); },
        function (a, b) { return doSite(b) - doSite(a) || cmpTxt(bvData(b), bvData(a)) || def(b) - def(a) || bvNum(b) - bvNum(a) || cmpTxt(b.nome, a.nome); })[0];
      if (rs) doc(rs, 'Resumo da Medição do SIAC', tamTxt(rs.tamanho || 0));
      var bl = cand(function (n, f) { return limpo(n, f) && /boletim de desempenho/.test(n) && !BV_EXEC.test(n); });
      if (bl.length) doc(bl[0], 'Boletim de desempenho' + (/parcial/.test(bvNome(bl[0])) ? ' parcial' : ''), junta(sei(bl[0]), bl.length > 1 ? 'última versão' : tamTxt(bl[0].tamanho || 0)));
      var ft = cand(function (n, f) { return limpo(n, f) && /fotografic/.test(n) && !BV_MP.test(n) && !/boletim|(^| )rdo( |$)|diario de obra/.test(n); })[0];
      if (ft) doc(ft, idx(ref) == null ? 'Relatório fotográfico' : 'Fotos de ' + mesTxt(idx(ref)), junta('relatório fotográfico' + (sei(ft) ? ' do SEI' : ''), tamTxt(ft.tamanho || 0)));
      return r;
    }
    function bvItens(c, d, m) {
      var r = [];
      if (xlsTopoHtml(c, d, m)) {
        var nx = c.tipo === 'conserva' ? xlsCtoN(d, m) : xlsPontosN(d, m);
        r.push({ k: 'xls', fmt: 'XLS', t: 'Planilha da ' + m.n + 'ª medição', sub: nx + ' ' + (c.tipo === 'conserva' ? (nx === 1 ? 'serviço' : 'serviços') : c.tipo === 'oae' ? (nx === 1 ? 'OAE' : 'OAEs') : (nx === 1 ? 'ponto' : 'pontos')) + ' · feita agora' });
      }
      return r.concat(bvEscolhe(bvDocs(c, m), m.ref));
    }
    // o .zip: os documentos atuais (a última versão de cada um) até 10 MB cada e até o teto do pacote (60 MB no celular, 150 MB no
    // computador: o .zip é montado na memória do navegador); o resto fica de fora, com o motivo. Nomes sem "/" e sem repetir
    var BV_TETO_CEL = 60 * 1048576, BV_TETO_PC = 150 * 1048576;
    function bvZipPlano(l, teto) {
      if (!l || !l.length) return null;
      var r = { leves: [], pesados: [], tam: 0, teto: teto }, vistos = {};
      var limpaNome = function (s) { return String(s || '').replace(/[\/\\]+/g, '-').replace(/^\.+/, '_').trim() || 'arquivo'; };
      docsGrupos(l).forEach(function (g) {
        g.atuais.forEach(function (f) {
          var t = f.tamanho || 0;
          if (t > DOC_PESADO) { r.pesados.push({ f: f, motivo: 'acima de 10 MB' }); return; }
          if (r.tam + t > teto) { r.pesados.push({ f: f, motivo: 'passaria do limite de ' + Math.round(teto / 1048576) + ' MB do .zip' }); return; }
          var cam = limpaNome(g.nome) + '/' + limpaNome(f.nome), base = cam, i = 2;
          while (vistos[cam.toLowerCase()]) { cam = base.replace(/(\.[A-Za-z0-9]{2,5})?$/, function (x) { return ' (' + i + ')' + x; }); i++; }
          vistos[cam.toLowerCase()] = 1;
          r.leves.push({ f: f, pasta: g.nome, cam: cam }); r.tam += t;
        });
      });
      return r;
    }
    function bvZipInfo(c, m) { return bvZipPlano(bvDocs(c, m), celular() ? BV_TETO_CEL : BV_TETO_PC); }
    function bvForaTxt(info) { return info.pesados.map(function (x) { return docBonito(x.f.nome) + ' (' + tamTxt(x.f.tamanho || 0) + ', ' + x.motivo + ')'; }).join('; '); }
    function bvLinha(it, m, cel) {
      var ac;
      if (it.k === 'xls') ac = botao('seg-xls', IC_BAIXA, ' data-n="' + esc(m.n) + '" aria-label="' + esc('Baixar a planilha da ' + m.n + 'ª medição (Excel)') + '" title="Baixar"', 'small md-bv-bx');
      else ac = (!cel && /^(PDF|SEI|IMG)$/.test(it.fmt) ? botao('doc-ver', 'Ver', ' data-id="' + esc(it.f.id) + '" aria-label="' + esc('Ver ' + it.t) + '"', 'small md-bv-ver') : '') +
        botao('doc-baixar', IC_BAIXA, ' data-id="' + esc(it.f.id) + '" aria-label="' + esc('Baixar ' + it.t) + '" title="Baixar"', 'small md-bv-bx');
      return '<li class="md-bv-li">' + fmtTag(it.fmt) + '<span class="md-bv-t"><b>' + esc(it.t) + '</b><small>' + esc(it.sub) + '</small></span><span class="md-bv-ac">' + ac + '</span></li>';
    }
    function bvCorpo(c, m, n, itens, cel) {
      var x = docs[docsKey(c, m)], info = op.salvar ? bvZipInfo(c, m) : null, h = '<p class="md-arq-prog" id="mdArqProg" role="status">' + esc(docBusy) + '</p>';
      if (docsOk() && (!x || x.estado === 'carregando')) h += '<p class="md-bv-msg">Procurando os documentos desta medição no Drive da equipe…</p>';
      else if (docsOk() && x.estado === 'erro') h += '<p class="md-bv-msg">' + esc(x.erro === 'sem_permissao' ? 'Seu acesso não abre os documentos deste contrato.' : 'Não consegui ler o Drive agora: os documentos estão em "Ver todos".') + '</p>';
      h += '<ul class="md-bv-l">' + itens.map(function (it) { return bvLinha(it, m, cel); }).join('') + '</ul><div class="md-bv-pe">' +
        botao('bv-todos', esc('Ver todos os ' + n + (cel ? (n === 1 ? ' arquivo' : ' arquivos') : '')) + ' ›', ' aria-label="' + esc('Ver todos os ' + n + (n === 1 ? ' arquivo' : ' arquivos') + ' na aba Arquivos') + '"', 'small md-bv-todos');
      if (info && info.leves.length) {
        var dz = 'Baixar tudo num .zip: ' + (xlsTopoHtml(c, dado(c), m) ? 'a planilha e ' : '') + info.leves.length + (info.leves.length === 1 ? ' documento' : ' documentos') + ' (' + tamTxt(info.tam) + ')' + (info.pesados.length ? '; ficam de fora: ' + bvForaTxt(info) : '');
        h += botao('bv-zip', IC_BAIXA + '<span>' + esc('Tudo (.zip)' + (cel ? ' · ' + tamTxt(info.tam) + (info.pesados.length ? ' sem os pesados' : '') : '')) + '</span>', ' aria-label="' + esc(dz) + '" title="' + esc(dz) + '"', 'small md-bv-zip');
      }
      h += '</div>';
      if (info && info.leves.length && info.pesados.length) h += '<p class="md-bv-nota">' + esc('Fora do .zip: ' + bvForaTxt(info) + '. Estão em "Ver todos".') + '</p>';
      return h;
    }
    function bvPopHtml(c, m, n, itens) {
      return '<div class="md-bv md-bv-pop" id="mdBv" role="dialog" aria-labelledby="mdBvT"><p class="md-bv-h" id="mdBvT"><b>' + esc('Mais usados da ' + m.n + 'ª') + '</b> · ' + esc(n + (n === 1 ? ' arquivo' : ' arquivos') + ' no total') + '</p>' + bvCorpo(c, m, n, itens, false) + '</div>';
    }
    function bvFolhaHtml(c, m, n, itens) {
      return '<div class="esc md-bv-folha"><div class="esc-f md-bv" id="mdBv" role="dialog" aria-modal="true" aria-labelledby="mdBvT" tabindex="-1"><div class="esc-top"><div><h2 id="mdBvT">' + esc('Baixar e ver · ' + m.n + 'ª medição') + '</h2></div>' +
        '<button type="button" class="esc-x" data-md="bv-x" aria-label="Fechar">×</button></div>' + bvCorpo(c, m, n, itens, true) + '</div></div>';
    }
    // v433 (Neon): a janelinha cabe na tela: abre para cima quando falta espaço embaixo e há mais em cima; a altura fica limitada
    // ao espaço que sobra (com rolagem dentro dela). Refeita ao abrir, a cada desenho e quando a janela muda de tamanho
    function bvPosiciona() {
      var p = host.querySelector('.md-bv-pop'), bt = host.querySelector('[data-md="bv"]');
      if (!p || !bt) return;
      p.classList.remove('md-bv-cima'); p.style.maxHeight = '';
      // o que fica preso no alto da tela: a barra do topo (celular) ou a barra do contrato (#ctBar, computador)
      var r = bt.getBoundingClientRect(), topo = 0;
      [].forEach.call(document.querySelectorAll('.topbar, #ctBar'), function (e) { var cs = getComputedStyle(e), q = e.getBoundingClientRect(); if ((cs.position === 'sticky' || cs.position === 'fixed') && q.height && q.top <= 1) topo = Math.max(topo, q.bottom); });
      var baixo = window.innerHeight - r.bottom - 14, cima = r.top - topo - 14, h = p.scrollHeight;
      var sobe = h > baixo && cima > baixo;
      if (sobe) p.classList.add('md-bv-cima');
      p.style.maxHeight = Math.max(120, Math.floor(sobe ? cima : baixo)) + 'px';
    }
    if (window.addEventListener) window.addEventListener('resize', function () { if (bv === 'pop') bvPosiciona(); });
    function bvRotulo(m, n) { return 'Baixar e ver: ' + n + (n === 1 ? ' arquivo' : ' arquivos') + ' da ' + m.n + 'ª medição'; }
    // na barra das abas; escondido enquanto não há nenhum dos cinco (a planilha não sai, os documentos ainda não chegaram)
    function bvBotaoHtml(c, d, m, n, itens) {
      var cel = celular(), k = c.id + '|' + m.n;
      if (bv && bvChave === k && itens.length) bvVisto = true;
      bvCtx = { cid: c.id, n: String(m.n) };
      var ab = bvVisto && !!bv;
      return '<div class="md-bv-w"' + (itens.length ? '' : ' hidden') + '>' + botao('bv', IC_BAIXA + (cel ? '<span class="md-bv-n">' + n + '</span>' : '<span><span class="md-bv-rot">Baixar e ver (</span><span class="md-bv-n">' + n + '</span><span class="md-bv-rot">)</span></span><span class="md-bv-seta" aria-hidden="true">' + (ab ? '▴' : '▾') + '</span>'),
        ' id="mdBvBt" aria-haspopup="dialog" aria-expanded="' + ab + '"' + (ab ? ' aria-controls="mdBv"' : '') + ' aria-label="' + esc(bvRotulo(m, n)) + '"', 'md-bv-bt') + (ab && bv === 'pop' ? bvPopHtml(c, m, n, itens) : '') + '</div>';
    }
    // a medição aberta é esta? (o Drive responde depois; a pessoa pode ter ido para outra)
    function bvAqui(c, m) { return op.ativa() && cid === c.id && secao === 'med' && bvCtx && bvCtx.cid === c.id && bvCtx.n === String(m.n); }
    // os documentos chegaram sem desenhar a tela de novo (o foco e o que está aberto ficam): o número do botão e da aba Arquivos
    function bvAtualiza(c, m) {
      var d = dado(c), w = host.querySelector('.md-bv-w'); if (!d || !w || !bvAqui(c, m)) return;
      var n = nArquivos(c, d, m), it = bvItens(c, d, m), bt = w.querySelector('[data-md="bv"]');
      w.hidden = !it.length;
      [].forEach.call(w.querySelectorAll('.md-bv-n'), function (e) { e.textContent = n; });
      if (bt) bt.setAttribute('aria-label', bvRotulo(m, n));
      var t = host.querySelector('[data-md="aba"][data-v="arquivos"]');
      if (t) { t.setAttribute('aria-label', 'Arquivos da medição (' + n + ')'); var sp = t.querySelector('span'); if (sp && !celular()) sp.textContent = 'Arquivos (' + n + ')'; }
    }
    // os documentos são lidos logo que a medição abre (para o número do botão), um pouco depois, para não ler as que só passam
    function bvCarregaDepois(c, m) {
      if (!docsOk() || docs[docsKey(c, m)]) return;
      clearTimeout(bvTimer);
      bvTimer = setTimeout(function () { if (bvAqui(c, m) && !docs[docsKey(c, m)]) docsCarregar(c, m); }, 600);
    }
    function abreBv() {
      var c = contrato(cid), d = c && dado(c), m = d && aberta(d);
      if (!m) return;
      bv = celular() ? 'folha' : 'pop'; bvChave = c.id + '|' + m.n;
      // (Neon) de novo só sem lista ou com erro que não seja falta de permissão (cada clique não vai ao Apps Script)
      var x0 = docs[docsKey(c, m)];
      if (docsOk() && (!x0 || (x0.estado === 'erro' && x0.erro !== 'sem_permissao'))) docsCarregar(c, m, true);
      // o Voltar do Android fecha a folha (e não sai da tela), como na folha de escolher a medição
      if (bv === 'folha') { try { history.pushState(estadoFolha(), ''); bvHist = true; } catch (e) { bvHist = false; } }
      render();
      if (bv === 'folha') { var f = host.querySelector('.md-bv-folha .esc-f'); if (f) f.focus({ preventScroll: true }); }
      else { var p = host.querySelector('.md-bv-pop button'); if (p) p.focus({ preventScroll: true }); }
    }
    // foco: devolve ao botão; viaVoltar: o Voltar já tirou a entrada do histórico
    function fechaBv(foco, viaVoltar) {
      if (!bv) return;
      var era = bv; bv = false; bvChave = '';
      if (era === 'folha') {
        var el = host.querySelector('.md-bv-folha'); if (el) el.parentNode.removeChild(el);
        if (bvHist && !viaVoltar && history.state && history.state.mdFolha && !(op.camada && op.camada())) { folhaPula = true; try { history.back(); } catch (e) { folhaPula = false; } }
        bvHist = false;
      } else { var p = host.querySelector('.md-bv-pop'); if (p) p.parentNode.removeChild(p); }
      if (aba === 'arquivos' && docBusy && op.ativa() && cid) render();   // a linha do andamento volta para a aba Arquivos
      var bt = host.querySelector('[data-md="bv"]');
      if (bt) {
        bt.setAttribute('aria-expanded', 'false'); bt.removeAttribute('aria-controls');
        var s = bt.querySelector('.md-bv-seta'); if (s) s.textContent = '▾';
        if (foco) bt.focus({ preventScroll: true });
      }
    }
    function bvZip(c, d, m) {
      var info = bvZipInfo(c, m), g = geracao, qual = '.zip da ' + m.n + 'ª: ';
      if (!info || !info.leves.length || !op.salvar) return;
      if (docBusy) { op.toast('Espere o arquivo que está vindo do Drive.'); return; }
      var arqs = [], i = 0, semPlan = '';
      ocupa(qual + 'montando a planilha…');
      var plan = xlsTopoHtml(c, d, m) ? baixarXls(c, d, '', m, 'med', true).then(function (x) {
        if (x) return x.blob.arrayBuffer().then(function (ab) { arqs.push([x.nome, new Uint8Array(ab)]); });
      }, function (e) { semPlan = (e && e.message) || 'erro'; }) : Promise.resolve();
      function vai() {
        // v433 (Neon, 2ª): outra pessoa entrou no meio: para antes do passo (sem ocupa nem docBlob na vez dela; o docBusy fica livre)
        if (g !== geracao) { var e0 = new Error('outra pessoa entrou'); e0.fatal = true; return Promise.reject(e0); }
        if (i >= info.leves.length) return Promise.resolve();
        var x = info.leves[i++];
        ocupa(qual + 'juntando os documentos, ' + i + ' de ' + info.leves.length + ' · ' + docBonito(x.f.nome));
        return docBlob(c, x.f).then(function (b) { return b.arrayBuffer(); }).then(function (ab) { arqs.push([x.cam, new Uint8Array(ab)]); }).then(vai);
      }
      plan.then(vai).then(function () { return comPlanilha(); }).then(function (P) {
        if (g !== geracao) return;   // outra pessoa entrou no meio: nada é salvo
        ocupa('');
        if (info.pesados.length) arqs.push(['LEIA - fora do pacote.txt', 'Ficaram fora deste .zip (baixe-os um a um na aba Arquivos da medição):\r\n' +
          info.pesados.map(function (x) { return '- ' + x.f.nome + ' (' + tamTxt(x.f.tamanho || 0) + ', ' + x.motivo + ')'; }).join('\r\n') + '\r\n']);
        var nm = [ctSlug(c), m.n + 'a_medicao', String(m.ref || '').slice(0, 7), 'tudo'].filter(Boolean).join('_') + '.zip';
        var msg = 'Pacote pronto: ' + nm + (info.pesados.length ? '. Ficaram de fora: ' + bvForaTxt(info) + '.' : '') + (semPlan ? ' A planilha não entrou: ' + semPlan + '.' : '');
        return Promise.resolve(op.salvar(nm, P.zip(arqs), msg)).then(function () { avisaAbas(); });
      }).catch(function (e) { if (g !== geracao) return; ocupa(''); op.toast('Não consegui montar o .zip da ' + m.n + 'ª: ' + ((e && e.message) || 'erro') + '.', 7000); });
    }
    // os arquivos que o site faz na hora
    function xlsOcorr(P, c, d, m, l) {
      var E = P.E, sv = {}, linhasX;
      (d.an.servicos || []).forEach(function (s) { sv[String(s.id)] = s; });
      var rows = l.filter(function (o) { return String(o[0]) === String(m.n); });
      if (!rows.length) return null;
      rows.sort(function (a, b) { return (numero(a[2]) || 0) - (numero(b[2]) || 0) || cmpTxt(String(a[1]), String(b[1])); });
      linhasX = [[{ v: [nome(c), m.n + 'ª medição', mesTxt(idx(m.ref)), 'ocorrências km a km da memória de cálculo'].join(' · '), e: E.sTitulo }], [],
        ['Código', 'Serviço', 'Unidade', 'km inicial', 'km final', 'Lado', 'Quantidade', 'Local', 'Página da MP'].map(function (t) { return { v: t, e: E.sCab }; })];
      rows.forEach(function (o) {
        var s = sv[String(o[1])] || { id: o[1], nome: o[1] }, i = servInfo(c, s);
        linhasX.push([{ v: codXls(i.cod), e: E.sCentro }, { v: i.nome, e: E.sTxt }, { v: i.un, e: E.sCentro }, { v: numero(o[2]), e: E.sQtd }, { v: numero(o[3]), e: E.sQtd },
          { v: o[4] || '', e: E.sCentro }, { v: numero(o[5]), e: E.sQtd }, { v: o[6] || '', e: E.sTxt }, { v: o[7] == null ? '' : o[7], e: E.sCentro }]);
      });
      return { nome: [ctSlug(c), m.n + 'a_' + String(m.ref || '').slice(0, 7), 'ocorrencias'].join('_') + '.xlsx',
        abas: [{ nome: 'Ocorrências ' + m.n + 'ª', cols: [10, 50, 8, 11, 11, 7, 13, 40, 10], linhas: linhasX, mesclar: ['A1:I1'] }] };
    }
    function xlsAvisos(P, c, m, als) {
      var E = P.E, nomes = { siac: 'SIAC', fiscal: 'Conferir com a fiscalização', despacho: 'MP × despacho', dimensao: 'Dimensão fora do comum', fora: 'Fora do trecho', memoria: 'Memória de cálculo', repetido: 'Linha repetida', retificacao: 'Retificação', estorno: 'Estorno', quantidade: 'Quantidade' };
      var linhasX = [[{ v: [nome(c), m.n + 'ª medição', mesTxt(idx(m.ref)), 'avisos da conferência'].join(' · '), e: E.sTitulo }], [], ['Tipo', 'Código', 'Aviso'].map(function (t) { return { v: t, e: E.sCab }; })];
      als.forEach(function (a) { linhasX.push([{ v: nomes[a.tipo] || a.tipo || 'Aviso', e: E.sTxt }, { v: a.cod ? codXls(String(a.cod)) : '', e: E.sCentro }, { v: a.motivo || '', e: E.sTxt }]); });
      return { nome: [ctSlug(c), m.n + 'a_' + String(m.ref || '').slice(0, 7), 'avisos'].join('_') + '.xlsx',
        abas: [{ nome: 'Avisos ' + m.n + 'ª', cols: [26, 12, 120], linhas: linhasX, mesclar: ['A1:C1'] }] };
    }
    function xlsDesemp(P, c, m, dd) {
      var E = P.E, linhasX = [[{ v: [nome(c), m.n + 'ª medição', mesTxt(idx(m.ref)), 'desempenho'].join(' · '), e: E.sTitulo }], [],
        [{ v: 'Extensão (km)', e: E.sCab }, { v: numero(dd.ext), e: E.sQtd }], [{ v: 'Atendida (km)', e: E.sCab }, { v: numero(dd.atendida), e: E.sQtd }], [],
        ['Indicador', 'Extensão', 'Atendida', 'Coeficiente', 'Peso', 'Fator'].map(function (t) { return { v: t, e: E.sCab }; })];
      Object.keys(dd.ind || {}).forEach(function (k) { var x = dd.ind[k] || {}; linhasX.push([{ v: k.replace(/_/g, ' '), e: E.sTxt }, { v: numero(x.ext != null ? x.ext : x.extDeclarada), e: E.sQtd }, { v: numero(x.atendida != null ? x.atendida : x.atendidaDeclarada), e: E.sQtd }, { v: numero(x.coef), e: E.sQtd }, { v: numero(x.peso), e: E.sQtd }, { v: numero(x.fator), e: E.sQtd }]); });
      return { nome: [ctSlug(c), m.n + 'a_' + String(m.ref || '').slice(0, 7), 'desempenho'].join('_') + '.xlsx',
        abas: [{ nome: 'Desempenho ' + m.n + 'ª', cols: [28, 12, 12, 12, 10, 10], linhas: linhasX, mesclar: ['A1:F1'] }] };
    }
    function baixarGerado(qual, c, d, m) {
      comPlanilha().then(function (P) {
        if (qual === 'avisos') return xlsAvisos(P, c, m, avisos(d, m.n));
        if (qual === 'desemp') return xlsDesemp(P, c, m, d.an.desempenho[m.n]);
        ocupa('Lendo as ocorrências do banco…');
        return op.ocorr(c).then(function (l) { ocupa(''); return xlsOcorr(P, c, d, m, Array.isArray(l) ? l : []); }, function (e) { ocupa(''); throw e; });
      }).then(function (x) {
        if (!x) { op.toast('Sem ocorrências desta medição no banco.'); return; }
        return comPlanilha().then(function (P) { return op.salvar(x.nome, P.xlsx(x.abas), 'Planilha pronta: ' + x.nome); });
      }).catch(function (e) { op.toast('Não foi possível montar a planilha: ' + ((e && e.message) || e), 6000); });
    }

    function mil(v) { return v === 0 ? '0' : fmtN(Math.round(v / 1000)); }
    // Por mês (v431, item 10): o quadrado mostra o número da medição (o valor e o pagamento vão no nome falado e no title). No
    // celular (até 700 px) 6 meses com o contrato parado à esquerda e, embaixo de cada contrato, uma linha curta com Medido, Empenho
    // e Fim; no computador 12 meses fechados e o mês em andamento, a barra do total e as colunas Medido (PI), Empenho e Fim, com as
    // mesmas contas do cartão da aba Por contrato (v430). No alto, o resumo do mês escolhido; embaixo da grade, a legenda
    var TIPOS = [['conserva', 'Conservação', 'Cons.'], ['pc', 'Pontos críticos', 'PC'], ['oae', 'OAEs', 'OAE'], ['sinal', 'Sinalização', 'Sinal.'], ['sup', 'Supervisão', 'Superv.']];
    function tipoChave(c) { return ehSup(c) ? 'sup' : c.tipo === 'oae' ? 'oae' : sinal(c) ? 'sinal' : c.tipo === 'conserva' ? 'conserva' : 'pc'; }
    function tipoNome(c, i) { var k = tipoChave(c); return TIPOS.filter(function (t) { return t[0] === k; })[0][i]; }
    function loteCurto(c) { var m = /lote\s*(\d+|único|unico)/i.exec(String(c.lote || '')); return !m ? '' : /^\d/.test(m[1]) ? 'L' + m[1] : 'Único'; }
    function curto(c) { return nome(c).replace(/\/\d{4}$/, ''); }
    function celular() { return !!(mqCel && mqCel.matches); }
    // ok/zero: tem medição · antes: antes da 1ª · andamento: o mês corrente, sem medição · sem: buraco entre medições ·
    // falta: depois da última, ainda não saiu no SIAC · fim: depois do fim da execução. O fim (f) é o mesmo da coluna Fim
    // (fimMes, prazosCt: SIAC e prazos confirmados); o d.fim do cartão, que aceita o prazo previsto, fica só na previsão (Neon, v431)
    function fimMes(c, d) { return idx(prazosCt(c, d).exe); }
    function zerada(cell) { return cell.ms.every(function (m) { return valor(m.total) === 0; }); }
    function estadoMes(d, i, f) {
      var cell = d.porMes[i];
      if (cell) return zerada(cell) ? 'zero' : 'ok';
      if (!d.comps.length || i < d.comps[0]) return 'antes';
      if (i >= hoje()) return 'andamento';
      if (i > d.comps[d.comps.length - 1]) return f != null && i > f ? 'fim' : 'falta';
      return 'sem';
    }
    function nCt(n) { return n + (n === 1 ? ' contrato' : ' contratos'); }
    function faltamTxt(n) { return n === 1 ? 'falta 1' : 'faltam ' + n; }
    // o número no quadrado: a medição do mês ("41ª"); duas no mesmo mês, a primeira e quantas mais ("41ª +1")
    function numQuad(cell) { return cell.ms[0].n + 'ª' + (cell.ms.length > 1 ? ' +' + (cell.ms.length - 1) : ''); }
    // as três colunas novas, pelas funções do cartão: o % medido (PI) e a barra, o saldo de empenho do SIAC e o fim da execução
    // (vermelho com até 90 dias ou vencido, como o selo e o compacto)
    function colMedido(d) { return d.pi > 0 ? { pct: pctCurto(d.total / d.pi * 100), larg: largura(d.total / d.pi * 100) } : null; }
    function colEmpenho(d) {
      var e = empMed(d);
      if (!e) return { txt: '—', tom: '', tip: d.an.siac ? 'Sem saldo de empenho na leitura do SIAC' : 'Sem leitura do SIAC' };
      return e.saldo === 0 ? { txt: 'zerado', tom: 'dg', tip: 'Saldo de empenho zerado no SIAC' } : { txt: compacto(e.saldo), tom: '', tip: 'Saldo de empenho no SIAC: ' + dinheiro(e.saldo) };
    }
    function colFim(c, d) {
      var p = prazosCt(c, d), ne = dias(p.exe);
      if (!p.exe) return { txt: '—', tom: '', mes: null, tip: 'Sem a data do fim da execução' };
      return { txt: dataTxt(p.exe), tom: ne != null && ne <= 90 ? 'dg' : '', mes: idx(p.exe), tip: 'Fim da execução ' + dataTxt(p.exe) + ' · ' + diasTxt(ne) };
    }
    function valorMes(v) { return Math.abs(v) >= 1000000 ? 'R$ ' + decimal(v / 1000000, 1) + ' mi' : Math.abs(v) >= 1000 ? 'R$ ' + decimal(v / 1000, 1) + ' mil' : dinheiro(v); }
    // o mês que abre: o último mês fechado com as medições de todos no SIAC (nenhum contrato faltando), procurado só nos 12 últimos
    // meses fechados; sem ele, o mais recente com medição. Vale até a pessoa escolher um mês (mesManual) e é refeito a cada desenho,
    // porque os contratos chegam um a um (Neon, v431)
    function mesPadrao(cs, min, recente) {
      function completo(i) { var s = resumoMes(cs, i); return s.k > 0 && s.nf === 0; }
      for (var i = Math.min(recente, hoje() - 1); i >= Math.max(min, hoje() - 12); i--) if (completo(i)) return i;
      return recente;
    }
    // o resumo do mês: o total medido (PI), quantos mediram e quantos estavam em contrato no mês (sem os de antes da 1ª e os de depois do fim)
    function resumoMes(cs, i) {
      var s = { tot: 0, k: 0, nf: 0, m: 0 };
      cs.forEach(function (c) {
        var d = dado(c), f = fimMes(c, d), e = estadoMes(d, i, f);
        if (e === 'ok' || e === 'zero') { s.tot += d.porMes[i].total; s.k++; } else if (e === 'falta') s.nf++;
        if (e !== 'antes' && e !== 'fim' && !(e === 'andamento' && f != null && i > f)) s.m++;
      });
      return s;
    }
    function mensalHtml(cs) {
      var min = null, recente = null;
      cs.forEach(function (c) { var d = dado(c); if (!d || !d.comps.length) return; min = min == null ? d.comps[0] : Math.min(min, d.comps[0]); recente = recente == null ? d.comps[d.comps.length - 1] : Math.max(recente, d.comps[d.comps.length - 1]); });
      if (min == null) return cabecalho(cs) + vazio('Aguardando medições com competência registrada.') + '<div class="md-cards">' + cs.filter(function (c) { return !semMedicoes(c); }).map(cartao).join('') + '</div>' + semMedicoesHtml(cs, false);
      var corrente = hoje(), max = Math.max(corrente, recente);
      var todos = cs.filter(function (c) { var d = dado(c); return d && d.ms.length; });
      if (!mesManual || mesSel == null) mesSel = mesPadrao(todos, min, recente);
      var presentes = TIPOS.filter(function (t) { return todos.some(function (c) { return tipoChave(c) === t[0]; }); });
      if (tipoMes && !presentes.some(function (t) { return t[0] === tipoMes; })) tipoMes = '';
      var carregados = todos.filter(function (c) { return !tipoMes || tipoChave(c) === tipoMes; });
      var cel = celular(), span = cel ? 6 : 13;
      var de = janela == null ? Math.max(min, max - span + 1) : Math.max(min, Math.min(janela, Math.max(min, max - span + 1))), fim, cols = [];
      // sem a janela escolhida, o mês escolhido fica à vista (no celular, 6 meses, ele pode ser anterior aos 6 últimos)
      if (janela == null && mesSel < de) de = Math.max(min, mesSel);
      fim = Math.min(max, de + span - 1);
      for (var i = de; i <= fim; i++) cols.push(i);
      var consultas = [];
      todos.forEach(function (c) { var s = dado(c).an.siac, q = s && s.consulta; if (q && consultas.indexOf(q) < 0) consultas.push(q); });
      var consultaTxt = consultas.length ? ' (consulta de ' + consultas.sort().map(dataTxt).join(', ') + ')' : '';
      function stat(i) { return resumoMes(carregados, i); }
      var st = {}; cols.forEach(function (i) { st[i] = stat(i); });
      var topo = Math.max.apply(null, cols.map(function (i) { return st[i].tot; })) || 1;
      var h = cabecalho(cs);
      var chips = [['', 'Todos', todos.length]].concat(presentes.map(function (t) { return [t[0], t[1], todos.filter(function (c) { return tipoChave(c) === t[0]; }).length]; }));
      h += '<div class="md-mes-ctl">' + (presentes.length > 1 ? '<div class="md-chips" role="group" aria-label="Tipo de contrato">' + chips.map(function (t) {
        return botao('tipomes', esc(t[1]) + '<small>' + t[2] + '</small>', ' data-v="' + t[0] + '" aria-pressed="' + (tipoMes === t[0]) + '"', 'md-chip');
      }).join('') + '</div>' : '') + '<div class="md-links md-janela">' + botao('janela', cel ? '‹' : '← Anteriores', ' data-v="' + (de - span) + '" data-p="ant"' + (cel ? ' aria-label="Anteriores" title="Anteriores"' : '') + (de <= min ? ' disabled' : '')) +
        (cel ? '<span>' + esc(mesTxt(de) + ' a ' + mesTxt(fim)) + '</span>' : '') + botao('janela', cel ? '›' : 'Mais recentes →', ' data-v="' + (de + span) + '" data-p="prox"' + (cel ? ' aria-label="Mais recentes" title="Mais recentes"' : '') + (fim >= max ? ' disabled' : '')) + '</div></div>';
      // o resumo do mês escolhido (o mês escolhido também é o da lista embaixo da grade: "Ver a lista do mês" leva até ela)
      var sR = stat(mesSel), andR = mesSel >= corrente;
      h += '<section class="card md-mes-res" aria-label="Mês escolhido"><div class="md-mes-res-l"><span class="md-mes-res-r">Mês escolhido: <b>' + esc(mesTxt(mesSel)) + '</b>' + (andR ? ' <small>(em andamento)</small>' : '') + '</span>' +
        '<span class="md-mes-res-n"><b title="' + esc(dinheiro(sR.tot) + ' (PI)') + '">' + esc(valorMes(sR.tot)) + '</b> medido (PI) no mês</span>' +
        '<span class="md-mes-res-n"><b>' + sR.k + ' de ' + sR.m + '</b> ' + (sR.m === 1 ? 'contrato' : 'contratos') + ' com medição no mês</span>' +
        botao('vermes', 'Ver a lista do mês <span aria-hidden="true">↓</span>', '', 'ghost md-mes-res-bt') + '</div>' +
        '<p class="md-mes-ajuda">' + (cel ? 'Toque no nome de um mês para trocar. Toque num quadrado para abrir a medição; o valor e o pagamento estão na lista do mês, embaixo da grade.'
          : 'Clique no nome de um mês para trocar. Passe sobre um quadrado para ver valor e pagamento; clique nele para abrir a medição. As barras em cima são o total de cada mês.') + '</p></section>';
      h += '<div class="card md-scroll md-matriz-scroll ' + (cel ? 'md-cel' : 'md-pc') + '" tabindex="0" role="region" aria-label="Calendário de medições, com rolagem horizontal"><table class="md-matriz"><caption class="sr-only">Número da medição por contrato e competência; o nome de cada quadrado diz o valor e o pagamento</caption><thead><tr><th scope="col" class="md-nm">' + (cel ? '' : 'Contrato') + '</th>' + cols.map(function (i) {
        var s = st[i], and = i >= corrente, parc = !and && s.nf > 0, sub = and ? '' : parc ? faltamTxt(s.nf) : s.m ? s.k + '/' + s.m : '';
        var tot = 'Total de ' + mesTxt(i) + ': ' + dinheiro(s.tot) + ' PI' + (and ? ' (mês em andamento)' : parc ? ' (parcial)' : '');
        var rot = mesTxt(i) + (and ? ', mês em andamento' : '') + (s.m ? ', ' + s.k + ' de ' + nCt(s.m) + ' com medição' : '') + (parc ? ', ' + faltamTxt(s.nf) + ' no SIAC' : '');
        return '<th scope="col">' + (cel ? '' : '<button type="button" class="md-barra-mes" data-md="mes" data-v="' + i + '" aria-pressed="' + (i === mesSel) + '" aria-label="' + esc(tot) + '" title="' + esc(tot) + '"><i class="' + (i === mesSel ? 's' : parc || and ? 'p' : '') + '" style="height:' + Math.max(2, s.tot / topo * 44).toFixed(1) + 'px"></i></button>') +
          botao('mes', esc(mesTxt(i) + (and ? '*' : '')) + '<small>' + (sub || '&nbsp;') + '</small>', ' data-v="' + i + '" aria-pressed="' + (i === mesSel) + '" aria-label="' + esc(rot) + '"', 'md-mh' + (parc ? ' parc' : '')) + '</th>';
      }).join('') + (cel ? '' : '<th scope="col" class="md-x md-x-med">Medido (PI)<small>do contrato</small></th><th scope="col" class="md-x">Empenho<small>saldo no SIAC</small></th><th scope="col" class="md-x">Fim<small>da execução</small></th>') + '</tr></thead><tbody>';
      var temApagar = false;
      function tomCls(t) { return t ? ' class="md-tom-' + t + '"' : ''; }
      function semTxt(o, sr) { return o.txt === '—' ? '<span aria-hidden="true">—</span><span class="sr-only">' + esc(sr || o.tip) + '</span>' : esc(o.txt); }
      carregados.forEach(function (c) {
        var d = dado(c), consulta = d.an.siac && d.an.siac.consulta, lt = loteCurto(c), md = colMedido(d), em = colEmpenho(d), fm = colFim(c, d), fI = fm.mes;
        h += '<tr data-cid="' + esc(c.id) + '"><th scope="row" class="md-nm" title="' + esc(nome(c)) + '">' + (cel ? '<b>' + esc(curto(c).replace(/^CT /, '')) + '</b><small>' + esc(tipoNome(c, 2) + (lt && c.tipo !== 'oae' ? ' · ' + lt : '')) + '</small>'
          : esc(curto(c)) + '<small>' + esc(c.tipo === 'oae' ? 'OAEs' : [c.lote, tipoCurto(c)].filter(Boolean).join(' · ')) + '</small>') + '</th>' + cols.map(function (i) {
          var e = estadoMes(d, i, fI), cell = d.porMes[i], txt = '', cls, tip = nome(c) + ', ';
          if (cell) {
            txt = numQuad(cell); cls = e === 'zero' ? 'md-zero' : 'md-med';
            tip += cell.ms.map(function (m) { return m.n + 'ª'; }).join(' e ') + (cell.ms.length > 1 ? ' medições, ' : ' medição, ') + mesTxt(i) + ': ' + cell.ms.map(function (m) {
              var v = valor(m.total), pt = pagTxt(d, m);
              return (cell.ms.length > 1 ? m.n + 'ª ' : '') + (m.retificada ? 'retificada, ' : '') + dinheiro(v) + ' PI' + (v === 0 ? ', zerada' : '') + (pt && pagSit(d, m) !== 'zerada' ? ', ' + pt.replace(/^Paga/, 'paga') : '');
            }).join('; ');
            if (cell.ms.some(function (m) { return pagSit(d, m) === 'apagar'; })) { cls += ' md-apagar'; temApagar = true; }
          } else {
            tip += mesTxt(i) + ': ' + (e === 'falta' ? 'mês fechado sem medição, ainda não saiu no SIAC' + (consulta ? ' (consulta de ' + dataTxt(consulta) + ')' : '') : e === 'sem' ? 'mês fechado sem medição' :
              e === 'fim' ? 'mês fechado sem medição, depois do fim da execução (' + mesTxt(fI) + ')' : e === 'andamento' ? 'mês em andamento' + (fI != null && i > fI ? ', depois do fim da execução (' + mesTxt(fI) + ')' : '') : 'antes da 1ª medição');
            cls = e === 'falta' ? 'md-pend' : e === 'sem' ? 'md-ausente' : e === 'fim' ? 'md-pend md-depois' : e === 'andamento' ? 'md-andam' : 'md-antes';
          }
          if (fm.mes === i) { cls += ' md-mesfim'; tip += '; mês do fim da execução (' + fm.txt + ')'; }
          return '<td' + (i === mesSel ? ' class="md-csel"' : '') + '>' + botao(cell ? 'celula' : 'mes', esc(txt), ' data-cid="' + esc(c.id) + '" data-v="' + i + '" aria-label="' + esc(tip) + '" title="' + esc(tip) + '"', cls) + '</td>';
        }).join('');
        var medHtml = md ? '<span class="md-bar" aria-hidden="true"><i style="width:' + md.larg + '%"></i></span><b>' + esc(md.pct) + '</b>' : '<b>falta o PI</b>';
        if (!cel) h += '<td class="md-x md-x-med"><span class="md-xm">' + medHtml + '</span></td><td class="md-x" title="' + esc(em.tip) + '"><b' + tomCls(em.tom) + '>' + semTxt(em) + '</b></td><td class="md-x" title="' + esc(fm.tip) + '"><b' + tomCls(fm.tom) + '>' + semTxt(fm) + '</b></td>';
        h += '</tr>';
        // celular: as três colunas não cabem em 390 px; vão numa linha curta embaixo do contrato, sem rolagem lateral
        if (cel) h += '<tr class="md-ln" data-cid="' + esc(c.id) + '"><td colspan="' + (cols.length + 1) + '"><span class="sr-only">' + esc(nome(c)) + ': </span><span class="md-ln-in">' +
          '<span class="md-ln-i md-ln-med">Medido ' + medHtml + '</span><span class="md-ln-i md-ln-emp" title="' + esc(em.tip) + '">Empenho <b' + tomCls(em.tom) + '>' + semTxt(em) + '</b></span>' +
          '<span class="md-ln-i md-ln-fim" title="' + esc(fm.tip) + '">Fim <b' + tomCls(fm.tom) + '>' + semTxt(fm) + '</b></span></span></td></tr>';
      });
      h += '<tr><th scope="row" class="md-nm">' + (cel ? '<b>Total</b><small>R$ mil</small>' : 'Total do mês<small>R$ mil (PI)</small>') + '</th>' + cols.map(function (i) {
        return '<td>' + botao('mes', mil(st[i].tot) + (st[i].nf && i < corrente ? '<small>parcial</small>' : ''), ' data-v="' + i + '" aria-pressed="' + (i === mesSel) + '" aria-label="' + esc('Total de ' + mesTxt(i) + ': ' + dinheiro(st[i].tot) + ' PI' + (st[i].nf && i < corrente ? ' (parcial)' : '')) + '"', 'md-tot') + '</td>';
      }).join('') + (cel ? '' : '<td></td><td></td><td></td>') + '</tr></tbody></table></div>';
      // a legenda, embaixo da grade
      var leg = [['md-med', 'medição no SIAC (número)'], ['md-zero', 'medição zerada'], ['md-pend', 'mês fechado sem medição'], ['md-antes', 'antes da 1ª medição'], ['md-mesfim', 'mês do fim (SIAC)'], ['md-andam', '* ' + mesTxt(corrente) + ', mês em andamento']];
      if (temApagar) leg.push(['md-apagar-sw', 'a pagar no SIAC (AES emitido)']);
      h += '<div class="md-legenda md-leg-mes" role="note" aria-label="Legenda do calendário">' + leg.map(function (x) { return '<span><i class="md-swatch md-sw-q ' + x[0] + '"></i>' + esc(x[1]) + '</span>'; }).join('') +
        (consultas.length ? '<span class="md-leg-cons">' + esc('SIAC' + consultaTxt) + '</span>' : '') + '</div>';
      h += semMedicoesHtml(cs, false);
      // o mês escolhido: só quem mediu, do maior para o menor, e uma caixa com os que ainda não saíram no SIAC
      var s = stat(mesSel), quem = [], grupos = {}, sem = [];
      carregados.forEach(function (c) {
        var d = dado(c), cell = d.porMes[mesSel], e = estadoMes(d, mesSel, fimMes(c, d));
        if (cell) cell.ms.forEach(function (m) { quem.push({ c: c, m: m }); });
        else if (e === 'falta') (grupos[d.ultima] = grupos[d.ultima] || []).push(c);
        else if (e === 'sem') sem.push(c);
      });
      quem.sort(function (a, b) { return valor(b.m.total) - valor(a.m.total); });
      var maior = quem.reduce(function (x, q) { return Math.max(x, Math.abs(valor(q.m.total))); }, 0) || 1;
      var lista = quem.map(function (q) {
        var v = valor(q.m.total), lt = loteCurto(q.c), dq = dado(q.c), pq = pagTxt(dq, q.m), sq = pagSit(dq, q.m);
        return '<button type="button" class="md-linha-mes" data-md="abrir" data-cid="' + esc(q.c.id) + '" data-n="' + esc(q.m.n) + '" aria-label="' + esc('Abrir a ' + q.m.n + 'ª medição' + (q.m.retificada ? ' (retificada)' : '') + ' de ' + nome(q.c) + ', ' + dinheiro(v) + ' PI') + '"><span><b>' + esc(curto(q.c)) + '</b> <small>' + esc(tipoNome(q.c, 1) + (lt && q.c.tipo !== 'oae' ? ' · ' + lt : '') + ' · ' + q.m.n + 'ª medição' + (q.m.retificada ? ' · retificada' : '') + (v ? '' : ' · zerada')) + '</small>' + (pq && sq !== 'zerada' ? '<small class="md-linha-pg' + (sq === 'apagar' ? ' apagar' : '') + '">' + esc(pq) + '</small>' : '') + '</span><b>' + esc(dinheiro(v)) + '</b><span aria-hidden="true">›</span><span class="md-linha-bar" aria-hidden="true"><i style="width:' + largura(Math.abs(v) / maior * 100) + '%"></i></span></button>';
      }).join('');
      var box = s.nf ? '<div class="md-pend-box"><b>' + s.nf + (s.nf === 1 ? ' contrato ainda sem a medição de ' : ' contratos ainda sem a medição de ') + esc(mesTxt(mesSel)) + ' no SIAC</b>' + esc(consultaTxt) + Object.keys(grupos).map(Number).sort(function (a, b) { return a - b; }).map(function (u) {
        var n = Math.max(0, hoje() - 1 - u);
        return '<div>Última em <b>' + esc(mesTxt(u)) + '</b>' + (n >= 3 ? ' · <b>' + n + ' meses</b>' : '') + ': ' + esc(grupos[u].map(curto).join(' · ')) + '</div>';
      }).join('') + '</div>' : '';
      if (sem.length) box += '<p class="md-sem-mes">Sem medição neste mês: ' + esc(sem.map(curto).join(' · ')) + '</p>';
      var esperado = s.m;   // os contratos em contrato no mês, como no resumo do alto e no cabeçalho (Neon, v431)
      return h + '<section class="card md-card md-mes-det' + (box && quem.length ? ' com-pend' : '') + '"><div><div class="md-top"><h2 id="mdMesLista" tabindex="-1">' + esc(mesTxt(mesSel)) + (s.nf ? ' <span class="md-tag">parcial</span>' : '') + '</h2><strong>' + dinheiro(s.tot) + ' (PI)</strong></div>' +
        '<p class="md-mes-sub">' + (s.k ? (s.k < esperado ? s.k + ' de ' + nCt(esperado) + (s.k === 1 ? ' já mediu' : ' já mediram') : nCt(s.k) + (s.k === 1 ? ' mediu' : ' mediram')) + ' · ' + nMed(quem.length) : 'Nenhuma medição de ' + esc(mesTxt(mesSel)) + ' nos dados carregados') + '</p>' +
        (lista ? '<div class="md-linhas">' + lista + '</div>' : '') + '</div>' + (box ? '<div>' + box + '</div>' : '') + '</section>';
    }

    // v431: leva à lista do mês escolhido, embaixo da grade, com o foco no título dela
    function irLista() {
      var lm = document.getElementById('mdMesLista'); if (!lm) return;
      var tb = document.querySelector('.topbar'), alto = tb && getComputedStyle(tb).position !== 'static' ? Math.max(0, tb.getBoundingClientRect().bottom) : 0;
      window.scrollTo(0, Math.max(0, lm.getBoundingClientRect().top + (window.scrollY || 0) - alto - 12)); lm.focus({ preventScroll: true });
    }
    function render() {
      var cs = permitidos(), ids = cs.map(function (c) { return c.id; });
      Object.keys(cache).forEach(function (id) { if (ids.indexOf(id) < 0) delete cache[id]; });
      if (!op.ativa() || !cs.length) { soltaFolhas(false); host.innerHTML = ''; return; }   // v433 (Neon, 4ª): regra 3 (sem back: o app pode estar empilhando a tela nova)
      if (cid && !contrato(cid)) { cid = ''; med = null; }
      // a busca conserva o foco e a seleção quando chega outra análise enquanto a pessoa digita
      var input = document.activeElement, focado = input && host.contains(input) ? input.id : '', ini = input && input.selectionStart, fim = input && input.selectionEnd;
      var matriz = host.querySelector('.md-matriz-scroll');
      if (matriz && matriz.clientWidth) matrizScroll = matriz.scrollLeft + matriz.clientWidth >= matriz.scrollWidth - 1 ? null : matriz.scrollLeft;
      var folhaEl = host.querySelector('.md-folha .esc-f'), folhaY = folhaEl ? folhaEl.scrollTop : 0;
      // v433: o foco num item do "Baixar e ver" volta ao mesmo item
      var bvF = input && input.closest && input.closest('.md-bv') && input.dataset && input.dataset.md ? '.md-bv [data-md="' + input.dataset.md + '"]' + (input.dataset.id ? '[data-id="' + input.dataset.id.replace(/"/g, '') + '"]' : '') : '';
      bvVisto = false; bvCtx = null;
      host.innerHTML = cid ? contratoHtml(contrato(cid)) : modo === 'mes' ? mensalHtml(cs) : modo === 'sit' ? situacaoHtml(cs) : inicioHtml(cs);
      if (bv && !bvVisto) fechaBv(false);   // nada para mostrar na mesma tela: regra 2 (fechaBv só volta se a entrada de cima é a da folha)
      if (bv === 'folha') { var cb = contrato(cid), db = cb && dado(cb), mb = db && aberta(db); if (mb) host.insertAdjacentHTML('beforeend', bvFolhaHtml(cb, mb, nArquivos(cb, db, mb), bvItens(cb, db, mb))); }
      matriz = host.querySelector('.md-matriz-scroll');
      if (matriz) matriz.scrollLeft = matrizScroll == null ? matriz.scrollWidth : matrizScroll;
      if (focado) { var novo = document.getElementById(focado); if (novo) { novo.focus({ preventScroll: true }); if (novo.setSelectionRange && ini != null) novo.setSelectionRange(ini, fim); } }
      if (bv === 'pop') bvPosiciona();
      if (bvF) { var bvN = host.querySelector(bvF); if (bvN) bvN.focus({ preventScroll: true }); }
      if (folha) { folhaEl = host.querySelector('.md-folha .esc-f'); if (folhaEl) { folhaEl.scrollTop = folhaY; folhaEl.focus({ preventScroll: true }); } else fechaFolha(); }
      if (segRola) rolaItem();
    }
    // v231 (item 1 dos Caminhos): o item aberto pelo cartão da tela inicial. Sem a linha dele na tela (os dados ainda não
    // chegaram), espera o próximo desenho. No computador o painel fica preso ao lado e o corpo dele rola até os serviços;
    // no celular o painel vai dentro da lista e é a página que rola até os serviços
    function rolaItem() {
      if (!host.querySelector('.md-seg-btn.on')) return;
      segRola = false;
      setTimeout(function () {
        var b = host.querySelector('.md-seg-btn.on'); if (!b) return;
        var tb = document.querySelector('.topbar'), alto = tb && getComputedStyle(tb).position !== 'static' ? Math.max(0, tb.getBoundingClientRect().bottom) : 0;
        var pn = host.querySelector('.md-painel'), pc = pn && pn.querySelector('.md-painel-corpo'), sv = pc && pc.querySelector('.md-painel-sv');
        var aoLado = !!pn && getComputedStyle(pn).position === 'sticky';   // computador largo: painel preso ao lado da lista
        var alvo = sv && !aoLado ? sv : b;
        window.scrollTo(0, Math.max(0, alvo.getBoundingClientRect().top + (window.scrollY || 0) - alto - 12));
        if (sv && aoLado) pc.scrollTop = Math.max(0, sv.offsetTop - pc.offsetTop - 8);
        b.focus({ preventScroll: true });
      }, 0);
    }
    function tiraMdFolha() {
      var s = history.state;
      if (!s || !s.mdFolha) return;
      s = Object.assign({}, s); delete s.mdFolha;
      delete s.sub;   // v433 (Neon, 3ª): abaixo dela está o contrato de antes, não a lista: "← Medições" troca a entrada pela lista (mdVoltou)
      try { history.replaceState(s, ''); } catch (e) { /* segue sem histórico */ }
    }
    function abrir(id, n, ab) {
      if (!contrato(id)) return;
      if (id !== cid) { secao = 'med'; pagTodas = false; pagAbertas = false; }
      if (n != null) secao = 'med';
      if (ab === 'pag' || ab === 'ct' || ab === 'serv') secao = ab;
      if (id !== cid) { servAte = null; servTodos = false; }
      // v226: o app guarda o passo no histórico (da lista para o contrato) antes de a tela mudar
      // v433 (Neon, 2ª): a folha fecha antes do passo do app; trocando de contrato, a entrada da folha perde o mdFolha (o app a
      // reaproveita para o contrato novo e o Voltar cai no contrato de antes); no mesmo contrato a folha tira a própria entrada
      if (id !== cid && op.abriu) soltaFolhas(true); else { fechaFolha(); fechaBv(false); }   // v433 (Neon, 4ª): regras 3 e 2
      if (op.abriu && id !== cid) op.abriu(id, !cid);
      cid = id; med = n == null ? null : n; etapas = {}; grupo = null; aba = 'grupos'; semValor = false; segAberto = ''; segTodas = false; segServ = false; segXls = false; segSem = null; segOrdem = 'km';
      var d = dado(contrato(id));
      if (d && n != null) d.ms.forEach(function (m) { if (String(m.n) === String(n)) etapas[String(m.etapa)] = true; });
      render(); window.scrollTo(0, 0);
      var titulo = host.querySelector('#mdTituloMed'); if (titulo) titulo.focus({ preventScroll: true });
    }
    host.addEventListener('click', function (ev) {
      if (ev.target.classList && ev.target.classList.contains('md-folha')) { fechaFolha(); return; }
      if (ev.target.classList && ev.target.classList.contains('md-bv-folha')) { fechaBv(true); return; }   // v433: toque fora da folha
      var b = ev.target.closest('[data-md]'); if (!b || !host.contains(b) || !op.ativa()) return;
      var act = b.dataset.md, daFolha = false;
      segRola = false;
      // v433 (item 17): "Baixar e ver"
      if (act === 'bv') { if (bv) fechaBv(true); else abreBv(); return; }
      if (act === 'bv-x') { fechaBv(true); return; }
      if (act === 'bv-todos') {
        fechaBv(false); aba = 'arquivos'; render();
        var ta = host.querySelector('[data-md="aba"][data-v="arquivos"]'); if (ta) { ta.focus({ preventScroll: true }); ta.scrollIntoView({ block: 'nearest' }); }
        return;
      }
      if (act === 'bv-zip') { var cz = contrato(cid), dz = cz && dado(cz), mz = dz && aberta(dz); if (mz) bvZip(cz, dz, mz); return; }
      if (bv && !b.closest('.md-bv') && act !== 'voltar') fechaBv(false);
      if (act === 'graf') {
        var dg = dado(contrato(cid)), sec = b.closest('.md-grafico');
        if (!dg || !sec) return;
        grafSel = b.dataset.n;
        Array.prototype.forEach.call(sec.querySelectorAll('.md-g-col'), function (x) { x.classList.toggle('sel', x === b); });
        sec.querySelector('.md-g-ler').innerHTML = grafLinha(dg);
        return;
      }
      if (act === 'folha') { abreFolha(); return; }
      if (act === 'folha-x') { fechaFolha(); return; }
      if (act === 'sup') { if (op.abreSup) op.abreSup(); return; }   // v336: a medição da 393 volta para a janela da Supervisão
      if (act === 'diagrama') { var c = contrato(b.dataset.cid); if (c) op.diagrama(c); return; }
      if (act === 'abrir') { abrir(b.dataset.cid, b.dataset.n); return; }
      // v430 (8d): o compacto (ou o cartão curto do celular) abre o cartão inteiro no lugar; Recolher volta. O foco vai para o
      // botão que faz o caminho de volta, no mesmo contrato
      if (act === 'expande') {
        var ce = b.dataset.cid, ab = !abertos[ce];
        if (ab) abertos[ce] = true; else delete abertos[ce];
        render();
        var fe = host.querySelectorAll('[data-md="expande"]');
        for (var q = 0; q < fe.length; q++) if (fe[q].dataset.cid === ce && fe[q].offsetParent !== null) { fe[q].focus({ preventScroll: !ab }); if (!ab) { var r = fe[q].getBoundingClientRect(); if (r.top < 0 || r.bottom > window.innerHeight) fe[q].scrollIntoView({ block: 'center' }); } break; }
        return;
      }
      if (act === 'abrir-ab') { abrir(b.dataset.cid, null, b.dataset.ab); return; }
      if (act === 'copiar') { copiar(b.dataset.txt || '', 'Copiado.'); return; }
      // v299: aba Arquivos
      if (act === 'arq-ocorr' || act === 'arq-avisos' || act === 'arq-desemp' || act === 'doc-ver' || act === 'doc-baixar' || act === 'doc-zip' || act === 'doc-tentar' || act === 'doc-env-ok' || act === 'doc-env-x' || act === 'doc-velhas') {
        var ca = contrato(cid), da = ca && dado(ca), ma = da && aberta(da);
        if (!ca || !da || !ma) return;
        if (act === 'arq-ocorr' || act === 'arq-avisos' || act === 'arq-desemp') { baixarGerado(act.slice(4), ca, da, ma); return; }
        if (act === 'doc-ver' || act === 'doc-baixar') { var fa = docAcha(b.dataset.id); if (fa) docBaixar(ca, fa, act === 'doc-ver'); return; }
        if (act === 'doc-zip') { docZip(ca, ma, b.dataset.v === 'leve'); return; }
        if (act === 'doc-tentar') docsCarregar(ca, ma, true);
        else if (act === 'doc-env-ok') { if (envPlano) { enviarPlano(); return; } }
        else if (act === 'doc-env-x') { if (envia) { envia.parar = true; envAviso('Para depois do arquivo que está subindo…'); return; } envPlano = null; }
        else if (act === 'doc-velhas') docsVelhas[b.dataset.v] = !docsVelhas[b.dataset.v];
        render(); return;
      }
      if (act === 'pag-copiar') { var cc = contrato(cid), dc = cc && dado(cc); if (dc) copiar(pagTabelaTxt(cc, dc), 'Tabela copiada: cole na planilha.'); return; }
      if (act === 'pag-med') { abrir(cid, b.dataset.n); return; }
      if (act === 'ponte-diag' || act === 'ponte-fotos') {
        var cp = contrato(cid), pp = cp && op.pontos(cp).filter(function (x) { return x.id === b.dataset.p; })[0];
        if (pp) (act === 'ponte-diag' ? op.diagramaPonto : op.fotos)(cp, pp);
        return;
      }
      if (act === 'voltar') { soltaFolhas(true); if (op.voltou && op.voltou()) return; cid = ''; med = null; segAberto = ''; }   // v433 (Neon, 4ª): com uma folha aberta (Ctrl+K → Medições de todos), regra 3: a entrada vira a da lista   // v226: com o passo da lista no histórico, volta por ele
      else if (act === 'modo') { modo = b.dataset.v === 'mes' || b.dataset.v === 'sit' ? b.dataset.v : 'contrato'; cid = ''; matrizScroll = null; }
      else if (act === 'med') { daFolha = folha; fechaFolha(); med = b.dataset.n; grupo = null; semValor = false; }
      else if (act === 'passo') {
        var dp = dado(contrato(cid)), mp = dp && aberta(dp), vz = mp ? vizinhas(dp, mp) : {}, alvo = b.dataset.v === '-1' ? vz.ant : vz.prox;
        if (alvo) { med = alvo.n; grupo = null; semValor = false; }
      }
      else if (act === 'etapa') {
        var d = dado(contrato(cid)), key = b.dataset.e, naFolha = folha && b.closest('.md-folha');
        etapas[key] = !(Object.prototype.hasOwnProperty.call(etapas, key) ? etapas[key] : d && d.ult && String(d.ult.etapa) === key);
        if (naFolha) {
          naFolha.querySelector('.md-etapas').innerHTML = etapasHtml(d);
          var etF = naFolha.querySelectorAll('[data-md="etapa"]');
          for (var k = 0; k < etF.length; k++) if (etF[k].dataset.e === key) etF[k].focus({ preventScroll: true });
          return;
        }
      }
      else if (act === 'aba') aba = b.dataset.v;
      else if (act === 'secao') secao = b.dataset.v === 'pag' || b.dataset.v === 'ct' || b.dataset.v === 'serv' ? b.dataset.v : 'med';
      else if (act === 'serv-todos') servTodos = !servTodos;
      else if (act === 'serv-xls') { var cs = contrato(cid), ds = cs && dado(cs); if (ds) baixarServ(cs, ds); return; }
      else if (act === 'pag-todas') pagTodas = !pagTodas;
      else if (act === 'pag-abertas') { pagAbertas = !pagAbertas; pagTodas = false; }
      else if (act === 'ponte') { segAberto = segAberto === b.dataset.p ? '' : b.dataset.p; segTodas = false; segServ = false; segXls = false; }
      else if (act === 'ponte-todas') segTodas = !segTodas;
      else if (act === 'ponte-serv') segServ = !segServ;
      else if (act === 'ponte-xls') segXls = !segXls;
      else if (act === 'seg-xls') {
        var cs = contrato(cid), ds = cs && dado(cs), msx = null;
        if (ds) ds.ms.forEach(function (x) { if (String(x.n) === String(b.dataset.n)) msx = x; });
        if (cs && ds && msx) baixarXls(cs, ds, '', msx, 'med');
        return;
      }
      else if (act === 'ponte-xls-ir') {
        var cx = contrato(cid), dx = cx && dado(cx), mx = null;
        if (dx) dx.ms.forEach(function (x) { if (String(x.n) === String(b.dataset.n)) mx = x; });
        if (cx && dx && mx) baixarXls(cx, dx, b.dataset.p, mx, b.dataset.q === 'todas');
        segXls = false;
      }
      else if (act === 'ponte-sem') segSem = b.dataset.v === '1';
      else if (act === 'ponte-ordem') segOrdem = segOrdem === 'valor' ? 'km' : 'valor';
      else if (act === 'grupo') grupo = grupo === b.dataset.g ? '' : b.dataset.g;
      else if (act === 'semvalor') semValor = !semValor;
      else if (act === 'resumo') resumoCel = !resumoCel;
      else if (act === 'resdet') resDet = !resDet;
      else if (act === 'vista') { vista = b.dataset.v === 'compactos' ? 'compactos' : 'cartoes'; vistaGravar(vista); abertos = {}; }
      else if (act === 'janela') janela = Number(b.dataset.v);
      else if (act === 'tipomes') tipoMes = b.dataset.v || '';
      // v431: o resumo do mês leva até a lista do mês escolhido, embaixo da grade (o foco vai para o título dela)
      else if (act === 'vermes') { irLista(); return; }
      else if (act === 'mes' || act === 'celula') {
        mesSel = Number(b.dataset.v); mesManual = true;
        // v431 (Neon): quadrado com uma medição abre a medição; com duas ou mais, escolhe o mês e leva à lista dele
        if (act === 'celula') { var dm = dado(contrato(b.dataset.cid)), ce = dm && dm.porMes[mesSel]; if (ce && ce.ms.length === 1) { abrir(b.dataset.cid, ce.ms[0].n); return; } if (ce) { render(); irLista(); return; } }
      } else if (act === 'tentar') { var ct = contrato(b.dataset.cid); if (ct) op.repetir(ct); carregar(); }
      else return;
      // o corpo do painel tem rolagem própria (v184): o desenho novo volta ao mesmo ponto; ao ligar os serviços, vai até eles
      var pc0 = host.querySelector('.md-painel-corpo'), rol0 = pc0 && segAberto ? pc0.scrollTop : 0;
      render();
      var pc1 = host.querySelector('.md-painel-corpo');
      if (pc1 && rol0) pc1.scrollTop = rol0;
      if (pc1 && act === 'ponte-serv' && segServ) { var sv = pc1.querySelector('.md-painel-sv'); if (sv) pc1.scrollTop = Math.max(0, sv.offsetTop - pc1.offsetTop - 8); }
      // v431 (Neon): Anteriores e Mais recentes (‹ ›) devolvem o foco ao mesmo botão, ou ao outro quando ele fica desativado
      if (act === 'janela') { var jm = host.querySelector('[data-md="janela"][data-p="' + b.dataset.p + '"]'), jo = host.querySelector('[data-md="janela"]:not([data-p="' + b.dataset.p + '"])'), ja = jm && !jm.disabled ? jm : jo; if (ja) ja.focus({ preventScroll: true }); return; }
      if (act === 'ponte-xls-ir') { var bx = host.querySelector('[data-md="ponte-xls"]'); if (bx) bx.focus({ preventScroll: true }); return; }
      var alvos = host.querySelectorAll('[data-md="' + act + '"]');
      for (var i = 0; i < alvos.length; i++) if (alvos[i].dataset.n === b.dataset.n && alvos[i].dataset.g === b.dataset.g && alvos[i].dataset.e === b.dataset.e && alvos[i].dataset.v === b.dataset.v && alvos[i].dataset.p === b.dataset.p && alvos[i].dataset.cid === b.dataset.cid && alvos[i].className === b.className) { alvos[i].focus({ preventScroll: true }); break; }
      if (daFolha || (act === 'passo' && !host.contains(document.activeElement))) focaSeletor();
    });
    // a folha do celular: Esc fecha, Tab não sai dela
    document.addEventListener('keydown', function (ev) {
      if (!folha) return;
      if (ev.key === 'Escape') { ev.preventDefault(); fechaFolha(); return; }
      if (ev.key !== 'Tab') return;
      var l = [].filter.call(host.querySelectorAll('.md-folha button'), function (x) { return x.offsetParent !== null; });
      if (!l.length) { ev.preventDefault(); return; }
      var i = l.indexOf(document.activeElement);
      if (ev.shiftKey && i <= 0) { ev.preventDefault(); l[l.length - 1].focus(); }
      else if (!ev.shiftKey && (i < 0 || i === l.length - 1)) { ev.preventDefault(); l[0].focus(); }
    });
    // v433: "Baixar e ver": Esc fecha e devolve o foco ao botão; na folha do celular, Tab não sai dela; clique fora fecha
    document.addEventListener('keydown', function (ev) {
      if (!bv || !op.ativa() || document.querySelector('.md-ver')) return;
      if (ev.key === 'Escape') { ev.preventDefault(); fechaBv(true); return; }
      if (bv !== 'folha' || ev.key !== 'Tab') return;
      var l = [].filter.call(host.querySelectorAll('.md-bv-folha button'), function (x) { return x.offsetParent !== null; });
      if (!l.length) { ev.preventDefault(); return; }
      var i = l.indexOf(document.activeElement);
      if (ev.shiftKey && i <= 0) { ev.preventDefault(); l[l.length - 1].focus(); }
      else if (!ev.shiftKey && (i < 0 || i === l.length - 1)) { ev.preventDefault(); l[0].focus(); }
    });
    document.addEventListener('click', function (ev) {
      var t = ev.target;
      if (bv !== 'pop' || !t || !t.closest || !document.contains(t) || t.closest('.md-bv-w') || t.closest('.md-ver')) return;
      fechaBv(!t.closest('button, a, input, select, textarea, label, [tabindex]'));
    });
    // na janelinha, o Tab que sai dela a fecha (o foco segue para onde foi)
    host.addEventListener('focusout', function (ev) {
      var r = ev.relatedTarget;
      if (bv === 'pop' && r && r.closest && !r.closest('.md-bv-w') && !r.closest('.md-ver')) fechaBv(false);
    });
    // celular ⇄ computador (girar o tablet, mudar a janela): a matriz troca de 6 para 16 meses
    // v433 (Neon): a medição aberta também (o botão "Baixar e ver" e as abas mudam de rótulo), menos com a folha de escolher a medição aberta
    if (mqCel) { var trocou = function () { if (bv) fechaBv(false); if (op.ativa() && (((modo === 'mes' || modo === 'sit') && !cid) || (cid && (secao !== 'med' || !folha)))) { matrizScroll = null; render(); } }; if (mqCel.addEventListener) mqCel.addEventListener('change', trocou); else if (mqCel.addListener) mqCel.addListener(trocou); }
    host.addEventListener('change', function (ev) {
      if (!op.ativa()) return;
      if (ev.target.id === 'mdOrdem') ordem = ev.target.value;
      else if (ev.target.id === 'mdOrdSit') ordSit = ev.target.value === 'nome' ? 'nome' : 'prazo';
      else if (ev.target.id === 'mdZeradas') zeradas = ev.target.checked;
      else if (ev.target.id === 'mdServAte') servAte = ev.target.value;
      else if (ev.target.id === 'mdArqArqs' || ev.target.id === 'mdArqPasta') {   // v299: os arquivos escolhidos para o Drive
        var ce = contrato(cid), de = ce && dado(ce), me = de && aberta(de);
        if (!ce || !me || envia || !ev.target.files || !ev.target.files.length) return;
        envPlano = planoEnvio(ev.target.files, ce, me, ev.target.id === 'mdArqPasta');
      }
      else return;
      render();
    });
    host.addEventListener('input', function (ev) {
      if (ev.target.id !== 'mdBusca' || !op.ativa()) return;
      busca = ev.target.value;
      var res = document.getElementById('mdBuscaRes'); if (res) res.innerHTML = buscaHtml(permitidos());
    });
    return {
      render: render,
      carregar: carregar,
      // v209: os números de um contrato para o painel do editor e a entrada direto no contrato (aba Medições, Pagamentos ou Contrato)
      resumo: function (c) { try { return resumoCt(c); } catch (e) { return null; } },
      // v368: a ficha do SIAC do contrato (término da execução e da vigência) para a Supervisão comparar com os prazos do cadastro
      siacFicha: function (c) { try { var d = dado(c); return d ? fichaS(d) : null; } catch (e) { return null; } },
      // v223: o contrato aberto em Medições ('' na lista de contratos), para o menu Dados e a galeria não usarem o do editor, que está escondido
      aberto: function () { return cid && contrato(cid) ? cid : ''; },
      // v246: a parte aberta do contrato ('med', 'pag' ou 'ct') e se o contrato tem medições carregadas (o botão do cabeçalho troca de contrato sem sair de Medições)
      parte: function () { return secao; },
      tem: function (id) { var c = contrato(id); return !!c && !semMedicoes(c) && !!dado(c); },
      irContrato: function (id, ab) {
        if (!contrato(id)) return false;
        // v433 (Neon, 2ª): uma folha aberta fecha antes. Outro contrato (pela lista do app ou pela busca): a entrada da folha perde a
        // marca e o app a reaproveita para o contrato novo; o mesmo contrato (a busca abre outra medição dele): a folha tira a entrada
        if (id !== cid) soltaFolhas(true); else { fechaFolha(); fechaBv(false); }
        if (id !== cid) { pagTodas = false; pagAbertas = false; }
        secao = ab === 'pag' || ab === 'ct' || ab === 'serv' ? ab : 'med';
        if (id !== cid) { servAte = null; servTodos = false; }
        cid = id; med = null; etapas = {}; grupo = null; aba = 'grupos'; semValor = false; segAberto = ''; segTodas = false; segServ = false; segXls = false; segSem = null; segOrdem = 'km';
        return true;
      },
      // v239 (item 6 dos Caminhos): a busca de qualquer tela pergunta se o contrato tem a medição n e abre direto nela
      temMedicao: function (id, n) {
        var c = contrato(id), d = c && dado(c);
        return !!d && d.ms.some(function (m) { return String(m.n) === String(n); });
      },
      irMedicao: function (id, n) {
        if (!this.temMedicao(id, n) || !this.irContrato(id, '')) return false;
        med = String(n);
        dado(contrato(id)).ms.forEach(function (m) { if (String(m.n) === String(n)) etapas[String(m.etapa)] = true; });
        return true;
      },
      // v232 (item 2 dos Caminhos): para o cartão do item no contrato (aba Medições), sem abrir Medições. xlsItem conta o que
      // a planilha teria (n vazio: todas as medições do item; com n: só aquela) e baixarItem monta e salva a planilha
      xlsItem: function (id, pid, n) {
        var c = contrato(id), d = c && dado(c), m = null;
        if (!d || !d.ms.length || !op.salvar || c.tipo === 'conserva') return null;   // v240: sem Excel por segmento na conservação
        if (n != null && n !== '') d.ms.forEach(function (x) { if (String(x.n) === String(n)) m = x; });
        var r = xlsConta(c, d, pid, m || d.ult);
        return { meds: r.meds, todas: r.todas, med: m ? r.med : 0 };
      },
      baixarItem: function (id, pid, n) {
        var c = contrato(id), d = c && dado(c), m = null, uma = n != null && n !== '';
        if (!d || !d.ms.length || c.tipo === 'conserva') return false;
        if (uma) d.ms.forEach(function (x) { if (String(x.n) === String(n)) m = x; });
        if (uma && !m) return false;
        baixarXls(c, d, pid, m || d.ult, !uma);
        return true;
      },
      // v231 (item 1 dos Caminhos): direto no item (OAE, segmento ou ponto) dentro de uma medição, na aba "Por OAE", com o
      // painel dele aberto e os serviços daquela medição à vista. Sem desenhar (o app desenha ao abrir Medições)
      irItem: function (id, pid, n) {
        if (!pid || !this.irContrato(id, '')) return false;
        var d = dado(contrato(id));
        if (n != null && n !== '') { med = n; if (d) d.ms.forEach(function (m) { if (String(m.n) === String(n)) etapas[String(m.etapa)] = true; }); }
        aba = 'segmentos'; segAberto = String(pid); segServ = true; segRola = true;
        return true;
      },
      // v226: o Voltar do app caiu numa entrada de Medições: a lista ('') ou o contrato dela, sem desenhar (o app desenha)
      irPara: function (id) {
        id = id && contrato(id) ? id : '';
        if (id === cid) { fechaFolha(); fechaBv(false); return; }   // v433 (Neon, 3ª): Ctrl+K → Medições do mesmo contrato com a folha aberta
        soltaFolhas(true);   // v433 (Neon, 4ª): regra 3, a entrada da folha aberta vira a do contrato novo
        if (!id) { cid = ''; med = null; segAberto = ''; return; }
        this.irContrato(id, '');
      },
      // chamada no popstate do app; true: a folha resolveu
      voltar: function () {
        if (folhaPula) { folhaPula = false; return true; }
        if (document.querySelector('.modal') || (op.camada && op.camada())) return false;   // v433 (Neon, 4ª): Ctrl+K e escolha do app por cima
        // v433 (Neon, 3ª): a folha só consome o Voltar que cai na própria tela de Medições (a entrada logo abaixo da folha); um
        // history.go(-n) de "Geral" ou da Galeria/Mapa da Visão geral com a folha aberta fecha a folha e segue para o app
        var sv = history.state || {}, mesma = op.ativa() && !!sv.md && (sv.cid || '') === cid;
        if (folha) { fechaFolha(true); if (mesma) return true; }
        if (bv === 'folha') { fechaBv(mesma, true); if (mesma) return true; }   // v433: a folha do "Baixar e ver"
        // o Avançar do navegador caiu na entrada de uma folha já fechada: volta sem sair da tela
        if (!history.state || !history.state.mdFolha) return false;
        // v433 (Neon, 2ª): só engole o próximo passo quando a entrada é da tela de Medições que está aberta; fora dela (a folha
        // ficou para trás ao sair de Medições) volta mais um sem pular, e o app redesenha a entrada de baixo (mdRestaura)
        var aqui = op.ativa() && (history.state.cid || '') === cid;
        if (aqui) folhaPula = true;
        try { history.back(); } catch (e) { folhaPula = false; return false; }
        return true;
      },
      // v433 (Neon): os documentos do Drive (lista, arquivos guardados, versões abertas) são de quem saiu; antes (v299) ficavam
      // v433: as escolhas do "Baixar e ver" sem tela, para o teste (c17): os cinco de uma lista do Drive e o plano do .zip
      _t: { bvEscolhe: bvEscolhe, bvZipPlano: bvZipPlano, estado: function () { return { docBusy: docBusy, envia: !!envia, ver: !!verFecha }; } },
      ocupado: function () { return !!(docBusy || envPlano || envia); },   // v453: documento vindo ou indo, ou escolhido e ainda não enviado (Unifilar.livre)
      limpar: function () { soltaFolhas(true);   // v433 (Neon, 5ª): a troca de pessoa não empilha tela: a entrada é reaproveitada (regra 3)
        clearTimeout(bvTimer); docs = {}; docsCache = {}; docsVelhas = {}; envPlano = null; if (envia) envia.parar = true; envia = null; if (verFecha) verFecha(); docBusy = ''; geracao++; cache = {}; cid = ''; med = null; busca = ''; grupo = null; etapas = {}; matrizScroll = null; abertos = {}; host.innerHTML = ''; }
    };
  };
})();
