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
  var L = null, erro = '', vai = false, tp = 'pl', pg = 0, alvo = -1, ab = -1, kmT = '', IM = {}, ord = [], ger = 0, tm = 0, LP = null;
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function erTx(e) { var m = String((e && e.message) || ''); return /failed to fetch|networkerror|load failed|sem_rede/i.test(m) ? 'sem sinal de internet' : /sem_permissao/.test(m) ? 'este acesso não vê os documentos do contrato 393' : X.erroTxt(e); }
  function mil(v) { return Number(v).toLocaleString('pt-BR'); }
  function kmTx(v) { return Number(v).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 3 }); }
  function num(n) { return ('000' + n).slice(-4); }
  function tipo() { return L.t.filter(function (t) { return t.k === tp; })[0]; }
  function cx() { return document.querySelector('.sup-p6-lv'); }
  function pede() {   // a lista das fotos, baixada uma vez só (v461: o levantamento novo também usa)
    if (!LP) { var p = LP = X.baixa(LISTA, 'lista das fotos').then(function (b) { var o = JSON.parse(new TextDecoder('utf-8').decode(b)); if (!o || !o.t || !o.t.length) throw new Error('a lista das fotos veio vazia'); return o; }); p.catch(function () { if (LP === p) LP = null; }); }
    return LP;
  }
  function lista() {
    if (L || vai) return; vai = true; erro = ''; var g = ger;
    pede().then(function (o) { if (g === ger) { L = o; if (kmT.trim()) irKm(true); } })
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
  return { html: html, acao: acao, campo: campo, pede: pede, sai: function () { ger++; LP = null; clearTimeout(tm); Object.keys(IM).forEach(function (k) { if (IM[k].url) URL.revokeObjectURL(IM[k].url); }); IM = {}; ord = []; L = null; vai = false; erro = kmT = ''; tp = 'pl'; pg = 0; ab = alvo = -1; } };
};

/* v461 (24/12/2026, prancha P06 · Levantamento novo · 4): o levantamento novo no computador: o andamento por trecho do SNV, 2023 e agora
   lado a lado, o Excel, encerrar e reabrir. Só lê o banco (sup_lev) e o Drive; o que grava é encerrar e reabrir.
   Uso: window.SupP06Novo(X), X = { baixa, pede() -> a lista de 2023, ler(lev, desde), fechar(lev, reabrir), podeAbrir(), SNV: [[trecho, km, km]…] na régua da lista,
     planilha() -> Planilha, salvar(nome, blob, aviso), mudou(foco) -> reler os levantamentos, erroTxt, toast, kmN, dBr }.
   html(z, topo, pe, outro): z = { lev, cab, conta }; topo(conta) = o cabeçalho com os números; pe = o que vem depois dos botões; outro = há outro aberto. */
