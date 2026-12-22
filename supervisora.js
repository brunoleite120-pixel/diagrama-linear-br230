/*
 * v305 (proposta de 08/12/2026, pranchas Sup 5 e Sup 6): a Supervisão (CT 02 00393/2022, Consórcio Magna/Enecon) numa tela
 * própria, aberta pela coluna do computador, pela lista de todos os contratos e pelos Contratos do celular.
 *   - Visão geral: o que a supervisora já tem cadastrado para montar a medição e o que vem depois.
 *   - Fichas dos contratos: o que os relatórios repetem de cada contrato e o SIAC não traz (edital, processo SEI, SNV, OS,
 *     vigência, ART, CAT, fiscal, responsável técnico). Cadastrado uma vez; cada troca fica no histórico ("vale desde").
 *   - Km nos relatórios ("os dois"): o km do contrato e, entre parênteses, a série que os relatórios enviados usam.
 *   - Lista mestra: a tabela do Produto 01, feita das fichas e dos prazos do site.
 *   - (v306) Equipe e DIPs. (v307) Construtoras no mês: equipe, avaliação e check list de cada contrato, na tabela sup_mes.
 * A ficha mora no próprio contrato (campo "ficha", sobe pela fila de sempre, como os prazos e os valores):
 *   c.ficha = { campo: [{ v, desde, fonte, por, em }, ...] }   o último item é o que vale; os anteriores são o histórico.
 * Editam: Administrador, engenheiro e auxiliar (nível 2 ou mais). Os outros só leem.
 *
 *   var s = Supervisora(api); s.abrir('fichas')
 *   api: modal(html, onSubmit, cls), closeModal(depois), esc, toast, contratos(), sup(), pode() (editar), nome() (quem edita),
 *        salvar(c) (grava o contrato), ctNome(c), ctNumero(c), ctCor(c), conserva(c), semContrato(c), medicoes() (null ou função
 *        que abre as Medições do 393), copiar(texto), sup393(), gravarSup(campo, v), admin(), assinLista/assinLer/assinGravar,
 *        mesLer() e mesGravar(contrato, mes, dados, versao) (v307)
 */
(function () {
  'use strict';

  var CAMPOS = [
    ['edital', 'Nº do edital', 'ex.: 000508/2023-00'],
    ['processo', 'Processo SEI base', 'ex.: 50602.000040/2023-45'],
    ['snvIni', 'SNV inicial', 'ex.: KM 613,50: 230BPA1485'],
    ['snvFim', 'SNV final', 'ex.: KM 744: 230BPA1530'],
    ['pontos', 'Pontos críticos / trecho', 'ex.: KM 613,50; 743,40; 744'],
    ['os', 'Ordem de serviço', ''],
    ['iniVig', 'Início da vigência', 'dd/mm/aaaa'],
    ['prevTerm', 'Prev. inicial do término', 'dd/mm/aaaa'],
    ['dataBase', 'Data base do orçamento', 'mm/aaaa'],
    ['art', 'ART', ''],
    ['artResp', 'Profissional da ART', 'engenheiro responsável'],
    ['artTerm', 'Término previsto na ART', 'dd/mm/aaaa'],
    ['cat', 'CAT', ''],
    ['fiscal', 'Fiscal do contrato', 'titular / substituto'],
    ['resp', 'Responsável técnico', 'da construtora']
  ];
  var KMREL = [['kmRelIni', 'Km inicial nos relatórios'], ['kmRelFim', 'Km final nos relatórios']];
  var MESES = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];

  // v319: os títulos das tabelas (faixa cinza) da 46ª, usados também pelo Excel da medição (medicoes.js)
  window.SUP_TAB_TIT = {
    'ct-393': 'SUPERVISÃO - LOTE ÚNICO - DNIT/PA - CONSÓRCIO MAGNA ENECON - CONTRATO 02 00393/2022',
    'ct-558': 'CONSTRUÇÃO - LOTE 02 - DNIT/PA - ETHOS ENGENHARIA DE INFRAESTRUTURA - CONTRATO 02 00558/2025',
    'ct-310': 'CONSTRUÇÃO - LOTE 02 - DNIT/PA - LCM CONSTRUÇÃO E COMÉRCIO - CONTRATO 02 00310/2023',
    'ct-419': 'CONSTRUÇÃO - LOTE 03 - DNIT/PA - VIA OESTE - CONTRATO 02 00419/2023',
    'ct-264': 'CONSTRUÇÃO - LOTE 04 - DNIT/PA - LCM CONSTRUÇÃO E COMÉRCIO - CONTRATO 02 00264/2023',
    'ct-731': 'CONSTRUÇÃO - LOTE ÚNICO - DNIT/PA - LCM CONSTRUÇÃO E COMÉRCIO - CONTRATO 02 00731/2022',
    'ct-665': 'CONSTRUÇÃO - LOTE 05 - DNIT/PA - LCM CONSTRUÇÃO E COMÉRCIO - CONTRATO 02 00665/2024',
    'ct-437': 'CONSTRUÇÃO - LOTE 01 - DNIT/PA - LCM CONSTRUÇÃO E COMÉRCIO - CONTRATO 02 00437/2021',
    'ct-438': 'CONSTRUÇÃO - LOTE 02 - DNIT/PA - LCM CONSTRUÇÃO E COMÉRCIO - CONTRATO 02 00438/2021',
    'ct-709': 'SINALIZAÇÃO - LOTE ÚNICO - DNIT/PA - SINALISA SEGURANÇA VIÁRIA LTDA - CONTRATO 02 00709/2021'
  };

  // v321: as listas das avaliações e dos check lists ficam fora da tela, para o Excel da medição (medicoes.js) usar as mesmas
    var AV_COND = [['servicos', 'Serviços e prazos'], ['equipe', 'Equipe técnica'], ['equipamentos', 'Equipamentos'], ['qualidade', 'Controle de Qualidade'],
      ['seguranca', 'Segurança do Trabalho'], ['ambiente', 'Meio Ambiente'], ['atendimento', 'Atendimento à Supervisora']];
    var AV_SERV = [['terrapleno', 'Terrapleno'], ['pavimento', 'Pavimento'], ['drenagem', 'Drenagem e OAC'], ['oae', 'OAE'], ['sinalizacao', 'Sinalização e Segurança'], ['ambiente', 'Meio Ambiente']];
    var NOTA_TXT = { '3': 'bom', '2': 'satisfatório', '1': 'insatisfatório', '0': 'péssimo', 'x': 'não se aplica' };
    var CHECK = ['Existem placas de identificação da obra/contrato e do Órgão Contratante?',
      'Existem marcos de identificação dos segmentos rodoviários Pavimentados e não Pavimentados, integrantes deste Instrumento Contratual?',
      'Os Pontos Críticos identificados na malha Pavimentada e não Pavimentada estão devidamente sinalizados?',
      'As revisões/alterações no projeto foram discutidas com a Supervisora?',
      'As jazidas exploradas são as indicadas no projeto ou na revisão de projeto?',
      'O canteiro de obras apresenta boas condições operacionais, de higiene e segurança?',
      'Foram disponibilizados banheiros químicos aos colaboradores das frentes de serviço?',
      'Os equipamentos e veículos da empresa estão fazendo uso de elementos de identificação da empresa e do órgão contratante',
      'O diário de obra está disponível no canteiro de obras devidamente preenchido?',
      'Os caminhos de serviço e desvios estão bem sinalizados e com boa trafegabilidade?',
      'A disposição do material de bota-fora está sendo feita adequadamente?',
      'Estão sendo controladas as taxas do material aplicado pelo espargidor?',
      'Os resultados dos ensaios estão organizadamente arquivados?',
      'O controle dos parâmetros do CBUQ está sendo executado, inclusive com coleta de amostras?'];
    var CK_OP = [['s', 'Sim', '✓'], ['n', 'Não', '✗'], ['na', 'Não se aplica', '!']];
    // v308: check list de elementos de drenagem superficial (bom, regular, ruim) e check list ambiental (itens 23 a 52, como no Produto 02)
    var DR_OP = [['b', 'Bom', '✓'], ['r', 'Regular', '—'], ['u', 'Ruim', '✗'], ['na', 'Não se aplica', '!']];
    var DREN = ['Os Meios fios sem sarjeta estão em boas condições e limpos?', 'Os Meios fios com sarjeta estão em boas condições e limpos?',
      'As entradas de descidas d’água estão em boas condições e limpos?', 'As saídas d’água estão em boas condições e limpos?',
      'As descidas d’água em degraus estão em boas condições e limpos?', 'Os dissipadores de Energia estão em boas condições e limpos?',
      'As sarjetas (trapezoidal, retangular ou triangular) estão em boas condições e limpos?', 'As valetas de proteção de corte estão em boas condições e limpos?',
      'As valetas de proteção de aterro estão em boas condições e limpos?'];
    var AMB = ['A atuação da empresa permite a minimização da influência da execução das obras, nas rotinas das comunidades locais?',
      'Há no local de execução das obras, técnico responsável pelas atividades ambientais?',
      'As supressões de vegetação estão sendo estritamente necessárias, e somente após o recebimento das autorizações de supressão de vegetação - ASV?',
      'Está sendo informado ao DNIT qualquer tipo de problema provocado por terceiros verificado na faixa de domínio?',
      'A empresa está obedecendo à NORMA DNIT 070/2006-PRO: Condicionantes ambientais das áreas de uso de obras – Procedimento?',
      'A empresa está obedecendo à NORMA DNIT 078/2006-PRO: Condicionantes ambientais pertinentes à segurança rodoviária na fase de obras – Procedimento?',
      'A cópia da Autorização de Supressão Vegetal (ASV) está no local de trabalho durante a supressão vegetal?',
      'Antes do início das atividades de supressão estão sendo identificadas e marcadas as espécies protegidas por lei?',
      'A lista das espécies identificadas está no local de supressão?', 'As placas de sinalização estão colocadas durante a execução do trabalho?',
      'Há técnico florestal identificador de espécies na área de supressão?', 'A documentação da motosserra está disponível enquanto está operando nesse trabalho?',
      'A lenha está sendo empilhada no acostamento da rodovia?', 'Há canteiro de recebimento de lenha em lugar plano dentro da faixa de domínio?',
      'Está sendo baldeado para o canteiro de recebimento a lenha suprimida?',
      'As plântulas de espécies arbóreas protegidas por lei estão sendo identificadas e transplantadas, com registro fotográfico antes e depois da operação do transplante, em área onde não sofrerá supressão?',
      'As espécies das famílias Bromeliaceae e Cactaceae terrestres estão sendo preparadas para serem transplantadas em lugares que tenham o mesmo ambiente de origem?',
      'O material orgânico gerado da supressão está sendo armazenado em locais planos na faixa de domínio para a utilização como camada orgânica no processo de revegetação de área degradada?',
      'Há funcionário preparado para eventual afugentamento de fauna que venha aparecer no local de supressão?',
      'Está sendo apresentado ao órgão emissor da ASV, mensalmente, a quantificação da matéria prima suprimida?',
      'Comunicou-se ao DNIT o início da atividade de supressão da vegetação com 15 dias de antecedência?',
      'Foi apresentado o Programa de Prevenção de Riscos Ambientais (PPRA) acompanhado das respectivas Anotações de Responsabilidade Técnica?',
      'Foi apresentado o Programa de Condições e Meio Ambiente de Trabalho (PCMAT) acompanhado das respectivas Anotações de Responsabilidade Técnica?',
      'Foi apresentado o Programa de Controle Médico de Saúde Ocupacional (PCMSO) acompanhado das respectivas Anotações de Responsabilidade Técnica?',
      'Há técnico em segurança do trabalho disponível para o PCMAT?', 'Há técnico em segurança do trabalho disponível para o PCMSO?',
      'As atividades do PCMAT estão sendo relatadas no livro Diário de Obras?', 'As atividades do PCMSO estão sendo relatadas no livro Diário de Obras?',
      'As empresas estão fornecendo banheiros químicos em quantidade suficiente a atender os colaboradores das frentes de serviço?',
      'A manutenção e limpeza dos banheiros químicos são frequentes?'];
    var CKS = {
      check: { nome: 'Check list geral', itens: CHECK, n0: 1, ops: CK_OP, ano: true, leg: '✓ sim · ✗ não · ! não se aplica' },
      dren: { nome: 'Check list de elementos de drenagem', itens: DREN, n0: 1, ops: DR_OP, ano: true, leg: '✓ bom · — regular · ✗ ruim · ! não se aplica' },
      amb: { nome: 'Check list ambiental', itens: AMB, n0: 23, ops: CK_OP, ano: false, leg: '✓ sim · ✗ não · ! não se aplica (numeração como no Produto 02)' }
    };
  window.SUP_QUADROS = { AV_COND: AV_COND, AV_SERV: AV_SERV, NOTA_TXT: NOTA_TXT, CHECK: CHECK, DREN: DREN, AMB: AMB, CKS: CKS };
  // v376 (melhoria 6): MPs gravadas nesta aba (Menu › Carregar medições ou "Há medição nova"), guardadas mesmo antes de abrir a Supervisão
  var SUP_MP_NOVAS = [], SUP_MP_OUVE = null;
  document.addEventListener('via-mp-gravada', function (e) {
    var d = e && e.detail; if (!d || !d.cid) return;
    SUP_MP_NOVAS = SUP_MP_NOVAS.filter(function (x) { return x.cid !== d.cid; }).concat([{ cid: d.cid, em: d.em || Date.now() }]);
    if (SUP_MP_OUVE) SUP_MP_OUVE(d);
  });
  // v408 (O13): uma regra só para o km e o cadastro incompleto das OAEs (lista das OAEs, menu, volume, P09 e Produto 07)
  // km: número finito, ou texto só com algarismos e um ponto ou uma vírgula decimal; vazio, espaços, texto e outros tipos = sem km; 0 vale
  // incompleta: sem km, ou o nome ainda é o "Nova OAE" que o "+ OAE" do diagrama põe (sem contar espaços nas pontas nem maiúsculas e minúsculas)
  window.SupKm = {
    num: function (v) {
      if (typeof v === 'number') return isFinite(v) ? v : null;
      if (typeof v !== 'string') return null;
      v = v.trim(); if (!/^\d+(?:[.,]\d+)?$/.test(v)) return null;
      v = Number(v.replace(',', '.')); return isFinite(v) ? v : null;
    },
    motivo: function (km, nome) {
      var m = [];
      if (km == null) m.push('falta o km');
      if (/^nova oae$/i.test(String(nome || '').trim())) m.push('o nome ainda é "Nova OAE"');
      return m.join(' e ');
    },
    ponto: function (p) { var k = window.SupKm.num(p.kmIni), loc = k == null ? window.SupKm.num(p.kmLocal) : null; return { km: k, kmLocal: loc, inc: window.SupKm.motivo(k != null ? k : loc, p.nome) }; }
  };
  window.Supervisora = function (api) {
    var esc = api.esc, f = null, pg = 'geral', cidAb = '', sujo = false;

    function hoje() { var d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }
    function dBr(iso) { var m = /^(\d{4})-(\d{2})-(\d{2})/.exec(iso || ''); return m ? m[3] + '/' + m[2] + '/' + m[1] : ''; }
    function km(v) { return typeof v === 'number' && isFinite(v) ? v.toFixed(2).replace('.', ',').replace(/\B(?=(\d{3})+,)/g, '.') : ''; }   // v362 (Sol): 1.006,90
    // v345 (Sol): km e quantidades só nos formatos claros: 794,5 · 1.234,5 · 1.234 (milhar) · 0.125 (ponto decimal); o resto é inválido
    function kmN(t) {
      var s = String(t == null ? '' : t).trim(); if (!s) return null;
      if (/^-?[1-9]\d{0,2}(\.\d{3})+(,\d+)?$/.test(s)) s = s.replace(/\./g, '').replace(',', '.');
      else if (/^-?\d+(,\d+)?$/.test(s)) s = s.replace(',', '.');
      else if (!/^-?\d+(\.\d+)?$/.test(s)) return NaN;
      var n = Number(s); return isFinite(n) ? n : NaN;
    }
    function dinheiro(v) { return typeof v === 'number' && isFinite(v) ? 'R$ ' + v.toFixed(2).replace('.', ',').replace(/\B(?=(\d{3})+(?!\d))/g, '.') : '—'; }
    function lista() { return api.contratos().filter(function (c) { return !api.semContrato(c); }); }
    function ct(id) { return lista().filter(function (c) { return c.id === id; })[0] || null; }
    function hist(c, k) { var h = c && c.ficha && c.ficha[k]; return Array.isArray(h) ? h : []; }
    function valDig(c, k) { var h = hist(c, k); return h.length ? h[h.length - 1].v : ''; }
    // v370: o que a ficha do SIAC já traz (med_base.dados.siac.ficha, gravada na conferência) vale quando o cadastro está vazio;
    // o digitado no cadastro continua mandando (tem "vale desde" e histórico)
    var SIAC_CAMPO = { edital: ['edital'], processo: ['processo'], iniVig: ['inicio_vigencia', 'd'], prevTerm: ['previsao_termino', 'd'], dataBase: ['data_base'] };
    function valSiac(c, k) {
      var m = SIAC_CAMPO[k]; if (!m) return '';
      var f = fichaSiac(c), v = f && f[m[0]];
      if (v == null || v === '') return '';
      return m[1] === 'd' ? (/^\d{4}-\d{2}-\d{2}/.test(String(v)) ? dBr(String(v).slice(0, 10)) : '') : String(v);
    }
    function val(c, k) { return valDig(c, k) || valSiac(c, k); }
    function camposDe(c) { return CAMPOS.concat(api.conserva(c) ? KMREL : []); }
    function cheios(c) { var cs = camposDe(c); return { n: cs.filter(function (x) { return String(val(c, x[0]) || '').trim(); }).length, t: cs.length }; }
    // os prazos e valores que o site já tem (do SIAC): o início, o fim da execução e da vigência confirmados, o PI inicial e o vigente
    // v368: a data que vale é a mais recente entre a ficha do SIAC e os prazos confirmados do cadastro do contrato (a mesma regra da
    // aba Contrato em Medições); o cadastro pode estar à frente do SIAC (TA assinado e publicado que o SIAC ainda não lançou, como o
    // 3º TA do 709) e, sem prazos no cadastro (393), vale o SIAC
    function fichaSiac(c) {
      var f = api.siacFicha ? api.siacFicha(c) : null;
      if (f) return f;
      var r = c && pvDados[c.id];
      return (r && r.base && r.base.siac && r.base.siac.ficha) || null;
    }
    function prazoInfo(c, tipo) {
      var l = (Array.isArray(c.prazos) ? c.prazos : []).filter(function (x) { return x && x.sit === 'conf' && x.data; }), r = null, fonte = '', rot = '';
      l.forEach(function (x) {
        if (tipo === 'ini' && !x.fim && /in[ií]cio/i.test(x.rotulo || '')) { if (!r) { r = x.data; fonte = x.fonte || ''; rot = x.rotulo || ''; } }
        if ((tipo === 'exec' && (x.fim === 'exec' || x.fim === 'ambos')) || (tipo === 'vig' && (x.fim === 'vig' || x.fim === 'ambos'))) {
          if (!r || String(x.data) >= String(r)) { r = x.data; fonte = x.fonte || ''; rot = x.rotulo || ''; }
        }
      });
      var f = fichaSiac(c) || {}, sv = tipo === 'exec' ? f.termino_execucao : tipo === 'vig' ? f.termino_vigencia : f.inicio_servicos;
      sv = /^\d{4}-\d{2}-\d{2}/.test(String(sv || '')) ? String(sv).slice(0, 10) : '';
      if (sv && (!r || (tipo === 'ini' ? false : sv > String(r)))) return { data: sv, siac: sv, deSiac: true, fonte: 'SIAC', rot: '' };
      if (!r) return { data: '', siac: sv, deSiac: false, fonte: '', rot: '' };
      return { data: String(r), siac: sv, deSiac: !!sv && sv === String(r).slice(0, 10), fonte: fonte, rot: rot };
    }
    function prazo(c, tipo) { return prazoInfo(c, tipo).data; }
    // v368: de onde veio a data, para a ficha e a lista de fichas ("fora do SIAC" quando o cadastro está à frente do SIAC)
    function prazoNota(c, tipo) {
      var p = prazoInfo(c, tipo);
      if (!p.data) return '';
      if (p.deSiac) return 'SIAC';
      if (!p.siac) return p.fonte || 'cadastro do contrato';   // sem a ficha do SIAC carregada: só a fonte do cadastro, sem dizer que está fora
      return (p.rot ? p.rot : 'cadastro do contrato') + (p.fonte ? ' (' + p.fonte + ')' : '') + ' · ainda fora do SIAC; no SIAC: ' + dBr(p.siac);
    }
    function valor(c, tipo) {
      var l = (Array.isArray(c.valores) ? c.valores : []).filter(function (x) { return x && x.sit === 'conf' && typeof x.valor === 'number'; }), r = null;
      l.forEach(function (x) {
        var ro = String(x.rotulo || '').toLowerCase();
        if (tipo === 'ini' && /inicial/.test(ro)) r = r == null ? x.valor : r;
        if (tipo === 'vig' && /vigente|inicial/.test(ro) && !/reajuste/.test(ro)) r = x.valor;
      });
      return r;
    }
    // como o SIAC conta (558: 03/10/2025 a 01/10/2028 = 1.095 dias): o primeiro dia entra
    function dias(a, b) { if (!a || !b) return ''; var d = Math.round((Date.parse(b) - Date.parse(a)) / 864e5) + 1; return isFinite(d) ? String(d) : ''; }
    function tipoTxt(c) { return api.conserva(c) ? (c.rotuloTipo === 'sinal' ? 'Sinalização' : 'Conservação') : c.tipo === 'oae' ? 'OAEs (Proarte)' : 'Pontos críticos'; }

    // ---------------- desenho
    // v318 (pedido de 08/12/2026, como na proposta do canvas): a Supervisão abre como página (no computador, ao lado da coluna azul,
    // sem escurecer o resto). Em cima, a barra do contrato com as abas Visão geral · Medições · Medição da supervisora; dentro da
    // Medição da supervisora, a coluna Montagem / Cadastros
    // v327 (08/12/2026): o menu volta a ser o das pranchas Sup 5 a Sup 10 aprovadas (na v307–v311 eu tinha juntado tudo em
    // "Construtoras no mês" sem perguntar). Km nos relatórios e lista mestra ficam dentro de Fichas, como na Sup 6
    // v373 (F2 do caminho do mês, prancha Sup 27): o menu na ordem do trabalho. "Fechar a Nª" com o Painel e os passos 1 a 3 (os passos
    // com mais de uma página mostram as páginas embaixo, até virarem uma página só: Relatórios e anexos no F4);
    // Cadastros que valem todo mês; Consultas. Itens: [página, rótulo, recuado]; ['', rótulo] é só o nome do passo
    // v374: os símbolos do menu, os da prancha Sup 27
    var NAV_IC = {"painel": "<circle cx=\"5\" cy=\"12\" r=\"2.5\"/><circle cx=\"12\" cy=\"12\" r=\"2.5\"/><circle cx=\"19\" cy=\"12\" r=\"2.5\"/><path d=\"M7.5 12h2M14.5 12h2\"/>", "dmes": "<rect x=\"3\" y=\"3\" width=\"18\" height=\"18\" rx=\"2\"/><path d=\"M3 9h18M3 15h18M9 3v18M15 3v18\"/>", "medsup": "<rect x=\"5\" y=\"3\" width=\"14\" height=\"18\" rx=\"2\"/><path d=\"M8 7h8M8 11h2M12 11h2M16 11h0M8 15h2M12 15h2M8 18h6\"/>", "anx": "<path d=\"M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z\"/><path d=\"M14 3v5h5M9 13h6M9 17h6\"/>", "pacote": "<path d=\"M3 7l9-4 9 4v10l-9 4-9-4z\"/><path d=\"M3 7l9 4 9-4M12 11v10\"/>", "fichas": "<path d=\"M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z\"/><path d=\"M14 3v5h5M9 13h6M9 17h6\"/>", "equipe": "<circle cx=\"12\" cy=\"8\" r=\"4\"/><path d=\"M4 21c1-4 4-6 8-6s7 2 8 6\"/>", "art": "<path d=\"M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z\"/><path d=\"M9 12l2 2 4-4\"/>", "textos": "<path d=\"M4 6h16M4 10h16M4 14h10M4 18h12\"/>", "prev": "<circle cx=\"12\" cy=\"12\" r=\"8.5\"/><path d=\"M12 7.5V12l3 2\"/>", "mapas": "<path d=\"M3 6l6-2 6 2 6-2v14l-6 2-6-2-6 2z M9 4v14 M15 6v14\"/>", "icm": "<circle cx=\"12\" cy=\"12\" r=\"8.5\"/><path d=\"M12 7.5V12l3 2\"/>", "audit": "<path d=\"M9 6h11M9 12h11M9 18h11\"/><path d=\"M4 6l1 1 2-2M4 12l1 1 2-2M4 18l1 1 2-2\"/>", "oaes": "<path d=\"M2 16h20M4 16v4M20 16v4M2 12h20\"/><path d=\"M4 12c2-5 14-5 16 0M8 12v4M12 12v4M16 12v4\"/>"};
    function navIc(k) { return NAV_IC[k] ? '<svg class="sup-nic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + NAV_IC[k] + '</svg>' : ''; }
    function navG() {
      var rf = relRef(), tt = rf ? 'Fechar a ' + rf.n + 'ª · ' + mesNome(rf.iso, true) : 'O mês';
      return [[tt, [['painel', 'Painel do mês'], ['dmes', '1 · Dados do mês'], ['s393', 'Supervisão no mês', true], ['medsup', '2 · Nossa medição'], ['anx', '3 · Relatórios e anexos'], ['pacote', '4 · Pacote para o SEI']]],
        ['Cadastros (valem todo mês)', [['fichas', 'Fichas dos contratos'], ['equipe', 'Equipe e DIPs'], ['art', 'ART e certidões'], ['textos', 'Textos-modelo'], ['oaes', 'OAEs · P09 e P14A']]],   // v376: Sup 41
        ['Consultas', [['prev', 'Previsto e realizado'], ['mapas', 'Mapas de situação'], ['icm', 'ICM (histórico)'], ['audit', 'Conferir uma planilha']]]];
      // F3: as páginas Equipes das construtoras, Avaliações e check lists e Chuva abrem pela grade de Dados do mês (casa → contrato e item)
    }
    function navNum(k) {
      // v374 (prancha Sup 27): o andamento dos passos do mês no menu
      if (k === 'painel' || k === 'dmes' || k === 'anx') {
        var rf = relRef(); if (!rf || !mesRows) return '';
        try {
          if (k === 'painel') return painelEst(rf).feitos + ' de 5';
          if (k === 'dmes') {
            if (!window.SupDadosMes) { p1Conta(); return ''; }   // a grade é pequena: carrega para dar o número (v390: uma carga só, sem laço se falhar)
            var c = window.SupDadosMes.conta ? window.SupDadosMes.conta(dmCtx()) : null; return c && c.tot ? c.ok + ' de ' + c.tot : '';
          }
          var E = painelEst(rf); return E.prontos + ' de ' + E.rels.length;
        } catch (e) { return ''; }
      }
      if (k === 'fichas') return String(lista().length);
      if (k === 'equipe') return String(eqAtual().pessoas.length);
      if (k === 'oaes') return window.SupOaes && window.SupOaes.conta ? String(window.SupOaes.conta({ api: api }) || '') : '';   /* v408 (O13): só as de cadastro completo; sem o módulo carregado, sem número (a soma bruta contaria a incompleta) */   // v376
      if (k === 'constr') return String(supConstr(mesSel || (relRef() || {}).iso).length);
      if (k === 'icm') return '';   // v374: ICM (histórico), sem o mês no menu
      return '';
    }
    // v373 (F1, prancha Sup 27): um seletor de medição só, no alto da coluna; Relatórios, Anexos, os cadastros do mês e o ICM seguem
    // a medição escolhida (o mês dela). A em montagem é a padrão; as anteriores servem para consultar e refazer
    function selMedOpc() {
      var a = artRef(); if (!a) return null;
      var cur = relRef(), o = '';
      for (var k = 0; k < 12; k++) {
        var n = a.n - k, iso = mesSoma(a.ref + '-01', -k); if (n < 1) break;
        o += '<option value="' + iso + '"' + (cur && cur.n === n ? ' selected' : '') + '>' + n + 'ª · ' + esc(mesNome(iso, true)) + (k === 0 ? ' (atual)' : '') + '</option>';
      }
      return o;
    }
    function selMedHtml() {
      var o = selMedOpc(); if (o == null) return '<label class="sup-selmed"><span>Medição</span><select disabled><option>lendo…</option></select></label>';
      return '<label class="sup-selmed"><span>Medição</span><select data-sel-med="1" aria-label="Medição em que todas as páginas trabalham">' + o + '</select></label>';
    }
    // v401 (M2, prancha final T00): no celular, a fileira de páginas (7,5 telas de largura) dá lugar a dois seletores no padrão da barra de filtro:
    // Medição (a mesma lista do computador) e Página (abre a folha "Escolher página", com os três grupos e a contagem de cada página)
    function pgNome(on) { var r = ''; navG().forEach(function (g) { g[1].forEach(function (x) { if (x[0] === on) r = x[1]; }); }); return r || 'Escolher'; }
    function mbarHtml(on) {
      var o = selMedOpc(), cur = relRef();
      var med = '<div class="bf-p fl"><span class="bf-t fl"><span class="bf-r">Medição</span><span class="bf-v">' + (cur ? cur.n + 'ª · ' + esc(mesNome(cur.iso, true)) : 'lendo…') + '</span></span><i class="bf-s"></i>' +
        (o == null ? '' : '<select class="bf-sel" data-sel-med="2" aria-label="Medição em que todas as páginas trabalham">' + o + '</select>') + '</div>';
      var pag = '<div class="bf-p fl sup-mbar-pg"><span class="bf-t fl"><span class="bf-r">Página</span><span class="bf-v">' + esc(pgNome(on)) + '</span></span><i class="bf-s"></i>' +
        '<button type="button" class="bf-sel" data-s="pg-folha" aria-haspopup="dialog" aria-label="Página: ' + esc(pgNome(on)) + '. Escolher outra página"></button></div>';
      return '<div class="sup-mbar"><div class="bf cheia">' + med + pag + '</div></div>';
    }
    function folhaHtml(on) {
      var lin = function (x) {
        var rfF = relRef(), mF = x[0] === 'medsup' && rfF && msD && (msD.meds || []).filter(function (m) { return m.n === rfF.n; })[0];
        var c = x[0] === 'audit' ? 'no computador' : x[0] === 'medsup' ? (mF ? (mF.estado === 'rascunho' ? 'rascunho' : 'fechada') : '') : navNum(x[0]);   // a mesma situação que a coluna do computador mostra
        return '<button type="button" class="sup-fo-li' + (x[2] ? ' sub' : '') + '" data-s="pg" data-v="' + x[0] + '"' + (on === x[0] ? ' aria-current="page"' : '') + '><span>' + esc(x[1]) + '</span>' + (c ? '<small>' + esc(c) + '</small>' : '') + '</button>';
      };
      return '<div class="sup-folha" role="dialog" aria-modal="true" aria-label="Escolher página"><div class="sup-fo-fundo" data-s="pg-folha-x"></div><div class="sup-fo-c">' +
        '<div class="sup-fo-h"><b>Escolher página</b><button type="button" class="sup-fo-x" data-s="pg-folha-x" aria-label="Fechar">×</button></div><div class="sup-fo-l">' +
        navG().map(function (g) { return '<div class="sup-fo-g">' + esc(g[0]) + '</div>' + g[1].filter(function (x) { return x[0]; }).map(lin).join(''); }).join('') + '</div></div></div>';
    }
    var CORTE_CEL = '(max-width: 700px)';   /* v402 (C15): uma largura só decide celular ou computador em toda a página (a mesma das regras @media do index.html e do sup-dados-mes.js) */
    var mqC = null, mqF = null;   // v402 (C15): quem escuta a mudança de largura (um só, solto ao fechar ou reabrir a janela)
    function mqSolta() { if (mqC && mqF) { try { if (mqC.removeEventListener) mqC.removeEventListener('change', mqF); else mqC.removeListener(mqF); } catch (e) { /* navegador antigo */ } } mqC = null; mqF = null; }
    var pnTodos = {};   // v403 (C6): listas do Painel abertas por inteiro (p1, p2, cad)
    var pgFolha = false;   // v401: a folha "Escolher página" aberta (celular)
    // a página do menu a que a página aberta pertence (subpáginas acendem a página de cima; v401, Astra: a conciliação fica em Dados do mês)
    function pgOn() { return pg.indexOf('oae') === 0 ? 'oaes' : pg.indexOf('ficha:') === 0 || pg === 'km' || pg === 'mestra' ? 'fichas' : pg.indexOf('mes') === 0 || pg.indexOf('conc:') === 0 || pg === 'constr' || pg === 'aval' || pg === 'siac' || pg === 'semanais' ? 'dmes' : pg.indexOf('prev:') === 0 ? 'prev' : pg.indexOf('rel:') === 0 || pg === 'rel' ? 'anx' : pg; }
    // (Astra, v401) abrir e fechar a folha não refaz a página: o que está digitado fica como está
    function fechaFolha() { pgFolha = false; var fo = f && f.querySelector('.sup-folha'); if (fo) fo.remove(); var pb = f && f.querySelector('[data-s="pg-folha"]'); if (pb) pb.focus({ preventScroll: true }); }
    function html() {
      var on = pgOn(), ge = on === 'geral';
      var nm = trabN(), md = api.medicoes();   // v389 (N16): o título segue a medição de trabalho
      var aba = function (rot, attr, cur) { return '<button type="button" ' + attr + (cur ? ' aria-current="page"' : '') + '>' + rot + '</button>'; };
      return '<div class="sup-top"><i class="sup-cor" aria-hidden="true"></i><div class="sup-tt"><h2 id="modalTitle">Supervisão 393</h2><small>CT 02 00393/2022</small></div>' +
        '<nav class="sup-abas" aria-label="Partes do contrato 393">' + aba('Visão geral', 'data-s="pg" data-v="geral"', ge) +
        (md ? aba('Medições', 'data-s="med"', false) : '') +
        aba('Medição da supervisora' + (nm ? ' <small>' + nm + 'ª</small>' : ''), 'data-s="pg" data-v="painel"', !ge) + '</nav>' +
        '<span class="sup-km">km 301,1 a 999,8 · Consórcio Magna/Enecon</span>' +
        '<button type="button" class="esc-x" data-close aria-label="Fechar">×</button></div>' +
        '<div class="sup-corpo' + (ge ? ' sup-ge' : '') + '">' + (ge ? '' : '<nav class="sup-nav" aria-label="Passos do mês, cadastros e consultas da medição">' + selMedHtml() + navG().map(function (g) {
          return '<span class="sup-cap">' + esc(g[0]) + '</span>' + g[1].map(function (x) {
            if (!x[0]) return '<span class="sup-cap sup-cap-p">' + esc(x[1]) + '</span>';
            var nn = x[0] === 'medsup' ? '' : navNum(x[0]), rfN = relRef(), mN = rfN && msD && (msD.meds || []).filter(function (m) { return m.n === rfN.n; })[0];
            var rot = x[0] === 'medsup' ? esc(x[1]) + (mN ? ' <small>' + (mN.estado === 'rascunho' ? 'rascunho' : 'fechada') + '</small>' : '') : esc(x[1]) + (nn ? ' <small class="cz">' + esc(nn) + '</small>' : '');   // v373 (F1): sem os selos "novo"
            return '<button type="button"' + (x[2] ? ' class="sup-nsub"' : '') + ' data-s="pg" data-v="' + x[0] + '"' + (on === x[0] ? ' aria-current="page"' : '') + '>' + navIc(x[0]) + '<span class="sup-nrot">' + rot + '</span></button>';
          }).join('');
        }).join('') + '<p class="sup-ed">Editam: Administrador, engenheiro e auxiliar. Tudo fica com quem mudou e quando.</p></nav>') +
        (ge ? '' : mbarHtml(on)) + '<div class="sup-pg">' + corpo() + '</div></div>' + (pgFolha && !ge ? folhaHtml(on) : '');
    }
    function corpo() { var x = corpo0(); x = /^(painel|dmes|anx|rel)$/.test(pg) ? mpCartao() + x : x; if (/^(painel|dmes|anx|s393|medsup|pacote|mes|constr|aval|siac|textos|icm|semanais)$|^(rel|mes|conc):/.test(pg)) x = faixaEntregue() + x; return dmVolta && pg !== 'dmes' ? dmBarra() + x : x; }
    // v376 (melhoria 6): a MP gravada relê o contrato aqui (previsto, controle físico, serviços), invalida o Word já montado dos produtos dela
    // e mostra o cartão "o que esta medição muda" no Painel, em Dados do mês e em Relatórios e anexos, até alguém dispensar
    function mpProds(cid) { return cid === 'ct-393' ? ['01'].concat(p14Ids()) : relProds(cid); }   // (Neon, 2ª) o 393 entra na seção 1.2 dos P14 (v446: os do mês)
    function mpNova(d) {
      delete pvDados[d.cid]; delete pvErr[d.cid]; delete pvVai[d.cid]; anxDfpMemo = {};
      mpProds(d.cid).forEach(function (p) { if (relRes[p] && !relRes[p].erro) relRes[p] = null; });
      msCarrega(true);   // a coluna da construtora em Dados do mês e as Disponíveis de Nossa medição
      if (f && f.isConnected && !sujo && !eqR && !mesR && !msSujo && !oaEd()) desenha('manter');
    }
    SUP_MP_OUVE = mpNova;
    SUP_MP_NOVAS.forEach(function (d) { delete pvDados[d.cid]; });
    function mpCartao() {
      if (!SUP_MP_NOVAS.length) return '';
      var rf = relRef();
      return SUP_MP_NOVAS.map(function (d) {
        var c = ctX(d.cid); if (!c) return '';
        pvCarrega(d.cid);
        var r = pvDados[d.cid], mps = (r && r.mps) || [], ult = mps.slice().sort(function (a, b) { return (b.n || 0) - (a.n || 0); })[0];
        var hh = new Date(d.em), hora = String(hh.getHours()).padStart(2, '0') + ':' + String(hh.getMinutes()).padStart(2, '0');
        var ps = mpProds(d.cid).filter(function (p) { return REL_TIT[p]; });
        var lin = ps.map(function (p) {
          var pe = rf ? relPend(p, rf) : null, tx = !pe ? 'escolha a medição no seletor Medição' : pe.erro ? 'não deu para montar' : pe.lendo ? 'lendo…' : pe.falta.length ? pe.falta.length + (pe.falta.length === 1 ? ' falta' : ' faltam') : pe.conferir.length ? pe.conferir.length + ' para conferir' : 'pronto';
          var cl = !pe ? 'cz' : pe.erro ? 'lar' : pe.lendo ? 'cz' : pe.falta.length ? 'lar' : pe.conferir.length ? 'az' : 'ok';
          return '<li class="' + cl + '"><span>P' + esc(p) + ' · ' + esc(REL_TIT[p]) + (relRes[p] === null ? ' <small>(o Word montado antes saiu: monte de novo)</small>' : '') + '</span><b>' + esc(tx) + '</b><button type="button" class="btn small" data-s="pg" data-v="rel:' + esc(p) + '">Prévia ›</button></li>';
        }).join('');
        return '<section class="sup-mpn" role="status"><div><b>Medição da construtora gravada · ' + esc(numCt(c)) + (ult ? ' · ' + ult.n + 'ª' : '') + '</b><small>às ' + hora + '. O site releu o contrato; os produtos abaixo já usam os números novos.</small></div>' +
          '<ul class="sup-mpn-l">' + lin + '<li><span>Previsto e realizado (P01, P02)</span><b>' + (r ? 'relido' : pvErr[d.cid] ? 'não deu para ler' : 'lendo…') + '</b><button type="button" class="btn small" data-s="pg" data-v="prev:' + esc(d.cid) + '">Abrir ›</button></li></ul>' +
          '<button type="button" class="btn small" data-s="mpn-ok" data-v="' + esc(d.cid) + '">Dispensar</button></section>';
      }).join('');
    }   // F3: "‹ Dados do mês" nas páginas abertas pela grade
    function corpo0() {
      if (pg === 'dmes') return dmPg();
      if (pg === 'semanais') return semPg();   // v445: Relatórios semanais (sup-semanais.js)
      if (pg.indexOf('oae') === 0) return oaPg();   // v376: OAEs · P09 e P14A (sup-oaes.js)
      if (pg === 's393') return s3Pg();
      if (pg === 'fichas') return fichas();
      if (pg.indexOf('ficha:') === 0) return ficha(ctX(pg.slice(6)));
      if (pg === 'art') return artPg();
      if (pg === 'rel') return anxPg();   // v375 (F4): Relatórios e Anexos numa página
      if (pg.indexOf('rel:') === 0) return relProdPg(pg.slice(4));
      if (pg === 'anx') return anxPg();
      if (pg === 'pacote') return pacPg();
      if (pg === 'audit') { msCarrega(); } if (pg === 'audit') return tit('Conferir uma planilha', 'Escolha o Excel da medição (o montado pelo site ou o da equipe) e o site passa as 10 regras da auditoria do Elaborador: #REF!, restos de outro contrato, saldo negativo, conta linha a linha, memória × Boletim.', relAudBt()) + relAudHtml();   // v373 (F5): sup-pacote.js
      if (pg === 'km') return kmRel();
      if (pg === 'mapas') return mapasPg();
      if (pg === 'mestra') return mestra();
      if (pg === 'equipe') return equipe();
      if (pg === 'mes' || pg === 'constr') return partePg('constr');
      if (pg === 'aval' || pg === 'siac' || pg === 'textos') return partePg(pg);
      if (pg === 'icm') return icmPg();
      if (pg === 'medsup') return msPg();
      if (pg === 'painel') return painelPg();
      if (pg === 'prev') return prevPg();
      if (pg.indexOf('prev:') === 0) return prevCt(pg.slice(5));
      if (pg.indexOf('mes:') === 0) return mesCt(pg.slice(4));
      if (pg.indexOf('conc:') === 0) return concPg(pg.slice(5));
      return geral();
    }
    // v333 (etapa 1 da montagem dos relatórios, prancha Sup 21 aprovada em 09/12/2026): a ART de cada contrato com o término previsto,
    // comparado com o mês da medição em montagem e com o término do contrato; e as certidões do mês da Magna e da Enecon com a
    // validade. A ART mora na ficha (art, artResp, artTerm, com histórico); as certidões na ficha do 393 (cert_<tipo>: v = validade
    // dd/mm/aaaa, desde = emissão), também com histórico mês a mês. Os PDFs vão para a aba Arquivos do 393, como os outros documentos.
    var CERTS = [['cndMagna', 'CND Federal (Receita e PGFN)', 'Magna'], ['cndEnecon', 'CND Federal (Receita e PGFN)', 'Enecon'],
      ['fgtsMagna', 'FGTS (CRF)', 'Magna'], ['fgtsEnecon', 'FGTS (CRF)', 'Enecon'], ['cndtMagna', 'Trabalhista (CNDT)', 'Magna'], ['cndtEnecon', 'Trabalhista (CNDT)', 'Enecon'],
      ['estMagna', 'Estadual (Pará)', 'Magna'], ['estEnecon', 'Estadual (Pará)', 'Enecon'], ['munMagna', 'Municipal', 'Magna'], ['munEnecon', 'Municipal', 'Enecon']];
    function isoDe(br) { var m = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec(String(br || '').trim()); return m ? m[3] + '-' + m[2].padStart(2, '0') + '-' + m[1].padStart(2, '0') : ''; }
    function artRef() {   // a medição da supervisora em montagem (rascunho) ou a seguinte à última fechada
      var r = msRasc() || (msR && msR.novo ? msR : null); if (r && r.ref) { var y = Number(r.ref.slice(0, 4)), m = Number(r.ref.slice(5, 7)); return { n: r.n, ref: r.ref.slice(0, 7), fim: r.fim ? String(r.fim).slice(0, 10) : r.ref.slice(0, 7) + '-' + String(new Date(y, m, 0).getDate()).padStart(2, '0') }; }
      var u = msUlt(); if (!u || !u.ref) return null;
      // v389 (N16): fechada e ainda não entregue, ela continua sendo a de trabalho (os relatórios e o pacote são dela); a seguinte só depois da entrega ou do "Começar". A carga inicial (a única fechada) já foi entregue fora do site
      if (!msEntregue(u) && msFechadas() > 1) { var y2 = Number(u.ref.slice(0, 4)), m2 = Number(u.ref.slice(5, 7)); return { n: u.n, ref: u.ref.slice(0, 7), fim: u.fim ? String(u.fim).slice(0, 10) : u.ref.slice(0, 7) + '-' + String(new Date(y2, m2, 0).getDate()).padStart(2, '0') }; }
      return msProx(u);
    }
    function artSit(c, ref) {
      var n = String(val(c, 'art') || '').trim(), t = isoDe(val(c, 'artTerm')), fim = prazo(c, 'exec'), h = hoje();
      if (!n) return ['sem ART no cadastro', 'lar'];
      if (!t) return ['falta o término da ART', 'lar'];
      if (ref && t < ref.fim) return ['vencida antes da ' + ref.n + 'ª', 'lar'];
      if (t < h) return [ref ? 'vence depois da ' + ref.n + 'ª; hoje vencida' : 'vencida', ref ? 'az' : 'lar'];
      if (fim && t < fim) return ['vence antes do contrato', 'az'];
      return ['em dia', 'ok'];
    }
    // v375 (Neon, melhoria 1): a certidão de uma medição já protocolada é julgada pela data do protocolo (e pela validade cadastrada até lá),
    // não pelo dia de hoje; a medição ainda não entregue continua pelo dia de hoje, que é quando ela vai ao SEI
    // (Neon, fase A) a data da entrega é a do protocolo confirmado (como no Pacote): recusada ou ainda gravando não conta
    function entData(n) { var e = n ? pacEntregue(n) : null; return e && !e.gravando && /^\d{4}-\d{2}-\d{2}/.test(e.data || '') ? String(e.data).slice(0, 10) : ''; }
    // a certidão que valia: na data da entrega, a última cadastrada até ela (nenhuma, se todas são depois); sem entrega, a última
    function certAt(k, n) {
      var c = api.sup393 ? api.sup393() : null, hs = c ? hist(c, 'cert_' + k) : [], dE = entData(n);
      if (!dE) return { at: hs.slice(-1)[0] || null, dE: '' };
      var ate = hs.filter(function (x) { return String(x.desde || x.em || '').slice(0, 10) <= dE; });
      return { at: ate.length ? ate[ate.length - 1] : null, dE: dE };
    }
    function certSit(k, n) {
      var ca = certAt(k, n), at = ca.at, dE = ca.dE, h = dE || hoje();
      if (dE && !at) return ['sem certidão cadastrada até a entrega (' + dBr(dE) + ')', 'lar'];
      var v = at ? isoDe(at.v) : '';
      if (!v) return ['a preencher', 'lar'];
      if (dE) return v < dE ? ['vencida na entrega (' + dBr(dE) + ')', 'lar'] : ['válida na entrega (' + dBr(dE) + ')', 'ok'];
      if (v < h) return ['vencida', 'lar'];
      var d = Math.round((Date.parse(v) - Date.parse(h)) / 864e5);
      return d <= 15 ? ['vence em ' + d + (d === 1 ? ' dia' : ' dias'), 'az'] : ['em dia', 'ok'];
    }
    function artPg() {
      msCarrega();
      var ref = relRef() || artRef(), s393 = api.sup393 ? api.sup393() : null, cs = (s393 ? [s393] : []).concat(lista()), ed = api.pode();
      var vencidas = cs.filter(function (c) { return artSit(c, ref)[1] === 'lar'; }).length;
      var lin = cs.map(function (c) {
        var sit = artSit(c, ref);
        return '<tr data-s="pg" data-v="ficha:' + esc(c.id) + '" tabindex="0"><td><span class="sup-ct"><i style="background:' + (c.id === 'ct-393' ? 'var(--dnit)' : api.ctCor(c)) + '"></i><b>' + esc(api.ctNumero(c) || api.ctNome(c)) + '</b></span></td>' +
          '<td>' + (val(c, 'art') ? esc(val(c, 'art')) : '—') + '</td><td>' + esc(val(c, 'artResp') || val(c, 'resp') || '—') + '</td><td>' + esc(val(c, 'artTerm') || '—') + '</td>' +
          '<td>' + esc(dBr(prazo(c, 'exec')) || '—') + '</td><td><span class="sup-sel ' + sit[1] + '">' + esc(sit[0]) + '</span></td></tr>';
      }).join('');
      var dEnt = ref && ref.n ? entData(ref.n) : '';   // v391 (N22): a medição escolhida já foi entregue: vale a validade na data do protocolo
      var s = s393, cert = CERTS.map(function (x) {
        var at = s ? hist(s, 'cert_' + x[0]).slice(-1)[0] : null, sit = certSit(x[0]), sitE = dEnt ? certSit(x[0], ref.n) : null;   // v391 (N22): hoje e na entrega
        return '<tr><td>' + esc(x[1]) + '<small>' + esc(x[2]) + '</small></td>' +
          (ed ? '<td><input type="date" data-ce="' + x[0] + '" value="' + esc(at && at.desde ? at.desde : '') + '" aria-label="Emissão: ' + esc(x[1] + ' ' + x[2]) + '"></td><td><input type="date" data-cv="' + x[0] + '" value="' + esc(at ? isoDe(at.v) : '') + '" aria-label="Validade: ' + esc(x[1] + ' ' + x[2]) + '"></td>'
            : '<td>' + esc(at && at.desde ? dBr(at.desde) : '—') + '</td><td>' + esc(at ? at.v : '—') + '</td>') +
          '<td><span class="sup-sel ' + sit[1] + '">' + esc(sit[0]) + '</span></td>' + (dEnt ? '<td><span class="sup-sel ' + sitE[1] + '">' + esc(sitE[0]) + '</span></td>' : '') + '</tr>';
      }).join('');
      return tit('ART e certidões', 'A ART de cada contrato com o término previsto' + (ref ? ', comparado com a ' + ref.n + 'ª medição (' + esc(mesNome(ref.ref)) + ')' : '') + ' e com o fim da execução. Toque num contrato para mudar a ART na ficha (a anterior fica no histórico).' +
        (vencidas ? ' <b>' + vencidas + (vencidas === 1 ? ' contrato pede' : ' contratos pedem') + ' atenção.</b>' : '')) +
        '<p class="sup-desliza">Deslize a tabela para o lado para ver todas as colunas.</p><div class="sup-tab sup-fix1"><table><thead><tr><th>Contrato</th><th>ART</th><th>Responsável</th><th>Término na ART</th><th>Fim da execução</th><th>Situação</th></tr></thead><tbody>' + lin + '</tbody></table></div>' +
        artSupHtml(s, ed) +
        '<section class="sup-sec"><h4 class="sup-sub">Certidões do mês · Magna e Enecon</h4><p class="sup-nota">Anexo do Produto 01. Escreva a emissão e a validade de cada certidão; o PDF vai para a aba Arquivos da medição do 393. Cada troca fica no histórico.</p>' +
        (dEnt ? '<p class="sup-nota">A ' + ref.n + 'ª foi entregue em ' + esc(dBr(dEnt)) + ': para ela vale a validade nessa data (a mesma do Pacote); "Hoje" é para a próxima medição.</p>' : '') +
        '<div class="sup-tab"><table class="sup-cert"><thead><tr><th>Certidão</th><th>Emissão</th><th>Validade</th><th>' + (dEnt ? 'Hoje' : 'Situação') + '</th>' + (dEnt ? '<th>Na ' + ref.n + 'ª</th>' : '') + '</tr></thead><tbody>' + cert + '</tbody></table></div>' +
        '<div class="sup-pe"><span class="sup-st sup-st-cert" role="status"></span>' + (api.medicoes() ? '<button type="button" class="btn" data-s="med">Arquivos do 393 ›</button>' : '') +
        (ed ? '<button type="button" class="btn primary" data-s="cert-salvar">Salvar as certidões</button>' : '') + '</div></section>';
    }
    // v376 (melhoria 5): os dados da ART da supervisão (11.1 dos quatro P14), preenchidos uma vez na ficha do 393; sem eles a ART antiga usa a tabela da 46ª
    function artSupHtml(s, ed) {
      if (!s) return '';
      var art = val(s, 'art') || 'PA20220872407', velho = P14_ART[art] || [], vel = {};
      velho.forEach(function (x) { vel[x[0]] = x[1]; });
      var cheio = ART_CAMPOS.filter(function (x) { return String(val(s, x[0]) || '').trim(); }).length, dn = String(val(s, 'artDadosNum') || '');
      if (cheio && dn !== art) cheio = 0;   // (Neon, 3ª) sem a ART anotada (gravados antes da v375) também não valem: o P14 exige a mesma ART
      var deOutra = dn && dn !== art ? '<p class="sup-nota sup-falta">Os dados guardados abaixo são da ART ' + esc(dn) + ', não da ' + esc(art) + ' (a da ficha): confira e salve para valerem para a ART nova.</p>'
        : !dn && ART_CAMPOS.some(function (x) { return String(val(s, x[0]) || '').trim(); }) ? '<p class="sup-nota sup-falta">Os dados abaixo foram guardados sem a ART a que se referem: confira e salve para valerem para a ART ' + esc(art) + '.</p>' : '';
      return '<section class="sup-sec"><h4 class="sup-sub">ART da supervisão · dados do quadro técnico dos P14</h4><p class="sup-nota">ART ' + esc(art) + ' (a da ficha do 393). ' +
        (deOutra ? '' : cheio === ART_CAMPOS.length ? 'Completa: os P14 usam estes dados.' : P14_ART[art] ? 'Sem preencher aqui, os P14 usam os dados da 46ª desta ART.' : cheio + ' de ' + ART_CAMPOS.length + ' preenchidos: com tudo preenchido os P14 saem sem marca amarela.') + '</p>' +
        deOutra + '<div class="sup-tab"><table><tbody>' + ART_CAMPOS.map(function (x) {
          var v = val(s, x[0]) || '';
          return '<tr><td>' + esc(/^(CREA|RNP)/.test(x[1]) ? x[1].replace('Nº', 'nº') : x[1].charAt(0) + x[1].slice(1).toLowerCase()) + '</td><td>' + (ed ? '<input type="text" data-af="' + x[0] + '" value="' + esc(v) + '" placeholder="' + esc(vel[x[1]] || '') + '" aria-label="' + esc(x[1]) + '">' : esc(v || '—')) + '</td></tr>';
        }).join('') + '</tbody></table></div>' +
        (ed ? '<div class="sup-pe"><span class="sup-st sup-st-af" role="status"></span>' + (P14_ART[art] && cheio < ART_CAMPOS.length ? '<button type="button" class="btn" data-s="af-46">Copiar os dados da 46ª</button>' : '') + '<button type="button" class="btn" data-s="af-salvar">Salvar a ART da supervisão</button></div>' : '') + '</section>';   // v404 (C8/M5): a barra fica presa só na parte da ART; o azul da tela é o das certidões
    }
    // (Neon, 2ª) salvar uma parte de ART e certidões não apaga o que foi digitado na outra
    function artGuarda(sel) { var o = []; f.querySelectorAll(sel).forEach(function (i) { if (i.dataset.mexeu) o.push([i.getAttribute('data-ce') ? 'data-ce' : i.getAttribute('data-cv') ? 'data-cv' : 'data-af', i.getAttribute('data-ce') || i.getAttribute('data-cv') || i.getAttribute('data-af'), i.value]); }); return o; }
    function artVolta(g) {
      desenha('manter');
      g.forEach(function (x) { var i = f.querySelector('[' + x[0] + '="' + x[1] + '"]'); if (i && i.value !== x[2]) { i.value = x[2]; i.dataset.mexeu = '1'; sujo = true; } });
    }
    function artSupSalvar(da46) {
      var c = api.sup393 ? api.sup393() : null, st = f.querySelector('.sup-st-af');
      if (!c || !api.pode()) return;
      var art = val(c, 'art') || 'PA20220872407', vel = {}; (P14_ART[art] || []).forEach(function (x) { vel[x[0]] = x[1]; });
      var fi = JSON.parse(JSON.stringify(c.ficha && typeof c.ficha === 'object' ? c.ficha : {})), mud = 0, em = new Date().toISOString(), por = api.nome();
      ART_CAMPOS.forEach(function (x) {
        var inp = f.querySelector('[data-af="' + x[0] + '"]'), v = String(inp ? inp.value : '').replace(/\s+/g, ' ').trim();
        if (da46 && !v) v = vel[x[1]] || '';
        var h = Array.isArray(fi[x[0]]) ? fi[x[0]] : [], at = h.length ? h[h.length - 1] : null;
        if ((at ? String(at.v || '') : '') === v) return;
        h.push({ v: v, desde: hoje(), fonte: da46 ? 'cópia da 46ª' : 'cadastro', por: por, em: em }); fi[x[0]] = h; mud++;
      });
      var hn = Array.isArray(fi.artDadosNum) ? fi.artDadosNum : [], an = hn.length ? hn[hn.length - 1] : null;
      if (!an || an.v !== art) { hn.push({ v: art, desde: hoje(), fonte: 'cadastro', por: por, em: em }); fi.artDadosNum = hn; mud++; }
      if (!mud) { if (st) st.textContent = 'Nada mudou.'; return; }
      var guard = artGuarda('[data-ce],[data-cv]');
      if (!api.gravarSup || !api.gravarSup('ficha', fi)) { if (st) st.textContent = 'Não foi possível salvar agora.'; return; }
      sujo = false; api.toast('ART da supervisão salva (' + mud + (mud === 1 ? ' campo' : ' campos') + ').'); artVolta(guard);
    }
    function certSalvar() {
      var c = api.sup393 ? api.sup393() : null, st = f.querySelector('.sup-st-cert');   // v404 (Astra): a barra das certidões, não a da ART
      if (!c || !api.pode()) return;
      var fi = JSON.parse(JSON.stringify(c.ficha && typeof c.ficha === 'object' ? c.ficha : {})), mud = 0, err = '', em = new Date().toISOString(), por = api.nome();
      CERTS.forEach(function (x) {
        var ie = f.querySelector('[data-ce="' + x[0] + '"]'), iv = f.querySelector('[data-cv="' + x[0] + '"]');
        if (!ie || !iv) return;
        var e = ie.value, v = iv.value ? dBr(iv.value) : '', k = 'cert_' + x[0], h = Array.isArray(fi[k]) ? fi[k] : [], at = h.length ? h[h.length - 1] : null;
        if (e && iv.value && iv.value < e) { err = x[1] + ' (' + x[2] + '): a validade vem antes da emissão.'; return; }
        if (at ? at.v === v && (at.desde || '') === e : !v && !e) return;
        if (at && (at.desde || '') === e) h[h.length - 1] = { v: v, desde: e, fonte: 'cadastro', por: por, em: em };
        else h.push({ v: v, desde: e || hoje(), fonte: 'cadastro', por: por, em: em });
        fi[k] = h; mud++;
      });
      if (err) { if (st) st.textContent = err; return; }
      if (!mud) { if (st) st.textContent = 'Nada mudou.'; return; }
      if (!api.gravarSup || !api.gravarSup('ficha', fi)) { if (st) st.textContent = 'Não foi possível salvar agora.'; return; }
      sujo = false;
      api.toast('Certidões salvas (' + mud + (mud === 1 ? ' certidão' : ' certidões') + ').');
      artVolta(artGuarda('[data-af]'));
    }
    // ---------------- v335 (etapa 2, prancha Sup 18 aprovada em 09/12/2026): a página Relatórios. Os 12 relatórios do mês e
    // "O que falta" com as conferências do Elaborador (core-rt.js: contratos, datas, textos com mês/ano/contrato trocado, avaliação e
    // check lists, chuva, equipes, ICM e ICMNP ruim + péssimo) e a conferência da planilha (as 10 regras AUD, sup-auditoria.js).
    // A montagem de cada relatório chega numa etapa (3 a 7); até lá a lista mostra o que falta e a etapa.
    // v446: os relatórios de um contrato por vez (P14C, P14D e P14E) mudam de mês para mês: a lista da medição sai de rels(n)
    var RELS = [['01', 'Coordenação geral', 3], ['02', 'Acompanhamento técnico', 3], ['05A', 'Conservação, pavimentada', 3], ['05B', 'Conservação, revestimento primário', 3],
      ['06', 'Sinalização', 7], ['07', 'OAEs', 3], ['08A', 'ICM, pavimentada', 3], ['08B', 'ICM, revestimento primário', 3]];
    var relAud = null, relAudVai = false, auP = null, relAudN = null;
    // (Sol, 16ª rodada) o parecer vale só para a medição conferida: trocou o seletor, ele some da tela (volta ao voltar)
    function relAudMed(n) { var m = ((msD && msD.meds) || []).filter(function (x) { return x.n === n; })[0]; return n + '|' + (m ? m.estado + '|' + (m.versao || 0) : '-'); }
    function relAudTodo() { return relAud; }   // (Neon) o último parecer, de qualquer medição
    function relAudCur() { var r = relRef(); return relAud && r && relAud.n === r.n && relAud.med === relAudMed(r.n) ? relAud : null; }   // (Sol, 18ª) outra versão: o parecer some
    function comAuditoria() {
      if (window.SupAuditoria) return Promise.resolve(window.SupAuditoria);
      if (auP) return auP;
      auP = new Promise(function (ok, no) {
        var sc = document.createElement('script'); sc.src = 'sup-auditoria.js';
        sc.onload = function () { if (window.SupAuditoria) ok(window.SupAuditoria); else no(new Error('conferência incompleta')); };
        sc.onerror = function () { auP = null; sc.remove(); no(new Error('sem sinal para carregar a conferência da planilha')); };
        document.head.appendChild(sc);
      });
      return auP;
    }
    function relProds(cid, iso) {
      if (cid === 'ct-393') return ['01'];
      if (P14_CAND.indexOf(cid) >= 0) {   // (Neon, 8ª) o 424 pela ficha (sem ficha, o 07 da 46ª); v446: o contrato escolhido no mês
        var p4 = p14De(p14N(iso)); if (p4.st === 'fixo') return ['01', cid === 'ct-315' ? '14E-314' : p14Id(TEC_CTS[cid], cid)];
        return ['01'].concat(p14IdsDe(p4, cid));
      }
      // (Neon, 6ª) os demais pela ficha (melhoria 14; sem ficha, a lista da 46ª); o 709 também no 06
      var c = ctX(cid), rf = relRef(), l = c ? prodsFi(c, iso || (rf ? rf.iso : null)).l : [];
      return l.concat(cid === 'ct-709' && l.length ? ['06'] : []);   // (Neon, 7ª) "nenhum relatório" = nenhum produto (nem o 01)
    }
    function supTodos(iso) { var o = []; PRODS_FI.forEach(function (p) { relCts(p, iso).forEach(function (id) { if (id !== 'ct-393' && o.indexOf(id) < 0) o.push(id); }); }); return o; }   // (Neon, 7ª) os de qualquer relatório
    function supConstr(iso) { var sc = supTodos(iso); return sc.concat(SUP_EQ6.filter(function (id) { var c = ctX(id); return sc.indexOf(id) < 0 && !(c && ctSaiu(c, iso)); })).filter(function (id) { return ct(id); }); }   // (Neon, 6ª)
    function relRot(c) { return String(api.ctNumero(c) || api.ctNome(c) || '').replace(/^CT\s*/i, '').replace(/^02\s*0*/, '').replace(/\/\d{4}$/, '') || c.id; }
    function relUne(cs, iso) { var o = []; cs.forEach(function (c) { relProds(c.id || c, iso).forEach(function (p) { if (o.indexOf(p) < 0) o.push(p); }); }); return o; }
    function relFaltas(iso, ref) {
      var G = [['Cadastros', []], ['ART', []], ['Planilha', []], ['Textos', []]], gi = { Cadastros: 0, ART: 1, Planilha: 2, Textos: 3 };
      var add = function (g, nv, txt, prods, ir) { G[gi[g]][1].push({ nv: nv, txt: txt, prods: prods || ['01'], ir: ir || '' }); };
      var s393 = api.sup393 ? api.sup393() : null, cs = (s393 ? [s393] : []).concat(lista().filter(function (c) { return !ctSaiu(c, iso) && relProds(c.id, iso).length; })), fimMes = iso.slice(0, 8) + String(new Date(+iso.slice(0, 4), +iso.slice(5, 7), 0).getDate()).padStart(2, '0');
      // fichas: o que a capa e a "Identificação dos contratos" pedem
      var OB = [['fiscal', 'fiscal'], ['resp', 'responsável'], ['iniVig', 'início da vigência'], ['prevTerm', 'previsão de término'], ['processo', 'processo']];
      var semF = cs.filter(function (c) { return OB.some(function (k) { return !String(val(c, k[0]) || '').trim(); }); });
      if (semF.length) add('Cadastros', 'erro', 'Fichas incompletas: ' + semF.map(function (c) { return relRot(c) + ' (falta ' + OB.filter(function (k) { return !String(val(c, k[0]) || '').trim(); }).map(function (k) { return k[1]; }).join(', ') + ')'; }).join('; ') + '.', relUne(semF, iso), 'fichas');
      else add('Cadastros', 'ok', 'Fichas dos ' + cs.length + ' contratos com fiscal, responsável, processo e datas.', ['01'], 'fichas');
      // prazos (conferência 13 do Elaborador): contrato que terminou antes do mês ou começa depois dele
      var fora = cs.filter(function (c) { var e = prazo(c, 'exec'), i = prazo(c, 'ini'); return (e && e < iso) || (i && i > fimMes); });
      if (fora.length) add('Cadastros', 'aviso', 'Fora do mês pelo prazo de execução: ' + fora.map(function (c) { var e = prazo(c, 'exec'), i = prazo(c, 'ini'); return relRot(c) + (e && e < iso ? ' (terminou em ' + dBr(e) + ')' : ' (começa em ' + dBr(i) + ')'); }).join('; ') + '. Confira se entra no relatório.', relUne(fora, iso), 'fichas');
      // construtoras no mês: equipe (01), avaliação, check lists e textos (02, 05A, 05B, 07)
      if (!mesRows) add('Cadastros', mesErr ? 'erro' : 'aviso', mesErr ? 'Não deu para ler os meses das construtoras (toque em Tentar de novo na página do item).' : 'Lendo os meses das construtoras…', ['01', '02'], 'constr');   // v394
      else {
        var falta = [], conf = [];
        supConstr(iso).forEach(function (cid) {
          var r = mesRow(cid, iso), d = r && r.dados; if (p14Opc(cid, iso) && !(d && (d.equipe || d.tec))) return;
          var f = p14Opc(cid, iso) ? [] : partesDe(cid, iso).filter(function (k) { return !d || !d[k]; }), cf = mesFalta(cid, d, iso);
          if (f.length) falta.push([cid, f]); else if (cf.length) conf.push([cid, cf]);
        });
        var PN = { tec: 'texto técnico', equipe: 'equipe', aval: 'avaliação', check: 'check list', dren: 'drenagem', amb: 'ambiental', textos: 'textos' };
        var fala = function (l) { return l.map(function (x) { return ctRot(x[0]).replace(/^CT\s*/i, '').replace(/^02\s*0*/, '').replace(/\/\d{4}$/, '') + ' (' + x[1].map(function (k) { return PN[k]; }).join(', ') + ')'; }).join('; '); };
        if (falta.length) add('Cadastros', 'erro', 'Construtoras em ' + mesNome(iso) + ' sem: ' + fala(falta) + '.', relUne(falta.map(function (x) { return x[0]; }), iso), 'constr');
        if (conf.length) add('Cadastros', 'aviso', 'Construtoras em ' + mesNome(iso) + ' com partes a conferir (copiadas ou de rascunho): ' + fala(conf) + '.', relUne(conf.map(function (x) { return x[0]; }), iso), 'constr');
        if (!falta.length && !conf.length) add('Cadastros', 'ok', 'Construtoras em ' + mesNome(iso) + ': equipe, avaliação, check lists e textos conferidos.', ['01', '02'], 'constr');
        // chuva (conferência 6)
        var semCh = lista().filter(function (c) { if (ctSaiu(c, iso)) return false; var r = mesRow(c.id, iso), ra = mesRow(c.id, mesSoma(iso, -1)); return !(r && r.dados && (r.dados.chuva || r.dados.chuvaEsc)) && ra && ra.dados && ra.dados.chuva; });
        if (semCh.length) add('Cadastros', 'aviso', 'Chuva de ' + mesNome(iso) + ' que falta: ' + semCh.map(relRot).join(', ') + '.', relUne(semCh, iso), 'siac');
      }
      if (ref && p14De(ref.n).st === 'decidir') add('Cadastros', 'erro', 'Falta escolher os contratos dos Produtos 14C, 14D e 14E da ' + ref.n + 'ª (ou "Nenhum neste mês"), em Nossa medição.', [], 'medsup');   // v446
      if (ref) ftPend(ref, iso).forEach(function (r) { add('Cadastros', 'aviso', 'P' + r.id + ': ' + ftQt(r.pares.length) + ' no registro fotográfico do CT ' + r.sl.ct + '. Troque o arquivo ou diga por que manter.', [r.id], 'anx'); });   // v441
      // ICM (08A, 08B) e ICMNP ruim + péssimo (conferência 12)
      if (!icmLista) add('Cadastros', 'aviso', 'Lendo o ICM…', ['08A', '08B'], 'icm');
      else ['pav', 'npav'].forEach(function (k) {
        var T = ICM_TIPO[k];
        if (!icmTem(iso, k)) add('Cadastros', 'erro', T.ind + ' de ' + mesNome(iso) + ': falta importar a planilha do ICMWeb (' + T.nome.toLowerCase() + ').', k === 'pav' ? ['08A'] : ['08B'], 'icm');
        else add('Cadastros', 'ok', T.ind + ' de ' + mesNome(iso) + ' importado.', [k === 'pav' ? '08A' : '08B'], 'icm');
      });
      if (icmTem(iso, 'npav')) {
        icmCarregaMes(iso);
        var np = icmMes[iso] && icmMes[iso].npav, li = np && np.dados && icmRevisitas(np.dados.linhas).linhas;
        if (li) icmCts('npav', iso).forEach(function (c) {
          var ls = icmDoCt(li, c), tot = 0, ruim = 0;
          ls.forEach(function (l) { if (typeof l[4] !== 'number' || !isFinite(l[4])) return; var e = Number(l[3]) || 0; tot += e; if (l[4] >= 50) ruim += e; });   // (Neon, v386) sem índice fica fora da conta
          if (tot && ruim / tot >= 0.5) add('Cadastros', 'aviso', relRot(c) + ': ' + Math.round(ruim / tot * 100) + '% dos km ruins ou péssimos no ICMNP de ' + mesNome(iso) + '. Registre no 05B e nas considerações.', ['05B', '08B'], 'icm');
        });
      }
      carregaAssin();
      if (assin) { var semA = eqAtual().pessoas.filter(function (p) { return !assin[p.id]; }); if (semA.length) add('Cadastros', 'aviso', 'Assinaturas da equipe: ' + semA.length + ' de ' + eqAtual().pessoas.length + ' pessoas sem imagem (as DIPs saem sem assinatura).', ['01'], 'equipe'); }
      var cv = CERTS.filter(function (x) { return certSit(x[0], ref && ref.n)[1] === 'lar'; });
      if (cv.length) add('Cadastros', 'erro', 'Certidões vencidas ou sem validade: ' + cv.map(function (x) { return x[1].replace(/ \(.*\)/, '') + ' ' + x[2]; }).join(', ') + '.', ['01'], 'art');
      // ART
      cs.forEach(function (c) {
        var st = artSit(c, ref);
        if (st[1] === 'ok') return;
        add('ART', st[1] === 'lar' && !/^sem ART/.test(st[0]) ? 'erro' : 'aviso', (c.id === 'ct-393' ? 'ART da supervisão' : 'ART do ' + relRot(c)) + (val(c, 'art') ? ' (' + val(c, 'art') + ')' : '') + ': ' + st[0] + (val(c, 'artTerm') ? ' (término ' + val(c, 'artTerm') + ')' : '') + '.', relProds(c.id, iso), 'ficha:' + c.id);
      });
      if (!G[1][1].length) add('ART', 'ok', 'Todas as ARTs em dia.', ['01'], 'art');
      // planilha
      var rs = msRasc();
      if (!msD) add('Planilha', 'aviso', 'Lendo a Nossa medição…', ['01'], 'medsup');
      else if (ref && ((msD.meds || []).filter(function (m) { return m.n === ref.n && m.estado === 'fechada'; })[0])) add('Planilha', 'ok', 'A ' + ref.n + 'ª está fechada em Nossa medição.', ['01'], 'medsup');   // v373 (F2): medição anterior escolhida no seletor
      else if (!rs || !ref || rs.n !== ref.n) add('Planilha', 'erro', 'A ' + (ref ? ref.n + 'ª' : 'medição do mês') + ' ainda não começou em Nossa medição.', ['01'], 'medsup');
      else {
        var cop = Object.keys((rs.dados && rs.dados.cop) || {}).filter(function (l) { return rs.dados.cop[l]; }).length;
        add('Planilha', cop ? 'aviso' : 'ok', 'Nossa medição: ' + ordinal(rs.n) + ' em rascunho' + (cop ? ', com ' + cop + ' quantidade(s) copiada(s) da anterior para conferir' : ', sem quantidade a conferir') + '.', ['01'], 'medsup');
      }
      add('Planilha', 'ok', 'Número, período, extenso, acumulado anterior e Curva S: o site escreve sozinho na planilha que monta.', ['01'], 'medsup');
      var relAud = relAudCur();
      if (!relAud) add('Planilha', 'aviso', 'Confira a planilha antes do envio: "Conferir uma planilha" passa as 10 regras do Elaborador (#REF!, restos de outro contrato, saldo negativo, conta linha a linha, memória × Boletim).', ['01'], '');
      else if (relAud.r) add('Planilha', relAud.r.erros || relAud.r.naoconf ? 'erro' : relAud.r.avisos ? 'aviso' : 'ok', 'Planilha conferida (' + relAud.nome + '): ' + relAud.r.status + '.', ['01'], '');
      // textos do mês (conferências 3, 4 e 11): outro mês, outro ano, outro contrato, lista vazia
      if (mesRows) {
        var mt = MESES[Number(iso.slice(5, 7)) - 1].toLowerCase(), ano = iso.slice(0, 4), tx = [], vistos = 0;
        supTodos(iso).filter(function (cid) { return partesDe(cid, iso).indexOf('textos') >= 0; }).forEach(function (cid) {   // (Neon, 8ª) também os sem o 01
          var r = mesRow(cid, iso), t = r && r.dados && r.dados.textos, c = ct(cid);
          if (!t) return;
          vistos++;
          var cX = ctX(cid), tem05 = cX ? prodsFi(cX, iso).l.some(function (p) { return p === '05A' || p === '05B'; }) : true;   // (Neon, 9ª) a lista de serviços só para quem está no 05
          var s = [].concat(t.servicos || [], [t.ambiental || '', t.oaeTeve === 'sim' ? t.oae || '' : '']).join(' \n '), pr = tem05 && !(t.servicos || []).length && !seiDe(cid, iso) ? ['sem a lista de serviços'] : [];
          MESES.forEach(function (m) { if (m.toLowerCase() !== mt && new RegExp('(^|[^A-Za-zÀ-ú])' + m + '(?![A-Za-zÀ-ú])', 'i').test(s)) pr.push('cita ' + m.toLowerCase()); });
          (s.replace(/\d{3}\/20\d\d/g, ' ').match(/\b20\d\d\b/g) || []).forEach(function (y) { if (y !== ano && pr.indexOf('cita ' + y) < 0) pr.push('cita ' + y); });
          var meu = (String((c && c.numero) || '').match(/(\d{3})\/\d{4}/) || [])[1];
          (s.match(/\b0?0?(\d{3})\/20\d\d\b/g) || []).forEach(function (x) { var n3 = /(\d{3})\//.exec(x)[1]; if (meu && n3 !== meu && pr.indexOf('cita o contrato ' + x) < 0) pr.push('cita o contrato ' + x); });
          if (pr.length) tx.push([cid, pr.join(', ')]);
        });
        var nS = function (cid) { return ctRot(cid).replace(/^CT\s*/i, '').replace(/^02\s*0*/, '').replace(/\/\d{4}$/, ''); };   // v435: fora do SEI, um aviso por produto
        ['05A', '05B'].forEach(function (pr) {
          var cv = relCts(pr, iso), av = relCts(pr, mesSoma(iso, -1)), mm = function (l) { return l.map(function (p) { return mesNome(p.mes, true); }).join(', '); };
          var sF = cv.filter(function (cid) { return !!seiDe(cid, iso); });
          if (sF.length) add('Textos', 'aviso', 'P' + pr + ' com o aviso de fora do SEI em ' + mesNome(iso) + ': ' + sF.map(function (cid) { var m = seiEnt(iso) ? [] : seiMps(cid, iso) || []; return nS(cid) + (m.length ? ' (' + seiJa(m) + ': desligar a chave?)' : ''); }).join('; ') + '.', [pr], 'textos');
          var sP = seiEnt(iso) ? [] : cv.map(function (cid) { return [cid, seiPend(cid, iso).filter(function (p) { return !p.op && p.mps && p.mps.length; })]; }).filter(function (x) { return x[1].length; });
          if (sP.length) add('Textos', 'aviso', 'P' + pr + ': ficou de um mês anterior e a medição já chegou: ' + sP.map(function (x) { return nS(x[0]) + ' (' + mm(x[1]) + ')'; }).join('; ') + '. Escolha em Textos do mês se entra neste relatório.', [pr], 'textos');
          // (Neon) o contrato que acabou de sair do 05A ou do 05B com pendência aberta: não há relatório seguinte
          var sS = av.filter(function (cid) { return !seiVale(cid, iso); }).map(function (cid) { return [cid, seiAbertas(cid, iso)]; }).filter(function (x) { return x[1].length; });
          if (sS.length) add('Textos', 'aviso', 'Saiu do P' + pr + ' com pendência do SEI: ' + sS.map(function (x) { return nS(x[0]) + ' (' + x[1].map(function (m) { return mesNome(m, true); }).join(', ') + ')'; }).join('; ') + '. O complemento prometido não tem relatório seguinte: combine com a fiscalização como entregar.', [pr], 'textos');
        });
        if (tx.length) add('Textos', 'erro', 'Textos de ' + mesNome(iso) + ': ' + tx.map(function (x) { return ctRot(x[0]).replace(/^CT\s*/i, '').replace(/^02\s*0*/, '').replace(/\/\d{4}$/, '') + ' ' + x[1]; }).join('; ') + '.', relUne(tx.map(function (x) { return x[0]; }), iso), 'constr');
        else if (vistos) add('Textos', 'ok', 'Textos de ' + mesNome(iso) + ' (' + vistos + ' contratos) sem outro mês, outro ano ou outro contrato citado.', ['02', '05A', '05B', '07'], 'constr');
      }
      return G;
    }
    function relAuditar(file) {
      if (!file || relAudVai) return;
      relAudVai = true; desenha('manter');
      var refA = relRef();   // (Sol, 17ª) a medição do clique, não a de quando a leitura termina
      var mnA = /^(\d+)\s*[ªa°º]/i.exec(String(file.name || '').trim()), nA = mnA ? +mnA[1] : refA ? refA.n : null, medA = relAudMed(nA);   // (Sol, 19ª) número, estado e versão no clique
      Promise.all([comLeitor(), comAuditoria()]).then(function (x) {
        return x[0].ler(file).then(function (w) {
          // (Sol, 16ª rodada) sem o número no nome do arquivo, vale a medição do seletor (não a em montagem)
          var ref = refA, mn = /^(\d+)\s*[ªa°º]/i.exec(String(file.name || '').trim()), N = mn ? +mn[1] : ref ? ref.n : null;
          relAudN = N;
          var ant = ((msD && msD.meds) || []).filter(function (m) { return m.estado === 'fechada' && m.n === N - 1; })[0];
          return x[1].auditar(w.abas, { nome: file.name, n: N, acumAnt: ant && ant.dados && typeof ant.dados.acum === 'number' ? ant.dados.acum : null });
        });
      }).then(function (r) { relAud = relAudMed(nA) !== medA ? { nome: file.name, err: 'a ' + nA + 'ª mudou (reaberta, fechada ou outra versão) durante a conferência: confira de novo', n: nA, med: relAudMed(nA) } : { nome: file.name, r: r, n: nA, med: medA }; }, function (e) { relAud = { nome: file.name, err: e && e.message ? e.message : 'erro', n: nA, med: relAudMed(nA) }; })
        .then(function () { relAudVai = false; desenha('manter'); });
    }
    // ---------------- v373 (F2 do caminho do mês, prancha Sup 28): o Painel do mês, a primeira página da Medição da supervisora.
    // A trilha 1 a 5 e um cartão por passo com o que falta; o "O que falta" dos Relatórios se distribui pelo passo a que pertence
    // (pela página a que cada linha leva) e o que não é do mês fica em "Cadastros que pedem atenção"
    var PAIN_P1 = { constr: 1, aval: 1, siac: 1, textos: 1, icm: 1 };
    // v374: o andamento dos passos do mês (o Painel e o número "N de 5" do menu usam a mesma conta)
    // v390 (C7): a conta do passo 1 é a da grade (Dados do mês), a mesma no menu, no Painel e no Pacote; null enquanto a grade carrega
    var p1Espera = false;
    function p1Conta() {
      if (!window.SupDadosMes) {
        if (dmErr) return { erro: dmErr };
        if (!p1Espera) { p1Espera = true; comDadosMes().then(function () { dmErr = ''; }, function (e) { dmErr = (e && e.message) || 'erro'; }).then(function () { p1Espera = false; if (f && f.isConnected && !sujo && !mesR && !msSujo && !eqR && !oaEd()) desenha('manter'); }); }
        return null;
      }
      try { return window.SupDadosMes.conta(dmCtx()); } catch (er) { return null; }
    }
    function p1Rot(c) {
      if (c && c.erroMes) return ['não leu os meses', 'lar'];   // v394
      if (c && c.erro) return ['não abriu a grade', 'lar'];
      if (!c || !c.tot) return ['lendo…', ''];
      var t = c.ok + ' de ' + c.tot + ' prontas';
      if (c.falta) return [t + ' · ' + c.falta + (c.falta === 1 ? ' falta' : ' faltam'), 'lar'];
      if (c.conf || c.naolida) return [t + (c.conf ? ' · ' + c.conf + ' para conferir' : '') + (c.naolida ? ' · ' + c.naolida + ' não lida' + (c.naolida > 1 ? 's' : '') : ''), 'az'];
      if (c.ler) return [t + ' · lendo…', ''];
      if (c.dec) return [t + ' · decidir P14', 'lar'];   // v446
      return ['completo', 'ok'];
    }
    function painelEst(rf) {
      var G = relFaltas(rf.iso, rf), p1 = [], p2 = [], cad = [];
      G.forEach(function (g) { g[1].forEach(function (i) {
        var ir = String(i.ir || ''), x = { nv: i.nv, txt: i.txt, ir: ir };
        if (PAIN_P1[ir] || ir.indexOf('mes:') === 0 || g[0] === 'Textos') p1.push(x); else if (ir === 'medsup' || g[0] === 'Planilha') p2.push(x); else cad.push(x);
      }); });
      var m = msD && (msD.meds || []).filter(function (x) { return x.n === rf.n; })[0];
      var pS4 = p14De(rf.n).st, rels = rels4(rf.n).filter(function (x) { return x[2] === 3; }).map(function (x) { return x[3] || x[0]; });
      // (Sol, 16ª rodada) pronto = o PDF que passa na mesma conferência de Anexos (o que ficou velho não conta)
      fimBancoLer(rf.n);   // v421 (C5): os PDFs finais feitos em outro aparelho também contam
      var okPdf = function (id) { var e = anxPdf[id + '|' + rf.n]; return !!(e && e.fim && e.banco && !anxVelho(id, rf, e) && !fimMarca(e)); };   // (2ª revisão) só o que está no banco: todo aparelho conta igual
      var soAqui = rels.filter(function (id) { var e = anxPdf[id + '|' + rf.n]; return !!(e && e.fim && !e.banco && !anxVelho(id, rf, e) && !fimMarca(e)); });
      var prontos = rels.filter(okPdf).length;
      var e1 = p1Rot(p1Conta());   // v390 (C7)
      var e2 = !m ? ['não começou', 'lar'] : m.estado === 'fechada' ? ['fechada', 'ok'] : ['rascunho', 'az'];
      var e3 = prontos === rels.length && pS4 !== 'decidir' && pS4 !== 'lendo' ? ['pronto', 'ok'] : [prontos + ' de ' + rels.length + (pS4 === 'decidir' ? ' · decidir P14' : ''), prontos && pS4 !== 'decidir' ? 'az' : 'lar'];   // v446: sem os contratos dos 14 decididos, a lista ainda não está completa
      var f2 = !(m && m.estado === 'fechada'), f3 = e3[1] !== 'ok', ent = pacEntregue(rf.n);
      // v391 (N17): com o 2 e o 3 prontos, o passo 4 diz o que a página do Pacote diz (Excel, DIPs, certidões, ART, produtos de fora)
      var ent0 = pacEntregue(rf.n), pz = !f2 && !f3 && !ent0 && pg === 'painel' ? pacResumo(rf.n) : null;   // (Neon, v391) entregue: não confere mais   // só na página do Painel (o número do menu não lê o Drive)
      var e4 = ent0 ? (ent0.gravando ? ['gravando…', 'az'] : ['entregue', 'ok']) : f2 || f3 ? ['espera ' + (f2 && f3 ? 'o 2 e o 3' : f2 ? 'o 2' : 'o 3'), ''] : !pz || pz.lendo ? (pacErr ? ['o Pacote não abriu', 'lar'] : ['conferindo…', '']) : pz.tudo ? ['pode montar', 'az'] : ['falta' + (pz.falta.length === 1 ? ' 1 peça' : 'm ' + pz.falta.length + ' peças'), 'lar'];
      return { p1: p1, p2: p2, cad: cad, m: m, rels: rels, prontos: prontos, okIds: rels.filter(okPdf), soAqui: soAqui, e1: e1, e2: e2, e3: e3, e4: e4, pz: pz, ent: ent,
        feitos: [e1, e2, e3].filter(function (e) { return e[1] === 'ok'; }).length + (ent && !ent.gravando ? 2 : 0) };
    }
    // v376 (melhoria 11): a grade contrato × produto no Painel, cada casa com a mesma regra de pendências (relPend), e o que mudou desde a anterior
    function gradePainel(rf) {
      var ps = rels4(rf.n).map(function (x) { return x[3] || x[0]; }).filter(function (id) { return relZero(id) && REL_CTS[id]; }), pe = {}, lendo = false, rc = {};
      ps.forEach(function (p) { rc[p] = relCts(p, rf.iso); });
      ps.forEach(function (p) { pe[p] = relPend(p, rf); if (pe[p].lendo) lendo = true; });
      var cids = ['ct-393']; ps.forEach(function (p) { rc[p].forEach(function (cid) { if (cids.indexOf(cid) < 0) cids.push(cid); }); });
      var lin = cids.map(function (cid) {
        var c = ctX(cid), k3 = c ? n3(c) : cid.replace('ct-', '');
        return '<tr><th scope="row">' + esc(k3) + '</th>' + ps.map(function (p) {
          var tem = rc[p].indexOf(cid) >= 0 || (cid === 'ct-393' && pe[p].falta.concat(pe[p].conferir).some(function (i) { return i.bl && i.bl.split(':')[0] === '393'; }));   // (Neon, 4ª)   // nos P14 o 393 entra pela seção 1.2 do contrato da obra
          if (!tem) return '<td class="cz">—</td>';
          var x = pe[p], noCt = function (l) { return l.filter(function (i) { return i.bl && i.bl.split(':')[0] === k3; }).length; };
          var fa = noCt(x.falta), co = noCt(x.conferir), cl = x.erro ? 'lar' : x.lendo ? 'cz' : fa ? 'lar' : co ? 'az' : 'ok', tx = x.erro ? 'erro' : x.lendo ? '…' : fa ? fa + ' falta' + (fa > 1 ? 'm' : '') : co ? co + ' conferir' : 'pronto';
          return '<td><button type="button" class="sup-gp ' + cl + '" data-s="pg" data-v="rel:' + esc(p) + '" title="P' + esc(p) + ' · ' + esc(k3) + '">' + esc(tx) + '</button></td>';
        }).join('') + '</tr>';
      }).join('');
      var fora = ps.map(function (p) { var n = pe[p].falta.filter(function (i) { return !i.bl; }).length, nc = pe[p].conferir.filter(function (i) { return !i.bl; }).length; return n || nc ? 'P' + p + ' ' + [n ? n + ' falta' + (n > 1 ? 'm' : '') : '', nc ? nc + ' conferir' : ''].filter(Boolean).join(', ') : ''; }).filter(Boolean);
      // o que mudou desde a anterior
      var meds = (msD && msD.meds) || [], mA = meds.filter(function (m) { return m.n === rf.n - 1; })[0], mN = meds.filter(function (m) { return m.n === rf.n; })[0];
      var mps = ((msD && msD.constr) || []).filter(function (m) { return String(m.ref || '').slice(0, 7) === rf.iso.slice(0, 7); }).length;
      var venc = CERTS.filter(function (x) { return certSit(x[0], rf.n)[1] === 'lar'; }).length, mud = [];
      mud.push(mps + (mps === 1 ? ' medição de construtora carregada' : ' medições de construtora carregadas') + ' para ' + mesNome(rf.iso, true));
      if (venc) mud.push(venc + (venc === 1 ? ' certidão vencida ou sem validade' : ' certidões vencidas ou sem validade'));
      var tA = mA && mA.dados && mA.dados.total, tN = mN && mN.dados && mN.dados.total;   // (Neon, 4ª) o total fica em dados
      if (typeof tA === 'number' && typeof tN === 'number') { var dv = Math.round((tN - tA) * 100) / 100; mud.push('total da ' + rf.n + 'ª ' + (dv >= 0 ? '+' : '−') + dinheiro(Math.abs(dv)).replace('R$ ', 'R$ ') + ' sobre a ' + (rf.n - 1) + 'ª'); }
      return '<section class="sup-pcard sup-pcard-l sup-gpain"><div class="sup-pcard-h"><b>Contratos × relatórios</b><span class="sup-cinza">' + (lendo ? 'lendo os dados…' : 'a mesma conta da Prévia e do Pacote; toque na casa para abrir o relatório') + '</span></div>' +
        '<p class="sup-desliza">Deslize a tabela para o lado para ver todos os relatórios.</p><div class="sup-tab"><table class="sup-gp-t"><thead><tr><th scope="col">CT</th>' + ps.map(function (p) { return '<th scope="col">P' + esc(p.replace('-', ' ')) + '</th>'; }).join('') + '</tr></thead><tbody>' + lin + '</tbody></table></div>' +
        (fora.length ? '<p class="sup-nota">Fora dos contratos (cadastros, planilha, ART): ' + esc(fora.join(' · ')) + '.</p>' : '') +
        '<p class="sup-nota"><b>Desde a ' + (rf.n - 1) + 'ª:</b> ' + esc(mud.join(' · ')) + '.</p></section>';
    }
    function painelPg() {
      msCarrega(); mesCarrega(); icmCarregaLista();
      var rf = relRef();
      // (Sol, 16ª rodada) a consulta que falhou aparece, em vez de "Lendo" para sempre
      var erP = [msErr, mesErr].filter(Boolean);
      if (!rf || !mesRows) return tit('Painel do mês', erP.length ? '<span class="sup-falta">Não deu para ler: ' + esc(erP.join('; ')) + '</span>' + (mesErr && !mesLeu ? ' <button type="button" class="btn small" data-s="mes-rele">Tentar de novo</button>' : '') : 'Lendo a medição e os meses…');
      var avErr = erP.length ? '<p class="sup-nota sup-falta">Não deu para ler: ' + esc(erP.join('; ')) + ' O que depende disso pode estar incompleto.</p>' : '';
      var E = painelEst(rf), p1 = E.p1, p2 = E.p2, cad = E.cad, m = E.m, rels = E.rels, prontos = E.prontos, e1 = E.e1, e2 = E.e2, e3 = E.e3, e4 = E.e4, ent = E.ent;
      var passos = [['1', 'Dados do mês', e1, 'dmes'], ['2', 'Nossa medição', e2, 'medsup'], ['3', 'Relatórios e anexos', e3, 'anx'], ['4', 'Pacote para o SEI', e4, 'pacote'], ['5', 'Entregue', ent ? (ent.gravando ? ['gravando…', 'az'] : ['entregue', 'ok']) : ['—', ''], ent ? 'pacote' : '']];
      var atual = ent ? -1 : e1[1] !== 'ok' ? 0 : e2[1] !== 'ok' ? 1 : e3[1] !== 'ok' ? 2 : 3;
      var trilha = '<ol class="sup-trilha" aria-label="Os passos do mês">' + passos.map(function (x, k) {
        return '<li' + (k === atual ? ' aria-current="step" class="on"' : x[2][1] === 'ok' ? ' class="ok"' : '') + '>' + (x[3] ? '<button type="button" data-s="pg" data-v="' + x[3] + '">' : '<span>') +
          '<i aria-hidden="true">' + (x[2][1] === 'ok' ? '✓' : x[0]) + '</i><b>' + esc(x[1]) + '</b><small>' + esc(x[2][0]) + '</small>' + (x[3] ? '</button>' : '</span>') + '</li>';
      }).join('') + '</ol>';
      var NV = { erro: ['lar', '!'], aviso: ['az', 'i'], ok: ['ok', '✓'] };
      var lst = function (l, max, ch) {   // v403 (C6): passou do máximo, "Ver todos" abre a lista inteira aqui mesmo (antes: "e mais 3 (veja em Relatórios)", que não levava a lugar nenhum)
        var v = l.filter(function (i) { return i.nv !== 'ok'; }), ok = l.length - v.length, mx = pnTodos[ch] ? v.length : max || 6;
        if (!l.length) return '<p class="sup-nota">Nada pendente.</p>';
        return '<ul class="sup-rf">' + v.slice(0, mx).map(function (i) {
          return '<li class="' + NV[i.nv][0] + '"><i aria-hidden="true">' + NV[i.nv][1] + '</i><span>' + esc(i.txt) + '</span>' +
            (i.ir ? '<button type="button" class="btn small" data-s="pg" data-v="' + esc(i.ir) + '" data-mes="' + rf.iso + '" aria-label="Abrir">›</button>' : '') + '</li>';
        }).join('') + '</ul>' + (v.length > (max || 6) ? '<p class="sup-pn-todos"><button type="button" class="btn small" data-s="pn-todos" data-v="' + ch + '" aria-expanded="' + !!pnTodos[ch] + '">' + (pnTodos[ch] ? 'Mostrar só os ' + (max || 6) + ' primeiros' : 'Ver todos (' + v.length + ')') + '</button></p>' : '') + (ok ? '<p class="sup-nota sup-ok">✓ ' + ok + (ok === 1 ? ' item em dia' : ' itens em dia') + '</p>' : '');
      };
      var cart = function (x, corpoC, bt) {
        return '<section class="sup-pcard"><div class="sup-pcard-h"><i aria-hidden="true">' + x[0] + '</i><b>' + esc(x[1]) + '</b><span class="sup-sel ' + x[2][1] + '">' + esc(x[2][0]) + '</span></div>' + corpoC + '<div class="sup-pcard-pe">' + bt + '</div></section>';
      };
      var c3 = fimBancoAviso(rf.n) + '<ul class="sup-plist"><li>PDF final pronto: <b>' + prontos + ' de ' + rels.length + '</b>' + (prontos ? ' (' + E.okIds.map(function (id) { return 'P' + id; }).join(', ') + ')' : '') + '</li>' +
        (function () { var a2 = a2Est(rf.n), t = a2['09'].n + a2['14A'].n; return a2.tem && t ? '<li>OAEs (P09 e P14A): <b>' + (a2['09'].prontos + a2['14A'].prontos) + ' de ' + t + '</b> com PDF final</li>' : ''; })() +   // v429 (A2)
        (E.soAqui.length ? '<li>Guardado só neste aparelho (ainda não conta: ' + (api.medSupPdfPode && api.medSupPdfPode() ? 'toque em "Enviar ao Drive" em Relatórios e anexos' : 'quem envia ao Drive é o engenheiro ou o Administrador') + '): ' + esc(E.soAqui.map(function (id) { return 'P' + id; }).join(', ')) + '</li>' : '') +
        '<li>Cada relatório numa linha: dados, anexos, Word, PDF do Word e PDF final.</li></ul>';
      var c4 = '<ul class="sup-plist"><li>Relatórios, planilha, DIPs, carta, check list dos 21 itens, certidões e ART, com os nomes e as pastas do SEI.</li>' +
        (E.pz && !E.pz.tudo && !E.pz.lendo && !ent ? '<li><b>Falta:</b> ' + esc(E.pz.falta.join('; ')) + '.</li>' : '') +   // v391 (N17)
        (ent ? '<li><b>' + (ent.gravando ? 'Gravando a entrega' : 'Entregue') + '</b> · processo ' + esc(ent.processo) + (ent.data ? ' em ' + esc(dBr(ent.data)) : '') + '</li>' : '<li>Depois de protocolar, anote o processo SEI em "Entregue".</li>') + '</ul>';
      var c2 = (m ? '<p class="sup-nota">A ' + rf.n + 'ª está ' + (m.estado === 'fechada' ? 'fechada' : 'em rascunho') + (m.por ? ' · ' + esc(m.por) : '') + '.</p>' : '') + lst(p2, 4, 'p2');
      return tit('Fechar a ' + rf.n + 'ª · ' + mesNome(rf.iso), 'Tudo o que falta para entregar a medição e os relatórios, na ordem do trabalho. Cada linha leva ao lugar certo. A medição se troca no seletor Medição.') +
        avErr + trilha + ssAvisosHtml(rf) + gradePainel(rf) + '<div class="sup-pcards">' +
        cart(passos[0], lst(p1, 6, 'p1'), '<button type="button" class="btn primary" data-s="pg" data-v="dmes">Abrir a grade do mês</button>') +
        cart(passos[1], c2, '<button type="button" class="btn" data-s="pg" data-v="medsup">Abrir a medição</button>') +
        cart(passos[2], c3, '<button type="button" class="btn" data-s="pg" data-v="anx">Abrir os relatórios e anexos</button>') +
        cart(passos[3], c4, '<button type="button" class="btn" data-s="pg" data-v="pacote">Abrir o pacote</button>') +
        cart(passos[4], ent ? '<ul class="sup-plist"><li>Processo SEI <b>' + esc(ent.processo) + '</b>' + (ent.data ? ', protocolado em ' + esc(dBr(ent.data)) : '') + '.</li></ul>' : '<ul class="sup-plist"><li>Depois de protocolar no SEI, anote no Pacote o número do processo e a data.</li></ul>', ent ? '' : '<button type="button" class="btn" data-s="pg" data-v="pacote">Anotar a entrega</button>') + '</div>' +
        '<section class="sup-pcard sup-pcard-l"><div class="sup-pcard-h"><b>Cadastros que pedem atenção</b><span class="sup-cinza">não são do mês, mas travam algum relatório</span></div>' + lst(cad, 8, 'cad') + '</section>';
    }
    // ---------------- v336 (etapa 3, prancha Sup 19): o Produto 02 e o Produto 08B montados pelo site sobre o Word do mês anterior (sup-relatorios.js).
    // A página do relatório aberto: os blocos de cada contrato à esquerda (de onde veio cada um), a prévia no meio e, na drenagem, o ICM ao lado.
    // Saem duas versões do Word para avaliar: as tabelas desenhadas como imagem (como a equipe cola hoje) ou como tabela do próprio Word.
    var REL_CTS = { '01': ['ct-393', 'ct-558', 'ct-310', 'ct-419', 'ct-264', 'ct-731', 'ct-665', 'ct-437', 'ct-438', 'ct-709'], '02': ['ct-558', 'ct-310', 'ct-419', 'ct-264', 'ct-731', 'ct-665', 'ct-437', 'ct-438'], '08B': ['ct-437', 'ct-438'], '08A': ['ct-558', 'ct-310', 'ct-419', 'ct-264', 'ct-665'],
      '05A': ['ct-558', 'ct-310', 'ct-419', 'ct-264', 'ct-665', 'ct-731'], '05B': ['ct-437', 'ct-438'], '07': ['ct-437', 'ct-438', 'ct-424'],   // v349 (etapa 9)
      '14C': ['ct-061'], '14D': ['ct-267'], '14E-314': ['ct-314'], '14E-385': ['ct-385'] };   // v350 (etapa 7 + 13)
    var REL_TIT = { '01': 'Coordenação geral', '02': 'Acompanhamento técnico', '08B': 'ICM, revestimento primário', '08A': 'ICM, pavimentada', '05A': 'Conservação, pavimentada', '05B': 'Conservação, revestimento primário', '07': 'OAEs',
      '14C': 'Contenções (061)', '14D': 'Geotecnia (267)', '14E-314': 'Pontos críticos (314)', '14E-385': 'Pontos críticos (385)' };
    var relN = null, relModelo = {}, relSel = {}, relRes = {}, relGera = '', srP = null;
    // v367: relatório de mês passado: "época" = só as medições processadas no SIAC até a data de corte (padrão: fim do mês seguinte),
    // "hoje" = tudo daquela competência que o SIAC tem hoje. No mês em montagem não há corte.
    var relCorte = { modo: 'epoca', data: '' };
    var relProdCur = '', REL_CORTE = { '01': 1, '02': 1 };
    function relPassado() { var r = artRef(), rf = relRef(); return !!(r && rf && rf.n < r.n); }
    // v376 (melhoria 13): o retrato guardado ao fechar a medição (data de corte e empenhos do SIAC daquele dia)
    function retratoDe(iso) { var m = ((msD && msD.meds) || []).filter(function (x) { return x.estado === 'fechada' && String(x.ref || '').slice(0, 7) === String(iso || '').slice(0, 7); })[0]; return m && m.dados && m.dados.retrato || null; }
    function retratoUsar(iso) { var a = artRef(), rt = retratoDe(iso); return rt && relCorte.modo === 'epoca' && a && String(iso).slice(0, 7) < String(a.ref || '').slice(0, 7) ? rt : null; }
    function relCorteData() { if (!REL_CORTE[relProdCur] || !relPassado() || relCorte.modo !== 'epoca') return ''; var rf = relRef(), rt = retratoDe(rf.iso); return relCorte.data || (rt && rt.corte) || fimMes(mesSoma(rf.iso, 1)); }
    // v376 (melhoria 14): quem entra em cada relatório vem da ficha do contrato ("Produtos e vigência", com vale desde e último mês);
    // contrato sem essa parte preenchida segue a lista fixa da 46ª (REL_CTS). Os P14 (um contrato cada) seguem fixos.
    var PRODS_FI = ['01', '02', '05A', '05B', '07', '08A', '08B'];
    function valEm(c, k, iso) { var h = hist(c, k); if (!h.length) return null; if (!iso) return h[h.length - 1].v; var lim = fimMes(iso); var ok = h.filter(function (x) { return !x.desde || x.desde <= lim; }); return ok.length ? ok[ok.length - 1].v : null; }
    function ctSaiu(c, iso) { var fim = valEm(c, 'supFim', null); return !!(fim && iso && /^\d{4}-\d{2}$/.test(fim) && iso.slice(0, 7) > fim); }
    function prodsFi(c, iso) {   // os produtos do contrato no mês (lista) e se vieram da ficha
      var p = c ? valEm(c, 'supProds', iso) : null;
      if (p != null) return { l: String(p).split(',').filter(Boolean), ficha: true };
      return { l: PRODS_FI.filter(function (x) { return (REL_CTS[x] || []).indexOf(c && c.id) >= 0; }), ficha: false };
    }
    function sup07(iso) { var l = supCts(iso); return l.concat(relCts('07', iso).filter(function (id) { return id !== 'ct-393' && l.indexOf(id) < 0; })); }   // (Neon, 6ª e 8ª) a do 01 e os do 07 (o 424), uma vez só   // (Neon, 6ª) o 424 uma vez só, se estiver na supervisão
    function supCts(iso) { return relCts('01', iso).filter(function (id) { return id !== 'ct-393'; }); }   // (Neon, 5ª) os contratos de obra supervisionados no mês (lista mestra, telas do mês)
    function relCts(prod, iso) {
      var base = REL_CTS[prod] || [];
      if (P14[prod] || PRODS_FI.indexOf(prod) < 0) return base;
      var cands = base.slice(); lista().forEach(function (c) { if (c.id !== 'ct-393' && cands.indexOf(c.id) < 0 && hist(c, 'supProds').length) cands.push(c.id); });
      return cands.filter(function (cid) {
        if (cid === 'ct-393') return prod === '01';
        var c = ctX(cid); if (!c) return base.indexOf(cid) >= 0;   // fora do cadastro: continua aparecendo como falta
        if (ctSaiu(c, iso)) return false;
        return prodsFi(c, iso).l.indexOf(prod) >= 0;
      });
    }
    function fimMes(iso) { var d = new Date(Number(iso.slice(0, 4)), Number(iso.slice(5, 7)), 0); return iso.slice(0, 7) + '-' + String(d.getDate()).padStart(2, '0'); }
    function relLs(r, p, iso) {
      var ct = relCorteData(), ls = pvLinhas(r, p).filter(function (x) { return x.ref && x.ref <= iso.slice(0, 7) && (!ct || !/^\d{4}-\d{2}-\d{2}$/.test(x.proc) || x.proc <= ct); });
      if (!ct) return ls;
      // v367 (Neon): medição antiga reprocessada depois do corte sai da tabela; os acumulados do executado se refazem sem ela (o previsto segue o mês)
      var aE = 0, aR = 0, aT = 0; return ls.map(function (x) { var y = {}; for (var k in x) y[k] = x[k]; aE = r2(aE + x.e); aR = r2(aR + x.rj + x.aj); aT = r2(aT + x.t); y.acE = aE; y.acR = aR; y.acT = aT; return y; });
    }
    function relObsSiac() {
      var ct = relCorteData();
      if (ct) return 'Observação: medições processadas no SIAC até ' + dBr(ct) + ', data de fechamento considerada para este relatório.';
      if (relPassado()) { var dc = Object.keys(pvDados).map(function (k) { var b = pvDados[k] && pvDados[k].base; return String((b && b.siac && b.siac.consulta) || '').slice(0, 10); }).filter(Boolean).sort().pop();
        return 'Observação: informações do SIAC ' + (dc ? 'lido pelo site em ' + dBr(dc) : 'como estão hoje no site') + ', depois do fechamento deste relatório (inclui medições processadas mais tarde).'; }
      return 'Observação: Estas são as informações disponíveis no SIAC até o fechamento do presente relatório.';
    }
    var COR_NT = { '3': '#0070C0', '2': '#BF8F00', '1': '#C00000', '0': '#C00000' };
    var COR_CL = { b: '#2E75B6', r: '#FFD966', u: '#BF8F00', p: '#FF0000', s: '#D9D9D9' };   // s: sem índice (v386)
    var EST_REL = { auto: ['automático', 'ok'], copia: ['copiado, a conferir', 'az'], falta: ['falta', 'lar'], igual: ['fica como no mês anterior', 'cin'], anexo: ['anexo do PDF final', 'az'], mao: ['a preencher no Word', 'lar'] };
    function comRelatorios() {
      if (window.SupRel) return Promise.resolve(window.SupRel);
      if (srP) return srP;
      srP = new Promise(function (ok, no) {
        var sc = document.createElement('script'); sc.src = 'sup-relatorios.js';
        sc.onload = function () { if (window.SupRel) ok(window.SupRel); else { srP = null; sc.remove(); no(new Error('montador incompleto')); } };
        sc.onerror = function () { srP = null; sc.remove(); no(new Error('sem sinal para carregar o montador de relatórios')); };
        document.head.appendChild(sc);
      });
      return srP;
    }
    // v351: o Word escrito do zero, sem modelo (sup-docx.js e as marcas do cabeçalho em sup-docx-logos.js). Os produtos que já saem assim:
    function relZero(prod) { return !!P14[prod] || prod === '08B' || prod === '08A' || prod === '05A' || prod === '05B' || prod === '07' || prod === '02' || prod === '01'; }   // v352: 08B; v359: 08A; v361: 05A e 05B
    var sdP = null;
    function comDocx() {
      if (window.SupDocx && window.SUP_DOCX_LOGOS) return Promise.resolve(window.SupDocx);
      if (sdP) return sdP;
      var um = function (src) { return new Promise(function (ok, no) { var sc = document.createElement('script'); sc.src = src; sc.onload = ok; sc.onerror = function () { sc.remove(); no(new Error('sem sinal para carregar o gerador de Word')); }; document.head.appendChild(sc); }); };
      sdP = comRelatorios().then(function () { return Promise.all([window.SUP_DOCX_LOGOS ? 1 : um('sup-docx-logos.js'), window.SupDocx ? 1 : um('sup-docx.js')]); })
        .then(function () { if (!window.SupDocx || !window.SUP_DOCX_LOGOS) throw new Error('gerador de Word incompleto'); return window.SupDocx; }).catch(function (e) { sdP = null; throw e; });
      return sdP;
    }
    // v337: o mapa de localização desenhado pelo site (sup-mapa.js, porte do gerador de 04/12), carregado só na hora de montar
    var smP = null;
    function comMapa() {
      if (window.SupMapa) return Promise.resolve(window.SupMapa);
      if (smP) return smP;
      smP = new Promise(function (ok, no) {
        var sc = document.createElement('script'); sc.src = 'sup-mapa.js';
        sc.onload = function () { if (window.SupMapa) ok(window.SupMapa); else { smP = null; sc.remove(); no(new Error('gerador de mapas incompleto')); } };   // (Astra, v395)
        sc.onerror = function () { smP = null; sc.remove(); no(new Error('sem sinal para carregar o gerador de mapas')); };
        document.head.appendChild(sc);
      });
      return smP;
    }
    function relMapa(ref) {
      var elab = MESES[Number(ref.slice(5, 7)) - 1].toLowerCase() + '/' + ref.slice(0, 4);
      return function (ct) { return comMapa().then(function (SM) { return SM.doContrato(ct, { elaborado: elab }); }).then(function (r) { return { bytes: r.png, w: r.w, h: r.h }; }); };
    }
    // v338: Mapas de situação (pedido de 09/12/2026): escolher o contrato, ver o mapa na tela e baixar PNG, PDF (A4 deitada) ou todos num .zip
    var mpSel = '393', mpElab = '', mpRes = null, mpVai = '', mpErr = '', mpTodos = '', mpErrCh = '';   // mpErrCh: v395 (N26), a escolha que falhou (só desenha de novo com Tentar de novo ou outra escolha)
    // v340 (Sup 23–24, escolhas de 09/12: sem guardar; painel ao lado no computador, folha de baixo no celular): seleção montada na hora
    var mpIds = [], mpEnq = 'esc', mpTit = '', mpFolha = false;
    var MP_GR = [['CONSERVAÇÃO', function (c) { return c.tipo === 'trecho' && c.id !== '709'; }, 'cons'], ['TRAVESSIA E LOTES ÚNICOS', function (c) { return c.tipo === 'ramal' || c.id === '709' || c.id === '424'; }, ''],
      ['PONTOS CRÍTICOS', function (c) { return c.tipo === 'pontos' && c.id !== '424'; }, 'pc']];
    var MP_TIPO = { trecho: 'conservação', ramal: 'travessia urbana', pontos: 'pontos', geral: 'geral' };
    function mpElabTxt() { var m = mpElab || new Date().toISOString().slice(0, 7); return MESES[Number(m.slice(5, 7)) - 1] + '/' + m.slice(0, 4); }
    function mpCts() { return window.MAPA_BASE && window.MAPA_BASE.cts || null; }
    function mpNome(id) {
      var c = (mpCts() || []).filter(function (x) { return x.id === id; })[0];
      if (id === '393') return 'Geral (393)';
      if (id === '393pc') return 'Pontos críticos (393)';
      return c ? c.numero + ' · ' + String(c.executora || '').split(' (')[0].split(' ').filter(function (w) { return w !== '&'; }).slice(0, 2).join(' ') + ' · ' + (c.id === '424' ? 'OAEs' : c.id === '709' ? 'sinalização' : c.id === '061' ? 'contenção' : c.tipo === 'pontos' ? 'pontos críticos' : MP_TIPO[c.tipo] || '') : id;
    }
    function mpArq(id) { return 'Mapa de situação - ' + (id === '393' ? 'CT 393 geral' : id === '393pc' ? 'CT 393 pontos críticos' : id === 'sel' ? 'seleção ' + mpIds.join(' ') : 'CT ' + id) + ' - ' + mpElabTxt().replace('/', ' '); }
    function mpOp() { return mpSel === 'sel' ? { elaborado: mpElabTxt(), ids: mpIds.slice(), enq: mpEnq, titulo: mpTit } : { elaborado: mpElabTxt() }; }
    function mpPainel() {
      var L = mpCts() || [], k = 0;
      var cx = function (c) {
        var on = mpIds.indexOf(c.id) >= 0, w = String(c.executora || '').split(' (')[0].split(' '), ex = /^Cons[oó]rcio$/i.test(w[0]) ? 'Cons. ' + String(w[1] || '').split('/')[0] : w[0];
        var np = (c.pontos || []).length, det = c.id === '709' ? 'sinalização' : c.id === '424' ? np + ' OAEs' : c.tipo === 'ramal' ? 'travessia urbana' : c.tipo === 'pontos' ? (c.id === '061' ? 'contenção' : np + (np === 1 ? ' ponto' : ' pontos')) : 'km ' + km(c.kmIni).replace(/0$/, '') + '–' + km(c.kmFim).replace(/0$/, '');
        return '<label class="sup-mp-ck"><input type="checkbox" data-mp-ck="' + esc(c.id) + '"' + (on ? ' checked' : '') + '><span><b>' + esc(c.numero) + '</b> · ' + esc(ex) + ' <small>' + esc(det) + '</small></span></label>';
      };
      var gr = MP_GR.map(function (g) {
        var cs = L.filter(function (c) { return c.id !== '393' && g[1](c); });
        return '<div class="sup-mp-gr"><span>' + g[0] + '</span>' + (g[2] ? '<button type="button" class="sup-mp-lk" data-s="mp-todos" data-v="' + g[2] + '">todos</button>' : '') + '</div>' + cs.map(cx).join('');
      }).join('');
      return '<div class="sup-mp-pn' + (mpFolha ? ' aberta' : '') + '" role="group" aria-label="Contratos do mapa"><div class="sup-mp-pn-h"><b>Contratos do mapa</b><span class="sup-cinza">' + mpIds.length + (mpIds.length === 1 ? ' escolhido' : ' escolhidos') + '</span>' +
        '<button type="button" class="btn small primary sup-mp-pronto" data-s="mp-folha" data-v="0">Pronto</button></div>' + gr +
        '<div class="sup-mp-sep"></div><div class="sup-mp-rot">Enquadrar</div><div class="sup-mp-seg">' +
        [['esc', 'Só os escolhidos'], ['br', 'BR-230 inteira']].map(function (x) { return '<button type="button" data-s="mp-enq" data-v="' + x[0] + '" aria-pressed="' + (mpEnq === x[0]) + '">' + x[1] + '</button>'; }).join('') + '</div>' +
        '<label class="sup-mp-rot">Título no mapa <input type="text" data-mp-tit value="' + esc(mpTit) + '" placeholder="Contratos escolhidos, fiscalizados pela supervisora" maxlength="90"></label>' +
        '<button type="button" class="btn small" data-s="mp-limpar"' + (mpIds.length ? '' : ' disabled') + '>Limpar</button></div>';
    }
    function mpChave() { return mpSel + '|' + mpElabTxt() + (mpSel === 'sel' ? '|' + mpIds.join(',') + '|' + mpEnq + '|' + mpTit : ''); }   // v395: a escolha de agora
    function mpDesenha() {
      var ch = mpChave();
      if (mpErr && mpErrCh !== ch) { mpErr = ''; mpErrCh = ''; }   // (Astra, v395) o erro era de outra escolha
      if (mpRes && mpRes.ch === ch || mpVai === ch) return;
      if (mpErr && mpErrCh === ch) return;   // v395 (N26)
      if (mpSel === 'sel' && !mpIds.length) { mpVai = ''; mpErr = ''; return; }
      mpVai = ch; mpErr = ''; mpErrCh = '';
      var op = mpOp();
      comMapa().then(function (SM) { return SM.doContrato(mpSel, op); }).then(function (r) {
        if (mpVai !== ch) return;
        if (mpRes && mpRes.url) URL.revokeObjectURL(mpRes.url);
        mpRes = { ch: ch, id: mpSel, png: r.png, url: URL.createObjectURL(new Blob([r.png], { type: 'image/png' })) };
      }, function (e) { if (mpVai === ch) { mpErr = e && e.message || 'erro'; mpErrCh = ch; } }).then(function () { if (mpVai === ch) mpVai = ''; if (f && pg === 'mapas') desenha('manter'); });
    }
    function mpOrdena() { var L = (mpCts() || []).map(function (c) { return c.id; }); mpIds.sort(function (a, b) { return L.indexOf(a) - L.indexOf(b); }); }
    function mpPdf(png) {
      var lib = api.libsPdf ? api.libsPdf() : Promise.resolve();
      return lib.then(function () {
        var J = window.jspdf && window.jspdf.jsPDF; if (!J) throw new Error('sem o gerador de PDF');
        var d = new J({ orientation: 'landscape', unit: 'pt', format: 'a4', compress: true });
        d.addImage(png, 'PNG', 0, 0, d.internal.pageSize.getWidth(), d.internal.pageSize.getHeight(), undefined, 'FAST');
        return d.output('blob');
      });
    }
    function mpBaixar(k) {
      if (k === 'zip') {
        if (mpTodos || !mpCts()) return;
        var ids = ['393', '393pc'].concat(mpCts().filter(function (c) { return c.id !== '393'; }).map(function (c) { return c.id; })), lst = [], elab = mpElabTxt(), i = 0;
        mpTodos = '0 de ' + ids.length; desenha('manter');
        var passo = function () {
          if (i >= ids.length) return comRelatorios().then(function (SR) { return SR.zip(lst); });
          var id = ids[i++];
          return comMapa().then(function (SM) { return SM.doContrato(id, { elaborado: elab }); }).then(function (r) {
            lst.push({ nome: mpArq(id) + '.png', bytes: r.png }); mpTodos = i + ' de ' + ids.length; if (f && pg === 'mapas') desenha('manter');
            return new Promise(function (ok) { setTimeout(ok, 30); }).then(passo);
          });
        };
        passo().then(function (b) {
          api.salvarArq('Mapas de situação - ' + elab.replace('/', ' ') + '.zip', new Blob([b], { type: 'application/zip' }), ids.length + ' mapas de situação salvos num .zip');
        }, function (e) { api.toast('Não deu para montar o .zip: ' + (e && e.message || 'erro'), 5000); }).then(function () { mpTodos = ''; if (f && pg === 'mapas') desenha('manter'); });
        return;
      }
      if (!mpRes || mpVai || mpRes.id !== mpSel || mpRes.ch !== mpChave()) return;   // (Astra, v395) só o mapa desta escolha
      var nm = mpArq(mpRes.id);
      if (k === 'png') { api.salvarArq(nm + '.png', new Blob([mpRes.png], { type: 'image/png' }), 'Mapa salvo: ' + nm + '.png'); return; }
      mpPdf(mpRes.png).then(function (b) { api.salvarArq(nm + '.pdf', b, 'Mapa salvo: ' + nm + '.pdf'); }, function (e) { api.toast('Não deu para gerar o PDF: ' + (e && e.message || 'erro'), 5000); });
    }
    function mapasPg() {
      mpDesenha();
      var L = mpCts(), ids = ['393', '393pc'].concat(L ? L.filter(function (c) { return c.id !== '393'; }).map(function (c) { return c.id; }) : []);
      var opt = ids.map(function (id) { return '<option value="' + esc(id) + '"' + (id === mpSel ? ' selected' : '') + '>' + esc(mpNome(id)) + '</option>'; }).join('') +
        (L ? '<option value="sel"' + (mpSel === 'sel' ? ' selected' : '') + '>+ Montar seleção…</option>' : '');
      var sel = mpSel === 'sel', vazio = sel && !mpIds.length;
      var resOk = !!(mpRes && mpRes.ch === mpChave());   // (Astra, v395) o mapa na tela é o da escolha de agora
      var m0 = mpElab || new Date().toISOString().slice(0, 7), ocup = !!mpVai || !resOk || vazio;
      var bts = '<div class="sup-mp-bts"><button type="button" class="btn small primary" data-s="mp-png"' + (ocup ? ' disabled' : '') + '>Baixar imagem (PNG)</button>' +
        '<button type="button" class="btn small" data-s="mp-pdf"' + (ocup ? ' disabled' : '') + '>Baixar PDF</button>' +
        '<button type="button" class="btn small" data-s="mp-zip"' + (mpTodos || !L ? ' disabled' : '') + '>' + (mpTodos ? 'Desenhando ' + esc(mpTodos) + '…' : 'Baixar todos (.zip)') + '</button></div>';
      var prev = '<div class="sup-mp-prev">' + (vazio ? '<p class="sup-cinza">Marque os contratos do mapa<span class="sup-mp-so-cel"> em <b>Contratos</b></span>.</p>'
        : resOk && !mpVai ? '<img src="' + mpRes.url + '" alt="Mapa de situação: ' + esc(sel ? 'seleção ' + mpIds.join(', ') : mpNome(mpRes.id)) + '">' : mpErr ? '' : '<p class="sup-cinza">Desenhando o mapa…</p>') + '</div>';
      return tit('Mapas de situação', 'O mesmo desenho dos mapas de situação de 04/12 (eixo e km do SNV 202607A). Escolha um mapa pronto, um contrato ou monte a sua seleção; confira e baixe. Os relatórios P02 e 08B usam os mapas prontos.') +
        '<div class="sup-mp-barra"><label class="sup-mp-c"><span>Contrato</span><select data-mp-ct>' + opt + '</select></label>' +
        '<label class="sup-mp-c"><span>Elaborado em</span><input type="month" data-mp-elab value="' + esc(m0) + '"></label>' + bts + '</div>' +
        (sel ? '<button type="button" class="btn small sup-mp-abre" data-s="mp-folha" data-v="1">Contratos · ' + mpIds.length + (mpIds.length === 1 ? ' escolhido' : ' escolhidos') + ' ▾</button>' : '') +
        (mpErr ? '<p class="sup-nota sup-falta">Não deu para desenhar: ' + esc(mpErr) + '. <button type="button" class="btn small" data-s="mp-rele">Tentar de novo</button></p>' : '') +
        (sel ? '<div class="sup-mp-lado">' + mpPainel() + prev + '</div>' : prev);
    }
    function relRef() {
      var r = artRef(); if (!r) return null; var a0 = r.ref + '-01', n = r.n;
      // v373 (F1): a medição é a do seletor único (o mês em mesSel); automático = a em montagem
      if (!mesAuto && mesSel) { var d = (Number(mesSel.slice(0, 4)) - Number(a0.slice(0, 4))) * 12 + Number(mesSel.slice(5, 7)) - Number(a0.slice(5, 7)); if (d < 0) n = r.n + d; }
      var iso = mesSoma(a0, n - r.n), m = ((msD && msD.meds) || []).filter(function (x) { return x.n === n; })[0];
      // (Sol, 16ª rodada) o fim da medição escolhida (a ART é comparada com ele): o gravado; senão o fim do mês
      var fim = m && m.fim ? String(m.fim).slice(0, 10) : n === r.n && r.fim ? r.fim : fimMes(iso);
      return { n: n, iso: iso, ref: iso.slice(0, 7), fim: fim };
    }
    // (Sol, 16ª rodada) a medição e o corte em que um trabalho começou: se mudar no meio, o trabalho para
    function relChave(rf, prod) {
      if (!rf) return '';
      // (Sol, 17ª rodada) o corte que vale para o produto (o mesmo cálculo de relCorteData, sem depender da página aberta)
      var r = artRef(), rt0 = retratoDe(rf.iso), ct = REL_CORTE[prod] && r && rf.n < r.n && relCorte.modo === 'epoca' ? relCorte.data || (rt0 && rt0.corte) || fimMes(mesSoma(rf.iso, 1)) : '';
      return [rf.n, rf.iso, prod || '', ct].join('|');
    }
    function relOcupado() { var px = window.SupPacote && pacX; return !!(anxOcupa || anxRelendo || relGera || anxEnv || (msXl && msXl.vai) || (px && px.ocupado && px.ocupado()) || (window.SupSemanais && window.SupSemanais.ocupado(anxSessao)) || a2PedVivo()); }   // v429 (Neon): também o PDF final de uma OAE
    // (Sol, 16ª rodada) a troca de medição num lugar só: só para meses que o seletor tem; o "atual" volta ao automático
    function selMed(iso) {
      var a = artRef(); if (!a || !/^\d{4}-\d{2}-01$/.test(String(iso || ''))) return false;
      var a0 = a.ref + '-01'; if (iso > a0 || iso < mesSoma(a0, -(Math.min(12, a.n) - 1))) return false;
      if (iso !== mesSel && (mesR || (sujo && pg.indexOf('ficha:') === 0) || (eqR && eqSujo))) return false;   // (Sol, 17ª) edição aberta: o mês não muda por baixo dela
      if (iso === mesSel && mesAuto === (iso === a0)) return true;
      if (iso !== mesSel) { s3R = null; s3Msg = ''; }   // (Neon, 3ª) o rascunho e o erro da Supervisão no mês são do mês
      mesSel = iso; mesAuto = iso === a0; relRes = {}; relCorte = { modo: 'epoca', data: '' }; return true;
    }
    function edAberta() { return !!(mesR || (sujo && pg.indexOf('ficha:') === 0) || (eqR && eqSujo) || msSujo); }   // v383 (C20): a mesma trava do seletor
    // (Sol, 16ª rodada) sair de uma edição sem salvar pergunta antes (ficha, certidão, equipe, mês, Nossa medição)
    function podeSairEdicao() {
      if (sujo && !window.confirm('Há mudanças não salvas nesta página. Trocar a medição e perdê-las?')) return false;
      if (eqR && eqSujo && !window.confirm('A equipe tem mudanças não salvas. Trocar a medição e perdê-las?')) return false;
      if (!mesSai()) return false;
      if (pg === 'medsup' && !msSai()) return false;
      if (pg.indexOf('oae') === 0 && window.SupOaes) { if (!window.SupOaes.podeSair()) return false; window.SupOaes.sai(); }   // v376
      sujo = false; eqR = null; eqSujo = false; dipVer = null; s3R = null; s3Msg = ''; ajR = {}; if (pg === 'medsup') msLarga();
      return true;
    }
    function numCt(c) { return String(c.numero || api.ctNumero(c) || '').replace(/^CT\s*/i, '').trim(); }
    function n3(c) { return (/(\d{3})\/\d{4}/.exec(numCt(c)) || [])[1] || ''; }
    function emp(c) { return String(c.executora || api.ctNome(c) || '').toUpperCase(); }
    function relParte(cid, iso, k) { var r = mesRow(cid, iso); return r && r.dados ? r.dados[k] || null : null; }
    function relEst(p) { return !p ? 'falta' : p.conf ? 'auto' : 'copia'; }
    function pc2(v) { return (Math.round(v * 100) / 100).toFixed(2).replace('.', ','); }
    // altura da linha pelo texto mais comprido (a imagem e a tabela do Word quebram o texto em várias linhas)
    function altura(cels, w, base) { var h = base || 18; cels.forEach(function (x) { var lg = 0, k; for (k = x.c; k < x.c + (x.cs || 1); k++) lg += w[k]; var l = Math.ceil(String(x.t || '').length * 6.4 / Math.max(20, lg - 8)); h = Math.max(h, l * 14 + 6); }); return h; }
    function montaMod(w, linhas, fonte) {
      var cel = [], h = [];
      // v337: cópia de cada célula (as partes de um quadro longo repetem as mesmas linhas; sem a cópia, a linha de uma parte mudava a da outra)
      linhas.forEach(function (l, r) { l.cels.forEach(function (x) { var y = {}; for (var k in x) y[k] = x[k]; y.r = r; cel.push(y); }); h.push(l.h || altura(l.cels.filter(function (x) { return x.al === 'l'; }), w, 18)); });
      return { w: w, h: h, cel: cel, fonte: fonte };
    }
    // Produto 02 · resumo das avaliações (Tabela 19 da 46ª): 12 meses a partir do primeiro mês avaliado do contrato, os que ainda não chegaram em branco
    function relAvalIni(cid, iso) {
      var p = iso, k;
      for (k = 1; k <= 60; k++) { var m = mesSoma(iso, -k); if (relParte(cid, m, 'aval')) p = m; }
      var d = (Number(iso.slice(0, 4)) - Number(p.slice(0, 4))) * 12 + Number(iso.slice(5, 7)) - Number(p.slice(5, 7));
      return mesSoma(p, Math.floor(d / 12) * 12);
    }
    function relModAval(c, iso) {
      var ini = relAvalIni(c.id, iso), ms = [], i; for (i = 0; i < 12; i++) ms.push(mesSoma(ini, i));
      var w = [190].concat(ms.map(function () { return 48; })), L = [], nome = emp(c) + ' (' + numCt(c) + ')';
      [['AVALIAÇÃO DAS CONDIÇÕES TÉCNICAS E OPERACIONAIS', AV_COND, 'cond'], ['AVALIAÇÃO DOS SERVIÇOS EXECUTADOS', AV_SERV, 'serv']].forEach(function (b) {
        L.push({ h: 36, cels: [{ c: 0, cs: 13, t: b[0] + '\n' + nome, b: 1, fill: '#BFBFBF' }] });
        L.push({ cels: [{ c: 0, t: 'Empresa Executora', b: 1, al: 'l' }].concat(ms.map(function (m, j) { return { c: j + 1, t: mesNome(m, true), b: 1 }; })) });
        b[1].forEach(function (x) {
          L.push({ cels: [{ c: 0, t: x[1], b: 1, al: 'l' }].concat(ms.map(function (m, j) { var a = m <= iso ? relParte(c.id, m, 'aval') : null, v = a && a[b[2]] && a[b[2]][x[0]] != null ? String(a[b[2]][x[0]]) : ''; return { c: j + 1, t: v, b: 1, cor: COR_NT[v] }; })) });
        });
        L.push({ cels: [{ c: 0, t: 'AVALIAÇÃO MÉDIA', b: 1, al: 'l', fill: '#A6A6A6' }].concat(ms.map(function (m, j) { var a = m <= iso ? relParte(c.id, m, 'aval') : null, v = a ? mediaNota(a[b[2]], b[1]) : ''; return { c: j + 1, t: v, b: 1, fill: '#A6A6A6', cor: COR_NT[v] }; })) });
      });
      L.push({ cels: [{ c: 0, cs: 13, t: 'Legenda: 3 bom · 2 satisfatório · 1 insatisfatório · 0 péssimo · x não se aplica', al: 'l' }] });
      return montaMod(w, L, 'Times New Roman');
    }
    // check lists (Tabelas 20 a 22): o geral e o de drenagem de janeiro a dezembro do ano; o ambiental, os 12 meses até o do relatório
    function relModCk(c, iso, k) {
      var cf = CKS[k], ms = [], i, m0 = cf.ano ? iso.slice(0, 4) + '-01-01' : mesSoma(iso, -11);
      for (i = 0; i < 12; i++) ms.push(mesSoma(m0, i));
      var w = [34, k === 'amb' ? 260 : 210].concat(ms.map(function () { return 46; })), L = [];
      L.push({ h: 22, cels: [{ c: 0, rs: 2, t: 'ITEM', b: 1, fill: '#D9D9D9' }, { c: 1, rs: 2, t: cf.nome.toUpperCase(), b: 1, fill: '#D9D9D9' }, { c: 2, cs: 12, t: 'CONTRATO ' + numCt(c) + ' - ' + emp(c), b: 1, fill: '#D9D9D9' }] });
      L.push({ h: 20, cels: ms.map(function (m, j) { return { c: j + 2, t: mesNome(m, true), b: 1, fill: '#D9D9D9' }; }) });
      var cor = { s: '#000000', b: '#000000', r: '#000000', n: '#C00000', u: '#C00000', na: '#C08A00' };
      cf.itens.forEach(function (q, j) {
        var n = String(j + cf.n0);
        L.push({ cels: [{ c: 0, t: n }, { c: 1, t: q, al: 'l' }].concat(ms.map(function (m, q2) {
          var p = m <= iso ? relParte(c.id, m, k) : null, v = p && p.itens ? p.itens[n] || '' : '', o = cf.ops.filter(function (x) { return x[0] === v; })[0];
          return { c: q2 + 2, t: o ? o[2] : '', b: 1, cor: cor[v] };
        })) });
      });
      L.push({ cels: [{ c: 0, cs: 14, t: 'Legenda: ' + cf.leg, al: 'l' }] });
      return montaMod(w, L, 'Calibri');
    }
    // controle pluviométrico (Tabela 24): a pluviometria do SIAC do mês, sem as assinaturas da construtora (essas ficam no anexo)
    function relModChuva(c, ch, iso) {
      var nd = new Date(+iso.slice(0, 4), +iso.slice(5, 7), 0).getDate(), w = [86], L = [], k;
      for (k = 0; k < nd; k++) w.push(24);
      var cs = nd + 1, fill = { C: '#DDEBF7', I: '#FCE4D6' };
      L.push({ h: 24, cels: [{ c: 0, cs: cs, t: 'PLUVIOMETRIA · ' + mesNome(iso).toUpperCase(), b: 1, fill: '#D9D9D9' }] });
      L.push({ cels: [{ c: 0, cs: cs, t: 'Contrato: ' + numCt(c) + '   Empresa: ' + emp(c) + '   Rodovia: BR-230/PA   Período: ' + dBr(ch.ini) + ' a ' + dBr(ch.fim) + (ch.med ? '   Medição: ' + ch.med + 'ª' : ''), al: 'l' }] });
      var dias = [{ c: 0, t: 'DIA', b: 1, fill: '#D9D9D9' }]; for (k = 0; k < nd; k++) dias.push({ c: k + 1, t: String(k + 1), b: 1, fill: '#D9D9D9' });
      L.push({ cels: dias });
      [['MANHÃ', ch.m], ['TARDE', ch.t], ['NOITE', ch.n]].forEach(function (x) {
        var l = [{ c: 0, t: x[0], b: 1 }]; for (k = 0; k < nd; k++) { var v = (x[1] || '')[k] || '-'; l.push({ c: k + 1, t: v === '-' ? '–' : v, b: 1, fill: fill[v] }); }
        L.push({ cels: l });
      });
      L.push({ cels: [{ c: 0, cs: cs, t: 'Convenção: B tempo bom · C chuva · I impraticável · – sem lançamento. ' + chuvaFrase(ch, iso), al: 'l' }] });
      return montaMod(w, L, 'Calibri');
    }
    // Produto 08B · ICMNP do contrato no mês: a planilha, o diagrama, os gráficos e o resumo
    // v361 (decisão de 10/12): o mesmo km levantado mais de uma vez no mesmo sentido → vale o levantamento mais recente; o relatório cita as datas.
    // Datas iguais (ou sem data) não dão para escolher: ficam as duas e o relatório barra (icmDuplicadas).
    function icmRevisitas(li) {
      if (!li) return { linhas: li, rev: [] };
      if (li._rv) return li._rv;
      var g = {}, ordem = [];
      li.forEach(function (x) { var k = x[0] + '|' + Math.round(icmLo(x) * 100) + '|' + Math.round(icmHi(x) * 100); if (!g[k]) { g[k] = []; ordem.push(k); } g[k].push(x); });
      var linhas = [], rev = [];
      ordem.forEach(function (k) {
        var v = g[k]; if (v.length === 1) { linhas.push(v[0]); return; }
        var o = v.slice().sort(function (a, b) { return String(b[8] || '') < String(a[8] || '') ? -1 : String(b[8] || '') > String(a[8] || '') ? 1 : 0; });
        if (o.some(function (y) { return !y[8]; }) || o[0][8] === o[1][8]) { v.forEach(function (x) { linhas.push(x); }); return; }   // v362 (Neon): uma linha sem data já barra
        linhas.push(o[0]); rev.push({ x: o[0], datas: o.map(function (y) { return y[8]; }), notas: o.map(function (y) { return y[4]; }) });
      });
      var r = { linhas: linhas, rev: rev };
      try { Object.defineProperty(li, '_rv', { value: r, enumerable: false }); } catch (e) { }
      return r;
    }
    function icmRevTxt(rev) {
      if (!rev || !rev.length) return '';
      // km seguidos, no mesmo sentido e com as mesmas datas, viram um trecho só
      var g = [];
      rev.slice().sort(function (a, b) { return a.x[0] === b.x[0] ? icmLo(a.x) - icmLo(b.x) : a.x[0] < b.x[0] ? -1 : 1; }).forEach(function (r) {
        var u = g[g.length - 1], ds = r.datas.join('|');
        if (u && u.s === r.x[0] && u.ds === ds && Math.abs(u.ate - icmLo(r.x)) < 0.01) u.ate = icmHi(r.x); else g.push({ s: r.x[0], ds: ds, datas: r.datas, de: icmLo(r.x), ate: icmHi(r.x) });
      });
      var f = function (t) { return 'O trecho do km ' + km(t.de) + ' ao km ' + km(t.ate) + ', sentido ' + (t.s === 'D' ? 'decrescente' : 'crescente') + ', foi levantado ' + (t.datas.length === 2 ? 'duas vezes' : t.datas.length + ' vezes') + ' no mês (' +
        t.datas.slice().reverse().map(function (d) { return dBr(d).slice(0, 5); }).join(', ').replace(/, ([^,]*)$/, ' e $1') + '); vale o levantamento mais recente, de ' + dBr(t.datas[0]).slice(0, 5) + '.'; };
      return g.map(f).join(' ');
    }
    function icmLinhasCt(iso, c, tipo) { var r = icmMes[iso] && icmMes[iso][tipo || 'npav'], li = r && r.dados && icmRevisitas(r.dados.linhas).linhas; return li ? icmDoCt(li, c).slice().sort(function (a, b) { return a[0] === b[0] ? icmLo(a) - icmLo(b) : a[0] < b[0] ? -1 : 1; }) : null; }
    // v355; v356 (Sol): também a extensão tem de bater com os marcos (km final − km inicial, tolerância de 50 m) e o trecho não pode ter início igual ao fim
    function icmLinhaRuim(x) { var e = Number(x[3]), n = x[4], d = Math.abs(Number(x[2]) - Number(x[1])); return !(e > 0) || !isFinite(e) || !(d > 0) || Math.abs(e - d) > 0.05 + 1e-9 || typeof n !== 'number' || !isFinite(n) || n < 0 || n > 100; }
    // v359 (Sol): o mesmo km duas vezes no mesmo sentido (linha repetida na planilha) barra o relatório
    function icmDuplicadas(l) { var v = {}, d = []; l.forEach(function (x) { var k = x[0] + '|' + Math.round(icmLo(x) * 100) + '|' + Math.round(icmHi(x) * 100); if (v[k]) d.push(x); v[k] = 1; }); return d; }
    // v360 (Sol): um aviso só para linha inválida e km repetido, com os km de cada caso (antes, só repetição dizia "0 linha(s) (km )")
    function icmAvisoRuim(l) {
      var r = l.filter(icmLinhaRuim), d = icmDuplicadas(l), t = [], f = function (v) { return v.slice(0, 4).map(function (x) { return km(icmLo(x)) + '–' + km(icmHi(x)) + (x[0] === 'D' ? ' decr.' : ' cresc.'); }).join('; '); };
      if (r.length) t.push(r.length + ' linha(s) sem nota (0 a 100), com extensão zero ou negativa, ou com extensão que não bate com o km inicial e final (km ' + f(r) + ')');
      if (d.length) t.push(d.length + ' km levantado(s) mais de uma vez no mesmo sentido com a mesma data ou sem data (km ' + f(d) + '): sem data diferente, o site não sabe qual levantamento é o mais recente');
      return t.join('; ') + '. Corrija a planilha do ICMWeb e importe de novo.';
    }
    function icmRes(l) {
      var t = { b: 0, r: 0, u: 0, p: 0 }, tot = 0;
      l.forEach(function (x) { var e = Number(x[3]) || 0; if (typeof x[4] !== 'number' || !isFinite(x[4])) return; t[icmClasse(x[4])[1]] += e; tot += e; });
      return { km: t, tot: tot, pc: { b: tot ? t.b / tot * 100 : 0, r: tot ? t.r / tot * 100 : 0, u: tot ? t.u / tot * 100 : 0, p: tot ? t.p / tot * 100 : 0 } };
    }
    // v337: Boletim de desempenho do Produto 02 (quadro da supervisora, um km por linha): a equipe lança 1 (atendido) em todos os km dos três itens do Grupo I;
    // o total é o número de linhas. Trecho e largura como nos enviados (47ª, RT-02 de junho/2026).
    var BDP_TRECHO = { 'ct-665': 'Entroncamento Divisa TO/PA - Divisa PA/AM', 'ct-437': 'Entroncamento Divisa TO/PA - Divisa PA/AM', 'ct-438': 'Entroncamento Divisa TO/PA - Divisa PA/AM', 'ct-731': 'BR-230 - Divisa TO/PA - Divisa PA/AM' };
    function bdpKm(c) {
      var ri = val(c, 'kmRelIni'), rf = val(c, 'kmRelFim');
      var a = ri ? kmN(ri) : c.kmIniContrato != null ? c.kmIniContrato : c.kmIni, b = rf ? kmN(rf) : c.kmFimContrato != null ? c.kmFimContrato : c.kmFim;
      return a != null && b != null && isFinite(a) && isFinite(b) && b > a ? [Number(a), Number(b)] : null;
    }
    // v348: km não atendidos, digitados na Avaliação do mês (aval.bdpNao = { mes, fd, veg, dren }: "512, 515-517"); vale só no mês em que foi digitado
    function bdpFaixas(t) {
      return String(t || '').split(/[;,\n]+/).map(function (x) {
        if (!x.trim()) return null;
        var m = /^\s*(?:km\s*)?(\d+(?:[.,]\d+)?)\s*(?:(?:a|-|–|até)\s*(?:km\s*)?(\d+(?:[.,]\d+)?))?\s*$/i.exec(x); if (!m) return 'erro';
        var a = Number(m[1].replace(',', '.')), b = m[2] != null ? Number(m[2].replace(',', '.')) : null;
        return b != null && b < a ? [b, a] : [a, b];
      }).filter(Boolean);
    }
    function bdpNaoDe(c, iso) { var av = iso ? relParte(c.id, iso, 'aval') : null, n = av && av.bdpNao; return n && n.mes === iso ? n : null; }
    function bdpCai(fx, x, y) { return fx.some(function (f) { return f !== 'erro' && (f[1] == null ? f[0] >= x - 1e-9 && f[0] < y - 1e-9 : f[0] < y - 1e-9 && f[1] > x + 1e-9); }); }
    function relModBdp(c, iso) {
      var kk = bdpKm(c); if (!kk) return null;
      var nao = bdpNaoDe(c, iso) || {}; if (nao.ok !== 'houve') nao = {};   // v367: os km só contam com "Houve km não atendido" (sobra digitada com outra resposta não vale)
      var FX = ['fd', 'veg', 'dren'].map(function (k) { return bdpFaixas(nao[k]); });
      var w = [58, 18, 58, 118, 118, 118], G = '#D9D9D9', C = function (t, k, o) { var x = { c: k, t: t }; if (o) for (var p in o) x[p] = o[p]; return x; };
      var cab = [
        { h: 26, cels: [C('Boletim de Desempenho', 0, { cs: 6, b: 1 })] },
        { cels: [C('Contrato:', 0, { cs: 3, b: 1, fill: G }), C(numCt(c), 3, { cs: 3, al: 'l' })] },
        { cels: [C('Empresa:', 0, { cs: 3, b: 1, fill: G }), C(emp(c), 3, { cs: 3, al: 'l' })] },
        { h: 40, cels: [C('Rodovia (Trecho):', 0, { cs: 3, b: 1, fill: G }), C(BDP_TRECHO[c.id] || 'BR-230 - Divisa TO/PA (Inicio trav. Rio Araguaia) - Divisa PA/AM (Igarapé Palmares)', 3, { cs: 3, al: 'l' })] },
        { h: 36, cels: [C('Km Início:', 0, { cs: 2, b: 1, fill: G }), C(km(kk[0]), 2), C('Km Fim: ' + km(kk[1]), 3, { b: 1 }), C('Largura média da rodovia (m)', 4, { b: 1, fill: G }), C('7,0', 5)] },
        { cels: [C('Resumo dos Defeitos', 0, { cs: 6, b: 1, fill: '#BDD7EE' })] },
        { cels: [C('Localização do Defeito', 0, { cs: 3, rs: 4, b: 1 }), C('GRUPO I', 3, { cs: 3, b: 1, fill: G })] },
        { h: 38, cels: [C('Faixa de Domínio', 3, { b: 1 }), C('Controle da vegetação', 4, { b: 1 }), C('Dispositivos de Drenagem', 5, { b: 1 })] },
        { h: 96, cels: [C('Limpeza e Remoção de lixo, materiais terrosos e materiais vestígios de óleo ou graxa da plataforma', 3), C('Limpeza e Remoção de lixo, materiais terrosos e materiais vestígios de óleo ou graxa da plataforma', 4), C('Limpeza de OAC, limpeza e desobstrução de bueiro e Caiação', 5)] },
        { cels: [C('Fator 15', 3, { b: 1 }), C('Fator 40', 4, { b: 1 }), C('Fator 45', 5, { b: 1 })] },
        { cels: [C('km', 0, { cs: 3, b: 1, fill: G }), C('Não total', 3, { b: 1, fill: G }), C('Não total', 4, { b: 1, fill: G }), C('Não total', 5, { b: 1, fill: G })] }];
      // v348: extensão real (o último km pode ser fração) e nota 0 onde o km foi marcado como não atendido; antes era o número de linhas, tudo 1
      var lin = [], x = kk[0], n = 0, ext = [0, 0, 0], nNao = 0;
      while (x < kk[1] - 0.0001) {
        var y = Math.min(Math.round((x + 1) * 100) / 100, kk[1]), nt = FX.map(function (fx) { return bdpCai(fx, x, y) ? 0 : 1; });
        nt.forEach(function (v, j) { if (v) ext[j] += y - x; });
        if (nt.indexOf(0) >= 0) nNao++;
        lin.push({ cels: [C(km(x), 0), C('a', 1), C(km(y), 2)].concat(nt.map(function (v, j) { return C(String(v), 3 + j, v ? null : { b: 1, cor: '#C00000' }); })) }); x = y; n++;
      }
      ext = ext.map(function (v) { return Math.round(v * 100) / 100; });
      var rod = [['Sub Total', ext.map(km)], ['Extensão atendida do trecho (km) - GRUPO I', ext.map(km)], ['Inconformidade verificada - GRUPO II', ['N/A', 'N/A', 'N/A']], ['Aplica-se o fator de pagamento', ['N/A', 'N/A', 'N/A']]].map(function (r) {
        return { h: r[0].length > 12 ? 40 : 22, cels: [C(r[0], 0, { cs: 3, b: 1, fill: '#BDD7EE' }), C(r[1][0], 3, { b: 1 }), C(r[1][1], 4, { b: 1 }), C(r[1][2], 5, { b: 1 })] };
      });
      var tudo = cab.concat(lin, rod), partes = [], i, P = 50;
      for (i = 0; i < lin.length; i += P) partes.push({ m: montaMod(w, (i ? [] : cab).concat(lin.slice(i, i + P), i + P >= lin.length ? rod : []), 'Times New Roman') });
      var gCab = { cels: [C('km', 0, { cs: 3, b: 1, fill: G }), C('Faixa de Domínio (não total)', 3, { b: 1, fill: G }), C('Controle da vegetação (não total)', 4, { b: 1, fill: G }), C('Dispositivos de Drenagem (não total)', 5, { b: 1, fill: G })] };
      return { m: montaMod(w, tudo, 'Times New Roman'), mCab: montaMod(w, cab.slice(0, 10), 'Times New Roman'), mGrade: montaMod(w, [gCab].concat(lin, rod), 'Times New Roman'), cab: 11, partes: partes, cm: 16, cyMax: 8600000, nome: 'Boletim de desempenho', n: n, kk: kk, ext: ext, nNao: nNao };
    }
    // v375 (Neon, melhoria 1): a planilha do P08B com as 7 ocorrências do ICMWeb (Panelas … Excesso de poeira) e as coordenadas, como a da equipe;
    // o dado já vinha da planilha importada (linha[7] = classe de cada grupo, linha[9] e [10] = latitude e longitude) e só não era impresso
    function relModPlanilha(c, l, grupos) {
      var G = (grupos && grupos.length ? grupos : ['Panelas', 'Corrugações', 'Trilha de Roda', 'Seção trv. imprópria', "Poça d'água", 'Drenagem', 'Excesso de Poeira']).slice(0, 7);
      var w = [36, 36, 36, 32], k, cz = '#D9D9D9', LET = ['B', 'R', 'Ru', 'P'];
      G.forEach(function () { w.push(30); });
      w.push(44, 46, 46, 34, 42);
      var nC = w.length, c0 = 4, cF = c0 + G.length;
      var C = function (t, col, o) { var x = { c: col, t: t, b: 1, fill: cz }; if (o) for (var q in o) x[q] = o[q]; return x; };
      var cab = [
        { h: 24, cels: [{ c: 0, cs: nC, t: 'ICMNP - ÍNDICE DE CONDIÇÃO DA MANUTENÇÃO DA MALHA RODOVIÁRIA NÃO PAVIMENTADA', b: 1, fill: cz }] },
        { cels: [{ c: 0, cs: nC, t: 'CONTRATO ' + numCt(c) + ' · ' + emp(c) + ' · BR-230/PA', b: 1 }] },
        { h: 14, cels: [C('Sentido', 0, { rs: 2 }), C('km inicial', 1, { rs: 2 }), C('km final', 2, { rs: 2 }), C('Extensão (km)', 3, { rs: 2 }), C('CONDIÇÃO DA PISTA DE ROLAMENTO', c0, { cs: G.length }),
          C('Data', cF, { rs: 2 }), C('Latitude', cF + 1, { rs: 2 }), C('Longitude', cF + 2, { rs: 2 }), C('ICMNP', cF + 3, { rs: 2 }), C('Conceito', cF + 4, { rs: 2 })] },
        { h: 48, cels: G.map(function (g, i) { return C(g, c0 + i, { vert: 1 }); }) }];
      var lin = l.map(function (x) {
        var cl = icmClasse(x[4]), cd7 = String(x[7] || '');
        var cs = [x[0] === 'D' ? 'D' : 'C', km(x[1]), km(x[2]), km(Number(x[3]) || 0)].map(function (t, j) { return { c: j, t: t }; });
        G.forEach(function (g, i) { var q = COND_COL[cd7.charAt(i)]; cs.push({ c: c0 + i, t: q != null && q >= 0 ? LET[q] : '' }); });
        cs.push({ c: cF, t: dBr(x[8] || '') }, { c: cF + 1, t: x[9] != null ? String(x[9]).replace('.', ',') : '' }, { c: cF + 2, t: x[10] != null ? String(x[10]).replace('.', ',') : '' },
          { c: cF + 3, t: pc2(x[4]), b: 1 }, { c: cF + 4, t: cl[2], fill: COR_CL[cl[1]], b: 1 });
        return { cels: cs };
      });
      var leg = { cels: [{ c: 0, cs: nC, t: 'Condição de cada ocorrência: B = Bom · R = Regular · Ru = Ruim · P = Péssimo (classe marcada no levantamento do ICMWeb)', al: 'l' }] };
      var mod = montaMod(w, cab.concat(lin, [leg]), 'Calibri'), partes = [];
      for (k = 0; k < lin.length; k += 44) partes.push({ m: montaMod(w, cab.concat(lin.slice(k, k + 44), k + 44 >= lin.length ? [leg] : []), 'Calibri') });
      return { m: mod, cab: 4, partes: partes, cm: 17, cyMax: 8100000, nome: 'Planilha do levantamento' };
    }
    // v346 (etapa 8): Produto 08A · a planilha do ICMWeb do contrato (um km por linha, com o X de cada grupo) e o unifilar gerencial (classe de cada km)
    var COND_COL = { b: 0, r: 1, u: 2, p: 3 };
    function relModPlanilhaPav(c, l, grupos) {
      var G = (grupos && grupos.length ? grupos : ['Panela', 'Remendo', 'Trincamento', 'Roçada', 'Drenagem', 'Sin. Vertical', 'Sin. Horizontal']).slice(0, 7), nP = 3;
      // v359: larguras pelo texto de cada coluna (data, coordenadas e "BR-230" numa linha só) e as 4 classes de cada grupo estreitas, com o título em pé
      // (em 1/15 de twip: no Word paisagem, letra de 6 pt como a planilha da equipe, cerca de 40 linhas por página)
      var w = [59, 16, 31, 47, 29, 29, 23], k, cz = '#D9D9D9';
      G.forEach(function () { w.push(15, 15, 15, 15); });
      w.push(45, 45, 49, 25, 25, 27, 53);
      var c0 = 7, cF = c0 + G.length * 4, C = function (t, col, o) { var x = { c: col, t: t, fill: cz, b: 1 }; if (o) for (var q in o) x[q] = o[q]; return x; };
      var h1 = [C('Contrato', 0, { rs: 3 }), C('UF', 1, { rs: 3 }), C('Rodovia', 2, { rs: 3 }), C('Sentido', 3, { rs: 3 }), C('km inicial', 4, { rs: 3 }), C('km final', 5, { rs: 3 }), C('Extensão (km)', 6, { rs: 3 }),
        C('CONDIÇÃO DO PAVIMENTO', c0, { cs: nP * 4 }), C('CONDIÇÃO DA CONSERVAÇÃO', c0 + nP * 4, { cs: (G.length - nP) * 4 }),
        C('Data', cF, { rs: 3 }), C('Latitude', cF + 1, { rs: 3 }), C('Longitude', cF + 2, { rs: 3 }), C('IC', cF + 3, { rs: 3 }), C('IP', cF + 4, { rs: 3 }), C('ICM', cF + 5, { rs: 3 }), C('Observação', cF + 6, { rs: 3 })];
      var h2 = G.map(function (g, i) { return C(g, c0 + i * 4, { cs: 4 }); }), h3 = [];
      G.forEach(function (g, i) { ['Bom', 'Regular', 'Ruim', 'Péssimo'].forEach(function (t, j) { h3.push(C(t, c0 + i * 4 + j, { vert: 1 })); }); });
      var cab = [{ h: 14, cels: h1 }, { h: 14, cels: h2 }, { h: 36, cels: h3 }], num = '02 00393/2022';
      var lin = l.map(function (x) {
        var cs = [num, 'PA', 'BR-230', x[0] === 'D' ? 'Decrescente' : 'Crescente', km(x[1]), km(x[2]), km(Number(x[3]) || 0)].map(function (t, j) { return { c: j, t: t }; });
        var cd7 = String(x[7] || '');
        G.forEach(function (g, i) { for (var j = 0; j < 4; j++) cs.push({ c: c0 + i * 4 + j, t: COND_COL[cd7.charAt(i)] === j ? 'X' : '', b: 1 }); });   // a grade inteira, como na planilha do ICMWeb
        cs.push({ c: cF, t: dBr(x[8] || '') }, { c: cF + 1, t: x[9] != null ? String(x[9]).replace('.', ',') : '' }, { c: cF + 2, t: x[10] != null ? String(x[10]).replace('.', ',') : '' },
          { c: cF + 3, t: km(x[5]) }, { c: cF + 4, t: km(x[6]) }, { c: cF + 5, t: km(x[4]), b: 1 }, { c: cF + 6, t: x[11] || '', al: 'l' });
        return { h: 12, cels: cs };
      });
      var partes = [], P = Math.ceil(lin.length / Math.max(1, Math.ceil(lin.length / 84)));   // partes iguais de até 84 linhas (a equipe põe ~82 por página)
      for (k = 0; k < lin.length; k += P) { partes.push({ m: montaMod(w, cab.concat(lin.slice(k, k + P)), 'Calibri') }); partes[partes.length - 1].m.pt = 6; }
      var mt = montaMod(w, cab.concat(lin), 'Calibri'); mt.pt = 6;
      return { m: mt, cab: 3, partes: partes, doModelo: 1, nome: 'Planilha ICM (levantamento de campo)' };
    }
    // a classe de cada km é a do pior dos dois sentidos (conferido com o unifilar do ICMWeb da 46ª: km 324 Ruim, 325 Regular)
    function icmUnifLinhas(li) {
      var p = {};
      (li || []).forEach(function (x) {
        if (typeof x[4] !== 'number') return;
        var k = Math.round(icmLo(x) * 100) / 100, a = p[k], sd = x[0] === 'D' ? 'Decrescente' : 'Crescente';
        if (!a) a = p[k] = { k: k, v: x[4], sd: sd, sds: {}, obs: [] }; else if (x[4] > a.v) { a.v = x[4]; a.sd = sd; } else if (x[4] === a.v && a.sd !== sd) a.sd = 'Os dois';
        a.sds[sd] = 1; if (x[11]) a.obs.push(x[11]);
      });
      return Object.keys(p).map(function (k) { return p[k]; }).sort(function (a, b) { return a.k - b.k; });
    }
    function relModUnif(li, iso) {
      var u = icmUnifLinhas(li), w = [30, 62, 62, 46, 76, 70, 140], cz = '#D9D9D9', ma = iso.slice(5, 7) + '/' + iso.slice(0, 4);
      var cab = [{ h: 26, cels: [{ c: 0, cs: 7, t: 'Unifilar Gerencial · ' + mesNome(iso) + ' · BR-230/PA', b: 1 }] },
        { h: 18, cels: ['UF', 'Rodovia', 'Mês/Ano', 'km', 'Sentido do pior', 'ICM', 'Observações'].map(function (t, j) { return { c: j, t: t, b: 1, fill: cz }; }) }];
      var lin = u.map(function (x) { var cl = icmClasse(x.v); return { h: 16, cels: ['PA', 'BR-230', ma, String(Math.round(x.k)), Object.keys(x.sds).length > 1 ? x.sd : x.sd + ' (só)', cl[2], x.obs.join('; ').slice(0, 60)].map(function (t, j) { return { c: j, t: t, al: j === 6 ? 'l' : null, fill: j === 5 ? COR_CL[cl[1]] : null, cor: j === 5 && (cl[1] === 'p' || cl[1] === 'b') ? '#FFFFFF' : null }; }) }; });
      var partes = [], P = 37, k;
      for (k = 0; k < lin.length; k += P) partes.push({ m: montaMod(w, (k ? [cab[1]] : cab).concat(lin.slice(k, k + P)), 'Calibri') });
      return { m: montaMod(w, cab.concat(lin), 'Calibri'), cab: 2, partes: partes, doModelo: 1, nome: 'Unifilar gerencial', n: u.length };
    }
    // ---------------- v347 (etapa 6): Produto 01 · as tabelas de cada contrato como as da 46ª (informações administrativas, situação
    // financeira, empenho, equipe e equipamentos da construtora) e as da supervisora (lista mestra, quadros da equipe e dos equipamentos).
    // Intervenção, rodovias e trecho (texto do SIAC) o site não tem em outro lugar: vêm da 46ª, como os títulos das tabelas (SUP_TAB_TIT).
    var P01_CTS = ['ct-558', 'ct-310', 'ct-419', 'ct-264', 'ct-731', 'ct-665', 'ct-437', 'ct-438', 'ct-709'];
    var P01_PAV = 'CONSERVAÇÃO DE RODOVIA IMP/PAV', P01_DIV = 'Divisa TO/PA - Divisa PA/AM', P01_BR = 'BR- 230/PA  Divisa TO/PA (Inicio trav. Rio Araguaia) - Divisa PA/AM (Igarapé Palmares)';
    var P01_TXT = {
      'ct-393': { rodovias: P01_BR, ext: 698.5, objeto: 'Execução dos Serviços Técnicos Especializados de Supervisão e Apoio à Fiscalização na Execução das Ações de Manutenção e Restauração Rodoviária na Rodovia BR-230/PA, sob a jurisdição da Unidade Local de Altamira',
        trecho: 'Fim travessia Rio Xingú - Entr BR-158/PA-415\nPNV Inicial: 230BPA1480 - FIM TRAVESSIA RIO XINGÚ - INÍCIO DA PONTE SOBRE O CANAL DE FUGA DA\nPNV Final: 230BPA1485 - FINAL DA PONTE SOBRE O CANAL DE FUGA DA UHE BELO MONTE - ENTR BR-15\n\n' +
          'Fim travessia urbana de Altamira - Entr BR-163(A) (Rurópolis)\nPNV Inicial: 230BPA1500 - FIM TRAVESSIA URBANA DE ALTAMIRA - BRASIL NOVO\nPNV Final: 230BPA1580 - PLACAS - ENTR BR-163(A) (RURÓPOLIS)\n\n' +
          'Entr BR-158/230/PA-415(p/Vitória do Xingú) - Entr BR-230-Fim travessia\nPNV Inicial: 230UPA1005 - ENTR BR-158/230/PA-415(P/VIÓRIA DO XINGU) - ENTR BR-230 - FIM TRAVE\nPNV Final: 230UPA1005 - ENTR BR-158/230/PA-415(P/VIÓRIA DO XINGU) - ENTR BR-230 - FIM TRAVE\n\n' +
          'Entr. BR-422 (Novo Repartimento) - Início travessia Rio Xingú (Belo Monte)\nPNV Inicial: 230BPA1400 - ENTR BR-422 (NOVO REPARTIMENTO) - RIO ARATAÚ\nPNV Final: 230BPA1460 - ENTR PA-167(A)/258 (P/ SENADOR JOSÉ PORFÍRIO) - INÍCIO TRAVESSIA RI\nMunicípio(s): RUROPOLIS, PLACAS, ANAPU, MEDICILANDIA, URUARA, NOVO REPARTIMENTO, VITORIA' },
      'ct-558': { interv: P01_PAV, rodovias: P01_BR, trecho: 'PNV Inicial: 230BPA1400 - ENTR BR-422 (NOVO REPARTIMENTO) - RIO ARATAÚ\nPNV Final: 230BPA1400 - ENTR BR-422 (NOVO REPARTIMENTO) - RIO ARATAÚ\nMunicípio(s): NOVO REPARTIMENTO, PACAJA' },
      'ct-310': { interv: P01_PAV, rodovias: P01_DIV, trecho: 'PNV Inicial: 230BPA1410 - INÍCIO TRECHO PAVIMENTADO - RIO PACAJÁ (PACAJÁ)\nPNV Final: 230BPA1410 - INÍCIO TRECHO PAVIMENTADO - RIO PACAJÁ (PACAJÁ)\nMunicípio(s): ALTAMIRA' },
      'ct-419': { interv: P01_PAV, rodovias: P01_DIV, trecho: 'PNV Inicial: 230BPA1405 - RIO ARATAÚ - INÍCIO TRECHO PAVIMENTADO\nPNV Final: 230BPA1460 - ENTR PA-167(A)/258 (P/ SENADOR JOSÉ PORFÍRIO) - INÍCIO TRAVESSIA RI\nMunicípio(s): ANAPU, PACAJA' },
      'ct-264': { interv: P01_PAV, rodovias: P01_DIV, trecho: 'PNV Inicial: 230BPA1480 - FIM TRAVESSIA RIO XINGÚ - INÍCIO DA PONTE SOBRE O CANAL DE FUGA DA\nPNV Final: 230BPA1500 - FIM TRAVESSIA URBANA DE ALTAMIRA - BRASIL NOVO\nMunicípio(s): ALTAMIRA' },
      'ct-731': { interv: 'CONSERVAÇÃO DE RODOVIA IMPLANTADA', rodovias: P01_DIV, trecho: 'PNV Inicial: 230UPA1005 - ENTR BR-158/230/PA-415(P/VIÓRIA DO XINGU) - ENTR BR-230 - FIM TRAVE\nPNV Final: 230BPA1220 - INÍCIO PAVIMENTAÇÃO - FIM DA PAVIMENTAÇÃO\nMunicípio(s): ALTAMIRA' },
      'ct-665': { interv: P01_PAV, rodovias: P01_DIV, trecho: 'PNV Inicial: 230BPA1500 - FIM TRAVESSIA URBANA DE ALTAMIRA - BRASIL NOVO\nPNV Final: 230BPA1525 - MEDICILÂNDIA - FIM DA PAVIMENTAÇÃO\nMunicípio(s): ALTAMIRA' },
      'ct-437': { interv: P01_PAV, rodovias: 'BR- 230/PA  Entroncamento Divisa TO/PA - Divisa PA/AM', trecho: 'PNV Inicial: 230BPA1530 - FIM DA PAVIMENTAÇÃO - ENTR PA-370\nPNV Final: 230BPA1550 - URUARÁ - PLACAS\nMunicípio(s): MEDICILANDIA, URUARA' },
      'ct-438': { interv: P01_PAV, rodovias: P01_BR, trecho: 'Entroncamento Divisa TO/PA - Divisa PA/AM\nPNV Inicial: 230BPA1550 - URUARÁ - PLACAS\nPNV Final: 230BPA1580 - PLACAS - ENTR BR-163(A) (RURÓPOLIS)\nMunicípio(s): RUROPOLIS, PLACAS, URUARA' },
      'ct-709': { interv: 'SINALIZAÇÃO RODOVIÁRIA\n(MANUTENÇÃO)', tipoM: 'MANUTENÇÃO (PATO DE SINALIZAÇÃO)', rodovias: 'ENTR BR-422 (NOVO REPARTIMENTO) - RIO ARATAÚ  / PLACAS - ENTR BR-163(A) (RURÓPOLIS)',
        trecho: '230BPA1400 - ENTR BR-422 (NOVO REPARTIMENTO) - RIO ARATAÚ\n230BPA1580 - PLACAS - ENTR BR-163(A) (RURÓPOLIS)\nMunicípio(s): ANAPU, MEDICILANDIA, NOVO REPARTIMENTO, VITORIA DO XINGU, BRASIL NOVO, PACAJÁ' }
    };
    var AZ01 = '#2F5597';
    // altura de uma célula com várias linhas (o "Trecho" do 393 tem 14): cada linha quebra pela largura da célula
    function alt01(t, larg) { var n = 0; String(t || '').split('\n').forEach(function (l) { n += Math.max(1, Math.ceil(l.length * 6.6 / Math.max(20, larg - 10))); }); return n * 14 + 8; }
    function dataBase01(v) { var m = /^(\d{1,2})\/(\d{4})$/.exec(String(v || '').trim()); return m ? MESES[Number(m[1]) - 1].slice(0, 3) + '/' + m[2].slice(2) : String(v || ''); }
    function ext01(c) {
      if (P01_TXT[c.id] && P01_TXT[c.id].ext) return P01_TXT[c.id].ext;
      var a = c.kmIniContrato != null ? c.kmIniContrato : c.kmIni, b = c.kmFimContrato != null ? c.kmFimContrato : c.kmFim;
      return typeof c.extensaoContrato === 'number' ? c.extensaoContrato : a != null && b != null ? Math.round(Math.abs(b - a) * 100) / 100 : null;
    }
    // Tabela "Informações administrativas" (Tabela 3 do 393; 12, 15, 18… das construtoras): processo e mês, dados da supervisora,
    // dados da executora, prazos (os confirmados no site, com os aditivos), valores (PI vigente e o reajuste somado até a medição) e a última medição
    // v367: 437/438 sem serviço de OAE no mês: a frase é do site (a escolha "Houve serviço de OAE no mês?" manda no texto)
    var OAE_NEG = /n[ãa]o\s+(foi\s+executad|houve|executou|teve|ocorreu)/i;
    function oaeNao(cid, iso) { var c = ctX(cid); return 'No mês de ' + mesNome(iso) + ', o contrato Nº ' + (c ? numCt(c) : cid.replace('ct-', '')) + ' não executou serviço de reabilitação de OAE.'; }
    function relModAdm(c, iso, r, ls) {
      var s93 = ctX('ct-393') || {}, sup = c.id === 'ct-393', T = P01_TXT[c.id] || {}, sc = (r && r.base && r.base.siac) || {}, fx = sc.ficha || {}, p = pvParam(c, r);
      var w = [153, 119, 103, 183, 102, 151], L = [], az = function (t) { L.push({ h: 34, cels: [{ c: 0, cs: 6, t: t, fill: AZ01, cor: '#FFFFFF' }] }); };
      var lb = function (t, col, o) { var x = { c: col, t: t, b: 1 }; if (o) for (var q in o) x[q] = o[q]; return x; };
      var ult = ls.length ? ls[ls.length - 1] : null, vig = prazo(c, 'vig') || fx.termino_vigencia || '', iniV = val(c, 'iniVig') || dBr(prazo(c, 'ini') || p.ini);
      az('Informações Administrativas');
      L.push({ h: 46, cels: [lb('Processo N°', 0), { c: 1, cs: 2, t: val(c, 'processo') || sc.processo_base || '' }, lb('Mês do Relatório', 3), { c: 4, cs: 2, t: mesNome(iso, true) }] });
      az('Dados da Supervisora');
      L.push({ h: 46, cels: [lb('Contrato', 0), { c: 1, t: numCt(s93) || '02 00393/2022' }, lb('Empresa', 2), { c: 3, t: 'CONSÓRCIO\nMAGNA/ENECON' }, lb('Data de início', 4), { c: 5, t: dBr(prazo(s93, 'ini')) || '16/08/2022' }] });
      L.push({ h: alt01(P01_TXT['ct-393'].objeto, 658), cels: [lb('Objeto', 0), { c: 1, cs: 5, t: P01_TXT['ct-393'].objeto }] });
      if (!sup) {
        az('Dados da Executora');
        L.push({ h: 60, cels: [lb('Contrato', 0), { c: 1, t: numCt(c) }, lb('Intervenção', 2), { c: 3, t: T.interv || '' }, lb('Empresa', 4), { c: 5, t: emp(c).split(' (')[0] }] });
      }
      L.push({ h: 30, cels: [lb('Início Vigência', 0), lb('Término Vigência', 1, { cs: 2 }), lb('Início Serviços', 3), lb('Término Serviços', 4, { cs: 2 })] });
      L.push({ h: 18, cels: [lb(iniV, 0), lb(dBr(String(vig).slice(0, 10)), 1, { cs: 2 }), lb(dBr(String(p.ini || '').slice(0, 10)), 3), lb(dBr(String(p.fim || '').slice(0, 10)), 4, { cs: 2 })] });
      L.push({ h: alt01(T.rodovias, 658), cels: [lb('Rodovias', 0), { c: 1, cs: 5, t: T.rodovias || '', al: 'l' }] });
      L.push({ h: alt01(T.trecho, 658), cels: [lb('Trecho', 0), { c: 1, cs: 5, t: T.trecho || '', al: 'l' }] });
      var ex = ext01(c);
      L.push({ h: 18, cels: [lb('Extensão', 0), { c: 1, cs: 5, t: ex != null ? km(ex) + ' Km' : '', al: 'l' }] });
      L.push({ h: 18, cels: [lb('Fiscal do Contrato', 0), { c: 1, cs: 5, t: String(val(c, 'fiscal') || '').split('/')[0].trim().toUpperCase(), al: 'l' }] });
      var pi = p.pi, rj = ult ? ult.acR : 0;
      L.push({ h: 18, cels: [lb('Data Base', 0), lb('Valor PI+Aditivo', 1, { cs: 2 }), lb('Valor Reajuste', 3), lb('(PI+R)', 4, { cs: 2 })] });
      L.push({ h: 22, cels: [{ c: 0, t: dataBase01(val(c, 'dataBase')) }, { c: 1, cs: 2, t: rs(pi) }, { c: 3, t: rs(rj), cor: rj < 0 ? '#FF0000' : null }, { c: 4, cs: 2, t: pi != null ? rs(r2(pi + rj)) : '' }] });
      L.push({ h: 24, cels: [lb('Última Medição', 0, { rs: 2 }), lb('Número', 1), lb('Mês/Ano', 2, { cs: 2 }), lb('Medição Valor (PI+ R)', 4, { cs: 2 })] });
      L.push({ h: 22, cels: [{ c: 1, t: ult ? String(ult.n) : '' }, { c: 2, cs: 2, t: ult ? mesNome(ult.ref + '-01', true) : '' }, { c: 4, cs: 2, t: ult ? rs(ult.t) : '' }] });
      return montaMod(w, L, 'Calibri');
    }
    // Tabela "Situação do empenho": todas as notas do contrato como na consulta de empenhos do SIAC (UG, número, valor, ajustes, consumido, saldo)
    // e o total. Só sai com a lista inteira (siac.empenho.linhas): as notas com saldo, que o site guardava antes, não bastam.
    function relModEmp(c, r) {
      var e = r && r.base && r.base.siac && r.base.siac.empenho, li = e && Array.isArray(e.linhas) ? e.linhas : null;
      if (!li || !li.length) return null;
      var w = [110, 150, 130, 120, 130, 100], L = [], hd = { b: 1 };
      L.push({ h: 22, cels: [{ c: 0, cs: 6, t: pvTit(c), b: 1, fill: '#ADAAAA' }] });
      L.push({ h: 20, cels: [{ c: 0, cs: 6, t: 'ACOMPANHAMENTO EMPENHO CONTRATUAL', b: 1, fill: '#D9D9D9' }] });
      L.push({ h: 20, cels: ['Unidade Gestora', 'Número do Documento', 'Valor do Empenho', 'Valor Ajustes', 'Valor Consumido', 'Saldo'].map(function (t, k) { return { c: k, t: t, b: hd.b }; }) });
      var s = { v: 0, a: 0, c: 0, s: 0 };
      li.forEach(function (x) {
        s.v += Number(x.valor) || 0; s.a += Number(x.ajustes) || 0; s.c += Number(x.consumido) || 0; s.s += Number(x.saldo) || 0;
        L.push({ h: 20, cels: [String(x.ug || '393003'), String(x.ne || ''), rs(Number(x.valor) || 0), rs(Number(x.ajustes) || 0), rs(Number(x.consumido) || 0), rs(Number(x.saldo) || 0)].map(function (t, k) { return { c: k, t: t, al: k > 1 ? 'r' : null }; }) });
      });
      var tot = function (k, v) { return { c: k, t: rs(r2(v)), b: 1, al: 'r', fill: '#D9D9D9' }; };
      L.push({ h: 20, cels: [{ c: 0, cs: 2, t: 'TOTAL', b: 1, fill: '#D9D9D9' }, tot(2, s.v), tot(3, s.a), tot(4, s.c), tot(5, s.s)] });
      return montaMod(w, L, 'Calibri');
    }
    // quadros de equipe e de equipamentos (Quadros 1 e 2 da supervisora; 3, 4… das construtoras): título, marcas (DNIT; na supervisora também
    // Magna e Enecon) e a lista numerada
    var quadroSemMarca = false;   // v366 (Neon): nos relatórios do zero a linha das marcas sai (no Word ela ficava vazia e roubava o cabeçalho repetido)
    function relModQuadro(tit, sup, cols, w, rows, fillCab) {
      var L = [{ h: 34, cels: [{ c: 0, cs: 4, t: tit, b: !fillCab }] }];
      if (quadroSemMarca) { L.push({ h: 30, cels: cols.map(function (t, k) { return { c: k, t: t, b: 1, fill: '#E7E6E6' }; }) }); return montaMod(w, L.concat(rows.map(function (r, i) { return { h: 21, cels: [String(i + 1)].concat(r).map(function (t, k) { return { c: k, t: String(t == null ? '' : t) }; }) }; })), 'Calibri'); }
      L.push({ h: 62, cels: sup ? [{ c: 0, cs: 2, t: '', img: 'dnit', ia: 'l' }, { c: 2, cs: 2, t: '', img: 'mge', ia: 'r' }] : [{ c: 0, cs: 4, t: '', img: 'dnit', ia: 'l' }] });
      L.push({ h: 30, cels: cols.map(function (t, k) { return { c: k, t: t, b: !fillCab, fill: fillCab ? '#E7E6E6' : null }; }) });
      var lin = rows.map(function (r, i) { return { h: 21, cels: [String(i + 1)].concat(r).map(function (t, k) { return { c: k, t: String(t == null ? '' : t) }; }) }; });
      var mod = montaMod(w, L.concat(lin), 'Calibri');
      // lista longa (665: 58 pessoas) em partes iguais de até 42 linhas, uma por página (até 44 cabe numa); as seguintes repetem o cabeçalho das colunas
      if (lin.length > 44) { var P = Math.ceil(lin.length / Math.ceil(lin.length / 42)); mod.partes = []; for (var k = 0; k < lin.length; k += P) mod.partes.push({ m: montaMod(w, (k ? [L[2]] : L).concat(lin.slice(k, k + P)), 'Calibri') }); }
      return mod;
    }
    function frente01(t) { var s = String(t || '').trim().toUpperCase(); return s || 'CAMPO'; }
    function relModEqSup(e) {
      var pc = e.pessoas.filter(function (p) { return p.campo; });
      return relModQuadro('QUADRO RESUMO DA EQUIPE SUPERVISORA', 1, ['N', 'NOME', 'FRENTE DE SERVIÇO', 'FUNÇÃO'], [52, 330, 230, 248],
        pc.map(function (p) { return [String(p.nome || '').toUpperCase(), frente01(p.local), String(p.funcao || '').toUpperCase()]; }));
    }
    function relModEqqSup(e) {
      return relModQuadro('QUADRO RESUMO DE EQUIPAMENTOS DA SUPERVISORA', 1, ['N°', 'ALUGUEL DE  EQUIPAMENTOS', 'FRENTE DE SERVIÇO', 'QUANTIDADE'], [60, 330, 230, 200],
        e.equip.map(function (x) {
          var nm = String(x.nome || ''), esc0 = /escrit[óo]rio|notebook|impressora/i.test(nm);
          return [nm.replace(/\s*\((escrit[óo]rio|campo)\)\s*/i, ' ').trim().toUpperCase(), esc0 ? 'ESCRITÓRIO' : 'CAMPO', x.qtd != null ? String(x.qtd) : ''];
        }), 1);
    }
    function relModEqC(c, q) {
      return relModQuadro('QUADRO RESUMO DA EQUIPE CONSTRUTORA CT ' + numCt(c), 0, ['N', 'NOME', 'FRENTE DE SERVIÇO', 'FUNÇÃO'], [40, 316, 186, 240],
        (q.pessoas || []).map(function (p) { return [String(p.nome || '').toUpperCase(), frente01(p.frente), String(p.funcao || '').toUpperCase()]; }));
    }
    function relModEqqC(c, q) {
      return relModQuadro('QUADRO RESUMO DE EQUIPAMENTOS DA CONSTRUTORA', 0, ['N°', 'ALUGUEL DE  EQUIPAMENTOS', 'FRENTE DE SERVIÇO', 'QUANTIDADE'], [62, 320, 320, 245],
        (q.equip || []).map(function (x) { return [String(x.nome || ''), frente01(x.frente), x.qtd != null ? String(x.qtd) : '']; }), 1);
    }
    // Tabela 2 · "Lista mestra de contratos supervisionados": os 9 contratos dos capítulos, das fichas e dos prazos confirmados do site
    // v352 (Sol): os 14 da 46ª listam 13 contratos (os 9 do 01, o 061, os emergenciais 314 e 315 e o 424), com o tipo de cada um
    var P14_CTS = P01_CTS.concat(['ct-061', 'ct-314', 'ct-315', 'ct-424']), TIPO_M = { 'ct-061': 'PONTO LOCALIZADO', 'ct-314': 'EMERGÊNCIA', 'ct-315': 'EMERGÊNCIA', 'ct-424': 'MANUTENÇÃO (PROARTE)' };
    function relModMestra(iso, ids) {
      var w = [50, 193, 50, 58, 67, 94, 188, 178, 78, 75, 74, 102, 109], cz = '#D9D9D9', L = [];
      var H = function (t, col, o) { var x = { c: col, t: t, b: 1 }; if (o) for (var q in o) x[q] = o[q]; return x; };
      L.push({ h: 34, cels: [{ c: 0, cs: 13, t: 'LISTA MESTRA DE CONTRATOS SUPERVISIONADOS', b: 1, fill: '#7F7F7F', cor: '#FFFFFF' }] });
      L.push({ h: 56, cels: [{ c: 0, cs: 4, t: '', img: 'mge', ia: 'l' }, { c: 4, cs: 9, t: 'CONTRATO 02 00393/2022', b: 1 }] });
      L.push({ h: 20, cels: [H('BR', 0, { rs: 2 }), H('TIPO DE CONTRATO', 1, { rs: 2 }), H('SEGMENTO', 2, { cs: 3 }), H('Nº CONTRATO', 5, { rs: 2 }), H('CONTRATADA', 6, { rs: 2 }), H('FISCAL', 7, { rs: 2 }),
        H('PRAZO\n(DURAÇÃO)', 8, { rs: 2 }), H('DATAS', 9, { cs: 2 }), H('RESP. TÉCNICO', 11, { rs: 2 }), H('OBSERVAÇÕES', 12, { rs: 2 })] });
      L.push({ h: 20, cels: [H('INICIAL', 2), H('FINAL', 3), H('EXTENSÃO', 4), H('INÍCIO', 9), H('TÉRMINO', 10)] });
      L.push({ h: 14, cels: [{ c: 0, cs: 13, t: '', fill: '#000000' }] });
      (ids || supCts(iso)).map(ctX).filter(Boolean).forEach(function (c) {
        var a = c.kmIniContrato != null ? c.kmIniContrato : c.kmIni, b = c.kmFimContrato != null ? c.kmFimContrato : c.kmFim, ini = prazo(c, 'ini'), fim = prazo(c, 'exec');
        var tx = [String(c.executora || '').split(' (')[0].toUpperCase(), String(val(c, 'fiscal') || '').toUpperCase(), String(val(c, 'resp') || '').toUpperCase()];
        var hh = Math.max(40, alt01(tx[0], 188), alt01(tx[1], 178), alt01(tx[2], 102));
        L.push({ h: hh, cels: ['BR-230', (P01_TXT[c.id] && P01_TXT[c.id].tipoM) || TIPO_M[c.id] || 'MANUTENÇÃO (PATO)', km(a), km(b), a != null && b != null ? km(Math.round(Math.abs(b - a) * 100) / 100) : '', numCt(c), tx[0], tx[1],
          dias(ini, fim), dBr(ini), dBr(fim), tx[2], !fim || fim.slice(0, 7) >= iso.slice(0, 7) ? 'EM ANDAMENTO' : 'CONCLUÍDO'].map(function (t, k) { return { c: k, t: t }; }) });
      });
      return montaMod(w, L, 'Calibri');
    }
    function relModDiagrama(c, l) {
      var s1 = l.filter(function (x) { return x[0] === l[0][0]; }), w = [], k, L = [];
      for (k = 0; k < 15; k++) w.push(40);
      L.push({ h: 24, cels: [{ c: 0, cs: 15, t: 'DIAGRAMA · ' + numCt(c) + ' · ' + emp(c), b: 1, fill: '#D9D9D9' }] });
      for (k = 0; k < s1.length; k += 15) L.push({ h: 20, cels: s1.slice(k, k + 15).map(function (x, j) { var cl = icmClasse(x[4]); return { c: j, t: km(icmLo(x)).replace(/,00$/, ''), fill: COR_CL[cl[1]], cor: cl[1] === 'p' || cl[1] === 'b' ? '#FFFFFF' : '#000000' }; }) });
      L.push({ cels: [{ c: 0, cs: 15, t: 'Legenda: azul bom (ICMNP < 30) · amarelo regular (30 a 50) · marrom ruim (50 a 70) · vermelho péssimo (70 ou mais). Cada quadro é um km, pelo km inicial.', al: 'l' }] });
      return { m: montaMod(w, L, 'Calibri'), cm: 16, nome: 'Diagrama' };
    }
    function relModResumo(c, rs) {
      var L = [{ h: 36, cels: [{ c: 0, cs: 3, t: 'RESUMO ICM BR230/PA CONTRATO ' + numCt(c) + '\n' + emp(c), b: 1, fill: '#A6A6A6' }] },
        { cels: [{ c: 0, t: 'Conceito', b: 1, fill: '#D9D9D9' }, { c: 1, t: 'Percentual (%)', b: 1, fill: '#D9D9D9' }, { c: 2, t: 'Extensão (km)', b: 1, fill: '#D9D9D9' }] }];
      [['b', 'Bom'], ['r', 'Regular'], ['u', 'Ruim'], ['p', 'Péssimo']].forEach(function (x) { L.push({ cels: [{ c: 0, t: x[1], b: 1, al: 'l' }, { c: 1, t: pc2(rs.pc[x[0]]) + '%' }, { c: 2, t: km(rs.km[x[0]]) }] }); });
      L.push({ cels: [{ c: 0, t: 'Extensão Vistoriada', b: 1, al: 'l' }, { c: 1, t: '100,00%', b: 1 }, { c: 2, t: km(rs.tot), b: 1 }] });
      return { m: montaMod([150, 120, 120], L, 'Calibri'), cm: 11, nome: 'Resumo' };
    }
    function relGraficos(c, iso) {
      var l = icmLinhasCt(iso, c), rs = icmRes(l), W = 760, H = 300, cl = [['b', 'Bom'], ['r', 'Regular'], ['u', 'Ruim'], ['p', 'Péssimo']];
      var ang = -Math.PI / 2, cx = 140, cy = 150, R = 100, pz = '';
      cl.forEach(function (x) {
        var f = rs.pc[x[0]] / 100; if (f <= 0) return;
        if (f >= 0.9999) { pz += '<circle cx="' + cx + '" cy="' + cy + '" r="' + R + '" fill="' + COR_CL[x[0]] + '"/>'; return; }
        var a2 = ang + f * 2 * Math.PI, g = f > 0.5 ? 1 : 0;
        pz += '<path d="M' + cx + ',' + cy + ' L' + (cx + R * Math.cos(ang)).toFixed(1) + ',' + (cy + R * Math.sin(ang)).toFixed(1) + ' A' + R + ',' + R + ' 0 ' + g + ' 1 ' + (cx + R * Math.cos(a2)).toFixed(1) + ',' + (cy + R * Math.sin(a2)).toFixed(1) + ' Z" fill="' + COR_CL[x[0]] + '" stroke="#fff" stroke-width="1.5"/>';
        if (f > 0.04) { var am = (ang + a2) / 2; pz += '<text x="' + (cx + R * 0.62 * Math.cos(am)).toFixed(1) + '" y="' + (cy + R * 0.62 * Math.sin(am) + 4).toFixed(1) + '" text-anchor="middle" font-size="12" font-weight="700" fill="' + (x[0] === 'r' ? '#000' : '#fff') + '">' + pc2(f * 100) + '%</text>'; }
        ang = a2;
      });
      var meses = (icmLista || []).filter(function (x) { return x.tipo === 'npav' && String(x.mes).slice(0, 10) <= iso; }).map(function (x) { return String(x.mes).slice(0, 10); }).sort().slice(-10);
      var bx = 320, bw = 420, bh = 200, by = 40, n = Math.max(1, meses.length), lb = bw / n, bars = '', invalidos = [];
      meses.forEach(function (m, i) {
        var lm = icmLinhasCt(m, c); if (!lm) return;
        // v356 (Sol): mês guardado com linha inválida não entra no comparativo (a barra sai vazia, com o aviso)
        // v357 (Sol): mês sem linha deste contrato é "sem levantamento" (não barra); só linha ruim é "inválido"
        if (!lm.length) { bars += '<text x="' + (bx + i * lb + lb / 2).toFixed(1) + '" y="' + (by + bh + 16) + '" text-anchor="middle" font-size="11" fill="#333">' + esc(mesNome(m, true)) + '</text><text x="' + (bx + i * lb + lb / 2).toFixed(1) + '" y="' + (by + bh - 6) + '" text-anchor="middle" font-size="10" fill="#555">sem lev.</text>'; return; }
        if (lm.some(icmLinhaRuim) || !(icmRes(lm).tot > 0)) { invalidos.push(m); bars += '<text x="' + (bx + i * lb + lb / 2).toFixed(1) + '" y="' + (by + bh + 16) + '" text-anchor="middle" font-size="11" fill="#333">' + esc(mesNome(m, true)) + '</text><text x="' + (bx + i * lb + lb / 2).toFixed(1) + '" y="' + (by + bh - 6) + '" text-anchor="middle" font-size="10" fill="#C00000">inválido</text>'; return; }
        var r2 = icmRes(lm), y = by + bh;
        cl.forEach(function (x) { var hh = bh * r2.pc[x[0]] / 100; if (hh <= 0) return; y -= hh; bars += '<rect x="' + (bx + i * lb + lb * 0.18).toFixed(1) + '" y="' + y.toFixed(1) + '" width="' + (lb * 0.64).toFixed(1) + '" height="' + hh.toFixed(1) + '" fill="' + COR_CL[x[0]] + '"/>'; });
        bars += '<text x="' + (bx + i * lb + lb / 2).toFixed(1) + '" y="' + (by + bh + 16) + '" text-anchor="middle" font-size="11" fill="#333">' + esc(mesNome(m, true)) + '</text>';
      });
      var leg = cl.map(function (x, i) { return '<rect x="' + (40 + i * 90) + '" y="' + (H - 22) + '" width="12" height="12" fill="' + COR_CL[x[0]] + '"/><text x="' + (56 + i * 90) + '" y="' + (H - 12) + '" font-size="12" fill="#333">' + x[1] + '</text>'; }).join('');
      var svg = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + W + ' ' + H + '" width="' + W + '" height="' + H + '" font-family="Calibri, Arial, sans-serif"><rect width="' + W + '" height="' + H + '" fill="#fff"/>' +
        '<text x="' + cx + '" y="24" text-anchor="middle" font-size="14" font-weight="700" fill="#000">ICMNP · ' + esc(numCt(c)) + ' · ' + esc(mesNome(iso, true)) + '</text>' + pz +
        '<text x="' + (bx + bw / 2) + '" y="24" text-anchor="middle" font-size="14" font-weight="700" fill="#000">Comparativo mês a mês (% da extensão)</text>' +
        '<line x1="' + bx + '" x2="' + (bx + bw) + '" y1="' + (by + bh) + '" y2="' + (by + bh) + '" stroke="#999"/>' + bars + leg + '</svg>';
      return { svg: svg, cm: 16, nome: 'Gráficos', faltam: meses.filter(function (m) { return !icmLinhasCt(m, c); }), invalidos: invalidos };
    }
    // ---------------- v350 (etapa 7 + 13): Produtos 14C, 14D e 14E montados do zero, na ordem dos capítulos do PDF da 46ª (o 14E do 314),
    // com o visual dos outros produtos: desde a v351 a moldura (capa, rosto, cabeçalho, estilos e termo) também é escrita pelo site (sup-docx.js), sem o Word do 08B do mês anterior ou do 14 que o site
    // montou (até a v350 vinham de lá). O miolo também é escrito pelo site. Serviços, resumo e avanço físico vêm do SIAC (relatórios A e C de
    // cada medição, med_base.dados.siac.servicos): a medição usada é a última do SIAC que começou até o fim do mês do relatório.
    var P14 = {
      '14C': { ct: 'ct-061', cod: '14C', tit: 'Produto 14C - Supervisão e Apoio à Fiscalização de Obras de Contenções' },
      '14D': { ct: 'ct-267', cod: '14D', tit: 'Produto 14D - Supervisão e Apoio à Fiscalização de Obras Geotécnicas' },
      '14E-314': { ct: 'ct-314', cod: '14E', tit: 'Produto 14E - Supervisão e Apoio à Fiscalização de Obras de Pontos Críticos e/ou Pontos Localizados e/ou de Emergência' },
      '14E-385': { ct: 'ct-385', cod: '14E', tit: 'Produto 14E - Supervisão e Apoio à Fiscalização de Obras de Pontos Críticos e/ou Pontos Localizados e/ou de Emergência' }
    };
    // ---------------- v446 (22/12/2026, canvas "Produtos 14 por contrato"): até a 46ª são sempre os quatro de cima; da 47ª em diante quem monta a
    // Nossa medição escolhe o contrato de cada produto no mês. A escolha fica em dados.p14x = { '14C': [['ct-267', 1]], '14D': [], '14E': [['ct-314', 1],
    // ['ct-315', 0]], l: { '14E': 123 } (item do Boletim), ok: 1 (nenhum neste mês) } e manda nos relatórios, no Boletim, na memória e no Pacote.
    // Os relatórios que já existiam ficam com o nome de antes (14C = 061, 14D = 267): os PDFs e os anexos guardados continuam valendo.
    var P14_K = ['14C', '14D', '14E'], P14_CAND = ['ct-061', 'ct-267', 'ct-314', 'ct-315', 'ct-385'], P14_TIT = { '14C': 'Contenções', '14D': 'Geotecnia', '14E': 'Pontos críticos' };
    var P14_FIXO = { '14C': [['ct-061', 0]], '14D': [['ct-267', 0]], '14E': [['ct-314', 0], ['ct-385', 0]] };
    function p14Id(k, cid) { return k === '14C' && cid === 'ct-061' || k === '14D' && cid === 'ct-267' ? k : k + '-' + cid.replace('ct-', ''); }
    P14_K.forEach(function (k) {
      var tK = P14[k === '14E' ? '14E-314' : k].tit;
      P14_CAND.forEach(function (cid) { var id = p14Id(k, cid); if (!P14[id]) P14[id] = { ct: cid, cod: k, tit: tK }; REL_CTS[id] = [cid]; REL_TIT[id] = P14_TIT[k] + ' (' + cid.replace('ct-', '') + ')'; });
    });
    function p14Limpa(x) {   // só passa o que tem o formato da escolha (vem do banco ou de uma cópia guardada no aparelho)
      if (!x || typeof x !== 'object' || Array.isArray(x)) return null;
      var o = {}, us = {}, tem = false;
      P14_K.forEach(function (k) {
        o[k] = [];
        (Array.isArray(x[k]) ? x[k] : []).forEach(function (y) {   // um contrato entra num produto só
          if (!Array.isArray(y) || P14_CAND.indexOf(y[0]) < 0 || us[y[0]] || typeof y[1] !== 'number' || !isFinite(y[1]) || y[1] < 0 || y[1] >= 1000) return;
          us[y[0]] = 1; tem = true; o[k].push([y[0], p15(y[1])]);
        });
        var l = x.l && typeof x.l === 'object' ? x.l[k] : null; if (typeof l === 'number' && l > 0 && l < 100000 && Math.floor(l) === l) { o.l = o.l || {}; o.l[k] = l; }
      });
      if (!tem) { if (x.ok !== 1) return null; o.ok = 1; }
      return o;
    }
    function p14Sig(x) { x = p14Limpa(x); return x ? JSON.stringify([P14_K.map(function (k) { return x[k].slice().sort(function (a, b) { return a[0] < b[0] ? -1 : 1; }); }), x.l || 0, x.ok || 0]) : ''; }
    function p14N(iso) { if (iso || mesSel) return mesMed(iso || mesSel); var rf = relRef(); return rf ? rf.n : null; }
    // os contratos dos 14 na medição n: 'fixo' (até a 46ª), 'ok' (escolhidos, ou nenhum no mês), 'decidir' ou 'lendo'
    function p14De(n) {
      var vz = { '14C': [], '14D': [], '14E': [] }, d = null, m = null;
      if (n == null) return { st: 'lendo', v: vz };
      if (n <= 46) return { st: 'fixo', v: P14_FIXO };
      if (msR && msR.n === n) d = msR.dados;
      else { if (!msD) return { st: 'lendo', v: vz }; m = (msD.meds || []).filter(function (x) { return x.n === n; })[0] || null; d = m && m.dados; }
      var v = p14Limpa(d && d.p14x);
      return v ? { st: 'ok', v: v } : m && m.estado === 'fechada' ? { st: 'fixo', v: P14_FIXO } : { st: 'decidir', v: vz };   // fechada antes da v446: os quatro de sempre
    }
    function p14IdsDe(p, cid) { var o = []; P14_K.forEach(function (k) { p.v[k].forEach(function (y) { if (!cid || y[0] === cid) o.push(p14Id(k, y[0])); }); }); return o; }
    function p14Ids() { var rf = relRef(); return p14IdsDe(p14De(rf ? rf.n : null)); }
    function rels4(n) {   // os relatórios da medição n (sem n, a do seletor)
      if (n === undefined) { var rf = relRef(); n = rf ? rf.n : null; }
      return RELS.concat(p14IdsDe(p14De(n)).map(function (id) { return [P14[id].cod, REL_TIT[id], 3, id]; }));
    }
    function p14Cod(cid, iso) {   // o Produto 14 do contrato no mês ('' = nenhum)
      if (P14_CAND.indexOf(cid) < 0) return '';
      var p = p14De(p14N(iso)); if (p.st === 'fixo') return TEC_CTS[cid] || '';
      return P14_K.filter(function (k) { return p.v[k].some(function (y) { return y[0] === cid; }); })[0] || '';
    }
    function p14Opc(cid, iso) { return cid === 'ct-424' || (cid === 'ct-315' && p14De(p14N(iso)).st === 'fixo'); }   // a equipe que dá para lançar, mas não falta (o 424; até a 46ª, o 315)
    // texto fixo da 46ª (1.1, igual nos quatro relatórios)
    var P14_APRES = ['O trecho da rodovia BR-230 entre Novo Repartimento e Rurópolis, no sudoeste do Pará, é fundamental para o escoamento da produção agropecuária regional. A área é grande produtora de cacau, grãos e pecuária bovina, com intenso fluxo de caminhões escoando esses produtos. Os municípios diretamente atendidos incluem Novo Repartimento, Pacajá, Anapu, Altamira, Brasil Novo, Medicilândia, Uruará, Placas e Rurópolis, segundo o IBGE somando mais de 400 mil habitantes, que correspondem por 86% do cacau paraense. Indiretamente, comunidades rurais e cidades vizinhas também se beneficiarão com a melhoria da mobilidade, fortalecendo a economia local e o intercâmbio de serviços.',
      'Em síntese, os serviços de manutenção da rodovia trarão mais segurança e fluidez ao tráfego. Isso aumentará a competitividade dos produtos regionais e melhorará o acesso da população a serviços públicos essenciais, promovendo o desenvolvimento socioeconômico e a qualidade de vida na região.'];
    // v376 (melhoria 5): os dados da ART da supervisão na ficha do 393 (preenchidos uma vez em ART e certidões); P14_ART fica para a ART antiga
    var ART_CAMPOS = [['artForma', 'FORMA DE REGISTRO'], ['artData', 'DATA REGISTRO'], ['artPart', 'PARTICIPAÇÃO TÉCNICA'], ['artProf', 'PROFISSIONAL'], ['artFormacao', 'FORMAÇÃO'], ['artEsp', 'SERVIÇO/ESPECIALIDADE'], ['artCrea', 'CREA Nº'], ['artRnp', 'RNP']];
    function artLinhas(s393, art) {
      if (!s393) return null;
      var ls = ART_CAMPOS.map(function (x) { return [x[1], String(val(s393, x[0]) || '').trim()]; });
      if (ls.some(function (x) { return !x[1]; }) || String(val(s393, 'artDadosNum') || '') !== art) return null;   // (Neon, 2ª) os dados valem só para a ART em que foram preenchidos
      return [['ART', art]].concat(ls);
    }
    // 11.1 Dados da ART da supervisão, como na 46ª (a ficha do 393 guarda só o número)
    var P14_ART = { 'PA20220872407': [['ART', 'PA20220872407'], ['FORMA DE REGISTRO', 'Aditivo de Prazo'], ['DATA REGISTRO', '26/12/2022'], ['PARTICIPAÇÃO TÉCNICA', 'ART de corresponsabilidade'],
      ['PROFISSIONAL', 'Bruno Cavalcante Marques'], ['FORMAÇÃO', 'Engenheiro Civil'], ['SERVIÇO/ESPECIALIDADE', 'Supervisão de Construção e Elaboração de Projetos'], ['CREA Nº', '1517352533PA'], ['RNP', '1517352533']] };
    function q14(v) { return v == null || !isFinite(v) ? '' : Number(v).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 3 }); }
    function p14(v) { return v == null || !isFinite(v) ? '' : (Math.round(v * 10000) / 100).toFixed(2).replace('.', ',') + '%'; }
    function relModKv(linhas, cab) {
      var L = [];
      if (cab) L.push({ h: 20, cels: [{ c: 0, t: cab[0], b: 1, al: 'l', fill: '#D9D9D9' }, { c: 1, t: cab[1], b: 1, al: 'l', fill: '#D9D9D9' }] });
      linhas.forEach(function (x) { var v = x[1] == null ? '' : String(x[1]).trim(); L.push({ cels: [{ c: 0, t: x[0], b: 1, al: 'l' }, { c: 1, t: v || 'a preencher', al: 'l', cor: v ? null : '#C00000' }] }); });
      return montaMod([230, 430], L, 'Times New Roman');
    }
    function relModLista(cols, w, rows) {
      var L = [{ h: 22, cels: cols.map(function (t, k) { return { c: k, t: t, b: 1, fill: '#D9D9D9' }; }) }];
      rows.forEach(function (r, i) { L.push({ cels: [String(i + 1)].concat(r).map(function (t, k) { return { c: k, t: String(t == null ? '' : t), al: k ? 'l' : null }; }) }); });
      return montaMod(w, L, 'Times New Roman');
    }
    function servEsc14(it) { var q = it[4], pu = it[6], v = it[5]; return pu && q && Math.abs(q * pu / 100 - v) < Math.abs(q * pu - v) ? 0.01 : 1; }
    // a situação de cada serviço até a medição n (como "Andamento por serviço", medicoes.js)
    function serv14(sv, n) {
      var ns = Object.keys(sv.med).map(Number).sort(function (a, b) { return a - b; });
      var r = sv.itens.map(function (it, i) { return { i: i, it: it, qc: it[4], ql: 0, qa: 0, qant: 0, vl: 0, va: 0 }; });
      ns.forEach(function (k) {
        if (k > n) return;
        (sv.med[k].l || []).forEach(function (x) {
          var o = r[x[0]]; if (!o) return;
          o.va += x[2] || 0; o.qa = x[5] != null ? x[5] : o.qa + (x[1] || 0);
          if (k === n) { o.ql = x[1] || 0; o.vl = x[2] || 0; }
        });
      });
      (sv.med[n] && sv.med[n].qc || []).forEach(function (x) { if (r[x[0]]) r[x[0]].qc = x[1]; });
      r.forEach(function (o) { o.qant = o.qa - o.ql; var pu = o.it[6] || 0; o.vc = o.qc !== o.it[4] ? o.qc * pu * servEsc14(o.it) : o.it[5]; o.pct = o.qc ? o.qa / o.qc : null; });
      return r;
    }
    function med14(sv, iso) {
      var fim = mesSoma(iso, 1), n = null;
      Object.keys(sv.med).map(Number).sort(function (a, b) { return a - b; }).forEach(function (k) { var ini = String(sv.med[k].ini || ''); if (ini && ini < fim) n = k; });
      return n;
    }
    function grupoCurto(g) { return String(g || '').replace(/^\d+,\d+\s*-\s*/, '').trim(); }
    // o SIAC às vezes cola no nome do serviço a nota de quem mexeu ("com reflexo na planilha de serviços. por FULANA em 20/10/2026 às 03:17"): sai
    function descServ(t) { return String(t || '').replace(/\s*com reflexo na planilha de servi[çc]os\.?[\s\S]*$/i, '').trim(); }
    function rel14(prod, iso) {
      var cf = P14[prod], c = ctX(cf.ct), s393 = ctX('ct-393');
      if (!c) return [];
      var bl = [], corpo = [], cd = { blocos: {} }, k3 = n3(c), e = eqDoMes(iso), mN = mesNome(iso, true);   // v376: o retrato da equipe do mês, quando guardado
      pvCarrega(c.id); pvCarrega('ct-393');
      var r = pvDados[c.id], r393 = pvDados['ct-393'], lendo = !r && !pvErr[c.id] || !r393 && !pvErr['ct-393'];
      var B = function (k, nome, st, det, x) { var o = { k: k, nome: nome, st: st, det: det }; if (x) for (var q in x) o[q] = x[q]; bl.push(o); return o; };
      var H1 = function (t) { corpo.push({ t: 'h1', x: t }); }, H2 = function (t) { corpo.push({ t: 'h2', x: t }); }, P = function (t, o) { var x = { t: 'p', x: t }; if (o) for (var q in o) x[q] = o[q]; corpo.push(x); };
      var TAB = function (leg, m, cab) { corpo.push({ t: 'leg', x: leg }); corpo.push({ t: 'tab', m: m, cab: cab || 0 }); };
      var ANX = function (nome, ct, det) { corpo.push({ t: 'anexo', nome: nome, ct: ct, det: det }); B('anx-' + nome, nome, 'anexo', det || 'entra no PDF final (aba Arquivos)'); };
      var MAO = function (t) { corpo.push({ t: 'mao', x: t }); };
      // 1. Apresentação
      H1('APRESENTAÇÃO'); H2('INFORMAÇÕES GERAIS SOBRE PONTOS CRÍTICOS E ATUAÇÃO DA SUPERVISORA');
      P14_APRES.forEach(function (t) { P(t); });
      B('apres', 'Informações gerais', 'auto', 'texto fixo, o mesmo dos quatro relatórios da 46ª', { txt: P14_APRES.join('\n\n') });
      H2('DADOS DO CONTRATO DA SUPERVISORA');
      var p393 = r393 ? pvParam(s393, r393) : null, fx393 = (r393 && r393.base && r393.base.siac && r393.base.siac.ficha) || {};
      var ls393 = r393 ? relLs(r393, p393, iso) : [];
      var kv1 = [['Empresa executora do contrato', 'CONSÓRCIO MAGNA/ENECON'], ['Nº do contrato', s393 ? numCt(s393) : '02 00393/2022'], ['Nº do Edital', val(s393, 'edital')], ['Processo SEI base', val(s393, 'processo')],
        ['Tipo de Intervenção', 'SUPERVISÃO'], ['Rodovia', 'BR-230/PA'], ['Objeto do Contrato', P01_TXT['ct-393'].objeto], ['Extensão total (km)', km(P01_TXT['ct-393'].ext)],
        ['Valor global (PI vigente)', fx393.pi_vigente != null ? dinheiro(Number(fx393.pi_vigente)) : ''], ['Valor medido até o mês (PI + reajuste)', ls393.length ? dinheiro(ls393[ls393.length - 1].acT) + ' (até a ' + ls393[ls393.length - 1].n + 'ª medição)' : ''],
        ['Fiscais', val(s393, 'fiscal')], ['Responsáveis Técnicos', val(s393, 'artResp') || val(s393, 'resp') || 'BRUNO CAVALCANTE MARQUES'], ['Anotação de Responsabilidade Técnica (ART)', val(s393, 'art') || 'PA20220872407'],
        ['Data de início dos serviços', dBr(p393 && p393.ini)], ['Data de término dos serviços', dBr(p393 && p393.fim)], ['Vigência', (val(s393, 'iniVig') || '') + (fx393.termino_vigencia ? ' a ' + dBr(fx393.termino_vigencia) : '')],
        ['Ordem de serviços', val(s393, 'os') || '12148934']];   // v375 (Neon, melhoria 1): a mesma OS do anexo (SEI 12148934) quando a ficha não tem
      var m1 = relModKv(kv1), f1 = kv1.filter(function (x) { return !String(x[1] || '').trim(); }).map(function (x) { return x[0]; });
      TAB('Dados do contrato da supervisora', m1);
      B('sup', 'Dados do contrato da supervisora', r393 ? (f1.length ? 'mao' : 'auto') : pvErr['ct-393'] ? 'mao' : 'igual', !r393 ? (pvErr['ct-393'] ? 'não deu para ler o SIAC do 393' : 'lendo o SIAC do 393…') : 'ficha do 393 e SIAC' + (f1.length ? ' · sem: ' + f1.join(', ') + ' (sai "a preencher" em vermelho)' : ''), { m: m1, lendo: !r393 && !pvErr['ct-393'], naoLeu: !r393 && !!pvErr['ct-393'] });
      H2('RELAÇÃO DE CONTRATOS DE OBRAS SUPERVISIONADOS');
      var p14M = supCts(iso).concat(['ct-061', 'ct-314', 'ct-315', 'ct-424'].filter(function (id) { var cc = ctX(id); return !(cc && ctSaiu(cc, iso)); })).filter(function (id, i, a) { return a.indexOf(id) === i; });   // (Neon, 6ª)
      var idsM = p14M.indexOf(c.id) < 0 ? p14M.concat([c.id]) : p14M, semM = idsM.filter(function (id) { return !ctX(id); });
      var mm = relModMestra(iso, idsM); TAB('Lista mestra dos contratos supervisionados', mm);
      if (semM.length) MAO('na lista mestra, os contratos ' + semM.map(function (id) { return id.replace('ct-', ''); }).join(', ') + ' (não estão no cadastro do site)');
      B('mestra', 'Lista mestra', semM.length ? 'mao' : 'auto', (idsM.length - semM.length) + ' contratos (a lista dos 14 da 46ª e o deste produto)' + (semM.length ? ' · fora do cadastro: ' + semM.join(', ') : ''), { m: mm });
      // 2. Mobilização da supervisora
      H1('MOBILIZAÇÃO DA SUPERVISORA'); H2('ORDEM DE SERVIÇO');
      ANX('Ordem de serviço da supervisora', '393', 'OS da supervisão (SEI ' + (val(s393, 'os') || '12148934') + '): entra no PDF final');
      H2('EQUIPE MOBILIZADA DA SUPERVISORA');
      var eq = e.pessoas.filter(function (p) { return prodsDe(e, p.id).indexOf(cf.cod) >= 0; });
      if (eq.length) { var me = relModLista(['N', 'NOME', 'FUNÇÃO'], [40, 360, 260], eq.map(function (p) { return [String(p.nome || '').toUpperCase(), String(p.funcao || '').toUpperCase()]; })); TAB('Equipe mobilizada da supervisora', me, 1); B('eqs', 'Equipe da supervisora', 'auto', eq.length + ' pessoas com DIP no Produto ' + cf.cod + ' (Equipe da supervisora)', { m: me }); }
      else { MAO('equipe da supervisora no Produto ' + cf.cod); B('eqs', 'Equipe da supervisora', 'mao', 'ninguém com DIP no Produto ' + cf.cod + ' na Equipe da supervisora: marque o ' + cf.cod + ' nas pessoas em Equipe e DIPs (coordenação e escritório também podem) e guarde o retrato em Supervisão no mês'); }
      H2('EQUIPAMENTOS MOBILIZADOS DA SUPERVISORA');
      if (e.equip.length) { var mq = relModLista(['Nº', 'DESCRIÇÃO DO EQUIPAMENTO', 'QTD'], [40, 520, 100], e.equip.map(function (x) { return [String(x.nome || '').toUpperCase(), x.qtd != null ? String(x.qtd) : '']; })); TAB('Equipamentos mobilizados da supervisora', mq, 1); B('eqq', 'Equipamentos da supervisora', 'auto', e.equip.length + ' itens da Equipe da supervisora (confira se todos servem a este produto)', { m: mq }); }
      else { MAO('equipamentos da supervisora'); B('eqq', 'Equipamentos da supervisora', 'mao', 'sem equipamentos na Equipe da supervisora'); }
      // 3. Resumo e mobilização
      H1('RESUMO E MOBILIZAÇÃO'); H2('RESUMO SOBRE O CONTRATO');
      var tec = relParte(c.id, iso, 'tec');
      if (tec && ((tec.paras || []).length || (tec.pontos || []).length)) {
        (tec.paras || []).forEach(function (t) { P(t); });
        if ((tec.pontos || []).length) { P('Descrição dos pontos críticos', { b: 1, sem: 1 }); tec.pontos.forEach(function (x) { corpo.push({ t: 'pb', x: x.tit || '' }); if (x.txt) P(x.txt); }); }
        B('tec', 'Texto técnico (resumo e pontos)', tec.conf ? 'auto' : 'copia', (tec.paras || []).length + ' parágrafos e ' + (tec.pontos || []).length + ' pontos · Construtoras no mês' + (tec.conf ? '' : ', copiado do mês anterior, falta conferir'),
          { txt: (tec.paras || []).join('\n\n') + ((tec.pontos || []).length ? '\n\n' + tec.pontos.map(function (x) { return x.tit + '\n' + (x.txt || ''); }).join('\n\n') : '') });
      } else { MAO('texto técnico de ' + mesNome(iso, true) + ' (resumo e pontos críticos, em Construtoras no mês)'); B('tec', 'Texto técnico (resumo e pontos)', 'falta', 'sem o texto técnico de ' + mesNome(iso, true) + ' em Construtoras no mês'); }
      H2('DADOS DO CONTRATO DA CONSTRUTORA');
      var fx = (r && r.base && r.base.siac && r.base.siac.ficha) || {};
      var kv2 = [['Empresa executora do contrato', String(c.executora || '').split(' (')[0].toUpperCase()], ['Nº do Contrato', numCt(c)], ['Tipo de contrato', 'OBRA DE ENGENHARIA'], ['Objeto do Contrato', c.objeto || ''],
        ['Nº do edital', val(c, 'edital')], ['Processo SEI base', val(c, 'processo')], ['SNV inicial', val(c, 'snvIni')], ['SNV final', val(c, 'snvFim')], ['Início dos serviços', dBr(prazo(c, 'ini'))],
        ['Prev. inicial do término dos serviços', val(c, 'prevTerm')], ['Ordem de serviços', val(c, 'os')], ['Término dos serviços', dBr(prazo(c, 'exec') || fx.termino_execucao)], ['Início da vigência', val(c, 'iniVig')],
        ['Término da vigência', dBr(prazo(c, 'vig') || fx.termino_vigencia)], ['Pontos críticos', val(c, 'pontos')], ['Fiscais', val(c, 'fiscal')], ['Responsável técnico', val(c, 'resp')],
        ['Anotação de Responsabilidade Técnica – ART', val(c, 'art')], ['Valor do contrato (inicial)', fx.pi_inicial != null ? dinheiro(Number(fx.pi_inicial)) : ''], ['Valor do contrato (vigente)', fx.pi_vigente != null ? dinheiro(Number(fx.pi_vigente)) : '']];
      var m2 = relModKv(kv2), f2 = kv2.filter(function (x) { return !String(x[1] || '').trim(); }).map(function (x) { return x[0]; });
      TAB('Dados do contrato ' + numCt(c), m2);
      B('ct', 'Dados do contrato da construtora', f2.length ? 'mao' : 'auto', 'ficha, prazos e SIAC' + (f2.length ? ' · sem: ' + f2.join(', ') + ' (sai "a preencher" em vermelho)' : ''), { m: m2, lendo: !r && !pvErr[c.id], naoLeu: !r && !!pvErr[c.id] });
      H2('MOBILIZAÇÃO DE EQUIPE DO CONTRATO');
      var q = relParte(c.id, iso, 'equipe'), cp = q && !q.conf;
      if (q && (q.pessoas || []).length) { var m3 = relModLista(['N', 'NOME', 'FUNÇÃO'], [40, 360, 260], q.pessoas.map(function (p) { return [String(p.nome || '').toUpperCase(), String(p.funcao || '').toUpperCase()]; })); TAB('Equipe da construtora ' + numCt(c), m3, 1); B('eqc', 'Equipe da construtora', cp ? 'copia' : 'auto', q.pessoas.length + ' pessoas · Construtoras no mês' + (cp ? ', copiadas do mês anterior, falta conferir' : ''), { m: m3 }); }
      else { MAO('equipe da construtora'); B('eqc', 'Equipe da construtora', 'mao', 'sem a equipe de ' + mesNome(iso, true) + ' em Construtoras no mês: fica para preencher no Word'); }
      H2('MOBILIZAÇÃO DE EQUIPAMENTOS DO CONTRATO');
      if (q && (q.equip || []).length) { var m4 = relModLista(['Nº', 'EQUIPAMENTO', 'QTD'], [40, 520, 100], q.equip.map(function (x) { return [String(x.nome || '').toUpperCase(), x.qtd != null ? String(x.qtd) : '']; })); TAB('Equipamentos da construtora ' + numCt(c), m4, 1); B('eqqc', 'Equipamentos da construtora', cp ? 'copia' : 'auto', q.equip.length + ' itens', { m: m4 }); }
      else { MAO('equipamentos da construtora'); B('eqqc', 'Equipamentos da construtora', 'mao', 'sem equipamentos lançados: fica para preencher no Word'); }
      // v375 (Neon, melhoria 1): 3.5 Instalações do canteiro, como nos enviados (14D p16, 14E-385 p14): o texto já era guardado em Construtoras no mês
      H2('INSTALAÇÕES');
      var instT = q && String(q.inst || '').trim();
      if (instT) { instT.split(/\n{2,}|\n/).forEach(function (t) { if (t.trim()) P(t.trim()); }); B('inst', 'Instalações do canteiro', cp ? 'copia' : 'auto', 'texto de Construtoras no mês' + (cp ? ' (copiado do mês anterior: conferir)' : ''), { txt: instT }); }
      else { MAO('instalações do canteiro da construtora'); B('inst', 'Instalações do canteiro', 'mao', 'sem o texto das instalações em Construtoras no mês: fica para preencher no Word'); }
      // 4 e 5. Mapa e ocorrências
      H1('MAPA DE SITUAÇÃO'); H2('MAPA DE LOCALIZAÇÃO – SITUAÇÃO');
      corpo.push({ t: 'mapa', ct: k3 }); corpo.push({ t: 'leg', tipo: 'Figura', x: 'Mapa de localização – contrato nº ' + numCt(c) });
      B('mapa', 'Mapa de localização', 'auto', 'desenhado pelo site, no padrão dos mapas de situação (SNV 202607A)');
      H1('OCORRÊNCIA DE PROJETOS'); H2('DIAGRAMA DE LOCALIZAÇÃO DE OCORRÊNCIAS DE PROJETO');
      ANX('Croqui dos pontos (diagrama de ocorrências)', k3, 'croqui da equipe: entra no PDF final');
      // 6. Serviços executados (SIAC)
      H1('SERVIÇOS EXECUTADOS'); H2('RESUMO DOS SERVIÇOS EXECUTADOS');
      var sv = r && r.base && r.base.siac && r.base.siac.servicos, n = sv && sv.itens && sv.med ? med14(sv, iso) : null, rs = n ? serv14(sv, n) : null, md = n ? sv.med[n] : null, vc = 0, va = 0;
      if (rs) {
        rs.forEach(function (o) { vc += o.vc || 0; va += o.va || 0; });
        var per = md.ini && md.fim ? dBr(md.ini) + ' a ' + dBr(md.fim) : '';
        // v352 (Sol): a medição do SIAC usada pode ser de outro mês (as construtoras entregam com atraso): aí a coluna diz "na Nª medição", não "no mês"
        var doMes = String(md.ini || '').slice(0, 7) === iso.slice(0, 7) || String(md.fim || '').slice(0, 7) === iso.slice(0, 7), rotNo = doMes ? 'No mês' : 'Na ' + n + 'ª medição';
        var fxc = (r.base.siac.ficha) || {}, piF = Number(fxc.pi_vigente) || 0, cobre = !piF || Math.abs(vc - piF) <= Math.max(1, piF * 0.005);
        P('Execução financeira do contrato', { b: 1, sem: 1 });
        if (!cobre) MAO('conferir os serviços do SIAC: a soma lida (' + dinheiro(vc) + ') não bate com o PI vigente da ficha (' + dinheiro(piF) + '); os percentuais abaixo valem só para os serviços lidos');
        P('Valor base do contrato: ' + dinheiro(Math.round(vc * 100) / 100), { sem: 1 });
        P('Acum. até o mês / conclusão: ' + p14(vc ? va / vc : 0), { sem: 1 });
        P('A executar: ' + p14(vc ? 1 - va / vc : 0), { sem: 1 });
        P('Medição usada: ' + n + 'ª' + (per ? ' (' + per + ')' : '') + ', a última do SIAC até ' + mesNome(iso) + '.', { sem: 1 });
        var mov = rs.filter(function (o) { return o.ql; }), gs = [];
        mov.forEach(function (o) { if (gs.indexOf(o.it[1]) < 0) gs.push(o.it[1]); });
        P('Resumo de atividades', { b: 1, sem: 1 });
        if (!gs.length) P('Sem serviços medidos na ' + n + 'ª medição.', { sem: 1 });
        gs.forEach(function (g, i) { P(grupoCurto(sv.grupos[g]) + (i === gs.length - 1 ? '.' : ';'), { sem: 1 }); });
        if (gs.length) {
          P('Versão detalhada das atividades realizadas', { b: 1, sem: 1 });
          gs.forEach(function (g) {
            corpo.push({ t: 'pb', x: grupoCurto(sv.grupos[g]) });
            mov.filter(function (o) { return o.it[1] === g; }).forEach(function (o) {
              var un = o.it[3] || '';
              corpo.push({ t: 'pb', x: descServ(o.it[2]).toUpperCase() });
              P('Previsto: 100% - (' + q14(o.qc) + ' ' + un + ')', { sem: 1 });
              P(rotNo + ': ' + p14(o.qc ? o.ql / o.qc : 0) + ' - (' + q14(o.ql) + ' ' + un + ')', { sem: 1 });
              P('Acum. até o mês: ' + p14(o.pct || 0) + ' - (' + q14(o.qa) + ' ' + un + ')', { sem: 1 });
            });
          });
        }
        B('res61', 'Resumo dos serviços executados', cobre ? 'auto' : 'copia', n + 'ª medição do SIAC' + (per ? ' (' + per + ')' : '') + ' · ' + mov.length + ' serviços medidos · ' + p14(vc ? va / vc : 0) + ' acumulado' +
          (cobre ? '' : ' · ATENÇÃO: a soma dos serviços lidos do SIAC (' + dinheiro(vc) + ') não bate com o PI vigente da ficha (' + dinheiro(piF) + '): leia de novo os serviços do SIAC antes de enviar'));
      } else {
        MAO('resumo dos serviços executados (sem medição do SIAC até ' + mesNome(iso) + ')');
        B('res61', 'Resumo dos serviços executados', lendo ? 'igual' : 'mao', lendo ? 'lendo o SIAC…' : !sv ? 'sem os serviços do SIAC deste contrato' : 'nenhuma medição do SIAC começou até ' + mesNome(iso), { lendo: lendo });
      }
      H2('CRONOGRAMA FÍSICO');
      ANX('Cronograma físico da construtora', k3);
      H2('SERVIÇOS EXECUTADOS NO MÊS E ACUMULADO');
      if (rs) {
        // v352 (Sol): como o formulário enviado na 46ª: cada serviço em % (previsto 100), com o cabeçalho do DNIT
        var w6 = [330, 50, 90, 90, 80, 90], L6 = [], pc = function (q, qc) { return qc ? pc2(q / qc * 100) : '0,00'; }, kmP = String(val(c, 'pontos') || '').trim();
        var dMed = md.fim ? dBr(mesSoma(md.fim.slice(0, 7) + '-01', 1)) : '';
        L6.push({ h: 22, cels: [{ c: 0, cs: 4, t: 'SUPERINTENDÊNCIA REGIONAL - DNIT PA/AP', b: 1 }, { c: 4, cs: 2, t: 'SERVIÇOS EXECUTADOS NO MÊS E ACUMULADO', b: 1, fill: '#BFBFBF' }] });
        L6.push({ cels: [{ c: 0, cs: 3, t: 'Unidade Local: (Altamira)\nRodovia: BR-230/PA\nTrecho: Divisa TO/PA - Divisa PA/AM', al: 'l' }, { c: 3, cs: 3, t: 'Empresa: ' + String(c.executora || '').split(' (')[0].toUpperCase() + '\nCONTRATO: ' + numCt(c) + '\nINÍCIO DOS SERVIÇOS: ' + dBr(prazo(c, 'ini')), al: 'l' }] });
        if (kmP) L6.push({ cels: [{ c: 0, cs: 6, t: kmP, al: 'l' }] });
        L6.push({ cels: [{ c: 0, cs: 3, t: 'Serviços executados entre ' + (md.ini ? dBr(md.ini) + ' e ' + dBr(md.fim) : '') + ' (' + n + 'ª medição do SIAC)', b: 1 }, { c: 3, cs: 3, t: 'Data da medição: ' + dMed, b: 1 }] });
        L6.push({ h: 30, cels: ['SERVIÇOS', 'UNID', 'QUANTIDADE TOTAL PREVISTA', 'ACUM. ATÉ MÊS ANTERIOR', doMes ? 'NO MÊS' : 'NA ' + n + 'ª MEDIÇÃO', 'ACUM. ATÉ O MÊS'].map(function (t, j) { return { c: j, t: t, b: 1, fill: '#D9D9D9' }; }) });
        var g0 = -1;
        rs.forEach(function (o) {
          if (o.it[1] !== g0) { g0 = o.it[1]; L6.push({ cels: [{ c: 0, cs: 6, t: grupoCurto(sv.grupos[g0]), b: 1, fill: '#F2F2F2' }] }); }
          L6.push({ cels: [{ c: 0, t: descServ(o.it[2]), al: 'l' }, { c: 1, t: '%' }, { c: 2, t: '100' }, { c: 3, t: pc(o.qant, o.qc) }, { c: 4, t: pc(o.ql, o.qc) }, { c: 5, t: pc(o.qa, o.qc) }] });
        });
        var m6 = montaMod(w6, L6, 'Times New Roman'); TAB('Serviços executados no mês e acumulado – ' + numCt(c), m6, kmP ? 5 : 4);
        B('form63', 'Serviços no mês e acumulado', 'auto', rs.length + ' serviços (formulário DNIT, ' + n + 'ª medição do SIAC) · data da medição ' + dMed + ': 1º dia do mês seguinte ao período, como nos enviados (o processamento no SIAC vem depois e não entra aqui)', { m: m6 });
      } else { MAO('serviços executados no mês e acumulado'); B('form63', 'Serviços no mês e acumulado', lendo ? 'igual' : 'mao', lendo ? 'lendo o SIAC…' : 'sem medição do SIAC até ' + mesNome(iso), { lendo: lendo }); }
      // 7 e 8. Fotos e anexos
      H1('RELATÓRIO FOTOGRÁFICO'); ANX('Relatório fotográfico', k3);
      H1('ANEXOS');
      [['Ficha contratual referente à executora', 'Ficha contratual'], ['Ordem de serviço referente à executora', 'Ordem de serviço da executora'], ['Diário de obras referente à supervisora', 'Diário de obras da supervisora'],
        ['ART referente à executora', 'ART da executora'], ['Diário de obras referente à executora', 'Diário de obras da executora']].forEach(function (x) { H2(x[0].toUpperCase()); ANX(x[1], x[1] === 'Diário de obras da supervisora' ? '393' : k3); });
      // 9. Controle pluviométrico
      H1('CONTROLE PLUVIOMÉTRICO');
      // v352 (Sol): nos 14 da 46ª é o indicador pluviométrico da supervisão (mm por dia, um valor para todos os contratos), não o tempo do SIAC da construtora; o site não tem esse dado
      // v376 (melhoria 5): a chuva da supervisão lançada uma vez em Supervisão no mês vale para os quatro P14
      var chS = s3Dados(iso).chuvaSup, mmS = chS && Array.isArray(chS.mm) ? chS.mm : [], ndS = s3Dias(iso), lanS = mmS.filter(function (v) { return typeof v === 'number'; }).length;
      if (lanS === ndS) {
        var totS = 0, dcS = 0; mmS.forEach(function (v) { totS += v; if (v > 0) dcS++; });
        var mmF = function (v) { return typeof v === 'number' ? String(v).replace('.', ',') : ''; }, wC = [70], LC = [], ii;
        for (ii = 0; ii < 16; ii++) wC.push(36);
        LC.push({ h: 20, cels: [{ c: 0, cs: 17, t: 'INDICADOR PLUVIOMÉTRICO DA SUPERVISÃO – ' + MES_UP(iso), b: 1, fill: '#D9D9D9' }] });
        [[0, 16], [16, ndS]].forEach(function (fx) {
          var dl = [{ c: 0, t: 'Dia', b: 1, fill: '#F2F2F2' }], vl = [{ c: 0, t: 'mm', b: 1, fill: '#F2F2F2' }];
          for (ii = fx[0]; ii < fx[0] + 16; ii++) { dl.push({ c: ii - fx[0] + 1, t: ii < fx[1] ? String(ii + 1) : '', b: 1, fill: '#F2F2F2' }); vl.push({ c: ii - fx[0] + 1, t: ii < fx[1] ? mmF(mmS[ii]) : '' }); }
          LC.push({ cels: dl }); LC.push({ cels: vl });
        });
        LC.push({ cels: [{ c: 0, cs: 17, t: 'Precipitação total no mês: ' + String(Math.round(totS * 10) / 10).replace('.', ',') + ' mm · ' + dcS + (dcS === 1 ? ' dia com chuva' : ' dias com chuva'), b: 1, al: 'l' }] });
        var mC = montaMod(wC, LC, 'Times New Roman'); TAB('Indicador pluviométrico da supervisão – ' + mesNome(iso), mC, 1);
        B('chuva', 'Controle pluviométrico', 'auto', 'chuva da supervisão de ' + mesNome(iso, true) + ' (Supervisão no mês) · ' + String(Math.round(totS * 10) / 10).replace('.', ',') + ' mm', { m: mC });
      } else {
        MAO('indicador pluviométrico da supervisão de ' + mesNome(iso) + ' (precipitação total em mm, dia a dia, como na 46ª)');
        B('chuva', 'Controle pluviométrico', 'mao', (lanS ? lanS + ' de ' + ndS + ' dias lançados' : 'a chuva da supervisão de ' + mesNome(iso, true) + ' ainda não foi lançada') + ' em Supervisão no mês (vale para todos os P14)');
      }
      // 10. Avanço físico (etapa 13): o relatório de controle físico do SIAC, a partir dos serviços de cada medição
      H1('AVANÇO FÍSICO'); H2('Relatório de Avanço Físico');
      if (rs) {
        // v352 (Sol): as colunas do "Relatório de controle físico" do SIAC (quantidade e % líquidos da medição, quantidade e % acumulados), com zeros escritos
        var w10 = [52, 238, 40, 80, 92, 76, 52, 80, 56], L10 = [], q3 = function (v) { return Number(v || 0).toLocaleString('pt-BR', { minimumFractionDigits: 3, maximumFractionDigits: 3 }); };
        L10.push({ h: 22, cels: [{ c: 0, cs: 9, t: 'DNIT - SUPERINTENDÊNCIA REGIONAL DO DNIT NOS ESTADOS DO PARÁ · RELATÓRIO DE CONTROLE FÍSICO', b: 1, fill: '#BFBFBF' }] });
        L10.push({ cels: [{ c: 0, cs: 9, t: 'CONTRATO: ' + numCt(c) + ' - ' + String(c.executora || '').split(' (')[0].toUpperCase() + '\nPeríodo líquido: ' + (md.ini ? dBr(md.ini) + ' - ' + dBr(md.fim) : '') + '   ·   ' + n + 'ª medição ' + String(md.tipo || '').toLowerCase(), al: 'l' }] });
        L10.push({ h: 30, cels: ['Serviço', 'Descrição', 'Unidade', 'Quantidade Contratada', 'Valor Contratado', 'Quantidade Líquida', '% Líquido', 'Quantidade Acumulada', '% Acumulado'].map(function (t, j) { return { c: j, t: t, b: 1, fill: '#D9D9D9' }; }) });
        var g1 = -1;
        rs.forEach(function (o) {
          if (o.it[1] !== g1) { g1 = o.it[1]; L10.push({ cels: [{ c: 0, cs: 9, t: String(sv.grupos[g1] || ''), b: 1, fill: '#F2F2F2', al: 'l' }] }); }
          L10.push({ cels: [{ c: 0, t: String(o.it[0] || '') }, { c: 1, t: descServ(o.it[2]), al: 'l' }, { c: 2, t: o.it[3] || '' }, { c: 3, t: q3(o.qc), al: 'r' }, { c: 4, t: dinheiro(o.vc).replace('R$ ', ''), al: 'r' },
            { c: 5, t: q3(o.ql), al: 'r' }, { c: 6, t: pc2(o.qc ? o.ql / o.qc * 100 : 0), al: 'r' }, { c: 7, t: q3(o.qa), al: 'r' }, { c: 8, t: pc2(o.qc ? o.qa / o.qc * 100 : 0), al: 'r' }] });
        });
        L10.push({ cels: [{ c: 0, cs: 4, t: 'TOTAL', b: 1, al: 'l' }, { c: 4, t: dinheiro(vc).replace('R$ ', ''), b: 1, al: 'r' }, { c: 5, cs: 4, t: 'acumulado: ' + p14(vc ? va / vc : 0) + ' do valor', b: 1, al: 'r' }] });
        var m10 = montaMod(w10, L10, 'Times New Roman'); TAB('Relatório de controle físico – ' + numCt(c) + ' (SIAC, ' + n + 'ª medição)', m10, 3);
        B('avanco', 'Relatório de avanço físico', 'auto', 'controle físico do SIAC até a ' + n + 'ª medição (' + rs.length + ' serviços), desenhado pelo site', { m: m10 });
      } else { ANX('Relatório de avanço físico do SIAC', k3); }
      // 11. Quadro técnico
      H1('QUADRO TÉCNICO'); H2('DADOS DA ART');
      var art = val(s393, 'art') || 'PA20220872407', la = artLinhas(s393, art) || P14_ART[art];
      if (la) { var m11 = relModKv([['Responsáveis Técnicos', (val(s393, 'artResp') || 'Bruno Cavalcante Marques').toUpperCase()]].concat(la), ['Item', 'Informação']); TAB('Dados da ART da supervisão', m11, 1); B('art', 'Dados da ART', 'auto', 'ART ' + art + ' (dados da 46ª)', { m: m11 }); }
      else { MAO('dados da ART ' + art); B('art', 'Dados da ART', 'mao', 'faltam os dados da ART ' + art + ' (forma de registro, participação, profissional, CREA…): preencha uma vez em ART e certidões, no quadro da ART da supervisão'); }
      H2('ART'); ANX('ART da supervisão', '393');
      B('termo', 'Termo de encerramento', 'auto', 'escrito pelo site; o número de páginas é contado pelo Word');
      cd.corpo = corpo; cd.p14 = { cod: cf.cod, titulo: cf.tit, ctNum: numCt(c), ctEmp: String(c.executora || '').split(' (')[0].toUpperCase() };
      return [{ c: c, k3: k3, bl: bl, cd: cd }];
    }
    // os blocos de cada contrato, com a origem de cada um (o que a coluna da esquerda mostra e o que o Word recebe)
    // v439 (correção 3): a chuva que falta. A escolha fica no mês do contrato (sup_mes.dados.chuvaEsc = { esc: 'ant' | 'prox', mes, por, em })
    // e deixa de valer sozinha quando a chuva do mês chega.
    function chuvaUlt(cid, iso) { for (var k = 1; k <= 3; k++) { var m = mesSoma(iso, -k), c = relParte(cid, m, 'chuva'); if (c) return { iso: m, ch: c }; } return null; }
    function chuvaEscDe(cid, iso) { var x = relParte(cid, iso, 'chuvaEsc'); return x && (x.esc === 'prox' || (x.esc === 'ant' && x.mes && relParte(cid, x.mes, 'chuva'))) ? x : null; }
    function chuvaN(iso) { var a = artRef(); return a ? a.n + (Number(iso.slice(0, 4)) - Number(a.ref.slice(0, 4))) * 12 + Number(iso.slice(5, 7)) - Number(a.ref.slice(5, 7)) : 0; }
    function chuvaAntTxt(x, iso) { return 'Dados de ' + mesNome(x.mes) + '. Os de ' + mesNome(iso) + ' não estavam no SIAC em ' + dBr(String(x.em || '').slice(0, 10)) + '.'; }
    function chuvaProxTxt(x, iso) { return 'Os dados de pluviometria de ' + mesNome(iso) + ' não estavam no SIAC em ' + dBr(String(x.em || '').slice(0, 10)) + ' e serão apresentados no relatório da ' + ordinal(chuvaN(iso) + 1) + ' medição.'; }
    var chCola = '', chColaT = '', chTodos = false;   // chColaT: o que se digita na caixa, para não sumir num redesenho nem num erro
    // (Neon, v439) a chuva que ficou para este relatório é guardada no mês DESTE relatório (sup_mes.dados.chuvaAnt): o mês dela já pode estar entregue
    function chuvaAntDe(cid, iso) { var x = relParte(cid, iso, 'chuvaAnt'), iA = mesSoma(iso, -1); return x && x.mes === iA ? x : medEntregue(chuvaN(iA)) ? relParte(cid, iA, 'chuva') : null; }
    function chuvaColaCx(c, bt, colar, nm, ant) {
      return '<label class="sup-ms-lm">Cole a manhã, a tarde e a noite, uma linha para cada, do dia 1 ao fim do mês (B tempo bom, C chuva, I impraticável, - sem lançamento).<textarea data-ch-cola="' + esc(c.id) + '" rows="3" spellcheck="false">' + esc(chColaT) + '</textarea></label>' +
        '<div class="sup-ms-lb">' + bt(colar, chGrav ? 'Gravando…' : 'Guardar a chuva de ' + nm, 1) + '<label class="btn small sup-up">Usar o arquivo do SIAC<input type="file" accept=".xlsx" data-chuva-up="' + esc(c.id) + '"' + (ant ? ' data-ant="' + ant + '"' : '') + (chGrav ? ' disabled' : '') + '></label>' + bt('fecha', 'Cancelar') + '</div>';
    }
    function chuvaAntCx(c, iso) {
      if (!api.pode() || medEntregue(chuvaN(iso))) return '';
      var iA = mesSoma(iso, -1), nm = MESES[Number(iA.slice(5, 7)) - 1], tem = chuvaAntDe(c.id, iso), meu = relParte(c.id, iso, 'chuvaAnt');
      var bt = function (v, t, p) { return '<button type="button" class="btn small' + (p ? ' primary' : '') + '" data-s="ch-esc" data-c="' + esc(c.id) + '" data-v="' + v + '"' + (chGrav ? ' disabled' : '') + '>' + t + '</button>'; };
      if (tem) return meu && meu.mes === iA ? '<div class="sup-ms-lcx neu sup-ch-dec"><p><b>A chuva de ' + mesNome(iA) + ' entra neste relatório.</b> ' + esc(String(meu.arquivo || '')) + '</p><div class="sup-ms-lb">' + bt('tiraAnt', 'Tirar e pôr outra') + '</div></div>' : '';
      return '<div class="sup-ms-lcx sup-ch-dec"><p><b>A chuva de ' + mesNome(iA) + ' do CT ' + esc(relRot(c)) + ' ficou para este relatório.</b> Enquanto ela não chegar, sai uma marca amarela no Word.</p>' +
        (chCola === c.id + '|' + iA ? chuvaColaCx(c, bt, 'colarAnt', nm, iA) : '<div class="sup-ms-lb">' + bt('abreAnt', 'Colar a chuva de ' + nm, 1) + '</div>') + '</div>';
    }
    function chuvaDecide(c, iso, bs) {
      if (relParte(c.id, iso, 'chuva') || medEntregue(chuvaN(iso))) return '';
      var x = chuvaEscDe(c.id, iso), u = chuvaUlt(c.id, iso), m = mesNome(iso), nm = MESES[Number(iso.slice(5, 7)) - 1], pode = api.pode(), rot = relRot(c), px = ordinal(chuvaN(iso) + 1);
      var out = bs.filter(function (y) { return y.c.id !== c.id && y.bl.some(function (b) { return b.k === 'chuva' && b.dec && b.st === 'falta'; }); }).length;
      var bt = function (v, t, p, dis) { return '<button type="button" class="btn small' + (p ? ' primary' : '') + '" data-s="ch-esc" data-c="' + esc(c.id) + '" data-v="' + v + '"' + (dis || chGrav ? ' disabled' : '') + '>' + t + '</button>'; };
      if (x) return '<div class="sup-ms-lcx neu sup-ch-dec"><p><b>' + (x.esc === 'prox' ? 'A chuva de ' + m + ' fica para a ' + px + '.' : 'Entra a chuva de ' + mesNome(x.mes) + '.') + '</b> O relatório diz: “' + esc(x.esc === 'prox' ? chuvaProxTxt(x, iso) : chuvaAntTxt(x, iso)) + '”</p>' + (pode ? '<div class="sup-ms-lb">' + bt('nada', 'Mudar') + '</div>' : '') + '</div>';
      var h = '<div class="sup-ms-lcx sup-ch-dec"><p><b>A chuva de ' + m + ' do CT ' + esc(rot) + ' ainda não está no SIAC.</b> Enquanto ninguém decidir, este bloco conta como falta' + (u ? ' e a de ' + MESES[Number(u.iso.slice(5, 7)) - 1] + ' não entra' : '') + '.</p>';
      if (!pode) return h + '</div>';
      if (chCola === c.id + '|' + iso) return h + chuvaColaCx(c, bt, 'colar', nm) + '</div>';
      return h + '<div class="sup-ms-lb">' + bt('abre', 'Colar a chuva de ' + nm, 1) + (u ? bt('ant', 'Usar a de ' + MESES[Number(u.iso.slice(5, 7)) - 1] + ', com aviso') : '') + bt('prox', 'Deixar para a ' + px) + '</div>' +
        (out ? '<label class="sup-ch-td"><input type="checkbox" data-ch-todos' + (chTodos ? ' checked' : '') + '> Usar a mesma escolha nos outros ' + out + ' contratos sem a chuva de ' + nm + '</label>'.replace('nos outros 1 contratos', 'no outro contrato') : '') +
        (u ? '<p class="sup-nota">Com a de ' + MESES[Number(u.iso.slice(5, 7)) - 1] + ', o relatório diz: “' + esc(chuvaAntTxt({ mes: u.iso, em: hoje() }, iso)) + '”</p>' : '') + '</div>';
    }
    function chuvaLinhas(txt, iso) {   // as três linhas coladas (do Excel, do Word ou digitadas)
      var nd = new Date(Number(iso.slice(0, 4)), Number(iso.slice(5, 7)), 0).getDate(), l = String(txt || '').split(/\r?\n/).filter(function (x) { return x.trim(); }).map(function (x) { return x.replace(/^\s*(?:manh[ãa]|tarde|noite)(?=[\s:]|$) *:? *\t?/i, '').toUpperCase(); });   // (Neon, 4ª) o turno todo em branco, com o rótulo, continua sendo uma linha
      if (l.length !== 3) return { erro: 'cole três linhas: manhã, tarde e noite (vieram ' + l.length + ')' };
      var o = [], er = '';
      l.forEach(function (x, i) {
        var p = x.indexOf('\t') >= 0 ? x.replace(/\t+$/, '').split('\t') : x.replace(/[\s,;|]+/g, '').split(''), nome = ['manhã', 'tarde', 'noite'][i];
        p = p.map(function (v) { v = v.trim(); return v === '' || /^[-–·.]$/.test(v) ? '-' : v; });
        while (p.length < nd && x.indexOf('\t') >= 0) p.push('-');
        if (p.length !== nd) er = er || 'a linha da ' + nome + ' tem ' + p.length + ' dias, e o mês tem ' + nd;
        else if (p.some(function (v) { return !/^[BCI-]$/.test(v); })) er = er || 'a linha da ' + nome + ' tem letra que não é B, C, I ou -';
        while (p.length < 31) p.push('-');
        o.push(p.join(''));
      });
      if (!er && !o.join('').replace(/-/g, '')) er = 'não há nenhum dia lançado';
      return er ? { erro: er } : { m: o[0], t: o[1], n: o[2], fim: iso.slice(0, 8) + String(nd).padStart(2, '0') };
    }
    function chuvaEscolhe(cid, v) {
      var rf = relRef(); if (!rf || !mesRows || chGrav || !api.pode()) return;
      var iso = rf.iso, ab0 = msAbre;
      var deA = /Ant$/.test(v), isoC = deA ? mesSoma(iso, -1) : iso;   // o mês da chuva (o da gravação é sempre o do relatório)
      if (v === 'abre' || v === 'abreAnt' || v === 'fecha') { chCola = v === 'fecha' ? '' : cid + '|' + isoC; chColaT = ''; desenha('manter'); if (chCola) { var ta = f && f.querySelector('[data-ch-cola]'); if (ta) ta.focus(); } return; }
      if (mesR) { api.toast('Salve ou cancele a edição do mês da construtora antes.', 5000); return; }
      var alvo = [cid], lin = null;
      if (v === 'colar' || v === 'colarAnt') { var tx = f && f.querySelector('[data-ch-cola]'); if (tx) chColaT = tx.value; lin = chuvaLinhas(chColaT, isoC); if (lin.erro) { api.toast('Não deu: ' + lin.erro + '.', 7000); return; } }
      else if (chTodos && (v === 'ant' || v === 'prox')) relBlocos('02', iso).forEach(function (y) { if (y.c.id !== cid && y.bl.some(function (b) { return b.k === 'chuva' && b.dec && b.st === 'falta'; })) alvo.push(y.c.id); });
      chGrav = true; desenha('manter');
      var ok = 0, sem = [], er = [];
      alvo.reduce(function (p, id) {
        return p.then(function () {
          if (ab0 !== msAbre) return;
          var row = mesRow(id, iso), d = JSON.parse(JSON.stringify((row && row.dados) || {})), u = chuvaUlt(id, iso);
          if (v === 'ant' && !u) { sem.push(ctRot(id)); return; }
          if (v === 'nada') delete d.chuvaEsc;
          else if (v === 'tiraAnt') delete d.chuvaAnt;
          else if (v === 'colarAnt') d.chuvaAnt = { mes: isoC, ini: isoC, fim: lin.fim, m: lin.m, t: lin.t, n: lin.n, med: null, arquivo: 'colada por ' + api.nome() + ' em ' + dBr(hoje()), fonte: 'colada' };
          else if (v === 'colar') { d.chuva = { ini: iso, fim: lin.fim, m: lin.m, t: lin.t, n: lin.n, med: null, arquivo: 'colada por ' + api.nome() + ' em ' + dBr(hoje()), fonte: 'colada' }; delete d.chuvaEsc; }
          else { d.chuvaEsc = { esc: v, por: api.nome(), em: hoje() }; if (v === 'ant') d.chuvaEsc.mes = u.iso; }
          return mesGravarH(id, iso, d, row ? row.versao : 0).then(function (y) {
            if (ab0 !== msAbre || !mesRows) return;
            mesRows[id + '|' + iso] = { contrato: id, mes: iso, dados: d, versao: (y && y.versao) || (row ? row.versao + 1 : 1), por: api.nome(), em: new Date().toISOString() }; ok++;
          }, function (e) { er.push(ctRot(id) + ': ' + erroTxt(e)); });
        });
      }, Promise.resolve()).then(function () {
        if (ab0 !== msAbre) return; chGrav = false;   // (Neon) a trava é desta abertura da janela
        if (!er.length) { chCola = ''; chColaT = ''; chTodos = false; }
        var r = []; if (ok) r.push(lin ? 'chuva de ' + mesNome(isoC) + ' guardada' : v === 'tiraAnt' ? 'chuva de ' + mesNome(isoC) + ' tirada deste relatório' : v === 'nada' ? 'escolha desfeita' : ok === 1 ? 'escolha guardada' : 'escolha guardada em ' + ok + ' contratos');
        if (sem.length) r.push('sem chuva nos 3 meses antes: ' + sem.join(', ')); if (er.length) { r.push('não gravou: ' + er.join('; ')); mesCarrega(true); }
        api.toast(r.join(' · ').replace(/^./, function (x) { return x.toUpperCase(); }) + '.', er.length || sem.length ? 9000 : 4000); desenha('manter');
      });
    }
    function relBlocos(prod, iso) {
      relProdCur = prod;
      if (P14[prod]) { var o14 = rel14(prod, iso); (o14 || []).forEach(function (x) { var e14 = x.c && x.c.id ? evtDe(x.c.id, iso) : []; if (e14.length && x.bl) x.bl.push({ k: 'evt', nome: 'Eventos do mês', st: 'copia', det: e14.map(function (y) { return y.tipo + ': ' + y.txt; }).join('; ') + ' (citar no texto)' }); }); return o14; }   // v350; (Neon, 5ª) eventos do mês também nos P14
      var out = [];
      // v353 (Sol): o contrato esperado que não está no cadastro do site aparece como falta (antes sumia do relatório sem aviso)
      if (relZero(prod)) relCts(prod, iso).filter(function (id) { return !ctX(id); }).forEach(function (id) {   // v354: só nos escritos do zero (os do modelo seguem como antes)
        out.push({ c: { id: id, numero: id.replace('ct-', '') }, k3: id.replace('ct-', ''), falta: true, cd: { blocos: {} }, bl: [{ k: 'cad', nome: 'Contrato no site', st: 'falta', det: 'o contrato ' + id.replace('ct-', '') + ' não está no cadastro do site: o capítulo dele fica para preencher' }] });
      });
      relCts(prod, iso).map(ctX).filter(Boolean).forEach(function (c) {
        var bl = [], cd = { blocos: {} }, k3 = n3(c);
        bl.push({ k: 'mapa', nome: 'Mapa de localização', st: 'auto', det: 'desenhado pelo site, no padrão dos mapas de situação (SNV 202607A)' });
        var ev15 = evtDe(c.id, iso); if (ev15.length) bl.push({ k: 'evt', nome: 'Eventos do mês', st: 'copia', det: ev15.map(function (x) { return x.tipo + ': ' + x.txt; }).join('; ') + ' (citar no texto)' });   // v376 (melhoria 15)
        if (prod === '02') {
          var r = pvDados[c.id], p = r ? pvParam(c, r) : null, ls = r ? relLs(r, p, iso) : null;
          if (!r) { pvCarrega(c.id); bl.push({ k: 'fin', nome: 'Valores previstos e realizados', st: pvErr[c.id] ? 'falta' : 'igual', det: pvErr[c.id] ? 'não deu para ler as medições' : 'lendo as medições…', lendo: !pvErr[c.id], naoLeu: !!pvErr[c.id] }); }
          else if (!ls.length) bl.push({ k: 'fin', nome: 'Valores previstos e realizados', st: relZero(prod) ? 'mao' : 'falta', det: 'nenhuma medição do SIAC até ' + mesNome(iso, true) + (relCorteData() ? ' processada até ' + dBr(relCorteData()) : '') + (relZero(prod) ? ': o financeiro e a Curva S ficam para preencher no Word' : '') });
          else {
            cd.blocos.fin = { m: pvModFin(c, ls), nome: 'acompanhamento financeiro' };
            bl.push({ k: 'fin', nome: 'Valores previstos e realizados', st: 'auto', det: 'até a ' + ls[ls.length - 1].n + 'ª medição (SIAC)', m: cd.blocos.fin.m });
            cd.blocos.curva = { svg: pvCurva(c, p, ls), nome: 'Curva S' };
            bl.push({ k: 'curva', nome: 'Curva S', st: 'auto', det: 'previsto (PI ÷ prazo) e executado do SIAC', svg: cd.blocos.curva.svg });
          }
          var pi = prazo(c, 'ini'), pf = prazo(c, 'exec');
          if (pi && pf) { cd.prazos = { ini: dBr(pi), fim: dBr(pf), prazo: dias(pi, pf) + ' DIAS' }; bl.push({ k: 'prazos', nome: 'Prazos e tendências', st: 'auto', det: dBr(pi) + ' a ' + dBr(pf) + ' · ' + dias(pi, pf) + ' dias' }); }
          else bl.push({ k: 'prazos', nome: 'Prazos e tendências', st: relZero(prod) ? 'mao' : 'igual', det: 'sem início ou fim confirmado no cadastro' + (relZero(prod) ? ': fica para preencher no Word' : '') });
          var av = relParte(c.id, iso, 'aval');
          if (av) cd.blocos.aval = { m: relModAval(c, iso), nome: 'resumo das avaliações', cyMax: 7600000, copia: !av.conf };
          bl.push({ k: 'aval', nome: 'Resumo das avaliações', st: relEst(av), det: av ? (av.conf ? 'conferido' : 'copiado do mês anterior, falta conferir') : 'sem avaliação em ' + mesNome(iso, true), m: cd.blocos.aval && cd.blocos.aval.m });
          [['check', 'Check list geral'], ['dren', 'Check list de drenagem'], ['amb', 'Check list ambiental']].forEach(function (x) {
            var pp = relParte(c.id, iso, x[0]);
            if (pp) cd.blocos[x[0]] = { m: relModCk(c, iso, x[0]), nome: x[1].toLowerCase(), cyMax: 8100000, copia: !pp.conf };
            bl.push({ k: x[0], nome: x[1], st: relEst(pp), det: pp ? (pp.conf ? 'conferido' : 'copiado do mês anterior, falta conferir') : 'sem este check list em ' + mesNome(iso, true), m: cd.blocos[x[0]] && cd.blocos[x[0]].m });
          });
          var bd = relModBdp(c, iso), bn7 = bdpNaoDe(c, iso) || {}, bErr = bn7.ok === 'houve' && ['fd', 'veg', 'dren'].some(function (k) { return bdpFaixas(bn7[k]).indexOf('erro') >= 0; }), bOk = !bErr && (bn7.ok === 'todos' || (bn7.ok === 'houve' && bd && bd.nNao > 0));
          if (bd) { cd.blocos.bdp = bd; if (relZero(prod) && !bOk) cd.bdpPend = bErr ? 'erro' : bn7.ok === 'houve' ? 'houve' : 'def'; }
          bl.push(bd && relZero(prod) && !bOk ? { k: 'bdp', nome: 'Boletim de desempenho', st: 'mao', det: bErr ? 'há km escrito de um jeito que o site não entendeu na Avaliação do mês: sai com marca amarela' : bn7.ok === 'houve' ? 'marcado "houve km não atendido", mas nenhum km válido dentro do trecho na Avaliação do mês: sai com marca amarela' : 'falta responder "Km não atendidos?" na Avaliação do mês: a grade sai toda atendida, com marca amarela', m: bd.m }
            : bd ? { k: 'bdp', nome: 'Boletim de desempenho', st: 'auto', det: 'km ' + km(bd.kk[0]) + ' a ' + km(bd.kk[1]) + ' · ' + km(Math.max(bd.ext[0], bd.ext[1], bd.ext[2])) + ' km · ' +
            (bd.nNao ? bd.nNao + ' km com item não atendido (marcado na Avaliação do mês)' : 'todos atendidos (nada marcado como não atendido na Avaliação do mês)'), m: bd.m }
            : { k: 'bdp', nome: 'Boletim de desempenho', st: relZero(prod) ? 'mao' : 'igual', det: relZero(prod) ? 'sem o km do contrato na ficha: fica para preencher no Word' : 'sem o km do contrato na ficha: fica o do mês anterior' });
          // v439 (correção 3): sem a chuva do mês, a de outro mês só entra por escolha de alguém, e o relatório diz isso (antes entrava sozinha, "copiado, a conferir")
          var ch = relParte(c.id, iso, 'chuva'), ce = ch ? null : chuvaEscDe(c.id, iso), cu = ch ? null : chuvaUlt(c.id, iso);
          var mE = !ch && !ce && cu && medEntregue(chuvaN(iso)); if (mE) ce = { esc: 'ant', mes: cu.iso, por: '', em: mE.entregue_data || mE.entregue_em };   // medição já entregue (só leitura): vale a regra de antes, com a frase
          if (ce && ce.esc === 'prox') cd.chuvaProx = ce; else if (ce) cd.chuvaDe = ce;
          if (ch) cd.blocos.chuva = { m: relModChuva(c, ch, iso), nome: 'controle pluviométrico', legMes: null };
          else if (ce && ce.esc === 'ant') cd.blocos.chuva = { m: relModChuva(c, relParte(c.id, ce.mes, 'chuva'), ce.mes), nome: 'controle pluviométrico', legMes: mesNome(ce.mes).toUpperCase().replace(' DE ', '/') };
          bl.push({ k: 'chuva', nome: 'Controle pluviométrico', st: ch || ce ? 'auto' : 'falta', dec: !ch, rot: !ch && !ce ? 'falta decidir' : null,
            det: ch ? (/^RDO/.test(ch.fonte || '') ? 'tirado do RDO' : ch.fonte === 'colada' ? ch.arquivo : 'pluviometria do SIAC') : ce ? (ce.esc === 'prox' ? 'fica para o relatório da ' + ordinal(chuvaN(iso) + 1) : 'a de ' + mesNome(ce.mes, true) + '') + ', por escolha' + (ce.por ? ' de ' + ce.por : '') + '; o relatório diz isso'
              : 'a de ' + mesNome(iso, true) + ' ainda não está no SIAC: decida o que fazer', m: cd.blocos.chuva ? cd.blocos.chuva.m : cu && !ce ? relModChuva(c, cu.ch, cu.iso) : null, txt: ce && ce.esc === 'prox' ? chuvaProxTxt(ce, iso) : '' });
          // a que ficou do mês passado para este relatório
          var iA = mesSoma(iso, -1), cA = relParte(c.id, iA, 'chuvaEsc');
          if (cA && cA.esc === 'prox' && (medEntregue(chuvaN(iA)) || relParte(c.id, iso, 'chuvaAnt') || !relParte(c.id, iA, 'chuva'))) {   // (Neon) se a chuva chegou antes da entrega, ela saiu no relatório do mês dela: não repete aqui
            var chA = chuvaAntDe(c.id, iso);
            if (chA) cd.blocos.chuvaAnt = { m: relModChuva(c, chA, iA), nome: 'controle pluviométrico de ' + mesNome(iA) }; else cd.chuvaAntFalta = iA;
            bl.push({ k: 'chuvaAnt', dec: true, nome: 'Controle pluviométrico de ' + mesNome(iA, true), st: chA ? 'auto' : 'mao', det: chA ? 'ficou do relatório anterior e entra neste' : 'ficou para este relatório, mas ainda não está no site: sai com marca amarela', m: cd.blocos.chuvaAnt && cd.blocos.chuvaAnt.m });
          }
          var tx = relParte(c.id, iso, 'textos'), amb = tx && String(tx.ambiental || '').trim();
          if (amb) { cd.ambiental = amb; cd.ambCopia = !tx.conf; }
          bl.push({ k: 'ambtx', nome: 'Componente ambiental', st: amb ? (tx.conf ? 'auto' : 'copia') : relZero(prod) ? 'mao' : 'igual', det: amb ? (tx.conf ? 'texto do mês' : 'texto copiado do mês anterior') : relZero(prod) ? 'sem texto no site: fica para preencher no Word' : 'sem texto no site: fica o do modelo', txt: amb || '' });
        } else if (prod === '01') {
          // v347: Produto 01 · a parte da supervisora (lista mestra, tabelas 3 a 5, quadros 1 e 2) e um capítulo por construtora
          quadroSemMarca = relZero(prod);
          var sup1 = c.id === 'ct-393', r1 = pvDados[c.id], p1 = r1 ? pvParam(c, r1) : null, ls1 = r1 ? relLs(r1, p1, iso) : null;
          if (sup1) { cd.blocos.mestra = { m: relModMestra(iso), nome: 'lista mestra (identificação dos contratos)' }; bl.push({ k: 'mestra', nome: 'Identificação dos contratos (lista mestra)', st: relZero(prod) && !supCts(iso).every(ctX) ? 'mao' : 'auto', det: 'os ' + supCts(iso).length + ' contratos, das fichas e dos prazos confirmados', m: cd.blocos.mestra.m }); }
          if (!r1) {
            pvCarrega(c.id);
            [['adm', 'Informações administrativas'], ['fin', 'Situação financeira'], ['emp', 'Situação do empenho']].forEach(function (x) { bl.push({ k: x[0], nome: x[1], st: pvErr[c.id] ? 'falta' : 'igual', det: pvErr[c.id] ? 'não deu para ler as medições' : 'lendo as medições…', lendo: !pvErr[c.id], naoLeu: !!pvErr[c.id] }); });
          } else {
            if (!ls1.length && relZero(prod)) {   // v366 (Neon): contrato novo, sem medição no SIAC, não trava o 01
              cd.blocos.adm = { m: relModAdm(c, iso, r1, ls1), nome: 'informações administrativas' };
              bl.push({ k: 'adm', nome: 'Informações administrativas', st: 'auto', det: 'fichas, prazos e valores do site · ainda sem medição no SIAC (a última medição fica em branco)', m: cd.blocos.adm.m });
              bl.push({ k: 'fin', nome: 'Situação financeira', st: 'mao', det: 'nenhuma medição do SIAC até ' + mesNome(iso, true) + ': fica para preencher no Word' });
            } else if (!ls1.length) {
              bl.push({ k: 'adm', nome: 'Informações administrativas', st: 'falta', det: 'nenhuma medição do SIAC até ' + mesNome(iso, true) });
              bl.push({ k: 'fin', nome: 'Situação financeira', st: 'falta', det: 'nenhuma medição do SIAC até ' + mesNome(iso, true) });
            } else {
              var u1 = ls1[ls1.length - 1];
              cd.blocos.adm = { m: relModAdm(c, iso, r1, ls1), nome: 'informações administrativas' };
              bl.push({ k: 'adm', nome: 'Informações administrativas', st: 'auto', det: 'fichas, prazos e valores do site · última medição: ' + u1.n + 'ª (' + mesNome(u1.ref + '-01', true) + ')', m: cd.blocos.adm.m });
              cd.blocos.fin = { m: pvModFin(c, ls1), nome: 'situação financeira' };
              bl.push({ k: 'fin', nome: 'Situação financeira', st: 'auto', det: 'até a ' + u1.n + 'ª medição (SIAC)', m: cd.blocos.fin.m });
            }
            // v376 (melhoria 13): no retrato da época, o empenho é o guardado no fechamento (o SIAC daquele dia), não o de hoje
            var rt1 = retratoUsar(iso), ret1 = rt1 && rt1.emp && rt1.emp[c.id];
            if (ret1) r1 = { mps: r1.mps, base: Object.assign({}, r1.base, { siac: Object.assign({}, (r1.base && r1.base.siac) || {}, { empenho: ret1 }) }) };
            var me1 = relModEmp(c, r1), em1 = r1.base && r1.base.siac && r1.base.siac.empenho;
            var dEmp = em1 && (em1.linhas_consulta || em1.consulta) ? dBr(String(em1.linhas_consulta || em1.consulta).slice(0, 10)) : '';
            if (me1) { cd.blocos.emp = { m: me1, nome: 'situação do empenho', em: dEmp, retrato: !!ret1 }; bl.push({ k: 'emp', nome: 'Situação do empenho', st: 'auto', det: em1.linhas.length + ' notas do SIAC' + (dEmp ? ' (consulta de ' + dEmp + ': a data sai no Word)' : ''), m: me1 }); }
            else bl.push({ k: 'emp', nome: 'Situação do empenho', st: relZero(prod) ? 'mao' : 'igual', det: relZero(prod) ? 'o site só tem as notas com saldo, não a lista inteira do SIAC: fica para preencher no Word' : 'o site só tem as notas com saldo, não a lista inteira do SIAC: fica a tabela do mês anterior' });
          }
          if (sup1) {
            var e1 = eqDoMes(iso), pc1 = e1.pessoas.filter(function (p) { return p.campo; });   // v376: o retrato do mês, quando guardado
            if (pc1.length) { cd.blocos.eqp = { m: relModEqSup(e1), nome: 'quadro da equipe supervisora' }; bl.push({ k: 'eqp', nome: 'Quadro da equipe', st: 'auto', det: pc1.length + ' pessoas de campo da Equipe da supervisora', m: cd.blocos.eqp.m }); }
            else bl.push({ k: 'eqp', nome: 'Quadro da equipe', st: relZero(prod) ? 'mao' : 'igual', det: 'ninguém marcado como de campo na Equipe da supervisora' });
            if (e1.equip.length) { cd.blocos.eqq = { m: relModEqqSup(e1), nome: 'quadro dos equipamentos da supervisora' }; bl.push({ k: 'eqq', nome: 'Quadro dos equipamentos', st: 'auto', det: e1.equip.length + ' itens da Equipe da supervisora', m: cd.blocos.eqq.m }); }
            else bl.push({ k: 'eqq', nome: 'Quadro dos equipamentos', st: relZero(prod) ? 'mao' : 'igual', det: 'sem equipamentos na Equipe da supervisora' });
            if (relZero(prod)) {
              bl.push({ k: 'fixos', nome: 'Apresentação, Tabela 1, escopo, relação dos profissionais e plano de trabalho', st: 'auto', det: 'textos e tabelas fixos da 46ª, escritos pelo site como tabelas do Word' });
              bl.push({ k: 'assin', nome: 'Assinatura da apresentação', st: api.admin && api.admin() ? 'auto' : 'mao', det: api.admin && api.admin() ? 'a imagem guardada de ' + Z08B_RESP + ' (se houver)' : 'linha em branco (a imagem da assinatura só o Administrador lê)' });
              bl.push({ k: 'anx', nome: 'ART da supervisão, correspondências, declaração de participação e fotos da estrutura', st: 'anexo', det: 'saem do Word e entram no PDF final (aba Arquivos)' });
            } else bl.push({ k: 'fixos', nome: 'Tabela 1, ART, relação dos profissionais e plano de trabalho', st: 'igual', det: 'os mesmos todo mês' });
          } else {
            var q1 = relParte(c.id, iso, 'equipe'), cp1 = q1 && !q1.conf; if (cp1) cd.eqCopia = true;
            if (!q1 || !(q1.pessoas || []).length) bl.push({ k: 'eqp', nome: 'Quadro da equipe da construtora', st: 'falta', det: 'sem a equipe de ' + mesNome(iso, true) + ' em Construtoras no mês' });
            else { cd.blocos.eqp = { m: relModEqC(c, q1), nome: 'quadro da equipe da construtora' }; bl.push({ k: 'eqp', nome: 'Quadro da equipe da construtora', st: cp1 ? 'copia' : 'auto', det: q1.pessoas.length + ' pessoas' + (cp1 ? ', copiadas do mês anterior, falta conferir' : ''), m: cd.blocos.eqp.m }); }
            if (!q1 || !(q1.equip || []).length) bl.push({ k: 'eqq', nome: 'Quadro dos equipamentos', st: q1 ? (relZero(prod) ? 'mao' : 'igual') : 'falta', det: q1 ? (relZero(prod) ? 'sem equipamentos lançados: fica para preencher no Word' : 'sem equipamentos lançados: fica o quadro do mês anterior') : 'sem a equipe de ' + mesNome(iso, true) + ' em Construtoras no mês' });
            else { cd.blocos.eqq = { m: relModEqqC(c, q1), nome: 'quadro dos equipamentos da construtora' }; bl.push({ k: 'eqq', nome: 'Quadro dos equipamentos', st: cp1 ? 'copia' : 'auto', det: q1.equip.length + ' itens' + (cp1 ? ', copiados do mês anterior, falta conferir' : ''), m: cd.blocos.eqq.m }); }
            bl.push({ k: 'art', nome: 'ART da obra', st: relZero(prod) ? 'anexo' : 'igual', det: relZero(prod) ? 'sai do Word e entra no PDF final (aba Arquivos)' : 'a mesma todo mês' });
          }
        } else if (/^0[57]/.test(prod)) {
          // v349 (etapa 9): Produtos 05A, 05B e 07 · o parágrafo de abertura (ficha), a lista de serviços (Textos do mês), as pontes do 424
          // (medição do 424) e as páginas coladas das construtoras, que saem do Word e entram como anexo do PDF final
          var it5 = introTxt(c.id, iso), tx5 = relParte(c.id, iso, 'textos');
          if (it5) { cd.intro = it5; bl.push({ k: 'intro', nome: 'Parágrafo dos serviços executados', st: 'auto', det: 'km, SNV e empresa da ficha do contrato', txt: it5 }); }
          else bl.push({ k: 'intro', nome: 'Parágrafo dos serviços executados', st: relZero(prod) ? 'mao' : 'igual', det: relZero(prod) ? 'sem o km do contrato no site: fica para preencher no Word' : 'sem o km do contrato no site: fica o do modelo' });
          if (c.id === 'ct-424') {
            var pn = relPontes(iso); if (pn.pontes) cd.pontes = pn.pontes;
            bl.push({ k: 'pontes', nome: 'Serviços de reabilitação de OAE', st: pn.st, det: pn.det, lendo: pn.lendo, naoLeu: pn.naoLeu, html: pn.html });
          } else if (prod === '07') {
            cd.oaeTeve = tx5 && tx5.oaeTeve || ''; var oa = cd.oaeTeve === 'sim' ? tx5 && String(tx5.oae || '').trim() : cd.oaeTeve === 'nao' ? oaeNao(c.id, iso) : ''; if (oa) cd.oae = oa;
            bl.push({ k: 'oaeTeve', nome: 'Houve serviço de OAE no mês?', st: cd.oaeTeve ? 'auto' : 'mao', det: cd.oaeTeve === 'sim' ? 'sim: as fotos entram como anexo' : cd.oaeTeve === 'nao' ? 'não: sai a frase de que não houve registro fotográfico' : 'a definir em Textos do mês: o registro fotográfico fica para preencher no Word' });
            bl.push({ k: 'oae', nome: 'Reabilitação de OAE (frase do mês)', st: cd.oaeTeve === 'nao' ? 'auto' : oa ? (tx5.conf ? 'auto' : 'copia') : 'mao', det: cd.oaeTeve === 'nao' ? 'frase do site: não houve serviço' : oa ? (tx5.conf ? 'Textos do mês' : 'copiada do mês anterior, falta conferir') : cd.oaeTeve === 'sim' ? 'marcado "Sim", mas sem a descrição do serviço nos Textos do mês: fica para preencher no Word' : 'a definir em Textos do mês: fica para preencher no Word', txt: oa || '' });
          } else {
            var sv5 = tx5 ? (tx5.servicos || []).filter(function (x) { return String(x).trim(); }) : [];
            if (sv5.length) cd.servicos = sv5;
            var sei5 = seiDe(c.id, iso), foto5 = !sei5 || sei5.fotos !== 'depois'; if (sei5) cd.sei = { serv: sv5.length > 0, foto: foto5 };   // v435
            var semOk5 = !!sei5 && semServOk(c.id, iso, sv5);   // v445: a lista conferida na página dos semanais (só enquanto a medição está fora do SEI)
            if (sei5 && !sv5.length) bl.push({ k: 'serv', nome: 'Serviços executados no mês', st: 'auto', det: 'sem a lista nos Textos do mês: o aviso diz que ela fica para o relatório seguinte' });
            else bl.push({ k: 'serv', nome: 'Serviços executados no mês', st: !sv5.length ? 'falta' : tx5.conf || semOk5 ? 'auto' : 'copia', det: !sv5.length ? 'sem a lista de serviços de ' + mesNome(iso, true) + ' nos Textos do mês' : sv5.length + (sv5.length > 1 ? ' serviços' : ' serviço') + (tx5.conf ? ' · Textos do mês' : semOk5 ? ' · dos relatórios semanais' : ' · copiados do mês anterior, falta conferir'), html: txtPrev(c.id, tx5, iso) });
          }
          if (cd.sei) {   // v435: a medição da construtora ainda não está no SEI
            var mp5 = seiEnt(iso) ? [] : seiMps(c.id, iso) || [];
            bl.push({ k: 'sei', nome: 'Medição fora do SEI', st: mp5.length ? 'copia' : 'auto', det: mp5.length ? seiJa(mp5) + ': confira em Textos do mês se é hora de desligar' : 'ligado por ' + (sei5.por || '?') + (sei5.em ? ' em ' + seiDia(sei5.em) : '') + ' em Textos do mês', txt: seiTxt(cd.sei.serv, cd.sei.foto) + ' ' + seiItens(cd.sei.serv, cd.sei.foto).join('; ') + '.' });
            if (cd.sei.foto) bl.push({ k: 'anexo', nome: 'Registro fotográfico dos semanais', st: 'anexo', det: 'as folhas de fotos dos relatórios semanais: monte em Dados do mês › Relatórios semanais (ou envie o PDF em Relatórios e anexos); entra no PDF final' });
          } else bl.push({ k: 'anexo', nome: relZero(prod) ? 'Registro fotográfico e diário de obra' : 'Registro fotográfico, diário de obra e controle tecnológico', st: 'anexo', det: 'páginas da construtora: saem do Word e entram no PDF final (aba Arquivos)' });
          if (relZero(prod)) {   // v361: controle tecnológico (Textos do mês) e o quadro de NC (as do site)
            cd.ctrl = tx5 && tx5.ctrl || '';
            if (prod !== '07' && !cd.sei) bl.push({ k: 'ctrl', nome: 'Controle tecnológico', st: !cd.ctrl ? 'mao' : cd.ctrl === 'sim' ? 'anexo' : 'auto', det: cd.ctrl === 'sim' ? 'houve ensaios: entram como anexo do PDF final' : cd.ctrl === 'nao' ? 'não houve serviço com controle tecnológico (Textos do mês)' : 'marque nos Textos do mês se houve ensaios' });
            cd.ncs = ncDoMes(c.id, iso);
            var sd5 = cd.ncs.filter(function (y) { return !y.desde; }).length;
            bl.push({ k: 'nc', nome: 'Quadro de não conformidade', st: sd5 ? 'copia' : 'auto', m: cd.ncs.length ? zTabNc(cd.ncs) : null,
              det: (cd.ncs.length ? cd.ncs.length + ' NC aberta(s) ou em correção hoje no site, abertas até o fim do mês' : 'nenhuma NC aberta ou em correção hoje no site') + (sd5 ? ' · ' + sd5 + ' sem data de abertura: confira se já estavam abertas no mês' : '') });
            if (prod !== '07') seiPend(c.id, iso).forEach(function (p) {   // v435: o que ficou de um mês anterior
              var inc = p.op && p.op.op === 'incluir', ent5 = seiEnt(iso), ch = !ent5 && p.mps && p.mps.length; if (inc) (cd.compl = cd.compl || []).push({ mes: p.mes, itens: p.itens });
              bl.push({ k: 'seiP' + p.mes.slice(0, 7), nome: 'Pendência de ' + mesNome(p.mes, true), st: inc ? 'anexo' : p.op ? 'auto' : ch ? 'copia' : 'auto',
                det: inc ? 'entra neste relatório como "' + seiAnx(p.mes) + '"' : p.op ? 'dispensada por ' + (p.op.por || '?') : ent5 ? 'não entrou neste relatório, que já foi entregue: segue para o mês seguinte' : (ch ? seiJa(p.mps) + ': escolha em Textos do mês se entra neste relatório' : p.mps ? 'a medição de ' + mesNome(p.mes) + ' ainda não chegou ao site' : seiChegou(p).replace(/\.$/, '')) + ' (' + seiLista(p.itens).toLowerCase() + ')' });
            });
          }
        } else if (prod === '08A') {
          var l8 = icmLinhasCt(iso, c, 'pav');
          if (!icmTem(iso, 'pav')) bl.push({ k: 'planilha', nome: 'Planilha ICM (levantamento de campo)', st: 'falta', det: 'sem a planilha do ICMWeb (pavimentado) de ' + mesNome(iso, true) });
          else if (!l8) { icmCarregaMes(iso); bl.push({ k: 'planilha', nome: 'Planilha ICM (levantamento de campo)', st: 'igual', det: icmMesErr[iso] ? 'não deu para ler o ICM do mês' : 'lendo o ICM…', lendo: !icmMesErr[iso], naoLeu: !!icmMesErr[iso] }); }
          // v359: no 08A do zero, contrato sem km na planilha do mês não barra: o capítulo diz que não houve levantamento (na 47ª a Tabela 8, do 310, saiu em branco)
          else if (!l8.length && relZero(prod)) { cd.semLev = true; bl.push({ k: 'planilha', nome: 'Planilha ICM (levantamento de campo)', st: 'auto', det: 'a planilha do ICMWeb de ' + mesNome(iso, true) + ' não tem km deste contrato: o capítulo diz que não houve levantamento no mês' }); }
          else if (!l8.length) bl.push({ k: 'planilha', nome: 'Planilha ICM (levantamento de campo)', st: 'falta', det: 'a planilha do mês não tem km deste contrato' });
          // v359: no 08A do zero, as mesmas validações do 08B (nota, extensão, linha repetida)
          else if (relZero(prod) && (l8.some(icmLinhaRuim) || icmDuplicadas(l8).length)) bl.push({ k: 'planilha', nome: 'Planilha ICM (levantamento de campo)', st: 'falta', det: icmAvisoRuim(l8) });
          else {
            var gr8 = icmMes[iso].pav.dados && icmMes[iso].pav.dados.grupos, md8 = icmMedia(l8, 4);
            cd.blocos.planilha = relModPlanilhaPav(c, l8, gr8);
            bl.push({ k: 'planilha', nome: 'Planilha ICM (levantamento de campo)', st: 'auto', det: l8.length + ' linhas de 1 km (os dois sentidos) · ICM médio ' + n1(md8) + ' (' + icmClasse(md8)[2].toLowerCase() + ')', m: cd.blocos.planilha.m });
          }
          if (relZero(prod) && cd.blocos.planilha) {
            var rs8 = icmRes(l8); cd.pctN = { b: rs8.pc.b, r: rs8.pc.r, u: rs8.pc.u, p: rs8.pc.p }; cd.kmLev = rs8.tot; cd.cons = cons08A(c, iso, l8);
            cd.rev = icmRevTxt(icmRevisitas(icmMes[iso].pav.dados.linhas).rev.filter(function (r) { return l8.indexOf(r.x) >= 0; }));   // v361
            bl.push(cd.cons ? { k: 'cons', nome: 'Considerações técnicas', st: 'auto', det: 'trecho do contrato e o levantamento do mês (km, ICM médio e classes)', txt: cd.cons + (cd.rev ? ' ' + cd.rev : '') } : { k: 'cons', nome: 'Considerações técnicas', st: 'mao', det: 'sem o km do contrato no site: fica para preencher' });
          } else if (!relZero(prod)) bl.push({ k: 'cons', nome: 'Considerações técnicas', st: 'igual', det: 'km e extensão do contrato como no mês anterior; o mês troca sozinho' });
        } else {
          var l = icmLinhasCt(iso, c);
          if (!icmTem(iso, 'npav')) bl.push({ k: 'lev', nome: 'Levantamento de campo (ICMNP)', st: 'falta', det: 'sem a planilha do ICMWeb de ' + mesNome(iso, true) });
          else if (!l) { icmCarregaMes(iso); bl.push({ k: 'lev', nome: 'Levantamento de campo (ICMNP)', st: 'igual', det: icmMesErr[iso] ? 'não deu para ler o ICMNP do mês' : 'lendo o ICMNP…', lendo: !icmMesErr[iso], naoLeu: !!icmMesErr[iso] }); }
          else if (!l.length) bl.push({ k: 'lev', nome: 'Levantamento de campo (ICMNP)', st: 'falta', det: 'a planilha do mês não tem km deste contrato' });
          // v355 (Sol): cada linha precisa de nota (0 a 100) e extensão positiva; uma linha ruim barra o Word (planilha, diagrama, resumo e texto saem das mesmas linhas)
          else if (l.some(icmLinhaRuim) || icmDuplicadas(l).length) bl.push({ k: 'lev', nome: 'Levantamento de campo (ICMNP)', st: 'falta', det: icmAvisoRuim(l) });
          else {
            var rs = icmRes(l), g = relGraficos(c, iso), gErr = g.faltam.filter(function (m) { return icmMesErr[m]; });   // gErr: v447 (Neon), mês anterior que não deu para ler
            (icmLista || []).filter(function (x) { return x.tipo === 'npav' && String(x.mes).slice(0, 10) <= iso; }).slice(-10).forEach(function (x) { icmCarregaMes(String(x.mes).slice(0, 10)); });
            cd.blocos.planilha = relModPlanilha(c, l, icmMes[iso].npav.dados && icmMes[iso].npav.dados.grupos); cd.blocos.diagrama = relModDiagrama(c, l); cd.blocos.graficos = g; cd.blocos.resumo = relModResumo(c, rs);
            cd.pct = { Bom: pc2(rs.pc.b), Regular: pc2(rs.pc.r), Ruim: pc2(rs.pc.u), 'Péssimo': pc2(rs.pc.p) }; cd.pctN = { b: rs.pc.b, r: rs.pc.r, u: rs.pc.u, p: rs.pc.p }; cd.kmLev = rs.tot;
            cd.kmDe = Math.min.apply(null, l.map(icmLo)); cd.kmAte = Math.max.apply(null, l.map(icmHi));   // v354: a faixa avaliada de fato
            bl.push({ k: 'planilha', nome: 'Planilha do levantamento', st: 'auto', det: l.length + ' trechos · ' + km(rs.tot) + ' km', m: cd.blocos.planilha.m });
            bl.push({ k: 'diagrama', nome: 'Diagrama', st: 'auto', det: 'um quadro por km, na cor do conceito', m: cd.blocos.diagrama.m });
            bl.push({ k: 'graficos', nome: 'Gráficos', st: gErr.length ? 'falta' : g.faltam.length ? 'igual' : g.invalidos.length ? 'falta' : 'auto', det: gErr.length ? 'não deu para ler o ICMNP de ' + gErr.map(function (m) { return mesNome(m, true); }).join(', ') : g.faltam.length ? 'lendo os meses anteriores…' : g.invalidos.length ? 'o comparativo tem mês com linha inválida na planilha guardada (' + g.invalidos.map(function (m) { return mesNome(m, true); }).join(', ') + '): importe de novo a planilha desse mês' : 'o mês e o comparativo dos últimos meses', svg: g.svg, lendo: !!g.faltam.length && !gErr.length, naoLeu: !!gErr.length });
            bl.push({ k: 'resumo', nome: 'Resumo e percentuais', st: 'auto', det: 'Bom ' + cd.pct.Bom + '% · Regular ' + cd.pct.Regular + '% · Ruim ' + cd.pct.Ruim + '% · Péssimo ' + cd.pct['Péssimo'] + '%', m: cd.blocos.resumo.m });
            cd.cons = cons08B(c, iso, cd.pct, rs.tot, cd.kmDe, cd.kmAte, l);
            cd.rev = icmRevTxt(icmRevisitas(icmMes[iso].npav.dados.linhas).rev.filter(function (r) { return l.indexOf(r.x) >= 0; }));   // v361   // v352; v353: km levantados; v354: faixa avaliada
            if (relZero(prod)) bl.push(cd.cons ? { k: 'cons', nome: 'Considerações técnicas', st: 'auto', det: 'km, SNV e empresa da ficha e os percentuais do mês', txt: cd.cons + (cd.rev ? ' ' + cd.rev : '') } : { k: 'cons', nome: 'Considerações técnicas', st: 'mao', det: 'sem o km do contrato no site: fica para preencher no Word' });
          }
          if (!relZero(prod)) bl.push({ k: 'mapa', nome: 'Mapa do contrato', st: 'igual', det: 'o mesmo todo mês' });
        }
        out.push({ c: c, k3: k3, bl: bl, cd: cd });
      });
      // v349: no 07, o diário de obra da própria supervisora, depois dos contratos (anexo do PDF final)
      if (prod === '07' && ctX('ct-393')) out.push({ c: ctX('ct-393'), k3: '393', bl: [{ k: 'anexo', nome: 'Diário de obra da supervisora', st: 'anexo', det: 'RDO da supervisão: sai do Word e entra no PDF final' }], cd: {} });
      // v352: no 08B do zero, a parte que não é de um contrato (textos fixos da 46ª, lista mestra e mapa geral)
      if ((prod === '08B' || prod === '08A' || prod === '05A' || prod === '05B' || prod === '07' || prod === '02') && relZero(prod) && ctX('ct-393')) out.unshift({ c: ctX('ct-393'), k3: '393', cd: { geral: true }, bl: [
        prod === '02' ? { k: 'fixos', nome: 'Apresentação, dados, Tabelas 1 e 2, escopo e as Tabelas 3 a 15 (ficha e critérios de avaliação)', st: 'auto', det: 'textos e critérios da 46ª, escritos pelo site como tabelas do Word' } : prod === '07' ? { k: 'fixos', nome: 'Apresentação, dados do relatório, escopo e as OAEs do lote', st: oaes07().length ? 'auto' : 'mao', det: oaes07().length ? oaes07().length + ' OAEs do cadastro do site (resumo e cadastro com coordenadas)' : 'o cadastro de OAEs não está no site' }
          : { k: 'fixos', nome: /^05/.test(prod) ? 'Apresentação, dados do relatório, Tabela 1 e escopo' : 'Apresentação, escopo, recursos e critérios do ' + (prod === '08A' ? 'ICM' : 'ICMNP'), st: 'auto', det: /^05/.test(prod) ? 'textos fixos da 46ª e a Tabela 1, escritos pelo site' : 'textos e tabelas fixos da 46ª, escritos pelo site (Tabela 1, critérios, valores e fórmula)' },
        (function (ids) { return { k: 'mestra', nome: 'Identificação dos contratos (lista mestra)', st: ids.every(ctX) ? 'auto' : 'mao', det: (prod === '07' ? 'a do Produto 01, com o 424 (PROARTE)' : 'a mesma do Produto 01') + (ids.every(ctX) ? '' : ' · fora do cadastro: ' + ids.filter(function (id) { return !ctX(id); }).join(', ')), m: relModMestra(iso, ids) }; })(prod === '07' ? sup07(iso) : supCts(iso)),
        /^08/.test(prod) ? { k: 'mapa', nome: 'Mapa da malha do lote', st: 'auto', det: 'mapa geral do 393, desenhado pelo site' } : null,
        { k: 'assin', nome: 'Assinatura da apresentação', st: api.admin && api.admin() ? 'auto' : 'mao', det: api.admin && api.admin() ? 'a imagem guardada de ' + Z08B_RESP + ' (se houver)' : 'linha em branco (a imagem da assinatura só o Administrador lê)' }].filter(Boolean) });
      // v346: o unifilar gerencial do 08A, depois dos capítulos (todos os km pavimentados levantados no mês)
      var s393 = prod === '08A' ? ctX('ct-393') : null;
      if (s393) {
        var ru = icmMes[iso] && icmMes[iso].pav, lu = ru && ru.dados && icmRevisitas(ru.dados.linhas).linhas, cu = { blocos: {} }, bu;
        if (!icmTem(iso, 'pav')) bu = { k: 'unif', nome: 'Unifilar gerencial', st: 'falta', det: 'sem a planilha do ICMWeb (pavimentado) de ' + mesNome(iso, true) };
        else if (!lu) bu = { k: 'unif', nome: 'Unifilar gerencial', st: icmMesErr[iso] ? 'falta' : 'igual', det: icmMesErr[iso] ? 'não deu para ler o ICM do mês' : 'lendo o ICM…', lendo: !icmMesErr[iso], naoLeu: !!icmMesErr[iso] };
        else if (relZero(prod) && (lu.some(icmLinhaRuim) || icmDuplicadas(lu).length)) bu = { k: 'unif', nome: 'Unifilar gerencial', st: 'falta', det: icmAvisoRuim(lu) };   // v359
        else {
          // v360 (Sol): km que entram só no unifilar (o meio cai fora das faixas dos contratos) e os trechos sem levantamento, para o texto dizer
          var dentro = []; relCts('08A', iso).forEach(function (id) { var cc = ctX(id); if (cc) dentro = dentro.concat(icmDoCt(lu, cc)); });
          var fora = lu.filter(function (x) { return dentro.indexOf(x) < 0 && typeof x[4] === 'number'; });
          cu.fora = { km: fora.reduce(function (a, x) { var k = Math.round(icmLo(x)); if (a.indexOf(k) < 0) a.push(k); return a; }, []).sort(function (a, b) { return a - b; }), ext: fora.reduce(function (a, x) { return a + (Number(x[3]) || 0); }, 0) };
          cu.revFora = icmRevTxt(icmRevisitas(ru.dados.linhas).rev.filter(function (r) { return fora.indexOf(r.x) >= 0; }));   // v362 (Neon)
          var pos = icmUnifLinhas(lu).map(function (x) { return x.k; }); cu.lacunas = [];
          for (var q = 1; q < pos.length; q++) if (pos[q] - pos[q - 1] > 1.5) cu.lacunas.push([pos[q - 1] + 1, pos[q]]);
          cu.blocos.planilha = relModUnif(lu, iso); bu = { k: 'unif', nome: 'Unifilar gerencial', st: 'auto', det: cu.blocos.planilha.n + ' km, cada um com a classe do pior sentido (como o unifilar do ICMWeb)', m: cu.blocos.planilha.m }; }
        out.push({ c: s393, k3: '393', bl: [bu], cd: cu });
      }
      return out;
    }
    // ---------------- v352: Produto 08B escrito do zero (sup-docx.js), na ordem do 08B enviado na 46ª. Os textos fixos são os da 46ª; as tabelas
    // que lá eram imagem (Tabela 1, critérios do ICMNP e a fórmula) viraram tabela e texto do Word; o resto vem do ICMNP do mês e do cadastro.
    var Z08B_RESP = 'BRUNO CAVALCANTE MARQUES';   // o engenheiro que assina a apresentação (na 46ª saiu "CAVALVANTE")
    function zTab(w, L) { return montaMod(w, L, 'Times New Roman'); }
    function zTab1Npav() {
      var cz = '#7F7F7F', H = function (t, c, o) { var x = { c: c, t: t, b: 1, fill: cz, cor: '#FFFFFF' }; for (var q in o || {}) x[q] = o[q]; return x; }, L = [];
      L.push({ h: 18, cels: [H('BR', 0, { rs: 2 }), H('UF', 1, { rs: 2 }), H('CÓDIGO', 2, { rs: 2 }), H('SUBTRECHO', 3, { cs: 2 }), H('SEGMENTO - KM', 5, { cs: 2 }), H('EXT.', 7, { rs: 2 }), H('SUPERFÍCIE', 8, { rs: 2 }), H('FEDERAL COINCIDENTE', 9, { rs: 2 })] });
      L.push({ h: 18, cels: [H('INÍCIO', 3), H('FIM', 4), H('INÍCIO', 5), H('FIM', 6)] });
      [['230BPA1530', 'FIM DA PAVIMENTAÇÃO', 'ENTR PA-370', '743,6', '776,6', '33'], ['230BPA1540', 'ENTR PA-370', 'URUARÁ', '776,6', '848,6', '72'], ['230BPA1550', 'URUARÁ', 'PLACAS', '848,6', '909,6', '61'],
        ['230BPA1580', 'PLACAS', 'ENTR BR-163(A) (RURÓPOLIS)', '909,6', '999,6', '90']].forEach(function (x) {
        L.push({ h: 16, cels: [{ c: 0, t: '230' }, { c: 1, t: 'PA' }, { c: 2, t: x[0], al: 'l' }, { c: 3, t: x[1], al: 'l' }, { c: 4, t: x[2], al: 'l' }, { c: 5, t: x[3] }, { c: 6, t: x[4] }, { c: 7, t: x[5] }, { c: 8, t: 'IMP' }, { c: 9, t: '-' }] });
      });
      return zTab([26, 24, 62, 104, 118, 44, 44, 34, 56, 90], L);
    }
    function zTab1Tot() {
      var L = [['TOTAL =', '256,00', 'KM'], ['TOTAL COINCIDENTE =', '0', 'KM'], ['EXTENSÃO MENSAL =', '256', 'KM'], ['QUANT. MESES =', '36', 'MESES'], ['EXTENSÃO TOTAL =', '9.216,00', 'KM']].map(function (x) { return { h: 16, cels: [{ c: 0, t: x[0], b: 1, al: 'r' }, { c: 1, t: x[1] }, { c: 2, t: x[2] }] }; });
      return zTab([130, 70, 60], L);
    }
    function zTabCriterios() {
      var H = function (t, c, o) { var x = { c: c, t: t, b: 1, fill: '#D9D9D9' }; for (var q in o || {}) x[q] = o[q]; return x; }, L = [];
      L.push({ h: 18, cels: [H('Tipo de Defeito', 0, { rs: 2 }), H('Nível de Severidade', 1, { cs: 3 }), H('Unidade avaliativa', 4, { rs: 2 })] });
      L.push({ h: 16, cels: [H('Baixa/Bom', 1), H('Média/Regular', 2), H('Alta/Ruim', 3)] });
      [['Seção Transversal Imprópria', 'Presença de até 2 poças de água ou indicação de presença de áreas úmidas ou a rodovia não apresenta nenhuma declividade transversal.', 'Entre 3 a 4 poças de água ou com indicação de umidade ou a seção transversal da rodovia apresenta forma parabólica.', '5 ou mais poças ou com a indicação ou a rodovia contém severas depressões na pista.', 'Quantidade | Forma Seção'],
        ['Drenagem deficiente', 'Até 3 depressões nos elementos de drenagem ou evidências de umidade quanto à ocorrência nos dispositivos de drenagem ou há vegetação, detritos ou fragmentos de pedras depositados sobre os dispositivos.', 'Conforme definição de Baixa acrescida da presença de erosões nos dispositivos de drenagem.', '4 ou mais depressões ou evidências de umidade nos dispositivos de drenagem, com a presença de vegetação ou detritos nos dispositivos de drenagem, presença de erosões e com a água fluindo superficialmente ou infiltrando à pista ou ausência de dispositivo de drenagem necessário.', 'Quantidade | Erosões | ausência dispositivo'],
        ['Corrugações', 'Extensão da faixa de tráfego com presença de corrugações < 100 metros (10%) do km avaliado.', '100 metros (10%) < Extensão da faixa de tráfego com presença de corrugação < 500 metros (50%) do km avaliado.', 'Extensão da faixa de tráfego com presença de corrugações > 500 metros (50%).', '% da extensão'],
        ['Excesso de poeira', 'Tráfego produz poeira que não prejudica a visibilidade.', 'Tráfego produz moderada nuvem de poeira com obstrução parcial da visibilidade com diminuição a velocidade de operação da rodovia.', 'Tráfego produz grande nuvem de poeira com obstrução severa de visibilidade com tráfego lento ou parado.', 'Visibilidade'],
        ['Buracos', 'Até 2.', '3, 4 ou 5.', 'Maior que 5.', 'Quantidade/km'],
        ['Trilha de roda', 'Altura da trilha de roda menor que 3 cm.', 'Altura da trilha de roda com altura entre 3 cm e 8 cm.', 'Altura da trilha de roda com altura maior que 8 cm.', 'cm/km']].forEach(function (x) {
        L.push({ cels: x.map(function (t, k) { return { c: k, t: t, al: k && k < 4 ? 'l' : undefined }; }).map(function (y) { if (y.al === undefined) delete y.al; return y; }) });
      });
      return zTab([80, 130, 130, 170, 90], L);
    }
    function zTabValores(cab, linhas) {
      var L = [{ h: 16, cels: [{ c: 0, t: '' }].concat(cab.map(function (t, k) { return { c: k + 1, t: t, b: 1, fill: '#D9D9D9' }; })) }];
      linhas.forEach(function (t) { L.push({ h: 16, cels: [{ c: 0, t: t, al: 'l' }, { c: 1, t: '0,50' }, { c: 2, t: '0,75' }, { c: 3, t: '1,00' }] }); });
      return zTab([170, 80, 80, 80], L);
    }
    // a imagem guardada da assinatura (só o Administrador lê); sem ela, fica a linha em branco
    function zSemAc(t) { return String(t || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toUpperCase(); }
    function zAssin(nome) {
      // v353 (Sol): só o nome completo exato e uma pessoa só; nome repetido ou parecido fica com a linha em branco
      var alvo = zSemAc(nome).replace(/\s+/g, ' ').trim(), ps = eqAtual().pessoas.filter(function (x) { return zSemAc(x.nome).replace(/\s+/g, ' ').trim() === alvo; }), p = ps.length === 1 ? ps[0] : null;
      if (!p || !api.assinLer || !api.admin || !api.admin()) return null;
      var fn = function () {
        return api.assinLer([p.id]).then(function (r) {
          var x = (r || []).filter(function (y) { return y && y.pessoa === p.id; })[0]; if (!x || !x.img) throw new Error('sem a imagem da assinatura');   // v354: a resposta tem de ser da pessoa pedida
          return new Promise(function (ok, no) { var im = new Image(); im.onload = function () { var cv = document.createElement('canvas'); cv.width = im.naturalWidth; cv.height = im.naturalHeight; var g = cv.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, cv.width, cv.height); g.drawImage(im, 0, 0); ok(cv); }; im.onerror = function () { no(new Error('imagem da assinatura')); }; im.src = x.img; });
        }).then(relBytes);
      };
      fn._rev = p.id + '@' + assinMuda + '@' + (assin ? (assin[p.id] ? String(assin[p.id].em || 'tem') : 'sem') : '?');   // (Sol, 12ª rodada)
      return fn;
    }
    function corpo08B(bs, rf) {
      var M = MES_UP(rf.iso), A = rf.iso.slice(0, 4), C = [], P = function (x, o) { var it = { t: 'p', x: x }; for (var q in o || {}) it[q] = o[q]; C.push(it); };
      C.push({ t: 'h1', x: 'APRESENTAÇÃO' });
      P('O ' + rf.n + 'º Relatório Mensal do Produto 8B foi elaborado pelo CONSÓRCIO MAGNA – ENECON - MAGNA ENGENHARIA LTDA - ENECON ENGENHARIA LTDA, em atendimento ao contrato 02 00393/2022, firmado com o DEPARTAMENTO NACIONAL DE INFRAESTRUTURA DE TRANSPORTES – DNIT – SUPERINTENDÊNCIA REGIONAL DO ESTADO DO PARÁ, visando atender ao Relatório Técnico 8B, que, de periodicidade mensal, deve conter as informações detalhadas das ações desenvolvidas na Atividade A.8.1 e A.8.2, relativas aos levantamentos de obtenção do Índice da Condição de Manutenção da Malha Rodoviária Pavimentada (ICM) e da Malha Rodoviária não Pavimentada (ICMNP). As informações incluídas no relatório deverão contemplar os principais requisitos exigidos na Instrução Normativa vigente.');
      var as = zAssin(Z08B_RESP);
      // v355 (Sol): sem a imagem, a pendência aparece no Word (marca amarela) no lugar da assinatura
      if (as) C.push({ t: 'img', png: as, larg: 2600, opcional: 'assinatura de ' + Z08B_RESP, pend: 'assinatura de ' + Z08B_RESP });
      else C.push({ t: 'mao', x: 'assinatura de ' + Z08B_RESP + ' (a imagem guardada só entra quando o Administrador monta o relatório)' });
      C.push({ t: 'p', x: '_______________________________________________\n' + Z08B_RESP + '\nENGENHEIRO CIVIL', al: 'center', sem: true });
      C.push({ t: 'h2', x: 'DADOS DO RELATÓRIO' });
      P('Nº Relatório: RMP8B – ' + rf.n + 'º', { sem: true, b: true });
      C.push({ t: 'lista', itens: ['Nº Contrato: 02 00393 / 2022', 'Período: ' + M + '/' + A, 'Objetivo: Relatório de Levantamento do Índice de Condição da Manutenção da Malha Rodoviária Não Pavimentada – ICMNP – Produto 8B.'], marca: '✓' });
      // v353 (Sol): diz o que foi levantado de fato (km da planilha do mês por contrato), não "toda a malha"
      var lev = bs.filter(function (x) { return x.k3 !== '393' && !x.falta && x.cd.kmLev; });
      P('Em ' + M + ' de ' + A + ', a equipe técnica do consórcio MAGNA - ENECON realizou o levantamento do ICMNP ' + (lev.length ? 'em ' + lev.map(function (x) { return km(x.cd.kmLev) + ' km do contrato Nº ' + numCt(x.c); }).join(' e ') : 'nos segmentos não pavimentados do Lote Único') + '.');
      var fL = msLevFrase(rf, '08B'); if (fL) P(fL);   // v437
      P('Na tabela seguinte serão apresentados os trechos rodoviários constantes no Edital Pregão Eletrônico nº 051/2022 - DNIT aos serviços de Supervisão, Lote Único.');
      C.push({ t: 'leg', x: 'RESUMO SEGMENTOS RODOVIÁRIOS NÃO PAVIMENTADOS LOTE ÚNICO' }, { t: 'tab', m: zTab1Npav(), cab: 2 }, { t: 'tab', m: zTab1Tot(), larg: 3900 });
      C.push({ t: 'h2', x: 'ESCOPO DO SERVIÇO DE SUPERVISÃO' }, { t: 'h3', x: 'PRODUTO 8B – LEVANTAMENTO DO ÍNDICE DE CONDIÇÃO DA MANUTENÇÃO – ICMNP' }, { t: 'h3', x: 'DESCRIÇÃO DO PRODUTO' });
      P('O Relatório Técnico 8B contém informações detalhadas das ações desenvolvidas na Atividade A.8.2, relativas aos levantamentos expeditos de obtenção do Índice de Condição de Manutenção da Malha Rodoviária Não Pavimentada, assim como os critérios de avaliação das ocorrências e de cálculo e classificação do ICMNP.');
      C.push({ t: 'h2', x: 'RECURSOS MOBILIZADOS' }, { t: 'h3', x: 'PRODUTO 8B - LEVANTAMENTO DO ÍNDICE DE CONDIÇÃO DA MANUTENÇÃO DA MALHA RODOVIÁRIA NÃO PAVIMENTADA – ICMNP' });
      P('As inspeções técnicas realizadas em campo, visando a supervisão das atividades de conservação e manutenção rodoviária, em não pavimentadas, são realizadas por engenheiros e técnicos com experiência significativa no ramo rodoviário, em particular nos contratos de manutenção e restauração. Os profissionais possuem, atualmente, conhecimento detalhado sobre os trechos contratados, identificando não conformidades dos elementos rodoviários e problemas potenciais que possam comprometer a segurança do tráfego e a integridade do corpo estradal.');
      C.push({ t: 'h1', x: 'PANORAMA E CARACTERÍSTICAS DOS EMPREENDIMENTOS' }, { t: 'h2', x: 'IDENTIFICAÇÃO DOS CONTRATOS DAS OBRAS E PROJETOS' });
      P('Os contratos do Lote Único de Supervisão englobam ações de manutenção e de restauração rodoviária, seja na malha pavimentada, seja na malha não pavimentada. As atividades de manutenção estão divididas em Contratos de Manutenção do tipo “PATO” – Plano Anual de Trabalho e Orçamento e Reconstrução.');
      P('A seguir é apresentada a relação dos contratos fiscalizados por este Consórcio, Lote Único.');
      C.push({ t: 'paisagem', on: true }, { t: 'leg', x: 'IDENTIFICAÇÃO DOS CONTRATOS SUPERVISIONADOS' }, { t: 'tab', m: relModMestra(rf.iso), cab: 5 });
      if (!supCts(rf.iso).every(ctX)) C.push({ t: 'mao', x: 'na lista mestra, os contratos ' + supCts(rf.iso).filter(function (id) { return !ctX(id); }).map(function (id) { return id.replace('ct-', ''); }).join(', ') + ' (não estão no cadastro do site)' });
      C.push({ t: 'h2', x: 'MAPA DA MALHA REFERENCIAL U.L. ALTAMIRA LOTE ÚNICO' });
      P('No mapa da figura a seguir, visualiza-se, no contexto nacional e estadual, a inserção dos segmentos rodoviários pertencentes ao Lote de Supervisão.');
      C.push({ t: 'leg', tipo: 'Figura', x: 'MAPA DE LOCALIZAÇÃO CONTRATO Nº 02 00393/2022' }, { t: 'mapa', ct: '393' }, { t: 'paisagem', on: false });
      C.push({ t: 'h2', x: 'CRITÉRIOS DE AVALIAÇÃO – RODOVIA NÃO PAVIMENTADA (ICMNP)' });
      P('A determinação do ICMNP se baseará no registro das seguintes ocorrências: Seção transversal imprópria, Drenagem deficiente, Corrugações, Excesso de poeira, Buracos e Trilha de roda.');
      P('A seguir são expostos os critérios para avaliação do ICMNP, respectivamente.');
      C.push({ t: 'leg', x: 'CRITÉRIOS PARA AVALIAÇÃO DO ICMNP' }, { t: 'tab', m: zTabCriterios(), cab: 2 });
      P('As tabelas a seguir expõem os valores adotados de acordo com a frequência da ocorrência.');
      C.push({ t: 'leg', x: 'VALORES A SEREM UTILIZADOS DE ACORDO COM A FREQUÊNCIA DA OCORRÊNCIA RELACIONADAS AO ICMNP' }, { t: 'tab', m: zTabValores(['BAIXO', 'MÉDIO', 'ALTO'], ['PANELAS', 'CORRUGAÇÕES', 'TRILHA DE RODA']), larg: 6000, cab: 1 });
      C.push({ t: 'leg', x: 'VALORES A SEREM UTILIZADOS DE ACORDO COM O NÍVEL DE CONSERVAÇÃO' }, { t: 'tab', m: zTabValores(['BOM', 'REGULAR', 'RUIM'], ['SEÇÃO TRANSVERSAL IMPRÓPRIA', 'DRENAGEM', 'EXCESSO DE POEIRA']), larg: 6000, cab: 1 });
      P('Para determinação do ICMNP é proposta uma fórmula empírica que relaciona a condição da manutenção levantada em campo perante a existência dos defeitos apontados na tabela de critérios e atribuído um valor conforme o grau de severidade das duas tabelas de valores. Desta forma, foi proposto o seguinte peso nos defeitos para valor final do ICMNP, conforme pode ser observado na fórmula abaixo:');
      P('ICMNP = 25 × P(Panela) + 30 × P(Corrugação) + 15 × P(Trilha de Roda) + 15 × P(Seção Transversal Imprópria) + 10 × P(Drenagem) + 5 × P(Excesso de Poeira)', { al: 'center', sem: true, i: true });
      C.push({ t: 'h1', x: 'ACOMPANHAMENTO, MONITORAMENTO E CONTROLE DOS EMPREENDIMENTOS' });
      var nG = 0;
      bs.filter(function (x) { return x.k3 !== '393'; }).forEach(function (x, i) {
        if (x.falta) { C.push({ t: 'h2', x: 'CONTRATO Nº ' + x.k3 }, { t: 'mao', x: 'capítulo do contrato ' + x.k3 + ' (o contrato não está no cadastro do site)' }); return; }
        var c = x.c, b = x.cd.blocos || {}, num = numCt(c);
        C.push({ t: 'h2', x: empUp(c) + ' CONTRATO Nº ' + num });
        C.push({ t: 'h3', x: 'MAPA DO CONTRATO' }, { t: 'leg', tipo: 'Figura', x: 'MAPA DE LOCALIZAÇÃO CONTRATO Nº ' + num }, { t: 'mapa', ct: x.k3 });
        C.push({ t: 'h3', x: 'LEVANTAMENTO DE CAMPO' });
        P('A seguir são apresentadas as planilhas, diagrama e gráficos contendo as informações levantadas em campo, para a realização do levantamento do ICMNP foram necessários dois avaliadores e um motorista para o veículo. Por questões de segurança o levantamento não foi realizado pelo condutor do veículo, o qual foi operado com velocidade média de 40 km/h.');
        if (b.planilha) {
          C.push({ t: 'paisagem', on: true }, { t: 'leg', x: 'PLANILHA ICM - DIAGRAMA ' + num }, { t: 'tab', m: b.planilha.m, cab: b.planilha.cab || 3 }, { t: 'paisagem', on: false });
          C.push({ t: 'tab', m: b.diagrama.m });
          nG++;
          C.push({ t: 'leg', tipo: 'Gráfico', x: 'GRÁFICOS CONTRATO Nº ' + num });
          // v447: mês com linha inválida na planilha guardada: o comparativo sairia incompleto; fica a marca no lugar dele
          var gInv = b.graficos && b.graficos.invalidos || [];
          if (gInv.length) C.push({ t: 'mao', x: 'gráficos do ICMNP do ' + num + ' (a planilha guardada de ' + gInv.map(function (m) { return mesNome(m, true); }).join(', ') + ' tem linha inválida: importe de novo)' });
          else C.push({ t: 'img', png: (function (g) { return function () { return relPng(g); }; })(b.graficos) });
          C.push({ t: 'tab', m: b.resumo.m, larg: 5600 });
        } else C.push({ t: 'mao', x: 'planilha, diagrama e gráficos do ICMNP de ' + mesNome(rf.iso, true) + ' do ' + num });
        C.push({ t: 'h3', x: 'CONSIDERAÇÕES TÉCNICAS' });
        if (x.cd.cons) P(x.cd.cons); else C.push({ t: 'mao', x: 'considerações técnicas do ' + num });
        if (x.cd.rev) P(x.cd.rev);
      });
      C.push({ t: 'h1', x: 'CONSIDERAÇÕES FINAIS' });
      // v353 (Sol): a conclusão sai dos percentuais do mês (antes era a frase fixa "trafegabilidade regular")
      P('As atividades de manutenção rodoviária, rodovias pavimentadas e não pavimentadas, são acompanhadas pela supervisão conforme os preceitos executivos do DNIT, que visam permitir aos usuários da rodovia uma trafegabilidade aceitável.');
      bs.filter(function (x) { return x.k3 !== '393' && !x.falta && x.cd.pct; }).forEach(function (x) {
        var q = x.cd.pctN, ru = q.u + q.p, pior = ru >= 50 ? 'ruim ou péssima (' + pc2(ru) + '% somados)' : q.r + ru >= 50 ? 'regular ou pior (' + pc2(q.r + ru) + '% somados)' : 'boa (' + pc2(q.b) + '%)';
        P('No contrato Nº ' + numCt(x.c) + ', o levantamento de ' + mesNome(rf.iso) + ' indica condição de trafegabilidade predominantemente ' + pior + ': ' + x.cd.pct.Bom + '% Bom, ' + x.cd.pct.Regular + '% Regular, ' + x.cd.pct.Ruim + '% Ruim e ' + x.cd.pct['Péssimo'] + '% Péssimo' +
          (ru >= 50 ? ', o que requer atenção da executora na manutenção do revestimento primário.' : '.'));
      });
      return C;
    }
    // o parágrafo das considerações técnicas do 08B (o de abertura do 05, com "percorreu" e os percentuais do mês)
    // v353 (Sol): separa a extensão do contrato dos km levantados no mês e não afirma panelas (a planilha do site não traz o defeito)
    function cons08B(c, iso, pct, kmL, de, ate, l) {
      var a = c.kmIniContrato != null ? c.kmIniContrato : c.kmIni, b = c.kmFimContrato != null ? c.kmFimContrato : c.kmFim;
      var fx = icmFaixa(c), div = (l || []).filter(function (x) { return icmHi(x) > b + 0.05 || icmLo(x) < a - 0.05; }).sort(function (x, y) { return (icmHi(y) - b) - (icmHi(x) - b); })[0];
      if (a == null || b == null || !isFinite(a) || !isFinite(b)) return '';
      var t = introTxt(c.id, iso); if (!t) return '';
      // v354 (Sol): o trecho do contrato é a referência; o levantado é a faixa da planilha do mês (de onde a onde e quantos km)
      return t.replace('procedeu visitas no', 'acompanhou o').replace(/\.$/, '') + '. No levantamento do ICMNP do mês foram avaliados ' + km(kmL) + ' km, do km ' + km(de) + ' ao km ' + km(ate) + (Math.abs((b - a) - kmL) > 0.5 ? ' (a extensão do contrato é de ' + km(Math.round((b - a) * 100) / 100) + ' km)' : '') +
        '' + '; de acordo com as informações apresentadas acima, ' +
        pct.Bom + '% do trecho encontra-se Bom, ' + pct.Regular + '% do trecho encontra-se Regular, ' + pct.Ruim + '% do trecho encontra-se Ruim e ' + pct['Péssimo'] + '% Péssimo.';
    }
    // ---------------- v359: Produto 08A escrito do zero (sup-docx.js), na ordem do 08A enviado na 46ª. Textos fixos da 46ª; a Tabela 1 (que lá era
    // desenho) foi lida do próprio desenho; critérios do IP e do IC e as fórmulas viraram tabela e texto; planilha, unifilar e considerações vêm do ICM do mês.
    var Z08A_T1 = [['230BPA1400', 'ENTR BR-422 (NOVO REPARTIMENTO)', 'RIO ARATAÚ', '301,1', '383,4', '82,3'], ['230BPA1405', 'RIO ARATAÚ', 'INÍCIO TRECHO PAVIMENTADO', '383,4', '388,4', '5'],
      ['230BPA1410', 'INÍCIO TRECHO PAVIMENTADO', 'RIO PACAJÁ (PACAJÁ)', '388,4', '406,7', '18,3'], ['230BPA1420', 'RIO PACAJÁ (PACAJÁ)', 'RIO ANAPÚ (ANAPÚ)', '406,7', '488,3', '81,6'],
      ['230BPA1440', 'RIO ANAPÚ (ANAPÚ)', 'ENTR PA-167(A)/258 (P/ SENADOR JOSÉ PORFÍRIO)', '488,3', '555,1', '66,8'], ['230BPA1460', 'ENTR PA-167(A)/258 (P/ SENADOR JOSÉ PORFÍRIO)', 'INÍCIO TRAVESSIA RIO XINGÚ (BELO MONTE)', '555,1', '563,5', '8,4'],
      ['230BPA1480', 'FIM TRAVESSIA RIO XINGÚ', 'INÍCIO DA PONTE SOBRE O CANAL DE FUGA DA UHE BELO MONTE', '563,9', '573,2', '9,3'], ['230BPA1482', 'INÍCIO DA PONTE SOBRE O CANAL DE FUGA DA UHE BELO MONTE', 'FINAL DA PONTE SOBRE O CANAL DE FUGA DA UHE BELO MONTE', '573,2', '573,8', '0,6'],
      ['230BPA1485', 'FINAL DA PONTE SOBRE O CANAL DE FUGA DA UHE BELO MONTE', 'ENTR BR-158/PA-415(A)', '573,8', '624,5', '50,7'], ['230BPA1495', 'ENTR BR-158/PA-415(A)', 'ENTR PA-415(B) (P/VITÓRIA DO XINGU)', '624,5', '626,6', '2,1'],
      ['230BPA1497', 'ENTR PA-415(B) (P/VITÓRIA DO XINGU)', 'FIM TRAVESSIA URBANA DE ALTAMIRA', '626,6', '642,2', '15,6'], ['230BPA1500', 'FIM TRAVESSIA URBANA DE ALTAMIRA', 'BRASIL NOVO', '642,2', '697,6', '55,4'],
      ['230BPA1520', 'BRASIL NOVO', 'MEDICILÂNDIA', '697,6', '741,5', '43,9'], ['230BPA1525', 'MEDICILÂNDIA', 'FIM DA PAVIMENTAÇÃO', '741,5', '743,6', '2,1']];
    function zTab1Pav() {
      var cz = '#7F7F7F', H = function (t, c, o) { var x = { c: c, t: t, b: 1, fill: cz, cor: '#FFFFFF' }; for (var q in o || {}) x[q] = o[q]; return x; }, L = [];
      L.push({ h: 18, cels: [H('BR', 0, { rs: 2 }), H('UF', 1, { rs: 2 }), H('CÓDIGO', 2, { rs: 2 }), H('SUBTRECHO', 3, { cs: 2 }), H('SEGMENTO - KM', 5, { cs: 2 }), H('EXT.', 7, { rs: 2 }), H('SUPERFÍCIE', 8, { rs: 2 }), H('FEDERAL COINCIDENTE', 9, { rs: 2 })] });
      L.push({ h: 18, cels: [H('INÍCIO', 3), H('FIM', 4), H('INÍCIO', 5), H('FIM', 6)] });
      Z08A_T1.forEach(function (x) { L.push({ h: 16, cels: [{ c: 0, t: '230' }, { c: 1, t: 'PA' }, { c: 2, t: x[0], al: 'l' }, { c: 3, t: x[1], al: 'l' }, { c: 4, t: x[2], al: 'l' }, { c: 5, t: x[3] }, { c: 6, t: x[4] }, { c: 7, t: x[5] }, { c: 8, t: 'PAV' }, { c: 9, t: '-' }] }); });
      return zTab([26, 22, 72, 108, 108, 36, 36, 32, 58, 62], L);
    }
    function zTab1TotPav() {
      var L = [['TOTAL =', '442,10', 'KM'], ['TOTAL COINCIDENTE =', '0', 'KM'], ['EXTENSÃO MENSAL =', '884,2', 'KM'], ['QUANT. MESES =', '36', 'MESES'], ['EXTENSÃO TOTAL =', '31.831,20', 'KM']].map(function (x) { return { h: 16, cels: [{ c: 0, t: x[0], b: 1, al: 'r' }, { c: 1, t: x[1] }, { c: 2, t: x[2] }] }; });
      return zTab([130, 70, 60], L);
    }
    function zTabIP() {
      var H = function (t, c, o) { var x = { c: c, t: t, b: 1, fill: '#D9D9D9' }; for (var q in o || {}) x[q] = o[q]; return x; }, L = [];
      L.push({ h: 18, cels: [H('Índice do Pavimento (IP)', 0, { cs: 5 })] });
      L.push({ h: 16, cels: [H('Patologia', 0), H('Baixo', 1), H('Médio', 2), H('Alto', 3), H('Unidade', 4)] });
      [['Panela', 'Panela < 2', '2 < Panela < 5', 'Panela > 5', 'Quantidade / km'], ['Remendo', 'Remendo < 2', '2 < Remendo < 5', 'Remendo > 5', 'Quantidade / km'],
        ['Trincamento', 'Trincamento < 10%', '10% < Trincamento < 50%', 'Trincamento > 50%', '% da área']].forEach(function (x) { L.push({ cels: x.map(function (t, k) { return { c: k, t: t }; }) }); });
      return zTab([90, 110, 130, 110, 100], L);
    }
    function zTabIC() {
      var H = function (t, c, o) { var x = { c: c, t: t, b: 1, fill: '#D9D9D9' }; for (var q in o || {}) x[q] = o[q]; return x; }, L = [];
      L.push({ h: 18, cels: [H('Índice da Conservação (IC)', 0, { cs: 4 })] });
      L.push({ h: 16, cels: [H('Serviço', 0), H('Bom', 1), H('Regular', 2), H('Ruim', 3)] });
      [['Roçada', 'Vegetação rasteira com altura máxima de 30 cm', 'Vegetação acima de 30 cm, mas que não afeta a visibilidade da sinalização vertical', 'Vegetação alta que afeta a visibilidade da sinalização vertical'],
        ['Drenagem', 'Dispositivos superficiais íntegros e caiados', 'Dispositivos superficiais com quebras localizadas e sem caiação', 'Dispositivos quebrados ou ausentes'],
        ['Sinalização', 'Elementos verticais e horizontais visíveis e em boas condições', 'Elementos verticais e horizontais parcialmente faltantes e desgastados', 'Elementos verticais e horizontais faltantes e desgastados']].forEach(function (x) {
        L.push({ cels: x.map(function (t, k) { return { c: k, t: t }; }) });
      });
      return zTab([90, 150, 150, 150], L);
    }
    // as considerações de cada contrato: o texto da 46ª (trecho do contrato) e o que o levantamento do mês mostra (km nos dois sentidos, ICM médio e classes)
    function cons08A(c, iso, l) {
      var t = introTxt(c.id, iso); if (!t) return '';
      var rs = icmRes(l), md = icmMedia(l, 4), kC = 0, kD = 0;
      l.forEach(function (x) { if (x[0] === 'D') kD += Number(x[3]) || 0; else kC += Number(x[3]) || 0; });
      var de = Math.min.apply(null, l.map(icmLo)), ate = Math.max.apply(null, l.map(icmHi));
      return t.replace('procedeu visitas no', 'percorreu o').replace(/\.$/, '') + '. No levantamento do ICM do mês, do km ' + km(de) + ' ao km ' + km(ate) + ', foram avaliados ' + km(Math.round(rs.tot * 100) / 100) + ' km' +
        (kC && kD ? ' (' + km(Math.round(kC * 100) / 100) + ' km no sentido crescente e ' + km(Math.round(kD * 100) / 100) + ' km no decrescente)' : '') + ', com ICM médio de ' + n1(md) + ' (' + icmClasse(md)[2] + '); ' +
        pc2(rs.pc.b) + '% da extensão avaliada encontra-se Bom, ' + pc2(rs.pc.r) + '% Regular, ' + pc2(rs.pc.u) + '% Ruim e ' + pc2(rs.pc.p) + '% Péssimo.';
    }
    function corpo08A(bs, rf) {
      var M = MES_UP(rf.iso), A = rf.iso.slice(0, 4), C = [], P = function (x, o) { var it = { t: 'p', x: x }; for (var q in o || {}) it[q] = o[q]; C.push(it); };
      var cts = bs.filter(function (x) { return x.k3 !== '393'; }), un = bs.filter(function (x) { return x.k3 === '393' && x.cd && x.cd.blocos && x.cd.blocos.planilha && x.cd.blocos.planilha.n != null; })[0];
      C.push({ t: 'h1', x: 'APRESENTAÇÃO' });
      P('O ' + rf.n + 'º Relatório Mensal do Produto 8A foi elaborado pelo CONSÓRCIO MAGNA – ENECON - MAGNA ENGENHARIA LTDA - ENECON ENGENHARIA LTDA, em atendimento ao contrato 02 00393/2022, firmado com o DEPARTAMENTO NACIONAL DE INFRAESTRUTURA DE TRANSPORTES – DNIT – SUPERINTENDÊNCIA REGIONAL DO ESTADO DO PARÁ, visando atender ao Relatório Técnico 8A, que, de periodicidade mensal, deve conter as informações detalhadas das ações desenvolvidas na Atividade A.8.1 e A.8.2, relativas aos levantamentos de obtenção do Índice da Condição de Manutenção da Malha Rodoviária Pavimentada (ICM) e da Malha Rodoviária não Pavimentada (ICMNP). As informações incluídas no relatório deverão contemplar os principais requisitos exigidos na Instrução Normativa vigente.');
      var as = zAssin(Z08B_RESP);
      if (as) C.push({ t: 'img', png: as, larg: 2600, opcional: 'assinatura de ' + Z08B_RESP, pend: 'assinatura de ' + Z08B_RESP });
      else C.push({ t: 'mao', x: 'assinatura de ' + Z08B_RESP + ' (a imagem guardada só entra quando o Administrador monta o relatório)' });
      C.push({ t: 'p', x: '_______________________________________________\n' + Z08B_RESP + '\nENGENHEIRO CIVIL', al: 'center', sem: true });
      C.push({ t: 'h2', x: 'DADOS DO RELATÓRIO' });
      P('Nº Relatório: RMP8A – ' + rf.n + 'º', { sem: true, b: true });
      C.push({ t: 'lista', itens: ['Nº Contrato: 02 00393 / 2022', 'Período: ' + M + '/' + A, 'Objetivo: Relatório de Levantamento do Índice de Condição da Manutenção da Malha Rodoviária Pavimentada – ICM – Produto 8A.'], marca: '✓' });
      var lev = cts.filter(function (x) { return !x.falta && x.cd.kmLev; }), tot = lev.reduce(function (a, x) { return a + x.cd.kmLev; }, 0);
      P('Em ' + M + ' de ' + A + ', a equipe técnica do consórcio MAGNA - ENECON realizou o levantamento do ICM da malha pavimentada do Lote Único' + (lev.length ? ', com ' + km(Math.round(tot * 100) / 100) + ' km avaliados nos dois sentidos, nos contratos ' + lev.map(function (x) { return 'Nº ' + numCt(x.c); }).join(', ').replace(/, ([^,]*)$/, ' e $1') : '') + '.');
      var fL = msLevFrase(rf, '08A'); if (fL) P(fL);   // v437
      P('Na tabela seguinte serão apresentados os trechos rodoviários constantes no Edital Pregão Eletrônico nº 051/2022 - DNIT aos serviços de Supervisão, Lote Único.');
      C.push({ t: 'leg', x: 'RESUMO SEGMENTOS RODOVIÁRIOS RODOVIAS PAVIMENTADA LOTE ÚNICO' }, { t: 'tab', m: zTab1Pav(), cab: 2 }, { t: 'tab', m: zTab1TotPav(), larg: 3900 });
      C.push({ t: 'h2', x: 'ESCOPO DO SERVIÇO DE SUPERVISÃO' }, { t: 'h3', x: 'PRODUTO 8A – LEVANTAMENTO DO ÍNDICE DE CONDIÇÃO DA MANUTENÇÃO DA MALHA RODOVIÁRIA PAVIMENTADA – ICM' }, { t: 'h3', x: 'DESCRIÇÃO DO PRODUTO' });
      P('O Relatório Técnico 8A contém informações detalhadas das ações desenvolvidas na Atividade A.8.1, relativas aos levantamentos expeditos de obtenção do Índice de Condição de Manutenção da Malha Rodoviária Pavimentada, assim como os critérios de cálculo das avaliações do IP, IC e de cálculo e de classificação do ICM.');
      C.push({ t: 'h2', x: 'RECURSOS MOBILIZADOS' }, { t: 'h3', x: 'PRODUTO 8A - LEVANTAMENTO DO ÍNDICE DE CONDIÇÃO DA MANUTENÇÃO DA MALHA RODOVIÁRIA PAVIMENTADA – ICM' });
      P('As inspeções técnicas realizadas em campo, visando a supervisão das atividades de conservação e manutenção rodoviária, em Rodovias Pavimentadas, são realizadas por engenheiros e técnicos com experiência significativa no ramo rodoviário, em particular nos contratos de manutenção e restauração. Os profissionais possuem, atualmente, conhecimento detalhado sobre os trechos contratados, identificando não conformidades dos elementos rodoviários e problemas potenciais que possam comprometer a segurança do tráfego e a integridade do corpo estradal.');
      C.push({ t: 'h1', x: 'PANORAMA E CARACTERÍSTICAS DOS EMPREENDIMENTOS' }, { t: 'h2', x: 'IDENTIFICAÇÃO DOS CONTRATOS DAS OBRAS E PROJETOS' });
      P('Os contratos do Lote Único de Supervisão englobam ações de manutenção e de restauração rodoviária, seja na malha pavimentada, seja na malha não pavimentada. As atividades de manutenção estão divididas em Contratos de Manutenção do tipo “PATO” – Plano Anual de Trabalho e Orçamento e Reconstrução.');
      P('A seguir é apresentada a relação dos contratos fiscalizados por este Consórcio, Lote Único.');
      C.push({ t: 'paisagem', on: true }, { t: 'leg', x: 'IDENTIFICAÇÃO DOS CONTRATOS SUPERVISIONADOS' }, { t: 'tab', m: relModMestra(rf.iso), cab: 5 });
      if (!supCts(rf.iso).every(ctX)) C.push({ t: 'mao', x: 'na lista mestra, os contratos ' + supCts(rf.iso).filter(function (id) { return !ctX(id); }).map(function (id) { return id.replace('ct-', ''); }).join(', ') + ' (não estão no cadastro do site)' });
      C.push({ t: 'h2', x: 'MAPA DA MALHA REFERENCIAL U.L. ALTAMIRA LOTE ÚNICO' });
      P('No mapa da figura a seguir, visualiza-se, no contexto nacional e estadual, a inserção dos segmentos rodoviários pertencentes ao Lote Único de Supervisão.');
      C.push({ t: 'leg', tipo: 'Figura', x: 'MAPA DE LOCALIZAÇÃO CONTRATO Nº 02 00393/2022' }, { t: 'mapa', ct: '393' }, { t: 'paisagem', on: false });
      C.push({ t: 'h2', x: 'CRITÉRIOS DE AVALIAÇÃO – RODOVIA PAVIMENTADA' });
      P('O Índice de Condição de Manutenção (ICM) é calculado através da ponderação dos resultados do Índice do Pavimento (IP) e do Índice da Conservação (IC).');
      P('A seguir são expostos os critérios para avaliação do IP e do IC, respectivamente.');
      C.push({ t: 'leg', x: 'CRITÉRIOS PARA AVALIAÇÃO DO ÍNDICE DE PAVIMENTO' }, { t: 'tab', m: zTabIP(), cab: 2 });
      C.push({ t: 'leg', x: 'CRITÉRIOS PARA AVALIAÇÃO DO ÍNDICE DA CONSERVAÇÃO' }, { t: 'tab', m: zTabIC(), cab: 2 });
      P('As tabelas a seguir expõem os valores adotados de acordo com a frequência da ocorrência.');
      var vals = function (cab, linhas) {
        var L = [{ h: 16, cels: [{ c: 0, t: '' }].concat(cab.map(function (t, k) { return { c: k + 1, t: t, b: 1, fill: '#D9D9D9' }; })) }];
        linhas.forEach(function (t) { L.push({ h: 16, cels: [{ c: 0, t: t, al: 'l' }, { c: 1, t: '0,25' }, { c: 2, t: '0,50' }, { c: 3, t: '1,00' }] }); });
        return zTab([170, 80, 80, 80], L);
      };
      C.push({ t: 'leg', x: 'VALORES A SEREM UTILIZADOS DE ACORDO COM A FREQUÊNCIA DA OCORRÊNCIA RELACIONADAS AO ÍNDICE DE PAVIMENTAÇÃO' }, { t: 'tab', m: vals(['BAIXO', 'MÉDIO', 'ALTO'], ['PANELA', 'REMENDO', 'TRINCAMENTO']), larg: 6000, cab: 1 });
      C.push({ t: 'leg', x: 'VALORES A SEREM UTILIZADOS DE ACORDO COM O NÍVEL DE CONSERVAÇÃO' }, { t: 'tab', m: vals(['BOM', 'REGULAR', 'RUIM'], ['ROÇADA', 'DRENAGEM', 'SINALIZAÇÃO']), larg: 6000, cab: 1 });
      P('O cálculo do IP e do IC foi realizado por meio das multiplicações dos valores obtidos por km por seus pesos. As fórmulas para obtenção dos valores de IP e de IC foram fornecidas pela Instrução de Serviço retro citada e são demonstradas a seguir.');
      P('IP = P(Panelas) × 50 + P(Remendos) × 30 + P(Trincamento) × 20', { al: 'center', sem: true, i: true });
      P('IC = P(Roçada) × 30 + P(Drenagem) × 20 + P(Sinalização) × 50', { al: 'center', sem: true, i: true });
      P('O valor do ICM, como citado anteriormente, é obtido pela multiplicação dos valores obtidos para IP e IC por seus respectivos fatores, de acordo com a Resolução Nº 5, de 27 de abril de 2022. A obtenção do valor do ICM é realizada por meio da seguinte fórmula:');
      P('ICM = IP × 0,70 + IC × 0,30', { al: 'center', sem: true, b: true });
      C.push({ t: 'h1', x: 'ACOMPANHAMENTO, MONITORAMENTO E CONTROLE DOS EMPREENDIMENTOS' });
      cts.forEach(function (x) {
        if (x.falta) { C.push({ t: 'h2', x: 'CONTRATO Nº ' + x.k3 }, { t: 'mao', x: 'capítulo do contrato ' + x.k3 + ' (o contrato não está no cadastro do site)' }); return; }
        var c = x.c, b = x.cd.blocos || {}, num = numCt(c);
        C.push({ t: 'h2', x: empUp(c) + ' – CONTRATO Nº ' + num });
        C.push({ t: 'h3', x: 'MAPA DO CONTRATO' }, { t: 'leg', tipo: 'Figura', x: 'MAPA DE LOCALIZAÇÃO CONTRATO Nº ' + num }, { t: 'mapa', ct: x.k3 });
        C.push({ t: 'h3', x: 'LEVANTAMENTO DE CAMPO' });
        if (!x.cd.semLev) P('A seguir são apresentadas as planilhas contendo as informações levantadas em campo. Para a realização do levantamento do ICM foram necessários dois avaliadores e um motorista para o veículo. A partir do levantamento é gerada a planilha a seguir. Por questões de segurança, o levantamento não foi realizado pelo condutor do veículo, o qual foi operado com velocidade média de 80 km/h.');
        var fx = icmFaixa(c), trecho = 'do km ' + km(fx[0]) + ' ao km ' + km(fx[1]);
        if (x.cd.semLev) P('Não há levantamento do ICM registrado no ICMWeb na competência de ' + mesNome(rf.iso) + ' para o trecho deste contrato (' + trecho + ').');
        else if (b.planilha) C.push({ t: 'paisagem', on: true }, { t: 'leg', x: 'PLANILHA ICM - DIAGRAMA ' + num }, { t: 'tab', m: b.planilha.m, cab: b.planilha.cab || 3 }, { t: 'paisagem', on: false });
        else C.push({ t: 'mao', x: 'planilha do ICM de ' + mesNome(rf.iso, true) + ' do ' + num });
        C.push({ t: 'h3', x: 'CONSIDERAÇÕES TÉCNICAS' });
        if (x.cd.semLev) P('Sem levantamento do ICM registrado no ICMWeb na competência de ' + mesNome(rf.iso) + ' no trecho do contrato Nº ' + num + ' (' + trecho + ').');
        else if (x.cd.cons) P(x.cd.cons); else C.push({ t: 'mao', x: 'considerações técnicas do ' + num });
        if (x.cd.rev) P(x.cd.rev);
      });
      C.push({ t: 'h1', x: 'UNIFILAR GERENCIAL' });
      P('A seguir é apresentado o diagrama unifilar do trecho levantado, com a classe de cada km dada pelo pior dos dois sentidos. Os dados são obtidos no servidor do DNIT, no site: https://icmweb.labtrans.ufsc.br/unifilar');
      if (un && un.cd.lacunas && un.cd.lacunas.length) P((un.cd.lacunas.length > 1 ? 'Os trechos ' : 'O trecho ') + un.cd.lacunas.map(function (g) { return 'do km ' + Math.round(g[0]) + ' ao km ' + Math.round(g[1]); }).join(', ').replace(/, ([^,]*)$/, ' e $1') + (un.cd.lacunas.length > 1 ? ' não têm' : ' não tem') + ' levantamento registrado no ICMWeb na competência e não ' + (un.cd.lacunas.length > 1 ? 'aparecem' : 'aparece') + ' no unifilar.');
      if (un && un.cd.fora && un.cd.fora.km.length) P('O unifilar traz todos os km levantados no mês. ' + (un.cd.fora.km.length > 1 ? 'Os km ' : 'O km ') + un.cd.fora.km.join(', ').replace(/, ([^,]*)$/, ' e $1') + (un.cd.fora.km.length > 1 ? ' aparecem' : ' aparece') + ' só aqui (' + km(Math.round(un.cd.fora.ext * 100) / 100) + ' km somados nos dois sentidos): o meio de cada um fica fora das faixas dos contratos dos capítulos acima.');
      if (un && un.cd.revFora) P(un.cd.revFora);
      if (un) C.push({ t: 'leg', x: 'UNIFILAR GERENCIAL – ' + M + '/' + A }, { t: 'tab', m: un.cd.blocos.planilha.m, cab: 2, larg: 7000 });
      else C.push({ t: 'mao', x: 'unifilar gerencial de ' + mesNome(rf.iso, true) });
      C.push({ t: 'h1', x: 'CONSIDERAÇÕES FINAIS' });
      P('As atividades de manutenção rodoviária, rodovias pavimentadas e não pavimentadas, são acompanhadas pela supervisão conforme os preceitos executivos do DNIT, que visam permitir aos usuários da rodovia uma trafegabilidade aceitável.');
      var semL = cts.filter(function (x) { return !x.falta && x.cd.semLev; });
      if (semL.length) P('Sem levantamento do ICM registrado no ICMWeb na competência de ' + mesNome(rf.iso) + ' no' + (semL.length > 1 ? 's contratos' : ' contrato') + ' ' + semL.map(function (x) { return 'Nº ' + numCt(x.c); }).join(', ').replace(/, ([^,]*)$/, ' e $1') + '.');
      lev.forEach(function (x) {
        var q = x.cd.pctN, ru = q.u + q.p, pior = ru >= 50 ? 'ruim ou péssima (' + pc2(ru) + '% somados)' : q.r + ru >= 50 ? 'regular ou pior (' + pc2(q.r + ru) + '% somados)' : 'boa (' + pc2(q.b) + '%)';
        P('No contrato Nº ' + numCt(x.c) + ', o levantamento de ' + mesNome(rf.iso) + ' indica condição predominantemente ' + pior + ': ' + pc2(q.b) + '% Bom, ' + pc2(q.r) + '% Regular, ' + pc2(q.u) + '% Ruim e ' + pc2(q.p) + '% Péssimo da extensão avaliada' +
          (ru >= 50 ? ', o que requer atenção da executora na manutenção do pavimento e da conservação.' : '.'));
      });
      return C;
    }
    // ---------------- v361: Produtos 05A e 05B escritos do zero, na ordem dos enviados na 46ª. Fotos (ficha DNIT de antes/durante/depois), diário
    // de obra e ensaios são páginas da construtora: entram como anexo do PDF final. Quadro de NC vem das não conformidades do site.
    var Z05_TIT = { '05A': 'RELATÓRIO DE SUPERVISÃO DA EXECUÇÃO DAS OBRAS E SERVIÇOS DE CONSERVAÇÃO INTEGRANTES DAS AÇÕES DE MANUTENÇÃO EM RODOVIAS PAVIMENTADAS',
      '05B': 'RELATÓRIO DE SUPERVISÃO DA EXECUÇÃO DAS OBRAS E SERVIÇOS DE CONSERVAÇÃO INTEGRANTES DAS AÇÕES DE MANUTENÇÃO EM RODOVIAS NÃO PAVIMENTADAS' };
    // as NC do contrato que já estavam abertas no fim do mês (as sem data entram, avisadas); a situação é a do site no dia da montagem
    function ncDoMes(cid, iso) {
      var fim = mesSoma(iso, 1).slice(0, 8) + '01', l = api.ncLista ? api.ncLista(cid) || [] : [];
      return l.filter(function (x) { return !x.desde || x.desde < fim; });
    }
    function zTabNc(l) {
      var H = function (t, c) { return { c: c, t: t, b: 1, fill: '#D9D9D9' }; }, L = [{ h: 18, cels: [H('Local', 0), H('km', 1), H('Serviço', 2), H('Não conformidade', 3), H('Aberta desde', 4), H('Situação', 5)] }];
      l.forEach(function (x) { L.push({ cels: [{ c: 0, t: x.local, al: 'l' }, { c: 1, t: x.km }, { c: 2, t: x.servico, al: 'l' }, { c: 3, t: (x.oque || '—') + (x.pri ? ' (prioridade)' : ''), al: 'l' }, { c: 4, t: x.desde ? dBr(x.desde) : 'sem data' }, { c: 5, t: x.sit + (x.ci ? ', correção informada' : '') }] }); });
      return zTab([80, 70, 90, 150, 60, 70], L);
    }
    function zTab1Tot05(pav) {
      var L = [['TOTAL', pav ? '442,10 KM' : '256,00 KM'], ['INÍCIO', pav ? 'KM 301,1' : 'KM 743,6'], ['FIM', pav ? 'KM 743,6' : 'KM 999,6']].map(function (x) { return { h: 16, cels: [{ c: 0, t: x[0], b: 1, al: 'l' }, { c: 1, t: x[1], al: 'r' }] }; });
      L.push({ h: 16, cels: [{ c: 0, cs: 2, t: pav ? 'TRECHO PAVIMENTADO' : 'TRECHO NÃO-PAVIMENTADO', b: 1, fill: '#D9D9D9' }] });
      return zTab([90, 90], L);
    }
    function corpo05(prod, bs, rf) {
      var M = MES_UP(rf.iso), A = rf.iso.slice(0, 4), C = [], P = function (x, o) { var it = { t: 'p', x: x }; for (var q in o || {}) it[q] = o[q]; C.push(it); };
      var pav = prod === '05A', n5 = pav ? '5A' : '5B', cts = bs.filter(function (x) { return x.k3 !== '393'; }), hj = new Date(), hoje = hj.getFullYear() + '-' + String(hj.getMonth() + 1).padStart(2, '0') + '-' + String(hj.getDate()).padStart(2, '0');
      C.push({ t: 'h1', x: 'APRESENTAÇÃO' });
      P('O ' + rf.n + 'º Relatório Mensal do Produto ' + n5 + ' foi elaborado pelo CONSÓRCIO MAGNA – ENECON - MAGNA ENGENHARIA LTDA - ENECON ENGENHARIA LTDA, em atendimento ao contrato 02 00393/2022, firmado com o DEPARTAMENTO NACIONAL DE INFRAESTRUTURA DE TRANSPORTES – DNIT – SUPERINTENDÊNCIA REGIONAL DO ESTADO DO PARÁ, visando atender aos Relatórios Técnicos dos produtos 05A e 05B, que, de periodicidade mensal, devem conter as informações detalhadas das ações desenvolvidas nas Atividades A.5.1 e A.5.2, relativas à Supervisão e Apoio à Fiscalização de Obras de Conservação em rodovias pavimentadas ou não pavimentadas.');
      var as = zAssin(Z08B_RESP);
      if (as) C.push({ t: 'img', png: as, larg: 2600, opcional: 'assinatura de ' + Z08B_RESP, pend: 'assinatura de ' + Z08B_RESP });
      else C.push({ t: 'mao', x: 'assinatura de ' + Z08B_RESP + ' (a imagem guardada só entra quando o Administrador monta o relatório)' });
      C.push({ t: 'p', x: '_______________________________________________\n' + Z08B_RESP + '\nENGENHEIRO CIVIL', al: 'center', sem: true });
      C.push({ t: 'h2', x: 'DADOS DO RELATÓRIO' });
      P('Nº Relatório: RMP' + n5 + ' – ' + rf.n + 'º', { sem: true, b: true });
      C.push({ t: 'lista', itens: ['Nº Contrato: 02 00393 / 2022', 'Período: ' + M + '/' + A, 'Objetivo: Relatório de Supervisão das ações de Manutenção e Restauração Rodoviária – Supervisão da Execução das Obras de Conservação Integrantes das Ações de Manutenção Rodoviária – Produto ' + n5 + '.'], marca: '✓' });
      P('Em ' + M + ' de ' + A + ', a equipe técnica do consórcio MAGNA - ENECON percorreu a malha ' + (pav ? 'pavimentada' : 'não pavimentada') + ' supervisionada do Lote Único, realizando o levantamento das condições da manutenção do trecho.');
      P('Na tabela seguinte serão apresentados os trechos rodoviários constantes no Edital Pregão Eletrônico nº 051/2022 - DNIT aos serviços de Supervisão, Lote Único.');
      if (pav) C.push({ t: 'leg', x: 'RESUMO SEGMENTOS RODOVIÁRIOS PAVIMENTADOS LOTE ÚNICO - PA' }, { t: 'tab', m: zTab1Pav(), cab: 2 }, { t: 'tab', m: zTab1Tot05(true), larg: 2700 });
      else C.push({ t: 'leg', x: 'RESUMO SEGMENTOS RODOVIÁRIOS NÃO PAVIMENTADOS LOTE ÚNICO - PA' }, { t: 'tab', m: zTab1Npav(), cab: 2 }, { t: 'tab', m: zTab1Tot05(false), larg: 2700 });   // v362 (Neon): sem a extensão mensal do 08
      C.push({ t: 'h2', x: 'ESCOPO DO SERVIÇO DE SUPERVISÃO' }, { t: 'h3', x: 'PRODUTO ' + n5 + ' - SUPERVISÃO DA EXECUÇÃO DAS OBRAS DE CONSERVAÇÃO INTEGRANTES DAS AÇÕES DA MANUTENÇÃO RODOVIÁRIA' });
      P('Relatório do Produto:', { sem: true, b: true });
      C.push({ t: 'lista', itens: ['O Relatório Técnico ' + n5 + ' contém informações detalhadas das ações desenvolvidas, relativas à Supervisão da Execução das Obras e Serviços de Conservação Integrantes das Ações de Manutenção em Rodovias ' + (pav ? 'Pavimentadas' : 'Não Pavimentadas') + ', no que se refere à Conservação Rodoviária (PATO);',
        'O Relatório contém informações detalhadas por rodovia da situação constatada quando da inspeção realizada, quanto à condição.'] });
      C.push({ t: 'h2', x: 'IDENTIFICAÇÃO DOS CONTRATOS SUPERVISIONADOS' });
      P('Os contratos do Lote Único de Supervisão englobam ações de manutenção e de restauração rodoviária, seja na malha pavimentada, seja na malha não pavimentada.');
      P('As atividades de manutenção estão divididas em Contratos de Manutenção do tipo “PATO” – Plano Anual de Trabalho e Orçamento e Reconstrução.');
      P('A seguir é apresentada a relação dos contratos fiscalizados por este Consórcio, Lote Único.');
      C.push({ t: 'paisagem', on: true }, { t: 'leg', x: 'IDENTIFICAÇÃO DOS CONTRATOS SUPERVISIONADOS' }, { t: 'tab', m: relModMestra(rf.iso), cab: 5 });
      if (!supCts(rf.iso).every(ctX)) C.push({ t: 'mao', x: 'na lista mestra, os contratos ' + supCts(rf.iso).filter(function (id) { return !ctX(id); }).map(function (id) { return id.replace('ct-', ''); }).join(', ') + ' (não estão no cadastro do site)' });
      C.push({ t: 'paisagem', on: false });
      var nNc = 0, ctsNc = [], nSei = [], fSei = 0, sSei = 0;
      cts.forEach(function (x) {
        if (x.falta) { C.push({ t: 'h1', x: 'CONTRATO Nº ' + x.k3 }, { t: 'mao', x: 'capítulo do contrato ' + x.k3 + ' (o contrato não está no cadastro do site)' }); return; }
        var c = x.c, cd = x.cd, num = numCt(c);
        C.push({ t: 'h1', x: empUp(c) + ' – CONTRATO Nº ' + num });
        C.push({ t: 'h2', x: 'MAPA DO CONTRATO' }, { t: 'leg', tipo: 'Figura', x: 'MAPA DE LOCALIZAÇÃO CONTRATO Nº ' + num }, { t: 'mapa', ct: x.k3 });
        C.push({ t: 'h2', x: 'SERVIÇOS EXECUTADOS' });
        if (cd.intro) P(cd.intro.replace('procedeu visitas no', 'percorreu o')); else C.push({ t: 'mao', x: 'trecho do contrato ' + num + ' (km, SNV e extensão: a ficha do contrato não tem o km)' });
        if (cd.servicos && cd.servicos.length) { P('Verificou-se que foram executados no mês de ' + M + ' os serviços de:'); C.push({ t: 'lista', itens: limpaServ(cd.servicos).map(function (t, i, l) { return t + (i < l.length - 1 ? ';' : '.'); }) }); }
        else if (!cd.sei) C.push({ t: 'mao', x: 'serviços executados em ' + mesNome(rf.iso, true) + ' no ' + num + ' (Textos do mês)' });
        if (cd.sei) {   // v435: fora do SEI, o aviso e o que fica para o relatório seguinte; sem os capítulos do diário e do controle tecnológico
          nSei.push(num); if (cd.sei.foto) fSei++; if (!cd.sei.serv) sSei++;
          P(seiTxt(cd.sei.serv, cd.sei.foto)); C.push({ t: 'lista', itens: seiItens(cd.sei.serv, cd.sei.foto).map(function (t, i, l) { return t + (i < l.length - 1 ? ';' : '.'); }) });
        }
        if (!cd.sei || cd.sei.foto) C.push({ t: 'h2', x: 'REGISTRO FOTOGRÁFICO' }, { t: 'anexo', nome: cd.sei ? 'Registro fotográfico dos semanais' : 'Registro fotográfico', ct: x.k3, det: cd.sei ? 'As folhas de fotos dos relatórios semanais do mês entram aqui no PDF final.' : 'As fichas de fotos do mês (antes, durante e depois) entram aqui no PDF final.' });
        if (!cd.sei) {
        C.push({ t: 'h2', x: 'DIÁRIO DE OBRA' });
        P('O diário de atividades é utilizado para os principais acontecimentos de uma atividade, pois nele são registradas informações dos serviços executados, condições do tempo, ocorrência de acidentes, disponibilidade de recursos tanto pessoal quanto de maquinário de uma obra e todos os imprevistos ocorridos, como por exemplo, uma tempestade ou quebra de um equipamento.');
        P('O diário de atividades é uma importante fonte de informações, pois pode contribuir para a gestão do contrato e esclarecer possíveis conflitos.');
        P('O presente documento foi elaborado com base na norma DNIT 097/2007 – PRO: ELABORAÇÃO DE DIÁRIO DE OBRA DO DNIT PROCEDIMENTO.');
        C.push({ t: 'anexo', nome: 'Diário de obra', ct: x.k3, det: 'Os registros do diário de obra (RDO) do mês entram aqui no PDF final.' });
        C.push({ t: 'h2', x: 'CONTROLE TECNOLÓGICO' });
        if (cd.ctrl === 'nao') P('Não houve serviços que necessitem de controle tecnológico.');
        else if (cd.ctrl === 'sim') C.push({ t: 'anexo', nome: 'Controle tecnológico', ct: x.k3, det: 'Os ensaios do mês entram aqui no PDF final.' });
        else C.push({ t: 'mao', x: 'controle tecnológico de ' + mesNome(rf.iso, true) + ' no ' + num + ': marque nos Textos do mês se houve ensaios' });
        }
        C.push({ t: 'h2', x: 'QUADRO DE NÃO CONFORMIDADE' });
        var nc = cd.ncs || [], semD = nc.filter(function (y) { return !y.desde; }).length;
        if (nc.length) {
          nNc += nc.length; ctsNc.push(num);
          P('O quadro a seguir traz as não conformidades registradas pela supervisão no trecho do contrato que seguem abertas ou em correção em ' + dBr(hoje) + ' e que foram abertas até o fim de ' + mesNome(rf.iso) + '. As já encerradas nessa data não constam.' +
            (semD ? ' ' + (semD > 1 ? semD + ' delas não têm' : 'Uma delas não tem') + ' a data de abertura registrada.' : ''));
          C.push({ t: 'leg', x: 'NÃO CONFORMIDADES – CONTRATO Nº ' + num }, { t: 'tab', m: zTabNc(nc), cab: 1 });
        } else P('Em ' + dBr(hoje) + ', não há não conformidade aberta ou em correção registrada pela supervisão no trecho do contrato com abertura até o fim de ' + mesNome(rf.iso) + '.');
        (cd.compl || []).forEach(function (k) {   // v435: o que ficou de um mês anterior e entra neste relatório
          var li = seiLista(k.itens);
          C.push({ t: 'h2', x: 'COMPLEMENTO DO MÊS DE ' + mesNome(k.mes).toUpperCase() });
          P('A medição de ' + mesNome(k.mes) + ', que não estava disponível no Sistema Eletrônico de Informações (SEI) quando o relatório daquele mês foi elaborado, é complementada neste relatório com: ' + li.charAt(0).toLowerCase() + li.slice(1) + '.');
          C.push({ t: 'anexo', nome: seiAnx(k.mes), ct: x.k3, det: 'As páginas de ' + mesNome(k.mes) + ' que ficaram pendentes entram aqui no PDF final.' });
        });
      });
      C.push({ t: 'h1', x: 'CONSIDERAÇÕES FINAIS' });
      if (nSei.length) {   // v435
        var todosS = nSei.length === cts.filter(function (x) { return !x.falta; }).length;
        P('A partir dos dados apresentados no presente relatório, os contratos supervisionados em andamento ' + (todosS && sSei === nSei.length ? 'foram acompanhados no mês pela supervisão' : 'executaram no mês os serviços listados nos respectivos capítulos, acompanhados pela supervisão') + ' por meio de visitas ao trecho' +
          (todosS ? (fSei === nSei.length ? ' e registro fotográfico.' : fSei ? ' e registro fotográfico, quando aplicável.' : '.') : ', registro fotográfico, diário de obra e controle tecnológico, quando aplicável.'));
        P((nSei.length > 1 ? 'Nos contratos ' : 'No contrato ') + nSei.map(function (n) { return 'Nº ' + n; }).join(', ').replace(/, ([^,]*)$/, ' e $1') + (nSei.length > 1 ? ', cujas medições ainda não estavam disponíveis' : ', cuja medição ainda não estava disponível') + ' no Sistema Eletrônico de Informações (SEI), os itens indicados ' + (nSei.length > 1 ? 'em cada capítulo' : 'no capítulo') + ' serão apresentados no relatório subsequente.');
      } else
      P('A partir dos dados apresentados no presente relatório, os contratos supervisionados em andamento executaram no mês os serviços listados em cada capítulo, acompanhados pela supervisão por meio de visitas ao trecho, registro fotográfico, diário de obra' + (pav ? '' : '') + ' e controle tecnológico, quando aplicável.');
      P(nNc ? 'Em ' + dBr(hoje) + ', ' + (nNc > 1 ? 'seguem abertas ou em correção ' + nNc + ' não conformidades' : 'segue aberta ou em correção 1 não conformidade') + ' no' + (ctsNc.length > 1 ? 's contratos ' : ' contrato ') + ctsNc.map(function (n) { return 'Nº ' + n; }).join(', ').replace(/, ([^,]*)$/, ' e $1') + ', ' + (ctsNc.length > 1 ? 'detalhadas nos quadros de cada capítulo' : (nNc > 1 ? 'detalhadas no quadro do capítulo' : 'detalhada no quadro do capítulo')) + ', em acompanhamento pela supervisão.'
        : 'Em ' + dBr(hoje) + ', não há não conformidade aberta ou em correção registrada pela supervisão nos contratos deste produto com abertura até o fim de ' + mesNome(rf.iso) + '.');
      return C;
    }
    // ---------------- v364: Produto 02 escrito do zero, na ordem do enviado na 46ª. As Tabelas 3 a 15 (modelo da ficha, legenda e critérios
    // de avaliação) eram imagens coladas: aqui são tabelas do Word, com o texto transcrito (e os erros de digitação corrigidos).
    var Z02_TIT = 'RELATÓRIO DE ACOMPANHAMENTO TÉCNICO, AMBIENTAL E CONTROLE DE OBRAS';
    var Z02_CRIT = [
      ['CONDIÇÕES TÉCNICAS E OPERACIONAIS (SERVIÇOS E PRAZOS)', 'SERVIÇOS E PRAZOS', ['Não há controle do desenvolvimento da obra e a execução de todos os serviços encontram-se fora dos prazos pré-estabelecidos.', 'Não há adequado controle do desenvolvimento da obra e a execução de alguns serviços essenciais encontra-se fora dos prazos pré-estabelecidos.', 'Há controle do desenvolvimento da obra e apenas a execução de alguns serviços não essenciais encontra-se fora dos prazos pré-estabelecidos.', 'Há controle do desenvolvimento da obra e a execução de todos os serviços encontra-se dentro dos prazos pré-estabelecidos.']],
      ['CONDIÇÕES TÉCNICAS E OPERACIONAIS (EQUIPE TÉCNICA)', 'EQUIPE TÉCNICA', ['Não há acompanhamento e/ou disponibilidade de equipe técnica para atender à demanda da obra.', 'Há acompanhamento e/ou disponibilidade parcial de equipe técnica, porém não atende à demanda da obra.', 'Há acompanhamento e/ou disponibilidade parcial de equipe técnica, porém atende à demanda da obra.', 'Há acompanhamento e total disponibilidade de equipe técnica para atender à demanda da obra.']],
      ['CONDIÇÕES TÉCNICAS E OPERACIONAIS (EQUIPAMENTOS)', 'EQUIPAMENTOS', ['Não há disponibilidade de equipamentos para atender à demanda da obra.', 'Há disponibilidade parcial de equipamentos e/ou os equipamentos disponíveis estão em péssimo estado. Com isso, não atende à demanda da obra.', 'Há disponibilidade parcial de equipamentos e/ou os equipamentos disponíveis estão em péssimo estado, porém, atende à demanda da obra.', 'Há total disponibilidade de equipamentos em bom estado para atender à demanda da obra.']],
      ['CONDIÇÕES TÉCNICAS E OPERACIONAIS (CONTROLE DE QUALIDADE)', 'CONTROLE DE QUALIDADE', ['Não há controle de qualidade e/ou acompanhamento topográfico e/ou os equipamentos utilizados não estão devidamente calibrados. Com isso, há serviços executados que não atendem às especificações do projeto.', 'Há controle de qualidade e acompanhamento topográfico com equipamentos calibrados, no entanto, os serviços executados não atendem às especificações do projeto.', 'Há controle de qualidade e acompanhamento topográfico com equipamentos calibrados e os serviços executados atendem às especificações do projeto, porém, os resultados dos testes e ensaios não estão devidamente organizados e acessíveis à Supervisão/Fiscalização.', 'Há controle de qualidade e acompanhamento topográfico com equipamentos calibrados e os serviços executados atendem às especificações do projeto, bem como, os resultados dos testes e ensaios estão organizados e acessíveis à Supervisão/Fiscalização.']],
      ['CONDIÇÕES TÉCNICAS E OPERACIONAIS (MEIO AMBIENTE)', 'MEIO AMBIENTE', ['Há pendências quanto às licenças ambientais e não foram apresentados os protocolos de solicitação de emissão/atualização das mesmas.', 'Há pendências quanto às licenças ambientais, mas foram apresentados os protocolos de solicitação de emissão/atualização das mesmas. No entanto, EXISTEM passivos ambientais na obra.', 'Há pendências quanto às licenças ambientais, mas foram apresentados os protocolos de solicitação de emissão/atualização das mesmas. Além disso, NÃO EXISTEM passivos ambientais na obra.', 'Todas as licenças ambientais estão atualizadas e não existem passivos ambientais na obra.']],
      ['CONDIÇÕES TÉCNICAS E OPERACIONAIS (ATENDIMENTO À SUPERVISORA)', 'ATENDIMENTO À SUPERVISORA', ['A Supervisora está impedida de acessar a documentação da obra e/ou suas solicitações não são atendidas.', 'A Supervisora tem dificuldade para acessar a documentação da obra e/ou suas solicitações são apenas parcialmente atendidas.', 'A Supervisora tem fácil acesso a toda a documentação da obra e suas solicitações são completamente atendidas, porém, com atraso.', 'A Supervisora tem fácil acesso a toda a documentação da obra e suas solicitações são completa e rapidamente atendidas.']],
      ['SERVIÇOS EXECUTADOS (TERRAPLENAGEM)', 'TERRAPLENAGEM', ['Não há controle de qualidade e/ou acompanhamento topográfico. Com isso, há serviços executados que não atendem às especificações do projeto.', 'Há controle de qualidade e acompanhamento topográfico, no entanto, os serviços executados não atendem às especificações do projeto.', 'Há controle de qualidade e acompanhamento topográfico e os serviços executados atendem às especificações do projeto. No entanto, as frentes de serviços não estão interrelacionadas.', 'Há controle de qualidade e acompanhamento topográfico e os serviços executados atendem às especificações do projeto. Além disso, as frentes de serviços estão interrelacionadas.']],
      ['SERVIÇOS EXECUTADOS (OAC E OAE)', 'OAC E OAE', ['Os dispositivos NÃO foram executados de acordo com as especificações de qualidade e/ou geométricas de projeto.', 'Os dispositivos foram executados de acordo com as especificações de projeto, porém possuem trincas e/ou quebras.', 'Os dispositivos foram executados de acordo com as especificações de projeto e encontram-se em perfeitas condições estruturais, porém estão obstruídos.', 'Os dispositivos foram executados de acordo com as especificações de projeto e encontram-se em perfeitas condições estruturais e funcionais.']],
      ['SERVIÇOS EXECUTADOS (PAVIMENTO/CAPA)', 'PAVIMENTO/CAPA', ['Não há controle de qualidade e o pavimento executado não atende às especificações do projeto. Com isso, o pavimento apresenta ou certamente apresentará defeitos (exsudação, desgaste, irregularidades longitudinais ou transversais, trincas, escorregamentos de massa e etc.).', 'Há controle de qualidade e o pavimento executado não atende às especificações do projeto. Com isso, o pavimento apresenta ou certamente apresentará defeitos (exsudação, desgaste, irregularidades longitudinais ou transversais, trincas, escorregamentos de massa e etc.).', 'Há controle de qualidade e o pavimento executado atende às especificações do projeto. Porém, o pavimento apresenta alguns (poucos) defeitos.', 'Há controle de qualidade e o pavimento executado atende às especificações do projeto, bem como, encontra-se em perfeito estado.']],
      ['SERVIÇOS EXECUTADOS (DRENAGEM SUPERFICIAL)', 'DRENAGEM SUPERFICIAL', ['A ausência de dispositivos de drenagem está causando danos na obra.', 'Os dispositivos de drenagem executados não atendem às especificações de projeto e/ou muitos encontram-se danificados (quebras, trincas e etc).', 'Os dispositivos de drenagem executados atendem à todas as especificações de projeto, no entanto, alguns (poucos) encontram-se danificados.', 'Os dispositivos de drenagem executados atendem à todas as especificações de projeto e encontram-se em perfeito estado.']],
      ['SERVIÇOS EXECUTADOS (SINALIZAÇÃO HORIZONTAL E VERTICAL)', 'SINALIZAÇÃO HORIZONTAL E VERTICAL', ['A ausência de dispositivos de sinalização está gerando riscos ao usuário da rodovia.', 'Os dispositivos de sinalização executados não atendem às especificações de projeto e/ou são insuficientes para minimizar os riscos ao usuário da rodovia.', 'Nem todos os dispositivos de sinalização foram executados, porém, os executados atendem às especificações de projeto e são suficientes para minimizar os riscos ao usuário da rodovia.', 'Todos os dispositivos de sinalização foram executados e atendem às especificações de projeto, além de serem suficientes para minimizar os riscos ao usuário da rodovia.']]];
    var Z02_COND = [['Péssimo', '#000000'], ['Insatisfatório', '#FF0000'], ['Satisfatório', '#FFC000'], ['Bom', '#0070C0']];
    function zTab02Crit(cr) {
      var H = function (t, c) { return { c: c, t: t, b: 1, fill: '#A6A6A6' }; }, L = [{ h: 22, cels: [{ c: 0, cs: 3, t: cr[1], b: 1, fill: '#A6A6A6' }] }, { h: 16, cels: [H('NOTA', 0), H('CONDIÇÃO', 1), H('DESCRIÇÃO', 2)] }];
      cr[2].forEach(function (d, i) { L.push({ cels: [{ c: 0, t: String(i), b: 1, cor: Z02_COND[i][1], fill: '#EDEDED' }, { c: 1, t: Z02_COND[i][0], b: 1, cor: Z02_COND[i][1] }, { c: 2, t: d, al: 'l' }] }); });
      var m = zTab([50, 150, 360], L); m.pt = 8; return m;
    }
    function zTab02Leg() {
      var L = [{ h: 18, cels: [{ c: 0, t: 'NOTA', b: 1, fill: '#A6A6A6' }, { c: 1, t: 'CONDIÇÃO', b: 1, fill: '#A6A6A6' }] }];
      [['x', 'NÃO SE APLICA', '#000000'], ['0', 'PÉSSIMO', '#000000'], ['1', 'INSATISFATÓRIO', '#FF0000'], ['2', 'SATISFATÓRIO/RESTRIÇÕES', '#FFC000'], ['3', 'BOM', '#0070C0']].forEach(function (x) { L.push({ h: 16, cels: [{ c: 0, t: x[0], b: 1, cor: x[2] }, { c: 1, t: x[1], al: 'l' }] }); });
      return zTab([60, 190], L);
    }
    function zTab02Modelo() {
      var ms = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'], L = [];
      [['AVALIAÇÃO DAS CONDIÇÕES TÉCNICAS E OPERACIONAIS - RODOVIA PAVIMENTADA', AV_COND], ['AVALIAÇÃO DOS SERVIÇOS EXECUTADOS', AV_SERV]].forEach(function (b) {
        L.push({ h: 20, cels: [{ c: 0, cs: 13, t: b[0], b: 1, fill: '#A6A6A6' }] });
        L.push({ cels: [{ c: 0, t: 'Empresa Executora', b: 1, al: 'l' }].concat(ms.map(function (m, j) { return { c: j + 1, t: m, b: 1 }; })) });
        b[1].forEach(function (x) { L.push({ cels: [{ c: 0, t: x[1], b: 1, al: 'l' }].concat(ms.map(function (m, j) { return { c: j + 1, t: '' }; })) }); });
        L.push({ cels: [{ c: 0, t: 'AVALIAÇÃO MÉDIA', b: 1, al: 'l', fill: '#D9D9D9' }].concat(ms.map(function (m, j) { return { c: j + 1, t: '', fill: '#D9D9D9' }; })) });
      });
      var m = zTab([150].concat(ms.map(function () { return 34; })), L); m.pt = 8; return m;
    }
    function corpo02(bs, rf) {
      var M = MES_UP(rf.iso), A = rf.iso.slice(0, 4), C = [], P = function (x, o) { var it = { t: 'p', x: x }; for (var q in o || {}) it[q] = o[q]; C.push(it); };
      var larga = function (m) { return m && m.w && m.w.reduce(function (a, b) { return a + b; }, 0) > 640; };
      C.push({ t: 'h1', x: 'APRESENTAÇÃO' });
      P('O ' + rf.n + 'º Relatório Mensal do Produto 02 foi elaborado pelo CONSÓRCIO MAGNA – ENECON - MAGNA ENGENHARIA LTDA - ENECON ENGENHARIA LTDA, em atendimento ao contrato 02 00393/2022, firmado com o DEPARTAMENTO NACIONAL DE INFRAESTRUTURA DE TRANSPORTES – DNIT – SUPERINTENDÊNCIA REGIONAL DO ESTADO DO PARÁ. O Relatório Técnico 02 é desenvolvido mensalmente, com o objetivo de proporcionar à Superintendência Regional uma visão do andamento técnico das obras abrangidas pelas Ações de Manutenção e de Restauração Rodoviária, por meio de avaliações periódicas obtidas a partir do Acompanhamento Técnico, Ambiental e Controle realizado pela equipe da supervisora mobilizada no produto, de Visitas de Inspeção, de informações fornecidas pelas Unidades Locais e pela Superintendência Regional. São relatados aspectos qualitativos e quantitativos referentes aos contratos de obra, indicando a evolução dos itens avaliados bem como a tendência futura através da análise dos aspectos encontrados.');
      var as = zAssin(Z08B_RESP);
      if (as) C.push({ t: 'img', png: as, larg: 2600, opcional: 'assinatura de ' + Z08B_RESP, pend: 'assinatura de ' + Z08B_RESP });
      else C.push({ t: 'mao', x: 'assinatura de ' + Z08B_RESP + ' (a imagem guardada só entra quando o Administrador monta o relatório)' });
      C.push({ t: 'p', x: '_______________________________________________\n' + Z08B_RESP + '\nENGENHEIRO CIVIL', al: 'center', sem: true });
      C.push({ t: 'h2', x: 'DADOS DO RELATÓRIO' });
      P('Nº Relatório: RMP02 – ' + rf.n + 'º', { sem: true, b: true });
      C.push({ t: 'lista', itens: ['Nº Contrato: 02 00393 / 2022', 'Período: ' + M + '/' + A, 'Objetivo: Relatório de Acompanhamento Técnico, Ambiental e Controle de Obras - Atividade A.2.'], marca: '✓' });
      P('Em ' + M + ' de ' + A + ', a equipe técnica do consórcio MAGNA - ENECON percorreu a malha supervisionada do Lote Único, realizando o acompanhamento técnico, ambiental e o controle das obras dos contratos de manutenção do trecho.');
      P('Nas tabelas seguintes são apresentados os trechos rodoviários constantes no Edital Pregão Eletrônico nº 051/2022 - DNIT aos serviços de Supervisão, Lote Único.');
      C.push({ t: 'leg', x: 'RESUMO SEGMENTOS RODOVIÁRIOS PAVIMENTADOS LOTE ÚNICO - PA' }, { t: 'tab', m: zTab1Pav(), cab: 2 }, { t: 'tab', m: zTab1TotPav(), larg: 3900 });
      C.push({ t: 'leg', x: 'RESUMO SEGMENTOS RODOVIÁRIOS NÃO PAVIMENTADOS LOTE ÚNICO - PA' }, { t: 'tab', m: zTab1Npav(), cab: 2 }, { t: 'tab', m: zTab1Tot(), larg: 3900 });
      C.push({ t: 'tab', m: zTab([200, 90], [['EXTENSÃO TOTAL (KM)', '698,10 KM'], ['EXTENSÃO COINCIDENTE (KM)', '0,00 KM'], ['EXTENSÃO TOTAL LOTE ÚNICO (KM)', '698,10 KM']].map(function (x) { return { h: 16, cels: [{ c: 0, t: x[0], b: 1, al: 'l' }, { c: 1, t: x[1], al: 'r' }] }; })), larg: 4200 });
      C.push({ t: 'h2', x: 'ESCOPO DO SERVIÇO DE SUPERVISÃO' }, { t: 'h3', x: 'PRODUTO 02 - ACOMPANHAMENTO TÉCNICO E CONTROLE DE OBRAS' });
      P('Relatório do Produto:', { sem: true, b: true });
      P('O Relatório Técnico 02 é desenvolvido com o objetivo de proporcionar à Superintendência Regional uma visão do andamento técnico das obras abrangidas pelas Ações de Manutenção e de Restauração Rodoviária, por meio de avaliações periódicas obtidas a partir do acompanhamento técnico e controle realizado pelas equipes da Supervisora, de Visitas de Inspeção, de informações fornecidas pelas Unidades Locais e pela Superintendência Regional.');
      P('São relatados aspectos qualitativos e quantitativos referentes aos contratos de obra, indicando a evolução dos itens avaliados, bem como a tendência futura através da análise dos aspectos encontrados.');
      P('No Relatório são explicitados os seguintes elementos:');
      C.push({ t: 'lista', itens: ['Avaliação dos procedimentos aplicados na Gestão da Qualidade;', 'Eficiência e qualidade dos procedimentos e da metodologia executiva, com foco na efetividade das ações de Manutenção e de Restauração;',
        'Capacidade instalada da empresa, incluindo uma avaliação das condições técnicas e operacionais da execução das obras, bem como a suficiência dos seguintes elementos: equipamentos, operação, equipe técnica, padrão de execução, padrão de controle de qualidade, serviços e prazos.'] });
      P('Neste relatório técnico é apresentada a Ficha de Avaliação das condições técnicas e operacionais e dos serviços executados de cada contrato, conforme o modelo a seguir.');
      C.push({ t: 'leg', x: 'MODELO DE FICHA DE AVALIAÇÃO' }, { t: 'tab', m: zTab02Modelo() });
      P('As avaliações são realizadas mensalmente a fim de qualificar as condições da obra como um todo. Para isso, é apresentada a ficha preenchida de acordo com os critérios adotados neste documento, com notas variando de 0 a 3, como especificado na legenda.');
      C.push({ t: 'leg', x: 'LEGENDA PARA PREENCHIMENTO DA FICHA DE AVALIAÇÃO' }, { t: 'tab', m: zTab02Leg(), larg: 3800 });
      Z02_CRIT.forEach(function (cr) { C.push({ t: 'leg', x: 'CRITÉRIOS PARA AVALIAÇÃO ' + (/^COND/.test(cr[0]) ? 'DAS ' : 'DOS ') + cr[0] }, { t: 'tab', m: zTab02Crit(cr), cab: 2 }); });
      C.push({ t: 'h2', x: 'IDENTIFICAÇÃO DOS CONTRATOS SUPERVISIONADOS' });
      P('Os contratos do Lote Único de Supervisão englobam ações de manutenção e de restauração rodoviária, seja na malha pavimentada, seja na malha não pavimentada.');
      P('As atividades de manutenção estão divididas em Contratos de Manutenção do tipo “PATO” – Plano Anual de Trabalho e Orçamento e Reconstrução.');
      P('A seguir é apresentada a relação dos contratos fiscalizados por este Consórcio, Lote Único.');
      C.push({ t: 'paisagem', on: true }, { t: 'leg', x: 'IDENTIFICAÇÃO DOS CONTRATOS SUPERVISIONADOS' }, { t: 'tab', m: relModMestra(rf.iso), cab: 5 });
      if (!supCts(rf.iso).every(ctX)) C.push({ t: 'mao', x: 'na lista mestra, os contratos ' + supCts(rf.iso).filter(function (id) { return !ctX(id); }).map(function (id) { return id.replace('ct-', ''); }).join(', ') + ' (não estão no cadastro do site)' });
      C.push({ t: 'paisagem', on: false });
      var fim = [];
      bs.forEach(function (x) {
        if (x.k3 === '393') return;
        if (x.falta) { C.push({ t: 'h1', x: 'CONTRATO Nº ' + x.k3 }, { t: 'mao', x: 'capítulo do contrato ' + x.k3 + ' (o contrato não está no cadastro do site)' }); return; }
        var c = x.c, cd = x.cd, b = cd.blocos || {}, num = numCt(c), E = empUp(c);
        C.push({ t: 'h1', x: 'CONTRATO Nº ' + num });
        C.push({ t: 'leg', tipo: 'Figura', x: 'MAPA DE LOCALIZAÇÃO CONTRATO Nº ' + num }, { t: 'mapa', ct: x.k3 });
        var lf = b.fin && larga(b.fin.m);
        if (lf) C.push({ t: 'paisagem', on: true });
        C.push({ t: 'h2', x: 'TABELAS DE VALORES PREVISTOS E REALIZADOS, MENSAIS E ACUMULADOS' });
        if (b.fin) C.push({ t: 'leg', x: 'ACOMPANHAMENTO FINANCEIRO – CONTRATO Nº ' + num }, { t: 'tab', m: b.fin.m, cab: 4 });
        else C.push({ t: 'mao', x: 'acompanhamento financeiro do ' + num + ' (sem medição do SIAC até ' + mesNome(rf.iso, true) + ')' });
        if (lf) C.push({ t: 'paisagem', on: false });
        C.push({ t: 'h2', x: 'CURVA S' });
        if (b.curva) {
          P('No gráfico a seguir é apresentada a Curva “S” de faturamento do contrato, com o valor acumulado previsto (PI dividido pelo prazo) e o executado (medições do SIAC, em PI) até ' + M + ' de ' + A + '.');
          C.push({ t: 'leg', tipo: 'Figura', x: 'CURVA S – ' + E }, { t: 'img', png: (function (g) { return function () { return relPng(g); }; })({ svg: b.curva.svg }), nome: 'Curva S do ' + num });
        } else C.push({ t: 'mao', x: 'Curva S do ' + num });
        if (cd.prazos) {
          C.push({ t: 'leg', x: 'PRAZOS E TENDÊNCIAS – CONTRATO Nº ' + num }, { t: 'tab', m: zTab([110, 80, 110, 80, 60, 80], [{ h: 18, cels: [{ c: 0, t: 'DATA DE INÍCIO', b: 1, fill: '#D9D9D9' }, { c: 1, t: cd.prazos.ini }, { c: 2, t: 'DATA DE TÉRMINO', b: 1, fill: '#D9D9D9' }, { c: 3, t: cd.prazos.fim }, { c: 4, t: 'PRAZO', b: 1, fill: '#D9D9D9' }, { c: 5, t: cd.prazos.prazo }] }]) });
        } else C.push({ t: 'mao', x: 'prazos do ' + num + ' (sem início ou fim confirmado no cadastro)' });
        P(relObsSiac());
        C.push({ t: 'h2', x: 'AVALIAÇÕES, CHECK LIST DO CONTRATO' });
        [['aval', 'RESUMO DAS AVALIAÇÕES'], ['check', 'CHECK LIST GERAL'], ['dren', 'CHECK LIST DE ELEMENTOS DE DRENAGEM'], ['amb', 'CHECK LIST AMBIENTAL']].forEach(function (k) {
          if (b[k[0]] && b[k[0]].copia) C.push({ t: 'mao', x: 'conferir: o ' + k[1].toLowerCase() + ' do ' + num + ' foi copiado do mês anterior e ainda não foi conferido em Construtoras no mês' });
          if (b[k[0]]) C.push({ t: 'leg', x: k[1] + ' – CONTRATO Nº ' + num }, { t: 'tab', m: b[k[0]].m, cab: k[0] === 'aval' ? undefined : 2 });
          else C.push({ t: 'mao', x: k[1].toLowerCase() + ' de ' + mesNome(rf.iso, true) + ' do ' + num + ' (Construtoras no mês)' });
        });
        C.push({ t: 'h2', x: 'BOLETIM DE DESEMPENHO' });
        if (b.bdp && cd.bdpPend) C.push({ t: 'mao', x: cd.bdpPend === 'erro' ? 'conferir: no ' + num + ' há km não atendido escrito de um jeito que o site não entendeu (Avaliação do mês); a grade abaixo pode estar incompleta' : cd.bdpPend === 'houve' ? 'conferir: no ' + num + ' foi marcado que houve km não atendido, mas nenhum km válido dentro do trecho foi digitado na Avaliação do mês; a grade abaixo saiu toda atendida' : 'conferir: no ' + num + ' ninguém respondeu "Km não atendidos?" na Avaliação do mês; a grade abaixo saiu toda atendida' });
        if (b.bdp && b.bdp.mCab) C.push({ t: 'leg', x: 'BOLETIM DE DESEMPENHO – CONTRATO Nº ' + num }, { t: 'tab', m: b.bdp.mCab }, { t: 'tab', m: b.bdp.mGrade, cab: 1 });
        else if (b.bdp) C.push({ t: 'leg', x: 'BOLETIM DE DESEMPENHO – CONTRATO Nº ' + num }, { t: 'tab', m: b.bdp.m, cab: 2 });
        else C.push({ t: 'mao', x: 'boletim de desempenho do ' + num + ' (sem o km do contrato na ficha)' });
        var lc = b.chuva && larga(b.chuva.m) || b.chuvaAnt && larga(b.chuvaAnt.m);
        if (lc) C.push({ t: 'paisagem', on: true });
        C.push({ t: 'h2', x: 'CONTROLE PLUVIOMÉTRICO' });
        P('O controle pluviométrico objetiva informar diariamente as condições do tempo relativas às chuvas no trecho onde estão sendo executadas as obras e serviços.');
        if (b.chuva) {
          C.push({ t: 'leg', x: 'CONTROLE PLUVIOMÉTRICO – ' + E + (b.chuva.legMes ? ' (' + b.chuva.legMes + ')' : '') }, { t: 'tab', m: b.chuva.m, cab: 2 });
          if (cd.chuvaDe) P(chuvaAntTxt(cd.chuvaDe, rf.iso));   // v439
        } else if (cd.chuvaProx) P(chuvaProxTxt(cd.chuvaProx, rf.iso));
        else C.push({ t: 'mao', x: 'controle pluviométrico de ' + mesNome(rf.iso, true) + ' do ' + num });
        if (b.chuvaAnt) C.push({ t: 'leg', x: 'CONTROLE PLUVIOMÉTRICO – ' + E + ' (' + mesNome(mesSoma(rf.iso, -1)).toUpperCase().replace(' DE ', '/') + ', QUE FICOU DO RELATÓRIO ANTERIOR)' }, { t: 'tab', m: b.chuvaAnt.m, cab: 2 });   // v439
        else if (cd.chuvaAntFalta) C.push({ t: 'mao', x: 'controle pluviométrico de ' + mesNome(cd.chuvaAntFalta, true) + ' do ' + num + ' (ficou para este relatório)' });
        if (lc) C.push({ t: 'paisagem', on: false });
        C.push({ t: 'h2', x: 'COMPONENTE AMBIENTAL' });
        if (cd.ambiental && cd.ambCopia) C.push({ t: 'mao', x: 'conferir: o componente ambiental do ' + num + ' foi copiado do mês anterior e ainda não foi conferido em Textos do mês' });
        if (cd.ambiental) P(cd.ambiental); else C.push({ t: 'mao', x: 'componente ambiental de ' + mesNome(rf.iso, true) + ' do ' + num + ' (Textos do mês)' });
        var av = relParte(c.id, rf.iso, 'aval');
        fim.push({ num: num, av: !!av, cop: !!(av && !av.conf), ckc: ['check', 'dren', 'amb'].filter(function (k) { return b[k] && b[k].copia; }).length + (cd.ambiental && cd.ambCopia ? 1 : 0), cond: av ? mediaExata(av.cond, AV_COND) : null, serv: av ? mediaExata(av.serv, AV_SERV) : null });
      });
      C.push({ t: 'h1', x: 'CONSIDERAÇÕES FINAIS' });
      P('Os contratos supervisionados foram acompanhados no mês pela equipe da supervisora, com as fichas de avaliação, os check lists, o boletim de desempenho, o controle pluviométrico e o componente ambiental apresentados no capítulo de cada contrato.');
      var f2 = function (m) { return m.v.toFixed(2).replace('.', ','); }, um = function (nome, m) { return !m ? nome + ' sem notas lançadas' : m.x ? nome + ' não se aplica' : nome + ' ' + f2(m) + ' (nota ' + Math.floor(m.v + 0.5) + ')'; };
      var lin = fim.map(function (o) { return 'Nº ' + o.num + ': ' + (o.av ? um('condições técnicas e operacionais', o.cond) + ' e ' + um('serviços executados', o.serv) : 'sem ficha de avaliação no mês'); });
      if (lin.length) { P('As avaliações médias de ' + mesNome(rf.iso) + ' (notas de 0 a 3; entre parênteses, a nota arredondada da ficha) foram:'); C.push({ t: 'lista', itens: lin.map(function (t, i, l) { return t + (i < l.length - 1 ? ';' : '.'); }) }); }
      var cop = fim.filter(function (o) { return o.cop || o.ckc; });
      if (cop.length) C.push({ t: 'mao', x: 'conferir: há ficha de avaliação, check list ou componente ambiental copiado do mês anterior e ainda não conferido no' + (cop.length > 1 ? 's contratos ' : ' contrato ') + cop.map(function (o) { return o.num; }).join(', ') + ' (marcas amarelas nos capítulos)' });
      var bx = fim.filter(function (o) { return (o.cond && o.cond.v != null && o.cond.v < 2) || (o.serv && o.serv.v != null && o.serv.v < 2); });
      if (bx.length) P('Fica' + (bx.length > 1 ? 'm' : '') + ' abaixo de satisfatório (média menor que 2) o' + (bx.length > 1 ? 's contratos ' : ' contrato ') + bx.map(function (o) { return 'Nº ' + o.num; }).join(', ').replace(/, ([^,]*)$/, ' e $1') + ', que ' + (bx.length > 1 ? 'seguem' : 'segue') + ' em acompanhamento pela supervisão.');
      return C;
    }
    // ---------------- v365: Produto 01 (Coordenação Geral) escrito do zero, na ordem do enviado na 46ª. As Tabelas 6 a 10 (composição do
    // orçamento referencial de cada produto) e a 11 (plano de trabalho) eram imagens coladas: viram tabelas do Word, com as legendas certas
    // (no enviado a "Tabela 8 – Produto 01" trazia o Produto 02 e a "Tabela 7 – 5A/5B" só o 05A).
    var Z01_TIT = 'RELATÓRIO DA COORDENAÇÃO GERAL';
    var Z01_OBJ = 'EXECUÇÃO DE SERVIÇOS TÉCNICOS ESPECIALIZADOS DE SUPERVISÃO E APOIO À FISCALIZAÇÃO NA EXECUÇÃO DAS AÇÕES DE MANUTENÇÃO E RESTAURAÇÃO, SOB A JURISDIÇÃO DA SUPERINTENDÊNCIA REGIONAL DO DNIT NO ESTADO DO PARÁ, CONSTANTES DO PLANO PLURIANUAL - PPA';
    // [produto, nome do produto, prazo, unidade do prazo, grupos [[grupo, [[descrição, código, qtd, participação, meses, HxMês, preço unitário, preço total]]]]]
    var Z01_PROF = [
      ['01', 'Coordenação-Geral', '36,0', 'meses', [['A1) PESSOAL DE NÍVEL SUPERIOR', [['Coordenador-Geral', 'P8061', '1', '100,00%', '36,0', '36', '30.699,88', '1.105.195,68']]],
        ['A2) PESSOAL DE NÍVEL TÉCNICO', [['Técnico', 'P8147', '1', '100,00%', '36,0', '36', '6.103,50', '219.726,00'], ['Técnico de Informática', 'P8159', '1', '100,00%', '36,0', '36', '6.135,74', '220.886,64']]],
        ['A3) PESSOAL DE NÍVEL AUXILIAR', [['Secretária', 'P8135', '1', '100,00%', '36,0', '36', '4.901,34', '176.448,24'], ['Auxiliar Administrativo', 'P8026', '1', '100,00%', '36,0', '36', '3.765,08', '135.542,88'], ['Motorista', 'P8113', '1', '100,00%', '36,0', '36', '4.127,41', '148.586,76']]]]],
      ['02', 'Acompanhamento Técnico, Ambiental e Controle de Obras', '36,0', 'meses', [['A1) PESSOAL DE NÍVEL SUPERIOR', [['Engenheiro Pleno de Obras de Arte Especiais', 'P8066', '1', '50,00%', '36,0', '18', '19.789,75', '356.215,50'],
        ['Engenheiro Sênior de Terraplenagem e Pavimentação', 'P8067', '1', '50,00%', '36,0', '18', '25.831,02', '464.958,36'], ['Engenheiro Pleno', 'P8066', '1', '100,00%', '36,0', '36', '19.789,75', '712.431,00'],
        ['Engenheiro Florestal Júnior', 'P8068', '1', '100,00%', '36,0', '36', '17.716,90', '637.808,40'], ['Advogado Pleno', 'P8002', '1', '50,00%', '36,0', '18', '11.255,65', '202.601,70']]],
        ['A2) PESSOAL DE NÍVEL TÉCNICO', [['Técnico de Obras', 'P8147', '2', '100,00%', '36,0', '72', '6.103,50', '439.452,00'], ['Técnico Ambiental', 'P8143', '1', '100,00%', '36,0', '36', '5.293,49', '190.565,64']]]]],
      ['05A', 'Supervisão da Execução das Obras e Serviços de Conservação Integrantes das Ações de Manutenção em Rodovias Pavimentadas', '36,0', 'meses', [['A1) PESSOAL DE NÍVEL SUPERIOR', [['Engenheiro Pleno', 'P8066', '1', '10,00%', '36,0', '3,6', '19.789,75', '71.243,10'],
        ['Engenheiro Júnior', 'P8065', '2', '100,00%', '36,0', '72', '17.671,32', '1.272.335,04'], ['Engenheiro Florestal Júnior', 'P8068', '1', '10,00%', '36,0', '3,6', '17.716,90', '63.780,84']]],
        ['A2) PESSOAL DE NÍVEL TÉCNICO', [['Técnico de Obras', 'P8147', '4', '100,00%', '36,0', '144', '6.103,50', '878.904,00'], ['Laboratorista', 'P8098', '1', '100,00%', '36,0', '36', '4.584,96', '165.058,56'], ['Auxiliar de Laboratório', 'P8027', '1', '100,00%', '36,0', '36', '3.677,43', '132.387,48']]]]],
      ['05B', 'Supervisão da Execução das Obras e Serviços de Conservação Integrantes das Ações de Manutenção em Rodovias não Pavimentadas', '36,0', 'meses', [['A1) PESSOAL DE NÍVEL SUPERIOR', [['Engenheiro Pleno', 'P8066', '1', '10,00%', '36,0', '3,6', '19.789,75', '71.243,10']]],
        ['A2) PESSOAL DE NÍVEL TÉCNICO', [['Técnico de Obras', 'P8147', '4', '100,00%', '36,0', '144', '6.103,50', '878.904,00'], ['Topógrafo', 'P8163', '1', '100,00%', '36,0', '36', '4.862,30', '175.042,80'], ['Auxiliar de Topografia', 'P8028', '1', '100,00%', '36,0', '36', '3.314,33', '119.315,88']]]]],
      ['08A', 'Levantamento do Índice de Condição da Manutenção - ICM', '1,0', 'mês', [['A1) PESSOAL DE NÍVEL SUPERIOR', [['Engenheiro Júnior', 'P8065', '1', '40,91%', '1,0', '0,41', '17.671,32', '7.229,18']]],
        ['A2) PESSOAL DE NÍVEL TÉCNICO', [['Técnico', 'P8147', '1', '40,91%', '1,0', '0,41', '6.103,50', '2.496,89']]], ['A3) PESSOAL DE NÍVEL AUXILIAR', [['Motorista', 'P8113', '1', '40,91%', '1,0', '0,41', '4.127,41', '1.688,49']]]]],
      ['08B', 'Levantamento do Índice de Condição da Manutenção - ICMNP', '1,0', 'mês', [['A1) PESSOAL DE NÍVEL SUPERIOR', [['Engenheiro Júnior', 'P8065', '1', '9,09%', '1,0', '0,09', '17.671,32', '1.606,48']]],
        ['A2) PESSOAL DE NÍVEL TÉCNICO', [['Técnico', 'P8147', '1', '9,09%', '1,0', '0,09', '6.103,50', '554,86']]], ['A3) PESSOAL DE NÍVEL AUXILIAR', [['Motorista', 'P8113', '1', '9,09%', '1,0', '0,09', '4.127,41', '375,22']]]]]
    ];
    // plano de trabalho (igual em todos os meses enviados): as 4 atividades, em 7 blocos; semanas com X (previsto e realizado)
    var Z01_ATIV = ['Fiscalização da conservação de Rodovias', 'Acompanhamento do andamento técnico das obras abrangidas pelas Ações de Manutenção e de Restauração Rodoviária - Visitas de Inspeção',
      'Levantamento da condição da rodovia - Fichas de Inspeção de Serviços', 'Análise e levantamento da Medição executado no período'];
    var Z01_SEM = [[2, 4], [1, 3], [4], [5]], Z01_SEM2 = [[], [], [4], []];
    function zTab01Prof(x) {
      var B = '#DCE6F1', H = function (t, c) { return { c: c, t: t, b: 1, fill: B }; }, vaz = function (de) { var r = []; for (var c = de; c < 8; c++) r.push({ c: c, t: '' }); return r; }, L = [];
      L.push({ h: 16, cels: [{ c: 0, cs: 8, t: 'COMPOSIÇÃO DO ORÇAMENTO REFERENCIAL - PRODUTO ' + x[0], b: 1 }] });
      L.push({ h: 16, cels: [{ c: 0, cs: 8, t: x[1], b: 1 }] });
      L.push({ h: 34, cels: [{ c: 0, t: 'OBJETO:', al: 'l' }, { c: 1, cs: 7, t: Z01_OBJ, al: 'l' }] });
      L.push({ h: 14, cels: [{ c: 0, cs: 2, t: '' }, { c: 2, cs: 2, t: 'Prazo: ' + x[2] + ' ' + x[3] }, { c: 4, cs: 4, t: 'MÊS/ANO-BASE: jul-21', al: 'r' }] });
      L.push({ h: 34, cels: [H('Descrição', 0), H('Código Engenharia Consultiva', 1), H('Qtd. (1)', 2), H('Participação Mensal Média (%) (2)', 3), H('Meses (3)', 4), H('Nº HxMês (4) = (1x2x3)', 5), H('Preço Unitário (R$/Mês) (5)', 6), H('Preço Total (R$) (6) = (4 x 5)', 7)] });
      L.push({ h: 14, cels: [{ c: 0, t: 'A) PESSOAL', al: 'l' }].concat(vaz(1)) });
      x[4].forEach(function (g) {
        L.push({ h: 14, cels: [{ c: 0, t: g[0], al: 'l' }].concat(vaz(1)) });
        g[1].forEach(function (r) { L.push({ h: 14, cels: r.map(function (t, k) { return { c: k, t: t, al: k ? (k >= 6 ? 'r' : null) : 'l' }; }) }); });
      });
      var m = zTab([170, 58, 30, 62, 40, 46, 62, 72], L); m.pt = 8; return m;
    }
    function zTab01Plano(real) {   // v376: real = semanas realizadas de cada atividade (Supervisão no mês); sem ele, as do modelo
      var cz = '#BFBFBF', H = function (t, c, o) { var y = { c: c, t: t, b: 1, fill: cz }; for (var q in o || {}) y[q] = o[q]; return y; }, L = [], sem2 = [];
      for (var s0 = 1; s0 <= 5; s0++) sem2.push(H('PREV.', 2 * s0 - 1), H('REAL.', 2 * s0));
      L.push({ h: 18, cels: [H('PLANO DE TRABALHO', 0, { cs: 11 })] });
      L.push({ h: 14, cels: [H('ATIVIDADES A SEREM REALIZADAS PELO CONSÓRCIO MAGNA/ENECON', 0, { rs: 2 })].concat([1, 2, 3, 4, 5].map(function (s) { return H(s + 'ª SEMANA', 2 * s - 1, { cs: 2 }); })) });
      L.push({ h: 14, cels: sem2 });
      for (var b = 0; b < 7; b++) Z01_ATIV.forEach(function (t, i) {
        var sem = b < 5 ? Z01_SEM[i] : Z01_SEM2[i], cels = [{ c: 0, t: t, al: 'l' }];
        var rl = !real ? sem : b < 5 ? real[i] : sem.filter(function (x) { return real[i].indexOf(x) >= 0; });   // (Neon, 2ª) blocos 6 e 7: o previsto deles, se realizado
        for (var s = 1; s <= 5; s++) { var on = sem.indexOf(s) >= 0, rOn = rl.indexOf(s) >= 0; cels.push({ c: 2 * s - 1, t: on ? 'X' : '', b: 1 }, { c: 2 * s, t: rOn ? 'X' : '', b: 1, cor: '#C00000' }); }
        L.push({ h: i === 1 ? 22 : 12, cels: cels });
      });
      var m = zTab([200, 31, 31, 31, 31, 31, 31, 31, 31, 31, 31], L); m.pt = 7; return m;
    }
    // v366 (Sol): a Tabela 1 do 01 é a do enviado (p. 7): os 19 segmentos do lote com a superfície de cada um (IMP, PAV, PLA e a travessia
    // do Xingu, TRV, que não é medida): 698,10 km medidos + 0,40 km da travessia = 698,50 km do lote
    var Z01_T1 = [['ENTR BR-422 (NOVO REPARTIMENTO)', 'RIO ARATAÚ', '301,1', '383,4', '82,3', 'IMP'], ['RIO ARATAÚ', 'INÍCIO TRECHO PAVIMENTADO', '383,4', '388,4', '5', 'IMP'],
      ['INÍCIO TRECHO PAVIMENTADO', 'RIO PACAJÁ (PACAJÁ)', '388,4', '406,7', '18,3', 'PAV'], ['RIO PACAJÁ (PACAJÁ)', 'RIO ANAPÚ (ANAPÚ)', '406,7', '488,3', '81,6', 'PAV'],
      ['RIO ANAPÚ (ANAPÚ)', 'ENTR PA-167(A)/258 (P/ SENADOR JOSÉ PORFÍRIO)', '488,3', '555,1', '66,8', 'PAV'], ['ENTR PA-167(A)/258 (P/ SENADOR JOSÉ PORFÍRIO)', 'INÍCIO TRAVESSIA RIO XINGÚ (BELO MONTE)', '555,1', '563,5', '8,4', 'PAV'],
      ['INÍCIO TRAVESSIA RIO XINGÚ (BELO MONTE)', 'FIM TRAVESSIA RIO XINGÚ', '563,5', '563,9', '0,4', 'TRV'], ['FIM TRAVESSIA RIO XINGÚ', 'INÍCIO DA PONTE SOBRE O CANAL DE FUGA DA UHE BELO MONTE', '563,9', '573,2', '9,3', 'PAV'],
      ['INÍCIO DA PONTE SOBRE O CANAL DE FUGA DA UHE BELO MONTE', 'FINAL DA PONTE SOBRE O CANAL DE FUGA DA UHE BELO MONTE', '573,2', '573,8', '0,6', 'PAV'], ['FINAL DA PONTE SOBRE O CANAL DE FUGA DA UHE BELO MONTE', 'ENTR BR-158/PA-415(A)', '573,8', '624,5', '50,7', 'PAV'],
      ['ENTR BR-158/PA-415(A)', 'ENTR PA-415(B) (P/VITÓRIA DO XINGU)', '624,5', '626,6', '2,1', 'PLA'], ['ENTR PA-415(B) (P/VITÓRIA DO XINGU)', 'FIM TRAVESSIA URBANA DE ALTAMIRA', '626,6', '642,2', '15,6', 'PLA'],
      ['FIM TRAVESSIA URBANA DE ALTAMIRA', 'BRASIL NOVO', '642,2', '697,6', '55,4', 'PAV'], ['BRASIL NOVO', 'MEDICILÂNDIA', '697,6', '741,5', '43,9', 'PAV'], ['MEDICILÂNDIA', 'FIM DA PAVIMENTAÇÃO', '741,5', '743,6', '2,1', 'PAV'],
      ['FIM DA PAVIMENTAÇÃO', 'ENTR PA-370', '743,6', '776,6', '33', 'IMP'], ['ENTR PA-370', 'URUARÁ', '776,6', '848,6', '72', 'IMP'], ['URUARÁ', 'PLACAS', '848,6', '909,6', '61', 'IMP'], ['PLACAS', 'ENTR BR-163(A) (RURÓPOLIS)', '909,6', '999,6', '90', 'IMP']];
    function zTab1Lote() {
      var cz = '#7F7F7F', H = function (t, c, o) { var x = { c: c, t: t, b: 1, fill: cz, cor: '#FFFFFF' }; for (var q in o || {}) x[q] = o[q]; return x; }, L = [];
      L.push({ h: 16, cels: [H('BR', 0, { rs: 2 }), H('UF', 1, { rs: 2 }), H('SUBTRECHO', 2, { cs: 2 }), H('SEGMENTO - KM', 4, { cs: 2 }), H('EXT.', 6, { rs: 2 }), H('SUPERFÍCIE', 7, { rs: 2 }), H('FEDERAL COINCIDENTE', 8, { rs: 2 })] });
      L.push({ h: 16, cels: [H('INÍCIO', 2), H('FIM', 3), H('INÍCIO', 4), H('FIM', 5)] });
      Z01_T1.forEach(function (x) { L.push({ h: 14, cels: [{ c: 0, t: '230' }, { c: 1, t: 'PA' }, { c: 2, t: x[0], al: 'l' }, { c: 3, t: x[1], al: 'l' }, { c: 4, t: x[2] }, { c: 5, t: x[3] }, { c: 6, t: x[4] }, { c: 7, t: x[5] }, { c: 8, t: '-' }] }); });
      var m = zTab([24, 22, 150, 150, 36, 36, 32, 50, 70], L); m.pt = 7; return m;
    }
    function corpo01(bs, rf) {
      var M = MES_UP(rf.iso), A = rf.iso.slice(0, 4), C = [], P = function (x, o) { var it = { t: 'p', x: x }; for (var q in o || {}) it[q] = o[q]; C.push(it); };
      var larga = function (m) { return m && m.w && m.w.reduce(function (a, b) { return a + b; }, 0) > 640; };
      var TB = function (leg, m, cab, tipo) { C.push({ t: 'leg', tipo: tipo, x: leg }, { t: 'tab', m: m, cab: cab }); };   // v366 (Neon): em pé; só o financeiro deita (FIN)
      var EMP = function (b, num) { if (b.emp) { TB('SITUAÇÃO DO EMPENHO – CONTRATO Nº ' + num, b.emp.m, 3); if (b.emp.em) P('Observação: notas de empenho conforme a consulta ao SIAC em ' + b.emp.em + (relPassado() && !b.emp.retrato ? ' (o site guarda só a consulta mais recente, posterior ao fechamento deste relatório)' : '') + '.'); } else C.push({ t: 'mao', x: 'situação do empenho do ' + num + ' (a lista inteira das notas de empenho do SIAC não está no site)' }); };
      var FIN = function (b, num, h, intro, leg) {
        var l = b.fin && larga(b.fin.m); if (l) C.push({ t: 'paisagem', on: true });
        if (h) C.push(h); P(intro);
        if (b.fin) TB(leg, b.fin.m, 4); else C.push({ t: 'mao', x: 'situação financeira do ' + num + ' (sem medição do SIAC até ' + mesNome(rf.iso, true) + ')' });
        if (l) C.push({ t: 'paisagem', on: false });
      };
      var falhas = [];
      var OBS = function () { P(relObsSiac()); };
      var s = bs.filter(function (x) { return x.k3 === '393'; })[0], sb = (s && s.cd && s.cd.blocos) || {};
      C.push({ t: 'h1', x: 'APRESENTAÇÃO' });
      P('O ' + rf.n + 'º Relatório Mensal do Produto 01 foi elaborado pelo CONSÓRCIO MAGNA – ENECON - MAGNA ENGENHARIA LTDA - ENECON ENGENHARIA LTDA, em atendimento ao contrato 02 00393/2022, firmado com o DEPARTAMENTO NACIONAL DE INFRAESTRUTURA DE TRANSPORTES – DNIT – SUPERINTENDÊNCIA REGIONAL DO ESTADO DO PARÁ, visando um Relatório de Atividades da Supervisora, contendo discriminação da equipe técnica, dos veículos, equipamentos, imóvel e mobiliário para escritório mobilizado, bem como a descrição das ações desenvolvidas no período. Este relatório deverá apresentar todas as atividades desenvolvidas no mês e o acumulado até a data, bem como todo aspecto administrativo do contrato como medições, recursos utilizados, relatórios elaborados etc.');
      var as = zAssin(Z08B_RESP);
      if (as) C.push({ t: 'img', png: as, larg: 2600, opcional: 'assinatura de ' + Z08B_RESP, pend: 'assinatura de ' + Z08B_RESP });
      else C.push({ t: 'mao', x: 'assinatura de ' + Z08B_RESP + ' (a imagem guardada só entra quando o Administrador monta o relatório)' });
      C.push({ t: 'p', x: '_______________________________________________\n' + Z08B_RESP + '\nENGENHEIRO CIVIL', al: 'center', sem: true });
      C.push({ t: 'h2', x: 'DADOS DO RELATÓRIO' });
      P('Nº Relatório: RMP01 – ' + rf.n + 'º', { sem: true, b: true });
      C.push({ t: 'lista', itens: ['Nº Contrato: 02 00393 / 2022', 'Período: ' + M + '/' + A, 'Objetivo: Relatório da Coordenação-Geral - Atividade A.1'], marca: '✓' });
      P('Em ' + M + ' de ' + A + ', a equipe técnica do consórcio MAGNA - ENECON percorreu a malha supervisionada do Lote Único, realizando o levantamento das condições da manutenção do trecho.');
      P('Na tabela seguinte são apresentados os trechos rodoviários constantes no Edital Pregão Eletrônico nº 051/2022 - DNIT aos serviços de Supervisão, Lote Único.');
      C.push({ t: 'leg', x: 'RESUMO SEGMENTOS RODOVIÁRIOS LOTE ÚNICO' }, { t: 'tab', m: zTab1Lote(), cab: 2 });
      P('Obs.: não são medidas as extensões de travessia (TRV).', { sem: true });
      C.push({ t: 'tab', m: zTab([200, 90], [['EXTENSÃO TOTAL (KM)', '698,10 KM'], ['EXTENSÃO COINCIDENTE (KM)', '0,00 KM'], ['EXTENSÃO TOTAL LOTE ÚNICO (KM)', '698,50 KM']].map(function (x) { return { h: 16, cels: [{ c: 0, t: x[0], b: 1, al: 'l' }, { c: 1, t: x[1], al: 'r' }] }; })), larg: 4200 });
      C.push({ t: 'h2', x: 'ESCOPO DO SERVIÇO DE SUPERVISÃO' }, { t: 'h3', x: 'PRODUTO 01 – COORDENAÇÃO GERAL' });
      P('Descrição do Produto:', { sem: true, b: true });
      P('A execução do contrato é regida pela Coordenação Geral, que fica encarregada da gestão integral das Atividades, incluindo a intermediação nas tratativas com o Órgão e demais entidades envolvidas, no âmbito de competência da Superintendência Regional.');
      P('Além de gerir o desenvolvimento dos serviços, a Coordenação Geral administra os recursos materiais e humanos que se fazem necessários à boa execução dos serviços.');
      C.push({ t: 'h2', x: 'ART DE OBRA SUPERVISÃO' }, { t: 'anexo', nome: 'ART de obra da supervisão', ct: '393', det: 'As páginas da ART do contrato 02 00393/2022 entram aqui no PDF final.' });
      C.push({ t: 'h2', x: 'RECURSOS MOBILIZADOS' }, { t: 'h3', x: 'PRODUTO 01 - COORDENAÇÃO GERAL' });
      P('As inspeções técnicas realizadas em campo, visando à supervisão das atividades de conservação e manutenção rodoviária, em rodovias, são realizadas por engenheiros e técnicos com experiência significativa no ramo rodoviário, em particular nos contratos de manutenção e restauração. Os profissionais possuem conhecimento detalhado sobre os trechos contratados, identificando não conformidades dos elementos rodoviários e problemas potenciais que possam comprometer a segurança do tráfego e a integridade do corpo estradal.');
      P('Todos os problemas verificados durante as vistorias foram registrados em formulários para utilização nos relatórios de vistoria e, principalmente, nas reuniões de programação e na elaboração de planos de ação, ou ainda no encaminhamento de ofícios para ciência da fiscalização.');
      C.push({ t: 'h1', x: 'PANORAMA E CARACTERÍSTICAS DOS EMPREENDIMENTOS' }, { t: 'h2', x: 'IDENTIFICAÇÃO DOS CONTRATOS DAS OBRAS E PROJETOS' });
      P('Os contratos do Lote Único de Supervisão englobam ações de manutenção e de restauração rodoviária, seja na malha pavimentada, seja na malha não pavimentada. As atividades de manutenção estão divididas em Contratos de Manutenção do tipo “PATO” – Plano Anual de Trabalho e Orçamento e Reconstrução.');
      P('A seguir é apresentada a relação dos contratos fiscalizados por este Consórcio, Lote Único.');
      C.push({ t: 'paisagem', on: true }, { t: 'leg', x: 'IDENTIFICAÇÃO DOS CONTRATOS SUPERVISIONADOS' }, { t: 'tab', m: relModMestra(rf.iso), cab: 5 });
      if (!supCts(rf.iso).every(ctX)) C.push({ t: 'mao', x: 'na lista mestra, os contratos ' + supCts(rf.iso).filter(function (id) { return !ctX(id); }).map(function (id) { return id.replace('ct-', ''); }).join(', ') + ' (não estão no cadastro do site)' });
      C.push({ t: 'h2', x: 'MAPA DA MALHA REFERENCIAL U.L. ALTAMIRA LOTE ÚNICO' });
      P('No mapa da figura a seguir, visualiza-se, no contexto nacional e estadual, a inserção dos segmentos rodoviários pertencentes ao Lote Único de Supervisão.');
      C.push({ t: 'leg', tipo: 'Figura', x: 'MAPA DE LOCALIZAÇÃO CONTRATO Nº 02 00393/2022' }, { t: 'mapa', ct: '393' }, { t: 'paisagem', on: false });
      // a supervisão (393): controle administrativo, financeiro, empenho, equipe e equipamentos
      C.push({ t: 'h2', x: 'SITUAÇÃO DA IMPLANTAÇÃO DO EMPREENDIMENTO' }, { t: 'h3', x: 'CONTROLE ADMINISTRATIVO DO CONTRATO' });
      P('Na tabela a seguir são apresentados, além dos segmentos rodoviários, os dados administrativos e financeiros relevantes do Instrumento Contratual Nº 02 00393/2022, Lote Único de Supervisão.');
      if (sb.adm) TB('INFORMAÇÕES ADMINISTRATIVAS – CONTRATO Nº 02 00393/2022', sb.adm.m); else C.push({ t: 'mao', x: 'informações administrativas do 393 (sem medição do SIAC no site até ' + mesNome(rf.iso, true) + ')' });
      OBS();
      FIN(sb, '02 00393/2022', null, 'Na tabela seguinte são apresentados os valores financeiros do Contrato de Supervisão (PI - Preço Inicial e R - Reajuste). Em seguida, a situação dos Empenhos respectivos a este Contrato.', 'SITUAÇÃO FINANCEIRA DO CONTRATO 02 00393/2022');
      EMP(sb, '02 00393/2022'); if (!sb.emp) falhas.push('393');
      OBS();
      C.push({ t: 'h2', x: 'QUADRO DE EQUIPE E EQUIPAMENTOS' });
      if (sb.eqp) TB('QUADRO DE RESUMO DA EQUIPE SUPERVISORA', sb.eqp.m, 2, 'Quadro'); else C.push({ t: 'mao', x: 'quadro da equipe supervisora (ninguém marcado como de campo na Equipe da supervisora)' });
      if (sb.eqq) TB('QUADRO DE RESUMO DOS EQUIPAMENTOS DA SUPERVISORA', sb.eqq.m, 2, 'Quadro'); else C.push({ t: 'mao', x: 'quadro dos equipamentos da supervisora (sem equipamentos na Equipe da supervisora)' });
      C.push({ t: 'h1', x: 'ACOMPANHAMENTO, MONITORAMENTO E CONTROLE DO CONTRATO' }, { t: 'h2', x: 'EQUIPE TÉCNICA MOBILIZADA' });
      P('As inspeções em campo para a supervisão das atividades de conservação e manutenção rodoviária são realizadas por engenheiros e técnicos experientes, com capacidade para adquirir rapidamente conhecimento detalhado sobre os trechos contratados, identificando não conformidades dos elementos rodoviários e problemas potenciais que possam comprometer a segurança do tráfego e a integridade do corpo estradal.');
      P('Todos os problemas verificados durante as vistorias foram registrados em formulários para utilização nos relatórios de vistoria e, principalmente, nas reuniões de programação.');
      P('Nas tabelas a seguir são relacionados os profissionais previstos para este contrato de supervisão, por produto, conforme a composição do orçamento referencial (mês/ano-base jul-21):');
      Z01_PROF.forEach(function (x) { C.push({ t: 'leg', x: 'RELAÇÃO DOS PROFISSIONAIS - PRODUTO ' + x[0] }, { t: 'tab', m: zTab01Prof(x), cab: 5 }); });
      C.push({ t: 'h2', x: 'RECURSOS DE INFRAESTRUTURA' });
      P('O escritório da coordenação do Consórcio Supervisor está localizado na Superintendência Regional do DNIT no Estado do Pará, situado na BR-316/PA, km 0, S/N, Castanheira, CEP 66645-000, Belém/PA, onde são desenvolvidos os serviços de escritório e onde se dá o apoio técnico e logístico aos serviços, objetivando o perfeito andamento dos mesmos.');
      P('Na cidade de Altamira, a empresa disponibiliza estrutura de alojamento para engenheiro e para pessoal, no endereço Rua Raimundo Lobato, nº 6010, Apto 03, bairro Don Lourenzo, CEP 68370-001.');
      P('Na cidade de Altamira/PA, a empresa possui estrutura de apoio, localizada na Rodovia Transamazônica, Bairro Mutirão, km 04, S/N, CEP 68377-041, que funciona como escritório local e abrange também os setores de apoio técnico e administrativo.');
      P('Para realizar os deslocamentos necessários nos serviços de supervisão das obras e de apoio aos serviços de campo, são utilizados veículos. São também disponibilizados todos os equipamentos necessários à perfeita execução dos serviços, tanto no campo como no escritório.');
      P('A estrutura de apoio na cidade de Altamira/PA disponibiliza os equipamentos abaixo descritos, para execução dos serviços contratuais:');
      C.push({ t: 'lista', itens: ['Microcomputador + Sistema operacional + Office + Nobreak;', 'Impressora A3 Jato de Tinta Color, 24 PPM, 4800x1200 DPI - Inclusive Cartuchos e Papel;', 'Tablet: 10,5", SO Android 9.0, 4GB de RAM, 64GB de armazenamento, suporte A-GPS e câmera 13MP.'] });
      C.push({ t: 'h2', x: 'AÇÕES DESENVOLVIDAS NO PERÍODO' });
      P('Durante o presente mês, o Consórcio Supervisor promoveu avaliações periódicas das obras e serviços integrantes das ações de Manutenção, com relação à Qualidade Executiva, Qualidade Operacional e de Equipamentos, Produtividade, Cumprimento de Prazos e Análise Financeira, Análise e Verificação de Padrões de Desempenho das Obras, dentre outras.');
      P('O Relatório Técnico do Produto 01 referente ao presente mês foi desenvolvido com o objetivo de proporcionar à Superintendência Regional uma visão do andamento técnico das obras abrangidas pelas Ações de Manutenção e de Restauração Rodoviária, por meio de avaliações periódicas obtidas a partir do acompanhamento técnico e controle realizado pelas equipes do consórcio supervisor, de visitas de inspeção, de informações fornecidas pela Unidade Local de Altamira/PA e pela Superintendência Regional do DNIT/PA. Neste relatório também são relatados aspectos qualitativos e quantitativos referentes aos contratos de obra.');
      P('Com relação aos contratos cujo objeto trata da execução de PATO, o consórcio supervisor mobilizou profissionais, equipamentos e veículos de forma a cumprir as exigências especificadas em Normas e/ou Instruções vigentes para este tipo de intervenção.');
      P('Os profissionais desempenham a atividade de apoio técnico ao Setor de Manutenção da Superintendência Regional do DNIT no Estado do Pará.');
      C.push({ t: 'h2', x: 'PLANO DE TRABALHO' });
      P('A seguir é apresentado o Plano de Trabalho, contendo, resumidamente, as atividades previstas e executadas pela supervisora.');
      var pl3 = s3Dados(rf.iso).plano;
      C.push({ t: 'leg', x: 'PLANO DE TRABALHO DA SUPERVISORA' }, { t: 'tab', m: zTab01Plano(pl3 && pl3.conf ? s3Plano(s3Dados(rf.iso)) : null), cab: 3 });
      if (!(pl3 && pl3.conf)) C.push({ t: 'mao', x: 'conferir: as colunas REAL. do plano de trabalho são as do modelo; confirme o realizado de ' + mesNome(rf.iso) + ' em Supervisão no mês' });
      // um capítulo por construtora
      bs.forEach(function (x) {
        if (x.k3 === '393') return;
        if (x.falta) { C.push({ t: 'h1', x: 'CONTRATO Nº ' + x.k3 }, { t: 'mao', x: 'capítulo do contrato ' + x.k3 + ' (o contrato não está no cadastro do site)' }); return; }
        var c = x.c, b = (x.cd && x.cd.blocos) || {}, num = numCt(c), E = empUp(c);
        C.push({ t: 'h1', x: E + ' – ' + num }, { t: 'h2', x: 'MAPA DO CONTRATO' }, { t: 'leg', tipo: 'Figura', x: 'MAPA DE LOCALIZAÇÃO CONTRATO Nº ' + num }, { t: 'mapa', ct: x.k3 });
        C.push({ t: 'h3', x: 'CONTROLE ADMINISTRATIVO DO CONTRATO' });
        P('Na tabela a seguir são apresentados, além dos segmentos rodoviários, os dados administrativos e financeiros relevantes do Instrumento Contratual Nº ' + num + ', da empresa ' + E + '.');
        if (b.adm) TB('INFORMAÇÕES ADMINISTRATIVAS/FINANCEIRAS – CONTRATO Nº ' + num, b.adm.m); else { C.push({ t: 'mao', x: 'informações administrativas do ' + num + ' (sem medição do SIAC no site até ' + mesNome(rf.iso, true) + ')' }); falhas.push(num); }
        OBS();
        FIN(b, num, { t: 'h3', x: 'ACOMPANHAMENTO DA EXECUÇÃO ORÇAMENTÁRIA' }, 'As tabelas seguintes apresentam os valores financeiros do Contrato de manutenção (PI - Preço Inicial e R - Reajuste). Em seguida, a situação dos Empenhos respectivos a este Contrato.', 'SITUAÇÃO FINANCEIRA – CONTRATO Nº ' + num);
        if (!b.fin && falhas.indexOf(num) < 0) falhas.push(num);
        EMP(b, num); if (!b.emp && falhas.indexOf(num) < 0) falhas.push(num);
        OBS();
        C.push({ t: 'h3', x: 'QUADRO DE EQUIPE E EQUIPAMENTOS – ART OBRA' });
        if (x.cd && x.cd.eqCopia) C.push({ t: 'mao', x: 'conferir: a equipe e os equipamentos do ' + num + ' foram copiados do mês anterior e ainda não foram conferidos em Construtoras no mês' });
        if (b.eqp) TB('QUADRO DE RESUMO DE EQUIPE DA CONSTRUTORA CT ' + num, b.eqp.m, 2, 'Quadro'); else { C.push({ t: 'mao', x: 'quadro da equipe da construtora do ' + num + ' (Construtoras no mês)' }); if (falhas.indexOf(num) < 0) falhas.push(num); }
        if (b.eqq) TB('QUADRO DE RESUMO DOS EQUIPAMENTOS DA CONSTRUTORA CT ' + num, b.eqq.m, 2, 'Quadro'); else C.push({ t: 'mao', x: 'quadro dos equipamentos da construtora do ' + num + ' (Construtoras no mês)' });
        C.push({ t: 'anexo', nome: 'ART da obra', ct: x.k3, det: 'As páginas da ART da obra do contrato ' + num + ' entram aqui no PDF final.' });
      });
      C.push({ t: 'h1', x: 'CONSIDERAÇÕES FINAIS' });
      var nCt = bs.filter(function (x) { return x.k3 !== '393' && !x.falta; }).length;
      P('Em ' + mesNome(rf.iso) + ', a Coordenação Geral acompanhou os ' + nCt + ' contratos supervisionados do Lote Único, com os dados administrativos, a situação financeira, a situação do empenho e os quadros de equipe e equipamentos de cada contrato apresentados nos capítulos deste relatório, conforme as informações disponíveis no SIAC e as informadas pelas construtoras.');
      if (falhas.length) C.push({ t: 'mao', x: 'conferir as considerações: faltaram dados no site para o' + (falhas.length > 1 ? 's contratos ' : ' contrato ') + falhas.join(', ') + ' (marcas amarelas nos capítulos)' });
      P('A supervisão manteve mobilizados a equipe, os equipamentos e a infraestrutura relacionados nos capítulos 2 e 3.');
      if (rf.iso.slice(0, 7) < mesPadrao().slice(0, 7) && !eqDoMes(rf.iso).retrato) C.push({ t: 'mao', x: 'conferir: os Quadros 1 e 2 (equipe e equipamentos da supervisão) são os da Equipe da supervisora de hoje, não de ' + mesNome(rf.iso) });
      C.push({ t: 'h1', x: 'ANEXOS' }, { t: 'h2', x: 'CORRESPONDÊNCIA ENVIADA' }, { t: 'anexo', nome: 'Correspondência enviada', ct: '393', det: 'As cartas enviadas no mês entram aqui no PDF final.' });
      C.push({ t: 'h2', x: 'CORRESPONDÊNCIA RECEBIDA' }, { t: 'anexo', nome: 'Correspondência recebida', ct: '393', det: 'As correspondências recebidas no mês entram aqui no PDF final.' });
      C.push({ t: 'h1', x: 'DECLARAÇÃO DE PARTICIPAÇÃO' }, { t: 'anexo', nome: 'Declaração de participação', ct: '393', det: 'As declarações de participação da equipe entram aqui no PDF final.' });
      C.push({ t: 'h1', x: 'RELATÓRIO FOTOGRÁFICO' }, { t: 'anexo', nome: 'Relatório fotográfico da estrutura da supervisora', ct: '393', det: 'As fotos do alojamento, do escritório, dos veículos e do laboratório entram aqui no PDF final.' });
      return C;
    }
    // ---------------- v363: Produto 07 escrito do zero, na ordem do enviado na 46ª. No texto corrido "OAE" (pedido do usuário em 10/12);
    // o nome próprio fica "Ponte X". As OAEs vêm do cadastro do site: as do 424 (Proarte) e as do item "OAEs sem Proarte".
    var Z07_TIT = 'RELATÓRIO DE SUPERVISÃO E APOIO À FISCALIZAÇÃO DE OBRAS E SERVIÇOS DE REABILITAÇÃO DE OAE';
    function oaes07() {
      var c4 = ct('ct-424'), sp = api.contratos().filter(function (c) { return api.semContrato && api.semContrato(c) && c.tipo === 'oae'; })[0], L = [];
      var nomeP = function (n) { n = String(n || '').trim(); return /^ponte\b/i.test(n) ? n : 'Ponte ' + n; }, nb = function (v) { v = Number(v); return isFinite(v) && v > 0 ? v : null; };
      ((c4 && c4.pontos) || []).forEach(function (p) { L.push({ p: p, pro: true }); });
      ((sp && sp.pontos) || []).forEach(function (p) { L.push({ p: p, pro: false }); });
      return L.filter(function (o) { return !window.SupKm.ponto(o.p).inc; }).map(function (o) {   // v408 (O13): a OAE de cadastro incompleto fica fora do Produto 07, como da lista
        var p = o.p, K = window.SupKm.ponto(p), temKm = K.km != null, loc = K.kmLocal != null;
        return { nome: nomeP(p.nome || p.codigo), pro: o.pro, km: K.km, kmLocal: K.kmLocal, snv: p.snv || '', ord: loc ? 624.7 + K.kmLocal : temKm ? K.km : 9999,
          kmCt: o.pro && p.kmContrato != null && p.kmContrato !== '' && isFinite(Number(p.kmContrato)) ? Number(p.kmContrato) : null, mun: p.municipio || '', tipo: p.material || '', ext: nb(p.extensao), larg: nb(p.largura), lat: nb(Math.abs(p.lat)) ? Number(p.lat) : null, lon: nb(Math.abs(p.lon)) ? Number(p.lon) : null, nota: p.nota != null && p.nota !== '' ? p.nota : null };
      }).sort(function (a, b) { return a.ord - b.ord; });
    }
    function kmOae(o) { return o.km != null && isFinite(o.km) ? km(o.km) : o.kmLocal != null ? 'local ' + km(o.kmLocal) : '—'; }
    function zTabOaes(l) {
      var H = function (t, c) { return { c: c, t: t, b: 1, fill: '#D9D9D9' }; }, v = function (x) { return x == null ? '—' : km(x); };
      var L = [{ h: 26, cels: [H('OAE', 0), H('km (eixo)', 1), H('km no contrato 424', 2), H('Extensão (m)', 3), H('Largura (m)', 4), H('Área calculada (m²)', 5), H('Tipo de estrutura', 6), H('Atendimento', 7)] }];
      l.forEach(function (o) { L.push({ h: 13, cels: [{ c: 0, t: o.nome, al: 'l' }, { c: 1, t: kmOae(o) }, { c: 2, t: o.kmCt != null ? km(o.kmCt) : '—' }, { c: 3, t: v(o.ext) }, { c: 4, t: v(o.larg) }, { c: 5, t: o.ext && o.larg ? km(Math.round(o.ext * o.larg * 100) / 100) : '—' }, { c: 6, t: o.tipo || 'Não consta', al: 'l' }, { c: 7, t: o.pro ? 'PROARTE (CT 424)' : 'Sem PROARTE' }] }); });
      var m = zTab([140, 46, 50, 48, 44, 56, 92, 78], L); m.pt = 7; return m;
    }
    function zTabCad07(l) {
      var H = function (t, c) { return { c: c, t: t, b: 1, fill: '#D9D9D9' }; }, g = function (x) { return x == null ? '—' : x.toFixed(6).replace('.', ','); };
      var L = [{ h: 26, cels: [H('OAE', 0), H('km', 1), H('SNV', 2), H('Município', 3), H('Latitude', 4), H('Longitude', 5), H('Nota proposta', 6)] }];
      l.forEach(function (o) { L.push({ h: 13, cels: [{ c: 0, t: o.nome, al: 'l' }, { c: 1, t: kmOae(o) }, { c: 2, t: o.snv || '—' }, { c: 3, t: o.mun || '—', al: 'l' }, { c: 4, t: g(o.lat) }, { c: 5, t: g(o.lon) }, { c: 6, t: o.nota == null ? '—' : String(o.nota) }] }); });
      var m = zTab([142, 56, 66, 84, 62, 62, 42], L); m.pt = 7; return m;
    }
    function corpo07(bs, rf) {
      var M = MES_UP(rf.iso), A = rf.iso.slice(0, 4), C = [], P = function (x, o) { var it = { t: 'p', x: x }; for (var q in o || {}) it[q] = o[q]; C.push(it); };
      var hj = new Date(), hoje = hj.getFullYear() + '-' + String(hj.getMonth() + 1).padStart(2, '0') + '-' + String(hj.getDate()).padStart(2, '0');
      var oa = oaes07(), nPro = oa.filter(function (o) { return o.pro; }).length, nSem = oa.length - nPro, c4 = ct('ct-424'), n424 = c4 ? numCt(c4) : '02 00424/2024';
      var nNc = 0, ctsNc = [], ref424 = null, outros = [], semDT = 0;
      var DIARIO = function () {
        P('O diário de atividades é utilizado para os principais acontecimentos de uma atividade, pois nele são registradas informações dos serviços executados, condições do tempo, ocorrência de acidentes, disponibilidade de recursos tanto pessoal quanto de maquinário de uma obra e todos os imprevistos ocorridos, como por exemplo, uma tempestade ou quebra de um equipamento.');
        P('O diário de atividades é uma importante fonte de informações, pois pode contribuir para a gestão do contrato e esclarecer possíveis conflitos.');
        P('O presente documento foi elaborado com base na norma DNIT 097/2007 – PRO: ELABORAÇÃO DE DIÁRIO DE OBRA DO DNIT PROCEDIMENTO.');
      };
      C.push({ t: 'h1', x: 'APRESENTAÇÃO' });
      P('O ' + rf.n + 'º Relatório Mensal do Produto 7 foi elaborado pelo CONSÓRCIO MAGNA – ENECON - MAGNA ENGENHARIA LTDA - ENECON ENGENHARIA LTDA, em atendimento ao contrato 02 00393/2022, firmado com o DEPARTAMENTO NACIONAL DE INFRAESTRUTURA DE TRANSPORTES – DNIT – SUPERINTENDÊNCIA REGIONAL DO ESTADO DO PARÁ, visando atender ao Relatório Técnico do produto 07, que, de periodicidade mensal, deve conter as informações detalhadas das ações desenvolvidas na Atividade A.7, relativas à Supervisão e Apoio à Fiscalização das Obras de Reabilitação de Obras de Arte Especiais (OAEs).');
      var as = zAssin(Z08B_RESP);
      if (as) C.push({ t: 'img', png: as, larg: 2600, opcional: 'assinatura de ' + Z08B_RESP, pend: 'assinatura de ' + Z08B_RESP });
      else C.push({ t: 'mao', x: 'assinatura de ' + Z08B_RESP + ' (a imagem guardada só entra quando o Administrador monta o relatório)' });
      C.push({ t: 'p', x: '_______________________________________________\n' + Z08B_RESP + '\nENGENHEIRO CIVIL', al: 'center', sem: true });
      C.push({ t: 'h2', x: 'DADOS DO RELATÓRIO' });
      P('Nº Relatório: RMP7 – ' + rf.n + 'º', { sem: true, b: true });
      C.push({ t: 'lista', itens: ['Nº Contrato: 02 00393 / 2022', 'Período: ' + M + '/' + A, 'Objetivo: Relatório de Supervisão e Apoio à Fiscalização de Obras e Serviços de Reabilitação de OAE – Produto 7.'], marca: '✓' });
      P('Em ' + M + ' de ' + A + ', a equipe técnica do consórcio MAGNA - ENECON percorreu a malha supervisionada do Lote Único, realizando a fiscalização das obras de reabilitação de Obras de Arte Especiais (OAEs) do trecho.');
      if (oa.length) {
        P('Na tabela seguinte são apresentadas as ' + oa.length + ' OAEs da BR-230/PA no trecho do Lote Único: ' + nPro + ' atendidas pelo contrato de reabilitação Nº ' + n424 + ' (PROARTE) e ' + nSem + ' sem contrato de reabilitação (sem PROARTE). A extensão e a largura são as do cadastro do site, e o tipo de estrutura sai quando consta no cadastro; o km é o do eixo da rodovia (nas da travessia urbana de Altamira, o km local do segmento 230UPA1005) e, nas do contrato 424, também o km citado no contrato. A área é calculada (extensão × largura). “—” e “Não consta”: o dado não consta no cadastro do site.');
        C.push({ t: 'leg', x: 'RESUMO DAS OBRAS DE ARTE ESPECIAIS (OAE) DO LOTE ÚNICO - PA' }, { t: 'tab', m: zTabOaes(oa), cab: 1 });
      } else C.push({ t: 'mao', x: 'tabela das OAEs do lote (o cadastro de OAEs não está no site)' });
      C.push({ t: 'h2', x: 'ESCOPO DO SERVIÇO DE SUPERVISÃO' }, { t: 'h3', x: 'PRODUTO 7 - SUPERVISÃO E APOIO À FISCALIZAÇÃO DE OBRAS E SERVIÇOS DE REABILITAÇÃO DE OAE' });
      P('Relatório do Produto:', { sem: true, b: true });
      C.push({ t: 'lista', itens: ['O Relatório Técnico 7 contém informações detalhadas das ações desenvolvidas, relativas à Supervisão e Apoio à Fiscalização de Obras e Serviços de Reabilitação de OAE;',
        'O Relatório contém, por contrato, os serviços de reabilitação de OAE executados no mês, o registro fotográfico, o diário de obra e o quadro de não conformidade.'] });
      C.push({ t: 'h2', x: 'IDENTIFICAÇÃO DOS CONTRATOS SUPERVISIONADOS' });
      P('Os contratos do Lote Único de Supervisão englobam ações de manutenção e de restauração rodoviária, seja na malha pavimentada, seja na malha não pavimentada.');
      P('As atividades de manutenção estão divididas em Contratos de Manutenção do tipo “PATO” – Plano Anual de Trabalho e Orçamento e Reconstrução; a reabilitação das OAEs é feita pelo contrato Nº ' + n424 + ' (PROARTE).');
      P('A seguir é apresentada a relação dos contratos fiscalizados por este Consórcio, Lote Único.');
      var ids07 = sup07(rf.iso);   // v364 (Neon): o 424 (PROARTE) também na lista do 07
      C.push({ t: 'paisagem', on: true }, { t: 'leg', x: 'IDENTIFICAÇÃO DOS CONTRATOS SUPERVISIONADOS' }, { t: 'tab', m: relModMestra(rf.iso, ids07), cab: 5 });
      if (!ids07.every(ctX)) C.push({ t: 'mao', x: 'na lista mestra, os contratos ' + ids07.filter(function (id) { return !ctX(id); }).map(function (id) { return id.replace('ct-', ''); }).join(', ') + ' (não estão no cadastro do site)' });
      C.push({ t: 'paisagem', on: false });
      C.push({ t: 'h2', x: 'IDENTIFICAÇÃO DAS OBRAS DE ARTE ESPECIAIS SUPERVISIONADAS' });
      if (oa.length) {
        P('No segmento há um total de ' + oa.length + ' OAEs ao longo da BR-230/PA, no trecho do Lote Único. As ' + nPro + ' do contrato Nº ' + n424 + ' recebem os serviços de reabilitação do PROARTE; as outras ' + nSem + ' não têm contrato de reabilitação e são acompanhadas pela supervisão. A seguir, o cadastro de cada uma: km do eixo da rodovia, SNV, município, coordenadas e nota proposta de condição da OAE (1 a 5) quando constam no cadastro do site (“—”: não consta).');
        C.push({ t: 'leg', x: 'LEVANTAMENTO E CADASTRO DAS OBRAS DE ARTE ESPECIAIS (OAE)' }, { t: 'tab', m: zTabCad07(oa), cab: 1 });
        // v364 (Sol): as NC das OAEs sem PROARTE (item "OAEs sem Proarte" do site) também aparecem, já que o texto diz que são acompanhadas
        var spI = api.contratos().filter(function (c) { return api.semContrato && api.semContrato(c) && c.tipo === 'oae'; })[0];
        if (spI) {
          var ncS = ncDoMes(spI.id, rf.iso), sdS = ncS.filter(function (y) { return !y.desde; }).length;
          C.push({ t: 'h3', x: 'NÃO CONFORMIDADES DAS OAEs SEM PROARTE' });
          if (ncS.length) {
            nNc += ncS.length; ctsNc.push('das OAEs sem PROARTE'); semDT += sdS;
            P('O quadro a seguir traz as não conformidades registradas pela supervisão nas OAEs sem PROARTE que seguem abertas ou em correção em ' + dBr(hoje) + ' e que foram abertas até o fim de ' + mesNome(rf.iso) + '. As já encerradas nessa data não constam.' + (sdS ? ' ' + (sdS > 1 ? sdS + ' delas não têm' : 'Uma delas não tem') + ' a data de abertura registrada.' : ''));
            C.push({ t: 'leg', x: 'NÃO CONFORMIDADES – OAEs SEM PROARTE' }, { t: 'tab', m: zTabNc(ncS), cab: 1 });
          } else P('Em ' + dBr(hoje) + ', não há não conformidade aberta ou em correção registrada pela supervisão nas OAEs sem PROARTE com abertura até o fim de ' + mesNome(rf.iso) + '.');
        }
      } else C.push({ t: 'mao', x: 'cadastro das OAEs do lote' });
      bs.forEach(function (x) {
        if (x.k3 === '393') {
          if (x.cd && x.cd.geral) return;
          C.push({ t: 'h1', x: 'DIÁRIO DE OBRA DA SUPERVISORA' }); DIARIO();
          C.push({ t: 'anexo', nome: 'Diário de obra da supervisora', ct: '393', det: 'O RDO da supervisão do mês entra aqui no PDF final.' });
          return;
        }
        if (x.falta) { C.push({ t: 'h1', x: 'CONTRATO Nº ' + x.k3 }, { t: 'mao', x: 'capítulo do contrato ' + x.k3 + ' (o contrato não está no cadastro do site)' }); return; }
        var c = x.c, cd = x.cd, num = numCt(c), teve = null;
        C.push({ t: 'h1', x: empUp(c) + ' – CONTRATO Nº ' + num });
        C.push({ t: 'h2', x: 'MAPA DO CONTRATO' }, { t: 'leg', tipo: 'Figura', x: 'MAPA DE LOCALIZAÇÃO CONTRATO Nº ' + num }, { t: 'mapa', ct: x.k3 });
        C.push({ t: 'h2', x: 'SERVIÇOS EXECUTADOS' });
        if (cd.intro) P(cd.intro.replace('procedeu visitas no', 'percorreu o')); else C.push({ t: 'mao', x: 'trecho do contrato ' + num + ' (km e extensão: a ficha do contrato não tem o km)' });
        if (c.id === 'ct-424') {
          var pn = cd.pontes;
          if (!pn) C.push({ t: 'mao', x: 'serviços de reabilitação de OAE de ' + mesNome(rf.iso, true) + ' (a medição do 424 não está no site)' });
          else if (pn.semMed) C.push({ t: 'mao', x: 'serviços de reabilitação de OAE de ' + mesNome(rf.iso, true) + ': não há medição do 424 com essa competência no site' });
          else {
            var ns = pn.lista.map(function (o) { return /^ponte\b/i.test(o.nome) ? o.nome : 'Ponte ' + o.nome; });
            teve = ns.length > 0; ref424 = ns;
            if (!teve && pn.avisos && pn.avisos.length) { teve = null; ref424 = null; }   // (Neon, 2ª) serviço só no SIAC: nada de afirmar que não houve
            if (teve) {
              P('No mês de ' + M + ', foi executado o serviço de reabilitação de OAE em ' + (ns.length > 1 ? ns.length + ' OAEs: ' + ns.slice(0, -1).join(', ') + ' e ' + ns[ns.length - 1] : '1 OAE, a ' + ns[0]) + '. De forma detalhada:');
              pn.lista.forEach(function (o, i) {
                C.push({ t: 'pb', x: ns[i] + ':' });
                C.push({ t: 'tab', m: zTab([60, 270, 60, 80], [{ h: 18, cels: [{ c: 0, t: 'Código', b: 1, fill: '#D9D9D9' }, { c: 1, t: 'Serviço', b: 1, fill: '#D9D9D9' }, { c: 2, t: 'Unidade', b: 1, fill: '#D9D9D9' }, { c: 3, t: 'Quantidade', b: 1, fill: '#D9D9D9' }] }].concat(
                  o.linhas.map(function (l) { return { cels: [{ c: 0, t: l[0] || '—' }, { c: 1, t: l[1], al: 'l' }, { c: 2, t: l[2] || '—' }, { c: 3, t: l[3], al: 'r' }] }; }))), cab: 1 });
              });
              if (pn.avisos && pn.avisos.length) C.push({ t: 'mao', x: 'conferir: ' + pn.avisos.join(' ') });
            } else if (pn.avisos && pn.avisos.length) C.push({ t: 'mao', x: 'conferir: o SIAC tem serviço de OAE no mês que a memória de cálculo do site não distribui por OAE; escreva aqui em quais OAEs foi feito. ' + pn.avisos.join(' ') });   // (Neon, fase A) sem afirmar "não houve"
            else P('No mês de ' + M + ', não foi executado serviço de reabilitação de OAE no contrato.');
            var mps = pn.mps || [], vr = mps.length > 1, mpL = mps.slice(0, -1).join(', ') + (vr ? ' e ' : '') + mps[mps.length - 1];
            if (teve) {
              P('Observação: as quantidades por OAE são as da memória de cálculo da' + (vr ? 's ' + mpL + ' medições' : ' ' + mpL + ' medição') + ' do contrato (competência ' + mesNome(rf.iso) + '), registrada' + (vr ? 's' : '') + ' no site.' +
                (pn.semSiac ? ' O Controle Físico do SIAC ' + (vr ? 'dessas medições' : 'desta medição') + ' não estava disponível no site para conferência no fechamento do presente relatório.' : pn.dif && pn.dif.length ? '' :
                  pn.conc && pn.conc.length ? ' As diferenças entre a memória de cálculo e o Controle Físico do SIAC ' + (pn.conc.length > 1 ? '(códigos ' + pn.conc.join(', ') + ') foram conciliadas' : '(código ' + pn.conc[0] + ') foi conciliada') + ' pela supervisão.' :
                  ' A soma de cada serviço' + (pn.avisos && pn.avisos.length ? ' com código cadastrado' : '') + ' confere com o Controle Físico do SIAC da' + (vr ? 's mesmas medições.' : ' mesma medição.')));
            } else P('Observação: conforme a' + (vr ? 's ' + mpL + ' medições' : ' ' + mpL + ' medição') + ' do contrato (competência ' + mesNome(rf.iso) + ') e as informações disponíveis no SIAC até o fechamento do presente relatório.');
            {
              if (pn.dif && pn.dif.length) {
                P('A soma das OAEs difere do Controle Físico do SIAC (quantidade líquida da mesma medição) nos serviços a seguir; os dois valores ficam registrados para conferência com a fiscalização:');
                C.push({ t: 'leg', x: 'CONFERÊNCIA COM O SIAC – CONTRATO Nº ' + num }, { t: 'tab', m: zTab([56, 220, 46, 84, 84], [{ h: 26, cels: ['Código', 'Serviço', 'Unidade', 'Soma das OAEs (memória)', 'SIAC (líquida)'].map(function (t, j) { return { c: j, t: t, b: 1, fill: '#D9D9D9' }; }) }].concat(
                  pn.dif.map(function (d) { return { cels: [{ c: 0, t: d[0] }, { c: 1, t: d[1], al: 'l' }, { c: 2, t: d[2] }, { c: 3, t: d[3], al: 'r' }, { c: 4, t: d[4], al: 'r' }] }; }))), cab: 1 });
              }
            }
          }
        } else {
          teve = cd.oaeTeve === 'sim' ? true : cd.oaeTeve === 'nao' ? false : null;   // v367: a escolha manda no texto
          if (teve === false) P(oaeNao(c.id, rf.iso));
          else if (teve === true && cd.oae && OAE_NEG.test(cd.oae)) C.push({ t: 'mao', x: 'conferir: no ' + num + ' está marcado que houve serviço de OAE, mas a frase do mês diz que não houve (Textos do mês)' });
          else if (teve === true && cd.oae) { cd.oae = cd.oae.replace(/([Ss]ervi[çc]o de )?[Rr]eforma de pontes?\b(?!\s+(?:sobre|do|da|dos|das)\b)/g, function (m, a) { return (a || '') + 'reabilitação de OAE'; }); P(cd.oae); }
          else C.push({ t: 'mao', x: teve ? 'descrição do serviço de reabilitação de OAE de ' + mesNome(rf.iso, true) + ' no ' + num + ' (marcado "Sim" em Textos do mês, mas sem a descrição)' : 'serviço de reabilitação de OAE de ' + mesNome(rf.iso, true) + ' no ' + num + ' (responda em Textos do mês: Houve serviço de OAE no mês?)' });
        }
        C.push({ t: 'h2', x: 'REGISTRO FOTOGRÁFICO' });
        if (teve === false) P('Não há registro fotográfico de reabilitação de OAE no mês, pois não houve serviço no contrato.');
        else if (teve === true) C.push({ t: 'anexo', nome: 'Registro fotográfico', ct: x.k3, det: 'As fotos do mês dos serviços nas OAEs entram aqui no PDF final.' });
        else C.push({ t: 'mao', x: 'registro fotográfico do ' + num + (c.id === 'ct-424' ? ' (sem a medição do 424 do mês, o site não sabe se houve serviço)' : ' (marque em Textos do mês se houve serviço de OAE no mês)') });
        if (teve === true && c.id !== 'ct-424') outros.push(num);
        C.push({ t: 'h2', x: 'DIÁRIO DE OBRA' }); DIARIO();
        C.push({ t: 'anexo', nome: 'Diário de obra', ct: x.k3, det: 'Os registros do diário de obra (RDO) do mês entram aqui no PDF final.' });
        C.push({ t: 'h2', x: 'QUADRO DE NÃO CONFORMIDADE' });
        var nc = cd.ncs || [], semD = nc.filter(function (y) { return !y.desde; }).length;
        if (nc.length) {
          nNc += nc.length; ctsNc.push(num); semDT += semD;
          P('O quadro a seguir traz as não conformidades registradas pela supervisão no contrato que seguem abertas ou em correção em ' + dBr(hoje) + ' e que foram abertas até o fim de ' + mesNome(rf.iso) + '. As já encerradas nessa data não constam.' +
            (semD ? ' ' + (semD > 1 ? semD + ' delas não têm' : 'Uma delas não tem') + ' a data de abertura registrada.' : ''));
          C.push({ t: 'leg', x: 'NÃO CONFORMIDADES – CONTRATO Nº ' + num }, { t: 'tab', m: zTabNc(nc), cab: 1 });
        } else P('Em ' + dBr(hoje) + ', não há não conformidade aberta ou em correção registrada pela supervisão no contrato com abertura até o fim de ' + mesNome(rf.iso) + '.');
      });
      C.push({ t: 'h1', x: 'CONSIDERAÇÕES FINAIS' });
      P('A partir dos dados apresentados no presente relatório, os contratos supervisionados em andamento foram acompanhados pela supervisão no mês por meio de visitas ao trecho e do diário de obra' + (ref424 && ref424.length || outros.length ? ', com registro fotográfico dos serviços executados' : '') + '.');
      if (ref424) P(ref424.length ? 'No mês de ' + M + ', o contrato Nº ' + n424 + ' executou serviços de reabilitação em ' + (ref424.length > 1 ? ref424.length + ' OAEs (' + ref424.slice(0, -1).join(', ') + ' e ' + ref424[ref424.length - 1] + ')' : '1 OAE (' + ref424[0] + ')') + ', detalhados no capítulo do contrato.'
        : 'No mês de ' + M + ', o contrato Nº ' + n424 + ' não executou serviço de reabilitação de OAE.');
      if (outros.length) P((ref424 && ref424.length ? 'Também houve' : 'Houve') + ' serviço em OAE no' + (outros.length > 1 ? 's contratos ' : ' contrato ') + outros.map(function (n) { return 'Nº ' + n; }).join(' e ') + ', conforme o capítulo de cada contrato.');
      var ondeNc = ctsNc.map(function (n) { return /^\d/.test(n) ? 'no contrato Nº ' + n : 'nas OAEs sem PROARTE'; }).join(', ').replace(/, ([^,]*)$/, ' e $1');
      P(nNc ? 'Em ' + dBr(hoje) + ', ' + (nNc > 1 ? 'seguem abertas ou em correção ' + nNc + ' não conformidades' : 'segue aberta ou em correção 1 não conformidade') + ' ' + ondeNc + ', ' + (ctsNc.length > 1 ? 'detalhadas nos quadros de cada capítulo' : (nNc > 1 ? 'detalhadas no quadro correspondente' : 'detalhada no quadro correspondente')) + ', em acompanhamento pela supervisão.' + (semDT ? ' ' + (semDT > 1 ? semDT + ' delas não têm' : 'Uma delas não tem') + ' a data de abertura registrada.' : '')
        : 'Em ' + dBr(hoje) + ', não há não conformidade aberta ou em correção registrada pela supervisão nos contratos e nas OAEs deste produto com abertura até o fim de ' + mesNome(rf.iso) + '.');
      return C;
    }
    // v349: Produto 07 · as pontes do 424 com serviço no mês (medição do 424 no site), uma tabela por ponte: código, serviço, unidade e quantidade
    // (nome completo e código do cadastro do contrato, catServ, tirado do controle financeiro do SIAC), em ordem alfabética, como a equipe faz
    function unPonte(u) { u = String(u || '').trim(); return { m2: 'm²', m3: 'm³', und: 'Und', un: 'Und' }[u.toLowerCase()] || u; }
    function qtdPonte(v) { return Number(v).toLocaleString('pt-BR', { minimumFractionDigits: 3, maximumFractionDigits: 3 }); }
    // ---------------- v376 (melhoria 8): "na MP" separado de "no SIAC" e a conciliação por código (MP × Controle Físico do SIAC da mesma medição).
    // A decisão de cada diferença fica no mês do contrato (sup_mes.dados.concilia[n][código]) com quem e quando; no 424 o código decidido sai das conferências do P07.
    // (Neon, 3ª) a decisão é da medição (n) e só vale enquanto MP e SIAC trazem os mesmos números da hora da decisão
    function concDec(cid, iso, n) { var d = ((mesRow(cid, iso) || {}).dados || {}).concilia || {}; return d[n] || {}; }
    var CONC_TOL = 0.0005;
    function concVale(dec, a, b) { if (!dec) return false; var ig = function (x, y) { return x == null || y == null ? x == null && y == null : Math.abs(x - y) <= CONC_TOL; }; return ig(dec.mp, a) && ig(dec.siac, b); }
    function mpRef(x) { var d = (x && x.dados) || {}; return String((d.med && d.med.ref) || (d.siac && d.siac.inicio) || '').slice(0, 7); }
    function concSit(cid, iso) {
      pvCarrega(cid);
      var r = pvDados[cid]; if (!r) return pvErr[cid] ? { erro: pvErr[cid] } : { lendo: 1 };
      var c = ct(cid), ref = iso.slice(0, 7), sv = r.base && r.base.siac && r.base.siac.servicos;
      var mps = (r.mps || []).filter(function (x) { return mpRef(x) === ref; });
      return { meds: mps.map(function (mp) {
        var sx = (mp.dados && mp.dados.siac) || {}, mS = sv && sv.itens && sv.med ? sv.med[mp.n] : null, qm = {}, qs = {}, dif = [], dec = concDec(cid, iso, mp.n);
        Object.keys((mp.dados && mp.dados.pontes) || {}).forEach(function (pid) {
          (mp.dados.pontes[pid].s || []).forEach(function (t) {
            var ch = String(t[0] || ''), tem = ch.indexOf('|') >= 0, cod = tem ? ch.split('|')[0].trim() : '', nm = tem ? ch.split('|').slice(1).join('|').trim() : ch.trim();
            if (!/^\d/.test(cod)) cod = c && c.catServ && c.catServ[nm] ? String(c.catServ[nm][0]) : '';
            if (!/^\d/.test(cod)) return;
            var sm = (mp.dados.serv || {})[ch] || {};
            if (!qm[cod]) qm[cod] = { d: nm, u: sm.un || '', q: 0 }; qm[cod].q += Number(t[1]) || 0;
          });
        });
        if (mS) (mS.l || []).forEach(function (x) { var it = sv.itens[x[0]]; if (!it) return; var k = String(it[0]); if (!qs[k]) qs[k] = { d: descServ(it[2]), u: it[3] || '', q: 0 }; qs[k].q += Number(x[1]) || 0; });
        var temMp = Object.keys(qm).length > 0;
        // (Neon, 3ª) no 424 compara mesmo sem serviço distribuído na MP (o que está só no SIAC também se concilia); a tolerância é a do P07
        if (mS && (temMp || cid === 'ct-424')) Object.keys(qm).concat(Object.keys(qs).filter(function (k) { return !qm[k]; })).forEach(function (k) {
          var a = qm[k] ? qm[k].q : 0, b = qs[k] ? qs[k].q : 0; if (Math.abs(a - b) <= CONC_TOL) return;
          var aV = qm[k] ? a : null, bV = qs[k] ? b : null, dk = dec[k] || null, vale = concVale(dk, aV, bV);
          dif.push({ cod: k, d: (qs[k] || qm[k]).d, u: (qs[k] || qm[k]).u, mp: aV, siac: bV, dec: vale ? dk : null, velha: dk && !vale ? dk : null });
        });
        dif.sort(function (x, y) { return x.cod < y.cod ? -1 : x.cod > y.cod ? 1 : 0; });
        return { n: mp.n, siac: !!(mS || sx.processado), siacServ: !!mS, temMp: temMp, proc: sx.processado || '', dif: dif, abertas: dif.filter(function (x) { return !x.dec; }).length };
      }) };
    }
    var concVai = false;
    function concPg(cid) {
      var c = ct(cid), iso = mesSel || mesPadrao(); mesCarrega();
      if (!c) return tit('Conciliar', 'Contrato fora do cadastro.');
      var k = concSit(cid, iso), ed = api.pode();
      var cab = tit('Conciliar · ' + numCt(c) + ' · ' + mesNome(iso), 'A medição da construtora (MP, carregada no site) e o Controle Físico do SIAC da mesma medição, código a código. Cada diferença pede uma decisão; ela fica guardada com quem e quando e vale para os relatórios do mês.');
      if (k.lendo || !mesRows) return cab + '<p class="sup-nota">' + (k.lendo ? 'Lendo as medições…' : mesEspera('Lendo as medições…')) + '</p>';
      if (k.erro) return cab + '<p class="sup-nota sup-falta">Não deu para ler as medições do contrato agora.</p>';
      if (!k.meds.length) return cab + '<p class="sup-nota">Nenhuma medição da construtora de ' + esc(mesNome(iso)) + ' carregada no site.</p>';
      var DEC = { siac: 'vale o SIAC', mp: 'vale a MP', igual: 'mesmo serviço' };
      return cab + k.meds.map(function (m) {
        var top = '<h4 class="sup-sub">' + m.n + 'ª medição · na MP ✓ · ' + (m.siacServ ? 'no SIAC ✓' + (m.proc ? ' (processada em ' + esc(dBr(m.proc)) + ')' : '') : m.siac ? 'no SIAC, sem o Controle Físico por serviço lido' : 'SIAC aguardando') + '</h4>';
        if (!m.siacServ) return top + '<p class="sup-nota">Sem o Controle Físico do SIAC desta medição no site: a conciliação espera a próxima leitura do SIAC.</p>';
        if (!m.temMp && !m.dif.length) return top + '<p class="sup-nota">A MP desta medição não traz serviços por código: nada a conciliar.</p>';
        if (!m.dif.length) return top + '<p class="sup-nota">MP e SIAC iguais em todos os códigos.</p>';
        return top + '<div class="sup-tab"><table><thead><tr><th>Código</th><th>Serviço</th><th class="n">MP</th><th class="n">SIAC</th><th>Decisão</th></tr></thead><tbody>' + m.dif.map(function (x) {
          var q = function (v) { return v == null ? '—' : qtd(Math.round(v * 1000) / 1000) + (x.u ? ' ' + esc(x.u) : ''); };
          return '<tr><td>' + esc(x.cod) + '</td><td>' + esc(x.d) + (x.mp == null ? ' <small class="sup-cinza">(só no SIAC)</small>' : x.siac == null ? ' <small class="sup-cinza">(só na MP)</small>' : '') + '</td><td class="n">' + q(x.mp) + '</td><td class="n">' + q(x.siac) + '</td><td>' +
            (x.dec ? '<span class="sup-sel ok">' + esc(DEC[x.dec.dec] || x.dec.dec) + '</span> <small class="sup-cinza">' + esc(x.dec.por || '') + ', ' + esc(x.dec.em ? new Date(x.dec.em).toLocaleDateString('pt-BR') : '') + '</small> ' :
              x.velha ? '<span class="sup-sel lar">decidir de novo</span> <small class="sup-cinza">' + esc(DEC[x.velha.dec] || x.velha.dec) + ' em ' + esc(x.velha.em ? new Date(x.velha.em).toLocaleDateString('pt-BR') : '') + ', mas os números mudaram desde então</small> ' : '') +
            (ed ? Object.keys(DEC).filter(function (d) { return !x.dec || x.dec.dec !== d; }).map(function (d) { return '<button type="button" class="btn small" data-s="conc-dec" data-cid="' + esc(cid) + '" data-n="' + m.n + '" data-k="' + esc(x.cod) + '" data-v="' + d + '"' + (concVai ? ' disabled' : '') + '>' + esc(DEC[d].replace(/^./, function (z) { return z.toUpperCase(); })) + '</button>'; }).join(' ') + (x.dec ? ' <button type="button" class="btn small" data-s="conc-dec" data-cid="' + esc(cid) + '" data-n="' + m.n + '" data-k="' + esc(x.cod) + '" data-v=""' + (concVai ? ' disabled' : '') + '>Desfazer</button>' : '') : '') + '</td></tr>';
        }).join('') + '</tbody></table></div>';
      }).join('');
    }
    function concGrava(b) {
      var cid = b.getAttribute('data-cid'), n = b.getAttribute('data-n'), k = b.getAttribute('data-k'), v = b.getAttribute('data-v'), iso = mesSel || mesPadrao();
      if (concVai || !api.pode()) return;
      var row = mesRow(cid, iso), d = JSON.parse(JSON.stringify((row && row.dados) || {})), g = concSit(cid, iso), m = (g.meds || []).filter(function (x) { return String(x.n) === n; })[0], x = m && m.dif.filter(function (y) { return y.cod === k; })[0];
      d.concilia = d.concilia || {}; d.concilia[n] = d.concilia[n] || {};
      if (v) d.concilia[n][k] = { dec: v, mp: x ? x.mp : null, siac: x ? x.siac : null, por: api.nome(), em: new Date().toISOString() }; else delete d.concilia[n][k];
      var v0 = row ? row.versao : 0; concVai = true; desenha('manter');
      mesGravarH(cid, iso, d, v0).then(function (r) { if (mesRows) mesRows[cid + '|' + iso] = { contrato: cid, mes: iso, dados: d, versao: (r && r.versao) || v0 + 1, por: api.nome(), em: new Date().toISOString() }; },
        function (e) { api.toast('Não deu para gravar a decisão: ' + erroTxt(e) + '.', 6000); mesCarrega(true); })
        .then(function () { concVai = false; if (f && f.isConnected) desenha('manter'); });
    }
    function relPontes(iso) {
      var c = ct('ct-424'), r = pvDados['ct-424'], ref = iso.slice(0, 7);
      if (!c) return { st: 'falta', det: 'o contrato 424 não está no site' };
      if (!r) { pvCarrega('ct-424'); return { st: pvErr['ct-424'] ? 'falta' : 'igual', lendo: !pvErr['ct-424'], naoLeu: !!pvErr['ct-424'], det: pvErr['ct-424'] ? 'não deu para ler as medições do 424' : 'lendo as medições do 424…' }; }
      var refDe = function (x) { return (x.dados && x.dados.med && x.dados.med.ref) || ''; };
      var mps = (r.mps || []).filter(function (x) { return mpRef(x) === ref; }), depois = (r.mps || []).some(function (x) { return mpRef(x) > ref; });
      if (!mps.length && !depois) return { st: 'falta', det: 'a medição de ' + mesNome(iso, true) + ' do 424 ainda não está no site' };
      if (!mps.length) return { st: 'mao', det: 'não há medição (MP) do 424 com competência ' + mesNome(iso, true) + ' no site: o site não conclui que não houve serviço', pontes: { semMed: true, lista: [], avisos: [] } };   // v364 (Sol)
      var por = {}, av = [], totMp = {};
      mps.forEach(function (mp) {
        var pts = (mp.dados && mp.dados.pontes) || {};
        Object.keys(pts).forEach(function (pid) {
          (pts[pid].s || []).forEach(function (sv) {
            var nm = String(sv[0] || '').split('|').pop().trim(), q = Number(sv[1]) || 0; if (!nm || !q) return;
            if (!por[pid]) por[pid] = {}; por[pid][nm] = (por[pid][nm] || 0) + q;
          });
        });
      });
      var semCat = [];
      var lista = Object.keys(por).map(function (pid) {
        var p = (c.pontos || []).filter(function (x) { return x.id === pid; })[0], nome = String((p && (p.nome || p.codigo)) || pid).trim();
        var linhas = Object.keys(por[pid]).map(function (nm) {
          var cat = c.catServ && c.catServ[nm]; if (!cat && semCat.indexOf(nm) < 0) semCat.push(nm);
          if (cat) { var kc = String(cat[0]); if (!totMp[kc]) totMp[kc] = { d: String(cat[1]), u: unPonte(cat[2]), q: 0 }; totMp[kc].q += por[pid][nm]; }
          return [cat ? String(cat[0]) : '', cat ? String(cat[1]) : nm, unPonte(cat ? cat[2] : ''), qtdPonte(Math.round(por[pid][nm] * 1000) / 1000)];
        }).sort(function (a, b) { return !a[0] !== !b[0] ? (a[0] ? -1 : 1) : a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : 0; });   // sem código no fim
        return { nome: nome, linhas: linhas };
      }).sort(function (a, b) { return a.nome.localeCompare(b.nome, 'pt-BR'); });
      if (semCat.length) av.push('424: serviço sem código no cadastro do contrato (saiu sem código e sem unidade): ' + semCat.join('; ') + '.');
      // v364 (Sol): as quantidades por OAE vêm da memória da medição (MP); confere a soma de cada serviço com o Controle Físico do SIAC (líquida da mesma medição)
      var svS = r.base && r.base.siac && r.base.siac.servicos, dif = [], semSiac = !(svS && svS.itens && svS.med), qS = {};
      if (!semSiac) mps.forEach(function (mp) {
        var md = svS.med[mp.n]; if (!md) { semSiac = true; return; }
        (md.l || []).forEach(function (x) { var it = svS.itens[x[0]]; if (!it) return; var k = String(it[0]); if (!qS[k]) qS[k] = { d: descServ(it[2]), u: unPonte(it[3]), q: 0 }; qS[k].q += Number(x[1]) || 0; });
      });
      if (!semSiac) {
        var deOae = {};   // v365 (Sol): os códigos que já apareceram na memória por OAE de qualquer medição do 424
        (r.mps || []).forEach(function (mp) { var pts = (mp.dados && mp.dados.pontes) || {}; Object.keys(pts).forEach(function (pid) { (pts[pid].s || []).forEach(function (sv) { var nm = String(sv[0] || '').split('|').pop().trim(), cat = c.catServ && c.catServ[nm]; if (cat) deOae[String(cat[0])] = 1; }); }); });
        // v375 (Neon, melhoria 1): todo código com quantidade no SIAC entra na conferência, mesmo o que nunca apareceu na memória por OAE
        // (na 46ª o 93451, 10,553 m³, ficou fora das tabelas e da Tabela 4); o que está só no SIAC vai marcado para a equipe conferir
        var soSiac = Object.keys(qS).filter(function (k) { return !totMp[k] && Math.abs(qS[k].q) > 0.0005; });
        var ks = Object.keys(totMp).concat(soSiac);
        ks.forEach(function (k) { var a = totMp[k] ? totMp[k].q : 0, b = qS[k] ? qS[k].q : 0; if (Math.abs(a - b) > 0.0005) dif.push([k, (totMp[k] || qS[k]).d + (!totMp[k] ? (deOae[k] ? ' (só no SIAC)' : ' (só no SIAC: nunca veio na memória por OAE)') : ''), (totMp[k] || qS[k]).u, qtdPonte(Math.round(a * 1000) / 1000), qtdPonte(Math.round(b * 1000) / 1000)]); });
        // v376 (melhoria 8): o código conciliado como "vale a MP" ou "mesmo serviço" (decisão válida em toda medição do mês) não volta como diferença;
        // (Neon, 3ª) "vale o SIAC" continua pedindo a distribuição por OAE (o Word usa a memória por OAE)
        var k4 = concSit('ct-424', iso), ok4 = {}, ab4 = {}, conc4 = [], vS4 = {};
        ((k4 && k4.meds) || []).forEach(function (m) { m.dif.forEach(function (x) { if (x.dec && x.dec.dec !== 'siac') ok4[x.cod] = 1; else ab4[x.cod] = 1; if (x.dec && x.dec.dec === 'siac') vS4[x.cod] = 1; }); });
        var dc4 = function (k) { return ok4[k] && !ab4[k]; };
        dif = dif.filter(function (x) { if (dc4(x[0])) { conc4.push(x[0]); return false; } return true; }); soSiac = soSiac.filter(function (k) { return !dc4(k); });
        Object.keys(vS4).forEach(function (k) { av.push('424: o código ' + k + ' foi conciliado como "vale o SIAC": ajuste a quantidade por OAE no texto.'); });
        if (soSiac.length) av.push('424: ' + soSiac.length + ' serviço(s) do Controle Físico do SIAC desta medição sem quantidade na memória por OAE (' + soSiac.join(', ') + '): conferir em qual OAE foi feito.');
        dif.sort(function (x, y) { return x[0] < y[0] ? -1 : x[0] > y[0] ? 1 : 0; });
      }
      var ns = lista.map(function (o) { return o.nome; }), MS = MES_UP(iso);
      var txt = lista.length ? 'No mês de ' + MS + ', foi executado o serviço de reabilitação de OAE, ' + (ns.length > 1 ? 'nas OAEs ' + ns.slice(0, -1).join(', ') + ' e ' + ns[ns.length - 1] : 'na OAE ' + ns[0]) + '. De forma detalhada:'
        : av.length ? 'Conferir: o SIAC tem serviço de OAE no mês que a memória de cálculo do site não distribui por OAE (' + MS + ').' : 'No mês de ' + MS + ', não foi executado serviço de reabilitação de OAE.';
      var html = '<p>' + esc(txt) + '</p>' + lista.map(function (o) {
        return '<p><b>' + esc(/^ponte\b/i.test(o.nome) ? o.nome : 'Ponte ' + o.nome) + ':</b></p><table class="sup-tab-pt"><thead><tr><th>Código</th><th>Serviço</th><th>Unidade</th><th class="n">Quantidade</th></tr></thead><tbody>' +
          o.linhas.map(function (l) { return '<tr><td>' + esc(l[0]) + '</td><td>' + esc(l[1]) + '</td><td>' + esc(l[2]) + '</td><td class="n">' + esc(l[3]) + '</td></tr>'; }).join('') + '</tbody></table>';
      }).join('');
      return { st: semCat.length || dif.length || semSiac ? 'copia' : 'auto', det: (dif.length ? dif.length + ' serviço(s) com soma das OAEs diferente do Controle Físico do SIAC (conferir) · ' : '') + (semSiac ? 'sem o Controle Físico do SIAC desta medição para conferir · ' : '') + (semCat.length ? semCat.length + ' serviço(s) sem código no cadastro do 424 (conferir) · ' : '') + (lista.length ? lista.length + (lista.length > 1 ? ' OAEs' : ' OAE') + ' com serviço na medição de ' + mesNome(iso, true) + ' (' + mps.map(function (x) { return x.n + 'ª'; }).join(', ') + ')' : 'nenhuma OAE com serviço em ' + mesNome(iso, true)),
        html: html, pontes: { txt: txt, lista: lista, avisos: av, dif: dif, semSiac: semSiac, conc: typeof conc4 !== 'undefined' ? conc4 : [], mps: mps.map(function (x) { return x.n + 'ª'; }) } };
    }
    // a imagem de um modelo de tabela (o mesmo desenho do "Baixar a imagem", com quebra de linha e cores das notas)
    function relCanvas(m) {
      var E = 2, W = m.w.reduce(function (a, b) { return a + b; }, 0), H = m.h.reduce(function (a, b) { return a + b; }, 0), fonte = m.fonte === 'Times New Roman' ? '"Times New Roman", Tinos, serif' : 'Calibri, Carlito, Arial, sans-serif';
      var xs = [0], ys = [0], i; for (i = 0; i < m.w.length; i++) xs.push(xs[i] + m.w[i]); for (i = 0; i < m.h.length; i++) ys.push(ys[i] + m.h[i]);
      var cv = document.createElement('canvas'); cv.width = (W + 2) * E; cv.height = (H + 2) * E;
      var g = cv.getContext('2d'); g.scale(E, E); g.translate(1, 1); g.fillStyle = '#fff'; g.fillRect(-1, -1, W + 2, H + 2); g.textBaseline = 'middle';
      m.cel.forEach(function (x) {
        var x0 = xs[x.c], x1 = xs[Math.min(m.w.length, x.c + (x.cs || 1))], y0 = ys[x.r], y1 = ys[Math.min(m.h.length, x.r + (x.rs || 1))];
        g.fillStyle = x.fill || '#fff'; g.fillRect(x0, y0, x1 - x0, y1 - y0);
        g.strokeStyle = '#000'; g.lineWidth = 0.8; g.strokeRect(x0 + 0.4, y0 + 0.4, x1 - x0 - 0.8, y1 - y0 - 0.8);
        if (x.img && LOGOS_IMG[x.img]) {   // v347: as marcas dos quadros do Produto 01
          var im = LOGOS_IMG[x.img], hh = Math.min(y1 - y0 - 12, 44), ww = hh * im.width / im.height;
          g.drawImage(im, x.ia === 'r' ? x1 - ww - 14 : x.ia === 'c' ? (x0 + x1 - ww) / 2 : x0 + 14, (y0 + y1 - hh) / 2, ww, hh);
        }
        g.font = (x.b ? 'bold ' : '') + '12px ' + fonte; g.fillStyle = x.cor || '#000';
        // v359: texto em pé (de baixo para cima), como no Word
        if (x.vert) { g.save(); g.translate((x0 + x1) / 2, (y0 + y1) / 2); g.rotate(-Math.PI / 2); g.textAlign = 'center'; g.font = (x.b ? 'bold ' : '') + '9px ' + fonte; g.fillText(String(x.t == null ? '' : x.t), 0, 0); g.restore(); return; }
        var lin = [];
        String(x.t == null ? '' : x.t).split('\n').forEach(function (par) {
          var p = par.split(' '), a = '';
          p.forEach(function (w2) { var tt = a ? a + ' ' + w2 : w2; if (a && g.measureText(tt).width > x1 - x0 - 8) { lin.push(a); a = w2; } else a = tt; });
          lin.push(a);
        });
        var cy = (y0 + y1) / 2, dl = 14;
        lin.forEach(function (s, j) {
          var yy = cy + (j - (lin.length - 1) / 2) * dl;
          if (x.al === 'r') { g.textAlign = 'right'; g.fillText(s, x1 - 4, yy); } else if (x.al === 'l') { g.textAlign = 'left'; g.fillText(s, x0 + 4, yy); } else { g.textAlign = 'center'; g.fillText(s, (x0 + x1) / 2, yy); }
        });
      });
      return cv;
    }
    function relBytes(cv) {
      return new Promise(function (ok, no) { cv.toBlob(function (b) { if (!b) return no(new Error('imagem')); b.arrayBuffer().then(function (ab) { ok({ bytes: new Uint8Array(ab), w: cv.width, h: cv.height }); }, no); }, 'image/png'); });
    }
    function relSvgCanvas(svg) {
      return new Promise(function (ok, no) {
        var img = new Image();
        img.onload = function () {
          var w = img.naturalWidth || 760, h = img.naturalHeight || 300, cv = document.createElement('canvas'); cv.width = w * 2; cv.height = h * 2;
          var g = cv.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, cv.width, cv.height); g.drawImage(img, 0, 0, cv.width, cv.height); ok(cv);
        };
        img.onerror = function () { no(new Error('gráfico')); };
        img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
      });
    }
    // v347: as marcas (sup-logos.js) carregam uma vez, antes de desenhar a primeira tabela
    var LOGOS_IMG = {}, logosP = null, logosErr = '';   // logosErr: v395 (N27), as marcas não carregaram (só tenta de novo pelo botão)
    function carregaLogos() {
      if (logosP) return logosP;
      if (logosErr && !window.SUP_LOGOS) return Promise.resolve();   // (Astra, v395) sem laço: só o Tentar de novo carrega de novo
      logosP = new Promise(function (ok) {
        var feito = function () {
          var L = window.SUP_LOGOS || {}, ks = Object.keys(L), n = ks.length; if (!n) return ok();
          ks.forEach(function (k) { var im = new Image(); im.onload = function () { LOGOS_IMG[k] = im; if (!--n) ok(); }; im.onerror = function () { if (!--n) ok(); }; im.src = L[k].src; });
        };
        if (window.SUP_LOGOS) return feito();
        var sc = document.createElement('script'); sc.src = 'sup-logos.js'; sc.onload = function () { if (window.SUP_LOGOS) feito(); else { logosP = null; logosErr = 'o arquivo das marcas veio incompleto'; sc.remove(); ok(); } }; sc.onerror = function () { logosP = null; logosErr = 'sem sinal para carregar as marcas'; sc.remove(); ok(); }; document.head.appendChild(sc);
      });
      return logosP;
    }
    function relPng(b) { return b.svg ? relSvgCanvas(b.svg).then(relBytes) : carregaLogos().then(function () { return relBytes(relCanvas(b.m)); }); }
    // v447: o que trava o Word: bloco ainda lendo, leitura que falhou, os meses (Construtoras no mês) e a lista do ICM
    function relTrava(prod, bs) {
      var t = []; t.erro = false;   // erro: alguma leitura falhou (não adianta esperar: "Tentar de novo")
      if (!mesRows) { t.push(mesErr ? 'os meses das construtoras (sem resposta)' : 'os meses das construtoras'); if (mesErr) t.erro = true; }
      if (/^08/.test(prod) && (!icmLista || icmListaErr)) { t.push(icmListaErr ? 'o ICM (sem resposta)' : 'o ICM'); if (icmListaErr) t.erro = true; }
      bs.forEach(function (x) { x.bl.forEach(function (b) { if (b.lendo || b.naoLeu) { t.push(x.k3 + ' · ' + b.nome + (b.naoLeu ? ' (sem resposta)' : '')); if (b.naoLeu) t.erro = true; } }); });
      return t;
    }
    function relMarcasTxt(n) { return n ? n + (n === 1 ? ' marca amarela' : ' marcas amarelas') + ' "a preencher"' : ''; }
    // v372: o plano do Word separado da montagem, para a página Anexos montar o mesmo Word com as páginas dos anexos reservadas
    function relPlano(prod, modo, rf) {
      var mod = relModelo[prod], zero = relZero(prod);
      if (!rf || (!mod && !zero)) return { erro: 'sem modelo' };
      // v447 (decisão de 17/12, "final mesmo com falta"): o relatório escrito do zero sai com a marca amarela no lugar do que falta. Só trava o
      // que ainda não foi lido ou não deu para ler: isso não é falta, e sairia no Word como se fosse. O do modelo (Word da anterior) segue travando
      var bs = relBlocos(prod, rf.iso), faltas = [], marcas = [], tr = relTrava(prod, bs);
      if (tr.length) return { erro: 'ainda não deu para ler: ' + tr.join('; '), faltas: tr, leitura: true };
      bs.forEach(function (x) { x.bl.forEach(function (b) { if (b.st === 'falta') (zero ? marcas : faltas).push(x.k3 + ' · ' + b.nome); }); });
      if (faltas.length) return { erro: 'ainda falta: ' + faltas.join('; '), faltas: faltas };
      var cts = {}; bs.forEach(function (x) { cts[x.k3] = x.cd; });
      var plano = { produto: prod, nAnt: rf.n - 1, n: rf.n, mesAnt: mesSoma(rf.iso, -1).slice(0, 7), mes: rf.ref, modo: modo, fonte: prod === '02' || prod === '01' ? 'Calibri' : 'Times New Roman', cts: cts, png: relPng, mapa: relMapa(rf.ref) };
      // v349: o ano de cada contrato (cadastro), para corrigir títulos com o ano errado ("00437/2017" no 07)
      if (/^0[57]/.test(prod)) { plano.anos = {}; bs.forEach(function (x) { var m = /(\d{3})\s*\/\s*(\d{4})/.exec(String(x.c.numero || '')); if (m && x.k3 !== '393') plano.anos[m[1]] = m[2]; }); }
      // v350: os 14 têm o miolo escrito pelo site; v351: e a moldura também (capa, rosto, índice, cabeçalho, rodapé e termo), sem casca
      var p14c = bs[0] && bs[0].cd && bs[0].cd.p14;
      if (P14[prod] && !p14c) return { erro: 'o contrato deste produto não está no site: não dá para montar' };
      if (prod === '01' && zero) { plano.corpo = relCorpo(prod, bs, rf); plano.cod = '01'; plano.titulo = Z01_TIT; plano.sepLeg = ' – '; plano.fonte = 'Times New Roman'; }   // v365
      if (prod === '02' && zero) { plano.corpo = relCorpo(prod, bs, rf); plano.cod = '02'; plano.titulo = Z02_TIT; plano.sepLeg = ' – '; }   // v364 (fonte Calibri, como o enviado)
      if (prod === '07' && zero) { plano.corpo = relCorpo(prod, bs, rf); plano.cod = '7'; plano.titulo = Z07_TIT; plano.sepLeg = ' – '; plano.fonte = 'Times New Roman'; }   // v363
      if (/^05[AB]$/.test(prod) && zero) { plano.corpo = relCorpo(prod, bs, rf); plano.cod = prod; plano.titulo = Z05_TIT[prod]; plano.sepLeg = ' – '; plano.fonte = 'Times New Roman'; }   // v361
      if (prod === '08A' && zero) { plano.corpo = relCorpo(prod, bs, rf); plano.cod = '08A'; plano.titulo = 'RELATÓRIO DE LEVANTAMENTO DO ÍNDICE DE CONDIÇÃO DA MANUTENÇÃO DA MALHA RODOVIÁRIA PAVIMENTADA – ICM'; plano.sepLeg = ' – '; plano.fonte = 'Times New Roman'; }   // v359
      if (prod === '08B' && zero) { plano.corpo = relCorpo(prod, bs, rf); plano.cod = '08B'; plano.titulo = 'RELATÓRIO DE LEVANTAMENTO DO ÍNDICE DE CONDIÇÃO DA MANUTENÇÃO DA MALHA RODOVIÁRIA NÃO PAVIMENTADA – ICMNP'; plano.sepLeg = ' – '; plano.fonte = 'Times New Roman'; }
      if (p14c) { plano.corpo = ajAplica(prod, bs[0].cd.corpo, rf.iso); plano.cod = p14c.cod; plano.titulo = p14c.titulo; plano.subtitulo = 'CONTRATO Nº ' + p14c.ctNum + ' – ' + p14c.ctEmp; plano.tituloIndice = 'SUMÁRIO'; plano.numMiolo = true; plano.pagina = 'pag'; plano.ctNum = p14c.ctNum; plano.ctEmp = p14c.ctEmp; plano.fonte = 'Times New Roman'; plano.mapa = relMapa(rf.ref); }
      return { plano: plano, zero: zero, mod: mod, marcas: marcas };
    }
    // o nome dos arquivos como os da equipe (47_393_ R. PROD.02 JUNHO-26)
    function relNomeBase(prod, rf) { return rf.n + '_393_ R. PROD.' + prod + ' ' + MESES[Number(rf.ref.slice(5, 7)) - 1].toUpperCase() + '-' + rf.ref.slice(2, 4); }
    function relMontar(prod, modo) {
      var rf = relRef();
      if (!rf || relGera) return;
      var pp = relPlano(prod, modo, rf);
      if (pp.faltas) { api.toast((pp.leitura ? 'Ainda não deu para ler: ' : 'Ainda falta: ') + pp.faltas.join('; ') + '.', 6000); return; }
      if (pp.erro) { if (pp.erro !== 'sem modelo') api.toast(pp.erro.charAt(0).toUpperCase() + pp.erro.slice(1) + '.', 6000); return; }
      var plano = pp.plano, zero = pp.zero, mod = pp.mod;
      relGera = modo; relRes[prod] = null; desenha('manter');
      (zero ? comDocx().then(function (SD) { return SD.gerar(plano); }) : comRelatorios().then(function (SR) { return SR.montar(mod, plano); })).then(function (r) {
        var nome = relNomeBase(prod, rf) + ' (site' + (zero ? '' : ', ' + (modo === 'tab' ? 'tabelas do Word' : 'tabelas em imagem')) + ').docx';
        relRes[prod] = { r: r, modo: modo, nome: nome, de: mod ? mod.name : '' };
        api.salvarArq(nome, new Blob([r.bytes], { type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' }), 'Produto ' + prod + ' da ' + rf.n + 'ª montado: ' + nome + (r.nMarcas ? '. Tem ' + relMarcasTxt(r.nMarcas) + ': complete no Word.' : ''));
      }, function (e) { relRes[prod] = { erro: e && e.message ? e.message : 'erro' }; }).then(function () { relGera = ''; desenha('manter'); });
    }
    function relIcmLado(c, iso) {
      var tipo = c.superficie === 'pavimentada' ? 'pav' : 'npav', T = ICM_TIPO[tipo], m = iso, k, l = null;
      for (k = 0; k < 6 && !l; k++) { m = mesSoma(iso, -k); if (icmTem(m, tipo)) { icmCarregaMes(m); l = icmLinhasCt(m, c, tipo); if (!l) break; } }
      if (!l || !l.length) return '<aside class="sup-rel-icm"><h4>Ao lado: o ' + T.ind + ' do contrato</h4><p class="sup-nota">' + (icmLista ? 'Sem ' + T.ind + ' deste contrato nos últimos meses.' : 'Lendo o ICM…') + '</p></aside>';
      var md = icmMedia(l, 4), cl = icmClasse(md), rs = icmRes(l);
      return '<aside class="sup-rel-icm"><h4>Ao lado: o ' + T.ind + ' do contrato</h4><p class="sup-nota">para quem confere decidir se a nota da drenagem ainda combina com a pista</p>' +
        '<div class="sup-rel-icm-n"><b style="color:' + (cl[1] === 's' ? 'var(--ink-3)' : COR_CL[cl[1]]) + '">' + n1(md) + '</b><span>' + esc(T.ind) + ' médio · ' + esc(cl[2]) + ' · ' + esc(mesNome(m, true)) + (m !== iso ? ' (o último que o site tem)' : '') + '</span></div>' +
        icmFaixaSvg(l, tipo) +
        '<p class="sup-nota">Bom ' + pc2(rs.pc.b) + '% · Regular ' + pc2(rs.pc.r) + '% · Ruim ' + pc2(rs.pc.u) + '% · Péssimo ' + pc2(rs.pc.p) + '% de ' + km(rs.tot) + ' km.</p></aside>';
    }
    // ---------------- v370: Anexos (prancha Sup 20). O que entra em cada relatório no lugar das marcas "[Anexo · …]" do Word, na ordem
    // em que aparecem, e de onde vem: o das construtoras, da pasta da medição do mês no Drive (os mesmos da aba Arquivos); o da
    // supervisão, enviado aqui para a pasta "7 Anexos dos relatórios" da medição do 393 (Apps Script v10). Fotos da estrutura e ART do
    // 393 repetem o do mês anterior quando o mês não tem arquivo novo (decisão de 11/12).
    // qualquer anexo pode ser enviado aqui (vale mais que o do Drive da construtora); a chave junta o tipo e o contrato. Os que não mudam
    // de um mês para o outro (ART, fotos da estrutura, ordem de serviço, ficha, cronograma, croqui) repetem o último enviado
    var ANX_PASTA = '7 Anexos dos relatórios', ANX_PARTE = 4 * 1048576;
    var ANX_TIPO = [[/^art\b/, 'art'], [/^diario de obras? da supervis/, 'rdo-sup'], [/^diario de obras?\b/, 'rdo'], [/fotografico da estrutura/, 'fotos-estr'], [/^registro fotografico dos semanais/, 'fotos-sem'], [/^(registro|relatorio) fotografico/, 'fotos'],
      [/^correspondencia enviada/, 'corr-env'], [/^correspondencia recebida/, 'corr-rec'], [/^declarac/, 'decl'], [/^controle tecnologico/, 'ctrl'], [/^ordem de servico da supervis/, 'os-sup'],
      [/^ordem de servico/, 'os'], [/^croqui/, 'croqui'], [/^cronograma/, 'cronog'], [/^ficha contratual/, 'ficha']];
    var ANX_REPETE = { art: 1, 'fotos-estr': 1, 'os-sup': 1, os: 1, croqui: 1, cronog: 1, ficha: 1 };
    // estes são o mesmo documento em qualquer relatório (a ART do 393 do P01 é a mesma do 14E); os outros (RDO, fotos, cartas…) têm
    // chave por produto, para o enviado no P07 não aparecer no P14 nem o do P05B no P07
    // v375 (Neon, melhoria 3): o RDO da supervisora também é um só no mês (na 46ª o mesmo PDF foi enviado no P07 e nos quatro P14)
    var ANX_COMUM = { art: 1, 'fotos-estr': 1, 'os-sup': 1, os: 1, croqui: 1, cronog: 1, ficha: 1, 'rdo-sup': 1 };
    var ANX_ANTES375 = { 'rdo-sup': ['07', '14C', '14D', '14E-314', '14E-385'] };   // as chaves por produto de antes (os enviados até a 46ª continuam valendo)
    // na construtora, não servem os documentos de trâmite, pagamento e SIAC nem ofício/despacho que só citam o anexo
    var ANX_FORA = { '0 SIAC': 1, '3 Pagamento': 1, '4 Relatórios do SIAC': 1, '6 Trâmite no DNIT': 1 }, ANX_TRAMITE = /(^|_)(oficio|despacho|memorando|requerimento|justificativa|nota_tecnica|carta|encaminha)/;
    // v370 (revisão): nomes de arquivo comparados com tudo que não é letra/número trocado por "_" (espaço, hífen, ponto)
    var ANX_ACHA = { rdo: /(^|_)rdo(_|$)|diario/, fotos: /fotograf/, ctrl: /ensaio|controle_tecnol|laudo/, art: /(^|_)art(_|$)/, cronog: /cronograma/, os: /ordem_de_servico/, ficha: /ficha_contrat/, croqui: /croqui/ };
    function anxTipo(nome) { var n = anxSemAc(nome).replace(/\s+/g, ' '); for (var i = 0; i < ANX_TIPO.length; i++) if (ANX_TIPO[i][0].test(n)) return ANX_TIPO[i][1]; return n.replace(/[^a-z0-9]+/g, '-').slice(0, 30); }
    var anxDocs = {}, anxEnv = null, anxSessao = null, anxTimer = 0;
    // ---------------- v376 (melhoria 10): corrigir na Prévia, sem ir ao Word. Cada marca "[A preencher no Word: …]" pode receber o texto aqui;
    // o ajuste fica no mês do 393 (sup_mes.dados.ajustes[produto][chave da marca]) com quem e quando, vale em todo Word novo e
    // "Voltar à marca" desfaz. A chave é a do texto da marca: se o dado mudar e a marca mudar, o ajuste deixa de valer (aparece como "não se aplica mais").
    function ajChave(x) { var h = 0x811c9dc5, t = String(x || ''); for (var i = 0; i < t.length; i++) { h ^= t.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; } return 'm' + h.toString(36); }
    function ajDe(prod, iso) { var d = ((mesRow('ct-393', iso) || {}).dados || {}).ajustes || {}; return d[prod] || {}; }
    function ajMarca(it) { return it && it.t === 'mao' && !/^conferir/.test(it.x) && !/^assinatura de /.test(it.x); }   // (Neon, 4ª) o que se preenche na Prévia
    var ajR = {};   // rascunhos das caixas (prod|chave): sobrevivem ao redesenho
    function ajAplica(prod, corpo, iso) {
      if (!corpo || !corpo.length) return corpo;
      var aj = ajDe(prod, iso); if (!Object.keys(aj).length) return corpo;
      return corpo.map(function (it) { if (!ajMarca(it)) return it; var a = aj[ajChave(it.x)]; return a && a.txt ? { t: 'p', x: a.txt, aj: 1 } : it; });
    }
    function relCorpo(prod, bs, rf) { return ajAplica(prod, relCorpo0(prod, bs, rf), rf.iso); }
    var ajVai = false;
    function ajHtml(prod, rf, bs) {
      histCk(); var cp = relCorpo0(prod, bs, rf) || [], aj = ajDe(prod, rf.iso), ed = api.pode(), vis = {}, mk = [];
      cp.forEach(function (it) { if (ajMarca(it)) { var k = ajChave(it.x); if (!vis[k]) { vis[k] = 1; mk.push({ k: k, x: it.x }); } } });
      var orf = Object.keys(aj).filter(function (k) { return !vis[k]; });
      if (!mk.length && !orf.length) return '';
      var fe = mk.filter(function (m) { return aj[m.k]; }).length;
      return '<section class="sup-rel-aud sup-aj"><h4 class="sup-sub">Marcas "a preencher" · ' + fe + ' de ' + mk.length + ' preenchidas aqui</h4><p class="sup-nota">Escreva o texto que entra no lugar da marca: ele vale em todo Word novo, fica com quem escreveu e quando, e "Voltar à marca" desfaz. O que não for preenchido aqui sai em amarelo no Word.</p><ul class="sup-aj-l">' +
        mk.map(function (m) {
          var a = aj[m.k];
          return '<li' + (a ? ' class="ok"' : '') + '><small class="sup-cinza">' + esc(m.x) + '</small>' + (a ? '<p>' + esc(a.txt) + '</p><small class="sup-cinza">' + esc(a.por || '') + ', ' + esc(new Date(a.em).toLocaleString('pt-BR').slice(0, 17)) + '</small>' + (ed ? ' <button type="button" class="btn small" data-s="aj-volta" data-p="' + esc(prod) + '" data-k="' + m.k + '"' + (ajVai ? ' disabled' : '') + '>Voltar à marca</button>' : '')
            : ed ? '<textarea data-aj="' + m.k + '" data-p="' + esc(prod) + '" rows="2" aria-label="Texto no lugar da marca">' + esc(ajR[rf.iso + '|' + prod + '|' + m.k] || '') + '</textarea><button type="button" class="btn small" data-s="aj-usa" data-p="' + esc(prod) + '" data-k="' + m.k + '"' + (ajVai ? ' disabled' : '') + '>Usar no lugar da marca</button>' : '') + '</li>';
        }).join('') + orf.map(function (k) {
          return '<li class="cz"><small class="sup-cinza">Não se aplica mais (o dado mudou e a marca saiu ou mudou): ' + esc(aj[k].marca || '') + '</small><p>' + esc(aj[k].txt) + '</p>' + (ed ? '<button type="button" class="btn small" data-s="aj-volta" data-p="' + esc(prod) + '" data-k="' + k + '"' + (ajVai ? ' disabled' : '') + '>Apagar</button>' : '') + '</li>';
        }).join('') + '</ul></section>';
    }
    function ajGrava(b, usa) {
      var rf = relRef(), prod = b.getAttribute('data-p'), k = b.getAttribute('data-k'); if (!rf || ajVai || !api.pode()) return;
      var row = mesRow('ct-393', rf.iso), d = JSON.parse(JSON.stringify((row && row.dados) || {}));
      d.ajustes = d.ajustes || {}; d.ajustes[prod] = d.ajustes[prod] || {};
      if (usa) {
        var ta = f.querySelector('[data-aj="' + k + '"]'), t = ta ? ta.value.replace(/\s+$/, '').trim() : '';
        if (!t) { api.toast('Escreva o texto antes.', 3000); return; }
        var bs = relBlocos(prod, rf.iso), cp = relCorpo0(prod, bs, rf) || [], mx = cp.filter(function (it) { return it && it.t === 'mao' && ajChave(it.x) === k; })[0];
        d.ajustes[prod][k] = { txt: t, marca: mx ? mx.x : '', por: api.nome(), em: new Date().toISOString() };
      } else delete d.ajustes[prod][k];
      var v0 = row ? row.versao : 0; ajVai = true;
      mesGravarH('ct-393', rf.iso, d, v0).then(function (x) {
        if (mesRows) mesRows['ct-393|' + rf.iso] = { contrato: 'ct-393', mes: rf.iso, dados: d, versao: (x && x.versao) || v0 + 1, por: api.nome(), em: new Date().toISOString() };
        delete ajR[rf.iso + '|' + prod + '|' + k]; sujo = Object.keys(ajR).length > 0;   // (Neon, 4ª) o rascunho só sai quando gravou
        if (relRes[prod] && !relRes[prod].erro) relRes[prod] = null; anxDfpMemo = {};
        api.toast(usa ? 'Texto guardado: o próximo Word sai com ele no lugar da marca.' : 'Voltou à marca.', 4000);
      }, function (e) { api.toast('Não deu para gravar: ' + erroTxt(e) + '.', 6000); mesCarrega(true); })
        .then(function () { ajVai = false; if (f && f.isConnected && pg === 'rel:' + prod) desenha('manter'); });
    }
    function relCorpo0(prod, bs, rf) {
      if (prod === '01') return corpo01(bs, rf);
      if (prod === '02') return corpo02(bs, rf);
      if (prod === '07') return corpo07(bs, rf);
      if (/^05[AB]$/.test(prod)) return corpo05(prod, bs, rf);
      if (prod === '08A') return corpo08A(bs, rf);
      if (prod === '08B') return corpo08B(bs, rf);
      if (P14[prod]) return bs[0] && bs[0].cd && bs[0].cd.corpo || null;
      return null;
    }
    function anxSemAc(t) { t = String(t || ''); return (t.normalize ? t.normalize('NFD').replace(/[̀-ͯ]/g, '') : t).toLowerCase(); }
    function anxSlug(t) { return anxSemAc(t).replace(/^\[\d+\]-\d+_/, '').replace(/\.pdf$/, '').replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, ''); }
    function anxNum(nm) { var m = /^\[(\d+)\]/.exec(nm || ''); return m ? Number(m[1]) : 0; }
    function anxTam(b) { return b >= 1048576 ? String(Math.round(b / 104857.6) / 10).replace('.', ',') + ' MB' : Math.max(1, Math.round(b / 1024)) + ' KB'; }
    function anxNaTela() { return pg === 'anx' || pg === 'rel' || pg === 'pacote'; }   // (Neon) 'rel' abre a mesma página   // v373: o Pacote para o SEI usa as mesmas leituras
    function anxPode() { return !!(api.docs && api.docs.pode && api.docs.pode()); }
    // um redesenho só para várias respostas do Drive que chegam juntas
    function anxRedes() { if (anxTimer) return; anxTimer = setTimeout(function () { anxTimer = 0; if (f && f.isConnected && (anxNaTela() || pg === 'rel' || pg === 'painel' || pg === 'dmes' || (!sujo && !eqR && !mesR && !msSujo))) desenha('manter'); }, 150); }
    // o que o Drive respondeu vale só para quem estava entrando: trocou a pessoa, a lista some e as respostas atrasadas são descartadas
    // v372 (Sol): trocou a pessoa, some também o que o PDF final guardou (resultados, bytes, contagens); o trabalho em andamento é descartado
    function anxSess() { var x = api.docs && api.docs.sessao ? api.docs.sessao() : ''; if (x !== anxSessao) { anxSessao = x; ssEst = {}; anxDocs = {}; anxPdf = {}; fimBco = {}; fimTirar = {}; anxCache = {}; anxCacheTam = 0; anxPgs = {}; anxUltW = {}; anxOcupa = ''; anxEnv = null; ftZera(); anxRestP = Promise.race([guardaRestaura(x) || Promise.resolve(), new Promise(function (ok) { setTimeout(ok, 5000); })]); /* (2ª revisão) o guardado no aparelho que não responde não prende a leitura do banco */ } return x; }
    // ---------------- v376 (melhoria 9): o que custa caro fica guardado neste computador, por pessoa (a sessão entra só como impressão digital):
    // as páginas contadas de cada arquivo do Drive (id, tamanho e data) e os PDFs finais montados, até o pacote sair. Recarregar não perde nada;
    // o PDF guardado passa pelas mesmas conferências (anexos e dados mudaram → "velho"; marcas "a preencher").
    function guardaId(x) { var h = 0x811c9dc5, t = String(x || ''); for (var i = 0; i < t.length; i++) { h ^= t.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; } return 'p' + h.toString(36); }
    var guardaDb = null;
    function guardaAbre() {
      if (guardaDb) return guardaDb;
      guardaDb = new Promise(function (ok, no) {
        if (!window.indexedDB) { no(new Error('sem IndexedDB')); return; }
        var q = indexedDB.open('via230-supervisora', 1);
        q.onupgradeneeded = function () { var db = q.result; if (!db.objectStoreNames.contains('pdf')) db.createObjectStore('pdf'); if (!db.objectStoreNames.contains('pgs')) db.createObjectStore('pgs'); };
        q.onsuccess = function () { ok(q.result); }; q.onerror = function () { no(q.error); };
      }).catch(function (e) { guardaDb = null; throw e; });
      return guardaDb;
    }
    function guardaOp(loja, modo, fn) { return guardaAbre().then(function (db) { return new Promise(function (ok, no) { var tx = db.transaction(loja, modo), r = fn(tx.objectStore(loja)); tx.oncomplete = function () { ok(r && r.result); }; tx.onerror = function () { no(tx.error); }; }); }); }
    function guardaPdf(k, e) {
      if (!e || !e.fim || !anxSessao) return;
      var fim = e.fim, v = { pessoa: guardaId(anxSessao), k: k, em: Date.now(), fim: { blob: fim.blob, nome: fim.nome, total: fim.total, miolo: fim.miolo, anexo: fim.anexo, fps: fim.fps, dfp: fim.dfp, marcas: fim.marcas, drive: fim.drive || '', tam: fim.tam || 0, word: fim.word ? { blob: fim.word.blob, nome: fim.word.nome, gid: fim.word.gid || '', drive: fim.word.drive || '', tam: fim.word.tam || 0 } : null }, banco: e.banco || null, em0: e.em0 || null };
      guardaOp('pdf', 'readwrite', function (st) { return st.put(v, v.pessoa + '|' + k); }).catch(function () { });
    }
    // ---------------- v421 (C5, decisão D3 de 14/12): o PDF final vale em qualquer aparelho. Pronto aqui, ele vai para o Drive da medição do 393
    // ("7 Anexos dos relatórios", chave fim-<produto>; o Word, fimw-<produto>) e o banco guarda o registro (med_sup_pdf, migração 44): o id no Drive,
    // as impressões dos anexos e dos dados e as marcas. Outro aparelho lê o registro e conta o PDF como pronto com as mesmas conferências
    // (anxVelho, fimMarca); os bytes vêm do Drive só na hora de baixar, montar o .zip ou procurar as marcas.
    // (revisão da v421) nomes e números que vêm do banco: só o que pode ser (o nome vira caminho no .zip)
    function fimNome(x, ext) { var t = String(x || '').replace(/[\\/<>:"|?*\u0000-\u001f\u007f-\u009f]/g, '_').replace(/\.{2,}/g, '.').trim().slice(0, 200) || 'arquivo'; return new RegExp('\\' + ext + '$', 'i').test(t) ? t : t + ext; }
    function fimNum(v) { var x = Number(v); return isFinite(x) && x >= 0 ? Math.round(x) : 0; }
    function fimDados(fim) {
      return { nome: fimNome(fim.nome, '.pdf'), drive: fim.drive, tam: fimNum(fim.tam), total: fimNum(fim.total), miolo: fimNum(fim.miolo), anexo: fimNum(fim.anexo), fps: fim.fps == null ? null : String(fim.fps), dfp: fim.dfp == null ? null : String(fim.dfp),
        marcas: Array.isArray(fim.marcas) ? fim.marcas.map(function (x) { return fimNum(x && x.pg != null ? x.pg : x); }) : null,
        word: fim.word && fim.word.drive ? { nome: fimNome(fim.word.nome, '.docx'), gid: String(fim.word.gid || ''), drive: fim.word.drive, tam: fimNum(fim.word.tam) } : null };
    }
    // as marcas no banco são só as páginas; na tela, [{pg}]
    function fimMarcas(m) { return Array.isArray(m) ? m.map(function (x) { return { pg: fimNum(x && x.pg != null ? x.pg : x) }; }) : null; }
    // (revisão da v421) a leitura vale 20 s (com erro, 60 s); Relatórios, Pacote, Painel, Baixar, .zip e o envio leem de novo (forca);
    // espera o guardado no aparelho (anxRestP) para que as duas listas se acertem na mesma regra
    function fimBancoLer(n, forca) {
      if (!n || !api.medSupPdfLer) return null;
      var se = anxSess(), o = fimBco[n];
      if (o && !forca && (o.estado === 'lendo' || Date.now() - o.t < (o.estado === 'erro' ? 60000 : 20000))) return o;
      o = fimBco[n] = { estado: 'lendo', t: Date.now(), t0: Date.now() };
      o.p = (anxRestP || Promise.resolve()).then(function () { if (anxSess() !== se || fimBco[n] !== o) return null; return api.medSupPdfLer(n); }).then(function (rows) {
        if (anxSess() !== se || fimBco[n] !== o) return;
        // (Neon, v429 3ª) resposta vazia não deixa a leitura em 'lendo' para sempre (quem espera por ela daria voltas sem fim)
        if (rows == null) { o.estado = 'erro'; o.t = Date.now(); o.erro = 'resposta vazia do banco'; return; }
        o.estado = 'ok'; o.t = Date.now(); o.l = [];
        var mudou = 0, tem = {};
        (Array.isArray(rows) ? rows : []).forEach(function (r) {
          var d = r && r.dados; if (!d || !d.drive || !r.prod || typeof d.fps !== 'string') return;   // (2ª revisão) sem a impressão dos anexos não dá para conferir: não conta
          if (A2_PROD.test(r.prod)) { o.l.push(r); return; }   // v429 (A2): PDF final de OAE (P09/P14A): só na lista; a2Linhas confere
          var k = r.prod + '|' + n, e = anxPdf[k], emB = Date.parse(r.em) || 0;
          if (fimTirar[k] && fimTirar[k] === d.drive) { var p0 = r.prod; api.medSupPdfTirar(n, p0, d.drive).then(function () { delete fimTirar[k]; }, function () { }); return; }   // tirar que tinha falhado: de novo, e não vale
          o.l.push(r); tem[k] = 1;
          if (e && e.fim && e.fim.drive === d.drive) { if (!e.banco || e.banco.em !== r.em) { e.banco = { por: r.por, em: r.em }; mudou++; } return; }
          if (e && (e.fase === 'word' || e.fase === 'juntando' || e.fase === 'pdf' || e.sobe)) return;   // trabalho em andamento neste aparelho
          if (e && e.fim && !e.banco && e.driveTent && e.driveTent === d.drive) { e.fim.drive = d.drive; if (e.fim.word && d.word && d.word.drive) e.fim.word.drive = String(d.word.drive); e.banco = { por: r.por, em: r.em }; e.sobeErr = ''; guardaPdf(k, e); mudou++; return; }   // (3ª revisão) o gravar entrou, a resposta é que não voltou
          if (e && e.fim && !e.banco && !e.conflito && (e.sobeErr || (e.em0 || e.guardado || 0) > emB)) return;   // depois de um conflito vale o do banco   // feito aqui e não enviado (mais novo, ou o envio deu erro ou conflito): fica, com o aviso e o "Enviar ao Drive"
          if (e && e.gravT && e.gravT >= o.t0) return;   // (2ª revisão) gravado aqui depois de a leitura começar
          anxPdf[k] = { fase: 'pronto', em0: emB, banco: { por: r.por, em: r.em }, fim: { blob: null, nome: fimNome(d.nome, '.pdf'), total: fimNum(d.total), miolo: fimNum(d.miolo), anexo: fimNum(d.anexo), fps: d.fps == null ? null : String(d.fps), dfp: d.dfp == null ? null : String(d.dfp),
            marcas: fimMarcas(d.marcas), drive: String(d.drive), tam: fimNum(d.tam),
            word: d.word && d.word.drive ? { blob: null, nome: fimNome(d.word.nome, '.docx'), gid: String(d.word.gid || ''), drive: String(d.word.drive), tam: fimNum(d.word.tam) } : null } };
          guardaApagaPdf(k); mudou++;
        });
        // v429 (A2): os PDFs finais das OAEs mudaram (outro aparelho, ou o envio deste): a página redesenha
        var a2k = se + '#' + o.l.filter(function (r) { return A2_PROD.test(r.prod); }).map(function (r) { return r.prod + '@' + r.dados.drive + '@' + r.em; }).join(',');
        a2R[n] = { se: se, l: o.l };   // a última leitura boa fica para as linhas enquanto outra leitura corre
        if (a2k !== a2Kb[n]) { a2Kb[n] = a2k; mudou++; }
        // o que este aparelho tinha do banco e o banco não tem mais (Word novo ou anexo trocado em outro aparelho) deixa de valer
        Object.keys(anxPdf).forEach(function (k) {
          var e = anxPdf[k]; if (Number(k.split('|')[1]) !== n || tem[k] || !e || !e.fim || !e.fim.drive || !e.banco || e.sobe || (e.gravT && e.gravT >= o.t0)) return;   // (2ª revisão) gravado aqui depois de a leitura começar
          anxPdf[k] = { fase: 'erro', erro: 'o PDF final de ' + e.fim.nome + ' foi refeito ou tirado em outro aparelho: veja de novo' }; guardaApagaPdf(k); mudou++;
        });
        if (mudou && f && f.isConnected && (anxNaTela() || pg === 'pacote' || pg === 'painel')) desenha('manter');
      }, function (e) {
        if (anxSess() !== se || fimBco[n] !== o) return;
        o.estado = 'erro'; o.t = Date.now(); o.erro = (e && e.message) || 'erro';
        if (f && f.isConnected && (anxNaTela() || pg === 'pacote' || pg === 'painel')) desenha('manter');
      });
      return o;
    }
    // lê de novo e espera (antes de baixar, montar o .zip e enviar)
    // (2ª revisão) o aviso de leitura do banco que falhou: em Relatórios e anexos, no Painel e no Pacote
    function fimBancoAviso(n) { var o = fimBco[n]; return o && o.estado === 'erro' ? '<p class="sup-nota sup-falta" role="alert">Não deu para ler do banco os PDFs finais (' + esc(o.erro || 'erro') + '): a contagem pode estar errada. <button type="button" class="btn small" data-s="fim-reler">Tentar de novo</button></p>' : ''; }
    function fimBancoAgora(n) {   // (2ª revisão) outra leitura forçada no meio: espera a mais nova
      fimBancoLer(n, true);
      var esp = function () { var o = fimBco[n]; if (!o || !o.p) return Promise.resolve(o || null); return o.p.then(function () { return fimBco[n] === o || !fimBco[n] ? o : esp(); }); };
      return esp();
    }
    function fimErrTxt(e) { var m = (e && e.message) || 'erro'; return /conflito/.test(m) ? 'outro aparelho mudou o PDF final deste relatório antes de você (vale o que está no banco; se este for o certo, envie de novo)' : m === 'dados_invalidos' ? 'o banco recusou os dados do PDF' : m === 'so_engenheiro' ? 'seu acesso não envia arquivos ao Drive (só o Administrador e o engenheiro)' : m === 'medicao_entregue' ? 'a medição já foi entregue' : m === 'sem_permissao' ? 'seu acesso só consulta' : m; }
    // um arquivo para o Drive da medição (lote próprio, 1 parte); devolve o id do Drive
    function fimArq(key, blob, nome, rotulo, rf, se, prog, vivo) {
      var s93 = ctX('ct-393'), lote = anxLote(), uid = anxGid().slice(0, 8);
      if (!s93) return Promise.reject(new Error('o 393 não está no site'));
      return anxPost({ acao: 'docs_enviar_inicio', contrato: s93.id, pasta: api.docs.pasta(s93), n: rf.n, ref: rf.ref, assunto: ANX_PASTA, nome: lote + ' ' + key + ' U' + uid + ' P1 - ' + nome, tamanho: blob.size,
        mime: blob.type || 'application/octet-stream', descricao: 'ANEXO ' + key + ' LOTE ' + lote + ' N1 P1 U' + uid + ' · ' + rotulo + ' · ' + rf.n + 'ª medição da supervisão (' + mesNome(rf.iso, true) + ')' }, 120000).then(function (r) {
        if (r.ja) { if (r.id) return r.id; throw new Error('o Drive já tinha um arquivo com esse nome'); }
        var desde = 0;
        function parte() {
          if (anxSess() !== se) return Promise.reject(new Error('a pessoa entrando mudou'));
          if (vivo && !vivo()) return Promise.reject(new Error('parado'));   // (revisão da v421) o PDF foi trocado no meio: para o envio
          if (desde >= blob.size) return Promise.reject(new Error('o Drive não confirmou o fim do arquivo'));
          var fim = Math.min(blob.size, desde + ANX_PARTE);
          return anxB64(blob.slice(desde, fim)).then(function (b) { return anxPost({ acao: 'docs_enviar_parte', up: r.up, desde: desde, total: blob.size, dados: b }, 300000); }).then(function (r2) {
            desde = fim; if (prog) prog(rotulo + ': ' + anxTam(desde) + ' de ' + anxTam(blob.size));   // (revisão da v421) não mexe na trava das outras operações (anxOcupa)
            if (r2.fim && r2.id) return r2.id;
            return parte();
          });
        }
        return parte();
      });
    }
    // pronto neste aparelho → Drive + banco. Sem acesso de envio ou com erro, fica "guardado só neste aparelho" com "Enviar de novo"
    function fimSobe(k, manual) {   // o registro de antes (se houver) é trocado de uma vez pelo gravar (p_antes)
      var e = anxPdf[k], se = anxSess(), id = k.split('|')[0], n = Number(k.split('|')[1]), rf = relRef();
      if (e && e.sobe === 'fila') e.sobe = '';   // (3ª revisão) marcado na montagem para a linha já dizer "enviando"
      if (!e || !e.fim || !e.fim.blob || e.sobe || !api.medSupPdfGravar || !rf || rf.n !== n) return;
      var nao = function (t) { e.sobeErr = t; if (manual) { api.toast('P' + id + ': ' + t + '.', 7000); desenha('manter'); } };
      // (revisão da v421) antes de mandar qualquer byte: quem pode, medição não entregue, sem marca "a preencher"
      if (!anxPode() || !api.medSupPdfPode || !api.medSupPdfPode()) return nao('seu acesso não envia o PDF final ao Drive (só o Administrador e o engenheiro, fora da aba só consulta)');
      var ent = pacEntregue(n); if (ent && !ent.gravando) return nao('a medição já foi entregue');
      if (!Array.isArray(e.fim.marcas)) return nao('as marcas "a preencher" não foram procuradas');
      if (e.fim.fps == null) return nao('este PDF é de antes da conferência dos anexos: baixe o Word de novo e refaça');
      if (e.fim.marcas.length) return nao('sobrou marca "a preencher": corrija no Word e envie o PDF de novo');
      var fim = e.fim, nm = 'P' + id, vivo = function () { return anxSess() === se && anxPdf[k] === e; };
      var prog = function (t) { if (!vivo()) return; e.sobe = t; var el = document.querySelector('[data-fim-sobe="' + k + '"]'); if (el) el.textContent = 'enviando ao Drive da medição · ' + t; };
      e.sobe = 'começando'; e.sobeErr = '';
      if (manual) desenha('manter');
      var antes = null;
      fimBancoAgora(n).then(function (o) {
        if (!vivo()) throw new Error('parado');
        var rA = o && o.estado === 'ok' ? o.l.filter(function (r) { return r.prod === id; })[0] : null; antes = rA && rA.dados ? rA.dados.drive : null;
        if (o && o.estado !== 'ok') throw new Error('não deu para ler o banco agora: ' + (o.erro || 'erro'));
        return fimArq('fim-' + id, fim.blob, fim.nome, 'PDF', rf, se, prog, vivo);
      }).then(function (did) {
        fim.drive = did; e.driveTent = did; fim.tam = fim.blob.size;
        return fim.word && fim.word.blob ? fimArq('fimw-' + id, fim.word.blob, fim.word.nome, 'Word', rf, se, prog, vivo).then(function (wid) { fim.word.drive = wid; fim.word.tam = fim.word.blob.size; }) : null;
      }).then(function () {
        if (!vivo()) throw new Error('parado');
        return api.medSupPdfGravar(n, id, fimDados(fim), antes);
      }).then(function (r) {
        if (!vivo()) return;
        e.sobe = ''; e.gravT = Date.now(); e.banco = { por: r && r.por || api.nome(), em: r && r.em || new Date().toISOString() }; guardaPdf(k, e);
        if (manual) api.toast(nm + ': PDF final no Drive da medição; vale em qualquer aparelho.', 5000);
      }).catch(function (er) {
        if (!vivo() || (er && er.message === 'parado')) return;
        e.sobe = ''; e.sobeErr = fimErrTxt(er);
        if (fim.drive && !e.banco) { fim.drive = ''; if (fim.word) fim.word.drive = ''; }   // sem o registro, o arquivo no Drive não vale (o próximo envio é outro lote)
        if (/conflito/.test((er && er.message) || '')) {   // (3ª revisão) vale o do banco (o mesmo em todo aparelho); o seu ficou salvo no computador
          e.conflito = true; api.toast(nm + ': outro aparelho mudou o PDF final deste relatório antes de você (gravou outro ou tirou); vale o que está no banco. O seu ficou salvo no computador: se ele é o certo, envie de novo.', 12000);
          fimBancoLer(n, true);
        } else if (antes && antes === e.antesMeu) fimTira(k, { drive: antes });   // (3ª revisão, 2ª volta) só o PDF que este aparelho tinha antes; o de outra pessoa fica   // (3ª revisão) o PDF novo não subiu: o de antes também não vale mais (todo aparelho conta igual)
      }).then(function () { if (anxSess() === se && f && f.isConnected && (anxNaTela() || pg === 'pacote' || pg === 'painel')) desenha('manter'); });
    }
    // o PDF (ou o Word) que não está neste aparelho vem do Drive
    function fimBlob(x, se, rotulo, tipo) {
      if (x.blob) return Promise.resolve(x.blob);
      var s93 = ctX('ct-393');
      if (!x.drive || !s93) return Promise.reject(new Error(x.nome + ' não está neste aparelho nem no Drive'));
      return anxBaixa(s93, { id: x.drive, nome: x.nome, tamanho: x.tam || null }, rotulo || 'Trazendo do Drive', se, true).then(function (b) {   // (revisão da v421) sem cópia no cache dos anexos
        x.blob = new Blob([b], { type: tipo || 'application/pdf' }); return x.blob;
      });
    }
    // o PDF tirado (Word novo, anexo trocado) sai também do banco, se ainda é o mesmo arquivo
    function fimTira(k, fimAnt) {
      if (!fimAnt || !fimAnt.drive || !api.medSupPdfTirar || !api.medSupPdfPode || !api.medSupPdfPode()) return;   // (revisão da v421) quem não grava também não tira o PDF de outra pessoa
      var p = k.split('|'), n = Number(p[1]);
      api.medSupPdfTirar(n, p[0], fimAnt.drive).then(function () { delete fimTirar[k]; fimBancoLer(n, true); }, function () { fimTirar[k] = fimAnt.drive; });   // a falha é tentada de novo na próxima leitura
    }
    // (Neon, 3ª) o PDF descartado (Word novo, anexo trocado) sai também do guardado no computador
    function guardaApagaPdf(k) { if (!anxSessao) return; var p = guardaId(anxSessao); guardaOp('pdf', 'readwrite', function (st) { return st.delete(p + '|' + k); }).catch(function () { }); }
    // (Neon, 3ª) as contagens se somam às já guardadas (não apagam as outras) e levam a data, para expirar em 60 dias
    function guardaPgs() {
      if (!anxSessao) return; var p = guardaId(anxSessao), m = {}; for (var k in anxPgs) if (anxPgs[k] > 0) m[k] = anxPgs[k];
      guardaOp('pgs', 'readwrite', function (st) { var q = st.get(p); q.onsuccess = function () { var v = q.result, o = v && v.m ? v.m : v && !v.em ? v : {}; for (var k in m) o[k] = m[k]; st.put({ em: Date.now(), m: o }, p); }; return null; }).catch(function () { });
    }
    function guardaRestaura(sess) {
      if (!sess) return Promise.resolve();
      var p = guardaId(sess), lim = Date.now() - 60 * 864e5;
      var p1 = guardaOp('pgs', 'readwrite', function (st) {
        var rq = st.openCursor(), meu = null;
        rq.onsuccess = function () { var cu = rq.result; if (!cu) return; var v = cu.value; if (v && v.em && v.em < lim) cu.delete(); else if (cu.key === p) meu = v && v.m ? v.m : v; cu.continue(); };
        return { get result() { return meu; } };
      }).then(function (m) { if (anxSessao !== sess || !m) return; for (var k in m) if (!(anxPgs[k] > 0) && m[k] > 0) anxPgs[k] = m[k]; }).catch(function () { });
      var p2 = guardaOp('pdf', 'readwrite', function (st) {
        var rq = st.openCursor(), achou = [];
        rq.onsuccess = function () { var cu = rq.result; if (!cu) return; var v = cu.value; if (v && v.em < lim) cu.delete(); else if (v && v.pessoa === p) achou.push(v); cu.continue(); };
        return { get result() { return achou; } };
      }).then(function (l) {
        if (anxSessao !== sess || !l || !l.length) return;
        var n0 = 0; l.forEach(function (v) {
          var e0 = anxPdf[v.k];
          if (!e0) { anxPdf[v.k] = { fase: 'pronto', word: v.fim.word, fim: v.fim, guardado: v.em, banco: v.banco || null, em0: v.em0 || v.em }; n0++; return; }
          // v421 (C5): o mesmo PDF que veio do banco: os bytes guardados aqui poupam o Drive
          if (e0.fim && !e0.fim.blob && v.fim.drive && e0.fim.drive === v.fim.drive) { e0.fim.blob = v.fim.blob; e0.guardado = v.em; if (e0.fim.word && v.fim.word && e0.fim.word.drive === v.fim.word.drive) e0.fim.word.blob = v.fim.word.blob; }
        });
        if (n0 && f && f.isConnected && (anxNaTela() || pg === 'pacote' || pg === 'painel')) desenha('manter');
      }).catch(function () { });
      return Promise.all([p1, p2]).then(function () { }, function () { });   // (revisão da v421) a leitura do banco espera o guardado no aparelho
    }
    var ANX_PRAZO = 30000;   // v396 (C3): a lista de uma pasta do Drive espera até 30 s (antes, 2 min sem botão)
    function anxLer(c, n) {
      var se = anxSess(), k = c.id + '|' + n, x = anxDocs[k];
      if (x) return x;
      var obj = anxDocs[k] = { estado: 'lendo' };
      api.docs.post({ acao: 'docs_listar', contrato: c.id, pasta: api.docs.pasta(c), n: Number(n) }, ANX_PRAZO).then(function (r) {   // v396 (C3): prazo de 30 s
        if (anxSess() !== se || anxDocs[k] !== obj) return;   // (Sol, 3ª rodada) consulta antiga (a lista foi pedida de novo): fora
        anxDocs[k] = r && r.ok ? { estado: 'ok', l: r.arquivos || [], envia: !!r.envia } : { estado: 'erro', erro: (r && r.erro) || 'erro' };
      }, function (e) { if (anxSess() === se && anxDocs[k] === obj) anxDocs[k] = { estado: 'erro', erro: (e && e.message) || 'rede' }; }).then(anxRedes);
      return anxDocs[k];
    }
    // as medições do 393 que têm pasta no Drive (docs_listar sem número)
    function anxMeds(c) {
      var se = anxSess(), k = c.id + '|*', x = anxDocs[k];
      if (x) return x;
      var obj = anxDocs[k] = { estado: 'lendo' };
      api.docs.post({ acao: 'docs_listar', contrato: c.id, pasta: api.docs.pasta(c) }, ANX_PRAZO).then(function (r) {
        if (anxSess() !== se || anxDocs[k] !== obj) return;   // (Sol, 3ª rodada) consulta antiga (a lista foi pedida de novo): fora
        var ns = {}; ((r && r.medicoes) || []).forEach(function (m) { ns[m.n] = 1; });
        anxDocs[k] = r && r.ok ? { estado: 'ok', ns: ns } : { estado: 'erro', erro: (r && r.erro) || 'erro' };
      }, function (e) { if (anxSess() === se && anxDocs[k] === obj) anxDocs[k] = { estado: 'erro', erro: (e && e.message) || 'rede' }; }).then(anxRedes);
      return anxDocs[k];
    }
    // as medições da construtora com a competência do relatório (todas as do mês, pela referência da medição no site). Erro na leitura
    // fica guardado até "Tentar de novo" (não pede de novo sozinho)
    function anxMps(c, ref) {
      if (pvErr[c.id]) return { erro: 1 };
      var r = pvDados[c.id]; if (!r) { pvCarrega(c.id); return null; }
      var m = (r.mps || []).filter(function (x) { var d = x.dados || {}, md = d.med || {}, s2 = d.siac || {}; return String(md.ref || s2.inicio || '').slice(0, 7) === ref; });
      return m.length ? { ns: m.map(function (x) { return x.n; }) } : { sem: 1 };
    }
    // os PDFs de um anexo da construtora; quando há retificação, de cada peça (mesmo nome sem "retificada") fica a de número SEI maior
    // os PDFs do Drive da construtora que nenhum tipo reconhece pelo nome (candidatos ao "Usar como…")
    function anxSemNome(l) {
      return l.filter(function (x) {
        if (x.assunto === ANX_PASTA || ANX_FORA[x.assunto] || !/\.pdf$/i.test(x.nome || '')) return false;
        var sl = anxSlug(x.nome); if (ANX_TRAMITE.test(sl)) return false;
        return !Object.keys(ANX_ACHA).some(function (t) { return ANX_ACHA[t].test(sl); });
      });
    }
    var anxUsarVai = false;
    function anxUsar(cid, tipo, id, nomeSl) {   // id vazio: desfaz a escolha
      var rf = relRef(); if (!rf || !api.pode()) return;
      if (anxUsarVai) { api.toast('Espere gravar a escolha anterior.', 3000); return; }   // (Neon, fase A) um clique por vez: a versão do mês é a mesma
      var row = mesRow(cid, rf.iso), d = JSON.parse(JSON.stringify((row && row.dados) || {}));
      d.anxUsar = d.anxUsar || {}; if (id) d.anxUsar[tipo] = [id]; else delete d.anxUsar[tipo];
      var ms = rf.iso, v0 = row ? row.versao : 0; anxUsarVai = true;
      mesGravarH(cid, ms, d, v0).then(function (x) { anxUsarVai = false; ftTroca(rf.n, function (r) { return 'ct-' + r.sl.ct === cid && anxTipo(r.sl.nome) === tipo; }); if (!id) { api.toast('Escolha desfeita.', 3000); } if (mesRows) mesRows[cid + '|' + ms] = { contrato: cid, mes: ms, dados: d, versao: (x && x.versao) || v0 + 1, por: api.nome(), em: new Date().toISOString() }; }).then(function () { if (id) api.toast(nomeSl + ' de ' + ctRot(cid) + ': arquivo escolhido.', 4000); if (f && f.isConnected) desenha('manter'); },
        function (e) { anxUsarVai = false; api.toast('Não deu para guardar a escolha: ' + erroTxt(e) + '.', 6000); mesCarrega(true); });
    }
    function anxDaConstrutora(tipo, l) {
      var rx = ANX_ACHA[tipo]; if (!rx) return [];
      var g = {};
      l.forEach(function (x) {
        if (x.assunto === ANX_PASTA || ANX_FORA[x.assunto] || !/\.pdf$/i.test(x.nome || '')) return;
        var sl = anxSlug(x.nome); if (!rx.test(sl) || ANX_TRAMITE.test(sl)) return;
        var pc = sl.replace(/(^|_)(anexo|retificad[ao]s?|retificacao)(?=_|$)/g, '$1').replace(/_+/g, '_').replace(/^_|_$/g, '');
        var y = g[pc]; if (!y || anxNum(x.nome) > anxNum(y.nome) || (anxNum(x.nome) === anxNum(y.nome) && String(x.criado) > String(y.criado))) g[pc] = x;
      });
      return Object.keys(g).map(function (k) { return g[k]; }).sort(function (a, b) { return anxNum(a.nome) - anxNum(b.nome) || String(a.nome).localeCompare(String(b.nome)); });
    }
    // os enviados aqui: descrição "ANEXO <chave> LOTE <aaaammddhhmmss> · …" (sem ":", que o Apps Script troca por "-"); vale o lote mais novo
    // da chave (Trocar = lote novo; o antigo fica no Drive). Também lê "anexo-<chave> · …" sem lote
    // v372 (Sol, 2ª rodada): desde a v372 a descrição diz quantos arquivos o lote tem ("… LOTE <aaaammddhhmmss> N3 · …"); um lote que
    // não chegou inteiro não vale (vale o último inteiro, e a lista avisa). Lote sem o número (antes da v372) conta como inteiro
    // (Sol, 3ª rodada) o lote leva também um código do envio ("U…") e a posição de cada arquivo ("P1" a "PN"): dois envios no mesmo segundo
    // não se misturam, e o lote só vale com todas as posições
    function anxInfo(x) { var m = /^(?:ANEXO |anexo[:-])(\S+)(?: LOTE (\d{14})(?: N(\d+))?(?: P(\d+))?(?: U([0-9a-f]+))?)?/.exec(String(x.descricao || '')); return m ? { key: m[1], lote: (m[2] || String(x.criado || '')) + (m[5] ? '-' + m[5] : ''), tot: m[3] ? Number(m[3]) : 0, pos: m[4] ? Number(m[4]) : 0 } : null; }
    function anxDaSup(key, l) {
      var fs = l.filter(function (x) { var i2 = x.assunto === ANX_PASTA && anxInfo(x); return i2 && i2.key === key; });
      if (!fs.length) return [];
      var por = {}; fs.forEach(function (x) { var i2 = anxInfo(x), g = por[i2.lote] = por[i2.lote] || { l: [], tot: 0, ps: {} }; g.l.push(x); g.tot = Math.max(g.tot, i2.tot); if (i2.pos) g.ps[i2.pos] = 1; });
      // (Sol, 4ª rodada) a ordem é pela hora em que o Drive criou os arquivos (a do servidor), não pela do computador que enviou
      var mx = function (g) { return g.l.reduce(function (a, x) { return String(x.criado || '') > a ? String(x.criado || '') : a; }, ''); };
      var lts = Object.keys(por).sort(function (a, b) { var ma = mx(por[a]), mb = mx(por[b]); return ma < mb ? 1 : ma > mb ? -1 : (a < b ? 1 : -1); }), aviso = '';
      for (var q = 0; q < lts.length; q++) {
        var g = por[lts[q]];
        var nps = Object.keys(g.ps), inteiro = !g.tot || (nps.length ? nps.length === g.tot && g.l.length === g.tot && nps.every(function (p2) { return p2 >= 1 && p2 <= g.tot; }) : g.l.length >= g.tot);
        if (!inteiro) { if (!aviso) aviso = 'o envio de ' + lts[q].slice(6, 8) + '/' + lts[q].slice(4, 6) + ' às ' + lts[q].slice(8, 10) + 'h' + lts[q].slice(10, 12) + ' parou no meio (' + g.l.length + ' de ' + g.tot + ' arquivos): envie de novo'; continue; }
        // (Sol, 5ª rodada) a ordem é a da posição no envio (P1, P2, … P10), em número; lote antigo sem posição, pelo nome com números em ordem
        var out = g.l.sort(function (a, b) { var pa = anxInfo(a).pos, pb = anxInfo(b).pos; return pa && pb && pa !== pb ? pa - pb : String(a.nome).localeCompare(String(b.nome), 'pt-BR', { numeric: true }); });
        if (aviso) out.aviso = aviso + ' (por enquanto vale o envio anterior)';
        return out;
      }
      var vz = []; vz.aviso = aviso; return vz;
    }
    // (Sol, 18ª rodada) o PDF das DIPs vale se foi enviado depois de a medição ser fechada (instantes, com a hora); '' = vale
    function dipVale(n, arqs) {
      var m = ((msD && msD.meds) || []).filter(function (x) { return x.n === n; })[0];
      var fe = m && m.fechada_em ? Date.parse(m.fechada_em) : NaN;
      if (!m || m.estado !== 'fechada') return 'as DIPs valem depois de fechar a ' + n + 'ª (período e equipe ainda podem mudar)';
      // (Sol, 19ª rodada) cada arquivo do lote, não só o mais novo
      var ruim = (arqs || []).filter(function (f2) { var t = Date.parse(f2.criado || ''); return !isFinite(fe) || !isFinite(t) || t <= fe; });
      if (!(arqs || []).length || ruim.length) return (ruim.length ? anxNomeVer(ruim[0].nome) + (ruim.length > 1 ? ' e mais ' + (ruim.length - 1) : '') + ': ' : '') + 'enviado antes de a ' + n + 'ª ser fechada (período ou equipe podem ter mudado); envie o lote inteiro de novo';
      return '';
    }
    function anxNomeVer(nm) { return String(nm || '').replace(/^\d{14} \S+(?: U[0-9a-f]+)?(?: P\d+)? - /, '').replace(/^\[\d+\]-\d+_/, '').replace(/_+/g, ' '); }
    // a situação de um anexo: o enviado aqui no mês; senão o do Drive da construtora (medições da mesma competência); senão, nos fixos,
    // o último enviado (até 12 meses antes); senão falta. Se uma fonte não pôde ser lida, não cai para a de baixo: fica pendente
    function anxSit(sl, rf, prod) {
      var s93 = ctX('ct-393'), tipo = anxTipo(sl.nome), key = tipo + '-' + sl.ct + (ANX_COMUM[tipo] ? '' : '-' + prod);
      var c = sl.ct === '393' ? null : ctX('ct-' + sl.ct), daObra = !!(c && ANX_ACHA[tipo]);
      var orig = daObra ? 'aba Arquivos' : 'enviar no site', base = { key: key, orig: orig };
      function r(o) { for (var k2 in base) if (!(k2 in o)) o[k2] = base[k2]; return o; }
      var a = s93 ? anxLer(s93, rf.n) : null, txt93 = '';
      if (a && a.estado === 'lendo') return r({ lendo: 1, txt: 'procurando no Drive…' });
      if (!s93) txt93 = 'o 393 não está no site';
      else if (a.estado === 'erro') txt93 = 'não deu para ler os enviados do 393 (' + a.erro + ')';
      base.envia = !!(a && a.envia);
      var fs = a && a.estado === 'ok' ? anxDaSup(key, a.l) : [];
      // (Neon, fase A) envio novo pela metade: vale o aviso, não o arquivo antigo
      if (a && a.estado === 'ok' && !fs.length && !fs.aviso && ANX_ANTES375[tipo]) { var pv = [prod].concat(ANX_ANTES375[tipo]); for (var q = 0; q < pv.length && !fs.length; q++) fs = anxDaSup(key + '-' + pv[q], a.l); }
      // (Sol, 18ª rodada) as DIPs do P01: só o PDF enviado depois de a medição ser fechada (a mesma regra do Pacote)
      if (fs.length && key === 'decl-393-01') { var dv = dipVale(rf.n, fs); if (dv) return r({ ok: false, txt: dv + '; ' + (base.envia ? 'envie aqui o PDF novo' : 'só o Administrador e o engenheiro enviam') }); }
      if (fs.length) return r({ ok: true, fonte: 'enviado no site', cls: 'ok', arqs: fs, dono: s93, aviso: fs.aviso || '' });
      if (fs.aviso) base.aviso = fs.aviso + ' (vale a fonte de baixo, se houver)';
      var txt = '', falhou = !!txt93;
      if (sl.ct !== '393' && !c) txt = 'o contrato ' + sl.ct + ' não está no site';
      else if (daObra) {
        var mp = anxMps(c, rf.ref);
        if (!mp) return r({ lendo: 1, txt: 'lendo as medições do contrato…' });
        if (mp.erro) { txt = 'não deu para ler as medições do contrato'; falhou = true; }
        else if (mp.sem) txt = 'o contrato não tem a medição de ' + mesNome(rf.iso, true) + ' no site';
        else {
          var ls = [], le = 0, er = '';
          mp.ns.forEach(function (n) { var d = anxLer(c, n); if (d.estado === 'lendo') le = 1; else if (d.estado === 'erro') er = d.erro; else ls = ls.concat(d.l); });
          var nm = mp.ns.map(function (n) { return n + 'ª'; }).join(' e ');
          if (le) return r({ lendo: 1, txt: 'procurando no Drive…' });
          if (er) { txt = 'não deu para ler o Drive do contrato (' + er + ')'; falhou = true; }
          else {
            // v375 (Neon, melhoria 3): o arquivo escolhido com "Usar como…" (nome genérico do SEI, "[04]-25076364_Anexo.pdf") vale antes da busca pelo nome
            var us = (((mesRow(c.id, rf.iso) || {}).dados || {}).anxUsar || {})[tipo], ue = us && us.length ? ls.filter(function (x) { return us.indexOf(x.id) >= 0; }) : [];
            if (ue.length) return r({ ok: true, fonte: 'aba Arquivos · escolhido ("Usar como")', cls: 'az', arqs: ue, dono: c, incerto: txt93 ? txt93 : '', usado: { cid: c.id, tipo: tipo } });
            var ac = anxDaConstrutora(tipo, ls);
            if (!ac.length) base.outros = anxSemNome(ls).slice(0, 8), base.cid = c.id, base.tipo = tipo;
            if (ac.length) return r({ ok: true, fonte: 'aba Arquivos · ' + nm + ' medição', cls: 'az', arqs: ac, dono: c, incerto: txt93 ? txt93 + ' (o enviado no site vale mais: o PDF final espera o 393 responder)' : '' }); txt = 'não está nos documentos da ' + nm + ' medição no Drive (aba Arquivos do contrato)'; }
        }
      }
      if (ANX_REPETE[tipo] && !falhou) {
        var ms = anxMeds(s93);
        if (ms.estado === 'lendo') return r({ lendo: 1, txt: 'procurando nos meses anteriores…' });
        if (ms.estado === 'erro') { falhou = true; txt = 'não deu para ler as medições do 393 no Drive (' + ms.erro + ')'; }
        for (var k = 1; ms.estado === 'ok' && k <= 12 && rf.n - k >= 1; k++) {
          if (!ms.ns[rf.n - k]) continue;
          var b = anxLer(s93, rf.n - k);
          if (b.estado === 'lendo') return r({ lendo: 1, txt: 'procurando nos meses anteriores…' });
          if (b.estado === 'erro') { falhou = true; txt = 'não deu para ler o Drive da ' + (rf.n - k) + 'ª (' + b.erro + ')'; break; }
          var fa = anxDaSup(key, b.l);
          // (Sol, 7ª rodada) envio parado no meio num mês anterior também segura (o aviso segue até o fim da busca)
          if (fa.aviso && !base.aviso) base.aviso = fa.aviso + ' (' + (rf.n - k) + 'ª medição)';
          if (fa.length) return r({ ok: true, fonte: 'igual ao de ' + mesNome(mesSoma(rf.iso, -k), true), cls: 'cin', arqs: fa, ant: 1, dono: s93 });
        }
      }
      txt = [txt93, txt].filter(Boolean).join('; ');
      return r({ ok: false, erro: falhou, txt: (txt ? txt + '; ' : '') + (base.envia ? 'envie aqui o PDF' + (ANX_REPETE[tipo] ? ' (nos meses seguintes ele se repete até trocar)' : '') : 'só o Administrador e o engenheiro enviam') });
    }
    function anxPg() {
      msCarrega(); mesCarrega(); icmCarregaLista();
      var rf = relRef();
      if (!rf || !mesRows) return tit('Anexos', rf ? mesEspera('Lendo a medição e os meses…') : 'Lendo a medição e os meses…');
      // v375 (F4 do caminho do mês, prancha Sup 30): Relatórios e Anexos numa página. Uma linha por relatório: dados, anexos, Word, PDF do
      // Word e final; abrir a linha mostra os anexos dele (o envio continua igual); a prévia bloco a bloco pelo botão da linha
      var topo = tit('Relatórios e anexos da ' + rf.n + 'ª · ' + mesNome(rf.iso, true), 'Uma linha por relatório, da esquerda para a direita: os dados, os anexos (o que entra no lugar de cada marca "[Anexo · …]"), o Word com as páginas reservadas, o PDF dele e o PDF final. Abra a linha para ver e enviar os anexos. O site só lê o Drive das construtoras; o da supervisão é enviado aqui.',
        relAudBt());
      if (!anxPode()) return topo + '<p class="sup-nota">Seu acesso não abre os documentos das medições no Drive (veem o Administrador, o engenheiro, o auxiliar e o analista liberado).</p>';
      var tot = 0, falt = 0, lendo = 0, erros = 0, h = '', semAnx = [], prods = [];
      rels4(rf.n).forEach(function (x) {
        var id = x[3] || x[0]; if (!relZero(id)) return;
        var sls = null, err = '', pr = { id: id, x: x, n: 0, falt: 0, lendo: 0, err: '' }; prods.push(pr);
        try { var bs = relBlocos(id, rf.iso), le = relTrava(id, bs), leErr = le.erro; if (le.length) err = leErr ? 'não deu para ler do banco: ' + le.join('; ') + '. Toque em "Tentar de novo"' : 'lendo os dados do relatório…'; else { var cp = relCorpo(id, bs, rf); sls = (cp || []).filter(function (it) { return it && it.t === 'anexo'; }); } }
        catch (e) { err = 'não deu para montar a lista (' + ((e && e.message) || 'erro') + ')'; }
        var lin = '';
        if (err) { lin = '<p class="sup-nota">' + esc(err) + '</p>'; pr.err = err; if (leErr) erros++; else lendo++; }   // (Astra, v396) a lista ainda não montada não é "nenhum falta"
        else if (!sls.length) { var pa = /\(([^)]+)\)\s*$/.exec(x[1]); semAnx.push('P' + x[0] + (pa ? ' (' + pa[1] + ')' : '')); return; }
        else sls.forEach(function (sl) {
          var st = anxSit(sl, rf, id); tot++; pr.n++; if (st.lendo) { lendo++; pr.lendo++; } else if (st.erro || st.incerto) { pr.erros = (pr.erros || 0) + 1; } else if (!st.ok) { falt++; pr.falt++; } if (st.erro || st.incerto) erros++; if (st.incerto) pr.err = 'o Drive do 393 não respondeu: tente de novo';   // v396 (C3): sem resposta do Drive não é "falta"
          var ic = st.lendo ? '<span class="sup-anx-ic">…</span>' : st.incerto ? '<span class="sup-anx-ic" aria-label="o 393 não respondeu">?</span>' : st.ok ? '<span class="sup-anx-ic ok" aria-label="tem">✓</span>' : st.erro ? '<span class="sup-anx-ic" aria-label="sem resposta do Drive">?</span>' : '<span class="sup-anx-ic falta" aria-label="falta"></span>';
          var arqs = (st.arqs || []).map(function (a) { return esc(anxNomeVer(a.nome)) + ' · ' + anxTam(a.tamanho || 0); }).join('<br>');
          var up = st.envia && api.pode() ? '<label class="btn small sup-anx-up">' + (st.ok && !st.ant ? 'Trocar' : 'Enviar') + '<input type="file" accept="application/pdf,.pdf" multiple data-anx-up="' + esc(st.key) + '" data-anx-nome="' + esc(sl.nome) + '"></label>' : '';
          if (up && !anxCel() && anxTipo(sl.nome) === 'fotos-sem') up = '<button type="button" class="btn small" data-s="pg" data-v="semanais">Montar dos semanais ›</button> ' + up;   // v445
          lin += '<li class="sup-anx-li">' + ic + '<span class="sup-anx-t"><b>' + esc(sl.nome) + '</b> <small class="sup-cinza">CT ' + esc(sl.ct) + '</small>' +
            (arqs ? '<small class="sup-anx-arq">' + arqs + '</small>' : '') + (!st.ok && st.txt ? '<small class="sup-anx-arq ' + (st.lendo ? 'sup-cinza' : 'sup-falta') + '">' + esc(st.txt) + '</small>' : '') + (!st.ok && !st.lendo && st.aviso ? '<small class="sup-anx-arq sup-falta">' + esc(st.aviso) + '</small>' : '') + (st.ok && st.incerto ? '<small class="sup-anx-arq sup-falta">' + esc(st.incerto) + '</small>' : '') + (st.ok && st.aviso ? '<small class="sup-anx-arq sup-falta">' + esc(st.aviso) + '</small>' : '') + ftChip(id, rf, sl, st) + '</span>' +
            (!st.ok && !st.lendo && st.outros && st.outros.length && api.pode() ? '<small class="sup-anx-arq">No Drive do contrato, sem nome reconhecido: ' + st.outros.map(function (o) { return esc(anxNomeVer(o.nome)) + ' <button type="button" class="btn small" data-s="anx-usar" data-cid="' + esc(st.cid) + '" data-tipo="' + esc(st.tipo) + '" data-id="' + esc(o.id) + '" data-nome="' + esc(sl.nome) + '">Usar como ' + esc(sl.nome.toLowerCase()) + '</button>'; }).join(' · ') + '</small>' : '') +
            (st.ok ? '<span class="sup-sel ' + (st.cls === 'cin' ? 'sup-anx-cin' : st.cls) + '">' + esc(st.fonte) + '</span>' + (st.usado && api.pode() ? ' <button type="button" class="btn small" data-s="anx-usar" data-cid="' + esc(st.usado.cid) + '" data-tipo="' + esc(st.usado.tipo) + '" data-id="" data-nome="' + esc(sl.nome) + '">Desfazer</button>' : '') : st.lendo ? '' : st.erro ? '<span class="sup-sel lar">não deu para conferir</span>' : '<span class="sup-sel lar">falta · ' + esc(st.orig) + '</span>') + up + '</li>';   // (Astra, v396)
        });
        if (sls && !anxCel() && sls.some(function (sl) { return FT_TIPO[anxTipo(sl.nome)] && anxSit(sl, rf, id).ok; })) lin += '<li class="sup-anx-li sup-ft-bt"><span class="sup-anx-t"><small class="sup-anx-arq sup-cinza">As fotos são comparadas com as das três medições anteriores ao baixar o Word.</small></span><button type="button" class="btn small" data-s="ft-confere" data-p="' + esc(id) + '"' + (anxOcupa ? ' disabled' : '') + '>Conferir as fotos agora</button></li>';   // v441
        pr.lin = lin;   // v375 (F4): a lista vai para dentro da linha do relatório
        h += '<section class="sup-anx-g"><h4 class="sup-sub">P' + esc(x[0]) + ' · ' + esc(x[1]) + (sls ? ' <small class="sup-cinza">' + sls.length + (sls.length === 1 ? ' anexo' : ' anexos') + '</small>' : '') + '</h4>' + (lin.indexOf('<li') >= 0 ? '<ul class="sup-anx">' + lin + '</ul>' : lin) + '</section>';
      });
      var res = '<p class="sup-nota">' + (lendo ? 'Procurando no Drive… ' : '') + tot + ' anexos nos relatórios' + (falt ? ' · <b class="sup-falta">' + falt + ' faltam</b>' : lendo || erros ? '' : ' · nenhum falta') +
        (erros ? ' · ' + erros + ' não deu para conferir (Drive ou banco sem resposta) <button type="button" class="btn small" data-s="anx-tenta">Tentar de novo</button>' : lendo ? ' <button type="button" class="btn small" data-s="anx-tenta">Ler de novo</button>' : ' <button type="button" class="btn small" data-s="anx-tenta">Ler o Drive de novo</button>') +
        '. O P06, o P13, o P15E e os P17 são feitos fora do site: entram no pacote como PDF pronto (envie no Pacote). P09 e P14A saem pelo site, nas seções das OAEs no fim da página.</p>' + (anxEnv ? '<p class="sup-nota" id="supAnxEnv" role="status">' + esc(anxEnv) + '</p>' : '');
      if (semAnx.length) h += '<p class="sup-nota">Sem anexo: ' + esc(semAnx.join(', ')) + '.</p>';
      return topo + relAudHtml() + res + relAnxHtml(rf, prods) + a2Html(rf) + ftJanela(rf);   // v429 (A2): P14A e P09 pelo site
    }
    // v375 (F4): "Conferir uma planilha" veio da página Relatórios
    // v406 (K3, T20): as 10 regras de sup-auditoria.js (o teste v406 confere que a lista bate com os add() de lá)
    var AUD_REGRAS = [['AUD-01', 'Número da medição (arquivo × abas)'], ['AUD-02', 'Período do mês'], ['AUD-03', 'Erros de fórmula nas abas visíveis'], ['AUD-04', 'Restos de outro contrato ou modelo antigo'],
      ['AUD-05', 'Valor por extenso × valor da medição'], ['AUD-06', 'Soma das linhas × TOTAL GERAL'], ['AUD-07', 'Executado anterior × acumulado da anterior'], ['AUD-08', 'Saldo negativo'],
      ['AUD-09', 'Anterior + mês = acumulado, linha a linha'], ['AUD-10', 'Memórias de cálculo × Boletim']];
    function relAudBt() {
      return '<p class="sup-nota sup-so-cel">A conferência é feita no computador: lá você escolhe o arquivo .xlsx da medição e o site passa as 10 regras. A planilha não é guardada: o resultado vale só na tela em que a conferência foi feita.</p>' +   // v406 (K3): no celular o botão some; agora diz por quê
        '<details class="sup-so-cel sup-aud-regras"><summary>Ver as 10 verificações</summary><ol>' + AUD_REGRAS.map(function (x) { return '<li><b>' + x[0] + '</b> ' + esc(x[1]) + '</li>'; }).join('') + '</ol></details>' +
        '<div class="sup-hb sup-rel-pc"><label class="btn sup-up"' + (relAudVai ? ' aria-disabled="true"' : '') + '>Conferir uma planilha (.xlsx)<input type="file" accept=".xlsx,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" data-rel-xlsx="1"' + (relAudVai ? ' disabled' : '') + '></label></div>';
    }
    function relAudHtml() {
      var relAud = relAudCur(), outra = '';   // (Sol, 16ª rodada) o parecer só da medição escolhida
      // (Neon) na página Conferir: o parecer de outra medição (pelo nome do arquivo) aparece, avisando que não vale para a do seletor
      var rS = relRef(), aT = relAud ? null : relAudTodo();
      if (!relAud && pg !== 'audit' && aT && rS && aT.n != null && aT.n !== rS.n && !relAudVai) outra = '<p class="sup-nota sup-falta">A planilha conferida (' + esc(aT.nome || '') + ') é da ' + aT.n + 'ª: o parecer não entra na ' + rS.n + 'ª. Veja em Conferir uma planilha.</p>';
      if (!relAud && pg === 'audit' && aT && rS && aT.n != null && aT.n !== rS.n && aT.med === relAudMed(aT.n)) { relAud = aT; outra = '<p class="sup-nota sup-falta">Este parecer é da ' + aT.n + 'ª (pelo nome do arquivo); a medição escolhida no alto é a ' + rS.n + 'ª, e ele não entra nos Relatórios dela.</p>'; }
      if (relAudVai) return '<p class="sup-nota">Conferindo a planilha…</p>';
      if (relAud && relAud.err) return outra + '<p class="sup-nota sup-falta">Não deu para conferir ' + esc(relAud.nome) + ': ' + esc(relAud.err) + '.</p>';
      if (!relAud || !relAud.r) return outra;
      var r = relAud.r, G2 = { erro: ['lar', 'corrigir'], aviso: ['az', 'conferir'], naoconf: ['lar', 'não deu para conferir'], ok: ['ok', 'ok'] };
      return outra + '<section class="sup-rel-aud"><h4 class="sup-sub">Conferência da planilha · ' + esc(relAud.nome) + '</h4><p class="sup-nota"><span class="sup-sel ' + (r.erros || r.naoconf ? 'lar' : r.avisos ? 'az' : 'ok') + '">' + esc(r.status) + '</span> ' +
        r.erros + ' para corrigir · ' + r.avisos + ' para conferir · ' + (r.naoconf ? r.naoconf + (r.naoconf === 1 ? ' não deu para conferir · ' : ' não deram para conferir · ') : '') + (r.checks.length - r.erros - r.avisos - (r.naoconf || 0)) + ' ok' + (typeof r.total === 'number' ? ' · valor do mês ' + dinheiro(Math.round(r.total * 100) / 100) : '') + '</p>' +
        '<div class="sup-tab"><table><thead><tr><th>Regra</th><th>O que confere</th><th>Situação</th><th>O que achou</th></tr></thead><tbody>' + r.checks.map(function (c) {
          return '<tr><td><b>' + esc(c.cod) + '</b></td><td>' + esc(c.tit) + '</td><td><span class="sup-sel ' + G2[c.grau][0] + '">' + G2[c.grau][1] + '</span></td><td>' + esc(c.det) + '</td></tr>';
        }).join('') + '</tbody></table></div><p class="sup-nota">As mesmas 10 regras da auditoria do Elaborador da equipe. A planilha não é guardada: a conferência vale só nesta tela.</p></section>';
    }
    // v375 (Neon e Sol, melhoria 2): uma regra só para "o que falta" num relatório. O selo da lista, a Prévia e o Pacote contam igual:
    // falta = cadastro com erro (O que falta) + bloco sem dado + bloco que sairia "[A preencher no Word]" no relatório feito do zero;
    // conferir = aviso de cadastro + bloco copiado do mês anterior. Cada item diz para onde ir resolver.
    function relPend(prod, rf) {
      var o = { falta: [], conferir: [], lendo: false };
      try { relFaltas(rf.iso, rf).forEach(function (g) { g[1].forEach(function (i) { if (i.nv === 'ok' || i.prods.indexOf(prod) < 0) return; (i.nv === 'erro' ? o.falta : o.conferir).push({ txt: i.txt, ir: i.ir, de: g[0] }); }); }); } catch (e) { }
      try {
        var bs = relBlocos(prod, rf.iso);
        bs.forEach(function (x) {
          x.bl.forEach(function (b) {
            if (b.lendo) o.lendo = true;
            var it = { txt: numCt(x.c) + ' · ' + b.nome + (b.det ? ': ' + b.det : ''), bl: x.k3 + ':' + b.k, mao: b.st === 'mao' ? 1 : 0 };
            if (b.st === 'falta' || (b.st === 'mao' && relZero(prod))) o.falta.push(it); else if (b.st === 'copia') o.conferir.push(it);
          });
        });
        // v376: as marcas "conferir: …" do corpo (plano de trabalho, quadros de outro mês) não são blocos: entram na conta como "para conferir"
        var cpA = relZero(prod) && !o.lendo ? relCorpo(prod, bs, rf) || [] : null;
        // v376 (melhoria 10): com todas as marcas "a preencher" preenchidas na Prévia, os blocos "fica para o Word" deixam de faltar
        // (Neon, 4ª) só quando o corpo tinha marca para preencher e todas foram preenchidas; o bloco não some: passa a "conferir"
        var cp0 = cpA ? (relCorpo0(prod, bs, rf) || []).filter(ajMarca) : [];
        // (Neon, 5ª) fora: P14 (tabelas com "a preencher") e os blocos cuja marca não se preenche aqui (sup, ct, bdp, cons, assinatura)
        var naoAj = { sup: 1, ct: 1, bdp: 1, cons: 1, assin: 1 };
        if (cpA && cp0.length && !P14[prod] && !cpA.some(ajMarca)) o.falta = o.falta.filter(function (i) { if (!i.mao || naoAj[String(i.bl || '').split(':')[1]]) return true; o.conferir.push({ txt: i.txt + ' (preenchido na Prévia)', bl: i.bl }); return false; });
        if (cpA) cpA.forEach(function (it) { if (it && it.t === 'mao' && /^conferir/.test(it.x)) o.conferir.push({ txt: it.x.replace(/^conferir:?\s*/, '').replace(/^./, function (c) { return c.toUpperCase(); }), word: 1, ir: /plano de trabalho|Quadros 1 e 2/.test(it.x) ? 's393' : null }); });
      } catch (e) { o.erro = (e && e.message) || 'erro'; o.lendo = false; }   // v394 (C1): erro ao montar é erro, não "lendo"
      return o;
    }
    // v376 (melhoria 15): os produtos que entram no pacote fora dos relatórios do site; cada mês diz se se aplicam
    // (no 393, sup_mes.dados.externos[id] = { aplica, por, em }). O P06 se aplica enquanto o 709 estiver na supervisão; P09 e P14A pedem a decisão.
    // v429 (A2): o P06 continua feito fora do site (PDF pronto, enviado no Pacote); P09 e P14A saem pelo site (as seções das OAEs em
    // Relatórios e anexos); um PDF de fora já enviado para eles num mês antigo continua valendo.
    // v443 (P13 e P15E) e v444 (P17B, P17C, P17D e P17E): também são feitos fora do site (PDF pronto, enviado no Pacote; podem ser vários arquivos). Sem decisão da pessoa,
    // vale o boletim da medição: tem quantidade, se aplica; não tem, fica de fora. A decisão gravada (extGrava) continua mandando.
    var EXTS = [['06', 'Sinalização (709)'], ['09', 'Por demanda (OAEs)'], ['13', 'Levantamentos e ensaios'], ['14A', 'Inspeção de pontes'], ['15E', 'Projetos de pontos críticos'],
      ['17B', 'Levantamentos topográficos'], ['17C', 'Topografia em ponto localizado'], ['17D', 'Estudos geológicos e geotécnicos'], ['17E', 'Geotecnia em ponto localizado']];   // v444: os 17 previstos da 48ª à 51ª
    var EXT_SITE = { '09': 1, '14A': 1 }, EXT_BOL = { '13': /^PRODUTO\s*13(?![0-9])/i, '15E': /^PRODUTO\s*15\s*-?\s*E(?![A-Z0-9])/i,
      '17B': /^PRODUTO\s*17\s*-?\s*B(?![A-Z0-9])/i, '17C': /^PRODUTO\s*17\s*-?\s*C(?![A-Z0-9])/i, '17D': /^PRODUTO\s*17\s*-?\s*D(?![A-Z0-9])/i, '17E': /^PRODUTO\s*17\s*-?\s*E(?![A-Z0-9])/i };
    // a quantidade do produto no boletim do mês, em qualquer das etapas; null = não há boletim lido (medição não começada)
    function extBol(id, iso, n) {   // (Neon) pelo número da medição; pelo mês só quando não há número
      var re = EXT_BOL[id], ref = String(iso || '').slice(0, 7), its = null;
      var m = re && (n || ref) ? ((msD && msD.meds) || []).filter(function (x) { return n ? x.n === n : String(x.ref || '').slice(0, 7) === ref; })[0] : null;
      if (!m) return null;
      if (m.estado === 'rascunho') { try { its = msUlt() ? msConta(msUlt(), m.dados || {}).itens : null; } catch (e) { its = null; } }
      else its = (m.dados || {}).itens || null;
      return its && its.length ? its.reduce(function (a, it) { return a + (re.test(String(it.d || '').trim()) ? Number(it.k) || 0 : 0); }, 0) : null;
    }
    function extAplica(id, iso, n) {
      var r = mesRow('ct-393', iso), d = (((r && r.dados) || {}).externos || {})[id];
      if (d && typeof d.aplica === 'boolean') return d.aplica;
      if (id === '06') { var c7 = ctX('ct-709'); return c7 ? !ctSaiu(c7, iso) : false; }
      if (EXT_BOL[id]) { var q = extBol(id, iso, n); return q == null ? null : q > 1e-9; }   // v443
      return null;
    }
    function extDe(id, iso) { var r = mesRow('ct-393', iso); return (((r && r.dados) || {}).externos || {})[id] || null; }
    function extPasta(id) { return ANX_ZIP[id] || 'PRODUTO ' + id; }
    var extVai = false;
    function mesLido() { return !!mesRows && mesLeu && !mesErr; }
    function extGrava(id, v) {
      var rf = relRef(); if (!rf || extVai || !api.pode()) return;
      if (!mesLido()) { mesCarrega(true); api.toast('Lendo o mês… toque de novo em instantes.', 4000); return; }   // (Neon, 5ª) com erro de leitura não grava por cima
      var iso = rf.iso, row = mesRow('ct-393', iso), d = JSON.parse(JSON.stringify((row && row.dados) || {})), v0 = row ? row.versao : 0;
      d.externos = d.externos || {}; d.externos[id] = { aplica: v, por: api.nome(), em: new Date().toISOString() };
      extVai = true; desenha('manter');
      mesGravarH('ct-393', iso, d, v0).then(function (r) { if (mesRows) mesRows['ct-393|' + iso] = { contrato: 'ct-393', mes: iso, dados: d, versao: (r && r.versao) || v0 + 1, por: api.nome(), em: new Date().toISOString() }; },
        function (e) { api.toast('Não deu para gravar: ' + erroTxt(e) + '.', 6000); mesCarrega(true); })
        .then(function () { extVai = false; if (f && f.isConnected) desenha('manter'); });
    }
    // ---------------- v429 (A2, prancha Sup 44; decisão D9 de 14/12): P09 e P14A pelo site, no passo 3 e no pacote.
    // A Nossa medição escolhe as OAEs do mês (dados.oae, v419). Relatórios e anexos mostra uma linha por inspeção do P14A (e o volume do
    // mês) e uma por OAE do P09. O PDF final de cada linha é montado pelo site na página da OAE ("Montar o PDF ›"), vai para o Drive da
    // medição do 393 e fica registrado em med_sup_pdf (a tabela da C5): prod = '14A-' / '09-' + um código curto e estável da OAE e da
    // inspeção ('14A-vol' para o volume); no dfp, a assinatura das versões com que foi montado (inspeção e cadastro; no volume, a lista
    // das inspeções). Se a versão de hoje (a lista resumida do banco, oaeLer(null)) é outra, o PDF fica "velho". O Pacote conta essas
    // linhas no lugar do "PDF feito fora" (o "Se aplica" continua à mão, D9).
    var A2_PROD = /^(14A|09)-[0-9a-z]{1,20}$/, a2Lista = null, a2U = { se: null, l: null }, a2R = {}, a2Kb = {}, a2Ped = null;
    // o código da linha: dois hashes de 32 bits em base 36 (10 letras), o mesmo em todo aparelho
    function a2Cod(t) { var h1 = 0x811c9dc5, h2 = 5381; t = String(t); for (var i = 0; i < t.length; i++) { var c = t.charCodeAt(i); h1 ^= c; h1 = Math.imul(h1, 16777619) >>> 0; h2 = (Math.imul(h2, 33) + c) >>> 0; } return ('000000' + h1.toString(36)).slice(-7) + ('00' + h2.toString(36)).slice(-3); }
    // a lista resumida das OAEs (versão de cada linha): vale 20 s (com erro, 60 s); Relatórios, Pacote e Painel leem de novo ao abrir
    function a2Ler(forca) {
      if (!api.oaeLer) return null;
      var se = anxSess(), o = a2Lista;
      if (o && o.se === se && !forca && (o.estado === 'lendo' || Date.now() - o.t < (o.estado === 'erro' ? 60000 : 20000))) return o;
      o = a2Lista = { estado: 'lendo', t: Date.now(), se: se };
      o.p = api.oaeLer(null).then(function (r) { if (a2Lista !== o) return; o.estado = 'ok'; o.t = Date.now(); o.l = Array.isArray(r) ? r : []; if (anxSess() === se) a2U = { se: se, l: o.l }; },
        function (e) { if (a2Lista !== o) return; o.estado = 'erro'; o.t = Date.now(); o.erro = erroTxt(e); })
        .then(function () { if (a2Lista === o && anxSess() === se && f && f.isConnected && (anxNaTela() || pg === 'painel')) desenha('manter'); });
      return o;
    }
    // lê de novo as duas listas (OAEs e PDFs finais) e a Nossa medição (as OAEs escolhidas), e espera: antes de enviar e antes de montar o
    // .zip. (Neon, v429) Espera a leitura mais nova (outra pode começar no meio) e recusa se alguma falhou: nas travas não vale o que
    // estava guardado de antes
    function a2Frescos(n) {
      var se = anxSess(), um = function (t, e) { return new Error('não deu para ler ' + t + ' no banco agora (' + ((e && e.message) || e || 'sem resposta') + ')'); };
      a2Ler(true);
      var espL = function () { var o = a2Lista; if (!o || !o.p) return Promise.resolve(o); return o.p.then(function () { return a2Lista === o ? o : espL(); }); };
      var ms = api.medSupLer ? api.medSupLer().then(function (r) { if (r && anxSess() === se) msD = r; }, function (e) { throw um('a Nossa medição', e); }) : null;
      // (Neon, 2ª) outra leitura pode começar depois de uma das duas já ter chegado (o "‹ Voltar" lê as duas de novo): espera as duas
      // ficarem paradas (a mais nova de cada) antes de conferir
      // (Neon, 3ª) cada leitura é esperada uma vez só: se terminar sem sair de 'lendo', recusa em vez de dar voltas sem fim
      var parado = function (viO, viB) {
        if (anxSess() !== se) throw new Error('a pessoa entrando mudou');
        var o = a2Lista, b = fimBco[n];
        if (o && o !== viO && o.se === se && o.estado === 'lendo' && o.p) return o.p.then(function () { return parado(o, viB); });
        if (b && b !== viB && b.estado === 'lendo' && b.p) return b.p.then(function () { return parado(viO, b); });
        if (!o || o.se !== se || o.estado !== 'ok') throw um('as OAEs', o && o.erro);
        if (!b || b.estado !== 'ok') throw um('os PDFs finais', b && b.erro);
        return null;
      };
      return Promise.all([espL(), fimBancoAgora(n), ms]).then(function () { return parado(null, null); });
    }
    function a2Oae(n) { var m = ((msD && msD.meds) || []).filter(function (x) { return x.n === n; })[0]; return m && m.dados ? msOaeLimpa(m.dados.oae) : null; }
    function a2Km(k) { var q = String(k).split(':'), c = (api.contratos() || []).filter(function (z) { return z.id === q[0]; })[0], pt = c && (c.pontos || []).filter(function (z) { return z.id === q[1]; })[0]; return pt && window.SupKm ? window.SupKm.ponto(pt).km : null; }
    function a2SigUm(v) { return 'i' + v.vI + '.c' + v.vC; }
    function a2Sig(tipo, v) { return tipo === 'p09' ? 'c' + v.vC : tipo === 'p14' ? a2SigUm(v) : v.map(function (z) { return z.k + '|' + z.id + ':' + a2SigUm(z); }).sort().join(','); }
    function a2Vers(l, k, id) { var vI = null, vC = -1; (l || []).forEach(function (r) { if (!r || r.oae !== k) return; if (r.id === 'cad') vC = r.versao || 0; else if (id && r.id === id) vI = r.versao || 0; }); return { k: k, id: id || '', vI: vI, vC: vC }; }
    function a2Num(v, d) { return Number(v).toLocaleString('pt-BR', { minimumFractionDigits: d, maximumFractionDigits: d }); }
    // as linhas da medição n, cada uma com a situação do PDF final: pronto, velho, falta, lendo ou erro
    // (Neon, v429) a leitura de antes (a2U, a2R) só cobre a tela enquanto a nova é lida; com a nova falhando, a linha fica "não deu para
    // ler" e o aviso aparece; estrito (as travas do envio e do .zip): só a leitura de agora
    function a2Linhas(n, estrito) {
      var oa = a2Oae(n), L = { n: n, oa: oa, p14: [], p09: [], vol: null, todas: [], lendo: false, erro: '' };
      if (!oa) return L;
      var se = anxSess(), ls = a2Ler(), bo = fimBancoLer(n);
      if (bo && bo.estado === 'ok') a2R[n] = { se: se, l: bo.l };
      var lErr = !!(ls && ls.estado === 'erro'), bErr = !!(bo && bo.estado === 'erro');
      var l = ls && ls.estado === 'ok' ? ls.l : !lErr && !estrito && a2U.se === se ? a2U.l : null, reg = {};
      var rs = bo && bo.estado === 'ok' ? bo.l : !bErr && !estrito && a2R[n] && a2R[n].se === se ? a2R[n].l : null;
      L.erro = lErr ? ls.erro || 'erro' : '';
      L.lendo = !l || !rs;
      (rs || []).forEach(function (r) { if (r && A2_PROD.test(r.prod) && r.dados && r.dados.drive) reg[r.prod] = r; });
      var poe = function (x) {
        var r = reg[x.prod], d = r && r.dados; x.reg = r || null;
        x.st = !rs ? (bErr ? 'erro' : 'lendo') : !d ? 'falta' : !l ? (lErr ? 'erro' : 'lendo') : x.sumiu || d.dfp !== x.sig ? 'velho' : 'pronto';
        L.todas.push(x); return x;
      };
      oa.p14.forEach(function (z) {
        var v = a2Vers(l, z.k, z.id), km = a2Km(z.k), sum = !!l && v.vI == null;
        L.p14.push(poe({ tipo: 'p14', prod: '14A-' + a2Cod(z.k + '|' + z.id), k: z.k, id: z.id, data: z.data, nome: z.nome || z.k, rot: (z.nome || z.k) + (z.data ? ' (' + dBr(z.data) + ')' : ''),
          sub: [km != null ? 'km ' + a2Num(km, 2) : '', z.data ? 'inspeção de ' + dBr(z.data) : '', z.nota ? 'nota ' + z.nota : ''].filter(Boolean).join(' · '), sumiu: sum, sig: l && !sum ? a2Sig('p14', v) : '' }));
      });
      if (oa.p14.length) {
        var vs = oa.p14.map(function (z) { return a2Vers(l, z.k, z.id); }), sv = !!l && vs.some(function (v) { return v.vI == null; }), np = oa.p14.length;
        L.vol = poe({ tipo: 'vol', prod: '14A-vol', sel: oa.p14.map(function (z) { return z.k + '|' + z.id; }), nome: 'Volume do mês (' + np + (np === 1 ? ' inspeção)' : ' inspeções)'), rot: 'volume do mês',
          sub: 'as ' + (np === 1 ? 'a inspeção acima' : np + ' inspeções acima') + ' num relatório só', sumiu: sv, sig: l && !sv ? a2Sig('vol', vs) : '' });
        if (np === 1) L.vol.sub = 'a inspeção acima num relatório só (capa, índice, mapa e a ficha)';
      }
      oa.p09.forEach(function (z) {
        var v = a2Vers(l, z.k, null);
        L.p09.push(poe({ tipo: 'p09', prod: '09-' + a2Cod(z.k + '|cad'), k: z.k, id: '', nome: z.nome || z.k, rot: z.nome || z.k, sub: 'área ' + a2Num(z.area, 2) + ' m²' + (z.de ? ' · ' + z.de : ''), sumiu: false, sig: l ? a2Sig('p09', v) : '' }));
      });
      return L;
    }
    function a2PedVivo() { return !!(a2Ped && window.SupOaes && window.SupOaes.pedido && window.SupOaes.pedido() === a2Ped); }
    function a2Vai(x, L) { return a2PedVivo() && a2Ped.n === L.n && a2Ped.prod === x.prod ? a2Ped.msg || 'montando…' : ''; }
    function a2Perfil() { return !!(api.medSupPdfPode && api.medSupPdfPode() && anxPode()); }
    function a2Entregue(n) { var ent = pacEntregue(n); return !!((ent && !ent.gravando) || medEntregue(n)); }
    function a2Pode(n) { return a2Perfil() && !a2Entregue(n); }
    // (Neon, v429) por que não há "Montar o PDF ›": a medição entregue vale para todos; depois, o acesso
    function a2PorQue(n) { return a2Entregue(n) ? 'A ' + n + 'ª já foi entregue: os PDFs finais dela não mudam mais.' : 'Quem monta e guarda o PDF final é o engenheiro ou o Administrador (fora da aba só consulta).'; }
    function a2Quando(em) { var t = new Date(em); return isFinite(t.getTime()) ? String(t.getDate()).padStart(2, '0') + '/' + String(t.getMonth() + 1).padStart(2, '0') : ''; }
    var A2_SEL = { pronto: ['pronto', 'ok'], velho: ['velho', 'lar'], falta: ['falta', 'lar'], erro: ['não deu para ler', 'lar'], lendo: ['lendo…', 'cz'] };
    function a2Li(x, L, pode) {
      var d = x.reg && x.reg.dados, vai = a2Vai(x, L), sel = vai ? ['montando', 'az'] : A2_SEL[x.st], tp = d ? fimNum(d.total) : 0;
      var sit = vai ? vai : x.st === 'pronto' ? 'pronto · ' + tp + (tp === 1 ? ' página' : ' páginas') + ' · por ' + (x.reg.por || '—') + (a2Quando(x.reg.em) ? ' em ' + a2Quando(x.reg.em) : '')
        : x.st === 'velho' ? (x.sumiu ? 'velho: a inspeção não está mais no banco (tire em Nossa medição)' : 'velho: a OAE mudou depois do PDF; monte de novo')
        : x.st === 'falta' ? (x.sumiu ? 'falta · a inspeção não está mais no banco: tire em Nossa medição' : 'falta') : x.st === 'erro' ? 'não deu para ler do banco o PDF final' : 'lendo…';
      return '<li class="sup-anx-li sup-ra-li sup-a2-li" data-a2="' + esc(x.prod) + '"><span class="sup-anx-ic' + (x.st === 'pronto' && !vai ? ' ok' : x.st === 'falta' || x.st === 'velho' ? ' falta' : '') + '" aria-hidden="true"></span>' +
        '<span class="sup-anx-t"><b>' + esc(x.nome) + '</b>' + (x.sub ? '<small class="sup-cinza">' + esc(x.sub) + '</small>' : '') + '<small class="sup-anx-arq' + (x.st === 'velho' || x.st === 'erro' ? ' sup-falta' : '') + '">' + esc(sit) + '</small></span>' +
        '<span class="sup-sel ' + sel[1] + '">' + esc(sel[0]) + '</span>' +
        (pode && !x.sumiu ? '<span class="sup-ra-bts"><button type="button" class="btn small" data-s="a2-monta" data-p="' + esc(x.prod) + '"' + (a2PedVivo() ? ' disabled' : '') + '>Montar o PDF ›</button></span>' : '') + '</li>';
    }
    function a2Html(rf) {
      var L = a2Linhas(rf.n);
      if (!L.oa) return '<p class="sup-nota sup-a2-nada">Nenhuma OAE na ' + rf.n + 'ª (escolha em Nossa medição). <button type="button" class="btn small" data-s="pg" data-v="medsup">Nossa medição ›</button></p>';
      var pode = a2Pode(rf.n), x14 = EXTS.filter(function (x) { return x[0] === '14A'; })[0], x09 = EXTS.filter(function (x) { return x[0] === '09'; })[0];
      var sec = function (id, tit, l, vazio) {
        var pr = l.filter(function (x) { return x.st === 'pronto'; }).length;
        return '<section class="sup-anx-g sup-a2" aria-labelledby="supA2' + id + '"><h4 class="sup-sub" id="supA2' + id + '">' + esc(tit) + (l.length ? ' <small class="sup-cinza">' + pr + ' de ' + l.length + ' com PDF final</small>' : '') + '</h4>' +
          (l.length ? '<ul class="sup-anx">' + l.map(function (x) { return a2Li(x, L, pode); }).join('') + '</ul>' : '<p class="sup-nota sup-cinza">' + esc(vazio) + '</p>') + '</section>';
      };
      return '<div class="sup-a2-g"><p class="sup-nota">P09 e P14A saem pelo site: "Montar o PDF ›" abre a OAE, monta o PDF e guarda o PDF final no Drive da medição (vale em qualquer aparelho). Se a OAE mudar depois, o PDF fica velho e precisa ser montado de novo.' + (pode ? '' : ' ' + a2PorQue(rf.n)) + '</p>' +
        (L.erro ? '<p class="sup-nota sup-falta" role="alert">Não deu para ler as OAEs (' + esc(L.erro) + '). <button type="button" class="btn small" data-s="a2-reler">Tentar de novo</button></p>' : '') +
        sec('p14', 'P14A · ' + x14[1], L.p14.concat(L.vol ? [L.vol] : []), 'Nenhuma inspeção escolhida na ' + rf.n + 'ª.') + sec('p09', 'P09 · ' + x09[1], L.p09, 'Nenhuma OAE escolhida na ' + rf.n + 'ª.') + '</div>';
    }
    // para o Pacote e o Painel: por produto, as linhas, quantas prontas e o que falta (pelo nome)
    function a2Est(n, estrito) {
      var L = a2Linhas(n, estrito), r = { tem: !!L.oa, lendo: L.lendo, erro: L.erro };
      [['09', L.p09], ['14A', L.p14.concat(L.vol ? [L.vol] : [])]].forEach(function (q) {
        var l = q[1], pr = l.filter(function (x) { return x.st === 'pronto'; });
        r[q[0]] = { l: l, n: l.length, prontos: pr.length, ok: l.length > 0 && pr.length === l.length, lendo: l.some(function (x) { return x.st === 'lendo'; }), erro: l.some(function (x) { return x.st === 'erro'; }) ? 'não deu para ler o banco' : L.erro,
          falta: l.filter(function (x) { return x.st !== 'pronto'; }).map(function (x) { return x.rot + (x.st === 'velho' ? ' (velho)' : x.st === 'lendo' ? ' (lendo)' : x.st === 'erro' ? ' (sem resposta do banco)' : ''); }) };
      });
      return r;
    }
    function a2Muda() { if (f && f.isConnected && (anxNaTela() || pg === 'painel')) desenha('manter'); }
    // "Montar o PDF ›": abre a OAE (inspeção, cadastro ou volume) na própria Supervisão, com o pedido; o PDF começa sozinho
    function a2Monta(prod) {
      var rf = relRef(); if (!rf) return;
      var L = a2Linhas(rf.n), x = L.todas.filter(function (z) { return z.prod === prod; })[0];
      if (!x) { api.toast('Esta linha não está mais na ' + rf.n + 'ª: a lista foi atualizada.', 6000); desenha('manter'); return; }
      if (!a2Pode(rf.n)) { api.toast(a2PorQue(rf.n), 7000); return; }
      if (a2PedVivo()) { api.toast('Espere terminar o PDF que está sendo montado.', 5000); return; }
      if (x.sumiu) return;
      if (!x.sig) { api.toast(L.erro ? 'Não deu para ler as OAEs: toque em "Tentar de novo".' : 'Lendo as OAEs… toque de novo em instantes.', 5000); a2Ler(); return; }
      var ped = { n: rf.n, prod: prod, tipo: x.tipo, k: x.k || '', id: x.id || '', sel: x.sel || null, sig: x.sig, nome: x.nome, data: x.data || '', rot: x.tipo === 'p09' ? 'P09 · ' + x.rot : 'P14A · ' + (x.tipo === 'vol' ? 'volume do mês' : x.rot), aoMudar: a2Muda };
      ped.entrega = function (res, msg) { return a2Envia(ped, res, msg); };
      a2Ped = ped;
      var alvo = x.tipo === 'vol' ? 'oaes-vol' : 'oae:' + x.k, se0 = anxSess();
      comOaes().then(function (SO) {
        if (a2Ped !== ped) return;
        // (Neon, v429) enquanto o arquivo das OAEs chegava, a pessoa fechou, saiu da página, trocou a medição ou quem entra: nada abre
        var r2 = relRef();
        if (!(f && f.isConnected && (pg === 'anx' || pg === 'rel') && anxSess() === se0 && r2 && r2.n === ped.n)) { a2Ped = null; return; }   // (Neon, 2ª) só de Relatórios e anexos (no Pacote, não abre por cima)
        if (!SO.pede) throw new Error('o site foi atualizado: recarregue a página');
        SO.pede(ped); ir(alvo);
        if (pg !== alvo) { SO.pede(null); a2Ped = null; }   // a troca de página foi recusada (mudanças não salvas): o pedido não fica para depois
      }).catch(function (e) { if (a2Ped === ped) a2Ped = null; api.toast('Não deu para abrir a página das OAEs (' + ((e && e.message) || 'erro') + ').', 7000); });
    }
    // o nome no Drive da medição: curto e com o produto (o .zip leva o nome do arquivo que o site salvou, dados.nome)
    function a2Curto(t) { return String(t || 'OAE').replace(/^\s*ponte sobre (o|a|os|as)\s+/i, '').trim().slice(0, 40) || 'OAE'; }
    function a2NomeDrive(ped) { return fimNome(ped.tipo === 'vol' ? 'P14A - volume do mês (' + ped.sel.length + ')' : ped.tipo === 'p14' ? 'P14A - ' + a2Curto(ped.nome) + (ped.data ? ' (' + dBr(ped.data).replace(/\//g, '-') + ')' : '') : 'P09 - ' + a2Curto(ped.nome), '.pdf'); }
    // o PDF pronto (depois da trava final da página da OAE) → Drive da medição do 393 → med_sup_pdf, com p_antes
    function a2Envia(ped, res, msg) {
      var se = anxSess(), n = ped.n, rf = relRef(), so = ' O PDF ficou só baixado neste aparelho.';
      var para = function (t) { var e = new Error(t + so); e.a2 = true; throw e; };
      if (!rf || rf.n !== n) para('A medição escolhida mudou (agora a ' + (rf ? rf.n + 'ª' : '—') + '): nada foi gravado na ' + n + 'ª.');
      if (!api.medSupPdfPode || !api.medSupPdfPode() || !anxPode() || !api.medSupPdfGravar) para('Seu acesso não grava o PDF final (só o Administrador e o engenheiro, fora da aba só consulta).');
      var ent = pacEntregue(n); if ((ent && !ent.gravando) || medEntregue(n)) para('A ' + n + 'ª já foi entregue.');
      if (!res || !res.blob || !res.blob.size) para('O PDF saiu vazio.');
      var semI = ped.tipo === 'vol' ? !Array.isArray(res.vers) || res.vers.some(function (v) { return v.vI == null; }) : ped.tipo === 'p14' && (!res.vers || res.vers.vI == null);
      if (semI || a2Sig(ped.tipo, res.vers) !== ped.sig) para('A OAE mudou depois de você tocar em "Montar o PDF ›": volte a Relatórios e anexos e monte de novo.');
      var vivo = function () { return anxSess() === se; }, nome = fimNome(res.nome, '.pdf'), pags = fimNum(res.paginas), antes = null, subiu = false;
      // (Neon, 2ª) o arquivo que já chegou ao Drive e não foi registrado fica na pasta sem valer (o site não apaga arquivo do Drive): o aviso diz isso
      var naoVale = ' O arquivo que já tinha ido ao Drive da medição fica lá sem valer: não foi registrado e não entra no pacote.';
      var confere = function (quando) {
        return a2Frescos(n).then(null, function (e) {
          if (!vivo()) throw new Error('a pessoa entrando mudou');
          para('Não deu para conferir no banco agora: ' + ((e && e.message) || 'sem resposta') + '.');   // (Neon, v429) sem a leitura de agora, nada é gravado
        }).then(function () {
          if (!vivo()) throw new Error('a pessoa entrando mudou');
          if (a2Entregue(n)) para('A ' + n + 'ª foi entregue ' + quando + '.');
          var L = a2Linhas(n, true), x = L.todas.filter(function (z) { return z.prod === ped.prod; })[0], o = fimBco[n];
          if (!x) para('Esta linha saiu da ' + n + 'ª em Nossa medição ' + quando + '.');
          if (ped.tipo === 'vol' && (x.sel || []).join(',') !== ped.sel.join(',')) para('As inspeções do volume mudaram em Nossa medição ' + quando + ': volte a Relatórios e anexos e monte de novo.');   // (Neon, v429)
          if (L.erro || !x.sig) para('Não deu para conferir a OAE no banco agora.');
          if (x.sig !== ped.sig) para('A OAE mudou ' + quando + ': volte a Relatórios e anexos e monte de novo.');
          if (!o || o.estado !== 'ok') para('Não deu para ler o banco agora (' + ((o && o.erro) || 'sem resposta') + ').');
          return o;
        });
      };
      msg('Conferindo a OAE no banco…');
      return confere('durante a montagem').then(function (o) {
        var rA = o.l.filter(function (r) { return r.prod === ped.prod; })[0]; antes = rA && rA.dados ? rA.dados.drive : null;
        msg('Enviando ao Drive da medição…');
        return fimArq('fim-' + ped.prod, res.blob, a2NomeDrive(ped), 'PDF', rf, se, function (t) { msg('Enviando ao Drive da medição · ' + t); }, vivo);
      }).then(function (did) {
        msg('Conferindo a OAE no banco…');
        subiu = true;
        return confere('enquanto o PDF ia para o Drive').then(function () { return did; });
      }).then(function (did) {
        var dados = { nome: nome, drive: did, tam: res.blob.size, total: pags, miolo: pags, anexo: 0, fps: '', dfp: ped.sig, marcas: [], word: null,
          oae: ped.tipo === 'vol' ? { vol: ped.sel.map(function (q) { var p2 = q.split('|'); return { k: p2[0], id: p2[1] }; }) } : { k: ped.k, id: ped.id || null } };
        msg('Gravando o PDF final da ' + n + 'ª…');
        return api.medSupPdfGravar(n, ped.prod, dados, antes);
      }).then(function () {
        if (vivo()) fimBancoLer(n, true);
        return 'PDF final da ' + n + 'ª: pronto';
      }, function (e) {
        if (e && e.a2) { if (subiu) e.message += naoVale; throw e; }
        throw new Error((subiu ? 'Não foi registrado no banco: ' : 'Não foi para o Drive da medição: ') + fimErrTxt(e) + '.' + so + (subiu ? naoVale : ''));
      });
    }
    // os eventos do mês de um contrato (aditivo, suspensão, reinício, CAT…): sup_mes.dados.eventos da linha do contrato; entram na Prévia como "conferir"
    var EVT_TIPOS = ['Aditivo', 'Suspensão', 'Reinício', 'CAT', 'Outro'], evtVai = false;
    function evtDe(cid, iso) { var r = mesRow(cid, iso), l = r && r.dados && r.dados.eventos; return Array.isArray(l) ? l : []; }
    function evtHtml(cid, r) {
      var l = evtDe(cid, mesSel), ed = api.pode() && mesLido();   // (Neon, 6ª) sem depender do mês começado
      return '<h4 class="sup-sub">Eventos do mês</h4><p class="sup-nota">Aditivo, suspensão, reinício, CAT: registre uma vez; ele aparece nos relatórios do contrato para entrar no texto, e o PDF (se houver) vai junto no pacote.</p>' +
        (l.length ? '<ul class="sup-plist">' + l.map(function (x, i) { return '<li><b>' + esc(x.tipo) + '</b> · ' + esc(x.txt) + ' <small class="sup-cinza">' + esc(x.por || '') + '</small>' + (ed ? ' <button type="button" class="btn small" data-s="evt-tira" data-cid="' + esc(cid) + '" data-i="' + i + '"' + (evtVai ? ' disabled' : '') + '>Tirar</button>' : '') + '</li>'; }).join('') + '</ul>' : '<p class="sup-nota sup-cinza">Nenhum evento registrado em ' + esc(mesNome(mesSel)) + '.</p>') +
        (function () { var s9 = ctX('ct-393'), rr = relRef(), a9 = rr && anxPode() && s9 ? anxLer(s9, rr.n) : null, fs9 = a9 && a9.estado === 'ok' ? anxDaSup('evt-' + cid, a9.l) : null;
          if (fs9 && fs9.aviso) return '<p class="sup-nota sup-falta">' + esc(fs9.aviso) + '</p>';   // (Neon, 7ª)
          return fs9 && fs9.length ? '<p class="sup-nota">PDF no Drive da ' + rr.n + 'ª: ' + esc(fs9.map(function (x) { return anxNomeVer(x.nome); }).join('; ')) + ' (vai no pacote).</p>' : ''; })() +
        (anxEnv ? '<p class="sup-nota" id="supAnxEnv" role="status">' + esc(anxEnv) + '</p>' : '') +
        (ed ? '<div class="sup-evt-f"><select data-evt="tipo" aria-label="Tipo do evento">' + EVT_TIPOS.map(function (t) { return '<option>' + t + '</option>'; }).join('') + '</select><input type="text" data-evt="txt" placeholder="ex.: 3º TA, prazo até 30/06/2027" aria-label="O que foi"><button type="button" class="btn" data-s="evt-poe" data-cid="' + esc(cid) + '"' + (evtVai ? ' disabled' : '') + '>Registrar</button>' +
          (anxPode() ? '<label class="btn small sup-anx-up' + (anxEnv ? ' sup-anx-off' : '') + '" title="todos os PDFs dos eventos do mês juntos: um envio novo troca o anterior">Anexar os PDFs<input type="file" multiple accept="application/pdf,.pdf" data-evt-pdf="' + esc(cid) + '"' + (anxEnv ? ' disabled' : '') + '></label>' : '') + '</div>' : '');
    }
    function evtGrava(cid, mudar) {
      if (evtVai || !api.pode() || !mesLido()) return;
      var iso = mesSel, row = mesRow(cid, iso);   // (Neon, 6ª) sem a linha do mês, cria (só com os eventos: o mês não conta como começado)
      var d = JSON.parse(JSON.stringify((row && row.dados) || {})); d.eventos = Array.isArray(d.eventos) ? d.eventos : [];
      if (mudar(d.eventos) === false) return;
      evtVai = true; desenha('manter');
      var v0e = row ? row.versao : 0;
      mesGravarH(cid, iso, d, v0e).then(function (r) { if (mesRows) mesRows[cid + '|' + iso] = { contrato: cid, mes: iso, dados: d, versao: (r && r.versao) || v0e + 1, por: api.nome(), em: new Date().toISOString() }; relRes = {}; },
        function (e) { api.toast('Não deu para gravar o evento: ' + erroTxt(e) + '.', 6000); mesCarrega(true); })
        .then(function () { evtVai = false; if (f && f.isConnected) desenha('manter'); });
    }
    var anxAberto = {}, anxTodos = false;
    function relAnxHtml(rf, prods) {
      var cel = anxCel(), prontos = 0, h = '', G = relFaltas(rf.iso, rf), it = [];
      G.forEach(function (g) { it = it.concat(g[1]); });
      prods.forEach(function (p) {
        var L = anxLinhaPdf(rf, p, cel); if (L.pronto) prontos++;
        var pd = relPend(p.id, rf), ne = pd.falta.length, na = pd.conferir.length;
        var dados = pd.erro ? '<span class="sup-sel lar" title="' + esc(pd.erro) + '">não deu para montar</span>' : pd.lendo && !ne ? '<span class="sup-cinza">lendo…</span>' : ne ? '<span class="sup-sel lar">' + ne + (ne === 1 ? ' falta' : ' faltam') + '</span>' : na ? '<span class="sup-sel az">' + na + ' conferir</span>' : '<span class="sup-sel ok">pronto</span>';
        var eF = anxPdf[p.id + '|' + rf.n], mk = eF && eF.fim && eF.fim.marcas;
        if (mk && mk.length) dados += ' · <span class="sup-sel lar">PDF com ' + mk.length + (mk.length === 1 ? ' marca' : ' marcas') + ' (pág. ' + esc(mk.map(function (x) { return x.pg; }).join(', ')) + ')</span>';
        var anx = !p.n ? (p.err ? '<span class="sup-cinza">' + esc(/^lendo/.test(p.err) ? 'lendo…' : 'não deu para montar a lista') + '</span>' : '<span class="sup-cinza">nenhum</span>') : p.lendo ? '<span class="sup-cinza">lendo…</span>' : p.erros ? '<span class="sup-sel lar">' + p.erros + ' não deu para conferir</span>' + (p.falt ? ' <span class="sup-sel lar">' + p.falt + (p.falt === 1 ? ' falta' : ' faltam') + '</span>' : '') : '<span class="sup-sel ' + (p.falt ? 'lar' : 'ok') + '">' + (p.n - p.falt) + ' de ' + p.n + '</span>';   // v396 (C3, C19)
        var st = L.st, det = L.det, acoes = L.acoes;
        var ab = !!anxAberto[p.id], tem = p.lin && p.lin.indexOf('<li') >= 0;
        h += '<li class="sup-anx-li sup-ra-li' + (ab ? ' on' : '') + '">' + st + '<span class="sup-anx-t"><b>P' + esc(p.x[0]) + ' · ' + esc(p.x[1]) + '</b>' +
          '<span class="sup-ra-pills">dados ' + dados + ' · anexos ' + anx + '</span>' + det + '</span>' +
          '<span class="sup-ra-bts"><button type="button" class="btn small" data-s="pg" data-v="rel:' + esc(p.id) + '">Prévia</button>' +
          (tem || p.err ? '<button type="button" class="btn small" data-s="anx-abre" data-p="' + esc(p.id) + '" aria-expanded="' + !!ab + '">' + (ab ? 'Fechar' : 'Anexos') + '</button>' : '') + acoes + '</span></li>' +
          (ab && (tem || p.lin) ? '<li class="sup-ra-anx"><ul class="sup-anx">' + (tem ? p.lin : '<li class="sup-anx-li">' + p.lin + '</li>') + '</ul></li>' : '');
      });
      var foraV = EXTS.filter(function (x) { return !EXT_SITE[x[0]]; }).map(function (x) {   // v429 (A2): P09 e P14A têm as seções das OAEs
        var ap = extAplica(x[0], rf.iso, rf.n), s93 = ctX('ct-393'), a = anxPode() && s93 ? anxLer(s93, rf.n) : null, fs = a && a.estado === 'ok' ? anxDaSup('ext-' + x[0], a.l) : null;
        var sel = ap === false ? ['não se aplica', 'cz'] : ap == null ? ['decidir', 'az'] : fs && fs.length && !fs.aviso ? ['PDF enviado', 'ok'] : a && a.estado === 'lendo' ? ['procurando', 'cz'] : ['falta o PDF', 'lar'];
        return '<li class="sup-anx-li sup-ra-li"><span class="sup-anx-ic' + (sel[1] === 'ok' ? ' ok' : sel[1] === 'lar' ? ' falta' : '') + '"></span><span class="sup-anx-t"><b>P' + esc(x[0]) + ' · ' + esc(x[1]) + '</b><small class="sup-cinza">feito fora do site: entra no pacote como PDF pronto</small></span><span class="sup-sel ' + sel[1] + '">' + esc(sel[0]) + '</span><span class="sup-ra-bts"><button type="button" class="btn small" data-s="pg" data-v="pacote">Pacote ›</button></span></li>';
      }).join('');
      var fora = rels4(rf.n).filter(function (x) { return false && !relZero(x[3] || x[0]); }).map(function (x) { return '<li class="sup-anx-li sup-ra-li"><span class="sup-anx-ic"></span><span class="sup-anx-t"><b>P' + esc(x[0]) + ' · ' + esc(x[1]) + '</b><small class="sup-anx-arq sup-cinza">ainda não sai pelo site</small></span></li>'; }).join('');
      return '<section class="sup-anx-g sup-anx-pdf">' + p14Linha(rf.n) +
        (cel ? '<p class="sup-nota">Juntar os PDFs só no computador: os anexos chegam a centenas de páginas.</p>' :
          '<p class="sup-nota">1) "Baixar o Word": o site conta as páginas de cada anexo e entrega o Word com essas páginas reservadas (a numeração, o índice e o termo de encerramento já saem certos). 2) Abra no Word, confira, salve em PDF e envie: o site põe cada página de anexo no lugar dela e devolve o PDF final.</p>') +
        '<p class="sup-ra-topo"><button type="button" class="btn small" data-s="anx-todos" aria-pressed="' + anxTodos + '">' + (anxTodos ? 'Fechar todos os anexos' : 'Ver todos os anexos') + '</button></p>' +
        (anxOcupa ? '<p class="sup-nota" id="supAnxPdfProg" role="status">' + esc(anxOcupa) + '</p>' : '') +
        fimBancoAviso(rf.n) + '<ul class="sup-anx">' + h + fora + foraV + '</ul>' + (prontos && !cel ? '<p><button type="button" class="btn primary" data-s="anx-zip"' + (anxOcupa ? ' disabled' : '') + '>Baixar o .zip da ' + rf.n + 'ª (' + prontos + (prontos === 1 ? ' relatório' : ' relatórios') + ')</button></p>' : '') + '</section>';
    }
    function anxTenta() {
      Object.keys(pvErr).forEach(function (k) { if (pvErr[k]) { pvErr[k] = ''; delete pvDados[k]; } });
      icmMesErr = {}; if (mesErr) mesCarrega(true);   // v447 (Neon)
      anxDocs = {};   // (Sol, 3ª rodada) lê tudo de novo: serve também para um arquivo posto direto no Drive
      // (Sol, 15ª rodada) e os dados dos relatórios também (ICM, meses, medições), sem esperar: a tela redesenha quando chegarem
      var rf = relRef(); if (rf) dadosFrescos(rf.iso).then(null, function () { }).then(function () { desenha('manter'); });
      desenha('manter');
    }
    function anxB64(blob) { return new Promise(function (ok, no) { var r = new FileReader(); r.onload = function () { var t = String(r.result); ok(t.slice(t.indexOf(',') + 1)); }; r.onerror = function () { no(r.error); }; r.readAsDataURL(blob); }); }
    var ANX_FATAL = /^(so_engenheiro|faltam_dados|codigo_invalido|sem_permissao|envio_vencido|parte_invalida|contrato_invalido|pasta_invalida)$/;
    function anxPost(corpo, ms, vez) {
      vez = vez || 0;
      return api.docs.post(corpo, ms).then(function (r) { if (!r || !r.ok) { var e = new Error((r && r.erro) || 'erro'); e.fatal = ANX_FATAL.test(e.message); throw e; } return r; })
        .catch(function (e) { if (e.fatal || vez >= 2) throw e; return new Promise(function (ok) { setTimeout(ok, vez ? 6000 : 2000); }).then(function () { return anxPost(corpo, ms, vez + 1); }); });
    }
    function anxAviso(t) { anxEnv = t; var e = document.getElementById('supAnxEnv'); if (e) e.textContent = t; else if (anxNaTela() || ((pg === 'textos' || pg.indexOf('mes:') === 0) && !mesR && !sujo)) desenha('manter'); }
    function anxLote() { var d = new Date(), z = function (v) { return (v < 10 ? '0' : '') + v; }; return d.getFullYear() + z(d.getMonth() + 1) + z(d.getDate()) + z(d.getHours()) + z(d.getMinutes()) + z(d.getSeconds()); }
    // cada envio é um lote novo (nome com o lote na frente, então nunca cai no "já existe" de outro anexo ou de um envio antigo); o lote
    // mais novo vale. Conta como enviado só o que o Drive confirmou até o fim; se parar, diz quantos foram e manda escolher de novo
    // v373 (F5): opc.soPacote = arquivo só do pacote (certidão), que não está em relatório: não derruba os PDFs finais
    function anxEnviar(key, nomeSl, files, opc) {
      var rf = relRef(), s93 = ctX('ct-393'), se = anxSess(), nao = Promise.resolve(false); if (!rf || !s93 || anxEnv) return nao;   // v445: devolve true quando o Drive confirmou tudo
      if (opc && opc.n && opc.n !== rf.n) { api.toast('A medição escolhida mudou (agora a ' + rf.n + 'ª): o envio da ' + opc.n + 'ª foi cancelado.', 7000); return nao; }   // (Sol, 21ª) o destino do clique
      if (anxOcupa) { api.toast('Espere terminar o PDF final que está sendo montado.', 4000); return nao; }
      var l = [].slice.call(files || []).filter(function (x) { return (/\.pdf$/i.test(x.name) || x.type === 'application/pdf') && x.size > 0; });
      if (!l.length) { api.toast('Escolha arquivos PDF (não vazios).', 4000); return nao; }
      var i = 0, feitos = 0, lote = anxLote(), uid = anxGid().slice(0, 8), av = function (t) { if (anxSess() === se) anxAviso(t); };
      function um() {
        if (i >= l.length) return Promise.resolve();
        if (anxSess() !== se) return Promise.reject(new Error('a pessoa entrando mudou'));
        var fl = l[i++];
        av('Enviando ' + nomeSl + ': ' + fl.name + ' (' + i + ' de ' + l.length + ')…');
        return anxPost({ acao: 'docs_enviar_inicio', contrato: s93.id, pasta: api.docs.pasta(s93), n: rf.n, ref: rf.ref, assunto: ANX_PASTA, nome: lote + ' ' + key + ' U' + uid + ' P' + i + ' - ' + fl.name, tamanho: fl.size,
          mime: 'application/pdf', descricao: 'ANEXO ' + key + ' LOTE ' + lote + ' N' + l.length + ' P' + i + ' U' + uid + ' · ' + nomeSl + ' · ' + rf.n + 'ª medição da supervisão (' + mesNome(rf.iso, true) + ')' }, 120000).then(function (r) {
          if (r.ja) { feitos++; return; }
          var desde = 0, fimOk = false;
          function parte() {
            if (fimOk) return Promise.resolve();
            if (desde >= fl.size) return Promise.reject(new Error('o Drive não confirmou o fim do arquivo'));
            if (anxSess() !== se) return Promise.reject(new Error('a pessoa entrando mudou'));
            var fim = Math.min(fl.size, desde + ANX_PARTE);
            return anxB64(fl.slice(desde, fim)).then(function (b) { return anxPost({ acao: 'docs_enviar_parte', up: r.up, desde: desde, total: fl.size, dados: b }, 300000); }).then(function (r2) {
              desde = fim; av('Enviando ' + nomeSl + ': ' + fl.name + ' · ' + anxTam(desde) + ' de ' + anxTam(fl.size));
              if (r2.fim && r2.id) fimOk = true; return parte();
            });
          }
          return parte().then(function () { feitos++; });
        }).then(um);
      }
      return um().then(function () { if (anxSess() === se) api.toast(nomeSl + ': ' + feitos + (feitos === 1 ? ' arquivo enviado' : ' arquivos enviados') + ' ao Drive.', 5000); },
        function (e) { if (anxSess() === se) api.toast('O envio parou (' + ((e && e.message) || 'erro') + '): ' + feitos + ' de ' + l.length + ' foram. Escolha os arquivos de novo para mandar tudo.', 9000); })
        .then(function () {
          if (anxSess() !== se) return;   // (Sol, 4ª rodada) outra pessoa entrou: nada deste envio aparece nem mexe no estado dela
          anxEnv = null; if (feitos) ftTroca(rf.n, function (r) { return r.key === key; });   // v441
          delete anxDocs[s93.id + '|' + rf.n];
          // v372 (Neon): um anexo trocado deixa velhos o Word e o PDF final desta medição (não vão mais para o .zip)
          // (Sol, 2ª rodada) todas as medições: um anexo fixo (a ART, por exemplo) vale também nos meses seguintes
          // v375 (Neon, melhoria 3): só os relatórios que usam este anexo; nas outras medições, só se for um anexo fixo (que se repete)
          if (feitos && !(opc && opc.soPacote)) {
            var tipoK = String(key).replace(/-\d{3}(-.*)?$/, ''), usa = {}, alvoK = ANX_COMUM[tipoK] ? null : /-\d{3}-(.+)$/.exec(String(key));   // v445 (Neon): o anexo de um relatório só diz na chave qual é; não depende de os outros estarem lidos
            Object.keys(anxPdf).forEach(function (k) {
              if (!(anxPdf[k].fim || anxPdf[k].word)) return;
              var id = k.split('|')[0], nK = Number(k.split('|')[1]), vale = true;
              if (nK === rf.n && alvoK) vale = id === alvoK[1];
              else if (nK === rf.n) { try { if (!(id in usa)) { var dU = anxDoRel(id, rf); usa[id] = dU.erro ? true : dU.sits.some(function (sx) { return sx.key === key; }); } vale = usa[id]; } catch (e) { vale = true; } }
              else vale = !!(ANX_REPETE[tipoK] && nK > rf.n);
              if (vale) { var fimA = anxPdf[k].fim; anxPdf[k] = { fase: 'erro', erro: 'um anexo deste relatório (' + nomeSl + ') foi enviado ou trocado depois: baixe o Word de novo e refaça o PDF' }; guardaApagaPdf(k); fimTira(k, fimA); }
            });
          }
          if (anxNaTela() || ((pg === 'textos' || pg.indexOf('mes:') === 0) && !mesR && !sujo)) desenha('manter'); else semSolta();   // (Neon, 6ª) o PDF do evento aparece depois do envio
          return feitos === l.length;
        });
    }
    // ---------------- v372: o PDF final de cada relatório (etapa 10, parte 2; prancha Sup 20). O navegador não desenha um .docx, então:
    // 1) o site conta as páginas de cada anexo (baixa do Drive) e entrega o Word com essas páginas reservadas, cada uma com um link escondido;
    // 2) a pessoa salva esse Word em PDF no Word ("Salvar como PDF") e envia aqui; 3) o site desenha as páginas dos anexos nos lugares
    // reservados (sup-pdf.js, pdf-lib) e entrega o PDF final. A numeração, o índice e o termo saem do Word já certos. Só no computador.
    // (Sol, 10ª rodada) o último Word baixado nesta aba, por relatório e medição: fica mesmo quando um envio apaga os PDFs prontos
    var pdfP = null;   // (Sol, 16ª rodada) o PDF tem a promessa dele; spP é só da planilha
    var fimBco = {}, fimTirar = {}, anxRestP = null;   // v421 (C5): o que o banco disse dos PDFs finais, por medição; (revisão) os registros a tirar de novo e a leitura do guardado no aparelho
    var anxRelendo = false, anxPdf = {}, anxUltW = {}, anxOcupa = '', anxCache = {}, anxCacheTam = 0, anxPgs = {}, spP = null;
    var ANX_ZIP = { '01': '01 - PRODUTO 01 - Coordenação-Geral', '02': '02 - PRODUTO 02 - Acompanhamento Técnico e Controle de Obras',
      '05A': '03 - PRODUTO 05A - Supervisão da Execução das Obras e Serviços de Conservação', '05B': '03 - PRODUTO 05B - Supervisão da Execução das Obras e Serviços de Conservação',
      '06': '04 - PRODUTO 06 - Supervisão da Execução dos Programas de Sinalização e Segurança', '07': '05 - PRODUTO 7 - Supervisão e Apoio à Fiscalização de Obras e Serviços de Reabilitação de OAE',
      '08A': '06 - PRODUTO 08A - Levantamento do Índice de Condição da Manutenção - ICM', '08B': '06 - PRODUTO 08B - Levantamento do Índice de Condição da Manutenção - ICMNP',
      '13': '09 - PRODUTO 13 - Realização de Levantamentos e Ensaios Adicionais', '15E': '11 - PRODUTO 15E - Elaboração de Projetos Básico e Executivo de Pontos Críticos eou Pontos Localizados',   // v443: as pastas da 47ª
      '17B': '13 - PRODUTO 17B - Levantamentos Topográficos', '17C': '13 - PRODUTO 17C - Levantamentos Topográficos em ponto Localizado_Crítico_OAE_OAC_Geotécnico_Contenção',   // v444: as pastas da 48ª à 51ª
      '17D': '13 - PRODUTO 17D - Estudos Geológicos e Geotécnicos', '17E': '13 - PRODUTO 17E - Estudos Geológicos e Geotécnicos em Ponto Localizado_Crítico_OAE_Obra Geotécnica_Contenção',
      '14C': '10 - PRODUTO 14C - Supervisão e Apoio à Fiscalização de Obras de Contenções', '14D': '10 - PRODUTO 14D - Supervisão e Apoio à Fiscalização de Obras Geotécnicas',
      '14E': '10 - PRODUTO 14E - Supervisão e Apoio à Fiscalização de Obras de Pontos Críticos eou Pontos Localizados' };
    function anxCel() { try { return window.matchMedia(CORTE_CEL).matches; } catch (e) { return false; } }   // v402 (C15): o mesmo corte do CSS (antes 899 px aqui, 700 e 720 no CSS)
    function comPdf() {
      if (window.SupPdf && window.PDFLib) return Promise.resolve(window.SupPdf);
      if (pdfP) return pdfP;
      var um = function (src) { return new Promise(function (ok, no) { var sc = document.createElement('script'); sc.src = src; sc.onload = ok; sc.onerror = function () { sc.remove(); no(new Error('sem sinal para carregar o montador de PDF')); }; document.head.appendChild(sc); }); };
      pdfP = (window.PDFLib ? Promise.resolve() : um('lib/pdf-lib.min.js')).then(function () { return window.SupPdf ? 1 : um('sup-pdf.js'); })
        .then(function () { if (!window.SupPdf || !window.PDFLib) throw new Error('montador de PDF incompleto'); return window.SupPdf; }).catch(function (e) { pdfP = null; throw e; });
      return pdfP;
    }
    // v375 (Neon e Sol, melhoria 2): o texto do PDF que o Word salvou, para achar marca "[A preencher no Word: …]" ou "a preencher" antes
    // de o PDF ir para o pacote; o leitor (pdf.js) vem da CDN só nessa hora, como o jsPDF do mapa
    var pdfjsP = null, PDFJS = ['https://cdn.jsdelivr.net/npm/pdfjs-dist@3.11.174/build/', 'https://unpkg.com/pdfjs-dist@3.11.174/build/'];
    function comPdfJs() {
      if (window.pdfjsLib && window.pdfjsLib.GlobalWorkerOptions.workerSrc) return Promise.resolve(window.pdfjsLib);
      if (pdfjsP) return pdfjsP;
      var um = function (src) { return new Promise(function (ok, no) { var sc = document.createElement('script'); sc.src = src; sc.onload = ok; sc.onerror = function () { sc.remove(); no(new Error('sem sinal para carregar o leitor de PDF')); }; document.head.appendChild(sc); }); };
      var base = PDFJS[0];
      pdfjsP = (window.pdfjsLib ? Promise.resolve() : um(PDFJS[0] + 'pdf.min.js').catch(function () { base = PDFJS[1]; return um(PDFJS[1] + 'pdf.min.js'); })).then(function () {
        var L = window.pdfjsLib; if (!L) throw new Error('leitor de PDF incompleto');
        var wk = function (b) { return fetch(b + 'pdf.worker.min.js').then(function (r) { if (!r.ok) throw new Error('leitor de PDF incompleto'); return r.text(); }); };
        return wk(base).catch(function () { return wk(base === PDFJS[0] ? PDFJS[1] : PDFJS[0]); })   // (Neon, fase A) o worker também tenta a outra CDN
          .then(function (t) { L.GlobalWorkerOptions.workerSrc = URL.createObjectURL(new Blob([t], { type: 'text/javascript' })); return L; });
      }).catch(function (e) { pdfjsP = null; throw e; });
      return pdfjsP;
    }
    // as marcas que sobraram no PDF: [{ pg, txt }] (página do PDF salvo pelo Word, antes dos anexos)
    function marcasDoPdf(bytes, ate) {
      return comPdfJs().then(function (L) { return L.getDocument({ data: bytes.slice(0) }).promise; }).then(function (doc) {
        var achou = [], i = 0, fimP = ate ? Math.min(ate, doc.numPages) : doc.numPages;
        var uma = function () {
          i++; if (i > fimP) { try { doc.destroy(); } catch (e) { } return achou; }
          return doc.getPage(i).then(function (pg) { return pg.getTextContent(); }).then(function (tc) {
            var t = tc.items.map(function (x) { return x.str; }).join(' ').replace(/\s+/g, ' ');
            var m = t.match(/\[\s*A preencher no Word[^\]]{0,140}\]?/i) || t.match(/\ba preencher\b.{0,60}/i);
            if (m) achou.push({ pg: i, txt: m[0].slice(0, 160) });
            return uma();
          });
        };
        return uma();
      });
    }
    // a impressão digital de um anexo (tipo, contrato e produto, arquivos e tamanhos), no link de cada página reservada
    function anxFp(st) { var t = st.key + '|' + st.arqs.map(function (f) { return f.id + ':' + f.tamanho + ':' + (f.modificado || ''); }).join(','), h = 0x811c9dc5; for (var i = 0; i < t.length; i++) { h ^= t.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; } return ('0000000' + h.toString(16)).slice(-8); }
    function anxProg(t) { anxOcupa = t; var e = document.getElementById('supAnxPdfProg'); if (e) e.textContent = t; else if (anxNaTela()) desenha('manter'); else if (!t) semSolta(); }
    // os anexos de um relatório, com a situação de cada um (a mesma lista da página)
    function anxDoRel(id, rf) {
      var bs = relBlocos(id, rf.iso);
      var tr = relTrava(id, bs);   // v447 (Neon): leitura que falhou também: sem ela a lista de anexos sairia menor do que é
      if (tr.length) return tr.erro ? { erro: 'não deu para ler do banco: ' + tr.join('; ') + '. Toque em "Tentar de novo"' } : { erro: 'lendo os dados do relatório…', lendo: 1 };
      var cp = relCorpo(id, bs, rf), sls = (cp || []).filter(function (it) { return it && it.t === 'anexo'; });
      return { sls: sls, sits: sls.map(function (sl) { return anxSit(sl, rf, id); }) };
    }
    // um arquivo do Drive, aos pedaços pelo Apps Script; os já trazidos ficam na memória (até ~400 MB) para juntar sem baixar de novo
    function anxBaixa(dono, f, rotulo, se, semCache, quieto) {   // quieto (v441): não mexe na trava das outras operações (anxOcupa)
      var ck = f.id + '|' + f.tamanho + '|' + (f.modificado || '');
      if (anxCache[ck]) return Promise.resolve(anxCache[ck]);
      var partes = [], desde = 0, vazios = 0;
      function vai() {
        if (se != null && anxSess() !== se) return Promise.reject(new Error('a pessoa entrando mudou'));
        return anxPost({ acao: 'docs_baixar', contrato: dono.id, pasta: api.docs.pasta(dono), driveId: f.id, desde: desde }, 300000).then(function (r) {
          var u = r.dados ? docB64(r.dados) : new Uint8Array(0), tot = r.total == null || r.total === '' ? NaN : Number(r.total);
          if (!isFinite(tot) || tot <= 0) throw new Error('o Drive não disse o tamanho de ' + anxNomeVer(f.nome));
          // v372 (Sol): cada parte tem de começar onde a outra parou e o tamanho tem de ser o da lista
          if (r.desde != null && Number(r.desde) !== desde) throw new Error('o Drive mandou um pedaço fora de ordem de ' + anxNomeVer(f.nome));
          if (f.tamanho != null && tot !== Number(f.tamanho)) throw new Error(anxNomeVer(f.nome) + ' mudou no Drive (o tamanho não bate); tente de novo');
          if (f.modificado && r.modificado !== f.modificado) throw new Error(anxNomeVer(f.nome) + ' mudou no Drive enquanto era trazido; tente de novo');
          if (!u.length && desde < tot) { if (++vazios > 3) throw new Error('o Drive mandou ' + anxNomeVer(f.nome) + ' pela metade'); return new Promise(function (ok) { setTimeout(ok, 1500 * vazios); }).then(vai); }
          vazios = 0; partes.push(u); desde += u.length;
          if (!quieto && (se == null || anxSess() === se)) anxProg(rotulo + ': ' + anxNomeVer(f.nome) + ' · ' + anxTam(desde) + ' de ' + anxTam(tot));
          if (desde < tot) return vai();
          if (desde !== tot) throw new Error(anxNomeVer(f.nome) + ' não chegou inteiro');
          var b = new Uint8Array(tot), o = 0; partes.forEach(function (x) { b.set(x, o); o += x.length; });
          while (anxCacheTam + tot > 400 * 1048576 && Object.keys(anxCache).length) { var k0 = Object.keys(anxCache)[0]; anxCacheTam -= anxCache[k0].length; delete anxCache[k0]; }
          if (!semCache && tot <= 400 * 1048576 && (se == null || anxSess() === se)) { anxCache[ck] = b; anxCacheTam += tot; }
          return b;
        });
      }
      return vai();
    }
    function docB64(t) { var b = atob(t), u = new Uint8Array(b.length); for (var i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return u; }
    // ---------------- v441 (correção 5): fotos já entregues. Ao contar as páginas para o Word (ou no botão), as fotos dos registros fotográficos
    // são comparadas com as das três medições anteriores (sup-fotos.js, por semelhança). Só avisa: o motivo de manter fica no mês do 393
    // (sup_mes.dados.fotosRep[chave do anexo] = { fp, q, mot, por, em }) e vale enquanto o arquivo for o mesmo. Não impede o Word nem o PDF final.
    var FT_TIPO = { fotos: 1, 'fotos-sem': 1 }, FT_MESES = 3, ftSig = {}, ftRes = {}, ftMini = {}, ftAb = '', ftTodas = {}, ftMotAb = '', ftMotR = {}, ftVai = false, ftErr = '', ftMg = 0, ftP = null, ftSess = null;
    function ftZera() { ftSess = null; ftSig = {}; ftRes = {}; ftMini = {}; ftAb = ''; ftTodas = {}; ftMotAb = ''; ftMotR = {}; ftVai = false; ftErr = ''; ftMg++; }
    function comFotos() {
      if (window.SupFotos) return comPdf().then(function () { return window.SupFotos; });
      if (!ftP) ftP = comPdf().then(function () { return new Promise(function (ok, no) { var sc = document.createElement('script'); sc.src = 'sup-fotos.js'; sc.onload = function () { if (window.SupFotos) ok(window.SupFotos); else { sc.remove(); no(new Error('leitor de fotos incompleto')); } }; sc.onerror = function () { sc.remove(); no(new Error('sem sinal para carregar o leitor de fotos')); }; document.head.appendChild(sc); }); }).catch(function (e) { ftP = null; throw e; });
      return ftP;
    }
    function ftCk(f) { return f.id + '|' + f.tamanho + '|' + (f.modificado || ''); }
    // as impressões já tiradas ficam neste computador (como as páginas contadas): no mês seguinte só se baixa o que é novo
    function ftRestaura(se) {
      if (ftSess === se || !anxSessao) return Promise.resolve();
      return Promise.race([guardaOp('pgs', 'readonly', function (st) { return st.get(guardaId(se) + '|fotos'); }).then(function (v) { if (anxSessao === se) { ftSess = se; var m = v && v.fotos || {}; for (var k in m) if (!ftSig[k]) ftSig[k] = m[k]; } }).catch(function () { }), new Promise(function (ok) { setTimeout(ok, 4000); })]);
    }
    function ftGuarda(se) {
      if (!anxSessao || anxSessao !== se) return; var ks = Object.keys(ftSig), o = {}; ks.slice(-160).forEach(function (k) { o[k] = ftSig[k]; });
      guardaOp('pgs', 'readwrite', function (st) { return st.put({ em: Date.now(), m: {}, fotos: o }, guardaId(se) + '|fotos'); }).catch(function () { });
    }
    function ftLe(SF, dono, f, rot, se) {
      var k = ftCk(f); if (ftSig[k]) return Promise.resolve(ftSig[k]);
      return anxBaixa(dono, f, rot, se).then(function (b) { return SF.ler(b); }).then(function (r) { if (anxSess() !== se) throw new Error('a pessoa entrando mudou'); ftSig[k] = r; ftGuarda(se); return r; });
    }
    function ftRef(rf, k) { var iso = mesSoma(rf.iso, -k); return { n: rf.n - k, iso: iso, ref: iso.slice(0, 7), fim: fimMes(iso) }; }
    function ftSlots(d) { var l = []; (d.sls || []).forEach(function (sl, i) { if (FT_TIPO[anxTipo(sl.nome)] && d.sits[i] && d.sits[i].ok) l.push({ sl: sl, st: d.sits[i] }); }); return l; }
    function ftEspera(fn, se) {   // a lista do Drive de um mês anterior (até 45 s)
      return new Promise(function (ok) { var t0 = Date.now(); (function vai() { if (anxSess() !== se) { ok(null); return; } var x = fn(); if (!x.lendo) { ok(x); return; } if (Date.now() - t0 > 45000) { ok({ erro: 1 }); return; } setTimeout(vai, 400); })(); });
    }
    function ftConfere(id, rf, d, se) {
      var l = ftSlots(d); if (!l.length) return Promise.resolve();
      return comFotos().then(function (SF) { return ftRestaura(se).then(function () { return ftConfereTodos(SF, l, id, rf, se); }); });   // (Neon) sem o leitor, nada é baixado e o erro aparece
    }
    function ftConfereTodos(SF, l, id, rf, se) {
      var c = Promise.resolve(), mesmo = function () { if (anxSess() !== se) throw new Error('a pessoa entrando mudou'); };   // (Neon, 2ª) trocou a pessoa: a fila para na hora
      l.forEach(function (z) {
        var r = { id: id, n: rf.n, key: z.st.key, fp: anxFp(z.st), sl: z.sl, tot: 0, pares: [], com: [], sem: [], erro: [], semLer: 0, folhas: 0 }, ag = [], ant = [], rot = 'Conferindo as fotos do CT ' + z.sl.ct;
        c = c.then(function () {
          mesmo(); return z.st.arqs.reduce(function (p, f) { return p.then(function () { return ftLe(SF, z.st.dono, f, rot, se); }).then(function (q) { r.semLer += q.semLer; r.folhas += q.folhas; q.fotos.forEach(function (x) { ag.push([x[0], x[1], x[2], f]); }); }); }, Promise.resolve());
        });
        for (var k = 1; k <= FT_MESES && rf.n - k >= 1; k++) (function (ra) {
          c = c.then(function () { mesmo(); anxProg(rot + ': procurando a ' + ra.n + 'ª…'); return ftEspera(function () { return anxSit(z.sl, ra, id); }, se); }).then(function (sa) {
            mesmo(); if (!sa || sa.erro || sa.incerto) { r.erro.push(ra.n); return; }
            if (!sa.ok) { r.sem.push(ra.n); return; }
            return sa.arqs.reduce(function (p, f) { return p.then(function () { return ftLe(SF, sa.dono, f, rot + ' com a ' + ra.n + 'ª', se); }).then(function (q) { q.fotos.forEach(function (x) { ant.push([x[0], x[1], x[2], f, ra.n, sa.dono]); }); }); }, Promise.resolve())
              .then(function () { r.com.push(ra.n); }, function (e) { if (anxSess() !== se) throw e; r.erro.push(ra.n); });
          });
        })(ftRef(rf, k));
        c = c.then(function () {
          r.tot = ag.length;
          SF.pares(ag, ant).forEach(function (q) { var a = ag[q.a], b = ant[q.b]; r.pares.push({ a: { p: a[0], o: a[1], f: a[3], dono: z.st.dono }, b: { p: b[0], o: b[1], f: b[3], n: b[4], dono: b[5] } }); });
          if (anxSess() === se) ftRes[id + '|' + rf.n + '|' + r.key] = r;
        }).catch(function (e) { if (anxSess() !== se) throw e; r.falhou = (e && e.message) || 'erro'; ftRes[id + '|' + rf.n + '|' + r.key] = r; });
      });
      return c;
    }
    function ftDe(id, rf, st) { var r = ftRes[id + '|' + rf.n + '|' + st.key]; return r && r.fp === anxFp(st) ? r : null; }
    function ftMot(r, iso) { var x = (((mesRow('ct-393', iso) || {}).dados || {}).fotosRep || {})[r.key]; return x && x.fp === r.fp && x.mot ? x : null; }
    function ftNs(l) { return l.map(function (n) { return n + 'ª'; }).join(', ').replace(/, ([^,]*)$/, ' e $1'); }
    function ftQt(n) { return n + (n === 1 ? ' foto já entregue' : ' fotos já entregues'); }
    function ftChip(id, rf, sl, st) {
      if (!FT_TIPO[anxTipo(sl.nome)] || !st.ok) return '';
      var r = ftDe(id, rf, st); if (!r) return '';
      if (r.falhou) return '<small class="sup-anx-arq sup-falta">Não deu para conferir as fotos (' + esc(r.falhou) + ').</small>';
      var nota = (r.erro.length ? ' Não deu para ler a ' + ftNs(r.erro) + '.' : '') + (r.semLer ? ' ' + r.semLer + (r.semLer === 1 ? ' imagem não pôde ser lida.' : ' imagens não puderam ser lidas.') : '') + (r.folhas > r.tot / 2 && r.folhas ? ' As páginas são folhas digitalizadas: a comparação é da folha inteira, não de cada foto.' : '');
      if (r.pares.length) { var m = ftMot(r, rf.iso); return '<small class="sup-anx-arq"><button type="button" class="sup-lnk ' + (m ? '' : 'sup-falta') + '" data-s="ft-abre" data-p="' + esc(id) + '">' + ftQt(r.pares.length) + ' ›</button>' + (m ? ' Mantidas: ' + esc(m.mot) + ' <span class="sup-cinza">(' + esc(m.por || '') + ', ' + esc(dBr(m.em)) + ')</span>' : '') + esc(nota) + '</small>'; }
      return '<small class="sup-anx-arq sup-cinza">' + (r.com.length ? r.tot + ' fotos comparadas com a ' + ftNs(r.com.slice().reverse()) + ': nenhuma repetida.' : 'Sem registro fotográfico das medições anteriores para comparar.') + esc(nota) + '</small>';
    }
    function ftTroca(n, bate) { Object.keys(ftRes).forEach(function (k) { if (ftRes[k].n === n && bate(ftRes[k])) delete ftRes[k]; }); }   // (Neon) anexo trocado: a conferência dele não vale mais
    function ftLimpa(id, rf) {
      var d = null, cur = relProdCur; try { d = anxDoRel(id, rf); } catch (e) { d = null; } relProdCur = cur;   // o relatório que está sendo montado continua o mesmo
      if (d && !d.erro) ftTroca(rf.n, function (r) { return r.id === id && !d.sits.some(function (st) { return st.key === r.key && (st.lendo || st.erro || st.incerto || st.ok && anxFp(st) === r.fp); }); });
    }
    function ftDoRel(id, rf) {
      ftLimpa(id, rf);
      return Object.keys(ftRes).map(function (k) { return ftRes[k]; }).filter(function (r) { return r.id === id && r.n === rf.n && r.pares.length; });
    }
    function ftPend(rf0, iso) {   // para "O que falta": só avisa
      var rf = { n: rf0.n, ref: rf0.ref, fim: rf0.fim, iso: rf0.iso || iso }, ids = {}; Object.keys(ftRes).forEach(function (k) { if (ftRes[k].n === rf.n) ids[ftRes[k].id] = 1; }); Object.keys(ids).forEach(function (id) { ftLimpa(id, rf); });   // (Neon, 2ª) trocado direto no Drive também sai
      return Object.keys(ftRes).map(function (k) { return ftRes[k]; }).filter(function (r) { return r.n === rf.n && r.pares.length && !ftMot(r, rf.iso); });
    }
    function ftJanela(rf) {
      if (!ftAb) return '';
      var l = ftDoRel(ftAb, rf); if (!l.length) { ftAb = ''; return ''; }
      var tot = l.reduce(function (a, r) { return a + r.pares.length; }, 0), ns = {}; l.forEach(function (r) { r.pares.forEach(function (q) { ns[q.b.n] = 1; }); });
      var im = function (x) { var u = ftMini[ftCk(x.f) + '|' + x.o]; return u ? '<img src="' + esc(u) + '" alt="">' : '<span class="sup-ft-x">' + (ftErr ? 'sem imagem' : 'abrindo…') + '</span>'; };
      return '<div class="sup-ft" role="dialog" aria-modal="true" aria-labelledby="supFtT"><div class="sup-ft-f" data-s="ft-fecha"></div><div class="sup-ft-c"><div class="sup-ft-h"><div><h4 id="supFtT">Fotos repetidas no P' + esc(ftAb) + ' da ' + rf.n + 'ª</h4><p>' + tot + (tot === 1 ? ' foto já foi entregue' : ' fotos já foram entregues') + ' na ' + ftNs(Object.keys(ns).map(Number).sort(function (a, b) { return a - b; })) + ': ' + l.map(function (r) { return r.pares.length + ' do CT ' + esc(r.sl.ct); }).join(', ').replace(/, ([^,]*)$/, ' e $1') + '.</p></div><button type="button" class="btn small" data-s="ft-fecha">Fechar</button></div>' +
        (ftErr ? '<p class="sup-nota sup-falta">Não deu para abrir algumas fotos (' + esc(ftErr) + ').</p>' : '') + '<div class="sup-ft-r">' + l.map(function (r) {
        var m = ftMot(r, rf.iso), mais = ftTodas[r.key], q = mais ? r.pares : r.pares.slice(0, 4), edita = api.pode() && !medEntregue(rf.n), pode = edita && !ftVai;
        return '<section><h5>CT ' + esc(r.sl.ct) + ' · ' + esc(r.sl.nome) + ' <small class="sup-cinza">' + r.pares.length + ' de ' + r.tot + ' fotos</small></h5><div class="sup-ft-g">' + q.map(function (z) {
          return '<div class="sup-ft-p"><figure>' + im(z.a) + '<figcaption><b>Agora</b>, p. ' + z.a.p + '</figcaption></figure><figure>' + im(z.b) + '<figcaption><b>Já entregue</b> na ' + z.b.n + 'ª, p. ' + z.b.p + '</figcaption></figure></div>';
        }).join('') + '</div>' + (r.pares.length > 4 && !mais ? '<p><button type="button" class="sup-lnk" data-s="ft-mais" data-k="' + esc(r.key) + '">Ver as outras ' + (r.pares.length - 4) + '</button></p>' : '') +
          (m ? '<p class="sup-nota">Mantidas por ' + esc(m.por || '') + ' em ' + esc(dBr(m.em)) + ': ' + esc(m.mot) + '</p>' : '') +
          (!edita ? '' : ftMotAb === r.key ? '<label class="sup-ms-lm">Por que manter as fotos? A frase fica no mês, com o seu nome.<textarea data-ft-mot="' + esc(r.key) + '" rows="2" maxlength="400">' + esc(ftMotR[r.key] != null ? ftMotR[r.key] : m ? m.mot : '') + '</textarea></label><div class="sup-ms-lb"><button type="button" class="btn small primary" data-s="ft-ok" data-k="' + esc(r.key) + '"' + (pode ? '' : ' disabled') + '>' + (ftVai ? 'Gravando…' : 'Guardar o motivo') + '</button><button type="button" class="btn small" data-s="ft-nao" data-k="' + esc(r.key) + '">Cancelar</button></div>'
            : '<div class="sup-ms-lb"><button type="button" class="btn small' + (m ? '' : ' primary') + '" data-s="ft-troca" data-k="' + esc(r.key) + '">Trocar o arquivo</button><button type="button" class="btn small" data-s="ft-mot" data-k="' + esc(r.key) + '">' + (m ? 'Mudar o motivo' : 'Manter e dizer por quê') + '</button></div>') + '</section>';
      }).join('') + '</div></div></div>';
    }
    function ftMinis(rf) {   // as miniaturas do que está à vista
      var se = anxSess(), id = ftAb, por = {};
      ftDoRel(id, rf).forEach(function (r) { (ftTodas[r.key] ? r.pares : r.pares.slice(0, 4)).forEach(function (q) { [q.a, q.b].forEach(function (x) { var k = ftCk(x.f); if (!ftMini[k + '|' + x.o]) { por[k] = por[k] || { f: x.f, dono: x.dono, l: [] }; if (por[k].l.indexOf(x.o) < 0) por[k].l.push(x.o); } }); }); });
      var ks = Object.keys(por), g = ++ftMg, vivo = function () { return anxSess() === se && ftMg === g && ftAb === id; }; ftErr = ''; if (!ks.length) return;   // (Neon) uma fila por vez, que para ao fechar
      comFotos().then(function (SF) {
        return ks.reduce(function (p, k) {
          return p.then(function () { if (!vivo()) return; return anxBaixa(por[k].dono, por[k].f, '', se, false, true).then(function (b) { return SF.minis(b, por[k].l); }).then(function (o) { if (anxSess() !== se) return; for (var q in o) ftMini[k + '|' + q] = o[q]; }, function (e) { if (vivo()) ftErr = (e && e.message) || 'erro'; }).then(function () { if (vivo() && anxNaTela()) desenha('manter'); }); });
        }, Promise.resolve());
      }).catch(function (e) { if (!vivo()) return; ftErr = (e && e.message) || 'erro'; if (anxNaTela()) desenha('manter'); });
    }
    function ftFecha() { var id = ftAb; ftAb = ''; ftMotAb = ''; ftMg++; desenha('manter'); var b = f && f.querySelector('[data-s="ft-abre"][data-p="' + id + '"]'); if (b) b.focus({ preventScroll: true }); }
    function ftAcao(a, b) {
      var rf = relRef(), k = b.dataset.k, se = anxSess(); if (!rf) return;
      if (a === 'ft-confere') {
        if (anxOcupa || relGera || anxEnv) { api.toast('Espere terminar o que está em andamento.', 4000); return; }
        var id = b.dataset.p, d = anxDoRel(id, rf); if (d.erro) { api.toast(d.erro, 4000); return; }
        anxProg('Conferindo as fotos do P' + id + '…'); desenha('manter');
        ftConfere(id, rf, d, se).catch(function (e) { if (anxSess() === se) api.toast('Não deu para conferir as fotos: ' + ((e && e.message) || 'erro') + '.', 7000); }).then(function () {
          if (anxSess() !== se) return; anxOcupa = ''; var q = ftDoRel(id, rf).reduce(function (z, r) { return z + r.pares.length; }, 0);
          if (q) { api.toast('P' + id + ': ' + ftQt(q) + '. Veja no anexo.', 6000); anxAberto[id] = true; } if (anxNaTela()) desenha('manter'); else semSolta();
        }); return;
      }
      if (a === 'ft-abre') { if (anxOcupa) { api.toast('Espere terminar o que está em andamento.', 4000); return; } ftAb = b.dataset.p; ftMotAb = ''; desenha('manter'); var x = f.querySelector('.sup-ft .btn'); if (x) x.focus({ preventScroll: true }); ftMinis(rf); return; }
      if (a === 'ft-fecha') { ftFecha(); return; }
      if (a === 'ft-mais') { ftTodas[k] = 1; desenha('manter'); ftMinis(rf); return; }
      if (a === 'ft-mot') { ftMotAb = k; desenha('manter'); var ta = f.querySelector('[data-ft-mot]'); if (ta) ta.focus(); return; }
      if (a === 'ft-nao') { ftMotAb = ''; delete ftMotR[k]; desenha('manter'); return; }
      if (a === 'ft-troca') {
        anxAberto[ftAb] = true; ftAb = ''; desenha('manter'); var up = f.querySelector('[data-anx-up="' + k + '"]');
        if (up) { up.closest('li').scrollIntoView({ block: 'center' }); up.focus({ preventScroll: true }); up.click(); } else api.toast('Só o Administrador e o engenheiro enviam arquivos.', 5000); return;
      }
      if (a === 'ft-ok') {
        var r = ftDoRel(ftAb, rf).filter(function (z) { return z.key === k; })[0], tx = f.querySelector('[data-ft-mot="' + k + '"]'), mot = String(tx ? tx.value : '').replace(/\s+/g, ' ').trim();
        if (!r || ftVai || !api.pode() || medEntregue(rf.n)) return;
        if (mot.length < 5) { api.toast('Escreva o motivo de manter as fotos.', 4000); if (tx) tx.focus(); return; }
        var iso = rf.iso, ab0 = msAbre, row = mesRow('ct-393', iso), dd = JSON.parse(JSON.stringify((row && row.dados) || {}));
        dd.fotosRep = dd.fotosRep || {}; dd.fotosRep[k] = { fp: r.fp, q: r.pares.length, mot: mot.slice(0, 400), por: api.nome(), em: hoje() };
        ftVai = true; ftMotR[k] = mot; desenha('manter');
        mesGravarH('ct-393', iso, dd, row ? row.versao : 0).then(function (y) {
          if (anxSess() !== se || ab0 !== msAbre) return; ftVai = false; ftMotAb = ''; delete ftMotR[k];
          if (mesRows) mesRows['ct-393|' + iso] = { contrato: 'ct-393', mes: iso, dados: dd, versao: (y && y.versao) || (row ? row.versao + 1 : 1), por: api.nome(), em: new Date().toISOString() };
          api.toast('Motivo guardado.', 4000); desenha('manter');
        }, function (e) { if (anxSess() !== se || ab0 !== msAbre) return; ftVai = false; mesCarrega(true); api.toast('Não deu para guardar o motivo (' + erroTxt(e) + '). O texto continua na tela: tente de novo.', 8000); desenha('manter'); });
      }
    }
    // páginas de um anexo (soma dos arquivos); o número fica guardado pelo id e tamanho do arquivo
    function anxConta(sl, st, se) {
      var tot = 0, c = Promise.resolve();
      st.arqs.forEach(function (f) {
        c = c.then(function () {
          var k = f.id + '|' + f.tamanho + '|' + (f.modificado || '');
          if (anxPgs[k] > 0) return anxPgs[k];
          return anxBaixa(st.dono, f, 'Contando as páginas de ' + sl.nome, se).then(function (b) { return window.SupPdf.contar(b); }).then(function (r) { return r.paginas; },
            function (e) { throw new Error(anxNomeVer(f.nome) + (e && e.protegido ? ' ' + e.message : ' não abre como PDF (' + ((e && e.message) || 'erro') + ')')); }).then(function (n) {
            if (!(n > 0)) throw new Error(anxNomeVer(f.nome) + ' não tem página');
            if (anxSess() === se) { anxPgs[k] = n; guardaPgs(); }   // (Sol, 2ª rodada) só o número válido fica guardado, e só para a mesma pessoa; v376: também neste computador
            return n;
          });
        }).then(function (n) { tot += n; });
      });
      return c.then(function () { return tot; });
    }
    // os anexos prontos de um relatório: erro se falta algum ou o Drive não respondeu
    // v447: comFalta = o passo 1 (Word) aceita anexo que ainda não chegou (sai a marca no lugar); o passo 2 (PDF) continua esperando todos
    function anxProntos(id, rf, comFalta) {
      var d = anxDoRel(id, rf);
      if (d.erro) throw new Error(d.erro);
      var fal = d.sits.filter(function (st) { return !st.ok; }), inc = d.sits.filter(function (st) { return st.ok && st.incerto; });
      if (fal.some(function (st) { return st.lendo; })) throw new Error('ainda procurando os anexos no Drive');
      var semR = fal.filter(function (st) { return st.erro; }); fal = fal.filter(function (st) { return !st.erro; });   // (Astra, v396) sem resposta do Drive não é falta
      if (fal.length && !comFalta) throw new Error('faltam ' + fal.length + (fal.length === 1 ? ' anexo' : ' anexos') + ' (veja a lista acima)');
      if (semR.length) throw new Error('o Drive não respondeu para ' + semR.length + (semR.length === 1 ? ' anexo' : ' anexos') + ': toque em Tentar de novo');
      if (inc.length) throw new Error(inc[0].incerto);
      var avs = d.sits.filter(function (st) { return st.ok && st.aviso; });
      if (avs.length) throw new Error(avs[0].aviso);
      return d;
    }
    function anxContaTodos(id, d, se) {
      var ns = [], c = Promise.resolve();
      d.sls.forEach(function (sl, k) { c = c.then(function () { return d.sits[k].ok ? anxConta(sl, d.sits[k], se) : 0; }).then(function (n) { ns[k] = n; }); });
      return c.then(function () { return ns; });
    }
    // (Sol, 2ª rodada) antes de montar, a lista do Drive é lida de novo: um arquivo trocado depois que a página abriu entra (ou acusa)
    function anxFresco(id, rf, se, comFalta) {
      if (anxSess() !== se) return Promise.reject(new Error('a pessoa entrando mudou'));   // (Sol, 12ª rodada) antes de limpar a lista
      anxDocs = {};
      return new Promise(function (ok, no) {
        var t0 = Date.now();
        (function vai() {
          if (anxSess() !== se) { no(new Error('a pessoa entrando mudou')); return; }
          var d = anxDoRel(id, rf);
          if (!d.erro && !d.sits.some(function (st) { return st.lendo; })) { try { ok(anxProntos(id, rf, comFalta)); } catch (e) { no(e); } return; }
          if (d.erro && !d.lendo) { no(new Error(d.erro)); return; }
          if (Date.now() - t0 > 90000) { no(new Error('o Drive demorou para responder: tente de novo')); return; }
          setTimeout(vai, 400);
        })();
      });
    }
    // (Sol, 4ª rodada) as impressões digitais dos anexos de um relatório; o PDF pronto guarda as dele e fica velho se a lista mudar
    // (Sol, 11ª rodada) a impressão dos DADOS do relatório: o plano que o site monta agora (sem as páginas reservadas e a marca);
    // se um cadastro, o ICM ou o SIAC mudar depois do Word, o plano muda e o PDF daquele Word deixa de valer
    var anxDfpMemo = {};
    function anxDfp(id, rf) {
      var k = id + '|' + rf.n, m = anxDfpMemo[k];
      if (m && Date.now() - m.t < 1500) return m.v;
      var pp = relPlano(id, 'tab', rf), v = !pp || pp.erro || pp.faltas || !pp.plano ? 'x' : anxDfpDe(pp.plano);
      anxDfpMemo[k] = { t: Date.now(), v: v };
      return v;
    }
    function anxDfpDe(plano) {
      var v;
      {
        var t = JSON.stringify(plano, function (kk, x) {
          if (kk === 'anexoPags' || kk === 'marcaRel') return undefined;
          if (x && typeof x === 'object') {
            if (typeof Blob !== 'undefined' && x instanceof Blob) return 'blob:' + x.size + ':' + x.type;
            if (x instanceof ArrayBuffer) return 'ab:' + x.byteLength;
            if (ArrayBuffer.isView(x)) { var h0 = 0x811c9dc5, b = new Uint8Array(x.buffer, x.byteOffset, x.byteLength); for (var j = 0; j < b.length; j += 97) { h0 ^= b[j]; h0 = Math.imul(h0, 16777619) >>> 0; } return 'u8:' + b.length + ':' + h0; }
            if (typeof x.then === 'function') return 'promessa';
            if (typeof HTMLCanvasElement !== 'undefined' && x instanceof HTMLCanvasElement) return 'canvas:' + x.width + 'x' + x.height;
          }
          // (Sol, 12ª rodada) imagem buscada na hora (assinatura): entra a revisão dela (quem, quando gravada, ou "sem")
          if (typeof x === 'function') return x._rev ? 'fn:' + x._rev : undefined;
          return x;
        }), h = 0x811c9dc5;
        for (var i = 0; i < t.length; i++) { h ^= t.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; }
        v = t.length + '-' + ('0000000' + h.toString(16)).slice(-8);
      }
      return v;
    }
    function anxFps(d) { return d.sits.map(function (st) { return st.ok ? anxFp(st) : '-'; }).join(','); }
    function anxVelho(id, rf, e) {
      if (!e || !e.fim || e.fim.fps == null) return '';
      var d = anxDoRel(id, rf);
      if (d.erro) return d.lendo ? 'lendo' : 'incerto';
      if (d.sits.some(function (st) { return st.lendo; })) return 'lendo';
      if (d.sits.some(function (st) { return !st.ok || st.incerto || st.aviso; })) return 'incerto';   // (Sol, 6ª rodada) envio parado no meio também   // (Sol, 5ª rodada) sem certeza da lista, não sai
      if (anxFps(d) !== e.fim.fps) return 'velho';
      if (e.fim.dfp === 'x') return 'velho';
      var dfA = e.fim.dfp ? anxDfp(id, rf) : ''; if (dfA === 'x') return 'incerto';   // v447 (Neon): não deu para montar o plano agora: não dá para dizer que o PDF vale
      return dfA !== (e.fim.dfp || '') ? 'velho' : '';
    }
    // (Sol, 5ª rodada) no clique de Baixar e do .zip a lista do Drive é lida de novo e só então o PDF pronto é conferido
    function anxReconfere(ids, rf, se) {
      // (Sol, 11ª rodada) de outra pessoa (sessão antiga): não mexe na lista nem no progresso de quem entrou
      if (anxSess() !== se) return Promise.reject(new Error('a pessoa entrando mudou'));
      anxDocs = {}; anxDfpMemo = {};
      return dadosFrescos(rf && rf.iso).then(function () { anxDfpMemo = {}; return new Promise(function (ok, no) {
        var t0 = Date.now();
        (function vai() {
          if (anxSess() !== se) { no(new Error('a pessoa entrando mudou')); return; }
          var pend = ids.some(function (id) { var d = anxDoRel(id, rf); return d.lendo || (d.sits && d.sits.some(function (st) { return st.lendo; })); });
          if (!pend) { ok(); return; }
          if (Date.now() - t0 > 90000) { no(new Error('o Drive demorou para responder: tente de novo')); return; }
          setTimeout(vai, 400);
        })();
      }); });
    }
    // (Sol, 6ª rodada) logo antes de salvar: a lista lida de novo tem de ter os mesmos anexos usados na montagem, sem incerteza
    function anxAindaVale(id, rf, se, fps) {
      return anxReconfere([id], rf, se).then(function () {
        var d = anxDoRel(id, rf);
        if (d.erro || d.sits.some(function (st) { return !st.ok || st.incerto || st.aviso; })) throw new Error('a lista dos anexos ficou incompleta ou sem resposta do Drive enquanto o PDF era montado: tente de novo');
        if (anxFps(d) !== fps) throw new Error('os anexos mudaram no Drive enquanto o PDF era montado: baixe o Word de novo e refaça');
      });
    }
    function anxGid() { var a = new Uint32Array(2); (window.crypto || window.msCrypto).getRandomValues(a); return a[0].toString(16) + a[1].toString(16); }
    // passo 1: o Word com as páginas reservadas
    function anxWord(id, ch0, relido) {
      var se = anxSess(), rf = relRef(); if (!rf || anxOcupa || relGera) return;
      var ch = relChave(rf, id);
      if (ch0 && ch0 !== ch) { api.toast('A medição ou o corte mudou enquanto os dados eram relidos: o Word do P' + id + ' não foi montado. Clique de novo.', 7000); return; }
      if (anxEnv) { api.toast('Espere terminar o envio do anexo.', 4000); return; }
      var pp = relPlano(id, 'tab', rf);
      // (Sol, 15ª rodada) faltando algo (ICM importado em outra aba, por exemplo), relê os dados do banco uma vez antes de recusar
      if ((pp.faltas || pp.erro) && !anxRelendo && !relido) {   // (Sol, 17ª) uma releitura por clique
        anxRelendo = true; anxProg('Relendo os dados do relatório…');
        dadosFrescos(rf.iso).then(null, function () { }).then(function () { if (anxSess() !== se) { anxRelendo = false; return; } anxProg(''); anxRelendo = false; anxWord(id, ch, true); desenha('manter'); });
        return;
      }
      if (pp.faltas) { api.toast((pp.leitura ? 'Ainda não deu para ler do banco: ' : 'Ainda falta no relatório: ') + pp.faltas.join('; ') + '.', 7000); return; }
      if (pp.erro) { api.toast('Não dá para montar o P' + id + ': ' + pp.erro + '.', 6000); return; }
      var d; try { d = anxProntos(id, rf, true); } catch (e) { api.toast('P' + id + ': ' + e.message + '.', 6000); return; }
      var k0 = id + '|' + rf.n, ns, ant0 = anxPdf[k0] || {}, gid = anxGid(), prog = function (t) { if (anxSess() === se) anxProg(t); };
      anxPdf[k0] = { fase: 'word', fim: ant0.fim, word: ant0.word }; prog('Preparando o P' + id + '…');
      var dfpW = '', nFalA = 0;
      comPdf().then(function () { return dadosFrescos(rf.iso); }).then(function () { return anxFresco(id, rf, se, true); }).then(function (d2) {
        d = d2;
        if (relChave(relRef(), id) !== ch) throw new Error('a medição ou o corte mudou enquanto o Word era montado: clique de novo');
        // (Sol, 3ª rodada) o plano é refeito com a lista nova; os anexos do plano têm de ser os mesmos, na mesma ordem
        pp = relPlano(id, 'tab', rf);
        if (pp.erro || pp.faltas) throw new Error(pp.erro || pp.faltas.join('; '));
        var noPlano = (pp.plano.corpo || []).filter(function (it) { return it && it.t === 'anexo'; }).map(function (it) { return it.nome + '|' + it.ct; }).join(';');
        if (noPlano !== d.sls.map(function (sl) { return sl.nome + '|' + sl.ct; }).join(';')) throw new Error('a lista de anexos mudou enquanto o Word era montado: tente de novo');
        return anxContaTodos(id, d, se).then(function (nsC) { return ftConfere(id, rf, d, se).catch(function () { }).then(function () { return nsC; }); });   // v441: as fotos só avisam
      }).then(function (r) {
        ns = r;
        if (anxSess() !== se) throw new Error('a pessoa entrando mudou');
        pp.plano.anexoPags = d.sls.map(function (sl, k) { return d.sits[k].ok ? { n: ns[k], url: 'https://anexo.invalid/' + encodeURIComponent(id) + '/' + rf.n + '/' + k, fp: anxFp(d.sits[k]) } : { n: 0, falta: 1 }; });
        nFalA = d.sits.filter(function (st) { return !st.ok; }).length;
        // a marca do relatório leva a identidade deste Word: o PDF que voltar fica junto do Word certo no .zip
        pp.plano.marcaRel = 'https://anexo.invalid/' + encodeURIComponent(id) + '/' + rf.n + '/rel/' + gid;
        prog('Escrevendo o Word do P' + id + '…');
        dfpW = anxDfpDe(pp.plano);   // (Sol, 12ª rodada) a impressão do plano que o gerador recebe
        return comDocx().then(function (SD) { return SD.gerar(pp.plano); });
      }).then(function (r) {
        if (anxSess() !== se) throw new Error('a pessoa entrando mudou');
        var nome = relNomeBase(id, rf) + ' (site, para o PDF final).docx', soma = ns.reduce(function (a, x) { return a + x; }, 0);
        var blob = new Blob([r.bytes], { type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' });
        // (Sol, 9ª rodada) Word novo: o PDF de antes saiu de outro Word e deixa de valer (não baixa nem vai no .zip)
        anxDfpMemo = {};
        if (anxDfp(id, rf) !== dfpW) throw new Error('os dados do relatório mudaram enquanto o Word era montado: baixe o Word de novo');
        if (relChave(relRef(), id) !== ch) throw new Error('a medição ou o corte mudou enquanto o Word era montado: clique de novo');
        // v397 (Neon, v392): o Word só vale (e o PDF anterior só sai) depois de salvo; cancelado ou com erro, fica como estava
        return Promise.resolve(api.salvarArq(nome, blob, 'P' + id + ': ' + (soma ? 'Word com ' + soma + (soma === 1 ? ' página reservada' : ' páginas reservadas') + ' para os anexos' : nFalA ? 'Word pronto' : 'Word pronto (sem anexo)') + (r.nMarcas ? ' e ' + relMarcasTxt(r.nMarcas) + (nFalA ? ' (' + nFalA + (nFalA === 1 ? ' é de anexo que falta' : ' são de anexos que faltam') + ')' : '') + '. Complete no Word.' : '. Abra no Word, confira e salve em PDF.') + (function () { var q = ftPend(rf).filter(function (z) { return z.id === id; }).reduce(function (a, z) { return a + z.pares.length; }, 0); return q ? ' Atenção: ' + ftQt(q) + ' (veja nos Anexos).' : ''; })())).then(function (stS) {
          if (anxSess() !== se) return;
          if (stS === 'cancelado' || stS === 'erro') { anxPdf[k0] = Object.assign({}, ant0, { fase: ant0.fase === 'word' ? '' : ant0.fase }); /* (Astra, v397) volta inteiro, com erro e guardado */ api.toast('P' + id + ': o Word não foi salvo' + (stS === 'cancelado' ? ' (cancelado)' : '') + '; nada mudou.', 6000); return; }
          anxUltW[k0] = { gid: gid, nome: nome, dfp: dfpW, falA: nFalA };
          anxPdf[k0] = { fase: 'pdf', word: { blob: blob, nome: nome, gid: gid }, anexo: soma, marcas: r.nMarcas || 0, falA: nFalA, fimAnt: ant0.fim ? ant0.fim.nome : (ant0.fimAnt || '') }; guardaApagaPdf(k0); fimTira(k0, ant0.fim);
        });
      // (Sol, 13ª rodada) .catch: o erro do último passo (dados mudaram, sessão) também cai aqui e libera a tela
      }).catch(function (e) { if (anxSess() === se) anxPdf[k0] = { fase: 'erro', erro: (e && e.message) || 'erro', fim: ant0.fim, word: ant0.word }; }).then(function () { if (anxSess() === se) anxProg(''); if (anxNaTela()) desenha('manter'); });
    }
    // passo 2: o PDF salvo pelo Word volta, e o site desenha os anexos nas páginas reservadas
    function anxJunta(id, fl) {
      var se = anxSess(), rf = relRef(); if (!rf || anxOcupa || !fl) return;
      if (anxEnv) { api.toast('Espere terminar o envio do anexo.', 4000); return; }
      if (!/\.pdf$/i.test(fl.name) && fl.type !== 'application/pdf') { api.toast('Escolha o PDF que o Word salvou.', 5000); return; }
      var d; try { d = anxProntos(id, rf); } catch (e) { api.toast('P' + id + ': ' + e.message + '.', 6000); return; }
      var uw0 = anxUltW[id + '|' + rf.n];
      if (uw0 && uw0.falA) { api.toast('P' + id + ': o Word baixado saiu com ' + uw0.falA + (uw0.falA === 1 ? ' anexo marcado' : ' anexos marcados') + ' como falta. Os anexos já chegaram: baixe o Word de novo para reservar as páginas deles.', 9000); return; }
      var k0 = id + '|' + rf.n, ant = anxPdf[k0] || {}, mio, mioG = null, prog = function (t) { if (anxSess() === se) anxProg(t); };
      anxPdf[k0] = { fase: 'juntando', word: ant.word, fim: ant.fim, fimAnt: ant.fimAnt }; prog('Lendo ' + fl.name + '…');
      var fpsUsado = '', dfpUsado = '', ch = relChave(rf, id), marcas = null;
      comPdf().then(function () { return fl.arrayBuffer(); }).then(function (b) {
        mio = new Uint8Array(b); prog('Procurando marcas "a preencher" no PDF…');
        return marcasDoPdf(mio).then(function (mk) { marcas = mk; }, function () { marcas = null; mioG = mio.slice(0); });   // sem o leitor: fica "não conferido"
      }).then(function () { return anxFresco(id, rf, se); }).then(function (d2) { d = d2; fpsUsado = anxFps(d); return anxContaTodos(id, d, se); }).then(function (ns) {
        return window.SupPdf.juntar(mio, { prod: id, n: rf.n, prog: prog, slots: d.sls.map(function (sl, k) {
          return { nome: sl.nome + ' · CT ' + sl.ct, n: ns[k], fp: anxFp(d.sits[k]), nArq: d.sits[k].arqs.length, nomeArq: function (i) { return anxNomeVer(d.sits[k].arqs[i].nome); }, arquivo: function (i) { return anxBaixa(d.sits[k].dono, d.sits[k].arqs[i], 'Trazendo ' + sl.nome, se); } };
        }) });
      }).then(function (r) {
        mio = null;
        // (Sol, 9ª rodada) com um Word baixado nesta aba, só vale o PDF desse Word (o de um Word anterior é recusado)
        var uw = anxUltW[k0];
        if (uw && r.gid !== uw.gid) throw new Error('este PDF não é do último Word baixado (' + uw.nome + '): salve em PDF o Word mais novo e envie esse');
        anxDfpMemo = {}; dfpUsado = anxDfp(id, rf);   // assinFresca já rodou em anxFresco/anxReconfere desta junção
        if (uw && uw.dfp !== dfpUsado) throw new Error('os dados do relatório mudaram depois do Word (cadastro, ICM ou SIAC): baixe o Word de novo e refaça o PDF');
        if (dfpUsado === 'x') throw new Error('não deu para ler todos os dados do relatório agora: toque em Tentar de novo e envie o PDF outra vez');   // v447 (Neon)
        prog('Conferindo os anexos no Drive…'); return anxAindaVale(id, rf, se, fpsUsado).then(function () { return r; }); }).then(function (r) {
        if (anxSess() !== se) throw new Error('a pessoa entrando mudou');
        // (Sol, 13ª rodada) depois da última reconferência (assinaturas e Drive lidos de novo): a impressão dos dados de novo, sem memória
        anxDfpMemo = {}; var dAgora = anxDfp(id, rf), uw2 = anxUltW[k0];
        if (relChave(relRef(), id) !== ch) throw new Error('a medição ou o corte mudou enquanto o PDF era montado: envie o PDF de novo');
        if (dAgora !== dfpUsado || (uw2 && uw2.dfp !== dAgora)) throw new Error('os dados do relatório mudaram enquanto o PDF era montado (cadastro, assinatura, ICM ou SIAC): baixe o Word de novo e refaça o PDF');
        var nome = relNomeBase(id, rf) + '.pdf', blob = new Blob([r.bytes], { type: 'application/pdf' });
        // o Word guardado só vai junto se for o mesmo que gerou este PDF (identidade na marca do relatório)
        var w = ant.word && r.gid && ant.word.gid === r.gid ? ant.word : null;
        anxPdf[k0] = { fase: 'pronto', em0: Date.now(), word: ant.word, fim: { blob: blob, nome: nome, total: r.total, miolo: r.miolo, anexo: r.anexo, word: w, fps: fpsUsado, dfp: dfpUsado, marcas: marcas, mio: mioG } }; guardaPdf(k0, anxPdf[k0]);
        // v421 (C5): vai para o Drive e para o banco; (2ª revisão) o de antes é trocado pelo gravar (p_antes), sem tirar antes;
        // só sai do banco quando este não vai subir (sem acesso, marca "a preencher")
        var sobe0 = api.medSupPdfPode && api.medSupPdfPode() && anxPode() && Array.isArray(marcas) && !marcas.length && fpsUsado != null;
        if (ant.fim && ant.fim.drive && !sobe0) fimTira(k0, ant.fim);
        if (sobe0) { anxPdf[k0].sobe = 'fila'; anxPdf[k0].antesMeu = ant.fim && ant.fim.drive ? ant.fim.drive : ''; setTimeout(function () { if (anxSess() === se) fimSobe(k0); }, 0); }
        else if (api.medSupPdfPode && api.medSupPdfPode()) anxPdf[k0].sobeErr = marcas && marcas.length ? 'sobrou marca "a preencher": corrija no Word e envie o PDF de novo' : 'as marcas "a preencher" não foram procuradas';
        api.salvarArq(nome, blob, 'PDF final do P' + id + ': ' + r.total + ' páginas (' + r.miolo + ' do Word e ' + r.anexo + ' dos anexos).' + (marcas && marcas.length ? ' Atenção: ' + marcas.length + (marcas.length === 1 ? ' página ainda tem' : ' páginas ainda têm') + ' marca "a preencher" (pág. ' + marcas.map(function (x) { return x.pg; }).join(', ') + '): corrija no Word e envie de novo; o pacote não leva este PDF.' : ''));
      }).catch(function (e) { mio = null; if (anxSess() === se) anxPdf[k0] = { fase: 'erro', erro: (e && e.message) || 'erro', word: ant.word, fim: ant.fim, fimAnt: ant.fimAnt }; }).then(function () { if (anxSess() === se) anxProg(''); if (anxNaTela()) desenha('manter'); });
    }
    // o .zip da medição: "47º MP - JUN 26", com as subpastas da 46ª; cada PDF final e o Word dele
    // v373 (F5): pac = { extras(raiz, sessão) → Promise de [{ nome, blob }], nome(raiz) } é o Pacote para o SEI: os relatórios vão para
    // "03 Relatórios/<pasta do produto>", os Word para "06 Word (como saíram do site)" e entram a carta, o check list, a planilha, as DIPs e as certidões
    // (Neon, fase A) o PDF final só conta como pronto com as marcas procuradas e nenhuma achada: 'marcas' (achou), 'sem' (não deu para procurar)
    function fimMarca(e) { if (!e || !e.fim) return ''; var m = e.fim.marcas; return m == null ? 'sem' : m.length ? 'marcas' : ''; }
    function fimReconfere(id) {
      var rf = relRef(), k = id + '|' + (rf && rf.n), e = anxPdf[k], se = anxSess(); if (!rf || !e || !e.fim || anxOcupa) return;
      var fim = e.fim; anxProg('Procurando marcas "a preencher" no PDF do P' + id + '…');
      // (Neon, 2ª) os anexos ficam no meio do PDF final: procura no PDF do Word guardado; sem ele (página recarregada), no PDF inteiro
      (fim.mio ? Promise.resolve(fim.mio) : fimBlob(fim, se, 'Trazendo o PDF do P' + id).then(function (bl) { return bl.arrayBuffer(); }).then(function (b) { return new Uint8Array(b); })).then(function (b) { return marcasDoPdf(b); }).then(function (mk) { if (anxSess() !== se) return; fim.marcas = mk; fim.mio = null; guardaPdf(k, anxPdf[k]);
          // (revisão da v421) as marcas procuradas valem para todos: o registro do banco é regravado (mesmo arquivo); limpo e ainda não enviado, sobe
          if (anxPdf[k] === e && e.banco && fim.drive && api.medSupPdfPode && api.medSupPdfPode()) api.medSupPdfGravar(rf.n, id, fimDados(fim), fim.drive).then(function (r) { if (anxPdf[k] === e) e.banco = { por: r && r.por || api.nome(), em: r && r.em || e.banco.em }; }, function (er) { if (anxPdf[k] === e) { e.sobeErr = fimErrTxt(er); desenha('manter'); } });
          else if (anxPdf[k] === e && !e.banco && fim.blob && !mk.length) setTimeout(function () { fimSobe(k); }, 0);
          api.toast(mk.length ? 'O PDF do P' + id + ' tem ' + mk.length + (mk.length === 1 ? ' marca' : ' marcas') + ' "a preencher": corrija no Word e envie de novo.' : 'PDF do P' + id + ' conferido: nenhuma marca "a preencher".', 6000); },
        function (er) { if (anxSess() === se) api.toast('Não deu para ler o PDF agora (' + ((er && er.message) || 'erro') + '). Tente de novo com sinal.', 6000); })
        .then(function () { if (anxSess() !== se) return; anxProg(''); if (anxNaTela() || pg === 'pacote' || pg === 'painel') desenha('manter'); });   // (Neon, 3ª) outra pessoa entrou no meio: nada nesta
    }
    function anxZip(pac) {
      var se = anxSess(), rf = relRef(); if (!rf || anxOcupa) return;
      if (anxEnv) { api.toast('Espere terminar o envio do anexo.', 4000); return; }
      var raiz = rf.n + 'º MP - ' + MESES[Number(rf.ref.slice(5, 7)) - 1].slice(0, 3).toUpperCase() + ' ' + rf.ref.slice(2, 4);
      var prontosZ = function () { return rels4(rf.n).map(function (x) { return x[3] || x[0]; }).filter(function (id) { var e = anxPdf[id + '|' + rf.n]; return e && e.fim; }); }, ids = prontosZ();   // v446 (Neon, 1ª): refeita depois de ler o banco
      if (!ids.length && !pac) return;
      anxProg('Conferindo os anexos no Drive…');
      var soltar = [];   // (2ª revisão) os trazidos do Drive saem da memória no fim, dê certo ou não
      // (Sol, 5ª rodada) a lista do Drive é lida de novo no clique; relatório com anexo mudado, faltando ou sem resposta fica fora e o .zip não sai
      // (revisão da v421) e o banco: um PDF trocado ou tirado em outro aparelho não entra
      fimBancoAgora(rf.n).then(function (o) { if (anxSess() !== se) throw new Error('a pessoa entrando mudou'); if (o && o.estado === 'erro') throw new Error('não deu para conferir no banco os PDFs feitos em outros aparelhos (' + o.erro + ')'); ids = prontosZ(); return anxReconfere(ids, rf, se); }).then(function () {
        var sem = [], velhos = [], itens = [], usados = [], sig4 = p14IdsDe(p14De(rf.n)).join();   // v446: os contratos dos 14 no começo da montagem
        rels4(rf.n).forEach(function (x) {
          var id = x[3] || x[0], e = anxPdf[id + '|' + rf.n]; if (!e || !e.fim) return;
          if (ids.indexOf(id) < 0) { velhos.push('P' + x[0] + ' (' + REL_TIT[id] + ': chegou agora, ainda sem conferir os anexos)'); return; }   // v446: a escolha dos contratos ou o PDF mudou no meio
          var v = anxVelho(id, rf, e); if (v) { velhos.push('P' + x[0] + (v === 'velho' ? ' (anexos ou dados mudaram)' : ' (lista incompleta ou sem resposta do Drive)')); return; }
          if (!e.banco) { velhos.push('P' + x[0] + (api.medSupPdfPode && api.medSupPdfPode() ? ' (guardado só neste aparelho: toque em "Enviar ao Drive")' : ' (guardado só neste aparelho: quem envia ao Drive é o engenheiro ou o Administrador)')); return; }   // (2ª revisão) o .zip leva o que todo aparelho vê
          var mq = fimMarca(e); if (mq) { velhos.push('P' + x[0] + (mq === 'marcas' ? ' (PDF com marca "a preencher")' : ' (as marcas "a preencher" não foram procuradas: toque em "Procurar as marcas")')); return; }
          var pa = raiz + '/' + (pac ? '03 Relatórios/' : '') + (ANX_ZIP[x[0]] || 'PRODUTO ' + x[0]) + '/', pw = pac ? raiz + '/06 Word (como saíram do site)/' : pa;
          var fx = e.fim, wx = e.fim.word;
          if (!fx.blob) soltar.push(fx); if (wx && !wx.blob && wx.drive) soltar.push(wx);
          itens.push({ nome: pa + fimNome(fx.nome, '.pdf'), blob: fx.blob, solta: fx.blob ? null : fx, pega: fx.blob ? null : function () { return fimBlob(fx, se, 'Trazendo o PDF do P' + x[0]); } }); usados.push({ id: id, p: 'P' + x[0], fim: e.fim });
          if (wx && (wx.blob || wx.drive)) itens.push({ nome: pw + fimNome(wx.nome, '.docx'), blob: wx.blob, solta: wx.blob ? null : wx, pega: wx.blob ? null : function () { return fimBlob(wx, se, 'Trazendo o Word do P' + x[0], 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'); } }); else sem.push('P' + x[0]);   // o par do PDF, não o Word baixado depois
        });
        if (velhos.length) throw new Error('fora do .zip: ' + velhos.join(', ') + '. Refaça esses e monte de novo');
        if (!itens.length && !pac) return null;
        // v421 (C5): o que foi feito em outro aparelho vem do Drive, um por vez
        return itens.reduce(function (p0, it) { return p0.then(function () { if (!it.pega) return; return it.pega().then(function (b) { it.blob = b; it.pega = null; }); }); }, Promise.resolve()).then(function () {
        anxProg('Montando o .zip…');
        return (pac ? pac.extras(raiz, se).then(function (ex) { itens = itens.concat(ex || []); if (!itens.length) throw new Error('nada pronto ainda'); anxProg('Montando o .zip…'); }) : Promise.resolve())
          .then(comPdf).then(function (SP) { return SP.zip(itens); }).then(function (z) {
          // (Sol, 6ª rodada) a lista lida de novo depois de montar: se algo mudou durante a montagem, o .zip não sai
          if (anxSess() !== se) throw new Error('a pessoa entrando mudou');
          anxProg('Conferindo os anexos no Drive…');
          return anxReconfere(ids, rf, se).then(function () {
            // (Sol, 7ª rodada) os PDFs que entraram: o mesmo PDF ainda guardado e os anexos dele iguais aos de agora; envio no meio cancela
            var confRel = function () {
              anxDfpMemo = {};
              var mud = usados.filter(function (u) { var e = anxPdf[u.id + '|' + rf.n]; return anxEnv || !e || e.fim !== u.fim || anxVelho(u.id, rf, { fim: u.fim }); }).map(function (u) { return u.p; });
              if (p14IdsDe(p14De(rf.n)).join() !== sig4) throw new Error('os contratos dos Produtos 14 mudaram enquanto o .zip era montado: monte de novo');
              if (mud.length) throw new Error('os anexos ou os dados mudaram enquanto o .zip era montado (' + mud.join(', ') + '): refaça esses e monte de novo');
            };
            confRel();
            // (Sol, 21ª/22ª) a medição e as certidões do pacote, depois da última releitura (espera o Drive responder);
            // (Sol, 23ª) depois dessa espera, os relatórios de novo: nada salvo no meio passa sem aviso
            if (pac && pac.confere) return Promise.resolve(pac.confere(se)).then(function () { if (anxSess() !== se) throw new Error('a pessoa entrando mudou'); confRel(); return z; });
            return z;
          });
        }).then(function (z) {
          if (anxSess() !== se) return;
          itens.forEach(function (it) { if (it.solta) it.solta.blob = null; });   // (revisão da v421) os trazidos do Drive não ficam na memória
          api.salvarArq((pac ? pac.nome(raiz) : raiz) + '.zip', z, (pac ? pac.nome(raiz) : raiz) + '.zip salvo com ' + itens.length + ' arquivos' + (sem.length ? ' (sem o Word de ' + sem.join(', ') + ': baixe o Word de novo e refaça o PDF para ele ir junto)' : '') + '.');
        });
        });
      }).catch(function (e) { if (anxSess() === se) api.toast('Não deu para montar o .zip: ' + ((e && e.message) || 'erro'), 9000); }).then(function () { soltar.forEach(function (x) { if (x.drive) x.blob = null; }); if (anxSess() === se) anxProg(''); if (anxNaTela()) desenha('manter'); });
    }
    function anxBaixaPdf(id) {
      var se = anxSess(), rf = relRef(); if (!rf || anxOcupa || !anxPdf[id + '|' + rf.n] || !anxPdf[id + '|' + rf.n].fim) return;
      if (anxEnv) { api.toast('Espere terminar o envio do anexo.', 4000); return; }
      var fim0 = anxPdf[id + '|' + rf.n].fim;   // (Sol, 8ª rodada) o PDF que foi conferido é o que sai
      anxProg('Conferindo os anexos no Drive…');
      fimBancoAgora(rf.n).then(function (o) { if (anxSess() !== se) throw new Error('a pessoa entrando mudou'); if (o && o.estado === 'erro') throw new Error('não deu para conferir no banco (' + o.erro + ')'); if (!anxPdf[id + '|' + rf.n] || anxPdf[id + '|' + rf.n].fim !== fim0) throw new Error('este PDF foi trocado ou tirado em outro aparelho: veja a lista'); return anxReconfere([id], rf, se); }).then(function () {
        var e = anxPdf[id + '|' + rf.n], v = e && anxVelho(id, rf, e);
        if (anxEnv || !e || e.fim !== fim0) throw new Error('um anexo foi enviado enquanto o PDF era conferido: veja a lista e refaça se for preciso');
        if (v) throw new Error(v === 'velho' ? 'os anexos ou os dados do relatório mudaram depois deste PDF: baixe o Word de novo e refaça' : 'a lista dos anexos não está completa ou o Drive não respondeu (veja a lista acima)');
        if (e && e.fim) return fimBlob(e.fim, se, 'Trazendo o PDF do P' + id).then(function (bl) { if (anxSess() === se) api.salvarArq(e.fim.nome, bl, 'PDF final salvo: ' + e.fim.nome); });
      }).catch(function (er) { if (anxSess() === se) api.toast('P' + id + ': ' + ((er && er.message) || 'erro') + '.', 7000); }).then(function () { if (anxSess() === se) anxProg(''); if (anxNaTela()) desenha('manter'); });
    }
    // a parte da página: um relatório por linha, com os dois passos e o resultado
    // ---------------- v373 (F5, prancha Sup 31): Pacote para o SEI e "Entregue". O grosso fica em sup-pacote.js (carregado na hora);
    // aqui só a ponte com o que a página precisa da medição, dos Anexos, das certidões e da equipe
    var pacP = null, pacX = null;
    // v375 (Neon e Sol, melhoria 4): a planilha que o Excel salvou (com os valores das fórmulas) passa pelas 10 regras antes do pacote
    function auditaXlsx(fl, n) {
      return Promise.all([comLeitor(), comAuditoria()]).then(function (x) {
        return x[0].ler(fl).then(function (w) {
          var ant = ((msD && msD.meds) || []).filter(function (m) { return m.estado === 'fechada' && m.n === n - 1; })[0];
          return x[1].auditar(w.abas, { nome: fl.name, n: n, acumAnt: ant && ant.dados && typeof ant.dados.acum === 'number' ? ant.dados.acum : null });
        });
      });
    }
    function pacCtx() {
      return { api: api, esc: esc, auditaXlsx: auditaXlsx, tit: tit, extenso: extenso, desenha: function () { desenha('manter'); }, podeRedesenhar: function () { return !!(f && f.isConnected) && (pg === 'pacote' || pg === 'painel' || (!sujo && !eqR && !mesR && !msSujo && !oaEd())); }, ir: ir,
        meds: function () { return msD ? msD.meds || [] : null; }, msCarrega: msCarrega, msErr: function () { return msErr; }, msUlt: msUlt, msRasc: msRasc, msConta: msConta, msXl: function () { return msXl; },
        relRef: relRef, artRef: artRef, trabN: trabN, relN: function (n) { var a = artRef(); if (n !== undefined && n !== null && a) { mesSel = mesSoma(a.ref + '-01', n - a.n); mesAuto = n === a.n; relRes = {}; } return mesAuto ? null : (relRef() || {}).n; }, rels: rels4, p14St: function (n) { return p14De(n).st; }, relZero: relZero, relNomeBase: relNomeBase, ANX_ZIP: ANX_ZIP,
        anxPdf: function () { var rf0 = relRef(); if (rf0) fimBancoLer(rf0.n); return anxPdf; }, fimBancoAviso: fimBancoAviso, anxVelho: anxVelho, anxOcupa: function () { return anxOcupa; }, anxEnv: function () { return anxEnv; }, anxPode: anxPode, anxLer: anxLer, anxMeds: anxMeds,
        anxDaSup: anxDaSup, anxSess: anxSess, anxBaixa: anxBaixa, anxNomeVer: anxNomeVer, anxTam: anxTam, anxEnviar: anxEnviar, anxZip: anxZip, anxProg: anxProg, anxCel: anxCel, msModGuarda: msModGuarda,
        frescos: function () { var rf = relRef(); return dadosFrescos(rf ? rf.iso : null); },   // (Sol, 20ª) relê assinaturas, meses e a medição antes de baixar ou enviar
        dipVale: dipVale, artSit: artSit, assinRev: function () { if (!assin) return '?|' + assinMuda; var o = { __muda: assinMuda }; /* (Sol, 25ª) troca ou exclusão confirmada nesta aba já muda a chave */ Object.keys(assin).sort().forEach(function (k) { o[k] = String((assin[k] && assin[k].em) || 'tem'); }); return JSON.stringify(o); }, CERTS: CERTS, certSit: certSit, certAt: certAt, lista: lista, relRot: relRot, mesLido: function () { mesCarrega(); return mesLido(); }, mesErro: function () { return mesErr; }, mesRele: function () { mesCarrega(true); }, EXTS: EXTS, EXT_SITE: EXT_SITE, extBol: extBol, extAplica: extAplica, extDe: extDe, extGrava: extGrava, extPasta: extPasta, a2Est: a2Est, a2Frescos: a2Frescos, extVai: function () { return extVai; }, evtDe: evtDe, medEntregue: medEntregue, msRele: function () { msCarrega(true); }, hist: hist, eqAtual: eqAtual, OBJETO: OBJETO, s93: function () { return ctX('ct-393'); }, val: val, comPdf: comPdf, comRel: comRelatorios,
        passo1: function () { var c = p1Conta(); return c ? { c: c, rot: p1Rot(c) } : null; },   // v390 (C7): a conta da grade
        };
    }
    function pacObj() { if (!pacX && window.SupPacote) pacX = window.SupPacote(pacCtx()); return pacX; }
    // a mesma leitura do sup-pacote.js (entLer), aqui sem carregar o módulo: ficha.entrega_<n> do 393
    function pacEntregue(n) {
      var h = hist(ctX('ct-393'), 'entrega_' + n);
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
    // v391 (N17): o resumo do Pacote para o Painel (carrega o sup-pacote.js uma vez; null enquanto carrega ou se não abriu)
    var pacEspera = false, pacErr = '', pacPgEsp = false;
    function pacResumo(n) {
      if (pacObj()) { try { return pacX.resumo ? pacX.resumo(n) : null; } catch (er) { return null; } }
      var rd = function () { if (f && f.isConnected && pg === 'painel' && !sujo && !mesR && !msSujo && !eqR && !oaEd()) desenha('manter'); };
      if (!pacEspera && !pacErr) { pacEspera = true; pacCarrega().then(function () { pacEspera = false; pacErr = ''; rd(); }, function (e) { pacEspera = false; pacErr = (e && e.message) || 'erro'; rd(); }); }   // (Neon, v391) redesenha também no erro
      return null;
    }
    function pacCarrega() {
      if (window.SupPacote) return Promise.resolve();
      if (!pacP) pacP = new Promise(function (ok, no) {
        var sc = document.createElement('script'); sc.src = 'sup-pacote.js';
        sc.onload = function () { if (window.SupPacote) ok(); else no(new Error('incompleto')); };
        sc.onerror = function () { sc.remove(); no(new Error('sem sinal')); };
        document.head.appendChild(sc);
      }).then(null, function (e) { pacP = null; throw e; });
      return pacP;
    }
    function pacPg() {
      mesCarrega(); icmCarregaLista();
      if (pacObj()) return pacX.pagina();
      if (!pacPgEsp) { pacPgEsp = true; pacCarrega().then(function () { pacPgEsp = false; pacErr = ''; if (pg === 'pacote') desenha('manter'); }, function (e) { pacPgEsp = false; api.toast('Não deu para abrir o Pacote para o SEI (' + e.message + ').', 6000); }); }   // v391: a mesma carga do Painel
      return tit('Pacote para o SEI', 'Carregando…');
    }
    // v375 (F4): a parte da linha do relatório com o Word, o PDF e o final (a mesma regra de antes, agora usada na página única)
    function anxLinhaPdf(rf, p, cel) {
      var pronto = false; fimBancoLer(rf.n);
        var e = anxPdf[p.id + '|' + rf.n] || {}, vst = anxVelho(p.id, rf, e), velho = vst === 'velho', falA = p.falt ? (p.falt === 1 ? 'falta 1 anexo' : 'faltam ' + p.falt + ' anexos') : '', trava = p.lendo ? 'procurando os anexos…' : p.erros ? 'não deu para conferir ' + p.erros + (p.erros === 1 ? ' anexo' : ' anexos') + ' (Drive ou banco sem resposta): tente de novo' : p.err ? p.err : '', trava2 = trava || falA;   // (Astra, v396)   // v447: anexo que falta não trava o Word (passo 1), só o PDF (passo 2)
        var mq = fimMarca(e);
        if (e.fim && e.banco && !vst && !mq) pronto = true;   // (3ª revisão) conta só o que está no banco, como o Painel e o Pacote   // (Neon, fase A) e sem marca a preencher   // (Sol, 5ª rodada) só conta como pronto com a lista conferida
        var acoes = cel ? '' : '<button type="button" class="btn small" data-s="anx-word" data-p="' + esc(p.id) + '"' + (trava || anxOcupa ? ' disabled' : '') + '>1 · Baixar o Word</button>' +
          '<label class="btn small sup-anx-up' + (trava2 || anxOcupa ? ' sup-anx-off' : '') + '"' + (falA && !trava ? ' title="' + falA + ': o PDF final só junta com todos"' : '') + '>2 · Enviar o PDF do Word<input type="file" accept="application/pdf,.pdf" data-anx-pdf="' + esc(p.id) + '"' + (trava2 || anxOcupa ? ' disabled' : '') + '></label>';
        var st = e.fase === 'erro' || velho || mq === 'marcas' ? '<span class="sup-anx-ic falta" aria-label="erro"></span>' : e.fim && (vst || mq) ? '<span class="sup-anx-ic" aria-label="esperando a lista do Drive">…</span>' : e.fim && !e.banco ? '<span class="sup-anx-ic" aria-label="' + (e.sobe ? 'enviando ao Drive' : 'guardado só neste aparelho') + '">…</span>' : e.fim ? '<span class="sup-anx-ic ok" aria-label="pronto">✓</span>' : e.fase === 'erro' ? '<span class="sup-anx-ic falta" aria-label="erro"></span>' : (cel ? '<span class="sup-anx-ic" aria-hidden="true">·</span>' : '<span class="sup-anx-ic">' + (e.fase === 'pdf' ? '2' : '1') + '</span>');   // v406 (C14): no celular não há os botões 1 e 2; o número não explicava nada
        var ok = e.fim && velho ? '<small class="sup-anx-arq sup-falta">' + esc(e.fim.nome) + ': os anexos ou os dados do relatório mudaram depois deste PDF (baixe o Word de novo e refaça)</small>' : e.fim ? '<small class="sup-anx-arq"><b>' + esc(e.fim.nome) + '</b> · ' + fimNum(e.fim.miolo) + ' + ' + fimNum(e.fim.anexo) + ' = ' + fimNum(e.fim.total) + ' p.' + (e.fim.word ? ' · no .zip vai o Word como saiu do site (o que foi mudado no Word aparece só no PDF)' : ' (o Word dele não está nesta aba: o .zip leva só o PDF)') + (vst ? ' · ' + (vst === 'lendo' ? 'conferindo a lista do Drive…' : 'a lista dos anexos está incompleta ou sem resposta do Drive: o PDF não sai até ela ficar certa') : cel ? '' : ' <button type="button" class="btn small" data-s="anx-baixa" data-p="' + esc(p.id) + '">Baixar</button>') + '</small>' : '';
        var det = e.fase === 'erro' ? '<small class="sup-anx-arq sup-falta">' + esc(e.erro) + '</small>' + (ok && !vst ? ok.replace('<small class="sup-anx-arq">', '<small class="sup-anx-arq">O de antes continua valendo: ') : ok)
          : e.fim ? ok + fimOnde(e, p.id, cel) + (mq === 'marcas' ? '<small class="sup-anx-arq sup-falta">Sobrou ' + e.fim.marcas.length + (e.fim.marcas.length === 1 ? ' marca' : ' marcas') + ' "a preencher" (pág. ' + esc(e.fim.marcas.map(function (x) { return x.pg; }).join(', ')) + '): corrija no Word e envie o PDF de novo. Este não vai para o pacote.</small>'
            : mq === 'sem' ? '<small class="sup-anx-arq sup-falta">As marcas "a preencher" não foram procuradas (o leitor de PDF não carregou). <button type="button" class="btn small" data-s="anx-mk" data-p="' + esc(p.id) + '"' + (anxOcupa ? ' disabled' : '') + '>Procurar as marcas</button></small>' : '')
          : e.fase === 'pdf' ? '<small class="sup-anx-arq">' + (e.anexo ? 'Word baixado com ' + e.anexo + (e.anexo === 1 ? ' página reservada' : ' páginas reservadas') + ' para os anexos' : 'Word baixado') + (e.marcas ? ' e ' + relMarcasTxt(e.marcas) : '') + '. ' + (e.falA ? (falA ? falA.charAt(0).toUpperCase() + falA.slice(1) + ': quando chegarem, baixe o Word de novo para o PDF final.' : 'Os anexos que faltavam chegaram: baixe o Word de novo para o PDF final.') : (e.marcas ? 'Complete as marcas no Word' : 'Abra no Word, confira') + ' e salve em PDF (Arquivo › Salvar como › PDF); depois envie esse PDF ' + (cel ? 'pelo computador.' : 'aqui.')) + (e.fimAnt ? ' O PDF de antes (' + esc(e.fimAnt) + ') saiu de um Word anterior e não vale mais.' : '') + '</small>'
          : trava ? '<small class="sup-anx-arq sup-cinza">' + esc(trava) + '</small>' : falA ? '<small class="sup-anx-arq sup-cinza">' + falA + (cel ? '' : ': o Word já sai, com a marca amarela no lugar; o PDF final espera os anexos') + '</small>' : '<small class="sup-anx-arq sup-cinza">' + (p.n ? p.n + (p.n === 1 ? ' anexo' : ' anexos') + ' prontos' : 'sem anexo: o PDF final é o do Word') + '</small>';
        if (cel && !e.fim && e.fase !== 'pdf') det += '<small class="sup-anx-arq sup-cinza">Word e PDF no computador.</small>';   // v406 (C14); na fase pdf a frase de cima já diz
      return { st: st, det: det, acoes: acoes, pronto: pronto };
    }
    // v421 (C5): onde está o PDF final (banco e Drive, para qualquer aparelho; ou só neste aparelho)
    function fimOnde(e, id, cel) {
      var dt = function (t) { var d = new Date(t); return isNaN(d) ? '' : d.toLocaleString('pt-BR').slice(0, 17); };
      if (e.sobe) return '<small class="sup-anx-arq sup-cinza" data-fim-sobe="' + esc(id + '|' + (relRef() || {}).n) + '">enviando ao Drive da medição' + (e.sobe !== 'começando' && e.sobe !== 'fila' ? ' · ' + esc(e.sobe) : '') + '…</small>';
      if (e.banco) return '<small class="sup-anx-arq sup-cinza">no Drive da medição · vale em qualquer aparelho · montado por ' + esc(e.banco.por || '—') + ' em ' + esc(dt(e.banco.em)) + (e.fim.blob ? '' : ' (os bytes vêm do Drive ao baixar)') + '</small>';
      return '<small class="sup-anx-arq sup-falta">guardado só neste aparelho' + (e.guardado ? ' (desde ' + esc(dt(e.guardado)) + ')' : '') + (e.sobeErr ? ': não foi ao Drive (' + esc(e.sobeErr) + ')' : '') + '.' +
        (e.fim.blob && !cel && anxPode() && api.medSupPdfPode && api.medSupPdfPode() && Array.isArray(e.fim.marcas) && !e.fim.marcas.length ? ' <button type="button" class="btn small" data-s="fim-sobe" data-p="' + esc(id) + '"' + (anxOcupa ? ' disabled' : '') + '>Enviar ao Drive</button>' : '') + '</small>';
    }
    function anxPdfHtml(rf, prods) {
      var cel = anxCel(), prontos = 0, h = '';
      prods.forEach(function (p) {
        var L = anxLinhaPdf(rf, p, cel), st = L.st, det = L.det, acoes = L.acoes; if (L.pronto) prontos++;
        h += '<li class="sup-anx-li">' + st + '<span class="sup-anx-t"><b>P' + esc(p.x[0]) + ' · ' + esc(p.x[1]) + '</b>' + det + '</span>' + acoes + '</li>';
      });
      return '<section class="sup-anx-g sup-anx-pdf"><h4 class="sup-sub">PDF final de cada relatório <small class="sup-cinza">miolo do Word + anexos, com o termo certo</small></h4>' +
        (cel ? '<p class="sup-nota">Juntar os PDFs só no computador: os anexos chegam a centenas de páginas.</p>' :
          '<p class="sup-nota">1) O site conta as páginas de cada anexo e entrega o Word com essas páginas reservadas (assim a numeração, o índice e o termo de encerramento já saem certos). 2) Abra no Word, confira, salve em PDF e envie aqui: o site põe cada página de anexo no lugar dela, com o cabeçalho e o rodapé do Word. Pronto, o PDF vai ao Drive da medição e vale em qualquer aparelho (o do engenheiro e o do Administrador).</p>') +
        fimBancoAviso(rf.n) +
        (anxOcupa ? '<p class="sup-nota" id="supAnxPdfProg" role="status">' + esc(anxOcupa) + '</p>' : '') +
        '<ul class="sup-anx">' + h + '</ul>' + (prontos && !cel ? '<p><button type="button" class="btn primary" data-s="anx-zip"' + (anxOcupa ? ' disabled' : '') + '>Baixar o .zip da ' + rf.n + 'ª (' + prontos + (prontos === 1 ? ' relatório' : ' relatórios') + ')</button></p>' : '') + '</section>';
    }
    // v446: quais contratos têm Produto 14 na medição, com o atalho para mudar
    function p14Linha(n) {
      var p = p14De(n); if (p.st === 'fixo' || p.st === 'lendo') return '';
      var l = p14IdsDe(p).map(function (id) { return 'P' + P14[id].cod + ' do CT ' + P14[id].ct.replace('ct-', ''); }), m = ((msD && msD.meds) || []).filter(function (x) { return x.n === n; })[0];
      return '<p class="sup-nota sup-p14-org">Produtos 14 da ' + n + 'ª: ' + (p.st === 'decidir' ? '<b class="sup-falta">contratos ainda não escolhidos</b>' : '<b>' + esc(l.join(' · ') || 'nenhum neste mês') + '</b>') +
        ' <button type="button" class="sup-lnk" data-s="pg" data-v="medsup">' + (api.pode() && !(m && m.estado === 'fechada') ? (p.st === 'decidir' ? 'Escolher em Nossa medição ›' : 'Mudar em Nossa medição ›') : 'Ver em Nossa medição ›') + '</button></p>';
    }
    function relProdPg(prod) {
      if (!REL_CTS[prod]) return tit('Relatórios', 'Relatório desconhecido.');
      msCarrega(); mesCarrega(); icmCarregaLista();
      var rf = relRef();
      if (P14[prod] && rf && p14Ids().indexOf(prod) < 0) return tit('Produto ' + P14[prod].cod + ' · ' + REL_TIT[prod] + ' · ' + rf.n + 'ª', 'Este relatório não entra na ' + rf.n + 'ª: o contrato não foi escolhido neste produto.', '<button type="button" class="btn small" data-s="pg" data-v="anx">‹ Relatórios e anexos</button>') + p14Linha(rf.n);
      if (!rf || !mesRows) return tit('Produto ' + (P14[prod] ? P14[prod].cod : prod) + ' · ' + REL_TIT[prod], rf ? mesEspera('Lendo a medição e os meses…') : 'Lendo a medição e os meses…');
      icmCarregaMes(rf.iso);
      if (prod === '01' && !window.SUP_LOGOS && !logosErr) carregaLogos().then(function () { if (f && f.isConnected && pg === 'rel:01') desenha('manter'); });   // v395 (N27): sem laço se falhar
      var avLogo = prod === '01' && logosErr && !window.SUP_LOGOS ? '<p class="sup-nota sup-falta">Não deu para carregar as marcas da Magna e da Enecon (' + esc(logosErr) + '): as tabelas saem sem elas. <button type="button" class="btn small" data-s="logos-rele">Tentar de novo</button></p>' : '';
      var bs = relBlocos(prod, rf.iso), cont = { auto: 0, copia: 0, falta: 0, igual: 0, anexo: 0, mao: 0 }, todos = [], pend = relPend(prod, rf);
      bs.forEach(function (x) { x.bl.forEach(function (b) { cont[b.st]++; todos.push([x, b]); }); });
      // v375 (melhoria 2): o que falta fora dos blocos (cadastros, ART, textos) aparece aqui também, com o caminho para resolver
      var pCad = pend.falta.filter(function (i) { return !i.bl; }).concat(pend.conferir.filter(function (i) { return !i.bl; }));
      var ajH = relZero(prod) && !todos.some(function (t) { return t[1].lendo; }) ? ajHtml(prod, rf, bs) : '';
      var porque = ajH + (pCad.length ? '<section class="sup-rel-aud"><h4 class="sup-sub">Fora dos blocos: ' + pCad.length + (pCad.length === 1 ? ' item' : ' itens') + ' de cadastro</h4><ul class="sup-rf">' + pCad.map(function (i) {
        var er = pend.falta.indexOf(i) >= 0;
        return '<li class="' + (er ? 'lar' : 'az') + '"><i aria-hidden="true">' + (er ? '!' : 'i') + '</i><span>' + esc(i.txt) + (i.ir ? ' <button type="button" class="btn small" data-s="pg" data-v="' + esc(i.ir) + '">Resolver ›</button>' : '') + '</span></li>';
      }).join('') + '</ul></section>' : '');
      var sel = relSel[prod] && todos.filter(function (t) { return t[0].k3 + ':' + t[1].k === relSel[prod]; })[0] || todos.filter(function (t) { return t[1].st === 'falta'; })[0] || todos[0];
      var col = bs.map(function (x) {
        return '<div class="sup-rb-ct"><span class="sup-ct"><i style="background:' + api.ctCor(x.c) + '"></i><b>' + esc(numCt(x.c)) + '</b></span><small>' + esc(emp(x.c)) + '</small></div>' + x.bl.map(function (b) {
          var on = sel && sel[0] === x && sel[1] === b, e = EST_REL[b.st];
          return '<button type="button" class="sup-rb' + (on ? ' on' : '') + '" data-s="rel-bl" data-p="' + prod + '" data-v="' + esc(x.k3 + ':' + b.k) + '"' + (on ? ' aria-current="true"' : '') + '><span><b>' + esc(b.nome) + '</b><small>' + esc(b.det) + '</small></span><span class="sup-sel ' + e[1] + '">' + (b.rot || e[0]) + '</span></button>';
        }).join('');
      }).join('');
      var prev = '';
      if (sel) {
        var b = sel[1], c = sel[0].c;
        prev = '<div class="sup-rb-pg"><div class="sup-rb-pt">' + esc(numCt(c)) + ' · ' + esc(b.nome) + '</div>' +
          (b.m ? '<div class="sup-rb-tab">' + modHtml(b.m) + '</div>' : b.svg ? '<div class="sup-rb-svg">' + b.svg + '</div>' : b.html ? '<div class="sup-rb-txt sup-txt-prev">' + b.html + '</div>' : b.st === 'anexo' ? '<p class="sup-nota">' + esc(b.det) + '. No Word do miolo fica uma marca "[Anexo · …]" no lugar das páginas; o PDF final junta as páginas do mês ali.</p>' : b.txt ? '<p class="sup-rb-txt">' + esc(b.txt) + '</p>' :
            '<p class="sup-nota">' + (b.st === 'igual' ? 'Este bloco fica como está no Word do mês anterior: ' + esc(b.det) + '.' : esc(b.det)) + '</p>') + '</div>';
        if (b.dec) prev = (b.k === 'chuvaAnt' ? chuvaAntCx(c, rf.iso) : chuvaDecide(c, rf.iso, bs)) + prev;   // v439
        if (prod === '02' && b.k === 'dren') prev = '<div class="sup-rb-lado">' + prev + relIcmLado(c, rf.iso) + '</div>';
      }
      var mod = relModelo[prod], res = relRes[prod], trL = relTrava(prod, bs), trv = trL.length, nF = cont.falta + trv, nM = cont.falta + cont.mao;
      var zero = relZero(prod), pode = (mod || zero) && !(zero ? trv : nF) && !relGera;   // v447: do zero, o que falta sai marcado
      var cte = relCorteData();
      var corte = !relPassado() || !REL_CORTE[prod] ? '' : '<div class="sup-rb-corte"><label class="sup-rb-mes">Dados do SIAC <select data-rel-corte="modo" aria-label="Dados do SIAC">' +
        '<option value="epoca"' + (relCorte.modo === 'epoca' ? ' selected' : '') + '>Retrato da época</option><option value="hoje"' + (relCorte.modo === 'hoje' ? ' selected' : '') + '>SIAC de hoje</option></select></label>' +
        (relCorte.modo === 'epoca' ? '<label class="sup-rb-mes">medições processadas até <input type="date" data-rel-corte="data" value="' + esc(cte) + '"></label>' : '') +
        '<span class="sup-cinza">' + (relCorte.modo === 'epoca' ? 'como a equipe viu no fechamento: medições processadas no SIAC depois dessa data ficam de fora' : 'tudo desta competência que o SIAC tem hoje, inclusive o processado depois') + '.' + (function () { var rt = relRef() && retratoDe(relRef().iso); return rt ? ' Retrato guardado no fechamento em ' + dBr(rt.corte) + ' por ' + esc(rt.por || '') + (prod === '01' ? ': no retrato da época o empenho é o daquele dia.' : '.') : prod === '01' ? ' Esta medição foi fechada antes do retrato guardado (v376): o empenho é o da última consulta.' : ''; })() + '</span></div>';
      var topo = corte + '<div class="sup-rb-topo"><span class="sup-rb-mes">Relatório da <b>' + rf.n + 'ª · ' + esc(mesNome(rf.iso, true)) + '</b> <small class="sup-cinza">(troque no seletor Medição)</small></span>' +
        (zero ? '' : '<label class="btn sup-up">' + (mod ? 'Trocar o Word modelo' : 'Escolher o Word da ' + (rf.n - 1) + 'ª (modelo)') + '<input type="file" accept=".docx,application/vnd.openxmlformats-officedocument.wordprocessingml.document" data-rel-mod="' + prod + '"></label>') +
        (zero ? '' : '<button type="button" class="btn" data-s="rel-word" data-p="' + prod + '" data-v="img"' + (pode ? '' : ' disabled') + '>' + (relGera === 'img' ? 'Montando…' : 'Baixar Word · tabelas em imagem') + '</button>') +
        '<button type="button" class="btn primary" data-s="rel-word" data-p="' + prod + '" data-v="tab"' + (pode ? '' : ' disabled') + '>' + (relGera === 'tab' ? 'Montando…' : zero ? 'Baixar Word' : 'Baixar Word · tabelas do Word') + '</button></div>' +
        '<p class="sup-nota">' + (zero ? 'O site escreve o relatório inteiro, do zero: capa, folha de rosto, índice, capítulos, cabeçalho com as marcas, rodapé e termo de encerramento. Não precisa de Word modelo. ' : mod ? 'Modelo: <b>' + esc(mod.name) + '</b> (' + (mod.size / 1048576).toFixed(1).replace('.', ',') + ' MB). ' : 'O modelo é o Word do mês anterior, do jeito que foi enviado: o site troca só o que muda e deixa o resto como está. O arquivo não é guardado. ') +
        (zero && trL.erro ? '<b class="sup-falta">Não deu para ler do banco: ' + esc(trL.join('; ')) + '.</b> <button type="button" class="btn small" data-s="anx-tenta">Tentar de novo</button>'
          : zero && trv ? '<b class="sup-falta">O Word libera quando terminar a leitura (' + trv + (trv === 1 ? ' item ainda não lido).</b>' : ' itens ainda não lidos).</b>')
          : zero && nM ? '<b class="sup-falta">O Word sai mesmo com falta:</b> ' + (nM === 1 ? '1 bloco vai' : nM + ' blocos vão') + ' com a marca amarela "[A preencher no Word]" no lugar. O PDF que ainda tiver marca não entra no pacote.'
          : nF ? '<b class="sup-falta">O Word libera quando não faltar nada (' + nF + ' ' + (nF === 1 ? 'bloco' : 'blocos') + ' em âmbar).</b>' : mod || zero ? 'Pronto para montar.' : '') + '</p>';
      var rsd = '';
      if (res && res.erro) rsd = '<p class="sup-nota sup-falta">Não deu para montar: ' + esc(res.erro) + '.</p>';
      else if (res && res.r) {
        rsd = '<section class="sup-rel-aud"><h4 class="sup-sub">Montado · ' + esc(res.nome) + '</h4><ul class="sup-rf">' +
          res.r.marcas.map(function (t) { return '<li class="lar"><i aria-hidden="true">!</i><span>Corrigido: ' + esc(t) + '</span></li>'; }).join('') +
          res.r.avisos.map(function (t) { return '<li class="az"><i aria-hidden="true">i</i><span>' + esc(t) + '</span></li>'; }).join('') +
          res.r.trocas.map(function (t) { return '<li class="ok"><i aria-hidden="true">✓</i><span>' + esc(t) + '</span></li>'; }).join('') +
          '</ul><p class="sup-nota">Ao abrir, o Word pergunta se atualiza os campos: responda Sim para o sumário e o termo de encerramento contarem as páginas.</p></section>';
      }
      return tit('Produto ' + (P14[prod] ? P14[prod].cod : prod) + ' · ' + REL_TIT[prod] + ' · ' + rf.n + 'ª', todos.length + ' blocos · ' + cont.auto + ' automáticos, ' + cont.copia + ' copiados, ' + (relZero(prod) ? '' : cont.igual + ' ficam como no mês anterior, ') + (cont.anexo ? cont.anexo + ' vão como anexo · ' : '') +
        '<b class="' + (pend.falta.length ? 'sup-falta' : '') + '">' + (pend.falta.length ? pend.falta.length + (pend.falta.length === 1 ? ' falta' : ' faltam') : 'nada falta') + '</b>' + (pend.conferir.length ? ', ' + pend.conferir.length + ' para conferir' : '') + ' (a mesma conta da lista e do Pacote)',
          '<button type="button" class="btn small" data-s="pg" data-v="anx">‹ Relatórios e anexos</button>') +
        avLogo +   // v395 (N27)
        topo + porque + '<div class="sup-rb-g"><nav class="sup-rb-col" aria-label="Blocos do relatório">' + col + '</nav><div class="sup-rb-c">' + prev + '</div></div>' + rsd;
    }
    function tit(t, d, bts) { return '<div class="sup-h"><div><h3>' + esc(t) + '</h3>' + (d ? '<p>' + d + '</p>' : '') + '</div>' + (bts || '') + '</div>'; }
    function geral() {
      var cs = lista(), compl = cs.filter(function (c) { var x = cheios(c); return x.n === x.t; }).length, cons = cs.filter(api.conserva);
      var kmOk = cons.filter(function (c) { return String(val(c, 'kmRelIni')).trim() && String(val(c, 'kmRelFim')).trim(); }).length;
      var semFiscal = cs.filter(function (c) { return !String(val(c, 'fiscal')).trim(); }).map(api.ctNumero);
      var md = api.medicoes();
      var cartao = function (t, n, d, ir) { return '<button type="button" class="sup-card" data-s="pg" data-v="' + ir + '"><b>' + esc(t) + '</b><strong>' + esc(n) + '</strong><span>' + d + '</span></button>'; };
      return tit('Visão geral', 'O que a supervisora já tem no site para montar a medição. ' + (api.pode() ? 'Você pode editar.' : 'Só leitura: quem edita é o Administrador, o engenheiro ou o auxiliar.'),
        md ? '<button type="button" class="btn" data-s="med">Medições do 393 ›</button>' : '') +
        '<div class="sup-cards">' +
        cartao('Nossa medição', msD && msUlt() ? 'Boletim do mês' : 'medição da supervisora', msResumo(), 'medsup') +
        cartao('Relatórios', 'Produtos 01, 02, 05A, 05B, 07, 08A, 08B e os 14', 'o site monta o Word a partir do enviado no mês anterior (os 14, do zero); o 06, o 13, o 15E e os 17 são feitos fora do site e entram no Pacote como PDF', 'rel') +   // v336, v350
        cartao('Previsto e realizado', pvTodos().length + ' contratos', 'acompanhamento financeiro, BDP e Curva S · até a medição que escolher', 'prev') +
        cartao('Fichas dos contratos', compl + ' de ' + cs.length + ' completas', (semFiscal.length ? 'Sem fiscal: ' + esc(semFiscal.join(', ')) : 'Todos com fiscal') + ' · km nos relatórios: ' + kmOk + ' de ' + cons.length + ' · lista mestra', 'fichas') +
        cartao('Equipe da supervisora', eqAtual().pessoas.length + ' pessoas', eqAtual().dips.length + ' DIPs por mês · Magna e Enecon', 'equipe') +
        cartao('Equipes das construtoras', mesNome(mesSel), mesResumo(), 'constr') +
        cartao('Avaliações e check lists', mesNome(mesSel), 'notas de 0 a 3 e os check lists geral, de drenagem e ambiental (Produto 02)', 'aval') +
        cartao('ICM', mesNome(mesSel), icmResumo(), 'icm') +
        cartao('Chuva (SIAC)', mesNome(mesSel), 'pluviometria de cada contrato', 'siac') +
        cartao('Textos-modelo', mesNome(mesSel), 'serviços executados, componente ambiental, OAE e o texto técnico dos 14, a partir do mês anterior', 'textos') +
        cartao('ART e certidões', 'da supervisora', 'ART do contrato e certidões com a validade de cada uma', 'art') + '</div>' +
        '';   // v397 (C18): a caixa "Nas próximas versões" estava desatualizada (o Pacote e o PDF final já existem)
    }
    function mesResumo() {
      mesCarrega();
      if (!mesRows) return 'equipe, avaliação e check list de cada contrato';
      var com = supCts(mesSel).filter(function (cid) { return comecouEm(cid, mesSel); }), ok = com.filter(function (cid) { return !mesFalta(cid, mesRow(cid, mesSel).dados).length; }).length;
      return com.length ? ok + ' de ' + supCts(mesSel).length + ' contratos conferidos' : 'ainda não começou · equipe, avaliação e check list';
    }
    function fichas() {
      var cs = lista();
      var lin = cs.map(function (c) {
        var x = cheios(c), fz = String(val(c, 'fiscal')).trim(), rs = String(val(c, 'resp')).trim();
        return '<tr data-s="pg" data-v="ficha:' + esc(c.id) + '" tabindex="0"><td><span class="sup-ct"><i style="background:' + api.ctCor(c) + '"></i><b>' + esc(api.ctNumero(c) || api.ctNome(c)) + '</b></span><small>' + esc(api.ctNome(c)) + '</small></td>' +
          '<td>' + esc(c.executora || '') + '</td><td>' + (fz ? esc(fz) : '<em class="sup-falta">a preencher</em>') + '</td><td>' + (rs ? esc(rs) : '<em class="sup-falta">a preencher</em>') + '</td>' +
          '<td class="n">' + esc(dBr(prazo(c, 'exec'))) + (prazoInfo(c, 'exec').siac && prazoInfo(c, 'exec').data && !prazoInfo(c, 'exec').deSiac ? '<small class="sup-orig" title="' + esc(prazoNota(c, 'exec')) + '">fora do SIAC</small>' : '') + '</td><td class="n"><span class="sup-sel' + (x.n === x.t ? ' ok' : '') + '">' + x.n + ' de ' + x.t + '</span></td></tr>';
      }).join('');
      return tit('Fichas dos contratos', 'Uma por contrato. O que vem do SIAC continua vindo do SIAC (prazos e valores); o resto é cadastrado uma vez e cada troca fica guardada. Toque num contrato para abrir a ficha.',
          '<button type="button" class="btn primary" data-s="pg" data-v="mestra">Gerar a lista mestra</button>') +
        '<p class="sup-desliza">Deslize a tabela para o lado para ver todas as colunas.</p><div class="sup-tab sup-fichas sup-fix1"><table><thead><tr><th>Contrato</th><th>Empresa</th><th>Fiscal</th><th>Responsável técnico</th><th class="n">Término da execução</th><th class="n">Ficha</th></tr></thead><tbody>' + lin + '</tbody></table></div>' +
        '<div class="sup-kmrel">' + kmRel() + '</div>';   // v336: sup-sub punha tudo em maiúsculas
    }
    function siacHtml(c) {
      var xs = [['Nº do contrato', c.numero || ''], ['Empresa executora', c.executora || ''], ['Km do contrato', c.kmIniContrato != null ? km(c.kmIniContrato) + ' a ' + km(c.kmFimContrato) : c.kmIni != null ? km(c.kmIni) + ' a ' + km(c.kmFim) : ''],
        ['Início dos serviços', dBr(prazo(c, 'ini')), prazoNota(c, 'ini')], ['Fim da execução', dBr(prazo(c, 'exec')), prazoNota(c, 'exec')], ['Fim da vigência', dBr(prazo(c, 'vig')), prazoNota(c, 'vig')],
        ['PI inicial', valor(c, 'ini') != null ? dinheiro(valor(c, 'ini')) : ''], ['PI vigente', valor(c, 'vig') != null ? dinheiro(valor(c, 'vig')) : '']];
      // v370: o resto da ficha do SIAC que não tem campo no cadastro
      var fs = fichaSiac(c) || {}, dup = function (a, b) { return a && b ? a + ' (substituto: ' + b + ')' : a || (b ? b + ' (substituto)' : ''); };
      if (fs.situacao) xs.push(['Situação no SIAC', fs.situacao, 'SIAC']);
      if (fs.dias_execucao) xs.push(['Prazo de execução', fs.dias_execucao + ' dias' + (fs.prazo_inicial ? ' (' + fs.prazo_inicial + ' iniciais' + (fs.dias_prorrogados ? ' + ' + fs.dias_prorrogados + ' prorrogados' : '') + (fs.dias_paralisados ? '; ' + fs.dias_paralisados + ' paralisados' : '') + ')' : ''), 'SIAC']);
      if (fs.gestor || fs.gestor_sub) xs.push(['Gestor do contrato', dup(fs.gestor, fs.gestor_sub), 'SIAC']);
      if (fs.fiscal_adm || fs.fiscal_adm_sub) xs.push(['Fiscal administrativo', dup(fs.fiscal_adm, fs.fiscal_adm_sub), 'SIAC']);
      if (fs.tipo_intervencao) xs.push(['Tipo de intervenção', fs.tipo_intervencao, 'SIAC']);
      return '<div class="sup-grid">' + xs.map(function (x) { var o = x.length > 2 ? x[2] : 'site / SIAC'; return '<div class="sup-f ro"><span>' + esc(x[0]) + '</span><b>' + (x[1] ? esc(x[1]) : '<em class="sup-falta">não há no site</em>') + '</b><small class="sup-orig' + (o && o !== 'SIAC' && o !== 'site / SIAC' ? '' : ' az') + '">' + esc(o || 'site / SIAC') + '</small></div>'; }).join('') + '</div>';
    }
    function ficha(c) {
      if (!c) return tit('Ficha', 'Contrato não encontrado.');
      msCarrega();   // (Neon, 6ª) o "vale desde" parte da medição em montagem
      var ed = api.pode(), cs = camposDe(c);
      var campos = cs.map(function (x) {
        var h = hist(c, x[0]), at = h.length ? h[h.length - 1] : null, ant = h.slice(0, -1).reverse();
        var id = 'sf-' + x[0];
        return '<div class="sup-f"><label for="' + id + '">' + esc(x[1]) + '</label>' +
          (ed ? '<input id="' + id + '" data-sf="' + x[0] + '" type="text" value="' + esc(at ? at.v : '') + '" placeholder="' + esc(valSiac(c, x[0]) ? 'SIAC: ' + valSiac(c, x[0]) : (x[2] || '')) + '" autocomplete="off">' +
            '<span class="sup-desde"><label>vale desde <input type="date" data-sd="' + x[0] + '" value="' + esc(at && at.desde ? at.desde : '') + '"></label></span>'
            : '<b>' + (at && at.v ? esc(at.v) : valSiac(c, x[0]) ? esc(valSiac(c, x[0])) + ' <small class="sup-orig az">SIAC</small>' : '<em class="sup-falta">a preencher</em>') + '</b>') +
          (at ? '<small class="sup-orig">' + esc((at.fonte || 'cadastro') + (at.desde ? ' · desde ' + dBr(at.desde) : '') + (at.por ? ' · ' + at.por : '')) + '</small>' : '') +
          (function () {   // v370: o valor da ficha do SIAC; vale quando o campo está vazio
            var sv = valSiac(c, x[0]), dg = at ? String(at.v || '').trim() : '';
            if (!sv) return '';
            if (!dg) return ed ? '<small class="sup-orig az">vazio: vale o do SIAC, ' + esc(sv) + '</small>' : '';
            return dg.replace(/\s/g, '') === sv.replace(/\s/g, '') ? '' : '<small class="sup-orig">no SIAC: ' + esc(sv) + '</small>';
          })() +
          (ant.length ? '<details class="sup-hist"><summary>Histórico (' + ant.length + ')</summary>' + ant.map(function (y) {
            return '<div>' + esc(y.v || '(vazio)') + ' <small>' + esc((y.desde ? 'desde ' + dBr(y.desde) : 'sem data') + ' · ' + (y.fonte || 'cadastro') + (y.por ? ' · ' + y.por : '')) + '</small></div>';
          }).join('') + '</details>' : '') + '</div>';
      }).join('');
      var prev = api.conserva(c) ? '<div class="sup-prev"><b>Como o km sai no relatório</b><p>' + esc(kmTexto(c)) + '</p></div>' : '';
      prev += c.id === 'ct-393' ? '' : fiProdsHtml(c, ed);
      return tit(api.ctNome(c) + ' · ficha', esc(api.ctNumero(c) + ' · ' + tipoTxt(c)), '<button type="button" class="btn" data-s="pg" data-v="fichas">‹ Fichas</button>') +
        '<h4 class="sup-sub">Do SIAC, já no site</h4>' + siacHtml(c) +
        '<h4 class="sup-sub">Do cadastro</h4>' + (ed ? '<p class="sup-nota">Mudou de verdade (novo fiscal, aditivo, ART nova)? Troque o valor e a data em "vale desde": o anterior fica no histórico. Só corrigindo um erro de digitação? Troque o valor e deixe a data como está.</p>' : '') +
        '<div class="sup-grid">' + campos + '</div>' + prev +
        (ed ? '<div class="sup-pe"><span class="sup-st" role="status"></span><button type="button" class="btn" data-s="pg" data-v="fichas">Cancelar</button><button type="button" class="btn primary" data-s="gravar" data-cid="' + esc(c.id) + '">Salvar a ficha</button></div>' : '');
    }
    // v376 (melhoria 14): a seção "Produtos e vigência na supervisão" da ficha
    function fiProdsHtml(c, ed) {
      var a = artRef(), iso = a ? a.ref + '-01' : mesPadrao(), pd = prodsFi(c, iso), hP = hist(c, 'supProds'), lim = fimMes(iso), at = hP.filter(function (x) { return !x.desde || x.desde <= lim; }).pop() || null, fim = valEm(c, 'supFim', null) || '';
      var nota = pd.ficha ? 'Da ficha' + (at ? ' · desde ' + esc(at.desde ? dBr(at.desde) : 'sempre') + (at.por ? ' · ' + esc(at.por) : '') : '') + '.'
        : 'Ainda sem esta parte na ficha: o site usa a lista fixa da 46ª. Marque e salve para a ficha passar a mandar.';
      var hs = hP.filter(function (x) { return x !== at; }).reverse();   // (Neon, 6ª) inclusive a agendada para mês futuro
      return '<h4 class="sup-sub">Produtos e vigência na supervisão</h4><p class="sup-nota">Em quais relatórios do 393 este contrato entra a partir de ' + esc(mesNome(iso)) + '. ' + nota + '</p>' +
        '<div class="sup-fprods">' + PRODS_FI.map(function (p) {
          var on = pd.l.indexOf(p) >= 0;
          return ed ? '<label><input type="checkbox" data-sp="' + p + '"' + (on ? ' checked' : '') + '> P' + esc(p) + ' <small class="sup-cinza">' + esc(REL_TIT[p] || '') + '</small></label>'
            : '<span class="sup-sel ' + (on ? 'ok' : 'cz') + '">P' + esc(p) + (on ? '' : ' · não entra') + '</span>';
        }).join('') + '</div>' +
        (ed ? '<div class="sup-fprods-d"><label>vale desde <input type="month" data-sp="desde" value="' + esc(iso.slice(0, 7)) + '"></label><label>último mês na supervisão <input type="month" data-sp="fim" value="' + esc(fim) + '"></label><small class="sup-cinza">vazio = contrato segue na supervisão</small></div>'
          : fim ? '<p class="sup-nota">Último mês na supervisão: ' + esc(mesNome(fim + '-01')) + '.</p>' : '') +
        (hs.length ? '<details class="sup-hist"><summary>Histórico (' + hs.length + ')</summary>' + hs.map(function (y) { return '<div>' + esc((y.v ? String(y.v).split(',').map(function (p) { return 'P' + p; }).join(', ') : 'nenhum relatório')) + ' <small>' + esc((y.desde && y.desde > lim ? 'agendado para ' + dBr(y.desde) : y.desde ? 'desde ' + dBr(y.desde) : 'sem data') + (y.por ? ' · ' + y.por : '')) + '</small></div>'; }).join('') + '</details>' : '');
    }
    // o km no texto do relatório: o do contrato e, se a série dos relatórios for outra, ela entre parênteses ("os dois", 08/12)
    function kmTexto(c, ki, kf) {
      var a = c.kmIniContrato != null ? c.kmIniContrato : c.kmIni, b = c.kmFimContrato != null ? c.kmFimContrato : c.kmFim;
      var ri = kmN(ki != null ? ki : val(c, 'kmRelIni')), rf = kmN(kf != null ? kf : val(c, 'kmRelFim'));
      var t = 'com início no Km ' + km(a) + ' e término no Km ' + km(b);
      if (ri != null && rf != null && isFinite(ri) && isFinite(rf) && (Math.abs(ri - a) > 0.001 || Math.abs(rf - b) > 0.001)) t += ' (Km ' + km(ri) + ' ao Km ' + km(rf) + ' nos relatórios anteriores)';
      return '… ' + t + ', tendo sua extensão de ' + km(Math.round((b - a) * 100) / 100) + ' Km na BR 230/PA …';
    }
    function kmRel() {
      var cs = lista().filter(api.conserva);
      var lin = cs.map(function (c) {
        var a = c.kmIniContrato != null ? c.kmIniContrato : c.kmIni, b = c.kmFimContrato != null ? c.kmFimContrato : c.kmFim;
        var ri = val(c, 'kmRelIni'), rf = val(c, 'kmRelFim'), dif = ri && rf && (Math.abs(kmN(ri) - a) > 0.001 || Math.abs(kmN(rf) - b) > 0.001);
        return '<tr data-s="pg" data-v="ficha:' + esc(c.id) + '" tabindex="0"><td><span class="sup-ct"><i style="background:' + api.ctCor(c) + '"></i><b>' + esc(api.ctNumero(c)) + '</b></span></td><td><b>' + km(a) + ' a ' + km(b) + '</b></td>' +
          '<td>' + (ri && rf ? esc(ri + ' a ' + rf) + (dif ? ' <span class="sup-sel lar">diferente</span>' : '') : '<em class="sup-falta">a preencher</em>') + '</td><td class="sup-cinza">' + (c.kmIni != null ? km(c.kmIni) + ' a ' + km(c.kmFim) : '') + '</td></tr>';
      }).join('');
      var ex = cs.filter(function (c) { return val(c, 'kmRelIni') && val(c, 'kmRelFim'); })[0] || cs[0];
      return tit('Km nos relatórios: "os dois"', 'O km do contrato e, entre parênteses, a série que os relatórios enviados usam. Quando as duas são iguais, o parêntese não aparece. Toque num contrato para mudar.') +
        '<p class="sup-desliza">Deslize a tabela para o lado para ver todas as colunas.</p><div class="sup-tab sup-fix1"><table><thead><tr><th>Contrato</th><th>Km do contrato</th><th>Série dos relatórios</th><th>Km Atualizado (SNV)</th></tr></thead><tbody>' + lin + '</tbody></table></div>' +
        (ex ? '<div class="sup-prev"><b>Exemplo · ' + esc(api.ctNumero(ex)) + '</b><p>' + esc(kmTexto(ex)) + '</p></div>' : '');
    }
    var COLS = ['BR', 'TIPO DE CONTRATO', 'INICIAL', 'FINAL', 'EXTENSÃO', 'Nº CONTRATO', 'CONTRATADA', 'PRAZO (DIAS)', 'INÍCIO', 'TÉRMINO', 'FISCAL', 'RESP. TÉCNICO'];
    function mestraLinhas() {
      return lista().map(function (c) {
        var a = c.kmIniContrato != null ? c.kmIniContrato : c.kmIni, b = c.kmFimContrato != null ? c.kmFimContrato : c.kmFim, ini = prazo(c, 'ini'), fim = prazo(c, 'exec');
        return ['BR-230', tipoTxt(c).toUpperCase(), km(a), km(b), a != null && b != null ? km(Math.round((b - a) * 100) / 100) : '', String(c.numero || ''),
          String(c.executora || '').split(' (')[0].toUpperCase(), dias(ini, fim), dBr(ini), dBr(fim), String(val(c, 'fiscal') || ''), String(val(c, 'resp') || '')];
      });
    }
    function mestra() {
      var l = mestraLinhas(), falta = l.filter(function (r) { return !r[8] || !r[9] || !r[10]; }).length;
      var d = new Date(), mes = MESES[d.getMonth()] + ' de ' + d.getFullYear();
      return tit('Lista mestra', 'A tabela "Identificação dos contratos supervisionados" do Produto 01, feita das fichas e dos prazos confirmados do site (' + esc(mes) + '). ' +
        (falta ? '<b>' + falta + ' contrato' + (falta > 1 ? 's' : '') + ' com dado faltando</b> (em âmbar).' : 'Nada faltando.'),
        '<button type="button" class="btn" data-s="pg" data-v="fichas">‹ Fichas</button><button type="button" class="btn" data-s="copiar">Copiar a tabela</button>') +
        '<div class="sup-tab sup-mestra"><table><thead><tr>' + COLS.map(function (x) { return '<th>' + esc(x) + '</th>'; }).join('') + '</tr></thead><tbody>' + l.map(function (r) {
          return '<tr>' + r.map(function (x, i) { return '<td' + (!x && i >= 7 ? ' class="vaz"' : '') + '>' + esc(x || '—') + '</td>'; }).join('') + '</tr>';
        }).join('') + '</tbody></table></div><p class="sup-nota">Copiar leva a tabela para colar no Word ou no Excel. O término é o fim da execução confirmado no site (com os aditivos), e não o do contrato original.</p>';
    }

    // ---------------- equipe da supervisora, assinaturas e DIPs (v306, Sup 7)
    // ct-393.dados.equipeSup = { pessoas: [{id, nome, empresa: magna|enecon, local, funcao, campo}], dips: [{p, prod}] (na ordem do relatório),
    //   produtos: {cód: título}, empresas: {magna|enecon: {nome, cnpj, end}}, equip: [{nome, qtd}], local, fonte, por, em }
    // A imagem da assinatura fica à parte (tabela sup_assinaturas): só o Administrador vê e troca.
    var eqR = null, eqSujo = false, assin = null, assinErr = '', assinVai = false, imgs = {}, dipVer = null, dipCfg = null, dipAuto = true;
    var OBJETO = 'EXECUÇÃO DE SERVIÇOS TÉCNICOS ESPECIALIZADOS DE SUPERVISÃO E APOIO À FISCALIZAÇÃO NA EXECUÇÃO DAS AÇÕES DE MANUTENÇÃO E RESTAURAÇÃO RODOVIÁRIA, SOB A JURISDIÇÃO DA SUPERINTENDENCIA REGIONAL DO DNIT NO ESTADO DO PARÁ.';
    function eqVazia() { return { pessoas: [], dips: [], produtos: {}, empresas: {}, equip: [] }; }
    function eqAtual() {
      var c = api.sup393 && api.sup393(), e = c && c.equipeSup && typeof c.equipeSup === 'object' ? c.equipeSup : null;
      if (!e) return eqVazia();
      return { pessoas: Array.isArray(e.pessoas) ? e.pessoas : [], dips: Array.isArray(e.dips) ? e.dips : [], produtos: e.produtos || {}, empresas: e.empresas || {},
        equip: Array.isArray(e.equip) ? e.equip : [], ultima: e.ultima || null, local: e.local || 'Altamira – Pará', fonte: e.fonte || '', por: e.por || '', em: e.em || '' };
    }
    function eqT() { return eqR || eqAtual(); }
    function pessoa(e, id) { return e.pessoas.filter(function (p) { return p.id === id; })[0] || null; }
    function prodsDe(e, id) { return e.dips.filter(function (d) { return d.p === id; }).map(function (d) { return d.prod; }); }
    function codigos(e) { return Object.keys(e.produtos).sort(function (a, b) { return a.localeCompare(b, 'pt', { numeric: true }); }); }
    function empNome(e, k) { var x = e.empresas[k]; return x ? x.nome : ''; }
    // a medição do mês anterior (46ª = maio/2026), o período e a data (dia 1 do mês seguinte), editáveis na tela
    var MES_EXT = MESES;
    // a seguinte à última enviada (equipeSup.ultima = {n, ini}; na falta, a 46ª de maio/2026): mês seguinte, data no dia 1 do outro
    // v342: a última enviada é a última fechada em Nossa medição; equipeSup.ultima fica só de reserva (ninguém a atualizava)
    function ultEnv() { msCarrega(); var m = msUlt(); return m ? { n: m.n, ini: String(m.ref || m.ini || '').slice(0, 7) + '-01' } : eqAtual().ultima || {}; }
    function cfgPadrao() {
      // v343: com a medição em andamento em Nossa medição, a DIP usa o número e o período dela (o período pode ter sido mudado lá)
      var aw = artRef(), rr = msRasc() || (msR && msR.novo ? msR : null) || (aw && ((msD && msD.meds) || []).filter(function (m) { return m.n === aw.n; })[0]);   // v389 (Neon): a medição de trabalho, também a fechada ainda não entregue
      if (rr && rr.ini && rr.fim) {
        var ri = String(rr.ini).slice(0, 10), rf = String(rr.fim).slice(0, 10), fy = Number(rf.slice(0, 4)), fm = Number(rf.slice(5, 7)) + 1; if (fm > 12) { fm = 1; fy++; }
        return { n: String(rr.n), ini: ri, fim: rf, data: fy + '-' + String(fm).padStart(2, '0') + '-01' };
      }
      var u = ultEnv(), un = Number(u.n) || 46, um = /^(\d{4})-(\d{2})/.exec(u.ini || '') || [0, '2026', '05'];
      var py = Number(um[1]), pm = Number(um[2]) + 1; if (pm > 12) { pm = 1; py++; }
      var fim = new Date(py, pm, 0).getDate(), dy = pm === 12 ? py + 1 : py, dm = pm === 12 ? 1 : pm + 1;
      return { n: String(un + 1), ini: py + '-' + String(pm).padStart(2, '0') + '-01', fim: py + '-' + String(pm).padStart(2, '0') + '-' + String(fim).padStart(2, '0'),
        data: dy + '-' + String(dm).padStart(2, '0') + '-01' };
    }
    function dataExt(iso) { var m = /^(\d{4})-(\d{2})-(\d{2})/.exec(iso || ''); return m ? m[3] + ' de ' + MES_EXT[Number(m[2]) - 1] + ' de ' + m[1] : ''; }
    // (Sol, 12ª rodada) a lista das assinaturas lida agora (só o Administrador as vê), antes do Word e na reconferência
    function assinFresca() {
      if (!api.assinLista || !api.admin || !api.admin()) return Promise.resolve();
      return api.assinLista().then(function (r) { assin = {}; (r || []).forEach(function (x) { assin[x.pessoa] = x; }); assinErr = ''; });
    }
    // (Sol, 14ª rodada) o que este módulo guarda em memória e entra nos relatórios, lido de novo do banco antes do Word e em toda
    // reconferência (junção, Baixar, .zip): assinaturas, ICM (o mês e os outros meses já lidos, e a lista), os meses das construtoras
    // (sup_mes) e a medição da supervisora. Falhou uma leitura: a saída fica bloqueada com o aviso na linha
    function dadosFrescos(iso) {
      var ps = [assinFresca()];
      if (api.icmLer) {
        var ms = Object.keys(icmMes); if (iso && ms.indexOf(iso) < 0) ms.push(iso);
        ms.forEach(function (m) { ps.push(api.icmLer(m).then(function (r) { var o = {}; (r || []).forEach(function (x) { o[x.tipo] = x; }); icmMes[m] = o; delete icmMesErr[m]; })); });
        ps.push(api.icmLer(null).then(function (r) { icmLista = r || []; icmListaErr = false; icmErr = ''; }));
        // v447 (Neon): os meses que falharam também são relidos; se falharem de novo, continuam marcados e só travam o relatório que os usa
        Object.keys(icmMesErr).forEach(function (m) { if (icmMesErr[m] && ms.indexOf(m) < 0) ps.push(api.icmLer(m).then(function (r) { var o = {}; (r || []).forEach(function (x) { o[x.tipo] = x; }); icmMes[m] = o; delete icmMesErr[m]; }, function () { })); });
      }
      if (api.mesLer) ps.push(api.mesLer().then(function (r) { var o = {}; (r || []).forEach(function (x) { o[x.contrato + '|' + String(x.mes).slice(0, 10)] = x; }); mesRows = o; mesErr = ''; mesLeu = true; }));   // (Neon, 6ª)
      if (api.medSupLer) ps.push(api.medSupLer().then(function (r) { if (r) msD = r; }));
      // (Sol, 15ª rodada) as medições das construtoras (a competência de cada uma escolhe a pasta dos anexos): uma retirada em outra aba
      // muda a lista; as já lidas nesta aba são lidas de novo
      if (api.medLer) Object.keys(pvDados).forEach(function (cid) { ps.push(api.medLer(cid).then(function (r) { pvDados[cid] = r || { mps: [] }; pvErr[cid] = ''; })); });
      if (api.medLer) Object.keys(pvErr).forEach(function (cid) { if (pvErr[cid] && !pvDados[cid]) ps.push(api.medLer(cid).then(function (r) { pvDados[cid] = r || { mps: [] }; pvErr[cid] = ''; }, function () { })); });   // v447 (Neon)
      return Promise.all(ps).then(function () { anxDfpMemo = {}; }, function (e) { throw new Error('não deu para reler os dados do relatório no banco (' + ((e && e.message) || 'sem conexão') + '): tente de novo'); });
    }
    function carregaAssin(forca) {
      if (assinVai || (assin && !forca) || (assinErr && !forca) || !api.assinLista) return;   // v394 (N23): com erro, só lê de novo pelo Tentar de novo
      assinVai = true;
      api.assinLista().then(function (r) {
        assin = {}; (r || []).forEach(function (x) { assin[x.pessoa] = x; }); assinErr = '';
      }, function (e) { assinErr = 'Não deu para ler as assinaturas agora (' + (e && e.message ? e.message : 'sem conexão') + ').'; })   // v394 (N23): assin fica como estava (null = não lida)
        .then(function () { assinVai = false; if (pg === 'equipe' || pg === 'rel' || pg === 'painel' || pg === 'anx') desenha('manter'); });
    }
    function assinSel(id) {
      if (!assin) return assinErr ? '<span class="sup-sel cin">não lida</span>' : '<span class="sup-cinza">…</span>';
      return assin[id] ? '<span class="sup-sel ok">com imagem</span>' : '<span class="sup-sel lar">sem imagem</span>';
    }
    function equipe() {
      var e = eqT(), ed = !!eqR, adm = api.admin && api.admin(), cods = codigos(e);
      msCarrega();
      if (!dipCfg && msD) dipCfg = cfgPadrao();   // v343: só depois de ler a Nossa medição (antes, a reserva da 46ª ficava presa)
      carregaAssin();
      var nComImg = assin ? e.pessoas.filter(function (p) { return assin[p.id]; }).length : null;
      var bts = ed ? '' : (api.pode() ? '<button type="button" class="btn" data-s="eq-ed">Editar a equipe</button>' : '');
      var linha = function (p, i) {
        var pr = prodsDe(e, p.id);
        if (!ed) {
          var emp = p.empresa === 'enecon' ? 'Enecon' : p.empresa === 'magna' ? 'Magna' : '';
          return '<tr><td class="n">' + (i + 1) + '</td><td><b>' + esc(p.nome) + '</b>' + (p.campo ? '<small>' + esc([p.local, p.funcao].filter(Boolean).join(' · ')) + '</small>' : '') + (emp ? '<small class="sup-cel">' + esc(emp) + '</small>' : '') + '</td>' +
            '<td>' + esc(p.empresa === 'enecon' ? 'Enecon' : p.empresa === 'magna' ? 'Magna' : '—') + '</td><td>' + (pr.length ? esc(pr.join(', ')) : '<span class="sup-cinza">nenhuma</span>') + '</td>' +
            '<td>' + assinSel(p.id) + (adm ? '<span class="sup-as"><label class="btn small">Enviar<input type="file" accept="image/png,image/jpeg" data-assin-up="' + esc(p.id) + '" hidden></label>' +
              (assin && assin[p.id] ? '<button type="button" class="btn small" data-s="as-ver" data-p="' + esc(p.id) + '">Ver</button><button type="button" class="btn small" data-s="as-rm" data-p="' + esc(p.id) + '">Apagar</button>' : '') + '</span>' : '') + '</td></tr>';
        }
        return '<tr><td class="n">' + (i + 1) + '</td><td><input type="text" data-eq="nome" data-i="' + i + '" value="' + esc(p.nome) + '" aria-label="Nome"></td>' +
          '<td><select data-eq="empresa" data-i="' + i + '" aria-label="Empresa"><option value="magna"' + (p.empresa === 'magna' ? ' selected' : '') + '>Magna</option><option value="enecon"' + (p.empresa === 'enecon' ? ' selected' : '') + '>Enecon</option></select></td>' +
          '<td><label class="sup-ck"><input type="checkbox" data-eq="campo" data-i="' + i + '"' + (p.campo ? ' checked' : '') + '> equipe de campo</label>' +
          '<input type="text" data-eq="local" data-i="' + i + '" value="' + esc(p.local || '') + '" placeholder="Local (Campo, Escritório…)" aria-label="Local"><input type="text" data-eq="funcao" data-i="' + i + '" value="' + esc(p.funcao || '') + '" placeholder="Função" aria-label="Função"></td>' +
          '<td><div class="sup-prods">' + cods.map(function (k) { return '<label><input type="checkbox" data-eqp="' + esc(k) + '" data-i="' + i + '"' + (pr.indexOf(k) >= 0 ? ' checked' : '') + '>' + esc(k) + '</label>'; }).join('') + '</div></td>' +
          '<td><button type="button" class="btn small" data-s="eq-rm" data-i="' + i + '">Tirar</button></td></tr>';
      };
      var tabela = function (l, off) { return '<div class="sup-tab sup-eq"><table><thead><tr><th class="n">Nº</th><th>Nome</th><th>Empresa</th><th>' + (ed ? 'Equipe de campo' : 'DIPs (produtos)') + '</th>' + (ed ? '<th>DIPs (produtos)</th>' : '') + '<th>' + (ed ? '' : 'Assinatura') + '</th></tr></thead><tbody>' + l.map(function (p, i) { return linha(p, off + i); }).join('') + '</tbody></table></div>'; };
      // fora da edição, a equipe de campo primeiro
      var corpoP = ed ? '' :
        '<h4 class="sup-sub">Equipe de campo (Produto 01, item 2.4)</h4>' + tabela(e.pessoas.filter(function (p) { return p.campo; }), 0) +
        '<h4 class="sup-sub">Outras pessoas que assinam DIP</h4>' + tabela(e.pessoas.filter(function (p) { return !p.campo; }), e.pessoas.filter(function (p) { return p.campo; }).length);
      if (ed) {   // na edição a tabela é uma só: a linha i é e.pessoas[i]
        corpoP = '<div class="sup-tab sup-eq ed"><table><thead><tr><th class="n">Nº</th><th>Nome</th><th>Empresa</th><th>Equipe de campo</th><th>DIPs (produtos)</th><th></th></tr></thead><tbody>' +
          e.pessoas.map(function (p, i) { return linha(p, i); }).join('') + '</tbody></table></div><div><button type="button" class="btn" data-s="eq-add">+ Pessoa</button></div>';
      }
      var eqp = '<div class="sup-tab"><table><thead><tr><th>Equipamento</th><th class="n">Qtd.</th>' + (ed ? '<th></th>' : '') + '</tr></thead><tbody>' + e.equip.map(function (x, i) {
        return ed ? '<tr><td><input type="text" data-eqq="nome" data-i="' + i + '" value="' + esc(x.nome) + '" aria-label="Equipamento"></td><td class="n"><input type="text" inputmode="numeric" class="qtd" data-eqq="qtd" data-i="' + i + '" value="' + esc(String(x.qtd == null ? '' : x.qtd)) + '" aria-label="Quantidade"></td><td><button type="button" class="btn small" data-s="eqq-rm" data-i="' + i + '">Tirar</button></td></tr>'
          : '<tr><td>' + esc(x.nome) + '</td><td class="n">' + esc(String(x.qtd == null ? '' : x.qtd)) + '</td></tr>';
      }).join('') + '</tbody></table></div>' + (ed ? '<div><button type="button" class="btn" data-s="eqq-add">+ Equipamento</button></div>' : '');
      var dips = ed ? '' : '<h4 class="sup-sub">DIPs do mês (' + e.dips.length + ')</h4>' +
        '<div class="sup-dipcfg"><label>Medição <input type="text" inputmode="numeric" data-dc="n" value="' + esc((dipCfg || cfgPadrao()).n) + '">ª</label><label>de <input type="date" data-dc="ini" value="' + esc((dipCfg || cfgPadrao()).ini) + '"></label>' +
        '<label>a <input type="date" data-dc="fim" value="' + esc((dipCfg || cfgPadrao()).fim) + '"></label><label>Data <input type="date" data-dc="data" value="' + esc((dipCfg || cfgPadrao()).data) + '"></label>' +
        (adm ? '<button type="button" class="btn primary" data-s="dip-imp">Abrir as ' + e.dips.length + ' DIPs para imprimir</button>' : '') + '</div>' +
        '<p class="sup-nota">O texto é o das DIPs enviadas na 46ª; o site troca a medição, o período, a data, o produto e a pessoa. ' + (adm ? 'A assinatura entra pela imagem guardada de cada pessoa.' : 'A imagem da assinatura só o Administrador vê; aqui a DIP aparece sem ela.') + '</p>' +
        '<div class="sup-dips">' + cods.map(function (k) {
          var l = e.dips.filter(function (d) { return d.prod === k; });
          if (!l.length) return '';
          return '<div class="sup-dipg"><b>' + esc(k) + '</b><span>' + esc(e.produtos[k]) + '</span><div>' + l.map(function (d) {
            var p = pessoa(e, d.p); return p ? '<button type="button" class="sup-dipb' + (dipVer && dipVer.p === d.p && dipVer.prod === k ? ' on' : '') + '" data-s="dip" data-p="' + esc(d.p) + '" data-prod="' + esc(k) + '">' + esc(p.nome) + (assin && !assin[d.p] ? ' <i class="sup-sem" title="sem imagem da assinatura">•</i>' : '') + '</button>' : '';
          }).join('') + '</div></div>';
        }).join('') + '</div>' +
        (dipVer && pessoa(e, dipVer.p) ? '<div class="sup-dipv"><div class="sup-dipv-h"><b>DIP · ' + esc(pessoa(e, dipVer.p).nome) + ' · ' + esc(dipVer.prod) + '</b><button type="button" class="btn small" data-s="dip-x">Fechar</button></div>' +
          '<style>' + DIP_CSS + '</style><div class="sup-dipv-pg"><div class="sup-dipv-esc">' + dipHtml(e, pessoa(e, dipVer.p), dipVer.prod, adm ? imgs[dipVer.p] : null) + '</div></div></div>' : '');
      return tit('Equipe e DIPs', 'As pessoas do contrato 393, a empresa de cada uma e em que produtos assinam a Declaração Individual de Participação. ' +
          (e.fonte ? 'Base: ' + esc(e.fonte) + '. ' : '') + (nComImg != null ? nComImg + ' de ' + e.pessoas.length + ' com a imagem da assinatura.' : ''), bts) +
        (assinErr ? '<p class="sup-nota sup-falta">' + esc(assinErr) + ' <button type="button" class="btn small" data-s="as-rele">Tentar de novo</button></p>' : '') +
        (!e.pessoas.length && !ed ? '<p class="sup-nota">Nenhuma pessoa cadastrada ainda.</p>' : corpoP) +
        '<h4 class="sup-sub">Equipamentos da supervisora</h4>' + eqp + dips +
        (ed ? '<div class="sup-pe"><span class="sup-st" role="status">' + (eqSujo ? 'Mudanças não salvas' : '') + '</span><button type="button" class="btn" data-s="eq-cancela">Cancelar</button><button type="button" class="btn primary" data-s="eq-grava">Salvar a equipe</button></div>' : '');
    }
    // uma DIP como sai no relatório (formato do Produto 01 da 46ª)
    // v341: a assinatura no tamanho do papel (recortes das DIPs escaneadas: 0,1315 mm por pixel) e ancorada na linha:
    // a base da imagem fica 26 px (3,4 mm) abaixo da linha, que é onde o recorte guarda as descidas das letras
    var DIP_MM = 0.1315, DIP_DESCE = 26 * DIP_MM;
    function dipAssImg(img) {
      var w = 0, h = 0;
      try { var b = atob(String(img).split(',')[1].slice(0, 44)); w = (b.charCodeAt(16) << 24 | b.charCodeAt(17) << 16 | b.charCodeAt(18) << 8 | b.charCodeAt(19)) >>> 0; h = (b.charCodeAt(20) << 24 | b.charCodeAt(21) << 16 | b.charCodeAt(22) << 8 | b.charCodeAt(23)) >>> 0; } catch (er) { w = 0; }
      if (!w || !h) return '<img src="' + img + '" alt="" style="max-width:90mm;max-height:24mm">';
      var wm = w * DIP_MM, hm = h * DIP_MM, k = Math.min(1, 95 / wm, 30 / hm);
      return '<img src="' + img + '" alt="" style="width:' + (wm * k).toFixed(2) + 'mm;height:' + (hm * k).toFixed(2) + 'mm;bottom:calc(100% - ' + (DIP_DESCE * k).toFixed(2) + 'mm)">';
    }
    function dipHtml(e, p, prod, img) {
      var L = window.SUP_DIP_LOGOS || {}, emp = e.empresas[p.empresa] || {}, nome = String(p.nome || '').toUpperCase(), c = dipCfg || cfgPadrao();
      return '<div class="dip">' + (L.cab ? '<img class="dip-cab" src="' + L.cab + '" alt="">' : '') + '<hr class="dip-l">' +
        (L.cons ? '<img class="dip-cons" src="' + L.cons + '" alt="">' : '') +
        '<p class="dip-t">DECLARAÇÃO INDIVIDUAL DE PARTICIPAÇÃO</p>' +
        '<p class="dip-eu">Eu, &nbsp;<b>' + esc(nome) + '</b></p>' +
        '<p class="dip-j">Venho pelo presente DECLARAR ter trabalhado no decorrente mês na empresa ' + esc(emp.nome || '') + ', inscrita no CNPJ sob número ' + esc(emp.cnpj || '') + ', localizada na ' + esc(emp.end || '') + ', e atesto os serviços por mim realizados.</p>' +
        '<p>Contrato nº 02 00393/2022</p><p class="dip-j">Objeto: ' + esc(OBJETO) + '</p>' +
        '<p class="dip-pr"><b>' + esc(e.produtos[prod] || prod) + '</b></p>' +
        '<table class="dip-m"><tr><td>Medição:</td><td><b>' + esc(c.n) + 'ª</b> &nbsp;&nbsp;&nbsp; <b>Medição Parcial</b></td></tr><tr><td>Período:</td><td><b>' + esc(dBr(c.ini) + ' a ' + dBr(c.fim)) + '</b></td></tr></table>' +
        '<p class="dip-d">' + esc((e.local || 'Altamira – Pará') + ',  ' + dataExt(c.data)) + '</p>' +
        '<div class="dip-as"><div class="dip-as-l">' + (img ? dipAssImg(img) : '') + '<b>' + esc(nome) + '</b><span>' + esc(emp.nome || '') + '</span></div></div>' +
        '<div class="dip-rod">Supervisão e Apoio à Fiscalização na Execução das Ações de Manutenção e Restauração Rodoviária, sob a jurisdição da Superintendência Regional no Estado do Pará.<br>Direitos Autorais - Lei nº 9.610/98 - Art. 7º, Itens X e XI.</div></div>';
    }
    var DIP_CSS = '.dip{position:relative;box-sizing:border-box;width:210mm;height:297mm;padding:12mm 47mm 16mm 46mm;background:#fff;color:#111;font-family:Calibri,Carlito,"Segoe UI",Arial,sans-serif;font-size:10pt;line-height:1.35}' +
      '.dip-cab{display:block;width:164mm;max-width:none;height:auto;margin-left:-15mm}.dip-l{border:0;border-top:1px solid #999;margin:2mm 0 0 -22mm;width:174mm}.dip-cons{display:block;width:40mm;margin:24mm -5mm 0 auto}' +
      '.dip-t{text-align:center;font-weight:700;text-decoration:underline;margin:2mm 0 9mm}.dip p{margin:0 0 3.2mm}.dip-j{text-align:justify}.dip-pr{margin-top:5mm!important}' +
      '.dip-m{border-collapse:collapse;margin:5mm 0 8mm}.dip-m td{padding:0 6mm 1mm 0}.dip-d{margin-bottom:12mm!important}' +
      '.dip-as{position:relative;width:82mm;margin:0 auto;text-align:center}.dip-as img{position:absolute;left:50%;bottom:100%;transform:translateX(-50%);max-width:none}' +
      '.dip-as-l{position:relative;border-top:1px solid #111;padding-top:1mm;margin-top:24mm;display:flex;flex-direction:column}.dip-as-l span{font-size:9.5pt}' +
      '.dip-rod{position:absolute;left:24mm;right:12mm;bottom:10mm;border-top:1px solid #999;padding-top:2mm;text-align:center;font-family:"Times New Roman",serif;font-size:8pt;color:#444}';
    function dipImprimir() {
      // (Sol, 18ª rodada) a equipe guardada é a de hoje: imprimir para uma medição anterior sairia com a equipe errada
      var nT = trabN(), nD = Number((dipCfg || {}).n || (msD ? (cfgPadrao() || {}).n : 0));
      if (nT && nD && nD < nT) { api.toast('A equipe guardada é a de hoje: para a ' + nD + 'ª vale o PDF das DIPs enviado naquele mês. Aqui imprime só a partir da ' + nT + 'ª.', 8000); return; }
      if (!msD) { msCarrega(); api.toast('Lendo a medição em andamento… toque em Imprimir de novo em instantes.', 5000); return; }
      var cfgClique = JSON.parse(JSON.stringify(dipCfg || cfgPadrao())), cfg0 = dipCfg; dipCfg = cfgClique;   // v345 (Sol): o que foi clicado é o que sai
      var e = eqT(), ids = e.dips.map(function (d) { return d.p; }).filter(function (x, i, a) { return a.indexOf(x) === i; });
      var w = window.open('', '_blank');
      if (!w) { api.toast('O navegador bloqueou a janela nova. Libere as janelas deste site e tente de novo.', 6000); return; }
      w.document.write('<!doctype html><meta charset="utf-8"><title>DIPs</title><p style="font:16px sans-serif;padding:20px">Montando as DIPs…</p>');
      api.assinLer(ids).then(function (r) {
        (r || []).forEach(function (x) { imgs[x.pessoa] = x.img; });
        var pags = e.dips.map(function (d) { var p = pessoa(e, d.p); return p ? dipHtml(e, p, d.prod, imgs[d.p]) : ''; }).join('');
        var sem = ids.filter(function (id) { return !imgs[id]; }).length;
        w.document.open();
        w.document.write('<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"><title>DIPs · ' + esc((dipCfg || cfgPadrao()).n) + 'ª medição</title><style>@page{size:A4;margin:0}body{margin:0;background:#888}' + DIP_CSS +
          '.dip{margin:0 auto 6mm;page-break-after:always}@media print{body{background:#fff}.dip{margin:0}.av{display:none}}.av{font:14px sans-serif;background:#FFF4D6;padding:10px 14px}</style></head><body>' +
          (sem ? '<div class="av">' + sem + ' pessoa' + (sem > 1 ? 's' : '') + ' ainda sem a imagem da assinatura: a DIP sai com a linha em branco.</div>' : '') + pags + '</body></html>');
        w.document.close();
        // v343 (Neon): imprime só depois de as imagens (logos e assinaturas) carregarem
        var ims = [].slice.call(w.document.images || []);
        Promise.all(ims.map(function (x) { return x.complete ? 1 : new Promise(function (ok) { x.onload = x.onerror = ok; setTimeout(ok, 8000); }); }))
          .then(function () { setTimeout(function () { try { w.focus(); w.print(); } catch (x) { /* a pessoa imprime pelo menu */ } }, 150); });
      }, function (er) { w.close(); api.toast('Não deu para ler as assinaturas: ' + (er && er.message ? er.message : 'sem conexão') + '.', 6000); });
    }
    // a imagem enviada vira PNG com fundo transparente (o branco some), no máximo 900 × 300
    function prepAssin(file) {
      return new Promise(function (ok, falha) {
        var rd = new FileReader();
        rd.onerror = function () { falha(new Error('não deu para ler o arquivo')); };
        rd.onload = function () {
          var im = new Image();
          im.onerror = function () { falha(new Error('o arquivo não é uma imagem')); };
          im.onload = function () {
            var esc2 = Math.min(1, 900 / im.width, 300 / im.height), w = Math.max(1, Math.round(im.width * esc2)), h = Math.max(1, Math.round(im.height * esc2));
            var cv = document.createElement('canvas'); cv.width = w; cv.height = h;
            var cx = cv.getContext('2d'); cx.drawImage(im, 0, 0, w, h);
            var d = cx.getImageData(0, 0, w, h), a = d.data;
            for (var i = 0; i < a.length; i += 4) { var lum = (a[i] + a[i + 1] + a[i + 2]) / 3; if (lum > 225) a[i + 3] = 0; else if (lum > 180) a[i + 3] = Math.round(a[i + 3] * (225 - lum) / 45); }
            cx.putImageData(d, 0, 0);
            var url = cv.toDataURL('image/png');
            if (url.length > 390000) { var c2 = document.createElement('canvas'); c2.width = Math.round(w / 2); c2.height = Math.round(h / 2); c2.getContext('2d').drawImage(cv, 0, 0, c2.width, c2.height); url = c2.toDataURL('image/png'); }
            if (url.length > 390000) { falha(new Error('a imagem ficou grande demais')); return; }
            ok(url);
          };
          im.src = rd.result;
        };
        rd.readAsDataURL(file);
      });
    }
    function assinEnviar(id, file) {
      var p = pessoa(eqT(), id); if (!p || !file) return;
      api.toast('Enviando a assinatura de ' + p.nome + '…');
      prepAssin(file).then(function (url) {
        return api.assinGravar(id, p.nome, url).then(function () { assinMuda++; if (assin) assin[id] = { pessoa: id, em: 'aba-' + assinMuda }; imgs[id] = url; api.toast('Assinatura de ' + p.nome + ' guardada.'); carregaAssin(true); });
      }).catch(function (er) { api.toast('Não deu para guardar a assinatura: ' + (er && er.message ? er.message : 'erro') + '.', 6000); });
    }
    function assinVer(id, prod) {
      var p = pessoa(eqT(), id); if (!p) return;
      var mostra = function () { dipVer = { p: id, prod: prod || prodsDe(eqT(), id)[0] || codigos(eqT())[0] || '01' }; desenha('manter'); var v = f && f.querySelector('.sup-dipv'); if (v) v.scrollIntoView({ block: 'nearest' }); };
      if (imgs[id] || !api.assinLer) { mostra(); return; }
      api.assinLer([id]).then(function (r) { (r || []).forEach(function (x) { imgs[x.pessoa] = x.img; }); mostra(); }, function () { mostra(); });
    }
    var assinMuda = 0;   // (Sol, 25ª) quantas assinaturas esta aba trocou ou apagou (o banco confirmou)
    function assinApagar(id) {
      var p = pessoa(eqT(), id); if (!p || !window.confirm('Apagar a imagem da assinatura de ' + p.nome + '?')) return;
      api.assinGravar(id, p.nome, null).then(function () { assinMuda++; if (assin) delete assin[id]; delete imgs[id]; api.toast('Assinatura apagada.'); carregaAssin(true); }, function (er) { api.toast('Não deu para apagar: ' + (er && er.message ? er.message : 'erro') + '.', 6000); });
    }
    function eqEdita() { eqR = JSON.parse(JSON.stringify(eqAtual())); eqSujo = false; dipVer = null; desenha('manter'); }
    function eqGrava() {
      var e = eqR; if (!e) return;
      var st = f.querySelector('.sup-st'), vaz = e.pessoas.filter(function (p) { return !String(p.nome || '').trim(); }).length;
      if (vaz) { if (st) st.textContent = vaz + (vaz > 1 ? ' pessoas sem nome.' : ' pessoa sem nome.'); return; }
      e.pessoas.forEach(function (p) { p.nome = String(p.nome).trim().replace(/\s+/g, ' '); });
      e.equip = e.equip.filter(function (x) { return String(x.nome || '').trim(); });
      e.por = api.nome(); e.em = new Date().toISOString();
      if (!api.gravarSup('equipeSup', e)) { if (st) st.textContent = 'Não foi possível salvar (sem permissão, ou o site está só para consulta nesta aba).'; return; }
      eqR = null; eqSujo = false;
      api.toast('Equipe da supervisora salva.');
      desenha('manter');
    }
    function eqCampo(t) {
      var e = eqR, i = Number(t.getAttribute('data-i'));
      if (!e) return;
      if (t.hasAttribute('data-eq')) {
        var k = t.getAttribute('data-eq'), p = e.pessoas[i]; if (!p) return;
        p[k] = t.type === 'checkbox' ? t.checked : t.value;
      } else if (t.hasAttribute('data-eqp')) {
        var pr = t.getAttribute('data-eqp'), pid = e.pessoas[i] && e.pessoas[i].id; if (!pid) return;
        var j = -1; e.dips.forEach(function (d, n) { if (d.p === pid && d.prod === pr) j = n; });
        if (t.checked && j < 0) { var ult = -1; e.dips.forEach(function (d, n) { if (d.prod === pr) ult = n; }); e.dips.splice(ult < 0 ? e.dips.length : ult + 1, 0, { p: pid, prod: pr }); }
        if (!t.checked && j >= 0) e.dips.splice(j, 1);
      } else if (t.hasAttribute('data-eqq')) {
        var q = e.equip[i]; if (!q) return;
        if (t.getAttribute('data-eqq') === 'qtd') { var n = parseInt(t.value, 10); q.qtd = isFinite(n) ? n : null; } else q.nome = t.value;
      } else return;
      eqSujo = true;
      var st = f.querySelector('.sup-st'); if (st) st.textContent = 'Mudanças não salvas';
    }
    function eqAcao(a, b) {
      var e = eqR, i = Number(b.dataset.i);
      if (a === 'eq-ed') { eqEdita(); return; }
      if (a === 'eq-cancela') { if (eqSujo && !window.confirm('Descartar as mudanças na equipe?')) return; eqR = null; eqSujo = false; desenha('manter'); return; }
      if (a === 'eq-grava') { eqGrava(); return; }
      if (a === 'dip') { if (api.admin && api.admin()) assinVer(b.dataset.p, b.dataset.prod); else { dipVer = { p: b.dataset.p, prod: b.dataset.prod }; desenha('manter'); } return; }
      if (a === 'dip-x') { dipVer = null; desenha('manter'); return; }
      if (a === 'dip-imp') { dipImprimir(); return; }
      if (a === 'as-rele') { assinErr = ''; carregaAssin(true); desenha('manter'); return; }   // v394 (N23)
      if (a === 'as-ver') { assinVer(b.dataset.p); return; }
      if (a === 'as-rm') { assinApagar(b.dataset.p); return; }
      if (!e) return;
      if (a === 'eq-add') e.pessoas.push({ id: 'ps-' + Date.now().toString(36), nome: '', empresa: 'magna', local: '', funcao: '', campo: false });
      else if (a === 'eq-rm') { var p = e.pessoas[i]; if (!p) return; e.pessoas.splice(i, 1); e.dips = e.dips.filter(function (d) { return d.p !== p.id; }); }
      else if (a === 'eqq-add') e.equip.push({ nome: '', qtd: 1 });
      else if (a === 'eqq-rm') e.equip.splice(i, 1);
      else return;
      eqSujo = true; desenha('manter');
      if (a === 'eq-add') { var ins = f.querySelectorAll('[data-eq="nome"]'); if (ins.length) ins[ins.length - 1].focus(); }
    }

    // ---------------- construtoras no mês (v307, Sup 8): equipe e equipamentos (Produto 01), avaliação e check list geral (Produto 02); v308: drenagem e ambiental
    // de cada contrato, mês a mês, na tabela sup_mes (migração 33): uma linha por contrato e mês (dia 1), com
    //   dados = { equipe: {pessoas: [{nome, frente, funcao}], equip: [{nome, frente, qtd}], conf}, aval: {cond: {...}, serv: {...}, conf},
    //             check: {itens: {'1': 's'|'n'|'na', ...}, conf}, copiadoDe: 'aaaa-mm-01' }
    // O mês novo começa copiado do anterior; cada parte copiada fica com contorno azul até alguém marcar "conferido".
    // Semente: a 46ª (mai/2026): avaliações de jun/25 a mai/26, check list de jan a mai/26, equipes de mai/26.
    var SUP_CTS = ['ct-558', 'ct-310', 'ct-419', 'ct-264', 'ct-731', 'ct-665', 'ct-437', 'ct-438', 'ct-709'];   // os do Produto 01 da 46ª
    var SEM_P02 = { 'ct-709': 1 };   // sinalização: sem avaliação nem check list no Produto 02 da 46ª
    // v343 (etapa 5): as construtoras dos produtos 14 e do 07 entram só com equipe e equipamentos (e as instalações do canteiro)
    var SUP_EQ6 = ['ct-061', 'ct-267', 'ct-314', 'ct-315', 'ct-385', 'ct-424'], SUP_CONSTR = SUP_CTS.concat(SUP_EQ6);
    // 315 e 424: nenhum produto da 46ª traz a equipe deles (o 315 ainda sem 14E próprio; o 07 do 424 sem quadro): dá para lançar, mas não falta
    // v446: da 47ª em diante quem diz é a escolha dos contratos dos Produtos 14 (p14Opc)
    // v344: texto técnico dos produtos 14 (seção 3.1, resumo e descrição dos pontos), por contrato e mês; o 424 é do Produto 07. v446: vale até a 46ª; depois, p14Cod
    var TEC_CTS = { 'ct-061': '14C', 'ct-267': '14D', 'ct-314': '14E', 'ct-315': '14E', 'ct-385': '14E' };
    var FRENTES = ['CAMPO', 'ESCRITÓRIO', 'ESCRITÓRIO/CAMPO'];
    var PARTE_NOME = { tec: 'texto técnico', equipe: 'equipe', aval: 'avaliação', check: 'check list geral', dren: 'drenagem', amb: 'ambiental', textos: 'textos' };
    // v309: os textos do mês ("os dois"): o parágrafo de abertura sai da ficha; a lista de serviços, o componente ambiental e a OAE vêm do mês anterior e se editam
    var TEM_OAE = { 'ct-437': 1, 'ct-438': 1 };   // os dois de revestimento primário que também entram no Produto 07
    function temOae(cid) { if (cid === 'ct-424') return false; var c = ctX(cid); return c ? prodsFi(c, mesSel || (relRef() || {}).iso).l.indexOf('07') >= 0 : !!TEM_OAE[cid]; }   // (Neon, 6ª) pela ficha (melhoria 14)
    function pvTodos() { var i = mesSel || (relRef() || {}).iso, l = supCts(i); return ['ct-393'].concat(l, relCts('02', i).filter(function (id) { return id !== 'ct-393' && l.indexOf(id) < 0; })); }
    var TXT_AMB = 'Não foi disponibilizado a tabela com a situação das licenças pela construtora até o término da confecção deste relatório.';
    var mesAuto = true, mesSel = null, mesRows = null, mesVai = false, mesErr = '', mesR = null, mesSujo = false, mesGrav = false, mesMsg = '';
    var mesR0 = null, mesLeu = false;   // mesLeu: v394, houve uma leitura válida dos meses (sem ela, a falha não vira dado vazio)   // v384 (N02): como o mês estava quando a edição começou (para gravar só as partes mudadas)
    var mesDepois = null, eqLendo = false, mesFila = false;   // mesFila: pedir outra leitura quando a de agora acabar (a de agora é de antes do conflito)   // v384: o que fazer quando a releitura do mês chegar; planilha da equipe sendo lida

    function mesIso(y, m) { return y + '-' + String(m).padStart(2, '0') + '-01'; }
    function mesSoma(iso, n) { var y = Number(iso.slice(0, 4)), m = Number(iso.slice(5, 7)) - 1 + n; y += Math.floor(m / 12); m = ((m % 12) + 12) % 12; return mesIso(y, m + 1); }
    function mesNome(iso, curto) { if (!iso) return ''; var m = Number(iso.slice(5, 7)) - 1, y = iso.slice(0, 4); return curto ? MESES[m].slice(0, 3) + '/' + y.slice(2) : MESES[m] + ' de ' + y; }
    // a medição do mês: a última enviada (equipeSup.ultima, 46ª = mai/2026) mais os meses de diferença
    function mesMed(iso) {
      var u = ultEnv(), un = Number(u.n) || 46, ui = /^(\d{4})-(\d{2})/.exec(u.ini || '') || [0, '2026', '05'];
      return un + (Number(iso.slice(0, 4)) - Number(ui[1])) * 12 + Number(iso.slice(5, 7)) - Number(ui[2]);
    }
    function mesRow(cid, iso) { return (mesRows && mesRows[cid + '|' + iso]) || null; }
    function ctRot(cid) { var c = ct(cid); return c ? (api.ctNumero(c) || api.ctNome(c)) : cid.replace(/^ct-/, 'CT '); }
    function ctCorDe(cid) { var c = ct(cid); return c ? api.ctCor(c) : '#9AA3AF'; }
    // (Neon, 7ª) as partes exigidas do contrato no mês saem dos produtos da ficha (melhoria 14; sem ficha, a lista da 46ª)
    function partesDe(cid, iso) {
      if (P14_CAND.indexOf(cid) >= 0) return p14Cod(cid, iso) ? ['equipe', 'tec'] : [];   // v446: só o contrato que tem Produto 14 no mês (o que já foi gravado continua no banco e volta se ele for escolhido)
      if (SUP_EQ6.indexOf(cid) >= 0) return ['equipe'];
      var c = ctX(cid); if (!c) return SEM_P02[cid] ? ['equipe'] : ['equipe', 'aval', 'check', 'dren', 'amb', 'textos'];
      var rf = relRef(), l = prodsFi(c, iso || mesSel || (rf && rf.iso)).l, o = [];
      if (l.indexOf('01') >= 0) o.push('equipe');
      if (l.indexOf('02') >= 0) o.push('aval', 'check', 'dren', 'amb');   // (Neon, 8ª) a ficha manda (o 709, sem ficha, não tem 02 na lista da 46ª)
      if (['02', '05A', '05B', '07'].some(function (p) { return l.indexOf(p) >= 0; })) o.push('textos');
      return o;
    }
    function MES_UP(iso) { return MESES[Number(iso.slice(5, 7)) - 1].toUpperCase(); }
    function snvCod(v) { var m = /\d{3}[A-Z]{3}\d{4}/.exec(String(v || '').toUpperCase()); return m ? m[0] : ''; }
    function empUp(c) { return String((c && c.executora) || '').split(' (')[0].trim().toUpperCase(); }
    // o parágrafo de abertura, como no item "Serviços executados" dos Produtos 05A e 05B, com o km "os dois" e o SNV da ficha
    function introTxt(cid, iso) {
      var c = ct(cid); if (!c) return '';
      var a = c.kmIniContrato != null ? c.kmIniContrato : c.kmIni, b = c.kmFimContrato != null ? c.kmFimContrato : c.kmFim;
      var ri = kmN(val(c, 'kmRelIni')), rf = kmN(val(c, 'kmRelFim')), si = snvCod(val(c, 'snvIni')), sf = snvCod(val(c, 'snvFim'));
      var dois = ri != null && rf != null && isFinite(ri) && isFinite(rf) && (Math.abs(ri - a) > 0.001 || Math.abs(rf - b) > 0.001);
      var t = 'com início no Km ' + km(a) + (si && !dois ? ' (SNV ' + si + ')' : '') + ' e término no Km ' + km(b) + (sf && !dois ? ' (' + sf + ')' : '');
      if (dois) t += ' (Km ' + km(ri) + ' ao Km ' + km(rf) + ' nos relatórios anteriores' + (si || sf ? '; SNV ' + [si, sf].filter(Boolean).join(' a ') : '') + ')';
      return 'Durante o mês de ' + MES_UP(iso) + ', o CONSÓRCIO MAGNA-ENECON procedeu visitas no referido trecho pertencente ao contrato Nº ' + String(c.numero || api.ctNumero(c) || '').replace(/^CT\s*/i, '') + ' ' + t +
        ' tendo sua extensão de ' + km(typeof c.extensaoContrato === 'number' && isFinite(c.extensaoContrato) ? c.extensaoContrato : Math.round((b - a) * 100) / 100) + ' Km na BR 230/PA da empresa ' + empUp(c) + '.';   // v362 (Sol): a extensão da ficha vale
    }
    function servLista(l) { return (l || []).map(function (x, i, a) { return x + (i === a.length - 1 ? '.' : ';'); }); }
    function txtPrev(cid, t, iso) {
      var l = servLista(t && t.servicos);
      var it = introTxt(cid, iso);
      return (it ? '<p>' + esc(it) + '</p>' : '') + (l.length ? '<p>Verificou-se que foram executados no mês de ' + esc(MES_UP(iso)) + ' SERVIÇOS de:</p><ul>' + l.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul>'
        : '<p class="sup-falta">Falta a lista dos serviços executados no mês.</p>');
    }
    // troca o nome do mês nos textos copiados (MAIO → JUNHO, maio → junho)
    function trocaMes(t, de, para) {
      if (!t) return t;
      var a = MESES[Number(de.slice(5, 7)) - 1], b = MESES[Number(para.slice(5, 7)) - 1], re = new RegExp('(^|[^A-Za-zÀ-ú])(' + a + ')(?![A-Za-zÀ-ú])', 'gi');
      var tr = function (x) { return String(x).replace(re, function (m, p, w) { return p + (w === w.toUpperCase() ? b.toUpperCase() : w[0] === w[0].toUpperCase() ? b[0].toUpperCase() + b.slice(1) : b); }); };
      var o = JSON.parse(JSON.stringify(t)); delete o.intro46; delete o.ctrl; delete o.siac; if (o.oaeTeve !== 'sim') delete o.oae; delete o.oaeTeve;   // v367: só passa a descrição de um mês com serviço   // v362 (Neon): o controle tecnológico é de cada mês
      o.servicos = (o.servicos || []).map(tr); if (o.ambiental) o.ambiental = tr(o.ambiental); if (o.oae) o.oae = tr(o.oae);
      return o;
    }
    function soLetras(x) { return String(x || '').toUpperCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^A-Z0-9]/g, ''); }
    function mediaNota(o, l) {
      var n = l.map(function (x) { return o && o[x[0]]; }).filter(function (v) { return v != null && v !== '' && !/^x$/i.test(String(v)) && isFinite(Number(v)); }).map(Number);
      return n.length ? String(Math.floor(n.reduce(function (a, b) { return a + b; }, 0) / n.length + 0.5)) : (l.some(function (x) { return o && /^x$/i.test(String(o[x[0]])); }) ? 'x' : '');
    }
    // v365 (Neon): a média sem arredondar, para o texto das considerações (a tabela segue com o inteiro da planilha)
    function mediaExata(o, l) {
      var n = l.map(function (x) { return o && o[x[0]]; }).filter(function (v) { return v != null && v !== '' && !/^x$/i.test(String(v)) && isFinite(Number(v)); }).map(Number);
      return n.length ? { v: n.reduce(function (a, b) { return a + b; }, 0) / n.length } : l.some(function (x) { return o && /^x$/i.test(String(o[x[0]])); }) ? { x: true } : null;
    }
    function notaHtml(v) { v = v == null ? '' : String(v); return v ? '<span class="sup-nt n' + esc(v) + '" title="' + esc(NOTA_TXT[v] || '') + '">' + esc(v) + '</span>' : '<span class="sup-cinza">·</span>'; }
    function ckHtml(v, ops) { var o = (ops || CK_OP).filter(function (x) { return x[0] === v; })[0]; return o ? '<span class="sup-ckv ' + o[0] + '" title="' + o[1] + '">' + o[2] + '</span>' : '<span class="sup-cinza">·</span>'; }
    function ckConta(p, cods) { var it = (p && p.itens) || {}; return Object.keys(it).filter(function (k) { return cods.indexOf(it[k]) >= 0; }).length; }
    function mesCarrega(forca) {
      if (mesVai || (mesRows && !forca) || (mesErr && !mesLeu && !forca) || !api.mesLer) return;   // v394: depois de uma falha sem leitura válida, só com Tentar de novo
      mesVai = true;
      api.mesLer().then(function (r) {
        var m = {}; (r || []).forEach(function (x) { m[x.contrato + '|' + String(x.mes).slice(0, 10)] = x; }); mesRows = m; mesErr = ''; mesLeu = true;
      }, function (e) { mesRows = mesLeu ? mesRows : null; mesErr = 'Não deu para ler os meses agora (' + (e && e.message ? e.message : 'sem conexão') + ').'; })
        .then(function () { mesVai = false; if (mesFila) { mesFila = false; mesCarrega(true); return; } if (mesDepois) { var md0 = mesDepois; mesDepois = null; md0(!mesErr); } if ((/^(mes|constr|aval|siac|textos|anx|dmes|pacote|painel)/.test(pg) || pg === 'rel' || (pg.indexOf('rel:') === 0 && !sujo)) || pg === 'geral' || (!sujo && !eqR && !mesR && !msSujo)) desenha('manter'); else if (pg === 's393') { s3Captura(); desenha('manter'); } });   // v394 (Neon)
    }
    // v394: enquanto os meses não foram lidos: "Lendo…", ou o erro com "Tentar de novo" (sem laço: só relê com o toque)
    function mesEspera(txt) { return mesErr && !mesVai && !mesLeu ? '<span class="sup-falta">' + esc(mesErr) + '</span> <button type="button" class="btn small" data-s="mes-rele">Tentar de novo</button>' : txt; }
    function mesNav() {   // v373 (F1): o mês é o da medição escolhida no alto da coluna
      return '<div class="sup-mesnav"><b>' + esc(mesNome(mesSel).replace(/^./, function (x) { return x.toUpperCase(); })) + '</b><span class="sup-cinza">' + mesMed(mesSel) + 'ª medição · troque no seletor Medição</span></div>';
    }
    // v328: o mês "começou" quando tem alguma parte (equipe, avaliação, check lists, textos); só a chuva do SIAC não conta
    function comecou(cid, d) { return !!d && partesDe(cid).some(function (k) { return !!d[k]; }); }
    function comecouEm(cid, iso) { var r = mesRow(cid, iso); return comecou(cid, r && r.dados); }
    function mesFalta(cid, d, iso) { return partesDe(cid, iso).filter(function (k) { return d && d[k] && !d[k].conf; }); }
    function mesPg() {
      mesCarrega();
      var ant = mesSoma(mesSel, -1), pode = api.pode();
      var cab = tit('Construtoras no mês', 'Equipe e equipamentos (Produto 01), avaliação e check lists geral, de drenagem e ambiental (Produto 02) e os textos do mês (Produtos 05A, 05B, 02 e 07) de cada contrato. O mês novo começa igual ao anterior; o que veio copiado fica com contorno azul até alguém conferir. Toque num contrato para ver e editar.',
        pode && mesRows && supCts(mesSel).some(function (cid) { return !comecouEm(cid, mesSel) && comecouEm(cid, ant); }) ? '<button type="button" class="btn primary" data-s="mes-comeca"' + (mesGrav ? ' disabled' : '') + '>Começar ' + esc(mesNome(mesSel)) + ' (copia ' + esc(mesNome(ant, true)) + ')</button>' : '');
      if (!mesRows) return cab + mesNav() + '<p class="sup-nota">' + mesEspera('Lendo os meses…') + '</p>';
      var lin = supCts(mesSel).map(function (cid) {
        var r = mesRow(cid, mesSel), d = r ? r.dados || {} : null, eq = d && d.equipe, av = d && d.aval, ck = d && d.check, sp = SEM_P02[cid], c = ct(cid);
        var nao = ck && ck.itens ? Object.keys(ck.itens).filter(function (k) { return ck.itens[k] === 'n'; }).length : 0, falta = mesFalta(cid, d);
        var sit = !comecou(cid, d) ? '<span class="sup-cinza">não começou</span>' : falta.length ? '<span class="sup-sel az">conferir: ' + esc(falta.map(function (k) { return PARTE_NOME[k]; }).join(', ')) + '</span>' : '<span class="sup-sel ok">conferido</span>';
        return '<tr data-s="pg" data-v="mes:' + esc(cid) + '" tabindex="0"><td><span class="sup-ct"><i style="background:' + ctCorDe(cid) + '"></i><b>' + esc(ctRot(cid)) + '</b></span><small>' + esc(c ? String(c.executora || '').split(' (')[0] : '') + '</small></td>' +
          '<td>' + (eq ? (eq.pessoas || []).length + ' pessoas<small>' + (eq.equip || []).length + ' equipamentos</small>' : '<span class="sup-cinza">—</span>') + '</td>' +
          '<td>' + (sp ? '<span class="sup-cinza">não entra</span>' : av ? 'condições ' + notaHtml(mediaNota(av.cond, AV_COND)) + ' · serviços ' + notaHtml(mediaNota(av.serv, AV_SERV)) : '<span class="sup-cinza">—</span>') + '</td>' +
          '<td>' + (sp ? '<span class="sup-cinza">não entra</span>' : ck || d && (d.amb || d.dren) ? (ck ? 'geral: ' + (nao ? nao + ' "não"' : 'tudo sim') : '') +
            (d.amb || d.dren ? '<small>' + [d.amb ? 'ambiental: ' + ckConta(d.amb, ['n']) + ' "não"' : '', d.dren ? 'drenagem: ' + ckConta(d.dren, ['r', 'u']) + ' regular ou ruim' : ''].filter(Boolean).join(' · ') + '</small>' : '') : '<span class="sup-cinza">—</span>') + '</td><td>' + sit + '</td></tr>';
      }).join('');
      return cab + mesNav() + (mesErr ? '<p class="sup-nota sup-falta">' + esc(mesErr) + '</p>' : '') +
        '<div class="sup-tab sup-mes-tab"><table><thead><tr><th>Contrato</th><th>Equipe</th><th>Avaliação (média)</th><th>Check lists</th><th>Situação</th></tr></thead><tbody>' + lin + '</tbody></table></div>' +
        '<p class="sup-nota">Base: a 46ª medição (maio de 2026): avaliações de junho de 2025 em diante, check lists de janeiro de 2026 em diante (o ambiental do 558, de outubro de 2025) e as equipes de maio de 2026. O 709 (sinalização) não tem avaliação nem check list no Produto 02.</p>';
    }
    function mesSecao(cid, k, titulo, d, inner) {
      var p = d && d[k], cop = !!(p && !p.conf), ed = !!mesR;
      return '<section class="sup-mes-sec' + (cop ? ' copiado' : '') + '" id="supSec-' + k + '"><div class="sup-mes-sh"><h4>' + esc(titulo) + '</h4>' +
        (p ? (cop ? '<span class="sup-sel az">' + (p.fonte && !d.copiadoDe ? 'importado' : 'copiado de ' + esc(mesNome(p.de || d.copiadoDe || mesSoma(mesSel, -1), true))) + ' · falta conferir</span>' : '<span class="sup-sel ok">conferido</span>') : '') +
        (p && ed ? '<label class="sup-ck"><input type="checkbox" data-mc="' + k + '"' + (p.conf ? ' checked' : '') + '> conferido</label>' : '') +
        (p && cop && !ed && api.pode() ? '<button type="button" class="btn small" data-s="mes-conf" data-k="' + k + '" data-cid="' + esc(cid) + '">Marcar como conferido</button>' : '') +
        '</div>' + inner + '</section>';
    }
    var EQ_XLSX_NOTA = '<p class="sup-nota">Importar Excel: uma tabela com as colunas <b>Nome</b> e <b>Função</b> (ou Cargo), e outra com <b>Equipamento</b> (ou Descrição) e <b>Quantidade</b>; a coluna Frente é opcional. Pode ser uma aba para cada ou as duas na mesma aba. Troca a lista do mês (você confere e salva).</p>';
    // v343: lê a planilha de equipe (pessoas e equipamentos) e põe no mês em edição
    function eqDaPlanilha(abas) {
      var ps = [], qs = [], inst = '', ruim = 0, norm = function (v) { return String(v == null ? '' : v).normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim().toLowerCase(); };
      abas.forEach(function (a) {
        var modo = null, cn = -1, cf = -1, cq = -1, cfr = -1;
        (a.linhas || []).forEach(function (l, li) {
          var h = l.map(norm), iN = h.findIndex(function (x) { return /^nome/.test(x); }), iF = h.findIndex(function (x) { return /^(funcao|cargo)/.test(x); });
          var iE = h.findIndex(function (x) { return /^(equipamento|descricao)/.test(x); }), iQ = h.findIndex(function (x) { return /^(qtd|quant)/.test(x); }), iFr = h.findIndex(function (x) { return /^frente/.test(x); });
          if (iN >= 0 && iF >= 0) { modo = 'p'; cn = iN; cf = iF; cfr = iFr; return; }
          if (iE >= 0 && iQ >= 0) { modo = 'q'; cn = iE; cq = iQ; cfr = iFr; return; }
          var ii = h.findIndex(function (x) { return /^instalac/.test(x); });
          if (ii >= 0) { var t = l.slice(ii + 1).filter(function (x) { return String(x || '').trim(); }).join(' ') || ((a.linhas[li + 1] || []).filter(function (x) { return String(x || '').trim(); }).join(' ')); if (t) inst = String(t).trim(); modo = null; return; }
          var nm = String(l[cn] == null ? '' : l[cn]).trim();
          if (!modo || !nm || /^(sub)?total\b/i.test(nm)) return;
          if (modo === 'p') ps.push({ nome: nm, funcao: String(l[cf] == null ? '' : l[cf]).trim(), frente: cfr >= 0 ? String(l[cfr] || '').trim() : '' });
          else { var q = kmN(l[cq]); ruim += q != null && !(isFinite(q) && q >= 0 && Math.round(q) === q) ? 1 : 0; qs.push({ nome: nm, qtd: q != null && isFinite(q) && q >= 0 && Math.round(q) === q ? q : null, frente: cfr >= 0 ? String(l[cfr] || '').trim() : '' }); }
        });
      });
      return { pessoas: ps, equip: qs, inst: inst, ruim: ruim };
    }
    function eqImporta(file) {
      if (!file || !mesR) return;
      if (mesGrav) { api.toast('Gravando: espere terminar para importar.', 4000); return; }   // (Astra, v384)
      if (eqLendo) { api.toast('Já há uma planilha sendo lida: espere.', 4000); return; }
      var alvo = mesR, cid0 = cidAt(), eu = {}; eqLendo = eu;   // (Astra, v384, 2ª) só esta leitura solta a trava
      comLeitor().then(function (L) { return L.ler(file); }).then(function (w) {
        if (eqLendo !== eu) return; eqLendo = false;
        if (mesR !== alvo || cidAt() !== cid0 || mesGrav) { api.toast('A tela mudou enquanto a planilha era lida: importe de novo.', 6000); return; }
        var r = eqDaPlanilha(w.abas || []);
        if (!r.pessoas.length && !r.equip.length) { api.toast('Não achei as colunas Nome e Função, nem Equipamento e Quantidade, nessa planilha.', 7000); return; }
        var e0 = mesR.equipe, n0 = e0 ? (e0.pessoas || []).length + (e0.equip || []).length : 0;
        if (n0 && !window.confirm('Trocar a equipe deste mês (' + (e0.pessoas || []).length + ' pessoas e ' + (e0.equip || []).length + ' equipamentos) pela da planilha (' + r.pessoas.length + ' pessoas e ' + r.equip.length + ' equipamentos)?')) return;
        // v345 (Sol): só troca a lista que a planilha trouxe; a outra fica como estava
        mesR.equipe = { pessoas: r.pessoas.length ? r.pessoas : (e0 && e0.pessoas) || [], equip: r.equip.length ? r.equip : (e0 && e0.equip) || [], conf: false, fonte: 'Excel ' + file.name };
        if (r.inst) mesR.equipe.inst = r.inst; else if (e0 && e0.inst) mesR.equipe.inst = e0.inst;
        mesSujo = true; desenha('manter');
        api.toast(r.pessoas.length + ' pessoas e ' + r.equip.length + ' equipamentos lidos' + (r.ruim ? '; ' + r.ruim + ' quantidade(s) inválida(s) ficaram em branco' : '') + '. Confira e salve.', 6000);
      }, function (er) { if (eqLendo !== eu) return; eqLendo = false; api.toast('Não deu para ler a planilha: ' + (er && er.message || er) + '.', 7000); });
    }
    function mesEquipe(d, solto) {
      var e = d && d.equipe, ed = !!mesR;
      var imp = ed ? '<label class="btn sup-up">Importar Excel<input type="file" accept=".xlsx,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" data-me-xlsx="1"></label>' : '';
      if (!e) return ed ? '<div class="sup-mesbts"><button type="button" class="btn" data-s="mes-parte" data-k="equipe">+ Começar a equipe deste mês</button>' + imp + '</div>' + EQ_XLSX_NOTA : '<p class="sup-nota">Sem equipe neste mês.</p>';
      var ps = e.pessoas || [], qs = e.equip || [];
      var selF = function (v, i) { return '<select data-me="pes" data-f="frente" data-i="' + i + '" aria-label="Frente de serviço">' + FRENTES.concat(FRENTES.indexOf(v) < 0 && v ? [v] : []).map(function (x) { return '<option' + (x === v ? ' selected' : '') + '>' + esc(x) + '</option>'; }).join('') + '</select>'; };
      var tp = '<div class="sup-tab sup-mes-eq"><table><thead><tr><th class="n">Nº</th><th>Nome</th><th>Frente de serviço</th><th>Função</th>' + (ed ? '<th></th>' : '') + '</tr></thead><tbody>' + ps.map(function (p, i) {
        return ed ? '<tr><td class="n">' + (i + 1) + '</td><td><input type="text" data-me="pes" data-f="nome" data-i="' + i + '" value="' + esc(p.nome || '') + '" aria-label="Nome"></td><td>' + selF(p.frente || 'CAMPO', i) + '</td>' +
            '<td><input type="text" data-me="pes" data-f="funcao" data-i="' + i + '" value="' + esc(p.funcao || '') + '" aria-label="Função"></td><td><button type="button" class="btn small" data-s="mes-rm" data-l="pes" data-i="' + i + '">Tirar</button></td></tr>'
          : '<tr><td class="n">' + (i + 1) + '</td><td><b>' + esc(p.nome) + '</b><small class="sup-cel">' + esc([p.frente, p.funcao].filter(Boolean).join(' · ')) + '</small></td><td>' + esc(p.frente || '') + '</td><td>' + esc(p.funcao || '') + '</td></tr>';
      }).join('') + '</tbody></table></div>' + (ed ? '<div><button type="button" class="btn" data-s="mes-add" data-l="pes">+ Pessoa</button></div>' : '');
      var tq = '<div class="sup-tab"><table><thead><tr><th>Equipamento</th><th>Frente de serviço</th><th class="n">Qtd.</th>' + (ed ? '<th></th>' : '') + '</tr></thead><tbody>' + qs.map(function (q, i) {
        return ed ? '<tr><td><input type="text" data-me="eqp" data-f="nome" data-i="' + i + '" value="' + esc(q.nome || '') + '" aria-label="Equipamento"></td><td><input type="text" data-me="eqp" data-f="frente" data-i="' + i + '" value="' + esc(q.frente || '') + '" aria-label="Frente de serviço"></td>' +
            '<td class="n"><input type="text" inputmode="numeric" class="qtd" data-me="eqp" data-f="qtd" data-i="' + i + '" value="' + esc(String(q.qtd == null ? '' : q.qtd)) + '" aria-label="Quantidade"></td><td><button type="button" class="btn small" data-s="mes-rm" data-l="eqp" data-i="' + i + '">Tirar</button></td></tr>'
          : '<tr><td>' + esc(q.nome) + '</td><td>' + esc(q.frente || '') + '</td><td class="n">' + esc(String(q.qtd == null ? '' : q.qtd)) + '</td></tr>';
      }).join('') + '</tbody></table></div>' + (ed ? '<div><button type="button" class="btn" data-s="mes-add" data-l="eqp">+ Equipamento</button></div>' : '');
      // fechada quando já conferida (a lista do 665 passa de 80 nomes); aberta na edição e quando falta conferir
      var aberto = ed || !e.conf;
      // v343: instalações do canteiro (seção 3.5 dos produtos 14) e o Importar Excel
      var ti = e.inst == null && !ed ? '' : '<h5 class="sup-mes-h5">Instalações do canteiro</h5>' + (ed ? '<textarea data-me="inst" rows="4" aria-label="Instalações do canteiro">' + esc(e.inst || '') + '</textarea>' : '<p class="sup-nota">' + esc(e.inst || '—') + '</p>');
      if (ed) tq += ti + '<div class="sup-mesbts">' + imp + '</div>' + EQ_XLSX_NOTA; else tq += ti;
      if (e.fonte && !e.conf) tq += '<p class="sup-nota sup-falta">Veio de: ' + esc(e.fonte) + '. Confira.</p>';
      // v327: na tela Equipes das construtoras (Sup 7), pessoas e equipamentos abertos, lado a lado
      if (solto) return '<div class="sup-eq2"><div><h5 class="sup-mes-h5">Pessoas · ' + ps.length + '</h5>' + tp + '</div><div><h5 class="sup-mes-h5">Equipamentos · ' + qs.length + '</h5>' + tq + '</div></div>';
      return '<details class="sup-mes-det"' + (aberto ? ' open' : '') + '><summary>' + ps.length + ' pessoas · ' + qs.length + ' equipamentos' + (aberto ? '' : ' · ver a lista') + '</summary><div>' +
        tp + '<h5 class="sup-mes-h5">Equipamentos</h5>' + tq + '</div></details>';
    }
    // a avaliação como no Produto 02: os 12 meses até o mês escolhido; só o mês escolhido se edita
    function mesAval(cid, d) {
      var a = d && d.aval, ed = !!mesR;
      if (!a) return ed ? '<button type="button" class="btn" data-s="mes-parte" data-k="aval">+ Começar a avaliação deste mês</button>' : '<p class="sup-nota">Sem avaliação neste mês.</p>';
      var ms = []; for (var i = 11; i >= 1; i--) ms.push(mesSoma(mesSel, -i));
      ms = ms.filter(function (m) { var r = mesRow(cid, m); return r && r.dados && r.dados.aval; });
      var col = function (m) { var r = mesRow(cid, m); return r && r.dados && r.dados.aval; };
      var bloco = function (k, lista, nome) {
        var cab = '<tr><th>' + esc(nome) + '</th>' + ms.map(function (m) { return '<th class="c">' + esc(mesNome(m, true)) + '</th>'; }).join('') + '<th class="c on">' + esc(mesNome(mesSel, true)) + '</th></tr>';
        var lin = lista.map(function (x) {
          var v = a[k] && a[k][x[0]] != null ? String(a[k][x[0]]) : '';
          return '<tr><td>' + esc(x[1]) + '</td>' + ms.map(function (m) { var o = col(m)[k] || {}; return '<td class="c">' + notaHtml(o[x[0]]) + '</td>'; }).join('') +
            '<td class="c on">' + (ed ? '<select data-mn="' + k + '" data-c="' + x[0] + '" aria-label="' + esc(x[1]) + '"><option value=""></option>' + ['3', '2', '1', '0', 'x'].map(function (n) { return '<option value="' + n + '"' + (v === n ? ' selected' : '') + '>' + n + '</option>'; }).join('') + '</select>' : notaHtml(v)) + '</td></tr>';
        }).join('');
        var med = '<tr class="med"><td>Avaliação média</td>' + ms.map(function (m) { return '<td class="c">' + notaHtml(mediaNota(col(m)[k], lista)) + '</td>'; }).join('') + '<td class="c on">' + notaHtml(mediaNota(a[k], lista)) + '</td></tr>';
        return '<div class="sup-tab sup-mes-g"><table><thead>' + cab + '</thead><tbody>' + lin + med + '</tbody></table></div>';
      };
      var cx = lista().filter(function (o) { return o.id === cid; })[0], kb = cx ? bdpKm(cx) : null, bn = a.bdpNao && a.bdpNao.mes === mesSel ? a.bdpNao : {};
      var bdpEd = !kb ? '' : '<div class="sup-bdp-nao"><h5>Boletim de desempenho (Produto 02) · km ' + km(kb[0]) + ' a ' + km(kb[1]) + '</h5>' +
        (ed ? '<label class="sup-bdp-l"><span><b>Km não atendidos?</b></span><select data-mbd="ok"><option value=""' + (!bn.ok ? ' selected' : '') + '>A definir</option><option value="todos"' + (bn.ok === 'todos' ? ' selected' : '') + '>Todos atendidos</option><option value="houve"' + (bn.ok === 'houve' ? ' selected' : '') + '>Houve km não atendido</option></select></label>'
          : '<p><b>Km não atendidos?</b> ' + (bn.ok === 'todos' ? 'todos atendidos' : bn.ok === 'houve' ? 'houve' : '<em class="sup-falta">a definir</em>') + '</p>') +
        (bn.ok !== 'houve' ? '<p class="sup-nota">' + (bn.ok === 'todos' ? 'Todos os km saem atendidos (nota 1).' : 'Enquanto estiver "A definir", o boletim sai todo atendido, mas com marca amarela no Word.') + ' Vale só para ' + esc(mesNome(mesSel)) + '.</p>' :
        '<p class="sup-nota">Para cada km não atendido, escreva o km ou a faixa (ex.: 512, 515-517): ele sai com 0 e fica fora da extensão atendida. Vale só para ' + esc(mesNome(mesSel)) + '.</p>' +
        [['fd', 'Faixa de domínio'], ['veg', 'Controle da vegetação'], ['dren', 'Dispositivos de drenagem']].map(function (x) {
          var v = bn[x[0]] || '', ruim = bdpFaixas(v).indexOf('erro') >= 0;
          return '<label class="sup-bdp-l"><span>' + x[1] + '</span>' + (ed ? '<input data-mbd="' + x[0] + '" value="' + esc(v) + '" placeholder="todos atendidos" autocomplete="off">' : '<b>' + (v ? esc(v) : 'todos atendidos') + '</b>') +
            (ruim ? '<small class="sup-falta">não entendi uma parte: use km separados por vírgula, ou faixas como 515-517</small>' : '') + '</label>';
        }).join('')) + '</div>';
      return bloco('cond', AV_COND, 'Condições técnicas e operacionais') + bloco('serv', AV_SERV, 'Serviços executados') +
        '<p class="sup-nota">3 bom · 2 satisfatório · 1 insatisfatório · 0 péssimo · x não se aplica. A média é a das notas, sem os "x", arredondada.</p>' + bdpEd;
    }
    // os check lists como no Produto 02: o geral e o de drenagem de janeiro até o mês escolhido; o ambiental, os 11 meses antes
    function mesCheck(cid, d, k) {
      var cf = CKS[k], c = d && d[k], ed = !!mesR;
      if (!c) return ed ? '<button type="button" class="btn" data-s="mes-parte" data-k="' + k + '">+ Começar este check list no mês</button>' : '<p class="sup-nota">Sem este check list neste mês.</p>';
      var ms = [], m0 = cf.ano ? mesSel.slice(0, 4) + '-01-01' : mesSoma(mesSel, -11);
      for (var m = m0; m < mesSel; m = mesSoma(m, 1)) { var r = mesRow(cid, m); if (r && r.dados && r.dados[k]) ms.push(m); }
      var it = c.itens || {};
      return '<div class="sup-tab sup-mes-g ck"><table><thead><tr><th class="n">Item</th><th>' + esc(cf.nome) + '</th>' + ms.map(function (x) { return '<th class="c">' + esc(mesNome(x, true)) + '</th>'; }).join('') + '<th class="c on">' + esc(mesNome(mesSel, true)) + '</th></tr></thead><tbody>' +
        cf.itens.map(function (q, i) {
          var n = String(i + cf.n0), v = it[n] || '';
          return '<tr><td class="n">' + n + '</td><td>' + esc(q) + '</td>' + ms.map(function (x) { var o = mesRow(cid, x).dados[k].itens || {}; return '<td class="c">' + ckHtml(o[n], cf.ops) + '</td>'; }).join('') +
            '<td class="c on">' + (ed ? '<select data-mk="' + n + '" data-mkp="' + k + '" aria-label="Item ' + n + '"><option value=""></option>' + cf.ops.map(function (o) { return '<option value="' + o[0] + '"' + (v === o[0] ? ' selected' : '') + '>' + o[1] + '</option>'; }).join('') + '</select>' : ckHtml(v, cf.ops)) + '</td></tr>';
        }).join('') + '</tbody></table></div><p class="sup-nota">' + esc(cf.leg) + '</p>';
    }
    // v344: o texto técnico do 14 — parágrafos do resumo e, quando o relatório tem, a descrição de cada ponto (título e texto)
    function tecOk(t) { return !!t && ((t.paras || []).length > 0 || (t.pontos || []).length > 0) && (t.pontos || []).every(function (x) { return String(x.tit || '').trim().length > 4 && String(x.txt || '').trim(); }); }
    function mesTec(cid, d) {
      var t = d && d.tec, ed = !!mesR, ant = mesAntDe(cid, mesSel, 'tec'), r0 = mesRow(cid, ant);
      if (!t) return ed ? '<button type="button" class="btn" data-s="mes-parte" data-k="tec">+ Começar o texto técnico deste mês</button>' : '<p class="sup-nota">Sem texto técnico neste mês.</p>';
      var ps = t.paras || [], pts = t.pontos || [];
      var aviso = t.fonte && !t.conf ? '<p class="sup-nota sup-falta">Veio de: ' + esc(t.fonte) + '. Confira; o que mudou na obra no mês (pontos novos, soluções revistas) entra aqui.</p>' : '';
      if (!ed) {
        return aviso + '<div class="sup-txt">' + ps.map(function (x) { return '<p>' + esc(x) + '</p>'; }).join('') +
          (pts.length ? '<p><b>' + esc(t.pontosTit || 'Descrição dos pontos críticos') + '</b></p>' + pts.map(function (x) { return '<p><b>' + esc(x.tit) + '</b>' + (t.junto ? ': ' : '<br>') + esc(x.txt) + '</p>'; }).join('') : '') + '</div>';
      }
      return aviso + '<label class="sup-txt-ed"><b>Resumo</b><span class="sup-cinza">um parágrafo por bloco; deixe uma linha em branco entre os parágrafos</span>' +
        '<textarea data-mtc="paras" rows="' + Math.min(18, Math.max(5, Math.ceil(ps.join(' ').length / 110) + ps.length)) + '">' + esc(ps.join('\n\n')) + '</textarea></label>' +
        '<h5 class="sup-mes-h5">Pontos · ' + pts.length + '</h5>' + pts.map(function (x, i) {
          return '<div class="sup-tec-pt"><input type="text" data-mtp="tit" data-i="' + i + '" value="' + esc(x.tit || '') + '" aria-label="Ponto ' + (i + 1) + ': título e km">' +
            '<textarea data-mtp="txt" data-i="' + i + '" rows="3" aria-label="Ponto ' + (i + 1) + ': descrição">' + esc(x.txt || '') + '</textarea>' +
            '<button type="button" class="btn small" data-s="mes-rm" data-l="tec" data-i="' + i + '">Tirar</button></div>';
        }).join('') + '<div class="sup-mesbts"><button type="button" class="btn" data-s="mes-add" data-l="tec">+ Ponto</button>' +
        (r0 && r0.dados && r0.dados.tec ? '<button type="button" class="btn small" data-s="mes-parte" data-k="tec">Voltar ao texto de ' + esc(mesNome(ant)) + '</button>' : '') + '</div>';
    }
    // <servsiac> v434 (item 7, prancha Sup 25): o rascunho dos "Serviços executados no mês" (Produtos 05A, 05B e 07) pelos relatórios
    // A e C do SIAC que já estão no banco (med_base.dados.siac.servicos). Só contas, sem tela: a tela é ssHtml, mais abaixo.
    //   entram: item com quantidade na medição do mês; os da sinalização de obra viram uma linha só (chave 'sinal-obra');
    //   rotina: a 90105 (conservação rotineira por desempenho) é um pacote: os serviços vêm do texto do mês anterior;
    //   fora: material, transporte, administração local, mobilização, canteiro, ressarcimento e o material do tapa-buraco;
    //   oae: no 437 e no 438 (Produto 07), os grupos PONTES DE MADEIRA não entram no 05B: viram a sugestão do Produto 07.
    // O nome curto é por código do SIAC e vale para todos os contratos (decisão de 18/12): guardado em ct-393.dados.servNomes.
    var SS = (function () {
      var RX_SINAL = /SINALIZA\S*\s+DE\s+OBRAS?|BANDEIROLA|CANALIZA\S*\s+DE\s+TR|CAVALETE|CILINDRO\s+CANALIZ/i;
      var RX_PONTE = /PONTES?\s+DE\s+MADEIRA/i;
      var FORA = [
        ['mat', 'Material do tapa-buraco', /^(?:(?:AQUISI|TRANSP)\S*\s.*)?(?:\bCAP\b|CIMENTO\s+ASF|EMULS|ASF[AÁ]LTO\s+DILU|\bCM-?30\b)|^(?:USINAGEM\s+DE\s+)?CONCRETO\s+ASF|^SOLO\s+PARA\s+BASE\s+DE\s+REMENDO/i],
        ['transp', 'Transportes', /^TRANSP/i],
        ['aq', 'Aquisição de material', /^AQUISI/i],
        ['adm', 'Administração local', /ADMINISTRA\S*\s+LOCAL/i],
        ['mob', 'Mobilização e canteiro', /MOBILIZA|CANTEIRO|ALOJAMENTO|ACAMPAMENTO/i],
        ['ress', 'Ressarcimento', /RESSARC/i]
      ];
      // o nome que o site propõe na primeira vez: os nomes dos textos enviados na 46ª (o que a equipe já escrevia)
      var NOME0 = { 'sinal-obra': 'Sinalização de obras', '54394': 'Tapa buraco com serra corta piso', '83011014': 'Tapa buraco com pintura de ligação',
        '50868': 'Recomposição do revestimento primário', '86921': 'Recomposição do revestimento primário', '140100': 'Recomposição do revestimento primário',
        '50821': 'Solo brita', '90066': 'Fresagem descontinuada', '93458': 'Fresagem descontinuada', '299010': 'Fresagem descontinuada', '90736': 'Solo cimento',
        '83194': 'Remendo profundo', '92166': 'Reconformação da plataforma', '49772': 'Reconformação da plataforma', '4011481': 'Reciclagem',
        '804482': 'Enrocamento de pedras', '91951': 'Enrocamento de pedras', '90589': 'Reestabilização de base',
        '94562': 'Recomposição mecanizada de aterro com material de jazida', '49376': 'Recomposição mecanizada de aterro com material de jazida',
        '150535': 'Reconstrução de ponte de madeira' };
      var UN = { M3: 'm³', M2: 'm²', M: 'm', T: 't', TON: 't', MES: 'mês', 'MÊS': 'mês', UN: 'un', UND: 'un', HA: 'ha', KG: 'kg', L: 'l', KM: 'km', H: 'h', VB: 'vb', DIA: 'dia', CJ: 'cj' };
      // o SIAC cola a nota de quem lançou ("com reflexo na planilha de serviços. por FULANA em 20/10/2026 às 03:17", às vezes cortada)
      function desc(t) { return String(t || '').replace(/\s*com reflexo na planilha de servi[çc]os\.?[\s\S]*$/i, '').replace(/\s+por\s+[A-ZÀ-Ú][A-ZÀ-Ú ]{3,}(\s+em\b[\s\S]*)?$/, '').replace(/\s+/g, ' ').trim(); }
      function letras(x) { return String(x || '').toUpperCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^A-Z0-9]/g, ''); }
      function un(u) { var k = String(u || '').trim().toUpperCase(); return UN[k] || String(u || '').trim().toLowerCase(); }
      function grupoNum(g) { var m = /^\s*(\d+,\d+)/.exec(String(g || '')); return m ? m[1] : ''; }
      function frase(t) { var x = desc(t); if (x === x.toUpperCase()) x = x.toLowerCase(); return x.charAt(0).toUpperCase() + x.slice(1); }
      // o nome curto proposto: o da 46ª, ou a descrição do SIAC até o primeiro " - ", em letra normal
      var tem = function (o, k) { return !!o && Object.prototype.hasOwnProperty.call(o, k); };   // (Neon, 2ª) código "constructor" não lê o protótipo
      function nomePadrao(k, d) { if (tem(NOME0, k)) return NOME0[k]; var x = frase(d), p = x.split(/\s+[-–]\s+/)[0]; return (p.length >= 8 && /\s/.test(p) ? p : x).slice(0, 90).trim(); }
      function nome(k, d, guard) { var g = tem(guard, k) ? guard[k] : null; return g && String(g).trim() ? String(g).trim() : nomePadrao(k, d); }
      function cat(it, grupo, comOae) {
        var d = desc(it[2]);
        if (comOae && RX_PONTE.test(grupo)) return 'oae';
        for (var i = 0; i < FORA.length; i++) if (FORA[i][2].test(d)) return FORA[i][0];
        if (String(it[0]) === '90105' || /CONSERVA\S*\s+ROTINEIRA/i.test(d)) return 'rotina';
        if (RX_SINAL.test(grupo) || RX_SINAL.test(d)) return 'sinal';
        return 'entra';
      }
      // a medição do mês: a mesma regra dos produtos 14 (a última com início antes do fim do mês); é "do mês" se começa no mês
      function medDoMes(sv, iso) {
        if (!sv || !sv.med || !sv.itens) return null;
        var ns = Object.keys(sv.med).map(Number).filter(isFinite).sort(function (a, b) { return a - b; }), fim = iso.slice(0, 7), n = null, ult = null;
        ns.forEach(function (k) { var ini = String(sv.med[k].ini || ''); if (!ini) return; ult = k; if (ini.slice(0, 7) <= fim) n = k; });
        return { n: n, doMes: n != null && String(sv.med[n].ini || '').slice(0, 7) === fim, ult: ult };
      }
      // monta a lista para conferir da medição n
      function monta(sv, n, comOae) {
        var m = sv.med[n] || {}, linhas = 0, ent = Object.create(null), ordem = [], rot = null, fora = [], oae = [], gOae = [];
        (m.l || []).forEach(function (x) {
          var q = Number(x[1]) || 0, it = sv.itens[x[0]]; if (!it || !(q > 0.0005)) return;   // estorno (negativo) não é serviço executado
          linhas++;
          var g = String((sv.grupos || [])[it[1]] || ''), c = cat(it, g, comOae), cod = String(it[0]), d = desc(it[2]);
          if (c === 'rotina') { rot = rot || { cod: cod, desc: d, q: 0, un: un(it[3]) }; rot.q += q; return; }
          if (c === 'oae') { oae.push({ cod: cod, desc: d, q: q, un: un(it[3]), g: grupoNum(g) }); fora.push({ i: x[0], cod: cod, desc: d, q: q, un: un(it[3]), cat: c }); return; }   // a ponte fica de fora do 05B (dá para subir)
          if (c !== 'entra' && c !== 'sinal') { fora.push({ i: x[0], cod: cod, desc: d, q: q, un: un(it[3]), cat: c }); return; }
          var k = c === 'sinal' ? 'sinal-obra' : cod, e = ent[k];
          if (!e) { e = ent[k] = { k: k, cod: c === 'sinal' ? '' : cod, desc: c === 'sinal' ? (grupoNum(g) ? 'grupo ' + grupoNum(g) + ' ' : '') + (RX_SINAL.test(g) ? g.replace(/^\s*\d+,\d+\s*-\s*/, '').replace(/\s*-\s*\d.*$/, '').trim() : 'SINALIZAÇÃO DE OBRA') : d, q: 0, un: un(it[3]), n: 0, tipos: {} }; ordem.push(k); }
          e.n++; if (c !== 'sinal' && e.un === un(it[3])) e.q += q;
          if (c === 'sinal') [['PLACA', 'placas'], ['CONE', 'cones'], ['CAVALETE', 'cavaletes'], ['CILINDRO', 'cilindros'], ['BANDEIROLA', 'bandeirola']].forEach(function (w) { if (new RegExp('\\b' + w[0]).test(d.toUpperCase())) e.tipos[w[1]] = 1; });
        });
        (sv.grupos || []).forEach(function (g) { if (comOae && RX_PONTE.test(g) && grupoNum(g)) gOae.push(grupoNum(g)); });
        return { n: n, m: m, linhas: linhas, entram: ordem.map(function (k) { return ent[k]; }), rotina: rot, fora: fora, oae: oae, gruposOae: gOae };
      }
      // os serviços da rotina: as linhas do texto do mês anterior que não são o nome de um item do SIAC do contrato
      function rotinaDe(texto, sv, guard) {
        var nomes = Object.create(null);
        (sv.itens || []).forEach(function (it) { var g = String((sv.grupos || [])[it[1]] || ''), c = cat(it, g, false), k = c === 'sinal' ? 'sinal-obra' : String(it[0]); if (c === 'rotina') return; nomes[letras(nome(k, it[2], guard))] = 1; });
        Object.keys(NOME0).forEach(function (k) { nomes[letras(NOME0[k])] = 1; });
        Object.keys(guard || {}).forEach(function (k) { nomes[letras(guard[k])] = 1; });
        var ks = Object.keys(nomes), vis = Object.create(null);
        return (texto || []).map(function (x) { return String(x || '').trim(); }).filter(function (x) {
          var l = letras(x); if (!l || vis[l]) return false; vis[l] = 1;
          return !nomes[l] && !ks.some(function (k) { return l.length >= 6 && k.indexOf(l) === 0; });   // "Tapa buraco" é o começo de "Tapa buraco com serra corta piso"
        });
      }
      return { desc: desc, letras: letras, un: un, nome: nome, nomePadrao: nomePadrao, medDoMes: medDoMes, monta: monta, rotinaDe: rotinaDe, NOME0: NOME0, FORA: FORA, cat: cat };
    })();
    // </servsiac>
    // v434 (item 7, prancha Sup 25): no lugar das sugestões da v376, o quadro "Medido no SIAC" em cima da lista de Textos do mês, nos 8
    // contratos de conservação dos Produtos 05A e 05B. Nada troca sozinho: o texto só muda pelos dois botões (decisão de 18/12).
    // O que se marca no quadro vale só nesta sessão; o nome curto fica guardado em ct-393.dados.servNomes (o mesmo campo de ficha da
    // supervisora que o site já grava, como equipeSup), um nome por código do SIAC, para todos os contratos.
    var ssEst = {};   // (Neon, 1ª) zerado em abrir(), mesSai(), mes-ed, depois de gravar e quando a sessão dos documentos troca (outra pessoa)
    function ssNomes() { var c = api.sup393 && api.sup393(), g = c && c.servNomes; return g && typeof g === 'object' && !Array.isArray(g) ? g : {}; }
    // (Neon, 2ª) sem uid (códigos gerais antigos), a sessão separa as pessoas; os mapas sem protótipo (código "constructor")
    function ssMapa() { return Object.create(null); }
    function ssE(cid, iso) { var k = ((api.uid && api.uid()) || (api.docs && api.docs.sessao ? api.docs.sessao() : '')) + '|' + cid + '|' + (iso || mesSel); return ssEst[k] || (ssEst[k] = { k: ssMapa(), rot: ssMapa(), rotOn: true, up: ssMapa(), nome: ssMapa(), foraAb: true }); }
    function ssVale(cid, iso) { return relCts('05A', iso).concat(relCts('05B', iso)).indexOf(cid) >= 0; }
    function ssEmp(cid) { var c = ct(cid), e = String((c && c.executora) || '').split(' (')[0].trim(); return e.split(/\s+(?:Constru|Engenharia|Com[eé]rcio|Ltda|S\/A|S\.A|Servi[çc]os|Infraestrutura|Seguran)/i)[0].trim(); }
    function ssQ(v, u) { return Number(v || 0).toLocaleString('pt-BR', { maximumFractionDigits: 2 }) + (u ? ' ' + u : ''); }
    function ssTxtObj(cid, iso) { var r = mesRow(cid, iso); return mesR && iso === mesSel && cidAt() === cid ? mesR.textos : r && r.dados && r.dados.textos; }
    function ssTexto(cid, iso) { var t = ssTxtObj(cid, iso); return limpaServ(t && t.servicos); }
    // a lista para conferir: o que está marcado (est = null: tudo como o site propõe, para o aviso do Painel)
    function ssRascunho(cid, iso, est) {
      pvCarrega(cid);
      var r = pvDados[cid]; if (!r) return pvErr[cid] ? { erro: pvErr[cid] } : { lendo: 1 };
      var sv = r.base && r.base.siac && r.base.siac.servicos;
      if (!sv || !sv.itens || !sv.med) return { semSv: 1 };
      var dm = SS.medDoMes(sv, iso);
      if (!dm.doMes) {
        var mu = dm.n != null ? sv.med[dm.n] : null, mi = mu && /^(\d{4})-(\d{2})/.exec(mu.ini || '');
        return { sem: 1, esperado: mi ? dm.n + (Number(iso.slice(0, 4)) - Number(mi[1])) * 12 + Number(iso.slice(5, 7)) - Number(mi[2]) : null };
      }
      var G = ssNomes(), g = SS.monta(sv, dm.n, temOae(cid)), e0 = est || { k: ssMapa(), rot: ssMapa(), rotOn: true, up: ssMapa(), nome: ssMapa() };
      // (Neon, 1ª) o que a pessoa tirou de propósito e salvou (textos.siac.sem da mesma medição) vale no resumo, no Painel e ao Editar de novo
      var tS = ssTxtObj(cid, iso), sem = tS && tS.siac && tS.siac.n === dm.n && Array.isArray(tS.siac.sem) ? tS.siac.sem : [];
      if (!est || est.semN !== dm.n) { sem.forEach(function (k) { if (e0.k[k] === undefined) e0.k[k] = false; }); if (est) est.semN = dm.n; }
      var ant = mesSoma(iso, -1), r0 = mesRow(cid, ant), t0 = r0 && r0.dados && r0.dados.textos, rN = mesRow(cid, iso), tN = rN && rN.dados && rN.dados.textos;
      var t0l = limpaServ(t0 && t0.servicos), base = t0l.length ? t0l : limpaServ(tN ? tN.servicos : mesR && mesR.textos ? mesR.textos.servicos : []);
      var rot = g.rotina ? SS.rotinaDe(base, sv, G) : [];
      var ent = g.entram.slice(), fora = [];
      g.fora.forEach(function (x) {
        if (!e0.up[x.cod]) { fora.push({ cod: x.cod, desc: x.desc, q: x.q, un: x.un, cat: x.cat }); return; }   // uma linha por linha do SIAC (o mesmo transporte em dois grupos conta duas vezes, como na prancha)
        var e = ent.filter(function (y) { return y.k === x.cod; })[0];
        if (e) e.q += x.q; else ent.push({ k: x.cod, cod: x.cod, desc: x.desc, q: x.q, un: x.un, n: 1, tipos: {}, subiu: 1 });
      });
      var nomeDe = function (e) { var v = e0.nome[e.k]; return String(v != null ? v : SS.nome(e.k, e.desc, G)).replace(/\s+/g, ' ').trim(); };
      var nomes = [], vis = Object.create(null), poe = function (x) { var l = SS.letras(x); if (l && !vis[l]) { vis[l] = 1; nomes.push(x); } };
      ent.forEach(function (e) { if (e0.k[e.k] !== false) poe(nomeDe(e)); });
      if (g.rotina && e0.rotOn !== false) rot.forEach(function (x) { if (e0.rot[SS.letras(x)] !== false) poe(x); });
      return { n: dm.n, md: sv.med[dm.n], sv: sv, g: g, ent: ent, fora: fora, rot: rot, rotDe: t0l.length ? 'do texto de ' + mesNome(ant).split(' de ')[0] : 'do texto deste mês', nomes: nomes, nomeDe: nomeDe, G: G };
    }
    function ssBate(x, txt) { var t = txt.map(SS.letras), b = x.nomes.filter(function (n) { return t.indexOf(SS.letras(n)) >= 0; }).length; return { b: b, de: x.nomes.length, ok: x.nomes.length > 0 && b === x.nomes.length }; }
    function ssSelo(s) { return '<span class="sup-ss-selo' + (s.ok ? ' ok' : '') + '" role="status" aria-live="polite">bate com o texto: ' + s.b + ' de ' + s.de + '</span>'; }
    function ssFaixa(cid, iso, x, t) {
      var c = ct(cid), num = c ? n3(c) || ctRot(cid) : cid.replace('ct-', ''), mN = mesNome(iso).split(' de ')[0], ant = mesNome(mesSoma(iso, -1)).split(' de ')[0];
      return '<div class="sup-ss-faixa" data-cid="' + esc(cid) + '"><b>' + (x.semSv ? 'Os relatórios A e C do SIAC do ' + esc(num) + ' ainda não estão no banco.' : 'A medição de ' + esc(mN) + ' do ' + esc(num) + ' ainda não está no SIAC.') + '</b> ' +
        (t && t.conf ? 'Fica o texto como está; confira com a equipe.' : 'Fica o texto copiado de ' + esc(ant) + '; confira com a equipe.') +
        (x.esperado ? ' Quando a conferência do SIAC trouxer a ' + x.esperado + 'ª, esta faixa mostra o que mudou.' : ' Quando a conferência do SIAC trouxer a medição, esta faixa mostra o que mudou.') + '</div>';
    }
    var SS_CAT = { mat: 'material', aq: 'material', transp: 'transporte', adm: 'administração', mob: 'mobilização e canteiro', ress: 'ressarcimento', oae: 'pontes de madeira' };
    var SS_CATT = { mat: 'Material do tapa-buraco', aq: 'Aquisição de material', transp: 'Transportes', adm: 'Administração local', mob: 'Mobilização e canteiro', ress: 'Ressarcimento' };
    var SS_TIPOS = ['placas', 'cones', 'cavaletes', 'cilindros', 'bandeirola'];
    function ssDesc(e) {
      if (e.k === 'sinal-obra') { var tp = SS_TIPOS.filter(function (w) { return e.tipos[w]; }); return e.desc + ' · ' + e.n + (e.n > 1 ? ' itens' : ' item') + (tp.length ? ' (' + tp.join(', ') + ')' : ''); }
      return e.cod + ' · ' + e.desc + ' · ' + ssQ(e.q, e.un);
    }
    function ssHtml(cid, t, ed) {
      if (!ssVale(cid, mesSel)) return '';
      var est = ed ? ssE(cid) : null, x = ssRascunho(cid, mesSel, est);   // (Neon, 2ª) o modo de ver não guarda estado: relê o salvo sempre
      if (x.lendo) return '<p class="sup-nota sup-cinza sup-ss-lendo" data-cid="' + esc(cid) + '">Lendo a medição do SIAC para montar a lista do mês…</p>';
      if (x.erro) return '<p class="sup-nota sup-falta sup-ss-erro" data-cid="' + esc(cid) + '">Não deu para ler a medição do SIAC agora: fica o texto de baixo. <button type="button" class="btn small" data-s="pv-de-novo" data-cid="' + esc(cid) + '">Tentar de novo</button></p>';   // (Neon, 1ª)
      if (x.sem || x.semSv) return ssFaixa(cid, mesSel, x, t);
      var txt = ssTexto(cid, mesSel), s = ssBate(x, txt), md = x.md, emp = ssEmp(cid);
      var cab = '<div class="sup-ss-h"><b id="ssT-' + esc(cid) + '">Medido no SIAC · ' + x.n + 'ª medição' + (emp ? ' da ' + esc(emp) : '') + (md.ini ? ' · ' + esc(dBr(md.ini).slice(0, 5)) + ' a ' + esc(dBr(md.fim || md.ini)) : '') + '</b>' +
        '<span class="sup-cinza">relatórios A e C' + (x.sv.lido ? ' lidos em ' + esc(dBr(x.sv.lido)) : '') + ' · ' + x.g.linhas + (x.g.linhas === 1 ? ' item' : ' itens') + ' com quantidade</span>' + ssSelo(s) + '</div>';
      if (!ed) {
        var falta = x.nomes.filter(function (n) { return txt.map(SS.letras).indexOf(SS.letras(n)) < 0; });
        return '<div class="sup-ss sup-ss-ver" data-cid="' + esc(cid) + '">' + cab + (falta.length ? '<p class="sup-ss-p">Medido e fora do texto: ' + esc(falta.join('; ')) + '.' + (api.pode() ? ' Para conferir, toque em Editar.' : '') + '</p>' : '') + '</div>';
      }
      var lin = x.ent.map(function (e) {
        var on = est.k[e.k] !== false, nm = x.nomeDe(e);
        return '<label class="sup-ss-ck"><input type="checkbox" data-ssk="' + esc(e.k) + '"' + (on ? ' checked' : '') + ' aria-label="' + esc(nm || e.desc) + ': entra no texto"></label>' +
          '<input type="text" data-ssn="' + esc(e.k) + '" value="' + esc(nm) + '" aria-label="Nome no texto (' + esc(e.k === 'sinal-obra' ? 'sinalização de obra' : e.cod) + ')"' + (on ? '' : ' disabled') + '>' +
          '<span class="sup-ss-d">' + esc(ssDesc(e)) + (e.subiu ? ' <small>(veio de "Ficam de fora")</small>' : '') + '</span>';
      }).join('');
      var rt = x.g.rotina, rotH = '';
      if (rt) {
        lin += '<label class="sup-ss-ck"><input type="checkbox" data-ssrot="1"' + (est.rotOn !== false ? ' checked' : '') + ' aria-label="Rotina por desempenho: entra no texto"></label><span class="sup-ss-rt">Rotina por desempenho</span>' +
          '<span class="sup-ss-d">' + esc(rt.cod + ' · ' + rt.desc + ' · ' + ssQ(rt.q, rt.un)) + '</span>';
        rotH = '<div class="sup-ss-rot"><span>O SIAC mede a rotina como pacote, sem dizer quais serviços. Ficam os ' + esc(x.rotDe) + '; tire o que não houve:</span>' +
          (x.rot.length ? '<div class="sup-ss-rotl">' + x.rot.map(function (r1) { var l = SS.letras(r1); return '<label><input type="checkbox" data-ssr="' + esc(l) + '"' + (est.rot[l] !== false ? ' checked' : '') + (est.rotOn === false ? ' disabled' : '') + '> ' + esc(r1) + '</label>'; }).join('') + '</div>'
            : '<small class="sup-cinza">Nenhum serviço da rotina ' + esc(x.rotDe) + ': escreva no campo de baixo.</small>') + '</div>';
      }
      var cats = [], porCat = {};
      x.fora.forEach(function (y) { if (!porCat[y.cat]) { porCat[y.cat] = []; cats.push(y.cat); } porCat[y.cat].push(y); });
      var palavras = cats.map(function (k) { return SS_CAT[k]; }).filter(function (v, i, a) { return a.indexOf(v) === i; });
      var foraH = x.fora.length ? '<details class="sup-ss-fora"' + (est.foraAb ? ' open' : '') + '><summary>Ficam de fora · ' + x.fora.length + (x.fora.length === 1 ? ' item' : ' itens') + ' (' + esc(palavras.length > 1 ? palavras.slice(0, -1).join(', ') + ' e ' + palavras[palavras.length - 1] : palavras[0]) + ')</summary><ul>' +
        cats.map(function (k) {
          return '<li><b>' + esc(k === 'oae' ? 'Pontes de madeira (vão para a pergunta do Produto 07)' : SS_CATT[k]) + '</b>' + porCat[k].map(function (y) {
            return '<label><input type="checkbox" data-ssup="' + esc(y.cod) + '"> ' + esc(y.cod + ' · ' + y.desc + ' · ' + ssQ(y.q, y.un)) + '</label>';
          }).join('') + '</li>';
        }).join('') + '</ul><span class="sup-cinza">Quer pôr algum no texto? Marque aqui e ele sobe para "Entram no texto".</span></details>' : '';
      return '<div class="sup-ss" data-cid="' + esc(cid) + '" role="group" aria-labelledby="ssT-' + esc(cid) + '">' + cab +
        '<div class="sup-ss-ent"><div class="sup-ss-tt">Entram no texto</div>' + (lin ? '<div class="sup-ss-g">' + lin + '</div>' : '<small class="sup-cinza">Nenhum serviço desta medição entra no texto.</small>') + rotH + '</div>' + foraH +
        '<div class="sup-ss-bts"><button type="button" class="btn primary" data-s="ss-usar" data-cid="' + esc(cid) + '">Usar esta lista no texto</button><button type="button" class="btn" data-s="ss-junta" data-cid="' + esc(cid) + '">Só juntar o que falta</button>' +
        '<span class="sup-cinza">o texto de baixo continua editável; o nome escrito em cada serviço fica guardado para os meses seguintes</span></div></div>';
    }
    // Produto 07 (437 e 438): a sugestão do SIAC para "Houve serviço de OAE no mês?", pelos grupos PONTES DE MADEIRA
    function ssOae(cid) {
      if (!temOae(cid) || !ssVale(cid, mesSel)) return '';
      var x = ssRascunho(cid, mesSel, null), mN = mesNome(mesSel).split(' de ')[0];
      if (x.lendo || x.erro) return '';
      var id = ' id="ssOae-' + esc(cid) + '"';
      if (x.sem || x.semSv) return '<span class="sup-ss-oae"' + id + '>Sugestão do SIAC: sem a medição de ' + esc(mN) + ' no SIAC, o site não sugere. A escolha continua com vocês.</span>';
      var gs = x.g.gruposOae.length ? ' (' + x.g.gruposOae.join('; ') + ')' : '';
      if (!x.g.oae.length) return '<span class="sup-ss-oae"' + id + '>Sugestão do SIAC: <b>Não</b>. Nenhum item dos grupos PONTES DE MADEIRA' + esc(gs) + ' foi medido na ' + x.n + 'ª. Quando houver, a sugestão vira "Sim" e lista o serviço da ponte. A escolha continua com vocês.</span>';
      var l = [], soma = {}; x.g.oae.forEach(function (o) { var nm = SS.nome(o.cod, o.desc, x.G), k = SS.letras(nm) + '|' + o.un; if (!soma[k]) { soma[k] = { nm: nm, q: 0, un: o.un }; l.push(soma[k]); } soma[k].q += o.q; });   // (Neon, 1ª) o mesmo serviço em dois grupos de ponte soma
      l = l.map(function (o) { return o.nm + ' (' + ssQ(o.q, o.un) + ')'; });
      return '<span class="sup-ss-oae"' + id + '>Sugestão do SIAC: <b>Sim</b>. Medido na ' + x.n + 'ª nos grupos PONTES DE MADEIRA' + esc(gs) + ': ' + esc(l.join('; ')) + '. A escolha continua com vocês.</span>';
    }
    // o selo e o que depende do que está marcado, sem redesenhar o que se digita
    function ssAtualiza(cid) {
      var q = f && f.querySelector('.sup-ss[data-cid="' + cid + '"]'); if (!q) return;
      var x = ssRascunho(cid, mesSel, ssE(cid)); if (!x.nomes) return;
      var sl = q.querySelector('.sup-ss-selo'), sb = ssBate(x, ssTexto(cid, mesSel)), tx = 'bate com o texto: ' + sb.b + ' de ' + sb.de;   // (Neon, 1ª) o mesmo elemento: o leitor de tela anuncia a mudança
      if (sl) { if (sl.textContent !== tx) sl.textContent = tx; sl.className = 'sup-ss-selo' + (sb.ok ? ' ok' : ''); }
    }
    function ssRefaz(cid, foco) {
      var q = f && f.querySelector('.sup-ss[data-cid="' + cid + '"]'); if (!q) return;
      var dt = q.querySelector('.sup-ss-fora'); if (dt) ssE(cid).foraAb = dt.open;
      q.outerHTML = ssHtml(cid, mesR && mesR.textos, !!mesR);
      var n = foco && f.querySelector(foco); if (n) { try { n.focus({ preventScroll: true }); } catch (e) { /* navegador antigo */ } }
    }
    function ssCampo(t) {
      var q = t.closest('.sup-ss'); if (!q || !mesR) return false;
      var cid = q.getAttribute('data-cid'), est = ssE(cid);
      var sel = function (v) { return String(v).replace(/["\\]/g, '\\$&'); };   // (Neon, 2ª) código com aspas ou barra invertida, como no focoChave
      if (t.hasAttribute('data-ssk')) { est.k[t.getAttribute('data-ssk')] = t.checked; var nn = q.querySelector('[data-ssn="' + sel(t.getAttribute('data-ssk')) + '"]'); if (nn) nn.disabled = !t.checked; }
      else if (t.hasAttribute('data-ssn')) est.nome[t.getAttribute('data-ssn')] = t.value;
      else if (t.hasAttribute('data-ssrot')) { est.rotOn = t.checked; [].forEach.call(q.querySelectorAll('[data-ssr]'), function (z) { z.disabled = !t.checked; }); }
      else if (t.hasAttribute('data-ssr')) est.rot[t.getAttribute('data-ssr')] = t.checked;
      else if (t.hasAttribute('data-ssup')) { if (!t.checked) return true; est.up[t.getAttribute('data-ssup')] = 1; ssRefaz(cid, '.sup-ss[data-cid="' + sel(cid) + '"] [data-ssn="' + sel(t.getAttribute('data-ssup')) + '"]'); api.toast('Subiu para "Entram no texto".', 2500); return true; }
      else return false;
      ssAtualiza(cid); return true;
    }
    function ssAcao(a, b) {
      if (mesGrav) { api.toast('Gravando: espere terminar.', 3000); return; }
      if (!api.pode()) { api.toast('Seu acesso não muda os textos do mês.', 4000); return; }   // (Neon, 1ª)
      var cid = b.getAttribute('data-cid'), est = ssE(cid), x = ssRascunho(cid, mesSel, est), ta = f.querySelector('textarea[data-mt="servicos"]');
      if (!x.nomes || !ta || !mesR || !mesR.textos) return;
      if (!x.nomes.length) { api.toast('Marque ao menos um serviço.', 3000); return; }
      var hoje = ta.value.split('\n').map(function (y) { return y.trim(); }).filter(Boolean), hl = hoje.map(SS.letras), nova;
      if (a === 'ss-junta') nova = hoje.concat(x.nomes.filter(function (n) { return hl.indexOf(SS.letras(n)) < 0; }));
      else {   // troca a lista; o que já estava no texto fica na ordem de antes, o novo vem depois
        var nl = x.nomes.map(SS.letras);   // (Neon, 1ª) na posição de antes, mas com a grafia nova (acento, hífen, maiúscula)
        nova = hoje.filter(function (h, i) { return nl.indexOf(hl[i]) >= 0 && hl.indexOf(hl[i]) === i; }).map(function (h) { return x.nomes[nl.indexOf(SS.letras(h))]; }).concat(x.nomes.filter(function (n) { return hl.indexOf(SS.letras(n)) < 0; }));
      }
      ta.value = nova.join('\n'); ta.dispatchEvent(new Event('input', { bubbles: true }));
      // o mês guarda qual medição foi conferida e o que a pessoa tirou de propósito (o aviso do Painel não volta a pedir esses)
      mesR.textos.siac = { n: x.n, sem: x.ent.filter(function (e) { return est.k[e.k] === false; }).map(function (e) { return e.k; }) };
      // o nome curto: um por código, para todos os contratos; só os marcados e só o que mudou, cada código no seu subcampo
      // (servNomes.<código>): o nome que outra pessoa guardou para outro código fica (Neon, 1ª)
      var G = ssNomes(), mud = 0, ok = 0, rec = [], negou = 0;
      x.ent.forEach(function (e) {
        if (est.k[e.k] === false) return;
        var v = est.nome[e.k]; if (v == null) return; v = String(v).replace(/\s+/g, ' ').trim();
        if (!v || v === SS.nome(e.k, e.desc, G)) return;
        mud++; var r = api.gravarSupSub ? api.gravarSupSub('servNomes', e.k, v) : false;
        if (r === true) ok++; else if (r === 'chave') rec.push(e.k === 'sinal-obra' ? 'sinalização de obra' : e.cod); else negou++;
      });
      var on = !api.online || api.online(), nn = function (n) { return n + (n > 1 ? ' nomes' : ' nome'); };
      api.toast((a === 'ss-junta' ? 'Juntados ao texto os serviços que faltavam' : 'A lista do texto foi trocada pela do SIAC') + ' (salve o mês para guardar).' +
        (!ok ? '' : on ? ' ' + nn(ok) + ' enviado' + (ok > 1 ? 's' : '') + ' ao banco para os meses seguintes.' : ' ' + nn(ok) + ' na fila: ' + (ok > 1 ? 'vão' : 'vai') + ' para o banco quando a conexão com ele voltar.') +
        (rec.length ? ' Não deu para guardar o nome ' + (rec.length > 1 ? 'dos códigos ' : 'do código ') + rec.map(function (c) { return '"' + String(c).slice(0, 40) + (String(c).length > 40 ? '…' : '') + '"'; }).join(', ') + ': o código do SIAC não serve como chave (fica só neste texto).' : '') +
        (negou ? ' ' + (negou > 1 ? 'Os nomes não ficaram guardados' : 'O nome não ficou guardado') + ' (sem permissão, ou o site está só para consulta nesta aba).' : ''), 7000);
      ssAtualiza(cid);
    }
    // o aviso do Painel do mês (decisão 3 de 18/12, sem travar): o texto já conferido e o SIAC com um serviço que não está nele
    function ssAvisos(iso) {
      var cs = relCts('05A', iso).concat(relCts('05B', iso)).filter(function (id, i, a) { return a.indexOf(id) === i && ctX(id); }), out = [];
      cs.forEach(function (cid) {
        var r = mesRow(cid, iso), t = r && r.dados && r.dados.textos; if (!t || !t.conf) return;
        var x = ssRascunho(cid, iso, null); if (!x.nomes) return;
        var sem = t.siac && t.siac.n === x.n ? t.siac.sem || [] : [], txt = limpaServ(t.servicos).map(SS.letras);
        var falta = x.ent.filter(function (e) { return sem.indexOf(e.k) < 0 && txt.indexOf(SS.letras(x.nomeDe(e))) < 0; }).map(x.nomeDe);
        if (falta.length) out.push({ cid: cid, falta: falta });
      });
      return out;
    }
    function ssAvisosHtml(rf) {
      var l = ssAvisos(rf.iso), mN = mesNome(rf.iso).split(' de ')[0]; if (!l.length) return '';
      return l.map(function (a) {
        var c = ctX(a.cid), num = c ? n3(c) : a.cid.replace('ct-', '');
        return '<div class="sup-ss-faixa sup-ss-av" data-cid="' + esc(a.cid) + '"><b>CT ' + esc(num) + ' · ' + esc(mN) + ':</b> o SIAC trouxe ' + (a.falta.length > 1 ? a.falta.length + ' serviços que não estão' : 'um serviço que não está') + ' no texto (exemplo: "' + esc(a.falta[0]) + '"). ' +
          '<button type="button" class="sup-ss-link" data-s="pg" data-v="mes:' + esc(a.cid) + '" data-mes="' + esc(rf.iso) + '" data-rola="textos">Abrir os textos de ' + esc(mN) + '</button></div>';
      }).join('');
    }
    // ---------------- v435 (22/12/2026, pranchas 4 e 9): a medição da construtora que ainda não está no SEI, nos Produtos 05A e 05B.
    // Fica no mês do contrato, ao lado das partes (como os eventos): sup_mes.dados.sei = { fora, fotos: 'anexo' | 'depois', por, em }. Fora das
    // partes de propósito: a cópia do mês anterior não leva. No mês em que o que faltou é resolvido, dados.seiCompl[mês] = { op: 'incluir' |
    // 'dispensar', por, em } (o mês de origem pode já estar entregue, só leitura). O site nunca desliga sozinho.
    function seiDe(cid, iso) { var r = mesRow(cid, iso), s = r && r.dados && r.dados.sei; return s && s.fora === true && seiVale(cid, iso) ? s : null; }
    function seiVale(cid, iso) { return !!iso && relCts('05A', iso).concat(relCts('05B', iso)).indexOf(cid) >= 0; }
    function seiServ(cid, iso) { var t = relParte(cid, iso, 'textos'); return limpaServ(t && t.servicos).length > 0; }
    // as medições da construtora daquele mês que já estão no site (null: ainda não leu)
    function seiMps(cid, iso) { return msD ? (msD.constr || []).filter(function (m) { return m.c === cid && String(m.ref || '').slice(0, 7) === String(iso).slice(0, 7); }).map(function (m) { return Number(m.n) || 0; }) : null; }
    function seiDia(em) { var d = new Date(em); return isNaN(d) ? '' : d.toLocaleDateString('pt-BR'); }   // o dia daqui, não o do horário universal
    function seiEnt(iso) { return !!medEntregue(mesMed(iso)); }   // relatório já entregue: não se fala mais em desligar
    // o que fica para o relatório seguinte
    function seiItens(serv, foto) { return (serv ? [] : ['Serviços executados']).concat(foto ? [] : ['Registro fotográfico'], ['Diário de obra', 'Controle tecnológico']); }
    function seiTxt(serv, foto) {   // o aviso que a equipe usa desde agosto de 2026
      return 'Em relação ao período de atividades do referido mês, a medição correspondente ainda não se encontra disponível no Sistema Eletrônico de Informações (SEI). ' +
        (serv && foto ? 'Os serviços executados e o registro fotográfico apresentados neste relatório foram extraídos dos relatórios semanais de atividades da Unidade Local. '
          : serv ? 'Os serviços executados apresentados neste relatório foram extraídos dos relatórios semanais de atividades da Unidade Local. '
            : foto ? 'O registro fotográfico apresentado neste relatório foi extraído dos relatórios semanais de atividades da Unidade Local. ' : '') +
        'Em decorrência desta pendência, os seguintes itens serão inseridos de forma integral no relatório subsequente:';
    }
    // (Neon) a escolha vale para aquela vez em que a chave foi ligada: desligou e ligou de novo, pergunta outra vez
    function seiOp(cid, em, de) { var r = mesRow(cid, em), c = r && r.dados && r.dados.seiCompl; c = c && c[de]; return c && /^(incluir|dispensar)$/.test(c.op) && (!c.seiEm || c.seiEm === (seiDe(cid, de) || {}).em) ? c : null; }
    // os meses anteriores que saíram com o aviso e ainda não foram resolvidos num relatório antes deste (só vale o mês em que o contrato estava no 05)
    function seiAbertas(cid, iso) {
      if (!mesRows || !iso) return [];
      return Object.keys(mesRows).filter(function (k) { var p = k.split('|'); return p[0] === cid && p[1] < iso && !!seiDe(cid, p[1]); }).map(function (k) { return k.split('|')[1]; }).sort().filter(function (de) {
        for (var m = mesSoma(de, 1); m < iso; m = mesSoma(m, 1)) if (seiVale(cid, m) && seiOp(cid, m, de)) return false;
        return true;
      });
    }
    function seiPend(cid, iso) {
      return !iso || !seiVale(cid, iso) ? [] : seiAbertas(cid, iso).map(function (de) { var s = seiDe(cid, de); return { mes: de, op: seiOp(cid, iso, de), itens: seiItens(seiServ(cid, de), s.fotos !== 'depois'), mps: seiMps(cid, de) }; });
    }
    function seiChegou(p) { return p.mps && p.mps.length ? seiJa(p.mps).replace(/^./, function (x) { return x.toUpperCase(); }) + '.' : p.mps ? 'A medição ainda não chegou ao site.' : msErr ? 'Não deu para conferir se a medição já está no site.' : 'Conferindo se a medição já está no site…'; }
    function seiLista(l) { l = l.map(function (x, i) { return i ? x.toLowerCase() : x; }); return l.length > 1 ? l.slice(0, -1).join(', ') + ' e ' + l[l.length - 1] : l[0] || ''; }
    function seiOrd(l) { l = l.slice().sort(function (a, b) { return a - b; }).map(function (n) { return n + 'ª'; }); return l.length > 1 ? l.slice(0, -1).join(', ') + ' e ' + l[l.length - 1] : l[0] || ''; }
    function seiJa(l, comp) { return l.length > 1 ? 'as ' + seiOrd(l) + ' medições' + (comp || '') + ' já estão no site' : 'a ' + seiOrd(l) + ' medição' + (comp || '') + ' já está no site'; }
    function seiHtml(cid) {
      if (!mesRows || !seiVale(cid, mesSel)) return '';
      var s = seiDe(cid, mesSel), pr = relCts('05B', mesSel).indexOf(cid) >= 0 ? '05B' : '05A', mps = seiMps(cid, mesSel) || [], ent = seiEnt(mesSel), pode = api.pode() && !mesR && !ent, tr = mesGrav ? ' disabled' : '';
      var quem = s ? 'Ligado por ' + esc(s.por || '?') + (s.em ? ' em ' + esc(seiDia(s.em)) : '') + '. ' : '';
      var h = '<section class="sup-mes-sec sup-sei' + (s ? ' on' : '') + '" id="supSec-sei"><div class="sup-sei-l"><button type="button" role="switch" class="sup-sw" data-s="mes-sei" data-cid="' + esc(cid) + '" aria-checked="' + !!s + '" aria-labelledby="supSeiT"' + (pode ? tr : ' disabled') + '><i></i></button>' +
        '<span id="supSeiT"><b>A medição da construtora ainda não está no SEI</b></span></div>' +
        '<p class="sup-nota">' + quem + 'Vale para o P' + pr + ' deste mês: o capítulo sai com o aviso, e o diário e o controle tecnológico ficam para o relatório seguinte.' + (ent ? '' : ' Desligue quando a medição chegar: o que estava preenchido volta.') + (mesR ? ' <b>Salve ou cancele a edição para mudar.</b>' : '') + '</p>' +
        (ent || mesR || !relRef() || relRef().iso !== mesSel ? '' : '<p class="sup-nota"><button type="button" class="btn small" data-s="pg" data-v="semanais">Ler os relatórios semanais ›</button></p>');   // v445
      if (s && mps.length) h += '<div class="sup-sei-av"><b>' + esc(seiJa(mps, ' da construtora, de ' + mesNome(mesSel) + ',').replace(/^./, function (x) { return x.toUpperCase(); })) + '.</b> ' + (ent ? 'O relatório de ' + esc(mesNome(mesSel)) + ' foi entregue com o aviso: o que faltou aparece no mês seguinte.' : 'Se o relatório ainda não saiu, desligue a chave para ele sair completo. Se já saiu com o aviso, deixe ligada: o que faltou aparece no mês seguinte.') + '</div>';
      if (s) {
        var fo = s.fotos !== 'depois', sv = seiServ(cid, mesSel);
        h += '<div class="sup-sei-f"><span id="supSeiF">Fotos do mês</span><div class="sup-seg" role="group" aria-labelledby="supSeiF">' +
          [['anexo', 'Vão no relatório'], ['depois', 'Ficam para o seguinte']].map(function (x) { return '<button type="button" data-s="mes-sei-foto" data-v="' + x[0] + '" data-cid="' + esc(cid) + '" aria-pressed="' + ((x[0] === 'anexo') === fo) + '"' + (pode ? tr : ' disabled') + '>' + x[1] + '</button>'; }).join('') + '</div></div>' +
          '<div class="sup-prev sup-sei-p"><b>Como sai no P' + pr + '</b><p>' + esc(seiTxt(sv, fo)) + '</p><ul>' + seiItens(sv, fo).map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul></div>' +
          (sv ? '' : '<p class="sup-nota sup-falta">Sem a lista de serviços nos Textos do mês: o aviso diz que ela também fica para o relatório seguinte.</p>');
      }
      seiPend(cid, mesSel).forEach(function (p) {
        var nm = mesNome(p.mes), sl = seiLista(p.itens);
        h += '<div class="sup-sei-pd"><b>' + esc(nm.charAt(0).toUpperCase() + nm.slice(1)) + ' saiu com o aviso.</b> Ficou para depois: ' + esc(sl.charAt(0).toLowerCase() + sl.slice(1)) + '. ' +
          (p.op ? (p.op.op === 'incluir' ? 'Entra neste relatório: envie o PDF em Relatórios e anexos, em "' + esc(seiAnx(p.mes)) + '".' : 'Dispensado.') + ' <small class="sup-cinza">' + esc(p.op.por || '') + '</small>' +
            (pode ? ' <button type="button" class="btn small" data-s="mes-sei-op" data-v="" data-m="' + esc(p.mes) + '" data-cid="' + esc(cid) + '"' + tr + '>Desfazer</button>' : '')
            : esc(seiChegou(p)) +
              (pode ? '<span class="sup-sei-b"><button type="button" class="btn small" data-s="mes-sei-op" data-v="incluir" data-m="' + esc(p.mes) + '" data-cid="' + esc(cid) + '"' + tr + '>Incluir neste relatório</button> <button type="button" class="btn small" data-s="mes-sei-op" data-v="dispensar" data-m="' + esc(p.mes) + '" data-cid="' + esc(cid) + '"' + tr + '>Dispensar</button></span>' : '')) + '</div>';
      });
      return h + '</section>';
    }
    function seiAnx(de) { return 'Complemento de ' + mesNome(de, true); }
    function seiGrava(cid, mudar, msg) {
      if (mesGrav || mesR || !api.pode() || !seiVale(cid, mesSel)) return;
      if (!mesLido()) { api.toast('Os meses ainda não foram lidos. Lendo de novo: tente outra vez em instantes.', 5000); mesCarrega(true); return; }
      if (relOcupado()) { api.toast('Espere terminar o que está sendo montado ou enviado.', 4000); return; }
      var r = mesRow(cid, mesSel), d = JSON.parse(JSON.stringify((r && r.dados) || {})), ab0 = msAbre;
      if (mudar(d, { por: api.nome(), em: new Date().toISOString() }) === false) return;
      mesGrav = true; desenha('manter');
      mesGuarda(cid, d, r ? r.versao : 0).then(function () { if (ab0 !== msAbre) return; mesGrav = false; relRes = {}; anxDfpMemo = {}; api.toast(msg, 4000); desenha('manter'); },
        function (e) { if (ab0 !== msAbre) return; mesGrav = false; api.toast('Não deu para gravar: ' + erroTxt(e) + '.', 6000); if (mesVai) mesFila = true; else mesCarrega(true); desenha('manter'); });
    }
    function seiAcao(a, b, cid) {
      var mN = mesNome(mesSel), s = seiDe(cid, mesSel);
      if (a === 'mes-sei') seiGrava(cid, function (d, q) { var x = d.sei || {}; d.sei = { fora: !s, fotos: x.fotos === 'depois' ? 'depois' : 'anexo', por: q.por, em: q.em }; }, ctRot(cid) + ' · ' + mN + (s ? ': a medição está no SEI.' : ': sai com o aviso de que a medição ainda não está no SEI.'));
      else if (a === 'mes-sei-foto') seiGrava(cid, function (d) { if (!s || (s.fotos === 'depois' ? 'depois' : 'anexo') === b.dataset.v) return false; d.sei.fotos = b.dataset.v === 'depois' ? 'depois' : 'anexo'; }, 'Guardado.');
      else if (a === 'mes-sei-op') seiGrava(cid, function (d, q) {
        var de = b.dataset.m, op = b.dataset.v; if (!seiPend(cid, mesSel).some(function (p) { return p.mes === de; })) return false;
        d.seiCompl = d.seiCompl || {}; if (op) d.seiCompl[de] = { op: op, por: q.por, em: q.em, seiEm: seiDe(cid, de).em }; else delete d.seiCompl[de];
        if (!Object.keys(d.seiCompl).length) delete d.seiCompl;
      }, 'Guardado.');
    }
    function mesTextos(cid, d) {
      var t = d && d.textos, ed = !!mesR, ant = mesSoma(mesSel, -1), r0 = mesRow(cid, ant), c = ct(cid);
      if (!t) return ed ? '<button type="button" class="btn" data-s="mes-parte" data-k="textos">+ Começar os textos deste mês</button>' : '<p class="sup-nota">Sem textos neste mês.</p>';
      var semSnv = c && !(snvCod(val(c, 'snvIni')) && snvCod(val(c, 'snvFim')));
      var dif = t.intro46 && soLetras(t.intro46) !== soLetras(introTxt(cid, mesSel)) ? '<details class="sup-hist"><summary>O texto enviado na ' + mesMed(mesSel) + 'ª estava diferente</summary><div>' + esc(t.intro46) + '</div>' +
        '<small>O site monta este parágrafo pela ficha do contrato (número, km, SNV, extensão e empresa). Se a ficha estiver certa, o texto novo corrige o enviado.</small></details>' : '';
      var prev = '<div class="sup-prev sup-txt-prev"><b>Produto ' + (temOae(cid) ? '05B' : '05A') + ' · Serviços executados</b>' + txtPrev(cid, t, mesSel) + '</div>' + dif +
        (semSnv ? '<p class="sup-nota">Sem o SNV na ficha, o parágrafo sai sem ele. <button type="button" class="btn small" data-s="pg" data-v="ficha:' + esc(cid) + '">Abrir a ficha</button></p>' : '');
      if (!ed) {
        return ssHtml(cid, t, false) + prev + '<div class="sup-txt"><b>Produto 02 · Componente ambiental</b><p>' + (t.ambiental ? esc(t.ambiental) : '<em class="sup-falta">em branco</em>') + '</p></div>' +
          (temOae(cid) ? '<div class="sup-txt"><b>Produto 07 · Serviços executados (OAE)</b><p>' + (t.oaeTeve === 'nao' ? esc(oaeNao(cid, mesSel)) : t.oae && t.oaeTeve === 'sim' ? esc(t.oae) : t.oaeTeve === 'sim' ? '<em class="sup-falta">em branco</em>' : '<em class="sup-falta">a definir</em>') + '</p><p>' + (t.oaeTeve === 'sim' ? 'Houve serviço de OAE no mês' : t.oaeTeve === 'nao' ? 'Não houve serviço de OAE no mês' : '<em class="sup-falta">Houve serviço de OAE? a definir</em>') + '</p>' + ssOae(cid) + '</div>' : '') +
          '<div class="sup-txt"><b>Controle tecnológico no mês</b><p>' + (t.ctrl === 'sim' ? 'Houve ensaios (entram como anexo)' : t.ctrl === 'nao' ? 'Não houve serviço que precise de controle tecnológico' : '<em class="sup-falta">a definir</em>') + '</p></div>';
      }
      return ssHtml(cid, t, true) + prev + '<label class="sup-txt-ed"><b>Serviços executados no mês</b><span class="sup-cinza">um por linha; o site põe o ponto e vírgula e o ponto final</span>' +
        '<textarea data-mt="servicos" rows="' + Math.max(4, (t.servicos || []).length + 1) + '">' + esc((t.servicos || []).join('\n')) + '</textarea></label>' +
        '<label class="sup-txt-ed"><b>Produto 02 · Componente ambiental</b><textarea data-mt="ambiental" rows="3">' + esc(t.ambiental || '') + '</textarea></label>' +
        (temOae(cid) ? '<label class="sup-txt-ed"><b>Produto 07 · Houve serviço de OAE no mês?</b><span class="sup-cinza">decide o texto, o registro fotográfico e as considerações</span><select data-mt="oaeTeve" aria-describedby="ssOae-' + esc(cid) + '"><option value=""' + (!t.oaeTeve ? ' selected' : '') + '>A definir</option>' +
          '<option value="sim"' + (t.oaeTeve === 'sim' ? ' selected' : '') + '>Sim (descreva o serviço; as fotos entram como anexo)</option><option value="nao"' + (t.oaeTeve === 'nao' ? ' selected' : '') + '>Não houve serviço de OAE</option></select></label>' + ssOae(cid) +
          (t.oaeTeve === 'sim' ? '<label class="sup-txt-ed"><b>Produto 07 · Serviços executados (OAE)</b><textarea data-mt="oae" rows="3">' + esc(t.oae || '') + '</textarea></label>'
            : '<div class="sup-txt"><b>Produto 07 · Serviços executados (OAE)</b><p>' + (t.oaeTeve === 'nao' ? esc(oaeNao(cid, mesSel)) : '<em class="sup-cinza">escolha acima: com "Sim" abre o campo para descrever o serviço; com "Não" o site escreve a frase</em>') + '</p></div>') : '') +
        // v361: controle tecnológico do mês (Produtos 05A e 05B): com ensaio, as páginas entram como anexo; sem, o texto padrão
        '<label class="sup-txt-ed"><b>Controle tecnológico no mês</b><span class="sup-cinza">Produtos 05A e 05B</span><select data-mt="ctrl"><option value=""' + (!t.ctrl ? ' selected' : '') + '>A definir</option>' +
        '<option value="sim"' + (t.ctrl === 'sim' ? ' selected' : '') + '>Houve ensaios (entram como anexo)</option><option value="nao"' + (t.ctrl === 'nao' ? ' selected' : '') + '>Não houve serviço que precise de controle tecnológico</option></select></label>' +
        (r0 && r0.dados && r0.dados.textos ? '<div><button type="button" class="btn small" data-s="mes-parte" data-k="textos">Voltar ao texto de ' + esc(mesNome(ant)) + '</button></div>' : '');
    }
    function mesCt(cid) {
      mesCarrega(); msCarrega();
      var r = mesRow(cid, mesSel), ed = !!mesR, d = ed ? mesR : r ? r.dados || {} : null, pode = api.pode(), c = ct(cid), ant = mesSoma(mesSel, -1);
      if (msD) ant = mesAntDe(cid, mesSel);   // v446
      var bts = '<button type="button" class="btn" data-s="pg" data-v="mes">‹ Todos</button>' + (!ed && pode && r && !(P14_CAND.indexOf(cid) >= 0 && !p14Cod(cid)) ? '<button type="button" class="btn" data-s="mes-ed" data-cid="' + esc(cid) + '">Editar</button>' : '');
      var cab = tit(ctRot(cid) + ' · ' + mesNome(mesSel), esc([c ? String(c.executora || '').split(' (')[0] : '', mesMed(mesSel) + 'ª medição'].filter(Boolean).join(' · ')) +
        (r && r.por ? ' · salvo por ' + esc(r.por) + (r.em ? ' em ' + esc(dBr(String(r.em))) : '') : ''), bts) + mesNav();
      if (!mesRows) return cab + '<p class="sup-nota">' + mesEspera('Lendo…') + '</p>';
      if (!ed && P14_CAND.indexOf(cid) >= 0 && !p14Cod(cid)) return cab + '<p class="sup-nota">' + p14Fora(cid) + '</p>' + chuvaSecao(cid, d);   // v446
      if (!ed && !comecou(cid, d)) {
        return cab + seiHtml(cid) + '<p class="sup-nota">Este mês ainda não começou para este contrato.</p>' + (pode ? '<div class="sup-mesbts">' +
          (comecouEm(cid, ant) ? '<button type="button" class="btn primary" data-s="mes-comeca1" data-cid="' + esc(cid) + '"' + (mesGrav ? ' disabled' : '') + '>Começar copiando ' + esc(mesNome(ant)) + '</button>' : '') +
          '<button type="button" class="btn" data-s="mes-novo">Começar em branco</button></div>' : '') + chuvaSecao(cid, d);
      }
      var corpoM = mesSecao(cid, 'equipe', 'Equipe e equipamentos da construtora', d, mesEquipe(d));
      if (p14Cod(cid)) corpoM += mesSecao(cid, 'tec', 'Produto ' + p14Cod(cid) + ' · Resumo sobre o contrato (texto técnico)', d, mesTec(cid, d));
      if (SUP_EQ6.indexOf(cid) >= 0) { /* sem Produto 02 */ }
      else if (!SEM_P02[cid]) corpoM += mesSecao(cid, 'aval', 'Avaliação', d, mesAval(cid, d)) + ['check', 'dren', 'amb'].map(function (k) { return mesSecao(cid, k, CKS[k].nome, d, mesCheck(cid, d, k)); }).join('') +
          seiHtml(cid) + mesSecao(cid, 'textos', 'Textos do mês', d, mesTextos(cid, d));
      else corpoM += '<p class="sup-nota">Este contrato não tem avaliação nem check list no Produto 02.</p>';
      corpoM += chuvaSecao(cid, d);
      return cab + (mesErr ? '<p class="sup-nota sup-falta">' + esc(mesErr) + '</p>' : '') + corpoM +
        (ed ? '<div class="sup-pe"><span class="sup-st" role="status">' + esc(mesMsg || (mesSujo ? 'Mudanças não salvas' : '')) + '</span><button type="button" class="btn" data-s="mes-cancela">Cancelar</button><button type="button" class="btn primary" data-s="mes-grava" data-cid="' + esc(cid) + '"' + (mesGrav ? ' disabled' : '') + '>Salvar ' + esc(mesNome(mesSel, true)) + '</button></div>' : '') + (ed ? '' : evtHtml(cid, r) + histHtml('sup_mes', cid + '|' + mesSel, 'deste mês'));
    }

    // ---------------- v327: as telas da Sup 7, 8 e 9 (Equipes das construtoras, Avaliações e check lists, Chuva e previsto) e os
    // Textos-modelo (Sup 10): a mesma linha contrato × mês (sup_mes), cada tela mostrando a parte dela, com os contratos em fichas no alto
    var mesCid = 'ct-558', avTab = 'aval';
    var PARTE_PG = {
      constr: ['Equipes das construtoras', 'Cada construtora, cada mês: pessoas e equipamentos (Produto 01, quadro de equipe e equipamentos). O mês novo começa igual ao anterior; o que veio copiado fica com contorno azul até alguém conferir.'],
      aval: ['Avaliações e check lists', 'As notas de 0 a 3 de cada construtora e os check lists geral, de drenagem e ambiental (Produto 02). O mês novo começa com as notas do anterior, para conferir.'],
      siac: ['Chuva (SIAC)', 'Do SIAC: a pluviometria de cada contrato (importando o arquivo que o SIAC baixa). O previsto da Curva S fica em Previsto e realizado.'],
      textos: ['Textos-modelo', 'O texto do mês anterior é o modelo: o site troca mês, contrato, km, SNV, extensão e empresa; vocês editam o resto (Produtos 05A, 05B, 02 e 07). Nos contratos de pontos críticos, o resumo e a descrição dos pontos dos Produtos 14.']
    };
    var AV_TABS = [['aval', 'Avaliação'], ['check', 'Check list geral'], ['dren', 'Drenagem'], ['amb', 'Ambiental']];
    function cidAt() { return pg.indexOf('mes:') === 0 ? pg.slice(4) : mesCid; }
    function ctsPg(tipo) {
      var sc = supTodos(mesSel);   // (Neon, 5ª e 7ª) os da ficha (melhoria 14), de qualquer relatório
      if (tipo === 'constr') return supConstr(mesSel).filter(function (id) { return partesDe(id).indexOf('equipe') >= 0; });   // (Neon, 8ª)
      if (tipo === 'textos') return sc.concat(P14_CAND.filter(function (id) { return p14Cod(id); }).concat(['ct-424']).filter(function (id, i, a) { var cc = ctX(id); return sc.indexOf(id) < 0 && a.indexOf(id) === i && !(cc && ctSaiu(cc, mesSel)); })).filter(function (id) { return ct(id); });   // (Neon, 6ª) o 424 também, para os eventos
      if (tipo !== 'siac') return sc.filter(function (id) { return ct(id); });
      return sc.concat(lista().map(function (c) { return c.id; }).filter(function (id) { return sc.indexOf(id) < 0 && id !== 'ct-393'; }));
    }
    function partesPg(tipo, cid) {
      var pd = partesDe(cid);   // (Neon, 7ª) só o que o contrato tem no mês (o 424 entra em Textos-modelo só pelos eventos)
      if (tipo === 'constr') return pd.indexOf('equipe') >= 0 ? ['equipe'] : [];
      if (tipo === 'textos' && p14Cod(cid)) return ['tec'];
      if (tipo === 'siac') return [];
      if (tipo === 'aval') return pd.indexOf('aval') >= 0 ? [avTab] : [];
      return pd.indexOf('textos') >= 0 ? ['textos'] : [];
    }
    function chips(tipo) {
      var cs = ctsPg(tipo);
      if (cs.indexOf(mesCid) < 0) mesCid = cs[0];
      return '<div class="sup-chips" role="tablist" aria-label="Contrato">' + cs.map(function (cid) {
        var r = mesRow(cid, mesSel), d = r && r.dados, ks = tipo === 'aval' ? (partesDe(cid).indexOf('aval') < 0 ? [] : ['aval', 'check', 'dren', 'amb']) : partesPg(tipo, cid);
        var st = tipo === 'siac' ? (d && d.chuva ? 'ok' : '') : !d || !ks.length ? '' : ks.some(function (k) { return d[k] && !d[k].conf; }) ? 'az' : ks.every(function (k) { return d[k]; }) ? 'ok' : '';
        var tt = st === 'ok' ? (tipo === 'siac' ? 'com a chuva do mês' : 'conferido') : st === 'az' ? 'falta conferir' : 'sem dados no mês';
        return '<button type="button" role="tab" data-s="mes-ct" data-cid="' + esc(cid) + '" class="' + st + '" aria-selected="' + (cid === mesCid) + '" title="' + esc(ctRot(cid) + ' · ' + tt) + '">' +
          '<i style="background:' + ctCorDe(cid) + '"></i>' + esc(cid.replace(/^ct-/, '')) + '<span class="sr-only"> · ' + esc(tt) + '</span></button>';   // v407 (K1): a situação também em texto, não só no ✓ e na cor
      }).join('') + '</div>';
    }
    function partePg(tipo) {
      if (tipo === 'textos') msCarrega();   // (Neon, 5ª) o PDF do evento vai para a pasta da medição em montagem
      mesCarrega();
      var cid = mesCid, pode = api.pode(), ant = mesSoma(mesSel, -1), info = PARTE_PG[tipo];
      var lst = chips(tipo); cid = mesCid;
      var antG = ant; ant = mesAntDe(cid, mesSel);   // v446
      var r = mesRow(cid, mesSel), ed = !!mesR, d = ed ? mesR : r ? r.dados || {} : null, c = ct(cid), ks = partesPg(tipo, cid);
      var bts = '';
      if (tipo !== 'siac' && pode && mesRows && ctsPg(tipo).some(function (x) { return !comecouEm(x, mesSel) && comecouEm(x, mesAntDe(x, mesSel)); }))
        bts += '<button type="button" class="btn" data-s="mes-comeca"' + (mesGrav ? ' disabled' : '') + '>Começar ' + esc(mesNome(mesSel)) + ' (copia ' + esc(mesNome(antG, true)) + ')</button>';
      if (tipo === 'constr' && !ed && pode && d && d.equipe && !d.equipe.conf) bts += '<button type="button" class="btn primary" data-s="mes-conf" data-k="equipe" data-cid="' + esc(cid) + '">Sem mudança neste mês</button>';
      if (tipo !== 'siac' && !ed && pode && comecou(cid, d) && ks.length) bts += '<button type="button" class="btn' + (tipo === 'constr' && d && d.equipe && !d.equipe.conf ? '' : ' primary') + '" data-s="mes-ed" data-cid="' + esc(cid) + '">Editar</button>';
      if (tipo === 'siac' && pode && !ed && mesRows) bts += '<label class="btn primary sup-up"' + (chGrav ? ' aria-disabled="true"' : '') + '>' + (chGrav ? 'Importando…' : 'Importar arquivo do SIAC') +
        '<input type="file" multiple accept=".xlsx" data-chuva-up="' + esc(cid) + '"' + (chGrav ? ' disabled' : '') + '></label>';
      var cab = tit(info[0] + ' · ' + mesNome(mesSel), info[1], bts) + mesNav() + lst;
      if (!mesRows) return cab + '<p class="sup-nota">' + mesEspera('Lendo os meses…') + '</p>';
      var sub = '<div class="sup-ctsub"><b>' + esc(ctRot(cid)) + '</b><span>' + esc([c ? String(c.executora || '').split(' (')[0] : '', mesMed(mesSel) + 'ª medição'].filter(Boolean).join(' · ')) +
        (r && r.por ? ' · salvo por ' + esc(r.por) + (r.em ? ' em ' + esc(dBr(String(r.em))) : '') : '') + '</span></div>';
      var corpoP = '';
      if (tipo === 'siac') corpoP = chuvaSecao(cid, d, true) + siacArqs();   // v373 (F1, Neon): sem a tabela de previsto repetida
      else if (!ks.length) corpoP = '<p class="sup-nota">' + esc(ctRot(cid)) + ' não tem avaliação, check list nem texto de serviços nos relatórios deste mês (veja a ficha · Produtos e vigência).</p>';
      else if (!ed && !comecou(cid, d)) corpoP = (tipo === 'textos' ? seiHtml(cid) : '') + '<p class="sup-nota">Este mês ainda não começou para este contrato.</p>' + (pode ? '<div class="sup-mesbts">' +
          (comecouEm(cid, ant) ? '<button type="button" class="btn primary" data-s="mes-comeca1" data-cid="' + esc(cid) + '"' + (mesGrav ? ' disabled' : '') + '>Começar copiando ' + esc(mesNome(ant)) + '</button>' : '') +
          '<button type="button" class="btn" data-s="mes-novo">Começar em branco</button></div>' : '');
      else {
        if (tipo === 'aval') corpoP += '<div class="sup-seg" role="group" aria-label="Avaliação ou check list">' + AV_TABS.map(function (x) {
          var p = d[x[0]], m = p && !p.conf ? ' <small>conferir</small>' : '';
          return '<button type="button" data-s="av-tab" data-v="' + x[0] + '" aria-pressed="' + (avTab === x[0]) + '">' + esc(x[1]) + m + '</button>';
        }).join('') + '</div><p class="sup-leg"><b>3</b> bom · <b>2</b> satisfatório · <b>1</b> insatisfatório · <b>0</b> péssimo · <b>x</b> não se aplica · <span class="sup-leg-az">contorno azul</span> = copiado, ainda não conferido</p>';
        corpoP += ks.map(function (k) {
          var t = k === 'tec' ? 'Produto ' + p14Cod(cid) + ' · Resumo sobre o contrato (texto técnico)' : k === 'equipe' ? 'Equipe e equipamentos da construtora' : k === 'aval' ? 'Avaliação da construtora' : k === 'textos' ? 'Textos do mês' : CKS[k].nome;
          var inner = k === 'tec' ? mesTec(cid, d) : k === 'equipe' ? mesEquipe(d, true) : k === 'aval' ? mesAval(cid, d) : k === 'textos' ? mesTextos(cid, d) : mesCheck(cid, d, k);
          return (k === 'textos' ? seiHtml(cid) : '') + mesSecao(cid, k, t, d, inner);
        }).join('');
      }
      return cab + (mesErr ? '<p class="sup-nota sup-falta">' + esc(mesErr) + '</p>' : '') + sub + corpoP +
        (ed ? '<div class="sup-pe"><span class="sup-st" role="status">' + esc(mesMsg || (mesSujo ? 'Mudanças não salvas' : '')) + '</span><button type="button" class="btn" data-s="mes-cancela">Cancelar</button><button type="button" class="btn primary" data-s="mes-grava" data-cid="' + esc(cid) + '"' + (mesGrav ? ' disabled' : '') + '>Salvar ' + esc(mesNome(mesSel, true)) + '</button></div>' : '') + (ed || tipo === 'siac' ? '' : (tipo === 'textos' ? evtHtml(cid, r) : '') + (!r ? '' : histHtml('sup_mes', cid + '|' + mesSel, 'de ' + ctRot(cid) + ' em ' + mesNome(mesSel))));   // v376 (melhorias 12 e 15)
    }
    // o previsto da curva do Produto 02 (a mesma conta de Previsto e realizado: PI ÷ prazo em meses, decisão de 08/12/2026)
    function prevSecao(cid) {
      var cs = pvTodos().map(ctX).filter(Boolean);
      if (!pvDados['ct-393'] && !pvErr['ct-393']) pvCarrega('ct-393');   // o 393 não tem PI nem prazo no cadastro (como em Previsto e realizado)
      var lin = cs.map(function (c) {
        var p = pvParam(c, pvDados[c.id]);
        return '<tr data-s="pg" data-v="prev:' + esc(c.id) + '" tabindex="0"' + (c.id === cid ? ' class="on"' : '') + '><td><span class="sup-ct"><i style="background:' + api.ctCor(c) + '"></i><b>' + esc(api.ctNumero(c)) + '</b></span></td>' +
          '<td class="n">' + (p.pi ? dinheiro(p.pi) : '<em class="sup-falta">sem PI</em>') + '</td><td>' + (p.m ? p.m + ' meses' : '<em class="sup-falta">sem prazo</em>') + '<small>' + esc(dBr(p.ini)) + ' a ' + esc(dBr(p.fim)) + '</small></td>' +
          '<td class="n"><b>' + (p.mensal != null ? dinheiro(p.mensal) : '—') + '</b></td></tr>';
      }).join('');
      return '<section class="sup-mes-sec"><div class="sup-mes-sh"><h4>Previsto para a curva do Produto 02</h4><span class="sup-cinza">PI ÷ prazo em meses, como na 46ª · toque num contrato para abrir em Previsto e realizado</span></div>' +
        '<div class="sup-tab sup-prevt"><table><thead><tr><th>Contrato</th><th class="n">PI (SIAC)</th><th>Prazo</th><th class="n">Previsto no mês</th></tr></thead><tbody>' + lin + '</tbody></table></div></section>';
    }
    function siacArqs() {
      var l = [['Medicao_NN_....xlsx (pluviometria)', 'grade de 31 dias × manhã, tarde e noite', '<span class="sup-sel ok">o site lê</span>'],
        ['Avanço físico (PDF por contrato)', 'avanço do mês e acumulado', '<span class="sup-sel">ainda não lê</span>'],
        ['Previsão físico-financeira (PDF)', 'total previsto por contrato', '<span class="sup-cinza">não precisa: o previsto é PI ÷ prazo</span>']];
      return '<section class="sup-mes-sec"><div class="sup-mes-sh"><h4>Os arquivos do SIAC que o site entende</h4><span class="sup-cinza">para quando a consulta ao SIAC não trouxer</span></div>' +
        '<div class="sup-tab"><table><tbody>' + l.map(function (x) { return '<tr><td><b>' + esc(x[0]) + '</b></td><td>' + esc(x[1]) + '</td><td>' + x[2] + '</td></tr>'; }).join('') + '</tbody></table></div></section>';
    }

    // ---------------- v311: chuva do mês (pluviometria do SIAC), como no quadro do Produto 02: manhã, tarde e noite de cada dia
    var CH_TXT = { B: 'tempo bom', C: 'chuva', I: 'impraticável' }, chGrav = false;
    function chuvaConta(ch) {
      var r = { b: 0, c: 0, i: 0 };
      for (var k = 0; k < 31; k++) {
        var x = [ch.m, ch.t, ch.n].map(function (s) { return (s || '')[k] || '-'; });
        if (x.every(function (v) { return v === '-'; })) continue;
        if (x.indexOf('I') >= 0) r.i++; else if (x.indexOf('C') >= 0) r.c++; else r.b++;
      }
      return r;
    }
    function chuvaFrase(ch, iso) {
      var r = chuvaConta(ch), n = function (v, um, mais) { return v === 0 ? 'nenhum ' + um : v + ' ' + (v === 1 ? um : mais); };
      return 'Em ' + mesNome(iso) + ', ' + n(r.b, 'dia de tempo bom', 'dias de tempo bom') + ', ' + n(r.c, 'dia com chuva', 'dias com chuva') + ' e ' + n(r.i, 'dia impraticável', 'dias impraticáveis') +
        ' (' + (/^RDO/.test(ch.fonte || '') ? 'tirada do RDO da construtora no SEI, porque o SIAC está sem a pluviometria' : ch.fonte === 'colada' ? 'dados da construtora; o SIAC ainda estava sem a pluviometria' : 'pluviometria do SIAC') + (ch.med ? ', ' + ch.med + 'ª medição da construtora' : '') + ').';
    }
    function chuvaSecao(cid, d, semBt) {
      var ch = d && d.chuva, pode = api.pode() && !mesR && !semBt;
      var bt = pode ? '<label class="btn small sup-up"' + (chGrav ? ' aria-disabled="true"' : '') + '>' + (chGrav ? 'Importando…' : ch ? 'Trocar pelo arquivo do SIAC' : 'Importar o arquivo do SIAC') +
        '<input type="file" multiple accept=".xlsx" data-chuva-up="' + esc(cid) + '"' + (chGrav ? ' disabled' : '') + '></label>' : '';
      var cab = '<div class="sup-mes-sh"><h4>Chuva (pluviometria do SIAC)</h4>' + (ch ? '<span class="sup-sel ok">' + esc(dBr(ch.ini).slice(0, 5) + ' a ' + dBr(ch.fim).slice(0, 5)) + '</span>' : '') + bt + '</div>';
      if (!ch) return '<section class="sup-mes-sec">' + cab + '<p class="sup-nota">Sem a pluviometria deste mês. No SIAC, a medição da construtora › Pluviometria › exportar em Excel; depois importe o arquivo aqui (pode escolher vários meses de uma vez).</p></section>';
      var d0 = Number(String(ch.ini).slice(8, 10)) || 1, d1 = Number(String(ch.fim).slice(8, 10)) || 31, dias = [], vaz = [];
      for (var k = d0 - 1; k < d1; k++) { dias.push(k); if (![ch.m, ch.t, ch.n].some(function (s) { return (s || '')[k] && s[k] !== '-'; })) vaz.push(k + 1); }
      var lin = function (nome, s) { return '<tr><th>' + nome + '</th>' + dias.map(function (k) { var v = (s || '')[k] || '-'; return '<td class="c"><span class="sup-ch ' + (v === '-' ? 'x' : v) + '" title="' + esc(CH_TXT[v] || 'sem lançamento') + '">' + (v === '-' ? '·' : v) + '</span></td>'; }).join('') + '</tr>'; };
      return '<section class="sup-mes-sec">' + cab +
        '<div class="sup-tab sup-mes-g sup-chuva"><table><thead><tr><th>Dia</th>' + dias.map(function (k) { return '<th class="c">' + (k + 1) + '</th>'; }).join('') + '</tr></thead><tbody>' +
        lin('Manhã', ch.m) + lin('Tarde', ch.t) + lin('Noite', ch.n) + '</tbody></table></div>' +
        '<p class="sup-txt-p">' + esc(chuvaFrase(ch, mesSel)) + '</p>' +
        (vaz.length ? '<p class="sup-nota sup-falta">Sem lançamento no SIAC: dia' + (vaz.length > 1 ? 's ' : ' ') + vaz.join(', ').replace(/, (\d+)$/, ' e $1') + '.</p>' : '') +
        '<p class="sup-nota">B tempo bom · C chuva · I impraticável. ' + esc(ch.arquivo || '') + '</p></section>';
    }
    // o arquivo que o SIAC exporta: "PLUVIÔMETRO – 01/05/2026 a 31/05/2026", a linha DIAS e as linhas MANHÃ, TARDE e NOITE
    function chuvaDaPlanilha(abas, nome) {
      var L = (abas[0] || {}).linhas || [], ini = '', fim = '', dias = null, g = {};
      L.forEach(function (r) {
        var a = String((r || [])[0] == null ? '' : r[0]).trim(), au = a.toUpperCase();
        var m = /(\d{2})\/(\d{2})\/(\d{4})\s*a\s*(\d{2})\/(\d{2})\/(\d{4})/.exec(a);
        if (/^PLUVI/.test(au) && m) { ini = m[3] + '-' + m[2] + '-' + m[1]; fim = m[6] + '-' + m[5] + '-' + m[4]; }
        else if (au === 'DIAS') dias = r.slice(1);
        else if (/^MANH/.test(au)) g.m = r.slice(1); else if (au === 'TARDE') g.t = r.slice(1); else if (au === 'NOITE') g.n = r.slice(1);
      });
      if (!ini || !dias || !g.m) throw new Error((nome || 'o arquivo') + ' não é a pluviometria exportada pelo SIAC');
      var ndm = new Date(Number(ini.slice(0, 4)), Number(ini.slice(5, 7)), 0).getDate();   // v385 (Astra): só os dias que o mês tem
      dias.forEach(function (dd, i) { var n = Number(dd); if (n > ndm && n <= 31 && ['m', 't', 'n'].some(function (k) { var v = String(((g[k] || [])[i]) == null ? '' : g[k][i]).trim(); return v && v !== '-'; })) throw new Error('tem lançamento no dia ' + n + ', que ' + ini.slice(5, 7) + '/' + ini.slice(0, 4) + ' não tem'); });
      var str = function (l) { var o = []; for (var k = 0; k < 31; k++) o.push('-'); dias.forEach(function (dd, i) { var n = Number(dd), v = String((l || [])[i] == null ? '' : l[i]).trim().toUpperCase(); if (n >= 1 && n <= 31) o[n - 1] = /^I/.test(v) ? 'I' : v === 'C' ? 'C' : v === 'B' ? 'B' : '-'; }); return o.join(''); };
      var md = /Medicao_(\d+)/i.exec(nome || '');
      return { mes: ini.slice(0, 7) + '-01', chuva: { ini: ini, fim: fim, m: str(g.m), t: str(g.t), n: str(g.n), med: md ? Number(md[1]) : null, arquivo: String(nome || '').slice(0, 120), fonte: 'SIAC (arquivo)' } };
    }
    function chuvaImporta(cid, files, soMes) {   // soMes (v439): a chuva que ficou do relatório anterior
      var abI = msAbre;
      files = Array.prototype.slice.call(files || []);
      if (!files.length || chGrav || !api.pode() || mesR) return;
      if (!mesRows) { api.toast('Espere a tela terminar de ler os meses e escolha o arquivo de novo.', 5000); return; }   // v342: sem isso gravava com versão 0
      // v385 (Astra): sem as medições das construtoras lidas, não dá para conferir o número da medição do arquivo
      if (msErr) { api.toast('Não deu para ler as medições das construtoras (para conferir o arquivo). Tentando de novo: escolha o arquivo outra vez em instantes.', 7000); msErr = ''; msCarrega(true); return; }
      if (!msD || msVai) { msCarrega(); api.toast('Lendo as medições das construtoras para conferir o arquivo: escolha o arquivo de novo em instantes.', 6000); return; }   // (Astra, 2ª) nem durante uma releitura
      chGrav = true; desenha('manter');
      var ok = [], er = [], igual = [], ultimo = null;
      comLeitor().then(function (L) {
        return files.reduce(function (p, file) {
          return p.then(function () {
            return L.ler(file).then(function (x) { return chuvaDaPlanilha(x.abas, file.name); }).then(function (r) {
              if (soMes && r.mes !== soMes) { er.push(file.name + ': é de ' + mesNome(r.mes) + ', e aqui falta a de ' + mesNome(soMes)); return; }
              // (Neon, v439) a que ficou para o relatório seguinte, com o mês dela já entregue, é guardada no mês seguinte
              var atr = !!soMes || (relParte(cid, r.mes, 'chuvaEsc') || {}).esc === 'prox' && !!medEntregue(chuvaN(r.mes)), mD = atr ? mesSoma(r.mes, 1) : r.mes;
              var row = mesRow(cid, mD), d = JSON.parse(JSON.stringify((row && row.dados) || {}));
              if (!r.chuva.m.replace(/-/g, '') && !r.chuva.t.replace(/-/g, '') && !(r.chuva.n || '').replace(/-/g, '')) { er.push(file.name + ': sem lançamento no SIAC'); return; }   // v385 (N28): os três turnos
              // v385 (N08): o número da medição do arquivo tem de ser o da construtora naquele mês; chuva diferente da que já está no site só troca com confirmação
              if (msVai || msErr || !msD) { er.push(file.name + ': as medições das construtoras estavam sendo lidas de novo (ou a leitura falhou); escolha o arquivo outra vez'); return; }   // (Astra, 3ª)
              var mc = (msD && msD.constr || []).filter(function (x) { return x.c === cid && String(x.ref || '').slice(0, 7) === r.mes.slice(0, 7); }).map(function (x) { return Number(x.n); });
              if (r.chuva.med && mc.length && mc.indexOf(r.chuva.med) < 0 && !window.confirm(file.name + ' é da ' + r.chuva.med + 'ª medição, mas a medição de ' + mesNome(r.mes) + ' de ' + ctRot(cid) + ' no site é a ' + mc.join('ª/') + 'ª. Pode ser de outro contrato. Importar mesmo assim?')) { er.push(file.name + ': não importado (medição diferente)'); return; }
              var c0 = atr ? d.chuvaAnt && d.chuvaAnt.mes === r.mes ? d.chuvaAnt : null : d.chuva, ndm = new Date(Number(r.mes.slice(0, 4)), Number(r.mes.slice(5, 7)), 0).getDate();
              var tur = function (x) { x = String(x || ''); while (x.length < 31) x += '-'; return x; };   // turno ausente = dias sem lançamento (Astra)
              var conta = function (c) { var n = 0; for (var i = 0; i < ndm; i++) if ([c.m, c.t, c.n].some(function (x) { var y = tur(x)[i]; return y !== '-'; })) n++; return n; };
              var difs = function (a, b2) { var n = 0; for (var i = 0; i < ndm; i++) if (tur(a.m)[i] !== tur(b2.m)[i] || tur(a.t)[i] !== tur(b2.t)[i] || tur(a.n)[i] !== tur(b2.n)[i]) n++; return n; };
              if (c0 && difs(c0, r.chuva)) {   // (Astra, 2ª) chuva antiga só com tarde ou noite também conta
                var dif = difs(c0, r.chuva);
                if (!window.confirm('A chuva de ' + mesNome(r.mes) + ' de ' + ctRot(cid) + ' já está no site (' + conta(c0) + ' dias lançados' + (c0.arquivo ? ', de ' + c0.arquivo : '') + '). ' + file.name + ' traz ' + conta(r.chuva) + ' dias lançados, ' + dif + (dif === 1 ? ' dia diferente' : ' dias diferentes') + '. Trocar pela do arquivo?')) { er.push(file.name + ': mantida a chuva que já estava'); return; }
              } else if (c0) { igual.push(mesNome(r.mes, true)); return; }
              if (atr) { d.chuvaAnt = JSON.parse(JSON.stringify(r.chuva)); d.chuvaAnt.mes = r.mes; } else { d.chuva = r.chuva; delete d.chuvaEsc; }
              return mesGravarH(cid, mD, d, row ? row.versao : 0).then(function (y) {
                if (abI !== msAbre || !mesRows) return;
                mesRows[cid + '|' + mD] = { contrato: cid, mes: mD, dados: d, versao: (y && y.versao) || (row ? row.versao + 1 : 1), por: api.nome(), em: new Date().toISOString() };
                ok.push(mesNome(r.mes, true) + (atr ? ' (entra no relatório da ' + ordinal(chuvaN(mD)) + ')' : '')); if (!atr) ultimo = r.mes; chCola = ''; chColaT = '';
              });
            }).catch(function (e) { er.push(file.name + ': ' + erroTxt(e)); });
          });
        }, Promise.resolve());
      }).catch(function (e) { er.push(erroTxt(e)); }).then(function () {
        if (abI !== msAbre) return; chGrav = false;
        if (ultimo && ok.length === 1 && !relOcupado()) selMed(ultimo);   // (Sol, 16ª) só se o mês estiver no seletor
        // v385 (Astra): um aviso só, com o que entrou, o que já estava igual e o que ficou de fora
        var res = [];
        if (ok.length) res.push('guardada: ' + ok.join(', '));
        if (igual.length) res.push('igual à que já estava: ' + igual.join(', '));
        if (er.length) res.push('não entrou: ' + er.join('; '));
        if (res.length) api.toast('Chuva de ' + ctRot(cid) + ' · ' + res.join(' · ') + '.', er.length ? 10000 : 6000);
        desenha('manter');
      });
    }
    // v446: de que mês copiar. O anterior; nos contratos dos Produtos 14, que não entram todo mês, o último (até 12 meses) com equipe ou texto técnico
    function mesAntDe(cid, iso, k) {   // k: só aquela parte ('equipe' ou 'tec')
      var a = mesSoma(iso, -1), b = a, i, r; if (P14_CAND.indexOf(cid) < 0) return a;
      for (i = 0; i < 12; i++) { r = mesRow(cid, b); if (r && r.dados && (k ? r.dados[k] : r.dados.equipe || r.dados.tec)) return b; b = mesSoma(b, -1); }
      return a;
    }
    function p14Fora(cid) {
      var s4 = p14De(p14N()).st, dec = s4 === 'decidir';
      if (s4 === 'lendo') return msErr ? esc(msErr) + ' <button type="button" class="btn small" data-s="ms-reler">Tentar de novo</button>' : 'Lendo a Nossa medição…';
      return (dec ? 'Os contratos dos Produtos 14 da ' + mesMed(mesSel) + 'ª ainda não foram escolhidos.' : esc(ctRot(cid)) + ' não tem Produto 14 na ' + mesMed(mesSel) + 'ª: equipe e texto técnico não são pedidos.') + ' <button type="button" class="sup-lnk" data-s="pg" data-v="medsup">Contratos do mês, em Nossa medição ›</button>';
    }
    function copiaDe(cid, d0, ant) {
      var d = { copiadoDe: ant };
      var p4 = P14_CAND.indexOf(cid) >= 0, dg = d0;
      partesDe(cid).forEach(function (k) { var m4 = p4 ? mesAntDe(cid, mesSel, k) : ''; if (p4) { var r4 = mesRow(cid, m4); d0 = (r4 && r4.dados) || dg; } if (d0 && d0[k]) { d[k] = k === 'textos' ? trocaMes(d0[k], ant, mesSel) : JSON.parse(JSON.stringify(d0[k])); d[k].conf = false; delete d[k].fonte; delete d[k].de; if (m4) d[k].de = m4; } });   // v446: de = o mês desta parte (nos contratos dos 14 pode não ser o mesmo da outra)
      return d;
    }
    function mesGuarda(cid, d, versao) {
      var ms = mesSel, ab0 = msAbre;   // v345 (Sol): o mês da gravação fica preso, mesmo que a tela troque de mês enquanto grava
      return mesGravarH(cid, ms, d, versao).then(function (x) {
        if (ab0 !== msAbre || !mesRows) return;   // (Astra, v384) resposta de outra abertura da janela não mexe na memória desta
        mesRows[cid + '|' + ms] = { contrato: cid, mes: ms, dados: d, versao: (x && x.versao) || versao + 1, por: api.nome(), em: new Date().toISOString() };
      });
    }
    function erroTxt(e) { var m = e && e.message ? String(e.message) : ''; return /conflito/.test(m) ? 'outra pessoa salvou este mês antes' : /mes_entregue/.test(m) ? 'o mês desta medição já foi entregue: só leitura (o Administrador desfaz a entrega no Pacote, com motivo)' : /medicao_entregue/.test(m) ? 'a medição já foi entregue: desfaça a entrega no Pacote antes' : /sem_permissao/.test(m) ? 'sem permissão' : m || 'sem conexão'; }
    // v376 (melhoria 12): a medição entregue (gravada no banco) e o histórico das gravações do mês
    function medEntregue(n) { var m = ((msD && msD.meds) || []).filter(function (x) { return x.n === n; })[0]; return m && m.entregue_em ? m : null; }
    function faixaEntregue() {
      var rf = relRef(), m = rf && medEntregue(rf.n); if (!m) return '';
      return '<div class="sup-entregue" role="status"><b>' + rf.n + 'ª entregue · só leitura</b><span>Processo SEI ' + esc(m.entregue_processo || '') + (m.entregue_data ? ', protocolada em ' + esc(dBr(m.entregue_data)) : '') + ' · ' + esc(m.entregue_por || '') + '. O banco não aceita mudar os dados deste mês; o Administrador desfaz a entrega no Pacote, com motivo.</span></div>';
    }
    var histC = {};
    function histCk() { var s = anxSess(); if (histC.__s !== s) { histC = { __s: s }; ajR = {}; } }   // (Neon, 4ª) o lido por uma pessoa não fica para a outra
    function mesGravarH(cid, iso, d, v0) { return api.mesGravar(cid, iso, d, v0).then(function (r) { delete histC['sup_mes|' + cid + '|' + iso]; return r; }); }   // gravou: o histórico lê de novo
    function histHtml(alvo, chave, rotulo) {
      histCk(); var k = alvo + '|' + chave, h = histC[k];
      if (!h) return '<div class="sup-hist-m"><button type="button" class="btn small" data-s="hist-ver" data-a="' + esc(alvo) + '" data-k="' + esc(chave) + '">Ver o histórico ' + esc(rotulo || '') + '</button></div>';
      if (h.lendo) return '<p class="sup-nota sup-cinza">Lendo o histórico…</p>';
      if (h.erro) return '<p class="sup-nota sup-falta">Não deu para ler o histórico (' + esc(h.erro) + ').</p>';
      if (!h.l.length) return '<p class="sup-nota">Sem gravações registradas desde a v376 (o histórico começa agora).</p>';
      return '<div class="sup-hist-m"><b>Histórico ' + esc(rotulo || '') + '</b><ul>' + h.l.map(function (x) {
        return '<li><span>' + esc(new Date(x.em).toLocaleString('pt-BR').slice(0, 17)) + '</span> <b>' + esc(x.por || '') + '</b> ' + esc(x.resumo || ((x.partes || []).length ? 'mudou: ' + x.partes.map(function (p) { return /^sei/.test(p) ? parteNome(p) : p; }).join(', ') : 'gravou sem mudança')) + '</li>';
      }).join('') + '</ul></div>';
    }
    function histVer(alvo, chave) {
      histCk(); var k = alvo + '|' + chave, se = anxSess(), p0 = pg; if (pg === 's393') s3Captura();
      histC[k] = { lendo: 1 }; desenha('manter');
      api.supHistLer(alvo, chave, 30).then(function (l) { if (anxSess() === se) histC[k] = { l: Array.isArray(l) ? l : [] }; }, function (e) { if (anxSess() === se) delete histC[k]; api.toast('Não deu para ler o histórico (' + erroTxt(e) + ').', 6000); })
        .then(function () { if (anxSess() !== se || !f || !f.isConnected || pg !== p0 || mesR || oaEd()) return; if (pg === 's393') s3Captura(); if (pg === 's393' || !sujo) desenha('manter'); });
    }
    function mesComeca(lista) {
      var ant = mesSoma(mesSel, -1), mes0 = mesSel, l = lista.filter(function (cid) { return !comecouEm(cid, mesSel) && comecouEm(cid, mesAntDe(cid, mesSel)); }), ok = 0, er = [];
      var ms4 = []; l.forEach(function (cid) { var x4 = mesAntDe(cid, mesSel); if (ms4.indexOf(x4) < 0) ms4.push(x4); });   // v446: o contrato que ficou meses fora dos 14 copia do último mês em que entrou
      var de4 = ms4.sort().reverse().map(function (x4) { return mesNome(x4); }).join(' e ') || mesNome(ant);
      if (!l.length || mesGrav || !api.pode()) return;
      mesGrav = true; desenha('manter');
      var ab0 = msAbre;   // (Astra, v384) fechar e abrir a janela no meio interrompe a cópia
      l.reduce(function (p, cid) {
        return p.then(function () {
          if (mesSel !== mes0 || ab0 !== msAbre || !mesRows) return null;
          // a linha do mês pode já existir só com a chuva: junta, sem perder a chuva
          var antC = mesAntDe(cid, mesSel), ra = mesRow(cid, antC); if (!ra || !ra.dados) { er.push(ctRot(cid) + ': o mês anterior não foi lido'); return null; }
          var r0 = mesRow(cid, mesSel), d1 = copiaDe(cid, ra.dados, antC);
          if (r0 && r0.dados) Object.keys(r0.dados).forEach(function (k) { if (!(k in d1)) d1[k] = r0.dados[k]; });
          return mesGuarda(cid, d1, r0 ? r0.versao : 0).then(function () { ok++; }, function (e) { er.push(ctRot(cid) + ': ' + erroTxt(e)); });
        });
      }, Promise.resolve()).catch(function (e) { er.push(erroTxt(e) || 'erro'); }).then(function () {
        if (ab0 !== msAbre) return;
        mesGrav = false;
        api.toast(ok ? mesNome(mes0) + ' começou em ' + ok + (ok > 1 ? ' contratos' : ' contrato') + ', copiado de ' + de4 + '. Confira cada parte.' : 'Nada foi copiado.', 5000);
        if (er.length) api.toast('Não deu em ' + er.join('; ') + '.', 7000);
        mesCarrega(true); desenha('manter');
      });
    }
    function limpaServ(l) { return (l || []).map(function (x) { return String(x || '').replace(/^[\s•·*\-–]+/, '').replace(/[\s;.,]+$/, '').replace(/\s+/g, ' ').trim(); }).filter(Boolean); }
    function mesLimpa(d) {
      if (d.textos) { d.textos.servicos = limpaServ(d.textos.servicos); ['ambiental', 'oae'].forEach(function (k) { if (d.textos[k] != null) d.textos[k] = String(d.textos[k]).trim(); }); }
      if (d.equipe) {
        d.equipe.pessoas = (d.equipe.pessoas || []).map(function (p) { return { nome: String(p.nome || '').trim().replace(/\s+/g, ' '), frente: p.frente || '', funcao: String(p.funcao || '').trim() }; }).filter(function (p) { return p.nome; });
        d.equipe.equip = (d.equipe.equip || []).map(function (q) { return { nome: String(q.nome || '').trim(), frente: String(q.frente || '').trim(), qtd: q.qtd }; }).filter(function (q) { return q.nome; });
      }
      ['cond', 'serv'].forEach(function (k) { if (d.aval && d.aval[k]) Object.keys(d.aval[k]).forEach(function (c) { var v = d.aval[k][c]; if (v === '' || v == null) delete d.aval[k][c]; else if (v !== 'x') d.aval[k][c] = Number(v); }); });
      ['check', 'dren', 'amb'].forEach(function (p) { if (d[p] && d[p].itens) Object.keys(d[p].itens).forEach(function (k) { if (!d[p].itens[k]) delete d[p].itens[k]; }); });
      return d;
    }
    // v384 (N02): as partes que a pessoa mudou (equipe, avaliação, check lists, textos…), comparando com o mês de quando a edição começou
    function mesPartesMudadas() {
      var d = mesR || {}, b0 = mesLimpa(JSON.parse(JSON.stringify(mesR0 || {})));
      return Object.keys(d).concat(Object.keys(b0)).filter(function (k, i, l) { return l.indexOf(k) === i && JSON.stringify(d[k]) !== JSON.stringify(b0[k]); });
    }
    // grava por cima da versão mais nova do banco só o que mudou: o que outra pessoa salvou nas outras partes fica
    function mesJunta(r) {
      var a = JSON.parse(JSON.stringify((r && r.dados) || {}));
      mesPartesMudadas().forEach(function (k) { if (mesR[k] === undefined) delete a[k]; else a[k] = JSON.parse(JSON.stringify(mesR[k])); });
      return a;
    }
    function parteNome(k) { return PARTE_NOME[k] || (k === 'chuva' ? 'chuva' : k === 'sei' ? 'medição fora do SEI' : k === 'seiCompl' ? 'pendência do SEI' : k === 'semanais' ? 'relatórios semanais' : k); }
    function mesGrava(cid) {
      var r = mesRow(cid, mesSel), st = f.querySelector('.sup-st'); if (!mesR || mesGrav) return;
      if (eqLendo) { api.toast('Espere a planilha da equipe terminar de ser lida.', 4000); return; }   // (Astra, v384) a leitura chegaria depois do envio
      mesLimpa(mesR); var d = mesJunta(r), muda = mesPartesMudadas();
      var e0 = mesR, ms0 = mesSel, ab0 = msAbre, dono = function () { return ab0 === msAbre; }, mesma = function () { return dono() && mesR === e0; };   // (Astra, v384) a resposta é desta edição?
      mesGrav = true; mesMsg = ''; if (st) st.textContent = 'Salvando…';
      [].forEach.call(f.querySelectorAll('[data-mt],[data-mtc],[data-mtp],[data-me],[data-mn],[data-mk],[data-mbd],[data-mc]'), function (x) { x.disabled = true; });   // v367 (Sol): o que se digitasse durante a gravação se perdia
      mesGuarda(cid, d, r ? r.versao : 0).then(function () {
        if (!dono()) return;
        mesGrav = false; api.toast(ctRot(cid) + ' · ' + mesNome(ms0) + ' salvo.');
        if (mesma()) { mesR = null; mesR0 = null; mesSujo = false; ssEst = {}; }
        desenha('manter');
      }, function (e) {
        if (!dono()) return;
        var t = erroTxt(e);
        if (!mesma()) { mesGrav = false; api.toast(ctRot(cid) + ' · ' + mesNome(ms0) + ': ' + t + '.', 6000); desenha('manter'); return; }
        if (!/outra pessoa/.test(t)) mesGrav = false;
        if (/outra pessoa/.test(t)) {   // (Astra, v384, 2ª) mesGrav continua ligado até a releitura refazer a edição: nada se digita no meio
          // (Astra, v384) relê e refaz a edição sobre a versão nova: o que a pessoa mudou fica; o resto passa a ser o que a outra salvou
          var b0 = mesLimpa(JSON.parse(JSON.stringify(mesR0 || {})));
          mesMsg = 'Outra pessoa salvou este mês enquanto você editava. Lendo o que ela salvou…';
          mesDepois = function (ok) {
            if (!dono()) return;
            mesGrav = false;
            if (!mesma() || mesSel !== ms0) { desenha('manter'); return; }
            if (!ok) { mesMsg = 'Outra pessoa salvou este mês enquanto você editava, e não deu para ler o que ela salvou. A sua edição continua na tela: tente Salvar de novo (grava só o que você mudou).'; desenha('manter'); return; }
            var rn = mesRow(cid, ms0), at = JSON.parse(JSON.stringify((rn && rn.dados) || {})), novo = JSON.parse(JSON.stringify(at));
            var atL = mesLimpa(JSON.parse(JSON.stringify(at))), dela = Object.keys(atL).concat(Object.keys(b0)).filter(function (k, i, l) { return l.indexOf(k) === i && JSON.stringify(atL[k]) !== JSON.stringify(b0[k]); });
            muda.forEach(function (k) { if (mesR[k] === undefined) delete novo[k]; else novo[k] = JSON.parse(JSON.stringify(mesR[k])); });
            var ambas = muda.filter(function (k) { return dela.indexOf(k) >= 0; });
            mesR = novo; mesR0 = at; e0 = mesR;
            mesMsg = 'Outra pessoa salvou este mês enquanto você editava' + (dela.length ? ' (mudou: ' + dela.map(parteNome).join(', ') + ')' : '') + '. A tela já tem o que ela salvou, com o que você mudou' + (muda.length ? ' (' + muda.map(parteNome).join(', ') + ')' : '') + ' por cima.' +
              (ambas.length ? ' As duas mudaram ' + ambas.map(parteNome).join(', ') + ': ao salvar, vale a sua.' : '') + ' Salvar grava; Cancelar fica com o que ela salvou.';
          };
          if (mesVai) mesFila = true; else mesCarrega(true);   // (Astra, v384, 3ª) a leitura em curso é de antes do conflito: lê de novo depois dela
          desenha('manter'); return;
        }
        mesMsg = 'Não foi possível salvar (' + t + ').'; desenha('manter');
      });
    }
    function mesConfere(cid, k) {
      var r = mesRow(cid, mesSel); if (!r || mesGrav) return;
      var d = JSON.parse(JSON.stringify(r.dados || {})); if (!d[k]) return;
      if (k === 'tec' && !tecOk(d.tec)) { api.toast('O texto técnico está vazio ou tem ponto sem título ou sem texto: complete antes de marcar como conferido.', 6000); return; }
      d[k].conf = true; mesGrav = true; var ab0 = msAbre;   // (Astra, v384, 2ª)
      mesGuarda(cid, d, r.versao).then(function () { if (ab0 !== msAbre) return; mesGrav = false; api.toast(PARTE_NOME[k].charAt(0).toUpperCase() + PARTE_NOME[k].slice(1) + ' de ' + ctRot(cid) + ': conferido.'); desenha('manter'); },
        function (e) { if (ab0 !== msAbre) return; mesGrav = false; api.toast('Não deu para marcar: ' + erroTxt(e) + '.', 6000); mesCarrega(true); });
    }
    function mesCampo(t) {
      var d = mesR; if (!d || mesGrav) return;
      if (t.hasAttribute('data-mtc')) { if (!d.tec) return; d.tec.paras = String(t.value).split(/\n\s*\n/).map(function (x) { return x.replace(/\s+/g, ' ').trim(); }).filter(Boolean); }
      else if (t.hasAttribute('data-mtp')) { var tp0 = d.tec && (d.tec.pontos || [])[Number(t.getAttribute('data-i'))]; if (!tp0) return; tp0[t.getAttribute('data-mtp')] = t.getAttribute('data-mtp') === 'txt' ? t.value.replace(/\s+/g, ' ').trim() : t.value; }
      else if (t.getAttribute('data-me') === 'inst') { if (!d.equipe) return; d.equipe.inst = t.value; }
      else if (t.hasAttribute('data-me')) {
        var l = t.getAttribute('data-me') === 'pes' ? d.equipe.pessoas : d.equipe.equip, o = l[Number(t.getAttribute('data-i'))], fk = t.getAttribute('data-f'); if (!o) return;
        if (fk === 'qtd') { var n = parseInt(t.value, 10); o.qtd = isFinite(n) ? n : null; } else o[fk] = t.value;
      } else if (t.hasAttribute('data-mbd')) { if (!d.aval) return; var bn0 = d.aval.bdpNao && d.aval.bdpNao.mes === mesSel ? d.aval.bdpNao : { mes: mesSel }; bn0[t.getAttribute('data-mbd')] = t.value.trim(); d.aval.bdpNao = bn0; }
      else if (t.hasAttribute('data-mn')) { var k = t.getAttribute('data-mn'); d.aval[k] = d.aval[k] || {}; d.aval[k][t.getAttribute('data-c')] = t.value; }
      else if (t.hasAttribute('data-mk')) { var cp = d[t.getAttribute('data-mkp') || 'check']; if (!cp) return; cp.itens = cp.itens || {}; cp.itens[t.getAttribute('data-mk')] = t.value; }
      else if (t.hasAttribute('data-mc')) { var p = d[t.getAttribute('data-mc')]; if (p && t.checked && t.getAttribute('data-mc') === 'tec' && !tecOk(p)) { t.checked = false; api.toast('O texto técnico está vazio ou tem ponto sem título ou sem texto.', 5000); return; } if (p) p.conf = t.checked; }
      else if (t.hasAttribute('data-mt')) {
        if (!d.textos) return; var mk = t.getAttribute('data-mt');
        if (mk === 'servicos') d.textos.servicos = t.value.split('\n'); else d.textos[mk] = t.value;
        if (mk === 'oaeTeve' && t.value === 'sim' && OAE_NEG.test(d.textos.oae || '')) d.textos.oae = '';   // v367 (Sol): não reabre com a frase de ausência
        var pv = f.querySelector('.sup-txt-prev'), cx = cidAt(); if (pv && mk === 'servicos') pv.innerHTML = '<b>Produto ' + (temOae(cx) ? '05B' : '05A') + ' · Serviços executados</b>' + txtPrev(cx, { servicos: limpaServ(d.textos.servicos) }, mesSel);
        if (mk === 'servicos') ssAtualiza(cx);   // v434
      }
      else return;
      mesSujo = true;
      var st = f.querySelector('.sup-st'); if (st) st.textContent = 'Mudanças não salvas';
      if (t.hasAttribute('data-mn') || t.hasAttribute('data-mc')) desenha('manter');   // a média e o contorno mudam na hora
    }
    function mesSai() { if (mesR && mesSujo && !window.confirm('Este mês tem mudanças não salvas. Sair sem salvar?')) return false; ssEst = {}; mesR = null; mesR0 = null; mesSujo = false; mesMsg = ''; return true; }
    function mesAcao(a, b) {
      var cid = b.dataset.cid || cidAt();
      if (a === 'mes-rele') { if (!mesVai) { mesErr = ''; mesCarrega(true); } if (pg === 's393') s3Captura(); desenha('manter'); return; }   // v394 (N24)
      if (mesGrav) { api.toast('Gravando: espere terminar.', 3000); return; }   // (Astra, v384) o que mudasse agora se perderia na resposta
      if (/^mes-sei/.test(a)) { seiAcao(a, b, cid); return; }   // v435
      if (a === 'mes-ct') { if (cid === mesCid || !mesSai()) return; mesCid = cid; desenha('manterY'); return; }
      if (a === 'mes-ir') { if (relOcupado() || !mesSai()) return; if (!selMed(b.dataset.v)) api.toast(mesNome(b.dataset.v) + ' não está no seletor de medição.', 4000); desenha('manter'); return; }
      if (a === 'mes-comeca') { mesComeca(supConstr(mesSel)); return; }
      if (a === 'mes-comeca1') { mesComeca([cid]); return; }
      if (a === 'mes-conf') { mesConfere(cid, b.dataset.k); return; }
      if (a === 'mes-ed') { ssEst = {}; var r = mesRow(cid, mesSel); mesR = JSON.parse(JSON.stringify((r && r.dados) || {})); mesR0 = JSON.parse(JSON.stringify(mesR)); mesSujo = false; mesMsg = ''; desenha('manter'); return; }
      if (a === 'mes-novo') { ssEst = {}; var rn = mesRow(cid, mesSel); mesR = rn && rn.dados ? JSON.parse(JSON.stringify(rn.dados)) : {}; mesR0 = JSON.parse(JSON.stringify(mesR)); mesSujo = false; desenha('manter'); return; }
      if (a === 'mes-cancela') { if (mesSai()) desenha('manter'); return; }
      if (a === 'mes-grava') { mesGrava(cid); return; }
      var d = mesR; if (!d) return;
      if (a === 'mes-parte') {
        var k = b.dataset.k, r0 = mesRow(cid, mesAntDe(cid, mesSel, k)), base = r0 && r0.dados && r0.dados[k];
        if (k === 'textos') d[k] = base ? trocaMes(base, mesSoma(mesSel, -1), mesSel) : { servicos: [], ambiental: TXT_AMB, oae: '' };
        else d[k] = base ? JSON.parse(JSON.stringify(base)) : k === 'tec' ? { paras: [], pontos: [] } : k === 'equipe' ? { pessoas: [], equip: [] } : k === 'aval' ? { cond: {}, serv: {} } : { itens: {} };   // check, dren e amb: { itens }
        d[k].conf = !base; delete d[k].fonte; delete d[k].de; if (base && P14_CAND.indexOf(cid) >= 0) d[k].de = mesAntDe(cid, mesSel, k);   // v367 (Sol): o copiado do mês anterior pede conferência
      } else if (a === 'mes-add' && b.dataset.l === 'tec') { d.tec.pontos = d.tec.pontos || []; d.tec.pontos.push({ tit: 'Ponto ' + String(d.tec.pontos.length + 1).padStart(2, '0') + ' - KM ', txt: '' }); }
      else if (a === 'mes-rm' && b.dataset.l === 'tec') { if (!window.confirm('Tirar este ponto do texto?')) return; d.tec.pontos.splice(Number(b.dataset.i), 1); }
      else if (a === 'mes-add') { if (b.dataset.l === 'pes') d.equipe.pessoas.push({ nome: '', frente: 'CAMPO', funcao: '' }); else d.equipe.equip.push({ nome: '', frente: 'CAMPO', qtd: 1 }); }
      else if (a === 'mes-rm') { (b.dataset.l === 'pes' ? d.equipe.pessoas : d.equipe.equip).splice(Number(b.dataset.i), 1); }
      else return;
      mesSujo = true; desenha('manter');
      if (a === 'mes-add') { var ins = b.dataset.l === 'tec' ? f.querySelectorAll('[data-mtp="tit"]') : f.querySelectorAll('[data-me="' + b.dataset.l + '"][data-f="nome"]'); if (ins.length) ins[ins.length - 1].focus(); }
    }


    // ---------------- v310: ICM do mês, importado da planilha do ICMWeb (tabela sup_icm, migração 34)
    var ICM_TIPO = { pav: { nome: 'Pavimentado', prod: '08A', ind: 'ICM' }, npav: { nome: 'Não pavimentado', prod: '08B', ind: 'ICMNP' } };
    var ICM_CL = [[30, 'b', 'Bom'], [50, 'r', 'Regular'], [70, 'u', 'Ruim'], [Infinity, 'p', 'Péssimo']];
    var icmLista = null, icmMes = {}, icmVai = {}, icmErr = '', icmCt = '', icmGrav = false, leP = null, icmListaErr = false, icmMesErr = {};   // icmMesErr: v390 (Neon), o erro de leitura de cada mês (só relê com Tentar de novo)
    function icmClasse(v) { if (typeof v !== 'number' || !isFinite(v)) return [null, 's', 'Sem índice']; for (var i = 0; i < ICM_CL.length; i++) if (v < ICM_CL[i][0]) return ICM_CL[i]; return ICM_CL[3]; }   // v386 (N06): sem índice nunca vira Bom
    function n1(v) { return typeof v === 'number' && isFinite(v) ? v.toFixed(1).replace('.', ',') : '—'; }
    function icmCarregaLista(forca) {
      if (!api.icmLer || (icmLista && !forca) || icmVai.lista) return;
      icmVai.lista = true;
      api.icmLer(null).then(function (r) { icmLista = r || []; icmErr = ''; icmListaErr = false; }, function (e) { if (!icmLista) icmListaErr = true; icmLista = icmLista || []; icmErr = 'Não deu para ler o ICM agora (' + (e && e.message ? e.message : 'sem conexão') + ').'; })
        .then(function () { icmVai.lista = false; if (oaEd()) return; if (pg === 'icm' || pg === 'medsup' || pg === 'geral' || (pg === 'rel' || (pg.indexOf('rel:') === 0 && !sujo)) || anxNaTela() || pg === 'rel' || pg === 'painel' || pg === 'dmes' || (!sujo && !eqR && !mesR && !msSujo)) desenha('manter'); });
    }
    function icmCarregaMes(iso, forca) {
      if (!api.icmLer || (icmMes[iso] && !forca) || icmVai[iso] || (icmMesErr[iso] && !forca)) return;
      icmVai[iso] = true; delete icmMesErr[iso];
      api.icmLer(iso).then(function (r) { var m = {}; (r || []).forEach(function (x) { m[x.tipo] = x; }); icmMes[iso] = m; }, function (e) { icmMesErr[iso] = (e && e.message) || 'sem conexão'; icmErr = 'Não deu para ler o ICM de ' + mesNome(iso) + ' (' + (e && e.message ? e.message : 'sem conexão') + ').'; })
        .then(function () { icmVai[iso] = false; if (oaEd()) return; if (pg === 'icm' || pg === 'medsup' || (pg === 'rel' || (pg.indexOf('rel:') === 0 && !sujo)) || anxNaTela() || pg === 'rel' || pg === 'painel' || pg === 'dmes' || (!sujo && !eqR && !mesR && !msSujo)) desenha('manter'); });   // (Neon, v390) nada por cima de edição de OAE
    }
    function icmTem(iso, tipo) { return (icmLista || []).filter(function (x) { return String(x.mes).slice(0, 10) === iso && x.tipo === tipo; })[0] || null; }
    function icmResumo() {
      icmCarregaLista();
      if (!icmLista) return 'lendo…';
      var t = ['pav', 'npav'].map(function (k) { return (icmTem(mesSel, k) ? '✓ ' : 'falta ') + ICM_TIPO[k].nome.toLowerCase(); });
      return t.join(' · ') + (icmLista.length ? '<br><small>' + icmLista.length + ' levantamentos guardados</small>' : '');
    }
    // os contratos de cada tipo: pavimentado = conservação com pista pavimentada; não pavimentado = conservação sem superfície (437, 438)
    function icmCts(tipo, iso) {
      var rf = relRef(); iso = iso || mesSel || (rf && rf.iso);
      var pI = tipo === 'pav' ? '08A' : '08B', lI = relCts(pI, iso);   // (Neon, 8ª) quem está no 08A/08B no mês (pela ficha)
      return lista().filter(function (c) { return !ctSaiu(c, iso) && (lI.indexOf(c.id) >= 0 || !hist(c, 'supProds').length) && api.conserva(c) && (tipo === 'pav' ? c.superficie === 'pavimentada' : !c.superficie); });
    }
    function icmFaixa(c) {
      var a = kmN(val(c, 'kmRelIni')), b = kmN(val(c, 'kmRelFim'));
      if (a == null || b == null || !isFinite(a) || !isFinite(b)) { a = c.kmIni; b = c.kmFim; }
      return [a, b];
    }
    function icmLo(l) { return Math.min(l[1], l[2]); }
    function icmHi(l) { return Math.max(l[1], l[2]); }
    // cada km vai para o contrato onde fica o meio dele (no decrescente o km inicial é o maior: 384 a 383)
    function icmDoCt(linhas, c) { var f = icmFaixa(c); return linhas.filter(function (l) { var m = (l[1] + l[2]) / 2; return m >= f[0] && m < f[1]; }); }
    function icmMedia(l, i) { var v = l.map(function (x) { return x[i]; }).filter(function (x) { return typeof x === 'number' && isFinite(x); }); return v.length ? v.reduce(function (a, b) { return a + b; }, 0) / v.length : null; }
    function icmFaixaSvg(l, tipo) {
      if (!l.length) return '';
      var k0 = Math.floor(Math.min.apply(null, l.map(icmLo))), k1 = Math.ceil(Math.max.apply(null, l.map(icmHi)));
      var W = 1000, H = 62, sx = W / Math.max(1, k1 - k0), sents = ['C', 'D'].filter(function (s) { return l.some(function (x) { return x[0] === s; }); });
      var bar = function (s, y) {
        return '<text x="0" y="' + (y + 11) + '" class="sup-icm-t">' + (s === 'C' ? 'crescente' : 'decrescente') + '</text>' + l.filter(function (x) { return x[0] === s; }).map(function (x) {
          var cl = icmClasse(x[4]);
          return '<rect x="' + (80 + (icmLo(x) - k0) * sx * (W - 80) / W).toFixed(1) + '" y="' + y + '" width="' + Math.max(1, (icmHi(x) - icmLo(x)) * sx * (W - 80) / W - 1).toFixed(1) + '" height="16" class="sup-icm-r ' + cl[1] + '"><title>km ' + esc(String(icmLo(x)).replace('.', ',')) + ' a ' + esc(String(icmHi(x)).replace('.', ',')) + ' · ' + ICM_TIPO[tipo].ind + ' ' + n1(x[4]) + ' (' + cl[2] + ')</title></rect>';
        }).join('');
      };
      var h = sents.length * 22 + 16;
      return '<svg class="sup-icm-svg" viewBox="0 0 ' + W + ' ' + h + '" role="img" aria-label="' + ICM_TIPO[tipo].ind + ' km a km">' + sents.map(function (s, i) { return bar(s, i * 22); }).join('') +
        '<text x="80" y="' + (h - 2) + '" class="sup-icm-t">km ' + k0 + '</text><text x="' + W + '" y="' + (h - 2) + '" text-anchor="end" class="sup-icm-t">km ' + k1 + '</text></svg>';
    }
    function icmBloco(tipo, reg) {
      var T = ICM_TIPO[tipo], cts = icmCts(tipo);
      if (!reg) {
        var nomes = cts.map(function (c) { return api.ctNumero(c).replace(/^CT\s*/i, '').replace(/^02 00/, '').split('/')[0]; }).join(', ').replace(/, ([^,]*)$/, ' e $1');
        return '<section class="sup-mes-sec"><div class="sup-mes-sh"><h4>' + T.nome + ' · ' + T.ind + ' (Produto ' + T.prod + ')</h4><span class="sup-sel lar">falta a planilha</span></div>' +
          '<p class="sup-nota">Não há levantamento ' + (tipo === 'pav' ? 'do pavimentado' : 'do não pavimentado') + ' em ' + esc(mesNome(mesSel)) + (nomes ? ' (' + esc(nomes) + ')' : '') + '. O site não inventa: importe a planilha do ICMWeb quando ela chegar.</p></section>';
      }
      var d = reg.dados || {}, li = icmRevisitas(d.linhas || []).linhas || [], usadas = {};   // v362: sem as revisitas, como nos relatórios
      var lin = cts.map(function (c) {
        var l = icmDoCt(li, c); l.forEach(function (x) { usadas[li.indexOf(x)] = 1; });
        if (!l.length) return '<tr><td><span class="sup-ct"><i style="background:' + api.ctCor(c) + '"></i><b>' + esc(api.ctNumero(c)) + '</b></span></td><td colspan="' + (tipo === 'pav' ? 6 : 4) + '" class="sup-cinza sup-icm-sem">sem levantamento neste mês</td></tr>';
        var m = icmMedia(l, 4), cl = icmClasse(m), ext = l.reduce(function (a, x) { return a + (Number(x[3]) || 0); }, 0);
        var ds = l.map(function (x) { return x[8]; }).filter(Boolean).sort(), dt = ds.length ? (ds[0] === ds[ds.length - 1] ? dBr(ds[0]).slice(0, 5) : dBr(ds[0]).slice(0, 5) + ' a ' + dBr(ds[ds.length - 1]).slice(0, 5)) : '';
        return '<tr data-s="icm-ct" data-cid="' + esc(c.id) + '" tabindex="0"' + (icmCt === c.id ? ' class="on"' : '') + '><td><span class="sup-ct"><i style="background:' + api.ctCor(c) + '"></i><b>' + esc(api.ctNumero(c)) + '</b></span></td><td>' + esc(String(Math.round(ext * 100) / 100).replace('.', ',')) + ' km</td>' +
          (tipo === 'pav' ? '<td class="n">' + n1(icmMedia(l, 5)) + '</td><td class="n">' + n1(icmMedia(l, 6)) + '</td>' : '') +
          '<td class="n"><b>' + n1(m) + '</b></td><td><span class="sup-icm-cl ' + cl[1] + '">' + cl[2] + '</span></td><td>' + esc(dt) + '</td></tr>';
      }).join('');
      var fora = li.filter(function (x, i) { return !usadas[i]; });
      var sel = cts.filter(function (c) { return c.id === icmCt; })[0] || cts.filter(function (c) { return icmDoCt(li, c).length; })[0];
      var lsel = sel ? icmDoCt(li, sel) : [];
      return '<section class="sup-mes-sec"><div class="sup-mes-sh"><h4>' + T.nome + ' · ' + T.ind + ' (Produto ' + T.prod + ')</h4><span class="sup-sel ok">' + li.length + ' km lidos</span></div>' +
        '<p class="sup-nota">' + esc(d.arquivo || 'planilha do ICMWeb') + (reg.por ? ' · importada por ' + esc(reg.por) + (reg.em ? ' em ' + esc(dBr(String(reg.em))) : '') : '') + '</p>' +
        '<div class="sup-tab sup-icm-tab' + (tipo === 'pav' ? ' sup-icm-pav' : '') + '"><table><thead><tr><th>Contrato</th><th>Levantado</th>' + (tipo === 'pav' ? '<th class="n">IC</th><th class="n">IP</th>' : '') + '<th class="n">' + T.ind + '</th><th>Classe</th><th>Data</th></tr></thead><tbody>' + lin + '</tbody></table></div>' +
        (fora.length ? '<p class="sup-nota">' + fora.length + ' km fora dos contratos (km ' + esc(String(Math.min.apply(null, fora.map(icmLo))).replace('.', ',')) + ' a ' + esc(String(Math.max.apply(null, fora.map(icmHi))).replace('.', ',')) + '): entram no relatório geral, não na média de um contrato.</p>' : '') +
        (sel && lsel.length ? '<h5 class="sup-mes-h5">' + esc(api.ctNumero(sel)) + ' · ' + T.ind + ' km a km</h5>' + icmFaixaSvg(lsel, tipo) : '') +
        '<p class="sup-nota">Média dos km do contrato, nos dois sentidos. ' + (tipo === 'pav' ? 'ICM = 30% do IC + 70% do IP (como na planilha). ' : '') + 'Classes: <span class="sup-icm-cl b">Bom</span> abaixo de 30 · <span class="sup-icm-cl r">Regular</span> de 30 a 50 · <span class="sup-icm-cl u">Ruim</span> de 50 a 70 · <span class="sup-icm-cl p">Péssimo</span> 70 ou mais · <span class="sup-icm-cl s">Sem índice</span> trecho sem IC/IP ou nota válida (não entra na média). Toque num contrato para ver os km.</p></section>';
    }
    function icmPg() {
      icmCarregaLista(); icmCarregaMes(mesSel);
      var pode = api.pode();
      var cab = tit('ICM (histórico)', 'A planilha do ICMWeb, do jeito que ela vem (aba "ICM - Levantamentos"). O site lê cada km, faz o resumo por contrato e guarda para os Produtos 08A e 08B e para os relatórios da conservação.',
        pode ? '<label class="btn primary sup-up"' + (icmGrav ? ' aria-disabled="true"' : '') + '>' + (icmGrav ? 'Importando…' : 'Importar planilha do ICMWeb') + '<input type="file" accept=".xlsx,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" data-icm-up' + (icmGrav ? ' disabled' : '') + '></label>' : '');
      var m = icmMes[mesSel];
      var guard = (icmLista || []).map(function (x) { return mesNome(String(x.mes).slice(0, 10), true) + ' ' + (x.tipo === 'pav' ? 'pavimentado' : 'não pavimentado'); });
      return cab + mesNav() + (icmErr ? '<p class="sup-nota sup-falta">' + esc(icmErr) + '</p>' : '') +
        (!m ? '<p class="sup-nota">Lendo…</p>' : icmBloco('pav', m.pav) + icmBloco('npav', m.npav)) +
        (guard.length ? '<p class="sup-nota">Guardados: ' + esc(guard.join(', ')) + '.</p>' : '');
    }
    function comLeitor() {
      if (window.LeXlsx) return Promise.resolve(window.LeXlsx);
      if (leP) return leP;
      leP = new Promise(function (ok, no) {
        var sc = document.createElement('script'); sc.src = 'le-xlsx.js';
        sc.onload = function () { if (window.LeXlsx) ok(window.LeXlsx); else no(new Error('leitor incompleto')); };
        sc.onerror = function () { leP = null; sc.remove(); no(new Error('sem sinal para carregar o leitor de planilha')); };
        document.head.appendChild(sc);
      });
      return leP;
    }
    // a planilha do ICMWeb: três linhas de cabeçalho (nomes, grupos das condições, Bom/Regular/Ruim/Péssimo) e um km por linha
    // v343 (Neon): número de planilha que veio como texto com vírgula ("794,5")
    function numPl(v) { if (typeof v === 'number') return v; var s = String(v == null ? '' : v).trim(); if (!s) return NaN; return Number(/,/.test(s) ? s.replace(/\./g, '').replace(',', '.') : s); }
    function icmDaPlanilha(L, abas, nomeArq) {
      var achou = null;
      abas.forEach(function (a) {
        if (achou) return;
        for (var i = 0; i < Math.min(15, a.linhas.length); i++) {
          var r = a.linhas[i] || [], nm = r.map(function (x) { return String(x == null ? '' : x).trim().toLowerCase(); });
          if (nm.indexOf('sentido') >= 0 && nm.indexOf('km inicial') >= 0) { achou = { a: a, h: i, nm: nm }; return; }
        }
      });
      if (!achou) throw new Error('não achei a aba do ICMWeb (com as colunas Sentido e km inicial)');
      var nm = achou.nm, col = function (n) { return nm.indexOf(n); }, L0 = achou.a.linhas;
      var cS = col('sentido'), cI = col('km inicial'), cF = col('km final'), cE = nm.findIndex(function (x) { return /^extens/.test(x); }), cD = col('data'),
        cLa = col('latitude'), cLo = col('longitude'), cIC = col('ic'), cIP = col('ip'), cICM = col('icm'), cNP = col('icmnp'), cO = nm.findIndex(function (x) { return /^observa/.test(x); });
      if (cI < 0 || cF < 0 || (cICM < 0 && cNP < 0 && (cIC < 0 || cIP < 0))) throw new Error('a planilha não tem as colunas do ICM');
      var tipo = cNP >= 0 ? 'npav' : 'pav', gr = L0[achou.h + 1] || [], grupos = [], gcols = [];
      for (var c = 0; c < gr.length; c++) if (gr[c] != null && String(gr[c]).trim()) { grupos.push(String(gr[c]).trim()); gcols.push(c); }
      var linhas = [], meses = {};
      for (var i = achou.h + 3; i < L0.length; i++) {
        var r = L0[i] || [], ki = numPl(r[cI]), kf = numPl(r[cF]);
        if (r[cI] == null || r[cI] === '' || !isFinite(ki) || !isFinite(kf)) continue;
        var ic = cIC >= 0 ? numPl(r[cIC]) : null, ip = cIP >= 0 ? numPl(r[cIP]) : null;
        var ind = tipo === 'npav' ? numPl(r[cNP]) : cICM >= 0 && r[cICM] !== '' && r[cICM] != null ? numPl(r[cICM]) : (isFinite(ic) && isFinite(ip) && ic !== null && ip !== null ? 0.3 * ic + 0.7 * ip : NaN);   // v386 (N06): sem IC ou IP, sem índice (não zero)
        if (!(ind >= 0 && ind <= 100)) ind = NaN;   // v356 (Sol): nota fora de 0 a 100 fica vazia antes do arredondamento (e a linha é barrada no relatório)
        var cond = gcols.map(function (g) { for (var k = 0; k < 4; k++) if (String(r[g + k] == null ? '' : r[g + k]).trim()) return 'bruP'[k].toLowerCase(); return '-'; }).join('');
        var dt = cD >= 0 ? L.data(r[cD]) : '';
        if (dt) meses[dt.slice(0, 7)] = (meses[dt.slice(0, 7)] || 0) + 1;
        var rd = function (v, n) { v = numPl(v); return isFinite(v) ? Math.round(v * Math.pow(10, n)) / Math.pow(10, n) : null; };
        linhas.push([/^d/i.test(String(r[cS] || '')) ? 'D' : 'C', ki, kf, rd(cE >= 0 ? r[cE] : Math.abs(kf - ki), 3), rd(ind, 2), tipo === 'pav' ? rd(ic, 2) : null, tipo === 'pav' ? rd(ip, 2) : null, cond, dt,
          rd(cLa >= 0 ? r[cLa] : null, 6), rd(cLo >= 0 ? r[cLo] : null, 6), cO >= 0 && r[cO] ? String(r[cO]).slice(0, 200) : '']);
      }
      if (!linhas.length) throw new Error('a planilha não tem nenhum km');
      // o mês é o da maioria das linhas (no empate, o do nome do arquivo, ex.: levantamentos_2025-03_...); v334: as linhas de outro mês ficam de fora
      var noNome = (/(\d{4})-(\d{2})/.exec(String(nomeArq || '')) || [])[0] || '';
      var mes = Object.keys(meses).sort(function (a, b) { return meses[b] - meses[a] || (b === noNome) - (a === noNome) || (a < b ? -1 : 1); })[0];
      if (!mes) throw new Error('a planilha não tem a data dos levantamentos');
      var fora = linhas.filter(function (l) { return l[8] && l[8].slice(0, 7) !== mes; }).length;
      if (fora) linhas = linhas.filter(function (l) { return !l[8] || l[8].slice(0, 7) === mes; });
      return { mes: mes + '-01', tipo: tipo, dados: { arquivo: String(nomeArq || '').slice(0, 120), grupos: grupos, linhas: linhas }, outros: Object.keys(meses).length - 1, fora: fora };
    }
    function icmImporta(file) {
      if (!file || icmGrav || !api.pode()) return;
      icmGrav = true; desenha('manter');
      var fim = function (msg, t) { icmGrav = false; if (msg) api.toast(msg, t || 6000); desenha('manter'); };
      comLeitor().then(function (L) { return L.ler(file).then(function (x) { return icmDaPlanilha(L, x.abas, file.name); }); }).then(function (r) {
        var existe = icmTem(r.mes, r.tipo), T = ICM_TIPO[r.tipo];
        var pergunta = (r.mes !== mesSel ? 'A planilha é de ' + mesNome(r.mes) + ' (não de ' + mesNome(mesSel) + '). ' : '') +
          (existe ? 'Já há o ' + T.ind + ' de ' + mesNome(r.mes) + ' (' + existe.n + ' km, ' + (existe.arquivo || 'sem nome') + '). Trocar pelo desta planilha (' + r.dados.linhas.length + ' km)?' : '');
        if (pergunta && !window.confirm(pergunta + (existe ? '' : 'Guardar em ' + mesNome(r.mes) + '?'))) return fim('');   // v343 (Neon): mês diferente também pergunta
        var segue = r.mes === mesSel || (!relOcupado() && selMed(r.mes));   // (Sol, 16ª) o seletor só muda para um mês que ele tem
        return api.icmGravar(r.mes, r.tipo, r.dados).then(function () {
          delete icmMes[r.mes]; icmCarregaLista(true); icmCarregaMes(r.mes, true);
          fim(T.ind + ' de ' + mesNome(r.mes) + ' importado: ' + r.dados.linhas.length + ' km' + (r.fora > 0 ? ' (a planilha tinha também ' + r.fora + ' km de outro mês; ficaram de fora)' : '') + '.' + (segue ? '' : ' A medição escolhida continua ' + mesNome(mesSel) + '.'), 6000);
        });
      }).catch(function (e) { fim('Não deu para importar: ' + erroTxt(e) + '.', 7000); });
    }

    // ---------------- v312: a nossa medição (CT 393), tabelas med_sup e med_sup_uso (migração 35)
    // Quantidades de regra fixa (análise de 07/12): o km dos produtos é a tabela de trechos do contrato antigo, não o SNV;
    // o 07 conta 1 mês quando a Plenus (424) tem medição entrando nesta. O resto é decisão do mês (à mão), copiado da anterior para conferir.
    var KM05A = 451.92;
    var MS_REGRA = [
      ['PRODUTO 01 -4ª e 5ª ETAPA', function () { return 0.9672; }, '0,9672 do mês'],
      ['PRODUTO 02 -4ª e 5ª ETAPA', function () { return 1; }, '1 mês'],
      ['PRODUTO 05A -4ª e 5ª ETAPA', function () { return KM05A; }, 'km fixos: 180,10 + 174,30 + 82,30 + 15,22'],
      ['PRODUTO 05B -4ª e 5ª ETAPA', function () { return 256; }, 'km fixos: 437 (123) + 438 (133)'],
      ['PRODUTO 06 -2ª ADEQUAÇÃO', function () { return KM05A; }, 'km fixos: o mesmo do 05A'],
      ['PRODUTO 07 -2ª ADEQUAÇÃO', function (sel, rd) { return (sel['ct-424'] || []).length || ((rd && rd.mao) || []).some(function (x) { return x.c === 'ct-424'; }) ? 1 : 0; }, '1 mês quando a medição da Plenus (424) entra nesta'],
      ['PRODUTO 08A -4ª e 5ª ETAPA', function () { return 873.4; }, 'km fixos: (180,10 + 174,30 + 82,30) × 2'],
      ['PRODUTO 08B -4ª e 5ª ETAPA', function () { return 256; }, 'km fixos: 437 + 438']
    ];
    // v419 (F1, proposta final T04 e T12; decisões D1 e D2 de 14/12): P09 e P14A pelas OAEs do mês. A medição guarda em dados.oae as OAEs
    // escolhidas para o P09 (com a área e de onde veio, na hora da escolha) e as inspeções para o P14A, e em que item do Boletim cada um entra
    // (l09, l14: o item com saldo; a etapa ou adequação continua decisão da equipe). A quantidade do item sai daí (soma das áreas; uma por inspeção).
    var MS_OAE = { p09: /^PRODUTO\s*0?9(?![0-9A-Z])/i, p14: /^PRODUTO\s*14\s*-?\s*A(?![A-Z0-9])/i };
    function msOaeLinhas(itens, t) { return (itens || []).filter(function (b) { return MS_OAE[t].test(String(b.d || '').trim()); }); }
    function msOaePadrao(itens, t) {   // o último item do produto que ainda tem saldo (hoje, o da 2ª adequação); sem saldo em nenhum, o último
      var l = msOaeLinhas(itens, t), c = l.filter(function (b) { return b.qc > 0 && b.qc - b.m > 1e-9; });
      return (c.length ? c : l).length ? (c.length ? c : l)[(c.length ? c : l).length - 1].l : null;
    }
    function msOaeItem(itens, t, rd) { var o = rd && rd.oae, l = o ? (t === 'p09' ? o.l09 : o.l14) : null; return msOaeLinhas(itens, t).some(function (b) { return b.l === l; }) ? l : msOaePadrao(itens, t); }
    function msOaeK(itens, rd, l) {   // a quantidade que as OAEs dão a este item (null = o item não é o das OAEs, ou nada escolhido)
      var o = rd && rd.oae; if (!o) return null;
      if ((o.p09 || []).length && msOaeItem(itens, 'p09', rd) === l) return p15(o.p09.reduce(function (a, x) { return a + (Number(x.area) || 0); }, 0));
      if ((o.p14 || []).length && msOaeItem(itens, 'p14', rd) === l) return o.p14.length;
      return null;
    }
    function msOaeExcel(itens, rd) {   // v420 (F4): o que a planilha precisa para as memórias do P09 e do P14A
      var o = msOaeLimpa(rd && rd.oae); if (!o) return null;
      return { l09: o.p09.length ? msOaeItem(itens, 'p09', rd) : null, l14: o.p14.length ? msOaeItem(itens, 'p14', rd) : null,
        p09: o.p09.map(function (x) { return { nome: x.nome, area: x.area }; }), p14: o.p14.map(function (x) { return { nome: x.nome, data: x.data }; }) };
    }
    function msOaeUsadas() {   // o que já entrou numa medição nossa fechada: { 'p09|k': n, 'p14|k|id': n }
      var u = {};
      ((msD && msD.meds) || []).forEach(function (m) { var o = m.estado === 'fechada' && m.dados && m.dados.oae; if (!o) return; (o.p09 || []).forEach(function (x) { u['p09|' + x.k] = m.n; }); (o.p14 || []).forEach(function (x) { u['p14|' + x.k + '|' + x.id] = m.n; }); });
      return u;
    }
    var MS_EXT = { U: ['', 'um', 'dois', 'três', 'quatro', 'cinco', 'seis', 'sete', 'oito', 'nove', 'dez', 'onze', 'doze', 'treze', 'quatorze', 'quinze', 'dezesseis', 'dezessete', 'dezoito', 'dezenove'],
      D: ['', '', 'vinte', 'trinta', 'quarenta', 'cinquenta', 'sessenta', 'setenta', 'oitenta', 'noventa'],
      C: ['', 'cento', 'duzentos', 'trezentos', 'quatrocentos', 'quinhentos', 'seiscentos', 'setecentos', 'oitocentos', 'novecentos'] };
    function ate999(n) {
      if (n === 100) return 'cem';
      var p = n >= 100 ? [MS_EXT.C[Math.floor(n / 100)]] : [], r = n % 100;
      if (r) p.push(r < 20 ? MS_EXT.U[r] : MS_EXT.D[Math.floor(r / 10)] + (r % 10 ? ' e ' + MS_EXT.U[r % 10] : ''));
      return p.join(' e ');
    }
    // o valor por extenso, como vai no Boletim (F150): "(Quinhentos e trinta e seis mil, seiscentos e cinquenta e seis reais e noventa e cinco centavos)."
    function extenso(v) {
      var c = Math.round(v * 100), reais = Math.floor(c / 100), cent = c % 100, gs = [];
      var mi = Math.floor(reais / 1e6), mil = Math.floor(reais / 1000) % 1000, un = reais % 1000;
      if (mi) gs.push({ t: ate999(mi) + (mi === 1 ? ' milhão' : ' milhões'), v: mi });
      if (mil) gs.push({ t: (mil === 1 ? '' : ate999(mil) + ' ') + 'mil', v: mil });
      if (un) gs.push({ t: ate999(un), v: un });
      var t = gs.length ? gs[0].t : 'zero';
      for (var i = 1; i < gs.length; i++) t += (i === gs.length - 1 && (gs[i].v < 100 || gs[i].v % 100 === 0) ? ' e ' : ', ') + gs[i].t;
      if (mi && !mil && !un) t += ' de';
      t += reais === 1 ? ' real' : ' reais';
      if (cent) t += ' e ' + ate999(cent) + (cent === 1 ? ' centavo' : ' centavos');
      if (!reais && cent) t = ate999(cent) + (cent === 1 ? ' centavo' : ' centavos');
      return '(' + t.charAt(0).toUpperCase() + t.slice(1) + ').';
    }
    function p15(x) { return Number(Number(x).toPrecision(15)); }                     // o Excel arredonda a 15 dígitos antes de cortar
    function valorItem(it, k) { return it.tr ? Math.trunc(p15(p15(k * it.p) * 100)) / 100 : k * it.p; }
    function r2(v) { return Math.round(p15(v) * 100) / 100; }
    function qtd(v) { return typeof v === 'number' && isFinite(v) ? String(Math.round(v * 10000) / 10000).replace('.', ',') : '—'; }
    function ordinal(n) { return (n < 10 ? '0' : '') + n + 'ª'; }
    var msD = null, msVai = false, msErr = '', msR = null, msSujo = false, msGrav = false, msTodos = false, msXl = null, spP = null;
    // v383 (N01): quando outra pessoa grava a medição antes, a edição de quem perdeu fica guardada (neste aparelho) até a pessoa decidir.
    // Uma lista por pessoa (pelo uid da conta, nunca pelo nome), cada cópia com id, medição e hora; o que vem do aparelho é conferido campo a campo.
    var msRecMem = {}, msRecFora = {}, msRecSoMem = {}, msAbre = 0;   // msAbre: conta as aberturas da janela (resposta atrasada de outra abertura não mexe na tela)
    function msRecUid() { return api.uid ? String(api.uid() || '') : ''; }
    // (Astra, 2ª) a chave da pessoa: o uid da conta; sem uid, a sessão (só na memória, nunca no aparelho)
    function msRecChave() { var u = msRecUid(); return u ? 'via230.msRec.' + u : 'sessao:' + String(anxSess() || ''); }
    function msRecLimpa(x) { try { return msRecLimpa0(x); } catch (er) { return null; } }   // (Astra, 5ª) uma cópia estranha não derruba as outras
    function msRecLimpa0(x) {   // só passa o que tem o formato da edição da Nossa medição (o resto é descartado)
      var prim = function (v) { return typeof v === 'number' || typeof v === 'string'; };
      var n = x && prim(x.n) ? Number(x.n) : 0;
      var inteiro = function (v) { return v > 0 && v <= 999999 && Math.floor(v) === v; };   // (Astra, 2ª) o mesmo que a tela aceita
      if (!x || typeof x !== 'object' || !inteiro(n) || !x.dados || typeof x.dados !== 'object') return null;
      var d = x.dados, o = { k: {}, kr: {}, cop: {}, sel: {}, mao: [] }, lin = /^[A-Za-z0-9._\-]{1,24}$/, ctid = /^ct-[A-Za-z0-9\-]{1,30}$/;
      Object.keys(d.k || {}).forEach(function (l) { if (lin.test(l) && typeof d.k[l] === 'number' && isFinite(d.k[l])) o.k[l] = d.k[l]; });   // a tela guarda número
      Object.keys(d.kr || {}).forEach(function (l) { if (lin.test(l) && typeof d.kr[l] === 'number' && isFinite(d.kr[l])) o.kr[l] = d.kr[l]; });
      Object.keys(d.cop || {}).forEach(function (l) { if (lin.test(l) && d.cop[l] === true) o.cop[l] = true; });
      Object.keys(d.sel || {}).forEach(function (c) { if (ctid.test(c) && Array.isArray(d.sel[c])) { var l = d.sel[c].filter(function (v) { return typeof v === 'number' && inteiro(v); }); if (l.length) o.sel[c] = l; } });
      (Array.isArray(d.mao) ? d.mao : []).forEach(function (m) { if (m && typeof m === 'object' && typeof m.c === 'string' && typeof m.n === 'number' && ctid.test(m.c) && inteiro(m.n)) o.mao.push({ c: m.c, n: m.n }); });
      var dia = /^\d{4}-\d{2}-\d{2}$/;
      o.oae = msOaeLimpa(d.oae); if (!o.oae) delete o.oae;   // v419 (F1)
      o.mem = msMemLimpa(d.mem); if (!o.mem) delete o.mem;   // v442
      o.p14x = p14Limpa(d.p14x); if (!o.p14x) delete o.p14x;   // v446
      var nm = function (v) { return typeof v === 'number' && isFinite(v) && v >= 0; };   // (Neon, v438) a escolha medido × levantado vai junto
      Object.keys(d.lev && typeof d.lev === 'object' ? d.lev : {}).forEach(function (l) {
        var y = d.lev[l]; if (!lin.test(l) || !y || typeof y !== 'object' || !nm(y.km) || !nm(y.k)) return;
        var g = y.esc === 'lev' ? { esc: 'lev', km: y.km, k: y.k } : y.esc === 'manter' && typeof y.mot === 'string' && y.mot.trim() ? { esc: 'manter', km: y.km, k: y.k, mot: y.mot.slice(0, 400) } : null;
        if (g) { o.lev = o.lev || {}; o.lev[l] = g; }
      });
      return { id: /^[a-z0-9]{4,20}$/.test(String(x.id || '')) ? String(x.id) : '', n: n, ref: /^\d{4}-\d{2}$/.test(String(x.ref || '')) ? String(x.ref) : '',
        ini: dia.test(String(x.ini || '')) ? String(x.ini) : '', fim: dia.test(String(x.fim || '')) ? String(x.fim) : '', em: typeof x.em === 'string' && !isNaN(new Date(x.em)) ? new Date(x.em).toISOString() : '', dados: o };
    }
    // v442: o que vai nas memórias por demanda da planilha (P12, P13, P14B a P14E, P15, P17 e P18), por produto: { '13': { t: 'descrição', li: [{ e: 'linha', q: 0.03 }] } }
    function msMemLimpa(m) {
      if (!m || typeof m !== 'object' || Array.isArray(m)) return null;
      var o = {}, tem = false;
      Object.keys(m).forEach(function (c) {
        var x = m[c]; if (!/^\d{1,2}[A-Z]?$/.test(c) || !x || typeof x !== 'object') return;
        var li = (Array.isArray(x.li) ? x.li : []).slice(0, 40).map(function (y) { var z = { e: y && typeof y.e === 'string' ? y.e.slice(0, 300) : '' }; if (y && P14_CAND.indexOf(y.ct) >= 0) z.ct = y.ct;   /* v446: a linha veio do contrato escolhido */ if (y && typeof y.q === 'number' && isFinite(y.q) && y.q >= 0) z.q = y.q; return z; });
        var tx0 = typeof x.t === 'string' ? x.t.slice(0, 600) : '';
        if (tx0.trim() || li.length) { o[c] = { t: tx0, li: li }; tem = true; }
      });
      return tem ? o : null;
    }
    function msMemCod(d) { var m = /^PRODUTO\s*0*(\d+)(?:(?:\s*-\s*)?([A-Z])(?![A-Za-zÀ-ú]))?/i.exec(String(d || '').trim()), c = m ? m[1] + (m[2] || '').toUpperCase() : ''; return /^(1|2|5A|5B|6|7|8A|8B|9|14A)$/.test(c) ? '' : c; }
    function msMemDe(itens) {   // os produtos por demanda medidos no mês: [{ c: '13', k, un }]
      var o = {}, l = []; (itens || []).forEach(function (it) { var c = it.k > 0 ? msMemCod(it.d) : ''; if (!c) return; if (!o[c]) l.push(o[c] = { c: c, k: 0, un: it.un, d: it.d }); o[c].k = p15(o[c].k + it.k); }); return l;
    }
    // v446: a linha é de um contrato com quantidade 0 (relatório sem medir): fica fora da memória; o texto dela espera ele voltar a ser medido
    function p14Zero(rd, c, z) { return !!(z && z.ct && ((((rd && rd.p14x) || {})[c]) || []).some(function (y) { return y[0] === z.ct && !y[1]; })); }
    // o produto foi medido este mês num contrato que não estava nele na anterior: a descrição de lá não serve
    function p14Outro(rd, n, c) {
      if (P14_K.indexOf(c) < 0 || !(n > 46)) return false;
      var pA = p14De(n - 1), a = pA.v[c].filter(function (y) { return pA.st === 'fixo' || y[1] > 0; }).map(function (y) { return y[0]; });   // só os medidos
      return ((((rd && rd.p14x) || {})[c]) || []).some(function (y) { return y[1] > 0 && a.indexOf(y[0]) < 0; });
    }
    function msMemExcel(itens, rd, n) {   // só o que foi medido vai para a planilha
      var m = msMemLimpa(rd && rd.mem), o = {}; if (!m) return null;
      msMemDe(itens).forEach(function (x) { var y = m[x.c]; if (!y) return; var li = y.li.filter(function (z) { return (z.e.trim() || z.q != null) && !p14Zero(rd, x.c, z); }); if (y.t.trim() || li.length) { o[x.c] = { t: y.t, li: li }; if (p14Outro(rd, n, x.c)) o[x.c].outro = 1; } });
      return o;
    }
    // v419 (F1): a escolha das OAEs do mês, conferida campo a campo (vem do banco ou de uma cópia guardada no aparelho)
    function msOaeLimpa(oa) {
      if (!oa || typeof oa !== 'object') return null;
      var kk = /^ct-[A-Za-z0-9_\-]{1,40}:[A-Za-z0-9_.\-]{1,60}$/, ii = /^i-\d{4}-\d{2}-\d{2}(?:-\d{1,2})?$/, lin = function (v) { return typeof v === 'number' && v > 0 && v < 100000 && Math.floor(v) === v ? v : null; };
      var st = function (v) { return typeof v === 'string'; }, tx = function (v, n) { return st(v) ? v.slice(0, n) : ''; };   // (Neon, v419) só texto: ["x"] não vira "x"
      var o = { l09: lin(oa.l09), l14: lin(oa.l14), p09: [], p14: [] }, v9 = {}, v14 = {};
      (Array.isArray(oa.p09) ? oa.p09 : []).forEach(function (x) {
        if (x && typeof x === 'object' && st(x.k) && kk.test(x.k) && !v9[x.k] && typeof x.area === 'number' && isFinite(x.area) && x.area > 0 && x.area < 1e6) { v9[x.k] = 1; o.p09.push({ k: x.k, nome: tx(x.nome, 120), area: x.area, de: tx(x.de, 80) }); }
      });
      (Array.isArray(oa.p14) ? oa.p14 : []).forEach(function (x) {
        if (x && typeof x === 'object' && st(x.k) && st(x.id) && kk.test(x.k) && ii.test(x.id) && !v14[x.k + '|' + x.id]) { v14[x.k + '|' + x.id] = 1; o.p14.push({ k: x.k, id: x.id, nome: tx(x.nome, 120), data: st(x.data) && /^\d{4}-\d{2}-\d{2}$/.test(x.data) ? x.data : '', nota: tx(x.nota, 40) }); }
      });
      return o.p09.length || o.p14.length ? o : null;   // (Neon, v419) sem OAE nem inspeção, nada se grava
    }
    // o produto (P09 ou P14A) da linha tem OAEs escolhidas no mês: a quantidade vem delas, não se digita
    function msOaeProdTem(rd, b) {
      var o = rd && rd.oae, d = String((b && b.d) || '').trim();
      return !!(o && ((MS_OAE.p09.test(d) && Array.isArray(o.p09) && o.p09.length) || (MS_OAE.p14.test(d) && Array.isArray(o.p14) && o.p14.length)));
    }
    function msOaeTiraDigitado(e, t, it) {   // tira o número digitado em todas as linhas do produto (as três etapas)
      var n = 0; msOaeLinhas(it, t).forEach(function (b) { if ((e.dados.k || {})[b.l] != null) { delete e.dados.k[b.l]; n++; } if (e.dados.cop) delete e.dados.cop[b.l]; }); return n;
    }
    function msOaeDup(o) {   // o que já entrou numa medição fechada
      var us = msOaeUsadas(); o = msOaeLimpa(o); if (!o) return [];
      return o.p09.filter(function (x) { return us['p09|' + x.k]; }).map(function (x) { return x.nome + ' (P09, na ' + ordinal(us['p09|' + x.k]) + ')'; })
        .concat(o.p14.filter(function (x) { return us['p14|' + x.k + '|' + x.id]; }).map(function (x) { return x.nome + ' de ' + dBr(x.data) + ' (P14A, na ' + ordinal(us['p14|' + x.k + '|' + x.id]) + ')'; }));
    }
    function msOaeSig(o) { o = msOaeLimpa(o); return o ? JSON.stringify([o.l09, o.l14, o.p09.map(function (x) { return x.k + ':' + x.area; }).sort(), o.p14.map(function (x) { return x.k + '|' + x.id; }).sort()]) : ''; }
    // a lista de uma chave: as cópias do aparelho (chave ausente = nenhuma; falha de leitura = só a memória) mais as que só couberam na memória,
    // menos as que esta janela já descartou; cada uma passa por msRecLimpa
    function msRecAparelho(k) {
      if (k.indexOf('sessao:') === 0) return [];
      try { var t = window.localStorage.getItem(k); if (t == null) return []; var l = JSON.parse(t); return Array.isArray(l) ? l : []; } catch (er) { return null; }
    }
    function msRecLista(k) {
      k = k || msRecChave();
      var ap = msRecAparelho(k), mem = msRecMem[k] || [], fora = msRecFora[k] || {}, vistos = {}, out = [];
      (ap || []).concat(mem).map(msRecLimpa).forEach(function (x) { if (x && x.id && !fora[x.id] && !vistos[x.id]) { vistos[x.id] = 1; out.push(x); } });
      return out.sort(function (a, b) { return String(b.em).localeCompare(String(a.em)); }).slice(0, 5);
    }
    // (Astra, 3ª) cada mudança relê o aparelho dentro de uma trava entre abas (Web Locks, quando o navegador tem) e grava só a lista relida
    // mais a mudança; se a leitura falhar, nada se grava por cima (a cópia nova fica pendente na memória e entra na próxima vez)
    function msRecTrava(fn) {
      try { if (navigator.locks && navigator.locks.request) { navigator.locks.request('via230-msRec', function () { fn(); }).catch(function () { fn(); }); return; } } catch (er) { /* sem trava */ }
      fn();
    }
    function msRecMostra() {   // redesenha para o aviso aparecer, sem atropelar digitação nem mudança pendente
      var at = document.activeElement, digitando = at && f && f.contains(at) && /^(INPUT|TEXTAREA|SELECT)$/.test(at.tagName);
      if (f && f.isConnected && pg === 'medsup' && !msSujo && !digitando) desenha('manter');
    }
    function msRecMuda(k, muda) {
      msRecTrava(function () {
        var pend = msRecMem[k] || [], ap = msRecAparelho(k);
        if (ap === null || k.indexOf('sessao:') === 0) { msRecMem[k] = muda(pend.map(msRecLimpa)).map(msRecLimpa).filter(function (x) { return x && x.id; }); msRecSoMem[k] = true; msRecMostra(); return; }
        var fora = msRecFora[k] || {}, vistos = {}, l = [];
        muda(ap.concat(pend).map(msRecLimpa)).forEach(function (x) { x = msRecLimpa(x); if (x && x.id && !fora[x.id] && !vistos[x.id]) { vistos[x.id] = 1; l.push(x); } });   // (Astra, 6ª) só cópias conferidas
        l = l.sort(function (a, b) { return String(b.em).localeCompare(String(a.em)); }).slice(0, 5);   // (Astra, 4ª) as mais novas ficam
        try { if (l.length) window.localStorage.setItem(k, JSON.stringify(l)); else window.localStorage.removeItem(k); msRecMem[k] = []; msRecSoMem[k] = false; }
        catch (er) { msRecMem[k] = muda(pend.map(msRecLimpa)).map(msRecLimpa).filter(function (x) { return x && x.id; }); msRecSoMem[k] = true; }
        msRecMostra();   // (Astra, 4ª) o aviso aparece no próximo desenho se houver digitação
      });
    }
    function msRecPoe(k, x) { msRecMuda(k, function (l) { return [x].concat(l.filter(function (y) { return y && y.id !== x.id; })); }); }
    function msRecTira(id) { var k = msRecChave(); (msRecFora[k] = msRecFora[k] || {})[id] = 1; msRecMuda(k, function (l) { return l.filter(function (y) { return y && y.id !== id; }); }); }
    function msRecDif(a, b) {   // o que difere: quantidades (digitadas e de regra mudadas à mão), conferências e medições de construtora (por contrato e número)
      var un = function (x, y) { return Object.keys(x || {}).concat(Object.keys(y || {})).filter(function (v, i, l) { return l.indexOf(v) === i; }); };
      var q = 0; un(a.k, b.k).forEach(function (l) { if (String((a.k || {})[l] == null ? '' : a.k[l]) !== String((b.k || {})[l] == null ? '' : b.k[l])) q++; });
      un(a.kr, b.kr).forEach(function (l) { if ((a.kr || {})[l] !== (b.kr || {})[l]) q++; });
      if (msOaeSig(a.oae) !== msOaeSig(b.oae)) q++;   // v419 (F1)
      if (p14Sig(a.p14x) !== p14Sig(b.p14x)) q++;   // v446
      var ma = msMemLimpa(a.mem) || {}, mb = msMemLimpa(b.mem) || {}; un(ma, mb).forEach(function (c) { if (JSON.stringify(ma[c] || null) !== JSON.stringify(mb[c] || null)) q++; });   // v442
      un(a.lev, b.lev).forEach(function (l) { if (JSON.stringify((a.lev || {})[l] || null) !== JSON.stringify((b.lev || {})[l] || null)) q++; });   // v437
      var cf = 0; un(a.cop, b.cop).forEach(function (l) { if (!!(a.cop || {})[l] !== !!(b.cop || {})[l]) cf++; });
      var pares = function (d) { var o = {}; Object.keys(d.sel || {}).forEach(function (c) { (d.sel[c] || []).forEach(function (n) { o[c + ':' + n] = 'banco'; }); }); (d.mao || []).forEach(function (x) { o[x.c + ':' + x.n] = o[x.c + ':' + x.n] || 'mao'; }); return o; };
      var pa = pares(a), pb = pares(b), m = 0;
      un(pa, pb).forEach(function (x) { if (pa[x] !== pb[x]) m++; });
      return { q: q, cf: cf, m: m };
    }
    function msRecHora(em) { var h = new Date(em); return isNaN(h) ? '' : String(h.getDate()).padStart(2, '0') + '/' + String(h.getMonth() + 1).padStart(2, '0') + ' às ' + String(h.getHours()).padStart(2, '0') + 'h' + String(h.getMinutes()).padStart(2, '0'); }
    function msRecAviso(e) {
      if (!api.pode()) return '';
      var k = msRecChave(), l = msRecLista(k); if (!l.length) return '';
      var onde = msRecSoMem[k] ? 'só nesta janela (o aparelho não deixou guardar: não recarregue a página antes de decidir)' : 'neste aparelho';
      var rb = msRasc(), bd = rb && rb.dados ? { k: rb.dados.k || {}, kr: rb.dados.kr || {}, cop: rb.dados.cop || {}, sel: rb.dados.sel || {}, mao: rb.dados.mao || [], oae: rb.dados.oae || null, mem: rb.dados.mem || null, p14x: rb.dados.p14x || null, lev: rb.dados.lev || {}, ini: String(rb.ini || '').slice(0, 10), fim: String(rb.fim || '').slice(0, 10) } : null;
      return l.map(function (rc) {
        var quando = msRecHora(rc.em), bD = '<button type="button" class="btn small" data-s="ms-rec-desc" data-id="' + esc(rc.id) + '">Descartar a minha</button>';
        if (msVai) return '<div class="sup-ms-rec" role="status"><p><b>A sua edição da ' + esc(ordinal(rc.n)) + ' ficou guardada ' + esc(onde) + '.</b> Lendo a versão do banco…</p></div>';
        if (msErr) return '<div class="sup-ms-rec" role="alert"><p><b>A sua edição da ' + esc(ordinal(rc.n)) + ' ficou guardada ' + esc(onde) + ',</b> mas não deu para ler a versão do banco.</p><div class="sup-ms-rec-b"><button type="button" class="btn small" data-s="ms-reler">Tentar de novo</button>' + bD + '</div></div>';
        if (!e || e.n !== rc.n || e.novo) {
          return '<div class="sup-ms-rec" role="alert"><p><b>Você tinha uma edição da ' + esc(ordinal(rc.n)) + ' que não foi gravada</b>' + (quando ? ' (' + esc(quando) + ')' : '') + ': outra pessoa gravou antes, e a ' + esc(ordinal(rc.n)) + ' não está mais em rascunho. Ela ficou guardada ' + esc(onde) + ', mas não volta ao banco por aqui.</p><div class="sup-ms-rec-b">' + bD + '</div></div>';
        }
        var base = bd || e.dados, d = msRecDif(rc.dados, base), dif = [];   // (Astra, 2ª) contra o rascunho do banco, não contra a tela
        if (d.q) dif.push(d.q + (d.q === 1 ? ' quantidade' : ' quantidades'));
        if (d.cf) dif.push(d.cf + (d.cf === 1 ? ' marca de conferência' : ' marcas de conferência'));
        if (d.m) dif.push(d.m + (d.m === 1 ? ' medição de construtora' : ' medições de construtora'));
        var bi = bd ? bd.ini : e.ini, bf = bd ? bd.fim : e.fim;
        if ((rc.ini && rc.ini !== bi) || (rc.fim && rc.fim !== bf)) dif.push('o período');
        return '<div class="sup-ms-rec" role="alert"><p><b>Outra pessoa gravou a ' + esc(ordinal(rc.n)) + ' enquanto você editava.</b> A tela mostra a versão que está no banco. A sua edição' + (quando ? ' (' + esc(quando) + ')' : '') + ' ficou guardada ' + esc(onde) +
          (dif.length ? ' e difere da versão do banco em ' + esc(dif.join(', ')) : ' e é igual à versão do banco') + '.' + (msSujo ? ' A tela também tem mudanças suas ainda não salvas.' : '') + '</p>' +
          '<div class="sup-ms-rec-b"><button type="button" class="btn small primary" data-s="ms-rec-usar" data-id="' + esc(rc.id) + '">Usar a minha edição</button>' + bD + '</div>' +
          '<p class="sup-nota">Usar a minha: a sua edição volta para a tela, por cima da versão do banco, e só vale depois de Salvar rascunho.</p></div>';
      }).join('');
    }
    function msCarrega(forca) {
      if (!api.medSupLer || (msD && !forca) || msVai || (msErr && !forca)) return;   // (Astra, 2ª) depois de uma falha, só com Tentar de novo
      msVai = true;
      api.medSupLer().then(function (r) {
        msD = r || { meds: [], uso: [], constr: [] }; msErr = '';
        // o rascunho da tela saiu do banco (fechado, descartado) ou outra pessoa trocou: sem mudança na tela, relê
        var rr = msRasc();
        if (msR && !msR.novo && !msSujo && (!rr || rr.n !== msR.n || rr.versao !== msR.versao)) msR = null;
      }, function (e) { msErr = 'Não deu para ler a medição agora (' + (e && e.message ? e.message : 'sem conexão') + ').'; })
        .then(function () {
          msVai = false;
          // v343 (Neon): o mês e a DIP escolhidos antes da leitura seguem a medição lida, se ninguém os mudou
          if (msD && !msErr) {   // v345 (Sol): com a leitura falhando, nada de recalcular (voltava a pedir a leitura sem parar)
            if (mesAuto && !mesR && !sujo) { var mp = mesPadrao(); if (mp !== mesSel) mesSel = mp; }
            if (dipAuto) dipCfg = null;
          }
          if (pg && (pg === 'medsup' || (!sujo && !eqR && !mesR && !msSujo))) desenha('manter');
        });
    }
    // o mês de trabalho: o da medição em andamento, ou o seguinte à última fechada
    function mesPadrao() { var a = artRef(); return a && a.ref ? String(a.ref).slice(0, 7) + '-01' : cfgPadrao().ini.slice(0, 7) + '-01'; }   // v389 (Neon): o mês da medição de trabalho
    function msUlt() { var l = ((msD && msD.meds) || []).filter(function (m) { return m.estado === 'fechada'; }); return l.length ? l[l.length - 1] : null; }
    // v389 (Neon): entregue = marcada no banco ou com o protocolo registrado (e já confirmado) no Pacote; uma regra só para todas as páginas
    function msEntregue(u) { if (!u) return false; if (u.entregue_em) return true; var p = pacEntregue(u.n); return !!(p && !p.gravando); }
    function trabN() { var a = artRef(); return a ? a.n : null; }   // o número da medição de trabalho (Pacote, DIPs)
    function msFechadas() { return ((msD && msD.meds) || []).filter(function (m) { return m.estado === 'fechada'; }).length; }
    function podeReabrir() { return api.reabre ? api.reabre() : api.admin(); }   // v342: a mesma regra do banco (nível 3: Administrador e engenheiro)
    function msRasc() { return ((msD && msD.meds) || []).filter(function (m) { return m.estado === 'rascunho'; })[0] || null; }
    function msProx(u) {
      var y = Number(u.ref.slice(0, 4)), m = Number(u.ref.slice(5, 7)) + 1;
      if (m > 12) { m = 1; y++; }
      var mm = String(m).padStart(2, '0'), fim = new Date(y, m, 0).getDate();
      return { n: u.n + 1, ref: y + '-' + mm, ini: y + '-' + mm + '-01', fim: y + '-' + mm + '-' + String(fim).padStart(2, '0') };
    }
    function refNome(ref) { return ref ? MESES[Number(ref.slice(5, 7)) - 1] + '/' + ref.slice(0, 4) : ''; }
    function msUsada(c, n) { return ((msD && msD.uso) || []).filter(function (u) { return u.c === c && u.n === n; })[0] || null; }
    // as medições das construtoras que ainda podem entrar: depois da que a anterior citou e não usadas por nenhuma nossa
    function msDisp(base, ref) {
      var cit = (base && base.dados && base.dados.citadas) || {}, por = {};
      ((msD && msD.constr) || []).forEach(function (m) {
        // sem número na memória da anterior (os 14): o que é até a competência dela já foi coberto
        if (cit[m.c] == null ? m.ref && base.ref && m.ref <= base.ref : m.n <= cit[m.c]) return;
        if (msUsada(m.c, m.n)) return;
        (por[m.c] = por[m.c] || []).push({ n: m.n, ref: m.ref || '', total: m.total, depois: !!(m.ref && ref && m.ref > ref) });
      });
      return por;
    }
    function msRegra(it) { for (var i = 0; i < MS_REGRA.length; i++) if (it.d.indexOf(MS_REGRA[i][0]) === 0) return MS_REGRA[i]; return null; }
    // a conta do Boletim (a mesma da planilha): anterior = acumulado da medição fechada; mês = regra ou à mão; acumulado = anterior + mês
    function msConta(base, rd) {
      var sel = rd.sel || {}, cit = JSON.parse(JSON.stringify((base.dados && base.dados.citadas) || {})), av = [];
      Object.keys(sel).forEach(function (c) { if (sel[c].length) cit[c] = Math.max.apply(null, sel[c].concat([cit[c] || 0])); });
      (rd.mao || []).forEach(function (x) { cit[x.c] = Math.max(cit[x.c] || 0, x.n); });
      var itens = (base.dados.itens || []).map(function (b) {
        var kr = (rd.kr || {})[b.l], rg = msRegra(b), ko = rg ? null : msOaeK(base.dados.itens, rd, b.l);   // v419 (F1): o item das OAEs do mês
        var k = rg ? (kr != null ? kr : rg[1](sel, rd)) : ko != null ? ko : msOaeProdTem(rd, b) ? 0 : Number((rd.k || {})[b.l]) || 0, lv = valorItem(b, k);   // (Neon, v419) sem somar o digitado
        var it = { l: b.l, it: b.it, d: b.d, g: b.g, un: b.un, qc: b.qc, p: b.p, tr: b.tr, ia: b.m, ja: b.n, k: k, lv: lv, m: p15(b.m + k), n: p15(b.n + lv) };
        if (ko != null) it.oae = 1; else if (!rg && k) it.mao = 1;
        if (rg && kr != null) { var krg = rg[1](sel, rd); if (Math.abs(kr - krg) > 1e-9) { it.kr = 1; it.kRegra = krg; } }
        if (!rg && (rd.cop || {})[b.l]) it.cop = 1;
        if (ko != null && !(b.qc > 0)) av.push(String(b.d || '').split(' - ')[0].trim() + ': o item escolhido para as OAEs do mês não tem quantidade contratada; escolha o da 2ª adequação');   // (Neon, v419)
        if (b.qc > 0 && it.m > b.qc + 1e-9) { var pc9 = (/PRODUTO\s*\d+(?:[-_.]?[A-Z])?(?![A-ZÀ-Ú])/i.exec(String(b.d || '')) || [''])[0].trim();   // v389 (K2): qual produto e quanto passa
          av.push((b.it ? 'Item ' + b.it + ' · ' : '') + (pc9 || String(b.d || '').slice(0, 60)) + (b.un ? ' (' + b.un + ')' : '') + ': o acumulado (' + qtd(it.m) + ') passa da quantidade do contrato (' + qtd(b.qc) + ') em ' + qtd(p15(it.m - b.qc))); }
        return it;
      });
      var total = r2(itens.reduce(function (a, x) { return a + x.lv; }, 0)), acum = r2(itens.reduce(function (a, x) { return a + x.n; }, 0));
      return { itens: itens, citadas: cit, total: total, acum: acum, extenso: extenso(total), avisos: av };
    }
    function msNovoRasc(u) {
      var p = msProx(u), d = { k: {}, kr: {}, cop: {}, sel: {}, mao: [] }, disp = msDisp(u, p.ref);
      // v419 (F1): P09 e P14A não se copiam (são as OAEs e as inspeções de cada mês, escolhidas de novo)
      // v446: nem o P14C, o P14D e o P14E (dependem do contrato escolhido no mês)
      (u.dados.itens || []).forEach(function (b) { if (!msRegra(b) && b.k && P14_K.indexOf(msMemCod(b.d)) < 0 && !MS_OAE.p09.test(String(b.d || '').trim()) && !MS_OAE.p14.test(String(b.d || '').trim())) { d.k[b.l] = b.k; d.cop[b.l] = true; } });
      Object.keys(disp).forEach(function (c) { var l = disp[c].filter(function (x) { return !x.depois; }).map(function (x) { return x.n; }); if (l.length) d.sel[c] = l; });
      return { n: p.n, ref: p.ref, ini: p.ini, fim: p.fim, versao: 0, dados: d, novo: true };
    }
    function msUneMao(d) { d.mao = (d.mao || []).filter(function (x, i, l) { return ((d.sel || {})[x.c] || []).indexOf(x.n) < 0 && l.findIndex(function (y) { return y.c === x.c && y.n === x.n; }) === i; }); return d; }   // v389 (N12)
    function msEdita() {
      if (msR) return msR;
      var r = msRasc();
      if (r) msR = { n: r.n, ref: r.ref, ini: String(r.ini || '').slice(0, 10), fim: String(r.fim || '').slice(0, 10), versao: r.versao,
        dados: msUneMao(JSON.parse(JSON.stringify({ k: r.dados.k || {}, kr: r.dados.kr || {}, cop: r.dados.cop || {}, sel: r.dados.sel || {}, mao: r.dados.mao || [], lev: r.dados.lev || {}, oae: msOaeLimpa(r.dados.oae), mem: msMemLimpa(r.dados.mem), p14x: p14Limpa(r.dados.p14x) }))), motivo: r.motivo };   // v419: e as OAEs do mês
      return msR;
    }
    function ctCurto(cid) { var c = ct(cid); return c ? (api.ctNumero(c) || api.ctNome(c)) : cid.replace(/^ct-/, 'CT '); }
    function msPg() {
      msCarrega();
      var cab = tit('Nossa medição', 'A medição da supervisora (CT 393): o Boletim do mês, com o executado anterior vindo da medição fechada e cada medição de construtora entrando uma vez só (a que chegar depois de fechar vai para a próxima).');
      if (msErr) return cab + '<p class="sup-nota sup-falta">' + esc(msErr) + '</p>' + (msRecAviso(null) || '<p><button type="button" class="btn small" data-s="ms-reler">Tentar de novo</button></p>');   // v383
      if (!msD) return cab + '<p class="sup-nota">Lendo…</p>' + msRecAviso(null);
      var u = msUlt(), r = msRasc(), pode = api.pode();
      if (!u) return cab + '<p class="sup-nota">Ainda não há nenhuma medição nossa no banco (a carga da 46ª). Sem ela o site não sabe o executado anterior.</p>';
      // (Sol, 16ª rodada) uma fechada escolhida no seletor (que não é a de trabalho) abre só para consulta, com o Excel dela
      var rfS = relRef(), mSel = rfS && (msD.meds || []).filter(function (m) { return m.n === rfS.n && m.estado === 'fechada'; })[0], emCurso = r || msR;
      if (mSel && (emCurso || mSel.n !== u.n)) {
        return cab + '<p class="sup-nota">Mostrando a <b>' + ordinal(mSel.n) + '</b> (' + esc(refNome(mSel.ref)) + '), escolhida no seletor Medição: fechada' +
          (mSel.fechada_por ? ' por ' + esc(mSel.fechada_por) + (mSel.fechada_em ? ' em ' + esc(dBr(String(mSel.fechada_em))) : '') : '') + ' · ' + dinheiro(mSel.dados.total) + ' no mês · acumulado ' + dinheiro(mSel.dados.acum) + '.' +
          (emCurso ? ' A ' + ordinal(emCurso.n) + ', em montagem, abre escolhendo a ' + ordinal(emCurso.n) + ' no seletor Medição.' : '') + '</p>' +
          msExcelSec(mSel.n, true) + msResumoItens(mSel.dados.itens, mSel.n) + p14Resumo(mSel.dados, mSel.n) + msOaeResumo(mSel.dados, mSel.n);
      }
      var hist = '<p class="sup-nota">Última fechada: <b>' + ordinal(u.n) + '</b> (' + esc(refNome(u.ref)) + ') · ' + dinheiro(u.dados.total) + ' no mês · acumulado ' + dinheiro(u.dados.acum) +
        (u.fechada_por ? ' · fechada por ' + esc(u.fechada_por) + (u.fechada_em ? ' em ' + esc(dBr(String(u.fechada_em))) : '') : '') + '.</p>';
      if (!r && !msR) {
        var p = msProx(u);
        return cab + hist + msRecAviso(null) + (pode ? '<div class="sup-ms-novo"><button type="button" class="btn primary" data-s="ms-novo">Começar a ' + ordinal(p.n) + ' (' + esc(refNome(p.ref)) + ')</button>' +
          (podeReabrir() && msFechadas() > 1 ? '<button type="button" class="btn" data-s="ms-reabrir">Reabrir a ' + ordinal(u.n) + '</button>' : '') + '</div>' +
          (podeReabrir() && msFechadas() === 1 ? '<p class="sup-nota">A ' + ordinal(u.n) + ' é a base carregada da planilha oficial; não se reabre pelo site.</p>' : '') +
          '<p class="sup-nota">O site copia da ' + ordinal(u.n) + ' as quantidades que são decisão do mês (para você conferir; os contratos dos Produtos 14 e as OAEs se escolhem de novo), calcula as de regra fixa e lista as medições das construtoras que ainda não entraram.</p>' : '<p class="sup-nota">Nenhuma medição em andamento.</p>') +
          msExcelSec(u.n, true) + msResumoItens(u.dados.itens, u.n) + p14Resumo(u.dados, u.n) + msOaeResumo(u.dados, u.n);
      }
      var e = msEdita(), c = msConta(u, e.dados), disp = msDisp(u, e.ref);
      return cab + hist + msRecAviso(e) + (e.motivo ? '<p class="sup-nota sup-falta">Reaberta: ' + esc(e.motivo) + '</p>' : '') +
        '<section class="sup-mes-sec"><div class="sup-mes-sh"><h4>' + ordinal(e.n) + ' medição · ' + esc(refNome(e.ref)) + '</h4><span class="sup-sel' + (e.novo ? ' lar">ainda não salva' : '">rascunho') + '</span></div>' +
          (pode ? '<div class="sup-ms-per"><label>Período <input type="date" data-msp="ini" value="' + esc(e.ini) + '"></label><label>a <input type="date" data-msp="fim" value="' + esc(e.fim) + '"></label></div>'
            : '<p class="sup-nota">Período: ' + esc(dBr(e.ini)) + ' a ' + esc(dBr(e.fim)) + '.</p>') + '</section>' +
        msFila(u, e, disp, pode) + p14Sec(u, e, c, pode) + msOaeSec(u, e, c, pode) + msBoletim(u, e, c, pode) + msMemSec(u, e, c, pode) +
        '<section class="sup-mes-sec sup-ms-tot"><div class="sup-ms-num"><span>Valor desta medição</span><strong>' + dinheiro(c.total) + '</strong><small>' + esc(c.extenso) + '</small></div>' +
          '<div class="sup-ms-num"><span>Acumulado</span><strong>' + dinheiro(c.acum) + '</strong><small>' + ordinal(u.n) + ': ' + dinheiro(u.dados.acum) + '</small></div></section>' +
        (c.avisos.length ? '<ul class="sup-ms-av">' + c.avisos.map(function (a) { return '<li>' + esc(a) + '</li>'; }).join('') + '</ul>' : '') +
        msExcelSec(e.n, false) +
        (pode ? '<div class="sup-pe"><span class="sup-st">' + (msGrav ? 'Gravando…' : msSujo ? 'Mudanças não salvas' : '') + '</span>' +
          (!e.novo && !e.motivo ? '<button type="button" class="btn" data-s="ms-descartar">Descartar</button>' : '') +
          '<button type="button" class="btn" data-s="ms-salvar"' + (msGrav ? ' disabled' : '') + '>Salvar rascunho</button>' +
          '<button type="button" class="btn primary" data-s="ms-fechar"' + (msGrav ? ' disabled' : '') + '>Fechar a ' + ordinal(e.n) + '</button></div>' : '');
    }
    function msFila(u, e, disp, pode) {
      var cit = (u.dados && u.dados.citadas) || {}, cs = {};
      Object.keys(cit).forEach(function (k) { cs[k] = 1; }); Object.keys(disp).forEach(function (k) { cs[k] = 1; }); (e.dados.mao || []).forEach(function (x) { cs[x.c] = 1; });
      var ord = lista().map(function (c) { return c.id; }).filter(function (id) { return cs[id]; }).concat(Object.keys(cs).filter(function (id) { return !ct(id); }).sort());
      var lin = ord.map(function (cid) {
        var l = disp[cid] || [], sel = e.dados.sel[cid] || [], mao = (e.dados.mao || []).filter(function (x) { return x.c === cid; });
        var ent = sel.concat(mao.map(function (x) { return x.n; })), c0 = ct(cid);
        var chips = l.map(function (m) {
          var on = sel.indexOf(m.n) >= 0;
          return '<label class="sup-ms-chip' + (on ? ' on' : '') + (m.depois ? ' dep' : '') + '"><input type="checkbox" data-mss="' + esc(cid) + '|' + m.n + '"' + (on ? ' checked' : '') + (pode ? '' : ' disabled') + '>' +
            ordinal(m.n) + ' · ' + esc(refNome(m.ref)) + (m.depois ? ' (depois do mês)' : '') + '</label>';
        }).join('') + mao.map(function (x) { return '<span class="sup-ms-chip on mao">' + ordinal(x.n) + ' · à mão' + (pode ? ' <button type="button" class="sup-x" data-s="ms-mao-del" data-c="' + esc(cid) + '" data-n="' + x.n + '" aria-label="Tirar">×</button>' : '') + '</span>'; }).join('');
        var vai = ent.length ? 'cita a <b>' + ordinal(Math.max.apply(null, ent)) + '</b>' : '<span class="sup-cinza">sem medição nova: fica a ' + (cit[cid] ? ordinal(cit[cid]) : '—') + '</span>';
        return '<tr><td><span class="sup-ct"><i style="background:' + (c0 ? api.ctCor(c0) : '#9aa5b1') + '"></i><b>' + esc(ctCurto(cid)) + '</b></span></td><td class="n">' + (cit[cid] ? ordinal(cit[cid]) : '—') + '</td>' +
          '<td>' + (chips || '<span class="sup-cinza">nenhuma no banco</span>') + '</td><td>' + vai + '</td></tr>';
      }).join('');
      var opts = lista().map(function (c) { return '<option value="' + esc(c.id) + '">' + esc(api.ctNumero(c) || api.ctNome(c)) + '</option>'; }).join('');
      return '<section class="sup-mes-sec"><div class="sup-mes-sh"><h4>Medições das construtoras</h4></div>' +
        '<p class="sup-nota">As que estão no banco e ainda não entraram em nenhuma medição nossa. Marcadas, entram nesta; o número vai para as memórias. A que não estiver no banco você junta à mão.</p>' +
        '<div class="sup-tab"><table><thead><tr><th>Contrato</th><th class="n">Na ' + ordinal(u.n) + '</th><th>Disponíveis</th><th>Nesta</th></tr></thead><tbody>' + lin + '</tbody></table></div>' +
        (pode ? '<div class="sup-ms-mao"><span>Juntar à mão:</span><select data-msm="c">' + opts + '</select><input data-msm="n" inputmode="numeric" placeholder="nº" aria-label="Número da medição"><button type="button" class="btn" data-s="ms-mao-add">Juntar</button></div>' : '') + '</section>';
    }
    // v419 (F1): "OAEs do mês · P09 e P14A" (prancha T04: o cartão com a regra e "Escolher OAEs"; a escolha abre aqui embaixo)
    var msOaeAb = false, msOaeCand = null, msOaeVai = false, msOaeErr = '', msOaeLe = {}, msOaeDuas = {};
    function msOaeCarrega(forca) {
      if (msOaeVai || (msOaeCand && !forca) || (msOaeErr && !forca)) return;
      msOaeVai = true; msOaeErr = ''; var ab0 = msAbre;
      comOaes().then(function (SO) { return SO.candidatos(oaCtx()); }).then(function (r) { if (ab0 === msAbre) { msOaeCand = r; msOaeDuas = {}; } }, function (er) { if (ab0 === msAbre) msOaeErr = erroTxt(er); })
        .then(function () { if (ab0 !== msAbre) return; msOaeVai = false; if (msVivo()) desenha('manter'); });
    }
    function m2(v) { return Number(v).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 4 }); }
    function kmTxt(v) { return Number(v).toLocaleString('pt-BR', { minimumFractionDigits: 1, maximumFractionDigits: 2 }); }
    // ---- v446: os contratos do mês dos Produtos 14C, 14D e 14E. Cada contrato escolhido vira um relatório; a quantidade do Boletim é a soma deles
    function p14Lin(u, k) { return ((u.dados && u.dados.itens) || []).filter(function (b) { return msMemCod(b.d) === k; }); }
    function p14Saldo(b) { return p15((b.qc || 0) - (b.m || 0)); }
    function p14Item(u, e, k) {   // o item do Boletim que recebe a quantidade: o escolhido; senão o primeiro com saldo
      var ls = p14Lin(u, k), l = ((e.dados.p14x || {}).l || {})[k]; if (l != null && ls.some(function (b) { return b.l === l; })) return l;
      var c = ls.filter(function (b) { return b.qc > 0 && p14Saldo(b) > 1e-9; })[0] || ls.filter(function (b) { return b.qc > 0; })[0] || ls[0]; return c ? c.l : null;
    }
    function p14Soma(e, k) { return p15((((e.dados.p14x || {})[k]) || []).reduce(function (a, y) { return a + y[1]; }, 0)); }
    function p14Km(c) { return c && c.kmIni != null && c.kmFim != null ? 'km ' + kmTxt(c.kmIni) + ' a ' + kmTxt(c.kmFim) : ''; }
    function p14Rot(cid) { var c = ctX(cid); return 'CT ' + (c ? numCt(c) : cid.replace('ct-', '')); }
    function p14Qtd(u, e) {
      e.dados.k = e.dados.k || {}; e.dados.cop = e.dados.cop || {};
      P14_K.forEach(function (k) {
        var q = p14Soma(e, k), l = p14Item(u, e, k);
        p14Lin(u, k).forEach(function (b) { delete e.dados.k[b.l]; delete e.dados.cop[b.l]; });
        if (q && l != null) e.dados.k[l] = q;
      });
    }
    function p14Mem(e, k) {   // a linha do contrato na memória de cálculo; o que a pessoa escreveu (descrição e outras linhas) fica
      var v = e.dados.p14x[k], x = msMemObj(e, k), z;
      x.li = x.li.filter(function (y) { return !y.ct || v.some(function (w) { return w[0] === y.ct; }); });
      v.forEach(function (w) {
        z = x.li.filter(function (y) { return y.ct === w[0]; })[0];
        if (z) z.q = w[1]; else { var km4 = p14Km(ctX(w[0])); x.li.push({ e: p14Rot(w[0]) + (km4 ? ' - ' + km4 : ''), q: w[1], ct: w[0] }); }
      });
      if (!x.li.length && !String(x.t || '').trim()) delete e.dados.mem[k];
    }
    // a escolha mudou: nova = a de agora; ks = os produtos mexidos
    function p14Muda(e, nova, ks) {
      var u = msUlt(); if (!u || !e || e.n <= 46) return;
      var antes = p14Limpa(e.dados.p14x), sai = antes ? [] : P14_K.filter(function (k) { return p14Lin(u, k).some(function (b) { return e.dados.k[b.l]; }); });
      e.dados.p14x = nova; p14Qtd(u, e); ks.forEach(function (k) { p14Mem(e, k); });
      msSujo = true;
      if (sai.length) api.toast('As quantidades copiadas da ' + ordinal(u.n) + ' em ' + sai.map(function (k) { return 'P' + k; }).join(', ') + ' saíram: agora vale a escolha do mês.', 6000);
    }
    function p14Copia(e) { var v = p14Limpa(e.dados.p14x) || {}, o = {}; P14_K.forEach(function (k) { o[k] = (v[k] || []).map(function (y) { return y.slice(); }); }); if (v.l) o.l = JSON.parse(JSON.stringify(v.l)); return o; }
    function p14Campo(t, e) {
      var nv = p14Copia(e), k, u = msUlt();
      if (t.hasAttribute('data-p14c')) {
        k = t.getAttribute('data-p14c'); var cid = t.value; if (!cid || !nv[k] || P14_CAND.indexOf(cid) < 0) return;
        if (P14_K.some(function (z) { return nv[z].some(function (y) { return y[0] === cid; }); })) return;
        nv[k].push([cid, 1]); delete nv.ok;
      } else if (t.hasAttribute('data-p14q')) {
        var pq = t.getAttribute('data-p14q').split('|'), y4 = (nv[k = pq[0]] || []).filter(function (y) { return y[0] === pq[1]; })[0], q4 = kmN(t.value); if (!y4) return;
        if (q4 == null || !isFinite(q4) || q4 < 0 || q4 >= 1000) { t.value = qtd(y4[1]); api.toast('Quantidade inválida: use número com vírgula (ex.: 0,5). Com 0, o relatório sai sem ser medido.', 5000); return; }
        y4[1] = p15(q4);
      } else {
        k = t.getAttribute('data-p14l'); var l4 = Number(t.value); if (!nv[k] || !u || !p14Lin(u, k).some(function (b) { return b.l === l4; })) return;
        nv.l = nv.l || {}; nv.l[k] = l4;
      }
      p14Muda(e, nv, [k]);
    }
    function p14Sec(u, e, c, pode) {
      if (e.n <= 46) return '';
      var v = p14Limpa(e.dados.p14x), x = v || p14Copia(e), nr = P14_K.reduce(function (a, k) { return a + x[k].length; }, 0), us = {}, trav = msGrav ? ' data-trav-grav disabled' : '';
      P14_K.forEach(function (k) { x[k].forEach(function (y) { us[y[0]] = 1; }); });
      var cop = v ? [] : P14_K.map(function (k) { var q = p15(p14Lin(u, k).reduce(function (a, b) { return a + (Number(e.dados.k[b.l]) || 0); }, 0)); return q ? 'P' + k + ' ' + qtd(q) : ''; }).filter(Boolean);
      var chip = nr ? '<span class="sup-sel ok">' + nr + (nr === 1 ? ' relatório' : ' relatórios') + '</span>' : v ? '<span class="sup-sel az">nenhum neste mês</span>' : '<span class="sup-sel lar">decidir</span>';
      var card = function (k) {
        var ls = p14Lin(u, k), nome = k === '14E' ? 'Pontos críticos e emergência' : P14_TIT[k], cab = '<b>P' + k + ' · ' + nome + '</b>';
        if (!ls.length) return '<div>' + cab + '<small class="sup-falta">O Boletim da ' + ordinal(u.n) + ' não tem este item.</small></div>';
        var l = p14Item(u, e, k), b = ls.filter(function (y) { return y.l === l; })[0], it = c.itens.filter(function (y) { return y.l === l; })[0], q = p14Soma(e, k), resta = Math.max(0, p14Saldo(b)), livre = ls.filter(function (y) { return p14Saldo(y) > 1e-9; });
        var et = function (y) { var t = String(y.d).split(' - ')[0].replace(/^PRODUTO\s*\d+\s*-?\s*[A-Z]?\s*-?\s*/i, '').trim(); return t || 'contrato original'; };
        var ops = P14_CAND.filter(function (id) { var ci = ctX(id); return ci && !us[id] && !ctSaiu(ci, e.ref.slice(0, 7) + '-01'); }).map(function (id) { var km4 = p14Km(ctX(id)); return '<option value="' + id + '">' + esc(p14Rot(id) + (km4 ? ' · ' + km4 : '')) + '</option>'; }).join('');
        return '<div>' + cab +
          (x[k].length ? '<span class="sup-p14-v">' + qtd(q) + ' un. · ' + dinheiro(it ? it.lv : 0) + '</span>' : '<span class="sup-p14-v sup-cinza">' + (v ? 'nenhum contrato: fica fora da ' + ordinal(e.n) : 'nenhum contrato escolhido') + '</span>') +
          x[k].map(function (y) {
            var ci = ctX(y[0]), det = [ci ? String(ci.executora || '').split(' (')[0] : '', p14Km(ci)].filter(Boolean).join(' · ');
            return '<div class="sup-p14-l"><i style="background:' + ctCorDe(y[0]) + '"></i><span><b>' + esc(p14Rot(y[0])) + '</b><small>' + esc(det) + '</small></span>' +
              (pode ? '<label>Qtd. <input data-p14q="' + k + '|' + y[0] + '" inputmode="decimal" value="' + esc(qtd(y[1])) + '" aria-label="Quantidade do ' + esc(p14Rot(y[0])) + ' no P' + k + '"' + trav + '></label><button type="button" class="sup-x" data-s="ms-p14-tira" data-k="' + k + '" data-v="' + y[0] + '" aria-label="Tirar o ' + esc(p14Rot(y[0])) + ' do P' + k + '"' + trav + '>×</button>'
                : '<b>' + qtd(y[1]) + ' un.</b>') + '</div>';
          }).join('') +
          (pode && livre.length && ops ? '<select class="sup-p14-add" data-p14c="' + k + '" aria-label="Juntar contrato no P' + k + '"' + trav + '><option value="">+ Juntar contrato…</option>' + ops + '</select>' : '') +
          (pode && x[k].length && (livre.length > 1 || (livre.length && p14Saldo(b) <= 1e-9)) ? '<label class="sup-ms-oae-it">Entra no item <select data-p14l="' + k + '"' + trav + '>' + ls.filter(function (y) { return y.qc > 0; }).map(function (y) { return '<option value="' + y.l + '"' + (y.l === l ? ' selected' : '') + '>' + esc(et(y) + ' · saldo ' + qtd(Math.max(0, p14Saldo(y)))) + '</option>'; }).join('') + '</select></label>' : '') +
          (q > resta + 1e-9 ? '<small class="sup-falta">Passa do saldo: restam ' + qtd(resta) + ' un.</small>' : '') +
          (livre.length || !(b.qc > 0) ? '<small class="sup-cinza">' + esc(et(b) === 'contrato original' ? '' : et(b) + ' · ') + 'contratado ' + qtd(b.qc || 0) + ' un. · executado até a ' + ordinal(u.n) + ': ' + qtd(b.m) + ' · restam ' + qtd(resta) + '</small>'
            : '<small class="sup-falta">Sem saldo: as ' + qtd(b.qc) + ' un. já foram medidas até a ' + ordinal(u.n) + '.</small>') + '</div>';
      };
      return '<section class="sup-mes-sec sup-ms-oae" id="supMs14"><div class="sup-mes-sh"><h4>Contratos do mês · P14C, P14D e P14E</h4>' + chip + (pode && !v ? '<button type="button" class="btn" data-s="ms-p14-nada"' + trav + '>Nenhum neste mês</button>' : '') + '</div>' +
        (cop.length ? '<p class="sup-nota sup-falta">Este rascunho ainda tem quantidades copiadas da ' + ordinal(u.n) + ' (' + esc(cop.join(' · ')) + '). Elas contam no valor até alguém escolher.</p>' : '') +
        '<p class="sup-nota">Cada contrato escolhido vira um relatório em Relatórios e anexos. A quantidade começa em 1 e aceita fração; com 0, o relatório sai sem ser medido.</p><div class="sup-ms-oae-p">' + P14_K.map(card).join('') + '</div></section>';
    }
    function p14Resumo(d, n) {   // a medição fechada diz de que contratos foram os 14
      var v = n > 46 ? p14Limpa(d && d.p14x) : null; if (!v) return '';
      var l = []; P14_K.forEach(function (k) { v[k].forEach(function (y) { l.push('<li><b>P' + k + '</b> · ' + esc(p14Rot(y[0])) + ' · ' + (y[1] ? qtd(y[1]) + ' un.' : 'relatório sem medir') + '</li>'); }); });
      return '<section class="sup-mes-sec"><div class="sup-mes-sh"><h4>' + ordinal(n) + ' · Contratos dos Produtos 14</h4></div>' + (l.length ? '<ul class="sup-plist">' + l.join('') + '</ul>' : '<p class="sup-nota">Nenhum neste mês.</p>') + '</section>';
    }
    function msOaeSec(u, e, c, pode) {
      var o = e.dados.oae || null, p09 = (o && o.p09) || [], p14 = (o && o.p14) || [], it = u.dados.itens || [];
      var l9 = msOaeItem(it, 'p09', e.dados), l14 = msOaeItem(it, 'p14', e.dados), area = p15(p09.reduce(function (a, x) { return a + x.area; }, 0));
      var b9 = it.filter(function (b) { return b.l === l9; })[0], b14 = it.filter(function (b) { return b.l === l14; })[0];
      var ci = function (l) { return c.itens.filter(function (x) { return x.l === l; })[0]; }, v9 = p09.length && ci(l9) ? ci(l9).lv : 0, v14 = p14.length && ci(l14) ? ci(l14).lv : 0;
      var chip = p09.length || p14.length ? '<span class="sup-sel ok">' + (p09.length ? p09.length + (p09.length === 1 ? ' OAE' : ' OAEs') : '') + (p09.length && p14.length ? ' · ' : '') + (p14.length ? p14.length + (p14.length === 1 ? ' inspeção' : ' inspeções') : '') + '</span>' : '<span class="sup-sel az">nenhuma escolhida</span>';
      var un = function (b) { return /^m2$/i.test(String(b.un)) ? 'm²' : 'un.'; }, nf = function (v, b) { return Number(v).toLocaleString('pt-BR', { minimumFractionDigits: un(b) === 'm²' ? 2 : 0, maximumFractionDigits: un(b) === 'm²' ? 2 : 0 }); };
      var opts = function (t, l) { return msOaeLinhas(it, t).filter(function (b) { return b.qc > 0 || b.l === l; }).map(function (b) { var sd = Math.max(0, b.qc - b.m), nm = String(b.d).split(' - ')[0].replace(/\s+/g, ' ').trim().replace(/^PRODUTO\s*\S+\s*-?\s*/i, ''); return '<option value="' + b.l + '"' + (b.l === l ? ' selected' : '') + '>' + esc((nm || 'contrato original') + ' · saldo ' + nf(sd, b) + ' ' + un(b)) + '</option>'; }).join(''); };
      var saldo = function (b) { return b ? 'contratado ' + nf(b.qc, b) + ' ' + un(b) + ' · executado até a ' + ordinal(u.n) + ': ' + nf(b.m, b) + ' · restam ' + nf(Math.max(0, b.qc - b.m), b) : ''; };
      var bx = function (t, l) { return pode ? ' <label class="sup-ms-oae-it">Entra no item <select data-mso="' + t + '"' + (msGrav ? ' data-trav-grav disabled' : '') + ' aria-label="Item do Boletim do ' + (t === 'l09' ? 'P09' : 'P14A') + '">' + opts(t === 'l09' ? 'p09' : 'p14', l) + '</select></label>' : ''; };
      var tira = function (t, v) { return pode ? ' <button type="button" class="sup-x" data-s="ms-oae-tira" data-t="' + t + '" data-v="' + esc(v) + '" aria-label="Tirar da medição">×</button>' : ''; };
      var h = '<section class="sup-mes-sec sup-ms-oae" id="supMsOae"><div class="sup-mes-sh"><h4>OAEs do mês · P09 e P14A</h4>' + chip +
        (pode ? '<button type="button" class="btn' + (msOaeAb ? '' : ' primary') + '" data-s="ms-oae-ab" aria-expanded="' + msOaeAb + '">' + (msOaeAb ? 'Fechar a escolha' : 'Escolher OAEs') + '</button>' : '') + '</div>' +
        '<p class="sup-nota">P09 em m²: medida de campo; sem ela, a do croqui; sem ele, a do cadastro do site, dizendo de onde veio · P14A em unidades: as inspeções escolhidas para a medição (por demanda).</p>' +
        '<div class="sup-ms-oae-p"><div><b>P09 · ' + (p09.length ? p09.length + (p09.length === 1 ? ' OAE · ' : ' OAEs · ') + m2(area) + ' m² · ' + dinheiro(v9) : 'nenhuma OAE escolhida · — m²') + '</b>' + bx('l09', l9) +
          (p09.length ? '<ul>' + p09.map(function (x) { return '<li>' + esc(x.nome) + ' · ' + m2(x.area) + ' m² <small>' + esc(x.de) + '</small>' + tira('p09', x.k) + '</li>'; }).join('') + '</ul>' : '') +
          '<small class="sup-cinza">' + saldo(b9) + '</small></div>' +
        '<div><b>P14A · ' + (p14.length ? p14.length + ' un. · ' + dinheiro(v14) : '0 un. escolhidas') + '</b>' + bx('l14', l14) +
          (p14.length ? '<ul>' + p14.map(function (x) { return '<li>' + esc(x.nome) + ' · inspeção de ' + esc(dBr(x.data)) + (x.nota ? ' <small>' + esc(x.nota) + '</small>' : '') + tira('p14', x.k + '|' + x.id) + '</li>'; }).join('') + '</ul>' : '') +
          '<small class="sup-cinza">' + saldo(b14) + '</small></div></div>';
      if (msOaeAb && pode) h += msOaeEscolha(u, e);
      return h + '<p class="sup-nota sup-cinza">Decidido em 14/12: fica a regra de hoje (P09 pela área de campo, senão croqui, senão cadastro do site; P14A por demanda, de qualquer mês). Desde 22/12: croqui e cadastro com mais de 10% de diferença pedem uma escolha na página da OAE.</p></section>';
    }
    function msOaeEscolha(u, e) {
      msOaeCarrega();
      if (msOaeErr) return '<p class="sup-nota sup-falta">Não deu para ler as OAEs (' + esc(msOaeErr) + '). <button type="button" class="btn small" data-s="ms-oae-rele">Tentar de novo</button></p>';
      if (!msOaeCand) return '<p class="sup-nota sup-cinza">Lendo as OAEs e as inspeções…</p>';
      var o = e.dados.oae || {}, us = msOaeUsadas(), tem9 = {}, tem14 = {}, trav = msGrav ? ' data-trav-grav disabled' : '';
      (o.p09 || []).forEach(function (x) { tem9[x.k] = 1; }); (o.p14 || []).forEach(function (x) { tem14[x.k + '|' + x.id] = 1; });
      var l9 = msOaeCand.p09.map(function (x) {
        var ja = us['p09|' + x.k], on = !!tem9[x.k], lendo = msOaeLe[x.k];
        return '<tr' + (ja ? ' class="sup-cinza"' : '') + '><td><label class="sup-ms-oae-ck"><input type="checkbox" data-mso9="' + esc(x.k) + '"' + (on ? ' checked' : '') + (ja && !on || lendo ? ' disabled' : trav) + '> <b>' + esc(x.nome) + '</b></label><small>' + esc(x.ct) + (x.de ? ' · ' + esc(x.de) : '') + '</small></td>' +
          '<td class="n">' + (x.km != null ? kmTxt(x.km) : '—') + '</td><td class="n">' + (lendo ? 'lendo a medida…' : x.area ? m2(x.area) : '<span class="sup-falta">sem medidas</span>') + '</td><td>' + (ja ? (on ? '<span class="sup-falta">já entrou na ' + ordinal(ja) + ': tire daqui</span>' : 'já entrou na ' + ordinal(ja)) : x.pend === true || msOaeDuas[x.k] ? '<span class="sup-falta">duas medidas muito diferentes</span> <button type="button" class="sup-lnk" data-s="pg" data-v="oae:' + esc(x.k) + '">Escolher a medida ›</button>' : x.cad ? '' : '<span class="sup-cinza">sem cadastro (Anexo A)</span>') + '</td></tr>';
      }).join('');
      var l14 = msOaeCand.p14.map(function (x) {
        var kk = x.k + '|' + x.id, ja = us['p14|' + kk], on = !!tem14[kk];
        return '<tr' + (ja ? ' class="sup-cinza"' : '') + '><td><label class="sup-ms-oae-ck"><input type="checkbox" data-mso14="' + esc(kk) + '"' + (on ? ' checked' : '') + (ja && !on ? ' disabled' : trav) + '> <b>' + esc(x.nome) + '</b></label></td>' +
          '<td class="n">' + (x.km != null ? kmTxt(x.km) : '—') + '</td><td>' + esc(dBr(x.data)) + '</td><td>' + esc(x.nota || '') + '</td><td>' + (ja ? (on ? '<span class="sup-falta">já entrou na ' + ordinal(ja) + ': tire daqui</span>' : 'já entrou na ' + ordinal(ja)) : '') + '</td></tr>';
      }).join('');
      return '<div class="sup-ms-oae-esc"><h5>P09 · as OAEs de cadastro completo</h5><p class="sup-nota">A área da lista é a do cadastro; ao marcar, o site lê a OAE e usa a regra (campo, senão croqui, senão cadastro do site), com a origem.</p>' +
        '<p class="sup-desliza">Deslize a tabela para o lado para ver todas as colunas.</p><div class="sup-tab sup-fix1"><table><thead><tr><th>OAE</th><th class="n">km</th><th class="n">Área P09 (m²)</th><th></th></tr></thead><tbody>' + (l9 || '<tr><td colspan="4"><em>Nenhuma OAE de cadastro completo.</em></td></tr>') + '</tbody></table></div>' +
        '<h5>P14A · as inspeções na Norma DNIT 010/2024, de qualquer mês</h5><p class="sup-nota">As fichas antigas ficam de fora (só consulta). Uma inspeção entra uma vez só.</p>' +
        '<div class="sup-tab sup-fix1"><table><thead><tr><th>OAE</th><th class="n">km</th><th>Inspeção</th><th>Nota</th><th></th></tr></thead><tbody>' + (l14 || '<tr><td colspan="5"><em>Nenhuma inspeção na Norma 010/2024.</em></td></tr>') + '</tbody></table></div>' +
        '<p><button type="button" class="btn small" data-s="ms-oae-rele">Ler as OAEs de novo</button></p></div>';
    }
    function msOaeObj(e) { var o = e.dados.oae; if (!o || typeof o !== 'object' || !Array.isArray(o.p09) || !Array.isArray(o.p14)) o = e.dados.oae = msOaeLimpa(o) || { l09: null, l14: null, p09: [], p14: [] }; return o; }
    function msVivo() { return !!(f && f.isConnected && pg === 'medsup'); }
    function msOaeMarca(t, v, on) {   // v419 (F1): marcar ou tirar uma OAE (P09) ou uma inspeção (P14A)
      var e = msEdita(), u = msUlt();
      if (!e || !u || !api.pode() || msGrav) { desenha('manter'); return; }
      var o = msOaeObj(e), it = u.dados.itens || [], us = msOaeUsadas();
      var aviso = function (n, tp) { if (n) api.toast('O número digitado à mão no ' + tp + ' saiu: agora vale o das OAEs do mês.', 5000); };
      if (t === 'p09') {
        o.p09 = o.p09.filter(function (x) { return x.k !== v; }); delete msOaeLe[v];
        if (on) {
          if (us['p09|' + v]) { api.toast('Essa OAE já entrou na ' + ordinal(us['p09|' + v]) + '.', 5000); desenha('manter'); return; }
          var cd = ((msOaeCand && msOaeCand.p09) || []).filter(function (x) { return x.k === v; })[0]; if (!cd) { desenha('manter'); return; }
          // (Neon, v419) a área chega depois: só entra se a tela ainda é a mesma edição (mesma janela, pessoa, medição e dados) e nada grava
          var tok = {}, e0 = e, d0 = e.dados, abre0 = msAbre, ses0 = anxSess();
          msOaeLe[v] = tok; msSujo = true; desenha('manter');
          comOaes().then(function (SO) { return SO.areaP09(oaCtx(), v); }).then(function (m) {
            if (msOaeLe[v] !== tok) return;
            delete msOaeLe[v];
            if (abre0 !== msAbre || ses0 !== anxSess() || msR !== e0 || e0.dados !== d0 || msGrav) { if (abre0 === msAbre) api.toast('A área de ' + cd.nome + ' chegou depois que a medição mudou: marque de novo.', 6000); if (msVivo()) desenha('manter'); return; }
            if (msOaeUsadas()['p09|' + v]) { api.toast(cd.nome + ' já entrou numa medição fechada.', 5000); if (msVivo()) desenha('manter'); return; }
            delete msOaeDuas[v]; ((msOaeCand && msOaeCand.p09) || []).forEach(function (x) { if (x.k === v) { x.area = m.area; x.de = m.de; x.pend = false; } });   // v440
            var o2 = msOaeObj(e0), km = {};
            ((msOaeCand && msOaeCand.p09) || []).forEach(function (x) { km[x.k] = x.km; }); km[v] = cd.km;
            if (!o2.p09.some(function (x) { return x.k === v; })) o2.p09.push({ k: v, nome: cd.nome, area: m.area, de: m.de });
            o2.p09.sort(function (a, b) { var ka = km[a.k] == null ? 9999 : km[a.k], kb = km[b.k] == null ? 9999 : km[b.k]; return ka - kb; });
            if (o2.l09 == null) o2.l09 = msOaePadrao(it, 'p09');
            aviso(msOaeTiraDigitado(e0, 'p09', it), 'P09'); msSujo = true; if (msVivo()) desenha('manter');
          }, function (er) {
            if (msOaeLe[v] !== tok) return;
            delete msOaeLe[v]; if (er && er.pend) msOaeDuas[v] = 1;   // v440 (correção 4): sem a escolha, não entra no P09
            if (abre0 === msAbre) api.toast(er && er.pend ? cd.nome + ' ainda não entra no P09: ' + er.message + '.' : 'Não deu para ler a medida de ' + cd.nome + ': ' + erroTxt(er) + '.', er && er.pend ? 9000 : 6000); if (msVivo()) desenha('manter');
          });
          return;
        }
      } else {
        var p = v.split('|'), k = p[0], id = p[1];
        o.p14 = o.p14.filter(function (x) { return !(x.k === k && x.id === id); });
        if (on) {
          if (us['p14|' + v]) { api.toast('Essa inspeção já entrou na ' + ordinal(us['p14|' + v]) + '.', 5000); desenha('manter'); return; }
          var ci = ((msOaeCand && msOaeCand.p14) || []).filter(function (x) { return x.k === k && x.id === id; })[0]; if (!ci) { desenha('manter'); return; }
          o.p14.push({ k: k, id: id, nome: ci.nome, data: ci.data, nota: ci.nota });
          o.p14.sort(function (a, b) { return a.data < b.data ? -1 : a.data > b.data ? 1 : 0; });
          if (o.l14 == null) o.l14 = msOaePadrao(it, 'p14');
          aviso(msOaeTiraDigitado(e, 'p14', it), 'P14A');
        }
      }
      msSujo = true; desenha('manter');
    }
    function msOaeResumo(d, n) {   // v419: a medição fechada diz quais OAEs e inspeções entraram
      var o = msOaeLimpa(d && d.oae); if (!o) return '';
      var ar = p15(o.p09.reduce(function (a, x) { return a + x.area; }, 0));
      return '<section class="sup-mes-sec"><div class="sup-mes-sh"><h4>' + ordinal(n) + ' · OAEs do mês</h4></div>' +
        (o.p09.length ? '<p class="sup-nota"><b>P09</b> · ' + o.p09.length + (o.p09.length === 1 ? ' OAE · ' : ' OAEs · ') + m2(ar) + ' m²</p><ul class="sup-plist">' + o.p09.map(function (x) { return '<li>' + esc(x.nome) + ' · ' + m2(x.area) + ' m² <small>' + esc(x.de) + '</small></li>'; }).join('') + '</ul>' : '') +
        (o.p14.length ? '<p class="sup-nota"><b>P14A</b> · ' + o.p14.length + (o.p14.length === 1 ? ' inspeção' : ' inspeções') + '</p><ul class="sup-plist">' + o.p14.map(function (x) { return '<li>' + esc(x.nome) + ' · inspeção de ' + esc(dBr(x.data)) + (x.nota ? ' <small>' + esc(x.nota) + '</small>' : '') + '</li>'; }).join('') + '</ul>' : '') + '</section>';
    }
    // v437 (correção 2): 08A e 08B, medido × levantado no ICM do mês. Medir mais do que se levantou pede uma escolha antes de fechar: medir o
    // levantado, ou manter e dizer por quê (o motivo vai para o texto do relatório). A escolha fica em dados.lev[linha] = { esc, km, k, mot } e
    // só vale para aqueles números: se o ICM ou a quantidade mudarem, o site pergunta de novo.
    var MS_LEV = { A: { tipo: 'pav', prod: '08A', tre: [[308.4, 390.7, 164.6], [390.7, 570.8, 360.2], [571.2, 745.5, 348.6]] }, B: { tipo: 'npav', prod: '08B', fix: { 'ct-437': 123, 'ct-438': 133 } } }, msLevAb = null, msLevTx = null;
    function msLevDe(it) { var m = it && msRegra(it) && /^PRODUTO\s*0?8([AB])(?![A-Z0-9])/i.exec(String(it.d || '').trim()); return m ? MS_LEV[m[1].toUpperCase()] : null; }
    function msLev(ref, it) {   // { st: 'ok' | 'lendo' | 'erro' | 'sem', km, cts }
      var L = msLevDe(it); if (!L) return null;
      var iso = String(ref).slice(0, 7) + '-01', o = { L: L, iso: iso, km: 0, cts: [], st: 'ok' };
      if (icmListaErr || icmMesErr[iso] && !icmMes[iso]) { o.st = 'erro'; return o; }
      if (!icmLista) { icmCarregaLista(); o.st = 'lendo'; return o; }
      if (!icmTem(iso, L.tipo)) { o.st = 'sem'; return o; }
      if (!icmMes[iso]) { icmCarregaMes(iso); o.st = 'lendo'; return o; }
      var ja = {};
      icmCts(L.tipo, iso).forEach(function (c) {
        var l = (icmLinhasCt(iso, c, L.tipo) || []).filter(function (x) { var k = x[0] + '|' + Math.round(icmLo(x) * 100) + '|' + Math.round(icmHi(x) * 100); if (ja[k]) return false; ja[k] = 1; return true; });
        var q = r2(icmRes(l).tot); o.cts.push({ c: c, km: q }); o.km += q;
      });
      o.km = r2(o.km); return o;
    }
    function msLevMais(v, it) { return !!v && (v.st === 'ok' || v.st === 'sem') && it.k - v.km > 0.05; }
    function msLevEsc(d, it, v) { var x = ((d && d.lev) || {})[it.l]; return x && x.esc === 'manter' && String(x.mot || '').trim() && Math.abs(x.km - v.km) < 0.005 && Math.abs(x.k - it.k) < 1e-6 ? x : null; }
    function msLevIgual(d, it) { var x = ((d && d.lev) || {})[it.l]; return !!x && x.esc === 'lev' && Math.abs(x.k - it.k) < 1e-6; }
    // (Neon, v438) só fica gravada a escolha que ainda vale: com o ICM completo, ou outra quantidade, o motivo antigo sai
    function msLevVale(ref, d, itens) {
      var o = {}; (itens || []).forEach(function (it) { var y = ((d && d.lev) || {})[it.l], v = y && msLev(ref, it); if (!v) return; if (y.esc === 'lev' ? msLevIgual(d, it) : v.st === 'lendo' || v.st === 'erro' || msLevMais(v, it) && msLevEsc(d, it, v)) o[it.l] = y; });
      return o;
    }
    function msLevPend(ref, d, itens) { return (itens || []).filter(function (it) { var v = msLev(ref, it); return msLevMais(v, it) && !msLevEsc(d, it, v); }); }
    function msLevTre(v) {
      var L = v.L, n = function (c) { var m = /(\d{3})\/20\d\d/.exec(String(numCt(c))); return m ? m[1] : ctCurto(c.id); };
      if (L.fix) return v.cts.map(function (x) { var f0 = L.fix[x.c.id]; return n(x.c) + ': ' + (x.km ? qtd(x.km) + (f0 ? ' de ' + qtd(f0) : '') : 'sem levantamento'); }).join(' · ');
      var usa = {}, l = L.tre.map(function (g) {
        var cs = v.cts.filter(function (x) { var q = icmFaixa(x.c), m = (q[0] + q[1]) / 2; return m >= g[0] && m < g[1]; }); cs.forEach(function (x) { usa[x.c.id] = 1; });
        var sem = cs.filter(function (x) { return !x.km; }).map(function (x) { return n(x.c); });
        return qtd(g[0]) + ' a ' + qtd(g[1]) + ': ' + qtd(r2(cs.reduce(function (a, x) { return a + x.km; }, 0))) + ' de ' + qtd(g[2]) + (sem.length ? ' (o ' + sem.join(' e o ') + (sem.length > 1 ? ' estão' : ' está') + ' sem levantamento)' : '');
      });
      return 'Por trecho: ' + l.concat(v.cts.filter(function (x) { return !usa[x.c.id] && x.km; }).map(function (x) { return 'CT ' + n(x.c) + ': ' + qtd(x.km); })).join(' · ');
    }
    function msLevCx(e, it, pode) {
      var v = msLev(e.ref, it); if (!v) return '';
      var mes = MESES[Number(v.iso.slice(5, 7)) - 1], lin = function (cl, h) { return '<tr class="sup-ms-lev"><td colspan="5"><div class="sup-ms-lcx' + cl + '" id="supMsLev' + it.l + '">' + h + '</div></td></tr>'; };
      if (v.st === 'lendo') return lin(' neu', '<p>Lendo o levantamento de ' + mes + '…</p>');
      if (v.st === 'erro') return lin('', '<p><b>Não deu para ler o levantamento de ' + mes + '.</b> Sem ele o site não confere os km do ' + v.L.prod + '.</p><div class="sup-ms-lb"><button type="button" class="btn small" data-s="ms-lev-rele" data-i="' + v.iso + '">Tentar de novo</button></div>');
      if (!msLevMais(v, it)) return '';
      var x = msLevEsc(e.dados, it, v), bV = '<button type="button" class="btn small" data-s="ms-lev-icm">Ver o ICM de ' + mes + '</button>';
      if (x && msLevAb !== it.l) return lin(' neu', '<p><b>Mantidos ' + qtd(it.k) + ' km; levantados em ' + mes + ': ' + qtd(v.km) + '.</b> Motivo: ' + esc(x.mot) + '</p>' + (pode ? '<div class="sup-ms-lb"><button type="button" class="btn small" data-s="ms-lev-mot" data-l="' + it.l + '">Mudar</button></div>' : ''));
      var cab = v.st === 'sem' ? '<p><b>O levantamento de ' + mes + ' não está no site.</b> O ' + v.L.prod + ' mede ' + qtd(it.k) + ' km. Importe a planilha do ICMWeb, ou mantenha e diga por quê.</p>'
        : '<p><b>Levantado em ' + mes + ': ' + qtd(v.km) + ' km, ' + qtd(r2(it.k - v.km)) + ' a menos que o medido.</b> ' + esc(msLevTre(v)) + '.</p>';
      if (!pode) return lin('', cab);
      if (msLevAb === it.l) {
        var at = msLevTx != null ? msLevTx : ((e.dados.lev || {})[it.l] || {}).mot || '';
        return lin('', cab + '<label class="sup-ms-lm">Por que medir ' + qtd(it.k) + ' km? A frase vai para o texto do ' + v.L.prod + '.<textarea data-msl="' + it.l + '" rows="2" maxlength="400">' + esc(at) + '</textarea></label>' +
          '<div class="sup-ms-lb"><button type="button" class="btn small primary" data-s="ms-lev-ok" data-l="' + it.l + '">Guardar o motivo</button><button type="button" class="btn small" data-s="ms-lev-nao">Cancelar</button></div>');
      }
      return lin('', cab + '<div class="sup-ms-lb">' + (v.km > 0 ? '<button type="button" class="btn small primary" data-s="ms-lev-med" data-l="' + it.l + '">Medir ' + qtd(v.km) + ' km (' + dinheiro(valorItem(it, v.km)) + ')</button>' : '') +
        '<button type="button" class="btn small" data-s="ms-lev-mot" data-l="' + it.l + '">Manter ' + qtd(it.k) + ' e dizer por quê</button>' + bV + '</div>');
    }
    // a frase do 08A e do 08B quando se manteve mais do que o levantado
    function msLevFrase(rf, prod) {
      if (!rf) return '';
      var u = msUlt(), m = ((msD && msD.meds) || []).filter(function (x) { return x.n === rf.n; })[0], ed = msR && msR.n === rf.n && !(m && m.estado === 'fechada') ? msR : null;
      var d = ed ? ed.dados : m && m.dados, its = ed ? (u ? msConta(u, ed.dados).itens : []) : (d && d.itens) || [];
      var it = its.filter(function (x) { var L = msLevDe(x); return L && L.prod === prod; })[0], x = it && d && (d.lev || {})[it.l];
      if (!x || x.esc !== 'manter' || !String(x.mot || '').trim() || Math.abs(x.k - it.k) > 1e-6) return '';
      var vF = msLev(rf.iso, it), kF = vF && vF.st === 'ok' ? vF.km : x.km; if (it.k - kF <= 0.05) return '';   // (Neon) o levantamento chegou depois: vale o número de agora, e sem diferença não há o que explicar
      return 'Neste mês são medidos ' + qtd(it.k) + ' km, ' + (kF > 0 ? 'e não só os ' + qtd(kF) + ' km levantados' : 'sem levantamento importado no mês') + ', pelo seguinte motivo: ' + String(x.mot).trim().replace(/[.\s]+$/, '') + '.';
    }
    function msBoletim(u, e, c, pode) {
      var vis = c.itens.filter(function (it) { return msTodos || it.k || it.oae || msRegra(it) || (e.dados.k || {})[it.l] != null; });
      var lin = vis.map(function (it) {
        var rg = msRegra(it), cop = (e.dados.cop || {})[it.l];
        if (it.oae) {   // v419 (F1)
          var p9 = msOaeItem(u.dados.itens, 'p09', e.dados) === it.l, no = p9 ? e.dados.oae.p09.length : e.dados.oae.p14.length;
          return '<tr><td>' + esc(it.d) + '</td><td class="n">' + esc(it.un) + '</td><td class="n sup-ms-q"><b>' + qtd(it.k) + '</b><small>' + (p9 ? no + (no === 1 ? ' OAE' : ' OAEs') + ' do mês (soma das áreas)' : no + (no === 1 ? ' inspeção escolhida' : ' inspeções escolhidas')) + ' · <a href="#supMsOae" class="sup-lnk">OAEs do mês</a></small></td>' +
            '<td class="n">' + dinheiro(it.lv) + '</td><td class="n">' + qtd(it.m) + (it.qc ? ' <small>de ' + qtd(it.qc) + '</small>' : '') + '</td></tr>';
        }
        if (e.n > 46 && P14_K.indexOf(msMemCod(it.d)) >= 0) {   // v446: vem dos contratos do mês, não se digita
          var k4 = msMemCod(it.d), n4 = ((e.dados.p14x || {})[k4] || []).length;
          return '<tr' + (it.k ? '' : ' class="sup-cinza"') + '><td>' + esc(it.d) + '</td><td class="n">' + esc(it.un) + '</td><td class="n sup-ms-q"><b>' + (it.k ? qtd(it.k) : '—') + '</b><small>' +
            (p14Limpa(e.dados.p14x) ? (n4 && p14Item(u, e, k4) === it.l ? n4 + (n4 === 1 ? ' contrato' : ' contratos') + ' · ' : '') : it.k ? '<span class="sup-falta">copiado da ' + ordinal(u.n) + ': escolher</span> · ' : '') + '<a href="#supMs14" class="sup-lnk">Contratos do mês</a></small></td>' +
            '<td class="n">' + dinheiro(it.lv) + '</td><td class="n">' + qtd(it.m) + (it.qc ? ' <small>de ' + qtd(it.qc) + '</small>' : '') + '</td></tr>';
        }
        if (!rg && msOaeProdTem(e.dados, it)) {   // (Neon, v419) outra etapa do mesmo produto: a quantidade do mês vem das OAEs, na linha escolhida
          return '<tr><td>' + esc(it.d) + '</td><td class="n">' + esc(it.un) + '</td><td class="n sup-ms-q">—<small>vem das OAEs do mês (outro item)</small></td><td class="n">' + dinheiro(0) + '</td><td class="n">' + qtd(it.m) + (it.qc ? ' <small>de ' + qtd(it.qc) + '</small>' : '') + '</td></tr>';
        }
        var q = rg ? (pode ? '<input data-msr="' + it.l + '" inputmode="decimal" value="' + esc(qtd(it.k)) + '"' + (it.kr ? ' class="cop" title="Mudado à mão; a regra dá ' + esc(qtd(it.kRegra)) + '"' : '') + '>' : '<b>' + qtd(it.k) + '</b>') +
            '<small>' + esc(rg[2]) + (it.kr ? '</small><small class="sup-falta">' + (msLevIgual(e.dados, it) ? 'o levantado no mês' : 'mudado à mão') + ' (a regra dá ' + esc(qtd(it.kRegra)) + ')' + (pode ? ' <button type="button" class="sup-lnk" data-s="ms-regra" data-l="' + it.l + '">voltar à regra</button>' : '') : '') + '</small>'
          : pode ? '<input data-msk="' + it.l + '" inputmode="decimal" value="' + esc(it.k ? qtd(it.k) : '') + '" placeholder="0"' + (cop ? ' class="cop" title="Copiado da ' + ordinal(u.n) + ': confira"' : '') + '>' + (cop ? '<small class="sup-falta">copiado da ' + ordinal(u.n) + ': confira</small>' : '')
          : qtd(it.k);
        return '<tr' + (it.k ? '' : ' class="sup-cinza"') + '><td>' + esc(it.d) + '</td><td class="n">' + esc(it.un) + '</td><td class="n sup-ms-q">' + q + '</td>' +
          '<td class="n">' + dinheiro(it.lv) + '</td><td class="n">' + qtd(it.m) + (it.qc ? ' <small>de ' + qtd(it.qc) + '</small>' : '') + '</td></tr>' + msLevCx(e, it, pode);
      }).join('');
      return '<section class="sup-mes-sec"><div class="sup-mes-sh"><h4>Boletim do mês</h4><button type="button" class="btn" data-s="ms-todos">' + (msTodos ? 'Só os que mudam' : 'Todos os ' + c.itens.length + ' itens') + '</button></div>' +
        '<p class="sup-desliza">Deslize a tabela para o lado para ver todas as colunas.</p><div class="sup-tab sup-ms-bol sup-fix1"><table><thead><tr><th>Item</th><th class="n">Un.</th><th class="n">Quantidade do mês</th><th class="n">Valor do mês</th><th class="n">Acumulado</th></tr></thead><tbody>' + lin + '</tbody></table></div>' +
        '<p class="sup-nota">Valor = quantidade × preço unitário, com os centavos cortados nos itens em que a planilha corta. Executado anterior = acumulado da ' + ordinal(u.n) + '.</p></section>';
    }
    // v313: o Excel da medição, a partir da planilha oficial da anterior (sup-planilha.js, carregado só aqui)
    // v442: a descrição e as linhas das memórias por demanda (não saem de nenhum outro lugar do site; sem elas a planilha repetia o serviço de um mês antigo)
    function msMemSec(u, e, c, pode) {
      var l = msMemDe(c.itens); if (!l.length) return '';
      var m = e.dados.mem || {}, antes = {}; msMemDe(u.dados.itens).forEach(function (x) { antes[x.c] = 1; });
      var trav = msGrav ? ' data-trav-grav disabled' : '', falta = l.filter(function (x) { return (!antes[x.c] || p14Outro(e.dados, e.n, x.c)) && !(m[x.c] && String(m[x.c].t || '').trim()); }).length;
      return '<section class="sup-mes-sec" id="supMsMem"><div class="sup-mes-sh"><h4>Memórias por demanda</h4><span class="sup-sel ' + (falta ? 'lar">falta descrever ' + falta : 'ok">pronto') + '</span></div>' +
        '<p class="sup-nota">O que vai escrito na memória de cálculo de cada produto medido por demanda. As linhas são opcionais: use quando o serviço tem mais de um trecho ou lote.</p><div class="sup-ms-oae-p sup-ms-mem">' +
        l.map(function (x) {
          var y = m[x.c] || {}, li = y.li || [], liV = li.filter(function (z) { return !p14Zero(e.dados, x.c, z); }), nm = 'P' + (x.c.length < 2 || /^\d[A-Z]$/.test(x.c) ? '0' : '') + x.c, cheias = liV.filter(function (z) { return z.q != null; }), so = p15(cheias.reduce(function (a, z) { return a + z.q; }, 0));
          var out4 = antes[x.c] && p14Outro(e.dados, e.n, x.c), dica = out4 ? 'Em branco, fica a descrição da ' + ordinal(u.n) + ', que foi de outro contrato: escreva a deste.' : antes[x.c] ? 'Em branco, fica a descrição da ' + ordinal(u.n) + '.' : 'Em branco, sai só o nome do item do Boletim.';
          return '<div><b>' + nm + ' · ' + qtd(x.k) + ' ' + esc(x.un || '') + '</b>' +
            (pode ? '<label>Descrição do serviço<textarea data-msd="t|' + x.c + '" rows="3" maxlength="600"' + trav + ' placeholder="Ex.: LEVANTAMENTO COM DRONE DO TRECHO…">' + esc(y.t || '') + '</textarea></label>' : '<p>' + esc(y.t || '—') + '</p>') +
            (String(y.t || '').trim() ? '' : '<small class="' + (antes[x.c] && !out4 ? 'sup-cinza' : 'sup-falta') + '">' + dica + '</small>') +
            li.map(function (z, i) {
              if (p14Zero(e.dados, x.c, z)) return '';
              return pode ? '<div class="sup-ms-mem-l"><input data-msd="e|' + x.c + '|' + i + '" value="' + esc(z.e || '') + '" maxlength="300" placeholder="Trecho, lote ou local" aria-label="' + nm + ', linha ' + (i + 1) + ': trecho, lote ou local"' + trav + '><input data-msd="q|' + x.c + '|' + i + '" inputmode="decimal" value="' + (z.q != null ? esc(qtd(z.q)) : '') + '" placeholder="Qtd." aria-label="' + nm + ', linha ' + (i + 1) + ': quantidade"' + trav + '><button type="button" class="sup-x" data-s="ms-mem-tira" data-c="' + x.c + '" data-i="' + i + '" aria-label="Tirar a linha ' + (i + 1) + ' do ' + nm + '"' + trav + '>×</button></div>'
                : '<p>' + esc(z.e || '—') + (z.q != null ? ' · ' + qtd(z.q) : '') + '</p>';
            }).join('') +
            (liV.length && cheias.length === liV.length && Math.abs(so - x.k) > 1e-6 ? '<small class="sup-falta">' + (liV.length > 1 ? 'As linhas somam ' : 'A linha tem ') + qtd(so) + ' e o Boletim mede ' + qtd(x.k) + '.</small>' : '') +
            (pode && li.length < 40 ? '<button type="button" class="btn small" data-s="ms-mem-mais" data-c="' + x.c + '"' + trav + '>+ Linha</button>' : '') + '</div>';
        }).join('') + '</div></section>';
    }
    var msMemT = null, p14T = null, p14Esp = null;
    function p14Redes() {   // com uma lista aberta (o clique veio logo depois de digitar), espera ela fechar
      if (pg !== 'medsup' || !f || !f.isConnected) return;
      var ae = document.activeElement, ab = !!(ae && ae.tagName === 'SELECT' && f.contains(ae));
      if (ab) { try { ab = ae.matches(':open'); } catch (er) { /* navegador sem :open: na dúvida, espera sair da lista */ } }
      if (ab) { if (p14Esp !== ae) { p14Esp = ae; ae.addEventListener('blur', function () { p14Esp = null; clearTimeout(p14T); p14T = setTimeout(p14Redes, 50); }, { once: true }); } return; }
      desenha('manter');
    }
    function msMemAvisos() {   // só os avisos e o selo da seção mudam de texto; os campos e os botões ficam os mesmos
      var s = f && f.isConnected && f.querySelector('#supMsMem'), u = msUlt(), e = msR; if (!s || !u || !e) return;
      var d = document.createElement('div'); d.innerHTML = msMemSec(u, e, msConta(u, e.dados), api.pode()); var n = d.firstChild, a = s.querySelectorAll('.sup-ms-mem > div'), b = n ? n.querySelectorAll('.sup-ms-mem > div') : [];
      if (!n || a.length !== b.length) { desenha('manter'); return; }
      var s0 = s.querySelector('.sup-sel'), s1 = n.querySelector('.sup-sel'); s0.className = s1.className; s0.textContent = s1.textContent;
      Array.prototype.forEach.call(a, function (x, i) {
        Array.prototype.forEach.call(x.querySelectorAll('small'), function (z) { z.parentNode.removeChild(z); });
        Array.prototype.slice.call(b[i].children).forEach(function (z, k) { if (z.tagName === 'SMALL') x.insertBefore(z.cloneNode(true), x.children[k] || null); });
        Array.prototype.forEach.call(x.querySelectorAll('[data-msd^="q|"]'), function (z) { var y = b[i].querySelector('[data-msd="' + z.getAttribute('data-msd') + '"]'); if (y && z !== document.activeElement) z.value = y.value; });
      });
    }
    function msMemObj(e, c) { var m = e.dados.mem = e.dados.mem || {}, x = m[c] = m[c] || { t: '', li: [] }; x.li = x.li || []; return x; }
    // v447 (prancha 11): a planilha-modelo escolhida uma vez fica guardada neste computador, por pessoa, e o site monta sem pedir de novo; a planilha
    // que passar na conferência do Pacote vira o modelo do mês seguinte. Fica na loja 'pdf' com 'dono' (e não 'pessoa'): guardaRestaura não a confunde
    // com um PDF final. O guardado sai sozinho depois de 60 dias sem uso, como os outros
    var msMods = {}, msModSe = null;
    function msModK(n) { return guardaId(anxSess()) + '|modelo|' + n; }
    function msModLe(n) {   // { estado: 'lendo' | 'ok', v: { nome, blob, em } | null }
      var se = anxSess(); if (msModSe !== se) { msModSe = se; msMods = {}; }
      if (msMods[n]) return msMods[n];
      var o = msMods[n] = { estado: 'lendo', v: null };
      if (!se) { o.estado = 'ok'; return o; }
      var fim = function (v) { if (anxSess() !== se || msMods[n] !== o || o.estado === 'ok') return; o.estado = 'ok'; o.v = v && v.blob && v.blob.size && v.em >= Date.now() - 60 * 864e5 ? v : null; if (f && f.isConnected && pg === 'medsup' && !(msXl && msXl.vai)) desenha('manter'); };
      setTimeout(function () { fim(null); }, 4000);   // sem resposta do aparelho: pede o arquivo, como antes
      guardaOp('pdf', 'readonly', function (st) { return st.get(msModK(n)); }).then(fim, function () { fim(null); });
      return o;
    }
    function msModGuarda(n, arq) {
      var se = anxSess(); if (!se || !arq || !arq.size) return Promise.resolve(false);
      if (msModSe !== se) { msModSe = se; msMods = {}; }
      var v = { dono: guardaId(se), modelo: n, nome: String(arq.name || arq.nome || 'planilha da ' + n + 'ª.xlsx').slice(0, 200), em: Date.now(), blob: null }, k = msModK(n);
      return arq.arrayBuffer().then(function (b) {
        v.blob = new Blob([b], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
        return guardaOp('pdf', 'readwrite', function (st) { return st.put(v, k); });
      }).then(function () { if (anxSess() === se) msMods[n] = { estado: 'ok', v: v }; return true; }, function () { return false; });   // sem espaço ou sem permissão: segue pedindo o arquivo
    }
    function msExcelSec(n, fechada) {
      var x = msXl && msXl.n === n ? msXl : null, md = msModLe(n - 1), mv = md.v, vai = !!(x && x.vai), ord1 = ordinal(n - 1);
      return '<section class="sup-mes-sec"><div class="sup-mes-sh"><h4>Planilha da ' + ordinal(n) + ' (Excel)</h4>' +
        (mv ? '<button type="button" class="btn' + (fechada ? '' : ' primary') + '" data-s="ms-xl-monta" data-n="' + n + '"' + (vai ? ' disabled' : '') + '>' + (vai ? 'Montando…' : 'Montar a planilha da ' + ordinal(n)) + '</button>' : '') +
        '<label class="btn' + (fechada || mv ? '' : ' primary') + ' sup-up"' + (vai ? ' aria-disabled="true"' : '') + '>' + (mv ? 'Trocar o modelo' : vai ? 'Montando…' : 'Escolher a planilha da ' + ord1) +
        '<input type="file" accept=".xlsx,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" data-ms-xlsx="' + n + '"' + (x && x.vai ? ' disabled' : '') + '></label></div>' +
        '<p class="sup-nota">' + (mv ? 'Modelo: <b>' + esc(mv.nome) + '</b>, a planilha da ' + ord1 + ' guardada neste computador em ' + esc(new Date(mv.em).toLocaleDateString('pt-BR')) + '. O site monta a da ' + ordinal(n) :
          'Escolha a planilha oficial da ' + ord1 + ', do jeito que foi enviada. Só desta vez: o site guarda neste computador e não pede de novo. Ele monta a da ' + ordinal(n)) + ' trocando só o que muda de um mês para o outro: ' +
        'capa, executado anterior e quantidade do mês no Boletim, valor por extenso, memórias de cálculo (só aparecem as do que foi medido) e a Curva S do mês. Também corrige as células velhas do modelo, tira o que está fora da área de impressão e mostra o que mudou. ' +
        'O resto (fórmulas, abas, formatação) fica igual e o Excel recalcula ao abrir.' + (fechada ? '' : ' Vale o que está na tela, mesmo antes de salvar.') + '</p>' +
        (x && x.err ? '<p class="sup-nota sup-falta">' + esc(x.err) + '</p>' : '') +
        (x && x.res ? '<p class="sup-nota"><b>' + esc(x.res.nome) + '</b> · total ' + dinheiro(x.res.total) + '</p><ul class="sup-ms-feito">' + x.res.trocas.map(function (t) { return '<li>' + esc(t) + '</li>'; }).join('') + '</ul>' +
          (x.res.avisos.length ? '<ul class="sup-ms-av">' + x.res.avisos.map(function (a) { return '<li>' + esc(a) + '</li>'; }).join('') + '</ul>' : '') : '') +
        '</section>';
    }
    function comPlanilha() {
      if (window.SupPlanilha) return Promise.resolve(window.SupPlanilha);
      if (spP) return spP;
      spP = new Promise(function (ok, no) {
        var sc = document.createElement('script'); sc.src = 'sup-planilha.js';
        sc.onload = function () { if (window.SupPlanilha) ok(window.SupPlanilha); else { spP = null; sc.remove(); no(new Error('gerador incompleto')); } };
        sc.onerror = function () { spP = null; sc.remove(); no(new Error('sem sinal para carregar o gerador da planilha')); };
        document.head.appendChild(sc);
      });
      return spP;
    }
    function msExcel(n, arq) {
      if (!arq) return;
      var u = msUlt(), med, se0 = anxSess();   // v447 (Neon): trocou a pessoa no meio, nada é mostrado, baixado nem guardado
      if (!u) return;
      // (Sol, 17ª rodada) qualquer medição fechada (a escolhida no seletor), não só a última
      var mF = ((msD && msD.meds) || []).filter(function (m) { return m.n === n && m.estado === 'fechada'; })[0];
      if (mF && !(msR && msR.n === n)) {
        var ant = ((msD && msD.meds) || []).filter(function (m) { return m.n === n - 1; })[0];
        med = { n: mF.n, ref: mF.ref, ini: String(mF.ini || '').slice(0, 10), fim: String(mF.fim || '').slice(0, 10), itens: mF.dados.itens || [], citadas: mF.dados.citadas || {}, total: mF.dados.total, oae: msOaeExcel(mF.dados.itens || [], mF.dados), mem: msMemExcel(mF.dados.itens || [], mF.dados, mF.n),   // v420 (F4)
          base: ant && ant.dados && ant.dados.itens ? ant.dados.itens : null };
      } else {
        var e = msEdita(); if (!e || e.n !== n) return;
        var c = msConta(u, e.dados);
        med = { n: e.n, ref: e.ref, ini: e.ini, fim: e.fim, itens: c.itens, citadas: c.citadas, total: c.total, base: u.dados.itens || [], oae: msOaeExcel(c.itens, e.dados), mem: msMemExcel(c.itens, e.dados, e.n) };   // v420 (F4)
      }
      var dL = mF && !(msR && msR.n === n) ? mF.dados : msEdita().dados;   // v437 (correção 2): a memória diz "levantado no mês", e o aviso fica no Excel também
      med.itens = med.itens.map(function (it) { if (!msLevIgual(dL, it)) return it; var o = {}; for (var q in it) o[q] = it[q]; o.lev = 1; return o; });
      var pX = msLevPend(med.ref, dL, med.itens).map(function (it) { return msLevDe(it).prod + ': a quantidade medida é maior que a levantada no mês, e falta a escolha no Boletim do mês.'; });
      med.cts = {}; lista().forEach(function (c) { var m = /(\d{3})\/(20\d\d)/.exec(String(c.numero || api.ctNumero(c) || '')); if (m) med.cts[m[1]] = m[1] + '/' + m[2]; });   // v437: os anos certos dos contratos e o fim do 393
      var s3x = ctX('ct-393'); med.fimContrato = s3x ? String(prazo(s3x, 'exec') || '').slice(0, 10) : '';
      // (Sol, F5 1ª rodada) o Excel guarda de que medição saiu (estado, versão, valor): o Pacote só aceita o da fechada de agora
      var mX = ((msD && msD.meds) || []).filter(function (x) { return x.n === n; })[0], xInfo = { estado: mX ? mX.estado : 'novo', versao: mX ? mX.versao || 0 : 0, total: med.total };
      var xVai = msXl = { n: n, vai: true }; desenha('manter');
      comPlanilha().then(function (SP) { return SP.gerar(arq, med); }).then(function (r) {
        r.avisos = pX.concat(r.avisos);
        return Promise.all([comLeitor(), comAuditoria()]).then(function (x) {
          return x[0].ler(new Blob([r.bytes])).then(function (w) {
            x[1].auditar(w.abas, { nome: r.nome, n: n, gerada: true }).checks.forEach(function (c) { if (c.grau !== 'ok') r.avisos.push(c.cod + ' · ' + c.tit + ': ' + c.det); });
            return r;
          });
        }).catch(function () { return r; });
      }).then(function (r) {
        if (anxSess() !== se0) { if (msXl === xVai) msXl = null; return null; }
        // (Sol, 19ª) antes de baixar: a medição ainda é a mesma (estado e versão) de quando o Excel começou
        var mY = ((msD && msD.meds) || []).filter(function (x) { return x.n === n; })[0];
        if ((mY ? mY.estado : 'novo') !== xInfo.estado || (mY ? mY.versao || 0 : 0) !== xInfo.versao) throw new Error('a ' + ordinal(n) + ' mudou (reaberta, fechada ou outra versão) enquanto o Excel era montado: monte de novo');
        msXl = { n: n, res: r, estado: xInfo.estado, versao: xInfo.versao, total: xInfo.total }; desenha('manter');
        msModGuarda(n - 1, arq).then(function (g) { if (g && f && f.isConnected && pg === 'medsup' && !(msXl && msXl.vai)) desenha('manter'); });   // v447: serviu de modelo: fica guardada (e renova a data)
        return api.salvarArq ? api.salvarArq(r.nome, new Blob([r.bytes], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }), 'Planilha da ' + ordinal(n) + ' pronta: ' + r.nome) : null;
      }).catch(function (er) { if (anxSess() !== se0) { if (msXl === xVai) msXl = null; return; } msXl = { n: n, err: 'Não deu para montar a planilha: ' + (er && er.message || er) + '.' }; desenha('manter'); });
    }
    function msResumoItens(itens, n) {
      var l = (itens || []).filter(function (it) { return it.k; });
      return '<section class="sup-mes-sec"><div class="sup-mes-sh"><h4>' + ordinal(n) + ' · itens medidos</h4></div><div class="sup-tab sup-ms-bol sup-fix1"><table><thead><tr><th>Item</th><th class="n">Quantidade</th><th class="n">Valor</th></tr></thead><tbody>' +
        l.map(function (it) { return '<tr><td>' + esc(it.d) + '</td><td class="n">' + qtd(it.k) + '</td><td class="n">' + dinheiro(it.lv) + '</td></tr>'; }).join('') + '</tbody></table></div></section>';
    }
    function msResumo() {
      msCarrega();
      if (!msD) return 'lendo…';
      var u = msUlt(), r = msRasc();
      if (!u) return 'falta a carga da 46ª';
      return r ? ordinal(r.n) + ' em rascunho · ' + dinheiro(msConta(u, r.dados).total) : 'última fechada: ' + ordinal(u.n) + ' · ' + dinheiro(u.dados.total);
    }
    var retTentou = {};
    function msMsg(e) {
      var m = e && e.message || '';
      return /conflito/.test(m) ? 'outra pessoa salvou antes de você; a tela foi atualizada' : /ja_usada/.test(m) ? 'uma das medições das construtoras já entrou em outra medição nossa'
        : /ja_ha_rascunho/.test(m) ? 'já há uma medição em andamento' : /fora_de_ordem/.test(m) ? 'a medição não é a próxima depois da última fechada'
        : /medicao_entregue/.test(m) ? 'a medição já foi entregue: o Administrador desfaz a entrega no Pacote antes'
        : /sem_permissao/.test(m) ? 'sem permissão' : m || 'erro';
    }
    function msGrava(fechar) {
      var e = msEdita(), u = msUlt();
      if (!e || !u || msGrav || !api.pode()) return;
      if (Object.keys(msOaeLe).length) { api.toast('Lendo a área de uma OAE: espere terminar para salvar.', 4000); return; }   // (Neon, v419)
      var dup0 = msOaeDup(e.dados.oae);
      if (dup0.length) { msOaeAb = true; api.toast('Já entraram numa medição fechada: ' + dup0.join('; ') + '. Tire da escolha das OAEs do mês antes de salvar.', 9000); desenha('manter'); return; }
      var oz0 = msOaeLimpa(e.dados.oae); if (oz0) { if (oz0.p09.length) msOaeTiraDigitado(e, 'p09', u.dados.itens || []); if (oz0.p14.length) msOaeTiraDigitado(e, 'p14', u.dados.itens || []); }
      msUneMao(e.dados);   // v389 (N12): uma vez só, antes da conta
      if (e.n > 46 && p14Limpa(e.dados.p14x)) p14Qtd(u, e);   // v446: a quantidade gravada é sempre a soma dos contratos escolhidos
      var c = msConta(u, e.dados);
      if (fechar) {
        if (p14De(e.n).st === 'decidir') {   // v446: sem a escolha, os relatórios e o Boletim não saberiam de que contrato são
          api.toast('Escolha os contratos dos Produtos 14C, 14D e 14E da ' + ordinal(e.n) + ', ou toque em "Nenhum neste mês", antes de fechar.', 7000);
          var e4 = f && f.querySelector('#supMs14'); if (e4) e4.scrollIntoView({ block: 'start' }); return;
        }
        // v343 (Neon): a lista do que falta só vale com os meses das construtoras e o ICM já lidos
        if (mesErr || icmErr) { mesCarrega(true); icmCarregaLista(true); api.toast('Não deu para conferir o que falta (' + (mesErr || icmErr) + '). Tente fechar de novo daqui a pouco.', 7000); return; }
        if (!mesRows || !icmLista) { mesCarrega(); icmCarregaLista(); api.toast('Conferindo o que falta para a ' + ordinal(e.n) + '… toque em Fechar de novo em instantes.', 5000); return; }
        // v437 (correção 2): 08A e 08B medidos acima do levantado só fecham depois da escolha
        var iL = c.itens.map(function (it) { return { it: it, v: msLev(e.ref, it) }; }).filter(function (x) { return x.v; });
        if (iL.some(function (x) { return x.v.st === 'erro'; })) { icmCarregaLista(true); icmCarregaMes(e.ref.slice(0, 7) + '-01', true); api.toast('Não deu para ler o levantamento do mês, para conferir os km do 08A e do 08B. Tente fechar de novo daqui a pouco.', 7000); return; }
        if (iL.some(function (x) { return x.v.st === 'lendo'; })) { api.toast('Lendo o levantamento do mês… toque em Fechar de novo em instantes.', 5000); return; }
        var pL = msLevPend(e.ref, e.dados, c.itens);
        if (pL.length) {
          api.toast('O ' + pL.map(function (it) { return msLevDe(it).prod; }).join(' e o ') + (pL.length > 1 ? ' medem' : ' mede') + ' mais do que foi levantado. Escolha medir o levantado, ou diga por que manter, antes de fechar.', 8000);
          var eL = f && f.querySelector('#supMsLev' + pL[0].l); if (eL) eL.scrollIntoView({ block: 'center' }); return;
        }
        var fal = []; try { relFaltas(e.ref.slice(0, 7) + '-01', { n: e.n, ref: e.ref.slice(0, 7), fim: String(e.fim || '').slice(0, 10) || artRef().fim }).forEach(function (g) { g[1].forEach(function (i) { if (i.nv === 'erro' && g[0] !== 'Planilha') fal.push('• ' + (i.txt.length > 160 ? i.txt.slice(0, 157) + '…' : i.txt)); }); }); } catch (er0) { if (!window.confirm('Não deu para montar a lista do que falta para a ' + ordinal(e.n) + '. Fechar assim mesmo?')) return; }
        if (fal.length && !window.confirm('Ainda falta para a ' + ordinal(e.n) + ' (página Relatórios):\n\n' + fal.slice(0, 8).join('\n') + (fal.length > 8 ? '\n… e mais ' + (fal.length - 8) : '') + '\n\nFechar assim mesmo?')) return;
        if (!window.confirm('Fechar a ' + ordinal(e.n) + ' (' + refNome(e.ref) + ') com ' + dinheiro(c.total) + '?\n\nAs medições das construtoras marcadas ficam presas a ela (a que chegar depois entra na próxima). Só o Administrador ou o engenheiro reabre.')) return;
        if (Object.keys(e.dados.cop || {}).some(function (l) { return e.dados.cop[l]; }) && !window.confirm('Há quantidades copiadas da ' + ordinal(u.n) + ' que ninguém conferiu (marcadas "confira"). Fechar assim mesmo?')) return;
      }
      var dados = { k: e.dados.k, kr: e.dados.kr || {}, cop: e.dados.cop, sel: e.dados.sel, mao: e.dados.mao, itens: c.itens, citadas: c.citadas, total: c.total, acum: c.acum, extenso: c.extenso };
      var lv0 = msLevVale(e.ref, e.dados, c.itens); if (e.dados.lev) e.dados.lev = lv0; if (Object.keys(lv0).length) dados.lev = lv0;   // v437: a escolha medido × levantado
      var me0 = msMemLimpa(e.dados.mem); if (me0) dados.mem = me0;   // v442
      var p40 = e.n > 46 ? p14Limpa(e.dados.p14x) : null; if (p40) dados.p14x = p40;   // v446
      var oa0 = msOaeLimpa(e.dados.oae); if (oa0) dados.oae = oa0;   // v419 (F1): as OAEs do mês ficam na medição (e, fechada, valem como já medidas)
      if (fechar) {
        // v376 (melhoria 13): o retrato da época, guardado no fechamento: a data de corte e os empenhos do SIAC de cada contrato do P01 naquele dia
        var c13 = relCts('01', e.ref.slice(0, 7) + '-01').filter(function (cid) { return ctX(cid); }), f13 = c13.filter(function (cid) { return !pvDados[cid] && !pvErr[cid]; });
        var e13 = c13.filter(function (cid) { return pvErr[cid] && !retTentou[cid]; });   // (Neon, 4ª) quem deu erro antes: lê de novo uma vez
        if (e13.length) { e13.forEach(function (cid) { retTentou[cid] = 1; delete pvErr[cid]; }); f13 = f13.concat(e13); }
        var x13 = c13.filter(function (cid) { return pvErr[cid]; });
        if (!f13.length && x13.length && !window.confirm('Não deu para ler o empenho do SIAC de ' + x13.map(function (cid) { var cc = ctX(cid); return cc ? relRot(cc) : cid; }).join(', ') + '. Fechar assim mesmo? O retrato da época fica sem o empenho desses contratos.')) return;
        if (f13.length) { f13.forEach(pvCarrega); api.toast('Lendo os empenhos do SIAC para guardar o retrato da ' + ordinal(e.n) + '… toque em Fechar de novo em instantes.', 6000); return; }
        var emp13 = {}; c13.forEach(function (cid) { var x = pvDados[cid] && pvDados[cid].base && pvDados[cid].base.siac && pvDados[cid].base.siac.empenho; if (x) emp13[cid] = x; });
        dados.retrato = { corte: hoje(), em: new Date().toISOString(), por: api.nome(), emp: emp13 };
      }
      var uso = [];
      Object.keys(e.dados.sel).forEach(function (cid) { (e.dados.sel[cid] || []).forEach(function (n) { uso.push({ c: cid, n: n, origem: 'banco' }); }); });
      (e.dados.mao || []).forEach(function (x) { uso.push({ c: x.c, n: x.n, origem: 'mao' }); });
      msGrav = true; desenha('manter');   // v384 (N13): o desenha trava os campos enquanto grava
      var chave0 = msRecChave(), abre0 = msAbre, ses0 = anxSess();   // (Astra, 2ª e 3ª) de quem é a edição e de qual abertura da janela
      // (Astra, 4ª) dono: a mesma janela e a mesma pessoa; mesma: e ainda a mesma edição na tela (sair e voltar cria outra)
      var dono = function () { return abre0 === msAbre && ses0 === anxSess(); }, mesma = function () { return dono() && msR === e; };
      var copia = function () { msRecPoe(chave0, msRecLimpa({ id: Date.now().toString(36) + Math.random().toString(36).slice(2, 6), n: e.n, ref: e.ref, ini: e.ini, fim: e.fim, dados: JSON.parse(JSON.stringify(e.dados)), em: new Date().toISOString() })); };
      // grava primeiro (cria o rascunho ou troca pelo da tela) e, se for para fechar, fecha com a versão que acabou de gravar
      api.medSupGravar(e.n, e.ref, e.ini, e.fim, dados, e.versao).then(function (r) {
        e.versao = r.versao; e.novo = false;
        if (fechar && !mesma()) throw new Error('janela_mudou');   // (Astra, 4ª) não fecha com a credencial de outra pessoa nem de outra edição
        return fechar ? api.medSupFechar(e.n, e.versao, dados, uso) : r;
      }).then(function (r) {
        if (dono()) { msGrav = false; msSolta(); }
        if (!mesma()) return r;   // (Astra, 5ª) a tela de agora não é desta gravação: não relê nem redesenha (a versão nova chega no próximo Salvar)
        msGrav = false; msSujo = false;
        if (fechar) { msLevAb = null; msLevTx = null; msR = null; msD = null; api.toast(ordinal(e.n) + ' fechada: ' + dinheiro(c.total) + '.', 5000); }
        else api.toast('Rascunho da ' + ordinal(e.n) + ' salvo.', 3000);
        msCarrega(true); desenha('manter'); return r;
      }).catch(function (er) {
        var conflito = /conflito/.test(er && er.message || '');
        if (dono()) { msGrav = false; msSolta(); }
        if (!mesma()) {   // outra abertura, outra pessoa ou outra edição na tela: guarda a cópia de quem gravou e não mexe na tela de agora
          if (conflito) copia();
          return;
        }
        if (conflito) {   // v383 (N01): guarda a edição antes de reler a versão do banco
          copia();
          msLevAb = null; msLevTx = null; msR = null; msSujo = false; msD = null; msCarrega(true);   // (Astra, 1ª) sem a medição antiga na tela até a releitura chegar
          api.toast('Outra pessoa gravou a ' + ordinal(e.n) + ' antes. A sua edição ficou guardada: veja o aviso no alto da página.', 8000); desenha('manter'); return;
        }
        api.toast('Não deu: ' + msMsg(er) + '.', 7000); desenha('manter');
      });
    }
    function msSolta() {   // (Astra, 5ª) a gravação acabou: solta os botões e os campos da tela, sem redesenhar
      if (!f || !f.isConnected || pg !== 'medsup') return;
      [].forEach.call(f.querySelectorAll('[data-s="ms-salvar"],[data-s="ms-fechar"],[data-trav-grav]'), function (x) { x.disabled = false; x.removeAttribute('data-trav-grav'); });   // v384: e os campos travados pela gravação
      var st = f.querySelector('.sup-pe .sup-st'); if (st && st.textContent === 'Gravando…') st.textContent = msSujo ? 'Mudanças não salvas' : '';
    }
    function msAcao(a, b) {
      var u = msUlt();
      if (a === 'ms-todos') { msTodos = !msTodos; desenha('manter'); return; }
      if (a === 'ms-xl-monta') { var nX = Number(b.dataset.n), mX = msModLe(nX - 1).v; if (!mX || (msXl && msXl.vai)) return; var aX; try { aX = new File([mX.blob], mX.nome, { type: mX.blob.type }); } catch (eF) { aX = mX.blob; aX.nome = mX.nome; } msExcel(nX, aX); return; }   // v447
      if (a === 'ms-oae-ir') {   // v419: da lista das OAEs (T12), na medição de trabalho (o seletor vai junto)
        ir('medsup'); if (pg !== 'medsup') return;
        var aW = artRef(); if (aW && aW.ref && !relOcupado()) selMed(String(aW.ref).slice(0, 7) + '-01');   // (revisão da v419) com algo sendo montado, o seletor espera, como nos outros lugares
        msOaeAb = api.pode(); desenha('manter');
        setTimeout(function () { var s0 = f && f.querySelector('#supMsOae'); if (s0) s0.scrollIntoView({ block: 'start' }); }, 60); return;
      }
      if (a === 'ms-reler') { if (msVai) return; msErr = ''; msD = null; msCarrega(true); desenha('manter'); return; }   // v383: quem só consulta também tenta de novo
      if (a === 'ms-lev-rele') { icmCarregaLista(true); if (b.dataset.i) icmCarregaMes(b.dataset.i, true); desenha('manter'); return; }   // v438: quem só consulta também tenta de novo
      if (!api.pode()) return;
      if (msGrav && a !== 'ms-salvar' && a !== 'ms-fechar') { api.toast('Gravando a medição: espere terminar.', 3000); return; }   // v384 (N13)
      if (a === 'ms-oae-ab') { msOaeAb = !msOaeAb; if (msOaeAb) msOaeCarrega(); desenha('manter'); return; }   // v419 (F1)
      if (a === 'ms-oae-rele') { msOaeCand = null; msOaeErr = ''; msOaeCarrega(true); desenha('manter'); return; }
      if (a === 'ms-p14-tira' || a === 'ms-p14-nada') {   // v446
        var eP = msEdita(); if (!eP || eP.n <= 46) return;
        var nP = p14Copia(eP), kP = b.dataset.k;
        if (a === 'ms-p14-nada') { nP = { '14C': [], '14D': [], '14E': [], ok: 1 }; p14Muda(eP, nP, P14_K); }
        else { if (!nP[kP]) return; nP[kP] = nP[kP].filter(function (y) { return y[0] !== b.dataset.v; }); p14Muda(eP, nP, [kP]); }
        desenha('manter'); return;
      }
      if (a === 'ms-oae-tira') { msOaeMarca(b.dataset.t, b.dataset.v, false); return; }
      if (a === 'ms-regra') { var er = msEdita(); if (er && er.dados.kr) { delete er.dados.kr[b.dataset.l]; msSujo = true; desenha('manter'); } return; }
      if (a === 'ms-lev-icm') { var eI = msEdita(); if (eI) selMed(eI.ref.slice(0, 7) + '-01'); ir('icm'); return; }
      if (a === 'ms-mem-mais' || a === 'ms-mem-tira') {   // v442
        var eM = msEdita(); if (!eM || !api.pode() || msGrav) return;
        var xM = msMemObj(eM, b.dataset.c); if (a === 'ms-mem-mais') xM.li.push({ e: '' }); else xM.li.splice(Number(b.dataset.i), 1);
        msSujo = true; desenha('manter');
        if (a === 'ms-mem-mais') { var nI = f && f.querySelector('[data-msd="e|' + b.dataset.c + '|' + (xM.li.length - 1) + '"]'); if (nI) nI.focus(); }
        return;
      }
      if (a === 'ms-lev-nao') { msLevAb = null; msLevTx = null; desenha('manter'); return; }
      if (a === 'ms-lev-mot') { msLevAb = Number(b.dataset.l); msLevTx = null; desenha('manter'); var tL = f && f.querySelector('textarea[data-msl="' + b.dataset.l + '"]'); if (tL) tL.focus(); return; }
      if (a === 'ms-lev-med' || a === 'ms-lev-ok') {
        var eL = msEdita(), lL = b.dataset.l, iT = eL && u && msConta(u, eL.dados).itens.filter(function (x) { return String(x.l) === lL; })[0], vL = iT && msLev(eL.ref, iT);
        if (!vL || (vL.st !== 'ok' && vL.st !== 'sem')) return;
        eL.dados.lev = eL.dados.lev || {};
        if (a === 'ms-lev-med') { eL.dados.kr = eL.dados.kr || {}; eL.dados.kr[lL] = vL.km; eL.dados.lev[lL] = { esc: 'lev', km: vL.km, k: vL.km }; }
        else {
          var tM = f.querySelector('textarea[data-msl="' + lL + '"]'), mM = String(tM ? tM.value : '').replace(/\s+/g, ' ').trim();
          if (mM.length < 5) { api.toast('Escreva o motivo: ele vai para o texto do relatório.', 4000); if (tM) tM.focus(); return; }
          eL.dados.lev[lL] = { esc: 'manter', km: vL.km, k: iT.k, mot: mM.slice(0, 400) };
        }
        msLevAb = null; msLevTx = null; msSujo = true; desenha('manter'); return;
      }
      if (a === 'ms-rec-usar') {   // v383 (N01)
        if (msGrav || msVai || !msD) { api.toast('Espere terminar de gravar ou de ler a medição.', 4000); return; }
        var rc = msRecLista().filter(function (x) { return x.id === b.dataset.id; })[0], er0 = msEdita();
        if (!rc || !er0 || er0.n !== rc.n || er0.novo) { api.toast('A ' + (rc ? ordinal(rc.n) : 'medição') + ' não está mais em rascunho.', 5000); desenha('manter'); return; }
        if (msSujo && !window.confirm('Você já mudou a tela depois do aviso. Usar a edição guardada troca essas mudanças. Continuar?')) return;
        msLevAb = null; msLevTx = null; er0.dados = msUneMao(JSON.parse(JSON.stringify(rc.dados))); if (rc.ini) er0.ini = rc.ini; if (rc.fim) er0.fim = rc.fim;
        msOaeLe = {};   // (Neon, v419) leitura de área pendente não cai na edição recuperada
        var dupR = msOaeDup(er0.dados.oae); if (dupR.length) { var usR = msOaeUsadas(), oR = msOaeLimpa(er0.dados.oae); oR.p09 = oR.p09.filter(function (x) { return !usR['p09|' + x.k]; }); oR.p14 = oR.p14.filter(function (x) { return !usR['p14|' + x.k + '|' + x.id]; }); er0.dados.oae = msOaeLimpa(oR); if (!er0.dados.oae) delete er0.dados.oae; api.toast('Saíram da edição guardada (já entraram numa medição fechada): ' + dupR.join('; ') + '.', 8000); }
        msRecTira(rc.id); msSujo = true; api.toast('A sua edição voltou para a tela. Confira e toque em Salvar rascunho.', 6000); desenha('manter'); return;
      }
      if (a === 'ms-rec-desc') { if (!window.confirm('Descartar a sua edição guardada? Ela não volta mais.')) return; msRecTira(b.dataset.id); desenha('manter'); return; }
      if (a === 'ms-novo' && u) { msLevAb = null; msLevTx = null; msR = msNovoRasc(u); msSujo = true; if (!selMed(msR.ref + '-01')) { mesSel = msR.ref + '-01'; mesAuto = true; } desenha('manter'); }   // v389 (Neon): o seletor vai junto para a seguinte
      else if (a === 'ms-salvar') msGrava(false);
      else if (a === 'ms-fechar') msGrava(true);
      else if (a === 'ms-descartar') {
        var e = msEdita();
        if (!e || !window.confirm('Descartar o rascunho da ' + ordinal(e.n) + '? O que foi preenchido se perde.')) return;
        api.medSupDescartar(e.n, e.versao).then(function () { msR = null; msSujo = false; msLevAb = null; msLevTx = null; msCarrega(true); api.toast('Rascunho descartado.'); }, function (er) { api.toast('Não deu: ' + msMsg(er) + '.', 6000); });
      } else if (a === 'ms-reabrir' && u && podeReabrir() && msFechadas() > 1) {
        var ent = pacEntregue(u.n); if (ent) { api.toast('A ' + ordinal(u.n) + ' já foi entregue (processo ' + ent.processo + '): não reabre.', 6000); return; }   // v373 (F5)
        var mot = window.prompt('Reabrir a ' + ordinal(u.n) + ' (' + refNome(u.ref) + '). Por quê? (fica registrado)');
        if (!mot || !mot.trim()) return;
        api.medSupReabrir(u.n, mot.trim()).then(function () { msR = null; msLevAb = null; msLevTx = null; msCarrega(true); api.toast(ordinal(u.n) + ' reaberta.'); }, function (er) { api.toast('Não deu: ' + msMsg(er) + '.', 6000); });
      } else if (a === 'ms-mao-add') {
        var e2 = msEdita(), cs = f.querySelector('[data-msm="c"]'), ns = f.querySelector('[data-msm="n"]'), nt = String(ns && ns.value || '').trim(), n = /^\d{1,6}$/.test(nt) ? Number(nt) : 0;   // (Astra, 4ª) "1,5" não vira 15
        if (!e2 || !cs || !(n > 0 && n <= 999999)) { api.toast('Escolha o contrato e o número da medição (de 1 a 999999).', 4000); return; }
        if (msUsada(cs.value, n)) { api.toast('Essa medição já entrou na ' + ordinal(msUsada(cs.value, n).sup) + '.', 5000); return; }
        if ((e2.dados.sel[cs.value] || []).indexOf(n) >= 0 || (e2.dados.mao || []).some(function (x) { return x.c === cs.value && x.n === n; })) return;
        (e2.dados.mao = e2.dados.mao || []).push({ c: cs.value, n: n }); msSujo = true; desenha('manter');
      } else if (a === 'ms-mao-del') {
        var e3 = msEdita(); e3.dados.mao = (e3.dados.mao || []).filter(function (x) { return !(x.c === b.dataset.c && x.n === Number(b.dataset.n)); }); msSujo = true; desenha('manter');
      }
    }
    function msCampo(t) {
      var e = msEdita();
      if (!e || !api.pode() || msGrav) return;   // v384 (N13)
      if (t.hasAttribute('data-mss')) {
        var p = t.getAttribute('data-mss').split('|'), l = e.dados.sel[p[0]] = (e.dados.sel[p[0]] || []).filter(function (x) { return x !== Number(p[1]); });
        if (t.checked && (e.dados.mao || []).some(function (x) { return x.c === p[0] && x.n === Number(p[1]); })) {   // v389 (N12): a mesma medição já estava à mão: fica só a do banco
          e.dados.mao = e.dados.mao.filter(function (x) { return !(x.c === p[0] && x.n === Number(p[1])); }); api.toast('A ' + Number(p[1]) + 'ª de ' + ctCurto(p[0]) + ' estava juntada à mão: agora entra a do banco (uma vez só).', 5000);
        }
        if (t.checked) l.push(Number(p[1]));
        l.sort(function (a, b) { return a - b; });
        msSujo = true; desenha('manter'); return;
      }
      if (t.hasAttribute('data-p14c') || t.hasAttribute('data-p14q') || t.hasAttribute('data-p14l')) { p14Campo(t, e); return; }   // v446
      if (t.hasAttribute('data-mso9')) { msOaeMarca('p09', t.getAttribute('data-mso9'), t.checked); return; }   // v419 (F1)
      if (t.hasAttribute('data-mso14')) { msOaeMarca('p14', t.getAttribute('data-mso14'), t.checked); return; }
      if (t.hasAttribute('data-mso')) {
        var ou = msUlt(), oi = ou && Number(t.value), ot = t.getAttribute('data-mso') === 'l09' ? 'p09' : 'p14';
        if (!ou || !msOaeLinhas(ou.dados.itens, ot).some(function (b) { return b.l === oi; })) return;
        var oo = msOaeObj(e);
        oo[t.getAttribute('data-mso')] = oi; if ((ot === 'p09' ? oo.p09 : oo.p14).length) { var nd = msOaeTiraDigitado(e, ot, ou.dados.itens); if (nd) api.toast('O número digitado à mão no ' + (ot === 'p09' ? 'P09' : 'P14A') + ' saiu: agora vale o das OAEs do mês.', 5000); }
        msSujo = true; desenha('manter'); return;
      }
      if (t.hasAttribute('data-msr')) {   // v342: quantidade de regra fixa mudada no mês (medição parcial, trecho que mudou)
        var lr = t.getAttribute('data-msr'), vr = kmN(t.value), it0 = (msUlt().dados.itens || []).filter(function (b) { return String(b.l) === lr; })[0], rg0 = it0 && msRegra(it0);
        if (!rg0) return;
        if (vr == null || !isFinite(vr) || vr < 0) { api.toast('Quantidade inválida: use número com vírgula (ex.: 0,5).', 4000); return; }
        e.dados.kr = e.dados.kr || {};
        if (Math.abs(vr - rg0[1](e.dados.sel || {}, e.dados)) < 1e-9) delete e.dados.kr[lr]; else e.dados.kr[lr] = vr;
        msSujo = true; return;
      }
      if (t.hasAttribute('data-msd')) {   // v442: memórias por demanda
        var pd = t.getAttribute('data-msd').split('|'), xd = msMemObj(e, pd[1]);
        if (pd[0] === 't') xd.t = String(t.value || '').slice(0, 600);
        else {
          var ld = xd.li[Number(pd[2])]; if (!ld) return;
          if (pd[0] === 'e') ld.e = String(t.value || '').slice(0, 300);
          else { var qd = kmN(t.value); if (qd != null && (!isFinite(qd) || qd < 0)) { api.toast('Quantidade inválida: use número com vírgula (ex.: 0,5).', 4000); return; } if (qd == null) delete ld.q; else ld.q = qd; }
        }
        msSujo = true; return;
      }
      if (t.hasAttribute('data-msp')) {   // v342: período da medição editável
        var pk = t.getAttribute('data-msp'), pv = String(t.value || '').slice(0, 10);
        if (!/^\d{4}-\d{2}-\d{2}$/.test(pv)) return;
        var ni = pk === 'ini' ? pv : e.ini, nf = pk === 'fim' ? pv : e.fim;
        if (ni > nf) { api.toast('O início do período ficou depois do fim.', 4000); return; }
        e.ini = ni; e.fim = nf; msSujo = true; return;
      }
      if (t.hasAttribute('data-msk')) {
        var ln = t.getAttribute('data-msk'), v = kmN(t.value), bK = (msUlt().dados.itens || []).filter(function (b) { return String(b.l) === ln; })[0];
        if (bK && msOaeProdTem(e.dados, bK)) { t.value = ''; return; }   // (Neon, v419) o produto vem das OAEs do mês
        if (v != null && !isFinite(v)) return;
        if (v == null || v === 0) delete e.dados.k[ln]; else e.dados.k[ln] = v;
        delete e.dados.cop[ln]; msSujo = true;
      }
    }
    // v389 (Neon, 2ª): sair da Nossa medição larga a edição; se era a seguinte começada só na tela, o mês automático volta para a de trabalho
    function msLarga() { var novo = !!(msR && msR.novo); msR = null; msSujo = false; msLevAb = null; msLevTx = null; if (!msOaeVai) { msOaeCand = null; msOaeDuas = {}; } if (novo && mesAuto) mesSel = mesPadrao(); }   // (Neon, 2ª) ao voltar, a medida escolhida na OAE já aparece
    function msSai() { return !msSujo || window.confirm('A medição tem mudanças não salvas. Sair sem salvar?'); }

    // ---------------- previsto e realizado (v314): a tabela "valores previstos e realizados" e a Curva S de cada contrato do Produto 02.
    // Previsto do mês = PI ÷ prazo em meses (pedido de 08/12: "como na 46ª", 558 = R$ 54.649.000 ÷ 36). PI e prazo vêm do SIAC (os vigentes,
    // com os aditivos); quem edita pode trocar os dois (ficha.prevPi e ficha.prevMeses, com histórico como os outros campos da ficha).
    // Executado e reajuste de cada medição: os do SIAC que já estão nas Medições do site (med_mp.dados.siac: pi, reaj, total).
    var pvDados = {}, pvErr = {}, pvVai = {};
    var PV_COLS = ['MEDIÇÃO Nº', 'PERÍODO', 'PREVISTO', 'PREVISTO ACUMULADO', 'EXECUTADO', 'EXECUTADO ACUMULADO', 'REAJUSTAMENTO DO MÊS', 'AJUSTE CONTRATUAL', 'REAJUSTAMENTO ACUMULADO', 'TOTAL', 'TOTAL ACUMULADO'];
    // v315: a tabela sai no formato das que a equipe cola no Produto 01 (imagem do Excel com a faixa cinza do contrato), até a medição escolhida,
    // e o BDP (as seis últimas notas processadas no SIAC, como no Volume 1). Os títulos são os da 46ª; quem edita troca na tela (ficha.tabTit)
    var PV_TODOS = ['ct-393'].concat(SUP_CTS), pvAte = {}, pvMesFalta = {};
    var TAB_TIT = window.SUP_TAB_TIT;
    function ctX(id) { if (id === 'ct-393') return api.sup393 ? api.sup393() : null; return ct(id); }
    function pvTit(c) {
      var t = val(c, 'tabTit');
      if (t) return t;
      if (TAB_TIT[c.id]) return TAB_TIT[c.id];
      return ('CONSTRUÇÃO - ' + (c.lote || 'LOTE ÚNICO') + ' - DNIT/PA - ' + (c.executora || '') + ' - CONTRATO ' + (c.numero || api.ctNumero(c))).toUpperCase();
    }
    function rs(v) { if (typeof v !== 'number' || !isFinite(v)) return ''; var t = dinheiro(Math.abs(v)); return v < 0 && Math.abs(v) >= 0.005 ? '-' + t : t; }
    function pvAteN(cid, ls) { var a = pvAte[cid], u = ls.length ? ls[ls.length - 1].n : 0; return a && ls.some(function (x) { return x.n === a; }) ? a : u; }
    function pvBdp(r, ate) {
      return ((r && r.mps) || []).map(function (x) {
        var d = x.dados || {}, s = d.siac || {}, b = s.bdp, md = d.med || {};
        return b && typeof b.nota === 'number' && x.n <= ate ? { n: x.n, ref: md.ref || String(s.inicio || '').slice(0, 7), nota: b.nota, sei: b.sei || b.sei_fiscal || '', fiscal: !b.sei && !!b.sei_fiscal, formato: b.formato || '' } : null;
      }).filter(Boolean).slice(-6);
    }
    // modelo de tabela (o mesmo para copiar em HTML e para a imagem): colunas em px e células com linha/coluna/expansão
    function pvModFin(c, ls) {
      var pi = c.id === 'ct-393' ? '(PREÇO INICIAL)' : '(PI)', cz = '#D9D9D9', ce = '#ADAAAA';
      var cel = [{ r: 0, c: 0, cs: 11, t: pvTit(c), b: 1, fill: ce }, { r: 1, c: 0, cs: 11, t: 'ACOMPANHAMENTO FINANCEIRO CONTRATUAL', b: 1, fill: cz },
        { r: 2, c: 0, rs: 2, t: 'MEDIÇÃO Nº', b: 1 }, { r: 2, c: 1, rs: 2, t: 'PERÍODO', b: 1 }, { r: 2, c: 2, cs: 2, t: 'VALORES PREVISTOS ' + pi, b: 1 },
        { r: 2, c: 4, cs: 2, t: 'VALORES EXECUTADOS ' + pi, b: 1 }, { r: 2, c: 6, cs: 3, t: 'REAJUSTAMENTO', b: 1 }, { r: 2, c: 9, rs: 2, t: 'TOTAL', b: 1 }, { r: 2, c: 10, rs: 2, t: 'TOTAL ACUMULADO', b: 1 }];
      ['PREVISTO', 'PREVISTO ACUMULADO', 'EXECUTADO', 'EXECUTADO ACUMULADO', 'MÊS', 'AJUSTE CONTRATUAL', 'ACUMULADO'].forEach(function (t, i) { cel.push({ r: 3, c: 2 + i, t: t, b: 1 }); });
      ls.forEach(function (x, i) {
        [String(x.n), mesNome(x.ref + '-01', true), rs(x.prev), rs(x.acP), rs(x.e), rs(x.acE), rs(x.rj), rs(x.aj), rs(x.acR), rs(x.t), rs(x.acT)].forEach(function (t, k) { cel.push({ r: 4 + i, c: k, t: t, al: k < 2 ? 'c' : 'r' }); });
      });
      var h = [30, 20, 20, 34].concat(ls.map(function () { return 18; }));
      return { w: [64, 60, 104, 128, 104, 132, 96, 92, 112, 100, 120], h: h, cel: cel };
    }
    function pvModBdp(c, l) {
      var cel = [{ r: 0, c: 0, cs: 4, t: pvTit(c), b: 1, fill: '#ADAAAA' }, { r: 1, c: 0, cs: 4, t: 'BOLETIM DE DESEMPENHO PARCIAL - SEIS ÚLTIMAS MEDIÇÕES PROCESSADAS NO SIAC', b: 1, fill: '#D9D9D9' },
        { r: 2, c: 0, t: 'MÊS', b: 1 }, { r: 2, c: 1, t: 'MEDIÇÃO Nº', b: 1 }, { r: 2, c: 2, t: 'NOTA (BDP)', b: 1 }, { r: 2, c: 3, t: 'BOLETIM DE DESEMPENHO PARCIAL SEI Nº', b: 1 }];
      l.forEach(function (x, i) { [mesNome(x.ref + '-01', true), x.n + 'ª', x.nota.toFixed(2).replace('.', ','), String(x.sei)].forEach(function (t, k) { cel.push({ r: 3 + i, c: k, t: t, al: 'c' }); }); });
      var med = l.length ? l.reduce(function (a, x) { return a + x.nota; }, 0) / l.length : null, rf = 3 + l.length;
      cel.push({ r: rf, c: 0, cs: 2, t: 'NOTA MÉDIA', b: 1, fill: '#D9D9D9' }, { r: rf, c: 2, t: med != null ? med.toFixed(2).replace('.', ',') : '', b: 1, al: 'c', fill: '#D9D9D9' }, { r: rf, c: 3, t: '', fill: '#D9D9D9' });
      return { w: [100, 100, 100, 260], h: [30, 22, 34].concat(l.map(function () { return 20; })).concat([22]), cel: cel };
    }
    function modHtml(m) {
      var px = function (n) { return Math.round(n * 0.75) + 'pt'; }, s = '<table style="border-collapse:collapse;font-family:Calibri,Arial,sans-serif;font-size:9pt;color:#000">';
      s += '<colgroup>' + m.w.map(function (w) { return '<col style="width:' + px(w) + '">'; }).join('') + '</colgroup>';
      m.h.forEach(function (h, r) {
        s += '<tr style="height:' + px(h) + '">' + m.cel.filter(function (x) { return x.r === r; }).sort(function (a, b) { return a.c - b.c; }).map(function (x) {
          return '<td' + (x.cs > 1 ? ' colspan="' + x.cs + '"' : '') + (x.rs > 1 ? ' rowspan="' + x.rs + '"' : '') + ' style="border:0.5pt solid #000;padding:1pt 3pt;white-space:' + (x.al === 'l' ? 'normal' : 'nowrap') + ';vertical-align:middle;text-align:' +
            (x.al === 'r' ? 'right' : x.al === 'l' ? 'left' : 'center') + (x.b ? ';font-weight:bold' : '') + (x.cor ? ';color:' + x.cor : '') + (x.vert ? ';writing-mode:vertical-rl;transform:rotate(180deg);font-size:7pt;padding:2pt 0' : '') + ';background:' + (x.fill || '#FFFFFF') + '">' + (x.img && window.SUP_LOGOS && window.SUP_LOGOS[x.img] ? '<img alt="" src="' + window.SUP_LOGOS[x.img].src + '" style="height:30pt;float:' + (x.ia === 'r' ? 'right' : 'left') + '">' : '') + esc(x.t).replace(/\n/g, '<br>') + '</td>';
        }).join('') + '</tr>';
      });
      return s + '</table>';
    }
    function modTsv(m) {
      return m.h.map(function (h, r) {
        var l = [], k; for (k = 0; k < m.w.length; k++) l.push('');
        m.cel.forEach(function (x) { if (x.r === r) l[x.c] = x.t; });
        return l.join('\t');
      }).join('\n');
    }
    // a imagem desenhada direto no canvas (o Word e o celular recebem um PNG igual ao que a equipe cola hoje)
    function modPng(m, nome, msg) {
      var E = 2, W = m.w.reduce(function (a, b) { return a + b; }, 0), H = m.h.reduce(function (a, b) { return a + b; }, 0);
      var xs = [0], ys = [0], i; for (i = 0; i < m.w.length; i++) xs.push(xs[i] + m.w[i]); for (i = 0; i < m.h.length; i++) ys.push(ys[i] + m.h[i]);
      var cv = document.createElement('canvas'); cv.width = (W + 2) * E; cv.height = (H + 2) * E;
      var g = cv.getContext('2d'); g.scale(E, E); g.translate(1, 1); g.fillStyle = '#fff'; g.fillRect(-1, -1, W + 2, H + 2); g.textBaseline = 'middle';
      m.cel.forEach(function (x) {
        var x0 = xs[x.c], x1 = xs[x.c + (x.cs || 1)], y0 = ys[x.r], y1 = ys[x.r + (x.rs || 1)];
        g.fillStyle = x.fill || '#fff'; g.fillRect(x0, y0, x1 - x0, y1 - y0);
        g.strokeStyle = '#000'; g.lineWidth = 0.8; g.strokeRect(x0 + 0.4, y0 + 0.4, x1 - x0 - 0.8, y1 - y0 - 0.8);
        var tam = 12, t = String(x.t || ''); g.fillStyle = '#000';
        do { g.font = (x.b ? 'bold ' : '') + tam + 'px Calibri, Carlito, Arial, sans-serif'; tam -= 0.5; } while (tam > 7 && x.r > 0 && g.measureText(t).width > x1 - x0 - 6 && t.indexOf(' ') < 0);
        var lin = [t];
        if (g.measureText(t).width > x1 - x0 - 6 && t.indexOf(' ') > 0) {   // cabeçalho comprido: quebra em duas linhas
          var p = t.split(' '), a = '', k2;
          for (k2 = 0; k2 < p.length; k2++) { var tt = a ? a + ' ' + p[k2] : p[k2]; if (g.measureText(tt).width > x1 - x0 - 6 && a) break; a = tt; }
          lin = [a, p.slice(k2).join(' ')];
        }
        var cy = (y0 + y1) / 2, dl = 13;
        lin.forEach(function (s, j) {
          var yy = cy + (j - (lin.length - 1) / 2) * dl;
          if (x.al === 'r') { g.textAlign = 'right'; g.fillText(s, x1 - 4, yy); } else { g.textAlign = 'center'; g.fillText(s, (x0 + x1) / 2, yy); }
        });
      });
      cv.toBlob(function (b) { if (b) api.salvarArq(nome.replace(/[\/\\:*?"<>|]/g, '-') + '.png', b, msg); else api.toast('Não foi possível montar a imagem.', 5000); }, 'image/png');
    }
    function modCopiar(m, msg) {
      var fe = api.copiarHtml || function (h, t) { return api.copiar(t); };
      fe(modHtml(m), modTsv(m)).then(function () { api.toast(msg, 4500); }, function () { api.toast('Não foi possível copiar neste aparelho. Use "Baixar a imagem".', 5000); });
    }
    function pvCarrega(cid) {
      if (pvDados[cid] || pvVai[cid] || pvErr[cid] || !api.medLer) return;   // v370: com erro, só lê de novo pelo "Tentar de novo" (sem laço de redesenho)
      var req = {}; pvVai[cid] = req; pvErr[cid] = '';   // (Neon, 2ª) a resposta de uma leitura antiga não sobrescreve a nova
      api.medLer(cid).then(function (r) { if (pvVai[cid] === req) pvDados[cid] = r || { mps: [] }; }, function (e) { if (pvVai[cid] === req) pvErr[cid] = String((e && e.message) || e || 'erro'); })
        .then(function () { if (pvVai[cid] !== req) return; pvVai[cid] = false; anxDfpMemo = {};
          var sl = f && f.isConnected && f.querySelector('.sup-ss-lendo[data-cid="' + cid + '"], .sup-ss-erro[data-cid="' + cid + '"]'); if (sl) { var rT = mesRow(cid, mesSel); sl.outerHTML = ssHtml(cid, mesR ? mesR.textos : rT && rT.dados && rT.dados.textos, !!mesR); var so = f.querySelector('[data-mt="oaeTeve"]'), soL = so && so.closest('label'); if (soL && mesR && !f.querySelector('#ssOae-' + cid)) soL.insertAdjacentHTML('afterend', ssOae(cid)); } /* v376/v434: só o quadro do SIAC, sem redesenhar o que está sendo digitado */ if (f && f.isConnected && (pg === 'prev:' + cid || pg === 'prev' || pg === 'siac' || (pg.indexOf('rel:') === 0 && !sujo) || anxNaTela() || pg === 'rel' || pg === 'painel' || pg === 'dmes' || (!sujo && !eqR && !mesR && !msSujo))) desenha('manter'); });
    }
    function pvMeses(ini, fim) { var d = Number(dias(ini, fim)); return d > 0 ? Math.max(1, Math.round(d / 30.4375)) : 0; }   // 558: 1.095 dias = 36 meses
    // v386 (N07): o ponto só é de milhar quando há vírgula ou mais de um ponto em grupos de 3; "1250.75" é decimal; "1.250" (sem vírgula) é ambíguo e é recusado
    function pvNum(t) {
      var s = String(t == null ? '' : t).trim().replace(/^R\$\s*/, ''); if (!s) return null;   // (Astra, v386) R$ só no começo; espaço no meio não vale
      if (!/^-?[\d.,]+$/.test(s)) return NaN;
      if (/,/.test(s)) { if ((s.match(/,/g) || []).length > 1 || /,\d{3,}$/.test(s) || (/\./.test(s) && !/^-?\d{1,3}(\.\d{3})+,\d{0,2}$/.test(s))) return NaN; s = s.replace(/\./g, '').replace(',', '.'); }   // (Neon, v386) centavos: 1 ou 2 casas
      else if ((s.match(/\./g) || []).length > 1) { if (!/^-?\d{1,3}(\.\d{3})+$/.test(s)) return NaN; s = s.replace(/\./g, ''); }
      else if (/\.\d{3,}$/.test(s)) return NaN;   // (Astra, v386) ponto decimal só com 1 ou 2 casas
      var n = Number(s); return isFinite(n) ? n : NaN;
    }
    function pvParam(c, r) {
      var fx = (r && r.base && r.base.siac && r.base.siac.ficha) || {}, mps = (r && r.mps) || [], s0 = (mps[0] && mps[0].dados && mps[0].dados.siac) || {};
      var ini = prazo(c, 'ini') || s0.inicio || '', fim = prazo(c, 'exec') || fx.termino_execucao || '';
      var piS = pvPi(c); if (piS == null && fx.pi_vigente != null && isFinite(Number(fx.pi_vigente))) piS = Number(fx.pi_vigente);
      var mS = pvMeses(ini, fim), piC = pvNum(val(c, 'prevPi')), mC = pvNum(val(c, 'prevMeses'));
      var okP = piC != null && isFinite(piC) && piC > 0, okM = mC != null && isFinite(mC) && mC >= 1;
      var pi = okP ? piC : piS, m = okM ? Math.round(mC) : mS;
      return { ini: ini, fim: fim, piS: piS, mS: mS, pi: pi, m: m, piC: okP, mC: okM, mensal: pi && m ? r2(pi / m) : null, ajs: pvAjustes(val(c, 'prevAjustes')).m };
    }
    // v375 (Neon, melhoria 1): o SIAC lido pelo site não traz o ajuste contratual da medição (no 393 a 34ª tem −R$ 70.321,44 no relatório enviado
    // e o site saía sem ele); quem edita escreve "34: -70.321,44; 40: 1.000,00" e o ajuste entra na coluna de reajuste/ajuste, com histórico na ficha
    // (Neon, fase A) valor em reais sem ambiguidade: 70.321,44 · 70321,44 · 70321.44 (ponto com 1 ou 2 casas = decimal); o resto é recusado
    function pvMoeda(t) {
      var x = String(t == null ? '' : t).replace(/R\$|\s/g, '').replace(/\u2212/g, '-');
      if (/^-?\d{1,3}(\.\d{3})*(,\d{1,2})?$/.test(x) || /^-?\d+(,\d{1,2})?$/.test(x)) return Number(x.replace(/\./g, '').replace(',', '.'));
      if (/^-?\d+\.\d{1,2}$/.test(x)) return Number(x);
      return NaN;
    }
    function pvAjustes(t) {
      var m = {}, ruim = [];
      String(t || '').split(/[;\n]+/).forEach(function (p) {
        p = p.trim(); if (!p) return;
        var x = /^(\d+)\s*[ªa]?\s*[:=]\s*(.+)$/i.exec(p), v = x ? pvMoeda(x[2]) : NaN;
        if (!x || v == null || !isFinite(v)) { ruim.push(p); return; }
        m[Number(x[1])] = r2((m[Number(x[1])] || 0) + v);
      });
      return { m: m, ruim: ruim };
    }
    // o PI que anda com o fim da execução: o último confirmado na lista de valores do contrato (419: "PI com o TA de renovação", que vai até 2028),
    // fora o "PI + reajuste"; o que está só previsto (437: "PI com a 6ª etapa") não entra
    function pvPi(c) {
      var r = null;
      (Array.isArray(c.valores) ? c.valores : []).forEach(function (x) { if (x && x.sit === 'conf' && typeof x.valor === 'number' && /^PI(\s|$)/i.test(String(x.rotulo || '').trim()) && !/reajuste/i.test(x.rotulo)) r = x.valor; });
      return r;
    }
    function pvMesRef(ini, i) { var m = /^(\d{4})-(\d{2})/.exec(ini || ''); if (!m) return ''; var t = Number(m[1]) * 12 + Number(m[2]) - 1 + i; return Math.floor(t / 12) + '-' + String(t % 12 + 1).padStart(2, '0'); }
    function pvLinhas(r, p) {
      var acP = 0, acE = 0, acR = 0, acT = 0;
      return ((r && r.mps) || []).map(function (x, i) {
        var d = x.dados || {}, s = d.siac || {}, md = d.med || {}, ref = md.ref || String(s.inicio || '').slice(0, 7);
        var e = Number(s.pi != null ? s.pi : md.total) || 0, rj = Number(s.reaj) || 0, tot = s.total != null ? Number(s.total) : e + rj;
        var aj = r2(tot - e - rj + ((p.ajs && p.ajs[x.n]) || 0)), prev = p.mensal != null && i < p.m ? p.mensal : 0, t = r2(e + rj + aj);
        acP = r2(acP + prev); acE = r2(acE + e); acR = r2(acR + rj + aj); acT = r2(acT + t);
        return { n: x.n, ref: ref, prev: prev, acP: acP, e: e, acE: acE, rj: rj, aj: aj, ajM: !!(p.ajs && p.ajs[x.n]), acR: acR, t: t, acT: acT, proc: String(s.processado || '').slice(0, 10) };
      });
    }
    function pct(v) { return isFinite(v) ? (v * 100).toFixed(1).replace('.', ',') + '%' : '—'; }
    function prevPg() {
      var cs = pvTodos().map(ctX).filter(Boolean);
      if (!pvDados['ct-393'] && !pvErr['ct-393']) pvCarrega('ct-393');   // o 393 não tem PI nem prazo no cadastro: vêm do SIAC das medições dele
      var lin = cs.map(function (c) {
        var p = pvParam(c, pvDados[c.id]);
        return '<tr data-s="pg" data-v="prev:' + esc(c.id) + '" tabindex="0"><td><span class="sup-ct"><i style="background:' + api.ctCor(c) + '"></i><b>' + esc(api.ctNumero(c)) + '</b></span><small>' + esc(api.ctNome(c)) + '</small></td>' +
          '<td class="n">' + (p.pi ? dinheiro(p.pi) : '<em class="sup-falta">sem PI</em>') + (p.piC ? '<small>editado</small>' : '') + '</td>' +
          '<td class="n">' + (p.m ? p.m + ' meses' : '<em class="sup-falta">sem prazo</em>') + (p.mC ? '<small>editado</small>' : '') + '</td>' +
          '<td class="n"><b>' + (p.mensal != null ? dinheiro(p.mensal) : '—') + '</b></td><td class="n">' + esc(dBr(p.ini)) + ' a ' + esc(dBr(p.fim)) + '</td></tr>';
      }).join('');
      return tit('Previsto e realizado', 'A tabela "acompanhamento financeiro contratual" de cada contrato (Produto 01 e Produto 02), a Curva S e as notas do BDP. ' +
        'O previsto do mês é o <b>PI dividido pelo prazo em meses</b>, como na 46ª; o executado e o reajuste são os do SIAC, das Medições do site. Toque num contrato para ver, escolher até qual medição e copiar ou baixar no formato do relatório.') +
        '<p class="sup-desliza">Deslize a tabela para o lado para ver todas as colunas.</p><div class="sup-tab sup-fix1"><table><thead><tr><th>Contrato</th><th class="n">PI</th><th class="n">Prazo</th><th class="n">Previsto por mês</th><th class="n">Execução</th></tr></thead><tbody>' + lin + '</tbody></table></div>' +
        '<p class="sup-nota">PI e prazo são os últimos confirmados no site, já com os aditivos (os mesmos da ficha e da lista mestra). Se precisar de outro (o PI inicial, por exemplo), abra o contrato e troque: o site guarda quem trocou e quando.</p>';
    }
    function prevCt(cid) {
      var c = ctX(cid);
      if (!c) return tit('Previsto e realizado', 'Contrato não encontrado.');
      var volta = '<button type="button" class="btn" data-s="pg" data-v="prev">‹ Contratos</button>', r = pvDados[cid];
      pvCarrega(cid);
      var cab = tit(api.ctNumero(c) + ' · previsto e realizado', esc(api.ctNome(c) + (c.executora ? ' · ' + c.executora : '')), volta);
      if (!r) return cab + '<p class="sup-nota">' + (pvErr[cid] ? 'Não foi possível ler as medições: ' + esc(pvErr[cid]) + ' <button type="button" class="btn small" data-s="pv-de-novo" data-cid="' + esc(cid) + '">Tentar de novo</button>' : 'Lendo as medições do contrato…') + '</p>';
      var p = pvParam(c, r), ls = pvLinhas(r, p), ed = api.pode(), u = ls[ls.length - 1];
      var par = '<div class="sup-grid sup-pv-par">' +
        '<div class="sup-f' + (ed ? '' : ' ro') + '"><label for="pv-pi">PI usado no previsto</label>' + (ed ? '<input id="pv-pi" data-pv="pi" type="text" inputmode="decimal" value="' + esc(p.piC ? val(c, 'prevPi') : '') + '" placeholder="' + esc(p.piS != null ? dinheiro(p.piS) : '') + '" autocomplete="off">' : '<b>' + dinheiro(p.pi) + '</b>') +
        '<small class="sup-orig' + (p.piC ? '' : ' az') + '">' + (p.piC ? 'editado · o do site é ' + dinheiro(p.piS) : 'o último PI confirmado no site (com os aditivos)') + '</small></div>' +
        '<div class="sup-f' + (ed ? '' : ' ro') + '"><label for="pv-m">Prazo em meses</label>' + (ed ? '<input id="pv-m" data-pv="m" type="text" inputmode="numeric" value="' + esc(p.mC ? val(c, 'prevMeses') : '') + '" placeholder="' + esc(p.mS ? String(p.mS) : '') + '" autocomplete="off">' : '<b>' + (p.m || '—') + '</b>') +
        '<small class="sup-orig' + (p.mC ? '' : ' az') + '">' + (p.mC ? 'editado · pelo site são ' + p.mS : 'do início ao fim da execução (' + esc(dias(p.ini, p.fim) || '?') + ' dias)') + '</small></div>' +
        '<div class="sup-f ro"><span>Previsto por mês</span><b>' + (p.mensal != null ? dinheiro(p.mensal) : '—') + '</b><small class="sup-orig az">PI ÷ prazo</small></div>' +
        '<div class="sup-f' + (ed ? '' : ' ro') + '"><label for="pv-aj">Ajustes contratuais</label>' + (ed ? '<input id="pv-aj" data-pv="aj" type="text" value="' + esc(val(c, 'prevAjustes')) + '" placeholder="ex.: 34: -70.321,44" autocomplete="off">' : '<b>' + esc(val(c, 'prevAjustes') || '—') + '</b>') +
        '<small class="sup-orig' + (val(c, 'prevAjustes') ? '' : ' az') + '">' + (val(c, 'prevAjustes') ? 'por medição; entram somados ao reajuste' : 'o SIAC lido não traz o ajuste: escreva nº da medição e valor') + '</small></div>' +
        '<div class="sup-f sup-pv-tit' + (ed ? '' : ' ro') + '"><label for="pv-t">Título da tabela (faixa cinza)</label>' + (ed ? '<input id="pv-t" data-pv="t" type="text" value="' + esc(val(c, 'tabTit')) + '" placeholder="' + esc(TAB_TIT[c.id] || pvTit(c)) + '" autocomplete="off">' : '<b>' + esc(pvTit(c)) + '</b>') +
        '<small class="sup-orig' + (val(c, 'tabTit') ? '' : ' az') + '">' + (val(c, 'tabTit') ? 'editado' : 'o mesmo da 46ª') + '</small></div></div>' +
        (ed ? '<div class="sup-pe"><span class="sup-st" role="status"></span><button type="button" class="btn primary" data-s="pv-salvar" data-cid="' + esc(cid) + '">Salvar PI, prazo, ajustes e título</button></div>' : '');
      if (!ls.length) return cab + par + '<p class="sup-nota">Este contrato ainda não tem medições do SIAC no site.</p>';
      var todas = ls, ate = pvAteN(cid, todas);
      ls = todas.filter(function (x) { return x.n <= ate; }); u = ls[ls.length - 1];
      var escolher = pvAte[cid] === -1;   // (Sol, 19ª) vindo da grade sem a medição do mês: o limite tem de ser escolhido
      var sel = '<label class="sup-pv-ate">Até a medição <select data-pva="' + esc(cid) + '">' + (escolher ? '<option value="-1" selected>— escolha —</option>' : '') + todas.slice().reverse().map(function (x) {
        return '<option value="' + x.n + '"' + (x.n === ate && !escolher ? ' selected' : '') + '>' + x.n + 'ª · ' + esc(mesNome(x.ref + '-01', true)) + '</option>';
      }).join('') + '</select></label>';
      var bd = pvBdp(r, ate), nb = ((r && r.mps) || []).filter(function (x) { return x.dados && x.dados.siac && x.dados.siac.bdp; }).length;
      var bdp = '<h4 class="sup-sub">Notas do BDP (seis últimas até a ' + ate + 'ª)</h4>' + (bd.length ?
        '<div class="sup-pv-bts"><button type="button" class="btn" data-s="pv-bdp-copiar" data-cid="' + esc(cid) + '">Copiar no formato do relatório</button><button type="button" class="btn" data-s="pv-bdp-img" data-cid="' + esc(cid) + '">Baixar a imagem</button></div>' +
        '<div class="sup-tab"><table><thead><tr><th>Mês</th><th class="n">Medição</th><th class="n">Nota (BDP)</th><th>BDP no SEI</th></tr></thead><tbody>' + bd.map(function (x) {
          return '<tr><td>' + esc(mesNome(x.ref + '-01', true)) + '</td><td class="n">' + x.n + 'ª</td><td class="n"><b>' + x.nota.toFixed(2).replace('.', ',') + '</b>' + (/antigo/.test(x.formato) ? '<small>formato antigo</small>' : '') + '</td><td>' + esc(x.sei) + (x.fiscal ? ' <small>(ficha do fiscal)</small>' : '') + '</td></tr>';
        }).join('') + '<tr><td colspan="2"><b>Nota média</b></td><td class="n"><b>' + (bd.reduce(function (a, x) { return a + x.nota; }, 0) / bd.length).toFixed(2).replace('.', ',') + '</b></td><td></td></tr></tbody></table></div>' +
        '<p class="sup-nota">Nota e SEI do BDP processado no SIAC (2ª via de 08/12/2026), gravados em ' + nb + ' medições deste contrato. Quando o BDP processado não tem número no SEI, vai o da ficha do fiscal.</p>'
        : '<p class="sup-nota">Nenhuma nota do BDP gravada até a ' + ate + 'ª.</p>');
      var tab = '<p class="sup-desliza">Deslize a tabela para o lado para ver todas as colunas.</p><div class="sup-tab sup-pv-tab sup-fix1"><table><thead><tr><th class="n">Medição</th><th>Período</th><th class="n">Previsto</th><th class="n">Previsto acum.</th><th class="n">Executado</th><th class="n">Executado acum.</th>' +
        '<th class="n">Reaj. do mês</th><th class="n">Ajuste contr.</th><th class="n">Reaj. acum.</th><th class="n">Total</th><th class="n">Total acum.</th></tr></thead><tbody>' + ls.map(function (x) {
          return '<tr><td class="n">' + x.n + '</td><td>' + esc(mesNome(x.ref + '-01', true)) + '</td><td class="n">' + dinheiro(x.prev) + '</td><td class="n">' + dinheiro(x.acP) + '</td><td class="n">' + dinheiro(x.e) + '</td><td class="n">' + dinheiro(x.acE) + '</td>' +
            '<td class="n">' + dinheiro(x.rj) + '</td><td class="n">' + dinheiro(x.aj) + '</td><td class="n">' + dinheiro(x.acR) + '</td><td class="n">' + dinheiro(x.t) + '</td><td class="n"><b>' + dinheiro(x.acT) + '</b></td></tr>';
        }).join('') + '</tbody></table></div>';
      var rest = Math.max(0, p.m - ls.length), saldo = p.pi ? r2(p.pi - u.acE) : null;
      var tend = '<h4 class="sup-sub">Prazos e tendências</h4><div class="sup-grid">' + [
        ['Início', dBr(p.ini) || '—'], ['Término (execução)', dBr(p.fim) || '—'], ['Prazo em dias', dias(p.ini, p.fim) || '—'],
        ['Previsto até a ' + u.n + 'ª', p.pi ? pct(u.acP / p.pi) + ' · ' + dinheiro(u.acP) : '—'], ['Executado até a ' + u.n + 'ª', p.pi ? pct(u.acE / p.pi) + ' · ' + dinheiro(u.acE) : '—'],
        ['Saldo do PI', saldo != null ? dinheiro(saldo) : '—'], ['Meses que faltam no prazo', String(rest)], ['Para terminar no prazo', rest && saldo != null ? dinheiro(r2(saldo / rest)) + ' por mês' : '—']
      ].map(function (x) { return '<div class="sup-f ro"><span>' + esc(x[0]) + '</span><b>' + esc(x[1]) + '</b></div>'; }).join('') + '</div>';
      return cab + par + '<div class="sup-pv-sel">' + sel + '<small>a tabela, a curva e o BDP vão até esta medição</small></div>' +
        (escolher ? '<p class="sup-nota sup-falta">A medição de ' + esc(pvMesFalta[cid] || 'o mês escolhido na grade') + ' ainda não está no SIAC e não há uma anterior: escolha até qual medição vai a tabela antes de copiar ou exportar.</p>' : '') +
        '<h4 class="sup-sub">Acompanhamento financeiro contratual</h4>' +
        '<div class="sup-pv-bts"><button type="button" class="btn" data-s="pv-copiar" data-cid="' + esc(cid) + '">Copiar no formato do relatório</button><button type="button" class="btn" data-s="pv-img" data-cid="' + esc(cid) + '">Baixar a imagem da tabela</button><button type="button" class="btn" data-s="pv-png" data-cid="' + esc(cid) + '">Baixar a Curva S (imagem)</button></div>' +
        tab + '<p class="sup-nota">"Copiar no formato do relatório" leva a tabela com a faixa cinza, as bordas e os títulos da 46ª: cole no Word ou no Excel. A imagem é a mesma tabela pronta para colar como figura.</p>' +
        bdp + '<h4 class="sup-sub">Curva S</h4><div class="sup-pv-curva">' + pvCurva(c, p, ls) + '</div>' + tend +
        '<p class="sup-nota">Executado, reajuste e ajuste são os do SIAC (consultado nas Medições do site). O previsto segue até o fim do prazo; depois dele fica em zero.</p>';
    }
    // a Curva S em SVG com cores fixas (a mesma figura vira imagem para o Word): previsto acumulado tracejado até o fim do prazo e executado acumulado
    function pvCurva(c, p, ls) {
      var W = 720, H = 300, L = 64, R = 96, T = 16, B = 40, nT = Math.max(p.m || 0, ls.length), u = ls[ls.length - 1];
      if (!nT) return '';
      // v339 (pedido de 09/12/2026): não mostra o contrato inteiro; vai do início até um mês depois da última medição (no mínimo 6 meses)
      // e, passando de 12 meses, só os últimos 12. A escala acompanha o que aparece.
      var bF = Math.min(nT - 1, Math.max(ls.length, 5)), aI = Math.max(0, bF - 11), n = bF - aI + 1;
      var prevAc = function (k) { return p.mensal != null && k < (p.m || 0) ? p.mensal * (k + 1) : null; };
      var top = Math.max(u.acE, prevAc(Math.min(bF, (p.m || 1) - 1)) || 0) || 1, passo = Math.pow(10, Math.floor(Math.log10(top / 4)));
      [1, 2, 2.5, 5, 10].some(function (k) { if (top / (passo * k) <= 5) { passo *= k; return true; } return false; });
      var ymax = Math.ceil(top / passo) * passo, x = function (i) { return L + (W - L - R) * (n === 1 ? 0.5 : (i - aI) / (n - 1)); }, y = function (v) { return T + (H - T - B) * (1 - v / ymax); };
      var mi = function (v) { return (v / 1e6).toFixed(v >= 1e7 || passo >= 1e6 ? 0 : 1).replace('.', ',') + ' mi'; };
      var g = '', k;
      for (k = 0; k <= ymax + 1e-6; k += passo) g += '<line x1="' + L + '" x2="' + (W - R) + '" y1="' + y(k).toFixed(1) + '" y2="' + y(k).toFixed(1) + '" stroke="#E3E7EE" stroke-width="1"/><text x="' + (L - 8) + '" y="' + (y(k) + 4).toFixed(1) + '" text-anchor="end" font-size="11" fill="#5B6472">' + mi(k) + '</text>';
      var cada = Math.max(1, Math.ceil(n / 12));
      for (k = aI; k <= bF; k += cada) g += '<text x="' + x(k).toFixed(1) + '" y="' + (H - B + 18) + '" text-anchor="middle" font-size="11" fill="#5B6472">' + esc(mesNome(((ls[k] && ls[k].ref) || pvMesRef(p.ini, k)) + '-01', true)) + '</text>';
      var pp = [], ac = 0;
      for (k = aI; k <= bF; k++) { ac = prevAc(k); if (ac != null) pp.push(x(k).toFixed(1) + ',' + y(ac).toFixed(1)); }
      var vis = function (l, i) { return i >= aI && i <= bF; };
      var pe = ls.map(function (l, i) { return vis(l, i) ? x(i).toFixed(1) + ',' + y(l.acE).toFixed(1) : null; }).filter(Boolean);
      var pts = ls.map(function (l, i) { return !vis(l, i) ? '' : '<circle cx="' + x(i).toFixed(1) + '" cy="' + y(l.acE).toFixed(1) + '" r="3" fill="#223264" stroke="#fff" stroke-width="1.5"><title>' + esc(l.n + 'ª · ' + mesNome(l.ref + '-01', true) + ' · executado acumulado ' + dinheiro(l.acE) + ' · previsto acumulado ' + dinheiro(l.acP)) + '</title></circle>'; }).join('');
      var fimP = pp.length ? pp[pp.length - 1].split(',') : null, fimE = pe[pe.length - 1].split(',');
      var rot = (fimP ? '<text x="' + (Number(fimP[0]) + 6) + '" y="' + (Number(fimP[1]) + 4) + '" font-size="11.5" fill="#6B7480">Previsto</text>' : '') +
        '<text x="' + (Number(fimE[0]) + 6) + '" y="' + (Number(fimE[1]) + (fimP && Math.abs(Number(fimP[1]) - Number(fimE[1])) < 14 && Number(fimP[0]) - Number(fimE[0]) < 60 ? 16 : 4)) + '" font-size="11.5" font-weight="700" fill="#223264">Executado</text>';
      return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + W + ' ' + H + '" width="' + W + '" height="' + H + '" role="img" aria-label="Curva S do ' + esc(api.ctNumero(c)) + ': previsto e executado acumulados" font-family="Arial, Helvetica, sans-serif">' +
        '<rect width="' + W + '" height="' + H + '" fill="#fff"/>' + g + '<line x1="' + L + '" x2="' + (W - R) + '" y1="' + y(0) + '" y2="' + y(0) + '" stroke="#9AA3B0" stroke-width="1"/>' +
        (pp.length ? '<polyline points="' + pp.join(' ') + '" fill="none" stroke="#8A93A0" stroke-width="2" stroke-dasharray="6 4"/>' : '') +
        '<polyline points="' + pe.join(' ') + '" fill="none" stroke="#223264" stroke-width="2"/>' + pts + rot +
        '<g font-size="11.5" fill="#3A4250"><line x1="' + L + '" x2="' + (L + 22) + '" y1="' + (H - 8) + '" y2="' + (H - 8) + '" stroke="#8A93A0" stroke-width="2" stroke-dasharray="6 4"/><text x="' + (L + 28) + '" y="' + (H - 4) + '">Previsto acumulado (PI ÷ prazo)</text>' +
        '<line x1="' + (L + 250) + '" x2="' + (L + 272) + '" y1="' + (H - 8) + '" y2="' + (H - 8) + '" stroke="#223264" stroke-width="2"/><text x="' + (L + 278) + '" y="' + (H - 4) + '">Executado acumulado (SIAC)</text></g></svg>';
    }
    function pvSalvar(cid) {
      var c = ctX(cid), st = f.querySelector('.sup-st');
      if (!c || !api.pode()) return;
      var ip = f.querySelector('[data-pv="pi"]'), im = f.querySelector('[data-pv="m"]'), vp = ip ? ip.value.trim() : '', vm = im ? im.value.trim() : '';
      var it = f.querySelector('[data-pv="t"]'), vt = it ? it.value.replace(/\s+/g, ' ').trim() : '';
      var ia = f.querySelector('[data-pv="aj"]'), va = ia ? ia.value.replace(/\s+/g, ' ').trim() : '', pa = pvAjustes(va);
      if (pa.ruim.length) { if (st) st.textContent = 'Ajustes: escreva "nº da medição: valor", separados por ponto e vírgula (não entendi: ' + pa.ruim.join('; ') + ').'; return; }
      var np = pvNum(vp), nm = /^\d{1,3}$/.test(vm) ? Number(vm) : NaN;   // (Neon, v386) o prazo é só número inteiro de meses
      if (vm && !(nm >= 1)) { if (st) st.textContent = 'Prazo: escreva só o número de meses (ex.: 36).'; return; }
      if (vp && !(Math.round(np * 100) / 100 > 0)) { if (st) st.textContent = 'PI: escreva o valor em reais (ex.: 54.649.000,00).' + (/^\d+\.\d{3,}$/.test(vp.replace(/^R\$\s*/, '')) ? ' O ponto pode indicar milhar ou decimal: escreva o valor com vírgula nos centavos.' : ''); return; }
      if (vp && vp.replace(/R\$|\s/g, '') !== dinheiro(np).replace(/R\$|\s/g, '') && !window.confirm('PI entendido como ' + dinheiro(np) + '. Salvar assim?')) return;   // v386 (N07): mostra como o valor foi lido
      var fi = JSON.parse(JSON.stringify(c.ficha && typeof c.ficha === 'object' ? c.ficha : {})), mud = 0, em = new Date().toISOString(), por = api.nome();
      [['prevPi', vp ? dinheiro(np).replace('R$ ', '') : ''], ['prevMeses', vm ? String(nm) : ''], ['tabTit', vt], ['prevAjustes', va]].forEach(function (x) {
        var h = Array.isArray(fi[x[0]]) ? fi[x[0]] : [], at = h.length ? h[h.length - 1] : null;
        if ((at ? at.v : '') === x[1]) return;
        h.push({ v: x[1], desde: hoje(), fonte: 'cadastro', por: por, em: em }); fi[x[0]] = h; mud++;
      });
      if (!mud) { if (st) st.textContent = 'Nada mudou.'; return; }
      if (c.id === 'ct-393') { if (!api.gravarSup || !api.gravarSup('ficha', fi)) { if (st) st.textContent = 'Não foi possível salvar agora.'; return; } }
      else { c.ficha = fi; api.salvar(c); }
      sujo = false; api.toast('Previsto do ' + api.ctNumero(c) + ' salvo.');
      desenha('manter');
    }
    // a tabela até a medição escolhida, no modelo do relatório: copiar (HTML formatado + texto) ou baixar a imagem
    function pvFin(cid) {
      var c = ctX(cid), r = pvDados[cid];
      if (!c || !r) return null;
      var ls = pvLinhas(r, pvParam(c, r)), ate = pvAteN(cid, ls);
      ls = ls.filter(function (x) { return x.n <= ate; });
      return ls.length ? { c: c, ate: ate, m: pvModFin(c, ls) } : null;
    }
    function pvCopiar(cid) {
      var o = pvFin(cid);
      if (o) modCopiar(o.m, 'Tabela do ' + api.ctNumero(o.c) + ' até a ' + o.ate + 'ª copiada no formato do relatório: cole no Word ou no Excel.');
    }
    function pvImg(cid) {
      var o = pvFin(cid);
      if (o) modPng(o.m, 'Acompanhamento financeiro ' + api.ctNumero(o.c) + ' ate a ' + o.ate + 'a', 'Tabela do ' + api.ctNumero(o.c) + ' salva.');
    }
    function pvBdpM(cid) {
      var c = ctX(cid), r = pvDados[cid];
      if (!c || !r) return null;
      var ate = pvAteN(cid, pvLinhas(r, pvParam(c, r))), l = pvBdp(r, ate);
      return l.length ? { c: c, ate: ate, m: pvModBdp(c, l) } : null;
    }
    function pvBdpCopiar(cid) { var o = pvBdpM(cid); if (o) modCopiar(o.m, 'BDP do ' + api.ctNumero(o.c) + ' (seis últimas até a ' + o.ate + 'ª) copiado: cole no Word ou no Excel.'); }
    function pvBdpImg(cid) { var o = pvBdpM(cid); if (o) modPng(o.m, 'BDP ' + api.ctNumero(o.c) + ' ate a ' + o.ate + 'a', 'BDP do ' + api.ctNumero(o.c) + ' salvo.'); }
    function pvPng(cid) {
      var c = ctX(cid), sv = f && f.querySelector('.sup-pv-curva svg');
      if (!c || !sv) return;
      var img = new Image();
      img.onload = function () {
        var cv = document.createElement('canvas'), w = Number(sv.getAttribute('width')), h = Number(sv.getAttribute('height'));
        cv.width = w * 2; cv.height = h * 2;
        var g = cv.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, cv.width, cv.height); g.drawImage(img, 0, 0, cv.width, cv.height);
        cv.toBlob(function (b) { if (b) api.salvarArq('Curva S ' + String(api.ctNumero(c)).replace(/[\/\\:*?"<>|]/g, '-') + '.png', b, 'Curva S do ' + api.ctNumero(c) + ' salva.'); else api.toast('Não foi possível montar a imagem.', 5000); }, 'image/png');
      };
      img.onerror = function () { api.toast('Não foi possível montar a imagem.', 5000); };
      img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(new XMLSerializer().serializeToString(sv));
    }

    // ---------------- F3 (prancha Sup 29, 11/12/2026): "Dados do mês", a grade contrato × item do mês. O grosso mora em
    // sup-dados-mes.js (window.SupDadosMes, carregado na hora); aqui só a ponte com o que já existe (sup_mes, cópia, ICM, SIAC)
    var dmP = null, dmVolta = false, dmErr = '';
    function comDadosMes() {
      if (window.SupDadosMes) return Promise.resolve(window.SupDadosMes);
      if (dmP) return dmP;
      dmP = new Promise(function (ok, no) {
        var sc = document.createElement('script'); sc.src = 'sup-dados-mes.js';
        sc.onload = function () { if (window.SupDadosMes) ok(window.SupDadosMes); else { dmP = null; sc.remove(); no(new Error('grade incompleta')); } };
        sc.onerror = function () { dmP = null; sc.remove(); no(new Error('sem sinal para carregar a grade')); };
        document.head.appendChild(sc);
      });
      return dmP;
    }
    // ---------------- v376 (Neon e Sol, melhoria 5): "Supervisão no mês", a linha do 393 nos dados do mês. Três coisas que só a supervisão tem e que
    // saíam em amarelo no Word: a chuva da supervisão (mm por dia, a mesma nos quatro P14), o retrato da equipe do mês (P01 e P14) e o realizado do
    // plano de trabalho (P01). Ficam em sup_mes do ct-393 (dados.chuvaSup, dados.equipeMes, dados.plano), sem tabela nova; cada gravação guarda quem e quando.
    var s3R = null, s3Grav = false, s3Msg = '', s3Ses = 0;
    function s3Dados(iso) { var r = mesRow('ct-393', iso); return (r && r.dados) || {}; }
    function s3Dias(iso) { return new Date(+iso.slice(0, 4), +iso.slice(5, 7), 0).getDate(); }
    function s3Num(t) { var x = String(t == null ? '' : t).trim().replace(/\s/g, '').replace(',', '.'); if (!x) return null; var v = Number(x); return isFinite(v) && v >= 0 ? Math.round(v * 10) / 10 : NaN; }
    function s3Plano(d) { var p = d && d.plano; return Z01_ATIV.map(function (t, i) { return p && Array.isArray(p.real) && Array.isArray(p.real[i]) ? p.real[i] : Z01_SEM[i]; }); }
    function eqDoMes(iso) {   // a equipe do mês: o retrato guardado; sem retrato, a de hoje
      var e = eqAtual(), q = iso ? s3Dados(iso).equipeMes : null;
      if (!q || !Array.isArray(q.pessoas)) return e;
      var o = {}; for (var k in e) o[k] = e[k];
      o.pessoas = q.pessoas; o.equip = Array.isArray(q.equip) ? q.equip : e.equip; o.dips = Array.isArray(q.dips) ? q.dips : e.dips; o.retrato = q; return o;
    }
    function s3Iso() { var rf = relRef(); return rf ? rf.iso : null; }   // (Neon, 2ª) o mês da medição escolhida, depois de lida
    // rascunho da tela (o que foi digitado e ainda não salvo), para um erro ou o salvar da outra parte não apagar nada
    function s3Captura() {
      var iso = s3Iso(); if (!iso || !f || pg !== 's393') return;
      var r = s3R && s3R.iso === iso ? s3R : { iso: iso }, ch = f.querySelectorAll('[data-s3c]'), pl = f.querySelectorAll('[data-s3p]');
      if (ch.length && [].some.call(ch, function (i) { return i.dataset.mexeu; })) r.chuva = [].map.call(ch, function (i) { return i.value; });
      var co = f.querySelector('[data-s3cola]'); if (co && co.value.trim()) r.cola = co.value; else delete r.cola;   // (Neon, 3ª) o colado do Excel volta depois de um erro
      if (pl.length && [].some.call(pl, function (i) { return i.dataset.mexeu; })) { r.plano = Z01_ATIV.map(function () { return []; }); [].forEach.call(pl, function (i) { if (i.checked) { var p = i.getAttribute('data-s3p').split(':'); r.plano[+p[0]].push(+p[1]); } }); }
      s3R = r;
    }
    function s3Pg() {
      mesCarrega(); msCarrega();
      var iso = s3Iso(), ed = api.pode();
      if (!iso) return tit('Supervisão no mês', 'Lendo a medição e os meses…');
      if (!mesLeu || !mesRows) return tit('Supervisão no mês', mesErr && !mesVai ? '<span class="sup-falta">' + esc(mesErr) + '</span> <button type="button" class="btn small" data-s="mes-rele">Tentar de novo</button>' : 'Lendo os meses…');   // v394 (N24): sem uma leitura válida, nada de chuva vazia nem plano padrão
      var avMes = mesErr ? '<p class="sup-nota sup-falta">' + esc(mesErr) + ' A página mostra a última leitura. <button type="button" class="btn small" data-s="mes-rele">Tentar de novo</button></p>' : '';   // releitura que falhou: os dados de antes continuam
      var nd = s3Dias(iso), dr = s3R && s3R.iso === iso ? s3R : null;
      var d = s3Dados(iso), ch = d.chuvaSup || {}, mm = Array.isArray(ch.mm) ? ch.mm : [], i;
      var tot = 0, dc = 0; mm.forEach(function (v) { if (typeof v === 'number') { tot += v; if (v > 0) dc++; } });
      var cel = '';
      for (i = 0; i < nd; i++) cel += '<label class="sup-s3d"><span>' + (i + 1) + '</span><input type="text" inputmode="decimal" data-s3c="' + i + '"' + (dr && dr.chuva ? ' data-mexeu="1"' : '') + ' value="' + esc(dr && dr.chuva ? dr.chuva[i] || '' : mm[i] == null ? '' : String(mm[i]).replace('.', ',')) + '"' + (ed ? '' : ' disabled') + ' aria-label="Chuva do dia ' + (i + 1) + ' em mm"></label>';
      var lanc = mm.filter(function (v) { return typeof v === 'number'; }).length;
      var q = d.equipeMes, e0 = eqAtual(), pl = dr && dr.plano ? dr.plano : s3Plano(d), pc = d.plano && d.plano.conf;
      var plH = '<div class="sup-tab"><table><thead><tr><th>Atividade</th>' + [1, 2, 3, 4, 5].map(function (sx) { return '<th class="n">' + sx + 'ª sem.</th>'; }).join('') + '</tr></thead><tbody>' +
        Z01_ATIV.map(function (t, a) {
          return '<tr><td>' + esc(t) + '</td>' + [1, 2, 3, 4, 5].map(function (sx) {
            var pv = Z01_SEM[a].indexOf(sx) >= 0, on = pl[a].indexOf(sx) >= 0;
            return '<td class="n"><label class="sup-s3p" title="' + (pv ? 'previsto' : 'não previsto') + '"><input type="checkbox" data-s3p="' + a + ':' + sx + '"' + (dr && dr.plano ? ' data-mexeu="1"' : '') + (on ? ' checked' : '') + (ed ? '' : ' disabled') + ' aria-label="' + esc(t) + ', ' + sx + 'ª semana: realizado"> ' + (pv ? '<small>prev.</small>' : '') + '</label></td>';
          }).join('') + '</tr>';
        }).join('') + '</tbody></table></div>';
      return tit('Supervisão no mês · ' + mesNome(iso), 'O que é da supervisão no mês e entra nos relatórios sem passar pelo Word: a chuva da supervisão (os P14), o retrato da equipe (P01 e P14) e o realizado do plano de trabalho (P01). Vale para ' + esc(mesNome(iso)) + ' (' + mesMed(iso) + 'ª medição); troque o mês no seletor Medição.') +
        (s3Msg ? '<p class="sup-nota sup-falta">' + esc(s3Msg) + '</p>' : '') + avMes +
        '<section class="sup-sec"><h4 class="sup-sub">Chuva da supervisão (mm por dia)</h4><p class="sup-nota">' + (lanc ? lanc + ' de ' + nd + ' dias lançados · total ' + String(Math.round(tot * 10) / 10).replace('.', ',') + ' mm · ' + dc + (dc === 1 ? ' dia com chuva' : ' dias com chuva') : 'Nada lançado ainda.') + ' Dia sem chuva: 0. "Colar do Excel" aceita a linha ou a coluna dos dias.' + (ch.por ? ' Última gravação: ' + esc(ch.por) + ', ' + esc(dBr(String(ch.em || '').slice(0, 10))) + '.' : '') + '</p>' +
        '<div class="sup-s3g">' + cel + '</div>' +
        (ed ? '<div class="sup-pe"><label class="sup-s3cola">Colar do Excel <textarea data-s3cola rows="1" placeholder="cole aqui os ' + nd + ' valores">' + esc(dr && dr.cola || '') + '</textarea></label><button type="button" class="btn primary" data-s="s3-chuva">Salvar a chuva</button><span class="sup-st sup-st-ch" role="status"></span></div>' : '') + '</section>' +   // v404 (C8/M5): cada barra fica presa só enquanto a sua parte está na tela
        '<section class="sup-sec"><h4 class="sup-sub">Equipe do mês</h4><p class="sup-nota">' + (q && Array.isArray(q.pessoas) ? 'Retrato guardado: ' + q.pessoas.length + ' pessoas e ' + ((q.equip || []).length) + ' equipamentos, por ' + esc(q.por || '') + ' em ' + esc(dBr(String(q.em || '').slice(0, 10))) + '. Os Quadros 1 e 2 do P01 e a equipe dos P14 deste mês saem dele.' :
          'Sem retrato: os relatórios deste mês usam a Equipe da supervisora de hoje (' + e0.pessoas.length + ' pessoas). Guarde o retrato quando a equipe do mês estiver certa; depois disso, mudar a equipe de hoje não muda este mês.') + '</p>' +
        (ed ? '<div class="sup-pe"><button type="button" class="btn" data-s="s3-equipe">' + (q ? 'Guardar de novo com a equipe de hoje' : 'Guardar o retrato da equipe de hoje') + '</button><button type="button" class="btn" data-s="pg" data-v="equipe">Equipe e DIPs ›</button></div>' : '') + '</section>' +
        '<section class="sup-sec"><h4 class="sup-sub">Plano de trabalho · realizado</h4><p class="sup-nota">Marque as semanas em que cada atividade foi feita (vem marcado como o previsto do modelo). ' + (pc ? 'Conferido por ' + esc(d.plano.por || '') + '.' : 'Ainda não conferido: o P01 sai com o aviso "confirme o realizado".') + '</p>' + plH +
        (ed ? '<div class="sup-pe"><span class="sup-st sup-st-pl" role="status"></span><button type="button" class="btn" data-s="s3-plano">Salvar e marcar o plano como conferido</button></div>' : '') + '</section>' +   // (M5) um botão azul por tela: o da chuva
        histHtml('sup_mes', 'ct-393|' + iso, 'da supervisão em ' + mesNome(iso));
    }
    function s3Grava(muda, ok, parte) {
      var iso = s3Iso(); if (!iso) return;
      var r = mesRow('ct-393', iso), d = JSON.parse(JSON.stringify((r && r.dados) || {}));
      if (s3Grav || !api.pode()) return;
      s3Captura(); muda(d); s3Grav = true; s3Msg = '';
      var v0 = r ? r.versao : 0, ses = s3Ses;
      mesGravarH('ct-393', iso, d, v0).then(function (x) {
        s3Grav = false; if (ses !== s3Ses) return;   // (Neon, 2ª) fechou e abriu de novo no meio: nada a fazer nesta tela
        if (mesRows) mesRows['ct-393|' + iso] = { contrato: 'ct-393', mes: iso, dados: d, versao: (x && x.versao) || v0 + 1, por: api.nome(), em: new Date().toISOString() };
        if (s3R && s3R.iso === iso && parte) { delete s3R[parte]; if (parte === 'chuva') delete s3R.cola; }
        sujo = !!(s3R && (s3R.chuva || s3R.plano)); api.toast(ok, 4000);
        if (f && f.isConnected && pg === 's393') desenha('manter');
      }, function (e) { s3Grav = false; if (ses !== s3Ses) return; s3Msg = 'Não foi possível salvar (' + erroTxt(e) + ').'; mesCarrega(true); if (f && f.isConnected && pg === 's393') desenha('manter'); });
    }
    function s3Erro(t) { s3Captura(); s3Msg = t; desenha('manter'); }
    function s3Acao(a) {
      var iso = s3Iso(); if (!iso) return;
      var nd = s3Dias(iso), por = api.nome(), em = new Date().toISOString();
      if (a === 's3-chuva') {
        var cola = f.querySelector('[data-s3cola]'), vs = [], ruim = [], k;
        if (cola && cola.value.trim()) {
          // (Neon, 2ª) célula vazia do Excel continua sendo um dia: separa sem juntar separadores seguidos
          var tx = cola.value.replace(/\r/g, '').replace(/\n+$/, '');
          vs = (/\t/.test(tx) ? tx.split(/\t|\n/) : /\n/.test(tx) ? tx.split('\n') : /;/.test(tx) ? tx.split(';') : tx.trim().split(/\s+/)).map(function (t) { return t.trim(); });
        } else for (k = 0; k < nd; k++) { var inp = f.querySelector('[data-s3c="' + k + '"]'); vs.push(inp ? inp.value : ''); }
        if (vs.length > nd) { s3Erro('Vieram ' + vs.length + ' valores e ' + mesNome(iso) + ' tem ' + nd + ' dias.'); return; }
        var mm = vs.map(function (t, j) { var v = s3Num(t); if (v !== null && !isFinite(v)) ruim.push(j + 1); return v; });
        if (ruim.length) { s3Erro('Valor que não é número de mm nos dias ' + ruim.join(', ') + '.'); return; }
        if (cola && cola.value.trim()) {   // v385 (N03): o colado só preenche os dias que trouxe; o resto do mês fica como estava
          // v385 (Astra): a base é o que está nos campos da tela (o digitado e ainda não salvo conta)
          var ch0 = [], ruimT = [];
          for (k = 0; k < nd; k++) { var cin = f.querySelector('[data-s3c="' + k + '"]'), vt = s3Num(cin ? cin.value : ''); if (vt !== null && !isFinite(vt)) ruimT.push(k + 1); ch0.push(vt); }
          if (ruimT.length) { s3Erro('Valor que não é número de mm nos dias ' + ruimT.join(', ') + ' (nos campos da tela).'); return; }
          var muda = [], novo = [];
          for (k = 0; k < nd; k++) {
            var v0 = typeof ch0[k] === 'number' ? ch0[k] : null, vn = k < mm.length ? mm[k] : null;
            novo.push(vn === null ? v0 : vn);
            if (v0 !== null && vn !== null && v0 !== vn) muda.push((k + 1) + ' (' + String(v0).replace('.', ',') + ' → ' + String(vn).replace('.', ',') + ')');
          }
          var guarda = ch0.filter(function (v, j) { return typeof v === 'number' && (j >= mm.length || mm[j] === null); }).length;
          if (muda.length && !window.confirm('Colar troca a chuva já lançada ' + (muda.length === 1 ? 'no dia ' : 'nos dias ') + muda.join(', ') + '.' + (guarda ? (guarda === 1 ? ' O outro dia lançado fica como está.' : ' Os outros ' + guarda + ' dias lançados ficam como estão.') : '') + ' Trocar?')) return;
          mm = novo;
        }
        s3Grava(function (d) { d.chuvaSup = { mm: mm, por: por, em: em }; }, 'Chuva da supervisão de ' + mesNome(iso) + ' salva.', 'chuva');
      } else if (a === 's3-equipe') {
        var e = eqAtual();
        s3Grava(function (d) { d.equipeMes = { pessoas: JSON.parse(JSON.stringify(e.pessoas)), equip: JSON.parse(JSON.stringify(e.equip)), dips: JSON.parse(JSON.stringify(e.dips)), por: por, em: em }; }, 'Retrato da equipe de ' + mesNome(iso) + ' guardado.', '');
      } else if (a === 's3-plano') {
        var real = Z01_ATIV.map(function (t, i2) { var o = []; [1, 2, 3, 4, 5].forEach(function (sx) { var c = f.querySelector('[data-s3p="' + i2 + ':' + sx + '"]'); if (c && c.checked) o.push(sx); }); return o; });
        s3Grava(function (d) { d.plano = { real: real, conf: true, por: por, em: em }; }, 'Plano de trabalho de ' + mesNome(iso) + ' conferido.', 'plano');
      }
    }
    function dmPg() {
      if (window.SupDadosMes) return window.SupDadosMes.pagina(dmCtx());
      if (dmErr) return tit('Dados do mês', '<span class="sup-falta">Não deu para abrir a grade (' + esc(dmErr) + ').</span> <button type="button" class="btn small" data-s="dm-carrega">Tentar de novo</button>');   // v390 (Neon): sem laço
      p1Conta();   // (Neon, v390) a mesma carga única e o mesmo redesenho protegido
      return tit('Dados do mês', 'Carregando…');
    }
    // ---------------- v445 (canvas "O que o site pode preencher", parte 1): os relatórios semanais em sup-semanais.js (window.SupSemanais, carregado
    // na hora); aqui só a ponte. Fica no mês do contrato: sup_mes.dados.semanais = { sems, serv, fotos, marcas, por, em }, ao lado das partes
    // (como o sei): a cópia do mês anterior não leva. Os serviços vão para dados.textos e as folhas de fotos para o anexo do relatório.
    var semP = null, semErr = '';
    function comSemanais() {
      if (window.SupSemanais) return Promise.resolve(window.SupSemanais);
      if (!semP) semP = new Promise(function (ok, no) {
        var sc = document.createElement('script'), nao = function (t) { return function () { semP = null; sc.remove(); no(new Error(t)); }; }; sc.src = 'sup-semanais.js';
        sc.onload = function () { if (window.SupSemanais) ok(window.SupSemanais); else nao('página incompleta')(); }; sc.onerror = nao('sem sinal para carregar a página');
        document.head.appendChild(sc);
      });
      return semP;
    }
    function semPg() {
      msCarrega(); mesCarrega();
      if (window.SupSemanais) return window.SupSemanais.pagina(semCtx());
      if (semErr) return tit('Relatórios semanais', '<span class="sup-falta">Não deu para abrir a página (' + esc(semErr) + ').</span>', '<button type="button" class="btn" data-s="sem-carrega">Tentar de novo</button>');   // não tenta sozinha
      comSemanais().then(function () { semErr = ''; }, function (e) { semErr = (e && e.message) || 'erro'; }).then(function () { if (pg === 'semanais') desenha('manter'); });
      return tit('Relatórios semanais', 'Carregando…');
    }
    function semDe(cid, iso) { var r = mesRow(cid, iso), x = r && r.dados && r.dados.semanais; return x && typeof x === 'object' ? x : null; }
    // a lista dos Textos do mês é a que foi conferida na página dos semanais (mesmo sem o módulo carregado)
    function semServOk(cid, iso, l) { var x = semDe(cid, iso), k = function (t) { return anxSemAc(t).replace(/[^a-z0-9]/g, ''); }, sv = ((x && x.serv) || []).map(k); return !!(sv.length && l && l.length && l.every(function (t) { return sv.indexOf(k(t)) >= 0; })); }
    // para onde vai o que o semanal traz: o P05A e o P05B sem a medição da construtora (com o aviso do SEI) e os P14 sem o relatório fotográfico
    function semDest(rf) {
      var o = { l: [], tem: {}, lendo: false, erro: '', dec: p14De(rf.n).st === 'decidir' }, pos = {}, iso = rf.iso, ve = anxPode();   // ve: quem abre os documentos do Drive
      var um = function (cid, prod, rot, tipo, nome, st) {
        var c = ctX(cid), a = st || (ve ? anxSit({ nome: nome, ct: n3(c) }, rf, prod) : { key: '', ok: false });
        o.l.push({ cid: cid, n: n3(c), num: String(c.numero || api.ctNumero(c) || '').replace(/^CT\s*/i, ''), emp: empUp(c), prod: prod, rot: rot, tipo: tipo, nome: nome, key: a.key, ok: !!a.ok, lendo: !!a.lendo, envia: !!(a.envia && anxPode()), semVer: !ve, naoEnvia: a.lendo || a.envia || !ve ? '' : a.erro || /não deu para ler/.test(a.txt || '') ? 'O Drive não respondeu: as fotos não podem ser enviadas agora.' : '' });
        pos[cid] = 1;
      };
      ['05A', '05B'].forEach(function (prod) {
        relCts(prod, iso).forEach(function (cid) {
          if (cid === 'ct-424' || !ctX(cid) || pos[cid]) return;
          var mp = seiMps(cid, iso); if (!mp) { if (msErr) o.erro = 'Não deu para conferir quais medições já chegaram (' + msErr + ').'; else o.lendo = true; return; }
          if (mp.length && !seiDe(cid, iso)) { o.tem[n3(ctX(cid))] = 1; return; }   // já tem a medição do mês
          um(cid, prod, 'P' + prod, '05', 'Registro fotográfico dos semanais');
        });
      });
      if (ve) rels4(rf.n).forEach(function (x) {   // v446: os 14 são os contratos escolhidos na medição
        var id = x[3] || x[0]; if (!/^14/.test(id) || !relZero(id)) return;
        var d; try { d = anxDoRel(id, rf); } catch (e) { return; }
        if (d.erro) { o.lendo = true; return; }
        d.sls.forEach(function (sl, i) {
          if (anxTipo(sl.nome) !== 'fotos') return; var cid = 'ct-' + sl.ct, st = d.sits[i]; if (!ctX(cid) || pos[cid]) return;
          if (st.lendo) { o.lendo = true; return; }
          if (st.ok && !semDe(cid, iso)) { o.tem[sl.ct] = 1; return; }
          um(cid, id, 'P' + x[0], '14', sl.nome, st);
        });
      });
      // os que não têm lugar aqui e já têm a medição do mês (o 419, o 709, o 424…): só para dizer o motivo
      lista().forEach(function (c) { if (!pos[c.id] && (seiMps(c.id, iso) || []).length) o.tem[n3(c)] = 1; });
      return o;
    }
    // grava por cima da versão mais nova que o site leu; o mês preso é o da medição escolhida
    function semSolta() { if (f && f.isConnected && pg === 'semanais') desenha('manter'); }   // acabou um envio ou PDF: os botões dos semanais voltam (o que está sendo escrito já está guardado, e 'manter' devolve o cursor)
    function semGrava(cid, iso, mudar) {
      var no = function (t) { return Promise.reject(new Error(t)); };
      if (mesGrav || mesR) return no('há outra gravação ou edição aberta'); if (!api.pode()) return no('sem permissão');
      if (mesSel !== iso) return no('a medição escolhida mudou'); if (!mesLido()) { mesCarrega(true); return no('os meses ainda não foram lidos; tente de novo em instantes'); }
      if (seiEnt(iso)) return no('o mês já foi entregue');
      var r = mesRow(cid, iso), d = JSON.parse(JSON.stringify((r && r.dados) || {})), ab0 = msAbre;
      mudar(d, { por: api.nome(), em: new Date().toISOString() });
      mesGrav = true;
      return mesGuarda(cid, d, r ? r.versao : 0).then(function () { relRes = {}; anxDfpMemo = {}; if (ab0 !== msAbre) { if (mesVai) mesFila = true; else mesCarrega(true); return; } mesGrav = false; semFora(); },   // gravou: outra abertura da janela só relê
        function (e) { if (ab0 === msAbre) { mesGrav = false; if (mesVai) mesFila = true; else mesCarrega(true); semFora(); } throw new Error(erroTxt(e)); });
    }
    function semFora() { if (f && f.isConnected && pg !== 'semanais' && !edAberta() && !eqR && !sujo && !oaEd()) desenha('manter'); }   // a pessoa já está noutra página: ela mostra o que acabou de gravar
    function semCtx() {
      return { api: api, tit: tit, rf: relRef, sess: anxSess, cel: anxCel, mesNome: mesNome, mesSoma: mesSoma, limpaServ: limpaServ, cor: ctCorDe, dia: seiDia, mesLido: function () { return !!mesRows && mesLeu; }, mesErr: function () { return mesErr; },
        usarMes: function (iso) { if (!mesR && !edAberta() && iso && mesSel !== iso && !selMed(iso)) { mesSel = iso; mesAuto = false; } }, entregue: function (n) { return !!medEntregue(n); },
        dest: semDest, salvo: semDe, textos: function (cid, iso) { return relParte(cid, iso, 'textos'); },
        textosNovos: function (cid, iso) { var an = mesSoma(iso, -1), t = relParte(cid, an, 'textos'); return t ? copiaDe(cid, { textos: t }, an).textos : null; },   // o mês ainda sem textos: o resto vem do anterior, a conferir
        libs: function () { return comFotos().then(comPdfJs); }, grava: semGrava, envia: anxEnviar, enviando: function () { return anxEnv; }, ocupado: function () { return mesGrav || relOcupado(); }, aberta: function () { return !!(f && f.isConnected && pg === 'semanais'); },
        msErr: function () { return msErr; }, reler: function () { msErr = ''; msCarrega(true); desenha('manter'); },
        podeGravar: function (rf) { return !api.pode() ? 'Sem permissão para gravar.' : medEntregue(rf.n) || seiEnt(rf.iso) ? 'A medição já foi entregue: só leitura.' : mesR ? 'Salve ou cancele a edição do mês antes.' : !mesLido() ? (mesCarrega(true), 'Os meses não foram lidos direito. Lendo de novo: tente em instantes.') : mesSel !== rf.iso ? 'A medição escolhida mudou: abra a página de novo.' : ''; },
        redesenha: function (alto) { if (f && f.isConnected && pg === 'semanais') { desenha('manter'); if (alto) { var p = f.querySelector('.sup-pg'); if (p) p.scrollTop = 0; } } } };
    }
    // v376 (Sup 39–49): OAEs · P09 e P14A em sup-oaes.js (window.SupOaes, carregado na hora, como a grade de Dados do mês)
    var oaP = null, oaErr = '';
    function oaEd() { return !!(window.SupOaes && window.SupOaes.editando()); }   // cadastro de OAE em edição ou carga gravando: nada redesenha por cima
    function comOaes() {
      if (window.SupOaes) return Promise.resolve(window.SupOaes);
      if (oaP) return oaP;
      oaP = new Promise(function (ok, no) {
        var sc = document.createElement('script'); sc.src = 'sup-oaes.js';
        sc.onload = function () { if (window.SupOaes) ok(window.SupOaes); else { oaP = null; sc.remove(); no(new Error('página incompleta')); } };
        sc.onerror = function () { oaP = null; sc.remove(); no(new Error('sem sinal para carregar a página')); };
        document.head.appendChild(sc);
      });
      return oaP;
    }
    function oaPg() {
      if (window.SupOaes) return window.SupOaes.pagina(oaCtx());
      if (oaErr) return tit('OAEs · P09 e P14A', '<span class="sup-falta">Não deu para abrir a página (' + esc(oaErr) + ').</span>', '<button type="button" class="btn" data-s="oa-carrega">Tentar de novo</button>');   // não tenta sozinha
      comOaes().then(function () { oaErr = ''; }, function (e) { oaErr = e && e.message ? e.message : 'erro'; }).then(function () { if (pg.indexOf('oae') === 0) desenha('manter'); });
      return tit('OAEs · P09 e P14A', 'Carregando…');
    }
    function oaCtx() {
      return { api: api, esc: esc, tit: tit, erroTxt: erroTxt, histHtml: histHtml, pg: function () { return pg; },
        histLimpa: function (a, k) { histCk(); delete histC[a + '|' + k]; },
        erroOae: function (e) { var m = e && e.message ? String(e.message) : ''; return /conflito/.test(m) ? 'outra pessoa salvou esta OAE antes' : erroTxt(e); },
        redesenha: function () { if (f && f.isConnected && pg.indexOf('oae') === 0) desenha('manter'); },
        assin: function () { return zAssin(Z08B_RESP); },   // v380: a assinatura do coordenador no fim do volume (só quando o Administrador monta)
        medOae: function () {   // v419 (T12): a medição de trabalho e as OAEs que ela tem (null enquanto lê)
          if (!msD) { msCarrega(); return msErr ? { erro: msErr } : null; }
          var u = msUlt(); if (!u) return null;
          var r = msR || msRasc(), it = u.dados.itens || [], px = msProx(u);
          if (!r && !msEntregue(u) && msFechadas() > 1) {   // (Neon, v419; N16) fechada e não entregue: ela continua a de trabalho
            var bF = function (t) { var l = msOaeItem(it, t, u.dados); return it.filter(function (x) { return x.l === l; })[0] || null; };
            return { n: u.n, ref: u.ref, rasc: false, fechada: true, oae: msOaeLimpa(u.dados.oae), b09: bF('p09'), b14: bF('p14'), usadas: msOaeUsadas() };
          }
          var o = r ? msOaeLimpa(r.dados && r.dados.oae) : null, b = function (t) { var l = r ? msOaeItem(it, t, r.dados) : msOaePadrao(it, t); return it.filter(function (x) { return x.l === l; })[0] || null; };
          return { n: r ? r.n : px.n, ref: r ? r.ref : px.ref, rasc: !!r, oae: o, b09: b('p09'), b14: b('p14'), usadas: msOaeUsadas() };
        } };   // v380: a assinatura do coordenador no fim do volume (só quando o Administrador monta)
    }
    function dmBarra() { return '<div class="sup-dm-volta"><button type="button" class="btn small" data-s="dm-volta">‹ Dados do mês</button></div>'; }
    function dmCtx() {
      return {
        api: api, esc: esc, tit: tit, hoje: hoje, dBr: dBr, desenha: desenha,
        artRef: artRef, relRef: relRef, mesSoma: mesSoma, mesNome: mesNome, mesMed: mesMed,
        mesCarrega: mesCarrega, msCarrega: msCarrega, icmCarregaLista: icmCarregaLista,
        mesLido: function () { return !!mesRows && mesLeu; }, mesErr: function () { return mesErr; }, mesRow: mesRow,   // v394 (C4): sem leitura válida a grade não abre (o erro aparece no alto)
        mesSel: function () { return mesSel; }, concSit: concSit, usarMes: function (iso) { if (!mesR && !edAberta() && iso && mesSel !== iso && !selMed(iso)) { mesSel = iso; mesAuto = false; } },   // v383 (C20)
        ocupado: function () { return mesGrav || chGrav; }, setOcupado: function (b) { mesGrav = !!b; },
        cts: function () { return supConstr(mesSel); },
        partesDe: partesDe, opcional: function (cid) { return p14Opc(cid); }, tecDe: function (cid) { return p14Cod(cid); }, mesAntDe: mesAntDe, p14Dec: function (n) { return p14De(n).st === 'decidir'; }, foraP14: function (cid) { return P14_CAND.indexOf(cid) >= 0 && !p14Cod(cid) ? p14De(p14N()).st === 'decidir' ? 'os contratos dos Produtos 14 deste mês ainda não foram escolhidos em Nossa medição' : 'este contrato não tem Produto 14 neste mês (Nossa medição · Contratos do mês)' : ''; },
        comecouEm: comecouEm, seiDe: seiDe, seiEnt: seiEnt, copiaDe: copiaDe, mesGuarda: mesGuarda, erroTxt: erroTxt, tecOk: tecOk, PARTE_NOME: PARTE_NOME,
        ctRot: ctRot, ctCorDe: ctCorDe, executora: function (cid) { var c = ct(cid); return c ? String(c.executora || '').split(' (')[0] : ''; },
        constr: function () { return msD ? (msD.constr || []) : null; }, msErr: function () { return msErr; },
        icmCobre: function (cid, iso, t) {   // v390 (N20): as linhas da planilha do mês no trecho do contrato (as mesmas do relatório); null enquanto lê
          if (icmMesErr[iso]) return { erro: icmMesErr[iso] };
          var m = icmMes[iso]; if (!m) { icmCarregaMes(iso); return null; }
          var c = ctX(cid); if (!m[t] || !c) return { n: 0 };
          var l = icmLinhasCt(iso, c, t) || [];
          return { n: l.length, km: Math.round(l.reduce(function (a, x) { return a + (Number(x[3]) || 0); }, 0) * 10) / 10 };
        },
        relerGrade: function (iso) {   // v390 (Neon): o "Ler de novo" da grade relê também o SIAC que falhou e o ICM do mês
          supConstr(iso).forEach(function (cid) { if (!pvVai[cid]) { delete pvErr[cid]; delete pvDados[cid]; } });
          delete icmMesErr[iso]; icmCarregaMes(iso, true); desenha('manter');
        },
        icmLido: function () { return !!icmLista; }, icmTem: icmTem, icmDe: function (cid) { var tem = function (t) { return icmCts(t).some(function (c) { return c.id === cid; }); }; return tem('pav') ? 'pav' : tem('npav') ? 'npav' : ''; },
        // abre a página de hoje no contrato, no item e no mês da grade, com "‹ Dados do mês" para voltar
        abrirItem: function (v, cid, iso, o) {
          if (pg !== 'dmes') return;
          if (iso !== mesSel && edAberta()) { api.toast('Há uma edição aberta sem salvar: salve ou cancele antes de abrir outro mês.', 5000); return; }   // v383 (C20), antes do mesSai, que limpa a edição
          if (!mesSai()) return;
          if (!selMed(iso)) { mesSel = iso; mesAuto = false; } if (cid) { mesCid = cid; icmCt = cid; } if (o && o.avTab) avTab = o.avTab;
          if (o && o.pvN && cid) pvAte[cid] = o.pvN;
          else if (o && o.pvFalta && cid) { pvAte[cid] = o.pvAte || -1; pvMesFalta[cid] = mesNome(iso); api.toast(o.pvFalta, 8000); }   // (Sol, 18ª) sem a medição do mês: a tabela para antes dele (ou sem limite) e avisa   // (Sol, F3 2ª) a célula do SIAC abre o Previsto e realizado na medição daquele mês
          dmVolta = true; ir(v);
        }
      };
    }

    // ---------------- ações
    // v400 (C11): um seletor que acha o mesmo campo depois de refazer a página (id, name ou o primeiro data-* que seja único)
    // (Astra, v402, 2ª) o que foi preenchido e ainda não chegou ao estado da página (ex.: Juntar à mão, contrato e número) volta ao campo quando a página se refaz por virar o aparelho
    function camposMexidos() {
      var r = []; if (!f) return r;
      Array.prototype.forEach.call(f.querySelectorAll('.sup-pg input, .sup-pg select, .sup-pg textarea'), function (el) {
        if (el.type === 'file' || el.disabled) return;
        var k = focoChave(el, f); if (!k) return;
        if (el.type === 'checkbox' || el.type === 'radio') { if (el.checked !== el.defaultChecked) r.push([k, 'c', el.checked]); return; }
        if (el.tagName === 'SELECT') { var d = Array.prototype.filter.call(el.options, function (o) { return o.defaultSelected; })[0]; if (d ? el.value !== d.value : el.selectedIndex > 0) r.push([k, 'v', el.value]); return; }
        if (el.value !== el.defaultValue) r.push([k, 'v', el.value]);
      });
      return r;
    }
    function camposDevolve(r) { r.forEach(function (m) { var l = f && f.querySelectorAll(m[0]); if (!l || l.length !== 1) return; if (m[1] === 'c') l[0].checked = m[2]; else if (l[0].tagName !== 'SELECT' || Array.prototype.some.call(l[0].options, function (o) { return o.value === m[2]; })) l[0].value = m[2]; }); }
    function focoChave(el, raiz) {   // só serve um seletor que ache um campo só
      var q = function (v) { return String(v).replace(/["\\]/g, '\\$&'); }, t = el.tagName.toLowerCase(), c = [];
      if (el.id) c.push('#' + (window.CSS && CSS.escape ? CSS.escape(el.id) : el.id));
      if (el.name) c.push(t + '[name="' + q(el.name) + '"]');
      for (var i = 0; i < el.attributes.length; i++) { var a = el.attributes[i]; if (/^data-/.test(a.name) && !/^data-trav/.test(a.name)) c.push(t + '[' + a.name + (a.value ? '="' + q(a.value) + '"' : '') + ']'); }   // (Astra, v400) o atributo sem valor também identifica
      for (var j = 0; j < c.length; j++) { try { var l = raiz.querySelectorAll(c[j]); if (l.length === 1 && l[0] === el) return c[j]; } catch (er) { /* seletor inválido */ } }
      return null;
    }
    function desenha(foco) {
      if (!f || !f.isConnected) return;
      anxSess();   // (Sol, 16ª rodada) trocou a pessoa: o que a anterior montou some antes de qualquer página ler
      var pgEl = f.querySelector('.sup-pg'), y = pgEl ? pgEl.scrollTop : 0;
      // v400 (C11): a rolagem de lado das tabelas e da fileira das páginas volta como estava (antes ia para o começo a cada leitura)
      // (Astra, v400) cada tabela é reconhecida pelo que é (classe, 1ª linha e largura): outra tabela no mesmo lugar abre como abriria
      var LADO = '.sup-nav, .sup-abas, .sup-tab, .sup-mes-g, .sup-pv-curva, .sup-rb-tab, .sup-mp-pn, .sup-dipv-pg, .sup-oa-svgw, .sup-oa-tira', lados = {};   // v410: o croqui ampliado e a faixa das fotos também
      var sigL = function (g) { var r = g.querySelector('tr'); return g.className + '|' + (g.getAttribute('data-k') || '') + '|' + (r ? r.textContent.replace(/\s+/g, ' ').slice(0, 200) : '') + '|' + g.scrollWidth; };
      if (foco === 'manter') Array.prototype.forEach.call(f.querySelectorAll(LADO), function (g) { var k = sigL(g); (lados[k] = lados[k] || []).push(g.scrollLeft); });
      var navX = (f.querySelector('.sup-nav') || {}).scrollLeft || 0;
      var ae = document.activeElement, foco0 = null;   // v392 (N15)
      var fk = ae && f.contains(ae) && ae.getAttribute && /^(INPUT|TEXTAREA|SELECT)$/.test(ae.tagName) ? focoChave(ae, f) : null;   // v400 (C11): qualquer campo, não só o Processo SEI
      if (fk) { foco0 = { sel: fk }; if (ae.type !== 'date' && ae.type !== 'checkbox' && ae.type !== 'radio' && ae.type !== 'file' && ae.tagName !== 'SELECT') { foco0.v = ae.value; try { foco0.a = ae.selectionStart; foco0.b = ae.selectionEnd; } catch (er) { foco0.a = null; } } }   // o texto ainda sem "change" também volta
      else if (ae && f.contains(ae) && ae.getAttribute && ae.getAttribute('data-pac-ent')) { foco0 = { k: ae.getAttribute('data-pac-ent') }; if (ae.type !== 'date') { try { foco0.a = ae.selectionStart; foco0.b = ae.selectionEnd; } catch (er) { /* sem seleção */ } } }
      var cqC0 = f.querySelector('.sup-oa-cheia'), cqY = cqC0 ? cqC0.scrollTop : 0, cqK = cqC0 ? cqC0.getAttribute('data-k') : '';   // v410: o croqui em tela cheia fica na mesma altura a cada toque (a mesma inspeção)
      var foY = (f.querySelector('.sup-fo-l') || {}).scrollTop || 0, foF = ae && ae.closest && f.contains(ae) && ae.closest('.sup-folha') ? (ae.getAttribute('data-v') || 'x') : null;   // v401: a folha "Escolher página" fica onde estava
      f.innerHTML = html();
      var fo2 = f.querySelector('.sup-fo-l'); if (fo2 && foY) fo2.scrollTop = foY;
      var cq2 = f.querySelector('.sup-oa-cheia'); if (cq2 && cqY && cq2.getAttribute('data-k') === cqK) cq2.scrollTop = cqY;
      // v410 (3ª revisão do Astra): na tela cheia do croqui o foco não se perde num redesenho (também os que chegam depois, quando
      // as fotos terminam de carregar ou a gravação responde): volta ao mesmo botão; se ele sumiu, a um lugar seguro dentro dela,
      // marcado com data-foco-auto para que o croqui ainda possa escolher outro destino
      if (cq2 && cqC0 && ae && cqC0.contains(ae) && (!document.activeElement || document.activeElement === document.body || !cq2.contains(document.activeElement))) {
        var cqA = ae.getAttribute('data-s') ? ae.tagName.toLowerCase() + '[data-s="' + ae.getAttribute('data-s') + '"]' : ae.getAttribute('data-oa') ? ae.tagName.toLowerCase() + '[data-oa="' + ae.getAttribute('data-oa') + '"]' : '';   // com a tag: o pino do desenho (<g>) tem o mesmo data-s
        if (cqA && ae.hasAttribute('data-v')) cqA += '[data-v="' + String(ae.getAttribute('data-v')).replace(/["\\]/g, '\\$&') + '"]';
        var cqZ = ae.closest('.sup-oa-tw') ? '.sup-oa-tw ' : '', cqL = [];
        try { cqL = cqA ? [].filter.call(cq2.querySelectorAll(cqZ + cqA), function (z) { return z.getClientRects().length && !z.disabled; }) : []; } catch (er) { cqL = []; }
        if (cqL[0]) cqL[0].focus({ preventScroll: true });
        if (!cq2.contains(document.activeElement)) { var cqF = cq2.querySelector('.sup-oa-tb[aria-pressed="true"]') || cq2.querySelector('[data-esc-fecha]'); if (cqF) { cqF.setAttribute('data-foco-auto', '1'); cqF.focus({ preventScroll: true }); } }
      }
      if (ftAb) { var ftX = f.querySelector('.sup-ft'); if (ftX && !ftX.contains(document.activeElement)) { var ftY = ftX.querySelector('.btn'); if (ftY) ftY.focus({ preventScroll: true }); } }   // v441: o foco não sai da janela das fotos num redesenho
      if (foF) { var fe = foF === 'x' ? f.querySelector('.sup-fo-x') : f.querySelector('.sup-fo-li[data-v="' + foF + '"]'); if (fe) fe.focus({ preventScroll: true }); }
      // avaliação e check list: no celular a tabela abre já no fim (o mês escolhido fica à direita)
      Array.prototype.forEach.call(f.querySelectorAll(LADO), function (g) {
        var l = lados[sigL(g)], v = l && l.length ? l.shift() : null;
        if (v != null) g.scrollLeft = v; else if (g.classList.contains('sup-mes-g')) g.scrollLeft = g.scrollWidth;
      });
      var nav2 = f.querySelector('.sup-nav'); if (nav2 && navX) nav2.scrollLeft = navX;
      var p2 = f.querySelector('.sup-pg');
      if (p2 && (foco === 'manter' || foco === 'manterY')) p2.scrollTop = y;   // manterY: a pessoa trocou o que a tabela mostra; só a altura fica
      else if (p2) p2.scrollTop = 0;
      if (foco0) { var nfl = foco0.sel ? f.querySelectorAll(foco0.sel) : f.querySelectorAll('[data-pac-ent="' + foco0.k + '"]'), nf = nfl.length === 1 ? nfl[0] : null; /* (Astra, v400) só se ainda for um campo só */ if (nf && foco0.v != null && nf.value !== foco0.v && !nf.disabled) { nf.value = foco0.v; nf.addEventListener('blur', function () { nf.dispatchEvent(new Event('change', { bubbles: true })); }, { once: true }); } /* (Astra, v400) ao sair do campo, o texto devolvido vai para a página como se tivesse sido digitado agora */ if (nf) { try { nf.focus({ preventScroll: true }); if (foco0.a != null && nf.setSelectionRange) nf.setSelectionRange(foco0.a, foco0.b); } catch (er) { /* campo de data */ } } }
      // v384 (N13): gravando, nada se digita (a resposta do banco marcava como salvo o que chegou depois do envio)
      if ((msGrav && pg === 'medsup') || (mesGrav && mesR)) [].forEach.call(f.querySelectorAll('.sup-pg input, .sup-pg select, .sup-pg textarea'), function (x) { if (!x.disabled) { x.disabled = true; x.setAttribute('data-trav-grav', '1'); } });
    }
    // v383 (N14): a pergunta de sair sem salvar, a mesma para o menu, o ×, o Esc e o Voltar (antes faltavam páginas, como o Previsto)
    function sujoMsg() {
      if (pg === 'art') return 'As certidões ou a ART da supervisão têm mudanças não salvas. Sair sem salvar?';
      if (pg === 's393') return 'A Supervisão no mês tem mudanças não salvas. Sair sem salvar?';
      if (pg.indexOf('rel:') === 0) return 'Há texto escrito nas marcas da Prévia que não foi usado. Sair sem salvar?';
      if (pg.indexOf('ficha:') === 0) return 'A ficha tem mudanças não salvas. Sair sem salvar?';
      return 'Esta página tem mudanças não salvas. Sair sem salvar?';
    }
    function ir(v) {
      // v383 (N14): tocar de novo na página aberta só volta ao alto; refazer a página apagava o que estava digitado
      if (v === pg) { var p0 = f && f.querySelector('.sup-pg'); if (p0) p0.scrollTop = 0; return; }
      if (sujo && !window.confirm(sujoMsg())) return;
      if (v !== pg) { s3R = null; s3Msg = ''; ajR = {}; }
      if (v === 'anx' || v === 'rel' || v === 'pacote' || v === 'painel') { var rfB = relRef(); if (rfB) fimBancoLer(rfB.n, true); if (msD) a2Ler(true); }   // v429 (A2): e as versões das OAEs   // (revisão da v421) o que outro aparelho fez desde a última leitura
      if (eqR && eqSujo && v !== pg && !window.confirm('A equipe tem mudanças não salvas. Sair sem salvar?')) return;
      if (v !== pg && !mesSai()) return;
      if (v !== pg && pg === 'medsup' && !msSai()) return;
      if (v !== pg) { eqR = null; eqSujo = false; dipVer = null; mesR = null; mesSujo = false; if (pg === 'medsup') msLarga(); }
      if (v !== pg && pg.indexOf('oae') === 0 && window.SupOaes) { if (!window.SupOaes.podeSair()) return; window.SupOaes.sai(); }   // v376
      ftAb = ''; ftMotAb = ''; ftMg++;   // v441: a janela das fotos não volta sozinha
      sujo = false; pg = v; desenha();
      var h = f && f.querySelector('.sup-pg h3'); if (h) { h.setAttribute('tabindex', '-1'); try { h.focus({ preventScroll: true }); } catch (e) { /* navegador antigo */ } }
    }
    function gravar(cid) {
      var c = ctX(cid);
      if (!c || !api.pode()) return;
      var fi = JSON.parse(JSON.stringify(c.ficha && typeof c.ficha === 'object' ? c.ficha : {})), mud = 0, err = '', em = new Date().toISOString(), por = api.nome();
      camposDe(c).forEach(function (x) {
        var i = f.querySelector('[data-sf="' + x[0] + '"]'), d = f.querySelector('[data-sd="' + x[0] + '"]');
        if (!i) return;
        var v = i.value.trim(), desde = d ? d.value : '', h = Array.isArray(fi[x[0]]) ? fi[x[0]] : [], at = h.length ? h[h.length - 1] : null;
        if (x[0] === 'kmRelIni' || x[0] === 'kmRelFim') { var n = kmN(v); if (v && !isFinite(n)) { err = x[1] + ': escreva só o número (ex.: 383,40).'; return; } }
        if (at && at.v === v && (at.desde || '') === desde) return;
        if (!at && !v) return;
        if (at && (at.desde || '') === desde) { h[h.length - 1] = { v: v, desde: desde, fonte: 'cadastro', por: por, em: em }; }   // correção: o mesmo "vale desde"
        else h.push({ v: v, desde: desde || hoje(), fonte: 'cadastro', por: por, em: em });
        fi[x[0]] = h; mud++;
      });
      // v376 (melhoria 14): produtos e último mês na supervisão
      if (f.querySelector('[data-sp]') && c.id !== 'ct-393') {
        var a14 = artRef(), iso14 = a14 ? a14.ref + '-01' : mesPadrao(), ds = f.querySelector('[data-sp="desde"]'), fm = f.querySelector('[data-sp="fim"]');
        var vP = PRODS_FI.filter(function (p) { var i = f.querySelector('[data-sp="' + p + '"]'); return i && i.checked; }).join(','), dP = ds && /^\d{4}-\d{2}$/.test(ds.value) ? ds.value + '-01' : iso14;
        var pd0 = prodsFi(c, dP), hP = Array.isArray(fi.supProds) ? fi.supProds : [];
        var mx14 = [].some.call(f.querySelectorAll('[data-sp]:not([data-sp="fim"])'), function (i) { return i.dataset.mexeu; }), mxF = !!(fm && fm.dataset.mexeu);   // (Neon, 5ª e 6ª) só grava a parte mexida
        if (mx14 && (!pd0.ficha || pd0.l.join(',') !== vP)) {
          var iP = -1; hP.forEach(function (x, i) { if (x.desde === dP) iP = i; });
          if (iP >= 0) hP[iP] = { v: vP, desde: dP, fonte: 'cadastro', por: por, em: em }; else hP.push({ v: vP, desde: dP, fonte: 'cadastro', por: por, em: em });
          hP.sort(function (x, y) { return (x.desde || '') < (y.desde || '') ? -1 : (x.desde || '') > (y.desde || '') ? 1 : 0; });
          fi.supProds = hP; mud++;
        }
        var vF = fm && /^\d{4}-\d{2}$/.test(fm.value) ? fm.value : '', hF = Array.isArray(fi.supFim) ? fi.supFim : [], atF = hF.length ? hF[hF.length - 1] : null;
        if (mxF && (atF ? atF.v : '') !== vF) { hF.push({ v: vF, desde: hoje(), fonte: 'cadastro', por: por, em: em }); fi.supFim = hF; mud++; }
      }
      var st = f.querySelector('.sup-st');
      if (err) { if (st) st.textContent = err; return; }
      if (!mud) { if (st) st.textContent = 'Nada mudou.'; return; }
      if (c.id === 'ct-393') { if (!api.gravarSup || !api.gravarSup('ficha', fi)) { if (st) st.textContent = 'Não foi possível salvar agora.'; return; } }
      else { c.ficha = fi; api.salvar(c); }
      sujo = false; relRes = {}; anxDfpMemo = {};   // (Neon, 6ª) a ficha mudou: as prévias montadas antes ficam velhas
      api.toast('Ficha de ' + (api.ctNumero(c) || api.ctNome(c)) + ' salva (' + mud + (mud === 1 ? ' campo' : ' campos') + ').');
      desenha('manter');
    }
    function copiar() {
      var t = [COLS].concat(mestraLinhas()).map(function (r) { return r.join('\t'); }).join('\n');
      api.copiar(t).then(function () { api.toast('Lista mestra copiada: cole no Word ou no Excel.', 4000); }, function () { api.toast('Não foi possível copiar neste aparelho.', 5000); });
    }
    function abrir(v) {
      pg = v || 'geral'; sujo = false; dmVolta = false; ajR = {}; anxDocs = {}; eqR = null; eqSujo = false; dipVer = null; assin = null; assinErr = '';
      s3R = null; s3Msg = ''; s3Grav = false; s3Ses++;
      if (mesAuto) mesSel = null;   // v389 (Neon, 2ª): a janela reaberta recalcula o mês automático na leitura
      icmMesErr = {}; dmErr = ''; pacErr = '';   // (Neon, v390/v391) reabrir a janela tenta de novo
      mesR = null; mesR0 = null; mesSujo = false; mesGrav = false; mesDepois = null; eqLendo = false; mesFila = false; mesRows = null; mesLeu = false; mesErr = ''; icmLista = null; icmMes = {}; icmErr = ''; icmCt = ''; msD = null; msR = null; msSujo = false; msErr = ''; msGrav = false; msXl = null; msAbre++; msOaeAb = false; msOaeCand = null; msOaeVai = false; msOaeErr = ''; msOaeLe = {}; msLevAb = null; msLevTx = null; icmListaErr = false; chCola = ''; chColaT = ''; chTodos = false; chGrav = false; ftAb = ''; ftMotAb = ''; ftVai = false; ftMg++; pvDados = {}; pvErr = {}; pvVai = {}; ssEst = {}; if (!mesSel) { mesSel = mesPadrao(); mesAuto = true; } dipAuto = true; oaErr = ''; if (window.SupOaes) window.SupOaes.zera();
      // v402 (C15): virou o aparelho ou mudou a largura da janela: a página se refaz no jeito certo (celular ou computador), sem perder rolagem nem o que se digita
      mqSolta(); mqF = function () { if (!f) return; if (pgFolha && !mqC.matches) { pgFolha = false; var fo8 = f.querySelector('.sup-folha'); if (fo8) fo8.remove(); } if (pg === 's393') s3Captura(); if (pg !== 's393' && (sujo || eqR || mesR || msSujo || oaEd())) return; var mods = camposMexidos(); desenha('manter'); camposDevolve(mods); };   /* (Astra, v402) com edição aberta a página não se refaz (só o CSS muda); a chuva é guardada antes, como nas leituras por trás */
      try { mqC = window.matchMedia(CORTE_CEL); if (mqC.addEventListener) mqC.addEventListener('change', mqF); else mqC.addListener(mqF); } catch (e) { mqC = null; }
      pgFolha = false; f = api.modal(html(), null, 'sup-box', function () { f = null; pgFolha = false; mqSolta(); if (window.SupOaes) window.SupOaes.zera(); });   // v376: fechou, o que estava no meio das OAEs para
      if (f.parentNode) f.parentNode.podeFechar = function () { if (window.SupOaes && window.SupOaes.janela && window.SupOaes.janela()) return false;   /* v411: a janela do croqui fecha sozinha */ if (ftAb && f && f.querySelector('.sup-ft')) { ftFecha(); return false; } var fo9 = pgFolha && f && f.querySelector('.sup-folha'); if (fo9 && fo9.getClientRects().length) { fechaFolha(); return false; } return podeSair(); };   /* v401: com a folha "Escolher página" aberta, Esc e Voltar fecham só a folha */
      f.addEventListener('click', function (e) {
        var b = e.target.closest('[data-s]');
        if (!b) return;
        var a = b.dataset.s;
        if (a === 'pg-folha') { pgFolha = true; if (!f.querySelector('.sup-folha')) f.insertAdjacentHTML('beforeend', folhaHtml(pgOn())); var fl0 = f.querySelector('.sup-fo-li[aria-current]') || f.querySelector('.sup-fo-li'); if (fl0) { fl0.focus({ preventScroll: true }); fl0.scrollIntoView({ block: 'nearest' }); } return; }
        if (a === 'pn-todos') { pnTodos[b.dataset.v] = !pnTodos[b.dataset.v]; desenha('manter'); var bt3 = f.querySelector('[data-s="pn-todos"][data-v="' + b.dataset.v + '"]'); if (bt3) { bt3.focus({ preventScroll: true }); bt3.scrollIntoView({ block: 'nearest' }); } return; }
        if (a === 'pg-folha-x') { fechaFolha(); return; }
        if (a === 'pg' && b.closest('.sup-folha')) { if (b.dataset.v === pg) { fechaFolha(); return; } var dv = dmVolta, pg0 = pg; pgFolha = false; dmVolta = false; ir(b.dataset.v); if (pg === pg0) { dmVolta = dv; fechaFolha(); } return; }   /* a página aberta: só fecha (N14); a de cima de uma subpágina volta a ela, como na coluna do computador; troca recusada: a folha fecha e nada mais muda */
        if (a === 'pg') { if (b.closest('.sup-nav, .sup-abas')) dmVolta = false; if (b.dataset.mes && b.dataset.v !== pg) { if (!mesSai()) return; if (!relOcupado()) selMed(b.dataset.mes); } var ro = b.dataset.rola; ir(b.dataset.v); if (ro && f) { var sc0 = f.querySelector('#supSec-' + ro), h40 = sc0 && sc0.querySelector('h4'); if (sc0) sc0.scrollIntoView({ block: 'start' }); if (h40) { h40.setAttribute('tabindex', '-1'); try { h40.focus({ preventScroll: true }); } catch (e) { /* navegador antigo */ } } } }   // v434: o aviso do Painel abre já nos Textos do mês
        else if (a === 'gravar') gravar(b.dataset.cid);
        else if (a === 'cert-salvar') certSalvar();
        else if (/^s3-/.test(a)) s3Acao(a);
        else if (/^ss-/.test(a)) ssAcao(a, b);   // v434
        else if (a === 'conc-dec') concGrava(b);
        else if (a === 'aj-usa' || a === 'aj-volta') ajGrava(b, a === 'aj-usa');
        else if (a === 'hist-ver') histVer(b.getAttribute('data-a'), b.getAttribute('data-k'));
        else if (a === 'evt-poe') { var cE = b.getAttribute('data-cid'), tp = f.querySelector('[data-evt="tipo"]'), tx = f.querySelector('[data-evt="txt"]'), vt = tx ? tx.value.trim() : '';
          if (!vt) { api.toast('Escreva o que foi (ex.: 3º TA, prazo até 30/06/2027).', 4000); return; }
          evtGrava(cE, function (l) { l.push({ tipo: tp ? tp.value : 'Outro', txt: vt.slice(0, 300), por: api.nome(), em: new Date().toISOString() }); }); }
        else if (a === 'evt-tira') { var iE = +b.getAttribute('data-i'); evtGrava(b.getAttribute('data-cid'), function (l) { if (!l[iE] || !window.confirm('Tirar o evento "' + l[iE].tipo + ': ' + l[iE].txt + '"?')) return false; l.splice(iE, 1); }); }
        else if (a === 'mpn-ok') { var vm = b.getAttribute('data-v'); SUP_MP_NOVAS = SUP_MP_NOVAS.filter(function (x) { return x.cid !== vm; }); desenha('manter'); }
        else if (a === 'af-salvar' || a === 'af-46') artSupSalvar(a === 'af-46');
        else if (a === 'copiar') copiar();
        else if (a === 'med') { var md = api.medicoes(); if (md && podeSair()) api.closeModal(md); }
        else if (/^(eq|eqq|dip|as)-|^dip$/.test(a)) eqAcao(a, b);
        else if (/^mes-/.test(a)) mesAcao(a, b);
        else if (a === 'dm-volta') { dmVolta = false; ir('dmes'); }
        else if (a === 'dm-carrega') { dmErr = ''; desenha('manter'); }   // v390: tenta carregar a grade de novo
        else if (/^dm-/.test(a)) { if (window.SupDadosMes) window.SupDadosMes.acao(dmCtx(), a, b); }
        else if (a === 'oa-carrega') { oaErr = ''; desenha('manter'); }   // v376: sup-oaes.js não carregou; de novo
        else if (a === 'sem-carrega') { semErr = ''; desenha('manter'); }
        else if (/^sem-/.test(a)) { if (window.SupSemanais) window.SupSemanais.acao(semCtx(), a, b); }   // v445
        else if (/^oa-/.test(a)) { if (window.SupOaes) window.SupOaes.acao(oaCtx(), a, b); }   // v376: OAEs   // F3: a grade Dados do mês
        // v372: os botões da página Anexos (o "Tentar de novo" da v370 ficava dentro do mesAcao e nunca era chamado)
        else if (/^ft-/.test(a)) ftAcao(a, b);   // v441
        else if (a === 'anx-tenta') anxTenta();
        else if (a === 'anx-usar') anxUsar(b.dataset.cid, b.dataset.tipo, b.dataset.id, b.dataset.nome);
        else if (a === 'anx-abre') { anxAberto[b.dataset.p] = !anxAberto[b.dataset.p]; if (!anxAberto[b.dataset.p]) anxTodos = false; desenha('manter'); }
        // (Sol, F5 1ª rodada) "Ver todos" abre linha por linha: cada uma fecha pelo próprio botão
        else if (a === 'anx-todos') { anxTodos = !anxTodos; anxAberto = {}; if (anxTodos) rels4().forEach(function (x) { if (x[2] === 3) anxAberto[x[3] || x[0]] = true; }); desenha('manter'); }
        else if (a === 'anx-word') anxWord(b.dataset.p);
        else if (a === 'anx-mk') fimReconfere(b.dataset.p);
        else if (a === 'anx-baixa') anxBaixaPdf(b.dataset.p);
        else if (a === 'fim-reler') { var rfR = relRef(); if (rfR) { fimBancoLer(rfR.n, true); desenha('manter'); } }
        else if (a === 'fim-sobe') { var rfS = relRef(); if (rfS) fimSobe(b.dataset.p + '|' + rfS.n, true); }   // v421 (C5)
        else if (a === 'anx-zip') anxZip();
        else if (a === 'a2-monta') a2Monta(b.dataset.p);   // v429 (A2)
        else if (a === 'a2-reler') { a2Ler(true); desenha('manter'); }
        else if (/^pac-/.test(a)) { if (pacObj()) pacObj().acao(a, b); }   // v373 (F5)
        else if (a === 'av-tab') { avTab = b.dataset.v; desenha('manterY'); }
        else if (/^ms-/.test(a)) msAcao(a, b);
        else if (a === 'pv-salvar') pvSalvar(b.dataset.cid);
        else if (/^pv-(copiar|png|img|bdp-copiar|bdp-img)$/.test(a) && pvAte[b.dataset.cid] === -1) api.toast('Escolha antes até qual medição vai a tabela.', 5000);
        else if (a === 'pv-copiar') pvCopiar(b.dataset.cid);
        else if (a === 'pv-png') pvPng(b.dataset.cid);
        else if (a === 'pv-img') pvImg(b.dataset.cid);
        else if (a === 'pv-bdp-copiar') pvBdpCopiar(b.dataset.cid);
        else if (a === 'pv-bdp-img') pvBdpImg(b.dataset.cid);
        else if (a === 'pv-de-novo') { delete pvErr[b.dataset.cid]; pvCarrega(b.dataset.cid); desenha('manter'); }
        else if (a === 'icm-ct') { icmCt = b.dataset.cid; desenha('manter'); }
        else if (a === 'ch-esc') chuvaEscolhe(b.dataset.c, b.dataset.v);   // v439
        else if (a === 'rel-bl') { relSel[b.dataset.p] = b.dataset.v; desenha('manter'); }
        else if (a === 'rel-word') relMontar(b.dataset.p, b.dataset.v);
        else if (a === 'mp-png' || a === 'mp-pdf' || a === 'mp-zip') mpBaixar(a.slice(3));
        else if (a === 'mp-enq') { mpEnq = b.dataset.v; desenha('manter'); }
        else if (a === 'mp-limpar') { mpIds = []; desenha('manter'); }
        else if (a === 'mp-rele') { mpErr = ''; mpErrCh = ''; desenha('manter'); }   // v395 (N26)
        else if (a === 'logos-rele') { logosErr = ''; logosP = null; desenha('manter'); }   // v395 (N27)
        else if (a === 'mp-folha') { mpFolha = b.dataset.v === '1'; desenha('manter'); }
        else if (a === 'mp-todos') {
          var gi = MP_GR.filter(function (g) { return g[2] === b.dataset.v; })[0], todos = (mpCts() || []).filter(function (c) { return c.id !== '393' && gi && gi[1](c); }).map(function (c) { return c.id; });
          var tem = todos.every(function (id) { return mpIds.indexOf(id) >= 0; });
          mpIds = tem ? mpIds.filter(function (id) { return todos.indexOf(id) < 0; }) : mpIds.concat(todos.filter(function (id) { return mpIds.indexOf(id) < 0; }));
          mpOrdena(); desenha('manter');
        }
      });
      f.addEventListener('change', function (e) {
        var t = e.target;
        if (pg === 'semanais' && window.SupSemanais && window.SupSemanais.campo(semCtx(), t, true)) return;   // v445
        if (t.hasAttribute && t.type === 'checkbox' && (t.hasAttribute('data-ssk') || t.hasAttribute('data-ssrot') || t.hasAttribute('data-ssr') || t.hasAttribute('data-ssup'))) { ssCampo(t); return; }   // v434: o quadro do SIAC
        if (t.hasAttribute && t.hasAttribute('data-evt-pdf')) {   // v376 (melhoria 15): o PDF do evento vai para o Drive da medição do 393 (entra no pacote)
          var cP = t.getAttribute('data-evt-pdf'), rP = relRef(), fP = t.files, cc = ctX(cP);
          if (rP && rP.iso !== mesSel) api.toast('Escolha no alto a medição de ' + mesNome(mesSel) + ' para anexar o PDF deste mês.', 6000);
          else if (!rP) api.toast('Lendo a medição da supervisora… tente de novo em instantes.', 5000);
          else if (fP && fP.length) anxEnviar('evt-' + cP, 'evento do mês (' + (cc ? relRot(cc) : cP) + ')', fP, { soPacote: true });   // (Neon, 5ª) não está em relatório: não derruba os PDFs finais
          t.value = ''; return;
        }
        if (t.hasAttribute && (t.hasAttribute('data-oa') || t.hasAttribute('data-oa-arq') || t.hasAttribute('data-oa-ck'))) { if (window.SupOaes) window.SupOaes.muda(oaCtx(), t); return; }   // v376
        if (t.hasAttribute && t.hasAttribute('data-ch-todos')) { chTodos = t.checked; return; }   // v439
        if (t.hasAttribute && t.hasAttribute('data-chuva-up')) { var fs = t.files; chuvaImporta(t.getAttribute('data-chuva-up'), fs, t.getAttribute('data-ant')); t.value = ''; return; }
        if (t.hasAttribute && t.hasAttribute('data-pva')) { pvAte[t.getAttribute('data-pva')] = Number(t.value); desenha('manter'); return; }
        if (t.hasAttribute && (t.hasAttribute('data-mss') || t.hasAttribute('data-mso9') || t.hasAttribute('data-mso14') || t.hasAttribute('data-mso'))) { msCampo(t); return; }   // v419: e as OAEs do mês
        if (t.hasAttribute && (t.hasAttribute('data-p14c') || t.hasAttribute('data-p14l'))) { clearTimeout(p14T); msCampo(t); desenha('manter'); return; }   // v446
        if (t.hasAttribute && t.hasAttribute('data-p14q')) { msCampo(t); clearTimeout(p14T); p14T = setTimeout(p14Redes, 250); return; }   // sem redesenhar na hora: o clique logo depois de digitar não se perde
        if (t.hasAttribute && (t.hasAttribute('data-msk') || t.hasAttribute('data-msr') || t.hasAttribute('data-msp'))) { msCampo(t); desenha('manter'); return; }
        if (t.hasAttribute && t.hasAttribute('data-msd')) { msCampo(t); clearTimeout(msMemT); msMemT = setTimeout(msMemAvisos, 250); return; }   // v442: sem redesenhar a página: o clique logo depois de digitar não se perde
        if (t.hasAttribute && t.hasAttribute('data-rel-mod')) { var fm = t.files && t.files[0]; t.value = ''; if (fm) { relModelo[t.getAttribute('data-rel-mod')] = fm; relRes[t.getAttribute('data-rel-mod')] = null; desenha('manter'); } return; }
        if (t.hasAttribute && t.hasAttribute('data-mp-ct')) { mpSel = t.value; mpFolha = false; desenha('manter'); return; }
        if (t.hasAttribute && t.hasAttribute('data-mp-ck')) { var idc = t.getAttribute('data-mp-ck'); mpIds = mpIds.filter(function (x) { return x !== idc; }); if (t.checked) mpIds.push(idc); mpOrdena(); desenha('manter'); return; }
        if (t.hasAttribute && t.hasAttribute('data-mp-tit')) { mpTit = t.value.replace(/\s+/g, ' ').trim(); desenha('manter'); return; }
        if (t.hasAttribute && t.hasAttribute('data-mp-elab')) { mpElab = t.value; desenha('manter'); return; }
        if (t.hasAttribute && t.hasAttribute('data-sel-med')) {
          var rfV = relRef(), volta = function () { if (rfV) t.value = rfV.iso; };
          if (relOcupado()) { volta(); api.toast('Espere terminar o que está sendo montado (' + (anxOcupa || anxEnv || (a2PedVivo() ? 'o PDF final de uma OAE' : 'relatório')) + ') para trocar a medição.', 5000); return; }
          if (!podeSairEdicao()) { volta(); return; }   // cancelou: o seletor volta e a página fica como estava
          selMed(t.value); desenha('manterY'); return;
        }
        if (t.hasAttribute && t.hasAttribute('data-rel-n')) { relN = Number(t.value) || null; relRes = {}; relCorte = { modo: 'epoca', data: '' }; desenha('manter'); return; }
        if (t.hasAttribute && t.hasAttribute('data-rel-corte') && relOcupado()) { desenha('manter'); api.toast('Espere terminar o que está sendo montado para trocar o corte.', 5000); return; }
        if (t.hasAttribute && t.hasAttribute('data-rel-corte')) { if (t.getAttribute('data-rel-corte') === 'modo') relCorte.modo = t.value; else relCorte.data = /^\d{4}-\d{2}-\d{2}$/.test(t.value) ? t.value : ''; relRes = {}; desenha('manter'); return; }
        if (t.hasAttribute && t.hasAttribute('data-rel-xlsx')) { var fr = t.files && t.files[0]; t.value = ''; relAuditar(fr); return; }
        if (t.hasAttribute && t.hasAttribute('data-icm-up')) { var fi = t.files && t.files[0]; t.value = ''; icmImporta(fi); return; }
        if (t.hasAttribute && t.hasAttribute('data-me-xlsx')) { var fe = t.files && t.files[0]; t.value = ''; eqImporta(fe); return; }
        if (t.hasAttribute && t.hasAttribute('data-ms-xlsx')) { var fx = t.files && t.files[0]; t.value = ''; msExcel(Number(t.getAttribute('data-ms-xlsx')), fx); return; }
        if (t.attributes && [].some.call(t.attributes, function (x) { return x.name.indexOf('data-pac-') === 0; })) { if (pacObj()) pacObj().muda(t); return; }   // v373 (F5)
        if (t.hasAttribute && t.hasAttribute('data-anx-pdf')) { var fp = t.files && t.files[0]; t.value = ''; anxJunta(t.getAttribute('data-anx-pdf'), fp); return; }   // v372
        if (t.hasAttribute && t.hasAttribute('data-anx-up')) { anxEnviar(t.getAttribute('data-anx-up'), t.getAttribute('data-anx-nome'), t.files); t.value = ''; return; }   // v370
        if (t.hasAttribute && t.hasAttribute('data-assin-up')) { var fl = t.files && t.files[0]; assinEnviar(t.getAttribute('data-assin-up'), fl); t.value = ''; return; }
        if (t.hasAttribute && (t.hasAttribute('data-eq') || t.hasAttribute('data-eqp'))) eqCampo(t);
        if (t.hasAttribute && (t.hasAttribute('data-mn') || t.hasAttribute('data-mk') || t.hasAttribute('data-mc') || (t.hasAttribute('data-me') && t.tagName === 'SELECT') || (t.hasAttribute('data-mt') && t.tagName === 'SELECT'))) { mesCampo(t); if (t.getAttribute('data-mt') === 'oaeTeve') desenha('manter'); }
        if (t.hasAttribute && t.hasAttribute('data-mbd') && t.tagName === 'SELECT') { mesCampo(t); desenha('manter'); }
        if (t.hasAttribute && t.hasAttribute('data-dc')) { dipCfg = dipCfg || cfgPadrao(); dipAuto = false; dipCfg[t.getAttribute('data-dc')] = t.value; if (dipVer) desenha('manter'); }
      });
      f.addEventListener('keydown', function (e) {
        // v410: o croqui em tela cheia: Esc sai dela (não fecha a Supervisão) e o Tab não vai para trás dela
        var cqC = f.querySelector('.sup-oa-cheia');
        if (cqC && e.key === 'Escape') { var cqB = cqC.querySelector('[data-s="oa-cq-cheia"]'); e.preventDefault(); e.stopPropagation(); if (cqB && window.SupOaes) window.SupOaes.acao(oaCtx(), 'oa-cq-cheia', cqB); return; }
        if (cqC && e.key === 'Tab') { var cqF = [].filter.call(cqC.querySelectorAll('button:not([disabled]), select:not([disabled]), a[href], input:not([disabled])'), function (z) { return z.getClientRects().length; }), cqI = cqF.indexOf(document.activeElement); if (cqF.length && (e.shiftKey ? cqI <= 0 : cqI === cqF.length - 1 || cqI < 0)) { e.preventDefault(); cqF[e.shiftKey ? cqF.length - 1 : 0].focus(); return; } }
        var ftV = ftAb && f.querySelector('.sup-ft');   // v441: o Tab não sai da janela das fotos
        if (ftV && e.key === 'Tab') { var ftB = ftV.querySelectorAll('button:not([disabled]), textarea'), ftI = Array.prototype.indexOf.call(ftB, document.activeElement); if (ftB.length && (e.shiftKey ? ftI <= 0 : ftI === ftB.length - 1 || ftI < 0)) { e.preventDefault(); ftB[e.shiftKey ? ftB.length - 1 : 0].focus(); } return; }
        var foV = pgFolha && f.querySelector('.sup-folha'); if (foV && !foV.getClientRects().length) foV = null;   /* aberta e à vista (no computador ela não aparece) */
        if (e.key === 'Tab' && foV) { var fb = foV.querySelectorAll('button'), i0 = Array.prototype.indexOf.call(fb, document.activeElement); if (fb.length && (e.shiftKey ? i0 <= 0 : i0 === fb.length - 1 || i0 < 0)) { e.preventDefault(); fb[e.shiftKey ? fb.length - 1 : 0].focus(); } return; }   /* o Tab não sai da folha */
        var r = e.target.closest && e.target.closest('tr[data-s]');
        if (r && (e.key === 'Enter' || e.key === ' ') && /^oa-/.test(r.dataset.s)) { e.preventDefault(); if (window.SupOaes) window.SupOaes.acao(oaCtx(), r.dataset.s, r); return; }   // v376
        if (r && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); if (r.dataset.s === 'icm-ct') { icmCt = r.dataset.cid; desenha('manter'); } else ir(r.dataset.v); }
      });
      f.addEventListener('input', function (e) {
        if (pg === 'semanais' && window.SupSemanais && window.SupSemanais.campo(semCtx(), e.target, false)) return;   // v445
        if (e.target.hasAttribute && e.target.hasAttribute('data-ch-cola')) { chColaT = e.target.value; return; }   // v439
        if (e.target.hasAttribute && e.target.hasAttribute('data-msl')) { msLevTx = e.target.value; return; }   // v438
        if (e.target.hasAttribute && e.target.hasAttribute('data-ft-mot')) { ftMotR[e.target.getAttribute('data-ft-mot')] = e.target.value; return; }   // v441
        if (e.target.hasAttribute('data-ssn')) { ssCampo(e.target); return; }   // v434: o nome curto do serviço
        if (e.target.hasAttribute('data-pac-ent')) { if (pacObj()) pacObj().muda(e.target); return; }   // v392 (N15): o processo SEI fica guardado a cada letra
        if (e.target.hasAttribute('data-oa')) { if (window.SupOaes) window.SupOaes.campo(oaCtx(), e.target); return; }   // v376
        if (e.target.hasAttribute('data-eq') && e.target.type !== 'checkbox' || e.target.hasAttribute('data-eqq')) { eqCampo(e.target); return; }
        if (e.target.hasAttribute('data-me') && (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA') || e.target.hasAttribute('data-mbd') || e.target.hasAttribute('data-mt') || e.target.hasAttribute('data-mtc') || e.target.hasAttribute('data-mtp')) { mesCampo(e.target); return; }
        if (e.target.hasAttribute('data-p14q')) { msSujo = true; var st4 = f.querySelector('.sup-pe .sup-st'); if (st4) st4.textContent = 'Mudanças não salvas'; return; }   // v446: o valor entra ao sair do campo
        if (e.target.hasAttribute('data-msk') || e.target.hasAttribute('data-msd')) { if (/^q/.test(e.target.getAttribute('data-msd') || '')) { var vq = kmN(e.target.value); if (vq == null || (isFinite(vq) && vq >= 0)) msCampo(e.target); else msSujo = true; } else msCampo(e.target); var st = f.querySelector('.sup-st'); if (st) st.textContent = 'Mudanças não salvas'; return; }
        if (e.target.hasAttribute('data-af') || e.target.hasAttribute('data-ce') || e.target.hasAttribute('data-cv') || e.target.hasAttribute('data-s3c') || e.target.hasAttribute('data-s3p')) e.target.dataset.mexeu = '1';
        if (e.target.hasAttribute('data-aj')) { var rA = relRef(), kA = (rA ? rA.iso : '') + '|' + (e.target.getAttribute('data-p') || '') + '|' + e.target.getAttribute('data-aj'); if (e.target.value.trim()) ajR[kA] = e.target.value; else delete ajR[kA]; sujo = Object.keys(ajR).length > 0; return; }
        if (e.target.hasAttribute('data-af') || e.target.hasAttribute('data-s3c') || e.target.hasAttribute('data-s3cola') || e.target.hasAttribute('data-s3p')) { sujo = true; var sa = f.querySelector(e.target.hasAttribute('data-af') ? '.sup-st-af' : e.target.hasAttribute('data-s3p') ? '.sup-st-pl' : '.sup-st-ch');   /* v404: o aviso vai para a barra da própria parte */ if (sa) sa.textContent = 'Mudanças não salvas'; return; }
        if (e.target.hasAttribute('data-ce') || e.target.hasAttribute('data-cv')) { sujo = true; var sc = f.querySelector('.sup-st-cert'); if (sc) sc.textContent = 'Mudanças não salvas'; return; }
        if (e.target.hasAttribute('data-pv')) { sujo = true; var sp = f.querySelector('.sup-st'); if (sp) sp.textContent = 'Mudanças não salvas'; return; }   // (Sol, 18ª) conta como edição
        if (e.target.hasAttribute('data-sp')) e.target.dataset.mexeu = '1';
        if (e.target.hasAttribute('data-sf') || e.target.hasAttribute('data-sd') || e.target.hasAttribute('data-sp')) {
          sujo = true;
          var st = f.querySelector('.sup-st'); if (st) st.textContent = 'Mudanças não salvas';
          if (/^kmRel/.test(e.target.getAttribute('data-sf') || '')) {
            var c = ctX(pg.slice(6)), p = f.querySelector('.sup-prev p'), ki = f.querySelector('[data-sf="kmRelIni"]'), kf = f.querySelector('[data-sf="kmRelFim"]');
            if (c && p && ki && kf) p.textContent = kmTexto(c, ki.value, kf.value);
          }
        }
      });
    }
    function podeSair() {
      if (sujo && !window.confirm(sujoMsg())) return false;   // v383 (N14): toda página com mudanças (o Previsto saía sem perguntar)
      if (eqR && eqSujo && !window.confirm('A equipe tem mudanças não salvas. Sair sem salvar?')) return false;
      if (!mesSai()) return false;
      if (pg === 'medsup' && !msSai()) return false;
      if (pg.indexOf('oae') === 0 && window.SupOaes && !window.SupOaes.podeSair()) return false;   // v376
      return true;
    }
    return { abrir: abrir, podeSair: podeSair, aberto: function () { return !!(f && f.isConnected); }, atualiza: function () { if (f && f.isConnected && !sujo && !eqR && !mesR && !msSujo && !oaEd()) desenha('manter'); },
      _t: { chuvaDaPlanilha: chuvaDaPlanilha, chuvaConta: chuvaConta, kmTexto: kmTexto, introTxt: introTxt, trocaMes: trocaMes, limpaServ: limpaServ, prazo: prazo, mestraLinhas: mestraLinhas, dipHtml: dipHtml, cfgPadrao: cfgPadrao, eqAtual: eqAtual, mediaNota: mediaNota, mesMed: mesMed, copiaDe: copiaDe, extenso: extenso, msConta: msConta, valorItem: valorItem, pvParam: pvParam, pvLinhas: pvLinhas, pvMeses: pvMeses } };
  };
})();
