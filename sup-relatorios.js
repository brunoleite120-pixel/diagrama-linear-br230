/* Relatórios da supervisora (CT 393) em Word, v336: etapa 3 (Produto 02 e Produto 08B). Carregado só quando alguém pede um relatório.
 *   SupRel.montar(arquivoOuBuffer, plano) -> Promise<{ bytes: Uint8Array, trocas: [], marcas: [], avisos: [], slots: [] }>
 * Modelo + troca (estudo de 09/12, revisoes/2026-12-09-analise-medicao-393/_docx46.md): o .docx do mês anterior, do jeito que foi enviado,
 * é o modelo. O site troca só o que muda de um mês para o outro e deixa todo o resto (texto fixo, estilos, cabeçalho, mapas, BDP) como está:
 *   - o número da medição ("46º" -> "47º") e o mês ("MAIO/2026", "MAIO de 2026", "mês de MAIO"); ano errado no modelo é corrigido e marcado;
 *   - por contrato, as tabelas do mês (financeiro, avaliações, check lists, chuva, ICM): imagem desenhada pelo site (modo 'img')
 *     ou tabela do próprio Word (modo 'tab'); os gráficos (Curva S, ICM) vão sempre como imagem;
 *   - as datas de "Prazos e tendências", o componente ambiental e os percentuais do ICMNP;
 *   - o termo de encerramento passa a contar as páginas sozinho (campo NUMPAGES), e o Word atualiza sumário e campos ao abrir.
 * plano = { produto: '02'|'08B', nAnt, n, mesAnt: 'aaaa-mm', mes: 'aaaa-mm', modo: 'img'|'tab', fonte,
 *           cts: { '558': { blocos: { fin: { m, nome } | { svg, nome } | { png:{bytes,w,h} }, ... }, prazos: { ini, fim, prazo }, ambiental, pct: { Bom, Regular, Ruim, 'Péssimo' } } },
 *           png: function (bloco) -> Promise<{ bytes, w, h }> (no navegador: desenha o modelo ou o gráfico) }
 * Funciona no navegador e no node (teste), sem DOMParser: o XML é tratado como texto, como na planilha (sup-planilha.js).
 */
