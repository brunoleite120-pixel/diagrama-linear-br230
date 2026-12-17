/*
 * v415 (Campo 2A e 2B, pranchas aprovadas em 15/12/2026 no canvas "Croqui das fotos"): onde foi tirada cada foto da não
 * conformidade da OAE (424 e OAEs sem Proarte). O lugar fica na própria NC, em sv.lug = { <id da foto>: { vista, el, vao, x, y, ang } },
 * e vai junto no Salvar ou no Enviar para aprovação, como as fotos. O número da figura é a ordem da foto na NC (sv.fotos).
 *  - 2A: na tela "Foto com carimbo", logo depois da foto da NC, o cartão "Onde foi esta foto?" (cartaoFoto);
 *  - 2B: no cartão da NC, as fotos com o número e o croqui "Onde fica cada foto" (o .ncq que o app desenha e monta() preenche);
 *  - o croqui das fotos de todas as NCs da OAE (janela), com "Baixar o croqui das fotos" (PDF).
 * O desenho é o da Supervisão › OAEs (SupOaes.croquiCampo, sup-oaes.js); sem o cadastro da OAE no site, o croqui simples pelas medidas.
 * v416 (prancha 3A): o número fica exatamente no toque (até fora da ponte), arrasta-se com a lupa e a bolinha da ponta gira a seta em
 * qualquer ângulo (o motor do arrasto fica em sup-oaes.js e avisa pelo evento "cq-arrasta"); pelo teclado, setas e [ ]. As marcações
 * antigas continuam no meio da parte até alguém arrastar.
 */
