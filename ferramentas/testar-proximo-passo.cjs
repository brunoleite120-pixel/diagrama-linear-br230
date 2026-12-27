// v481: o próximo passo de cada relatório (anxLinhaPdf), em todas as combinações de situação. node ferramentas/testar-proximo-passo.cjs
const fs = require('fs'), path = require('path');
const src = fs.readFileSync(path.join(__dirname, '../supervisora.js'), 'utf8'), i = src.indexOf('    function anxLinhaPdf('), j = src.indexOf('    // v421 (C5)', i);
if (i < 0 || j < 0) throw new Error('não achei a função');
const G = {};   // o que a função pergunta ao resto da página
const nomes = ['fimBancoLer', 'anxPdf', 'anxVelho', 'fimMarca', 'a2Entregue', 'api', 'anxSoAssin', 'relEq', 'relFora', 'relEqNomes', 'esc', 'anxOcupa', 'relGera', 'relEsp', 'anxPode', 'fimNum', 'fimOnde', 'relMarcasTxt', 'anxUltW', 'anxDfp', 'dfpIgual'];
const d0 = src.indexOf('    function dfpIgual('), dfpIgual = new Function(src.slice(d0, src.indexOf('\n', d0)) + '\nreturn dfpIgual;')();
const monta = () => new Function(...nomes, src.slice(i, j) + '\nreturn anxLinhaPdf;')(...nomes.map(k => G[k]));
Object.assign(G, { fimBancoLer() {}, relEq: () => '', relEqNomes: () => ['equipe.pdf'], esc: String, anxOcupa: '', relGera: '', relEsp: '', anxPode: () => true, fimNum: String, fimOnde: () => '', relMarcasTxt: String });
const F = { nome: 'x.pdf', miolo: 1, anexo: 1, total: 2, blob: 1 };
const PDF = { nada: {}, word: { fase: 'word' }, juntando: { fase: 'juntando' }, baixado: { fase: 'pdf', word: 1 }, baixadoFalta: { fase: 'pdf', word: 1, falA: 'faltam 2 anexos' }, erro: { fase: 'erro', erro: 'rede', word: 1 }, erroSemWord: { fase: 'erro', erro: 'rede' }, erroRefaz: { fase: 'erro', word: 1, erro: 'os dados mudaram: baixe o Word de novo e refaça o PDF' },
  banco: { fim: { ...F, marcas: [] }, banco: {} }, aparelho: { fim: { ...F, marcas: [] } }, sobe: { fim: { ...F, marcas: [] }, sobe: 'fila' }, marcas: { fim: { ...F, marcas: [{ pg: 3 }] } }, semMarca: { fim: F } };
