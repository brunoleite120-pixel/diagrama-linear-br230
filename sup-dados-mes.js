/* F3 (prancha Sup 29, aprovada; 11/12/2026): "Dados do mês", a grade contrato × item do mês da Medição da supervisora.
   Cada linha é um contrato, cada coluna um item do mês (medição da construtora no SIAC, equipe, avaliação, check lists, chuva,
   textos e ICM). Cada casa mostra conferido (verde), copiado · conferir (azul), falta (âmbar), automático (SIAC/ICM) ou não se
   aplica, e leva à página de hoje no contrato, no item e no mês certos. "Começar <mês> copiando <anterior>" faz a cópia de todos
   os contratos de uma vez (a mesma cópia das páginas de hoje: copiaDe + mesGuarda de supervisora.js), com "Escolher o que copiar…"
   e "Desfazer o começo" por contrato, só enquanto ninguém mexeu no que foi copiado (marca "comeco" dentro de sup_mes.dados, com
   uma impressão do que foi copiado). Sem tabela, coluna ou função nova no banco.
   Tudo o que vem de supervisora.js chega pelo objeto x (dmCtx()): este arquivo não guarda dado do banco. */
(function () {
  'use strict';

  // as colunas da prancha, na ordem
  var COLS = [['med', 'Medição da construtora', 'SIAC'], ['equipe', 'Equipe'], ['aval', 'Avaliação'], ['check', 'Check lists'],
    ['chuva', 'Chuva', 'SIAC'], ['textos', 'Textos do mês'], ['icm', 'ICM']];
  var CHECKS = ['check', 'dren', 'amb'];
  // o que a cópia do mês leva (as partes de sup_mes.dados que as páginas de hoje copiam)
  var COPIA = [['equipe', 'Equipes e equipamentos', ['equipe']], ['aval', 'Notas de avaliação', ['aval']],
    ['check', 'Check lists (geral, drenagem e ambiental)', CHECKS], ['textos', 'Textos do mês', ['textos']], ['tec', 'Texto técnico dos Produtos 14', ['tec']]];
  var MARCA = [['equipe', 'Equipe'], ['aval', 'Avaliação'], ['check', 'Check lists'], ['textos', 'Textos do mês']];
  var S = { painel: '', escolha: null, coluna: '', sel: {}, vai: false, pend: false, iso: '', ab: 0 };
  function zera() { S.ab++; S.vai = false; S.pend = false; S.iso = ''; pqZera(); }   // a janela abriu ou fechou
  function fechaQuadro() { S.painel = ''; S.escolha = null; S.coluna = ''; S.sel = {}; }

  // O mês da grade: o da medição da supervisora em montagem (rascunho) ou o seguinte à última fechada. É a única leitura do
  // mês neste arquivo: quando a F1 juntar os seletores de medição, troca-se só aqui.
  function mesDaGrade(x) { var r = x.relRef ? x.relRef() : null; if (r) return { n: r.n, iso: r.iso }; r = x.artRef(); return r ? { n: r.n, iso: r.ref + '-01' } : null; }   // v374: a medição do seletor único (F1)

  function clone(o) { return JSON.parse(JSON.stringify(o)); }
  function cap(t) { return String(t || '').replace(/^./, function (c) { return c.toUpperCase(); }); }
  function rotCt(x, cid) { return 'CT ' + String(x.ctRot(cid) || cid).replace(/^CT\s*/i, '').replace(/^02\s*0*/, '').replace(/\/\d{4}$/, ''); }   // CT 558, como na prancha
  // impressão do que foi copiado (as chaves em ordem, porque o banco guarda o JSON com as chaves em outra ordem)
  function estavel(v) {
    if (Array.isArray(v)) return '[' + v.map(estavel).join(',') + ']';
    if (v && typeof v === 'object') return '{' + Object.keys(v).sort().map(function (k) { return JSON.stringify(k) + ':' + estavel(v[k]); }).join(',') + '}';
    return JSON.stringify(v === undefined ? null : v);
  }
  function impressao(d, ks) {
    var s = estavel(ks.slice().sort().map(function (k) { return [k, d[k] || null]; })), h = 5381;
    for (var i = 0; i < s.length; i++) h = ((h * 33) ^ s.charCodeAt(i)) >>> 0;
    return h.toString(36) + '.' + s.length;
  }
  // o começo ainda está como foi copiado: nenhuma parte conferida nem mudada
  function intacto(d) {
    var m = d && d.comeco;
    return !!(m && Array.isArray(m.ks) && m.ks.length && m.ks.every(function (k) { return d[k] && !d[k].conf; }) && impressao(d, m.ks) === m.h);
  }

  // o estado de uma parte guardada em sup_mes (a mesma regra das páginas de hoje: sem a parte falta; com conf, conferido)
  function estParte(d, k) {
    var p = d && d[k];
    if (!p) return { st: 'falta', txt: 'falta' };
    if (p.conf) return { st: 'ok', txt: 'conferido ✓' };
    return { st: 'copia', txt: (p.fonte && !d.copiadoDe ? 'importado' : p.de === '' ? 'em edição' : 'copiado') + ' · conferir' };
  }
  // a casa: estado, texto e para onde leva
  // v475: a parte sem dado que já foi respondida com "Não tem" em todo relatório que a usa não falta
  function casa(x, cid, col, iso) {
    var o = casa0(x, cid, col, iso), k = { equipe: 'equipe', aval: 'aval', tec: 'tec', txt: 'textos', chuva: 'chuva', icm: 'icm' }[col], l; if (o.st !== 'falta' || !x.ntParte || !(k || col === 'check')) return o;
    if (k) l = [k]; else { var r = x.mesRow(cid, iso), d = r && r.dados, ps = x.partesDe(cid); l = CHECKS.filter(function (z) { return ps.indexOf(z) >= 0 && !(d && d[z]); }); }
    if (!l.length || !l.every(function (z) { return x.ntParte(cid, z, iso); })) return o;
    var c = col === 'check' ? o.ks || [] : [];
    return c.length ? { st: 'copia', txt: 'conferir', tt: 'conferir: ' + c.map(function (z) { return x.PARTE_NOME[z]; }).join(', '), ir: o.ir, av: c[0], ks: c } : { st: 'auto', txt: 'não tem', tt: 'respondido com "Não tem" no relatório', ir: o.ir, av: o.av, pt: o.pt, ks: [] };
  }
  function casa0(x, cid, col, iso) {
    var r = x.mesRow(cid, iso), d = r && r.dados, ps = x.partesDe(cid), o;
    if (col === 'med') {
      var l = x.constr();
      if (!l) return { st: 'ler', txt: 'lendo…' };
      var ns = l.filter(function (m) { return m.c === cid && String(m.ref || '').slice(0, 7) === iso.slice(0, 7); }).map(function (m) { return Number(m.n) || 0; });
      // v376 (melhoria 8): "na MP" (carregada no site) separado de "no SIAC" (Controle Físico lido); com diferença de código, a casa leva à conciliação
      var sei = x.seiDe ? x.seiDe(cid, iso) : null;   // v435: a construtora ainda não pôs a medição no SEI
      if (ns.length && sei && x.seiEnt(iso)) return { st: 'auto', txt: 'saiu fora do SEI', tt: 'o relatório foi entregue com o aviso; o que faltou aparece no mês seguinte', ir: 'textos' };
      if (ns.length && sei) return { st: 'copia', n: Math.max.apply(null, ns), txt: Math.max.apply(null, ns) + 'ª no site · fora do SEI?', tt: 'a medição já está no site e o contrato segue marcado como fora do SEI: confira se é hora de desligar', ir: 'textos' };
      if (!ns.length && sei) return { st: 'auto', txt: 'fora do SEI', tt: 'o 05A ou o 05B sai com o aviso de que a medição ainda não está no SEI', ir: 'textos' };
      if (ns.length) {
        var nM = Math.max.apply(null, ns), k8 = x.concSit ? x.concSit(cid, iso) : null, m8 = k8 && k8.meds ? k8.meds.filter(function (m) { return m.n === nM; })[0] || k8.meds[k8.meds.length - 1] || null : null;
        var sT = !k8 || k8.lendo ? 'SIAC lendo…' : k8.erro ? 'SIAC não leu' : !m8 ? 'SIAC ainda sem a ' + nM + 'ª' : m8.siacServ || m8.siac ? 'SIAC ✓' : 'SIAC aguardando';   // v390 (N19): lido e sem a medição = o SIAC ainda não processou (a MP é a fonte)
        // v390 (N19): sem o SIAC lido a casa não é pronta: lendo = lendo; erro = não leu (Tentar de novo em "Ler de novo")
        if (!k8 || k8.lendo) return { st: 'ler', txt: nM + 'ª na MP ✓ · SIAC lendo…', n: nM, tt: 'a MP está no site; lendo o Controle Físico do SIAC', ir: 'prev:' + cid, pvN: nM };
        if (k8.erro) return { st: 'naolida', txt: nM + 'ª na MP ✓ · SIAC não leu', n: nM, tt: 'não deu para ler o SIAC agora (' + String(k8.erro).slice(0, 120) + '): toque em "Ler de novo" no alto da grade', ir: 'prev:' + cid, pvN: nM };
        // (Neon, 3ª) as diferenças abertas de todas as medições do mês; com diferenças já decididas, a casa continua levando à conciliação
        var ab8 = 0, dc8 = 0; ((k8 && k8.meds) || []).forEach(function (m) { ab8 += m.abertas || 0; dc8 += (m.dif || []).length - (m.abertas || 0); });
        if (ab8) return { st: 'copia', n: nM, dif: ab8, txt: nM + 'ª na MP ✓ · ' + ab8 + (ab8 === 1 ? ' diferença' : ' diferenças'), tt: 'MP e SIAC trazem códigos ou quantidades diferentes: abra para decidir cada uma', ir: 'conc:' + cid };
        if (dc8) return { st: 'ok', n: nM, txt: nM + 'ª na MP ✓ · SIAC ✓ · ' + dc8 + (dc8 === 1 ? ' conciliada' : ' conciliadas'), tt: 'as diferenças entre MP e SIAC já foram decididas: abra para ver ou mudar a decisão', ir: 'conc:' + cid };
        return { st: 'ok', n: nM, esp: sT !== 'SIAC ✓', txt: nM + 'ª na MP ✓ · ' + sT, tt: 'medição da construtora carregada no site (MP) e o Controle Físico do SIAC (abre o Previsto e realizado do contrato nessa medição)', ir: 'prev:' + cid, pvN: nM };
      }
      return ns.length ? null
        : (function () {
          var ant = l.filter(function (m) { return m.c === cid && String(m.ref || '').slice(0, 7) < iso.slice(0, 7); }).map(function (m) { return Number(m.n) || 0; });
          var pa = ant.length ? Math.max.apply(null, ant) : 0;
          return { st: 'falta', txt: 'falta a MP', tt: 'a medição deste mês da construtora ainda não está no banco (abre o Previsto e realizado do contrato)', ir: 'prev:' + cid,
            pvAte: pa, pvFalta: 'A medição de ' + x.mesNome(iso) + ' de ' + x.ctRot(cid) + ' ainda não está no SIAC: a tabela vai ' + (pa ? 'até a ' + pa + 'ª' : 'até a última que houver') + '. Confira o limite antes de copiar ou exportar.' };
        })();
    }
    if (col === 'icm') {
      var t = x.icmDe(cid);
      if (!t) return { st: 'na', txt: 'não se aplica' };
      if (!x.icmLido()) return { st: 'ler', txt: 'lendo…' };
      var tn = t === 'pav' ? 'pavimentado' : 'não pavimentado';
      if (!x.icmTem(iso, t)) return { st: 'falta', txt: 'falta importar', tt: 'falta a planilha do ICMWeb (' + tn + ')', ir: 'icm' };
      var cb = x.icmCobre ? x.icmCobre(cid, iso, t) : { n: 1 };   // v390 (N20): o arquivo do mês tem km deste contrato?
      if (cb == null) return { st: 'ler', txt: 'lendo…', ir: 'icm' };
      if (cb.erro) return { st: 'naolida', txt: 'ICM não leu', tt: 'não deu para ler o ICM do mês (' + String(cb.erro).slice(0, 120) + '): toque em "Ler de novo" no alto da grade', ir: 'icm' };
      // sem km do contrato: no 08A o capítulo diz que não houve levantamento (não barra); no 08B o relatório precisa do levantamento
      if (!cb.n) return t === 'pav' ? { st: 'auto', txt: 'sem levantamento no mês', tt: 'a planilha do ICMWeb (pavimentado) de ' + x.mesNome(iso) + ' não tem km deste contrato: o 08A diz que não houve levantamento', ir: 'icm' }
        : { st: 'falta', txt: 'sem levantamento', tt: 'a planilha do ICMWeb (não pavimentado) de ' + x.mesNome(iso) + ' não tem km deste contrato: o 08B precisa do levantamento', ir: 'icm' };
      return { st: 'auto', txt: 'automático ✓', tt: 'ICM ' + tn + ' importado: ' + cb.n + ' linhas deste contrato (' + String(cb.km).replace('.', ',') + ' km somando os sentidos)', ir: 'icm' };
    }
    if (!x.mesLido()) return { st: 'ler', txt: 'lendo…' };
    if (col === 'chuva') {
      if (d && d.chuva) return { st: 'ok', txt: '✓', tt: 'pluviometria do SIAC', ir: 'siac' };
      if (d && d.chuvaEsc && x.chuvaVelha && x.chuvaVelha(cid, iso)) return { st: 'copia', txt: 'chegou outra', tt: 'a chuva de ' + x.mesNome(x.chuvaVelha(cid, iso)) + ' chegou depois da escolha: confira', ir: 'siac' };   // v451
      if (d && d.chuvaEsc) return { st: 'auto', txt: d.chuvaEsc.esc === 'prox' ? 'fica para depois' : 'usa a anterior', tt: 'decidido' + (d.chuvaEsc.por ? ' por ' + d.chuvaEsc.por : '') + '; o relatório diz isso', ir: 'siac' };   // v448: decidida não é falta (a mesma conta do "O que falta")
      // a mesma regra do "O que falta": só falta quando o contrato já teve chuva no site (v451: não só no mês anterior, que também pode estar esperando)
      return x.chuvaTeve(cid, iso) ? { st: 'falta', txt: 'falta', tt: 'falta a pluviometria do SIAC', ir: 'siac' } : { st: 'na', txt: 'sem no SIAC', tt: 'este contrato não teve chuva no site nos últimos 12 meses', ir: 'siac' };
    }
    if (col === 'equipe') {
      if (ps.indexOf('equipe') < 0) return { st: 'na', txt: x.p14Decidir(cid) ? 'decidir P14' : 'não se aplica', tt: x.foraP14(cid) };
      if (x.opcional(cid) && !(d && d.equipe)) return { st: 'opc', txt: 'opcional', tt: 'nenhum produto da 46ª traz a equipe deste contrato: dá para lançar, mas não falta', ir: 'constr' };
      o = estParte(d, 'equipe'); o.ir = 'constr'; o.ks = ['equipe']; return o;
    }
    if (col === 'aval') {
      if (ps.indexOf('aval') < 0) return { st: 'na', txt: 'não se aplica' };
      o = estParte(d, 'aval'); o.ir = 'aval'; o.av = 'aval'; o.ks = ['aval']; return o;
    }
    if (col === 'check') {
      var ks = CHECKS.filter(function (k) { return ps.indexOf(k) >= 0; });
      if (!ks.length) return { st: 'na', txt: 'não se aplica' };
      var es = ks.map(function (k) { return estParte(d, k); }), fal = ks.filter(function (k, i) { return es[i].st === 'falta'; }), cop = ks.filter(function (k, i) { return es[i].st === 'copia'; });
      o = fal.length ? { st: 'falta', txt: 'falta' } : cop.length ? { st: 'copia', txt: es[ks.indexOf(cop[0])].txt } : { st: 'ok', txt: 'conferido ✓' };
      if (fal.length || cop.length) o.tt = (fal.length ? 'falta: ' + fal.map(function (k) { return x.PARTE_NOME[k]; }).join(', ') : '') + (fal.length && cop.length ? ' · ' : '') + (cop.length ? 'conferir: ' + cop.map(function (k) { return x.PARTE_NOME[k]; }).join(', ') : '');
      o.ir = 'aval'; o.av = fal[0] || cop[0] || 'check'; o.ks = cop; return o;
    }
    if (col === 'textos') {
      var tk = ['tec', 'textos'].filter(function (z) { return ps.indexOf(z) >= 0; });
      if (!tk.length) return { st: 'na', txt: x.p14Decidir(cid) ? 'decidir P14' : 'não se aplica', tt: x.foraP14(cid) };
      // v464: a conservação que também tem um Produto 14 tem os dois textos: vale a pior situação, e a casa abre no que falta
      var te = tk.map(function (z) { return casa(x, cid, z === 'tec' ? 'tec' : 'txt', iso); }), pe = te.filter(function (z) { return z.st === 'falta'; })[0] || te.filter(function (z) { return z.st === 'copia'; })[0] || te[0];
      if (te.length < 2) return pe;
      return { st: pe.st, txt: pe.txt, ir: 'textos', pt: pe.pt, ks: tk.filter(function (z, i) { return te[i].st === 'copia'; }), tt: te.map(function (z) { return (z.pt === 'tec' ? 'texto técnico do P' + x.tecDe(cid) : 'textos do mês') + ': ' + z.txt; }).join(' · ') };
    }
    if (col === 'tec' || col === 'txt') {   // uma parte só (a página do contrato mostra uma linha para cada)
      var k1 = col === 'tec' ? 'tec' : 'textos'; if (ps.indexOf(k1) < 0) return { st: 'na', txt: 'não se aplica' };
      o = estParte(d, k1); o.ir = 'textos'; o.pt = k1; o.ks = [k1]; if (col === 'tec') o.tt = 'texto técnico do Produto ' + x.tecDe(cid); return o;
    }
    return { st: 'na', txt: '' };
  }

  // o que ainda dá para copiar do mês anterior: por contrato, as partes que faltam no mês e existem no anterior
  function copiaveis(x, cid, iso, ks) {
    var r = x.mesRow(cid, iso), d = (r && r.dados) || {};
    return x.partesDe(cid).filter(function (k) {   // v446: nos contratos dos 14, o último mês em que a parte existe
      if ((ks && ks.indexOf(k) < 0) || d[k]) return false;
      var a = x.mesRow(cid, x.mesAntDe(cid, iso, k)); return !!(a && a.dados && a.dados[k]);
    });
  }
  // de que mês (ou meses) sai a cópia: o anterior; nos contratos dos 14 pode ser um mais antigo
  function deMeses(x, iso, l) {
    var o = []; l.forEach(function (c) { c[1].forEach(function (k) { var m = x.mesAntDe(c[0], iso, k); if (o.indexOf(m) < 0) o.push(m); }); });
    o.sort().reverse(); return (o.length ? o : [x.mesSoma(iso, -1)]).map(function (m, i, a) { var n = x.mesNome(m); return i < a.length - 1 && m.slice(0, 4) === a[a.length - 1].slice(0, 4) ? n.replace(/ de \d{4}$/, '') : n; }).join(' e ');
  }
  function partesEscolhidas() {
    if (!S.escolha) return null;
    var ks = []; COPIA.forEach(function (c) { if (S.escolha.p[c[0]]) ks = ks.concat(c[2]); }); return ks;
  }
  function nomesPartes(x, ks) {
    var o = []; COPIA.forEach(function (c) { if (c[2].some(function (k) { return ks.indexOf(k) >= 0; })) o.push(c[1].replace(/ \(.*\)$/, '').toLowerCase()); }); return o.join(', ');
  }

  var CSS = '.sup-dm-volta{margin:0 0 10px}.sup-sel.dm-auto{background:#DCE7FF;color:#1D4ED8}.sup-sel.dm-naoleu{background:#fff;border:1px solid #FCA5A5;color:#B91C1C}' +
    '.sup-dm{display:flex;flex-direction:column;gap:12px}.sup-dm>*{margin:0}' +
    '.sup-dm-bar{display:flex;flex-wrap:wrap;align-items:center;gap:8px 12px}.sup-dm-bar .btn{min-height:36px}.sup-dm-bar .fim{display:flex;flex-wrap:wrap;gap:4px 16px;margin-left:auto}.sup-dm-lk{min-height:32px;padding:0 2px;border:0;background:none;font:inherit;font-size:14px;font-weight:600;color:var(--dnit-2,#1D4F91);cursor:pointer}.sup-dm-lk:hover{text-decoration:underline}.sup-dm-lk:disabled{opacity:.5;cursor:default}.sup-dm-lk:focus-visible{outline:2px solid var(--dnit,#223264);outline-offset:1px;border-radius:4px}' +
    '.sup-dm-seg{display:inline-flex;border:1px solid var(--line,#D5DAE0);border-radius:8px;overflow:hidden;background:#fff}.sup-dm-seg button{min-height:34px;padding:0 13px;border:0;background:#fff;font:inherit;font-size:14px;font-weight:600;color:var(--ink,#1B2330);cursor:pointer}.sup-dm-seg button+button{border-left:1px solid var(--line,#D5DAE0)}.sup-dm-seg button[aria-pressed=true]{background:var(--dnit-suave,#E6EBF7);color:var(--dnit,#223264);font-weight:700}.sup-dm-seg button:focus-visible{outline:2px solid var(--dnit,#223264);outline-offset:-2px}' +
    '.sup-dm{container-type:inline-size}@container (max-width:861px){.sup-dm .sup-desliza{display:block;margin:0 0 6px;font-size:12.5px;color:var(--ink-3)}}.sup-dm-tab{position:relative}.sup-dm-tg button[aria-pressed=true] i{box-shadow:0 0 0 1.5px rgba(255,255,255,.8)}.sup-dm-tab table{table-layout:fixed;min-width:860px;font-size:13.5px}.sup-dm-tab th,.sup-dm-tab td{text-align:center}.sup-dm-tab th{padding:9px 6px;font-size:12.5px;border-bottom-width:1px;white-space:normal;line-height:1.25}.sup-dm-tab td{height:41px;padding:0 4px;vertical-align:middle}.sup-dm-tab tbody tr:last-child td{border-bottom:0}' +
    '.sup-dm-tab th:nth-child(1){width:19%}.sup-dm-tab th:nth-child(2){width:14.5%}.sup-dm-tab th:nth-child(3){width:7.5%}.sup-dm-tab th:nth-child(8){width:11.5%}.sup-dm-tab th:nth-child(9){width:10.5%}.sup-dm-tab th:nth-child(1),.sup-dm-tab td:nth-child(1),.sup-dm-tab th:nth-child(2),.sup-dm-tab td:nth-child(2){text-align:left;padding-left:12px}.sup-dm-tab th:nth-child(2),.sup-dm-tab td:nth-child(2){padding-left:6px}' +
    '.sup-dm-tab td:first-child,.sup-dm-tab th:first-child{position:sticky;left:0;z-index:1;background:var(--panel,#fff)}.sup-dm-tab thead th:first-child{z-index:2;background:#F7F8FA}.sup-dm-tab tr.dm-sem td:first-child b{color:var(--ink-3)}' +
    '.sup-dm-ct{display:flex;align-items:center;gap:7px;width:100%;min-height:34px;border:0;background:none;padding:0;font:inherit;color:var(--ink,#1B2330);text-align:left;cursor:pointer}.sup-dm-ct i{flex:none;width:9px;height:9px;border-radius:3px}.sup-dm-ct b{white-space:nowrap}.sup-dm-ct span{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-size:13px;color:#56606F}.sup-dm-ct:hover b{text-decoration:underline;text-underline-offset:3px}' +
    '.sup-dm-casa{display:inline-flex;align-items:center;justify-content:center;gap:6px;min-width:44px;min-height:34px;border:0;background:none;padding:0;border-radius:8px;font:inherit;color:inherit;cursor:pointer}td:nth-child(2)>.sup-dm-casa{justify-content:flex-start;padding-left:0}.sup-dm-casa:hover{background:var(--dnit-suave,#E6EBF7)}.sup-dm-casa:focus-visible,.sup-dm-ct:focus-visible{outline:2px solid var(--dnit,#223264);outline-offset:-1px}' +
    '.sup-dm-v{color:#166534;font-weight:700}.sup-dm-q{font-size:13px;line-height:1.25;color:#56606F;white-space:nowrap}.sup-dm-p{display:inline-block;padding:2px 10px;border-radius:999px;background:var(--atencao-bg,#FFF4D6);color:var(--atencao-ink,#5C3D00);font-size:13px;line-height:19px;font-weight:700;white-space:nowrap}.sup-dm-p.az{background:var(--dnit-suave,#E6EBF7);color:var(--dnit,#223264)}.sup-dm-p.nl{background:#fff;color:#A3261C;box-shadow:inset 0 0 0 1px #E2A09B}' +
    '.sup-dm-sei{display:inline-flex;align-items:center;justify-content:center;min-width:44px;min-height:34px;cursor:pointer}.sup-dm-sei input{width:18px;height:18px;margin:0;accent-color:var(--dnit,#223264);cursor:inherit}.sup-dm-sei input:focus-visible{outline:2px solid var(--dnit,#223264);outline-offset:2px}' +
    '@media (min-width:701px) and (max-height:980px){.sup-dm{gap:9px}.sup-dm-tab td{height:36px}.sup-dm-tab th{padding:6px}.sup-dm-casa,.sup-dm-ct,.sup-dm-sei{min-height:32px}}' +
    '.sup-dm-cx{max-width:680px;margin:12px 0;padding:14px 16px;background:#fff;border:1px solid var(--line,#D5DAE0);border-radius:12px}.sup-dm-cx.al{border-color:#E0A040;background:#FFFBF2}' +
    '.sup-dm-cx h4{display:flex;flex-wrap:wrap;align-items:baseline;gap:4px 10px;margin:0 0 8px;font-size:16px}.sup-dm-cx h4 span{font-size:12.5px;font-weight:400;color:var(--ink-3)}.sup-dm-cx p{margin:0 0 6px;font-size:13.5px;line-height:1.5}' +
    '.sup-dm-bts{display:flex;flex-wrap:wrap;gap:8px;margin-top:10px}.sup-dm-rot{margin:10px 0 4px;font-size:11px;font-weight:800;letter-spacing:.07em;text-transform:uppercase;color:var(--ink-3)}' +
    '.sup-dm-tg{display:flex;flex-wrap:wrap;gap:6px}.sup-dm-tg button{display:inline-flex;align-items:center;gap:6px;min-height:36px;padding:0 12px;border:1px solid var(--line,#D5DAE0);border-radius:8px;background:#fff;font:inherit;font-size:13.5px;font-weight:600;color:var(--ink-2,#333);cursor:pointer}' +
    '.sup-dm-tg button[aria-pressed=true]{background:var(--dnit,#223264);border-color:var(--dnit,#223264);color:#fff}.sup-dm-tg button:disabled{opacity:.45;cursor:default}.sup-dm-tg i{width:9px;height:9px;border-radius:3px}' +
    '.sup-pq{display:flex;flex-direction:column;gap:12px}.sup-pq-av{display:flex;flex-wrap:wrap;align-items:center;gap:8px 14px;padding:11px 16px;border-radius:10px;background:var(--dnit-suave,#E8EDF7);color:var(--dnit,#223264);font-size:14.5px;line-height:1.45;min-height:56px;box-sizing:border-box}.sup-pq-av>span{flex:1 1 260px}.sup-pq-av.al{background:#FFF1CC;color:#5B3D00}' +
    '.sup-pq-t td{vertical-align:middle;padding:8px 10px}.sup-pq-t th.c,.sup-pq-t td.c{text-align:center}.sup-pq-s{font-size:13px;color:var(--ink-2,#4B5563);line-height:1.4;min-width:170px}.sup-pq-t td.c>small{margin-top:4px}.sup-pq-t tr:has(+.sup-pq-ar) td{border-bottom:0}' +
    '.sup-pq-b{display:inline-flex;gap:6px}.sup-pq-b button{width:52px;height:34px;border:1px solid #AEB6C2;border-radius:8px;background:#fff;font:inherit;font-size:14px;font-weight:700;color:var(--ink,#1F2937);cursor:pointer}.sup-pq-b button:hover:not(:disabled){background:#F6F8FC}.sup-pq-b button[aria-pressed=true]{border:2px solid var(--dnit,#223264);background:var(--dnit-suave,#E8EDF7);color:var(--dnit,#223264)}.sup-pq-b button:focus-visible{outline:2px solid var(--dnit,#223264);outline-offset:2px}.sup-pq-b button:disabled{cursor:default}.sup-pq-b button:disabled:not([aria-pressed=true]){opacity:.5}' +
    '.sup-pq-a{display:flex;flex-wrap:wrap;align-items:center;gap:8px;padding:9px 12px;border-radius:9px;background:#FFF1CC;color:#5B3D00;font-size:14px;line-height:1.4}.sup-pq-a>span{flex:1 1 260px}' +
    '.sup-pq-c{display:flex;flex-direction:column;gap:8px;padding:14px 16px;border:1px solid var(--line,#D5DAE0);border-radius:12px;background:var(--panel,#fff)}.sup-pq-c h4{margin:0;font-size:16px}.sup-pq .sup-nota{margin:0}.sup-pq #supAnxEnv:empty{display:none}' +
    '.sup-pq-f{display:flex;flex-wrap:wrap;gap:10px}.sup-pq-f label{flex:1 1 200px;font-size:13px;color:var(--ink-2,#4B5563)}.sup-pq-f input,.sup-pq-f textarea{display:block;width:100%;box-sizing:border-box;margin-top:4px;min-height:38px;padding:7px 11px;border:1px solid #AEB6C2;border-radius:8px;background:#fff;font:inherit;font-size:14.5px;color:var(--ink,#1F2937)}.sup-pq-x{display:flex;flex-wrap:wrap;align-items:center;gap:8px 12px}.sup-pq-x:empty{display:none}.sup-pq-x .off{opacity:.5;pointer-events:none}.sup-pq-x .sup-anx-up:has(:focus-visible){outline:2px solid var(--dnit,#223264);outline-offset:2px}.sup-pq-1{display:flex;flex-wrap:wrap;align-items:flex-end;gap:8px 12px}.sup-pq-1 .sup-pq-f{flex:3 1 260px}.sup-pq-1 .sup-pq-x{flex:0 1 auto;min-height:38px}.sup-pq.cel .sup-pq-1 .sup-pq-f,.sup-pq.cel .sup-pq-1 .sup-pq-x{flex:1 1 100%}' +
    '.sup-pq-v{align-self:flex-start;min-height:44px;font-size:15px}.sup-pq.cel{gap:8px}.sup-pq-l{list-style:none;margin:0;padding:0}.sup-pq-l li{border-top:1px solid var(--line-2,#E8EBEF)}.sup-pq-l li>div:first-child{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:4px 10px;min-height:56px;font-size:16px}.sup-pq-l small.sup-falta{flex-basis:100%;text-align:right;padding-bottom:6px;font-size:13px}.sup-pq.cel .sup-pq-b button{width:64px;height:44px;font-size:16px}.sup-pq.cel .sup-pq-a{margin-bottom:10px}.sup-pq.cel .sup-pq-a .btn,.sup-pq.cel .sup-pq-x .btn,.sup-pq.cel .sup-pq-av .btn{min-height:44px}.sup-pq-d{display:flex;flex-direction:column;gap:10px;padding:2px 0 14px}.sup-pq-d label{font-size:15px;font-weight:600}.sup-pq-d input,.sup-pq-d textarea{min-height:44px;font-size:16px}.sup-pq.cel .sup-pq-x .btn{flex:1 1 100%;justify-content:center}' +
    '.sup-pq.cel .sup-pq-l .sup-lnk{min-height:44px;margin-left:auto;font-size:14px;text-align:right}.sup-pq-ns{display:flex;align-items:center;justify-content:space-between;gap:10px;margin:-4px 0 4px;font-size:14px;color:var(--ink-2,#4B5563)}.sup-pq-ns .sup-lnk{min-height:44px;font-size:14px}.sup-pq-pe{position:sticky;bottom:-20px;z-index:3;margin:0 -12px;padding:10px 12px;border-top:1px solid var(--line-2,#E8EBEF);background:var(--panel,#fff)}.sup-pq-pe:empty{display:none}.sup-pq-pe .btn{width:100%;min-height:50px;justify-content:center;font-size:16px}' +
    '@media (max-width:700px){.sup-dm .btn,.sup-dm-tg button{min-height:44px}.sup-dm-tab table{table-layout:auto;min-width:0}.sup-dm-tab th{white-space:nowrap;padding:9px 10px}.sup-dm-tab td{height:46px;padding:0 8px;white-space:nowrap}.sup-dm-ct span{display:none}.sup-dm-ct,.sup-dm-casa,.sup-dm-sei,.sup-dm-lk{min-height:44px}.sup-dm-seg button,.sup-dm-bar .btn{min-height:44px}.sup-dm-bar .fim{margin-left:0}}';
  function comCss() {
    if (document.getElementById('sup-dm-css')) return;
    var st = document.createElement('style'); st.id = 'sup-dm-css'; st.textContent = CSS; document.head.appendChild(st);
  }

  function pagina(x) {
    comCss();
    x.msCarrega(); x.mesCarrega(); x.icmCarregaLista();
    var esc = x.esc, M = mesDaGrade(x);
    if (!M) return x.tit('Dados do mês', x.msErr() ? '<span class="sup-falta sup-imp">' + esc(x.msErr()) + '</span>' : 'Lendo a Nossa medição…');
    if (!x.sei || !x.sup3) return x.tit('Dados do mês', 'O site foi atualizado enquanto esta página estava aberta. Recarregue a página para abrir a grade.');   // a grade nova com o resto do site ainda antigo
    if ((S.iso !== M.iso || !x.api.pode() || x.seiEnt(M.iso)) && !S.vai) { S.iso = M.iso; fechaQuadro(); }   // outro mês: o que foi escolhido no anterior não vale aqui
    var iso = M.iso, ant = x.mesSoma(iso, -1), nm = x.mesNome(iso), na = x.mesNome(ant).replace(/ de \d{4}$/, ''), pode = x.api.pode() && !x.seiEnt(iso);   // entregue: só leitura
    x.usarMes(iso);   // as páginas de hoje (e a cópia) trabalham no mês da grade
    var cts = x.cts(), lido = x.mesLido();
    var iniciados = lido ? cts.filter(function (cid) { return x.comecouEm(cid, iso); }) : [];
    var cop = lido ? cts.map(function (cid) { return [cid, copiaveis(x, cid, iso)]; }).filter(function (c) { return c[1].length; }) : [];
    var nCop = cop.reduce(function (a, c) { return a + c[1].length; }, 0), ocup = S.vai || x.ocupado();
    // quem começou e quando (a marca da cópia por esta grade)
    var mk = lido ? cts.map(function (cid) { var r = x.mesRow(cid, iso); return r && r.dados && r.dados.comeco; }).filter(Boolean).sort(function (a, b) { return String(a.em).localeCompare(String(b.em)); })[0] : null;
    // v450 (prancha T04): o alto diz a conta; as ações ficam numa barra, e o que é raro vira link
    var G = lido ? grade(x, iso, pode, ocup) : null, C = G && G.c;
    var sub = !lido ? '' : 'Nos ' + cts.length + ' contratos: ' + (C.ok === C.tot && C.tot ? 'as ' + C.tot + ' prontas' : C.ok + ' de ' + C.tot + ' prontas' + eMais([[C.copia, 'para conferir', 'para conferir'], [C.falta, 'falta', 'faltam'], [C.naolida, 'não leu', 'não leram'], [C.ler, 'lendo', 'lendo']])) + '. A linha do 393 é à parte.' + (x.p14Dec(M.n) ? ' <button type="button" class="sup-dm-lk" data-s="pg" data-v="medsup">Faltam as demandas do mês ›</button>' : '');   // v446
    var h = x.tit('Dados do mês · ' + nm, sub, '<div class="sup-hb"><button type="button" class="btn" data-s="dm-ler" title="Lê de novo o que a rotina do SIAC, o ICM e as páginas do mês já gravaram">Ler de novo</button>' +
      (iniciados.length ? pqBotao(x, iso, pode) : '') + '</div>');   // v449
    // v394 (C4): sem uma leitura válida, a grade não abre (nada de "falta" nem de cópia sobre dados vazios); com a releitura falhando, mostra a última leitura com o aviso
    if (x.mesErr()) h += '<p class="sup-nota sup-falta sup-imp">' + esc(x.mesErr()) + (lido ? ' A grade mostra a última leitura.' : '') + ' Toque em "Ler de novo".</p>';
    if (!lido) return '<div class="sup-dm">' + h + (x.mesErr() ? '' : '<p class="sup-nota">Lendo os meses das construtoras…</p>') + '</div>';

    // antes de começar / o que ainda dá para copiar
    var sc = x.semComeco ? x.semComeco(iso) : '';   // v451: o mês anterior é de uma medição aberta que ainda não começou
    if (!iniciados.length) {
      h += '<section class="sup-dm-cx"><h4>Antes de começar<span>' + esc(cap(na)) + ' é o mês anterior</span></h4>' +
        (cop.length ? '<p>' + esc(cap(nm.replace(/ de \d{4}$/, ''))) + ' ainda não começou. O site copia de ' + esc(deMeses(x, iso, cop)) + ', para os ' + cop.length + ' contratos: equipes e equipamentos, notas de avaliação, check lists, textos do mês e o texto técnico dos Produtos 14. ' +
          'A chuva e a medição de cada construtora aparecem sozinhas quando a rotina do SIAC gravar; o ICM entra quando você importar.</p>' +
          (pode ? '<div class="sup-dm-bts"><button type="button" class="btn primary" data-s="dm-comeca"' + (ocup ? ' disabled' : '') + '>' + (S.vai ? 'Copiando…' : 'Começar ' + esc(nm.replace(/ de \d{4}$/, '')) + ' copiando ' + esc(deMeses(x, iso, cop))) + '</button>' +
            '<button type="button" class="btn" data-s="dm-escolher" aria-expanded="' + (S.painel === 'escolher') + '"' + (ocup ? ' disabled' : '') + '>Escolher o que copiar…</button></div>' : x.seiEnt(iso) ? '' : '<p class="sup-nota">Quem começa o mês: Administrador, engenheiro e auxiliar.</p>')
          : sc ? '<p>' + esc(cap(na)) + ' ainda não começou. Comece ' + esc(na) + ' primeiro: este mês copia dele.</p><div class="sup-dm-bts"><button type="button" class="btn primary" data-s="mes-ir" data-v="' + esc(sc) + '"' + (ocup ? ' disabled' : '') + '>Ir para ' + esc(na) + '</button></div>'
          : '<p>' + esc(cap(na)) + ' não tem dados para copiar. Comece cada contrato na página do item (toque numa casa).</p>') + '</section>';
    }
    var it = pode ? cts.filter(function (cid) { var r = x.mesRow(cid, iso); return intacto(r && r.dados); }) : [], av = pode ? semSei(x, iso) : [], tr = ocup ? ' disabled' : '';
    var bt = function (a, t, p) { return '<button type="button" class="btn" data-s="' + a + '"' + ' aria-expanded="' + (S.painel === p) + '"' + tr + '>' + t + '</button>'; };
    h += '<div class="sup-dm-bar"><span class="sup-dm-seg" role="group" aria-label="Quais contratos">' + [['', 'Todos'], ['1', 'Só pendências']].map(function (o) { return '<button type="button" data-s="dm-pend" data-v="' + o[0] + '" aria-pressed="' + (S.pend === !!o[0]) + '">' + o[1] + '</button>'; }).join('') + '</span>' +
      (av.length ? bt('dm-sei-ab', 'Avisar fora do SEI', 'sei') : '') +
      '<button type="button" class="btn" data-s="pg" data-v="semanais">Relatórios semanais</button><button type="button" class="btn" data-s="pg" data-v="aval">Notas e check lists</button>' +   // v445, v473
      (pode && iniciados.length ? bt('dm-marcar', 'Conferir coluna…', 'marcar') : '') +
      (pode && iniciados.length && (cop.length || it.length) ? '<span class="fim">' + (cop.length ? '<button type="button" class="sup-dm-lk" data-s="dm-escolher" aria-expanded="' + (S.painel === 'escolher') + '" title="De ' + esc(deMeses(x, iso, cop)) + ': ' + nCop + (nCop === 1 ? ' parte' : ' partes') + ' em ' + esc(cop.map(function (c) { return rotCt(x, c[0]); }).join(', ')) + '"' + tr + '>Copiar o que falta…</button>' : '') +
        (it.length ? '<button type="button" class="sup-dm-lk" data-s="dm-desfazer" aria-expanded="' + (S.painel === 'desfazer') + '"' + tr + '>Desfazer o começo</button>' : '') + '</span>' : '') + '</div>';
    if (pode) h += painel(x, iso, na, cop, ocup);

    return '<div class="sup-dm">' + h + '<p class="sup-desliza">Deslize a grade para o lado para ver todos os itens.</p>' + G.html +
      '<p class="sup-nota">Toque numa casa para abrir o contrato naquele item. "Conferir coluna" marca só o que não mudou. "difer." abre a comparação SIAC × medição. A chave "Fora do SEI" vale só para os contratos do P05A e do P05B. ' +
      (mk ? 'O mês começou copiando ' + esc(mk.de ? x.mesNome(mk.de).replace(/ de \d{4}$/, '') : na) + ' em ' + esc(x.dBr(String(mk.em).slice(0, 10)).slice(0, 5)) + ', por ' + esc(String(mk.por || '').split(' ')[0]) + '. ' : '') +
      '<button type="button" class="sup-dm-lk" data-s="dm-ir" data-k="icm">' + (pode ? 'Importar ICM' : 'Ver ICM') + '</button></p></div>';   // v392 (N30)
  }
  function eMais(l) {   // ", 6 para conferir e 16 faltam"
    l = l.filter(function (y) { return y[0]; }).map(function (y) { return y[0] + ' ' + (y[0] === 1 ? y[1] : y[2]); }); return l.length ? (l.length > 1 ? ', ' + l.slice(0, -1).join(', ') : '') + ' e ' + l[l.length - 1] : '';
  }
  // "LCM Construção e Comércio S/A" vira "LCM"; o nome inteiro fica no título
  function empresa(t) {
    t = String(t || '').replace(/\s*\(.*$/, '').trim(); var c = t.replace(/^cons[óo]rcio\s+/i, '').replace(/[\s,-]+(constru|engenharia|com[ée]rcio|infraestrutura|seguran[çc]a|sinaliza|servi[çc]os|pavimenta|terraplen|empreend|ind[úu]stria|obras|ltda|s\/?\.?a\b|eireli).*$/i, '').trim() || t;
    return c.split(' ').map(function (p) { return p.length > 4 && p === p.toUpperCase() && !/\//.test(p) ? p[0] + p.slice(1).toLowerCase() : p; }).join(' ');
  }
  function quieto(t) { return '<span class="sup-dm-q">' + t + '</span>'; }
  var OK = '<span class="sup-dm-v">✓</span>', NAO = quieto('<span aria-hidden="true">—</span><span class="sr-only">não se aplica</span>');
  // a casa curta da prancha: só tem cor o que pede ação
  function curto(x, o, col) {
    var esc = x.esc, pl = function (t, c) { return '<span class="sup-dm-p' + (c ? ' ' + c : '') + '">' + esc(t) + '</span>'; }, n = o.n ? '<b>' + o.n + 'ª</b>' : '', r;
    if (o.st === 'ok') r = OK + (o.esp ? quieto(' aguarda SIAC') : '');
    else if (o.st === 'auto') r = col === 'icm' && /✓/.test(o.txt) ? OK : quieto(/^sem levantamento/.test(o.txt) ? 'sem levant.' : esc(o.txt));
    else if (o.st === 'copia') r = pl(o.dif ? o.dif + ' difer.' : col === 'med' ? 'fora do SEI?' : 'conferir', 'az');
    else if (o.st === 'falta') r = pl(/^sem levantamento/.test(o.txt) ? 'sem levant.' : 'falta');
    else if (o.st === 'naolida') r = pl('não leu', 'nl');
    else if (o.st === 'ler') r = quieto('lendo…');
    else r = !o.txt || o.txt === 'não se aplica' ? NAO : quieto(esc(o.txt));
    return n + r;
  }
  // os contratos que podem levar o aviso "fora do SEI": no P05A ou P05B, sem a medição do mês no site e ainda sem a chave
  function semSei(x, iso) { return x.cts().filter(function (cid) { var m = x.sei.vale(cid, iso) ? x.sei.mps(cid, iso) : null; return m && !m.length && !x.seiDe(cid, iso); }); }
  function pendente(st) { return st === 'copia' || st === 'falta' || st === 'naolida' || st === 'ler'; }
  function grade(x, iso, pode, ocup) {
    var esc = x.esc, c = { ok: 0, copia: 0, falta: 0, naolida: 0, ler: 0, tot: 0 }, mostra = 0;
    var bt = function (at, tt, txt, d) { return '<button type="button" class="sup-dm-casa" ' + at + ' title="' + esc(tt) + '" aria-label="' + esc(tt + (txt ? ': ' + txt : '')) + '">' + d + '</button>'; };
    // a supervisão em cima: o que é nosso no mês (chuva, equipe e plano), à parte da conta
    var s3 = x.sup3(iso), lin = '', ps3 = s3.dias < s3.nd || !s3.plano, v3 = 'data-s="pg" data-v="s393"';
    if (!S.pend || ps3) { mostra++; lin += '<tr><td role="rowheader"><button type="button" class="sup-dm-ct" ' + v3 + ' title="Diário da supervisora: chuva, equipe e plano de trabalho"><i style="background:var(--dnit,#223264)"></i><b>CT 393</b><span>supervisão</span></button></td><td>' + NAO + '</td><td>' + NAO + '</td><td>' +
      bt(v3, 'Equipe da supervisora' + (s3.retrato ? ', guardada para o mês' : ', a de hoje: o retrato do mês ainda não foi guardado'), s3.pess + (s3.pess === 1 ? ' pessoa' : ' pessoas'), quieto(s3.pess + (s3.pess === 1 ? ' pessoa' : ' pessoas'))) + '</td><td>' + NAO + '</td><td>' + NAO + '</td><td>' +
      bt(v3, 'Chuva da supervisão', s3.dias + ' de ' + s3.nd + ' dias', s3.dias >= s3.nd ? OK : '<span class="sup-dm-p">' + (s3.dias ? s3.dias + ' de ' + s3.nd : 'falta') + '</span>') + '</td><td>' +
      bt(v3, 'Plano de trabalho', s3.plano ? 'conferido' : 'conferir o realizado', s3.plano ? OK : quieto('plano: conferir')) + '</td><td>' + NAO + '</td></tr>'; }
    x.cts().forEach(function (cid) {
      var r = x.mesRow(cid, iso), quem = r && r.por ? 'salvo por ' + r.por + (r.em ? ' em ' + x.dBr(String(r.em).slice(0, 10)) : '') : '', pend = false, cel = [];
      COLS.forEach(function (k) {
        var o = casa(x, cid, k[0], iso), dec = o.txt === 'decidir P14';
        if (o.st === 'auto') { c.ok++; c.tot++; } else if (c[o.st] != null) { c[o.st]++; c.tot++; }
        if (pendente(o.st) || dec) pend = true;
        var tt = [k[1] + ' · ' + x.ctRot(cid), o.tt || '', k[0] !== 'med' && k[0] !== 'icm' && o.st !== 'na' ? quem : ''].filter(Boolean).join(' · '), d = curto(x, o, k[0]);
        cel.push(o.ir ? bt('data-s="dm-ir" data-k="' + k[0] + '" data-cid="' + esc(cid) + '"', tt, o.txt, d) : dec ? bt('data-s="pg" data-v="medsup"', k[1] + ' · ' + x.ctRot(cid) + ' · decidir as demandas do mês em Nossa medição', o.txt, d) : d);
      });
      if (S.pend && !pend) return;
      mostra++;
      // a chave "fora do SEI": só onde vale e enquanto falta a medição (ligada, continua à vista para desligar)
      var on = !!x.seiDe(cid, iso), mp = x.sei.vale(cid, iso) ? x.sei.mps(cid, iso) : null, tSei = 'A medição de ' + x.ctRot(cid) + ' ainda não está no SEI';
      cel.splice(1, 0, on || (mp && !mp.length) ? '<label class="sup-dm-sei" title="' + esc(tSei) + '"><input type="checkbox" data-s="dm-sei" data-cid="' + esc(cid) + '" aria-label="' + esc(tSei) + '"' + (on ? ' checked' : '') + (pode && !ocup ? '' : ' disabled') + '></label>' : NAO);
      lin += '<tr' + (x.comecouEm(cid, iso) ? '' : ' class="dm-sem"') + '><td role="rowheader"><button type="button" class="sup-dm-ct" data-s="dm-ct" data-cid="' + esc(cid) + '" title="' + esc(x.ctRot(cid) + ' · ' + x.executora(cid)) + ': tudo do contrato no mês"><i style="background:' + x.ctCorDe(cid) + '"></i><b>' + esc(rotCt(x, cid)) + '</b><span>' + esc(empresa(x.executora(cid))) + '</span></button></td><td>' + cel.join('</td><td>') + '</td></tr>';
    });
    return { c: c, html: mostra ? '<div class="sup-tab sup-dm-tab"><table><thead><tr>' + ['Contrato', 'Medição (SIAC)', 'Fora do SEI', 'Equipe', 'Notas', 'Check lists', 'Chuva', 'Textos', 'ICM'].map(function (t) { return '<th scope="col">' + t + '</th>'; }).join('') + '</tr></thead><tbody>' + lin + '</tbody></table></div>' : '<p class="sup-nota">Nenhuma pendência neste mês.</p>' };
  }
  // continua igual ao que foi copiado? As respostas do mês (km, ensaio e OAE) não contam: alguém já as deu, uma a uma
  function igualCopia(x, cid, iso, k) {
    var r = x.mesRow(cid, iso), d = r && r.dados, p = d && d[k]; if (!p || p.fonte || p.de === '') return false;   // importado, ou começado em branco: não é cópia
    var de = p.de || (d.comeco && d.comeco.de) || d.copiadoDe || x.mesSoma(iso, -1), a = x.mesRow(cid, de); if (!a || !a.dados || !a.dados[k]) return false;
    // a mesma limpeza de quando alguém salva a página do contrato: espaço, pontuação e nota em texto não contam como mudança
    var c = k === 'textos' ? x.trocaMes(a.dados[k], de, iso) : a.dados[k], limpa = function (o) { var t = {}; t[k] = clone(o); o = x.mesLimpa(t)[k]; ['conf', 'de', 'fonte', 'bdpNao', 'ctrl', 'ctrlTxt', 'oaeTeve', 'oae', 'siac'].forEach(function (q) { delete o[q]; }); return estavel(o); };
    return !!c && limpa(c) === limpa(p);
  }
  // o que "Conferir coluna" pode marcar: { cid, ks } sem mudança; e os que mudaram, para olhar um por um
  function alvosCol(x, iso, col) {
    var r = { l: [], mud: [] };
    x.cts().forEach(function (cid) { var o = casa(x, cid, col, iso); if (o.st !== 'copia') return; var ks = (o.ks || []).filter(function (k) { return igualCopia(x, cid, iso, k); }); if (ks.length && ks.length === o.ks.length) r.l.push({ cid: cid, ks: ks }); else r.mud.push(cid); });   // um check list mudou: o contrato inteiro fica para olhar
    return r;
  }

  // os painéis dentro da página: escolher o que copiar, marcar a coluna e desfazer o começo (confirmação sem janela do navegador)
  function painel(x, iso, na, cop, ocup) {
    var esc = x.esc;
    if (S.painel === 'escolher' && S.escolha) {
      var ks = partesEscolhidas(), alvo = cop.filter(function (c) { return S.escolha.c[c[0]] && copiaveis(x, c[0], iso, ks).length; });
      return '<section class="sup-dm-cx" aria-label="Escolher o que copiar"><h4>Escolher o que copiar<span>de ' + esc(deMeses(x, iso, cop)) + '; nada do que já está no mês é trocado</span></h4>' +
        '<div class="sup-dm-rot">O quê</div><div class="sup-dm-tg">' + COPIA.map(function (c) {
          return '<button type="button" data-s="dm-ck" data-t="p" data-v="' + c[0] + '" aria-pressed="' + !!S.escolha.p[c[0]] + '">' + esc(c[1]) + '</button>';
        }).join('') + '</div>' +
        '<div class="sup-dm-rot">Para quais contratos</div><div class="sup-dm-tg">' + cop.map(function (c) {
          return '<button type="button" data-s="dm-ck" data-t="c" data-v="' + esc(c[0]) + '" aria-pressed="' + !!S.escolha.c[c[0]] + '" title="' + esc(nomesPartes(x, c[1])) + '"><i style="background:' + x.ctCorDe(c[0]) + '"></i>' + esc(rotCt(x, c[0])) + '</button>';
        }).join('') + '</div>' +
        '<div class="sup-dm-bts"><button type="button" class="btn primary" data-s="dm-copiar"' + (ocup || !alvo.length ? ' disabled' : '') + '>' + (S.vai ? 'Copiando…' : alvo.length ? 'Copiar para ' + alvo.length + (alvo.length === 1 ? ' contrato' : ' contratos') : 'Nada a copiar com esta escolha') + '</button>' +
        '<button type="button" class="btn" data-s="dm-fecha">Cancelar</button></div></section>';
    }
    if (S.painel === 'marcar') {
      var col = S.coluna, A = col ? alvosCol(x, iso, col) : null, nA = A ? A.l.length : 0, nomeCol = col ? MARCA.filter(function (m) { return m[0] === col; })[0][1] : '';
      return '<section class="sup-dm-cx al" aria-label="Conferir coluna"><h4>Conferir coluna<span>marca só o que continua igual ao mês anterior</span></h4>' +
        '<div class="sup-dm-tg">' + MARCA.map(function (m) {
          var y = alvosCol(x, iso, m[0]), n = y.l.length;
          return '<button type="button" data-s="dm-col" data-v="' + m[0] + '" aria-pressed="' + (col === m[0]) + '"' + (n || y.mud.length ? '' : ' disabled') + '>' + esc(m[1]) + ' · ' + n + '</button>';
        }).join('') + '</div>' +
        (col ? (nA ? '<p style="margin-top:10px">Marcar <b>' + esc(nomeCol) + '</b> como conferido em <b>' + nA + (nA === 1 ? ' contrato' : ' contratos') + '</b>: ' + esc(A.l.map(function (y) { return rotCt(x, y.cid); }).join(', ')) + '. ' +
          'Quer dizer que alguém olhou cada um; o seu nome fica como quem salvou. Depois disso, "Desfazer o começo" deixa de valer nesses contratos.</p>' : '') +
          (A.mud.length ? '<p' + (nA ? '' : ' style="margin-top:10px"') + '><b>Para olhar um por um:</b> ' + esc(eJunta(A.mud.map(function (cid) { return rotCt(x, cid); }))) + (A.mud.length === 1 ? ' está diferente do mês de onde veio (mudou aqui ou lá depois da cópia, ou foi importado)' : ' estão diferentes do mês de onde vieram (mudaram aqui ou lá depois da cópia, ou foram importados)') + '. Toque na casa para abrir e conferir.</p>' : '') : '<p class="sup-nota" style="margin-top:10px">Escolha a coluna.</p>') +
        '<div class="sup-dm-bts">' + (nA ? '<button type="button" class="btn primary" data-s="dm-marca-ok"' + (ocup ? ' disabled' : '') + '>' + (S.vai ? 'Marcando…' : 'Marcar ' + nA + ' como conferido' + (nA === 1 ? '' : 's')) + '</button>' : '') +
        '<button type="button" class="btn" data-s="dm-fecha">Cancelar</button></div></section>';
    }
    var chips = function (l, tt) { return '<div class="sup-dm-tg">' + l.map(function (cid) { return '<button type="button" data-s="dm-sel" data-v="' + esc(cid) + '" aria-pressed="' + !!S.sel[cid] + '"' + (tt ? ' title="' + esc(tt(cid)) + '"' : '') + '><i style="background:' + x.ctCorDe(cid) + '"></i>' + esc(rotCt(x, cid)) + '</button>'; }).join('') + '</div>'; };
    if (S.painel === 'sei') {   // a chave de todos de uma vez; a de cada contrato continua na coluna
      var ls = semSei(x, iso), ns = ls.filter(function (cid) { return S.sel[cid]; }).length; if (!ls.length) { S.painel = ''; return ''; }
      return '<section class="sup-dm-cx" aria-label="Avisar fora do SEI"><h4>Medição de ' + esc(x.mesNome(iso).replace(/ de \d{4}$/, '')) + ' fora do SEI<span>contratos do P05A e do P05B sem a medição do mês no site</span></h4>' + chips(ls) +
        '<p style="margin-top:10px">O capítulo de cada contrato sai com o aviso de que a medição ainda não está no SEI. O diário e o controle tecnológico ficam para o relatório seguinte; as fotos vão neste, tiradas dos semanais. A chuva continua faltando.</p>' +
        '<div class="sup-dm-bts"><button type="button" class="btn primary" data-s="dm-sei-ok"' + (ocup || !ns ? ' disabled' : '') + '>' + (S.vai ? 'Gravando…' : ns ? 'Usar o aviso em ' + ns + (ns === 1 ? ' contrato' : ' contratos') : 'Escolha os contratos') + '</button><button type="button" class="btn" data-s="dm-fecha">Cancelar</button></div></section>';
    }
    if (S.painel === 'desfazer') {
      var li = x.cts().filter(function (cid) { var r = x.mesRow(cid, iso); return intacto(r && r.dados); }), nd = li.filter(function (cid) { return S.sel[cid]; }).length; if (!li.length) { S.painel = ''; return ''; }
      return '<section class="sup-dm-cx al" aria-label="Desfazer o começo"><h4>Desfazer o começo<span>só onde ninguém conferiu nem mudou o que foi copiado</span></h4>' + chips(li, function (cid) { return nomesPartes(x, x.mesRow(cid, iso).dados.comeco.ks); }) +
        '<p style="margin-top:10px">Tira de ' + esc(x.mesNome(iso)) + ' o que foi copiado do mês anterior nos contratos escolhidos. A chuva e o resto do mês ficam.</p>' +
        '<div class="sup-dm-bts"><button type="button" class="btn primary" data-s="dm-desfaz-ok"' + (ocup || !nd ? ' disabled' : '') + '>' + (S.vai ? 'Desfazendo…' : nd ? 'Desfazer em ' + nd + (nd === 1 ? ' contrato' : ' contratos') : 'Escolha os contratos') + '</button>' +
        '<button type="button" class="btn" data-s="dm-fecha">Não</button></div></section>';
    }
    return '';
  }

  // grava um contrato por vez, no mês da grade (mesGuarda grava no mês da tela; se a tela trocar de mês no meio, para)
  function emFila(x, iso, lista, fazer, fim) {
    var ok = [], er = [];
    var ab0 = x.abre(), ab = S.ab;   // fechou a janela no meio: esta fila para no contrato em curso e não mexe na abertura nova
    S.vai = true; x.setOcupado(true); x.desenha('manter');
    lista.reduce(function (p, cid) {
      return p.then(function () {
        if (S.ab !== ab) return null;
        if (x.mesSel() !== iso) { er.push(rotCt(x, cid) + ': a tela trocou de mês'); return null; }
        var r = x.mesRow(cid, iso), d = fazer(cid, r);
        if (!d) return null;
        return x.mesGuarda(cid, d, r ? r.versao : 0).then(function () { ok.push(cid); if (x.abre() !== ab0) x.relerMes(); else x.gravou(); }, function (e) { er.push(rotCt(x, cid) + ': ' + x.erroTxt(e)); });
      }).catch(function (e) { er.push(rotCt(x, cid) + ': ' + (x.erroTxt(e) || 'erro')); });
    }, Promise.resolve()).then(function () {
      if (S.ab !== ab) { x.sei.limpa(); if (ok.length < lista.length) x.api.toast('A janela foi fechada: gravou em ' + ok.length + ' de ' + lista.length + ' contratos.' + (er.length ? ' Não deu em ' + er.join('; ') + '.' : ''), 7000); return; }
      S.vai = false; x.setOcupado(false);
      fim(ok, er);
      if (er.length) { x.api.toast('Não deu em ' + er.join('; ') + '.', 8000); x.relerMes(); }
      x.desenhaFora(); foca('.sup-dm-seg button', true);
    });
  }
  function copiar(x, iso, ks, cts) {
    var ant = x.mesSoma(iso, -1), agora = new Date().toISOString(), quem = x.api.nome();
    var l = cts.filter(function (cid) { return copiaveis(x, cid, iso, ks).length; });
    if (!l.length || S.vai || x.ocupado() || !x.api.pode()) return;
    var deTxt = deMeses(x, iso, l.map(function (cid) { return [cid, copiaveis(x, cid, iso, ks)]; }));
    emFila(x, iso, l, function (cid, r) {
      var add = copiaveis(x, cid, iso, ks), antC = x.mesAntDe(cid, iso, add[0]), a = x.mesRow(cid, antC);
      if (!a || !add.length) return null;
      var c = x.copiaDe(cid, a.dados, antC), d = clone((r && r.dados) || {}), m0 = d.comeco, junta = intacto(d);
      add = add.filter(function (k) { if (!c[k]) return false; d[k] = c[k]; return true; });
      if (!add.length) return null;
      if (!d.copiadoDe) d.copiadoDe = antC;
      var todas = (junta ? m0.ks : []).concat(add.filter(function (k) { return !junta || m0.ks.indexOf(k) < 0; }));
      d.comeco = { de: antC, por: quem, em: agora, ks: todas };
      d.comeco.h = impressao(d, todas);
      return d;
    }, function (ok) {
      S.painel = ''; S.escolha = null;
      x.api.toast(ok.length ? cap(x.mesNome(iso)) + ': copiado de ' + deTxt + ' em ' + ok.length + (ok.length === 1 ? ' contrato' : ' contratos') + '. As casas azuis pedem conferência.' : 'Nada foi copiado.', 6000);
    });
  }
  function desfazer(x, iso, l) {
    if (!l.length || S.vai || x.ocupado() || !x.api.pode()) return;
    emFila(x, iso, l, function (c, r) {
      if (!r || !intacto(r.dados)) return null;
      var d = clone(r.dados);
      d.comeco.ks.forEach(function (k) { delete d[k]; });
      delete d.comeco;
      if (!x.partesDe(c).some(function (k) { return d[k]; })) delete d.copiadoDe;
      return d;
    }, function (ok) {
      S.painel = ''; S.sel = {};
      if (ok.length) x.api.toast('Começo desfeito em ' + eJunta(ok.map(function (c) { return rotCt(x, c); })) + '.', 5000);
    });
  }
  function avisar(x, iso, l) {
    if (!l.length || S.vai || x.ocupado() || !x.api.pode()) return; if (!x.sei.livre()) { x.api.toast('Espere terminar o que está sendo montado, enviado ou editado.', 4000); return; }
    var q = { por: x.api.nome(), em: new Date().toISOString() };
    emFila(x, iso, l, function (cid, r) {
      if (semSei(x, iso).indexOf(cid) < 0) return null;   // a medição chegou, ou alguém já ligou
      var d = clone((r && r.dados) || {}); d.sei = { fora: true, fotos: d.sei && d.sei.fotos === 'depois' ? 'depois' : 'anexo', por: q.por, em: q.em }; return d;
    }, function (ok) {
      S.painel = ''; S.sel = {}; x.sei.limpa();
      if (ok.length) x.api.toast('Aviso "fora do SEI" ligado em ' + ok.length + (ok.length === 1 ? ' contrato.' : ' contratos.'), 5000);
    });
  }
  function marcar(x, iso, col) {
    var l = alvosCol(x, iso, col).l.map(function (y) { return y.cid; }), pulou = [];
    if (!l.length || S.vai || x.ocupado() || !x.api.pode()) return;
    emFila(x, iso, l, function (cid, r) {
      var o = casa(x, cid, col, iso);
      if (!r || o.st !== 'copia') return null;
      var d = clone(r.dados), ks = (o.ks || []).filter(function (k) { return d[k] && !d[k].conf && igualCopia(x, cid, iso, k); });
      // o texto técnico vazio ou com ponto sem título não se marca (a mesma regra da página Textos-modelo)
      if (ks.indexOf('tec') >= 0 && !x.tecOk(d.tec)) { pulou.push(rotCt(x, cid)); ks = ks.filter(function (k) { return k !== 'tec'; }); }
      if (!ks.length) return null;
      ks.forEach(function (k) { d[k].conf = true; });
      return d;
    }, function (ok) {
      S.painel = ''; S.coluna = '';
      if (ok.length) x.api.toast(ok.length + (ok.length === 1 ? ' contrato marcado' : ' contratos marcados') + ' como conferido.', 5000);
      if (pulou.length) x.api.toast('Ficou sem marcar (texto técnico vazio ou com ponto sem título ou texto): ' + pulou.join(', ') + '.', 8000);
    });
  }

  // devolve o foco ao botão depois de refazer a tela; so: só se ele se perdeu (não tira a pessoa de onde ela foi)
  function foca(s, so) {
    var at = document.activeElement; if (so && at && at !== document.body) return; var e = document.querySelector('.sup-dm ' + s); if (e && !e.disabled) try { e.focus({ preventScroll: true }); } catch (er) { e.focus(); }
  }
  function acao(x, a, b) {
    var M = mesDaGrade(x); if (!M) return;
    var iso = M.iso;
    if (/^dm-pq/.test(a)) { pqAcao(x, a, b, pqIso(x).iso); return; }   // v449
    if (a === 'dm-ir') {
      var k = b.dataset.k, cid = b.dataset.cid || '';
      if (k === 'icm' && !cid) { x.abrirItem('icm', '', iso); return; }
      var o = casa(x, cid, k, iso);
      if (k === 'med' && /^conc:/.test(o.ir || '')) { x.abrirItem(o.ir, cid, iso, {}); return; }   // v450: "difer." abre a comparação
      if (o.ir) x.abrirItem(o.ir, cid, iso, { avTab: o.av, parte: k === 'textos' ? o.pt || k : k });   // v448: a página do contrato, na parte da casa
      return;
    }
    if (a === 'dm-ct') { x.abrirItem('', b.dataset.cid, iso, { ct: 1 }); return; }   // v448: o nome do contrato abre a página dele
    if (a === 'dm-ler') { x.mesCarrega(true); x.msCarrega(true); x.icmCarregaLista(true); if (x.relerGrade) x.relerGrade(iso); x.api.toast('Lendo de novo…', 2500); return; }   // v390: também o SIAC que falhou e o ICM do mês
    var pinta = function (s) { x.desenha('manter'); foca(s || '[data-s="' + a + '"]' + (b.dataset.v != null ? '[data-v="' + b.dataset.v + '"]' : '') + (b.dataset.t ? '[data-t="' + b.dataset.t + '"]' : '')); };   // o foco do teclado fica no botão tocado
    if (a === 'dm-fecha') { var ab = { marcar: 'dm-marcar', sei: 'dm-sei-ab', desfazer: 'dm-desfazer', escolher: 'dm-escolher' }[S.painel]; fechaQuadro(); pinta('[data-s="' + ab + '"]'); return; }
    if (a === 'dm-comeca') { copiar(x, iso, null, x.cts()); return; }
    if (a === 'dm-escolher' && S.painel === 'escolher') { fechaQuadro(); pinta(); return; }
    if (a === 'dm-escolher') {
      var p = {}, c = {}; COPIA.forEach(function (y) { p[y[0]] = true; }); x.cts().forEach(function (cid) { if (copiaveis(x, cid, iso).length) c[cid] = true; });
      S.escolha = { p: p, c: c }; S.painel = 'escolher'; pinta(); return;
    }
    if (a === 'dm-ck' && S.escolha) { var g = b.dataset.t === 'p' ? S.escolha.p : S.escolha.c; g[b.dataset.v] = !g[b.dataset.v]; pinta(); return; }
    if (a === 'dm-copiar' && S.escolha) { var ks = partesEscolhidas(); copiar(x, iso, ks, x.cts().filter(function (cid) { return S.escolha.c[cid]; })); return; }
    if (a === 'dm-marcar') { S.painel = S.painel === 'marcar' ? '' : 'marcar'; S.coluna = ''; pinta(); return; }
    if (a === 'dm-col') { S.coluna = b.dataset.v; pinta(); return; }
    if (a === 'dm-marca-ok' && S.coluna) { marcar(x, iso, S.coluna); return; }
    if (a === 'dm-pend') { S.pend = b.dataset.v === '1'; pinta(); return; }
    if (a === 'dm-sel') { S.sel[b.dataset.v] = !S.sel[b.dataset.v]; pinta(); return; }
    if (a === 'dm-desfazer') { S.painel = S.painel === 'desfazer' ? '' : 'desfazer'; S.sel = {}; pinta(); return; }
    if (a === 'dm-desfaz-ok') { desfazer(x, iso, x.cts().filter(function (c) { return S.sel[c]; })); return; }
    if (a === 'dm-sei') { var sc = '[data-s="dm-sei"][data-cid="' + b.dataset.cid + '"]', pr = x.sei.muda(b.dataset.cid); if (pr) pr.then(function () { foca(sc, true); }); else pinta(sc); return; }   // a mesma gravação da chave no contrato; se ela não puder agora, a casa volta
    if (a === 'dm-sei-ab') { S.sel = {}; if (S.painel === 'sei') S.painel = ''; else { S.painel = 'sei'; semSei(x, iso).forEach(function (c) { S.sel[c] = true; }); } pinta(); return; }
    if (a === 'dm-sei-ok') { avisar(x, iso, semSei(x, iso).filter(function (c) { return S.sel[c]; })); return; }
  }

  // v374: o "X de Y prontos" da grade, para o menu (as mesmas casas e a mesma conta da página)
  function conta(x) {   // v390 (C7): a conta do passo 1 para o menu, o Painel e o Pacote (as mesmas casas da grade)
    var M = mesDaGrade(x); if (!M) return null;
    if (!x.mesLido()) return x.mesErr && x.mesErr() ? { erroMes: x.mesErr() } : null;   // v394: os meses não foram lidos (erro, não "lendo")
    var r = { ok: 0, tot: 0, conf: 0, falta: 0, naolida: 0, ler: 0 };
    x.cts().forEach(function (cid) { COLS.forEach(function (c) {
      var o = casa(x, cid, c[0], M.iso);
      if (o.st === 'ok' || o.st === 'auto') r.ok++; else if (o.st === 'copia') r.conf++; else if (o.st === 'falta') r.falta++; else if (o.st === 'naolida') r.naolida++; else if (o.st === 'ler') r.ler++; else return;
      r.tot++;
    }); });
    r.dec = x.p14Dec(M.n);   // v446: sem os contratos dos Produtos 14 escolhidos, a equipe e o texto deles ainda não entraram na conta
    r.pronto = r.tot > 0 && !r.conf && !r.falta && !r.naolida && !r.ler && !r.dec;   // (Neon, v390) sem casas não é pronto
    return r;
  }
  // v452: as casas que faltam, para o Painel juntar por causa (a mesma conta de cima); null enquanto os meses não foram lidos
  function faltas(x) {
    var M = mesDaGrade(x); if (!M || !x.mesLido()) return null;
    var o = []; x.cts().forEach(function (cid) { COLS.forEach(function (c) { if (casa(x, cid, c[0], M.iso).st === 'falta') o.push({ cid: cid, col: c[0] }); }); });
    return o;
  }
  // os que podem levar o aviso "fora do SEI", e ligar em todos de uma vez (o Painel do mês no celular)
  function semSeiDe(x) { var M = mesDaGrade(x); return M && x.mesLido() ? semSei(x, M.iso) : []; }
  function avisarTodos(x) { var M = mesDaGrade(x); if (M && !x.seiEnt(M.iso)) avisar(x, M.iso, semSei(x, M.iso)); }
  function abreSei(x) { S.sel = {}; var M = mesDaGrade(x); if (!M) return; S.iso = M.iso; S.painel = 'sei'; semSei(x, M.iso).forEach(function (c) { S.sel[c] = true; }); }
  // ---------------------------------------------------------------- v449 (prancha T05 e Celular 2 da proposta geral, 22/12/2026): as perguntas do mês.
  // Três perguntas de sim ou não numa tela só. A resposta mora onde sempre morou (aval.bdpNao, textos.ctrl, textos.oaeTeve): a página do contrato
  // e os relatórios leem a mesma. O que a pessoa marca fica em P.r até salvar; sem resposta não vira "não".
  // P.r['ct-558|ens'] = { v: ''|'nao'|'sim', txt | fd, veg, dren, b: como estava no banco quando ela mexeu }
  var PQ = [['km', 'Ficou km sem atender?', 'P02'], ['ens', 'Houve ensaio?', 'P05A e no P05B'], ['oae', 'Houve serviço de OAE?', 'P07']];
  var P = { iso: '', r: {}, ask: {}, lado: {}, msg: '', vai: false, passo: 0 };
  var KMC = [['fd', 'Faixa de domínio'], ['veg', 'Controle da vegetação'], ['dren', 'Dispositivos de drenagem']];
  // serviços que pedem ensaio: só servem para perguntar de novo, nunca para responder
  var PEDE = [[/cbuq|concreto (betuminoso|asf[aá]ltico)/i, 'CBUQ'], [/compacta[cç][aã]o|compactad/i, 'compactação'], [/tratamento superficial|\bT\.?S\.?D\b/i, 'tratamento superficial'], [/micro ?-?revestimento/i, 'microrrevestimento'], [/imprima[cç][aã]o/i, 'imprimação'], [/sub-? ?base/i, 'sub-base'], [/reciclagem/i, 'reciclagem']];
  function mesCurto(x, iso) { return x.mesNome(iso).replace(/ de \d{4}$/, ''); }
  function eJunta(l) { return l.length < 2 ? l.join('') : l.slice(0, -1).join(', ') + ' e ' + l[l.length - 1]; }
  function pqIso(x) {
    var M = mesDaGrade(x); P.muda = '';
    if (M && P.iso && M.iso !== P.iso && pqSujo()) {   // a medição de trabalho mudou numa leitura por trás: o que foi marcado fica até salvar ou descartar
      P.muda = 'A medição de trabalho agora é a de ' + x.mesNome(M.iso) + ', mas você ainda está em ' + mesCurto(x, P.iso) + '' + (x.seiEnt(P.iso) ? ', que já foi entregue: descarte o que marcou. ' : ': salve ou descarte o que marcou. '); return { n: x.mesMed(P.iso), iso: P.iso };
    }
    if (M && P.iso === M.iso && pqSujo() && x.seiEnt(P.iso)) P.muda = 'A medição de ' + x.mesNome(P.iso) + ' já foi entregue: descarte o que marcou. ';   // v451: com várias abertas o mês da tela não muda sozinho
    if (M && P.iso !== M.iso) { P.iso = M.iso; P.r = {}; P.ask = {}; P.lado = {}; P.msg = ''; P.passo = 0; }
    return M;
  }
  // o que está no banco
  function pqSalvo(x, cid, q, iso) {
    var r = x.mesRow(cid, iso), d = (r && r.dados) || {}, t = d.textos || {}, n = d.aval && d.aval.bdpNao;
    if (q === 'km') { n = n && n.mes === iso ? n : {}; return { v: n.ok === 'todos' ? 'nao' : n.ok === 'houve' ? 'sim' : '', fd: n.fd || '', veg: n.veg || '', dren: n.dren || '' }; }
    if (q === 'ens') return { v: t.ctrl || '', txt: t.ctrlTxt || '' };
    return { v: t.oaeTeve || '', txt: t.oaeTeve !== 'sim' && x.pq.oaeNeg(t.oae) ? '' : t.oae || '' };
  }
  function pqCampos(q) { return q === 'km' ? ['fd', 'veg', 'dren'] : ['txt']; }
  function pqIgual(q, a, b) { return a.v === b.v && (a.v !== 'sim' || pqCampos(q).every(function (k) { return String(a[k] || '').trim() === String(b[k] || '').trim(); })); }   // fora do "Sim", o que ficou escrito não conta
  function pqVe(x, cid, q, iso) { return P.r[cid + '|' + q] || pqSalvo(x, cid, q, iso); }
  // a situação de uma pergunta: na (não é deste contrato), sei (fica para o relatório seguinte), ini (a parte do mês não começou), semkm, falta, ok
  function pqSit(x, it, q, iso, o) {
    if (!it[q]) return { st: 'na' };
    if (q === 'ens' && it.sei) return { st: 'sei' };
    var r = x.mesRow(it.cid, iso), d = (r && r.dados) || {};
    if (!d[q === 'km' ? 'aval' : 'textos']) return { st: 'ini' };
    if (q === 'km' && !it.kk) return { st: 'semkm' };
    if (!o.v) return { st: 'falta' };
    if (o.v === 'sim' && q === 'km') { var k = x.pq.kmConta(it.cid, iso, o); return k.erro ? { st: 'falta', det: 'há km que o site não entendeu' } : k.n ? { st: 'ok', n: k.n } : { st: 'falta', det: KMC.some(function (c) { return String(o[c[0]] || '').trim(); }) ? 'nenhum km dentro do contrato' : 'diga quais km' }; }
    if (o.v === 'sim' && q === 'oae' && !String(o.txt || '').trim()) return { st: 'falta', det: 'descreva o serviço' };
    if (o.v === 'sim' && q === 'oae' && x.pq.oaeNeg(o.txt)) return { st: 'falta', det: 'o texto diz que não houve' };
    return { st: 'ok' };
  }
  function pqConta(x, iso, salvo) {   // salvo: só o que está no banco (o botão da grade)
    var c = { tot: 0, ok: 0 };
    x.pq.cts(iso).forEach(function (it) { PQ.forEach(function (q) { var s = pqSit(x, it, q[0], iso, salvo ? pqSalvo(x, it.cid, q[0], iso) : pqVe(x, it.cid, q[0], iso)); if (s.st === 'na' || s.st === 'sei') return; c.tot++; if (s.st === 'ok') c.ok++; }); });
    return c;
  }
  function pqBotao(x, iso, pode) {   // na grade: quantas respostas faltam
    var c = pqConta(x, iso, true), n = c.tot - c.ok; if (!c.tot) return '';
    return '<button type="button" class="btn' + (n && pode ? ' primary' : '') + '" data-s="pg" data-v="perg">' + (n && pode ? n === 1 ? 'Responder à pergunta que falta' : 'Responder às ' + n + ' perguntas' : 'Ver as perguntas do mês') + '</button>';
  }
  function pqSujo() { return Object.keys(P.r).length > 0 || Object.keys(P.lado).some(function (k) { return P.lado[k].r; }); }
  function pqZera() { if (!S.vai) fechaQuadro(); P = { iso: '', r: {}, ask: {}, lado: {}, msg: '', vai: false, passo: 0 }; }
  function pqPede(x, cid, iso) {
    var r = x.mesRow(cid, iso), t = r && r.dados && r.dados.textos, s = ((t && t.servicos) || []).join(' \n ');
    return PEDE.filter(function (p) { return p[0].test(s); }).map(function (p) { return p[1]; });
  }
  // "O que o site já sabe"
  function pqSabe(x, it, iso) {
    var r = x.mesRow(it.cid, iso), t = r && r.dados && r.dados.textos, n = x.pq.limpaServ(t && t.servicos).length, m = mesCurto(x, iso), l = [], pd = pqPede(x, it.cid, iso), s = x.pq.siac(it.cid, iso), ru = x.pq.icmRuim(it.cid, iso);
    if (t) l.push(n ? n + (n === 1 ? ' serviço' : ' serviços') + ' no texto de ' + m + (pd.length ? ', com ' + eJunta(pd) : '') : 'nenhum serviço no texto de ' + m);
    else l.push('o texto de ' + m + ' ainda não começou');
    if (s.mais) l.push('o SIAC trouxe mais ' + s.mais);
    if (ru != null) l.push(ru + '% dos km ruins ou péssimos');
    return l.join(' · ');
  }
  function pqCt(x, cid) { return '<span class="sup-ct"><i style="background:' + x.ctCorDe(cid) + '"></i><b>' + x.esc(rotCt(x, cid)) + '</b></span>'; }
  function pqBts(x, it, q, iso, ed) {
    var o = pqVe(x, it.cid, q[0], iso), s = pqSit(x, it, q[0], iso, o), esc = x.esc;
    if (s.st === 'na') return '<span class="sup-cinza" aria-label="não é deste contrato">–</span>';
    if (s.st === 'sei') return '<span class="sup-sel dm-auto" title="a medição ainda não está no SEI: os ensaios ficam para o relatório seguinte">fora do SEI</span>';
    if (s.st === 'ini') return '<button type="button" class="sup-lnk" data-s="dm-pq-abre" data-c="' + esc(it.cid) + '" data-q="' + q[0] + '">' + (q[0] === 'km' ? 'as notas' : 'os textos') + ' ainda não começaram ›</button>';
    if (s.st === 'semkm') return '<button type="button" class="sup-lnk" data-s="pg" data-v="ficha:' + esc(it.cid) + '">falta o km na ficha ›</button>';
    return '<span class="sup-pq-b" role="group" aria-label="' + esc(q[1] + ' ' + rotCt(x, it.cid)) + '">' + [['nao', 'Não'], ['sim', 'Sim']].map(function (v) {
      return '<button type="button" data-s="dm-pq" data-c="' + esc(it.cid) + '" data-q="' + q[0] + '" data-v="' + v[0] + '" aria-pressed="' + (o.v === v[0]) + '"' + (ed ? '' : ' disabled') + '>' + v[1] + '</button>';
    }).join('') + '</span>' + (s.det ? '<small class="sup-falta">' + esc(s.det) + '</small>' : '');
  }
  function pqAsk(x, it, so) {   // so: no celular, só a pergunta da tela   // marcou "Não" onde o site viu sinal de "sim": pergunta de novo, sem responder pela pessoa
    return PQ.map(function (q) {
      var a = P.ask[it.cid + '|' + q[0]]; if (!a || (so && so !== q[0])) return '';
      return '<div class="sup-pq-a" role="alert"><span>' + x.esc(a) + '</span><button type="button" class="btn small" data-s="dm-pq-ask" data-c="' + x.esc(it.cid) + '" data-q="' + q[0] + '" data-v="nao">Não houve</button><button type="button" class="btn small" data-s="dm-pq-ask" data-c="' + x.esc(it.cid) + '" data-q="' + q[0] + '" data-v="sim">Houve</button></div>';
    }).join('');
  }
  function pqAnexo(x, it, q, ed) {   // o PDF que a resposta "Sim" pede, no mesmo lugar de Relatórios e anexos
    if (!x.pq.anxPode() || !x.relRef() || x.relRef().iso !== P.iso) return '';
    var esc = x.esc, nome = q === 'ens' ? 'Controle tecnológico' : 'Registro fotográfico', st = x.pq.anx(nome, it.cid, q === 'ens' ? it.ens : '07'), tem = st.ok && !st.ant;
    var up = st.envia && ed ? '<label class="btn sup-anx-up' + (x.pq.enviando() || P.vai ? ' off' : '') + '">' + (tem ? 'Trocar o PDF' : q === 'ens' ? 'Anexar o PDF dos ensaios' : 'Anexar o PDF das fotos') + '<input type="file" accept="application/pdf,.pdf" multiple data-pq-up="' + esc(st.key) + '" data-pq-nome="' + esc(nome) + '" data-c="' + esc(it.cid) + '" data-q="' + q + '"' + (x.pq.enviando() || P.vai ? ' disabled' : '') + '></label>' : '';
    return up + '<small class="' + (tem ? 'sup-cinza' : st.erro ? 'sup-falta' : 'sup-cinza') + '">' + (st.lendo ? 'procurando no Drive…' : tem ? '✓ ' + esc((st.arqs || []).map(function (a) { return x.pq.anxNome(a.nome); }).join(', ') || st.fonte) : st.erro ? 'não deu para ler o Drive agora' : st.envia ? 'ainda sem o PDF' : 'quem envia o PDF é o Administrador ou o engenheiro') + '</small>' + [st.aviso, st.incerto].filter(function (t) { return t && typeof t === 'string'; }).map(function (t) { return '<small class="sup-falta">' + esc(t) + '</small>'; }).join('');
  }
  // o que a resposta "Sim" abre
  function pqAbre(x, it, q, iso, ed, cel) {
    var o = pqVe(x, it.cid, q, iso), esc = x.esc, k = it.cid + '|' + q, dis = ed ? '' : ' disabled'; if (!it[q] || o.v !== 'sim' || /^(ini|semkm)$/.test(pqSit(x, it, q, iso, o).st) || (q === 'ens' && it.sei)) return '';
    if (q === 'km') {
      return '<p class="sup-nota">Escreva o km ou a faixa que ficou sem atender (ex.: 512, 515-517). O contrato vai do km ' + esc(x.pq.km(it.kk[0])) + ' ao ' + esc(x.pq.km(it.kk[1])) + '. O que ficar em branco sai como todo atendido.</p><div class="sup-pq-f">' + KMC.map(function (c) {
        return '<label>' + c[1] + '<input type="text" data-pq="' + esc(k + '|' + c[0]) + '" value="' + esc(o[c[0]] || '') + '" placeholder="todos atendidos" autocomplete="off"' + dis + '></label>';
      }).join('') + '</div>';
    }
    if (q === 'ens') return '<div class="sup-pq-1"><div class="sup-pq-f"><label>Que ensaios?<input type="text" data-pq="' + esc(k + '|txt') + '" value="' + esc(o.txt || '') + '" placeholder="ex.: grau de compactação, Marshall" maxlength="300" autocomplete="off"' + dis + '></label></div><div class="sup-pq-x">' + pqAnexo(x, it, q, ed) + '</div></div><p class="sup-nota">O texto do P' + esc(it.ens) + ' muda e o PDF entra no controle tecnológico do contrato.</p>';
    var s0 = pqSalvo(x, it.cid, q, iso), copia = s0.v !== 'sim' && s0.txt && s0.txt === o.txt;   // o texto que veio na cópia do mês anterior
    return (copia ? '<p class="sup-nota sup-falta">Este texto veio da cópia de ' + esc(mesCurto(x, x.mesSoma(iso, -1))) + ': confira se vale para ' + esc(mesCurto(x, iso)) + '.</p>' : '') + '<div class="sup-pq-f"><label>Que serviço foi feito?<textarea rows="3" data-pq="' + esc(k + '|txt') + '" placeholder="Descreva o serviço"' + dis + '>' + esc(o.txt || '') + '</textarea></label></div><div class="sup-pq-x">' + (cel && ed && x.api.ctFoto ? '<button type="button" class="btn" data-s="dm-pq-foto" data-c="' + esc(it.cid) + '">Tirar foto</button>' : '') + pqAnexo(x, it, q, ed) + '</div>' +
      '<p class="sup-nota">' + (cel && x.api.ctFoto ? 'A foto fica na Galeria do contrato. ' : '') + 'O texto entra no P07, e o PDF das fotos no registro fotográfico.</p>';
  }
  function perguntas(x) {
    comCss(); x.msCarrega(); x.mesCarrega(); x.icmCarregaLista();
    var M = pqIso(x), esc = x.esc, volta = '<button type="button" class="btn" data-s="dm-volta">‹ Dados do mês</button>';
    if (!M) return x.tit('As perguntas do mês', x.msErr() ? '<span class="sup-falta sup-imp">' + esc(x.msErr()) + '</span>' + ' <button type="button" class="btn small" data-s="ms-reler">Tentar de novo</button>' : 'Lendo a Nossa medição…', volta);
    var iso = M.iso, m = mesCurto(x, iso), semPdf = [], rf0 = x.relRef(); x.usarMes(iso);
    var erro = x.mesErr() ? '<p class="sup-nota sup-falta sup-imp">' + esc(x.mesErr()) + (x.mesLido() ? ' A página mostra a última leitura.' : '') + ' <button type="button" class="btn small" data-s="mes-rele">Tentar de novo</button></p>' : '';
    if (!x.mesLido()) return x.tit('As perguntas de ' + m, erro ? '' : 'Lendo os meses das construtoras…', volta) + erro;
    var L = x.pq.cts(iso), ed = x.api.pode() && !x.seiEnt(iso), C = pqConta(x, iso), n = Object.keys(P.r).length, cel = x.pq.cel(), tr = P.vai || x.ocupado() ? ' disabled' : '', ed1 = ed && !P.vai;
    if (x.pq.anxPode() && rf0 && rf0.iso === iso) L.forEach(function (it) { [['ens', 'Controle tecnológico', it.ens], ['oae', 'Registro fotográfico', '07']].forEach(function (y) { if (!it[y[0]] || (y[0] === 'ens' && it.sei) || pqVe(x, it.cid, y[0], iso).v !== 'sim') return; var st = x.pq.anx(y[1], it.cid, y[2]); if (!st.ok && !st.lendo && !st.erro) semPdf.push(rotCt(x, it.cid) + (y[0] === 'ens' ? ' (ensaios)' : ' (fotos da OAE)')); }); });
    var env = '<p class="sup-nota" id="supAnxEnv" role="status">' + esc(x.pq.enviando() || '') + '</p>';
    var desc = n ? '<button type="button" class="btn small" data-s="dm-pq-desc"' + tr + '>Descartar o que não salvei</button>' : '';
    var av = '<div class="sup-pq-av' + (P.msg || P.muda ? ' al' : '') + '" role="status"><span>' + esc(P.muda || '') + (P.msg ? esc(P.msg) + ' ' : '') + '<b>' + C.ok + ' de ' + C.tot + (C.ok === 1 ? ' respondida.' : ' respondidas.') + '</b> ' + (n ? n + (n === 1 ? ' resposta ainda não foi salva.' : ' respostas ainda não foram salvas.') : C.ok < C.tot ? 'Sem resposta não vira "não": fica como falta até alguém dizer.' : semPdf.length ? 'Falta só o PDF: ' + esc(eJunta(semPdf)) + '.' : 'Não falta nenhuma.') + '</span>' + (cel ? '' : desc) + '</div>';
    var qs = PQ.filter(function (q) { return L.some(function (it) { return it[q[0]]; }); }), prod = [];
    if (L.some(function (it) { return it.km; })) prod.push('no P02'); ['05A', '05B'].forEach(function (p) { if (L.some(function (it) { return it.ens === p; })) prod.push('no P' + p); }); if (L.some(function (it) { return it.oae; })) prod.push('no P07');
    if (!L.length) return x.tit('As perguntas de ' + m, 'Nenhum contrato deste mês tem pergunta a responder.', volta);
    if (cel) {   // uma pergunta por tela, com os contratos embaixo
      P.passo = Math.max(0, Math.min(P.passo, qs.length - 1)); var q = qs[P.passo], ult = P.passo === qs.length - 1, nq = Object.keys(P.r).filter(function (k) { return ult || k.split('|')[1] === q[0]; }).length;   // a última tela salva também o que ficou das outras
      return '<div class="sup-pq cel"><button type="button" class="sup-lnk sup-pq-v" data-s="' + (P.passo ? 'dm-pq-passo' : 'dm-volta') + '">‹ ' + (P.passo ? 'Perguntas' : 'Dados do mês') + '</button>' + x.tit(q[1], (P.passo + 1) + ' de ' + qs.length + ' · entra no ' + q[2]) + erro + (P.msg || P.muda || (!n && C.ok === C.tot) ? av : '') +
        '<ul class="sup-pq-l">' + L.filter(function (it) { return it[q[0]]; }).map(function (it) { var a = pqAbre(x, it, q[0], iso, ed1, true); return '<li><div>' + pqCt(x, it.cid) + pqBts(x, it, q, iso, ed1) + '</div>' + pqAsk(x, it, q[0]) + (a ? '<div class="sup-pq-d">' + a + '</div>' : '') + '</li>'; }).join('') + '</ul>' + env +
        '<div class="sup-pq-pe">' + (n ? '<div class="sup-pq-ns"><span>' + n + (n === 1 ? ' resposta ainda não foi salva' : ' respostas ainda não foram salvas') + '</span><button type="button" class="sup-lnk" data-s="dm-pq-desc"' + tr + '>Descartar</button></div>' : '') + (ed && (nq || ult) ? '<button type="button" class="btn primary" data-s="dm-pq-salva"' + (ult ? '' : ' data-q="' + q[0] + '"') + (nq ? tr : ' disabled') + '>' + (P.vai ? 'Salvando…' : ult ? 'Salvar as respostas' : 'Salvar e ir para a próxima') + '</button>' : ult ? '' : '<button type="button" class="btn primary" data-s="dm-pq-passo" data-v="1">Ir para a próxima</button>') + '</div></div>';
    }
    var bts = '<div class="sup-hb">' + volta + (ed ? '<button type="button" class="btn primary" data-s="dm-pq-salva"' + (n ? tr : ' disabled') + '>' + (P.vai ? 'Salvando…' : 'Salvar as respostas') + '</button>' : '') + '</div>';
    var tab = '<div class="sup-tab sup-pq-t"><table><thead><tr><th>Contrato</th><th>O que o site já sabe</th>' + qs.map(function (q) { return '<th class="c">' + q[1] + '</th>'; }).join('') + '</tr></thead><tbody>' + L.map(function (it) {
      var a = pqAsk(x, it);
      return '<tr><td>' + pqCt(x, it.cid) + '</td><td class="sup-pq-s">' + esc(pqSabe(x, it, iso)) + '</td>' + qs.map(function (q) { return '<td class="c">' + pqBts(x, it, q, iso, ed1) + '</td>'; }).join('') + '</tr>' + (a ? '<tr class="sup-pq-ar"><td colspan="' + (2 + qs.length) + '">' + a + '</td></tr>' : '');
    }).join('') + '</tbody></table></div>';
    var TIT = { km: 'ficou km sem atender', ens: 'houve ensaio', oae: 'houve serviço de OAE' };
    var car = L.map(function (it) { return qs.map(function (q) { var a = pqAbre(x, it, q[0], iso, ed1, false); return a ? '<section class="sup-pq-c" data-k="' + esc(it.cid + '|' + q[0]) + '"><h4>' + esc(rotCt(x, it.cid)) + ' · ' + TIT[q[0]] + '</h4>' + a + '</section>' : ''; }).join(''); }).join('');
    return '<div class="sup-pq">' + x.tit('As perguntas de ' + m, 'Entram ' + eJunta(prod) + '.', bts) + erro + av + tab + env + car + '</div>';
  }
  // v482 (prancha PcP05A): a mesma pergunta dentro da página do produto, uma linha por contrato. O que se marca, o que se grava e a conferência
  // com o que outra pessoa respondeu são os da página das perguntas (P, pqMarca, pqSalva). o: { tit, nao, outro(cid) → { tem, bt, cx } ou null }
  var LP = null;
  function lista(x, q, cids, o) {
    comCss(); var M = pqIso(x), esc = x.esc; if (!M) return ''; var iso = M.iso; LP = { q: q, cids: cids, o: o }; x.usarMes(iso);
    var Q = PQ.filter(function (y) { return y[0] === q; })[0], L = x.pq.cts(iso).filter(function (it) { return cids.indexOf(it.cid) >= 0; }), ed = o.ed && x.api.pode() && !x.seiEnt(iso), ed1 = ed && !P.vai, n, cel = x.pq.cel(), tr = P.vai || x.ocupado() ? ' disabled' : '', ok = 0, tot = 0, vz = [];
    var li = L.map(function (it) {
      var ou = o.outro ? o.outro(it.cid) : null; if (P.lado[it.cid + '|' + q] && !(ou && ou.ab)) pqVolta(it.cid + '|' + q, ou && ou.tem);   // o campo do outro texto fechou: a resposta que estava de lado volta
      var s = pqSit(x, it, q, iso, pqVe(x, it.cid, q, iso)), a = pqAbre(x, it, q, iso, ed1, cel), tem = ou && ou.tem, ab = ou && ou.ab, so = tem && !ou.ds;   // ds: o texto próprio é só a descrição; a resposta e as fotos seguem aqui
      if (s.st !== 'sei' && s.st !== 'na') { tot++; if (tem || s.st === 'ok') ok++; }
      if (!tem && !ab && s.st === 'falta' && !pqVe(x, it.cid, q, iso).v) vz.push(it.cid);
      return '<li data-ct="' + esc(it.cid) + '"><div><span class="sup-ct"><i style="background:' + x.ctCorDe(it.cid) + '"></i><b>CT ' + esc(String(x.ctRot(it.cid) || it.cid).replace(/^CT\s*/i, '').replace(/^02\s*0*/, '')) + '</b></span>' + (so ? '<span class="sup-sel az">texto próprio</span>' : '<span class="sup-pq-d1">' + (tem ? '<span class="sup-sel az">texto próprio</span>' : '') + (ou ? ou.bt : '') + (ab ? '' : pqBts(x, it, Q, iso, ed1)) + '</span>') + '</div>' + (so || ab ? '' : pqAsk(x, it, q)) + (a && !so && !ab ? '<div class="sup-pq-d">' + a + (/data-pq-up/.test(a) ? '<p class="sup-nota">Enviar o PDF já salva a resposta deste contrato.</p>' : '') + '</div>' : '') + (ou && ou.cx ? '<div class="sup-pq-d">' + ou.cx + '</div>' : '') + '</li>';
    }).join('');
    n = Object.keys(P.r).length;
    var av = P.msg || P.muda ? '<div class="sup-pq-av al" role="status"><span>' + esc(P.muda || '') + esc(P.msg || '') + '</span></div>' : '';
    return '<div class="sup-pq rl' + (cel ? ' cel' : '') + '"><div class="sup-rp-h"><div><h4>' + esc(o.tit) + '</h4><p>A resposta entra no texto do relatório. Sem resposta, continua como falta.</p></div>' + (ed && vz.length > 1 ? '<button type="button" class="btn" data-s="dm-pq-todos" data-q="' + q + '" data-c="' + esc(vz.join(',')) + '"' + tr + '>' + esc(o.nao) + ' nos ' + vz.length + (vz.length < L.length ? ' que faltam' : '') + '</button>' : '') + '</div>' + av +
      '<ul class="sup-pq-l">' + li + '</ul><p class="sup-nota" id="supAnxEnv" role="status">' + esc(x.pq.enviando() || '') + '</p>' +
      '<div class="sup-pq-pe">' + (ed ? '<button type="button" class="btn primary" data-s="dm-pq-salva"' + (n ? tr : ' disabled') + '>' + (P.vai ? 'Salvando…' : 'Salvar as respostas') + '</button>' : '') + '<span>' + ok + ' de ' + tot + ' respondidas' + (n ? ' · ' + n + ' ainda não ' + (n === 1 ? 'salva' : 'salvas') + ' <button type="button" class="sup-lnk" data-s="dm-pq-desc"' + tr + '>Descartar</button>' : '') + '</span></div></div>';
  }
  // "Outro texto" no lugar da resposta: a que estava só marcada fica de lado; Cancelar a devolve, usar o texto a descarta
  function pqSolta(cid, q) { var k = cid + '|' + q; if (P.vai) return false; if (P.r[k] || P.ask[k]) P.lado[k] = { r: P.r[k], a: P.ask[k] }; delete P.r[k]; delete P.ask[k]; return true; }
  function pqVolta(k, usou) { var g = P.lado[k]; if (!g) return; delete P.lado[k]; if (usou || P.r[k]) return; if (g.r) P.r[k] = g.r; if (g.a) P.ask[k] = g.a; }
  // atualiza a conta e os avisos sem trocar os botões de lugar
  function pqPinta(x, fim) {
    var r = document.querySelector('.sup-pq'), h = document.createElement('div'); if (!r) return; if (r.classList.contains('rl') && !LP) return; h.innerHTML = r.classList.contains('rl') ? lista(x, LP.q, LP.cids, LP.o) : perguntas(x);
    var D = '[data-s="dm-pq-desc"]', a = r.querySelector('.sup-pq-av'), n = h.querySelector('.sup-pq-av'), l = r.querySelector('.sup-pq-l'), ad, nd;
    if (a && !n) a.remove(); else if (!a && n && l) l.parentNode.insertBefore(n, l);   // no celular a faixa só aparece quando tem o que dizer
    else if (a && n) {   // o botão Descartar não é trocado: quem chegou nele pelo teclado perderia o lugar
      a.className = n.className; a.querySelector('span').innerHTML = n.querySelector('span').innerHTML; ad = a.querySelector(D); nd = n.querySelector(D);
      if (ad && nd) ad.disabled = nd.disabled; else if (ad) ad.remove(); else if (nd) a.appendChild(nd);
    }
    ['.sup-pq-pe', '.sup-h [data-s="dm-pq-salva"]'].forEach(function (s) { var b = r.querySelector(s), m = h.querySelector(s); if (b && m) { if (b.tagName === 'BUTTON') b.disabled = m.disabled; else if (b.innerHTML !== m.innerHTML) b.innerHTML = m.innerHTML; } });
    if (!fim) return;   // o aviso do campo ("não entendeu") só depois de terminar de digitar
    [].forEach.call(r.querySelectorAll('.sup-pq-b'), function (g) {
      var b = g.querySelector('button'), m = h.querySelector('[data-s="dm-pq"][data-c="' + b.dataset.c + '"][data-q="' + b.dataset.q + '"]'), s = g.parentNode.querySelector('small.sup-falta'), t = m && m.closest('.sup-pq-b').parentNode.querySelector('small.sup-falta');
      if (s) s.remove(); if (t) g.insertAdjacentElement('afterend', t);
    });
  }
  function pqLivre(x) { if (!P.vai) pqPinta(x); }   // acabou uma gravação de fora: os botões voltam
  function pqMarca(x, cid, q, iso, v) {
    var k = cid + '|' + q, base = P.r[k] ? P.r[k].b : pqSalvo(x, cid, q, iso), o = clone(P.r[k] || base); delete o.b; o.v = v; delete P.ask[k]; P.msg = '';
    if (pqIgual(q, o, base)) delete P.r[k]; else { o.b = base; P.r[k] = o; }
  }
  function pqFoco(s) { var e = document.querySelector('.sup-pq ' + s); if (e) { try { e.focus({ preventScroll: true }); } catch (er) { e.focus(); } if (e.scrollIntoView) e.scrollIntoView({ block: 'nearest' }); } }
  function pqFeito(k) { var o = P.r[k]; delete P.r[k]; return o; }
  // grava contrato por contrato; o que outra pessoa respondeu no meio não é trocado sem avisar
  function pqSalva(x, iso, ks, fim, pdf) {   // pdf: havia um PDF à espera desta resposta
    if (!ks.length) return; if (P.vai && !pdf) return; if (P.vai || x.ocupado()) { x.api.toast('Há outra gravação em andamento: espere terminar.' + (pdf ? ' O PDF não foi enviado.' : ''), 4000); return; }
    var cids = [], er = [], ch = [], nOk = 0, meu = P; ks.forEach(function (k) { var c = k.split('|')[0]; if (cids.indexOf(c) < 0) cids.push(c); });
    P.vai = true; P.msg = ''; x.desenha('manter');
    cids.reduce(function (pr, cid) {
      return pr.then(function () {
        if (P !== meu || P.iso !== iso) return null;
        var vai = ks.filter(function (k) {
          var p = k.split('|'); if (p[0] !== cid || !P.r[k]) return false;
          var at = pqSalvo(x, cid, p[1], iso), o = P.r[k];
          if (pqIgual(p[1], at, o)) { pqFeito(k); return false; }   // outra pessoa já respondeu o mesmo
          if (!pqIgual(p[1], at, o.b)) { ch.push(rotCt(x, cid) + ' (' + PQ.filter(function (q) { return q[0] === p[1]; })[0][1] + ' ' + (at.v === 'sim' ? 'Sim' : at.v === 'nao' ? 'Não' : 'sem resposta') + ')'); o.b = at; return false; }
          return true;
        });
        if (!vai.length) return null;
        return Promise.resolve().then(function () { return x.pq.grava(cid, iso, function (d) {
          vai.forEach(function (k) { var a = k.split('|')[1] === 'km'; if (!d[a ? 'aval' : 'textos']) throw new Error(a ? 'as notas do mês não estão mais começadas neste contrato' : 'os textos do mês não estão mais começados neste contrato'); });   // alguém desfez o começo
          vai.forEach(function (k) {
            var q = k.split('|')[1], o = P.r[k], t = function (c) { return String(o[c] || '').trim(); };
            if (q === 'km') { d.aval.bdpNao = o.v === 'sim' ? { mes: iso, ok: 'houve', fd: t('fd'), veg: t('veg'), dren: t('dren') } : o.v === 'nao' ? { mes: iso, ok: 'todos' } : { mes: iso, ok: '' }; }
            else if (q === 'ens') { d.textos.ctrl = o.v; if (o.v === 'sim' && t('txt')) d.textos.ctrlTxt = t('txt'); else delete d.textos.ctrlTxt; }
            else { d.textos.oaeTeve = o.v; if (o.v === 'sim') d.textos.oae = t('txt'); }
          });
        }); }).then(function () { if (P !== meu) return; vai.forEach(function (k) { pqFeito(k); nOk++; }); }, function (e) { er.push(rotCt(x, cid) + ': ' + ((e && e.message) || 'erro')); });
      });
    }, Promise.resolve()).then(function () {
      if (P !== meu) return;   // a janela foi fechada ou reaberta
      P.vai = false;
      P.msg = (ch.length ? 'Outra pessoa respondeu enquanto você editava: ' + ch.join('; ') + '. A sua resposta continua na tela; salvar de novo troca pela sua. ' : '') + (er.length ? 'Não deu para salvar ' + er.join('; ') + '. O que você marcou continua na tela: tente salvar de novo. ' : '') + (pdf && (ch.length || er.length) ? 'O PDF não foi enviado: depois de salvar, escolha o arquivo de novo.' : '');
      if (nOk) x.api.toast(nOk + (nOk === 1 ? ' resposta salva.' : ' respostas salvas.'), 3500);
      x.pq.re(!ch.length && !er.length && fim && fim() ? '' : 'manter');   // fim devolve true: outra tela, começa do alto
    });
  }
  function pqDuvida(x, q, iso, pd) { return q === 'ens' ? 'O texto de ' + mesCurto(x, iso) + ' fala em ' + eJunta(pd) + '. Não houve ensaio mesmo?' : 'O SIAC mediu serviço de ponte em ' + mesCurto(x, iso) + ' (' + pd.join('; ') + '). Não houve serviço de OAE mesmo?'; }
  // v473: o que a tela das notas e check lists usa das perguntas do mês (a resposta mora no mesmo lugar)
  var PQ_FORA = { l: PQ, salvo: pqSalvo, sit: function (x, it, q, iso, v) { var o = v ? { v: v.v } : pqSalvo(x, it.cid, q, iso), s = pqSit(x, it, q, iso, o); return { st: s.st, det: s.det, v: o.v }; },
    duvida: function (x, cid, q, iso) { var pd = q === 'ens' ? pqPede(x, cid, iso) : q === 'oae' ? x.pq.siac(cid, iso).oae || [] : []; return pd.length ? pqDuvida(x, q, iso, pd) : ''; },
    poe: function (d, q, v, iso) { if (q === 'km') { if (!d.aval) throw new Error('as notas do mês não estão mais começadas'); d.aval.bdpNao = { mes: iso, ok: v === 'nao' ? 'todos' : '' }; return; } if (!d.textos) throw new Error('os textos do mês não estão mais começados'); if (q === 'ens') { d.textos.ctrl = v; delete d.textos.ctrlTxt; } else d.textos.oaeTeve = v; } };
  function pqAcao(x, a, b, iso) {
    if (P.iso !== iso) return;
    var cid = b.dataset.c, q = b.dataset.q, k = cid + '|' + q, v = b.dataset.v;
    if (a === 'dm-pq-passo') { P.passo += v === '1' ? 1 : -1; x.desenha(); return; }
    if (a === 'dm-pq-desc') { P.r = {}; P.ask = {}; P.lado = {}; P.msg = ''; x.desenha('manter'); return; }
    if (a === 'dm-pq-abre') { x.abreParte(cid, q === 'km' ? 'aval' : 'textos'); return; }
    if (a === 'dm-pq-foto') { if (!x.api.ctFoto(cid, function () { x.pq.re('manter'); })) x.api.toast('Não deu para abrir a câmera aqui. Use o botão Foto da tela inicial.', 5000); return; }
    if (P.vai || !x.api.pode() || x.seiEnt(iso)) return;
    if (a === 'dm-pq-salva') {
      var l = Object.keys(P.r).filter(function (y) { return !q || y.split('|')[1] === q; }), cel = x.pq.cel();
      pqSalva(x, iso, l, cel && q ? function () { P.passo++; return true; } : null); return;
    }
    if (a === 'dm-pq-todos') {   // v482: só quem ainda não respondeu; onde o site viu sinal de "sim", pergunta de novo na linha
      var du = 0; x.pq.cts(iso).forEach(function (it) {
        if (String(cid || '').split(',').indexOf(it.cid) < 0 || pqVe(x, it.cid, q, iso).v || pqSit(x, it, q, iso, pqVe(x, it.cid, q, iso)).st !== 'falta') return;
        var pT = q === 'ens' ? pqPede(x, it.cid, iso) : q === 'oae' ? x.pq.siac(it.cid, iso).oae || [] : [];
        if (pT.length) { P.ask[it.cid + '|' + q] = pqDuvida(x, q, iso, pT); du++; } else pqMarca(x, it.cid, q, iso, 'nao');
      });
      x.desenha('manter'); if (du) { x.api.toast(du === 1 ? 'Um contrato precisa de confirmação: veja a linha dele.' : du + ' contratos precisam de confirmação: veja a linha de cada um.', 4500); pqFoco('.sup-pq-a button'); } else pqFoco('[data-s="dm-pq-salva"]'); return;
    }
    if (a === 'dm-pq-ask') { pqMarca(x, cid, q, iso, v); }
    else {
      if (pqVe(x, cid, q, iso).v === v) v = '';   // tocar de novo tira a resposta
      var pd = v === 'nao' ? q === 'ens' ? pqPede(x, cid, iso) : q === 'oae' ? x.pq.siac(cid, iso).oae || [] : [] : [];
      if (pd.length) { P.ask[k] = pqDuvida(x, q, iso, pd); x.desenha('manter'); pqFoco('.sup-pq-a [data-c="' + cid + '"][data-q="' + q + '"]'); return; }
      pqMarca(x, cid, q, iso, v);
    }
    x.desenha('manter');
    var cp = v === 'sim' ? '[data-pq^="' + k + '|"]' : ''; pqFoco(cp && document.querySelector('.sup-pq ' + cp) ? cp : '[data-s="dm-pq"][data-c="' + cid + '"][data-q="' + q + '"][data-v="' + (b.dataset.v || 'nao') + '"]');
  }
  // o que se digita: guarda na hora; o selo e a conta mudam ao sair do campo
  // a tela pode se refazer com a janela de escolher o arquivo aberta: o campo sai da página, mas o PDF escolhido tem de chegar (Neon, 3ª revisão)
  function pqEscolhe(t, ctx) {
    t._iso = P.iso; if (t._pq) return; t._pq = true;
    t.addEventListener('change', function () { if (!t.isConnected && document.querySelector('.sup-pq')) pqCampo(ctx(), t, true); else if (!t.isConnected) ctx().api.toast('A página mudou: o PDF não foi enviado. Escolha o arquivo de novo.', 5000); });
  }
  function pqCampo(x, t, fim) {
    if (!t.hasAttribute || !P.iso) return false;
    if (t.hasAttribute('data-pq-up')) {
      if (!fim) return true; var fs = [].slice.call(t.files || []), key = t.getAttribute('data-pq-up'), nome = t.getAttribute('data-pq-nome'), iso = P.iso, rf = x.relRef(), dono = t.getAttribute('data-c') + '|' + t.getAttribute('data-q'); t.value = '';
      if (!fs.length || !rf || x.seiEnt(iso)) return true;
      if (rf.iso !== iso || (t._iso && t._iso !== iso)) { x.api.toast('A medição mudou: o PDF não foi enviado. Escolha o arquivo de novo.', 5000); return true; }
      var manda = function () { x.pq.envia(key, nome, fs, { n: rf.n }); };   // o fim do envio já redesenha esta página, e só ela (semSolta)
      if (P.r[dono]) pqSalva(x, iso, [dono], manda, true); else { manda(); x.pq.re('manter'); }   // a resposta vai antes do PDF
      return true;
    }
    if (!t.hasAttribute('data-pq')) return false;
    var p = t.getAttribute('data-pq').split('|'), k = p[0] + '|' + p[1]; if (P.vai) return true;
    var base = P.r[k] ? P.r[k].b : pqSalvo(x, p[0], p[1], P.iso), o = clone(P.r[k] || base), era = Object.keys(P.r).length; delete o.b; o[p[2]] = t.value;
    if (pqIgual(p[1], o, base)) delete P.r[k]; else { o.b = base; P.r[k] = o; }
    // ao digitar e ao sair do campo a tela não se refaz: o teclado do celular perderia a letra e o toque que tirou o cursor dali (Salvar) se perderia.
    // Com o dedo num botão, o que mudaria a altura das linhas espera o toque terminar
    if (fim && x.pq.dedo()) x.desenha('manter'); else if (fim || era !== Object.keys(P.r).length) pqPinta(x, fim);
    return true;
  }

  window.SupDadosMes = { pagina: pagina, acao: acao, mesDaGrade: mesDaGrade, conta: conta, faltas: faltas, semSei: semSeiDe, avisarTodos: avisarTodos, abreSei: abreSei, perguntas: perguntas, lista: lista, pqSolta: pqSolta, pqVolta: pqVolta, pqCampo: pqCampo, pqSujo: pqSujo, pqZera: pqZera, zera: zera, pqLivre: pqLivre, pqEscolhe: pqEscolhe, pqFora: PQ_FORA, _t: { casa: casa, intacto: intacto, impressao: impressao, estavel: estavel } };
})();
