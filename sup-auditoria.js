/* Conferência da planilha da medição da supervisora (v335, etapa 2 da montagem dos relatórios, prancha Sup 18).
 * As 10 regras de auditoria pré-envio do Elaborador da equipe (sistema/excel_engine.py, audit_excel_medicao), refeitas aqui
 * para rodar no próprio aparelho, sobre as abas lidas pelo LeXlsx (valores guardados na planilha, como o Excel deixou):
 *   AUD-01 nº da medição (nome do arquivo × CAPA, RESUMO, Boletim) · AUD-02 período do mês · AUD-03 #REF! e outros erros
 *   AUD-04 restos de outro contrato (MAIA MELO, 203/2019, 517/2018) · AUD-05 valor por extenso × total · AUD-06 soma das linhas
 *   AUD-07 executado anterior × acumulado da anterior · AUD-08 saldo negativo · AUD-09 anterior + mês = acumulado · AUD-10 memória × Boletim
 *   SupAuditoria.auditar(abas, { nome, n, acumAnt }) -> { checks: [{ cod, tit, grau: 'erro'|'aviso'|'ok', det }], status, total, ant, acum, n }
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
      add('AUD-01', 'Número da medição (arquivo × abas)', mis.length ? 'erro' : 'ok', mis.length ? (ctx.n ? 'A medição conferida é a ' : 'O nome do arquivo diz ') + N + 'ª, mas dentro está ' + mis.join(', ') + '.' : 'CAPA, RESUMO e Boletim dizem ' + N + 'ª.');
      var cp = competencia(N), mm = String(cp.m).padStart(2, '0'), pi = Object.keys(pers).filter(function (k) { return pers[k].indexOf('/' + mm + '/' + cp.y) < 0; }).map(function (k) { return k + ' ("' + pers[k] + '")'; });
      add('AUD-02', 'Período do mês', pi.length ? 'erro' : 'ok', pi.length ? 'A ' + N + 'ª é de ' + cp.nome + ', mas o período está: ' + pi.join('; ') + '.' : 'Período de ' + cp.nome + ' nas abas principais.');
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
    if (ctx.gerada) return { checks: out, n: N, erros: out.filter(function (x) { return x.grau === 'erro'; }).length, avisos: out.filter(function (x) { return x.grau === 'aviso'; }).length };
    // 5 a 10, no Boletim
    var bn = abas.map(function (a) { return a.nome; }).filter(function (s) { return /boletim/i.test(s); })[0], res = { total: null, ant: null, acum: null };
    if (bn) {
      var L = A[bn].linhas, mes = null, ant = 0, acu = 0, ext = '', itens = {}, neg = [], mat = [], soma = 0;
      for (var r = 12; r < L.length; r++) {
        var l = L[r] || [], ca = String(l[0] == null ? '' : l[0]).trim().toUpperCase(), cb = String(l[1] == null ? '' : l[1]).trim(), ub = cb.toUpperCase();
        if (ca.indexOf('TOTAL GERAL') >= 0 || ub.indexOf('TOTAL GERAL') >= 0) { ant = nz(l[9]); mes = num(l[11]) != null ? l[11] : null; acu = nz(l[13]); }   // (Neon, fase A) sem valor: total null, não 0
        else if (ca.indexOf('VALOR DESTA MEDI') >= 0) { for (var c = 1; c < 14; c++) if (typeof l[c] === 'string' && l[c].indexOf('(') >= 0) { ext = l[c].trim(); break; } }
        else if (/^(PRODUTO|ESTORNO)/.test(ub)) {
          var qa = l[8], qm = l[10], vm = l[11], qc = l[12], sq = l[14];
          if (num(vm) != null) {
            soma += vm;
            if (Math.abs(vm) > 0.001) { var mc = /PRODUTO\s*([0-9]+[A-Z]?)/.exec(ub), cod = mc ? mc[1] : cb.slice(0, 15); itens[cod] = (itens[cod] || 0) + nz(qm); }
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
      if (ctx.acumAnt != null) add('AUD-07', 'Executado anterior × acumulado da anterior', Math.abs(ant - ctx.acumAnt) > 0.5 ? 'erro' : 'ok', Math.abs(ant - ctx.acumAnt) > 0.5 ? 'O executado anterior é ' + brl(ant) + ' e o acumulado da ' + (N ? (N - 1) + 'ª' : 'anterior') + ' no site é ' + brl(ctx.acumAnt) + '.' : 'Executado anterior igual ao acumulado da anterior (' + brl(ant) + ').');
      else add('AUD-07', 'Executado anterior × acumulado da anterior', 'aviso', 'Sem a medição anterior no site para comparar (executado anterior: ' + brl(ant) + ').');
      add('AUD-08', 'Saldo negativo', neg.length ? 'erro' : 'ok', neg.length ? neg.slice(0, 6).join('; ') + '.' : 'Nenhum produto com saldo negativo.');
      add('AUD-09', 'Anterior + mês = acumulado, linha a linha', mat.length ? 'aviso' : 'ok', mat.length ? mat.length + ' linha(s): ' + mat.slice(0, 5).join('; ') + '.' : 'Todas as linhas fecham.');
      var MAPA = [['01', 'Produto 01'], ['02', 'Produto 02'], ['5A', 'Produto 5A'], ['5B', 'Produto 5B'], ['6', 'Produto 6'], ['7', 'Produto 7'], ['8A', 'Produto 8A'], ['8B', 'Produto 8B']], dif = [];
      MAPA.forEach(function (x) {
        var a = A[x[1]]; if (!a || a.oculta) return;
        var am = null;
        for (var r = 0; r < Math.min(a.linhas.length, 49); r++) (a.linhas[r] || []).slice(0, 13).forEach(function (v, c) { if (typeof v === 'string' && v.toUpperCase().indexOf('A MEDIR NESTA MEDI') >= 0 && num(a.linhas[r][c + 1]) != null) am = a.linhas[r][c + 1]; });
        var k = itens[x[0]] != null ? x[0] : itens['0' + x[0]] != null ? '0' + x[0] : x[0].replace(/^0/, ''), bq = itens[k] || 0;
        if (am != null && Math.abs(am - bq) > 0.05) dif.push(x[1] + ': memória ' + q(am) + ' × Boletim ' + q(bq));
      });
      add('AUD-10', 'Memórias de cálculo × Boletim', dif.length ? 'erro' : 'ok', dif.length ? dif.join('; ') + '.' : 'As memórias visíveis batem com o Boletim.');
    } else add('AUD-05', 'Boletim', 'erro', 'A planilha não tem a aba do Boletim.');
    var ne = out.filter(function (x) { return x.grau === 'erro'; }).length, na = out.filter(function (x) { return x.grau === 'aviso'; }).length;
    return { checks: out, n: N, total: res.total, ant: res.ant, acum: res.acum, erros: ne, avisos: na,
      status: ne ? 'reprovada: corrigir antes do envio' : na ? 'aprovada com ressalvas' : 'aprovada para envio' };
  }
  raiz.SupAuditoria = { auditar: auditar, extensoValor: extensoValor, competencia: competencia };
  if (typeof module !== 'undefined' && module.exports) module.exports = raiz.SupAuditoria;
})(typeof window !== 'undefined' ? window : globalThis);
