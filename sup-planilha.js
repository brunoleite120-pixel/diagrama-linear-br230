/* Planilha da medição da supervisora (CT 393), v313. Carregado só quando alguém pede o Excel.
 *   SupPlanilha.gerar(arquivoOuBuffer, med) -> Promise<{ bytes: Uint8Array, nome, avisos: [], trocas: [] , total }>
 * O modelo é a planilha oficial da medição anterior (a N-1), do jeito que foi enviada. O site troca só as células de entrada:
 *   Capa (número e período), Boletim (executado anterior = acumulado da N-1, quantidade do mês, valor por extenso),
 *   memórias (número da medição de cada construtora; v348: quantidade mudada à mão), Curva S (a fórmula do mês vai para a casa do mês).
 *   v437: e as células velhas que vinham de modelo em modelo ("34ª medição", datas de 2025, contrato com o ano errado, a memória do 08A
 *   olhando a etapa errada do Boletim, #REF! no Resumo). Cada uma só muda quando está errada; o que mudou vai na lista de trocas.
 *   v442: o executado anterior escrito como conta (=7.7132+0.9672) também é trocado; as memórias por demanda (P12, P13, P14B a P18) são montadas
 *   com a descrição e as linhas do mês (med.mem), e só aparecem as abas do que foi medido; a Curva S ganha o acumulado e os percentuais do mês;
 *   sai o que está fora da área de impressão e nada usa, os nomes quebrados e os vínculos com outros arquivos.
 *   v447: o TOTAL GERAL do anterior e do acumulado soma o estorno, e a memória do P06 traz os trechos pavimentados do P05A (fecha com o Boletim).
 * Tudo o mais (fórmulas, formatação, desenhos, abas escondidas) fica como está; o Excel recalcula ao abrir.
 * Mesmo método da prova de 07/12 (revisoes/2026-12-07-393-proposta/reproducao/planilha/gerar.py), que reproduziu a 46ª.
 * med = { n, ref: 'aaaa-mm', ini: 'aaaa-mm-dd', fim, itens: [{ l, d, k, m, n }] (do site), base: [{ l, m, n }] (acumulado da N-1 no site),
 *         citadas: { 'ct-558': 9, ... }, total, cts: { '558': '558/2025', ... }, fimContrato: 'aaaa-mm-dd',
 *         mem: { '13': { t: 'descrição do serviço', li: [{ e: 'linha', q: 0.03 }] }, ... } }   (v437, v442: os três últimos são opcionais)
 * Funciona no navegador e no node (teste), sem DOMParser: o XML é tratado como texto, como na prova.
 */
