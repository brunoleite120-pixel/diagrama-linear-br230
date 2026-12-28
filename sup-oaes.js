/* v382 (Sup 48, resto da etapa 5, 12/12/2026): a evolução das NCs. A inspeção seguinte da OAE traz, na aba Danos, as NCs abertas antes
   dela como "danos já conhecidos" (igual, piorou, melhorou ou corrigida, com observação e figuras), guardadas em s.evol com a NC como
   estava no dia; corrigida leva à NC no contrato para o Corrigida ✓; a aba Inspeções mostra a "Evolução das não conformidades" da OAE,
   com as fotos de antes e de depois; no croqui, a NC dada por corrigida e ainda aberta avisa "falta fechar no contrato".
   v381 (Sup 48, etapa 5, 12/12/2026): NC ligada ao elemento. Nos danos da inspeção, a coluna "Não conformidade" (estado 1 ou 2 sugere
   "Abrir NC", já preenchida: grupo, itens, elementos, quantidade, fotos e a origem); no croqui, o losango de cada NC no elemento; na NC
   (app.js), o "Onde" pelos elementos do cadastro (SupOaes.elementos e elemGrupo).
   v380 (Sup 49, resto da etapa 4, 12/12/2026): na lista, "Volume e planilha resumo": escolher as inspeções (por mês ou uma a uma) e gerar o
   volume de várias OAEs em Word (modelo do volume enviado em 01/12/2026, com índice, mapa de situação, quadro, metodologia com as tabelas da Norma,
   as OAEs e o resumo 7.0) e a planilha resumo em Excel; o resumo 7.0 vem dos pares "patologia → intervenção" da inspeção (s.pares).
   v379 (Sup 47 e Sup 49, etapa 4, 12/12/2026): na inspeção aberta (Norma 010/2024), "Relatório (Word)" e "Ficha A e B (Excel)", no modelo
   do relatório que a equipe envia (sup-oae-rel.js), com o croqui das fotos e o lugar de cada foto (relatório fotográfico situado).
   v377 (Sup 42 e Sup 46, 12/12/2026): Nova inspeção e editor do Anexo B pelo site (computador e celular, nota final calculada pela
   regra do Anexo C, conferida nas 25 inspeções da equipe), as fotos ligadas à Galeria e marcadas no croqui (cinco vistas, partes
   com nome, número da figura e seta), lugar sugerido pela legenda da equipe.
   v376 (pranchas Sup 39–49 do canvas de Medições, aprovadas em 12/12/2026: "sim para todas, pode implantar"): OAEs · P09 e P14A.
   Item novo em Cadastros da Medição da supervisora. As 61 OAEs do site (36 do Proarte, CT 424, e 25 sem Proarte) com:
     - o cadastro (Anexo A da Norma DNIT 010/2024): identificação, tramos, famílias de elementos e os números do croqui;
     - o croqui cadastral desenhado pelo site a partir desses números (a planta do QD-01 da equipe);
     - as inspeções com a data de cada ida a campo: as da Norma 010/2024 (Anexo B) e as fichas do modelo antigo, só para consulta;
     - a medida que vale no P09: a de campo; o cadastro do site aparece ao lado, com aviso quando difere (decisão de 12/12).
   "Conferir a carga" (Sup 45): o arquivo carga-oaes.json, montado das pastas da equipe sem mexer nelas, é conferido na tela e
   gravado OAE por OAE. Nada que já está no site é sobrescrito (versão 0 = só grava o que ainda não existe).
   Banco: tabela sup_oae (migração 37), uma linha por OAE e registro ('cad' ou 'i-aaaa-mm-dd'). Editam Administrador, engenheiro e
   auxiliar (como o resto da Supervisão); tudo fica em sup_hist, com quem mudou e quando.
   Tudo o que vem de supervisora.js chega pelo objeto x (oaCtx()). As próximas versões: v377 croqui com as fotos e a inspeção
   pelo celular; v379 relatórios (P14A, P09, relatório fotográfico situado); v380 volume e planilha resumo; v381 a NC ligada ao elemento; v382 a evolução das NCs na inspeção seguinte; v383 medição e pacote. */
(function () {
  'use strict';

  var NOTA = { 1: 'Crítica', 2: 'Ruim', 3: 'Regular', 4: 'Boa', 5: 'Excelente' };
  function notaTxt0(n) { var m = Number(n); return m >= 1 && m <= 5 ? m + ' - ' + NOTA[m] : String(n); }
  var ORIG_CARGA = 'carga de 12/12/2026 (pastas da equipe)';
  // o que se edita no cadastro: [caminho, rótulo, tipo ('n' número | 't' texto), dica]
  var IDENT = [['ident.sge', 'Código SGE', 't'], ['ident.snv', 'SNV', 't'], ['ident.municipio', 'Município', 't'], ['ident.tipo', 'Tipo de estrutura', 't'],
    ['ident.material', 'Material', 't'], ['ident.ext', 'Extensão medida em campo (m)', 'n'], ['ident.larg', 'Largura medida em campo (m)', 'n'], ['anexoA.coord_croqui', 'Coordenadas (croqui)', 't']];
  var CROQ = [['croqui.comp', 'Comprimento (m)', 'n'], ['croqui.larg', 'Largura do tabuleiro (m)', 'n'], ['croqui.apoios', 'Linhas de apoio', 'n'], ['croqui.pilares', 'Pilares por linha', 'n'],
    ['croqui.vigas', 'Longarinas', 'n'], ['croqui.de', 'Sentido: de', 't'], ['croqui.para', 'Sentido: para', 't'], ['croqui.data', 'Data do levantamento', 'd']];
  var TRAMO = [['tramo', 'Tramo'], ['tipo_estrutura', 'Tipo de estrutura'], ['sistema_construtivo', 'Sistema construtivo'], ['extensao', 'Extensão (m)']];
  var ELEM = [['familia', 'Família de elementos'], ['detalhe', 'Detalhe'], ['individuais', 'Elementos']];

  var S = { lista: null, listaErr: '', lendo: false, fil: 'todas', aba: 'cad', oae: {}, ed: null, edOae: '', grav: false, insp: '', iaba: 'notas', carga: null, cFil: 'todas', cMarca: {}, cVai: null, ses: 0, ie: null, ieOae: '', ieId: '', ieVer: 0, ieNova: false, ieSujo: false, ieMsg: '', fp: {}, cq: { insp: '', vista: 'planta', sel: null, parte: null, partes: [] } };
  function zera() { if (ARR) arrLimpa(true); tiraAdiado(); if (cqpEl) { cqpEl.remove(); cqpEl = null; } S = { lista: null, listaErr: '', lendo: false, fil: 'todas', aba: 'cad', oae: {}, ed: null, edOae: '', grav: false, insp: '', iaba: 'notas', carga: null, cFil: 'todas', cMarca: {}, cVai: null, ses: S.ses + 1, ie: null, ieOae: '', ieId: '', ieVer: 0, ieNova: false, ieSujo: false, ieMsg: '', fp: {}, cq: { insp: '', vista: 'planta', sel: null, parte: null, partes: [] } };  voltaAplica(); }

  function clone(o) { return JSON.parse(JSON.stringify(o)); }
  function nBr(v, d) { if (v === null || v === undefined || v === '' || !isFinite(Number(v))) return ''; return Number(v).toLocaleString('pt-BR', { minimumFractionDigits: d == null ? 2 : d, maximumFractionDigits: d == null ? 2 : d }); }
  // número escrito como no Brasil (1.234,56 ou 1234,56 ou 1234.56); vazio = null; o resto (negativo, 1e5, 0x10, letras) = NaN
  function nLe(t) {
    var s = String(t == null ? '' : t).replace(/\s/g, ''); if (!s) return null;
    if (/,/.test(s)) s = s.replace(/\./g, '').replace(',', '.');
    return /^\d+(\.\d+)?$/.test(s) ? Number(s) : NaN;
  }
  var INTEIRO = { 'croqui.apoios': 1, 'croqui.pilares': 1, 'croqui.vigas': 1 };
  function pos(v) { return typeof v === 'number' && isFinite(v) && v > 0; }
  // a nota da inspeção: a final da Norma, senão a da ficha
  function notaInsp(s) { return s ? (s.nota_final != null ? s.nota_final : s.ficha && s.ficha.nota) : null; }
  function pega(o, cam) { return cam.split('.').reduce(function (a, k) { return a == null ? undefined : a[k]; }, o); }
  function poe(o, cam, v) { var ks = cam.split('.'), a = o; ks.slice(0, -1).forEach(function (k, i) { if (a[k] == null || typeof a[k] !== 'object') a[k] = /^\d+$/.test(ks[i + 1]) ? [] : {}; a = a[k]; }); a[ks[ks.length - 1]] = v; }
  function notaN(t) { var m = /^\s*([1-5])/.exec(String(t == null ? '' : t)); return m ? Number(m[1]) : null; }
  function notaHtml(x, t) {
    var n = notaN(t); if (!t && t !== 0) return '<span class="sup-sel cin">—</span>';
    var tx = typeof t === 'number' ? t + ' - ' + NOTA[t] : String(t);
    return '<span class="sup-oa-nota n' + (n || 0) + '">' + x.esc(tx) + '</span>';
  }
  // Estado de condição (Anexo D): 4 Bom, 3 Razoável, 2 Ruim, 1 Severo
  function ecHtml(x, t) { var n = notaN(t), c = n === 1 || n === 2 ? 'n2' : n === 3 ? 'n3' : n === 4 ? 'n4' : 'n0'; return t ? '<span class="sup-oa-nota ' + c + '">' + x.esc(t) + '</span>' : ''; }
  function dBr(iso) { var m = /^(\d{4})-(\d{2})-(\d{2})/.exec(iso || ''); return m ? m[3] + '/' + m[2] + '/' + m[1] : ''; }

  // ---------------- as OAEs do site (pontos do 424 e das OAEs sem Proarte)
  // v408 (O13): o km e o cadastro incompleto pela regra única de supervisora.js (window.SupKm), a mesma do Produto 07
  function kmNum(v) { return window.SupKm.num(v); }
  function incMotivo(km, nome) { return window.SupKm.motivo(km, nome); }
  function oaes(x) {
    var l = [];
    (x.api.contratos() || []).forEach(function (c) {
      if (c.tipo !== 'oae') return;
      var sp = !!c.semProarte;
      (c.pontos || []).forEach(function (p) {
        var km = kmNum(p.kmIni); if (km == null) km = kmNum(p.kmLocal);   // v408 (O13): vazio ou texto não vira km 0
        l.push({ k: c.id + ':' + p.id, cid: c.id, pid: p.id, nome: p.nome || p.codigo || p.id, codigo: p.codigo || '', km: km, ext: nLe(p.extensao), larg: nLe(p.largura),
          material: p.material || '', municipio: p.municipio || '', snv: p.snv || '', nota: p.nota != null ? p.nota : null, sp: sp, ct: sp ? 'Sem Proarte' : 'Proarte 424',
          inc: incMotivo(km, p.nome) });   // v408 (O13/F14): sem km ou ainda "Nova OAE" (o "+ OAE" do diagrama) = cadastro incompleto, fora das contas
      });
    });
    return l.sort(function (a, b) { return (a.km == null ? 9999 : a.km) - (b.km == null ? 9999 : b.km); });
  }
  function conta(x) { return oaes(x).filter(function (o) { return !o.inc; }).length; }   // v408 (O13): só as de cadastro completo
  function acha(x, k) { return oaes(x).filter(function (o) { return o.k === k; })[0] || null; }

  // a lista resumida do banco (uma linha por OAE e registro, sem o miolo)
  // lê uma vez; com erro, para e mostra "Tentar de novo" (não tenta sozinha); "forca" relê mesmo com outra leitura no meio (vale a última)
  function carregaLista(x, forca) {
    if (!forca && (S.lendo || S.lista || S.listaErr)) return;
    var se = S.ses, rq = S.lreq = (S.lreq || 0) + 1, vale = function () { return se === S.ses && rq === S.lreq; };
    S.lendo = true; S.listaErr = '';
    x.api.oaeLer(null).then(function (r) { if (vale()) S.lista = Array.isArray(r) ? r : []; }, function (e) { if (vale()) S.listaErr = x.erroTxt(e); })
      .then(function () { if (!vale()) return; S.lendo = false; if (podeRedesenhar()) x.redesenha(); });
  }
  function resumoDe(k) {
    var rs = (S.lista || []).filter(function (r) { return r.oae === k; }), cad = rs.filter(function (r) { return r.id === 'cad'; })[0] || null;
    var ins = rs.filter(function (r) { return r.id !== 'cad'; }).sort(function (a, b) { return a.id < b.id ? 1 : a.id > b.id ? -1 : 0; });
    return { cad: cad, insp: ins };
  }
  // a inspeção em edição sumiu do banco (outra pessoa tirou)
  function ieOrfa(k) { var l = linhas(k); return !!(S.ie && S.ieOae === k && !S.ieNova && l && !l.some(function (r) { return r.id === S.ieId; })); }
  function carregaOae(x, k, forca) {
    var o = S.oae[k]; if (o && !forca && (o.lendo || (o.rows && o.rev != null && o.rev >= pisoDe(k) && !o.duvida) || o.erro)) return;   // (7ª) a fotografia incompleta é relida ao entrar
    // (Astra, v411, 5ª) o número da leitura só diz se esta é a que a tela espera (o "Lendo…" e o aviso de erro); os dados entram pela
    // revisão da OAE (poeLeitura), venha a resposta de onde vier
    var se = S.ses, lq = novaLeit(), st = S.oae[k] || (S.oae[k] = {});
    st.lendo = lq; delete st.erro;
    lerRev(x, k).then(function (r) {
      if (se !== S.ses) return;
      poeLeitura(x, k, r, lq);
      var s2 = S.oae[k]; if (s2 && s2.lendo === lq) delete s2.lendo;
    }, function (e) {
      // (Astra, v411, 5ª) o erro não põe de volta as linhas de quando a leitura começou: fica o que está no cache agora
      if (se !== S.ses) return; var s2 = S.oae[k]; if (!s2 || s2.lendo !== lq) return;
      delete s2.lendo; s2.erro = x.erroTxt(e); s2.erroLq = lq;
    }).then(function () { if (se !== S.ses) return; if (podeRedesenhar() || ieOrfa(k)) x.redesenha(); else depoisDoCampo(x, se); });   // com o cadastro em edição ou o cursor num campo, redesenha quando o campo perde o foco
  }
  // (Astra, v411, 3ª a 6ª rodadas; migração 39) o cache de cada OAE é uma fotografia inteira do banco com o número de revisão da OAE
  // (sup_oae_rev, que sobe a cada gravação ou exclusão de qualquer linha dela). A ordem em que os pedidos começam não diz em que ordem
  // o banco os atendeu, e a falta de uma linha não diz se ela saiu ou se ainda não existia; a revisão diz. Então:
  //  - uma leitura entra inteira, no lugar do que havia, só se a revisão dela é maior que a do cache e não é menor que o piso da OAE;
  //  - o piso (S.piso) é a revisão da última gravação deste aparelho (ou da carga) que o cache não pôde encaixar em ordem: uma leitura
  //    de antes dela não volta a tela para trás (nem repovoa o cache apagado no fim da carga);
  //  - a gravação deste aparelho entra no cache se a revisão dela é maior que a do cache; se é a seguinte, o cache continua em ordem;
  //    se pulou alguma (outra pessoa gravou no meio), a linha entra, o piso sobe e a OAE é relida.
  // A edição aberta sem mudança local, de uma inspeção cuja versão mudou (ou que sumiu), fecha junto e a tela passa a mostrar o banco.
  // Com mudança local ela fica (o "Salvar" avisa do conflito); a edição de outra inspeção não é tocada.
  // (Astra, v411, 6ª rodada) e ainda:
  //  - a fotografia só serve para conferir uma exportação (PDF, Word, Excel) se está COMPLETA: revisão conhecida, não abaixo do piso e
  //    sem dúvida (achado 53). Uma gravação que pulou revisões deixa a linha nova à vista, mas a fotografia fica incompleta até a releitura;
  //  - uma gravação sem confirmação válida, ou um "já não estava" (ja: true), não mexe nas linhas: a OAE fica "em dúvida" e é relida; a
  //    leitura da mesma revisão passa a valer (achados 57 e 59);
  //  - o fim da carga guarda a maior revisão conhecida no piso e corta as leituras começadas antes dele (achado 54);
  //  - além da versão, o conteúdo (a assinatura do JSON) entra nas comparações: uma mudança feita por SQL à mão não passa (achado 58;
  //    a migração 40 também sobe a versão nesse caso).
  // (Astra, v411, 7ª rodada) e mais:
  //  - a dúvida guarda o número da última leitura já pedida quando ela surgiu: só uma leitura pedida DEPOIS a encerra (achado 61);
  //  - todo resultado desconhecido de uma gravação (sem rede, resposta cortada, prazo, erro do servidor) e todo conflito deixam a OAE em
  //    dúvida, e a fotografia não serve para exportar até a releitura (achado 62);
  //  - uma leitura começada antes do fim da carga não entra, mas se trouxer revisão maior que tudo o que se sabe, sobe o piso e a OAE é
  //    relida (achado 63);
  //  - e a trava final: logo antes de entregar o PDF, o Word ou o Excel, uma leitura nova do banco precisa trazer a inspeção e o cadastro
  //    exatamente como na conferência; senão o arquivo não sai (achados 61 a 63, por qualquer caminho).
  // (8ª, Neon, achado 69) o número das leituras é do módulo: fechar e reabrir a Supervisão (zera) não o faz voltar
  var LSEQ = 0;
  function novaLeit() { return ++LSEQ; }
  // a releitura agendada só vale na sessão em que foi pedida
  function releLogo(x, k) { var se = S.ses; setTimeout(function () { if (se === S.ses) carregaOae(x, k, true); }, 0); }
  function pisoDe(k) { return (S.piso && S.piso[k]) || 0; }
  function sobePiso(k, rev) { var p = S.piso || (S.piso = {}); p[k] = Math.max(p[k] || 0, rev); }
  function corteDe(k) { return (S.corte && S.corte[k]) || 0; }
  function fotoCompleta(k) { var st = S.oae[k]; return !!(st && st.rows && st.rev != null && st.rev >= pisoDe(k) && !st.duvida); }
  var SIG = typeof WeakMap === 'function' ? new WeakMap() : null;
  function sigDe(o) { if (!o || typeof o !== 'object' || !SIG) return estavel(o); var s = SIG.get(o); if (s == null) { s = estavel(o); SIG.set(o, s); } return s; }
  function assin(rows) { return (rows || []).map(function (z) { return z.id + ':' + (z.versao || 0) + ':' + sigDe(z.dados); }).sort().join(','); }
  // (achado 60) a aba aberta antes da atualização pode ter o app.js velho, sem a leitura com revisão
  function lerRev(x, k) { return typeof x.api.oaeLerRev === 'function' ? x.api.oaeLerRev(k) : Promise.reject(new Error('o site foi atualizado: recarregue a página')); }
  function emDuvida(x, k) { var st = S.oae[k]; if (st) { st.duvida = true; st.duvidaLq = LSEQ; } releLogo(x, k); }
  function semConfirmar(e) { return /resposta inválida/.test(e && e.message || ''); }
  // (7ª, achado 62) o banco pode ter gravado: sem rede, resposta que não chegou inteira, prazo, erro do servidor ou resposta inválida.
  // Um 4xx do banco (conflito, sem acesso) e o "só consulta" da aba não chegaram a gravar.
  function incerto(e) { return !!e && (e.status === 0 || e.status >= 500 || semConfirmar(e)); }
  // devolve true se a leitura entrou no cache; a tela é redesenhada quando o que ela mostra mudou
  function poeLeitura(x, k, r, lq) {
    var st = S.oae[k] || (S.oae[k] = {}), rev = r.rev, fecha = !st.duvida || lq > (st.duvidaLq || 0);   // (7ª, 61) só uma leitura pedida depois da dúvida a encerra
    if (rev < pisoDe(k)) return false;   // de antes de uma gravação deste aparelho
    if (lq <= corteDe(k)) {   // começada antes do fim da carga: não entra; (7ª, 63) mas, se é mais nova que tudo o que se sabe, o piso sobe e relê
      if (rev > Math.max(pisoDe(k), st.rev == null ? -1 : st.rev)) { sobePiso(k, rev); releLogo(x, k); }
      return false;
    }
    if (st.rows && st.rev != null && (st.duvida && fecha ? rev < st.rev : rev <= st.rev)) {   // velha: o cache já tem uma fotografia igual ou mais nova
      if (rev === st.rev && !st.duvida && lq >= (st.erroLq || 0)) { delete st.erro; delete st.erroLq; }   // (6ª, achado 56) a mesma revisão, lida depois do erro: o aviso sai
      return false;
    }
    var antes = st.rows ? assin(st.rows) : null, tinha = !!S.ie;
    st.rows = normRows(r.linhas); st.rev = rev; if (fecha) { delete st.duvida; delete st.duvidaLq; }
    if (lq >= (st.erroLq || 0)) { delete st.erro; delete st.erroLq; }   // (Astra, v411, 5ª, achado 51) o aviso de uma leitura mais nova que falhou fica
    ieConfere(k);
    if (antes !== null && antes !== assin(st.rows)) {   // (Astra, v411, 5ª, achado 46) o que a tela mostra mudou: redesenha já (ou quando o campo perde o foco)
      var se = S.ses;
      setTimeout(function () { if (se !== S.ses) return; if (podeRedesenhar() || (tinha && !S.ie)) x.redesenha(); else depoisDoCampo(x, se); }, 0);
    }
    return true;
  }
  // a gravação deste aparelho (salvar a inspeção ou o cadastro; row = null: tirar a inspeção id)
  function gravouRow(x, k, id, row, resp) {
    var st = S.oae[k] || (S.oae[k] = {}), cur = st.rev == null ? -1 : st.rev, rev = resp && typeof resp === 'object' ? resp.rev : null;
    // (6ª, achado 57) sem a revisão válida, o resultado é desconhecido: as linhas não mudam, a OAE fica em dúvida e é relida
    if (typeof rev !== 'number' || !isFinite(rev) || rev < 0 || Math.floor(rev) !== rev) { emDuvida(x, k); return; }
    // (6ª, achado 59) "já não estava": esta operação não mudou nada; a revisão devolvida pode ser de outra gravação (uma recriação)
    if (resp.ja) { sobePiso(k, rev); emDuvida(x, k); return; }
    if (!st.rows) { sobePiso(k, rev); releLogo(x, k); return; }   // sem a OAE no cache: relê
    if (rev <= cur) return;   // (Astra, v411, 5ª, achado 47) a confirmação atrasada: o cache já tem uma fotografia desta gravação ou mais nova
    st.rows = st.rows.filter(function (z) { return z.id !== id; }).concat(row ? [row] : []);
    if (rev === cur + 1) st.rev = rev;
    else { sobePiso(k, rev); releLogo(x, k); }   // outra gravação no meio: o cache relê a OAE inteira
    ieConfere(k);   // (7ª, achado 68) a edição limpa de uma inspeção tirada (ou mudada) daqui também fecha
  }
  function ieConfere(k) {
    if (S.ie && S.ieOae === k && !S.ieNova && !S.ieSujo) { var ri = (linhas(k) || []).filter(function (r) { return r.id === S.ieId; })[0]; if (!ri || (ri.versao || 0) !== (S.ieVer || 0) || (S.ieSig0 != null && sigDe(ri.dados) !== S.ieSig0)) ieSai(); }
  }
  // a leitura da conferência do PDF e do Relatório entra no cache primeiro (mesmo que a montagem tenha parado: achado 52); devolve as linhas
  function lida(x, k, r, lq) { poeLeitura(x, k, r, lq); var nr = normRows(r.linhas); nr.rev = r.rev; return nr; }
  // as versões, no cache, da inspeção e do cadastro (null: a inspeção não está mais): a montagem do PDF e a do Relatório guardam
  // essas versões quando conferem o banco e param se elas mudarem (salvar ou tirar aqui, ou uma leitura trazendo versão nova)
  // (Astra, v411, 4ª a 6ª) a montagem só segue se a inspeção e o cadastro da resposta são os da janela E são os que o cache tem agora
  // (se o cache já tem uma revisão mais nova, com outra versão, esta resposta é velha: para). Devolve os dados copiados da própria resposta.
  function confere(x, k, id, nr, vI, vC, dI, dC) {
    var ri = nr.filter(function (z) { return z.id === id; })[0], rc = nr.filter(function (z) { return z.id === 'cad'; })[0];
    if (!ri || !ri.dados || ri.dados.tipo === 'antiga') { if (versoesDe(k, id) === null) { carregaLista(x, true); throw new Error('sumiu'); } throw new Error('mudou'); }
    if ((ri.versao || 0) !== vI || (rc ? rc.versao || 0 : -1) !== vC || estavel(ri.dados) !== dI || (rc ? estavel(rc.dados) : '') !== dC) { carregaLista(x, true); throw new Error('mudou'); }
    // (6ª, achado 53) a resposta só vale se o cache ficou com uma fotografia completa da MESMA revisão dela; senão relê e para
    if (!fotoCompleta(k)) { carregaOae(x, k, true); throw new Error('mudou'); }
    if (S.oae[k].rev !== nr.rev || fotoDe(k, id) !== vI + '|' + vC + '#' + dI + '#' + dC) throw new Error('mudou');
    return { ins: clone(ri.dados), cad: rc && rc.dados ? clone(rc.dados) : {} };
  }
  // (6ª, achado 58) versões e conteúdo da inspeção e do cadastro no cache (null: a inspeção não está)
  function fotoDe(k, id) { return fotoDeRows(linhas(k) || [], id); }
  function fotoDeRows(l, id) {
    var ri = l.filter(function (r) { return r.id === id; })[0], rc = l.filter(function (r) { return r.id === 'cad'; })[0];
    return ri ? (ri.versao || 0) + '|' + (rc ? rc.versao || 0 : -1) + '#' + sigDe(ri.dados) + '#' + (rc ? sigDe(rc.dados) : '') : null;
  }
  // (7ª, achados 61 a 63) a trava final: uma leitura nova (pedida agora, depois da montagem) precisa trazer a inspeção e o cadastro
  // exatamente como na conferência (v = fotoDe da conferência); senão o arquivo não sai. A leitura também entra no cache.
  function selo(x, k, id, v) {
    var lq = novaLeit(), se = S.ses;
    return lerRev(x, k).then(function (rv) { if (se !== S.ses) throw new Error('parado');   // (8ª, Neon, 69) a resposta de antes de fechar a Supervisão não entra no cache novo
      var nr = lida(x, k, rv, lq); if (v == null || fotoDeRows(nr, id) !== v) { var e = new Error('mudou'); e.selo = true; throw e; } });
  }
  function confereVale(k, id, v) { return v == null || (fotoCompleta(k) && fotoDe(k, id) === v); }
  function versoesDe(k, id) {
    var l = linhas(k) || [], ri = l.filter(function (r) { return r.id === id; })[0], rc = l.filter(function (r) { return r.id === 'cad'; })[0];
    return ri ? (ri.versao || 0) + '|' + (rc ? rc.versao || 0 : -1) : null;
  }
  function linhas(k) { var o = S.oae[k]; return o && o.rows ? o.rows : null; }
  // v377: o número da figura vira inteiro positivo e único (ele entra no HTML e no desenho); o resto do que vem do banco passa por x.esc
  function normFotos(d) {
    if (!d || typeof d !== 'object' || !Array.isArray(d.fotos)) return d;
    var vistos = {}, mx = 0;
    d.fotos = d.fotos.filter(function (f) { return f && typeof f === 'object'; });
    d.fotos.forEach(function (f) { var n = parseInt(f.n, 10); f.n = isFinite(n) && n > 0 && n < 100000 && !vistos[n] ? n : 0; if (f.n) { vistos[f.n] = 1; mx = Math.max(mx, f.n); } });
    d.fotos.forEach(function (f) { if (!f.n) { f.n = ++mx; vistos[f.n] = 1; } });
    // v411 (Astra, 3ª): o vão do lugar vira número (um "1" em texto passava na conferência do PDF e não se desenhava)
    d.fotos.forEach(function (f) { var l = f.lugar; if (l && typeof l === 'object' && l.vao != null && typeof l.vao !== 'number') { var v = l.vao === '' ? NaN : Number(l.vao); l.vao = isFinite(v) && v > 0 ? v : null; } });
    return d;
  }
  function normRows(r) { return (Array.isArray(r) ? r : []).map(function (z) { if (z && z.dados) normFotos(z.dados); return z; }); }
  function cadDe(k) { var r = (linhas(k) || []).filter(function (r) { return r.id === 'cad'; })[0]; return r || null; }
  function inspsDe(k) { return (linhas(k) || []).filter(function (r) { return r.id !== 'cad'; }).sort(function (a, b) { return a.id < b.id ? 1 : a.id > b.id ? -1 : 0; }); }

  // v440 (correção 4): sem medida de campo, croqui e cadastro do site com mais de 10% de diferença na área pedem uma escolha (o croqui pode ser da
  // ponte antiga). A escolha fica em cad.medEsc = { de: 'croqui' | 'site', a, b, por, em } (a, b: as duas áreas na hora) e só vale para aquelas áreas.
  var DIF_P09 = 0.10;
  function areaR(e, l) { return Math.round(e * l * 10000) / 10000; }
  function muitoDif(a, b) { return Math.abs(a - b) > DIF_P09 * b; }
  function escVale(z, a, b) { return !!z && typeof z === 'object' && (z.de === 'croqui' || z.de === 'site') && Math.abs(Number(z.a) - a) < 0.01 && Math.abs(Number(z.b) - b) < 0.01; }
  // as medidas que valem (P09: a de campo; sem ela, a do croqui; sem ele, a do cadastro do site)
  function medidas(o, cad) {
    var d = cad || {}, i = d.ident || {}, c = d.croqui || {};
    if (pos(i.ext) && pos(i.larg)) return { ext: i.ext, larg: i.larg, de: 'medida em campo (Norma 010/2024)' };
    if (pos(c.comp) && pos(c.larg)) {
      var mc = { ext: c.comp, larg: c.larg, de: 'croqui cadastral' + (c.data ? ' de ' + dBr(c.data) : '') };
      if (!(o && pos(o.ext) && pos(o.larg))) return mc;
      var ms = { ext: o.ext, larg: o.larg, de: 'cadastro do site' }, aC = areaR(c.comp, c.larg), aS = areaR(o.ext, o.larg);
      if (!muitoDif(aC, aS)) return mc;
      var r = escVale(d.medEsc, aC, aS) ? (d.medEsc.de === 'site' ? ms : mc) : mc;
      r.duas = { croqui: mc.de, ce: c.comp, cl: c.larg, a: aC, se: o.ext, sl: o.larg, b: aS };
      if (escVale(d.medEsc, aC, aS)) r.esc = d.medEsc; else r.pend = true;
      return r;
    }
    if (o && pos(o.ext) && pos(o.larg)) return { ext: o.ext, larg: o.larg, de: 'cadastro do site' };
    return null;
  }
  function resMedidas(o, r) {   // a mesma conta com o resumo da lista
    var s = r && r.resumo ? r.resumo : null;
    var tO = !!o && pos(o.ext) && pos(o.larg), aS = tO ? areaR(o.ext, o.larg) : 0;
    if (s && pos(s.ext) && pos(s.larg)) {
      var m0 = { ext: s.ext, larg: s.larg, de: typeof s.de === 'string' && s.de ? s.de : 'campo ou croqui' }, aC = areaR(s.ext, s.larg);
      // v440: a lista só sabe com certeza quando o resumo diz que é do croqui; sem origem (carga de 12/12), "talvez": a OAE aberta decide
      if (tO && !/^medida em campo/.test(m0.de) && muitoDif(aC, aS) && !escVale(s.medEsc, aC, aS)) { m0.pend = /^croqui/.test(m0.de) ? true : 'talvez'; m0.b = aS; }
      return m0;
    }
    if (tO && s && s.medEsc && s.medEsc.de === 'site' && Math.abs(Number(s.medEsc.b) - aS) >= 0.01) return { ext: o.ext, larg: o.larg, de: 'cadastro do site', pend: muitoDif(Number(s.medEsc.a), aS) ? true : 'talvez', b: Number(s.medEsc.a) };   // o cadastro do ponto mudou depois da escolha
    return o && pos(o.ext) && pos(o.larg) ? { ext: o.ext, larg: o.larg, de: 'cadastro do site' } : null;
  }

  // ---------------- a lista (Sup 41, à esquerda)
  var FILS = [['todas', 'Todas'], ['i26', 'Inspecionadas no ano'], ['n12', 'Nota 1 ou 2'], ['sem', 'Sem inspeção nova'], ['p424', 'Proarte 424'], ['sp', 'Sem Proarte'], ['inc', 'Cadastro incompleto']];
  function anoAtual() { return String(new Date().getFullYear()); }   // v408 (O18): o ano de hoje, não 2026 fixo
  function filNome(f) { return f[0] === 'i26' ? 'Inspecionadas em ' + anoAtual() : f[1]; }
  // v419 (T12): a medição de trabalho e as OAEs que ela já tem (x.medOae vem de supervisora.js; null enquanto lê)
  function naMed(x) { var m = x.medOae ? x.medOae() : null; return m && !m.erro ? m : null; }
  function naMedDe(m, k) { var o = m && m.oae, r = []; if (!o) return r; if (o.p09.some(function (z) { return z.k === k; })) r.push('P09'); if (o.p14.some(function (z) { return z.k === k; })) r.push('P14A'); return r; }
  function passa(f, o, rs, m) {
    if (f === 'na') return !o.inc && naMedDe(m, o.k).length > 0;   // v419: as que estão na medição de trabalho
    // inspeção nova = na Norma 010/2024 (as fichas antigas são só consulta)
    var ult = rs.insp[0], nt = ult && ult.resumo ? notaN(ult.resumo.nota) : notaN(o.nota);
    var nova = rs.insp.filter(function (r) { return r.resumo && r.resumo.tipo !== 'antiga'; }), ano = anoAtual(), em26 = nova.some(function (r) { return String(r.resumo.data || '').slice(0, 4) === ano; });
    if (f === 'inc') return !!o.inc;
    if (o.inc) return false;   // v408 (O13): a incompleta só aparece no filtro dela e fica fora das contas
    return f === 'todas' || (f === 'i26' && em26) || (f === 'n12' && (nt === 1 || nt === 2)) || (f === 'sem' && !nova.length) || (f === 'p424' && !o.sp) || (f === 'sp' && o.sp);
  }
  function lista(x) {
    carregaLista(x);
    var os = oaes(x), carregada = !!S.lista;
    var bts = '<button type="button" class="btn" data-s="pg" data-v="oaes-vol">Volume e planilha resumo</button> ' + (x.api.pode() ? '<button type="button" class="btn" data-s="pg" data-v="oaes-carga">Conferir a carga das pastas</button>' : '');
    var h = x.tit('OAEs · P09 e P14A', '', '<div class="sup-hb">' + bts + '</div>', '', x.comoF('oaes', ['As pontes da BR-230 com o cadastro (Anexo A), o croqui e as inspeções (Anexo B) da Norma DNIT 010/2024.', 'Vale todo mês; a medição só escolhe quais entram.']));
    if (S.listaErr) h += '<p class="sup-nota sup-falta sup-imp">Não deu para ler o cadastro das OAEs (' + x.esc(S.listaErr) + '). <button type="button" class="btn small" data-s="oa-rele">Tentar de novo</button></p>';
    var mt = naMed(x), fils = mt ? FILS.concat([['na', 'Na ' + mt.n + 'ª']]) : FILS;   // v419 (T12): filtro da medição de trabalho
    if (S.fil === 'na' && !mt) S.fil = 'todas';
    var cont = {}; fils.forEach(function (f) { cont[f[0]] = os.filter(function (o) { return passa(f[0], o, resumoDe(o.k), mt); }).length; });
    h += '<div class="sup-chips sup-oa-fil" role="tablist" aria-label="Filtro das OAEs">' + fils.map(function (f) { return '<button type="button" role="tab" data-s="oa-fil" data-v="' + f[0] + '" aria-selected="' + (S.fil === f[0]) + '">' + x.esc(filNome(f)) + ' (' + cont[f[0]] + ')</button>'; }).join('') + '</div>';
    h += naMedBox(x, mt, carregada);
    var nInc = cont.inc;
    h += '<p class="sup-nota sup-oa-conta">' + os.length + ' OAEs no inventário · ' + (os.length - nInc) + ' com cadastro completo' + ' · ' + (nInc ? '<b class="sup-falta">' + nInc + ' com cadastro incompleto</b> (sem km ou ainda "Nova OAE": fora das contas, do volume e da medição até completar o ponto no diagrama)' : '0 com cadastro incompleto') + '.</p>';
    var ls = os.filter(function (o) { return passa(S.fil, o, resumoDe(o.k), mt); });
    var lin = ls.map(function (o) {
      var rs = resumoDe(o.k), ult = rs.insp[0], m = resMedidas(o, rs.cad), sge = rs.cad && rs.cad.resumo && rs.cad.resumo.sge ? rs.cad.resumo.sge : (/^\d{6}$/.test(o.codigo) ? o.codigo : '');
      var nt = ult && ult.resumo ? notaHtml(x, ult.resumo.nota) : o.nota != null ? notaHtml(x, o.nota) + '<small>do cadastro</small>' : notaHtml(x, '');
      var ins = ult && ult.resumo ? x.esc(dBr(ult.resumo.data)) + '<small>' + (ult.resumo.tipo === 'antiga' ? 'ficha antiga' : 'Norma 010/2024') + (rs.insp.length > 1 ? ' · ' + rs.insp.length + ' no total' : '') + '</small>' : '<em class="sup-falta">' + (carregada ? 'nenhuma' : '…') + '</em>';
      var cr = rs.cad && rs.cad.resumo && rs.cad.resumo.croqui ? '<span class="sup-sel ok">desenhado</span>' : '<span class="sup-sel cin">' + (carregada ? 'faltam números' : '…') + '</span>';
      var cod = sge ? x.esc(sge) : o.codigo ? '<span class="sup-cinza">' + x.esc(o.codigo) + '</span><small>sem SGE</small>' : '<em class="sup-falta">sem código</em>';   // v408 (O14): o código do ponto em cinza; laranja só quando não há nenhum
      return '<tr role="row" data-s="pg" data-v="oae:' + x.esc(o.k) + '" tabindex="0"><td role="cell" data-r="Código SGE">' + cod + '</td><td role="cell" data-r="OAE"><b>' + x.esc(o.nome) + '</b><small>' + x.esc(o.ct) + (o.codigo && !/^\d{6}$/.test(o.codigo) && sge ? ' · ' + x.esc(o.codigo) : '') + (o.inc ? ' · <span class="sup-falta">cadastro incompleto</span>' : '') + '</small></td>' +
        '<td role="cell" class="n" data-r="km">' + (o.km != null ? nBr(o.km, 2) : '—') + '</td><td role="cell" class="n" data-r="Ext. × larg. (m)">' + (m ? nBr(m.ext) + ' × ' + nBr(m.larg) : '—') + '</td><td role="cell" class="n" data-r="Área P09 (m²)">' + (m && !o.inc ? nBr(m.ext * m.larg) + '<small>' + x.esc(m.de) + (m.pend === true ? ' · <span class="sup-falta">escolher a medida: o ' + (m.de === 'cadastro do site' ? 'croqui' : 'cadastro do site') + ' dá ' + nBr(m.b) + '</span>' : m.de !== 'cadastro do site' && pos(o.ext) && pos(o.larg) && Math.abs(m.ext * m.larg - o.ext * o.larg) > 0.005 * o.ext * o.larg ? ' · <span class="sup-falta">difere do cadastro do site (' + nBr(o.ext * o.larg) + ')</span>' : '') + '</small>' : '—') + '</td>' +   // v419 (T12): de onde veio, com aviso quando difere
        '<td role="cell" data-r="Última nota">' + nt + '</td><td role="cell" data-r="Inspeção">' + ins + '</td><td role="cell" data-r="Croqui">' + cr + '</td>' +
        '<td role="cell" data-r="' + (mt ? 'Na ' + mt.n + 'ª' : 'Na medição') + '">' + (naMedDe(mt, o.k).map(function (z) { return '<span class="sup-sel ok">' + z + ' · escolhida</span>'; }).join(' ') || '<span class="sup-cinza">—</span>') + '</td></tr>';   // v419 (T12)
    }).join('');
    h += '<div class="sup-tab sup-oa-lista sup-oa-cartoes"><table role="table" aria-label="OAEs"><thead role="rowgroup"><tr role="row"><th role="columnheader">Código SGE</th><th role="columnheader">OAE</th><th role="columnheader" class="n">km</th><th role="columnheader" class="n">Ext. × larg. (m)</th><th role="columnheader" class="n">Área P09 (m²)</th><th role="columnheader">Última nota</th><th role="columnheader">Inspeção</th><th role="columnheader">Croqui</th><th role="columnheader">' + (mt ? 'Na ' + mt.n + 'ª' : 'Na medição') + '</th></tr></thead><tbody role="rowgroup">' +
      (lin || '<tr role="row"><td role="cell" colspan="9" class="sup-oa-vazio"><em class="sup-falta">Nenhuma OAE neste filtro.</em></td></tr>') + '</tbody></table></div>';   // v408 (O12): os papéis ARIA mantêm a tabela para o leitor de tela quando vira cartão
    if (!carregada && !S.listaErr) h += '<p class="sup-nota sup-cinza">Lendo o cadastro e as inspeções…</p>';
    else if (carregada && !S.lista.length) h += '<p class="sup-nota">Nenhuma OAE com cadastro no site ainda. ' + (x.api.pode() ? 'Comece por "Conferir a carga das pastas", que traz o que a equipe já fez.' : '') + '</p>';
    else h += '<p class="sup-nota sup-cinza">As que não têm inspeção nova mostram a nota do cadastro do site. A área do P09 usa a medida de campo; sem ela, a do croqui; sem ele, a do cadastro.</p>';
    return h;
  }

  // v419 (F1, prancha T12): "Na 47ª · a equipe escolhe o que entra" (a escolha é na Nossa medição, passo 2)
  function naMedBox(x, mt, carregada) {
    if (!mt) return x.medOae && x.medOae() && x.medOae().erro ? '<p class="sup-nota sup-falta sup-imp">Não deu para ler a medição de trabalho (' + x.esc(x.medOae().erro) + '). <button type="button" class="btn small" data-s="ms-reler">Tentar de novo</button></p>' : '';
    var o = mt.oae || { p09: [], p14: [] }, ar = o.p09.reduce(function (a, z) { return a + z.area; }, 0), n = mt.n + 'ª', MS = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
    var mes = mt.ref ? MS[Number(String(mt.ref).slice(5, 7)) - 1].slice(0, 3) + '/' + String(mt.ref).slice(2, 4) : '';
    var vale = {}; oaes(x).forEach(function (q) { if (!q.inc) vale[q.k] = 1; });   // só as OAEs do site, de cadastro completo (as mesmas da escolha)
    var aptas = (S.lista || []).filter(function (r) { return vale[r.oae] && /^i-\d{4}-\d{2}-\d{2}(?:-\d{1,2})?$/.test(r.id) && r.resumo && r.resumo.tipo !== 'antiga' && !mt.usadas['p14|' + r.oae + '|' + r.id]; }).length;
    var dd = function (b) { return /^m2$/i.test(String(b.un)) ? 2 : 0; };
    var sd = function (b, un) { return b ? 'saldo: ' + nBr(b.qc, dd(b)) + ' ' + un + ' contratados · ' + nBr(b.m, dd(b)) + (mt.fechada ? ' executados até a ' + n : ' executados até a anterior') + ' · restam ' + nBr(Math.max(0, b.qc - b.m), dd(b)) + ' (' + x.esc(String(b.d).split(' - ')[0].replace(/^PRODUTO\s*\S+\s*-?/i, '').trim() || 'contrato original') + ')' : ''; };
    var esc0 = x.api.pode() && !mt.fechada;
    return '<section class="sup-oa-na" aria-label="OAEs na ' + n + '"><div class="sup-oa-na-h"><b>Na ' + n + (mes ? ' · ' + x.esc(mes) : '') + '</b> <span class="sup-cinza">· ' + (mt.fechada ? 'fechada: o que entrou na ' + n : 'a equipe escolhe o que entra (vai para a Nossa medição, passo 2)' + (mt.rasc ? '' : '; a ' + n + ' ainda não começou')) + '</span>' +
      '<button type="button" class="btn' + (esc0 ? ' primary' : '') + '" data-s="ms-oae-ir">' + (esc0 ? 'Escolher as OAEs e as inspeções da ' + n : 'Ver na Nossa medição') + '</button></div>' +
      '<div class="sup-oa-na-c"><div><small>P09 · cadastro (Anexo A + croqui), em m²</small><b>' + (o.p09.length ? o.p09.length + (o.p09.length === 1 ? ' OAE · ' : ' OAEs · ') + Number(ar).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 4 }) + ' m²' : 'nenhuma OAE escolhida · — m²') + '</b><small class="sup-cinza">' + sd(mt.b09, 'm²') + '</small></div>' +
      '<div><small>P14A · inspeção por demanda, em unidades</small><b>' + o.p14.length + ' un. ' + (o.p14.length === 1 ? 'escolhida' : 'escolhidas') + '</b><small>' + (carregada ? 'aptas: ' + aptas + (aptas === 1 ? ' inspeção' : ' inspeções') + ' na Norma 010/2024, de qualquer mês, que ainda não entraram' : '…') + '</small><small class="sup-cinza">' + sd(mt.b14, 'un.') + '</small></div></div>' +
      '<p class="sup-nota sup-cinza">Área pela regra de hoje: vale a medida de campo; sem ela, a do croqui cadastral; sem ele, a do cadastro do site. Quando croqui e cadastro diferem mais de 10%, alguém escolhe antes. A origem fica escrita.</p></section>';
  }
  // v419 (F1): para a Nossa medição. As OAEs de cadastro completo (com a área da lista) e as inspeções na Norma 010/2024, de qualquer mês
  function candidatos(x) {
    return x.api.oaeLer(null).then(function (r) {
      var rs = Array.isArray(r) ? r : [], por = {}, p09 = [], p14 = [];
      rs.forEach(function (z) { if (z && z.oae) (por[z.oae] = por[z.oae] || []).push(z); });
      oaes(x).filter(function (o) { return !o.inc; }).forEach(function (o) {
        var l = por[o.k] || [], cad = l.filter(function (z) { return z.id === 'cad'; })[0] || null, m = resMedidas(o, cad);
        p09.push({ k: o.k, nome: o.nome, km: o.km, ct: o.ct, area: m ? Math.round(m.ext * m.larg * 10000) / 10000 : null, de: m ? m.de : '', cad: !!cad, pend: m && m.pend ? m.pend : false });
        l.filter(function (z) { return z.id !== 'cad' && /^i-\d{4}-\d{2}-\d{2}(?:-\d{1,2})?$/.test(z.id) && z.resumo && z.resumo.tipo !== 'antiga'; }).forEach(function (z) {
          p14.push({ k: o.k, id: z.id, nome: o.nome, km: o.km, data: String(z.resumo.data || z.id.slice(2, 12)), nota: z.resumo.nota != null ? String(z.resumo.nota) : '' });
        });
      });
      p14.sort(function (a, b) { return (a.km == null ? 9999 : a.km) - (b.km == null ? 9999 : b.km) || (a.data < b.data ? 1 : a.data > b.data ? -1 : 0); });
      return { p09: p09, p14: p14 };
    });
  }
  // a área do P09 pela regra de hoje, com a origem (lê o cadastro inteiro da OAE)
  function areaP09(x, k) {
    var o = acha(x, k); if (!o) return Promise.reject(new Error('a OAE não está mais no site'));
    if (o.inc) return Promise.reject(new Error('cadastro incompleto (' + o.inc + ')'));
    return x.api.oaeLer(k).then(function (r) {
      var cad = (Array.isArray(r) ? r : []).filter(function (z) { return z && z.id === 'cad'; })[0], m = medidas(o, cad && cad.dados);
      if (!m) throw new Error('sem extensão e largura no cadastro');
      if (m.pend) { var ep = new Error('o croqui dá ' + nBr(m.duas.a) + ' m² e o cadastro do site ' + nBr(m.duas.b) + ' m²; escolha a medida na página da OAE'); ep.pend = true; throw ep; }   // v440
      return { area: Math.round(m.ext * m.larg * 10000) / 10000, ext: m.ext, larg: m.larg, de: m.de };
    });
  }

  // ---------------- a OAE aberta (Sup 41, à direita)
  function pagOae(x, k) {
    var o = acha(x, k);
    if (!o) return x.tit('OAE não encontrada', 'Esta OAE não está entre as do site (CT 424 e OAEs sem Proarte).') + '<button type="button" class="btn" data-s="pg" data-v="oaes">‹ OAEs</button>';
    carregaOae(x, k);
    var st = S.oae[k] || {}, cr = cadDe(k), cad = cr ? cr.dados : null, ins = inspsDe(k);
    var edita = S.ed && S.edOae === k, d = edita ? S.ed : cad || {};
    var i = d.ident || {}, m = medidas(o, d);
    var sub = [i.sge || (/^\d{6}$/.test(o.codigo) ? o.codigo : ''), 'BR-230/PA km ' + (o.km != null ? nBr(o.km, 2) : '—'), i.material || o.material, (d.tramos || []).length ? d.tramos.length + (d.tramos.length === 1 ? ' tramo' : ' tramos') : '', o.ct].filter(Boolean).map(x.esc).join(' · ');
    var h = '<div class="sup-oa-volta"><button type="button" class="btn small" data-s="pg" data-v="oaes">‹ OAEs</button></div>' + x.tit(i.nome || o.nome, sub, x.api.pode() && st.rows && !S.ed && !S.ie ? '<button type="button" class="btn primary" data-s="oa-inova">Nova inspeção</button>' : '');
    if (o.inc) h += '<p class="sup-nota sup-falta sup-oa-inc" role="note">Cadastro incompleto: ' + x.esc(o.inc) + '. Até completar o ponto no diagrama do contrato, esta OAE fica fora das contas, do volume e da medição.</p>';   // v408 (F14)
    if (st.erro) h += '<p class="sup-nota sup-falta sup-imp">Não deu para ler esta OAE (' + x.esc(st.erro) + '). <button type="button" class="btn small" data-s="oa-rele-oae" data-v="' + x.esc(k) + '">Tentar de novo</button></p>';
    if (!st.rows) return h + (st.erro ? '' : '<p class="sup-nota sup-cinza">Lendo o cadastro e as inspeções…</p>');   // sem ler, não mostra cadastro vazio nem "Editar"
    var nf = ins.length, nfotos = ins[0] && ins[0].dados && ins[0].dados.fotos ? ins[0].dados.fotos.length : 0;
    var ABAS = [['cad', 'Cadastro (Anexo A)'], ['croqui', 'Croqui'], ['insp', 'Inspeções (' + nf + ')']];
    if (S.insp && !st.lendo && !ins.some(function (r) { return r.id === S.insp; })) S.insp = '';   // v429 (Neon, 2ª): com a OAE sendo lida (a inspeção pode ser nova), espera a leitura
    h += '<nav class="sup-seg sup-oa-abas" aria-label="Partes da OAE">' + ABAS.map(function (a) { return '<button type="button" data-s="oa-aba" data-v="' + a[0] + '" aria-pressed="' + (S.aba === a[0]) + '">' + x.esc(a[1]) + '</button>'; }).join('') + '</nav>';
    var orfa = !!(S.ie && S.ieOae === k && !S.ieNova && !ins.some(function (r) { return r.id === S.ieId; }));
    if (orfa && S.aba !== 'insp') h += '<p class="sup-nota sup-falta" role="alert">A inspeção de ' + x.esc(dBr(S.ie.data)) + ' que você editava foi tirada por outra pessoa. O rascunho (com as marcações do croqui) continua com você: abra para salvar como uma inspeção nova, ou descarte. <button type="button" class="btn small" data-s="oa-aba" data-v="insp">Abrir o rascunho</button> <button type="button" class="btn small" data-s="oa-icancela">Descartar</button></p>';
    // v422 (O16): marcações (ou mudanças) da inspeção não salvas, vistas de outra aba: salvar ou descartar dali, sem voltar ao croqui
    if (S.ie && S.ieOae === k && !S.ieNova && !orfa && S.ieSujo && (S.aba === 'cad' || (S.aba === 'insp' && S.insp !== S.ieId)))
      h += '<div class="sup-oa-ieb sup-oa-pend"><span><b>Mudanças não salvas</b> na inspeção de ' + x.esc(campoTxt(S.ie)) + ' (marcações do croqui ou campos da inspeção).</span>' +
        '<span class="sup-oa-ibt"><button type="button" class="btn small primary" data-s="oa-isalva"' + (S.grav ? ' disabled' : '') + '>' + (S.grav ? 'Salvando…' : 'Salvar') + '</button> <button type="button" class="btn small" data-s="oa-icancela"' + (S.grav ? ' disabled' : '') + '>Descartar</button> <button type="button" class="btn small" data-s="oa-aba" data-v="croqui">Ver no croqui</button> <button type="button" class="btn small" data-s="oa-pend-insp">Abrir a inspeção</button></span>' +
        '<span class="sup-st" role="status">' + x.esc(S.ieMsg || '') + '</span></div>';
    if (S.aba === 'croqui') return h + (orfa ? '' : abaCroqui(x, o, k, d, edita, cr));
    if (S.aba === 'insp') return h + (S.ie && S.ieOae === k && (S.ieNova || orfa) ? inspEd(x, o, k, orfa) : S.insp ? inspecao(x, o, k, ins.filter(function (r) { return r.id === S.insp; })[0]) : abaInsp(x, o, k, ins));
    return h + abaCad(x, o, k, d, edita, cr, ins, m, nfotos);
  }
  function campo(x, d, cam, rot, tp, edita, dica) {
    var bad = edita && S.edBad && S.edBad[cam] !== undefined, v = pega(d, cam), vt = bad ? S.edBad[cam] : tp === 'n' ? nBr(v, cam === 'croqui.apoios' || cam === 'croqui.pilares' || cam === 'croqui.vigas' ? 0 : 2) : tp === 'd' ? (edita ? (v || '') : dBr(v)) : (v == null ? '' : String(v));
    if (!edita) return '<div class="sup-f ro"><span>' + x.esc(rot) + '</span><b>' + (vt ? x.esc(vt) : '<em class="sup-falta">a preencher</em>') + '</b>' + (dica ? '<small class="sup-orig">' + dica + '</small>' : '') + '</div>';
    return '<div class="sup-f"><label for="oa-' + cam + '">' + x.esc(rot) + '</label><input type="' + (tp === 'd' ? 'date' : 'text') + '" id="oa-' + cam + '" data-oa="' + cam + '" data-oat="' + tp + '"' + (tp === 'n' ? ' inputmode="decimal"' : '') + (bad ? ' aria-invalid="true"' : '') + (S.grav ? ' disabled' : '') + ' value="' + x.esc(vt) + '">' + (dica ? '<small class="sup-orig">' + dica + '</small>' : '') + '</div>';
  }
  function barraEd(x, k, edita, cr) {
    if (!x.api.pode()) return '';
    if (!edita) return '<button type="button" class="btn small" data-s="oa-ed" data-v="' + x.esc(k) + '">Editar o cadastro</button>';
    return '<span class="sup-oa-edb"><button type="button" class="btn small primary" data-s="oa-salva" data-v="' + x.esc(k) + '"' + (S.grav ? ' disabled' : '') + '>' + (S.grav ? 'Salvando…' : 'Salvar') + '</button> <button type="button" class="btn small" data-s="oa-cancela"' + (S.grav ? ' disabled' : '') + '>Cancelar</button> <span class="sup-st" role="status">' + (S.edMsg ? x.esc(S.edMsg) : S.edSujo ? 'Mudanças não salvas' : '') + '</span></span>';
  }
  function abaCad(x, o, k, d, edita, cr, ins, m, nfotos) {
    var i = d.ident || {};
    var dica = function (cam) {
      if (cam === 'ident.ext' && pos(i.extCad) && pos(i.ext) && Math.abs(i.ext - i.extCad) > 0.05) return 'cadastro ' + nBr(i.extCad);
      if (cam === 'ident.larg' && pos(i.largCad) && pos(i.larg) && Math.abs(i.larg - i.largCad) > 0.05) return 'cadastro ' + nBr(i.largCad);
      return '';
    };
    var site = '<div class="sup-f ro"><span>km (site)</span><b>' + (o.km != null ? nBr(o.km, 2) : '—') + '</b><small class="sup-orig az">site</small></div>' +
      '<div class="sup-f ro"><span>Extensão × largura no cadastro do site (m)</span><b>' + (pos(o.ext) && pos(o.larg) ? nBr(o.ext) + ' × ' + nBr(o.larg) : '—') + '</b><small class="sup-orig az">site</small></div>';
    var ident = '<div class="sup-grid sup-oa-grid">' + site + IDENT.map(function (f) { return campo(x, d, f[0], f[1], f[2], edita, dica(f[0])); }).join('') + '</div>';
    var tab = function (nome, cols, l) {
      if (!edita && !l.length) return '<p class="sup-nota"><em class="sup-falta">Nada cadastrado.</em>' + (x.api.pode() ? ' Use "Editar o cadastro".' : '') + '</p>';
      return '<p class="sup-desliza">Deslize a tabela para o lado para ver todas as colunas.</p><div class="sup-tab sup-fix1"><table><thead><tr>' + cols.map(function (c) { return '<th>' + x.esc(c[1]) + '</th>'; }).join('') + (edita ? '<th></th>' : '') + '</tr></thead><tbody>' + l.map(function (r, j) {   /* v409 (M3): tramos e afins: aviso e 1ª coluna presa no celular */
        return '<tr>' + cols.map(function (c) { return '<td>' + (edita ? '<input type="text" data-oa="' + nome + '.' + j + '.' + c[0] + '" data-oat="t"' + (S.grav ? ' disabled' : '') + ' value="' + x.esc(r[c[0]] == null ? '' : r[c[0]]) + '" aria-label="' + x.esc(c[1]) + ' ' + (j + 1) + '">' : x.esc(r[c[0]] == null ? '' : r[c[0]])) + '</td>'; }).join('') +
          (edita ? '<td><button type="button" class="btn small" data-s="oa-tira" data-v="' + nome + '" data-i="' + j + '"' + (S.grav ? ' disabled' : '') + ' aria-label="Tirar a linha ' + (j + 1) + '">Tirar</button></td>' : '') + '</tr>';
      }).join('') + '</tbody></table></div>' + (edita ? '<button type="button" class="btn small" data-s="oa-mais" data-v="' + nome + '"' + (S.grav ? ' disabled' : '') + '>+ Linha</button>' : '');
    };
    var av = (d.avisos || []).length ? '<p class="sup-nota sup-falta">Da carga: ' + d.avisos.map(x.esc).join('; ') + '. Confira o croqui.</p>' : '';
    var esq = '<section class="sup-pcard"><div class="sup-oa-h"><b>Identificação</b>' + barraEd(x, k, edita, cr) + '</div>' + ident + av + '</section>' +
      '<section class="sup-pcard"><div class="sup-oa-h"><b>Tramos</b><small>' + (d.tramos || []).length + '</small></div>' + tab('tramos', TRAMO, d.tramos || []) + '</section>' +
      '<section class="sup-pcard"><div class="sup-oa-h"><b>Famílias de elementos</b><small>' + (d.elementos || []).length + '</small></div>' + tab('elementos', ELEM, d.elementos || []) + '</section>';
    var ult = ins[0];
    var dir = '<section class="sup-pcard"><div class="sup-oa-h"><b>Croqui</b><small>desenhado pelo site</small></div><div class="sup-oa-mini">' + croquiSvg(x, o, d, true) + '</div><div><button type="button" class="btn small" data-s="oa-aba" data-v="croqui">Abrir o croqui</button></div></section>' +
      '<section class="sup-pcard"><div class="sup-oa-h"><b>Inspeções</b><small>' + ins.length + '</small></div>' + (ins.length ? '<ul class="sup-oa-il">' + ins.slice(0, 4).map(function (r) {
        var s = r.dados || {};
        return '<li><button type="button" class="sup-oa-ib" data-s="oa-insp" data-v="' + x.esc(r.id) + '"><b>' + x.esc(dBr(s.data)) + '</b> · ' + (s.tipo === 'antiga' ? 'ficha antiga (só consulta)' : 'Rotineira · Norma 010/2024') + ' · ' + notaHtml(x, notaInsp(s)) + ' · ' + ((s.fotos || []).length) + ' fotos</button></li>';
      }).join('') + '</ul>' : '<p class="sup-nota"><em class="sup-falta">Nenhuma inspeção no site.</em></p>') + '</section>' +
      '<section class="sup-pcard"><div class="sup-oa-h"><b>Na medição</b><small>P09</small></div>' + p09(x, o, d, m) + '</section>';
    return '<div class="sup-oa-2"><div>' + esq + (edita ? '' : x.histHtml('sup_oae', k + '|cad', 'do cadastro')) + '</div><div>' + dir + '</div></div>';
  }
  // v440 (correção 4): as duas medidas, para escolher
  function medCaixa(x, o, m) {
    var z = m.duas, pode = x.api.pode() && !S.ed && !S.ie, oc = !!S.medGrava, at = S.medSel && S.medSel.k === o.k ? S.medSel.v : m.esc ? m.esc.de : '';
    var op = function (v, rot, e, l, ar) { return '<label><input type="radio" name="oa-med" data-oa-ck="med|' + x.esc(o.k) + '|' + v + '"' + (at === v ? ' checked' : '') + (pode && !oc ? '' : ' disabled') + '> <span>' + x.esc(rot) + ': ' + nBr(e) + ' × ' + nBr(l) + ' = <b>' + nBr(ar) + ' m²</b></span></label>'; };
    return '<div class="sup-ms-lcx sup-oa-med" role="group" aria-label="Escolher a medida do P09"><p><b>Duas medidas muito diferentes: qual é a ponte de hoje?</b></p>' +
      op('croqui', m.duas.croqui.replace(/^c/, 'C'), z.ce, z.cl, z.a) + op('site', 'Cadastro do site', z.se, z.sl, z.b) +
      '<p>' + (m.pend ? 'Sem a escolha, a ponte não entra no P09.' : 'A escolha de hoje fica até você trocar.') + (S.ed || S.ie ? ' Salve ou saia da edição aberta para escolher.' : '') + '</p>' +
      (pode ? '<div class="sup-ms-lb"><button type="button" class="btn small primary" data-s="oa-med-ok" data-v="' + x.esc(o.k) + '"' + (oc ? ' disabled' : '') + '>' + (oc ? 'Gravando…' : 'Usar esta medida') + '</button>' +
        (m.pend ? '<button type="button" class="btn small" data-s="oa-med-campo" data-v="' + x.esc(o.k) + '"' + (oc ? ' disabled' : '') + '>Medir em campo</button>' : '<button type="button" class="btn small" data-s="oa-med-nao"' + (oc ? ' disabled' : '') + '>Cancelar</button>') + '</div>' : '') + '</div>';
  }
  function resumoCad(o, d) {
    var m = medidas(o, d), cr = d.croqui || {}, mm = m && m.de !== 'cadastro do site' ? m : null;   // a medida do site não se copia: ela pode mudar no cadastro do ponto
    var r = { sge: (d.ident || {}).sge || '', croqui: !!(cr.comp || cr.apoios || cr.vigas), ext: mm ? mm.ext : null, larg: mm ? mm.larg : null, de: mm ? mm.de : '', elementos: (d.elementos || []).length };   // v419: e de onde veio a medida
    if (m && m.esc) r.medEsc = { de: m.esc.de, a: m.esc.a, b: m.esc.b };
    return r;
  }
  function medGrava(x, k) {
    var o = acha(x, k), cr = cadDe(k); if (!o || !cr || !cr.dados || !x.api.pode() || S.ed || S.ie || S.medGrava) return;
    var m = medidas(o, cr.dados), v = S.medSel && S.medSel.k === k ? S.medSel.v : m && m.esc ? m.esc.de : '';
    if (!m || !m.duas) return;
    if (v !== 'croqui' && v !== 'site') { x.api.toast('Marque qual das duas medidas é a da ponte de hoje.', 4000); return; }
    var h = new Date(), d = clone(cr.dados), se = S.ses;
    d.medEsc = { de: v, a: m.duas.a, b: m.duas.b, por: x.api.nome(), em: h.getFullYear() + '-' + String(h.getMonth() + 1).padStart(2, '0') + '-' + String(h.getDate()).padStart(2, '0') };
    d.resumo = resumoCad(o, d); var tk = S.medGrava = {}; x.redesenha();
    x.api.oaeGravar(k, 'cad', d, cr.versao || 0, 'medida do P09: ' + (v === 'site' ? 'cadastro do site' : 'croqui') + ', escolhida').then(function (r) {
      if (se !== S.ses) return;
      gravouRow(x, k, 'cad', { oae: k, id: 'cad', dados: d, versao: r && r.versao ? r.versao : (cr.versao || 0) + 1, em: new Date().toISOString(), por: x.api.nome() }, r);
      S.medSel = null; S.medMuda = ''; if (S.rel && S.rel.k === k && S.rel.id === 'p09' && !S.rel.ocupado) S.rel = null; x.histLimpa('sup_oae', k + '|cad'); x.api.toast('Medida do P09 escolhida: ' + (v === 'site' ? 'cadastro do site' : 'croqui') + '.', 4000); carregaLista(x, true);
    }, function (e) {
      if (se !== S.ses) return;
      if (incerto(e) || /conflito/.test(e && e.message || '')) { emDuvida(x, k); carregaLista(x, true); }
      x.api.toast('Não deu para guardar a escolha (' + x.erroOae(e) + '). A OAE está sendo relida: confira e escolha de novo.', 8000);
    }).then(function () { if (se === S.ses && S.medGrava === tk) { S.medGrava = false; x.redesenha(); } });
  }
  function p09(x, o, d, m) {
    if (o && o.inc) return '<p class="sup-nota"><em class="sup-falta">Fora da medição enquanto o cadastro estiver incompleto (' + x.esc(o.inc) + '). As medidas continuam no cadastro, para consulta.</em></p>';   // v408 (O13)
    if (!m) return '<p class="sup-nota"><em class="sup-falta">Faltam a extensão e a largura.</em></p>';
    var a = m.ext * m.larg, h = '';
    if (m.duas && (m.pend || S.medMuda === o.k)) h = medCaixa(x, o, m);
    else {
      h = '<p class="sup-oa-p09">Área: ' + nBr(m.ext) + ' × ' + nBr(m.larg) + ' = <b>' + nBr(a) + ' m²</b><small>' + x.esc(m.de) + (m.esc ? ' · escolha de ' + x.esc(m.esc.por || '') + ' em ' + x.esc(dBr(m.esc.em)) : '') + '</small></p>';
      if (m.esc) {
        var ou = m.esc.de === 'site' ? ['O ' + m.duas.croqui, m.duas.ce, m.duas.cl, m.duas.a] : ['O cadastro do site', m.duas.se, m.duas.sl, m.duas.b];
        h += '<p class="sup-nota">' + x.esc(ou[0]) + ' diz ' + nBr(ou[1]) + ' × ' + nBr(ou[2]) + ' = ' + nBr(ou[3]) + ' m².' + (x.api.pode() && !S.ed && !S.ie ? ' <button type="button" class="sup-lnk" data-s="oa-med-muda" data-v="' + x.esc(o.k) + '">Mudar a escolha</button>' : '') + '</p>';
      } else if (pos(o.ext) && pos(o.larg) && m.de !== 'cadastro do site') {
        var b = o.ext * o.larg;
        if (Math.abs(a - b) / b > 0.01) h += '<p class="sup-nota sup-falta">O cadastro do site diz ' + nBr(o.ext) + ' × ' + nBr(o.larg) + ' = ' + nBr(b) + ' m². Vale ' + (/^medida em campo/.test(m.de) ? 'a medida de campo' : 'o croqui') + ' (decisão de 12/12/2026).</p>';
      }
    }
    // v427 (F5): o relatório do P09 (Anexo A + croqui), sem inspeção. O status fica sempre na tela (vazio até montar), para o leitor de tela anunciar
    var R0 = S.rel && S.rel.k === o.k && S.rel.id === 'p09' ? S.rel : null, oc = !!((S.rel && S.rel.ocupado) || (S.vol && S.vol.ocupado)), meu = !!(R0 && R0.ocupado);
    // (Neon, v427) a montagem deste botão usa aria-disabled (o foco fica nele); desligado por outro motivo, o status diz por quê
    var porque = !meu && (S.ed || S.ie) ? 'Disponível depois de salvar ou sair da edição aberta.' : !meu && oc ? 'Disponível quando terminar o outro relatório em montagem.' : '';
    var bP = function (sv, rot, tp) { return '<button type="button" class="btn small" data-s="' + sv + '"' + (meu ? (R0.tipo === tp ? ' aria-disabled="true"' : ' disabled') : oc || S.ed || S.ie ? ' disabled' : '') + ' aria-describedby="oa-p09-st">' + rot + '</button>'; };
    h += '<div class="sup-oa-rel">' + bP('oa-p09rel', 'Relatório do P09 (Word)', 'docx') + ' ' + bP('oa-p09pdf', 'Relatório do P09 (PDF)', 'pdf') +   // v428 (F6): o PDF direto no site
      ' <span id="oa-p09-st" class="sup-st' + (R0 && R0.erro ? ' sup-falta' : '') + '" role="status">' + [R0 && R0.msg ? x.esc(R0.msg) : '', porque].filter(Boolean).join(' ') + '</span></div>';   // (Neon, 2ª) o motivo aparece também depois de uma montagem
    return h;
  }
  // v427 (F5): monta o relatório do P09 com o cadastro relido no banco: capa, identificação, Anexo A e as cinco vistas do croqui
  function p09Nome(R, ext) { return ('RELATÓRIO_CADASTRO_P09_' + String(R.oae.nome).toUpperCase().replace(/^PONTE SOBRE O /, 'PONTE ') + ' (' + (R.data ? R.data.replace(/\//g, '-') : 'sem data') + ', site).' + (ext || 'docx')).replace(/[\/\\:*?"<>|\u0000-\u001F]/g, '-'); }
  // (revisão da v427) a assinatura do cadastro numa lista de linhas: versão e conteúdo da linha 'cad'
  function cadSig(l) { var rc = (l || []).filter(function (r) { return r.id === 'cad'; })[0]; return rc ? (rc.versao || 0) + '#' + sigDe(rc.dados) : '-1'; }
  function p09Monta(x, k, tipo) {   // v428 (F6): tipo 'pdf' = o PDF direto no site
    var pdf = tipo === 'pdf', bSel = '.sup-pg [data-s="' + (pdf ? 'oa-p09pdf' : 'oa-p09rel') + '"]';
    if ((S.rel && S.rel.ocupado) || (S.vol && S.vol.ocupado) || S.ed || S.ie) return;
    if (!acha(x, k)) return;
    // (Neon, v427) o que estava na tela no toque: o cadastro (com o cache completo) e os números da OAE no contrato
    var oSig = function () { var z = acha(x, k); return z ? [z.ext, z.larg, z.km, z.inc || ''].join('|') : null; };
    var v0 = fotoCompleta(k) ? cadSig(linhas(k)) : null, o0 = oSig();
    var ped = pdf ? pedPega('p09', k) : null;   // v429 (A2): pedido de Relatórios e anexos
    var se = S.ses, eu = S.rel = { k: k, id: 'p09', tipo: pdf ? 'pdf' : 'docx', ocupado: true, msg: 'Preparando…' }, v = null;
    var vivo = function () { return se === S.ses && S.rel === eu; };
    // (revisão) vale = a montagem é a corrente, o cache está completo, o cadastro do cache é o da conferência no banco e a OAE do contrato não mudou
    var vale = function () { return vivo() && v !== null && fotoCompleta(k) && cadSig(linhas(k)) === v && oSig() === o0; };
    var msg = function (t) { if (!vivo()) return; eu.msg = t; var el = S.vista === k ? document.getElementById('oa-p09-st') : null; if (el) el.textContent = t; };   // (Neon, 2ª) só no status desta OAE
    var fim = function (t, erro) {
      if (!vivo()) return; eu.ocupado = false; eu.msg = t; eu.erro = !!erro;
      var aqui = S.vista === k;
      if (podeRedesenhar()) x.redesenha();
      else {
        depoisDoCampo(x, se); var el0 = aqui ? document.getElementById('oa-p09-st') : null, bt1 = aqui ? document.querySelector(bSel) : null;
        if (el0) { el0.textContent = [t, S.ed || S.ie ? 'Disponível depois de salvar ou sair da edição aberta.' : ''].filter(Boolean).join(' '); el0.classList.toggle('sup-falta', !!erro); }
        if (bt1 && (S.ed || S.ie)) { bt1.removeAttribute('aria-disabled'); bt1.disabled = true; }   // (Neon, 3ª) com a edição aberta, desligado de verdade e com o motivo
      }   // (Neon) com a edição aberta, o status muda sem redesenhar
      // (Neon, 2ª) depois do redesenho: o status desta OAE está na tela? Senão, toast; o foco volta ao botão só nesta OAE
      var naTela = aqui && !!document.getElementById('oa-p09-st');
      if (naTela) refoca(bSel);
      if (t && !naTela) x.api.toast(t, 9000);   // quem saiu da OAE fica sabendo
    };
    if (ped) fim = pedFim(ped, fim);
    x.redesenha();
    var bt0 = document.querySelector(bSel); if (bt0 && (!document.activeElement || document.activeElement === document.body)) bt0.focus();
    var o, cad, R, lq0 = novaLeit();   // (Neon, v427) o número da leitura sai antes de pedir (como no relMonta)
    lerRev(x, k).then(function (rv) {
      if (se !== S.ses) throw new Error('parado');
      var nr = lida(x, k, rv, lq0);
      if (!vivo()) throw new Error('parado');
      // (revisão) a leitura precisa ter entrado no cache (o cache recusa a resposta velha ou em dúvida): senão relê e para
      if (!fotoCompleta(k) || S.oae[k].rev !== nr.rev) { carregaOae(x, k, true); throw new Error('parado'); }
      if (!acha(x, k)) throw new Error('sumiu');   // (Neon, 2ª) antes do 'mudou'
      // (Neon, v427) o banco precisa ter o cadastro que estava na tela no toque; senão a tela já mostra o novo e a pessoa confere
      if (v0 === null || cadSig(nr) !== v0 || oSig() !== o0) throw new Error('mudou');
      var rc = nr.filter(function (r) { return r.id === 'cad'; })[0];
      if (!rc || !rc.dados) throw new Error('esta OAE ainda não tem cadastro no site');
      v = cadSig(nr); o = acha(x, k); cad = clone(rc.dados);
      if (!o) throw new Error('sumiu');
      var m = medidas(o, cad);
      if (m && m.pend) throw new Error('o croqui e o cadastro do site têm medidas muito diferentes; escolha qual vale em "Na medição"');   // v440
      if (o.inc || !m) throw new Error(o.inc ? 'o cadastro está incompleto (' + o.inc + ')' : 'faltam a extensão e a largura');
      var i = cad.ident || {}, cE = pos(i.extCad) ? i.extCad : o.ext, cL = pos(i.largCad) ? i.largCad : o.larg;
      R = { oae: { nome: i.nome || o.nome, km: o.km != null ? o.km : i.km, sge: i.sge || o.codigo, municipio: i.municipio || o.municipio, snv: i.snv || o.snv, versaoSnv: i.versaoSnv || '', lat: i.lat, lon: i.lon },
        data: dBr((cad.croqui || {}).data) || '', hoje: new Date(), s: {}, cad: cad, comp: m.ext, larg: m.larg, dimDe: m.de, area: m.ext * m.larg, croquis: [],
        dimTxt: pos(i.ext) && pos(i.larg) ? 'Medidas em campo: comprimento ' + nBr(i.ext) + ' m; largura ' + nBr(i.larg) + ' m.' + (pos(cE) && pos(cL) ? ' Cadastro: ' + nBr(cE) + ' m x ' + nBr(cL) + ' m.' : '')
          : 'Comprimento ' + nBr(m.ext) + ' m; largura ' + nBr(m.larg) + ' m (' + m.de + ').' };
    }).then(function () { return carregaJs('Planilha'); }).then(function () { return carregaJs('SUP_OAE_LOGOS'); }).then(function () { return carregaJs('SupOaeRel'); })
      .then(function () { return pdf ? pdfCarrega(x) : null; })
      .then(function () {
        // (Neon, v427) o desenho cota as mesmas medidas do texto (a do P09: campo, croqui ou cadastro do site, nessa ordem)
        var cadD = clone(cad); cadD.croqui = Object.assign({}, cadD.croqui || {}, { comp: R.comp, larg: R.larg });
        var G = geo(o, cadD); R.faltaDes = [!G.ap ? 'linhas de apoio' : '', !G.vg ? 'longarinas' : '', !G.pl ? 'pilares por linha' : ''].filter(Boolean);
        var fila = Promise.resolve();
        VISTAS.forEach(function (vv) {
          fila = fila.then(function () {
            if (!vale()) throw new Error('parado');
            msg('Desenhando o croqui: ' + vv[1].toLowerCase() + '…');
            return svgPng(croquiSvg(x, o, cadD, false, { vista: vv[0], k: 1.5, exporta: true }), 1720).then(function (img) { R.croquis.push({ titulo: 'Croqui cadastral · ' + vv[1], img: img }); });
          });
        });
        return fila;
      }).then(function () {
        if (!vale()) throw new Error('parado');
        msg(pdf ? 'Montando o relatório…' : 'Montando o Word…');
        return window.SupOaeRel.cadastro(R, pdf ? { partes: true } : null);
      }).then(function (res) {
        if (!vale()) throw new Error('parado');
        if (pdf) soltaImgs(R);
        return pdf ? pdfDe(res, 'Relatório de Cadastro de OAE (Norma DNIT 010/2024) - ' + R.oae.nome, msg, vale) : res;   // v428 (F6): o PDF desenhado no site, com vale() a cada página
      }).then(function (res) {
        if (!vale()) throw new Error('parado');
        // (revisão) a trava final: uma leitura nova do banco precisa trazer o cadastro exatamente como na conferência
        // v428 (Neon): no PDF ela vem depois do desenho (que demora), logo antes de salvar, como no relatório da inspeção
        var lq = novaLeit();
        return lerRev(x, k).then(function (rv) { if (se !== S.ses) throw new Error('parado'); if (cadSig(lida(x, k, rv, lq)) !== v || !vale()) throw new Error('parado'); return res; });
      }).then(function (res) {
        if (!vale()) throw new Error('parado');
        var nm = p09Nome(R, pdf ? 'pdf' : 'docx'), ca = cad.anexoA || {};
        if (ped) pedEntrega(x, ped, nm, res.blob, res.paginas, pedVers(k, null));   // v429 (A2): depois da trava final
        var vazio = !(cad.tramos || []).some(function (t) { return t && (t.tramo || t.tipo_estrutura || t.extensao); }) && !(cad.elementos || []).some(function (e) { return e && e.familia; });
        return salvou(x, nm, res.blob, 'Relatório do P09 salvo: ' + nm, 'Relatório do P09', fim, function (q) {
          return q + ': ' + nm + ' (' + (pdf ? res.paginas + ' páginas, ' : '') + 'Anexo A e ' + R.croquis.length + ' vistas do croqui).' + (R.data ? '' : ' Atenção: o cadastro está sem a data do levantamento (aba Croqui).') +
            (vazio ? ' Atenção: o cadastro não tem tramos nem elementos: o Anexo A sai com "Não informado".' : '') +
            (R.faltaDes.length ? ' Atenção: faltam no croqui ' + R.faltaDes.join(', ') + ' (aba Croqui): o desenho sai incompleto.' : '') +
            ((res.avisos || []).length ? ' ' + res.avisos.map(function (t) { return t.replace(/\.?\s*$/, '.'); }).join(' ') : '');
        });
      }).catch(function (e) {
        if (e && e.message === 'parado' && vivo() && !acha(x, k)) { fim('O relatório do P09 não saiu: esta OAE saiu da lista (a lista foi atualizada).', true); return; }
        if (e && e.message === 'parado') { if (vivo()) fim('O relatório do P09 não saiu: o cadastro mudou enquanto ele era montado (a tela já mostra o que está salvo). Toque de novo.', true); return; }
        if (e && e.message === 'sumiu') { fim('O relatório do P09 não saiu: esta OAE saiu da lista (a lista foi atualizada).', true); return; }
        if (e && e.message === 'mudou') { carregaOae(x, k, true); fim('O cadastro desta OAE mudou em outro aparelho: a tela foi atualizada. Confira e toque de novo.', true); return; }
        fim('O relatório do P09 não saiu: ' + (e && /^(o cadastro|faltam|esta OAE)/.test(e.message) ? e.message : x.erroTxt(e)) + '.', true);
      });
  }

  // ---------------- o croqui (Sup 43): a planta do QD-01 desenhada com os números do cadastro
  // v377 (Sup 46): cinco vistas (planta, vista inferior, elevação LE e LD, seção) com as partes que se tocam (cada uma com o nome:
  // VL-03 no vão 3, P13, VT-02, Encontro 1...) e as fotos da inspeção como um círculo com o número da figura e a ponta para onde a
  // câmera olhava. op = { vista, marca (partes tocáveis), pins, sel (nº da foto escolhida), parte ('el|vão' escolhida) }; sem op = o
  // desenho do cadastro, como na v376. As partes desenhadas ficam em op.partes (a lista do "Onde" e a posição das fotos).
  var VISTAS = [['planta', 'Planta (de cima)'], ['inferior', 'Vista inferior'], ['elev_le', 'Elevação LE'], ['elev_ld', 'Elevação LD'], ['secao', 'Seção']];
  var AZP = '#1E4E9C', LARP = '#C2410C';
  function geo(o, d) {
    var c = d.croqui || {}, i = d.ident || {};
    return { c: c, comp: pos(c.comp) ? c.comp : pos(i.ext) ? i.ext : o && o.ext, larg: pos(c.larg) ? c.larg : pos(i.larg) ? i.larg : o && o.larg,
      ap: Math.max(0, Math.min(40, Math.round(Number(c.apoios) || 0))), vg: Math.max(0, Math.min(12, Math.round(Number(c.vigas) || 0))), pl: Math.max(0, Math.min(8, Math.round(Number(c.pilares) || 0))) };
  }
  function dois(n) { return String(n).padStart(2, '0'); }
  function r1(v) { return Math.round(v * 10) / 10; }
  function apoiosX(ap, X0, X1) { var l = []; for (var j = 0; j < ap; j++) l.push(ap === 1 ? (X0 + X1) / 2 : X0 + 26 + j * (X1 - X0 - 52) / (ap - 1)); return l; }
  // os vãos: entre uma linha de apoio e a seguinte (vão n = entre VT-n e VT-n+1); sem as linhas, a ponte inteira é um vão só
  // a meia largura da linha de apoio (VT) cabe no espaço entre linhas (com 20 ou mais linhas o desenho afina, sem largura negativa)
  function meiaVt(XA) { return XA.length < 2 ? 16 : Math.max(2, Math.min(16, (XA[1] - XA[0]) * 0.3)); }
  function vaos(XA, X0, X1) { var l = [], m = meiaVt(XA); if (XA.length < 2) return [[1, X0 + 10, X1 - 10]]; for (var v = 1; v < XA.length; v++) l.push([v, XA[v - 1] + m, XA[v] - m]); return l; }
  function lugarTxt(l, extra) {
    if (!l || !l.el) return '';
    var t = String(l.el);
    if (/^Junta E[12]$/.test(t)) t = 'Junta do Encontro ' + t.slice(-1); else if (/^Talude E[12]$/.test(t)) t = 'Talude do Encontro ' + t.slice(-1); else if (/^Coluna \d+$/.test(t)) t = 'Pilar (coluna ' + t.slice(7) + ' da linha)';
    return pertoTxt(t + (l.vao ? ', vão ' + l.vao : '') + (extra || ''), l);
  }
  // v416 (prancha 3A): o lugar livre. O número fica exatamente no toque (até fora da ponte): l.livre = 1, x e y em unidades do desenho,
  // el/vão = a parte tocada ou a mais perto e l.dist = a distância até ela, em metros (o texto diz "perto do Pilar P7 (1,4 m)").
  // As marcações antigas (sem l.livre) continuam no meio da parte até alguém arrastar
  function artigo(t) { return /^(Junta|Pista|Laje|Longarina|Travessa|Coluna|VL|VT)/.test(String(t)) ? 'da' : 'do'; }
  function pertoTxt(nome, l) {
    var d = l && l.livre ? Number(l.dist) : 0; if (!(isFinite(d) && d >= 0.5)) return nome;
    var m = String(Math.round(d * 10) / 10).replace('.', ',') + ' m';
    return 'perto ' + artigo(nome) + ' ' + (/\)$/.test(nome) ? nome.replace(/\)$/, '; a ' + m + ')') : nome + ' (' + m + ')');   // (Neon) um parêntese só: (entre VT-01 e VT-02; a 1,4 m)
  }
  function emLug(t) { return /^perto /.test(t) ? t : 'em ' + t; }   // (Neon) marcada perto do P7, e não marcada em perto do P7
  // unidades do desenho por metro, [de lado, de cima a baixo] (o desenho é esquemático: a planta tem a largura numa escala e o comprimento noutra)
  function escala(o, d, vista) {
    var G = geo(o, d || {}), cp = pos(Number(G.comp)) ? Number(G.comp) : 40, lg = pos(Number(G.larg)) ? Number(G.larg) : 12;
    if (vista === 'secao') return [400 / lg, 400 / lg];
    return [650 / cp, vista === 'planta' || vista === 'inferior' ? 170 / lg : 650 / cp];
  }
  function distParte(p, px, py, es) { var dx = Math.max(p.r[0] - px, 0, px - p.r[0] - p.r[2]) / es[0], dy = Math.max(p.r[1] - py, 0, py - p.r[1] - p.r[3]) / es[1]; return Math.sqrt(dx * dx + dy * dy); }
  // a parte do ponto: a menor que o contém (a de cima no desenho); fora de todas, a mais perto (em metros)
  function pertoDe(P, px, py, es) {
    var dentro = P.filter(function (p) { return px >= p.r[0] && px <= p.r[0] + p.r[2] && py >= p.r[1] && py <= p.r[1] + p.r[3]; });
    if (dentro.length) return { p: dentro.sort(function (a, b) { return a.r[2] * a.r[3] - b.r[2] * b.r[3]; })[0], d: 0 };
    var mel = null; P.forEach(function (p) { var dd = distParte(p, px, py, es); if (!mel || dd < mel.d) mel = { p: p, d: dd }; });
    return mel;
  }
  // o lugar livre de um toque ou arrasto em (px, py); kk = a parte tocada ('el|vão'), se o toque foi nela; ant = o lugar de antes (a seta fica)
  function lugarLivre(P, vista, px, py, es, kk, ant) {
    if (!isFinite(px) || !isFinite(py) || !P || !P.length) return null;
    var pt = null;
    if (kk) { var pp = String(kk).split('|'); pt = P.filter(function (p) { return p.el === pp[0] && (p.vao || null) === (pp[1] ? Number(pp[1]) : null); })[0] || null; }
    var r = pt ? { p: pt, d: distParte(pt, px, py, es) } : pertoDe(P, px, py, es);
    if (!r) return null;
    return { vista: vista, el: r.p.el, vao: r.p.vao || null, x: r1(px), y: r1(py), ang: ant && ant.vista === vista && !semDir(ant) ? Number(ant.ang) || 0 : null, livre: 1, dist: Math.round(r.d * 10) / 10 };
  }
  function vistaTxt(v) { var a = VISTAS.filter(function (z) { return z[0] === v; })[0]; return a ? a[1] : ''; }
  function chave(l) { return l.el + '|' + (l.vao || ''); }
  function parte(P, el, vao, x0, y0, w0, h0) { P.push({ el: el, vao: vao || null, x: r1(x0 + w0 / 2), y: r1(y0 + h0 / 2), r: [r1(x0), r1(y0), r1(w0), r1(h0)] }); }
  function camadaToque(x, P, op) {
    if (!op || !op.marca) return '';
    // v410 (Astra): a área de toque de cada parte tem pelo menos op.hit unidades (≈ 24 px no celular, conforme o zoom); as maiores
    // vão embaixo, assim a junta e a longarina estreitas ficam por cima e continuam tocáveis
    // v410 (2ª revisão do Astra): a área cresce no máximo um quarto do vão livre até a parte vizinha da mesma família (VL com VL,
    // VT com VT, P com P...), assim pelo menos metade do vão continua da parte de baixo (a pista entre as longarinas, a laje)
    // v410 (3ª revisão): cada lado tem o seu limite. Até a vizinha da mesma família, no máximo um quarto do vão livre (as duas juntas, metade); numa vizinha de outra
    // família que fica por baixo (maior), no máximo 10% da medida dela (a pista sobre a laje, na seção, quase não entra na laje).
    // O que um lado não pode crescer, o outro cresce (a junta encostada no encontro cresce para o lado da pista)
    var mh = op.hit || 0, fam = function (e) { return String(e).replace(/[\s-]*[A-Z]?\d+$/, ''); };
    var dentro = function (a, b) { return a.r[0] >= b.r[0] - 0.01 && a.r[1] >= b.r[1] - 0.01 && a.r[0] + a.r[2] <= b.r[0] + b.r[2] + 0.01 && a.r[1] + a.r[3] <= b.r[1] + b.r[3] + 0.01; };
    var fundo = op.livre ? '<rect class="cq-fundo" x="0" y="0" width="' + (op.box ? op.box[0] : 860) + '" height="' + (op.box ? op.box[1] : 520) + '" data-s="oa-cq-p" data-v=""/>' : '';   // v416: o toque fora das partes
    return '<g class="sup-oa-hit">' + fundo + P.map(function (p) {
      var nx = Math.max(0, mh - p.r[2]), ny = Math.max(0, mh - p.r[3]), L = nx, R = nx, T = ny, B = ny, ap = p.r[2] * p.r[3];
      if (nx || ny) P.forEach(function (q) {
        if (q === p || dentro(p, q) || dentro(q, p)) return;
        var mesma = fam(q.el) === fam(p.el); if (!mesma && q.r[2] * q.r[3] < ap) return;   // a menor fica por cima dela: não perde nada
        var sx = Math.min(p.r[0] + p.r[2], q.r[0] + q.r[2]) - Math.max(p.r[0], q.r[0]), sy = Math.min(p.r[1] + p.r[3], q.r[1] + q.r[3]) - Math.max(p.r[1], q.r[1]);
        if (sy > 0 && sx <= 0) {   // ao lado
          var lim = Math.max(0, mesma ? -sx / 4 : -sx + q.r[2] / 10);
          if (q.r[0] >= p.r[0] + p.r[2] - 0.01) R = Math.min(R, lim); else L = Math.min(L, lim);
        } else if (sx > 0 && sy <= 0) {   // em cima ou embaixo
          var lm = Math.max(0, mesma ? -sy / 4 : -sy + q.r[3] / 10);
          if (q.r[1] >= p.r[1] + p.r[3] - 0.01) B = Math.min(B, lm); else T = Math.min(T, lm);
        } else if (sx > 0 && sy > 0) {
          // v410 (4ª revisão): já se cruzam no desenho (a junta sobre o encontro, nas elevações). Se o que já cruza passa do que se
          // permite, não cresce mais para aquele lado. O lado é o eixo em que se cruzam menos
          var pcx = p.r[0] + p.r[2] / 2, qcx = q.r[0] + q.r[2] / 2, pcy = p.r[1] + p.r[3] / 2, qcy = q.r[1] + q.r[3] / 2;
          if (sx / Math.max(p.r[2], 0.01) <= sy / Math.max(p.r[3], 0.01)) { var lx = Math.max(0, mesma ? 0 : q.r[2] / 10 - sx); if (qcx >= pcx) R = Math.min(R, lx); else L = Math.min(L, lx); }
          else { var ly = Math.max(0, mesma ? 0 : q.r[3] / 10 - sy); if (qcy >= pcy) B = Math.min(B, ly); else T = Math.min(T, ly); }
        }
      });
      var reparte = function (n, a, b) { var x1 = Math.min(a, n / 2), x2 = Math.min(b, n - x1); return [Math.min(a, n - x2), x2]; };
      var hx = reparte(nx, L, R), hy = reparte(ny, T, B); L = hx[0]; R = hx[1]; T = hy[0]; B = hy[1];
      return { p: p, r: [r1(p.r[0] - L), r1(p.r[1] - T), r1(p.r[2] + L + R), r1(p.r[3] + T + B)], a: ap };
    }).sort(function (a, b) { return b.a - a.a; }).map(function (q) {
      var p = q.p, k = chave(p);
      return '<rect x="' + q.r[0] + '" y="' + q.r[1] + '" width="' + q.r[2] + '" height="' + q.r[3] + '" data-s="oa-cq-p" data-v="' + x.esc(k) + '"' + (op.parte === k ? ' class="on"' : '') + '><title>' + x.esc(lugarTxt(p)) + '</title></rect>';
    }).join('') + '</g>';
  }
  function camadaFotos(x, P, op) {
    if (!op || !op.pins) return '';
    // v410 (4ª e 5ª revisões): as setas ficam embaixo de todos os números e seguram o toque (sem ação): o toque na seta não atravessa
    // para a parte de baixo, que mudaria a foto de lugar
    var out = [], cham = [], setas = [], postos = [], alcas = [], K = op.k || 1, R = 11 * K;   // cham: as linhas de chamada, desenhadas antes (embaixo) de todos os números
    // (Astra, v411, 4ª) o número e a seta não cobrem o título nem os quadros de texto do desenho (op.reserva, em unidades do desenho);
    // e o número posto em cima de outro (sem lugar livre) fica registrado em op.sobre, com o mesmo critério do desenho (círculos que se cruzam)
    var rsv = op.reserva || [], longe = function (px, py, m) { return rsv.every(function (r) { var dx = Math.max(r[0] - px, 0, px - r[2]), dy = Math.max(r[1] - py, 0, py - r[3]); return dx * dx + dy * dy > m * m; }); };
    op.sobre = {}; op.nSobre = 0;
    op.pins.forEach(function (q) {
      var l = q.lugar || q.sug; if (!l || l.vista !== op.vista) return;
      var pt = P.filter(function (p) { return p.el === l.el && (p.vao || null) === (l.vao || null); })[0];
      var solto = !!(l.livre && isFinite(Number(l.x)) && isFinite(Number(l.y)));   // v416: o lugar livre fica onde foi posto (sem ir para o lado)
      var cx = pt && !solto ? pt.x : Number(l.x), cy = pt && !solto ? pt.y : Number(l.y); if (!isFinite(cx) || !isFinite(cy)) return;
      // v379: K aumenta o pino (relatório). O pino que encostaria noutro já posto vai para o lado (o primeiro lugar livre ao redor) e
      // ganha uma linha fina até o lugar de verdade
      // v410 (3ª revisão): o número (e a ponta da seta) não sai do desenho; nas beiradas o lugar livre fica para dentro
      // v415 (Neon): no croqui do campo o desenho é recortado (op.corteBox = [x, y, larg, alt]): o número e a seta ficam dentro do recorte
      var cb = op.corteBox, lo = cb ? [cb[0], cb[1]] : [0, 0];
      var a0 = semDir(l) ? null : (Number(l.ang) || 0) * Math.PI / 180, bx = cb ? [cb[0] + cb[2], cb[1] + cb[3]] : op.box || [Infinity, Infinity], mg = R + 2 * K + 2;
      if (solto && isFinite(bx[0])) {
        cx = Math.min(Math.max(cx, lo[0] + mg), bx[0] - mg); cy = Math.min(Math.max(cy, lo[1] + mg), bx[1] - mg);
        if (a0 != null) { var tdx = 30 * K * Math.cos(a0), tdy = 30 * K * Math.sin(a0); cx = Math.min(Math.max(cx, lo[0] + 2 - tdx), bx[0] - 2 - tdx); cy = Math.min(Math.max(cy, lo[1] + 2 - tdy), bx[1] - 2 - tdy); }   // (Neon) a ponta da seta não sai do desenho
        cx = r1(cx); cy = r1(cy);
      }
      var cabe = function (px, py) {
        if (px < lo[0] + mg || py < lo[1] + mg || px > bx[0] - mg || py > bx[1] - mg || !longe(px, py, R + 2 * K)) return false; if (a0 == null) return true;
        var tx = px + 30 * K * Math.cos(a0), ty = py + 30 * K * Math.sin(a0);
        return tx >= lo[0] + 2 && ty >= lo[1] + 2 && tx <= bx[0] - 2 && ty <= bx[1] - 2 && !triToca(tri(px, py, a0));
      };
      // (Astra, v411, 5ª, achado 49) a seta inteira (o triângulo, não só o eixo) fica fora do título e dos quadros: alguma aresta cruza
      // o retângulo (com 1 de folga), ou um canto do retângulo está dentro do triângulo
      var segRet = function (a, b, r) {
        var t0 = 0, t1 = 1, dx = b[0] - a[0], dy = b[1] - a[1], pp = [-dx, dx, -dy, dy], qq = [a[0] - r[0], r[2] - a[0], a[1] - r[1], r[3] - a[1]];
        for (var i = 0; i < 4; i++) {
          if (pp[i] === 0) { if (qq[i] < 0) return false; continue; }
          var u = qq[i] / pp[i];
          if (pp[i] < 0) { if (u > t1) return false; if (u > t0) t0 = u; } else { if (u < t0) return false; if (u < t1) t1 = u; }
        }
        return true;
      };
      var triToca = function (t) { return rsv.some(function (r0) { var r = [r0[0] - 1, r0[1] - 1, r0[2] + 1, r0[3] + 1]; return segRet(t[0], t[1], r) || segRet(t[1], t[2], r) || segRet(t[2], t[0], r) || dentroTri([r[0], r[1]], t); }); };
      // v410 (5ª revisão): a seta também não pode sumir embaixo de outro número (nem a de um número já posto embaixo deste)
      var RR = R + 2 * K, pontos = function (px, py, an) { return an == null ? [] : [14, 22, 30].map(function (d) { return [px + d * K * Math.cos(an), py + d * K * Math.sin(an)]; }); };
      var d2 = function (a, b) { return Math.pow(a[0] - b[0], 2) + Math.pow(a[1] - b[1], 2); };
      // v410 (6ª revisão): uma seta também não pode cruzar a de outro número (as duas pontas se confundiriam). O triângulo é o mesmo
      // que se desenha embaixo; confere-se o eixo e os cantos de cada seta dentro do triângulo da outra
      var tri = function (px, py, an) { return an == null ? null : [[px + 10 * K * Math.cos(an + 0.55), py + 10 * K * Math.sin(an + 0.55)], [px + 30 * K * Math.cos(an), py + 30 * K * Math.sin(an)], [px + 10 * K * Math.cos(an - 0.55), py + 10 * K * Math.sin(an - 0.55)]]; };
      var amostra = function (px, py, an, t) { return an == null ? [] : [10, 14, 18, 22, 26, 30].map(function (d) { return [px + d * K * Math.cos(an), py + d * K * Math.sin(an)]; }).concat([t[0], t[2]]); };
      var dentroTri = function (q, t) {
        var s1 = (t[1][0] - t[0][0]) * (q[1] - t[0][1]) - (t[1][1] - t[0][1]) * (q[0] - t[0][0]), s2 = (t[2][0] - t[1][0]) * (q[1] - t[1][1]) - (t[2][1] - t[1][1]) * (q[0] - t[1][0]), s3 = (t[0][0] - t[2][0]) * (q[1] - t[2][1]) - (t[0][1] - t[2][1]) * (q[0] - t[2][0]);
        return (s1 >= 0 && s2 >= 0 && s3 >= 0) || (s1 <= 0 && s2 <= 0 && s3 <= 0);
      };
      var cruza = function (pa, ta, pb, tb) { return !!(ta && tb) && (pa.some(function (q) { return dentroTri(q, tb); }) || pb.some(function (q) { return dentroTri(q, ta); })); };
      var ox = cx, oy = cy, livre = function (px, py) {
        if (!cabe(px, py)) return false;
        var meus = pontos(px, py, a0), mt = tri(px, py, a0), ma = mt ? amostra(px, py, a0, mt) : [];
        return postos.every(function (z) {
          return d2(z, [px, py]) >= Math.pow(2 * R + 2 * K, 2) && meus.every(function (m) { return d2(m, z) > RR * RR; }) && z[2].every(function (m) { return d2(m, [px, py]) > RR * RR; }) &&
            !cruza(ma, mt, z[4], z[3]);
        });
      };
      // as voltas ao redor do lugar: círculos de 26 em 26 (× K), com 8, 16, 24... pontos (antes só as 8 direções de 45°)
      var achou = false;
      if (solto || livre(ox, oy)) achou = true;
      for (var vz = 1; vz <= 9 && !achou; vz++) for (var j0 = 0; j0 < 8 * vz && !achou; j0++) {
        var an0 = j0 * 2 * Math.PI / (8 * vz), px = r1(ox + 26 * vz * K * Math.cos(an0)), py = r1(oy + 26 * vz * K * Math.sin(an0));
        if (livre(px, py)) { cx = px; cy = py; achou = true; }
      }
      if (!achou && isFinite(bx[0])) {   // sem lugar livre perto: dentro do desenho, com a seta, mesmo encostando noutro número
        var ax0 = lo[0] + mg, ax1 = bx[0] - mg, ay0 = lo[1] + mg, ay1 = bx[1] - mg;
        if (a0 != null) { var dx = 30 * K * Math.cos(a0), dy = 30 * K * Math.sin(a0); ax0 = Math.max(ax0, lo[0] + 2 - dx); ax1 = Math.min(ax1, bx[0] - 2 - dx); ay0 = Math.max(ay0, lo[1] + 2 - dy); ay1 = Math.min(ay1, bx[1] - 2 - dy); }
        cx = r1(Math.min(Math.max(cx, ax0), ax1)); cy = r1(Math.min(Math.max(cy, ay0), ay1));
        if (!cabe(cx, cy)) {   // (Astra, v411, 4ª) nem assim em cima do título ou de um quadro: o ponto mais perto, numa grade, que só encosta em número
          var mel = null;
          for (var gy = ay0; gy <= ay1; gy += 13 * K) for (var gx = ax0; gx <= ax1; gx += 13 * K) if (cabe(gx, gy)) { var dd = Math.pow(gx - ox, 2) + Math.pow(gy - oy, 2); if (!mel || dd < mel[2]) mel = [r1(gx), r1(gy), dd]; }
          if (mel) { cx = mel[0]; cy = mel[1]; }
        }
      }
      postos.forEach(function (z) { if (Math.hypot(z[0] - cx, z[1] - cy) < 2 * R) { if (!op.sobre[q.n]) op.nSobre++; op.sobre[q.n] = 1; op.sobre[z[5]] = 1; } });
      var tf = tri(cx, cy, a0); postos.push([cx, cy, pontos(cx, cy, a0), tf, tf ? amostra(cx, cy, a0, tf) : [], q.n]);
      var sel = op.sel === q.n, sug = !q.lugar, cor = sel ? LARP : AZP, temDir = !semDir(l), a = (Number(l.ang) || 0) * Math.PI / 180;
      if (cx !== ox || cy !== oy) cham.push('<path d="M' + r1(ox) + ' ' + r1(oy) + 'L' + cx + ' ' + cy + '" stroke="' + cor + '" stroke-width="' + r1(1.2 * K) + '"/><circle cx="' + r1(ox) + '" cy="' + r1(oy) + '" r="' + r1(2.2 * K) + '" fill="' + cor + '"/>');
      var t = [cx + 30 * K * Math.cos(a), cy + 30 * K * Math.sin(a)], b1 = [cx + 10 * K * Math.cos(a + 0.55), cy + 10 * K * Math.sin(a + 0.55)], b2 = [cx + 10 * K * Math.cos(a - 0.55), cy + 10 * K * Math.sin(a - 0.55)];
      var alca = op.alca != null && op.alca === q.n && !!q.lugar;   // v416: a foto escolhida, no croqui que se pode marcar: arrasta o número e a bolinha da ponta
      if (alca) {
        // (Neon) a bolinha fica dentro do desenho: sem seta, ela nasce apontando para o meio; com seta, encosta na beirada se preciso
        var bl = isFinite(bx[0]) ? [lo[0], lo[1], bx[0], bx[1]] : [0, 0, 860, 520], aa = temDir ? a : Math.atan2((bl[1] + bl[3]) / 2 - cy, (bl[0] + bl[2]) / 2 - cx);
        var hx = r1(Math.min(Math.max(cx + 42 * K * Math.cos(aa), bl[0] + 9 * K), bl[2] - 9 * K)), hy = r1(Math.min(Math.max(cy + 42 * K * Math.sin(aa), bl[1] + 9 * K), bl[3] - 9 * K)), es0 = op.escala || [16, 16];
        alcas.push('<g data-cqarr="' + q.n + '" data-x="' + cx + '" data-y="' + cy + '" data-ang="' + (temDir ? Math.round(Number(l.ang) || 0) : '') + '" data-k="' + K + '" data-box="' + bl.map(r1).join(' ') + '" data-sx="' + r1(es0[0]) + '" data-sy="' + r1(es0[1]) + '" data-cor="' + cor + '"></g>' +
          '<g data-cqh="1" class="cq-alca" transform="translate(' + hx + ' ' + hy + ')"><title>Arraste para girar a seta</title>' + (temDir ? '' : '<path d="M' + r1(-30 * K * Math.cos(aa)) + ' ' + r1(-30 * K * Math.sin(aa)) + 'L' + r1(-9 * K * Math.cos(aa)) + ' ' + r1(-9 * K * Math.sin(aa)) + '" stroke="' + cor + '" stroke-width="' + r1(1.4 * K) + '" stroke-dasharray="3 3"/>') +
          '<circle r="' + r1(18 * K) + '" fill="#000" fill-opacity="0"/><circle r="' + r1(7 * K) + '" fill="#fff" stroke="' + cor + '" stroke-width="' + r1(2.4 * K) + '"' + (temDir ? '' : ' stroke-dasharray="3 2"') + '/></g>');
      }
      if (temDir) setas.push('<path data-n="' + q.n + '" d="M' + r1(b1[0]) + ' ' + r1(b1[1]) + 'L' + r1(t[0]) + ' ' + r1(t[1]) + 'L' + r1(b2[0]) + ' ' + r1(b2[1]) + 'Z" fill="' + cor + '"' + (sug ? ' opacity=".55"' : '') + '/>');
      out.push('<g class="sup-oa-pin' + (sel ? ' sel' : '') + '"' + (op.toca || op.marca ? ' data-s="oa-cq-sel" data-v="' + q.n + '"' : '') + (alca ? ' data-cqpin="' + q.n + '"' : '') + '><title>Fig. ' + q.n + (sug ? ' (sugerido)' : '') + ' · ' + x.esc(lugarTxt(l)) + '</title>' +
        '<circle cx="' + cx + '" cy="' + cy + '" r="' + r1(11 * K) + '" fill="' + (sug ? '#fff' : cor) + '" stroke="' + cor + '" stroke-width="' + r1(2 * K) + '"' + (sug ? ' stroke-dasharray="3 2"' : '') + '/>' +
        '<text x="' + cx + '" y="' + r1(cy + 3.8 * K) + '" text-anchor="middle" font-size="' + r1(10.5 * K) + '" font-weight="800" fill="' + (sug ? cor : '#fff') + '">' + q.n + '</text></g>');
    });
    return (cham.length ? '<g class="sup-oa-cham">' + cham.join('') + '</g>' : '') + (setas.length ? '<g class="sup-oa-setas">' + setas.join('') + '</g>' : '') + out.join('') + alcas.join('');
  }
  function moldura(x, o, d, titulo, w, h) {
    var i = d.ident || {}, e = x.esc;
    return ['<defs><pattern id="oaq" width="10" height="10" patternUnits="userSpaceOnUse"><path d="M10 0H0V10" fill="none" stroke="#D9DEE5" stroke-width=".6"/></pattern></defs>',
      '<rect width="' + w + '" height="' + h + '" fill="url(#oaq)"/><rect x="1" y="1" width="' + (w - 2) + '" height="' + (h - 2) + '" fill="none" stroke="#111" stroke-width="2"/>',
      '<rect x="1" y="1" width="' + (w - 2) + '" height="34" fill="#fff" stroke="#111" stroke-width="1.5"/><text x="' + (w / 2) + '" y="24" text-anchor="middle" font-size="16" font-weight="700">' + e(String(i.nome || o.nome).toUpperCase()) + '   km: ' + (o.km != null ? nBr(o.km, 2) : '—') + (titulo ? '   ·   ' + e(titulo) : '') + '</text>'].join('');
  }
  // (Astra, v411, 5ª) o quadro INFORMAÇÕES: com uma inspeção no desenho (tela do croqui, PDF, Relatório), a data e o tipo dela, como
  // na prancha (as do site são rotineiras); só o cadastro, o levantamento cadastral
  function tiTxt(ti) {
    if (!ti) return 'Rotineira:   ·   Cadastral: X';
    if (ti.rotulo) return String(ti.rotulo);   // v415: o croqui das fotos das NCs (campo) diz o que é
    var t = String(ti.tipo || 'rotineira').toLowerCase();   // as inspeções do site são rotineiras
    if (t === 'rotineira' || t === 'cadastral') return 'Rotineira: ' + (t === 'rotineira' ? 'X' : '  ') + '   ·   Cadastral: ' + (t === 'cadastral' ? 'X' : '');
    return 'Inspeção: ' + (ti.tipo || '—');
  }
  function croquiSvg(x, o, d, mini, op) {
    if (op && (op.vista === 'elev_le' || op.vista === 'elev_ld')) return elevSvg(x, o, d, op);
    if (op && op.vista === 'secao') return secaoSvg(x, o, d, op);
    var G = geo(o, d), c = G.c, i = d.ident || {}, w = 860, h = 520, e = x.esc, inv = !!(op && op.vista === 'inferior'), ti = op && op.insp;
    var comp = G.comp, larg = G.larg, ap = G.ap, vg = G.vg, pl = G.pl;
    var falta = []; if (!c.apoios) falta.push('linhas de apoio'); if (!c.vigas) falta.push('longarinas'); if (!c.pilares) falta.push('pilares por linha');
    var s = ['<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + w + ' ' + h + '" class="sup-oa-svg" role="img" aria-label="Croqui cadastral (' + (inv ? 'vista inferior' : 'planta') + ') de ' + e(i.nome || o.nome) + '" font-family="Arial, Helvetica, sans-serif">',
      moldura(x, o, d, inv ? 'VISTA INFERIOR' : op && op.tituloPlanta ? 'PLANTA (DE CIMA)' : '', w, h)];   // v411: no PDF do croqui a planta tem título (prancha 1B)
    if (c.de || c.para) s.push('<g font-size="12" font-weight="700"><rect x="30" y="50" width="150" height="22" fill="#fff" stroke="#111"/><text x="105" y="65" text-anchor="middle">← ' + e(String(c.de || '').toUpperCase()) + '</text>' +
      '<rect x="' + (w - 180) + '" y="50" width="150" height="22" fill="#fff" stroke="#111"/><text x="' + (w - 105) + '" y="65" text-anchor="middle">' + e(String(c.para || '').toUpperCase()) + ' →</text></g>');
    [[70, c.c1], [w - 250, c.c2]].forEach(function (p) { if (p[1] && (p[1][0] || p[1][1])) s.push('<g font-size="11.5"><rect x="' + p[0] + '" y="84" width="180" height="38" fill="#fff" stroke="#111"/><text x="' + (p[0] + 8) + '" y="99">S: ' + e(p[1][0] || '') + '</text><text x="' + (p[0] + 8) + '" y="116">W: ' + e(p[1][1] || '') + '</text></g>'); });
    var X0 = 110, X1 = w - 100, Y0 = 175, Y1 = 345, fy = function (y) { return inv ? Y0 + Y1 - y : y; };
    var XA = apoiosX(ap, X0, X1), P = [];
    s.push('<rect x="' + X0 + '" y="' + Y0 + '" width="' + (X1 - X0) + '" height="' + (Y1 - Y0) + '" fill="#fff" stroke="#111" stroke-width="2.4"/>');
    var j, k, y, xx, VY = [];
    for (j = 0; j < vg; j++) { y = r1(fy(vg === 1 ? (Y0 + Y1) / 2 : Y0 + 14 + j * (Y1 - Y0 - 28) / (vg - 1))); VY.push(y); s.push('<rect x="' + (X0 + 6) + '" y="' + (y - 5) + '" width="' + (X1 - X0 - 12) + '" height="10" fill="#E5E7EB" stroke="#6B7280" stroke-width=".7"/><text x="' + (X0 - 28) + '" y="' + (y + 4) + '" text-anchor="end" font-size="11">VL-' + dois(j + 1) + '</text>'); }
    var PIL = [];
    var mv = r1(meiaVt(XA)), mp = r1(Math.min(12, mv * 0.75));
    for (j = 0; j < ap; j++) {
      xx = r1(XA[j]);
      s.push('<rect x="' + r1(xx - mv) + '" y="' + (Y0 + 4) + '" width="' + r1(2 * mv) + '" height="' + (Y1 - Y0 - 8) + '" fill="#CBD0D6" stroke="#6B7280" stroke-width=".7" opacity=".85"/><text x="' + xx + '" y="' + (Y0 - 8) + '" text-anchor="start" font-size="10.5" transform="rotate(-90 ' + xx + ' ' + (Y0 - 8) + ')">VT-' + dois(j + 1) + '</text>');
      for (k = 0; k < pl; k++) { y = r1(fy(pl === 1 ? (Y0 + Y1) / 2 : Y0 + 14 + k * (Y1 - Y0 - 28) / (pl - 1))); PIL.push([j * pl + k + 1, xx, y]); s.push('<rect x="' + r1(xx - mp) + '" y="' + (y - 9) + '" width="' + r1(2 * mp) + '" height="18" fill="#fff" stroke="#111"/><text x="' + xx + '" y="' + (y + 4) + '" text-anchor="middle" font-size="' + (mp < 10 ? 7 : 10) + '">P' + (j * pl + k + 1) + '</text>'); }
    }
    var ym = (Y0 + Y1) / 2;
    s.push('<text x="' + (X0 - 12) + '" y="' + ym + '" font-size="10.5" transform="rotate(-90 ' + (X0 - 12) + ' ' + ym + ')" text-anchor="middle">ENCONTRO 1</text><text x="' + (X1 + 16) + '" y="' + ym + '" font-size="10.5" transform="rotate(90 ' + (X1 + 16) + ' ' + ym + ')" text-anchor="middle">ENCONTRO 2</text>');
    if (comp) s.push('<path d="M' + (X0 + 20) + ' ' + (Y1 + 22) + 'H' + (X1 - 20) + 'M' + (X0 + 20) + ' ' + (Y1 + 16) + 'v12M' + (X1 - 20) + ' ' + (Y1 + 16) + 'v12" stroke="#111"/><text x="' + (w / 2) + '" y="' + (Y1 + 18) + '" text-anchor="middle" font-size="12">' + nBr(comp) + ' m</text>');
    if (larg) s.push('<path d="M' + (X1 + 50) + ' ' + Y0 + 'V' + Y1 + 'M' + (X1 + 44) + ' ' + Y0 + 'h12M' + (X1 + 44) + ' ' + Y1 + 'h12" stroke="#111"/><text x="' + (X1 + 64) + '" y="' + ym + '" font-size="12" transform="rotate(90 ' + (X1 + 64) + ' ' + ym + ')" text-anchor="middle">' + nBr(larg) + ' m</text>');
    s.push('<text x="' + (X0 - 40) + '" y="' + (Y0 - 10) + '" font-size="11">' + (inv ? 'LD' : 'LE') + '</text><text x="' + (X0 - 40) + '" y="' + (Y1 + 18) + '" font-size="11">' + (inv ? 'LE' : 'LD') + '</text>');
    var ob1 = comp && larg ? 'Comprimento ' + nBr(comp) + ' m; largura ' + nBr(larg) + ' m' + (pos(o.ext) && pos(o.larg) ? ' (cadastro do site: ' + nBr(o.ext) + ' × ' + nBr(o.larg) + ').' : '.') : 'Faltam o comprimento e a largura.';
    var ob2 = 'Desenho do site a partir do cadastro: ' + (ap ? ap + ' linhas de apoio, ' : '') + (vg ? vg + ' longarinas, ' : '') + (pl ? pl + ' pilares por linha.' : '');
    s.push('<g font-size="11.5"><rect x="60" y="' + (h - 92) + '" width="250" height="76" fill="#fff" stroke="#111"/><text x="185" y="' + (h - 77) + '" text-anchor="middle" font-weight="700">INFORMAÇÕES</text>' +
      '<text x="70" y="' + (h - 60) + '">' + (ti && ti.rotulo ? 'Data: ' : 'Data do levantamento: ') + e(dBr(ti ? ti.data : c.data) || '—') + '</text>' + (op && op.exporta ? '' : '<text x="70" y="' + (h - 44) + '">Precisão do GPS: 3 m</text>') + '<text x="70" y="' + (h - 28) + '">' + e(tiTxt(ti)) + '</text>' +
      '<rect x="330" y="' + (h - 92) + '" width="' + (w - 390) + '" height="76" fill="#fff" stroke="#111"/><text x="' + (330 + (w - 390) / 2) + '" y="' + (h - 77) + '" text-anchor="middle" font-weight="700">OBSERVAÇÕES</text>' +
      '<text x="340" y="' + (h - 60) + '">' + e(ob1) + '</text><text x="340" y="' + (h - 44) + '">' + e(ob2.replace(/, $/, '.')) + '</text>' +
      (falta.length ? '<text x="340" y="' + (h - 28) + '" fill="#B45309">Faltam: ' + e(falta.join(', ')) + '.</text>' : (op && op.exporta ? '' : '<text x="340" y="' + (h - 28) + '">Muda o número e o desenho acompanha.</text>')) + '</g>');
    if (op) {
      // as partes, da maior para a menor (a de cima ganha o toque)
      parte(P, 'Talude E1', null, 24, Y0 - 10, X0 - 60, Y1 - Y0 + 20); parte(P, 'Talude E2', null, X1 + 36, Y0 - 10, w - 24 - X1 - 36, Y1 - Y0 + 20);
      parte(P, 'Encontro 1', null, X0 - 34, Y0, 32, Y1 - Y0); parte(P, 'Encontro 2', null, X1 + 2, Y0, 32, Y1 - Y0);
      vaos(XA, X0, X1).forEach(function (v) {
        parte(P, inv ? 'Laje' : 'Pista', v[0], v[1], Y0 + 3, v[2] - v[1], Y1 - Y0 - 6);
        if (!inv) { parte(P, 'Guarda-corpo LE', v[0], v[1], Y0 - 8, v[2] - v[1], 12); parte(P, 'Guarda-corpo LD', v[0], v[1], Y1 - 4, v[2] - v[1], 12); }
        VY.forEach(function (yy, n) { parte(P, 'VL-' + dois(n + 1), v[0], v[1], yy - 6, v[2] - v[1], 12); });
      });
      XA.forEach(function (xa, n) { parte(P, 'VT-' + dois(n + 1), null, xa - mv, Y0 + 4, 2 * mv, Y1 - Y0 - 8); });
      PIL.forEach(function (p) { parte(P, 'P' + p[0], null, p[1] - mp, p[2] - 9, 2 * mp, 18); });
      parte(P, 'Junta E1', null, X0 + 1, Y0, 8, Y1 - Y0); parte(P, 'Junta E2', null, X1 - 9, Y0, 8, Y1 - Y0);
      op.reserva = [[0, 0, w, 36], [60, h - 92, 310, h - 16], [330, h - 92, w - 60, h - 16]].concat(c.de || c.para ? [[30, 50, 180, 72], [w - 180, 50, w - 30, 72]] : [])
        .concat([[70, c.c1], [w - 250, c.c2]].filter(function (p) { return p[1] && (p[1][0] || p[1][1]); }).map(function (p) { return [p[0], 84, p[0] + 180, 122]; }));
      op.box = [w, h]; op.escala = escala(o, d, op.vista); s.push(camadaToque(x, P, op), camadaNc(x, P, op), camadaFotos(x, P, op)); op.partes = P;
    }
    s.push('</svg>');
    return s.join('');
  }
  // elevação: o lado esquerdo (LE, o Encontro 1 à esquerda) ou o direito (LD, espelhado: o Encontro 2 à esquerda)
  function elevSvg(x, o, d, op) {
    var G = geo(o, d), c = G.c, i = d.ident || {}, w = 860, h = 520, e = x.esc, ld = op.vista === 'elev_ld';
    var X0 = 110, X1 = w - 100, YT = 196, YB = 220, YG = 400, ap = G.ap, pl = G.pl, XA = apoiosX(ap, X0, X1), P = [];
    var fx = function (v) { return r1(ld ? X0 + X1 - v : v); }, rx = function (x0, w0) { return ld ? X0 + X1 - x0 - w0 : x0; };
    var pts = function (l) { return l.map(function (p) { return fx(p[0]) + ',' + p[1]; }).join(' '); };
    var s = ['<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + w + ' ' + h + '" class="sup-oa-svg" role="img" aria-label="Croqui (elevação ' + (ld ? 'LD' : 'LE') + ') de ' + e(i.nome || o.nome) + '" font-family="Arial, Helvetica, sans-serif">',
      moldura(x, o, d, 'ELEVAÇÃO ' + (ld ? 'LD' : 'LE'), w, h)];
    var esq = ld ? c.para : c.de, dir = ld ? c.de : c.para;
    if (esq || dir) s.push('<g font-size="12" font-weight="700"><rect x="30" y="50" width="150" height="22" fill="#fff" stroke="#111"/><text x="105" y="65" text-anchor="middle">← ' + e(String(esq || '').toUpperCase()) + '</text>' +
      '<rect x="' + (w - 180) + '" y="50" width="150" height="22" fill="#fff" stroke="#111"/><text x="' + (w - 105) + '" y="65" text-anchor="middle">' + e(String(dir || '').toUpperCase()) + ' →</text></g>');
    s.push('<path d="M24 300L' + (X0 - 10) + ' 300L' + (X0 + 60) + ' ' + YG + 'L' + (X1 - 60) + ' ' + YG + 'L' + (X1 + 10) + ' 300L' + (w - 24) + ' 300" fill="none" stroke="#8B6F47" stroke-width="2"/>');
    s.push('<polygon points="' + pts([[X0 - 34, YT], [X0 + 8, YT], [X0 + 8, 330], [X0 - 34, 300]]) + '" fill="#E5E7EB" stroke="#111"/><polygon points="' + pts([[X1 - 8, YT], [X1 + 34, YT], [X1 + 34, 300], [X1 - 8, 330]]) + '" fill="#E5E7EB" stroke="#111"/>');
    s.push('<rect x="' + X0 + '" y="' + YT + '" width="' + (X1 - X0) + '" height="' + (YB - YT) + '" fill="#E5E7EB" stroke="#111" stroke-width="1.6"/>');
    s.push('<path d="M' + X0 + ' ' + (YT - 14) + 'H' + X1 + '" stroke="#111" stroke-width="1.4"/>');
    for (var gx = X0; gx <= X1; gx += 30) s.push('<path d="M' + gx + ' ' + (YT - 14) + 'V' + YT + '" stroke="#111" stroke-width=".8"/>');
    s.push('<text x="' + fx(X0 - 14) + '" y="' + (YT - 26) + '" text-anchor="middle" font-size="10.5">E1</text><text x="' + fx(X1 + 14) + '" y="' + (YT - 26) + '" text-anchor="middle" font-size="10.5">E2</text>');
    var mt = r1(Math.min(22, meiaVt(XA) * 1.375)), mc = r1(Math.min(9, mt * 0.4));
    for (var j = 1; j < ap - 1; j++) {
      var xx = fx(XA[j]), np = pl ? (ld ? j * pl + pl : j * pl + 1) : 0;
      s.push('<rect x="' + r1(xx - mt) + '" y="' + YB + '" width="' + r1(2 * mt) + '" height="12" fill="#CBD0D6" stroke="#111"/><rect x="' + r1(xx - mc) + '" y="' + (YB + 12) + '" width="' + r1(2 * mc) + '" height="' + (YG - YB - 12) + '" fill="#fff" stroke="#111"/>' +
        '<text x="' + xx + '" y="' + (YG + 16) + '" text-anchor="middle" font-size="10">' + (np ? 'P' + np : 'VT-' + dois(j + 1)) + '</text>');
    }
    vaos(XA, X0, X1).forEach(function (v) { s.push('<text x="' + fx((v[1] + v[2]) / 2) + '" y="' + (YB + 14) + '" text-anchor="middle" font-size="10" fill="#6B7280">vão ' + v[0] + '</text>'); });
    s.push('<text x="' + (w / 2) + '" y="' + (h - 40) + '" text-anchor="middle" font-size="11.5" fill="#374151">Elevação ' + (ld ? 'do lado direito (LD), vista de fora: o Encontro 2 fica à esquerda' : 'do lado esquerdo (LE), vista de fora: o Encontro 1 fica à esquerda') + '. Desenho esquemático, a partir do cadastro.</text>');
    parte(P, 'Talude E1', null, rx(24, X0 - 24), 270, X0 - 24, 90); parte(P, 'Talude E2', null, rx(X1, w - 24 - X1), 270, w - 24 - X1, 90);
    parte(P, 'Encontro 1', null, rx(X0 - 34, 42), YT, 42, 134); parte(P, 'Encontro 2', null, rx(X1 - 8, 42), YT, 42, 134);
    vaos(XA, X0, X1).forEach(function (v) {
      parte(P, 'Laje', v[0], rx(v[1], v[2] - v[1]), YT, v[2] - v[1], YB - YT);
      parte(P, 'Guarda-corpo ' + (ld ? 'LD' : 'LE'), v[0], rx(v[1], v[2] - v[1]), YT - 18, v[2] - v[1], 16);
    });
    for (j = 1; j < ap - 1; j++) {
      parte(P, 'VT-' + dois(j + 1), null, rx(XA[j] - mt, 2 * mt), YB, 2 * mt, 12);
      if (pl) parte(P, 'P' + (ld ? j * pl + pl : j * pl + 1), null, rx(XA[j] - mc, 2 * mc), YB + 12, 2 * mc, YG - YB - 12);
    }
    parte(P, 'Junta E1', null, rx(X0 + 1, 8), YT - 4, 8, YB - YT + 8); parte(P, 'Junta E2', null, rx(X1 - 9, 8), YT - 4, 8, YB - YT + 8);
    op.reserva = [[0, 0, w, 36], [w / 2 - 340, h - 54, w / 2 + 340, h - 34]].concat(esq || dir ? [[30, 50, 180, 72], [w - 180, 50, w - 30, 72]] : []);   // (Astra, v411, 5ª)
    op.box = [w, h]; op.escala = escala(o, d, op.vista); s.push(camadaToque(x, P, op), camadaNc(x, P, op), camadaFotos(x, P, op), '</svg>'); op.partes = P;
    return s.join('');
  }
  // seção transversal típica: o LE à esquerda, as longarinas na ordem do cadastro, a travessa e as colunas de uma linha de apoio
  function secaoSvg(x, o, d, op) {
    var G = geo(o, d), i = d.ident || {}, w = 860, h = 520, e = x.esc, vg = G.vg, pl = G.pl, XL = 230, XR = 630, P = [], j, xv;
    var s = ['<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + w + ' ' + h + '" class="sup-oa-svg" role="img" aria-label="Croqui (seção transversal) de ' + e(i.nome || o.nome) + '" font-family="Arial, Helvetica, sans-serif">',
      moldura(x, o, d, 'SEÇÃO TRANSVERSAL', w, h)];
    s.push('<text x="' + (XL - 40) + '" y="168" font-size="12" font-weight="700">LE</text><text x="' + (XR + 24) + '" y="168" font-size="12" font-weight="700">LD</text>');
    s.push('<rect x="' + XL + '" y="168" width="' + (XR - XL) + '" height="10" fill="#9CA3AF" stroke="#111" stroke-width=".8"/><rect x="' + XL + '" y="178" width="' + (XR - XL) + '" height="22" fill="#E5E7EB" stroke="#111" stroke-width="1.4"/>');
    s.push('<rect x="' + (XL - 4) + '" y="140" width="10" height="28" fill="#fff" stroke="#111"/><rect x="' + (XR - 6) + '" y="140" width="10" height="28" fill="#fff" stroke="#111"/>');
    var XV = []; for (j = 0; j < vg; j++) XV.push(r1(vg === 1 ? (XL + XR) / 2 : XL + 40 + j * (XR - XL - 80) / (vg - 1)));
    XV.forEach(function (xx, n) { s.push('<path d="M' + (xx - 14) + ' 200h28v5h-11v50h11v5h-28v-5h11v-50h-11z" fill="#CBD0D6" stroke="#111" stroke-width=".8"/><text x="' + xx + '" y="278" text-anchor="middle" font-size="10">VL-' + dois(n + 1) + '</text>'); });
    s.push('<rect x="' + (XL + 20) + '" y="290" width="' + (XR - XL - 40) + '" height="20" fill="#CBD0D6" stroke="#111"/>');
    var XP = []; for (j = 0; j < pl; j++) XP.push(r1(pl === 1 ? (XL + XR) / 2 : XL + 60 + j * (XR - XL - 120) / (pl - 1)));
    XP.forEach(function (xx, n) { s.push('<rect x="' + (xx - 10) + '" y="310" width="20" height="100" fill="#fff" stroke="#111"/><text x="' + xx + '" y="426" text-anchor="middle" font-size="10">coluna ' + (n + 1) + '</text>'); });
    s.push('<path d="M150 410H710" stroke="#8B6F47" stroke-width="2"/>');
    if (pos(G.larg)) s.push('<path d="M' + XL + ' 122H' + XR + 'M' + XL + ' 116v12M' + XR + ' 116v12" stroke="#111"/><text x="' + ((XL + XR) / 2) + '" y="114" text-anchor="middle" font-size="12">' + nBr(G.larg) + ' m</text>');
    s.push('<text x="' + (w / 2) + '" y="' + (h - 40) + '" text-anchor="middle" font-size="11.5" fill="#374151">Seção típica (vale para todos os vãos), vista de quem vai para ' + e(String(G.c.para || 'o fim da ponte')) + '. Desenho esquemático, a partir do cadastro.</text>');
    parte(P, 'Pista', null, XL, 166, XR - XL, 12); parte(P, 'Laje', null, XL, 178, XR - XL, 22);
    parte(P, 'Guarda-corpo LE', null, XL - 8, 136, 18, 34); parte(P, 'Guarda-corpo LD', null, XR - 10, 136, 18, 34);
    XV.forEach(function (xx, n) { parte(P, 'VL-' + dois(n + 1), null, xx - 14, 200, 28, 62); });
    parte(P, 'Travessa', null, XL + 20, 290, XR - XL - 40, 20);
    XP.forEach(function (xx, n) { parte(P, 'Coluna ' + (n + 1), null, xx - 10, 310, 20, 100); });
    op.reserva = [[0, 0, w, 36], [w / 2 - 340, h - 54, w / 2 + 340, h - 34]];
    op.box = [w, h]; op.escala = escala(o, d, op.vista); s.push(camadaToque(x, P, op), camadaNc(x, P, op), camadaFotos(x, P, op), '</svg>'); op.partes = P;
    return s.join('');
  }
  // o lugar sugerido pela legenda da equipe ("Fig. 17 - PILAR - P13", "VIGA - VL-03, vão 3"): só quando ela diz a peça
  function sugere(leg, d) {
    var L = String(leg || ''), U = L.toUpperCase(), G = geo(null, d || {}), m, cat = ((/^FIG\.?\s*\d+\s*[-–]\s*([^-–]+?)\s*[-–]/i.exec(L) || [])[1] || '').toUpperCase();
    var vao = (m = /V[ÃA]O\s*(\d{1,2})/.exec(U)) ? Number(m[1]) : null, nv = Math.max(1, G.ap - 1);
    if (vao && (vao < 1 || vao > nv)) vao = null;
    if ((m = /\bVL-?\s?(\d{1,2})\b/.exec(U)) && Number(m[1]) >= 1 && Number(m[1]) <= G.vg && vao) return { vista: 'inferior', el: 'VL-' + dois(Number(m[1])), vao: vao, ang: null };
    if ((m = /\bVT-?\s?(\d{1,2})\b/.exec(U)) && Number(m[1]) >= 1 && Number(m[1]) <= G.ap) return { vista: 'inferior', el: 'VT-' + dois(Number(m[1])), vao: null, ang: null };
    if ((m = /\bP\s?(\d{1,3})\b/.exec(U)) && /PILAR|TRAVESSA|COLUNA/.test(cat + ' ' + U) && Number(m[1]) >= 1 && Number(m[1]) <= G.ap * G.pl) return { vista: 'inferior', el: 'P' + Number(m[1]), vao: null, ang: null };
    if ((m = /ENCONTRO\s*([12])\b/.exec(U) || /\bE([12])\b/.exec(L))) {
      var n = m[1] || m[2], qual = cat || U;   // sem a categoria entre traços, vale o texto da legenda
      if (/JUNTA/.test(qual)) return { vista: 'planta', el: 'Junta E' + n, vao: null, ang: null };
      if (/TALUDE|ATERRO/.test(qual)) return { vista: 'planta', el: 'Talude E' + n, vao: null, ang: null };
      return { vista: 'planta', el: 'Encontro ' + n, vao: null, ang: null };
    }
    if (vao && /LAJE/.test(cat)) return { vista: 'inferior', el: 'Laje', vao: vao, ang: null };
    if (vao && /PAVIMENTO|PISTA/.test(cat)) return { vista: 'planta', el: 'Pista', vao: vao, ang: null };
    return null;
  }
  // para onde a câmera olhava, em palavras (a ponta da seta): 0° = para a direita do desenho
  // sem direção definida (sugestão ou marcação nova): a seta só aparece depois de girar
  function semDir(l) { return !l || l.ang === null || l.ang === undefined || l.ang === ''; }
  function olhaTxt(l, c) {
    if (!l) return '';
    if (semDir(l)) return 'Direção a confirmar (gire a seta)';
    var a = ((Math.round(Number(l.ang) || 0) % 360) + 360) % 360, de = c.de || 'o início da ponte', pa = c.para || 'o fim da ponte', D;
    if (l.vista === 'planta' || l.vista === 'inferior') { D = { 0: 'para ' + pa, 180: 'para ' + de }; D[l.vista === 'inferior' ? 90 : 270] = 'para o lado esquerdo (LE)'; D[l.vista === 'inferior' ? 270 : 90] = 'para o lado direito (LD)'; }
    else if (l.vista === 'elev_ld') D = { 0: 'para ' + de, 180: 'para ' + pa, 90: 'para baixo', 270: 'para cima' };
    else if (l.vista === 'elev_le') D = { 0: 'para ' + pa, 180: 'para ' + de, 90: 'para baixo', 270: 'para cima' };
    else D = { 0: 'para o LD', 180: 'para o LE', 90: 'para baixo', 270: 'para cima' };
    a = (Math.round(a / 45) * 45) % 360;   // v416 (Neon): a seta livre; perto dos eixos fica reto, o resto vira diagonal
    if (D[a]) return D[a];
    var a1 = Math.floor(a / 90) * 90, a2 = (a1 + 90) % 360;
    return D[a1] + ' e ' + String(D[a2]).replace(/^para /, '');
  }
  function parNumeros(x, k, d, edita, cr) {
    return '<div class="sup-oa-h"><b>Os números que desenham</b>' + barraEd(x, k, edita, cr) + '</div><div class="sup-grid sup-oa-grid2">' +
      CROQ.map(function (f) { return campo(x, d, f[0], f[1], f[2], edita); }).join('') +
      (edita ? ['c1', 'c2'].map(function (p, n) { return ['0', '1'].map(function (q) { return campo(x, d, 'croqui.' + p + '.' + q, 'Cabeceira ' + (n + 1) + ' · ' + (q === '0' ? 'S (latitude)' : 'W (longitude)'), 't', true); }).join(''); }).join('')
        : ['c1', 'c2'].map(function (p, n) { var c = (d.croqui || {})[p]; return '<div class="sup-f ro"><span>Cabeceira ' + (n + 1) + '</span><b>' + (c && (c[0] || c[1]) ? 'S ' + x.esc(c[0] || '') + ' · W ' + x.esc(c[1] || '') : '<em class="sup-falta">a preencher</em>') + '</b></div>'; }).join('')) +
      '</div><p class="sup-nota sup-cinza">Ponte que o desenho do site não faz (arco, estaiada, em curva): vale o croqui cadastral da equipe em CAD, que vai dentro do PDF do P14A.' +   // v427 (F11)
      ((d.croquis || []).length ? ' Croquis da equipe: ' + d.croquis.map(function (c) { return x.esc(dBr(c.data) || 'sem data') + ' (' + x.esc(c.fonte || '') + ')'; }).join(', ') + '.' : '') + '</p>';
  }
  // v377 (Sup 46): o croqui da OAE com as fotos da inspeção. Toque numa parte e escolha a foto (ou o contrário); o número da figura
  // entra no desenho e a seta gira pelo botão. As marcações são um rascunho da inspeção (S.ie) até "Salvar as marcações".
  function abaCroqui(x, o, k, d, edita, cr) {
    if (edita) return '<div class="sup-oa-cq"><section class="sup-pcard sup-oa-par">' + parNumeros(x, k, d, edita, cr) + '</section><section class="sup-pcard sup-oa-desenho"><div class="sup-oa-h"><b>Croqui cadastral · planta</b><small>QD-01</small></div>' + croquiSvg(x, o, d, false) + '</section></div>';
    var ns = inspsDe(k).filter(function (r) { return r.dados && r.dados.tipo !== 'antiga'; }), C = S.cq, emIe = !!(S.ie && S.ieOae === k && !S.ieNova);
    var ins0 = C.insp;
    if (emIe) C.insp = S.ieId;
    if (!ns.some(function (r) { return r.id === C.insp; })) C.insp = ns[0] ? ns[0].id : '';
    if (C.insp !== ins0 || (C.sel != null && C.selDe != null && C.selDe !== cqTag())) { if (C.insp !== ins0) cqpPara(); C.sel = null; C.parte = null; C.recem = null; }   // v411 (Astra, 3ª e 5ª): trocou a inspeção do croqui: a montagem do PDF da outra para e a foto escolhida nela solta
    var r = ns.filter(function (z) { return z.id === C.insp; })[0] || null, s = r ? (emIe ? S.ie : r.dados) : null;
    var pode = x.api.pode() && !!r && !(S.ie && S.ieNova) && !S.ed;
    if (r) carregaFotos(x, k);
    var arr = fotosDe(k), fotos = s ? (s.fotos || []) : [];
    if (C.sel != null && !fotos.some(function (f) { return f.n === C.sel; })) C.sel = null;
    // v411 (Astra, 3ª): a marcação cuja parte não existe no desenho de hoje (o cadastro mudou depois) fica "a conferir", como no PDF:
    // não se desenha e a faixa e a lista dizem onde ela estava
    var ptS = fotos.some(function (f) { return f.lugar; }) ? cqpPartesM(x, o, d) : null, cfS = {};
    fotos.forEach(function (f) { if (f.lugar && !cqpVale(ptS, f.lugar)) cfS[f.n] = 1; });
    var pins = fotos.map(function (f) { return { n: f.n, lugar: f.lugar && !cfS[f.n] ? f.lugar : null, sug: f.lugar ? null : sugere(f.legenda, d) }; });
    var cel = !!(window.matchMedia && window.matchMedia('(max-width: 700px)').matches);   // v410 (O9): no celular o pino e o número saem 1,5 vez maiores
    var Z = ZOOM.indexOf(C.zoom) >= 0 ? C.zoom : 1, zi = ZOOM.indexOf(Z);
    var ncs = ncsDe(x, o), op = { cf: cfS, insp: s ? { data: s.data, tipo: s.tipo } : null, vista: C.vista, marca: pode, toca: !!r, pins: pins, sel: C.sel, parte: C.parte, ncs: ncs, k: cel ? 1.5 : 1, hit: Math.min(30, 24 * 860 / ((cqLargUsada = cqLarg() || (cel ? 340 : 600)) * Z)), livre: pode && C.sel != null && C.recem !== C.sel, alca: pode && !S.grav ? C.sel : null }, svg = croquiSvg(x, o, d, false, op);   // v381: os losangos das NCs
    C.partes = op.partes || []; C.esc = op.escala || [16, 16]; C.k = op.k || 1;   // v416: o lugar livre (toque, arrasto e teclado)
    var tecla = pode && C.sel != null && /data-cqarr=/.test(svg);
    if (pode) cqVigia(x);   // v410 (3ª revisão): com a largura nova do quadro (tela cheia, girar o aparelho), as áreas de toque se refazem
    var vis = '<nav class="sup-seg sup-oa-vis" aria-label="Vista do croqui">' + VISTAS.map(function (v) { return '<button type="button" data-s="oa-cq-vista" data-v="' + v[0] + '" aria-pressed="' + (C.vista === v[0]) + '">' + x.esc(v[1]) + '</button>'; }).join('') + '</nav>';
    var selI = ns.length > 1 ? '<label class="sup-oa-cqi">Inspeção <select data-oa="cq:insp"' + (emIe && S.ieSujo ? ' disabled' : '') + '>' + ns.map(function (z) { return '<option value="' + x.esc(z.id) + '"' + (z.id === C.insp ? ' selected' : '') + '>' + x.esc(dBr(z.dados.data) + cqpDoDia(z.id)) + '</option>'; }).join('') + '</select></label>' : '';
    var leg = r ? '<div class="sup-oa-leg"><span><svg width="18" height="18" aria-hidden="true"><circle cx="9" cy="9" r="8" fill="' + AZP + '"/></svg>foto da inspeção (nº = Fig.)</span><span><svg width="18" height="18" aria-hidden="true"><circle cx="9" cy="9" r="8" fill="' + LARP + '"/></svg>a foto escolhida</span>' +
      '<span><svg width="18" height="18" aria-hidden="true"><circle cx="9" cy="9" r="7.5" fill="#fff" stroke="' + AZP + '" stroke-width="1.6" stroke-dasharray="3 2"/></svg>lugar sugerido pela legenda (confirme)</span><span>a ponta mostra para onde a câmera olhava</span>' +
      (ncs.length ? '<span><svg width="18" height="18" aria-hidden="true"><path d="M9 1L17 9L9 17L1 9Z" fill="#C62828"/></svg>não conformidade (azul: em correção)</span>' : '') + '</div>' : '';
    var barra = emIe ? '<div class="sup-oa-ieb"><button type="button" class="btn small primary" data-s="oa-isalva"' + (S.grav || !S.ieSujo ? ' disabled' : '') + '>' + (S.grav ? 'Salvando…' : 'Salvar as marcações') + '</button> <button type="button" class="btn small" data-s="oa-icancela"' + (S.grav ? ' disabled' : '') + '>Descartar</button> <span class="sup-st" role="status">' + x.esc(S.ieMsg || (S.ieSujo ? 'Marcações não salvas' : '')) + '</span></div>' : '';
    var tit = r ? 'Croqui · inspeção de ' + dBr(s.data) + cqpDoDia(r.id) : 'Croqui cadastral';
    /* v410 (O9, O10, F13): ampliar (100% a 400%, o desenho rola de lado com o dedo), tela cheia e, no celular e na tela cheia, a faixa
       das fotos logo abaixo do desenho, com a foto escolhida e os botões de marcar à mão (antes ficavam lá embaixo, longe do desenho) */
    var zb = '<div class="sup-oa-zb" role="group" aria-label="Tamanho do croqui"><button type="button" class="btn small" data-s="oa-cq-zoom" data-v="-1" aria-label="Diminuir o croqui"' + (zi === 0 ? ' disabled' : '') + '>−</button>' +
      '<span class="sup-oa-zv">' + Math.round(Z * 100) + '%</span><button type="button" class="btn small" data-s="oa-cq-zoom" data-v="1" aria-label="Ampliar o croqui"' + (zi === ZOOM.length - 1 ? ' disabled' : '') + '>+</button>' +
      '<button type="button" class="btn small" data-s="oa-cq-zoom" data-v="0"' + (Z === 1 ? ' disabled' : '') + '>Ajustar</button>' +
      '<button type="button" class="btn small sup-oa-zch" data-s="oa-cq-cheia" aria-pressed="' + !!C.cheia + '"' + (C.cheia ? ' data-esc-fecha="1"' : '') + '>' + (C.cheia ? 'Sair da tela cheia' : 'Tela cheia') + '</button></div>';
    var tira = '', linha = '';
    if (r) {
      tira = fotos.length ? '<div class="sup-oa-tira" data-k="' + x.esc(k + '|' + C.insp) + '" role="group" aria-label="Fotos desta inspeção">' + fotos.map(function (z) {
        var id = fidDe(z, arr), p = pins.filter(function (q) { return q.n === z.n; })[0] || {}, st = cfS[z.n] ? 'cf' : z.lugar ? 'ok' : p.sug ? 'az' : 'lar';
        var tt = cfS[z.n] ? 'a conferir: ' + lugarTxt(z.lugar) : z.lugar ? lugarTxt(z.lugar) : p.sug ? 'sugerido: ' + lugarTxt(p.sug) : 'sem lugar';
        return '<button type="button" class="sup-oa-tb" data-s="oa-cq-sel" data-v="' + z.n + '" aria-pressed="' + (C.sel === z.n) + '" aria-label="Fig. ' + z.n + ' · ' + x.esc(tt) + '">' + (id ? '<span class="nc-ft" data-foto="' + x.esc(id) + '"><img alt=""></span>' : '<span class="nc-ft sem"></span>') +
          '<span class="sup-oa-tbn"><i class="sup-oa-tbd ' + st + '" aria-hidden="true"></i>Fig. ' + z.n + '</span></button>';
      }).join('') + '</div>' : '';
      var fS = fotos.filter(function (z) { return z.n === C.sel; })[0], tst, tac = '';
      if (fS) {
        var lS = fS.lugar || null, sgS = lS ? null : sugere(fS.legenda, d);
        tst = '<b>Fig. ' + fS.n + '</b> · ' + (lS && cfS[fS.n] ? 'a conferir: marcada ' + x.esc(emLug(lugarTxt(lS))) + ', que não está no desenho de hoje' : lS ? x.esc(lugarTxt(lS)) + (semDir(lS) ? '' : ', olhando ' + x.esc(olhaTxt(lS, d.croqui || {}))) + (lS.vista !== C.vista ? ' (na ' + x.esc(vistaTxt(lS.vista).toLowerCase()) + ')' : '') : sgS ? 'sugerido: ' + x.esc(lugarTxt(sgS)) : 'sem lugar') +
          (pode ? (C.recem === fS.n ? '. Marcada.' : '.') + (lS && !cfS[fS.n] && lS.vista === C.vista ? ' Arraste o número para mudar o lugar e a bolinha da ponta para ' + (semDir(lS) ? 'pôr' : 'girar') + ' a seta.' : C.recem === fS.n ? '' : ' Toque no lugar dela no desenho (pode ser fora da ponte).') : '');
        var vv2 = {}, opt2 = (C.partes || []).filter(function (p) { var kk = chave(p); if (vv2[kk]) return false; vv2[kk] = 1; return true; })
          .map(function (p) { return '<option value="' + x.esc(chave(p)) + '"' + (lS && lS.vista === C.vista && chave(lS) === chave(p) ? ' selected' : '') + '>' + x.esc(lugarTxt(p)) + '</option>'; }).join('');
        if (pode) tac = '<select class="sup-oa-tsel" data-oa="cq:onde" aria-label="Lugar da Fig. ' + fS.n + ' na ' + x.esc(vistaTxt(C.vista).toLowerCase()) + '"' + (S.grav ? ' disabled' : '') + '><option value="">' + (lS && lS.vista === C.vista ? '' : 'ou escolha a parte') + '</option>' + opt2 + '</select>' + (sgS ? '<button type="button" class="btn small" data-s="oa-cq-conf"' + (S.grav ? ' disabled' : '') + '>Confirmar o sugerido</button>' : '') +
          (lS ? '<button type="button" class="btn small" data-s="oa-cq-gira" data-v="45"' + (S.grav ? ' disabled' : '') + '>' + (semDir(lS) ? 'Pôr a seta' : 'Girar a seta ↻') + '</button>' : '') +
          '<button type="button" class="btn small" data-s="oa-cq-fim">' + (C.recem === fS.n ? 'Próxima foto' : 'Soltar a foto') + '</button>';
      } else if (C.parte && pode) { var pq = C.parte.split('|'); tst = 'Você tocou em <b>' + x.esc(lugarTxt({ el: pq[0], vao: pq[1] ? Number(pq[1]) : null })) + '</b>. Agora toque na foto.'; tac = '<button type="button" class="btn small" data-s="oa-cq-solta">Cancelar</button>'; }
      else tst = fotos.length ? (pode ? 'Toque na foto e depois no lugar do croqui.' : 'Toque numa foto para ver onde ela fica.') : 'Esta inspeção não tem fotos.';
      linha = '<div class="sup-oa-tl"><p class="sup-oa-tst" role="status">' + tst + '</p>' + (tac ? '<div class="sup-oa-tac">' + tac + '</div>' : '') + '</div>';
    }
    var esq = '<section class="sup-pcard sup-oa-desenho sup-oa-cqd' + (C.cheia ? ' sup-oa-cheia' : '') + '" data-k="' + x.esc(k + '|' + C.insp) + '"' + (C.cheia ? ' role="dialog" aria-modal="true" data-esc-proprio="1" aria-label="' + x.esc(tit) + ' em tela cheia"' : '') + '><div class="sup-oa-h"><b>' + x.esc(tit) + '</b><small>' + (pode ? 'escolha a foto e toque onde ela foi tirada' : r ? (x.api.pode() ? 'salve a outra edição para marcar' : 'só consulta') : 'as fotos entram pela inspeção na Norma 010/2024') + '</small>' + selI + '</div>' +
      '<div class="sup-oa-visr">' + vis + (r ? cqpBarra(x, k, r) : '') + '</div>' + zb + '<div class="sup-oa-svgw' + (Z > 1 ? ' sup-oa-zoom' : '') + '" data-k="' + x.esc(k + '|' + C.insp + '|' + C.vista) + '"><div class="sup-oa-svgz sup-oa-z' + Math.round(Z * 100) + '"' + (tecla ? ' tabindex="0" data-cqtec="1" role="application" aria-roledescription="croqui" aria-label="Croqui: arraste o número ou a bolinha da ponta. Pelo teclado, as setas movem 0,5 m e [ ] giram 15 graus."' : '') + '>' + svg + '</div></div>' +
      (tira || linha || barra ? '<div class="sup-oa-tw">' + tira + linha + barra + '</div>' : '') + leg + ncLista(x, ncs, k) + '</section>';
    var dir = r ? painelFoto(x, o, k, d, s, fotos, pins, op, arr) : '<section class="sup-pcard"><p class="sup-nota">Esta OAE ainda não tem inspeção na Norma 010/2024 no site. ' + (x.api.pode() ? 'Comece por "Nova inspeção"; as fotos dela entram aqui.' : '') + '</p></section>';
    return '<div class="sup-oa-cq2" data-cqtag="' + x.esc(cqTag()) + '" data-cqcad="' + cadTag() + '"><div>' + esq + '</div><div>' + dir + '<details class="sup-pcard sup-oa-numd"' + (!r ? ' open' : '') + '><summary>Os números que desenham</summary>' + parNumeros(x, k, d, false, cr) + '</details></div></div>';
  }
  var ZOOM = [1, 1.5, 2, 3, 4];
  // v410 (O10): a foto escolhida fica à vista: o desenho volta para a tela (quando a escolha veio da lista lá embaixo) e, ampliado,
  // rola até o pino dela
  // v410 (2ª revisão): a largura útil do quadro do desenho, para a área de toque mínima em px de verdade (0 antes do 1º desenho)
  var cqLargUsada = 0;
  var cqRO = null, cqROel = null, cqROn = 0;
  function cqVigia(x) {
    if (typeof ResizeObserver === 'undefined') return;
    setTimeout(function () {
      var w = document.querySelector('.sup-pg .sup-oa-svgw'); if (!w || w === cqROel) return;
      if (cqRO) cqRO.disconnect(); cqROel = w; cqROn = 0;
      cqRO = new ResizeObserver(function () {
        var l = cqLarg(); if (!l || !cqLargUsada || Math.abs(l - cqLargUsada) <= cqLargUsada * 0.08 || !w.isConnected || S.grav || cqROn > 3) return;
        // o redesenho mede de novo (cqLargUsada = a largura de agora): não volta a disparar. O foco volta ao mesmo botão
        var fa = document.activeElement, fs = fa && fa.getAttribute && fa !== document.body ? (fa.getAttribute('data-s') ? '[data-s="' + fa.getAttribute('data-s') + '"]' : fa.getAttribute('data-oa') ? '[data-oa="' + fa.getAttribute('data-oa') + '"]' : '') : '';
        if (fs && fa.hasAttribute('data-v')) fs += '[data-v="' + String(fa.getAttribute('data-v')).replace(/["\\]/g, '\\$&') + '"]';
        if (fs) fs = fa.tagName.toLowerCase() + fs;   // o pino do desenho (um <g>) tem o mesmo data-s da foto na lista: só o botão
        var fz = fs ? (fa.closest('.sup-oa-tw') ? '.sup-oa-tw' : fa.closest('.sup-oa-cq2') && !fa.closest('.sup-oa-cqd') ? '.sup-oa-cq2 > div + div' : '') : '';   // as mesmas zonas do clique
        cqROn++; x.redesenha();
        if (fs) refoca(fs, fz);
      });
      cqRO.observe(w);
    }, 0);
  }
  function cqLarg() {
    var w = document.querySelector('.sup-pg .sup-oa-svgw'); if (!w) return 0;
    var st = getComputedStyle(w); return Math.max(0, w.clientWidth - parseFloat(st.paddingLeft || 0) - parseFloat(st.paddingRight || 0));
  }
  function cqVeSel(longe) {
    var w = document.querySelector('.sup-pg .sup-oa-svgw'); if (!w) return;
    var cheia = w.closest('.sup-oa-cheia'), ti = document.querySelector('.sup-pg .sup-oa-tira'), tb = ti && ti.querySelector('.sup-oa-tb[aria-pressed="true"]');
    if (tb && ti.getClientRects().length) { var tr = ti.getBoundingClientRect(), br = tb.getBoundingClientRect(); if (br.left < tr.left || br.right > tr.right) ti.scrollLeft += (br.left + br.width / 2) - (tr.left + ti.clientWidth / 2); }   // a foto escolhida à vista na faixa
    if (longe && !cheia) {
      var pg = w.closest('.sup-pg'), r = w.getBoundingClientRect(), pr = pg ? pg.getBoundingClientRect() : { top: 0, bottom: window.innerHeight };
      if (r.top < pr.top - 1 || r.top > pr.bottom - 120) (document.querySelector('.sup-pg .sup-oa-zb') || w).scrollIntoView({ block: 'start' });
    }
    var c = w.querySelector('.sup-oa-pin.sel circle'); if (!c) return;
    var q = c.getBoundingClientRect(), wr = w.getBoundingClientRect();
    if (w.scrollWidth > w.clientWidth + 1) w.scrollLeft += (q.left + q.width / 2) - (wr.left + w.clientWidth / 2);
    if (cheia && cheia.scrollHeight > cheia.clientHeight + 1) {
      var lim = cqLimites(cheia);
      if (q.top < lim[0] + 4 || q.bottom > lim[1] - 4) cheia.scrollTop += (q.top + q.height / 2) - (lim[0] + lim[1]) / 2;
    } else if (!cheia) {
      // v410 (2ª revisão): fora da tela cheia, o pedaço da página que se vê (sem a barra de cima nem a de baixo do app)
      var pg2 = w.closest('.sup-pg'), p2 = pg2 ? pg2.getBoundingClientRect() : { top: 0, bottom: window.innerHeight }, t2 = Math.max(0, p2.top), b2 = Math.min(window.innerHeight, p2.bottom);
      [].forEach.call(document.querySelectorAll('.pgnav, .topbar, .pt-faixa, #ctBar'), function (z) { var zr = z.getBoundingClientRect(); if (!zr.height || getComputedStyle(z).position !== 'fixed') return; if (zr.top > window.innerHeight / 2) b2 = Math.min(b2, zr.top); else t2 = Math.max(t2, zr.bottom); });
      var q2 = c.getBoundingClientRect();
      if (b2 - t2 > 60 && (q2.top < t2 + 8 || q2.bottom > b2 - 8)) {
        var dy = (q2.top + q2.height / 2) - (t2 + b2) / 2, sc = pg2 && pg2.scrollHeight > pg2.clientHeight + 1 && /(auto|scroll)/.test(getComputedStyle(pg2).overflowY) ? pg2 : null;
        if (sc) sc.scrollTop += dy; else window.scrollBy(0, dy);
      }
    }
  }
  // o pedaço da tela cheia em que o desenho aparece: entre a barra de tamanho (presa no alto) e a faixa (presa embaixo)
  function cqLimites(cheia) {
    var cr = cheia.getBoundingClientRect(), zb = cheia.querySelector('.sup-oa-zb'), tw = cheia.querySelector('.sup-oa-tw');
    var t = zb ? Math.max(cr.top, zb.getBoundingClientRect().bottom) : cr.top, b = tw ? Math.min(cr.bottom, tw.getBoundingClientRect().top) : cr.bottom;
    return b - t > 40 ? [t, b] : [cr.top, cr.bottom];
  }
  // o ponto do desenho no meio do que se vê (frações da largura e da altura), para ampliar sem perder o lugar
  function cqMeio() {
    var w = document.querySelector('.sup-pg .sup-oa-svgw'), z = w && w.querySelector('.sup-oa-svgz'); if (!z) return null;
    var cheia = w.closest('.sup-oa-cheia'), wr = w.getBoundingClientRect(), zr = z.getBoundingClientRect(), vx = wr.left + w.clientWidth / 2, vy;
    if (cheia) { var lim = cqLimites(cheia); vy = (Math.max(lim[0], zr.top) + Math.min(lim[1], zr.bottom)) / 2; }
    else { var pg = w.closest('.sup-pg'), pr = pg ? pg.getBoundingClientRect() : { top: 0, bottom: window.innerHeight }; vy = (Math.max(pr.top, 0, zr.top) + Math.min(pr.bottom, window.innerHeight, zr.bottom)) / 2; }   // v410 (2ª revisão): só o que cabe na janela
    return { fx: (vx - zr.left) / zr.width, fy: (vy - zr.top) / zr.height, vx: vx, vy: vy };
  }
  function cqPoeMeio(m) {
    var w = document.querySelector('.sup-pg .sup-oa-svgw'), z = w && w.querySelector('.sup-oa-svgz'); if (!z || !m) return;
    var zr = z.getBoundingClientRect(); w.scrollLeft += (zr.left + m.fx * zr.width) - m.vx;
    var rol = w.closest('.sup-oa-cheia') || w.closest('.sup-pg'); zr = z.getBoundingClientRect();
    var dy = (zr.top + m.fy * zr.height) - m.vy;
    // v410 (2ª revisão): no computador quem rola é a janela, não a .sup-pg
    if (rol && (rol.classList.contains('sup-oa-cheia') || (rol.scrollHeight > rol.clientHeight + 1 && /(auto|scroll)/.test(getComputedStyle(rol).overflowY)))) rol.scrollTop += dy;
    else window.scrollBy(0, dy);
  }
  function legPartes(leg) {
    var m = /^(?:Fig\.?|Foto)\s*(\d+)\s*[-–]\s*([^-–]+?)\s*[-–]\s*(.*)$/i.exec(String(leg || ''));   // v398 (O2): a ficha antiga escreve "Foto 01 -"
    return m ? { cat: m[2], tx: m[3] } : { cat: '', tx: String(leg || '').replace(/^(?:Fig\.?|Foto)\s*\d+\s*[-–]?\s*/i, '') };
  }
  function painelFoto(x, o, k, d, s, fotos, pins, op, arr) {
    var C = S.cq, pode = op.marca, c = d.croqui || {}, h = '', f = fotos.filter(function (z) { return z.n === C.sel; })[0], cf = op.cf || {};
    if (f) {
      var fid = fidDe(f, arr), l = f.lugar || null, sg = l ? null : sugere(f.legenda, d), ll = l || sg, lp = legPartes(f.legenda), vv = {};
      var opts = (C.partes || []).filter(function (p) { var kk = chave(p); if (vv[kk]) return false; vv[kk] = 1; return true; })
        .map(function (p) { return '<option value="' + x.esc(chave(p)) + '"' + (l && l.vista === C.vista && chave(l) === chave(p) ? ' selected' : '') + '>' + x.esc(lugarTxt(p)) + '</option>'; }).join('');
      var entre = ll && ll.vao && /^(VL-|Laje|Pista|Guarda)/.test(ll.el) && geo(o, d).ap >= 2 ? ' (entre VT-' + dois(ll.vao) + ' e VT-' + dois(ll.vao + 1) + ')' : '';
      h += '<section class="sup-pcard sup-oa-fsel"><div class="sup-oa-fsel-t">' + (fid ? '<button type="button" class="sup-oa-fbig" data-s="oa-fver" data-v="' + x.esc(fid) + '" aria-label="Ver a Fig. ' + f.n + ' na Galeria"><span class="nc-ft" data-foto="' + x.esc(fid) + '"><img alt=""></span></button>' : '<span class="nc-ft sem sup-oa-fbig" title="Esta foto não está na Galeria do site"></span>') +
        '<div><b>Fig. ' + f.n + (lp.cat ? ' · ' + x.esc(lp.cat) : '') + '</b><small>' + x.esc(lp.tx) + '</small>' +
        '<div class="sup-f ro"><span>Onde</span><b>' + (cf[f.n] ? '<em class="sup-falta">a conferir: marcada ' + x.esc(emLug(lugarTxt(ll, entre))) + ', que não está no desenho de hoje (o cadastro mudou). Marque de novo.</em>' : ll ? x.esc(lugarTxt(ll, entre)) + '<small class="sup-orig">' + x.esc(vistaTxt(ll.vista)) + (sg ? ' · sugerido pela legenda' : '') + '</small>' : '<em class="sup-falta">sem lugar no croqui</em>') + '</b></div>' +
        (ll && !cf[f.n] ? '<div class="sup-f ro"><span>Para onde olha</span><b>' + x.esc(olhaTxt(ll, c)) + '</b></div>' : '') + '</div></div>';
      if (pode) h += '<div class="sup-f"><label for="oa-cq-onde">' + (l ? 'Mudar o lugar' : 'Lugar') + ' na ' + x.esc(vistaTxt(C.vista).toLowerCase()) + '</label><select id="oa-cq-onde" data-oa="cq:onde"' + (S.grav ? ' disabled' : '') + '><option value="">' + (l && l.vista === C.vista ? '' : 'escolha a parte (ou toque no desenho)') + '</option>' + opts + '</select></div>' +
        '<div class="sup-oa-fbt">' + (sg ? '<button type="button" class="btn small" data-s="oa-cq-conf"' + (S.grav ? ' disabled' : '') + '>Confirmar o lugar sugerido</button>' : '') +
        (l ? '<button type="button" class="btn small" data-s="oa-cq-gira" data-v="-45"' + (S.grav ? ' disabled' : '') + ' aria-label="Girar a seta para a esquerda">↺</button><button type="button" class="btn small" data-s="oa-cq-gira" data-v="45"' + (S.grav ? ' disabled' : '') + '>' + (semDir(l) ? 'Pôr a seta' : 'Girar a seta ↻') + '</button><button type="button" class="btn small" data-s="oa-cq-tira"' + (S.grav ? ' disabled' : '') + '>Tirar do croqui</button>' : '') +
        (l && l.vista !== C.vista ? '<button type="button" class="btn small" data-s="oa-cq-vista" data-v="' + x.esc(l.vista) + '">Ir para a ' + x.esc(vistaTxt(l.vista).toLowerCase()) + '</button>' : '') +
        '<button type="button" class="btn small" data-s="oa-cq-fim">' + (C.recem === f.n ? 'Pronto, próxima foto' : 'Escolher outra foto') + '</button></div>' +
        (C.recem === f.n ? '<p class="sup-nota" role="status">Marcada. Arraste o número ou a bolinha da ponta da seta para ajustar; o próximo toque noutra parte do desenho começa a próxima foto.</p>' : '');
      h += '</section>';
    } else if (C.parte && pode) {
      var pp = C.parte.split('|');
      h += '<section class="sup-pcard"><p class="sup-nota" role="status">Você tocou em <b>' + x.esc(lugarTxt({ el: pp[0], vao: pp[1] ? Number(pp[1]) : null })) + '</b>. Agora escolha a foto na lista abaixo. <button type="button" class="btn small" data-s="oa-cq-solta">Trocar</button></p></section>';
    } else h += '<section class="sup-pcard"><p class="sup-nota">' + (pode ? 'Toque numa parte do desenho e escolha a foto, ou escolha a foto e depois a parte. O número da figura entra no lugar do toque; arraste o número ou a bolinha da ponta da seta para ajustar.' : 'Escolha uma foto para ver onde ela fica.') + '</p></section>';
    var nNo = fotos.filter(function (z) { return z.lugar && !cf[z.n]; }).length, nCf = fotos.filter(function (z) { return cf[z.n]; }).length, nSug = pins.filter(function (p) { return p.sug; }).length, st = S.fp[k] || {};
    h += '<section class="sup-pcard"><div class="sup-oa-h"><b>Fotos desta inspeção</b><small>' + fotos.length + ' · ' + nNo + ' no croqui' + (nSug ? ' · ' + nSug + ' sugeridas' : '') + (nCf ? ' · ' + nCf + ' a conferir' : '') + '</small>' +
      (x.api.oaeFoto && x.api.pode() ? '<button type="button" class="btn small" data-s="oa-ftirar">Tirar foto</button>' : '') + (pode && nSug ? '<button type="button" class="btn small" data-s="oa-cq-confall"' + (S.grav ? ' disabled' : '') + '>Confirmar as ' + nSug + ' sugeridas</button>' : '') + '</div>' +
      (fotos.length ? '<ul class="sup-oa-fl">' + fotos.map(function (z) {
        var id = fidDe(z, arr), p = pins.filter(function (q) { return q.n === z.n; })[0] || {};
        var pill = cf[z.n] ? '<span class="sup-sel lar">a conferir: ' + x.esc(lugarTxt(z.lugar)) + '</span>' : z.lugar ? '<span class="sup-sel ok">' + x.esc(lugarTxt(z.lugar)) + '</span>' : p.sug ? '<span class="sup-sel az">sugerido: ' + x.esc(lugarTxt(p.sug)) + '</span>' : '<span class="sup-sel lar">sem lugar</span>';
        return '<li><button type="button" class="sup-oa-fi" data-s="oa-cq-sel" data-v="' + z.n + '" aria-pressed="' + (C.sel === z.n) + '">' + (id ? '<span class="nc-ft" data-foto="' + x.esc(id) + '"><img alt=""></span>' : '<span class="nc-ft sem"></span>') +
          '<span class="sup-oa-fit"><b>Fig. ' + z.n + '</b> · ' + x.esc(curta(z.legenda)) + '</span>' + pill + '</button></li>';
      }).join('') + '</ul>' : '<p class="sup-nota"><em class="sup-falta">Esta inspeção não tem fotos.</em>' + (x.api.pode() ? ' Elas entram pela aba Fotos da inspeção ("Editar a inspeção").' : '') + '</p>') +
      (st.lendo ? '<p class="sup-nota sup-cinza">Lendo as fotos da Galeria…</p>' : st.erro ? '<p class="sup-nota sup-falta sup-imp">Não deu para ler as fotos da Galeria (' + x.esc(st.erro) + '). <button type="button" class="btn small" data-s="oa-frele">Tentar de novo</button></p>' : st.sem ? '<p class="sup-nota sup-cinza">As miniaturas vêm da Galeria da equipe, que este acesso não vê.</p>' : '') + '</section>';
    return h;
  }

  // ---------------- as inspeções (Sup 42): a lista, uma aberta e, desde a v377, o editor (no computador e no celular)
  var REG = ['Superestrutura', 'Mesoestrutura', 'Infraestrutura'];
  var EC = ['4 - Bom', '3 - Razoável', '2 - Ruim', '1 - Severo'];
  var NAO_EST = /PAVIMENTO|CAL[CÇ]ADA|PASSEIO|JUNTA|ATERRO|TALUDE|GUARDA|BARREIRA|DEFENSA|DRENAGEM|PINGADEIRA|SINALIZA|ILUMINA|PLACA/i;
  // Anexo C da Norma 010/2024: a nota final é a menor das famílias com função estrutural. Nas 25 inspeções da equipe (out/2026)
  // ela nunca passa de 4 (com todas as notas 5, a final é 4): o site faz igual (conferido nas 25 em 12/12/2026)
  function notaFinal(notas) {
    var l = (notas || []).filter(function (n) { return n && String(n.familia || '').trim() && !NAO_EST.test(n.familia) && notaN(n.nota); }).map(function (n) { return notaN(n.nota); });
    return l.length ? Math.min(4, Math.min.apply(null, l)) : null;
  }
  function dLoc(em) { var t = new Date(em); return isFinite(t.getTime()) ? t.getFullYear() + '-' + dois(t.getMonth() + 1) + '-' + dois(t.getDate()) : ''; }
  function hLoc(em) { var t = new Date(em); return isFinite(t.getTime()) ? dois(t.getHours()) + 'h' + dois(t.getMinutes()) : ''; }
  // a foto da Galeria de uma foto da inspeção: a ligada (fid) ou, nas da carga, pelo nome do arquivo ("… 16h02 (2).jpg" = a 2ª com esse nome)
  function nomeBase(a) {
    var s0 = String(a || ''), i = s0.lastIndexOf(' · '); if (i >= 0) s0 = s0.slice(i + 3);
    var m = /^(.*?)(?: \((\d+)\))?(\.jpe?g)$/i.exec(s0);
    return m ? { nome: (m[1] + m[3]).toLowerCase(), i: m[2] ? Number(m[2]) : 1 } : { nome: s0.toLowerCase(), i: 1 };
  }
  function fidAuto(f, arr) {
    if (!f || !arr || !f.arquivo) return null;
    var b = nomeBase(f.arquivo), l = arr.filter(function (z) { return String(z.nome || '').toLowerCase() === b.nome; }).sort(function (p, q) { return p.em < q.em ? -1 : p.em > q.em ? 1 : 0; });
    var z = l[b.i - 1];   // as apagadas ficam na lista para não mudar a posição; se a escolhida foi apagada, fica sem foto
    return z && !z.del ? z.id : null;
  }
  function fidDe(f, arr) {
    if (f && f.fid !== undefined && f.fid !== null) { if (!f.fid) return null; return fotoApagada(f) ? null : f.fid; }
    return fidAuto(f, arr && S.vista ? fotosTodas(S.vista) || arr : arr);
  }
  // a foto ligada foi apagada da Galeria: o vínculo fica guardado, mas não se abre
  function fotoApagada(f) { var all = f && f.fid && S.vista ? fotosTodas(S.vista) : null, z = all ? all.filter(function (q) { return q.id === f.fid; })[0] : null; return !!(z && z.del); }
  function curta(leg) { var t = legPartes(leg); t = (t.cat ? t.cat + ' – ' : '') + t.tx; return t.length > 64 ? t.slice(0, 62) + '…' : t; }
  function carregaFotos(x, k, forca) {   // v399 (O7): forca = "Atualizar fotos" (lê a Galeria agora, não a cópia de 5 min)
    var f = S.fp[k]; if (f && (f.lendo || (!forca && (f.arr || f.erro) && Date.now() - (f.em || 0) < 300000))) return;
    var o = acha(x, k); if (!o || !x.api.oaeFotos) { S.fp[k] = { arr: [], sem: true }; return; }
    var se = S.ses; S.fp[k] = { lendo: true };
    Promise.resolve().then(function () { return x.api.oaeFotos(o.cid, o.pid, !!forca); }).then(function (l) { if (se !== S.ses) return; S.fp[k] = l == null ? { arr: [], sem: true, em: Date.now() } : { arr: l, em: Date.now() }; ligaFids(k); }, function (e) { if (se === S.ses) S.fp[k] = { erro: x.erroTxt(e), em: Date.now() }; })
      .then(function () { if (se !== S.ses) return; if (podeRedesenhar()) x.redesenha(); else depoisDoCampo(x, se); });
  }
  // (Astra, v399) a leitura terminou com alguém digitando: redesenha quando o campo perder o foco (antes ficava "Lendo…")
  // (Astra, v411, 5ª) um tratador só, com o estado em que foi pedido: zera() o retira, e dois focusout seguidos dão um redesenho
  function depoisDoCampo(x, se) {
    S.fpSe = se;   // (v411, 4ª) vale o pedido mais novo: um pedido de antes (outra sessão) não engole o de agora
    if (fpVai && fpVai.S === S) return;
    tiraAdiado();
    var meu = S, vai = function () {
      clearTimeout(fpTimer);
      fpTimer = setTimeout(function () {
        fpTimer = 0;
        if (S !== meu) { tiraAdiado(); return; }
        if (!podeRedesenhar()) return;   // foi para outro campo: espera o próximo
        tiraAdiado();
        if (S.fpSe === S.ses) x.redesenha();
      }, 0);
    };
    fpVai = { fn: vai, S: meu }; document.addEventListener('focusout', vai);
  }
  function tiraAdiado() { if (fpVai) document.removeEventListener('focusout', fpVai.fn); fpVai = null; clearTimeout(fpTimer); fpTimer = 0; }
  function fotosDe(k) { var f = S.fp[k]; return f && f.arr ? f.arr.filter(function (z) { return !z.del; }) : null; }
  function fotosTodas(k) { var f = S.fp[k]; return f && f.arr ? f.arr : null; }
  // as leituras que chegam depois não redesenham por cima do cadastro em edição nem de um campo da inspeção com o cursor
  function podeRedesenhar() { if (S.ed) return false; var a = document.activeElement; return !(S.ie && a && /^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName)); }
  function ligaFids(k) { if (!S.ie || S.ieOae !== k) return; var arr = fotosTodas(k); if (!arr) return; (S.ie.fotos || []).forEach(function (f) { if (f.fid === undefined || f.fid === null) { var id = fidAuto(f, arr); if (id) { f.fid = id; ligaBase(f.n, id); } } }); }
  // v422 (O15): a ligação automática da figura à foto não é mudança da pessoa: entra também na fotografia de quando a edição começou
  function ligaBase(n, id) { var B = S.ieSemLug; if (!B || B.id !== S.ieId) return; (B.d.fotos || []).forEach(function (g) { if (g.n === n && (g.fid === undefined || g.fid === null)) g.fid = id; }); }
  function abaInsp(x, o, k, ins) {
    var nova = '';   /* v409 (M6): "Nova inspeção" fica só no alto da OAE (era repetido aqui: dois azuis) */
    if (!ins.length) return nova + '<p class="sup-nota"><em class="sup-falta">Nenhuma inspeção desta OAE no site.</em></p>';
    var TH = ['Data', 'Tipo', 'Nota', 'Danos', 'Fotos', 'No croqui', 'De onde veio'];
    return nova + '<div class="sup-tab sup-oa-cartoes sup-oa-c2"><table role="table" aria-label="Inspeções"><thead role="rowgroup"><tr role="row">' + TH.map(function (c, j) { return '<th role="columnheader"' + (j >= 3 && j <= 5 ? ' class="n"' : '') + '>' + c + '</th>'; }).join('') + '</tr></thead><tbody role="rowgroup">' + ins.map(function (r) {
      var s = r.dados || {}, nd = s.tipo === 'antiga' ? ((s.ficha || {}).danos || []).length : (s.danos || []).length, nc = (s.fotos || []).filter(function (f) { return f.lugar; }).length;
      return '<tr role="row" data-s="oa-insp" data-v="' + x.esc(r.id) + '" tabindex="0"><td role="cell" class="sup-oa-ct" data-r="Data"><b>' + x.esc(dBr(s.data)) + '</b></td><td role="cell" data-r="Tipo">' + (s.tipo === 'antiga' ? 'Ficha antiga<small>só consulta</small>' : 'Rotineira expedita<small>Norma DNIT 010/2024 · Anexo B</small>') + '</td>' +
        '<td role="cell" data-r="Nota">' + notaHtml(x, notaInsp(s)) + '</td><td role="cell" class="n" data-r="Danos">' + nd + '</td><td role="cell" class="n" data-r="Fotos">' + (s.fotos || []).length + '</td><td role="cell" class="n" data-r="No croqui">' + (s.tipo === 'antiga' ? '—' : nc) + '</td><td role="cell" data-r="De onde veio">' + x.esc(s.origem || r.por || '') + '<small>' + x.esc(r.por || '') + (r.em ? ' · ' + x.esc(new Date(r.em).toLocaleDateString('pt-BR')) : '') + '</small></td></tr>';
    }).join('') + '</tbody></table></div>' + evolHist(x, o, k);   // v382: a evolução das NCs da OAE
  }
  function tabela(x, cols, l, cls) {
    if (!l || !l.length) return '<p class="sup-nota"><em class="sup-falta">Nada registrado.</em></p>';
    /* v409 (M3/F13): no celular cada linha vira um cartão (a 1ª coluna no alto, as outras com o rótulo), com os papéis da tabela */
    /* campo vazio = "—" (também no alto do cartão); com só 2 colunas, o cartão tem uma coluna só */
    return '<div class="sup-tab sup-oa-cartoes ' + (cols.length <= 2 ? 'sup-oa-c1' : 'sup-oa-c2') + (cls ? ' ' + cls : '') + '"><table role="table"><thead role="rowgroup"><tr role="row">' + cols.map(function (c) { return '<th role="columnheader">' + x.esc(c[1]) + '</th>'; }).join('') + '</tr></thead><tbody role="rowgroup">' + l.map(function (r) {
      return '<tr role="row">' + cols.map(function (c, j) { var v = r[c[0]], h = c[2] ? c[2](v, r) : x.esc(v == null ? '' : v); return '<td role="cell" data-r="' + x.esc(c[1]) + '"' + (j ? '' : ' class="sup-oa-ct"') + '>' + (String(h).trim() ? h : '<span class="sup-cinza">—</span>') + '</td>'; }).join('') + '</tr>';
    }).join('') + '</tbody></table></div>';
  }
  function texto(x, t) { if (Array.isArray(t)) return t.length ? '<ul class="sup-oa-tx">' + t.map(function (p) { return '<li>' + x.esc(p) + '</li>'; }).join('') + '</ul>' : ''; return t ? '<p class="sup-oa-tx">' + x.esc(t) + '</p>' : ''; }
  function finHtml(x, s, antiga, ed) {
    var f = s.ficha || {}, nf = ed ? notaFinal(s.notas) : s.nota_final != null ? Number(s.nota_final) : notaN(f.nota);
    if (!nf) return ed ? '<div class="sup-oa-fin"><b>—</b><span><strong>Nota final: falta dar nota às famílias estruturais</strong><small>a menor nota entre as famílias com função estrutural (Anexo C da Norma 010/2024); o site calcula</small></span></div>' : '';
    return '<div class="sup-oa-fin n' + nf + '"><b>' + nf + '</b><span><strong>Nota ' + (antiga ? '' : 'final') + ': ' + nf + ' – ' + x.esc(NOTA[nf] || '') + '</strong><small>' +
      (antiga ? x.esc([f.estabilidade ? 'estabilidade: ' + f.estabilidade : '', f.conservacao ? 'conservação: ' + f.conservacao : ''].filter(Boolean).join(' · ')) : 'a menor nota entre as famílias com função estrutural (Anexo C da Norma 010/2024)' + (ed ? ', no máximo 4 como nas inspeções da equipe; o site calcula, não se digita' : '')) + '</small></span></div>';
  }
  // v398 (O5): sem acesso à Galeria, as figuras em lista (legenda, lugar e o croqui), sem quadros riscados
  function fotosVerLista(x, r, l) {
    return '<ol class="sup-oa-flist">' + l.map(function (f) { var lp = legPartes(f.legenda); return '<li><b>Fig. ' + f.n + (lp.cat ? ' · ' + x.esc(lp.cat) : '') + '</b> ' + x.esc(lp.tx) + ' <small class="sup-cinza">' + (f.lugar ? 'Local: ' + x.esc(lugarTxt(f.lugar)) : 'sem lugar no croqui') + '</small> <button type="button" class="btn small" data-s="oa-cq-ir" data-v="' + x.esc(r.id) + '" data-ver="' + verTela(r.id) + '" data-n="' + f.n + '">' + (f.lugar ? 'Ver no croqui' : 'Abrir o croqui') + '</button></li>'; }).join('') + '</ol>';
  }
  function fotosVer(x, k, r, s, antiga) {
    carregaFotos(x, k);
    var arr = fotosDe(k), l = s.fotos || [], st = S.fp[k] || {};
    if (!l.length) return '<p class="sup-nota"><em class="sup-falta">Nenhuma foto nesta inspeção.</em></p>';
    if (antiga) {   // v398 (O1, O2): a ficha antiga não tem as imagens no site: lista sem quadros, com o aviso no alto
      return '<p class="sup-nota sup-cinza">As fotos das fichas antigas estão só nas pastas da equipe (não foram tiradas pelo site).</p><ol class="sup-oa-flist">' + l.map(function (f) {
        var lp = legPartes(f.legenda), arq = String(f.arquivo || ''), semExt = arq.replace(/\.[a-z0-9]{2,4}$/i, '');
        var igual = semExt && String(f.legenda || '').trim().toLowerCase() === semExt.trim().toLowerCase();
        return '<li><b>Fig. ' + f.n + (lp.cat ? ' · ' + x.esc(lp.cat) : '') + '</b> ' + x.esc(lp.tx) + (arq && !igual ? ' <small class="sup-cinza">' + x.esc(arq) + '</small>' : '') + (f.km ? ' <small class="sup-cinza">km ' + x.esc(f.km) + '</small>' : '') + '</li>';
      }).join('') + '</ol>';
    }
    if (st.sem) return '<p class="sup-nota sup-cinza">Este acesso não vê as fotos da Galeria: as figuras aparecem para quem vê as fotos da equipe.</p>' + fotosVerLista(x, r, l);   // v398 (O5)
    return '<div class="sup-oa-fg">' + l.map(function (f) {
      var id = antiga ? null : fidDe(f, arr), lp = legPartes(f.legenda);
      return '<figure class="sup-oa-fc">' + (id ? '<button type="button" class="sup-oa-fbig" data-s="oa-fver" data-v="' + x.esc(id) + '" aria-label="Ver a Fig. ' + f.n + ' na Galeria"><span class="nc-ft" data-foto="' + x.esc(id) + '"><img alt=""></span></button>' : '<span class="nc-ft sem sup-oa-fbig"></span>') +
        '<figcaption><b>Fig. ' + f.n + (lp.cat ? ' · ' + x.esc(lp.cat) : '') + '</b>' + x.esc(lp.tx) + '<small>' + (fotoApagada(f) ? '<span class="sup-falta">foto apagada da Galeria</span> · ' : '') + (f.lugar ? 'Local: ' + x.esc(lugarTxt(f.lugar)) + ' (' + x.esc(vistaTxt(f.lugar.vista).toLowerCase()) + ')' : antiga ? x.esc(f.arquivo || '') : 'sem lugar no croqui') + (f.km ? ' · km ' + x.esc(f.km) : '') + '</small>' +
        (!antiga ? '<button type="button" class="btn small" data-s="oa-cq-ir" data-v="' + x.esc(r.id) + '" data-ver="' + verTela(r.id) + '" data-n="' + f.n + '">' + (f.lugar ? 'Ver no croqui' : x.api.pode() ? 'Marcar no croqui' : 'Abrir o croqui') + '</button>' : '') + '</figcaption></figure>';
    }).join('') + '</div>' + (antiga ? '<p class="sup-nota sup-cinza">As fotos das fichas antigas estão só nas pastas da equipe (não foram tiradas pelo site).</p>' : st.lendo ? '<p class="sup-nota sup-cinza">Lendo as fotos da Galeria…</p>' : st.erro ? '<p class="sup-nota sup-falta sup-imp">Não deu para ler as fotos da Galeria (' + x.esc(st.erro) + '). <button type="button" class="btn small" data-s="oa-frele">Tentar de novo</button></p>' : '');
  }
  // v392 (N29): a mensagem final espera o salvamento: salvo, baixado, compartilhar oferecido, cancelado ou erro
  function salvou(x, nm, blob, toastTxt, oque, fim, txt) {
    var a = /^(Ficha|Planilha)/.test(oque) ? 'a' : 'o';   // (Neon, v392) Ficha e Planilha no feminino
    var p = x.api.salvarArq(nm, blob, toastTxt);
    if (TESTE && window.__salvaPausa) p = window.__salvaPausa(p);   // só o teste liga: segura o fim do salvamento (o app nativo demora no compartilhar)
    return Promise.resolve(p).then(function (st) {
      if (st === 'cancelado') { fim(oque + ' montad' + a + ', mas o salvamento foi cancelado: monte de novo para salvar.', true); return; }
      if (st === 'erro') { fim(oque + ' montad' + a + ', mas não foi possível salvar o arquivo.', true); return; }
      if (st === 'oferecido') { fim(txt(oque + ' pront' + a + ' (toque em "Salvar / compartilhar" para salvar)')); return; }
      fim(txt(oque + (st === 'baixado' ? ' baixad' + a : ' salv' + a)));
    });
  }
  function inspecao(x, o, k, r) {
    if (!r) return '';
    if (S.ie && S.ieOae === k && S.ieId === r.id && !S.ieNova) return inspEd(x, o, k);
    var s = r.dados || {}, f = s.ficha || {}, antiga = s.tipo === 'antiga';
    var bt = (!antiga && x.api.pode() && !S.ed && !S.ie ? '<button type="button" class="btn small" data-s="oa-ied" data-v="' + x.esc(r.id) + '">Editar a inspeção</button>' : '') +
      (!antiga && x.api.oaeApaga && x.api.oaeApaga() && !S.ed && !S.ie ? ' <button type="button" class="btn small" data-s="oa-iapaga" data-v="' + x.esc(r.id) + '" data-ver="' + (r.versao || 0) + '">Tirar esta inspeção</button>' : '');   // v388 (N09): a ficha antiga é só consulta
    var h = '<div class="sup-oa-volta"><button type="button" class="btn small" data-s="oa-insp" data-v="">‹ Inspeções</button></div>' +
      '<div class="sup-h"><div><h4 class="sup-oa-h4">Inspeção de ' + x.esc(campoTxt(s)) + '</h4><p>' + (antiga ? 'Ficha "Inspeção Rotineira" no modelo antigo · só consulta (a Norma pede ver a evolução das anomalias)' : 'Rotineira expedita · Norma DNIT 010/2024 · Anexo B') +
      (f.consultor ? ' · consultor: ' + x.esc(f.consultor) : '') + (s.equipe ? ' · equipe: ' + x.esc(s.equipe) : '') + '</p></div>' + (bt ? '<div class="sup-oa-ibt">' + bt + '</div>' : '') + '</div>' +
      (!antiga && !S.ie && !S.ed ? relBarra(x, k, r) : '');
    var abas = antiga ? [['notas', 'Condições'], ['danos', 'Danos (' + (f.danos || []).length + ')'], ['insuf', 'Insuficiências (' + (f.insuf || []).length + ')'], ['laudo', 'Observações e recomendações'], ['fotos', 'Fotos (' + (s.fotos || []).length + ')']]
      : [['notas', 'Notas'], ['danos', 'Danos (' + (s.danos || []).length + ')'], ['insuf', 'Insuficiências (' + (s.insuf || []).length + ')'], ['laudo', 'Laudo e recomendações'], ['fotos', 'Fotos (' + (s.fotos || []).length + ')']];
    if (!abas.some(function (a) { return a[0] === S.iaba; })) S.iaba = 'notas';
    h += '<nav class="sup-seg sup-oa-abas" aria-label="Partes da inspeção">' + abas.map(function (a) { return '<button type="button" data-s="oa-iaba" data-v="' + a[0] + '" aria-pressed="' + (S.iaba === a[0]) + '">' + x.esc(a[1]) + '</button>'; }).join('') + '</nav>';
    var fin = finHtml(x, s, antiga, false), pe = x.histHtml('sup_oae', k + '|' + r.id, 'da inspeção');
    var dE = function (v) { return ecHtml(x, v); }, nE = function (v) { return notaHtml(x, v); };
    if (S.iaba === 'notas') {
      if (antiga) return h + fin + '<section class="sup-pcard"><b>Observações</b>' + texto(x, f.obs) + '</section>' + pe;
      return h + fin + (s.identificacao ? '<section class="sup-pcard"><b>Identificação</b>' + texto(x, s.identificacao.caracterizacao) + (s.identificacao.elementos_inspecionados ? '<p class="sup-oa-tx"><small>Elementos inspecionados: ' + x.esc(s.identificacao.elementos_inspecionados) + '</small></p>' : '') + '</section>' : '') +
        '<section class="sup-pcard"><b>Nota técnica por família</b>' + tabela(x, [['regiao', 'Região'], ['familia', 'Família de elementos'], ['individuais', 'Elementos'], ['nota', 'Nota', nE]], s.notas) + '</section>' + pe;
    }
    if (S.iaba === 'danos') {
      if (antiga) return h + tabela(x, [['elemento', 'Elemento'], ['dano', 'Dano'], ['unid', 'Unid.'], ['quant', 'Quant.'], ['ext_relativa', 'Ext. relativa'], ['localizacao', 'Localização']], f.danos);
      var ncs = o && o.cid ? ncsDe(x, o) : [];   // v381 (Sup 48): o dano com estado 1 ou 2 sugere abrir a NC, já preenchida
      return h + evolVer(x, o, k, s) + tabela(x, [['regiao', 'Região'], ['familia', 'Família'], ['individuais', 'Elem.'], ['dano', 'Dano'], ['quant', 'Quant.'], ['localizacao', 'Localização'], ['fig', 'Fig.'], ['ec', 'Estado (Anexo D)', dE],
        ['_i', 'Não conformidade', function (v, z) { return ncCel(x, o, k, s, z, v, ncs); }]], (s.danos || []).map(function (z, i) { return Object.assign({}, z, { _i: i }); }), 'sup-oa-tdanos') +
        (ncs.length ? ncLista(x, ncs, k) : '');
    }
    if (S.iaba === 'insuf') {
      if (antiga) return h + tabela(x, [['elemento', 'Elemento'], ['insuficiencia', 'Insuficiência'], ['causa', 'Causa provável'], ['comentario', 'Comentários']], (f.insuf || []).filter(function (z) { return z.elemento || z.insuficiencia; }));
      return h + tabela(x, [['regiao', 'Região'], ['familia', 'Família'], ['individuais', 'Elem.'], ['insuficiencia', 'Insuficiência'], ['causa', 'Causa provável']], s.insuf);
    }
    if (S.iaba === 'laudo') {
      if (antiga) return h + ['descricao', 'Descrição sucinta da obra', 'problemas', 'Problemas principais observados', 'diagnostico', 'Diagnóstico', 'rec_ef', 'Recomendações · estético-funcionais', 'rec_est', 'Recomendações · estruturais', 'rec_comp', 'Recomendações complementares']
        .reduce(function (a, v, j, l) { if (j % 2) return a; var t = f[v]; return (t && (t.length || t)) ? a + '<section class="sup-pcard"><b>' + x.esc(l[j + 1]) + '</b>' + texto(x, t) + '</section>' : a; }, '');
      return h + [['laudo', 'Laudo'], ['resultados', 'Resultados'], ['avaliacao', 'Avaliação'], ['recomendacoes', 'Recomendações'], ['laudo_esp', '5. Laudo especializado']].map(function (p) { return s[p[0]] && s[p[0]].length ? '<section class="sup-pcard"><b>' + x.esc(p[1]) + '</b>' + texto(x, s[p[0]]) + '</section>' : ''; }).join('') +
        (s.nota_sge != null && s.nota_sge !== '' ? '<section class="sup-pcard"><b>Nota SGE de referência</b><p>' + x.esc(notaTxt0(s.nota_sge)) + '</p></section>' : '') +
        ((s.pares || []).length ? '<section class="sup-pcard"><b>Resumo 7.0: patologias e intervenções</b>' + (s.pares_conferir ? '<p class="sup-nota sup-falta">Os danos ou as recomendações mudaram depois deste resumo: confira em Editar.</p>' : '') +
          tabela(x, [['patologia', 'Patologia'], ['intervencao', 'Intervenção sugerida']], s.pares) + '</section>' : '');
    }
    return h + fotosVer(x, k, r, s, antiga);
  }

  // ---------------- o editor da inspeção (Anexo B): notas por família, danos com o estado (Anexo D), insuficiências, laudo e fotos
  function novaInsp(x, k) {
    var cr = cadDe(k), cad = cr ? cr.dados : {}, ns = inspsDe(k).filter(function (r) { return r.dados && r.dados.tipo !== 'antiga'; }), ant = ns[0] ? ns[0].dados : null;
    var regDe = function (fam) { var a = ant && (ant.notas || []).filter(function (n) { return n.familia === fam; })[0]; return a && a.regiao ? a.regiao : regPalpite(fam); };
    var notas = (cad.elementos || []).filter(function (e) { return e && e.familia; }).map(function (e) { return { regiao: regDe(e.familia), familia: e.familia, individuais: e.individuais || '', nota: null }; });
    if (!notas.length && ant) notas = (ant.notas || []).map(function (n) { return { regiao: n.regiao || '', familia: n.familia || '', individuais: n.individuais || '', nota: null }; });
    return { tipo: 'rotineira', norma: '010/2024', data: dLoc(new Date().toISOString()), origem: 'inspeção pelo site', equipe: '', notas: notas, danos: [], insuf: [], laudo: '', resultados: [], avaliacao: [], recomendacoes: [], fotos: [] };
  }
  // a região pelo nome da família, como nas 25 inspeções da equipe (só um palpite: o editor deixa trocar)
  function regPalpite(fam) {
    var f = String(fam || '').toUpperCase();
    if (/TRAVESSA|PILAR|APARELHO|COLUNA/.test(f)) return 'Mesoestrutura';
    if (/ENCONTRO|CORTINA|TUBUL|ESTAC|BLOCO|SAPATA|ATERRO|TALUDE|FUNDA/.test(f)) return 'Infraestrutura';
    if (/LAJE|VIGA|LONGARINA|TRANSVERSINA|PAVIMENTO|CAL[CÇ]ADA|JUNTA|GUARDA|BARREIRA|DRENAGEM|PINGADEIRA|TABULEIRO/.test(f)) return 'Superestrutura';
    return '';
  }
  function idLivre(k, data) {
    var base = 'i-' + data, ids = {}; (linhas(k) || []).forEach(function (r) { ids[r.id] = 1; });
    if (!ids[base]) return base;
    for (var n = 2; n < 100; n++) if (!ids[base + '-' + n]) return base + '-' + n;
    return null;
  }
  function selE(x, cam, opts, v, lab, tp) {
    var tem = opts.some(function (o) { return String(o[0]) === String(v == null ? '' : v); });
    if (!tem && v != null && v !== '') opts = opts.concat([[v, v]]);
    return '<select data-oa="' + cam + '" data-oat="' + (tp || 't') + '"' + (S.grav ? ' disabled' : '') + (lab ? ' aria-label="' + x.esc(lab) + '"' : '') + '>' + opts.map(function (o) { return '<option value="' + x.esc(o[0]) + '"' + (String(v == null ? '' : v) === String(o[0]) ? ' selected' : '') + '>' + x.esc(o[1]) + '</option>'; }).join('') + '</select>';
  }
  function edTab(x, nome, cols, l, mais) {
    var dis = S.grav ? ' disabled' : '';
    return '<div class="sup-tab sup-oa-edt"><table><thead><tr>' + cols.map(function (c) { return '<th>' + x.esc(c[1]) + '</th>'; }).join('') + '<th><span class="sr-only">Tirar</span></th></tr></thead><tbody>' + (l || []).map(function (r, j) {
      return '<tr>' + cols.map(function (c) {
        var cam = 'i:' + nome + '.' + j + '.' + c[0], v = r[c[0]], lab = c[1] + ' ' + (j + 1);
        var inp = c[2] === 's' ? selE(x, cam, c[3](r), v, lab, c[4]) : c[2] === 'a' ? '<textarea data-oa="' + cam + '" data-oat="t" rows="2" aria-label="' + x.esc(lab) + '"' + dis + '>' + x.esc(v == null ? '' : v) + '</textarea>'
          : '<input type="text" data-oa="' + cam + '" data-oat="t" value="' + x.esc(v == null ? '' : v) + '" aria-label="' + x.esc(lab) + '"' + dis + '>';
        return '<td data-l="' + x.esc(c[1]) + '">' + inp + '</td>';
      }).join('') + '<td><button type="button" class="btn small" data-s="oa-itira" data-v="' + nome + '" data-i="' + j + '"' + dis + ' aria-label="Tirar a linha ' + (j + 1) + '">Tirar</button></td></tr>';
    }).join('') + '</tbody></table></div><button type="button" class="btn small" data-s="oa-imais" data-v="' + nome + '"' + dis + '>' + x.esc(mais) + '</button>';
  }
  function inspEd(x, o, k, orfa) {
    var s = S.ie, nova = S.ieNova, dis = S.grav ? ' disabled' : '';
    if (orfa) S.ieOrfaOk = S.ieId;   // o aviso está na tela: "Salvar como nova" já pode gravar
    var regs = function () { return [['', '—']].concat(REG.map(function (r) { return [r, r]; })); };
    var fams = function () { var v = {}; return [['', '—']].concat((s.notas || []).filter(function (n) { if (!n.familia || v[n.familia]) return false; v[n.familia] = 1; return true; }).map(function (n) { return [n.familia, n.familia]; })); };
    var notas = function () { return [['', '—']].concat([1, 2, 3, 4, 5].map(function (n) { return [n, n + ' - ' + NOTA[n]]; })); };
    var ecs = function () { return [['', '—']].concat(EC.map(function (e) { return [e, e]; })); };
    var h = '<div class="sup-oa-volta">' + (nova ? '' : '<button type="button" class="btn small" data-s="oa-insp" data-v="">‹ Inspeções</button>') + '</div>' +
      '<div class="sup-h"><div><h4 class="sup-oa-h4">' + (nova ? 'Nova inspeção' : 'Inspeção de ' + x.esc(campoTxt(s))) + '</h4><p>Rotineira expedita · Norma DNIT 010/2024 · Anexo B · as famílias vêm do cadastro da OAE</p></div></div>' +
      (orfa ? '<p class="sup-nota sup-falta" role="alert">Esta inspeção foi tirada por outra pessoa enquanto você editava. O que está na tela continua com você: "Salvar" grava como uma inspeção nova (com outro número, se a data já tiver uma), ou cancele para descartar.</p>' : '');
    h += '<div class="sup-oa-ieb sup-oa-ietop">' + (nova ? '<div class="sup-f"><label for="oa-i-data">Data da ida a campo</label><input type="date" id="oa-i-data" data-oa="i:data" data-oat="t" value="' + x.esc(s.data || '') + '"' + dis + '></div>' : '') +
      '<div class="sup-f"><label for="oa-i-ate">Até (se durou mais de um dia)</label><input type="date" id="oa-i-ate" data-oa="i:data_ate" data-oat="t" value="' + x.esc(s.data_ate || '') + '"' + (s.data ? ' min="' + x.esc(s.data) + '"' : '') + dis + '></div>' +   // v399 (O8)
      '<div class="sup-f sup-oa-ieq"><label for="oa-i-eq">Equipe (campo e consultor)</label><input type="text" id="oa-i-eq" data-oa="i:equipe" data-oat="t" value="' + x.esc(s.equipe || '') + '"' + dis + '></div>' +
      '<span class="sup-oa-ibt"><button type="button" class="btn small primary" data-s="oa-isalva"' + dis + '>' + (S.grav ? 'Salvando…' : orfa ? 'Salvar como nova' : 'Salvar') + '</button> <button type="button" class="btn small" data-s="oa-icancela"' + dis + '>Cancelar</button> <span class="sup-st" role="status">' + x.esc(S.ieMsg || (S.ieSujo ? 'Mudanças não salvas' : '')) + '</span></span></div>';
    var abas = [['notas', 'Notas'], ['danos', 'Danos (' + (s.danos || []).length + ')'], ['insuf', 'Insuficiências (' + (s.insuf || []).length + ')'], ['laudo', 'Laudo e recomendações'], ['fotos', 'Fotos (' + (s.fotos || []).length + ')']];
    if (!abas.some(function (a) { return a[0] === S.iaba; })) S.iaba = 'notas';
    h += '<nav class="sup-seg sup-oa-abas" aria-label="Partes da inspeção">' + abas.map(function (a) { return '<button type="button" data-s="oa-iaba" data-v="' + a[0] + '" aria-pressed="' + (S.iaba === a[0]) + '">' + x.esc(a[1]) + '</button>'; }).join('') + '</nav>';
    if (S.iaba === 'notas') return h + finHtml(x, s, false, true) + '<section class="sup-pcard"><b>Nota técnica por família</b><p class="sup-nota sup-cinza">De 1 (crítica) a 5 (excelente). Pavimento, calçada, junta, guarda-corpo, drenagem e aterro não entram na nota final.</p>' +
      edTab(x, 'notas', [['regiao', 'Região', 's', regs], ['familia', 'Família de elementos', 't'], ['individuais', 'Elementos', 't'], ['nota', 'Nota', 's', notas, 'nota']], s.notas, '+ Família') + '</section>';
    if (S.iaba === 'danos') return h + evolEd(x, o, k, s) + '<section class="sup-pcard"><b>Danos aos elementos</b><p class="sup-nota sup-cinza">Estado de condição pelo Anexo D (4 Bom, 3 Razoável, 2 Ruim, 1 Severo). Em "Fig." vão os números das fotos (ex.: 20, 26).</p>' +
      edTab(x, 'danos', [['familia', 'Família (a região vem dela)', 's', fams], ['individuais', 'Elementos', 't'], ['dano', 'Dano', 't'], ['quant', 'Quant.', 't'], ['localizacao', 'Localização', 'a'], ['ec', 'Estado (Anexo D)', 's', ecs], ['fig', 'Fig.', 't']], s.danos, '+ Dano') + '</section>';
    if (S.iaba === 'insuf') return h + '<section class="sup-pcard"><b>Insuficiências</b>' +
      edTab(x, 'insuf', [['regiao', 'Região', 's', regs], ['familia', 'Família', 's', fams], ['individuais', 'Elementos', 't'], ['insuficiencia', 'Insuficiência', 'a'], ['causa', 'Causa provável', 'a']], s.insuf, '+ Insuficiência') + '</section>';
    if (S.iaba === 'laudo') return h + [['laudo', 'Laudo', 't', 5], ['resultados', 'Resultados (um parágrafo por linha)', 'p', 6], ['avaliacao', 'Avaliação (um parágrafo por linha)', 'p', 4], ['recomendacoes', 'Recomendações (uma por linha)', 'p', 5],
      ['laudo_esp', '5. Laudo especializado (em branco: “Não se aplica (inspeção rotineira).”; com nota 2 ou menor, o texto de laudo necessário)', 't', 3]].map(function (p) {
      var v = s[p[0]], t = Array.isArray(v) ? v.join('\n') : (v || '');
      return '<section class="sup-pcard sup-oa-txe"><label for="oa-i-' + p[0] + '"><b>' + x.esc(p[1]) + '</b></label><textarea id="oa-i-' + p[0] + '" data-oa="i:' + p[0] + '" data-oat="' + p[2] + '" rows="' + p[3] + '"' + dis + '>' + x.esc(t) + '</textarea></section>';
    }).join('') +   // v380: a nota SGE de referência e o resumo 7.0 (volume e planilha resumo)
      '<section class="sup-pcard"><label for="oa-i-nsge"><b>Nota SGE de referência</b> <small>(coluna "Nota SGE" da planilha resumo; em branco = a do cadastro do contrato)</small></label> ' +
      selE(x, 'i:nota_sge', notas(), s.nota_sge, 'Nota SGE de referência', 'nota').replace('<select ', '<select id="oa-i-nsge" ') + '</section>' +
      '<section class="sup-pcard"><b>Resumo 7.0: patologias e intervenções</b><p class="sup-nota">O que vai ao item 7.0 do volume e à planilha resumo, uma linha por patologia. Sem linhas, sai um resumo dos danos e das recomendações.</p>' +
      (s.pares_conferir ? '<p class="sup-nota sup-falta">Os danos ou as recomendações mudaram depois deste resumo: confira as linhas. Se estiverem certas, toque em "Resumo conferido" e salve. <button type="button" class="btn small" data-s="oa-pares-ok"' + dis + '>Resumo conferido</button></p>' : '') +
      edTab(x, 'pares', [['patologia', 'Patologia', 'a'], ['intervencao', 'Intervenção sugerida', 'a']], s.pares, '+ Linha do resumo') + '</section>';
    // fotos: as desta inspeção e as da Galeria tiradas nesta OAE no dia (o carimbo do site já traz o km e a hora)
    carregaFotos(x, k);
    var arr = fotosDe(k), st = S.fp[k] || {}, dia = (arr || []).filter(function (z) { return noCampo(dLoc(z.em), s); }).sort(function (p, q) { return p.em < q.em ? -1 : p.em > q.em ? 1 : 0; }), usados = {};
    (s.fotos || []).forEach(function (f) { var id = fidDe(f, arr); if (id) usados[id] = 1; });
    var prox = proxFig(s);
    var lst = (s.fotos || []).map(function (f, j) {
      var id = fidDe(f, arr);
      return '<div class="sup-oa-fe">' + (id ? '<button type="button" class="sup-oa-fbig sup-oa-fsm" data-s="oa-fver" data-v="' + x.esc(id) + '" aria-label="Ver a Fig. ' + f.n + '"><span class="nc-ft" data-foto="' + x.esc(id) + '"><img alt=""></span></button>' : '<span class="nc-ft sem"></span>') +
        '<div class="sup-f"><label for="oa-i-fl' + j + '">Fig. ' + f.n + ' · legenda</label><input type="text" id="oa-i-fl' + j + '" data-oa="i:fotos.' + j + '.legenda" data-oat="t" value="' + x.esc(f.legenda || '') + '"' + dis + '></div>' +
        (dia.length || id ? '<div class="sup-f sup-oa-fgal"><label>Foto da Galeria</label>' + selE(x, 'i:fotos.' + j + '.fid', [['', '— sem foto —']].concat(dia.map(function (z) { return [z.id, diaRot(z, s) + hLoc(z.em) + (z.km != null ? ' · km ' + nBr(z.km, 3) : '')]; })), id || '', 'Foto da Galeria da Fig. ' + f.n) + '</div>' : '') +
        '<button type="button" class="btn small" data-s="oa-itira" data-v="fotos" data-i="' + j + '"' + dis + '>Tirar</button></div>';
    }).join('');
    var gal = dia.filter(function (z) { return !usados[z.id]; });
    return h + '<section class="sup-pcard"><div class="sup-oa-h"><b>Fotos desta inspeção</b><small>' + (s.fotos || []).length + '</small></div>' + (lst || '<p class="sup-nota"><em class="sup-falta">Nenhuma foto ainda.</em></p>') + '</section>' +
      '<section class="sup-pcard"><div class="sup-oa-h"><b>Na Galeria, desta OAE em ' + x.esc(campoTxt(s) || '—') + '</b><small>' + gal.length + ' sem uso</small> ' + (x.api.oaeFoto && x.api.pode() ? '<button type="button" class="btn small" data-s="oa-ftirar">Tirar foto</button>' : '') + '<button type="button" class="btn small" data-s="oa-fatual"' + (st.lendo ? ' disabled' : '') + '>Atualizar fotos</button></div>' +
      (st.lendo ? '<p class="sup-nota sup-cinza">Lendo as fotos da Galeria…</p>' : st.erro ? '<p class="sup-nota sup-falta sup-imp">Não deu para ler as fotos da Galeria (' + x.esc(st.erro) + '). <button type="button" class="btn small" data-s="oa-frele">Tentar de novo</button></p>' : st.sem ? '<p class="sup-nota sup-cinza">Este acesso não vê a Galeria da equipe.</p>' :
        gal.length ? '<div class="sup-oa-gal">' + gal.map(function (z, n) { return '<button type="button" data-s="oa-fadd" data-v="' + x.esc(z.id) + '"' + dis + '><span class="nc-ft" data-foto="' + x.esc(z.id) + '"><img alt=""></span><span>' + x.esc(diaRot(z, s) + hLoc(z.em) + (z.km != null ? ' · km ' + nBr(z.km, 2) : '')) + '</span><b>+ Fig. ' + prox + '</b></button>'; }).join('') + '</div>'
          : '<p class="sup-nota">Nenhuma foto desta OAE ' + (ateDe(s) !== s.data ? 'nesse período' : 'nesse dia') + ' na Galeria. Tire as fotos pelo botão Foto do site, na OAE: elas aparecem aqui com o km e a hora.</p>') + '</section>';
  }

  // ---------------- conferir a carga (Sup 45)
  function pagCarga(x) {
    carregaLista(x);
    var h = '<div class="sup-oa-volta"><button type="button" class="btn small" data-s="pg" data-v="oaes">‹ OAEs</button></div>';
    var bts = x.api.pode() ? '<label class="btn sup-anx-up' + (S.cVai ? ' sup-anx-off' : '') + '">Escolher o arquivo da carga<input type="file" accept=".json,application/json" data-oa-arq="1"' + (S.cVai ? ' disabled' : '') + '></label>' : '';
    h += x.tit('Conferir a carga das OAEs', 'O arquivo da carga junta o que a equipe já fez (croquis de 2022, fichas antigas de dez/2024 a ago/2026 e as inspeções na Norma 010/2024), lido das pastas sem mexer nelas. Nada grava antes de você conferir; o que já está no site não é trocado.', bts);
    if (!x.api.pode()) return h + '<p class="sup-nota">Só Administrador, engenheiro e auxiliar gravam a carga.</p>';
    var C = S.carga;
    if (!C) return h + '<p class="sup-nota">Escolha o arquivo <b>carga-oaes.json</b>.</p>';
    if (S.listaErr) h += '<p class="sup-nota sup-falta sup-imp">Não deu para ler o que já está no site (' + x.esc(S.listaErr) + '). <button type="button" class="btn small" data-s="oa-rele">Tentar de novo</button></p>';
    if (!S.lista && S.listaErr) return h;
    if (!S.lista) return h + '<p class="sup-nota sup-cinza">Lendo o que já está no site…</p>';
    var ja = {}; (S.lista || []).forEach(function (r) { ja[r.oae + '|' + r.id] = 1; });
    var site = {}; oaes(x).forEach(function (o) { site[o.k] = o; });
    var por = {}; C.linhas.forEach(function (l) { (por[l.oae] = por[l.oae] || []).push(l); });
    var res = (C.oaes || []).filter(function (r) { return por[r.oae]; });
    var est = function (k) { var ls = por[k] || [], n = ls.filter(function (l) { return !ja[k + '|' + l.id]; }).length; return { novas: n, tot: ls.length }; };
    var FC = [['todas', 'Todas'], ['sge', 'Casou pelo código SGE'], ['nkm', 'Pelo nome e o km'], ['nome', 'Só pelo nome (conferir)'], ['norma', 'Com Norma 010/2024'], ['ja', 'Já no site'], ['aviso', 'Com aviso']];
    var pf = function (f, r) { var ls = por[r.oae] || [], e = est(r.oae); return f === 'todas' || (f === 'sge' && r.casou === 'código SGE') || (f === 'nkm' && r.casou === 'nome e km') || (f === 'nome' && r.casou === 'nome') || (f === 'norma' && ls.some(function (l) { return l.dados.tipo === 'rotineira'; })) || (f === 'ja' && e.novas < e.tot) || (f === 'aviso' && (r.avisos || []).length); };
    res.forEach(function (r) { if (S.cMarca[r.oae] === undefined) S.cMarca[r.oae] = est(r.oae).novas > 0 && !!site[r.oae] && r.casou !== 'nome'; });   // v388 (N11, decisão de 14/12): só pelo nome vem desmarcada
    var marc = res.filter(function (r) { return S.cMarca[r.oae] && site[r.oae] && est(r.oae).novas > 0; });
    var nReg = marc.reduce(function (a, r) { return a + est(r.oae).novas; }, 0);
    h += '<div class="sup-oa-tot">' + [[res.length, 'OAEs no arquivo'], [C.linhas.filter(function (l) { return l.id !== 'cad'; }).length, 'inspeções com data'], [res.filter(function (r) { return r.casou === 'nome'; }).length, 'casaram só pelo nome (conferir)'], [(C.sem_casar || []).length, 'pastas sem OAE no site']]
      .map(function (t) { return '<div><b>' + t[0] + '</b><span>' + x.esc(t[1]) + '</span></div>'; }).join('') + '</div>';
    if (S.cVai) h += '<p class="sup-nota" role="status">Gravando ' + S.cVai.feitas + ' de ' + S.cVai.tot + '…' + (S.cVai.erros.length ? ' (' + S.cVai.erros.length + ' com erro)' : '') + '</p>';
    else if (C.fim) h += '<p class="sup-nota ' + (C.fim.erros.length ? 'sup-falta' : '') + '" role="status">' + x.esc(C.fim.txt) + '</p>';
    h += '<div class="sup-oa-cbar"><div class="sup-chips" role="tablist" aria-label="Filtro da carga">' + FC.map(function (f) { return '<button type="button" role="tab" data-s="oa-cfil" data-v="' + f[0] + '" aria-selected="' + (S.cFil === f[0]) + '">' + x.esc(f[1]) + ' (' + res.filter(function (r) { return pf(f[0], r); }).length + ')</button>'; }).join('') + '</div>' +
      '<button type="button" class="btn primary" data-s="oa-cgrava"' + (!nReg || S.cVai ? ' disabled' : '') + '>Gravar as ' + marc.length + ' marcadas (' + nReg + ' registros)</button></div>' +
      (res.some(function (r) { return r.casou === 'nome'; }) ? '<p class="sup-nota">As OAEs que casaram só pelo nome vêm desmarcadas: confira cada uma e marque se for a mesma.</p>' : '');
    var lin = res.filter(function (r) { return pf(S.cFil, r); }).map(function (r) {
      var e = est(r.oae), o = site[r.oae], ins = (r.insp || []), ant = ins.slice(0, -1).pop(), nov = ins[ins.length - 1];
      var it = function (i) { return i ? x.esc(dBr(i[0])) + ' · ' + (i[1] === 'antiga' ? 'ficha antiga' : 'Norma 010/2024') + ' · ' + notaHtml(x, i[2]) + '<small>' + (Number(i[3]) || 0) + ' fotos</small>' : '—'; };
      return '<tr><td><input type="checkbox" data-oa-ck="' + x.esc(r.oae) + '"' + (S.cMarca[r.oae] && e.novas ? ' checked' : '') + (!e.novas || !o || S.cVai ? ' disabled' : '') + ' aria-label="Gravar ' + x.esc(r.nome) + '"></td>' +
        '<td><b>' + x.esc(o ? o.nome : r.nome) + '</b><small>km ' + x.esc(String(r.km).replace('.', ',')) + (o ? '' : ' · <span class="sup-falta">não está no site</span>') + '</small>' + ((r.avisos || []).length ? '<small class="sup-falta">' + r.avisos.map(x.esc).join('; ') + '</small>' : '') + '</td>' +
        '<td>' + x.esc(r.sge || '—') + '</td><td>' + (r.casou === 'código SGE' ? '<span class="sup-sel ok">código SGE</span>' : r.casou === 'nome e km' ? '<span class="sup-sel az">nome e km</span>' : '<span class="sup-sel lar">só o nome · conferir</span>') + '</td>' +
        '<td>' + (r.croquis || []).map(function (c) { return x.esc(dBr(c)); }).join('<br>') + '</td><td>' + it(ant) + '</td><td>' + it(nov) + '</td>' +
        '<td>' + (e.novas === e.tot ? '<span class="sup-sel az">nova</span>' : e.novas ? '<span class="sup-sel lar">' + e.novas + ' de ' + e.tot + ' novos</span>' : '<span class="sup-sel ok">já no site</span>') + '</td></tr>';
    }).join('');
    h += '<div class="sup-tab sup-oa-carga"><table><thead><tr><th><span class="sr-only">Gravar</span></th><th>OAE</th><th>Código SGE</th><th>Casou por</th><th>Croquis</th><th>Inspeção anterior</th><th>Inspeção mais nova</th><th>No site</th></tr></thead><tbody>' + lin + '</tbody></table></div>';
    if ((C.sem_casar || []).length) h += '<section class="sup-pcard"><b>Pastas que não casaram com nenhuma OAE do site</b><ul class="sup-oa-tx">' + C.sem_casar.map(function (z) { return '<li>' + x.esc(z[0]) + ': ' + x.esc(z[1]) + '</li>'; }).join('') + '</ul><p class="sup-nota sup-cinza">No site há uma "Ponte sobre o Rio Maribondo" só; a equipe tem a I e a II. Fica para decidir com a equipe (cadastrar a II no site ou juntar).</p></section>';
    return h;
  }
  function cargaLe(x, file) {
    if (!file || S.cVai) return;   // com uma carga gravando, não troca o arquivo
    var rd = new FileReader();
    rd.onload = function () {
      var j = null; try { j = JSON.parse(String(rd.result || '')); } catch (e) { j = null; }
      if (!j || j.tipo !== 'carga-oaes' || !Array.isArray(j.linhas)) { x.api.toast('Este arquivo não é a carga das OAEs (carga-oaes.json).', 6000); return; }
      var ok = j.linhas.filter(function (l) { return l && /^ct-[A-Za-z0-9_-]{2,40}:[A-Za-z0-9_.-]{1,60}$/.test(l.oae || '') && (l.id === 'cad' || /^i-\d{4}-\d{2}-\d{2}(-\d{1,2})?$/.test(l.id || '')) && l.dados && typeof l.dados === 'object'; });
      if (ok.length !== j.linhas.length) x.api.toast((j.linhas.length - ok.length) + ' linhas do arquivo foram deixadas de fora (formato errado).', 6000);
      ok.forEach(function (l) { normFotos(l.dados); });
      j.linhas = ok; S.carga = j; S.cMarca = {}; S.cFil = 'todas'; S.lista = null; carregaLista(x, true); x.redesenha();   // as marcas saem da lista relida
    };
    rd.onerror = function () { x.api.toast('Não deu para ler o arquivo.', 5000); };
    rd.readAsText(file);
  }
  function cargaGrava(x) {
    var C = S.carga; if (!C || S.cVai || !x.api.pode()) return;
    var ja = {}; (S.lista || []).forEach(function (r) { ja[r.oae + '|' + r.id] = 1; });
    var site = {}; oaes(x).forEach(function (o) { site[o.k] = 1; });
    var fila = C.linhas.filter(function (l) { return S.cMarca[l.oae] && site[l.oae] && !ja[l.oae + '|' + l.id]; });
    if (!fila.length) return;
    var se = S.ses, v = S.cVai = { tot: fila.length, feitas: 0, ok: 0, oas: {}, erros: [], ja: 0 };
    x.redesenha();
    var i = 0;
    (function vai() {
      if (se !== S.ses) return;
      if (i >= fila.length) {
        var oas = Object.keys(v.oas);
        C.fim = { erros: v.erros, txt: 'Carga gravada: ' + v.ok + ' registros de ' + oas.length + ' OAEs' + (v.ja ? '; ' + v.ja + ' já estavam no site (não trocados)' : '') + (v.erros.length ? '; ' + v.erros.length + ' com erro: ' + v.erros.slice(0, 3).join('; ') + (v.erros.length > 3 ? '…' : '') : '') + '.' };
        S.cVai = null; fila.forEach(function (l) { esquece(l.oae); }); S.cMarca = {}; carregaLista(x, true); x.api.toast(C.fim.txt, 8000); x.redesenha(); return;
      }
      var l = fila[i++];
      x.api.oaeGravar(l.oae, l.id, l.dados, 0, C.origem || ORIG_CARGA).then(function (rg) { v.feitas++; v.ok++; v.oas[l.oae] = 1; if (rg && typeof rg.rev === 'number') { sobePiso(l.oae, rg.rev); var s2 = S.oae[l.oae]; if (se === S.ses && s2 && s2.rows && !s2.lendo && (s2.rev == null || s2.rev < rg.rev)) releLogo(x, l.oae); } }, function (e) {
        // (8ª, Neon) carga interrompida e a OAE já aberta de novo: sem saber se gravou, a fotografia dela fica em dúvida (é relida ao precisar)
        if (se !== S.ses && incerto(e)) { var s3 = S.oae[l.oae]; if (s3) { s3.duvida = true; s3.duvidaLq = LSEQ; } }
        v.feitas++; if (/conflito/.test(e && e.message || '')) v.ja++; else v.erros.push(l.oae + ' ' + l.id + ': ' + x.erroTxt(e));
      }).then(function () { if (se === S.ses) { if (v.feitas % 5 === 0 || v.feitas === v.tot) x.redesenha(); vai(); } });
    })();
  }

  // ---------------- edição do cadastro
  function podeSair() {
    if (S.grav) { if (S.api) S.api.toast('Espere terminar de salvar.', 4000); return false; }
    if (S.cVai) {
      if (!window.confirm('A carga ainda está gravando (' + S.cVai.feitas + ' de ' + S.cVai.tot + '). Sair agora para a gravação no meio? O que já foi gravado fica; o resto você grava depois, pela mesma tela.')) return false;
      S.ses++; cqpPara(); if (S.rel && S.rel.ocupado) S.rel = null; volPara(); S.cVai = null; S.lendo = false; S.lista = null; S.listaErr = ''; S.cMarca = {}; Object.keys(S.oae).forEach(esquece); S.oae = {}; if (S.carga) S.carga.fim = null;   // relê tudo ao voltar
    }
    if (S.ed && S.edSujo && !window.confirm('O cadastro da OAE tem mudanças não salvas. Sair sem salvar?')) return false;
    return !(S.ie && S.ieSujo) || window.confirm(S.ieNova ? 'A nova inspeção não foi salva. Sair sem salvar?' : 'A inspeção tem mudanças não salvas (ou marcações do croqui). Sair sem salvar?');
  }
  function campoMuda(x, t) {
    var cam = t.getAttribute('data-oa') || '';
    if (cam === 'vol:capa') { if (S.vol) S.vol.capa = t.value; return; }   // v380
    if (cam === 'cq:insp') { if (S.ie && S.ieSujo) return; if (S.ie && !S.ieNova) ieSai(); if (S.cq.insp !== t.value) { cqpPara(); S.cq.insp = t.value; S.cq.sel = null; S.cq.parte = null; x.redesenha(); } return; }
    if (cam === 'cq:onde') { if (t.value && S.cq.sel != null && !S.grav && cqVelho(t)) { S.cq.sel = null; S.cq.recem = null; S.cq.parte = null; x.api.toast('A inspeção ou o cadastro da OAE mudou (em outro aparelho): o croqui foi atualizado. Escolha a foto de novo.', 6000); x.redesenha(); return; }   // (8ª, Neon, achado 70)
      if (t.value && S.cq.sel != null && !S.grav) { cqPoe(x, S.cq.sel, t.value); x.redesenha(); cqVeSel(false); refoca('select[data-oa="cq:onde"]', t.closest('.sup-oa-tw') ? '.sup-oa-tw' : '.sup-oa-fsel'); } return; }
    if (cam.indexOf('i:') === 0) { ieCampo(x, t, cam.slice(2)); return; }
    if (!S.ed || S.grav) return;
    var tp = t.getAttribute('data-oat'), v = t.value;
    S.edBad = S.edBad || {};
    if (tp === 'n') {   // número errado não entra no cadastro: fica marcado até ser consertado (e o Salvar avisa)
      var n = nLe(v), ok = v.trim() === '' || (isFinite(n) && (!INTEIRO[cam] || n === Math.floor(n)));
      if (ok) { poe(S.ed, cam, v.trim() === '' ? null : n); delete S.edBad[cam]; t.removeAttribute('aria-invalid'); } else { S.edBad[cam] = v; t.setAttribute('aria-invalid', 'true'); }
    }
    else poe(S.ed, cam, v);
    S.edSujo = true; S.edMsg = '';
    var st = document.querySelector('.sup-oa-edb .sup-st'); if (st) st.textContent = 'Mudanças não salvas';
    // o croqui acompanha o número enquanto se escreve (troca só o desenho; o campo fica com o foco)
    var dz = document.querySelector('.sup-oa-desenho .sup-oa-svg, .sup-oa-mini .sup-oa-svg'), o = acha(x, S.edOae);
    if (dz && o && /^(croqui\.|ident\.(ext|larg))/.test(cam)) dz.outerHTML = croquiSvg(x, o, S.ed, !!dz.closest('.sup-oa-mini'));
  }

  // ---------------- v377: a inspeção em edição (S.ie): nova, editada ou com as fotos marcadas no croqui
  function drSig(s) {   // v380: os danos e as recomendações, só pelo que se escreve (sem linhas vazias nem a região calculada ao salvar)
    var t = function (v) { return String(v == null ? '' : v).replace(/\s+/g, ' ').trim(); };
    return JSON.stringify([(s.danos || []).map(function (r) { return r ? ['familia', 'individuais', 'dano', 'quant', 'localizacao', 'ec', 'fig'].map(function (c) { return t(r[c]); }) : []; }).filter(function (a) { return a.join(''); }),
      (Array.isArray(s.recomendacoes) ? s.recomendacoes : [s.recomendacoes]).map(t).filter(Boolean)]);
  }
  function paresSig(l) { return JSON.stringify((l || []).map(function (p) { return [String((p || {}).patologia || '').replace(/\s+/g, ' ').trim(), String((p || {}).intervencao || '').replace(/\s+/g, ' ').trim()]; })); }   // v380: só o texto conta
  // (Astra, v399) a data pela metade no "Até" nem sempre avisa o site: ao sair do campo (trocar de aba, tocar em Salvar), guarda que está errada
  document.addEventListener('focusout', function (e) { var t = e.target; if (t && t.id === 'oa-i-ate' && S.ie && t.validity && t.validity.badInput) S.ieAteRuim = true; }, true);   // só marca; quem desmarca é a edição do campo
  // (6ª, achado 54) tirar a OAE do cache: a maior revisão conhecida fica no piso e as leituras já começadas não a repovoam
  function esquece(k) { var st = S.oae[k]; if (st && st.rev != null) sobePiso(k, st.rev); (S.corte || (S.corte = {}))[k] = LSEQ; delete S.oae[k]; }
  // v422 (O15): a inspeção sem o lugar das fotos no croqui; igual à de quando a edição começou = só as marcações mudaram
  function lugMudou(a, b) { var m = {}; ((b || {}).fotos || []).forEach(function (f) { if (f) m[f.n] = estavel(f.lugar || null); }); return ((a || {}).fotos || []).some(function (f) { return f && m[f.n] !== estavel(f.lugar || null); }); }
  function semLugar(d) { var c = clone(d || {}); (c.fotos || []).forEach(function (f) { if (f && typeof f === 'object') delete f.lugar; }); return c; }
  function ieSai() { S.ieSemLug = null; S.ieTent = null; S.ie = null; S.ieOae = ''; S.ieId = ''; S.ieVer = 0; S.ieNova = false; S.ieSujo = false; S.ieMsg = ''; S.ieAteRuim = false; if (S.cq) { S.cq.recem = null; S.cq.parte = null; } }   // v410: descartar não deixa "Marcada" para trás
  function ieCampo(x, t, cam) {
    if (!S.ie || S.grav) return;
    var tp = t.getAttribute('data-oat'), v = t.value;
    var me = /^ev:(.+):(obs|fig)$/.exec(cam);   // v382: a observação e as figuras da evolução da NC
    if (me) {
      var en = evEntra(x, me[1]); if (!en) return;
      en[me[2]] = v; S.ieSujo = true; S.ieMsg = '';
      var st0 = document.querySelector('.sup-oa-ieb .sup-st'); if (st0) st0.textContent = 'Mudanças não salvas';
      return;
    }
    if (cam === 'data_ate') {   // v399 (O8): o período muda as fotos que a aba Fotos oferece
      S.ie.data_ate = v; S.ieSujo = true; S.ieMsg = '';
      S.ieAteRuim = !!(t.validity && t.validity.badInput);   // (Astra, v399) data incompleta no campo do aparelho: vem vazia, mas não é "um dia só"
      var h4 = !S.ieNova && document.querySelector('.sup-oa-ieb') ? document.querySelector('.sup-oa-h4') : null; if (h4) h4.textContent = 'Inspeção de ' + campoTxt(S.ie);
      var stA = document.querySelector('.sup-oa-ieb .sup-st'); if (stA) stA.textContent = 'Mudanças não salvas';
      var od2 = (S.ie.fotos || []).filter(function (f) { var df = diaFoto(f, S.ieOae); return df && !noCampo(df, S.ie); }).map(function (f) { return f.n; });
      if (od2.length) x.api.toast('As fotos das figuras ' + od2.join(', ') + ' ficam fora do período. Troque ou tire na aba Fotos.', 7000);
      if (S.iaba === 'fotos') { x.redesenha(); refoca('#oa-i-ate'); }
      return;
    }
    if (cam === 'data') {
      if (!S.ieNova) return; S.ie.data = v;
      var ateEl = document.getElementById('oa-i-ate'); if (ateEl) ateEl.min = v || '';   // (Astra, v399)
      var od = (S.ie.fotos || []).filter(function (f) { var df = diaFoto(f, S.ieOae); return df && !noCampo(df, S.ie); }).map(function (f) { return f.n; });
      if (od.length) x.api.toast('As fotos das figuras ' + od.join(', ') + ' são de outro dia. Troque ou tire na aba Fotos.', 7000);
      if (S.iaba === 'fotos' || S.iaba === 'danos') { S.ieSujo = true; x.redesenha(); refoca('#oa-i-data'); return; }   // v382: as NCs conhecidas dependem da data
    }
    else if (tp === 'p') poe(S.ie, cam, String(v).split(/\n/).map(function (z) { return z.trim(); }).filter(Boolean));
    else if (tp === 'nota') poe(S.ie, cam, v ? Number(v) : null);
    else poe(S.ie, cam, v);
    var mr = /^(danos|insuf)\.(\d+)\.familia$/.exec(cam);   // família trocada: a região antiga sai (volta a da família ao salvar)
    if (mr) {   // a região passa a ser a da família (a das notas, senão o palpite); a insuficiência mostra o campo já trocado
      var lr = (S.ie[mr[1]] || [])[Number(mr[2])], nr = (S.ie.notas || []).filter(function (q) { return q && q.familia === v && q.regiao; })[0];
      if (lr) lr.regiao = nr ? nr.regiao : regPalpite(v);
      if (mr[1] === 'insuf') { x.redesenha(); refoca('[data-oa="i:' + cam + '"]'); }
    }
    S.ieSujo = true; S.ieMsg = '';
    var st = document.querySelector('.sup-oa-ieb .sup-st'); if (st) st.textContent = 'Mudanças não salvas';
    if (/^notas\./.test(cam)) { var fe = document.querySelector('.sup-oa-fin'); if (fe) fe.outerHTML = finHtml(x, S.ie, false, true); }
    var mf = /^fotos\.(\d+)\.fid$/.exec(cam);
    if (mf) {   // a foto da Galeria trocou: o arquivo e o km passam a ser os dela (o da carga fica guardado em arquivo0)
      var fo = (S.ie.fotos || [])[Number(mf[1])], z = v ? (fotosDe(S.ieOae) || []).filter(function (q) { return q.id === v; })[0] : null;
      if (fo && fo.lugar && z && !window.confirm('A Fig. ' + fo.n + ' já está marcada no croqui (' + lugarTxt(fo.lugar) + '). Manter essa marcação para a foto nova? (Cancelar tira a marcação.)')) delete fo.lugar;
      if (fo && z) { if (!fo.site && fo.arquivo0 === undefined) { fo.arquivo0 = fo.arquivo || ''; fo.km0 = fo.km || ''; } fo.arquivo = (z.autor ? z.autor + ' · ' : '') + (z.nome || ''); fo.km = z.km != null ? nBr(z.km, 2) : ''; fo.data_foto = dLoc(z.em); }
      else if (fo && !v) {   // sem foto: a da carga volta ao que era; a trazida pelo site fica sem arquivo e sem km
        if (fo.arquivo0 !== undefined) { fo.arquivo = fo.arquivo0; fo.km = fo.km0 || ''; delete fo.arquivo0; delete fo.km0; }
        else if (fo.site) { fo.arquivo = ''; fo.km = ''; }
        delete fo.data_foto;
      }
      x.redesenha(); refoca('[data-oa="i:' + cam + '"]');
    }
  }
  function comecaIe(x, k, id) {
    if (S.cqp && S.cqp.id !== id) cqpPara();   // (Astra, v411, 5ª) editar outra inspeção cancela de vez o PDF em montagem
    if (S.ed) { x.api.toast('Salve ou cancele o cadastro da OAE antes.', 5000); return false; }
    if (S.ie) { if (S.ieOae === k && S.ieId === id && !S.ieNova) return true; x.api.toast('Salve ou cancele a outra inspeção antes.', 5000); return false; }
    var r = inspsDe(k).filter(function (z) { return z.id === id; })[0]; if (!r || !r.dados || r.dados.tipo === 'antiga') return false;
    S.ie = clone(r.dados); S.ieSig0 = sigDe(r.dados); S.ieOae = k; S.ieId = id; S.ieVer = r.versao || 0; S.ieNova = false; S.ieSujo = false; S.ieMsg = ''; S.ieAteRuim = false; S.ieOrfaOk = ''; ligaFids(k);
    S.ieNums0 = {}; (S.ie.fotos || []).forEach(function (f) { S.ieNums0[f.n] = 1; });
    S.ieFalta0 = faltasRef(S.ie);   // citações que já vinham sem foto no documento da equipe: toleradas
    S.ieBase = { dr: drSig(S.ie), p: paresSig(S.ie.pares) }; S.ieParesOk = '';   // v380: o resumo 7.0 fica a conferir quando os danos mudam e ele não
    S.ieSemLug = { id: id, d: semLugar(r.dados), d0: clone(r.dados) }; (S.ie.fotos || []).forEach(function (f) { if (f.fid != null) ligaBase(f.n, f.fid); });   // v422 (O15): mudou só o lugar das fotos? então salva só isso
    return true;
  }
  // o próximo número de figura: depois do maior que já existiu nesta inspeção (um número tirado não volta)
  // os números citados depois de "Fig."/"Figs."/"Figura", em lista com vírgula ou "e" ("Fig. 6, 7, 8 e 9")
  // o dia da foto da Galeria ligada à figura: o guardado na figura, senão o da Galeria (null = não deu para saber)
  // v399 (O8): a ida a campo pode durar mais de um dia (data até data_ate); as fotos valem no período
  function ateDe(s) { return s && /^\d{4}-\d{2}-\d{2}$/.test(s.data_ate || '') && s.data_ate > s.data ? s.data_ate : (s && s.data) || ''; }
  function diaReal(iso) { var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso || ''), t = m ? new Date(Date.UTC(+m[1], m[2] - 1, +m[3])) : null; return !!t && t.getUTCMonth() === m[2] - 1 && t.getUTCDate() === +m[3]; }
  function diaRot(z, s) { return ateDe(s) !== s.data ? dBr(dLoc(z.em)).slice(0, 5) + ' ' : ''; }   // (Astra, v399) período de vários dias: o dia vem antes da hora
  function noCampo(dia, s) { return !!dia && !!(s && s.data) && dia >= s.data && dia <= ateDe(s); }
  function campoTxt(s) { var a = ateDe(s); return a && a !== s.data ? dBr(s.data) + ' a ' + dBr(a) : dBr(s.data); }
  function diaFoto(f, k) { if (f.data_foto) return f.data_foto; var z = f.fid ? (fotosTodas(k) || []).filter(function (q) { return q.id === f.fid; })[0] : null; return z ? dLoc(z.em) : null; }
  function figsCitadas(t) {
    var out = [], tx = String(t || ''), re = /\b(?:FIG(?:URA)?S?\.?|FOTOS?)\s*(\d+(?:\s*(?:[,;\/]|\be\b|\ba\b|até|[-–—])\s*\d+)*)/gi, m;
    while ((m = re.exec(tx))) {
      // "FOTOS 4 e 7 do relatório de 28/08" (ou de inspeção/vistoria anterior) são de outro documento: não contam
      // de outro documento só quando ele vem identificado: com data ("do relatório de 28/08/2026") ou como anterior/passado
      if (/^\s*(?:(?:d[oae]s?\s+(?:relat[óo]rio|inspe[çc][ãa]o|vistoria|ficha)\b[^.;:()]{0,30}?(?:\d{1,2}\/\d{1,2}|\b(?:19|20)\d{2}\b|anterior|passad))|anterior)/i.test(tx.slice(re.lastIndex, re.lastIndex + 60))) continue;
      m[1].split(/\s*(?:[,;\/]|\be\b)\s*/i).forEach(function (it) {   // "9 a 13" = 9, 10, 11, 12, 13
        var ab = it.split(/\s*(?:\ba\b|até|[-–—])\s*/i).map(Number), i0 = ab[0], i1 = ab.length > 1 ? ab[ab.length - 1] : ab[0];
        if (!(i0 > 0) || !(i1 >= i0) || i1 - i0 > 60) i1 = i0;
        for (var n = i0; n <= i1; n++) if (n && out.indexOf(n) < 0) out.push(n);
      });
    }
    return out;
  }
  // a coluna Fig. ("20, 26", "9 a 13", "6;7") lida como uma enumeração depois de "Fig."
  // "9-13"/"9 – 13" = intervalo; "12 14" = lista; e todo número escrito na célula conta, mesmo num formato que a leitura não entenda
  function figsCol(t) {
    var c = String(t || '').replace(/^\s*FIG(?:URA)?S?\.?\s*/i, '').replace(/[;/]/g, ',').replace(/(\d)\s*[-–—]\s*(?=\d)/g, '$1 a ').replace(/(\d)\s+(?=\d)/g, '$1, ');
    var l = figsCitadas('Fig. ' + c);
    c.split(/[^0-9]+/).filter(Boolean).forEach(function (n) { n = Number(n); if (n && l.indexOf(n) < 0) l.push(n); });
    return l;
  }
  function figsDoDano(r) { var l = figsCitadas(r && r.localizacao); figsCol(r && r.fig).forEach(function (n) { if (l.indexOf(n) < 0) l.push(n); }); return l; }
  // onde a figura n é citada: danos e textos do laudo (resultados, avaliação, recomendações)
  var TXT_LAUDO = [['laudo', 'laudo'], ['resultados', 'resultados'], ['avaliacao', 'avaliação'], ['recomendacoes', 'recomendações'], ['laudo_esp', 'laudo especializado'], ['pares', 'resumo 7.0']];
  function txtLaudo(s, c) {
    var v = s && s[c];
    if (c === 'pares') return (Array.isArray(v) ? v : []).map(function (p) { return p ? (p.patologia || '') + '\n' + (p.intervencao || '') : ''; }).join('\n');   // v380
    return Array.isArray(v) ? v.join('\n') : String(v || '');
  }
  function ondeCita(s, nf) {
    var l = [], nd = (s.danos || []).filter(function (r) { return figsDoDano(r).indexOf(nf) >= 0; }).length;
    if (nd) l.push(nd + (nd === 1 ? ' dano' : ' danos'));
    TXT_LAUDO.forEach(function (c) { if (figsCitadas(txtLaudo(s, c[0])).indexOf(nf) >= 0) l.push(c[1]); });
    var ne = (s.evol || []).filter(function (e) { return e && e.ev && figsCol(e.fig).indexOf(nf) >= 0; }).length;   // v382
    if (ne) l.push(ne + (ne === 1 ? ' NC já conhecida' : ' NCs já conhecidas'));
    return l;
  }
  // as figuras citadas (danos e laudo) que não estão nas fotos da inspeção
  function faltasRef(s) {
    var nums = {}, out = {}; (s.fotos || []).forEach(function (f) { if (f) nums[f.n] = 1; });
    (s.danos || []).forEach(function (r) { figsDoDano(r).forEach(function (n) { if (!nums[n]) out[n] = 1; }); });
    TXT_LAUDO.forEach(function (c) { figsCitadas(txtLaudo(s, c[0])).forEach(function (n) { if (!nums[n]) out[n] = 1; }); });
    return out;
  }
  function proxFig(s) { return Math.max(Number(s && s.fig_max) || 0, ((s && s.fotos) || []).reduce(function (m, f) { return Math.max(m, Number(f.n) || 0); }, 0)) + 1; }
  function cqLugarVer(n) {
    var src = S.ie && S.ieId === S.cq.insp ? S.ie : ((inspsDe(S.vista).filter(function (z) { return z.id === S.cq.insp; })[0] || {}).dados || null);
    var f = src ? (src.fotos || []).filter(function (z) { return z.n === n; })[0] : null; if (!f) return null;
    var cd = cadDe(S.vista); return f.lugar || sugere(f.legenda, cd ? cd.dados : {});
  }
  function cqFoto(n) { return S.ie ? (S.ie.fotos || []).filter(function (f) { return f.n === n; })[0] || null : null; }
  // (Astra, v411, 5ª, achados 31 e 45) a foto escolhida vale para a inspeção E a versão em que foi escolhida (a tirada e criada de
  // novo com o mesmo id, ou mudada em outro aparelho, solta a escolha)
  function cqTag() { var C = S.cq, r = C.insp ? inspsDe(S.vista).filter(function (z) { return z.id === C.insp; })[0] : null; return C.insp + '|' + (S.ie && S.ieOae === S.vista && S.ieId === C.insp && !S.ieNova ? S.ieVer || 0 : r ? r.versao || 0 : 0); }
  // (7ª, achado 66) o cadastro desenhado (as partes e as sugestões dependem dele) e a versão da inspeção em cada botão "Ver no croqui"
  function cadTag() { var c = cadDe(S.vista); return c ? String(c.versao || 0) : '-1'; }
  function verTela(id) { if (S.ie && S.ieOae === S.vista && S.ieId === id && !S.ieNova) return S.ieVer || 0; var r = inspsDe(S.vista).filter(function (z) { return z.id === id; })[0]; return r ? r.versao || 0 : -1; }
  function cqVelho(b) {
    var c = b && b.closest ? b.closest('[data-cqtag]') : null, t = cqTag(), a = b && b.getAttribute ? b.getAttribute('data-s') : '';
    if (c && c.getAttribute('data-cqtag') !== t) return true;
    if (c && c.hasAttribute('data-cqcad') && c.getAttribute('data-cqcad') !== cadTag()) return true;
    return /^oa-cq-(gira|tira|conf)$/.test(a) && S.cq.selDe != null && S.cq.selDe !== t;
  }
  function cqPoe(x, n, kk, sp) {
    var k = S.vista, C = S.cq;
    if (C.sel === n && C.selDe != null && C.selDe !== cqTag()) { C.sel = null; C.recem = null; C.parte = null; return; }
    if (!kk && !sp) return;
    if (!x.api.pode() || !C.insp || !comecaIe(x, k, C.insp)) return;
    var f = cqFoto(n), pp = String(kk || '').split('|'), el = pp[0], vao = pp[1] ? Number(pp[1]) : null;
    var pt = (C.partes || []).filter(function (p) { return p.el === el && (p.vao || null) === vao; })[0];
    if (!f || (!pt && !sp)) return;
    // v416 (3A): com o ponto do toque, o número fica nele (lugar livre); pela lista "Onde" (sem toque), no meio da parte, como antes
    var lv = sp ? lugarLivre(C.partes || [], C.vista, sp[0], sp[1], C.esc || [16, 16], pt ? kk : null, f.lugar) : null;
    if (sp && !lv) return;
    f.lugar = lv || { vista: C.vista, el: el, vao: vao, x: pt.x, y: pt.y, ang: f.lugar && f.lugar.vista === C.vista && !semDir(f.lugar) ? Number(f.lugar.ang) || 0 : null };
    S.ieSujo = true; S.ieMsg = ''; C.sel = n; C.selDe = cqTag(); C.parte = null; C.recem = n;
  }
  function salvaInsp(x, k) {
    if (!S.ie || S.grav || S.ieOae !== k) return;
    var d = clone(S.ie), o = acha(x, k), msg = function (m) { S.ieMsg = m; var e = document.querySelector('.sup-oa-ieb .sup-st'); if (e) e.textContent = m; };
    // v422 (O15): só o lugar e a direção das fotos mudaram (marcações do croqui): grava só isso, sem as regras dos danos e sem refazer a nota.
    // Na inspeção da carga (família ou região faltando, citação sem foto) as marcações não ficam mais presas; qualquer outra mudança passa por tudo
    var ateEl0 = document.getElementById('oa-i-ate');
    if (!S.ieNova && S.ieSemLug && S.ieSemLug.id === S.ieId && !S.ieAteRuim && !(ateEl0 && ateEl0.validity && ateEl0.validity.badInput)
      && inspsDe(k).some(function (z) { return z.id === S.ieId && (z.versao || 0) === (S.ieVer || 0); }) && estavel(semLugar(S.ie)) === estavel(S.ieSemLug.d)) {
      // (revisão da v422) nada mudou: sai da edição sem gravar uma versão nova
      if (!S.ieSujo && !lugMudou(S.ie, S.ieSemLug.d0)) { ieSai(); x.api.toast('Nada mudou na inspeção: nada foi gravado.', 4000); x.redesenha(); return; }
      gravaInsp(x, k, S.ieId, d, false, o, true); return;
    }
    if (!/^\d{4}-\d{2}-\d{2}$/.test(d.data || '')) return msg('Escolha a data da ida a campo.');
    if (d.data_ate === d.data) d.data_ate = '';   // v399 (O8): "Até" igual ao dia = um dia só
    if (!diaReal(d.data)) return msg('Confira a data da ida a campo.');
    var ateEl = document.getElementById('oa-i-ate');   // a data pela metade no campo do aparelho não chega a avisar o site: confere o campo também
    if (S.ieAteRuim || (ateEl && ateEl.validity && ateEl.validity.badInput) || (d.data_ate && !diaReal(d.data_ate))) return msg('Confira a data do "Até".');
    if (d.data_ate && d.data_ate < d.data) return msg('O "Até" é antes da data da ida a campo.');
    if (d.data_ate && (Date.parse(d.data_ate + 'T00:00:00Z') - Date.parse(d.data + 'T00:00:00Z')) / 864e5 > 14) return msg('A ida a campo passa de 15 dias: confira o "Até" (ou faça duas inspeções).');
    if (!d.data_ate) delete d.data_ate;
    if (!S.ieNova && !inspsDe(k).some(function (z) { return z.id === S.ieId; })) {   // tirada por outra pessoa: vira nova, mas só depois de a pessoa ver o aviso
      if (S.ieOrfaOk !== S.ieId) { S.ieOrfaOk = S.ieId; S.aba = 'insp'; S.ieMsg = 'Esta inspeção foi tirada por outra pessoa. Confira e toque em "Salvar como nova" para gravar o rascunho como uma inspeção nova.'; x.redesenha(); return; }
      S.ieNova = true; S.ieVer = 0;
    }
    var id = S.ieNova ? idLivre(k, d.data) : S.ieId; if (!id) return msg('Já há inspeções demais nesse dia.');
    var tem = function (r, cs) { return r && cs.some(function (c) { return String(r[c] == null ? '' : r[c]).trim(); }); };
    d.notas = (d.notas || []).filter(function (r) { return tem(r, ['familia', 'nota']); });
    var semNome = d.notas.filter(function (r) { return !String(r.familia || '').trim(); }).length;
    if (semNome) return msg('Escreva o nome da família nas ' + semNome + ' linha(s) de nota sem família (ou tire a linha).');
    d.danos = (d.danos || []).filter(function (r) { return tem(r, ['familia', 'individuais', 'dano', 'quant', 'localizacao', 'ec', 'fig']); });
    d.insuf = (d.insuf || []).filter(function (r) { return tem(r, ['familia', 'individuais', 'insuficiencia', 'causa']); });
    d.pares = (d.pares || []).filter(function (r) { return tem(r, ['patologia', 'intervencao']); });   // v380
    if (!d.pares.length) { delete d.pares; delete d.pares_conferir; }
    if (d.nota_sge === '' || d.nota_sge == null || isNaN(d.nota_sge)) delete d.nota_sge;
    if (!String(d.laudo_esp || '').trim()) delete d.laudo_esp;
    d.fotos = (d.fotos || []).filter(Boolean);
    // v382: só as NCs conhecidas com resposta, como estavam no dia (a observação e as figuras só quando escritas)
    d.evol = (Array.isArray(d.evol) ? d.evol : []).filter(function (e) { return e && e.id && EV.some(function (v) { return v[0] === e.ev; }) && evVale(e, d.data); }).map(function (e) {
      var z = { id: e.id, nid: e.nid || '', key: e.key, nome: e.nome || '', desde: e.desde || '', st: e.st || '', elem: e.elem || [], oque: e.oque || '', fotos: e.fotos || [], ev: e.ev };
      if (e.orig) z.orig = e.orig;
      if (String(e.obs || '').trim()) z.obs = String(e.obs).replace(/\s+/g, ' ').trim();
      if (String(e.fig || '').trim()) z.fig = String(e.fig).trim();
      return z;
    });
    if (!d.evol.length) delete d.evol;
    var semFam = d.danos.filter(function (r) { return !String(r.familia || '').trim(); }).length + d.insuf.filter(function (r) { return !String(r.familia || '').trim(); }).length;
    if (semFam) return msg('Escolha a família nas ' + semFam + ' linha(s) de dano ou insuficiência sem família (ou tire a linha).');
    var regDe = {}; d.notas.forEach(function (r) { if (r.familia && r.regiao && !regDe[r.familia]) regDe[r.familia] = r.regiao; });
    var semReg = {};
    // a região: a da família nas notas; senão a que a linha já tinha (some quando a família é trocada no editor); senão o palpite pelo nome
    d.danos.forEach(function (r) { r.regiao = regDe[r.familia] || r.regiao || regPalpite(r.familia); if (!r.regiao) semReg[r.familia] = 1; });
    d.insuf.forEach(function (r) { r.regiao = r.regiao || regDe[r.familia] || regPalpite(r.familia); if (!r.regiao) semReg[r.familia] = 1; });   // a insuficiência tem o campo Região: vale o que está nele
    if (Object.keys(semReg).length) return msg('Escolha a região (aba Notas) da família: ' + Object.keys(semReg).join(', ') + '. Os danos e as insuficiências usam a região dela.');
    // toda figura citada (coluna Fig. e localização dos danos, laudo, resultados, avaliação, recomendações) precisa estar nas fotos;
    // a exceção são as citações que já vinham sem foto no documento da equipe quando a edição começou (S.ieFalta0)
    var nums = {}; d.fotos.forEach(function (f) { nums[f.n] = 1; });
    var tol = S.ieFalta0 || {}, falta = [];
    d.danos.forEach(function (r) {
      figsCol(r.fig).forEach(function (n) { if (!nums[n] && !tol[n] && falta.indexOf(n) < 0) falta.push(n); });
      figsCitadas(r.localizacao).forEach(function (n) { if (!nums[n] && !tol[n] && falta.indexOf(n) < 0) falta.push(n); });
    });
    TXT_LAUDO.forEach(function (c) { figsCitadas(txtLaudo(d, c[0])).forEach(function (n) { if (!nums[n] && !tol[n] && falta.indexOf(n) < 0) falta.push(n); }); });
    (d.evol || []).forEach(function (e) { figsCol(e.fig).forEach(function (n) { if (!nums[n] && falta.indexOf(n) < 0) falta.push(n); }); });   // v382: sem a tolerância das citações antigas
    if (falta.length) return msg('A inspeção cita figuras que não estão nas fotos dela: Fig. ' + falta.sort(function (a, b) { return a - b; }).join(', ') + '. Acrescente a foto na aba Fotos ou acerte a coluna "Fig.", a localização dos danos, o laudo, o resumo 7.0 e as NCs já conhecidas.');
    var vazias = d.fotos.filter(function (f) { return f.site && !f.fid; }).map(function (f) { return f.n; });
    if (vazias.length) return msg('A' + (vazias.length > 1 ? 's figuras ' : ' Fig. ') + vazias.join(', ') + (vazias.length > 1 ? ' estão' : ' está') + ' sem foto: escolha uma foto da Galeria ou tire a figura (aba Fotos).');
    // 17: foto trazida pela Galeria que é de outro dia
    var outroDia = [], semDia = [];
    d.fotos.forEach(function (f) { if (!f.fid || (!f.site && !f.data_foto)) return; var df = diaFoto(f, k);   /* (Astra, v399) também a figura antiga ligada à mão a uma foto da Galeria */ if (!df) semDia.push(f.n); else if (!noCampo(df, d)) outroDia.push(f.n); });
    if ((outroDia.length || semDia.length) && !window.confirm((outroDia.length ? 'As fotos da Galeria das figuras ' + outroDia.join(', ') + ' não são de ' + campoTxt(d) + ' (a ida a campo). ' : '') + (semDia.length ? 'Não deu para conferir o dia das fotos das figuras ' + semDia.join(', ') + '. ' : '') + 'Salvar mesmo assim?')) return msg('Confira as fotos das figuras ' + outroDia.concat(semDia).join(', ') + ' (outro dia ou dia não conferido).');
    if (d.pares && S.ieParesOk && paresSig(d.pares) === S.ieBase.p) {   // "Resumo conferido": vale para os danos e as recomendações daquele momento
      if (drSig(d) === S.ieParesOk) delete d.pares_conferir; else d.pares_conferir = true;
    }
    else if (d.pares && S.ieBase && !S.ieNova) {   // v380: resumo 7.0 mexido = conferido; danos ou recomendações mudados com o resumo parado = a conferir
      if (paresSig(d.pares) !== S.ieBase.p) delete d.pares_conferir;
      else if (drSig(d) !== S.ieBase.dr) d.pares_conferir = true;
    }
    d.fig_max = Math.max(Number(d.fig_max) || 0, d.fotos.reduce(function (m, f) { return Math.max(m, f.n); }, 0));
    d.nota_final = notaFinal(d.notas);
    d.resumo = { data: d.data, tipo: 'rotineira', nota: d.nota_final, nfotos: d.fotos.length };
    if (S.ieNova && S.ieTent && S.ieTent.oae === k) {   // (7ª, achado 65) a criação anterior ficou sem resposta: confere antes de criar de novo
      if (!fotoCompleta(k)) { carregaOae(x, k, true); return msg('Conferindo no banco se a inspeção de antes ficou salva. Toque em Salvar de novo em instantes.'); }
      // (8ª) a que está no banco só é a desta tela se for igual à que foi mandada (te.sig); outra pessoa pode ter mudado ou criado a do mesmo dia
      var te = S.ieTent, rt = inspsDe(k).filter(function (z) { return z.id === te.id; })[0];
      if (rt && estavel(rt.dados) !== te.sig) return msg('A inspeção de ' + dBr(te.data) + ' que está no banco é diferente da que você mandou: outra pessoa mudou ou criou essa inspeção. Nada foi gravado por cima, e o que está na tela continua com você: copie o que precisar, cancele e abra a que está no banco.');
      if (rt && te.data !== d.data) return msg('A inspeção de ' + dBr(te.data) + ' ficou salva no banco (a confirmação tinha se perdido). Cancele e abra essa inspeção para mudar a data.');
      if (rt && te.sig === estavel(d)) { var dt = rt.id; ieSai(); S.aba = 'insp'; S.insp = dt; x.api.toast('A inspeção de ' + dBr(d.data) + ' já estava salva (o banco não tinha confirmado).', 6000); x.redesenha(); return; }
      if (rt) { S.ieNova = false; S.ieId = rt.id; S.ieVer = rt.versao || 0; S.ieSig0 = sigDe(rt.dados); S.ieTent = null; id = rt.id; }   // salva como mudança da que já foi criada, nunca como uma segunda
      else if (te.data === d.data) id = te.id;   // não ficou salva: tenta de novo com o mesmo id (com a data trocada vale o id da data nova)
    }
    gravaInsp(x, k, id, d, S.ieNova, o, false);
  }
  function gravaInsp(x, k, id, d, nova, o, soLug) {
    var se = S.ses, croq = S.aba === 'croqui' || soLug;
    S.grav = true; S.ieMsg = ''; x.redesenha();
    x.api.oaeGravar(k, id, d, nova ? 0 : (S.ieVer || 0), nova ? 'inspeção nova pelo site' : croq ? 'fotos marcadas no croqui' : 'inspeção editada pelo site').then(function (r) {
      if (se !== S.ses) return;
      var vNova = r && r.versao ? r.versao : (nova ? 1 : (S.ieVer || 0) + 1);
      if (S.cq.selDe === id + '|' + (S.ieVer || 0)) S.cq.selDe = id + '|' + vNova;   // a foto escolhida continua escolhida depois de salvar aqui
      gravouRow(x, k, id, { oae: k, id: id, dados: d, versao: vNova, em: new Date().toISOString(), por: x.api.nome() }, r);
      ieSai(); x.histLimpa('sup_oae', k + '|' + id);
      if (!croq) { S.aba = 'insp'; S.insp = id; }
      x.api.toast((croq ? 'Marcações do croqui salvas' : nova ? 'Inspeção de ' + dBr(d.data) + ' criada' : 'Inspeção salva') + (o ? ' · ' + o.nome : '') + '.', 4000); carregaLista(x, true);
    }, function (e) {
      if (se !== S.ses) return;
      var cf = /conflito/.test(e && e.message || ''), nc = incerto(e);
      S.ieMsg = nc ? 'O banco não confirmou o salvamento (' + x.erroOae(e) + '): a OAE foi relida. Confira se ficou salvo; o que está na tela continua com você.' :
        'Não deu para salvar (' + x.erroOae(e) + ').' + (cf ? ' O que está na tela continua com você: copie o que precisar, cancele e edite de novo sobre o que a outra pessoa salvou.' : '');
      if (nc && nova && S.ie) S.ieTent = { oae: k, id: id, data: d.data, sig: estavel(d) };   // (7ª, 65) o próximo Salvar confere esta antes de criar
      if (nc || cf) { emDuvida(x, k); carregaLista(x, true); }   // (7ª, 62) resultado desconhecido ou conflito: a fotografia não serve até a releitura
      x.api.toast(S.ieMsg, 9000);
    }).then(function () { if (se === S.ses) { S.grav = false; x.redesenha(); } });
  }
  function apagaInsp(x, k, id, vTela) {
    var r = inspsDe(k).filter(function (z) { return z.id === id; })[0];
    if (!r || (r.dados && r.dados.tipo === 'antiga') || !x.api.oaeApaga || !x.api.oaeApaga() || S.grav || S.ed || S.ie) return;   // v388 (N09)
    // (Astra, v411, 5ª, achado 46) tira a versão que a tela mostrou; se o cache já tem outra, a tela é atualizada e nada sai
    if (vTela != null && (r.versao || 0) !== vTela) { x.api.toast('Esta inspeção mudou em outro aparelho: a tela foi atualizada. Confira antes de tirar.', 7000); x.redesenha(); return; }
    if (!window.confirm('Tirar a inspeção de ' + dBr(r.dados && r.dados.data) + '? O conteúdo fica no histórico da OAE.')) return;
    var se = S.ses; S.grav = true; x.redesenha();
    x.api.oaeApagar(k, id, r.versao).then(function (rr) {
      if (id === 'cad' && x.api.oaeElLimpa) x.api.oaeElLimpa(k);
      if (se !== S.ses) return;
      gravouRow(x, k, id, null, rr);
      S.insp = ''; x.api.toast(rr && rr.ja ? 'Esta inspeção já tinha saído do banco: a OAE foi relida.' : 'Inspeção tirada (fica no histórico).', 5000); carregaLista(x, true);
    }, function (e) {
      if (se !== S.ses) return;
      if (incerto(e)) { x.api.toast('O banco não confirmou (' + x.erroOae(e) + '): a OAE foi relida. Confira se a inspeção saiu.', 9000); emDuvida(x, k); carregaLista(x, true); return; }   // (7ª, 62)
      x.api.toast('Não deu para tirar (' + x.erroOae(e) + ').', 8000); if (/conflito/.test(e && e.message || '')) emDuvida(x, k);
    })
      .then(function () { if (se === S.ses) { S.grav = false; x.redesenha(); } });
  }
  function salva(x, k) {
    if (!S.ed || S.grav || S.edOae !== k) return;
    var d = clone(S.ed), o = acha(x, k), bad = [];
    IDENT.concat(CROQ).forEach(function (f) { if (S.edBad && S.edBad[f[0]] !== undefined) bad.push(f[1]); });
    if (bad.length) { S.edMsg = 'Escreva só o número (sem sinal; linhas, pilares e longarinas sem vírgula) em: ' + bad.join(', ') + '.'; var st0 = document.querySelector('.sup-oa-edb .sup-st'); if (st0) st0.textContent = S.edMsg; return; }
    ['c1', 'c2'].forEach(function (p) { var c = d.croqui && d.croqui[p]; if (c && !String(c[0] || '').trim() && !String(c[1] || '').trim()) d.croqui[p] = null; });
    d.tramos = (d.tramos || []).filter(function (r) { return r && TRAMO.some(function (c) { return String(r[c[0]] || '').trim(); }); });
    d.elementos = (d.elementos || []).filter(function (r) { return r && ELEM.some(function (c) { return String(r[c[0]] || '').trim(); }); });
    d.resumo = resumoCad(o, d);
    var se = S.ses; S.grav = true; S.edMsg = ''; x.redesenha();
    x.api.oaeGravar(k, 'cad', d, S.edVer || 0).then(function (r) {
      if (x.api.oaeElLimpa) x.api.oaeElLimpa(k);   // v381: o "Onde" das NCs passa a usar o cadastro novo
      if (se !== S.ses) return;
      // o que foi gravado já vale na tela (sem esperar a releitura)
      gravouRow(x, k, 'cad', { oae: k, id: 'cad', dados: d, versao: r && r.versao ? r.versao : (S.edVer || 0) + 1, em: new Date().toISOString(), por: x.api.nome() }, r);
      S.ed = null; S.edOae = ''; S.edSujo = false; S.edBad = {}; S.edMsg = ''; x.histLimpa('sup_oae', k + '|cad');
      x.api.toast('Cadastro de ' + (o ? o.nome : k) + ' salvo.', 4000); carregaLista(x, true);
    }, function (e) {
      if (se !== S.ses) return;
      var cf = /conflito/.test(e && e.message || ''), nc = incerto(e);
      S.edMsg = nc ? 'O banco não confirmou o salvamento (' + x.erroOae(e) + '): a OAE foi relida. Confira se ficou salvo; o que está na tela continua com você.' :
        'Não deu para salvar (' + x.erroOae(e) + ').' + (cf ? ' O que está na tela continua com você: copie o que precisar, cancele e edite de novo sobre o que a outra pessoa salvou.' : '');
      if (nc || cf) { emDuvida(x, k); carregaLista(x, true); }   // (7ª, 62)
      x.api.toast(S.edMsg, 9000);
    })
      .then(function () { if (se === S.ses) { S.grav = false; x.redesenha(); } });
  }

  // v410 (3ª revisão): depois de "Próxima foto" ou "Cancelar", o foco vai para uma miniatura que se vê (a seguinte à que estava
  // escolhida, se estiver à vista), senão para a lista ao lado, senão para o tamanho
  function focoFaixa(n0, mesma) {   // mesma (v411, "Marcar agora"): o foco vai para a própria foto, não para a seguinte
    var ti = [].filter.call(document.querySelectorAll('.sup-pg .sup-oa-tira'), function (z) { return z.getClientRects().length; })[0], alvo = null;
    if (ti) {
      var tr = ti.getBoundingClientRect(), l = [].slice.call(ti.querySelectorAll('.sup-oa-tb')), ve = function (z) { var q = z.getBoundingClientRect(); return q.left >= tr.left - 1 && q.right <= tr.right + 1; };
      var i = l.map(function (z) { return Number(z.getAttribute('data-v')); }).indexOf(n0), nx = i >= 0 ? (mesma ? l[i] : l[i + 1] || l[i]) : null;
      if (mesma && nx && !ve(nx)) { ti.scrollLeft += nx.getBoundingClientRect().left - tr.left - 12; }
      alvo = nx && ve(nx) ? nx : l.filter(ve)[0] || null;
    }
    if (!alvo) { var fl = [].filter.call(document.querySelectorAll('.sup-pg .sup-oa-fl [data-s="oa-cq-sel"]'), function (z) { return z.getClientRects().length; }), j = fl.map(function (z) { return Number(z.getAttribute('data-v')); }).indexOf(n0); alvo = j >= 0 ? (mesma ? fl[j] : fl[j + 1] || fl[j]) : null; }
    if (!alvo) alvo = [].filter.call(document.querySelectorAll('.sup-pg [data-s="oa-cq-zoom"]:not([disabled])'), function (z) { return z.getClientRects().length; })[0] || null;
    if (alvo) {
      alvo.focus({ preventScroll: true });
      // v410 (4ª revisão): se o destino está acima ou abaixo do que se vê (a faixa ficou para trás), a página rola só o necessário
      var aq = alvo.getBoundingClientRect(), pg = alvo.closest('.sup-pg'), pr = pg ? pg.getBoundingClientRect() : { top: 0, bottom: window.innerHeight };
      var ch = alvo.closest('.sup-oa-cheia'), cr = ch ? ch.getBoundingClientRect() : null, t0 = Math.max(0, pr.top, cr ? cr.top : 0), b0 = Math.min(window.innerHeight, pr.bottom, cr ? cr.bottom : Infinity);
      if (aq.top < t0 || aq.bottom > b0) alvo.scrollIntoView({ block: 'nearest', inline: 'nearest' });
    }
  }
  function refoca(sel, zona) {
    var a = document.activeElement; if (a && a !== document.body && a.isConnected && !a.hasAttribute('data-foco-auto')) return;   // v410 (3ª revisão): o destino de reserva do redesenho não conta
    // v410 (Astra): o botão à vista e, havendo o mesmo botão em dois lugares (a faixa sob o croqui e o painel), o do lugar tocado
    var l = []; try { l = [].filter.call(document.querySelectorAll(sel), function (z) { return z.getClientRects().length; }); } catch (e) { l = []; }
    var n = (zona && l.filter(function (z) { return z.closest(zona); })[0]) || l[0];
    if (n && n.focus) n.focus({ preventScroll: true });
    var ch = document.querySelector('.sup-pg .sup-oa-cheia');   // na tela cheia o foco não fica fora dela
    if (ch && !ch.contains(document.activeElement)) { var fb = ch.querySelector('.sup-oa-tb[aria-pressed="true"]') || ch.querySelector('[data-esc-fecha]'); if (fb) fb.focus({ preventScroll: true }); }
  }
  // ---------------- v379 (Sup 47 e Sup 49, etapa 4): o relatório da inspeção em Word (modelo do que a equipe envia) e a ficha dos
  // Anexos A e B em Excel. Os arquivos que montam (planilha.js, sup-oae-logos.js e sup-oae-rel.js) só carregam quando alguém pede.
  var JS_P = {};
  function carregaJs(glob) {
    if (window[glob]) return Promise.resolve();
    if (JS_P[glob]) return JS_P[glob];
    JS_P[glob] = new Promise(function (ok, no) {
      var sc = document.createElement('script');
      sc.onload = function () { if (window[glob]) ok(); else { JS_P[glob] = null; sc.remove(); no(new Error('arquivo incompleto')); } };
      sc.onerror = function () { JS_P[glob] = null; sc.remove(); no(new Error('sem sinal para carregar o montador do relatório')); };
      if (glob === 'Planilha') sc.src = 'planilha.js'; else if (glob === 'SUP_OAE_LOGOS') sc.src = 'sup-oae-logos.js'; else if (glob === 'SUP_OAE_NORMA') sc.src = 'sup-oae-norma.js'; else if (glob === 'SupMapa') sc.src = 'sup-mapa.js'; else if (glob === 'SupDocxPdf') sc.src = 'sup-docx-pdf.js'; else sc.src = 'sup-oae-rel.js';
      document.head.appendChild(sc);
    });
    return JS_P[glob];
  }
  // o croqui (SVG do site) em PNG, com fundo branco; qualquer falha rejeita (o botão não fica preso em "Desenhando")
  function svgPng(svg, larg) {
    return new Promise(function (ok, no) {
      var im = new Image(), vb = /viewBox="0 0 ([\d.]+) ([\d.]+)"/.exec(svg), w0 = vb ? Number(vb[1]) : 860, h0 = vb ? Number(vb[2]) : 520, H = Math.round(larg * h0 / w0);
      im.onload = function () {
        try {
          var cv = document.createElement('canvas'); cv.width = larg; cv.height = H;
          var g = cv.getContext('2d'); if (!g) throw new Error('o aparelho não desenhou o croqui (sem memória)');
          g.fillStyle = '#fff'; g.fillRect(0, 0, larg, H); g.drawImage(im, 0, 0, larg, H);
          cv.toBlob(function (b) {
            cv.width = cv.height = 0;
            if (!b) { no(new Error('o croqui não virou imagem')); return; }
            b.arrayBuffer().then(function (ab) { ok({ bytes: new Uint8Array(ab), w: larg, h: H, tipo: 'png' }); }, no);
          }, 'image/png');
        } catch (e) { no(e); }
      };
      im.onerror = function () { no(new Error('o croqui não virou imagem')); };
      im.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
    });
  }
  // a foto inteira da Galeria, de pé como foi tirada, reduzida a 1280 px (como o gerador da equipe) em JPEG.
  // v426 (O20): no celular, 800 px (o Word com dezenas de fotos inteiras pode faltar memória no iPhone); o aviso sai ao montar
  // (revisão) o iPad conta sempre (a memória é a do Safari, não a da tela); o tamanho é decidido uma vez por montagem
  function celAparelho() { return /iPhone|iPod|iPad|Android/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1); }
  var ladoMont = 1280;
  function fotoLado() { return ladoMont; }
  function avisoCel(x, tipo) {
    ladoMont = celAparelho() ? 800 : 1280;
    if (tipo !== 'xlsx' && ladoMont < 1280) x.api.toast('Neste aparelho, as fotos do ' + (tipo === 'pdf' ? 'PDF' : 'Word') + ' saem menores (800 px) para não faltar memória. Para a versão que vai ao SEI, monte no computador.', 9000);
  }
  function fotoJpg(blob) {
    if (typeof createImageBitmap !== 'function') return Promise.reject(new Error('este aparelho não abre a foto'));
    return createImageBitmap(blob, { imageOrientation: 'from-image' }).catch(function () { return createImageBitmap(blob); }).then(function (bm) {
      return new Promise(function (ok, no) {
        try {
          var k = Math.min(1, fotoLado() / Math.max(bm.width, bm.height)), W = Math.max(1, Math.round(bm.width * k)), H = Math.max(1, Math.round(bm.height * k));
          var cv = document.createElement('canvas'); cv.width = W; cv.height = H;
          var g = cv.getContext('2d'); if (!g) throw new Error('o aparelho não abriu a foto (sem memória)');
          g.drawImage(bm, 0, 0, W, H); if (bm.close) bm.close();
          cv.toBlob(function (b) {
            cv.width = cv.height = 0;
            if (!b) { no(new Error('a foto não abriu')); return; }
            b.arrayBuffer().then(function (ab) { ok({ bytes: new Uint8Array(ab), w: W, h: H, tipo: 'jpeg' }); }, no);
          }, 'image/jpeg', 0.85);
        } catch (e) { if (bm.close) bm.close(); no(e); }
      });
    }, function () { throw new Error('a foto não abre (arquivo corrompido)'); });
  }
  var MES3 = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];
  // o lugar da foto em palavras, para a lista e para embaixo da foto: "Pilar P13, vista inferior, olhando para Belo-Monte"
  function localTxt(o, cad, f) {
    var l = f.lugar || sugere(f.legenda, cad); if (!l) return { t: '', sug: false, l: null };
    var c = cad.croqui || {}, entre = l.vao && /^(VL-|Laje|Pista|Guarda)/.test(l.el) && geo(o, cad).ap >= 2 ? ' (entre VT-' + dois(l.vao) + ' e VT-' + dois(l.vao + 1) + ')' : '';
    var lug = lugarTxt(l, entre), olha = semDir(l) ? '' : olhaTxt(l, c);   // v411: as partes, para a relação do croqui em PDF
    return { t: lug + ', ' + vistaTxt(l.vista).toLowerCase() + (olha ? ', olhando ' + olha : ''), sug: !f.lugar, l: l, lug: lug, olha: olha };
  }
  // a nota da inspeção, uma regra só para o relatório inteiro; teto = as famílias estruturais têm 5 e a final ficou 4 (Anexo C, como a equipe)
  function notaRel(s) {
    var nf = s.nota_final != null && s.nota_final !== '' ? notaN(s.nota_final) : notaN((s.ficha || {}).nota);
    var est = (s.notas || []).filter(function (n) { return n && String(n.familia || '').trim() && !NAO_EST.test(n.familia) && notaN(n.nota); }).map(function (n) { return notaN(n.nota); });
    return { nf: nf, teto: nf === 4 && est.length > 0 && Math.min.apply(null, est) === 5 };
  }
  function relDados(x, o, k, s, cad) {
    var i = cad.ident || {}, m = medidas(o, cad), ano = String(s.data || '').slice(0, 4), rel = [], meses = {}, N = notaRel(s);
    s.nota_final = N.nf;
    oaes(x).forEach(function (o2) {
      if (o2.inc) return;   // v408 (O13): incompleta fora do quadro do relatório, também a própria
      var rs = resumoDe(o2.k), ult = rs.insp.filter(function (r) { return r.resumo && r.resumo.tipo !== 'antiga' && String(r.resumo.data || '').slice(0, 4) === ano; })[0];
      if (o2.k === k) ult = { resumo: { nota: N.nf, data: s.data } };
      if (!ult) return;
      var cr = rs.cad && rs.cad.resumo ? rs.cad.resumo : {}, mm = o2.k === k && m ? { ext: m.ext, larg: m.larg } : resMedidas(o2, rs.cad);
      var dt = String(ult.resumo.data || ''); if (dt.length >= 7) meses[dt.slice(0, 7)] = 1;
      rel.push({ nome: o2.k === k ? (i.nome || o2.nome) : o2.nome, sge: (o2.k === k ? i.sge : cr.sge) || o2.codigo, km: o2.km, ext: mm && mm.ext, larg: mm && mm.larg, nota: notaN(ult.resumo.nota), atual: o2.k === k });
    });
    var ms = Object.keys(meses).sort().map(function (z) { return MES3[Number(z.slice(5, 7)) - 1] + '/' + z.slice(0, 4); });
    // as dimensões pelos números de agora (o texto da carga pode ter ficado para trás depois de uma correção)
    var cE = pos(i.extCad) ? i.extCad : o.ext, cL = pos(i.largCad) ? i.largCad : o.larg;
    var dim = pos(i.ext) && pos(i.larg) ? 'Medidas em campo: comprimento ' + nBr(i.ext) + ' m; largura ' + nBr(i.larg) + ' m.' + (pos(cE) && pos(cL) ? ' Cadastro: ' + nBr(cE) + ' m x ' + nBr(cL) + ' m.' : '')
      : m ? 'Comprimento ' + nBr(m.ext) + ' m; largura ' + nBr(m.larg) + ' m (' + m.de + ').' : 'Não informado';
    // as figuras da coluna "Fig." do dano entram na localização (as que ela ainda não cita)
    s.danos = (s.danos || []).map(function (z) {
      if (!z) return z;
      var cit = figsCitadas(z.localizacao), mais = figsCol(z.fig).filter(function (n) { return cit.indexOf(n) < 0; }), y = clone(z);
      if (mais.length) y.localizacao = String(z.localizacao || '').replace(/\s+$/, '') + (String(z.localizacao || '').trim() ? ' ' : '') + '(Fig. ' + (mais.length > 1 ? mais.slice(0, -1).join(', ') + ' e ' + mais[mais.length - 1] : mais[0]) + ')';
      y.figs = figsDoDano(z).join(', ');
      return y;
    });
    var fotos = (s.fotos || []).slice().sort(function (a, b) { return a.n - b.n; }).map(function (f) {
      var lt = localTxt(o, cad, f), lp = legPartes(f.legenda);
      return { n: f.n, legenda: f.legenda || 'Fig. ' + f.n, km: f.km || '', arquivo: f.arquivo || '', local: lt.t, sug: lt.sug, lugar: lt.l, mostra: (lp.cat ? lp.cat + ' – ' : '') + lp.tx, f: f };
    });
    return { oae: { nome: i.nome || o.nome, km: o.km != null ? o.km : i.km, sge: i.sge || o.codigo, municipio: i.municipio || o.municipio, snv: i.snv || o.snv, versaoSnv: i.versaoSnv || '', lat: i.lat, lon: i.lon },
      data: dBr(s.data), hoje: new Date(), s: s, cad: cad, nota: N.nf, teto: N.teto, dimTxt: dim, comp: m && m.ext, larg: m && m.larg, dimDe: m && m.de, rel: rel,
      campanha: ano + (ms.length ? ' (vistorias de ' + (ms.length > 1 ? ms.slice(0, -1).join(', ') + ' e ' + ms[ms.length - 1] : ms[0]) + ')' : ''), croquis: [], fotos: fotos };
  }
  // a foto da Galeria de cada figura, pela lista inteira desta OAE (com as apagadas, que contam na ordem dos nomes repetidos),
  // tirada antes de começar: não depende da OAE que está aberta na tela
  function fidRel(f, todas) {
    if (f.fid !== undefined && f.fid !== null) { if (!f.fid) return null; var z = todas.filter(function (q) { return q.id === f.fid; })[0]; return z && z.del ? null : f.fid; }
    return fidAuto(f, todas);
  }
  // os croquis (uma figura por vista com foto) e, por foto, o croqui pequeno e a foto da Galeria
  function relImagens(x, o, k, R, msg, vale) {
    var cad = R.cad, pins = R.fotos.filter(function (f) { return f.lugar && !f.sug; }).map(function (f) { return { n: f.n, lugar: f.lugar }; }), fila = Promise.resolve();   // v388 (N10): só o lugar confirmado
    VISTAS.forEach(function (v) {
      var pv = pins.filter(function (p) { return p.lugar.vista === v[0]; }); if (!pv.length) return;
      fila = fila.then(function () { if (!vale()) throw new Error('parado'); msg('Desenhando o croqui: ' + v[1].toLowerCase() + '…'); return svgPng(croquiSvg(x, o, cad, false, { vista: v[0], pins: pv, k: 1.5, exporta: true, insp: { data: R.s.data, tipo: R.s.tipo } }), 1720); })
        .then(function (img) { R.croquis.push({ titulo: 'Croqui com as fotos · ' + v[1], img: img }); });
    });
    R.fotos.forEach(function (f) {
      if (!f.lugar || f.sug) return;   // v388 (N10)
      fila = fila.then(function () { if (!vale()) throw new Error('parado'); return svgPng(croquiSvg(x, o, cad, false, { vista: f.lugar.vista, pins: [{ n: f.n, lugar: f.lugar }], sel: f.n, k: 2.6, exporta: true, insp: { data: R.s.data, tipo: R.s.tipo } }), 900); }).then(function (img) { f.mini = img; });
    });
    return fila.then(function () {
      if (!vale()) throw new Error('parado');
      msg('Lendo as fotos da Galeria…');
      return x.api.oaeFotos ? x.api.oaeFotos(o.cid, o.pid) : null;
    }).then(function (arr) {
      var todas = Array.isArray(arr) ? arr.slice() : [], n = 0, tot = R.fotos.length;
      R.fotos.forEach(function (f) { f.id = fidRel(f.f, todas); });
      // v380: três fotos de cada vez; a que falha tenta de novo uma vez (a falha passageira do Drive)
      var fila2 = R.fotos.slice(), uma = function (f) {
        if (!f.id) { f.erro = arr == null ? 'sem acesso às fotos da equipe' : 'sem a foto na Galeria'; return Promise.resolve(); }
        if (!x.api.oaeFotoArquivo) { f.erro = 'esta versão não baixa a foto'; return Promise.resolve(); }
        var pega = function () { return x.api.oaeFotoArquivo(f.id).then(fotoJpg); };
        return pega().catch(function () { if (!vale()) throw new Error('parado'); return new Promise(function (ok) { setTimeout(ok, 1500); }).then(function () { if (!vale()) throw new Error('parado'); return pega(); }); })
          .then(function (img) { f.img = img; }, function (e) { if (e && e.message === 'parado') throw e; f.erro = x.erroTxt(e); });
      };
      var vez = function () {
        var f = fila2.shift(); if (!f) return Promise.resolve();
        if (!vale()) return Promise.reject(new Error('parado'));
        return uma(f).then(function () { n++; msg('Baixando as fotos: ' + n + ' de ' + tot + '…'); return vez(); });
      };
      if (tot) msg('Baixando as fotos: 0 de ' + tot + '…');
      return Promise.all(ladoMont < 1280 ? [vez()] : [vez(), vez(), vez()]);   // v426 (revisão): no celular, uma foto por vez (menos memória)
    });
  }
  // v428 (F6): o PDF direto no site: as partes do mesmo .docx desenhadas pelo sup-docx-pdf.js (com o jsPDF), sem passar pelo Word
  // (Neon) o erro do carregador (com o endereço do CDN) não chega à tela: sem sinal, a mensagem é clara; o svg2pdf (que vem depois
  // do jsPDF) não é usado aqui, então a falha só dele não impede o PDF
  function pdfCarrega(x) {
    var semSinal = function () { return new Error('sem sinal para carregar o gerador de PDF: confira a internet e toque de novo'); };
    return Promise.resolve().then(function () { return x.api.libsPdf ? x.api.libsPdf() : null; }).catch(function () { return null; })
      .then(function () { if (!(window.jspdf && window.jspdf.jsPDF)) throw semSinal(); return carregaJs('SupDocxPdf').catch(function () { throw semSinal(); }); });
  }
  function pdfDe(res, titulo, msg, vale) {
    msg('Montando o PDF…');
    var partes = res.partes; res.partes = null;   // v428 (Neon): as partes passam para o desenho, que solta cada imagem depois de pô-la no PDF
    return window.SupDocxPdf.pdf(partes, { titulo: titulo, msg: msg, vale: vale, solta: true }).then(function (r) { return { blob: r.blob, paginas: r.paginas, avisos: res.avisos }; });
  }
  // v428 (Neon): depois que o relatório virou partes, as imagens estão nelas: o relatório solta as suas (fotos, miniaturas do
  // croqui e croquis) para o celular não guardar duas vezes. A foto que havia fica marcada com true (as contas da mensagem seguem certas)
  function soltaImgs(R) {
    (R.fotos || []).forEach(function (f) { if (f.img) f.img = true; if (f.mini) f.mini = true; });
    (R.croquis || []).forEach(function (c) { if (c.img) c.img = true; });
  }
  function relNome(R, ext) { return ('RELATÓRIO_INSPEÇÃO_NORMA_010-2024_' + String(R.oae.nome).toUpperCase().replace(/^PONTE SOBRE O /, 'PONTE ') + ' (' + R.data.replace(/\//g, '-') + ', site).' + ext).replace(/[\/\\:*?"<>|\u0000-\u001F]/g, '-'); }
  function estavel(v) { return JSON.stringify(v, function (k, x) { return x && typeof x === 'object' && !Array.isArray(x) ? Object.keys(x).sort().reduce(function (o, q) { o[q] = x[q]; return o; }, {}) : x; }); }   // v393: o conteúdo sem depender da ordem das chaves
  function relMonta(x, k, id, tipo) {
    if ((S.rel && S.rel.ocupado) || (S.vol && S.vol.ocupado) || S.ed || S.ie) return;   // com o cadastro ou a inspeção em edição, o relatório sairia com o que está no banco
    var o = acha(x, k), r = inspsDe(k).filter(function (z) { return z.id === id; })[0], cr = cadDe(k);
    if (!o || !r || !r.dados || r.dados.tipo === 'antiga') return;
    var ped = tipo === 'pdf' ? pedPega('p14', k, id) : null;   // v429 (A2): pedido de Relatórios e anexos
    var s = clone(r.dados), cad = cr && cr.dados ? clone(cr.dados) : {}, se = S.ses, eu = S.rel = { k: k, id: id, tipo: tipo, ocupado: true, msg: 'Preparando…' };
    var bSel = '.sup-pg [data-s="' + (tipo === 'pdf' ? 'oa-relpdf' : tipo === 'xlsx' ? 'oa-ficha' : 'oa-rel') + '"][data-v="' + String(id).replace(/["\\]/g, '\\$&') + '"]';   // v428 (Neon): o botão tocado
    avisoCel(x, tipo);   // v426 (O20): só no Word (o Excel não tem foto)
    // (Astra, v411, 4ª e 5ª) vivo = esta montagem ainda é a corrente; vale = e as versões da inspeção e do cadastro no cache são as
    // da conferência no banco (eu.v)
    var vivo = function () { return se === S.ses && S.rel === eu; }, vale = function () { return vivo() && confereVale(k, id, eu.v); };
    var naInsp = function () { return S.vista === k && S.aba === 'insp' && S.insp === id && !!document.getElementById('oa-rel-st'); };
    var msg = function (t) { if (!vale()) return; eu.msg = t; var el = naInsp() ? document.getElementById('oa-rel-st') : null; if (el) el.textContent = t; };
    // v428 (Neon): no fim, o foco volta ao botão tocado (só nesta inspeção); quem saiu dela fica sabendo pelo aviso
    var fim = function (t, erro) {
      if (!vivo()) return; eu.ocupado = false; eu.msg = t; eu.erro = !!erro; if (podeRedesenhar()) x.redesenha(); else depoisDoCampo(x, se);
      var naTela = naInsp();
      if (naTela) refoca(bSel);
      if (t && !naTela) x.api.toast(t, 9000);
    };
    if (ped) fim = pedFim(ped, fim);   // v429 (A2)
    x.redesenha();
    var bt0 = document.querySelector(bSel); if (bt0 && (!document.activeElement || document.activeElement === document.body)) bt0.focus();
    // v393 (N18): relê a OAE no banco antes de montar; se a inspeção ou o cadastro mudou em outro aparelho, a tela é atualizada e o relatório não sai com a versão velha
    // (Neon, v393) versão e conteúdo (o mesmo id recriado com a versão 1); sem cadastro = -1; a montagem usa o que veio do banco
    var vI = r.versao || 0, vC = cr ? cr.versao || 0 : -1, dI = estavel(r.dados), dC = cr ? estavel(cr.dados) : '', lq = novaLeit();
    lerRev(x, k).then(function (rv) {
      if (se !== S.ses) throw new Error('parado');
      var nr = lida(x, k, rv, lq);   // (Astra, v411, 5ª, achado 52) a leitura entra no cache mesmo com a montagem parada
      if (!vale()) throw new Error('parado');
      s = confere(x, k, id, nr, vI, vC, dI, dC); cad = s.cad; s = s.ins; eu.v = fotoDe(k, id);
    }).then(function () { return S.lista ? null : x.api.oaeLer(null).then(function (l) { if (se === S.ses) S.lista = Array.isArray(l) ? l : []; }); })
      .then(function () { return carregaJs('Planilha'); }).then(function () { return tipo === 'xlsx' ? null : carregaJs('SUP_OAE_LOGOS'); }).then(function () { return carregaJs('SupOaeRel'); })
      .then(function () { return tipo === 'pdf' ? pdfCarrega(x) : null; })   // v428 (F6)
      .then(function () {
        if (!vale()) throw new Error('parado');
        var R = relDados(x, o, k, s, cad), nSug = R.fotos.filter(function (f) { return f.sug; }).length, nSem = R.fotos.filter(function (f) { return !f.lugar; }).length;
        var fl = faltasRef(s), ca = cad.anexoA || {};   // as citadas que não estão nas fotos (danos, laudo e textos; e o Anexo A)
        [].concat(ca.aspectos_especiais || [], ca.deficiencias_funcionais || []).forEach(function (t) { figsCitadas(t).forEach(function (n) { if (!(s.fotos || []).some(function (f) { return f.n === n; })) fl[n] = 1; }); });
        fl = Object.keys(fl).map(Number).sort(function (a, b) { return a - b; });
        var flT = fl.length ? ' Há referências a figuras que não estão nas fotos da inspeção (' + (fl.length > 1 ? fl.slice(0, -1).join(', ') + ' e ' + fl[fl.length - 1] : fl[0]) + '): confira a relação fotográfica.' : '';
        var lug = (nSug ? nSug + (nSug === 1 ? ' foto com o lugar só sugerido pela legenda' : ' fotos com o lugar só sugerido pela legenda') + ' (confirme no Croqui)' : '') + (nSem ? (nSug ? '; ' : '') + nSem + (nSem === 1 ? ' foto sem lugar no croqui' : ' fotos sem lugar no croqui') : '');
        if (tipo === 'xlsx') {
          var nm = relNome(R, 'xlsx').replace('RELATÓRIO_INSPEÇÃO', 'FICHA_ANEXOS_A_B'), bx = window.SupOaeRel.excel(R);
          return selo(x, k, id, eu.v).then(function () {   // (7ª) a trava final
            if (!vale()) throw new Error('parado');
            return salvou(x, nm, bx, 'Ficha dos Anexos A e B salva: ' + nm, 'Ficha em Excel', fim, function (q) { return q + ': ' + nm + '.' + flT; });
          });
        }
        var pdf = tipo === 'pdf';   // v428 (F6): o mesmo relatório, desenhado em PDF no site
        return relImagens(x, o, k, R, msg, vale).then(function () { msg(pdf ? 'Montando o relatório…' : 'Montando o Word…'); return window.SupOaeRel.word(R, pdf ? { partes: true } : null); })
          .then(function (res) { if (!vale()) throw new Error('parado'); if (pdf) soltaImgs(R); return pdf ? pdfDe(res, 'Relatório de Inspeção (Norma DNIT 010/2024) - ' + R.oae.nome, msg, vale) : res; }).then(function (res) {
          if (!vale()) throw new Error('parado');
          return selo(x, k, id, eu.v).then(function () { if (!vale()) throw new Error('parado'); return res; });   // (7ª) a trava final
        }).then(function (res) {
          var nm = relNome(R, pdf ? 'pdf' : 'docx'), semF = R.fotos.filter(function (f) { return !f.img; }).length, outros = res.avisos.filter(function (a) { return !/^Fig\./.test(a); });
          if (ped) pedEntrega(x, ped, nm, res.blob, res.paginas, pedVers(k, id));   // v429 (A2): depois da trava final
          return salvou(x, nm, res.blob, 'Relatório salvo: ' + nm, pdf ? 'PDF' : 'Word', fim, function (q) { return q + ': ' + nm + ' (' + (pdf ? res.paginas + ' páginas, ' : '') + R.fotos.length + ' fotos' + (semF ? ', ' + semF + ' sem a imagem' : '') + ', ' + R.croquis.length + (R.croquis.length === 1 ? ' croqui' : ' croquis') + ').' +
            (lug ? ' Atenção: ' + lug + '.' : '') + flT + (outros.length ? ' ' + outros.map(function (t) { return t.replace(/\.?\s*$/, '.'); }).join(' ') : '') + (pdf ? '' : ' Para o PDF, abra no Word e salve como PDF ou use o botão Relatório (PDF).'); });
        });
      })
      .catch(function (e) {   // (Neon, v393) sumiu: aviso fora da inspeção; mudou: aviso também fora dela
        if (e && e.selo) { if (vivo()) fim('O relatório não saiu: a inspeção ou o cadastro mudou enquanto ele era montado (a tela já mostra o que está salvo). Toque de novo.', true); return; }
        if (e && e.message === 'parado') { if (vivo()) fim('O relatório não saiu: a inspeção ou o cadastro mudou enquanto ele era montado (a tela já mostra o que está salvo). Toque de novo.', true); return; }
        if (e && e.message === 'sumiu') { if (ped) { fim('O PDF não saiu: esta inspeção foi tirada em outro aparelho (a lista foi atualizada).', true); return; } fim('', false); x.api.toast('Esta inspeção foi tirada em outro aparelho: a lista foi atualizada.', 7000); return; } if (e && e.message === 'mudou') { var aviso = 'A inspeção ou o cadastro desta OAE mudou em outro aparelho: a tela foi atualizada com a versão do banco. Confira e monte de novo.'; fim(aviso, true); return; } fim('Não deu para montar: ' + x.erroTxt(e), true); });   // v428: o aviso fora da inspeção sai pelo fim
  }
  // ---------------- v411 (canvas "Croqui das fotos", pranchas 1, 1A e 1B): baixar o croqui com as fotos da inspeção num PDF só, no
  // desenho de hoje (o mesmo do Excel e do Relatório Word): uma vista por página (A4 paisagem) ou todas as vistas numa folha (A3),
  // com a relação das fotos. No desenho entram só as fotos com o lugar marcado (a regra do Relatório Word, v388); as outras ficam
  // só na relação, com o lugar sugerido pela legenda ou "sem lugar".
  var CQP = { pag: 'a4', pular: true, rel: true };   // as escolhas da janela valem para a próxima vez
  var cqpEl = null, cqpMed = null, fpVai = null, fpTimer = 0, xUlt = null;
  // (Astra, v411, 4ª) os ganchos de teste (__cqpEspia, __cqpPausa, _t.estado) só valem no servidor de teste do computador
  var TESTE = typeof location !== 'undefined' && /^(127\.0\.0\.1|localhost)$/.test(location.hostname);
  var ICO_BX = '<svg width="16" height="16" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" style="vertical-align:-3px;margin-right:6px"><path d="M12 4v11M7 10l5 5 5-5M5 20h14"/></svg>';
  function cqpCurto(o, cad) { return String((o && o.nome) || ((cad || {}).ident || {}).nome || 'OAE').replace(/^\s*ponte sobre (o|a|os|as)\s+/i, '').trim(); }
  // o jsPDF (Helvetica sem arquivo de fonte) escreve só o Latin-1: travessões e reticências viram os simples
  function cqpLatin(t) { return String(t == null ? '' : t).replace(/[\u2013\u2014]/g, '-').replace(/\u2026/g, '...').replace(/[\u2018\u2019]/g, "'").replace(/[\u201C\u201D]/g, '"').replace(/[^\u0000-\u00FF]/g, ''); }
  function cqpDoDia(id) { var m = /^i-\d{4}-\d{2}-\d{2}-(\d+)$/.exec(id || ''); return m ? ' (' + m[1] + 'ª do dia)' : ''; }   // (Astra, v411) duas inspeções no mesmo dia
  function cqpNome(o, cad, s, a3, id) { return ('Croqui das fotos · ' + cqpCurto(o, cad) + ' · ' + dBr(s.data).replace(/\//g, '-') + cqpDoDia(id) + (a3 ? ' (A3)' : '') + '.pdf').replace(/[\/\\:*?"<>|\u0000-\u001F]/g, '-'); }
  // a inspeção escolhida no croqui, como está gravada (a mesma da aba Croqui)
  function cqpInsp(x) {
    var k = S.vista, o = acha(x, k); if (!o) return null;
    var r = inspsDe(k).filter(function (z) { return z.id === S.cq.insp && z.dados && z.dados.tipo !== 'antiga'; })[0]; if (!r) return null;
    var cr = cadDe(k), fotos = (r.dados.fotos || []).filter(Boolean).slice().sort(function (a, b) { return a.n - b.n; }), pt = cqpPartesM(x, o, cr && cr.dados ? cr.dados : {});
    return { k: k, o: o, r: r, cr: cr, snap: cqpSnap(r, cr), fotos: fotos, sem: fotos.filter(function (f) { return !f.lugar; }).map(function (f) { return f.n; }),
      conf: fotos.filter(function (f) { return f.lugar && !cqpVale(pt, f.lugar); }).map(function (f) { return f.n; }), sujo: !!(S.ie && S.ieOae === k && S.ieSujo) };
  }
  function cqpSnap(r, cr) { return { vI: r.versao || 0, vC: cr ? cr.versao || 0 : -1, dI: estavel(r.dados), dC: cr ? estavel(cr.dados) : '' }; }
  function cqpBarra(x, k, r) {
    var P = S.cqp && S.cqp.k === k && S.cqp.id === r.id ? S.cqp : null, oc = !!(S.cqp && S.cqp.ocupado);
    return '<div class="sup-oa-cqp"><button type="button" class="btn small primary" data-s="oa-cqp"' + (oc || S.ed || (S.ie && S.ieNova) ? ' disabled' : '') + '>' + ICO_BX + 'Baixar o croqui</button>' +
      (P && P.msg ? '<span id="oa-cqp-st" class="sup-st' + (P.erro ? ' sup-falta' : '') + '" role="status">' + x.esc(P.msg) + '</span>' : '') + '</div>';
  }
  function cqpAberta() { if (!cqpEl || !cqpEl.isConnected) return false; cqpFecha(); return true; }   // (Astra, v411) Voltar e Esc do app fecham só a janela
  function cqpFecha(foca) {
    if (cqpEl) { cqpEl.remove(); cqpEl = null; }
    if (foca === false) return;
    var b = [].filter.call(document.querySelectorAll('.sup-pg [data-s="oa-cqp"]'), function (z) { return z.getClientRects().length; })[0];
    if (b) b.focus({ preventScroll: true });
  }
  // a janela das escolhas (prancha 1): fica fora da página da Supervisão, que se redesenha sozinha (fotos chegando) sem mexer nela
  function cqpAbre(x) {
    var D = cqpInsp(x); if (!D) return;
    cqpFecha(false);
    var e = x.esc, s = D.r.dados, cad = D.cr && D.cr.dados ? D.cr.dados : {}, nF = D.fotos.length, nM = nF - D.sem.length - D.conf.length, fora = D.sem.concat(D.conf).sort(function (a, b) { return a - b; });
    var pode = x.api.pode() && !S.ed && !(S.ie && S.ieNova);
    var lst = function (l) { var t = l.slice(0, 10).map(function (n) { return 'Fig. ' + n; }); return l.length > 10 ? t.join(', ') + ' e mais ' + (l.length - 10) : t.length > 1 ? t.slice(0, -1).join(', ') + ' e ' + t[t.length - 1] : t[0]; };
    var rad = function (v, t, sub) { return '<label class="sup-oa-bxo"><input type="radio" name="cqp-pag" value="' + v + '"' + (CQP.pag === v ? ' checked' : '') + '><span><b>' + e(t) + '</b><small>' + e(sub) + '</small></span></label>'; };
    var chk = function (c, t) { return '<label class="sup-oa-bxk"><input type="checkbox" data-cqp="' + c + '"' + (CQP[c] ? ' checked' : '') + '>' + e(t) + '</label>'; };
    // (Astra, v411, 3ª) os avisos seguem as escolhas (sem a relação, as fotos fora do desenho não entram no PDF) e "a conferir" aparece
    // mesmo quando nenhuma foto ficou no desenho
    var av = function () {
      var rel = CQP.rel, mk = pode ? '<button type="button" class="btn small" data-bx="marca">Marcar agora</button>' : '';
      var cf = D.conf.length ? '<b>' + D.conf.length + (D.conf.length === 1 ? ' foto com o lugar a conferir' : ' fotos com o lugar a conferir') + '</b> (a parte marcada não está no desenho de hoje): ' + e(lst(D.conf)) + '.' : '';
      if (D.sujo) return '<div class="sup-oa-bxa"><span><b>Há marcações não salvas.</b> Toque em "Salvar as marcações", embaixo do desenho, para que entrem no PDF.</span></div>';
      if (!nF) return '<div class="sup-oa-bxa"><span>Esta inspeção não tem fotos: o PDF sai só com o croqui.</span></div>';
      if (!nM) return '<div class="sup-oa-bxa"><span><b>Nenhuma foto marcada no croqui:</b> o PDF sai com todas as vistas, sem números, ' + (rel ? 'e as fotos só na relação.' : 'e, sem a relação, as fotos não aparecem no PDF. Marque "Relação das fotos no fim" para listá-las.') + (cf ? ' ' + cf : '') + '</span>' + mk + '</div>';
      if (!fora.length) return '';
      return '<div class="sup-oa-bxa"><span>' + (D.sem.length ? '<b>' + D.sem.length + (D.sem.length === 1 ? ' foto sem lugar</b> fica' : ' fotos sem lugar</b> ficam') + (rel ? ' só na relação: ' : ' fora do PDF (a relação está desmarcada): ') + e(lst(D.sem)) + '.' : '') +
        (cf ? (D.sem.length ? ' ' : '') + cf + (rel ? '' : ' Sem a relação, ela' + (D.conf.length === 1 ? ' fica' : 's ficam') + ' fora do PDF.') : '') + '</span>' + mk + '</div>';
    };
    var h = '<div class="sup-oa-bxf" data-bx="x"></div><div class="sup-oa-bxc" role="dialog" aria-modal="true" aria-labelledby="oa-bx-t" data-esc-proprio="1">' +
      '<div class="sup-oa-bxh"><b id="oa-bx-t">Baixar o croqui das fotos</b><button type="button" class="sup-oa-bxx" data-bx="x" data-esc-fecha="1" aria-label="Fechar">×</button></div>' +
      '<p class="sup-oa-bxs">' + e(cqpCurto(D.o, cad)) + (D.o.km != null ? ' · km ' + e(nBr(D.o.km, 2)) : '') + ' · inspeção de ' + e(dBr(s.data) + cqpDoDia(D.r.id)) + '</p>' +
      '<fieldset class="sup-oa-bxg"><legend>Páginas</legend>' + rad('a4', 'Uma vista por página (A4 paisagem)', 'O croqui de hoje em cada página: planta, inferior, elevações e seção.') + rad('a3', 'Todas as vistas numa folha (A3)', 'As vistas lado a lado, como no exemplo.') + '</fieldset>' +
      '<div class="sup-oa-bxg"><div class="sup-oa-bxl">Fotos</div><p class="sup-oa-bxi"><b>Desta inspeção</b> · ' + nF + (nF === 1 ? ' foto' : ' fotos') + ' · ' + nM + (nM === 1 ? ' marcada' : ' marcadas') + ' no croqui</p></div>' +
      '<div class="sup-oa-bxg">' + (nM ? chk('pular', 'Pular as vistas sem foto') : '<label class="sup-oa-bxk sup-oa-bxk0"><input type="checkbox" data-cqp="pular" disabled>Pular as vistas sem foto <small>(nenhuma vista tem foto marcada: saem todas)</small></label>') + chk('rel', 'Relação das fotos no fim') + '</div><div class="sup-oa-bxw">' + av() + '</div>' +
      '<div class="sup-oa-bxb"><button type="button" class="btn" data-bx="x">Cancelar</button><button type="button" class="btn primary" data-bx="ok"' + (D.sujo ? ' disabled' : '') + '>' + ICO_BX + 'Baixar o PDF</button></div></div>';
    var el = document.createElement('div'); el.className = 'sup-oa-bx'; el.innerHTML = h;
    // dentro da janela da Supervisão (o Esc e o Tab do app deixam a janela de dentro cuidar deles: data-esc-proprio)
    (document.getElementById('modal') || document.body).appendChild(el); cqpEl = el;
    el.addEventListener('click', function (ev) {
      var b = ev.target.closest && ev.target.closest('[data-bx]'); if (!b || b.disabled) return;
      var a = b.getAttribute('data-bx');
      if (a === 'x') cqpFecha();
      else if (a === 'marca') {   // (Astra, v411, 4ª) só na mesma inspeção, como a janela mostrou, e com a figura ainda fora do desenho
        var D1 = cqpInsp(x), n1 = fora[0];
        if (!D1 || D1.k !== D.k || D1.r.id !== D.r.id || estavel(D1.snap) !== estavel(D.snap) || (D1.sem.indexOf(n1) < 0 && D1.conf.indexOf(n1) < 0)) {
          cqpFecha(); x.api.toast('A inspeção mudou desde que a janela abriu (salva ou tirada em outro lugar). Confira o croqui e abra a janela de novo.', 7000); return;
        }
        cqpFecha(false); cqpMarca(x, n1);
      }
      else if (a === 'ok') {
        var D2 = cqpInsp(x);
        if (!D2 || D2.k !== D.k || D2.r.id !== D.r.id || D2.sujo) { cqpFecha(); return; }
        cqpFecha(); cqpMonta(x, D.k, D.r.id, { pag: CQP.pag, pular: CQP.pular, rel: CQP.rel }, D.snap);   // (Astra, v411, 3ª) confere o banco contra o que a janela mostrou
      }
    });
    el.addEventListener('change', function (ev) {
      var t = ev.target; if (t.name === 'cqp-pag') CQP.pag = t.value === 'a3' ? 'a3' : 'a4'; else if (t.getAttribute('data-cqp')) CQP[t.getAttribute('data-cqp')] = !!t.checked;
      var w = el.querySelector('.sup-oa-bxw'); if (w) w.innerHTML = av();
    });
    el.addEventListener('keydown', function (ev) {
      if (ev.key === 'Escape') { ev.preventDefault(); ev.stopPropagation(); cqpFecha(); return; }
      if (ev.key !== 'Tab') return;
      var l = [].filter.call(el.querySelectorAll('button:not([disabled]), input:not([disabled])'), function (z) { return !(z.type === 'radio' && !z.checked) && z.getClientRects().length; });
      var i = l.indexOf(document.activeElement);
      if (!l.length) { ev.preventDefault(); return; }
      if (ev.shiftKey ? i <= 0 : i < 0 || i === l.length - 1) { ev.preventDefault(); l[ev.shiftKey ? l.length - 1 : 0].focus(); }
    });
    var q = el.querySelector('input[name="cqp-pag"]:checked'); if (q) q.focus({ preventScroll: true });
  }
  // "Marcar agora": a primeira foto sem lugar fica escolhida no croqui, pronta para o toque no lugar dela
  function cqpMarca(x, n) {
    if (n == null) return;
    S.cq.sel = n; S.cq.selDe = cqTag(); S.cq.parte = null; S.cq.recem = null;
    var lv = cqLugarVer(n); if (lv && lv.vista && lv.vista !== S.cq.vista) S.cq.vista = lv.vista;
    x.redesenha(); cqVeSel(false); focoFaixa(n, true);
  }
  // as larguras do texto (Arial, como o croqui), para quebrar as linhas da relação
  function cqpLarg(t, px, b) {
    if (!cqpMed) { try { cqpMed = document.createElement('canvas').getContext('2d'); } catch (er) { cqpMed = null; } }
    if (!cqpMed) return String(t).length * px * 0.56;
    cqpMed.font = (b ? '700 ' : '') + px + 'px Arial, Helvetica, sans-serif'; return cqpMed.measureText(String(t)).width;
  }
  function cqpCorta(t, w, px, b) { t = String(t); if (cqpLarg(t, px, b) <= w) return t; while (t.length > 1 && cqpLarg(t + '…', px, b) > w) t = t.slice(0, -1); return t.replace(/\s+$/, '') + '…'; }
  function cqpQuebra(t, w, px, max) {
    var ps = String(t == null ? '' : t).replace(/\s+/g, ' ').trim().split(' '), ls = [], cur = '';
    if (!ps[0]) return [''];
    ps.forEach(function (p) { var tt = cur ? cur + ' ' + p : p; if (!cur || cqpLarg(tt, px) <= w) cur = tt; else { ls.push(cur); cur = p; } });
    ls.push(cur);
    if (ls.length > max) ls = ls.slice(0, max - 1).concat([ls.slice(max - 1).join(' ')]);   // o resto vai para a última linha, que termina em "…"
    return ls.map(function (l) { return cqpCorta(l, w, px); });
  }
  // o número da figura na relação: cheio = marcado no croqui; tracejado = lugar só sugerido; cinza = sem lugar
  function cqpBola(f, cx, cy, r) {
    var cor = f.conf ? LARP : f.ok || f.sug ? AZP : '#6B7280', fs = r1(r * (f.n >= 100 ? 0.95 : 1.15));
    return '<circle cx="' + cx + '" cy="' + cy + '" r="' + r + '" fill="' + (f.ok ? AZP : '#fff') + '" stroke="' + cor + '" stroke-width="' + r1(r / 6) + '"' + (f.sug ? ' stroke-dasharray="' + r1(r / 3) + ' ' + r1(r / 4.5) + '"' : '') + '/>' +
      '<text x="' + cx + '" y="' + r1(cy + fs * 0.36) + '" text-anchor="middle" font-size="' + fs + '" font-weight="800" fill="' + (f.ok ? '#fff' : cor) + '">' + f.n + '</text>';
  }
  // a relação no quadro do croqui (A4): cada página é um SVG de 860 × 520, como as vistas
  function cqpRelA4(x, o, cad, F) {
    var temC = F.some(function (f) { return f.conf; });
    var e = x.esc, px = 10.5, LH = 13, C = [[30, 50], [80, 110], [190, 300], [490, 340]], pgs = [], cur, y;
    var abre = function () {
      cur = ['<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 860 520" font-family="Arial, Helvetica, sans-serif">', moldura(x, o, cad, 'RELAÇÃO DAS FOTOS', 860, 520),
        '<rect x="30" y="48" width="800" height="24" fill="#EEF1F4" stroke="#111" stroke-width=".8"/><g font-size="11" font-weight="700"><text x="55" y="64" text-anchor="middle">FIG.</text><text x="88" y="64">VISTA</text><text x="198" y="64">ONDE</text><text x="498" y="64">O QUE MOSTRA (legenda da foto)</text></g>'];
      y = 72;
    };
    var fecha = function () {
      cur.push('<g font-size="10" fill="#374151">' + cqpBola({ n: '', ok: true }, 38, 504, 5) + '<text x="48" y="508">marcada no croqui (no desenho)</text>' + cqpBola({ n: '', sug: true }, 238, 504, 5) + '<text x="248" y="508">lugar só sugerido pela legenda (confirme no croqui)</text>' +
        cqpBola({ n: '' }, 538, 504, 5) + '<text x="548" y="508">sem lugar no croqui</text>' + (temC ? cqpBola({ n: '', conf: true }, 678, 504, 5) + '<text x="688" y="508">lugar a conferir</text>' : '') + '</g></svg>');
      pgs.push(cur.join(''));
    };
    abre();
    F.forEach(function (f) {
      var lv = cqpQuebra(f.vista, C[1][1] - 14, px, 2), lo = cqpQuebra(f.onde, C[2][1] - 14, px, 3), lm = cqpQuebra(f.mostra, C[3][1] - 14, px, 3);
      var n = Math.max(lv.length, lo.length, lm.length, 1), h = Math.max(24, 9 + n * LH);
      if (y + h > 492 && y > 72) { fecha(); abre(); }
      var t = function (ls, cx) { return ls.map(function (l, i) { return '<text x="' + (cx + 8) + '" y="' + r1(y + 16 + i * LH) + '">' + e(l) + '</text>'; }).join(''); };
      cur.push('<rect x="30" y="' + y + '" width="800" height="' + h + '" fill="#fff" stroke="#111" stroke-width=".6"/><path d="M80 ' + y + 'v' + h + 'M190 ' + y + 'v' + h + 'M490 ' + y + 'v' + h + '" stroke="#111" stroke-width=".6"/>' +
        cqpBola(f, 55, y + 12, 9) + '<g font-size="' + px + '">' + t(lv, C[1][0]) + t(lo, C[2][0]) + t(lm, C[3][0]) + '</g>');
      y += h;
    });
    fecha();
    return pgs;
  }
  // a relação na folha A3: quatro colunas, uma linha por foto (Fig., vista, onde); W e H em pontos da folha
  function cqpRelA3(x, F, W, H) {
    var e = x.esc, px = 8.5, LH = 13, cw = (W - 20) / 4, s = ['<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + r1(W) + ' ' + r1(H) + '" font-family="Arial, Helvetica, sans-serif">',
      '<rect x=".75" y=".75" width="' + r1(W - 1.5) + '" height="' + r1(H - 1.5) + '" fill="#fff" stroke="#111" stroke-width="1.5"/><text x="10" y="16" font-size="9.5" font-weight="700">RELAÇÃO DAS FOTOS</text>',
      '<g font-size="8" fill="#374151">' + cqpBola({ n: '', ok: true }, r1(W - 400), 12.5, 4) + '<text x="' + r1(W - 392) + '" y="15.5">no desenho</text>' + cqpBola({ n: '', sug: true }, r1(W - 320), 12.5, 4) + '<text x="' + r1(W - 312) + '" y="15.5">lugar só sugerido (confirme no croqui)</text>' + cqpBola({ n: '' }, r1(W - 150), 12.5, 4) + '<text x="' + r1(W - 142) + '" y="15.5">sem lugar no croqui</text>' + (F.some(function (f) { return f.conf; }) ? cqpBola({ n: '', conf: true }, r1(W - 500), 12.5, 4) + '<text x="' + r1(W - 492) + '" y="15.5">lugar a conferir</text>' : '') + '</g>'];
    F.forEach(function (f, i) {
      var cx = 10 + (i % 4) * cw, cy = 26 + Math.floor(i / 4) * LH;
      s.push('<path d="M' + r1(cx) + ' ' + r1(cy + LH) + 'h' + r1(cw - 12) + '" stroke="#E1E5EA" stroke-width=".6"/>' + cqpBola(f, r1(cx + 7), r1(cy + LH / 2), 5.5) +
        '<g font-size="' + px + '"><text x="' + r1(cx + 17) + '" y="' + r1(cy + 9.5) + '">' + e(cqpCorta(f.vistaC, 66, px)) + '</text><text x="' + r1(cx + 86) + '" y="' + r1(cy + 9.5) + '">' + e(cqpCorta(f.ondeC, cw - 100, px)) + '</text></g>');
    });
    s.push('</svg>');
    return s.join('');
  }
  function cqpVistaSigla(v) { return v === 'planta' ? 'Pl.' : v === 'inferior' ? 'Inf.' : v === 'elev_le' ? 'LE' : v === 'elev_ld' ? 'LD' : v === 'secao' ? 'Seç.' : '?'; }
  function cqpVistaCurta(v) { return v === 'planta' ? 'Planta' : v === 'inferior' ? 'Inferior' : v === 'elev_le' ? 'Elevação LE' : v === 'elev_ld' ? 'Elevação LD' : v === 'secao' ? 'Seção' : '—'; }
  // monta o PDF: as vistas (com só as fotos marcadas), na folha escolhida, e a relação das fotos
  // (Astra, v411) o plano do PDF: as fotos da relação e, por vista, o SVG. Só vai para o desenho a marcação cuja parte existe no
  // desenho de hoje (o cadastro pode ter mudado depois: menos vãos, outro número de pilares); a outra fica "a conferir" na relação.
  // sobre = números que caíram em cima de outro (muitas fotos no mesmo lugar)
  function cqpPartes(x, o, cad) {   // as partes de cada vista no desenho de hoje (as chaves "elemento|vão")
    var partes = {};
    VISTAS.forEach(function (v) { var o1 = { vista: v[0], pins: [], k: 1.5, exporta: true }; croquiSvg(x, o, cad, false, o1); partes[v[0]] = {}; (o1.partes || []).forEach(function (p) { partes[v[0]][chave(p)] = 1; }); });
    return partes;
  }
  // as partes no desenho de hoje, guardadas enquanto a OAE e o cadastro não mudam (a tela, a janela e o PDF usam a mesma conta)
  var cqpPtC = null;
  function cqpPartesM(x, o, cad) {
    var ch = String(o && o.k) + '|' + (o && o.ext) + '|' + (o && o.larg) + '|' + estavel(cad || {});
    if (!cqpPtC || cqpPtC.ch !== ch) cqpPtC = { ch: ch, v: cqpPartes(x, o, cad || {}) };
    return cqpPtC.v;
  }
  function cqpVale(partes, l) { return !!(l && partes[l.vista] && partes[l.vista][chave(l)]); }
  function cqpPlano(x, o, s, cad, op) {
    var partes = cqpPartesM(x, o, cad);
    var F = (s.fotos || []).filter(Boolean).slice().sort(function (a, b) { return a.n - b.n; }).map(function (f) {
      var lt = s.semSugestao && !f.lugar ? { lug: '', l: null } : localTxt(o, cad, f), lp = legPartes(f.legenda), tem = !!f.lugar, ok = tem && cqpVale(partes, f.lugar), sug = !tem && !!lt.l, conf = tem && !ok;
      var onde = ok ? lt.lug + (lt.olha ? ', olhando ' + lt.olha : '') : conf ? 'a conferir: marcada ' + emLug(lt.lug) + ', que não está no desenho de hoje (confira no croqui)' : sug ? 'sugerido: ' + lt.lug + ' (confirme no croqui)' : 'sem lugar no croqui';
      return { n: f.n, ok: ok, sug: sug, conf: conf, lugar: ok ? f.lugar : null, vista: lt.l ? vistaTxt(lt.l.vista) : '—', vistaC: lt.l ? cqpVistaCurta(lt.l.vista) : '—', onde: onde, ondeC: ok ? lt.lug : conf ? 'a conferir: ' + lt.lug : sug ? 'sugerido: ' + lt.lug : 'sem lugar', mostra: (lp.cat ? lp.cat + ' – ' : '') + lp.tx };
    });
    var vs = VISTAS.map(function (v) { return { v: v[0], rot: v[1], pins: F.filter(function (f) { return f.ok && f.lugar.vista === v[0]; }).map(function (f) { return { n: f.n, lugar: f.lugar }; }) }; });
    var nenhuma = !vs.some(function (v) { return v.pins.length; }), sobre = 0;
    if (op.pular && !nenhuma) vs = vs.filter(function (v) { return v.pins.length; });
    vs.forEach(function (v) {
      var vo = { vista: v.v, pins: v.pins, k: 1.5, exporta: true, tituloPlanta: true, insp: { data: s.data, tipo: s.tipo, rotulo: s.rotulo || '' } };
      v.svg = croquiSvg(x, o, cad, false, vo);
      // (Astra, v411, 3ª e 4ª) os números que ficaram em cima de outro, registrados pelo próprio espalhamento, vão para o aviso impresso na vista
      sobre += vo.nSobre || 0; v.sobre = Object.keys(vo.sobre || {}).map(Number).sort(function (a, b) { return a - b; });
    });
    return { F: F, vs: vs, nenhuma: nenhuma, sobre: sobre };
  }
  function cqpPdf(x, o, s, cad, op, msg, vale) {
    var PL = cqpPlano(x, o, s, cad, op), F = PL.F, vs = PL.vs, nenhuma = PL.nenhuma;
    var a3 = op.pag === 'a3', imgs = [], fila = Promise.resolve(), rel = op.rel && F.length;
    // window.__cqpEspia (só o teste liga): os desenhos na ordem em que viram imagem do PDF
    // (Astra, v411, 4ª) e a imagem que saiu de cada um, para o teste comparar com as imagens de cada página do PDF entregue
    var png = function (sv, w) { var es = TESTE ? window.__cqpEspia : null, it = es ? { svg: sv } : null; if (it) es.push(it); return svgPng(sv, w).then(function (r) { if (it) it.png = r.bytes; return r; }); };
    var lstF = function (l, mx) { mx = mx == null ? 8 : mx; var t = l.slice(0, mx).map(function (n) { return 'Fig. ' + n; }); return l.length > mx ? (t.length ? t.join(', ') + ' e mais ' + (l.length - mx) : l.length + ' figuras') : t.length > 1 ? t.slice(0, -1).join(', ') + ' e ' + t[t.length - 1] : t[0]; };
    // (Astra, v411, 4ª) o aviso dos números sobrepostos manda para a relação só quando ela está no PDF; e cabe na linha sem cortar a frase
    var sobFim = op.rel ? ' Veja a relação.' : ' A relação não está neste PDF: para identificar cada foto, baixe de novo com "Relação das fotos no fim".';
    var cabeLinha = function (dd, ops, mw) { for (var i = 0; i < ops.length; i++) if (dd.getTextWidth(cqpLatin(ops[i])) <= mw) return ops[i]; return ops[ops.length - 1]; };
    vs.forEach(function (v, i) {
      fila = fila.then(function () { if (!vale()) throw new Error('parado'); msg('Desenhando o croqui: ' + v.rot.toLowerCase() + ' (' + (i + 1) + ' de ' + vs.length + ')…'); return png(v.svg, 2400); })
        .then(function (img) { imgs.push(img); });
    });
    var J = window.jspdf.jsPDF, rod = cqpLatin(cqpCurto(o, cad) + (o.km != null ? ' · km ' + nBr(o.km, 2) : '') + ' · ' + (op.rod || 'Croqui das fotos · inspeção de ' + dBr(s.data) + cqpDoDia(op.id)));   // v415: op.rod, o croqui das NCs
    var cinza = function (d) { d.setFont('helvetica', 'normal'); d.setFontSize(8); d.setTextColor(92, 102, 97); };
    return fila.then(function () {
      if (!vale()) throw new Error('parado');
      if (!a3) {
        var relP = rel ? cqpRelA4(x, o, cad, F) : [], rimg = [], f2 = Promise.resolve();
        relP.forEach(function (sv, i) { f2 = f2.then(function () { if (!vale()) throw new Error('parado'); msg('Montando a relação das fotos…'); return png(sv, 2400); }).then(function (img) { rimg.push(img); }); });
        return f2.then(function () {
          if (!vale()) throw new Error('parado');
          msg('Montando o PDF…');
          var d = new J({ orientation: 'landscape', unit: 'pt', format: 'a4', compress: true }), W = d.internal.pageSize.getWidth(), H = d.internal.pageSize.getHeight(), todas = imgs.concat(rimg);
          todas.forEach(function (img, i) {
            if (i) d.addPage('a4', 'landscape');
            var mw = W - 56, mh = H - 74, iw = mw, ih = iw * img.h / img.w; if (ih > mh) { ih = mh; iw = ih * img.w / img.h; }
            d.addImage(img.bytes, 'PNG', (W - iw) / 2, 28 + (mh - ih) / 2, iw, ih, undefined, 'FAST');
            cinza(d); d.text(rod, 28, H - 22); d.text('Página ' + (i + 1) + ' de ' + todas.length, W - 28, H - 22, { align: 'right' });
            if (i < vs.length && vs[i].sobre.length) {
              var sb = vs[i].sobre, ini = 'Atenção: ' + sb.length + ' números sobrepostos nesta vista (muitas fotos no mesmo lugar): ';
              d.setTextColor(194, 65, 12); d.text(cqpLatin(cabeLinha(d, [ini + lstF(sb) + '.' + sobFim, ini + lstF(sb, 3) + '.' + sobFim, ini.replace(/: $/, '.') + sobFim], W - 56)), 28, H - 34);
            }
          });
          return { blob: d.output('blob'), pags: todas.length };
        });
      }
      // A3: as duas primeiras vistas grandes em cima, as outras embaixo; a relação no pé (ou numa folha a mais, se não couber)
      var d3 = new J({ orientation: 'landscape', unit: 'pt', format: 'a3', compress: true }), W3 = d3.internal.pageSize.getWidth(), H3 = d3.internal.pageSize.getHeight();
      var M = 24, T = 60, A = H3 - 34 - T, g = 12, CW = W3 - 2 * M, RAZ = 520 / 860, bw = (CW - g) / 2, sw = (CW - 2 * g) / 3;
      var r1v = imgs.slice(0, 2), r2v = imgs.slice(2), G = (r1v.length ? bw * RAZ : 0) + (r2v.length ? g + sw * RAZ : 0);
      var LH3 = 13, relH = rel ? 26 + Math.ceil(F.length / 4) * LH3 + 6 : 0, sep = false, esc = Math.min(1, A / G);
      if (relH) { if (G + g + relH <= A) esc = 1; else if ((A - g - relH) / G >= 0.7) esc = (A - g - relH) / G; else sep = true; }
      var porF = Math.max(4, Math.floor((A - 32) / LH3) * 4), grupos = [];
      if (sep) for (var i0 = 0; i0 < F.length; i0 += porF) grupos.push(F.slice(i0, i0 + porF));
      var sobV = vs.filter(function (v) { return v.sobre.length; }), nSob = sobV.reduce(function (m, v) { return m + v.sobre.length; }, 0);
      var sobOps = !sobV.length ? [] : [3, 0].map(function (mx) { return 'Atenção: números sobrepostos (muitas fotos no mesmo lugar): ' + sobV.map(function (v) { return cqpVistaCurta(v.v) + ', ' + v.sobre.length + (mx ? ' (' + lstF(v.sobre, mx) + ')' : ''); }).join('; ') + '.' + sobFim; });
      // (Astra, v411, 5ª) quando nem a contagem por vista cabe numa linha, o aviso vai em duas (a de cima com a contagem de cada vista,
      // em nomes curtos), sem perder qual vista tem números encobertos
      var sobCurto = sobV.map(function (v) { return cqpVistaSigla(v.v) + ' ' + v.sobre.length; }).join(' · ');
      var sob2 = !sobV.length ? null : ['Atenção: números sobrepostos (muitas fotos no mesmo lugar): ' + sobCurto + '.', sobFim.trim()];
      var nF = 1 + grupos.length, cab = function (n) {
        d3.setFont('helvetica', 'bold'); d3.setFontSize(14); d3.setTextColor(17, 17, 17);
        d3.text(cqpLatin(String((o && o.nome) || ((cad.ident || {}).nome) || 'OAE') + (o.km != null ? ' · km ' + nBr(o.km, 2) : '')), M, 40);
        d3.setFont('helvetica', 'normal'); d3.setFontSize(9.5); d3.text(cqpLatin('Croqui das fotos · inspeção de ' + dBr(s.data) + cqpDoDia(op.id) + ' · folha ' + n + '/' + nF), W3 - M, 40, { align: 'right' });
        d3.setDrawColor(17, 17, 17); d3.setLineWidth(1.6); d3.line(M, 48, W3 - M, 48);
        cinza(d3); d3.text('Consórcio Magna-Enecon · UL Altamira/PA', M, H3 - 16); d3.text('Desenho do site a partir do cadastro', W3 - M, H3 - 16, { align: 'right' });
        if (n === 1 && sobOps.length) {   // entre os dois textos do rodapé, sem encostar neles
          var lado = Math.max(d3.getTextWidth(cqpLatin('Consórcio Magna-Enecon · UL Altamira/PA')), d3.getTextWidth('Desenho do site a partir do cadastro'));
          var mw3 = W3 - 2 * M - 2 * lado - 40, uma = sobOps.filter(function (t) { return d3.getTextWidth(cqpLatin(t)) <= mw3; })[0];
          d3.setTextColor(194, 65, 12);
          if (uma) d3.text(cqpLatin(uma), W3 / 2, H3 - 16, { align: 'center' });
          else { d3.text(cqpLatin(cabeLinha(d3, [sob2[0], 'Atenção: ' + sobCurto + '.'], mw3)), W3 / 2, H3 - 25, { align: 'center' }); d3.text(cqpLatin(cabeLinha(d3, [sob2[1], 'Veja a relação no fim ou baixe com ela.'], mw3)), W3 / 2, H3 - 16, { align: 'center' }); }
        }
      };
      var poe = function (l, w, y) {
        var ww = w * esc, hh = ww * RAZ, x0 = (W3 - (l.length * ww + (l.length - 1) * g)) / 2;
        l.forEach(function (img, i) { d3.addImage(img.bytes, 'PNG', x0 + i * (ww + g), y, ww, hh, undefined, 'FAST'); });
        return y + hh;
      };
      cab(1);
      var y = T; if (r1v.length) y = poe(r1v, bw, y); if (r2v.length) y = poe(r2v, sw, y + (r1v.length ? g : 0));
      var rels = [];
      if (rel && !sep) rels.push({ svg: cqpRelA3(x, F, CW, relH), y: H3 - 34 - relH, h: relH, f: 1 });
      grupos.forEach(function (l, i) { var hh = 26 + Math.ceil(l.length / 4) * LH3 + 6; rels.push({ svg: cqpRelA3(x, l, CW, hh), y: T, h: hh, f: i + 2 }); });
      var f3 = Promise.resolve();
      rels.forEach(function (rr) {
        f3 = f3.then(function () { if (!vale()) throw new Error('parado'); msg('Montando a relação das fotos…'); return png(rr.svg, 3000); }).then(function (img) {
          if (rr.f > 1) { d3.addPage('a3', 'landscape'); cab(rr.f); }
          d3.addImage(img.bytes, 'PNG', M, rr.y, CW, rr.h, undefined, 'FAST');
        });
      });
      return f3.then(function () { if (!vale()) throw new Error('parado'); msg('Montando o PDF…'); return { blob: d3.output('blob'), pags: nF }; });
    }).then(function (res) {
      var semL = F.filter(function (f) { return !f.ok; }).length, nConf = F.filter(function (f) { return f.conf; }).length;
      res.resumo = (a3 ? res.pags + (res.pags === 1 ? ' folha A3' : ' folhas A3') + ', ' : res.pags + (res.pags === 1 ? ' página, ' : ' páginas, ')) + vs.length + (vs.length === 1 ? ' vista' : ' vistas') + ', ' + F.length + (F.length === 1 ? ' foto' : ' fotos') +
        (semL ? ', ' + semL + (rel ? ' só na relação' : ' fora do desenho') : '') + (nenhuma && F.length ? '; nenhuma foto marcada no croqui' : '') +
        (nConf ? '; ' + nConf + (nConf === 1 ? ' com o lugar a conferir (a parte não está no desenho de hoje)' : ' com o lugar a conferir (as partes não estão no desenho de hoje)') : '') +
        (PL.sobre ? '; atenção: ' + PL.sobre + (PL.sobre === 1 ? ' número ficou' : ' números ficaram') + ' em cima de outro (muitas fotos no mesmo lugar)' : '');
      return res;
    });
  }
  // (Astra, v411, 3ª) a montagem em andamento para (o botão volta) ao sair da OAE, trocar a inspeção do croqui ou ao recomeçar a sessão
  // (Astra, v411, 5ª) a montagem cancelada pela tela (outra inspeção, edição, saída) acaba de vez, mesmo que a pessoa volte antes da
  // próxima etapa: S.cqp passa a ser outro objeto (a montagem velha deixa de ser a corrente) e guarda o aviso de por que não saiu
  function cqpPara() { if (S.cqp && S.cqp.ocupado && !S.cqp.entregue) S.cqp = { k: S.cqp.k, id: S.cqp.id, ocupado: false, erro: true, msg: 'O PDF não saiu: a tela mudou enquanto ele era montado (outra inspeção, edição ou marcação). Baixe de novo.' }; }
  // snap = a inspeção e o cadastro como a janela mostrou (versão e conteúdo): o banco é conferido contra eles, não contra o que o cache tiver
  // virado depois (o Relatório Word, lendo ao mesmo tempo, pode ter trocado o cache enquanto a janela estava aberta)
  function cqpMonta(x, k, id, op, snap) {
    if (S.cqp && S.cqp.ocupado) return;
    var o = acha(x, k), r = inspsDe(k).filter(function (z) { return z.id === id; })[0], cr = cadDe(k);
    if (!o || !r || !r.dados || r.dados.tipo === 'antiga') return;
    var se = S.ses, eu = S.cqp = { k: k, id: id, ocupado: true, msg: 'Conferindo a inspeção no banco…' }, s, cad;
    // (Astra, v411) a montagem para se a OAE ou a inspeção do croqui mudou, se o cadastro entrou em edição ou se há marcação não salva
    // (Astra, v411, 4ª e 5ª) também para se a inspeção ou o cadastro mudou no cache depois da conferência no banco (eu.v: salvar aqui, tirar, ou outra
    // leitura trazendo coisa nova) e se outra inspeção desta OAE foi aberta ou entrou em edição
    var vale = function () { return se === S.ses && S.cqp === eu && S.vista === k && S.cq.insp === id && (!x.pg || x.pg() === 'oae:' + k) && !S.ed && !(S.ie && S.ieOae === k && (S.ieSujo || S.ieNova || S.ieId !== id)) &&
      !(S.aba === 'insp' && S.insp && S.insp !== id) && confereVale(k, id, eu.v); };
    var msg = function (t) { if (!vale()) return; eu.msg = t; var el = document.getElementById('oa-cqp-st'); if (el) el.textContent = t; };
    var fim = function (t, erro) {
      if (S.cqp !== eu) return;
      if (se !== S.ses) { S.cqp = null; return; }   // (Astra, v411, 3ª) a sessão recomeçou (carga interrompida) e a leitura deu erro: o botão não fica preso
      eu.ocupado = false; eu.msg = t; eu.erro = !!erro;
      if (podeRedesenhar()) x.redesenha();
      else { var el = document.getElementById('oa-cqp-st'), b = document.querySelector('.sup-pg [data-s="oa-cqp"]'); if (el) { el.textContent = t; el.classList.toggle('sup-falta', !!erro); } if (b) b.disabled = !!(S.ed || (S.ie && S.ieNova)); depoisDoCampo(x, se); }   // (Astra, v411, 4ª) com o cursor num campo, o desenho novo vem quando ele perde o foco
    };
    x.redesenha();
    // como no Relatório Word (v393): relê no banco; se a inspeção ou o cadastro mudou em outro aparelho, a tela é atualizada e o PDF não sai
    var sn = snap || cqpSnap(r, cr), vI = sn.vI, vC = sn.vC, dI = sn.dI, dC = sn.dC, lq = novaLeit();
    op.id = id;
    lerRev(x, k).then(function (rv) {
      if (se !== S.ses) throw new Error('parado');
      var nr = lida(x, k, rv, lq);   // (Astra, v411, 5ª, achado 52) a leitura entra no cache mesmo com a montagem parada
      if (!vale()) throw new Error('parado');
      s = confere(x, k, id, nr, vI, vC, dI, dC); cad = s.cad; s = s.ins; eu.v = fotoDe(k, id);
      msg('Carregando o gerador de PDF…');
      return x.api.libsPdf ? x.api.libsPdf() : null;
    }).then(function () { return TESTE && window.__cqpPausa ? window.__cqpPausa() : null; })   // só o teste liga: segura a montagem depois da conferência no banco
      .then(function () {
      if (!vale()) throw new Error('parado');
      if (!(window.jspdf && window.jspdf.jsPDF)) throw new Error('o gerador de PDF não carregou (sem sinal?)');
      return cqpPdf(x, o, s, cad, op, msg, vale);
    }).then(function (res) {
      if (!vale()) throw new Error('parado');   // (Astra, v411, 4ª) conferido de novo logo antes de salvar
      return selo(x, k, id, eu.v).then(function () { if (!vale()) throw new Error('parado'); return res; });   // (7ª) a trava final
    }).then(function (res) {
      var nm = cqpNome(o, cad, s, op.pag === 'a3', id);
      eu.entregue = true;   // (Astra, v411, 5ª, achado 50) o arquivo já foi entregue para salvar: a troca de tela não diz mais que ele não saiu
      return salvou(x, nm, res.blob, 'Croqui salvo: ' + nm, 'Croqui das fotos', fim, function (q) { return q + ': ' + nm + ' (' + res.resumo + ').'; });
    }).catch(function (e) {
      if (e && e.selo) { if (S.cqp !== eu) return; if (se !== S.ses) { S.cqp = null; return; } fim('O PDF não saiu: a inspeção ou o cadastro mudou enquanto ele era montado (a tela já mostra o que está salvo). Confira e baixe de novo.', true); return; }
      if (e && e.message === 'parado') {   // (Astra, v411) o botão não fica preso; (4ª) e diz por que o PDF não saiu
        if (S.cqp !== eu) return;
        if (se !== S.ses) { S.cqp = null; return; }
        if (eu.v != null && !confereVale(k, id, eu.v)) fim('O PDF não saiu: a inspeção ou o cadastro mudou enquanto ele era montado (a tela já mostra o que está salvo). Confira e baixe de novo.', true);
        else fim('O PDF não saiu: a tela mudou enquanto ele era montado (outra inspeção, edição ou marcação). Baixe de novo.', true);
        return;
      }
      if (e && e.message === 'sumiu') { x.api.toast('Esta inspeção foi tirada em outro aparelho: a lista foi atualizada.', 7000); fim('Esta inspeção foi tirada em outro aparelho: a lista foi atualizada.', true); return; }
      if (e && e.message === 'mudou') { fim('A inspeção ou o cadastro desta OAE mudou em outro aparelho: a tela foi atualizada. Confira e baixe de novo.', true); return; }
      fim('Não deu para montar o PDF: ' + x.erroTxt(e), true);
    });
  }
  function relBarra(x, k, r) {
    var R0 = S.rel && S.rel.k === k && S.rel.id === r.id ? S.rel : null, oc = !!((S.rel && S.rel.ocupado) || (S.vol && S.vol.ocupado)), meu = !!(R0 && R0.ocupado);
    // v428 (Neon): como no P09, o status fica sempre na tela (vazio até montar), o botão que monta fica com aria-disabled (o foco fica
    // nele) e os outros desligados; desligado por outro motivo, o status diz por quê
    var porque = !meu && oc ? 'Disponível quando terminar o outro relatório em montagem.' : '';
    var bR = function (sv, rot, tp) { return '<button type="button" class="btn small" data-s="' + sv + '" data-v="' + x.esc(r.id) + '"' + (meu ? (R0.tipo === tp ? ' aria-disabled="true"' : ' disabled') : oc ? ' disabled' : '') + ' aria-describedby="oa-rel-st">' + rot + '</button>'; };
    return '<div class="sup-oa-rel">' + bR('oa-rel', 'Relatório (Word)', 'docx') + ' ' + bR('oa-relpdf', 'Relatório (PDF)', 'pdf') + ' ' + bR('oa-ficha', 'Ficha A e B (Excel)', 'xlsx') +   // v428 (F6): o PDF
      ' <span id="oa-rel-st" class="sup-st' + (R0 && R0.erro ? ' sup-falta' : '') + '" role="status">' + [R0 && R0.msg ? x.esc(R0.msg) : '', porque].filter(Boolean).join(' ') + '</span></div>';
  }
  // ---------------- v380: o volume de várias OAEs e a planilha resumo (Sup 49, etapa 4; modelo do volume enviado em 01/12/2026)
  var EXT = ['zero', 'uma', 'duas', 'três', 'quatro', 'cinco', 'seis', 'sete', 'oito', 'nove', 'dez', 'onze', 'doze', 'treze', 'catorze', 'quinze', 'dezesseis', 'dezessete', 'dezoito', 'dezenove', 'vinte'];
  var MESX = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
  var NCOR = { 1: '#C00000', 2: '#ED7D31', 3: '#FFC000', 4: '#70AD47', 5: '#548235' };   // as cores do mapa de situação da equipe
  function eLista(l) { return l.length > 1 ? l.slice(0, -1).join(', ') + ' e ' + l[l.length - 1] : l[0] || ''; }
  // as inspeções na Norma de cada OAE (a lista resumida do banco)
  function volInsp(x) {
    var l = [];
    oaes(x).forEach(function (o) {
      if (o.inc) return;   // v408 (O13): incompleta fora do volume
      resumoDe(o.k).insp.forEach(function (r) { if (r.resumo && r.resumo.tipo !== 'antiga' && /^\d{4}-\d{2}-\d{2}$/.test(String(r.resumo.data || ''))) l.push({ k: o.k, id: r.id, o: o, data: r.resumo.data, nota: notaN(r.resumo.nota), nfotos: r.resumo.nfotos || 0 }); });
    });
    return l;
  }
  // de começo: a mais nova de cada OAE, do ano mais recente
  function volPadrao(l) {
    var ano = l.reduce(function (m, r) { return r.data.slice(0, 4) > m ? r.data.slice(0, 4) : m; }, ''), sel = {}, visto = {};
    l.slice().sort(function (a, b) { return a.data < b.data ? 1 : a.data > b.data ? -1 : 0; }).forEach(function (r) { if (r.data.slice(0, 4) === ano && !visto[r.k]) { visto[r.k] = 1; sel[r.k + '|' + r.id] = 1; } });
    return sel;
  }
  function volEscolhidas(x) {
    var V = S.vol || {}, sel = V.sel || {};
    return volInsp(x).filter(function (r) { return sel[r.k + '|' + r.id]; }).sort(function (a, b) { return (a.o.km == null ? 9999 : a.o.km) - (b.o.km == null ? 9999 : b.o.km); });
  }
  // "Inspeção de campo: 29/10/2026" ou "Inspeções de campo: 03-04/09/2026 e 28-29/10/2026"
  function volDatas(esc) {
    var por = {};
    esc.forEach(function (r) { var m = r.data.slice(0, 7); (por[m] = por[m] || {})[r.data.slice(8, 10)] = 1; });
    var ms = Object.keys(por).sort();
    return ms.map(function (m) { var d = Object.keys(por[m]).sort(); return { m: m, dias: d, txt: (d.length > 2 ? d.slice(0, -1).join(', ') + ' e ' + d[d.length - 1] : d.join('-')) + '/' + m.slice(5, 7) + '/' + m.slice(0, 4) }; });
  }
  function volCapa(esc) {
    var ds = volDatas(esc), l = [];
    if (esc.length && esc.length <= 6) l.push(eLista(esc.map(function (r) { return String(r.o.nome).replace(/^Ponte sobre (o|a) (Rio|Igarapé|Canal)\s+/i, '').replace(/^Ponte sobre (o|a) /i, ''); })));
    if (ds.length) l.push((ds.length > 1 || ds[0].dias.length > 1 ? 'Inspeções de campo: ' : 'Inspeção de campo: ') + eLista(ds.map(function (d) { return d.txt; })));
    return l;
  }
  function volFatos(esc, Rs) {
    var ds = volDatas(esc), n = esc.length, mun = [];
    Rs.forEach(function (R) { var m = (R.oae || {}).municipio; if (m && mun.indexOf(m) < 0) mun.push(m); });
    var anos = {}; ds.forEach(function (d) { anos[d.m.slice(0, 4)] = 1; });
    var varios = Object.keys(anos).length > 1;   // de anos diferentes: cada mês leva o seu ano
    var dias = ds.map(function (d) { return eLista(d.dias.map(Number)) + ' de ' + MESX[Number(d.m.slice(5, 7)) - 1] + (varios ? ' de ' + d.m.slice(0, 4) : ''); });
    var quando = (ds.length === 1 && ds[0].dias.length === 1 ? 'No dia ' : 'Nos dias ') + eLista(dias) + (varios || !ds.length ? '' : ' de ' + ds[0].m.slice(0, 4));
    var kms = Rs.map(function (R) { var v = (R.oae || {}).km; return v == null || v === '' ? NaN : Number(v); }).filter(isFinite);
    return quando + ' a equipe técnica da Supervisora realizou a vistoria de campo de ' + n + ' (' + (EXT[n] || n) + ') ' + (n === 1 ? 'OAE' : 'OAEs') + ' da BR-230/PA' +
      (kms.length ? ', entre o km ' + nBr(Math.min.apply(null, kms)) + ' e o km ' + nBr(Math.max.apply(null, kms)) : '') +
      (mun.length ? (mun.length > 1 ? ', nos municípios de ' : ', no município de ') + eLista(mun) : '') +
      '. Para cada estrutura foram registrados, por elemento, os danos, as quantidades e as notas técnicas, ' +
      (Rs.every(function (R) { return /^medida em campo/.test(R.dimDe || ''); }) ? 'medidos o comprimento e a largura da OAE ' : Rs.some(function (R) { return /^medida em campo/.test(R.dimDe || ''); }) ? 'medidos o comprimento e a largura das OAEs indicadas no item 4.0 ' : '') +
      'e realizado registro fotográfico datado e georreferenciado.';
  }
  // v417 (prancha B de 15/12): o mapa de situação (Figura 1) pelo gerador do site (sup-mapa.js), as OAEs pelo km do cadastro,
  //   com o número do item 4.0 na cor da nota, a legenda das notas e a nota na relação; null se nenhuma tem km
  function volMapaCt(Rs, mesesTxt) {
    var pts = [], vistas = {};
    Rs.forEach(function (R, i) {
      var o = R.oae || {}, km = kmNum(o.km), n = Number(R.nota);   // (Neon) a regra única do km: espaços = sem km
      if (km == null) return;
      var tem = NCOR[n]; if (tem) vistas[n] = 1;
      pts.push({ nome: String(o.nome || 'OAE').replace(/^Ponte sobre (o|a) /i, ''), kmIni: km, kmFim: km, num: i + 1, desc: tem ? 'Nota ' + n + ' – ' + NOTA[n] : '', cor: tem || '', corTxt: n === 3 ? '#111' : '#fff' });
    });
    if (!pts.length) return null;
    return { id: 'p14a', tipo: 'pontos', rotulo: 'OAE', relNome: true, rotuloPino: 'OAE (nº do item 4.0)', numero: '02 00393/2022', executora: 'Consórcio Magna-Enecon',
      objeto: 'Inspeção rotineira de OAEs – P14A' + (mesesTxt ? ' (' + mesesTxt + ')' : ''), lote: 'OAEs', origem: 'Novo Repartimento', destino: 'Rurópolis', pontos: pts,
      legenda: Object.keys(vistas).map(Number).sort().map(function (n) { return [NCOR[n], 'Nota ' + n + ' – ' + NOTA[n]]; }) };
  }
  // o resumo 7.0: o da inspeção (pares escritos pela equipe); sem ele, os danos e as recomendações da inspeção, em uma linha
  function volResumo(R, o) {
    var s = R.s || {}, ps = (Array.isArray(s.pares) ? s.pares : []).filter(function (p) { return p && (String(p.patologia || '').trim() || String(p.intervencao || '').trim()); });
    var proprio = ps.length > 0;
    if (!proprio) {
      var ds = (s.danos || []).filter(function (z) { return z && z.dano; }).map(function (z) { return z.dano + (z.familia ? ' – ' + z.familia : '') + (z.quant ? ' (' + z.quant + ')' : ''); });
      var rc = (Array.isArray(s.recomendacoes) ? s.recomendacoes : []).filter(function (t) { return String(t || '').trim(); });
      ps = ds.length || rc.length ? [{ patologia: ds.join('\n') || '-', intervencao: rc.join('\n') || '-' }] : [];
    }
    var ns = s.nota_sge != null && s.nota_sge !== '' ? s.nota_sge : o.nota;   // a nota SGE de referência gravada na inspeção; senão a do cadastro do contrato
    return { sge: (R.oae || {}).sge, nome: (R.oae || {}).nome, municipio: (R.oae || {}).municipio, km: (R.oae || {}).km, nota: R.nota, notaSge: ns, pares: ps, proprio: proprio, conferir: proprio && !!s.pares_conferir };
  }
  function volNome(n, ext, hoje) {
    var d = dBr(hoje.toISOString().slice(0, 10)).replace(/\//g, '-');
    return (ext === 'docx' || ext === 'pdf' ? 'RELATÓRIO DE INSPEÇÃO DE OAEs - UL ALTAMIRA-PA - ' : 'PLANILHA RESUMO PATOLOGIAS E INTERVENÇÕES - UL ALTAMIRA - ') + n + (n === 1 ? ' OAE' : ' OAEs') + ' (' + d + ', site).' + ext;
  }
  // fora da página do volume, a montagem para (e o botão volta)
  function volPara() { var V = S.vol; if (V && V.ocupado) { V.job = null; V.ocupado = false; V.erro = true; V.msg = 'Parou: a página foi trocada antes de terminar. Toque de novo para montar.'; } }
  function volMonta(x, tipo) {
    var V0 = S.vol; if (!V0 || V0.ocupado) return;
    if ((S.rel && S.rel.ocupado) || S.ed || S.ie) { x.api.toast('Termine o relatório ou a edição aberta antes de montar o volume.', 5000); return; }
    var esc = volEscolhidas(x); if (!esc.length) return;
    var ped = tipo === 'pdf' ? pedPega('vol', null, null, esc) : null;   // v429 (A2): pedido de Relatórios e anexos (as inspeções do mês)
    var se = S.ses, eu = V0.job = {}, hoje = new Date();
    avisoCel(x, tipo);   // v426 (O20): só no Word (o Excel não tem foto)
    var vale = function () { return se === S.ses && S.vol === V0 && V0.job === eu; };
    var msg = function (t) { if (!vale()) return; V0.msg = t; var el = document.getElementById('oa-vol-st'); if (el) el.textContent = t; };
    // v428 (Neon): como no P09, o botão tocado fica com aria-disabled durante a montagem e recebe o foco de volta no fim
    var bSel = '.sup-pg [data-s="oa-vol-' + (tipo === 'pdf' ? 'pdf' : tipo === 'xlsx' ? 'xlsx' : 'word') + '"]';
    var fim = function (t, erro) {
      if (!vale()) return; V0.ocupado = false; V0.msg = t; V0.erro = !!erro; x.redesenha();
      var naTela = !!document.getElementById('oa-vol-st');
      if (naTela) refoca(bSel); else if (t) x.api.toast(t, 9000);
    };
    if (ped) fim = pedFim(ped, fim);   // v429 (A2)
    V0.ocupado = true; V0.erro = false; V0.msg = 'Preparando…'; V0.tipo = tipo; x.redesenha();
    var bt0 = document.querySelector(bSel); if (bt0 && (!document.activeElement || document.activeElement === document.body)) bt0.focus();
    var Rs = [], res = [], semRes = [], aConf = [], faltaFig = [], lidos = {};
    carregaJs('Planilha').then(function () { return tipo === 'xlsx' ? null : carregaJs('SUP_OAE_LOGOS'); }).then(function () { return tipo === 'xlsx' ? null : carregaJs('SUP_OAE_NORMA'); }).then(function () { return carregaJs('SupOaeRel'); })
      .then(function () { return tipo === 'pdf' ? pdfCarrega(x) : null; })   // v428 (F6)
      .then(function () {
        // lê cada OAE (cadastro e inspeção inteiros), uma por vez
        return esc.reduce(function (p, r, i) {
          return p.then(function () {
            if (!vale()) throw new Error('parado');
            msg('Lendo as OAEs: ' + (i + 1) + ' de ' + esc.length + '…');
            return lidos[r.k] ? lidos[r.k] : x.api.oaeLer(r.k).then(function (rows) { lidos[r.k] = normRows(rows); return lidos[r.k]; });
          }).then(function (rows) {
            var ins = (rows || []).filter(function (z) { return z.id === r.id; })[0], cr = (rows || []).filter(function (z) { return z.id === 'cad'; })[0];
            if (!ins || !ins.dados) throw new Error('a inspeção de ' + dBr(r.data) + ' da ' + r.o.nome + ' não está mais no banco');
            var cad = cr && cr.dados ? clone(cr.dados) : {}, R = relDados(x, r.o, r.k, clone(ins.dados), cad);
            R.tipoEstr = (cad.ident || {}).material || r.o.material || ((cad.tramos || [])[0] || {}).tipo_estrutura || '';
            R.k = r.k; R.o = r.o; Rs.push(R);
            var fl = faltasRef(ins.dados), ca = cad.anexoA || {}, fs0 = ins.dados.fotos || [];   // v380: as figuras citadas que não estão nas fotos, como no relatório de uma OAE
            [].concat(ca.aspectos_especiais || [], ca.deficiencias_funcionais || []).forEach(function (t) { figsCitadas(t).forEach(function (n) { if (!fs0.some(function (f) { return f && f.n === n; })) fl[n] = 1; }); });
            fl = Object.keys(fl).map(Number).sort(function (a, b) { return a - b; });
            if (fl.length) faltaFig.push(String(r.o.nome).replace(/^Ponte sobre (o|a) /i, '') + ' (Fig. ' + eLista(fl.map(String)) + ')');
            var z = volResumo(R, r.o); res.push(z); if (!z.proprio) semRes.push(r.o.nome); if (z.conferir) aConf.push(r.o.nome);
          });
        }, Promise.resolve());
      })
      .then(function () {
        if (!vale()) return;
        var nm = volNome(Rs.length, tipo, hoje), ms = volDatas(esc).map(function (d) { return MES3[Number(d.m.slice(5, 7)) - 1] + '/' + d.m.slice(0, 4); });
        var avRes = (semRes.length ? ' Sem o resumo 7.0 da equipe (' + semRes.length + '): ' + eLista(semRes) + '; saiu com os danos e as recomendações da inspeção.' : '') +
          (aConf.length ? ' Resumo 7.0 a conferir (os danos mudaram depois dele): ' + eLista(aConf) + '.' : '') +
          (faltaFig.length ? ' Referências a figuras que não estão nas fotos da inspeção: ' + eLista(faltaFig) + '; confira a relação fotográfica.' : '');
        var semXY = Rs.filter(function (R) { return kmNum((R.oae || {}).km) == null; }).map(function (R) { return R.oae.nome; });   // v417: o mapa vai pelo km
        var V = { oaes: Rs, resumo: res, hoje: hoje, capa: String(V0.capa || '').trim() ? String(V0.capa).split(/\n/).filter(function (t) { return t.trim(); }) : volCapa(esc),
          fatos: volFatos(esc, Rs), mesesTxt: eLista(ms), tituloPlanilha: 'PLANILHA RESUMO DE PATOLOGIAS E INTERVENÇÕES DE MANUTENÇÃO SUGERIDAS – UL ALTAMIRA/PA – BR-230/PA – INSPEÇÃO ' + eLista(ms).toUpperCase() };
        if (tipo === 'xlsx') return salvou(x, nm, window.SupOaeRel.resumoXlsx(V), 'Planilha resumo salva: ' + nm, 'Planilha resumo', fim, function (q) { return q + ': ' + nm + '.' + avRes; });
        // o mapa, a assinatura e, OAE por OAE, os croquis e as fotos da Galeria
        var nFotos = Rs.reduce(function (t, R) { return t + R.fotos.length; }, 0);
        msg('Desenhando o mapa de situação…');
        var mct = volMapaCt(Rs, eLista(ms));
        V.mapaMotivo = mct ? '' : 'as OAEs não têm km no cadastro';
        return (mct ? carregaJs('SupMapa').then(function () { if (!vale()) throw new Error('parado'); return window.SupMapa.desenhar(mct, { dpi: 200 }); })
          .then(function (r) { V.mapa = { bytes: r.png, w: r.w, h: r.h, tipo: 'png' }; try { r.canvas.width = r.canvas.height = 0; } catch (e) { } }, function (e) { if (e && e.message === 'parado') throw e; V.mapa = null; V.mapaMotivo = 'não foi possível desenhar o mapa neste aparelho'; }) : Promise.resolve())
          .then(function () { if (!vale()) throw new Error('parado'); var fa = x.assin ? x.assin() : null; return fa ? fa().then(function (a) { V.assin = { bytes: a.bytes, w: a.w, h: a.h, tipo: 'png' }; }, function () { V.assin = null; }) : null; })
          .then(function () {
            var feitas = 0;
            return Rs.reduce(function (p, R, i) {
              return p.then(function () {
                if (!vale()) throw new Error('parado');
                var pre = (i + 1) + '/' + Rs.length + ' ' + String(R.oae.nome).replace(/^Ponte sobre (o|a) /i, '') + ': ';
                return relImagens(x, R.o, R.k, R, function (t) { msg(pre + t.charAt(0).toLowerCase() + t.slice(1) + ' (' + feitas + ' de ' + nFotos + ' fotos no volume)'); }, vale)
                  .then(function () { feitas += R.fotos.length; });
              });
            }, Promise.resolve());
          })
          .then(function () { if (!vale()) throw new Error('parado'); msg(tipo === 'pdf' ? 'Montando o relatório…' : 'Montando o Word…'); return window.SupOaeRel.volume(V, tipo === 'pdf' ? { partes: true } : null); })
          .then(function (r) {
            if (!vale()) throw new Error('parado');
            if (tipo !== 'pdf') return r;
            Rs.forEach(soltaImgs); if (V.mapa) V.mapa = true; if (V.assin) V.assin = true;   // v428 (Neon): as imagens ficam só nas partes
            return pdfDe(r, 'Relatório de Inspeção de OAEs - UL Altamira/PA', msg, vale);
          })   // v428 (F6): o índice com as páginas sai pronto
          .then(function (r) {
            if (!vale()) return;
            var semF = Rs.reduce(function (t, R) { return t + R.fotos.filter(function (f) { return !f.img; }).length; }, 0), outros = r.avisos.filter(function (a) { return !/^Fig\./.test(a); });
            var pdf = tipo === 'pdf';
            if (ped) pedEntrega(x, ped, nm, r.blob, r.paginas, esc.map(function (q) { var rw = lidos[q.k] || [], ri = rw.filter(function (z) { return z.id === q.id; })[0], rc = rw.filter(function (z) { return z.id === 'cad'; })[0]; return { k: q.k, id: q.id, vI: ri ? ri.versao || 0 : null, vC: rc ? rc.versao || 0 : -1 }; }));   // v429 (A2)
            return salvou(x, nm, r.blob, 'Volume salvo: ' + nm, pdf ? 'PDF' : 'Word', fim, function (q) { return q + ': ' + nm + ' (' + (pdf ? r.paginas + ' páginas, ' : '') + Rs.length + ' OAEs, ' + nFotos + ' fotos' + (semF ? ', ' + semF + ' sem a imagem' : '') + (V.mapa ? (semXY.length ? ', fora do mapa por falta do km: ' + eLista(semXY) : '') : semXY.length === Rs.length ? ', sem o mapa: falta o km das OAEs' : ', sem o mapa: não deu para desenhar') + (V.assin ? '' : ', assinatura em branco') + ').' + avRes +
              (outros.length ? ' ' + outros.map(function (t) { return t.replace(/\.?\s*$/, '.'); }).join(' ') : '') + (pdf ? '' : ' Ao abrir, o Word pergunta se atualiza os campos: responda Sim (é o índice). Para o PDF, salve como PDF no Word ou use o botão Volume (PDF).'); });
          });
      })
      .catch(function (e) { if (e && e.message === 'parado') return; fim('Não deu para montar: ' + x.erroTxt(e), true); });
  }
  function pagVol(x) {
    carregaLista(x);
    var h = '<div class="sup-oa-volta"><button type="button" class="btn small" data-s="pg" data-v="oaes">‹ OAEs</button></div>' +
      x.tit('Volume e planilha resumo', 'O relatório de várias OAEs num arquivo só (capa, índice, mapa de situação, quadro das OAEs, metodologia, a ficha, as fotos e a avaliação de cada uma e o resumo das patologias e intervenções) e a planilha resumo, no modelo do volume enviado em 01/12/2026.');
    if (S.listaErr) return h + '<p class="sup-nota sup-falta sup-imp">Não deu para ler o cadastro das OAEs (' + x.esc(S.listaErr) + '). <button type="button" class="btn small" data-s="oa-rele">Tentar de novo</button></p>';
    if (!S.lista) return h + '<p class="sup-nota sup-cinza">Lendo o cadastro e as inspeções…</p>';
    var l = volInsp(x);
    if (!l.length) return h + '<p class="sup-nota">Nenhuma inspeção na Norma 010/2024 no site ainda.</p>';
    if (!S.vol) S.vol = { sel: volPadrao(l), capa: '', ocupado: false, msg: '' };
    var V = S.vol, esc = volEscolhidas(x), oc = !!V.ocupado;
    // atalhos por mês: escolhe a inspeção mais nova de cada OAE naquele mês
    var meses = {}; l.forEach(function (r) { var m = r.data.slice(0, 7); meses[m] = (meses[m] || 0) + 1; });
    h += '<div class="sup-chips sup-oa-fil" role="group" aria-label="Escolher pelo mês da inspeção">' + Object.keys(meses).sort().reverse().map(function (m) {
      return '<button type="button" data-s="oa-vol-mes" data-v="' + m + '"' + (oc ? ' disabled' : '') + '>' + MES3[Number(m.slice(5, 7)) - 1] + '/' + m.slice(0, 4) + ' (' + meses[m] + ')</button>';
    }).join('') + '<button type="button" data-s="oa-vol-mes" data-v=""' + (oc ? ' disabled' : '') + '>Nenhuma</button></div>';
    var lin = l.slice().sort(function (a, b) { return (a.o.km == null ? 9999 : a.o.km) - (b.o.km == null ? 9999 : b.o.km) || (a.data < b.data ? 1 : -1); }).map(function (r) {
      var key = r.k + '|' + r.id;
      return '<tr><td><input type="checkbox" data-oa-ck="vol|' + x.esc(key) + '"' + (V.sel[key] ? ' checked' : '') + (oc ? ' disabled' : '') + ' aria-label="Pôr no volume: ' + x.esc(r.o.nome) + ', ' + x.esc(dBr(r.data)) + '"></td>' +
        '<td><b>' + x.esc(r.o.nome) + '</b><small>' + x.esc(r.o.ct) + '</small></td><td class="n">' + (r.o.km != null ? nBr(r.o.km, 2) : '—') + '</td><td>' + x.esc(dBr(r.data)) + '</td><td>' + notaHtml(x, r.nota) + '</td><td class="n">' + (r.nfotos || 0) + '</td></tr>';
    }).join('');
    var nF = esc.reduce(function (t, r) { return t + (r.nfotos || 0); }, 0), dup = {}, rep = esc.filter(function (r) { if (dup[r.k]) return true; dup[r.k] = 1; return false; });
    h += '<div class="sup-tab sup-oa-lista"><table><thead><tr><th><span class="sr-only">No volume</span></th><th>OAE</th><th class="n">km</th><th>Inspeção</th><th>Nota</th><th class="n">Fotos</th></tr></thead><tbody>' + lin + '</tbody></table></div>';
    h += '<div class="sup-f sup-oa-volcapa"><label for="oa-vol-capa">Linhas da capa (uma por linha; em branco = automático)</label><textarea id="oa-vol-capa" rows="2" data-oa="vol:capa"' + (oc ? ' disabled' : '') + ' placeholder="' + x.esc(volCapa(esc).join('\n')) + '">' + x.esc(V.capa || '') + '</textarea></div>';
    // v428 (Neon): o botão que monta fica com aria-disabled (o foco fica nele) e os outros desligados; o status explica
    var bV = function (sv, rot, tp, cl) { return '<button type="button" class="btn small' + (cl || '') + '" data-s="' + sv + '"' + (oc ? (V.tipo === tp ? ' aria-disabled="true"' : ' disabled') : !esc.length ? ' disabled' : '') + ' aria-describedby="oa-vol-st">' + rot + '</button>'; };
    h += '<div class="sup-oa-rel">' + bV('oa-vol-word', 'Volume (Word)', 'docx', ' primary') + ' ' + bV('oa-vol-pdf', 'Volume (PDF)', 'pdf') + ' ' +   // v428 (F6)
      bV('oa-vol-xlsx', 'Planilha resumo (Excel)', 'xlsx') +
      ' <span id="oa-vol-st" class="sup-st' + (V.erro ? ' sup-falta' : '') + '" role="status">' + x.esc(V.msg || (esc.length + (esc.length === 1 ? ' inspeção escolhida' : ' inspeções escolhidas') + ', ' + nF + ' fotos.' + (rep.length ? ' Atenção: ' + eLista(rep.map(function (r) { return r.o.nome; })) + ' com mais de uma inspeção escolhida.' : '') + (nF > 150 ? ' Com tantas fotos, use o computador: o volume fica grande e demora para baixar as fotos.' : ''))) + '</span></div>';
    return h;
  }
  // ---------------- v381 (Sup 48): as NCs das OAEs ligadas ao cadastro, ao croqui e à inspeção
  // os elementos da OAE pelo croqui (os mesmos nomes das partes onde as fotos se põem), na ordem da planta e das outras vistas
  function elementos(o, cad) {
    var l = [], xx = { esc: function (t) { return String(t == null ? '' : t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;'); } };
    VISTAS.forEach(function (v) {
      var op = { vista: v[0], marca: true };
      try { croquiSvg(xx, o || {}, cad || {}, false, op); } catch (e) { return; }
      (op.partes || []).forEach(function (p) { if (p && p.el && !/^Coluna \d+$/.test(p.el) && l.indexOf(p.el) < 0) l.push(p.el); });
    });
    return l;
  }
  // os elementos que fazem sentido em cada grupo de NC (os 7 grupos do contrato, Sup 48)
  var EL_GRUPO = { juntas: /^Junta/, apoios: /^(Encontro|VT-|P\d)/, concreto: /^(Laje|VL-|VT-|Travessa|P\d|Encontro)/, pintura: /^(VL-|VT-|Guarda-corpo|Laje|Travessa|P\d|Encontro)/,
    drenagem: /^(Pista|Laje|Encontro)/, rotina: /^(Pista|Laje|Encontro|Talude)/, pista: /^(Pista|Guarda-corpo|Talude|Encontro|Junta)/ };
  function elemGrupo(key, l) { var re = EL_GRUPO[key]; return (l || []).filter(function (e) { return re ? re.test(e) : true; }); }
  var NC_NOME = { juntas: 'Juntas', apoios: 'Aparelhos de apoio', concreto: 'Concreto', pintura: 'Pintura', drenagem: 'Drenagem', rotina: 'Rotina', pista: 'Pista / guarda-corpo' };
  // o grupo da NC pelo dano da inspeção (família de elementos da Norma e o texto do dano)
  function grupoDoDano(z) {
    var f = String(z.familia || '').toUpperCase(), d = String(z.dano || '');
    if (/JUNTA/.test(f)) return 'juntas';
    if (/APARELHO/.test(f)) return 'apoios';   // sujeira ou detritos no aparelho: item do grupo (apoios.sujeira)
    if (/DRENAG/.test(f)) return 'drenagem';
    if (/vegeta|lixo|entulho|assore|galho|detrito/i.test(d)) return 'rotina';
    if (/PAVIMENTO|GUARDA|BARREIRA|CAL[ÇC]ADA|ATERRO|TALUDE|PASSARELA|ACESSO|DEFENSA|EL[ÉE]TRIC|ILUMINA/.test(f)) return 'pista';
    if (/concreto|armadura|desagreg|nicho|lascad|desplac/i.test(d)) return 'concreto';   // o dano no concreto, mesmo em família metálica (junto ao encontro)
    if (/MET[ÁA]LIC/.test(f) || /pintura|picha/i.test(d)) return 'pintura';
    return 'concreto';
  }
  var IT_RE = {
    juntas: [['berco', /ber[çc]o/i], ['vedacao', /veda[çc]/i], ['pingadeira', /pingadeira/i], ['asfalto', /asfalt|pavimento/i], ['degrau', /degrau/i]],
    apoios: [['sujeira', /sujeira|detrito/i], ['deslocado', /desloc/i], ['rompido', /romp|deform/i], ['berco_ap', /ber[çc]o/i]],
    concreto: [['armadura', /armadura/i], ['desplacamento', /desplac|desagreg|lascad|segrega/i], ['fissuras', /fissur|trinc/i], ['infiltracao', /infiltr|eflores|umidade|mancha|escorr/i]],
    pintura: [['desgastada', /desgast/i], ['manchas', /mancha|sujeira/i], ['pichacao', /picha/i], ['corrosao', /corros|oxida|ferrugem/i]],
    drenagem: [['entupido', /entup|obstru/i], ['quebrado', /quebr|ausen/i], ['curto', /curto/i]],
    rotina: [['lixo', /lixo|entulho|detrito|galho/i], ['assoreamento', /assore/i]],   // a vegetação: tabuleiro ou encontros pela família e pelo lugar (ncPre)
    pista: [['guarda', /guarda|barreira/i], ['buraco', /buraco|trinca|pavimento|panela/i], ['erosao', /eros/i], ['degrau_cab', /degrau/i]]
  };
  var UN_GRUPO = { concreto: 'm²', juntas: 'm', pista: 'm', apoios: 'un', drenagem: 'un' };
  // os elementos citados no dano ("VL-01 a VL-06", "P10 e P11", "P01 a P12", "Encontro 2", "LD e LE"), só os que a OAE tem
  function elemDoDano(z, key, todos) {
    var t = String(z.individuais || '') + ' ; ' + String(z.localizacao || ''), f = String(z.familia || '').toUpperCase(), l = [];
    var poe = function (e) { if (todos.indexOf(e) >= 0 && l.indexOf(e) < 0) l.push(e); };
    var nome = function (pre, n) { return pre === 'P' ? 'P' + Number(n) : pre + '-' + dois(Number(n)); };
    t.replace(/\b(VL|VT|P)-?0*(\d{1,2})\s*(?:a|até)\s*(?:VL|VT|P)?-?0*(\d{1,2})\b/gi, function (m, pre, a, b) {
      pre = pre.toUpperCase(); for (var n = Number(a); n <= Number(b) && n - Number(a) < 60; n++) poe(nome(pre, n)); return m;
    }).replace(/\b(VL|VT|P)-?0*(\d{1,2})\b/gi, function (m, pre, a) { poe(nome(pre.toUpperCase(), a)); return m; });
    var enc = [];
    if (/\bE\s*1\b|Encontro\s*1|E1\b/i.test(t)) enc.push('1');
    if (/\bE\s*2\b|Encontro\s*2|E2\b/i.test(t)) enc.push('2');
    if (/E1 e E2|ambos os (encontros|acessos)/i.test(t)) enc = ['1', '2'];
    enc.forEach(function (n) { poe(key === 'juntas' ? 'Junta E' + n : key === 'pista' || key === 'rotina' ? (/TALUDE|ATERRO/.test(f) ? 'Talude E' + n : 'Encontro ' + n) : 'Encontro ' + n); });
    if (/\bLD\b/.test(t) && (key === 'pista' || key === 'pintura') && /GUARDA|BARREIRA/.test(f)) poe('Guarda-corpo LD');   // a calçada não é o guarda-corpo: fica no texto
    if (/\bLE\b/.test(t) && (key === 'pista' || key === 'pintura') && /GUARDA|BARREIRA/.test(f)) poe('Guarda-corpo LE');
    if (/LAJE/.test(f)) poe('Laje');
    if (/TRAVESSA/.test(f)) poe('Travessa');
    if (/PAVIMENTO/.test(f)) poe('Pista');
    if (/^\s*tod[oa]s?\s*$/i.test(String(z.individuais || ''))) {   // "Todos": todos os do tipo da família (o lugar, "junto ao Encontro 2", fica no texto)
      var pre = /VIGA I|LONGARINA|VIGA MET/.test(f) ? /^VL-/ : /TRANSVERSINA/.test(f) ? /^VT-/ : /PILAR/.test(f) ? /^P\d/ : null;
      if (pre) { l = []; todos.forEach(function (e) { if (pre.test(e)) poe(e); }); }
    }
    return todos.filter(function (e) { return l.indexOf(e) >= 0; });   // na ordem do cadastro
  }
  // a foto de uma figura para a NC: só a que está na lista da Galeria lida agora e não foi apagada (todas: a lista inteira, com as apagadas)
  function ncFid(f, todas) {
    if (!f || !Array.isArray(todas) || !todas.length) return null;
    if (f.fid !== undefined && f.fid !== null) { if (!f.fid) return null; var z = todas.filter(function (q) { return q && q.id === f.fid; })[0]; return z && !z.del ? f.fid : null; }
    return fidAuto(f, todas);
  }
  function ncPre(o, k, s, i, cad, arr) {
    var z = (s.danos || [])[i]; if (!z) return null;
    var key = grupoDoDano(z), d = String(z.dano || ''), f = String(z.familia || '').toUpperCase(), its = [];
    (IT_RE[key] || []).forEach(function (p) { if (p[1].test(d)) its.push(p[0]); });
    if (key === 'rotina' && /vegeta/i.test(d)) its.unshift(/TALUDE|ATERRO|ENCONTRO|CORTINA/.test(f) || /encontro|talude|cabeceira|aterro/i.test(String(z.localizacao || '') + ' ' + String(z.individuais || '')) ? 'veg_encontros' : 'veg_tabuleiro');
    if (key === 'concreto') { var on = /LAJE/.test(f) ? 'laje' : /PILAR|COLUNA/.test(f) ? 'pilar' : /TRAVESSA/.test(f) ? 'travessa' : /ENCONTRO|CORTINA/.test(f) ? 'encontro' : /VIGA|LONGARINA|TRANSVERSINA/.test(f) ? 'viga' : ''; if (on) its.push(on); }
    var q = null, mq = /^\s*~?\s*(\d[\d. ]*(?:,\d+)?)\s*(m²|m2|m³|m3|m|un)\.?\s*$/i.exec(String(z.quant || ''));   // a quantidade inteira ("2 a 5 m" não entra)
    if (mq) mq[1] = mq[1].trim();
    if (mq && /\./.test(mq[1]) && !/^\d{1,3}(\.\d{3})+(,\d+)?$/.test(mq[1]) && !/^\d+\.\d{1,2}$/.test(mq[1])) mq[1] = 'x';   // "1.23,45" e "1.2,5": digitação errada, fica em branco
    if (mq) mq[1] = /^\d{1,3}( \d{3})+(,\d+)?$/.test(mq[1]) ? mq[1].replace(/ /g, '') : /\s/.test(mq[1]) ? 'x' : mq[1];   // "1 234,50": milhar com espaço
    if (mq) {   // "7,15", "7.15" e "1.234,50" pelo nLe; "1.234" sem vírgula é ambíguo (mil ou um e pouco): fica para a pessoa
      var un = mq[2].replace('2', '²').replace('3', '³').toLowerCase(), v = /^\d{1,3}\.\d{3}$/.test(mq[1]) ? NaN : nLe(mq[1]);
      if (isFinite(v) && v > 0 && UN_GRUPO[key] === un) q = v;
    }
    var todos = elementos(o, cad), fotos = []; arr = arr || [];
    figsDoDano(z).forEach(function (n) { var fo = (s.fotos || []).filter(function (q2) { return q2 && q2.n === n; })[0], id = fo ? ncFid(fo, arr) : null; if (id && fotos.indexOf(id) < 0) fotos.push(id); });
    var el = elemDoDano(z, key, todos), ind = String(z.individuais || '').trim();
    // "Elementos" fica no texto, menos quando diz nada ("Todos", "-") ou é só uma lista de códigos toda marcada (VL-01 a VL-04, P10 e P11)
    var cods = [], resto = ind.replace(/\b(VL|VT|P)-?0*(\d{1,2})\s*(?:a|até)\s*(?:VL|VT|P)?-?0*(\d{1,2})\b/gi, function (m, pre, a, b) { pre = pre.toUpperCase(); for (var q2 = Number(a); q2 <= Number(b) && q2 - Number(a) < 60; q2++) cods.push(pre === 'P' ? 'P' + q2 : pre + '-' + dois(q2)); return ' '; })
      .replace(/\b(VL|VT|P)-?0*(\d{1,2})\b/gi, function (m, pre, a) { pre = pre.toUpperCase(); cods.push(pre === 'P' ? 'P' + Number(a) : pre + '-' + dois(Number(a))); return ' '; });
    var soCods = cods.length && /^[\s,;e]*$/i.test(resto) && cods.every(function (c) { return el.indexOf(c) >= 0; });
    var indTx = !ind || soCods || /^(-+|—|não identificad[oa]s?|não individualizad[oa]s?)$/i.test(ind) || (el.length && /^tod[oa]s?$/i.test(ind)) ? '' : ind;   // "Todas" sem nada marcado fica no texto
    var n = (d + (indTx ? ' (' + indTx + ')' : '') + (String(z.localizacao || '').trim() ? ' – ' + String(z.localizacao).trim() : '')).replace(/\s+/g, ' ').trim();
    return { key: key, itens: its, n: n.length > 140 ? n.slice(0, 139) + '…' : n, q: q, elem: el, fotos: fotos, orig: { data: s.data, ec: z.ec || '', dano: i } };
  }
  // a coluna "Não conformidade" dos danos da inspeção: estado 1 ou 2 sugere abrir; 3 abre se quiser; 4 nada
  function ncCel(x, o, k, s, z, i, ncs) {
    var key = grupoDoDano(z), nc = ncs.filter(function (q) { return q.key === key; })[0], ec = notaN(z.ec);
    if (!ec || ec >= 4) return '<small class="sup-cinza">—</small>';   // estado 4 ou "A confirmar": nada, mesmo com NC no grupo
    if (nc) return '<span class="sup-oa-ncj">NC ' + x.esc(nc.st.toLowerCase()) + ' · ' + x.esc(NC_NOME[key]) + '</span>';
    if (!x.api.ncDoDano || !x.api.pode() || S.ed || S.ie) return ec <= 2 ? '<small>sugere NC · ' + x.esc(NC_NOME[key]) + '</small>' : '<small class="sup-cinza">—</small>';
    return '<button type="button" class="btn small' + (ec <= 2 ? ' sup-oa-ncb' : '') + '" data-s="oa-ncdano" data-v="' + i + '" title="Abre a NC na OAE, já preenchida com o dano, para conferir e salvar">Abrir NC · ' + x.esc(NC_NOME[key]) + '</button>';
  }
  function ncsDe(x, o) { return x.api.ncDaOae && o ? x.api.ncDaOae(o.cid, o.pid) : []; }
  function elTxt(l) {
    var out = [], i = 0, m = function (e) { return /^(VL-|VT-|P)(\d+)$/.exec(String(e)); };
    while (i < l.length) {
      var a = m(l[i]), j = i;
      if (a) while (j + 1 < l.length) { var b = m(l[j + 1]); if (!b || b[1] !== a[1] || Number(b[2]) !== Number(m(l[j])[2]) + 1) break; j++; }
      out.push(j - i >= 2 ? l[i] + ' a ' + l[j] : j > i ? l[i] + ', ' + l[j] : lugarTxt({ el: l[i] }));
      i = j + 1;
    }
    return out.length > 1 ? out.slice(0, -1).join(', ') + ' e ' + out[out.length - 1] : out[0] || '';
  }
  // o losango vermelho das NCs no croqui (um por elemento, na parte do meio quando o elemento tem várias), sem pegar o toque
  function camadaNc(x, P, op) {
    if (!op || !op.ncs || !op.ncs.length || op.exporta) return '';
    var out = [], porEl = {};
    op.ncs.forEach(function (nc) { (nc.elem || []).forEach(function (e) { (porEl[e] = porEl[e] || []).push(nc.key); }); });
    op.ncs.forEach(function (nc) {
      (nc.elem || []).forEach(function (e) {
        var ps = P.filter(function (p) { return p.el === e; }); if (!ps.length) return;
        var R = 9, lado = porEl[e], j = lado.indexOf(nc.key), p = ps[Math.floor((ps.length - 1) / 2)];   // duas NCs no mesmo elemento: lado a lado
        var cx = r1(p.x + (j - (lado.length - 1) / 2) * (2 * R + 3)), cy = r1(p.y - Math.min(18, p.r[3] / 2 + 4));
        out.push('<g><title>NC ' + x.esc(nc.st.toLowerCase()) + ' · ' + x.esc(nc.nome) + ' · ' + x.esc(lugarTxt({ el: e })) + '</title><path d="M' + cx + ' ' + r1(cy - R) + 'L' + r1(cx + R) + ' ' + cy + 'L' + cx + ' ' + r1(cy + R) + 'L' + r1(cx - R) + ' ' + cy + 'Z" fill="' + (nc.st === 'Em correção' ? '#2B5797' : '#C62828') + '" stroke="#fff" stroke-width="1.5"/></g>');
      });
    });
    return out.length ? '<g class="sup-oa-nc" pointer-events="none">' + out.join('') + '</g>' : '';
  }
  function ncLista(x, ncs, k) {
    if (!ncs.length) return '';
    var ult = evUltima(k);   // v382: a NC dada por corrigida na última inspeção que a avaliou, ainda aberta no contrato
    return '<div class="sup-oa-ncl"><b>Não conformidades desta OAE</b><ul>' + ncs.map(function (nc) {
      var u = ult[ncId(nc)];
      return '<li><span class="sup-oa-ncd' + (nc.st === 'Em correção' ? ' co' : '') + '" aria-hidden="true"></span><b>' + x.esc(nc.nome) + '</b> · ' + x.esc(nc.st.toLowerCase()) + (nc.desde ? ' desde ' + x.esc(dBr(nc.desde)) : '') +
        ' · ' + (nc.elem.length ? x.esc(elTxt(nc.elem)) : '<em>sem elemento marcado</em>') +
        (u && u.ev === 'corrigida' ? ' · <span class="sup-oa-evt corrigida">corrigida na inspeção de ' + x.esc(dBr(u.data)) + '</span> <small class="sup-cinza">falta fechar no contrato</small>' : '') + '</li>';
    }).join('') + '</ul></div>';
  }

  // ---------------- v382 (Sup 48): a evolução das NCs na inspeção seguinte. A inspeção guarda em s.evol, para cada NC aberta antes dela
  // (os danos já conhecidos), a NC como estava naquele dia (grupo, o que, onde, desde, as fotos de antes) e a evolução: igual, piorou,
  // melhorou ou corrigida, com a observação e as figuras desta inspeção (as fotos de depois). Corrigida não fecha a NC sozinha: o botão
  // leva até ela no contrato, onde a pessoa toca em Corrigida ✓ (o fluxo de sempre, com o Desfazer). A NC fechada sai do croqui e fica na
  // "Evolução das não conformidades" da aba Inspeções, com a data e as fotos de antes e de depois.
  var EV = [['igual', 'Igual'], ['piorou', 'Piorou'], ['melhorou', 'Melhorou'], ['corrigida', 'Corrigida']];
  function evNome(v) { var a = EV.filter(function (e) { return e[0] === v; })[0]; return a ? a[1] : 'Não avaliada'; }
  function ncId(nc) { return nc.nid || nc.key + '|' + (nc.desde || ''); }   // a ocorrência (nid desde a v382; grupo|desde nas NCs antigas)
  // conhecida = aberta antes do dia da inspeção, e não nascida de um dano desta mesma inspeção. Sem a data de abertura vale a do dano
  // de origem; sem as duas, é das NCs antigas (abertas antes de 24/11/2026, quando a data passou a ser gravada)
  var NC_SEM_DATA = '2026-11-24';
  function evVale(e, data) {
    if (!e) return false;
    var lim = e.desde || (e.orig && e.orig.data) || NC_SEM_DATA;
    return (!data || lim < data) && !(e.orig && e.orig.data && e.orig.data === data);
  }
  function evFoto(nc) { return { id: ncId(nc), nid: nc.nid || '', key: nc.key, nome: nc.nome, desde: nc.desde || '', st: nc.st, elem: (nc.elem || []).slice(0, 80), oque: nc.oque || '', fotos: (nc.fotos || []).slice(0, 12), orig: nc.orig && nc.orig.data ? { data: nc.orig.data, ec: nc.orig.ec || '' } : null }; }
  // as NCs conhecidas da inspeção: as gravadas nela e, em edição, as abertas agora (a gravada fica como estava no dia)
  function evolLista(x, o, s, ed) {
    var l = (s.evol || []).filter(function (e) { return e && e.id && (ed ? evVale(e, s.data) : !!e.ev); }), ids = {};
    l.forEach(function (e) { ids[e.id] = 1; });
    if (ed && o && o.cid) ncsDe(x, o).forEach(function (nc) { var e = evFoto(nc); if (!ids[e.id] && evVale(e, s.data)) { ids[e.id] = 1; l.push(e); } });
    return l;
  }
  function evEntra(x, id) {   // a entrada da NC no rascunho (S.ie.evol), criada na primeira resposta
    if (!S.ie) return null;
    var l = S.ie.evol = Array.isArray(S.ie.evol) ? S.ie.evol : [], e = l.filter(function (z) { return z && z.id === id; })[0];
    if (e) return evVale(e, S.ie.data) ? e : null;
    var c = evolLista(x, acha(x, S.ieOae), S.ie, true).filter(function (z) { return z.id === id; })[0];
    if (!c) return null;
    e = clone(c); e.ev = ''; l.push(e); return e;
  }
  // a última avaliação de cada NC (inspsDe vem da mais nova para a mais antiga)
  function evUltima(k) {
    var u = {}; if (!k) return u;
    inspsDe(k).forEach(function (r) { var s = r.dados || {}; if (s.tipo === 'antiga') return; (s.evol || []).forEach(function (e) { if (e && e.id && e.ev && !u[e.id]) u[e.id] = { ev: e.ev, data: s.data }; }); });
    return u;
  }
  function evAbertas(x, o) { var m = {}; if (o && o.cid) ncsDe(x, o).forEach(function (nc) { m[ncId(nc)] = nc; }); return m; }
  function evDiam(e, nc) { return '<span class="sup-oa-ncd' + (!nc ? ' ok' : nc.st === 'Em correção' ? ' co' : '') + '" aria-hidden="true"></span>'; }
  function evolEd(x, o, k, s) {
    var l = evolLista(x, o, s, true); if (!l.length) return '';
    var dis = S.grav ? ' disabled' : '', feitas = l.filter(function (e) { return e.ev; }).length;
    return '<section class="sup-pcard sup-oa-evs"><div class="sup-oa-h"><b>Danos já conhecidos: as NCs abertas antes desta inspeção</b><small>' + feitas + ' de ' + l.length + ' avaliada' + (l.length > 1 ? 's' : '') + '</small></div>' +
      '<p class="sup-nota sup-cinza">Como está cada NC agora? Em "Fig." vão os números das fotos desta inspeção que mostram como ficou. A NC sem resposta não entra na inspeção. Corrigida não fecha a NC sozinha: depois de salvar, feche no contrato (Corrigida ✓).</p>' +
      l.map(function (e) {
        var id = x.esc(e.id), pid = 'oa-ev-' + String(e.id).replace(/[^\w-]/g, '_');
        return '<div class="sup-oa-ev"><div class="sup-oa-evh1">' + evDiam(e, e) + '<b>' + x.esc(e.nome) + '</b> · ' + x.esc(String(e.st || 'Aberta').toLowerCase()) + (e.desde ? ' desde ' + x.esc(dBr(e.desde)) : '') + ' · ' + (e.elem && e.elem.length ? x.esc(elTxt(e.elem)) : '<em>sem elemento marcado</em>') +
          (e.oque ? '<small>' + x.esc(e.oque) + '</small>' : '') + '</div>' +
          '<div class="sup-seg sup-oa-evb" role="group" aria-label="Evolução da NC ' + x.esc(e.nome) + '">' + EV.map(function (v) { return '<button type="button" data-s="oa-ev" data-v="' + id + '" data-i="' + v[0] + '" aria-pressed="' + (e.ev === v[0]) + '"' + dis + '>' + v[1] + '</button>'; }).join('') + '</div>' +
          (e.ev ? '<div class="sup-oa-evc"><div class="sup-f"><label for="' + pid + '-o">Observação</label><input type="text" id="' + pid + '-o" data-oa="i:ev:' + id + ':obs" data-oat="t" maxlength="300" value="' + x.esc(e.obs || '') + '"' + dis + '></div>' +
            '<div class="sup-f sup-oa-evfig"><label for="' + pid + '-f">Fig.</label><input type="text" id="' + pid + '-f" data-oa="i:ev:' + id + ':fig" data-oat="t" maxlength="60" value="' + x.esc(e.fig || '') + '"' + dis + '></div></div>' : '') + '</div>';
      }).join('') + '</section>';
  }
  function evolVer(x, o, k, s) {
    var l = evolLista(x, o, s, false); if (!l.length) return '';
    var ab = evAbertas(x, o), livre = !S.ed && !S.ie && x.api.ncIr, ult = evUltima(k);
    return '<section class="sup-pcard sup-oa-evs"><div class="sup-oa-h"><b>Evolução das NCs já conhecidas</b><small>' + l.length + '</small></div>' +
      tabela(x, [['nome', 'Grupo', function (v, e) { return evDiam(e, ab[e.id]) + '<b>' + x.esc(v || '') + '</b>' + (e.desde ? '<small>aberta desde ' + x.esc(dBr(e.desde)) + '</small>' : ''); }],
        ['elem', 'Onde', function (v) { return v && v.length ? x.esc(elTxt(v)) : '<small class="sup-cinza">—</small>'; }],
        ['ev', 'Evolução', function (v) { return '<span class="sup-oa-evt ' + x.esc(v) + '">' + x.esc(evNome(v)) + '</span>'; }],
        ['obs', 'Observação'], ['fig', 'Fig.'],
        ['id', 'No contrato', function (v, e) {
          var nc = ab[v]; if (!nc) return '<small class="sup-cinza">fechada</small>';
          var u = ult[v], fecha = e.ev === 'corrigida' && u && u.ev === 'corrigida' && x.api.pode();   // só a última avaliação da NC manda fechar
          var bt = !livre ? '' : ' <button type="button" class="btn small' + (fecha ? ' sup-oa-ncb' : '') + '" data-s="oa-ncir" data-v="' + x.esc(v) + '"' + (fecha ? ' data-i="fecha"' : '') + '>' + (fecha ? 'Fechar a NC' : 'Ver a NC') + '</button>';
          return '<small>' + x.esc(nc.st.toLowerCase()) + (e.ev === 'corrigida' && u && u.ev !== 'corrigida' ? ' · depois: ' + x.esc(evNome(u.ev).toLowerCase()) + ' em ' + x.esc(dBr(u.data)) : '') + '</small>' + bt;
        }]], l) + '</section>';
  }
  // o histórico da OAE: cada NC avaliada, inspeção por inspeção, com as fotos de antes (as da NC) e as de depois (as figuras da avaliação)
  function evolHist(x, o, k) {
    var g = {}, ordem = [];
    inspsDe(k).slice().reverse().forEach(function (r) {   // da mais antiga para a mais nova
      var s = r.dados || {}; if (s.tipo === 'antiga') return;
      (s.evol || []).forEach(function (e) {
        if (!e || !e.id || !e.ev) return;
        var h = g[e.id]; if (!h) { h = g[e.id] = { e: e, passos: [] }; ordem.push(e.id); }
        h.e = e;   // o nome, o onde e o que: como na avaliação mais recente
        h.passos.push({ data: s.data, ev: e.ev, obs: e.obs || '', fig: e.fig || '', s: s, e: e });
      });
    });
    if (!ordem.length) return '';
    carregaFotos(x, k);
    var todas = fotosTodas(k), ab = evAbertas(x, o);
    var viva = function (id) { var z = todas ? todas.filter(function (q) { return q.id === id; })[0] : null; return !!(z && !z.del); };
    var mini = function (id, rot) { return '<button type="button" class="sup-oa-fbig sup-oa-fsm" data-s="oa-fver" data-v="' + x.esc(id) + '" aria-label="' + x.esc(rot) + '"><span class="nc-ft" data-foto="' + x.esc(id) + '"><img alt=""></span></button>'; };
    return '<section class="sup-pcard sup-oa-evhist"><div class="sup-oa-h"><b>Evolução das não conformidades</b><small>' + ordem.length + '</small></div>' +
      '<p class="sup-nota sup-cinza">Cada NC desta OAE, inspeção por inspeção. As fotos de antes são as da NC; as de depois, as figuras da inspeção que a deu por corrigida (ou da última que a avaliou).</p><ul class="sup-oa-evl">' + ordem.map(function (id) {
        var h = g[id], e = h.e, nc = ab[id], ult = h.passos[h.passos.length - 1];
        // antes: as fotos da NC na primeira avaliação que as tem (ainda na Galeria); depois: as figuras da correção mais recente que
        // ainda têm foto, senão as da avaliação mais recente com foto
        var antes = [], dAntes = '', depois = [], dDepois = '';
        if (todas) {
          h.passos.some(function (p) { var l = ((p.e && p.e.fotos) || []).filter(viva).slice(0, 4); if (l.length) { antes = l; dAntes = p.data; } return l.length; });
          var figsDe = function (p) { var l = []; figsCol(p.fig).forEach(function (n) { var fo = (p.s.fotos || []).filter(function (q) { return q && q.n === n; })[0], fid = !fo ? null : fo.fid !== undefined && fo.fid !== null ? fo.fid || null : fidAuto(fo, todas); if (fid && viva(fid) && l.indexOf(fid) < 0 && l.length < 4) l.push(fid); }); return l; };
          var rev = h.passos.slice().reverse();
          rev.filter(function (p) { return p.ev === 'corrigida'; }).concat(rev.filter(function (p) { return p.ev !== 'corrigida'; })).some(function (p) { var l = p.fig ? figsDe(p) : []; if (l.length) { depois = l; dDepois = p.data; } return l.length; });
        }
        var sit = nc ? (nc.st === 'Em correção' ? 'em correção no contrato' : 'aberta no contrato') + (ult.ev === 'corrigida' ? ' · falta fechar (Corrigida ✓)' : '') : 'fechada no contrato';
        return '<li>' + evDiam(e, nc) + '<div class="sup-oa-evi"><div><b>' + x.esc(e.nome) + '</b>' + (e.desde ? ' · aberta em ' + x.esc(dBr(e.desde)) : '') + ' · ' + (e.elem && e.elem.length ? x.esc(elTxt(e.elem)) : '<em>sem elemento marcado</em>') + (e.oque ? '<small>' + x.esc(e.oque) + '</small>' : '') + '</div>' +
          '<ol class="sup-oa-evp">' + h.passos.map(function (p) { return '<li><b>' + x.esc(dBr(p.data)) + '</b> <span class="sup-oa-evt ' + x.esc(p.ev) + '">' + x.esc(evNome(p.ev)) + '</span>' + (p.obs ? ' ' + x.esc(p.obs) : '') + (p.fig ? ' <small>(Fig. ' + x.esc(p.fig) + ')</small>' : '') + '</li>'; }).join('') + '</ol>' +
          (antes.length || depois.length ? '<div class="sup-oa-evf">' + (antes.length ? '<span>Antes (fotos da NC na inspeção de ' + x.esc(dBr(dAntes)) + ')</span>' + antes.map(function (f, j) { return mini(f, 'Foto ' + (j + 1) + ' da NC ' + e.nome + ' (antes)'); }).join('') : '') +
            (depois.length ? '<span>Depois (inspeção de ' + x.esc(dBr(dDepois)) + ')</span>' + depois.map(function (f, j) { return mini(f, 'Foto ' + (j + 1) + ' da NC ' + e.nome + ' (depois)'); }).join('') : '') + '</div>' : '') +
          '<small class="sup-oa-evsit">' + x.esc(sit) + '</small></div></li>';
      }).join('') + '</ul></section>';
  }
  function ncDoDanoAcao(x, k, i) {
    var o = acha(x, k), r = inspsDe(k).filter(function (z) { return z.id === S.insp; })[0], cr = cadDe(k);
    if (!o || !r || !r.dados || !x.api.ncDoDano) return;
    var z = (r.dados.danos || [])[Number(i)], figs = z ? figsDoDano(z) : [], semFotos = false;
    var ins = S.insp;
    if (S.ncVai && S.ncVai.k === k && S.ncVai.ins === ins && S.ncVai.i === String(i)) return;   // o mesmo toque duas vezes; outro dano ou outra inspeção troca a operação
    var se = S.ses, eu = S.ncVai = { k: k, ins: ins, i: String(i) };
    var vale = function () { return se === S.ses && S.ncVai === eu && S.vista === k && S.insp === ins && !S.ie && !S.ed; };   // e ninguém começou a editar   // a mesma pessoa, a mesma OAE e a mesma inspeção
    // as fotos do dano: a lista da Galeria lida agora (a figura sem o id gravado se acha pelo nome; a apagada não entra)
    (figs.length && x.api.oaeFotos ? Promise.resolve(x.api.oaeFotos(o.cid, o.pid, true)).then(function (l) { if (!Array.isArray(l)) { semFotos = true; return []; } return l; }, function () { semFotos = true; return []; }) : Promise.resolve([]))
      .then(function (arr) {
        if (!vale()) return;   // trocou a pessoa, a OAE ou a inspeção no meio: não abre nada
        var pre = ncPre(o, k, r.dados, Number(i), cr && cr.dados ? cr.dados : {}, arr); if (!pre) return;
        return x.api.ncDoDano(o.cid, o.pid, pre.key, pre, { k: k, insp: ins, aba: 'insp', iaba: S.iaba, rot: 'inspeção de ' + dBr(r.dados.data) + ' · ' + (o.nome || '') }).then(function (ja) {   // v423 (O11/F8): o cartão da NC volta aqui
          if (se !== S.ses) return;
          if (ja === 'ja') x.api.toast('Já há NC ' + NC_NOME[pre.key] + ' aberta nesta OAE: ela está aberta na tela.', 6000);
          else x.api.toast('NC em rascunho, preenchida com o dano' + (semFotos ? ' (não deu para conferir as fotos da Galeria: ponha na NC se precisar)' : figs.length && !pre.fotos.length ? ' (as fotos do dano não estão na Galeria)' : '') + '. Confira e toque em Salvar.', 8000);
        });
      }).catch(function (e) { if (se === S.ses) x.api.toast('Não deu para abrir a NC: ' + x.erroTxt(e), 6000); }).then(function () { if (S.ncVai === eu) S.ncVai = null; });
  }
  function acao(x, a, b) {
    var v = b.getAttribute('data-v');
    if (a !== 'oa-ncdano') S.ncVai = null;   // v381: qualquer outro toque na página (editar, cancelar, voltar, trocar de aba) cancela a abertura pendente da NC
    var es = function (t) { return window.CSS && CSS.escape ? CSS.escape(t) : t; }, di = b.getAttribute('data-i');
    var zona = !b.closest ? null : b.closest('.sup-oa-tw') ? '.sup-oa-tw' : b.closest('.sup-oa-cq2') && !b.closest('.sup-oa-cqd') ? '.sup-oa-cq2 > div + div' : null;
    try { acao0(x, a, b, v); } finally { if (b.tagName === 'BUTTON' || b.tagName === 'TR') refoca(b.tagName.toLowerCase() + '[data-s="' + a + '"]' + (v != null ? '[data-v="' + es(v) + '"]' : '') + (di != null ? '[data-i="' + es(di) + '"]' : ''), zona); else refoca('.sup-oa-cheia [data-esc-fecha]'); }
  }
  function acao0(x, a, b, v) {
    if (a === 'oa-fil') { S.fil = v; x.redesenha(); }
    else if (a === 'oa-rele') { S.listaErr = ''; carregaLista(x, true); x.redesenha(); }
    else if (a === 'oa-rele-oae') { carregaOae(x, v, true); x.redesenha(); }
    else if (a === 'oa-aba') { if (S.aba !== v) { S.aba = v; S.insp = ''; S.cq.cheia = false; } x.redesenha(); }
    else if (a === 'oa-insp') { if (v && S.cqp && S.cqp.id !== v) cqpPara(); S.aba = 'insp'; S.insp = v || ''; S.iaba = 'notas'; x.redesenha(); }
    else if (a === 'oa-iaba') { S.iaba = v; x.redesenha(); }
    else if (a === 'oa-ed' && S.ie) { x.api.toast('Salve ou cancele a inspeção antes de editar o cadastro.', 5000); }
    else if ((a === 'oa-ed' || a === 'oa-med-campo') && S.medGrava) { x.api.toast('Gravando a medida: espere terminar.', 3000); }
    else if (a === 'oa-med-ok') medGrava(x, v);   // v440
    else if (a === 'oa-med-muda') { S.medMuda = v; S.medSel = null; x.redesenha(); }
    else if (a === 'oa-med-nao') { S.medMuda = ''; S.medSel = null; x.redesenha(); }
    else if (a === 'oa-med-campo') { acao0(x, 'oa-ed', b, v); var eC = document.querySelector('.sup-pg [data-oa="ident.ext"]'); if (eC) { eC.scrollIntoView({ block: 'center' }); eC.focus({ preventScroll: true }); } }
    else if (a === 'oa-ed') { if (!x.api.pode()) return; var cr = cadDe(v); S.ed = clone(cr ? cr.dados : { origem: 'cadastro pelo site', ident: {}, tramos: [], elementos: [], croqui: {} }); S.ed.croqui = S.ed.croqui || {}; S.edOae = v; S.edVer = cr ? cr.versao : 0; S.edSujo = false; S.edBad = {}; S.edMsg = ''; x.redesenha(); }
    else if (S.grav && /^oa-(cancela|mais|tira)$/.test(a)) return;
    else if (a === 'oa-cancela') { if (S.edSujo && !window.confirm('Descartar as mudanças do cadastro?')) return; S.ed = null; S.edOae = ''; S.edSujo = false; S.edBad = {}; x.redesenha(); }
    else if (a === 'oa-salva') salva(x, v);
    else if (a === 'oa-mais' && S.ed) { (S.ed[v] = S.ed[v] || []).push(v === 'tramos' ? { tramo: String(S.ed[v].length + 1) } : {}); S.edSujo = true; x.redesenha(); }
    else if (a === 'oa-tira' && S.ed) { (S.ed[v] || []).splice(Number(b.getAttribute('data-i')), 1); S.edSujo = true; x.redesenha(); }
    else if (a === 'oa-cfil') { S.cFil = v; x.redesenha(); }
    // v377: a inspeção pelo site e as fotos no croqui
    else if (a === 'oa-inova') { if (!x.api.pode()) return; if (S.ed || S.ie) { x.api.toast('Salve ou cancele o que está em edição antes.', 5000); return; } cqpPara(); S.ie = novaInsp(x, S.vista); S.ieNums0 = {}; S.ieFalta0 = {}; S.ieOrfaOk = ''; S.ieOae = S.vista; S.ieId = ''; S.ieVer = 0; S.ieNova = true; S.ieSujo = false; S.ieMsg = ''; S.ieAteRuim = false; S.aba = 'insp'; S.insp = ''; S.iaba = 'notas'; x.redesenha(); }
    else if (a === 'oa-ied') { if (!x.api.pode() || S.grav) return;   // (7ª, 68) não abre a edição com uma gravação (ou a saída) em andamento
      if (comecaIe(x, S.vista, v)) { S.insp = v; S.aba = 'insp'; x.redesenha(); } }
    else if (a === 'oa-iapaga') apagaInsp(x, S.vista, v, b.hasAttribute('data-ver') ? Number(b.getAttribute('data-ver')) : null);
    else if (a === 'oa-rel' || a === 'oa-ficha' || a === 'oa-relpdf') relMonta(x, S.vista, v, a === 'oa-rel' ? 'docx' : a === 'oa-relpdf' ? 'pdf' : 'xlsx');   // v428 (F6): oa-relpdf
    else if (a === 'oa-p09rel' || a === 'oa-p09pdf') p09Monta(x, S.vista, a === 'oa-p09pdf' ? 'pdf' : 'docx');   // v427 (F5); v428 (F6): o PDF
    else if (a === 'oa-pares-ok' && S.ie && !S.grav) { S.ieParesOk = drSig(S.ie); S.ie.pares_conferir = false; S.ieSujo = true; x.redesenha(); }   // v380
    else if (a === 'oa-ncdano') ncDoDanoAcao(x, S.vista, v);   // v381
    else if (a === 'oa-ev') {   // v382: a evolução da NC já conhecida (tocar de novo na marcada tira a resposta)
      if (!S.ie || S.grav || S.ieOae !== S.vista) return;
      var ev = evEntra(x, v), evv = b.getAttribute('data-i'); if (!ev || !EV.some(function (q) { return q[0] === evv; })) return;
      ev.ev = ev.ev === evv ? '' : evv; S.ieSujo = true; S.ieMsg = ''; x.redesenha();
    }
    else if (a === 'oa-ncir') {   // v382: leva até a NC no contrato (fechar é com o Corrigida ✓ de lá)
      if (S.ed || S.ie) { x.api.toast('Salve ou cancele o que está em edição antes.', 5000); return; }
      var oi = acha(x, S.vista), ne = evAbertas(x, oi)[v], rr = ne && x.api.ncIr ? x.api.ncIr(oi.cid, oi.pid, ne.key, v, { k: S.vista, insp: S.insp, aba: 'insp', iaba: S.iaba, rot: 'inspeção' + (S.insp ? ' de ' + dBr((inspsDe(S.vista).filter(function (z) { return z.id === S.insp; })[0] || { dados: {} }).dados.data) : '') + ' · ' + (oi ? oi.nome || '' : '') }) : false;
      if (rr === 'outra') { x.api.toast('A NC deste grupo não é mais a avaliada nesta inspeção (foi fechada ou trocada).', 7000); x.redesenha(); return; }
      if (!rr) { x.api.toast('Não deu para abrir a NC no contrato.', 5000); return; }
      x.api.toast(rr === 'rasc' ? 'A NC está aberta na tela, com mudanças em rascunho neste aparelho: salve ou descarte o rascunho antes de marcar Corrigida ✓.' : b.getAttribute('data-i') === 'fecha' ? 'A NC está aberta na tela: toque em Corrigida ✓ para fechar.' : 'A NC está aberta na tela.', 9000);
    }
    else if (a === 'oa-vol-word' || a === 'oa-vol-xlsx' || a === 'oa-vol-pdf') volMonta(x, a === 'oa-vol-word' ? 'docx' : a === 'oa-vol-pdf' ? 'pdf' : 'xlsx');   // v380; v428 (F6): o PDF
    else if (a === 'oa-vol-mes') { if (S.vol && !S.vol.ocupado) { var l0 = volInsp(x), sel = {}, vi = {}; if (v) l0.filter(function (r) { return r.data.slice(0, 7) === v; }).sort(function (p, q) { return p.data < q.data ? 1 : -1; }).forEach(function (r) { if (!vi[r.k]) { vi[r.k] = 1; sel[r.k + '|' + r.id] = 1; } }); S.vol.sel = sel; S.vol.msg = ''; S.vol.erro = false; x.redesenha(); } }
    else if (a === 'oa-fver') { var fl = (fotosDe(S.vista) || []).map(function (z) { return z.id; }), oo = acha(x, S.vista); if (fl.indexOf(v) < 0) { x.api.toast('Esta foto não está mais na Galeria.', 5000); return; } if (x.api.oaeVerFoto) x.api.oaeVerFoto(fl, v, 'Fotos de ' + (oo ? oo.nome : 'OAE')); }
    else if (a === 'oa-cq-vista') { S.cq.vista = v; S.cq.parte = null; x.redesenha(); cqVeSel(false); }
    else if (a === 'oa-cq-zoom') {
      var z0 = ZOOM.indexOf(S.cq.zoom) >= 0 ? S.cq.zoom : 1, i0 = ZOOM.indexOf(z0), z1 = v === '0' ? 1 : ZOOM[Math.max(0, Math.min(ZOOM.length - 1, i0 + Number(v)))];
      if (z1 === z0) return;
      var m0 = cqMeio();   // o ponto do desenho no meio do que se vê continua no meio (nos dois sentidos); o zoom não pula para o pino
      S.cq.zoom = z1; x.redesenha(); cqPoeMeio(m0);
      var mz = '[data-s="oa-cq-zoom"][data-v="' + v + '"]:not([disabled])';   // v410 (2ª revisão): no limite (400% ou 100%) o foco vai para o outro botão
      refoca([].some.call(document.querySelectorAll('.sup-pg ' + mz), function (z) { return z.getClientRects().length; }) ? mz : '[data-s="oa-cq-zoom"]:not([disabled])');
    }
    else if (a === 'oa-cqp') cqpAbre(x);   // v411
    else if (a === 'oa-cq-cheia') { S.cq.cheia = !S.cq.cheia; x.redesenha(); cqVeSel(false); refoca('[data-s="oa-cq-cheia"]'); }
    else if (a === 'oa-cq-solta') { S.cq.parte = null; x.redesenha(); focoFaixa(S.cq.sel); }
    else if (a === 'oa-frele') { delete S.fp[S.vista]; carregaFotos(x, S.vista); x.redesenha(); }
    else if (a === 'oa-ftirar') {   // v424 (F7): a tela Foto por cima, já nesta OAE; ao fechar, a lista da Galeria é lida de novo
      var kt = (S.ie && S.ieOae) || S.vista, ot = acha(x, kt), se7 = S.ses; if (!ot) return;
      var ok7 = x.api.oaeFoto(ot.cid, ot.pid, function () {
        if (se7 !== S.ses) return;
        delete S.fp[kt]; carregaFotos(x, kt, true); x.redesenha();
        x.api.toast('As fotos salvas aparecem aqui quando terminam de subir ao Drive. Se faltar alguma, toque em "Atualizar fotos" daqui a pouco.', 8000);
      });
      if (!ok7) x.api.toast('Não deu para abrir a tela Foto nesta OAE.', 5000);
    }
    else if (a === 'oa-fatual') { var kf = (S.ie && S.ieOae) || S.vista; delete S.fp[kf]; carregaFotos(x, kf, true); x.redesenha(); }   // v399 (O7)
    else if (a === 'oa-cq-ir' && S.ie && (S.ieNova || S.ieId !== v)) { x.api.toast('Salve ou descarte a inspeção em edição' + (S.ie.data ? ' (' + dBr(S.ie.data) + ')' : '') + ' antes de marcar as fotos de outra.', 6000); }
    else if (a === 'oa-cq-ir' && b.hasAttribute('data-ver') && Number(b.getAttribute('data-ver')) !== verTela(v)) { x.api.toast('A inspeção mudou (salva ou refeita em outro aparelho): a tela foi atualizada. Escolha a foto de novo.', 6000); x.redesenha(); }   // (7ª, 66.1)
    else if (a === 'oa-cq-ir') {
      var rr = inspsDe(S.vista).filter(function (z) { return z.id === v; })[0], nn = Number(b.getAttribute('data-n')), src = S.ie && S.ieId === v ? S.ie : rr && rr.dados, ff = src ? (src.fotos || []).filter(function (f) { return f.n === nn; })[0] : null;
      if (S.cq.insp !== v) cqpPara(); S.aba = 'croqui'; S.cq.insp = v; S.cq.sel = nn; S.cq.selDe = cqTag(); S.cq.parte = null; S.cq.recem = null; if (ff && ff.lugar && ff.lugar.vista) S.cq.vista = ff.lugar.vista; x.redesenha(); cqVeSel(true);
    }
    else if (S.grav && /^oa-(i(cancela|mais|tira)|fadd|cq-(sel|p|gira|tira|conf|confall))$/.test(a)) return;
    // (Astra, v411, 6ª, achado 55) o toque num croqui desenhado com outra inspeção ou versão (a tela ainda não foi refeita), ou com a foto
    // escolhida em outra versão, não muda nada: a escolha sai e a tela é refeita
    else if (/^oa-cq-(sel|p|gira|tira|conf|confall)$/.test(a) && cqVelho(b)) { S.cq.sel = null; S.cq.recem = null; S.cq.parte = null; x.api.toast('A inspeção mudou (salva ou refeita em outro aparelho): o croqui foi atualizado. Escolha a foto de novo.', 6000); x.redesenha(); }
    else if (a === 'oa-cq-sel') {
      var n = Number(v);
      var doPino = !!(b.closest && b.closest('svg'));   // v410 (2ª revisão): o pino já no desenho só escolhe a foto, não a muda de lugar
      S.cq.selDe = cqTag();   // a foto tocada é da inspeção do croqui, nesta versão
      if (S.cq.parte && x.api.pode() && !doPino) { var pp0 = S.cq.partePt && S.cq.partePt[2] === S.cq.vista && S.cq.partePt[3] === S.cq.parte ? S.cq.partePt : null; cqPoe(x, n, S.cq.parte, pp0); S.cq.sel = n; S.cq.partePt = null; }
      else if (doPino && S.cq.parte) { S.cq.parte = null; S.cq.sel = n; S.cq.recem = null; }
      else if (S.cq.sel === n) { S.cq.sel = null; S.cq.recem = null; }   // tocar de novo na foto escolhida solta a escolha (o lugar fica)
      else {
        S.cq.sel = n; S.cq.recem = null;
        var lv = cqLugarVer(n); if (lv && lv.vista && lv.vista !== S.cq.vista) { S.cq.vista = lv.vista; S.cq.parte = null; }   // v410 (Astra): a vista do lugar (ou da sugestão) da foto
      }
      x.redesenha(); cqVeSel(!!(b.closest && b.closest('.sup-oa-fl')));
    }
    else if (a === 'oa-cq-fim') { var n0 = S.cq.sel; S.cq.sel = null; S.cq.recem = null; S.cq.parte = null; x.redesenha(); focoFaixa(n0); }
    else if (a === 'oa-cq-p') {
      if (!x.api.pode()) return;
      var sp0 = cqToquePt(b);   // v416: o ponto do toque (o fundo, data-v vazio, só vale com uma foto escolhida)
      if (!v && (S.cq.sel == null || S.cq.recem === S.cq.sel || !sp0)) return;
      if (S.cq.sel != null && S.cq.recem !== S.cq.sel) { cqPoe(x, S.cq.sel, v, sp0); x.redesenha(); return; }
      // a foto escolhida acabou de ser marcada: o toque noutra parte começa a próxima (para mudar o lugar dela, escolha a foto de novo)
      if (S.cq.sel != null && S.cq.recem === S.cq.sel) { S.cq.sel = null; S.cq.recem = null; S.cq.parte = v; }
      else S.cq.parte = v;
      S.cq.partePt = sp0 ? [sp0[0], sp0[1], S.cq.vista, v] : null;   // (Neon) parte primeiro, foto depois: o número também fica no toque
      x.redesenha();
    }
    else if (/^oa-cq-(gira|tira|conf|confall)$/.test(a)) {
      if (!x.api.pode() || !comecaIe(x, S.vista, S.cq.insp)) return;
      var cd = cadDe(S.vista), dd = cd ? cd.dados : {};
      if (a === 'oa-cq-confall') (S.ie.fotos || []).forEach(function (f) { if (!f.lugar) { var g = sugere(f.legenda, dd); if (g) { f.lugar = g; if (f.n === S.cq.sel) S.cq.recem = f.n; } } });
      else {
        var f = cqFoto(S.cq.sel); if (!f) return;
        if (a === 'oa-cq-gira') { if (!f.lugar) return; f.lugar.ang = semDir(f.lugar) ? 0 : ((Number(f.lugar.ang) || 0) + Number(v) + 360) % 360; }   // o 1º toque mostra a seta (para frente); os outros giram
        else if (a === 'oa-cq-tira') { delete f.lugar; S.cq.recem = null; }
        else { var g2 = sugere(f.legenda, dd); if (!g2) return; f.lugar = g2; S.cq.vista = g2.vista; S.cq.recem = f.n; }   // confirmada: o próximo toque começa outra foto
      }
      S.ieSujo = true; S.ieMsg = ''; x.redesenha(); if (a === 'oa-cq-conf') cqVeSel(false);
    }
    else if (a === 'oa-isalva') salvaInsp(x, S.ieOae);
    else if (a === 'oa-pend-insp' && S.ie) { S.aba = 'insp'; S.insp = S.ieId; x.redesenha(); }   // (revisão da v422) a faixa leva à inspeção em edição (onde as regras pedem o que falta)
    else if (a === 'oa-icancela') { if (S.ieSujo && !window.confirm(S.ieNova ? 'Descartar a nova inspeção?' : 'Descartar as mudanças da inspeção?')) return; var nv = S.ieNova; ieSai(); if (nv) S.insp = ''; x.redesenha(); }
    else if (a === 'oa-imais' && S.ie) { (S.ie[v] = S.ie[v] || []).push(v === 'notas' ? { regiao: '', familia: '', individuais: '', nota: null } : {}); S.ieSujo = true; x.redesenha(); }
    else if (a === 'oa-itira' && S.ie) {
      var ii = Number(b.getAttribute('data-i')), lst = S.ie[v] || [];
      if (v === 'fotos' && lst[ii]) {
        var nf = lst[ii].n, onde = ondeCita(S.ie, nf);
        if (onde.length && !window.confirm('A Fig. ' + nf + ' é citada em: ' + onde.join(', ') + '. Tirar mesmo assim? (O número ' + nf + ' não será usado de novo nesta inspeção; acerte os textos que a citam.)')) return;
        S.ie.fig_max = Math.max(Number(S.ie.fig_max) || 0, nf);
      }
      lst.splice(ii, 1); S.ieSujo = true; x.redesenha();
    }
    else if (a === 'oa-fadd' && S.ie) {
      var z = (fotosDe(S.ieOae) || []).filter(function (q) { return q.id === v; })[0]; if (!z) return;
      if (!noCampo(dLoc(z.em), S.ie)) { x.api.toast('Esta foto é de outro dia (' + dBr(dLoc(z.em)) + '); a ida a campo é de ' + campoTxt(S.ie) + '. Se durou mais de um dia, preencha o "Até".', 7000); x.redesenha(); return; }
      var n2 = proxFig(S.ie); S.ie.fig_max = n2; (S.ieNums0 = S.ieNums0 || {})[n2] = 1;
      (S.ie.fotos = S.ie.fotos || []).push({ n: n2, legenda: 'Fig. ' + n2 + ' - ', arquivo: (z.autor ? z.autor + ' · ' : '') + (z.nome || ''), km: z.km != null ? nBr(z.km, 2) : '', fid: z.id, site: true, data_foto: dLoc(z.em) });
      S.ieSujo = true; x.redesenha();
    }
    else if (a === 'oa-cgrava') cargaGrava(x);
  }
  function muda(x, t) {
    if (/^med\|/.test(t.getAttribute('data-oa-ck') || '')) { var md = t.getAttribute('data-oa-ck').split('|'); if (t.checked) S.medSel = { k: md[1], v: md[2] }; return; }   // v440
    if (t.hasAttribute('data-oa-arq')) { var fl = t.files && t.files[0]; t.value = ''; cargaLe(x, fl); return; }
    if (t.hasAttribute('data-oa-ck') && /^vol\|/.test(t.getAttribute('data-oa-ck'))) {   // v380: as inspeções do volume
      var vk = t.getAttribute('data-oa-ck'), vkk = vk.slice(4), vo = vkk.split('|')[0];
      if (S.vol && !S.vol.ocupado) {
        if (t.checked) { Object.keys(S.vol.sel).forEach(function (q) { if (q.split('|')[0] === vo) delete S.vol.sel[q]; }); S.vol.sel[vkk] = 1; }   // uma inspeção por OAE: a outra da mesma OAE sai
        else delete S.vol.sel[vkk];
        S.vol.msg = ''; S.vol.erro = false; x.redesenha();
      }
      var nv = [].filter.call(document.querySelectorAll('[data-oa-ck]'), function (z) { return z.getAttribute('data-oa-ck') === vk; })[0]; if (nv) nv.focus();
      return;
    }
    if (t.hasAttribute('data-oa-ck')) {
      var ck = t.getAttribute('data-oa-ck'); S.cMarca[ck] = t.checked; x.redesenha();
      var n = [].filter.call(document.querySelectorAll('[data-oa-ck]'), function (z) { return z.getAttribute('data-oa-ck') === ck; })[0]; if (n) n.focus();
      return;
    }
    if (t.hasAttribute('data-oa')) campoMuda(x, t);
  }
  function pagina(x) {
    var p = x.pg(); S.api = x.api; xUlt = x;
    pedSai(p); if (p !== 'oaes-vol') volPara();   // v380: fora da página do volume, a montagem para (v429: e o pedido que ainda não começou ou é o volume)
    if (p !== 'oae:' + S.vista) S.ncVai = null;   // v381: outra página (lista, carga, volume, outra OAE) cancela a abertura pendente da NC
    if (p === 'oaes-carga') { pedVista(x, p); return pagCarga(x); }
    if (p === 'oaes-vol') { pedVista(x, p); return pedBarra(x, p) + pagVol(x); }   // v429 (A2): o pedido de Relatórios e anexos
    if (p.indexOf('oae:') === 0) { var k = p.slice(4); if (S.edOae && S.edOae !== k) { S.ed = null; S.edOae = ''; S.edSujo = false; S.edBad = {}; } if (S.ieOae && S.ieOae !== k) ieSai(); if (S.vista !== k) { S.vista = k; S.aba = 'cad'; S.insp = ''; S.cq = { insp: '', vista: 'planta', sel: null, parte: null, partes: [] }; } pedVista(x, p); return pedBarra(x, p) + pagOae(x, k); }
    pedVista(x, p);
    S.vista = '';
    return lista(x);
  }
  function sujo() { return !!((S.ed && S.edSujo) || (S.ie && S.ieSujo)); }
  function editando() { return !!(S.ed || S.ie || S.cVai); }
  function sai() { if (ARR) arrLimpa(true); volPara(); pedLarga(); cqpPara(); S.ncVai = null; S.ed = null; S.edOae = ''; S.edSujo = false; S.edBad = {}; S.edMsg = ''; S.medSel = null; S.medMuda = ''; S.medGrava = false; ieSai(); }

  // v415 (Campo 2A e 2B): o croqui das fotos das não conformidades, no cartão da NC e na tela da foto (nc-croqui.js). O mesmo desenho
  // da Supervisão › OAEs; o toque nas partes e nos números vem com data-ncq (e não data-s), para a página da Supervisão não pegar o toque
  // v416 (prancha 3A): arrastar o número da foto escolhida (com a lupa acima do dedo) e a bolinha da ponta da seta (gira em qualquer ângulo
  // e "prende" perto dos múltiplos de 15°). Pelo teclado, com o croqui em foco ([data-cqtec]), as setas movem 0,5 m e [ ] giram 15°.
  // Quem desenhou recebe o evento "cq-arrasta" no <svg> (detail: { n, tipo: 'move' | 'gira', x, y, ang, tecla }) e grava como quiser
  var ARR = null, ARR_FIM = 0, cqUlt = null;
  function arrPt(svg, cx, cy) { try { var m = svg.getScreenCTM && svg.getScreenCTM(); if (!m) return null; var p = svg.createSVGPoint(); p.x = cx; p.y = cy; p = p.matrixTransform(m.inverse()); return isFinite(p.x) && isFinite(p.y) ? [p.x, p.y] : null; } catch (e) { return null; } }
  // (Neon) o mesmo limite do desenho (camadaFotos): o número fica a 13K + 2 da beirada da área do croqui
  function arrPrende(p, box, K, ang) {
    var mg = 13 * K + 2, x = Math.min(Math.max(p[0], box[0] + mg), box[2] - mg), y = Math.min(Math.max(p[1], box[1] + mg), box[3] - mg);
    if (ang != null && isFinite(ang)) { var a = ang * Math.PI / 180, dx = 30 * K * Math.cos(a), dy = 30 * K * Math.sin(a); x = Math.min(Math.max(x, box[0] + 2 - dx), box[2] - 2 - dx); y = Math.min(Math.max(y, box[1] + 2 - dy), box[3] - 2 - dy); }   // como em camadaFotos
    return [r1(x), r1(y)];
  }
  function arrBox(svg) { var vb = svg && svg.viewBox && svg.viewBox.baseVal; return vb && vb.width ? [vb.x, vb.y, vb.x + vb.width, vb.y + vb.height] : [0, 0, 860, 520]; }
  function arrInfo(svg) {
    var g = svg && svg.querySelector('[data-cqarr]'); if (!g) return null;
    var a = g.getAttribute('data-ang'), vb = svg.viewBox && svg.viewBox.baseVal;
    return { n: Number(g.getAttribute('data-cqarr')), x: Number(g.getAttribute('data-x')), y: Number(g.getAttribute('data-y')), ang: a === '' || a == null ? null : Number(a), K: Number(g.getAttribute('data-k')) || 1,
      sx: Number(g.getAttribute('data-sx')) || 16, sy: Number(g.getAttribute('data-sy')) || 16, cor: g.getAttribute('data-cor') || LARP, vb: vb && vb.width ? [vb.x, vb.y, vb.width, vb.height] : [0, 0, 860, 520],
      box: (g.getAttribute('data-box') || '').split(' ').map(Number).filter(isFinite).length === 4 ? g.getAttribute('data-box').split(' ').map(Number) : arrBox(svg) };
  }
  function arrManda(svg, d) { if (!d.tecla) ARR_FIM = Date.now(); svg.dispatchEvent(new CustomEvent('cq-arrasta', { bubbles: true, detail: d })); }
  function arrSeta(I, a) {   // o triângulo da seta, como em camadaFotos
    var K = I.K, r = a * Math.PI / 180, t = [I.x + 30 * K * Math.cos(r), I.y + 30 * K * Math.sin(r)], b1 = [I.x + 10 * K * Math.cos(r + 0.55), I.y + 10 * K * Math.sin(r + 0.55)], b2 = [I.x + 10 * K * Math.cos(r - 0.55), I.y + 10 * K * Math.sin(r - 0.55)];
    return 'M' + r1(b1[0]) + ' ' + r1(b1[1]) + 'L' + r1(t[0]) + ' ' + r1(t[1]) + 'L' + r1(b2[0]) + ' ' + r1(b2[1]) + 'Z';
  }
  function arrLupa(e) {
    if (!ARR || ARR.gira || e.pointerType === 'mouse') return;
    var L = ARR.lupa;
    if (!L) {
      L = ARR.lupa = document.createElement('div'); L.className = 'cq-lupa'; L.setAttribute('aria-hidden', 'true');
      var cl = ARR.svg.cloneNode(true); cl.removeAttribute('class'); cl.removeAttribute('role'); cl.removeAttribute('aria-label');
      [].forEach.call(cl.querySelectorAll('[id]'), function (z) { z.setAttribute('id', z.getAttribute('id') + '-lupa'); });   // (Neon) sem id repetido na página
      [].forEach.call(cl.querySelectorAll('[fill^="url(#"]'), function (z) { z.setAttribute('fill', z.getAttribute('fill').replace(/\)$/, '-lupa)')); });
      [].forEach.call(cl.querySelectorAll('[data-cqpin], [data-cqh], .sup-oa-setas path[data-n="' + ARR.I.n + '"]'), function (z) { z.remove(); });   // embaixo do dedo, o lugar (o número vai na cruz)
      L.appendChild(cl); document.body.appendChild(L); ARR.lupaSvg = cl;
    }
    var bw = ARR.svg.getBoundingClientRect().width || 1, upx = ARR.I.vb[2] / bw, lw = 104 * upx / 2.5;
    ARR.lupaSvg.setAttribute('viewBox', r1(ARR.pt[0] - lw / 2) + ' ' + r1(ARR.pt[1] - lw / 2) + ' ' + r1(lw) + ' ' + r1(lw));
    var top = e.clientY - 150; if (top < 8) top = e.clientY + 50;
    L.style.left = Math.round(Math.min(Math.max(e.clientX - 52, 8), (window.innerWidth || 400) - 112)) + 'px'; L.style.top = Math.round(top) + 'px';
  }
  function arrLimpa(volta) {
    if (!ARR) return;
    if (ARR.lupa) ARR.lupa.remove();
    if (ARR.rot) ARR.rot.remove();
    if (volta) [].forEach.call(ARR.mexe || [], function (z) { z.el.setAttribute('transform', z.t0 || ''); if (!z.t0) z.el.removeAttribute('transform'); });
    if (volta && ARR.seta) { if (ARR.setaNova) ARR.seta.remove(); else ARR.seta.setAttribute('d', ARR.seta0); }
    if (volta && ARR.tr) ARR.tr.style.display = '';
    ARR = null;
  }
  document.addEventListener('pointerdown', function (e) {
    if (ARR) arrLimpa(true);   // (Neon) um arrasto que ficou sem fim (janela perdeu o foco, desenho refeito): termina aqui
    var t = e.target; if (!t || !t.closest || (e.pointerType === 'mouse' && e.button !== 0)) return;
    var alvo = t.closest('[data-cqpin], [data-cqh]'), svg = alvo ? alvo.closest('svg') : null, I = svg ? arrInfo(svg) : null;
    if (!I) return;
    var gira = alvo.hasAttribute('data-cqh');
    var mexe = [].map.call(svg.querySelectorAll('[data-cqpin="' + I.n + '"], [data-cqh], .sup-oa-setas path[data-n="' + I.n + '"]'), function (z) { return { el: z, t0: z.getAttribute('transform') }; });
    ARR = { svg: svg, I: I, gira: gira, id: e.pointerId, x0: e.clientX, y0: e.clientY, moveu: false, pt: [I.x, I.y], ang: I.ang, alvo: alvo, tipo: e.pointerType, mexe: mexe };
    if (e.pointerType !== 'mouse') e.preventDefault();
    try { alvo.setPointerCapture(e.pointerId); } catch (er) { /* sem captura */ }
  }, true);
  // no iPhone o arrasto do número não pode rolar a página
  document.addEventListener('touchstart', function (e) { var t = e.target; if (t && t.closest && t.closest('[data-cqpin], [data-cqh]') && t.closest('svg') && arrInfo(t.closest('svg'))) e.preventDefault(); }, { passive: false, capture: true });
  document.addEventListener('pointermove', function (e) {
    if (!ARR || e.pointerId !== ARR.id) return;
    if (!ARR.svg.isConnected) { arrLimpa(false); return; }
    if (!ARR.moveu && Math.hypot(e.clientX - ARR.x0, e.clientY - ARR.y0) < 6) return;
    ARR.moveu = true; e.preventDefault();
    var p = arrPt(ARR.svg, e.clientX, e.clientY), I = ARR.I; if (!p) return;
    if (ARR.gira) {
      var a = (Math.atan2(p[1] - I.y, p[0] - I.x) * 180 / Math.PI + 360) % 360, sn = Math.round(a / 15) * 15;
      if (Math.abs(sn - a) <= 4) a = sn % 360;
      ARR.ang = Math.round(a) % 360;
      var bxx = I.box, hx = Math.min(Math.max(I.x + 42 * I.K * Math.cos(ARR.ang * Math.PI / 180), bxx[0] + 9 * I.K), bxx[2] - 9 * I.K), hy = Math.min(Math.max(I.y + 42 * I.K * Math.sin(ARR.ang * Math.PI / 180), bxx[1] + 9 * I.K), bxx[3] - 9 * I.K);
      ARR.alvo.setAttribute('transform', 'translate(' + r1(hx) + ' ' + r1(hy) + ')');
      var tr = ARR.alvo.querySelector('path'); if (tr && I.ang == null && !ARR.tr) { ARR.tr = tr; tr.style.display = 'none'; }   // a linha tracejada some: a seta apareceu (volta se cancelar)
      if (!ARR.seta) {
        var sv = ARR.svg.querySelector('.sup-oa-setas path[data-n="' + I.n + '"]');
        if (!sv) { var g = ARR.svg.querySelector('.sup-oa-setas'); if (!g) { g = document.createElementNS('http://www.w3.org/2000/svg', 'g'); g.setAttribute('class', 'sup-oa-setas'); var pin = ARR.svg.querySelector('[data-cqpin]'); pin.parentNode.insertBefore(g, pin); }
          sv = document.createElementNS('http://www.w3.org/2000/svg', 'path'); sv.setAttribute('data-n', I.n); sv.setAttribute('fill', I.cor); g.appendChild(sv); ARR.setaNova = true; }
        ARR.seta = sv; ARR.seta0 = sv.getAttribute('d');
      }
      ARR.seta.setAttribute('d', arrSeta(I, ARR.ang));
      if (!ARR.rot) { ARR.rot = document.createElementNS('http://www.w3.org/2000/svg', 'text'); ARR.rot.setAttribute('font-size', r1(11 * I.K)); ARR.rot.setAttribute('font-weight', '700'); ARR.rot.setAttribute('fill', I.cor); ARR.rot.setAttribute('stroke', '#fff'); ARR.rot.setAttribute('stroke-width', '3'); ARR.rot.setAttribute('paint-order', 'stroke'); ARR.svg.appendChild(ARR.rot); }
      var rx = hx + 12 * I.K, ry = hy - 10 * I.K;
      if (rx + 34 * I.K > bxx[2]) rx = hx - 46 * I.K; if (ry - 11 * I.K < bxx[1]) ry = hy + 22 * I.K;   // (Neon) o ângulo não sai do desenho
      rx = Math.min(Math.max(rx, bxx[0] + 4), bxx[2] - 34 * I.K); ry = Math.min(Math.max(ry, bxx[1] + 13 * I.K), bxx[3] - 4);
      ARR.rot.setAttribute('x', r1(rx)); ARR.rot.setAttribute('y', r1(ry)); ARR.rot.textContent = ARR.ang + '°';
    } else {
      ARR.pt = arrPrende(p, I.box, I.K, I.ang);
      var dx = r1(ARR.pt[0] - I.x), dy = r1(ARR.pt[1] - I.y);
      ARR.mexe.forEach(function (z) { z.el.setAttribute('transform', (z.t0 ? z.t0 + ' ' : '') + 'translate(' + dx + ' ' + dy + ')'); });
      arrLupa(e);
    }
  }, true);
  function arrSolta(e, cancela) {
    if (!ARR || e.pointerId !== ARR.id) return;
    var A0 = ARR, I = A0.I;
    if (cancela || !A0.moveu) {
      arrLimpa(true);
      // um toque sem arrastar: na bolinha sem seta, a seta aparece (para frente); no número, no celular, vale o toque de sempre (o click)
      if (!cancela && A0.gira && I.ang == null) arrManda(A0.svg, { n: I.n, tipo: 'gira', ang: 0 });
      else if (!cancela && !A0.gira && A0.tipo !== 'mouse') { ARR_FIM = 0; A0.alvo.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, clientX: e.clientX, clientY: e.clientY, detail: 1 })); ARR_FIM = Date.now(); }
      return;
    }
    e.preventDefault();
    var d = A0.gira ? { n: I.n, tipo: 'gira', ang: A0.ang } : { n: I.n, tipo: 'move', x: r1(A0.pt[0]), y: r1(A0.pt[1]) };
    arrLimpa(false);
    arrManda(A0.svg, d);
  }
  document.addEventListener('pointerup', function (e) { cqUlt = { x: e.clientX, y: e.clientY, t: Date.now(), svg: e.target && e.target.closest ? e.target.closest('svg') : null }; arrSolta(e, false); }, true);
  document.addEventListener('pointercancel', function (e) { arrSolta(e, true); }, true);
  document.addEventListener('lostpointercapture', function (e) { if (ARR && e.pointerId === ARR.id) setTimeout(function () { if (ARR && e.pointerId === ARR.id) arrLimpa(true); }, 0); }, true);
  window.addEventListener('blur', function () { if (ARR) arrLimpa(true); });
  document.addEventListener('visibilitychange', function () { if (document.hidden && ARR) arrLimpa(true); });
  // o click que vem depois do arrasto não escolhe nem solta a foto
  document.addEventListener('click', function (e) {
    if (!ARR_FIM || Date.now() - ARR_FIM >= 450) { ARR_FIM = 0; return; }
    var t = e.target; if (t && t.closest && !t.closest('.sup-oa-svg, .ncq-svg, .sup-oa-svgw')) return;   // (Neon) o resto da tela continua respondendo
    ARR_FIM = 0; e.preventDefault(); e.stopPropagation();
  }, true);
  document.addEventListener('keydown', function (e) {
    var w = document.activeElement; if (!w || !w.getAttribute || !w.getAttribute('data-cqtec') || e.altKey || e.ctrlKey || e.metaKey) return;
    var svg = w.querySelector('svg'), I = svg ? arrInfo(svg) : null; if (!I) return;
    var k = e.key, d = null, mx = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[k];
    if (mx) { var pk = arrPrende([I.x + mx[0] * 0.5 * I.sx, I.y + mx[1] * 0.5 * I.sy], I.box, I.K, I.ang); d = { n: I.n, tipo: 'move', tecla: true, x: pk[0], y: pk[1] }; }
    else if (k === '[' || k === ']') d = { n: I.n, tipo: 'gira', tecla: true, ang: I.ang == null ? 0 : ((I.ang + (k === ']' ? 15 : -15)) % 360 + 360) % 360 };
    if (!d) return;
    e.preventDefault(); e.stopPropagation();
    arrManda(svg, d);
  }, true);
  // o ponto (no desenho) do toque que acabou de acontecer no elemento b (o click da Supervisão não traz o evento)
  function cqToquePt(b) { var svg = b && b.closest ? b.closest('svg') : null; if (!svg || !cqUlt || cqUlt.svg !== svg || Date.now() - cqUlt.t > 1200) return null; var p = arrPt(svg, cqUlt.x, cqUlt.y); return p ? arrPrende(p, arrBox(svg), S.cq.k || 1) : null; }
  // a Supervisão › OAEs recebe o arrasto da foto escolhida
  document.addEventListener('cq-arrasta', function (ev) {
    var svg = ev.target, d = ev.detail || {}, x = xUlt, C = S.cq;
    if (!x || !svg || !svg.closest || !svg.closest('.sup-oa-cqd')) return;
    if (C.sel == null || d.n !== C.sel || S.grav || !x.api.pode()) { x.redesenha(); return; }   // (Neon) sem gravar, o desenho volta ao lugar de verdade
    if (cqVelho(svg)) { C.sel = null; C.recem = null; C.parte = null; x.api.toast('A inspeção mudou (salva ou refeita em outro aparelho): o croqui foi atualizado. Escolha a foto de novo.', 6000); x.redesenha(); return; }
    if (!comecaIe(x, S.vista, C.insp)) { x.redesenha(); return; }
    var f = cqFoto(C.sel); if (!f || !f.lugar) { x.redesenha(); return; }
    if (d.tipo === 'gira') { f.lugar = JSON.parse(JSON.stringify(f.lugar)); f.lugar.ang = ((Math.round(Number(d.ang) || 0) % 360) + 360) % 360; }
    else { var lv = lugarLivre(C.partes || [], C.vista, Number(d.x), Number(d.y), C.esc || [16, 16], null, f.lugar); if (!lv) { x.redesenha(); return; } f.lugar = lv; }
    S.ieSujo = true; S.ieMsg = ''; C.selDe = cqTag(); C.recem = null;
    x.redesenha();
    if (d.tecla) refoca('.sup-pg .sup-oa-cqd [data-cqtec]', '.sup-oa-cqd');
  });

  var CQX = { esc: function (t) { return String(t == null ? '' : t).replace(/[&<>"']/g, function (ch) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]; }); } };
  var CQ_CORTE = { planta: [0, 40, 860, 350], inferior: [0, 40, 860, 350], elev_le: [0, 40, 860, 395], elev_ld: [0, 40, 860, 395], secao: [120, 100, 620, 345] };
  var campoCroqui = {
    vistas: VISTAS.slice(),
    // o desenho: d = o cadastro (dados.croqui e dados.ident) ou {} (croqui simples pelas medidas da OAE); op como em croquiSvg; op.corta
    // tira o título e os quadros de texto (a tela pequena só mostra a ponte)
    svg: function (o, d, op) {
      if (op && op.corta) op.corteBox = CQ_CORTE[op.vista] || null;   // (Neon) os números e as setas ficam dentro do recorte
      var h = croquiSvg(CQX, o, d || {}, false, op).replace(/ data-s="oa-cq-p"/g, ' data-ncq="p"').replace(/ data-s="oa-cq-sel"/g, ' data-ncq="n"');
      var vb = op && op.corta ? CQ_CORTE[op.vista] : null;
      return vb ? h.replace(/viewBox="0 0 860 520"/, 'viewBox="' + vb.join(' ') + '"') : h;
    },
    corte: function (v) { return (CQ_CORTE[v] || [0, 0, 860, 520]).slice(); },
    lugarTxt: lugarTxt, vistaTxt: vistaTxt, semDir: semDir, chave: chave,
    // v416 (3A): o lugar livre do toque e do arrasto; a escala (unidades por metro) e o "perto do" com o nome por extenso do campo
    livre: lugarLivre, escala: function (o, d, v) { return escala(o, d || {}, v); }, perto: pertoTxt, toquePt: function (svg, cx, cy, K) { var p = arrPt(svg, cx, cy); return p ? arrPrende(p, arrBox(svg), K || 1) : null; },
    olhaTxt: function (l, d) { return olhaTxt(l, (d && d.croqui) || {}); },
    // (Neon) a marcação ainda bate com o desenho de hoje? (o cadastro pode ter mudado depois: menos vãos ou pilares). O mesmo teste do PDF
    vale: function (o, d, l) { return cqpVale(cqpPartesM(CQX, o, d || {}), l); },
    simples: function (d) { var c = (d && d.croqui) || {}; return !(Number(c.apoios) > 0 || Number(c.vigas) > 0 || Number(c.pilares) > 0); },
    // o PDF "Croqui das fotos" das NCs da OAE: fotos = [{ n, lugar, legenda }] (legenda "Fig. n - SERVIÇO - nota"); só as vistas com foto
    // e a relação das fotos no fim. Volta { blob, resumo }
    pdf: function (o, d, fotos, op) {
      op = op || {};
      var s = { fotos: fotos, data: op.data, rotulo: op.rotulo || 'Fotos das não conformidades', semSugestao: true },   // (Neon) a foto da NC sem lugar não ganha lugar "sugerido" pela nota
         vale = op.vale || function () { return true; };
      return cqpPdf(CQX, o, s, d || {}, { pag: 'a4', rel: true, pular: true, rod: op.rod || 'Croqui das fotos das NCs' }, op.msg || function () {}, vale);
    }
  };
  // v423 (O11/F8): reabrir na OAE, na inspeção de onde a NC foi aberta
  // a janela da Medição da supervisora zera tudo ao abrir: o pedido fica guardado e vale logo depois desse zera
  var voltaPend = null;
  function volta(k, insp, aba, iaba) { if (!k) { voltaPend = null; return; } voltaPend = { k: k, insp: insp || '', aba: aba === 'croqui' ? 'croqui' : 'insp', iaba: iaba ? String(iaba) : '' }; }
  function voltaAplica() { var v = voltaPend; voltaPend = null; if (!v) return; S.vista = v.k; S.aba = v.aba; S.insp = v.insp; if (v.iaba) S.iaba = v.iaba; S.cq = { insp: '', vista: 'planta', sel: null, parte: null, partes: [] }; }
  // ---------------- v429 (A2, prancha Sup 44): "Montar o PDF ›" de Relatórios e anexos (passo 3 da Medição da supervisora)
  // O pedido vem de supervisora.js: { n, prod, tipo: 'p14' | 'p09' | 'vol', k, id, sel: ['k|id'], rot, entrega(res, msg) → Promise(texto) }.
  // A página abre na inspeção (P14A), no cadastro (P09) ou no volume com exatamente as inspeções do mês, e o PDF do site começa sozinho,
  // com as mesmas travas, releituras e mensagens de hoje. Pronto, o arquivo é salvo como sempre e vai para ped.entrega (Drive da medição
  // e med_sup_pdf), com as versões da inspeção e do cadastro usadas. Sem pedido (o uso normal da página da OAE), nada muda.
  var PED = null;
  var PED_VIVO = { abrir: 1, espera: 1, montando: 1, monta: 1, envia: 1 };
  function pede(p) { PED = p ? Object.assign(p, { ses: S.ses, fase: 'abrir', msg: 'Abrindo a ' + (p.tipo === 'vol' ? 'página do volume' : 'OAE') + '…' }) : null; return PED; }
  function pedPg(P) { return P.tipo === 'vol' ? 'oaes-vol' : 'oae:' + P.k; }
  function pedDe() { return PED && PED.ses === S.ses ? PED : null; }
  // a página do pedido: a inspeção (P14A) ou o cadastro (P09); o volume espera a lista (pedTenta)
  // (Neon, v429) a OAE (ou a lista, no volume) é lida de novo no banco ao abrir pelo pedido: o que estava guardado nesta aba pode ser de
  // antes de outro aparelho mudar a OAE; a montagem só começa quando essa leitura chega (pedTenta)
  function pedVista(x, p) {
    var P = pedDe(); if (!P) return;
    if (!PED_VIVO[P.fase] && p !== pedPg(P)) { PED = null; return; }   // terminou e a pessoa saiu: a barra some
    if (p === pedPg(P)) P.fora = false; else if (PED_VIVO[P.fase]) P.fora = true;   // (Neon, 2ª) saiu pela própria página das OAEs ("‹ OAEs", outra OAE): some ao terminar
    if (P.fase !== 'abrir' || p !== pedPg(P)) return;
    if (P.tipo === 'p14') { S.aba = 'insp'; S.insp = P.id; S.iaba = 'notas'; } else if (P.tipo === 'p09') { S.aba = 'cad'; S.insp = ''; }
    P.fase = 'espera'; P.msg = 'Lendo ' + (P.tipo === 'vol' ? 'as OAEs' : 'a OAE') + ' no banco…';
    if (P.tipo === 'vol') carregaLista(x, true); else carregaOae(x, P.k, true);
  }
  // saiu da página do pedido antes de a montagem começar, ou com o volume montando (o volume para junto, volPara): o pedido para.
  // O P09 e o P14A que já estão montando seguem (a montagem não depende da página) e o envio também
  function pedSai(p) {
    var P = pedDe(); if (!P || p === pedPg(P)) return;
    if (P.fase === 'abrir' || P.fase === 'espera' || P.fase === 'montando' || (P.tipo === 'vol' && P.fase === 'monta')) {
      P.fase = 'erro'; P.msg = 'Parou: a página ' + (P.tipo === 'vol' ? 'do volume' : 'da OAE') + ' foi trocada antes de terminar. Toque de novo em "Montar o PDF ›".'; pedAviso(P);
    }
  }
  // saiu das páginas das OAEs (Voltar, outra página da Supervisão): o pedido que não começou ou o volume param; o terminado sai; o que
  // segue (P09 e P14A montando, envio) some ao terminar, para a barra não voltar quando a OAE for aberta depois
  function pedLarga() { var P = pedDe(); if (!P) return; pedSai(''); if (!PED_VIVO[P.fase]) PED = null; else P.fora = true; }
  function pedSolta(P) { if (P.fora && PED === P) PED = null; }
  function pedErro(x, P, t) { P.fase = 'erro'; P.msg = t; pedMsg(x, P, t, true); }
  function pedTenta(x) {
    var P = pedDe(); if (!P || P.fase !== 'espera' || x.pg() !== pedPg(P)) return;
    if (S.ed || S.ie) return pedErro(x, P, 'Há uma edição aberta nesta página: salve ou descarte e toque de novo em "Montar o PDF ›" em Relatórios e anexos.');
    if ((S.rel && S.rel.ocupado) || (S.vol && S.vol.ocupado) || (S.cqp && S.cqp.ocupado)) return pedErro(x, P, 'Outro arquivo está sendo montado: espere terminar e toque de novo em "Montar o PDF ›".');
    if (P.tipo === 'vol') {
      if (S.lendo) return;   // (Neon, v429) a leitura de pedVista: a lista de agora, não a guardada
      if (S.listaErr) return pedErro(x, P, 'Não deu para ler as OAEs (' + S.listaErr + ').');
      if (!S.lista) return;   // a página do volume pede a lista; ao chegar, redesenha e tenta de novo
      var tem = {}; volInsp(x).forEach(function (r) { tem[r.k + '|' + r.id] = 1; });
      var fora = P.sel.filter(function (q) { return !tem[q]; });
      if (fora.length) return pedErro(x, P, (fora.length === 1 ? 'Uma inspeção do mês não está' : fora.length + ' inspeções do mês não estão') + ' mais no banco (ou a OAE ficou com cadastro incompleto): confira em Nossa medição.');
      var sel = {}; P.sel.forEach(function (q) { sel[q] = 1; });
      S.vol = { sel: sel, capa: '', ocupado: false, msg: '' };
    } else {
      var st = S.oae[P.k] || {};
      if (st.lendo) return;   // (Neon, v429) a leitura de pedVista (carregaOae redesenha ao chegar)
      if (st.erro) return pedErro(x, P, 'Não deu para ler esta OAE (' + st.erro + ').');
      if (!st.rows || !fotoCompleta(P.k)) return;   // espera a leitura (carregaOae redesenha)
      if (!acha(x, P.k)) return pedErro(x, P, 'Esta OAE não está mais no site.');
      if (P.tipo === 'p14' && !inspsDe(P.k).some(function (r) { return r.id === P.id; })) return pedErro(x, P, 'Esta inspeção não está mais no banco: confira em Nossa medição.');
      if (P.tipo === 'p14') { S.aba = 'insp'; S.insp = P.id; }   // (Neon, 2ª) a página mostra a inspeção que vai sair no PDF
    }
    P.fase = 'montando'; P.msg = 'Montando o PDF (o andamento aparece abaixo)…';
    if (P.tipo === 'p14') relMonta(x, P.k, P.id, 'pdf'); else if (P.tipo === 'p09') p09Monta(x, P.k, 'pdf'); else volMonta(x, 'pdf');
    if (P.fase === 'montando') pedErro(x, P, 'Não deu para começar a montagem: toque de novo em "Montar o PDF ›".');
  }
  // dentro de relMonta, p09Monta e volMonta: o pedido desta montagem (ou null, o uso normal). O volume confere as inspeções escolhidas
  function pedPega(tipo, k, id, esc) {
    var P = pedDe(); if (!P || P.fase !== 'montando' || P.tipo !== tipo || (tipo !== 'vol' && P.k !== k) || (tipo === 'p14' && P.id !== id)) return null;
    if (tipo === 'vol') { var a = esc.map(function (r) { return r.k + '|' + r.id; }).sort().join(','), b = P.sel.slice().sort().join(','); if (a !== b) { P.fase = 'erro'; P.msg = 'As inspeções do volume não são as do mês: toque de novo em "Montar o PDF ›".'; return null; } }
    P.fase = 'monta'; return P;
  }
  // o fim da montagem (erro, parada ou salvamento) chega ao pedido; o envio começou antes de salvar e segue sozinho
  function pedFim(P, f0) { return function (t, erro) { if (PED === P && P.fase === 'monta') { P.fase = erro ? 'erro' : 'fim'; P.msg = erro ? (t || 'A montagem parou.') : 'O PDF saiu, mas não foi para o Drive da medição.'; pedSolta(P); pedAviso(P); } return f0(t, erro); }; }
  function pedVers(k, id) { var ri = id ? inspsDe(k).filter(function (z) { return z.id === id; })[0] : null, rc = cadDe(k); return { k: k, id: id || '', vI: ri ? ri.versao || 0 : null, vC: rc ? rc.versao || 0 : -1 }; }
  function pedEntrega(x, P, nm, blob, pags, vers) {
    if (!P || PED !== P || P.fase !== 'monta') return;
    P.fase = 'envia'; pedMsg(x, P, 'Preparando o envio ao Drive da medição…');
    Promise.resolve().then(function () { return P.entrega({ blob: blob, nome: nm, paginas: pags, vers: vers }, function (t) { if (PED === P && P.fase === 'envia') pedMsg(x, P, t); }); })
      .then(function (t) { if (PED !== P) return; P.fase = 'pronto'; pedSolta(P); pedMsg(x, P, t || 'PDF final da ' + P.n + 'ª: pronto', true); },
        function (e) { if (PED !== P) return; P.fase = 'erro'; pedSolta(P); pedMsg(x, P, (e && e.message) || 'Não deu para enviar ao Drive da medição.', true); });
  }
  function pedAqui(x, P) { return !!x && x.pg() === pedPg(P) && (P.tipo === 'vol' || S.vista === P.k); }
  function pedAviso(P) { if (P.aoMudar) { try { P.aoMudar(); } catch (e) { } } }
  function pedMsg(x, P, t, fim) {
    P.msg = t; var aqui = pedAqui(x, P), el = aqui ? document.getElementById('oa-ped-st') : null;
    if (el) { el.textContent = t; el.classList.toggle('sup-falta', P.fase === 'erro'); var bx = el.closest('.sup-oa-ped'); if (bx) { bx.classList.toggle('erro', P.fase === 'erro'); bx.classList.toggle('ok', P.fase === 'pronto'); } }
    if (fim && !aqui) x.api.toast(t, 9000);   // quem saiu da página fica sabendo
    pedAviso(P);
  }
  function pedBarra(x, p) {
    var P = pedDe(); if (!P || p !== pedPg(P)) return '';
    if (PED_VIVO[P.fase] && P.fase !== 'envia') setTimeout(function () { pedTenta(x); }, 0);
    var er = P.fase === 'erro', ok = P.fase === 'pronto';
    return '<div class="sup-oa-ped' + (er ? ' erro' : ok ? ' ok' : '') + '" role="region" aria-label="PDF final da ' + P.n + 'ª"><span><b>PDF final da ' + P.n + 'ª · ' + x.esc(P.rot || '') + '</b>' +
      '<span id="oa-ped-st" class="sup-st' + (er ? ' sup-falta' : '') + '" role="status">' + x.esc(P.msg || '') + '</span></span>' +
      '<button type="button" class="btn small" data-s="pg" data-v="anx">‹ Voltar a Relatórios e anexos</button></div>';
  }
  window.SupOaes = { volta: volta, pede: pede, pedido: function () { var P = pedDe(); return P && PED_VIVO[P.fase] ? P : null; }, candidatos: candidatos, areaP09: areaP09, janela: cqpAberta, kmNum: kmNum, incMotivo: incMotivo, pagina: pagina, acao: acao, muda: muda, campo: campoMuda, conta: conta, zera: zera, sujo: sujo, editando: editando, sai: sai, podeSair: podeSair, elementos: elementos, elemGrupo: elemGrupo, croquiCampo: campoCroqui,
    _t: { rele: function (k) { if (TESTE && xUlt) carregaOae(xUlt, k, true); }, fotoJpg: function (b) { return TESTE ? fotoJpg(b) : null; }, nLe: nLe, nBr: nBr, medidas: medidas, croquiSvg: croquiSvg, cqpPlano: cqpPlano, cqpPdf: cqpPdf, cqpRelA4: cqpRelA4, cqpRelA3: cqpRelA3, oaes: oaes, poe: poe, notaN: notaN, notaFinal: notaFinal, sugere: sugere, nomeBase: nomeBase, fidAuto: fidAuto, olhaTxt: olhaTxt, figsCitadas: figsCitadas, grupoDoDano: grupoDoDano, elemDoDano: elemDoDano, ncPre: ncPre, elTxt: elTxt, evVale: evVale, evFoto: evFoto, figsCol: figsCol,
      // (v411, 4ª) só para os testes: um retrato do estado (nada aqui muda o estado)
      estado: function (k) { if (!TESTE) return null; var st = S.oae[k] || {}, P2 = function (o) { return JSON.parse(JSON.stringify(o || {})); }, P = function (z) { return z ? { k: z.k, id: z.id, ocupado: !!z.ocupado, msg: z.msg || '' } : null; };
        var cr = cadDe(k);
        return { ses: S.ses, aba: S.aba, insp: S.insp, cqInsp: S.cq.insp, cqSel: S.cq.sel, ie: !!S.ie, ieId: S.ieId, ieSujo: !!S.ieSujo, cqp: P(S.cqp), rel: P(S.rel), vv: k && S.cq.insp ? versoesDe(k, S.cq.insp) : null, lendo: st.lendo || 0, erro: st.erro || '', rev: st.rev == null ? null : st.rev, piso: pisoDe(k), duvida: !!st.duvida, completa: fotoCompleta(k), cqSelDe: S.cq.selDe || null, entregue: !!(S.cqp && S.cqp.entregue),
          adiado: !!(fpVai && fpVai.S === S), cadDe: cr && cr.dados && cr.dados.croqui ? cr.dados.croqui.de || '' : '', relMsg: S.rel ? S.rel.msg || '' : '',
          vers: (st.rows || []).reduce(function (m, r) { m[r.id] = r.versao || 0; return m; }, {}) }; } } };
})();
