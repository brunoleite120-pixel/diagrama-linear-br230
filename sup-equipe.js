/* Comparar com a planilha da equipe (v455, prancha 10 da proposta geral). Só lê: recebe as abas do LeXlsx e não grava nada.
 *   SupEquipe.ler(abas, nomeDoArquivo) -> { n, nNome, linhas: [{ r, d, un, qc, ia, ja, k, lv, m }], total, ant, mem: { '13': { t, li: [{ e, q }], tot } }, geral: { ja, lv } }
 *     geral: a linha TOTAL GERAL da planilha (para conferir com a soma dos itens). Texto ou erro (#REF!) no lugar de um número para a leitura e diz a linha.
 *     n: o número escrito no Boletim ("47ª MEDIÇÃO"); nNome: o do nome do arquivo. ia, ja: executado anterior (quantidade e R$); k, lv: no mês; m: acumulado.
 *     mem: o que a memória de cálculo (abas "Produto …") diz que foi medido naquela medição: a descrição e as linhas.
 *   SupEquipe.comparar(itens, eq) -> { pares: [{ it, eq, dk, dv }], ant: [{ it, eq, d, v, arred }] (v em R$), semPar: [it], sobra: [linha], total, antSite, antEq }
 *     itens: os do Boletim do site (msConta). O par é a mesma linha da planilha com a mesma descrição; se a linha mudou, a descrição igual e única.
 */
