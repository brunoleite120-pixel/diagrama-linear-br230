/* v460 (24/12/2026, pranchas "P06 · Levantamento novo" 3): o levantamento da sinalização na pista, pelo botão Foto.
   A lista de 2023 (sup-p06-lev.js explica o arquivo) é o roteiro: a tela mostra a placa ainda não vista mais perto do GPS, com a foto de 2023.
   A pessoa fotografa, diz como está e segue. Tudo é guardado antes no aparelho (IndexedDB) e sobe quando há sinal: primeiro a foto para o Drive
   (ação lev_enviar do Apps Script), depois a vista para a tabela sup_lev (migração 47). Não passa pela Galeria e não gera aviso.
   km: o da lista é o do carimbo de 2023 (SNV do contrato); o do GPS vira ele pela régua 202304A (conferido em 11 placas: erro de 5 a 20 m, 70 m na pior).
   Uso: window.LevCampo(X), X = { pode(), abre(), sess(), uid(), online(), ler(lev, desde), gravar(lev, id, d), post(corpo, ms), pasta(), foto(uma),
   fotoFecha(), fotoVoltar(), ocupado(), loc(lat, lon) -> {km, dist, ramal}, paraContrato(km), paraSite(km), toast, muda(),
   ncOnde(t, km) -> null | { seg, ja }, nc(z) -> Promise<{ seg, ja, foto, volta }>, ncVolta(volta) -> 'ok' | 'mudou' } (v462: a não conformidade no 709, opcional em cada placa) */
