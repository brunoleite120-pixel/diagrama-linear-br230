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
  var EST = { ok: 'ok', copia: 'az', falta: 'lar', auto: 'dm-auto', na: 'cin', opc: 'cin', ler: 'cin', naolida: 'dm-naoleu' };   // v390: não leu (nem falta nem pronto)
  var S = { painel: '', escolha: null, coluna: '', desfaz: '', vai: false };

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
    return { st: 'copia', txt: (p.fonte && !d.copiadoDe ? 'importado' : 'copiado') + ' · conferir' };
  }
  // a casa: estado, texto e para onde leva
  function casa(x, cid, col, iso) {
    var r = x.mesRow(cid, iso), d = r && r.dados, ps = x.partesDe(cid), o;
    if (col === 'med') {
      var l = x.constr();
      if (!l) return { st: 'ler', txt: 'lendo…' };
      var ns = l.filter(function (m) { return m.c === cid && String(m.ref || '').slice(0, 7) === iso.slice(0, 7); }).map(function (m) { return Number(m.n) || 0; });
      // v376 (melhoria 8): "na MP" (carregada no site) separado de "no SIAC" (Controle Físico lido); com diferença de código, a casa leva à conciliação
      var sei = x.seiDe ? x.seiDe(cid, iso) : null;   // v435: a construtora ainda não pôs a medição no SEI
      if (ns.length && sei && x.seiEnt(iso)) return { st: 'auto', txt: 'saiu fora do SEI', tt: 'o relatório foi entregue com o aviso; o que faltou aparece no mês seguinte', ir: 'textos' };
      if (ns.length && sei) return { st: 'copia', txt: Math.max.apply(null, ns) + 'ª no site · fora do SEI?', tt: 'a medição já está no site e o contrato segue marcado como fora do SEI: confira se é hora de desligar', ir: 'textos' };
      if (!ns.length && sei) return { st: 'auto', txt: 'fora do SEI', tt: 'o 05A ou o 05B sai com o aviso de que a medição ainda não está no SEI', ir: 'textos' };
      if (ns.length) {
        var nM = Math.max.apply(null, ns), k8 = x.concSit ? x.concSit(cid, iso) : null, m8 = k8 && k8.meds ? k8.meds.filter(function (m) { return m.n === nM; })[0] || k8.meds[k8.meds.length - 1] || null : null;
        var sT = !k8 || k8.lendo ? 'SIAC lendo…' : k8.erro ? 'SIAC não leu' : !m8 ? 'SIAC ainda sem a ' + nM + 'ª' : m8.siacServ || m8.siac ? 'SIAC ✓' : 'SIAC aguardando';   // v390 (N19): lido e sem a medição = o SIAC ainda não processou (a MP é a fonte)
        // v390 (N19): sem o SIAC lido a casa não é pronta: lendo = lendo; erro = não leu (Tentar de novo em "Ler de novo")
        if (!k8 || k8.lendo) return { st: 'ler', txt: nM + 'ª na MP ✓ · SIAC lendo…', tt: 'a MP está no site; lendo o Controle Físico do SIAC', ir: 'prev:' + cid, pvN: nM };
        if (k8.erro) return { st: 'naolida', txt: nM + 'ª na MP ✓ · SIAC não leu', tt: 'não deu para ler o SIAC agora (' + String(k8.erro).slice(0, 120) + '): toque em "Ler de novo" no alto da grade', ir: 'prev:' + cid, pvN: nM };
        // (Neon, 3ª) as diferenças abertas de todas as medições do mês; com diferenças já decididas, a casa continua levando à conciliação
        var ab8 = 0, dc8 = 0; ((k8 && k8.meds) || []).forEach(function (m) { ab8 += m.abertas || 0; dc8 += (m.dif || []).length - (m.abertas || 0); });
        if (ab8) return { st: 'copia', txt: nM + 'ª na MP ✓ · ' + ab8 + (ab8 === 1 ? ' diferença' : ' diferenças'), tt: 'MP e SIAC trazem códigos ou quantidades diferentes: abra para decidir cada uma', ir: 'conc:' + cid };
        if (dc8) return { st: 'ok', txt: nM + 'ª na MP ✓ · SIAC ✓ · ' + dc8 + (dc8 === 1 ? ' conciliada' : ' conciliadas'), tt: 'as diferenças entre MP e SIAC já foram decididas: abra para ver ou mudar a decisão', ir: 'conc:' + cid };
        return { st: 'ok', txt: nM + 'ª na MP ✓ · ' + sT, tt: 'medição da construtora carregada no site (MP) e o Controle Físico do SIAC (abre o Previsto e realizado do contrato nessa medição)', ir: 'prev:' + cid, pvN: nM };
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
      if (d && d.chuvaEsc) return { st: 'auto', txt: d.chuvaEsc.esc === 'prox' ? 'fica para depois' : 'usa a anterior', tt: 'decidido' + (d.chuvaEsc.por ? ' por ' + d.chuvaEsc.por : '') + '; o relatório diz isso', ir: 'siac' };   // v448: decidida não é falta (a mesma conta do "O que falta")
      var ra = x.mesRow(cid, x.mesSoma(iso, -1));
      // a mesma regra do "O que falta": só falta quando o mês anterior tinha chuva
      return ra && ra.dados && ra.dados.chuva ? { st: 'falta', txt: 'falta', tt: 'falta a pluviometria do SIAC', ir: 'siac' } : { st: 'na', txt: 'sem no SIAC', tt: 'o mês anterior também não tem chuva no site', ir: 'siac' };
    }
    if (col === 'equipe') {
      if (ps.indexOf('equipe') < 0) return { st: 'na', txt: /não foram escolhidos/.test(x.foraP14(cid)) ? 'decidir P14' : 'não se aplica', tt: x.foraP14(cid) };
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
      var k = ps.indexOf('tec') >= 0 ? 'tec' : ps.indexOf('textos') >= 0 ? 'textos' : '';
      if (!k) return { st: 'na', txt: /não foram escolhidos/.test(x.foraP14(cid)) ? 'decidir P14' : 'não se aplica', tt: x.foraP14(cid) };
      o = estParte(d, k); o.ir = 'textos'; o.ks = [k]; if (k === 'tec') o.tt = 'texto técnico do Produto ' + x.tecDe(cid); return o;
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
    '.sup-dm-tab td{vertical-align:middle}.sup-dm-tab td:first-child,.sup-dm-tab th:first-child{position:sticky;left:0;z-index:1;background:var(--panel,#fff)}.sup-dm-tab thead th:first-child{z-index:2;background:#F7F8FA}' +
    '.sup-dm-ct{border:0;background:none;padding:4px 2px;margin:-4px -2px;font:inherit;color:var(--dnit,#223264);cursor:pointer;text-decoration:underline;text-decoration-color:transparent;text-underline-offset:3px}.sup-dm-ct:hover,.sup-dm-ct:focus-visible{text-decoration-color:currentColor}.sup-dm-tab th small{display:block;font-weight:600}.sup-dm-tab tr.dm-sem td:first-child b{color:var(--ink-3)}' +
    '.sup-dm-casa{display:inline-flex;border:0;background:none;padding:3px;margin:-3px;border-radius:999px;font:inherit;cursor:pointer}.sup-dm-casa:hover .sup-sel{box-shadow:inset 0 0 0 1.5px currentColor}.sup-dm-casa:focus-visible{outline:2px solid var(--dnit,#223264);outline-offset:1px}' +
    '.sup-dm-desf{display:block;margin-top:3px;border:0;background:none;padding:0;font:inherit;font-size:12px;font-weight:600;color:#1D4ED8;cursor:pointer;text-decoration:underline;text-underline-offset:2px}' +
    '.sup-dm-leg{display:flex;flex-wrap:wrap;gap:6px 10px;align-items:center;margin:12px 0 8px;font-size:13px;color:var(--ink-3)}.sup-dm-leg b{color:var(--ink-2,#333)}' +
    '.sup-dm-cx{max-width:680px;margin:12px 0;padding:14px 16px;background:#fff;border:1px solid var(--line,#D5DAE0);border-radius:12px}.sup-dm-cx.al{border-color:#E0A040;background:#FFFBF2}' +
    '.sup-dm-cx h4{display:flex;flex-wrap:wrap;align-items:baseline;gap:4px 10px;margin:0 0 8px;font-size:16px}.sup-dm-cx h4 span{font-size:12.5px;font-weight:400;color:var(--ink-3)}.sup-dm-cx p{margin:0 0 6px;font-size:13.5px;line-height:1.5}' +
    '.sup-dm-bts{display:flex;flex-wrap:wrap;gap:8px;margin-top:10px}.sup-dm-rot{margin:10px 0 4px;font-size:11px;font-weight:800;letter-spacing:.07em;text-transform:uppercase;color:var(--ink-3)}' +
    '.sup-dm-tg{display:flex;flex-wrap:wrap;gap:6px}.sup-dm-tg button{display:inline-flex;align-items:center;gap:6px;min-height:36px;padding:0 12px;border:1px solid var(--line,#D5DAE0);border-radius:8px;background:#fff;font:inherit;font-size:13.5px;font-weight:600;color:var(--ink-2,#333);cursor:pointer}' +
    '.sup-dm-tg button[aria-pressed=true]{background:var(--dnit,#223264);border-color:var(--dnit,#223264);color:#fff}.sup-dm-tg button:disabled{opacity:.45;cursor:default}.sup-dm-tg i{width:9px;height:9px;border-radius:3px}' +
    '@media (max-width:700px){.sup-dm-tab td:first-child>small{display:none}.sup-dm-tab td:first-child{white-space:nowrap}}';
  function comCss() {
    if (document.getElementById('sup-dm-css')) return;
    var st = document.createElement('style'); st.id = 'sup-dm-css'; st.textContent = CSS; document.head.appendChild(st);
  }

  function pagina(x) {
    comCss();
    x.msCarrega(); x.mesCarrega(); x.icmCarregaLista();
    var esc = x.esc, M = mesDaGrade(x);
    if (!M) return x.tit('Dados do mês', x.msErr() ? '<span class="sup-falta">' + esc(x.msErr()) + '</span>' : 'Lendo a Nossa medição…');
    var iso = M.iso, ant = x.mesSoma(iso, -1), nm = x.mesNome(iso), na = x.mesNome(ant).replace(/ de \d{4}$/, ''), pode = x.api.pode();
    x.usarMes(iso);   // as páginas de hoje (e a cópia) trabalham no mês da grade
    var cts = x.cts(), lido = x.mesLido();
    var iniciados = lido ? cts.filter(function (cid) { return x.comecouEm(cid, iso); }) : [];
    var cop = lido ? cts.map(function (cid) { return [cid, copiaveis(x, cid, iso)]; }).filter(function (c) { return c[1].length; }) : [];
    var nCop = cop.reduce(function (a, c) { return a + c[1].length; }, 0), ocup = S.vai || x.ocupado();
    // quem começou e quando (a marca da cópia por esta grade)
    var mk = lido ? cts.map(function (cid) { var r = x.mesRow(cid, iso); return r && r.dados && r.dados.comeco; }).filter(Boolean).sort(function (a, b) { return String(a.em).localeCompare(String(b.em)); })[0] : null;
    var sub = (mk ? 'Começou copiando ' + esc(mk.de ? x.mesNome(mk.de).replace(/ de \d{4}$/, '') : na) + ' em ' + esc(x.dBr(String(mk.em).slice(0, 10)).slice(0, 5)) + ' por ' + esc(String(mk.por || '').split(' ')[0]) + '. '
      : iniciados.length ? cap(nm) + ' já começou em ' + iniciados.length + ' de ' + cts.length + ' contratos. ' : '') +
      'Medição ' + M.n + 'ª. Toque numa casa para abrir aquele item, ou no contrato para ver tudo dele.';
    var bts = '<div class="sup-hb"><button type="button" class="btn" data-s="dm-ler" title="Lê de novo o que a rotina do SIAC, o ICM e as páginas do mês já gravaram">Ler de novo</button>' +
      '<button type="button" class="btn" data-s="pg" data-v="semanais">Relatórios semanais</button>' +   // v445
      '<button type="button" class="btn" data-s="dm-ir" data-k="icm">' + (pode ? 'Importar ICM' : 'Ver ICM') + '</button>' +   // v392 (N30)
      (pode && iniciados.length ? '<button type="button" class="btn" data-s="dm-marcar"' + (S.painel === 'marcar' ? ' aria-expanded="true"' : '') + '>Marcar a coluna como conferida</button>' : '') + '</div>';
    var h = x.tit('Dados do mês · ' + nm, sub, bts);
    // v394 (C4): sem uma leitura válida, a grade não abre (nada de "falta" nem de cópia sobre dados vazios); com a releitura falhando, mostra a última leitura com o aviso
    if (x.mesErr()) h += '<p class="sup-nota sup-falta">' + esc(x.mesErr()) + (lido ? ' A grade mostra a última leitura.' : '') + ' Toque em "Ler de novo".</p>';
    if (!lido) return h + (x.mesErr() ? '' : '<p class="sup-nota">Lendo os meses das construtoras…</p>');

    if (x.p14Dec(M.n)) h += '<p class="sup-nota sup-falta">Os contratos dos Produtos 14C, 14D e 14E da ' + M.n + 'ª ainda não foram escolhidos: a equipe e o texto técnico deles só entram na grade depois. <button type="button" class="btn small" data-s="pg" data-v="medsup">Escolher em Nossa medição ›</button></p>';   // v446
    // antes de começar / o que ainda dá para copiar
    if (!iniciados.length) {
      h += '<section class="sup-dm-cx"><h4>Antes de começar<span>' + esc(cap(na)) + ' é o mês anterior</span></h4>' +
        (cop.length ? '<p>' + esc(cap(nm.replace(/ de \d{4}$/, ''))) + ' ainda não começou. O site copia de ' + esc(deMeses(x, iso, cop)) + ', para os ' + cop.length + ' contratos: equipes e equipamentos, notas de avaliação, check lists, textos do mês e o texto técnico dos Produtos 14. ' +
          'A chuva e a medição de cada construtora aparecem sozinhas quando a rotina do SIAC gravar; o ICM entra quando você importar.</p>' +
          (pode ? '<div class="sup-dm-bts"><button type="button" class="btn primary" data-s="dm-comeca"' + (ocup ? ' disabled' : '') + '>' + (S.vai ? 'Copiando…' : 'Começar ' + esc(nm.replace(/ de \d{4}$/, '')) + ' copiando ' + esc(deMeses(x, iso, cop))) + '</button>' +
            '<button type="button" class="btn" data-s="dm-escolher"' + (ocup ? ' disabled' : '') + '>Escolher o que copiar…</button></div>' : '<p class="sup-nota">Quem começa o mês: Administrador, engenheiro e auxiliar.</p>')
          : '<p>' + esc(cap(na)) + ' não tem dados para copiar. Comece cada contrato na página do item (toque numa casa).</p>') + '</section>';
    } else if (cop.length && pode) {
      h += '<p class="sup-nota">Ainda dá para copiar de ' + esc(deMeses(x, iso, cop)) + ' ' + nCop + (nCop === 1 ? ' parte' : ' partes') + ' em ' + cop.length + (cop.length === 1 ? ' contrato' : ' contratos') + ' (' + esc(cop.map(function (c) { return rotCt(x, c[0]); }).join(', ')) + '). ' +
        '<button type="button" class="btn small" data-s="dm-comeca"' + (ocup ? ' disabled' : '') + '>' + (S.vai ? 'Copiando…' : 'Copiar o que falta') + '</button> ' +
        '<button type="button" class="btn small" data-s="dm-escolher"' + (ocup ? ' disabled' : '') + '>Escolher o que copiar…</button></p>';
    }
    if (pode) h += painel(x, iso, na, cop, ocup);

    // a grade
    var cont = { ok: 0, copia: 0, falta: 0, auto: 0, naolida: 0, ler: 0 }, total = 0;
    var lin = cts.map(function (cid) {
      var r = x.mesRow(cid, iso), d = r && r.dados, quem = r && r.por ? 'salvo por ' + r.por + (r.em ? ' em ' + x.dBr(String(r.em).slice(0, 10)) : '') : '';
      var cel = COLS.map(function (c) {
        var o = casa(x, cid, c[0], iso);
        if (cont[o.st] != null) { cont[o.st]++; total++; }
        var tt = [c[1] + ' · ' + x.ctRot(cid), o.tt || '', c[0] !== 'med' && c[0] !== 'icm' && o.st !== 'na' ? quem : ''].filter(Boolean).join(' · ');
        var sel = '<span class="sup-sel ' + EST[o.st] + '">' + esc(o.txt) + '</span>';
        return '<td>' + (o.ir ? '<button type="button" class="sup-dm-casa" data-s="dm-ir" data-k="' + c[0] + '" data-cid="' + esc(cid) + '" title="' + esc(tt) + '" aria-label="' + esc(tt + ': ' + o.txt) + '">' + sel + '</button>' : sel) + '</td>';
      }).join('');
      var desf = pode && intacto(d) ? '<button type="button" class="sup-dm-desf" data-s="dm-desfazer" data-cid="' + esc(cid) + '"' + (ocup ? ' disabled' : '') + '>Desfazer o começo</button>' : '';
      return '<tr' + (x.comecouEm(cid, iso) ? '' : ' class="dm-sem"') + '><td><span class="sup-ct"><i style="background:' + x.ctCorDe(cid) + '"></i><button type="button" class="sup-dm-ct" data-s="dm-ct" data-cid="' + esc(cid) + '" title="' + esc(x.ctRot(cid)) + ': tudo do contrato no mês"><b>' + esc(rotCt(x, cid)) + '</b></button></span><small>' + esc(x.executora(cid)) + '</small>' + desf + '</td>' + cel + '</tr>';
    }).join('');
    // v390 (C7): a mesma conta do menu, do Painel e do Pacote (contaGrade); "não leu" e "lendo" não são falta nem pronto
    var leg = '<div class="sup-dm-leg"><span><b>' + (cont.ok + cont.auto) + ' de ' + total + '</b> prontas:</span>' +
      '<span class="sup-sel ok">conferido ✓</span> ' + cont.ok + ' <span class="sup-sel dm-auto">automático</span> ' + cont.auto + ' <span class="sup-sel az">para conferir</span> ' + cont.copia + ' <span class="sup-sel lar">falta</span> ' + cont.falta +
      (cont.naolida ? ' <span class="sup-sel dm-naoleu">não leu</span> ' + cont.naolida : '') + (cont.ler ? ' <span class="sup-sel cin">lendo</span> ' + cont.ler : '') +
      ' <span>— o passo termina sem casa âmbar, azul ou "não leu".</span></div>';
    return h + leg + '<p class="sup-desliza">Deslize a grade para o lado para ver todos os itens.</p><div class="sup-tab sup-dm-tab"><table><thead><tr><th>Contrato</th>' + COLS.map(function (c) { return '<th>' + esc(c[1]) + (c[2] ? ' <small>(' + c[2] + ')</small>' : '') + '</th>'; }).join('') + '</tr></thead><tbody>' + lin + '</tbody></table></div>' +
      '<p class="sup-nota">Cada item abre tocando na casa da grade (o contrato na linha, o item na coluna); a grade junta o mês num lugar. A medição da construtora, a chuva e o ICM não se copiam: vêm do SIAC e do ICMWeb.</p>';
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
      var col = S.coluna, alvos = col ? x.cts().filter(function (cid) { return casa(x, cid, col, iso).st === 'copia'; }) : [];
      var nomeCol = col ? MARCA.filter(function (m) { return m[0] === col; })[0][1] : '';
      return '<section class="sup-dm-cx al" aria-label="Marcar a coluna como conferida"><h4>Marcar a coluna como conferida<span>só as casas azuis (copiado · conferir) da coluna</span></h4>' +
        '<div class="sup-dm-tg">' + MARCA.map(function (m) {
          var n = x.cts().filter(function (cid) { return casa(x, cid, m[0], iso).st === 'copia'; }).length;
          return '<button type="button" data-s="dm-col" data-v="' + m[0] + '" aria-pressed="' + (col === m[0]) + '"' + (n ? '' : ' disabled') + '>' + esc(m[1]) + ' · ' + n + '</button>';
        }).join('') + '</div>' +
        (col ? '<p style="margin-top:10px">Marcar <b>' + esc(nomeCol) + '</b> como conferido em <b>' + alvos.length + (alvos.length === 1 ? ' contrato' : ' contratos') + '</b>: ' + esc(alvos.map(function (cid) { return rotCt(x, cid); }).join(', ')) + '. ' +
          'Quer dizer que alguém olhou cada um; o seu nome fica como quem salvou. Depois disso, "Desfazer o começo" deixa de valer nesses contratos.</p>' : '<p class="sup-nota" style="margin-top:10px">Escolha a coluna.</p>') +
        '<div class="sup-dm-bts">' + (col ? '<button type="button" class="btn primary" data-s="dm-marca-ok"' + (ocup || !alvos.length ? ' disabled' : '') + '>' + (S.vai ? 'Marcando…' : 'Marcar ' + alvos.length + ' como conferido' + (alvos.length === 1 ? '' : 's')) + '</button>' : '') +
        '<button type="button" class="btn" data-s="dm-fecha">Cancelar</button></div></section>';
    }
    if (S.painel === 'desfazer' && S.desfaz) {
      var r = x.mesRow(S.desfaz, iso), d = r && r.dados;
      if (!intacto(d)) { S.painel = ''; return ''; }
      return '<section class="sup-dm-cx al" aria-label="Desfazer o começo"><h4>Desfazer o começo de ' + esc(rotCt(x, S.desfaz)) + '</h4>' +
        '<p>Tira de ' + esc(x.mesNome(iso)) + ' o que foi copiado de ' + esc(d.comeco.de ? x.mesNome(d.comeco.de) : na) + ' (' + esc(nomesPartes(x, d.comeco.ks)) + '). A chuva e o resto do mês ficam. Ninguém conferiu nem mudou o que foi copiado.</p>' +
        '<div class="sup-dm-bts"><button type="button" class="btn primary" data-s="dm-desfaz-ok" data-cid="' + esc(S.desfaz) + '"' + (ocup ? ' disabled' : '') + '>' + (S.vai ? 'Desfazendo…' : 'Desfazer') + '</button>' +
        '<button type="button" class="btn" data-s="dm-fecha">Não</button></div></section>';
    }
    return '';
  }

  // grava um contrato por vez, no mês da grade (mesGuarda grava no mês da tela; se a tela trocar de mês no meio, para)
  function emFila(x, iso, lista, fazer, fim) {
    var ok = [], er = [];
    S.vai = true; x.setOcupado(true); x.desenha('manter');
    lista.reduce(function (p, cid) {
      return p.then(function () {
        if (x.mesSel() !== iso) { er.push(rotCt(x, cid) + ': a tela trocou de mês'); return null; }
        var r = x.mesRow(cid, iso), d = fazer(cid, r);
        if (!d) return null;
        return x.mesGuarda(cid, d, r ? r.versao : 0).then(function () { ok.push(cid); }, function (e) { er.push(rotCt(x, cid) + ': ' + x.erroTxt(e)); });
      });
    }, Promise.resolve()).then(function () {
      S.vai = false; x.setOcupado(false);
      fim(ok, er);
      if (er.length) { x.api.toast('Não deu em ' + er.join('; ') + '.', 8000); x.mesCarrega(true); }
      x.desenha('manter');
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
  function desfazer(x, iso, cid) {
    var r0 = x.mesRow(cid, iso);
    if (!r0 || !intacto(r0.dados) || S.vai || x.ocupado() || !x.api.pode()) { S.painel = ''; x.desenha('manter'); return; }
    emFila(x, iso, [cid], function (c, r) {
      if (!r || !intacto(r.dados)) return null;
      var d = clone(r.dados);
      d.comeco.ks.forEach(function (k) { delete d[k]; });
      delete d.comeco;
      if (!x.partesDe(c).some(function (k) { return d[k]; })) delete d.copiadoDe;
      return d;
    }, function (ok) {
      S.painel = ''; S.desfaz = '';
      if (ok.length) x.api.toast('Começo desfeito em ' + rotCt(x, cid) + '.', 5000);
    });
  }
  function marcar(x, iso, col) {
    var l = x.cts().filter(function (cid) { return casa(x, cid, col, iso).st === 'copia'; }), pulou = [];
    if (!l.length || S.vai || x.ocupado() || !x.api.pode()) return;
    emFila(x, iso, l, function (cid, r) {
      var o = casa(x, cid, col, iso);
      if (!r || o.st !== 'copia') return null;
      var d = clone(r.dados), ks = (o.ks || []).filter(function (k) { return d[k] && !d[k].conf; });
      // o texto técnico vazio ou com ponto sem título não se marca (a mesma regra da página Textos-modelo)
      if (ks.indexOf('tec') >= 0 && !x.tecOk(d.tec)) { pulou.push(rotCt(x, cid)); return null; }
      if (!ks.length) return null;
      ks.forEach(function (k) { d[k].conf = true; });
      return d;
    }, function (ok) {
      S.painel = ''; S.coluna = '';
      if (ok.length) x.api.toast(ok.length + (ok.length === 1 ? ' contrato marcado' : ' contratos marcados') + ' como conferido.', 5000);
      if (pulou.length) x.api.toast('Ficou sem marcar (texto técnico vazio ou com ponto sem título ou texto): ' + pulou.join(', ') + '.', 8000);
    });
  }

  function acao(x, a, b) {
    var M = mesDaGrade(x); if (!M) return;
    var iso = M.iso;
    if (a === 'dm-ir') {
      var k = b.dataset.k, cid = b.dataset.cid || '';
      if (k === 'icm' && !cid) { x.abrirItem('icm', '', iso); return; }
      var o = casa(x, cid, k, iso);
      if (o.ir) x.abrirItem(o.ir, cid, iso, { avTab: o.av, parte: k === 'textos' && x.partesDe(cid).indexOf('tec') >= 0 ? 'tec' : k });   // v448: a página do contrato, na parte da casa
      return;
    }
    if (a === 'dm-ct') { x.abrirItem('', b.dataset.cid, iso, { ct: 1 }); return; }   // v448: o nome do contrato abre a página dele
    if (a === 'dm-ler') { x.mesCarrega(true); x.msCarrega(true); x.icmCarregaLista(true); if (x.relerGrade) x.relerGrade(iso); x.api.toast('Lendo de novo…', 2500); return; }   // v390: também o SIAC que falhou e o ICM do mês
    if (a === 'dm-fecha') { S.painel = ''; S.escolha = null; S.coluna = ''; S.desfaz = ''; x.desenha('manter'); return; }
    if (a === 'dm-comeca') { copiar(x, iso, null, x.cts()); return; }
    if (a === 'dm-escolher') {
      var p = {}, c = {}; COPIA.forEach(function (y) { p[y[0]] = true; }); x.cts().forEach(function (cid) { if (copiaveis(x, cid, iso).length) c[cid] = true; });
      S.escolha = { p: p, c: c }; S.painel = 'escolher'; x.desenha('manter'); return;
    }
    if (a === 'dm-ck' && S.escolha) { var g = b.dataset.t === 'p' ? S.escolha.p : S.escolha.c; g[b.dataset.v] = !g[b.dataset.v]; x.desenha('manter'); return; }
    if (a === 'dm-copiar' && S.escolha) { var ks = partesEscolhidas(); copiar(x, iso, ks, x.cts().filter(function (cid) { return S.escolha.c[cid]; })); return; }
    if (a === 'dm-marcar') { S.painel = S.painel === 'marcar' ? '' : 'marcar'; S.coluna = ''; x.desenha('manter'); return; }
    if (a === 'dm-col') { S.coluna = b.dataset.v; x.desenha('manter'); return; }
    if (a === 'dm-marca-ok' && S.coluna) { marcar(x, iso, S.coluna); return; }
    if (a === 'dm-desfazer') { S.painel = 'desfazer'; S.desfaz = b.dataset.cid; x.desenha('manter'); return; }
    if (a === 'dm-desfaz-ok') { desfazer(x, iso, b.dataset.cid); return; }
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
  window.SupDadosMes = { pagina: pagina, acao: acao, mesDaGrade: mesDaGrade, conta: conta, _t: { casa: casa, intacto: intacto, impressao: impressao, estavel: estavel } };
})();
