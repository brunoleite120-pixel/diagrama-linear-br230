/* v475 (canvas "Botão Não tem"): o que o site cobra num relatório e não existe. A pessoa explica com uma frase ou tira a parte, e a numeração se ajusta.
   Só as contas: que marca aceita, a frase sugerida, a resposta do mês ou a repetida do mês anterior, o que sai e o que muda de número. Quem grava é o supervisora.js. */
(function (raiz) {
  'use strict';
  var ME = 'janeiro|fevereiro|março|abril|maio|junho|julho|agosto|setembro|outubro|novembro|dezembro', MC = 'jan|fev|mar|abr|mai|jun|jul|ago|set|out|nov|dez';
  var RM = new RegExp('(^|[^a-zà-ú])(' + ME + ')(\\s+de)?(\\s+\\d{4})?(?![a-zà-ú])', 'gi'), RC = new RegExp('(^|[^a-zà-ú])(' + MC + ')[/.\\- ]\\s?\\d{2,4}', 'gi'), RN = /(^|\D)(0?[1-9]|1[0-2])\/20\d\d(?!\d)/g,
    RD = /(^|\D)((0?[1-9]|1[0-2])[\/.\-]20\d\d|(0?[1-9]|1[0-2])\/2[4-9]|\d{1,2}\/(0?[1-9]|1[0-2])\/\d\d)(?!\d)/;   // só para a frase: 06/26, 30/06/26, 06-2026
  // a marca sem o mês: é o que faz a resposta de um mês valer no seguinte
  function chave(x) { return String(x || '').toLowerCase().replace(RM, '$1#').replace(RC, '$1#').replace(RN, '$1#').replace(/\s+/g, ' ').trim(); }
  function citaMes(t) { t = String(t || ''); return t.search(RM) >= 0 || t.search(RC) >= 0 || t.search(RN) >= 0 || t.search(RD) >= 0; }
  // as marcas que não são "não tem": falta no cadastro ou na leitura do site, pergunta que já tem resposta própria, dado que sempre existe
  var FORA = /não est(á|ão) no cadastro|\(o cadastro de oaes|linha inválida|ainda não fo(i|ram) lid|responda em|marque (em|nos)|marcado "sim"|dados da art|sem o km|não tem o km|sem início ou fim|^cadastro das oaes/i;
  function aceita(x) { x = String(x || ''); return !!x && !/^conferir/i.test(x) && !/^assinatura de /i.test(x) && !FORA.test(x); }
  // [a marca, os blocos da coluna, a frase, 1 = marca que não traz o contrato porque só um a tem]
  var TAB = [
    [/^instalações do canteiro/i, ['inst'], 'Não houve instalação de canteiro neste mês.'],
    [/^equipe da construtora$/i, ['eqc'], 'Não houve mobilização de equipe da construtora neste mês.'],
    [/^equipamentos da construtora$/i, ['eqqc'], 'Não houve mobilização de equipamentos da construtora neste mês.'],
    [/^equipe da supervisora/i, ['eqs'], 'Não houve mobilização de equipe da supervisora neste mês.'],
    [/^equipamentos da supervisora/i, ['eqq'], 'Não houve mobilização de equipamentos da supervisora neste mês.'],
    [/^texto técnico/i, ['tec'], 'Não há informação técnica nova a registrar neste mês.'],
    [/^resumo dos serviços executados/i, ['res61'], 'Não houve serviço executado neste mês.'],
    [/^serviços executados no mês e acumulado/i, ['form63'], 'Não houve serviço medido neste mês.'],
    [/^indicador pluviométrico/i, ['chuva'], 'Não há registro de chuva da supervisão neste mês.'],
    [/^controle pluviométrico.*ficou para este relatório/i, ['chuvaAnt'], 'Não há registro de chuva no SIAC para o mês.'],
    [/^controle pluviométrico/i, ['chuva'], 'Não há registro de chuva no SIAC neste mês.'],
    [/^serviços executados em/i, ['serv'], 'Não houve serviço executado neste mês.'],
    [/^componente ambiental/i, ['ambtx'], 'Não houve ocorrência ambiental a registrar neste mês.'],
    [/^(acompanhamento|situação) financeir/i, ['fin'], 'O contrato ainda não tem medição.'],
    [/^curva s/i, ['curva', 'fin', 'p6curva'], 'O contrato ainda não tem medição para a Curva S.'],
    [/^informações administrativas/i, ['adm'], 'O contrato ainda não tem medição.'],
    [/^quadro da equipe/i, ['eqp'], 'Não houve mobilização de equipe neste mês.'],
    [/^quadro dos equipamentos/i, ['eqq'], 'Não houve mobilização de equipamentos neste mês.'],
    [/^resumo das avaliações/i, ['aval'], 'Não houve avaliação deste contrato neste mês.'],
    [/^check list geral/i, ['check'], 'Não houve check list geral neste mês.'],
    [/^check list de elementos de drenagem/i, ['dren'], 'Não houve check list de drenagem neste mês.'],
    [/^check list ambiental/i, ['amb'], 'Não houve check list ambiental neste mês.'],
    [/^planilha, diagrama e gráficos do icmnp/i, ['lev'], 'Não houve levantamento do ICMNP neste mês.'],
    [/^planilha do icm /i, ['planilha'], 'Não houve levantamento do ICM neste mês.'],
    [/^considerações técnicas/i, ['cons', 'lev', 'planilha'], 'Não há consideração técnica a registrar neste mês.'],
    [/^unifilar gerencial/i, ['unif'], 'Não houve levantamento do ICM neste mês.'],
    [/^serviços de reabilitação de oae/i, ['pontes'], 'Não houve medição do contrato de reabilitação de OAE neste mês.', 1],
    [/^registro fotográfico do/i, ['pontes'], 'Não há registro fotográfico de reabilitação de OAE neste mês.'],
    [/^serviços inspecionados por trecho/i, ['p6insp'], 'Não houve serviço de sinalização a inspecionar neste mês.'],
    [/^o que mudou na sinalização/i, ['p6mud'], 'Não houve serviço de sinalização medido neste mês.'],
    [/^fotos dos serviços do mês/i, ['p6mes'], 'Não há registro fotográfico de serviço de sinalização neste mês.'],
    [/^resumo da medição/i, ['p6res'], 'Não houve medição do contrato neste mês.'],
    [/^no resumo da medição/i, ['p6res'], ''],
    [/^situação do empenho/i, ['emp'], ''],
    [/^serviços da /i, ['p6res'], ''],
    [/^check list dos serviços/i, ['p6ck'], 'Não houve serviço a verificar neste mês.'],
    [/^controle financeiro do/i, ['p6fin'], 'O contrato ainda não tem medição.'],
    [/^controle físico do/i, ['p6fin'], 'Não houve medição do contrato neste mês.'],
    [/^serviços executados por trecho/i, ['p6fin'], 'Não houve serviço executado neste mês.']
  ];
  function linha(x) { for (var i = 0; i < TAB.length; i++) if (TAB[i][0].test(x)) return TAB[i]; return null; }
  // v476: a marca do anexo e a frase dele (o nome entra como está; só a primeira letra desce, se não for sigla)
  function anexo(nome, ct) { return 'anexo ' + nome + ' do CT ' + ct; }
  var ANX = [[/^diários? de obras? da supervisora/i, 'Não há diário de obra da supervisora neste mês.'], [/^diários? de obras? da executora/i, 'Não há diário de obra da executora neste mês.'], [/^diário de obra/i, 'Não há diário de obra neste mês.'], [/^correspondência enviada/i, 'Não houve correspondência enviada neste mês.'], [/^correspondência recebida/i, 'Não houve correspondência recebida neste mês.'], [/^controle tecnológico/i, 'Os resultados dos ensaios não foram apresentados neste mês.']];   // esse anexo só existe quando alguém marcou que houve ensaio
  function frase(x) {
    var a = /^anexo (.+) do CT \S+$/.exec(String(x || '')), l, i; if (!a) { l = linha(String(x || '')); return l ? l[2] : ''; }
    for (i = 0; i < ANX.length; i++) if (ANX[i][0].test(a[1])) return ANX[i][1];
    return 'Não há ' + (/^[A-ZÀ-Ú]{2}/.test(a[1]) ? a[1] : a[1].charAt(0).toLowerCase() + a[1].slice(1)) + ' a apresentar neste mês.';
  }
  // a marca é a deste bloco? num relatório de vários contratos (num), a marca traz o número do contrato; as que não trazem são da supervisora (sup)
  function doBloco(x, k, num, sup) { x = String(x || ''); var l = linha(x); return !!(l && l[1].indexOf(k) >= 0 && (!num || l[3] || x.indexOf(num) >= 0 || (sup && !/\d{2} \d{5}\/\d{4}/.test(x)))); }
  // o bloco ficou respondido? só quando nenhuma marca dele continua aberta. ms = [{ x, r }], r = a resposta ou null
  function bloco(ms, k, num, sup) {
    var l = ms.filter(function (m) { return doBloco(m.x, k, num, sup); }), n = l.filter(function (m) { return m.r && m.r.nt; });
    return n.length && l.every(function (m) { return m.r; }) ? n[0].r : null;
  }
  // a resposta nova guarda as de antes: uma medição já entregue continua com a que valia no dia da entrega
  function troca(novo, velho) {
    var l = velho ? [{ nt: velho.nt || '', txt: velho.txt || '', por: velho.por || '', em: velho.em || '' }].concat(velho.ant || []) : [];
    if (l.length) novo.ant = l; return novo;
  }
  // as respostas "não tem" dos meses anteriores que ainda valem: { chave: { nt, txt, por, em, iso, duv } }. Vale a última de cada marca; "voltar a pedir" ou um texto normal encerram.
  // meses = [[iso, { chave da marca: ajuste }]…]; ate = quando a medição foi entregue (o que veio depois não muda o relatório que já saiu)
  function vale(meses, iso, ate) {
    var o = {}, v = {}, lim = ate ? Date.parse(ate) : NaN;
    meses.filter(function (m) { return m[0] < iso; }).sort(function (a, b) { return a[0] < b[0] ? 1 : -1; }).forEach(function (m) {
      var mes = {};
      Object.keys(m[1] || {}).forEach(function (k) {
        var a = m[1][k], c = a && a.marca ? chave(a.marca) : ''; if (!c || v[c]) return;
        [a].concat(a.ant || []).forEach(function (y) { var t = Date.parse(y.em); if (lim === lim && t > lim) return; if (!mes[c] || t > mes[c].t) mes[c] = { t: t, y: y, marca: a.marca }; });
      });
      Object.keys(mes).forEach(function (c) {
        var y = mes[c].y; v[c] = 1; if (y.nt === 'ex' && y.txt || y.nt === 'ti') o[c] = { marca: mes[c].marca, nt: y.nt, txt: y.txt || '', por: y.por || '', em: y.em || '', iso: m[0], duv: y.nt === 'ex' && citaMes(y.txt) ? 1 : 0 };
      });
    });
    return o;
  }
  // a resposta de uma marca neste mês: a daqui (k = a chave exata) ou a repetida. null = continua cobrando
  function resp(aj, val, k, x) {
    var a = aj && aj[k]; if (a) return a.nt === 'pede' ? null : a.nt === 'ti' ? { nt: 'ti', a: a } : a.txt ? { nt: a.nt === 'ex' ? 'ex' : '', txt: a.txt, a: a } : null;
    var r = aceita(x) ? val[chave(x)] : null; return !r || r.duv ? null : { nt: r.nt, txt: r.txt, a: r, de: r.iso };
  }
  function nivel(it) { return it && /^h[123]$/.test(it.t) ? Number(it.t.charAt(1)) : 0; }
  // o parágrafo que só apresenta a tabela sai com ela; o da chuva fica enquanto houver outra tabela embaixo
  var INTRO = /^(As tabelas seguintes apresentam|Na tabela (seguinte|a seguir) são apresentad|A seguir (são|é) apresentad)/, INTRO_CH = /^O controle pluviométrico objetiva/;
  var EMP = /^.+ Em seguida, a situação dos (Empenhos .+)$/;   // apresenta também a tabela do empenho: sem o financeiro, fica só essa parte
  // o texto fixo que só existe por causa do anexo: sai com ele, se não sobrar mais nada no item. A frase da norma sai também quando o diário é explicado
  var FIXO = /^(O diário de atividades é |O presente documento foi elaborado com base na norma DNIT 097|Observação: Estas são as informações disponíveis no SIAC|A medição de .+ é complementada neste relatório com: )/, NORMA = /^O presente documento foi elaborado com base na norma DNIT 097/;
  function intros(corpo, ids) { return intros0(corpo, ids).concat(ids.filter(function (i) { var p = corpo[i - 1]; return p && p.t === 'p' && NORMA.test(p.x); }).map(function (i) { return i - 1; })); }
  function intros0(corpo, ids) { return ids.filter(function (i) { var p = corpo[i - 1]; return p && p.t === 'p' && INTRO.test(p.x) && !(EMP.test(p.x) && corpo[i + 1] && ids.indexOf(i + 1) < 0); }).map(function (i) { return i - 1; }); }
  function encurta(corpo, ids) {   // corpo já com as frases no lugar das explicadas; a tirada ainda é marca
    var o = corpo.slice(), com = function (p, x) { var n = {}, q; for (q in p) n[q] = p[q]; n.x = x; return n; };
    ids.forEach(function (i) {
      var p = corpo[i - 1], j;
      if (corpo[i].t === 'mao' && /^situação do empenho/i.test(corpo[i].x)) {   // o empenho saiu: a apresentação deixa de anunciá-lo
        for (j = i - 1; j >= 0 && !nivel(corpo[j]); j--) if (corpo[j].t === 'p' && !corpo[j].aj && INTRO.test(corpo[j].x) && EMP.test(corpo[j].x)) { o[j] = com(corpo[j], corpo[j].x.replace(/ Em seguida, a situação dos Empenhos .+$/, '')); break; }
        return;
      }
      if (!p || p.t !== 'p' || !INTRO.test(p.x) || !EMP.test(p.x) || ids.indexOf(i + 1) >= 0) return;
      p = com(p, p.x.replace(EMP, 'A seguir, a situação dos $1'));
      if (corpo[i].aj) { o[i - 1] = corpo[i]; o[i] = p; } else o[i - 1] = p;   // explicado: primeiro a frase da pessoa, depois o que apresenta o empenho
    });
    return o;
  }
  // tira os itens (índices) e, junto, o título que ficar sem nada embaixo, de baixo para cima: o item, o capítulo
  function tira(corpo, ids) {
    var fora = {}, i, j, l, toca, resta, anx, fix;
    ids.concat(intros(corpo, ids)).forEach(function (x) { fora[x] = 1; });
    ids.forEach(function (x) { var p = corpo[x - 1], y = corpo[x + 1]; if (p && p.t === 'p' && INTRO_CH.test(p.x) && !(y && !fora[x + 1] && /^(leg|tab|mao|p)$/.test(y.t))) fora[x - 1] = 1; });
    for (i = corpo.length - 1; i >= 0; i--) {
      l = nivel(corpo[i]);
      if (corpo[i] && corpo[i].t === 'leg' && !fora[i] && fora[i + 1] && corpo[i + 1].t === 'mao' && !(i && /^(img|mapa|curva|tab|fotos)$/.test(corpo[i - 1].t))) fora[i] = 1;   // a legenda da marca que saiu
      if (!l) continue;
      toca = false; resta = false; anx = false; fix = [];
      for (j = i + 1; j < corpo.length && !(nivel(corpo[j]) && nivel(corpo[j]) <= l); j++) { if (fora[j]) { toca = true; if (corpo[j].t === 'anexo') anx = true; } else if (corpo[j].t === 'p' && !corpo[j].aj && FIXO.test(corpo[j].x || '')) fix.push(j); else if (!/^(paisagem|quebra)$/.test(corpo[j].t)) resta = true; }
      if (toca && !resta && (anx || !fix.length)) { fora[i] = 1; fix.forEach(function (q) { fora[q] = 1; }); }
    }
    return refs(corpo, corpo.filter(function (x, k) { return !fora[k]; }));
  }
  // só as frases do próprio site que citam um item acompanham o número novo. Texto do mês (que pode citar edital ou norma) nunca muda
  var CITA = /^(O que mudou na sinalização em .+ está no item \d|A supervisão manteve mobilizados a equipe, .+ nos capítulos \d)/;
  function refs(antes, depois) {
    var m = {}, ha = false; efeito(antes, depois).muda.forEach(function (x) { m[x.de] = x.para; ha = true; }); if (!ha) return depois;
    return depois.map(function (it) {
      if (!it || it.t !== 'p' || it.aj || !CITA.test(it.x || '')) return it;
      var t = it.x.replace(/((?:no item|nos itens|no capítulo|nos capítulos) )(\d+(?:\.\d+)*(?:(?:, | e | a )\d+(?:\.\d+)*)*)/g, function (z, p, n) { return p + n.replace(/\d+(?:\.\d+)*/g, function (y) { return m[y] || y; }); }), o, q;
      if (t === it.x) return it; o = {}; for (q in it) o[q] = it[q]; o.x = t; return o;
    });
  }
  function numera(corpo) { var n = [0, 0, 0], o = []; corpo.forEach(function (it) { var l = nivel(it); if (!l) return; n[l - 1]++; for (var i = l; i < 3; i++) n[i] = 0; o.push({ it: it, n: n.slice(0, l).join('.'), t: it.x }); }); return o; }
  // o que a pessoa vê antes de tirar: os títulos que saem e os que mudam de número
  function efeito(antes, depois) {
    var a = numera(antes), d = numera(depois), o = { sai: [], muda: [] };
    a.forEach(function (x) { var y = d.filter(function (z) { return z.it === x.it; })[0]; if (!y) o.sai.push({ n: x.n, t: x.t }); else if (y.n !== x.n) o.muda.push({ de: x.n, para: y.n, t: x.t }); });
    return o;
  }
  // o número do item em que está o índice i, e se ele tira o item inteiro
  function onde(corpo, i) { for (var j = i; j >= 0; j--) if (nivel(corpo[j])) return numera(corpo.slice(0, j + 1)).pop().n; return ''; }
  var SIG = /\b(art|br|pa|dnit|snv|oaes?|icm|icmnp|siac|sei|ct|n[º°]|km)(?![a-zà-ú])/g;
  function titulo(t) { t = String(t || ''); if (t !== t.toUpperCase()) return t; t = t.toLowerCase().replace(SIG, function (s) { return s === 'oaes' ? 'OAEs' : /^n[º°]$/.test(s) ? 'nº' : s === 'km' ? 'km' : s.toUpperCase(); }).replace(/curva s\b/, 'curva S'); return t.charAt(0).toUpperCase() + t.slice(1); }

  // ---- o painel das duas saídas. o = { nome, modo: 'ex' | 'ti', txt, sug, ef, id (atributos dos botões), campo (atributos da caixa), off, ex, ti }
  function esc(t) { return String(t == null ? '' : t).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function painel(o) {
    var d = o.off ? ' disabled' : '', pre = o.pre || 'nao', bt = function (m, t, s) { return '<button type="button" aria-pressed="' + (o.modo === m) + '" class="' + (o.modo === m ? 'on' : '') + '" data-s="' + pre + '-modo" data-v="' + m + '" ' + o.id + (d || (m === 'ti' && o.semTi ? ' disabled' : '')) + '><i aria-hidden="true"></i><span><strong>' + t + '</strong><small>' + s + '</small></span></button>'; }, h = '', e = o.ef;
    if (o.modo === 'ti') {
      if (!e.sai.length) h = '';   // a própria opção já diz que só este ponto sai
      else h = '<dl class="snt-r"><dt>Sai</dt><dd>' + e.sai.map(function (x) { return '<s>' + esc(x.n + ' ' + titulo(x.t)) + '</s>'; }).join('<br>') + '</dd><dt>Muda</dt><dd>' + (e.muda.length ? e.muda.slice(0, 6).map(function (x) { return esc(x.de + ' ' + titulo(x.t)) + ' → <b>' + esc(x.para) + '</b>'; }).join('<br>') + (e.muda.length > 6 ? '<br>e mais ' + (e.muda.length - 6) : '') : 'nenhum outro número') + '</dd></dl>';
    } else h = '<textarea rows="2" maxlength="1200" aria-label="A frase que sai no relatório" ' + o.campo + d + '>' + esc(o.txt) + '</textarea><p>' + (o.sug ? 'Frase sugerida pelo site. Mude se precisar.' : 'Escreva a frase que sai no relatório.') + (o.nota != null ? esc(o.nota) : ' Ela se repete nos próximos meses, e dá para mudar em qualquer um. Se citar o mês, o site pede para conferir antes de repetir.') + '</p>';
    return '<div class="snt" role="group" aria-label="Não tem: ' + esc(o.nome) + '"><b>Não tem: ' + esc(o.nome) + '</b>' + (o.aviso ? '<p class="av">' + esc(o.aviso) + '</p>' : '') + '<div class="snt-o">' + bt('ex', 'Explicar', esc(o.ex || 'Uma frase sai no lugar.')) + bt('ti', 'Tirar', esc(o.ti || 'O item some e os seguintes mudam de número.')) + '</div>' + h +
      (o.modo === 'ti' ? '<p>' + esc(o.notaTi || 'Continua fora nos próximos meses, e dá para mudar em qualquer um.') + '</p>' : '') + '<div class="snt-b"><button type="button" class="btn small primary" data-s="' + pre + '-ok" ' + o.id + d + '>Guardar</button><button type="button" class="btn small" data-s="' + pre + '-sai" ' + o.id + d + '>Cancelar</button></div></div>';
  }
  raiz.SupNT = { anexo: anexo, chave: chave, citaMes: citaMes, aceita: aceita, frase: frase, doBloco: doBloco, bloco: bloco, troca: troca, intros: intros, encurta: encurta, vale: vale, resp: resp, tira: tira, numera: numera, efeito: efeito, onde: onde, titulo: titulo, painel: painel };
})(window);
