/* v472 (25/12/2026, canvas "O que o site pode preencher", parte 2): o diário de obra da supervisora feito no site.
   Um lançamento por dia (tempo, tarefas, observação); prazo, sábado, domingo e feriado o site calcula; as linhas dos contratos vêm dos relatórios
   semanais (lidos neste computador por sup-semanais.js) ou do que a pessoa escreve. As folhas do mês saem em PDF no mesmo formulário de hoje e vão
   para o anexo "Diário de obra da supervisora" (rdo-sup), que o P07 e os P14 já usam.
   Fica em sup_mes do contrato da supervisão: dados.diario = { dias: { '2': { m, t, ex, mot, tf, rs, obs, cons, ct: { <contrato>: texto }, por, em } },
   sem: [{ ini, fim, arq, cts: { '558': ['serviço'] } }], env: { imp, por, em } }. A chuva em mm continua em dados.chuvaSup. O banco e o Drive chegam por x (diCtx). */
(function (raiz) {
  'use strict';
  var TAR = [['Levantamento do ICM', 'Levantamento do ICM ou Demais Levantamentos de Campo', 'Levantamento de ICM e/ou demais tipos'], ['Manutenção e conservação', 'Acompanhamento da manutenção e conservação', 'Acompanhamento de manutenção e conservação'],
    ['Visita de inspeção', 'Visita de Inspeção', 'Visita de inspeção'], ['Contratos CREMA', 'Acompanhamento dos Contratos CREMA', 'Acompanhamento dos contratos CREMA'], ['Conferência de medições', 'Conferência de Medições', 'Análise e conferência de medições'],
    ['Parecer técnico', 'Elaboração de Parecer Técnico', 'Elaboração de parecer técnico'], ['Inventário da malha', 'Atualização do Inventário da Malha', 'Atualização do inventário da malha'], ['Relatório mensal', 'Elaboração de Relatório Mensal ou Periódico', 'Elaboração de relatório(s) mensais e/ou periódicos'],
    ['Reuniões', 'Reuniões Diversas', 'Reunião'], ['Outros', 'Outros', 'Outros']];
  var RES = ['Equipamentos', 'Mão de obra', 'Infraestrutura', 'Climáticas / Meteorológicas', 'Financeira', 'Qualidade', 'Atendimento à Fiscalização', 'Prazo', 'Meio Ambiente', 'Outros'];
  var SEMN = ['domingo', 'segunda-feira', 'terça-feira', 'quarta-feira', 'quinta-feira', 'sexta-feira', 'sábado'], MES = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
  var TEMPO = { s: 'Sol', c: 'Chuva', n: 'Sem registro' };
  var SEMRDO = 'Sem registro neste dia';   // v480: antes dizia que o RDO não estava no SEI, sem ter conferido
  function obj(x) { return x && typeof x === 'object' && !Array.isArray(x) ? x : {}; }
  function cp(x) { return JSON.parse(JSON.stringify(x)); }
  function p2(n) { return (n < 10 ? '0' : '') + n; }
  function semAc(t) { return String(t || '').normalize('NFD').replace(/[\u0300-\u036f]/g, ''); }
  function letras(t) { return semAc(t).toLowerCase().replace(/[^a-z0-9]/g, ''); }
  function limpa(t) { return String(t || '').replace(/\s+/g, ' ').replace(/[\s;.,]+$/, '').trim(); }
  function esc(t) { return String(t == null ? '' : t).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function utc(i) { return Date.UTC(+i.slice(0, 4), +i.slice(5, 7) - 1, +i.slice(8, 10)); }
  function entre(a, b) { return Math.round((utc(b) - utc(a)) / 864e5); }
  function data(iso, d) { return iso.slice(0, 8) + p2(d); }
  function dow(i) { return new Date(utc(i)).getUTCDay(); }
  function nDias(iso) { return new Date(Date.UTC(+iso.slice(0, 4), +iso.slice(5, 7), 0)).getUTCDate(); }
  function br(i) { return i ? i.slice(8, 10) + '/' + i.slice(5, 7) + '/' + i.slice(0, 4) : ''; }
  // os feriados que não dependem de decreto: os nacionais, a adesão do Pará (15/08), a Sexta-feira Santa e o Corpus Christi
  function feriado(i) {
    var fx = { '01-01': 'Confraternização Universal', '04-21': 'Tiradentes', '05-01': 'Dia do Trabalho', '08-15': 'Adesão do Pará', '09-07': 'Independência', '10-12': 'Nossa Senhora Aparecida', '11-02': 'Finados', '11-15': 'Proclamação da República', '11-20': 'Consciência Negra', '12-25': 'Natal' }[i.slice(5)];
    if (fx) return fx;
    var y = +i.slice(0, 4), a = y % 19, b = Math.floor(y / 100), c = y % 100, h = (19 * a + b - Math.floor(b / 4) - Math.floor((b - Math.floor((b + 8) / 25) + 1) / 3) + 15) % 30, l = (32 + 2 * (b % 4) + 2 * Math.floor(c / 4) - h - c % 4) % 7, m = Math.floor((a + 11 * h + 22 * l) / 451), z = h + l - 7 * m + 114;
    var k = Math.round((utc(i) - Date.UTC(y, Math.floor(z / 31) - 1, z % 31 + 1)) / 864e5); return k === -2 ? 'Sexta-feira Santa' : k === 60 ? 'Corpus Christi' : '';
  }
  // o expediente do dia: 'n' normal, 'm' meio, 's' sem. O que a pessoa escolheu (ex) vale mais do que o calendário
  function exp(iso, d, r) {
    var i = data(iso, d), w = dow(i), f = feriado(i), e = r && /^[nms]$/.test(r.ex || '') ? r.ex : f || w === 0 ? 's' : w === 6 ? 'm' : 'n', mo = limpa(r && r.mot);
    var por = mo || (f ? 'Feriado' : w === 0 ? 'Domingo' : w === 6 ? 'Sábado' : ''); return { e: e, mot: por, fer: f, tx: e === 's' ? 'Sem Expediente' + (por ? ' - ' + por : '') : e === 'm' ? 'Meio Expediente' + (por ? ' - ' + por : '') : '' };
  }
  function limpaDia(x) {
    x = obj(x); var o = { m: /^[scn]$/.test(x.m || '') ? x.m : '', t: /^[scn]$/.test(x.t || '') ? x.t : '', ex: /^[nms]$/.test(x.ex || '') ? x.ex : '', mot: String(x.mot || '').slice(0, 60), obs: String(x.obs || '').slice(0, 200), cons: String(x.cons || '').slice(0, 900), tf: [], rs: [], ct: {} };
    ['tf', 'rs'].forEach(function (k) { (Array.isArray(x[k]) ? x[k] : []).forEach(function (n) { if (n >= 0 && n < 10 && n === Math.floor(n) && o[k].indexOf(n) < 0) o[k].push(n); }); o[k].sort(function (a, b) { return a - b; }); });
    Object.keys(obj(x.ct)).forEach(function (k) { var t = String(x.ct[k] || '').trim().slice(0, 700); if (t) o.ct[k] = t; }); if (x.st && !o.tf.length) o.st = 1; if (x.por) o.por = x.por; if (x.em) o.em = x.em; return o;
  }
  function semanas(D) { return (Array.isArray(D.sem) ? D.sem : []).filter(function (s) { return s && /^\d{4}-\d\d-\d\d$/.test(s.ini || '') && /^\d{4}-\d\d-\d\d$/.test(s.fim || '') && s.fim >= s.ini; }).sort(function (a, b) { return a.ini < b.ini ? -1 : 1; }); }
  function per(s) { return (s.ini.slice(5, 7) === s.fim.slice(5, 7) ? s.ini.slice(8) : s.ini.slice(8) + '/' + s.ini.slice(5, 7)) + ' a ' + s.fim.slice(8) + '/' + s.fim.slice(5, 7); }
  // a linha do contrato no dia: { t, de, k: 'mao' | 'exp' | 'sem' | 'nada' }
  function linha(D, iso, d, r, c) {
    var e = exp(iso, d, r), t = r && r.ct && r.ct[c.id]; if (t) return { t: t, de: 'digitado', k: 'mao' };
    if (e.e === 's') return { t: e.tx, de: e.mot ? e.mot.toLowerCase() : 'sem expediente', k: 'exp' };
    var i = data(iso, d), s = semanas(D).filter(function (y) { return y.ini <= i && y.fim >= i && y.cts && y.cts[c.n]; })[0]; if (!s) return { t: SEMRDO, de: 'sem informação', k: 'nada' };
    var l = (Array.isArray(s.cts[c.n]) ? s.cts[c.n] : []).map(limpa).filter(Boolean).map(function (t) { return /^[A-ZÀ-Ý][a-zà-ÿ]/.test(t) ? t.charAt(0).toLowerCase() + t.slice(1) : t; }), nm = (/^\s*(\d{2,3})\b/.exec(s.arq || '') || [])[1];
    return { t: l.length ? 'Semana de ' + per(s) + ': ' + l.join('; ') + '.' : 'Sem atividades na semana de ' + per(s) + '.', de: 'semanal' + (nm ? ' ' + nm : ''), k: 'sem' };
  }
  function pronto(iso, d, r) { var f = []; if (!r || !r.m) f.push('o tempo da manhã'); if (!r || !r.t) f.push('o tempo da tarde'); if (exp(iso, d, r).e !== 's' && !(r && (r.tf.length || r.st))) f.push('as tarefas'); return f; }
  // o conteúdo do mês, pronto para a folha e para a impressão digital do envio
  function mes(D, iso, cts, cab) {
    D = obj(D); var o = [], n = nDias(iso); for (var d = 1; d <= n; d++) (function (d) {
      var r = limpaDia(obj(D.dias)[d]), e = exp(iso, d, r), i = data(iso, d);
      o.push({ d: d, data: SEMN[dow(i)] + ', ' + p2(d) + ' de ' + MES[+iso.slice(5, 7) - 1] + ' de ' + iso.slice(0, 4), dec: cab.ini ? entre(cab.ini, i) : null, sal: cab.ini && cab.prazo ? cab.prazo - entre(cab.ini, i) : null, obs: [e.tx, limpa(r.obs)].filter(Boolean).join('. '), m: TEMPO[r.m] || '', t: TEMPO[r.t] || '',
        tf: e.e === 's' ? [] : r.tf, st: r.st && e.e !== 's' ? 1 : undefined, rs: e.e === 's' ? [] : r.rs, cons: r.cons.trim(), l: cts.map(function (c) { return [c.num + ' - ' + c.emp, linha(D, iso, d, r, c).t]; }), falta: pronto(iso, d, r) });
    })(d); return o;
  }
  function imp(L, cab) { var t = JSON.stringify([L.map(function (x) { return [x.d, x.dec, x.sal, x.obs, x.m, x.t, x.tf, x.rs, x.cons, x.l].concat(x.st ? 1 : []); }), cab]), h = 0x811c9dc5, g = 5381; for (var i = 0; i < t.length; i++) { h = Math.imul(h ^ t.charCodeAt(i), 16777619) >>> 0; g = (Math.imul(g, 33) + t.charCodeAt(i)) >>> 0; } return h.toString(36) + g.toString(36); }

  // ================================================================ as folhas: uma por dia, no formulário de hoje, na largura do texto do Word (453,5 pt)
  var FOLHA = [453.5, 600];
  function folhas(o) {   // { L: mes(), cab: { num, emp, ini, fim, resp }, so: dia }
    var P = raiz.PDFLib, doc, F, B, pr = P.rgb(0.07, 0.07, 0.07), cz = P.rgb(0.75, 0.75, 0.75), es = P.rgb(0.25, 0.25, 0.25), br1 = P.rgb(1, 1, 1), W = FOLHA[0] - 1, X = 0.5, C = o.cab, R = [];
    var latim = function (t) { return String(t == null ? '' : t).replace(/[^\u0020-\u007e\u00a0-\u00ff\u2013\u2014\u2018\u2019\u201c\u201d\u2022\u2026]/g, function (c) { return semAc(c).replace(/[^\u0020-\u007e]/g, ' '); }).replace(/ +/g, ' ').trim(); };
    var quebra = function (t, f, tam, larg) { var out = [], at = ''; latim(t).split(' ').forEach(function (p) { while (f.widthOfTextAtSize(p, tam) > larg && p.length > 1) { var c = p.length - 1; while (c > 1 && f.widthOfTextAtSize(p.slice(0, c), tam) > larg) c--; if (at) { out.push(at); at = ''; } out.push(p.slice(0, c)); p = p.slice(c); } var j = at ? at + ' ' + p : p; if (f.widthOfTextAtSize(j, tam) <= larg) at = j; else { out.push(at); at = p; } }); if (at) out.push(at); return out; };
    return P.PDFDocument.create().then(function (d) { doc = d; doc.setTitle('Diário de obra da supervisora · ' + (o.titulo || '')); doc.setAuthor('Bruno Leite'); doc.setSubject('CT ' + C.num); return Promise.all([doc.embedFont(P.StandardFonts.Helvetica), doc.embedFont(P.StandardFonts.HelveticaBold)]); })
      .then(function (f) { F = f[0]; B = f[1]; o.L.forEach(function (x) { if (!o.so || o.so === x.d) uma(x); }); return doc.save(); }).then(function (b) { return { b: b, pags: R }; });
    function uma(x) {
      var pg = doc.addPage(FOLHA), y = FOLHA[1] - 0.5; R.push(x.d);
      var cx = function (x0, w, h, cor) { pg.drawRectangle({ x: x0, y: y - h, width: w, height: h, borderColor: pr, borderWidth: 0.5, color: cor }); };
      var tx = function (t, x0, w, h, tam, f, al, cor) { var l = Array.isArray(t) ? t : quebra(t, f || F, tam, w - 4), lh = tam * 1.18, y0 = y - (h - l.length * lh) / 2 - tam * 0.93; l.forEach(function (s, k) { var g = f || F; pg.drawText(s, { x: al === 'c' ? x0 + (w - g.widthOfTextAtSize(s, tam)) / 2 : x0 + 2, y: y0 - k * lh, size: tam, font: g, color: cor || pr }); }); };
      var faixa = function (t, al) { cx(X, W, 9.5, cz); tx(t, X, W, 9.5, 6.2, B, al || 'c'); y -= 9.5; };
      var par = function (l, h) { var x0 = X; l.forEach(function (c) { cx(x0, c[1], h, c[2] ? cz : undefined); if (c[0]) tx(c[0], x0, c[1], h, 6.2, F, c[3] || (c[2] ? '' : 'c')); x0 += c[1]; }); y -= h; };
      cx(X, W, 16, es); tx('RELATÓRIO DIÁRIO DE OBRA', X, W, 16, 9, F, 'c', br1); y -= 16;
      cx(X, W * 0.55, 30); cx(X + W * 0.55, W * 0.45, 30); tx(C.emp, X + W * 0.55, W * 0.45, 30, 8.6, F, 'c'); y -= 30;
      var w = [62, 99, 87, 42, 78, W - 368], n0 = function (v) { return v == null ? '' : String(v); };
      par([['Nº Contrato', w[0], 1], [C.num, w[1]], ['Ordem de Serviço', w[2], 1, 'c'], [br(C.ini), w[3]], ['Término do contrato', w[4], 1, 'c'], [br(C.fim), w[5]]], 9.5);
      par([['Prazo da obra', w[0], 1], [n0(C.prazo), w[1]], ['Tempo decorrido', w[2], 1, 'c'], [n0(x.dec), w[3]], ['Saldo de prazo', w[4], 1, 'c'], [n0(x.sal), w[5]]], 9.5);
      [['Responsável técnico', C.resp], ['Data', x.data], ['Observações', x.obs]].forEach(function (l) { var q = quebra(l[1] || '', F, 6.2, W - w[0] - 4); par([[l[0], w[0], 1], [q, W - w[0], 0, 'e']], Math.max(9.5, q.length * 7.32 + 2.2)); });
      y -= 5; faixa('Turno/Tempo'); [['Manhã', x.m], ['Tarde', x.t], ['Noite (se aplicável)', '']].forEach(function (l) { par([[l[0], 74, 1], [l[1], W - 74, 0, 'e']], 9.5); });
      var dez = function (tit, nomes, on, h) { y -= 5; faixa(tit); var q = W / 10; nomes.forEach(function (t, k) { cx(X + k * q, q, h); tx(quebra(t, F, 5.2, q - 1.5), X + k * q, q, h, 5.2, F, 'c'); }); y -= h; nomes.forEach(function (t, k) { cx(X + k * q, q, 9); if (on.indexOf(k) >= 0) tx('X', X + k * q, q, 9, 6.6, B, 'c'); }); y -= 9; };
      dez('Tarefas desenvolvidas', TAR.map(function (t) { return t[1]; }), x.tf, 27); dez('Evento com restrições', RES, x.rs, 15);
      var cs = []; if (x.tf.length) { cs.push('As tarefas desenvolvidas foram:'); x.tf.forEach(function (k) { cs.push(' - ' + TAR[k][2]); }); } if (x.st) cs.push('Sem registro das tarefas deste dia.'); if (x.cons) (x.cons.split(/\n+/).length > 24 ? [x.cons.replace(/\s*\n+\s*/g, '; ')] : x.cons.split(/\n+/)).forEach(function (t) { cs = cs.concat(quebra(t, F, 6, W - 8)); });
      y -= 5; faixa('Considerações importantes'); var hc = Math.max(34, cs.length * 7.1 + 5); cx(X, W, hc); cs.forEach(function (t, k) { pg.drawText(latim(t), { x: X + (/^ - /.test(t) ? 6 : 3), y: y - 8 - k * 7.1, size: 6, font: F, color: pr }); }); y -= hc;
      var topo = function (c) { faixa('Considerações por contrato' + (c ? ' (continuação)' : ''), 'e'); if (c) return; cx(X, W, 9.5); tx('Os contratos desta folha são de serviços prestados ao longo da BR-230', X, W, 9.5, 6.2, B); y -= 9.5; }; y -= 5; topo();
      // o tamanho da letra diminui até caber na folha; se nem assim couber, o resto vai para uma folha de continuação
      var wa = 150, wb = W - wa, tam = 6.2, ls, mede = function () { ls = x.l.map(function (l) { var a = quebra(l[0], B, tam, wa - 4), b = quebra(l[1], F, tam, wb - 4); return { a: a, b: b, h: Math.max(a.length, b.length) * tam * 1.18 + 3.4 }; }); return ls.reduce(function (s, l) { return s + l.h; }, 0); };
      while (mede() > y - 1 && tam > 4.9) tam -= 0.2;
      ls.forEach(function (l) { if (y - l.h < 0.5) { pg = doc.addPage(FOLHA); R.push(x.d); y = FOLHA[1] - 0.5; tx(x.data, X, W, 10, 6.2, F); y -= 11; topo(1); } cx(X, wa, l.h); cx(X + wa, wb, l.h); var y0 = y - 1.7 - tam * 0.93; l.a.forEach(function (s, k) { pg.drawText(s, { x: X + 2, y: y0 - k * tam * 1.18, size: tam, font: B, color: pr }); }); l.b.forEach(function (s, k) { pg.drawText(s, { x: X + wa + 2, y: y0 - k * tam * 1.18, size: tam, font: F, color: pr }); }); y -= l.h; });
    }
  }

  // ================================================================ a tela (o alto de "Supervisão no mês")
  // R: o que foi escrito e ainda não salvo, por dia do mês aberto; morre ao trocar de mês, de pessoa ou ao sair da página
  var R = null, S = { dia: 0, ab: '', vai: '', msg: '', ruim: false, chave: '' };
  function abre(x) { var k = x.sess() + '|' + x.iso(); if (S.chave !== k) { R = {}; S = { dia: 0, ab: '', vai: '', msg: '', ruim: false, chave: k }; } if (!R) R = {}; }
  function larga() { R = null; S = { dia: 0, ab: '', vai: '', msg: '', ruim: false, chave: '' }; }
  function mudei() { return !!R && Object.keys(R).length > 0; }
  function base(x, d) { var r = limpaDia(obj(obj(x.dados().diario).dias)[d]), mm = x.mm(d); r.mm = mm == null ? '' : String(mm).replace('.', ','); return r; }
  function mmDe(x, d) { var v = x.mm(d); return v == null ? '' : String(v).replace('.', ','); }
  // a chuva em mm também se lança na grade do mês: no rascunho ela só vale se foi mexida aqui (mx), com o valor que havia (mm0)
  function dia(x, d) { var r = R && R[d]; if (!r) return base(x, d); if (!r.mx) r.mm = mmDe(x, d); return r; }
  function rasc(x, d) { if (!R[d]) R[d] = base(x, d); return dia(x, d); }
  function D0(x) {   // o mês como a tela mostra: o salvo com o que está escrito por cima
    var D = cp(obj(x.dados().diario)); D.dias = obj(D.dias); Object.keys(R || {}).forEach(function (d) { D.dias[d] = R[d]; }); return D;
  }
  function escolhe(x) { var iso = x.iso(), n = nDias(iso), h = x.hoje(), i; if (S.dia >= 1 && S.dia <= n) return S.dia; if (h.slice(0, 7) === iso.slice(0, 7)) return (S.dia = +h.slice(8, 10)); for (i = 1; i <= n; i++) if (pronto(iso, i, dia(x, i)).length) return (S.dia = i); return (S.dia = 1); }
  function tempo(r) { return !r.m && !r.t ? '' : r.m === 'n' && r.t === 'n' ? 'Sem registro' : r.m === 'c' && r.t === 'c' ? 'Chuva' : r.m === 'c' ? 'Chuva de manhã' : r.t === 'c' ? 'Chuva à tarde' : r.m && r.t ? 'Sol' : 'Falta um turno'; }
  function anterior(x, d) { for (var i = d - 1; i >= 1; i--) { var r = dia(x, i); if ((r.m || r.t || r.tf.length) && exp(x.iso(), i, r).e !== 's') return i; } return 0; }
  function css() {
    if (document.getElementById('supDiCss')) return; var s = document.createElement('style'); s.id = 'supDiCss';
    s.textContent = '.di-cal{display:grid;grid-template-columns:repeat(7,minmax(0,1fr));gap:6px;margin:8px 0 14px}.di-cal>span{font-size:12px;color:var(--ink-3)}.di-d{display:block;text-align:left;border:1px solid var(--line);border-radius:8px;background:var(--panel);padding:6px 8px;min-height:48px;font:inherit;color:inherit;cursor:pointer}.di-d b{display:block;font-size:13px}.di-d b i{float:right;font:400 11px/1.3 inherit;font-style:normal;color:var(--ink-3)}.di-d small{font-size:12px;color:var(--ink-3)}.di-d.c small{color:#1D4ED8;font-weight:700}.di-d.x{background:#EEF1F5}.di-d.f small{color:#8A5300;font-weight:700}.di-d[aria-pressed=true]{outline:2px solid #1E3A8A;outline-offset:-1px;background:#E8EDFB}' +
      '.di-c{border:1px solid var(--line);border-radius:10px;padding:14px;margin:0 0 16px}.di-h{display:flex;gap:8px;align-items:center;justify-content:space-between;flex-wrap:wrap;margin:0 0 10px}.di-h h5{margin:0;font-size:15px}.di-l{display:flex;gap:10px 18px;flex-wrap:wrap;align-items:center;margin:0 0 10px;font-size:13px}.di-l>label,.di-l>div{display:flex;gap:7px;align-items:center}.di-s{display:inline-flex;border:1px solid var(--line);border-radius:7px;overflow:hidden}.di-s button{border:0;background:var(--panel);padding:7px 12px;font:inherit;color:inherit;cursor:pointer}.di-s button[aria-pressed=true]{background:#DCE5FA;color:#12275C;font-weight:700}.di-l input[type=text],.di-l select{font:inherit;padding:6px 8px;border:1px solid var(--line);border-radius:7px;background:var(--panel);color:inherit;min-width:0}.di-mm{width:64px}' +
      '.di-t{display:flex;flex-wrap:wrap;gap:7px;margin:0 0 10px}.di-t button{border:1px solid var(--line);border-radius:999px;background:var(--panel);padding:6px 12px;font:inherit;font-size:13px;color:inherit;cursor:pointer}.di-t button[aria-pressed=true]{background:#DCE5FA;border-color:#6F88C9;color:#12275C;font-weight:700}.di-ct{list-style:none;margin:0;padding:0;border:1px solid var(--line);border-radius:8px}.di-ct>li{display:grid;grid-template-columns:84px minmax(0,1fr) auto;gap:10px;align-items:center;padding:7px 10px;border-top:1px solid var(--line);font-size:13px}.di-ct>li:first-child{border-top:0}.di-ct p{margin:0;overflow-wrap:anywhere}.di-ct .ed{grid-column:1/-1}.di-ct textarea,.di-ob textarea{width:100%;box-sizing:border-box;font:inherit;padding:7px 9px;border:1px solid var(--line);border-radius:7px;background:var(--panel);color:inherit}.di-r{display:flex;gap:8px;align-items:center;justify-content:flex-end}.di-nav,.di-q{display:none}.di-ob{margin:0 0 10px}.di-ob summary{cursor:pointer;font-size:13px;font-weight:600}.di-ob label{display:block;font-size:13px;margin:8px 0 0}' +
      '@media (max-width:700px){.di-cal{display:none}.di-tudo{margin:0 0 20px}.di-tudo>.sup-pe{margin-bottom:0}.di-tudo>.sup-pe .btn{flex:1;justify-content:center;min-height:44px}.di-um .di-q{display:block;margin:4px 0 10px;font-weight:700;font-size:14px}.di-um>.di-h:has(h5[hidden]){display:none}.di-nav .btn{justify-content:center}.di-nav{display:grid;grid-template-columns:1fr 1.6fr 1fr;gap:8px;margin:0 0 14px}.di-nav .btn{min-height:44px}.di-l>div.tp{display:grid;grid-template-columns:62px 1fr;width:100%}.di-s{display:flex}.di-s button{flex:1;min-height:44px}.di-t button{min-height:44px;padding:8px 14px}.di-ct>li{grid-template-columns:minmax(0,1fr) auto}.di-ct>li>p{grid-column:1/-1;grid-row:2}.di-c{padding:12px}.di-um{border:0;border-radius:0;padding:0}.di-um .di-l>label>span,.di-um .tp>span:first-child{font-weight:700}.di-l input[type=text],.di-l select,.di-ct textarea,.di-ob textarea{font-size:16px;min-height:44px}.di-igual{display:none}.di-r .btn,.di-ob .btn,.di-ob summary{min-height:44px}.di-ob summary{padding:10px 0;box-sizing:border-box}}';
    document.head.appendChild(s);
  }
  function seg(rot, k, ops, v, ed) { return '<div class="tp"><span>' + rot + '</span><span class="di-s" role="group" aria-label="' + rot + '">' + ops.map(function (o) { return '<button type="button" data-s="di-seg" data-k="' + k + '" data-v="' + o[0] + '" aria-pressed="' + (v === o[0]) + '"' + (ed ? '' : ' disabled') + '>' + o[1] + '</button>'; }).join('') + '</span></div>'; }
  function faltam(x) { var l = [], n = nDias(x.iso()); for (var i = 1; i <= n; i++) if (pronto(x.iso(), i, dia(x, i)).length) l.push(i); return l; }
  function btSalva(x) { var nr = nR(); return x.pode() && !x.podeGravar() ? '<button type="button" class="btn primary" data-s="di-salva"' + (nr && !S.vai ? '' : ' disabled') + '>' + (nr > 1 ? 'Salvar ' + nr + ' dias' : 'Salvar o dia') + '</button>' : ''; }
  function titulo(x) {   // o alto da página: [título, frase, botões]
    css(); abre(x); var iso = x.iso(), n = nDias(iso), d = escolhe(x), w = SEMN[dow(data(iso, d))], f = faltam(x).length;
    if (x.cel()) return ['Diário · ' + d + ' de ' + MES[+iso.slice(5, 7) - 1], w.charAt(0).toUpperCase() + w.slice(1) + ' · ' + d + ' de ' + n + ' dias' + (f && f < n ? ' · ' + (n - f) + (n - f === 1 ? ' pronto' : ' prontos') : !f ? ' · todos prontos' : ''), ''];
    return ['Diário da supervisora · ' + x.mesNome(), 'Um lançamento por dia. O mesmo diário entra no P07 e nos P14. ' + (f === n ? 'Nenhum dia pronto.' : f ? (n - f) + ' de ' + n + ' dias prontos.' : '<b>Os ' + n + ' dias estão prontos.</b>'), '<div class="sup-hb di-hb"><button type="button" class="btn" data-s="di-ver"' + (S.vai || x.lendo() || x.semFicha() ? ' disabled' : '') + '>Ver as ' + n + ' folhas</button>' + btSalva(x) + '</div>'];
  }
  function pagina(x) {
    css(); abre(x); var iso = x.iso(), n = nDias(iso), d = escolhe(x), cel = x.cel(), nao = x.podeGravar(), ed = x.pode() && !nao, D = D0(x), cts = x.cts(), cab = x.cab(), mm9 = MES[+iso.slice(5, 7) - 1], i, h = '';
    var fal = faltam(x), sem0 = 0, r = dia(x, d), e = exp(iso, d, r), an = anterior(x, d), nr = nR(), sm = semanas(D).filter(function (s) { return s.fim >= data(iso, 1) && s.ini <= data(iso, n); });
    var env = obj(obj(x.dados().diario).env), doc = x.doc(), velho = env.imp && !nao && !x.lendo() && !x.semFicha() && env.imp !== imp(mes(x.dados().diario, iso, cts, cab), cab), outro = !!(env.imp && doc.ok && doc.lote && env.lote && doc.lote !== env.lote),   // pelo lote do envio, não pela hora do computador
      pq = velho ? mudou(env, cts, cab) : '';
    h += '<div class="di-tudo">';
    if (nao && x.pode()) h += '<p class="sup-nota">' + esc(nao) + '</p>';
    if (x.semFicha()) h += '<p class="sup-nota sup-falta sup-imp">Não deu para ler as datas do contrato no SIAC (' + esc(x.semFicha()) + '): as folhas ficam para depois. <button type="button" class="btn small" data-s="di-ficha">Tentar de novo</button></p>';
    if (!x.lendo() && !x.semFicha() && !(cab.ini && cab.fim && cab.prazo)) h += '<p class="sup-nota sup-falta">A ficha do contrato está sem ' + [cab.ini ? '' : 'o início dos serviços', cab.fim ? '' : 'o término da vigência', cab.prazo ? '' : 'o prazo'].filter(Boolean).join(', ') + ': o campo sai em branco nas folhas. As datas vêm do SIAC ou da ficha da supervisora.</p>';
    if (S.vai) h += '<p class="sup-nota" id="supDiVai" role="status">' + esc(S.vai) + '</p>'; if (S.msg) h += '<p class="sup-nota' + (S.ruim ? ' sup-falta' : '') + '" role="' + (S.ruim ? 'alert' : 'status') + '">' + esc(S.msg) + '</p>';
    h += '<div class="di-cal">' + ['seg', 'ter', 'qua', 'qui', 'sex', 'sáb', 'dom'].map(function (t) { return '<span>' + t + '</span>'; }).join('') + new Array((dow(data(iso, 1)) + 6) % 7 + 1).join('<span></span>');
    for (i = 1; i <= n; i++) { var ri = dia(x, i), ei = exp(iso, i, ri), te = tempo(ri), fi = pronto(iso, i, ri), ro = ei.e === 's' ? (ei.fer ? 'feriado' : 'folga') : ei.e === 'm' ? 'meio dia' : ''; h += '<button type="button" class="di-d' + (ei.e === 's' ? ' x' : '') + (fi.length && te ? ' f' : /Chuva/.test(te) ? ' c' : '') + '" data-s="di-dia" data-d="' + i + '" aria-pressed="' + (i === d) + '" aria-label="Dia ' + i + ', ' + (te || 'sem lançamento') + (ro ? ', ' + ro : '') + '"' + (ei.fer ? ' title="' + esc(ei.fer) + '"' : '') + '><b>' + i + (R[i] ? ' •' : '') + (ro ? '<i>' + ro + '</i>' : '') + '</b><small>' + (fi.length && te ? 'falta ' + (fi[0] === 'as tarefas' ? 'tarefa' : 'o tempo') : te || '&nbsp;') + '</small></button>'; }
    h += '</div><div class="di-nav"><button type="button" class="btn" data-s="di-dia" data-d="' + (d - 1) + '"' + (d > 1 ? '' : ' disabled') + ' aria-label="Dia anterior">‹ ' + (d > 1 ? d - 1 : '') + '</button><button type="button" class="btn" data-s="di-igual"' + (ed && an ? '' : ' disabled') + '>' + (an === d - 1 ? 'Igual a ontem' : an ? 'Igual ao dia ' + an : 'Igual a ontem') + '</button><button type="button" class="btn" data-s="di-dia" data-d="' + (d + 1) + '"' + (d < n ? '' : ' disabled') + ' aria-label="Dia seguinte">' + (d < n ? d + 1 : '') + ' ›</button></div>';
    // o dia
    var ds = SEMN[dow(data(iso, d))]; h += '<section class="di-c di-um"><div class="di-h"><h5' + (cel && !e.fer ? ' hidden' : '') + '>' + (cel ? 'Feriado' : ds.charAt(0).toUpperCase() + ds.slice(1) + ', ' + d + ' de ' + mm9) + (e.fer ? ' · ' + esc(e.fer) : '') + '</h5><button type="button" class="btn small di-igual" data-s="di-igual"' + (ed && an ? '' : ' disabled') + '>' + (an && an !== d - 1 ? 'Igual ao dia ' + an : 'Igual ao dia anterior') + '</button></div>';
    h += '<div class="di-l">' + seg('Manhã', 'm', [['s', 'Sol'], ['c', 'Chuva']], r.m, ed) + seg('Tarde', 't', [['s', 'Sol'], ['c', 'Chuva']], r.t, ed) + '<label>Chuva <input type="text" class="di-mm" inputmode="decimal" data-di="mm" data-di-d="' + d + '" value="' + esc(r.mm) + '"' + (ed ? '' : ' disabled') + '> mm</label><label>Expediente <select data-di="ex" data-di-d="' + d + '"' + (ed ? '' : ' disabled') + '>' + [['n', 'normal'], ['m', 'meio dia'], ['s', 'sem expediente']].map(function (o) { return '<option value="' + o[0] + '"' + (e.e === o[0] ? ' selected' : '') + '>' + o[1] + '</option>'; }).join('') + '</select></label>' + (e.e !== 'n' ? '<label>Motivo <input type="text" data-di="mot" data-di-d="' + d + '" maxlength="60" value="' + esc(e.mot) + '"' + (ed ? '' : ' disabled') + '></label>' : '') + '</div>';
    h += '<p class="sup-nota sup-falta" id="supDiSol"' + (sol(r) ? '' : ' hidden') + '>O dia tem chuva em mm e os dois turnos marcados com sol. Se choveu à noite, está certo.</p>';
    if (e.e !== 's') h += '<p class="di-q">O que foi feito</p><div class="di-t" role="group" aria-label="O que foi feito">' + TAR.map(function (t, k) { return '<button type="button" data-s="di-tf" data-k="' + k + '" title="' + esc(t[1]) + '" aria-pressed="' + (r.tf.indexOf(k) >= 0) + '"' + (ed ? '' : ' disabled') + '>' + t[0] + '</button>'; }).join('') + '</div>';
    h += '<details class="di-ob"' + (S.ob || r.st || r.obs || r.cons || r.rs.length ? ' open' : '') + '><summary data-s="di-ob">Observação, considerações e restrições</summary><label>Observação do dia<textarea rows="1" data-di="obs" data-di-d="' + d + '" maxlength="200"' + (ed ? '' : ' disabled') + '>' + esc(r.obs) + '</textarea></label><label>Considerações importantes (além das tarefas)<textarea rows="2" data-di="cons" data-di-d="' + d + '" maxlength="900"' + (ed ? '' : ' disabled') + '>' + esc(r.cons) + '</textarea></label><p class="sup-nota" style="margin:8px 0 0">Não há registro do tempo neste dia? <button type="button" class="btn small" data-s="di-semt" aria-pressed="' + (r.m === 'n' && r.t === 'n') + '"' + (ed ? '' : ' disabled') + '>' + (r.m === 'n' && r.t === 'n' ? 'Desfazer' : 'Marcar "sem registro"') + '</button></p>' + (e.e !== 's' ? '<p class="sup-nota" style="margin:8px 0 0">Não há registro das tarefas neste dia? <button type="button" class="btn small" data-s="di-semtf" aria-pressed="' + !!r.st + '"' + (ed ? '' : ' disabled') + '>' + (r.st ? 'Desfazer' : 'Marcar "tarefas sem registro"') + '</button></p>' : '') +
      (e.e !== 's' ? '<p class="sup-nota" style="margin:8px 0 6px">Evento com restrições</p><div class="di-t" role="group" aria-label="Evento com restrições">' + RES.map(function (t, k) { return '<button type="button" data-s="di-rs" data-k="' + k + '" aria-pressed="' + (r.rs.indexOf(k) >= 0) + '"' + (ed ? '' : ' disabled') + '>' + t + '</button>'; }).join('') + '</div>' : '') + '</details>';
    h += '<ul class="di-ct">' + cts.map(function (c) {
      var l = linha(D, iso, d, r, c), ab = S.ab === c.id && ed; if (l.k === 'nada') sem0++;
      return '<li><span class="sup-ct"><i style="background:' + esc(c.cor) + '"></i><b>CT ' + esc(c.n) + '</b></span><p data-di-l="' + esc(c.id) + '"' + (l.k === 'nada' ? ' class="sup-cinza"' : '') + '>' + esc(l.t) + '</p><span class="di-r"><span class="sup-sel ' + selo(l) + '" data-di-o="' + esc(c.id) + '">' + esc(l.de) + '</span>' + (ed ? '<button type="button" class="btn small" data-s="di-ct" data-c="' + esc(c.id) + '" aria-expanded="' + ab + '" aria-label="Escrever a linha do CT ' + esc(c.n) + '">' + (ab ? 'Fechar' : 'Mudar') + '</button>' : '') + '</span>' +
        (ab ? '<div class="ed"><textarea rows="2" data-di="ct" data-di-d="' + d + '" data-c="' + esc(c.id) + '" maxlength="700" aria-label="O que o CT ' + esc(c.n) + ' fez no dia" placeholder="O que o contrato fez no dia, pelo diário da construtora">' + esc(r.ct[c.id] || '') + '</textarea><div class="di-r" style="margin-top:7px">' + '<button type="button" class="btn small" data-s="di-auto" data-c="' + esc(c.id) + '"' + (r.ct[c.id] ? '' : ' hidden') + '>Voltar ao automático</button><button type="button" class="btn small" data-s="di-nada" data-c="' + esc(c.id) + '"' + (r.ct[c.id] ? ' hidden' : '') + '>Sem atividades</button><button type="button" class="btn small" data-s="di-semana" data-c="' + esc(c.id) + '"' + (r.ct[c.id] && e.e !== 's' ? '' : ' hidden') + '>Repetir na semana</button>' + '</div></div>' : '') + '</li>';
    }).join('') + '</ul></section>';
    // os semanais e o envio
    if (!cel) h += '<section class="di-c"><div class="di-h"><p class="sup-nota" style="margin:0;flex:1 1 320px"><b>Relatórios semanais</b> · ' + (sm.length ? 'lidos: ' + sm.map(per).join(', ') + '.' : 'nenhum lido neste mês.') + ' Os serviços de cada contrato entram nos dias da semana. O PDF é lido neste computador e não é enviado.</p>' + (ed ? '<label class="btn sup-smn-up"' + (S.vai ? ' aria-disabled="true"' : '') + ' style="position:relative;overflow:hidden">' + (sm.length ? 'Ler outros PDFs' : 'Ler os semanais') + '<input type="file" accept="application/pdf,.pdf" multiple data-di-pdf="1" aria-label="Escolher os PDFs dos relatórios semanais" style="position:absolute;inset:0;opacity:0;cursor:pointer"' + (S.vai ? ' disabled' : '') + '></label>' : '') + '</div>' +
      '<div class="di-h" style="margin:0"><p class="sup-nota" style="margin:0;flex:1 1 320px"><b>Nos relatórios</b> · ' + (doc.lendo ? 'conferindo o Drive…' : doc.erro ? 'o Drive não respondeu.' : !doc.ok ? 'o diário de ' + mm9 + ' ainda não foi para o P07 e os P14.' : !env.imp ? 'há um PDF enviado de fora do site. Usar o do site troca o PDF.' : outro ? '<span class="sup-falta">depois do envio de ' + esc(env.por || '') + ', outro PDF entrou por Relatórios e anexos e é ele que vale. Usar o do site troca o PDF.</span>' : velho ? '<span class="sup-falta">' + (pq || 'o diário mudou') + ' depois do envio de ' + esc(env.por || '') + ', ' + br(String(env.em || '').slice(0, 10)) + '. Envie de novo.</span>' : 'enviado por ' + esc(env.por || '') + ', ' + br(String(env.em || '').slice(0, 10)) + '.') +
      (fal.length ? ' Falta ' + (fal.length === 1 ? 'o dia ' : fal.length > 12 ? 'lançar ' + fal.length + ' dias' : 'os dias ') + (fal.length > 12 ? '' : fal.join(', ')) + '.' : '') + '</p>' + (ed ? '<button type="button" class="btn" data-s="di-envia"' + (fal.length || nr || S.vai || x.lendo() || !!x.semFicha() || !doc.envia || doc.lendo || (doc.ok && env.imp && !velho && !outro) ? ' disabled' : '') + '>Usar nos relatórios</button>' : '') + '</div>' + (ed && !doc.envia && !doc.lendo && !doc.erro ? '<p class="sup-nota" style="margin:8px 0 0">Só o Administrador e o engenheiro enviam.</p>' : '') + '</section>';
    else if (sem0 && ed) h += '<p class="sup-nota">Os relatórios semanais são lidos no computador.</p>';
    if (cel) { var bS = btSalva(x); if (bS) h += '<div class="sup-pe">' + bS + '</div>'; }
    return h + '</div>';
  }
  // por que a folha enviada já não é a de agora: entrou ou saiu contrato, ou a ficha mudou
  function mudou(env, cts, cab) {
    if (!Array.isArray(env.cts)) return ''; var n = cts.map(function (c) { return c.n; }), a = n.filter(function (k) { return env.cts.indexOf(k) < 0; }), b = env.cts.filter(function (k) { return n.indexOf(k) < 0; });
    return [a.length ? 'entrou o CT ' + a.map(esc).join(', ') : '', b.length ? 'saiu o CT ' + b.map(esc).join(', ') : '', env.cab !== JSON.stringify(cab) ? 'as datas ou os dados do contrato mudaram' : ''].filter(Boolean).join(' e ');
  }
  function sol(r) { return num(r.mm) > 0 && r.m === 's' && r.t === 's'; }
  function num(t) { var v = String(t == null ? '' : t).trim().replace(/\s/g, '').replace(',', '.'); if (!v) return null; v = Number(v); return isFinite(v) && v >= 0 && v < 1000 ? Math.round(v * 10) / 10 : NaN; }
  function volta(x, d) { if (R[d] && (!R[d].mx || String(R[d].mm).trim() === mmDe(x, d)) && marca(limpaDia(R[d])) === marca(base(x, d))) delete R[d]; x.sujo(mudei()); }   // desfez tudo o que mudou: não há o que salvar
  function marca(r) { var o = limpaDia(r); delete o.por; delete o.em; return JSON.stringify([o, r.mx ? String(r.mm || '').trim() : 0]); }   // o que a pessoa escreveu no dia
  function avisa(t, ruim) { S.msg = t; S.ruim = !!ruim; }
  function salva(x) {
    var ds = Object.keys(R), ru = []; if (!ds.length || S.vai) return; ds.forEach(function (d) { var v = R[d].mx ? num(R[d].mm) : null; if (v !== null && !isFinite(v)) ru.push(d); }); if (ru.length) { S.dia = +ru[0]; avisa('A chuva do dia ' + ru.join(', ') + ' não é um número de mm.', 1); return x.redesenha(); }
    var foi = cp(R), de = {}, s9 = S, em9 = '', vivo = function () { return S === s9 && !!R; };   // sair e voltar abre outra página (outro S): o rascunho novo não é desta gravação
     ds.forEach(function (d) { de[d] = marca(R[d]); }); S.vai = 'Guardando…'; avisa(''); x.redesenha();
    return Promise.resolve().then(function () { return x.grava(function (dd, q) {
      var D = dd.diario = obj(dd.diario); D.dias = obj(D.dias);
      var dois = ds.filter(function (d) { var o = obj(D.dias[d]); return (o.em || '') !== (foi[d].em || ''); });   // outra pessoa salvou o mesmo dia depois que este rascunho começou
      if (dois.length) { dois.forEach(function (d) { if (R && R[d]) R[d].em = obj(D.dias[d]).em || ''; }); S.dia = +dois[0]; throw new Error((obj(D.dias[dois[0]]).por || 'outra pessoa') + ' salvou o dia ' + dois.join(', ') + ' enquanto você escrevia. Se salvar de novo, fica o que está na sua tela'); }
      var ch = obj(dd.chuvaSup), mm = Array.isArray(ch.mm) ? ch.mm.slice() : [], mx = false, tem = function (d) { var v = mm[+d - 1]; return typeof v === 'number' ? String(v).replace('.', ',') : ''; };
      var cho = ds.filter(function (d) { return foi[d].mx && tem(d) !== foi[d].mm0 && num(tem(d)) !== num(foi[d].mm); });   // a chuva do dia foi lançada por outro caminho no meio
      if (cho.length) { var l9 = cho.map(function (d) { return 'dia ' + d + ': ' + (tem(d) || 'sem') + (tem(d) ? ' mm' : ' chuva'); }).join(', '); cho.forEach(function (d) { if (R && R[d]) R[d].mm0 = tem(d); }); S.dia = +cho[0]; throw new Error('a chuva em mm mudou enquanto você escrevia (' + l9 + '). Se salvar de novo, fica o que está na sua tela'); }
      em9 = q.em;
      ds.forEach(function (d) { var o = limpaDia(foi[d]), v = foi[d].mx ? num(foi[d].mm) : null, k = +d - 1; o.por = q.por; o.em = q.em; ['ex', 'mot', 'obs', 'cons'].forEach(function (a) { if (!o[a]) delete o[a]; }); if (!o.rs.length) delete o.rs; if (!Object.keys(o.ct).length) delete o.ct; D.dias[d] = o; if (foi[d].mx && (mm[k] == null ? null : mm[k]) !== v) { while (mm.length < k) mm.push(null); mm[k] = v; mx = true; } });
      if (mx) dd.chuvaSup = { mm: mm, por: q.por, em: q.em };
    }); }).then(function () { x.toast(ds.length === 1 ? 'Dia ' + ds[0] + ' salvo.' : ds.length + ' dias salvos.'); if (!vivo()) return; S.vai = '';
      ds.forEach(function (d) { if (!R[d]) return; if (marca(R[d]) === de[d]) delete R[d]; else { R[d].em = em9; if (foi[d].mx) { var v = num(foi[d].mm); R[d].mm0 = v == null ? '' : String(v).replace('.', ','); } } });   // quem seguiu escrevendo no dia não entra em conflito consigo
      x.sujo(mudei()); x.redesenha(); }, function (e) { if (!vivo()) return x.toast('O diário não foi salvo: ' + ((e && e.message) || 'erro') + '.'); S.vai = ''; avisa('Não deu para salvar (' + ((e && e.message) || 'erro') + '). O que foi escrito continua na tela.', 1); x.redesenha(); });
  }
  function ler(x, files) {
    var l = [].slice.call(files || []).filter(function (f) { return /\.pdf$/i.test(f.name) || f.type === 'application/pdf'; }), nov = [], er = [], avs = [], k = S.chave, vivo = function () { return S.chave === k && R; }; if (S.vai || !l.length) return;
    S.vai = 'Preparando o leitor…'; avisa(''); x.redesenha();
    return x.leitor().then(function (y) { return l.reduce(function (c, f, i) { return c.then(function () { if (!vivo()) return; diz('Lendo ' + f.name + ' (' + (i + 1) + ' de ' + l.length + ')…'); return f.arrayBuffer().then(function (b) { return y.S.ler(new Uint8Array(b), f.name, y.L, function (p, t) { if (vivo()) diz('Lendo ' + f.name + ' (' + (i + 1) + ' de ' + l.length + '): página ' + p + ' de ' + t); }); }).then(function (r) { var z = daLeitura(r); if (z.av.length) avs.push(f.name + ': ' + z.av.join('; ')); delete z.av; nov.push(z); }, function (e) { er.push(f.name + ' (' + ((e && e.message) || 'não deu para ler') + ')'); }); }); }, Promise.resolve()); }).then(function () {
      if (!vivo()) return; var iso = x.iso(), fora = nov.filter(function (s) { return s.fim < data(iso, 1) || s.ini > data(iso, nDias(iso)); }); nov = nov.filter(function (s) { return fora.indexOf(s) < 0; }); fora.forEach(function (s) { er.push(s.arq + ' (é da semana de ' + per(s) + ')'); });
      if (!nov.length) return; S.vai = 'Guardando…'; x.redesenha(); return x.grava(function (dd) { var D = dd.diario = obj(dd.diario); D.sem = juntaSem(semanas(D), nov); });
    }).then(function () { if (!vivo()) return; S.vai = ''; avisa((nov.length ? nov.length + (nov.length === 1 ? ' semanal lido' : ' semanais lidos') + ': os contratos já aparecem nos dias.' : '') + (er.length ? (nov.length ? ' ' : '') + 'Não entrou: ' + er.join('; ') + '.' : '') + (avs.length ? ' Confira: ' + avs.join('. ') + '.' : ''), !nov.length || avs.length); x.redesenha(); }, function (e) { if (!vivo()) return; S.vai = ''; avisa('Não deu para ler os semanais: ' + ((e && e.message) || 'erro') + '.', 1); x.redesenha(); });
  }
  // a mesma semana em mais de um PDF: cada contrato fica com o PDF lido por último; os que só estavam no outro continuam
  function juntaSem(l, nov) { l = cp(l); nov.forEach(function (z) { l.forEach(function (s) { if (s.ini === z.ini) Object.keys(z.cts).forEach(function (n) { delete obj(s.cts)[n]; }); }); l = l.filter(function (s) { return s.ini !== z.ini || (s.arq !== z.arq && Object.keys(obj(s.cts)).length); }); l.push(z); }); return l.sort(function (a, b) { return a.ini < b.ini ? -1 : 1; }).slice(-20); }
  // o que o leitor dos semanais achou, só com os serviços; sem a lista de serviços, valem as legendas das fotos
  function daLeitura(r) { var o = { ini: r.ini, fim: r.fim, arq: String(r.nome || '').slice(0, 120), cts: {}, semTx: [] }; Object.keys(r.cts || {}).forEach(function (n) { var c = r.cts[n], v = {}, l = (c.serv.length ? c.serv : c.fotos.map(function (f) { return f.leg; })).map(limpa).filter(function (t) { var k = letras(t); if (!k || v[k]) return false; v[k] = 1; return true; }).slice(0, 14).map(function (t) { return t.slice(0, 160); }); if (!l.length && c.fotos.length) o.semTx.push(n); else o.cts[n] = l; });
    o.av = (Array.isArray(r.avisos) ? r.avisos : []).slice(0, 6).concat(o.semTx.length ? ['CT ' + o.semTx.join(', ') + ': há fotos, mas nenhum serviço escrito; preencha a linha do contrato'] : []); delete o.semTx; return o; }
  function diz(t) { S.vai = t; var e = document.getElementById('supDiVai'); if (e) e.textContent = t; }
  function nomePdf(x) { return 'Diario de obra da supervisora - ' + semAc(x.mesNome()).replace(/ de /g, ' ') + '.pdf'; }
  function monta(x, D) { var iso = x.iso(), cab = x.cab(), cs = x.cts(), L = mes(D, iso, cs, cab); return x.libs().then(function () { return folhas({ L: L, cab: cab, titulo: x.mesNome() }); }).then(function (r) { r.imp = imp(L, cab); r.cts = cs.map(function (c) { return c.n; }); r.cab = JSON.stringify(cab); return r; }); }
  function envia(x) {
    if (S.vai || mudei()) return; var k = S.chave, vivo = function () { return S.chave === k; }, foi = false; S.vai = 'Montando as folhas…'; avisa(''); x.redesenha(); var im = '', ct9 = [], cb9 = '', lt9 = '';
    return monta(x, x.dados().diario).then(function (r) { if (!vivo()) throw new Error('a página mudou'); im = r.imp; ct9 = r.cts; cb9 = r.cab; diz('Enviando ao Drive…'); return x.manda(new File([r.b], nomePdf(x), { type: 'application/pdf' })); }).then(function (ok) { if (ok !== true) throw new Error('o PDF não chegou inteiro ao Drive'); foi = true; lt9 = x.lote(); if (!vivo()) return; return x.grava(function (dd, q) { var D = dd.diario = obj(dd.diario); D.env = { imp: im, lote: lt9, cts: ct9, cab: cb9, por: q.por, em: q.em }; }); })
      .then(function () { if (!vivo()) return; S.vai = ''; avisa('O diário está no P07 e nos P14. Quem já tinha baixado o Word desses relatórios precisa baixar de novo.'); x.redesenha(); }, function (e) { if (!vivo()) return; S.vai = ''; avisa((foi ? 'O PDF foi para o Drive, mas não deu para anotar no mês: ' : 'Nada foi enviado: ') + ((e && e.message) || 'erro') + '.', 1); x.redesenha(); });
  }
  function acao(x, a, b) {
    var at = document.activeElement; if (at && at !== b && at.dataset && at.dataset.di && at.blur) at.blur();   // no iPhone o toque no botão não tira o cursor do campo
    abre(x); var iso = x.iso(), n = nDias(iso), d = escolhe(x), v = b.dataset.v, k = b.dataset.k, r;
    if (a === 'di-ficha') { x.reficha(); x.redesenha(); return; }
    if (a === 'di-ob') { S.ob = !b.parentNode.open; return; }
    if (a === 'di-dia') { var nd = +b.dataset.d; if (nd >= 1 && nd <= n) { S.dia = nd; S.ab = ''; avisa(''); x.redesenha(); } return; }
    if (a === 'di-ver') {
      if (S.vai) return; var w = raiz.open('', '_blank'), kk = S.chave; S.vai = 'Montando as folhas…'; x.redesenha();
      return monta(x, D0(x)).then(function (o) { if (S.chave !== kk) { if (w) w.close(); return; } var u = URL.createObjectURL(new Blob([o.b], { type: 'application/pdf' })); if (w) w.location = u; else { var z = document.createElement('a'); z.href = u; z.download = nomePdf(x); document.body.appendChild(z); z.click(); z.remove(); } setTimeout(function () { URL.revokeObjectURL(u); }, 300000); S.vai = ''; x.redesenha(); }, function (e) { if (w) w.close(); if (S.chave !== kk) return; S.vai = ''; avisa('Não deu para montar as folhas: ' + ((e && e.message) || 'erro') + '.', 1); x.redesenha(); });
    }
    if (!x.pode() || x.podeGravar()) return;
    if (a === 'di-salva') return salva(x); if (a === 'di-envia') return envia(x);
    if (a === 'di-ct') { S.ab = S.ab === b.dataset.c ? '' : b.dataset.c; x.redesenha(); return; }
    r = rasc(x, d);
    if (a === 'di-seg' && /^[mt]$/.test(k)) r[k] = r[k] === v ? '' : v;
    else if (a === 'di-tf' || a === 'di-rs') { var l = r[a.slice(3)], i = l.indexOf(+k); if (i >= 0) l.splice(i, 1); else { l.push(+k); l.sort(function (p, q) { return p - q; }); } if (a === 'di-tf' && l.length) delete r.st; }
    else if (a === 'di-semtf') { if (r.st) delete r.st; else { r.st = 1; r.tf = []; } }
    else if (a === 'di-semt') r.m = r.t = r.m === 'n' && r.t === 'n' ? '' : 'n';
    else if (a === 'di-auto') delete r.ct[b.dataset.c]; else if (a === 'di-nada') r.ct[b.dataset.c] = 'Sem Atividades';
    else if (a === 'di-igual') { var an = anterior(x, d), o = an ? dia(x, an) : null; if (!o) { volta(x, d); return; } if ((r.m || r.t || r.tf.length || r.rs.length || Object.keys(r.ct).length) && !raiz.confirm('O dia ' + d + ' já tem lançamento. Trocar o tempo, as tarefas e as linhas dos contratos pelos do dia ' + an + '?')) { volta(x, d); return; } r.m = o.m; r.st = o.st; r.t = o.t; if (exp(iso, d, r).e !== 's') { r.tf = o.tf.slice(); r.rs = o.rs.slice(); r.ct = cp(o.ct); } }
    else if (a === 'di-semana') { var t = r.ct[b.dataset.c], q9 = 0, w0 = (dow(data(iso, d)) + 6) % 7, js = [], c9 = b.dataset.c; for (var j = d - w0; j <= d - w0 + 5; j++) if (j >= 1 && j <= n && j !== d && exp(iso, j, dia(x, j)).e !== 's') js.push(j);
      var ja = js.filter(function (j) { var y = dia(x, j).ct[c9]; return y && y !== t; }); if (ja.length && !raiz.confirm((ja.length === 1 ? 'O dia ' + ja[0] + ' já tem' : 'Os dias ' + ja.join(', ') + ' já têm') + ' outro texto para este contrato. Trocar também?\n\nCancelar: repete só nos dias sem texto.')) js = js.filter(function (j) { return ja.indexOf(j) < 0; });
      js.forEach(function (j) { if (dia(x, j).ct[c9] === t) return; rasc(x, j).ct[c9] = t; volta(x, j); q9++; }); x.toast('Repetido em mais ' + q9 + (q9 === 1 ? ' dia' : ' dias') + ' da semana. Falta salvar.'); }
    avisa(''); volta(x, d); x.redesenha();
  }
  function campo(x, t, muda) {   // true: é daqui
    if (!t || !t.dataset) return false; if (t.dataset.diPdf) { if (muda) { ler(x, t.files); t.value = ''; } return true; }
    var k = t.dataset.di; if (!k) return false; abre(x); if (!x.pode() || x.podeGravar()) return true; var d = +t.dataset.diD || escolhe(x), r = rasc(x, d);
    if (k === 'ct') { if (t.value.trim()) r.ct[t.dataset.c] = t.value.slice(0, 700); else delete r.ct[t.dataset.c]; } else if (k === 'ex') { r.ex = t.value; r.mot = ''; } else if (k === 'mm') { if (!r.mx) { r.mx = 1; r.mm0 = mmDe(x, d); } r.mm = t.value; } else if (/^(mot|obs|cons)$/.test(k)) r[k] = t.value;
    volta(x, d); if (d !== escolhe(x)) x.botao(nR()); else if (k === 'ex') { if (muda) x.redesenha(); } else pinta(x, d); return true;
  }
  function selo(l) { return l.k === 'mao' ? 'ok' : l.k === 'sem' ? 'az' : ''; }
  // enquanto se digita, só o que muda se atualiza: refazer a tela ao sair do campo engoliria o toque no botão seguinte
  function pinta(x, d) {
    var r = dia(x, d), D = D0(x), iso = x.iso(), p = document.getElementById('supDiSol'), e = exp(iso, d, r).e; if (p) p.hidden = !sol(r);
    x.cts().forEach(function (c) { var l = linha(D, iso, d, r, c), a = document.querySelector('[data-di-l="' + c.id + '"]'), o = document.querySelector('[data-di-o="' + c.id + '"]'); if (a) { a.textContent = l.t; a.className = l.k === 'nada' ? 'sup-cinza' : ''; } if (o) { o.textContent = l.de; o.className = 'sup-sel ' + selo(l); }
      [['auto', !r.ct[c.id]], ['nada', !!r.ct[c.id]], ['semana', !r.ct[c.id] || e === 's']].forEach(function (b) { var z = document.querySelector('[data-s="di-' + b[0] + '"][data-c="' + c.id + '"]'); if (z) z.hidden = b[1]; }); });
    x.botao(nR());
  }
  function nR() { return R ? Object.keys(R).length : 0; }
  raiz.SupDiario = { titulo: titulo, pagina: pagina, acao: acao, campo: campo, larga: larga, mudei: mudei, ocupado: function () { return !!S.vai; }, folhas: folhas, mes: mes, imp: imp, feriado: feriado, exp: exp, linha: linha, pronto: pronto, limpaDia: limpaDia, daLeitura: daLeitura, juntaSem: juntaSem, SEMRDO: SEMRDO, _t: { S: function () { return S; }, R: function () { return R; }, monta: monta } };
})(typeof window !== 'undefined' ? window : globalThis);
