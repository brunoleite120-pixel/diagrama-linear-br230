/* v351 (10/12/2026): o Word dos relatórios da medição escrito do zero, sem modelo nem casca.
   A moldura (capa, folha de rosto, índice, cabeçalho com as marcas Magna, Enecon e DNIT, rodapé e termo de encerramento) é a dos
   relatórios enviados na 46ª, refeita aqui; o miolo vem do plano que cada produto monta (supervisora.js).
   Precisa de sup-relatorios.js (zip e tabelas) e de sup-docx-logos.js (as marcas). */
(function (raiz) {
  'use strict';
  var MESES = ['JANEIRO', 'FEVEREIRO', 'MARÇO', 'ABRIL', 'MAIO', 'JUNHO', 'JULHO', 'AGOSTO', 'SETEMBRO', 'OUTUBRO', 'NOVEMBRO', 'DEZEMBRO'];
  // página A4 em retrato, como os relatórios da 46ª (margens do Produto 08B); em paisagem, a mesma folha deitada
  var PG = { w: 11906, h: 16838, top: 1418, right: 1134, bottom: 993, left: 1701, header: 709, footer: 340 };
  var LARG = PG.w - PG.left - PG.right, LARG_P = PG.h - 1418 - 1418;   // paisagem: margens de 1418 dos dois lados
  // a capa do contrato 393 (a mesma nos relatórios da 46ª)
  var CAPA = {
    orgao: ['REPÚBLICA FEDERATIVA DO BRASIL', 'MINISTÉRIO DOS TRANSPORTES, PORTOS E AVIAÇÃO CIVIL', 'DEPARTAMENTO NACIONAL DE INFRAESTRUTURA DE TRANSPORTES - DNIT', 'UNIDADE LOCAL ALTAMIRA - DNIT/PA – LOTE ÚNICO'],
    tipo: 'RELATÓRIO DE SUPERVISÃO DE OBRAS',
    trechos: [['BR-230/PA', 'ENTR. BR-422 (NOVO REPARTIMENTO) - INÍCIO TRAVESSIA RIO XINGÚ (BELO MONTE)', '262,40'], ['BR-230/PA', 'FIM TRAVESSIA RIO XINGÚ - ENTR BR-158/PA-415', '60,60'],
      ['BR-230/PA', 'ENTR BR-158/230/PA-415(P/VITÓRIA DO XINGÚ) - ENTR BR-230-FIM TRAVESSIA', '17,70'], ['BR-230/PA', 'FIM TRAVESSIA URBANA DE ALTAMIRA - ENTR BR-163(A) (RURÓPOLIS)', '357,40']],
    totais: [['TOTAL (km):', '698,10'], ['COINCIDENTE (km):', '0,00'], ['EXTENSÃO TOTAL (km):', '698,50']],
    rosto: ['RELATÓRIO DE SUPERVISÃO DAS AÇÕES DE MANUTENÇÃO E RESTAURAÇÃO RODOVIÁRIA', 'U. L ALTAMIRA - DNIT/PA – LOTE ÚNICO'],
    rodape: ['Supervisão e Apoio à Fiscalização na Execução das Ações de Manutenção e Restauração Rodoviária, sob a jurisdição da Superintendência Regional no Estado do Pará.', 'Direitos Autorais - Lei nº 9.610/98 - Art. 7º, Itens X e XI.'],
    termo: 'O CONSÓRCIO MAGNA-ENECON, Supervisor do Lote Único, em atendimento ao Edital Pregão Eletrônico 051/2022, cujo objeto é a “Prestação de serviços técnicos especializados de supervisão e apoio a fiscalização na execução das ações de manutenção e restauração rodoviária, sob jurisdição da superintendência regional do DNIT no estado do Pará”, vem através desta declarar que este volume possui '
  };
  var NS = 'xmlns:wpc="http://schemas.microsoft.com/office/word/2010/wordprocessingCanvas" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" ' +
    'xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main" xmlns:wp="http://schemas.openxmlformats.org/drawingml/2006/wordprocessingDrawing" ' +
    'xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:pic="http://schemas.openxmlformats.org/drawingml/2006/picture"';
  var XML = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n';
  // v352 (Sol): tira os caracteres que o XML não aceita e serve também para atributos
  function esc(s) { return String(s == null ? '' : s).replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\uFFFE\uFFFF]/g, '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
  function b64(s) { var b = atob(s), u = new Uint8Array(b.length); for (var i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return u; }
  function rpr(o) {
    o = o || {};
    return '<w:rPr>' + (o.f ? '<w:rFonts w:ascii="' + o.f + '" w:hAnsi="' + o.f + '" w:cs="' + o.f + '"/>' : '') + (o.b ? '<w:b/><w:bCs/>' : '') + (o.i ? '<w:i/><w:iCs/>' : '') +
      (o.cor ? '<w:color w:val="' + o.cor + '"/>' : '') + (o.sz ? '<w:sz w:val="' + o.sz + '"/><w:szCs w:val="' + o.sz + '"/>' : '') + (o.hl ? '<w:highlight w:val="' + o.hl + '"/>' : '') + '</w:rPr>';
  }
  function run(t, o) { var rp = rpr(o); return String(t == null ? '' : t).replace(/\r\n?/g, '\n').replace(/\t/g, ' ').split('\n').map(function (l, i) { return '<w:r>' + rp + (i ? '<w:br/>' : '') + '<w:t xml:space="preserve">' + esc(l) + '</w:t></w:r>'; }).join(''); }
  function par(ppr, conteudo) { return '<w:p><w:pPr>' + (ppr || '') + '</w:pPr>' + (conteudo || '') + '</w:p>'; }
  function campo(ins, txt, o) { return '<w:r>' + rpr(o) + '<w:fldChar w:fldCharType="begin"/></w:r><w:r>' + rpr(o) + '<w:instrText xml:space="preserve"> ' + ins + ' </w:instrText></w:r><w:r>' + rpr(o) + '<w:fldChar w:fldCharType="separate"/></w:r><w:r>' + rpr(o) + '<w:t xml:space="preserve">' + esc(txt) + '</w:t></w:r><w:r>' + rpr(o) + '<w:fldChar w:fldCharType="end"/></w:r>'; }
  // v361/v362: o número de páginas por extenso, montado com palavras fixas (o CardText do Word escreve "cinqüenta", com trema, e não muda
  // a caixa em campo de fórmula). Só contas sem separador de lista (INT, -, *, /), para abrir igual em Word em português e em inglês. 1 a 999.
  function campoX(partes, txt, o) {
    var r = function (x) { return '<w:r>' + rpr(o) + x + '</w:r>'; };
    return r('<w:fldChar w:fldCharType="begin"/>') + partes.map(function (p) { return typeof p === 'string' ? r('<w:instrText xml:space="preserve">' + esc(p) + '</w:instrText>') : p.x; }).join('') +
      r('<w:fldChar w:fldCharType="separate"/>') + r('<w:t xml:space="preserve">' + esc(txt) + '</w:t>') + r('<w:fldChar w:fldCharType="end"/>');
  }
  var EXT_U = ['', 'um', 'dois', 'três', 'quatro', 'cinco', 'seis', 'sete', 'oito', 'nove'],
    EXT_T = ['dez', 'onze', 'doze', 'treze', 'quatorze', 'quinze', 'dezesseis', 'dezessete', 'dezoito', 'dezenove'],
    EXT_D = ['', '', 'vinte', 'trinta', 'quarenta', 'cinquenta', 'sessenta', 'setenta', 'oitenta', 'noventa'],
    EXT_C = ['', 'cento', 'duzentos', 'trezentos', 'quatrocentos', 'quinhentos', 'seiscentos', 'setecentos', 'oitocentos', 'novecentos'];
  function extensoCampo(N, o) {
    var cap = function (t) { return t ? t.charAt(0).toUpperCase() + t.slice(1) : t; };
    var num = function (partes) { return { x: campoX([' = '].concat(partes, [' ']), '0', o) }; };
    var C = function () { return num(['INT(', N(), '/100)']); },
      R = function () { return num([N(), ' - INT(', N(), '/100)*100']); },
      D = function () { return num(['INT((', N(), ' - INT(', N(), '/100)*100)/10)']); },
      U = function () { return num([N(), ' - INT(', N(), '/10)*10']); };
    // IF em cadeia: valor = k → partes do k; o último fica como "senão"
    var cadeia = function (val, casos, senao) {
      if (!casos.length) return senao;
      var k = casos[0];
      return [{ x: campoX([' IF ', val(), ' = ' + k[0] + ' "'].concat(k[1], ['" "'], cadeia(val, casos.slice(1), senao), ['" ']), '', o) }];
    };
    var unid = function (mai) { return cadeia(U, EXT_U.slice(1).map(function (w, i) { return [i + 1, [mai ? cap(w) : w]]; }), ['']); };
    var resto = function (mai) {   // 0 a 99
      var dez = cadeia(D, EXT_D.slice(2).map(function (w, i) { return [i + 2, [mai ? cap(w) : w]]; }), ['']);
      var e = [{ x: campoX([' IF ', U(), ' = 0 "" " e "'], '', o) }];
      return [{ x: campoX([' IF ', R(), ' < 10 "'].concat(unid(mai), ['" "'], [{ x: campoX([' IF ', R(), ' < 20 "'].concat(cadeia(U, EXT_T.map(function (w, i) { return [i, [mai ? cap(w) : w]]; }), ['']), ['" "'], dez, e, unid(false), ['" ']), '', o) }], ['" ']), '', o) }];
    };
    var cent = cadeia(C, EXT_C.slice(1).map(function (w, i) { return [i + 1, i === 0 ? [{ x: campoX([' IF ', R(), ' = 0 "Cem" "Cento" '], '', o) }] : [cap(w)]]; }), ['']);
    return campoX([' IF ', C(), ' = 0 "'].concat(resto(true), ['" "'], cent, [{ x: campoX([' IF ', R(), ' = 0 "" " e "'], '', o) }], resto(false), ['" ']), '', o);
  }
  function extenso(o) { return extensoCampo(function () { return { x: campo('PAGEREF _FimTermo', '1', o) }; }, o); }
  function desenho(rid, cx, cy, id, nome) {
    return '<w:r><w:drawing><wp:inline distT="0" distB="0" distL="0" distR="0"><wp:extent cx="' + cx + '" cy="' + cy + '"/><wp:docPr id="' + id + '" name="' + esc(nome) + '"/>' +
      '<a:graphic><a:graphicData uri="http://schemas.openxmlformats.org/drawingml/2006/picture"><pic:pic><pic:nvPicPr><pic:cNvPr id="' + id + '" name="' + esc(nome) + '"/><pic:cNvPicPr/></pic:nvPicPr>' +
      '<pic:blipFill><a:blip r:embed="' + rid + '"/><a:stretch><a:fillRect/></a:stretch></pic:blipFill><pic:spPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="' + cx + '" cy="' + cy + '"/></a:xfrm>' +
      '<a:prstGeom prst="rect"><a:avLst/></a:prstGeom></pic:spPr></pic:pic></a:graphicData></a:graphic></wp:inline></w:drawing></w:r>';
  }
  // ---------------------------------------------------------------- estilos (os nomes em inglês o Word mostra em português: Título 1, Legenda, Sumário 1)
  function estilos(PJ) {
    var h = function (id, nome, lvl, extra) {
      return '<w:style w:type="paragraph" w:styleId="' + id + '"><w:name w:val="' + nome + '"/><w:basedOn w:val="Normal"/><w:next w:val="Normal"/><w:uiPriority w:val="9"/><w:qFormat/>' +
        '<w:pPr><w:keepNext/><w:keepLines/><w:spacing w:before="' + (lvl ? 240 : 240) + '" w:after="' + (lvl ? 240 : 120) + '" w:line="' + (lvl ? 240 : 360) + '" w:lineRule="auto"/><w:jc w:val="' + (lvl ? 'left' : 'both') + '"/><w:outlineLvl w:val="' + lvl + '"/></w:pPr>' +
        '<w:rPr><w:b/><w:bCs/><w:sz w:val="24"/><w:szCs w:val="24"/>' + (extra || '') + '</w:rPr></w:style>';
    };
    var toc = function (n, ind) {
      return '<w:style w:type="paragraph" w:styleId="Sumario' + n + '"><w:name w:val="toc ' + n + '"/><w:basedOn w:val="Normal"/><w:next w:val="Normal"/><w:uiPriority w:val="39"/><w:unhideWhenUsed/>' +
        '<w:pPr><w:tabs><w:tab w:val="right" w:leader="dot" w:pos="' + (LARG - 10) + '"/></w:tabs><w:spacing w:after="60" w:line="240" w:lineRule="auto"/><w:ind w:left="' + ind + '" w:right="567"/></w:pPr>' + (n === 1 ? '<w:rPr><w:b/><w:bCs/></w:rPr>' : '') + '</w:style>';
    };
    var x = XML + '<w:styles xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">' +
      '<w:docDefaults><w:rPrDefault><w:rPr><w:rFonts w:ascii="Times New Roman" w:hAnsi="Times New Roman" w:eastAsia="Times New Roman" w:cs="Times New Roman"/><w:sz w:val="22"/><w:szCs w:val="22"/><w:lang w:val="pt-BR" w:eastAsia="en-US" w:bidi="ar-SA"/></w:rPr></w:rPrDefault>' +
      '<w:pPrDefault><w:pPr><w:spacing w:line="360" w:lineRule="auto"/></w:pPr></w:pPrDefault></w:docDefaults>' +
      '<w:style w:type="paragraph" w:default="1" w:styleId="Normal"><w:name w:val="Normal"/><w:qFormat/></w:style>' +
      '<w:style w:type="character" w:default="1" w:styleId="Fontepargpadro"><w:name w:val="Default Paragraph Font"/><w:uiPriority w:val="1"/><w:semiHidden/></w:style>' +
      '<w:style w:type="table" w:default="1" w:styleId="Tabelanormal"><w:name w:val="Normal Table"/><w:semiHidden/><w:tblPr><w:tblInd w:w="0" w:type="dxa"/><w:tblCellMar><w:top w:w="0" w:type="dxa"/><w:left w:w="108" w:type="dxa"/><w:bottom w:w="0" w:type="dxa"/><w:right w:w="108" w:type="dxa"/></w:tblCellMar></w:tblPr></w:style>' +
      h('Ttulo1', 'heading 1', 0) + h('Ttulo2', 'heading 2', 1) + h('Ttulo3', 'heading 3', 2) +
      '<w:style w:type="paragraph" w:customStyle="1" w:styleId="Texto"><w:name w:val="Texto do relatório"/><w:basedOn w:val="Normal"/><w:qFormat/><w:pPr><w:spacing w:after="120"/><w:ind w:firstLine="709"/><w:jc w:val="both"/></w:pPr><w:rPr><w:sz w:val="24"/><w:szCs w:val="24"/></w:rPr></w:style>' +
      '<w:style w:type="paragraph" w:styleId="Legenda"><w:name w:val="caption"/><w:basedOn w:val="Normal"/><w:next w:val="Normal"/><w:uiPriority w:val="35"/><w:qFormat/><w:pPr><w:keepNext/><w:spacing w:before="120" w:after="240" w:line="240" w:lineRule="auto"/><w:jc w:val="center"/></w:pPr><w:rPr><w:i/><w:iCs/><w:caps/><w:sz w:val="18"/><w:szCs w:val="18"/></w:rPr></w:style>' +
      toc(1, 0) + toc(2, 221) + toc(3, 442) +
      '<w:style w:type="paragraph" w:styleId="Cabealho"><w:name w:val="header"/><w:basedOn w:val="Normal"/><w:pPr><w:spacing w:line="240" w:lineRule="auto"/></w:pPr></w:style>' +
      '<w:style w:type="paragraph" w:styleId="Rodap"><w:name w:val="footer"/><w:basedOn w:val="Normal"/><w:pPr><w:spacing w:line="240" w:lineRule="auto"/></w:pPr></w:style>' +
      '<w:style w:type="paragraph" w:styleId="Sumrio"><w:name w:val="TOC Heading"/><w:basedOn w:val="Normal"/><w:pPr><w:jc w:val="center"/></w:pPr><w:rPr><w:b/><w:sz w:val="28"/></w:rPr></w:style>' +
      '</w:styles>';
    // v467: nos relatórios de projeto e de estudo (15E, 17C e 17E) o texto é todo em Arial e a legenda fica à esquerda, sem itálico nem maiúsculas
    return !PJ ? x : x.replace(/"Times New Roman"/g, '"Arial"').replace('<w:jc w:val="center"/></w:pPr><w:rPr><w:i/><w:iCs/><w:caps/><w:sz w:val="18"/><w:szCs w:val="18"/>', '<w:jc w:val="left"/></w:pPr><w:rPr><w:sz w:val="20"/><w:szCs w:val="20"/>')
      .replace('</w:styles>', '<w:style w:type="paragraph" w:styleId="ndicedeilustraes"><w:name w:val="table of figures"/><w:basedOn w:val="Normal"/><w:next w:val="Normal"/><w:uiPriority w:val="99"/><w:unhideWhenUsed/><w:pPr><w:tabs><w:tab w:val="right" w:leader="dot" w:pos="' + (LARG - 10) + '"/></w:tabs><w:spacing w:after="60" w:line="240" w:lineRule="auto"/><w:ind w:right="567"/></w:pPr></w:style></w:styles>');
  }
  // ---------------------------------------------------------------- cabeçalho e rodapé
  function cabecalho(lg, paisagem) {
    var W = paisagem ? LARG_P : LARG;
    // as três marcas numa linha (esquerda, meio e direita), com a linha cinza embaixo, na altura das do Word da 46ª
    var TAM = { magna: [1552575, 408940], enecon: [1609725, 419100], dnit: [1906270, 506730] };   // os tamanhos do cabeçalho da 46ª
    var b0 = paisagem ? 10 : 0, m = function (k, rid, id) { return desenho(rid, TAM[k][0], TAM[k][1], b0 + id, 'Marca ' + k); };   // v353: ids próprios em cada cabeçalho
    return XML + '<w:hdr ' + NS + '>' + par('<w:pStyle w:val="Cabealho"/><w:pBdr><w:bottom w:val="double" w:sz="4" w:space="4" w:color="999999"/></w:pBdr><w:tabs><w:tab w:val="center" w:pos="' + Math.round(W / 2) + '"/><w:tab w:val="right" w:pos="' + W + '"/></w:tabs><w:spacing w:after="0"/>',
      m('magna', 'rIdM', 1) + '<w:r><w:tab/></w:r>' + m('enecon', 'rIdE', 2) + '<w:r><w:tab/></w:r>' + m('dnit', 'rIdD', 3)) + '</w:hdr>';
  }
  // pag: 'n' (só o número), 'pag' ("Página 5"), 'pagde' ("Página 5 de 120"), '' (sem número: capa, rosto e índice quando a contagem começa no miolo)
  function rodape(pag, PJ) {
    var o = { cor: '808080', sz: 16 };
    if (PJ) {   // v467: o número em cima da linha dupla, à direita, e as três linhas pequenas embaixo
      o = { cor: '999999', sz: 12, f: 'Times New Roman' };
      return XML + '<w:ftr ' + NS + '>' + par('<w:pStyle w:val="Rodap"/><w:jc w:val="right"/>', campo('PAGE', '1', { sz: 20 })) +
        par('<w:pStyle w:val="Rodap"/><w:pBdr><w:top w:val="double" w:sz="4" w:space="4" w:color="999999"/></w:pBdr><w:ind w:left="1247" w:right="1247"/><w:jc w:val="center"/>', run(CAPA.rodape[0], o)) + par('<w:pStyle w:val="Rodap"/><w:jc w:val="center"/>', run(CAPA.rodape[1], o)) + '</w:ftr>';
    }
    return XML + '<w:ftr ' + NS + '>' +
      par('<w:pStyle w:val="Rodap"/><w:pBdr><w:top w:val="single" w:sz="4" w:space="4" w:color="999999"/></w:pBdr><w:jc w:val="center"/>', run(CAPA.rodape[0], o)) +
      par('<w:pStyle w:val="Rodap"/><w:jc w:val="center"/>', run(CAPA.rodape[1], o)) +
      par('<w:pStyle w:val="Rodap"/><w:jc w:val="right"/>', !pag ? '' : (pag === 'n' ? '' : run('Página ', { sz: 18 })) + campo('PAGE', '1', { sz: 18 }) + (pag === 'pagde' ? run(' de ', { sz: 18 }) + campo('PAGEREF _FimTermo', '1', { sz: 18 }) : '')) +
      '</w:ftr>';
  }
  function secao(paisagem, o) {
    o = o || {};
    var w = paisagem ? PG.h : PG.w, h = paisagem ? PG.w : PG.h;
    var mg = paisagem ? '<w:pgMar w:top="1701" w:right="1418" w:bottom="1134" w:left="1418" w:header="' + PG.header + '" w:footer="' + PG.footer + '" w:gutter="0"/>' : '<w:pgMar w:top="' + PG.top + '" w:right="' + PG.right + '" w:bottom="' + PG.bottom + '" w:left="' + PG.left + '" w:header="' + PG.header + '" w:footer="' + PG.footer + '" w:gutter="0"/>';
    return '<w:sectPr><w:headerReference w:type="default" r:id="' + (paisagem ? 'rIdH2' : 'rIdH1') + '"/><w:footerReference w:type="default" r:id="' + (o.frente ? 'rIdF0' : 'rIdF1') + '"/><w:pgSz w:w="' + w + '" w:h="' + h + '"' + (paisagem ? ' w:orient="landscape"' : '') + '/>' + mg +
      (o.reinicia ? '<w:pgNumType w:start="1"/>' : '') + '<w:cols w:space="708"/><w:docGrid w:linePitch="360"/></w:sectPr>';
  }
  // ---------------------------------------------------------------- capa, folha de rosto e índice
  function capa(plano) {
    var A = { f: 'Arial', b: true, sz: 24 }, x = '', mN = MESES[Number(plano.mes.slice(5, 7)) - 1] + '/' + plano.mes.slice(0, 4);
    x += par('<w:spacing w:before="480"/><w:jc w:val="center"/>', '');
    CAPA.orgao.forEach(function (t) { x += par('<w:jc w:val="center"/>', run(t, A)); });
    x += par('<w:spacing w:before="720" w:after="720"/><w:jc w:val="center"/>', run(CAPA.tipo, A));
    var cel = function (t, w, al) { return '<w:tc><w:tcPr><w:tcW w:w="' + w + '" w:type="dxa"/></w:tcPr>' + par('<w:spacing w:line="259" w:lineRule="auto"/><w:jc w:val="' + (al || 'left') + '"/>', run(t, { f: 'Arial', sz: 20 })) + '</w:tc>'; };
    var tb = function (linhas, ws, jc) { return '<w:tbl><w:tblPr><w:tblW w:w="' + (ws[0] + ws[1]) + '" w:type="dxa"/><w:jc w:val="' + jc + '"/><w:tblLayout w:type="fixed"/><w:tblLook w:val="0000"/></w:tblPr><w:tblGrid><w:gridCol w:w="' + ws[0] + '"/><w:gridCol w:w="' + ws[1] + '"/></w:tblGrid>' + linhas + '</w:tbl>'; };
    var ws = [1950, LARG - 2050], ln = '';
    CAPA.trechos.forEach(function (t, i) {
      ln += '<w:tr>' + cel('Rodovia:', ws[0]) + cel(t[0], ws[1]) + '</w:tr><w:tr>' + cel('Trecho:', ws[0]) + cel(t[1], ws[1], 'both') + '</w:tr><w:tr>' + cel('Extensão (km):', ws[0]) + cel(t[2], ws[1]) + '</w:tr>';
      if (i < CAPA.trechos.length - 1) ln += '<w:tr><w:trPr><w:trHeight w:val="120"/></w:trPr>' + cel('', ws[0]) + cel('', ws[1]) + '</w:tr>';
    });
    x += tb(ln, ws, 'left') + par('<w:spacing w:after="240"/>', '');
    var wt = [2700, 1100], lt = '';
    CAPA.totais.forEach(function (t) { lt += '<w:tr>' + cel(t[0], wt[0], 'right') + cel(t[1], wt[1], 'right') + '</w:tr>'; });
    x += tb(lt, wt, 'center');
    x += par('<w:spacing w:before="600"/><w:jc w:val="right"/>', run(plano.n + 'º RELATÓRIO PERIÓDICO RT-' + plano.cod, A));
    x += par('<w:spacing w:before="1200"/><w:jc w:val="center"/>', run(mN, A));
    // folha de rosto: o nome do relatório no alto e o título do produto embaixo
    var T = { b: true, sz: 24 };
    x += par('<w:pageBreakBefore/><w:spacing w:before="480" w:after="0"/><w:jc w:val="center"/>', run(CAPA.rosto[0], T));
    x += par('<w:jc w:val="center"/>', run(CAPA.rosto[1], T));
    var tit = [String(plano.titulo || '').toUpperCase()].concat(plano.subtitulo ? [String(plano.subtitulo).toUpperCase()] : []);
    x += par('<w:spacing w:before="' + (plano.rostoAlto || 9600) + '"/><w:jc w:val="center"/>', run(tit[0], T));
    for (var i = 1; i < tit.length; i++) x += par('<w:jc w:val="center"/>', run(tit[i], T));
    // índice: o Word monta ao abrir (campo TOC)
    x += indice(plano, plano.tituloIndice || 'ÍNDICE');
    // contagem a partir do miolo (como os 14 da 46ª): capa, rosto e índice numa seção sem número
    if (plano.numMiolo) x += par(secao(false, { frente: true }));
    return x;
  }
  // v467: a capa dos relatórios de projeto e de estudo (15E, 17C e 17E, como os enviados): os órgãos, as marcas do consórcio no meio, o título do
  // produto e, embaixo, o contrato e o mês. Sem folha de rosto; o sumário vem na página 2 e a contagem começa na capa.
  function capaProj(plano) {
    var PJ = plano.proj, A = { f: 'Arial', b: true, sz: 24 }, c = function (t, a, d, o) { return par('<w:spacing w:before="' + (a || 0) + '" w:after="' + (d || 0) + '" w:line="259" w:lineRule="auto"/><w:jc w:val="center"/>', run(t, o || A)); }, x = '';
    ['REPÚBLICA FEDERATIVA DO BRASIL', 'MINISTÉRIO DOS TRANSPORTES', 'DEPARTAMENTO NACIONAL DE INFRAESTRUTURA DE TRANSPORTES', 'SUPERINTENDÊNCIA REGIONAL NO ESTADO DO PARÁ', 'UNIDADE LOCAL DE ALTAMIRA'].forEach(function (t, i) { x += c(t, i ? 40 : 360, 40); });
    x += par('<w:spacing w:before="2500" w:after="120" w:line="240" w:lineRule="auto"/><w:jc w:val="center"/>', desenho('rIdCM', 2286000, 602000, 9101, 'Marca magna, capa') + run('      ', A) + desenho('rIdCE', 2370000, 617000, 9102, 'Marca enecon, capa'));
    x += c('CONSÓRCIO SUPERVISOR: MAGNA – ENECON', 60, 0);
    (PJ.titulo || []).forEach(function (t, i) { x += c(String(t).toUpperCase(), i ? 120 : 2200, 0); });
    x += c('CONTRATO ' + PJ.ct, Math.max(700, 3000 - 330 * ((PJ.titulo || []).length - 1)), 0) + c(MESES[Number(plano.mes.slice(5, 7)) - 1] + '/' + plano.mes.slice(0, 4), 40, 0);
    return x + indice(plano, 'SUMÁRIO') + listas(PJ);
  }
  function indice(plano, tit) {
    return par('<w:pStyle w:val="Sumrio"/><w:pageBreakBefore/><w:spacing w:after="240"/>', run(tit, { b: true, sz: 28 })) +
      '<w:p><w:pPr><w:pStyle w:val="Sumario1"/></w:pPr><w:r><w:fldChar w:fldCharType="begin" w:dirty="true"/></w:r><w:r><w:instrText xml:space="preserve"> TOC \\o "1-' + (plano.niveisIndice || 3) + '" \\h \\z \\u </w:instrText></w:r><w:r><w:fldChar w:fldCharType="separate"/></w:r>' +
      '<w:r><w:t xml:space="preserve">Ao abrir, responda Sim para o Word montar o índice (ou clique aqui com o botão direito e escolha Atualizar campo).</w:t></w:r><w:r><w:fldChar w:fldCharType="end"/></w:r></w:p>';
  }
  function listas(PJ) {   // v467: as listas de figuras e de tabelas, depois do sumário (como no 17E enviado)
    return (PJ.listas || []).map(function (l, i) {
      return par('<w:pStyle w:val="Sumrio"/>' + (i ? '' : '<w:pageBreakBefore/>') + '<w:spacing w:before="' + (i ? 480 : 0) + '" w:after="240"/>', run(l[1], { b: true, sz: 28 })) +
        '<w:p><w:pPr><w:pStyle w:val="ndicedeilustraes"/></w:pPr><w:r><w:fldChar w:fldCharType="begin" w:dirty="true"/></w:r><w:r><w:instrText xml:space="preserve"> TOC \\h \\z \\c "' + l[0] + '" </w:instrText></w:r><w:r><w:fldChar w:fldCharType="separate"/></w:r><w:r><w:t xml:space="preserve">Ao abrir, responda Sim para o Word montar a lista.</w:t></w:r><w:r><w:fldChar w:fldCharType="end"/></w:r></w:p>';
    }).join('');
  }
  // ---------------------------------------------------------------- o documento inteiro
  function gerar(plano) {
    var SR = raiz.SupRel, lg = raiz.SUP_DOCX_LOGOS;
    if (!SR || !lg) return Promise.reject(new Error('o gerador de Word não carregou (sup-relatorios.js e sup-docx-logos.js)'));
    var trocas = [], marcas = [], avisos = [], anexos = [], imgs = [], kImg = 0;
    var n = [0, 0, 0], nTab = 0, nFig = 0, paisagem = false, saida = [], fila = Promise.resolve();
    var larg = function () { return paisagem ? LARG_P : LARG; };
    var reinicia = !!plano.numMiolo, primeiroH1 = !!plano.numMiolo;
    var sec = function (p) { var x = secao(p, { reinicia: reinicia }); reinicia = false; return x; };
    // v355 (Sol): cada item guarda a orientação pedida (ori); as quebras de seção saem no fim, pelo que de fato foi escrito (imagem que falhou não abre seção)
    var ori = [];
    var T = function (t, o) { return run(t, Object.assign({ sz: 24 }, o || {})); };
    var pTx = function (o) { o = o || {}; return '<w:pStyle w:val="Texto"/>' + (o.keep ? '<w:keepNext/>' : '') + (o.sem ? '<w:ind w:firstLine="0"/>' : '') + (o.al ? '<w:jc w:val="' + o.al + '"/>' : ''); };
    var PJ = plano.proj || null, titulo = function (lvl, t, quebra, abre) {   // v467: abre = a folha só com o título do capítulo, no meio para baixo (o que vem depois começa outra página)
      n[lvl]++; for (var q = lvl + 1; q < 3; q++) n[q] = 0;
      var num = lvl === 0 ? n[0] + (PJ ? '' : '.') : n.slice(0, lvl + 1).join('.');
      return (abre ? par('<w:pageBreakBefore/><w:spacing w:before="0" w:after="6200" w:line="240" w:lineRule="auto"/>', '') : '') + par('<w:pStyle w:val="Ttulo' + (lvl + 1) + '"/>' + (quebra && !abre ? '<w:pageBreakBefore/>' : '') + (abre ? '<w:spacing w:before="0" w:after="0"/><w:jc w:val="center"/>' : ''), run(num + ' ' + String(t).toUpperCase(), { b: true, sz: 24 }));
    };
    var seq = {};
    var legenda = function (tipo, t) {
      var id = tipo.normalize('NFD').replace(/[\u0300-\u036f]/g, ''), k = seq[id] = (seq[id] || 0) + 1;
      if (tipo === 'Figura') nFig++; else if (tipo === 'Tabela') nTab++;
      return '<w:p><w:pPr><w:pStyle w:val="Legenda"/></w:pPr>' + run(tipo + ' ') + campo('SEQ ' + id + ' \\* ARABIC', String(k)) + run((plano.sepLeg || '. ') + t) + '</w:p>';
    };
    // v352 (Sol): a altura máxima é a da seção onde a imagem entra (marcada na hora do item, não no fim da fila); imagem sem bytes ou sem tamanho não entra
    // v355 (Sol): no navegador, a imagem é aberta de verdade (createImageBitmap) e o tamanho tem de bater com o informado; no Node fica a conferência dos bytes
    var decodifica = function (png) {
      if (!png || !png.bytes || typeof createImageBitmap !== 'function' || typeof Blob !== 'function') return png;
      return createImageBitmap(new Blob([png.bytes])).then(function (bm) {
        var ok = bm.width > 0 && bm.height > 0 && Math.abs(bm.width / bm.height - png.w / png.h) < 0.02 * (png.w / png.h); if (bm.close) bm.close();
        if (!ok) throw new Error('a imagem aberta tem tamanho diferente do informado'); return png;
      }, function () { throw new Error('a imagem não abre (arquivo corrompido)'); });
    };
    var limite = function () { return paisagem ? 5000000 : 8000000; };
    var imagem = function (png, w, rotulo, cyMax) {
      if (!png || !png.bytes || !png.bytes.length || !isFinite(png.w) || !isFinite(png.h) || !(png.w > 0) || !(png.h > 0)) throw new Error('imagem vazia ou sem tamanho');
      // v353 (Sol): o formato pelo começo dos bytes (PNG ou JPEG); outro formato não entra
      var bb = png.bytes, n = bb.length, ext = '';
      if (n > 57 && bb[0] === 0x89 && bb[1] === 0x50 && bb[2] === 0x4E && bb[3] === 0x47 && bb[12] === 0x49 && bb[13] === 0x48 && bb[14] === 0x44 && bb[15] === 0x52 &&
        bb[n - 8] === 0x49 && bb[n - 7] === 0x45 && bb[n - 6] === 0x4E && bb[n - 5] === 0x44) {
        var pw = ((bb[16] << 24) | (bb[17] << 16) | (bb[18] << 8) | bb[19]) >>> 0, ph = ((bb[20] << 24) | (bb[21] << 16) | (bb[22] << 8) | bb[23]) >>> 0;
        if (pw > 0 && ph > 0 && Math.abs(pw / ph - png.w / png.h) < 0.02 * (png.w / png.h)) ext = 'png';
      } else if (n > 100 && bb[0] === 0xFF && bb[1] === 0xD8 && bb[n - 2] === 0xFF && bb[n - 1] === 0xD9) ext = 'jpeg';
      if (!ext) throw new Error('imagem incompleta, com tamanho diferente do informado ou num formato que o Word não recebe');
      var id = ++kImg, rid = 'rIdImg' + id, cx = Math.round(w * 635), cy = Math.round(cx * png.h / png.w), lim = cyMax || limite();
      if (cy > lim) { cx = Math.round(cx * lim / cy); cy = lim; }
      if (!(cx > 0) || !(cy > 0) || !isFinite(cx) || !isFinite(cy)) throw new Error('imagem com tamanho inválido');
      imgs.push({ nome: 'word/media/img' + id + '.' + ext, bytes: png.bytes, rid: rid });
      return par('<w:spacing w:before="60" w:after="60" w:line="240" w:lineRule="auto"/><w:jc w:val="center"/>', desenho(rid, cx, cy, 100 + id, rotulo || ('Figura ' + id)));
    };
    var falta = function (t) { return par(pTx({ sem: true }), T('[A preencher no Word: ' + t + ']', { hl: 'yellow' })); };
    // v354 (Sol): a troca de orientação só vira quebra de seção quando chega conteúdo (troca sem nada dentro não gera página)
    // v372: páginas reservadas para os anexos (plano.anexoPags[k] = {n: páginas, url: 'https://anexo.invalid/…/k'}). Cada página reservada
    // leva um link escondido no PDF (o Word exporta o hiperlink); o site acha o link no PDF do Word e desenha ali a página do anexo,
    // abaixo dele, deixando cabeçalho e rodapé. Assim a numeração, o índice e o termo já saem certos no Word.
    var aP = plano.anexoPags || null, kAnx = 0, links = [];
    // os itens que escrevem algo (fora a troca de orientação e a tabela sem linhas, que não sai)
    var cont = (plano.corpo || []).map(function (x, i) { return i; }).filter(function (i) { var it = plano.corpo[i]; return it && it.t !== 'paisagem' && !(it.t === 'tab' && !(it.m && it.m.h && it.m.h.length)); });
    var reserva = function (it) { return aP && it && it.t === 'anexo' && aP[it._k] && aP[it._k].n > 0; };
    (function () { var k = 0; (plano.corpo || []).forEach(function (it) { if (it && it.t === 'anexo') it._k = k++; }); })();
    // v372 (Sol, 3ª rodada): onde o anexo começa e termina página é decidido no fim, depois das imagens, sobre o que de fato saiu
    // (ver "quebras dos anexos")
    var FIMANX = '\u0001FIMANX\u0001';
    var hiper = function (url, txt, o) {
      var rid = 'rIdAx' + (links.length + 1); links.push({ rid: rid, url: url });
      return '<w:hyperlink r:id="' + rid + '" w:history="0">' + run(txt, o || { cor: '808080', sz: 16 }) + '</w:hyperlink>';
    };
    (plano.corpo || []).forEach(function (it, idx) {
      saida.push(''); var pos = saida.length - 1;
      if (it.t === 'paisagem') { paisagem = !!it.on; return; }
      ori[pos] = paisagem;   // larg() e limite() já medem pela orientação pedida
      if (it.t === 'h1') { saida[pos] = titulo(0, it.x, !it.junto && !primeiroH1, it.abre); primeiroH1 = false; }
      else if (it.t === 'h2') saida[pos] = titulo(1, it.x, !!it.quebra, it.abre);
      else if (it.t === 'h3') saida[pos] = titulo(2, it.x, false);
      else if (it.t === 'p') saida[pos] = par(pTx({ sem: it.sem, al: it.al }), T(it.x, { b: it.b, i: it.i }));
      else if (it.t === 'pb') saida[pos] = par(pTx({ sem: true, keep: true }), T(it.x, { b: true }));
      else if (it.t === 'lista') saida[pos] = (it.itens || []).map(function (x, i) { return par('<w:pStyle w:val="Texto"/><w:spacing w:after="60"/><w:ind w:left="709" w:hanging="284"/>', T((it.num ? (i + 1) + '. ' : (it.marca || '•') + ' ') + x)); }).join('');
      else if (it.t === 'leg') saida[pos] = legenda(it.tipo || 'Tabela', it.x);
      else if (it.t === 'quebra') saida[pos] = '<w:p><w:r><w:br w:type="page"/></w:r></w:p>';
      else if (it.t === 'tab' && !(it.m && it.m.h && it.m.h.length)) saida[pos] = '';   // v357: tabela sem linhas não é gravada
      else if (it.t === 'tab') saida[pos] = SR.tabelaXml(it.m, { larg: Math.min(larg(), it.larg || larg()), fonte: plano.fonte || 'Times New Roman', cab: it.cab || 0 }) + par('<w:spacing w:before="0" w:after="120" w:line="240" w:lineRule="auto"/>', '');
      else if (it.t === 'caixa') {   // v467: os dados do contrato, numa caixa só com a borda de fora (como nos 15E, 17C e 17E enviados)
        var wC = [2700, larg() - 2700], cx = function (t, w, sz) { return '<w:tc><w:tcPr><w:tcW w:w="' + w + '" w:type="dxa"/><w:vAlign w:val="center"/></w:tcPr>' + par('<w:spacing w:before="110" w:after="110" w:line="240" w:lineRule="auto"/><w:jc w:val="left"/>', t === '' ? run('a preencher', { b: true, sz: 22, cor: 'C00000' }) : run(t, { b: true, sz: 22 })) + '</w:tc>'; };
        saida[pos] = '<w:tbl><w:tblPr><w:tblW w:w="' + larg() + '" w:type="dxa"/><w:jc w:val="center"/><w:tblBorders>' + ['top', 'left', 'bottom', 'right'].map(function (b) { return '<w:' + b + ' w:val="single" w:sz="6" w:space="0" w:color="7F7F7F"/>'; }).join('') + '</w:tblBorders><w:tblLayout w:type="fixed"/><w:tblLook w:val="0000"/></w:tblPr><w:tblGrid><w:gridCol w:w="' + wC[0] + '"/><w:gridCol w:w="' + wC[1] + '"/></w:tblGrid>' +
          it.ln.map(function (l) { return '<w:tr><w:trPr><w:cantSplit/></w:trPr>' + cx(l[0] + ':', wC[0]) + cx(String(l[1] == null ? '' : l[1]).trim(), wC[1]) + '</w:tr>'; }).join('') + '</w:tbl>' + par('<w:spacing w:before="0" w:after="120" w:line="240" w:lineRule="auto"/>', '');
      }
      else if (it.t === 'mao') saida[pos] = falta(it.x);
      // v353 (Sol): sem nada escrito desde a frente (paisagem logo no começo), não fecha uma seção vazia: a próxima já leva o reinício da numeração
      else if (it.t === 'anexo' && reserva(it)) {
        var ap = aP[it._k], np = ap.n, x = '';
        anexos.push({ ct: it.ct, nome: it.nome, paginas: np });
        for (var pi = 1; pi <= np; pi++) {
          var ult = pi === np;
          x += par((pi > 1 ? '<w:pageBreakBefore/>' : '') + '<w:spacing w:before="0" w:after="0" w:line="240" w:lineRule="auto"/><w:jc w:val="center"/>',
            hiper(ap.url + '/' + pi + '/' + np + (ap.fp ? '/' + ap.fp : ''), '[Anexo · ' + it.nome + ' · CT ' + it.ct + ' · página ' + pi + ' de ' + np + ': o PDF final põe aqui a página do anexo]') +
            (ult ? FIMANX : ''));
        }
        saida[pos] = x;
      } else if (it.t === 'anexo' && aP && aP[it._k] && aP[it._k].falta) {   // v447: o anexo que ainda não chegou sai com a marca, sem página reservada
        saida[pos] = falta('anexo ' + it.nome + ' do CT ' + it.ct + ' (ainda não chegou ao site)');
      } else if (it.t === 'anexo') {
        anexos.push({ ct: it.ct, nome: it.nome, paginas: 0 });
        saida[pos] = par('<w:keepNext/><w:spacing w:before="240" w:after="120"/><w:jc w:val="center"/>', T('[Anexo · ' + it.nome + ' · CT ' + it.ct + ']', { b: true })) +
          par('<w:spacing w:after="240"/><w:jc w:val="center"/>', T(it.det || 'As páginas do mês entram aqui no PDF final (aba Arquivos do contrato).', { i: true, sz: 20 }));
      } else if (it.t === 'fotos') {   // v458: folha de fotos (duas colunas; ln = [[foto, foto]…], cada foto { rot, leg, png } ou null)
        var wF = Math.floor(LARG / 2), fF = PJ ? 'Arial' : 'Calibri', cF = function (t, o) { return par('<w:spacing w:before="' + (o.a || 0) + '" w:after="' + (o.d || 0) + '" w:line="240" w:lineRule="auto"/><w:ind w:left="0" w:right="0" w:firstLine="0"/><w:jc w:val="' + (o.al || 'center') + '"/>', run(t, { f: o.f || fF, b: o.b, sz: o.sz })); };
        var tc = function (x, w, sp, fill) { return '<w:tc><w:tcPr><w:tcW w:w="' + w + '" w:type="dxa"/>' + (sp ? '<w:gridSpan w:val="2"/>' : '') + '<w:shd w:val="clear" w:color="auto" w:fill="' + (fill || 'FFFFFF') + '"/><w:vAlign w:val="center"/></w:tcPr>' + x + '</w:tc>'; };
        var ims = []; it.ln.forEach(function (l, li) { l.forEach(function (c, ci) { if (c) ims.push({ c: c, k: li + ',' + ci }); }); });
        var pI = {}, fim = function () {
          var brd = '<w:tblBorders>' + ['top', 'left', 'bottom', 'right', 'insideH', 'insideV'].map(function (b) { return '<w:' + b + ' w:val="single" w:sz="4" w:space="0" w:color="000000"/>'; }).join('') + '</w:tblBorders>', tr = function (x) { return '<w:tr><w:trPr><w:cantSplit/></w:trPr>' + x + '</w:tr>'; };
          saida[pos] = (it.quebra ? '<w:p><w:r><w:br w:type="page"/></w:r></w:p>' : '') + '<w:tbl><w:tblPr><w:tblW w:w="' + wF * 2 + '" w:type="dxa"/><w:jc w:val="center"/>' + brd + '<w:tblLayout w:type="fixed"/><w:tblCellMar><w:left w:w="40" w:type="dxa"/><w:right w:w="40" w:type="dxa"/></w:tblCellMar><w:tblLook w:val="0000"/></w:tblPr><w:tblGrid><w:gridCol w:w="' + wF + '"/><w:gridCol w:w="' + wF + '"/></w:tblGrid>' +
            tr(tc(cF(it.cab, { b: true, sz: 20, a: 60, d: 60 }), wF * 2, true, 'EEEEEE')) + it.ln.map(function (l, li) {
              if (it.emb) return tr([0, 1].map(function (ci) { return tc(l[ci] ? pI[li + ',' + ci] : cF('', { sz: 16 }), wF); }).join('')) + tr([0, 1].map(function (ci) { return tc(l[ci] ? cF(l[ci].rot + (l[ci].leg ? ' – ' + l[ci].leg : ''), { sz: 18, a: 40, d: 40 }) : cF('', { sz: 16 }), wF); }).join(''));   // v467: a legenda embaixo da foto
              return tr([0, 1].map(function (ci) { return tc(cF(l[ci] ? l[ci].rot : '', { b: true, sz: 16, a: 20, d: 20 }), wF, false, l[ci] ? 'DDDDDD' : ''); }).join('')) + tr([0, 1].map(function (ci) { return tc(l[ci] ? cF(l[ci].leg, { sz: 16, a: 20 }) + pI[li + ',' + ci] : cF('', { sz: 16 }), wF); }).join(''));
            }).join('') + '</w:tbl>' + cF(it.fonte || '', { f: 'Times New Roman', sz: 18, a: 80, d: 0, al: 'left' });
        };
        ims.forEach(function (x) { fila = fila.then(function () { return x.c.png(); }).then(decodifica).then(function (png) { pI[x.k] = imagem(png, wF - 300, x.c.rot + ' · ' + x.c.leg, it.emb ? 2500000 : 1920000); }).catch(function (er) { avisos.push(x.c.rot + ', ' + x.c.leg + ': a foto não entrou (' + (er && er.message || er) + ').'); pI[x.k] = falta(x.c.rot + ', ' + x.c.leg); }); });
        fila = fila.then(fim);
      } else if (it.t === 'img') {
        var wi = Math.min(it.larg || larg(), larg()), li = limite();
        fila = fila.then(function () { return typeof it.png === 'function' ? it.png() : it.png; }).then(decodifica).then(function (png) { saida[pos] = imagem(png, wi, it.nome, li); }).catch(function (er) {
          if (it.opcional) { avisos.push('Sem ' + it.opcional + ' (' + (er && er.message || er) + ').'); if (it.pend) saida[pos] = falta(it.pend); }
          else { avisos.push('Não deu para desenhar ' + (it.nome || 'uma figura') + ' (' + (er && er.message || er) + ').'); saida[pos] = falta(it.nome || 'figura'); }
        });
      }
      else if (it.t === 'mapa') { var nM = PJ ? 'relatório' : it.ct;
        if (!plano.mapa) { saida[pos] = falta('mapa de situação do ' + nM + ' (desenhado pelo site ao montar no navegador)'); return; }
        var w = larg(), lm = limite();
        fila = fila.then(function () { return plano.mapa(it.ct); }).then(decodifica).then(function (png) { saida[pos] = imagem(png, w, 'Mapa ' + nM, lm); trocas.push('Mapa de situação do ' + nM + ' (desenhado pelo site).'); })
          .catch(function (er) { avisos.push('Não deu para desenhar o mapa do ' + nM + ' (' + (er && er.message || er) + ').'); saida[pos] = falta('mapa de situação do ' + nM); });
      }
    });
    return fila.then(function () {
      // as seções: quebra só onde a orientação muda entre dois trechos com conteúdo; a primeira do miolo leva o reinício da numeração
      var cur = false, tem = !plano.numMiolo, pre = [];
      // v357 (Sol): conta texto, desenho, campo, quebra de página explícita e tabela com linhas (mesmo só com cores)
      var util = function (x) { return /<w:t(?: [^>]*)?>[^<]*[^\s<][^<]*<\/w:t>|<w:drawing>|<w:fldChar|<w:br w:type="page"\/>|<w:tr>/.test(x); };   // v356 (Sol): parágrafo vazio ou tabela sem linhas não abre seção
      saida.forEach(function (x, i) {
        if (!x || !util(x)) return;
        if (ori[i] !== cur) { if (tem) pre[i] = par(sec(cur)); cur = ori[i]; }
        tem = true;
      });
      // quebras dos anexos, sobre o que de fato saiu. Começo: o anexo (com os títulos logo antes dele) começa página; a quebra vai no
      // primeiro desses títulos, e sai quando a página já é nova (seção nova, começo do miolo com a contagem no miolo, quebra explícita
      // ou outro anexo logo antes). Fim: quebra só se o que vem depois não começa página sozinho
      var comecaPag = function (x) { return /^<w:p><w:pPr>(?:(?!<\/w:pPr>)[\s\S])*<w:pageBreakBefore\/>/.test(x) || /^<w:p><w:r><w:br w:type="page"\/>/.test(x); };
      var acabaPag = function (x) { return /<w:br w:type="page"\/><\/w:r><\/w:p>$/.test(x); };
      var ehTit = function (i) { var it = plano.corpo[i]; return !!it && /^h[123]$/.test(it.t) && !it.abre; };
      var poeQuebra = function (x) { return /^<w:p><w:pPr>/.test(x) ? x.replace(/^(<w:p><w:pPr>(?:<w:pStyle [^>]*\/>)?(?:<w:keepNext\/>)?(?:<w:keepLines\/>)?)/, '$1<w:pageBreakBefore/>') : '<w:p><w:r><w:br w:type="page"/></w:r></w:p>' + x; };
      var uteis = [];
      saida.forEach(function (x, i) { if (x && util(x)) uteis.push(i); });
      uteis.forEach(function (i, q) { var a = q ? plano.corpo[uteis[q - 1]] : null; if (a && a.abre && !pre[i] && !comecaPag(saida[i])) saida[i] = poeQuebra(saida[i]); });   // v467: depois da folha só com o título, página nova
      uteis.forEach(function (i, q) {
        if (!reserva(plano.corpo[i])) return;
        var s0 = q; while (s0 > 0 && ehTit(uteis[s0 - 1])) s0--;
        var alvo = uteis[s0], ant = s0 > 0 ? uteis[s0 - 1] : -1;
        var nova = !!pre[alvo] || (ant < 0 && plano.numMiolo) || (ant >= 0 && (acabaPag(saida[ant]) || reserva(plano.corpo[ant])));
        for (var q2 = s0 + 1; q2 <= q; q2++) saida[uteis[q2]] = saida[uteis[q2]].replace(/^(<w:p><w:pPr>(?:(?!<\/w:pPr>)[\s\S])*?)<w:pageBreakBefore\/>/, '$1');   // nada quebra entre o título e o anexo
        if (nova) saida[alvo] = saida[alvo].replace(/^(<w:p><w:pPr>(?:(?!<\/w:pPr>)[\s\S])*?)<w:pageBreakBefore\/>/, '$1');
        else if (!comecaPag(saida[alvo])) saida[alvo] = poeQuebra(saida[alvo]);
      });
      uteis.forEach(function (i, q) {
        if (saida[i].indexOf(FIMANX) < 0) return;
        var nx = uteis[q + 1], br = nx != null && !pre[nx] && !comecaPag(saida[nx]);
        saida[i] = saida[i].split(FIMANX).join(br ? '<w:r><w:br w:type="page"/></w:r>' : '');
      });
      saida = saida.map(function (x) { return x && x.indexOf(FIMANX) >= 0 ? x.split(FIMANX).join('') : x; });
      if (cur) { saida.push(par(sec(true))); }
      // termo de encerramento: o Word conta as páginas
      var o = { sz: 24 }, ob = { sz: 24, b: true };
      var termo = titulo(0, 'TERMO DE ENCERRAMENTO', true) +
        // v352 (Sol): a última página impressa (marcador no fim do termo), que vale tanto quando a contagem começa na capa quanto no miolo
        '<w:p><w:pPr><w:pStyle w:val="Texto"/></w:pPr>' + run(CAPA.termo, o) + campo('PAGEREF _FimTermo', '1', ob) + run(' (', o) + extenso(o) + run(') páginas numeradas sequencialmente de 1 a ', o) + campo('PAGEREF _FimTermo', '1', o) + run(', incluindo esta e é encerrado por este termo.', o) +
        // v372: a marca do relatório (um ponto branco com link) diz ao site de que produto e medição é o PDF salvo pelo Word
        (plano.marcaRel ? hiper(plano.marcaRel, '.', { cor: 'FFFFFF', sz: 2 }) : '') +
        '<w:bookmarkStart w:id="9900" w:name="_FimTermo"/><w:bookmarkEnd w:id="9900"/></w:p>';
      var corpo = (PJ ? capaProj(plano) : capa(plano)) + saida.map(function (x, i) { return (pre[i] || '') + x; }).join('') + termo + sec(false);
      var doc = XML + '<w:document ' + NS + '><w:body>' + corpo + '</w:body></w:document>';
      var rels = XML + '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">' +
        '<Relationship Id="rIdS" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/>' +
        '<Relationship Id="rIdSt" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/settings" Target="settings.xml"/>' +
        '<Relationship Id="rIdH1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/header" Target="header1.xml"/>' +
        '<Relationship Id="rIdF1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/footer" Target="footer1.xml"/>' +
        '<Relationship Id="rIdF0" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/footer" Target="footer0.xml"/>' +
        '<Relationship Id="rIdH2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/header" Target="header2.xml"/>' +
        (PJ ? '<Relationship Id="rIdCM" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/image" Target="media/marca-magna.png"/><Relationship Id="rIdCE" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/image" Target="media/marca-enecon.jpeg"/>' : '') +
        imgs.map(function (x) { return '<Relationship Id="' + x.rid + '" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/image" Target="' + x.nome.slice(5) + '"/>'; }).join('') +
        links.map(function (x) { return '<Relationship Id="' + x.rid + '" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/hyperlink" Target="' + esc(x.url) + '" TargetMode="External"/>'; }).join('') + '</Relationships>';
      var relH = XML + '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">' +
        '<Relationship Id="rIdM" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/image" Target="media/marca-magna.png"/>' +
        '<Relationship Id="rIdE" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/image" Target="media/marca-enecon.jpeg"/>' +
        '<Relationship Id="rIdD" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/image" Target="media/marca-dnit.png"/></Relationships>';
      var tipos = XML + '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>' +
        '<Default Extension="xml" ContentType="application/xml"/><Default Extension="png" ContentType="image/png"/><Default Extension="jpeg" ContentType="image/jpeg"/>' +
        '<Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/>' +
        '<Override PartName="/word/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.styles+xml"/>' +
        '<Override PartName="/word/settings.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.settings+xml"/>' +
        '<Override PartName="/word/header1.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.header+xml"/>' +
        '<Override PartName="/word/header2.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.header+xml"/>' +
        '<Override PartName="/word/footer0.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.footer+xml"/>' +
        '<Override PartName="/word/footer1.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.footer+xml"/>' +
        '<Override PartName="/docProps/core.xml" ContentType="application/vnd.openxmlformats-package.core-properties+xml"/></Types>';
      var raizRels = XML + '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/>' +
        '<Relationship Id="rId2" Type="http://schemas.openxmlformats.org/package/2006/relationships/metadata/core-properties" Target="docProps/core.xml"/></Relationships>';
      var core = XML + '<cp:coreProperties xmlns:cp="http://schemas.openxmlformats.org/package/2006/metadata/core-properties" xmlns:dc="http://purl.org/dc/elements/1.1/" xmlns:dcterms="http://purl.org/dc/terms/" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance">' +
        '<dc:title>' + esc(PJ ? 'Relatório do Produto ' + plano.cod : plano.n + 'º Relatório Periódico RT-' + plano.cod) + '</dc:title><dc:creator>Consórcio Magna/Enecon</dc:creator><cp:lastModifiedBy>VIA-230</cp:lastModifiedBy></cp:coreProperties>';
      var sett = XML + '<w:settings xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:defaultTabStop w:val="708"/><w:hyphenationZone w:val="425"/><w:characterSpacingControl w:val="doNotCompress"/><w:updateFields w:val="true"/><w:compat><w:compatSetting w:name="compatibilityMode" w:uri="http://schemas.microsoft.com/office/word" w:val="15"/></w:compat><w:decimalSymbol w:val=","/><w:listSeparator w:val=";"/></w:settings>';
      var enc = new TextEncoder(), lista = [
        { nome: '[Content_Types].xml', bytes: enc.encode(tipos) }, { nome: '_rels/.rels', bytes: enc.encode(raizRels) }, { nome: 'docProps/core.xml', bytes: enc.encode(core) },
        { nome: 'word/document.xml', bytes: enc.encode(doc) }, { nome: 'word/_rels/document.xml.rels', bytes: enc.encode(rels) }, { nome: 'word/styles.xml', bytes: enc.encode(estilos(PJ)) },
        { nome: 'word/settings.xml', bytes: enc.encode(sett) }, { nome: 'word/header1.xml', bytes: enc.encode(cabecalho(lg)) }, { nome: 'word/_rels/header1.xml.rels', bytes: enc.encode(relH) },
        { nome: 'word/header2.xml', bytes: enc.encode(cabecalho(lg, true)) }, { nome: 'word/_rels/header2.xml.rels', bytes: enc.encode(relH) }, { nome: 'word/footer0.xml', bytes: enc.encode(rodape('', PJ)) },
        { nome: 'word/footer1.xml', bytes: enc.encode(rodape(plano.pagina || 'n', PJ)) },
        { nome: 'word/media/marca-magna.png', bytes: b64(lg.magna.b64) }, { nome: 'word/media/marca-enecon.jpeg', bytes: b64(lg.enecon.b64) }, { nome: 'word/media/marca-dnit.png', bytes: b64(lg.dnit.b64) }
      ].concat(imgs.map(function (x) { return { nome: x.nome, bytes: x.bytes }; }));
      trocas.unshift('Escrito do zero pelo site: capa (' + (PJ ? 'Produto ' + plano.cod : plano.n + 'º relatório RT-' + plano.cod) + ', ' + MESES[Number(plano.mes.slice(5, 7)) - 1] + '/' + plano.mes.slice(0, 4) + (PJ ? '), sumário, ' : '), folha de rosto, índice, ') +
        (plano.corpo || []).filter(function (x) { return x.t === 'h1'; }).length + ' capítulos, ' + nTab + ' tabelas e ' + nFig + ' figuras com legenda' + (anexos.length ? ', ' + anexos.length + (aP ? ' anexos com ' + anexos.reduce(function (a, x) { return a + x.paginas; }, 0) + ' páginas reservadas' : ' marcas de anexo') : '') + ' e termo de encerramento (páginas contadas pelo Word).');
      var nMarcas = (doc.match(/\[A preencher no Word/g) || []).length;   // v447: quantas marcas amarelas o Word leva
      return SR.zip(lista).then(function (bytes) { return { bytes: bytes, trocas: trocas, marcas: marcas, avisos: avisos, anexos: anexos, slots: [], nMarcas: nMarcas }; });
    });
  }
  raiz.SupDocx = { gerar: gerar, CAPA: CAPA, LARG: LARG, LARG_P: LARG_P };
})(typeof window !== 'undefined' ? window : globalThis);
