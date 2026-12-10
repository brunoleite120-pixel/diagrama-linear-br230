/* Planilha da medição da supervisora (CT 393), v313. Carregado só quando alguém pede o Excel.
 *   SupPlanilha.gerar(arquivoOuBuffer, med) -> Promise<{ bytes: Uint8Array, nome, avisos: [], trocas: [] , total }>
 * O modelo é a planilha oficial da medição anterior (a N-1), do jeito que foi enviada. O site troca só as células de entrada:
 *   Capa (número e período), Boletim (executado anterior = acumulado da N-1, quantidade do mês, valor por extenso),
 *   memórias (número da medição de cada construtora; v348: quantidade mudada à mão), Curva S (a fórmula do mês vai para a casa do mês).
 * Tudo o mais (fórmulas, formatação, desenhos, abas escondidas) fica como está; o Excel recalcula ao abrir.
 * Mesmo método da prova de 07/12 (revisoes/2026-12-07-393-proposta/reproducao/planilha/gerar.py), que reproduziu a 46ª.
 * med = { n, ref: 'aaaa-mm', ini: 'aaaa-mm-dd', fim, itens: [{ l, d, k, m, n }] (do site), base: [{ l, m, n }] (acumulado da N-1 no site),
 *         citadas: { 'ct-558': 9, ... }, total }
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
      var BOL = 'Boletim nº 01', N = med.n, av = [], trocas = [];
      ['CAPA', BOL, 'CURVA S'].forEach(function (a) { if (!ABA[a] || !A[ABA[a]]) throw new Error('a planilha não tem a aba "' + a + '": escolha a planilha oficial da medição anterior'); });
      var ano = +med.ref.slice(0, 4), mes = +med.ref.slice(5, 7);

      // ---- Capa: confere que o modelo é a anterior
      var cx = tx(ABA.CAPA), a29 = norm(valor(cx, 'A29', ss).v);
      var mNum = /^(\d+)ª/.exec(a29);
      if (!mNum) av.push('A capa do modelo não diz o número da medição (A29 = "' + a29 + '").');
      else if (+mNum[1] !== N - 1) throw new Error('a planilha escolhida é a ' + mNum[1] + 'ª; para a ' + N + 'ª o modelo é a planilha da ' + (N - 1) + 'ª');
      cx = poe(cx, 'A29', N + 'ª MEDIÇÃO PARCIAL'); cx = poe(cx, 'A33', 'PERÍODO: ' + dBr(med.ini) + ' A ' + dBr(med.fim));
      trocas.push('Capa: ' + N + 'ª e período ' + dBr(med.ini) + ' a ' + dBr(med.fim)); poeTx(ABA.CAPA, cx);

      // ---- Boletim
      var x = tx(ABA[BOL]), texto = {}, K = {}, mexidas = 0;
      for (var r = 13; r <= 148; r++) texto[r] = norm(valor(x, 'B' + r, ss).v);
      var porTexto = {}; Object.keys(texto).forEach(function (r) { if (texto[r]) (porTexto[texto[r]] = porTexto[texto[r]] || []).push(+r); });
      (med.itens || []).forEach(function (it) {
        var lin = it.l;
        if (texto[lin] !== norm(it.d)) {
          var alt = porTexto[norm(it.d)] || [];
          if (alt.length === 1) lin = alt[0];
          else { if (it.k) av.push('Item "' + norm(it.d).slice(0, 60) + '" (' + it.k + ') não achado no Boletim do modelo: ficou de fora.'); return; }
        }
        K[lin] = Number(it.k) || 0;
      });
      var baseL = {}; (med.base || []).forEach(function (b) { baseL[b.l] = b; });
      var difBase = 0, G = {};
      for (r = 13; r <= 148; r++) {
        var vi = valor(x, 'I' + r, ss), vj = valor(x, 'J' + r, ss), vm = valor(x, 'M' + r, ss), vn = valor(x, 'N' + r, ss), vk = valor(x, 'K' + r, ss);
        G[r] = valor(x, 'G' + r, ss).v;
        if (vi.existe && !vi.f && typeof vm.v === 'number' && (typeof vi.v !== 'number' || Math.abs(vi.v - vm.v) > 1e-9)) { x = poe(x, 'I' + r, vm.v); mexidas++; }
        if (vj.existe && !vj.f && typeof vn.v === 'number' && (typeof vj.v !== 'number' || Math.abs(vj.v - vn.v) > 1e-6)) { x = poe(x, 'J' + r, vn.v); mexidas++; }
        var b = baseL[r];
        if (b && typeof vn.v === 'number' && Math.abs((b.n || 0) - vn.v) > 0.01) difBase++;
        if (vk.existe) { var kk = K[r] || 0; if (vk.f || typeof vk.v !== 'number' || Math.abs(vk.v - kk) > 1e-12) { x = poe(x, 'K' + r, kk); mexidas++; } }
      }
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
      x = poe(x, 'F150', extenso(total2)); mexidas++;
      poeTx(ABA[BOL], x);
      trocas.push('Boletim: executado anterior da ' + (N - 1) + 'ª, quantidades do mês e o valor por extenso (' + mexidas + ' células)');

      // ---- memórias: número da medição de cada construtora
      var cit = med.citadas || {}, nMem = 0, semMed = [];
      ORDEM.forEach(function (nome) {
        if (!/^Produto/.test(nome) || !VIS[nome] || !A[ABA[nome]]) return;
        var xm = tx(ABA[nome]), mudou = false;
        for (var r = 12; r <= 40; r++) {
          celulasDaLinha(xm, r).forEach(function (c) {
            var val = valor(xm, c.ref, ss).v, m = /^\s*(\d{3})\/20\d\d\s*$/.exec(String(val == null ? '' : val));
            if (!m) return;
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
          xm = poe(xm, c.ref, norm(v) + ' (ajustada à mão; a regra dá ' + qx(qr) + ')');
          feito = true;
        });
        if (!feito) { av.push(nomeAba + ': quantidade mudada à mão (' + qx(it.k) + '), mas não achei a linha "A MEDIR NESTA MEDIÇÃO"; acerte a memória à mão.'); return; }
        poeTx(ABA[nomeAba], xm);
        trocas.push(nomeAba + ': memória com a quantidade mudada à mão (' + qx(it.k) + '; a regra dá ' + qx(it.kRegra) + ')');
      });
      if (semMed.length) av.push('Sem medição da construtora nesta: ' + semMed.join(', ') + ' (ficou o número anterior).');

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
      else if (atual !== destino) {
        var va = valor(xc, atual, ss), form = va.ftxt;
        if (!achaCel(xc, destino)) av.push('Curva S: a casa ' + destino + ' não existe no modelo; ficou como estava.');
        else {
          xc = poe(xc, atual, va.v); xc = poe(xc, destino, null, form);
          if (/16$/.test(atual) && /16$/.test(destino)) av.push('Curva S: na faixa de cima, confira à mão as linhas de acumulado e percentual do mês.');
          trocas.push('Curva S: o valor do mês saiu de ' + atual + ' (fica o número) e foi para ' + destino);
        }
      }
      if (achaCel(xc, 'R33') && typeof valor(xc, 'R33', ss).v === 'string') xc = poe(xc, 'R33', MESES[mes - 1] + ' / ' + ano);
      poeTx(ABA['CURVA S'], xc);

      // ---- sem valor antigo guardado nas fórmulas: o Excel recalcula ao abrir
      lista.forEach(function (a) {
        if (!/^xl\/worksheets\/sheet\d+\.xml$/.test(a.nome)) return;
        var s = td.decode(a.bytes), s2 = s.replace(/<c r="[A-Z]+\d+"[^>]*[^\/]>[\s\S]*?<\/c>/g, function (cc) {
          if (cc.indexOf('<f') < 0 || /^<c [^>]*? t="/.test(cc)) return cc;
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
