/* Leitor de planilha .xlsx no próprio aparelho, sem biblioteca de fora (v310). Carregado só quando alguém importa uma planilha.
 *   LeXlsx.ler(arquivo) -> Promise<{ abas: [{ nome, linhas: [[valor, ...], ...] }] }>
 * Um .xlsx é um zip com arquivos XML: o navegador descompacta (DecompressionStream) e lê o XML (DOMParser).
 * Valores: texto, número ou booleano, como estão na célula (datas chegam como o número do Excel; LeXlsx.data converte).
 */
(function () {
  'use strict';
  function u16(v, o) { return v.getUint16(o, true); }
  function u32(v, o) { return v.getUint32(o, true); }
  function inflar(bytes) {
    if (typeof DecompressionStream !== 'function') return Promise.reject(new Error('este navegador não abre planilhas; atualize o navegador'));
    var ds = new DecompressionStream('deflate-raw');
    var w = ds.writable.getWriter(); w.write(bytes); w.close();
    return new Response(ds.readable).arrayBuffer().then(function (b) { return new Uint8Array(b); });
  }
  // os arquivos do zip pelo diretório central (o fim do arquivo)
  function arquivos(buf) {
    var v = new DataView(buf), n = buf.byteLength, fim = -1;
    for (var i = n - 22; i >= Math.max(0, n - 65557); i--) if (u32(v, i) === 0x06054b50) { fim = i; break; }
    if (fim < 0) throw new Error('o arquivo não é uma planilha .xlsx');
    var qtd = u16(v, fim + 10), p = u32(v, fim + 16), out = {}, td = new TextDecoder();
    for (var k = 0; k < qtd; k++) {
      if (u32(v, p) !== 0x02014b50) throw new Error('planilha danificada');
      var met = u16(v, p + 10), tam = u32(v, p + 20), ln = u16(v, p + 28), le = u16(v, p + 30), lc = u16(v, p + 32), off = u32(v, p + 42);
      var nome = td.decode(new Uint8Array(buf, p + 46, ln));
      var ini = off + 30 + u16(v, off + 26) + u16(v, off + 28);
      out[nome] = { met: met, dados: new Uint8Array(buf, ini, tam) };
      p += 46 + ln + le + lc;
    }
    return out;
  }
  function texto(zip, nome) {
    var a = zip[nome]; if (!a) return Promise.resolve(null);
    var p = a.met === 0 ? Promise.resolve(a.dados) : a.met === 8 ? inflar(a.dados) : Promise.reject(new Error('compressão desconhecida na planilha'));
    return p.then(function (b) { return new TextDecoder().decode(b); });
  }
  function xml(t) { return new DOMParser().parseFromString(t, 'application/xml'); }
  function filhos(el, tag) { var r = []; for (var n = el.firstChild; n; n = n.nextSibling) if (n.nodeType === 1 && n.localName === tag) r.push(n); return r; }
  function txt(el) { var t = el.getElementsByTagNameNS('*', 't'), s = ''; for (var i = 0; i < t.length; i++) s += t[i].textContent; return s; }
  function colIdx(ref) { var m = /^([A-Z]+)/.exec(ref || ''), n = 0; if (!m) return -1; for (var i = 0; i < m[1].length; i++) n = n * 26 + m[1].charCodeAt(i) - 64; return n - 1; }
  function aba(doc, ss) {
    var linhas = [], rows = doc.getElementsByTagNameNS('*', 'row');
    for (var i = 0; i < rows.length; i++) {
      var ri = Number(rows[i].getAttribute('r')) - 1, lin = [], cs = filhos(rows[i], 'c');
      if (!(ri >= 0)) ri = linhas.length;
      for (var j = 0; j < cs.length; j++) {
        var c = cs[j], ci = colIdx(c.getAttribute('r')), t = c.getAttribute('t'), vEl = filhos(c, 'v')[0], v = vEl ? vEl.textContent : null, val;
        if (ci < 0) ci = lin.length;
        if (t === 's') val = v == null ? '' : ss[Number(v)];
        else if (t === 'inlineStr') val = txt(c);
        else if (t === 'str' || t === 'e') val = v == null ? '' : v;
        else if (t === 'b') val = v === '1';
        else val = v == null || v === '' ? null : Number(v);
        lin[ci] = val;
      }
      linhas[ri] = lin;
    }
    for (var k = 0; k < linhas.length; k++) if (!linhas[k]) linhas[k] = [];
    return linhas;
  }
  function ler(arq, quais) {   // quais (opcional): função que recebe o nome da aba e diz se lê as linhas dela (v455)
    return (arq.arrayBuffer ? arq.arrayBuffer() : new Response(arq).arrayBuffer()).then(function (buf) {
      var zip = arquivos(buf);
      return Promise.all([texto(zip, 'xl/workbook.xml'), texto(zip, 'xl/_rels/workbook.xml.rels'), texto(zip, 'xl/sharedStrings.xml')]).then(function (r) {
        if (!r[0]) throw new Error('o arquivo não é uma planilha .xlsx');
        var wb = xml(r[0]), rels = {}, ss = [];
        if (r[1]) Array.prototype.forEach.call(xml(r[1]).getElementsByTagNameNS('*', 'Relationship'), function (x) { rels[x.getAttribute('Id')] = x.getAttribute('Target'); });
        if (r[2]) Array.prototype.forEach.call(xml(r[2]).getElementsByTagNameNS('*', 'si'), function (x) { ss.push(txt(x)); });
        var sh = Array.prototype.map.call(wb.getElementsByTagNameNS('*', 'sheet'), function (x) {
          var id = x.getAttribute('r:id') || x.getAttributeNS('http://schemas.openxmlformats.org/officeDocument/2006/relationships', 'id');
          var alvo = String(rels[id] || '').replace(/^\//, '');
          return { nome: x.getAttribute('name'), arq: /^xl\//.test(alvo) ? alvo : 'xl/' + alvo, oculta: /hidden/i.test(x.getAttribute('state') || '') };
        });
        return Promise.all(sh.map(function (s) { if (quais && !quais(s.nome)) return { nome: s.nome, oculta: s.oculta, linhas: [] }; return texto(zip, s.arq).then(function (t) { return { nome: s.nome, oculta: s.oculta, linhas: t ? aba(xml(t), ss) : [] }; }); }));
      }).then(function (abas) { return { abas: abas }; });
    });
  }
  // número do Excel (dias desde 30/12/1899) ou texto "dd/mm/aaaa" -> "aaaa-mm-dd"
  function data(v) {
    if (typeof v === 'number' && isFinite(v)) { var d = new Date(Math.round((v - 25569) * 864e5)); return d.toISOString().slice(0, 10); }
    var m = /^(\d{1,2})\/(\d{1,2})\/(\d{4})/.exec(String(v || '').trim()); if (m) return m[3] + '-' + ('0' + m[2]).slice(-2) + '-' + ('0' + m[1]).slice(-2);
    m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(v || '').trim()); return m ? m[0] : '';
  }
  window.LeXlsx = { ler: ler, data: data };
})();
