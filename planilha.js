/* Planilha .xlsx feita no próprio aparelho, sem biblioteca de fora (v220). Carregada só quando alguém pede um Excel.
 *   Planilha.xlsx(abas) -> Blob
 *   aba = { nome, cols: [larguras], linhas: [[célula, ...], ...], mesclar: ['A1:D1'], congelar: 'A2', filtro: 'A1:L9', paisagem: true }
 *   célula = null | texto | número | { v: valor, f: 'fórmula sem =', e: estilo }   (a fórmula leva o valor já calculado em v)
 *   v319a: aba.graficos (opcional) = gráfico de linhas nativo do Excel, ex. a Curva S:
 *     [{ titulo: 'Curva S', tipo: 'linha', categorias: 'A6:A44',
 *        series: [{ nome: 'Previsto acumulado', ref: 'D6:D44', cor: '8A93A0', tracejado: true }, { nome: 'Executado acumulado', ref: 'F6:F44', cor: '223264' }],
 *        de: { col: 12, lin: 2 }, ate: { col: 24, lin: 28 }, eixoY: 'R$ #,##0' }]
 *     - refs da própria aba (sem o nome dela; a fórmula sai 'Nome da aba'!$A$6:$A$44); uma coluna ou uma linha;
 *     - o gráfico guarda o cache com o v de cada célula das linhas (aparece sem recalcular); célula vazia ou não numérica = falha na linha;
 *     - categorias numéricas viram numRef, senão strRef (texto como 'jan/26'); sem categorias, o eixo X numera 1, 2, 3...;
 *     - de/ate: coluna e linha (base 0) dos cantos do desenho; sem eles, ao lado das colunas, 10 colunas × 20 linhas;
 *     - eixoY: código de formato do Excel ('R$' no começo vira '"R$"'); série: cor hex sem #, tracejado, espessura em pt (2,25);
 *     - só há tipo 'linha'; legenda embaixo; sem titulo, sem título. Várias abas e vários gráficos por aba podem.
 *   Aba sem graficos sai igual à de antes (nenhuma parte nova no .zip).
 * Estilos (E.*) fixos, em Arial. O .zip vai sem compressão, como o das fotos da galeria.
 */
