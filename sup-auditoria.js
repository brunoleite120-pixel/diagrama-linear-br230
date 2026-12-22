/* Conferência da planilha da medição da supervisora (v335, etapa 2 da montagem dos relatórios, prancha Sup 18).
 * As 10 regras de auditoria pré-envio do Elaborador da equipe (sistema/excel_engine.py, audit_excel_medicao), refeitas aqui
 * para rodar no próprio aparelho, sobre as abas lidas pelo LeXlsx (valores guardados na planilha, como o Excel deixou):
 *   AUD-01 nº da medição (nome do arquivo × CAPA, RESUMO, Boletim) · AUD-02 período do mês · AUD-03 #REF! e outros erros
 *   AUD-04 restos de outro contrato (MAIA MELO, 203/2019, 517/2018) · AUD-05 valor por extenso × total · AUD-06 soma das linhas
 *   AUD-07 executado anterior × acumulado da anterior · AUD-08 saldo negativo · AUD-09 anterior + mês = acumulado · AUD-10 memória × Boletim
 *   SupAuditoria.auditar(abas, { nome, n, acumAnt }) -> { checks: [{ cod, tit, grau: 'erro'|'aviso'|'naoconf'|'ok', det }], status, total, ant, acum, n, naoconf }
 *   v387 (N04): 'naoconf' = não deu para conferir (faltou a aba, a linha ou o valor); não é "em ordem" e não deixa aprovar.
 *   v387 (N05): o dinheiro também fecha: anterior + mês = acumulado, linha a linha e no TOTAL GERAL. AUD-10 confere toda aba "Produto …" visível (P09 e P14 incluídos).
 */
