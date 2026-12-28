/* v373 (F5, 11/12/2026; prancha Sup 31): "Pacote para o SEI" e "Entregue", na Medição da supervisora (CT 393).
   Uma lista do que vai no processo SEI da medição, com o estado de cada peça e a ação:
     - os relatórios (PDF final de cada um, feito na página Anexos);
     - a planilha da medição (o Excel montado em Nossa medição nesta aba, ou escolhido aqui, e o PDF dela);
     - as DIPs em PDF, montadas aqui a partir da Equipe e DIPs (com as assinaturas guardadas), que podem ir como anexo do P01;
     - a carta de encaminhamento (CARTA ALT, Word no modelo 081-2026 da Magna/Enecon) e o texto do ofício do SEI para copiar;
     - o check list dos 21 itens (Word), com as marcas da série 43ª a 46ª;
     - as certidões da Magna e da Enecon (validade de ART e certidões; PDF enviado aqui) e a ART do 393;
     - o .zip com as pastas do SEI (o .zip é o da página Anexos, anxZip, com as pastas a mais).
   E o registro "entregue": o número do processo SEI e a data do protocolo (ver entregaGravar).
   Estudo do ofício e do check list: revisoes/2026-12-11-caminho-medicao/f5/estudo.md.
   Carregado só ao abrir a página (supervisora.js, pacPg); o modelo da carta (sup-pacote-carta.js) só ao gerar a carta.

   var P = window.SupPacote(X); P.pagina(); P.acao(a, botao); P.muda(input); P.entregue(n)
   X: a ponte com o supervisora.js (pacCtx): api, esc, tit, extenso, desenha, ir, meds, msCarrega, msErr, msUlt, msRasc, msConta,
      relRef, relN, rels, p14St, relZero, relNomeBase, ANX_ZIP, anxPdf, anxVelho, anxOcupa, anxEnv, anxPode, anxLer, anxMeds, anxDaSup,
      anxSess, anxBaixa, anxNomeVer, anxTam, anxEnviar, anxZip, anxProg, anxCel, CERTS, certSit, hist, eqAtual, OBJETO, msXl, s93, val,
      comPdf, comRel, faltas */
