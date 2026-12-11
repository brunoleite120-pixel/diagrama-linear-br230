/* v372 (11/12/2026): o PDF final de cada relatório da medição da supervisora (etapa 10, prancha Sup 20).
   O Word do site reserva uma página para cada página de anexo, com um hiperlink escondido (https://anexo.invalid/<prod>/<n>/<k>/<i>/<total>).
   A pessoa salva o Word em PDF ("Salvar como PDF", que leva os hiperlinks), envia na página Anexos, e aqui:
   1) os links do PDF dizem em que página entra cada página de cada anexo;
   2) a página do anexo é desenhada ali, abaixo do link, entre as margens, sem tocar no cabeçalho e no rodapé do Word (que já trazem o
      número certo da página); o link sai do PDF;
   3) o número de páginas não muda: o termo de encerramento, o índice e o "Página X de Y" do Word já contam as páginas reservadas.
   Também o .zip da medição (sem compressão: PDF já vem comprimido), montado aos pedaços para não juntar tudo na memória.
   Precisa de lib/pdf-lib.min.js (pdf-lib 1.17.1, global PDFLib). */
(function (raiz) {
  'use strict';
  var PREF = 'https://anexo.invalid/';
  function L() { var x = raiz.PDFLib; if (!x) throw new Error('a biblioteca de PDF não carregou'); return x; }
  function abre(bytes) { return L().PDFDocument.load(bytes, { ignoreEncryption: true, updateMetadata: false, throwOnInvalidObject: false }); }
  // (Sol, 4ª rodada) PDF cifrado (mesmo o que abre sem senha) sairia em branco: é recusado já na contagem e na junção
  function abreAnexo(bytes) { return abre(bytes).then(function (d) { if (d.isEncrypted) { var e = new Error('está protegido (o pdf-lib não lê PDF cifrado e a página sairia em branco): abra e salve pela impressora "Microsoft Print to PDF" e envie de novo'); e.protegido = true; throw e; } return d; }); }
  function rot(p) { var a = Number(p.getRotation().angle) || 0; return ((Math.round(a / 90) * 90) % 360 + 360) % 360; }
  // páginas de um PDF (com o tamanho visível, já girado)
  function contar(bytes) {
    return abreAnexo(bytes).then(function (d) {
      return { paginas: d.getPageCount(), pags: d.getPages().map(function (p) { var c = p.getCropBox(), r = rot(p); return r % 180 ? { w: c.height, h: c.width } : { w: c.width, h: c.height }; }) };
    });
  }
  // os links das páginas reservadas: [{pg (0 a n-1), prod, n, k, i, tot, rect: [x1, y1, x2, y2]}]. O Word pode partir um link em duas
  // linhas: as partes com o mesmo endereço na mesma página viram um retângulo só
  function lerLinks(doc) {
    var P = L(), out = [], N = P.PDFName;
    doc.getPages().forEach(function (pag, pg) {
      var an = pag.node.Annots(); if (!an) return;
      var por = {};
      for (var j = 0; j < an.size(); j++) {
        var d = an.lookupMaybe(j, P.PDFDict); if (!d) continue;
        var st = d.get(N.of('Subtype')); if (!st || st.toString() !== '/Link') continue;
        var A = d.lookupMaybe(N.of('A'), P.PDFDict); if (!A) continue;
        var u = A.lookupMaybe(N.of('URI'), P.PDFString, P.PDFHexString); if (!u) continue;
        var url = u.decodeText ? u.decodeText() : String(u.asString ? u.asString() : u);
        if (url.indexOf(PREF) !== 0) continue;
        var rc = d.lookupMaybe(N.of('Rect'), P.PDFArray); if (!rc) continue;
        var r = [0, 1, 2, 3].map(function (q) { var v = rc.lookup(q); return v && v.asNumber ? v.asNumber() : 0; });
        var R = [Math.min(r[0], r[2]), Math.min(r[1], r[3]), Math.max(r[0], r[2]), Math.max(r[1], r[3])];
        if (por[url]) { var o = por[url].rect; por[url].rect = [Math.min(o[0], R[0]), Math.min(o[1], R[1]), Math.max(o[2], R[2]), Math.max(o[3], R[3])]; por[url].idx.push(j); }
        else por[url] = { rect: R, idx: [j] };
      }
      Object.keys(por).forEach(function (url) {
        // v372 (Sol): o 6º pedaço é a impressão digital do anexo (tipo, contrato, arquivos e tamanhos): troca de ordem ou de arquivo aparece
        var m = /^https:\/\/anexo\.invalid\/([^\/]+)\/(\d+)\/(\d+)\/(\d+)\/(\d+)(?:\/([0-9a-f]{1,16}))?\/?$/.exec(url), mr = /^https:\/\/anexo\.invalid\/([^\/]+)\/(\d+)\/rel(?:\/([0-9a-f]{1,16}))?\/?$/.exec(url);
        var dec = function (x) { try { return decodeURIComponent(x); } catch (e) { return null; } };
        if (mr) { out.push({ pg: pg, url: url, rect: por[url].rect, idx: por[url].idx, ok: dec(mr[1]) != null, rel: true, prod: dec(mr[1]), n: +mr[2], gid: mr[3] || '' }); return; }
        var okm = !!m && +m[4] >= 1 && +m[4] <= +m[5] && dec(m[1]) != null;
        out.push({ pg: pg, url: url, rect: por[url].rect, idx: por[url].idx, ok: okm, prod: m && dec(m[1]), n: m && +m[2], k: m && +m[3], i: m && +m[4], tot: m && +m[5], fp: m && m[6] || '' });
      });
    });
    return out;
  }
  // a área onde a página do anexo entra: entre as margens do Word (retrato ou paisagem, como o sup-docx) e abaixo do link
  function area(pag, rect) {
    var sz = pag.getSize(), dei = sz.width > sz.height;
    // v372 (Neon): no retrato o rodapé do Word tem 4 linhas e a linha cinza dele fica a ~59 pt da borda; o anexo para acima dela
    var esq = dei ? 70.9 : 85.05, dir = dei ? 70.9 : 56.7, base = dei ? 62.7 : 66;
    // v372 (Sol): pinta de branco toda a área, do link até a margem de baixo (o que alguém escreveu ali no Word não fica por baixo do anexo)
    return { x0: esq, x1: sz.width - dir, y0: base, y1: Math.min(sz.height - 20, rect[3] + 1), cobre: [Math.min(esq, rect[0]) - 1, base, Math.max(sz.width - dir, rect[2]) + 1, rect[3] + 1] };
  }
  // desenha a página (já embutida) na área: gira junto o /Rotate dela; deita mais 90° se assim couber bem maior (planilha deitada em
  // página em pé); fica no alto da área, no meio na largura
  function desenha(pag, emb, giro, a) {
    var P = L(), W = emb.width, H = emb.height, vw = giro % 180 ? H : W, vh = giro % 180 ? W : H;
    var rw = a.x1 - a.x0, rh = a.y1 - a.y0;
    if (!(rw > 20) || !(rh > 20) || !(W > 0) || !(H > 0)) throw new Error('página sem área para o anexo');
    var s1 = Math.min(rw / vw, rh / vh), s2 = Math.min(rw / vh, rh / vw), deita = s2 > s1 * 1.15, s = deita ? s2 : s1;
    var th = ((deita ? 90 : 0) - giro + 720) % 360, t = th * Math.PI / 180, c = Math.cos(t), sn = Math.sin(t);
    var xs = [], ys = [];
    [[0, 0], [W, 0], [0, H], [W, H]].forEach(function (q) { var u = q[0] * s, v = q[1] * s; xs.push(u * c - v * sn); ys.push(u * sn + v * c); });
    var mx = Math.min.apply(null, xs), Mx = Math.max.apply(null, xs), my = Math.min.apply(null, ys), My = Math.max.apply(null, ys);
    var x = a.x0 + (rw - (Mx - mx)) / 2 - mx, y = a.y1 - (My - my) - my;
    pag.drawRectangle({ x: a.cobre[0], y: a.cobre[1], width: a.cobre[2] - a.cobre[0], height: a.cobre[3] - a.cobre[1], color: P.rgb(1, 1, 1), borderWidth: 0 });
    pag.drawPage(emb, { x: x, y: y, xScale: s, yScale: s, rotate: P.degrees(th) });
  }
  // v372 (Sol): carimbos, assinaturas visíveis e campos preenchidos são anotações, que o embedPage não leva. Aqui a aparência de cada
  // anotação visível (/AP /N, ou o estado /AS) é desenhada no conteúdo da página, como faz o "achatar" dos programas de PDF; os links e
  // as notas que só abrem ao clicar ficam de fora. Com alguma, o PDF é gravado e aberto de novo (para o embed ler só fluxos brutos).
  // o valor de um campo (no widget ou no campo pai): vazio, "Off" ou nada = sem valor
  function valorCampo(P, d) {
    for (var q = 0, x = d; x && q < 20; q++) {
      var v = x.get(P.PDFName.of('V'));
      if (v) { var t = String(v); return t !== '/Off' && t !== '()' && t !== '<>' && t !== '<FEFF>'; }
      x = x.lookupMaybe(P.PDFName.of('Parent'), P.PDFDict);
    }
    return false;
  }
  // a aparência normal que dá para desenhar: /AP /N um fluxo, ou o estado /AS dentro dele (Sol, 3ª rodada: /AP vazio não conta)
  function apNormal(P, src, d) {
    var ap = d.lookupMaybe(P.PDFName.of('AP'), P.PDFDict); if (!ap) return null;
    var nn = ap.get(P.PDFName.of('N')), nv = nn && src.context.lookup(nn), ref = null;
    if (nv instanceof P.PDFDict && !(nv instanceof P.PDFStream)) { var as = d.get(P.PDFName.of('AS')); ref = as ? nv.get(as) : null; }
    else ref = nn;
    var fx = ref && src.context.lookup(ref);
    return fx instanceof P.PDFStream && ref instanceof P.PDFRef ? ref : null;
  }
  function comAnotacoes(bytes, nomeArq) {
    var P = L(), N = P.PDFName, muda = false;
    return abreAnexo(bytes).then(function (src) {
      // v372 (Sol, 2ª rodada): campo preenchido sem aparência (ou o PDF pede "refazer aparências"): o pdf-lib gera a aparência, como o leitor faria
      var af = src.catalog.lookupMaybe(N.of('AcroForm'), P.PDFDict);
      if (af) {
        var na = af.lookupMaybe(N.of('NeedAppearances'), P.PDFBool), refaz = !!(na && na.asBoolean());
        var semAp = src.getPages().some(function (pag) { var an = pag.node.Annots(); if (!an) return false; for (var j = 0; j < an.size(); j++) { var d = an.lookupMaybe(j, P.PDFDict); if (d && String(d.get(N.of('Subtype'))) === '/Widget' && !apNormal(P, src, d) && valorCampo(P, d)) return true; } return false; });
        if (refaz || semAp) {
          try {
            var form = src.getForm();
            // com "refazer aparências", todos; senão, só os campos com algum widget sem aparência utilizável (o /AP vazio também)
            form.getFields().forEach(function (fd) {
              try { if (refaz || fd.acroField.getWidgets().some(function (w) { return !apNormal(P, src, w.dict); })) form.markFieldAsDirty(fd.ref); } catch (e) { /* campo que o pdf-lib não conhece: fica a aparência que tem */ }
            });
            form.updateFieldAppearances();
          } catch (e) { /* sem como gerar: a conferência de baixo recusa o que ficou sem aparência */ }
        }
      }
      src.getPages().forEach(function (pag, pgi) {
        var an = pag.node.Annots(); if (!an) return;
        var giro = ((pag.getRotation().angle % 360) + 360) % 360;
        for (var j = 0; j < an.size(); j++) {
          var d = an.lookupMaybe(j, P.PDFDict); if (!d) continue;
          var st = String(d.get(N.of('Subtype')) || '');
          if (st === '/Link' || st === '/Popup' || st === '/Text') continue;   // links e notas que só abrem ao clicar
          var fl = d.lookupMaybe(N.of('F'), P.PDFNumber), f = fl ? fl.asNumber() : 0;
          if (f & 2 || f & 32) continue;   // escondida, ou "não mostrar"
          var rc0 = d.lookupMaybe(N.of('Rect'), P.PDFArray), R0 = rc0 ? [0, 1, 2, 3].map(function (q) { var v = rc0.lookup(q); return v && v.asNumber ? v.asNumber() : 0; }) : [0, 0, 0, 0];
          if (!(Math.abs(R0[2] - R0[0]) > 0.5) || !(Math.abs(R0[3] - R0[1]) > 0.5)) continue;   // sem área (assinatura vazia, por exemplo)
          var fxRef = apNormal(P, src, d);
          if (!fxRef) {
            if (st === '/Widget' && !valorCampo(P, d)) continue;   // campo vazio: nada a desenhar
            throw new Error((nomeArq ? nomeArq + ', ' : '') + 'página ' + (pgi + 1) + ': tem ' + (st === '/Widget' ? 'um campo preenchido' : 'uma anotação (' + st.slice(1) + ')') + ' que o site não consegue desenhar. Abra o anexo e salve pela impressora "Microsoft Print to PDF" (fica tudo no papel) e envie de novo');
          }
          var ref = fxRef, fx = src.context.lookup(ref);
          var rc = d.lookupMaybe(N.of('Rect'), P.PDFArray); if (!rc) continue;
          var R = [0, 1, 2, 3].map(function (q) { var v = rc.lookup(q); return v && v.asNumber ? v.asNumber() : 0; });
          var bb = fx.dict.lookupMaybe(N.of('BBox'), P.PDFArray); if (!bb) continue;
          var B = [0, 1, 2, 3].map(function (q) { var v = bb.lookup(q); return v && v.asNumber ? v.asNumber() : 0; });
          var mt = fx.dict.lookupMaybe(N.of('Matrix'), P.PDFArray), M = mt ? [0, 1, 2, 3, 4, 5].map(function (q) { var v = mt.lookup(q); return v && v.asNumber ? v.asNumber() : 0; }) : [1, 0, 0, 1, 0, 0];
          var xs = [], ys = [];
          [[B[0], B[1]], [B[2], B[1]], [B[0], B[3]], [B[2], B[3]]].forEach(function (c) { xs.push(M[0] * c[0] + M[2] * c[1] + M[4]); ys.push(M[1] * c[0] + M[3] * c[1] + M[5]); });
          var bx = Math.min.apply(null, xs), by = Math.min.apply(null, ys), bw = Math.max.apply(null, xs) - bx, bh = Math.max.apply(null, ys) - by;
          var rx = Math.min(R[0], R[2]), ry = Math.min(R[1], R[3]), rw = Math.abs(R[2] - R[0]), rh = Math.abs(R[3] - R[1]);
          if (!(bw > 0) || !(bh > 0) || !(rw > 0) || !(rh > 0)) continue;
          var sx = rw / bw, sy = rh / bh, nome = pag.node.newXObject('AnotVia', ref), ops = [P.pushGraphicsState()];
          // "não girar" numa página girada: a anotação fica em pé para quem lê, girando em volta do canto de cima à esquerda (ISO 32000, 12.5.3)
          if (f & 16 && giro) {
            var t = giro * Math.PI / 180, c = Math.cos(t), sn = Math.sin(t), px = rx, py = ry + rh;
            ops.push(P.concatTransformationMatrix(1, 0, 0, 1, px, py), P.concatTransformationMatrix(c, sn, -sn, c, 0, 0), P.concatTransformationMatrix(1, 0, 0, 1, -px, -py));
          }
          ops.push(P.concatTransformationMatrix(sx, 0, 0, sy, rx - sx * bx, ry - sy * by), P.drawObject(nome), P.popGraphicsState());
          pag.pushOperators.apply(pag, ops);
          muda = true;
        }
      });
      return muda ? src.save({ addDefaultPage: false }).then(abre) : src;
    });
  }
  function tiraLinks(doc, ls) {
    var P = L(), por = {};
    ls.forEach(function (l) { (por[l.pg] = por[l.pg] || []).push.apply(por[l.pg], l.idx); });
    Object.keys(por).forEach(function (pg) {
      var an = doc.getPage(Number(pg)).node.Annots(); if (!an) return;
      por[pg].sort(function (a, b) { return b - a; }).forEach(function (j) { an.remove(j); });
    });
    void P;
  }
  // junta: miolo (bytes do PDF salvo pelo Word); o.prod e o.n conferem que é o PDF deste relatório; o.slots[k] = {nome, n (páginas que
  // o anexo tem hoje), fp (impressão digital de hoje), nArq, arquivo: function (i) → Promise<Uint8Array>}; o.prog(texto)
  function juntar(miolo, o) {
    var prog = o.prog || function () {};
    var doc, ls, total, gid = "";
    return abre(miolo).then(function (d) {
      doc = d; total = d.getPageCount(); ls = lerLinks(d);
      var erros = [], mapa = {}, outros = ls.filter(function (l) { return l.ok && (l.prod !== String(o.prod) || l.n !== Number(o.n)); });
      if (outros.length) throw new Error('este PDF é do Word de outro relatório (' + outros[0].prod + ' da ' + outros[0].n + 'ª); envie o do P' + o.prod + ' da ' + o.n + 'ª');
      // sem marca do relatório nem lugar de anexo: não é o PDF do Word baixado na página (ou saiu pela impressora de PDF, que perde os links)
      if (!ls.some(function (l) { return l.ok; })) throw new Error('este PDF não veio do Word baixado nesta página, ou foi salvo por uma impressora de PDF (que perde os links). Abra o Word baixado aqui e use Arquivo › Salvar como › PDF');
      var rels = ls.filter(function (l) { return l.rel; }); gid = rels.length === 1 ? rels[0].gid : "";
      if (!rels.length) erros.push('o PDF não tem a marca do relatório (o termo de encerramento foi apagado ou trocado no Word?)');
      else if (rels.length > 1) erros.push('o PDF tem a marca do relatório mais de uma vez (o termo foi copiado no Word?)');
      else if (rels[0].pg !== total - 1) erros.push('a marca do relatório não está na última página (o termo de encerramento tem de ser a última página)');
      if (ls.some(function (l) { return !l.ok; })) erros.push('há link de anexo com endereço estranho (o Word foi editado?)');
      var pgs = {};
      rels.forEach(function (l) { pgs[l.pg] = 1; });
      ls.forEach(function (l) {
        if (!l.ok || l.rel) return;
        if (pgs[l.pg]) erros.push('a página ' + (l.pg + 1) + ' tem dois lugares de anexo');
        pgs[l.pg] = 1;
        var m = mapa[l.k] = mapa[l.k] || { tot: l.tot, pg: {} };
        if (m.tot !== l.tot || m.fp !== undefined && m.fp !== l.fp) erros.push('o anexo ' + (l.k + 1) + ' aparece com dois totais de páginas');
        m.fp = l.fp;
        if (m.pg[l.i] != null) erros.push('a página ' + l.i + ' do anexo ' + (l.k + 1) + ' aparece duas vezes');
        m.pg[l.i] = l;
      });
      (o.slots || []).forEach(function (sl, k) {
        var m = mapa[k];
        if (!m) { erros.push('o Word não tem as páginas reservadas de "' + sl.nome + '" (baixe o Word de novo nesta página e salve em PDF)'); return; }
        if (m.tot !== sl.n) erros.push('"' + sl.nome + '" tem hoje ' + sl.n + (sl.n === 1 ? ' página' : ' páginas') + ', e o Word reservou ' + m.tot + ' (o anexo mudou depois do Word: baixe o Word de novo)');
        else if (sl.fp && m.fp !== sl.fp) erros.push('"' + sl.nome + '" não é mais o mesmo do Word (outro arquivo, ou a ordem dos anexos mudou): baixe o Word de novo');
        // as páginas de um anexo em ordem, uma depois da outra no PDF
        for (var q = 2; q <= m.tot; q++) if (m.pg[q] && m.pg[q - 1] && m.pg[q].pg !== m.pg[q - 1].pg + 1) { erros.push('as páginas reservadas de "' + sl.nome + '" não estão seguidas no PDF (o Word foi editado?)'); break; }
        for (var i = 1; i <= m.tot; i++) if (!m.pg[i]) erros.push('falta no PDF a página ' + i + ' de ' + m.tot + ' de "' + sl.nome + '" (o Word foi editado ou o PDF saiu sem os links: salve pelo "Salvar como PDF" do Word)');
      });
      // v372 (Sol, 2ª rodada): os anexos na ordem do relatório (o 2º depois do 1º, e assim por diante)
      for (var ka = 1; ka < (o.slots || []).length; ka++) { var A0 = mapa[ka - 1], A1 = mapa[ka]; if (A0 && A1 && A0.pg[A0.tot] && A1.pg[1] && A1.pg[1].pg <= A0.pg[A0.tot].pg) { erros.push('os anexos estão fora de ordem no PDF (o Word foi editado?): baixe o Word de novo'); break; } }
      Object.keys(mapa).forEach(function (k) { if (!(o.slots || [])[k]) erros.push('o PDF tem lugar para um anexo ' + (Number(k) + 1) + ' que o relatório não tem mais (baixe o Word de novo)'); });
      if (erros.length) { var e = new Error(erros.slice(0, 4).join('; ') + (erros.length > 4 ? ' (e mais ' + (erros.length - 4) + ')' : '')); e.lista = erros; throw e; }
      // um anexo por vez, um arquivo por vez (a memória do navegador é o limite: prova de 09/12); o arquivo é pedido na hora e solto depois
      var cadeia = Promise.resolve(), feitas = 0, nAnx = 0;
      (o.slots || []).forEach(function (sl, k) {
        var i0 = 0;
        for (var fi = 0; fi < sl.nArq; fi++) (function (fi) {
          cadeia = cadeia.then(function () {
            prog('Trazendo ' + sl.nome + (sl.nArq > 1 ? ' (arquivo ' + (fi + 1) + ' de ' + sl.nArq + ')' : '') + '…');
            return sl.arquivo(fi);
          }).then(function (bytes) { prog('Juntando ' + sl.nome + (sl.nArq > 1 ? ' (arquivo ' + (fi + 1) + ' de ' + sl.nArq + ')' : '') + '…'); var nmA = sl.nomeArq ? sl.nomeArq(fi) : sl.nome + (sl.nArq > 1 ? ' (arquivo ' + (fi + 1) + ')' : '');
            return comAnotacoes(bytes, nmA).catch(function (e) { if (e && e.protegido) e.message = nmA + ' ' + e.message; throw e; }); }).then(function (src) {
            var sp = src.getPages();
            // a CropBox com os cantos em ordem (há PDF com a caixa invertida); o pdf-lib leva o canto de baixo à origem
            var caixas = sp.map(function (p) { var c = p.getCropBox(), x0 = Math.min(c.x, c.x + c.width), y0 = Math.min(c.y, c.y + c.height); return { left: x0, bottom: y0, right: x0 + Math.abs(c.width), top: y0 + Math.abs(c.height) }; });
            return doc.embedPages(sp, caixas).then(function (embs) {
              embs.forEach(function (emb, j) {
                var lk = mapa[k].pg[i0 + j + 1];
                if (!lk) throw new Error('"' + sl.nome + '" veio com mais páginas do que o Word reservou');
                var pag = doc.getPage(lk.pg);
                desenha(pag, emb, rot(sp[j]), area(pag, lk.rect));
                feitas++;
              });
              i0 += sp.length;
            });
          });
        })(fi);
        cadeia = cadeia.then(function () {
          if (i0 !== mapa[k].tot) throw new Error('"' + sl.nome + '" veio com ' + i0 + ' páginas e o Word reservou ' + mapa[k].tot);
          nAnx += i0;
        });
      });
      return cadeia.then(function () {
        tiraLinks(doc, ls);
        prog('Gravando o PDF final…');
        return doc.save({ addDefaultPage: false });
      }).then(function (bytes) { return { bytes: bytes, total: total, anexo: nAnx, miolo: total - nAnx, desenhadas: feitas, gid: gid }; });
    });
  }
  // ---------------------------------------------------------------- .zip sem compressão, a partir de Blobs (nomes em UTF-8)
  var TAB = null;
  function crcTab() { if (TAB) return TAB; TAB = new Uint32Array(256); for (var n = 0; n < 256; n++) { var c = n; for (var k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; TAB[n] = c >>> 0; } return TAB; }
  function crcBlob(b) {
    var t = crcTab(), c = 0xFFFFFFFF, P = 8 * 1048576, ini = 0;
    function vai() {
      if (ini >= b.size) return Promise.resolve((c ^ 0xFFFFFFFF) >>> 0);
      var fim = Math.min(b.size, ini + P);
      return b.slice(ini, fim).arrayBuffer().then(function (ab) { var u = new Uint8Array(ab); for (var i = 0; i < u.length; i++) c = t[(c ^ u[i]) & 0xFF] ^ (c >>> 8); ini = fim; return vai(); });
    }
    return vai();
  }
  function zip(itens) {
    var enc = new TextEncoder(), partes = [], cent = [], off = 0, d = new Date();
    var dt = ((d.getFullYear() - 1980) << 9) | ((d.getMonth() + 1) << 5) | d.getDate(), hr = (d.getHours() << 11) | (d.getMinutes() << 5) | (d.getSeconds() >> 1);
    var tot = itens.reduce(function (a, x) { return a + x.blob.size + 200; }, 0);
    if (itens.length > 65000) return Promise.reject(new Error('arquivos demais para um .zip'));
    if (tot > 4000 * 1048576) return Promise.reject(new Error('o .zip passaria de 4 GB; baixe os PDFs um por um'));
    var c = Promise.resolve();
    itens.forEach(function (it) {
      c = c.then(function () { return crcBlob(it.blob); }).then(function (crc) {
        var nm = enc.encode(it.nome), tam = it.blob.size;
        var lh = new DataView(new ArrayBuffer(30));
        lh.setUint32(0, 0x04034b50, true); lh.setUint16(4, 20, true); lh.setUint16(6, 0x0800, true); lh.setUint16(8, 0, true); lh.setUint16(10, hr, true); lh.setUint16(12, dt, true);
        lh.setUint32(14, crc, true); lh.setUint32(18, tam, true); lh.setUint32(22, tam, true); lh.setUint16(26, nm.length, true); lh.setUint16(28, 0, true);
        var ch = new DataView(new ArrayBuffer(46));
        ch.setUint32(0, 0x02014b50, true); ch.setUint16(4, 20, true); ch.setUint16(6, 20, true); ch.setUint16(8, 0x0800, true); ch.setUint16(10, 0, true); ch.setUint16(12, hr, true); ch.setUint16(14, dt, true);
        ch.setUint32(16, crc, true); ch.setUint32(20, tam, true); ch.setUint32(24, tam, true); ch.setUint16(28, nm.length, true); ch.setUint32(42, off, true);
        partes.push(lh.buffer, nm, it.blob); cent.push(ch.buffer, nm);
        off += 30 + nm.length + tam;
      });
    });
    return c.then(function () {
      var tc = cent.reduce(function (a, x) { return a + x.byteLength; }, 0), fim = new DataView(new ArrayBuffer(22));
      fim.setUint32(0, 0x06054b50, true); fim.setUint16(8, itens.length, true); fim.setUint16(10, itens.length, true); fim.setUint32(12, tc, true); fim.setUint32(16, off, true);
      return new Blob(partes.concat(cent, [fim.buffer]), { type: 'application/zip' });
    });
  }
  raiz.SupPdf = { contar: contar, juntar: juntar, zip: zip, _int: { lerLinks: lerLinks, area: area, desenha: desenha, abre: abre, comAnotacoes: comAnotacoes } };
})(typeof window !== 'undefined' ? window : globalThis);