window.LevCampo = function (X) {
  'use strict';
  var LISTA = '1KAtvUWaqOyjLq59tHLNjdKC2E_JDFdxC', LS = 'via230.lev' + (X.amb || '');
  var T = {
    pl: { um: 'placa', n: 'placas', nome: 'Placas', na: 'desta placa', nova: 'Placa que não está na lista', q: 'Como está a placa?', mot: ['Torta', 'Caída', 'Suja', 'Apagada', 'Mato na frente', 'Fora do lugar', 'Outro'], tp: ['Regulamentação', 'Advertência', 'Indicação', 'Marco de km'], tpq: 'Que placa é?' },
    de: { um: 'defensa', n: 'defensas', nome: 'Defensas', na: 'desta defensa', nova: 'Defensa que não está na lista', q: 'Como está a defensa?', mot: ['Amassada', 'Solta', 'Falta lâmina', 'Sem refletivo', 'Mato na frente', 'Outro'] },
    pi: { um: 'pintura', n: 'fotos da pintura', nome: 'Pintura', na: 'da pintura', nova: 'Trecho que não está na lista', q: 'Como está a pintura?', mot: ['Apagada', 'Falhada', 'Suja', 'Falta pintura', 'Outro'] }
  };
  var cab = null, L = null, M = {}, F = {}, agora = null, ses = '', tp = 'pl', el = null, tela = 'lista', alvo = '', fixo = false, V = null, fix = null, erroG = '', gps = null, toque = 0;
  var db = null, IM = {}, ordI = [], bx = {}, bombando = false, tb = 0, hist = false, pula = null, erroL = '', lendo = false, guardando = false, falhaDb = false, rascP = null, kmMao = null, volta = null, ger = 0, gp = 0, trazN = 0, pronta = false, confD = false;   // ger: a tela aberta; gp: a pessoa entrando
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function mil(v) { return Number(v).toLocaleString('pt-BR'); }
  function km2(v) { return Number(v).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 }); }
  function num(n) { return ('000' + n).slice(-4); }
  function kmN(t) { t = String(t || '').trim().replace(/\s/g, ''); if (!/^\d{1,4}([.,]\d{1,3})?$/.test(t)) return null; var v = Number(t.replace(',', '.')); return v >= 1 ? v : null; }

  // ---------------------------------------------------------------- guardado no aparelho
  function abreDb() {
    if (db) return db;
    db = new Promise(function (ok, no) {
      if (!window.indexedDB) { no(new Error('sem_indexeddb')); return; }
      var r = indexedDB.open('via230-levantamento' + (X.amb || ''), 1);
      r.onupgradeneeded = function () { ['kv', 'img', 'fila'].forEach(function (n) { if (!r.result.objectStoreNames.contains(n)) r.result.createObjectStore(n); }); };
      r.onsuccess = function () { r.result.onversionchange = function () { r.result.close(); db = null; }; ok(r.result); }; r.onerror = function () { no(r.error); };
    }).catch(function (e) { db = null; throw e; });
    return db;
  }
  function tx(n, modo, fn) {
    return abreDb().then(function (d) { return new Promise(function (ok, no) { var t = d.transaction(n, modo), q = fn(t.objectStore(n)); t.oncomplete = function () { ok(q && 'result' in q ? q.result : undefined); }; t.onerror = t.onabort = function () { no(t.error || new Error('aparelho')); }; }); });
  }
  function poe(n, k, v) { return tx(n, 'readwrite', function (s) { s.put(v, k); }); }
  function tira(n, k) { return tx(n, 'readwrite', function (s) { s.delete(k); }); }
  function pega(n, k) { return tx(n, 'readonly', function (s) { return s.get(k); }); }
  function kf(z) { return z.lev + '|' + z.id + '|' + z.uid; }
  function leve(z) { return { uid: z.uid, lev: z.lev, id: z.id, d: z.d, desc: z.desc, tent: z.tent || 0, prox: z.prox || 0, erro: z.erro || '', temBuf: !!(z.buf || z.temBuf), nome: z.nome || '' }; }
  // a fila, uma por vez e sem as fotos: num dia inteiro sem sinal elas não cabem na memória de um celular simples
  function filaLe() {
    return abreDb().then(function (d) { return new Promise(function (ok, no) { var t = d.transaction('fila', 'readonly'), l = [], c = t.objectStore('fila').openCursor(); c.onsuccess = function () { var k = c.result; if (!k) return; l.push(leve(k.value)); k.continue(); }; t.oncomplete = function () { ok(l); }; t.onerror = t.onabort = function () { no(t.error || new Error('aparelho')); }; }); });
  }
  // muda o que está na fila só se ainda for a mesma vista (a pessoa pode ter visto a placa de novo enquanto a anterior subia)
  function filaMuda(z, fn) { return tx('fila', 'readwrite', function (s) { var q = s.get(kf(z)); q.onsuccess = function () { var r = q.result; if (!r || r.d.em !== z.d.em) return; if (fn(r) === false) s.delete(kf(z)); else s.put(r, kf(z)); }; }); }
  function lsPoe() { try { if (cab) localStorage.setItem(LS, JSON.stringify({ lev: cab.lev, cab: cab.cab, tot: total(), n: vistas(), uid: X.uid(), fila: Object.keys(F).length })); else localStorage.removeItem(LS); } catch (e) { /* sem armazenamento */ } }

  // ---------------------------------------------------------------- a conta
  function lista(t) { var x = L && L.t.filter(function (y) { return y.k === (t || tp); })[0]; return x ? x.l : []; }
  function idDe(t, x) { return t + '-' + num(x[0]); }
  function tipos() { return ['pl', 'de', 'pi'].filter(function (k) { return ((cab && cab.cab.tipos) || []).indexOf(k) >= 0; }); }
  function fk(id) { return cab.lev + '|' + id; }   // a fila guarda também o que ficou de um levantamento anterior
  function presas() { return Object.keys(F).length + (rascP ? 1 : 0); }
  function visto(id) { var z = F[fk(id)]; return z ? (z.d.tira ? null : z.d) : M[id] ? M[id].d : null; }
  function total(t) { return (t ? [t] : tipos()).reduce(function (a, k) { return a + lista(k).length; }, 0); }
  function vistas(t) { var n = 0; (t ? [t] : tipos()).forEach(function (k) { lista(k).forEach(function (x) { if (visto(idDe(k, x))) n++; }); }); return n; }
  function acha(id) { var t = id.slice(0, 2), n = Number(id.slice(3)); return lista(t).filter(function (x) { return x[0] === n; })[0] || null; }
  function aqui() { return fix && fix.km != null ? fix.km : kmMao; }
  // as que faltam, da mais perto para a mais longe; sem o km de quem está na pista, a partir da última vista
  function faltam() {
    var l = lista().filter(function (x) { return !visto(idDe(tp, x)); }), k = aqui(), i;
    if (k != null) return l.slice().sort(function (a, b) { return Math.abs(a[1] - k) - Math.abs(b[1] - k) || a[0] - b[0]; });
    if (ultima != null) { for (i = 0; i < l.length && l[i][1] < ultima - 1e-9; i++) { /* até a última */ } return l.slice(i).concat(l.slice(0, i)); }
    return l;
  }
  var ultima = null, ult = null;   // ult: a última guardada nesta tela, para o Desfazer
  function desfTx() { return ult && cab && ult.lev === cab.lev ? '<p class="lvc-ult">Última: ' + esc(ult.tx) + ' <button type="button" data-l="desf">Desfazer</button></p>' : ''; }
  function desfaz() {   // a placa volta à lista; o que já subiu é tirado do banco (fica no histórico; a foto continua no Drive)
    var u = ult, z = u && { uid: X.uid(), lev: u.lev, id: u.id, d: { tira: true, de: u.em, em: new Date().toISOString() }, tent: 0 }; if (!u || guardando) return; guardando = true; var g = ger;
    tx2(z).then(function () { guardando = false; F[u.lev + '|' + u.id] = leve(z); lsPoe(); if (g !== ger) return; ult = null; if (acha(u.id)) { alvo = u.id; fixo = true; } desenha(true); X.toast('Desfeito.', 2500); ncDesfaz(u); bomba(); }, function () { guardando = false; X.toast('O celular não deixou desfazer agora.', 5000); });
  }
  function dist(x) { var k = aqui(); if (k == null) return ''; var m = Math.abs(x[1] - k) * 1000; return m < 25 ? 'aqui' : m < 1000 ? 'a ' + Math.round(m / 10) * 10 + ' m' : 'a ' + (m / 1000).toLocaleString('pt-BR', { maximumFractionDigits: 1 }) + ' km'; }
  function rot(x) { return num(x[0]) + ' · km ' + km2(x[1]) + (x[2] ? ' ' + x[2] : ''); }

  // ---------------------------------------------------------------- do Drive e do banco para o aparelho
  function deB64(t) { var s = atob(t), u = new Uint8Array(s.length); for (var i = 0; i < s.length; i++) u[i] = s.charCodeAt(i); return u; }
  function paraB64(buf) { var u = new Uint8Array(buf), s = ''; for (var i = 0; i < u.length; i += 32768) s += String.fromCharCode.apply(null, u.subarray(i, i + 32768)); return btoa(s); }
  function baixa(id) {
    if (bx[id]) return bx[id];
    var ps = [], n = 0, mod = '';   // em pedaços, se o Drive não mandar tudo de uma vez
    function parte() {
      return X.post({ acao: 'docs_baixar', contrato: 'ct-393', pasta: X.pasta(), driveId: id, desde: n }, 120000).then(function (r) {
        if (!r || !r.ok) throw new Error((r && r.erro) || 'drive');
        var u = deB64(r.dados || ''), o, i; if (!u.length || (mod && r.modificado !== mod)) throw new Error('veio pela metade');
        mod = r.modificado || ''; ps.push(u); n += u.length; if (n < Number(r.total)) return parte(); if (n !== Number(r.total)) throw new Error('veio pela metade');
        if (ps.length === 1) return u; o = new Uint8Array(n); i = 0; ps.forEach(function (p) { o.set(p, i); i += p.length; }); return o;
      });
    }
    return bx[id] = parte().then(function (u) { delete bx[id]; return u; }, function (e) { delete bx[id]; throw e; });
  }
  function lerLista() {
    if (L) return Promise.resolve(L);
    return pega('kv', 'lista').catch(function () { return null; }).then(function (o) {
      if (o && o.t) { L = o; return L; }
      return baixa(LISTA).then(function (b) { var j = JSON.parse(new TextDecoder('utf-8').decode(b)); if (!j || !j.t || !j.t.length) throw new Error('lista vazia'); L = j; poe('kv', 'lista', j).catch(function () { /* fica na memória */ }); return L; });
    });
  }
  function doAparelho() {   // o que este aparelho já sabe, para abrir sem sinal
    var g = gp;
    return Promise.all([pega('kv', 'cab'), filaLe()]).then(function (r) {
      if (g !== gp) return; if (r[0] && !cab) cab = r[0]; F = {}; (r[1] || []).forEach(function (z) { if (z.uid === X.uid()) F[z.lev + '|' + z.id] = z; });
      return cab ? pega('kv', 'itens|' + cab.lev) : null;
    }).then(function (m) { if (g === gp && m && !agora) { M = m.m || {}; agora = m.agora || null; } }, function () { falhaDb = true; });
  }
  // o levantamento aberto e o que os outros já viram. A lista de códigos ("ids") tira daqui o que foi desfeito lá
  function atualiza() {
    if (!X.pode() || !X.online() || lendo) return Promise.resolve(false); lendo = true; var g = gp;
    return X.ler(null, null).then(function (l) {
      if (g !== gp) return false;
      var a = (l || []).filter(function (z) { return z.cab && !z.cab.fim; })[0] || null;
      // encerrado com vista ainda neste celular: o cartão continua, para ela não ficar presa sem ninguém ver
      if (!a && cab && (el || presas())) { cab.cab.fim = cab.cab.fim || 1; poe('kv', 'cab', cab).catch(function () { }); return true; }
      if (!a) { cab = null; M = {}; agora = null; lsPoe(); tira('kv', 'cab').catch(function () { }); return false; }
      if (!cab || cab.lev !== a.lev) { M = {}; agora = null; }
      cab = { lev: a.lev, cab: a.cab }; if (tipos().indexOf(tp) < 0) tp = tipos()[0]; poe('kv', 'cab', cab).catch(function () { });
      return X.ler(cab.lev, agora).then(function (r) {
        if (g !== gp || !cab || !r) return false;
        (r.itens || []).forEach(function (z) { M[z.id] = { d: z.d, por: z.por }; });
        if (Array.isArray(r.ids)) { var tem = {}; r.ids.forEach(function (i) { tem[i] = 1; }); Object.keys(M).forEach(function (i) { if (!tem[i]) delete M[i]; }); }
        agora = r.agora || agora; return poe('kv', 'itens|' + cab.lev, { m: M, agora: agora }).catch(function () { }).then(function () { return true; });
      });
    }).then(function (v) { lendo = false; if (g === gp) { erroL = ''; lsPoe(); X.muda(); } return v; }, function (e) { lendo = false; if (g === gp) erroL = String((e && (e.code || e.message)) || e); return false; });
  }

  // ---------------------------------------------------------------- as fotos de 2023
  function folhaDe(t, x) { var l = lista(t), i = l.indexOf(x), o = L.t.filter(function (y) { return y.k === t; })[0]; return i < 0 ? null : { id: o.s[Math.floor(i / L.n)], k: i % L.n, ln: Math.ceil(Math.min(L.n, l.length - Math.floor(i / L.n) * L.n) / L.c) }; }
  function img(id, guarda) {   // guarda: a folha de miniaturas fica no aparelho; a foto inteira, só na memória
    var z = IM[id]; if (z) return z; z = IM[id] = {}; ordI.push(id); var g = ger;
    while (ordI.length > 24) { var v = ordI.shift(); if (IM[v] && IM[v].url) URL.revokeObjectURL(IM[v].url); delete IM[v]; }
    (guarda ? pega('img', id).catch(function () { return null; }) : Promise.resolve(null)).then(function (b) {
      if (b) return b; if (!X.online()) throw new Error('sem sinal');
      return baixa(id).then(function (u) { if (guarda) poe('img', id, u.buffer).catch(function () { }); return u; });
    }).then(function (b) { if (g === ger && IM[id] === z) { z.url = URL.createObjectURL(new Blob([b], { type: 'image/jpeg' })); trocaImg(id, z); } }).catch(function () { if (g === ger && IM[id] === z) { z.erro = Date.now(); trocaImg(id, z); } });
    return z;
  }
  function estilo(f, z) { var c = f.k % L.c, r = Math.floor(f.k / L.c); return 'background-image:url(' + z.url + ');background-size:' + L.c * 100 + '% ' + f.ln * 100 + '%;background-position:' + (c * 100 / (L.c - 1)) + '% ' + (f.ln > 1 ? r * 100 / (f.ln - 1) : 0) + '%'; }
  function ft23(t, x, grande) {   // a miniatura aparece já; a foto inteira entra por cima quando chega
    var f = folhaDe(t, x), z = f && img(f.id, true), g = grande && X.online() ? img(x[4], false) : null;
    return '<div class="lvc-ft" role="img" aria-label="Foto de ' + L.ano + ': ' + esc(rot(x)) + '"><i data-fl="' + (f ? f.id + '|' + f.k + '|' + f.ln : '') + '"' + (z && z.url ? ' style="' + estilo(f, z) + '"' : '') + '></i>' +
      (z && z.url ? '' : '<span>' + (z && z.erro ? 'A foto de ' + L.ano + ' não está no celular' : 'Trazendo a foto…') + '</span>') + (g ? '<img alt="" data-gr="' + x[4] + '"' + (g.url ? ' src="' + g.url + '"' : ' hidden') + '>' : '') + '</div>';
  }
  function trocaImg(id, z) {   // só a imagem que chegou muda: a tela não é refeita embaixo do dedo
    if (!el) return;
    [].forEach.call(el.querySelectorAll('i[data-fl^="' + id + '|"]'), function (i) { var p = i.getAttribute('data-fl').split('|'), s = i.parentNode.querySelector('span'); if (z.url) { i.style.cssText = estilo({ k: Number(p[1]), ln: Number(p[2]) }, z); if (s) s.remove(); } else if (s) s.textContent = 'A foto de ' + L.ano + ' não está no celular'; });
    if (z.url) [].forEach.call(el.querySelectorAll('img[data-gr="' + id + '"]'), function (i) { i.src = z.url; i.hidden = false; });
  }
  function folhasPerto(raio) { var k = aqui(), o = {}; if (k == null) k = ultima != null ? ultima : (faltam()[0] || [])[1]; if (k == null) return []; tipos().forEach(function (t) { lista(t).forEach(function (x) { if (Math.abs(x[1] - k) <= raio && !visto(idDe(t, x))) { var f = folhaDe(t, x); if (f) o[f.id] = 1; } }); }); return Object.keys(o); }
  // guarda no aparelho as miniaturas dos próximos km, uma por vez
  function traz(raio, diz) {
    if (trazN || !X.online() || !L) { if (diz && !X.online()) X.toast('Sem sinal agora. Guarde as fotos antes de sair para a pista.', 5000); return; }
    var l = folhasPerto(raio), g = ger, ok = 0, tot; trazN = -1;
    Promise.all(l.map(function (i) { return tx('img', 'readonly', function (s) { return s.count(i); }).then(function (n) { return n ? null : i; }); })).then(function (r) {
      l = r.filter(Boolean); tot = l.length; if (!tot) { if (diz) X.toast('As fotos de ' + L.ano + ' deste trecho já estão no celular.', 4000); return; }
      return l.reduce(function (p, i, n) { return p.then(function () { if (g !== ger) throw new Error('saiu'); trazN = tot - n; pTraz(tot - n, tot, diz); return baixa(i).then(function (u) { return poe('img', i, u.buffer); }).then(function () { ok++; if (IM[i] && !IM[i].url) { delete IM[i]; ordI.splice(ordI.indexOf(i), 1); } }); }); }, Promise.resolve())
        .then(function () { if (diz) X.toast('Pronto: as fotos de ' + L.ano + ' deste trecho estão no celular.', 4000); });
    }).catch(function () { if (diz && g === ger) X.toast(ok ? 'O sinal caiu: parte das fotos ficou guardada. Toque de novo para continuar.' : 'Não deu para trazer as fotos agora.', 5000); }).then(function () { trazN = 0; if (el && tela === 'lista' && diz) desenha(); });
  }
  function pTraz(f, t, diz) { var b = el && el.querySelector('[data-l="traz"]'); if (b && diz) { b.disabled = true; b.textContent = 'Guardando as fotos: faltam ' + f + ' de ' + t; } }

  // ---------------------------------------------------------------- a fila: a foto no Drive, depois a vista no banco
  function erroCod(e) { return String((e && (e.erro || e.code)) || (e && e.message) || e || ''); }
  var DEFINITIVO = { sem_permissao: 'este acesso não pode fotografar o levantamento', encerrado: 'o levantamento já foi encerrado', nao_existe: 'o levantamento não existe mais', dados_invalidos: 'o banco recusou os dados', id_invalido: 'o banco recusou os dados', faltam_dados: 'o banco recusou os dados', nao_e_foto: 'o arquivo não é uma foto', falta_foto: 'a foto não chegou ao Drive', tipo_invalido: 'este levantamento não tem esse tipo' };
  function manda(z) {
    // cada passo confere se quem está no app ainda é quem fotografou: o envio usa o acesso de agora
    var g = gp, meu = function () { if (g !== gp || z.uid !== X.uid()) throw new Error('trocou_pessoa'); };
    var p = z.d.foto || !z.temBuf ? Promise.resolve() : pega('fila', kf(z)).then(function (r0) {
      meu(); if (!r0 || !r0.buf || r0.d.em !== z.d.em) throw new Error('mudou');
      return X.post({ acao: 'lev_enviar', lev: z.lev, t: z.d.t, nome: z.d.nome, descricao: z.desc, dados: paraB64(r0.buf) }, 180000);
    }).then(function (r) {
      if (!r || !r.ok || !r.id) { var e = new Error((r && r.erro) || 'drive'); e.erro = (r && r.erro) || 'drive'; throw e; }
      z.d.foto = r.id; return filaMuda(z, function (q) { q.d.foto = r.id; });   // se cair aqui, a próxima tentativa não manda a foto de novo
    });
    return p.then(function () { meu(); return X.gravar(z.lev, z.id, z.d); });
  }
  function bomba(ja) {
    clearTimeout(tb); if (bombando || !X.pode()) return; var ks = Object.keys(F).filter(function (k) { return !F[k].erro && (ja || !(F[k].prox > Date.now())); }).sort(function (a, b) { return F[a].d.em < F[b].d.em ? -1 : 1; });
    if (!ks.length || !X.online() || X.ocupado()) { if (Object.keys(F).some(function (k) { return !F[k].erro; })) tb = setTimeout(bomba, 30000); return; }
    var z = F[ks[0]], g = gp; bombando = true;
    manda(z).then(function (r) {
      return filaMuda(z, function () { return false; }).then(function () {
        if (g !== gp) return; if (F[ks[0]] === z) { delete F[ks[0]]; if (cab && cab.lev === z.lev) { if (r && r.d) M[z.id] = { d: r.d }; else if (z.d.tira) delete M[z.id]; else M[z.id] = { d: z.d }; } }
        return cab ? poe('kv', 'itens|' + cab.lev, { m: M, agora: agora }).catch(function () { }) : null;
      });
    }).then(function () { bombando = false; if (g !== gp) return; lsPoe(); espera(); bomba(); }, function (e) {
      bombando = false; if (g !== gp) return; var c = erroCod(e);
      if (F[ks[0]] === z && z.d.tira && DEFINITIVO[c]) { delete F[ks[0]]; filaMuda(z, function () { return false; }).catch(function () { }); X.toast('Não deu para desfazer: ' + DEFINITIVO[c] + '.', 6000); atualiza(); }
      else if (F[ks[0]] === z) { z.tent = (z.tent || 0) + 1; if (DEFINITIVO[c]) z.erro = DEFINITIVO[c]; else z.prox = Date.now() + Math.min(900000, 15000 * Math.pow(2, Math.min(6, z.tent))); filaMuda(z, function (q) { q.tent = z.tent; q.prox = z.prox; q.erro = z.erro; }).catch(function () { }); }
      lsPoe(); espera(); if (c !== 'codigo_invalido') tb = setTimeout(bomba, 5000);
    });
  }
  function espTx() {
    var ks = Object.keys(F), r = ks.filter(function (k) { return F[k].erro; }), n = ks.length - r.length; r = r.filter(function (k) { return F[k].erro === F[r[0]].erro && F[k].lev === F[r[0]].lev; });   // um motivo por vez
    return (n ? '<p class="lvc-esp" role="status">' + (n === 1 ? '1 vista guardada no app, esperando' : n + ' vistas guardadas no app, esperando') + (X.online() ? ' a vez de subir.' : ' sinal.') + '</p>' : '') +
      (r.length ? '<div class="lvc-esp ruim" role="alert">' + (r.length === 1 ? '1 vista não subiu: ' : r.length + ' vistas não subiram: ') + esc(F[r[0]].erro) + (cab && F[r[0]].lev !== cab.lev && F[r[0]].nome ? ' (' + esc(F[r[0]].nome) + ')' : '') + '. ' +
        (confD ? '<b>Apagar ' + (r.length === 1 ? 'esta vista e a foto dela' : 'estas ' + r.length + ' vistas e as fotos delas') + ' deste celular?</b> <button type="button" data-l="descS">Apagar</button><button type="button" data-l="descN">Não</button>'
          : '<button type="button" data-l="denovo">Tentar de novo</button><button type="button" data-l="desc1">Descartar</button>') + '</div>' : '');
  }
  function espera() { if (el && cab && cab.cab.fim && tela === 'lista') return desenha(); var e = el && el.querySelector('.lvc-espx'); if (e) e.innerHTML = espTx(); }

  // ---------------------------------------------------------------- as telas
  function cabH(t, s) { return '<div class="ft-head"><h2 id="lvcT" tabindex="-1">' + esc(t) + '</h2><span class="ft-ct">' + esc(s) + '</span><button type="button" class="ft-x" data-l="x" aria-label="' + (tela === 'lista' ? 'Fechar' : 'Voltar à lista') + '">×</button></div>'; }
  function b(a, t, cl, mais) { return '<button type="button" class="lvc-b' + (cl ? ' ' + cl : '') + '" data-l="' + a + '"' + (mais || '') + '>' + t + '</button>'; }
  function chips(a, l, on) { return '<div class="lvc-ch">' + l.map(function (x) { return '<button type="button" data-l="' + a + '" data-v="' + esc(x) + '" aria-pressed="' + ([].concat(on || []).indexOf(x) >= 0) + '">' + esc(x) + '</button>'; }).join('') + '</div>'; }
  function fim_() {
    var n = presas();
    return cabH(cab.cab.nome, 'Encerrado') + '<div class="lvc-c"><div class="lvc-in"><div class="lvc-cx"><b>Este levantamento foi encerrado.</b><p>' + (n ? (n === 1 ? '1 vista sua ainda está guardada neste celular. ' : n + ' vistas suas ainda estão guardadas neste celular. ') + 'As de antes do encerramento sobem sozinhas; para as outras, peça ao engenheiro para reabrir.' : 'Não há mais nada seu guardado neste celular.') + '</p></div>' + rascTx() + '<div class="lvc-espx">' + espTx() + '</div></div></div>';
  }
  function rascTx() { return rascP ? '<div class="lvc-cx"><b>Uma foto ficou sem terminar</b><p>' + esc(rascP.id ? num(Number(rascP.id.slice(3))) + ', tirada ' : 'Tirada ') + 'às ' + new Date(rascP.em).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }) + (cab && rascP.lev !== cab.lev ? ', no ' + esc(rascP.levNome || 'levantamento anterior') : '') + '. Ela está guardada no app.</p>' + b('rasc', 'Continuar', 'p') + b('rascx', 'Descartar a foto', 'l') + '</div>' : ''; }
  function lista_() {
    var t = T[tp], tot = total(tp), n = vistas(tp), l = faltam(), k = aqui(), x = null, nm = cab.cab.nome;
    if (alvo) x = l.filter(function (y) { return idDe(tp, y) === alvo; })[0] || null; if (!x) { x = l[0] || null; fixo = false; } alvo = x ? idDe(tp, x) : '';
    var i = x ? l.indexOf(x) : -1, dep = l.filter(function (y) { return y !== x; }).slice(0, 4);
    return cabH(nm, 'Sinalização · BR-230/PA') + '<div class="lvc-c"><div class="lvc-in"><div class="lvc-top"><b>' + mil(n) + ' de ' + mil(tot) + ' ' + t.n + '</b><span class="lvc-voce">' + voce() + '</span></div>' +
      '<div class="lvc-bar" role="img" aria-label="' + mil(n) + ' de ' + mil(tot) + '"><i style="width:' + (tot ? n / tot * 100 : 0) + '%"></i></div>' + (tipos().length > 1 ? '<div class="lvc-ch" role="group" aria-label="O que fotografar">' + tipos().map(function (y) { return '<button type="button" data-l="tp" data-v="' + y + '" aria-pressed="' + (y === tp) + '">' + T[y].nome + '</button>'; }).join('') + '</div>' : '') +
      '<div class="lvc-espx">' + espTx() + '</div>' + rascTx() + desfTx() +
      (x ? '<div class="lvc-cx"><div class="lvc-l1"><b>' + esc(rot(x)) + '</b><span class="lvc-d">' + dist(x) + '</span></div>' + ft23(tp, x, true) + '<p>Como estava em ' + L.ano + ': ' + esc((x[3] || 'sem anotação').toLowerCase()) + '</p>' + b('foto', 'Tirar a foto ' + t.na, 'p') + (tp === 'pi' ? '' : b('fora', 'Não está mais aqui')) + (fixo && k != null && i > 0 ? b('perto', 'Voltar à mais perto', 'l') : '') + '</div>'
        : '<div class="lvc-cx"><b>Tudo visto.</b><p>As ' + mil(tot) + ' ' + t.n + ' da lista já têm foto neste levantamento.</p></div>') +
      (dep.length ? '<h3>Depois desta</h3>' + dep.map(function (y) { return '<button type="button" class="lvc-it" data-l="ir" data-v="' + idDe(tp, y) + '"><span class="lvc-mi">' + ft23(tp, y) + '</span><span><b>' + num(y[0]) + '</b> · km ' + km2(y[1]) + (y[2] ? ' ' + y[2] : '') + '<small>' + dist(y) + '</small></span></button>'; }).join('') : '') +
      '<button type="button" class="lvc-b l" data-l="traz"' + (trazN ? ' disabled' : '') + '>Vai ficar sem sinal? Guardar as fotos de ' + L.ano + ' de 50 km para cada lado</button></div></div><div class="lvc-pe">' + b('nova', t.nova) + '</div>';
  }
  function voce() {
    if (fix && fix.km != null) return 'você: km ' + km2(fix.km) + (fix.acc > 60 ? ' (GPS fraco)' : '');
    return (fix ? 'fora da BR-230' : erroG || 'procurando o GPS…') + ' <label class="lvc-km">km <input data-l="km" inputmode="decimal" enterkeyhint="go" aria-label="Estou no km" value="' + (kmMao != null ? km2(kmMao) : '') + '"></label>';
  }
  function seg(on, dis) { return '<div class="lvc-seg" role="group" aria-label="Situação">' + [['ad', 'Adequada'], ['in', 'Inadequada']].map(function (x) { return '<button type="button" data-l="sit" data-v="' + x[0] + '" aria-pressed="' + (on === x[0]) + '">' + x[1] + '</button>'; }).join('') + '</div>'; }
  function campo(k, r, v, m) { return '<label class="lvc-f">' + r + '<input data-l="c" data-v="' + k + '" value="' + esc(v) + '"' + (m || '') + '></label>'; }
  function foto1(l) { return '<figure>' + (V.url ? '<img src="' + V.url + '" alt="A foto tirada agora">' : '<div class="lvc-ft"><span>sem foto</span></div>') + '<figcaption>' + l + '</figcaption></figure>'; }
  // a foto tirada longe da placa da lista: avisa, sem impedir (o GPS pode errar; a placa escolhida também)
  function longe(x) {
    var l = V.ll && X.loc(V.ll[0], V.ll[1]), k = l && l.dist <= 500 && !l.ramal ? X.paraContrato(l.km) : null, d = k == null ? 0 : Math.abs(k - x[1]);
    return d > 0.3 + (V.acc || 0) / 1000 ? '<p class="lvc-longe" role="status"><b>Confira se é ' + (V.t === 'pi' ? 'este trecho' : 'esta ' + T[V.t].um) + '.</b> O GPS diz km ' + km2(k) + ', a ' + (d < 1 ? Math.round(d * 100) * 10 + ' m' : d.toLocaleString('pt-BR', { maximumFractionDigits: 1 }) + ' km') + ' de lá.</p>' : '';
  }
  function proxima() { var l = faltam().filter(function (x) { return idDe(tp, x) !== V.id; })[0]; return l ? 'Guardar e ir à ' + num(l[0]) : 'Guardar'; }
  function falta() {
    if (!V) return 'x'; if (V.sit === 'fo') return ''; if (!V.buf) return 'a foto'; if (!V.id && kmN(V.km) == null) return 'o km'; if (!V.id && !V.lado) return 'o lado'; if (!V.id && T[V.t].tp && !V.tp) return 'que placa é';
    if (!V.sit) return 'como está'; if (V.sit === 'in' && !V.mot.length) return 'o que tem de errado'; if (V.sit === 'in' && V.mot.indexOf('Outro') >= 0 && !V.obs.trim()) return 'escrever o que é em Observação'; return '';
  }
  function vista_() {
    var t = T[V.t], x = V.id ? acha(V.id) : null, nm = V.levNome || cab.cab.nome, h, fo = V.sit === 'fo', pt;
    var sit = '<div class="lvc-cx"><b>' + t.q + '</b>' + seg(V.sit) + (V.sit === 'in' ? '<b>O que tem de errado?</b>' + chips('mot', t.mot, V.mot) : '') + campo('retro', 'Retrorrefletância, se mediu', V.retro, ' inputmode="decimal" maxlength="20"') + campo('obs', 'Observação', V.obs, ' maxlength="300"') + ncCx() + '</div>';
    if (x) h = cabH(rot(x), nm + ' · ' + t.um) + '<div class="lvc-c"><div class="lvc-in"><div class="lvc-cx"><div class="lvc-par"><figure>' + ft23(V.t, x, true) + '<figcaption>' + L.ano + (x[3] ? ': ' + esc(x[3].toLowerCase()) : '') + '</figcaption></figure>' + foto1(fo ? 'O lugar, agora' : 'Agora') + '</div></div>' + longe(x) +
      (fo ? '<div class="lvc-cx"><b>Não está mais aqui</b><p>Fica marcada como sumida, no km ' + km2(x[1]) + '. A foto do lugar é opcional.</p>' + (V.buf ? '' : b('outra', 'Tirar uma foto do lugar')) + campo('obs', 'Observação', V.obs, ' maxlength="300"') + '</div>' : sit);
    else {
      pt = kmN(V.km); pt = pt == null ? [] : lista(V.t).filter(function (y) { return Math.abs(y[1] - pt) <= 0.06 && !visto(idDe(V.t, y)); }).slice(0, 6);
      h = cabH(t.nova, nm + ' · nova') + '<div class="lvc-c"><div class="lvc-in"><div class="lvc-cx">' + foto1('').replace('<figcaption></figcaption>', '') + (pt.length ? '<p>A lista de ' + L.ano + ' tem ' + (pt.length === 1 ? 'uma perto daqui. É esta?' : pt.length + ' perto daqui. É uma delas?') + '</p>' + pt.map(function (y) { return '<button type="button" class="lvc-it" data-l="eesta" data-v="' + idDe(V.t, y) + '"><span class="lvc-mi">' + ft23(V.t, y) + '</span><span><b>' + num(y[0]) + '</b> · km ' + km2(y[1]) + (y[2] ? ' ' + y[2] : '') + '<small>É esta</small></span></button>'; }).join('') : '') + '</div>' +
        '<div class="lvc-cx"><div class="lvc-2">' + campo('km', V.gpsKm ? 'km, pelo GPS' : 'km', V.km, ' inputmode="decimal"') + '<label class="lvc-f">Lado<select data-l="c" data-v="lado"><option value="">escolha</option>' + ['LE', 'LD'].map(function (y) { return '<option' + (V.lado === y ? ' selected' : '') + '>' + y + '</option>'; }).join('') + '</select></label></div>' + (t.tp ? '<b>' + t.tpq + '</b>' + chips('qtp', t.tp, V.tp) : '') + '</div>' + sit;
    }
    var fa = falta();
    return h + '<p class="lvc-ok" role="status"' + (V.buf || V.erroG ? '' : ' hidden') + '>' + (V.erroG ? '<b>O celular não deixou guardar.</b> Libere espaço antes de sair desta tela.' : V.ok ? '<b>Foto guardada no app.</b> Sem sinal, ela espera aqui e sobe depois.' : 'Guardando a foto no app…') + '</p></div></div><div class="lvc-pe"><p class="lvc-fa"' + (fa ? '' : ' hidden') + '>' + (fa ? 'Falta ' + fa + '.' : '') + '</p>' + b('outra', V.buf ? 'Tirar outra' : fo ? 'Tirar foto' : 'Tirar a foto', 'c') + b('guarda', x ? proxima() : 'Guardar', 'p', fa || guardando ? ' disabled' : '') + '</div>';
  }
  function desenha(foco) {
    if (!el) return; var c = el.querySelector('.lvc-c'), y = c && !foco ? c.scrollTop : 0, a = document.activeElement, q = !foco && a && el.contains(a) && a.getAttribute('data-l') ? '[data-l="' + a.getAttribute('data-l') + '"]' + (a.getAttribute('data-v') ? '[data-v="' + a.getAttribute('data-v') + '"]' : '') : '';
    el.innerHTML = !cab ? cabH('Levantamento', '') + '<div class="lvc-c"><div class="lvc-in"><p>Não há levantamento aberto.</p></div></div>' : !L ? cabH(cab.cab.nome, 'Sinalização · BR-230/PA') + '<div class="lvc-c"><div class="lvc-in"><p role="status">' + (erroL ? 'Não deu para trazer a lista de 2023: ' + (X.online() ? 'o Drive não respondeu' : 'sem sinal de internet') + '. Na primeira vez, abra com sinal. <button type="button" data-l="relista">Tentar de novo</button>' : 'Trazendo a lista de 2023…') + '</p></div></div>' : tela === 'vista' && V ? vista_() : cab.cab.fim ? fim_() : lista_();
    c = el.querySelector('.lvc-c'); if (c) c.scrollTop = y; var f = foco === true ? el.querySelector('#lvcT') : (foco || q) && el.querySelector(foco || q); if (f && !f.disabled) f.focus({ preventScroll: true });
  }
  // v462: "Abrir não conformidade no contrato 709", placa por placa. Só aparece se este acesso tem o 709 e o km cai num segmento dele
  function ncCx() {
    var x = V.id ? acha(V.id) : null, k = x ? x[1] : kmN(V.km), o = V.sit === 'in' && k != null && X.ncOnde ? X.ncOnde(V.t, k) : null; if (!o) return '';
    return '<label class="lvc-nc"><input type="checkbox" data-l="nc"' + (V.nc ? ' checked' : '') + '><span><b>Abrir não conformidade</b><small>' + (o.ja ? 'entra na que já está aberta no contrato 709 (' + esc(o.seg) + '), com esta foto e este km' : 'no contrato 709, com esta foto e este km') + '</small></span></label>';
  }
  function pinta1() { var fa = falta(), p = el && el.querySelector('.lvc-fa'), g = el && el.querySelector('[data-l="guarda"]'); if (p) { p.hidden = !fa; p.textContent = fa ? 'Falta ' + fa + '.' : ''; } if (g) g.disabled = !!fa || guardando; }

  // ---------------------------------------------------------------- GPS
  function ligaGps() {
    if (gps != null || !navigator.geolocation) { if (!navigator.geolocation) erroG = 'sem GPS'; return; }
    gps = navigator.geolocation.watchPosition(function (p) {
      var l = X.loc(p.coords.latitude, p.coords.longitude), k = l && l.dist <= 500 && !l.ramal ? X.paraContrato(l.km) : null, antes = fix; erroG = ''; if (p.coords.accuracy > 500) return;
      fix = { km: k, acc: p.coords.accuracy, t: Date.now(), ll: [p.coords.latitude, p.coords.longitude] }; if (k != null) kmMao = null; if (!el || tela !== 'lista' || !L || !cab) return;
      if (!antes || (antes.km == null) !== (k == null)) { if (!fixo) alvo = ''; return desenha(); } mexeGps();
    }, function (e) { var a = erroG; erroG = e && e.code === 1 ? 'localização bloqueada' : 'sem GPS'; if (fix && Date.now() - fix.t > 60000) fix = null; if (el && tela === 'lista' && L && !fix && a !== erroG) desenha(); }, { enableHighAccuracy: true, maximumAge: 3000, timeout: 30000 });
  }
  function paraGps() { if (gps != null) navigator.geolocation.clearWatch(gps); gps = null; }
  // andando: as distâncias mudam no lugar; a placa grande só troca quando outra está bem mais perto e ninguém está com o dedo na tela
  function mexeGps() {
    var l = faltam(), x = acha(alvo || 'pl-0000'), a = document.activeElement; if (a && a.getAttribute && a.getAttribute('data-l') === 'km') return;
    if (!fixo && l[0] && x && l[0] !== x && Date.now() - toque > 3000 && (Math.abs(x[1] - fix.km) - Math.abs(l[0][1] - fix.km)) * 1000 > 25) { alvo = ''; return desenha(); }
    var v = el.querySelector('.lvc-voce'), d = el.querySelector('.lvc-d'); if (v) v.innerHTML = voce(); if (d && x) d.textContent = dist(x);
    [].forEach.call(el.querySelectorAll('.lvc-it[data-l="ir"]'), function (i) { var y = acha(i.getAttribute('data-v')); if (y) i.querySelector('small').textContent = dist(y); });
  }

  // ---------------------------------------------------------------- tirar, conferir e guardar
  function uid9() { var s = Date.now().toString(36) + Math.random().toString(36).slice(2, 8); return s.replace(/[^a-z0-9]/g, '').slice(0, 20); }
  function novaV(id, t, sit) { return { lev: cab.lev, levNome: cab.cab.nome, uid: X.uid(), rk: rk(cab.lev), id: id || '', t: t, sit: sit || '', nc: false, mot: [], obs: '', retro: '', tp: '', lado: '', km: '', nid: uid9() }; }
  // cru: a foto que ficou sem carimbo porque o app fechou à espera do GPS
  function tiraFoto(id, sit, cru) {
    var x = id ? acha(id) : null, t = id ? id.slice(0, 2) : tp, de = V, g = ger, base = de && de.id === (id || '') && de.t === t ? de : novaV(id, t, sit), entregue = false;
    if (cru) ['mot', 'nc', 'obs', 'retro', 'tp', 'lado', 'km', 'kmMao', 'lev', 'levNome', 'nid'].forEach(function (k) { if (cru[k] != null) base[k] = cru[k]; }); if (cru) base.rk = rk(cru.lev);
    paraGps();
    X.foto({ titulo: x ? rot(x) : T[t].nova, desc: (x ? T[t].nome.replace(/s$/, '') + ' ' + num(x[0]) : T[t].nome.replace(/s$/, '')) + ' · ' + base.levNome, km: x ? x[1] : null, lado: x ? x[2] : '', kmDe: X.paraContrato, snv: '202304A',
      fotos: cru ? [{ file: new File([cru.buf], cru.nome || 'Foto.jpg', { type: 'image/jpeg', lastModified: Date.parse(cru.em) }), meta: { live: true, date: new Date(cru.em), ll: cru.ll || null, acc: cru.acc } }] : null,
      // no disparo, antes de esperar o GPS e pôr o carimbo: se o app cair, a foto está no aparelho
      onTirou: function (r) {
        new Response(r.blob).arrayBuffer().then(function (buf) { if (entregue) return; return poe('kv', base.rk, { cru: true, lev: base.lev, levNome: base.levNome, uid: base.uid, id: base.id, t: t, sit: base.sit, nc: base.nc, mot: base.mot, obs: base.obs, retro: base.retro, tp: base.tp, lado: base.lado, km: base.kmMao ? base.km : '', kmMao: base.kmMao, nid: base.nid, buf: buf, nome: r.nome, ll: r.meta.ll, acc: r.meta.acc, em: r.meta.date.toISOString() }); }).catch(function () { /* a tela seguinte avisa */ });
      },
      onFoto: function (r) {
        entregue = true; if (g !== ger) return; ligaGps();
        new Response(r.blob).arrayBuffer().then(function (buf) {
          if (g !== ger) return; var k = r.kmSite != null ? X.paraContrato(r.kmSite) : null, n = base;
          if (!x && !n.kmMao) { n.km = k != null ? km2(k) : !cru && aqui() != null ? km2(aqui()) : ''; n.gpsKm = k != null; }
          if (n.url) URL.revokeObjectURL(n.url); n.buf = buf; n.url = URL.createObjectURL(r.blob); n.ll = r.ll; n.acc = r.acc; n.em = (r.em || new Date()).toISOString(); n.ok = false; n.erroG = false; n.avisou = false;
          V = n; rascP = null; tela = 'vista'; desenha(true); rascGuarda();
        });
      },
      onSai: function () { if (g !== ger) return; ligaGps(); if (V && V.buf) rascGuarda(); (V ? Promise.resolve() : rascLe()).then(function () { if (g === ger && el) desenha('[data-l="rasc"], [data-l="foto"], [data-l="outra"]'); }); } });
  }
  function rk(lev) { return 'rasc|' + X.uid() + '|' + lev; }
  function rascObj() { return V && { lev: V.lev, levNome: V.levNome, uid: V.uid, id: V.id, t: V.t, sit: V.sit, nc: V.nc, mot: V.mot, obs: V.obs, retro: V.retro, tp: V.tp, lado: V.lado, km: V.km, gpsKm: V.gpsKm, kmMao: V.kmMao, nid: V.nid, buf: V.buf, ll: V.ll, acc: V.acc, em: V.em }; }
  function rascGuarda() { var v = V; if (!v || !v.buf) return; poe('kv', v.rk, rascObj()).then(function () { v.ok = true; v.erroG = false; }, function () { v.erroG = true; }).then(function () { if (V === v && el && tela === 'vista') { var p = el.querySelector('.lvc-ok'); if (p) { p.hidden = false; p.innerHTML = v.erroG ? '<b>O celular não deixou guardar.</b> Libere espaço antes de sair desta tela.' : '<b>Foto guardada no app.</b> Sem sinal, ela espera aqui e sobe depois.'; } } }); }
  // a foto sem terminar da pessoa: a do levantamento de agora ou, sem ela, a que ficou de outro
  function rascLe() {
    var u = X.uid(), l = []; if (!u) { rascP = null; return Promise.resolve(); }
    return tx('kv', 'readonly', function (s) { var c = s.openCursor(IDBKeyRange.bound('rasc|' + u + '|', 'rasc|' + u + '|\uffff')); c.onsuccess = function () { var k = c.result; if (!k) return; if (k.value && k.value.buf && k.value.uid === u) l.push(k.value); k.continue(); }; return {}; })
      .then(function () { rascP = l.filter(function (r) { return cab && r.lev === cab.lev; })[0] || l[0] || null; }, function () { rascP = null; });
  }
  function abreRasc() {
    if (rascP.cru) { var c = rascP; tp = c.t; return tiraFoto(c.id, c.sit, c); }   // o app fechou antes do carimbo: ele é posto agora
    V = Object.assign({}, rascP, { rk: rk(rascP.lev), url: URL.createObjectURL(new Blob([rascP.buf], { type: 'image/jpeg' })), ok: true }); tp = V.t; rascP = null; tela = 'vista'; desenha(true);
  }
  function larga() { if (V && V.url) URL.revokeObjectURL(V.url); V = null; tela = 'lista'; if (cab && tipos().indexOf(tp) < 0) tp = tipos()[0]; }
  function guarda() {
    if (falta() || guardando) return; guardando = true; pinta1(); var v = V, g = ger, x = v.id ? acha(v.id) : null, id = v.id || 'n-' + v.nid, kmV = x ? x[1] : kmN(v.km), em = v.em || new Date().toISOString(), dt;
    if (/:\d\d\.000Z$/.test(em)) em = em.replace('.000Z', '.' + ('00' + (1 + Math.floor(Math.random() * 999))).slice(-3) + 'Z');   // a câmera do aparelho dá a hora sem milésimos: duas fotos do mesmo minuto não podem ter a mesma hora (é por ela que o Desfazer acha a vista)
    dt = new Date(em);
    var d = { t: v.t, sit: v.sit, em: em, km: kmV, lado: x ? x[2] : v.lado }; if (v.sit === 'in') d.mot = v.mot.slice(); if (v.obs.trim()) d.obs = v.obs.trim(); if (v.retro.trim() && v.sit !== 'fo') d.retro = v.retro.trim(); if (!x && v.tp) d.tp = v.tp;
    if (v.ll) { d.lat = Math.round(v.ll[0] * 1e7) / 1e7; d.lng = Math.round(v.ll[1] * 1e7) / 1e7; if (v.acc != null) d.acc = Math.round(v.acc); }
    var p2 = function (n) { return ('0' + n).slice(-2); };
    if (v.buf) d.nome = 'FOTO ' + (x ? num(x[0]) : 'NOVA ' + v.nid) + ' - KM ' + km2(kmV) + (d.lado ? ' ' + d.lado : '') + ' - ' + dt.getFullYear() + '-' + p2(dt.getMonth() + 1) + '-' + p2(dt.getDate()) + ' ' + p2(dt.getHours()) + 'h' + p2(dt.getMinutes()) + 'm' + p2(dt.getSeconds()) + '.jpg';
    var z = { uid: v.uid, lev: v.lev, nome: v.levNome, rk: v.rk, id: id, d: d, buf: v.buf || null, desc: T[v.t].nome + ' · ' + (x ? num(x[0]) : 'fora da lista de 2023') + ' · km ' + km2(kmV) + ' ' + (d.lado || '') + ' · ' + ({ ad: 'adequada', 'in': 'inadequada: ' + (d.mot || []).join(', ').toLowerCase(), fo: 'não está mais lá' })[d.sit], tent: 0 };
    var nc = d.sit === 'in' && v.nc && X.ncOnde && X.ncOnde(v.t, kmV) ? { t: v.t, num: x ? num(x[0]) : '', km: kmV, lado: d.lado, mot: d.mot, obs: d.obs || '', buf: v.buf, nome: d.nome, em: em, lat: d.lat, lng: d.lng } : null;
    tx2(z).then(function () {
      if (nc && z.uid === X.uid()) ncAbre(nc, z);
      guardando = false; if (z.uid === X.uid()) F[z.lev + '|' + id] = leve(z); if (g !== ger) return; ultima = kmV; lsPoe(); ult = { lev: v.lev, id: id, em: em, tx: (x ? num(x[0]) : 'a nova, km ' + km2(kmV)) + ': ' + { ad: 'adequada', 'in': 'inadequada', fo: 'não está mais lá' }[d.sit] }; larga(); alvo = ''; fixo = false; desenha(true); X.toast(x ? num(x[0]) + ' guardada.' : 'Guardada como nova.', 2500); if (!nc && v.nc && d.sit === 'in') X.toast('A placa foi guardada, mas a não conformidade não abriu. Abra pelo contrato 709.', 8000); X.muda(); bomba();
    }, function () { guardando = false; if (g !== ger) return; v.erroG = true; desenha(); X.toast('O celular não deixou guardar (sem espaço?). Nada foi perdido: libere espaço e toque de novo.', 8000); });
  }
  // v462: a vista já está guardada; agora a não conformidade, em rascunho (nada sobe sem o Salvar do 709). ncU: para o Desfazer
  var ncU = null;
  function ncAbre(nc, z) {
    var u = ncU = { lev: z.lev, id: z.id, em: z.d.em }, g = gp;
    u.p = X.nc(nc).then(function (r) {
      if (g !== gp) return; if (!r.nada) u.volta = r.volta;
      if (r.nada) return X.toast('A não conformidade do 709 (' + r.seg + ') já está com o texto cheio, e a foto não coube no celular: escreva esta placa lá.', 8000);
      X.toast((r.ja ? 'Entrou na não conformidade do 709 (' : 'Não conformidade em rascunho no 709 (') + r.seg + ').' + (r.foto ? '' : ' A foto não coube no celular: tire outra por lá, em Tirar foto.') + (r.curto ? ' O texto dela está cheio: confira.' : '') + (r.soMem ? ' O celular está sem espaço: salve no 709 antes de fechar o app.' : ' Ela só vale depois de Salvar, no contrato 709.'), r.soMem ? 9000 : 6000);
    }, function (e) { if (g === gp) X.toast('A placa foi guardada, mas a não conformidade não abriu: ' + ((e && e.message) || 'erro') + '. Abra pelo contrato 709.', 8000); });
  }
  function ncDesfaz(u) {
    var n = ncU; if (!n || n.lev !== u.lev || n.id !== u.id || n.em !== u.em) return; ncU = null;
    n.p.then(function () { if (n.volta && X.ncVolta(n.volta) !== 'ok') X.toast('A não conformidade do 709 já foi salva ou mudada: confira lá se esta placa ainda vale.', 8000); });
  }
  // a vista entra na fila e o rascunho sai, juntos: ou os dois, ou nenhum
  function tx2(z) { return abreDb().then(function (d) { return new Promise(function (ok, no) { var t = d.transaction(['fila', 'kv'], 'readwrite'); var f = t.objectStore('fila'), q = f.get(kf(z));
    // o que está na fila para esta placa sai, mas as vistas que a pessoa já desfez vão junto: o banco pode ter recebido alguma
    q.onsuccess = function () { var v = q.result && q.result.d; if (v) { var l = (v.desf || []).concat(v.tira ? [v.de] : [], z.d.tira ? z.d.desf || [] : []); if (l.length) z.d.desf = l.slice(-20); } f.put(z, kf(z)); }; if (z.rk) t.objectStore('kv').delete(z.rk); t.oncomplete = function () { ok(); }; t.onerror = t.onabort = function () { no(t.error || new Error('aparelho')); }; }); }); }

  // ---------------------------------------------------------------- eventos, abrir e fechar
  function clique(ev) {
    var q = ev.target.closest && ev.target.closest('[data-l]'); if (!q || !el || q.tagName === 'INPUT' || q.tagName === 'SELECT') return; var a = q.getAttribute('data-l'), v = q.getAttribute('data-v') || '';
    if (a === 'x') return tela === 'lista' ? fecha() : volta1();
    if (a === 'relista') { erroL = ''; desenha(); return entra(); }
    if (a === 'denovo') { Object.keys(F).forEach(function (k) { if (F[k].erro) { F[k].erro = ''; F[k].prox = 0; } }); espera(); return bomba(true); }
    if (a === 'desc1' || a === 'descN') { confD = a === 'desc1'; espera(); var bd = el.querySelector(confD ? '[data-l="descN"]' : '[data-l="desc1"]'); if (bd) bd.focus(); return; }
    if (a === 'descS') { confD = false; var r0 = F[Object.keys(F).filter(function (k) { return F[k].erro; })[0]]; Object.keys(F).forEach(function (k) { var z = F[k]; if (!r0 || z.erro !== r0.erro || z.lev !== r0.lev) return; delete F[k]; filaMuda(z, function () { return false; }).catch(function () { }); }); lsPoe(); return desenha(true); }
    if (a === 'traz') return traz(50, true);
    if (a === 'tp') { tp = v; alvo = ''; fixo = false; return desenha(); }
    if (a === 'ir') { alvo = v; fixo = true; return desenha(true); }
    if (a === 'desf') return desfaz();
    if (a === 'perto') { alvo = ''; fixo = false; return desenha(true); }
    if (rascP && (a === 'foto' || a === 'nova' || a === 'fora')) { X.toast('Antes, continue ou descarte a foto que ficou sem terminar.', 5000); return desenha('[data-l="rasc"]'); }
    if (a === 'foto') return tiraFoto(alvo); if (a === 'nova') return tiraFoto('');
    if (a === 'fora') { V = novaV(alvo, tp, 'fo'); if (fix && Date.now() - fix.t < 120000) { V.ll = fix.ll; V.acc = fix.acc; } tela = 'vista'; return desenha(true); }
    if (a === 'rasc') return abreRasc(); if (a === 'rascx') { var kr = rk(rascP.lev); rascP = null; tira('kv', kr).then(rascLe, function () { }).then(function () { if (el && tela === 'lista') desenha(); }); return desenha(true); }
    if (!V) return;
    if (a === 'outra') return tiraFoto(V.id, V.sit);
    if (a === 'sit') { V.sit = v; if (v === 'ad') { V.mot = []; V.nc = false; } } else if (a === 'mot') { var i = V.mot.indexOf(v); if (i >= 0) V.mot.splice(i, 1); else V.mot.push(v); } else if (a === 'qtp') V.tp = v;
    else if (a === 'eesta') { V.id = v; V.tp = ''; V.lado = ''; } else if (a === 'guarda') return guarda(); else return;
    desenha(); rascGuarda();
  }
  function muda(ev) {
    var q = ev.target, a = q.getAttribute && q.getAttribute('data-l'); if (!a) return;
    if (a === 'km') { if (ev.type === 'input') return; var k = kmN(q.value); if (k == null && q.value.trim()) return X.toast('Escreva só o km, por exemplo 353,45.', 4000); if (k === kmMao) return; kmMao = k; alvo = ''; fixo = false; return desenha(); }
    if (a === 'nc') { if (ev.type === 'change' && V) { V.nc = q.checked; rascGuarda(); } return; }
    if (a !== 'c' || !V) return; var c = q.getAttribute('data-v'); V[c] = q.value; if (c === 'km') { V.kmMao = true; V.gpsKm = false; } pinta1(); if (ev.type === 'change') { rascGuarda(); if (c === 'km') setTimeout(function () { if (V && !V.id) desenha(); }, 250); }
  }
  function volta1() {   // do conferir para a lista: a foto não some, fica como "sem terminar"
    if (guardando) return;
    if (V && V.buf && V.erroG && !V.avisou) { V.avisou = true; X.toast('Esta foto não ficou guardada: falta espaço no celular. Libere espaço e toque em Guardar, ou toque de novo para sair sem ela.', 9000); return; }
    if (V && V.buf && V.erroG) { larga(); desenha(true); return; }
    if (V && V.buf) { var r = rascObj(), k0 = V.rk; r.buf = V.buf; larga(); rascP = r; desenha(true); poe('kv', k0, r).catch(function () { rascP = null; if (el) desenha(); X.toast('O celular não deixou guardar a foto que ficou sem terminar (sem espaço?).', 8000); }); return; }
    larga(); desenha(true);
  }
  function tecla(e) {
    if (e.key === 'Escape') { e.preventDefault(); return tela === 'lista' ? fecha() : volta1(); }
    if (e.key === 'Enter' && e.target.getAttribute('data-l') === 'km') { e.preventDefault(); return muda({ type: 'change', target: e.target }); }
    if (e.key !== 'Tab') return; var l = [].filter.call(el.querySelectorAll('button:not([disabled]),input,select'), function (x) { return x.offsetParent; }); if (!l.length) return;
    if (e.shiftKey && (document.activeElement === l[0] || document.activeElement.id === 'lvcT')) { e.preventDefault(); l[l.length - 1].focus(); } else if (!e.shiftKey && document.activeElement === l[l.length - 1]) { e.preventDefault(); l[0].focus(); }
  }
  function entra() { var g = ger; return lerLista().then(function () { if (g !== ger) return; erroL = ''; return rascLe(); }, function (e) { if (g === ger) erroL = String((e && e.message) || 'erro'); }).then(function () { if (g !== ger || !el) return; if (tela === 'lista') desenha(); atualiza().then(function () { if (el && g === ger && tela === 'lista' && Date.now() - toque > 1500) desenha(); if (g === ger) traz(8, false); }); bomba(true); }); }
  function abrir() {
    if (el || !cab) return; ger++; IM = {}; ordI = []; volta = document.activeElement; tela = 'lista'; V = null; ult = null; alvo = ''; fixo = confD = false; if (tipos().indexOf(tp) < 0) tp = tipos()[0];
    el = document.createElement('div'); el.className = 'lvc'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-labelledby', 'lvcT');
    el.addEventListener('click', clique); el.addEventListener('input', muda); el.addEventListener('change', muda); el.addEventListener('keydown', tecla); el.addEventListener('pointerdown', function () { toque = Date.now(); }); el.addEventListener('scroll', function () { toque = Date.now(); }, true);
    document.body.appendChild(el); document.documentElement.style.overflow = 'hidden';
    try { history.pushState(Object.assign({}, history.state || {}, { levc: 1 }), ''); hist = true; } catch (e) { hist = false; }
    desenha(true); ligaGps(); entra();
  }
  function some() { if (V) larga(); paraGps(); Object.keys(IM).forEach(function (k) { if (IM[k].url) URL.revokeObjectURL(IM[k].url); }); IM = {}; ordI = []; ger++; trazN = 0; if (el) el.remove(); el = null; document.documentElement.style.overflow = ''; if (volta && volta.focus) try { volta.focus({ preventScroll: true }); } catch (e) { /* saiu da tela */ } }
  function fecha(semHist) { if (!el) return; var h = hist; hist = false; some(); X.muda(); if (h && !semHist) { pula = true; try { history.back(); } catch (e) { pula = false; } } }
  // o Voltar do aparelho: da câmera para a tela, do conferir para a lista, da lista para fora
  function voltar() {
    if (pula) { pula = false; return true; } if (!el) return false;
    var rep = function () { try { history.pushState(Object.assign({}, history.state || {}, { levc: 1 }), ''); } catch (e) { hist = false; } };
    if (X.fotoVoltar()) { rep(); return true; } if (tela !== 'lista') { volta1(); rep(); return true; } hist = false; fecha(true); return true;
  }
  function troca() {   // entrou, saiu ou trocou a pessoa: nada de uma fica na tela da outra
    var s = X.sess();
    if (s !== ses) { ses = s; pronta = false; if (el) { X.fotoFecha(); fecha(); } gp++; cab = null; M = {}; F = {}; agora = null; L = null; rascP = null; ult = null; ncU = null; ultima = kmMao = null; confD = false; clearTimeout(tb); bombando = lendo = false; }
    if (pronta || !s || !X.pode()) return; pronta = true;   // só consulta (outra aba editando) não fecha nada: só espera a vez
    var g = gp; doAparelho().then(lerSeTem).then(rascLe).then(function () { if (g !== gp) return; X.muda(); bomba(); return atualiza(); });   // já lê o levantamento aberto, para o cartão estar lá no primeiro toque
  }
  function lerSeTem() { return pega('kv', 'lista').then(function (o) { if (o && o.t && !L) L = o; }, function () { }); }
  // o cartão no alto de "Foto de qual contrato?"
  function aviso(kmSite, ramal) {
    troca(); if (!cab || !X.pode()) return null; var o = null; try { o = JSON.parse(localStorage.getItem(LS) || 'null'); } catch (e) { /* sem armazenamento */ }
    var tot = L ? total() : o && o.lev === cab.lev ? o.tot : 0, n = L ? vistas() : o && o.lev === cab.lev ? o.n : 0, s = tot ? mil(n) + ' de ' + mil(tot) + ' ' + (tipos().length === 1 ? T[tipos()[0]].n : 'vistas') : 'Placas da BR-230', k = kmSite != null && !ramal ? X.paraContrato(kmSite) : null;
    if (cab.cab.fim) { n = presas(); return n ? { nome: cab.cab.nome, sub: 'encerrado · ' + (n === 1 ? '1 vista guardada' : n + ' vistas guardadas') + ' neste celular' } : null; }
    if (L && k != null) { var m = null; tipos().forEach(function (t) { lista(t).forEach(function (x) { if (!visto(idDe(t, x))) { var d = Math.abs(x[1] - k); if (m == null || d < m) m = d; } }); }); if (m != null) s += ' · a próxima está ' + (m < 0.025 ? 'aqui' : m < 1 ? 'a ' + Math.round(m * 100) * 10 + ' m' : 'a ' + m.toLocaleString('pt-BR', { maximumFractionDigits: 1 }) + ' km'); }
    return { nome: cab.cab.nome, sub: s };
  }
  window.addEventListener('online', function () { bomba(true); });
  document.addEventListener('visibilitychange', function () { if (document.visibilityState === 'visible') bomba(true); });
  return { aviso: aviso, abrir: abrir, atualiza: function () { troca(); return atualiza().then(function (v) { if (cab && !L && X.online()) return lerLista().then(function () { lsPoe(); X.muda(); return v; }, function () { return v; }); return v; }); }, troca: troca, voltar: voltar, aberta: function () { return !!el; }, bomba: bomba, pendentes: function () { return Object.keys(F).length; }, _t: { estado: function () { return { cab: cab, F: F, M: M, tela: tela, alvo: alvo, fix: fix, V: V }; }, tipos: T } };
};