(function () {
  'use strict';
  var E = {
    normal: 0, titulo: 1, sub: 2, cab: 3, txt: 4, qtd: 5, rs: 6, centro: 7, grupo: 8, totTxt: 9, totRs: 10, pct: 11,
    sCab: 12, sTxt: 13, sCentro: 14, sQtd: 15, sTitulo: 16, tot: 17, rsB: 18, qtdB: 19, ordinal: 20, totQtd: 21, txtQ: 22,
    n1: 23, i1: 24, i2: 25,  // v317: texto corrido do relatório (título em negrito, item e subitem recuados)
    cz: 26, czC: 27, czR: 28, // v319: faixas cinzas dos quadros dos produtos (P01: título #ADAAAA, cabeçalho e rótulo #D9D9D9, borda preta)
    // v320: o resto dos quadros dos produtos enviados ao SEI, todos com borda preta fina: faixa azul do P01 (#2144A3, letra branca),
    // cabeçalho em negrito sem fundo, corpo centrado ou à esquerda, R$, cabeçalho #E7E6E6 do financeiro, nota com 2 casas, %
    az: 29, bc: 30, b: 31, bT: 32, bRs: 33, bRsB: 34, czE: 35, bN2: 36, bN2B: 37, bPct: 38, czRs: 39, n1c: 40,
    // v321: avaliações e check lists do P02: nota e marca coloridas (azul 3/✓ bom, ouro 2, vermelho 1/✗, verde ✓, marinho — regular, âmbar !),
    // faixa cinza #A6A6A6 e a média no cinza com a cor da nota
    vAz: 41, vOu: 42, vVm: 43, vVd: 44, vMa: 45, vAm: 46, czA: 47, czAL: 48, mAz: 49, mOu: 50, mVm: 51, bL: 52
  };
  var STYLES = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
    '<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">' +
    '<numFmts count="6"><numFmt numFmtId="164" formatCode="#,##0.00#;-#,##0.00#;&quot;–&quot;"/>' +
    '<numFmt numFmtId="165" formatCode="&quot;R$&quot; #,##0.00;-&quot;R$&quot; #,##0.00;&quot;–&quot;"/>' +
    '<numFmt numFmtId="166" formatCode="0.0%"/><numFmt numFmtId="167" formatCode="#,##0.000"/><numFmt numFmtId="168" formatCode="0&quot;ª&quot;"/>' +
    '<numFmt numFmtId="169" formatCode="&quot;R$&quot; #,##0.00;-&quot;R$&quot; #,##0.00"/></numFmts>' +
    '<fonts count="13"><font><sz val="10"/><name val="Arial"/></font>' +
    '<font><b/><sz val="14"/><color rgb="FF1E4E8C"/><name val="Arial"/></font>' +
    '<font><sz val="10"/><color rgb="FF5B6670"/><name val="Arial"/></font>' +
    '<font><b/><sz val="10"/><color rgb="FFFFFFFF"/><name val="Arial"/></font>' +
    '<font><b/><sz val="10"/><name val="Arial"/></font>' +
    '<font><b/><sz val="10"/><color rgb="FF1E4E8C"/><name val="Arial"/></font>' +
    '<font><b/><sz val="11"/><name val="Arial"/></font>' +
    '<font><b/><sz val="10"/><color rgb="FF0070C0"/><name val="Arial"/></font><font><b/><sz val="10"/><color rgb="FFBF8F00"/><name val="Arial"/></font><font><b/><sz val="10"/><color rgb="FFFF0000"/><name val="Arial"/></font><font><b/><sz val="10"/><color rgb="FF00B050"/><name val="Arial"/></font><font><b/><sz val="10"/><color rgb="FF1F4E79"/><name val="Arial"/></font><font><b/><sz val="10"/><color rgb="FFFFC000"/><name val="Arial"/></font></fonts>' +
    '<fills count="11"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill>' +
    '<fill><patternFill patternType="solid"><fgColor rgb="FF1E4E8C"/><bgColor indexed="64"/></patternFill></fill>' +
    '<fill><patternFill patternType="solid"><fgColor rgb="FFE8EEF6"/><bgColor indexed="64"/></patternFill></fill>' +
    '<fill><patternFill patternType="solid"><fgColor rgb="FFF2F4F3"/><bgColor indexed="64"/></patternFill></fill>' +
    '<fill><patternFill patternType="solid"><fgColor rgb="FFEEF3F8"/><bgColor indexed="64"/></patternFill></fill>' +
    '<fill><patternFill patternType="solid"><fgColor rgb="FFADAAAA"/><bgColor indexed="64"/></patternFill></fill>' +
    '<fill><patternFill patternType="solid"><fgColor rgb="FFD9D9D9"/><bgColor indexed="64"/></patternFill></fill>' +
    '<fill><patternFill patternType="solid"><fgColor rgb="FF2144A3"/><bgColor indexed="64"/></patternFill></fill>' +
    '<fill><patternFill patternType="solid"><fgColor rgb="FFE7E6E6"/><bgColor indexed="64"/></patternFill></fill>' +
    '<fill><patternFill patternType="solid"><fgColor rgb="FFA6A6A6"/><bgColor indexed="64"/></patternFill></fill></fills>' +
    '<borders count="5"><border><left/><right/><top/><bottom/><diagonal/></border>' +
    '<border><left/><right/><top/><bottom style="thin"><color rgb="FFC9D0CC"/></bottom><diagonal/></border>' +
    '<border><left/><right/><top style="thin"><color rgb="FF5B6670"/></top><bottom/><diagonal/></border>' +
    '<border><left style="thin"><color rgb="FFBFC6CC"/></left><right style="thin"><color rgb="FFBFC6CC"/></right><top style="thin"><color rgb="FFBFC6CC"/></top><bottom style="thin"><color rgb="FFBFC6CC"/></bottom><diagonal/></border>' +
    '<border><left style="thin"><color rgb="FF000000"/></left><right style="thin"><color rgb="FF000000"/></right><top style="thin"><color rgb="FF000000"/></top><bottom style="thin"><color rgb="FF000000"/></bottom><diagonal/></border></borders>' +
    '<cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="53">' +
    [
      [0, 0, 0, 0, ''],                                                     // normal
      [0, 1, 0, 0, ''],                                                     // titulo
      [0, 2, 0, 0, ''],                                                     // sub
      [0, 3, 2, 0, '<alignment horizontal="center" vertical="center" wrapText="1"/>'],   // cab
      [0, 0, 0, 1, '<alignment vertical="center"/>'],                       // txt
      [164, 0, 0, 1, '<alignment vertical="center"/>'],                     // qtd
      [165, 0, 0, 1, '<alignment vertical="center"/>'],                     // rs
      [0, 0, 0, 1, '<alignment horizontal="center" vertical="center"/>'],   // centro
      [0, 5, 3, 0, ''],                                                     // grupo
      [0, 4, 4, 2, ''],                                                     // totTxt
      [165, 4, 4, 2, ''],                                                   // totRs
      [166, 0, 0, 1, '<alignment vertical="center"/>'],                     // pct
      [0, 4, 5, 3, '<alignment horizontal="center" vertical="center"/>'],   // sCab
      [0, 0, 0, 3, '<alignment vertical="center" wrapText="1"/>'],          // sTxt
      [0, 0, 0, 3, '<alignment horizontal="center" vertical="center"/>'],   // sCentro
      [167, 0, 0, 3, '<alignment vertical="center"/>'],                     // sQtd
      [0, 6, 0, 0, ''],                                                     // sTitulo
      [0, 0, 4, 2, ''],                                                     // tot
      [165, 4, 0, 1, '<alignment vertical="center"/>'],                     // rsB
      [164, 4, 0, 1, '<alignment vertical="center"/>'],                     // qtdB
      [168, 0, 0, 1, '<alignment horizontal="center" vertical="center"/>'], // ordinal
      [164, 4, 4, 2, ''],                                                   // totQtd
      [0, 0, 0, 1, '<alignment vertical="center" wrapText="1"/>'],          // txtQ: texto que quebra a linha (nomes longos)
      [0, 4, 0, 0, '<alignment vertical="top"/>'],                          // n1: título do relatório (v317)
      [0, 0, 0, 0, '<alignment horizontal="left" vertical="top" wrapText="1" indent="1"/>'],  // i1: item
      [0, 0, 0, 0, '<alignment horizontal="left" vertical="top" wrapText="1" indent="4"/>'],  // i2: subitem
      [0, 4, 6, 4, '<alignment horizontal="center" vertical="center" wrapText="1"/>'],   // cz: título cinza do quadro (v319)
      [0, 4, 7, 4, '<alignment horizontal="center" vertical="center" wrapText="1"/>'],   // czC: cabeçalho cinza claro
      [0, 4, 7, 4, '<alignment horizontal="left" vertical="center" wrapText="1"/>'],     // czR: rótulo da linha
      [0, 3, 8, 4, '<alignment horizontal="center" vertical="center" wrapText="1"/>'],   // az: faixa azul (v320)
      [0, 4, 0, 4, '<alignment horizontal="center" vertical="center" wrapText="1"/>'],   // bc: cabeçalho em negrito, sem fundo
      [0, 0, 0, 4, '<alignment horizontal="center" vertical="center" wrapText="1"/>'],   // b: corpo centrado
      [0, 0, 0, 4, '<alignment horizontal="left" vertical="center" wrapText="1"/>'],     // bT: corpo à esquerda
      [169, 0, 0, 4, '<alignment vertical="center"/>'],                                  // bRs (zero sai R$ 0,00, como nos produtos)
      [169, 4, 0, 4, '<alignment vertical="center"/>'],                                  // bRsB
      [0, 4, 9, 4, '<alignment horizontal="center" vertical="center" wrapText="1"/>'],   // czE: cabeçalho #E7E6E6
      [2, 0, 0, 4, '<alignment horizontal="center" vertical="center"/>'],                // bN2: 0,00
      [2, 4, 7, 4, '<alignment horizontal="center" vertical="center"/>'],                // bN2B: 0,00 em negrito no cinza
      [166, 0, 0, 4, '<alignment horizontal="center" vertical="center"/>'],              // bPct
      [169, 4, 7, 4, '<alignment vertical="center"/>'],                                  // czRs: R$ em negrito no cinza (total)
      [0, 4, 0, 0, '<alignment horizontal="center" vertical="center"/>'],                // n1c: negrito centrado, sem borda (cabeçalho do DNIT)
      [0, 7, 0, 4, '<alignment horizontal="center" vertical="center" wrapText="1"/>'],   // vAz
      [0, 8, 0, 4, '<alignment horizontal="center" vertical="center" wrapText="1"/>'],   // vOu
      [0, 9, 0, 4, '<alignment horizontal="center" vertical="center" wrapText="1"/>'],   // vVm
      [0, 10, 0, 4, '<alignment horizontal="center" vertical="center" wrapText="1"/>'],   // vVd
      [0, 11, 0, 4, '<alignment horizontal="center" vertical="center" wrapText="1"/>'],   // vMa
      [0, 12, 0, 4, '<alignment horizontal="center" vertical="center" wrapText="1"/>'],   // vAm
      [0, 4, 10, 4, '<alignment horizontal="center" vertical="center" wrapText="1"/>'],   // czA
      [0, 4, 10, 4, '<alignment horizontal="left" vertical="center" wrapText="1"/>'],   // czAL
      [0, 7, 10, 4, '<alignment horizontal="center" vertical="center" wrapText="1"/>'],   // mAz
      [0, 8, 10, 4, '<alignment horizontal="center" vertical="center" wrapText="1"/>'],   // mOu
      [0, 9, 10, 4, '<alignment horizontal="center" vertical="center" wrapText="1"/>'],   // mVm
      [0, 4, 0, 4, '<alignment horizontal="left" vertical="center" wrapText="1"/>']      // bL: rótulo em negrito à esquerda
    ].map(function (x) {
      return '<xf numFmtId="' + x[0] + '" fontId="' + x[1] + '" fillId="' + x[2] + '" borderId="' + x[3] + '" xfId="0"' +
        (x[0] ? ' applyNumberFormat="1"' : '') + (x[1] ? ' applyFont="1"' : '') + (x[2] ? ' applyFill="1"' : '') + (x[3] ? ' applyBorder="1"' : '') +
        (x[4] ? ' applyAlignment="1">' + x[4] + '</xf>' : '/>');
    }).join('') + '</cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>';

  function xml(s) {
    return String(s).replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }
  function col(i) { var s = ''; i++; while (i > 0) { var r = (i - 1) % 26; s = String.fromCharCode(65 + r) + s; i = Math.floor((i - 1) / 26); } return s; }
  function nomeAba(n) { return String(n || 'Planilha').replace(/[\[\]:*?\/\\]/g, ' ').replace(/^'+|'+$/g, '').slice(0, 31) || 'Planilha'; }

  function celula(ref, c) {
    if (c == null || c === '') return '';
    var o = typeof c === 'object' ? c : { v: c }, s = o.e ? ' s="' + o.e + '"' : '', v = o.v;
    if (o.f) {
      var num = typeof v === 'number' && isFinite(v);
      return '<c r="' + ref + '"' + s + (num ? '' : ' t="str"') + '><f>' + xml(o.f) + '</f>' + (v == null ? '' : '<v>' + xml(num ? v : String(v)) + '</v>') + '</c>';
    }
    if (v == null || v === '') return o.e ? '<c r="' + ref + '"' + s + '/>' : '';
    if (typeof v === 'number') return isFinite(v) ? '<c r="' + ref + '"' + s + '><v>' + v + '</v></c>' : '';
    return '<c r="' + ref + '"' + s + ' t="inlineStr"><is><t xml:space="preserve">' + xml(v) + '</t></is></c>';
  }
  function folha(a) {
    var h = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">' +
      '<sheetPr><pageSetUpPr fitToPage="1"/></sheetPr><sheetViews><sheetView workbookViewId="0" showGridLines="0"' + (a.ativa ? ' tabSelected="1"' : '') + '>';
    if (a.congelar) {
      var m = /^([A-Z]+)(\d+)$/.exec(a.congelar), cx = 0;
      for (var i = 0; i < m[1].length; i++) cx = cx * 26 + m[1].charCodeAt(i) - 64;
      var xs = cx - 1, ys = Number(m[2]) - 1, pane = xs && ys ? 'bottomRight' : ys ? 'bottomLeft' : 'topRight';
      h += '<pane' + (xs ? ' xSplit="' + xs + '"' : '') + (ys ? ' ySplit="' + ys + '"' : '') + ' topLeftCell="' + a.congelar + '" activePane="' + pane + '" state="frozen"/>';
    }
    h += '</sheetView></sheetViews><sheetFormatPr defaultRowHeight="13.2"/>';
    if (a.cols && a.cols.length) h += '<cols>' + a.cols.map(function (w, i) { return '<col min="' + (i + 1) + '" max="' + (i + 1) + '" width="' + w + '" customWidth="1"/>'; }).join('') + '</cols>';
    h += '<sheetData>' + a.linhas.map(function (l, r) {
      var cs = (l || []).map(function (c, j) { return celula(col(j) + (r + 1), c); }).join('');
      return cs ? '<row r="' + (r + 1) + '">' + cs + '</row>' : '';
    }).join('') + '</sheetData>';
    if (a.filtro) h += '<autoFilter ref="' + a.filtro + '"/>';
    if (a.mesclar && a.mesclar.length) h += '<mergeCells count="' + a.mesclar.length + '">' + a.mesclar.map(function (x) { return '<mergeCell ref="' + x + '"/>'; }).join('') + '</mergeCells>';
    return h + '<pageMargins left="0.5" right="0.5" top="0.6" bottom="0.6" header="0.3" footer="0.3"/><pageSetup paperSize="9" orientation="' + (a.paisagem ? 'landscape' : 'portrait') + '" fitToWidth="1" fitToHeight="0"/>' +
      (temGrafico(a) ? '<drawing r:id="rId1"/>' : '') + '</worksheet>';
  }

  // ---- v319a: gráfico de linhas nativo (desenho + gráfico em DrawingML, com o cache dos valores para aparecer sem recalcular)
  var NS_C = 'http://schemas.openxmlformats.org/drawingml/2006/chart', NS_A = 'http://schemas.openxmlformats.org/drawingml/2006/main',
    NS_R = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships';
  function temGrafico(a) { return !!(a.graficos && a.graficos.length); }
  function colNum(s) { var n = 0; for (var i = 0; i < s.length; i++) n = n * 26 + s.charCodeAt(i) - 64; return n - 1; }
  function faixa(ref) {   // 'A6:A44' -> { c1, l1, c2, l2 } (base 0)
    var m = /^\$?([A-Z]+)\$?(\d+)(?::\$?([A-Z]+)\$?(\d+))?$/.exec(String(ref).toUpperCase().replace(/\s/g, ''));
    if (!m) throw new Error('Planilha: referência inválida no gráfico: ' + ref);
    var c1 = colNum(m[1]), l1 = Number(m[2]) - 1, c2 = m[3] ? colNum(m[3]) : c1, l2 = m[4] ? Number(m[4]) - 1 : l1;
    return { c1: Math.min(c1, c2), l1: Math.min(l1, l2), c2: Math.max(c1, c2), l2: Math.max(l1, l2) };
  }
  function formula(a, ref) {
    var f = faixa(ref), p1 = '$' + col(f.c1) + '$' + (f.l1 + 1), p2 = '$' + col(f.c2) + '$' + (f.l2 + 1);
    return '\'' + a.nome.replace(/'/g, "''") + '\'!' + p1 + (p1 === p2 ? '' : ':' + p2);
  }
  function valores(a, ref) {   // valores já calculados (o v de cada célula), linha a linha
    var f = faixa(ref), out = [];
    for (var r = f.l1; r <= f.l2; r++) for (var c = f.c1; c <= f.c2; c++) {
      var x = (a.linhas[r] || [])[c];
      out.push(x != null && typeof x === 'object' ? x.v : x);
    }
    return out;
  }
  function num(v) { return typeof v === 'number' && isFinite(v); }
  function cache(vs, numerico) {
    var pts = vs.map(function (v, i) {
      if (numerico ? !num(v) : (v == null || v === '')) return '';
      return '<c:pt idx="' + i + '"><c:v>' + xml(numerico ? v : String(v)) + '</c:v></c:pt>';
    }).join('');
    return numerico ? '<c:numCache><c:formatCode>General</c:formatCode><c:ptCount val="' + vs.length + '"/>' + pts + '</c:numCache>'
      : '<c:strCache><c:ptCount val="' + vs.length + '"/>' + pts + '</c:strCache>';
  }
  function fmtEixo(s) { return String(s).replace(/^R\$/, '"R$"'); }   // 'R$ #,##0' vira '"R$" #,##0' (código de formato do Excel)
  function rich(txt, sz) {
    return '<c:tx><c:rich><a:bodyPr/><a:lstStyle/><a:p><a:pPr><a:defRPr sz="' + sz + '" b="1"/></a:pPr><a:r><a:rPr lang="pt-BR" sz="' + sz + '" b="1"/><a:t>' + xml(txt) + '</a:t></a:r></a:p></c:rich></c:tx>';
  }
  function grafico(a, g) {
    var cats = g.categorias ? valores(a, g.categorias) : null,
      catNum = cats && cats.length && cats.every(function (v) { return num(v) || v == null || v === ''; }) && cats.some(num);
    var ser = (g.series || []).map(function (s, i) {
      var cor = s.cor ? String(s.cor).replace(/^#/, '').toUpperCase() : '';
      return '<c:ser><c:idx val="' + i + '"/><c:order val="' + i + '"/><c:tx><c:v>' + xml(s.nome == null ? 'Série ' + (i + 1) : s.nome) + '</c:v></c:tx>' +
        '<c:spPr><a:ln w="' + Math.round((s.espessura || 2.25) * 12700) + '" cap="rnd">' + (cor ? '<a:solidFill><a:srgbClr val="' + cor + '"/></a:solidFill>' : '') +
        (s.tracejado ? '<a:prstDash val="dash"/>' : '') + '<a:round/></a:ln></c:spPr><c:marker><c:symbol val="none"/></c:marker>' +
        (cats ? '<c:cat>' + (catNum ? '<c:numRef><c:f>' + xml(formula(a, g.categorias)) + '</c:f>' + cache(cats, true) + '</c:numRef>'
          : '<c:strRef><c:f>' + xml(formula(a, g.categorias)) + '</c:f>' + cache(cats, false) + '</c:strRef>') + '</c:cat>' : '') +
        '<c:val><c:numRef><c:f>' + xml(formula(a, s.ref)) + '</c:f>' + cache(valores(a, s.ref), true) + '</c:numRef></c:val><c:smooth val="0"/></c:ser>';
    }).join('');
    var eixo = '<c:scaling><c:orientation val="minMax"/></c:scaling><c:delete val="0"/>', tick = '<c:majorTickMark val="out"/><c:minorTickMark val="none"/><c:tickLblPos val="nextTo"/>',
      linhaEixo = '<c:spPr><a:ln w="9525"><a:solidFill><a:srgbClr val="BFC6CC"/></a:solidFill></a:ln></c:spPr>';
    return '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><c:chartSpace xmlns:c="' + NS_C + '" xmlns:a="' + NS_A + '" xmlns:r="' + NS_R + '">' +
      '<c:date1904 val="0"/><c:lang val="pt-BR"/><c:roundedCorners val="0"/><c:chart>' +
      (g.titulo ? '<c:title>' + rich(g.titulo, 1200) + '<c:overlay val="0"/></c:title><c:autoTitleDeleted val="0"/>' : '<c:autoTitleDeleted val="1"/>') +
      '<c:plotArea><c:layout/><c:lineChart><c:grouping val="standard"/><c:varyColors val="0"/>' + ser +
      '<c:marker val="1"/><c:axId val="510001"/><c:axId val="510002"/></c:lineChart>' +
      '<c:catAx><c:axId val="510001"/>' + eixo + '<c:axPos val="b"/><c:numFmt formatCode="General" sourceLinked="1"/>' + tick + linhaEixo +
      '<c:crossAx val="510002"/><c:crosses val="autoZero"/><c:auto val="1"/><c:lblAlgn val="ctr"/><c:lblOffset val="100"/><c:noMultiLvlLbl val="0"/></c:catAx>' +
      '<c:valAx><c:axId val="510002"/>' + eixo + '<c:axPos val="l"/><c:majorGridlines><c:spPr><a:ln w="6350"><a:solidFill><a:srgbClr val="E3E7EA"/></a:solidFill></a:ln></c:spPr></c:majorGridlines>' +
      '<c:numFmt formatCode="' + xml(g.eixoY ? fmtEixo(g.eixoY) : 'General') + '" sourceLinked="' + (g.eixoY ? 0 : 1) + '"/>' + tick + linhaEixo +
      '<c:crossAx val="510001"/><c:crosses val="autoZero"/><c:crossBetween val="between"/></c:valAx></c:plotArea>' +
      '<c:legend><c:legendPos val="b"/><c:overlay val="0"/></c:legend><c:plotVisOnly val="1"/><c:dispBlanksAs val="gap"/></c:chart>' +
      '<c:txPr><a:bodyPr/><a:lstStyle/><a:p><a:pPr><a:defRPr sz="900"><a:latin typeface="Arial"/><a:cs typeface="Arial"/></a:defRPr></a:pPr><a:endParaRPr lang="pt-BR"/></a:p></c:txPr></c:chartSpace>';
  }
  function desenho(a, n0) {   // n0: número do primeiro gráfico desta aba (os números seguem por todo o arquivo)
    var pos = function (p) { return '<xdr:col>' + (p.col | 0) + '</xdr:col><xdr:colOff>0</xdr:colOff><xdr:row>' + (p.lin | 0) + '</xdr:row><xdr:rowOff>0</xdr:rowOff>'; };
    return '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><xdr:wsDr xmlns:xdr="http://schemas.openxmlformats.org/drawingml/2006/spreadsheetDrawing" xmlns:a="' + NS_A + '">' +
      a.graficos.map(function (g, k) {
        var de = g.de || { col: (a.cols ? a.cols.length : 6) + 1, lin: 1 }, ate = g.ate || { col: de.col + 10, lin: de.lin + 20 };
        return '<xdr:twoCellAnchor editAs="oneCell"><xdr:from>' + pos(de) + '</xdr:from><xdr:to>' + pos(ate) + '</xdr:to>' +
          '<xdr:graphicFrame macro=""><xdr:nvGraphicFramePr><xdr:cNvPr id="' + (k + 2) + '" name="' + xml('Gráfico ' + (n0 + k)) + '"/><xdr:cNvGraphicFramePr/></xdr:nvGraphicFramePr>' +
          '<xdr:xfrm><a:off x="0" y="0"/><a:ext cx="0" cy="0"/></xdr:xfrm><a:graphic><a:graphicData uri="' + NS_C + '">' +
          '<c:chart xmlns:c="' + NS_C + '" xmlns:r="' + NS_R + '" r:id="rId' + (k + 1) + '"/></a:graphicData></a:graphic></xdr:graphicFrame><xdr:clientData/></xdr:twoCellAnchor>';
      }).join('') + '</xdr:wsDr>';
  }
  function rels(lista) {   // [[tipo, alvo]] -> .rels com rId1, rId2...
    return '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">' +
      lista.map(function (x, i) { return '<Relationship Id="rId' + (i + 1) + '" Type="' + NS_R + '/' + x[0] + '" Target="' + x[1] + '"/>'; }).join('') + '</Relationships>';
  }

  var CRC_T = null;
  function crc32(u8) {
    if (!CRC_T) {
      CRC_T = new Uint32Array(256);
      for (var n = 0; n < 256; n++) { var c = n; for (var k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; CRC_T[n] = c >>> 0; }
    }
    var r = 0xFFFFFFFF;
    for (var i = 0; i < u8.length; i++) r = CRC_T[(r ^ u8[i]) & 0xFF] ^ (r >>> 8);
    return (r ^ 0xFFFFFFFF) >>> 0;
  }
  function zip(arqs, tipo) {   // [[nome, texto ou Uint8Array]] -> Blob, sem compressão (v299: binário e o tipo, para o .zip dos documentos)
    var enc = new TextEncoder(), parts = [], central = [], off = 0, d = new Date();
    var time = (d.getHours() << 11) | (d.getMinutes() << 5) | (d.getSeconds() >> 1);
    var day = ((Math.max(1980, d.getFullYear()) - 1980) << 9) | ((d.getMonth() + 1) << 5) | d.getDate();
    arqs.forEach(function (a) {
      var nm = enc.encode(a[0]), buf = a[1] instanceof Uint8Array ? a[1] : enc.encode(a[1]), crc = crc32(buf), lh = new DataView(new ArrayBuffer(30)), ch = new DataView(new ArrayBuffer(46));
      lh.setUint32(0, 0x04034b50, true); lh.setUint16(4, 20, true); lh.setUint16(6, 0x0800, true); lh.setUint16(10, time, true); lh.setUint16(12, day, true);
      lh.setUint32(14, crc, true); lh.setUint32(18, buf.length, true); lh.setUint32(22, buf.length, true); lh.setUint16(26, nm.length, true);
      parts.push(lh.buffer, nm, buf);
      ch.setUint32(0, 0x02014b50, true); ch.setUint16(4, 20, true); ch.setUint16(6, 20, true); ch.setUint16(8, 0x0800, true); ch.setUint16(12, time, true); ch.setUint16(14, day, true);
      ch.setUint32(16, crc, true); ch.setUint32(20, buf.length, true); ch.setUint32(24, buf.length, true); ch.setUint16(28, nm.length, true); ch.setUint32(42, off, true);
      central.push(ch.buffer, nm);
      off += 30 + nm.length + buf.length;
    });
    var cd = central.reduce(function (s, x) { return s + x.byteLength; }, 0), end = new DataView(new ArrayBuffer(22));
    end.setUint32(0, 0x06054b50, true); end.setUint16(8, arqs.length, true); end.setUint16(10, arqs.length, true); end.setUint32(12, cd, true); end.setUint32(16, off, true);
    return new Blob(parts.concat(central, [end.buffer]), { type: tipo || 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
  }

  // nomes finais das abas: sem caractere proibido, até 31 letras e sem repetir (pode ser chamado antes, para fazer links)
  function nomes(abas) {
    var usados = {};
    abas.forEach(function (a, i) {
      var n = nomeAba(a.nome), b = n, k = 2;
      while (usados[n.toLowerCase()]) n = b.slice(0, 28) + ' ' + k++;
      usados[n.toLowerCase()] = 1; a.nome = n; a.ativa = i === 0;
    });
    return abas;
  }
  // link para outra aba (fórmula HYPERLINK, com o texto já calculado)
  function link(aba, txt) {
    var t = txt == null ? aba : txt;
    return { f: 'HYPERLINK("#\'' + String(aba).replace(/'/g, "''") + '\'!A1","' + String(t).replace(/"/g, '""') + '")', v: String(t) };
  }
  function xlsx(abas) {
    nomes(abas);
    var extra = [], tipos = '', nd = 0, ng = 0;   // v319a: desenhos e gráficos (só aparecem quando alguma aba tem graficos)
    abas.forEach(function (a, i) {
      if (!temGrafico(a)) return;
      nd++;
      var n0 = ng + 1;
      extra.push(['xl/worksheets/_rels/sheet' + (i + 1) + '.xml.rels', rels([['drawing', '../drawings/drawing' + nd + '.xml']])],
        ['xl/drawings/drawing' + nd + '.xml', desenho(a, n0)],
        ['xl/drawings/_rels/drawing' + nd + '.xml.rels', rels(a.graficos.map(function (g, k) { return ['chart', '../charts/chart' + (n0 + k) + '.xml']; }))]);
      tipos += '<Override PartName="/xl/drawings/drawing' + nd + '.xml" ContentType="application/vnd.openxmlformats-officedocument.drawing+xml"/>';
      a.graficos.forEach(function (g) {
        ng++;
        extra.push(['xl/charts/chart' + ng + '.xml', grafico(a, g)]);
        tipos += '<Override PartName="/xl/charts/chart' + ng + '.xml" ContentType="application/vnd.openxmlformats-officedocument.drawingml.chart+xml"/>';
      });
    });
    var arqs = [
      ['[Content_Types].xml', '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">' +
        '<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/>' +
        '<Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>' +
        '<Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>' +
        abas.map(function (a, i) { return '<Override PartName="/xl/worksheets/sheet' + (i + 1) + '.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>'; }).join('') + tipos + '</Types>'],
      ['_rels/.rels', '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">' +
        '<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>'],
      ['xl/workbook.xml', '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">' +
        '<bookViews><workbookView activeTab="0"/></bookViews><sheets>' + abas.map(function (a, i) { return '<sheet name="' + xml(a.nome) + '" sheetId="' + (i + 1) + '" r:id="rId' + (i + 1) + '"/>'; }).join('') + '</sheets>' +
        (abas.some(function (a) { return a.filtro; }) ? '<definedNames>' + abas.map(function (a, i) {
          return a.filtro ? '<definedName name="_xlnm._FilterDatabase" localSheetId="' + i + '" hidden="1">\'' + xml(a.nome.replace(/'/g, "''")) + '\'!' + a.filtro.replace(/([A-Z]+)(\d+)/g, '$$$1$$$2') + '</definedName>' : '';
        }).join('') + '</definedNames>' : '') +
        '<calcPr calcId="191029" fullCalcOnLoad="1"/></workbook>'],
      ['xl/_rels/workbook.xml.rels', '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">' +
        abas.map(function (a, i) { return '<Relationship Id="rId' + (i + 1) + '" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet' + (i + 1) + '.xml"/>'; }).join('') +
        '<Relationship Id="rId' + (abas.length + 1) + '" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>'],
      ['xl/styles.xml', STYLES]
    ];
    abas.forEach(function (a, i) { arqs.push(['xl/worksheets/sheet' + (i + 1) + '.xml', folha(a)]); });
    return zip(arqs.concat(extra));
  }

  window.Planilha = { xlsx: xlsx, E: E, col: col, nomeAba: nomeAba, nomes: nomes, link: link, zip: function (arqs) { return zip(arqs, 'application/zip'); } };
})();