(function (raiz) {
  'use strict';
  var ERROS = ['#REF!', '#VALUE!', '#NAME?', '#DIV/0!', '#N/A', '#NUM!', '#NULL!'];
  var RESTOS = ['MAIA MELO', '203/2019', '517/2018'];
  var MESES = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
  var NUM = { zero: 0, um: 1, uma: 1, dois: 2, duas: 2, 'três': 3, tres: 3, quatro: 4, cinco: 5, seis: 6, sete: 7, oito: 8, nove: 9, dez: 10, onze: 11, doze: 12, treze: 13,
    catorze: 14, quatorze: 14, quinze: 15, dezesseis: 16, dezessete: 17, dezoito: 18, dezenove: 19, vinte: 20, trinta: 30, quarenta: 40, cinquenta: 50, sessenta: 60,
    setenta: 70, oitenta: 80, noventa: 90, cem: 100, cento: 100, duzentos: 200, duzentas: 200, trezentos: 300, trezentas: 300, quatrocentos: 400, quatrocentas: 400,
    quinhentos: 500, quinhentas: 500, seiscentos: 600, seiscentas: 600, setecentos: 700, setecentas: 700, oitocentos: 800, oitocentas: 800, novecentos: 900, novecentas: 900 };
  function col(n) { var s = ''; n++; while (n > 0) { var m = (n - 1) % 26; s = String.fromCharCode(65 + m) + s; n = (n - m - 1) / 26; } return s; }
  function num(v) { return typeof v === 'number' && isFinite(v) ? v : null; }
  function nz(v) { return num(v) == null ? 0 : v; }
  function brl(v) { return 'R$ ' + (Math.round(v * 100) / 100).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 }); }
  function q(v) { return (Math.round(v * 100) / 100).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 }); }
  // "(Quinhentos e trinta e seis mil, ... reais e noventa e cinco centavos)" -> 536656.95; null se não der
  function extensoValor(t) {
    if (!t) return null;
    var c = String(t).toLowerCase().replace(/[().,;]/g, ' ').replace(/\s+/g, ' ').trim(), p = c.split(/\bre(?:al|ais)\b/);   // v343: "um real" também
    if (p.length < 2) return null;
    function inteiro(s) {
      var tot = 0, cur = 0;
      s.split(' ').forEach(function (w) {
        if (!w || w === 'e' || w === 'de') return;
        if (NUM[w] != null) cur += NUM[w];
        else if (w === 'mil') { tot += (cur || 1) * 1000; cur = 0; }
        else if (/^milh(ão|ao|ões|oes)$/.test(w)) { tot += (cur || 1) * 1e6; cur = 0; }
      });
      return tot + cur;
    }
    var cent = p[1].indexOf('centavo') >= 0 ? inteiro(p[1].split('centavo')[0]) : 0;
    return Math.round((inteiro(p[0]) + cent / 100) * 100) / 100;
  }
  function competencia(n) { var m = 7 + (n - 1), y = 2022 + Math.floor(m / 12); m = m % 12; return { y: y, m: m + 1, nome: MESES[m] + '/' + y }; }
  function auditar(abas, ctx) {
    ctx = ctx || {};
    var A = {}, vis = abas.filter(function (a) { return !a.oculta; }); abas.forEach(function (a) { A[a.nome] = a; });
    var out = [], add = function (cod, tit, grau, det) { out.push({ cod: cod, tit: tit, grau: grau, det: det }); };
    var mn = /^(\d+)\s*[ªa°º]/i.exec(String(ctx.nome || '').trim()), nArq = mn ? +mn[1] : null, N = ctx.n || nArq || null;   // (Neon, fase A) a medição pedida vale mais que o número no nome ("2ª via - 47ª…")
    // 1 e 2
    var nums = {}, pers = {};
    ['CAPA', 'RESUMO', 'Boletim nº 01'].forEach(function (sn) {
      var a = A[sn]; if (!a) return;
      for (var r = 0; r < Math.min(a.linhas.length, 39); r++) (a.linhas[r] || []).slice(0, 17).forEach(function (v) {
        if (typeof v !== 'string') return;
        var u = v.toUpperCase(), m = /(\d+)\s*[ªA°º]\s*MEDI[ÇC][ÃA]O/.exec(u);
        if (m && nums[sn] == null) nums[sn] = +m[1];
        if (/PER[ÍI]ODO/.test(u) && u.indexOf('CONTRATO') < 0 && pers[sn] == null) pers[sn] = v.trim();
      });
    });
    if (N) {
      var mis = Object.keys(nums).filter(function (k) { return nums[k] !== N; }).map(function (k) { return k + ': ' + nums[k] + 'ª'; });
      if (!Object.keys(nums).length) add('AUD-01', 'Número da medição (arquivo × abas)', 'naoconf', 'Não achei o número da medição na CAPA, no RESUMO nem no Boletim (faltam as abas ou o título).');   // v387 (N04)
      else add('AUD-01', 'Número da medição (arquivo × abas)', mis.length ? 'erro' : 'ok', mis.length ? (ctx.n ? 'A medição conferida é a ' : 'O nome do arquivo diz ') + N + 'ª, mas dentro está ' + mis.join(', ') + '.' : 'CAPA, RESUMO e Boletim dizem ' + N + 'ª.');
      var cp = competencia(N), mm = String(cp.m).padStart(2, '0'), pi = Object.keys(pers).filter(function (k) { return pers[k].indexOf('/' + mm + '/' + cp.y) < 0; }).map(function (k) { return k + ' ("' + pers[k] + '")'; });
      if (!Object.keys(pers).length) add('AUD-02', 'Período do mês', 'naoconf', 'Não achei a linha do período na CAPA, no RESUMO nem no Boletim.');
      else add('AUD-02', 'Período do mês', pi.length ? 'erro' : 'ok', pi.length ? 'A ' + N + 'ª é de ' + cp.nome + ', mas o período está: ' + pi.join('; ') + '.' : 'Período de ' + cp.nome + ' nas abas principais.');
    } else add('AUD-01', 'Número da medição (arquivo × abas)', 'aviso', 'O nome do arquivo não começa com o número da medição (ex.: "47ª Medição_JUN_2026..."); dentro: ' + (JSON.stringify(nums) || '—') + '.');
    // 3 e 4
    var er = [], rs = [];
    vis.forEach(function (a) {
      for (var r = 0; r < Math.min(a.linhas.length, 199); r++) (a.linhas[r] || []).slice(0, 29).forEach(function (v, c) {
        if (typeof v !== 'string') return;
        var t = v.trim().toUpperCase();
        if (ERROS.indexOf(t) >= 0) er.push(a.nome + '!' + col(c) + (r + 1) + ' (' + t + ')');
        if (r < 44 && c < 19 && RESTOS.some(function (x) { return t.indexOf(x) >= 0; })) rs.push(a.nome + '!' + col(c) + (r + 1) + ': "' + v.trim().slice(0, 50) + '"');
      });
    });
    add('AUD-03', 'Erros de fórmula nas abas visíveis', er.length ? 'erro' : 'ok', er.length ? er.length + ' erro(s): ' + er.slice(0, 10).join(', ') + '.' : 'Nenhum #REF!, #VALUE!, #DIV/0! ou #N/A.');
    add('AUD-04', 'Restos de outro contrato ou modelo antigo', rs.length ? 'aviso' : 'ok', rs.length ? rs.length + ' encontrado(s): ' + rs.slice(0, 8).join('; ') + '.' : 'Nenhuma menção a MAIA MELO, 203/2019 ou 517/2018.');
    // a planilha montada pelo site sai sem os valores das fórmulas (o Excel recalcula ao abrir): de 5 a 10 não dá para conferir aqui
    if (ctx.gerada) return { checks: out, n: N, erros: out.filter(function (x) { return x.grau === 'erro'; }).length, avisos: out.filter(function (x) { return x.grau === 'aviso'; }).length, naoconf: out.filter(function (x) { return x.grau === 'naoconf'; }).length };
    // 5 a 10, no Boletim
    var bn = abas.map(function (a) { return a.nome; }).filter(function (s) { return /boletim/i.test(s); })[0], res = { total: null, ant: null, acum: null };
    if (bn) {
      var L = A[bn].linhas, mes = null, ant = 0, acu = 0, ext = '', itens = {}, neg = [], mat = [], soma = 0, din = [], nLin = 0, temTot = false, va0 = null, vc0 = null, est = 0;   // est (v447): o executado anterior das linhas de ESTORNO
      for (var r = 12; r < L.length; r++) {
        var l = L[r] || [], ca = String(l[0] == null ? '' : l[0]).trim().toUpperCase(), cb = String(l[1] == null ? '' : l[1]).trim(), ub = cb.toUpperCase();
        if (ca.indexOf('TOTAL GERAL') >= 0 || ub.indexOf('TOTAL GERAL') >= 0) { temTot = true; ant = nz(l[9]); mes = num(l[11]) != null ? l[11] : null; acu = nz(l[13]); va0 = num(l[9]); vc0 = num(l[13]); }   // (Neon, fase A) sem valor: total null, não 0
        else if (ca.indexOf('VALOR DESTA MEDI') >= 0) { for (var c = 1; c < 14; c++) if (typeof l[c] === 'string' && l[c].indexOf('(') >= 0) { ext = l[c].trim(); break; } }
        else if (/^(PRODUTO|ESTORNO)/.test(ub)) {
          var qa = l[8], qm = l[10], vm = l[11], qc = l[12], sq = l[14]; nLin++;
          if (ub.indexOf('ESTORNO') === 0) est += nz(l[9]);
          // v387 (N05): o dinheiro da linha fecha (valor anterior + valor do mês = valor acumulado), com 2 centavos de folga do arredondamento
          if (num(l[13]) != null ? Math.abs(nz(l[9]) + nz(vm) - l[13]) > 0.02 : Math.abs(nz(l[9]) + nz(vm)) > 0.02) din.push('linha ' + (r + 1) + ' (' + cb.slice(0, 25) + '): ' + brl(nz(l[9])) + ' + ' + brl(nz(vm)) + ' ≠ ' + (num(l[13]) != null ? brl(l[13]) : 'acumulado em branco'));
          if (num(vm) != null) {
            soma += vm;
            // (Neon, v387) estorno não tem memória própria; "PRODUTO 14-C" = 14C
            if (Math.abs(vm) > 0.001 && ub.indexOf('ESTORNO') !== 0) { var mc = /PRODUTO\s*(\d+)\s*[-_.]?\s*([A-Z])?(?![A-ZÀ-Ú])/.exec(ub), cod = mc ? mc[1] + (mc[2] || '') : cb.slice(0, 15); itens[cod] = (itens[cod] || 0) + nz(qm); }
          }
          if (num(nz(qa)) != null && num(nz(qm)) != null && num(nz(qc)) != null && Math.abs(nz(qa) + nz(qm) - nz(qc)) > 0.05) mat.push('linha ' + (r + 1) + ' (' + cb.slice(0, 25) + '): ' + q(nz(qa)) + ' + ' + q(nz(qm)) + ' ≠ ' + q(nz(qc)));
          if (num(sq) != null && sq < -0.01 && ub.indexOf('ESTORNO') !== 0) neg.push('linha ' + (r + 1) + ' (' + cb.slice(0, 30) + '): saldo ' + q(sq));
        }
      }
      res = { total: mes, ant: ant, acum: acu };
      var pe = extensoValor(ext);
      if (mes == null) {   // (Neon, fase A) sem o valor do TOTAL GERAL as regras 5 e 6 não têm com o que comparar
        add('AUD-05', 'Valor por extenso × valor da medição', 'erro', 'Não achei o valor do TOTAL GERAL no Boletim (a planilha foi salva sem os valores das fórmulas? Abra no Excel e salve).');
        add('AUD-06', 'Soma das linhas × TOTAL GERAL', 'erro', 'Sem o valor do TOTAL GERAL no Boletim; as linhas somam ' + brl(soma) + '.');
      } else if (!ext) add('AUD-05', 'Valor por extenso × valor da medição', 'aviso', 'Não achei a linha do valor por extenso no Boletim.');
      else if (pe == null) add('AUD-05', 'Valor por extenso × valor da medição', 'aviso', 'Não deu para ler o extenso ("' + ext.slice(0, 80) + '"): confira à mão com ' + brl(mes) + '.');
      else add('AUD-05', 'Valor por extenso × valor da medição', Math.abs(pe - Math.round(mes * 100) / 100) > 0.05 ? 'erro' : 'ok', Math.abs(pe - Math.round(mes * 100) / 100) > 0.05 ? 'O Boletim soma ' + brl(mes) + ', mas o extenso diz ' + brl(pe) + '.' : 'O extenso confere com ' + brl(mes) + '.');
      if (mes != null) add('AUD-06', 'Soma das linhas × TOTAL GERAL', Math.abs(soma - mes) > 0.1 ? 'erro' : 'ok', Math.abs(soma - mes) > 0.1 ? 'As linhas somam ' + brl(soma) + ' e o TOTAL GERAL é ' + brl(mes) + '.' : 'As linhas somam o TOTAL GERAL (' + brl(mes) + ').');
      if (ctx.acumAnt != null) add('AUD-07', 'Executado anterior × acumulado da anterior', Math.abs(ant - ctx.acumAnt) > 0.5 ? 'erro' : 'ok', Math.abs(ant - ctx.acumAnt) > 0.5 ? 'O executado anterior é ' + brl(ant) + ' e o acumulado da ' + (N ? (N - 1) + 'ª' : 'anterior') + ' no site é ' + brl(ctx.acumAnt) + '.' + (est && Math.abs(ant + est - ctx.acumAnt) <= 0.5 ? ' A diferença é o estorno (' + brl(est) + '): a fórmula do TOTAL GERAL pula a linha dele.' : '') : 'Executado anterior igual ao acumulado da anterior (' + brl(ant) + ').');
      else add('AUD-07', 'Executado anterior × acumulado da anterior', 'aviso', 'Sem a medição anterior no site para comparar (executado anterior: ' + brl(ant) + ').');
      add('AUD-08', 'Saldo negativo', neg.length ? 'erro' : 'ok', neg.length ? neg.slice(0, 6).join('; ') + '.' : 'Nenhum produto com saldo negativo.');
      var totConf = temTot && mes != null;
      if (totConf && (vc0 != null ? Math.abs(nz(va0) + mes - vc0) > 0.05 : Math.abs(nz(va0) + mes) > 0.05)) din.unshift('TOTAL GERAL: ' + brl(nz(va0)) + ' + ' + brl(mes) + ' ≠ ' + (vc0 != null ? brl(vc0) : 'acumulado em branco'));
      if (!nLin) add('AUD-09', 'Anterior + mês = acumulado, linha a linha', 'naoconf', 'Não achei as linhas dos produtos no Boletim.');
      else if (din.length) add('AUD-09', 'Anterior + mês = acumulado, linha a linha', 'erro', 'O dinheiro não fecha em ' + din.length + ' ponto(s): ' + din.slice(0, 5).join('; ') + '.' + (mat.length ? ' Quantidades: ' + mat.slice(0, 3).join('; ') + '.' : ''));
      else add('AUD-09', 'Anterior + mês = acumulado, linha a linha', mat.length ? 'aviso' : 'ok', mat.length ? mat.length + ' linha(s): ' + mat.slice(0, 5).join('; ') + '.' : 'Todas as linhas fecham, em quantidade e em dinheiro' + (totConf ? ' (e o TOTAL GERAL).' : '.'));
      // v387 (D7 de 14/12): toda aba "Produto …" visível (P09 e P14 também); produto com valor no mês sem memória visível = não deu para conferir
      var cod = function (s) { return String(s).toUpperCase().replace(/^PRODUTO\s*/, '').replace(/[\s\-_.]/g, '').replace(/^0+(?=\d)/, ''); };
      var MAPA = abas.filter(function (a) { return /^produto\s*\d/i.test(a.nome); }).map(function (a) { return [cod(a.nome), a.nome]; }), dif = [], semMem = [], vistos = {};
      MAPA.forEach(function (x) {
        var a = A[x[1]]; if (!a || a.oculta) return;
        var am = null;
        var acha = function (r) { (a.linhas[r] || []).slice(0, 13).forEach(function (v, c) { if (typeof v === 'string' && v.toUpperCase().indexOf('A MEDIR NESTA MEDI') >= 0 && num(a.linhas[r][c + 1]) != null) am = a.linhas[r][c + 1]; }); };
        for (var r = 0; r < Math.min(a.linhas.length, 49); r++) acha(r);
        if (am == null) for (r = 49; r < Math.min(a.linhas.length, 1000); r++) { acha(r); if (am != null) break; }   // v420: o pé do P09 e do P14A fica mais embaixo (linha 85 a 90)
        var bq = 0; Object.keys(itens).forEach(function (k) { if (cod(k) === x[0]) bq += itens[k]; });
        if (am == null) { if (bq) semMem.push(x[1] + ' (sem a linha "A medir nesta medição")'); return; }
        vistos[x[0]] = 1;
        if (Math.abs(am - bq) > 0.05) dif.push(x[1] + ': memória ' + q(am) + ' × Boletim ' + q(bq));
      });
      Object.keys(itens).forEach(function (k) { if (Math.abs(itens[k]) > 0.001 && !vistos[cod(k)] && !semMem.some(function (s) { return cod(s.split(' (')[0]) === cod(k); })) semMem.push('Produto ' + k + ' (sem aba de memória visível)'); });
      if (dif.length) add('AUD-10', 'Memórias de cálculo × Boletim', 'erro', dif.join('; ') + '.' + (semMem.length ? ' Não deu para conferir: ' + semMem.join('; ') + '.' : ''));
      else if (semMem.length) add('AUD-10', 'Memórias de cálculo × Boletim', 'naoconf', 'Não deu para conferir: ' + semMem.join('; ') + '.');
      else add('AUD-10', 'Memórias de cálculo × Boletim', 'ok', 'As memórias de todos os produtos medidos batem com o Boletim.');
    } else add('AUD-05', 'Boletim', 'erro', 'A planilha não tem a aba do Boletim.');
    var ne = out.filter(function (x) { return x.grau === 'erro'; }).length, na = out.filter(function (x) { return x.grau === 'aviso'; }).length, nn = out.filter(function (x) { return x.grau === 'naoconf'; }).length;
    return { checks: out, n: N, total: res.total, ant: res.ant, acum: res.acum, erros: ne, avisos: na, naoconf: nn,
      status: ne ? 'reprovada: corrigir antes do envio' : nn ? 'não aprovada: ' + nn + (nn === 1 ? ' regra não deu para conferir' : ' regras não deram para conferir') : na ? 'aprovada com ressalvas' : 'aprovada para envio' };
  }
  raiz.SupAuditoria = { auditar: auditar, extensoValor: extensoValor, competencia: competencia };
  if (typeof module !== 'undefined' && module.exports) module.exports = raiz.SupAuditoria;
})(typeof window !== 'undefined' ? window : globalThis);