(function (raiz) {
  'use strict';
  var MESES = ['JANEIRO', 'FEVEREIRO', 'MARÇO', 'ABRIL', 'MAIO', 'JUNHO', 'JULHO', 'AGOSTO', 'SETEMBRO', 'OUTUBRO', 'NOVEMBRO', 'DEZEMBRO'];
  var IMG = /\.(png|jpe?g|gif|emf|wmf)$/i;
  function u16(v, o) { return v.getUint16(o, true); }
  function u32(v, o) { return v.getUint32(o, true); }
  function stream(bytes, tipo, comprimir) {
    var Cls = comprimir ? raiz.CompressionStream : raiz.DecompressionStream;
    if (typeof Cls !== 'function') return Promise.reject(new Error('este navegador não monta relatórios; atualize o navegador'));
    var s = new Cls(tipo), w = s.writable.getWriter(); w.write(bytes); w.close();
    return new Response(s.readable).arrayBuffer().then(function (b) { return new Uint8Array(b); });
  }
  var TAB = null;
  function crc32(b) {
    if (!TAB) { TAB = new Uint32Array(256); for (var n = 0; n < 256; n++) { var c = n; for (var k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; TAB[n] = c >>> 0; } }
    var x = 0xFFFFFFFF; for (var i = 0; i < b.length; i++) x = TAB[(x ^ b[i]) & 0xFF] ^ (x >>> 8);
    return (x ^ 0xFFFFFFFF) >>> 0;
  }
  // ---------------------------------------------------------------- zip: o que não muda é copiado comprimido como veio (as imagens são quase tudo)
  function lerZip(buf) {
    var v = new DataView(buf), n = buf.byteLength, fim = -1;
    for (var i = n - 22; i >= Math.max(0, n - 65557); i--) if (u32(v, i) === 0x06054b50) { fim = i; break; }
    if (fim < 0) throw new Error('o arquivo não é um Word .docx');
    var qtd = u16(v, fim + 10), p = u32(v, fim + 16), lista = [], td = new TextDecoder();
    for (var k = 0; k < qtd; k++) {
      if (u32(v, p) !== 0x02014b50) throw new Error('arquivo Word danificado');
      var met = u16(v, p + 10), crc = u32(v, p + 16), cz = u32(v, p + 20), tam = u32(v, p + 24), ln = u16(v, p + 28), le = u16(v, p + 30), lc = u16(v, p + 32), off = u32(v, p + 42);
      var nome = td.decode(new Uint8Array(buf, p + 46, ln)), ini = off + 30 + u16(v, off + 26) + u16(v, off + 28);
      lista.push({ nome: nome, met: met, crc: crc, tam: tam, raw: new Uint8Array(buf, ini, cz) });
      p += 46 + ln + le + lc;
    }
    return lista;
  }
  function abrir(a) {
    if (a.bytes) return Promise.resolve(a.bytes);
    if (a.met === 0) return Promise.resolve(a.raw.slice());
    if (a.met === 8) return stream(a.raw, 'deflate-raw', false);
    return Promise.reject(new Error('compressão desconhecida no Word'));
  }
  function gravarZip(lista) {
    return Promise.all(lista.map(function (a) {
      if (!a.bytes) return Promise.resolve(null);
      return IMG.test(a.nome) ? Promise.resolve(a.bytes) : stream(a.bytes, 'deflate-raw', true);
    })).then(function (comp) {
      var enc = new TextEncoder(), partes = [], central = [], off = 0, d = new Date();
      var hora = (d.getHours() << 11) | (d.getMinutes() << 5) | (d.getSeconds() >> 1), dia = ((d.getFullYear() - 1980) << 9) | ((d.getMonth() + 1) << 5) | d.getDate();
      lista.forEach(function (a, i) {
        var novo = !!a.bytes, met = novo ? (IMG.test(a.nome) ? 0 : 8) : a.met, cz = novo ? comp[i] : a.raw, crc = novo ? crc32(a.bytes) : a.crc, tam = novo ? a.bytes.length : a.tam;
        var nm = enc.encode(a.nome), lh = new DataView(new ArrayBuffer(30)), ch = new DataView(new ArrayBuffer(46));
        lh.setUint32(0, 0x04034b50, true); lh.setUint16(4, 20, true); lh.setUint16(6, 0x0800, true); lh.setUint16(8, met, true); lh.setUint16(10, hora, true); lh.setUint16(12, dia, true);
        lh.setUint32(14, crc, true); lh.setUint32(18, cz.length, true); lh.setUint32(22, tam, true); lh.setUint16(26, nm.length, true);
        partes.push(new Uint8Array(lh.buffer), nm, cz);
        ch.setUint32(0, 0x02014b50, true); ch.setUint16(4, 20, true); ch.setUint16(6, 20, true); ch.setUint16(8, 0x0800, true); ch.setUint16(10, met, true); ch.setUint16(12, hora, true); ch.setUint16(14, dia, true);
        ch.setUint32(16, crc, true); ch.setUint32(20, cz.length, true); ch.setUint32(24, tam, true); ch.setUint16(28, nm.length, true); ch.setUint32(42, off, true);
        central.push(new Uint8Array(ch.buffer), nm);
        off += 30 + nm.length + cz.length;
      });
      var tc = central.reduce(function (s, x) { return s + x.length; }, 0), end = new DataView(new ArrayBuffer(22));
      end.setUint32(0, 0x06054b50, true); end.setUint16(8, lista.length, true); end.setUint16(10, lista.length, true); end.setUint32(12, tc, true); end.setUint32(16, off, true);
      var tudo = partes.concat(central, [new Uint8Array(end.buffer)]), tot = tudo.reduce(function (s, x) { return s + x.length; }, 0), out = new Uint8Array(tot), q = 0;
      tudo.forEach(function (x) { out.set(x, q); q += x.length; });
      return out;
    });
  }
  // ---------------------------------------------------------------- XML como texto
  function desesc(s) { return String(s).replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&#x([0-9a-f]+);/gi, function (m, n) { return String.fromCharCode(parseInt(n, 16)); }).replace(/&#(\d+);/g, function (m, n) { return String.fromCharCode(+n); }).replace(/&amp;/g, '&'); }
  function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'); }
  function semCaixas(x) { return x.replace(/<w:txbxContent>[\s\S]*?<\/w:txbxContent>/g, ''); }
  function textoDe(x) { var t = '', re = /<w:t(?:\s[^>]*)?>([^<]*)<\/w:t>/g, m; while ((m = re.exec(x))) t += desesc(m[1]); return t; }
  function proprio(x) { return textoDe(semCaixas(x)); }
  function caixas(x) { var o = [], re = /<w:txbxContent>([\s\S]*?)<\/w:txbxContent>/g, m; while ((m = re.exec(x))) { var t = textoDe(m[1]).trim(); if (t && o.indexOf(t) < 0) o.push(t); } return o.join(' | '); }
  function estilo(x) { var m = /^<w:p\b[^>]*>\s*<w:pPr>([\s\S]*?)<\/w:pPr>/.exec(x); var s = m && /<w:pStyle w:val="([^"]+)"/.exec(m[1]); return s ? s[1] : ''; }
  function blips(x) { var o = [], re = /<a:blip\b[^>]*?r:embed="([^"]+)"/g, m; while ((m = re.exec(x))) if (o.indexOf(m[1]) < 0) o.push(m[1]); return o; }
  // os elementos de primeiro nível do corpo (parágrafo, tabela, sdt), na ordem
  function elementos(corpo) {
    var re = /<(\/?)w:(p|tbl|sdt)(?=[\s>\/])[^>]*?(\/?)>/g, m, nivel = 0, ini = 0, tipo = '', out = [];
    while ((m = re.exec(corpo))) {
      if (m[3] === '/') { if (nivel === 0) out.push({ ini: m.index, fim: re.lastIndex, tipo: m[2] }); continue; }
      if (!m[1]) { if (nivel === 0) { ini = m.index; tipo = m[2]; } nivel++; }
      else { nivel--; if (nivel === 0) out.push({ ini: ini, fim: re.lastIndex, tipo: tipo }); }
    }
    return out.map(function (e) {
      var x = corpo.slice(e.ini, e.fim);
      e.xml = x; e.texto = e.tipo === 'p' ? proprio(x) : ''; e.leg = e.tipo === 'p' ? caixas(x) : ''; e.estilo = e.tipo === 'p' ? estilo(x) : ''; e.imgs = blips(x);
      return e;
    });
  }
  // troca de texto que atravessa os pedaços (runs) de um mesmo parágrafo: o trecho novo fica no pedaço onde a troca começa
  function trocaTextos(xml, regras) {
    var re = /<w:t(?:\s[^>]*)?>([^<]*)<\/w:t>|<\/?w:p[\s>\/]/g, m, grupos = [[]], toks = [];
    grupos[0].pIni = 0;
    while ((m = re.exec(xml))) {
      if (m[0].indexOf('<w:t') !== 0) { var ng = []; ng.pIni = m[0].charAt(1) === '/' ? -1 : m.index; grupos.push(ng); continue; }
      var tk = { ini: m.index, fim: re.lastIndex, t: desesc(m[1] || ''), t0: null };
      toks.push(tk); grupos[grupos.length - 1].push(tk);
    }
    var n = 0;
    grupos.forEach(function (g) {
      if (!g.length) return;
      regras.forEach(function (rg) {
        var s = g.map(function (k) { return k.t; }).join(''), ms = [], mm;
        rg.re.lastIndex = 0;
        var meta = { pIni: g.pIni, est: g.pIni >= 0 ? ((/<w:pStyle w:val="([^"]+)"/.exec(xml.slice(g.pIni, g.pIni + 700).split('</w:pPr>')[0]) || [])[1] || '') : '' };
        while ((mm = rg.re.exec(s))) { ms.push({ i: mm.index, f: mm.index + mm[0].length, r: rg.fn(mm, s, meta) }); if (!rg.re.global) break; if (mm[0] === '') rg.re.lastIndex++; }
        ms.reverse().forEach(function (x) {
          if (x.r == null || x.r === s.slice(x.i, x.f)) return;
          var st = 0, i = 0;
          while (i < g.length && st + g[i].t.length <= x.i) { st += g[i].t.length; i++; }
          if (i >= g.length) return;
          var k = g[i], fimAqui = x.f <= st + k.t.length, resto = x.f - (st + k.t.length);
          if (k.t0 == null) k.t0 = k.t;
          k.t = k.t.slice(0, x.i - st) + x.r + (fimAqui ? k.t.slice(x.f - st) : '');
          for (var j = i + 1; j < g.length && resto > 0; j++) { var c = Math.min(resto, g[j].t.length); if (g[j].t0 == null) g[j].t0 = g[j].t; g[j].t = g[j].t.slice(c); resto -= c; }
          n++;
        });
      });
    });
    var out = '', p = 0;
    toks.forEach(function (k) { if (k.t0 == null) return; out += xml.slice(p, k.ini) + '<w:t xml:space="preserve">' + esc(k.t) + '</w:t>'; p = k.fim; });
    return { xml: out + xml.slice(p), n: n };
  }
  function casa(modelo, novo) { return modelo === modelo.toUpperCase() ? novo.toUpperCase() : modelo[0] === modelo[0].toUpperCase() ? novo[0] + novo.slice(1).toLowerCase() : novo.toLowerCase(); }
  // o texto inteiro de um parágrafo ou célula (sem mexer nas caixas de texto): fica no primeiro pedaço, os outros ficam vazios
  function poeTexto(px, novo) {
    var cx = [], re0 = /<w:txbxContent>[\s\S]*?<\/w:txbxContent>/g, m;
    while ((m = re0.exec(px))) cx.push([m.index, re0.lastIndex]);
    var dentro = function (i) { return cx.some(function (c) { return i >= c[0] && i < c[1]; }); };
    var re = /<w:t(?:\s[^>]*)?>([^<]*)<\/w:t>/g, out = '', p = 0, prim = true;
    while ((m = re.exec(px))) {
      if (dentro(m.index)) continue;
      out += px.slice(p, m.index) + '<w:t xml:space="preserve">' + (prim ? esc(novo) : '') + '</w:t>'; p = re.lastIndex; prim = false;
    }
    return prim ? px : out + px.slice(p);
  }
  // ---------------------------------------------------------------- tabela do Word a partir do modelo do site ({ w:[px], h:[px], cel:[{ r, c, cs, rs, t, b, al, fill, cor }] })
  function tabelaXml(m, o) {
    var W = m.w.reduce(function (a, b) { return a + b; }, 0), larg = Math.max(2000, Math.round(o.larg || 9000)), s = larg / (W * 15);
    var pt = m.pt || Math.max(5, Math.min(10, Math.round(9 * s * 2) / 2)), hp = Math.round(pt * 2), fonte = o.fonte || 'Calibri';
    var cols = m.w.map(function (w) { return Math.max(100, Math.round(w / W * larg)); }), oc = {};
    m.cel.forEach(function (x) { for (var r = x.r; r < x.r + (x.rs || 1); r++) for (var c = x.c; c < x.c + (x.cs || 1); c++) oc[r + ',' + c] = x; });
    var brd = '<w:tblBorders>' + ['top', 'left', 'bottom', 'right', 'insideH', 'insideV'].map(function (b) { return '<w:' + b + ' w:val="single" w:sz="4" w:space="0" w:color="000000"/>'; }).join('') + '</w:tblBorders>';
    var x = '<w:tbl><w:tblPr><w:tblW w:w="' + cols.reduce(function (a, b) { return a + b; }, 0) + '" w:type="dxa"/><w:jc w:val="center"/>' + brd +
      '<w:tblLayout w:type="fixed"/><w:tblCellMar><w:top w:w="0" w:type="dxa"/><w:left w:w="40" w:type="dxa"/><w:bottom w:w="0" w:type="dxa"/><w:right w:w="40" w:type="dxa"/></w:tblCellMar><w:tblLook w:val="0000"/></w:tblPr>' +
      '<w:tblGrid>' + cols.map(function (c) { return '<w:gridCol w:w="' + c + '"/>'; }).join('') + '</w:tblGrid>';
    var kn = false;   // v354 (Sol): as linhas de cabeçalho ficam presas à primeira linha de dados (não sobram sozinhas no pé da página)
    var par = function (cel) {
      var t = String(cel && cel.t != null ? cel.t : '').replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\uFFFE\uFFFF]/g, '').replace(/\r\n?/g, '\n').replace(/\t/g, ' '), al = cel && cel.al === 'r' ? 'right' : cel && cel.al === 'l' ? 'left' : 'center';
      var rpr = '<w:rPr><w:rFonts w:ascii="' + fonte + '" w:hAnsi="' + fonte + '" w:cs="' + fonte + '"/>' + (cel && cel.b ? '<w:b/><w:bCs/>' : '') + (cel && cel.cor ? '<w:color w:val="' + String(cel.cor).replace('#', '') + '"/>' : '') +
        '<w:sz w:val="' + hp + '"/><w:szCs w:val="' + hp + '"/></w:rPr>';
      return '<w:p><w:pPr>' + (kn ? '<w:keepNext/>' : '') + '<w:spacing w:before="0" w:after="0" w:line="240" w:lineRule="auto"/><w:ind w:left="0" w:right="0" w:firstLine="0"/><w:jc w:val="' + al + '"/>' + rpr + '</w:pPr>' +
        t.split('\n').map(function (l, i) { return '<w:r>' + rpr + (i ? '<w:br/>' : '') + '<w:t xml:space="preserve">' + esc(l) + '</w:t></w:r>'; }).join('') + '</w:p>';
    };
    for (var r = 0; r < m.h.length; r++) {
      kn = r < (o.cab || 0);
      x += '<w:tr><w:trPr>' + (r < (o.cab || 0) ? '<w:tblHeader/>' : '') + '<w:cantSplit/><w:trHeight w:val="' + Math.max(160, Math.round(m.h[r] * 15 * s)) + '" w:hRule="atLeast"/></w:trPr>';
      for (var c = 0; c < cols.length;) {
        var cel = oc[r + ',' + c], cs = cel ? (cel.cs || 1) : 1, w = 0, k;
        for (k = c; k < c + cs && k < cols.length; k++) w += cols[k];
        var cont = cel && cel.r !== r, fill = cel && cel.fill ? String(cel.fill).replace('#', '') : 'FFFFFF';
        x += '<w:tc><w:tcPr><w:tcW w:w="' + w + '" w:type="dxa"/>' + (cs > 1 ? '<w:gridSpan w:val="' + cs + '"/>' : '') +
          (cel && (cel.rs || 1) > 1 ? (cont ? '<w:vMerge/>' : '<w:vMerge w:val="restart"/>') : '') +
          '<w:shd w:val="clear" w:color="auto" w:fill="' + fill + '"/>' + (cel && cel.vert ? '<w:textDirection w:val="btLr"/>' : '') + '<w:vAlign w:val="center"/></w:tcPr>' + par(cont ? null : cel) + '</w:tc>';
        c += cs;
      }
      x += '</w:tr>';
    }
    return x + '</w:tbl>';
  }
  // ---------------------------------------------------------------- imagens
  function achaDesenho(x, rid) {
    var b = x.indexOf('r:embed="' + rid + '"'); if (b < 0) return null;
    var i1 = x.lastIndexOf('<wp:inline', b), i2 = x.lastIndexOf('<wp:anchor', b), ini = Math.max(i1, i2);
    if (ini < 0) return null;
    var tag = i1 > i2 ? '</wp:inline>' : '</wp:anchor>', fim = x.indexOf(tag, b);
    return fim < 0 ? null : { ini: ini, fim: fim + tag.length, b: b };
  }
  function trocaImagem(x, rid, ridNovo, w, h, cyMax) {
    var d = achaDesenho(x, rid); if (!d) return null;
    var s = x.slice(d.ini, d.fim), e = /<wp:extent cx="(\d+)" cy="(\d+)"\/>/.exec(s);
    if (!e) return null;
    var cx = +e[1], cy = Math.round(cx * h / w), lim = cyMax || 8640000;
    if (cy > lim) { cx = Math.round(cx * lim / cy); cy = lim; }
    s = s.replace(e[0], '<wp:extent cx="' + cx + '" cy="' + cy + '"/>')
      .replace(/(<pic:spPr\b[^>]*>[\s\S]*?<a:ext )cx="\d+" cy="\d+"/, '$1cx="' + cx + '" cy="' + cy + '"')
      .replace(/<a:srcRect\b[^>]*\/>/g, '<a:srcRect/>')
      .replace(new RegExp('<a:blip\\b([^>]*?)r:embed="' + rid + '"([^>]*?)(?:/>|>[\\s\\S]*?</a:blip>)'), function (m0, a, b2) { return '<a:blip' + a + 'r:embed="' + ridNovo + '"' + b2.replace(/\s*\/$/, '') + '/>'; });
    return x.slice(0, d.ini) + s + x.slice(d.fim);
  }
  // tira o pedaço (run) com a imagem; a legenda (caixa de texto) e o título do parágrafo ficam
  function tiraImagem(x, rid) {
    var d = achaDesenho(x, rid); if (!d) return null;
    var ini = Math.max(x.lastIndexOf('<w:r>', d.ini), x.lastIndexOf('<w:r ', d.ini)), fim = x.indexOf('</w:r>', d.fim);
    if (ini < 0 || fim < 0) return null;
    return x.slice(0, ini) + x.slice(fim + 6);
  }
  function imgPar(rid, cx, cy, id) {
    return '<w:p><w:pPr><w:spacing w:before="60" w:after="60"/><w:ind w:left="0" w:right="0" w:firstLine="0"/><w:jc w:val="center"/></w:pPr><w:r><w:drawing><wp:inline distT="0" distB="0" distL="0" distR="0">' +
      '<wp:extent cx="' + cx + '" cy="' + cy + '"/><wp:docPr id="' + id + '" name="VIA-230 ' + id + '"/>' +
      '<a:graphic xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main"><a:graphicData uri="http://schemas.openxmlformats.org/drawingml/2006/picture">' +
      '<pic:pic xmlns:pic="http://schemas.openxmlformats.org/drawingml/2006/picture"><pic:nvPicPr><pic:cNvPr id="0" name="via230_' + id + '.png"/><pic:cNvPicPr/></pic:nvPicPr>' +
      '<pic:blipFill><a:blip r:embed="' + rid + '"/><a:stretch><a:fillRect/></a:stretch></pic:blipFill><pic:spPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="' + cx + '" cy="' + cy + '"/></a:xfrm>' +
      '<a:prstGeom prst="rect"><a:avLst/></a:prstGeom></pic:spPr></pic:pic></a:graphicData></a:graphic></wp:inline></w:drawing></w:r></w:p>';
  }
  function tamanho(x, rid) { var d = achaDesenho(x, rid), e = d && /<wp:extent cx="(\d+)" cy="(\d+)"\/>/.exec(x.slice(d.ini, d.fim)); return e ? { cx: +e[1], cy: +e[2] } : null; }
  // ---------------------------------------------------------------- onde fica cada bloco do mês
  var RE_CT = /N[º°o]?\.?\s*0?2\s*0*(\d{3})\s*\/\s*(\d{4})/i;
  function ehCapitulo(e, prod) {
    if (e.tipo !== 'p' || /^Sum/i.test(e.estilo)) return null;
    var m = (prod === '01' ? /\b0?2\s*0*(\d{3})\s*\/\s*(\d{4})/ : RE_CT).exec(e.texto);   // v347: no 01 o título é "EMPRESA - 02 00558/2025", sem o Nº
    if (!m) return null;
    if (prod === '02' ? /^(Ttulo1|T[ií]tulo1|Heading1)$/i.test(e.estilo) || /^\s*CONTRATO\s+N/i.test(e.texto) && e.texto.length < 60 : prod === '01' ? /^RTA1$/i.test(e.estilo) : /^RTA2$/i.test(e.estilo)) return m[1];
    return null;
  }
  function ehSecao(e) { return e.tipo === 'p' && e.texto.trim() && /^(Ttulo2|T[ií]tulo2|Heading2|RTA2|RTA3|SemEspaamento)$/i.test(e.estilo) ? e.texto.trim().toUpperCase() : ''; }
  function legendaPerto(els, i) {
    if (els[i].leg) return els[i].leg;
    for (var k = i - 1; k >= Math.max(0, i - 3); k--) {
      var e = els[k]; if (e.imgs.length) break;
      var t = (e.leg || (/^(Tabela|Figura|Gr[aá]fico)/i.test(e.texto.trim()) || /Legenda/i.test(e.estilo) ? e.texto : '')).trim();
      if (t) return t;
    }
    var n = els[i + 1];
    if (n && !n.imgs.length) { var t2 = (n.leg || (/^(Figura|Tabela)/i.test(n.texto.trim()) ? n.texto : '')).trim(); if (t2) return t2; }
    return '';
  }
  // a legenda de uma imagem: a dela, a do parágrafo seguinte (o modelo de junho/2026 põe a legenda depois) ou a de antes
  function mapaLeg(els, i) {
    if (els[i].leg) return els[i].leg;
    if (/Legenda/i.test(els[i].estilo) || /^Figura/i.test(els[i].texto.trim())) return els[i].texto;
    for (var k = i + 1; k <= Math.min(els.length - 1, i + 2); k++) { var e = els[k]; if (e.imgs.length || e.tipo !== 'p') break; if (/Legenda/i.test(e.estilo) || /^Figura/i.test(e.texto.trim())) return e.texto; if (e.texto.trim()) break; }
    return legendaPerto(els, i);
  }
  function tipoTabP02(leg) {
    var c = String(leg || '').toUpperCase();
    if (/FINANCEIRO/.test(c)) return 'fin';
    if (/RESUMOS? DAS AVALIA/.test(c)) return 'aval';
    if (/CHECK\s*-?\s*LIST/.test(c) && /DRENAGEM/.test(c)) return 'dren';
    if (/CHECK\s*-?\s*LIST/.test(c) && /AMBIENTAL/.test(c)) return 'amb';
    if (/CHECK\s*-?\s*LIST/.test(c)) return 'check';
    if (/PLUVIOM/.test(c)) return 'chuva';
    return null;
  }
  function tipoP02(cap, sec) {
    var c = cap.toUpperCase();
    if (/MAPA/.test(c) || /BOLETIM/.test(c) || /BOLETIM/.test(sec)) return null;
    if (/FINANCEIRO/.test(c)) return 'fin';
    if (/CURVA/.test(c) || /CURVA/.test(sec)) return 'curva';
    if (/RESUMOS? DAS AVALIA/.test(c)) return 'aval';
    if (/CHECK\s*-?\s*LIST/.test(c) && /DRENAGEM/.test(c)) return 'dren';
    if (/CHECK\s*-?\s*LIST/.test(c) && /AMBIENTAL/.test(c)) return 'amb';
    if (/CHECK\s*-?\s*LIST/.test(c)) return 'check';
    if (/PLUVIOM/.test(c) || /PLUVIOM/.test(sec)) return 'chuva';
    if (/VALORES PREVISTOS/.test(sec)) return 'fin';
    return null;
  }
  // v347: Produto 01 · a legenda de uma tabela ou quadro: a da própria imagem (texto ou caixa), a do "QUADRO" logo depois (os quadros de
  // equipe têm a legenda embaixo) ou a de até dois parágrafos antes
  function legP01(els, i) {
    var e = els[i], RE = /^(Tabela|Quadro|Figura)/i;
    if (e.leg) return { t: e.leg, i: i };
    if (/QUADRO DE EQUIPE/i.test(e.texto) && /^(RTA\d|SemEspaamento)$/i.test(e.estilo)) return { t: 'QUADRO DA EQUIPE (no título da seção)', i: -1 };   // 665: a 1ª parte da equipe fica no parágrafo do título
    if (RE.test(e.texto.trim()) && !/^(RTA\d|Ttulo\d|T[ií]tulo\d|Heading\d|SemEspaamento)$/i.test(e.estilo)) return { t: e.texto, i: i };   // o título "QUADRO DE EQUIPE…" do 665 não é legenda
    var n = els[i + 1];
    if (n && n.tipo === 'p' && !n.imgs.length && /^QUADRO/i.test((n.leg || n.texto).trim())) return { t: n.leg || n.texto, i: i + 1 };
    for (var k = i - 1; k >= Math.max(0, i - 2); k--) {
      var p = els[k]; if (p.imgs.length || p.tipo !== 'p') break;
      var t = (p.leg || (RE.test(p.texto.trim()) ? p.texto : '')).trim(); if (/^QUADRO/i.test(t)) break;   // a legenda do quadro fica embaixo dele: a de cima é do anterior
      if (t) return { t: t, i: k };
    }
    return { t: '', i: -1 };
  }
  function tipoP01(leg) {
    var c = String(leg || '').toUpperCase();
    if (/IDENTIFICA[ÇC][ÃA]O DOS CONTRATOS/.test(c)) return 'mestra';
    if (/INFORMA[ÇC][ÕO]ES ADMINISTRATIVAS/.test(c)) return 'adm';
    if (/FINANCEIR/.test(c)) return 'fin';
    if (/EMPENH/.test(c)) return 'emp';
    if (/^QUADRO/.test(c) && /EQUIPAMENTOS/.test(c)) return 'eqq';
    if (/^QUADRO/.test(c) && /EQUIPE/.test(c)) return 'eqp';
    return null;
  }
  function mapear(els, prod, av) {
    var cap = prod === '01' ? '393' : null, sec = '', slots = [], vistos = {}, lev = null, tabs = {}, legAt = '';
    els.forEach(function (e, i) {
      var c = ehCapitulo(e, prod);
      if (c) { cap = c; sec = ''; vistos = {}; tabs = {}; legAt = ''; }
      else if (e.tipo === 'p' && /^(Ttulo1|T[ií]tulo1|RTA1)$/i.test(e.estilo) && /CONSIDERA|TERMO/i.test(e.texto)) cap = null;
      var s = ehSecao(e); if (s && !c) sec = s;
      // a parte trocada inteira: o levantamento do 08B e (v337) o boletim de desempenho do 02
      var reSec = /^08/.test(prod) ? /LEVANTAMENTO/ : /BOLETIM/;
      if (lev && (c || !cap || s && !reSec.test(s))) lev = null;
      // v346: no 08A, o unifilar gerencial (capítulo de título 1 depois dos contratos) é a parte trocada do 393
      if (prod === '08A' && e.tipo === 'p' && /^(Ttulo1|T[ií]tulo1|RTA1)$/i.test(e.estilo) && /UNIFILAR/i.test(e.texto)) { cap = '393'; sec = ''; vistos = {}; lev = { ct: '393', tipo: 'lev', i: i, imgs: [], tbls: [], graf: -1 }; slots.push(lev); return; }
      // v337: o mapa de localização (do contrato no capítulo; o do 393, fora dos capítulos, no 08B)
      e.imgs.forEach(function (rid) {
        var lg = mapaLeg(els, i);
        if (prod === '01' && !/MAPA/i.test(lg)) for (var q = i + 1; q <= Math.min(els.length - 1, i + 5); q++) {   // v347: a Figura 1 do 01 tem a legenda numa caixa 4 parágrafos abaixo
          var eq = els[q]; if (eq.imgs.length || eq.tipo !== 'p') break;
          var tq = eq.leg || (/Legenda/i.test(eq.estilo) || /^Figura/i.test(eq.texto.trim()) ? eq.texto : '');
          if (tq.trim()) { lg = tq; break; } if (eq.texto.trim()) break;
        }
        if (!/MAPA/i.test(lg)) return;
        // v343 (Neon): a Figura 1A que o próprio site pôs no mês anterior vira um lugar próprio (troca a imagem, não repete)
        var ctm = /Figura\s*1A\b/i.test(els[i].texto || '') ? '393pc' : cap || (/00393/.test(lg) ? '393' : null);
        if (!ctm || vistos['mapa:' + ctm]) return;
        vistos['mapa:' + ctm] = 1; e.mapaRid = rid; slots.push({ ct: ctm, tipo: 'mapa', i: i, rid: rid });
      });
      if (!cap) return;
      if (s && reSec.test(s) && !lev) { lev = { ct: cap, tipo: 'lev', i: i, imgs: [], tbls: [], graf: -1 }; slots.push(lev); }
      if (lev && prod === '02' && e.tipo === 'tbl') lev.tbls.push(i);
      // v337: desde junho/2026 o gerador da equipe põe financeiro, avaliações, check lists e chuva como tabelas do Word (antes eram imagens)
      if (s) legAt = '';
      if (prod === '02' && e.tipo === 'p' && /Legenda/i.test(e.estilo)) legAt = e.texto;
      if (prod === '02' && !lev && e.tipo === 'tbl' && !/DATA DE IN[IÍ]CIO/i.test(textoDe(e.xml))) {
        var tt = tipoTabP02(legAt);
        if (tt && !vistos[tt]) { if (!tabs[tt]) { tabs[tt] = { ct: cap, tipo: 'lev', sub: tt, i: i, imgs: [], tbls: [], graf: -1 }; slots.push(tabs[tt]); } tabs[tt].tbls.push(i); }
      }
      if (lev && i > lev.i && /GR[AÁ]FICO/i.test(e.texto + ' ' + e.leg)) lev.graf = i;
      if (e.tipo === 'tbl' && /DATA DE IN[IÍ]CIO/i.test(textoDe(e.xml))) slots.push({ ct: cap, tipo: 'prazos', i: i });
      if (e.tipo === 'p' && /COMPONENTE AMBIENTAL/.test(sec) && e.texto.trim().length > 30 && !s && !vistos.ambiental) { vistos.ambiental = 1; slots.push({ ct: cap, tipo: 'ambiental', i: i }); }
      if (prod === '08B' && e.tipo === 'p' && /encontra-se/i.test(e.texto)) slots.push({ ct: cap, tipo: 'pct', i: i });
      e.imgs.forEach(function (rid) {
        if (rid === e.mapaRid) return;
        if (prod === '01') {
          var lg = legP01(els, i), t1 = tipoP01(lg.t);
          if (!t1) return;
          if (vistos[t1]) {
            // 46ª, capítulo do 310: a tabela financeira veio com a legenda de empenho (duas "SITUAÇÃO DO EMPENHO"); a primeira é a financeira
            if (t1 === 'emp' && !vistos.fin && vistos.emp.tipo === 'emp') { vistos.emp.tipo = 'fin'; vistos.emp.legFix = 1; vistos.fin = vistos.emp; }
            else if (/^eq/.test(t1) && i - vistos[t1].ult <= 3) { vistos[t1].extra = (vistos[t1].extra || []).concat({ i: i, rid: rid }); vistos[t1].ult = i; return; }   // a continuação do mesmo quadro (665: duas imagens)
            else { av.push('No ' + cap + ', a imagem de "' + t1 + '" apareceu duas vezes; a segunda ficou como estava.'); return; }
          }
          var sl = { ct: cap, tipo: t1, i: i, rid: rid, legI: lg.i, ult: i }; vistos[t1] = sl; slots.push(sl);
          return;
        }
        if (prod === '02') {
          if (lev) { lev.imgs.push({ i: i, rid: rid }); return; }
          var t = tipoP02(legendaPerto(els, i), sec);
          if (!t || tabs[t]) return;
          if (vistos[t]) { av.push('No ' + cap + ', a imagem de "' + t + '" apareceu duas vezes; a segunda ficou como estava.'); return; }
          vistos[t] = 1; slots.push({ ct: cap, tipo: t, i: i, rid: rid });
        } else if (lev) lev.imgs.push({ i: i, rid: rid });
      });
    });
    return slots;
  }
  // v349 (etapa 9): Produtos 05A, 05B e 07 · um capítulo por contrato (mapa, serviços executados, registro fotográfico, diário de obra,
  // controle tecnológico, não conformidade). Fotos, RDO e ensaios são páginas coladas de fora: saem do Word e ficam marcados para o PDF final.
  var SEC05 = /^(MAPA DO CONTRATO|SERVICOS EXECUTADOS|REGISTRO FOTOGRAFICO|DIARIO DE OBRA|CONTROLE TECNOLOGICO|QUADRO DE NAO CONFORMIDADES?)$/;
  var ANX05 = { 'REGISTRO FOTOGRAFICO': 'Registro fotográfico', 'DIARIO DE OBRA': 'Diário de obra', 'CONTROLE TECNOLOGICO': 'Controle tecnológico' };
  // o parágrafo reescrito inteiro perde os campos (o mês do 05B é um campo DOCPROPERTY): senão o Word recalcula e o mês aparece de novo no fim
  function semCampos(x) { return x.replace(/<w:r\b[^>]*>(?:(?!<\/w:r>)[\s\S])*?(?:<w:fldChar\b|<w:instrText\b)(?:(?!<\/w:r>)[\s\S])*?<\/w:r>/g, '').replace(/<w:fldSimple\b[^>]*>|<\/w:fldSimple>/g, ''); }
  function semAc(t) { return String(t || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toUpperCase(); }
  function mapear05(els, prod, av) {
    var cap = null, sec = '', slots = [], vistos = {}, serv = null, pontes = null;
    els.forEach(function (e, i) {
      var t = e.texto.trim(), T = semAc(t).replace(/\s+/g, ' ');
      if (e.tipo === 'p' && /^(RTA1|RTA2|MRRTA1|Ttulo1|T[ií]tulo1|Heading1)$/i.test(e.estilo) && t) {
        var m = RE_CT.exec(t);
        if (m) { cap = m[1]; sec = ''; vistos = {}; }
        else if (/DIARIO DE OBRA/.test(T) && /SUPERVIS/.test(T)) { cap = '393'; sec = 'DIARIO DE OBRA'; vistos = {}; }   // 07: o diário da própria supervisora
        else cap = null;
        serv = null; pontes = null;
      } else if (e.tipo === 'p' && !/^Sum/i.test(e.estilo) && t.length < 45 && SEC05.test(T)) { sec = T.replace(/CONFORMIDADES$/, 'CONFORMIDADE'); serv = null; pontes = null; }
      if (!cap) return;
      // a lista de serviços: os parágrafos seguidos depois do "Verificou-se que foram executados…"
      if (serv) { if (e.tipo === 'p' && t && !e.imgs.length && !/<w:br\b[^>]*w:type="page"/.test(e.xml)) serv.lst.push(i); else serv = null; }
      // 424 no 07: da frase das pontes até a última tabela antes do registro fotográfico
      if (pontes) { if (e.tipo === 'tbl' || /^Ponte\b/i.test(t)) pontes.ate = i; }
      if (cap !== '393' && sec === 'SERVICOS EXECUTADOS' && e.tipo === 'p') {
        if (/^Durante o m[êe]s de/i.test(t) && !vistos.intro) { vistos.intro = 1; slots.push({ ct: cap, tipo: 'intro', i: i }); }
        else if (/^Verificou-se que foram executados/i.test(t) && !vistos.serv) { vistos.serv = 1; serv = { ct: cap, tipo: 'serv', i: i, lst: [] }; slots.push(serv); }
      }
      if (cap !== '393' && e.tipo === 'p' && /^No m[êe]s de\b[\s\S]*reforma de ponte/i.test(t)) {
        if (cap === '424' && sec === 'SERVICOS EXECUTADOS' && !vistos.pontes) { vistos.pontes = 1; pontes = { ct: cap, tipo: 'pontes', i: i, ate: i }; slots.push(pontes); }
        else if (cap !== '424') slots.push({ ct: cap, tipo: 'oaeTxt', i: i });
      }
      e.imgs.forEach(function (rid) {
        if (cap !== '393' && !vistos.mapa && (sec === 'MAPA DO CONTRATO' || /MAPA/i.test(mapaLeg(els, i)))) { vistos.mapa = 1; e.mapaRid = rid; slots.push({ ct: cap, tipo: 'mapa', i: i, rid: rid }); return; }
        if (rid === e.mapaRid || !ANX05[sec]) return;
        var k = 'anx:' + sec, sl = vistos[k];
        if (!sl) { sl = vistos[k] = { ct: cap, tipo: 'anexo', i: i, nome: cap === '393' ? 'Diário de obra da supervisora' : ANX05[sec], paras: [] }; slots.push(sl); }
        var p = sl.paras.filter(function (x) { return x.i === i; })[0];
        if (!p) { p = { i: i, rids: [] }; sl.paras.push(p); }
        p.rids.push(rid);
      });
    });
    if (!slots.length) av.push('Nenhum capítulo de contrato foi achado no modelo: confira se é o Word do Produto ' + prod + '.');
    return slots;
  }
  // a tabela de serviços de uma ponte (424, Produto 07): a do modelo, com o cabeçalho dele e uma linha por serviço
  function tabelaPonte(tbl, linhas) {
    var rows = tbl.match(/<w:tr\b[\s\S]*?<\/w:tr>/g) || [];
    if (rows.length < 2) return null;
    var a = tbl.indexOf(rows[0]), b = tbl.lastIndexOf(rows[rows.length - 1]) + rows[rows.length - 1].length, mod = rows[1].replace(/\sw14:(paraId|textId)="[^"]*"/g, '');
    var novas = linhas.map(function (l) {
      var j = 0;
      return mod.replace(/<w:tc\b[\s\S]*?<\/w:tc>/g, function (tc) { var v = l[j++]; return v == null ? tc : poeTexto(tc, v); });
    });
    return tbl.slice(0, a) + rows[0] + novas.join('') + tbl.slice(b);
  }
  // ---------------------------------------------------------------- montar
  // 3. termo de encerramento: as páginas contadas pelo Word (campo), não digitadas (v350: função, usada também pelos produtos 14)
  function termoCampos(e, trocas, marcas, avisos) {
    if (e.tipo !== 'p' || !/p[áa]ginas numeradas/i.test(e.texto)) return;
    var ordT = /OrdText/.test(e.xml);   // v349: o 07 escrevia "Ducentésimo sexto"
    var m = /^([\s\S]*?possui\s+)(\d+)\s*\(([^)]*)\)\s*(p[áa]ginas numeradas sequencialmente de 1 a\s*)(\d+)([\s\S]*)$/i.exec(e.texto);
    if (!m) { avisos.push('Termo de encerramento num formato diferente: o número de páginas ficou como estava.'); return; }
    var rp = (/<w:r\b[^>]*>\s*(<w:rPr>[\s\S]*?<\/w:rPr>)/.exec(semCaixas(e.xml)) || [])[1] || '', ppr = (/^<w:p\b[^>]*>\s*(<w:pPr>[\s\S]*?<\/w:pPr>)/.exec(e.xml) || [])[1] || '';
    rp = rp.replace(/<w:b\/>|<w:bCs\/>/g, '');
    var r = function (t) { return '<w:r>' + rp + '<w:t xml:space="preserve">' + esc(t) + '</w:t></w:r>'; };
    var fld = function (ins, t) { return '<w:fldSimple w:instr=" ' + ins + ' \\* MERGEFORMAT "><w:r>' + rp + '<w:t>' + esc(t) + '</w:t></w:r></w:fldSimple>'; };
    e.xml = '<w:p>' + ppr + r(m[1]) + fld('NUMPAGES', m[2]) + r(' (') + fld('NUMPAGES \\* CardText', m[3]) + r(') ' + m[4]) + fld('NUMPAGES', m[5]) + r(m[6]) + '</w:p>';
    if (m[2] !== m[5]) marcas.push('O termo de encerramento dizia ' + m[2] + ' e "de 1 a ' + m[5] + '"; agora o Word conta as páginas.');
    if (ordT) marcas.push('O termo de encerramento escrevia o número de páginas como ordinal ("' + m[3] + '"); agora sai por extenso, como nos outros produtos.');
    trocas.push('Termo de encerramento: o número de páginas é contado pelo Word (campo), não digitado.');
  }
  function montar(arq, plano) {
    var pBuf = arq instanceof ArrayBuffer ? Promise.resolve(arq) : arq && arq.buffer instanceof ArrayBuffer && arq.byteLength != null ? Promise.resolve(arq.buffer.slice(arq.byteOffset, arq.byteOffset + arq.byteLength)) : arq.arrayBuffer();
    var trocas = [], marcas = [], avisos = [], anexos = [];
    return pBuf.then(function (buf) {
      var zip = lerZip(buf), pega = function (n) { return zip.filter(function (a) { return a.nome === n; })[0]; };
      var docA = pega('word/document.xml'), relA = pega('word/_rels/document.xml.rels'), ctA = pega('[Content_Types].xml'), stA = pega('word/settings.xml'), coA = pega('docProps/core.xml');
      if (!docA || !relA || !ctA) throw new Error('o arquivo não é um relatório em Word (.docx)');
      var td = new TextDecoder();
      return Promise.all([abrir(docA), abrir(relA), abrir(ctA), stA ? abrir(stA) : Promise.resolve(null), coA ? abrir(coA) : Promise.resolve(null)]).then(function (bs) {
        var doc = td.decode(bs[0]), rels = td.decode(bs[1]), tipos = td.decode(bs[2]), sett = bs[3] ? td.decode(bs[3]) : null, core = bs[4] ? td.decode(bs[4]) : null;
        // 1. número e mês, no texto todo
        var mA = MESES[Number(plano.mesAnt.slice(5, 7)) - 1], aA = plano.mesAnt.slice(0, 4), mN = MESES[Number(plano.mes.slice(5, 7)) - 1], aN = plano.mes.slice(0, 4);
        // v336: o número do relatório pode não ser o da medição (o 08B vai um à frente): vale o que o modelo diz, mais um
        var txt0 = doc.replace(/<[^>]+>/g, ''), oA = plano.nAnt, oN = plano.n;
        if (!new RegExp('(^|[^\\d])' + oA + '\\s*[ºª°]').test(txt0)) {
          var mo = /(\d{1,3})\s*[ºª°]\s*RELAT/i.exec(txt0);
          if (mo && Number(mo[1]) !== oA) { oA = Number(mo[1]); oN = oA + 1; marcas.push('O modelo é o ' + oA + 'º relatório (medição ' + plano.nAnt + 'ª): este ficou ' + oN + 'º. Confira se a numeração deste produto vai mesmo à frente da medição.'); }
        }
        // v346: o 08A guarda mês, ano e número nas propriedades do Word (Title, Subject, Category) e mostra por campo DOCPROPERTY.
        // A propriedade é trocada, e o resultado guardado de cada campo já recebe o valor novo e fica fora da troca de texto (senão o Word repete: "MAIOMAIO").
        var props = {};
        if (core) {
          var nCo = 0, NOMES = { 'dc:title': 'Title', 'dc:subject': 'Subject', 'cp:category': 'Category' };
          core = core.replace(/<(dc:title|dc:subject|cp:category)>([^<]*)<\/\1>/g, function (t0, tg, v) {
            var w = v.trim(), nv = null;
            if (tg === 'dc:title' && w && w.toLowerCase() === mA.toLowerCase()) nv = casa(w, mN);
            else if (tg === 'dc:subject' && w === aA) nv = aN;
            else if (tg === 'cp:category' && new RegExp('^' + oA + '\s*[ºª°]?$').test(w)) nv = w.replace(String(oA), String(oN));
            if (nv == null) return t0;
            props[NOMES[tg]] = { de: w, para: nv };
            if (nv === w) return t0;
            nCo++; return '<' + tg + '>' + nv + '</' + tg + '>';
          });
          if (nCo) trocas.push('Propriedades do Word (mês, ano e número que os campos do texto mostram): ' + nCo + (nCo > 1 ? ' trocadas.' : ' trocada.'));
        }
        var protegidos = [];
        // v349: todo campo DOCPROPERTY fica protegido, mesmo o que não muda (Company "5B" no 05B) e o campo simples (w:fldSimple):
        // senão a troca de texto esvazia o resultado, o Word recalcula ao abrir e o valor aparece duas vezes ("46º46", "RMP5B – 46º5B")
        if (/DOCPROPERTY/.test(doc)) {
          var reF = /<w:fldChar\b[^>]*w:fldCharType="(begin|separate|end)"[^>]*\/>|<w:instrText\b[^>]*>([^<]*)<\/w:instrText>/g, mf, pilha = [], faixas = [];
          while ((mf = reF.exec(doc))) {
            if (mf[1] === 'begin') pilha.push({ ins: '', sep: -1 });
            else if (mf[1] === 'separate') { if (pilha.length) pilha[pilha.length - 1].sep = reF.lastIndex; }
            else if (mf[1] === 'end') { var top = pilha.pop(); if (top && top.sep >= 0) { var nm = (/DOCPROPERTY\s+"?(\w+)/i.exec(top.ins) || [])[1]; if (nm) faixas.push({ a: top.sep, b: mf.index, v: props[nm] || null, nm: nm }); } }
            else if (mf[2] != null && pilha.length) pilha[pilha.length - 1].ins += mf[2];
          }
          // a capa usa controles de conteúdo ligados às mesmas propriedades (w:dataBinding): o conteúdo também é protegido
          var reS = /<w:sdtPr>((?:(?!<\/w:sdtPr>)[\s\S])*)<\/w:sdtPr>(?:<w:sdtEndPr\/>|<w:sdtEndPr>(?:(?!<\/w:sdtEndPr>)[\s\S])*<\/w:sdtEndPr>)?<w:sdtContent>/g, ms2, XP = { category: 'Category', title: 'Title', subject: 'Subject' };
          while ((ms2 = reS.exec(doc))) {
            var xp = (/w:xpath="[^"]*:(category|title|subject)\[1\]"/.exec(ms2[1]) || [])[1], fimC = doc.indexOf('</w:sdtContent>', reS.lastIndex);
            if (!xp || fimC < 0 || !props[XP[xp]]) continue;
            if (faixas.some(function (f) { return f.a < fimC && reS.lastIndex < f.b; })) continue;
            faixas.push({ a: reS.lastIndex, b: fimC, v: props[XP[xp]], nm: XP[xp], sdt: 1 });
          }
          var reFs = /<w:fldSimple\b[^>]*w:instr="([^"]*)"[^>]*>([\s\S]*?)<\/w:fldSimple>/g, mfs;
          while ((mfs = reFs.exec(doc))) {
            var nmS = (/DOCPROPERTY\s+"?(\w+)/i.exec(mfs[1]) || [])[1]; if (!nmS) continue;
            var aS = mfs.index + mfs[0].indexOf('>') + 1, bS = aS + mfs[2].length;
            if (!faixas.some(function (f) { return f.a < bS && aS < f.b; })) faixas.push({ a: aS, b: bS, v: props[nmS] || null, nm: nmS, simples: 1 });
          }
          faixas.sort(function (x, y) { return y.a - x.a; }).forEach(function (fx) {
            if (!fx.v) { var mk0 = '\u0001' + protegidos.length + '\u0002'; protegidos.push(doc.slice(fx.a, fx.b)); doc = doc.slice(0, fx.a) + mk0 + doc.slice(fx.b); return; }
            // o resultado do campo pode ter mais que o valor ("45" + "º", "ABRIL" + "/"): só o valor antigo troca, o resto fica
            var seg0 = doc.slice(fx.a, fx.b), tudo = '';
            seg0.replace(/<w:t(?:\s[^>]*)?>([^<]*)<\/w:t>/g, function (t0, t) { tudo += desesc(t); return t0; });
            var novoTxt = tudo.indexOf(fx.v.de) >= 0 ? tudo.replace(fx.v.de, fx.v.para) : fx.v.para;
            var pri = true, seg = seg0.replace(/<w:t(\s[^>]*)?>([^<]*)<\/w:t>/g, function (t0, at) { var t = pri ? esc(novoTxt) : ''; pri = false; return '<w:t xml:space="preserve"' + String(at || '').replace(/\s*xml:space="preserve"/, '') + '>' + t + '</w:t>'; });
            var marca = '\u0001' + protegidos.length + '\u0002';
            // achado da 45ª: depois do campo do número sobrou um algarismo digitado ("45" + "4º" = "454º"); sai e fica marcado
            if (fx.nm === 'Category' && !fx.sdt && !fx.simples) {
              var dep = doc.slice(fx.b, fx.b + 600), md = /^(<w:fldChar\b[^>]*\/>\s*<\/w:r>\s*<w:r\b[^>]*>\s*(?:<w:rPr>[\s\S]*?<\/w:rPr>)?\s*<w:t(?:\s[^>]*)?>)(\d{1,3})(<\/w:t>)/.exec(dep);
              if (md) { doc = doc.slice(0, fx.b) + md[1] + md[3] + doc.slice(fx.b + md[0].length); marcas.push('Depois do número do relatório (campo) havia um "' + md[2] + '" digitado a mais; saiu.'); }
            }
            protegidos.push(seg); doc = doc.slice(0, fx.a) + marca + doc.slice(fx.b);
          });
        }
        // v348 (Sol, B1): a troca automática fica na capa, nos títulos, nas legendas e nas frases-padrão ("46º Relatório", "Período: MAIO/2026",
        // "Em maio de 2026", "mês de maio"); no resto do texto o número e o mês ficam como estão e vão para a lista de conferir
        var i0 = doc.indexOf('<w:body>') + 8, i1 = doc.lastIndexOf('</w:body>'), corpo0 = doc.slice(i0, i1), naoTroca = [], titMes = [];
        var capaFim = (function () { var mc = /<w:pStyle w:val="(T[ií]tulo\d|Ttulo\d|Heading\d|RTA\d|TOC\w*|Sum[aá]rio\w*|Sumrio\w*|CabealhodoSumrio\w*)"/.exec(corpo0); return mc ? mc.index : 0; })();
        function lugarOk(meta, s, i) {
          if (meta.pIni >= 0 && meta.pIni < capaFim) return true;
          if (/T[ií]tulo|Ttulo|Heading|RTA\d|Legenda|Caption|TOC|Sum[aá]rio|Sumrio|Capa/i.test(meta.est)) return true;
          return /^\s*(Tabela|Figura|Quadro|Gr[aá]fico|Anexo)\b/i.test(s);
        }
        function guarda(s, i) { naoTroca.push('…' + s.slice(Math.max(0, i - 50), i + 30).replace(/\s+/g, ' ').trim() + '…'); }
        var nOrd = 0, nMes = 0, regras = [
          { re: new RegExp('(^|[^\\d])' + oA + '(\\s*[ºª°])', 'g'), fn: function (m, s, meta) {
            var dep = s.slice(m.index + m[0].length, m.index + m[0].length + 30);
            var ant1 = s.slice(Math.max(0, m.index - 25), m.index + m[1].length);
            if (!lugarOk(meta, s, m.index) && !/^\s*(Relat[óo]rio|RELAT[ÓO]RIO|Medi[çc][ãa]o\s+(Parcial|Final)|MEDI[ÇC][ÃA]O)/.test(dep) && !/Relat[óo]rio\s*:?\s*[A-Z]{0,4}(?:\d{0,2}[A-Z]?|\u0001\d+\u0002)\s*[–-]?\s*$/i.test(ant1)) { guarda(s, m.index); return m[0]; }
            nOrd++; return m[1] + oN + m[2];
          } },
          // v346: achado da 45ª do 08A ("O 44º Relatório Mensal" no relatório 45): número perto do certo, mas errado, vira o do mês e fica marcado
          { re: /(^|[^\d])(\d{1,3})(\s*[ºª°]\s*Relat[óo]rio\s+Mensal)/gi, fn: function (m) {
            var v = Number(m[2]); if (v === oN || v === oA || Math.abs(v - oA) > 3) return m[0];
            nOrd++; marcas.push('Estava "' + m[2] + 'º Relatório Mensal" (número errado no mês anterior); ficou "' + oN + 'º".'); return m[1] + oN + m[3];
          } },
          // v349 (achado da 45ª do 05B: "RMP5B – 44º"): o número dos dados do relatório perto do certo, mas errado, vira o do mês e fica marcado
          { re: /(Relat[óo]rio\s*:?\s*[A-Z]{2,4}(?:\d{0,2}[A-Z]?|\u0001\d+\u0002)\s*[–-]\s*)(\d{1,3})(\s*[ºª°])/gi, fn: function (m) {
            var v = Number(m[2]); if (v === oN || v === oA || Math.abs(v - oA) > 3) return m[0];
            nOrd++; marcas.push('Os dados do relatório diziam o ' + m[2] + 'º (número errado no mês anterior); ficou o ' + oN + 'º.'); return m[1] + oN + m[3];
          } },
          { re: new RegExp('(^|[^A-Za-zÀ-ú])(' + mA + ')(\\s+de\\s+|\\s*/\\s*)(20\\d\\d|(?=\\s*$))', 'gi'), fn: function (m, s) {
            if (!m[4]) { var antC = s.slice(Math.max(0, m.index - 40), m.index + m[1].length); if (!lugarOk(arguments[2] || {}, s, m.index) && !/(per[íi]odo|refer[êe]ncia|refer[êe]nte|compet[êe]ncia|\bem|\bat[ée]|\bm[êe]s|\bdo m[êe]s|\bno m[êe]s)\s*(de|a|ao)?\s*[:\-–]?\s*$/i.test(antC)) { guarda(s, m.index); return m[0]; } nMes++; return m[1] + casa(m[2], mN) + m[3] + m[4]; }   // v349: o ano é um campo do Word (05B), que a troca de texto não vê
            // v346 (Sol, B1): data completa ("27 de Abril de 2022") e ano longe do mês anterior são história: ficam como estão
            var antes = s.slice(Math.max(0, m.index - 14), m.index + m[1].length);
            if (/\d{1,2}\s*[º°]?\s+de\s*$/i.test(antes)) return m[0];
            if (m[4] !== aA && Math.abs(Number(m[4]) - Number(aA)) > 1) { avisos.push('Ficou como estava: "' + m[2] + m[3] + m[4] + '" (parece uma data antiga, não o mês do relatório). Trecho: "…' + s.slice(Math.max(0, m.index - 60), m.index).trim() + '"'); return m[0]; }
            var ant2 = s.slice(Math.max(0, m.index - 40), m.index + m[1].length);
            if (!lugarOk(arguments[2] || {}, s, m.index) && !/(per[íi]odo|refer[êe]ncia|refer[êe]nte|compet[êe]ncia|\bem|\bat[ée]|\bm[êe]s|\bdo m[êe]s|\bno m[êe]s)\s*(de|a|ao)?\s*[:\-–]?\s*$/i.test(ant2)) { guarda(s, m.index); return m[0]; }
            nMes++;
            if (m[4] !== aA) marcas.push('Estava "' + m[2] + m[3] + m[4] + '" (ano errado no mês anterior); ficou "' + casa(m[2], mN) + m[3] + aN + '". Trecho: "…' + s.slice(Math.max(0, m.index - 60), m.index).trim() + '"');
            return m[1] + casa(m[2], mN) + m[3] + aN;
          } },
          { re: new RegExp('(m[êe]s de\\s+)(' + mA + ')(?![A-Za-zÀ-ú])', 'gi'), fn: function (m) { nMes++; return m[1] + casa(m[2], mN); } },
          // v349 (achado da 45ª do 05B: "Período: MARÇO/2026" no relatório de abril): o período dos dados do relatório é sempre o mês do relatório
          { re: /(Per[íi]odo\s*:\s*)(JANEIRO|FEVEREIRO|MAR[ÇC]O|ABRIL|MAIO|JUNHO|JULHO|AGOSTO|SETEMBRO|OUTUBRO|NOVEMBRO|DEZEMBRO)(\s*\/\s*)(20\d\d|(?=\s*$))/gi, fn: function (m) {
            var campo = !m[4], ano = campo ? '' : aN;
            if (semAc(m[2]) === semAc(mN) && (campo || m[4] === aN)) return m[0];
            nMes++;
            if (semAc(m[2]) !== semAc(mA)) marcas.push('Os dados do relatório diziam "Período: ' + m[2] + '" (mês errado no mês anterior); ficou "' + casa(m[2], mN) + '".');
            return m[1] + casa(m[2], mN) + m[3] + ano;
          } },
          // v348: mês solto no fim de um título (o "-AGOSTO" do 731 no Produto 01, sobra de um mês antigo): sai do título e do sumário, e fica marcado
          { re: /\s*[-–]\s*(JANEIRO|FEVEREIRO|MAR[ÇC]O|ABRIL|MAIO|JUNHO|JULHO|AGOSTO|SETEMBRO|OUTUBRO|NOVEMBRO|DEZEMBRO)(?=\s*\d{0,4}\s*$)/gi, fn: function (m, s, meta) {
            var ehTit = /T[ií]tulo\d|Ttulo\d|Heading\d|RTA\d|TOC|Sum[aá]rio\d|Sumrio\d/i.test((meta && meta.est) || '') ||
              (/SemEspa/i.test((meta && meta.est) || '') && s.trim().length < 120 && s === s.toUpperCase());   // no P01 alguns títulos usam "Sem Espaçamento"
            if (!ehTit) return m[0];
            var tt = s.replace(/\s*\d{0,4}\s*$/, '').trim();
            titMes.push((/TOC|Sum/i.test(meta.est) ? 'sumário: ' : '') + '"' + tt.slice(-70) + '"');
            return '';
          } }
        ];
        // v349 (achados da 46ª, "corrigir e marcar"): no 07 os títulos dizem "00437/2017" (o certo é 2021); no 05B a apresentação diz "Produto 5A"
        var anoVisto = {};
        if (plano.anos) regras.push({ re: /(N[º°o]?\.?\s*0?2\s*0*)(\d{3})(\s*\/\s*)(\d{4})/g, fn: function (m) {
          var certo = plano.anos[m[2]]; if (!certo || certo === m[4]) return m[0];
          var kk = m[2] + '/' + m[4]; if (!anoVisto[kk]) { anoVisto[kk] = 0; } anoVisto[kk]++;
          return m[1] + m[2] + m[3] + certo;
        } });
        if (plano.produto === '05B') regras.push({ re: /(Relat[óo]rio Mensal do Produto\s+)5A\b/g, fn: function (m) { marcas.push('A apresentação dizia "Produto 5A"; ficou "Produto 5B".'); return m[1] + '5B'; } });
        var corpo = trocaTextos(corpo0, regras).xml;
        Object.keys(anoVisto).forEach(function (kk) { var n3 = kk.split('/')[0]; marcas.push('O contrato ' + n3 + ' aparecia como "' + kk + '" (' + anoVisto[kk] + (anoVisto[kk] > 1 ? ' lugares' : ' lugar') + '); o certo é ' + n3 + '/' + plano.anos[n3] + '.'); });
        if (titMes.length) marcas.push('Mês solto no fim de ' + titMes.length + (titMes.length > 1 ? ' títulos' : ' título') + ' (sobra de um mês antigo), tirado: ' + titMes.join(' · ') + '.');
        if (naoTroca.length) avisos.push('Fora da capa, dos títulos e das legendas, ' + naoTroca.length + (naoTroca.length > 1 ? ' lugares citam' : ' lugar cita') + ' o ' + oA + 'º ou ' + mA.toLowerCase() + ' e ficaram como estavam (podem falar de outro mês). Confira: ' + naoTroca.slice(0, 12).join(' · ') + (naoTroca.length > 12 ? ' · e mais ' + (naoTroca.length - 12) : '') + '.');
        if (protegidos.length) corpo = corpo.replace(/\u0001(\d+)\u0002/g, function (t0, n) { return protegidos[Number(n)]; });
        trocas.push('Número ' + (oA !== plano.nAnt ? 'do relatório' : 'da medição') + ': ' + oA + 'º → ' + oN + 'º (' + nOrd + ' lugares); mês: ' + mA + ' → ' + mN + (aA !== aN ? ' de ' + aN : '') + ' (' + nMes + ' lugares).');
        // 2. os blocos de cada contrato
        var els = elementos(corpo), slots = (/^0[57]/.test(plano.produto) ? mapear05 : mapear)(els, plano.produto, avisos), novas = [], depois = {}, k = 0, cts = plano.cts || {};
        // v345 (Sol): o modelo pode ser um Word que o próprio site montou no mês anterior; os números novos começam depois dos que já existem
        (rels.match(/rIdVia(\d+)/g) || []).concat(zip.map(function (x) { return x.nome; }).join(' ').match(/via230_(\d+)\.png/g) || []).forEach(function (m) { var v = Number(/(\d+)/.exec(m)[1]); if (v > k) k = v; });
        Object.keys(cts).forEach(function (c) { if (!slots.some(function (s) { return s.ct === c; })) avisos.push('O contrato ' + c + ' não foi achado no modelo.'); });
        // v336: capítulo do modelo sem o contrato no site fica como no mês anterior: avisa, para ninguém achar que foi atualizado
        slots.filter(function (s) { return s.tipo !== 'mapa' && s.tipo !== 'anexo'; }).map(function (s) { return s.ct; }).filter(function (c, i, l) { return c && l.indexOf(c) === i && !cts[c]; })
          .forEach(function (c) { avisos.push('Capítulo do contrato ' + c + ': o site não tem esse contrato nesta montagem, então ficou igual ao do mês anterior.'); });
        var fila = Promise.resolve();
        slots.forEach(function (s) {
          var e = els[s.i];
          if (s.tipo === 'mapa') {
            if (!plano.mapa) return;
            fila = fila.then(function () {
              return plano.mapa(s.ct).then(function (png) {
                var nome = 'media/via230_' + (++k) + '.png', rid = 'rIdVia' + k, t4 = trocaImagem(e.xml, s.rid, rid, png.w, png.h);
                if (!t4) { avisos.push(s.ct + ': não deu para trocar o mapa.'); return; }
                e.xml = t4; novas.push({ nome: 'word/' + nome, bytes: png.bytes, rid: rid });
                trocas.push(s.ct + ': mapa de localização (desenhado pelo site).');
                // v338: depois do mapa geral do 393, o mapa dos contratos de pontos críticos como "Figura 1A" (só a legenda do 393 é numerada
                // pelo Word; as outras foram digitadas, então um número automático repetiria o "Figura 2" do 437)
                if (s.ct !== '393' || plano.produto === '08A' || plano.produto === '01' || slots.some(function (x) { return x.ct === '393pc'; })) return;
                return plano.mapa('393pc').then(function (png2) {
                  var nome2 = 'media/via230_' + (++k) + '.png', rid2 = 'rIdVia' + k, fd = t4.indexOf('</w:drawing>');
                  if (fd < 0) return;
                  var corte = t4.indexOf('</w:r>', fd) + 6;
                  var x2 = t4.slice(0, corte).split('r:embed="' + rid + '"').join('r:embed="' + rid2 + '"')
                    .replace(/\sw14:(paraId|textId)="[^"]*"/g, '').replace(/<w:lastRenderedPageBreak\/>/g, '')
                    .replace(/<wp:docPr id="\d+"/, '<wp:docPr id="' + (9700 + k) + '"')
                    + '<w:r><w:t xml:space="preserve">Figura 1A - MAPA DOS CONTRATOS DE PONTOS CRÍTICOS – CONTRATO Nº 02 00393/2022</w:t></w:r></w:p>';
                  novas.push({ nome: 'word/' + nome2, bytes: png2.bytes, rid: rid2 });
                  depois[s.i] = (depois[s.i] || '') + x2;
                  trocas.push('393: mapa dos contratos de pontos críticos (Figura 1A, depois do mapa geral).');
                }, function () { avisos.push('393: não deu para desenhar o mapa dos pontos críticos.'); });
              }, function (er) { avisos.push(s.ct + ': não deu para desenhar o mapa (' + (er && er.message || er) + '); ficou o do mês anterior.'); });
            });
            return;
          }
          // v347: a legenda trocada (financeira com nome de empenho) é corrigida e marcada, mesmo que a tabela fique como estava
          if (s.legFix && s.legI >= 0) {
            var el = els[s.legI], lt = trocaTextos(el.xml, [{ re: /SITUA[ÇC][ÃA]O DO EMPENHO/gi, fn: function (m) { return m[0] === m[0].toUpperCase() ? 'SITUAÇÃO FINANCEIRA' : 'Situação financeira'; } }]);
            if (lt.n) { el.xml = lt.xml; marcas.push(s.ct + ': a tabela da situação financeira estava com a legenda de empenho ("' + (el.leg || el.texto).trim().slice(0, 70) + '"); a legenda foi corrigida.'); }
          }
          // v348: chuva de outro mês (a do mês ainda não está no SIAC): a legenda diz de que mês ela é
          var chv = (s.tipo === 'chuva' || s.sub === 'chuva') && cts[s.ct] && cts[s.ct].blocos && cts[s.ct].blocos.chuva;
          if (chv && chv.legMes) {
            for (var q = Math.max(0, s.i - 4); q <= Math.min(els.length - 1, s.i + 4); q++) {
              var eq = els[q]; if (eq.tipo !== 'p' || !/PLUVIOM/i.test(eq.leg || eq.texto) || !/^(Tabela|Quadro)/i.test(String(eq.leg || eq.texto).trim())) continue;
              if ((eq.leg || eq.texto).indexOf(chv.legMes) >= 0) break;
              var lc = trocaTextos(eq.xml, [{ re: /CONTROLE PLUVIOM[ÉE]TRICO/i, fn: function (m) { return m[0] + ' (' + chv.legMes + ')'; } }]);
              if (lc.n) { eq.xml = lc.xml; marcas.push(s.ct + ': a chuva é de ' + chv.legMes.toLowerCase() + ' (a do mês ainda não estava no SIAC); a legenda diz o mês dela.'); }
              break;
            }
          }
          // v349: fotos, RDO e ensaios colados como páginas saem; no lugar fica uma marca que o PDF final troca pelas páginas do mês
          if (s.tipo === 'anexo') {
            var RB = /<w:br\b[^>]*w:type="page"[^>]*\/>/, nI = 0;
            s.paras.forEach(function (x, j) {
              var el = els[x.i], xm = el.xml, brFim = false;
              x.rids.forEach(function (rid) { var t6 = tiraImagem(xm, rid); if (t6) { xm = t6; nI++; } });
              if (RB.test(xm)) brFim = true;
              var sp = (/<w:sectPr\b[\s\S]*?<\/w:sectPr>/.exec(xm) || [''])[0];
              var vazioP = !proprio(xm).trim() && !caixas(xm) && !/<w:drawing|<w:pict/.test(xm);
              var marca = j ? '' : '<w:p><w:pPr><w:keepNext/><w:spacing w:before="240" w:after="120"/><w:jc w:val="center"/>' + (vazioP ? sp : '') + '</w:pPr>' +
                '<w:r><w:rPr><w:b/></w:rPr><w:t xml:space="preserve">[Anexo · ' + esc(s.nome) + ' · CT ' + esc(s.ct) + ']</w:t></w:r>' +
                '<w:r><w:rPr><w:i/><w:sz w:val="20"/></w:rPr><w:br/><w:t xml:space="preserve">As páginas do mês entram aqui no PDF final (aba Arquivos do contrato).</w:t></w:r>' +
                (brFim && !(vazioP && sp) ? '<w:r><w:br w:type="page"/></w:r>' : '') + '</w:p>';
              if (vazioP) { el.vazio = true; if (marca) depois[x.i] = marca + (depois[x.i] || ''); else if (sp) depois[x.i] = '<w:p><w:pPr>' + sp + '</w:pPr></w:p>' + (depois[x.i] || ''); }
              else { el.xml = xm.replace(new RegExp(RB.source, 'g'), ''); if (marca) depois[x.i] = marca + (depois[x.i] || ''); }
            });
            // a quebra de página logo antes das páginas coladas também sai: a marca fica na página do texto
            var p0 = els[s.paras[0].i - 1];
            if (p0 && p0.tipo === 'p' && !p0.vazio && /<w:br\b[^>]*w:type="page"/.test(p0.xml) && !proprio(p0.xml).trim() && !caixas(p0.xml) && p0.xml.indexOf('<w:sectPr') < 0 && !/<w:drawing|<w:pict/.test(p0.xml)) p0.vazio = true;
            anexos.push({ ct: s.ct, nome: s.nome, paginas: nI });
            trocas.push((s.ct === '393' ? 'Supervisora' : s.ct) + ': ' + s.nome.toLowerCase() + ' (' + nI + (nI > 1 ? ' páginas coladas' : ' página colada') + ') saiu do Word; ficou a marca do anexo para o PDF final.');
            return;
          }
          var cd = cts[s.ct]; if (!cd) return;
          if (s.tipo === 'intro') {
            if (!cd.intro || e.texto.trim() === cd.intro) return;
            var mc = /contrato\s+N[º°o]?\.?\s*(?:0?2\s+)?0*(\d{3})\b/i.exec(e.texto);
            if (mc && mc[1] !== s.ct) marcas.push(s.ct + ': o parágrafo dos serviços executados citava o contrato ' + mc[1] + ' (copiado de outro capítulo); ficou o do ' + s.ct + '.');
            e.xml = poeTexto(semCampos(e.xml), cd.intro); trocas.push(s.ct + ': parágrafo dos serviços executados (km, SNV e empresa da ficha).');
            return;
          }
          if (s.tipo === 'serv') {
            if (!cd.servicos || !cd.servicos.length) return;
            var tpl = s.lst.length ? els[s.lst[0]].xml : null;
            if (!tpl) { avisos.push(s.ct + ': a lista de serviços não foi achada no modelo; ficou como estava.'); return; }
            tpl = semCampos(tpl).replace(/\sw14:(paraId|textId)="[^"]*"/g, '').replace(/<w:lastRenderedPageBreak\/>/g, '');
            s.lst.forEach(function (q) { els[q].vazio = true; });
            depois[s.lst[s.lst.length - 1]] = cd.servicos.map(function (x, q, a) { return poeTexto(tpl, x + (q === a.length - 1 ? '.' : ';')); }).join('') + (depois[s.lst[s.lst.length - 1]] || '');
            trocas.push(s.ct + ': serviços executados (' + cd.servicos.length + (cd.servicos.length > 1 ? ' itens' : ' item') + ', dos Textos do mês).');
            return;
          }
          if (s.tipo === 'oaeTxt') {
            if (cd.oae && e.texto.trim() !== cd.oae) { e.xml = poeTexto(semCampos(e.xml), cd.oae); trocas.push(s.ct + ': frase da reforma de ponte (Textos do mês).'); }
            return;
          }
          if (s.tipo === 'pontes') {
            if (!cd.pontes) return;
            var tb0 = null, lb0 = null, br0 = null;
            for (var q2 = s.i + 1; q2 <= s.ate; q2++) {
              var eq2 = els[q2];
              if (eq2.tipo === 'tbl' && !tb0) tb0 = eq2.xml;
              else if (eq2.tipo === 'p' && /^Ponte\b/i.test(eq2.texto.trim()) && !lb0) lb0 = eq2.xml;
              else if (eq2.tipo === 'p' && !br0 && /<w:br\b[^>]*w:type="page"/.test(eq2.xml) && !proprio(eq2.xml).trim() && eq2.xml.indexOf('<w:sectPr') < 0) br0 = eq2.xml;
              eq2.vazio = true;
            }
            var lp = cd.pontes.lista, lim = function (x) { return String(x || '').replace(/\sw14:(paraId|textId)="[^"]*"/g, '').replace(/<w:lastRenderedPageBreak\/>/g, ''); };
            e.xml = poeTexto(semCampos(e.xml), cd.pontes.txt);
            if (lp.length && (!tb0 || !lb0)) {   // modelo de um mês sem ponte: tabela simples do site
              lb0 = lb0 || '<w:p><w:r><w:t>Ponte</w:t></w:r></w:p>';
            }
            depois[s.i] = lp.map(function (o) {
              var tb = tb0 ? tabelaPonte(lim(tb0), o.linhas) : null;
              if (!tb) tb = tabelaXml({ w: [70, 330, 60, 90], h: [22].concat(o.linhas.map(function () { return 20; })), cel: [['Código', 'Serviço', 'Unidade', 'Quantidade']].concat(o.linhas).reduce(function (a, l, r) { return a.concat(l.map(function (v, c) { return { r: r, c: c, t: v, b: !r, al: c === 1 ? 'l' : c === 3 ? 'r' : 'c' }; })); }, []) }, { larg: 9000, fonte: plano.fonte, cab: 1 });
              return (br0 ? lim(br0) : '') + poeTexto(lim(lb0), 'Ponte ' + o.nome + ':') + tb + '<w:p/>';
            }).join('') + (depois[s.i] || '');
            trocas.push('424: serviços de reforma de ponte do mês (' + (lp.length ? lp.length + (lp.length > 1 ? ' pontes, uma tabela por ponte' : ' ponte') : 'nenhuma ponte') + ', da medição do 424 no site).');
            (cd.pontes.avisos || []).forEach(function (t) { avisos.push(t); });
            return;
          }
          if (s.tipo === 'prazos') {
            if (!cd.prazos) return;
            var mud = 0;
            e.xml = e.xml.replace(/<w:tr\b[\s\S]*?<\/w:tr>/g, function (tr) {
              var tcs = tr.match(/<w:tc\b[\s\S]*?<\/w:tc>/g) || []; if (tcs.length < 2) return tr;
              var k1 = textoDe(tcs[0]).toUpperCase(), v = /IN[IÍ]CIO/.test(k1) ? cd.prazos.ini : /T[EÉ]RMINO/.test(k1) ? cd.prazos.fim : /PRAZO/.test(k1) ? cd.prazos.prazo : null;
              if (!v || textoDe(tcs[1]).trim() === v) return tr;
              mud++; return tr.replace(tcs[1], poeTexto(tcs[1], v));
            });
            if (mud) trocas.push(s.ct + ': prazos e tendências (' + mud + (mud > 1 ? ' linhas' : ' linha') + ' pelo cadastro do site).');
            return;
          }
          if (s.tipo === 'ambiental') {
            if (cd.ambiental && cd.ambiental.trim() && e.texto.trim() !== cd.ambiental.trim()) { e.xml = poeTexto(e.xml, cd.ambiental.trim()); trocas.push(s.ct + ': componente ambiental (texto do mês).'); }
            return;
          }
          if (s.tipo === 'pct') {
            if (!cd.pct) return;
            var r = trocaTextos(e.xml, [{ re: /(\d+(?:,\d+)?)(\s*%\s*(?:do trecho encontra-se\s*)?)(Bom|Regular|Ruim|P[ée]ssimo)/g, fn: function (m) { var v = cd.pct[/^P/.test(m[3]) ? 'Péssimo' : m[3]]; return v != null ? v + m[2] + m[3] : m[0]; } }]);
            if (r.n) { e.xml = r.xml; trocas.push(s.ct + ': percentuais das considerações técnicas (ICMNP do mês).'); }
            return;
          }
          if (s.tipo === 'lev') {   // 08B: as imagens velhas do levantamento saem; entram planilha e diagrama no lugar da primeira, gráficos e resumo depois da legenda dos gráficos
            var B = cd.blocos || {}, p02 = plano.produto === '02';
            var ord1 = (s.sub ? [s.sub] : p02 ? ['bdp'] : ['planilha', 'diagrama']).filter(function (x) { return B[x]; }), ord2 = p02 ? [] : ['graficos', 'resumo'].filter(function (x) { return B[x]; });
            var tb = s.tbls || [];
            if (!s.imgs.length && !tb.length || !ord1.length && !ord2.length) return;
            // v346: no 08A a imagem nova ocupa o lugar da velha (página deitada ou em pé, como estava no modelo)
            var t0 = null; s.imgs.forEach(function (x) { var t = tamanho(els[x.i].xml, x.rid); if (!t) return; t0 = t0 ? { cx: Math.max(t0.cx, t.cx), cy: Math.min(t0.cy, t.cy) } : { cx: t.cx, cy: t.cy }; });   // largura da maior e altura da menor (a 1ª página divide com a legenda)
            var a1 = s.imgs.length ? s.imgs[0].i : tb[0], a2 = s.graf >= 0 ? s.graf : s.imgs.length ? s.imgs[s.imgs.length - 1].i : tb[tb.length - 1];
            tb.forEach(function (ti) { els[ti].vazio = true; });   // v337: no modelo feito com tabela do Word (RT-02 de junho), a tabela velha sai
            var RE_BR = /<w:br\b[^>]*w:type="page"/, teveBr = false, doMod = ord1.some(function (x) { return B[x].doModelo; });
            s.imgs.forEach(function (x) {
              var el = els[x.i], t = tiraImagem(el.xml, x.rid); if (!t) return;
              el.xml = t;
              if (!proprio(t).trim() && !caixas(t) && t.indexOf('<w:sectPr') < 0 && !/<w:drawing|<w:pict/.test(t)) { el.vazio = true; if (RE_BR.test(t)) teveBr = true; }
            });
            // v346: no 08A as quebras de página entre as imagens velhas também saem (senão sobra página em branco); o título seguinte já começa página
            if (doMod && s.imgs.length) for (var q = s.imgs[0].i; q <= Math.min(els.length - 1, s.imgs[s.imgs.length - 1].i + 1); q++) {
              var eq = els[q];
              if (eq.tipo === 'p' && !eq.vazio && RE_BR.test(eq.xml) && !proprio(eq.xml).trim() && !caixas(eq.xml) && eq.xml.indexOf('<w:sectPr') < 0 && !/<w:drawing|<w:pict/.test(eq.xml)) { eq.vazio = true; teveBr = true; }
            }
            var poe = function (onde, nomes) {
              nomes.forEach(function (nm) {
                var bl2 = B[nm], larg = bl2.doModelo && t0 ? t0.cx / 360000 : bl2.cm || 16;
                fila = fila.then(function () {
                  if (bl2.m && plano.modo === 'tab') {
                    depois[onde] = (depois[onde] || '') + tabelaXml(bl2.m, { larg: larg * 567, fonte: plano.fonte, cab: bl2.cab || 0 });
                    trocas.push(s.ct + ': ' + (bl2.nome || nm) + ' (tabela do Word).'); return;
                  }
                  var partes = bl2.partes || [bl2];
                  return partes.reduce(function (pr, pt) {
                    return pr.then(function () {
                      return (pt.png ? Promise.resolve(pt.png) : plano.png(pt)).then(function (png) {
                        var n2 = ++k, rid = 'rIdVia' + n2, cx = Math.round(larg * 360000), cy = Math.round(cx * png.h / png.w), lim = bl2.doModelo && t0 ? t0.cy : bl2.cyMax || 6300000;
                        if (cy > lim) { cx = Math.round(cx * lim / cy); cy = lim; }
                        novas.push({ nome: 'word/media/via230_' + n2 + '.png', bytes: png.bytes, rid: rid });
                        depois[onde] = (depois[onde] || '') + imgPar(rid, cx, cy, 9000 + n2);
                      });
                    });
                  }, Promise.resolve()).then(function () { trocas.push(s.ct + ': ' + (bl2.nome || nm) + ' (imagem do site' + (partes.length > 1 ? ', ' + partes.length + ' partes' : '') + ').'); },
                    function () { avisos.push(s.ct + ': não deu para desenhar "' + (bl2.nome || nm) + '".'); });
                });
              });
            };
            poe(a1, ord1); poe(a2, ord2);
            return;
          }
          var bl = cd.blocos && cd.blocos[s.tipo];
          if (!bl) return;
          (s.extra || []).forEach(function (x) { var t5 = tiraImagem(els[x.i].xml, x.rid); if (t5) els[x.i].xml = t5; });   // v347: as outras partes do quadro velho saem
          fila = fila.then(function () {
            var tam = tamanho(e.xml, s.rid);
            if (bl.m && plano.modo === 'tab') {
              var t3 = tiraImagem(e.xml, s.rid);
              if (!t3) { avisos.push(s.ct + ': não deu para trocar "' + (bl.nome || s.tipo) + '".'); return; }
              e.xml = t3; depois[s.i] = (depois[s.i] || '') + tabelaXml(bl.m, { larg: bl.larg || (tam ? tam.cx / 635 : 9000), fonte: plano.fonte, cab: bl.cab || 0 });
              trocas.push(s.ct + ': ' + (bl.nome || s.tipo) + ' (tabela do Word).');
              return;
            }
            // v347: quadro longo (equipe do 665) em partes: a 1ª no lugar da imagem velha, as outras logo depois, na mesma largura, uma por página
            var pts = bl.partes || bl.m && bl.m.partes;
            if (pts && pts.length > 1 && plano.png) {
              var cx0 = tam ? tam.cx : 5760000, pngs = [];
              return pts.reduce(function (pr, pt) { return pr.then(function () { return plano.png(pt).then(function (g) { pngs.push(g); }); }); }, Promise.resolve()).then(function () {
                var nome = 'media/via230_' + (++k) + '.png', rid = 'rIdVia' + k, t4 = trocaImagem(e.xml, s.rid, rid, pngs[0].w, pngs[0].h, 7900000);
                if (!t4) { avisos.push(s.ct + ': não deu para trocar "' + (bl.nome || s.tipo) + '".'); return; }
                e.xml = t4; novas.push({ nome: 'word/' + nome, bytes: pngs[0].bytes, rid: rid });
                pngs.slice(1).forEach(function (g) {
                  var n2 = ++k, r2 = 'rIdVia' + n2, cx = cx0, cy = Math.round(cx * g.h / g.w);
                  if (cy > 8400000) { cx = Math.round(cx * 8400000 / cy); cy = 8400000; }
                  novas.push({ nome: 'word/media/via230_' + n2 + '.png', bytes: g.bytes, rid: r2 });
                  depois[s.i] = (depois[s.i] || '') + '<w:p><w:r><w:br w:type="page"/></w:r></w:p>' + imgPar(r2, cx, cy, 9000 + n2);
                });
                trocas.push(s.ct + ': ' + (bl.nome || s.tipo) + ' (imagem do site, ' + pngs.length + ' partes).');
              }, function () { avisos.push(s.ct + ': não deu para desenhar "' + (bl.nome || s.tipo) + '"; ficou a do mês anterior.'); });
            }
            var pp = bl.png ? Promise.resolve(bl.png) : plano.png ? plano.png(bl) : Promise.reject(new Error('sem desenho'));
            return pp.then(function (png) {
              var nome = 'media/via230_' + (++k) + '.png', rid = 'rIdVia' + k;
              var t4 = trocaImagem(e.xml, s.rid, rid, png.w, png.h, bl.cyMax);
              if (!t4) { avisos.push(s.ct + ': não deu para trocar "' + (bl.nome || s.tipo) + '".'); return; }
              e.xml = t4; novas.push({ nome: 'word/' + nome, bytes: png.bytes, rid: rid });
              trocas.push(s.ct + ': ' + (bl.nome || s.tipo) + ' (imagem do site).');
            }, function () { avisos.push(s.ct + ': não deu para desenhar "' + (bl.nome || s.tipo) + '"; ficou a do mês anterior.'); });
          });
        });
        return fila.then(function () {
          // 3. termo de encerramento: as páginas contadas pelo Word (campo), não digitadas
          els.forEach(function (e) { termoCampos(e, trocas, marcas, avisos); });
          // 4. remonta o corpo
          var novo = '', p = 0;
          els.forEach(function (e, i) { novo += corpo.slice(p, e.ini) + (e.vazio ? '' : e.xml) + (depois[i] || ''); p = e.fim; });
          novo += corpo.slice(p);
          doc = doc.slice(0, i0) + novo + doc.slice(i1);
          novas.forEach(function (x) { rels = rels.replace('</Relationships>', '<Relationship Id="' + x.rid + '" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/image" Target="' + x.nome.slice(5) + '"/></Relationships>'); });
          if (novas.length && !/Extension="png"/i.test(tipos)) tipos = tipos.replace(/(<Types\b[^>]*>)/, '$1<Default Extension="png" ContentType="image/png"/>');
          // as imagens velhas que ninguém mais usa saem do arquivo
          var reR = /<Relationship\b[^>]*>/g, mm, sai = {}, rs = [];
          while ((mm = reR.exec(rels))) { var id = (/Id="([^"]+)"/.exec(mm[0]) || [])[1], tg = (/Target="([^"]+)"/.exec(mm[0]) || [])[1]; if (id && tg) rs.push({ id: id, tg: tg, tag: mm[0] }); }
          var outrosRels = zip.filter(function (a) { return /\.rels$/.test(a.nome) && a.nome !== 'word/_rels/document.xml.rels'; });
          return Promise.all(outrosRels.map(abrir)).then(function (ob) {
            var outros = ob.map(function (b) { return td.decode(b); }).join('\n');
            rs.forEach(function (x) {
              if (!/^media\//.test(x.tg) || doc.indexOf('"' + x.id + '"') >= 0) return;
              if (rs.some(function (y) { return y !== x && y.tg === x.tg && doc.indexOf('"' + y.id + '"') >= 0; }) || outros.indexOf(x.tg) >= 0) return;
              sai['word/' + x.tg] = 1; rels = rels.replace(x.tag, '');
            });
            if (sett && !/<w:updateFields\b/.test(sett)) {
              var antes = ['<w:hdrShapeDefaults', '<w:footnotePr', '<w:endnotePr', '<w:compat', '<w:docVars', '<w:rsids', '<m:mathPr', '<w:themeFontLang', '<w:clrSchemeMapping', '<w:shapeDefaults', '<w:decimalSymbol', '<w:listSeparator', '</w:settings>'];
              for (var q = 0; q < antes.length; q++) { var ix = sett.indexOf(antes[q]); if (ix >= 0) { sett = sett.slice(0, ix) + '<w:updateFields w:val="true"/>' + sett.slice(ix); break; } }
            }
            var enc = new TextEncoder(), saida = [];
            zip.forEach(function (a) {
              if (sai[a.nome]) return;
              if (a === docA) saida.push({ nome: a.nome, bytes: enc.encode(doc) });
              else if (a === relA) saida.push({ nome: a.nome, bytes: enc.encode(rels) });
              else if (a === ctA) saida.push({ nome: a.nome, bytes: enc.encode(tipos) });
              else if (a === stA && sett) saida.push({ nome: a.nome, bytes: enc.encode(sett) });
              else if (a === coA && core) saida.push({ nome: a.nome, bytes: enc.encode(core) });
              else saida.push(a);
            });
            novas.forEach(function (x) { saida.push({ nome: x.nome, bytes: x.bytes }); });
            return gravarZip(saida).then(function (bytes) { return { bytes: bytes, trocas: trocas, marcas: marcas, avisos: avisos, anexos: anexos, slots: slots.map(function (s) { return s.ct + ':' + (s.sub || s.tipo) + (s.imgs ? '(' + (s.tbls && s.tbls.length ? s.tbls.length + ' tab' : s.imgs.length) + ')' : ''); }) }; });
          });
        });
      });
    });
  }
  // ---------------------------------------------------------------- v350 (etapa 7 + 13): Produtos 14C, 14D e 14E montados do zero
  // Os 14 da 46ª foram feitos por programa (PDF, sem Word). Resposta de 09/12: "do zero pela estrutura do PDF da 46ª, visual dos outros produtos".
  // A casca vem de um Word dos outros produtos (o 08B do mês anterior) ou do 14 que o site montou no mês anterior: ficam a capa, a folha de rosto,
  // o cabeçalho, o rodapé, os estilos e o termo de encerramento; o miolo inteiro é escrito pelo site, capítulo por capítulo, com os estilos da casca
  // (título 1 e 2 numerados pelo próprio Word, texto, legenda). O sumário é refeito pelo Word ao abrir (campo TOC).
  // plano.corpo = [{ t: 'h1'|'h2'|'p'|'pb'|'tab'|'leg'|'mapa'|'anexo'|'mao'|'quebra', x, m, cab, ct, nome, tipo }]
  function abreBuf(arq) { return arq instanceof ArrayBuffer ? Promise.resolve(arq) : arq && arq.buffer instanceof ArrayBuffer && arq.byteLength != null ? Promise.resolve(arq.buffer.slice(arq.byteOffset, arq.byteOffset + arq.byteLength)) : arq.arrayBuffer(); }
  function semRsid(x) { return x.replace(/\s(?:w14:paraId|w14:textId|w:rsid\w*)="[^"]*"/g, '').replace(/<w:lastRenderedPageBreak\/>/g, ''); }
  function semMarcadores(x) { return x.replace(/<w:bookmarkStart\b[^>]*\/>|<w:bookmarkEnd\b[^>]*\/>/g, ''); }
  function pprDe(x) { return (/^<w:p\b[^>]*>\s*(<w:pPr>[\s\S]*?<\/w:pPr>)/.exec(x) || [])[1] || ''; }
  function rprDe(x) { return ((/<w:r\b[^>]*>\s*(<w:rPr>[\s\S]*?<\/w:rPr>)/.exec(semCaixas(x)) || [])[1] || '').replace(/<w:b\/>|<w:bCs\/>|<w:i\/>|<w:iCs\/>|<w:color\b[^>]*\/>|<w:highlight\b[^>]*\/>|<w:u\b[^>]*\/>/g, ''); }
  function montar14(arq, plano) {
    var trocas = [], marcas = [], avisos = [], anexos = [];
    return abreBuf(arq).then(function (buf) {
      var zip = lerZip(buf), pega = function (n) { return zip.filter(function (a) { return a.nome === n; })[0]; };
      var docA = pega('word/document.xml'), relA = pega('word/_rels/document.xml.rels'), ctA = pega('[Content_Types].xml'), stA = pega('word/settings.xml'), syA = pega('word/styles.xml');
      if (!docA || !relA || !ctA) throw new Error('o arquivo não é um relatório em Word (.docx)');
      var td = new TextDecoder();
      return Promise.all([abrir(docA), abrir(relA), abrir(ctA), stA ? abrir(stA) : Promise.resolve(null), syA ? abrir(syA) : Promise.resolve(null)]).then(function (bs) {
        var doc = td.decode(bs[0]), rels = td.decode(bs[1]), tipos = td.decode(bs[2]), sett = bs[3] ? td.decode(bs[3]) : null, estilos = bs[4] ? td.decode(bs[4]) : '';
        var i0 = doc.indexOf('<w:body>') + 8, i1 = doc.lastIndexOf('</w:body>'), corpo = doc.slice(i0, i1), els = elementos(corpo);
        var RE_SUM = /^(Sum[aá]rio\d|Sumrio\d|TOC\d|Índice\d|ndice\d)/i, RE_H1 = /^(RTA1|Ttulo1|T[ií]tulo1|Heading1)$/i, RE_H2 = /^(RTA2|Ttulo2|T[ií]tulo2|Heading2)$/i;
        var iSum = -1, iSumF = -1, iCorpo = -1, iTermo = -1, k;
        for (k = 0; k < els.length; k++) if (els[k].tipo === 'p' && RE_SUM.test(els[k].estilo)) { if (iSum < 0) iSum = k; iSumF = k; } else if (iSum >= 0 && iSumF >= 0 && RE_H1.test(els[k].estilo)) break;
        for (k = iSumF + 1; k < els.length; k++) if (els[k].tipo === 'p' && RE_H1.test(els[k].estilo)) { if (iCorpo < 0) iCorpo = k; if (/TERMO\s+DE\s+ENCERRAMENTO/i.test(els[k].texto)) iTermo = k; }
        if (iSum < 0 || iCorpo < 0 || iTermo < 0) throw new Error('o Word escolhido não tem sumário, capítulos e termo de encerramento como os relatórios da medição. Use o 08B do mês anterior, ou o 14 que o site montou');
        // os estilos da casca: título 1 e 2 (com a numeração do parágrafo, quando ela não vem do estilo), texto e legenda
        var h1 = null, h2 = null, txt = null;
        els.forEach(function (e, i) {
          if (e.tipo !== 'p' || i < iCorpo) return;
          if (!h1 && RE_H1.test(e.estilo)) h1 = e; else if (!h2 && RE_H2.test(e.estilo)) h2 = e;
          else if (!txt && !e.estilo && i < iTermo && e.texto.trim().length > 120 && /w:firstLine="\d+"/.test(pprDe(e.xml)) && !e.imgs.length) txt = e;
        });
        if (!txt) txt = els[iTermo + 1] && els[iTermo + 1].tipo === 'p' ? els[iTermo + 1] : null;
        // os títulos levam o número escrito (como no PDF da 46ª): a numeração automática da casca mistura listas (no 08B o 2.1 saía 1.3)
        var estDe = function (e, fb) { var m = e && /<w:pStyle w:val="([^"]+)"/.exec(pprDe(e.xml)); return m ? m[1] : fb; };
        var pH = function (e, fb, h1) { var st = estDe(e, ''); return '<w:pPr>' + (st ? '<w:pStyle w:val="' + st + '"/>' : '') + (h1 ? '<w:pageBreakBefore/>' : '<w:keepNext/>') + '<w:numPr><w:ilvl w:val="0"/><w:numId w:val="0"/></w:numPr>' + (st ? '' : '<w:spacing w:before="240" w:after="120"/>') + '<w:ind w:left="0" w:firstLine="0"/>' + (st ? '' : '<w:outlineLvl w:val="' + (h1 ? 0 : 1) + '"/>') + '</w:pPr>'; };
        var pH1 = pH(h1, '', true), pH2 = pH(h2, '', false);
        var pTx = txt ? semRsid(pprDe(txt.xml)).replace(/<w:rPr>[\s\S]*?<\/w:rPr>/g, '') : '<w:pPr><w:ind w:firstLine="709"/><w:jc w:val="both"/></w:pPr>';
        var rTx = txt ? semRsid(rprDe(txt.xml)) : '';
        if (!rTx) rTx = '<w:rPr><w:rFonts w:cs="Times New Roman"/><w:sz w:val="24"/><w:szCs w:val="24"/></w:rPr>';
        var temLeg = /w:styleId="Legenda"/.test(estilos);
        if (!h1 || !h2) avisos.push('A casca não tem ' + (!h1 ? 'título 1' : 'título 2') + ' no padrão dos relatórios: os títulos saíram com o estilo simples.');
        var run = function (t, extra) { var rp = extra ? rTx.replace('</w:rPr>', extra + '</w:rPr>') : rTx; return String(t).split('\n').map(function (l, i) { return '<w:r>' + rp + (i ? '<w:br/>' : '') + '<w:t xml:space="preserve">' + esc(l) + '</w:t></w:r>'; }).join(''); };
        var runH = function (t) { return '<w:r><w:t xml:space="preserve">' + esc(t) + '</w:t></w:r>'; };
        var pTxSem = pTx.replace(/<w:ind\b[^>]*\/>/, '<w:ind w:firstLine="0"/>');
        var nTab = 0, nFig = 0, n1 = 0, n2 = 0, novas = [], kImg = 0, fila = Promise.resolve(), saida = [];
        (rels.match(/rIdVia(\d+)/g) || []).forEach(function (m) { var v = Number(/(\d+)/.exec(m)[1]); if (v > kImg) kImg = v; });
        var legenda = function (tipo, t) {
          var n = tipo === 'Figura' ? ++nFig : ++nTab;
          var pp = temLeg ? '<w:pPr><w:pStyle w:val="Legenda"/><w:keepNext/><w:jc w:val="center"/></w:pPr>' : '<w:pPr><w:keepNext/><w:spacing w:before="120" w:after="60"/><w:jc w:val="center"/></w:pPr>';
          return '<w:p>' + pp + runH(tipo + ' ') + '<w:r><w:fldChar w:fldCharType="begin"/></w:r><w:r><w:instrText xml:space="preserve"> SEQ ' + tipo + ' \\* ARABIC </w:instrText></w:r><w:r><w:fldChar w:fldCharType="separate"/></w:r><w:r><w:t>' + n + '</w:t></w:r><w:r><w:fldChar w:fldCharType="end"/></w:r>' + runH('. ' + t) + '</w:p>';
        };
        var larg = 9000;
        (function () { var sp = /<w:sectPr\b[\s\S]*?<\/w:sectPr>\s*$/.exec(corpo); var pg = sp && /<w:pgSz w:w="(\d+)"/.exec(sp[0]), mg = sp && /<w:pgMar\b[^>]*w:right="(\d+)"[^>]*w:left="(\d+)"/.exec(sp[0]); if (pg && mg) larg = Number(pg[1]) - Number(mg[1]) - Number(mg[2]) - 60; })();
        (plano.corpo || []).forEach(function (it, j) {
          saida.push('');
          var pos = saida.length - 1;
          if (it.t === 'h1') { n1++; n2 = 0; saida[pos] = '<w:p>' + pH1 + runH(n1 + '. ' + it.x) + (h1 ? '' : '') + '</w:p>'; }
          else if (it.t === 'h2') saida[pos] = '<w:p>' + pH2 + runH(n1 + '.' + (++n2) + ' ' + it.x) + '</w:p>';
          else if (it.t === 'p') saida[pos] = '<w:p>' + (it.sem ? pTxSem : pTx) + run(it.x, it.b ? '<w:b/><w:bCs/>' : '') + '</w:p>';
          else if (it.t === 'pb') saida[pos] = '<w:p>' + pTxSem.replace('<w:pPr>', '<w:pPr><w:keepNext/>') + run(it.x, '<w:b/><w:bCs/>') + '</w:p>';
          else if (it.t === 'leg') saida[pos] = legenda(it.tipo || 'Tabela', it.x);
          else if (it.t === 'quebra') saida[pos] = '<w:p><w:r><w:br w:type="page"/></w:r></w:p>';
          else if (it.t === 'tab') saida[pos] = tabelaXml(it.m, { larg: Math.min(larg, it.larg || larg), fonte: plano.fonte || 'Times New Roman', cab: it.cab || 0 }) + '<w:p><w:pPr><w:spacing w:before="0" w:after="0"/></w:pPr></w:p>';
          else if (it.t === 'mao') saida[pos] = '<w:p>' + pTxSem + run('[A preencher no Word: ' + it.x + ']', '<w:highlight w:val="yellow"/>') + '</w:p>';
          else if (it.t === 'anexo') {
            anexos.push({ ct: it.ct, nome: it.nome, paginas: 0 });
            saida[pos] = '<w:p><w:pPr><w:keepNext/><w:spacing w:before="240" w:after="120"/><w:jc w:val="center"/></w:pPr><w:r><w:rPr><w:b/></w:rPr><w:t xml:space="preserve">[Anexo · ' + esc(it.nome) + ' · CT ' + esc(it.ct) + ']</w:t></w:r>' +
              '<w:r><w:rPr><w:i/><w:sz w:val="20"/></w:rPr><w:br/><w:t xml:space="preserve">' + esc(it.det || 'As páginas do mês entram aqui no PDF final (aba Arquivos do contrato).') + '</w:t></w:r></w:p>';
          } else if (it.t === 'mapa') {
            if (!plano.mapa) { saida[pos] = '<w:p>' + pTxSem + run('[Mapa de situação: desenhado pelo site ao montar no navegador]', '<w:highlight w:val="yellow"/>') + '</w:p>'; return; }
            fila = fila.then(function () {
              return plano.mapa(it.ct).then(function (png) {
                var n2 = ++kImg, rid = 'rIdVia' + n2, cx = Math.round(larg * 635), cy = Math.round(cx * png.h / png.w), lim = 8000000;
                if (cy > lim) { cx = Math.round(cx * lim / cy); cy = lim; }
                novas.push({ nome: 'word/media/via230_' + n2 + '.png', bytes: png.bytes, rid: rid });
                saida[pos] = imgPar(rid, cx, cy, 9000 + n2);
                trocas.push('Mapa de situação do ' + it.ct + ' (desenhado pelo site).');
              }, function (er) { avisos.push('Não deu para desenhar o mapa do ' + it.ct + ' (' + (er && er.message || er) + ').'); saida[pos] = '<w:p>' + pTxSem + run('[Mapa de situação: não deu para desenhar]', '<w:highlight w:val="yellow"/>') + '</w:p>'; });
            });
          }
        });
        return fila.then(function () {
          // capa: número, mês, código do produto e a folha de rosto com o título do produto e o contrato
          var mN = MESES[Number(plano.mes.slice(5, 7)) - 1], aN = plano.mes.slice(0, 4), nCapa = 0, rosto = -1, rostoCt = -1, tituloSum = -1;
          for (k = iSum - 1; k >= 0; k--) if (els[k].tipo === 'p' && els[k].texto.trim()) { tituloSum = k; break; }
          for (k = tituloSum - 1; k >= 0; k--) if (els[k].tipo === 'p' && els[k].texto.trim()) { rosto = k; break; }
          if (rosto >= 0 && /^CONTRATO\b/i.test(els[rosto].texto.trim())) { rostoCt = rosto; for (k = rosto - 1; k >= 0; k--) if (els[k].tipo === 'p' && els[k].texto.trim()) { rosto = k; break; } }
          var regrasCapa = [
            { re: /(^|[^\d])(\d{1,3})(\s*[ºª°]\s*RELAT[ÓO]RIO)/gi, fn: function (m) { nCapa++; return m[1] + plano.n + m[3]; } },
            { re: /\bRT\s*[-–]\s*\d{1,2}[A-Z]?\b/g, fn: function () { nCapa++; return 'RT-' + plano.cod; } },
            { re: /(JANEIRO|FEVEREIRO|MAR[ÇC]O|ABRIL|MAIO|JUNHO|JULHO|AGOSTO|SETEMBRO|OUTUBRO|NOVEMBRO|DEZEMBRO)(\s*\/\s*)(20\d\d)/gi, fn: function (m) { nCapa++; return casa(m[1], mN) + m[2] + aN; } }
          ];
          for (k = 0; k < tituloSum; k++) {
            var e = els[k];
            if (/DOCPROPERTY/.test(e.xml)) e.xml = semCampos(e.xml);
            var rt = trocaTextos(e.xml, regrasCapa); e.xml = rt.xml;
          }
          if (rosto >= 0) {
            els[rosto].xml = poeTexto(semCampos(els[rosto].xml), plano.titulo.toUpperCase());
            var ctTxt = 'CONTRATO Nº ' + plano.ctNum + ' – ' + plano.ctEmp;
            if (rostoCt >= 0) els[rostoCt].xml = poeTexto(semCampos(els[rostoCt].xml), ctTxt);
            else els[rosto].depois = poeTexto(semRsid(els[rosto].xml).replace(/<w:sectPr\b[\s\S]*?<\/w:sectPr>/, ''), ctTxt);
            trocas.push('Capa: ' + plano.n + 'º relatório RT-' + plano.cod + ', ' + mN + '/' + aN + ' (' + nCapa + ' trocas); folha de rosto com o título do produto e o contrato.');
          } else avisos.push('A folha de rosto não foi achada na casca: o título do produto não entrou.');
          // sumário: o do modelo sai; fica um campo que o Word monta ao abrir
          var sumP = semRsid(pprDe(els[iSum].xml)).replace(/<w:rPr>[\s\S]*?<\/w:rPr>/g, '');
          var toc = '<w:p>' + sumP + '<w:r><w:fldChar w:fldCharType="begin" w:dirty="true"/></w:r><w:r><w:instrText xml:space="preserve"> TOC \\o "1-3" \\h \\z \\u </w:instrText></w:r><w:r><w:fldChar w:fldCharType="separate"/></w:r>' +
            '<w:r><w:t xml:space="preserve">Ao abrir, responda Sim para o Word montar o sumário (ou clique aqui com o botão direito e escolha Atualizar campo).</w:t></w:r><w:r><w:fldChar w:fldCharType="end"/></w:r></w:p>';
          // termo de encerramento: o número de páginas por campo
          // o título do termo segue a numeração escrita dos capítulos (a automática da casca recomeçaria do 1)
          els[iTermo].xml = '<w:p>' + pH1 + runH((n1 + 1) + '. TERMO DE ENCERRAMENTO') + '</w:p>';
          for (k = iTermo; k < els.length; k++) termoCampos(els[k], trocas, marcas, avisos);
          // remonta: capa + título do sumário + campo + o que vem até o 1º capítulo + miolo do site + termo
          var novo = '', p = 0;
          els.forEach(function (e, i) {
            var fora = (i >= iSum && i <= iSumF) || (i >= iCorpo && i < iTermo);
            novo += corpo.slice(p, e.ini) + (fora ? '' : e.xml + (e.depois || ''));
            if (i === iSumF) novo += toc;
            if (i === iTermo - 1) novo += saida.join('');
            p = e.fim;
          });
          novo += corpo.slice(p);
          // marcadores de outro lugar (o sumário velho apontava para os títulos que saíram) não ficam soltos
          var abertos = {}; (novo.match(/<w:bookmarkStart\b[^>]*w:id="(\d+)"/g) || []).forEach(function (m) { abertos[/w:id="(\d+)"/.exec(m)[1]] = 1; });
          novo = novo.replace(/<w:bookmarkEnd\b[^>]*w:id="(\d+)"[^>]*\/>/g, function (m, id) { return abertos[id] ? m : ''; });
          doc = doc.slice(0, i0) + novo + doc.slice(i1);
          trocas.push('Miolo escrito pelo site: ' + (plano.corpo || []).filter(function (x) { return x.t === 'h1'; }).length + ' capítulos, ' + nTab + ' tabelas com legenda' + (anexos.length ? ', ' + anexos.length + ' marcas de anexo' : '') + '.');
          return fechaDocx({ zip: zip, docA: docA, relA: relA, ctA: ctA, stA: stA, doc: doc, rels: rels, tipos: tipos, sett: sett, novas: novas, td: td }).then(function (bytes) {
            return { bytes: bytes, trocas: trocas, marcas: marcas, avisos: avisos, anexos: anexos, slots: [] };
          });
        });
      });
    });
  }
  // grava o .docx: imagens novas, imagens velhas sem uso fora, o Word atualiza os campos ao abrir
  function fechaDocx(o) {
    var doc = o.doc, rels = o.rels, tipos = o.tipos, sett = o.sett, zip = o.zip, td = o.td;
    o.novas.forEach(function (x) { rels = rels.replace('</Relationships>', '<Relationship Id="' + x.rid + '" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/image" Target="' + x.nome.slice(5) + '"/></Relationships>'); });
    if (o.novas.length && !/Extension="png"/i.test(tipos)) tipos = tipos.replace(/(<Types\b[^>]*>)/, '$1<Default Extension="png" ContentType="image/png"/>');
    var reR = /<Relationship\b[^>]*>/g, mm, sai = {}, rs = [];
    while ((mm = reR.exec(rels))) { var id = (/Id="([^"]+)"/.exec(mm[0]) || [])[1], tg = (/Target="([^"]+)"/.exec(mm[0]) || [])[1]; if (id && tg) rs.push({ id: id, tg: tg, tag: mm[0] }); }
    var outrosRels = zip.filter(function (a) { return /\.rels$/.test(a.nome) && a.nome !== 'word/_rels/document.xml.rels'; });
    return Promise.all(outrosRels.map(abrir)).then(function (ob) {
      var outros = ob.map(function (b) { return td.decode(b); }).join('\n');
      rs.forEach(function (x) {
        if (!/^media\//.test(x.tg) || doc.indexOf('"' + x.id + '"') >= 0) return;
        if (rs.some(function (y) { return y !== x && y.tg === x.tg && doc.indexOf('"' + y.id + '"') >= 0; }) || outros.indexOf(x.tg) >= 0) return;
        sai['word/' + x.tg] = 1; rels = rels.replace(x.tag, '');
      });
      if (sett && !/<w:updateFields\b/.test(sett)) {
        var antes = ['<w:hdrShapeDefaults', '<w:footnotePr', '<w:endnotePr', '<w:compat', '<w:docVars', '<w:rsids', '<m:mathPr', '<w:themeFontLang', '<w:clrSchemeMapping', '<w:shapeDefaults', '<w:decimalSymbol', '<w:listSeparator', '</w:settings>'];
        for (var q = 0; q < antes.length; q++) { var ix = sett.indexOf(antes[q]); if (ix >= 0) { sett = sett.slice(0, ix) + '<w:updateFields w:val="true"/>' + sett.slice(ix); break; } }
      }
      var enc = new TextEncoder(), saida = [];
      zip.forEach(function (a) {
        if (sai[a.nome]) return;
        if (a === o.docA) saida.push({ nome: a.nome, bytes: enc.encode(doc) });
        else if (a === o.relA) saida.push({ nome: a.nome, bytes: enc.encode(rels) });
        else if (a === o.ctA) saida.push({ nome: a.nome, bytes: enc.encode(tipos) });
        else if (a === o.stA && sett) saida.push({ nome: a.nome, bytes: enc.encode(sett) });
        else saida.push(a);
      });
      o.novas.forEach(function (x) { saida.push({ nome: x.nome, bytes: x.bytes }); });
      return gravarZip(saida);
    });
  }
  raiz.SupRel = { montar: montar, montar14: montar14, tabelaXml: tabelaXml, zip: gravarZip, _int: { elementos: elementos, trocaTextos: trocaTextos, mapear: mapear, lerZip: lerZip, abrir: abrir } };
})(typeof window !== 'undefined' ? window : globalThis);
