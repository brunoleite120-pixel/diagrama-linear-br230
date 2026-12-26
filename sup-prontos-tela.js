/* PDFs prontos (v456, prancha 15 da proposta geral): a leitura no navegador e a tela. Carregado só quando a aba abre (supervisora.js: comProntos).
 * Os arquivos são lidos neste computador (lib/pdf-leitor.js, o pdf.js da Mozilla) e não são enviados nem alterados. O que o site achou fica guardado
 * neste computador, por pessoa e medição (o texto do PDF não fica). A resposta de cada linha vai para o mês do 393:
 *   sup_mes.dados.prontos[chave] = { nome, prod, ct, fp, vis, r: 'corrigir' | 'ajustar' | 'manter' | 'ok', mot, av: [avisos], por, em }
 * e só vale enquanto o conteúdo for o mesmo (fp) e não houver aviso novo (vis: os avisos respondidos). Nada aqui impede fechar a medição nem baixar o pacote: a tela avisa.
 */
(function () {
  'use strict';
  var REGRAS_V = 2, MAX = 600e6, MAX_R = 60, st = {}, ses = null, arqs = {}, lendo = null, ab = null, mot = {}, grav = false, amb = [], libP = null, urls = {}, parar = false, todos = false;
  function E() { return window.SupProntos; }
  function zera() { st = {}; arqs = {}; ab = null; mot = {}; motGuarda(); parar = true; lendo = null; grav = false; todos = false; Object.keys(urls).forEach(function (k) { URL.revokeObjectURL(urls[k]); }); urls = {}; }
  // o motivo digitado e ainda não gravado volta depois de recarregar a página, só nesta aba e para a mesma pessoa
  function motGuarda() { try { if (Object.keys(mot).length) sessionStorage.setItem('via230-prontos-mot', JSON.stringify({ s: E().hash(String(ses)), m: mot })); else if (ses !== null) sessionStorage.removeItem('via230-prontos-mot'); } catch (e) { /* sem guarda */ } }
  function sessao(X) {
    var s = X.sess(); if (s === ses) return s; zera(); ses = s;
    try { var v = JSON.parse(sessionStorage.getItem('via230-prontos-mot') || 'null'); if (v && v.s === E().hash(String(s)) && v.m) mot = v.m; } catch (e) { /* sem guarda */ }
    return s;
  }
  function lib() {
    if (!libP) libP = import(new URL('lib/pdf-leitor.js', document.baseURI).href).then(function (L) { L.GlobalWorkerOptions.workerSrc = new URL('lib/pdf-leitor-trab.js', document.baseURI).href; return L; })
      .catch(function () { libP = null; throw new Error('não deu para carregar o leitor de PDF: confira a internet'); });
    return libP;
  }
  // os pedaços de texto do pdf.js em linhas: muda de linha quando a altura muda
  function linhas(tc) {
    var o = '', uy = null, ux = 0;
    tc.items.forEach(function (x) {
      if (x.str === undefined || (x.hasEOL && !x.str)) return;
      var y = x.transform[5], h = Math.abs(x.transform[3]) || x.height || 8, x0 = x.transform[4];
      if (uy !== null && Math.abs(y - uy) > h * 0.5) o += '\n'; else if (uy !== null && x0 - ux > h * 0.25 && !/\s$/.test(o) && !/^\s/.test(x.str)) o += ' ';
      o += x.str; uy = y; ux = x0 + x.width;
    });
    return o.trim();
  }
  // a impressão de cada foto JPEG do arquivo, direto dos bytes (tamanho + amostra): a mesma foto em dois meses dá a mesma impressão
  function fotos(u) {
    var o = {}, p = 0, n = u.length, i, h, q, fim, passo;
    while ((p = u.indexOf(0xD8, p + 1)) > 0) {
      if (u[p - 1] !== 0xFF || u[p + 1] !== 0xFF || u[p - 2] !== 10 || u[p - 3] !== 109 && u[p - 4] !== 109) continue;   // "stream\n" ou "stream\r\n" e FF D8 FF
      q = p; fim = -1;
      while ((q = u.indexOf(0x65, q + 1)) > 0) if (u[q + 1] === 110 && u[q + 2] === 100 && u[q + 3] === 115 && u[q + 4] === 116 && u[q + 5] === 114) { fim = q; break; }   // endstr(eam)
      if (fim < 0) break;
      if (fim - p > 12000) { h = 0x811c9dc5; passo = Math.max(1, Math.floor((fim - p) / 8192)); for (i = p; i < fim - 4; i += passo) { h ^= u[i]; h = Math.imul(h, 16777619) >>> 0; } o[h.toString(36) + ((fim - p) >> 2).toString(36)] = 1; }
      p = fim; if (p >= n) break;
    }
    return Object.keys(o);
  }
  function impBytes(u) { var h = 0x811c9dc5, n = u.length, p = Math.max(1, Math.floor(n / 65536)); for (var i = 0; i < n; i += p) { h ^= u[i]; h = Math.imul(h, 16777619) >>> 0; } return h.toString(36) + '-' + n.toString(36); }
  function lePdf(L, arq, cam, prog) {
    var ft = [], imp = '', tar = null;
    return arq.arrayBuffer().then(function (b) {
      var u = new Uint8Array(b); ft = fotos(u); imp = impBytes(u);
      tar = L.getDocument({ data: u, verbosity: 0, disableFontFace: true, isEvalSupported: false, enableXfa: false, stopAtErrors: false });
      return tar.promise;
    }).then(function (d) {
      var P = [], i = 0, vai = function () {
        if (parar) return null;
        if (i >= d.numPages) return { P: P, fotos: ft, imp: imp };
        if (i === 2 && !E().vale(P, cam)) return { fora: true, pags: d.numPages };
        i++; if (i % 25 === 0) prog(i, d.numPages);
        return d.getPage(i).then(function (p) { return p.getTextContent().then(function (tc) { P.push(linhas(tc)); p.cleanup(); return vai(); }); });
      };
      return Promise.resolve(vai()).then(function (r) { if (r && !r.fora && !E().vale(P, cam)) r = { fora: true, pags: d.numPages }; return d.destroy().then(function () { return r; }); }, function (e) { throw e; });
    }).catch(function (e) { var x = function () { throw e; }; return tar ? tar.destroy().then(x, x) : x(); });   // com erro, o processo de leitura solta o arquivo
  }
  function errTxt(e) { var n = e && e.name; return n === 'PasswordException' ? 'o PDF tem senha' : n === 'InvalidPDFException' ? 'não abre como PDF: o arquivo está estragado ou não terminou de baixar' : n === 'NotReadableError' || n === 'NotFoundError' ? 'o computador não deixou ler: se está no OneDrive, espere baixar e escolha de novo' : /allocation|memory/i.test((e && e.message) || '') ? 'grande demais para a memória do navegador' : (e && e.message) || 'erro'; }

  function guarda(X, n) { var s = st[n]; if (!s) return; X.guarda('prontos|' + n, { v: REGRAS_V, em: s.em, l: s.l, word: s.word, fora: s.fora, pasta: s.pasta, parcial: s.parcial }); }
  // o que este computador já leu: a medição da tela e as três anteriores e seguintes (para comparar fotos e páginas)
  function traz(X, n) {
    if (st[n]) return; st[n] = { l: [], word: [], fora: [], vindo: true }; var se = ses;
    X.traz('prontos|' + n).then(null, function () { return null; }).then(function (v) {
      if (se !== ses) return; var s = st[n]; if (!s.vindo) return;
      delete s.vindo; if (v && v.v === REGRAS_V && Array.isArray(v.l)) { s.l = v.l; s.word = v.word || []; s.fora = v.fora || []; s.em = v.em; s.pasta = v.pasta; s.parcial = v.parcial; } X.desenha();
    });
  }
  function ler(X, fl, pasta) {
    var rf = X.relRef(), se = sessao(X); if (!rf || lendo) return;
    var n = rf.n, L = [].slice.call(fl), cam = function (f) { return f.webkitRelativePath || f.name; }, bom = function (f) { return !/^(~\$|\.)/.test(f.name); };
    var pdfs = L.filter(function (f) { return bom(f) && /\.pdf$/i.test(f.name); }), words = L.filter(function (f) { return bom(f) && /\.docx?$/i.test(f.name); });
    if (!pdfs.length) { X.toast(L.length ? 'Não há PDF no que foi escolhido.' : 'Nada foi escolhido.', 5000); return; }
    traz(X, n); var s0 = st[n]; delete s0.vindo; ab = null; parar = false; amb = [];
    // a leitura vai para uma lista nova e só no fim troca a de antes: parar no meio não apaga o que já se tinha
    var s = pasta ? { l: [], word: [], fora: [], pasta: cam(L[0]).split('/')[0] } : { l: s0.l.slice(), word: s0.word.slice(), fora: s0.fora.slice(), pasta: s0.pasta, parcial: s0.parcial };
    words.forEach(function (f) { var d = E().deNome(cam(f)); if (d.prod && !s.word.some(function (w) { return w.nome === f.name; })) s.word.push({ nome: f.name, prod: d.prod, ct: d.ct }); });
    var ctx = { n: n, iso: rf.iso, cts: X.cts(null) }, i = 0, meu = lendo = { n: n, i: 0, t: pdfs.length, nome: '', pg: '' };
    var vivo = function () { return ses === se && lendo === meu; };
    X.desenha();
    lib().then(function (lb) {
      var vai = function () {
        if (!vivo() || parar || i >= pdfs.length) return;
        var f = pdfs[i++], c = cam(f), ig = pasta ? [] : s.l.filter(function (z) { return z.nome === f.name; }); meu.i = i;
        if (ig.length > 1) { amb.push(f.name); return vai(); }   // dois arquivos lidos com este nome: não dá para saber qual trocar
        if (ig.length) c = ig[0].cam;   // o mesmo arquivo, escolhido sem a pasta: herda o caminho (a ficha da ponte só se reconhece pela pasta)
        meu.nome = f.name; meu.pg = ''; X.prog(texto());
        var x = { nome: f.name, cam: c, tam: f.size, mod: f.lastModified, n: n };
        var p = f.size > MAX ? Promise.reject(new Error('tem mais de 600 MB: abra e confira à mão')) : lePdf(lb, f, c, function (a, b) { if (vivo()) { meu.pg = 'página ' + a + ' de ' + b; X.prog(texto()); } });
        return p.then(function (r) {
          if (!vivo() || !r) return;
          s.fora = s.fora.filter(function (z) { return z !== c; });
          if (r.fora) { s.fora.push(c); return; }
          var a = E().analisa({ nome: f.name, caminho: c, P: r.P, fotos: r.fotos, imp: r.imp }, ctx); Object.keys(a).forEach(function (k) { x[k] = a[k]; }); x.n = n; x.nC = a.n; X.cts(quais({ l: [x] })); poe();
        }, function (e) { if (!vivo()) return; var d = E().deNome(c); x.prod = d.prod; x.ct = d.ct; x.pags = 0; x.sig = 'erro|' + f.size + '|' + f.lastModified; x.err = errTxt(e); x.ach = [{ r: 'abre', nv: 'erro', t: 'Não deu para ler: ' + x.err + '.', pgs: [] }]; poe(); }).then(vai);
        function poe() { s.l = s.l.filter(function (z) { return z.cam !== c; }); s.l.push(x); arqs[n + '|' + c] = f; if (urls[n + '|' + c]) { URL.revokeObjectURL(urls[n + '|' + c]); delete urls[n + '|' + c]; } }
      };
      return vai();
    }).then(function () {   // a ficha do SIAC dos contratos citados: sem ela, prazo e PI ainda não viram aviso, e a conta sairia menor (até 20 s)
      var t0 = Date.now(); meu.nome = ''; return new Promise(function (ok) { (function ve() { if (!vivo() || parar || Date.now() - t0 > 20000 || !X.cts(quais(s)).some(function (c) { return c.lendo; })) { ok(); return; } X.prog('Lendo a ficha do SIAC dos contratos…'); setTimeout(ve, 300); })(); });
    }).then(function () {
      if (!vivo()) return; lendo = null; var par = parar; parar = false;
      if (par && pasta && s0.l.length) { X.toast('Leitura parada: ficou a leitura de antes.', 6000); X.desenha(); return; }
      if (par && pasta) s.parcial = true; else if (pasta) delete s.parcial;
      s.em = new Date().toISOString(); st[n] = s; guarda(X, n); X.cts(quais(s)); resumo(X, n, rf.iso);
      if (amb.length) { X.toast('Há mais de um arquivo lido com o nome ' + amb[0] + ': escolha a pasta inteira para trocar.', 9000); X.desenha(); return; }
      var u = unidades(X, n, rf.iso), k = u.filter(function (z) { return z.ach.length; }).length;
      X.toast(par ? 'Leitura parada: ' + s.l.length + ' lidos.' : s.l.length + (s.l.length === 1 ? ' relatório lido' : ' relatórios lidos') + ': ' + (k ? k + (k === 1 ? ' linha com aviso.' : ' linhas com aviso.') : 'nenhum aviso.'), 6000); X.desenha();
    }, function (e) { if (!vivo()) return; lendo = null; X.toast('Não deu para ler: ' + errTxt(e) + '.', 8000); X.desenha(); });
  }
  function texto() { return lendo ? 'Lendo ' + lendo.i + ' de ' + lendo.t + ': ' + lendo.nome + (lendo.pg ? ' · ' + lendo.pg : '') : ''; }

  function quais(s) { var o = {}; s.l.forEach(function (x) { (x.fatos || []).forEach(function (f) { if (f.k !== 'ano') o[f.c] = 1; }); }); return Object.keys(o); }   // os contratos cuja ficha do SIAC a comparação usa
  // a conta desta leitura vai para o mês, para quem fecha a medição em outro computador; sem permissão ou sem o mês lido, fica só aqui
  function resumo(X, n, iso) {
    var s = st[n]; if (!X.pode(n) || !X.lido() || !s || s.vindo || !s.pasta || s.parcial) return;   // só a pasta inteira: um arquivo avulso não vale como conta do mês
    var u = unidades(X, n, iso), v = { l: s.l.length, a: chaves(u), por: X.nome(), em: new Date().toISOString() }, a = X.dados(iso)._lido;
    if (Object.keys(u.lendo).length || (!a && !v.a.length)) return;
    X.grava(iso, function (P) { P._lido = v; }).then(null, function () { });
  }
  function chaves(U) { return U.filter(function (u) { return u.ach.length && !u.dec; }).map(function (u) { return u.k; }); }
  function abertos(U) { return chaves(U).length; }
  // uma linha da tabela por arquivo; as fichas das pontes (P09 e P14A) numa linha só; o que falta, numa linha sem arquivo
  function unidades(X, n, iso) {
    var s = st[n], H = E().hash, o = [], g = {}, outros = [], ja = {}, me = X.medidos(iso, n);
    Object.keys(st).forEach(function (k) { if (Math.abs(k - n) <= 3) outros = outros.concat(st[k].l); });
    if (!s) return o; var fx = { iso: iso, cts: X.cts(quais(s)) }; o.sem = {}; o.lendo = {};
    s.l.slice().sort(function (a, b) { var p = function (x) { var m = /^(\d+)(.*)$/.exec(x.prod || '99'); return ('0' + m[1]).slice(-2) + m[2] + '|' + (x.ct || '') + '|' + x.nome; }; return p(a) < p(b) ? -1 : 1; }).forEach(function (x) {
      var fi = E().ficha(x.fatos, fx); fi.sem.forEach(function (c) { o.sem[c] = 1; }); fi.lendo.forEach(function (c) { o.lendo[c] = 1; });
      var ach = fi.ach.concat(x.ach, x.err ? [] : E().cruza(x, outros)).sort(function (a, b) { return (a.nv === 'erro' ? 0 : 1) - (b.nv === 'erro' ? 0 : 1); }).map(function (a) { return { r: a.r, nv: a.nv, t: a.t, pgs: a.pgs, x: x }; });
      if (x.prod === '9' || x.prod === '14A') { var u = g[x.prod]; if (!u) { u = g[x.prod] = { k: 'g' + x.prod, prod: x.prod, ct: '', l: [], ach: [], grupo: true }; o.push(u); } u.l.push(x); u.ach = u.ach.concat(ach); return; }
      var k = 'a' + H(x.prod + '|' + (x.ct || '') + '|' + x.nome.toLowerCase()); if (ja[k]) k += '-' + (++ja[k]); else ja[k] = 1;
      o.push({ k: k, prod: x.prod, ct: x.ct, l: [x], ach: ach });
    });
    if (s.l.length && !s.parcial) E().partes(s.l, s.pasta ? me : [], s.word).forEach(function (p) {
      var a = { r: 'parte', nv: 'parte', t: X.zero && X.zero(p.prod, n) ? p.t.replace(/^O Boletim mede o (\S+), e/, 'O $1 tem demanda no mês, sem medir, e') : p.t, pgs: [] }, d = o.filter(function (u) { return u.prod === p.prod && u.l.length; })[0];
      if (d) d.ach.push(a); else o.push({ k: 'f' + p.prod + (p.ct ? '-' + p.ct.replace(/\D/g, '') : ''), prod: p.prod, ct: p.ct, l: [], ach: [a] });
    });
    var B = X.dados(iso);
    o.forEach(function (u) {
      u.fp = H(u.l.map(function (x) { return x.sig; }).sort().join('|')); u.vis = u.ach.map(function (a) { return H((u.grupo && a.x ? a.x.nome : '') + a.t); }); var b = B[u.k];
      // aviso a menos não derruba a resposta: outro computador pode não ter lido a medição de onde a foto veio
      if (b && b.r) { if (b.fp === u.fp && Array.isArray(b.vis) && u.vis.every(function (h) { return b.vis.indexOf(h) >= 0; })) u.dec = b; else u.antes = b; }
    });
    return o;
  }
  var ROT = { corrigir: 'corrigir', ajustar: 'ajustar a quantidade', manter: 'manter', ok: 'resolvido' };
  function quem(X, d) { return (d.por ? 'por ' + X.esc(d.por) : '') + (d.em ? ' em ' + X.esc(X.hora(d.em)) : ''); }
  function chip(u) {
    if (u.dec && u.dec.r !== 'ok') return u.dec.r === 'manter' ? ['mantido', 'az'] : u.dec.r === 'ajustar' ? ['ajustar', 'lar'] : ['a corrigir', 'ver'];
    if (!u.ach.length) return ['sem aviso', 'ok'];
    if (u.antes) return ['novo', 'az'];
    if (u.ach.some(function (a) { return a.r === 'vazio' && a.nv === 'erro'; })) return ['sem conteúdo', 'ver'];
    return u.ach.some(function (a) { return a.nv === 'erro'; }) ? ['corrigir', 'ver'] : u.ach.some(function (a) { return a.nv === 'parte'; }) ? [u.l.length ? 'falta parte' : 'falta o PDF', 'lar'] : ['ver', 'lar'];
  }
  function rotU(u) { return (E().rot(u.prod) || 'arquivo') + (u.ct ? ' do CT ' + Number(u.ct.slice(0, 5)) : '') + (u.l.length && !u.grupo ? ', ' + u.l[0].nome : ''); }
  function nomeU(X, u, n) {
    var R = E().rot(u.prod) || 'Sem produto', c = u.ct ? ', CT ' + Number(u.ct.slice(0, 5)) : '';
    return '<b>' + X.esc(R + ' da ' + n + 'ª' + c) + '</b><small>' + (u.grupo ? u.l.length + (u.l.length === 1 ? ' PDF' : ' PDFs') : u.l.length ? '<span class="arq">' + X.esc(u.l[0].nome) + '</span>' : 'sem PDF') + '</small>';
  }
  function achou(X, u) {
    var pg = u.l.reduce(function (a, x) { return a + (x.pags || 0); }, 0), h = [], v = {};
    if (u.grupo) { u.ach.forEach(function (a) { var k = a.r === 'nota' ? 'nota' : a.t; (v[k] = v[k] || { a: a, q: 0 }).q++; }); Object.keys(v).forEach(function (k) { h.push(k === 'nota' ? v[k].q + (v[k].q === 1 ? ' ficha' : ' fichas') + ' sem a nota (1 a 5).' : (v[k].a.x ? v[k].a.x.nome + ': ' : '') + k); }); }
    else h = u.ach.map(function (a) { return a.t; });
    return (h.length ? '<ul>' + h.slice(0, 6).map(function (t) { return '<li>' + X.esc(t) + '</li>'; }).join('') + (h.length > 6 ? '<li>e mais ' + (h.length - 6) + '</li>' : '') + '</ul>' : 'Nada fora do lugar no que o site sabe conferir.') + (pg ? '<small>' + pg + ' páginas' + '</small>' : '') +
      (u.dec && u.dec.r !== 'ok' ? '<small><b>' + ROT[u.dec.r] + '</b> ' + quem(X, u.dec) + (u.dec.mot ? ': ' + X.esc(u.dec.mot) : '') + '</small>' : u.antes && u.antes.r !== 'ok' ? '<small>Antes: <b>' + ROT[u.antes.r] + '</b> ' + quem(X, u.antes) + '. O arquivo ou o aviso mudou depois.</small>' : '');
  }
  function paginas(X, u, n) {
    var h = u.ach.map(function (a, i) {
      if (!a.x) return '<li>' + X.esc(a.t) + '</li>'; var tem = !!arqs[n + '|' + a.x.cam], ps = a.pgs.slice(0, todos ? 400 : MAX_R);
      return '<li>' + (u.grupo ? '<b>' + X.esc(a.x.nome) + '</b> · ' : '') + X.esc(a.t) + (ps.length ? '<span class="pgs">' + ps.map(function (p) { return tem ? '<button type="button" class="sup-lnk" data-s="pr-pg" data-k="' + X.esc(u.k) + '" data-i="' + i + '" data-p="' + p + '" aria-label="Abrir a página ' + p + '">' + p + '</button>' : '<span>' + p + '</span>'; }).join(' ') + (a.pgs.length > ps.length ? ' <button type="button" class="sup-lnk" data-s="pr-todas">mais ' + (a.pgs.length - ps.length) + '</button>' : '') + '</span>' : '') + '</li>';
    }).join(''), abre = u.l.some(function (x) { return arqs[n + '|' + x.cam]; });
    return '<ul class="pr-av">' + h + '</ul>' + (u.l.length ? '<p class="sup-nota">' + (abre ? 'Toque no número para abrir o PDF naquela página, noutra aba.' : 'Para abrir as páginas, escolha a pasta ou o arquivo de novo: o site não guarda os PDFs.') + '</p>' : '') +
      (abre && !u.grupo ? '<p><button type="button" class="btn small" data-s="pr-pg" data-k="' + X.esc(u.k) + '" data-i="-1" data-p="1">Abrir o PDF</button></p>' : '');
  }
  function decide(X, u) {
    var off = grav ? ' disabled' : '', m = mot[X.relRef().n + '|' + u.k], de = X.esc(rotU(u));
    return '<div class="pr-op" role="group" aria-label="O que fazer com este aviso">' +
      '<div><b>Corrigir</b><small>Trocar o arquivo; depois escolha-o aqui e o site lê de novo.</small><button type="button" class="btn small" data-s="pr-dec" data-v="corrigir" data-k="' + X.esc(u.k) + '"' + off + ' aria-label="Marcar para corrigir: ' + de + '">Marcar para corrigir</button></div>' +
      '<div><b>Ajustar a quantidade</b><small>Medir só o que está provado, em Nossa medição.</small><button type="button" class="btn small" data-s="pr-dec" data-v="ajustar" data-k="' + X.esc(u.k) + '"' + off + ' aria-label="Vou ajustar: ' + de + '">Vou ajustar</button></div>' +
      '<div><b>Manter e dizer por quê</b><textarea data-pr-mot="' + X.relRef().n + '|' + X.esc(u.k) + '" rows="2" maxlength="400" placeholder="Por que o arquivo pode ir assim" aria-label="Motivo de manter: ' + de + '">' + X.esc(m == null ? (u.antes && u.antes.r === 'manter' && u.antes.mot) || '' : m) + '</textarea><button type="button" class="btn small" data-s="pr-dec" data-v="manter" data-k="' + X.esc(u.k) + '"' + off + '>' + (grav ? 'Gravando…' : 'Manter') + '</button></div></div>';
  }
  function css() {
    if (document.getElementById('sup-pr-css')) return; var s = document.createElement('style'); s.id = 'sup-pr-css';
    s.textContent = '.sup-pr td{vertical-align:middle}.sup-pr td small{display:block;font-size:12.5px;line-height:1.4;color:var(--ink-2);font-weight:400}.sup-pr td .arq{overflow-wrap:anywhere}.sup-pr td:first-child{width:23%;min-width:170px}.sup-pr td ul{margin:0;padding:0 0 0 16px}.sup-pr td li{margin:2px 0}.sup-pr td.c{width:1%;white-space:nowrap}.sup-pr td.b{width:1%;white-space:nowrap;text-align:right}.sup-pr td.b .btn+.btn{margin-left:6px}.sup-pr tr.ab td{background:#F6F8FC;border-top:0}.sup-pr tr.ab:hover td{background:#F6F8FC}' +
      '.pr-av{display:flex;flex-direction:column;gap:6px}.pr-av .pgs{display:flex;flex-wrap:wrap;gap:4px 10px;margin-top:2px;font-variant-numeric:tabular-nums}.pr-av .pgs .sup-lnk{min-width:24px;min-height:24px}' +
      '.pr-op{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px}.pr-op>div{display:flex;flex-direction:column;align-items:flex-start;gap:6px;padding:11px 14px;border:1px solid var(--line);border-radius:10px;background:var(--panel);font-size:14px}.pr-op small{font-size:13px;line-height:1.4;color:var(--ink-2);flex:1}.pr-op textarea{width:100%;box-sizing:border-box;padding:6px 8px;border:1px solid var(--line);border-radius:7px;font:inherit;font-size:13.5px;resize:vertical;flex:1}' +
      '.pr-esc{position:relative}.pr-esc summary{list-style:none}.pr-esc summary::-webkit-details-marker{display:none}.pr-esc>div{position:absolute;right:0;top:calc(100% + 4px);z-index:5;display:flex;flex-direction:column;gap:6px;width:270px;padding:10px;border:1px solid var(--line);border-radius:10px;background:var(--panel);box-shadow:0 8px 24px rgba(20,30,60,.16)}.pr-esc>div .btn{width:100%}.pr-esc small{font-size:12.5px;line-height:1.4;color:var(--ink-2)}@media (max-width:1100px){.pr-op{grid-template-columns:1fr}}';
    document.head.appendChild(s);
  }
  function pagina(X, abas) {
    sessao(X); css(); var rf = X.relRef(), n = rf.n, iso = rf.iso, pode = X.pode(n), cel = X.cel(), i;
    for (i = -3; i <= 3; i++) if (n + i > 0) traz(X, n + i);
    var s = st[n], esc = X.esc, off = lendo ? ' disabled' : '';
    var h = X.tit('PDFs prontos da ' + n + 'ª · ' + X.mesNome(iso), 'Os arquivos são lidos neste computador. A pasta da equipe não muda.', cel ? '' : lendo ? '<button type="button" class="btn" data-s="pr-para">Parar a leitura</button>' :
      '<details class="pr-esc"><summary class="btn primary">Escolher pasta ou arquivos</summary><div><label class="btn sup-up">A pasta da ' + n + 'ª<input type="file" webkitdirectory multiple data-pr-arq="pasta"' + off + '></label><small>O site lê todos os relatórios de produto da pasta e das que estão dentro dela.</small><label class="btn sup-up">Só alguns arquivos<input type="file" multiple accept=".pdf,application/pdf,.doc,.docx" data-pr-arq="arqs"' + off + '></label><small>Entra na lista, ou troca o de mesmo nome.</small></div></details>') + abas;
    if (cel) h += '<p class="sup-nota">A leitura é feita no computador. Aqui aparece o que já foi respondido.</p>';
    if (lendo) h += '<p class="sup-nota" id="supPrProg" role="status">' + esc(texto()) + '</p>';
    if (X.mesErro()) h += '<p class="sup-nota sup-falta sup-imp">Não deu para ler do banco as respostas já dadas (' + esc(X.mesErro()) + ').</p>';
    var U = lendo && lendo.n === n ? [] : unidades(X, n, iso), B = X.dados(iso), us = {};
    if (U.length) {
      var falta = X.entregue(n) ? 0 : abertos(U), sm = Object.keys(U.sem || {}), ld = Object.keys(U.lendo || {});
      h += '<section class="sup-mes-sec"><div class="sup-mes-sh"><h4>' + (s.pasta ? esc(s.pasta) : 'Arquivos lidos') + '</h4><span class="sup-sel ' + (X.entregue(n) ? 'cz">medição entregue' : falta ? 'lar">' + falta + ' para responder' : 'ok">tudo respondido') + '</span></div>' +
        (s.parcial ? '<p class="sup-nota sup-falta">A leitura foi parada no meio: escolha a pasta de novo para conferir o que falta.</p>' : '') + (ld.length ? '<p class="sup-nota">Lendo a ficha do SIAC do CT ' + esc(ld.join(', ')) + '…</p>' : '') + (sm.length ? '<p class="sup-nota sup-falta">Não deu para conferir prazo e PI do CT ' + esc(sm.join(', ')) + ': o cadastro e a ficha do SIAC não responderam ou não têm esses dados. <button type="button" class="btn small" data-s="pr-siac">Tentar de novo</button></p>' : '') +
        '<div class="sup-tab sup-fix1"><table class="sup-pr"><thead><tr><th>Arquivo lido</th><th>O que o site achou</th><th></th><th></th></tr></thead><tbody>' + U.map(function (u) {
          us[u.k] = 1; var c = chip(u), o = ab && ab.n === n && ab.k === u.k ? ab.m : '', d = u.dec && u.dec.r !== 'ok' ? u.dec : null, bt = '', de = esc(rotU(u));
          if (u.l.length && (u.ach.length || !u.grupo)) bt += '<button type="button" class="btn small" data-s="pr-ab" data-v="pg" data-k="' + esc(u.k) + '" aria-expanded="' + (o === 'pg') + '" aria-label="Ver páginas: ' + de + '">Ver páginas</button>';
          if (d && d.r === 'ajustar') bt += '<button type="button" class="btn small" data-s="pg" data-v="medsup">Nossa medição ›</button>';
          if (pode && d) bt += '<button type="button" class="btn small" data-s="pr-dec" data-v="" data-k="' + esc(u.k) + '"' + (grav ? ' disabled' : '') + ' aria-label="Desfazer: ' + de + '">Desfazer</button>';
          else if (pode && u.ach.length) bt += '<button type="button" class="btn small" data-s="pr-ab" data-v="dec" data-k="' + esc(u.k) + '" aria-expanded="' + (o === 'dec') + '" aria-label="Decidir: ' + de + '">Decidir</button>';
          else if (pode && u.antes && u.antes.r !== 'ok') bt += '<button type="button" class="btn small" data-s="pr-dec" data-v="ok" data-k="' + esc(u.k) + '"' + (grav ? ' disabled' : '') + ' aria-label="Resolvido: ' + de + '">Resolvido</button>';
          return '<tr><td>' + nomeU(X, u, n) + '</td><td>' + achou(X, u) + '</td><td class="c"><span class="sup-sel ' + c[1] + '">' + c[0] + '</span></td><td class="b">' + bt + '</td></tr>' + (o ? '<tr class="ab"><td colspan="4">' + (o === 'dec' && pode ? decide(X, u) : paginas(X, u, n)) + '</td></tr>' : '');
        }).join('') + '</tbody></table></div><p class="sup-nota">' + (s.em ? 'Lido em ' + esc(X.hora(s.em)) + ', neste computador. ' : '') + (s.fora.length ? s.fora.length + (s.fora.length === 1 ? ' PDF ficou de fora: não parece' : ' PDFs ficaram de fora: não parecem') + ' relatório de produto (' + esc(s.fora.slice(0, 3).map(function (x) { return x.split('/').pop(); }).join(', ')) + (s.fora.length > 3 ? '…' : '') + '). ' : '') + 'Os dados dos contratos são comparados com o cadastro de hoje.</p></section>';
    } else if (!lendo && !cel) h += '<section class="sup-mes-sec"><p class="sup-nota">' + (s.vindo ? 'Procurando o que este computador já leu…' : s.fora.length ? 'Nenhum dos ' + s.fora.length + ' PDFs escolhidos parece relatório de produto: a capa e o nome não dizem o produto.' : 'Escolha a pasta da ' + n + 'ª. O site lê cada PDF e diz produto, contrato e o que está errado. Ele não enxerga o OneDrive sozinho: alguém escolhe a pasta.') + '</p></section>';
    // respostas gravadas que não estão entre os arquivos lidos aqui
    var ou = Object.keys(B).filter(function (k) { return k.charAt(0) !== '_' && !us[k] && B[k] && B[k].r && B[k].r !== 'ok'; });
    if (ou.length && !lendo) h += '<section class="sup-mes-sec"><div class="sup-mes-sh"><h4>' + (U.length ? 'Respondidos, fora desta leitura' : 'Já respondidos') + '</h4></div><ul class="sup-plist">' + ou.map(function (k) { var d = B[k]; return '<li><b>' + esc((E().rot(d.prod) || '') + (d.ct ? ', CT ' + Number(String(d.ct).slice(0, 5)) : '')) + '</b> ' + esc(d.nome || '') + ' · <b>' + esc(ROT[d.r] || d.r) + '</b> ' + quem(X, d) + (d.mot ? ': ' + esc(d.mot) : '') + (d.av && d.av.length ? '<br><small class="sup-cinza">' + esc(d.av.join(' ')) + '</small>' : '') + (pode ? ' <button type="button" class="sup-lnk" data-s="pr-dec" data-v="" data-k="' + esc(k) + '"' + (grav ? ' disabled' : '') + '>desfazer</button>' : '') + '</li>'; }).join('') + '</ul></section>';
    h += '<section class="sup-mes-sec"><div class="sup-mes-sh"><h4>Para cada aviso, três respostas</h4><small class="sup-cinza">com nome e data</small></div><div class="pr-op"><div><b>Corrigir</b><small>trocar o arquivo; o site lê de novo</small></div><div><b>Ajustar a quantidade</b><small>medir só o que está provado</small></div><div><b>Manter e dizer por quê</b><small>o motivo fica guardado e aparece no fechamento e no Pacote</small></div></div>' +
      '<details class="sup-det"><summary>O que o site confere, e o que não</summary><p class="sup-nota"><b>Confere:</b> produto, mês e nº da capa; #VALOR!, ####, "nan", 01/01/1900 e "Erro! Indicador"; páginas do termo de encerramento; avisos de "não disponível"; ano do contrato, término e PI contra o cadastro; folhas de ensaio com os mesmos números; data dos ensaios; nota nas fichas das pontes; fotos e páginas iguais às de outra medição lida neste computador; parte que só está em Word.</p><p class="sup-nota"><b>Não confere:</b> data no carimbo das fotos, pranchas e folhas digitalizadas, que são imagem; e se a foto mostra o serviço. A quantidade é conferida em Nossa medição.</p></details></section>';
    return h;
  }
  function acao(X, a, b) {
    sessao(X); var rf = X.relRef(); if (!rf) return; var n = rf.n, k = b.dataset.k;
    if (a === 'pr-para') { parar = true; b.disabled = true; return; }
    // cada toque refaz a página: o foco volta ao botão tocado ou, se ele sumiu, ao primeiro da mesma linha
    var foca = function () { var ae = document.activeElement; if (ae && /^(INPUT|TEXTAREA|SELECT)$/.test(ae.tagName)) return; var q = function (s) { return document.querySelector('.sup-pg ' + s); }, x = q('[data-s="' + a + '"][data-k="' + k + '"]' + (b.dataset.v ? '[data-v="' + b.dataset.v + '"]' : '')) || q('[data-s^="pr-"][data-k="' + k + '"]') || q('[data-s="pr-aba"][aria-pressed="true"]'); if (x && !x.disabled) x.focus({ preventScroll: true }); };
    if (a === 'pr-todas') { todos = true; X.desenha(); foca(); return; }
    if (a === 'pr-siac') { X.siacDeNovo(); X.desenha(); return; }
    if (a === 'pr-ab') { ab = ab && ab.n === n && ab.k === k && ab.m === b.dataset.v ? null : { n: n, k: k, m: b.dataset.v }; X.desenha(); foca(); return; }
    if (a !== 'pr-pg' && a !== 'pr-dec') return;
    var u = unidades(X, n, rf.iso).filter(function (z) { return z.k === k; })[0];
    if (a === 'pr-pg') {
      if (!u) return; var i = Number(b.dataset.i), x = i < 0 ? u.l[0] : (u.ach[i] || {}).x, c = x && n + '|' + x.cam; if (!c || !arqs[c]) return;
      if (!urls[c]) urls[c] = URL.createObjectURL(arqs[c].type === 'application/pdf' ? arqs[c] : arqs[c].slice(0, arqs[c].size, 'application/pdf'));
      window.open(urls[c] + '#page=' + b.dataset.p, '_blank'); return;
    }
    if (grav || !X.pode(n)) return;
    var v = b.dataset.v, d0 = X.dados(rf.iso)[k]; if (!v && !d0) return; if (v && !u) return;
    var tx = document.querySelector('[data-pr-mot="' + n + '|' + k + '"]'), m = v === 'manter' ? String(tx ? tx.value : mot[n + '|' + k] || '').replace(/\s+/g, ' ').trim() : '';
    if (v === 'manter' && m.length < 5) { X.toast('Escreva por que o arquivo pode ir assim.', 4000); if (tx) tx.focus(); return; }
    if (tx) { mot[n + '|' + k] = tx.value; motGuarda(); } grav = true; X.desenha(); var se = ses;
    X.grava(rf.iso, function (P) {
      if (!v) { delete P[k]; return; }
      P[k] = { nome: u.grupo ? u.l.length + ' PDFs' : u.l.length ? u.l[0].nome.slice(0, 160) : '', prod: u.prod || '', ct: u.ct || '', fp: u.fp, vis: u.vis, r: v, mot: m.slice(0, 400), av: u.ach.slice(0, 5).map(function (z) { return z.t.slice(0, 180); }), por: X.nome(), em: new Date().toISOString() };
    }).then(function () { if (se !== ses) return; grav = false; delete mot[n + '|' + k]; motGuarda(); if (ab && ab.k === k) ab = null; X.toast(!v ? 'Resposta desfeita.' : v === 'ajustar' ? 'Guardado. Mude a quantidade em Nossa medição.' : 'Guardado.', 4000); X.desenha(); foca(); if (!v) resumo(X, n, rf.iso); },
      function (e) { if (se !== ses) return; grav = false; X.toast('Não deu para guardar: ' + ((e && e.message) || 'erro') + '. Tente de novo.', 8000); X.desenha(); foca(); });
  }
  window.SupProntosTela = {
    pagina: pagina, acao: acao, zera: zera,
    arquivos: function (X, t) { var fl = [].slice.call(t.files || []), p = t.getAttribute('data-pr-arq') === 'pasta'; t.value = ''; ler(X, fl, p); },
    campo: function (X, t) { mot[t.getAttribute('data-pr-mot')] = t.value; motGuarda(); },
    ocupado: function (s) { return !!(lendo || grav) && s === ses; },
    // a conta para o fechamento e o Pacote: null enquanto o que este computador leu não chegou; sem leitura aqui, lido = false (vale a conta guardada no mês)
    conta: function (X, n, iso) {
      sessao(X); for (var i = -3; i <= 3; i++) if (n + i > 0) traz(X, n + i);
      var s = st[n]; if (s.vindo || lendo) return null; if (!s.l.length) return { lido: false };
      var U = unidades(X, n, iso), r = { lido: true, a: chaves(U), dec: {}, us: {}, toda: !!s.pasta && !s.parcial }; U.forEach(function (u) { r.us[u.k] = 1; if (u.dec) r.dec[u.k] = 1; }); return r;
    }
  };
})();