window.SupP06Novo = function (X) {
  'use strict';
  var N = 8, UM = { pl: 'Placa', pi: 'Pintura', de: 'Defensa' }, SIT = { ad: 'adequada', 'in': 'inadequada', fo: 'não está mais lá' };
  var D = {}, L = null, IX = {}, Z = null, cmp = false, fil = '', pg = 0, ab = '', alvo = '', kmT = '', conf = false, grav = false, xls = false, IM = {}, ord = [], fila = [], indo = 0, ger = 0, tm = 0;
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function mil(v) { return Number(v).toLocaleString('pt-BR'); }
  function kmTx(v) { return Number(v).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 3 }); }
  function num(n) { return ('000' + n).slice(-4); }
  function p2(v) { return ('0' + v).slice(-2); }
  function quando(em, h) { var d = new Date(em); return isNaN(d) ? '' : p2(d.getDate()) + '/' + p2(d.getMonth() + 1) + '/' + d.getFullYear() + (h ? ' ' + p2(d.getHours()) + ':' + p2(d.getMinutes()) : ''); }
  function erTx(e) { var m = String((e && (e.code === 'P0001' ? e.message : e.message || e.code)) || ''); return /failed to fetch|networkerror|load failed|sem_rede/i.test(m) ? 'sem sinal de internet' : /ja_aberto/.test(m) ? 'há outro levantamento em andamento' : /nao_existe/.test(m) ? 'ele não está mais no banco' : /sem_permissao/.test(m) ? 'o seu acesso não permite' : X.erroTxt(e); }
  function tipos() { return ['pl', 'de', 'pi'].filter(function (k) { return (Z.z.cab.tipos || []).indexOf(k) >= 0; }); }
  function lista(k) { return (L.t.filter(function (t) { return t.k === k; })[0] || { l: [], s: [] }); }

  // ---- os dados: a lista de 2023 e as vistas deste levantamento (depois da primeira leitura, só o que mudou)
  function dados() { return D[Z.z.lev] || (D[Z.z.lev] = { it: {}, st: '', erro: '', agora: null, r: null, em: 0 }); }
  function velho(o) { return o.st === 'ok' && Date.now() - o.em > 180000; }   // lida há mais de 3 minutos
  function le() {
    var o = dados(), lev = Z.z.lev, g = ger; if (o.st === 'lendo') return o.p; o.st = 'lendo'; o.erro = ''; var n = o.n = (o.n || 0) + 1;   // vale a última leitura pedida
    return o.p = Promise.all([L || X.pede(), X.ler(lev, o.agora)]).then(function (r) {
      if (g !== ger || o.n !== n) return; if (!r[1] || !r[1].cab) throw new Error('nao_existe');
      if (!L) { L = r[0]; L.t.forEach(function (t) { var m = IX[t.k] = {}; t.l.forEach(function (x, i) { m[num(x[0])] = i; }); }); }
      var ha = {}; (r[1].ids || []).forEach(function (i) { ha[i] = 1; }); (r[1].itens || []).forEach(function (x) { o.it[x.id] = x; });
      Object.keys(o.it).forEach(function (i) { if (!ha[i]) delete o.it[i]; }); o.agora = r[1].agora; o.r = null; o.em = Date.now(); o.st = 'ok'; if (Z && Z.z.lev === lev) { Z.z.cab = r[1].cab; sentido(); }
    }).catch(function (e) { if (g === ger && o.n === n) { o.st = 'erro'; o.erro = erTx(e); } }).then(function () { if (g === ger && o.n === n && Z && Z.z.lev === lev) pinta(); });
  }
  // as vistas em ordem de km, com a linha da lista de 2023 (x) quando há
  function vistas() {
    var o = dados(); if (o.r) return o.r;
    return o.r = Object.keys(o.it).map(function (id) {
      var y = o.it[id], d = y.d || {}, nova = id.slice(0, 2) === 'n-', t = nova ? d.t : id.slice(0, 2), i = nova ? -1 : (IX[t] || {})[id.slice(3)], x = i >= 0 ? lista(t).l[i] : null;
      return { id: id, t: t, d: d, por: y.por || '', nova: nova, x: x, i: i, km: x ? x[1] : Number(d.km), lado: x ? x[2] : d.lado || '' };
    }).filter(function (v) { return v.nova || v.x; }).sort(function (a, b) { return a.km - b.km || (a.id < b.id ? -1 : 1); });
  }
  function conta() { var c = {}; vistas().forEach(function (v) { var k = v.nova ? 'nova' : v.t + '-' + v.d.sit; c[k] = (c[k] || 0) + 1; if (v.nova && v.d.sit === 'in') c['nova-in'] = (c['nova-in'] || 0) + 1; }); return c; }
  function aberta() { var l = filtra(fil), i; for (i = 0; ab && i < l.length; i++) if (l[i].id === ab) return i; return -1; }
  function filtra(f) { return vistas().filter(function (v) { return !f || (f === 'nova' ? v.nova : v.d.sit === f); }); }
  function trecho(km) { var S = X.SNV, i; for (i = 0; i < S.length; i++) if (km >= S[i][1] - 1e-9 && km < S[i][2] - 1e-9) return i; return km < S[0][1] ? 0 : S.length - 1; }
  function porTrecho() {
    var T = X.SNV.map(function (s) { return { s: s, n: 0, v: 0, 'in': 0, fo: 0, nova: 0 }; });
    tipos().forEach(function (k) { lista(k).l.forEach(function (x) { T[trecho(x[1])].n++; }); });
    vistas().forEach(function (v) { var o = T[trecho(v.km)]; if (v.nova) o.nova++; else { o.v++; if (v.d.sit !== 'ad') o[v.d.sit]++; } });
    return T.filter(function (o) { return o.n || o.nova; });
  }

  // ---- as imagens: 3 de cada vez; as mais antigas saem da memória
  function img(id, nome) {
    var z = IM[id]; if (z) { var i = ord.indexOf(id); if (i >= 0) { ord.splice(i, 1); ord.push(id); } return z; }
    z = IM[id] = { nome: nome }; ord.push(id); fila.push(id);
    while (ord.length > 48) { var v = ord.shift(); if (IM[v] && IM[v].url) URL.revokeObjectURL(IM[v].url); delete IM[v]; }
    puxa(); return z;
  }
  function puxa() {
    while (indo < 3 && fila.length) (function (id) {
      var z = IM[id], g = ger; if (!z) return; indo++; z.indo = true;
      X.baixa(id, z.nome).then(function (b) { if (g === ger && IM[id] === z) z.url = URL.createObjectURL(new Blob([b], { type: 'image/jpeg' })); }).catch(function (e) { z.erro = erTx(e); })
        .then(function () { if (g !== ger) return; indo--; puxa(); if (IM[id] === z) chegou(id, z); });
    })(fila.shift());
  }
  // a foto que chegou entra só no quadro dela: o resto da lista fica parado, e o toque dado nessa hora não se perde
  function chegou(id, z) {
    var c = cx(), g = c && c.querySelector('.sup-p6-nlg'); if (!g) return; if (z.erro) return grade();
    [].forEach.call(g.querySelectorAll('[data-im="' + id + '"]'), function (e) { var v = vistas().filter(function (x) { return x.id === e.getAttribute('data-id'); })[0], q = e.getAttribute('data-q'); if (v) e.innerHTML = q === 'n' ? agora(v) : antes(v, q === 'i'); });
  }
  function quadro(v, q) { var id = q === 'n' ? v.d.foto : v.nova ? '' : q === 'i' ? v.x[4] : lista(v.t).s[Math.floor(v.i / L.n)]; return '<span class="q" data-q="' + q + '" data-id="' + esc(v.id) + '" data-im="' + esc(id || '') + '">' + (q === 'n' ? agora(v) : antes(v, q === 'i')) + '</span>'; }
  function larga() { fila.forEach(function (id) { delete IM[id]; ord.splice(ord.indexOf(id), 1); }); fila = []; }   // mudou de página: o que nem começou a vir não vem mais

  function rot(v) { return (v.nova ? UM[v.t] + ' nova' : num(v.x[0])) + ' · km ' + kmTx(v.km) + (v.lado ? ' ' + v.lado : ''); }
  function selo(v) { var s = { ad: 'ok', 'in': 'al', fo: 'al' }[v.d.sit]; return (v.nova ? '<span class="sup-sel az">nova</span> ' : '') + (v.nova && v.d.sit === 'ad' ? '' : '<span class="sup-sel ' + (s === 'al' ? 'lar' : 'ok') + '">' + SIT[v.d.sit] + '</span>'); }
  function texto(v) {
    var a = []; if (v.nova) a.push((v.d.tp ? v.d.tp + '. ' : '') + 'Não está na lista de ' + L.ano + '.');
    if ((v.d.mot || []).length) a.push(v.d.mot.join(', ') + '.'); if (v.d.obs) a.push(v.d.obs.replace(/\.?$/, '.')); if (v.d.retro) a.push('Retrorrefletância: ' + v.d.retro + '.');
    return a.join(' ');
  }
  function quem(v) { return (v.d.sit === 'fo' ? 'Marcada' : 'Fotografada') + (v.por ? ' por ' + v.por : '') + ' em ' + quando(v.d.em); }
  function vazia(t) { return '<span class="sup-p6-nlz">' + t + '</span>'; }
  function antes(v, inteira) {   // na lista, a miniatura (já vem numa folha com outras 23); aberta, a foto inteira
    if (v.nova) return vazia('não havia'); var alt = 'Em ' + L.ano + ', ' + rot(v), z;
    if (inteira) { z = img(v.x[4], 'foto ' + num(v.x[0])); return z.url ? '<img src="' + z.url + '" alt="' + esc(alt) + '">' : vazia(z.erro ? 'não veio' : 'trazendo…'); }
    var t = lista(v.t), f = Math.floor(v.i / L.n), k = v.i % L.n, q = Math.min(L.n, t.l.length - f * L.n), ln = Math.ceil(q / L.c), c = k % L.c, r = Math.floor(k / L.c); z = img(t.s[f], 'miniaturas');
    return z.url ? '<i role="img" aria-label="' + esc(alt) + '" style="background-image:url(' + z.url + ');background-size:' + L.c * 100 + '% ' + ln * 100 + '%;background-position:' + (c * 100 / (L.c - 1)) + '% ' + (ln > 1 ? r * 100 / (ln - 1) : 0) + '%"></i>' : vazia(z.erro ? 'não veio' : 'trazendo…');
  }
  function agora(v) { if (v.d.sit === 'fo') return vazia('não está mais lá'); if (!v.d.foto) return vazia('sem foto'); var z = img(v.d.foto, v.d.nome || 'foto'); return z.url ? '<img src="' + z.url + '" alt="' + esc('Agora, ' + rot(v)) + '">' : vazia(z.erro ? 'não veio' : 'trazendo…'); }

  // ---- lado a lado
  function gradeHtml() {
    var l = filtra(fil); if (!l.length) return '<p class="sup-nota" role="status">' + ({ '': 'Nenhuma foto subiu ainda.', 'in': 'Nenhuma inadequada até agora.', fo: 'Nenhuma sumiu até agora.', nova: 'Nenhuma fora da lista até agora.' })[fil] + '</p>';
    pg = Math.max(0, Math.min(pg, Math.ceil(l.length / N) - 1)); var i0 = pg * N, p = l.slice(i0, i0 + N), h = '';
    var ia = aberta(); if (ia >= 0) {
      var a = l[ia], b = function (d, tx) { return '<button type="button" class="btn small" data-s="p6-nland" data-v="' + d + '"' + (l[ia + d] ? '' : ' disabled') + '>' + tx + '</button>'; };
      h += '<figure class="sup-p6-nla"><div class="par"><div>' + quadro(a, 'i') + '<small>' + L.ano + '</small></div><div>' + quadro(a, 'n') + '<small>Agora</small></div></div><figcaption><b>' + esc(rot(a)) + '</b> ' + selo(a) + ' ' + esc(texto(a)) + ' <span class="sup-nota">' + esc(quem(a)) + '.</span></figcaption><div class="sup-ms-lb">' + b(-1, 'Anterior') + b(1, 'Próxima') + '<button type="button" class="btn small" data-s="p6-nlfecha">Fechar as fotos</button></div></figure>';
    }
    h += p.map(function (v, k) {
      var tx = texto(v);
      return '<div class="sup-p6-nll' + (v.id === alvo ? ' on' : '') + '" data-id="' + esc(v.id) + '"><button type="button" class="par" data-s="p6-nlfoto" data-v="' + (i0 + k) + '" aria-label="Abrir as fotos: ' + esc(rot(v)) + '"><span>' + quadro(v, 'a') + '<small>' + L.ano + '</small></span><span>' + quadro(v, 'n') + '<small>Agora</small></span></button><div class="tx"><b>' + esc(rot(v)) + '</b>' + (tx ? '<p>' + esc(tx) + '</p>' : '') + '<p>' + selo(v) + '</p><small>' + esc(quem(v)) + '</small></div></div>';
    }).join('');
    if (Object.keys(IM).some(function (k) { return IM[k].erro; })) h += '<p class="sup-falta" role="status">Alguma foto não veio do Drive. <button type="button" class="btn small" data-s="p6-nlimg">Tentar de novo</button></p>';
    if (l.length > N) h += '<div class="sup-ms-lb"><button type="button" class="btn small" data-s="p6-nlpg" data-v="-1"' + (pg ? '' : ' disabled') + '>Anteriores</button><button type="button" class="btn small" data-s="p6-nlpg" data-v="1"' + (i0 + N < l.length ? '' : ' disabled') + '>Próximas</button><span class="sup-nota" role="status">' + mil(i0 + 1) + ' a ' + mil(i0 + p.length) + ' de ' + mil(l.length) + '</span></div>';
    return h;
  }
  function cmpHtml() {
    var c = function (f, t) { return '<button type="button" class="btn small" data-s="p6-nlfil" data-v="' + f + '" aria-pressed="' + (f === fil) + '">' + t + (f ? ' · ' + mil(filtra(f).length) : '') + '</button>'; }, a = String(Z.z.cab.inicio || '').slice(0, 4);
    return '<p class="sup-p6-lt"><b>' + L.ano + ' e ' + (a === String(L.ano) ? 'agora' : esc(a)) + ', lado a lado</b> <button type="button" class="sup-lnk" data-s="p6-nlvolta">Voltar ao andamento</button></p>' +
      '<div class="sup-p6-lvb"><div role="group" aria-label="Mostrar">' + c('', 'Todas') + c('in', 'Inadequadas') + c('fo', 'Não estão mais lá') + c('nova', 'Novas') + '</div><input type="text" inputmode="decimal" enterkeyhint="go" data-p6="nlkm" placeholder="Ir para o km" aria-label="Ir para o km" value="' + esc(kmT) + '"></div><div class="sup-p6-nlg">' + gradeHtml() + '</div>';
  }

  // ---- o andamento
  function tabela() {
    var tr = porTrecho().map(function (o) {
      var f = o.n - o.v, g = function (n) { return o.v || n ? mil(n) : '—'; };
      return '<tr><th scope="row">' + o.s[0] + '</th><td>' + String(o.s[1]).replace('.', ',') + ' a ' + String(o.s[2]).replace('.', ',') + '</td><td class="n">' + mil(o.n) + '</td><td class="n">' + mil(o.v) + '</td><td class="n">' + (!o.n ? '—' : f ? '<b>' + mil(f) + '</b>' : '<b class="ok">pronto</b>') + '</td><td class="n">' + g(o['in']) + '</td><td class="n">' + g(o.fo) + '</td><td class="n">' + g(o.nova) + '</td></tr>';
    }).join('');
    return '<div class="sup-p6-nlt" tabindex="0" role="region" aria-label="Andamento por trecho"><table><thead><tr><th scope="col">Trecho</th><th scope="col">km</th><th scope="col" class="n">Na lista</th><th scope="col" class="n">Vistas</th><th scope="col" class="n">Faltam</th><th scope="col" class="n">Inadeq.</th><th scope="col" class="n">Sumiram</th><th scope="col" class="n">Novas</th></tr></thead><tbody>' + tr + '</tbody></table></div>';
  }
  function dentro() {
    var o = dados(), fim = Z.z.cab.fim, pode = X.podeAbrir(), dis = grav ? ' disabled' : '';
    if (!o.st || velho(o)) le();
    var tem = !!L && !!o.agora;   // já leu uma vez: a releitura não apaga o que está na tela
    if (cmp && tem) return cmpHtml();
    var h = Z.topo(tem ? conta() : Z.z.conta || {});
    if (o.st === 'erro') h += '<p class="sup-falta sup-imp" role="alert">Não deu para ler o levantamento: ' + esc(o.erro) + '. <button type="button" class="btn small" data-s="p6-nlrele">Tentar de novo</button></p>';
    if (tem) h += tabela(); else if (o.st !== 'erro') h += '<p role="status">Lendo as vistas por trecho…</p>';
    if (conf) {
      var q = 0; if (tem) porTrecho().forEach(function (x) { q += x.n - x.v; });
      return h + '<div class="sup-ms-lcx sup-p6-nlc"><p><b>' + (fim ? 'Reabrir' : 'Encerrar') + ' "' + esc(Z.z.cab.nome) + '"?</b> ' + (fim ? 'Ele volta a aparecer no celular, no botão Foto. Enquanto estiver aberto, os relatórios do P06 deixam de citá-lo.' : (q ? 'Ainda ' + (q === 1 ? 'falta 1' : 'faltam ' + mil(q)) + ' da lista. ' : '') + 'Ninguém fotografa mais nele. As fotos tiradas antes, que ainda esperam sinal num celular, sobem mesmo assim. Dá para reabrir depois.') + '</p><div class="sup-ms-lb"><button type="button" class="btn primary" data-s="p6-nlfim"' + dis + '>' + (grav ? 'Gravando…' : fim ? 'Reabrir' : 'Encerrar') + '</button><button type="button" class="btn" data-s="p6-nlnao"' + dis + '>Cancelar</button></div></div>';
    }
    return h + '<div class="sup-ms-lb">' + (tem ? '<button type="button" class="btn small" data-s="p6-nlver">Ver as fotos</button><button type="button" class="btn small" data-s="p6-nlxls"' + (xls ? ' disabled' : '') + '>' + (xls ? 'Montando o Excel…' : 'Baixar Excel') + '</button>' : '') +
      (pode && tem && !(fim && Z.outro) ? '<button type="button" class="btn small" data-s="p6-nlconf">' + (fim ? 'Reabrir' : 'Encerrar o levantamento') + '</button>' : '') + '<button type="button" class="btn small" data-s="p6-nlrele">' + (tem && o.st === 'lendo' ? 'Atualizando…' : 'Atualizar') + '</button></div>' + Z.pe;
  }
  // a pergunta aberta não troca de sentido: se outra pessoa já encerrou ou reabriu, ela se fecha e avisa
  function sentido() { if (!conf || grav || (conf === 're') === !!Z.z.cab.fim) return; conf = false; X.toast('Outra pessoa já ' + (Z.z.cab.fim ? 'encerrou' : 'reabriu') + ' este levantamento.', 6000); }
  function html(z, topo, pe, outro) {
    if (!Z || Z.z.lev !== z.lev) { cmp = conf = false; fil = alvo = kmT = ''; pg = 0; ab = ''; }
    Z = { z: z, topo: topo, pe: pe || '', outro: !!outro }; sentido(); km(); return '<div class="sup-p6-nv sup-p6-nl">' + dentro() + '</div>';
  }
  function cx() { return document.querySelector('.sup-p6-nl'); }
  function km() { var e = document.querySelector('.sup-p6-nl [data-p6="nlkm"]'); if (e) kmT = e.value; }
  function guardaFoco(c) { var ae = document.activeElement; return ae && c.contains(ae) && ae.getAttribute('data-s') ? '[data-s="' + ae.getAttribute('data-s') + '"]' + (ae.hasAttribute('data-v') ? '[data-v="' + ae.getAttribute('data-v') + '"]' : '') : ''; }
  function volta(c, q) { var x = q && c.querySelector(q); if (x && x.disabled) x = c.querySelector('.sup-p6-nlg button:not([disabled]),button:not([disabled])'); if (x && x !== document.activeElement) x.focus({ preventScroll: true }); }
  function pinta(foco) { var c = cx(); if (!c || !Z) return; var q = foco || guardaFoco(c), ae = document.activeElement, no = !foco && ae && ae.getAttribute('data-p6') === 'nlkm', cur = no ? [ae.selectionStart, ae.selectionEnd] : null; km(); c.innerHTML = dentro(); volta(c, no ? '[data-p6="nlkm"]' : q); if (no) { ae = c.querySelector('[data-p6="nlkm"]'); if (ae) ae.setSelectionRange(cur[0], cur[1]); } }
  function grade() { var c = cx(), g = c && c.querySelector('.sup-p6-nlg'); if (!g) return; var q = g.contains(document.activeElement) ? guardaFoco(c) : ''; g.innerHTML = gradeHtml(); volta(c, q); }   // chegou uma foto: só a grade; o campo do km fica como está
  function mostra(q) { var c = cx(), x = c && (q ? c.querySelector(q) : c); if (x && x.scrollIntoView) x.scrollIntoView({ block: 'nearest' }); }

  function irKm() {
    var v = kmT.trim() ? X.kmN(kmT) : null, l = filtra(fil), m = 0; if (v == null || isNaN(v)) { if (kmT.trim()) X.toast('Escreva só o km, por exemplo 353,45.', 4000); alvo = ''; return; }
    if (!l.length) return X.toast('Não há nenhuma nesta lista.', 4000);
    l.forEach(function (x, i) { if (Math.abs(x.km - v) < Math.abs(l[m].km - v) - 1e-9) m = i; }); larga(); ab = ''; alvo = l[m].id; pg = Math.floor(m / N);
    if (Math.abs(l[m].km - v) > 1) X.toast('A mais perto do km ' + kmTx(v) + ' é a do km ' + kmTx(l[m].km) + '.', 5000);
  }
  function campo(t) { kmT = t.value; clearTimeout(tm); tm = setTimeout(function () { if (!cmp || !L) return; irKm(); grade(); mostra('.on'); }, 220); }   // espera um instante, para o toque num filtro logo depois não se perder

  // ---- o Excel: a lista inteira, com o que falta ver, e o andamento
  function excel() {
    xls = true; var g = ger, z = Z.z, o = dados(), jl = le(); pinta('[data-s="p6-nlrele"]');   // lê de novo antes: a planilha diz a hora em que saiu
    Promise.all([X.planilha(), jl]).then(function (r) {
      var P = r[0]; if (g !== ger || !Z || Z.z.lev !== z.lev) return; if (o.st === 'erro' || !o.agora) throw new Error(o.erro || 'não deu para ler o levantamento agora'); var E = P.E, c = function (v) { return v === '' || v == null ? { v: '', e: E.txt } : { v: v, e: E.txt }; }, m = function (v) { return { v: v == null ? '' : v, e: E.centro }; }, cb = function (l) { return l.map(function (t) { return { v: t, e: E.cab }; }); }, nome = z.cab.nome, V = {}, ln = [], tq = quando(new Date().toISOString(), true);
      vistas().forEach(function (v) { V[v.id] = v; });
      var li = function (t, n, km, lado, s23, o23, v) { var d = v ? v.d : {}, tem = typeof d.lat === 'number' && typeof d.lng === 'number'; return [m(n), c(UM[t]), m('230BPA' + X.SNV[trecho(km)][0]), { v: km, e: E.qtd }, m(lado), m(tem ? d.lat.toFixed(6).replace('.', ',') : ''), m(tem ? d.lng.toFixed(6).replace('.', ',') : ''), c(s23), c(o23), c(v ? (v.nova ? 'nova, ' : '') + SIT[d.sit] : 'falta ver'), c((d.mot || []).join(', ')), c(d.retro), c([d.tp, d.obs].filter(Boolean).join('. ')), m(v ? quando(d.em, true) : ''), c(v ? v.por : ''), c(d.nome)]; };
      tipos().forEach(function (k) {
        var a = lista(k).l.map(function (x) { return [x[1], li(k, num(x[0]), x[1], x[2], x[3] === 'Inesistente' ? 'Inexistente' : x[3], x[5], V[k + '-' + num(x[0])])]; });
        vistas().forEach(function (v) { if (v.nova && v.t === k) a.push([v.km, li(k, 'nova', v.km, v.lado, '', '', v)]); }); a.sort(function (p, q) { return p[0] - q[0]; }).forEach(function (x) { ln.push(x[1]); });
      });
      var cab = ['Número', 'Tipo', 'Trecho', 'km (SNV abr./23)', 'Lado', 'Latitude', 'Longitude', 'Em ' + L.ano, 'Observação de ' + L.ano, 'Agora', 'O que tem de errado', 'Retrorrefletância', 'Observação', 'Vista em', 'Por quem', 'Arquivo da foto no Drive'];
      var sub = (z.cab.fim ? 'Encerrado em ' + quando(z.cab.fim) : 'Em andamento') + ', começou em ' + X.dBr(String(z.cab.inicio).slice(0, 10)) + ' · planilha de ' + tq, tt = { n: 0, v: 0, 'in': 0, fo: 0, nova: 0 };
      var and = porTrecho().map(function (o) { ['n', 'v', 'in', 'fo', 'nova'].forEach(function (k) { tt[k] += o[k]; }); return [m('230BPA' + o.s[0]), m(kmTx(o.s[1]) + ' a ' + kmTx(o.s[2])), m(o.n), m(o.v), m(o.n - o.v), m(o['in']), m(o.fo), m(o.nova)]; });
      and.push(['Total', '', tt.n, tt.v, tt.n - tt.v, tt['in'], tt.fo, tt.nova].map(function (v, i) { return { v: v, e: i ? E.sCentro : E.sTxt }; }));
      var B = P.xlsx([{ nome: 'Levantamento', cols: [10, 10, 14, 14, 7, 12, 12, 12, 24, 22, 26, 16, 36, 17, 24, 44], paisagem: true, filtro: 'A4:P' + (4 + ln.length), linhas: [[{ v: nome + ' · sinalização da BR-230/PA', e: E.titulo }], [{ v: sub, e: E.sub }], [], cb(cab)].concat(ln) },
        { nome: 'Andamento por trecho', cols: [14, 20, 10, 10, 10, 12, 18, 10], linhas: [[{ v: nome + ' · andamento por trecho', e: E.titulo }], [{ v: sub, e: E.sub }], [], cb(['Trecho', 'km (SNV abr./23)', 'Na lista', 'Vistas', 'Faltam', 'Inadequadas', 'Não estão mais lá', 'Novas'])].concat(and) }]);
      X.salvar(nome.replace(/[\\\/:*?"<>|]+/g, '-') + ' - BR-230.xlsx', B, 'Excel salvo: ' + nome);
    }).catch(function (e) { if (g === ger) X.toast('Não deu para montar o Excel: ' + erTx(e) + '.', 6000); }).then(function () { if (g !== ger) return; xls = false; pinta(); });
  }
  function encerra() {
    var z = Z.z, re = conf === 're', g = ger; if (grav || !conf) return; grav = true; pinta();
    X.fechar(z.lev, re).then(function (r) { if (g !== ger) return; if (r && r.cab) z.cab = r.cab; X.toast(z.cab.nome + (re ? ' foi reaberto.' : ' foi encerrado.'), 5000); }, function (e) { if (g === ger) X.toast('Não deu para ' + (re ? 'reabrir' : 'encerrar') + ': ' + erTx(e) + '.', 6000); })
      .then(function () { if (g !== ger) return; grav = conf = false; if (D[z.lev]) D[z.lev].st = ''; X.mudou('[data-s="p6-nlconf"]'); });
  }
  function acao(a, v) {
    if (!Z) return; clearTimeout(tm); km(); var o = dados();
    if (a === 'p6-nlrele') { if (o.st !== 'lendo') { le(); X.mudou('[data-s="p6-nlrele"]'); } return; }
    if (grav) return;
    if (a === 'p6-nlconf') { conf = Z.z.cab.fim ? 're' : 'enc'; le(); pinta('[data-s="p6-nlnao"]'); return mostra('.sup-p6-nlc'); }
    if (a === 'p6-nlnao') { conf = false; return pinta('[data-s="p6-nlconf"]'); }
    if (a === 'p6-nlfim') return encerra();
    if (!L || !o.agora) return;
    if (a === 'p6-nlxls') { if (!xls) excel(); return; }
    if (a === 'p6-nlver') { cmp = true; conf = false; X.redesenha('.sup-p6-nl [data-s="p6-nlfil"][aria-pressed="true"]'); return; }
    if (a === 'p6-nlvolta') { cmp = false; larga(); X.redesenha('.sup-p6-nl [data-s="p6-nlver"]'); return; }
    if (a === 'p6-nlfil') { larga(); fil = v; pg = 0; ab = ''; alvo = ''; return pinta('[data-s="p6-nlfil"][data-v="' + v + '"]'); }
    if (a === 'p6-nlpg') { larga(); pg += Number(v); ab = ''; alvo = ''; pinta('[data-s="p6-nlpg"][data-v="' + v + '"]'); return mostra('.sup-p6-lvb'); }
    if (a === 'p6-nlfoto') { ab = (filtra(fil)[Number(v)] || {}).id || ''; alvo = ''; pinta('[data-s="p6-nlfecha"]'); return mostra('.sup-p6-nla'); }
    if (a === 'p6-nland') { var q = aberta() + Number(v), w = filtra(fil)[q]; if (!w) return; ab = w.id; pg = Math.floor(q / N); return pinta('[data-s="p6-nland"][data-v="' + v + '"]'); }
    if (a === 'p6-nlfecha') { var f = aberta(); ab = ''; if (f >= 0) pg = Math.floor(f / N); pinta('[data-s="p6-nlfoto"][data-v="' + f + '"]'); return mostra('[data-s="p6-nlfoto"][data-v="' + f + '"]'); }
    if (a === 'p6-nlimg') { Object.keys(IM).forEach(function (k) { if (IM[k].erro) { delete IM[k]; ord.splice(ord.indexOf(k), 1); } }); return pinta('[data-s="p6-nlfil"][aria-pressed="true"]'); }
  }
  return { html: html, acao: acao, campo: campo, cmp: function () { return cmp; }, sai: function () { ger++; clearTimeout(tm); Object.keys(IM).forEach(function (k) { if (IM[k].url) URL.revokeObjectURL(IM[k].url); }); IM = {}; ord = []; fila = []; indo = 0; D = {}; L = Z = null; IX = {}; cmp = conf = grav = xls = false; fil = alvo = kmT = ''; pg = 0; ab = ''; } };
};
