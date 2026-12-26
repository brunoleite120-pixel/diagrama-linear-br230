/* v445 (22/12/2026, canvas "O que o site pode preencher", parte 1): os relatórios semanais da UL na medição da supervisora.
   1) lê os PDFs do semanal (saem do Word) neste computador: período, contratos, serviços executados e fotos com legenda;
   2) junta as semanas do mês por contrato, para a pessoa conferir (página "Relatórios semanais", aberta por Dados do mês);
   3) guarda os serviços nos Textos do mês e monta as folhas de fotos (4 por folha), que vão para o anexo do relatório no Drive.
   O texto vem do pdf.js e as fotos do pdf-lib (os dois que o site já usa). O PDF do semanal não é enviado a lugar nenhum.
   Tudo o que é do banco e do Drive chega por supervisora.js, no objeto x (semCtx()). */
(function (raiz) {
  'use strict';
  function P() { var x = raiz.PDFLib; if (!x) throw new Error('a biblioteca de PDF não carregou'); return x; }
  function semAc(t) { return String(t || '').normalize('NFD').replace(/[\u0300-\u036f]/g, ''); }
  function norm(t) { return semAc(t).replace(/\s+/g, ' ').toUpperCase().trim(); }
  function letras(t) { return semAc(t).toLowerCase().replace(/[^a-z0-9]/g, ''); }
  function limpa(t) { return String(t || '').replace(/\s+/g, ' ').replace(/^[\s•●▪·\uf0b7\uf0a7*\-–]+/, '').replace(/[\s;.,]+$/, '').trim(); }
  // "02 00558/2025", "02.00558/2025", "0 2 00558 / 2025" → { n: '558', ano: '2025' }
  function numCt(t) { var m = /0*(\d{3})\s*\/\s*(\d{4})/.exec(String(t || '').replace(/(\d)\s+(?=[\d/])/g, '$1')); return m ? { n: m[1], ano: m[2] } : null; }

  // ---------------------------------------------------------------- o texto da página em linhas: [{ y, t, it: [{ x, x2, s }] }], de cima para baixo
  function linhas(tc) {
    var ls = [];
    tc.items.forEach(function (i) {
      if (!i.str || !i.str.trim()) return;
      var x = i.transform[4], y = i.transform[5], h = Math.abs(i.transform[3]) || i.height || 10, l = null;
      for (var k = ls.length - 1; k >= 0 && k > ls.length - 40; k--) if (Math.abs(ls[k].y - y) < 3) { l = ls[k]; break; }
      if (!l) { l = { y: y, it: [] }; ls.push(l); }
      l.it.push({ x: x, x2: x + (i.width || 0), s: i.str, h: h });
    });
    ls.forEach(function (l) { l.it.sort(function (a, b) { return a.x - b.x; }); l.t = junta(l.it); });
    return ls.sort(function (a, b) { return b.y - a.y; });
  }
  function junta(it) {
    var o = '', f = null;
    it.forEach(function (i) { if (f != null && i.x - f > i.h * 0.14 && !/\s$/.test(o) && !/^\s/.test(i.s)) o += ' '; o += i.s; f = i.x2; });
    return o.replace(/\s+/g, ' ').trim();
  }

  // ---------------------------------------------------------------- onde cada imagem está na página: anda pelo conteúdo só atrás de q, Q, cm e Do
  function mult(a, b) { return [a[0] * b[0] + a[1] * b[2], a[0] * b[1] + a[1] * b[3], a[2] * b[0] + a[3] * b[2], a[2] * b[1] + a[3] * b[3], a[4] * b[0] + a[5] * b[2] + b[4], a[4] * b[1] + a[5] * b[3] + b[5]]; }
  function bytesDe(st) { var L = P(); return st instanceof L.PDFRawStream ? L.decodePDFRawStream(st).decode() : st && st.getUnencodedContents ? st.getUnencodedContents() : new Uint8Array(0); }
  function conteudo(doc, no) {
    var L = P(), c = no.Contents(); if (!c) return new Uint8Array(0);
    var l = c instanceof L.PDFArray ? c.asArray().map(function (r) { return doc.context.lookup(r); }) : [c];
    l = l.map(bytesDe); var n = l.reduce(function (a, b) { return a + b.length + 1; }, 0), u = new Uint8Array(n), o = 0;
    l.forEach(function (b) { u.set(b, o); o += b.length; u[o++] = 10; }); return u;
  }
  function branco(c) { return c === 32 || c === 10 || c === 13 || c === 9 || c === 12 || c === 0; }
  function delim(c) { return branco(c) || c === 40 || c === 41 || c === 60 || c === 62 || c === 91 || c === 93 || c === 47 || c === 37 || c === 123 || c === 125; }
  function andaIm(doc, u, res, ctm, out, nivel) {
    var L = P(), i = 0, n = u.length, pil = [], ops = [], c, j;
    var xo = res && res.lookup(L.PDFName.of('XObject')); if (!(xo instanceof L.PDFDict)) return;
    while (i < n) {
      c = u[i];
      if (branco(c) || c === 91 || c === 93 || c === 123 || c === 125 || c === 41) { i++; continue; }
      if (c === 37) { while (i < n && u[i] !== 10 && u[i] !== 13) i++; continue; }
      if (c === 40) { var nv = 1; i++; while (i < n && nv) { if (u[i] === 92) i++; else if (u[i] === 40) nv++; else if (u[i] === 41) nv--; i++; } ops.push(null); continue; }
      if (c === 60) { if (u[i + 1] === 60) { i += 2; continue; } while (i < n && u[i] !== 62) i++; i++; ops.push(null); continue; }
      if (c === 62) { i++; continue; }
      j = i + 1; while (j < n && !delim(u[j])) j++;
      var t = ''; for (var k = i; k < j; k++) t += String.fromCharCode(u[k]);
      i = j;
      if (c === 47) { ops.push(t); continue; }
      if (/^[+\-.\d]/.test(t)) { ops.push(parseFloat(t)); continue; }
      if (t === 'q') pil.push(ctm);
      else if (t === 'Q') { if (pil.length) ctm = pil.pop(); }
      else if (t === 'cm') { var m = ops.slice(-6); if (m.length === 6 && m.every(function (v) { return typeof v === 'number' && isFinite(v); })) ctm = mult(m, ctm); }
      else if (t === 'BI') { while (i < n && !(u[i] === 69 && u[i + 1] === 73 && branco(u[i - 1]) && (i + 2 >= n || branco(u[i + 2])))) i++; i += 2; }
      else if (t === 'Do') {
        var nm = ops[ops.length - 1], chv = typeof nm === 'string' ? L.PDFName.of(nm.slice(1)) : null, ref = chv && xo.get(chv), ob = ref && doc.context.lookup(ref);
        if (ob && ob.dict) {
          var st = String(ob.dict.lookup(L.PDFName.of('Subtype')) || '');
          if (st === '/Image') {
            var xs = [ctm[4], ctm[4] + ctm[0], ctm[4] + ctm[2], ctm[4] + ctm[0] + ctm[2]], ys = [ctm[5], ctm[5] + ctm[1], ctm[5] + ctm[3], ctm[5] + ctm[1] + ctm[3]];
            out.push({ obj: ob, x0: Math.min.apply(null, xs), x1: Math.max.apply(null, xs), y0: Math.min.apply(null, ys), y1: Math.max.apply(null, ys) });
          } else if (st === '/Form' && nivel < 5) {
            var mt = ob.dict.lookup(L.PDFName.of('Matrix')), ma = mt instanceof L.PDFArray && mt.size() === 6 ? mt.asArray().map(function (v) { v = doc.context.lookup(v); return v && v.asNumber ? v.asNumber() : 0; }) : [1, 0, 0, 1, 0, 0];
            var rs = ob.dict.lookup(L.PDFName.of('Resources'));
            andaIm(doc, bytesDe(ob), rs instanceof L.PDFDict ? rs : res, mult(ma, ctm), out, nivel + 1);
          }
        }
      }
      ops = [];
    }
  }
  function num(v) { return v && v.asNumber ? v.asNumber() : 0; }
  function marca(b) { var h = 0x811c9dc5, g = 5381, i; for (i = 0; i < b.length; i++) { h = Math.imul(h ^ b[i], 16777619) >>> 0; g = (Math.imul(g, 33) + b[i]) >>> 0; } return h.toString(36) + g.toString(36); }
  function tela(w, h) { var c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
  function paraBlob(cv) { return new Promise(function (ok, no) { cv.toBlob(function (b) { if (b) ok(b); else no(new Error('a foto não abriu')); }, 'image/jpeg', 0.88); }).then(function (b) { return b.arrayBuffer(); }).then(function (a) { return new Uint8Array(a); }); }
  // o JPEG da foto: o próprio arquivo dela (sem perder qualidade); outro formato é redesenhado
  function jpeg(ob) {
    var L = P(), d = ob.dict, f = d.lookup(L.PDFName.of('Filter')), fs = !f ? [] : f instanceof L.PDFArray ? f.asArray().map(String) : [String(f)];
    var w = num(d.lookup(L.PDFName.of('Width'))), h = num(d.lookup(L.PDFName.of('Height'))), cs = d.lookup(L.PDFName.of('ColorSpace')), cor = !cs ? 3 : 0;
    if (cs instanceof L.PDFArray) { var a0 = String(cs.lookup(0)), s1 = a0 === '/ICCBased' ? cs.lookup(1) : null; cor = s1 && s1.dict ? num(s1.dict.lookup(L.PDFName.of('N'))) : a0 === '/CalRGB' ? 3 : a0 === '/CalGray' ? 1 : 0; }
    else if (cs) cor = String(cs) === '/DeviceRGB' ? 3 : String(cs) === '/DeviceGray' ? 1 : 0;
    if (fs.length === 1 && fs[0] === '/DCTDecode' && (cor === 1 || cor === 3)) return Promise.resolve({ b: new Uint8Array(ob.contents), w: w, h: h });
    if (!raiz.SupFotos || !raiz.SupFotos.abre) return Promise.resolve(null);
    return raiz.SupFotos.abre(ob).then(function (bm) {
      if (!bm) return null;
      var e = Math.min(1, 1200 / Math.max(bm.width, bm.height)), cv = tela(Math.max(1, Math.round(bm.width * e)), Math.max(1, Math.round(bm.height * e)));
      cv.getContext('2d').drawImage(bm, 0, 0, cv.width, cv.height); if (bm.close) bm.close();
      return paraBlob(cv).then(function (b) { return { b: b, w: cv.width, h: cv.height }; });
    });
  }

  // ---------------------------------------------------------------- a legenda: "Descrição: …" logo abaixo da foto, na mesma coluna (pode ocupar mais de uma linha)
  function legenda(ls, f, abaixo, larg) {
    var meio = (f.x0 + f.x1) / 2, fim = abaixo != null ? abaixo : f.y0 - 140, uma = f.x1 - f.x0 < larg * 0.55 && Math.abs(meio - larg / 2) > larg * 0.1, esq = meio < larg / 2, c0 = uma ? (esq ? 0 : larg / 2 - 6) : 0, c1 = uma && esq ? larg / 2 + 6 : larg,   // a coluna da foto: metade da folha (a foto em pé é mais estreita que a legenda; a foto sozinha no meio usa a folha toda)
      dentro = function (i) { var m = (i.x + i.x2) / 2; return m >= c0 && m <= c1; };
    for (var k = 0; k < ls.length; k++) {
      var l = ls[k]; if (l.y > f.y0 + 4 || l.y < fim) continue;
      // só os textos da coluna da foto; dentro dela, separa em cada "Descrição"
      var cel = [], at = null;
      l.it.filter(dentro).forEach(function (i) { if (/^\s*descri/i.test(semAc(i.s))) { at = { x: i.x, x2: i.x2, it: [] }; cel.push(at); } if (at) { at.it.push(i); at.x2 = Math.max(at.x2, i.x2); } });
      if (!cel.length) continue;
      var m = null; cel.forEach(function (c) { var d = Math.abs((c.x + c.x2) / 2 - meio); if (!m || d < m.d) m = { d: d, c: c }; });
      var t = junta(m.c.it).replace(/^descri\S*\s*:?\s*/i, '');
      for (var q = k + 1, y = l.y; q < ls.length && y - ls[q].y < 20 && ls[q].y > fim; q++) {   // a continuação da legenda
        var co = ls[q].it.filter(dentro), tx = junta(co); if (!tx) continue;
        if (/^FOTO\b/.test(norm(tx)) || /^DESCRI/.test(norm(tx)) || /^PAGINA \d/.test(norm(tx))) break;
        t += ' ' + tx; y = ls[q].y;
      }
      return limpa(t);
    }
    return '';
  }

  // ---------------------------------------------------------------- lê um semanal: { nome, num, pags, ini, fim, cts: { '558': { ano, serv: [], fotos: [{ leg, pag, b, w, h, m }] } }, avisos: [] }
  var DT = /(\d\d)\s*[\/.]\s*(\d\d)\s*[\/.]\s*(\d{4})\s*(?:a|à|ate|até|-|–)\s*(\d\d)\s*[\/.]\s*(\d\d)\s*[\/.]\s*(\d{4})/i;
  function ler(bytes, nome, L, prog) {
    var R = { nome: nome, num: (/^\s*(\d{2,3})\b/.exec(nome) || [])[1] || '', pags: 0, ini: '', fim: '', cts: {}, avisos: [], semCt: 0 }, cab = null, lendo = false, acabou = false, dx, doc, i = 0, semLer = 0;
    var de = function (c) { var o = R.cts[c.n] || (R.cts[c.n] = { ano: c.ano, serv: [], fotos: [], aberto: '' }); if (o.ano !== c.ano) R.avisos.push('CT ' + c.n + ': o ano aparece como ' + o.ano + ' e como ' + c.ano); return o; };
    return P().PDFDocument.load(bytes, { ignoreEncryption: true, updateMetadata: false, throwOnInvalidObject: false }).then(function (d) {
      if (d.isEncrypted) throw new Error('está protegido por senha'); dx = d;
      return L.getDocument({ data: bytes.slice(0), isEvalSupported: false }).promise;
    }).then(function (d) { doc = d; R.pags = d.numPages; return pagina(); }).then(function () {
      if (!R.ini) throw new Error('não achei o período na capa ("01/06/2026 à 06/06/2026"): é mesmo um relatório semanal?');
      if (R.fim < R.ini) throw new Error('o período da capa está invertido');
      if (!Object.keys(R.cts).length) throw new Error('não achei nenhum contrato (o PDF é uma imagem digitalizada?)');
      var na = /(\d\d)[.\-_](\d\d)(?:[.\-_]\d{2,4})?\s*(?:a|à|ate|até|-)\s*(\d\d)[.\-_](\d\d)/i.exec(nome);
      if (na && (na[1] + na[2] !== R.ini.slice(8) + R.ini.slice(5, 7) || na[3] + na[4] !== R.fim.slice(8) + R.fim.slice(5, 7))) R.avisos.push('o nome do arquivo diz ' + na[1] + '/' + na[2] + ' a ' + na[3] + '/' + na[4] + ' e a capa diz outra semana: vale a capa');
      if (semLer) R.avisos.push(semLer + (semLer === 1 ? ' foto não abriu' : ' fotos não abriram'));
      if (R.semCt) R.avisos.push(R.semCt + (R.semCt === 1 ? ' foto está' : ' fotos estão') + ' numa folha sem o número do contrato');
      Object.keys(R.cts).forEach(function (n) { var c = R.cts[n]; c.serv = c.serv.map(limpa).filter(function (s, k, l) { return s && !/^sem atividades?/i.test(s) && l.map(letras).indexOf(letras(s)) === k; }); });
      R.avisos = R.avisos.filter(function (a, k, l) { return l.indexOf(a) === k; });
      return R;
    }).then(function (r) { try { doc.destroy(); } catch (e) { /* já fechado */ } return r; }, function (e) { try { if (doc) doc.destroy(); } catch (x) { /* já fechado */ } throw e; });

    function pagina() {
      if (i >= R.pags) return Promise.resolve();
      i++; if (prog && i % 4 === 1) prog(i, R.pags);
      return doc.getPage(i).then(function (pg) { return pg.getTextContent().then(function (tc) { pg.cleanup(); return linhas(tc); }); }).then(function (ls) {
        var tx = ls.map(function (l) { return l.t; }).join(' '), N = norm(tx);
        if (i < 3 && !R.ini) { var m = DT.exec(tx); if (m) { R.ini = m[3] + '-' + m[2] + '-' + m[1]; R.fim = m[6] + '-' + m[5] + '-' + m[4]; } }
        // a folha de fotos tem a faixa "RELATÓRIO FOTOGRÁFICO" sozinha na linha (citar o relatório num serviço não conta)
        if (ls.some(function (l) { return /^RELATORIO FOTOGRAFICO\s*([-–:].*\D)?$/.test(norm(l.t)); })) { lendo = false; return folha(ls); }
        if (!acabou) servicos(ls);
      }).then(pagina);
    }
    function folha(ls) {
      var pag = dx.getPage(i - 1), out = [], larg = pag.getWidth(), c = null;
      ls.some(function (l, k) { if (!/\bCONTRATO\b/.test(norm(l.t))) return false; var tx = l.t.slice(l.t.search(/contrato/i)); c = numCt(tx) || numCt(tx + ' ' + (ls[k + 1] ? ls[k + 1].t : '')); return !!c; });
      try { andaIm(dx, conteudo(dx, pag.node), pag.node.Resources(), [1, 0, 0, 1, 0, 0], out, 0); } catch (e) { semLer++; return; }
      var fs = out.filter(function (f, k) { var w = f.x1 - f.x0, h = f.y1 - f.y0; return w > 75 && h > 90 && w < larg * 0.9 && !out.slice(0, k).some(function (g) { return g.obj === f.obj && Math.abs(g.x0 - f.x0) < 2 && Math.abs(g.y0 - f.y0) < 2; }); });
      fs.sort(function (a, b) { return Math.abs(a.y1 - b.y1) > 20 ? b.y1 - a.y1 : a.x0 - b.x0; });
      if (!c) { R.semCt += fs.length; return; }
      var o = de(c), cad = Promise.resolve();
      fs.forEach(function (f) {
        var prox = fs.filter(function (g) { return g.y1 < f.y0 && g.x1 > f.x0 && g.x0 < f.x1; }).sort(function (a, b) { return b.y1 - a.y1; })[0];
        var leg = legenda(ls, f, prox ? prox.y1 : null, larg);
        cad = cad.then(function () { return jpeg(f.obj); }).then(function (j) { if (!j) { semLer++; return; } o.fotos.push({ leg: leg, pag: i, b: j.b, w: j.w, h: j.h, m: marca(j.b) }); }, function () { semLer++; });
      });
      return cad;
    }
    function servicos(ls) {
      for (var k = 0; k < ls.length; k++) {
        var l = ls[k].t, n = norm(l);
        if (/^PLANEJAMENTO DA PROXIMA SEMANA/.test(n)) { acabou = true; return; }
        if (/^PAGINA \d+( DE \d+)?$/.test(n)) continue;   // o rodapé dos semanais desde outubro
        var novo = /^[•●▪·\uf0b7\uf0a7\-–]/.test(l);
        // o título do contrato: "CONTRATO Nº 02 00558/2025", com ou sem o "Nº", ou com o número na linha de baixo. Só troca de contrato com o número lido
        if (!novo && /\bCONTRATO\s*(N\s*[º°O]?\s*\.?)?\s*[:\-–]?\s*(\d|$)/.test(n)) { var cn = numCt(l.slice(semAc(l).toLowerCase().lastIndexOf('contrato')) + ' ' + (ls[k + 1] ? ls[k + 1].t : '')); if (cn) { cab = cn; lendo = false; de(cab); continue; } }
        if (/^SERVICOS EXECUTADOS\s*:?$/.test(n)) { lendo = !!cab; continue; }
        if (!lendo) continue;
        var t = l.replace(/^[•●▪·\uf0b7\uf0a7\-–]\s*/, '').trim(), so = t.replace(/[^A-Za-zÀ-ú]/g, '');
        // o título da seção seguinte (LOTE 02…, PONTOS CRÍTICOS KMS…), todo em maiúsculas, encerra a lista
        if (/^LOTE\b/.test(n) || /^PONTOS CRITICOS/.test(n) || (!novo && so.length > 14 && so === so.toUpperCase())) { lendo = false; continue; }
        if (!t) continue;
        var sv = de(cab).serv; if (novo || !sv.length || /[;.]$/.test(sv[sv.length - 1])) sv.push(t); else sv[sv.length - 1] += ' ' + t;
      }
    }
  }

  // ================================================================ as folhas de fotos: 4 por folha, no modelo do relatório fotográfico da UL.
  // A folha tem a largura do texto do Word (453,5 pt): o sup-pdf.js a põe na página reservada em tamanho real, com o cabeçalho e o rodapé do Word
  var FOLHA = [453.5, 600];
  function folhas(o) {   // o: { num: '02 00558/2025', emp, fotos: [{ b, leg }], prog }
    var L = P(), doc, F, B, cinza = L.rgb(0.85, 0.85, 0.85), pto = L.rgb(0.07, 0.07, 0.07), W = FOLHA[0] - 1, X = 0.5, n = o.fotos.length;
    // a fonte padrão do PDF só tem as letras do Windows: o que ela não tem vira a letra sem acento ou sai
    var latim = function (t) { return String(t || '').replace(/[^\u0020-\u007e\u00a0-\u00ff\u2013\u2014\u2018\u2019\u201c\u201d\u2022\u2026]/g, function (c) { return semAc(c).replace(/[^\u0020-\u007e]/g, ''); }).replace(/\s+/g, ' ').trim(); };
    var quebra = function (t, f, tam, larg, max) {
      var out = [], at = ''; latim(t).split(' ').forEach(function (p) {
        while (f.widthOfTextAtSize(p, tam) > larg) { var c = p.length - 1; while (c > 1 && f.widthOfTextAtSize(p.slice(0, c), tam) > larg) c--; if (at) { out.push(at); at = ''; } out.push(p.slice(0, c)); p = p.slice(c); }
        var j = at ? at + ' ' + p : p; if (f.widthOfTextAtSize(j, tam) <= larg) at = j; else { out.push(at); at = p; } });
      if (at) out.push(at);
      if (out.length > max) { out = out.slice(0, max); var u = out[max - 1]; while (u && f.widthOfTextAtSize(u + '…', tam) > larg) u = u.slice(0, -1); out[max - 1] = u + '…'; }
      return out;
    };
    return L.PDFDocument.create().then(function (d) { doc = d; doc.setTitle('Registro fotográfico dos relatórios semanais · CT ' + latim(o.num)); doc.setAuthor('Consórcio Magna/Enecon'); return Promise.all([doc.embedFont(L.StandardFonts.TimesRoman), doc.embedFont(L.StandardFonts.TimesRomanBold)]); })
      .then(function (f) { F = f[0]; B = f[1]; var c = Promise.resolve(); for (var i = 0; i < n; i += 4) (function (i) { c = c.then(function () { if (o.prog) o.prog(i / 4 + 1, Math.ceil(n / 4)); return uma(i); }); })(i); return c; })
      .then(function () { return doc.save(); });
    function uma(i0) {
      var l = o.fotos.slice(i0, i0 + 4);
      return Promise.all(l.map(function (x) { return doc.embedJpg(x.b); })).then(function (ims) {
        var pg = doc.addPage(FOLHA), y = FOLHA[1] - 0.5, m = X + W / 2;
        var cx = function (x, w, h, cor) { pg.drawRectangle({ x: x, y: y - h, width: w, height: h, borderColor: pto, borderWidth: 0.7, color: cor }); };
        var meio = function (t, f, tam, x, w, yy) { t = latim(t); pg.drawText(t, { x: x + (w - f.widthOfTextAtSize(t, tam)) / 2, y: yy, size: tam, font: f, color: pto }); };
        cx(X, W, 70); ['MINISTÉRIO DOS TRANSPORTES', 'DEPARTAMENTO NACIONAL DE INFRAESTRUTURA DE TRANSPORTES', 'SUPERINTENDÊNCIA REGIONAL DO ESTADO DO PARÁ', 'UNIDADE LOCAL DE ALTAMIRA/PA'].forEach(function (t, k) { meio(t, B, 9.8, X, W, y - 17 - k * 15); }); y -= 70;
        cx(X, W, 20, cinza); meio('RELATÓRIO FOTOGRÁFICO', B, 10.5, X, W, y - 14); y -= 20;
        cx(X, W / 2, 32); cx(m, W / 2, 32); pg.drawText(latim('Contrato: ' + o.num), { x: X + 6, y: y - 19.5, size: 10.5, font: B, color: pto });
        var rot = 'Empresa: ', rw = B.widthOfTextAtSize(rot, 10.5), e1 = quebra(o.emp, F, 10.5, W / 2 - 12 - rw, 9), e2 = e1.length > 1 ? quebra(latim(o.emp).slice(e1[0].length), F, 10.5, W / 2 - 12, 1) : [], ye = y - (e2.length ? 13.5 : 19.5);
        pg.drawText(rot, { x: m + 6, y: ye, size: 10.5, font: B, color: pto }); if (e1[0]) pg.drawText(e1[0], { x: m + 6 + rw, y: ye, size: 10.5, font: F, color: pto }); if (e2[0]) pg.drawText(e2[0], { x: m + 6, y: ye - 12.5, size: 10.5, font: F, color: pto }); y -= 32;
        for (var r = 0; r < l.length; r += 2) {
          var ds = [0, 1].map(function (k) { var ft = l[r + k]; return !ft ? null : quebra('Descrição: ' + (ft.leg ? limpa(ft.leg) + '.' : ''), F, 10.5, W / 2 - 14, 3); }), hd = Math.max.apply(null, ds.map(function (d) { return d ? d.length : 1; })) * 12.5 + 9;
          [0, 1].forEach(function (k) { cx(k ? m : X, W / 2, 19, cinza); if (l[r + k]) meio('FOTO ' + String(i0 + r + k + 1).padStart(2, '0'), B, 10.5, k ? m : X, W / 2, y - 13.5); }); y -= 19;
          [0, 1].forEach(function (k) { cx(k ? m : X, W / 2, 164); var im = ims[r + k]; if (!im) return; var s = Math.min((W / 2 - 12) / im.width, 154 / im.height), w = im.width * s, h = im.height * s; pg.drawImage(im, { x: (k ? m : X) + (W / 2 - w) / 2, y: y - 82 - h / 2, width: w, height: h }); }); y -= 164;
          [0, 1].forEach(function (k) { cx(k ? m : X, W / 2, hd); if (!ds[k]) return; ds[k].forEach(function (t, q) {
            var x0 = k ? m : X, yy = y - 13 - q * 12.5; if (q) return meio(t, F, 10.5, x0, W / 2, yy);
            var re = t.slice(10), wb = B.widthOfTextAtSize('Descrição:', 10.5), wt = wb + F.widthOfTextAtSize(re, 10.5), x1 = x0 + (W / 2 - wt) / 2;   // "Descrição:" em negrito
            pg.drawText('Descrição:', { x: x1, y: yy, size: 10.5, font: B, color: pto }); if (re) pg.drawText(re, { x: x1 + wb, y: yy, size: 10.5, font: F, color: pto }); }); }); y -= hd;
        }
        return new Promise(function (ok) { setTimeout(ok, 0); });   // a tela continua respondendo
      });
    }
  }

  // ================================================================ a página "Relatórios semanais"
  // S: o que foi lido fica só na memória desta aba (as fotos não vão para o banco); E: o que a pessoa mudou, por contrato
  var S = { ses: null, sems: [], erros: [], ab: '', sel: '', todas: {}, vai: '', msg: '', modo: {}, urls: {} }, E = {};
  function zera(ses) { Object.keys(S.urls).forEach(function (k) { URL.revokeObjectURL(S.urls[k]); }); S = { ses: ses, sems: [], erros: [], ab: '', sel: '', todas: {}, vai: '', msg: '', modo: {}, urls: {} }; E = {}; }
  function mc(iso, n) { return iso.slice(0, 7) + '|' + n; }   // o que a pessoa muda vale para aquele mês e contrato
  function ed(iso, n) { n = mc(iso, n); return E[n] || (E[n] = { serv: {}, foto: {}, inc: {}, so: {} }); }
  function dm(iso) { return iso.slice(8) + '/' + iso.slice(5, 7); }
  function periodo(r) { return (r.ini.slice(5, 7) === r.fim.slice(5, 7) ? r.ini.slice(8) : dm(r.ini)) + ' a ' + dm(r.fim); }
  function doMes(iso) { return S.sems.filter(function (r) { return r.fim.slice(0, 7) === iso.slice(0, 7); }); }   // a semana que vira o mês entra no mês em que termina
  function q(n, um, mais) { return n + ' ' + (n === 1 ? um : mais); }

  // o contrato no mês: serviços sem repetir (com as semanas de cada um), fotos com a legenda corrigida e os avisos
  function junto(x, cid, n, iso) {
    var sm = doMes(iso), e = ed(iso, n), sv = [], fs = [], vistas = {}, ant = {};
    [-1, 1].forEach(function (p) { var i = x.mesSoma(iso, p), sa = x.salvo(cid, i); String((sa && sa.marcas) || '').split(' ').forEach(function (m) { if (m && !ant[m]) ant[m] = i; }); });   // v451: o mês seguinte também pode ter sido montado antes
    sm.forEach(function (r, i) {
      var c = r.cts[n]; if (!c) return;
      c.serv.forEach(function (t) { var k = letras(t), a = sv.filter(function (y) { return y.k === k; })[0]; if (!a) sv.push(a = { k: k, orig: t, w: [] }); if (a.w.indexOf(i) < 0) a.w.push(i); });
      c.fotos.forEach(function (f, j) {
        var id = r.ini + '|' + n + '|' + j, m = e.foto[id] || {}, rep = vistas[f.m] ? 'repetida da semana ' + vistas[f.m] : ant[f.m] ? (ant[f.m] > iso ? 'já está em ' : 'já saiu em ') + x.mesNome(ant[f.m]).split(' de ')[0] : '';
        if (!vistas[f.m]) vistas[f.m] = periodo(r);
        fs.push({ id: id, w: i, leg: m.leg != null ? m.leg : f.leg, orig: f.leg, on: m.on != null ? m.on : !rep, rep: rep, b: f.b, m: f.m, pag: f.pag, arq: r.nome });
      });
    });
    sv.forEach(function (s) { var m = e.serv[s.k] || {}; s.txt = m.txt != null ? m.txt : s.orig; s.on = m.on !== false; });
    var tem = {}; sv.forEach(function (s) { tem[s.k] = 1; tem[letras(s.txt)] = 1; });
    var gr = []; fs.forEach(function (f) { var k = letras(f.leg), g = gr.filter(function (y) { return y.k === k; })[0]; if (!g) gr.push(g = { k: k, leg: limpa(f.leg), l: [] }); g.l.push(f); });
    var av = []; gr.forEach(function (g) { var on = g.l.filter(function (f) { return f.on; }); if (g.k && on.length && !tem[g.k] && !tem[letras(on[0].orig)] && !e.so[g.k] && !e.inc[g.k]) av.push({ k: g.k, leg: g.leg, l: on }); });
    Object.keys(e.inc).forEach(function (k) { if (!tem[k]) { var m = e.serv[k] || {}; sv.push({ k: k, orig: e.inc[k], txt: m.txt != null ? m.txt : e.inc[k], on: m.on !== false, w: [], inc: 1 }); } });
    var on = fs.filter(function (f) { return f.on; });
    return { sems: sm, serv: sv, fotos: fs, on: on, grupos: gr, avisos: av, reps: fs.filter(function (f) { return f.rep; }).length, semLeg: on.filter(function (f) { return !limpa(f.leg); }).length };
  }
  function listaServ(J) { var o = [], v = {}; J.serv.forEach(function (s) { var t = limpa(s.txt), k = letras(t); if (s.on && k && !v[k]) { v[k] = 1; o.push(t); } }); return o; }
  function sel(c, t) { return '<span class="sup-sel ' + c + '">' + t + '</span>'; }

  function css() {
    if (document.getElementById('supSemCss')) return; var s = document.createElement('style'); s.id = 'supSemCss';
    s.textContent = '.sup-smn td,.sup-smn th{vertical-align:middle!important;white-space:nowrap}.sup-smn td.q{white-space:normal;min-width:170px}.sup-smn td small{display:inline;margin-left:6px;font-size:12.5px}.sup-smn h4,.sup-smn-t{margin:14px 0 6px;font-size:15.5px}' +
      '.sup-smn-g{display:grid;grid-template-columns:minmax(270px,340px) minmax(0,1fr);gap:18px;align-items:start}.sup-smn-c{border:1px solid var(--line);border-radius:12px;padding:13px 15px;background:var(--panel);min-width:0}.sup-smn-e{display:flex;flex-direction:column;gap:14px;min-width:0}' +
      '.sup-smn-c>b{font-size:15px}.sup-smn-s{display:flex;gap:9px;align-items:center;padding:4px 0;border-top:1px solid var(--line-2)}.sup-smn-s:first-of-type{margin-top:8px}.sup-smn-s input[type=checkbox]{width:18px;height:18px;flex:none;accent-color:var(--dnit)}' +
      '.sup-smn-s textarea{flex:1;min-width:0;border:1px solid transparent;border-radius:6px;padding:5px 6px;font:inherit;font-size:13.5px;line-height:1.3;resize:none;background:transparent;color:inherit;field-sizing:content}.sup-smn-s textarea:hover{border-color:var(--line)}.sup-smn-s textarea:focus{background:#fff;border-color:var(--dnit)}.sup-smn-s small{font-size:12px;color:var(--ink-3);white-space:nowrap}.sup-smn-s.off textarea{text-decoration:line-through;color:var(--ink-3)}' +
      '.sup-smn-av{border-color:var(--atencao-forte);background:var(--atencao-bg)}.sup-smn-av div{padding:9px 0;border-top:1px solid var(--atencao-forte);font-size:13.5px}.sup-smn-av div:first-of-type{margin-top:8px}.sup-smn-av p{margin:2px 0 6px;font-size:12.5px}.sup-smn-av .btn{margin-right:6px}' +
      '.sup-smn-fh{display:flex;justify-content:space-between;gap:12px;align-items:baseline}.sup-smn-fh span{font-size:13px;color:var(--ink-3)}.sup-smn-gr{margin-top:16px}.sup-smn-gr .sup-smn-fh b{font-size:14px}.sup-smn-fs{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));grid-auto-flow:dense;gap:8px;margin-top:7px}' +
      '.sup-smn-f{position:relative;padding:0;border:0;border-radius:6px;overflow:hidden;cursor:pointer;background:var(--line-2);aspect-ratio:4/3}.sup-smn-f img{width:100%;height:100%;object-fit:cover;display:block}.sup-smn-f.off img{opacity:.35;filter:grayscale(1)}.sup-smn-f span{position:absolute;left:0;right:0;bottom:0;padding:3px 6px;background:rgba(20,28,45,.82);color:#fff;font-size:11.5px;font-weight:600;text-align:left}.sup-smn-f[aria-pressed=true]{outline:3px solid var(--dnit);outline-offset:1px}.sup-smn-f:focus-visible{outline:3px solid var(--dnit);outline-offset:2px}' +
      '.sup-smn-ed{grid-column:1/-1;display:grid;grid-template-columns:minmax(150px,240px) minmax(0,1fr);gap:14px;padding:12px;border:1px solid var(--dnit);border-radius:10px;background:#fff}.sup-smn-ed img{width:100%;border-radius:6px;display:block}.sup-smn-ed label{display:block;font-size:13px;font-weight:600}.sup-smn-ed input[type=text]{width:100%;box-sizing:border-box;min-height:38px;margin-top:4px;padding:5px 9px;border:1px solid var(--line);border-radius:7px;font:inherit;font-size:14px}.sup-smn-ed label.l{display:flex;gap:8px;align-items:center;margin:10px 0;font-weight:500}.sup-smn-ed p{margin:0 0 10px;font-size:12.5px;color:var(--ink-3)}' +
      '.sup-smn-mais{margin-top:6px;border:0;background:none;padding:4px 0;font:inherit;font-size:13px;font-weight:600;color:var(--dnit);cursor:pointer}.sup-smn-up{position:relative;overflow:hidden;cursor:pointer}.sup-smn-up input{position:absolute;inset:0;opacity:0;cursor:pointer;font-size:0}.sup-smn-up:focus-within{outline:3px solid var(--dnit);outline-offset:2px}.sup-smn-er{color:var(--erro,#B42318)}' +
      '@media (max-width:1100px){.sup-smn-g{grid-template-columns:1fr}.sup-smn-fs{grid-template-columns:repeat(auto-fill,minmax(140px,1fr))}}@media (max-width:700px){.sup-smn-ed{grid-template-columns:1fr}}';
    document.head.appendChild(s);
  }
  function btPdf(x, prim) { return '<label class="btn' + (prim ? ' primary' : '') + ' sup-smn-up"' + (S.vai || x.ocupado() ? ' aria-disabled="true" style="opacity:.55;pointer-events:none"' : '') + '>Escolher PDFs<input type="file" accept="application/pdf,.pdf" multiple data-sem-pdf="1" aria-label="Escolher os PDFs dos relatórios semanais"' + (S.vai || x.ocupado() ? ' disabled' : '') + '></label>'; }
  function aviso() { return (S.vai ? '<p class="sup-nota" id="supSemProg" role="status">' + esc0(S.vai) + '</p>' : '') + (S.msg ? '<p class="sup-nota" role="status">' + esc0(S.msg) + '</p>' : ''); }
  function esc0(t) { return String(t == null ? '' : t).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function prog(t) { S.vai = t; var e = document.getElementById('supSemProg'); if (e) e.textContent = t; }

  function pagina(x) {
    css(); if (S.ses !== x.sess()) zera(x.sess());
    var volta = '<button type="button" class="btn" data-s="pg" data-v="dmes">‹ Dados do mês</button>', rf = x.rf();
    if (!rf && x.msErr()) return x.tit('Relatórios semanais', '<span class="sup-falta sup-imp">Não deu para ler a medição (' + esc0(x.msErr()) + ').</span> <button type="button" class="btn small" data-s="sem-reler">Tentar de novo</button>', volta);
    if (!rf || !x.mesLido()) return x.tit('Relatórios semanais', x.mesErr() ? '<span class="sup-falta sup-imp">' + esc0(x.mesErr()) + '</span> <button type="button" class="btn small" data-s="mes-rele">Tentar de novo</button>' : 'Lendo a medição e os meses…', volta);
    x.usarMes(rf.iso);
    var D = x.dest(rf);
    if (S.ab) { var d0 = D.l.filter(function (d) { return d.cid === S.ab; })[0]; if (d0 && !x.cel() && doMes(rf.iso).some(function (r) { return r.cts[d0.n]; })) return conferir(x, rf, d0); S.ab = ''; }
    var sm = doMes(rf.iso), todos = S.sems.slice().sort(function (a, b) { return a.ini < b.ini ? -1 : 1; }), mN = x.mesNome(rf.iso), mC = mN.split(' de ')[0], pode = x.api.pode() && !x.entregue(rf.n);
    var h = x.tit('Relatórios semanais · ' + mN, 'O site lê os serviços e as fotos de cada contrato. Entram nos contratos sem a medição de ' + esc0(mC) + ' no SEI, ou sem as fotos dela.', '<div class="sup-hb">' + volta + (x.cel() || !pode ? '' : btPdf(x, !sm.length)) + '</div>') + aviso();
    if (x.entregue(rf.n)) h += '<p class="sup-nota">A ' + rf.n + 'ª já foi entregue: só leitura.</p>';
    if (x.cel()) h += '<p class="sup-nota">A leitura dos PDFs é no computador. Aqui aparece o que já foi usado.</p>';
    if (S.erros.length) h += '<p class="sup-nota sup-smn-er" role="alert">' + S.erros.map(function (e) { return '<b>' + esc0(e[0]) + '</b>: ' + esc0(e[1]); }).join('<br>') + '</p>';
    if (todos.length) {
      var vis = {};
      h += '<div class="sup-tab sup-smn"><table><thead><tr><th>Semana</th><th>Arquivo</th><th class="n">Páginas</th><th class="n">Fotos</th><th>Situação</th><th></th></tr></thead><tbody>' + todos.map(function (r) {
        var nf = 0, rp = 0, de = {}; Object.keys(r.cts).forEach(function (n) { r.cts[n].fotos.forEach(function (f) { nf++; if (vis[f.m] && vis[f.m] !== r) { rp++; de[periodo(vis[f.m])] = 1; } }); });
        Object.keys(r.cts).forEach(function (n) { r.cts[n].fotos.forEach(function (f) { if (!vis[f.m]) vis[f.m] = r; }); });
        var mes = r.fim.slice(0, 7) === rf.iso.slice(0, 7), mR = x.mesNome(r.fim.slice(0, 7) + '-01').split(' de ')[0];
        return '<tr><td><b>' + periodo(r) + '</b></td><td class="q">' + esc0(r.nome) + '</td><td class="n">' + r.pags + '</td><td class="n">' + nf + '</td><td class="q">' + (mes ? sel('ok', 'lido ✓') : sel('', (r.fim > rf.iso ? 'fica para ' : 'é de ') + esc0(mR))) +
          (rp ? ' <small class="sup-cinza">' + q(rp, 'foto repete', 'fotos repetem') + ' as de ' + esc0(Object.keys(de).join(' e ')) + '</small>' : '') + r.avisos.map(function (a) { return ' <small class="sup-falta">' + esc0(a) + '</small>'; }).join('') + '</td>' +
          '<td class="n"><button type="button" class="btn small" data-s="sem-tira" data-i="' + r.ini + '" aria-label="Tirar a semana ' + periodo(r) + '"' + (S.vai ? ' disabled' : '') + '>Tirar</button></td></tr>';
      }).join('') + '</tbody></table></div>';
    }
    if (D.lendo) return h + '<p class="sup-nota">Conferindo o que já chegou de cada contrato…</p>';
    if (D.erro) h += '<p class="sup-nota sup-falta sup-imp">' + esc0(D.erro) + '</p>';
    if (D.dec) h += '<p class="sup-nota sup-falta sup-imp">As demandas do mês (P14C, P14D e P14E) da ' + rf.n + 'ª ainda não foram decididas: as fotos desses contratos só entram na lista depois. <button type="button" class="btn small" data-s="pg" data-v="medsup">Decidir em Nossa medição ›</button></p>';   // v446
    var tf = 0, lin = [], usados = {};
    D.l.forEach(function (d) {
      var J = junto(x, d.cid, d.n, rf.iso), sa = x.salvo(d.cid, rf.iso), lido = sm.some(function (r) { return r.cts[d.n]; }); if (!J.fotos.length && !J.serv.length && !sa) return;
      usados[d.n] = 1; tf += J.fotos.length || !sa ? J.on.length : sa.fotos || 0; var tira = J.fotos.filter(function (y) { return y.rep && !y.on; }).length;
      var st = d.lendo ? '<span class="sup-cinza">conferindo…</span>' : sa && !sa.semFotos && (d.ok || !sa.fotos || d.semVer) ? sel('ok', 'no ' + d.rot + ' ✓') : sa ? sel('', 'faltam as fotos') : J.avisos.length && d.tipo === '05' ? sel('', q(J.avisos.length, 'aviso', 'avisos')) : !J.serv.length ? sel('', 'sem lista de serviços') : sel('az', 'para conferir');
      if (sa) st += ' <small class="sup-cinza">' + esc0(sa.por || '') + (sa.em ? ', ' + esc0(x.dia(sa.em)) : '') + '</small>';
      if (tira) st += ' <small class="sup-cinza">' + q(tira, 'repetida fora', 'repetidas fora') + '</small>';
      lin.push('<tr><td><span class="sup-ct"><i style="background:' + esc0(x.cor(d.cid)) + '"></i><b>CT ' + esc0(d.n) + '</b></span></td>' + sm.map(function (r, i) { var k = J.fotos.filter(function (f) { return f.w === i && f.on; }).length; return '<td class="n">' + (k || '<span class="sup-cinza">–</span>') + '</td>'; }).join('') +
        '<td class="n"><b>' + (J.on.length || (!J.fotos.length && sa && sa.fotos) || '–') + '</b></td><td class="n">' + (J.serv.length || (sa && sa.serv && sa.serv.length) || '<span class="sup-cinza">–</span>') + '</td><td>' + esc0(d.rot) + (d.tb ? '<small class="sup-cinza"> · as fotos do ' + esc0(d.tb) + ' vão à parte, em Relatórios e anexos</small>' : '') + '</td><td>' + st + '</td><td class="n">' + (lido && !x.cel() ? '<button type="button" class="btn small" data-s="sem-abre" data-cid="' + esc0(d.cid) + '"' + (S.vai ? ' disabled' : '') + ' aria-label="Conferir o CT ' + esc0(d.n) + '">Conferir</button>' : '') + '</td></tr>');
    });
    if (lin.length) h += '<h4 class="sup-smn-t">' + q(lin.length, 'contrato', 'contratos') + ', ' + q(tf, 'foto', 'fotos') + '</h4><div class="sup-tab sup-smn"><table><thead><tr><th>Contrato</th>' + sm.map(function (r) { return '<th class="n">' + r.ini.slice(8) + '–' + r.fim.slice(8) + '</th>'; }).join('') + '<th class="n">Fotos</th><th class="n">Serviços</th><th>Entra no</th><th>Situação</th><th></th></tr></thead><tbody>' + lin.join('') + '</tbody></table></div>';
    else if (!todos.length) h += '<div class="sup-smn-c"><b>Escolha os PDFs das semanas de ' + esc0(mC) + '</b><p class="sup-nota" style="margin:6px 0 0">Pode escolher todos de uma vez. A semana que vira o mês entra no mês em que termina. Os PDFs são lidos neste computador e não são enviados.</p></div>';
    else if (sm.length) h += '<p class="sup-nota">Nenhum contrato precisa destes semanais em ' + esc0(mC) + '.</p>';
    if (sm.length) {   // o que o semanal traz e não entra, com o motivo
      var ja = [], sa2 = [], ou = [], ns = {}; sm.forEach(function (r) { Object.keys(r.cts).forEach(function (n) { ns[n] = ns[n] || r.cts[n].fotos.length || r.cts[n].serv.length; }); });
      Object.keys(ns).sort().forEach(function (n) { if (usados[n]) return; if (D.tem[n]) ja.push(n); else if (!ns[n]) sa2.push(n); else ou.push(n); });
      var li = function (l) { return l.length > 1 ? l.slice(0, -1).join(', ') + ' e ' + l[l.length - 1] : l[0]; }, p = [];
      if (ja.length) p.push(li(ja) + (ja.length > 1 ? ', que já têm' : ', que já tem') + ' a medição ou as fotos de ' + esc0(mC)); if (sa2.length) p.push(li(sa2) + ', sem atividades'); if (ou.length) p.push(li(ou) + ', sem lugar para estas fotos nos relatórios do mês');
      if (p.length) h += '<p class="sup-nota">Fora desta lista: ' + p.join('; ') + '.</p>';
      if (lin.length) h += '<p class="sup-nota">O que foi lido fica só nesta aba até você usar no relatório.</p>';
    }
    return h;
  }
  function url(f) { return S.urls[f.id] || (S.urls[f.id] = URL.createObjectURL(new Blob([f.b], { type: 'image/jpeg' }))); }

  function conferir(x, rf, d) {
    var J = junto(x, d.cid, d.n, rf.iso), ns = J.sems.length, sv = listaServ(J), pode = x.api.pode() && !x.entregue(rf.n), p05 = d.tipo === '05', mN = x.mesNome(rf.iso), nw = J.sems.filter(function (r) { return r.cts[d.n]; }).length, fl = Math.ceil(J.on.length / 4), oc = S.vai || x.ocupado(), esp = J.on.length > 0 && d.lendo;   // esp: o Drive ainda não disse se dá para enviar
    var envF = J.on.length > 0 && (d.envia || esp), bt = envF ? 'Usar no ' + d.rot : p05 ? 'Guardar os serviços' : '';
    var h = x.tit('Conferir o CT ' + d.n + ' · ' + mN, esc0(d.emp) + ' · ' + q(nw, 'semanal', 'semanais') + ' · ' + q(J.on.length, 'foto', 'fotos') + '. ' + (p05 ? 'Entra no ' + d.rot + ' com o aviso de que a medição ainda não está no SEI.' : 'As fotos entram no relatório fotográfico do ' + d.rot + '; os serviços ficam só para consulta.'),
      '<div class="sup-hb"><button type="button" class="btn" data-s="sem-volta"' + (S.vai ? ' disabled' : '') + '>‹ Semanais</button>' + (J.on.length ? '<button type="button" class="btn" data-s="sem-ver" data-cid="' + esc0(d.cid) + '"' + (oc ? ' disabled' : '') + '>Ver ' + (fl === 1 ? 'a folha' : 'as ' + fl + ' folhas') + '</button>' : '') +
      (pode && bt ? '<button type="button" class="btn primary" data-s="sem-usa" data-cid="' + esc0(d.cid) + '"' + (oc || esp ? ' disabled' : '') + '>' + bt + '</button>' : '') + '</div>') + aviso() + (x.enviando() ? '<p class="sup-nota" id="supAnxEnv" role="status">' + esc0(x.enviando()) + '</p>' : '');
    if (J.on.length && !d.envia) h += '<p class="sup-nota sup-falta">' + (d.lendo ? 'Conferindo o Drive para enviar as fotos…' : d.naoEnvia || 'Só o Administrador e o engenheiro enviam as fotos ao Drive.') + '</p>';
    if (J.semLeg) h += '<p class="sup-nota sup-falta">' + q(J.semLeg, 'foto está', 'fotos estão') + ' sem legenda no semanal: toque nela para escrever.</p>';
    // a lista que já está nos Textos do mês e não veio do semanal
    var tx = p05 ? x.textos(d.cid, rf.iso) : null, ex = tx ? x.limpaServ(tx.servicos) : [], fora = ex.filter(function (t) { return sv.map(letras).indexOf(letras(t)) < 0; }), modo = S.modo[mc(rf.iso, d.n)] || (tx && tx.conf ? 'junta' : 'troca'), lst = '';
    if (fora.length && sv.length) lst = '<div class="sup-smn-c"><b>Já está nos Textos do mês</b><p class="sup-nota" style="margin:6px 0 8px">' + q(fora.length, 'serviço que não está', 'serviços que não estão') + ' nos semanais' + (tx.conf ? '' : ' (lista copiada do mês anterior)') + ': ' + esc0(fora.join('; ')) + '.</p><div class="sup-seg" role="group" aria-label="O que fazer com a lista que já existe">' +
      [['troca', 'Trocar pela daqui'], ['junta', 'Juntar']].map(function (m) { return '<button type="button" data-s="sem-modo" data-n="' + d.n + '" data-v="' + m[0] + '" aria-pressed="' + (modo === m[0]) + '">' + m[1] + '</button>'; }).join('') + '</div></div>';
    var hs = J.serv.map(function (s, i) {
      return '<div class="sup-smn-s' + (s.on ? '' : ' off') + '"><input type="checkbox" data-sem-sv="' + s.k + '" data-n="' + d.n + '"' + (s.on ? ' checked' : '') + ' aria-label="Pôr no relatório: ' + esc0(s.txt) + '"' + (p05 ? '' : ' hidden') + '>' +
        '<textarea rows="1" data-sem-tx="' + s.k + '" data-n="' + d.n + '" aria-label="Serviço ' + (i + 1) + '"' + (p05 ? '' : ' readonly') + '>' + esc0(s.txt) + '</textarea><small>' + (s.inc ? 'da foto' : s.w.length === ns && ns > 1 ? ns + ' semanas' : s.w.map(function (w) { return (w + 1) + 'ª'; }).join(', ') + ' sem.') + '</small></div>';
    }).join('');
    h += '<div class="sup-smn-g"><div class="sup-smn-e"><section class="sup-smn-c"><b>' + (J.serv.length ? q(sv.length, 'serviço', 'serviços') : 'Sem lista de serviços') + '</b>' + (hs || '<p class="sup-nota" style="margin:6px 0 0">O semanal não traz a lista deste contrato.</p>') + '</section>' + lst;
    if (J.avisos.length && p05) h += '<section class="sup-smn-c sup-smn-av"><b>Está na foto e não está na lista</b>' + J.avisos.map(function (a) {
      var ws = a.l.map(function (f) { return f.w; }).filter(function (w, i, l) { return l.indexOf(w) === i; });
      return '<div><b>' + esc0(a.leg) + '</b><p>' + q(a.l.length, 'foto', 'fotos') + ' ' + (ws.length === 1 ? 'na semana de ' + periodo(J.sems[ws[0]]) : 'em ' + ws.length + ' semanas') + '</p><button type="button" class="btn small" data-s="sem-inc" data-n="' + d.n + '" data-k="' + a.k + '" data-t="' + esc0(a.leg) + '">Incluir na lista</button><button type="button" class="btn small" data-s="sem-so" data-n="' + d.n + '" data-k="' + a.k + '">Só na foto</button></div>';
    }).join('') + '</section>';
    h += '</div><section class="sup-smn-c"><div class="sup-smn-fh"><b>' + (J.on.length ? q(J.on.length, 'foto', 'fotos') + ' em ' + q(fl, 'folha', 'folhas') : 'Nenhuma foto marcada') + '</b>' + (J.fotos.length ? '<span>Toque na foto para tirar ou mudar a legenda</span>' : '') + '</div>' + (J.reps ? '<p class="sup-nota" style="margin:6px 0 0">' + q(J.reps, 'foto repetida ficou', 'fotos repetidas ficaram') + ' de fora.</p>' : '');
    J.grupos.forEach(function (g) {
      var tem = g.l.some(function (f) { return f.id === S.sel; }), ab = S.todas[mc(rf.iso, d.n) + '|' + g.k] || tem, v = ab ? g.l : g.l.slice(0, 4);
      h += '<div class="sup-smn-gr"><div class="sup-smn-fh"><b>' + (esc0(g.leg) || 'Sem legenda') + '</b><span>' + q(g.l.length, 'foto', 'fotos') + '</span></div><div class="sup-smn-fs">' + v.map(function (f) {
        return '<button type="button" class="sup-smn-f' + (f.on ? '' : ' off') + '" data-s="sem-foto" data-i="' + f.id + '" aria-pressed="' + (f.id === S.sel) + '" aria-label="' + esc0((g.leg || 'Sem legenda') + ', semana de ' + periodo(J.sems[f.w]) + (f.on ? '' : ', fora do relatório')) + '"><img loading="lazy" alt="" src="' + url(f) + '">' + (f.on ? '' : '<span>' + esc0(f.rep || 'fora do relatório') + '</span>') + '</button>' + (f.id === S.sel ? editor(f, g, d) : '');
      }).join('') + '</div>' + (g.l.length > 4 && !tem ? '<button type="button" class="sup-smn-mais" data-s="sem-mais" data-k="' + mc(rf.iso, d.n) + '|' + g.k + '">' + (ab ? 'Mostrar só 4' : 'Ver as outras ' + (g.l.length - 4)) + '</button>' : '') + '</div>';
    });
    return h + '</section></div>';
  }
  function editor(f, g, d) {
    return '<div class="sup-smn-ed"><img alt="" src="' + url(f) + '"><div><p>' + esc0(f.arq) + ' · página ' + f.pag + (f.rep ? ' · ' + esc0(f.rep) : '') + '</p><label>Legenda<input type="text" data-sem-leg="1" maxlength="160" value="' + esc0(S.leg != null ? S.leg : f.leg) + '"></label>' +
      (g.l.length > 1 ? '<label class="l"><input type="checkbox" data-sem-td="1"' + (S.td ? ' checked' : '') + '>Mudar nas ' + g.l.length + ' fotos com esta legenda</label>' : '<p></p>') +
      '<button type="button" class="btn primary small" data-s="sem-leg" data-n="' + d.n + '">Guardar a legenda</button> <button type="button" class="btn small" data-s="sem-on" data-n="' + d.n + '">' + (f.on ? 'Tirar do relatório' : 'Pôr no relatório') + '</button> <button type="button" class="btn small" data-s="sem-foto" data-i="' + f.id + '">Fechar</button></div></div>';
  }

  // ---------------------------------------------------------------- ações
  function lerArquivos(x, files) {
    var l = [].slice.call(files || []).filter(function (f) { return /\.pdf$/i.test(f.name) || f.type === 'application/pdf'; }); if (S.vai) return;
    if (!l.length) { x.api.toast('Escolha os PDFs dos relatórios semanais.', 4000); return; }
    var se = S.ses, vivo = function () { return S.ses === se && x.sess() === se; }, novas = 0; S.erros = []; S.msg = ''; S.vai = 'Preparando o leitor…'; x.redesenha();
    x.libs().then(function (L) {
      return l.reduce(function (c, f, i) {
        return c.then(function () { if (!vivo()) return; prog('Lendo ' + f.name + ' (' + (i + 1) + ' de ' + l.length + ')…'); return f.arrayBuffer().then(function (b) { return ler(new Uint8Array(b), f.name, L, function (p, t) { if (vivo()) prog('Lendo ' + f.name + ' (' + (i + 1) + ' de ' + l.length + '): página ' + p + ' de ' + t); }); }); }).then(function (r) {
          if (!r || !vivo()) return;
          var ig = S.sems.filter(function (y) { return y.ini === r.ini; })[0];
          if (ig && ig.nome !== r.nome) S.erros.push([r.nome, 'a capa diz a mesma semana de ' + ig.nome + ' (' + periodo(r) + '). Ficou o primeiro; para usar este, tire o outro da lista.']);
          else { S.sems = S.sems.filter(function (y) { return y !== ig; }).concat([r]).sort(function (a, b) { return a.ini < b.ini ? -1 : 1; }); if (ig) Object.keys(S.urls).forEach(function (k) { if (k.indexOf(r.ini + '|') === 0) { URL.revokeObjectURL(S.urls[k]); delete S.urls[k]; } }); novas++; }
        }, function (e) { if (vivo()) S.erros.push([f.name, 'não deu para ler (' + ((e && e.message) || 'erro') + ')']); });
      }, Promise.resolve());
    }).catch(function (e) { if (vivo()) S.erros.push(['Leitor', (e && e.message) || 'não carregou']); }).then(function () { if (!vivo()) return; S.vai = ''; x.redesenha(); if (novas) x.api.toast(q(novas, 'semanal lido', 'semanais lidos') + '.', 3000); });
  }
  function pdfDe(x, d, J) { return folhas({ num: d.num, emp: d.emp, fotos: J.on, prog: function (i, t) { prog('Montando a folha ' + i + ' de ' + t + '…'); } }); }
  function nomePdf(x, d, rf) { return 'Registro fotografico dos semanais - CT ' + d.n + ' - ' + semAc(x.mesNome(rf.iso)).replace(/ de /g, ' ') + '.pdf'; }
  function usar(x, cid) {
    var rf = x.rf(), D = rf && x.dest(rf), d = D && D.l.filter(function (y) { return y.cid === cid; })[0]; if (!d || S.vai || !x.api.pode()) return;
    if (x.ocupado()) { x.api.toast('Espere terminar o que está sendo montado ou enviado.', 4000); return; }
    var J = junto(x, cid, d.n, rf.iso), sv = listaServ(J), p05 = d.tipo === '05', env = J.on.length > 0 && d.envia, se = S.ses, vivo = function () { return S.ses === se && x.sess() === se; };
    var nao = x.podeGravar(rf); if (nao) { x.api.toast(nao, 6000); return; }   // antes de enviar qualquer coisa ao Drive
    if (!env && !p05) return; if (J.on.length && d.lendo) { x.api.toast('Conferindo o Drive: tente de novo em instantes.', 4000); return; }
    if (p05 && !sv.length && !J.on.length) { x.api.toast('Marque pelo menos um serviço ou uma foto.', 4000); return; }
    if (env && d.ok && !window.confirm('O ' + d.rot + ' do CT ' + d.n + ' já tem as fotos de ' + x.mesNome(rf.iso) + '. Trocar por estas ' + J.on.length + '?')) return;
    var modo = S.modo[mc(rf.iso, d.n)] || null, arq = null; S.msg = ''; S.sel = ''; S.vai = env ? 'Montando as folhas…' : 'Guardando…'; x.redesenha();
    // 1) as folhas; 2) as fotos no Drive; 3) o mês no banco. Se o envio parar, o mês não muda: "no P05A" só aparece com as fotos lá
    var enviou = false;
    (env ? pdfDe(x, d, J).then(function (b) { arq = new File([b], nomePdf(x, d, rf), { type: 'application/pdf' }); }) : Promise.resolve()).then(function () {
      if (!vivo()) throw new Error('a pessoa entrando mudou'); if (!arq) return true;
      prog('Enviando as fotos ao Drive…'); return x.envia(d.key, d.nome, [arq], { n: rf.n });
    }).then(function (ok) {
      if (!vivo()) throw new Error('a pessoa entrando mudou'); if (ok !== true) throw new Error('as fotos não chegaram inteiras ao Drive'); enviou = !!arq;
      prog('Guardando no mês…');
      return x.grava(cid, rf.iso, function (dd, qm) {
        if (p05) {
          if (sv.length) {
            var t = dd.textos || x.textosNovos(cid, rf.iso) || {}, ex = x.limpaServ(t.servicos), m = modo || (t.conf ? 'junta' : 'troca');
            t.servicos = m === 'junta' ? ex.concat(sv.filter(function (s) { return ex.map(letras).indexOf(letras(s)) < 0; })) : sv.slice(); dd.textos = t;
          }
          var s0 = dd.sei && dd.sei.fora ? dd.sei : { fora: true, por: qm.por, em: qm.em };
          if (arq || d.ok) s0.fotos = 'anexo'; else if (!s0.fotos) s0.fotos = J.on.length ? 'anexo' : 'depois'; dd.sei = s0;
        }
        var a0 = !arq && d.ok && dd.semanais ? dd.semanais : null;   // sem envio agora: as fotos que já estão no Drive continuam valendo
        dd.semanais = { sems: J.sems.filter(function (r) { return r.cts[d.n]; }).map(function (r) { return { ini: r.ini, fim: r.fim, arq: String(r.nome).slice(0, 120) }; }), serv: p05 ? sv : [], fotos: arq ? J.on.length : (a0 && a0.fotos) || 0, semFotos: arq || d.ok ? 0 : J.on.length, marcas: arq ? J.on.map(function (f) { return f.m; }).join(' ') : (a0 && a0.marcas) || '', por: qm.por, em: qm.em };
      });
    }).then(function () {
      if (!vivo()) return; S.vai = ''; S.ab = '';
      x.api.toast('CT ' + d.n + ': ' + (p05 && sv.length ? q(sv.length, 'serviço', 'serviços') : '') + (p05 && sv.length && arq ? ' e ' : '') + (arq ? q(J.on.length, 'foto', 'fotos') : '') + (arq ? ' no ' + d.rot : sv.length === 1 ? ' guardado' : ' guardados') + '.', 5000); x.redesenha();
    }, function (e) { if (!vivo()) return; S.vai = ''; S.msg = (enviou ? 'As fotos foram para o Drive, mas não deu para guardar o mês: ' : 'Nada foi guardado: ') + ((e && e.message) || 'erro') + '. Toque de novo para tentar.'; if (!x.aberta()) x.api.toast('CT ' + d.n + ': ' + S.msg, 9000); x.redesenha(); });
  }
  function acao(x, a, b) {
    if (a === 'sem-reler') { x.reler(); return; }
    var n = b.dataset.n, rf = x.rf(), e = n && rf ? ed(rf.iso, n) : null;
    if (S.vai || !rf) return;
    if (a === 'sem-abre') { S.ab = b.dataset.cid; S.sel = ''; S.msg = ''; x.redesenha(true); return; }
    if (a === 'sem-volta') { S.ab = ''; S.sel = ''; S.msg = ''; x.redesenha(true); return; }
    if (a === 'sem-usa') { usar(x, b.dataset.cid); return; }
    if (a === 'sem-tira') { S.sems = S.sems.filter(function (r) { return r.ini !== b.dataset.i; }); S.erros = []; Object.keys(E).forEach(function (k) { Object.keys(E[k].foto).forEach(function (i) { if (i.indexOf(b.dataset.i + '|') === 0) delete E[k].foto[i]; }); }); Object.keys(S.urls).forEach(function (k) { if (k.indexOf(b.dataset.i + '|') === 0) { URL.revokeObjectURL(S.urls[k]); delete S.urls[k]; } }); }
    else if (a === 'sem-ver') {
      var d = x.dest(rf).l.filter(function (y) { return y.cid === b.dataset.cid; })[0], w, se = S.ses, vivo = function () { return S.ses === se && x.sess() === se; }; if (!d || x.ocupado()) return; w = window.open('', '_blank'); S.vai = 'Montando as folhas…'; x.redesenha();
      pdfDe(x, d, junto(x, d.cid, d.n, rf.iso)).then(function (u) {
        if (!vivo()) { if (w) w.close(); return; }
        var ur = URL.createObjectURL(new Blob([u], { type: 'application/pdf' })); if (w) w.location = ur; else { var k = document.createElement('a'); k.href = ur; k.download = nomePdf(x, d, rf); document.body.appendChild(k); k.click(); k.remove(); }
        setTimeout(function () { URL.revokeObjectURL(ur); }, 300000); S.vai = ''; x.redesenha();
      }, function (er) { if (w) w.close(); if (!vivo()) return; S.vai = ''; S.msg = 'Não deu para montar as folhas: ' + ((er && er.message) || 'erro') + '.'; x.redesenha(); }); return;
    }
    else if (a === 'sem-modo') S.modo[mc(rf.iso, n)] = b.dataset.v;
    else if (a === 'sem-inc') { e.inc[b.dataset.k] = b.dataset.t; delete e.so[b.dataset.k]; }
    else if (a === 'sem-so') e.so[b.dataset.k] = 1;
    else if (a === 'sem-mais') S.todas[b.dataset.k] = !S.todas[b.dataset.k];
    else if (a === 'sem-foto') { S.sel = S.sel === b.dataset.i ? '' : b.dataset.i; S.leg = null; S.td = false; }
    else if (a === 'sem-on' || a === 'sem-leg') {
      if (!S.sel) return; var J = junto(x, S.ab, n, rf.iso), f = J.fotos.filter(function (y) { return y.id === S.sel; })[0]; if (!f) return;
      if (a === 'sem-on') { (e.foto[f.id] = e.foto[f.id] || {}).on = !f.on; }
      else { var nv = limpa(S.leg != null ? S.leg : f.leg), al = S.td ? J.fotos.filter(function (y) { return letras(y.leg) === letras(f.leg); }) : [f]; al.forEach(function (y) { (e.foto[y.id] = e.foto[y.id] || {}).leg = nv; }); S.sel = ''; S.leg = null; S.td = false; }
    }
    x.redesenha();
  }
  // o que se digita fica guardado na hora (a página pode se refazer no meio); true: é desta página
  function campo(x, t, muda) {
    if (!t || !t.dataset) return false; var n = t.dataset.n, rf = x.rf();
    if (t.dataset.semPdf) { if (muda) { lerArquivos(x, t.files); t.value = ''; } return true; }
    if (t.dataset.semSv) { if (muda) { (ed(rf.iso, n).serv[t.dataset.semSv] = ed(rf.iso, n).serv[t.dataset.semSv] || {}).on = t.checked; x.redesenha(); } return true; }
    if (t.dataset.semTx) { (ed(rf.iso, n).serv[t.dataset.semTx] = ed(rf.iso, n).serv[t.dataset.semTx] || {}).txt = t.value.replace(/\s*\n\s*/g, ' '); return true; }
    if (t.dataset.semLeg) { S.leg = t.value; return true; }
    if (t.dataset.semTd) { S.td = t.checked; return true; }
    return false;
  }
  raiz.SupSemanais = { ler: ler, folhas: folhas, pagina: pagina, acao: acao, campo: campo, ocupado: function (ses) { return !!S.vai && S.ses === ses; }, _t: { numCt: numCt, limpa: limpa, letras: letras, linhas: linhas, junto: junto, zera: zera, S: function () { return S; } } };
})(typeof window !== 'undefined' ? window : globalThis);