(function () {
  'use strict';
  var A = null;                // o app (init): esc, acha, pode, muda, cad, carrega, verFotos, toast, modal, fecha, libsPdf, salvar
  var E = {};                  // por NC (cid|pid|svc): { vista, sel (id da foto escolhida) }
  var FT = {};                 // tela da foto, por id da foto: { agora (tocou "Agora não"), antes (para o Desfazer), vista, feito }
  var J = null;                // a janela do croqui da OAE inteira: { cid, pid, vista, filtro, sel, baixando, msg }
  var VISTA_SERV = { concreto: 'inferior', apoios: 'inferior', juntas: 'planta', pista: 'planta', drenagem: 'planta', rotina: 'planta', pintura: 'elev_le' };
  var CURTA = { planta: 'Planta', inferior: 'Inferior', elev_le: 'Elev. LE', elev_ld: 'Elev. LD', secao: 'Seção' };
  var ORDEM_V = ['planta', 'inferior', 'elev_le', 'elev_ld', 'secao'];

  function esc(t) { return A.esc(t == null ? '' : String(t)); }
  function CQ() { return window.SupOaes && window.SupOaes.croquiCampo; }
  function cel() { return !!(window.matchMedia && window.matchMedia('(max-width: 700px)').matches); }
  function chNc(cid, pid, svc) { return cid + '|' + pid + '|' + svc; }
  function fotosDe(sv) { return sv && Array.isArray(sv.fotos) ? sv.fotos : []; }
  function lugDe(sv, id) { var l = sv && sv.lug && sv.lug[id]; return l && typeof l === 'object' && l.vista && l.el && ORDEM_V.indexOf(l.vista) >= 0 ? l : null; }
  function figDe(sv, id) { var f = fotosDe(sv), i = f.indexOf(id); return i >= 0 ? i + 1 : f.length + 1; }
  function vistaPad(svc) { return VISTA_SERV[svc] || 'planta'; }
  function copia(l) { if (!l) return null; var c = { vista: l.vista, el: l.el, vao: l.vao == null ? null : l.vao, x: l.x, y: l.y, ang: l.ang == null ? null : l.ang }; if (l.livre) { c.livre = 1; c.dist = Number(l.dist) || 0; } return c; }
  // o texto do lugar: "Pilar P6, olhando para Altamira" (a direção só com a seta posta)
  function ondeTxt(cq, l, d) { if (!l) return ''; var t = nomeLug(cq, l), o = cq.semDir(l) ? '' : cq.olhaTxt(l, d); return t + (o ? ', olhando ' + o : ''); }
  // o nome da parte por extenso no campo: "Pilar P6", "Longarina VL-02, vão 1" (o resto como na Supervisão)
  // v416: o lugar livre diz "perto do Pilar P7 (1,4 m)"
  function nomeLug(cq, l) { var t = cq.lugarTxt({ el: l.el, vao: l.vao }); t = /^P\d+\b/.test(t) ? 'Pilar ' + t : /^VL-\d+/.test(t) ? 'Longarina ' + t : t; return cq.perto ? cq.perto(t, l) : t; }
  function vistasHtml(vista, extra) {
    return '<div class="ncq-vis" role="group" aria-label="Vista do croqui">' + ORDEM_V.map(function (v) {
      return '<button type="button" data-ncqa="vista" data-v="' + v + '" aria-pressed="' + (v === vista) + '"' + (extra || '') + '>' + CURTA[v] + '</button>';
    }).join('') + '</div>';
  }
  // a nota embaixo do desenho: o croqui simples (sem o cadastro) e o que ainda está chegando
  function notaCad(r) {
    if (r.lendo) return 'Carregando o croqui da OAE…';
    if (r.semRede) return 'Sem sinal: croqui simples pelas medidas da OAE. O completo aparece quando houver sinal.';
    if (!r.tem || CQ().simples(r.d)) return 'Croqui simples pelas medidas da OAE · ' + (A.nivel() >= 2 ? 'complete o cadastro em Supervisão › OAEs' : 'falta o cadastro da OAE no site');
    return '';
  }
  // o desenho com os números das fotos: pins = [{ n, lugar }]; sel = n escolhido (laranja); marca = as partes respondem ao toque
  function desenho(r, vista, pins, sel, marca, larg) {
    // a área de toque de cada parte: pelo menos 24 px de verdade (no celular o desenho inteiro cabe em ~330 px); as vizinhas dividem o espaço
    var cw = CQ().corte(vista)[2], op = { vista: vista, pins: pins, sel: sel, marca: !!marca, toca: true, corta: true, k: cel() ? 1.7 : 1.25, hit: Math.min(72, 24 * cw / Math.max(260, larg || 340)), livre: !!(marca && sel), alca: marca ? sel : null };
    var svg = CQ().svg(r.o, r.d, op);
    return { svg: svg, partes: op.partes || [], esc: op.escala || [16, 16], tecla: /data-cqarr=/.test(svg) };
  }
  function largDe(host) { var w = host && host.getBoundingClientRect ? host.getBoundingClientRect().width : 0; return w || (cel() ? 330 : 600); }
  // a parte tocada vira o lugar (no meio dela); a seta continua para onde estava se a vista é a mesma
  function lugarDaParte(partes, kk, vista, ant) {
    var pp = String(kk).split('|'), el = pp[0], vao = pp[1] ? Number(pp[1]) : null;
    var pt = partes.filter(function (p) { return p.el === el && (p.vao || null) === vao; })[0];
    if (!pt) return null;
    var cq = CQ();
    return { vista: vista, el: el, vao: vao, x: pt.x, y: pt.y, ang: ant && ant.vista === vista && !cq.semDir(ant) ? Number(ant.ang) || 0 : null };
  }
  // v416: o toque com o ponto (o click de verdade, com o dedo ou o mouse): o número fica nele. O toque pela lista do teclado (sem ponto) fica no meio da parte
  function lugarDoToque(host, ev, kk, vista, ant) {
    var svg = ev && ev.target && ev.target.closest ? ev.target.closest('svg') : null, cq = CQ();
    if (!svg || !ev.detail || !cq.livre || !cq.toquePt) return kk ? lugarDaParte(host._partes || [], kk, vista, ant) : null;
    var p = cq.toquePt(svg, ev.clientX, ev.clientY, cel() ? 1.7 : 1.25);   // (Neon) o mesmo limite da beirada do desenho
    return p ? cq.livre(host._partes || [], vista, p[0], p[1], host._esc || [16, 16], kk || null, ant) : null;
  }
  // o croqui em foco pelo teclado: setas e [ ] (o motor em sup-oaes.js)
  function svgTec(dd, n) { return dd.tecla ? ' tabindex="0" data-cqtec="1" role="application" aria-roledescription="croqui" aria-label="' + esc('Croqui: arraste o número da Fig. ' + n + ' ou a bolinha da ponta. Pelo teclado, as setas movem 0,5 m e [ ] giram 15 graus.') + '"' : ''; }
  function gira(l, passo) { var cq = CQ(), n = copia(l); n.ang = cq.semDir(l) ? 0 : ((Number(l.ang) || 0) + passo + 360) % 360; return n; }
  // grava o lugar de uma foto na NC (pelo app: rascunho, aprovação do fiscal, cópia local); l = null tira
  function poe(cid, pid, svc, fid, l) {
    return A.muda(cid, pid, svc, function (sv) {
      if (l && fotosDe(sv).indexOf(fid) < 0) return false;   // (Neon) a foto ainda não entrou na lista da NC: o lugar não fica solto
      var m = sv.lug && typeof sv.lug === 'object' ? sv.lug : {};
      if (l) m[fid] = copia(l); else delete m[fid];
      if (Object.keys(m).length) sv.lug = m; else delete sv.lug;
    });
  }
  // depois de redesenhar, o foco volta ao botão equivalente (o desenho inteiro é refeito)
  // (Neon) o botão tocado pode sumir (Agora não, Mesmo lugar, Desfazer, Pronto): o foco vai para o equivalente da tela nova
  var FOCO_RESERVA = { agora: ['marcar'], marcar: ['agora', 'mesmo'], mesmo: ['gira'], desfaz: ['mesmo', 'gira', 'agora'], tec: ['gira'], parte: ['gira'], solta: ['vista'], tira: ['ver'] };
  function refaz(host, fn, tocou) {
    var ae = document.activeElement, sel = null, a = tocou || '';
    if (ae && host.contains(ae) && ae.getAttribute) { a = ae.getAttribute('data-ncqa') || (ae.tagName === 'SELECT' ? 'tec' : a); var v = ae.getAttribute('data-v'); if (ae.getAttribute('data-ncqa')) sel = '[data-ncqa="' + a + '"]' + (v != null ? '[data-v="' + v + '"]' : ''); }
    var tinha = !!(ae && host.contains(ae));
    fn();
    if (!tinha && !tocou) return;
    var b = sel ? host.querySelector(sel) : null;
    (FOCO_RESERVA[a] || []).forEach(function (r) { if (!b) b = host.querySelector('[data-ncqa="' + r + '"]'); });
    if (!b && a === 'tec') b = host.querySelector('.ncq-tec select');
    if (b) try { b.focus({ preventScroll: true }); } catch (e) { /* sem foco */ }
  }
  // (Neon) sem toque: as partes do desenho numa lista, que só aparece quando recebe o foco pelo teclado
  function tecHtml(cq, partes, rot) {
    var vistos = {}, op = (partes || []).filter(function (p) { var k = p.el + '|' + (p.vao || ''); if (vistos[k]) return false; vistos[k] = 1; return true; }).map(function (p) {
      return '<option value="' + esc(p.el + '|' + (p.vao || '')) + '">' + esc(nomeLug(cq, { el: p.el, vao: p.vao || null })) + '</option>';
    }).join('');
    return op ? '<label class="ncq-tec">' + esc(rot) + ' <select data-ncqt="1"><option value="">Escolha a parte…</option>' + op + '</select></label>' : '';
  }
  function carregado(host, fazer) {
    if (CQ()) return true;
    host.innerHTML = '<p class="ncq-nota">Carregando o croqui…</p>';
    A.carrega().then(fazer, function () { host.innerHTML = '<p class="ncq-nota">O croqui não carregou agora (sem sinal?). Ele aparece quando o app tiver o arquivo.</p>'; });
    return false;
  }

  // ---------------- 2B: o croqui embaixo das fotos, no cartão da NC
  function montaNc(host) {
    var cid = host.getAttribute('data-cid'), pid = host.getAttribute('data-pid'), svc = host.getAttribute('data-svc'), x = A.acha(cid, pid, svc);
    host.setAttribute('data-ok', '1');
    if (!x || !x.sv) { host.innerHTML = ''; return; }
    var r = A.cad(x.c, x.p), f = fotosDe(x.sv);   // r: lido já (o cadastro fica guardado para o campo sem sinal)
    if (!f.length) { host.innerHTML = ''; host.hidden = true; return; }
    host.hidden = false;
    if (!carregado(host, function () { montaNc(host); })) return;
    var ch = chNc(cid, pid, svc), e = E[ch] || (E[ch] = { vista: null, sel: null });
    if (e.sel && f.indexOf(e.sel) < 0) e.sel = null;
    var lS = e.sel ? lugDe(x.sv, e.sel) : null;
    // a vista: a escolhida pela pessoa; senão a da foto escolhida, a da primeira foto com lugar ou a do serviço
    var vista = e.vista || (lS ? lS.vista : (f.map(function (id) { return lugDe(x.sv, id); }).filter(Boolean)[0] || { vista: vistaPad(svc) }).vista);
    var pode = A.pode(x.c), cq = CQ(), pins = f.map(function (id, i) { return { n: i + 1, lugar: lugDe(x.sv, id) }; });
    var nSel = e.sel ? f.indexOf(e.sel) + 1 : null, dd = desenho(r, vista, pins, nSel, pode && !!e.sel, largDe(host));
    host._vista = vista;
    host._partes = dd.partes; host._esc = dd.esc;
    var noutra = ORDEM_V.filter(function (v) { return v !== vista && pins.some(function (q) { return q.lugar && q.lugar.vista === v; }); }).map(function (v) {
      return { v: v, l: pins.filter(function (q) { return q.lugar && q.lugar.vista === v; }).map(function (q) { return q.n; }) };
    });
    var sem = pins.filter(function (q) { return !q.lugar && q.n !== nSel; }).map(function (q) { return q.n; });   // a escolhida já tem a frase dela
    var st = '', ac = '', confere = lS && cq.vale && !r.lendo && !r.semRede && !cq.vale(r.o, r.d, lS) ? ' O desenho da OAE mudou depois: confira o lugar.' : '';
    if (nSel) {
      st = lS ? '<b>Fig. ' + nSel + '</b> · ' + esc(ondeTxt(cq, lS, r.d)) + (lS.vista !== vista ? ' (na ' + esc(cq.vistaTxt(lS.vista).toLowerCase()) + ')' : '') + '.' + esc(confere) + (pode ? (lS.vista === vista ? ' Arraste o número para mudar o lugar' + (cq.semDir(lS) ? ' e a bolinha da ponta para pôr a seta.' : ' e a bolinha da ponta para girar a seta.') : ' Toque no croqui para mudar o lugar.') : '')
        : '<b>Fig. ' + nSel + '</b> sem lugar.' + (pode ? ' Toque no croqui onde você estava.' : '');
      ac = (pode && lS ? '<button type="button" class="btn small" data-ncqa="gira" data-v="-45" aria-label="Girar a seta para a esquerda">↺</button><button type="button" class="btn small" data-ncqa="gira" data-v="45">' + (cq.semDir(lS) ? 'Pôr a seta' : 'Girar a seta ↻') + '</button>' +
        '<button type="button" class="btn small" data-ncqa="tira">Tirar do croqui</button>' : '') + '<button type="button" class="btn small" data-ncqa="ver">Ver a foto</button><button type="button" class="btn small" data-ncqa="solta">Pronto</button>';
    } else st = pode ? 'Toque numa foto e depois no croqui, onde você estava.' : 'Toque numa foto para ver onde ela fica.';
    host.innerHTML = '<div class="ncq-h"><b>Onde fica cada foto</b>' + vistasHtml(vista) + '</div>' +
      '<div class="ncq-svg' + (nSel && pode ? ' ncq-marca' : '') + '"' + (nSel && pode ? svgTec(dd, nSel) : '') + '>' + dd.svg + '</div>' + (nSel && pode ? tecHtml(cq, dd.partes, 'Lugar da Fig. ' + nSel + ':') : '') +
      (notaCad(r) ? '<p class="ncq-nota">' + esc(notaCad(r)) + '</p>' : '') +
      (noutra.length ? '<p class="ncq-nota">' + noutra.map(function (z) { return esc('Na ' + cq.vistaTxt(z.v).toLowerCase() + ': Fig. ' + juntaN(z.l)); }).join(' · ') + '</p>' : '') +
      '<p class="ncq-st" role="status">' + st + '</p>' + (ac ? '<div class="ncq-ac">' + ac + '</div>' : '') +
      (sem.length ? '<p class="ncq-sem">' + esc((sem.length === 1 ? 'Fig. ' + sem[0] + ' sem lugar.' : 'Fig. ' + juntaN(sem) + ' sem lugar.') + (pode ? ' Toque ' + (sem.length === 1 ? 'nela' : 'numa delas') + ' e depois no croqui.' : '')) + '</p>' : '');
  }
  function juntaN(l) { return l.length > 1 ? l.slice(0, -1).join(', ') + ' e ' + l[l.length - 1] : String(l[0]); }
  // a miniatura da foto no cartão da NC (o app pede o HTML): número da figura, "sem lugar" e a escolhida em laranja
  function miniNc(cid, pid, svc, sv, fid, tira) {
    var e = E[chNc(cid, pid, svc)] || {}, n = figDe(sv, fid), l = lugDe(sv, fid), cq = CQ(), on = e.sel === fid;
    var tt = l ? (cq ? nomeLug(cq, l) : 'com lugar') : 'sem lugar no croqui';
    return '<span class="nc-ft ncq-ft' + (on ? ' on' : '') + '" data-foto="' + esc(fid) + '"><button type="button" class="nc-ft-v" data-ncqa="sel" data-cid="' + esc(cid) + '" data-pid="' + esc(pid) + '" data-svc="' + esc(svc) + '" data-foto="' + esc(fid) + '" aria-pressed="' + on + '" aria-label="' + esc('Fig. ' + n + ' · ' + tt) + '"><img alt="">' +
      '<b class="ncq-fn" aria-hidden="true">' + n + '</b>' + (l ? '' : '<i class="ncq-semt" aria-hidden="true">sem lugar</i>') + '</button>' + (tira || '') + '</span>';
  }

  // ---------------- 2A: "Onde foi esta foto?" na tela da foto
  function cartaoFoto(host, nc, fid) {
    if (!host) return false;
    var x = nc && fid ? A.acha(nc.cid, nc.pid, nc.svc) : null;
    if (!x || !x.sv || !x.oae || !A.pode(x.c)) {
      host.hidden = true; host.innerHTML = ''; host._ncq = null;
      // (Neon) a NC fechou (ou a foto saiu dela) com o croqui ampliado aberto: a camada fecha, em vez de ficar uma tela vazia
      var lay0 = host.classList && host.classList.contains('ncq-ampc') ? host.closest('.ncq-amp') : null;
      if (lay0) setTimeout(function () { if (lay0.isConnected) fechaAmp(lay0); }, 0);
      return false;
    }
    host.hidden = false;
    host._ncq = { cid: nc.cid, pid: nc.pid, svc: nc.svc, fid: fid };
    host.setAttribute('data-ncq-foto', '1');
    var r = A.cad(x.c, x.p);
    if (!carregado(host, function () { if (host._ncq && host._ncq.fid === fid) cartaoFoto(host, nc, fid); })) return true;
    var cq = CQ(), f = fotosDe(x.sv), n = figDe(x.sv, fid), l = lugDe(x.sv, fid), z = FT[fid] || (FT[fid] = {});
    if (f.indexOf(fid) < 0) {   // (Neon) a foto ainda está sendo guardada: o lugar só depois que ela entrar na lista da NC (a tela da foto refaz o cartão)
      host.innerHTML = '<div class="ncq-ct"><b>Onde foi esta foto?</b><small>' + esc('NC ' + x.s.short + ' · Fig. ' + n) + '</small></div><p class="ncq-nota" data-ncq-espera="1">Guardando a foto na NC… o croqui aparece em seguida.</p>';
      return true;
    }
    var outras = f.filter(function (id) { return id !== fid; });
    // "Mesmo lugar da Fig. N": a foto anterior desta NC com lugar (a última antes desta na ordem das fotos)
    var ix = f.indexOf(fid), ant = (ix >= 0 ? f.slice(0, ix) : outras).filter(function (id) { return lugDe(x.sv, id); }).slice(-1)[0], nAnt = ant ? figDe(x.sv, ant) : 0;
    if (!z.vista) z.vista = l ? l.vista : ant ? lugDe(x.sv, ant).vista : vistaPad(nc.svc);
    var pins = f.filter(function (id) { return id !== fid; }).map(function (id) { return { n: figDe(x.sv, id), lugar: lugDe(x.sv, id) }; });
    pins.push({ n: n, lugar: l });
    var tit = '<div class="ncq-ct"><b>Onde foi esta foto?</b><small>' + esc('NC ' + x.s.short + ' · Fig. ' + n + (pins.some(function (q) { return q.n !== n && q.lugar; }) ? ' · as outras fotos da NC já estão no croqui' : '')) + '</small></div>';
    if (z.agora && !l) {
      host.innerHTML = tit + '<p class="ncq-sem">Fig. ' + n + ' ficou sem lugar. Dá para marcar depois, no cartão da NC.</p><div class="ncq-ac"><button type="button" class="btn small" data-ncqa="marcar">Marcar agora</button></div>';
      return true;
    }
    var dd = desenho(r, z.vista, pins, n, true, largDe(host) - 26);
    var bAmp = host.classList && host.classList.contains('ncq-ampc') ? '' : '<button type="button" class="btn small" data-ncqa="amplia">Ampliar</button>';   // (Neon, 2ª) sem Ampliar dentro do ampliado
    host._partes = dd.partes; host._esc = dd.esc;
    var leg = '<div class="ncq-leg"><span><i class="az"></i>outras fotos da NC</span><span><i class="lar"></i>a foto de agora</span></div>';
    var corpo;
    if (!l) {
      corpo = (nAnt ? '<button type="button" class="ncq-mesmo" data-ncqa="mesmo">' + PINO + 'Mesmo lugar da Fig. ' + nAnt + '</button><span class="ncq-ou">ou toque noutro lugar do croqui</span>' : '') +
        vistasHtml(z.vista) + '<div class="ncq-svg ncq-marca">' + dd.svg + '</div>' + tecHtml(cq, dd.partes, 'Onde você estava:') + (notaCad(r) ? '<p class="ncq-nota">' + esc(notaCad(r)) + '</p>' : '') +
        '<p class="ncq-dica">Toque no croqui onde você estava (pode ser fora da ponte). Depois arraste a ponta da seta para onde a câmera olhava.</p>' +
        '<div class="ncq-ac">' + '<button type="button" class="btn small" data-ncqa="agora">Agora não</button>' + bAmp + '</div>';
    } else {
      corpo = vistasHtml(z.vista) + '<div class="ncq-svg ncq-marca"' + svgTec(dd, n) + '>' + dd.svg + '</div>' + tecHtml(cq, dd.partes, 'Mudar o lugar:') + (notaCad(r) ? '<p class="ncq-nota">' + esc(notaCad(r)) + '</p>' : '') +
        '<p class="ncq-feito" role="status"><b>Fig. ' + n + ' · marcada.</b> ' + esc(ondeTxt(cq, l, r.d).replace(/^./, function (c) { return c.toUpperCase(); })) + '.' +
        (l.vista !== z.vista ? '' : cq.semDir(l) ? ' Arraste a ponta da seta para onde a câmera olhava.' : ' Para ajustar, arraste o número ou a ponta da seta.') + '</p>' +
        '<div class="ncq-ac"><button type="button" class="btn small" data-ncqa="gira" data-v="-45" aria-label="Girar a seta para a esquerda">↺</button><button type="button" class="btn small" data-ncqa="gira" data-v="45">' + (cq.semDir(l) ? 'Pôr a seta' : 'Girar a seta ↻') + '</button>' +
        (z.antes !== undefined ? '<button type="button" class="btn small" data-ncqa="desfaz">Desfazer</button>' : '') + bAmp + '</div>';
    }
    host.innerHTML = tit + corpo + leg;
    return true;
  }
  var PINO = '<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M12 2a7 7 0 0 0-7 7c0 5 7 13 7 13s7-8 7-13a7 7 0 0 0-7-7z" fill="#C2410C"/><circle cx="12" cy="9" r="2.6" fill="#fff"/></svg>';

  // ---------------- o croqui das fotos de todas as NCs da OAE (janela pelo rodapé do cartão)
  // as fotos de todas as NCs da OAE, na ordem dos serviços; Fig. sequencial na janela e no PDF (cada NC continua com a sua numeração)
  function todasFotos(c, p) {
    var l = [];
    A.servicos(c).forEach(function (s) {
      var sv = p.serv && p.serv[s.key];
      if (!sv || !A.aberta(sv)) return;
      fotosDe(sv).forEach(function (id, i) { l.push({ svc: s.key, nome: s.short, id: id, nNc: i + 1, lugar: lugDe(sv, id), nota: String(sv.n || '').trim() }); });
    });
    l.forEach(function (f, i) { f.n = i + 1; });
    return l;
  }
  function janela(cid, pid) {
    var x = A.acha(cid, pid, null);
    if (!x) return;
    J = { cid: cid, pid: pid, vista: null, filtro: '', sel: null, baixando: false, msg: '' };
    A.modal('<h2 id="modalTitle">Croqui das fotos · ' + esc(x.p.nome || 'OAE') + '</h2><div class="ncq-jan" data-ncq-jan="1"></div>', null, 'ncq-modal', function () { J = null; });
    var h = document.querySelector('.ncq-jan');
    if (!h) { J = null; return; }
    var m = h.closest('.modal');
    // a janela some por qualquer caminho (Esc, fora, outra janela por cima): a montagem do PDF em andamento para de valer
    if (m) m._aoFechar = function () { J = null; };
    montaJanela(h);
  }
  function montaJanela(h) {
    if (!J || !h) return;
    var x = A.acha(J.cid, J.pid, null);
    if (!x) { h.innerHTML = '<p class="ncq-nota">Esta OAE não está mais na lista.</p>'; return; }
    if (!carregado(h, function () { montaJanela(h); })) return;
    var r = A.cad(x.c, x.p), cq = CQ(), L = todasFotos(x.c, x.p), srv = [];
    L.forEach(function (f) { if (srv.indexOf(f.svc) < 0) srv.push(f.svc); });
    if (J.filtro && srv.indexOf(J.filtro) < 0) J.filtro = '';
    var F = J.filtro ? L.filter(function (f) { return f.svc === J.filtro; }) : L;
    if (J.sel != null && !F.some(function (f) { return f.n === J.sel; })) J.sel = null;
    if (!J.vista) J.vista = (F.filter(function (f) { return f.lugar; })[0] || { lugar: { vista: J.filtro ? vistaPad(J.filtro) : 'inferior' } }).lugar.vista;
    var chips = '<div class="ncq-chips" role="group" aria-label="Serviço">' + ['' ].concat(srv).map(function (k) {
      var n = k ? L.filter(function (f) { return f.svc === k; }).length : L.length, nome = k ? (L.filter(function (f) { return f.svc === k; })[0] || {}).nome : 'Todas';
      return '<button type="button" data-ncqa="filtro" data-v="' + esc(k) + '" aria-pressed="' + (J.filtro === k) + '">' + esc(nome + ' · ' + n) + '</button>';
    }).join('') + '</div>';
    var dd = desenho(r, J.vista, F.map(function (f) { return { n: f.n, lugar: f.lugar }; }), J.sel, false, largDe(h));
    var noutra = ORDEM_V.filter(function (v) { return v !== J.vista; }).map(function (v) { var l = F.filter(function (f) { return f.lugar && f.lugar.vista === v; }); return l.length ? 'Na ' + cq.vistaTxt(v).toLowerCase() + ': Fig. ' + juntaN(l.map(function (f) { return f.n; })) : ''; }).filter(Boolean);
    var lst = F.map(function (f) {
      return '<li' + (J.sel === f.n ? ' class="on"' : '') + '><button type="button" data-ncqa="jsel" data-v="' + f.n + '" aria-pressed="' + (J.sel === f.n) + '"><span class="nc-ft" data-foto="' + esc(f.id) + '"><img alt=""></span><span><b>Fig. ' + f.n + ' · ' + esc(f.nome) + '</b>' +
        (f.lugar ? esc(ondeTxt(cq, f.lugar, r.d)) + (f.lugar.vista !== J.vista ? ' (' + esc(cq.vistaTxt(f.lugar.vista).toLowerCase()) + ')' : '') + (cq.vale && !r.lendo && !r.semRede && !cq.vale(r.o, r.d, f.lugar) ? ' <em>a conferir: o desenho da OAE mudou</em>' : '') : '<em>sem lugar</em>') + '</span></button></li>';
    }).join('');
    h.innerHTML = '<p class="ncq-sub">' + esc(L.length ? 'Todas as NCs desta OAE · ' + L.length + (L.length === 1 ? ' foto' : ' fotos') : 'As NCs desta OAE ainda não têm fotos.') + '</p>' +
      (L.length ? chips + vistasHtml(J.vista) + '<div class="ncq-svg">' + dd.svg + '</div>' + (notaCad(r) ? '<p class="ncq-nota">' + esc(notaCad(r)) + '</p>' : '') +
        (noutra.length ? '<p class="ncq-nota">' + esc(noutra.join(' · ')) + '</p>' : '') + '<ul class="ncq-lst">' + lst + '</ul>' +
        '<p class="ncq-nota">Para marcar ou mudar o lugar, toque na foto no cartão da NC.</p>' +
        '<div class="ncq-jpe"><span class="ncq-st" role="status" id="ncqJst">' + esc(J.msg || '') + '</span><button type="button" class="btn primary" data-ncqa="baixar"' + (J.baixando ? ' disabled' : '') + '>' + (J.baixando ? 'Montando o PDF…' : 'Baixar o croqui das fotos') + '</button></div>' : '') +
      '<div class="ncq-jpe"><button type="button" class="btn" data-close>Fechar</button></div>';
  }
  function baixar(h) {
    if (!J || J.baixando) return;
    var x = A.acha(J.cid, J.pid, null);
    if (!x) return;
    var eu = J, r = A.cad(x.c, x.p), cq = CQ(), F = todasFotos(x.c, x.p).filter(function (f) { return !eu.filtro || f.svc === eu.filtro; });
    if (!F.some(function (f) { return f.lugar; })) { eu.msg = 'Nenhuma foto tem lugar no croqui ainda: marque no cartão da NC.'; montaJanela(h); return; }
    if (r.lendo) { eu.msg = 'Espere o croqui da OAE terminar de carregar e toque de novo.'; montaJanela(h); return; }   // (Neon, 2ª)
    if (r.semRede) { eu.msg = 'Sem sinal: o croqui completo da OAE ainda não chegou a este aparelho. Tente quando houver sinal.'; montaJanela(h); return; }
    // (Neon) marcação que não bate com o desenho de hoje (o cadastro mudou) não vira página em branco
    if (cq.vale && !F.some(function (f) { return f.lugar && cq.vale(x.o || r.o, r.d, f.lugar); })) { eu.msg = 'O desenho da OAE mudou depois das marcações: confira o lugar das fotos no cartão da NC.'; montaJanela(h); return; }
    var vale = function () { return J === eu; };
    var msg = function (t) { if (!vale()) return; eu.msg = t; var el = document.getElementById('ncqJst'); if (el) el.textContent = t; };
    eu.baixando = true; eu.msg = 'Carregando o gerador de PDF…'; montaJanela(h);
    var hoje = A.hoje(), fotos = F.map(function (f) { return { n: f.n, lugar: f.lugar, legenda: 'Fig. ' + f.n + ' - ' + f.nome.toUpperCase() + ' - ' + (f.nota || 'NC ' + f.nome + ', foto ' + f.nNc) }; });
    Promise.resolve(A.libsPdf()).then(function () {
      if (!vale()) throw new Error('parado');
      if (!(window.jspdf && window.jspdf.jsPDF)) throw new Error('o gerador de PDF não carregou (sem sinal?)');
      return cq.pdf(x.o || r.o, r.d, fotos, { data: hoje, rotulo: eu.filtro ? 'Fotos das NCs · ' + F[0].nome : 'Fotos das não conformidades', rod: 'Croqui das fotos das NCs' + (eu.filtro ? ' (' + F[0].nome + ')' : '') + ' · ' + A.dataBr(hoje), msg: msg, vale: vale });
    }).then(function (res) {
      if (!vale()) return;
      // (Neon) o nome inteiro sem barra (o serviço "Pista / guarda-corpo" também)
      var nm = ('Croqui das fotos das NCs - ' + String(x.p.nome || 'OAE') + (eu.filtro ? ' - ' + F[0].nome : '') + ' - ' + hoje).replace(/[\\/:*?"<>|]+/g, ' ').replace(/\s+/g, ' ').trim() + '.pdf';
      msg('Salvando o arquivo…');
      return Promise.resolve(A.salvar(nm, res.blob, 'Croqui salvo: ' + nm)).then(function (como) {   // (Neon) o botão volta só depois de salvar
        if (!vale()) return;
        eu.baixando = false;
        eu.msg = como === 'cancelado' ? 'O arquivo não foi salvo (cancelado).' : como === 'erro' ? 'Não deu para salvar o arquivo.' : 'Croqui pronto: ' + nm + ' (' + res.resumo + ').';
        montaJanela(h);
      });
    }).catch(function (e) {
      if (!vale()) return;
      eu.baixando = false; eu.msg = 'O PDF não saiu: ' + ((e && e.message) || 'erro') + '.';
      montaJanela(h);
    });
  }

  // ---------------- toques (no cartão da NC, na tela da foto e na janela)
  function amplia(host) {
    var cx = host._ncq; if (!cx || document.querySelector('.ncq-amp')) return;   // (Neon, 2ª) uma camada só
    var w = host.closest('.ft') || document.body, lay = document.createElement('div');
    lay.className = 'ncq-amp'; lay.setAttribute('role', 'dialog'); lay.setAttribute('aria-modal', 'true'); lay.setAttribute('aria-label', 'Croqui ampliado'); lay.setAttribute('data-esc-proprio', '1');
    lay.innerHTML = '<div class="ncq-amph"><b>Onde foi esta foto?</b><button type="button" class="btn small" data-ncqa="ampfecha">Fechar</button></div><div class="ncq-ampc"></div>';
    w.appendChild(lay);
    var c2 = lay.querySelector('.ncq-ampc');
    c2._ncq = cx; c2._volta = host;
    lay._foco = document.activeElement;
    cartaoFoto(c2, { cid: cx.cid, pid: cx.pid, svc: cx.svc }, cx.fid);
    var b = lay.querySelector('[data-ncqa="ampfecha"]'); if (b) b.focus();
  }
  function fechaAmp(lay) {
    var c2 = lay.querySelector('.ncq-ampc'), volta = c2 && c2._volta, foco = lay._foco;
    lay.remove();
    if (volta && volta._ncq) cartaoFoto(volta, { cid: volta._ncq.cid, pid: volta._ncq.pid, svc: volta._ncq.svc }, volta._ncq.fid);
    if (!(foco && foco.isConnected && volta && volta.contains(foco)) && volta) foco = volta.querySelector('[data-ncqa="amplia"]') || foco;   // o cartão foi refeito: o foco volta ao Ampliar
    if (foco && foco.isConnected) try { foco.focus({ preventScroll: true }); } catch (e) { /* sem foco */ }
  }
  document.addEventListener('keydown', function (e) {
    var lay = document.querySelector('.ncq-amp');
    if (!lay) return;
    if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); fechaAmp(lay); return; }
    if (e.key !== 'Tab') return;
    // (Neon) o foco não sai da camada ampliada (ela cobre a tela inteira)
    var fo = [].filter.call(lay.querySelectorAll('button, select, [tabindex]:not([tabindex="-1"])'), function (z) { return !z.disabled && z.getClientRects().length; });
    if (!fo.length) return;
    var i = fo.indexOf(document.activeElement);
    if (e.shiftKey && i <= 0) { e.preventDefault(); fo[fo.length - 1].focus(); } else if (!e.shiftKey && (i < 0 || i === fo.length - 1)) { e.preventDefault(); fo[0].focus(); }
  }, true);
  // (Neon) a parte escolhida pela lista do teclado vale como o toque nela
  document.addEventListener('change', function (ev) {
    var t = ev.target;
    if (!A || !t || !t.getAttribute || !t.getAttribute('data-ncqt') || !t.value) return;
    var alvo = (t.closest('[data-ncq-foto], .ncq-ampc') || t.closest('.ncq'));
    var parte = alvo && [].filter.call(alvo.querySelectorAll('[data-ncq="p"]'), function (z) { return z.getAttribute('data-v') === t.value; })[0];
    if (!parte) return;
    var nc = alvo.classList.contains('ncq') ? [alvo.getAttribute('data-cid'), alvo.getAttribute('data-pid'), alvo.getAttribute('data-svc')] : null;
    parte.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }));
    // no cartão da NC o app refaz o cartão inteiro: o foco vai para o "Girar a seta" do cartão novo
    if (nc) setTimeout(function () {
      var hn = [].filter.call(document.querySelectorAll('.ncq[data-cid]'), function (z) { return z.getAttribute('data-cid') === nc[0] && z.getAttribute('data-pid') === nc[1] && z.getAttribute('data-svc') === nc[2]; })[0];
      if (hn && !hn.getAttribute('data-ok')) montaNc(hn);
      var bn = hn && (hn.querySelector('[data-ncqa="gira"][data-v="45"]') || hn.querySelector('[data-ncqa="ver"]'));
      if (bn) try { bn.focus({ preventScroll: true }); } catch (e) { /* sem foco */ }
    }, 0);
  });
  document.addEventListener('click', function (ev) {
    if (!A) return;
    var t = ev.target && ev.target.closest ? ev.target : null;
    if (!t) return;
    var lay = t.closest('.ncq-amp');
    var b = t.closest('[data-ncqa]'), pt = b ? null : t.closest('[data-ncq]');
    if (!b && !pt) return;
    if (b && b.getAttribute('data-ncqa') === 'ampfecha') { ev.preventDefault(); if (lay) fechaAmp(lay); return; }
    // a janela da OAE inteira
    var jh = t.closest('.ncq-jan');
    if (jh) {
      ev.preventDefault();
      if (!J) return;
      var ja = b ? b.getAttribute('data-ncqa') : '', jv = b ? b.getAttribute('data-v') : '';
      if (ja === 'baixar') { baixar(jh); return; }
      if (J.baixando && (ja || pt)) return;   // a montagem do PDF está com a tela de agora
      if (ja === 'vista') J.vista = jv;
      else if (ja === 'filtro') { J.filtro = jv; J.vista = null; J.sel = null; }
      else if (ja === 'jsel') { var nj = Number(jv); J.sel = J.sel === nj ? null : nj; var xj = A.acha(J.cid, J.pid, null), fj = xj ? todasFotos(xj.c, xj.p).filter(function (f) { return f.n === nj; })[0] : null; if (J.sel && fj && fj.lugar) J.vista = fj.lugar.vista; }
      else if (pt && pt.getAttribute('data-ncq') === 'n') { var nn = Number(pt.getAttribute('data-v')); J.sel = J.sel === nn ? null : nn; }
      else return;
      J.msg = '';
      refaz(jh, function () { montaJanela(jh); });
      return;
    }
    // a tela da foto (2A) e a ampliada
    var fh = t.closest('[data-ncq-foto], .ncq-ampc');
    if (fh && fh._ncq) {
      ev.preventDefault();
      var cx = fh._ncq, x = A.acha(cx.cid, cx.pid, cx.svc);
      if (!x || !x.sv) { if (lay) fechaAmp(lay); A.toast('A não conformidade não está mais aberta: o lugar da foto não foi guardado.', 6000); return; }
      var z = FT[cx.fid] || (FT[cx.fid] = {}), a = b ? b.getAttribute('data-ncqa') : '', v = b ? b.getAttribute('data-v') : '', l0 = lugDe(x.sv, cx.fid), novo, mudar = false;
      if (a === 'vista') z.vista = v;
      else if (a === 'agora') z.agora = true;
      else if (a === 'marcar') z.agora = false;
      else if (a === 'amplia') { amplia(fh); return; }
      else if (a === 'mesmo') {
        var f = fotosDe(x.sv), ix = f.indexOf(cx.fid), ant = (ix >= 0 ? f.slice(0, ix) : f).filter(function (id) { return id !== cx.fid && lugDe(x.sv, id); }).slice(-1)[0];
        if (!ant) return;
        novo = copia(lugDe(x.sv, ant)); mudar = true; z.vista = novo.vista;
      } else if (a === 'gira') { if (!l0) return; novo = gira(l0, Number(v) || 45); mudar = true; }
      else if (a === 'desfaz') { if (z.antes === undefined) return; novo = z.antes; z.antes = undefined; if (!poe(cx.cid, cx.pid, cx.svc, cx.fid, novo)) return; }
      else if (pt && pt.getAttribute('data-ncq') === 'p') { if (pt.closest('[data-cqh]')) return; novo = lugarDoToque(fh, ev, pt.getAttribute('data-v'), z.vista, l0); if (!novo) return; mudar = true; }
      else return;
      if (mudar) { var ant0 = z.antes; if (z.antes === undefined) z.antes = copia(l0); if (!poe(cx.cid, cx.pid, cx.svc, cx.fid, novo)) { z.antes = ant0; return; } }
      refaz(fh, function () { cartaoFoto(fh, { cid: cx.cid, pid: cx.pid, svc: cx.svc }, cx.fid); }, pt ? 'parte' : a);
      if (fh._volta && fh._volta._ncq) cartaoFoto(fh._volta, { cid: cx.cid, pid: cx.pid, svc: cx.svc }, cx.fid);
      return;
    }
    // o cartão da NC (2B): a miniatura escolhe a foto; o croqui marca
    var nh = b && b.getAttribute('data-ncqa') === 'sel' ? null : t.closest('.ncq');
    if (b && b.getAttribute('data-ncqa') === 'sel') {
      ev.preventDefault();
      var cid = b.getAttribute('data-cid'), pid = b.getAttribute('data-pid'), svc = b.getAttribute('data-svc'), fid = b.getAttribute('data-foto'), ch = chNc(cid, pid, svc), e = E[ch] || (E[ch] = {});
      var xs = A.acha(cid, pid, svc);
      if (e.sel === fid) { if (xs) A.verFotos(xs.c, fotosDe(xs.sv), 'NC · ' + xs.s.short); return; }   // tocar de novo na escolhida abre a foto
      e.sel = fid;
      var ls = xs ? lugDe(xs.sv, fid) : null; if (ls) e.vista = ls.vista;
      var box = b.closest('.nc-fotos');
      if (box) [].forEach.call(box.querySelectorAll('.ncq-ft'), function (q) { var on = q.getAttribute('data-foto') === fid; q.classList.toggle('on', on); var bb = q.querySelector('[data-ncqa="sel"]'); if (bb) bb.setAttribute('aria-pressed', String(on)); });
      var hh = box && box.querySelector('.ncq');
      if (hh) montaNc(hh);
      return;
    }
    if (!nh) return;
    ev.preventDefault();
    var ncid = nh.getAttribute('data-cid'), npid = nh.getAttribute('data-pid'), nsvc = nh.getAttribute('data-svc'), nch = chNc(ncid, npid, nsvc), ne = E[nch] || (E[nch] = {}), nx = A.acha(ncid, npid, nsvc);
    if (!nx || !nx.sv) return;
    var na = b ? b.getAttribute('data-ncqa') : '', nv = b ? b.getAttribute('data-v') : '', nl0 = ne.sel ? lugDe(nx.sv, ne.sel) : null, nnovo, nmuda = false;
    if (na === 'vista') ne.vista = nv;
    else if (na === 'solta') ne.sel = null;
    else if (na === 'ver') { A.verFotos(nx.c, fotosDe(nx.sv), 'NC · ' + nx.s.short); return; }
    else if (na === 'gira') { if (!nl0 || !A.pode(nx.c)) return; nnovo = gira(nl0, Number(nv) || 45); nmuda = true; }
    else if (na === 'tira') { if (!ne.sel || !A.pode(nx.c)) return; nnovo = null; nmuda = true; }
    else if (pt && pt.getAttribute('data-ncq') === 'n') { var fn = fotosDe(nx.sv)[Number(pt.getAttribute('data-v')) - 1]; if (!fn) return; ne.sel = ne.sel === fn ? null : fn; }
    else if (pt && pt.getAttribute('data-ncq') === 'p') { if (!ne.sel || !A.pode(nx.c)) return; nnovo = lugarDoToque(nh, ev, pt.getAttribute('data-v'), nh._vista || ne.vista, nl0); if (!nnovo) return; nmuda = true; }
    else return;
    if (nmuda) {
      // o app redesenha o cartão (e o .ncq novo é montado); o foco volta ao botão equivalente, se a ação veio de um botão
      if (poe(ncid, npid, nsvc, ne.sel, nnovo) && b) setTimeout(function () {
        var hn = [].filter.call(document.querySelectorAll('.ncq[data-cid]'), function (z) { return z.getAttribute('data-cid') === ncid && z.getAttribute('data-pid') === npid && z.getAttribute('data-svc') === nsvc; })[0];
        if (hn && !hn.getAttribute('data-ok')) montaNc(hn);
        var bn = hn && (hn.querySelector('[data-ncqa="' + na + '"]' + (nv != null ? '[data-v="' + nv + '"]' : '')) || hn.querySelector('[data-ncqa="ver"]'));
        if (bn) try { bn.focus({ preventScroll: true }); } catch (e) { /* sem foco */ }
      }, 0);
      return;
    }
    var box2 = nh.closest('.nc-fotos');
    if (box2) [].forEach.call(box2.querySelectorAll('.ncq-ft'), function (q) { var on = q.getAttribute('data-foto') === ne.sel; q.classList.toggle('on', on); var bb = q.querySelector('[data-ncqa="sel"]'); if (bb) bb.setAttribute('aria-pressed', String(on)); });
    refaz(nh, function () { montaNc(nh); });
  });

  // v416: o número arrastado, a seta girada pela bolinha da ponta ou pelo teclado (sup-oaes.js avisa com o evento "cq-arrasta")
  function doArrasto(cq, d, l0, partes, vista, es) {
    if (!l0) return null;
    if (d.tipo === 'gira') { var g = copia(l0); g.ang = ((Math.round(Number(d.ang) || 0) % 360) + 360) % 360; return g; }
    return cq.livre(partes || [], vista, Number(d.x), Number(d.y), es || [16, 16], null, l0);
  }
  document.addEventListener('cq-arrasta', function (ev) {
    var t = ev.target, d = ev.detail || {}, cq = CQ();
    if (!A || !cq || !t || !t.closest) return;
    var fh = t.closest('[data-ncq-foto], .ncq-ampc'), nh = fh ? null : t.closest('.ncq[data-cid]');
    if (fh && fh._ncq) {
      var cx = fh._ncq, x = A.acha(cx.cid, cx.pid, cx.svc);
      if (!x || !x.sv || !A.pode(x.c) || figDe(x.sv, cx.fid) !== d.n) return;
      var z = FT[cx.fid] || (FT[cx.fid] = {}), l0 = lugDe(x.sv, cx.fid), novo = doArrasto(cq, d, l0, fh._partes, z.vista, fh._esc);
      var refaz2 = function () { cartaoFoto(fh, { cid: cx.cid, pid: cx.pid, svc: cx.svc }, cx.fid); };   // (Neon) sem gravar, o desenho volta ao lugar de verdade
      if (!novo) { refaz2(); return; }
      var ant0 = z.antes; if (z.antes === undefined) z.antes = copia(l0);
      if (!poe(cx.cid, cx.pid, cx.svc, cx.fid, novo)) { z.antes = ant0; refaz2(); return; }
      cartaoFoto(fh, { cid: cx.cid, pid: cx.pid, svc: cx.svc }, cx.fid);
      if (fh._volta && fh._volta._ncq) cartaoFoto(fh._volta, { cid: cx.cid, pid: cx.pid, svc: cx.svc }, cx.fid);
      if (d.tecla) { var w = fh.querySelector('[data-cqtec]'); if (w) try { w.focus({ preventScroll: true }); } catch (e) { /* sem foco */ } }
      return;
    }
    if (!nh) return;
    var ncid = nh.getAttribute('data-cid'), npid = nh.getAttribute('data-pid'), nsvc = nh.getAttribute('data-svc'), ne = E[chNc(ncid, npid, nsvc)] || {}, nx = A.acha(ncid, npid, nsvc);
    if (!nx || !nx.sv || !ne.sel || !A.pode(nx.c) || figDe(nx.sv, ne.sel) !== d.n) return;
    var nnovo = doArrasto(cq, d, lugDe(nx.sv, ne.sel), nh._partes, nh._vista || ne.vista, nh._esc);
    if (!nnovo || !poe(ncid, npid, nsvc, ne.sel, nnovo)) { montaNc(nh); return; }   // (Neon) sem gravar, o desenho volta ao lugar de verdade
    setTimeout(function () {   // o app redesenha o cartão (e o .ncq novo é montado)
      var hn = [].filter.call(document.querySelectorAll('.ncq[data-cid]'), function (q) { return q.getAttribute('data-cid') === ncid && q.getAttribute('data-pid') === npid && q.getAttribute('data-svc') === nsvc; })[0];
      if (hn && !hn.getAttribute('data-ok')) montaNc(hn);
      var w = d.tecla && hn && hn.querySelector('[data-cqtec]'); if (w) try { w.focus({ preventScroll: true }); } catch (e) { /* sem foco */ }
    }, 0);
  });

  // monta os croquis dos cartões que o app acabou de desenhar (e redesenha os montados quando o cadastro chega)
  function monta(tudo) {
    if (!A) return;
    [].forEach.call(document.querySelectorAll(tudo ? '.ncq[data-cid]' : '.ncq[data-cid]:not([data-ok])'), function (h) { montaNc(h); });
    if (tudo) {
      [].forEach.call(document.querySelectorAll('[data-ncq-foto]'), function (h) { if (h._ncq && !h.hidden) cartaoFoto(h, { cid: h._ncq.cid, pid: h._ncq.pid, svc: h._ncq.svc }, h._ncq.fid); });
      var jh = document.querySelector('.ncq-jan'); if (jh && J && !J.baixando) montaJanela(jh);
    }
  }
  // a foto saiu da NC (descartada na tela da foto, × do cartão): o estado de tela dela some
  function esquece(fid) { delete FT[fid]; Object.keys(E).forEach(function (k) { if (E[k].sel === fid) E[k].sel = null; }); }
  function limpa() { E = {}; FT = {}; J = null; [].forEach.call(document.querySelectorAll('.ncq-amp'), function (z) { z.remove(); }); }   // (Neon) a camada ampliada não fica para a próxima conta
  window.NcCroqui = { init: function (api) { A = api; }, monta: monta, mini: miniNc, cartaoFoto: cartaoFoto, janela: janela, esquece: esquece, limpa: limpa, _t: { todasFotos: todasFotos, E: function () { return E; }, FT: function () { return FT; } } };
})();
