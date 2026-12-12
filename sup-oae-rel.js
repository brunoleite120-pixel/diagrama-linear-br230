/* v379 (Sup 47 e Sup 49, etapa 4): o relatório de inspeção da OAE na Norma DNIT 010/2024, escrito do zero pelo site no modelo do que a
   equipe envia (relatório do Arataú de 01/12/2026, gerado pelo gerador_05_norma2024 da equipe e limpo no padrão de 23/11/2026):
     capa, sumário, 1 Introdução, 2 Objetivos, 3 Relação de OAEs, 4 Identificação, Anexo A (paisagem), Anexo B (paisagem),
     5 Relatório fotográfico, 6 Resultados e 7 Avaliação técnica; cabeçalho com as marcas do DNIT e do consórcio, rodapé
     "CONSÓRCIO MAGNA-ENECON | UL ALTAMIRA/PA | Página X de Y"; tabelas em cinza (D9D9D9, faixas BFBFBF), texto em preto.
   O que a Sup 47 acrescenta: no começo do relatório fotográfico, o croqui com todas as fotos numeradas (uma figura por vista) e a
   lista "Fig. · Onde · O que mostra"; embaixo de cada foto, um croqui pequeno com o lugar dela e o "Local".
   Também a ficha dos Anexos A e B em Excel (as mesmas abas da ficha da equipe, mais o local de cada foto no croqui).
   Tudo o que vem da tela chega pronto em R (sup-oaes.js): textos, a lista das OAEs, as imagens já em PNG/JPEG com o tamanho.
   SupOaeRel.word(R) -> Promise<{ blob, avisos: [] }>; SupOaeRel.excel(R) -> Blob (precisa de planilha.js). */
