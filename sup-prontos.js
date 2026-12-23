/* PDFs prontos (v456, prancha 15 da proposta geral): as conferências do texto de um PDF feito fora do site. Só regras: não lê arquivo nem grava nada.
 *   SupProntos.analisa(d, X) -> { prod, prodArq, n, mes, ct, pags, ach: [{ r, nv, t, pgs }] }
 *     d: { nome, caminho, P: [texto de cada página], fotos: [impressão de cada JPEG] }
 *     X: { n, iso, cts: [{ id, num: '00709/2021', rot, datas: ['aaaa-mm-dd'], pi, datasOk, pis }] }  (datasOk e pis: os que já valeram e continuam aceitos)
 *     r: a regra; nv: 'erro' (corrigir) ou 'aviso' (ver); pgs: as páginas
 *   SupProntos.ficha(fatos, X) -> { ach, sem, lendo }: o que o PDF diz dos contratos (x.fatos) × o cadastro e o SIAC de agora
 *   SupProntos.cruza(x, outros) -> [ach]: fotos e páginas iguais às de outros arquivos já lidos; x e outros: { nome, n, prod, ct, sig, fotos, pgs }
 *   SupProntos.vale(P, caminho) -> true se as primeiras páginas ou o nome dizem que é um relatório de produto
 *   SupProntos.deNome(caminho) -> { prod, n, mes, ct }: o que o nome do arquivo e o da pasta dizem, sem abrir
 *   SupProntos.partes(lidos, medidos, word) -> [{ prod, ct, t }]: o que falta (medido sem PDF; parte que só está em Word)
 */
