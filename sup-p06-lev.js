/* v459 (24/12/2026, prancha P06 · Fotos · 3): as 3.323 fotos do levantamento de 2023 na tela "Levantamento completo" do Produto 06.
   As fotos ficam no Drive do site, em "Documentos das medições BR-230 / Supervisora - CT 02 00393-2022 / Levantamento de sinalização 2023 (P06)",
   fora da pasta das fotos da equipe: não entram na Galeria nem geram aviso. Quem vê é quem já vê os documentos do 393 (o Apps Script confere).
   LISTA = o arquivo "lista do site.json" dessa pasta: { ano, w, h, c: colunas da folha, n: fotos por folha,
     t: [{ k, nome, s: [código de cada folha de miniaturas], l: [[número, km do carimbo, lado, situação, código da foto, observação]…] }] }, na ordem do km.
   Uma folha traz 24 miniaturas de uma vez; a foto inteira só vem quando a pessoa toca nela. Nada é gravado.
   Uso: window.SupP06Lev(X), X = { baixa(id, nome) -> promessa de bytes, erroTxt, toast, kmN }. */
window.SupP06Lev = function (X) {
  'use strict';
  var LISTA = '1KAtvUWaqOyjLq59tHLNjdKC2E_JDFdxC', NOMES = { pl: ['placa', 'placas'], pi: ['pintura', 'pintura'], de: ['defensa', 'defensas'] };
  var L = null, erro = '', vai = false, tp = 'pl', pg = 0, alvo = -1, ab = -1, kmT = '', IM = {}, ord = [], ger = 0, tm = 0;
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function erTx(e) { var m = String((e && e.message) || ''); return /failed to fetch|networkerror|load failed|sem_rede/i.test(m) ? 'sem sinal de internet' : /sem_permissao/.test(m) ? 'este acesso não vê os documentos do contrato 393' : X.erroTxt(e); }
  function mil(v) { return Number(v).toLocaleString('pt-BR'); }
  function kmTx(v) { return Number(v).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 3 }); }
  function num(n) { return ('000' + n).slice(-4); }
  function tipo() { return L.t.filter(function (t) { return t.k === tp; })[0]; }
  function cx() { return document.querySelector('.sup-p6-lv'); }
  function lista() {
    if (L || vai) return; vai = true; erro = ''; var g = ger;
    X.baixa(LISTA, 'lista das fotos').then(function (b) { var o = JSON.parse(new TextDecoder('utf-8').decode(b)); if (!o || !o.t || !o.t.length) throw new Error('a lista das fotos veio vazia'); if (g === ger) { L = o; if (kmT.trim()) irKm(true); } })
      .catch(function (e) { if (g === ger) erro = erTx(e); }).then(function () { if (g !== ger) return; vai = false; pinta(); });
  }
  // uma imagem do Drive (folha ou foto): fica na memória; as mais antigas saem
  function img(id, nome) {
    var z = IM[id]; if (z) return z; z = IM[id] = {}; var g = ger; ord.push(id);
    while (ord.length > 16) { var v = ord.shift(); if (IM[v] && IM[v].url) URL.revokeObjectURL(IM[v].url); delete IM[v]; }
    X.baixa(id, nome).then(function (b) { if (g === ger && IM[id] === z) z.url = URL.createObjectURL(new Blob([b], { type: 'image/jpeg' })); }).catch(function (e) { z.erro = erTx(e); }).then(function () { if (g === ger && IM[id] === z) pinta(); });
    return z;
  }
  function usa(id) { var i = ord.indexOf(id); if (i >= 0) { ord.splice(i, 1); ord.push(id); } }
  function falha(tx) { return '<p class="sup-falta" role="status">' + esc(tx) + '. <button type="button" class="btn small" data-s="p6-lvde-novo">Tentar de novo</button></p>'; }
  function rot(x) { return num(x[0]) + ' · km ' + kmTx(x[1]) + (x[2] ? ' ' + x[2] : ''); }
  function grande(t) {
    var x = t.l[ab], z = img(x[4], 'foto ' + num(x[0])); usa(x[4]);
    var b = function (d, tx, n) { return '<button type="button" class="btn small" data-s="p6-lvand" data-v="' + d + '"' + (n < 0 || n >= t.l.length ? ' disabled' : '') + '>' + tx + '</button>'; };
    return '<figure class="sup-p6-lva"><div>' + (z.url ? '<img src="' + z.url + '" alt="Foto ' + esc(rot(x)) + '">' : z.erro ? falha('Não deu para trazer a foto: ' + z.erro) : '<p role="status">Trazendo a foto…</p>') + '</div><figcaption><b>' + esc(rot(x)) + '</b> ' + (x[3] ? 'Situação em ' + L.ano + ': ' + esc(x[3].toLowerCase()) + '.' : '') + (x[5] ? ' Observação: ' + esc(x[5]) + '.' : '') + '</figcaption>' +
      '<div class="sup-ms-lb">' + b(-1, 'Anterior', ab - 1) + b(1, 'Próxima', ab + 1) + '<button type="button" class="btn small" data-s="p6-lvfecha">Fechar a foto</button></div></figure>';
  }
  function grade() {
    if (erro) return falha('Não deu para ler as fotos do levantamento: ' + erro);
    if (!L) { lista(); return '<p role="status">Lendo a lista das fotos…</p>'; }
    var t = tipo(), N = L.n, i0 = pg * N, l = t.l.slice(i0, i0 + N), z = img(t.s[pg], 'miniaturas'), ln = Math.ceil(l.length / L.c); usa(t.s[pg]);
    var h = ab >= 0 ? grande(t) : '';
    h += '<p class="sup-nota" role="status">' + mil(i0 + 1) + ' a ' + mil(i0 + l.length) + ' de ' + mil(t.l.length) + ' · km ' + kmTx(l[0][1]) + ' a ' + kmTx(l[l.length - 1][1]) + '</p>';
    if (z.erro) h += falha('Não deu para trazer as miniaturas: ' + z.erro);
    h += '<div class="sup-p6-lvf" aria-busy="' + !(z.url || z.erro) + '">' + l.map(function (x, k) {
      var c = k % L.c, r = Math.floor(k / L.c), st = z.url ? ' style="background-image:url(' + z.url + ');background-size:' + L.c * 100 + '% ' + ln * 100 + '%;background-position:' + (c * 100 / (L.c - 1)) + '% ' + (ln > 1 ? r * 100 / (ln - 1) : 0) + '%"' : '';
      return '<button type="button" data-s="p6-lvfoto" data-v="' + (i0 + k) + '" aria-label="Abrir a foto ' + esc(rot(x)) + '"' + (i0 + k === alvo || i0 + k === ab ? ' class="on" aria-current="true"' : '') + '><i' + st + '></i><small>' + esc(rot(x)) + '</small></button>';
    }).join('') + '</div>';
    return h + '<div class="sup-ms-lb"><button type="button" class="btn small" data-s="p6-lvpg" data-v="-1"' + (pg ? '' : ' disabled') + '>Fotos anteriores</button><button type="button" class="btn small" data-s="p6-lvpg" data-v="1"' + (pg < t.s.length - 1 ? '' : ' disabled') + '>Próximas fotos</button></div>';
  }
  function html() {
    var e = document.querySelector('.sup-p6-lv [data-p6="levkm"]'); if (e) kmT = e.value;
    return '<div class="sup-p6-lv"><div class="sup-p6-lvb"><div role="group" aria-label="Fotos de">' + [['pl', 'Placas'], ['pi', 'Pintura'], ['de', 'Defensas']].map(function (x) { return '<button type="button" class="btn small" data-s="p6-lvtp" data-v="' + x[0] + '" aria-pressed="' + (x[0] === tp) + '">' + x[1] + '</button>'; }).join('') +
      '</div><input type="text" inputmode="decimal" enterkeyhint="go" data-p6="levkm" placeholder="Ir para o km" aria-label="Ir para o km" value="' + esc(kmT) + '"></div><div class="sup-p6-lvg">' + grade() + '</div></div>';
  }
  // só a grade é refeita: o campo do km e a página ficam onde estão
  function pinta(foco) {
    var c = cx(); if (!c) return; var ae = document.activeElement, q = foco || (ae && c.contains(ae) && ae.getAttribute('data-s') ? '[data-s="' + ae.getAttribute('data-s') + '"]' + (ae.hasAttribute('data-v') ? '[data-v="' + ae.getAttribute('data-v') + '"]' : '') : '');
    [].forEach.call(c.querySelectorAll('[data-s="p6-lvtp"]'), function (b) { b.setAttribute('aria-pressed', b.getAttribute('data-v') === tp); });
    c.querySelector('.sup-p6-lvg').innerHTML = grade();
    var x = q && c.querySelector(q); if (x && x.disabled) x = c.querySelector('.sup-p6-lvg button:not([disabled])'); if (x && x !== document.activeElement) x.focus({ preventScroll: true });
  }
  function perto(v) { var l = tipo().l, m = 0; l.forEach(function (x, i) { if (Math.abs(x[1] - v) < Math.abs(l[m][1] - v) - 1e-9) m = i; }); return m; }
  function irKm(diz) {   // a foto mais perto do km escrito, no tipo escolhido
    var v = kmT.trim() ? X.kmN(kmT) : null; if (v == null || isNaN(v)) { if (kmT.trim() && diz) X.toast('Escreva só o km, por exemplo 353,45.', 4000); return false; }
    if (!L) return false; ab = -1; alvo = perto(v); pg = Math.floor(alvo / L.n); var d = tipo().l[alvo][1]; if (diz && Math.abs(d - v) > 1) X.toast('A foto de ' + NOMES[tp][0] + ' mais perto do km ' + kmTx(v) + ' é a do km ' + kmTx(d) + '.', 5000); return true;
  }
  function mostra(q) { var x = cx(); x = x && x.querySelector(q); if (x && x.scrollIntoView) x.scrollIntoView({ block: 'nearest' }); }
  function acao(a, v) {
    clearTimeout(tm); var e = document.querySelector('.sup-p6-lv [data-p6="levkm"]'); if (e) kmT = e.value;
    if (a === 'p6-lvde-novo') { erro = ''; Object.keys(IM).forEach(function (k) { if (IM[k].erro) { delete IM[k]; ord.splice(ord.indexOf(k), 1); } }); return pinta('[data-s="p6-lvtp"][aria-pressed="true"]'); }
    if (a === 'p6-lvtp') { tp = v; pg = 0; ab = alvo = -1; irKm(false); return pinta('[data-s="p6-lvtp"][data-v="' + v + '"]'); }
    if (!L) return;
    if (a === 'p6-lvpg') { pg = Math.max(0, Math.min(tipo().s.length - 1, pg + Number(v))); ab = alvo = -1; pinta('[data-s="p6-lvpg"][data-v="' + v + '"]'); return mostra('.sup-p6-lvb'); }
    if (a === 'p6-lvfoto') { ab = Number(v); alvo = -1; pinta('[data-s="p6-lvfecha"]'); return mostra('.sup-p6-lva'); }
    if (a === 'p6-lvand') { var n = ab + Number(v); if (n < 0 || n >= tipo().l.length) return; ab = n; pg = Math.floor(n / L.n); return pinta('[data-s="p6-lvand"][data-v="' + v + '"]'); }
    if (a === 'p6-lvfecha') { var f = ab; ab = -1; pinta('[data-s="p6-lvfoto"][data-v="' + f + '"]'); return mostra('[data-s="p6-lvfoto"][data-v="' + f + '"]'); }
  }
  // o campo muda ao sair dele: espera um instante, para um toque em "Pintura" logo depois não se perder
  function campo(t) { kmT = t.value; clearTimeout(tm); tm = setTimeout(function () { if (irKm(true) || !kmT.trim()) { pinta(); mostra('.on'); } }, 220); }
  return { html: html, acao: acao, campo: campo, sai: function () { ger++; clearTimeout(tm); Object.keys(IM).forEach(function (k) { if (IM[k].url) URL.revokeObjectURL(IM[k].url); }); IM = {}; ord = []; L = null; vai = false; erro = kmT = ''; tp = 'pl'; pg = 0; ab = alvo = -1; } };
};