(function (raiz) {
  'use strict';
  function u16(v, o) { return v.getUint16(o, true); }
  function u32(v, o) { return v.getUint32(o, true); }
  function stream(bytes, tipo, comprimir) {
    var Cls = comprimir ? raiz.CompressionStream : raiz.DecompressionStream;
    if (typeof Cls !== 'function') return Promise.reject(new Error('este navegador não monta planilhas; atualize o navegador'));
    var s = new Cls(tipo), w = s.writable.getWriter(); w.write(bytes); w.close();
    return new Response(s.readable).arrayBuffer().then(function (b) { return new Uint8Array(b); });
  }
  // ---------------------------------------------------------------- zip: ler tudo (na ordem) e gravar de novo
  function lerZip(buf) {
    var v = new DataView(buf), n = buf.byteLength, fim = -1;
    for (var i = n - 22; i >= Math.max(0, n - 65557); i--) if (u32(v, i) === 0x06054b50) { fim = i; break; }
    if (fim < 0) return Promise.reject(new Error('o arquivo não é uma planilha .xlsx'));
    var qtd = u16(v, fim + 10), p = u32(v, fim + 16), lista = [], td = new TextDecoder();
    for (var k = 0; k < qtd; k++) {
      if (u32(v, p) !== 0x02014b50) return Promise.reject(new Error('planilha danificada'));
      var met = u16(v, p + 10), tam = u32(v, p + 20), ln = u16(v, p + 28), le = u16(v, p + 30), lc = u16(v, p + 32), off = u32(v, p + 42);
      var nome = td.decode(new Uint8Array(buf, p + 46, ln)), ini = off + 30 + u16(v, off + 26) + u16(v, off + 28);
      lista.push({ nome: nome, met: met, dados: new Uint8Array(buf, ini, tam) });
      p += 46 + ln + le + lc;
    }
    return Promise.all(lista.map(function (a) {
      if (a.met === 0) return Promise.resolve(a.dados.slice());
      if (a.met === 8) return stream(a.dados, 'deflate-raw', false);
      return Promise.reject(new Error('compressão desconhecida na planilha'));
    })).then(function (bs) { return lista.map(function (a, i) { return { nome: a.nome, bytes: bs[i] }; }); });
  }
  var CRC = null;
  function crc32(u8) {
    if (!CRC) { CRC = new Uint32Array(256); for (var n = 0; n < 256; n++) { var c = n; for (var k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; CRC[n] = c >>> 0; } }
    var r = 0xFFFFFFFF; for (var i = 0; i < u8.length; i++) r = CRC[(r ^ u8[i]) & 0xFF] ^ (r >>> 8);
    return (r ^ 0xFFFFFFFF) >>> 0;
  }
  function gravarZip(arqs) {   // [{ nome, bytes }] -> Uint8Array (deflate)
    return Promise.all(arqs.map(function (a) { return stream(a.bytes, 'deflate-raw', true); })).then(function (comp) {
      var enc = new TextEncoder(), partes = [], central = [], off = 0, d = new Date();
      var hora = (d.getHours() << 11) | (d.getMinutes() << 5) | (d.getSeconds() >> 1), dia = ((d.getFullYear() - 1980) << 9) | ((d.getMonth() + 1) << 5) | d.getDate();
      arqs.forEach(function (a, i) {
        var nm = enc.encode(a.nome), cz = comp[i], crc = crc32(a.bytes), lh = new DataView(new ArrayBuffer(30)), ch = new DataView(new ArrayBuffer(46));
        lh.setUint32(0, 0x04034b50, true); lh.setUint16(4, 20, true); lh.setUint16(8, 8, true); lh.setUint16(10, hora, true); lh.setUint16(12, dia, true);
        lh.setUint32(14, crc, true); lh.setUint32(18, cz.length, true); lh.setUint32(22, a.bytes.length, true); lh.setUint16(26, nm.length, true);
        partes.push(new Uint8Array(lh.buffer), nm, cz);
        ch.setUint32(0, 0x02014b50, true); ch.setUint16(4, 20, true); ch.setUint16(6, 20, true); ch.setUint16(10, 8, true); ch.setUint16(12, hora, true); ch.setUint16(14, dia, true);
        ch.setUint32(16, crc, true); ch.setUint32(20, cz.length, true); ch.setUint32(24, a.bytes.length, true); ch.setUint16(28, nm.length, true); ch.setUint32(42, off, true);
        central.push(new Uint8Array(ch.buffer), nm);
        off += 30 + nm.length + cz.length;
      });
      var tc = central.reduce(function (s, x) { return s + x.length; }, 0), end = new DataView(new ArrayBuffer(22));
      end.setUint32(0, 0x06054b50, true); end.setUint16(8, arqs.length, true); end.setUint16(10, arqs.length, true); end.setUint32(12, tc, true); end.setUint32(16, off, true);
      var tudo = partes.concat(central, [new Uint8Array(end.buffer)]), tot = tudo.reduce(function (s, x) { return s + x.length; }, 0), out = new Uint8Array(tot), q = 0;
      tudo.forEach(function (x) { out.set(x, q); q += x.length; });
      return out;
    });
  }
  // ---------------------------------------------------------------- células no XML (texto)
  function desesc(s) { return String(s).replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&#(\d+);/g, function (m, n) { return String.fromCharCode(+n); }).replace(/&amp;/g, '&'); }
  function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'); }
  function achaCel(xml, ref) { var re = new RegExp('<c r="' + ref + '"(?: [^>]*")?(?:/>|>[\\s\\S]*?</c>)'), m = re.exec(xml); return m ? { ini: m.index, fim: m.index + m[0].length, txt: m[0] } : null; }
  function cabec(txt) { return txt.slice(0, txt.indexOf('>') + 1); }
  // valor guardado na célula: número, texto (compartilhado, inline ou de fórmula) ou null; e se tem fórmula
  function valor(xml, ref, ss) {
    var c = achaCel(xml, ref); if (!c) return { v: null, f: false, existe: false };
    var cab = cabec(c.txt), t = (/ t="([^"]+)"/.exec(cab) || [])[1], vm = /<v>([^<]*)<\/v>/.exec(c.txt), fm = /<f[^>]*>([^<]*)<\/f>|<f[^>]*\/>/.exec(c.txt), v = null;
    if (t === 's') v = vm ? ss[+vm[1]] : null;
    else if (t === 'inlineStr') v = desesc((c.txt.match(/<t[^>]*>([^<]*)<\/t>/g) || []).map(function (x) { return x.replace(/<[^>]+>/g, ''); }).join(''));
    else if (t === 'str' || t === 'e') v = vm ? desesc(vm[1]) : null;
    else if (t === 'b') v = vm ? vm[1] === '1' : null;
    else v = vm && vm[1] !== '' ? Number(vm[1]) : null;
    return { v: v, f: !!fm, ftxt: fm && fm[1] != null ? desesc(fm[1]) : null, existe: true, cab: cab };
  }
  function poe(xml, ref, v, formula) {
    var c = achaCel(xml, ref); if (!c) throw new Error('célula ' + ref + ' não existe no modelo');
    var s = (/ s="\d+"/.exec(cabec(c.txt)) || [''])[0], novo;
    if (formula != null) novo = '<c r="' + ref + '"' + s + '><f>' + esc(formula) + '</f></c>';
    else if (typeof v === 'string') novo = '<c r="' + ref + '"' + s + ' t="inlineStr"><is><t xml:space="preserve">' + esc(v) + '</t></is></c>';
    else novo = '<c r="' + ref + '"' + s + '><v>' + String(Number(v)) + '</v></c>';
    return xml.slice(0, c.ini) + novo + xml.slice(c.fim);
  }
  function celulasDaLinha(xml, r) {   // [{ col, ref }] na ordem do arquivo
    var re = new RegExp('<c r="([A-Z]+)' + r + '"', 'g'), m, out = [];
    while ((m = re.exec(xml))) out.push({ col: m[1], ref: m[1] + r });
    return out;
  }
  // v420 (F4): mexer em linhas de uma aba (memórias do P09 e do P14A), no padrão da equipe
  function escRe(t) { return String(t).replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); }
  function linhaTxt(xml, r) { var m = new RegExp('<row\\b[^>]*?\\sr="' + r + '"[^>]*?(?:/>|>[\\s\\S]*?</row>)').exec(xml); return m ? { ini: m.index, fim: m.index + m[0].length, txt: m[0] } : null; }
  function clonaLinha(txt, para) {   // a linha-modelo vira uma linha vazia, com o mesmo estilo (bordas) e altura
    if (!txt) return '<row r="' + para + '"/>';
    var cab0 = /^<row [^>]*?\/?>/.exec(txt)[0], h = cab0.replace(/ r="\d+"/, ' r="' + para + '"').replace(/ hidden="1"/, '');
    if (/\/>$/.test(cab0)) return h;
    var cs = (txt.match(/<c r="[A-Z]+\d+"[^>]*?(?:\/>|>[\s\S]*?<\/c>)/g) || []).map(function (c) { var col = /<c r="([A-Z]+)/.exec(c)[1], st = (/ s="\d+"/.exec(cabec(c)) || [''])[0]; return '<c r="' + col + para + '"' + st + '/>'; });
    return h + cs.join('') + '</row>';
  }
  function linhaOculta(xml, r, sim) {
    var l = linhaTxt(xml, r); if (!l) return xml;
    var cab0 = /^<row [^>]*?\/?>/.exec(l.txt)[0], h = cab0.replace(/ hidden="1"/, '');
    if (sim) h = h.replace(/(\sr="\d+")/, '$1 hidden="1"');   // o número da linha fica em primeiro, como o Excel grava
    return xml.slice(0, l.ini) + h + l.txt.slice(cab0.length) + xml.slice(l.fim);
  }
  function limpaCel(xml, ref) { var c = achaCel(xml, ref); if (!c) return xml; var st = (/ s="\d+"/.exec(cabec(c.txt)) || [''])[0]; return xml.slice(0, c.ini) + '<c r="' + ref + '"' + st + '/>' + xml.slice(c.fim); }
  function estiloDe(xml, ref) { var c = achaCel(xml, ref); return c ? (/ s="(\d+)"/.exec(cabec(c.txt)) || [])[1] || null : null; }
  function poeEstilo(xml, ref, st) { var c = achaCel(xml, ref); if (!c || st == null) return xml; var t = c.txt.replace(/^<c r="[A-Z]+\d+"( s="\d+")?/, '<c r="' + ref + '" s="' + st + '"'); return xml.slice(0, c.ini) + t + xml.slice(c.fim); }
  // fórmula com o valor já guardado (t="n" ou "str"): o Excel recalcula ao abrir, e a conferência do site lê o número certo
  function poeFv(xml, ref, f, v) {
    var c = achaCel(xml, ref); if (!c) throw new Error('célula ' + ref + ' não existe no modelo');
    var st = (/ s="\d+"/.exec(cabec(c.txt)) || [''])[0], tx0 = typeof v === 'string';
    return xml.slice(0, c.ini) + '<c r="' + ref + '"' + st + (tx0 ? ' t="str"' : ' t="n"') + '><f>' + esc(f) + '</f><v>' + (tx0 ? esc(v) : String(Number(v))) + '</v></c>' + xml.slice(c.fim);
  }
  // as referências de linha numa fórmula andam k linhas a partir de "at" (só as da aba "aba": sem nome de aba quando "mesma")
  function moveF(f, at, k, aba, mesma) {
    var ult = null, fimUlt = -1;   // 1E5 é número, não a célula E5
    return String(f).replace(/("(?:[^"]|"")*"|\d+(?:\.\d+)?[Ee][+-]?\d+)|((?:'(?:[^']|'')+'|[A-Za-z_][A-Za-z0-9_.]*)!)?(\$?)([A-Z]{1,3})(\$?)(\d+)(?![\d(A-Za-z_!])/g, function (m0, str, pre, d1, col, d2, lin, pos, tudo) {
      if (str) return m0;
      var nome = pre ? pre.slice(0, -1).replace(/^'|'$/g, '').replace(/''/g, "'") : (tudo.charAt(pos - 1) === ':' && fimUlt === pos - 1 ? ult : null);
      ult = nome; fimUlt = pos + m0.length;
      if (nome ? desesc(nome) !== aba : !mesma) return m0;
      var n = Number(lin); return (pre || '') + d1 + col + d2 + (n >= at ? n + k : n);
    });
  }
  function moveRef(ref, at, k) { return ref.replace(/([A-Z]+)(\d+)/g, function (m0, c, n) { n = Number(n); return c + (n >= at ? n + k : n); }); }
  // v442: a fórmula compartilhada (o Excel guarda só a primeira e "as outras são iguais") vira fórmula escrita em cada célula: dá para trocar ou
  // tirar uma sem quebrar as vizinhas
  function andaF(f, dl, dc) {
    var col1 = function (d, c) { return d + (d ? c : colLetra(colNum(c) + dc)); }, lin1 = function (d, l) { return d + (d ? l : Number(l) + dl); };
    return String(f).replace(/"(?:[^"]|"")*"|'(?:[^']|'')+'!|[A-Za-zÀ-ú_][\wÀ-ú.]*!|[A-Za-z_][A-Za-z0-9_.]*\(|(\$?)([A-Z]{1,3}):(\$?)([A-Z]{1,3})(?![\w(.!])|(\$?)(\d{1,7}):(\$?)(\d{1,7})(?![\w(.!])|\d+(?:\.\d+)?[Ee][+-]?\d+|(\$?)([A-Z]{1,3})(\$?)(\d{1,7})(?![\w(.!])|[A-Za-zÀ-ú_][\wÀ-ú.]*/g, function (m0, a1, a2, a3, a4, b1, b2, b3, b4, d1, col, d2, lin) {
      if (a2) return col1(a1, a2) + ':' + col1(a3, a4);   // coluna inteira (B:B)
      if (b2) return lin1(b1, b2) + ':' + lin1(b3, b4);   // linha inteira (5:5)
      return col ? col1(d1, col) + lin1(d2, lin) : m0;
    });
  }
  function semCompart(xml) {
    if (xml.indexOf('t="shared"') < 0) return xml;
    var me = {}, re = /<c r="([A-Z]+)(\d+)"[^>]*><f([^>]*)>([^<]+)<\/f>/g, m;
    while ((m = re.exec(xml))) { var si = / t="shared"/.test(m[3]) && / si="(\d+)"/.exec(m[3]); if (si) me[si[1]] = { c: colNum(m[1]), l: Number(m[2]), f: desesc(m[4]) }; }
    return xml.replace(/(<c r="([A-Z]+)(\d+)"[^>]*>)<f([^>]*?)(?:\/>|>([^<]*)<\/f>)/g, function (m0, cab, col, lin, at, f) {
      var s = / t="shared"/.test(at) && / si="(\d+)"/.exec(at); if (!s) return m0;
      if (f) return cab + '<f>' + f + '</f>';
      var o = me[s[1]]; return o ? cab + '<f>' + esc(andaF(o.f, Number(lin) - o.l, colNum(col) - o.c)) + '</f>' : m0;
    });
  }
  // o que uma fórmula olha: [{ aba, c0, l0, c1, l1 }] (células, colunas e linhas inteiras)
  function olhaF(f, aba) {
    var out = [], ABA = "(?:('(?:[^']|'')+'|[A-Za-zÀ-ú_][\\wÀ-ú.]*)!)?", FIM = '(?![\\w(!])', m;
    var re = new RegExp('"(?:[^"]|"")*"|' + ABA + '(?:\\$?([A-Z]{1,3})\\$?(\\d{1,7})(?::\\$?([A-Z]{1,3})\\$?(\\d{1,7}))?' + FIM + '|\\$?([A-Z]{1,3}):\\$?([A-Z]{1,3})' + FIM + '|\\$?(\\d{1,7}):\\$?(\\d{1,7})' + FIM + ')', 'g');
    while ((m = re.exec(String(f)))) if (m[2] || m[6] || m[8]) {
      var a = m[1] ? m[1].replace(/^'|'$/g, '').replace(/''/g, "'") : aba, c0 = m[2] ? colNum(m[2]) : m[6] ? colNum(m[6]) : 1, l0 = m[2] ? Number(m[3]) : m[6] ? 1 : Number(m[8]);
      var c1 = m[2] ? (m[4] ? colNum(m[4]) : c0) : m[6] ? colNum(m[7]) : 16384, l1 = m[2] ? (m[5] ? Number(m[5]) : l0) : m[6] ? 1048576 : Number(m[9]);
      out.push({ aba: a, c0: Math.min(c0, c1), l0: Math.min(l0, l1), c1: Math.max(c0, c1), l1: Math.max(l0, l1) });
    }
    return out;
  }
  var CONTA = /^[\d\s.+\-*\/()]+$/;   // uma conta só com números, sem olhar outra célula
  function insereLinhas(xml, at, modelos, aba) {   // põe modelos.length linhas novas na posição "at" (as de baixo descem)
    var k = modelos.length; if (!k) return xml;
    var novas = modelos.map(function (r, i) { var l = linhaTxt(xml, r); return clonaLinha(l && l.txt, at + i); }).join('');
    xml = xml.replace(/<row\b([^>]*?)\sr="(\d+)"([^>]*?)(\/>|>([\s\S]*?)<\/row>)/g, function (m0, a0, r, at0, fim, miolo) {
      r = Number(r); if (r < at) return m0;
      var n2 = r + k;
      return '<row' + a0 + ' r="' + n2 + '"' + at0 + (miolo == null ? '/>' : '>' + miolo.replace(new RegExp('<c r="([A-Z]+)' + r + '"', 'g'), '<c r="$1' + n2 + '"') + '</row>');
    });
    xml = xml.replace(/<f([^>]*)>([^<]*)<\/f>/g, function (m0, at0, f) { return '<f' + at0.replace(/ ref="([^"]+)"/, function (x, rf) { return ' ref="' + moveRef(rf, at, k) + '"'; }) + '>' + moveF(f, at, k, aba, true) + '</f>'; });
    xml = xml.replace(/<mergeCell ref="([^"]+)"\/>/g, function (m0, rf) { return '<mergeCell ref="' + moveRef(rf, at, k) + '"/>'; });
    xml = xml.replace(/<dimension ref="([^"]+)"\/>/, function (m0, rf) { return '<dimension ref="' + moveRef(rf, at, k) + '"/>'; });
    xml = xml.replace(/ sqref="([^"]+)"/g, function (m0, rf) { return ' sqref="' + moveRef(rf, at, k) + '"'; });
    xml = xml.replace(/<brk id="(\d+)"/g, function (m0, n) { n = Number(n); return '<brk id="' + (n >= at ? n + k : n) + '"'; });
    var re = /<row\b[^>]*?\sr="(\d+)"/g, mm, pos = -1;
    while ((mm = re.exec(xml))) if (Number(mm[1]) >= at + k) { pos = mm.index; break; }
    if (pos < 0) pos = xml.indexOf('</sheetData>');
    return xml.slice(0, pos) + novas + xml.slice(pos);
  }
  function tiraMescla(xml, test) { return xml.replace(/<mergeCell ref="([^"]+)"\/>/g, function (m0, rf) { return test(rf) ? '' : m0; }); }
  function poeMescla(xml, rf) {
    if (xml.indexOf('<mergeCells') < 0) xml = xml.replace('</sheetData>', '</sheetData><mergeCells count="0"></mergeCells>');
    return xml.replace('</mergeCells>', '<mergeCell ref="' + rf + '"/></mergeCells>');
  }
  function contaMesclas(xml) { var n = (xml.match(/<mergeCell ref=/g) || []).length; return xml.replace(/<mergeCells count="\d+"/, '<mergeCells count="' + n + '"'); }
  function escondeTag(t) { return t.replace(/ state="[^"]*"/, '').replace('<sheet ', '<sheet state="hidden" '); }   // há planilha que grava state="visible": não pode ficar duas vezes
  function colNum(c) { var n = 0; for (var i = 0; i < c.length; i++) n = n * 26 + c.charCodeAt(i) - 64; return n; }
  function colLetra(n) { var s = ''; while (n > 0) { var m = (n - 1) % 26; s = String.fromCharCode(65 + m) + s; n = (n - m - 1) / 26; } return s; }
  // ---------------------------------------------------------------- dinheiro por extenso e o corte de centavos (iguais ao site e à prova)
  var U = ['', 'um', 'dois', 'três', 'quatro', 'cinco', 'seis', 'sete', 'oito', 'nove', 'dez', 'onze', 'doze', 'treze', 'quatorze', 'quinze', 'dezesseis', 'dezessete', 'dezoito', 'dezenove'];
  var D = ['', '', 'vinte', 'trinta', 'quarenta', 'cinquenta', 'sessenta', 'setenta', 'oitenta', 'noventa'];
  var C = ['', 'cento', 'duzentos', 'trezentos', 'quatrocentos', 'quinhentos', 'seiscentos', 'setecentos', 'oitocentos', 'novecentos'];
  function ate999(n) {
    if (n === 100) return 'cem';
    var p = n >= 100 ? [C[Math.floor(n / 100)]] : [], r = n % 100;
    if (r) p.push(r < 20 ? U[r] : D[Math.floor(r / 10)] + (r % 10 ? ' e ' + U[r % 10] : ''));
    return p.join(' e ');
  }
  function extenso(v) {
    var c = Math.round(v * 100), reais = Math.floor(c / 100), cent = c % 100, g = [];
    var mi = Math.floor(reais / 1e6), mil = Math.floor(reais / 1000) % 1000, un = reais % 1000;
    if (mi) g.push(ate999(mi) + (mi === 1 ? ' milhão' : ' milhões'));
    if (mil) g.push((mil === 1 ? '' : ate999(mil) + ' ') + 'mil');
    if (un) g.push(ate999(un));
    var t = g.length ? g[0] : 'zero';
    for (var i = 1; i < g.length; i++) t += (i === g.length - 1 && (un < 100 || un % 100 === 0) ? ' e ' : ', ') + g[i];
    if (mi && !mil && !un) t += ' de';
    t += reais === 1 ? ' real' : ' reais';
    if (cent) t += ' e ' + ate999(cent) + (cent === 1 ? ' centavo' : ' centavos');
    return '(' + t.charAt(0).toUpperCase() + t.slice(1) + ').';
  }
  function p15(x) { return Number(x.toPrecision(15)); }
  var MESES = ['Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho', 'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro'];
  function dBr(s) { var m = /^(\d{4})-(\d{2})-(\d{2})/.exec(s || ''); return m ? m[3] + '/' + m[2] + '/' + m[1] : String(s || ''); }
  function norm(s) { return String(s == null ? '' : s).replace(/\s+/g, ' ').trim(); }

  // ---------------------------------------------------------------- a planilha
  function gerar(arq, med) {
    var td = new TextDecoder(), te = new TextEncoder();
    var pBuf = arq instanceof ArrayBuffer ? Promise.resolve(arq) : typeof arq.arrayBuffer === 'function' ? arq.arrayBuffer()
      : Promise.resolve(arq.buffer.slice(arq.byteOffset, arq.byteOffset + arq.byteLength));
    return pBuf.then(lerZip).then(function (lista) {
      var A = {}; lista.forEach(function (a) { A[a.nome] = a; });
      function tx(n) { return A[n] ? td.decode(A[n].bytes) : null; }
      function poeTx(n, s) { A[n].bytes = te.encode(s); }
      var wbx = tx('xl/workbook.xml'), rels = tx('xl/_rels/workbook.xml.rels');
      if (!wbx || !rels) throw new Error('o arquivo não é uma planilha .xlsx');
      var alvo = {}; (rels.match(/<Relationship [^>]*>/g) || []).forEach(function (r) { var id = (/ Id="([^"]+)"/.exec(r) || [])[1], t = (/ Target="([^"]+)"/.exec(r) || [])[1]; if (id) alvo[id] = t; });
      var ABA = {}, VIS = {}, ORDEM = [];
      (wbx.match(/<sheet [^>]*\/>/g) || []).forEach(function (s) {
        var nome = desesc((/ name="([^"]+)"/.exec(s) || [])[1] || ''), id = (/ r:id="([^"]+)"/.exec(s) || [])[1], t = String(alvo[id] || '').replace(/^\//, '');
        ABA[nome] = /^xl\//.test(t) ? t : 'xl/' + t; VIS[nome] = !/ state="(hidden|veryHidden)"/.test(s); ORDEM.push(nome);
      });
      var ss = [], sst = tx('xl/sharedStrings.xml');
      if (sst) (sst.match(/<si>[\s\S]*?<\/si>/g) || []).forEach(function (si) { ss.push(desesc((si.match(/<t[^>]*>[^<]*<\/t>/g) || []).map(function (x) { return x.replace(/<[^>]+>/g, ''); }).join(''))); });
      ORDEM.forEach(function (nome) { var a = A[ABA[nome]]; if (!a) return; var s0 = tx(ABA[nome]), s1 = semCompart(s0); if (s1 !== s0) poeTx(ABA[nome], s1); });   // v442
      var BOL = 'Boletim nº 01', N = med.n, av = [], trocas = [];
      ['CAPA', BOL, 'CURVA S'].forEach(function (a) { if (!ABA[a] || !A[ABA[a]]) throw new Error('a planilha não tem a aba "' + a + '": escolha a planilha oficial da medição anterior'); });
      var ano = +med.ref.slice(0, 4), mes = +med.ref.slice(5, 7);

      // ---- Capa: confere que o modelo é a anterior
      var cx = tx(ABA.CAPA), a29 = norm(valor(cx, 'A29', ss).v);
      var mNum = /^(\d+)ª/.exec(a29);
      if (!mNum) av.push('A capa do modelo não diz o número da medição (A29 = "' + a29 + '").');
      else if (+mNum[1] !== N - 1) throw new Error('a planilha escolhida é a ' + mNum[1] + 'ª; para a ' + N + 'ª o modelo é a planilha da ' + (N - 1) + 'ª');
      var perAnt = norm(valor(cx, 'A33', ss).v);
      cx = poe(cx, 'A29', N + 'ª MEDIÇÃO PARCIAL'); cx = poe(cx, 'A33', 'PERÍODO: ' + dBr(med.ini) + ' A ' + dBr(med.fim));
      trocas.push('Capa: ' + N + 'ª e período ' + dBr(med.ini) + ' a ' + dBr(med.fim)); poeTx(ABA.CAPA, cx);

      // ---- Boletim
      var x = tx(ABA[BOL]), texto = {}, K = {}, mexidas = 0, linhaDe = {};
      for (var r = 13; r <= 148; r++) texto[r] = norm(valor(x, 'B' + r, ss).v);
      var porTexto = {}; Object.keys(texto).forEach(function (r) { if (texto[r]) (porTexto[texto[r]] = porTexto[texto[r]] || []).push(+r); });
      (med.itens || []).forEach(function (it) {
        var lin = it.l;
        if (texto[lin] !== norm(it.d)) {
          var alt = porTexto[norm(it.d)] || [];
          if (alt.length === 1) lin = alt[0];
          else { if (it.k) av.push('Item "' + norm(it.d).slice(0, 60) + '" (' + it.k + ') não achado no Boletim do modelo: ficou de fora.'); return; }
        }
        K[lin] = Number(it.k) || 0; linhaDe[it.l] = lin;
      });
      var baseL = {}; (med.base || []).forEach(function (b) { baseL[b.l] = b; });
      var difBase = 0, G = {}, semValor = 0, contas = [];
      for (r = 13; r <= 148; r++) { if (['M', 'N'].some(function (c) { var vs = valor(x, c + r, ss); return vs.f && typeof vs.v !== 'number'; })) semValor++; }
      if (semValor) throw new Error('a planilha escolhida está sem os números calculados (acumulado em branco em ' + semValor + ' linhas do Boletim): abra no Excel, salve e escolha de novo');   // v442: senão o executado anterior ficaria o de antes, sem aviso
      for (r = 13; r <= 148; r++) {
        var vi = valor(x, 'I' + r, ss), vj = valor(x, 'J' + r, ss), vm = valor(x, 'M' + r, ss), vn = valor(x, 'N' + r, ss), vk = valor(x, 'K' + r, ss);
        G[r] = valor(x, 'G' + r, ss).v;
        // v442: o anterior escrito como conta (=7.7132+0.9672) é digitado, não é fórmula do modelo: vira o acumulado da anterior
        var iConta = vi.f && CONTA.test(vi.ftxt || ''), jConta = vj.f && CONTA.test(vj.ftxt || '');
        if (vi.f && !iConta) av.push('Boletim: o executado anterior da linha ' + r + ' é uma fórmula que olha outra célula (' + vi.ftxt + '); ficou como estava, confira.');
        if (iConta && typeof vm.v === 'number' && Math.abs((vi.v || 0) - vm.v) > 1e-9) contas.push('I' + r);
        if (vi.existe && (!vi.f || iConta) && typeof vm.v === 'number' && (iConta || typeof vi.v !== 'number' || Math.abs(vi.v - vm.v) > 1e-9)) { x = poe(x, 'I' + r, vm.v); mexidas++; }
        if (vj.existe && (!vj.f || jConta) && typeof vn.v === 'number' && (typeof vj.v !== 'number' || Math.abs(vj.v - vn.v) > 1e-6)) { x = poe(x, 'J' + r, vn.v); mexidas++; }
        var b = baseL[r];
        if (b && typeof vn.v === 'number' && Math.abs((b.n || 0) - vn.v) > 0.01) difBase++;
        if (vk.existe) { var kk = K[r] || 0; if (vk.f && CONTA.test(vk.ftxt || '') && typeof vk.v === 'number' && kk && Math.abs(vk.v - kk) < 1e-9) x = poeFv(x, 'K' + r, vk.ftxt, kk);   // v442: a conta da equipe (=436.7*2) que dá a quantidade do mês fica
          else if (vk.f || typeof vk.v !== 'number' || Math.abs(vk.v - kk) > 1e-12) { x = poe(x, 'K' + r, kk); mexidas++; } }
      }
      var difQ = []; (med.base || []).forEach(function (b) { var v9 = b.l >= 13 && b.l <= 148 && typeof b.m === 'number' ? valor(x, 'I' + b.l, ss) : null; if (v9 && v9.existe && !v9.f && Math.abs((Number(v9.v) || 0) - b.m) > 1e-4) difQ.push('linha ' + b.l + ' (planilha ' + (Number(v9.v) || 0) + ', site ' + b.m + ')'); });
      if (med.baseSite && (difQ.length || difBase)) throw new Error('a planilha escolhida não é a da ' + (N - 1) + 'ª de agora (' + (difQ.length || difBase) + ' item(ns) com o acumulado diferente do site): monte a da ' + (N - 1) + 'ª de novo, abra no Excel, salve e escolha aqui');   // v451: com a anterior ainda aberta, o modelo guardado pode ter ficado velho
      if (difQ.length) av.push('Quantidade anterior diferente entre a planilha e o acumulado da ' + (N - 1) + 'ª no site: ' + difQ.slice(0, 6).join('; ') + (difQ.length > 6 ? ' e mais ' + (difQ.length - 6) : '') + '; valeu a da planilha.');   // v442
      if (contas.length) trocas.push('Boletim: ' + contas.length + ' item(ns) com o executado anterior escrito como conta receberam o acumulado da ' + (N - 1) + 'ª (' + contas.join(', ') + ')');
      if (difBase) av.push(difBase + ' item(ns) com o acumulado da ' + (N - 1) + 'ª diferente entre a planilha e o site: valeu o da planilha (executado anterior).');
      // centavos cortados: a fórmula do valor (coluna L) usa TRUNC
      var mestre = {}, re = /<f t="shared" ref="[^"]+" si="(\d+)">([^<]+)<\/f>/g, mm;
      while ((mm = re.exec(x))) mestre[mm[1]] = /TRUNC/.test(mm[2]);
      function trunca(r) {
        var c = achaCel(x, 'L' + r); if (!c) return null;
        var f = /<f[^>]*>([^<]+)<\/f>/.exec(c.txt), sh = /<f[^>]*t="shared"[^>]*si="(\d+)"/.exec(c.txt);
        if (f) return /TRUNC/.test(f[1]);
        if (sh) return !!mestre[sh[1]];
        return null;
      }
      var total = 0;
      for (r = 13; r <= 148; r++) {
        var t = trunca(r), g = G[r], k = K[r] || 0;
        if (t == null || typeof g !== 'number' || !k) continue;
        total += t ? Math.trunc(p15(p15(g * k) * 100)) / 100 : g * k;
      }
      var total2 = Math.floor(p15(total) * 100 + 0.5) / 100;
      if (med.total != null && Math.abs(total2 - med.total) > 0.005) av.push('O total pela planilha (' + total2.toFixed(2) + ') difere do total do site (' + Number(med.total).toFixed(2) + ').');
      // v447: o TOTAL GERAL do anterior e do acumulado pulava a linha do estorno (=SUM(J13:J57)+SUM(J59:J148)); da 50ª em diante a equipe soma tudo
      // (=SUM(J13:J148)), como o acumulado do site. Só troca quando a única linha pulada é a do ESTORNO
      ['J', 'N'].forEach(function (c) {
        var vt = valor(x, c + '149', ss), mt = new RegExp('^SUM\\(' + c + '13:' + c + '(\\d+)\\)\\+SUM\\(' + c + '(\\d+):' + c + '148\\)$').exec(String(vt.ftxt || '').replace(/[\s$]/g, ''));
        if (!mt || +mt[2] !== +mt[1] + 2 || !/^ESTORNO/i.test(texto[+mt[1] + 1] || '')) return;
        var le = +mt[1] + 1, so = 0; for (var q = 13; q <= 148; q++) { var vq = valor(x, 'J' + q, ss).v; so += typeof vq === 'number' ? vq : 0; }
        x = c === 'J' ? poeFv(x, 'J149', 'SUM(J13:J148)', so) : poe(x, 'N149', null, 'SUM(N13:N148)'); mexidas++;
        if (c === 'J') trocas.push('Boletim: o TOTAL GERAL do anterior e do acumulado passa a somar o estorno da linha ' + le + ' (R$ ' + Number(valor(x, 'J' + le, ss).v || 0).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + '), como a equipe faz da 50ª em diante');
      });
      x = poe(x, 'F150', extenso(total2)); mexidas++;
      poeTx(ABA[BOL], x);
      trocas.push('Boletim: executado anterior da ' + (N - 1) + 'ª, quantidades do mês e o valor por extenso (' + mexidas + ' células)');

      // ---- v437: células velhas do modelo (passavam da 34ª para a 35ª, e assim por diante)
      (function () {
        var velhas = [], cts = med.cts || {}, xb = tx(ABA[BOL]), mudouB = false, CAPA_N = N + 'ª MEDIÇÃO PARCIAL', CAPA_P = 'PERÍODO: ' + dBr(med.ini) + ' A ' + dBr(med.fim);
        var diz = function (aba, ref, oque) { velhas.push({ aba: aba, ref: ref, oque: oque }); };
        // o rodapé das memórias e do Resumo: o número e o período passam a puxar a capa
        ORDEM.forEach(function (nome) {
          if (!/^(RESUMO|Produto)\b/i.test(nome) || !A[ABA[nome]]) return;
          var xm = tx(ABA[nome]), x0 = xm;
          var a = valor(xm, 'A29', ss), b = valor(xm, 'A33', ss);
          if (nome === 'RESUMO') {   // v442: ali a A29 é o número do item (a equipe corrigiu para 11 na 47ª); o texto da medição entrou por engano
            if (typeof a.v !== 'string' || !/MEDIÇÃO PARCIAL/i.test(a.v)) return;
            var acha = function (r9, passo) { for (r9 += passo; r9 > 12 && r9 < 80; r9 += passo) { var v9 = valor(xm, 'A' + r9, ss).v; if (/^\d+$/.test(norm(v9))) return v9; } return null; }, an9 = acha(29, -1), de9 = acha(29, 1);
            if (an9 != null && Number(de9) === Number(an9) + 2) { poeTx(ABA[nome], poe(xm, 'A29', typeof an9 === 'string' ? String(Number(an9) + 1) : Number(an9) + 1)); diz(nome, 'A29', 'número do item: ' + (Number(an9) + 1)); }
            else av.push('RESUMO: a célula A29 tem "' + norm(a.v) + '" no lugar do número do item; corrija à mão.');
            return;
          }
          if (!a.f && typeof a.v === 'string' && /^\s*\d+ª MEDIÇÃO PARCIAL\s*$/i.test(a.v) && norm(a.v) !== CAPA_N) { xm = poeFv(xm, 'A29', 'CAPA!A29', CAPA_N); diz(nome, 'A29', 'número da medição'); }
          if (!b.f && typeof b.v === 'string' && /^\s*PER[IÍ]ODO: ?\d\d\/\d\d\/\d{4} A \d\d\/\d\d\/\d{4}\s*$/i.test(b.v) && norm(b.v) !== CAPA_P) { xm = poeFv(xm, 'A33', 'CAPA!A33', CAPA_P); diz(nome, 'A33', 'período'); }
          // contrato de construtora com o ano errado (as memórias do P09 e do P14A guardam o histórico: ficam como estão)
          if (/^Produto/i.test(nome) && !/^Produto (9|14-A)$/i.test(nome)) for (var r = 12; r <= 40; r++) celulasDaLinha(xm, r).forEach(function (c) {
            var v = valor(xm, c.ref, ss), m = /^\s*(\d{3})\/20\d\d\s*$/.exec(String(v.v == null ? '' : v.v));
            if (!m || v.f || !cts[m[1]] || m[1] === '393' || norm(v.v) === cts[m[1]]) return;
            xm = poe(xm, c.ref, cts[m[1]]); diz(nome, c.ref, 'contrato ' + norm(v.v) + ' → ' + cts[m[1]]);
          });
          if (xm !== x0) poeTx(ABA[nome], xm);
        });
        // contrato escrito à mão numa linha em que a medição já puxa outra memória (o 08A dizia 517/2018 e puxava a medição do 558): puxa os dois
        ORDEM.forEach(function (nome) {
          if (!/^Produto/i.test(nome) || !A[ABA[nome]]) return;
          var xm = tx(ABA[nome]), x0 = xm;
          for (var r = 12; r <= 40; r++) {
            var vc = valor(xm, 'C' + r, ss), vd = valor(xm, 'D' + r, ss), m = vd.f && /^'?(Produto [^'!]+)'?!\$?D\$?(\d+)$/.exec(vd.ftxt || '');
            if (!m || vc.f || !/^\s*\d{3}\/20\d\d\s*$/.test(String(vc.v == null ? '' : vc.v)) || !ABA[m[1]] || !A[ABA[m[1]]]) continue;
            var o = valor(tx(ABA[m[1]]), 'C' + m[2], ss).v;
            if (!/^\s*\d{3}\/20\d\d\s*$/.test(String(o == null ? '' : o)) || norm(o) === norm(vc.v)) continue;
            xm = poeFv(xm, 'C' + r, "'" + m[1] + "'!C" + m[2], norm(o)); diz(nome, 'C' + r, 'contrato ' + norm(vc.v) + ' → ' + norm(o));
          }
          // o pé da memória: acumulado e anterior têm de olhar a mesma linha do Boletim (o 08A somava a etapa antiga e dizia 10.480,8 km no mês)
          var ac = null, an = null, me = null;
          for (r = 12; r <= 49; r++) { var f = norm(valor(xm, 'F' + r, ss).v).toUpperCase(); if (/^MEDIDO ACUMULADO/.test(f)) ac = r; else if (/^MEDIDO ANTERIOR/.test(f)) an = r; else if (/^A MEDIR NESTA MEDI/.test(f)) me = r; }
          if (ac && an && me) {
            var ga = valor(xm, 'G' + ac, ss), gn = valor(xm, 'G' + an, ss), ra = /^'?Boletim nº 01'?!\$?M\$?(\d+)$/.exec(ga.ftxt || ''), rn = /^'?Boletim nº 01'?!\$?I\$?(\d+)$/.exec(gn.ftxt || '');
            var cod = function (t) { var m9 = /PRODUTO\s*0*([0-9]+[A-Z]?)/i.exec(String(t || '')); return m9 ? m9[1].toUpperCase() : null; };
            if (ra && rn && ra[1] !== rn[1]) {
              var kA = K[ra[1]] || 0, kN = K[rn[1]] || 0, cA = cod(texto[ra[1]]), cN = cod(texto[rn[1]]);
              var num = function (cel) { var v9 = valor(xb, cel, ss).v; return typeof v9 === 'number' ? v9 : 0; };
              if (cA && cA === cN && kN > 0 && !kA) { xm = poeFv(xm, 'G' + ac, "'Boletim nº 01'!M" + rn[1], p15(num('I' + rn[1]) + kN)); diz(nome, 'G' + ac, 'acumulado na linha ' + rn[1] + ' do Boletim'); }
              else if (cA && cA === cN && kA > 0 && !kN) { xm = poeFv(xm, 'G' + an, "'Boletim nº 01'!I" + ra[1], num('I' + ra[1])); diz(nome, 'G' + an, 'anterior na linha ' + ra[1] + ' do Boletim'); }
              else if (kA || kN) av.push(nome + ': o acumulado olha a linha ' + ra[1] + ' do Boletim e o anterior a linha ' + rn[1] + '; confira a memória à mão.');
            }
            // a quantidade ajustada à mão no mês passado ficou escrita no pé: volta a ser a conta
            var fr = norm(valor(xm, 'F' + me, ss).v), limpo = fr.replace(/ \((?:ajustada à mão|levantado no mês);[^)]*\)$/, '');
            if (limpo !== fr) { xm = poe(xm, 'F' + me, limpo); xm = poe(xm, 'G' + me, null, 'G' + ac + '-G' + an); diz(nome, 'G' + me, 'a medir volta a ser a conta'); }
          }
          if (xm !== x0) poeTx(ABA[nome], xm);
        });
        // o cabeçalho do Boletim: contratada (coluna escondida) e o fim do contrato, pela ficha do 393
        var c4 = valor(xb, 'C4', ss); if (!c4.f && /MAIA MELO/i.test(String(c4.v || ''))) { xb = poe(xb, 'C4', 'CONTRATADA: CONSÓRCIO MAGNA/ENECON.'); mudouB = true; diz(BOL, 'C4', 'contratada'); }
        var n6 = valor(xb, 'N6', ss), mp = !n6.f && /^(\s*Per[ií]odo do contrato: ?\d\d\/\d\d\/\d{4} a )(\d\d)\/(\d\d)\/(\d{4})\s*$/i.exec(String(n6.v || ''));
        if (mp && /^\d{4}-\d\d-\d\d$/.test(med.fimContrato || '') && med.fimContrato > mp[4] + '-' + mp[3] + '-' + mp[2]) { xb = poe(xb, 'N6', mp[1] + dBr(med.fimContrato)); mudouB = true; diz(BOL, 'N6', 'fim do contrato: ' + dBr(med.fimContrato)); }
        else if (mp && mp[4] + '-' + mp[3] + '-' + mp[2] < String(med.ini || '')) av.push('Boletim: o período do contrato termina em ' + mp[2] + '/' + mp[3] + '/' + mp[4] + ', antes deste mês; confira a ficha do 393.');
        if (mudouB) poeTx(ABA[BOL], xb);
        // o #REF! do Resumo (fora da área impressa): a mesma coluna das linhas de baixo
        if (ABA.RESUMO && A[ABA.RESUMO]) {
          var xr = tx(ABA.RESUMO), l13 = valor(xr, 'L13', ss), l14 = valor(xr, 'L14', ss);
          if (l13.f && /#REF!/.test(l13.ftxt || '') && /^'?Boletim nº 01'?!Q14$/.test(l14.ftxt || '')) { xr = poe(xr, 'L13', null, "'Boletim nº 01'!Q13"); poeTx(ABA.RESUMO, xr); diz('RESUMO', 'L13', '#REF!'); }
        }
        if (velhas.length) {
          var porAba = {}; velhas.forEach(function (v) { (porAba[v.aba] = porAba[v.aba] || []).push(v.ref + ' (' + v.oque + ')'); });
          trocas.push('Células velhas do modelo corrigidas: ' + velhas.length + '. ' + Object.keys(porAba).map(function (k) { return k + ': ' + porAba[k].join(', '); }).join(' · '));
        }
      })();

      // ---- v447: a memória do P06 punha o trecho inteiro do 709 (km 308,40 a 1.006,90 = 698,50 km, com a parte sem pavimento) e dizia 713,72 km no mês;
      // o Boletim mede só o pavimentado, o mesmo do P05A (451,92). As linhas passam a ser os trechos do P05A, e só quando a soma bate com o medido
      (function () {
        var P6 = 'Produto 6', P5 = 'Produto 5A'; if (!ABA[P6] || !A[ABA[P6]] || !ABA[P5] || !A[ABA[P5]]) return;
        var rs = Object.keys(texto).map(Number).filter(function (r) { return /^PRODUTO\s*0?6(?!\d)/i.test(texto[r]); }), k6 = p15(rs.reduce(function (a, r) { return a + (K[r] || 0); }, 0));
        if (!k6) return;
        var br = function (v) { return Number(v).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 }); };
        var xm = tx(ABA[P6]), x5 = tx(ABA[P5]), nu = function (ref) { var v = valor(xm, ref, ss).v; return typeof v === 'number' ? v : null; };
        var soma = 0, q; for (q = 19; q <= 27; q++) soma += nu('H' + q) || 0;
        soma = p15(soma);
        if (Math.abs(soma - k6) < 0.005) return;   // já fecha
        var c19 = norm(valor(xm, 'C19', ss).v), c20 = norm(valor(xm, 'C20', ss).v);
        var livre = [21, 22].every(function (r) { return ['A', 'C', 'D', 'E', 'F', 'G', 'H'].every(function (c) { var v = valor(xm, c + r, ss); return v.existe && !v.f && (v.v == null || !String(v.v).trim()); }); });
        var tr = []; for (q = 19; q <= 23; q++) { var t5 = /^km\s*([\d.,]+)\s*-\s*km\s*([\d.,]+)/i.exec(norm(valor(x5, 'E' + q, ss).v)); if (t5) tr.push([t5[1], t5[2]].map(function (t) { return Number(t.replace(/\./g, '').replace(',', '.')); })); }
        tr.sort(function (a, b) { return a[0] - b[0]; });
        var e19 = nu('E19'), f19 = nu('F19'), e20 = nu('E20'), f20 = nu('F20'), novo = p15(tr.reduce(function (a, t) { return a + t[1] - t[0]; }, 0) + ((f20 || 0) - (e20 || 0)));
        // só mexe na memória que conhece: 709 na 19, 731 na 20, duas linhas livres embaixo e três trechos do P05A dentro do trecho do 709
        if (!/^709\//.test(c19) || !/^731\//.test(c20) || !livre || tr.length !== 3 || e19 == null || f19 == null || e20 == null || f20 == null || tr[0][0] < e19 - 0.005 || tr[2][1] > f19 + 0.005 || Math.abs(novo - k6) > 0.005) {
          av.push(P6 + ': a memória soma ' + br(soma) + ' km e o Boletim mede ' + br(k6) + '; não reconheci os trechos para acertar, confira à mão.'); return;
        }
        var d20 = valor(xm, 'D20', ss), a19 = String(valor(xm, 'A19', ss).v || ''), a20 = String(valor(xm, 'A20', ss).v || ''), g19 = String(valor(xm, 'G19', ss).v || ''), d19 = String(valor(xm, 'D19', ss).v || ''), d5 = valor(x5, 'D24', ss).v;
        [21, 22].forEach(function (r) { ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H'].forEach(function (c) { xm = poeEstilo(xm, c + r, estiloDe(xm, c + '19')); }); });
        // a 731 desce para a linha 22
        xm = poe(xm, 'A22', a20); xm = poe(xm, 'C22', c20); xm = d20.f ? poeFv(xm, 'D22', d20.ftxt, String(d5 != null ? d5 : d20.v || '')) : poe(xm, 'D22', String(d20.v || ''));
        xm = poe(xm, 'E22', e20); xm = poe(xm, 'F22', f20); xm = poe(xm, 'G22', g19); xm = poeFv(xm, 'H22', 'F22-E22', p15(f20 - e20));
        tr.forEach(function (t, i) {
          var r = 19 + i;
          if (i) { xm = poe(xm, 'A' + r, a19); xm = poe(xm, 'C' + r, c19); xm = poe(xm, 'D' + r, d19); xm = poe(xm, 'G' + r, g19); }
          xm = poe(xm, 'E' + r, t[0]); xm = poe(xm, 'F' + r, t[1]); xm = poeFv(xm, 'H' + r, 'F' + r + '-E' + r, p15(t[1] - t[0]));
        });
        poeTx(ABA[P6], xm);
        trocas.push(P6 + ': a memória somava ' + br(soma) + ' km (o trecho inteiro do 709, com a parte sem pavimento); agora traz os trechos pavimentados do Produto 5A e fecha com o Boletim (' + br(k6) + ' km)');
      })();

      // ---- v465 (v466: e no P08A e no P08B, onde o P08A já traz os dois sentidos): contrato novo no P05A ou no P05B: os km confirmados ganham uma linha na memória (nas livres, que a soma da aba já pega).
      // As que o site escreveu antes (a planilha da anterior é o modelo) saem e as de agora entram de novo: não duplica nem sobra. As linhas que o site escreveu não passam pela troca do número da medição logo abaixo
      var k5Lin = {};
      var K5A = { A: ['Produto 5A', [25, 26, 27, 28, 29], 'H30'], B: ['Produto 5B', [21, 22, 23, 24, 25, 26, 27], 'H28'], C: ['Produto 8A', [24, 25, 26, 27, 28], 'H30'], D: ['Produto 8B', [21, 22, 23, 24, 25, 26, 27], 'H28'] };
      ['A', 'B', 'C', 'D'].forEach(function (p) {
        var l = (med.km5 || []).filter(function (x) { return x.p === p; }), nome = K5A[p][0]; if (!l.length) return;
        if (!ABA[nome] || !A[ABA[nome]]) { av.push(nome + ': não achei a aba para escrever os km confirmados (' + l.map(function (x) { return x.rot; }).join(', ') + ').'); return; }
        var xm = tx(ABA[nome]), rows = K5A[p][1], CS = ['A', 'C', 'D', 'E', 'F', 'G'], tn = function (v) { return Number(v).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 }); };
        var vz = function (r) { return CS.every(function (c) { var v = valor(xm, c + r, ss); return v.existe && !v.f && (v.v == null || !String(v.v).trim()); }); };
        var velhas = rows.filter(function (r) { var g = valor(xm, 'G' + r, ss); return /^Construtora /.test(norm(valor(xm, 'A' + r, ss).v)) && norm(valor(xm, 'F' + r, ss).v) === 'KM' && !g.f && g.v != null && String(g.v).trim() !== '' && isFinite(Number(g.v)); })
          .map(function (r) { var o = { r: r }; CS.forEach(function (c) { o[c] = norm(valor(xm, c + r, ss).v); }); return o; });
        // de quem é cada linha: o mesmo número; senão, o mesmo contrato com o ano (ou o cadastro) mudado. A que não é de nenhum fica: pode ter sido escrita à mão
        var pre = function (x) { var d = x.num || (/^ct-(\d{3})$/.exec(x.id || '') || [])[1]; return d ? d.slice(0, 3) + '/20' : ''; }, igual = function (v, x) { return v.C === (x.num || x.rot); }, era = function (v, x) { return !!x.ant && v.C === x.ant; };   // era: o nome que a medição anterior guardou
        velhas.forEach(function (v) {
          v.x = l.filter(function (x) { return igual(v, x); })[0] || l.filter(function (x) { return era(v, x) && !velhas.some(function (w) { return igual(w, x); }); })[0] || l.filter(function (x) { return pre(x) && v.C.indexOf(pre(x)) === 0 && !velhas.some(function (w) { return igual(w, x) || era(w, x); }); })[0] || null;
          if (!v.x) { av.push(nome + ': a linha ' + v.r + ' da memória (' + v.C + ', ' + v.G + ' km) não é de um contrato com os km confirmados no site: confira, ou apague no Excel.'); return; }
          CS.forEach(function (c) { xm = limpaCel(xm, c + v.r); }); if (!(v.x.km > 0)) trocas.push(nome + ': saiu a linha do ' + v.x.rot + ' (não soma km)');
        });
        l.filter(function (x) { return x.km > 0; }).forEach(function (x) {
          var v0 = x.sem && velhas.filter(function (v) { return v.x === x; })[0], r = rows.filter(vz)[0]; if (!r) { av.push(nome + ': sem linha livre para os ' + tn(x.km) + ' km do ' + x.rot + '; escreva a memória à mão.'); return; }
          xm = poe(xm, 'A' + r, v0 ? v0.A : x.emp ? 'Construtora ' + x.emp : 'Construtora do ' + x.rot); xm = poe(xm, 'C' + r, x.num || (v0 ? v0.C : x.rot)); xm = poe(xm, 'D' + r, x.med ? (x.med < 10 ? '0' : '') + x.med + 'ª' : '—');
          xm = poe(xm, 'E' + r, v0 && v0.E ? v0.E : x.ini != null && x.fim != null ? 'km ' + tn(x.ini) + ' - km ' + tn(x.fim) : 'trecho novo'); xm = poe(xm, 'F' + r, 'KM'); xm = poe(xm, 'G' + r, x.km); k5Lin[nome + '|' + r] = 1;
          trocas.push(nome + ': ' + tn(x.km) + ' km do ' + x.rot + ' na memória (linha ' + r + ')');
        });
        var hs = valor(xm, K5A[p][2], ss); if (/C|D/.test(p) && hs.f && /^SUM\(G19:G23\)$/.test(hs.ftxt || '')) xm = poeFv(xm, K5A[p][2], 'SUM(G19:G' + rows[rows.length - 1] + ')', p15(rows.concat([19, 20, 21, 22, 23]).filter(function (r, i, a) { return a.indexOf(r) === i; }).reduce(function (a, r) { var g = Number(valor(xm, 'G' + r, ss).v); return a + (isFinite(g) ? g : 0); }, 0)));   // a conferência ao lado, fora da área impressa
        poeTx(ABA[nome], xm);
      });

      // ---- memórias: número da medição de cada construtora
      var cit = med.citadas || {}, nMem = 0, semMed = [];
      ORDEM.forEach(function (nome) {
        if (!/^Produto/.test(nome) || !VIS[nome] || !A[ABA[nome]]) return;
        var xm = tx(ABA[nome]), mudou = false;
        for (var r = 12; r <= 40; r++) {
          celulasDaLinha(xm, r).forEach(function (c) {
            var val = valor(xm, c.ref, ss).v, m = /^\s*(\d{3})\/20\d\d\s*$/.exec(String(val == null ? '' : val));
            if (!m || k5Lin[nome + '|' + r]) return;
            var viz = colLetra(colNum(c.col) + 1) + r, vz = valor(xm, viz, ss), vv = vz.v;
            if (vz.f || !/^\s*\d+ª\s*$/.test(String(vv == null ? '' : vv))) return;   // fórmula (puxa de outra aba): fica
            var cid = 'ct-' + m[1], atual = String(vv).trim(), novo = atual;
            if (cit[cid] != null) novo = (cit[cid] < 10 ? '0' : '') + cit[cid] + 'ª'; else semMed.push(nome + ' ' + m[1]);
            if (novo !== atual) { xm = poe(xm, viz, novo); mudou = true; nMem++; }
          });
        }
        if (mudou) poeTx(ABA[nome], xm);
      });
      trocas.push('Memórias: ' + nMem + ' número(s) de medição de construtora trocado(s)');
      // v348: quantidade de regra fixa mudada à mão: a memória do produto passa a mostrar a quantidade digitada (Boletim e memória batem)
      function codP(t) { var m = /PRODUTO\s*0*([0-9]+[A-Z]?)/i.exec(String(t || '')); return m ? m[1].toUpperCase() : null; }
      (med.itens || []).forEach(function (it) {
        if (!it.kr) return;
        var cod = codP(it.d), nomeAba = cod && ORDEM.filter(function (nm) { return /^Produto/i.test(nm) && codP(nm.replace(/^Produto/i, 'PRODUTO ')) === cod && A[ABA[nm]]; })[0];
        var qx = function (v) { return Number(v).toLocaleString('pt-BR', { maximumFractionDigits: 4 }); };
        if (!nomeAba) { av.push('Produto ' + (cod || '?') + ': quantidade mudada à mão (' + qx(it.k) + '), mas não achei a aba da memória; acerte a memória à mão.'); return; }
        var xm = tx(ABA[nomeAba]), feito = false;
        for (var r = 1; r <= 49 && !feito; r++) celulasDaLinha(xm, r).forEach(function (c) {
          if (feito || colNum(c.col) > 13) return;
          var v = valor(xm, c.ref, ss).v;
          if (typeof v !== 'string' || v.toUpperCase().indexOf('A MEDIR NESTA MEDI') < 0) return;
          var viz = colLetra(colNum(c.col) + 1) + r;
          if (!achaCel(xm, viz)) return;
          // a memória soma todas as linhas do produto no Boletim (etapas e adequação), como a conferência AUD-10
          var mesmo = (med.itens || []).filter(function (o) { return codP(o.d) === cod; });
          var qt = p15(mesmo.reduce(function (s0, o) { return s0 + (Number(o.k) || 0); }, 0)), qr = p15(mesmo.reduce(function (s0, o) { return s0 + (o.kr ? Number(o.kRegra) || 0 : Number(o.k) || 0); }, 0));
          xm = poe(xm, viz, qt);
          xm = poe(xm, c.ref, norm(v) + (it.lev ? ' (levantado no mês; a regra dá ' : ' (ajustada à mão; a regra dá ') + qx(qr) + ')');
          feito = true;
        });
        if (!feito) { av.push(nomeAba + ': quantidade mudada à mão (' + qx(it.k) + '), mas não achei a linha "A MEDIR NESTA MEDIÇÃO"; acerte a memória à mão.'); return; }
        poeTx(ABA[nomeAba], xm);
        trocas.push(nomeAba + ': memória com a quantidade ' + (it.lev ? 'levantada no mês' : 'mudada à mão') + ' (' + qx(it.k) + '; a regra dá ' + qx(it.kRegra) + ')');
      });
      if (semMed.length) av.push('Sem medição da construtora nesta: ' + semMed.join(', ') + ' (ficou o número anterior).');

      // ---- v420 (F4): as memórias do P09 ("Produto 9") e do P14A ("Produto 14-A") pelas OAEs do mês, no padrão da equipe:
      // no mês medido a aba aparece, o bloco do mês tem a medição em fórmula (=D11 / =CAPA!A29), as OAEs em E, a área (ou 1) em F e o total em G
      // (P09: =SUM(F…), e o Boletim puxa ='Produto 9'!G…; P14A: o bloco puxa ='Boletim nº 01'!K…). No mês seguinte o bloco vira histórico
      // (texto e número) e, sem medição, a aba volta a ficar escondida. Os totais do pé passam a olhar só o bloco do mês.
      (function () {
        var oa = med.oae || {}, bx = tx(ABA[BOL]), mudouBol = false;
        var ORD = function (n) { return (n < 10 ? '0' : '') + n + 'ª MEDIÇÃO PARCIAL'; };
        var CFG = [{ t: 'p09', aba: 'Produto 9', q: 'Q21', d: 'D11', soma: true, re: /^PRODUTO\s*0?9(?![0-9A-Z])/i, ct: '393/2021' },
          { t: 'p14', aba: 'Produto 14-A', q: 'Q24', d: 'CAPA!A29', soma: false, re: /^PRODUTO\s*14\s*-?\s*A(?![A-Z0-9])/i, ct: '393/2022' }];
        CFG.forEach(function (cf) {
          var wbx0 = wbx, bx0 = bx, mb0 = mudouBol, nT = trocas.length;   // (revisão da v420, sug. 5) um passo que falha desfaz esta aba e avisa, em vez de derrubar a planilha
          try { memoria(cf); } catch (er) { wbx = wbx0; bx = bx0; mudouBol = mb0; trocas.length = nT; av.push(cf.aba + ': não deu para montar a memória (' + ((er && er.message) || er) + '); ficou como estava, monte à mão.'); }
        });
        function memoria(cf) {
          var lista = (cf.t === 'p09' ? oa.p09 : oa.p14) || [], lB = cf.t === 'p09' ? oa.l09 : oa.l14, rowB = lB != null ? linhaDe[lB] : null, kB = rowB ? K[rowB] || 0 : 0;
          var mede = lista.length > 0 && rowB && kB > 0;
          // (revisão da v420) todas as linhas do produto no Boletim (o P09 tem a original, a 4ª e 5ª etapa e a 2ª adequação): o "anterior" do pé soma todas
          var rowsP = Object.keys(texto).map(Number).filter(function (r9) { return cf.re.test(texto[r9]); }).sort(function (a9, b9) { return a9 - b9; });
          var kTodas = p15(rowsP.reduce(function (a9, r9) { return a9 + (K[r9] || 0); }, 0));
          if (!lista.length && kTodas > 1e-9) { av.push(cf.aba + ': há quantidade no Boletim (' + kTodas + ') sem OAEs escolhidas na Nossa medição; a memória ficou como estava: monte à mão (ou escolha as OAEs).'); return; }
          var antF = function () { return rowsP.map(function (r9) { return "'Boletim nº 01'!I" + r9; }).join('+'); };
          var antV = function () { return p15(rowsP.reduce(function (a9, r9) { var v9 = valor(bx, 'I' + r9, ss).v; return a9 + (typeof v9 === 'number' ? v9 : 0); }, 0)); };
          if (lista.length && !mede) av.push(cf.aba + ': as OAEs do mês não acharam o item no Boletim do modelo; a memória ficou como estava.');
          if (!ABA[cf.aba] || !A[ABA[cf.aba]]) { if (mede) av.push('A planilha não tem a aba "' + cf.aba + '": monte a memória à mão.'); return; }
          var peGuardado = function (xm, tot, tAnt, tMed) {   // o valor guardado das três linhas do pé, pelo Boletim deste mês (a conferência lê esse número)
            var bol = function (f) {   // uma referência ao Boletim, ou a soma de várias ('Boletim nº 01'!I21+'Boletim nº 01'!I112)
              var re4 = /'?Boletim[^!]*'?!\$?([IKM])\$?(\d+)/g, m4, tot4 = 0, n4 = 0, ft = String(f || '');
              if (ft.replace(re4, '').replace(/\+/g, '').trim()) return null;
              while ((m4 = re4.exec(ft))) { var rr = Number(m4[2]), i0 = valor(bx, 'I' + rr, ss).v, k0 = K[rr] || 0; i0 = typeof i0 === 'number' ? i0 : 0; tot4 += m4[1] === 'I' ? i0 : m4[1] === 'K' ? k0 : i0 + k0; n4++; }
              return n4 ? p15(tot4) : null;
            };
            var ga = valor(xm, 'G' + tAnt, ss), ant = ga.f ? bol(ga.ftxt) : ga.v;
            if (ga.f && ant != null) xm = poeFv(xm, 'G' + tAnt, ga.ftxt, ant);
            var gt = valor(xm, 'G' + tot, ss), ac = null;
            if (gt.f) {
              ac = bol(gt.ftxt);
              var m5 = /^G(\d+)\+SUM\(G(\d+):G(\d+)\)$/.exec(gt.ftxt || '');
              if (ac == null && m5 && Number(m5[1]) === tAnt) { ac = typeof ant === 'number' ? ant : 0; for (var q = Number(m5[2]); q <= Number(m5[3]); q++) { var g0 = valor(xm, 'G' + q, ss).v; if (typeof g0 === 'number') ac += g0; } ac = p15(ac); }
              if (ac != null) xm = poeFv(xm, 'G' + tot, gt.ftxt, ac);
            }
            var gm = valor(xm, 'G' + tMed, ss);
            if (gm.f && /^G\d+-G\d+$/.test(gm.ftxt || '') && ac != null && typeof ant === 'number') xm = poeFv(xm, 'G' + tMed, gm.ftxt, p15(ac - ant));
            return xm;
          };
          var xm = tx(ABA[cf.aba]), antQ = p15((med.base || []).filter(function (b) { return cf.re.test(norm(b.d)); }).reduce(function (a, b) { return a + (Number(b.k) || 0); }, 0));
          // o pé (MEDIDO ACUMULADO / ANTERIOR / A MEDIR) e os blocos (cabeça = contrato em C)
          var tot = null, tAnt = null, tMed = null;
          for (var r = 19; r <= 1000; r++) { var fv = String(valor(xm, 'F' + r, ss).v || '').toUpperCase(); if (!tot && /^MEDIDO ACUMULADO/.test(fv)) tot = r; else if (tot && !tAnt && /^MEDIDO ANTERIOR/.test(fv)) tAnt = r; else if (tot && !tMed && /^A MEDIR/.test(fv)) { tMed = r; break; } }
          if (!tot || !tAnt || !tMed) { if (mede) av.push(cf.aba + ': não achei as linhas do pé (medido acumulado, anterior e a medir); a memória ficou como estava.'); return; }
          var mes = (xm.match(/<mergeCell ref="[^"]+"\/>/g) || []).map(function (m0) { return /ref="([^"]+)"/.exec(m0)[1]; });
          var fimDe = function (h) { var e = h; mes.forEach(function (rf) { var m2 = /^([A-Z]+)(\d+):([A-Z]+)(\d+)$/.exec(rf); if (m2 && (m2[1] === 'A' || m2[1] === 'D' || m2[1] === 'C' || m2[1] === 'G') && Number(m2[2]) === h) e = Math.max(e, Number(m2[4])); }); return e; };
          var blocos = [];
          for (r = 19; r < tot; r++) { var cv = valor(xm, 'C' + r, ss); if (/^\s*\d{3}\/\d{4}\s*$/.test(String(cv.v || ''))) { var e0 = fimDe(r); blocos.push({ h: r, e: e0, d: valor(xm, 'D' + r, ss) }); r = e0; } }
          var temE = function (b) { for (var q = b.h; q <= b.e; q++) { var ev = valor(xm, 'E' + q, ss); if (ev.v != null && String(ev.v).trim()) return true; } return false; };
          var historico = false, modelo = null, C0 = cf.ct;
          var visivel = !/ state="(hidden|veryHidden)"/.test((new RegExp('<sheet [^>]*name="' + escRe(esc(cf.aba)) + '"[^>]*/>').exec(wbx) || [''])[0]);   // a equipe deixa à vista só no mês medido
          blocos.forEach(function (b) {
            var cvv = valor(xm, 'C' + b.h, ss).v; if (cvv) C0 = String(cvv).trim();
            if (!b.d.f) return;
            if ((antQ > 1e-9 || visivel) && temE(b)) {   // o bloco da anterior (medida): vira histórico, como a equipe faz
              var av0 = valor(xm, 'A' + b.h, ss), gv = valor(xm, 'G' + b.h, ss), soma = 0;
              for (var q = b.h; q <= b.e; q++) { var f0 = valor(xm, 'F' + q, ss).v; if (typeof f0 === 'number') soma += f0; }
              xm = poe(xm, 'D' + b.h, ORD(N - 1));
              if (av0.f) xm = poe(xm, 'A' + b.h, String(av0.v != null ? av0.v : norm(valor(bx, cf.q, ss).v)));
              xm = poe(xm, 'G' + b.h, typeof gv.v === 'number' ? gv.v : p15(cf.soma ? soma : antQ));
              historico = true; trocas.push(cf.aba + ': o bloco da ' + ORD(N - 1).slice(0, 3) + ' virou histórico (medição e total escritos)');
            } else if (temE(b) && (function () { var g9 = valor(xm, 'G' + b.h, ss); return g9.f || (g9.v != null && String(g9.v).trim() !== ''); })()) av.push(cf.aba + ': o bloco da linha ' + b.h + ' tem OAEs e a medição em fórmula, mas a ' + (N - 1) + 'ª não mediu este produto; ficou como estava (confira se é de um mês antigo).');   // (revisão da v420) bloco já medido (OAEs e total em G) nunca é apagado; o preparado pela equipe tem a lista sem o total
            else if (!modelo) modelo = b;   // o bloco preparado para o mês (lista da equipe): é ele que recebe as OAEs
          });
          if (mede) {
            // o total de um bloco antigo que ainda puxa o K do Boletim (o P14A da 44ª) ficaria com a quantidade deste mês: vira o número dele
            blocos.forEach(function (b) {
              if (modelo && b.h === modelo.h) return;
              var gv = valor(xm, 'G' + b.h, ss);
              if (gv.f && /Boletim[^!]*'?!\$?K\$?\d+/.test(gv.ftxt || '')) { var sm = 0; for (var q = b.h; q <= b.e; q++) { var f1 = valor(xm, 'F' + q, ss).v; if (typeof f1 === 'number') sm += f1; } xm = poe(xm, 'G' + b.h, p15(sm)); trocas.push(cf.aba + ': o total do bloco da linha ' + b.h + ' deixou de puxar o Boletim deste mês (' + p15(sm) + ')'); }
            });
            var n = lista.length, R0, R1;
            if (modelo) {
              R0 = modelo.h; var cap = modelo.e - modelo.h + 1;
              if (n > cap) { var meio = []; for (var i = 0; i < n - cap; i++) meio.push(Math.min(modelo.h + 1, modelo.e)); xm = insereLinhas(xm, modelo.e, meio, cf.aba); wbx = wbx.replace(/(<definedName [^>]*>)([^<]*)(<\/definedName>)/g, function (m0, a0, f0, z) { return a0 + moveF(f0, modelo.e, n - cap, cf.aba, false) + z; }); tot += n - cap; tAnt += n - cap; tMed += n - cap; modelo.e += n - cap; }
              R1 = R0 + n - 1;
              for (var q2 = R0; q2 <= modelo.e; q2++) { ['E', 'F', 'I'].forEach(function (cc) { xm = limpaCel(xm, cc + q2); }); xm = linhaOculta(xm, q2, q2 > R1); }
              if (R1 < modelo.e && R1 > R0) { ['A', 'B', 'C', 'D', 'E', 'F', 'G'].forEach(function (cc) { xm = poeEstilo(xm, cc + R1, estiloDe(xm, cc + modelo.e)); }); }   // a borda de baixo vem para a última OAE
              xm = tiraMescla(xm, function (rf) { var m3 = /^([A-Z]+)(\d+):/.exec(rf); return m3 && ['A', 'C', 'D', 'G'].indexOf(m3[1]) >= 0 && Number(m3[2]) === R0; });
            } else {
              var ult = blocos[blocos.length - 1];
              if (!ult) { av.push(cf.aba + ': não achei nenhum bloco de medição para copiar o desenho; monte a memória à mão.'); poeTx(ABA[cf.aba], xm); return; }
              var mods = []; for (var j = 0; j < n; j++) mods.push(j === 0 ? ult.h : j === n - 1 ? ult.e : Math.min(ult.h + 1, ult.e));
              if (n === 1) mods = [ult.h];
              var at = ult.e + 1;
              xm = insereLinhas(xm, at, mods, cf.aba);
              wbx = wbx.replace(/(<definedName [^>]*>)([^<]*)(<\/definedName>)/g, function (m0, a0, f0, z) { return a0 + moveF(f0, at, n, cf.aba, false) + z; });
              tot += n; tAnt += n; tMed += n; R0 = at; R1 = at + n - 1;
              trocas.push(cf.aba + ': ' + n + ' linha(s) nova(s) para o bloco da ' + N + 'ª');
            }
            // o bloco do mês
            var qv = valor(bx, cf.q, ss).v;
            xm = poeFv(xm, 'A' + R0, "'Boletim nº 01'!" + cf.q, String(qv == null ? '' : qv));
            xm = poe(xm, 'C' + R0, C0);
            xm = poeFv(xm, 'D' + R0, cf.d, N + 'ª MEDIÇÃO PARCIAL');
            var total = 0;
            lista.forEach(function (o, i) {
              var nm = String(o.nome || '').toUpperCase().trim(), r2 = R0 + i;
              if (!o.dem && !/^(PONTE|PONTILH[AÃ]O|VIADUTO|PASSAGEM|PASSARELA|BUEIRO|GALERIA)\b/.test(nm)) nm = 'PONTE ' + nm;
              if (cf.t === 'p14' && lista.filter(function (z) { return z.nome === o.nome; }).length > 1 && o.data) nm += ' (' + dBr(o.data) + ')';
              var qn = cf.t === 'p09' ? Number(o.area) || 0 : o.q || 1;   /* v464: a vistoria das demandas leva a quantidade dela */ total += qn;
              xm = poe(xm, 'E' + r2, nm); xm = poe(xm, 'F' + r2, qn);
            });
            total = p15(total);
            if (cf.soma) xm = poeFv(xm, 'G' + R0, 'SUM(F' + R0 + ':F' + R1 + ')', total);
            else xm = poeFv(xm, 'G' + R0, "'Boletim nº 01'!K" + rowB, kB);
            if (Math.abs(total - kB) > 1e-6) av.push(cf.aba + ': a soma das OAEs (' + total + ') difere do Boletim (' + kB + ').');
            xm = poeMescla(xm, 'A' + R0 + ':B' + R1);
            if (R1 > R0) ['C', 'D', 'G'].forEach(function (cc) { xm = poeMescla(xm, cc + R0 + ':' + cc + R1); });
            xm = contaMesclas(xm);
            // o pé: o acumulado olha só o bloco do mês (P09) ou o item escolhido do Boletim (P14A)
            var bI = valor(bx, 'I' + rowB, ss).v, iAnt;
            if (cf.soma) {
              // (revisão da v420) o anterior é tudo o que já se mediu do P09 (todas as linhas do Boletim; a equipe só olhava a I21) e o acumulado soma o bloco do mês
              iAnt = rowsP.length ? antV() : 0;
              if (rowsP.length) xm = poeFv(xm, 'G' + tAnt, antF(), iAnt);
              xm = poeFv(xm, 'G' + tot, 'G' + tAnt + '+SUM(G' + R0 + ':G' + (tot - 1) + ')', p15(iAnt + total));
            } else {
              iAnt = typeof bI === 'number' ? bI : 0;   // P14A: como a equipe, só a linha do item (as outras etapas não estão na memória)
              xm = poeFv(xm, 'G' + tAnt, "'Boletim nº 01'!I" + rowB, iAnt);
              xm = poeFv(xm, 'G' + tot, "'Boletim nº 01'!M" + rowB, p15(iAnt + kB));
              for (var pr = R1 + 1; pr < tot; pr++) { var pv = valor(xm, 'A' + pr, ss).v; if (typeof pv === 'string' && /^PER[IÍ]ODO:/i.test(pv.trim())) { xm = poe(xm, 'A' + pr, 'PERÍODO: ' + dBr(med.ini) + ' A ' + dBr(med.fim)); break; } }
            }
            xm = poeFv(xm, 'G' + tMed, 'G' + tot + '-G' + tAnt, cf.soma ? total : kB);
            // o Boletim do P09 puxa a memória (como na 45ª)
            if (cf.soma && Math.abs(total - kB) <= 1e-6) { bx = poeFv(bx, 'K' + rowB, "'" + cf.aba + "'!G" + R0, kB); mudouBol = true; }   // (revisão da v420, sug. 1) somas diferentes: o Boletim fica com o número da medição
            wbx = wbx.replace(new RegExp('<sheet [^>]*name="' + escRe(esc(cf.aba)) + '"[^>]*/>'), function (t0) { return t0.replace(/ state="(hidden|veryHidden)"/, ''); });
            trocas.push(cf.aba + ': ' + n + (cf.t === 'p09' ? ' OAE(s), ' + total + ' m²' : ' inspeção(ões)') + ' no bloco da ' + N + 'ª (linhas ' + R0 + ' a ' + R1 + '); a aba aparece');
          } else if (cf.soma) {   // sem medição: a soma do mês começa depois do último bloco (o histórico não entra duas vezes); (2ª revisão da v420) também sem histórico novo
            var fimH = blocos.reduce(function (a, b) { return Math.max(a, b.e); }, 0), ini = modelo ? modelo.h : fimH + 1, ga2 = valor(xm, 'G' + tot, ss);
            if (ga2.f && /SUM\(G\d+:G\d+\)/.test(ga2.ftxt || '')) xm = poeFv(xm, 'G' + tot, ini >= tot ? 'G' + tAnt : 'G' + tAnt + '+SUM(G' + ini + ':G' + (tot - 1) + ')', 0);   // (2ª revisão) sem linha depois do histórico: só o anterior
            if (rowsP.length && valor(xm, 'G' + tAnt, ss).f) xm = poeFv(xm, 'G' + tAnt, antF(), antV());   // (revisão da v420) o anterior soma todas as linhas do P09
          }
          if (mede || historico || cf.soma) xm = peGuardado(xm, tot, tAnt, tMed);
          if (!mede && historico) {
            wbx = wbx.replace(new RegExp('<sheet [^>]*name="' + escRe(esc(cf.aba)) + '"[^>]*/>'), function (t0) { return / state="(hidden|veryHidden)"/.test(t0) ? t0 : escondeTag(t0); });
            trocas.push(cf.aba + ': sem medição na ' + N + 'ª, a aba volta a ficar escondida');
          }
          poeTx(ABA[cf.aba], xm);
        }
        if (mudouBol) poeTx(ABA[BOL], bx);
      })();

      // ---- v442: as memórias por demanda (P12, P13, P14B a P14E, P15, P17 e P18). O que foi medido aparece, com a descrição e as linhas do mês
      // (med.mem, digitadas na Nossa medição), a quantidade puxando o Boletim e o pé somando todas as etapas do produto; o resto fica escondido.
      (function () {
        var mem = med.mem || {}, FIXAS = { 1: 1, 2: 1, '5A': 1, '5B': 1, 6: 1, 7: 1, '8A': 1, '8B': 1, 9: 1, '14A': 1 }, bx = tx(ABA[BOL]), saiu = [], temAba = {};
        var codAba = function (n) { var m = /^Produto\s*0*(\d+)\s*-?\s*([A-Z])?$/i.exec(n); return m ? m[1] + (m[2] || '').toUpperCase() : null; };
        var codLin = function (t) { var m = /^PRODUTO\s*0*(\d+)(?:(?:\s*-\s*)?([A-Z])(?![A-Za-zÀ-ú]))?/i.exec(t || ''); return m ? m[1] + (m[2] || '').toUpperCase() : null; };
        var B = "'" + BOL + "'!", qx = function (v) { return Number(v).toLocaleString('pt-BR', { maximumFractionDigits: 4 }); };
        var tagDe = function (nome) { return new RegExp('<sheet [^>]*name="' + escRe(esc(nome)) + '"[^>]*/>'); };
        var visivel = function (nome) { return !/ state="(hidden|veryHidden)"/.test((tagDe(nome).exec(wbx) || [''])[0]); };
        var linhas = {}; Object.keys(texto).forEach(function (r) { var c = codLin(texto[r]); if (c) (linhas[c] = linhas[c] || []).push(+r); });
        ORDEM.forEach(function (nome) {
          var cod = codAba(nome); if (!cod || !A[ABA[nome]]) return;
          temAba[cod] = 1; if (FIXAS[cod] || !linhas[cod]) return;
          var kR = linhas[cod].filter(function (r) { return K[r] > 0; });
          if (!kR.length) {
            if (visivel(nome)) { wbx = wbx.replace(tagDe(nome), function (t0) { return escondeTag(t0); }); saiu.push(nome); }
            return;
          }
          var w0 = wbx, b0 = bx, nT = trocas.length, nA = av.length;
          try { monta(nome, cod, linhas[cod], kR); } catch (er) { wbx = w0; bx = b0; trocas.length = nT; av.length = nA; av.push(nome + ': não deu para montar a memória (' + ((er && er.message) || er) + '); ficou como estava, monte à mão.'); }
          wbx = wbx.replace(tagDe(nome), function (t0) { return t0.replace(/ state="(hidden|veryHidden)"/, ''); });
        });
        Object.keys(linhas).forEach(function (cod) { if (!FIXAS[cod] && !temAba[cod] && linhas[cod].some(function (r) { return K[r] > 0; })) av.push('Produto ' + cod + ': foi medido, mas a planilha não tem a aba da memória; monte à mão.'); });
        if (saiu.length) trocas.push('Memórias sem medição no mês, escondidas: ' + saiu.join(', '));
        poeTx(ABA[BOL], bx);

        function garante(xm, ref) {   // a célula existe (com o estilo que tiver); senão entra na linha, na ordem das colunas
          if (achaCel(xm, ref)) return xm;
          var m = /^([A-Z]+)(\d+)$/.exec(ref), l = linhaTxt(xm, m[2]);
        if (!l) {   // o Excel não grava a linha vazia e sem estilo: entra na ordem
          var rl = /<row\b[^>]*?\sr="(\d+)"/g, w, pl = -1; while ((w = rl.exec(xm))) if (Number(w[1]) > Number(m[2])) { pl = w.index; break; }
          if (pl < 0) pl = xm.indexOf('</sheetData>');
          xm = xm.slice(0, pl) + '<row r="' + m[2] + '"></row>' + xm.slice(pl); l = linhaTxt(xm, m[2]);
        }
          var t = l.txt, nova = '<c r="' + ref + '"/>', re = /<c r="([A-Z]+)\d+"/g, k, pos = -1;
          if (/^<row [^>]*\/>$/.test(t)) return xm.slice(0, l.ini) + t.replace(/\/>$/, '>') + nova + '</row>' + xm.slice(l.fim);
          while ((k = re.exec(t))) if (colNum(k[1]) > colNum(m[1])) { pos = k.index; break; }
          if (pos < 0) pos = t.lastIndexOf('</row>');
          return xm.slice(0, l.ini) + t.slice(0, pos) + nova + t.slice(pos) + xm.slice(l.fim);
        }
        function alturaDe(xm, r) { var l = linhaTxt(xm, r), m = l && / ht="([\d.]+)"/.exec(/^<row [^>]*>/.exec(l.txt)[0]); return m ? Number(m[1]) : 15; }
        function poeAltura(xm, r, h) {
          var l = linhaTxt(xm, r); if (!l) return xm;
          var c0 = /^<row [^>]*?\/?>/.exec(l.txt)[0], c1 = c0.replace(/ ht="[^"]*"/, '').replace(/ customHeight="[^"]*"/, '').replace(/(\sr="\d+")/, '$1 ht="' + h + '" customHeight="1"');
          return xm.slice(0, l.ini) + c1 + l.txt.slice(c0.length) + xm.slice(l.fim);
        }
        function largura(xm, a, b) {   // soma das larguras das colunas a..b
          var s = 0; for (var c = a; c <= b; c++) { var w = 9; (xm.match(/<col [^>]*>/g) || []).forEach(function (t) { var i = Number((/ min="(\d+)"/.exec(t) || [])[1]), f = Number((/ max="(\d+)"/.exec(t) || [])[1]); if (c >= i && c <= f) w = Number((/ width="([\d.]+)"/.exec(t) || [])[1]) || 9; }); s += w; }
          return s;
        }
        function precisa(txt, larg) { return Math.ceil(String(txt || '').length * 1.25 / Math.max(5, larg)) * 16 + 4; }

        function monta(nome, cod, rows, kR) {
          var xm = tx(ABA[nome]), r, tot = null, tAnt = null, tMed = null, h = null;
          for (r = 19; r <= 300; r++) {
            var fv = String(valor(xm, 'F' + r, ss).v || '').toUpperCase();
            if (!tot && /^MEDIDO ACUMULADO/.test(fv)) tot = r; else if (tot && !tAnt && /^MEDIDO ANTERIOR/.test(fv)) tAnt = r; else if (tot && /^A MEDIR/.test(fv)) { tMed = r; break; }
          }
          if (!tot || !tAnt || !tMed) throw new Error('não achei o pé: medido acumulado, anterior e a medir');
          var oculta = function (r9) { var l9 = linhaTxt(xm, r9); return !!l9 && / hidden="1"/.test(/^<row [^>]*>/.exec(l9.txt)[0]); }, hO = null;
      for (r = 19; r < tot; r++) if (valor(xm, 'D' + r, ss).f) { if (oculta(r)) hO = r; else h = r; }   // o bloco do mês é o último à vista; só o escondido se não houver outro
      h = h || hO;
          if (!h) throw new Error('não achei o bloco do mês');
          var fim = h;
          (xm.match(/<mergeCell ref="[^"]+"\/>/g) || []).forEach(function (t) { var m = /ref="([A-G])(\d+):([A-Z]+)(\d+)"/.exec(t); if (m && Number(m[2]) === h) fim = Math.max(fim, Number(m[4])); });
          for (r = fim + 1; r < tot - 1; r++) { if (valor(xm, 'C' + r, ss).v || valor(xm, 'D' + r, ss).v || valor(xm, 'A' + r, ss).v || valor(xm, 'E' + r, ss).v == null) break; fim = r; }   // linhas do bloco sem mescla
          var kt = p15(kR.reduce(function (a, r9) { return a + K[r9]; }, 0)), kF = kR.map(function (r9) { return B + 'K' + r9; }).join('+');
          var mm = mem[cod] || null, li = ((mm && mm.li) || []).filter(function (x) { return x && (String(x.e || '').trim() || typeof x.q === 'number'); });
          var antes = (med.base || []).some(function (b) { return codLin(norm(b.d)) === cod && Number(b.k) > 0; });   // a anterior mediu este produto: sem nada digitado, valem a descrição e as linhas dela
          var mantem = !mm && antes, ha = valor(xm, 'A' + h, ss), mq = ha.f && /^'?Boletim nº 01'?!\$?Q\$?(\d+)$/.exec(ha.ftxt || '');
          var desc = mm && String(mm.t || '').trim() ? norm(mm.t) : mantem || (antes && mm) ? null : norm(texto[kR[0]].replace(/^PRODUTO\s*\d+\s*-?\s*[A-Z]?(?![A-Za-zÀ-ú])\s*-?\s*(?:4ª\s*e\s*5ª\s*ETAPA|\d+ª\s*ADEQUAÇÃO)?\s*-?\s*/i, '')).toUpperCase();
          if (desc != null) {
            if (mq && achaCel(bx, 'Q' + mq[1])) { bx = poe(bx, 'Q' + mq[1], desc); xm = poeFv(xm, 'A' + h, ha.ftxt, desc); }
            else xm = poe(xm, 'A' + h, desc);
            if (!mm || !String(mm.t || '').trim()) av.push(nome + ': sem a descrição do serviço do mês; ficou o nome do item do Boletim ("' + desc.slice(0, 60) + '"). Escreva em Memórias por demanda, na Nossa medição.');
          } else {
            desc = norm(mq ? valor(bx, 'Q' + mq[1], ss).v : ha.v);
            if (mm && mm.outro) av.push(nome + ': ficou a descrição da medição anterior ("' + String(desc || '').slice(0, 60) + '"), que foi de outro contrato. Escreva a deste em Memórias por demanda, na Nossa medição.');   // v446
          }
          xm = poeFv(xm, 'D' + h, valor(xm, 'D' + h, ss).ftxt, N + 'ª MEDIÇÃO PARCIAL');

          // o histórico dos meses antigos fica guardado em linhas escondidas, como a equipe deixa (senão a folha impressa sai com 4 páginas)
          for (r = 19; r < h; r++) if (r < h - 1 || ['A', 'C', 'D', 'E'].some(function (c) { return valor(xm, c + r, ss).v != null; })) xm = linhaOculta(xm, r, true);
          var gh = valor(xm, 'G' + h, ss), fh = valor(xm, 'F' + h, ss), eK = /Boletim[^!]*'?!\$?K\$?\d+/, eB = /Boletim[^!]*'?!/, soma = null, n = Math.max(1, li.length), ult = fim;
          if (!mantem) {
            // as linhas do mês: cabem no bloco do modelo, no espaço vazio até o pé ou em linhas novas
            var livre = fim; for (r = fim + 1; r < tot - 1; r++) { if (['A', 'B', 'C', 'D', 'E', 'F', 'G'].some(function (c) { var v = valor(xm, c + r, ss); return v.f || (v.v != null && String(v.v).trim()); })) break; livre = r; }
            var falta = n - (livre - h + 1);
            if (falta > 0) {
              var at = h + 1, mods = []; for (r = 0; r < falta; r++) mods.push(h);
              xm = insereLinhas(xm, at, mods, nome); wbx = wbx.replace(/(<definedName [^>]*>)([^<]*)(<\/definedName>)/g, function (m0, a0, f0, z) { return a0 + moveF(f0, at, falta, nome, false) + z; });
              tot += falta; tAnt += falta; tMed += falta; fim = fim > h ? fim + falta : fim; livre += falta;
            }
            ult = n === 1 ? fim : h + n - 1;
            var ate = Math.max(fim, ult);
            xm = tiraMescla(xm, function (rf) { var m = /^([A-Z]+)(\d+):([A-Z]+)(\d+)$/.exec(rf); return m && colNum(m[1]) <= 7 && Number(m[4]) >= h && Number(m[2]) <= ate; });
            for (r = h; r <= ate; r++) {
              ['A', 'B', 'C', 'D', 'E', 'F', 'G'].forEach(function (c) {
                xm = garante(xm, c + r);
                if (r > h || c === 'E' || c === 'F') xm = limpaCel(xm, c + r);
                if (r > fim) xm = poeEstilo(xm, c + r, estiloDe(xm, c + h));
              });
              xm = linhaOculta(xm, r, r > ult);
            }
            xm = poeMescla(xm, 'A' + h + ':B' + ult);
            if (ult > h) (n === 1 ? ['C', 'D', 'E', 'F', 'G'] : ['C', 'D', 'G']).forEach(function (c) { xm = poeMescla(xm, c + h + ':' + c + ult); });
            for (r = ult + 1; r <= ate; r++) xm = poeMescla(xm, 'A' + r + ':B' + r);
            xm = contaMesclas(xm);
            var temQ = li.length > 0 && li.every(function (x) { return typeof x.q === 'number'; }); if (temQ) soma = p15(li.reduce(function (a, x) { return a + x.q; }, 0));
            var fK = fh.f && eK.test(fh.ftxt || '');   // a memória em que F puxa o Boletim e G repete F (14C, 14D, 14E) continua assim
            if (!li.length) { xm = poeFv(xm, 'E' + h, 'A' + h, desc); xm = fK ? poeFv(xm, 'F' + h, kF, kt) : poeFv(xm, 'F' + h, 'G' + h, kt); }
            else li.forEach(function (x, i) {
              var e9 = norm(x.e); if (e9) xm = poe(xm, 'E' + (h + i), e9); else xm = poeFv(xm, 'E' + (h + i), 'A' + h, desc);
              if (typeof x.q === 'number') xm = poe(xm, 'F' + (h + i), x.q); else if (n === 1) xm = fK ? poeFv(xm, 'F' + h, kF, kt) : poeFv(xm, 'F' + h, 'G' + h, kt);
            });
          } else {
            var fs0 = [], somaF0 = gh.f && /^SUM\(F\d+:F\d+\)$/.test(gh.ftxt || '');   // G soma as linhas: F leva o número (se F olhasse G daria volta)
         var nF = 0; for (r = h; r <= fim; r++) if (valor(xm, 'F' + r, ss).v != null || valor(xm, 'F' + r, ss).f) nF++;
          for (r = h; r <= fim; r++) { var f9 = valor(xm, 'F' + r, ss); if (f9.f && eK.test(f9.ftxt || '')) { xm = poeFv(xm, 'F' + r, kF, kt); fs0.push(kt); } else if (typeof f9.v === 'number') { if (!f9.f && nF === 1 && Math.abs(f9.v - kt) > 1e-9) { xm = somaF0 ? poe(xm, 'F' + r, kt) : poeFv(xm, 'F' + r, 'G' + h, kt); fs0.push(kt); } else fs0.push(f9.f && f9.ftxt === 'G' + h ? kt : f9.v); } }   // uma quantidade só no bloco: é a do mês
            if (fs0.length) soma = p15(fs0.reduce(function (a, v) { return a + v; }, 0));
          }
          // a altura: a descrição e as linhas cabem inteiras na folha impressa
          var lE = largura(xm, 5, 5), lA = largura(xm, 1, 2), hs = [], tH = 0, tocaB = false, tocaG = false, umE = new RegExp('<mergeCell ref="E' + h + ':E' + ult + '"').test(xm), puxaK = false;
          for (r = h; r <= ult; r++) {
            var e8 = valor(xm, 'E' + r, ss), f8 = valor(xm, 'F' + r, ss); if (f8.f && eK.test(f8.ftxt || '')) puxaK = true; if (f8.f && eB.test(f8.ftxt || '')) tocaB = true; if (f8.f && /(^|[^A-Z!$])\$?G\$?\d+/.test(f8.ftxt || '')) tocaG = true;
            hs.push(Math.max(alturaDe(xm, r), precisa(e8.f ? desc : e8.v, lE) / (umE ? ult - h + 1 : 1))); tH += hs[r - h];
          }
          var mais = Math.max(0, precisa(desc, lA) - tH) / hs.length;
          hs.forEach(function (v, i) { var a8 = Math.min(409, Math.round((v + mais) * 100) / 100); if (a8 > alturaDe(xm, h + i) + 0.01) xm = poeAltura(xm, h + i, a8); });
          // o total do bloco: a soma das linhas (e o Boletim puxa a memória, como a equipe faz no P13) ou a quantidade do Boletim
          var fecha = soma != null && Math.abs(soma - kt) < 1e-9, somaF = gh.f && /^SUM\(F\d+:F\d+\)$/.test(gh.ftxt || '');
          if (somaF && puxaK && !tocaG) xm = poeFv(xm, 'G' + h, 'SUM(F' + h + ':F' + ult + ')', kt);   // F já puxa o Boletim: o Boletim não pode puxar a memória (daria volta)
          else if (somaF && fecha && !tocaB && !tocaG && kR.length === 1) { xm = poeFv(xm, 'G' + h, 'SUM(F' + h + ':F' + ult + ')', kt); bx = poeFv(bx, 'K' + kR[0], "'" + nome + "'!G" + h, kt); }
          else if ((puxaK || fecha) && gh.f && gh.ftxt === 'F' + h && valor(xm, 'F' + h, ss).f && valor(xm, 'F' + h, ss).ftxt !== 'G' + h) xm = poeFv(xm, 'G' + h, 'F' + h, kt);
          else xm = poeFv(xm, 'G' + h, kF, kt);
          if (soma != null && !fecha) av.push(nome + ': as linhas da memória somam ' + qx(soma) + ' e o Boletim mede ' + qx(kt) + '; confira.');
          // o pé: anterior e acumulado de todas as etapas do produto
          var rI = rows.filter(function (r9) { var v9 = valor(bx, 'I' + r9, ss).v; return K[r9] > 0 || (typeof v9 === 'number' && Math.abs(v9) > 1e-12); });
          var iv = p15(rI.reduce(function (a, r9) { var v9 = valor(bx, 'I' + r9, ss).v; return a + (typeof v9 === 'number' ? v9 : 0); }, 0));
          var de = function (c) { return rI.map(function (r9) { return B + c + r9; }).join('+'); };
          var gt = valor(xm, 'G' + tot, ss), ft = gt.ftxt || '', sm = /SUM\(G(\d+)(?::G(\d+))?\)/.exec(ft), local = gt.f && sm && !/!/.test(ft) && new RegExp('(^|\\+)G' + tAnt + '(\\+|$)').test(ft) && Number(sm[1]) <= h && Number(sm[2] || sm[1]) >= h && Number(sm[2] || sm[1]) < tot;
      if (local) for (r = Number(sm[1]); r <= Number(sm[2] || sm[1]); r++) { var v7 = valor(xm, 'G' + r, ss); if (r !== h && (v7.f || typeof v7.v === 'number')) local = false; }   // a soma não pode pegar o histórico escondido
          xm = poeFv(xm, 'G' + tAnt, de('I'), iv);
          xm = poeFv(xm, 'G' + tot, local ? ft : de('M'), p15(iv + kt));
          var gm = valor(xm, 'G' + tMed, ss); xm = poeFv(xm, 'G' + tMed, gm.f && (gm.ftxt === 'G' + tot + '-G' + tAnt || gm.ftxt === 'G' + h) ? gm.ftxt : 'G' + tot + '-G' + tAnt, kt);
          poeTx(ABA[nome], xm);
          trocas.push(nome + ': ' + qx(kt) + ' no mês' + (mantem ? ', com a descrição e as linhas da ' + (N - 1) + 'ª' : li.length ? ', com ' + li.length + (li.length === 1 ? ' linha' : ' linhas') + ' de serviço' : '') + '; a aba aparece');
          if (mantem) av.push(nome + ': descrição e linhas repetidas da ' + (N - 1) + 'ª ("' + desc.slice(0, 60) + '"). Se o serviço mudou, escreva em Memórias por demanda.');
        }
      })();

      // ---- Curva S
      var xc = tx(ABA['CURVA S']), atual = null, destino = null;
      [14, 24].forEach(function (lin) {
        celulasDaLinha(xc, lin).forEach(function (c) {
          var v = valor(xc, c.ref, ss).v;
          if (typeof v !== 'number' || v < 30000 || v > 80000) return;
          var d = new Date(Math.round((v - 25569) * 864e5));
          if (d.getUTCFullYear() === ano && d.getUTCMonth() + 1 === mes) destino = c.col + (lin + 2);
        });
      });
      [16, 26].forEach(function (lin) { celulasDaLinha(xc, lin).forEach(function (c) { var vv = valor(xc, c.ref, ss); if (vv.f && /L149/.test(vv.ftxt || '')) atual = c.ref; }); });
      if (!atual || !destino) av.push('Curva S: não achei ' + (!destino ? 'a casa de ' + MESES[mes - 1].toLowerCase() + '/' + ano : 'a fórmula do mês') + '; ficou como estava.');
      else if (!achaCel(xc, destino)) av.push('Curva S: a casa ' + destino + ' não existe no modelo; ficou como estava.');
      else {
        var va = valor(xc, atual, ss), form = va.ftxt, cD = destino.replace(/\d+$/, ''), lD = Number(/\d+$/.exec(destino)[0]);
        if (atual !== destino) {
          if (typeof va.v !== 'number') throw new Error('a Curva S da planilha escolhida está sem o valor do mês anterior calculado: abra no Excel, salve e escolha de novo');
          xc = poe(xc, atual, va.v); xc = poe(xc, destino, null, form);
          trocas.push('Curva S: o valor do mês saiu de ' + atual + ' (fica o número) e foi para ' + destino);
        }
        // v442: o acumulado e os dois percentuais do mês, com as fórmulas da equipe; e o quadro da direita (coluna W) olhando o mês da medição
        if (lD === 16 && colNum(cD) <= 6) av.push('Curva S: o mês é o primeiro do quadro; confira o acumulado e os percentuais.');
      else {
      var ant = lD === 26 && cD === 'F' ? 'X18' : colLetra(colNum(cD) - 1) + (lD + 2), feitas = [];
        [[2, ant + '+' + cD + lD], [4, cD + lD + '*100000/$W$25'], [6, cD + (lD + 2) + '/$T$27*100']].forEach(function (p) {
          var ref = cD + (lD + p[0]), v0 = valor(xc, ref, ss);
          if (!v0.existe) { av.push('Curva S: a casa ' + ref + ' não existe no modelo; escreva =' + p[1] + ' à mão.'); return; }
          if (v0.f) return;
          var es = estiloDe(xc, ant.replace(/\d+$/, '') + (lD === 26 && cD === 'F' ? 18 + p[0] - 2 : lD + p[0]));
          xc = poe(xc, ref, null, p[1]); if (es != null && !(lD === 26 && cD === 'F')) xc = poeEstilo(xc, ref, es);
          feitas.push(ref);
        });
        [26, 27, 28, 29, 31, 32].forEach(function (l) {
          var w = valor(xc, 'W' + l, ss), m = w.f && /^\$?([A-Z]{1,2})\$?(\d+)(\*1000)?$/.exec(w.ftxt || '');
          if (!m) { if (w.existe) av.push('Curva S: a casa W' + l + ' não tem a fórmula de sempre; confira o quadro da direita.'); return; }
          var novo = cD + (l - 26 + lD) + (m[3] || ''); if (novo !== w.ftxt && novo.replace('*1000', '') !== 'W' + l) { xc = poe(xc, 'W' + l, null, novo); feitas.push('W' + l); }
        });
        if (feitas.length) trocas.push('Curva S: acumulado, percentuais e quadro da direita do mês (' + feitas.join(', ') + ')');
      }
      }
      if (achaCel(xc, 'R33') && typeof valor(xc, 'R33', ss).v === 'string') xc = poe(xc, 'R33', MESES[mes - 1] + ' / ' + ano);
      poeTx(ABA['CURVA S'], xc);

      // ---- v442: fora da área de impressão das abas à vista, sai o que nenhuma fórmula nem gráfico usa (as descrições da coluna Q do Boletim ficam);
      // saem também as contas com erro que ninguém usa, os nomes quebrados e os vínculos com outros arquivos
      (function () {
        var area = {}, cand = {}, porAba = {}, vivas = [], qtF = 0, qtE = 0;
        (wbx.match(/<definedName [^>]*>[^<]*<\/definedName>/g) || []).forEach(function (d) {
          if (!/ name="_xlnm\.Print_Area"/.test(d)) return;
          var i = / localSheetId="(\d+)"/.exec(d), f = desesc(/>([^<]*)</.exec(d)[1]), nm = i && ORDEM[Number(i[1])]; if (nm) area[nm] = olhaF(f, nm);
        });
        ORDEM.forEach(function (nome) {
          if (!A[ABA[nome]]) return;
          var xm = tx(ABA[nome]), vis = !/ state="(hidden|veryHidden)"/.test((new RegExp('<sheet [^>]*name="' + escRe(esc(nome)) + '"[^>]*/>').exec(wbx) || [''])[0]), ar = area[nome], re = /<c r="([A-Z]+)(\d+)"([^>]*?)(?:\/>|>([\s\S]*?)<\/c>)/g, m;
          while ((m = re.exec(xm))) {
            if (!m[4] || !/<(?:v|f|is)\b/.test(m[4])) continue;
            var c = colNum(m[1]), l = Number(m[2]), fm = /<f[^>]*>([^<]*)<\/f>/.exec(m[4]), erro = / t="e"/.test(m[3]) || (fm && /#REF!/.test(fm[1]));
            var fora = !!(ar && ar.length) && !ar.some(function (a) { return c >= a.c0 && c <= a.c1 && l >= a.l0 && l <= a.l1; });
            if (nome === BOL && m[1] === 'Q' && l >= 13 && !fm) fora = false;
            if ((vis && fora) || (!vis && fm && (/#REF!/.test(fm[1]) || (erro && !/^Produto /i.test(nome))))) { cand[nome + '|' + m[1] + m[2]] = 1; (porAba[nome.toUpperCase()] = porAba[nome.toUpperCase()] || []).push({ aba: nome, r: m[1] + m[2], k: nome + '|' + m[1] + m[2], c: c, l: l, f: fm ? desesc(fm[1]) : null, e: !(vis && fora) }); }
            else if (fm) vivas.push([nome, desesc(fm[1])]);
          }
          (xm.match(/<(?:(?:[a-z]\w*:)?formula\d?|xm:f|x14:f)(?: [^>]*)?>[^<]+</g) || []).forEach(function (t) { vivas.push([nome, desesc(/>([^<]+)</.exec(t)[1])]); });
        });
        lista.forEach(function (a) { if (/^xl\/charts\/chart\d+\.xml$/.test(a.nome)) (td.decode(a.bytes).match(/<c:f>[^<]+</g) || []).forEach(function (t) { vivas.push(['', desesc(t.slice(5, -1))]); }); });
        // nomes quebrados (#REF!) ou de outro arquivo ([n]) que nenhuma fórmula usa (na fórmula: sem textos, abas, células nem funções)
        var usa = {}, OUTRO = /\[[1-9]\d*\]/, vinc = false, qtN = 0, DEFS = [];
        var anota = function (f) { (f.replace(/"(?:[^"]|"")*"|'(?:[^']|'')+'!|\$?[A-Za-z]{1,3}\$?\d+(?![\w(.])|\$?[A-Za-z]{1,3}:\$?[A-Za-z]{1,3}(?![\w(.])|[A-Za-z_][\w.]*\(/g, ' ').match(/[A-Za-z_\\À-ú][\wÀ-ú.]*/g) || []).forEach(function (w) { usa[w.toUpperCase()] = 1; }); };
        lista.forEach(function (a) {
          if (!/^xl\/(worksheets\/sheet|charts\/chart|drawings\/drawing)\d+\.xml$/.test(a.nome)) return;
          var s = td.decode(a.bytes);
          (s.match(/ textlink="[^"]+"/g) || []).forEach(function (t) { vivas.push(['', desesc(t.slice(11, -1))]); });
        });
        (wbx.match(/<definedName [^>]*>[^<]*<\/definedName>/g) || []).forEach(function (d) {
          var p = /<definedName ([^>]*)>([^<]*)</.exec(d), f = desesc(p[2]), nm = desesc((/(?:^| )name="([^"]+)"/.exec(p[1]) || [])[1] || ''), i = / localSheetId="(\d+)"/.exec(p[1]);
          DEFS.push({ nm: nm.toUpperCase(), f: f, aba: i ? ORDEM[Number(i[1])] : '', ruim: /#REF!/.test(f) || (OUTRO.test(f) && !/^_xlnm\./.test(nm)) });
        });
        // tudo anda junto até não achar mais: o que uma fórmula que fica olha também fica (e o que essa célula olha, idem), e o nome que ela usa
        // também (e o que esse nome olha). O que vai ser limpo não segura nome nem vínculo.
        for (var andou = true; andou;) {
          andou = false;
          while (vivas.length) {
            var v = vivas.pop(); anota(v[1]); if (OUTRO.test(v[1])) vinc = true;
            olhaF(v[1], v[0]).forEach(function (o) { (porAba[String(o.aba).toUpperCase()] || []).forEach(function (p) { if (cand[p.k] && p.c >= o.c0 && p.c <= o.c1 && p.l >= o.l0 && p.l <= o.l1) { delete cand[p.k]; if (p.f) vivas.push([p.aba, p.f]); } }); });
          }
          DEFS.forEach(function (d) {
            if (!d.ok && (!d.ruim || usa[d.nm])) { d.ok = andou = true; anota(d.f); if (OUTRO.test(d.f)) vinc = true; }
            if (!d.viva && usa[d.nm]) { d.viva = andou = true; vivas.push([d.aba, d.f]); }
          });
        }
        Object.keys(porAba).forEach(function (u) {
          var s = {}, nome = porAba[u][0].aba; porAba[u].forEach(function (p) { if (cand[p.k]) { s[p.r] = 1; if (p.e) qtE++; else qtF++; } });
          if (Object.keys(s).length) poeTx(ABA[nome], tx(ABA[nome]).replace(/<c r="([A-Z]+\d+)"([^>]*?)(?:\/>|>[\s\S]*?<\/c>)/g, function (m0, ref, at) { return s[ref] ? '<c r="' + ref + '"' + (/ s="\d+"/.exec(at) || [''])[0] + '/>' : m0; }));
        });
        var nD = 0;
        wbx = wbx.replace(/<definedName [^>]*>[^<]*<\/definedName>/g, function (m0) { if (DEFS[nD++].ok) return m0; qtN++; return ''; });
        var qtV = lista.filter(function (a) { return /^xl\/externalLinks\/externalLink\d+\.xml$/.test(a.nome); }).length;
        if (qtV && !vinc) {
          wbx = wbx.replace(/<externalReferences>[\s\S]*?<\/externalReferences>/, '');
          rels = rels.replace(/<Relationship [^>]*\/externalLink"[^>]*\/>/g, '');
          lista = lista.filter(function (a) { return !/^xl\/externalLinks\//.test(a.nome); });
          if (A['[Content_Types].xml']) poeTx('[Content_Types].xml', tx('[Content_Types].xml').replace(/<Override PartName="\/xl\/externalLinks\/[^>]*\/>/g, ''));
        } else if (qtV) { av.push('A planilha ainda puxa dados de outro arquivo do Excel; o vínculo ficou.'); qtV = 0; }
        if (qtF) trocas.push('Fora da área de impressão: ' + qtF + ' célula(s) sem uso limpas (nenhuma fórmula depende delas)');
        if (qtE) trocas.push('Abas escondidas: ' + qtE + ' conta(s) com erro que ninguém usa, limpas');
        if (qtN || qtV) trocas.push('Restos de outras planilhas tirados: ' + qtN + ' nome(s) quebrado(s) ou de outro arquivo e ' + qtV + ' vínculo(s)');
      })();

      // ---- sem valor antigo guardado nas fórmulas: o Excel recalcula ao abrir
      lista.forEach(function (a) {
        if (!/^xl\/worksheets\/sheet\d+\.xml$/.test(a.nome)) return;
        var s = td.decode(a.bytes), s2 = s.replace(/<c r="[A-Z]+\d+"[^>]*[^\/]>[\s\S]*?<\/c>/g, function (cc) {
          if (cc.indexOf('<f') < 0) return cc;
          // v442: o texto guardado do número e do período da anterior (fórmulas que puxam a capa) já sai o deste mês: sem isso a conferência do site e a prévia do celular mostravam a anterior
          if (/^<c [^>]*? t="str"/.test(cc)) return cc.replace(/<v>([^<]*)<\/v>/, function (m0, v) { v = norm(desesc(v)); return mNum && v === a29 ? '<v>' + esc(N + 'ª MEDIÇÃO PARCIAL') + '</v>' : perAnt && v === perAnt ? '<v>' + esc('PERÍODO: ' + dBr(med.ini) + ' A ' + dBr(med.fim)) + '</v>' : m0; });
          if (/^<c [^>]*? t="/.test(cc)) return cc;
          return cc.replace(/<v>[^<]*<\/v>/g, '');
        });
        if (s2 !== s) a.bytes = te.encode(s2);
      });
      var wb2 = wbx.replace(/<calcPr[^>]*\/>/, '<calcPr calcId="191029" iterateDelta="1E-4" fullCalcOnLoad="1"/>');
      if (wb2.indexOf('fullCalcOnLoad') < 0) wb2 = wb2.replace('</workbook>', '<calcPr calcId="191029" fullCalcOnLoad="1"/></workbook>');
      poeTx('xl/workbook.xml', wb2);
      var saida = lista.filter(function (a) { return a.nome !== 'xl/calcChain.xml'; });
      if (A['[Content_Types].xml']) poeTx('[Content_Types].xml', tx('[Content_Types].xml').replace(/<Override PartName="\/xl\/calcChain.xml"[^>]*\/>/, ''));
      poeTx('xl/_rels/workbook.xml.rels', rels.replace(/<Relationship [^>]*calcChain[^>]*\/>/, ''));
      var MES3 = ['JAN', 'FEV', 'MAR', 'ABR', 'MAI', 'JUN', 'JUL', 'AGO', 'SET', 'OUT', 'NOV', 'DEZ'];
      var nomeArq = N + 'ª Medição_' + MES3[mes - 1] + '_' + ano + '__CONT_393_MAGNAENECON (gerada pelo site).xlsx';
      return gravarZip(saida).then(function (bytes) { return { bytes: bytes, nome: nomeArq, avisos: av, trocas: trocas, total: total2, extenso: extenso(total2) }; });
    });
  }
  raiz.SupPlanilha = { gerar: gerar, extenso: extenso };
  if (typeof module !== 'undefined' && module.exports) module.exports = raiz.SupPlanilha;
})(typeof window !== 'undefined' ? window : globalThis);