(function (raiz) {
  'use strict';
  function num(v) { return typeof v === 'number' && isFinite(v) ? v : null; }
  function vazia(v) { return v == null || (typeof v === 'string' && /^[\s-–—]*$/.test(v)); }
  function txt(v) { return typeof v === 'string' ? v.replace(/\s+/g, ' ').trim() : ''; }
  function norma(d) { return txt(d).toUpperCase().replace(/[^0-9A-ZÀ-Ú]+/g, ' ').trim(); }
  function r2(v) { return Math.round(Number(Number(v).toPrecision(15)) * 100) / 100; }
  function igualQ(a, b) { return Math.abs(a - b) <= 1e-6 * Math.max(1, Math.abs(a), Math.abs(b)); }
  // "PRODUTO 14-C", "Produto 15-E", "PRODUTO 05A -4ª e 5ª ETAPA" -> 14C, 15E, 5A
  function cod(s) { var m = /^PRODUTO\s*0*(\d+)(?:\s*-?\s*([A-Z])(?![A-Za-zÀ-ú]))?/i.exec(txt(s)); return m ? m[1] + (m[2] || '').toUpperCase() : ''; }
  function nMed(v) { var m = /(\d+)\s*[ªa°º]\s*MEDI[ÇC][ÃA]O/i.exec(txt(v)); return m ? Number(m[1]) : null; }

  function boletim(abas) {
    for (var a = 0; a < abas.length; a++) {
      if (!/boletim/i.test(abas[a].nome) || abas[a].oculta) continue;
      var L = abas[a].linhas;
      for (var r = 0; r < Math.min(L.length, 40); r++) {
        var h = (L[r] || []).map(norma), c = { d: -1, qc: -1, un: -1, ia: -1, k: -1, m: -1 };
        for (var j = 0; j < h.length; j++) {
          if (c.d < 0 && /^DESCRI/.test(h[j])) c.d = j;
          else if (c.qc < 0 && /^QTDE/.test(h[j])) c.qc = j;
          else if (c.un < 0 && h[j] === 'UNIDADE') c.un = j;
          else if (c.ia < 0 && /^EXECUTADO ANTERIOR/.test(h[j])) c.ia = j;
          else if (c.k < 0 && /^EXECUTADO NO M/.test(h[j])) c.k = j;
          else if (c.m < 0 && /^ACUMULADO/.test(h[j])) c.m = j;
        }
        if (c.d >= 0 && c.ia >= 0 && c.k >= 0 && c.m >= 0) return { aba: abas[a], c: c, h: r };
      }
    }
    return null;
  }
  function memorias(abas, n) {
    var o = {};
    abas.forEach(function (a) {
      var cd = cod(a.nome); if (!cd || !/^produto/i.test(txt(a.nome))) return;
      var L = a.linhas, h = -1, cP = -1, cM = -1, cS = -1, cQ = -1, cT = -1;
      for (var r = 0; r < Math.min(L.length, 40) && h < 0; r++) {
        var x = (L[r] || []).map(norma), s = x.indexOf('SERVIÇO EXECUTADO'); if (s < 0) continue;
        h = r; cS = s; cP = x.indexOf('PRODUTO'); cQ = s + 1; cT = s + 2; for (var j = 0; j < x.length; j++) if (/^MEDIÇÃO$/.test(x[j])) cM = j;
      }
      if (h < 0 || cM < 0) return;
      var ini = -1; for (r = h + 1; r < L.length; r++) if (nMed((L[r] || [])[cM]) === n) ini = r;   // a última linha desta medição
      if (ini < 0) return;
      while (ini > h + 1 && nMed((L[ini - 1] || [])[cM]) === n) ini--;   // mais de uma linha com o número: começa na primeira
      var t = '', li = [], tot = null;
      for (r = ini; r < L.length; r++) {
        var y = L[r] || [], nn = nMed(y[cM]);
        if (y.some(function (v) { return /MEDIDO ACUMULADO|MEDIDO ANTERIOR|A MEDIR NESTA/i.test(txt(v)); })) break;
        if (nn != null && nn !== n) break;
        if (r === ini && cP >= 0) t = txt(y[cP]);
        var e = txt(y[cS]), q = num(y[cQ]); if (num(y[cT]) != null) tot = (tot || 0) + y[cT];
        if (e || q != null) li.push({ e: e, q: q });
      }
      if (!t && li.length) t = li[0].e;
      if (li.length === 1 && norma(li[0].e) === norma(t)) li = [];   // a linha só repete a descrição
      // a quantidade da linha só vale quando todas têm e a soma é o total (há planilha com "2" na primeira para os dois lotes, e "28" pontos medidos como 12)
      var so = li.reduce(function (s2, z) { return s2 + (z.q || 0); }, 0), vale = li.length && li.every(function (z) { return z.q != null; }) && tot != null && igualQ(so, tot);
      o[cd] = { t: t, li: li.map(function (z) { return vale ? { e: z.e, q: z.q } : { e: z.e }; }), tot: tot };
    });
    return o;
  }
  function ler(abas, nome) {
    var b = boletim(abas); if (!b) throw new Error('não achei o Boletim (com as colunas Executado anterior, Executado no mês e Acumulado)');
    var L = b.aba.linhas, c = b.c, n = null, ls = [], tem = 0, geral = null;
    var COL = [['ia', c.ia, 'Executado anterior'], ['ja', c.ia + 1, 'Executado anterior (R$)'], ['k', c.k, 'Executado no mês'], ['lv', c.k + 1, 'Executado no mês (R$)'], ['m', c.m, 'Acumulado']];
    for (var r = 0; r < b.h && n == null; r++) (L[r] || []).forEach(function (v) { if (n == null) n = nMed(v); });
    for (r = b.h + 1; r < L.length; r++) {
      var x = L[r] || [], d = txt(x[c.d]);
      if (!geral && x.some(function (v) { return /^TOTAL GERAL/i.test(txt(v)); })) { geral = { ja: num(x[c.ia + 1]), lv: num(x[c.k + 1]) }; break; }
      if (!/^(PRODUTO|ESTORNO)/i.test(d)) continue;
      COL.forEach(function (z) { var v = x[z[1]]; if (num(v) == null && !vazia(v)) throw new Error('na linha ' + (r + 1) + ' do Boletim (' + d.slice(0, 40) + '), a coluna ' + z[2] + ' tem "' + String(v).slice(0, 30) + '" no lugar de um número: acerte na planilha e escolha de novo'); });
      var o = { r: r + 1, d: d, un: txt(x[c.un]), qc: num(x[c.qc]), ia: num(x[c.ia]), ja: num(x[c.ia + 1]), k: num(x[c.k]), lv: num(x[c.k + 1]), m: num(x[c.m]) };
      if (o.qc == null && o.ia == null && o.k == null && o.m == null) continue;   // o título do grupo ("PRODUTO 17 - Apoio…"), sem números
      if (o.k != null || o.ia != null) tem++;
      if ((o.k && o.lv == null) || (o.ia && o.ja == null)) throw new Error('a linha ' + (r + 1) + ' do Boletim (' + d.slice(0, 40) + ') tem quantidade e está sem o valor em R$: abra a planilha no Excel, salve e escolha de novo');
      ['ia', 'ja', 'k', 'lv', 'm'].forEach(function (z) { o[z] = o[z] || 0; }); ls.push(o);
    }
    if (!ls.length) throw new Error('o Boletim não tem as linhas dos produtos');
    if (!tem) throw new Error('a planilha está sem os valores das contas: abra no Excel, salve e escolha de novo');
    var mn = /^\s*(\d+)\s*[ªa°º]/i.exec(String(nome || '')), nNome = mn ? Number(mn[1]) : null;
    return { n: n, nNome: nNome, linhas: ls, total: r2(ls.reduce(function (s, y) { return s + y.lv; }, 0)), ant: r2(ls.reduce(function (s, y) { return s + y.ja; }, 0)), mem: n || nNome ? memorias(abas, n || nNome) : {}, geral: geral };
  }
  function comparar(itens, eq) {
    var porL = {}, porD = {}, usada = {}, out = { pares: [], ant: [], semPar: [], sobra: [], total: 0, antSite: 0, antEq: eq.ant };
    eq.linhas.forEach(function (y) { porL[y.r] = y; var k = norma(y.d); porD[k] = porD.hasOwnProperty(k) ? null : y; });
    (itens || []).forEach(function (it) {
      var y = porL[it.l], nd = norma(it.d); if (!y || norma(y.d) !== nd) y = porD[nd] || null;
      out.total += it.lv || 0; out.antSite += it.ja || 0;
      if (!y || usada[y.r]) { if (it.k || it.ia) out.semPar.push(it); return; }
      usada[y.r] = 1;
      var dv = r2(r2(y.lv) - r2(it.lv || 0)), dk = igualQ(y.k, it.k || 0) ? 0 : y.k - (it.k || 0);
      out.pares.push({ it: it, eq: y, dk: dk, dv: Math.abs(dv) <= 0.02 && !dk ? 0 : dv });
      // arredondamento só quando a diferença é pequena na quantidade e não passa de R$ 1,00
      var d = igualQ(y.ia, it.ia || 0) ? 0 : y.ia - (it.ia || 0), v = r2(y.ja - (it.ja || 0));
      if (d || Math.abs(v) > 0.05) out.ant.push({ it: it, eq: y, d: d, v: v, arred: Math.abs(v) <= 1 && Math.abs(d) <= 0.0005 * Math.max(Math.abs(y.ia), Math.abs(it.ia || 0)) });
    });
    eq.linhas.forEach(function (y) { if (!usada[y.r] && (y.k || y.ia)) out.sobra.push(y); });
    out.total = r2(out.total); out.antSite = r2(out.antSite);
    return out;
  }
  raiz.SupEquipe = { ler: ler, comparar: comparar, cod: cod };
  if (typeof module !== 'undefined' && module.exports) module.exports = raiz.SupEquipe;
})(typeof window !== 'undefined' ? window : globalThis);