(function (raiz) {
  'use strict';
  var MESES = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
  // o check list da 46ª (SEI 25715983): requisito, marca (s = sim, n = não, na = não se aplica), o documento que atende e a norma.
  // As marcas são as mesmas da 43ª à 46ª; a coluna OBS levava o número SEI de cada documento, que só existe depois de subir.
  var NORMA_MAN = (function (i) { return 'Item ' + i + ' do Manual de Diretrizes para Gestão, Acompanhamento e Fiscalização de Contratos no âmbito do DNIT aprovado pela Resolução n° 20, de 30 de dezembro de 2020.'; });
  var OBS_RDO = 'OBS: O Diário de obras se aplica apenas aos contratos da Diretoria de Infraestrutura Rodoviária.';
  var CK21 = [
    ['Carta/Ofício emitido pela contratada encaminhando a documentação da medição para a análise do Fiscal Técnico OU Ofício de encaminhamento da medição emitido pelo Fiscal ou Supervisor da Unidade Local.', 's', 'doc. 01 · ofício ou carta de encaminhamento', NORMA_MAN('6.1.1')],
    ['Medição elaborada pela Contratada, contendo os quantitativos de Mão de Obra para os serviços executados no período e os valores (R$) oriundos da planilha de quantidades e preços unitários do contrato.', 's', 'doc. 02 · medição', NORMA_MAN('6.1.1')],
    ['Planilha da Memória de Cálculo.', 's', 'doc. 02 · medição', 'Anexo I, da IN/DNIT n° 57/2021.'],
    ['Prévia da Planilha de Cálculo de Retenção do ISSQN', 'na', '', NORMA_MAN('6.1.1') + '\nAnexo VI, da IN/DNIT n° 57/2021.'],
    ['Relatório Mensal de Acompanhamento de Programas Ambientais, elaborada pela Supervisora.', 'na', '', 'Contrato 508/2011 firmado entre o DNIT e o Consórcio Ambiental BR-230/422/PA.'],
    ['Parecer do Fiscal do contrato aprovando o Relatório Mensal. (Aceite dos Serviços)', 'na', '', NORMA_MAN('6.1.3')],
    ['Cronograma físico-financeiro.', 's', 'Apresentado na Medição · doc. 02', 'Contrato 508/2011 firmado entre o DNIT e o Consórcio Ambiental BR-230/422/PA.'],
    ['O Boletim de Desempenho Parcial (BDP) preenchido pelo Engenheiro Fiscal do Contrato.', 's', 'BDP do fiscal no SEI', 'Art. 13, da IN/DNIT n° 57/2021.'],
    ['Relatório Pluviométrico do Período da Medição.', 's', 'Apresentado na Medição · doc. 02', 'Anexo I, da IN/DNIT n° 57/2021.\n' + OBS_RDO],
    ['Diário de Obra.', 's', 'Apresentado na Medição · doc. 02', 'Anexo I, da IN/DNIT n° 57/2021.\n' + OBS_RDO],
    ['Relatório de Avanço Físico da Obra.', 'na', '', 'Anexo I, da IN/DNIT n° 57/2021.\n' + OBS_RDO],
    ['Relatório Fotográfico.', 's', 'Apresentado na Medição · doc. 02', 'Anexo I, da IN/DNIT n° 57/2021.'],
    ['Relatório de Índice de Efetividade do PGQ.', 'na', '', 'Anexo I, da IN/DNIT n° 57/2021.\n' + OBS_RDO],
    ['Curva S.', 's', 'doc. 02 · medição', 'Art. 21, da IN/DNIT n° 57/2021, conforme Anexo V.\nAnexo IV, da IN/DNIT n° 57/2021.'],
    ['Declaração de Obrigações Trabalhista', 's', 'Apresentado na Medição · doc. 02', 'Anexo II, da IN/DNIT n° 57/2021 com procuração do Representante Legal, se for o caso.'],
    ['Certidão Negativa de Débitos Trabalhistas e Previdenciários', 's', 'certidões Enecon e Magna e relatórios', NORMA_MAN('5.1.2.1')],
    ['Comprovante de pagamento do FGTS.', 's', 'certidões Enecon e Magna e relatórios', NORMA_MAN('5.1.2.1')],
    ['Comprovante de pagamento do INSS.', 's', 'certidões Enecon e Magna e relatórios', NORMA_MAN('5.1.2.1')],
    ['Consulta CEIS.', 'n', '', NORMA_MAN('5.1.2.1')],
    ['Anotação de Responsabilidade Técnica — ART do residente/Preposto responsável pelos serviços contratados.', 's', 'ART do 393', NORMA_MAN('6.1.1')],
    ['Formulário de Justificativa', 's', 'formulário do fiscal no SEI', 'FORMULÁRIO DE JUSTIFICATIVAS (Art. 7 § 1°)']
  ];
  var OBJ_SEI = 'Execução dos Serviços Técnicos Especializados de Supervisão e Apoio à Fiscalização na Execução das Ações de Manutenção e Restauração Rodoviária na Rodovia BR-230/PA, sob a jurisdição da Unidade Local de Altamira.';
  // quem assina a carta (o do modelo 081-2026) e o destinatário sugerido (o fiscal que abre o processo: ofícios da 43ª à 46ª)
  var CARTA = { assina: 'BRUNO CAVALCANTE MARQUES', cargo: 'Coordenador-Geral do Contrato nº 393/2022', fiscal: 'Paulo Roberto Fontes da Silva', processoBase: '50602.003972/2021-88' };
  var CSS =
    '.pac-g{display:grid;grid-template-columns:minmax(0,3fr) minmax(0,2fr);gap:20px;align-items:start}@media (max-width:1000px){.pac-g{grid-template-columns:1fr}}' +
    '.pac-card{border:1px solid var(--line);border-radius:12px;background:var(--panel);padding:12px 14px;min-width:0}.pac-card h4{margin:0 0 6px;font-size:14px}.pac-card h4 small{font-weight:500;color:var(--ink-3);font-size:12px;margin-left:4px}' +
    '.pac-l{list-style:none;margin:0;padding:0}.pac-li{display:grid;grid-template-columns:26px minmax(0,1fr) auto;gap:2px 12px;align-items:start;padding:14px 0;border-top:1px solid var(--line-2)}.pac-li:first-child,.pac-av+.pac-li{border-top:0}' +
    '.pac-li>.sup-anx-ic{width:22px;height:22px;border-radius:50%;box-sizing:border-box}.pac-li>.sup-anx-ic:not(.ok):not(.falta){border:1.5px solid #B9C2D3}.pac-t{grid-column:2;min-width:0;display:flex;flex-direction:column;gap:2px}.pac-t b{font-size:15px;font-weight:600}.pac-t small{font-size:13px;color:var(--ink-3);line-height:1.4;overflow-wrap:anywhere}.pac-t small b{font-size:13px}.pac-t .pac-f{color:var(--ink-2)}.pac-t .pac-f b:not(.sup-falta){color:var(--ink-2)}' +
    '.pac-li>.sup-sel{grid-column:3;grid-row:1;margin-top:1px}.pac-av .sup-tira{margin:4px 0}@media (max-width:700px){.pac-li{grid-template-columns:26px minmax(0,1fr)}.pac-li>.sup-sel{grid-column:2;grid-row:auto;justify-self:start;margin:6px 0 0;white-space:normal}}' +
    '.pac-ac{grid-column:2/-1;display:flex;flex-wrap:wrap;gap:6px;align-items:center;margin-top:8px}.pac-ac input[type=text]{min-height:32px;width:80px;padding:2px 8px;border:1px solid var(--line);border-radius:7px;font:inherit;font-size:13px}' +
    '.pac-ac label.lb{display:inline-flex;gap:6px;align-items:center;font-size:12.5px;color:var(--ink-2)}.pac-sub{grid-column:2/-1;margin:10px 0 0;padding:0;list-style:none;border:1px solid var(--line-2);border-radius:8px}' +
    '.pac-sub li{display:flex;flex-wrap:wrap;gap:4px 10px;align-items:center;padding:6px 10px;border-top:1px solid var(--line-2);font-size:12.5px}.pac-sub li:first-child{border-top:0}.pac-sub li>span:first-child{flex:1 1 200px;min-width:0}' +
    '.pac-sub small{display:block;color:var(--ink-3);font-size:11.5px;overflow-wrap:anywhere}.pac-sub label.lb{display:inline-flex;gap:6px;align-items:center;color:var(--ink-2)}.pac-sub input[type=date]{min-height:32px;padding:2px 6px;border:1px solid var(--line);border-radius:7px;font:inherit;font-size:12.5px;background:var(--surface,#fff);color:var(--ink)}.pac-li p.pac-cx{grid-column:2/-1;margin:10px 0 0}.pac-ct{display:flex;flex-wrap:wrap;gap:6px 10px;align-items:center}.pac-ct.lin{flex-basis:100%}.pac-ck td{font-size:12px}.pac-ck td.m{text-align:center;font-weight:800}' +
    '.pac-zip{margin:0;padding:10px 12px;border-radius:8px;background:#F7F8FA;border:1px solid var(--line-2);font:12px/1.55 ui-monospace,Consolas,monospace;white-space:pre;overflow:auto;color:var(--ink-2)}' +
    '.pac-ent{margin-top:14px}.pac-ent-f{display:flex;flex-wrap:wrap;gap:8px 12px;align-items:flex-end}.pac-ent-f label{display:flex;flex-direction:column;gap:3px;font-size:12px;font-weight:600;color:var(--ink-3)}' +
    '.pac-ent-f input{min-height:36px;padding:2px 10px;border:1px solid var(--line);border-radius:8px;font:inherit;font-size:14px}.pac-ent-f input[data-pac-ent=proc]{width:210px}' +
    '.pac-ent-ok{display:flex;flex-wrap:wrap;gap:8px 14px;align-items:center}.pac-ent-ok b{font-size:15px}.pac-topo{display:flex;flex-wrap:wrap;gap:8px;align-items:center}.pac-topo select{min-height:36px}' +
    '.pac-prog{margin:8px 0 0;font-size:13px;color:var(--dnit)}.pac-prog:empty{display:none}';
  function css() { if (document.getElementById('sup-pac-css')) return; var s = document.createElement('style'); s.id = 'sup-pac-css'; s.textContent = CSS; document.head.appendChild(s); }
  function z2(v) { return (v < 10 ? '0' : '') + v; }
  function hoje() { var d = new Date(); return d.getFullYear() + '-' + z2(d.getMonth() + 1) + '-' + z2(d.getDate()); }
  function dBr(iso) { var m = /^(\d{4})-(\d{2})-(\d{2})/.exec(iso || ''); return m ? m[3] + '/' + m[2] + '/' + m[1] : ''; }
  function dinheiro(v) { return typeof v === 'number' && isFinite(v) ? 'R$ ' + v.toFixed(2).replace('.', ',').replace(/\B(?=(\d{3})+(?!\d))/g, '.') : '—'; }
  function mesNome(ref, curto) { if (!ref) return ''; var m = Number(ref.slice(5, 7)) - 1, y = ref.slice(0, 4); return curto ? MESES[m].slice(0, 3) + '/' + y.slice(2) : MESES[m] + ' de ' + y; }
  function dataExt(iso) { var m = /^(\d{4})-(\d{2})-(\d{2})/.exec(iso || ''); return m ? m[3] + ' de ' + MESES[Number(m[2]) - 1] + ' de ' + m[1] : ''; }
  function cap(t) { return t ? t.charAt(0).toUpperCase() + t.slice(1) : t; }
  function u8(t) { var b = atob(t), u = new Uint8Array(b.length); for (var i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return u; }
  function deUrl(d) { return u8(String(d).slice(String(d).indexOf(',') + 1)); }
  // ---------------------------------------------------------------- Word (escrito aqui; o .zip do Word é o do sup-relatorios.js)
  function xe(s) { return String(s == null ? '' : s).replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F￾￿]/g, '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
  function wr(t, o) {
    o = o || {};
    var rp = '<w:rPr>' + (o.f ? '<w:rFonts w:ascii="' + o.f + '" w:hAnsi="' + o.f + '" w:cs="' + o.f + '"/>' : '') + (o.b ? '<w:b/><w:bCs/>' : '') + (o.i ? '<w:i/><w:iCs/>' : '') + (o.sz ? '<w:sz w:val="' + o.sz + '"/><w:szCs w:val="' + o.sz + '"/>' : '') + (o.hl ? '<w:highlight w:val="' + o.hl + '"/>' : '') + '</w:rPr>';
    return String(t == null ? '' : t).split('\n').map(function (l, i) { return '<w:r>' + rp + (i ? '<w:br/>' : '') + '<w:t xml:space="preserve">' + xe(l) + '</w:t></w:r>'; }).join('');
  }
  function wp(ppr, c) { return '<w:p><w:pPr>' + (ppr || '') + '</w:pPr>' + (c || '') + '</w:p>'; }
  var XMLH = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n';
  function core(tit) {
    return XMLH + '<cp:coreProperties xmlns:cp="http://schemas.openxmlformats.org/package/2006/metadata/core-properties" xmlns:dc="http://purl.org/dc/elements/1.1/" xmlns:dcterms="http://purl.org/dc/terms/" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance">' +
      '<dc:title>' + xe(tit) + '</dc:title><dc:creator>Consórcio Magna/Enecon</dc:creator><cp:lastModifiedBy>VIA-230</cp:lastModifiedBy><dcterms:created xsi:type="dcterms:W3CDTF">' + new Date().toISOString().slice(0, 19) + 'Z</dcterms:created></cp:coreProperties>';
  }

  raiz.SupPacote = function (X) {
    var api = X.api, esc = X.esc;
    // o que só vale nesta aba (arquivos escolhidos, PDF das DIPs, número da carta), por medição
    // v478: a planilha e as DIPs ficam também guardadas neste computador (gd) e o número da carta na ficha do 393; cd = as datas de certidão digitadas e não salvas
    function novoSt() { return { xlsx: {}, pdf: {}, dip: {}, num: {}, ver21: false, verCert: false, verRel: false, ent: {}, dipVai: false, gd: {}, cd: {} }; }
    var st = novoSt();
    // (Neon) o que fica guardado vale só para quem estava entrando: trocou a pessoa, começa do zero
    var stSe = null;
    function sessao() { var se = X.anxSess(); if (se !== stSe) { stSe = se; st = novoSt(); } return se; }
    function ehAdm() { return !!(api.admin && api.admin()); }

    // v478: o que ficou guardado neste computador volta uma vez por medição; vale pelas mesmas conferências (versão, estado, valor, equipe e assinaturas)
    function gdLe(n) {
      var o = st.gd[n]; if (o) return o;
      o = st.gd[n] = { lendo: true }; var st0 = st, se0 = X.anxSess(); if (!se0) { o.lendo = false; return o; }
      Promise.all(['xlsx', 'pdf', 'dip'].map(function (t) { return X.pacLe(t, n); })).then(function (l) {
        if (st !== st0 || X.anxSess() !== se0) return; o.lendo = false;
        ['xlsx', 'pdf'].forEach(function (t, i) { var v = l[i]; if (v && !st[t][n]) st[t][n] = { fl: new File([v.blob], v.nome, { type: v.blob.type }), versao: v.versao, estado: v.estado, gd: true, volta: true }; });
        if (l[2] && !st.dip[n]) st.dip[n] = { blob: l[2].blob, nome: l[2].nome, pags: l[2].pags, sem: l[2].sem, chave: '', fixa: l[2].chave, gd: true };
        var ex = st.xlsx[n], m = med(n); if (ex && ex.volta && m.versao === ex.versao && m.estado === ex.estado) audita(n, ex);
        if ((l[0] || l[1] || l[2]) && X.podeRedesenhar()) X.desenha();
      }, function () { o.lendo = false; });
      return o;
    }
    function gdPoe(t, n, e, v) { var st0 = st; X.pacGuarda(t, n, v).then(function (ok) { if (st !== st0 || st[t][n] !== e) return; e.gd = ok; if (X.podeRedesenhar()) X.desenha(); }); }
    function gdTx(e) { return !e ? '' : e.gd ? ' (guardado neste computador)' : e.gd === false ? ' (só nesta aba: o computador não deixou guardar)' : ''; }
    // as 10 regras no Excel escolhido ou no que voltou do computador
    function audita(n, ex) {
      var seX = X.anxSess(), stX = st, totX = med(n).total; ex.audVai = true;
      X.auditaXlsx(ex.fl, n).then(function (r) {
        ex.aud = r;
        // v447: a planilha aceita pelo Pacote (10 regras e o total da medição fechada) é o modelo do mês seguinte; (Neon) só na mesma pessoa e versão
        var mA = med(n);
        if (!ex.volta && r && !r.erros && !r.naoconf && r.total != null && Math.abs(r.total - totX) <= 0.05 && X.msModGuarda && X.anxSess() === seX && st === stX && st.xlsx[n] === ex && mA.estado === 'fechada' && mA.versao === ex.versao) X.msModGuarda(n, ex.fl);
      }, function (e) { ex.audErr = (e && e.message) || 'erro'; }).then(function () { ex.audVai = false; if (st === stX && X.podeRedesenhar()) X.desenha(); });   // (Neon, fase A) não apaga o que está sendo digitado em outra página
    }
    // o número da carta: na ficha do 393 (carta_<n>), com histórico, como a entrega; vale em qualquer aparelho
    function numC(n) { if (st.num[n] != null) return st.num[n]; var c = X.s93(), h = c ? X.hist(c, 'carta_' + n) : []; return h.length ? String(h[h.length - 1].v || '') : ''; }
    function numGrava(n, v) {
      var c = X.s93(); if (numC(n) === v) return true; if (!c || !api.pode() || !api.gravarSup) return false;
      var fi = JSON.parse(JSON.stringify(c.ficha && typeof c.ficha === 'object' ? c.ficha : {})), k = 'carta_' + n, h = Array.isArray(fi[k]) ? fi[k] : [];
      h.push({ v: v, desde: hoje(), fonte: 'Pacote para o SEI', por: api.nome(), em: new Date().toISOString() }); fi[k] = h;
      return !!api.gravarSup('ficha', fi);
    }
    // as datas da certidão na lista do Pacote: as digitadas, senão as gravadas
    function certDt(k) { var at = X.certAt(k).at; return st.cd[k] || { e: at && at.desde ? at.desde : '', v: at ? X.isoDe(at.v) : '' }; }
    function certPoe(k, lote) {   // grava a emissão e a validade; false = não gravou (e diz por quê)
      var c = X.CERTS.filter(function (x) { return x[0] === k; })[0], d = certDt(k), nm = c[1].replace(/ \(.*\)/, '') + ' ' + c[2], t = !d.v ? 'escreva a validade antes de escolher o PDF' : d.e && d.v < d.e ? 'a validade vem antes da emissão' : d.v < hoje() ? 'a validade escrita (' + dBr(d.v) + ') já venceu: escreva a da certidão nova' : '';
      if (!t && !X.certUma(k, d.e, d.v, lote)) t = 'não deu para gravar a validade agora (sem conexão ou aba só de consulta)';
      if (t) { api.toast(nm + ': ' + t + '.', 7000); return false; }
      delete st.cd[k]; return true;
    }

    // ---------------------------------------------------------------- a medição do pacote
    // a que está em montagem; sem rascunho, a última fechada que ainda não foi entregue; senão a seguinte (a da página Anexos)
    function escolheN() {
      // v451: com várias abertas, a próxima a ir para o SEI: a fechada mais antiga ainda não entregue; senão, a primeira aberta
      var l = X.meds() || [], m = l.filter(X.msFalta)[0] || l.filter(function (x) { return x.estado === 'rascunho'; })[0];
      return m ? m.n : null;
    }
    function med(n) {
      var l = X.meds() || [], m = l.filter(function (x) { return x.n === n; })[0] || null, rf = X.relRef();
      var ref = m && m.ref ? String(m.ref).slice(0, 7) : rf && rf.n === n ? rf.ref : '';
      var y = Number(ref.slice(0, 4)), mm = Number(ref.slice(5, 7)), fimP = ref ? ref + '-' + z2(new Date(y, mm, 0).getDate()) : '';
      var o = { n: n, versao: m ? m.versao || 0 : 0, fechadaEm: m && m.fechada_em ? String(m.fechada_em) : '', ref: ref, ini: m && m.ini ? String(m.ini).slice(0, 10) : ref ? ref + '-01' : '', fim: m && m.fim ? String(m.fim).slice(0, 10) : fimP, estado: m ? m.estado : '', total: null, extenso: '' };
      var oa = m && m.dados && m.dados.oae, its = null;   // v419 (D9): o boletim desta medição, para avisar quando o "se aplica" do P09/P14A não bate
      if (m && m.estado === 'fechada' && m.dados) { o.total = m.dados.total; o.extenso = m.dados.extenso || (typeof m.dados.total === 'number' ? X.extenso(m.dados.total) : ''); its = m.dados.itens || null; }
      else if (m && m.estado === 'rascunho') { try { var c = X.msBase(m.n).dados; o.total = c.total; o.extenso = X.extenso(c.total); its = c.itens; } catch (e) { /* sem conta */ } }
      // (Neon, v419) a quantidade do produto no boletim (das OAEs ou digitada à mão, em qualquer das etapas)
      var qd = function (re) { return (its || []).filter(function (it) { return re.test(String(it.d || '').trim()); }).reduce(function (a, it) { return a + (Number(it.k) || 0) - (/^PRODUTO\s*14\s*-?\s*A(?![A-Z0-9])/i.test(String(it.d || '').trim()) ? Number(it.dq) || 0 : 0); }, 0); };   // v464: no P14A, sem as vistorias das demandas (têm linha própria)
      o.oae = { p09: oa && Array.isArray(oa.p09) ? oa.p09.length : 0, p14: oa && Array.isArray(oa.p14) ? oa.p14.length : 0,
        q09: qd(/^PRODUTO\s*0?9(?![0-9A-Z])/i), q14: qd(/^PRODUTO\s*14\s*-?\s*A(?![A-Z0-9])/i), lido: !!its };
      return o;
    }
    function ordinal(n) { return n + 'ª'; }
    // (Sol, F5 1ª rodada) o arquivo da planilha escolhido tem de ser desta medição: o nome cita o número; senão, a pessoa confirma
    // o número, o mês e o valor que a carta vai levar; medição não fechada não aceita arquivo
    function confereArq(fl, n) {
      var m = med(n);
      if (m.estado !== 'fechada') { api.toast('Feche a ' + ordinal(n) + ' em Nossa medição antes de escolher a planilha: o pacote leva só a planilha da medição fechada.', 7000); return false; }
      var nome = String(fl.name || ''), cita = new RegExp('(^|\\D)' + n + '(\\s*[ªaº°o]|\\D|$)', 'i').test(nome), outro = /(^|\D)(\d{2})\s*[ªaº°]/i.exec(nome);
      if (outro && Number(outro[2]) !== n) { api.toast(nome + ' é da ' + outro[2] + 'ª, não da ' + ordinal(n) + '.', 7000); return false; }
      // (Sol, F5 2ª rodada) o site não lê o valor de dentro do arquivo: a pessoa confere sempre o número, o mês e o valor
      return window.confirm((cita ? '' : 'O nome "' + nome + '" não cita a ' + ordinal(n) + '.\n\n') + 'Confira: "' + nome + '" é a planilha da ' + ordinal(n) + ' (' + mesNome(m.ref) + '), fechada com ' + dinheiro(m.total) + '? A carta vai com esse valor.');
    }
    function raizZip(m) { return m.n + 'º MP - ' + MESES[Number(m.ref.slice(5, 7)) - 1].slice(0, 3).toUpperCase() + ' ' + m.ref.slice(2, 4); }
    function extensoMin(m) { return String(m.extenso || '').replace(/^\(/, '').replace(/\)\.?$/, '').replace(/, /g, ' ').replace(/^./, function (c) { return c.toLowerCase(); }); }

    // ---------------------------------------------------------------- "entregue": nº do processo SEI e data do protocolo
    // O lugar pedido era a própria medição (med_sup.dados), mas a medição fechada não aceita gravação (med_sup_gravar recusa com
    // "ja_fechada") e a entrega vem sempre depois de fechar. Sem mexer no banco, fica na ficha do 393, que já guarda as certidões com
    // histórico e sobe pela fila de sempre (api.gravarSup): ficha.entrega_<n> = [{ v: processo, desde: data do protocolo, fonte, por, em }].
    // Para levar para o med_sup faltaria no banco: uma função med_sup_entregar(p_cred, p_n, p_processo, p_data) que grave
    // dados.entrega na medição fechada (nível 2), e o med_sup_reabrir recusar a medição entregue. Basta trocar estas duas funções.
    function entLer(n) {
      var c = X.s93(), h = c ? X.hist(c, 'entrega_' + n) : [];
      // (Sol, 20ª) a última entrada que não foi recusada (uma recusa da tentativa nova não apaga o protocolo já confirmado)
      for (var i = h.length - 1; i >= 0; i--) {
        var at = h[i], sx = at && at.em && api.supEntrega ? api.supEntrega('entrega_' + n, at.em) : '';
        if (!at || sx === 'recusada') continue;
        if (at.desfeita) return null;   // v376 (Neon, 4ª): o Administrador desfez a entrega
        if (!at.v) continue;
        return { processo: at.v, data: at.desde || '', por: at.por || '', em: at.em || '', n: i + 1, gravando: sx === 'pendente' };
      }
      return null;
    }
    // v376 (melhoria 12): a entrega também trava o mês no banco (sup_mes, ICM e reabrir); só o Administrador desfaz, com motivo
    function travaBanco(n, proc, data) {
      if (!api.medSupEntrega) { X.desenha(); return; }
      api.medSupEntrega(n, proc, data, false, '').then(function () { api.toast('O mês da ' + n + 'ª ficou travado no banco (só leitura).', 5000); }, function (e) { api.toast('A entrega foi anotada, mas o banco não travou o mês (' + ((e && e.message) || 'erro') + '): use "Travar o mês" no Pacote.', 10000); })
        .then(function () { X.msRele(); });
    }
    function desfazEntrega(n) {
      if (!X.medEntregue(n)) {   // (Neon, 5ª) o banco já destravou e a ficha não registrou: conclui só na ficha
        var mot0 = window.prompt('O banco já destravou a ' + n + 'ª. Registrar na ficha que a entrega foi desfeita? Motivo:', '');
        if (mot0 == null) return; if (!mot0.trim()) { api.toast('Escreva o motivo.', 4000); return; }
        var c0 = X.s93(), fi0 = JSON.parse(JSON.stringify(c0 && c0.ficha && typeof c0.ficha === 'object' ? c0.ficha : {})), k0 = 'entrega_' + n, h0 = Array.isArray(fi0[k0]) ? fi0[k0] : [];
        h0.push({ v: '', desfeita: true, desde: '', fonte: 'entrega desfeita: ' + mot0.trim().slice(0, 200), por: api.nome(), em: new Date().toISOString() }); fi0[k0] = h0;
        api.toast(api.gravarSup && api.gravarSup('ficha', fi0) ? 'Entrega da ' + n + 'ª desfeita na ficha.' : 'Não deu para gravar a ficha agora.', 6000); X.desenha(); return;
      }
      var mot = window.prompt('Desfazer a entrega da ' + n + 'ª destrava o mês no banco e permite reabrir a medição. Motivo (fica no histórico):', '');
      if (mot == null) return; if (!mot.trim()) { api.toast('Escreva o motivo.', 4000); return; }
      api.medSupEntrega(n, null, null, true, mot.trim()).then(function () {
        // (Neon, 4ª) a ficha do 393 também registra que a entrega foi desfeita (o site deixa de tratar a medição como entregue)
        var c = X.s93(), fi = JSON.parse(JSON.stringify(c && c.ficha && typeof c.ficha === 'object' ? c.ficha : {})), k = 'entrega_' + n, h = Array.isArray(fi[k]) ? fi[k] : [];
        h.push({ v: '', desfeita: true, desde: '', fonte: 'entrega desfeita: ' + mot.trim().slice(0, 200), por: api.nome(), em: new Date().toISOString() }); fi[k] = h;
        var ok = !!(api.gravarSup && api.gravarSup('ficha', fi));
        api.toast(ok ? 'Entrega da ' + n + 'ª desfeita: o mês voltou a aceitar mudanças.' : 'O banco destravou, mas a ficha não registrou o desfazer agora: tente de novo.', ok ? 6000 : 9000);
      }, function (e) { api.toast('Não deu para desfazer (' + (/sem_permissao/.test((e && e.message) || '') ? 'só o Administrador desfaz' : (e && e.message) || 'erro') + ').', 8000); })
        .then(function () { X.msRele(); });
    }
    function entregaGravar(n, processo, data) {
      var c = X.s93();
      if (!c || !api.pode() || !api.gravarSup) return false;
      var fi = JSON.parse(JSON.stringify(c.ficha && typeof c.ficha === 'object' ? c.ficha : {})), k = 'entrega_' + n, h = Array.isArray(fi[k]) ? fi[k] : [];
      var em = new Date().toISOString();
      h.push({ v: processo, desde: data, fonte: 'Pacote para o SEI', por: api.nome(), em: em });
      fi[k] = h;
      return api.gravarSup('ficha', fi) ? em : '';   // o instante identifica esta tentativa (Sol, 20ª)
    }

    // ---------------------------------------------------------------- arquivos da supervisão no Drive (página Anexos: "7 Anexos dos relatórios")
    // a chave no mês da medição; com "volta", também nos 12 meses anteriores (certidões e ART valem por vários meses)
    function drv(key, n, volta) {
      if (!X.anxPode()) return { semAcesso: 1 };
      var s = X.s93(); if (!s) return { erro: 'o 393 não está no site' };
      var a = X.anxLer(s, n);
      if (a.estado === 'lendo') return { lendo: 1 };
      if (a.estado === 'erro') return { erro: a.erro };
      var fs = X.anxDaSup(key, a.l), envia = !!a.envia;
      if (fs.aviso) return { erro: fs.aviso, meio: 1, envia: envia };   // (Sol, F5 1ª rodada) envio pela metade: não segue
      if (fs.length) return { arqs: fs, n: n, envia: envia, dono: s };
      if (volta) {
        var ms = X.anxMeds(s);
        if (ms.estado === 'lendo') return { lendo: 1 };
        if (ms.estado === 'erro') return { erro: ms.erro, envia: envia };
        for (var k = 1; k <= 12 && n - k >= 1; k++) {
          if (!ms.ns[n - k]) continue;
          var b = X.anxLer(s, n - k);
          if (b.estado === 'lendo') return { lendo: 1 };
          if (b.estado !== 'ok') return { erro: 'o Drive da ' + (n - k) + 'ª não respondeu (' + (b.erro || 'erro') + '): tente de novo', envia: envia };   // (Sol, F5 1ª rodada) não pula para uma mais antiga
          var fa = X.anxDaSup(key, b.l);
          if (fa.aviso) return { erro: fa.aviso, meio: 1, envia: envia };
          if (fa.length) return { arqs: fa, n: n - k, ant: 1, envia: envia, dono: s };
        }
      }
      return { falta: 1, envia: envia };
    }
    function drvTxt(d, n) {
      if (d.semAcesso) return 'seu acesso não abre os documentos no Drive';
      if (d.lendo) return 'procurando no Drive…';
      if (d.meio) return d.erro;   // v483: o envio parou no meio: o que resolve é enviar de novo
      if (d.erro) return 'o Drive não respondeu (' + d.erro + ')';
      if (d.arqs) return d.arqs.map(function (a) { return X.anxNomeVer(a.nome) + ' · ' + X.anxTam(a.tamanho || 0); }).join('; ') + (d.ant ? ' (enviado na ' + d.n + 'ª)' : d.n !== n ? '' : '');
      return 'sem PDF';
    }

    // ---------------------------------------------------------------- o estado de cada peça
    function relProntos(n) {
      var pdf = X.anxPdf(), ids = X.rels(n).map(function (x) { return x[3] || x[0]; }).filter(function (id) { return X.relZero(id) && id !== '06' && !X.mtE(id); }), ok = 0, velhos = 0, marcas = [], semConf = [], okIds = {}, soAqui = [], fo = {}, isoR = (X.relRef() || {}).iso;
      ids.forEach(function (id) { fo[id] = X.relFora(id, isoR, n); });   // v478: 'pdf' = vai o PDF da equipe; 'meio' = o envio dela parou
      // v375 (melhoria 2): o PDF com marca "a preencher" que sobrou do Word não conta como pronto
      ids.forEach(function (id) { if (fo[id] === 'pdf') { ok++; okIds[id] = 1; return; } if (/meio|erro|lendo/.test(fo[id])) return; var e = pdf[id + '|' + n]; if (e && e.fim) { var vx = X.anxVelho(id, X.relRef(), e); if (vx) { if (vx === 'velho') velhos++; } else if (e.fim.marcas == null) semConf.push('P' + X.relCod(id)); else if (e.fim.marcas.length) marcas.push('P' + X.relCod(id) + ' (pág. ' + e.fim.marcas.map(function (x) { return x && x.pg != null ? x.pg : x; }).join(', ') + ')'); else if (!e.banco) soAqui.push('P' + X.relCod(id)); else { ok++; okIds[id] = 1; } } });   // (2ª revisão) só conta o que está no banco
      // v391 (N21): os relatórios sem PDF final pronto, pelo nome (o LEIA do .zip parcial e o Painel dizem quais)
      var fora = ids.filter(function (id) { return !okIds[id]; }).map(function (id) { var e = pdf[id + '|' + n]; return 'P' + X.relCod(id) + (fo[id] === 'meio' ? ' (o envio do PDF da equipe parou no meio: envie de novo ou escolha o do site)' : e && e.fim && fo[id] === 'erro' ? ' (o Drive não respondeu: não dá para saber se vai o PDF da equipe)' : e && e.fim && fo[id] === 'lendo' ? ' (conferindo o Drive)' : !e || !e.fim ? ' (sem PDF final)' : (function (vx) { return vx === 'velho' ? ' (PDF final desatualizado)' : vx === 'lendo' ? ' (conferindo os anexos no Drive)' : vx ? ' (os anexos ainda não conferem: falta, envio pela metade ou o Drive sem resposta; veja Relatórios e anexos)' : ''; })(X.anxVelho(id, X.relRef(), e)) || (e.fim.marcas && !e.fim.marcas.length && !e.banco ? ' (PDF final guardado só no aparelho de quem montou: falta "Enviar ao Drive", que o engenheiro ou o Administrador faz)' : e.fim.marcas == null ? ' (PDF final sem conferência das marcas)' : ' (PDF final com marca "a preencher")')); });
      return { ok: ok, tot: ids.length, velhos: velhos, marcas: marcas, semConf: semConf, soAqui: soAqui, ids: ids, fora: fora, okIds: okIds, equipe: ids.filter(function (id) { return fo[id] === 'pdf'; }), fo: fo, lendo: ids.some(function (id) { return fo[id] === 'lendo'; }) };
    }
    function planilha(m) {
      // (Sol, F5 1ª rodada) o Excel montado só vale se saiu da medição fechada, na mesma versão e com o mesmo valor;
      // o escolhido pela pessoa vale para a versão e o estado em que foi escolhido (reabriu ou mudou, escolhe de novo)
      var xl = X.msXl(), gerado = xl && xl.n === m.n && xl.res && xl.estado === 'fechada' && m.estado === 'fechada' && xl.versao === m.versao && xl.total === m.total ? { nome: xl.res.nome, bytes: xl.res.bytes } : null;
      var vale = function (e) { return e && e.versao === m.versao && e.estado === m.estado ? e.fl : null; };
      var ex = vale(st.xlsx[m.n]), pf = vale(st.pdf[m.n]), ea = ex ? st.xlsx[m.n] : null;
      // v375 (melhoria 4): só vale o Excel salvo pelo Excel (com os valores das fórmulas) e conferido pelas 10 regras, com o total da medição fechada
      var aud = ea && ea.aud, audOk = !!(aud && !aud.erros && !aud.naoconf && aud.total != null && Math.abs(aud.total - m.total) <= 0.05);
      var audTxt = !ea ? (gerado ? 'a planilha montada nesta aba ainda não tem os valores das fórmulas: abra no Excel, salve e escolha aqui o .xlsx salvo (o site confere as 10 regras)' : '') :
        ea.audVai ? 'conferindo as 10 regras…' : ea.audErr ? 'não deu para conferir (' + ea.audErr + ')' : !aud ? '' :
        (aud.total == null ? 'sem o TOTAL GERAL no Boletim' : Math.abs(aud.total - m.total) > 0.05 ? 'o Boletim soma ' + dinheiro(aud.total) + ' e a medição fechada é ' + dinheiro(m.total) : '') +
        (aud.erros || aud.naoconf ? (aud.total != null && Math.abs(aud.total - m.total) <= 0.05 ? '' : '; ') + aud.checks.filter(function (c) { return c.grau === 'erro' || c.grau === 'naoconf'; }).map(function (c) { return c.cod + ': ' + c.det; }).join(' ') : '') +
        (audOk ? '10 regras conferidas' + (aud.avisos ? ' (' + aud.avisos + ' aviso' + (aud.avisos > 1 ? 's' : '') + ')' : '') + ' · total ' + dinheiro(aud.total) + ' = medição fechada' : '');
      return { xlsx: ex || gerado, xlsxEsc: !!ex, pdf: pf, audOk: audOk, audTxt: audTxt, velho: (!!st.xlsx[m.n] && !ex) || (!!st.pdf[m.n] && !pf) || (!!(xl && xl.n === m.n && xl.res) && !gerado) };
    }
    function certs(n) {
      return X.CERTS.map(function (x) {
        var s = X.certSit(x[0], n), at = X.certAt(x[0], n).at;   // (Neon, fase A) a mesma certidão que a situação julgou (a da entrega, se entregue)
        var d = drv('cert-' + x[0], n, true), o = { k: x[0], nome: x[1], emp: x[2], sit: s, val: at ? at.v : '', d: d };
        // (Sol, F5 1ª rodada) a validade cadastrada é de uma certidão nova: o PDF enviado antes desse cadastro é da antiga
        var reg = at ? String(at.em || at.desde || '') : '', env = d.arqs ? d.arqs.reduce(function (a2, f) { var c2 = String(f.criado || ''); return a2 === null || c2 < a2 ? c2 : a2; }, null) || '' : '';   // (Sol, 22ª) o mais antigo do lote: cada PDF tem de ser posterior ao cadastro   // (Sol, 19ª) sem cortar a hora
        // (Sol, F5 2ª rodada) com a hora: o PDF enviado de manhã é anterior à validade cadastrada à tarde (data sem hora: compara o dia)
        var tR = Date.parse(reg), tE = d.arqs ? Math.min.apply(null, d.arqs.map(X.anxQuando)) : NaN, cmp = reg.length > 10 && env.length > 10 && isFinite(tR) && isFinite(tE) ? tE <= tR : env.slice(0, 10) <= reg.slice(0, 10), dd2 = function (x) { return x.slice(0, 10).split('-').reverse().join('/') + (x.length > 15 ? ' ' + x.slice(11, 16) : ''); };
        // (Sol, 23ª) cada PDF do lote com data e hora válidas
        var semHora = d.arqs && d.arqs.some(function (f) { var c3 = String(f.criado || ''); return c3.length <= 10 || !isFinite(Date.parse(c3)); });
        var antes = d.arqs && reg.length > 10 && isFinite(Date.parse(reg)) && d.arqs.some(function (f) { var t3 = X.anxQuando(f); return isFinite(t3) && t3 <= Date.parse(reg); });
        // (revisão da v478) o PDF que subiu junto com estas datas é o desta certidão, qualquer que seja o relógio do aparelho
        if (d.arqs && at && at.lote && d.arqs.every(function (f) { return X.anxLoteDe(f) === at.lote; })) return o;
        if (d.arqs && (semHora || !reg || !env || reg.length <= 10 || env.length <= 10 || !isFinite(Date.parse(reg)) || !isFinite(Date.parse(env)))) o.velho = 'sem data e hora do envio ou do cadastro da validade para comprovar que o PDF é o da certidão nova: envie o PDF de novo';   // (Sol, 21ª)
        else if (d.arqs && reg && env && (cmp || antes)) o.velho = 'o PDF (' + dd2(env) + ') é anterior à validade cadastrada (' + dd2(reg) + '): envie o PDF da certidão nova';
        return o;
      });
    }
    // estrito (as travas do .zip): as linhas das OAEs só com a leitura de agora (v429, Neon)
    function estado(m, estrito) {
      var n = m.n, fech = m.estado === 'fechada', E = {}; gdLe(n);
      var rp = relProntos(n);
      var s14 = X.p14St(n), d14 = s14 === 'decidir' || s14 === 'lendo';   // v446: sem os contratos dos Produtos 14 escolhidos, a lista de relatórios não está completa
      E.rel = { ok: rp.ok === rp.tot && !d14, rp: rp, d14: d14 };
      var pl = planilha(m);
      E.med = { ok: fech && !!pl.xlsx && pl.xlsxEsc && pl.audOk && !!pl.pdf, pl: pl, fech: fech };
      var dd0 = ehAdm() && dipPodeMontar(m) ? st.dip[n] || null : null; if (dd0 && dd0.fixa && !/^\?/.test(X.assinRev())) { if (dd0.fixa === dipChave(m, true)) { dd0.chave = dipChave(m); delete dd0.fixa; } }   // voltou do computador: passa a valer quando bate
      var dd = dd0 && dd0.chave === dipChave(m) ? dd0 : null, dr = drv('decl-393-01', n, false);
      // (Sol, F5 2ª rodada) o PDF das DIPs no Drive só vale se foi enviado depois de a medição ser fechada (na versão de agora)
      var drVelho = dr.arqs ? X.dipVale(n, dr.arqs) : '';   // (Sol, 18ª) a mesma regra do anexo do P01
      E.dip = { ok: !!dd || (!!dr.arqs && !drVelho), mem: dd, mudou: !!dd0 && !dd && !/^\?/.test(X.assinRev()), d: dr, velho: drVelho };
      var cs = certs(n), art = drv('art-393', n, true);
      var cv = cs.filter(function (c) { return c.sit[1] === 'lar'; }).length, cp = cs.filter(function (c) { return !c.d.arqs || c.velho; }).length;
      E.cert = { ok: !cv && !cp && !!art.arqs, cs: cs, venc: cv, semPdf: cp, art: art, lendo: cs.some(function (c) { return c.d.lendo; }) || art.lendo };
      E.of = { ok: fech && m.total != null };
      // v376 (melhoria 15): P06, P09 e P14A: se se aplicam no mês, o PDF pronto no Drive da medição
      // v457: o P06 fica ok com o PDF final feito pelo site ou com o PDF pronto da equipe (que vai no lugar do outro); v429 (A2): P09 e P14A ficam ok com o PDF final de todas as linhas do passo 3 (as OAEs da
      // Nossa medição) no banco e nenhum velho (x.site); um PDF de fora já enviado para eles (mês antigo) continua valendo
      var a2 = X.a2Est ? X.a2Est(n, estrito) : null;
      var isoM = String(m.ref || '').slice(0, 7) + '-01', lidoM = X.mesLido(), exl = X.EXTS.map(function (x) { var ap = X.extAplica(x[0], isoM, n), y = { id: x[0], nome: x[1], ap: ap, sit: X.extSit(x[0], isoM, n), d: ap ? extDrv(x[0], n, isoM) : {}, de: X.extDe(x[0], isoM), site: x[0] === '06' ? (X.p06Est && ap ? X.p06Est(n) : null) : ap && window.SupMont.P[x[0]] ? X.mtEst(n, x[0]) : a2 && X.EXT_SITE[x[0]] ? a2[x[0]] : null, qb: X.EXT_SITE[x[0]] || x[0] === '06' ? null : X.extBol(x[0], isoM, n), zero: X.demZero(x[0], n) }; if (y.site && X.relDe(x[0], isoM) === 'site') y.d = soSite(y.d); return y; }).filter(function (x) { return x.sit !== 'nao'; });   // v464: zero = a demanda com 0 sai sem ser medida; 'nao' = o P14A das demandas, sem demanda no mês
        // v443: qb = P13 e P15E no boletim
      // eventos do mês com PDF (anexo de cada contrato)
      // (Neon, 5ª) também o PDF enviado sem o texto do evento
      var evl = X.lista().map(function (c) { return { c: c, l: X.evtDe(c.id, isoM), d: drv('evt-' + c.id, n, false) }; }).filter(function (x) { return x.l.length || x.d.arqs || x.d.erro; });
      // (Neon, 8ª) o estado da pasta do 393 (não o de uma chave: um envio pela metade do P06 "não se aplica" não trava o pacote)
      var a93 = X.anxPode() && X.s93() ? X.anxLer(X.s93(), n) : null, drvErr = a93 && a93.estado === 'erro' ? (a93.erro || 'erro') : '', drvLendo = !!(a93 && a93.estado === 'lendo');
      var erroM = X.mesErro(), evErr = drvErr ? [] : evl.filter(function (x) { return x.d.erro; });
      // (Neon, 5ª) sem o mês do 393 lido, não dá para saber o que se aplica: "lendo", nunca pronto
      E.ext = { ok: lidoM && !evErr.length && !drvErr && exl.every(extOk), l: exl, ev: evl, evErr: evErr, drvErr: drvErr, lido: lidoM, erro: erroM,
        lendo: (!lidoM && !erroM) || exl.some(function (x) { return x.d.lendo || (x.ap === true && !x.d.arqs && x.site && x.site.lendo); }) || evl.some(function (x) { return x.d.lendo; }) || drvLendo };
      E.ck = { ok: !!m.ref };
      E.tudo = E.rel.ok && E.ext.ok && E.med.ok && E.dip.ok && E.cert.ok && E.of.ok && E.ck.ok;
      E.algum = rp.ok > 0 || !!(pl.xlsx && pl.xlsxEsc && pl.audOk) || !!pl.pdf || E.dip.ok || cs.some(function (c) { return c.d.arqs && !c.velho && c.sit[1] !== 'lar'; }) || !!art.arqs || E.of.ok || exl.some(function (x) { return x.ap && (x.d.arqs || (x.site && x.site.prontos)); });
      return E;
    }

    // v478: com a escolha "o do site", o PDF que a equipe enviou fica guardado e não vai
    function soSite(d) { return d.arqs || d.meio ? { falta: 1, envia: d.envia, guardado: d.arqs || null } : d; }
    // v463: sem PDF próprio, vale o do produto escolhido em Relatórios e anexos (um laudo para as sondagens, ou o P15I com o P15J): d.mesmo diz qual
    function extDrv(id, n, iso) { var d = drv('ext-' + id, n, false), de = !d.arqs && !d.erro && !d.lendo && !d.semAcesso ? X.extMesmoDe(id, iso) : '', d2 = de ? drv('ext-' + de, n, false) : null; var r = d2 && (d2.arqs || d2.erro) ? Object.assign({}, d2, { mesmo: de }) : d; return r.erro ? Object.assign({}, r, { erro: X.extAv(r.erro) }) : r; }
    // v429 (A2): um produto de fora está ok se não se aplica, ou se se aplica e tem o PDF de fora (P06 da equipe; P09/P14A de um mês antigo) ou,
    // no P06, no P09 e no P14A, o PDF final de todas as linhas do passo 3 no banco, nenhum velho
    function extOk(x) { return x.ap === false || (x.ap === true && (!!x.d.arqs || !!(x.site && x.site.ok && !x.d.erro && !x.d.lendo))); }
    function siteFalta(x, n) { var s0 = x.site; return !s0 ? 'PDF' : x.d.erro ? (x.d.meio ? 'PDF da equipe: ' : '') + x.d.erro : s0.eq ? (s0.falta.join(', ') || 'conferindo o Drive') : !s0.n ? 'nenhuma OAE escolhida na ' + ordinal(n) + ': escolha em Nossa medição' : s0.erro ? s0.erro : 'PDF final de ' + s0.falta.join(', '); }
    // v391 (N17): a lista do que falta para o .zip completo, a mesma na página do Pacote e no Painel
    function faltaDe(m, E) {
      var faltaZip = [];
      if (E.rel.d14) faltaZip.push('decidir as demandas do mês, em Nossa medição');   // v446
      if (E.rel.rp.ok !== E.rel.rp.tot) faltaZip.push('PDF final de ' + (E.rel.rp.tot - E.rel.rp.ok) + ' relatórios');
      if (!E.ext.ok && !E.ext.lido) faltaZip.push(E.ext.erro ? 'produtos de fora (não deu para ler o mês do 393)' : 'produtos de fora (lendo o mês do 393)');
      else if (E.ext.drvErr) faltaZip.push('produtos de fora (o Drive da medição não respondeu: ' + E.ext.drvErr + ')');
      else if (E.ext.evErr.length) faltaZip.push('PDF de evento do mês: ' + E.ext.evErr.map(function (x) { return (X.relRot ? X.relRot(x.c) : x.c.id) + ' (' + x.d.erro + ')'; }).join('; '));
      else if (!E.ext.ok) faltaZip.push((E.ext.l.some(function (x) { return x.sit === 'sem'; }) ? ['produtos feitos fora do site (a ' + ordinal(m.n) + ' ainda não tem quantidades)'] : []).concat(E.ext.l.filter(function (x) { return !extOk(x) && x.sit !== 'sem'; }).map(function (x) { return 'P' + X.extCod(x.id) + (x.ap == null ? ' (decidir se se aplica)' : ' (' + siteFalta(x, m.n) + ')'); })).join(', '));
      if (!E.med.ok) faltaZip.push(!E.med.fech ? 'fechar a ' + ordinal(m.n) : 'Excel e PDF da planilha');
      if (!E.dip.ok) faltaZip.push('PDF das DIPs');
      if (!E.cert.ok) faltaZip.push('certidões' + (E.cert.venc ? ' (' + E.cert.venc + ' vencidas ou sem validade)' : '') + (E.cert.art.arqs ? '' : ' e ART'));
      return faltaZip;
    }
    // ---------------------------------------------------------------- a página
    // v478 (decisão de 26/12/2026): em cada relatório, o PDF feito pelo site ou o da equipe. Os da linha de baixo (P06, por demanda, P09 e P14A) têm a escolha lá
    function relEscolhe(m, rp, ocupa) {
      var pdf = X.anxPdf(), rf = X.relRef(), pode = api.pode() && !X.entregue(m.n), trv = !!(X.anxEnv() || ocupa), xv = X.extVai() ? ' disabled' : '';
      return '<ul class="pac-sub">' + rp.ids.map(function (id) {
        var e = pdf[id + '|' + m.n], d = drv('ext-' + id, m.n, false), fo = rp.fo[id], v = e && e.fim ? X.anxVelho(id, rf, e) : '', soA = v === 'incerto' && X.anxSoAssin(id, rf, e);
        var sS = !e || !e.fim ? 'não feito' : v === 'velho' ? 'desatualizado: refaça' : v === 'lendo' ? 'conferindo os anexos' : soA ? 'não deu para ler as assinaturas' : v ? 'os anexos não conferem' : e.fim.marcas == null ? 'sem conferir as marcas' : e.fim.marcas.length ? 'com marca "a preencher"' : !e.banco ? 'só no aparelho de quem montou' : 'pronto', pr = sS === 'pronto';
        var sE = d.meio ? d.erro : d.arqs ? d.arqs.map(function (a) { return X.anxNomeVer(a.nome); }).join('; ') : d.lendo ? 'procurando no Drive…' : d.semAcesso ? 'seu acesso não abre o Drive' : d.erro ? 'o Drive não respondeu (' + d.erro + ')' : 'não enviado';
        var sel = fo === 'pdf' ? ['vai o da equipe', 'ok'] : fo === 'meio' ? ['envio parou no meio', 'lar'] : fo === 'lendo' ? ['procurando', 'cz'] : fo === 'erro' ? ['conferir', 'lar'] : pr ? ['vai o do site', 'ok'] : ['falta', 'lar'];
        return '<li data-rel="' + esc(id) + '"><span>P' + esc(X.relCod(id)) + ' · ' + esc(X.relTit(id)) + '<small>do site: ' + esc(sS) + ' · da equipe: ' + esc(sE) + '</small></span><span class="sup-sel ' + sel[1] + '">' + sel[0] + '</span>' +
          '<span class="pac-ct">' + (soA ? bt('Tentar de novo', 'as-rele') : '') + (pode && (fo === 'pdf' || fo === 'meio') ? bt('Usar o do site', 'pac-de', ' data-p="' + esc(id) + '" data-v="site"' + xv) : pode && d.arqs ? bt('Usar o da equipe', 'pac-de', ' data-p="' + esc(id) + '" data-v="equipe"' + xv) : '') +
          (pode && d.envia ? up(d.arqs ? 'Trocar o da equipe' : 'Enviar o da equipe', 'data-pac-ext="' + esc(id) + '" multiple', 'application/pdf,.pdf', trv) : '') + '</span></li>';
      }).join('') + '</ul>';
    }
    // v481 (prancha PcPacote): cada peça com uma linha dizendo o que é (reg); o que muda de um mês para o outro (fatos) vem embaixo, só quando há
    function linha(ic, nome, reg, fatos, sel, acoes, extra) {
      return '<li class="pac-li"><span class="sup-anx-ic ' + (ic === 'ok' ? 'ok' : ic === 'falta' ? 'falta' : '') + '" aria-hidden="true">' + (ic === 'ok' ? '✓' : ic === 'lendo' ? '…' : '') + '</span>' +
        '<span class="pac-t"><b>' + nome + '</b><small class="pac-r">' + reg + '</small>' + (fatos ? '<small class="pac-f">' + fatos + '</small>' : '') + '</span>' + (sel ? '<span class="sup-sel ' + sel[1] + '">' + esc(sel[0]) + '</span>' : '') +
        (acoes ? '<span class="pac-ac">' + acoes + '</span>' : '') + (extra || '') + '</li>';
    }
    function bt(rot, s, attrs, prim) { return '<button type="button" class="btn small' + (prim ? ' primary' : '') + '" data-s="' + s + '"' + (attrs || '') + '>' + rot + '</button>'; }
    function up(rot, attr, accept, off) { return '<label class="btn small sup-anx-up' + (off ? ' sup-anx-off' : '') + '">' + rot + '<input type="file" accept="' + accept + '" ' + attr + (off ? ' disabled' : '') + '></label>'; }
    function pagina() {
      sessao(); css(); X.msCarrega();
      // v481: as explicações, recolhidas; a página diz só o que falta e o que fazer
      var desc = '', cf = X.comoF('pac', [
        '<b>O .zip</b> leva o que vai para o processo, com os nomes do SEI. Ele só sai com tudo pronto, e só no computador (são centenas de páginas). Dá para baixar só o que já está pronto.',
        '<b>PDF final dos relatórios.</b> O miolo do Word com os anexos, montado em Relatórios e anexos. Pronto, ele vai ao Drive da medição e vale em qualquer aparelho. O que ficou só no aparelho de quem montou aparece lá com "Enviar ao Drive".',
        '<b>P06, projetos e estudos por demanda.</b> Vai o PDF final feito pelo site ou o PDF pronto da equipe, que entra no lugar. Os feitos fora do site entram quando têm quantidade no boletim (se forem vários arquivos, escolha todos de uma vez). O que não se aplica no mês fica fora do pacote.',
        '<b>P09 e P14A.</b> O PDF final de cada OAE, montado em Relatórios e anexos, ou o da equipe.',
        '<b>Certidões e ART.</b> O PDF de cada uma vai para o Drive da medição. Vale o do mês ou o último enviado.',
        '<b>Ofício.</b> A carta segue o modelo 081-2026 da Magna/Enecon, com o nº da medição, o período e o valor. No SEI, o ofício [01] é da UL e o fiscal assina: o texto dele, igual da 43ª à 46ª, sai pronto para colar. O modelo cita o CNPJ da Enecon e escreve o número da medição com º ("Nº Medição"): está como no SEI.',
        '<b>Check list.</b> O modelo do SEI da 46ª, com as mesmas marcas da 43ª à 46ª. Os números SEI ficam em branco (amarelo) para quem sobe os arquivos.']);
      if (X.msErr()) return X.tit('Pacote para o SEI', '') + '<p class="sup-nota sup-falta sup-imp">' + esc(X.msErr()) + '</p>';
      if (!X.meds()) return X.tit('Pacote para o SEI', 'Lendo a medição…');
      // a medição do pacote: a escolhida (a mesma da página Anexos) ou a que está fechando
      // (Sol, F5 1ª rodada) a medição é só a do seletor do alto da coluna; desenhar a página não muda o mês
      var rf = X.relRef();
      if (!rf) return X.tit('Pacote para o SEI', 'Falta a carga da 46ª em Nossa medição.');
      var m = med(rf.n), E = estado(m), ent = entLer(m.n), cel = X.anxCel(), ocupa = X.anxOcupa() || st.dipVai;
      var en0 = escolheN(), dica = en0 && en0 !== m.n ? '<span class="sup-cinza">a próxima a ir para o SEI é a ' + ordinal(en0) + ' (troque no seletor Medição)</span>' : '';
      var faltaZip = faltaDe(m, E);
      var bts = '<div class="pac-topo">' + dica +
        (cel ? '' : '<button type="button" class="btn primary" data-s="pac-zip"' + (E.tudo && !ocupa ? '' : ' disabled') + (E.tudo ? '' : ' title="Falta: ' + esc(faltaZip.join('; ')) + '"') + '>Baixar o pacote (.zip)</button>') + '</div>';
      var h = X.tit('Pacote para o SEI', desc, bts, '', cf);
      h += X.fimBancoAviso ? X.fimBancoAviso(m.n) : '';   // (2ª revisão) a leitura do banco falhou: a contagem pode estar errada
      if (ent && ent.gravando) h += '<p class="sup-nota">Gravando a entrega da ' + ordinal(m.n) + ' (processo ' + esc(ent.processo) + '): ela vale quando chegar ao banco.</p>';
      else if (ent) h += '<p class="sup-nota">A ' + ordinal(m.n) + ' foi entregue: processo <b>' + esc(ent.processo) + '</b>, protocolada em ' + esc(dBr(ent.data)) + '. O pacote abaixo fica só para consulta.</p>';
      if (X.prNota) h += X.prNota(m.n, String(m.ref || '').slice(0, 7) + '-01');   // v456: o que foi respondido nos PDFs prontos
      // o que vai no pacote
      var l = '';
      var rp = E.rel.rp;
      if (ehAdm()) X.carregaAssin();   // v478: as DIPs guardadas só valem com as assinaturas conferidas
      var J = function (a) { return a.filter(Boolean).join(' '); }, al = function (t) { return '<b class="sup-falta">' + t + '</b>'; };
      l += linha(E.rel.ok ? 'ok' : 'falta', 'PDF final dos ' + rp.tot + ' relatórios', 'os PDFs montados em Relatórios e anexos', J([
        rp.velhos ? al(rp.velhos + (rp.velhos === 1 ? ' ficou desatualizado' : ' ficaram desatualizados')) + ' (anexo ou dado mudou depois): refaça.' : '',
        rp.marcas.length ? al('Com marca "a preencher" no PDF') + ' (não vão para o SEI): ' + esc(rp.marcas.join('; ')) + '.' : '',
        rp.soAqui.length ? al('Guardado só neste aparelho') + ' (falta "Enviar ao Drive"): ' + esc(rp.soAqui.join(', ')) + '.' : '',
        rp.semConf.length ? al('Sem procurar as marcas "a preencher"') + ' (use "Procurar as marcas" em Relatórios e anexos): ' + esc(rp.semConf.join(', ')) + '.' : '',
        rp.equipe.length ? 'Com o PDF da equipe: ' + esc(rp.equipe.map(function (id) { return 'P' + X.relCod(id); }).join(', ')) + '.' : '']),
        [rp.ok + ' de ' + rp.tot + ' prontos' + (E.rel.d14 ? ' · decidir demandas' : ''), E.rel.ok ? 'ok' : 'lar'], bt(st.verRel ? 'Fechar a lista' : 'Site ou equipe: escolher o PDF', 'pac-rel-ver', ' aria-expanded="' + st.verRel + '"') + bt('Relatórios e anexos ›', 'pg', ' data-v="anx"'), st.verRel ? relEscolhe(m, rp, ocupa) : '');
      // v376 (melhoria 15): os produtos feitos fora do site; v429 (A2): só o P06 (P09 e P14A pelo site, as seções das OAEs do passo 3)
      var EX = E.ext, exN = EX.l.filter(function (x) { return x.ap !== false && x.sit !== 'sem'; }).length, foraN = X.extE(EX.l.filter(function (x) { return x.sit === 'linha' && x.ap && !x.site && x.id !== '06'; }).map(function (x) { return 'P' + X.extCod(x.id); })), exOk = EX.l.filter(function (x) { return x.ap === true && extOk(x); }).length;
      l += linha(EX.ok ? 'ok' : EX.lendo ? 'lendo' : 'falta', 'P06 (sinalização), ' + (foraN ? foraN + ' (feitos fora do site), ' : '') + 'P09 e P14A (OAEs)', 'pelo site ou o PDF pronto da equipe', (EX.drvErr ? '<b class="sup-falta sup-imp">O Drive da medição não respondeu</b> (' + esc(EX.drvErr) + ').' : '') + (EX.evErr.length ? ' Envio de PDF de evento com problema: ' + esc(EX.evErr.map(function (x) { return (X.relRot ? X.relRot(x.c) : x.c.id) + ' (' + x.d.erro + ')'; }).join('; ')) + '.' : '') + (EX.ev.filter(function (x) { return x.d.arqs; }).length ? ' Eventos do mês com PDF: ' + esc(EX.ev.filter(function (x) { return x.d.arqs; }).map(function (x) { return X.relRot ? X.relRot(x.c) : x.c.id; }).join(', ')) + '.' : ''),
        !EX.lido ? [EX.erro ? 'não leu o mês' : 'lendo', EX.erro ? 'lar' : 'cin'] : [exOk + ' de ' + exN + (exN === 1 ? ' que se aplica' : ' que se aplicam'), EX.ok ? 'ok' : 'lar'], EX.erro ? bt('Tentar de novo', 'pac-mes-rele') : '',
        !EX.lido ? '' : '<ul class="pac-sub">' + EX.l.filter(function (x) { return x.sit === 'linha'; }).map(function (x) {
          var envia = x.d.envia && api.pode() && !X.anxEnv() && !ocupa, s9 = x.site, sel = x.ap === false ? ['não se aplica', 'cz'] : x.ap == null ? ['decidir', 'az'] : x.d.arqs ? ['PDF enviado', 'ok'] : !s9 ? (x.d.lendo ? ['procurando', 'cz'] : ['falta o PDF', 'lar']) : x.d.meio ? ['envio parou no meio', 'lar'] : x.d.erro ? ['conferir', 'lar'] : s9.ok ? ['PDF final pronto', 'ok'] : s9.lendo ? ['procurando', 'cz'] : ['falta PDF final', 'lar'];
          // v429 (A2): P09 e P14A dizem quantas linhas do passo 3 têm o PDF final e quais faltam
          var gdE = x.d.guardado ? ' · o PDF da equipe está guardado e não vai' : '';
          var sTx = !s9 || x.ap !== true ? '' : s9.eq ? (x.d.arqs ? 'PDF pronto da equipe: é ele que vai no pacote' : x.d.erro ? 'PDF da equipe: ' + x.d.erro : s9.ok ? (s9.n > 1 ? s9.n + ' PDFs finais feitos' : 'PDF final feito') + ' pelo site (Relatórios e anexos)' : 'falta: ' + s9.falta.join(', ') + ' (pelo site), ou envie o PDF pronto da equipe') : x.d.arqs ? 'PDF da equipe: é ele que vai no pacote (' + x.d.arqs.map(function (a) { return X.anxNomeVer(a.nome); }).join('; ') + ')' : x.d.erro ? 'PDF da equipe: ' + x.d.erro + (x.d.meio ? ' ou escolha o do site' : '') : !s9.n ? 'nenhuma OAE escolhida na ' + ordinal(m.n) + ' (escolha em Nossa medição)' : s9.prontos + ' de ' + s9.n + ' com PDF final (Relatórios e anexos)' + (s9.falta.length ? '; falta: ' + s9.falta.join(', ') : '');
          var quem = x.de && x.de.por ? ' · ' + (x.de.aplica ? 'se aplica' : 'não se aplica') + ' por ' + x.de.por : '';
          var e9 = x.id === '09', eA = x.id === '14A', nb = e9 ? m.oae.p09 : eA ? m.oae.p14 : null, qb = e9 ? m.oae.q09 : eA ? m.oae.q14 : 0, bol = x.qb != null;   // v443: bol = P13, P15E ou P17 com o boletim lido
          if (bol) qb = x.qb;
          var qtx = function (v) { return Number(v).toLocaleString('pt-BR', { maximumFractionDigits: e9 || bol ? 4 : 0 }) + (e9 ? ' m²' : bol ? '' : ' un.'); };   // (Neon) P13 e P15E sem unidade: a do boletim varia
          var ob = bol ? (qb > 1e-9 ? qtx(qb) : x.zero ? 'relatório sem medir' : 'sem quantidade') : nb == null || !m.oae.lido ? '' : nb ? nb + (e9 ? (nb === 1 ? ' OAE' : ' OAEs') : (nb === 1 ? ' inspeção' : ' inspeções')) + ' · ' + qtx(qb) : qb > 1e-9 ? qtx(qb) + ' digitados à mão' : (e9 ? 'nenhuma OAE' : 'nenhuma inspeção');
          // v419 (D9, aprovado em 14/12): a decisão continua à mão; o Pacote avisa quando não bate com a quantidade do boletim
          var naoBate = !bol && (nb == null || !m.oae.lido) ? '' : x.ap === true && !(qb > 1e-9) && !x.zero ? 'P' + X.extCod(x.id) + ' marcado como se aplica, mas o boletim da ' + m.n + 'ª não tem P' + X.extCod(x.id) : x.ap === false && qb > 1e-9 ? 'P' + X.extCod(x.id) + ' marcado como não se aplica, mas o boletim da ' + m.n + 'ª tem ' + ob : '';
          return '<li' + (naoBate ? ' class="pac-naobate"' : '') + '><span>P' + esc(X.extCod(x.id)) + ' · ' + esc(x.nome) + '<small>' + esc((x.ap ? (s9 ? sTx + gdE : (x.d.mesmo ? 'o mesmo PDF do P' + x.d.mesmo + ': ' : '') + drvTxt(x.d, m.n)) : x.ap === false ? 'fica fora do pacote deste mês' : 'diga se entra neste mês') + quem + (ob ? ' · no boletim da ' + m.n + 'ª: ' + ob : '')) + '</small>' + (naoBate ? '<small class="sup-falta" role="note">' + esc(naoBate) + '</small>' : '') + '</span><span class="sup-sel ' + sel[1] + '">' + esc(sel[0]) + '</span>' +
            (api.pode() ? (x.ap !== true ? bt('Se aplica', 'pac-ext-ap', ' data-p="' + esc(x.id) + '" data-v="1"' + (X.extVai() ? ' disabled' : '')) : '') + (x.ap !== false ? bt('Não se aplica', 'pac-ext-ap', ' data-p="' + esc(x.id) + '" data-v="0"' + (X.extVai() ? ' disabled' : '')) : '') : '') +
            (x.ap && s9 && api.pode() && !X.entregue(m.n) && (x.d.arqs || x.d.guardado || x.d.meio) ? bt(x.d.guardado ? 'Usar o da equipe' : 'Usar o do site', 'pac-de', ' data-p="' + esc(x.id) + '" data-v="' + (x.d.guardado ? 'equipe' : 'site') + '"' + (X.extVai() ? ' disabled' : '')) : '') +   // v478
            (x.ap && x.d.envia && api.pode() && !X.entregue(m.n) ? up(s9 ? (x.d.arqs ? 'Trocar o da equipe' : 'Enviar o da equipe') : x.d.arqs && !x.d.mesmo ? 'Trocar os PDFs' : 'Enviar os PDFs', 'data-pac-ext="' + esc(x.id) + '"' + (x.id === '06' ? '' : ' multiple'), 'application/pdf,.pdf', !envia) : '') +
            (x.ap && s9 ? bt('Relatórios e anexos ›', 'pg', ' data-v="anx"') : '') + '</li>';
        }).join('') + X.extResto({ iso: String(m.ref || '').slice(0, 7) + '-01', n: m.n }, function (t, d, b, l2) { return '<li><span>' + t + '<small>' + d + '</small></span>' + b + '</li>' + (l2 ? '<li class="pac-ext">' + l2 + '</li>' : ''); },   // v463
          api.pode() && !X.entregue(m.n) ? function (id) { return bt('Se aplica', 'pac-ext-ap', ' data-p="' + esc(id) + '" data-v="1"' + (X.extVai() ? ' disabled' : '')); } : null) + '</ul>');
      // v481: a planilha e as DIPs só valem com a medição fechada; o aviso fica antes das duas, com o caminho
      if (!E.med.fech && !ent) l += '<li class="pac-av"><p class="sup-tira"><b>' + (m.estado ? 'Feche a ' : 'Abra e feche a ') + ordinal(m.n) + ' antes.</b> A planilha e as DIPs feitas com a medição ' + (m.estado === 'rascunho' ? 'em rascunho' : 'sem fechar') + ' são recusadas. <button type="button" class="sup-lnk" data-s="pg" data-v="medsup">Ir para Nossa medição ›</button></p></li>';
      var pl = E.med.pl, nmX = pl.xlsx ? (pl.xlsx.name || pl.xlsx.nome) : '', nmP = pl.pdf ? pl.pdf.name : '';
      l += linha(E.med.ok ? 'ok' : 'falta', 'Planilha da ' + ordinal(m.n) + ' (Excel e PDF)', E.med.fech ? 'o Excel de Nossa medição e o PDF que ele salva' : 'só vale depois de fechar a ' + ordinal(m.n), !E.med.fech && !nmX && !nmP && !st.xlsx[m.n] && !st.pdf[m.n] ? '' : (nmX ? 'Excel: ' + esc(nmX) + (pl.xlsxEsc ? gdTx(st.xlsx[m.n]) : ' (montado nesta aba)') + '. ' : 'Excel: monte em Nossa medição ou escolha aqui. ') + (nmP ? 'PDF: ' + esc(nmP) + gdTx(st.pdf[m.n]) + '.' : 'PDF: o que o Excel salvou (escolha aqui).') + (pl.velho ? ' A medição mudou (reaberta, outra versão ou outro valor) depois do arquivo: monte ou escolha de novo.' : '') + (pl.audTxt ? ' <b class="' + (pl.audOk ? '' : 'sup-falta') + '">' + esc(pl.audTxt) + '.</b>' : ''),
        E.med.ok ? ['pronta', 'ok'] : !E.med.fech ? [m.estado === 'rascunho' ? 'rascunho · falta fechar' : 'não começou', 'lar'] : ['fechada · faltam arquivos', 'az'],
        up(nmX ? 'Trocar o Excel' : 'Escolher o Excel', 'data-pac-xlsx="' + m.n + '"', '.xlsx,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet') + up(nmP ? 'Trocar o PDF' : 'Escolher o PDF', 'data-pac-mpdf="' + m.n + '"', 'application/pdf,.pdf') + bt('Nossa medição ›', 'pg', ' data-v="medsup"'));
      var eq = X.eqAtual(), nd = eq.dips.length, adm = api.admin && api.admin(), dd = E.dip.mem, dr = E.dip.d;
      var dDet = dd ? 'Montado' + (dd.gd ? ' e guardado neste computador: ' : ' nesta aba: ') + esc(dd.nome) + ' · ' + dd.pags + ' páginas' + (dd.sem ? ' · ' + dd.sem + (dd.sem === 1 ? ' pessoa sem' : ' pessoas sem') + ' imagem da assinatura' : '') + '.' : E.dip.mudou ? '<b class="sup-falta">As DIPs montadas antes não valem mais (equipe, assinatura, período ou versão da medição mudou): monte de novo.</b>' : '';
      dDet += (dr.arqs ? ' No Drive como anexo do P01: ' + esc(drvTxt(dr, m.n)) + '.' + (E.dip.velho ? ' <b class="sup-falta">' + esc(E.dip.velho) + '.</b>' : '') : dr.lendo ? ' Procurando o anexo do P01 no Drive…' : dr.semAcesso ? '' : dr.erro ? ' <b class="sup-falta sup-imp">Anexo do P01: ' + esc(dr.erro) + '.</b>' : ' Ainda não está como anexo do P01.');
      l += linha(E.dip.ok && E.med.fech ? 'ok' : 'falta', 'DIPs de ' + esc(mesNome(m.ref, true)) + ' (' + nd + ') em PDF', E.med.fech ? 'da página Equipe e DIPs, com as assinaturas guardadas' : 'só valem depois de fechar a ' + ordinal(m.n), dDet,
        E.dip.ok && E.med.fech ? ['pronto', 'ok'] : dd && !E.med.fech ? ['montado antes de fechar', 'lar'] : ['o site gera', 'az'],
        (cel ? '' : adm && !dipPodeMontar(m) ? '<small class="sup-cinza">A equipe guardada é a de hoje: para a ' + ordinal(m.n) + ' vale o PDF das DIPs enviado naquele mês.</small>' : adm ? bt(st.dipVai ? 'Montando…' : dd ? 'Montar de novo' : 'Montar o PDF', 'pac-dip', st.dipVai || ocupa ? ' disabled' : '') : '<small class="sup-cinza">Só o Administrador monta (as assinaturas só ele vê).</small>') +
        (dd ? bt('Baixar', 'pac-dip-baixa') : '') + (dd && dr.envia && api.pode() ? bt(dr.arqs ? 'Trocar o anexo do P01' : 'Enviar como anexo do P01', 'pac-dip-p01', X.anxEnv() || ocupa ? ' disabled' : '') : '') + bt('Equipe e DIPs ›', 'pg', ' data-v="equipe"'));
      var C = E.cert, cTxt = C.lendo ? 'procurando' : C.venc ? C.venc + (C.venc === 1 ? ' vencida ou sem validade' : ' vencidas ou sem validade') : C.semPdf ? C.semPdf + ' sem PDF' : !C.art.arqs ? 'falta a ART' : 'em dia';
      var sub = '';
      if (st.verCert) {
        sub = '<p class="sup-nota pac-cx">Certidão nova: escreva a emissão e a validade e escolha o PDF. O site grava as datas antes de enviar.</p><ul class="pac-sub">' + C.cs.map(function (c) {
          var envia = c.d.envia && api.pode() && !X.anxEnv() && !ocupa, edC = api.pode() && !X.entregue(m.n), dt = edC ? certDt(c.k) : null, rC = esc(c.nome + ' ' + c.emp);   // v478: a emissão e a validade aqui; o PDF escolhido grava as duas antes de subir
          return '<li><span>' + esc(c.nome) + ' · ' + esc(c.emp) + '<small>validade ' + esc(c.val || '—') + ' · ' + esc(c.velho || drvTxt(c.d, m.n)) + '</small></span><span class="sup-sel ' + c.sit[1] + '">' + esc(c.sit[0]) + '</span>' +
            '<span class="pac-ct lin">' + (edC ? '<label class="lb">Emissão <input type="date" data-pac-ce="' + esc(c.k) + '" value="' + esc(dt.e) + '" aria-label="Emissão: ' + rC + '"></label><label class="lb">Validade <input type="date" data-pac-cv="' + esc(c.k) + '" value="' + esc(dt.v) + '" aria-label="Validade: ' + rC + '"></label>' : '') +
            (edC ? bt('Salvar a data', 'pac-cert-data', ' data-p="' + esc(c.k) + '"' + (st.cd[c.k] ? '' : ' hidden')) : '') +
            (c.d.envia && edC ? up(c.d.arqs ? 'Trocar o PDF' : 'Enviar o PDF', 'data-pac-cert="' + esc(c.k) + '"', 'application/pdf,.pdf', !envia) : '') + '</span></li>';
        }).join('') + '<li><span>ART do contrato 393 (anexo do P01 e do 14E)<small>' + esc(drvTxt(C.art, m.n)) + '</small></span><span class="sup-sel ' + (C.art.arqs ? 'ok' : 'lar') + '">' + (C.art.arqs ? 'tem' : 'falta') + '</span>' +
          (C.art.envia && api.pode() && !X.entregue(m.n) ? up(C.art.arqs ? 'Trocar o PDF' : 'Enviar o PDF', 'data-pac-art="1"', 'application/pdf,.pdf', !!X.anxEnv() || !!ocupa) : '') + '</li></ul>';
      }
      l += linha(C.ok ? 'ok' : C.lendo ? 'lendo' : 'falta', 'Certidões Magna e Enecon e ART', 'a validade e o PDF de cada uma', (C.cs.length - C.semPdf) + ' de ' + C.cs.length + ' com PDF.',
        [cTxt, C.ok ? 'ok' : C.lendo ? 'cin' : 'lar'], bt(st.verCert ? 'Fechar a lista' : 'Ver as ' + C.cs.length + ' e enviar os PDFs', 'pac-cert-ver') + bt('ART e certidões ›', 'pg', ' data-v="art:cert"'), sub);
      var num = numC(m.n);
      l += linha(E.of.ok ? 'ok' : 'falta', 'Ofício de encaminhamento (carta ALT)', 'leva o número da carta e o valor ' + (E.med.fech ? 'fechado' : 'da medição') + (m.total != null ? ' (' + esc(dinheiro(m.total)) + (E.med.fech ? '' : ', ainda de rascunho') + ')' : ''), '',
        E.of.ok ? ['o site gera', 'az'] : [m.estado === 'rascunho' ? 'valor ainda de rascunho' : 'falta fechar a medição', 'lar'],
        '<label class="lb">Nº da carta <input type="text" inputmode="numeric" maxlength="4" data-pac-num="' + m.n + '" value="' + esc(num) + '" placeholder="XXX"' + (api.pode() && !X.entregue(m.n) ? '' : ' disabled') + '></label>' +
        bt('Baixar a carta (Word)', 'pac-carta', m.total == null || ocupa ? ' disabled' : '') + bt('Copiar o texto do ofício (SEI)', 'pac-oficio', m.total == null ? ' disabled' : ''));
      var ck = '';
      if (st.ver21) ck = '<div class="sup-tab pac-ck" style="grid-column:2/-1;margin-top:10px"><table><thead><tr><th>Requisito</th><th>Sim</th><th>Não</th><th>N/A</th><th>OBS</th></tr></thead><tbody>' + CK21.map(function (x, i) {
        return '<tr><td>' + (i + 1) + '. ' + esc(x[0]) + '</td><td class="m">' + (x[1] === 's' ? 'X' : '') + '</td><td class="m">' + (x[1] === 'n' ? 'X' : '') + '</td><td class="m">' + (x[1] === 'na' ? 'X' : '') + '</td><td>' + (x[2] ? 'SEI ____ · ' + esc(x[2]) : '') + '</td></tr>';
      }).join('') + '</tbody></table></div>';
      l += linha('ok', 'Check list de 21 itens', 'modelo do SEI, já marcado', ent ? 'Processo ' + esc(ent.processo) + '.' : '',
        ['o site gera', 'az'], bt('Baixar o check list (Word)', 'pac-check', m.ref && !ocupa ? '' : ' disabled') + bt(st.ver21 ? 'Fechar os itens' : 'Ver os 21 itens', 'pac-ck-ver'), ck);
      // como fica o .zip
      var R = m.ref ? raizZip(m) : '…', nomesRel = rp.ids.map(function (id) { return X.relNomeBase(id, { n: m.n, ref: m.ref }) + '.pdf'; });
      var arv = R + '.zip\n├─ 01 Ofício e check list\n│  ├─ ' + cartaNome(m) + '\n│  ├─ Check list - ' + m.n + 'ª medição.docx\n│  └─ Ofício (texto para o SEI).txt\n├─ 02 Medição (Excel e PDF)\n│  ├─ ' + (nmX || '(o Excel da ' + m.n + 'ª)') + '\n│  └─ ' + (nmP || '(o PDF da planilha)') +
        '\n├─ 03 Relatórios\n│  ├─ 01 - PRODUTO 01 - Coordenação-Geral\n│  │  └─ ' + (nomesRel[0] || '') + '\n│  └─ … os ' + rp.tot + ', nas pastas da 46ª\n├─ 04 DIPs\n│  └─ ' + dipNome(m) + '\n├─ 05 Certidões e ART\n│  └─ os PDFs de cada certidão e a ART\n└─ 06 Word (como saíram do site)';
      arv = arv.split('\n').map(function (x) { return x.length > 62 ? x.slice(0, 60) + '…' : x; }).join('\n');
      h += '<div class="pac-g"><section class="pac-card"><h4>O que vai no pacote</h4><ul class="pac-l">' + l + '</ul>' +
        (cel ? '<p class="sup-nota">O .zip e o PDF das DIPs só no computador (são centenas de páginas).</p>' : '') +
        (!E.tudo ? '<p class="sup-nota">Falta: ' + esc(faltaZip.join('; ')) + '.' + (!cel && E.algum && !ocupa ? ' <button type="button" class="btn small" data-s="pac-zip-parcial">Baixar só o que já está pronto</button>' : '') + '</p>' : cel ? '<p class="sup-nota sup-ok">Tudo pronto para baixar no computador.</p>' : '') +
        '<p class="pac-prog" id="supAnxPdfProg" role="status">' + esc(X.anxOcupa() || (st.dipVai ? 'Montando as DIPs…' : '')) + '</p>' + (X.anxEnv() ? '<p class="pac-prog" id="supAnxEnv" role="status">' + esc(X.anxEnv()) + '</p>' : '') + '</section>' +
        '<section class="pac-card"><h4>Como fica o .zip <small>as pastas da 46ª</small></h4><pre class="pac-zip">' + esc(arv) + '</pre>' +
        '<p class="sup-nota">No SEI da 46ª: [01] ofício · [02] medição · [03] ART · [04] DIPs · [05] e [06] documentação Enecon e Magna · [07] relatórios (.rar com uma pasta por produto) · depois BDP, formulário e check list do fiscal.</p></section></div>';
      // 5 · entregue
      h += '<section class="pac-card pac-ent"><h4>Entregue <small>depois de protocolar</small></h4>' + entHtml(m, ent) + '</section>';
      return h;
    }
    function entHtml(m, ent) {
      var f0 = st.ent[m.n], pode = api.pode(), corr = !!(f0 && f0.corrige && pode), f = ent && !corr ? null : f0;   // (Neon, v392) o rascunho não esconde a entrega feita
      if (ent && !corr) {
        return '<div class="pac-ent-ok"><span class="sup-sel ' + (ent.gravando ? 'az">gravando' : 'ok">entregue') + '</span><span>Processo SEI <b>' + esc(ent.processo) + '</b> · protocolada em <b>' + esc(dBr(ent.data)) + '</b></span>' +
          '<small class="sup-cinza">marcado por ' + esc(ent.por) + (ent.em ? ' em ' + esc(dBr(ent.em.slice(0, 10))) : '') + (ent.n > 1 ? ' · corrigido ' + (ent.n - 1) + (ent.n === 2 ? ' vez' : ' vezes') : '') + '</small>' +
          (pode ? bt('Corrigir', 'pac-ent-corrige') : '') + '</div><p class="sup-nota">A ' + ordinal(m.n) + ' fica só leitura: não reabre em Nossa medição.</p>' +
          (ent.gravando ? '' : X.medEntregue(m.n) ? '<p class="sup-nota">Mês travado no banco (dados do mês, ICM e reabrir).' + (ehAdm() ? ' ' + bt('Desfazer a entrega', 'pac-desfaz') : '') + '</p>'
            : '<p class="sup-nota sup-falta">O mês ainda não está travado no banco.' + (pode ? ' ' + bt('Travar o mês', 'pac-trava') : '') + (ehAdm() ? ' ' + bt('Desfazer a entrega', 'pac-desfaz') : '') + '</p>');
      }
      var tb = X.medEntregue(m.n);   // (Neon, 4ª) travada no banco sem a entrega na ficha: o Administrador pode desfazer
      if (tb && !corr) return '<p class="sup-nota sup-falta">O banco tem a ' + ordinal(m.n) + ' como entregue (processo ' + esc(tb.entregue_processo || '') + '), mas a ficha do 393 não.' + (ehAdm() ? ' ' + bt('Desfazer a entrega', 'pac-desfaz') : ' Fale com o Administrador.') + '</p>';
      if (m.estado !== 'fechada') return '<p class="sup-nota">Depois de fechar a ' + ordinal(m.n) + ' em Nossa medição e protocolar no SEI, anote aqui o processo e a data.</p>';
      var v = f || { proc: '', data: '' };
      if (!pode) return '<p class="sup-nota">Depois de protocolar no SEI, o processo e a data são anotados aqui. Marcam: Administrador, engenheiro e auxiliar.</p>';   // v392 (N30): quem só consulta não vê campos
      return '<div class="pac-ent-f"><label>Processo SEI<input type="text" data-pac-ent="proc" value="' + esc(v.proc) + '" placeholder="50602.00____/2026-__" inputmode="numeric" maxlength="20"></label>' +
        '<label>Data do protocolo<input type="date" data-pac-ent="data" value="' + esc(v.data) + '" max="' + hoje() + '"></label>' +
        bt(corr ? 'Corrigir a entrega da ' + ordinal(m.n) : 'Marcar a ' + ordinal(m.n) + ' como entregue', 'pac-ent', '', true) + (corr ? bt('Cancelar', 'pac-ent-cancela') : '') +
        '<span class="sup-nota">a medição fica só leitura e não reabre</span></div>';
    }
    function cartaNome(m) { var d = hoje(); return 'CARTA ALT ' + (numC(m.n) || 'XXX') + '-' + d.slice(0, 4) + ' - Encaminhamento da ' + m.n + 'ª medição - ' + d.slice(8, 10) + '.' + d.slice(5, 7) + '.' + d.slice(2, 4) + '.docx'; }
    function dipNome(m) { return 'Declaração Individual de Part. Magna e Enecon - ' + m.n + 'ª (' + (m.ref ? MESES[Number(m.ref.slice(5, 7)) - 1].slice(0, 3).toUpperCase() + '-' + m.ref.slice(2, 4) : '') + ').pdf'; }

    // ---------------------------------------------------------------- textos do ofício (SEI) e da carta
    function oficioTxt(m) {
      var mes = cap(MESES[Number(m.ref.slice(5, 7)) - 1]) + '/' + m.ref.slice(0, 4);
      return 'Assunto: ' + m.n + 'º Medição Parcial - ' + mes + ' - CT 02 00393/2022 - LOTE: 02 - CONSÓRCIO MAGNA/ENECON.\n\nPrezado Senhor,\n\n' +
        'Segue em anexo a documentação referente à ' + m.n + 'ª MEDIÇÃO PARCIAL da Obra de Execução dos Serviços Técnicos Especializados de Supervisão e Apoio à Fiscalização na Execução das Ações de Manutenção e Restauração Rodoviária na Rodovia BR-230/PA, sob a jurisdição da Unidade Local de Altamira, sob jurisdição da Superintendência Regional do DNIT no estado do Pará , relativo ao período de ' + dBr(m.ini) + ' à ' + dBr(m.fim) + '. Objeto do contrato nº 02 00393/2022 - LOTE: 02.\n\n' +
        'A empresa responsável é o Consórcio Magna/Enecon, inscrita sob o CNPJ nº 33.830.043/0001-53, o valor da Medição é ' + dinheiro(m.total) + ' (' + extensoMin(m) + ').\n\nAtenciosamente,';
    }
    function cartaDoc(m, M) {
      var d = hoje(), num = numC(m.n) || 'XXX', mes = cap(MESES[Number(m.ref.slice(5, 7)) - 1]) + '/' + m.ref.slice(0, 4);
      var s = X.s93(), proc = (s && X.val(s, 'processo')) || CARTA.processoBase;
      var A = { f: 'Arial' }, cp = '<w:pStyle w:val="Corpodetexto"/>', corpo = '<w:spacing w:line="360" w:lineRule="auto"/><w:ind w:firstLine="1134"/><w:jc w:val="both"/>';
      var x = wp('<w:spacing w:before="82"/>', wr('CARTA ALT – ' + num + '/' + d.slice(0, 4), { b: true, hl: num === 'XXX' ? 'yellow' : '' }) + wr(' - Contrato nº 02 00393/2022')) + wp(cp) +
        wp(cp + '<w:spacing w:before="92"/><w:ind w:left="5939"/>', wr('Altamira, ' + dataExt(d) + '.')) + wp(cp) + wp(cp, wr('Ao')) +
        wp('<w:spacing w:before="161"/>', wr('DNIT - Departamento Nacional de Infraestrutura de Transportes', { b: true })) +
        wp('<w:contextualSpacing/><w:jc w:val="both"/>', wr('Unidade Local de Altamira/PA')) +
        wp('<w:contextualSpacing/><w:jc w:val="both"/>', wr('Engº ' + CARTA.fiscal)) + wp(cp, wr('Fiscal Técnico do Contrato nº 02 00393/2022.')) + wp(cp) +
        '<w:tbl><w:tblPr><w:tblStyle w:val="TableNormal1"/><w:tblW w:w="5000" w:type="pct"/><w:tblLook w:val="01E0" w:firstRow="1" w:lastRow="1" w:firstColumn="1" w:lastColumn="1" w:noHBand="0" w:noVBand="0"/></w:tblPr><w:tblGrid><w:gridCol w:w="9779"/></w:tblGrid>' +
        '<w:tr><w:trPr><w:trHeight w:val="292"/></w:trPr><w:tc><w:tcPr><w:tcW w:w="4272" w:type="pct"/><w:vAlign w:val="center"/></w:tcPr>' +
        wp('<w:pStyle w:val="TableParagraph"/><w:spacing w:before="16"/>', wr('Assunto: ', { b: true, f: A.f }) + wr('Encaminhamento da ' + m.n + 'ª Medição Parcial – ' + mes + '.', { b: true, f: A.f })) + '</w:tc></w:tr></w:tbl>' +
        wp(cp + '<w:ind w:firstLine="349"/>', wr('Ref.: ', { i: true }) + wr('Contrato nº 02 00393/2022 – Lote 02; Processo nº ' + proc + '; período de ' + dBr(m.ini) + ' a ' + dBr(m.fim) + '.', { i: true })) + wp(cp) +
        wp(corpo, wr('O Consórcio Magna-Enecon, formado pelas empresas MAGNA Engenharia Ltda. (líder do Consórcio), inscrita no CNPJ/MF sob o nº 33.980.905/0001-24, e ENECON Engenharia Ltda., inscrita no CNPJ/MF sob o nº 33.830.043/0001-53, que mantém com esse Departamento o Contrato nº 02 00393/2022, cujo objeto é a execução dos serviços técnicos especializados de supervisão e apoio à fiscalização das ações de manutenção e restauração rodoviária na BR-230/PA, sob a jurisdição da Unidade Local de Altamira, vem, por meio desta, encaminhar a documentação referente à ' + m.n + 'ª MEDIÇÃO PARCIAL, relativa ao período de ' + dBr(m.ini) + ' a ' + dBr(m.fim) + ', no valor de ' + dinheiro(m.total) + ' (' + extensoMin(m) + ').')) +
        wp(corpo, wr('Seguem, em anexo: a medição (boletim, memórias de cálculo e Curva S), em Excel e em PDF; os relatórios dos produtos do mês; as declarações individuais de participação da equipe; a ART do contrato; e as certidões de regularidade fiscal e trabalhista das empresas consorciadas.')) +
        wp(corpo, wr('Colocamo-nos à disposição para os esclarecimentos que se fizerem necessários.')) +
        wp(corpo, wr('Atenciosamente,') + '<w:r><w:br/></w:r><w:r><w:br/></w:r><w:r><w:br/></w:r>') +
        wp('<w:keepNext/><w:keepLines/><w:jc w:val="center"/>', wr('______________________________________________') + '<w:r><w:br/></w:r>' + wr(CARTA.assina, { b: true })) +
        wp('<w:keepNext/><w:keepLines/><w:jc w:val="center"/>', wr(CARTA.cargo)) + wp('<w:jc w:val="center"/>', wr('CONSÓRCIO MAGNA/ENECON', { b: true }));
      return XMLH + '<w:document ' + M.ns + '><w:body>' + x + M.sect + '</w:body></w:document>';
    }
    function comCarta() {
      if (window.SUP_CARTA_ALT) return Promise.resolve(window.SUP_CARTA_ALT);
      return new Promise(function (ok, no) {
        var sc = document.createElement('script'); sc.src = 'sup-pacote-carta.js';
        sc.onload = function () { if (window.SUP_CARTA_ALT) ok(window.SUP_CARTA_ALT); else no(new Error('modelo da carta incompleto')); };
        sc.onerror = function () { sc.remove(); no(new Error('sem sinal para carregar o modelo da carta')); };
        document.head.appendChild(sc);
      });
    }
    function cartaBytes(m) {
      return Promise.all([comCarta(), X.comRel()]).then(function (r) {
        var M = r[0], SR = r[1], enc = new TextEncoder();
        var lista = Object.keys(M.partes).map(function (k) { return { nome: k, bytes: u8(M.partes[k]) }; });
        lista.push({ nome: 'word/document.xml', bytes: enc.encode(cartaDoc(m, M)) }, { nome: 'docProps/core.xml', bytes: enc.encode(core('Carta de encaminhamento da ' + m.n + 'ª medição')) });
        lista.sort(function (a, b) { return a.nome === '[Content_Types].xml' ? -1 : b.nome === '[Content_Types].xml' ? 1 : 0; });
        return SR.zip(lista);
      });
    }
    // o check list: um Word simples (A4 em pé, Arial 9), tabela com as 6 colunas do SEI
    function checkBytes(m, ent) {
      return X.comRel().then(function (SR) {
        var enc = new TextEncoder(), A9 = { f: 'Arial', sz: 18 }, AB = { f: 'Arial', sz: 18, b: true }, HL = { f: 'Arial', sz: 18, hl: 'yellow' };
        var bd = '<w:tcBorders><w:top w:val="single" w:sz="4" w:color="808080"/><w:left w:val="single" w:sz="4" w:color="808080"/><w:bottom w:val="single" w:sz="4" w:color="808080"/><w:right w:val="single" w:sz="4" w:color="808080"/></w:tcBorders>';
        var W = [3600, 520, 520, 520, 1800, 2678];
        var cel = function (w, c, jc, sh) { return '<w:tc><w:tcPr><w:tcW w:w="' + w + '" w:type="dxa"/>' + bd + (sh ? '<w:shd w:val="clear" w:color="auto" w:fill="' + sh + '"/>' : '') + '<w:vAlign w:val="center"/></w:tcPr>' + wp('<w:spacing w:before="40" w:after="40"/>' + (jc ? '<w:jc w:val="' + jc + '"/>' : ''), c) + '</w:tc>'; };
        var cab = '<w:tr><w:tblHeader/>' + ['REQUISITO', 'SIM', 'NÃO', 'N/A', 'OBS', 'EM CONFORMIDADE'].map(function (t, i) { return cel(W[i], wr(t, AB), 'center', 'D9D9D9'); }).join('') + '</w:tr>';
        var linhas = CK21.map(function (x, i) {
          return '<w:tr><w:cantSplit/>' + cel(W[0], wr((i + 1) + '. ' + x[0], A9)) + cel(W[1], wr(x[1] === 's' ? 'X' : '', AB), 'center') + cel(W[2], wr(x[1] === 'n' ? 'X' : '', AB), 'center') + cel(W[3], wr(x[1] === 'na' ? 'X' : '', AB), 'center') +
            cel(W[4], x[2] ? wr('SEI ________', HL) + wr('\n' + x[2], A9) : '') + cel(W[5], wr(x[3], { f: 'Arial', sz: 16 })) + '</w:tr>';
        }).join('');
        var tbl = '<w:tbl><w:tblPr><w:tblW w:w="' + W.reduce(function (a, b) { return a + b; }, 0) + '" w:type="dxa"/><w:jc w:val="center"/><w:tblLayout w:type="fixed"/></w:tblPr><w:tblGrid>' + W.map(function (w) { return '<w:gridCol w:w="' + w + '"/>'; }).join('') + '</w:tblGrid>' + cab + linhas + '</w:tbl>';
        var proc = ent ? wr(ent.processo, A9) : wr('50602.______/' + (m.ref || '').slice(0, 4) + '-__', HL);
        var x = wp('<w:jc w:val="center"/><w:spacing w:after="120"/>', wr('Instrução Processual - Lista de Verificação', { f: 'Arial', sz: 24, b: true })) +
          wp('', wr('Processo n°: ', AB) + proc) + wp('', wr('Contrato n°: ', AB) + wr('02 00393/2022', A9)) + wp('', wr('Contratada: ', AB) + wr('CONSÓRCIO MAGNA/ENECON', A9)) +
          wp('<w:jc w:val="both"/>', wr('Objeto: ', AB) + wr(OBJ_SEI, A9)) + wp('<w:spacing w:after="160"/>', wr('Período: ', AB) + wr(dBr(m.ini) + ' à ' + dBr(m.fim) + ' - ' + m.n + 'ª Medição Parcial', A9)) + tbl +
          wp('<w:spacing w:before="200"/>', wr('MEDIÇÃO ATENDE AOS QUESITOS DO CHECK-LIST:   ', AB) + wr('SIM ( X )   NÃO (   )   PARCIALMENTE (   )', A9)) +
          wp('<w:spacing w:before="360"/><w:jc w:val="center"/>', wr('(assinado eletronicamente)\nFiscal Técnico do contrato\n02 00393/2022', A9)) +
          wp('<w:spacing w:before="240"/>', wr('Preparado pelo site da supervisão (' + dBr(hoje()) + ') com as marcas do check list da 46ª. Os números SEI em amarelo se completam depois de subir os documentos.', { f: 'Arial', sz: 14, i: true }));
        var sect = '<w:sectPr><w:pgSz w:w="11906" w:h="16838"/><w:pgMar w:top="1134" w:right="851" w:bottom="1134" w:left="851" w:header="709" w:footer="709" w:gutter="0"/></w:sectPr>';
        var doc = XMLH + '<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><w:body>' + x + sect + '</w:body></w:document>';
        var estilos = XMLH + '<w:styles xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:docDefaults><w:rPrDefault><w:rPr><w:rFonts w:ascii="Arial" w:hAnsi="Arial" w:cs="Arial" w:eastAsia="Arial"/><w:sz w:val="18"/><w:szCs w:val="18"/><w:lang w:val="pt-BR"/></w:rPr></w:rPrDefault><w:pPrDefault><w:pPr><w:spacing w:after="40" w:line="240" w:lineRule="auto"/></w:pPr></w:pPrDefault></w:docDefaults><w:style w:type="paragraph" w:default="1" w:styleId="Normal"><w:name w:val="Normal"/></w:style></w:styles>';
        var lista = [
          { nome: '[Content_Types].xml', bytes: enc.encode(XMLH + '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/><Override PartName="/word/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.styles+xml"/><Override PartName="/docProps/core.xml" ContentType="application/vnd.openxmlformats-package.core-properties+xml"/></Types>') },
          { nome: '_rels/.rels', bytes: enc.encode(XMLH + '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/><Relationship Id="rId2" Type="http://schemas.openxmlformats.org/package/2006/relationships/metadata/core-properties" Target="docProps/core.xml"/></Relationships>') },
          { nome: 'docProps/core.xml', bytes: enc.encode(core('Check list da ' + m.n + 'ª medição')) },
          { nome: 'word/document.xml', bytes: enc.encode(doc) },
          { nome: 'word/_rels/document.xml.rels', bytes: enc.encode(XMLH + '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rIdS" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>') },
          { nome: 'word/styles.xml', bytes: enc.encode(estilos) }
        ];
        return SR.zip(lista);
      });
    }

    // ---------------------------------------------------------------- DIPs em PDF (pdf-lib), no formato do [04] da 46ª
    // A4; marca do consórcio no alto à direita; Calibri 12 do original trocada pela Helvetica 11 (a única fonte que o pdf-lib tem sem arquivo)
    function dipCfg(m) {
      var y = Number(m.fim.slice(0, 4)), mm = Number(m.fim.slice(5, 7)) + 1; if (mm > 12) { mm = 1; y++; }
      return { n: String(m.n), ini: m.ini, fim: m.fim, data: y + '-' + z2(mm) + '-01' };
    }
    // (Sol, F5 1ª rodada) as DIPs montadas valem para o período, a versão e a equipe com que foram montadas
    function dipChave(m, fixa) { var e = X.eqAtual(); return JSON.stringify([m.n, m.ini, m.fim, m.versao || 0, e, dipCfg(m), X.assinRev ? X.assinRev(fixa) : '']); }   // fixa (revisão da v478): a que se guarda no computador, sem a contagem de trocas desta aba   // (Sol, 19ª) e a revisão das assinaturas   // (Sol, 18ª) a equipe inteira (nomes, empresas, vínculos)
    // a equipe guardada é a de hoje: só monta as DIPs da medição em andamento (ou da última fechada ainda não entregue)
    // (Sol, 20ª) antes de baixar ou enviar as DIPs: relê assinaturas, equipe e medição; mudou ou não deu para ler, para com o motivo
    function dipConfere(m, faz) {
      var d0 = st.dip[m.n], se0 = sessao(), st0 = st; if (!d0 || st.dipVai || !ehAdm()) return;
      st.dipVai = true; X.desenha();   // (Sol, 21ª) o seletor espera a releitura
      X.frescos().then(function () {
        st0.dipVai = false; X.desenha();   // (Sol, 22ª) o "Montando" some em todo caminho (Neon: no estado de quem pediu)
        if (X.anxSess() !== se0 || st.dip[m.n] !== d0) { api.toast('A pessoa entrando mudou: as DIPs não foram baixadas nem enviadas.', 7000); return; }
        var rfA = X.relRef(); if (!rfA || rfA.n !== m.n) { api.toast('A medição escolhida mudou: as DIPs da ' + ordinal(m.n) + ' não foram baixadas nem enviadas.', 7000); X.desenha(); return; }
        var m2 = med(m.n);
        if (!dipPodeMontar(m2) || d0.chave !== dipChave(m2)) { api.toast('As DIPs mudaram (assinatura, equipe, período ou versão da medição): monte de novo.', 7000); X.desenha(); return; }
        faz(d0);
      }, function (e) { st0.dipVai = false; X.desenha(); api.toast('Não deu para conferir as assinaturas e a medição agora (' + ((e && e.message) || 'sem conexão') + '): tente de novo.', 7000); });
    }
    function dipPodeMontar(m) {
      // (Sol, F5 2ª rodada) a medição de trabalho: a em montagem; sem ela, a última fechada ainda não entregue; senão a seguinte
      return !!X.artRef() && !X.relFoi(m.n);   // v389 (Neon): a medição de trabalho, a mesma regra das outras páginas; v451: a fechada e não entregue conta, mesmo com a seguinte aberta
    }
    function dipPdf(m) {
      if (!dipPodeMontar(m)) return Promise.reject(new Error('a equipe guardada é a de hoje; para a ' + ordinal(m.n) + ' use o PDF das DIPs que foi enviado naquele mês'));
      var e = X.eqAtual(), ids = e.dips.map(function (d) { return d.p; }).filter(function (x, i, a) { return a.indexOf(x) === i; }), cfg = dipCfg(m), imgs = {};
      if (!e.dips.length) return Promise.reject(new Error('nenhuma DIP cadastrada em Equipe e DIPs'));
      return X.comPdf().then(function () { return api.assinLer ? api.assinLer(ids) : []; }).then(function (r) {
        (r || []).forEach(function (x) { if (x && x.img) imgs[x.pessoa] = x.img; });
        var P = window.PDFLib, doc;
        return P.PDFDocument.create().then(function (d) { doc = d; return Promise.all([doc.embedFont(P.StandardFonts.Helvetica), doc.embedFont(P.StandardFonts.HelveticaBold)]); }).then(function (fs) {
          var F = fs[0], FB = fs[1], L = window.SUP_DIP_LOGOS || {}, cache = {};
          var seguro = function (f, t) {
            return String(t == null ? '' : t).replace(/ /g, ' ').split('').map(function (ch) {
              var k = (f === FB ? 'b' : 'n') + ch; if (cache[k] == null) { try { f.widthOfTextAtSize(ch, 10); cache[k] = ch; } catch (er) { cache[k] = /[‘’]/.test(ch) ? "'" : /[“”]/.test(ch) ? '"' : '-'; } }
              return cache[k];
            }).join('');
          };
          var logo = L.cons ? (/^data:image\/png/.test(L.cons) ? doc.embedPng(deUrl(L.cons)) : doc.embedJpg(deUrl(L.cons))) : Promise.resolve(null);
          var assin = {};
          return Promise.all([logo].concat(Object.keys(imgs).map(function (id) {
            var u = imgs[id], p = /^data:image\/png/.test(u) ? doc.embedPng(deUrl(u)) : doc.embedJpg(deUrl(u));
            return p.then(function (im) { assin[id] = im; }, function () { /* imagem ruim: a DIP sai sem ela */ });
          }))).then(function (r2) {
            var lg = r2[0], H = 841.89, Wp = 595.28, X0 = 70, X1 = 525, S = 11, LH = 15.6, sem = 0;
            var txt = function (pg, t, x, base, f, sz) { pg.drawText(seguro(f, t), { x: x, y: H - base, size: sz || S, font: f }); };
            var larg = function (t, f, sz) { return f.widthOfTextAtSize(seguro(f, t), sz || S); };
            // parágrafo justificado (a última linha à esquerda); devolve a base da última linha; 8 pt de folga ao quebrar (o visualizador pode desenhar as letras acentuadas um pouco mais largas)
            var par = function (pg, t, base, f) {
              var ws = String(t).split(/\s+/).filter(Boolean), linhas = [], cur = [];
              ws.forEach(function (w) { var tenta = cur.concat([w]).join(' '); if (cur.length && larg(tenta, f) > X1 - X0 - 8) { linhas.push(cur); cur = [w]; } else cur.push(w); });
              if (cur.length) linhas.push(cur);
              linhas.forEach(function (l, i) {
                var b = base + i * LH;
                if (i === linhas.length - 1 || l.length === 1) { txt(pg, l.join(' '), X0, b, f); return; }
                var soma = l.reduce(function (a, w) { return a + larg(w, f); }, 0), gap = (X1 - X0 - soma) / (l.length - 1), x = X0;
                l.forEach(function (w) { txt(pg, w, x, b, f); x += larg(w, f) + gap; });
              });
              return base + (linhas.length - 1) * LH;
            };
            var mmPt = 72 / 25.4, DIP_MM = 0.1315, DESCE = 26 * DIP_MM;
            e.dips.forEach(function (d) {
              var p = e.pessoas.filter(function (x) { return x.id === d.p; })[0]; if (!p) return;
              var emp = e.empresas[p.empresa] || {}, nome = String(p.nome || '').toUpperCase(), pg = doc.addPage([Wp, H]);
              if (lg) { var lw = 181, lh = lw * lg.height / lg.width; pg.drawImage(lg, { x: 336, y: H - 71 - lh, width: lw, height: lh }); }
              var t0 = 'DECLARAÇÃO INDIVIDUAL DE PARTICIPAÇÃO', w0 = larg(t0, FB), x0 = (X0 + X1) / 2 - w0 / 2;
              txt(pg, t0, x0, 135, FB); pg.drawLine({ start: { x: x0, y: H - 137 }, end: { x: x0 + w0, y: H - 137 }, thickness: 0.7 });
              txt(pg, 'Eu,', X0, 190, F); txt(pg, nome, X0 + 25, 190, FB);
              var b = par(pg, 'Venho pelo presente DECLARAR ter trabalhado no decorrente mês na empresa ' + (emp.nome || '') + ', inscrita no CNPJ sob número ' + (emp.cnpj || '') + ', localizada na ' + (emp.end || '') + ', e atesto os serviços por mim realizados.', 213, F);
              b += 28; txt(pg, 'Contrato nº 02 00393/2022', X0, b, F);
              b = par(pg, 'Objeto: ' + X.OBJETO, b + 28, F);
              b += 41; txt(pg, e.produtos[d.prod] || d.prod, X0, b, FB);
              b += 40; txt(pg, 'Medição:', X0, b, F); txt(pg, cfg.n + 'ª', 157, b, FB); txt(pg, 'Medição Parcial', 202, b, FB);
              b += 19; txt(pg, 'Período:', X0, b, F); txt(pg, dBr(cfg.ini) + ' a ' + dBr(cfg.fim), 153, b, FB);
              b += 50; txt(pg, (e.local || 'Altamira – Pará') + ',  ' + dataExt(cfg.data), X0, b, F);
              var linha = Math.max(b + 85, 590), cx = 290;
              var im = assin[d.p];
              if (im) {
                var wm = im.width * DIP_MM, hm = im.height * DIP_MM, k = Math.min(1, 95 / wm, 30 / hm), iw = wm * k * mmPt, ih = hm * k * mmPt, desce = DESCE * k * mmPt;
                pg.drawImage(im, { x: cx - iw / 2, y: H - linha - desce, width: iw, height: ih });
              } else sem++;
              pg.drawLine({ start: { x: 160, y: H - linha }, end: { x: 420, y: H - linha }, thickness: 0.7 });
              txt(pg, nome, cx - larg(nome, FB) / 2, linha + 12, FB);
              var en = emp.nome || ''; txt(pg, en, cx - larg(en, F) / 2, linha + 27, F);
            });
            doc.setTitle('DIPs · ' + m.n + 'ª medição'); doc.setAuthor('Consórcio Magna/Enecon'); doc.setCreator('VIA-230');
            return doc.save().then(function (bytes) { return { blob: new Blob([bytes], { type: 'application/pdf' }), pags: doc.getPageCount(), sem: ids.filter(function (id) { return !assin[id]; }).length, nome: dipNome(m) }; });
          });
        });
      });
    }

    // ---------------------------------------------------------------- o .zip: o da página Anexos (anxZip) com as pastas do SEI e o resto
    // (Sol, 20ª) a medição do clique (estado, versão, período e valor); o .zip para se ela mudou nas releituras
    function medChave(m) { return JSON.stringify([m.n, m.estado, m.versao || 0, m.ini, m.fim, m.total]); }
    // (Sol, 22ª) as certidões que entraram no .zip (os arquivos de cada uma): conferidas de novo logo antes de salvar
    function certIds(c) { return (c.d.arqs || []).map(function (f) { return f.id + ':' + (f.criado || ''); }).join(',') + '|' + c.val; }
    function extChave(E) { return E.rel.rp.ids.map(function (id) { var d = E.rel.rp.fo[id] === 'pdf' ? drv('ext-' + id, X.relRef().n, false) : {}; return id + ':' + E.rel.rp.fo[id] + ':' + (d.arqs || []).map(function (f) { return f.id + '@' + (f.criado || ''); }).join(','); }).join('|') + '||' + E.ext.l.map(function (x) { return x.id + ':' + x.ap + ':' + (x.d.mesmo || '') + ':' + (x.d.arqs || []).map(function (f) { return f.id + '@' + (f.criado || ''); }).join(',') + (x.site ? ':' + x.site.l.map(function (z) { return z.prod + '@' + z.st + '@' + (z.reg && z.reg.dados ? z.reg.dados.drive + '@' + z.reg.dados.dfp : ''); }).join(',') : ''); }).concat(E.ext.ev.map(function (x) { return x.c.id + ':' + (x.d.arqs || []).map(function (f) { return f.id + '@' + (f.criado || ''); }).join(','); })).join('|'); }
    function certConfere(m, inc) {
      var dI = inc.__dip;
      if (dI) {
        var E2 = estado(med(m.n), true);
        var okD = dI.mem ? E2.dip.mem === dI.mem && dI.mem.chave === dipChave(med(m.n)) : !!(E2.dip.d.arqs && !E2.dip.velho && E2.dip.d.arqs.map(function (f) { return f.id + ':' + (f.criado || ''); }).join(',') === dI.drv);
        if (!okD) throw new Error('as DIPs mudaram enquanto o .zip era montado (equipe, assinatura, período ou versão): monte as DIPs de novo');
      }
      if (inc.__ext != null && extChave(estado(med(m.n), true)) !== inc.__ext) throw new Error('P06, P13, P15E, P17, P09, P14A (o PDF final de uma OAE), o PDF da equipe de um relatório ou um PDF de evento mudou enquanto o .zip era montado: confira no Pacote e monte de novo');   // (Neon, 6ª)
      var cs = certs(m.n), ruins = Object.keys(inc).filter(function (k) { if (k === '__dip' || k === '__ext') return false; var c = cs.filter(function (x) { return x.k === k; })[0]; return !c || !c.d.arqs || c.velho || c.sit[1] === 'lar' || certIds(c) !== inc[k]; });
      if (ruins.length) throw new Error('certidão mudou enquanto o .zip era montado (' + ruins.join(', ') + '): confira em ART e certidões e monte de novo');
    }
    function extras(m, parcial, ch0, inc) {
      var confere = function () { if (medChave(med(m.n)) !== ch0) throw new Error('a ' + ordinal(m.n) + ' mudou no banco (reaberta, fechada, outra versão, período ou valor): confira o pacote de novo'); };
      return function (raizZ, se, velhos) { X.anxProg('Conferindo as certidões e as DIPs no Drive…'); return a2Frescos(m.n).then(function (a2e) { return esperaDrv(m, se).then(function () { return a2e; }); }).then(function (a2e) {
        confere();
        // o anxZip acabou de ler o Drive de novo (anxReconfere): o estado é o desta hora
        var out = [], E = estado(m, true), R = raizZ + '/', fila = Promise.resolve(), ent = entLer(m.n);
        var falta = [];
        if (!parcial && !E.tudo) throw new Error(a2e ? a2e.message + ': tente de novo' : 'o pacote ainda não está completo');
        X.anxProg('Escrevendo a carta e o check list…');
        if (m.total != null) fila = fila.then(function () { return cartaBytes(m); }).then(function (b) { out.push({ nome: R + '01 Ofício e check list/' + cartaNome(m), blob: new Blob([b]) }); out.push({ nome: R + '01 Ofício e check list/Ofício (texto para o SEI).txt', blob: new Blob(['﻿' + oficioTxt(m).replace(/\n/g, '\r\n')], { type: 'text/plain' }) }); });
        fila = fila.then(function () { return checkBytes(m, ent); }).then(function (b) { out.push({ nome: R + '01 Ofício e check list/Check list - ' + m.n + 'ª medição.docx', blob: new Blob([b]) }); });
        var pl = E.med.pl;
        // (Neon, fase A) no pacote parcial também só vai o Excel salvo pelo Excel e aprovado nas 10 regras
        if (pl.xlsx && pl.xlsxEsc && pl.audOk) out.push({ nome: R + '02 Medição (Excel e PDF)/' + (pl.xlsx.name || pl.xlsx.nome), blob: pl.xlsx instanceof Blob ? pl.xlsx : new Blob([pl.xlsx.bytes]) });
        else if (pl.xlsx) falta.push('o Excel da planilha (' + (!pl.xlsxEsc ? 'montado nesta aba: abra no Excel, salve e escolha esse arquivo' : pl.audTxt || 'ainda não conferido pelas 10 regras') + ')');
        else falta.push('o Excel da planilha (não escolhido)');   // v391 (N21)
        if (!pl.pdf) falta.push('o PDF da planilha (não escolhido)');
        E.rel.rp.fora.forEach(function (x) { falta.push('relatório ' + x); });
        if (E.rel.d14) falta.push('os Produtos 14C, 14D e 14E (demandas do mês ainda não decididas em Nossa medição)');   // v446
        if (!E.med.fech) falta.push('a ' + ordinal(m.n) + ' ainda não está fechada');
        if (pl.pdf) out.push({ nome: R + '02 Medição (Excel e PDF)/' + pl.pdf.name, blob: pl.pdf });
        var noZip = {};   // (Neon, v443) dois PDFs do mesmo envio com o mesmo nome visível: o segundo ganha (2), senão um apaga o outro ao abrir o .zip
        var nomeZip = function (p) { var q = p, i = 2; while (noZip[q.toLowerCase()]) q = p.replace(/(\.pdf)?$/i, ' (' + i++ + ').pdf'); noZip[q.toLowerCase()] = 1; return q; };
        // (revisão da v478) no parcial, o arquivo que o Drive não entregou fica de fora e vai para o LEIA
        var pula = function (nm) { return function (er) { if (!parcial || X.anxSess() !== se) throw er; falta.push(nm + ' (o Drive não entregou: ' + ((er && er.message) || 'erro') + ')'); return null; }; };
        var baixa = function (d, pasta, pre) {
          (d.arqs || []).forEach(function (f) {
            fila = fila.then(function () { return X.anxBaixa(d.dono, f, 'Trazendo ' + (pre || X.anxNomeVer(f.nome)), se).catch(pula(pre || X.anxNomeVer(f.nome))); }).then(function (b) { if (b) out.push({ nome: nomeZip(R + pasta + (pre ? pre + ' - ' : '') + X.anxNomeVer(f.nome)), blob: new Blob([b], { type: 'application/pdf' }) }); });
          });
        };
        // v478: os relatórios que vão com o PDF da equipe, nas mesmas pastas (o anxZip pula o do site)
        E.rel.rp.equipe.forEach(function (id) { var xr = X.rels(m.n).filter(function (x) { return (x[3] || x[0]) === id; })[0]; baixa(drv('ext-' + id, m.n, false), '03 Relatórios/' + (X.ANX_ZIP[xr[0]] || 'PRODUTO ' + xr[0]) + '/', ''); });
        // (Sol, 24ª) as DIPs que entraram ficam anotadas para a conferência final (montadas na aba: a chave; do Drive: os arquivos)
        if (E.dip.mem) { inc.__dip = { mem: E.dip.mem, chave: E.dip.mem.chave }; out.push({ nome: R + '04 DIPs/' + E.dip.mem.nome, blob: E.dip.mem.blob }); }
        else if (E.dip.d.arqs && !E.dip.velho) { inc.__dip = { drv: E.dip.d.arqs.map(function (f) { return f.id + ':' + (f.criado || ''); }).join(',') }; baixa(E.dip.d, '04 DIPs/', ''); }
        else falta.push('DIPs' + (E.dip.velho ? ' (o PDF do Drive é de antes de fechar)' : ''));
        // (Sol, F5 2ª rodada) o .zip (inteiro ou parcial) leva só o que a tela aceita: certidão anterior à validade fica de fora
        E.cert.cs.forEach(function (c) { if (c.d.arqs && !c.velho && c.sit[1] !== 'lar') { inc[c.k] = certIds(c); baixa(c.d, '05 Certidões e ART/', c.nome.replace(/ \(.*\)/, '') + ' ' + c.emp); } else falta.push(c.nome + ' ' + c.emp + (c.velho ? ' (' + c.velho + ')' : c.sit[1] === 'lar' ? ' (' + c.sit[0] + ')' : ' (sem PDF)')); });
        if (E.cert.art.arqs) baixa(E.cert.art, '05 Certidões e ART/', 'ART 393'); else falta.push('ART 393');
        // v376 (melhoria 15): os produtos de fora e os PDFs dos eventos do mês
        inc.__ext = extChave(E);
        if (E.ext.drvErr) falta.push('Drive da medição (' + E.ext.drvErr + ')');   // (Neon, 9ª)
        E.ext.evErr.forEach(function (x) { falta.push('PDF de evento do ' + (X.relRot ? X.relRot(x.c) : x.c.id) + ' (' + x.d.erro + ')'); });
        var usados = {};
        var umOae = function (x, z) {   // v429 (A2): o PDF final da linha, do Drive da medição (nome repetido ganha o número)
          var d = z.reg.dados, nm = String(d.nome || 'OAE.pdf'), k0 = nm.toLowerCase(), i = 2;
          while (usados[x.id + '|' + k0]) { nm = String(d.nome).replace(/(\.pdf)?$/i, ' (' + i++ + ').pdf'); k0 = nm.toLowerCase(); }
          usados[x.id + '|' + k0] = 1;
          fila = fila.then(function () { return X.anxBaixa(X.s93(), { id: d.drive, nome: d.nome, tamanho: d.tam || null }, 'Trazendo ' + d.nome, se, true).catch(pula('P' + x.id + ' ' + z.rot)); }).then(function (b) { if (b) out.push({ nome: R + '03 Relatórios/' + X.extPasta(x.id) + '/' + nm, blob: new Blob([b], { type: 'application/pdf' }) }); });
        };
        // v463: um PDF que vale para mais de um produto vai uma vez só, na pasta com os códigos juntos
        var jun = {}; E.ext.l.forEach(function (x) { if (x.ap && x.d.arqs) { var kj = x.d.mesmo || x.id; (jun[kj] = jun[kj] || []).push(x.id); } });
        if (E.ext.l.some(function (x) { return x.sit === 'sem'; })) falta.push('produtos feitos fora do site (a medição ainda não tem quantidades)');
        E.ext.l.forEach(function (x) {
          if (x.sit === 'sem') return;
          if (x.ap && x.d.arqs) { var gj = jun[x.d.mesmo || x.id]; if (gj[0] === x.id) baixa(x.d, '03 Relatórios/' + X.extPasta(gj) + '/', ''); }
          else if (x.site && x.ap && (x.site.eq || x.d.erro)) { if (!extOk(x)) falta.push('P' + x.id + ' (' + siteFalta(x, m.n) + ')'); }   // v457: o do site já entrou com os outros relatórios
          else if (x.ap && x.site) { if (!x.site.n) falta.push('P' + x.id + ' (' + siteFalta(x, m.n) + ')'); x.site.l.forEach(function (z) { if (z.st === 'pronto' && z.reg) umOae(x, z); else falta.push('P' + x.id + ' ' + z.rot + (z.st === 'velho' ? ' (PDF final velho: a OAE mudou depois)' : z.st === 'erro' || z.st === 'lendo' ? ' (não deu para conferir no banco agora)' : ' (sem PDF final)')); }); }
          else if (x.ap !== false) falta.push('P' + X.extCod(x.id) + (x.ap == null ? ' (decidir se se aplica)' : ''));
        });
        E.ext.ev.forEach(function (x) { if (x.d.arqs) baixa(x.d, '07 Eventos do mês/', X.relRot ? X.relRot(x.c) : x.c.id); });
        return fila.then(function () {
          confere();
          var cod9 = function (t) { return String(t).replace(/^relatório /, '').split(' (')[0]; };
          (velhos || []).forEach(function (v) { if (!falta.some(function (t) { return cod9(t) === cod9(v); })) falta.push('relatório ' + v); });
          // (Sol, 19ª) a lista do que ficou de fora vai dentro do .zip (o aviso de download apaga a mensagem da tela)
          if (falta.length) out.push({ nome: R + 'LEIA - o que ficou de fora.txt', blob: new Blob(['Pacote da ' + m.n + 'ª: ficaram de fora deste .zip\r\n\r\n' + falta.map(function (x) { return '- ' + x; }).join('\r\n') + '\r\n'], { type: 'text/plain' }) });
          return out;
        });
      }); };
    }
    // v429 (A2): as versões das OAEs, os PDFs finais e a Nossa medição lidos de novo (antes de montar e antes de salvar o .zip). (Neon)
    // Com a leitura falhando, devolve o erro: as linhas das OAEs ficam "não deu para ler" no estado estrito (fora do .zip parcial, e o
    // inteiro não sai), e nada do que estava guardado de antes entra
    function a2Frescos(n) { return Promise.resolve(X.a2Frescos ? X.a2Frescos(n) : null).then(function () { return null; }, function (e) { return e instanceof Error ? e : new Error(String(e || 'erro')); }); }
    // espera as leituras do Drive das peças do pacote (DIPs no P01, certidões, ART) terminarem; o anxZip limpa a lista antes
    function esperaDrv(m, se) {
      return new Promise(function (ok, no) {
        var t0 = Date.now();
        (function vai() {
          if (X.anxSess() !== se) { no(new Error('a pessoa entrando mudou')); return; }
          var E = estado(m, true);
          if (!E.dip.d.lendo && !E.cert.lendo && !E.ext.lendo) { ok(); return; }   // (Neon, 6ª) também os produtos de fora e os eventos
          if (Date.now() - t0 > 90000) { no(new Error('o Drive demorou para responder: tente de novo')); return; }
          setTimeout(vai, 400);
        })();
      });
    }
    function zip(parcial) {
      var rf = X.relRef(); if (!rf) return;
      var m = med(rf.n);
      if (!m.ref) return;
      if (!parcial && !estado(m).tudo) { api.toast('O pacote ainda não está completo: veja o que falta na lista.', 6000); return; }
      var ch0 = medChave(m), inc = {};
      X.anxZip({ parcial: parcial, extras: extras(m, parcial, ch0, inc), confere: function (se) { return a2Frescos(m.n).then(function () { return esperaDrv(m, se); }).then(function () { certConfere(m, inc); if (medChave(med(m.n)) !== ch0) throw new Error('a ' + ordinal(m.n) + ' mudou no banco (reaberta, fechada, outra versão, período ou valor): confira o pacote de novo'); }); }, nome: function (r) { return r + (parcial ? ' - pacote para o SEI (incompleto)' : ' - pacote para o SEI'); } });
    }

    // ---------------------------------------------------------------- ações
    function acao(a, b) {
      sessao();
      var rf = X.relRef(); if (!rf) return;
      var m = med(rf.n);
      if (a === 'pac-zip') zip(false);
      else if (a === 'pac-zip-parcial') zip(true);
      else if (a === 'pac-ck-ver') { st.ver21 = !st.ver21; X.desenha(); }
      else if (a === 'pac-rel-ver') { st.verRel = !st.verRel; X.desenha(); }
      else if (a === 'pac-de') { if (X.entregue(m.n)) { api.toast('A ' + ordinal(m.n) + ' já foi entregue: só leitura.', 5000); return; } if (X.anxOcupa() || X.anxEnv()) { api.toast('Espere terminar o que está sendo montado ou enviado.', 5000); return; } X.relDeGrava(b.getAttribute('data-p'), b.getAttribute('data-v') === 'site' ? 'site' : 'equipe'); }
      else if (a === 'pac-cert-data') { if (certPoe(b.getAttribute('data-p'))) api.toast('Datas da certidão salvas.', 4000); X.desenha(); }
      else if (a === 'pac-cert-ver') { st.verCert = !st.verCert; X.desenha(); }
      else if (a === 'pac-oficio') {
        if (m.total == null) return;
        api.copiar(oficioTxt(m)).then(function () { api.toast('Texto do ofício da ' + m.n + 'ª copiado: cole no editor do SEI.', 5000); }, function () { api.toast('Não deu para copiar neste aparelho.', 5000); });
      } else if (a === 'pac-carta') {
        if (m.total == null) return;
        if (m.estado !== 'fechada' && !window.confirm('A ' + m.n + 'ª ainda está em rascunho: o valor da carta pode mudar. Baixar assim mesmo?')) return;
        cartaBytes(m).then(function (b) { api.salvarArq(cartaNome(m), new Blob([b], { type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' }), 'Carta de encaminhamento da ' + m.n + 'ª: ' + cartaNome(m) + (numC(m.n) ? '' : ' (numere e assine no Word)')); },
          function (e) { api.toast('Não deu para montar a carta: ' + ((e && e.message) || 'erro') + '.', 7000); });
      } else if (a === 'pac-check') {
        checkBytes(m, entLer(m.n)).then(function (b) { var nm = 'Check list - ' + m.n + 'ª medição.docx'; api.salvarArq(nm, new Blob([b], { type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' }), 'Check list da ' + m.n + 'ª: ' + nm); },
          function (e) { api.toast('Não deu para montar o check list: ' + ((e && e.message) || 'erro') + '.', 7000); });
      } else if (a === 'pac-dip') {
        if (st.dipVai || !(api.admin && api.admin())) return;
        st.dipVai = true; X.desenha();
        var chD = dipChave(m), seD = sessao(), stD = st;
        dipPdf(m).then(function (r) { r.chave = chD; if (X.anxSess() !== seD || st !== stD) throw new Error('a pessoa entrando mudou'); if (dipChave(med(m.n)) !== chD) throw new Error('a equipe ou o período mudou enquanto as DIPs eram montadas: monte de novo'); st.dip[m.n] = r; gdPoe('dip', m.n, r, { blob: r.blob, nome: r.nome, pags: r.pags, sem: r.sem, chave: dipChave(m, true) }); api.salvarArq(r.nome, r.blob, 'DIPs da ' + m.n + 'ª em PDF: ' + r.pags + ' páginas' + (r.sem ? ' (' + r.sem + (r.sem === 1 ? ' pessoa sem' : ' pessoas sem') + ' imagem da assinatura)' : '') + '.'); }).catch(function (e) { api.toast('Não deu para montar as DIPs: ' + ((e && e.message) || 'erro') + '.', 7000); }).then(function () { stD.dipVai = false; X.desenha(); });
      } else if (a === 'pac-dip-baixa') { dipConfere(m, function (d) { api.salvarArq(d.nome, d.blob, 'DIPs salvas: ' + d.nome); }); }
      else if (a === 'pac-dip-p01') {
        dipConfere(m, function (d2) {
        if (!window.confirm('Enviar o PDF das DIPs (' + d2.pags + ' páginas) como anexo "Declaração de participação" do P01 da ' + m.n + 'ª?\n\nO PDF final do P01 (e dos outros relatórios desta medição) feito antes deixa de valer e precisa ser refeito na página Anexos.')) return;
        X.anxEnviar('decl-393-01', 'Declaração de participação', [new File([d2.blob], d2.nome, { type: 'application/pdf' })], { n: m.n });
        });
      } else if (a === 'pac-ent') entMarcar(m);
      else if (a === 'pac-mes-rele') X.mesRele();
      else if (a === 'pac-ext-ap') X.extGrava(b.getAttribute('data-p'), b.getAttribute('data-v') === '1');
      else if (a === 'pac-trava') { var et = entLer(m.n); if (et) travaBanco(m.n, et.processo, et.data); }
      else if (a === 'pac-desfaz') desfazEntrega(m.n);
      else if (a === 'pac-ent-corrige') { var en = entLer(m.n); st.ent[m.n] = { proc: en ? en.processo : '', data: en ? en.data : '', corrige: true }; X.desenha(); }   // (Neon, v392) o modo Corrigir é explícito
      else if (a === 'pac-ent-cancela') { delete st.ent[m.n]; X.desenha(); }
    }
    function entMarcar(m) {
      var root = document.querySelector('.pac-ent'), ip = root && root.querySelector('[data-pac-ent=proc]'), id = root && root.querySelector('[data-pac-ent=data]');
      var proc = String(ip && ip.value || '').trim(), data = String(id && id.value || '');
      if (m.estado !== 'fechada') { api.toast('Feche a ' + m.n + 'ª em Nossa medição antes.', 5000); return; }
      if (!/^\d{5}\.\d{6}\/\d{4}-\d{2}$/.test(proc)) { api.toast('Escreva o processo como no SEI: 50602.002240/2026-85.', 6000); if (ip) ip.focus(); return; }
      if (!/^\d{4}-\d{2}-\d{2}$/.test(data)) { api.toast('Escolha a data do protocolo.', 5000); if (id) id.focus(); return; }
      if (data > hoje()) { api.toast('A data do protocolo ficou no futuro.', 5000); return; }
      if (m.fim && data < m.fim) { if (!window.confirm('A data do protocolo (' + dBr(data) + ') é antes do fim do período (' + dBr(m.fim) + '). Marcar assim mesmo?')) return; }
      var ant = entLer(m.n);
      if (ant && ant.processo === proc && ant.data === data) { delete st.ent[m.n]; X.desenha(); return; }
      if (!window.confirm((ant ? 'Corrigir a entrega da ' : 'Marcar a ') + m.n + 'ª como entregue?\n\nProcesso SEI ' + proc + '\nProtocolada em ' + dBr(data) + '\n\nDepois disso ela não reabre em Nossa medição.')) return;
      var emT = entregaGravar(m.n, proc, data);
      if (!emT) { api.toast('Não deu para gravar agora (sem conexão ou aba só de consulta).', 6000); return; }
      delete st.ent[m.n];
      api.toast('Gravando a entrega da ' + m.n + 'ª…', 3000); X.desenha();
      // (Sol, F5 1ª rodada) a confirmação vem quando a gravação chega ao banco (a fila de envio esvazia)
      // (Sol, 20ª) a confirmação segue a operação desta tentativa (pelo instante): recusada, na fila ou subiu
      var t0 = Date.now(), espera = function () {
        var sx = api.supEntrega ? api.supEntrega('entrega_' + m.n, emT) : '';
        if (sx === 'recusada') { api.toast('O banco recusou a entrega da ' + m.n + 'ª: ela NÃO foi registrada (ficou em Menu › Alterações guardadas). Tente de novo.', 12000); X.desenha(); return; }
        if (sx === '') {
          var tem = (X.s93() ? X.hist(X.s93(), 'entrega_' + m.n) || [] : []).some(function (e) { return e && e.em === emT; });
          api.toast(tem ? m.n + 'ª marcada como entregue: processo ' + proc + '.' : 'A entrega da ' + m.n + 'ª não aparece na ficha relida: confira no Pacote antes de seguir.', tem ? 5000 : 10000);
          if (tem) travaBanco(m.n, proc, data); else X.desenha();
          return;
        }
        if (Date.now() - t0 > 120000) { api.toast('A entrega da ' + m.n + 'ª ainda não chegou ao banco (sem conexão?). Ela sobe sozinha quando a conexão voltar; confira antes de fechar o site.', 9000); X.desenha(); return; }
        setTimeout(espera, 1500);
      };
      setTimeout(espera, 1500);
    }
    function muda(t) {
      sessao();
      var rf = X.relRef(); if (!rf) return;
      var n = rf.n, fl = t.files && t.files[0];
      if (t.hasAttribute('data-pac-ent')) { if (!api.pode()) return; var rk = st.ent[n] || (st.ent[n] = { proc: '', data: '' }); rk[t.getAttribute('data-pac-ent') === 'data' ? 'data' : 'proc'] = t.value; if (!rk.corrige && !rk.proc && !rk.data) delete st.ent[n]; return; }   // v392 (N15): sem redesenhar
      if (t.hasAttribute('data-pac-xlsx')) { t.value = ''; if (fl) { if (!/\.xlsx$/i.test(fl.name)) { api.toast('Escolha o Excel (.xlsx) da medição.', 5000); return; } if (confereArq(fl, n)) {
        var mX = med(n), ex = st.xlsx[n] = { fl: fl, versao: mX.versao, estado: mX.estado }; audita(n, ex); X.desenha();
        gdPoe('xlsx', n, ex, { blob: fl, nome: fl.name, versao: mX.versao, estado: mX.estado });
      } } return; }
      if (t.hasAttribute('data-pac-mpdf')) { t.value = ''; if (fl) { if (!/\.pdf$/i.test(fl.name) && fl.type !== 'application/pdf') { api.toast('Escolha o PDF da planilha.', 5000); return; } if (confereArq(fl, n)) { var mP = med(n), eP = st.pdf[n] = { fl: fl, versao: mP.versao, estado: mP.estado }; X.desenha(); gdPoe('pdf', n, eP, { blob: fl, nome: fl.name, versao: mP.versao, estado: mP.estado }); } } return; }
      if (t.hasAttribute('data-pac-ce') || t.hasAttribute('data-pac-cv')) { var kc = t.getAttribute('data-pac-ce') || t.getAttribute('data-pac-cv'), dC = certDt(kc), nD = { e: dC.e, v: dC.v }; nD[t.hasAttribute('data-pac-ce') ? 'e' : 'v'] = t.value; delete st.cd[kc]; var gr = certDt(kc); if (nD.e !== gr.e || nD.v !== gr.v) st.cd[kc] = nD; var bD = document.querySelector('[data-s="pac-cert-data"][data-p="' + kc + '"]'); if (bD) bD.hidden = !st.cd[kc]; return; }
      if (t.hasAttribute('data-pac-cert')) { var k = t.getAttribute('data-pac-cert'), c = X.CERTS.filter(function (x) { return x[0] === k; })[0], fs = t.files; if (c && fs && fs.length && X.entregue(n)) api.toast('A ' + ordinal(n) + ' já foi entregue: só leitura.', 5000); else if (c && fs && fs.length && (X.anxEnv() || X.anxOcupa())) api.toast('Espere terminar o que está sendo montado ou enviado.', 5000); else if (c && fs && fs.length) { var lt = X.anxLoteNovo(); if (certPoe(k, lt)) X.anxEnviar('cert-' + k, 'Certidão ' + c[1] + ' · ' + c[2], fs, { soPacote: true, lote: lt }); } t.value = ''; return; }
      if (t.hasAttribute('data-pac-ext')) { var ie = t.getAttribute('data-pac-ext'), fe = t.files; var mE = X.relRef(); if (mE && X.entregue(mE.n)) api.toast('A ' + mE.n + 'ª já foi entregue: só leitura.', 5000); else if (fe && fe.length) X.anxEnviar('ext-' + ie, 'P' + X.relCod(ie) + ' da equipe', fe, { soPacote: true }).then(function (ok) { if (ok) X.relDeEquipe(ie, mE); }); t.value = '';   // v478: enviou agora, é o que vale
        return; }   // (Neon, 5ª) não derruba os PDFs finais
      if (t.hasAttribute('data-pac-art')) { var fa = t.files; if (fa && fa.length) X.anxEnviar('art-393', 'ART de obra da supervisão', fa); t.value = ''; return; }
      if (t.hasAttribute('data-pac-num')) {
        var nC = String(t.value || '').replace(/\D/g, '').slice(0, 4); if (nC) nC = nC.padStart(3, '0');
        if (X.entregue(n)) { api.toast('A ' + ordinal(n) + ' já foi entregue: só leitura.', 5000); X.desenha(); return; }
        var gC = numGrava(n, nC); st.num[n] = nC;
        if (!gC) api.toast('O número da carta não foi gravado (sem conexão ou aba só de consulta): vale só nesta aba.', 7000);
        X.desenha(); return;
      }
    }
    function resumo(n) { sessao(); if (!X.meds()) return null; var m = med(n), E = estado(m); return { tudo: E.tudo, falta: faltaDe(m, E), lendo: !!(gdLe(n).lendo || (st.xlsx[n] && st.xlsx[n].audVai) || E.rel.rp.lendo || E.cert.lendo || E.ext.lendo || (E.dip.d && E.dip.d.lendo)) }; }   // (Neon, v391) a pessoa de agora; lendo = conferindo   // v391 (N17): o Painel usa a mesma conta
    // v483: os mesmos PDFs na página ART e certidões. certDe leva as datas digitadas lá até o envio; se não gravou, o que estava digitado aqui volta
    function certPdfs(n) { sessao(); return certs(n).map(function (c) { var d = c.d; return { k: c.k, tem: !!d.arqs, ok: !!d.arqs && !c.velho, lendo: !!d.lendo, erro: !!d.erro, sem: !!d.semAcesso, meio: !!d.meio, envia: !!d.envia, txt: c.velho || drvTxt(d, n) }; }); }
    function certDe(k, e, v, fn) { sessao(); var a = st.cd[k], s0 = st; st.cd[k] = { e: e, v: v }; fn(); if (st === s0 && st.cd[k]) { if (a) st.cd[k] = a; else delete st.cd[k]; } }
    return { pagina: pagina, acao: acao, muda: muda, certPdfs: certPdfs, certDe: certDe, entregue: entLer, resumo: resumo, ocupado: function () { return !!st.dipVai; }, digitado: function () { return stSe === X.anxSess() && Object.keys(st.cd).length > 0; }, _t: { oficioTxt: oficioTxt, cartaDoc: cartaDoc, checkBytes: checkBytes, cartaBytes: cartaBytes, dipPdf: dipPdf, med: med, estado: estado, extras: extras } };
  };
})(window);
