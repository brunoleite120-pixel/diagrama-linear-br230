/* v428 (F6): o PDF dos relatórios das OAEs direto no site, sem passar pelo Word.
   Não é uma segunda cópia do relatório: lê as mesmas partes do .docx que o sup-oae-rel.js monta (document.xml, cabeçalho, rodapé,
   estilos e imagens) e desenha com o jsPDF, fazendo o que o Word faz com elas. Entende só o que o sup-oae-rel.js escreve:
     parágrafos (alinhamento, espaço antes e depois, "manter com o próximo", quebra de página antes, nível no índice, recuo, borda de baixo),
     trechos (tamanho, negrito, itálico, cor, quebra de linha e de página), tabelas (larguras da grade, fundo, bordas ou sem borda, células
     mescladas na horizontal e na vertical, alinhamento vertical, 1ª linha repetida, linha que não se parte), imagens na linha (tamanho em EMU),
     seções em pé e deitadas (A4 e margens), cabeçalho e rodapé (campos PAGE e NUMPAGES) e o índice (campo TOC, montado em duas passadas).
   As regras foram tiradas do PDF que o Word salva do mesmo .docx (revisoes/2026-12-18-f6-pdf): a altura da linha e o espaço entre
   parágrafos (vale o maior entre o "depois" de um e o "antes" do outro), o espaço "antes" que some no alto da página, as linhas órfãs e
   viúvas, o justificado que encolhe os espaços para mais uma palavra caber. A letra é a Helvetica do próprio jsPDF, medida com as larguras
   da Arial (as do Word): as linhas quebram onde o Word quebra.
   SupDocxPdf.pdf(arqs, op) -> Promise<{ blob, paginas }>; arqs = [[caminho, texto ou bytes]] (as partes do zip do .docx);
   op = { titulo, msg(texto), vale() (false = parar) } */
