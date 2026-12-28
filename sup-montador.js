/* v467 (25/12/2026, pranchas B1, B2 e A6 do canvas dos 17 produtos): o montador dos relatórios por demanda. Começa pelo P15E (projeto de pontos críticos),
   P17C (topografia em ponto localizado) e P17E (geotecnia em ponto localizado); os outros produtos por demanda entram aqui, um item em P cada.
   O relatório nasce da demanda (sup_med.dados.dem): um por contrato e produto, ou um por local da rodovia. O que a pessoa escolhe fica no mês do 393
   (sup_mes.dados.mont[<id do relatório>] = { ped: {tem, os, dt, pz, ent}, fase, n0, pt: { <ponto>: { sol, am, fotos: [{id, km, d, t}], fora: {<gaveta>: 1} } },
     fora: {<gaveta>: 1}, tx: { <texto>: { t, sem, por, em } } }); os PDFs, na pasta dos anexos do 393 no Drive. O PDF pronto da equipe (ext-<código>), quando existe, vai no lugar.
   Aqui ficam as regras, a tela e o miolo do Word (sup-docx.js); a ponte com o resto está em supervisora.js. Teste das regras: ferramentas/testar-montador.cjs
   v468: P13 (levantamentos e ensaios), P17B (topografia por área) e P17D (geotecnia por km). A mais no guardado: tp e nm (o que foi feito, P13), emp (a empresa que fez, as
   propostas e a nota), junto (um PDF só para todos os pontos), pt[..].ar (a área do ponto, em m²) e mok (a diferença entre o levantado e o cobrado que alguém conferiu)
   v470: P12 (consultor especial), P15C (contenções), P15D (obras geotécnicas) e P17A (hidrologia). A mais no guardado: qd (o quadro de quantidades, uma linha por serviço) e emp.es (a formação do consultor)
   v471: P18A (jazidas) e P18B a P18D (sondagens). O quadro dos furos (fu: uma linha por furo) e o laudo são da campanha, não do produto: ficam em dados.mont['18-<contrato ou local>'] e valem para o
   P18B, o P18C e o P18D do mesmo contrato ou local; so = 1 separa o relatório que tem laudo próprio.
   ld = { lau: [os PDFs que vieram junto com o quadro de outro local ou de outro mês] }: valem até alguém enviar um aqui; dv = o mês e a campanha de onde o quadro foi copiado;
   foi = a hora do último laudo enviado aqui quando o quadro foi para outro local: ele foi junto, e aqui só vale o que vier depois. fu[..].t = 1: a linha veio de outro quadro */