(function (raiz) {
  'use strict';
  var NOTA = { 1: 'Crítica', 2: 'Ruim', 3: 'Regular', 4: 'Boa', 5: 'Excelente' };
  var MESES = ['JANEIRO', 'FEVEREIRO', 'MARÇO', 'ABRIL', 'MAIO', 'JUNHO', 'JULHO', 'AGOSTO', 'SETEMBRO', 'OUTUBRO', 'NOVEMBRO', 'DEZEMBRO'];
  var CINZA = 'D9D9D9', FAIXA = 'BFBFBF', BORDA = '808080', TX2 = '595959';
  var RODAPE = 'CONSÓRCIO MAGNA-ENECON  |  UL ALTAMIRA/PA';
  var CM = 567, EMU_CM = 360000;   // 1 cm em twips e em EMU
  // A4 com as margens do relatório da equipe (2 cm dos lados, 1,6 cm em cima e embaixo, cabeçalho e rodapé a 0,8 cm)
  var PG = { w: 11906, h: 16838, top: 907, lado: 1134, hf: 454 };
  // o padrão de texto da equipe (23/11/2026): o relatório não fala de revisão interna, de fiscal, de validação nem compara com a nota anterior
  var FORA = /Philipe|revis[ãa]o|valida[çc]|Pendência|fiscal(?!iza)|a confirmar|nota anterior|ficha anterior|conservador|propôs/i;

  function esc(s) { return String(s == null ? '' : s).replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F￾￿]/g, '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
  function nBr(v, d) { var n = Number(v); if (v === null || v === undefined || v === '' || !isFinite(n)) return ''; return n.toLocaleString('pt-BR', { minimumFractionDigits: d == null ? 2 : d, maximumFractionDigits: d == null ? 2 : d }); }
  function lista(v) { return Array.isArray(v) ? v.filter(function (t) { return String(t || '').trim(); }) : String(v || '').trim() ? [String(v)] : []; }
  function notaTxt(n) { n = Number(n); return n >= 1 && n <= 5 ? n + ' - ' + NOTA[n] : ''; }
  function notaDe(t) { var m = /^\s*([1-5])/.exec(String(t == null ? '' : t)); return m ? Number(m[1]) : null; }
  function temN(v) { return v !== null && v !== undefined && String(v).trim() !== '' && isFinite(Number(v)); }

  // ---------------------------------------------------------------- peças do Word
  function rpr(o) {
    o = o || {};
    return '<w:rPr><w:rFonts w:ascii="Arial" w:hAnsi="Arial" w:eastAsia="Arial" w:cs="Arial"/>' + (o.b ? '<w:b/><w:bCs/>' : '') + (o.i ? '<w:i/><w:iCs/>' : '') +
      (o.cor ? '<w:color w:val="' + o.cor + '"/>' : '') + '<w:sz w:val="' + Math.round((o.sz || 10.5) * 2) + '"/><w:szCs w:val="' + Math.round((o.sz || 10.5) * 2) + '"/></w:rPr>';
  }
  function run(t, o) {
    var rp = rpr(o);
    return String(t == null ? '' : t).replace(/\r\n?/g, '\n').replace(/\t/g, ' ').split('\n').map(function (l, i) { return '<w:r>' + rp + (i ? '<w:br/>' : '') + '<w:t xml:space="preserve">' + esc(l) + '</w:t></w:r>'; }).join('');
  }
  var AL = { j: 'both', e: 'left', c: 'center', d: 'right' };
  // parágrafo: o = { al: 'j'|'e'|'c'|'d', antes, depois (pt), keep, quebra (página antes), sz, b, i, cor, sect (sectPr no fim) }
  function par(t, o) {
    o = o || {};
    var ppr = '<w:pPr>' + (o.keep ? '<w:keepNext/>' : '') + (o.quebra ? '<w:pageBreakBefore/>' : '') +
      '<w:spacing w:before="' + Math.round((o.antes || 0) * 20) + '" w:after="' + Math.round((o.depois == null ? 6 : o.depois) * 20) + '" w:line="276" w:lineRule="auto"/>' +
      '<w:jc w:val="' + AL[o.al || 'j'] + '"/>' + (o.sect || '') + '</w:pPr>';
    return '<w:p>' + ppr + (o.runs != null ? o.runs : t ? run(t, o) : '') + '</w:p>';
  }
  function titulo(t, sz, o) { return par(t, Object.assign({ sz: sz || 12, b: true, al: 'e', antes: 10, depois: 6, keep: true }, o || {})); }
  function quebraPag() { return '<w:p><w:r><w:br w:type="page"/></w:r></w:p>'; }
  function sect(paisagem) {
    return '<w:sectPr><w:headerReference w:type="default" r:id="rIdH"/><w:footerReference w:type="default" r:id="rIdF"/>' +
      (paisagem ? '<w:pgSz w:w="' + PG.h + '" w:h="' + PG.w + '" w:orient="landscape"/>' : '<w:pgSz w:w="' + PG.w + '" w:h="' + PG.h + '"/>') +
      '<w:pgMar w:top="' + PG.top + '" w:right="' + PG.lado + '" w:bottom="' + PG.top + '" w:left="' + PG.lado + '" w:header="' + PG.hf + '" w:footer="' + PG.hf + '" w:gutter="0"/><w:cols w:space="720"/></w:sectPr>';
  }
  // tabela: larg em cm; linhas = [[célula, ...]]; célula = texto ou { t, b, fill, al, sz, span, runs }; o = { cab: 1ª linha repete, sz, semBorda, al }
  function tabela(larg, linhas, o) {
    o = o || {};
    var bd = o.semBorda ? ['top', 'left', 'bottom', 'right', 'insideH', 'insideV'].map(function (e) { return '<w:' + e + ' w:val="nil"/>'; }).join('')
      : ['top', 'left', 'bottom', 'right', 'insideH', 'insideV'].map(function (e) { return '<w:' + e + ' w:val="single" w:sz="4" w:space="0" w:color="' + BORDA + '"/>'; }).join('');
    var tw = larg.map(function (c) { return Math.round(c * CM); }), tot = tw.reduce(function (a, b) { return a + b; }, 0);
    var x = '<w:tbl><w:tblPr><w:tblW w:w="' + tot + '" w:type="dxa"/><w:jc w:val="center"/><w:tblBorders>' + bd + '</w:tblBorders><w:tblLayout w:type="fixed"/>' +
      '<w:tblCellMar><w:left w:w="70" w:type="dxa"/><w:right w:w="70" w:type="dxa"/></w:tblCellMar></w:tblPr><w:tblGrid>' + tw.map(function (w) { return '<w:gridCol w:w="' + w + '"/>'; }).join('') + '</w:tblGrid>';
    linhas.forEach(function (l, li) {
      x += '<w:tr><w:trPr><w:cantSplit/>' + (o.cab && li === 0 ? '<w:tblHeader/>' : '') + '</w:trPr>';
      var col = 0;
      l.forEach(function (c) {
        if (c == null || typeof c !== 'object') c = { t: c };
        var span = c.span || 1, w = tw.slice(col, col + span).reduce(function (a, b) { return a + b; }, 0); col += span;
        var al = c.al || o.al || (String(c.t == null ? '' : c.t).length > 18 ? 'e' : 'c');
        x += '<w:tc><w:tcPr><w:tcW w:w="' + w + '" w:type="dxa"/>' + (span > 1 ? '<w:gridSpan w:val="' + span + '"/>' : '') + (c.fill ? '<w:shd w:val="clear" w:color="auto" w:fill="' + c.fill + '"/>' : '') +
          '<w:vAlign w:val="' + (c.va || 'center') + '"/></w:tcPr>' +
          (c.pars || ('<w:p><w:pPr><w:spacing w:before="20" w:after="20"/><w:jc w:val="' + AL[al] + '"/></w:pPr>' + (c.runs != null ? c.runs : run(c.t, { sz: c.sz || o.sz || 8, b: c.b })) + '</w:p>')) + '</w:tc>';
      });
      x += '</w:tr>';
    });
    return x + '</w:tbl>';
  }
  function cabTab(cols) { return cols.map(function (t) { return { t: t, b: true, fill: CINZA, al: 'c' }; }); }

  // as imagens: cada uma vira word/media/imgN e uma relação rIdIn
  function Midia(base) { this.l = []; this.base = base || 100; }   // base: o começo dos números das figuras (o cabeçalho usa outros)
  Midia.prototype.poe = function (img, larg, alt, nome) {
    // img = { bytes, w, h, tipo: 'png'|'jpeg' }; larg/alt máximos em cm (o que vier primeiro)
    var k = this.l.length + 1, rid = 'rIdI' + k, ext = img.tipo === 'png' ? 'png' : 'jpeg';
    this.l.push({ rid: rid, arq: 'media/img' + k + '.' + (ext === 'png' ? 'png' : 'jpg'), bytes: img.bytes });
    var esc1 = Math.min(larg / img.w, (alt || 1e9) / img.h), cx = Math.round(img.w * esc1 * EMU_CM), cy = Math.round(img.h * esc1 * EMU_CM);
    return '<w:r><w:drawing><wp:inline distT="0" distB="0" distL="0" distR="0"><wp:extent cx="' + cx + '" cy="' + cy + '"/><wp:docPr id="' + (this.base + k) + '" name="' + esc(nome || 'Imagem ' + k) + '"/>' +
      '<wp:cNvGraphicFramePr><a:graphicFrameLocks noChangeAspect="1"/></wp:cNvGraphicFramePr><a:graphic><a:graphicData uri="http://schemas.openxmlformats.org/drawingml/2006/picture"><pic:pic>' +
      '<pic:nvPicPr><pic:cNvPr id="' + (this.base + k) + '" name="' + esc(nome || 'Imagem ' + k) + '"/><pic:cNvPicPr/></pic:nvPicPr><pic:blipFill><a:blip r:embed="' + rid + '"/><a:stretch><a:fillRect/></a:stretch></pic:blipFill>' +
      '<pic:spPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="' + cx + '" cy="' + cy + '"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></pic:spPr></pic:pic></a:graphicData></a:graphic></wp:inline></w:drawing></w:r>';
  };
  function b64(s) { var b = atob(s), u = new Uint8Array(b.length); for (var i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return u; }

  // ---------------------------------------------------------------- o relatório
  // R = { oae: { nome, km, sge, municipio, snv, versaoSnv, lat, lon }, data ('dd/mm/aaaa'), hoje (Date), s (a inspeção), cad (o cadastro),
  //       dimTxt, comp, larg, rel: [{ nome, sge, km, ext, larg, nota, atual }], campanha (texto), croquis: [{ titulo, img }],
  //       fotos: [{ n, legenda, km, local, img, mini }] }
  function word(R) {
    var L = raiz.SUP_OAE_LOGOS; if (!L) return Promise.reject(new Error('as marcas do relatório não carregaram (sup-oae-logos.js)'));
    var M = new Midia(), s = R.s || {}, cad = R.cad || {}, a = cad.anexoA || {}, o = R.oae || {}, avisos = [];
    var nome = o.nome || 'OAE', kmT = nBr(o.km), nf = R.nota != null ? Number(R.nota) : Number(s.nota_final) || notaDe((s.ficha || {}).nota), recs = lista(s.recomendacoes).filter(function (t) { return lista(s.avaliacao).indexOf(t) < 0; });
    var crit = R.teto ? 'os elementos com função estrutural receberam nota 5, e a nota final segue o critério descrito no item 3' : 'menor nota entre os elementos com função estrutural – Anexo C da Norma DNIT 010/2024-PRO';
    var b = [];
    // capa
    var hoje = R.hoje || new Date();
    b.push(par('', { depois: 40 }), par('', { al: 'c', depois: 30, runs: M.poe({ bytes: b64(L.magna.b64), w: L.magna.w, h: L.magna.h, tipo: 'png' }, 99, 3.2, 'Consórcio Magna-Enecon') }),
      par('RELATÓRIO DE INSPEÇÃO', { sz: 22, b: true, al: 'c', depois: 0 }), par('ROTINEIRA DE OAE', { sz: 22, b: true, al: 'c', depois: 6 }),
      par('Norma DNIT 010/2024 – PRO', { sz: 12, al: 'c', depois: 36, cor: TX2 }),
      par('Unidade Local de Altamira/PA', { sz: 12, al: 'd', depois: 2, cor: TX2 }), par(nome + ' – BR-230/PA – km ' + kmT, { sz: 12, al: 'd', depois: 2, cor: TX2 }),
      par('', { depois: 46 }),
      par('Empresa: Consórcio Magna-Enecon', { sz: 12, al: 'c', depois: 2 }), par('Contratante: DNIT – Superintendência Regional no Estado do Pará', { sz: 12, al: 'c', depois: 2 }),
      par('Contrato de Supervisão nº 02 00393/2022', { sz: 12, al: 'c', depois: 90 }),
      par('Altamira/PA', { sz: 12, al: 'c', depois: 2 }), par(MESES[hoje.getMonth()] + '/' + hoje.getFullYear(), { sz: 12, al: 'c', depois: 0 }));
    // sumário
    b.push(titulo('SUMÁRIO', 13, { quebra: true }));
    ['1 INTRODUÇÃO', '2 OBJETIVOS DA INSPEÇÃO', '3 RELAÇÃO DE OAEs', '4 IDENTIFICAÇÃO DA OAE', 'ANEXO A – FICHA DE INSPEÇÃO CADASTRAL', 'ANEXO B – FICHA DE INSPEÇÃO ROTINEIRA EXPEDITA',
      '5 RELATÓRIO FOTOGRÁFICO', '6 RESULTADOS DA INSPEÇÃO', '7 AVALIAÇÃO TÉCNICA'].concat(recs.length ? ['     7.1 Recomendações'] : []).forEach(function (t) { b.push(par(t, { al: 'e', depois: 4 })); });
    // 1 e 2
    b.push(titulo('1 INTRODUÇÃO'), par('O presente relatório apresenta a inspeção da ' + nome + ', na rodovia BR-230/PA, km ' + kmT + ', sob jurisdição da Unidade Local de Altamira/PA da Superintendência Regional do DNIT no Estado do Pará, elaborada pelo Consórcio Magna-Enecon no âmbito do Contrato de Supervisão nº 02 00393/2022, que tem por objeto a execução dos serviços técnicos especializados de supervisão e apoio à fiscalização das ações de manutenção e restauração rodoviária.'));
    b.push(titulo('2 OBJETIVOS DA INSPEÇÃO'), par('A inspeção foi conduzida considerando a Norma DNIT 010/2024 – PRO (Inspeções em pontes e viadutos – Procedimento), com registro das observações de campo no padrão do Anexo A (ficha cadastral) e do Anexo B (ficha de inspeção rotineira expedita), atribuição de nota técnica por elemento conforme o Anexo C da Norma DNIT 010/2024-PRO e enquadramento dos danos em estados de condição conforme o Anexo D da mesma Norma.'),
      par(s.texto_campo || ('A vistoria de campo foi realizada em ' + R.data + ' pela equipe técnica da Supervisora, com registro, por elemento, dos danos, quantidades e notas, medição do comprimento e da largura da OAE e registro fotográfico datado e georreferenciado. A inspeção foi visual: não foram verificadas as partes submersas ou enterradas das fundações, não foram realizados ensaios e não foi objeto desta inspeção a medição de vibrações ou deformações. Ocorrências observadas no registro fotográfico que demandam verificação complementar estão indicadas como “a verificar”.')));
    // 3 relação de OAEs
    b.push(titulo('3 RELAÇÃO DE OAEs'), par('OAEs da Unidade Local de Altamira/PA inspecionadas na campanha de ' + (R.campanha || String(hoje.getFullYear())) + '. A nota sugerida corresponde à menor nota entre os elementos com função estrutural (Anexo C da Norma DNIT 010/2024-PRO), adotando-se, de forma conservadora, nota máxima 4 – Boa quando todos os elementos estruturais receberam nota 5, em razão do caráter predominantemente visual da inspeção.', { sz: 9.5 }));
    var rl = [cabTab(['Item', 'OAE', 'Código SGE', 'km', 'Extensão (m)', 'Largura (m)', 'Nota sugerida'])];
    (R.rel || []).forEach(function (z, i) {
      rl.push([i + 1, { t: z.nome, al: 'e' }, z.sge || '', nBr(z.km), nBr(z.ext), nBr(z.larg), notaTxt(z.nota)].map(function (c) { var x = c && typeof c === 'object' ? c : { t: c }; if (z.atual) x.b = true; return x; }));
    });
    b.push(tabela([1.0, 6.6, 1.9, 1.5, 1.8, 1.7, 2.3], rl, { cab: true, sz: 7 }));
    // 4 identificação
    var idt = s.identificacao || {};
    b.push(titulo('4 IDENTIFICAÇÃO DA OAE'), par('Inspeção da ' + nome + ', realizada em ' + R.data + ' na BR-230/PA, km ' + kmT + ', com o objetivo de registrar o estado de conservação da OAE, identificar as manifestações existentes e estabelecer os encaminhamentos necessários à manutenção, à segurança dos usuários e ao acompanhamento da estrutura.'));
    var kv = function (k, v) { return [{ t: k, b: true, fill: CINZA, al: 'e' }, { t: v, al: 'e' }]; };
    var coord = temN(o.lat) && temN(o.lon) ? 'Latitude ' + Number(o.lat).toFixed(6) + '; longitude ' + Number(o.lon).toFixed(6) : 'Não informado';
    b.push(tabela([5.0, 12.0], [kv('Código SGE / município', (o.sge || '-') + ' / ' + (o.municipio ? o.municipio + '-PA' : '-')),
      kv('Rodovia / localização', 'BR-230/PA – km ' + kmT + (o.snv ? ' (SNV ' + o.snv + (o.versaoSnv ? ', versão ' + o.versaoSnv : '') + ')' : '')),
      kv('Dimensões', R.dimTxt || '-'), kv('Caracterização estrutural', idt.caracterizacao || '-'), kv('Elementos inspecionados', idt.elementos_inspecionados || '-'),
      kv('Coordenadas (cadastro)', coord), kv('Data da inspeção', R.data), kv('Nota técnica final sugerida', notaTxt(nf) || '-')], { sz: 9 }));
    // fim da 1ª seção (retrato); Anexo A em paisagem
    b.push(par('', { depois: 0, sect: sect(false) }));
    b.push(titulo('ANEXO A – FICHA DE INSPEÇÃO CADASTRAL'), par('NORMA DNIT 010/2024 – PRO · Anexo A (normativo) – Ficha de inspeção cadastral de pontes, viadutos ou passarelas', { sz: 8.5, cor: TX2, al: 'e' }),
      par('1. Identificação', { sz: 10, b: true, al: 'e', depois: 3, keep: true }));
    var r6 = function (v) { return v.map(function (t, i) { return i % 2 ? { t: t, al: 'e' } : { t: t, b: true, fill: CINZA, al: 'e' }; }); };
    var faixa = function (t) { return [{ t: t, b: true, fill: FAIXA, al: 'e', span: 6 }]; };
    b.push(tabela([3.4, 3.6, 3.4, 7.5, 3.4, 4.4], [faixa('DADOS BÁSICOS'), r6(['Código da Estrutura:', o.sge || '-', 'Nome:', nome, 'Data da Inspeção:', R.data]),
      r6(['Comprimento (m):', nBr(R.comp) || '-', 'Largura (m):', nBr(R.larg) || '-', 'Trem-Tipo / Ano de Construção:', 'Não informado']),
      faixa('LOCALIZAÇÃO'), r6(['UF:', 'PA', 'Local na via (km):', kmT, 'Cidade Próx.:', o.municipio || '-']), r6(['Rodovia:', 'BR-230', 'Código SNV:', o.snv || '-', 'Versão SNV:', o.versaoSnv || '-']),
      faixa('COORDENADAS GEOGRÁFICAS'), r6(['Latitude:', temN(o.lat) ? Number(o.lat).toFixed(6) : '-', 'Longitude:', temN(o.lon) ? Number(o.lon).toFixed(6) : '-', 'Altitude (m):', 'Não informado']),
      faixa('RESPONSÁVEIS / ADMINISTRAÇÃO'), r6(['Superintendência Regional:', 'SRE-PA', 'Projetista / Construtor:', 'Não informado', 'Administração DNIT?', 'Sim']),
      faixa('INSPEÇÃO'), r6(['Período (anos):', '2 (inspeção rotineira)', 'Equipamento:', 'Registro fotográfico datado/georreferenciado; medição de dimensões', 'Melhor época:', 'Estiagem (águas baixas)'])], { sz: 8 }));
    b.push(par('2. Características funcionais – caracterização dos tramos', { sz: 10, b: true, al: 'e', antes: 8, depois: 3, keep: true }));
    var trs = (cad.tramos || []).filter(function (t) { return t && (t.tramo || t.tipo_estrutura || t.extensao); });
    b.push(tabela([2.0, 9.0, 9.0, 5.7], [cabTab(['Tramo', 'Tipo de Estrutura', 'Sistema Construtivo', 'Extensão (m)'])].concat(trs.length ? trs.map(function (t) { return [t.tramo || '', t.tipo_estrutura || '', t.sistema_construtivo || '-', t.extensao || '-']; }) : [['-', 'Não informado no croqui', '-', '-']]), { cab: true, sz: 8 }));
    var dims = [['Nº de faixas', a.n_faixas], ['Largura da faixa (m)', a.largura_faixa], ['Acostamento D/E (m)', [a.acost_dir, a.acost_esq].filter(Boolean).join('/')],
      ['Calçada D/E (m)', [a.calcada_dir, a.calcada_esq].filter(Boolean).join('/')], ['Traçado', a.tracado], ['Tipo de região', a.tipo_regiao]].filter(function (x) { return x[1]; });
    if (dims.length) b.push(par(dims.map(function (x) { return x[0] + ': ' + x[1]; }).join('; '), { sz: 8.5, al: 'e', antes: 3 }));
    b.push(par('3. Elementos componentes', { sz: 10, b: true, al: 'e', antes: 8, depois: 3, keep: true }));
    var els = (cad.elementos || []).filter(function (e) { return e && e.familia; });
    b.push(tabela([9.0, 9.7, 7.0], [cabTab(['Família de Elementos', 'Detalhe', 'Elementos Individuais'])].concat(els.length ? els.map(function (e) { return [{ t: e.familia, al: 'e' }, { t: e.detalhe || '-', al: 'e' }, e.individuais || '-']; }) : [['Não informado', '-', '-']]), { cab: true, sz: 8 }));
    b.push(par('4. Aspectos especiais', { sz: 10, b: true, al: 'e', antes: 8, depois: 2, keep: true }));
    (lista(a.aspectos_especiais).length ? lista(a.aspectos_especiais) : ['Não identificados.']).forEach(function (t) { b.push(par('• ' + t, { sz: 9, al: 'e', depois: 1 })); });
    b.push(par('5. Deficiências funcionais', { sz: 10, b: true, al: 'e', antes: 6, depois: 2, keep: true }));
    (lista(a.deficiencias_funcionais).length ? lista(a.deficiencias_funcionais) : ['Não identificadas.']).forEach(function (t) { b.push(par('• ' + t, { sz: 9, al: 'e', depois: 1 })); });
    // Anexo B (mesma seção em paisagem, na página seguinte)
    b.push(titulo('ANEXO B – FICHA DE INSPEÇÃO ROTINEIRA EXPEDITA', 12, { quebra: true }), par('NORMA DNIT 010/2024 – PRO · Anexo B (normativo) – Ficha de inspeção rotineira expedita de pontes, viadutos ou passarelas', { sz: 8.5, cor: TX2, al: 'e' }),
      par('1. Dados básicos: ' + nome + ' – km ' + kmT + ' – BR-230/PA', { sz: 10, b: true, al: 'e', depois: 2 }), par('Data da inspeção: ' + R.data, { sz: 9, al: 'e', depois: 2 }));
    if (String(s.laudo || '').trim()) b.push(par('Observação: ' + s.laudo, { sz: 9 }));
    b.push(par('2. Nota técnica (Nº do Tramo: todos – notas atribuídas por família de elementos)', { sz: 10, b: true, al: 'e', antes: 4, depois: 3, keep: true }));
    var ns = (s.notas || []).filter(function (z) { return z && z.familia; });
    b.push(tabela([4.0, 10.5, 7.2, 4.0], [cabTab(['Região', 'Família de Elementos', 'Elemento Individual', 'Nota Técnica'])].concat(ns.map(function (z) { return [z.regiao || '', { t: z.familia, al: 'e' }, z.individuais || 'Todos', notaTxt(notaDe(z.nota)) || String(z.nota || '')]; })), { cab: true, sz: 8 }));
    b.push(par('Nota técnica final sugerida da OAE: ' + (notaTxt(nf) || '-') + ' (' + crit + ').', { sz: 9, b: true, al: 'e', antes: 4 }));
    b.push(par('3. Danos aos Elementos', { sz: 10, b: true, al: 'e', antes: 8, depois: 3, keep: true }));
    var ds = (s.danos || []).filter(function (z) { return z && (z.dano || z.familia); });
    if (ds.length) b.push(tabela([2.2, 3.8, 2.0, 4.6, 1.8, 5.2, 0.6, 0.6, 0.6, 1.6, 2.7], [cabTab(['Região', 'Família de Elementos', 'Elem. Indiv.', 'Dano', 'Quant.', 'Localização', 'X', 'Y', 'Z', 'Ext. Relativa', 'Estado de Condição'])]
      .concat(ds.map(function (z) { return [z.regiao || '', { t: z.familia || '', al: 'e' }, z.individuais || '', { t: z.dano || '', al: 'e' }, z.quant || '-', { t: z.localizacao || '', al: 'e' }, '-', '-', '-', z.ext_relativa || '-', z.ec || '']; })), { cab: true, sz: 7 }));
    else b.push(par('Nenhum dano registrado.', { sz: 9, al: 'e' }));
    b.push(par('Estado de condição (Anexo D da Norma DNIT 010/2024-PRO): 4 – Bom; 3 – Razoável; 2 – Ruim; 1 – Severo. “A verificar” = ocorrência a ser verificada na próxima vistoria.', { sz: 7.5, i: true, cor: TX2, al: 'e', antes: 2 }));
    b.push(par('4. Insuficiências estruturais', { sz: 10, b: true, al: 'e', antes: 8, depois: 3, keep: true }));
    var is = (s.insuf || []).filter(function (z) { return z && (z.insuficiencia || z.familia); });
    if (is.length) b.push(tabela([3.0, 6.0, 4.0, 7.0, 5.7], [cabTab(['Região', 'Família de Elementos', 'Elemento Individual', 'Insuficiência Estrutural', 'Causa Provável'])]
      .concat(is.map(function (z) { return [z.regiao || '', { t: z.familia || '', al: 'e' }, z.individuais || '', { t: z.insuficiencia || '', al: 'e' }, { t: z.causa || '', al: 'e' }]; })), { cab: true, sz: 8 }));
    else b.push(par('Nenhuma insuficiência estrutural identificada com os elementos disponíveis (inspeção visual).', { sz: 9, al: 'e' }));
    b.push(par('5. Laudo especializado', { sz: 10, b: true, al: 'e', antes: 8, depois: 3, keep: true }), par('Não se aplica (inspeção rotineira).', { sz: 9, al: 'e', sect: sect(true) }));
    // 5 relatório fotográfico (retrato): a página do croqui com as fotos (Sup 47) e as fotos, 4 por página, cada uma com o seu lugar
    var cabF = function () {
      return tabela([2.8, 5.2, 1.6, 7.4], [[{ t: 'CONTRATADA:', b: true, fill: CINZA, al: 'e' }, { t: 'CONSÓRCIO MAGNA-ENECON', al: 'e' }, { t: 'DATA:', b: true, fill: CINZA, al: 'e' }, { t: R.data, al: 'e' }],
        [{ t: 'CONTRATO:', b: true, fill: CINZA, al: 'e' }, { t: '02 00393/2022', al: 'e' }, { t: 'OAE:', b: true, fill: CINZA, al: 'e' }, { t: nome + ' – km ' + kmT, al: 'e' }]], { sz: 8 }) + par('', { depois: 2 });
    };
    var fotos = R.fotos || [];
    b.push(titulo('5 RELATÓRIO FOTOGRÁFICO'), cabF());
    if ((R.croquis || []).length) {
      b.push(par('Localização das fotos no croqui', { sz: 10, b: true, al: 'e', antes: 4, depois: 4, keep: true }));
      R.croquis.forEach(function (c) {
        b.push(par('', { al: 'c', depois: 2, keep: true, runs: M.poe(c.img, 17.0, 10.5, c.titulo) }), par(c.titulo, { sz: 8, b: true, al: 'c', depois: 8 }));
      });
      b.push(par('Os números são os das figuras; a ponta da seta mostra para onde a câmera olhava.', { sz: 7.5, i: true, cor: TX2, al: 'e', depois: 4 }));
      var tl = [cabTab(['Fig.', 'Onde', 'O que mostra'])].concat(fotos.map(function (f) { return [f.n, { t: f.local || 'não marcado no croqui', al: 'e' }, { t: f.mostra || '', al: 'e' }]; }));
      b.push(tabela([1.2, 6.3, 9.5], tl, { cab: true, sz: 7.5 }));
    }
    var POR = 4;
    for (var k = 0; k < fotos.length; k += POR) {
      if (k || (R.croquis || []).length) b.push(par('', { quebra: true, depois: 0 }), cabF());
      var lote = fotos.slice(k, k + POR), linhas = [];
      for (var j = 0; j < lote.length; j += 2) {
        // cada foto com a legenda, o croqui pequeno e o "Local" na mesma linha da tabela (a linha não se parte entre páginas)
        linhas.push([lote[j], lote[j + 1]].map(function (f) {
          if (!f) return { t: '' };
          var pc = function (al, an, de, runs) { return '<w:p><w:pPr><w:spacing w:before="' + an + '" w:after="' + de + '"/><w:jc w:val="' + al + '"/></w:pPr>' + runs + '</w:p>'; };
          var foto;
          if (!f.img) { avisos.push('Fig. ' + f.n + ': ' + (f.erro || 'foto não encontrada na Galeria')); foto = pc('center', 400, 400, run('[foto não disponível: ' + (f.erro || 'não encontrada na Galeria') + ']', { sz: 7.5 })); }
          else foto = pc('center', 20, 20, M.poe(f.img, 8.2, 6.15, 'Fig. ' + f.n));
          return { va: 'top', pars: foto + pc('center', 20, 40, run(String(f.legenda || 'Fig. ' + f.n) + (f.km ? '  (km ' + f.km + ')' : ''), { sz: 7.5, b: true })) +
            (f.mini ? pc('center', 20, 0, M.poe(f.mini, 5.6, 3.4, 'Lugar da Fig. ' + f.n)) : '') +
            pc('center', 20, 160, run('Local: ', { sz: 7.5, b: true }) + run(f.local || 'não marcado no croqui', { sz: 7.5 })) };
        }));
      }
      b.push(tabela([8.5, 8.5], linhas, { semBorda: true }));
    }
    if (!fotos.length) b.push(par('Inspeção sem fotos.', { sz: 9, al: 'e' }));
    // 6 e 7
    b.push(titulo('6 RESULTADOS DA INSPEÇÃO', 12, { quebra: true }));
    (lista(s.resultados).length ? lista(s.resultados) : ['-']).forEach(function (t) { b.push(par(t)); });
    b.push(titulo('7 AVALIAÇÃO TÉCNICA'));
    (lista(s.avaliacao).length ? lista(s.avaliacao) : [R.teto ? 'A nota final proposta é ' + notaTxt(nf) + '. Os elementos com função estrutural receberam nota 5, e a nota final segue o critério descrito no item 3.'
      : 'A nota final proposta é ' + (notaTxt(nf) || '-') + ', correspondente à menor nota técnica entre os elementos com função estrutural.']).forEach(function (t) { b.push(par(t)); });
    // as recomendações escritas na inspeção (o que já está na avaliação não se repete)
    if (recs.length) { b.push(titulo('7.1 Recomendações', 11)); recs.forEach(function (t) { b.push(par(t)); }); }
    var doc = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" ' +
      'xmlns:wp="http://schemas.openxmlformats.org/drawingml/2006/wordprocessingDrawing" xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:pic="http://schemas.openxmlformats.org/drawingml/2006/picture">' +
      '<w:body>' + b.join('') + sect(false) + '</w:body></w:document>';
    // o padrão de texto da equipe: avisa o que foge dele (não muda o texto: quem decide é a pessoa)
    var txts = [s.laudo, s.texto_campo, idt.caracterizacao, idt.elementos_inspecionados, R.dimTxt].concat(lista(s.resultados), lista(s.avaliacao), recs, lista(a.aspectos_especiais), lista(a.deficiencias_funcionais),
      ns.map(function (z) { return [z.regiao, z.familia, z.individuais].join(' '); }), ds.map(function (z) { return [z.regiao, z.familia, z.individuais, z.dano, z.quant, z.localizacao, z.ext_relativa, z.ec].join(' '); }),
      is.map(function (z) { return [z.regiao, z.familia, z.individuais, z.insuficiencia, z.causa].join(' '); }), els.map(function (e) { return [e.familia, e.detalhe, e.individuais].join(' '); }),
      trs.map(function (t) { return [t.tramo, t.tipo_estrutura, t.sistema_construtivo, t.extensao].join(' '); }), dims.map(function (x) { return x[1]; }), fotos.map(function (f) { return f.legenda; }));
    var fora = txts.filter(function (t) { return t && FORA.test(t); }).map(function (t) { var m = FORA.exec(t); return '"' + m[0] + '"'; });
    if (fora.length) avisos.push('Fora do padrão de texto da equipe (23/11): ' + fora.filter(function (v, i, l) { return l.indexOf(v) === i; }).join(', ') + ' (o relatório que vai ao DNIT não fala de revisão interna, fiscal, validação nem nota anterior)');
    // o cabeçalho (marcas) e o rodapé (página X de Y)
    var HNS = 'xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" xmlns:wp="http://schemas.openxmlformats.org/drawingml/2006/wordprocessingDrawing" xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:pic="http://schemas.openxmlformats.org/drawingml/2006/picture"';
    var MH = new Midia(9000), metade = (PG.w - 2 * PG.lado) / 2 / CM;
    var hdr = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<w:hdr ' + HNS + '>' +
      tabela([metade, metade], [[{ runs: MH.poe({ bytes: b64(L.dnit.b64), w: L.dnit.w, h: L.dnit.h, tipo: 'png' }, 99, 1.2, 'DNIT'), al: 'e' }, { runs: MH.poe({ bytes: b64(L.magna.b64), w: L.magna.w, h: L.magna.h, tipo: 'png' }, 99, 1.3, 'Consórcio Magna-Enecon'), al: 'd' }]], { semBorda: true }) +
      '<w:p><w:pPr><w:pBdr><w:bottom w:val="single" w:sz="8" w:space="1" w:color="808080"/></w:pBdr><w:spacing w:before="0" w:after="0"/></w:pPr></w:p></w:hdr>';
    var fld = function (ins) { var o2 = { sz: 8, cor: TX2 }; return '<w:r>' + rpr(o2) + '<w:fldChar w:fldCharType="begin"/></w:r><w:r>' + rpr(o2) + '<w:instrText xml:space="preserve"> ' + ins + ' </w:instrText></w:r><w:r>' + rpr(o2) + '<w:fldChar w:fldCharType="separate"/></w:r><w:r>' + rpr(o2) + '<w:t>1</w:t></w:r><w:r>' + rpr(o2) + '<w:fldChar w:fldCharType="end"/></w:r>'; };
    var ftr = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<w:ftr ' + HNS + '><w:p><w:pPr><w:jc w:val="center"/></w:pPr>' + run(RODAPE + '   |   Página ', { sz: 8, cor: TX2 }) + fld('PAGE') + run(' de ', { sz: 8, cor: TX2 }) + fld('NUMPAGES') + '</w:p></w:ftr>';
    var rels = function (l) { return '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">' + l.map(function (x) { return '<Relationship Id="' + x[0] + '" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/' + x[1] + '" Target="' + x[2] + '"/>'; }).join('') + '</Relationships>'; };
    var estilos = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<w:styles xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:docDefaults><w:rPrDefault><w:rPr><w:rFonts w:ascii="Arial" w:hAnsi="Arial" w:eastAsia="Arial" w:cs="Arial"/><w:sz w:val="21"/><w:szCs w:val="21"/><w:lang w:val="pt-BR"/></w:rPr></w:rPrDefault><w:pPrDefault><w:pPr><w:spacing w:after="120" w:line="276" w:lineRule="auto"/></w:pPr></w:pPrDefault></w:docDefaults>' +
      '<w:style w:type="paragraph" w:default="1" w:styleId="Normal"><w:name w:val="Normal"/><w:qFormat/></w:style><w:style w:type="table" w:default="1" w:styleId="TableNormal"><w:name w:val="Normal Table"/><w:tblPr><w:tblInd w:w="0" w:type="dxa"/><w:tblCellMar><w:top w:w="0" w:type="dxa"/><w:left w:w="108" w:type="dxa"/><w:bottom w:w="0" w:type="dxa"/><w:right w:w="108" w:type="dxa"/></w:tblCellMar></w:tblPr></w:style></w:styles>';
    var settings = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<w:settings xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:defaultTabStop w:val="708"/><w:characterSpacingControl w:val="doNotCompress"/><w:compat><w:compatSetting w:name="compatibilityMode" w:uri="http://schemas.microsoft.com/office/word" w:val="15"/></w:compat></w:settings>';
    var agora = new Date().toISOString().replace(/\.\d+Z$/, 'Z');
    var core = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<cp:coreProperties xmlns:cp="http://schemas.openxmlformats.org/package/2006/metadata/core-properties" xmlns:dc="http://purl.org/dc/elements/1.1/" xmlns:dcterms="http://purl.org/dc/terms/" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance">' +
      '<dc:title>' + esc('Relatório de Inspeção (Norma DNIT 010/2024) - ' + nome) + '</dc:title><dc:creator>Consórcio Magna-Enecon</dc:creator><cp:lastModifiedBy>Consórcio Magna-Enecon</cp:lastModifiedBy>' +
      '<dcterms:created xsi:type="dcterms:W3CDTF">' + agora + '</dcterms:created><dcterms:modified xsi:type="dcterms:W3CDTF">' + agora + '</dcterms:modified></cp:coreProperties>';
    var tipos = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/>' +
      '<Default Extension="png" ContentType="image/png"/><Default Extension="jpg" ContentType="image/jpeg"/>' +
      '<Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/><Override PartName="/word/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.styles+xml"/>' +
      '<Override PartName="/word/settings.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.settings+xml"/><Override PartName="/word/header1.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.header+xml"/>' +
      '<Override PartName="/word/footer1.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.footer+xml"/><Override PartName="/docProps/core.xml" ContentType="application/vnd.openxmlformats-package.core-properties+xml"/></Types>';
    // as imagens do cabeçalho têm a numeração própria (rIdI1 e rIdI2 no header1.xml.rels), em arquivos separados das do corpo
    MH.l.forEach(function (x, i) { x.arq = 'media/cab' + (i + 1) + '.png'; });
    var arqs = [['[Content_Types].xml', tipos], ['_rels/.rels', rels([['rId1', 'officeDocument', 'word/document.xml']]).replace('</Relationships>', '<Relationship Id="rId2" Type="http://schemas.openxmlformats.org/package/2006/relationships/metadata/core-properties" Target="docProps/core.xml"/></Relationships>')],
      ['docProps/core.xml', core], ['word/document.xml', doc], ['word/styles.xml', estilos], ['word/settings.xml', settings], ['word/header1.xml', hdr], ['word/footer1.xml', ftr],
      ['word/_rels/document.xml.rels', rels([['rIdS', 'styles', 'styles.xml'], ['rIdT', 'settings', 'settings.xml'], ['rIdH', 'header', 'header1.xml'], ['rIdF', 'footer', 'footer1.xml']].concat(M.l.map(function (x) { return [x.rid, 'image', x.arq]; })))],
      ['word/_rels/header1.xml.rels', rels(MH.l.map(function (x) { return [x.rid, 'image', x.arq]; }))]]
      .concat(M.l.map(function (x) { return ['word/' + x.arq, x.bytes]; }), MH.l.map(function (x) { return ['word/' + x.arq, x.bytes]; }));
    if (!raiz.Planilha || !raiz.Planilha.zip) return Promise.reject(new Error('o montador do arquivo não carregou (planilha.js)'));
    var z = raiz.Planilha.zip(arqs);
    return Promise.resolve({ blob: new Blob([z], { type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' }), avisos: avisos });
  }

  // ---------------------------------------------------------------- a ficha dos Anexos A e B em Excel (as abas da ficha da equipe)
  function excel(R) {
    var P = raiz.Planilha; if (!P) throw new Error('o Excel não carregou (planilha.js)');
    var E = P.E, s = R.s || {}, cad = R.cad || {}, a = cad.anexoA || {}, o = R.oae || {}, nome = o.nome || 'OAE', nf = R.nota != null ? Number(R.nota) : Number(s.nota_final) || notaDe((s.ficha || {}).nota);
    var sub = nome + ' – km ' + nBr(o.km) + ' – BR-230/PA  |  Data da inspeção: ' + R.data;
    var aba = function (n, tit, cab, linhas, cols) {
      return { nome: n, cols: cols, linhas: [[{ v: tit, e: E.sTitulo }], [{ v: sub, e: E.sub }], []].concat([cab.map(function (t) { return { v: t, e: E.czC }; })],
        linhas.map(function (l) { return l.map(function (v) { return { v: v == null ? '' : v, e: E.bT }; }); })) };
    };
    var abas = [];
    var pares = [['Código da Estrutura', o.sge], ['Nome', nome], ['Data da Inspeção', R.data], ['Comprimento (m)', nBr(R.comp)], ['Largura (m)', nBr(R.larg)], ['UF', 'PA'], ['Rodovia', 'BR-230'],
      ['Local na via (km)', nBr(o.km)], ['Cidade próxima', o.municipio], ['Código SNV', o.snv], ['Versão SNV', o.versaoSnv], ['Latitude', o.lat], ['Longitude', o.lon], ['Coordenadas (croqui)', a.coord_croqui],
      ['Superintendência Regional', 'SRE-PA'], ['Administração DNIT', 'Sim'], ['Período de inspeção (anos)', 2], ['Aspectos especiais', lista(a.aspectos_especiais).join('; ')],
      ['Deficiências funcionais', lista(a.deficiencias_funcionais).join('; ')], ['Observações', a.observacoes || '']];
    var A = aba('Anexo A - Cadastral', 'NORMA DNIT 010/2024 – Anexo A – Ficha de inspeção cadastral', ['Campo', 'Informação'], pares.map(function (p) { return [p[0], p[1] == null ? '' : p[1]]; }), [30, 90, 22, 18]);
    A.linhas.push([], [{ v: 'Tramo', e: E.czC }, { v: 'Tipo de Estrutura', e: E.czC }, { v: 'Sistema Construtivo', e: E.czC }, { v: 'Extensão (m)', e: E.czC }]);
    (cad.tramos || []).forEach(function (t) { A.linhas.push([t.tramo, t.tipo_estrutura, t.sistema_construtivo, t.extensao].map(function (v) { return { v: v == null ? '' : v, e: E.bT }; })); });
    A.linhas.push([], [{ v: 'Família de Elementos', e: E.czC }, { v: 'Detalhe', e: E.czC }, { v: 'Elementos Individuais', e: E.czC }]);
    (cad.elementos || []).forEach(function (e) { A.linhas.push([e.familia, e.detalhe, e.individuais].map(function (v) { return { v: v == null ? '' : v, e: E.bT }; })); });
    abas.push(A);
    abas.push(aba('Nota Técnica', 'Anexo B – 2. Nota técnica (nota final sugerida: ' + (notaTxt(nf) || '-') + ')', ['Região', 'Família de Elementos', 'Elemento Individual', 'Nota Técnica'],
      (s.notas || []).map(function (z) { return [z.regiao, z.familia, z.individuais || '', notaTxt(notaDe(z.nota)) || z.nota]; }), [18, 45, 30, 18]));
    abas.push(aba('Danos aos Elementos', 'Anexo B – 3. Danos aos elementos', ['Região', 'Família de Elementos', 'Elemento Individual', 'Dano', 'Quant.', 'Localização', 'Coord. X', 'Coord. Y', 'Coord. Z', 'Extensão Relativa', 'Estado de Condição', 'Fig.'],
      (s.danos || []).filter(Boolean).map(function (z) { return [z.regiao, z.familia, z.individuais || '', z.dano, z.quant || '', z.localizacao || '', '', '', '', z.ext_relativa || '', z.ec || '', z.figs || z.fig || '']; }), [16, 34, 18, 40, 14, 45, 8, 8, 8, 14, 18, 12]));
    abas.push(aba('Insuficiências Estruturais', 'Anexo B – 4. Insuficiências estruturais', ['Região', 'Família de Elementos', 'Elemento Individual', 'Insuficiência Estrutural', 'Causa Provável'],
      (s.insuf || []).length ? s.insuf.map(function (z) { return [z.regiao, z.familia, z.individuais || '', z.insuficiencia, z.causa]; }) : [['', '', '', 'Nenhuma identificada (inspeção visual)', '']], [16, 34, 20, 50, 40]));
    abas.push(aba('Laudo', 'Anexo B – Observação / Laudo', ['Texto'], [[s.laudo || ''], ['Laudo especializado: não se aplica (inspeção rotineira).']], [160]));
    abas.push(aba('Avaliação', 'Resultados, avaliação técnica e recomendações', ['Parte', 'Texto'], lista(s.resultados).map(function (t) { return ['Resultados', t]; })
      .concat(lista(s.avaliacao).map(function (t) { return ['Avaliação técnica', t]; }), lista(s.recomendacoes).map(function (t) { return ['Recomendações', t]; })), [20, 150]));
    abas.push(aba('Relatório Fotográfico', 'Relação das fotografias', ['Fig.', 'Legenda', 'km', 'Local no croqui', 'Arquivo'],
      (R.fotos || []).map(function (f) { return [f.n, f.legenda || '', f.km || '', f.local || 'não marcado no croqui', f.arquivo || '']; }), [6, 70, 10, 40, 60]));
    return P.xlsx(abas);
  }

  raiz.SupOaeRel = { word: word, excel: excel, _int: { tabela: tabela, par: par, FORA: FORA } };
})(typeof window !== 'undefined' ? window : globalThis);
