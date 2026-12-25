/* v473 (canvas "O que o site pode preencher", parte 3): as notas e os check lists dos contratos do mês numa tela só, com destaque no que mudou.
   Não guarda nada novo: a nota mora em sup_mes.dados.aval (cond e serv), os check lists em check, dren e amb, e as respostas de sim ou não em
   aval.bdpNao, textos.ctrl e textos.oaeTeve, como na página do contrato. Aqui é só outro jeito de ver e de confirmar. O banco chega por x (ntCtx). */
(function (raiz) {
  'use strict';
  var PARTES = ['aval', 'check', 'dren', 'amb'], OPS = ['3', '2', '1', '0', 'x'], NOME = { aval: 'notas', check: 'check list geral', dren: 'check list de drenagem', amb: 'check list ambiental' };
  var R = {}, S = { chave: '', vai: false, msg: '', ruim: false, vi: {} };   // R['ct-558|cond|equipe'] = { v, b } ou R['ct-558|pq|km'] = { v: 'nao', b }: mexido e ainda não salvo (b: como estava)
  function esc(t) { return String(t == null ? '' : t).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function pl(n, a, b) { return n + ' ' + (n === 1 ? a : b); }
  function nota(d, b, k) { var a = d && d.aval && d.aval[b]; return a && a[k] != null ? String(a[k]) : ''; }
  function larga() { R = {}; S = { chave: '', vai: false, msg: '', ruim: false, vi: {} }; }
  function mudei() { return Object.keys(R).length > 0; }
  function chave(x) { return x.sess() + '|' + x.iso(); }
  function abre(x) { var k = chave(x); if (S.chave !== k) { larga(); S.chave = k; } }
  // o mês (ou a pessoa) mudou por trás da tela: redesenha antes de aceitar qualquer toque
  function velha(x) { if (S.chave === chave(x)) return false; larga(); x.sujo(false); x.toast('A tela mudou de mês. Confira e toque de novo.'); x.redesenha(); return true; }
  // o retrato de uma parte como a tela mostra (sem quem conferiu), para não confirmar o que ninguém viu
  function canon(o) { if (Array.isArray(o)) return '[' + o.map(canon).join() + ']'; if (o && typeof o === 'object') return '{' + Object.keys(o).sort().filter(function (k) { return ['conf', 'por', 'em', 'confPor', 'confEm', 'bdpNao'].indexOf(k) < 0 && o[k] !== '' && o[k] != null; }).map(function (k) { return k + ':' + canon(o[k]); }).join() + '}'; return String(o); }
  function retrato(d) { var o = {}; PARTES.forEach(function (k) { o[k] = d && d[k] ? canon(d[k]) : ''; }); return o; }
  // quantas respostas do check list mudaram do mês anterior: null sem um dos dois
  function difCk(a, b) { if (!a || !b) return null; var x = a.itens || {}, y = b.itens || {}, v = {}; Object.keys(x).concat(Object.keys(y)).forEach(function (k) { v[k] = 1; }); return Object.keys(v).filter(function (k) { return String(x[k] || '') !== String(y[k] || ''); }).length; }
  // a situação do contrato no mês: o que tem, o que falta confirmar e as notas em branco (com o que está na tela)
  function sit(x, c, d) {
    var o = { tem: !!d && PARTES.some(function (k) { return !!d[k]; }), falta: PARTES.filter(function (k) { return d && d[k] && !d[k].conf; }), vazias: 0 };
    if (d && d.aval) x.grupos.forEach(function (g) { g[1].forEach(function (i) { var r = R[c.id + '|' + g[0] + '|' + i[0]]; if (!(r ? r.v : nota(d, g[0], i[0]))) o.vazias++; }); });
    var pt = x.partes(c.id); o.sem = PARTES.filter(function (k) { return pt.indexOf(k) >= 0 && !(d && d[k]); });
    o.mexeu = Object.keys(R).some(function (k) { return k.indexOf(c.id + '|') === 0; }); return o;
  }
  function conta(x) {   // as notas diferentes do mês anterior, com o que está na tela
    var n = 0, cs = {}, tot = 0; x.cts().forEach(function (c) { var d = x.dados(c.id), a = x.antes(c.id); if (!d || !d.aval) return; x.grupos.forEach(function (g) { g[1].forEach(function (i) { var r = R[c.id + '|' + g[0] + '|' + i[0]], v = r ? r.v : nota(d, g[0], i[0]); tot++; if (a && a.aval && v !== nota(a, g[0], i[0])) { n++; cs[c.id] = 1; } }); }); });
    return { n: n, c: Object.keys(cs).length, tot: tot };
  }
  function css() {
    if (document.getElementById('supNtCss')) return; var s = document.createElement('style'); s.id = 'supNtCss';
    s.textContent = '.sup-h>.nt-hb{flex:0 1 auto;margin-left:auto}.nt-t{overflow:auto;border:1px solid var(--line);border-radius:10px}.nt-t table{border-collapse:collapse;width:100%;min-width:860px;font-size:13px}.nt-t th,.nt-t td{padding:2px 8px;height:23px;border-top:1px solid var(--line);text-align:center;white-space:nowrap}.nt-t thead th{border-top:0;background:#F7F8FA;position:sticky;top:0;z-index:2}.nt-t th:first-child,.nt-t td:first-child{text-align:left;position:sticky;left:0;background:var(--panel);z-index:1}.nt-t thead th:first-child{z-index:3;background:#F7F8FA;font-weight:600}.nt-t tr.g td{background:#F7F8FA;font-weight:700;text-align:left}.nt-t .sup-ct{justify-content:center}.nt-t th small{display:block;font-weight:400;color:var(--ink-3);font-size:11px}.nt-t td.m{background:#E3E9FA;color:#12275C}.nt-t td.m b{font-weight:800}.nt-t td small.de{color:var(--ink-3)}' +
      '.nt-n{appearance:none;-webkit-appearance:none;border:1px solid transparent;background:transparent;font:inherit;color:inherit;text-align:center;text-align-last:center;width:34px;height:22px;min-height:0;padding:0;border-radius:6px;cursor:pointer}.nt-n:hover,.nt-n:focus-visible{border-color:#6F88C9;background:var(--panel)}.nt-t td.m .nt-n{font-weight:800}.nt-t td.r{box-shadow:inset 0 0 0 2px #1E3A8A}.nt-n option{color:#111;background:#fff}.nt-ig{border:0;background:none;font:inherit;color:var(--ink-3);cursor:pointer;padding:2px 8px;border-radius:6px}.nt-ig.nt-dt{display:block;margin:0 auto;color:#8A5A00;font-size:11.5px;text-decoration:underline}.nt-ig:hover{text-decoration:underline}.nt-ig.d{color:#12275C;font-weight:700}.nt-q{display:inline-flex;border:1px solid var(--line);border-radius:6px;overflow:hidden}.nt-q button{border:0;background:var(--panel);font:inherit;font-size:12px;padding:2px 9px;min-height:0;color:inherit;cursor:pointer}.nt-q button+button{border-left:1px solid var(--line)}.nt-q button[aria-pressed=true]{background:#DCE5FA;color:#12275C;font-weight:700}.nt-b{display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin:0 0 10px;font-size:13px}.nt-b span{flex:1 1 260px}';
    document.head.appendChild(s);
  }
  function pagina(x) {
    css(); abre(x); var iso = x.iso(), m = x.curto(iso), ma = x.curto(x.mesAnt()), C = x.cts(), ed = x.pode() && !S.vai && !x.ocupado(), K = conta(x), st = {}, conf = 0, por = 0, ini = 0, dis = ed ? '' : ' disabled'; S.vi = {};   // sempre um novo: a gravação em andamento guarda o de quando se tocou em Confirmar
    C.forEach(function (c) { var o = st[c.id] = sit(x, c, x.dados(c.id)); S.vi[c.id] = retrato(x.dados(c.id)); if (o.tem) ini++; if (o.tem && !o.falta.length && !o.sem.length && !o.mexeu) conf++; if (o.falta.length || o.mexeu) por++; });
    var bts = '<div class="sup-hb nt-hb"><button type="button" class="btn" data-s="nt-um">Um contrato por vez</button>' + (x.pode() && (ini || por) ? '<button type="button" class="btn primary" data-s="nt-conf"' + (por && ed ? '' : ' disabled') + '>' + (S.vai ? 'Salvando…' : !por ? pl(conf, 'confirmado ✓', 'confirmados ✓') : por === C.length ? 'Confirmar os ' + por : 'Confirmar ' + pl(por, 'contrato', 'contratos')) + '</button>' : '') + '</div>';
    var h = x.tit('Avaliações e check lists · ' + x.mesNome(iso), 'O que mudou de ' + esc(ma) + ' para ' + esc(m) + '. ' + (K.n ? pl(K.n, 'nota mudou', 'notas mudaram') + ', em ' + pl(K.c, 'contrato', 'contratos') + '.' : K.tot ? 'Nenhuma nota mudou.' : 'Nenhum contrato começou o mês.'), bts);
    if (x.aviso) h += x.aviso;
    if (S.msg) h += '<p class="sup-nota' + (S.ruim ? ' sup-falta' : '') + '" role="' + (S.ruim ? 'alert' : 'status') + '">' + esc(S.msg) + '</p>';
    var nr = Object.keys(R).length; if (nr) h += '<div class="nt-b" role="status"><span><b>' + pl(nr, 'mudança', 'mudanças') + '</b> ainda sem salvar. "Confirmar" salva e marca como conferido.</span><button type="button" class="btn" data-s="nt-salva"' + dis + '>Só salvar</button><button type="button" class="btn" data-s="nt-desc"' + (S.vai ? ' disabled' : '') + '>Descartar</button></div>';
    if (!C.length) return h + '<p class="sup-nota">Nenhum contrato deste mês tem avaliação nem check list.</p>';
    h += '<div class="nt-t"><table><thead><tr><th scope="col">' + (x.pode() ? 'Toque na nota para mudar' : 'Contrato') + '</th>' + C.map(function (c) { var o = st[c.id]; return '<th scope="col"><span class="sup-ct"><i style="background:' + esc(c.cor) + '"></i><b>' + esc(c.n) + '</b></span><small>' + (o.mexeu ? 'sem salvar' : !o.tem ? 'não começou' : o.falta.length ? 'a conferir' : o.sem.length ? '<span class="sup-falta" title="Sem ' + esc(o.sem.map(function (k) { return NOME[k]; }).join(', ')) + ' neste mês">' + (o.sem.indexOf('aval') >= 0 ? 'sem notas' : 'sem check list') + '</span>' : 'conferido ✓') + '</small></th>'; }).join('') + '</tr></thead><tbody>';
    x.grupos.forEach(function (g) {
      h += '<tr class="g"><td colspan="' + (C.length + 1) + '">' + esc(g[2]) + '</td></tr>';
      g[1].forEach(function (i) {
        h += '<tr><td>' + esc(i[1]) + '</td>' + C.map(function (c) {
          var d = x.dados(c.id), a = x.antes(c.id), k = c.id + '|' + g[0] + '|' + i[0], r = R[k]; if (!d || !d.aval) return '<td class="sup-cinza">–</td>';
          var v = r ? r.v : nota(d, g[0], i[0]), v0 = a && a.aval ? nota(a, g[0], i[0]) : null, mu = v0 !== null && v0 !== v;
          return '<td class="' + (mu ? 'm' : '') + (r ? ' r' : '') + '">' + (mu ? '<small class="de">' + (v0 || 'sem nota') + ' → </small>' : '') + (x.pode() ? '<select class="nt-n" data-nt="' + esc(k) + '" aria-label="' + esc(i[1] + ', CT ' + c.n + (mu ? ', era ' + (v0 || 'sem nota') : '')) + '"' + dis + '>' + (v ? '' : '<option value="" selected>?</option>') + OPS.map(function (o) { return '<option value="' + o + '"' + (v === o ? ' selected' : '') + '>' + o + '</option>'; }).join('') + '</select>' : '<b>' + (esc(v) || '?') + '</b>') + '</td>';
        }).join('') + '</tr>';
      });
    });
    h += '<tr class="g"><td colspan="' + (C.length + 1) + '">Check lists, ' + x.cks.reduce(function (s, k) { return s + k[2]; }, 0) + ' respostas por contrato</td></tr>' + x.cks.map(function (k) {
      return '<tr><td>' + esc(k[1]) + ' <small class="sup-cinza">' + k[2] + '</small></td>' + C.map(function (c) { var d = x.dados(c.id), a = x.antes(c.id), n = difCk(d && d[k[0]], a && a[k[0]]); if (!d || !d[k[0]]) return '<td class="sup-cinza">–</td>';
        return '<td' + (n ? ' class="m"' : '') + '><button type="button" class="nt-ig' + (n ? ' d' : '') + '" data-s="nt-ck" data-c="' + esc(c.id) + '" data-k="' + k[0] + '" title="Abrir o ' + NOME[k[0]] + ' do CT ' + esc(c.n) + '">' + (n === null ? 'sem anterior' : n ? pl(n, 'mudou', 'mudaram') : 'igual') + '</button></td>'; }).join('') + '</tr>';
    }).join('');
    // as perguntas do mês: o "Não" se responde aqui; o "Sim" pede detalhe e abre a página das perguntas
    var its = {}, fq = 0; x.pq.cts().forEach(function (i) { its[i.cid] = i; });
    var qs = x.pq.l.map(function (q) { return '<tr><td>' + esc(q[1]) + '</td>' + C.map(function (c) {
      var i = its[c.id], v = R[c.id + '|pq|' + q[0]], s = i ? x.pq.sit(i, q[0], v ? { v: v.v } : null) : { st: 'na' }; if (s.st === 'na') return '<td class="sup-cinza">–</td>'; if (s.st === 'sei') return '<td class="sup-cinza" title="a medição ainda não está no SEI: os ensaios ficam para o relatório seguinte">fora do SEI</td>'; if (s.st === 'ini' || s.st === 'semkm') return '<td class="sup-cinza">' + (s.st === 'ini' ? 'não começou' : 'falta o km') + '</td>';
      if (s.st === 'falta') fq++; var at = v ? v.v : s.v; return '<td' + (v ? ' class="r"' : '') + '><span class="nt-q" role="group" aria-label="' + esc(q[1] + ' CT ' + c.n) + '">' + [['nao', 'Não'], ['sim', 'Sim']].map(function (o) { return '<button type="button" data-s="nt-pq" data-c="' + esc(c.id) + '" data-q="' + q[0] + '" data-v="' + o[0] + '" aria-pressed="' + (at === o[0]) + '"' + dis + '>' + o[1] + '</button>'; }).join('') + '</span>' + (s.st === 'falta' && at === 'sim' && s.det ? '<button type="button" class="nt-ig nt-dt" data-s="nt-pq" data-c="' + esc(c.id) + '" data-q="' + q[0] + '" data-v="sim">' + esc(s.det) + '</button>' : '') + '</td>'; }).join('') + '</tr>'; }).join('');
    if (x.pq.cts().length) h += '<tr class="g"><td colspan="' + (C.length + 1) + '">Perguntas do mês' + (fq ? ', ' + (fq === 1 ? 'uma sem resposta' : fq + ' sem resposta') : ', todas respondidas') + '</td></tr>' + qs;
    return h + '</tbody></table></div><p class="sup-nota">3 bom · 2 satisfatório · 1 insatisfatório · 0 péssimo · x não se aplica. Azul é o que mudou de ' + esc(ma) + '. "Confirmar" vale para as notas e os três check lists; as perguntas só quem sabe responde. O "Sim" abre a página das perguntas, para dizer o que houve.</p>';
  }
  function poe(k, v, b) { if (v === b) delete R[k]; else R[k] = { v: v, b: b }; }
  function campo(x, t, fim) {
    var k = t && t.dataset && t.dataset.nt; if (!k) return false; if (!fim || S.vai || !x.pode() || velha(x)) return true;
    var p = k.split('|'), at = nota(x.dados(p[0]), p[1], p[2]), b = R[k] ? R[k].b : at; if (OPS.indexOf(t.value) < 0) return true; poe(k, t.value, b); S.msg = ''; x.sujo(mudei()); x.redesenha('[data-nt="' + k + '"]'); return true;
  }
  // grava contrato por contrato; a nota que outra pessoa mudou no meio não é trocada sem avisar
  function grava(x, conf) {
    var iso = x.iso(), s9 = S, l = x.cts().filter(function (c) { var o = sit(x, c, x.dados(c.id)); return o.mexeu || (conf && o.tem && o.falta.length); }), er = [], bra = [], mud = [], vi = S.vi, ok = 0, okC = 0; if (S.vai || !l.length) return Promise.resolve();
    if (x.ocupado()) { x.toast('Há outra gravação em andamento: espere terminar.'); return Promise.resolve(); }
    S.vai = true; S.msg = ''; x.redesenha();
    return l.reduce(function (pr, c) {
      return pr.then(function () {
        if (S !== s9) return; var ks = Object.keys(R).filter(function (k) { return k.indexOf(c.id + '|') === 0; }), foi = {}, marcou = 0, segura = 0; ks.forEach(function (k) { foi[k] = R[k].v; });
        return Promise.resolve().then(function () { return x.grava(c.id, iso, function (d) {
          var out = [], ag = retrato(d), v0 = vi[c.id] || {}; marcou = segura = 0;
          ks.forEach(function (k) {
            var p = k.split('|'), o = R[k];
            if (p[1] === 'pq') { var sv = x.pq.salvo(c.id, p[2]).v; if (sv !== o.b && sv !== o.v) { out.push(k); o.b = sv; } return; }
            if (!d.aval) throw new Error('as notas do mês não estão mais começadas'); var at = nota(d, p[1], p[2]); if (at !== o.b && at !== o.v) { out.push(k); o.b = at; }
          });
          if (out.length) throw new Error('outra pessoa mudou ' + out.map(function (k) { return x.rotulo(k) + ' para ' + ({ nao: 'Não', sim: 'Sim', '': 'sem resposta' }[R[k].b] || R[k].b); }).join(', ') + '; se salvar de novo, vale o da sua tela');
          ks.forEach(function (k) { var p = k.split('|'); if (p[1] === 'pq') x.pq.poe(d, p[2], foi[k]); else { d.aval[p[1]] = d.aval[p[1]] || {}; d.aval[p[1]][p[2]] = foi[k]; } });
          if (conf) PARTES.forEach(function (k) { if (!d[k] || d[k].conf) return; if (ag[k] !== v0[k]) { segura = 1; return; } if (k === 'aval' && x.grupos.some(function (g) { return g[1].some(function (i) { return !nota(d, g[0], i[0]); }); })) { segura = 2; return; } d[k].conf = true; marcou = 1; });
        }); }).then(function () { ok++; if (segura === 1) mud.push(c.n); if (segura === 2) bra.push(c.n); if (!segura) okC += marcou; if (S !== s9) return; ks.forEach(function (k) { if (R[k] && R[k].v === foi[k]) delete R[k]; }); }, function (e) { er.push('CT ' + c.n + ': ' + ((e && e.message) || 'erro')); });
      });
    }, Promise.resolve()).then(function () {
      if (S !== s9) { if (ok < l.length) x.toast('A página fechou no meio: ' + ok + ' de ' + l.length + ' contratos foram salvos.'); return; } S.vai = false; x.sujo(mudei()); S.ruim = !!(er.length || bra.length || mud.length);
      S.msg = [mud.length ? 'Outra pessoa mudou ' + (mud.length > 1 ? 'os contratos ' : 'o CT ') + mud.join(', ') + ' depois que você abriu a tela: o que é novo não foi marcado como conferido. Veja como ficou e confirme de novo.' : '', er.length ? 'Não deu para salvar ' + er.join('; ') + '. O que você mudou continua na tela.' : '', bra.length ? 'As notas ' + (bra.length > 1 ? 'dos contratos ' + bra.join(', ') : 'do CT ' + bra[0]) + ' têm item em branco (?) e não foram marcadas como conferidas: escolha a nota, ou "x" se não se aplica.' : ''].filter(Boolean).join(' ');
      if (ok) x.toast(conf && okC ? pl(okC, 'contrato confirmado.', 'contratos confirmados.') : 'Salvo.'); x.redesenha();
    });
  }
  function acao(x, a, b) {
    if (a !== 'nt-um' && velha(x)) return; if (a === 'nt-um') return x.um(''); if (a === 'nt-ck') return x.um(b.dataset.c, b.dataset.k); if (S.vai) return;
    if (a === 'nt-desc') { R = {}; S.msg = ''; x.sujo(false); x.redesenha(); return; }   // vale também se a medição foi entregue no meio da edição
    if (!x.pode()) return;
    if (a === 'nt-salva') return grava(x, false); if (a === 'nt-conf') return grava(x, true);
    if (a === 'nt-pq') {
      var c = b.dataset.c, q = b.dataset.q, k = c + '|pq|' + q, v = b.dataset.v, at = x.pq.salvo(c, q).v; if (v === 'sim') return x.pq.abre(c, q);
      if (!R[k] && at === 'sim') { var sv = x.pq.salvo(c, q); if (Object.keys(sv).some(function (z) { return z !== 'v' && String(sv[z] || '').trim(); }) && !raiz.confirm('Esta pergunta está com "Sim" e o que houve já foi escrito (' + Object.keys(sv).filter(function (z) { return z !== 'v' && String(sv[z] || '').trim(); }).map(function (z) { return String(sv[z]).trim().slice(0, 60); }).join('; ') + '). Trocar para "Não" apaga isso. Trocar?')) return; }
      if (!(R[k] || at === 'nao')) { var du = x.pq.duvida(c, q); if (du && !raiz.confirm(du)) return; }
      poe(k, R[k] ? R[k].b : at === 'nao' ? '' : 'nao', at); if (R[k] && R[k].v === '' && at !== 'nao') delete R[k]; S.msg = ''; x.sujo(mudei()); x.redesenha('[data-s="nt-pq"][data-c="' + c + '"][data-q="' + q + '"][data-v="nao"]');
    }
  }
  raiz.SupNotas = { pagina: pagina, acao: acao, campo: campo, larga: larga, mudei: mudei, ocupado: function () { return S.vai; }, conta: conta, difCk: difCk, sit: sit, _t: { R: function () { return R; }, S: function () { return S; }, grava: grava } };
})(typeof window !== 'undefined' ? window : globalThis);