(function (raiz) {
  'use strict';
  var TW = 0.05, EMU = 1 / 12700;   // twip e EMU em pt
  // a linha do Word com a Arial no espaçamento "múltiplo": altura = 1,1499 × corpo × (line/240); embaixo da linha de base fica
  // corpo × (0,212 + 0,947 × (múltiplo − 1)) (medido: 0,354 do corpo em 1,15)
  var ARIAL = 1.1499, DESC = 0.212, DESC_X = 0.947;
  var IMG_D = 1.7;      // a linha só com imagem: a imagem senta na linha de base e sobram 1,7 pt embaixo (medido no Word)
  var TAB_TOPO = 0.3;   // a 1ª linha de uma tabela com borda desce mais um pouco que as outras (medido no Word)
  var EPS = 0.01, EPS_P = 0.25;   // v428: EPS_P = a sobra no pé da página para a linha do parágrafo (o Word arredonda as posições; conferido com 152 casos)
  // o justificado do Word (2013 em diante) deixa a última palavra ficar na linha encolhendo os espaços: o que passa da margem pode ser
  // até 25% da largura dos espaços da linha e até 38% da largura da palavra (ou 45%, se os espaços encolhem até 10%). Regra tirada de
  // 500 linhas justificadas do Word (revisoes/2026-12-18-f6-pdf/regra.py): separa todas as que ficaram das que foram para a linha seguinte
  function cabeEncolhendo(passa, palavra, espacos) { var w = passa / palavra, s = passa / espacos; return s <= 0.25 && (w <= 0.38 || (s <= 0.1 && w <= 0.45)); }
  var FOLGA = 0.02;     // a palavra que chega a 0,02 pt da margem já não cabe no Word

  // ---------------------------------------------------------------- as letras que o jsPDF escreve (WinAnsi) e as que viram outras
  var WIN = '€‚ƒ„…†‡ˆ‰Š‹ŒŽ‘’“”•–—˜™š›œžŸ';
  var TROCA = { '≥': '>=', '≤': '<=', '−': '-', '‐': '-', '‑': '-', '‒': '-', '―': '—', '→': '->', '←': '<-', '↑': '^', '↓': 'v', '≈': '~', '≠': '<>', '∅': 'Ø',
    ' ': ' ', ' ': ' ', ' ': ' ', ' ': ' ', ' ': ' ', ' ': ' ', '​': '', '‌': '', '‍': '', '﻿': '', '­': '',
    '′': "'", '″': '"', '‹': '‹', '⁄': '/', '∙': '·', '●': '•', '◦': '°', '▪': '•', '✓': 'v', '✔': 'v', '√': 'V', 'Δ': 'D', 'μ': 'µ', 'Ω': 'Ohm', 'π': 'pi', 'α': 'a', 'β': 'b', 'γ': 'g', 'φ': 'Ø', 'Φ': 'Ø' };
  var MEMO = {};
  // as larguras da Arial (em 1/2048 do corpo, tiradas dos arquivos da Arial do Windows), nesta ordem: 32 a 126, 160 a 255 e as letras do WIN.
  // O Word mede com elas; as do jsPDF (Helvetica) diferem em algumas letras (·, ², ½, ×, €)
  var ARIAL_W = {
    normal: '569,569,727,1139,1139,1821,1366,391,682,682,797,1196,569,682,569,569,1139,1139,1139,1139,1139,1139,1139,1139,1139,1139,569,569,1196,1196,1196,1139,2079,1366,1366,1479,1479,1366,1251,1593,1479,569,1024,1366,1139,1706,1479,1593,1366,1593,1479,1366,1251,1479,1366,1933,1366,1366,1251,569,569,569,961,1139,682,1139,1139,1024,1139,1139,569,1139,1139,455,455,1024,455,1706,1139,1139,1139,1139,682,1024,569,1139,1024,1479,1024,1024,1024,684,532,684,1196,569,682,1139,1139,1139,1139,532,1139,682,1509,758,1139,1196,682,1509,1131,819,1124,682,682,682,1180,1100,682,682,682,748,1139,1708,1708,1708,1251,1366,1366,1366,1366,1366,1366,2048,1479,1366,1366,1366,1366,569,569,569,569,1479,1479,1593,1593,1593,1593,1593,1196,1593,1479,1479,1479,1479,1366,1366,1251,1139,1139,1139,1139,1139,1139,1821,1024,1139,1139,1139,1139,569,569,569,569,1139,1139,1139,1139,1139,1139,1139,1124,1251,1139,1139,1139,1139,1024,1139,1024,1139,455,1139,682,2048,1139,1139,682,2048,1366,682,2048,1251,455,455,682,682,717,1139,2048,682,2048,1024,682,1933,1024,1366',
    bold: '569,682,971,1139,1139,1821,1479,487,682,682,797,1196,569,682,569,569,1139,1139,1139,1139,1139,1139,1139,1139,1139,1139,682,682,1196,1196,1196,1251,1997,1479,1479,1479,1479,1366,1251,1593,1479,569,1139,1479,1251,1706,1479,1593,1366,1593,1479,1366,1251,1479,1366,1933,1366,1366,1251,682,569,682,1196,1139,682,1139,1251,1139,1251,1139,682,1251,1251,569,569,1139,569,1821,1251,1251,1251,1251,797,1139,682,1251,1139,1593,1139,1139,1024,797,573,797,1196,569,682,1139,1139,1139,1139,573,1139,682,1509,758,1139,1196,682,1509,1131,819,1124,682,682,682,1180,1139,682,682,682,748,1139,1708,1708,1708,1251,1479,1479,1479,1479,1479,1479,2048,1479,1366,1366,1366,1366,569,569,569,569,1479,1479,1593,1593,1593,1593,1593,1196,1593,1479,1479,1479,1479,1366,1366,1251,1139,1139,1139,1139,1139,1139,1821,1139,1139,1139,1139,1139,569,569,569,569,1251,1251,1251,1251,1251,1251,1251,1124,1251,1251,1251,1251,1251,1139,1251,1139,1139,569,1139,1024,2048,1139,1139,682,2048,1366,682,2048,1251,569,569,1024,1024,717,1139,2048,682,2048,1139,682,1933,1024,1366',
    italic: '569,569,727,1139,1139,1821,1366,391,682,682,797,1196,569,682,569,569,1139,1139,1139,1139,1139,1139,1139,1139,1139,1139,569,569,1196,1196,1196,1139,2079,1366,1366,1479,1479,1366,1251,1593,1479,569,1024,1366,1139,1706,1479,1593,1366,1593,1479,1366,1251,1479,1366,1933,1366,1366,1251,569,569,569,961,1139,682,1139,1139,1024,1139,1139,569,1139,1139,455,455,1024,455,1706,1139,1139,1139,1139,682,1024,569,1139,1024,1479,1024,1024,1024,684,532,684,1196,569,682,1139,1139,1139,1139,532,1139,682,1509,758,1139,1196,682,1509,1131,819,1124,682,682,682,1180,1100,682,682,682,748,1139,1708,1708,1708,1251,1366,1366,1366,1366,1366,1366,2048,1479,1366,1366,1366,1366,569,569,569,569,1479,1479,1593,1593,1593,1593,1593,1196,1593,1479,1479,1479,1479,1366,1366,1251,1139,1139,1139,1139,1139,1139,1821,1024,1139,1139,1139,1139,569,569,569,569,1139,1139,1139,1139,1139,1139,1139,1124,1251,1139,1139,1139,1139,1024,1139,1024,1139,455,1139,682,2048,1139,1139,682,2048,1366,682,2048,1251,455,455,682,682,717,1139,2048,682,2048,1024,682,1933,1024,1366',
    bolditalic: '569,682,971,1139,1139,1821,1479,487,682,682,797,1196,569,682,569,569,1139,1139,1139,1139,1139,1139,1139,1139,1139,1139,682,682,1196,1196,1196,1251,1997,1479,1479,1479,1479,1366,1251,1593,1479,569,1139,1479,1251,1706,1479,1593,1366,1593,1479,1366,1251,1479,1366,1933,1366,1366,1251,682,569,682,1196,1139,682,1139,1251,1139,1251,1139,682,1251,1251,569,569,1139,569,1821,1251,1251,1251,1251,797,1139,682,1251,1139,1593,1139,1139,1024,797,573,797,1196,569,682,1139,1139,1139,1139,573,1139,682,1509,758,1139,1196,682,1509,1131,819,1124,682,682,682,1180,1139,682,682,682,748,1139,1708,1708,1708,1251,1479,1479,1479,1479,1479,1479,2048,1479,1366,1366,1366,1366,569,569,569,569,1479,1479,1593,1593,1593,1593,1593,1196,1593,1479,1479,1479,1479,1366,1366,1251,1139,1139,1139,1139,1139,1139,1821,1139,1139,1139,1139,1139,569,569,569,569,1251,1251,1251,1251,1251,1251,1251,1124,1251,1251,1251,1251,1251,1139,1251,1139,1139,569,1139,1024,2048,1139,1139,682,2048,1366,682,2048,1251,569,569,1024,1024,717,1139,2048,682,2048,1139,682,1933,1024,1366'
  };
  var ARIAL_T = {};
  function arialTab(e) {
    if (ARIAL_T[e]) return ARIAL_T[e];
    var t = {}, v = ARIAL_W[e].split(','), i = 0, k;
    for (k = 32; k < 127; k++) t[String.fromCharCode(k)] = v[i++] / 2048;
    for (k = 160; k < 256; k++) t[String.fromCharCode(k)] = v[i++] / 2048;
    for (k = 0; k < WIN.length; k++) t[WIN[k]] = v[i++] / 2048;
    return (ARIAL_T[e] = t);
  }
  function letra(c) {
    var k = c.charCodeAt(0);
    if (k >= 32 && k < 127) return c;
    if (k >= 160 && k <= 255) return k === 173 ? '' : c;
    if (WIN.indexOf(c) >= 0) return c;
    if (MEMO[c] != null) return MEMO[c];
    var r = TROCA[c];
    if (r == null) {
      r = c.normalize ? c.normalize('NFD').replace(/[̀-ͯ]/g, '') : '';
      r = r.split('').filter(function (z) { var q = z.charCodeAt(0); return (q >= 32 && q < 127) || (q >= 160 && q <= 255) || WIN.indexOf(z) >= 0; }).join('');
      if (!r) r = k < 32 ? '' : '?';
    }
    return (MEMO[c] = r);
  }
  // v428 (Neon): o texto vem antes para a forma composta (NFC): o acento separado (NFD, comum em texto colado do Mac) não vira '?'
  function seguro(t) { t = String(t == null ? '' : t); if (t.normalize) t = t.normalize('NFC'); var s = ''; for (var i = 0; i < t.length; i++) { var c = t[i]; s += (c.charCodeAt(0) < 128 && c >= ' ') ? c : letra(c); } return s; }

  // ---------------------------------------------------------------- XML
  function xml(t) {
    var d = new DOMParser().parseFromString(t, 'application/xml');
    if (d.getElementsByTagName('parsererror').length) throw new Error('o Word montado não abriu para o PDF');
    return d.documentElement;
  }
  function filhos(el, nome) { var l = []; if (!el) return l; for (var c = el.firstChild; c; c = c.nextSibling) if (c.nodeType === 1 && (!nome || c.localName === nome)) l.push(c); return l; }
  function um(el, nome) { if (!el) return null; for (var c = el.firstChild; c; c = c.nextSibling) if (c.nodeType === 1 && c.localName === nome) return c; return null; }
  function at(el, nome) { if (!el) return null; var v = el.getAttribute('w:' + nome); if (v == null) v = el.getAttribute(nome); return v; }
  function num(v, d) { var n = Number(v); return v == null || v === '' || !isFinite(n) ? d : n; }
  function liga(el) { if (!el) return undefined; var v = at(el, 'val'); return !(v === '0' || v === 'false' || v === 'off'); }
  function cor(h) { h = String(h || '').replace('#', ''); if (!/^[0-9a-f]{6}$/i.test(h)) return null; return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)]; }
  function mescla(a, b) { var o = {}, k; for (k in a) o[k] = a[k]; for (k in b) if (b[k] !== undefined) o[k] = b[k]; return o; }

  function lerRpr(r) {
    if (!r) return {};
    var o = {}, sz = um(r, 'sz'), c = um(r, 'color');
    if (um(r, 'b')) o.b = liga(um(r, 'b'));
    if (um(r, 'i')) o.i = liga(um(r, 'i'));
    if (sz) o.sz = num(at(sz, 'val'), 21) / 2;
    if (c && at(c, 'val') !== 'auto') o.cor = cor(at(c, 'val'));
    return o;
  }
  function lerPpr(p) {
    if (!p) return {};
    var o = {}, sp = um(p, 'spacing'), jc = um(p, 'jc'), ind = um(p, 'ind'), ol = um(p, 'outlineLvl'), st = um(p, 'pStyle'), tabs = um(p, 'tabs'), bd = um(p, 'pBdr');
    if (sp) {
      if (at(sp, 'before') != null) o.antes = num(at(sp, 'before'), 0) * TW;
      if (at(sp, 'after') != null) o.depois = num(at(sp, 'after'), 0) * TW;
      if (at(sp, 'line') != null) { o.linha = num(at(sp, 'line'), 240); o.regra = at(sp, 'lineRule') || 'auto'; }
    }
    if (jc) o.jc = at(jc, 'val');
    if (ind) { if (at(ind, 'left') != null || at(ind, 'start') != null) o.indE = num(at(ind, 'left') != null ? at(ind, 'left') : at(ind, 'start'), 0) * TW; if (at(ind, 'right') != null) o.indD = num(at(ind, 'right'), 0) * TW; }
    if (um(p, 'keepNext')) o.keep = liga(um(p, 'keepNext'));
    if (um(p, 'pageBreakBefore')) o.quebra = liga(um(p, 'pageBreakBefore'));
    if (ol) o.ol = num(at(ol, 'val'), 9);
    if (st) o.estilo = at(st, 'val');
    if (tabs) o.tabs = filhos(tabs, 'tab').map(function (t) { return { tipo: at(t, 'val'), lider: at(t, 'leader'), pos: num(at(t, 'pos'), 0) * TW }; });
    var b = bd && um(bd, 'bottom');
    if (b && at(b, 'val') !== 'nil' && at(b, 'val') !== 'none') o.bordaB = { w: num(at(b, 'sz'), 4) / 8, esp: num(at(b, 'space'), 0), cor: cor(at(b, 'color')) || [0, 0, 0] };
    var rp = um(p, 'rPr'); if (rp) o.marca = lerRpr(rp);
    return o;
  }
  function Estilos(t) {
    this.p = {}; this.r = {}; this.st = {};
    if (!t) return;
    var d = xml(t), dd = um(d, 'docDefaults');
    if (dd) { this.r = lerRpr(um(um(dd, 'rPrDefault'), 'rPr')); this.p = lerPpr(um(um(dd, 'pPrDefault'), 'pPr')); }
    var self = this;
    filhos(d, 'style').forEach(function (s) {
      if (at(s, 'type') !== 'paragraph') return;
      var b = um(s, 'basedOn');
      self.st[at(s, 'styleId')] = { base: b ? at(b, 'val') : null, p: lerPpr(um(s, 'pPr')), r: lerRpr(um(s, 'rPr')) };
    });
  }
  Estilos.prototype.cadeia = function (id) { var l = [], n = 0; while (id && this.st[id] && n++ < 10) { l.unshift(this.st[id]); id = this.st[id].base; } return l; };
  Estilos.prototype.par = function (id, direto) { var o = this.p; this.cadeia(id || 'Normal').forEach(function (s) { o = mescla(o, s.p); }); return mescla(o, direto || {}); };
  Estilos.prototype.run = function (id, direto) { var o = this.r; this.cadeia(id || 'Normal').forEach(function (s) { o = mescla(o, s.r); }); return mescla(o, direto || {}); };

  // ---------------------------------------------------------------- o documento em blocos: parágrafos e tabelas
  function lerPar(el, E, parte) {
    var dir = lerPpr(um(el, 'pPr')), pp = E.par(dir.estilo, dir), P = { tipo: 'p', pp: pp, itens: [], marca: E.run(dir.estilo, pp.marca).sz || 10.5, parte: parte };
    var sp = um(el, 'pPr'), sec = sp && um(sp, 'sectPr'); if (sec) P.sect = lerSect(sec);
    var fld = null;
    var runs = []; filhos(el).forEach(function (c) { if (c.localName === 'r') runs.push(c); else if (c.localName === 'hyperlink' || c.localName === 'smartTag' || c.localName === 'ins') filhos(c, 'r').forEach(function (r) { runs.push(r); }); });
    runs.forEach(function (r) {
      var f = E.run(dir.estilo, lerRpr(um(r, 'rPr')));
      filhos(r).forEach(function (c) {
        var n = c.localName;
        if (n === 'rPr') return;
        if (n === 'fldChar') {
          var tp = at(c, 'fldCharType');
          if (tp === 'begin') fld = { instr: '', fase: 'i', f: f };
          else if (tp === 'separate') { if (fld) fld.fase = 'r'; }
          else if (tp === 'end' && fld) { var ins = fld.instr.trim(); if (/^TOC\b/.test(ins)) P.toc = true; else P.itens.push({ t: 'fld', instr: ins.split(/\s+/)[0].toUpperCase(), f: fld.f }); fld = null; }
          return;
        }
        if (fld) { if (n === 'instrText' && fld.fase === 'i') fld.instr += c.textContent; return; }
        if (n === 't') P.itens.push({ t: 'txt', s: c.textContent, f: f });
        else if (n === 'tab') P.itens.push({ t: 'txt', s: ' ', f: f });
        else if (n === 'br') P.itens.push({ t: at(c, 'type') === 'page' ? 'pg' : 'br' });
        else if (n === 'drawing') {
          var inl = um(c, 'inline'); if (!inl) return;
          var ex = um(inl, 'extent'), bl = inl.getElementsByTagName('a:blip')[0];
          if (!ex || !bl) return;
          P.itens.push({ t: 'img', w: num(ex.getAttribute('cx'), 0) * EMU, h: num(ex.getAttribute('cy'), 0) * EMU, rid: bl.getAttribute('r:embed'), parte: parte });
        }
      });
    });
    // a quebra de página no começo do parágrafo vale como "quebra antes"
    while (P.itens.length && P.itens[0].t === 'pg') { P.itens.shift(); P.pgAntes = true; }
    return P;
  }
  function borda(b) { if (!b) return null; var v = at(b, 'val'); if (!v || v === 'nil' || v === 'none') return null; return { w: num(at(b, 'sz'), 4) / 8, cor: cor(at(b, 'color')) || [0, 0, 0] }; }
  function lerTab(el, E, parte) {
    var pr = um(el, 'tblPr'), bd = um(pr, 'tblBorders'), mar = um(pr, 'tblCellMar'), jc = um(pr, 'jc');
    var T = { tipo: 't', jc: jc ? at(jc, 'val') : 'left', grade: filhos(um(el, 'tblGrid'), 'gridCol').map(function (g) { return num(at(g, 'w'), 0) * TW; }), linhas: [] };
    T.bd = {}; ['top', 'left', 'bottom', 'right', 'insideH', 'insideV'].forEach(function (k) { T.bd[k] = borda(um(bd, k)); });
    T.mE = mar && um(mar, 'left') ? num(at(um(mar, 'left'), 'w'), 108) * TW : 5.4; T.mD = mar && um(mar, 'right') ? num(at(um(mar, 'right'), 'w'), 108) * TW : 5.4;
    filhos(el, 'tr').forEach(function (tr) {
      var trp = um(tr, 'trPr'), L = { inteira: !!(trp && um(trp, 'cantSplit') && liga(um(trp, 'cantSplit'))), cab: !!(trp && um(trp, 'tblHeader') && liga(um(trp, 'tblHeader'))), cels: [] }, col = 0;
      filhos(tr, 'tc').forEach(function (tc) {
        var cp = um(tc, 'tcPr'), gs = um(cp, 'gridSpan'), vm = um(cp, 'vMerge'), shd = um(cp, 'shd'), va = um(cp, 'vAlign');
        var C = { col: col, span: gs ? num(at(gs, 'val'), 1) : 1, vm: vm ? (at(vm, 'val') === 'restart' ? 'ini' : 'cont') : null, fundo: shd && at(shd, 'fill') && at(shd, 'fill') !== 'auto' ? cor(at(shd, 'fill')) : null, va: va ? at(va, 'val') : 'top' };
        C.blocos = filhos(tc).filter(function (c) { return c.localName === 'p' || c.localName === 'tbl'; }).map(function (c) { return c.localName === 'p' ? lerPar(c, E, parte) : lerTab(c, E, parte); });
        col += C.span; L.cels.push(C);
      });
      T.linhas.push(L);
    });
    // as mescladas na vertical: a 1ª célula guarda quantas linhas ocupa
    T.linhas.forEach(function (L, li) {
      L.cels.forEach(function (C) {
        if (C.vm !== 'ini') return;
        var n = 1;
        for (var k = li + 1; k < T.linhas.length; k++) { var c2 = T.linhas[k].cels.filter(function (z) { return z.col === C.col; })[0]; if (c2 && c2.vm === 'cont') n++; else break; }
        C.nv = n;
        if (n > 1) { var c3 = T.linhas[li + n - 1].cels.filter(function (z) { return z.col === C.col; })[0]; if (c3) c3.fimGrupo = true; }
      });
    });
    return T;
  }
  function lerSect(s) {
    var sz = um(s, 'pgSz'), m = um(s, 'pgMar'), w = num(at(sz, 'w'), 11906) * TW, h = num(at(sz, 'h'), 16838) * TW;
    return { w: w, h: h, top: num(at(m, 'top'), 1440) * TW, bot: num(at(m, 'bottom'), 1440) * TW, esq: num(at(m, 'left'), 1440) * TW, dir: num(at(m, 'right'), 1440) * TW,
      cab: num(at(m, 'header'), 720) * TW, rod: num(at(m, 'footer'), 720) * TW,
      hdr: filhos(s, 'headerReference').map(function (r) { return r.getAttribute('r:id'); })[0] || null, ftr: filhos(s, 'footerReference').map(function (r) { return r.getAttribute('r:id'); })[0] || null };
  }
  function lerBlocos(el, E, parte) { return filhos(el).filter(function (c) { return c.localName === 'p' || c.localName === 'tbl'; }).map(function (c) { return c.localName === 'p' ? lerPar(c, E, parte) : lerTab(c, E, parte); }); }

  // ---------------------------------------------------------------- larguras das letras (as do jsPDF, sem kerning, como o Word)
  function Medidor(doc) { this.doc = doc; this.tab = {}; }
  Medidor.prototype.estilo = function (f) { return f.b ? (f.i ? 'bolditalic' : 'bold') : f.i ? 'italic' : 'normal'; };
  Medidor.prototype.w = function (s, f) {
    var e = this.estilo(f), t = this.tab[e];
    if (!t) { t = this.tab[e] = Object.assign({}, arialTab(e)); }
    var soma = 0;
    for (var i = 0; i < s.length; i++) {
      var c = s[i], w = t[c];
      if (w == null) { this.doc.setFont('helvetica', e); w = t[c] = this.doc.getStringUnitWidth(c); }
      soma += w;
    }
    return soma * (f.sz || 10.5);
  };
  function metr(sz, pp) {
    var m = pp.regra === 'auto' || !pp.regra ? (pp.linha || 240) / 240 : 1, t = ARIAL * sz * m, d = sz * (DESC + DESC_X * (m - 1));
    if (pp.regra === 'exact') return { a: pp.linha * TW - sz * DESC, d: sz * DESC };
    if (pp.regra === 'atLeast') { var h = Math.max(ARIAL * sz, pp.linha * TW); return { a: h - sz * DESC, d: sz * DESC }; }
    return { a: t - d, d: d };
  }

  // ---------------------------------------------------------------- as linhas de um parágrafo
  // caixa = pedaço que não se parte (palavra, imagem; o hífen abre uma quebra); cola = os espaços depois dela
  function linhas(P, larg, Md, campo) {
    var pp = P.pp, W = Math.max(1, larg - (pp.indE || 0) - (pp.indD || 0)), cx = [], cur = null, fecha = false;
    var nova = function () { cur = { seg: [], w: 0, colaW: 0, nEsp: 0, f: null }; cx.push(cur); fecha = false; return cur; };
    var poeTxt = function (s, f) {
      s = seguro(String(s || ''));
      for (var i = 0; i < s.length; i++) {
        var c = s[i];
        if (c === ' ') { if (!cur) nova(); cur.colaW += Md.w(' ', f); cur.nEsp++; cur.f = f; continue; }
        if (!cur || cur.nEsp || fecha) nova();
        var sg = cur.seg[cur.seg.length - 1];
        if (!sg || sg.img || sg.f !== f) { sg = { s: '', f: f, w: 0 }; cur.seg.push(sg); }
        var w = Md.w(c, f); sg.s += c; sg.w += w; cur.w += w;
        if (c === '-' || c === '–' || c === '—') fecha = true;
      }
    };
    P.itens.forEach(function (it) {
      if (it.t === 'txt') poeTxt(it.s, it.f);
      else if (it.t === 'fld') poeTxt(campo ? campo(it.instr) : '1', it.f);
      else if (it.t === 'br' || it.t === 'pg') { cx.push({ quebra: true }); cur = null; }
      else if (it.t === 'img') { if (!cur || cur.nEsp || fecha) nova(); cur.seg.push({ img: it, w: it.w }); cur.w += it.w; }
    });
    // a caixa maior que a linha se parte letra a letra
    var cx2 = [];
    cx.forEach(function (c) {
      if (c.quebra || c.w <= W + EPS || c.seg.some(function (s) { return s.img; })) { cx2.push(c); return; }
      var pc = { seg: [], w: 0, colaW: 0, nEsp: 0 };
      c.seg.forEach(function (sg) {
        for (var i = 0; i < sg.s.length; i++) {
          var ch = sg.s[i], w = Md.w(ch, sg.f);
          if (pc.w + w > W + EPS && pc.w > 0) { cx2.push(pc); pc = { seg: [], w: 0, colaW: 0, nEsp: 0 }; }
          var l = pc.seg[pc.seg.length - 1]; if (!l || l.f !== sg.f) { l = { s: '', f: sg.f, w: 0 }; pc.seg.push(l); }
          l.s += ch; l.w += w; pc.w += w;
        }
      });
      pc.colaW = c.colaW; pc.nEsp = c.nEsp; pc.f = c.f; cx2.push(pc);
    });
    // as linhas
    var enc = pp.jc === 'both' || pp.jc === 'distribute';
    var L = [], ln = { cx: [], w: 0, ew: 0 };
    var fechaLinha = function (quebra) { ln.quebra = !!quebra; L.push(ln); ln = { cx: [], w: 0, ew: 0 }; };
    cx2.forEach(function (c) {
      if (c.quebra) { fechaLinha(true); return; }
      var ant = ln.cx[ln.cx.length - 1], pre = ant ? ant.colaW : 0;
      var passa = ln.w + pre + c.w - W;
      if (ln.cx.length && c.w > 0 && passa > -FOLGA && !(enc && ln.ew + pre > 0 && cabeEncolhendo(passa, c.w, ln.ew + pre))) fechaLinha(false);
      ant = ln.cx[ln.cx.length - 1]; pre = ant ? ant.colaW : 0;
      ln.w += pre + c.w; ln.ew += pre; ln.cx.push(c);
    });
    if (ln.cx.length || !L.length || L[L.length - 1].quebra) fechaLinha(false);
    L[L.length - 1].ultima = true;
    // a altura e o lugar de cada pedaço
    return L.map(function (l) {
      var a = 0, d = 0, dF = 0, tem = false, itens = [], x = 0, nE = 0;
      l.cx.forEach(function (c, i) {
        c.seg.forEach(function (sg) {
          if (sg.img) { a = Math.max(a, sg.img.h); d = Math.max(d, IMG_D); dF = Math.max(dF, IMG_D); tem = true; itens.push({ img: sg.img, x: x, w: sg.w }); }
          else { var m = metr(sg.f.sz || 10.5, pp); a = Math.max(a, m.a); d = Math.max(d, m.d); dF = Math.max(dF, (sg.f.sz || 10.5) * DESC); tem = true; itens.push({ s: sg.s, f: sg.f, x: x, w: sg.w, cx: i }); }
          x += sg.w;
        });
        if (i < l.cx.length - 1) { x += c.colaW; nE += c.nEsp; }
      });
      if (!tem) { var m = metr(P.marca, pp); a = m.a; d = m.d; dF = P.marca * DESC; }
      // hF: o que precisa caber na página (o Word deixa o espaço extra do "múltiplo", embaixo da letra, passar da margem)
      return { a: a, d: d, h: a + d, hF: a + Math.min(d, dF), itens: itens, w: x, nE: nE, ultima: !!l.ultima, quebra: l.quebra, W: W, cxs: l.cx };
    });
  }
  // a posição x de cada pedaço na linha (alinhamento e justificado)
  function alinha(ln, pp) {
    var jc = pp.jc || 'left', folga = ln.W - ln.w, x0 = pp.indE || 0, extra = 0;
    if (jc === 'center') x0 += folga / 2;
    else if (jc === 'right' || jc === 'end') x0 += folga;
    else if ((jc === 'both' || jc === 'distribute') && ln.nE > 0 && (folga < 0 || (folga > 0 && !ln.ultima))) extra = folga / ln.nE;   // a linha que passou encolhe os espaços
    if (!extra) return ln.itens.map(function (it) { return { it: it, x: x0 + it.x }; });
    // justificado: cada espaço ganha o mesmo tanto
    var desl = 0, cxAnt = -1, r = [];
    ln.itens.forEach(function (it) {
      if (it.cx != null && it.cx !== cxAnt) { if (cxAnt >= 0) for (var k = cxAnt; k < it.cx; k++) desl += extra * ln.cxs[k].nEsp; cxAnt = it.cx; }
      r.push({ it: it, x: x0 + it.x + desl });
    });
    return r;
  }

  // ---------------------------------------------------------------- a medida de um bloco numa largura (parágrafo ou tabela)
  // o espaço entre parágrafos no Word: o maior entre o "depois" de um e o "antes" do outro
  function medePar(P, larg, Md, campo) { return { P: P, L: linhas(P, larg, Md, campo), antes: P.pp.antes || 0, depois: P.pp.depois || 0, bb: P.pp.bordaB ? P.pp.bordaB.esp + P.pp.bordaB.w : 0 }; }
  // o conteúdo de uma célula: as linhas empilhadas, cada uma com o y dentro da célula
  function medeCel(C, larg, Md, campo) {
    var it = [], y = 0, ant = null;
    C.blocos.forEach(function (B, bi) {
      if (B.tipo === 'p') {
        var m = medePar(B, larg, Md, campo), esp = bi === 0 ? m.antes : Math.max(0, m.antes - (ant || 0));
        y += esp;
        m.L.forEach(function (ln, k) { it.push({ ln: ln, P: B, y: y, k: k, n: m.L.length }); y += ln.h; });
        if (m.bb) { it.push({ borda: B.pp.bordaB, y: y + m.bb - B.pp.bordaB.w / 2 }); y += m.bb; }
        y += m.depois; ant = m.depois;
      } else {
        var t = medeTab(B, larg, Md, campo);
        it.push({ tab: t, y: y }); y += t.h; ant = 0;
      }
    });
    return { it: it, h: y };
  }
  function medeTab(T, larg, Md, campo) {
    var tw = T.grade.reduce(function (a, b) { return a + b; }, 0), x0 = T.jc === 'center' ? (larg - tw) / 2 : T.jc === 'right' ? larg - tw : 0;
    var temB = !!(T.bd.insideH || T.bd.top || T.bd.bottom), bw = temB ? (T.bd.insideH || T.bd.top || T.bd.bottom).w : 0;
    var xs = [x0]; T.grade.forEach(function (g, i) { xs.push(xs[i] + g); });
    var R = T.linhas.map(function (L, li) {
      var cels = L.cels.map(function (C) {
        var x = xs[C.col], w = xs[Math.min(xs.length - 1, C.col + C.span)] - x;
        var m = C.vm === 'cont' ? { it: [], h: 0 } : medeCel(C, w - T.mE - T.mD, Md, campo);
        return { C: C, x: x, w: w, m: m };
      });
      // a célula "restart" que não continua (mesclada numa linha só) conta como uma célula comum (v428, 4ª revisão: conferido no Word)
      var hc = 0; cels.forEach(function (c) { if (!c.C.vm || (c.C.vm === 'ini' && (c.C.nv || 1) === 1)) hc = Math.max(hc, c.m.h); });
      return { L: L, cels: cels, hc: hc, topo: bw + (li === 0 && temB ? TAB_TOPO : 0) };
    });
    // a célula mesclada na vertical mais alta que as linhas dela empurra a última (hcB = a altura antes disso: no corpo, o poeTab
    // estica a linha conforme a parte do grupo que fica em cada página)
    R.forEach(function (r) { r.hcB = r.hc; });
    R.forEach(function (r, li) {
      r.cels.forEach(function (c) {
        if (c.C.vm !== 'ini') return;
        var n = c.C.nv || 1, soma = 0;
        for (var k = li; k < li + n && k < R.length; k++) soma += R[k].hc + (k > li ? R[k].topo : 0);
        if (c.m.h > soma) R[Math.min(R.length - 1, li + n - 1)].hc += c.m.h - soma;
      });
    });
    var h = 0; R.forEach(function (r) { r.h = r.topo + r.hc; h += r.h; });
    return { T: T, R: R, h: h, xs: xs, x0: x0, tw: tw, bw: bw, temB: temB };
  }

  // ---------------------------------------------------------------- as páginas: o fluxo do corpo
  function Fluxo(sec0, geo) { this.pags = []; this.geo = geo; this.y = 0; this.topo = true; this.modo = 'sec'; this.antD = 0; this.sec = sec0; }
  // v428 (3ª revisão): a trava geral da paginação: um documento que passa do limite de páginas (dados estranhos ou um laço) para
  // com um erro claro em vez de travar a tela
  var LIM_PAG = 20000;
  Fluxo.prototype.nova = function (modo, sec) {
    if (this.pags.length >= LIM_PAG) throw new Error('não deu para dividir o documento em páginas (passou de ' + LIM_PAG + ' páginas)');
    if (sec) this.sec = sec;
    var g = this.geo(this.sec);
    this.pag = { sec: this.sec, ops: [] }; this.pags.push(this.pag);
    this.y = g.topo; this.fundo = g.fundo; this.x0 = this.sec.esq; this.larg = this.sec.w - this.sec.esq - this.sec.dir; this.altLivre = g.fundo - g.topo;
    this.topo = true; this.modo = modo;
  };
  Fluxo.prototype.espAntes = function (antes) {
    if (!this.topo) return Math.max(0, antes - this.antD);
    return this.modo === 'sec' ? Math.max(0, antes - this.antD) : 0;   // no começo da seção vale; depois da quebra (natural ou "antes") o Word tira
  };
  // as operações de desenho de uma linha de parágrafo
  function opsLinha(ops, ln, pp, x, yTopo) {
    var base = yTopo + ln.a;
    alinha(ln, pp).forEach(function (q) {
      var it = q.it;
      if (it.img) ops.push({ op: 'img', x: x + q.x, y: base - it.img.h, w: it.img.w, h: it.img.h, rid: it.img.rid, parte: it.img.parte });
      else if (it.s) ops.push({ op: 'txt', x: x + q.x, y: base, s: it.s, f: it.f });
    });
  }
  function opsCel(ops, cel, x, y, hRow, T) {
    var m = cel.m, va = cel.C.va, off = va === 'center' ? (hRow - m.h) / 2 : va === 'bottom' ? hRow - m.h : 0;
    if (off < 0) off = 0;
    m.it.forEach(function (q) {
      if (q.ln) opsLinha(ops, q.ln, q.P.pp, x + T.mE, y + off + q.y);
      else if (q.borda) ops.push({ op: 'lin', x1: x + T.mE, y1: y + off + q.y, x2: x + cel.w - T.mD, y2: y + off + q.y, w: q.borda.w, cor: q.borda.cor });
      else if (q.tab) opsTabInteira(ops, q.tab, x + T.mE, y + off + q.y);
    });
  }
  // uma tabela inteira num lugar só (cabeçalho e tabela dentro de célula)
  function opsTabInteira(ops, t, x, y) {
    var yy = y;
    t.R.forEach(function (r, li) { r.cels.forEach(function (c) { if (c.C.vm === 'ini') { var s = 0; for (var q = li; q < li + (c.C.nv || 1) && q < t.R.length; q++) s += t.R[q].h; c.hGrupo = s - r.topo; } }); });
    t.R.forEach(function (r, i) { opsLinhaTab(ops, t, r, x, yy, r.h); yy += r.h; });
    return yy;
  }
  // a célula do começo de uma mescla vertical (de mais de uma linha)
  function grupoV(c) { return c.C.vm === 'ini' && (c.C.nv || 1) > 1; }
  // fundo, conteúdo e bordas de uma linha da tabela; hRow = altura dela nesta página
  // o = { adia(c, cx, yc, lugar): o fundo e o texto do grupo mesclado ficam para quando se souber a parte dele nesta página;
  //       topo: a 1ª linha da página (a continuação da mescla ganha a borda de cima) }
  function opsLinhaTab(ops, t, r, x, y, hRow, o) {
    var T = t.T, cB = T.bd, yc = y + r.topo, hc = hRow - r.topo;
    r.cels.forEach(function (c) {
      var cx = x + c.x;
      // v428 (Neon): no corpo, o fundo e o texto da mescla vertical vão para um lugar guardado aqui e são postos no fim do grupo
      // ou da página, com a altura da parte do grupo nesta página (como no Word: o texto fica na 1ª página do grupo)
      if (o && o.adia && grupoV(c)) { var lugar = { op: 'grupo', ops: [] }; ops.push(lugar); o.adia(c, cx, yc, lugar); return; }
      // a célula mesclada na vertical: o fundo e o texto ocupam o grupo inteiro (o resto do grupo vem nas linhas seguintes)
      var hG = hc;
      if (c.C.vm === 'ini' && c.hGrupo != null) hG = c.hGrupo;
      if (c.C.fundo && c.C.vm !== 'cont') ops.push({ op: 'ret', x: cx, y: yc, w: c.w, h: hG, cor: c.C.fundo });
      if (c.C.vm !== 'cont') opsCel(ops, c, cx, yc, hG, T);
    });
    if (!t.temB) return;
    var bw = t.bw;
    r.cels.forEach(function (c) {
      var cx = x + c.x, bc = (cB.insideH || cB.top).cor;
      // em cima (não na continuação da mescla vertical, a não ser no alto da página)
      if (c.C.vm !== 'cont' || (o && o.topo)) ops.push({ op: 'lin', x1: cx, y1: y + r.topo - bw / 2, x2: cx + c.w, y2: y + r.topo - bw / 2, w: bw, cor: bc });
      // os lados
      ops.push({ op: 'lin', x1: cx, y1: y + r.topo - bw, x2: cx, y2: y + hRow, w: bw, cor: bc });
      ops.push({ op: 'lin', x1: cx + c.w, y1: y + r.topo - bw, x2: cx + c.w, y2: y + hRow, w: bw, cor: bc });
      // embaixo (não dentro de um grupo mesclado na vertical)
      if (!((c.C.vm === 'ini' && (c.C.nv || 1) > 1) || (c.C.vm === 'cont' && !c.C.fimGrupo))) ops.push({ op: 'lin', x1: cx, y1: y + hRow + bw / 2, x2: cx + c.w, y2: y + hRow + bw / 2, w: bw, cor: bc });
    });
  }

  // o corpo do documento em páginas; heads = os títulos do índice com a página
  function paginar(blocos, secs, geo, Md) {
    var mede = function (B, larg) { return B.tocNum ? B._m : medePar(B, larg, Md); };
    var F = new Fluxo(secs[0], geo), heads = [];
    F.nova('sec', secs[0]);
    var si = 0;
    // a altura que o bloco i precisa para ficar com o começo do seguinte ("manter com o próximo")
    var precisa = function (i, antD, prof) {
      var B = blocos[i]; if (!B || prof > 30) return 0;
      if (B.tipo === 't') { if (!(B._m && B._mL === F.larg)) { B._m = medeTab(B, F.larg, Md); B._mL = F.larg; } var t = B._m; var r0 = t.R[0]; return r0 ? r0.h + (r0.L.cab && t.R[1] ? t.R[1].h : 0) : 0; }
      if (B.toc) return 0;
      var m = mede(B, F.larg), h = Math.max(0, m.antes - antD);
      if (!(B.pp.keep) || B.sect) return h + (m.L[0] ? m.L[0].hF : 0);
      m.L.forEach(function (ln) { h += ln.h; });
      return h + m.bb + m.depois + precisa(i + 1, m.depois, prof + 1);
    };
    for (var i = 0; i < blocos.length; i++) {
      var B = blocos[i];
      if (B.tipo === 'p' && B.toc) continue;   // o campo do índice sem as entradas (1ª passada)
      if (B.tipo === 'p') {
        if ((B.pp.quebra || B.pgAntes) && !F.topo) F.nova('pbb');
        if (B.pp.keep && !B.sect && !F.topo) {
          var need = precisa(i, F.antD, 0);
          if (F.y + need > F.fundo + EPS && need <= F.altLivre) F.nova('nat');
        }
        var m = mede(B, F.larg);
        poePar(F, B, m, function () { if (B.pp.ol != null && B.pp.ol <= 2) heads.push({ P: B, pag: F.pags.length, nivel: B.pp.ol + 1 }); });
        if (B.sect) { si++; var ns = secs[si]; if (ns) { F.nova('sec', ns); } }
      } else {
        poeTab(F, B, Md);
      }
    }
    return { pags: F.pags, heads: heads };
  }
  // a linha onde o parágrafo vira de página, com o controle de linhas órfãs e viúvas do Word (nunca uma linha sozinha em uma das páginas)
  function viraEm(L, y, fundo, topo, antes) {
    var k = -1;
    for (var i = 0; i < L.length; i++) { var esp = i === 0 ? antes : 0; if (y + esp + L[i].hF > fundo + EPS_P && !topo) { k = i; break; } y += esp + L[i].h; topo = false; }
    if (k < 0 || L.length < 2) return k;
    if (k === 1) return 0;                       // a 1ª linha sozinha embaixo: o parágrafo inteiro vai para a página seguinte
    if (L.length - k === 1 && k >= 2) return k - 1 === 1 ? 0 : k - 1;   // a última sozinha em cima: leva mais uma junto (v428, Neon: no de 3 linhas isso deixaria a 1ª sozinha embaixo, e o Word leva o parágrafo inteiro)
    return k;
  }
  function poePar(F, P, m, aoComecar) {
    var antes = F.espAntes(m.antes), dito = false, vira = viraEm(m.L, F.y, F.fundo, F.topo, antes);
    m.L.forEach(function (ln, i) {
      var esp = i === 0 ? antes : 0;
      if ((i === vira || F.y + esp + ln.hF > F.fundo + EPS_P) && !F.topo) { F.nova('nat'); esp = 0; }
      F.y += esp;
      if (!dito) { dito = true; if (aoComecar) aoComecar(); }
      opsLinha(F.pag.ops, ln, P.pp, F.x0, F.y);
      F.y += ln.h; F.topo = false;
    });
    if (m.bb) { var b = P.pp.bordaB; F.pag.ops.push({ op: 'lin', x1: F.x0 + (P.pp.indE || 0), y1: F.y + m.bb - b.w / 2, x2: F.x0 + F.larg - (P.pp.indD || 0), y2: F.y + m.bb - b.w / 2, w: b.w, cor: b.cor }); F.y += m.bb; }
    F.y += m.depois; F.antD = m.depois;
  }
  function poeTab(F, T, Md) {
    var t = T._m && T._mL === F.larg ? T._m : medeTab(T, F.larg, Md); T._m = t; T._mL = F.larg;
    // v428 (3ª revisão): as linhas sem o acréscimo fixo da mescla vertical; quem estica é o estica(), página a página
    var R = t.R.map(function (r) { return r.hcB != null && r.hcB !== r.hc ? mescla(r, { hc: r.hcB, h: r.topo + r.hcB }) : r; }), nCab = 0;
    while (nCab < R.length && R[nCab].L.cab) nCab++;
    // v428 (Neon): a mescla vertical que passa de página. Os grupos abertos (gr) guardam o lugar do fundo e do texto; no fim do
    // grupo ou da página eles entram com a altura da parte do grupo nesta página. Na virada, a última linha da página fecha
    // embaixo também as células mescladas (o Word fecha a borda no pé da página); na página seguinte o grupo continua vazio
    // v428 (2ª revisão do Neon, conferido no Word): o texto mesclado só fica na página se couber na parte do grupo que ficou nela;
    // senão vai inteiro para a parte da página seguinte (leva), centrado lá, e a parte de cima fica vazia
    // soCab = a página só tem linhas de cabeçalho até aqui (a linha que não cabe embaixo delas vai para uma página nova, sem o
    // cabeçalho, como no Word); semAvanco = viradas sem pôr linha nenhuma (a trava contra o laço sem fim; a repetição do
    // cabeçalho não conta como linha posta)
    var gr = [], leva = [], ult = null, bw = t.bw, soCab = false, semAvanco = 0;
    // (3ª revisão, conferido no Word) o cabeçalho da tabela não fica sozinho no pé da página: se nenhuma linha de dados coube
    // depois dele na 1ª página da tabela, ele vai junto para a página seguinte (cab0 = onde a tabela começou nesta página)
    var cab0 = nCab && !F.topo ? { n: F.pag.ops.length, pag: F.pag } : null;
    // v428 (3ª revisão, conferido no Word): a linha que fecha um grupo nesta página cresce até caber o texto mesclado que ficou
    // para esta página (o Word estica a última linha do grupo; o texto levado da página anterior também conta)
    var estica = function (r, li) {
      var falta = 0;
      gr.forEach(function (g) { if (li >= g.ate) falta = Math.max(falta, g.c.m.h - (F.y + r.h - g.yc)); });
      leva.forEach(function (g) { if (li >= g.ate) falta = Math.max(falta, g.c.m.h - (r.h - r.topo)); });
      return falta > EPS ? mescla(r, { hc: r.hc + falta, h: r.h + falta }) : r;
    };
    var fecha = function (g, yFim) {
      var c = g.c, hG = yFim - g.yc;
      if (c.C.fundo) g.lugar.ops.push({ op: 'ret', x: g.cx, y: g.yc, w: c.w, h: hG, cor: c.C.fundo });
      opsCel(g.lugar.ops, c, g.cx, g.yc, hG, T);
    };
    var poe = function (r, i, parte, repete) {
      var li = i == null ? -1 : i, vazia = F.topo || soCab;
      if (leva.length && li >= nCab) {   // a 1ª linha do grupo na página nova recebe o texto que não coube na anterior
        leva.forEach(function (g) { var lugar = { op: 'grupo', ops: [] }; F.pag.ops.push(lugar); gr.push({ c: g.c, cx: g.cx, yc: F.y + r.topo, lugar: lugar, ate: g.ate }); });
        leva = [];
      }
      opsLinhaTab(F.pag.ops, t, r, F.x0, F.y, r.h, { topo: F.topo, adia: function (c, cx, yc, lugar) { gr.push({ c: c, cx: cx, yc: yc, lugar: lugar, ate: li + (c.C.nv || 1) - 1 }); } });
      ult = { r: r, y: F.y, h: r.h }; F.y += r.h; F.topo = false;
      if (li < nCab) soCab = vazia; else { soCab = false; cab0 = null; }
      if (!repete) semAvanco = 0;   // (4ª revisão) a tabela só de linhas de cabeçalho também avança
      gr = gr.filter(function (g) { if (li >= g.ate && !parte) { fecha(g, F.y); return false; } return true; });
    };
    var cabe = function (r) { return F.y + r.h + bw / 2 <= F.fundo + EPS; };   // v428 (conferido no Word): a borda de baixo (até o meio) também precisa caber
    // página nova no meio da tabela: a 1ª linha (cabeçalho da tabela) se repete
    // semCab = a página nova começa sem o cabeçalho repetido (a linha que não coube embaixo do cabeçalho sozinho)
    // lin = a linha (ou o resto dela) que vai para a página nova (5ª e 6ª revisões, conferido no Word: se nem na página nova ela
    // começa embaixo do cabeçalho repetido, o Word não repete o cabeçalho e a página começa pela linha)
    // pulou = a página de agora é da tabela, mas sem o cabeçalho repetido (o Word então manda o que vem depois da tabela para
    // a página seguinte, mesmo com espaço sobrando: conferido no Word)
    var hCab = 0, pulou = false; for (var k0 = 0; k0 < nCab; k0++) hCab += R[k0].h;
    // a linha não começa embaixo do cabeçalho na página nova: o teste é o de verdade (a que não se parte, inteira; as outras
    // pelo cortaLinha, com viúva, órfã e imagem), não só uma altura mínima
    var naoCabeSob = function (lin, i) {
      var e = estica(lin, i), livre = F.fundo - F.y - hCab;
      if (e.h + bw / 2 <= livre + EPS) return false;
      if (lin.L.inteira) return true;
      return !cortaLinha(lin, livre - lin.topo - bw / 2, e.hc).fica;
    };
    var vira = function (i, semCab, lin) {
      // tira o cabeçalho sozinho desta página (também na tabela só de linhas de cabeçalho: conferido no Word)
      // (5ª revisão) o grupo mesclado aberto no cabeçalho tirado sai junto (as linhas tiradas o abrem de novo na página nova)
      var tira = !!(cab0 && cab0.pag === F.pag); if (tira) { F.pag.ops.length = cab0.n; ult = null; gr = []; }
      cab0 = null;
      // (3ª revisão, conferido no Word) o texto mesclado que não cabe inteiro na parte do grupo nesta página se parte por linhas
      // (com as mesmas regras de viúva e órfã); o que não coube segue no alto da parte da página seguinte
      gr.forEach(function (g) {
        if (g.c.m.h <= F.y - g.yc + EPS) { fecha(g, F.y); return; }
        var k = corteCel(g.c, F.y - g.yc);
        if (!k.a.length) { leva.push(g); return; }
        fecha({ c: k.cA, cx: g.cx, yc: g.yc, lugar: g.lugar }, F.y);
        k.cB.C.va = 'top'; leva.push({ c: k.cB, cx: g.cx, ate: g.ate });
      }); gr = [];
      if (ult && t.temB) ult.r.cels.forEach(function (c) {
        if (grupoV(c) || (c.C.vm === 'cont' && !c.C.fimGrupo)) F.pag.ops.push({ op: 'lin', x1: F.x0 + c.x, y1: ult.y + ult.h + bw / 2, x2: F.x0 + c.x + c.w, y2: ult.y + ult.h + bw / 2, w: bw, cor: (T.bd.insideH || T.bd.top).cor });
      });
      ult = null;
      // v428 (3ª revisão): a trava geral: se a tabela vira de página sem conseguir pôr linha nenhuma, para com um erro claro
      if (++semAvanco > 3) throw new Error('não deu para dividir uma tabela em páginas (há uma linha maior que a página)');
      F.nova('nat'); soCab = false;
      pulou = i >= nCab && (semCab || (lin != null && naoCabeSob(lin, i)));
      // (6ª revisão, conferido no Word) o cabeçalho tirado da página anterior nunca se perde: se a linha não cabe embaixo dele,
      // ele fica sozinho nesta página e a linha vai para a seguinte, sem ele
      if (pulou && tira) for (var j0 = 0; j0 < nCab; j0++) poe(R[j0], j0);
      if (semCab || pulou) return;
      if (i >= nCab) for (var j = 0; j < nCab; j++) poe(R[j], j, false, true);
      else if (tira) for (var j2 = 0; j2 < i; j2++) poe(R[j2], j2);   // as linhas de cabeçalho tiradas vêm junto
    };
    // a linha que se parte: o que cabe fica, o resto vai para a página seguinte
    var partir = function (r, i) {
      var resto = r, voltas = 0;
      while (resto) {
        if (++voltas > 2000) throw new Error('não deu para dividir uma tabela em páginas (uma linha não termina de se partir)');
        var corte = cortaLinha(resto, F.fundo - F.y - resto.topo - bw / 2, estica(resto, i).hc);   // v428: menos a borda de baixo, como no cabe()
        // (3ª revisão) no alto da página (ou só com o cabeçalho repetido) a linha vai assim mesmo: nunca vira de página sem fim
        if (!corte.fica) { if (!F.topo) { vira(i, soCab, resto); continue; } poe(estica(resto, i), i); return; }
        var fica = corte.vai ? corte.fica : estica(corte.fica, i);
        // (3ª revisão, conferido no Word) a parte de cima da última linha do grupo cresce até o texto mesclado caber inteiro,
        // se a página deixar; senão fica como está e o texto se parte na virada
        if (corte.vai) {
          var falta = 0;
          gr.forEach(function (g) { if (i >= g.ate) falta = Math.max(falta, g.c.m.h - (F.y + fica.h - g.yc)); });
          if (falta > EPS && F.y + fica.h + falta + bw / 2 <= F.fundo + EPS) fica = mescla(fica, { hc: fica.hc + falta, h: fica.h + falta });
        }
        poe(fica, i, !!corte.vai);
        resto = corte.vai; if (resto) vira(i, false, resto);
      }
    };
    for (var i = 0; i < R.length; i++) {
      var r = estica(R[i], i);
      if (cabe(r)) { poe(r, i); continue; }
      if (!r.L.inteira && i >= nCab && F.fundo - F.y - r.topo >= 12) { partir(R[i], i); continue; }
      if (!F.topo) { vira(i, soCab, R[i]); r = estica(R[i], i); }
      // (5ª revisão, conferido no Word) a linha de cabeçalho que não cabe embaixo das que vieram junto no tira vai para uma
      // página nova (não vaza o pé da página)
      // (6ª revisão) o mesmo para a linha que não se parte embaixo do cabeçalho que ficou sozinho (o tirado, que veio junto)
      if (!cabe(r) && !F.topo && (i < nCab || (r.L.inteira && soCab))) { vira(i, true); r = estica(R[i], i); }
      // no alto da página, a linha que não cabe nem na página inteira se parte (a que não se parte também: conferido no Word)
      if (cabe(r)) poe(r, i); else partir(R[i], i);
    }
    gr.forEach(function (g) { fecha(g, F.y); });
    if (pulou) F.y = Math.max(F.y, F.fundo + 1);   // (5ª revisão) o que vem depois começa na página seguinte
    F.antD = 0;
  }
  // corta o conteúdo das células de uma linha da tabela na altura livre
  // o texto de uma célula partido na altura livre: a = o que fica, b = o que vai (cA e cB = as duas partes da célula)
  function corteCel(c, livre) {
    var it = c.m.it, a = [], b = [], corte = null, ci = it.length, alt = function (q) { return q.y + (q.ln ? q.ln.h : q.tab ? q.tab.h : 0); };
    // a última linha da célula só cabe com o espaço que vem depois dela (v428: senão a linha ficava "inteira" e mais baixa que no Word)
    for (var j = 0; j < it.length; j++) { var q0 = it[j], alt0 = q0.ln ? q0.ln.h : q0.tab ? q0.tab.h : 0; if (j === it.length - 1) alt0 = c.m.h - q0.y; if (q0.y + alt0 > livre + EPS) { ci = j; break; } }
    // na célula que se parte o Word não deixa a última linha sozinha na página seguinte nem a 1ª sozinha embaixo
    // (v428: conferido no Word com o caso do 7.0; o parágrafo de duas ou três linhas vai inteiro)
    if (ci < it.length && it[ci].ln && it[ci].n - it[ci].k === 1 && it[ci].k >= 1) ci -= 1;
    if (ci < it.length && it[ci].ln && it[ci].k === 1 && it[ci].n >= 2) ci -= 1;
    it.forEach(function (q, j) {
      if (j < ci) a.push(q);
      else { if (corte == null) corte = q.y; b.push({ ln: q.ln, P: q.P, tab: q.tab, borda: q.borda, y: q.y - corte, k: q.k, n: q.n }); }
    });
    // a célula que cabe inteira leva também o espaço depois (v428, 4ª revisão: conferido no Word com 10 pt depois)
    var ha = !b.length ? c.m.h : a.length ? Math.max.apply(null, a.map(alt)) : 0;
    var hb = b.length ? Math.max.apply(null, b.map(alt)) + (c.m.h - (it.length ? Math.max.apply(null, it.map(alt)) : 0)) : 0;
    return { a: a, b: b, ha: ha, hb: hb, cA: { C: mescla(c.C, {}), x: c.x, w: c.w, m: { it: a, h: ha } }, cB: { C: mescla(c.C, {}), x: c.x, w: c.w, m: { it: b, h: hb } } };   // cada parte segue o alinhamento vertical da célula
  }
  // hMin = a altura que a linha precisa ter se ficar inteira nesta página (a linha que fecha um grupo mesclado cresce pelo texto dele)
  function cortaLinha(r, livre, hMin) {
    var fica = [], vai = [], hf = 0, hv = 0, algum = false, sobra = false, semNada = false;
    r.cels.forEach(function (c) {
      // v428 (Neon): a célula mesclada na vertical não se parte: o texto do grupo fica inteiro numa das partes (é posto no fim do
      // grupo ou da página, em poeTab) e a parte que vai para a página seguinte é a continuação do grupo
      if (grupoV(c) || c.C.vm === 'cont') {
        fica.push({ C: c.C, x: c.x, w: c.w, m: c.m });
        vai.push({ C: mescla(c.C, { vm: 'cont', fimGrupo: c.C.vm === 'cont' ? c.C.fimGrupo : false }), x: c.x, w: c.w, m: { it: [], h: 0 } });
        return;
      }
      var k = corteCel(c, livre);
      if (k.a.length) algum = true; if (k.b.length) sobra = true;
      if (c.m.it.length && !k.a.length) semNada = true;
      hf = Math.max(hf, k.ha); hv = Math.max(hv, k.hb);
      fica.push(k.cA); vai.push(k.cB);
    });
    // v428 (conferido no Word): se uma célula com texto não consegue deixar nada nesta página, a linha vai inteira para a seguinte
    if (!algum || semNada) return { fica: null, vai: r };
    // v428 (3ª revisão, conferido no Word): a linha que caberia inteira só pelo texto, mas não com a altura que o grupo mesclado
    // pede, vai inteira para a página seguinte
    if (!sobra && (hMin || 0) > livre + EPS) return { fica: null, vai: r };
    var rf = { L: r.L, cels: fica, hc: hf, topo: r.topo }; rf.h = rf.topo + hf;
    if (!sobra) return { fica: rf, vai: null };
    var rv = { L: r.L, cels: vai, hc: hv, topo: r.topo }; rv.h = rv.topo + hv;
    return { fica: rf, vai: rv };
  }

  // ---------------------------------------------------------------- o índice (campo TOC): uma entrada por título, com a página
  function tocEntradas(heads, E, Md, larg) {
    return heads.map(function (h) {
      var pp = E.par('TOC' + h.nivel, {}), fr = E.run('TOC' + h.nivel, {}), runs = [];
      h.P.itens.forEach(function (it) { if (it.t === 'txt') runs.push({ t: 'txt', s: it.s, f: { b: it.f.b, i: it.f.i, cor: it.f.cor, sz: fr.sz || 9.5 } }); });
      var tab = (pp.tabs || []).filter(function (t) { return t.tipo === 'right'; })[0] || { pos: larg, lider: 'dot' };
      return { tipo: 'p', pp: pp, itens: runs, marca: fr.sz || 9.5, tocNum: String(h.pag), tab: tab, f: { sz: fr.sz || 9.5, b: !!fr.b } };   // o pontilhado e o número na letra do estilo (TOC1 em negrito); o texto com a do título
    });
  }
  // a entrada do índice: o texto até o número (pontilhado) alinhado à direita na tabulação
  function medeToc(P, larg, Md) {
    var nw = Md.w(P.tocNum, P.f), tabPos = Math.min(P.tab.pos, larg), espaco = tabPos - (P.pp.indE || 0) - nw - Md.w('  ', P.f);
    var Pm = { pp: mescla(P.pp, { indD: 0, jc: 'left' }), itens: P.itens, marca: P.marca };
    var L = linhas(Pm, (P.pp.indE || 0) + Math.max(20, espaco), Md);
    var ult = L[L.length - 1], dotW = Md.w('.', P.f), ini = (P.pp.indE || 0) + ult.w, fim = tabPos - nw - dotW * 0.8;
    var n = Math.max(0, Math.floor((fim - ini - dotW * 0.6) / dotW));   // o pontilhado começa um pouco depois do texto
    ult.itens.push({ s: new Array(n + 1).join('.'), f: P.f, x: fim - n * dotW - (P.pp.indE || 0), w: n * dotW });
    ult.itens.push({ s: P.tocNum, f: P.f, x: tabPos - nw - (P.pp.indE || 0), w: nw });
    return { P: P, L: L, antes: P.pp.antes || 0, depois: P.pp.depois || 0, bb: 0 };
  }

  // ---------------------------------------------------------------- cabeçalho e rodapé
  function historia(blocos, larg, Md, campo) {
    var ops = [], y = 0, ant = null;
    blocos.forEach(function (B, bi) {
      if (B.tipo === 'p') {
        var m = medePar(B, larg, Md, campo); y += bi === 0 ? m.antes : Math.max(0, m.antes - (ant || 0));
        m.L.forEach(function (ln) { opsLinha(ops, ln, B.pp, 0, y); y += ln.h; });
        if (m.bb) { var b = B.pp.bordaB; ops.push({ op: 'lin', x1: B.pp.indE || 0, y1: y + m.bb - b.w / 2, x2: larg - (B.pp.indD || 0), y2: y + m.bb - b.w / 2, w: b.w, cor: b.cor }); y += m.bb; }
        y += m.depois; ant = m.depois;
      } else { var t = medeTab(B, larg, Md, campo); y = opsTabInteira(ops, t, 0, y); ant = 0; }
    });
    return { ops: ops, h: y };
  }
  function desloca(ops, dx, dy) { return ops.map(function (o) { var q = mescla(o, {}); if (q.x != null) { q.x += dx; q.y += dy; } if (q.x1 != null) { q.x1 += dx; q.x2 += dx; q.y1 += dy; q.y2 += dy; } return q; }); }

  // ---------------------------------------------------------------- o PDF
  function pausa() { return new Promise(function (ok) { setTimeout(ok, 0); }); }
  function pdf(arqs, op) {
    op = op || {};
    var J = raiz.jspdf && raiz.jspdf.jsPDF; if (!J) return Promise.reject(new Error('o gerador de PDF não carregou (sem sinal?)'));
    var vale = op.vale || function () { return true; }, msg = op.msg || function () {};
    LIM_PAG = op.maxPaginas || 20000;   // (o teste usa um limite pequeno para ver a trava funcionar)
    var A = {}; (arqs || []).forEach(function (a) { A[a[0]] = a[1]; });
    if (op.solta && arqs) arqs.length = 0;   // v428 (Neon): as partes ficam só aqui (cada imagem sai da memória depois de desenhada)
    var texto = function (k) { var v = A[k]; if (v == null) return null; return typeof v === 'string' ? v : new TextDecoder('utf-8').decode(v); };
    var rels = function (k) { var t = texto(k), m = {}; if (!t) return m; filhos(xml(t), 'Relationship').forEach(function (r) { m[r.getAttribute('Id')] = r.getAttribute('Target'); }); return m; };
    var st0 = {};
    return pausa().then(function () {
      var E = new Estilos(texto('word/styles.xml')), docEl = xml(texto('word/document.xml')), body = um(docEl, 'body');
      A['word/document.xml'] = null;   // v428 (Neon): o texto do documento já virou blocos
      var RD = rels('word/_rels/document.xml.rels');
      var blocos = lerBlocos(body, E, 'word/');
      var secs = []; blocos.forEach(function (B) { if (B.sect) secs.push(B.sect); });
      var sf = um(body, 'sectPr'); secs.push(sf ? lerSect(sf) : { w: 595.3, h: 841.9, top: 72, bot: 72, esq: 72, dir: 72, cab: 36, rod: 36 });
      // o cabeçalho e o rodapé (o mesmo em todas as seções, como o sup-oae-rel.js monta)
      var parte = function (rid) { var alvo = rid && RD[rid]; if (!alvo) return null; var k = 'word/' + alvo.replace(/^\/?word\//, ''); var t = texto(k); if (!t) return null; var nome = k.replace(/^word\//, ''); return { blocos: lerBlocos(xml(t), E, 'word/' + nome.replace(/[^/]+$/, '')), rels: rels('word/_rels/' + nome + '.rels'), dir: 'word/' + nome.replace(/[^/]+$/, '') }; };
      var H = parte(secs[secs.length - 1].hdr), Fo = parte(secs[secs.length - 1].ftr);
      var doc = new J({ unit: 'pt', format: [secs[0].w, secs[0].h], orientation: secs[0].w > secs[0].h ? 'l' : 'p', compress: true });
      var Md = new Medidor(doc);
      // a geometria do corpo em cada seção: começa embaixo do cabeçalho (ou na margem) e termina em cima do rodapé (ou na margem)
      var gMemo = {};
      var geo = function (s) {
        var k = s.w + 'x' + s.h + ':' + s.top + ':' + s.bot; if (gMemo[k]) return gMemo[k];
        var larg = s.w - s.esq - s.dir, hh = H ? historia(H.blocos, larg, Md).h : 0, fh = Fo ? historia(Fo.blocos, larg, Md, function () { return '99'; }).h : 0;
        return (gMemo[k] = { topo: Math.max(s.top, s.cab + hh), fundo: s.h - Math.max(s.bot, s.rod + fh) });
      };
      Object.keys(A).forEach(function (k) { if (/\.(xml|rels)$/i.test(k)) A[k] = null; });   // o resto do XML também (as imagens ficam)
      st0 = { doc: doc, Md: Md, H: H, Fo: Fo, RD: RD, geo: geo, blocos: blocos, secs: secs, E: E };
      return pausa();
    }).then(function () {
      if (!vale()) throw new Error('parado');
      // 1ª passada; com índice, de novo com as entradas até as páginas pararem de mudar
      // v428 (Neon): uma passada por vez, com uma pausa e a conferência (vale) entre elas: o celular não trava no volume grande
      var b = st0.blocos, secs = st0.secs, res = paginar(b, secs, st0.geo, st0.Md), volta = 0;
      if (!b.some(function (B) { return B.toc; })) return res;
      var largT = secs[0].w - secs[0].esq - secs[0].dir;
      var outra = function () {
        if (!vale()) throw new Error('parado');
        msg('Numerando o índice…');
        var ent = tocEntradas(res.heads, st0.E, st0.Md, largT), antes = res.heads.map(function (h) { return h.pag; }).join(',');
        var toc = ent.map(function (P) { var m = medeToc(P, largT, st0.Md); P._m = m; return P; });
        res = paginarToc(b, secs, st0.geo, st0.Md, toc);
        if (res.heads.map(function (h) { return h.pag; }).join(',') === antes || ++volta >= 4) return res;
        return pausa().then(outra);
      };
      return pausa().then(outra);
    }).then(function (res) {
      var st = st0; st.res = res; st0 = null;
      var doc = st.doc, pags = st.res.pags, N = pags.length;
      var imgDe = function (rid, dir, rl) {
        var alvo = rl[rid]; if (!alvo) return null;
        var k = dir + alvo.replace(/^\.\//, ''), b = A[k]; if (!b) return null;
        return { k: k, bytes: b, tipo: /\.png$/i.test(k) ? 'PNG' : 'JPEG' };
      };
      var desenha = function (ops, rl, dir, cab) {
        ops.forEach(function (o) {
          if (o.op === 'txt') {
            var f = o.f || {}; doc.setFont('helvetica', st.Md.estilo(f)); doc.setFontSize(f.sz || 10.5);
            var c = f.cor || [0, 0, 0]; doc.setTextColor(c[0], c[1], c[2]);
            doc.text(o.s, o.x, o.y);
          } else if (o.op === 'img') {
            var im = imgDe(o.rid, dir, rl); if (!im) return;
            doc.addImage(im.bytes, im.tipo, o.x, o.y, o.w, o.h, im.k, 'FAST');
            if (!cab) A[im.k] = null;   // a imagem do corpo entra uma vez só: a cópia sai da memória
          } else if (o.op === 'ret') { doc.setFillColor(o.cor[0], o.cor[1], o.cor[2]); doc.rect(o.x, o.y, o.w, o.h, 'F'); }
          else if (o.op === 'lin') { doc.setDrawColor(o.cor[0], o.cor[1], o.cor[2]); doc.setLineWidth(o.w); doc.line(o.x1, o.y1, o.x2, o.y2); }
          else if (o.op === 'grupo') desenha(o.ops, rl, dir, cab);   // v428 (Neon): o fundo e o texto de uma mescla vertical
        });
      };
      var temImg = function (ops) { return (ops || []).some(function (o) { return o.op === 'img' || (o.op === 'grupo' && temImg(o.ops)); }); };
      var cabMemo = {};
      var i = 0;
      var passo = function () {
        if (!vale()) throw new Error('parado');
        // v428 (Neon): até 4 páginas por vez, ou uma só quando a página tem imagem (o celular respira entre uma foto e outra)
        var ini = i, fimLote = Math.min(N, i + 4), comImg = false;
        for (; i < fimLote && !comImg; i++) {
          comImg = temImg(pags[i].ops);
          if (comImg && i > ini) break;   // a página com imagem fica para a vez seguinte, sozinha
          var p = pags[i], s = p.sec, larg = s.w - s.esq - s.dir;
          if (i) doc.addPage([s.w, s.h], s.w > s.h ? 'l' : 'p');
          if (st.H) { var kc = larg; if (!cabMemo[kc]) cabMemo[kc] = historia(st.H.blocos, larg, st.Md); desenha(desloca(cabMemo[kc].ops, s.esq, s.cab), st.H.rels, st.H.dir, true); }
          desenha(p.ops, st.RD, 'word/', false);
          if (st.Fo) {
            var nPag = i + 1, hf = historia(st.Fo.blocos, larg, st.Md, function (ins) { return ins === 'PAGE' ? String(nPag) : ins === 'NUMPAGES' || ins === 'SECTIONPAGES' ? String(N) : ''; });
            desenha(desloca(hf.ops, s.esq, s.h - s.rod - hf.h), st.Fo.rels, st.Fo.dir, true);
          }
          p.ops = null;   // a página desenhada sai da memória
        }
        msg('Montando o PDF: página ' + i + ' de ' + N + '…');
        if (i < N) return pausa().then(passo);
        return null;
      };
      return pausa().then(passo).then(function () {
        if (!vale()) throw new Error('parado');
        doc.setProperties({ title: op.titulo || '', creator: 'Consórcio Magna-Enecon', author: 'Consórcio Magna-Enecon' });
        return { blob: doc.output('blob'), paginas: N };
      });
    });
  }
  // a paginação com as entradas do índice no lugar do campo
  function paginarToc(blocos, secs, geo, Md, toc) {
    var b2 = [];
    blocos.forEach(function (B) { if (B.toc) toc.forEach(function (P) { b2.push(P); }); else b2.push(B); });
    return paginar(b2, secs, geo, Md);
  }

  raiz.SupDocxPdf = { pdf: pdf, _t: { seguro: seguro } };
})(typeof window !== 'undefined' ? window : globalThis);