window.SupMont = (function () {
  'use strict';
  // cada produto: o nome na tela, o título da capa, as gavetas de cada ponto [chave, nome, título no relatório, artigo] e o que mais ele tem
  // emp = quem fez: { bl: o nome do bloco, q: o que falta, c: o mesmo, curto, r: o nome do campo, nf: tem nota fiscal }. qd = quadro de quantidades (1 = tem de ter, 2 = opcional). coo = coordenadas no quadro. alt = o texto que pode vir num PDF
  // gaveta com 1 na 5ª posição = opcional: não falta. junto = a gaveta que pode vir num PDF só, de todos os pontos. mede = a soma dos pontos tem de bater com a quantidade da medição
  var P = {
    '12': { nome: 'Consultor especial', capa: 'Apoio e Assessoramento Especializado na Supervisão dos Empreendimentos de Manutenção Rodoviária – Consultor Especial', gav: [],
      fotos: 2, emp: { bl: 'Consultor e propostas', q: 'o nome do consultor', c: 'o consultor', r: 'Consultor que fez o parecer' }, cons: 1, semRel: 1, porDem: 1, tx: ['ap', 'at', 'co'] },
    '13': { nome: 'Levantamentos e ensaios', capa: 'Realização de Levantamentos e Ensaios Adicionais', gav: [['lv', 'Pranchas ou resultados', 'PRANCHAS E RESULTADOS']], junto: ['lv', ['lvg', 'Pranchas ou resultados de todos os pontos', 'PRANCHAS E RESULTADOS']],
      fotos: 2, tipo: 1, emp: { bl: 'Empresa, propostas e nota', q: 'a empresa que fez o serviço', c: 'a empresa que fez', r: 'Empresa que fez o serviço', nf: 1 }, tot: 1, porDem: 1, tx: ['ap', 'me'] },   // porDem: cada demanda é um relatório (tem o seu tipo de serviço, a sua empresa e a sua nota)
    '15C': { nome: 'Projeto de contenções', capa: 'Elaboração de Projetos Básico e Executivo de Obras de Contenções', gav: [['pl', 'Plantas do projeto', 'PROJETO DE CONTENÇÃO']], junto: ['pl', ['plg', 'Plantas de todos os pontos', 'PROJETO DE CONTENÇÃO']],
      fotos: 2, sol: 1, fase: 1, art: 1, coo: 1, qd: 1, alt: { es: 'esp' }, tx: ['ap', 'sa', 'ci', 'pg', 'es'] },
    '15D': { nome: 'Projeto de obras geotécnicas', capa: 'Elaboração de Projetos Básico e Executivo de Obras Geotécnicas', gav: [['mem', 'Relatório da projetista', 'RELATÓRIO TÉCNICO E MEMÓRIA DE CÁLCULO'], ['pl', 'Plantas do projeto', 'PLANTAS DO PROJETO', null, 1]],
      fotos: 2, sol: 1, fase: 1, art: 1, coo: 1, qd: 2, semRel: 1, tx: ['ap', 'sa', 'ci'] },
    '15E': { nome: 'Pontos críticos', capa: 'Elaboração de Projetos Básico e Executivo de Pontos Críticos e/ou Pontos Localizados', gav: [['pl', 'Planta e perfil', 'PLANTA E PERFIL DO PROJETO GEOMÉTRICO'], ['cub', 'Mapa de cubação', 'MAPAS DE CUBAÇÃO'], ['ens', 'Ensaios geotécnicos', 'ESTUDOS GEOTÉCNICOS']],
      fotos: 1, sol: 1, fase: 1, art: 1, tx: ['ap', 'j1', 'j2', 'j3', 'to', 'me', 'ps'] },
    '17A': { nome: 'Estudos hidrológicos', capa: 'Estudos Hidrológicos', gav: [['est', 'Estudo hidrológico', 'ESTUDO HIDROLÓGICO'], ['bac', 'Mapa da bacia', 'BACIA DE CONTRIBUIÇÃO', null, 1]],
      fotos: 2, sol: { n: 'Vazão e obra indicada', bl: 'Vazões e obras indicadas', ex: 'ex.: 29,54 m³/s (25 anos); bueiro metálico de 2,00 x 2,00 m' }, coo: 1, semRel: 1, nota: 'Confira se está no PDF do estudo o que o Termo de Referência pede: na troca de bueiro existente, a planilha de cadastro dos bueiros; em ponte (IS-214), as cotas de máxima cheia e de máxima estiagem, a seção de vazão e a velocidade da água.', tx: ['ap', 'cl', 'me'] },
    '17B': { nome: 'Topografia por área', capa: 'Levantamentos Topográficos', gav: [['mm', 'Monografia dos marcos', 'MONOGRAFIA DOS MARCOS', null, 1], ['tr', 'Quadro do traçado', 'TRAÇADO', null, 1], ['pp', 'Planta e perfil', 'PLANTA E PERFIL DO LEVANTAMENTO TOPOGRÁFICO']],
      junto: ['pp', ['ppg', 'Planta e perfil de todos os pontos', 'PLANTA E PERFIL DO LEVANTAMENTO TOPOGRÁFICO']], fotos: 2, mede: 'm²', tot: 1, tx: ['ap', 'le', 'me'] },
    '17C': { nome: 'Topografia', capa: 'Levantamentos Topográficos em Ponto Localizado', gav: [['sit', 'Planta de situação e localização', 'PLANTA DE SITUAÇÃO E LOCALIZAÇÃO'], ['pr', 'Prancha do levantamento', 'PRANCHA DO LEVANTAMENTO TOPOGRÁFICO']],
      fotos: 1, tx: ['ap', 'le', 'me'] },
    '17D': { nome: 'Geotecnia por km', capa: 'Estudos Geológicos e Geotécnicos', gav: [['bol', 'Boletins de sondagem', 'BOLETINS DE SONDAGEM'], ['en', 'Ensaios de laboratório', 'ENSAIOS DE CARACTERIZAÇÃO E SUPORTE'], ['jz', 'Jazidas: cadastro e croquis', 'MATERIAIS DE JAZIDAS', null, 1], ['mi', 'Misturas estudadas', 'MISTURAS ESTUDADAS', null, 1], ['lau', 'Relatório do geólogo ou consultor', 'RELATÓRIO DO ESTUDO', null, 1]],
      fotos: 2, mede: 'km', tot: 1, tx: ['ap', 'ca', 'me', 'co'] },
    '17E': { nome: 'Geotecnia', capa: 'Estudos Geológicos e Geotécnicos em Pontos Críticos', gav: [['fol', 'Folhas de ensaio', 'FOLHAS DE ENSAIO']],
      fotos: 2, sol: 1, am: 1, tx: ['ap', 'ca', 'me'] },   // fotos 2 = opcionais (o relatório enviado não tem)
    // fu = o quadro dos furos: a coluna que este produto cobra. mat = o material, no texto. A quantidade é o metro de furo
    '18A': { nome: 'Amostras de jazidas', capa: 'Coleta de Amostras de Jazidas e Realização de Ensaios', gav: [], fotos: 2, fu: 'm', mede: 'm', mat: '', semRel: 1, tx: ['ap', 'me'] },
    '18B': { nome: 'Sondagem em solo', capa: 'Sondagem Mista em Solo', gav: [], fotos: 2, fu: 's', mede: 'm', mat: 'em solo', semRel: 1, tx: ['ap', 'oj', 'me'] },
    '18C': { nome: 'Sondagem em pedregulho', capa: 'Sondagem Mista em Solo com Pedregulho d B (BWG)', gav: [], fotos: 2, fu: 'g', mede: 'm', mat: 'em solo com pedregulho', semRel: 1, tx: ['ap', 'oj', 'me'] },
    '18D': { nome: 'Sondagem em rocha', capa: 'Sondagem Mista em Rocha Pouco Abrasiva d B (BWG)', gav: [], fotos: 2, fu: 'r', mede: 'm', mat: 'em rocha pouco abrasiva', semRel: 1, tx: ['ap', 'oj', 'me'] }
  };
  // as colunas do quadro dos furos: [chave, nome na tela, título no Word, largura, exemplo]. num = número; zero = aceita zero
  var FU = { p: ['Ponto', 'LOCAL', 100], n: ['Furo', 'FURO', 76, 'ex.: SP-01'], j: ['Jazida', 'JAZIDA', 130, 'nome ou local da jazida'], m: ['Metros de furo', 'METROS', 70, 'ex.: 1,50'],
    s: ['Metros em solo', 'SOLO (M)', 72, 'ex.: 12,48'], g: ['Metros em pedregulho', 'PEDREGULHO (M)', 96, 'só se passou'], r: ['Metros em rocha', 'ROCHA (M)', 76, 'só se passou'], na: ['Nível d’água (m)', 'N.A. (M)', 72, 'ex.: 0,90 ou seco'],
    cl: ['Classificação do solo', 'CLASSIFICAÇÃO', 110, 'ex.: A-2-4'], is: ['ISC (%)', 'ISC (%)', 60, 'ex.: 28'], ex: ['Expansão (%)', 'EXPANSÃO (%)', 84, 'ex.: 0,12'], us: ['Uso indicado', 'USO INDICADO', 130, 'ex.: sub-base'], xy: ['Coordenadas', 'COORDENADAS', 170, 'como estão no laudo'] };
  var FUA = ['n', 'j', 'm', 'cl', 'is', 'ex', 'us', 'xy'], FUB = ['n', 's', 'g', 'r', 'na', 'xy'], FUN = { m: 1, s: 1, g: 1, r: 1, is: 1, ex: 1 };
  var CODS = Object.keys(P);
  // os textos: [nome na tela, título no relatório, sugestão]. Sem sugestão = é da pessoa (clima, solo e impacto da região não se inventam)
  var ME18 = 'As sondagens são mistas: à percussão, com o ensaio de penetração do amostrador-padrão (SPT) conforme a NBR 6484, nos terrenos em que o amostrador avança, e rotativas, conforme a DNER-PRO 102/97, onde o terreno é impenetrável à percussão. Em cada furo foram registradas as camadas atravessadas, a resistência à penetração, os testemunhos recuperados e a profundidade do nível d’água. O estudo segue as instruções de serviço IS-202 e IS-206 do DNIT.';
  var TX = {
    ap: ['Apresentação', 'APRESENTAÇÃO'],
    j1: ['Clima e período de chuva', 'DINÂMICA CLIMÁTICA'],
    j2: ['Solo e capacidade de suporte', 'ANÁLISE GEOTÉCNICA E CAPACIDADE DE SUPORTE'],
    j3: ['Impactos e segurança', 'IMPACTOS SOCIOECONÔMICOS E SEGURANÇA OPERACIONAL'],
    to: ['Levantamento topográfico', 'LEVANTAMENTO TOPOGRÁFICO', 'O levantamento topográfico dos segmentos foi georreferenciado ao Sistema Geodésico Brasileiro (SIRGAS 2000), conforme a Resolução nº 01/2005 do IBGE e as instruções de serviço do DNIT para estudos topográficos. Dele saíram o terreno natural, o perfil e as seções usados no projeto de cada ponto.'],
    me15: ['Metodologia', 'METODOLOGIA', 'O trabalho foi feito em três etapas: a identificação em campo dos segmentos críticos e das causas em cada um; o levantamento topográfico e os ensaios geotécnicos dos pontos; e a definição da solução, do traçado em planta e em perfil, da drenagem e dos volumes de cada ponto.'],
    ps: ['Padronização das soluções', 'PADRONIZAÇÃO DAS SOLUÇÕES ADOTADAS', 'As soluções foram padronizadas para os segmentos com o mesmo problema. A de cada ponto está no quadro a seguir, e o detalhamento, no capítulo do ponto.'],
    le: ['Levantamento topográfico', 'LEVANTAMENTO TOPOGRÁFICO', 'O levantamento segue as instruções de serviço IS-204 e IS-205 do DNIT e é georreferenciado ao Sistema Geodésico Brasileiro (SIRGAS 2000), conforme a Resolução nº 01/2005 do IBGE.'],
    me17C: ['Metodologia', 'METODOLOGIA', 'Os pontos do terreno, da pista e dos dispositivos de drenagem foram levantados em campo e processados em escritório, conforme a NBR 13.133. O resultado são a planta de situação e a prancha com as curvas de nível, apresentadas a seguir.'],
    ca: ['Caracterização da plataforma', 'CARACTERIZAÇÃO GEOLÓGICA E GEOTÉCNICA DA PLATAFORMA'],
    me17E: ['Metodologia de coleta e ensaios', 'METODOLOGIA DE COLETA E ENSAIOS', 'As amostras foram coletadas nas estacas indicadas na tabela dos pontos estudados e ensaiadas em laboratório: caracterização (granulometria), compactação e Índice de Suporte Califórnia (DNIT 172/2016-ME), conforme as instruções de serviço IS-202 e IS-206 do DNIT.'],
    me13: ['Metodologia', 'METODOLOGIA'],
    me13dro: ['Metodologia', 'METODOLOGIA', 'O levantamento foi feito com aeronave remotamente pilotada (VANT), com imagens verticais, sobreposição entre as fotos e coordenadas registradas em cada imagem. As imagens foram processadas em programa de fotogrametria, nas etapas de alinhamento, nuvem de pontos, modelo digital do terreno e ortomosaico georreferenciado.'],
    me13ens: ['Ensaios, procedimentos e normas', 'ENSAIOS REALIZADOS, PROCEDIMENTOS E NORMAS'],
    ob: ['Identificação da obra levantada', 'IDENTIFICAÇÃO DA OBRA LEVANTADA'],
    re: ['Resultados', 'RESULTADOS'],
    re13dro: ['Produtos gerados', 'PRODUTOS GERADOS', 'Para cada local foram gerados o ortomosaico georreferenciado e o modelo digital do terreno com curvas de nível. A partir deles foram elaboradas as pranchas apresentadas neste relatório.'],
    co: ['Conclusões e recomendações', 'CONCLUSÕES E RECOMENDAÇÕES'],
    me17B: ['Metodologia', 'METODOLOGIA', 'O eixo e os bordos da pista, o terreno, os dispositivos de drenagem e as interferências da faixa foram levantados em campo e processados em escritório, conforme a NBR 13.133. O resultado são a planta com as curvas de nível, o perfil e a área levantada em cada local.'],
    ca17D: ['Caracterização do trecho', 'CARACTERIZAÇÃO GEOLÓGICA E GEOTÉCNICA'],
    me17D: ['Metodologia de sondagem e ensaios', 'METODOLOGIA DE SONDAGEM E ENSAIOS', 'O estudo segue as instruções de serviço IS-202 e IS-206 do DNIT. Compreende as sondagens do subleito, com coleta de amostras, e os ensaios de caracterização, compactação e Índice de Suporte Califórnia em laboratório.'],
    oj: ['Objetivo', 'OBJETIVO', 'As sondagens foram feitas para conhecer as camadas do subsolo, o nível d’água e a resistência do terreno no local, dados necessários ao dimensionamento das fundações e das obras.'],
    me18A: ['Metodologia', 'METODOLOGIA', 'As amostras foram coletadas em furos na área da jazida, uma por camada, e ensaiadas em laboratório: caracterização (granulometria e limites), compactação e Índice de Suporte Califórnia (DNIT 172/2016-ME), conforme as instruções de serviço IS-202 e IS-206 do DNIT. Com os resultados, cada material foi classificado e teve o uso na obra indicado.'],
    me18B: ['Metodologia', 'METODOLOGIA', 'Os furos foram executados à percussão, com o ensaio de penetração do amostrador-padrão (SPT), conforme a NBR 6484. Em cada furo foram registradas as camadas atravessadas, a resistência à penetração e a profundidade do nível d’água. O estudo segue as instruções de serviço IS-202 e IS-206 do DNIT.'],
    me18C: ['Metodologia', 'METODOLOGIA', ME18], me18D: ['Metodologia', 'METODOLOGIA', ME18],
    at: ['Atividades do consultor', 'ATIVIDADES DESENVOLVIDAS'],
    sa: ['Síntese das atividades', 'SÍNTESE DAS ATIVIDADES', '', 'o que foi feito no mês, da vistoria à entrega do projeto'],
    ci: ['Qualidade e capacidade técnica', 'QUALIDADE DOS PROCEDIMENTOS E CAPACIDADE TÉCNICA', '', 'o Termo de Referência pede: a qualidade dos procedimentos usados no projeto e a capacidade da empresa (equipe técnica, equipamentos, condições técnicas e prazos)'],
    pg: ['Pista existente', 'CARACTERÍSTICAS DA PISTA EXISTENTE'],
    es: ['Especificações de serviço', 'ESPECIFICAÇÕES DE SERVIÇO A SER EXECUTADO'],
    cl: ['Clima e chuva da região', 'CLIMA E CHUVA DA REGIÃO'],
    me17A: ['Metodologia', 'METODOLOGIA', 'O estudo segue a instrução de serviço IS-203 do DNIT. Compreende a coleta dos dados de chuva, a definição da bacia de contribuição, o período de recorrência, o tempo de concentração, o coeficiente de deflúvio e a vazão de cada local estudado.'],
    de: ['Descrição do que foi feito', 'DESCRIÇÃO DO QUE FOI FEITO']
  };
  var FASES = [['bas', 'Projeto básico'], ['exe', 'Projeto executivo'], ['be', 'Básico e executivo']];
  // o que foi feito no P13 (o Termo de Referência pede coisas diferentes de um levantamento e de um ensaio): [valor, nome, título do capítulo, textos]
  var TIPOS = [['dro', 'Levantamento com drone', 'LEVANTAMENTO TOPOGRÁFICO E FOTOGRAMETRIA', ['ap', 'me', 're']], ['lev', 'Outro levantamento', 'LEVANTAMENTO', ['ap', 'ob', 'me', 're', 'co']], ['ens', 'Ensaio', 'ENSAIOS', ['ap', 'me', 're', 'co']]];
  // v477: o que o Termo de Referência pede no relatório (RT-12, RT-13, RT-15 e RT-18): dá para tirar, com o aviso antes
  var TRD = { osd: 1, artp: 1, lau: 1, lpf: 1, par: 1, cur: 1, nf: 1, orc: 1 };
  function trTx(cod, k, tp) { return /^15/.test(cod) ? k === 'sa' || k === 'ci' : cod === '12' ? k === 'co' : cod === '13' && tp === 'ens' ? k !== 'ap' : false; }
  var SEU = { ob: 1, re: 1, co: 1, at: 1, sa: 1, pg: 1 };   // textos do caso: não vêm de outro mês
  var NUMERO = /^emp\|(v[123]|nfv)$|^pt\|.+\|ar$|^fu\|[^|]+\|(m|s|g|r|is|ex)$/;   // os campos de número (o rascunho guarda o que a pessoa digita; o banco, o número)
  var MAXF = 12, MAXT = 30000, MAXQ = 60000;   // letras de um texto e do quadro de quantidades: passou disso, o site avisa e não corta

  function txDef(cod, k, tp) { return (tp && TX[k + cod + tp]) || TX[k + cod] || (k === 'me' && cod === '15E' ? TX.me15 : TX[k]); }
  function hash(t) { var h = 0x811c9dc5; t = String(t); for (var i = 0; i < t.length; i++) { h ^= t.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; } return h.toString(36); }
  function idDe(cod, d) {   // o nome do relatório no banco (até 24 letras): não muda se o contrato for renomeado
    if (d.o !== 'ct') return cod + '-r' + hash(d.id); if (P[cod] && P[cod].porDem) return cod + '-d' + hash(d.id);
    var s = String(d.ct).replace(/^ct-/, ''); return /^[A-Za-z0-9]{1,16}$/.test(s) && !/^[rx]/.test(s) ? cod + '-' + s : cod + '-x' + hash(d.ct);
  }
  function campDe(R) {   // a campanha de sondagem do contrato ou do local: a mesma para o P18B, o P18C e o P18D ('' = o produto não tem quadro de furos)
    if (!R || !P[R.cod] || !P[R.cod].fu) return ''; if (R.cod === '18A') return R.id; if (R.ct) return '18-' + R.id.slice(R.id.indexOf('-') + 1);
    var L = R.loc || {}; return '18-r' + hash(L.km0 != null ? 'km' + L.km0 : L.k || String(L.nome || R.id).toLowerCase().replace(/\s+/g, ' ').trim());   // o km manda: o mesmo lugar escolhido no cadastro ou escrito à mão é uma campanha só
  }
  // os relatórios da medição, na ordem dos produtos: as demandas do mesmo contrato e produto vão juntas. Só as que têm quantidade (0 = sai sem ser medido)
  function regs(dem) {
    var o = [], por = {};
    window.SupDem.vale(dem).forEach(function (d) {
      if (!P[d.cod]) return; var id = idDe(d.cod, d), r = por[id];
      if (!r) { r = por[id] = { id: id, cod: d.cod, ct: d.o === 'ct' ? d.ct : '', loc: d.loc || null, ds: [], pts: [], todos: false, puxa: {} }; o.push(r); }
      r.ds.push(d); (d.puxa || []).forEach(function (x) { r.puxa[x] = 1; });
      if (d.o === 'ct') { if (d.pts && d.pts.length) d.pts.forEach(function (p) { if (r.pts.indexOf(p) < 0) r.pts.push(p); }); else r.todos = true; }
    });
    return o.sort(function (a, b) { return a.cod === b.cod ? 0 : a.cod < b.cod ? -1 : 1; });
  }
  function num(v) { return typeof v === 'number' && isFinite(v) ? v : null; }
  function obj(x) { return x && typeof x === 'object' && !Array.isArray(x) ? x : {}; }
  function numBr(v) {   // "22.212,75", "22212,75", "22212.75" ou número; o que não é número vira NaN
    if (typeof v === 'number') return v; var s = String(v == null ? '' : v).replace(/R\$|m²|m2|km|\s/gi, ''); if (!/^\d[\d.,]*$/.test(s)) return NaN;
    if (s.indexOf(',') >= 0) return /^(\d+|\d{1,3}(\.\d{3})+),\d+$/.test(s) ? Number(s.replace(/\./g, '').replace(',', '.')) : NaN;
    return /^\d{1,3}(\.\d{3})+$/.test(s) ? Number(s.replace(/\./g, '')) : /^\d+(\.\d+)?$/.test(s) ? Number(s) : NaN;
  }
  function numPos(v) { v = v == null || v === '' ? NaN : numBr(v); return isFinite(v) && v > 0 ? v : null; }
  // o quadro de quantidades colado do Excel: código, descrição, unidade e quantidade. A posição da célula vale (a vazia também conta); o que deixa dúvida vai para corrigir, nunca entra calado
  function quads(t) {
    var o = { l: [], n: 0, ruim: [] }, nr = function (v) { return isFinite(numBr(v)); };
    String(t || '').replace(/\r\n?/g, '\n').replace(/(^|\t|\n)"((?:[^"\t]|"")*)"(?=\t|\n|$)/g, function (m, a, x) { return a + x.replace(/\s*\n\s*/g, ' ').replace(/""/g, '"'); }).split('\n').forEach(function (x) {   // o Excel põe aspas na célula que tem quebra de linha
      var tb = x.indexOf('\t') >= 0, c = x.split(tb ? '\t' : ';').map(function (y) { y = y.trim(); return !tb && /^".*"$/.test(y) ? y.slice(1, -1).trim() : y; }); while (c.length && !c[c.length - 1]) c.pop();
      var v = c.filter(Boolean), u = v[v.length - 1]; if (!v.length) return;
      if (v.length > 1 && !nr(u) && v.some(function (y) { return /^(quant|qtd|qtde|qte)/i.test(y); }) && v.some(function (y) { return /^(descri|discrimin|servi[çc]o|especifica|c[óo]d|item)/i.test(y); })) return;   // o cabeçalho
      if (v.length === 1 && !nr(u)) return o.l.push({ g: u }); if (v.length === 2 && !nr(u) && /^\d{1,3}(\.\d{1,3})*\.?$/.test(v[0])) return o.l.push({ g: v[0].replace(/\.$/, '') + ' - ' + u });   // título de grupo
      if (c.length > 4) c = !c[c.length - 2] ? [] : v.length === 4 && c[0] ? v : v.length === 3 && !c[0] ? [''].concat(v) : []; else if (c.length === 3) c.unshift('');   // descrição em células mescladas; sem a coluna do código
      if (c.length !== 4 || (c[0] && !/^(?=.*\d)\S{1,20}$/.test(c[0])) || !c[1] || /^[\d.,\s\/-]+$/.test(c[1]) || !c[2] || nr(c[2]) || c[2].length > 15 || !nr(c[3])) return o.ruim.push(x.replace(/\s+/g, ' ').trim().slice(0, 90)); o.l.push({ c: c[0], d: c[1], u: c[2], q: numBr(c[3]) }); o.n++;
    });
    return o;
  }
  function txt(v, n) { return typeof v === 'string' ? v.slice(0, n) : ''; }
  // os pontos do relatório, em ordem de km. R = o relatório, c = o contrato (ou null), n0 = o número do primeiro ponto no relatório
  function pontos(R, c, n0) {
    var l = [];
    if (!R.ct) { var L = R.loc || {}; return [{ id: 'L', nome: L.nome || { oae: 'Ponte', oac: 'Bueiro', ero: 'Erosão', tre: 'Trecho' }[L.t] || 'Local', a: num(L.km0), b: num(L.km1) != null ? num(L.km1) : num(L.km0), n: 1 }]; }
    var cad = c && Array.isArray(c.pontos) ? c.pontos.filter(function (p) { return p && p.id; }) : [];
    (R.todos ? cad.map(function (p) { return p.id; }) : R.pts).forEach(function (pid) {
      var p = cad.filter(function (x) { return x.id === pid; })[0]; if (!p) { l.push({ id: pid, nome: /^p\d{1,3}$/i.test(pid) ? pid : 'Ponto fora do cadastro', a: null, b: null, fora: 1 }); return; }
      var a = num(p.kmIni), b = num(p.kmFim); l.push({ id: pid, nome: String(p.nome || p.codigo || pid).trim(), a: a, b: b != null ? b : a, loc: a == null ? num(p.kmLocal) : null, obs: txt(p.obs, 300) });
    });
    if (!l.length) return [{ id: 'T', nome: 'Contrato inteiro', a: c ? num(c.kmIni) : null, b: c ? num(c.kmFim) : null, n: 1 }];
    l.sort(function (x, y) { return (x.a == null ? 1e6 : x.a) - (y.a == null ? 1e6 : y.a); });
    var ns = l.map(function (p) { var m = /^(?:p|pt|pc|ponto(?: cr[íi]tico)?)\s*[-.]?\s*0*(\d{1,3})$/i.exec(p.nome); return m ? Number(m[1]) : 0; }), us = {}; ns.forEach(function (n) { us[n] = 1; });
    l.forEach(function (p, i) { var n = ns[i]; if (n0) n = n0 + i; else if (!n) { n = i + 1; while (us[n]) n++; us[n] = 1; } p.n = n; if ((n0 && !p.fora) || ns[i]) p.nome = 'Ponto ' + (n < 10 ? '0' : '') + n; });
    return l;
  }
  var DOC18 = ['lau', 'lpf', 'lab', 'cro'];   // os PDFs da campanha de sondagem
  function limpa(x) {   // o que vem do banco: só o formato conhecido
    x = obj(x); var o = { ped: {}, pt: {}, tx: {}, fora: {} }, p = obj(x.ped);
    if (p.tem === 'sim' || p.tem === 'nao') o.ped.tem = p.tem; ['os', 'pz'].forEach(function (k) { if (txt(p[k], 160).trim()) o.ped[k] = txt(p[k], 160).trim(); });
    ['dt', 'ent'].forEach(function (k) { if (/^\d{4}-\d{2}-\d{2}$/.test(p[k])) o.ped[k] = p[k]; });
    if (FASES.some(function (z) { return z[0] === x.fase; })) o.fase = x.fase;
    if (TIPOS.some(function (z) { return z[0] === x.tp; })) o.tp = x.tp; if (txt(x.nm, 160).trim()) { o.nm = txt(x.nm, 160).trim(); if (typeof x.nmt === 'string' && /^[a-z]{3}$/.test(x.nmt)) o.nmt = x.nmt; } if (x.junto === 1) { o.junto = 1; if (txt(x.jp, 4000)) o.jp = txt(x.jp, 4000); } if (/^[\d.]{1,20}\|[\d.]{1,20}$/.test(x.mok)) o.mok = x.mok;
    if (txt(x.qd, 4e5).trim()) o.qd = txt(x.qd, 4e5); if (x.so === 1) o.so = 1; var ld = {}; DOC18.forEach(function (g) { var l = (Array.isArray(obj(x.ld)[g]) ? x.ld[g] : []).filter(function (z) { return typeof z === 'string' && z && z.length < 900; }); if (l.length) ld[g] = l; }); if (Object.keys(ld).length) o.ld = ld; if (typeof x.dv === 'string') o.dv = x.dv.slice(0, 60); if (typeof x.foi === 'string' && isFinite(Date.parse(x.foi))) o.foi = x.foi;
    var fu = []; Object.keys(obj(x.fu)).forEach(function (k) { var y = obj(x.fu[k]), z = { id: k, o: num(y.o) || 0 }; if (!/^[a-z0-9]{1,16}$/.test(k)) return; ['p', 'n', 'j', 'na', 'cl', 'us', 'xy'].forEach(function (a) { z[a] = txt(y[a], 160).trim(); }); if (!z.na && txt(y.nx, 1200).trim()) z.nx = txt(y.nx, 1200).trim(); ['m', 's', 'g', 'r', 'is', 'ex'].forEach(function (a) { var v = y[a] == null || y[a] === '' ? NaN : numBr(y[a]); z[a] = isFinite(v) && (v > 0 || (v === 0 && a === 'ex')) ? v : null; }); if (y.t === 1) z.t = 1; fu.push(z); });
    if (fu.length) o.fu = fu.sort(function (a, b) { return a.o - b.o || (a.id < b.id ? -1 : 1); });
    o.emp = {}; ['p1', 'p2', 'p3', 'nf', 'es'].forEach(function (k) { var t = txt(obj(x.emp)[k], 160).trim(); if (t) o.emp[k] = t; }); ['v1', 'v2', 'v3', 'nfv'].forEach(function (k) { var v = numPos(obj(x.emp)[k]); if (v != null) o.emp[k] = v; }); if (/^\d{4}-\d{2}-\d{2}$/.test(obj(x.emp).nfd)) o.emp.nfd = x.emp.nfd;
    if (typeof x.n0 === 'number' && x.n0 >= 1 && x.n0 < 900 && Math.floor(x.n0) === x.n0) o.n0 = x.n0;
    var fr = function (y) { var z = {}; Object.keys(obj(y)).forEach(function (k) { if (y[k] === 1) z[k] = 1; }); return z; }; o.fora = fr(x.fora); if (x.nac === 1) o.nac = 1;
    var fxs = function (y, fo) { var z = {}; Object.keys(fo).forEach(function (k) { var t = txt(obj(y)[k], 1200).trim(); if (t) z[k] = t; }); return z; }; o.fx = fxs(x.fx, o.fora);   // v477: a frase do que não tem (sem frase = tirado)
    Object.keys(obj(x.pt)).forEach(function (k) {
      var y = obj(x.pt[k]), ids = {}; o.pt[k] = { sol: txt(y.sol, 400).trim(), am: txt(y.am, 600).trim(), ar: numPos(y.ar), fora: fr(y.fora), fx: fxs(y.fx, fr(y.fora)),
        fotos: (Array.isArray(y.fotos) ? y.fotos : []).filter(function (z) { if (!z || typeof z.id !== 'string' || !z.id || ids[z.id]) return false; ids[z.id] = 1; return true; }).slice(0, MAXF).map(function (z) { var w = { id: z.id, km: num(z.km), d: /^\d{4}-\d{2}-\d{2}$/.test(z.d) ? z.d : '', t: txt(z.t, 120) }; if (num(z.la) != null && num(z.lo) != null) { w.la = z.la; w.lo = z.lo; } return w; }) };
    });
    Object.keys(obj(x.tx)).forEach(function (k) { var y = obj(x.tx[k]); if (y.sem === 1) { o.tx[k] = { sem: 1, por: txt(y.por, 80) }; if (typeof y.tp === 'string' && /^[a-z]{3}$/.test(y.tp)) o.tx[k].tp = y.tp; } else if (txt(y.t, 4e5).trim()) { o.tx[k] = { t: txt(y.t, 4e5).trim(), por: txt(y.por, 80) }; if (typeof y.h === 'string' && /^[0-9a-z]{1,8}$/.test(y.h)) o.tx[k].h = y.h; if (typeof y.tp === 'string' && /^[a-z]{3}$/.test(y.tp)) o.tx[k].tp = y.tp; } });
    return o;
  }
  function tipoAnx(g, pid) { return g + '-p' + String(pid).replace(/[^A-Za-z0-9]/g, '_').slice(0, 24); }   // sem "-123-" no meio: a chave do anexo termina em -<contrato>-<relatório>
  function pl(n, um, mais) { return n + ' ' + (n === 1 ? um : mais); }

  // ================================================================ a tela e o miolo (X = a ponte da supervisora.js)
  function tela(X) {
    var esc = X.esc, R9 = {}, B9 = {}, grav = false, gal = '', galT = false, GAL = {};
    function ck(iso, id) { return iso + '|' + id; }
    function cru0(iso, id) { return obj(obj(X.mes(iso).mont)[id]); }
    function onde(iso, id, ca) { return /^(fu\||ld$|dv$|nac$)/.test(ca) ? campo18(iso, id) : id; }   // em que registro o campo mora: o quadro dos furos é da campanha
    function campo18(iso, id) { var c = campDe(X.reg(id)); return c && c !== id && !cru0(iso, id).so ? c : id; }
    function cru(iso, id) { var c = campo18(iso, id); return c === id ? cru0(iso, id) : Object.assign({}, cru0(iso, id), { fu: obj(cru0(iso, c).fu), ld: cru0(iso, c).ld, nac: cru0(iso, c).nac, dv: cru0(iso, c).dv, foi: cru0(iso, c).foi }); }
    function base(iso, id) { return limpa(cru(iso, id)); }
    function rasc(iso, id) { return R9[ck(iso, id)] || {}; }
    var nt9 = null, T9 = {};
    function mudei() { return Object.keys(T9).length > 0 || Object.keys(R9).some(function (k) { return Object.keys(R9[k]).length > 0; }); }
    function le(o, ca) { var x = o, l = ca.split('|'); for (var i = 0; i < l.length && x != null; i++) x = x[l[i]]; return x; }
    function poe(o, ca, v) { var x = o, l = ca.split('|'), i; for (i = 0; i < l.length - 1; i++) x = x[l[i]] = obj(x[l[i]]); if (v == null || v === '') delete x[l[i]]; else x[l[i]] = v; }
    function vale(iso, id) { var o = JSON.parse(JSON.stringify(cru(iso, id))), r = rasc(iso, id); Object.keys(r).forEach(function (k) { poe(o, k, r[k]); }); return limpa(o); }   // o guardado com o que está sendo escrito por cima
    function muda(iso, id, ca, v) {
      var k = ck(iso, id), g = le(cru(iso, id), ca), r = R9[k] = R9[k] || {};
      if (JSON.stringify(v == null || v === '' || (Array.isArray(v) && !v.length) ? null : v) === JSON.stringify(g == null || g === '' || (Array.isArray(g) && !g.length) ? null : g)) { delete r[ca]; delete B9[k + '|' + ca]; } else { if (r[ca] === undefined) B9[k + '|' + ca] = sg(g); r[ca] = v; }   // B9: o que estava guardado quando a pessoa começou a mudar
      if (!Object.keys(r).length) delete R9[k]; X.mudou(mudei());
    }
    // o que conta para saber se o valor guardado mudou: o texto, os ids das fotos ou o valor simples (a ordem das chaves e a hora da gravação não contam)
    function sg(v) { return JSON.stringify(v == null || v === '' ? null : Array.isArray(v) ? v.map(function (z) { return z && z.id; }) : typeof v === 'object' ? (v.sem ? 1 : v.t === undefined ? JSON.stringify(v) : String(v.t || '')) : v); }
    function pode(iso) { return X.pode() && !X.entregue(iso); }
    function pt(m, pid) { return m.pt[pid] || { sol: '', am: '', ar: null, fora: {}, fx: {}, fotos: [] }; }
    function nU(v, un) { return Number(v).toLocaleString('pt-BR', { maximumFractionDigits: un === 'km' ? 3 : 2 }); }
    function kmE(v) { return Number(v).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 3 }); }   // extensão numa coluna: 1,10 e 1,125
    function n2(v) { return Number(v).toLocaleString('pt-BR', { maximumFractionDigits: 2 }); }
    function din(v) { return 'R$ ' + Number(v).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 }); }
    function tipo(q) { return TIPOS.filter(function (z) { return z[0] === q.m.tp; })[0] || null; }
    function junta(q) { return q.D.junto && q.m.junto && q.pts.length > 1 ? q.D.junto[1] : null; }   // o PDF único de todos os pontos
    function kmR(p) { return p.a == null ? (p.loc != null ? 'km local ' + X.km(p.loc) : '') : 'km ' + X.km(p.a) + (p.b != null && Math.abs(p.b - p.a) > 0.004 ? ' a ' + X.km(p.b) : ''); }
    function kmT(p) { return p.a == null ? (p.loc != null ? 'KM LOCAL ' + X.km(p.loc) : '') : 'KM ' + X.km(p.a) + (p.b != null && Math.abs(p.b - p.a) > 0.004 ? ' – ' + X.km(p.b) : ''); }
    function comKm(p) { return p.a != null && !(p.b - p.a > 0.004) && /\bkm\b/i.test(p.nome) && p.nome.indexOf(X.km(p.a)) >= 0; }   // o nome do local já diz o km: não repete
    function titPt(p) { return [comKm(p) ? '' : kmT(p), p.nome.toUpperCase()].filter(Boolean).join(' – '); }
    function ctx(id, iso, guardado) {
      var R = X.reg(id), c = R && R.ct ? X.ctX(R.ct) : null, m = guardado ? base(iso, id) : vale(iso, id);
      return !R ? null : { R: R, c: c, m: m, D: P[R.cod], pts: pontos(R, c, m.n0), k3: R.ct ? X.num3(R.ct) : '393', iso: iso, id: id };
    }
    // ---- os textos: o guardado; senão o do último mês deste produto; senão a sugestão do site (os dois últimos pedem um "está certo")
    function nomeT(q) { return q.m.nm || (q.m.tp === 'dro' ? tipo(q)[1] : ''); }   // P13: o nome do levantamento ou do ensaio
    function apres(q) {
      var R = q.R, n = q.pts.length, kms = q.pts.filter(function (p) { return p.a != null; }), num393 = X.numCt(X.ctX('ct-393') || { numero: '' });
      var onde = R.ct ? (q.pts[0].id === 'T' ? 'do Contrato ' + X.numCt(q.c || { numero: q.k3 }) : (n === 1 ? 'do ' + q.pts[0].nome.replace(/^Ponto/, 'ponto') : 'dos ' + n + ' pontos') + ' do Contrato ' + X.numCt(q.c || { numero: q.k3 })) : 'referente ao local “' + q.pts[0].nome + '”';
      var seg = q.pts[0].id === 'L' && /\bkm\s*\d/i.test(q.pts[0].nome) ? '' : kms.length ? ', ' + (kms.length === 1 && Math.abs(kms[0].b - kms[0].a) <= 0.004 ? 'no km ' + X.km(kms[0].a) : 'entre o km ' + X.km(Math.min.apply(null, kms.map(function (p) { return p.a; }))) + ' e o km ' + X.km(Math.max.apply(null, kms.map(function (p) { return p.b; })))) : '';
      return 'O Consórcio Magna-Enecon, formado pelas empresas MAGNA Engenharia Ltda. (líder do Consórcio), inscrita no CNPJ/MF sob o n° 33.980.905/0001-24, e ENECON Engenharia, inscrita no CNPJ/MF sob o n° 33.830.043/0001-53, que detém com esse Departamento o Contrato n° ' + num393 +
        ', cujo objeto são os Serviços Técnicos Especializados de Supervisão e Apoio à Fiscalização na Execução das Ações de Manutenção e Restauração Rodoviária – Lote Único, Unidade Local de Altamira/PA, vem, pela presente, apresentar o Relatório do Produto ' + R.cod + ' – ' + q.D.capa + (q.D.tipo && nomeT(q) ? ' (' + nomeT(q) + ')' : '') + ', ' + onde + seg + ', na BR-230/PA.';
    }
    function nomeVelho(q) { return !!(q.m.nm && q.m.tp && q.m.nmt && q.m.nmt !== q.m.tp); }   // o nome foi escrito para outro tipo de serviço
    function juntaVelha(q) { return !!(junta(q) && q.m.jp !== jpDe(q) && X.sit(anx(q, junta(q), null), q.id).ok); }   // a demanda ganhou ou perdeu ponto depois do PDF único
    function jpDe(q) { return q.pts.map(function (p) { return p.id; }).sort().join(','); }
    function txs(q) { var t9 = q.D.tipo ? tipo(q) : null, l = (t9 ? t9[3] : q.D.tx).slice(); if (t9 && t9[0] === 'dro' && (q.R.ct ? (q.c || {}).tipo === 'oae' : /^(oae|oac)$/.test((q.R.loc || {}).t))) l.splice(1, 0, 'ob'); if (!q.R.ct && q.R.puxa.tx) l.push('de'); return l; }
    function autoTx(q, k) { return k === 'ap' ? apres(q) : k === 'de' ? q.R.ds.map(function (x) { return x.tx || ''; }).filter(Boolean).join('\n') : ''; }   // os dois que o site monta com os dados da demanda
    function tx(q, k) {   // o texto que também pode vir em PDF (as especificações do projeto) deixa de faltar quando o PDF chega
      var x = tx0(q, k), g = q.D.alt && q.D.alt[k]; if (g && /falta|conf/.test(x.st) && X.sit(anx(q, docs(q).filter(function (z) { return z[0] === g; })[0], null), q.id).ok && !q.m.fora[g]) return { t: x.t, st: 'sem', pdf: 1 }; return x;
    }
    function tx0(q, k) {   // { t, st: 'ok' | 'conf' | 'sem' | 'falta', de }
      var s = q.m.tx[k], d = txDef(q.R.cod, k, q.m.tp), r = rasc(q.iso, q.id)['tx|' + k]; if (s && s.sem && k !== 'de' && q.D.tipo && q.m.tp && s.tp && s.tp !== q.m.tp) s = null;   // ficou de fora em outro tipo de serviço: volta a pedir
      if (s && s.sem) return { t: '', st: 'sem', por: s.por };
      if (s && q.D.tipo && k !== 'ap' && k !== 'de' && q.m.tp && s.tp && s.tp !== q.m.tp) return { t: s.t, st: 'conf', de: 'escrito para outro tipo de serviço (' + (TIPOS.filter(function (z) { return z[0] === s.tp; })[0] || ['', 'outro'])[1].toLowerCase() + ')' };
      if (s) return !r && s.h && s.h !== hash(autoTx(q, k)) ? { t: s.t, st: 'conf', de: 'os dados do relatório mudaram depois que ele foi escrito' } : { t: s.t, st: r ? 'edit' : 'ok', por: s.por };
      if (k === 'ap' || k === 'de') { var t = autoTx(q, k); return t ? { t: t, st: 'ok', auto: 1 } : { t: '', st: 'falta' }; }
      var a = SEU[k] ? null : X.antes(q.iso, function (ms, iso) { var o = obj(ms.mont), v = null; Object.keys(o).some(function (id) { if (id.indexOf(q.R.cod + '-') !== 0) return false; var w = limpa(o[id]), y = w.tx[k]; if (y && y.t && w.tp === q.m.tp) v = y.t; return !!v; }); return v; });
      if (a) return { t: a.v, st: 'conf', de: 'o de ' + X.mesNome(a.iso, true) };
      return d[2] ? { t: d[2], st: 'conf', de: 'sugerido pelo site' } : { t: '', st: 'falta' };
    }
    // a solução do ponto: a daqui; senão a do outro relatório do mesmo contrato no mês; senão a do último mês
    function sol(q, p) {
      var s = pt(q.m, p.id).sol; if (s) return { t: s, de: '' }; if (!q.R.ct || q.D.sol.n) return { t: '', de: '' };
      var acha = function (ms) { var o = obj(ms.mont), v = null; Object.keys(o).some(function (id) { if (id === q.id && ms === X.mes(q.iso)) return false; var p9 = P[id.slice(0, id.indexOf('-'))]; if (id.slice(id.indexOf('-')) !== q.id.slice(q.id.indexOf('-')) || !p9 || !p9.sol || p9.sol.n) return false;   /* a vazão do P17A não é solução */ v = (limpa(o[id]).pt[p.id] || {}).sol || null; return !!v; }); return v; };
      var a = acha(X.mes(q.iso)); if (a) return { t: a, de: 'a do outro relatório deste contrato' };
      a = X.antes(q.iso, acha); return a ? { t: a.v, de: 'a de ' + X.mesNome(a.iso, true), conf: 1 } : { t: '', de: '' };
    }
    // ---- o que se mede pelo tamanho (P17B em m², P17D em km): a soma dos pontos e a quantidade da medição têm de bater, ou alguém confere
    function medida(q) {
      var qt = q.R.ds.reduce(function (s, d) { return s + (Number(d.q) || 0); }, 0), o = { un: q.D.mede, q: Math.round(qt * 1e4) / 1e4, l: [], falta: 0, soma: 0 };
      q.pts.forEach(function (p) {
        if (q.D.fu) return; var v = q.D.mede === 'km' ? (p.a != null && p.b - p.a > 0.004 ? p.b - p.a : pt(q.m, p.id).ar) : pt(q.m, p.id).ar, au = false;
        if (v == null && q.D.mede === 'm²' && q.pts.length === 1 && qt > 0) { v = qt; au = true; } if (v == null) o.falta++; else o.soma += v; o.l.push({ p: p, v: v, auto: au });
      });
      if (q.D.fu) { var fr = furos(q), ou = 0; fr.irm.forEach(function (r) { if (r.cod === q.R.cod) r.ds.forEach(function (d) { ou += Number(d.q) || 0; }); }); o.soma = fr.soma; o.falta = fr.soma > 0 ? 0 : 1; o.meu = o.q; o.ou = Math.round(ou * 1e4) / 1e4; o.q = Math.round((qt + ou) * 1e4) / 1e4; qt = o.q; }   // dois relatórios do mesmo produto no mesmo lugar dividem os metros: a soma dos dois é que tem de bater
      o.soma = Math.round(o.soma * 1e4) / 1e4; o.dif = !o.falta && qt > 0 && Math.abs(o.soma - o.q) > 0.0051; o.chave = o.soma + '|' + o.q; o.ok = !o.dif || q.m.mok === o.chave; return o;
    }
    // P18: os furos da campanha. col = as colunas do quadro; falta = o que não deixa o relatório sair sem marca
    function furos(q) {
      var A = q.R.cod === '18A', l = q.m.fu || [], o = { l: l, soma: 0, tot: { m: 0, s: 0, g: 0, r: 0 }, falta: [], pts: [] }, rot = function (x, i) { return x.n || 'linha ' + (i + 1); };
      o.irm = A || !X.regs ? [] : X.regs().filter(function (r) { return P[r.cod].fu && r.cod !== '18A' && r.id !== q.id && !q.m.so && campDe(r) === campDe(q.R) && !cru0(q.iso, r.id).so; });   // os outros relatórios da mesma campanha
      if (q.R.ct) { var ids = {}, td = q.R.todos, R2; q.R.pts.forEach(function (p) { ids[p] = 1; }); o.irm.forEach(function (r) { if (r.todos) td = true; r.pts.forEach(function (p) { ids[p] = 1; }); }); R2 = pontos({ ct: q.R.ct, pts: Object.keys(ids), todos: td }, q.c, null); if (R2.length > 1 || l.some(function (x) { return x.p && !R2.some(function (p) { return p.id === x.p; }); })) o.pts = R2; }   // uma linha com ponto que saiu da demanda volta a pedir o ponto
      l.forEach(function (x) { ['m', 's', 'g', 'r'].forEach(function (k) { o.tot[k] += x[k] || 0; }); }); Object.keys(o.tot).forEach(function (k) { o.tot[k] = Math.round(o.tot[k] * 1e4) / 1e4; }); o.soma = o.tot[q.D.fu];
      var f = function (t, fn) { var z = l.map(function (x, i) { return fn(x) ? rot(x, i) : ''; }).filter(Boolean); if (z.length) o.falta.push(t + ': ' + z.join(', ')); };
      if (!l.length) o.falta.push('o quadro dos furos'); else { f('o nome do furo', function (x) { return !x.n; }); f('os metros', function (x) { return A ? x.m == null : x.s == null && x.g == null && x.r == null; }); if (o.pts.length) f('o ponto', function (x) { return !o.pts.some(function (p) { return p.id === x.p; }); }); if (A) { f('a jazida', function (x) { return !x.j; }); f('a classificação', function (x) { return !x.cl; }); f('o uso indicado', function (x) { return !x.us; }); }
        if (!o.falta.length && !(o.soma > 0)) o.falta.push('os metros ' + q.D.mat + ' (nenhum furo tem)'); }
      o.nac = !A && q.m.nac === 1 && l.every(function (x) { return !x.na && !x.nx; }); o.semNa = A || o.nac ? [] : l.map(function (x, i) { return x.na || x.nx ? '' : rot(x, i); }).filter(Boolean); return o;
    }
    function fuM(v) { return v == null ? '—' : Number(v).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 }); }
    function fuV(o, x, k) { return k === 'p' ? (o.pts.filter(function (p) { return p.id === x.p; })[0] || { nome: '—' }).nome : k === 'na' ? (isFinite(numBr(x.na)) && x.na ? fuM(numBr(x.na)) : x.na || (x.nx ? 'não encontrado' : '—')) : k === 'is' ? (x.is == null ? '—' : n2(x.is)) : FUN[k] ? fuM(x[k]) : x[k] || '—'; }
    function tabFu(q) {   // só as colunas que têm alguma coisa, mais a do produto; o total embaixo
      var o = furos(q), A = q.R.cod === '18A', ks = (A ? FUA : FUB).filter(function (k) { return /^(n|j|m|cl|us)$/.test(k) || k === q.D.fu || (k === 'na' && !o.nac) || o.l.some(function (x) { return x[k] != null && x[k] !== ''; }); }); if (o.pts.length) ks.splice(1, 0, 'p');
      var rows = o.l.map(function (x) { return ks.map(function (k) { return fuV(o, x, k); }); }), t = ks.map(function (k) { return k === 'n' ? 'TOTAL' : o.tot[k] != null ? fuM(o.tot[k]) : ''; }), al = {}; t.b = 1; if (o.l.length > 1) rows.push(t); ks.forEach(function (k, i) { if (/^(p|j|us)$/.test(k)) al[i] = 'l'; });
      return tab(ks.map(function (k) { return FU[k][1]; }), ks.map(function (k) { return FU[k][2]; }), rows, al);
    }
    // quadros que existem e nenhum relatório desta medição usa (o local mudou, a demanda saiu), e o do mês anterior do mesmo lugar
    function achados(q) {
      var A = q.R.cod === '18A', meu = campo18(q.iso, q.id), usa = {}, o = [], M9 = obj(X.mes(q.iso).mont), rs = X.regs ? X.regs() : [], suf = function (k) { return k.slice(k.indexOf('-') + 1); }, km = q.R.ct ? null : q.pts[0].a;
      var lin = function (m) { return limpa({ fu: obj(m).fu }).fu || []; }, dv = {}; Object.keys(M9).forEach(function (k) { if (typeof obj(M9[k]).dv === 'string') dv[M9[k].dv] = 1; });
      var pega = function (k, m, iso, de) { var l = lin(m), z = suf(k); if (l.length) o.push({ k: k, iso: iso, l: l, de: de, m: limpa(m), ct: /^r/.test(z) ? '393' : /^\d{3}$/.test(z) ? z : txt(m.ct, 12) || '393', pt: !!q.R.ct && z === suf(meu) }); };
      var a = X.antes(q.iso, function (ms) { var M = obj(ms.mont), k = lin(M[meu]).length ? meu : A && km != null ? Object.keys(M).filter(function (z) { return /^18A-r/.test(z) && obj(M[z]).km === km && lin(M[z]).length; })[0] : ''; return k ? { k: k, m: M[k] } : null; }); if (a && !dv[a.iso + '|' + a.v.k]) pega(a.v.k, a.v.m, a.iso, 'de ' + X.mesNome(a.iso, true));   // o quadro de outro mês é trazido uma vez só
      rs.forEach(function (r) { if (P[r.cod].fu) usa[campo18(q.iso, r.id)] = 1; });
      Object.keys(M9).forEach(function (k) { if (!(A ? /^18A-/ : /^18[B-D]?-/).test(k) || usa[k] || k === meu) return; var dn = rs.filter(function (r) { return r.id === k; })[0]; pega(k, M9[k], q.iso, dn ? 'que era só do P' + dn.cod : typeof M9[k].onde === 'string' ? M9[k].onde.slice(0, 120) : 'de outro local'); });
      return o.slice(0, 3);
    }
    // os PDFs que valem hoje para um quadro achado: { ld: por gaveta, foi: a hora (a do Drive) do último enviado lá }. sem: 1 = o Drive ainda está lendo, 2 = deu erro
    function pdfsDe(q, a) {
      var o = { ld: {}, foi: a.m.foi || '' }, sem = 0; (q.R.cod === '18A' ? ['lab', 'cro'] : ['lau', 'lpf']).forEach(function (g) {
        var s = X.sit({ t: 'anexo', nome: g, ct: a.ct, tp: g, camp: { k: a.k, ids: (a.m.ld || {})[g] || [], foi: a.m.foi || '', antes: a.iso !== q.iso ? a.iso : '' } }, q.id); if (s.erro) sem = 2; else if (s.lendo) sem = sem || 1; if (!s.ok) return;
        o.ld[g] = (s.arqs || []).map(function (f) { return f.id; }).filter(Boolean); if (!s.trazido) (s.arqs || []).forEach(function (f) { if (f.criado && (!o.foi || Date.parse(f.criado) > Date.parse(o.foi))) o.foi = f.criado; });
      }); return sem ? { sem: sem } : o;
    }
    function nProd(l) { var us = {}; return l.map(function (r) { return 'P' + r.cod; }).filter(function (x) { return us[x] ? false : (us[x] = 1); }).join(', ').replace(/, ([^,]*)$/, ' e $1'); }
    // P13: a empresa que fez, as três propostas e a nota. O Termo de Referência pede. v469: sem a empresa, o relatório sai com a marca amarela; as propostas e a nota só lembram
    function empresa(q) {
      var e = q.m.emp, l = [1, 2, 3].map(function (i) { return { n: e['p' + i] || '', v: e['v' + i] == null ? null : e['v' + i] }; }), f = [], np = l.filter(function (x) { return x.n && x.v != null; }).length;
      if (!l[0].n) f.push(q.D.emp.c); if (np < 3) f.push(np ? pl(3 - np, 'proposta', 'propostas') : 'as três propostas'); if (q.D.emp.nf && (!e.nf || !e.nfd || e.nfv == null)) f.push('a nota fiscal');
      return { l: l, falta: f, maior: l[0].v != null && l.slice(1).some(function (x) { return x.v != null && x.v < l[0].v - 0.004; }), nf: e.nf || '', nfd: e.nfd || '', nfv: e.nfv == null ? null : e.nfv };
    }
    // o quadro de quantidades do projeto: escrito aqui ou em PDF
    function quant(q) {
      var o = quads(q.m.qd), s = X.sit(anx(q, QTP, null), q.id), fr = !!q.m.fora.qtp; o.pdf = !fr && !!s.ok; o.sit = s;
      o.st = o.ruim.length ? 'ruim' : o.n || o.pdf ? 'ok' : fr ? 'fora' : s.lendo ? 'lendo' : s.erro ? 'erro' : s.aviso || q.D.qd === 1 || o.l.length ? 'falta' : 'opc'; return o;
    }
    var QTP = ['qtp', 'Quadro de quantidades em PDF', 'QUADRO DE QUANTIDADES', null, 2];
    function tabQd(l) { return tab(['CÓDIGO', 'DESCRIÇÃO', 'UN.', 'QUANTIDADE'], [90, 400, 60, 110], l.map(function (x) { var y = x.g ? ['', x.g, '', ''] : [x.c || '—', x.d, x.u, Number(x.q).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 4 })]; if (x.g) y.b = 1; return y; }), { 1: 'l' }); }
    // ---- as gavetas
    function anx(q, g, p) {   // o item do Word e a chave no Drive de um PDF: g = [chave, nome], p = o ponto (ou null, o do relatório todo)
      return { t: 'anexo', nome: g[1] + (p && q.pts.length > 1 ? ' · ' + p.nome : ''), ct: /^(osd|artp)$/.test(g[0]) ? '393' : q.k3, det: 'As páginas deste PDF entram aqui no PDF final.', tp: g[3] || (p ? tipoAnx(g[0], p.id) : g[0]), camp: q.D.fu && !p && /^(lau|lpf|lab|cro)$/.test(g[0]) ? { k: campo18(q.iso, q.id), ids: (q.m.ld || {})[g[0]] || [], foi: q.m.foi || '' } : undefined };
    }
    function gOpc(q, g) { return !!g[4] || (q.R.cod === '13' && !q.R.ct && !q.m.fora.rel && docs(q).some(function (d) { return d[0] === 'rel'; })); }   // P13 da rodovia com o relatório da empresa: o resultado já está nele
    function gavs(q, p) {
      var y = pt(q.m, p.id), l = [], ob = q.D.fotos === 1;
      if (q.D.fotos && q.R.puxa.fotos) { var fv = y.fora.ft || !y.fotos.length || !X.fotVe || X.entregue(q.iso) ? { n: 0 } : X.fotVe(q.R, p, y.fotos.map(function (z) { return z.id; }));   // v483: a foto escolhida que saiu da Galeria é falta
        l.push({ k: 'ft', nome: p.id === 'L' ? 'Fotos do local' : 'Fotos do ponto', n: y.fotos.length, sumiu: fv.n, st: y.fora.ft ? 'fora' : fv.lendo ? 'lendo' : fv.erro ? 'erro' : fv.n ? 'falta' : y.fotos.length ? 'ok' : ob ? 'falta' : 'opc' }); }
      q.D.gav.forEach(function (g) { if (junta(q) && g[0] === q.D.junto[0]) return; var it = anx(q, g, p), s = y.fora[g[0]] ? null : X.sit(it, q.id); l.push({ k: g[0], nome: g[1], it: it, sit: s, st: !s ? 'fora' : s.lendo ? 'lendo' : s.erro ? 'erro' : s.ok ? 'ok' : gOpc(q, g) && !s.aviso ? 'opc' : 'falta', pdf: 1 }); });
      return l;
    }
    function resumo(q, p) {
      var l = gavs(q, p), o = { l: l, pdf: 0, pdfOk: 0, falta: 0, faltaPdf: 0, lendo: 0, erro: 0 };
      l.forEach(function (g) { if (g.pdf && g.st !== 'fora' && g.st !== 'opc') { o.pdf++; if (g.st === 'ok') o.pdfOk++; if (g.st === 'falta') o.faltaPdf++; } if (g.st === 'falta') o.falta++; if (g.st === 'lendo') o.lendo = 1; if (g.st === 'erro') o.erro = 1; });
      if (q.D.am && !pt(q.m, p.id).am && !pt(q.m, p.id).fora.fol) { o.semAm = 1; o.falta++; }
      if (p.fora) o.falta++;   // o ponto não está mais no cadastro: o relatório não está completo
      return o;
    }
    function rotF(n) { return n === 1 ? 'falta 1' : 'faltam ' + n; }
    // os documentos que valem para o relatório inteiro: [chave, nome, título, tipo já conhecido dos anexos]
    function docs(q) {
      var u = q.R.puxa, l = [], emp = q.R.ds.some(function (d) { return d.fez === 'emp'; });
      if (junta(q)) l.push(junta(q));
      if (q.m.ped.tem === 'sim') l.push(['osd', 'Ordem de serviço do DNIT', 'ORDEM DE SERVIÇO']);
      if (q.R.ct) { if (u.diario) l.push(['rdo', 'Diário de obra', 'DIÁRIO DE OBRA', 'rdo']); if (u.ensaio) l.push(['ctrl', 'Controle tecnológico', 'CONTROLE TECNOLÓGICO', 'ctrl']); }
      else if (emp) { if (u.rel && !q.D.semRel) l.push(['rel', 'Relatório da empresa', 'RELATÓRIO DA EMPRESA']); if (u.nf && !q.D.emp) l.push(['nf', 'Nota fiscal e cotações', 'NOTA FISCAL E COTAÇÕES']); }
      if (q.D.cons) l.push(['par', 'Parecer ou laudo do consultor', 'PARECER TÉCNICO DO CONSULTOR'], ['cur', 'Currículos e propostas', 'CURRÍCULOS E PROPOSTAS', null, 1]);
      else if (q.D.emp) l.push(['nf', 'Nota fiscal e propostas', 'NOTA FISCAL E PROPOSTAS', null, 1]);
      if (q.D.fu) { if (q.R.cod === '18A') l.push(['lab', 'Folhas de ensaio do laboratório', 'ENSAIOS DE LABORATÓRIO'], ['cro', 'Croqui dos furos na jazida', 'CROQUI DOS FUROS', null, 1]); else l.push(['lau', 'Laudo de sondagem', 'LAUDO DE SONDAGEM'], ['lpf', 'Planta de localização dos furos', 'PLANTA DE LOCALIZAÇÃO DOS FUROS', null, 4]); }
      if (q.D.alt && q.D.alt.es) l.push(['esp', 'Especificações em PDF', 'ESPECIFICAÇÕES DE SERVIÇO A SER EXECUTADO', null, 2]);
      if (q.D.qd) l.push(QTP, ['orc', 'Orçamento da obra', 'ORÇAMENTO', null, /^(exe|be)$/.test(q.m.fase) ? 0 : 3]);   // o Termo de Referência mede o orçamento junto do projeto executivo (os 40%)
      if (q.D.art) l.push(['artp', 'ART do projeto', 'ART DO PROJETO']);
      return l;
    }
    var OPC = { 1: ['o Termo de Referência pede; não trava o relatório', 'lembrete'], 2: ['se não estiver escrito no site', 'opcional'], 3: ['entra com o projeto executivo', 'opcional'], 4: ['se não estiver no laudo; o Termo de Referência pede', 'lembrete'] };   // o PDF que não falta: por quê e o selo
    function docB(q, g) {
      var fr = !!q.m.fora[g[0]], s = fr ? null : X.sit(anx(q, g, null), q.id), st = !s ? 'fora' : s.lendo ? 'lendo' : s.erro ? 'erro' : s.ok ? 'ok' : g[4] && !s.aviso ? 'opc' : 'falta';
      return { k: 'mtd-' + g[0], nome: g[1], st: 'auto', det: st === 'ok' ? nPag(s) : st === 'fora' ? (q.m.fx[g[0]] ? 'não tem: a frase sai no lugar' : 'tirado deste relatório') : st === 'falta' ? 'PDF a enviar' : st === 'opc' ? OPC[g[4]][0] : st === 'lendo' ? 'procurando no Drive' : 'o Drive não respondeu', rot: st === 'ok' ? 'enviado' : st === 'fora' ? 'não tem' : st === 'falta' ? 'falta 1' : st === 'opc' ? OPC[g[4]][1] : st === 'lendo' ? 'lendo' : 'conferir', cls: { ok: 'ok', falta: 'lar', erro: 'lar', fora: 'cin', lendo: 'cin', opc: g[4] === 1 || g[4] === 4 ? 'az' : 'cin' }[st], mt: 1 };
    }
    function docVai(q, g) { if (q.m.fora[g[0]]) return false; if (!g[4]) return true; var s = X.sit(anx(q, g, null), q.id); return !!(s.ok || s.lendo || s.erro || s.aviso); }   // o lembrete sem PDF não vai para o Word
    function gavVai(q, p, g) { if (pt(q.m, p.id).fora[g[0]] || (junta(q) && g[0] === q.D.junto[0])) return false; if (!gOpc(q, g)) return true; var s = X.sit(anx(q, g, p), q.id); return !!(s.ok || s.lendo || s.erro || s.aviso); }
    function nPag(s) { var a = s.arqs || []; return a.length > 1 ? a.length + ' PDFs' : 'PDF · ' + X.tam(a.reduce(function (t, f) { return t + (f.tamanho || 0); }, 0)); }

    // ================================================================ os blocos da coluna, na ordem da prancha
    function blocos(id, iso) {
      var q = ctx(id, iso, true), s9 = X.ctX('ct-393') || { id: 'ct-393', numero: '393' }; if (!q) return [];
      if (q.R.ct && !q.c) return [{ c: { id: q.R.ct, numero: q.k3 }, k3: q.k3, falta: true, cd: { blocos: {}, mt: q }, bl: [{ k: 'cad', nome: 'Contrato', st: 'falta', det: 'o contrato desta demanda não está no cadastro do site (arquivado?)' }] }];
      var B = function (l, k, nome, st, det, o) { var b = { k: k, nome: nome, st: st, det: det, mt: 1 }; for (var y in o || {}) b[y] = o[y]; l.push(b); return b; }, A = [], PT = [], O = [], F = [], cd = { blocos: {}, mt: q };
      if (q.R.ct) X.carrega(q.R.ct); X.carrega('ct-393'); var esp = function (c) { return !X.dados(c) && !X.erro(c); };
      var pd = q.m.ped, osd = docs(q).filter(function (g) { return g[0] === 'osd'; })[0], so = osd ? X.sit(anx(q, osd, null), id) : null, fOs = so && !so.ok && !so.lendo && !so.erro && !q.m.fora.osd;
      B(A, 'mtped', 'Pedido do DNIT', 'auto', 'ordem de serviço e prazo', { rot: !pd.tem ? (q.D.cons ? 'lembrete' : 'opcional') : pd.tem === 'nao' ? 'sem pedido' : fOs ? 'falta 1' : 'preenchido', cls: !pd.tem && q.D.cons ? 'az' : !pd.tem || pd.tem === 'nao' ? 'cin' : fOs ? 'lar' : 'ok' });
      if (q.D.tipo) B(A, 'mttp', 'O que foi feito', !q.m.tp || !nomeT(q) ? 'mao' : nomeVelho(q) ? 'copia' : 'auto', !q.m.tp ? 'levantamento ou ensaio' : nomeT(q) || 'sem o nome que sai na capa', { rot: !q.m.tp || !nomeT(q) ? 'falta 1' : nomeVelho(q) ? 'conferir' : 'preenchido' });
      var k9 = ficha393().filter(function (x) { return !String(x[1] || '').trim(); }).map(function (x) { return x[0] === 'O.S.' ? x[0] : x[0].toLowerCase(); }), semMapa = q.R.puxa.mapa && !q.pts.some(function (p) { return p.a != null; });
      var lendo = esp('ct-393') || (q.R.ct && q.R.puxa.dados && esp(q.R.ct)), er9 = X.erro('ct-393') || (q.R.ct && q.R.puxa.dados && X.erro(q.R.ct));
      B(A, 'mtcap', q.R.puxa.mapa ? 'Capa, dados, apresentação e mapa' : 'Capa, dados e apresentação', k9.length || semMapa ? 'mao' : 'auto', q.R.ct && q.R.puxa.dados ? 'fichas do 393 e do ' + q.k3 : 'ficha do 393', { lendo: lendo, naoLeu: !!er9, rot: k9.length || semMapa ? rotF(k9.length + (semMapa ? 1 : 0)) : null });
      if (k9.length || semMapa) A[A.length - 1].det = [k9.length ? 'sem ' + k9.join(', ').replace(/, ([^,]*)$/, ' e $1') + ' na ficha do 393' : '', semMapa ? 'sem km para o mapa' : ''].filter(Boolean).join(' · ');
      var ts = txs(q).map(function (k) { return tx(q, k); }), tF = ts.filter(function (t) { return t.st === 'falta'; }).length, tC = ts.filter(function (t) { return t.st === 'conf'; }).length;
      B(A, 'mttx', 'Textos do relatório', tF ? 'mao' : tC ? 'copia' : 'auto', pl(ts.length, 'texto', 'textos') + (tC ? ' · ' + tC + ' para conferir' : ''), { rot: tF ? rotF(tF) : tC ? 'conferir' : 'pronto' });
      if (q.D.sol) { var sF = q.pts.filter(function (p) { return !sol(q, p).t; }).length, sC = q.pts.filter(function (p) { return sol(q, p).conf; }).length; B(A, 'mtsol', q.D.am ? 'Quadro dos pontos estudados' : q.D.sol.bl || 'Quadro das soluções', sF ? 'mao' : sC ? 'copia' : 'auto', (q.pts.length === 1 ? 'uma linha' : 'uma linha por ponto') + (sC ? ' · ' + sC + ' de outro mês' : ''), { rot: sF ? rotF(sF) : sC ? 'conferir' : 'automático' }); }
      if (q.D.mede && !q.D.fu) { var md = medida(q); B(A, 'mtmed', md.un === 'km' ? 'Trecho estudado' : 'Quadro das áreas', md.falta ? 'mao' : md.ok ? 'auto' : 'copia', md.falta ? (md.un === 'km' ? 'extensão de local sem km inicial e final' : 'área de cada local, em m²') : nU(md.soma, md.un) + ' ' + md.un + (md.dif ? ' · a medição cobra ' + nU(md.q, md.un) : ''), { rot: md.falta ? rotF(md.falta) : !md.ok ? 'conferir' : md.dif ? 'conferido' : 'automático' }); }
      q.pts.forEach(function (p) {
        var r = resumo(q, p), gF = r.l.filter(function (g) { return g.k === 'ft'; })[0] || {}, fF = gF.st === 'falta', nS = gF.sumiu || 0;
        B(PT, 'mtp-' + p.id, p.nome + (kmR(p) && p.id !== 'T' && !comKm(p) ? ' · ' + kmR(p) : ''), p.fora || fF || r.semAm ? 'mao' : 'auto', p.fora ? 'não está mais no cadastro do ' + q.k3 : r.pdf ? r.pdfOk + ' de ' + pl(r.pdf, 'PDF', 'PDFs') : junta(q) ? 'no PDF de todos os pontos' : q.D.gav.length ? 'sem PDF' : 'fotos opcionais', { rot: r.falta ? rotF(r.falta) : r.lendo ? 'lendo' : r.erro ? 'conferir' : 'completo', cls: r.falta || r.erro ? 'lar' : r.lendo ? 'cin' : 'ok', lendo: gF.st === 'lendo', naoLeu: gF.st === 'erro', oque: [fF ? 'as fotos' : '', r.semAm ? 'as amostras' : ''].filter(Boolean).join(' e ') });
        if (fF || r.semAm) PT[PT.length - 1].det += (nS ? ' · ' + pl(nS, 'foto escolhida saiu', 'fotos escolhidas saíram') + ' da Galeria' : '') + (fF && !nS || r.semAm ? ' · sem ' + [fF && !nS ? 'fotos' : '', r.semAm ? 'amostras' : ''].filter(Boolean).join(' e sem ') : '');
        else if (gF.st === 'erro') PT[PT.length - 1].det += ' · não deu para ler a Galeria';
      });
      if (junta(q)) { var jB = docB(q, junta(q)); if (juntaVelha(q)) { jB.st = 'copia'; jB.rot = 'conferir'; jB.cls = 'az'; jB.det = 'os pontos da demanda mudaram: o PDF tem todos?'; } PT.push(jB); }
      if (q.D.emp) { var em = empresa(q); B(O, 'mtemp', q.D.emp.bl, em.l[0].n ? 'auto' : 'mao', !em.l[0].n ? 'falta ' + q.D.emp.q : em.maior ? 'há proposta menor que a escolhida' : em.falta.length ? 'sem ' + em.falta.join(', ').replace(/, ([^,]*)$/, ' e $1') : em.l[0].n, { rot: !em.l[0].n ? 'falta 1' : em.falta.length || em.maior ? 'lembrete' : 'preenchido', cls: !em.l[0].n ? 'lar' : em.falta.length || em.maior ? 'az' : 'ok' }); }
      if (q.D.fu) { var ff = furos(q), mf = medida(q), nf9 = ff.falta.length; B(O, 'mtfu', q.R.cod === '18A' ? 'Quadro das amostras' : 'Quadro dos furos', nf9 ? 'mao' : mf.ok ? 'auto' : 'copia', !ff.l.length ? 'uma linha por furo' : pl(ff.l.length, 'linha', 'linhas') + ' · ' + nU(ff.soma, 'm') + ' m' + (q.D.mat ? ' ' + q.D.mat : '') + (nf9 ? ' · falta completar' : mf.dif ? ' · a medição cobra ' + nU(mf.q, 'm') + ' m' : ''), { rot: nf9 ? rotF(nf9) : !mf.ok ? 'conferir' : mf.dif ? 'conferido' : 'preenchido' }); }
      if (q.D.qd) { var qq = quant(q); B(O, 'mtqd', 'Quadro de quantidades', /falta|ruim/.test(qq.st) ? 'mao' : 'auto', qq.st === 'ruim' ? pl(qq.ruim.length, 'linha', 'linhas') + ' para corrigir' : qq.n ? pl(qq.n, 'serviço', 'serviços') + (qq.pdf ? ' e o PDF' : '') : qq.pdf ? 'em PDF' : qq.st === 'fora' ? 'não entra neste relatório' : qq.st === 'lendo' ? 'procurando no Drive' : qq.st === 'erro' ? 'o Drive não respondeu' : qq.st === 'opc' ? 'se não estiver no relatório da projetista' : 'colar do Excel ou enviar em PDF', { rot: { ruim: 'conferir', ok: 'preenchido', fora: 'não se aplica', lendo: 'lendo', erro: 'conferir', falta: 'falta 1', opc: 'opcional' }[qq.st], cls: { ruim: 'lar', ok: 'ok', erro: 'lar', falta: 'lar' }[qq.st] || 'cin' }); }
      if (q.R.ct && q.R.puxa.serv) { var sv = servs(q); B(O, 'mtserv', 'Serviços medidos no mês', sv.st === 'falta' ? 'mao' : 'auto', sv.det, { lendo: sv.st === 'lendo', naoLeu: sv.st === 'erro' }); }
      if (q.R.ct && q.R.puxa.chuva) X.chuva(q.c, iso, O, cd);
      var ds = docs(q); ds.forEach(function (g) { if (/^(rdo|ctrl|rel|nf|par|cur|esp|orc|lau|lpf|lab|cro)$/.test(g[0])) O.push(docB(q, g)); });
      var fz = [q.D.fase && !q.m.fase ? 'a fase do projeto' : '', q.m.ped.ent ? '' : 'a data da entrega'].filter(Boolean); B(F, 'mtent', 'Quadro da entrega', fz.length ? 'mao' : 'auto', fz.length ? 'falta dizer ' + fz.join(' e ') : 'soma desde o começo do contrato', { rot: fz.length ? rotF(fz.length) : null });
      ds.forEach(function (g) { if (g[0] === 'artp') F.push(docB(q, g)); });
      var G = [{ c: s9, k3: '393', tit: 'ABERTURA', sub: 'IGUAL EM TODOS', cd: cd, bl: A }, { c: q.c || s9, k3: q.k3, tit: q.R.ct ? (q.pts[0].id === 'T' ? 'CONTRATO' : 'PONTOS') : 'LOCAL', sub: q.R.ct ? 'DO CADASTRO DO ' + q.k3 : 'DA RODOVIA', cd: cd, bl: PT }];
      if (O.length) G.push({ c: q.c || s9, k3: q.k3, tit: q.D.fu ? (q.R.cod === '18A' ? 'JAZIDA' : 'SONDAGEM') : q.D.qd ? 'DO PROJETO' : q.R.ct && !q.D.emp ? 'DA OBRA' : 'DOCUMENTOS', sub: q.D.fu ? (q.R.cod === '18A' ? 'AS AMOSTRAS E OS ENSAIOS' : 'OS FUROS E O LAUDO') : q.D.qd ? 'QUANTIDADES, ORÇAMENTO E DOCUMENTOS' : q.D.cons ? 'O PARECER E O QUE A DEMANDA PUXA' : q.D.emp ? 'A EMPRESA E O QUE A DEMANDA PUXA' : 'O QUE A DEMANDA PUXA', cd: cd, bl: O });
      G.push({ c: s9, k3: '393', tit: 'FECHO', sub: 'SOMANDO DESDE O COMEÇO DO CONTRATO', cd: cd, bl: F }); return G;
    }
    // "10 pontos · 4 completos · 7 PDFs faltam"
    function sub(id, iso) {
      var q = ctx(id, iso, true); if (!q || (q.R.ct && !q.c)) return ''; var ok = 0, fp = 0, ld = 0;
      q.pts.forEach(function (p) { var r = resumo(q, p); if (!r.falta && !r.lendo && !r.erro) ok++; fp += r.faltaPdf; if (r.lendo) ld = 1; });
      docs(q).forEach(function (g) { if (q.m.fora[g[0]]) return; var s = X.sit(anx(q, g, null), id); if (s.lendo) ld = 1; else if (!s.ok && !s.erro && !(g[4] && !s.aviso)) fp++; });
      return (q.pts.length === 1 ? '' : q.pts.length + ' pontos · ') + pl(ok, 'completo', 'completos') + ' · ' + (ld ? 'procurando no Drive…' : fp ? '<b class="sup-falta">' + pl(fp, 'PDF falta', 'PDFs faltam') + '</b>' : 'nenhum PDF falta');
    }
    function servs(q) {
      var r = X.dados(q.R.ct); if (!r) return X.erro(q.R.ct) ? { st: 'erro', det: 'não deu para ler o SIAC do ' + q.k3 } : { st: 'lendo', det: 'lendo o SIAC…' };
      var sv = r.base && r.base.siac && r.base.siac.servicos, n = null; if (sv && sv.itens && sv.med) Object.keys(sv.med).map(Number).sort(function (a, b) { return a - b; }).forEach(function (k) { var m = sv.med[k]; if (String(m.ini || '').slice(0, 7) === q.iso.slice(0, 7) || String(m.fim || '').slice(0, 7) === q.iso.slice(0, 7)) n = k; });
      if (n == null) return { st: 'falta', det: 'o ' + q.k3 + ' não tem os serviços de ' + X.mesNome(q.iso, true) + ' no SIAC do site' };
      var l = X.serv14(sv, n).filter(function (o) { return o.ql; }); return { st: 'ok', n: n, l: l, det: n + 'ª medição · ' + pl(l.length, 'serviço', 'serviços') };
    }
    function ficha393() {
      var c = X.ctX('ct-393') || {}, t = X.txt393(), ini = X.prazo(c, 'ini'), fim = X.prazo(c, 'exec'), d = X.dias(ini, fim);
      return [['RODOVIA', 'BR-230/PA'], ['TRECHO', t.tre], ['SUBTRECHO', t.sub], ['SEGMENTO', t.seg], ['CONTRATO', X.numCt(c)], ['EXTENSÃO', t.ext ? X.km(t.ext) + ' KM' : ''], ['EMPRESA', 'CONSÓRCIO MAGNA/ENECON'], ['O.S.', X.dBr(ini)], ['PRAZO', d ? Number(d).toLocaleString('pt-BR') + ' DIAS (ATÉ ' + X.dBr(fim) + ')' : ''], ['LOTE', 'ÚNICO'], ['OBJETO', t.obj]];
    }

    // ================================================================ o miolo do Word, na ordem dos relatórios enviados
    // o km do SNV não acompanha o desenho da pista neste segmento (mais de 5% de diferença): a coordenada pelo km sairia no lugar errado
    function torto(s) { var e = s.kmFim - s.kmIni; return s.comprimentoGeometria > 0 && e > 0 && Math.abs(s.comprimentoGeometria - e) / e > 0.05; }
    function semCoord(q) { return X.eixo && (X.eixo().linha || []).length ? q.pts.filter(function (p) { return p.a != null && (!coord(p.a) || !coord(p.b)); }) : []; }
    // a coordenada de um km pelo eixo do SNV: [latitude, longitude] como no quadro do traçado dos relatórios enviados (-3,806003). '' = sem eixo ou km fora dele
    function coord(k) {
      var L = (X.eixo ? X.eixo().linha : []) || [], i, a, b, t, f = function (v) { return Number(v).toFixed(6).replace('.', ','); };
      if (k == null || !isFinite(k)) return null;
      var sg9 = X.snv().filter(function (s) { return k >= s.kmIni - 1e-6 && k <= s.kmFim + 1e-6; }); if (sg9.length && sg9.every(torto)) return null;
      for (i = 0; i < L.length - 1; i++) { a = L[i]; b = L[i + 1]; if (a[2] <= k && k <= b[2]) { t = b[2] === a[2] ? 0 : (k - a[2]) / (b[2] - a[2]); return [f(a[1] + t * (b[1] - a[1])), f(a[0] + t * (b[0] - a[0]))]; } }
      return null;
    }
    // P13: o quadro do traçado, com as coordenadas do começo e do fim de cada local
    function tracado(q) {
      var ex = 0, ls = q.pts.map(function (p, i) { var seg = p.a != null && p.b - p.a > 0.004, c1 = coord(p.a) || ['—', '—'], c2 = (seg && coord(p.b)) || ['—', '—']; if (seg) ex += p.b - p.a; return [i + 1, p.nome, snv(p) || '—', p.a == null ? '—' : X.km(p.a), c1[0], c1[1], seg ? X.km(p.b) : '—', c2[0], c2[1], seg ? X.km(p.b - p.a) : '—']; });
      if (q.pts.length > 1) { var tt = ['', 'TOTAL', '', '', '', '', '', '', '', ex > 0.004 ? X.km(ex) : '—']; tt.b = 1; ls.push(tt); }
      return tab(['Nº', q.R.ct ? 'PONTO' : 'LOCAL', 'SNV', 'KM INICIAL', 'LATITUDE', 'LONGITUDE', 'KM FINAL', 'LATITUDE', 'LONGITUDE', 'EXT. (KM)'], [30, 96, 84, 58, 74, 78, 58, 74, 78, 52], ls, { 1: 'l' });
    }
    function tab(cab, w, rows, al) {
      var L = [{ h: 26, cels: cab.map(function (t, k) { return { c: k, t: t, b: 1, fill: '#1F3864', cor: '#FFFFFF' }; }) }];
      rows.forEach(function (r) { L.push({ cels: r.map(function (t, k) { return { c: k, t: String(t == null ? '' : t), al: (al || {})[k] || null, b: r.b ? 1 : 0, fill: r.b ? '#D9E2F3' : null }; }) }); });
      return X.montaMod(w, L, 'Arial');
    }
    function snv(p) {
      if (p.a == null) return ''; var l = X.snv().filter(function (s) { return p.b - p.a > 0.004 ? s.kmIni < p.b - 1e-6 && s.kmFim > p.a + 1e-6 : p.a >= s.kmIni - 1e-6 && p.a < s.kmFim; }).map(function (s) { return s.codigo; });
      return l.length > 1 ? l[0] + ' a ' + l[l.length - 1] : l[0] || '';
    }
    function corpo(bs, rf) {
      var C = [], q = bs[0] && bs[0].cd && bs[0].cd.mt; if (!q || bs[0].falta) return [{ t: 'h1', x: 'DADOS DO CONTRATO' }, { t: 'mao', x: 'o contrato desta demanda não está no cadastro do site', mt: 1 }];
      var R = q.R, u = R.puxa, m = q.m, ano = rf.iso.slice(0, 4), fonte = '. Fonte: Consórcio Magna/Enecon (' + ano + ').', um = q.pts.length === 1;
      var H = function (n, t, o) { var it = { t: 'h' + n, x: t }; for (var y in o || {}) it[y] = o[y]; C.push(it); }, MAO = function (t) { C.push({ t: 'mao', x: t, mt: 1, bl: 1 }); }, PP = function (t, o) { String(t).split(/\n+/).forEach(function (l) { if (l.trim()) { var it = { t: 'p', x: l.trim() }; for (var y in o || {}) it[y] = o[y]; C.push(it); } }); };
      var TB = function (leg, mod, larg) { C.push({ t: 'leg', x: leg + fonte }, { t: 'tab', m: mod, cab: 1, larg: larg }); };
      var TX9 = function (k, n, tit) {   // um texto com o título dele
        var x = tx(q, k), d = txDef(R.cod, k, q.m.tp); if (x.st === 'sem') return false; H(n, tit || d[1]);
        if (x.st === 'falta') MAO('o texto "' + d[0] + '"'); else { PP(x.t); if (x.st === 'conf') C.push({ t: 'mao', x: 'conferir: o texto "' + d[0] + '" (' + x.de + ')', mt: 1, bl: 1 }); } return true;
      };
      var ANX = function (g, p) { C.push(anx(q, g, p)); };
      H(1, 'DADOS DO CONTRATO'); C.push({ t: 'caixa', ln: ficha393() });
      if (R.ct && u.dados) { var cc = q.c; H(2, 'CONTRATO DA OBRA'); C.push({ t: 'caixa', ln: [['CONTRATO', X.numCt(cc)], ['EMPRESA', String(cc.executora || '').split(' (')[0].toUpperCase()], ['OBJETO', cc.objeto || ''], ['SEGMENTO', cc.kmIni != null ? 'KM ' + X.km(cc.kmIni) + ' AO KM ' + X.km(cc.kmFim) : ''], ['INÍCIO', X.dBr(X.prazo(cc, 'ini'))], ['TÉRMINO', X.dBr(X.prazo(cc, 'exec'))], ['VALOR', X.valor(cc)]].filter(function (x) { return String(x[1] || '').trim(); }) }); }
      if (!R.ct && u.dados) { var L = R.loc || {}, p0 = q.pts[0]; H(2, 'DADOS DO LOCAL'); C.push({ t: 'caixa', ln: [['LOCAL', p0.nome.toUpperCase()], ['TIPO', { oae: 'PONTE (OAE)', oac: 'BUEIRO (OAC)', ero: 'EROSÃO', tre: 'TRECHO' }[L.t] || ''], ['KM', kmT(p0).replace(/^KM /, '')], ['SNV', snv(p0)]].filter(function (x) { return x[1]; }) }); }
      q.pts.forEach(function (p) { if (p.fora) MAO('o ' + p.nome.replace(/^P/, 'p') + ' não está mais no cadastro do ' + q.k3 + ': tire-o da demanda, em Nossa medição'); });
      TX9('ap', 1); if (txs(q).indexOf('de') >= 0) TX9('de', 2);
      if (u.mapa) {
        H(1, 'MAPA DE SITUAÇÃO E LOCALIZAÇÃO');
        if (q.pts.some(function (p) { return p.a != null; })) C.push({ t: 'mapa', ct: 'mt:' + q.id, pts: q.pts.map(function (p) { return [p.nome, p.a, p.b]; }) }, { t: 'leg', tipo: 'Figura', x: 'Mapa de situação ' + (um ? 'do local' : 'dos ' + q.pts.length + ' pontos') + fonte });
        else MAO('o mapa de situação (o local não tem km no cadastro)');
      }
      var coo = q.D.coo && q.pts.some(function (p) { return coord(p.a); });   // v470: projetos e hidrologia levam a coordenada no lugar da extensão
      var quadro = function () {
        var cab = ['Nº', q.R.ct ? 'PONTO' : 'LOCAL', 'KM INICIAL', 'KM FINAL', 'EXT. (KM)', 'SNV'], w = [36, 110, 72, 72, 62, 100]; if (coo) { cab.splice(4, 1, 'LATITUDE', 'LONGITUDE'); w = [30, 96, 62, 62, 76, 80, 90]; } if (q.D.sol) { cab.push((q.D.sol.n || 'Solução adotada').toUpperCase()); w.push(200); } if (q.D.am) { cab.push('AMOSTRAS (ESTACA)'); w.push(130); } var mK = q.D.mede === 'km' ? medida(q) : null, mA = q.D.mede === 'm²' ? medida(q) : null; if (mA) { cab.push('ÁREA (M²)'); w.push(96); }
        var ls = q.pts.map(function (p, i) { var s = q.D.sol ? sol(q, p).t : '', a = pt(m, p.id), l = [String(i + 1), p.nome, p.a != null ? X.km(p.a) : '—', p.b != null && p.b - p.a > 0.004 ? X.km(p.b) : '—', p.a != null && p.b - p.a > 0.004 ? (mK ? kmE : X.km)(p.b - p.a) : mK && mK.l[i].v != null ? kmE(mK.l[i].v) : '—', snv(p) || '—'], c9 = coo ? coord(p.a) || ['—', '—'] : null; if (c9) l.splice(4, 1, c9[0], c9[1]); if (q.D.sol) l.push(s || '—'); if (q.D.am) l.push(a.fora.fol ? 'sem ensaio' : a.am || '—'); if (mA) l.push(mA.l[i].v == null ? '—' : n2(mA.l[i].v)); return l; });
        if (q.D.tot && !um) { var kE = q.pts.reduce(function (s, p) { return s + (p.a != null ? Math.max(0, p.b - p.a) : 0); }, 0), tt = ['', 'TOTAL', '', '', mK ? (mK.falta ? '—' : kmE(mK.soma)) : kE > 0.004 ? X.km(kE) : '—', '']; if (mA) tt.push(mA.falta ? '—' : n2(mA.soma)); tt.b = 1; ls.push(tt); }
        return tab(cab, w, ls, mA ? { 1: 'l' } : coo ? { 1: 'l', 7: 'l' } : { 1: 'l', 6: 'l', 7: 'l' });
      };
      var semSol = function () { var f = q.D.sol ? q.pts.filter(function (p) { return !sol(q, p).t; }).map(function (p) { return p.nome; }) : []; if (f.length) MAO((q.D.sol.n ? 'a ' + q.D.sol.n.toLowerCase() : 'a solução adotada') + ': ' + f.join(', '));
        var fc = q.D.sol ? q.pts.filter(function (p) { return sol(q, p).conf; }) : []; if (fc.length) MAO('conferir: a solução de outro mês: ' + fc.map(function (p) { return p.nome; }).join(', ')); };
      var NX = function (n, tit, t, o) { H(n, tit, o); PP(t); }, temX = function (p) { var y = pt(m, p.id); return (u.fotos && y.fotos.length && !y.fora.ft) || (q.D.fotos && u.fotos && y.fora.ft && y.fx.ft) || q.D.gav.some(function (g) { return gavVai(q, p, g) || gavX(p, g); }); };   // v477
      var gavX = function (p, g) { return !(junta(q) && g[0] === q.D.junto[0]) && pt(m, p.id).fx[g[0]] || ''; }, ftVai = function (p) { var y = pt(m, p.id); return y.fora.ft ? !!y.fx.ft : y.fotos.length > 0; };
      var fotos = function (p, n, quebra) {
        var y = pt(m, p.id); if (q.D.fotos && u.fotos && y.fora.ft && y.fx.ft) return NX(n, 'FOTOS DO SEGMENTO' + (um ? '' : ' – ' + titPt(p)), y.fx.ft, quebra ? { quebra: 1 } : null); if (!q.D.fotos || !u.fotos || y.fora.ft || (q.D.fotos === 2 && !y.fotos.length)) return; H(n, 'FOTOS DO SEGMENTO' + (um ? '' : ' – ' + titPt(p)), quebra ? { quebra: 1 } : null);
        if (!y.fotos.length) return MAO('as fotos: ' + p.nome);
        for (var i = 0; i < y.fotos.length; i += 6) { var ln = []; for (var j = i; j < Math.min(i + 6, y.fotos.length); j += 2) ln.push([j, j + 1].map(function (k) { var f = y.fotos[k]; if (!f) return null; var png = function () { return X.foto(f.id, R, p); }; png._rev = f.id; return { rot: 'FOTO ' + ('00' + (k + 1)).slice(-3), leg: [f.km != null ? 'km ' + X.km(f.km) : '', R.cod === '13' && f.la != null ? f.la.toFixed(6).replace('.', ',') + ' / ' + f.lo.toFixed(6).replace('.', ',') : '', f.d ? X.dBr(f.d) : '', f.t].filter(Boolean).join(' · '), png: png }; })); C.push({ t: 'fotos', cab: titPt(p), ln: ln, emb: 1, quebra: i > 0 }); }
      };
      var confMed = function () {   // P17B, P17D e P18: o levantado e o cobrado
        var x = medida(q); if (q.D.fu) { if (x.ou > 0) PP('Este relatório cobra ' + nU(x.meu, 'm') + ' m; os outros ' + nU(x.ou, 'm') + ' m estão em outro relatório do Produto ' + R.cod + ' desta medição.'); if (!x.dif) return; PP('Nesta medição ' + (x.q < 2 ? 'é cobrado ' : 'são cobrados ') + nU(x.q, 'm') + ' m; o quadro soma ' + nU(x.soma, 'm') + ' m' + (q.D.mat ? ' ' + q.D.mat : '') + '.'); if (!x.ok) MAO('conferir: a quantidade da medição (' + nU(x.q, 'm') + ' m) é diferente da soma do quadro dos furos (' + nU(x.soma, 'm') + ' m)'); return; }
        if (x.falta) return MAO(x.un === 'km' ? 'a extensão estudada (km): ' + x.l.filter(function (y) { return y.v == null; }).map(function (y) { return y.p.nome; }).join(', ') : 'a área levantada (m²): ' + x.l.filter(function (y) { return y.v == null; }).map(function (y) { return y.p.nome; }).join(', '));
        if (!x.dif) return; var a9 = nU(x.q, x.un) + ' ' + x.un, b9 = nU(x.soma, x.un) + ' ' + x.un, f9 = x.un === 'km' ? 'estudado' : 'levantado'; PP('Nesta medição ' + (x.q < 2 ? 'é cobrado ' : 'são cobrados ') + a9 + (x.q < x.soma ? (x.soma < 2 ? ' de ' + b9 + ' ' + f9 : ' dos ' + b9 + ' ' + f9 + 's') + '.' : '; ' + (um ? 'o local da tabela tem ' : 'os locais da tabela somam ') + b9 + '.')); if (!x.ok) MAO('conferir: a quantidade da medição (' + a9 + ') é diferente da soma dos locais (' + b9 + ')');
      };
      var notaCoo = function () { var v = (X.eixo && X.eixo().versao) || ''; PP('As coordenadas são aproximadas, calculadas pelo km de cada local no eixo da rodovia do Sistema Nacional de Viação' + (v ? ' (SNV ' + v + ')' : '') + '.' + (semCoord(q).length ? ' O traço (—) indica km em que o eixo do SNV não permite esse cálculo.' : '')); };
      var locais = function (n, tit) { H(n, tit.toUpperCase()); if (coo) notaCoo(); TB(tit, quadro()); semSol(); };
      var doc = function (k) { ds0.forEach(function (g) { if (g[0] !== k) return; if (m.fx[k]) NX(1, g[2], m.fx[k]); else if (docVai(q, g)) { H(1, g[2]); ANX(g, null); } }); }, ds0 = docs(q);
      var temG = temX;
      var porLocal = function (tit) { if (um) { fotos(q.pts[0], 1); gav(q.pts[0], 1, true); } else   /* um local só: sem a página divisória */ q.pts.forEach(function (p) { if (temG(p)) { H(1, tit + ' – ' + titPt(p), { abre: 1 }); gav(p, 2); } }); };
      var projeto = function () {   // o quadro de quantidades e o orçamento
        var x = quant(q); if (x.n || x.ruim.length || x.st === 'falta') { H(1, 'QUANTIDADES'); if (x.n) TB('Quadro de quantidades', tabQd(x.l)); if (x.ruim.length) MAO('conferir: ' + pl(x.ruim.length, 'linha', 'linhas') + ' do quadro de quantidades que o site não conseguiu ler'); if (x.st === 'falta') MAO('o quadro de quantidades'); }
        doc('qtp'); doc('orc');
      };
      var juntoW = function () { if (m.fx[junta(q)[0]]) return NX(1, junta(q)[2], m.fx[junta(q)[0]]); if (!docVai(q, junta(q))) return; H(1, junta(q)[2]); if (juntaVelha(q)) MAO('conferir: os pontos da demanda mudaram; o PDF de todos os pontos precisa ter os ' + q.pts.length); ANX(junta(q), null); };
      var porPt = function (tit, fn) { var l = q.pts.filter(fn); if (!l.length) return []; H(1, tit, { abre: 1 }); return l; };
      var gav = function (p, n, sf) { if (!sf) fotos(p, n); q.D.gav.forEach(function (g) { var tG = g[2] + (um ? '' : ' – ' + titPt(p)), x9 = gavX(p, g); if (x9) return NX(n, tG, x9); if (!gavVai(q, p, g)) return; H(n, tG); ANX(g, p); }); };
      var gavT = function (tit) { porPt(tit, function (p) { return gavVai(q, p, q.D.gav[0]) || gavX(p, q.D.gav[0]); }).forEach(function (p) { var x9 = gavX(p, q.D.gav[0]); H(2, titPt(p)); if (x9) PP(x9); else ANX(q.D.gav[0], p); }); };
      if (R.cod === '13') {
        var tT = tipo(q); if (!tT) MAO('o que foi feito: levantamento com drone, outro levantamento ou ensaio'); else if (!nomeT(q)) MAO('o nome do ' + (q.m.tp === 'ens' ? 'ensaio' : 'levantamento') + ', que sai na capa'); if (nomeVelho(q)) MAO('conferir: o nome na capa ("' + q.m.nm + '") foi escrito para outro tipo de serviço'); H(1, tT ? tT[2] : 'LEVANTAMENTOS E ENSAIOS');
        txs(q).forEach(function (k) { if (/^(ob|me)$/.test(k)) TX9(k, 2); }); var nL = (um ? 'Local ' : 'Locais ') + (tT && tT[0] === 'ens' ? 'ensaiado' : 'levantado') + (um ? '' : 's'); H(2, nL.toUpperCase()); var cEx = q.pts.some(function (p) { return coord(p.a); }); if (cEx) notaCoo(); TB(nL, cEx ? tracado(q) : quadro()); if (txs(q).indexOf('re') >= 0) TX9('re', 2);
        if (junta(q)) juntoW(); else gavT('PRANCHAS E RESULTADOS');
        if (u.fotos) porPt(q.pts.every(function (p) { var y = pt(m, p.id); return y.fora.ft || y.fotos.every(function (f) { return f.la != null; }); }) ? 'FOTOS GEORREFERENCIADAS' : 'REGISTRO FOTOGRÁFICO', ftVai).forEach(function (p) { fotos(p, 2); });
        if (txs(q).indexOf('co') >= 0) TX9('co', 1);
        var eM = empresa(q); {
          var temPr = eM.l.some(function (x, i) { return x.v != null || (i > 0 && x.n); }); H(1, temPr ? 'EMPRESA E PROPOSTAS' : 'EMPRESA QUE FEZ O SERVIÇO'); if (!eM.l[0].n) MAO('a empresa que fez o serviço'); else PP('O serviço foi feito por ' + eM.l[0].n + (eM.nf ? ', conforme a nota fiscal nº ' + eM.nf + (eM.nfd ? ', de ' + X.dBr(eM.nfd) : '') + (eM.nfv != null ? ', no valor de ' + din(eM.nfv) : '') : '') + '.');
          var eL = eM.l.filter(function (x) { return x.n || x.v != null; }); if (temPr) TB('Propostas apresentadas', tab(['EMPRESA', 'VALOR DA PROPOSTA', 'SITUAÇÃO'], [400, 170, 130], eL.map(function (x) { return [x.n || '—', x.v == null ? '—' : din(x.v), x === eM.l[0] ? 'fez o serviço' : '—']; }), { 0: 'l' }));
        }
      } else if (R.cod === '12') {
        var eC = empresa(q), oC = eC.l.filter(function (x) { return x.n || x.v != null; }); H(1, 'SERVIÇO DE CONSULTORIA'); H(2, 'CONSULTOR'); if (!eC.l[0].n) MAO('o nome do consultor que fez o parecer'); else PP('O parecer foi elaborado por ' + eC.l[0].n + (m.emp.es ? ' (' + m.emp.es + ')' : '') + '.'); TX9('at', 2);
        doc('par'); if (u.fotos) porPt('REGISTRO FOTOGRÁFICO', ftVai).forEach(function (p) { fotos(p, 2); }); TX9('co', 1);
        if (eC.l.some(function (x, i) { return x.v != null || (i > 0 && x.n); })) { H(1, 'PROPOSTAS APRESENTADAS'); TB('Propostas apresentadas', tab(['CONSULTOR', 'VALOR DA PROPOSTA', 'SITUAÇÃO'], [400, 170, 130], oC.map(function (x) { return [x.n || '—', x.v == null ? '—' : din(x.v), x === eC.l[0] ? 'fez o parecer' : '—']; }), { 0: 'l' })); } doc('cur');
      } else if (R.cod === '15C') {
        TX9('sa', 1); TX9('ci', 1); H(1, 'PROJETO GEOMÉTRICO'); TX9('pg', 2); locais(2, um ? 'Local e solução' : 'Locais e soluções'); q.pts.forEach(function (p) { fotos(p, 1); }); if (junta(q)) juntoW(); else if (um) gav(q.pts[0], 1, true); else gavT('PROJETO DE CONTENÇÃO'); if (!TX9('es', 1)) doc('esp'); else { var gE = ds0.filter(function (g) { return g[0] === 'esp'; })[0]; if (m.fx.esp) NX(2, 'ESPECIFICAÇÕES COMPLEMENTARES', m.fx.esp); else if (docVai(q, gE)) { H(2, 'ESPECIFICAÇÕES COMPLEMENTARES'); ANX(gE, null); } } projeto();
      } else if (R.cod === '15D') {
        TX9('sa', 1); TX9('ci', 1); locais(1, um ? 'Local e solução' : 'Locais e soluções'); porLocal('PROJETO'); projeto();
      } else if (R.cod === '17A') {
        H(1, 'ESTUDOS HIDROLÓGICOS'); TX9('cl', 2); TX9('me', 2); locais(2, um ? 'Local estudado' : 'Locais estudados'); porLocal('ESTUDO');
      } else if (q.D.fu) {
        var fW = furos(q), A9 = R.cod === '18A', lau = ds0.filter(function (g) { return g[0] === 'lau'; })[0]; H(1, A9 ? 'JAZIDAS E AMOSTRAS' : 'SONDAGENS'); if (!A9) TX9('oj', 2); TX9('me', 2);
        if (R.ct && q.pts[0].id !== 'T') { H(2, um ? 'LOCAL ESTUDADO' : 'LOCAIS ESTUDADOS'); TB(um ? 'Local estudado' : 'Locais estudados', quadro()); }
        H(2, A9 ? 'RESUMO DOS ENSAIOS' : 'QUADRO DOS FUROS'); if (fW.l.length) TB(A9 ? 'Amostras, classificação e uso indicado' : 'Furos executados', tabFu(q)); fW.l.forEach(function (x) { if (x.nx) PP(x.nx); }); fW.falta.forEach(function (t) { MAO(t); }); if (fW.soma > 0) confMed(); var iW = fW.irm.filter(function (r, i, l) { return r.cod !== R.cod && l.map(function (y) { return y.cod; }).indexOf(r.cod) === i; }); if (iW.length && fW.l.length) PP('O quadro e o laudo de sondagem são os da campanha e valem também para ' + (iW.length === 1 ? 'o Produto ' : 'os Produtos ') + iW.map(function (r) { return r.cod; }).join(', ').replace(/, ([^,]*)$/, ' e $1') + ' desta medição.');
        if (u.fotos) porPt('REGISTRO FOTOGRÁFICO', ftVai).forEach(function (p) { fotos(p, 2); });
        if (A9) { doc('cro'); doc('lab'); } else doc('lau'); if (!A9) doc('lpf');
      } else if (R.cod === '17B') {
        if (!TX9('le', 1)) H(1, 'LEVANTAMENTO TOPOGRÁFICO'); TX9('me', 2); H(2, um ? 'LOCAL E ÁREA LEVANTADOS' : 'LOCAIS E ÁREAS LEVANTADOS'); TB(um ? 'Local e área levantados' : 'Locais e áreas levantados', quadro()); confMed();
        var temP = temX;
        if (um) { if (temP(q.pts[0])) { H(1, 'LEVANTAMENTOS'); gav(q.pts[0], 2); } } else { if (junta(q)) juntoW(); q.pts.forEach(function (p) { if (!temX(p)) return; H(1, 'LEVANTAMENTO – ' + titPt(p), { abre: 1 }); gav(p, 2); }); }
      } else if (R.cod === '17D') {
        H(1, 'ESTUDOS GEOLÓGICOS E GEOTÉCNICOS'); TX9('ca', 2); TX9('me', 2); H(2, 'TRECHO ESTUDADO'); TB('Trecho estudado', quadro()); confMed();
        if (um) { fotos(q.pts[0], 1, true); gav(q.pts[0], 1, true); } else q.pts.forEach(function (p) { if (!temX(p)) return; H(1, titPt(p), { abre: 1 }); gav(p, 2); });
        TX9('co', 1);
      } else if (R.cod === '15E') {
        var js = ['j1', 'j2', 'j3', 'to', 'me'].filter(function (k) { return tx(q, k).st !== 'sem'; }); if (js.length) { H(1, 'JUSTIFICATIVA TÉCNICA'); js.forEach(function (k) { TX9(k, 2); }); }
        H(1, 'DIAGNÓSTICO E QUADRO RESUMO DAS INTERVENÇÕES'); TX9('ps', 2); H(2, 'RESUMO DAS SOLUÇÕES ADOTADAS'); TB('Pontos e soluções adotadas', quadro()); semSol();
        q.pts.forEach(function (p) { H(1, titPt(p), { abre: 1 }); gav(p, 2); });
      } else if (R.cod === '17C') {
        if (!TX9('le', 1)) H(1, 'LEVANTAMENTO TOPOGRÁFICO'); TX9('me', 2); if (u.pts || !R.ct) { H(2, 'LOCAIS LEVANTADOS'); TB('Locais levantados', quadro()); }
        if (um) { H(1, 'LEVANTAMENTOS'); gav(q.pts[0], 2); } else q.pts.forEach(function (p) { H(1, 'LEVANTAMENTO – ' + titPt(p), { abre: 1 }); gav(p, 2); });
      } else {
        H(1, 'ESTUDOS GEOLÓGICOS E GEOTÉCNICOS'); TX9('ca', 2); TX9('me', 2); H(2, 'PONTOS ESTUDADOS'); TB('Pontos críticos e amostras ensaiadas', quadro()); semSol();
        var sE = q.pts.filter(function (p) { return pt(m, p.id).fora.fol; }), sA = q.pts.filter(function (p) { return !pt(m, p.id).fora.fol && !pt(m, p.id).am; });
        sE = sE.filter(function (p) { return !pt(m, p.id).fx.fol; }); if (sE.length) PP(sE.length === 1 ? 'No ' + sE[0].nome + ' não houve ensaio.' : 'Em ' + sE.length + ' pontos não houve ensaio: ' + sE.map(function (p) { return p.nome; }).join(', ') + '.');
        if (sA.length) MAO('as amostras (estacas): ' + sA.map(function (p) { return p.nome; }).join(', '));
        q.pts.forEach(function (p) { fotos(p, 2, true); });
        var cE = q.pts.filter(function (p) { var y = pt(m, p.id); return !y.fora.fol || y.fx.fol; }); if (cE.length) { H(1, 'FOLHAS DE ENSAIOS GEOTÉCNICOS', { abre: 1 }); cE.forEach(function (p) { var x9 = pt(m, p.id).fx.fol; H(2, titPt(p)); if (x9) PP(x9); else ANX(q.D.gav[0], p); }); }
      }
      if (R.ct && u.serv) { var sv = servs(q); H(1, 'SERVIÇOS MEDIDOS NO MÊS'); if (sv.st === 'ok' && sv.l.length) TB('Serviços da ' + sv.n + 'ª medição do Contrato ' + X.numCt(q.c) + ' (SIAC)', tab(['SERVIÇO', 'UN.', 'NO MÊS', 'ACUMULADO'], [420, 60, 110, 110], sv.l.map(function (o) { return [X.descServ(o.it[2]), o.it[3] || '', X.qtd(o.ql), X.qtd(o.qa)]; }), { 0: 'l' })); else if (sv.st === 'ok') PP('Sem serviços medidos na ' + sv.n + 'ª medição do Contrato ' + X.numCt(q.c) + '.'); else MAO('os serviços medidos no mês (' + sv.det + ')'); }
      if (R.ct && u.chuva) { H(1, 'CONTROLE PLUVIOMÉTRICO'); X.corpoChuva(C, PP, q.c, bs[0].cd, rf.iso); }
      var ds = docs(q); ds.forEach(function (g) { if (!/^(rdo|ctrl|rel|nf)$/.test(g[0])) return; if (m.fx[g[0]]) NX(1, g[2], m.fx[g[0]]); else if (docVai(q, g)) { H(1, g[2]); ANX(g, null); } });
      H(1, 'QUADRO DA ENTREGA'); entrega(q, rf, C, PP, TB, MAO);
      ds.forEach(function (g) { if (!/^(osd|artp)$/.test(g[0])) return; if (m.fx[g[0]]) NX(1, g[2], m.fx[g[0]]); else if (!m.fora[g[0]]) { H(1, g[2]); ANX(g, null); } });
      return C;
    }
    // o que o Termo de Referência pede: a entrega de forma acumulada, com a fase e a data
    function entrega(q, rf, C, PP, TB, MAO) {
      var E = X.entregas(q.R.cod, rf), pd = q.m.ped, D = q.D, rows = [], qx = D.mede ? function (v) { return nU(v, D.mede); } : X.qtd, fz = function (f) { var z = FASES.filter(function (y) { return y[0] === f; })[0]; return z ? z[1] : '—'; };
      if (E.ant > 1e-9) rows.push(E.meio ? ['Outras', 'medições sem demanda na lista'].concat(['—', '—'], D.fase ? ['—'] : [], ['—', qx(E.ant)]) : [E.l.length ? 'Até a ' + (E.l[0].n - 1) + 'ª' : 'Até a ' + rf.n + 'ª', 'medições anteriores', '—', '—'].concat(D.fase ? ['—'] : [], ['—', qx(E.ant)]));
      E.l.forEach(function (e) {
        var R2 = e.r, c = R2.ct ? X.ctX(R2.ct) : null, m2 = limpa(e.m), ps = pontos({ ct: R2.ct, loc: e.d.loc, todos: !(e.d.pts && e.d.pts.length), pts: e.d.pts || [] }, c, m2.n0), ks = ps.filter(function (p) { return p.a != null; });
        var g = ks.length ? { a: Math.min.apply(null, ks.map(function (p) { return p.a; })), b: Math.max.apply(null, ks.map(function (p) { return p.b; })) } : { a: null };
        var nT = D.tipo ? m2.nm || (m2.tp === 'dro' ? TIPOS[0][1] : '') : '';   // P13: o que foi feito
        rows.push([e.n + 'ª', R2.ct ? 'CT ' + (c ? X.numCt(c) : e.d.cn || R2.ct.replace('ct-', '')) + (ps[0].id === 'T' ? '' : ', ' + pl(ps.length, 'ponto', 'pontos')) + (nT ? ' – ' + nT : '') : ps[0].nome + (nT ? ' – ' + nT : ''), g.a == null ? '—' : X.km(g.a) + (g.b - g.a > 0.004 ? ' a ' + X.km(g.b) : ''), snv(g) || '—'].concat(D.fase ? [fz(m2.fase)] : [], [m2.ped.ent ? X.dBr(m2.ped.ent) : '—', e.d.q > 0 ? qx(e.d.q) : 'sem medir']));
      });
      var tt = ['', 'TOTAL', '', ''].concat(D.fase ? [''] : [], ['', qx(E.acum)]); tt.b = 1; rows.push(tt);
      PP('A tabela a seguir soma o que foi entregue do Produto ' + q.R.cod + ' desde o começo do contrato, até a ' + rf.n + 'ª medição' + (E.qc ? (D.mede ? ', dos ' + qx(E.qc) + ' ' + D.mede + ' contratados' : (E.qc < 2 ? ', de ' : ', das ') + qx(E.qc) + (E.qc < 2 ? ' unidade contratada' : ' unidades contratadas')) : '') + '.');
      TB('Entregas do Produto ' + q.R.cod, tab(['MEDIÇÃO', 'CONTRATO OU LOCAL', 'KM', 'SNV'].concat(D.fase ? ['FASE'] : [], ['ENTREGA', D.mede ? 'QTD. (' + D.mede.toUpperCase() + ')' : 'QTD.']), [94, 180, 105, 110].concat(D.fase ? [105] : [], D.mede === 'm²' ? [84, 100] : [84, 66]), rows, { 1: 'l' }));
      if (E.l.some(function (e) { var m3 = limpa(e.m); return e.n < rf.n && (!m3.ped.ent || (D.fase && !m3.fase)); })) PP('O traço (—) indica entrega de medição anterior sem a ' + (D.fase ? 'fase ou a ' : '') + 'data registrada.');
      if (D.fase && !q.m.fase) MAO('a fase do projeto (básico ou executivo)'); if (!pd.ent) MAO('a data da entrega');
      if (pd.tem === 'sim') PP(['O serviço foi pedido pelo DNIT' + (pd.os ? ' na ordem de serviço ' + pd.os : '') + (pd.dt ? ', de ' + X.dBr(pd.dt) : ''), pd.pz ? 'com prazo de ' + pd.pz.replace(/^prazo de\s*/i, '') : '', pd.ent ? 'e entregue em ' + X.dBr(pd.ent) : ''].filter(Boolean).join(', ') + '.');
    }
    function plano(id, pl9, bs, rf) {
      var q = bs[0].cd.mt; pl9.corpo = corpo(bs, rf); pl9.cod = q.R.cod; pl9.fonte = 'Arial'; pl9.sepLeg = ' - ';
      var ks = q.pts.filter(function (p) { return p.a != null; }), a = ks.length ? Math.min.apply(null, ks.map(function (p) { return p.a; })) : null, b = ks.length ? Math.max.apply(null, ks.map(function (p) { return p.b; })) : null;
      var onde = q.R.ct ? 'Contrato ' + X.numCt(q.c || { numero: q.k3 }) + (q.pts[0].id === 'T' ? '' : ' – ' + pl(q.pts.length, 'ponto', 'pontos')) : q.pts[0].nome;
      pl9.proj = { ct: X.numCt(X.ctX('ct-393') || { numero: '02 00393/2022' }), titulo: ['Relatório do Produto ' + q.R.cod + ' – ' + q.D.capa, q.D.tipo ? nomeT(q) : '', 'BR-230/PA – ' + onde, a == null || (!q.R.ct && /\bkm\s*\d/i.test(onde)) ? '' : 'km ' + X.km(a) + (b - a > 0.004 ? ' ao km ' + X.km(b) : '')].filter(Boolean), listas: [['Figura', 'LISTA DE FIGURAS'], ['Tabela', 'LISTA DE TABELAS']].filter(function (l) { return pl9.corpo.some(function (it) { return it.t === 'leg' && (it.tipo || 'Tabela') === l[0]; }); }) };
      var m0 = pl9.mapa; pl9.mapa = function (ct) { return /^mt:/.test(ct) ? X.mapa(mapaDe(q), rf) : m0(ct); };
    }
    function mapaDe(q) {
      var c = q.c || {}, ks = q.pts.filter(function (p) { return p.a != null; }), a = Math.min.apply(null, ks.map(function (p) { return p.a; })), b = Math.max.apply(null, ks.map(function (p) { return p.b; })), s9 = X.ctX('ct-393') || {};
      return { id: 'mt', numero: X.numCt(q.c || s9), executora: q.R.ct ? String(c.executora || '').split(' (')[0] : 'Consórcio Magna/Enecon', objeto: q.R.ct ? c.objeto || '' : q.D.capa, lote: 'Produto ' + q.R.cod, origem: c.origem || '', destino: c.destino || '', kmIni: Math.max(0, a - 12), kmFim: b + 12, tipo: 'pontos', rotulo: 'Ponto', pontos: ks.map(function (p) { return [p.nome, p.a, p.b, '', p.n]; }) };
    }

    // ================================================================ a caixa da direita
    function bt(a, v, t, cl, dis) { return '<button type="button" class="btn small' + (cl ? ' ' + cl : '') + '" data-s="mont-' + a + '" data-v="' + esc(v) + '"' + (dis || grav ? ' disabled' : '') + '>' + t + '</button>'; }
    function guardarBt(iso, id) { return mudou(iso, id) ? '<div class="sup-mt-g"><button type="button" class="btn primary" data-s="mont-ok" data-v="1"' + (grav ? ' disabled' : '') + '>' + (grav ? 'Guardando…' : 'Guardar') + '</button><button type="button" class="btn" data-s="mont-volta" data-v="1"' + (grav ? ' disabled' : '') + '>Descartar</button></div>' : ''; }
    function mudou(iso, id) { return Object.keys(rasc(iso, id)).length > 0; }
    function area(ca, v, rot, ln, ed, ph) { return ed ? '<label class="sup-mt-c"><span>' + rot + '</span><textarea rows="' + ln + '" data-mont="' + esc(ca) + '" placeholder="' + esc(ph || '') + '"' + (grav ? ' disabled' : '') + '>' + esc(v) + '</textarea></label>' : '<p class="sup-mt-c"><span>' + rot + '</span>' + esc(v || '—') + '</p>'; }
    function inp(ca, v, rot, ed, tp, ph) { return ed ? '<label class="sup-mt-c"><span>' + rot + '</span><input type="' + (tp === 'dec' ? 'text" inputmode="decimal' : tp || 'text') + '" data-mont="' + esc(ca) + '" value="' + esc(v == null ? '' : v) + '" maxlength="160" placeholder="' + esc(ph || '') + '"' + (tp === 'number' ? ' min="1" max="899" step="1"' : '') + (grav ? ' disabled' : '') + '></label>' : '<p class="sup-mt-c"><span>' + rot + '</span>' + esc(tp === 'date' ? X.dBr(v) || '—' : v || '—') + '</p>'; }
    function seg(ca, l, v, ed, rot) { return '<div class="sup-seg sup-mt-s" role="group" aria-label="' + esc(rot) + '">' + l.map(function (x) { return '<button type="button" data-s="mont-seg" data-k="' + esc(ca) + '" data-v="' + x[0] + '" aria-pressed="' + (v === x[0]) + '"' + (ed && !grav ? '' : ' disabled') + '>' + esc(x[1]) + '</button>'; }).join('') + '</div>'; }
    function gaveta(ok, nome, det, bts, cl) { return '<li class="' + (cl || '') + '"><i class="' + (ok ? 'on' : '') + '" aria-hidden="true"></i><span><b>' + esc(nome) + '</b><small>' + det + '</small></span><span class="sup-mt-b">' + bts + '</span></li>'; }
    function upl(g, s, ed) { return ed && s && s.envia ? '<label class="btn small sup-anx-up">' + (s.ok && !s.ant ? 'Trocar o PDF' : 'Enviar o PDF') + '<input type="file" accept="application/pdf,.pdf" multiple data-anx-up="' + esc(s.key) + '" data-anx-nome="' + esc(g.nome) + '" aria-label="' + esc((s.ok && !s.ant ? 'Trocar o PDF: ' : 'Enviar o PDF: ') + g.nome) + '"></label>' : ''; }
    function detPdf(st, s) { return st === 'fora' ? 'não se aplica' : st === 'ok' ? esc(nPag(s)) + (s.fonte && s.fonte !== 'enviado no site' ? ' · ' + esc(s.fonte) : '') + (s.aviso ? '<br><span class="sup-falta">' + esc(s.aviso) + '</span>' : '') : st === 'lendo' ? 'procurando no Drive…' : st === 'erro' ? '<span class="sup-falta sup-imp">' + esc(s.txt || 'o Drive não respondeu') + '</span>' : 'falta' + (s.aviso ? '<br><span class="sup-falta">' + esc(s.aviso) + '</span>' : '') + (!s.envia ? ' · só o Administrador e o engenheiro enviam' : ''); }
    // v477 (prancha M1): o "Não tem" do montador. nt9 = { id: relatório|caminho, m }, T9 = a frase que está sendo escrita. O caminho: 'fora|g', 'pt|p|fora|g', 'fu|id|nx' ou 'tx|k'
    function ntCx(q, ca, nome, frase, o) {
      var id = q.id + '|' + ca, g0 = nt9 && nt9.id === id ? nt9 : null; if (!g0 || !pode(q.iso)) return ''; o = o || {};
      var at = 'data-k="' + esc(ca) + '"', tx9 = T9[id] != null ? T9[id] : le(cru(q.iso, q.id), fxDe(ca)) || frase; if (typeof tx9 !== 'string') tx9 = frase;
      return window.SupNT.painel({ pre: 'mont-nao', nome: nome, modo: g0.m, txt: tx9, sug: !!frase && tx9 === frase, ef: { sai: [], muda: [] }, off: grav, id: at, campo: 'data-mont="nao|' + esc(ca) + '"', aviso: o.tr ? 'O Termo de Referência pede ' + o.tr + '. O melhor é explicar.' : '', ex: o.ex || '', ti: o.ti || '', semTi: o.semTi, nota: '', notaTi: o.notaTi || 'Dá para voltar a pedir a qualquer momento.' });
    }
    function fxDe(ca) { return ca.replace(/(^|\|)fora\|/, '$1fx|'); }
    function ntBts(ca, fora, fx) { return fora ? '<button type="button" class="btn small" data-s="mont-nao-abre" data-v="' + esc(ca) + '" data-nt="' + (fx ? 'ex' : 'ti') + '"' + (grav ? ' disabled' : '') + '>Mudar</button>' + bt('nao-pede', ca, 'Voltar a pedir') : bt('nao-abre', ca, 'Não tem'); }
    function ntDet(fx) { return 'não tem · ' + (fx ? 'explicado: ' + esc(fx) : 'tirado do relatório'); }
    function liNt(h) { return h ? '<li class="sup-mt-gal">' + h + '</li>' : ''; }
    function minus(t) { return /^[A-ZÀ-Ú]{2}/.test(t) ? t : t.charAt(0).toLowerCase() + t.slice(1); }
    function docCx(q, g, ed) {
      var fr = !!q.m.fora[g[0]], it = anx(q, g, null), s = fr ? null : X.sit(it, q.id), st = !s ? 'fora' : s.lendo ? 'lendo' : s.erro ? 'erro' : s.ok ? 'ok' : g[4] && !s.aviso ? 'opc' : 'falta';
      return gaveta(st === 'ok', g[1], st === 'opc' ? (g[4] === 1 ? 'lembrete: o Termo de Referência pede. Sem o PDF, o relatório sai mesmo assim' : OPC[g[4]][1] + ': ' + OPC[g[4]][0]) + (s.envia ? '' : ' · só o Administrador e o engenheiro enviam') : fr ? ntDet(q.m.fx[g[0]]) : detPdf(st, s), upl(it, s, ed) + (ed && (fr || st === 'falta' || st === 'opc') ? ntBts('fora|' + g[0], fr, q.m.fx[g[0]]) : ''), fr ? 'cz' : '') + liNt(ntCx(q, 'fora|' + g[0], minus(g[1]), 'Não há ' + minus(g[1]) + ' a apresentar neste relatório.', { tr: TRD[g[0]] ? 'este documento' : '' }));
    }
    function caixa(id, k, iso) {
      var q = ctx(id, iso), ed = pode(iso), h = ''; if (!q) return '';
      if (k === 'mtped') {
        var p = q.m.ped, ped0 = q.R.ds.map(function (d) { return d.pediu || ''; }).filter(Boolean)[0]; h = '<p class="sup-nota">Só quando o DNIT pediu por ordem de serviço, ofício ou e-mail. A demanda que nasceu da nossa inspeção não precisa.' + (ped0 ? ' Na demanda está: <b>' + esc(ped0) + '</b>.' : '') + '</p><p class="sup-mt-q">O DNIT pediu este serviço?</p>' + seg('ped|tem', [['sim', 'Sim'], ['nao', 'Não']], p.tem || '', ed, 'O DNIT pediu este serviço?');
        if (p.tem === 'sim') h += '<div class="sup-mt-f">' + inp('ped|os', p.os, 'Número da ordem de serviço ou do ofício', ed) + inp('ped|dt', p.dt, 'Data do pedido', ed, 'date') + inp('ped|pz', p.pz, 'Prazo', ed, 'text', 'ex.: 60 dias') + '</div><ul class="sup-mt-l">' + docCx(q, ['osd', 'Ordem de serviço do DNIT'], ed) + '</ul>';
      } else if (k === 'mttp') {
        h = '<p class="sup-mt-q">O que foi feito?</p>' + seg('tp', TIPOS, q.m.tp || '', ed, 'O que foi feito') + '<div class="sup-mt-f">' + inp('nm', q.m.nm, 'Nome que sai na capa', ed, 'text', q.m.tp === 'ens' ? 'ex.: ensaio de retrorrefletividade' : q.m.tp === 'lev' ? 'ex.: inspeção subaquática' : 'ex.: levantamento com VANT dos pontos críticos') + '</div>' + (nomeVelho(q) ? '<p class="sup-falta">Este nome foi escrito para outro tipo de serviço. Corrija, ou confirme.</p>' + (ed ? '<div class="sup-mt-b">' + bt('nmcerto', '1', 'O nome está certo', '', mudou(iso, id)) + '</div>' : '') : '') + juntaCx(q, ed) + (semCoord(q).length ? '<p class="sup-nota">Sem coordenada no quadro do traçado: ' + esc(semCoord(q).map(function (p) { return p.nome; }).join(', ')) + '. O km fica fora do eixo do SNV, ou num trecho em que o km do SNV não acompanha o desenho da pista, e a coordenada sairia no lugar errado.</p>' : '') + '<p class="sup-nota">Os textos do relatório mudam com a escolha: o Termo de Referência pede a identificação da obra no levantamento, e os procedimentos e as normas no ensaio.</p>';
      } else if (k === 'mtmed') {
        var md = medida(q); h = md.un === 'km' ? '<ul class="sup-mt-l sup-mt-sol">' + md.l.map(function (x) { return '<li><span><b>' + esc(x.p.nome) + '</b><small>' + esc([kmR(x.p), x.v == null ? '' : nU(x.v, 'km') + ' km'].filter(Boolean).join(' · ')) + '</small>' + (x.p.a != null && x.p.b - x.p.a > 0.004 ? '' : inp('pt|' + x.p.id + '|ar', cruN(q, 'pt|' + x.p.id + '|ar', x.v), 'Extensão estudada (km)', ed, 'dec', 'o cadastro não tem km inicial e final; ex.: 1,25')) + '</span></li>'; }).join('') + '</ul>'
          : '<ul class="sup-mt-l sup-mt-sol">' + md.l.map(function (x) { return '<li><span><b>' + esc(x.p.nome) + '</b><small>' + esc(kmR(x.p)) + '</small>' + inp('pt|' + x.p.id + '|ar', cruN(q, 'pt|' + x.p.id + '|ar', x.auto ? null : x.v), 'Área levantada (m²)', ed, 'dec', x.auto ? n2(x.v) + ', a quantidade da medição' : 'a da planta, ex.: 22.212,75') + '</span></li>'; }).join('') + '</ul>' + juntaCx(q, ed);
        h += '<p class="sup-mt-solp">' + (md.un === 'km' ? 'Os locais somam ' : 'As áreas somam ') + '<b>' + nU(md.soma, md.un) + ' ' + md.un + '</b>' + (md.falta ? ', faltando ' + pl(md.falta, 'local', 'locais') : '') + '. A medição cobra <b>' + (md.q > 0 ? nU(md.q, md.un) + ' ' + md.un : 'zero (relatório sem medir)') + '</b>.</p>';
        if (md.dif && !md.falta) h += '<p class="' + (md.ok ? 'sup-nota' : 'sup-falta') + '">' + (md.ok ? 'A diferença foi conferida: o relatório explica quanto foi cobrado.' : 'As duas são diferentes: o produto é medido ' + (md.un === 'km' ? 'pelos km estudados' : 'pela área levantada') + '. Corrija ' + (md.un === 'km' ? 'a demanda' : 'a área ou a demanda') + ', ou confirme.') + '</p>' + (ed && !md.ok ? '<div class="sup-mt-b">' + bt('medcerto', md.chave, 'Está certo cobrar ' + nU(md.q, md.un) + ' ' + md.un, '', mudou(iso, id)) + '</div>' : '');
      } else if (k === 'mtemp') {
        var em = empresa(q), e9 = q.m.emp; h = '<p class="sup-nota">' + (q.D.cons ? 'O Termo de Referência pede três propostas com currículo (vale a de menor valor) e consultor com 15 anos de experiência ou doutorado na especialidade. Sem o nome do consultor, o relatório sai com a marca amarela. As propostas só lembram, não travam.' : 'O Termo de Referência só mede o P13 com autorização da fiscalização, três propostas (vale a menor) e a nota fiscal. Sem a empresa que fez o serviço, o relatório sai com a marca amarela. As propostas e a nota só lembram, não travam. Se foi a nossa equipe que fez, escreva o nome do consórcio.') + '</p>' + [1, 2, 3].map(function (i) { return '<div class="sup-mt-f">' + inp('emp|p' + i, e9['p' + i], i === 1 ? q.D.emp.r : 'Outra proposta (' + i + 'ª)', ed) + inp('emp|v' + i, cruN(q, 'emp|v' + i, e9['v' + i]), 'Valor da proposta (R$)', ed, 'dec') + '</div>' + (i === 1 && q.D.cons ? inp('emp|es', e9.es, 'Formação e especialidade do consultor', ed, 'text', 'ex.: engenheiro civil, doutor em geotecnia') : ''); }).join('') +
          (em.maior ? '<p class="sup-falta">Há proposta menor que a ' + (q.D.cons ? 'do consultor escolhido' : 'da empresa que fez o serviço') + '.</p>' : '') + (q.D.emp.nf ? '<div class="sup-mt-f">' + inp('emp|nf', e9.nf, 'Número da nota fiscal', ed) + inp('emp|nfd', e9.nfd, 'Data da nota', ed, 'date') + inp('emp|nfv', cruN(q, 'emp|nfv', e9.nfv), 'Valor da nota (R$)', ed, 'dec') + '</div>' : '') + (em.falta.length ? '<p class="' + (em.l[0].n ? 'sup-nota' : 'sup-falta') + '">Ainda sem ' + esc(em.falta.join(', ').replace(/, ([^,]*)$/, ' e $1')) + '.</p>' : '') + '<ul class="sup-mt-l">' + docCx(q, docs(q).filter(function (g) { return g[0] === (q.D.cons ? 'cur' : 'nf'); })[0], ed) + '</ul>';
      } else if (k === 'mtfu') {
        var A8 = q.R.cod === '18A', fo = furos(q), ks8 = A8 ? FUA : FUB, mf8 = medida(q), out = A8 || !X.regs ? [] : X.regs().filter(function (r) { return P[r.cod].fu && r.cod !== '18A' && r.id !== id && campDe(r) === campDe(q.R); });
        var ok8 = out.filter(function (r) { return r.cod !== q.R.cod; }), n8 = ok8.length ? nProd(ok8) : out.length ? 'outro relatório do P' + q.R.cod : '';
        if (!A8 && (out.length || q.m.so)) h = '<p class="sup-mt-q">O laudo deste relatório</p>' + seg('so', [['', n8 ? 'É o mesmo do ' + n8 : 'É o do local'], ['1', ok8.length || !out.length ? 'É só deste produto' : 'É só deste relatório']], q.m.so ? '1' : '', ed, 'O laudo deste relatório') + '<p class="sup-nota">' + (q.m.so ? 'O quadro dos furos e o laudo valem só para este relatório.' : fo.irm.length ? 'O quadro dos furos e o laudo são os mesmos: o que mudar aqui muda também no ' + (ok8.length ? nProd(fo.irm.filter(function (r) { return r.cod !== q.R.cod; })) || n8 : n8) + '.' : 'O ' + n8 + ' está com laudo próprio.') + '</p>';
        h += '<p class="sup-nota">' + (A8 ? 'Uma linha por furo. Se o furo tem mais de uma camada, uma linha por camada, com os metros dela. A classificação e o uso indicado estão nas folhas do laboratório.' : 'Uma linha por furo, com os metros em cada material, como estão no laudo. O P18B cobra os metros em solo, o P18C em pedregulho e o P18D em rocha.') + '</p>';
        if (ed && !fo.l.length) h += achados(q).map(function (a) { pdfsDe(q, a);   /* já começa a procurar o laudo dele, para o toque não esperar */ return '<div class="sup-mt-solp"><p>Há um quadro com ' + pl(a.l.length, 'linha', 'linhas') + ' <b>' + esc(a.de) + '</b>' + (a.iso !== q.iso ? '' : ', que nenhum relatório desta medição usa') + ': ' + esc(a.l.map(function (x) { return x.n || 'sem nome'; }).slice(0, 6).join(', ')) + (a.l.length > 6 ? '…' : '') + '.</p>' + bt('fuusa', a.iso + '|' + a.k, 'Usar este quadro e o laudo dele'.replace('o laudo', A8 ? 'os PDFs' : 'o laudo')) + '</div>'; }).join('');
        h += (fo.l.length ? '<ul class="sup-mt-l sup-mt-sol">' : '') + fo.l.map(function (x, i) {
          return '<li><span><b>' + esc(x.n || 'Linha ' + (i + 1)) + '</b><div class="sup-mt-f sup-mt-fu">' + (fo.pts.length ? selP('fu|' + x.id + '|p', fo.pts, x.p, ed) : '') + ks8.map(function (a) { return inp('fu|' + x.id + '|' + a, FUN[a] ? cruN(q, 'fu|' + x.id + '|' + a, x[a]) : x[a], FU[a][0], ed, FUN[a] ? 'dec' : 'text', FU[a][3]); }).join('') + '</div>' + (A8 || fo.nac ? '' : naCx(q, x, fo, ed)) + '</span>' + (ed ? '<span class="sup-mt-b">' + bt('fumenos', x.id, 'Tirar') + '</span>' : '') + '</li>';
        }).join('') + (fo.l.length ? '</ul>' : '') + (ed ? '<div class="sup-mt-b">' + bt('fumais', '1', fo.l.length ? 'Mais um furo' : 'Pôr o primeiro furo') + '</div>' : fo.l.length ? '' : '<p>Nenhum furo ainda.</p>');
        if (fo.l.length) h += '<p class="sup-mt-solp">O quadro soma <b>' + nU(fo.soma, 'm') + ' m</b>' + (q.D.mat ? ' ' + q.D.mat : '') + '. A medição cobra <b>' + (mf8.q > 0 ? nU(mf8.q, 'm') + ' m' : 'zero (relatório sem medir)') + '</b>' + (mf8.ou > 0 ? ': ' + nU(mf8.meu, 'm') + ' m neste relatório e ' + nU(mf8.ou, 'm') + ' m em outro do P' + q.R.cod : '') + '.</p>';
        if (fo.l.length && fo.falta.length) h += '<p class="sup-falta">Falta ' + esc(fo.falta.join('; ')) + '.</p>';
        if (mf8.dif) h += '<p class="' + (mf8.ok ? 'sup-nota' : 'sup-falta') + '">' + (mf8.ok ? 'A diferença foi conferida: o relatório diz quanto foi cobrado.' : 'As duas são diferentes: o produto é medido pelos metros de furo. Corrija o quadro ou a demanda, ou confirme.') + '</p>' + (ed && !mf8.ok ? '<div class="sup-mt-b">' + bt('medcerto', mf8.chave, 'Está certo cobrar ' + nU(mf8.q, 'm') + ' m', '', mudou(iso, id)) + '</div>' : '');
        if (fo.l.length && fo.semNa.length) h += '<p class="sup-nota">Sem nível d’água: ' + esc(fo.semNa.join(', ')) + '. O Termo de Referência pede. Sem ele, sai um traço no quadro. Se o furo não encontrou água, responda em “Não tem”.</p>';
        if (fo.nac) h += '<p class="sup-nota"><span class="snt-f">não tem · tirado</span> A coluna do nível d’água não sai no quadro. ' + (ed ? bt('nao-pede', 'nac', 'Voltar a pedir') : '') + '</p>';
        var sobra = A8 || q.m.so || !X.regs ? [] : ['18B', '18C', '18D'].filter(function (c) { return fo.tot[P[c].fu] > 0 && c !== q.R.cod && !out.some(function (r) { return r.cod === c; }); }); if (sobra.length) h += '<p class="sup-nota">O quadro tem ' + sobra.map(function (c) { return nU(fo.tot[P[c].fu], 'm') + ' m ' + P[c].mat + ' (P' + c + ')'; }).join(' e ') + ', sem demanda nesta medição.</p>';
      } else if (k === 'mtqd') {
        var qd = quant(q); h = '<p class="sup-nota">Copie do Excel as colunas código, descrição, unidade e quantidade e cole aqui. Só essas quatro colunas, sem as de preço. Uma linha com um texto só vira título de grupo. Ou envie o quadro em PDF.' + (q.D.qd === 2 ? ' Se ele já está no relatório da projetista, deixe vazio.' : '') + '</p>' + area('qd', q.m.qd || '', 'Quadro de quantidades', Math.min(14, Math.max(5, String(q.m.qd || '').split('\n').length + 1)), ed, 'ex.: 5502985; Limpeza mecanizada da camada vegetal; m²; 1.250,00') +
          (qd.ruim.length ? '<p class="sup-falta">' + (qd.ruim.length === 1 ? 'O site não conseguiu ler esta linha' : 'O site não conseguiu ler estas ' + qd.ruim.length + ' linhas') + '. Cada uma precisa de descrição, unidade e quantidade, e o código, quando há, leva número e não tem espaço:</p><ul>' + qd.ruim.slice(0, 6).map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + (qd.ruim.length > 6 ? '<li>e mais ' + (qd.ruim.length - 6) + '</li>' : '') + '</ul>' : '') + (qd.l.length && !qd.n ? '<p class="sup-falta">O site só achou títulos de grupo, nenhum serviço. Copie as quatro colunas do Excel: de um PDF, as colunas vêm grudadas.</p>' : '') + (qd.n && !mudou(iso, id) ? '<div class="sup-rb-tab">' + X.modHtml(tabQd(qd.l)) + '</div>' : '') + '<ul class="sup-mt-l">' + docCx(q, QTP, ed) + '</ul>';
      } else if (k === 'mtcap') {
        h = '<div class="sup-tab"><table class="sup-mt-t"><tbody>' + ficha393().map(function (x) { return '<tr><th scope="row">' + esc(x[0]) + '</th><td>' + (String(x[1] || '').trim() ? esc(x[1]) : '<b class="sup-falta">a preencher na ficha do 393</b>') + '</td></tr>'; }).join('') + '</tbody></table></div><p class="sup-nota">A capa, o sumário e estes dados saem das fichas. ' + (q.R.ct && q.R.puxa.dados ? 'Os dados do ' + esc(q.k3) + ' vêm numa página depois. ' : '') + (q.R.puxa.mapa ? 'O mapa de situação é desenhado pelo site com ' + (q.pts.length === 1 ? 'o local' : 'os ' + q.pts.length + ' pontos') + ' deste relatório.' : '') + '</p><p>' + '<button type="button" class="btn small" data-s="pg" data-v="fichas">Fichas dos contratos ›</button></p>';
      } else if (k === 'mttx') {
        h = '<p class="sup-nota">Confira cada texto: o que o site sugere ou traz de outro mês só fica sem marca amarela depois do "Está certo".</p>' + txs(q).map(function (kx) {
          var x = tx(q, kx), d = txDef(q.R.cod, kx, q.m.tp), sr = { ok: ['pronto', 'ok'], edit: ['não guardado', 'az'], conf: ['conferir', 'az'], sem: [x.pdf ? 'vem no PDF' : 'fora do relatório', 'cin'], falta: ['falta escrever', 'lar'] }[x.st];
          return '<section class="sup-mt-x"><h5>' + esc(d[0]) + ' <span class="sup-sel ' + sr[1] + '">' + sr[0] + '</span></h5>' + (x.st === 'sem' ? '' : area('tx|' + kx, x.t, x.st === 'conf' ? 'Texto: ' + esc(x.de) : x.auto ? 'Texto montado pelo site' : 'Texto' + (x.por ? ' de ' + esc(x.por) : ''), Math.min(9, Math.max(3, Math.ceil(x.t.length / 95))), ed, d[3])) +
            (ed ? '<div class="sup-mt-b">' + (x.st === 'conf' ? bt('certo', kx, 'Está certo') : '') + (x.pdf ? '' : x.st === 'sem' ? bt('comtx', kx, 'Pôr de volta') : kx !== 'ap' ? (trTx(q.R.cod, kx, q.m.tp) ? bt('nao-abre', 'tx|' + kx, 'Não tem') : bt('semtx', kx, 'Deixar fora do relatório')) : '') + '</div>' : '') + (x.st === 'sem' ? '' : ntCx(q, 'tx|' + kx, minus(d[0]), '', { tr: 'este texto', ex: 'A frase vira o texto do capítulo.', ti: 'O capítulo sai e os seguintes mudam de número.' })) + '</section>';
        }).join('');
      } else if (k === 'mtsol') {
        h = (q.R.ct && q.pts[0].id !== 'T' && q.pts.length > 1 ? '<div class="sup-mt-f">' + inp('n0', q.m.n0 || '', 'Número do primeiro ponto no relatório', ed, 'number', 'o do cadastro') + '</div>' : '') + (function (n) { return n ? '<p class="sup-nota">' + (n === 1 ? 'Uma solução veio' : n + ' soluções vieram') + ' de outro mês e ' + (n === 1 ? 'sai' : 'saem') + ' no Word com marca amarela até alguém conferir. ' + (ed ? bt('solcerto', '1', n === 1 ? 'Está certa' : 'Estão certas') : '') + '</p>' : ''; })(q.pts.filter(function (p) { return sol(q, p).conf; }).length) + '<ul class="sup-mt-l sup-mt-sol">' + q.pts.map(function (p) {
          var s = sol(q, p); return '<li><span><b>' + esc(p.nome) + '</b><small>' + esc(kmR(p)) + (p.obs ? ' · no cadastro: ' + esc(p.obs) : '') + '</small>' + area('pt|' + p.id + '|sol', s.t, (q.D.sol.n || 'Solução adotada') + (s.de ? ' (' + esc(s.de) + ')' : ''), 2, ed, q.D.sol.ex || 'ex.: elevação de greide e bueiro novo') + '</span></li>';
        }).join('') + '</ul>' + (q.D.junto ? juntaCx(q, ed) : '');
      } else if (/^mtp-/.test(k)) h = ptCx(q, k.slice(4), ed);
      else if (k === 'mtserv') { var sv = servs(q); h = sv.st !== 'ok' ? '<p class="sup-falta">' + esc(sv.det) + '.</p>' : '<ul class="sup-mt-l">' + sv.l.map(function (o) { return '<li><span><b>' + esc(X.descServ(o.it[2])) + '</b><small>' + esc(X.qtd(o.ql) + ' ' + (o.it[3] || '')) + ' no mês · ' + esc(X.qtd(o.qa)) + ' até agora</small></span></li>'; }).join('') + '</ul>'; }
      else if (/^mtd-/.test(k)) { var g = docs(q).filter(function (z) { return 'mtd-' + z[0] === k; })[0]; h = g ? '<ul class="sup-mt-l">' + docCx(q, g, ed) + '</ul>' + (junta(q) && g[0] === junta(q)[0] ? juntaAviso(q, ed) : '') + (g[0] === 'lau' ? '<p class="sup-nota">Confira se o laudo tem o que o Termo de Referência pede: o perfil de cada furo com a cota da boca, as camadas, o SPT e o nível d’água; e a planta com a localização dos furos, amarrada a um RN.' + (q.R.cod === '18B' ? '' : ' Onde houve rotativa: a recuperação dos testemunhos e o RQD, o grau de alteração da rocha e a classificação feita por geólogo ou geotécnico.') + '</p>' : '') : ''; }
      else if (k === 'mtent') {
        var rf = X.rf(), C = [], T = null; h = (q.D.fase ? '<p class="sup-mt-q">Fase do projeto neste relatório</p>' + seg('fase', FASES, q.m.fase || '', ed, 'Fase do projeto') : '') + '<div class="sup-mt-f">' + inp('ped|ent', q.m.ped.ent, 'Data da entrega deste relatório', ed, 'date') + '</div>';
        if (rf) entrega(q, rf, C, function () { }, function (l, m) { T = m; }, function () { }); h += (T ? '<div class="sup-rb-tab">' + X.modHtml(T) + '</div>' : '') + '<p class="sup-nota">O que já foi medido vem do Boletim.</p>';
      }
      return '<div class="sup-mt">' + h + (ed ? guardarBt(iso, id) : '') + '<p class="sup-nota" id="supAnxEnv" role="status">' + esc(X.env()) + '</p></div>';
    }
    function selP(ca, l, v, ed) { return ed ? '<label class="sup-mt-c"><span>Ponto</span><select data-mont="' + esc(ca) + '"' + (grav ? ' disabled' : '') + '><option value="">Escolher</option>' + l.map(function (p) { return '<option value="' + esc(p.id) + '"' + (p.id === v ? ' selected' : '') + '>' + esc(p.nome) + '</option>'; }).join('') + '</select></label>' : '<p class="sup-mt-c"><span>Ponto</span>' + esc((l.filter(function (p) { return p.id === v; })[0] || { nome: '—' }).nome) + '</p>'; }
    function naCx(q, x, fo, ed) {   // v477: o furo que não encontrou água
      var ca = 'fu|' + x.id + '|nx', nm = x.n ? 'furo ' + x.n : 'furo', cx = ntCx(q, ca, 'nível d’água do ' + (x.n || 'furo'), 'No ' + nm + ' não foi encontrado nível d’água até o fim da sondagem.', { tr: 'este dado', ex: 'O quadro mostra “não encontrado” e a frase sai embaixo.', ti: 'Só dá para tirar a coluna inteira, se nenhum furo tiver.', semTi: fo.l.some(function (z) { return z.na || (z.nx && z.id !== x.id); }), notaTi: 'A coluna do nível d’água sai do quadro. Dá para voltar a pedir a qualquer momento.' });
      if (cx) return cx; if (x.nx) return '<div class="snt-l"><span class="snt-f">nível d’água: não tem · explicado</span><p>' + esc(x.nx) + '</p>' + (ed ? ntBts(ca, 1, x.nx) : '') + '</div>';
      return ed && !x.na ? '<div class="snt-l"><span class="sup-cinza">Nível d’água deste furo:</span>' + bt('nao-abre', ca, 'Não tem') + '</div>' : '';
    }
    // o que está sendo digitado num campo de número, ou o número guardado
    function cruN(q, ca, v) { var r = rasc(q.iso, q.id)[ca]; return typeof r === 'string' ? r : v == null ? '' : /\|ar$/.test(ca) && q.D.mede === 'km' ? nU(v, 'km') : /^emp/.test(ca) ? Number(v).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) : n2(v); }
    function juntaAviso(q, ed) { return juntaVelha(q) ? '<p class="sup-falta">Os pontos da demanda mudaram depois desta escolha. Troque o PDF, se for o caso, e confirme.</p>' + (ed ? '<div class="sup-mt-b">' + bt('jcerto', '1', 'O PDF tem os ' + q.pts.length + ' pontos', '', mudou(q.iso, q.id)) + '</div>' : '') : ''; }
    function juntaCx(q, ed) { return q.D.junto && q.pts.length > 1 ? '<p class="sup-mt-q">Como vêm as pranchas dos ' + q.pts.length + ' pontos?</p>' + seg('junto', [['', 'Um PDF por ponto'], ['1', 'Um PDF só com todos']], q.m.junto ? '1' : '', ed, 'Como vêm as pranchas') + (junta(q) ? juntaAviso(q, ed) + (q.pts.some(function (p) { return X.sit(anx(q, q.D.gav.filter(function (g) { return g[0] === q.D.junto[0]; })[0], p), q.id).ok; }) ? '<p class="sup-nota">Os PDFs já enviados por ponto ficam guardados, mas não entram neste relatório.</p>' : '') : '') : ''; }
    function ptCx(q, pid, ed) {
      var p = q.pts.filter(function (x) { return x.id === pid; })[0]; if (!p) return ''; var y = pt(q.m, pid), s = q.D.sol ? sol(q, p) : null;
      var h = p.fora ? '<p class="sup-falta">Este ponto não está mais no cadastro do ' + esc(q.k3) + '. Tire-o da demanda, em Nossa medição.</p>' : '';
      h += '<ul class="sup-mt-l">' + gavs(q, p).map(function (g) {
        var ca = 'pt|' + pid + '|fora|' + g.k, fx9 = y.fx[g.k], nao = ed && (g.st === 'fora' || (g.st === 'falta' && !g.sumiu)) ? ntBts(ca, g.st === 'fora', fx9) : '', cxN = liNt(ntCx(q, ca, minus(g.nome) + (q.pts.length > 1 ? ' · ' + p.nome : ''), g.k === 'ft' ? 'Não há registro fotográfico deste ' + (pid === 'L' ? 'local' : 'ponto') + '.' : g.k === 'fol' ? 'Não houve ensaio neste ponto.' : 'Não há ' + minus(g.nome) + ' deste ' + (pid === 'L' ? 'local' : 'ponto') + '.'));
        if (g.k === 'ft') return gaveta(g.st === 'ok', g.nome, g.st === 'fora' ? ntDet(fx9) : g.n ? pl(g.n, 'foto escolhida da Galeria', 'fotos escolhidas da Galeria') + (g.sumiu ? ' · ' + pl(g.sumiu, 'saiu', 'saíram') + ' de lá: toque em Trocar' : g.st === 'erro' ? ' · <span class="sup-falta sup-imp">não deu para ler a Galeria</span>' : g.st === 'lendo' ? ' · lendo a Galeria…' : '') : g.st === 'opc' ? 'opcional' : 'falta', (g.st === 'erro' && g.n ? bt('gtenta', pid, 'Tentar de novo') : '') + (ed && g.st !== 'fora' ? bt('gal', pid, gal === q.id + '|' + pid ? 'Fechar' : g.n ? 'Trocar' : 'Escolher') : '') + nao, g.st === 'fora' ? 'cz' : '') + cxN + (gal === q.id + '|' + pid && g.st !== 'fora' ? '<li class="sup-mt-gal">' + galeria(q, p, y) + '</li>' : '');
        return gaveta(g.st === 'ok', g.nome, g.st === 'opc' ? 'opcional' : g.st === 'fora' ? ntDet(fx9) : detPdf(g.st, g.sit), upl(g.it, g.sit, ed) + nao, g.st === 'fora' ? 'cz' : '') + cxN;
      }).join('') + '</ul>';
      if (q.D.nota) h += '<p class="sup-nota">' + esc(q.D.nota) + '</p>';
      if (q.D.am && !y.fora.fol) h += area('pt|' + pid + '|am', y.am, 'Amostras (estacas)', 2, ed, 'ex.: 894,42; 894,80; 895,10');
      if (s) h += '<p class="sup-mt-solp">' + (q.D.sol.n || 'Solução') + ': ' + (s.t ? '<b>' + esc(s.t) + '</b> · vem do ' + (q.D.am ? 'quadro dos pontos estudados' : q.D.sol.bl ? 'bloco “' + q.D.sol.bl + '”' : 'quadro das soluções') : '<b class="sup-falta">falta</b>') + ' ' + '<button type="button" class="sup-lnk" data-s="rel-bl" data-p="' + esc(q.id) + '" data-v="393:mtsol">' + (s.t ? 'Mudar' : 'Escrever') + '</button></p>';
      return h;
    }
    function dia(t) { var d = new Date(t); return isNaN(d) ? '' : d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2); }
    function galeria(q, p, y) {
      var k = q.id + '|' + p.id, g = GAL[k]; if (!g) { g = GAL[k] = {}; X.galeria(q.R, p).then(function (l) { if (l == null) g.sem = 1; else g.l = l.filter(function (z) { return !z.del; }).sort(function (a, b) { return a.em < b.em ? 1 : -1; }); }, function (e) { g.erro = X.erroTxt(e); }).then(function () { X.redes(); }); }
      if (g.erro) return '<p class="sup-falta sup-imp">Não deu para ler a Galeria: ' + esc(g.erro) + '. ' + bt('gtenta', p.id, 'Tentar de novo') + '</p>'; if (g.sem) return '<p>Este acesso não vê a Galeria da equipe.</p>'; if (!g.l) return '<p role="status">Lendo a Galeria…</p>';
      X.minis(); var perto = g.l.filter(function (z) { return p.id === 'T' || z.pid === p.id || (p.a != null && z.km != null && z.km >= p.a - 0.3 && z.km <= p.b + 0.3) || (!q.R.ct && z.perto); }), l = galT || !perto.length ? g.l : perto, ids = y.fotos.map(function (z) { return z.id; }), mx = 60;
      if (!g.l.length) return '<p>A Galeria não tem foto ' + (q.R.ct ? 'do ' + esc(q.k3) : 'perto deste km') + '.</p>';
      var fora = y.fotos.filter(function (z) { return !g.l.some(function (w) { return w.id === z.id; }); }).length;
      return (!perto.length ? '<p class="sup-nota">Nenhuma foto perto ' + (p.id === 'L' ? 'deste local' : 'deste ponto') + ': estas são as outras do ' + esc(q.k3) + '.</p>' : g.l.length > perto.length ? '<p class="sup-nota">' + (galT ? 'Todas as do ' + esc(q.k3) : 'As do ponto e as tiradas a até 300 m') + '. <button type="button" class="sup-lnk" data-s="mont-gtodas" data-v="' + esc(p.id) + '">' + (galT ? 'Ver só as do ponto' : 'Ver todas do contrato') + '</button></p>' : '') + (fora ? '<p class="sup-falta">' + pl(fora, 'foto escolhida saiu', 'fotos escolhidas saíram') + ' da Galeria. ' + bt('glimpa', p.id, 'Tirar da escolha') + '</p>' : '') +
        '<div class="sup-p6-gal">' + l.slice(0, mx).map(function (z) { var on = ids.indexOf(z.id) >= 0, tx9 = (z.desc || z.ponto || 'Foto') + (z.km != null ? ', km ' + X.km(z.km) : '') + ', ' + X.dBr(dia(z.em)); return '<button type="button" data-s="mont-foto" data-k="' + esc(p.id) + '" data-v="' + esc(z.id) + '" aria-pressed="' + on + '" aria-label="' + esc(tx9) + '"' + (grav ? ' disabled' : '') + '><span class="nc-ft" data-foto="' + esc(z.id) + '"><img alt=""></span><small>' + (z.km != null ? 'km ' + X.km(z.km) + ' · ' : '') + esc(X.dBr(dia(z.em)).slice(0, 5)) + '</small></button>'; }).join('') + '</div>' + (l.length > mx ? '<p class="sup-nota">As ' + mx + ' mais novas de ' + l.length + '.</p>' : '');
    }

    // ================================================================ os cliques e os campos
    function guarda(iso, id, cas, msg) {   // cas = { caminho: valor }: só estes caminhos mudam no que está no banco
      if (grav) return Promise.resolve(false); var kb = ck(iso, id) + '|', rs = rasc(iso, id), troca = Object.keys(cas).filter(function (ca) { return rs[ca] !== undefined && B9[kb + ca] !== undefined && B9[kb + ca] !== sg(le(cru(iso, id), ca)); }), qm = troca.length === 1 && /^tx\|/.test(troca[0]) ? obj(le(cru(iso, id), troca[0])).por : '';
      if (troca.length && !X.pergunta((qm || 'Outra pessoa') + ' guardou ' + (troca.length === 1 ? 'outra coisa neste mesmo campo' : 'outra coisa em ' + troca.length + ' dos campos que você mudou') + ' enquanto você escrevia. Trocar pelo que está na sua tela?\n\nPara ver o que foi guardado, toque em Cancelar e depois em Descartar.')) return Promise.resolve(false);
      var qh = ctx(id, iso); grav = true; X.desenha();
      return X.grava(iso, function (d) {
        d.mont = obj(d.mont); var o = d.mont[id] = obj(d.mont[id]), tpA = o.tp || cas.tp || null, sig = { por: X.nome(), em: new Date().toISOString() };
        Object.keys(cas).forEach(function (ca) { var v = cas[ca]; if (/^sai\|/.test(ca)) { var o3 = obj(d.mont[ca.slice(4)]); v.l.forEach(function (z) { delete obj(o3.fu)[z]; }); delete o3.ld; delete o3.dv; if (v.foi) o3.foi = v.foi; d.mont[ca.slice(4)] = o3; return; } if (/^tx\|/.test(ca) && v != null) v = Object.assign(v.sem ? { sem: 1 } : { t: String(v.t).trim() }, sig, !v.sem && qh && /^tx\|(ap|de)$/.test(ca) ? { h: hash(autoTx(qh, ca.slice(3))) } : {}, qh && qh.D.tipo && (v.tp || qh.m.tp) ? { tp: v.tp || qh.m.tp } : {}); var o2 = onde(iso, id, ca) === id ? o : (d.mont[onde(iso, id, ca)] = obj(d.mont[onde(iso, id, ca)])); poe(o2, ca, v); if (o2 !== o) { o2.por = sig.por; o2.em = sig.em; } if (/^fu\|/.test(ca) && qh) { o2.onde = qh.R.ct ? 'do ' + qh.k3 : 'de ' + qh.pts[0].nome; if (!qh.R.ct && qh.pts[0].a != null) o2.km = qh.pts[0].a; else delete o2.km; o2.ct = qh.k3; } if (ca === 'nm') poe(o, 'nmt', v ? tpA : null); });
        if (cas.tp) { Object.keys(obj(o.tx)).forEach(function (k) { if (k !== 'ap' && k !== 'de' && o.tx[k] && !o.tx[k].tp) o.tx[k].tp = tpA; }); if (o.nm && !o.nmt) o.nmt = tpA; }   // o que foi escrito sem dizer o tipo fica com o de antes (ou com o primeiro escolhido)
        o.por = sig.por; o.em = sig.em;
      }).then(function () { var k = ck(iso, id), r = R9[k]; if (r) { Object.keys(cas).forEach(function (ca) { var tx2 = /^tx\|/.test(ca) && r[ca] && cas[ca] && !cas[ca].sem; if (r[ca] === undefined || (tx2 ? String(r[ca].t).trim() === String(cas[ca].t).trim() : JSON.stringify(cv(ca, r[ca])) === JSON.stringify(cas[ca]))) delete r[ca]; }); if (!Object.keys(r).length) delete R9[k]; } if (msg) X.toast(msg, 3500); return true; }, function (e) { X.toast('Não deu para gravar: ' + X.erroTxt(e) + '. O que foi escrito continua na tela.', 7000); return false; })
        .then(function (ok) { grav = false; X.mudou(mudei()); X.desenha(); return ok; });
    }
    function cv(ca, v) { return NUMERO.test(ca) && v != null ? numBr(v) : v; }
    function acao(a, b, id) {
      var iso = X.iso(), v = b.getAttribute('data-v') || '', k = b.getAttribute('data-k') || '', q = iso && ctx(id, iso), u = {}; if (!q || grav) return;
      if (a === 'mont-gal') { gal = gal === id + '|' + v ? '' : id + '|' + v; galT = false; X.desenha(); X.foco('.sup-mt [data-s="mont-gal"]', true); if (gal) X.minis(); return; }
      if (a === 'mont-gtodas') { galT = !galT; X.desenha(); X.foco('.sup-mt [data-s="mont-gtodas"]', true); return X.minis(); }
      if (a === 'mont-gtenta') { delete GAL[id + '|' + v]; if (X.fotTenta) X.fotTenta(); return X.desenha(); }
      if (a === 'mont-volta') { delete R9[ck(iso, id)]; X.mudou(mudei()); X.desenha(); return X.foco('.sup-mt button, .sup-mt input, .sup-mt textarea', true); }
      if (!pode(iso)) return;
      if (a === 'mont-foto' || a === 'mont-glimpa') {
        var pid = a === 'mont-foto' ? k : v, l = pt(q.m, pid).fotos.slice(), g = (GAL[id + '|' + pid] || {}).l || [];
        if (a === 'mont-glimpa') l = l.filter(function (z) { return g.some(function (w) { return w.id === z.id; }); });
        else { var i = l.map(function (z) { return z.id; }).indexOf(v), z9 = g.filter(function (z) { return z.id === v; })[0]; if (i >= 0) l.splice(i, 1); else if (!z9) return; else if (l.length >= MAXF) return X.toast('São até ' + MAXF + ' fotos por ponto. Tire uma para pôr outra.', 5000); else { var nf = { id: z9.id, km: z9.km, d: dia(z9.em), t: String(z9.desc || '').slice(0, 120) }, la = z9.lat == null || z9.lat === '' ? NaN : Number(z9.lat), lo = z9.lng == null || z9.lng === '' ? NaN : Number(z9.lng); if (isFinite(la) && isFinite(lo)) { nf.la = la; nf.lo = lo; } l.push(nf); } }
        muda(iso, id, 'pt|' + pid + '|fotos', l); X.desenha(); X.foco('.sup-mt [data-s="mont-foto"][data-v="' + v + '"]'); return X.minis();
      }
      if (a === 'mont-fuusa') { if (mudou(iso, id)) return X.toast('Guarde ou descarte o que está escrito antes de trazer o quadro.', 5000); var a9 = achados(q).filter(function (x) { return x.iso + '|' + x.k === v; })[0]; if (!a9 || (q.m.fu || []).length) return; var pd9 = pdfsDe(q, a9); if (pd9.sem) { if (pd9.sem === 2 && X.relerDrive) X.relerDrive(); else X.redes(); return X.toast(pd9.sem === 2 ? 'O Drive não respondeu sobre o laudo desse quadro. O site está pedindo de novo: toque outra vez em instantes.' : 'O site ainda está procurando o laudo desse quadro no Drive. Toque outra vez em instantes.', 5000); } a9.l.forEach(function (x) { var y = { t: 1 }; Object.keys(x).forEach(function (z) { if (z !== 'id' && x[z] != null && x[z] !== '' && (z !== 'p' || a9.pt)) y[z] = x[z]; }); u['fu|' + x.id] = y; }); if (a9.m.nac) u.nac = 1; u.ld = Object.keys(pd9.ld).some(function (g) { return pd9.ld[g].length; }) ? pd9.ld : null; u.dv = a9.iso === iso ? a9.m.dv || null : a9.iso + '|' + a9.k; if (a9.iso === iso) u['sai|' + a9.k] = { l: a9.l.map(function (x) { return x.id; }), foi: pd9.foi };   /* no mesmo mês o quadro muda de lugar, não é copiado: o furo não pode ser cobrado duas vezes */ return guarda(iso, id, u, u.ld ? 'Quadro trazido. Confira os metros e o laudo.' : 'Quadro trazido. Ele não tinha laudo enviado.').then(function () { X.foco('.sup-mt input, .sup-mt button', true); }); }
      if (a === 'mont-fumais') { var ls = q.m.fu || [], nv = 'f' + Date.now().toString(36) + Math.floor(Math.random() * 1296).toString(36), ul = ls[ls.length - 1]; muda(iso, id, 'fu|' + nv + '|o', ls.reduce(function (s, x) { return Math.max(s, x.o); }, 0) + 1); if (ul && ul.j) muda(iso, id, 'fu|' + nv + '|j', ul.j); if (ul && ul.p) muda(iso, id, 'fu|' + nv + '|p', ul.p); X.desenha(); return X.foco('.sup-mt [data-mont="fu|' + nv + '|n"]', true); }
      if (a === 'mont-fumenos') { var rf9 = R9[ck(iso, id)] || {}; Object.keys(rf9).forEach(function (ca) { if (ca.indexOf('fu|' + v + '|') === 0) { delete rf9[ca]; delete B9[ck(iso, id) + '|' + ca]; } }); muda(iso, id, 'fu|' + v, null); X.desenha(); return X.foco('.sup-mt [data-s="mont-fumais"]', true); }
      if (a === 'mont-ok' && q.D.fu) { var rv = R9[ck(iso, id)] || {}; (q.m.fu || []).forEach(function (x) { if (FUA.concat(FUB).some(function (k) { return k !== 'j' && x[k] != null && x[k] !== ''; }) || Object.keys(rv).some(function (ca) { return ca.indexOf('fu|' + x.id + '|') === 0 && ca.slice(-2) !== '|o' && ca.slice(-2) !== '|j' && ca.slice(-2) !== '|p' && rv[ca]; })) return; Object.keys(rv).forEach(function (ca) { if (ca.indexOf('fu|' + x.id + '|') === 0) { delete rv[ca]; delete B9[ck(iso, id) + '|' + ca]; } }); muda(iso, id, 'fu|' + x.id, null); }); }   // linha sem nada não é guardada
      if (a === 'mont-ok' && q.D.fu && (q.m.ld || q.m.dv) && !(vale(iso, id).fu || []).some(function (x) { return x.t; })) { u.ld = null; u.dv = null; }   // não sobrou nenhuma linha do quadro trazido: o laudo de lá não vale mais
      if (a === 'mont-ok') { var r = rasc(iso, id), er = ''; Object.keys(r).forEach(function (ca) { var tm = ca === 'qd' ? String(r[ca] || '').length : /^tx\|/.test(ca) && r[ca] ? String(r[ca].t || '').length : 0, mx = ca === 'qd' ? MAXQ : MAXT; if (tm > mx) er = (ca === 'qd' ? 'O quadro de quantidades' : 'O texto “' + txDef(q.R.cod, ca.slice(3), q.m.tp)[0] + '”') + ' tem ' + X.qtd(tm) + ' letras, e cabem ' + X.qtd(mx) + '. Nada foi cortado nem guardado: ' + (ca === 'qd' ? 'envie o quadro em PDF.' : 'encurte o texto.'); if (ca === 'n0' && r[ca] != null && !(r[ca] >= 1 && r[ca] < 900 && Math.floor(r[ca]) === r[ca])) er = 'O número do primeiro ponto vai de 1 a 899.'; if (NUMERO.test(ca) && r[ca] != null && !(numBr(r[ca]) > 0) && !(numBr(r[ca]) === 0 && /\|ex$/.test(ca))) er = numBr(r[ca]) === 0 ? 'O número tem de ser maior que zero. Para tirar, apague o campo.' : 'Confira o número "' + String(r[ca]).slice(0, 30) + '": use só algarismos e vírgula, como 22.212,75.'; u[ca] = cv(ca, r[ca]); }); if (er) return X.toast(er, 5000); if (!Object.keys(u).length) return X.desenha(); gal = ''; return guarda(iso, id, u, 'Guardado.').then(function () { X.foco('.sup-mt button, .sup-mt input, .sup-mt textarea', true); }); }
      if (a === 'mont-solcerto') { q.pts.forEach(function (p) { var s = sol(q, p); if (s.conf) u['pt|' + p.id + '|sol'] = s.t; }); return guarda(iso, id, u, 'Soluções conferidas.').then(function () { X.foco('.sup-mt textarea, .sup-mt button', true); }); }
      if (a === 'mont-medcerto') { u.mok = v; return guarda(iso, id, u, 'Conferido.').then(function () { X.foco('.sup-mt button, .sup-mt input', true); }); }
      if (a === 'mont-nmcerto') { u.nmt = q.m.tp; return guarda(iso, id, u, 'Conferido.').then(function () { X.foco('.sup-mt button, .sup-mt input', true); }); }
      if (a === 'mont-jcerto') { u.jp = jpDe(q); return guarda(iso, id, u, 'Conferido.').then(function () { X.foco('.sup-mt button, .sup-mt input', true); }); }
      if (a === 'mont-seg' && k === 'junto') { u.junto = v === '1' ? 1 : null; u.jp = v === '1' ? jpDe(q) : null; return guarda(iso, id, u).then(function () { X.foco('.sup-mt [data-s="mont-seg"][data-k="junto"][data-v="' + v + '"]', true); }); }
      if (a === 'mont-seg' && k === 'so') { if (mudou(iso, id)) return X.toast('Guarde ou descarte o que está escrito antes de trocar o laudo.', 5000); u.so = v === '1' ? 1 : null; if ((cru0(iso, id).so === 1) === (v === '1')) return; return guarda(iso, id, u, v !== '1' && Object.keys(obj(cru0(iso, id).fu)).length ? 'O quadro próprio fica guardado e volta se você escolher de novo.' : '').then(function () { X.foco('.sup-mt [data-s="mont-seg"][data-k="so"][data-v="' + v + '"]', true); }); }
      if (a === 'mont-seg') { u[k] = le(cru(iso, id), k) === v ? null : v; if (k === 'tp') { var r8 = rasc(iso, id); if (r8.nm !== undefined) u.nm = r8.nm; if (u.tp) Object.keys(r8).forEach(function (ca) { if (/^tx\|/.test(ca) && r8[ca] && !r8[ca].tp) r8[ca].tp = q.m.tp || v; }); } return guarda(iso, id, u).then(function () { X.foco('.sup-mt [data-s="mont-seg"][data-k="' + k + '"][data-v="' + v + '"]', true); }); }
      if (/^mont-nao-/.test(a)) {
        var md9 = v; v = k || v; var idn = id + '|' + v, abr = function (m) { nt9 = { id: idn, m: m }; X.desenha(); X.foco('.snt [aria-pressed="true"]', true); };
        if (a === 'mont-nao-abre') { if (nt9 && nt9.id !== idn && T9[nt9.id] != null && !X.pergunta('Há uma frase escrita em outro “Não tem” que ainda não foi guardada. Abrir este e perder a frase?')) return; if (nt9 && nt9.id !== idn) delete T9[nt9.id]; X.mudou(mudei()); return abr(b.getAttribute('data-nt') || 'ex'); }
        if (a === 'mont-nao-modo') return abr(md9);   // no painel, data-v é a opção e data-k é o caminho
        if (a === 'mont-nao-sai') { nt9 = null; delete T9[idn]; X.mudou(mudei()); X.desenha(); return X.foco('.sup-mt [data-s="mont-nao-abre"][data-v="' + v + '"], .sup-mt button', true); }
        var pede = a === 'mont-nao-pede', mn = nt9 && nt9.id === idn ? nt9.m : 'ex', cxa = document.querySelector('.snt textarea[data-mont="nao|' + v + '"]'), fr9 = pede || mn === 'ti' ? '' : String(cxa ? cxa.value : '').trim();
        if (!pede && mn === 'ex' && !fr9) return X.toast('Escreva a frase antes.', 3000);
        if (v === 'nac') u.nac = null;
        else if (/^tx\|/.test(v)) { u[v] = mn === 'ti' ? { sem: 1 } : { t: fr9 }; var r7 = R9[ck(iso, id)]; if (r7) delete r7[v]; }
        else if (/\|nx$/.test(v)) { u[v] = fr9 || null; if (!pede && mn === 'ti') u.nac = 1; else if (fr9) u.nac = null; }
        else { u[v] = pede ? null : 1; u[fxDe(v)] = fr9 || null; }
        return guarda(iso, id, u, pede ? 'Voltou a ser pedido.' : 'Guardado.').then(function (ok) { if (!ok) return; nt9 = null; delete T9[idn]; X.mudou(mudei()); X.desenha(); X.foco('.sup-mt [data-s="mont-nao-abre"][data-v="' + v + '"], .sup-mt button', true); });
      }
      if (a === 'mont-fora') { u[v] = le(cru(iso, id), v) === 1 ? null : 1; return guarda(iso, id, u).then(function () { X.foco('.sup-mt [data-s="mont-fora"][data-v="' + v + '"], .sup-mt button', true); }); }
      if (a === 'mont-certo' || a === 'mont-semtx' || a === 'mont-comtx') { u['tx|' + v] = a === 'mont-certo' ? { t: tx(q, v).t } : a === 'mont-semtx' ? { sem: 1 } : null; if (a !== 'mont-certo') { var r2 = R9[ck(iso, id)]; if (r2) delete r2['tx|' + v]; } return guarda(iso, id, u).then(function () { X.foco('.sup-mt textarea[data-mont="tx|' + v + '"], .sup-mt button', true); }); }
    }
    function campo(t, fim, id) {
      var iso = X.iso(), ca = t.getAttribute('data-mont'), v = t.value, antes; if (!iso || !pode(iso) || grav) return; antes = mudou(iso, id);
      if (/^nao\|/.test(ca)) { var kn = id + '|' + ca.slice(4); T9[kn] = v; X.mudou(mudei()); return; }   // v477
      if (/^tx\|/.test(ca)) { var g = le(cru(iso, id), ca), q = ctx(id, iso, true); if (v.trim() === ((g && g.t) || (q ? tx(q, ca.slice(3)).t.trim() : ''))) { var r = R9[ck(iso, id)]; if (r) { delete r[ca]; if (!Object.keys(r).length) delete R9[ck(iso, id)]; } X.mudou(mudei()); } else muda(iso, id, ca, v.trim() ? (q && q.D.tipo && q.m.tp ? { t: v, tp: q.m.tp } : { t: v }) : null); }
      else if (NUMERO.test(ca)) { var g3 = le(cru(iso, id), ca), v3 = v.trim().slice(0, 30); muda(iso, id, ca, !v3 ? null : g3 != null && numBr(v3) === g3 ? g3 : v3); }
      else if (ca === 'n0') muda(iso, id, ca, v.trim() ? Number(v) : null);
      else if (/\|sol$/.test(ca)) { var q2 = ctx(id, iso, true), p = q2.pts.filter(function (x) { return 'pt|' + x.id + '|sol' === ca; })[0], s0 = p ? sol(q2, p) : { t: '' }; if (s0.de && v === s0.t) muda(iso, id, ca, null); else muda(iso, id, ca, v.slice(0, 400)); }
      else muda(iso, id, ca, ca === 'qd' ? v : v.slice(0, 600));
      if (antes !== mudou(iso, id)) barra(t, iso, id);
    }
    // o "Guardar" aparece e some sem redesenhar a caixa (o cursor fica onde está)
    function barra(t, iso, id) { var cx = t.closest('.sup-mt'), g = cx && cx.querySelector('.sup-mt-g'), h = guardarBt(iso, id); if (!cx) return; if (g) g.remove(); if (h) cx.querySelector('#supAnxEnv').insertAdjacentHTML('beforebegin', h); }
    // os PDFs que faltam num relatório, para o Painel e para o Pacote
    return { blocos: blocos, corpo: corpo, plano: plano, sub: sub, caixa: caixa, acao: acao, campo: campo, mudei: mudei, larga: function () { nt9 = null; T9 = {}; R9 = {}; B9 = {}; gal = ''; galT = false; }, sai: function () { nt9 = null; T9 = {}; R9 = {}; B9 = {}; GAL = {}; gal = ''; }, tenta: function () { GAL = {}; }, _t: { ctx: ctx, tx: tx, sol: sol, entrega: entrega, ficha393: ficha393, snv: snv, medida: medida, coord: coord, empresa: empresa, quant: quant, furos: furos, achados: achados, txs: txs, mapaDe: mapaDe } };
  }
  return { P: P, CODS: CODS, TX: TX, TIPOS: TIPOS, numBr: numBr, quads: quads, regs: regs, idDe: idDe, campDe: campDe, pontos: pontos, limpa: limpa, tipoAnx: tipoAnx, tela: tela };
})();
