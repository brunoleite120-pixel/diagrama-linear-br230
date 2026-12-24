/* v458 (23/12/2026): lê o relatório fotográfico que a Sinalisa entrega em cada medição do 709 (um PDF do Excel: duas colunas por página,
   três fotos por serviço, e embaixo de cada foto as coordenadas, o km e o nome do serviço). Só lê: não grava nem envia nada.
   Uso: SupP06Fotos.ler(bytes, pdfjs) -> { med, contrato, serv: [{ pg, serv, km, co: [lat, lon], kms, fotos: [{ rot, w, h, bytes, mini }] }], soltas }
        SupP06Fotos.monta(páginas) -> a parte sem imagem (texto e lugar), para os testes. km é o do contrato, como está no PDF.
   Uma página = { w, h, tx: [{ x, y, t }], im: [{ x0, y0, x1, y1, id }] }, com y contado do alto da folha. */
(function (raiz) {
  'use strict';
  var ROT = { ANTES: 'Antes', DURANTE: 'Durante', DEPOIS: 'Depois' }, ORD = ['Antes', 'Durante', 'Depois'];
  function num(t) { return Number(String(t).replace(',', '.')); }
  // junta os pedaços do nome do serviço: o Excel parte a palavra no meio da célula ("Recomposiçã" + "o")
  function junta(l) { return l.map(function (z) { return z.t; }).join(' ').replace(/\s+/g, ' ').replace(/ç[ãõ] (o|es)\b/g, function (m) { return m.replace(' ', ''); }).trim(); }
  function monta(pags) {
    var o = { med: null, contrato: '', serv: [], soltas: 0, perd: 0 };
    pags.forEach(function (p, pi) {
      var todo = p.tx.map(function (z) { return z.t; }).join(' '), m;
      if (o.med == null && (m = /(\d{1,3})\s*ª/.exec(todo))) o.med = Number(m[1]);
      if (!o.contrato && (m = /(\d{5}\/\d{4})/.exec(todo))) o.contrato = m[1];
      var marc = p.tx.filter(function (z) { return ROT[z.t.trim().toUpperCase()]; }).map(function (z) { return { y: z.y, r: ROT[z.t.trim().toUpperCase()] }; }).sort(function (a, b) { return a.y - b.y; });
      var gr = p.im.filter(function (i) { return i.x1 - i.x0 > p.w * 0.17 && i.y1 - i.y0 > p.h * 0.08 && (i.x1 - i.x0) / (i.y1 - i.y0) < 3; });
      // cada foto tem o rótulo "Coordenadas" embaixo: rótulo a mais é foto que o leitor não achou
      var rot0 = p.tx.filter(function (z) { return /^\s*coordenadas\s*$/i.test(z.t); }).length; if (rot0 > gr.length) o.perd += rot0 - gr.length;
      [0, 1].forEach(function (c) {
        var col = gr.filter(function (i) { return ((i.x0 + i.x1) / 2 > p.w / 2) === !!c; }).sort(function (a, b) { return a.y0 - b.y0; }), at = null;
        col.forEach(function (i, k) {
          var lim = k + 1 < col.length ? Math.min(i.y1 + 48, col[k + 1].y0) : i.y1 + 48, L = i.x1 - i.x0;
          var em = p.tx.filter(function (z) { return z.y > i.y1 - 2 && z.y < lim && z.x > i.x0 - 14 && z.x < i.x1 + 24 && !ROT[z.t.trim().toUpperCase()]; }).sort(function (a, b) { return Math.abs(a.y - b.y) > 2.5 ? a.y - b.y : a.x - b.x; });
          var t = em.map(function (z) { return z.t; }).join(' '), kms = t.match(/(?:^|\s)(\d{3},\d{2,3})(?=\s|$)/g), co = (t.match(/(?:^|\s)-?(\d{1,2},\d{4,8})(?=\s|$)/g) || []).map(function (x) { return num(x.trim()); });
          var sv = junta(em.filter(function (z) { return z.x > i.x0 + L * 0.6 && !/^(servi[çc]o|coordenadas|localiza[çc][ãa]o|km)$/i.test(z.t.trim()) && /[a-zà-ú]{2}/i.test(z.t); }));
          var r = marc.filter(function (z) { return z.y < i.y0 + 6; }).pop(), rot = r ? r.r : ORD[k % 3];
          if (!at || at.fotos.some(function (f) { return f.rot === rot; })) { at = { pg: pi + 1, serv: '', km: null, co: [], kms: [], nomes: [], fotos: [] }; o.serv.push(at); }
          at.fotos.push({ rot: rot, pg: pi, id: i.id });
          if (kms) at.kms.push(num(kms[kms.length - 1].trim()));
          if (sv) { at.nomes.push(sv); at.serv = sv; } if (co.length >= 2) at.co = co.slice(0, 2);
        });
      });
    });
    o.serv.forEach(function (s) { s.fotos.sort(function (a, b) { return ORD.indexOf(a.rot) - ORD.indexOf(b.rot); }); s.km = s.kms.length ? s.kms[s.kms.length - 1] : null; s.kmDif = s.kms.some(function (k) { return Math.abs(k - s.km) > 0.005; }); s.nomeDif = s.nomes.some(function (n) { return nome(n) !== nome(s.serv); }); });
    var bons = o.serv.filter(function (s) { return s.serv && s.km != null; }); o.soltas = o.serv.length - bons.length; o.serv = bons;
    return o;
  }
  function vezes(a, b) { return [a[0] * b[0] + a[2] * b[1], a[1] * b[0] + a[3] * b[1], a[0] * b[2] + a[2] * b[3], a[1] * b[2] + a[3] * b[3], a[0] * b[4] + a[2] * b[5] + a[4], a[1] * b[4] + a[3] * b[5] + a[5]]; }
  // onde está cada imagem da página, pela lista de comandos do desenho
  function lugares(ops, O, vp) {
    var m = vp.transform.slice(), pilha = [], out = [];
    ops.fnArray.forEach(function (fn, i) {
      var a = ops.argsArray[i];
      if (fn === O.save) pilha.push(m.slice()); else if (fn === O.restore) { if (pilha.length) m = pilha.pop(); }
      else if (fn === O.transform) m = vezes(m, a);
      else if (fn === O.paintFormXObjectBegin) { pilha.push(m.slice()); if (a && a[0]) m = vezes(m, a[0]); }
      else if (fn === O.paintFormXObjectEnd) { if (pilha.length) m = pilha.pop(); }
      else if (fn === O.paintImageXObject) { var xs = [m[4], m[4] + m[0], m[4] + m[2], m[4] + m[0] + m[2]], ys = [m[5], m[5] + m[1], m[5] + m[3], m[5] + m[1] + m[3]]; out.push({ id: a[0], x0: Math.min.apply(null, xs), x1: Math.max.apply(null, xs), y0: Math.min.apply(null, ys), y1: Math.max.apply(null, ys) }); }
    });
    return out;
  }
  function tela(w, h) { var c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
  function jpg(c, q) { return new Promise(function (ok, no) { c.toBlob(function (b) { if (!b) return no(new Error('a foto não abriu')); b.arrayBuffer().then(function (a) { ok(new Uint8Array(a)); }, no); }, 'image/jpeg', q); }); }
  // a imagem do pdf.js (bitmap ou os pontos) num canvas
  function noCanvas(im) {
    var c = tela(im.width, im.height), g = c.getContext('2d'); if (im.bitmap) { g.drawImage(im.bitmap, 0, 0); return c; }
    var d = im.data; if (!d) throw new Error('a foto não abriu'); var n = Math.round(d.length / (im.width * im.height)); if (n !== 3 && n !== 4) throw new Error('foto num formato que o site não lê');
    var o = g.createImageData(im.width, im.height); for (var i = 0, j = 0; i < o.data.length; i += 4, j += n) { o.data[i] = d[j]; o.data[i + 1] = d[j + 1]; o.data[i + 2] = d[j + 2]; o.data[i + 3] = 255; }
    g.putImageData(o, 0, 0); return c;
  }
  function pega(p, id) { return new Promise(function (ok, no) { var t = setTimeout(function () { no(new Error('a foto demorou demais para abrir')); }, 20000), st = /^g_/.test(id) ? p.commonObjs : p.objs; st.get(id, function (x) { clearTimeout(t); if (x) ok(x); else no(new Error('a foto não abriu')); }); }); }
  function ler(bytes, L) {
    var tar = L.getDocument({ data: bytes.slice(), verbosity: 0, disableFontFace: true, isEvalSupported: false, enableXfa: false, stopAtErrors: false });
    return tar.promise.then(function (d) {
      if (d.numPages > 80) { var eg = new Error('o PDF tem ' + d.numPages + ' páginas: não parece o relatório fotográfico do mês'); eg.nao = 1; throw eg; }
      // uma página por vez: lê, tira as fotos e solta a memória antes da seguinte (o celular não aguenta todas abertas)
      var o = { med: null, contrato: '', serv: [], soltas: 0, perd: 0 }, c = Promise.resolve();
      var solta = function (cv) { if (cv) { cv.width = 0; cv.height = 0; } };
      var uma = function (p, i) {
        var vp = p.getViewport({ scale: 1 });
        return Promise.all([p.getTextContent(), p.getOperatorList()]).then(function (r) {
          var y = monta([{ w: vp.width, h: vp.height, im: lugares(r[1], L.OPS, vp), tx: r[0].items.filter(function (z) { return z.str && z.str.trim(); }).map(function (z) { var q = vp.convertToViewportPoint(z.transform[4], z.transform[5]); return { x: q[0], y: q[1], t: z.str }; }) }]), f = Promise.resolve();
          if (o.med == null) o.med = y.med; if (!o.contrato) o.contrato = y.contrato; o.soltas += y.soltas; o.perd += y.perd;
          y.serv.forEach(function (s) { s.pg = i; o.serv.push(s); s.fotos.forEach(function (x) {
            f = f.then(function () { return pega(p, x.id); }).then(function (im) {
              var cv = noCanvas(im), e = Math.min(1, 1200 / cv.width), g = cv; if (e < 1) { g = tela(Math.round(cv.width * e), Math.round(cv.height * e)); g.getContext('2d').drawImage(cv, 0, 0, g.width, g.height); }
              var mi = tela(240, Math.round(240 * cv.height / cv.width)); mi.getContext('2d').drawImage(cv, 0, 0, mi.width, mi.height);
              x.w = g.width; x.h = g.height; x.mini = mi.toDataURL('image/jpeg', 0.75); solta(mi); if (g !== cv) solta(cv);
              return jpg(g, 0.9).then(function (b) { solta(g); return b; }, function (er) { solta(g); throw er; });
            }).then(function (b) { x.bytes = b; delete x.id; }, function (er) { x.erro = (er && er.message) || 'a foto não abriu'; delete x.id; });
          }); });
          return f;
        }).then(function () { try { p.cleanup(); } catch (e) { /* a página ainda desenha: solta no fim, com o documento */ } });
      };
      for (var i = 1; i <= d.numPages; i++) (function (i) { c = c.then(function () { return d.getPage(i); }).then(function (p) { return uma(p, i); }); })(i);
      return c.then(function () { return o; });
    }).then(function (o) { return tar.destroy().then(function () { return o; }, function () { return o; }); }, function (e) { var x = function () { throw e; }; return tar.destroy().then(x, x); });
  }

  // ---------------------------------------------------------------- o nome do serviço e a conferência com a medição
  // [o que está escrito no PDF, o nome do serviço na medição do 709, o nome para o relatório]
  var REGRAS = [[/marco/, /marco quil/, 'Marco quilométrico novo'], [/adve/, /^placa de advert/, 'Placa de advertência nova'], [/regulament/, /^placa de regulament/, 'Placa de regulamentação nova'], [/indica[çc]/, /^placa (de indica|em aço, pel|aérea)/, 'Placa de indicação nova'],
    [/ro[çc]ada.*defensa/, /^roçada/, 'Roçada nas defensas'], [/ro[çc]ada.*placa/, /^roçada/, 'Roçada nas placas'], [/ro[çc]ada/, /^roçada/, 'Roçada'], [/defensa dupla/, /^defensa.*dupla/, 'Defensa dupla nova'], [/defensa simples/, /^defensa.*simples/, 'Defensa simples nova'], [/ancoragem/, /^ancoragem/, 'Ancoragem de defensa'],
    [/recomposi.*placa/, /^recomposição de placa/, 'Recomposição de placa'], [/pintura manual/, /setas|zebrad/, 'Pintura manual'], [/(manuten|recompos).*(sinaliza|silaniza|pintura)/, /^manutenção.*pintura/, 'Recomposição da pintura'], [/pintura de faixa/, /pintura de faixa/, 'Pintura de faixa'],
    [/tach[õo]/, /^tachão/, 'Tachões novos'], [/tacha/, /^tacha /, 'Tachas novas'], [/suporte/, /^suporte/, 'Suporte de placa']];
  function regra(sv) { var t = String(sv || '').toLowerCase(); return REGRAS.filter(function (r) { return r[0].test(t); })[0] || null; }
  var LADO = { be: 'bordo esquerdo', bd: 'bordo direito', eixo: 'eixo', bordo: 'bordo', bordos: 'bordos', ld: 'LD', le: 'LE' };
  function nome(sv) {
    var r = regra(sv), m = /\s[-–]\s*([^-–]+)$/.exec(sv || ''), l = m ? m[1].trim() : ''; if (!r) return String(sv || '').replace(/^(execu[çc][ãa]o|implanta[çc][ãa]o) de /i, '').replace(/^./, function (c) { return c.toUpperCase(); });
    if (/^sinaliza/i.test(sv) || !l) return r[2]; return r[2] + ', ' + (LADO[l.toLowerCase()] || l.toLowerCase());
  }
  // a ocorrência da medição mais perto do km: { d, cod } ou null. kmS é o km do site; oc = [n, código, km inicial, km final, …]; nomes = { código: nome }
  function perto(sv, kmS, oc, nomes) {
    var r = regra(sv), b = null; if (!r) return null;
    oc.forEach(function (z) { if (z[2] == null || !r[1].test(String(nomes[z[1]] || '').toLowerCase())) return; var a = Number(z[2]), f = z[3] == null ? a : Number(z[3]), d = Math.max(0, Math.min(a, f) - kmS, kmS - Math.max(a, f)); if (!b || d < b.d) b = { d: d, cod: String(z[1]) }; });
    return b;
  }
  raiz.SupP06Fotos = { ler: ler, monta: monta, nome: nome, regra: regra, perto: perto, PERTO: 0.2 };
})(typeof window !== 'undefined' ? window : globalThis);