const ANX = { ok: {}, falta: { falt: 2 }, drive: { erros: 1 }, driveFalta: { erros: 1, falt: 2 }, lendo: { lendo: 1 }, listaErro: { err: 'não deu para ler do banco' }, listaLendo: { err: 'lendo os dados' }, meio: { av: 1 } };
const DAD = { ok: {}, falta: { ne: 3 }, lendo: { lendo: 1 }, erro: { erro: 'x' } }, FORA = ['', 'pdf', 'meio', 'erro', 'lendo'], QUEM = { equipe: [1, 0], analista: [0, 0], entregue: [1, 1] };
let n = 0, e = 0; const vis = {}, ruim = (r, c) => { e++; if ((vis[r] = (vis[r] || 0) + 1) <= 3) console.log('FALHA', r, '·', c); };
for (const kp in PDF) for (const ka in ANX) for (const kd in DAD) for (const fo of FORA) for (const kq in QUEM) for (const cel of [false, true]) for (const vst of PDF[kp].fim ? ['', 'velho', 'incerto', 'lendo', 'assin'] : ['']) for (const ab of [false, true]) for (const uw of ['', 'falA', 'dado', 'assin', 'igual', 'semLer', 'outro']) {
  if (uw && !PDF[kp].word) continue;
  n++; const q = QUEM[kq], p = Object.assign({ id: '08B', x: ['08B'], falt: 0, lendo: 0, erros: 0, err: '' }, ANX[ka]), fim = PDF[kp].fim;
  Object.assign(G, { anxUltW: uw ? { '08B|47': { falA: uw === 'falA' ? 2 : 0, dfp: uw === 'dado' ? 'velha~p@1' : uw === 'outro' ? 'nova~-' : 'nova~p@1' } } : {}, dfpIgual, anxDfp: () => ({ assin: 'nova~p@2', semLer: 'nova~p@?', outro: 'nova~-' })[uw] || 'nova~p@1', anxPdf: { '08B|47': PDF[kp] }, anxVelho: () => vst === 'assin' ? 'incerto' : vst, anxSoAssin: () => vst === 'assin', fimMarca: x => !x.fim ? '' : !Array.isArray(x.fim.marcas) ? 'sem' : x.fim.marcas.length ? 'marcas' : '', a2Entregue: () => !!q[1], api: { pode: () => !!q[0], medSupPdfPode: () => !!q[0] }, relFora: () => fo });
  const caso = [kp, 'anexos ' + ka, 'dados ' + kd, 'equipe ' + (fo || '—'), kq, cel ? 'celular' : 'pc', vst || 'em dia', ab ? 'aberto' : '', uw].join(', ');
  let L; try { L = monta()({ iso: '2026-06-01', n: 47 }, p, cel, { falta: Array(DAD[kd].ne || 0).fill({}), conferir: [], lendo: DAD[kd].lendo, erro: DAD[kd].erro }, ab, true); } catch (z) { ruim('erro ao montar: ' + z.message, caso); continue; }
  const m = L.main(false), tx = m.replace(/<[^>]+>/g, ''), tudo = m + L.word + L.mais, off = /disabled/.test(m);
  if (off && !/…$/.test(tx)) ruim('próximo passo desligado sem dizer por quê: ' + tx, caso);
  if (!q[0] || q[1]) { if (/Trocar|Resolver|Preencher|Pôr|Enviar ao Drive/.test(tx)) ruim('próximo passo que a pessoa não pode fazer: ' + tx, caso); if (L.faz) ruim('azul para quem só consulta', caso); }
  if (off && L.faz) ruim('azul num botão desligado', caso);
  const nPdf = (tudo.match(/data-anx-pdf=/g) || []).length; if (nPdf !== (cel || q[1] ? 0 : 1)) ruim('envio do PDF aparece ' + nPdf + ' vezes', caso);
  if (!/anx-word|rel-word/.test(tudo)) ruim('sem o Word', caso);
  if (vst === 'assin' && !/as-rele/.test(tudo)) ruim('assinaturas sem "ler de novo"', caso);
  if (/anx-abre/.test(tudo) === false) ruim('sem os anexos', caso);
  if ((ka === 'drive' || ka === 'listaErro') && !fim && !fo && !q[1] && !cel && !/^(word|juntando)$/.test(kp) && !/anx-tenta/.test(m)) ruim('Drive sem resposta e o próximo passo é ' + tx, caso);
  if ((kp === 'erroRefaz' || /falA|dado|assin/.test(uw)) && ka === 'ok' && !fo && !q[1] && !cel && /Enviar/.test(tx)) ruim('manda enviar o PDF que será recusado', caso);
  if (ka === 'meio' && !fo && q[0] && !q[1] && !cel && !fim && kd === 'ok' && !/^(word|juntando)$/.test(kp) && !/anexos/.test(tx)) ruim('envio pela metade e o próximo passo é ' + tx, caso);
  if (/igual|semLer|outro/.test(uw) && kp === 'baixado' && ka === 'ok' && !fo && !q[1] && !cel && !/^Enviar o PDF/.test(tx)) ruim('Word que vale e o próximo passo é ' + tx, caso);
  if (ka === 'meio' && !cel && /data-s="anx-word"(?![^>]*disabled)/.test(tudo)) ruim('Word ligado com envio pela metade', caso);
  if (fo === 'pdf' && L.fin[0] !== 'da equipe') ruim('PDF da equipe não aparece', caso);
  if (L.pronto && (fo || vst || kp !== 'banco')) ruim('pronto sem estar', caso);
}
console.log((n - e) + ' de ' + n); process.exit(e ? 1 : 0);