(function (raiz) {
  'use strict';
  var MES = ['JANEIRO', 'FEVEREIRO', 'MARÇO', 'ABRIL', 'MAIO', 'JUNHO', 'JULHO', 'AGOSTO', 'SETEMBRO', 'OUTUBRO', 'NOVEMBRO', 'DEZEMBRO'];
  function sa(t) { return String(t || '').normalize('NFD').replace(/[\u0300-\u036f]/g, ''); }
  function mesIdx(t) { t = sa(t).toUpperCase(); for (var i = 0; i < 12; i++) if (sa(MES[i]).indexOf(t) === 0 && t.length >= 3) return i; return -1; }
  function iso(a, m) { return a + '-' + ('0' + (m + 1)).slice(-2) + '-01'; }
  function cod(n, l) { return String(Number(n)) + (l || '').toUpperCase(); }
  function rot(c) { var m = /^(\d+)([A-Z]?)$/.exec(c || ''); return m ? 'P' + (m[1].length < 2 ? '0' : '') + m[1] + m[2] : ''; }
  function lista(p, max) { max = max || 8; return p.slice(0, max).join(', ') + (p.length > max ? ' e mais ' + (p.length - max) : ''); }
  function pl(n, um, varios) { return n + ' ' + (n === 1 ? um : varios); }
  function br(i) { var m = /^(\d{4})-(\d\d)-(\d\d)/.exec(i || ''); return m ? m[3] + '/' + m[2] + '/' + m[1] : ''; }
  function din(v) { return 'R$ ' + Number(v).toFixed(2).replace('.', ',').replace(/\B(?=(\d{3})+(?!\d))/g, '.'); }
  function hash(t) { var h = 0x811c9dc5, g = 5381; for (var i = 0; i < t.length; i++) { h ^= t.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; g = (Math.imul(g, 33) ^ t.charCodeAt(i)) >>> 0; } return h.toString(36) + g.toString(36); }

  function prodDe(t) {
    var m = /PRODUTO\s*:?\s*0*(\d{1,2})(?:\s?-?\s?([A-J]))?(?![0-9A-Za-zÀ-ú])/i.exec(t) || /\bRT\s?P?\s*-\s*0*(\d{1,2})\s?([A-J])?(?![0-9A-Za-zÀ-ú])/i.exec(t);
    return m && Number(m[1]) >= 1 && Number(m[1]) <= 18 ? cod(m[1], m[2]) : '';
  }
  function deNome(caminho) {
    var ps = String(caminho || '').split(/[\\/]/).reverse(), o = { prod: '', n: null, mes: '', ct: '' }, NM = sa(MES.join('|'));
    ps.forEach(function (p, i) {
      var t = i ? p : p.replace(/\.[a-z]+$/i, ''), m;
      if (!o.prod && (m = /(?:PROD(?:UTO)?S?|\bRT|\bP)[\s._-]*0*(\d{1,2})[\s_-]?([A-J])?(?![0-9A-Za-zÀ-ú])/i.exec(t)) && Number(m[1]) >= 1 && Number(m[1]) <= 18) o.prod = cod(m[1], m[2]);
      if (o.n == null && (m = /(?:^|[^\d])(\d{1,3})\s*[ªº°]/.exec(t))) o.n = Number(m[1]);
      if (!o.ct && (m = /\b0*(\d{3})[._\/-](20\d\d)(?!\d)/.exec(t))) o.ct = ('00' + m[1]).slice(-5) + '/' + m[2];
      if (!o.ct && (m = /(?:^|[^\d])02[_ .]?00(\d{3})[_ .\/-](20\d\d)/.exec(t))) o.ct = '00' + m[1] + '/' + m[2];
      if (!o.mes && (m = new RegExp('(' + NM + '|JAN|FEV|MAR|ABR|MAI|JUN|JUL|AGO|SET|OUT|NOV|DEZ)[A-Z]*[\\s._/-]*(20)?(\\d\\d)(?!\\d)', 'i').exec(sa(t)))) { var k = mesIdx(m[1]); if (k >= 0) o.mes = iso('20' + m[3], k); }
    });
    if (o.ct === '00393/2022') o.ct = '';
    return o;
  }
  // "duzentos e sete" -> 207; o que não for número por extenso (ordinal, erro de digitação) volta null e não vira aviso
  var NUM = { um: 1, uma: 1, dois: 2, duas: 2, tres: 3, quatro: 4, cinco: 5, seis: 6, sete: 7, oito: 8, nove: 9, dez: 10, onze: 11, doze: 12, treze: 13, quatorze: 14, catorze: 14, quinze: 15, dezesseis: 16, dezessete: 17, dezoito: 18, dezenove: 19, vinte: 20, trinta: 30, quarenta: 40, cinquenta: 50, sessenta: 60, setenta: 70, oitenta: 80, noventa: 90, cem: 100, cento: 100, duzentos: 200, duzentas: 200, trezentos: 300, trezentas: 300, quatrocentos: 400, quatrocentas: 400, quinhentos: 500, quinhentas: 500, seiscentos: 600, seiscentas: 600, setecentos: 700, setecentas: 700, oitocentos: 800, oitocentas: 800, novecentos: 900, novecentas: 900 };
  function porExtenso(t) {
    var ps = sa(t).toLowerCase().replace(/[^a-z]+/g, ' ').trim().split(' '), tot = 0, par = 0;
    if (!ps[0]) return null;
    for (var i = 0; i < ps.length; i++) { if (ps[i] === 'e') continue; if (ps[i] === 'mil') { tot += (par || 1) * 1000; par = 0; continue; } if (!NUM.hasOwnProperty(ps[i])) return null; par += NUM[ps[i]]; }
    return tot + par;
  }
  function decimais(t) { return t.match(/\d+,\d+/g) || []; }
  // folhas de ensaio com os mesmos números (só muda até 2, em geral a estaca)
  function gemeas(P) {
    var c = []; P.forEach(function (t, i) { var x = decimais(t); if (x.length >= 40) c.push([i + 1, x]); });
    if (c.length > 700) c = c.slice(0, 700);
    var r = [];
    for (var a = 0; a < c.length; a++) for (var b = a + 1; b < c.length; b++) {
      var x = c[a][1], y = c[b][1]; if (Math.abs(x.length - y.length) > 2) continue;
      var m = {}, d = 0, i; for (i = 0; i < x.length; i++) m[x[i]] = (m[x[i]] || 0) + 1;
      for (i = 0; i < y.length; i++) { if (m[y[i]] > 0) m[y[i]]--; else if (++d > 2) break; }
      if (d <= 2) r.push([c[a][0], c[b][0]]);
    }
    return r;
  }
  function pgHash(P) { var o = [], v = {}; P.forEach(function (t) { var x = t.replace(/^\s*\d{1,4}\s*\n/, '').replace(/P[áa]gina\s+\d+(\s+de\s+\d+)?/gi, '').replace(/\s+/g, ' ').trim(); if (x.length < 200) return; var h = hash(x).slice(0, 9); if (!v[h]) { v[h] = 1; o.push(h); } }); return o; }

  var TEC = /^(13|15[A-J]?|17[A-E]?|18[A-B]?)$/;
  function analisa(d, X) {
    var P = d.P || [], ach = [], nm = deNome(d.caminho || d.nome), capa = P.slice(0, 2).join('\n'), add = function (r, nv, t, pgs) { ach.push({ r: r, nv: nv, t: t, pgs: pgs || [] }); };
    var pc = prodDe(P[0] || '') || prodDe(capa), prod = pc || nm.prod, m, i;
    m = new RegExp('(' + MES.join('|') + '|MARCO)\\s*(?:/|-|–|DE)\\s*(20\\d\\d)', 'i').exec(capa); var mes = m ? iso(m[2], mesIdx(m[1])) : '';
    m = /(\d{1,3})\s*[ºª°]\s*(?:RELAT|MEDI)/i.exec(capa); var nC = m ? Number(m[1]) : null;
    // o contrato da obra: o do nome; senão, o único citado no começo além do 393
    var ct = nm.ct; if (!ct && !/^(1|2|5A|5B|7|8A|8B|9)$/.test(prod)) { var cv = {}; (P.slice(0, 12).join('\n').match(/\b0{0,2}\d{3}\/20\d\d\b/g) || []).forEach(function (z) { var q = /(\d{3})\/(20\d\d)$/.exec(z), c0 = (X.cts || []).filter(function (c) { return c.num === '00' + q[1] + '/' + q[2]; })[0]; if (c0 && c0.id !== 'ct-393') cv[c0.num] = 1; }); cv = Object.keys(cv); if (cv.length === 1) ct = cv[0]; }
    if (!P.length || !P.some(function (t) { return t.length > 30; })) add('texto', 'aviso', P.length ? 'Nenhuma página tem texto (é imagem): o site não consegue conferir. Olhe à mão.' : 'O arquivo não tem página.', []);

    // produto, mês e medição da capa
    if (pc && nm.prod && pc !== nm.prod) add('prod', 'erro', 'A capa diz ' + rot(pc) + ', e o nome do arquivo ou da pasta diz ' + rot(nm.prod) + '.', [1]);
    if (mes && X.iso && mes !== X.iso.slice(0, 8) + '01') add('mes', 'erro', 'A capa é de ' + MES[Number(mes.slice(5, 7)) - 1].toLowerCase() + '/' + mes.slice(0, 4) + ', e a ' + X.n + 'ª é de ' + MES[Number(X.iso.slice(5, 7)) - 1].toLowerCase() + '/' + X.iso.slice(0, 4) + '.', [1]);
    if (nC != null && X.n && nC !== X.n) add('mes', 'erro', 'A capa diz ' + nC + 'º relatório, e a medição é a ' + X.n + 'ª.', [1]);

    P.slice(1, 9).forEach(function (t, k) { var q = /\bO\s+(\d{1,3})\s*[ºª°]\s+Relat[óo]rio\s+Mensal/i.exec(t); if (q && X.n && Number(q[1]) !== X.n) add('num', 'erro', 'O texto diz "' + q[1] + 'º Relatório Mensal", e a medição é a ' + X.n + 'ª.', [k + 2]); });

    // erros de geração
    var G = [['Erro! Indicador não definido', /Erro! (?:Indicador|Fonte)/i, 'aviso', 'sumário ou referência com "Erro! Indicador não definido"'], ['valor', /#(?:VALOR!|REF!|N\/D|DIV\/0!|NOME\?|NUM!)/, 'erro', 'fórmula com erro (#VALOR!, #REF!…)'], ['cerca', /####+/, 'erro', 'número que não coube na coluna (####)'], ['nan', /\bnan\b/, 'erro', 'a palavra "nan" no lugar de um número'], ['1900', /\b0?[01]\/01\/1900\b/, 'erro', 'data 01/01/1900 (célula de data vazia)'], ['molde', /\bXX+\/|\[a preencher|clique (?:ou toque )?aqui para/i, 'erro', 'texto do modelo por preencher']];
    G.forEach(function (g) { var pgs = []; P.forEach(function (t, k) { if (g[1].test(t)) pgs.push(k + 1); }); if (pgs.length) add('gera-' + g[0].slice(0, 5).trim().toLowerCase(), g[2], pl(pgs.length, 'página', 'páginas') + ' com ' + g[3] + '.', pgs); });

    // termo de encerramento
    for (i = P.length - 1; i >= Math.max(0, P.length - 6); i--) {
      var tt = P[i].replace(/\s+/g, ' '), te = /(\d{1,4})\s*\(([^)]{3,80})\)\s*(?:p[áa]ginas|folhas)/i.exec(tt); if (!te) continue;
      var de = Number(te[1]), ex = porExtenso(te[2]);
      if (de !== P.length) add('termo', 'aviso', 'O termo de encerramento declara ' + de + ' páginas, e o arquivo tem ' + P.length + '.', [i + 1]);
      if (ex != null && ex !== de) add('termo', 'aviso', 'O termo de encerramento diz ' + de + ' e, por extenso, "' + te[2].trim().toLowerCase() + '".', [i + 1]);
      break;
    }

    // sem conteúdo
    var sc = [], nSc = 0; P.forEach(function (t, k) { var z = t.match(/n[ãa]o\s+dispon[íi]ve(?:l|is)|n[ãa]o\s+informad[oa]s?\b|sem\s+informa[çc][õãa]|n[ãa]o\s+(?:foi|foram)\s+(?:anexad|apresentad|inclu[íi]d)[oa]s?/gi); if (z) { nSc += z.length; sc.push(k + 1); } });
    if (nSc >= 6) add('vazio', P.length <= 60 && nSc >= 10 ? 'erro' : 'aviso', pl(P.length, 'página', 'páginas') + ' e ' + nSc + ' vezes "não foram anexados", "não disponível" ou parecido.', sc);

    // o que o PDF diz de cada contrato (ano, término e PI): só anota; ficha() compara com o cadastro na hora de mostrar
    var fj = {}, por = {}, poe = function (c, k, v, p) { var q = c.id + '|' + k + '|' + v, f = fj[q] = fj[q] || { c: c.id, k: k, v: v, pgs: [] }; if (f.pgs.indexOf(p) < 0) f.pgs.push(p); };
    (X.cts || []).forEach(function (c) { por[c.num.slice(0, 5)] = c; });
    var ant1 = '', doCt = (X.cts || []).filter(function (c) { return ct && c.num === ct; })[0];
    P.forEach(function (t, k) {
      var ns = {}, z, u = t.replace(/\s+/g, ' '), re = /(?:\b(\d\d)\s?)?\b(0\d{4})\/(20\d\d)\b/g;
      while ((z = re.exec(u))) {
        var c = por[z[2]]; if (!c || (z[1] ? z[1] !== '02' : !/(contrato|\bCTs?\b|n[º°.o])[^0-9]{0,25}$/i.test(u.slice(Math.max(0, z.index - 40), z.index)))) continue;   // o mesmo número em outra regional (10 00709/2019) não é este contrato
        ns[c.id] = c; if (c.num !== z[2] + '/' + z[3]) poe(c, 'ano', z[3], k + 1);
      }
      // a lista de dados do contrato que continua na página de baixo, sem repetir o número: só no relatório daquele contrato
      var ks = Object.keys(ns), c1 = ks.length === 1 ? ns[ks[0]] : !ks.length && doCt && ant1 === doCt.id ? doCt : null; ant1 = ks.length === 1 ? ks[0] : ''; if (!c1) return;
      re = /(Inicial[ \t]+d[oe][ \t]+)?T[ÉE]RMINO(?:[ \t]+D[AOE]S?)?(?:[ \t]+(?:SERVI[ÇC]OS|VIG[ÊE]NCIA|EXECU[ÇC][ÃA]O|CONTRATO))?[ \t]*:?[ \t]*(\d\d)\/(\d\d)\/(\d{4})/gi;   // na mesma linha: em tabela, o rótulo é do cabeçalho e a data de baixo pode ser de outra coluna
      while ((z = re.exec(t))) if (!z[1]) poe(c1, 't', z[4] + '-' + z[3] + '-' + z[2], k + 1);
      re = /\(PI\)\s*:?\s*R\$\s*([\d.]+,\d\d)/gi;
      while ((z = re.exec(u))) poe(c1, 'v', Number(z[1].replace(/\./g, '').replace(',', '.')), k + 1);
    });
    var fatos = Object.keys(fj).sort().map(function (k) { return fj[k]; });

    // só nos produtos técnicos: ensaio repetido e data do ensaio
    if (TEC.test(prod)) {
      var gm = gemeas(P); if (gm.length) { var pg = {}; gm.forEach(function (x) { pg[x[0]] = 1; pg[x[1]] = 1; }); add('gemea', 'erro', pl(gm.length, 'par de folhas', 'pares de folhas') + ' com os mesmos números, mudando no máximo a estaca: p. ' + gm.slice(0, 4).map(function (x) { return x[0] + ' e ' + x[1]; }).join('; ') + (gm.length > 4 ? '…' : '') + '.', Object.keys(pg).map(Number)); }
      var fd = [], mi = '', ma = ''; if (X.iso) P.forEach(function (t, k) { var z, re = /\bData\s*:?\s*(\d\d)\/(\d\d)\/(20\d\d)/gi, f = 0; while ((z = re.exec(t))) { var q = z[3] + '-' + z[2] + '-' + z[1]; if (q.slice(0, 7) === X.iso.slice(0, 7) || Number(z[2]) > 12) continue; f = 1; if (!mi || q < mi) mi = q; if (!ma || q > ma) ma = q; } if (f) fd.push(k + 1); });
      if (fd.length) add('data', 'aviso', pl(fd.length, 'folha de ensaio', 'folhas de ensaio') + ' com data fora do mês da medição' + (mi === ma ? ' (' + br(mi) + ')' : ' (de ' + br(mi) + ' a ' + br(ma) + ')') + '.', fd);
    }
    // ficha da ponte sem nota
    if (prod === '9' || prod === '14A') { var sn = []; P.forEach(function (t, k) { var z = /Condi[çc][ãa]o de Conserva[çc][ãa]o\s*:([^\n]*(?:\n[^\n]*)?)/i.exec(t); if (z && !/[1-5]\s*[-–]/.test(z[1])) sn.push(k + 1); }); if (sn.length) add('nota', 'aviso', 'Ficha da ponte sem a nota (1 a 5).', sn); }

    var ph = pgHash(P), ft = d.fotos || [];
    ach.sort(function (a, b) { return (a.nv === 'erro' ? 0 : 1) - (b.nv === 'erro' ? 0 : 1); });
    return { prod: prod, prodArq: nm.prod, n: nC != null ? nC : nm.n, mes: mes || nm.mes, ct: ct, pags: P.length, ach: ach, fatos: fatos, fotos: ft, pgs: ph, sig: hash(P.join('\f') + '|' + P.length + '|' + ft.join() + (P.some(function (t) { return t.length < 15; }) ? '|' + (d.imp || '') : '')) };   // página que é só imagem: entra a impressão dos bytes
  }
  // o que o PDF diz dos contratos × o cadastro e o SIAC de agora. c.lendo: a ficha do SIAC ainda vem; c.sem: não deu para ler (não acusa prazo nem PI)
  function ficha(fatos, X) {
    var por = {}, ach = [], sem = {}, lendo = {}; (X.cts || []).forEach(function (c) { por[c.id] = c; });
    (fatos || []).forEach(function (f) {
      var c = por[f.c]; if (!c) return;
      if (f.k === 'ano') { if (c.num.slice(6) !== f.v) ach.push({ r: 'ficha', nv: 'erro', t: 'O CT ' + c.rot + ' aparece como ' + c.num.slice(0, 5) + '/' + f.v + '; o certo é ' + c.num + '.', pgs: f.pgs }); return; }
      if (c.lendo) { lendo[c.rot] = 1; return; }
      if (c.sem || (f.k === 't' ? !(c.datas || []).length : !c.pi)) { sem[c.rot] = 1; return; }
      if (f.k === 't' && c.datas.concat(c.datasOk || []).indexOf(f.v) < 0) ach.push({ r: 'ficha', nv: X.iso && f.v < X.iso ? 'erro' : 'aviso', t: 'CT ' + c.rot + ' com término em ' + br(f.v) + '; no cadastro de hoje, ' + c.datas.map(br).join(' ou ') + '.', pgs: f.pgs });
      if (f.k === 'v' && ![c.pi].concat(c.pis || []).some(function (q) { return Math.abs(f.v - q) <= 0.05; })) ach.push({ r: 'ficha', nv: 'aviso', t: 'CT ' + c.rot + ' com PI de ' + din(f.v) + '; no cadastro de hoje, ' + din(c.pi) + '.', pgs: f.pgs });
    });
    return { ach: ach, sem: Object.keys(sem), lendo: Object.keys(lendo) };
  }
  function cruza(x, outros) {
    var ach = [], jaF = {}, ft = x.fotos || [], ph = x.pgs || [], iguais = function (a, b) { var s = {}; b.forEach(function (h) { s[h] = 1; }); return a.filter(function (h) { return s[h]; }).length; };
    (outros || []).forEach(function (o) {
      if (o === x) return; var q;
      if (o.n === x.n && o.sig === x.sig) { ach.push({ r: 'dupla', nv: 'aviso', t: 'O conteúdo é igual ao de "' + o.nome + '".', pgs: [] }); return; }
      if (TEC.test(x.prod) && o.n === x.n && o.prod === x.prod && o.pgs && (q = iguais(ph, o.pgs)) >= 10) ach.push({ r: 'copia', nv: 'aviso', t: q + ' páginas com o mesmo texto de "' + o.nome + '", da mesma medição.', pgs: [] });
      if (ft.length >= 10 && o.fotos && o.prod === x.prod && o.n !== x.n && !jaF[o.n] && (q = iguais(ft, o.fotos)) >= 10 && q >= ft.length * 0.1) { jaF[o.n] = 1; ach.push({ r: 'foto', nv: 'erro', t: q + ' fotos iguais às da ' + o.n + 'ª (de ' + ft.length + ' fotos no arquivo).', pgs: [] }); }
      if (TEC.test(x.prod) && ph.length >= 5 && o.pgs && (o.prod !== x.prod || o.n !== x.n) && (q = iguais(ph, o.pgs)) >= 10 && q >= ph.length * 0.3) ach.push({ r: 'copia', nv: 'erro', t: q + ' páginas com o mesmo texto do ' + rot(o.prod) + ' da ' + o.n + 'ª (de ' + ph.length + ' com texto).', pgs: [] });
    });
    return ach;
  }
  function vale(P, caminho) {
    if (prodDe(P[0] || '') || prodDe(P[1] || '')) return true;
    var a = deNome(String(caminho).split(/[\\/]/).pop()).prod, b = deNome(caminho).prod;
    return !!a || b === '9' || b === '14A';
  }
  // lidos: [{ prod, ct }]; medidos: ['06', '15E'] (só os que são feitos fora do site); word: [{ nome, prod, ct }] dos .doc e .docx escolhidos junto
  function partes(lidos, medidos, word) {
    var o = [], ja = {}, tem = function (p, c) { return lidos.some(function (x) { return x.prod === p && (!c || x.ct === c || !x.ct); }); };
    (word || []).forEach(function (w) {
      if (!w.prod || tem(w.prod, w.ct) || ja[w.prod + w.ct]) return; ja[w.prod + w.ct] = 1; ja[w.prod] = 1;
      o.push({ prod: w.prod, ct: w.ct, t: (w.ct ? 'O do CT ' + Number(w.ct.slice(0, 5)) : 'O ' + rot(w.prod)) + ' só está em Word (' + w.nome + '): salve em PDF.' });
    });
    (medidos || []).forEach(function (p) { p = String(p).replace(/^0/, ''); if (!tem(p) && !ja[p]) o.push({ prod: p, ct: '', t: 'O Boletim mede o ' + rot(p) + ', e o PDF dele não está entre os arquivos lidos.' }); });
    return o;
  }
  raiz.SupProntos = { analisa: analisa, cruza: cruza, ficha: ficha, vale: vale, hash: hash, deNome: deNome, partes: partes, porExtenso: porExtenso, rot: rot, V: 1 };
  if (typeof module !== 'undefined' && module.exports) module.exports = raiz.SupProntos;
})(typeof window !== 'undefined' ? window : globalThis);
