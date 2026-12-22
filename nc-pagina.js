/*
 * v413 (17/12/2026): página "Não conformidades" (proposta final F1, F3 e F4, aprovada em 17/12/2026), no lugar da janela de
 * resumo (listaNcAbre, v211–v271). Abre como a Supervisão: ao lado da coluna no computador e na tela inteira no celular.
 *   Abas: Abertas, Em correção (as NC salvas no ponto), Corrigidas, Trafegabilidade e Histórico (estas três do registro
 *   nc_eventos do banco, migração 42, gravado pelo próprio banco a cada mudança de NC ou de trafegabilidade).
 *   Régua do contrato (só conservação, com um contrato escolhido): a cor é a trafegabilidade, a bolinha é o número de NC.
 *   Lista na ordem do km, agrupada por contrato e por local, com as fotos à vista; a NC aberta ao lado (no celular, por cima),
 *   com fotos, dados e histórico. Só leitura: o que se muda continua no cartão do item ("Abrir no contrato").
 *
 *   var p = NcPagina(api); p.abrir({ cid }); p.aberta();
 * api (do app.js): modal, closeModal, esc, toast, abertas() -> [item], contratos() -> [ct], pend() -> {n, quem, novas, pode, rot},
 *   aprovar(), eventos() -> Promise<[evento]>, ir(cid, pid), galeria(cid, ids, nome), minis(), servNome(cid, chave),
 *   cartas() -> [{cid, n, data, itens: [[id, categoria, tipo, lat, lon, km, data, foto]]}] (v436),
 *   oque(cid, chave, sv), ctInfo(cid) -> {ct, nome, cor}, traf: {T, R, I, NV: {name, fill, ink}}, copiar(texto) -> Promise
 */
(function () {
  'use strict';

  var CSS = [
    '.modal-box.ncp-box{position:relative;max-width:1280px;height:calc(100% - 24px);max-height:none;padding:0;gap:0;overflow:hidden;display:flex;flex-direction:column;background:var(--ground)}',
    '@media (min-width:701px){.modal:has(.ncp-box){left:var(--col-pag,var(--col-w));padding:env(safe-area-inset-top,0px) env(safe-area-inset-right,0px) env(safe-area-inset-bottom,0px) env(safe-area-inset-left,0px);background:rgba(23,32,28,.18)}.modal-box.ncp-box{max-width:none;height:100%;border-radius:0;box-shadow:none}}',
    '@media (max-width:700px){.modal-box.ncp-box{max-width:none;height:100%;border-radius:0}.modal:has(.ncp-box){padding:env(safe-area-inset-top,0px) 0 env(safe-area-inset-bottom,0px)}}',
    '.ncp-top{flex:none;display:flex;align-items:center;gap:12px;padding:12px 14px 12px 0;background:#fff;border-bottom:1px solid var(--line-2)}',
    '.ncp-cor{flex:none;align-self:stretch;width:6px;background:var(--dnit)}',
    '.ncp-tt{flex:1;min-width:0}.ncp-tt h2{margin:0;font-size:19px}.ncp-tt small{display:block;margin-top:2px;font-size:13px;color:var(--ink-3)}',
    '.ncp-volta{flex:none;min-height:44px;padding:0 12px 0 8px;border:0;background:none;font:inherit;font-size:14.5px;font-weight:700;color:var(--dnit);cursor:pointer}',
    '.ncp-x{flex:none;width:44px;height:44px;border:0;border-radius:8px;background:none;font-size:24px;line-height:1;color:var(--ink-2);cursor:pointer}.ncp-x:hover{background:var(--line-2)}',
    '.ncp-abas{flex:none;display:flex;gap:2px;padding:0 16px;background:#fff;border-bottom:1px solid var(--line);overflow-x:auto;scrollbar-width:none}',
    '.ncp-abas button{flex:none;display:flex;align-items:center;gap:6px;min-height:46px;padding:0 14px;border:0;border-bottom:3px solid transparent;background:none;font:inherit;font-size:14.5px;font-weight:600;color:var(--ink-2);white-space:nowrap;cursor:pointer}',
    '.ncp-abas button[aria-selected=true]{border-bottom-color:var(--dnit);color:var(--dnit);font-weight:700}.ncp-abas button:hover{background:#F6F8FA}',
    '.ncp-abas small{padding:1px 7px;border-radius:999px;background:#EEF1F4;font-size:12px;font-weight:700;color:var(--ink-2)}.ncp-abas button[aria-selected=true] small{background:var(--dnit-suave);color:var(--dnit)}',
    '.ncp-main{flex:1;min-height:0;display:flex;flex-direction:column;gap:10px;padding:12px 20px 14px;overflow:hidden}',
    '.ncp-main.rola{overflow:auto}.ncp-main.rola>*{flex-shrink:0}',
    '.ncp-fil{flex:none;display:flex;flex-wrap:wrap;gap:8px}.ncp-fil .bf{flex:0 1 auto}.ncp-fil .bf.ncp-busca{flex:1 1 220px;width:auto}.ncp-fil .bf-p{min-width:120px}',
    '.ncp-pend{flex:none;display:flex;align-items:center;gap:10px;flex-wrap:wrap;padding:8px 12px;border:1px solid var(--atencao-borda);border-radius:9px;background:var(--atencao-bg);font-size:13.5px;color:var(--ink)}',
    '.ncp-pend i{flex:none;width:9px;height:9px;border-radius:50%;background:var(--atencao-forte)}.ncp-pend span{flex:1 1 260px;min-width:0}.ncp-pend .btn{margin-left:auto}',
    '.ncp-regua{flex:none;display:flex;flex-direction:column;gap:6px;padding:10px 14px 8px;border:1px solid var(--line);border-radius:12px;background:#fff}',
    '.ncp-rg-h{display:flex;align-items:center;gap:10px;flex-wrap:wrap}.ncp-rg-h b{font-size:14px}.ncp-rg-h>span{font-size:13px;color:var(--ink-3)}',
    '.ncp-leg{margin-left:auto;display:flex;flex-wrap:wrap;gap:4px 12px;font-size:12px;color:var(--ink-2)}.ncp-leg span{display:flex;align-items:center;gap:5px}.ncp-leg i{width:14px;height:10px;border-radius:3px}.ncp-leg i.bol{width:16px;height:12px;border-radius:999px;background:#C62828}',
    '.ncp-rg{display:flex;gap:3px;overflow-x:auto;padding-bottom:4px;scrollbar-width:thin}',
    '.ncp-rg button{flex:1 1 0;min-width:40px;display:flex;flex-direction:column;align-items:stretch;gap:3px;padding:0;border:0;background:none;font:inherit;cursor:pointer}',
    '.ncp-rg .bol{align-self:center;height:18px;display:flex;align-items:center}.ncp-rg .bol b{min-width:22px;height:18px;padding:0 5px;box-sizing:border-box;border-radius:999px;background:#C62828;color:#fff;font-size:11px;font-weight:800;display:flex;align-items:center;justify-content:center}',
    '.ncp-rg .blk{height:40px;border-radius:6px;display:flex;align-items:center;justify-content:center;font-size:12.5px;font-weight:700;box-sizing:border-box;border:1px solid rgba(23,32,28,.12);overflow:hidden;white-space:nowrap}',
    '.ncp-rg button[aria-pressed=true] .blk{border:3px solid var(--dnit)}.ncp-rg button:focus-visible{outline:2px solid var(--accent);outline-offset:2px}',
    '.ncp-split{flex:1;min-height:0;display:grid;grid-template-columns:minmax(360px,560px) minmax(0,1fr);gap:14px}',
    '.ncp-lista,.ncp-det{min-height:0;overflow:auto;border:1px solid var(--line);border-radius:12px;background:#fff}',
    '.ncp-det{padding:14px 16px;display:flex;flex-direction:column;gap:12px}.ncp-det>*{flex-shrink:0}',
    '.ncp-ct{position:sticky;top:0;z-index:2;display:flex;align-items:center;gap:8px;padding:9px 14px;background:#F1F3F6;border-bottom:1px solid var(--line-2);font-size:13.5px}.ncp-ct i{flex:none;width:10px;height:10px;border-radius:2px}.ncp-ct small{color:var(--ink-3)}',
    '.ncp-g{display:flex;align-items:center;gap:8px;flex-wrap:wrap;padding:10px 14px 6px;border-top:1px solid var(--line-2);font-size:13px;color:var(--ink-3)}.ncp-g b{font-size:15px;color:var(--ink)}.ncp-g .ncp-tf{margin-left:auto}',
    '.ncp-it{display:flex;align-items:flex-start;gap:10px;width:100%;box-sizing:border-box;padding:10px 14px;border:0;border-top:1px solid #F0F2F5;background:none;font:inherit;text-align:left;color:var(--ink);cursor:pointer}',
    '.ncp-it:hover{background:#F7F9FC}.ncp-it[aria-current=true]{background:var(--dnit-suave);box-shadow:inset 4px 0 0 var(--dnit)}',
    '.ncp-it-c{flex:1;min-width:0;display:flex;flex-direction:column;gap:5px}.ncp-it-h{display:flex;align-items:center;gap:6px;flex-wrap:wrap}.ncp-it-h b{font-size:14.5px}.ncp-it-h small{margin-left:auto;font-size:12.5px;color:var(--ink-3)}',
    '.ncp-it-o{font-size:13px;line-height:1.4;color:var(--ink-2);overflow-wrap:anywhere}',
    '.ncp-fts{display:flex;gap:6px;flex-wrap:wrap}.ncp-fts .nc-ft{width:58px;height:44px;border-radius:6px}.ncp-fts .nc-ft img{display:block;width:100%;height:100%;object-fit:cover}.ncp-fts .nc-ft img:not([src]){visibility:hidden}',
    '.ncp-mais{display:flex;align-items:center;justify-content:center;width:58px;height:44px;border-radius:6px;background:#E9EDF2;font-size:12.5px;font-weight:700;color:var(--dnit)}',
    '.ncp-seta{flex:none;align-self:center;font-size:20px;color:var(--ink-3)}',
    '.ncp-tf{display:inline-flex;align-items:center;padding:2px 9px;border-radius:999px;font-size:12px;font-weight:700;white-space:nowrap;border:1px solid rgba(23,32,28,.12)}',
    '.ncp-chip-ok{display:inline-flex;align-items:center;border-radius:999px;padding:2px 9px;font-size:12px;font-weight:700;background:#E9F5EE;color:#11663A;border:1px solid #BFE0CC}',
    '.ncp-dh{display:flex;align-items:center;gap:8px;flex-wrap:wrap}.ncp-dh h3{margin:0;font-size:19px}.ncp-dh .btn{margin-left:auto}',
    '.ncp-dl{margin:0;display:grid;grid-template-columns:130px minmax(0,1fr);border-top:1px solid var(--line-2)}.ncp-dl dt,.ncp-dl dd{margin:0;padding:6px 0;border-bottom:1px solid var(--line-2);font-size:13.5px;line-height:1.4}.ncp-dl dt{color:var(--ink-3)}.ncp-dl dd{overflow-wrap:anywhere}',
    '.ncp-fotos{display:flex;gap:8px}.ncp-big{flex:1;min-width:0;max-width:520px;aspect-ratio:4/3;padding:0;border:0;border-radius:10px;overflow:hidden;background:#DCE3DF;cursor:zoom-in}',
    '.ncp-big .nc-ft{width:100%;height:100%;border-radius:0}.ncp-big img{display:block;width:100%;height:100%;object-fit:cover}.ncp-big img:not([src]){visibility:hidden}',
    '.ncp-big.ncp-int{aspect-ratio:16/9;background:#1C2320}.ncp-big.ncp-int img{object-fit:contain}',   // v436: a foto da carta inteira, com o carimbo
    '.ncp-tbs{flex:none;display:flex;flex-direction:column;gap:6px;max-height:390px;overflow:auto}.ncp-tbs button{padding:0;border:2px solid transparent;border-radius:8px;background:none;cursor:pointer}.ncp-tbs button[aria-current=true]{border-color:var(--dnit)}',
    '.ncp-tbs .nc-ft{width:76px;height:57px;border-radius:6px}.ncp-tbs img{display:block;width:100%;height:100%;object-fit:cover}.ncp-tbs img:not([src]){visibility:hidden}',
    '.ncp-semft{padding:12px 14px;border:1px dashed var(--line);border-radius:10px;font-size:13.5px;color:var(--ink-3)}',
    '.ncp-h4{margin:4px 0 0;font-size:15px}.ncp-ev{list-style:none;margin:0;padding:0}.ncp-ev li{display:flex;gap:10px;align-items:flex-start;padding:8px 0;border-top:1px solid var(--line-2);font-size:13.5px;line-height:1.45}',
    '.ncp-ev time{flex:none;width:92px;color:var(--ink-3);font-size:12.5px;padding-top:1px}.ncp-ev i{flex:none;width:11px;height:11px;border-radius:50%;margin-top:4px}.ncp-ev span{flex:1;min-width:0;overflow-wrap:anywhere}.ncp-ev small{display:block;color:var(--ink-3);font-size:12.5px}',
    '.ncp-dia{margin:10px 0 2px;font-size:14px;font-weight:800}.ncp-dia:first-child{margin-top:0}',
    '.ncp-vazio{padding:28px 18px;text-align:center;font-size:14px;line-height:1.5;color:var(--ink-3)}',
    '.ncp-nota{flex:none;margin:0;font-size:12.5px;line-height:1.45;color:var(--ink-3)}',
    '.ncp-cx{border:1px solid var(--line);border-radius:12px;background:#fff;padding:6px 16px 12px}',
    '.ncp-tg{width:100%;border-collapse:collapse;font-size:13.5px}.ncp-tg th{padding:8px 4px;font-size:12px;font-weight:600;color:var(--ink-3);text-align:center;white-space:nowrap}.ncp-tg th:first-child,.ncp-tg td:first-child{text-align:left;padding-left:0}',
    '.ncp-tg td{padding:5px 3px;border-top:1px solid var(--line-2);vertical-align:middle}.ncp-tg td.d span{display:block;height:24px;min-width:18px;border-radius:4px}.ncp-tg td.d span.nr{background:repeating-linear-gradient(45deg,#EEF1F4 0 5px,#E2E6EB 5px 10px)}',
    '.ncp-tg td.nt{color:var(--ink-2);font-size:12.5px;max-width:260px}.ncp-tg td.ab{text-align:right;white-space:nowrap}',
    '.ncp-tg td:first-child b{display:block;font-size:14px}.ncp-tg td:first-child small{color:var(--ink-3);font-size:12px}',
    '.ncp-legd{display:flex;flex-wrap:wrap;gap:6px 14px;margin-top:10px;font-size:12.5px;color:var(--ink-2)}.ncp-legd span{display:flex;align-items:center;gap:5px}.ncp-legd i{width:14px;height:10px;border-radius:3px}',
    '.ncp-fv{position:absolute;inset:0;z-index:5;display:flex;flex-direction:column;background:rgba(15,20,18,.94);color:#fff}',
    '.ncp-fv-h{flex:none;display:flex;align-items:center;gap:10px;padding:8px 10px 8px 16px}.ncp-fv-h b{flex:1;min-width:0;font-size:15px}.ncp-fv-h .ncp-x{color:#fff}.ncp-fv-h .ncp-x:hover{background:rgba(255,255,255,.12)}',
    '.ncp-fv-c{flex:1;min-height:0;display:flex;align-items:center;justify-content:center;gap:8px;padding:0 8px}.ncp-fv-c .nc-ft{flex:1;min-width:0;height:100%;max-height:100%;border-radius:0;background:none}.ncp-fv-c img{display:block;width:100%;height:100%;object-fit:contain}.ncp-fv-c img:not([src]){visibility:hidden}',
    '.ncp-fv-c>button{flex:none;width:48px;height:64px;border:0;border-radius:10px;background:rgba(255,255,255,.12);color:#fff;font-size:28px;cursor:pointer}.ncp-fv-c>button:disabled{opacity:.3;cursor:default}',
    '.ncp-fv-p{flex:none;display:flex;align-items:center;justify-content:center;gap:12px;flex-wrap:wrap;padding:10px 12px 14px;font-size:13px;color:#C9D0D8}.ncp-fv-p .btn{background:#fff}',
    // v414: marcar NC para o relatório, a barra azul e a tela "Relatório fotográfico" (escolha de fotos e folhas ao lado)
    '.ncp-itw{position:relative}.ncp-itw.mk .ncp-it{padding-left:52px}',
    '.ncp-mk{position:absolute;left:8px;top:6px;z-index:1;width:40px;height:40px;display:flex;align-items:center;justify-content:center;padding:0;border:0;background:none;cursor:pointer}',
    '.ncp-mk i,.ncp-pk .n{min-width:20px;height:20px;border:2px solid #8A938E;border-radius:5px;background:#fff;box-sizing:border-box;display:flex;align-items:center;justify-content:center;font-style:normal;font-size:12px;font-weight:800;color:#fff}',
    '.ncp-mk[aria-pressed=true] i,.ncp-pk button[aria-pressed=true] .n{background:var(--dnit);border-color:var(--dnit)}.ncp-mk:disabled{opacity:.35;cursor:not-allowed}.ncp-mk:focus-visible{outline:2px solid var(--accent);outline-offset:-2px;border-radius:8px}',
    '.ncp-barra{flex:none;display:flex;align-items:center;gap:8px 12px;flex-wrap:wrap;padding:10px 20px;background:var(--dnit);color:#fff}.ncp-barra b{font-size:15px}.ncp-barra>span{flex:1 1 180px;min-width:0;font-size:13px;opacity:.9;overflow-wrap:anywhere}',
    '.ncp-barra .btn{min-height:40px;background:#fff;color:var(--dnit);border-color:#fff;font-weight:700}.ncp-barra .btn.ncp-bl{background:none;color:#fff;border-color:rgba(255,255,255,.55);font-weight:600}.ncp-barra .btn:disabled{opacity:.6}',
    '.ncp-rel{flex:1;min-height:0;display:grid;grid-template-columns:minmax(380px,600px) minmax(0,1fr);gap:18px;padding:14px 20px;overflow:hidden}',
    '.ncp-rel-l{min-height:0;overflow:auto;border:1px solid var(--line);border-radius:12px;background:#fff;align-self:start;max-height:100%}',
    '.ncp-rel-h{padding:12px 14px 10px;display:flex;align-items:baseline;gap:4px 8px;flex-wrap:wrap}.ncp-rel-h b{font-size:15px}.ncp-rel-h span{font-size:13px;color:var(--ink-3)}',
    '.ncp-rn{display:flex;flex-direction:column;gap:8px;padding:12px 14px;border-top:1px solid var(--line-2)}',
    '.ncp-rn-h{display:flex;align-items:center;gap:6px 8px;flex-wrap:wrap}.ncp-rn-h b{font-size:14px}.ncp-rn-h .q{margin-left:auto;font-size:13px;color:var(--ink-2)}',
    '.ncp-rn-h button{border:0;background:none;padding:4px 6px;min-height:36px;font:inherit;font-size:13px;font-weight:600;color:var(--accent);cursor:pointer}',
    '.ncp-pk{display:flex;flex-wrap:wrap;gap:8px}.ncp-pk button{position:relative;padding:0;border:2px solid transparent;border-radius:8px;background:none;cursor:pointer}.ncp-pk button[aria-pressed=true]{border-color:var(--dnit)}',
    '.ncp-pk .nc-ft{width:84px;height:62px;border-radius:6px}.ncp-pk img,.ncp-a4 .gr img{display:block;width:100%;height:100%;object-fit:cover}.ncp-pk img:not([src]),.ncp-a4 img:not([src]){visibility:hidden}',
    '.ncp-pk .n{position:absolute;left:4px;top:4px}.ncp-pk .ncp-mais{width:84px;height:62px}',
    '.ncp-rd{display:flex;align-items:center;gap:8px;font-size:13px;color:var(--ink-2)}.ncp-rd input{flex:1;min-width:0;min-height:38px;border:1px solid var(--line-campo);border-radius:7px;padding:4px 9px;font:inherit;font-size:14px;color:var(--ink);background:#fff}',
    '.ncp-rel-r{min-height:0;overflow:auto;display:flex;flex-direction:column;gap:14px}.ncp-rel-r>*{flex-shrink:0}',
    '.ncp-op{display:flex;align-items:center;gap:8px 16px;flex-wrap:wrap}',
    '.ncp-sg{display:flex;border:1px solid #C3CAD3;border-radius:9px;overflow:hidden;background:#fff}.ncp-sg button{min-height:42px;padding:0 14px;border:0;background:none;font:inherit;font-size:13.5px;font-weight:600;color:var(--ink);cursor:pointer}.ncp-sg button[aria-pressed=true]{background:var(--dnit);color:#fff;font-weight:700}',
    '.ncp-ck{display:flex;align-items:center;gap:8px;font-size:13.5px;min-height:42px;cursor:pointer}.ncp-ck input{width:18px;height:18px;margin:0}',
    '.ncp-fl{display:flex;flex-wrap:wrap;gap:14px;align-items:flex-start}',
    '.ncp-a4{flex:none;width:260px;aspect-ratio:595/842;box-sizing:border-box;background:#fff;border:1px solid #C9D0D8;box-shadow:0 2px 8px rgba(0,0,0,.08);padding:9px 11px;display:flex;flex-direction:column;gap:4px;font-family:Arial,sans-serif;color:#111;overflow:hidden;font-size:6px}',
    '.ncp-a4 .cb{display:flex;gap:6px;align-items:center}.ncp-a4 .cb b{font:italic 900 13px Arial,sans-serif;color:#1D3D8F}.ncp-a4 .cb span{font-size:5.4px;font-weight:700;line-height:1.3}',
    '.ncp-a4 .bz,.ncp-a4 .tt{background:#002060;color:#fff;font-size:6.2px;font-weight:700;padding:3px 5px}.ncp-a4 .bz{text-align:center}',
    '.ncp-a4 .if{display:flex;border-bottom:1px solid #C9D0D8}.ncp-a4 .if b{flex:none;width:52px;background:#EEF1F6;padding:2px 4px}.ncp-a4 .if span{min-width:0;padding:2px 4px;overflow:hidden;white-space:nowrap;text-overflow:ellipsis}',
    '.ncp-a4 .gr{display:grid;grid-template-columns:1fr 1fr;gap:4px}.ncp-a4 .gr.um{grid-template-columns:1fr}.ncp-a4 .gr .nc-ft{display:block;width:100%;height:auto;aspect-ratio:4/3;border-radius:0}.ncp-a4 .gr small{display:block;font-size:5.2px;padding-top:1px;overflow:hidden;white-space:nowrap;text-overflow:ellipsis}',
    '.ncp-a4 .ds{font-size:5.8px;line-height:1.35;border-top:1px solid #C9D0D8;padding-top:3px;overflow:hidden;max-height:46px}',
    '.ncp-a4 .rs{display:grid;grid-template-columns:.8fr 1.7fr 1.5fr .6fr;border-bottom:1px solid #C9D0D8;align-items:center}.ncp-a4 .rs>*{padding:1.5px 3px;overflow:hidden;white-space:nowrap}.ncp-a4 .rs.h{background:#EEF1F6;font-weight:700}.ncp-a4 .rs>:last-child{text-align:center}',
    '.ncp-a4 .rt{font-size:5.8px;line-height:1.4}.ncp-a4 .pg{margin-top:auto;text-align:right;color:#555}',
    '@media (max-width:700px){',
    '  .ncp-top{padding:6px 6px 6px 0}.ncp-tt h2{font-size:17px}.ncp-tt small{font-size:12.5px}.ncp-top .ncp-copiar{display:none}',
    '  .ncp-abas{padding:0 4px}.ncp-abas button{padding:0 11px;font-size:14px}',
    '  .ncp-main{padding:10px 12px 14px;overflow:auto}.ncp-main>*{flex-shrink:0}',
    '  .ncp-fil .bf{flex:1 1 calc(50% - 4px);width:auto}.ncp-fil .bf.ncp-busca{flex:1 1 100%}.ncp-fil .bf-p{min-width:0}',
    '  .ncp-rg button{flex:none;width:52px;min-width:52px}.ncp-rg .blk{height:44px}.ncp-leg{margin-left:0}',
    '  .ncp-split{display:block;flex:none}.ncp-lista{overflow:visible;border:0;border-radius:0;background:none}.ncp-det{overflow:visible;border:0;border-radius:0;background:none;padding:0}',
    '  .ncp-ct{position:static;margin:4px 0;border-radius:8px}.ncp-g{border-top:0;padding:10px 2px 6px}',
    '  .ncp-it{margin-bottom:8px;border:1px solid var(--line);border-radius:12px;background:#fff}.ncp-it[aria-current=true]{background:#fff;box-shadow:none}',
    '  .ncp-big{max-width:none}.ncp-fotos{flex-direction:column}.ncp-tbs{flex-direction:row;max-height:none;overflow-x:auto}',
    '  .ncp-dl{grid-template-columns:112px minmax(0,1fr)}.ncp-dh .btn{margin-left:0}',
    '  .ncp-tg td.nt,.ncp-tg th.nt{display:none}.ncp-tg td.d span{min-width:10px}.ncp-ev time{width:70px}',
    '  .ncp-itw{margin-bottom:8px}.ncp-itw .ncp-it{margin-bottom:0}.ncp-it{margin-bottom:0}.ncp-barra{padding:8px 12px}.ncp-barra>span{flex-basis:100%;order:3}.ncp-barra .btn{flex:1 1 auto;min-height:44px}',
    '  .ncp-rel{display:block;overflow:auto;padding:10px 12px 14px}.ncp-rel-l{max-height:none;overflow:visible}.ncp-rel-r{overflow:visible}.ncp-fl{justify-content:center}.ncp-a4{width:min(330px,100%)}.ncp-a4 .cb span{font-size:6.6px}',
    '  .ncp-pk .nc-ft,.ncp-pk .ncp-mais{width:76px;height:57px}.ncp-sg{flex:1 1 100%}.ncp-sg button{flex:1}',
    '}'
  ].join('\n');

  var DIAS_TRAF = 8;
  var ABAS = [['ab', 'Abertas'], ['co', 'Em correção'], ['corr', 'Corrigidas'], ['traf', 'Trafegabilidade'], ['cartas', 'Das cartas'], ['hist', 'Histórico']];
  var CARTAS_PASSO = 60;
  var COR_EV = { abriu: '#D93025', em_correcao: '#1D4F91', reabriu: '#D93025', corrigida: '#1E9E55', saiu: '#8A938E', mudou: '#5C6661' };

  window.NcPagina = function (api) {
    var esc = api.esc, f = null, cel = null, mqF = null;
    var st = { aba: 'ab', cid: '', serv: '', traf: '', aberta: '', q: '', sel: '', ver: '', seg: '', hCid: '', hO: '', hP: '7', cCid: '', cCat: '', cQ: '', cN: CARTAS_PASSO, foto: null, marc: {}, rel: null };
    var ev = { lista: null, erro: null, p: null, em: 0 };

    if (!document.getElementById('ncpCss')) {
      var s = document.createElement('style'); s.id = 'ncpCss'; s.textContent = CSS; document.head.appendChild(s);
    }
    function jn() { return [].slice.call(arguments).filter(Boolean).join(' · '); }
    function ehCel() { return !!(cel && cel.matches); }
    function pad(n) { return (n < 10 ? '0' : '') + n; }
    function dataBr(iso) { var m = /^(\d{4})-(\d{2})-(\d{2})/.exec(iso || ''); return m ? m[3] + '/' + m[2] + '/' + m[1] : ''; }
    function diaLocal(d) { return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); }
    function hoje() { return diaLocal(new Date()); }
    function diasDesde(iso) {
      var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso || ''), h = /^(\d{4})-(\d{2})-(\d{2})$/.exec(hoje());
      return m ? Math.max(0, Math.round((Date.UTC(+h[1], h[2] - 1, +h[3]) - Date.UTC(+m[1], m[2] - 1, +m[3])) / 864e5)) : null;
    }
    function haDias(n) { return n == null ? '' : n === 0 ? 'hoje' : n === 1 ? 'há 1 dia' : 'há ' + n + ' dias'; }
    function quando(em) { var d = new Date(em); return isFinite(d) ? { dia: diaLocal(d), h: pad(d.getHours()) + 'h' + pad(d.getMinutes()) } : { dia: '', h: '' }; }
    function trafChip(k, n) {
      var t = api.traf[k] || api.traf.NV, nv = k === 'NV' || !api.traf[k];
      return '<span class="ncp-tf" style="background:' + (nv ? '#EEF1F4' : t.fill) + ';color:' + (nv ? '#5C6661' : t.ink) + '"' + (n ? ' title="' + esc(n) + '"' : '') + '>' + esc(t.name) + '</span>';
    }
    function sitChip(x) { return x.st === 'EX' ? '<span class="nc-chip co">Em correção</span>' : '<span class="nc-chip ab">Aberta</span>'; }
    function marcas(x) { return (x.pri ? '<span class="md-chip-ct dg">Prioridade</span>' : '') + (x.ci ? '<span class="md-chip-ct ok">Correção informada</span>' : ''); }
    function ft(id) { return '<span class="nc-ft" data-foto="' + esc(id) + '"><img alt=""></span>'; }
    function fts(ids, n) {
      ids = ids || []; n = n || 5;
      if (!ids.length) return '';
      return '<span class="ncp-fts" aria-label="' + ids.length + (ids.length === 1 ? ' foto' : ' fotos') + '">' + ids.slice(0, n).map(ft).join('') + (ids.length > n ? '<span class="ncp-mais">+' + (ids.length - n) + '</span>' : '') + '</span>';
    }
    function sel(nome, rot, val, opts) {
      var at = opts.filter(function (o) { return o[0] === val; })[0] || opts[0];
      return '<div class="bf"><div class="bf-p fl"><div class="bf-t"><span class="bf-r">' + esc(rot) + '</span><span class="bf-v">' + esc(at[1]) + '</span></div><i class="bf-s"></i>' +
        '<select class="bf-sel" data-n="' + nome + '" aria-label="' + esc(rot) + '">' + opts.map(function (o) { return '<option value="' + esc(o[0]) + '"' + (o[0] === val ? ' selected' : '') + '>' + esc(o[1]) + '</option>'; }).join('') + '</select></div></div>';
    }

    // ---------------- dados
    function tms(em) { var t = Date.parse(em); return isFinite(t) ? t : 0; }
    function cmpEv(a, b) { return tms(a.em) - tms(b.em) || a.id - b.id; }
    function cssEsc(v) { v = String(v == null ? '' : v); return window.CSS && CSS.escape ? CSS.escape(v) : v.replace(/["\\]/g, '\\$&'); }
    function achaPalavras(q, partes) {
      var t = partes.join(' ').toLowerCase();
      return !String(q || '').trim().toLowerCase().split(/\s+/).some(function (w) { return w && t.indexOf(w) < 0; });
    }
    function trafK(k) { return k && Object.prototype.hasOwnProperty.call(api.traf, k) ? k : 'NV'; }
    function cts() { return api.contratos(); }
    function ctDe(cid) { return cts().filter(function (c) { return c.cid === cid; })[0] || null; }
    function ctRot(cid) { var c = api.ctInfo(cid); return c ? c.ct : cid; }
    function evs() { return ev.lista || []; }
    function carregaEv(forca) {
      if (ev.p || (!forca && ev.lista && Date.now() - ev.em < 60000)) return;
      ev.erro = null;
      var p = ev.p = api.eventos().then(function (l) { if (ev.p !== p) return; ev.lista = Array.isArray(l) ? l : []; ev.em = Date.now(); },
        function (e) { if (ev.p !== p) return; ev.erro = (e && e.message) || 'erro'; }).then(function () { if (ev.p === p) ev.p = null; if (f) desenha(); });
    }
    function passa(x) {
      if (st.cid && x.cid !== st.cid) return false;
      if (st.serv && x.skey !== st.serv) return false;
      if (st.traf && x.traf !== st.traf) return false;
      if (st.aberta) {
        var d = diasDesde(x.desde);
        if (st.aberta === 'sem' ? d != null : d == null || (st.aberta === '7' ? d > 7 : st.aberta === '30' ? d > 30 : d <= 30)) return false;
      }
      if (st.q.trim() && !achaPalavras(st.q, [x.ct, x.ctNome, x.pnome, x.kmTxt, x.slabel, x.sshort, x.oque])) return false;
      return true;
    }
    // (Neon) com "Todos", um bloco por contrato (na ordem dos contratos), o km dentro dele: os de rodovia inteira não se intercalam
    function porContrato(l) {
      if (st.cid) return l;
      var ord = {}; cts().forEach(function (c, i) { ord[c.cid] = i; });
      return l.map(function (x, i) { return { x: x, i: i }; }).sort(function (a, b) {
        var oa = ord[a.x.cid] != null ? ord[a.x.cid] : 1e6, ob = ord[b.x.cid] != null ? ord[b.x.cid] : 1e6;
        return oa - ob || a.i - b.i;
      }).map(function (y) { return y.x; });
    }
    function itensAba(todas) { return todas.filter(function (x) { return (st.aba === 'co' ? x.st === 'EX' : x.st === 'DN') && passa(x); }); }
    // as NC corrigidas: os eventos "corrigida" do registro, a mais recente primeiro (com o que a NC tinha antes de fechar)
    function corrigidas(semFiltro) {
      var l0 = evs();
      var dsf = desfeitas();
      return l0.filter(function (e) { return e.tipo === 'nc' && e.acao === 'corrigida' && !dsf[e.id]; }).map(function (e) {
        var a = e.antes || {}, c = ctDe(e.cid), sg = c && c.segs.filter(function (p) { return p.pid === e.pid; })[0];
        return { k: 'e' + e.id, e: e, cid: e.cid, ct: ctRot(e.cid), ctNome: (api.ctInfo(e.cid) || {}).nome || '', pid: e.pid, pnome: e.nome || '', skey: e.campo, slabel: api.servNome(e.cid, e.campo),
          oque: api.oque(e.cid, e.campo, a), fotos: Array.isArray(a.fotos) ? a.fotos : [], desde: /^\d{4}-\d{2}-\d{2}$/.test(a.desde || '') ? a.desde : '', em: e.em, pri: !!a.pri, ci: !!a.ci, kmTxt: sg ? sg.kmTxt : '', conserva: !!(c && c.conserva), nid: typeof a.nid === 'string' ? a.nid : '' };
      }).filter(function (x) { return semFiltro || (!st.cid || x.cid === st.cid) && (!st.serv || x.skey === st.serv) && (!st.q.trim() || achaPalavras(st.q, [x.ct, x.ctNome, x.pnome, x.kmTxt, x.slabel, x.oque])); });
    }
    // (Neon, migração 42) "Corrigida" desfeita logo depois pelo Desfazer: a mesma NC (o mesmo nid) volta aberta; não conta como corrigida
    // (Neon, v413) calculado uma vez por carga do registro: o último "abriu" de cada nid; a corrigida anterior a ele foi desfeita
    var dsfL = null, dsfM = {};
    function desfeitas() {
      if (dsfL === ev.lista) return dsfM;
      var ult = {}, m = {}, l = evs();
      l.forEach(function (x) {
        var nid = x.acao === 'abriu' && x.depois && x.depois.nid;
        if (!nid) return;
        var ch = x.cid + '|' + x.pid + '|' + x.campo + '|' + nid;
        if (!ult[ch] || cmpEv(x, ult[ch]) > 0) ult[ch] = x;
      });
      l.forEach(function (e) {
        var nid = e.tipo === 'nc' && e.acao === 'corrigida' && e.antes && e.antes.nid, u = nid && ult[e.cid + '|' + e.pid + '|' + e.campo + '|' + nid];
        if (u && cmpEv(u, e) > 0) m[e.id] = 1;
      });
      dsfL = ev.lista; dsfM = m;
      return m;
    }
    // quem abriu esta ocorrência da NC: o primeiro "abriu" do mesmo nid (o Desfazer grava outro "abriu" com o mesmo nid);
    // sem nid, o último "abriu" antes da correção (ou o último de todos, se ainda aberta)
    function abertura(x) {
      var l = evsDaNc(x.cid, x.pid, x.skey).filter(function (e) { return e.acao === 'abriu'; });
      if (x.nid) { var c = l.filter(function (e) { return e.depois && e.depois.nid === x.nid; }).sort(cmpEv)[0]; if (c) return c; }
      if (x.e) l = l.filter(function (e) { return cmpEv(e, x.e) < 0; });
      return l.sort(cmpEv)[l.length - 1] || null;
    }
    function evsDaNc(cid, pid, campo) { return evs().filter(function (e) { return e.cid === cid && e.pid === pid && e.campo === campo; }); }

    // ---------------- v436: as NC registradas nas cartas da supervisora às construtoras (contratos.dados.ncCartas), como histórico:
    // valem como estão na carta e não entram na contagem das abertas nem no relatório fotográfico
    function kmBr(v) { return typeof v === 'number' && isFinite(v) ? 'km ' + v.toFixed(2).replace('.', ',') : ''; }
    function coordBr(v) { return typeof v === 'number' && isFinite(v) ? v.toFixed(5).replace('.', ',') : ''; }
    function fraseBr(t) { t = String(t || '').trim(); return t ? t.charAt(0).toUpperCase() + t.slice(1).toLowerCase().replace(/\((ld|le)\)/g, function (m) { return m.toUpperCase(); }) : ''; }
    var ctaDe = null, ctaL = [];
    function cartasTodas() {
      var cs = api.cartas ? api.cartas() : [];
      if (ctaDe && ctaDe.length === cs.length && cs.every(function (c, i) { var o = ctaDe[i]; return o.itens === c.itens && o.cid === c.cid && o.n === c.n && o.data === c.data; })) return ctaL;   // a mesma leitura dos contratos
      ctaL = [];
      cs.forEach(function (c) {
        c.itens.map(function (r, i) { return { r: r, i: i, km: r && typeof r[5] === 'number' && isFinite(r[5]) ? r[5] : 1e9 }; }).filter(function (y) { return Array.isArray(y.r) && y.r[2]; }).sort(function (a, b) { return a.km - b.km || a.i - b.i; }).forEach(function (y) {
          var r = y.r, i = api.ctInfo(c.cid) || {};
          ctaL.push({ k: 'c' + c.cid + '|' + c.n + '|' + (r[0] == null ? '' : r[0]) + '|' + y.i, carta: c, cid: c.cid, ct: i.ct || c.cid, ctNome: i.nome || '', num: r[0], cat: r[1] == null ? '' : String(r[1]).trim(), slabel: fraseBr(r[2]), lat: r[3], lon: r[4], kmTxt: kmBr(r[5]), pnome: '', data: r[6] || '', fotos: typeof r[7] === 'string' && r[7] ? [r[7]] : [] });
        });
      });
      ctaDe = cs;
      return ctaL;
    }
    function abas() { return ABAS.filter(function (a) { return a[0] !== 'cartas' || cartasTodas().length; }); }
    function cartaRot(c) { return 'Carta ALT ' + c.n; }
    function cartaCid() { return st.cCid && cartasTodas().some(function (x) { return x.cid === st.cCid; }) ? st.cCid : ''; }   // (Neon) filtro próprio: nem todo contrato com carta aparece no das outras abas
    function cartasFiltra() {
      var cid = cartaCid();
      return cartasTodas().filter(function (x) {
        return (!cid || x.cid === cid) && (!st.cCat || x.cat === st.cCat) && (!st.cQ.trim() || achaPalavras(st.cQ, [x.ct, x.ctNome, cartaRot(x.carta), x.cat, x.slabel, x.kmTxt, dataBr(x.data)]));
      });
    }

    // ---------------- texto dos eventos
    function evTexto(e) {
      var a = e.antes || {}, d = e.depois || {}, nm = api.servNome(e.cid, e.campo), nt;
      if (e.tipo === 'trafeg') {
        nt = d && d.n ? ' (' + String(d.n).trim() + ')' : '';
        return { cor: (api.traf[d && d.st] || {}).fill && d.st !== 'NV' ? api.traf[d.st].fill : '#8A938E', t: 'Trafegabilidade: ' + esc((api.traf[a && a.st] || api.traf.NV).name) + ' → <b>' + esc((api.traf[d && d.st] || api.traf.NV).name) + '</b>' + esc(nt) };
      }
      var o = api.oque(e.cid, e.campo, e.acao === 'corrigida' || e.acao === 'saiu' ? a : d);
      var t = e.acao === 'abriu' ? '<b>' + esc(nm) + '</b> aberta' + (d.st === 'EX' ? ' (já em correção)' : '') : e.acao === 'em_correcao' ? '<b>' + esc(nm) + '</b> passou para em correção' : e.acao === 'reabriu' ? '<b>' + esc(nm) + '</b> voltou para aberta' :
        e.acao === 'corrigida' ? '<b>' + esc(nm) + '</b> corrigida' : e.acao === 'saiu' ? '<b>' + esc(nm) + '</b> saiu da lista (sem marcação de NC)' : '<b>' + esc(nm) + '</b> mudou: ' + esc(mudou(a, d));
      return { cor: COR_EV[e.acao] || '#5C6661', t: t + (o && e.acao !== 'mudou' ? ' · ' + esc(o) : '') };
    }
    // v415: o lugar de cada foto no croqui (sv.lug), na ordem das fotos, para comparar sem depender da ordem das chaves
    function lugOrd(x) { var l = x.lug || {}; return Object.keys(l).sort().map(function (k) { var z = l[k] || {}; return [k, z.vista, z.el, z.vao, z.x, z.y, z.ang, z.livre ? 1 : 0, z.livre ? Number(z.dist) || 0 : 0]; }); }
    function mudou(a, d) {
      var m = [], fa = (a.fotos || []).length, fd = (d.fotos || []).length;
      if (a.q !== d.q) m.push('quantidade');
      if (String(a.n || '').trim() !== String(d.n || '').trim()) m.push('nota');
      if (JSON.stringify(a.itens || null) !== JSON.stringify(d.itens || null) || JSON.stringify(a.elem || null) !== JSON.stringify(d.elem || null)) m.push('itens');
      if (fa !== fd) m.push(fd > fa ? 'fotos (+' + (fd - fa) + ')' : 'fotos (−' + (fa - fd) + ')');
      else if (JSON.stringify(a.fotos || []) !== JSON.stringify(d.fotos || [])) m.push('fotos');
      if (JSON.stringify(lugOrd(a)) !== JSON.stringify(lugOrd(d))) m.push('lugar das fotos no croqui');   // v415 (Campo 2A e 2B)
      if (!!a.pri !== !!d.pri) m.push(d.pri ? 'marcada prioridade' : 'tirada a prioridade');
      if (!!a.ci !== !!d.ci) m.push(d.ci ? 'correção informada' : 'tirada a correção informada');
      return m.join(', ') || 'detalhes';
    }
    function quem(e) { return (e.por ? esc(e.por) : '') + (e.aprov ? (e.por ? ' · ' : '') + 'aprovou: ' + esc(e.aprov) : ''); }
    function evLi(e, comLocal) {
      var q = quando(e.em), x = evTexto(e);
      return '<li><time datetime="' + esc(e.em) + '">' + (comLocal ? q.h : dataBr(q.dia).slice(0, 5) + ' ' + q.h) + '</time><i style="background:' + x.cor + '"></i><span>' +
        (comLocal ? '<b>' + esc(ctRot(e.cid)) + ' · ' + esc(e.nome || '') + '</b> · ' : '') + x.t + (quem(e) ? '<small>' + quem(e) + '</small>' : '') + '</span></li>';
    }
    function histNc(cid, pid, campo, vazio) {
      if (ev.erro && !ev.lista) return '<p class="ncp-nota">O histórico não carregou agora. <button type="button" class="btn small" data-n="ev-tenta">Tentar de novo</button></p>';
      if (!ev.lista) return '<p class="ncp-nota">Carregando o histórico…</p>';
      var l = evsDaNc(cid, pid, campo).slice(0, 30);
      return l.length ? '<ul class="ncp-ev">' + l.map(function (e) { return evLi(e, false); }).join('') + '</ul>' : '<p class="ncp-nota">' + vazio + '</p>';
    }

    // ---------------- HTML
    // (Neon, v414) a NC marcada que saiu (corrigida, apagada, Desfazer) deixa de estar marcada; a escolha de fotos segue as fotos da NC
    function podaMarc() {
      var ks = Object.keys(st.marc);
      if (!ks.length) return;
      var ex = {};
      api.abertas().forEach(function (x) { ex[x.k] = 1; });
      if (ev.lista) corrigidas(true).forEach(function (x) { ex[x.k] = 1; });
      ks.forEach(function (k) { if (!ex[k] && (ev.lista || k.indexOf('|') >= 0)) delete st.marc[k]; });   // as abertas são cid|pid|serviço; as corrigidas, e + id do registro
    }
    function html() {
      podaMarc();
      if (st.rel && !st.rel.gerando && !marcadas().length) { st.rel = null; st.relGuardado = null; setTimeout(function () { api.toast('As NC marcadas saíram da lista (corrigidas ou apagadas).', 5000); }, 0); }
      if (st.rel) return relHtml();
      var todas = api.abertas(), ab = todas.filter(function (x) { return x.st === 'DN'; }).length, co = todas.length - ab;
      var nCorr = ev.lista ? corrigidas(true).length : null;
      var nTraf = 0; cts().forEach(function (c) { if (c.conserva) c.segs.forEach(function (p) { if (p.traf !== 'NV') nTraf++; }); });
      if (st.aba === 'cartas' && !cartasTodas().length) st.aba = 'hist';
      var cont = { ab: ab, co: co, corr: nCorr, traf: nTraf, cartas: cartasTodas().length, hist: null };
      var det = ehCel() && st.ver;
      if (det) { detAtual = (st.aba === 'cartas' ? cartasFiltra() : st.aba === 'corr' ? corrigidas() : st.aba === 'ab' || st.aba === 'co' ? itensAba(todas) : []).filter(function (x) { return x.k === st.ver; })[0] || null; if (!detAtual) { st.ver = ''; det = ''; } }
      var sub = det ? '' : todas.length ? (ehCel() ? '' : todas.length + (todas.length === 1 ? ' não conformidade' : ' não conformidades') + ' · ') + ab + (ab === 1 ? ' aberta' : ' abertas') + ' · ' + co + ' em correção · só as aprovadas' : 'Nenhuma aberta ou em correção · só as aprovadas';
      var h = '<div class="ncp-top"><span class="ncp-cor" aria-hidden="true"></span>' +
        (det ? '<button type="button" class="ncp-volta" data-n="volta">‹ Voltar</button>' : '') +
        '<div class="ncp-tt"><h2 id="modalTitle">' + (det ? esc(detTitulo()) : 'Não conformidades') + '</h2>' + (sub ? '<small>' + esc(sub) + '</small>' : det ? '<small>' + esc(detSub()) + '</small>' : '') + '</div>' +
        (!det && (st.aba === 'ab' || st.aba === 'co') ? '<button type="button" class="btn ncp-copiar" data-n="copiar">Copiar lista</button>' : '') +
        '<button type="button" class="ncp-x" data-close aria-label="Fechar">×</button></div>';
      if (!det) h += '<div class="ncp-abas" role="tablist" aria-label="Não conformidades">' + abas().map(function (a) {
        var n = cont[a[0]];
        return '<button type="button" role="tab" id="ncpAba-' + a[0] + '" aria-controls="ncpPainel" tabindex="' + (st.aba === a[0] ? '0' : '-1') + '" data-n="aba" data-v="' + a[0] + '" aria-selected="' + (st.aba === a[0]) + '">' + a[1] + (n != null ? '<small>' + n + '</small>' : '') + '</button>';
      }).join('') + '</div>';
      var pn = det ? '' : ' id="ncpPainel" role="tabpanel" aria-labelledby="ncpAba-' + st.aba + '"';
      if (st.aba === 'traf') h += '<div class="ncp-main rola"' + pn + '>' + trafHtml() + '</div>';
      else if (st.aba === 'cartas') h += '<div class="ncp-main"' + pn + '>' + cartasHtml() + '</div>';
      else if (st.aba === 'hist') h += '<div class="ncp-main rola"' + pn + '>' + histHtml() + '</div>';
      else h += '<div class="ncp-main"' + pn + '>' + listaHtml(todas) + '</div>';
      if (!det && nMarc() && (st.aba === 'ab' || st.aba === 'co' || st.aba === 'corr')) h += barraMarc();
      if (st.foto) h += fvHtml();
      return h;
    }
    function filtros(lista, comTraf) {
      var ctsL = cts().filter(function (c) { return c.temAcomp; }), servs = [], vistos = {};
      lista.forEach(function (x) { if (!vistos[x.skey] && (!st.cid || x.cid === st.cid)) { vistos[x.skey] = 1; servs.push([x.skey, x.slabel]); } });
      servs.sort(function (a, b) { return a[1].localeCompare(b[1], 'pt-BR'); });
      if (st.serv && !vistos[st.serv]) servs.push([st.serv, api.servNome(st.cid || (lista[0] || {}).cid || '', st.serv) + ' (nenhuma aqui)']);   // (Neon) o filtro que veio de outra aba continua à vista, para tirar
      var h = '<div class="ncp-fil">' + (ctsL.length > 1 ? sel('f-cid', 'Contrato', st.cid, [['', 'Todos']].concat(ctsL.map(function (c) { return [c.cid, jn(c.ct, c.nome)]; }))) : '') +
        sel('f-serv', 'Serviço', st.serv, [['', 'Todos']].concat(servs));
      if (comTraf) h += sel('f-traf', 'Trafegabilidade', st.traf, [['', 'Todas'], ['T', 'Trafegável'], ['R', 'Com restrição'], ['I', 'Interrompido'], ['NV', 'Sem informação']]) +
        sel('f-ab', 'Aberta', st.aberta, [['', 'Qualquer data'], ['7', 'Nos últimos 7 dias'], ['30', 'Nos últimos 30 dias'], ['m30', 'Há mais de 30 dias'], ['sem', 'Sem data (antes de 24/11)']]);
      h += '<div class="bf ncp-busca"><label class="bf-p fl"><span class="bf-t" style="flex:1"><span class="bf-r">Buscar</span><input class="bf-in" type="search" data-n="f-q" value="' + esc(st.q) + '" placeholder="km, local ou texto" aria-label="Buscar por km, local ou texto"></span></label></div></div>';
      return h;
    }
    function pendHtml() {
      var p = api.pend();
      if (!p || !p.n) return '';
      return '<div class="ncp-pend" role="status"><i aria-hidden="true"></i><span><b>' + p.n + (p.n === 1 ? ' mudança aguardando aprovação' : ' mudanças aguardando aprovação') + '</b>' + (p.quem ? ' · ' + esc(p.quem) : '') +
        (p.novas ? ' · ' + p.novas + (p.novas === 1 ? ' NC nova' : ' NC novas') : '') + ' · não entram aqui até aprovar</span>' + (p.rot ? '<button type="button" class="btn small" data-n="aprovar">' + esc(p.rot) + '</button>' : '') + '</div>';
    }
    function reguaHtml(todas) {
      var c = st.cid && ctDe(st.cid);
      if (!c || !c.conserva || !c.segs.length) return '';
      var nc = {}; todas.forEach(function (x) { if (x.cid === c.cid) nc[x.pid] = (nc[x.pid] || 0) + 1; });
      var tot = 0, nf = 0; todas.forEach(function (x) { if (x.cid === c.cid) { tot++; nf += x.fotos.length; } });
      var leg = ['T', 'R', 'I', 'NV'].map(function (k) { var t = api.traf[k]; return '<span><i style="background:' + (k === 'NV' ? '#EEF1F4' : t.fill) + '"></i>' + esc(t.name) + '</span>'; }).join('') + '<span><i class="bol"></i>número de NC</span>';
      return '<div class="ncp-regua"><div class="ncp-rg-h"><b>' + esc(jn(c.ct, c.nome)) + '</b><span>' + tot + (tot === 1 ? ' NC' : ' NC') + ' · ' + nf + (nf === 1 ? ' foto' : ' fotos') + '</span><span class="ncp-leg">' + leg + '</span></div>' +
        '<div class="ncp-rg" role="group" aria-label="Segmentos do contrato, na ordem do km">' + c.segs.map(function (p) {
          var t = api.traf[p.traf] || api.traf.NV, nv = p.traf === 'NV', ext = p.kmIni != null && p.kmFim != null ? Math.max(0.5, Math.abs(p.kmFim - p.kmIni)) : 1;
          return '<button type="button" data-n="seg" data-pid="' + esc(p.pid) + '" aria-pressed="' + (st.seg === p.pid) + '" style="flex-grow:' + ext.toFixed(2) + '" title="' + esc(p.nome + ' · ' + p.kmTxt + ' · ' + t.name + (nc[p.pid] ? ' · ' + nc[p.pid] + ' NC' : '')) + '" aria-label="' + esc(p.nome + ', ' + t.name + (nc[p.pid] ? ', ' + nc[p.pid] + ' NC' : ', sem NC')) + '">' +
            '<span class="bol">' + (nc[p.pid] ? '<b>' + nc[p.pid] + '</b>' : '') + '</span><span class="blk" style="background:' + (nv ? '#EEF1F4' : t.fill) + ';color:' + (nv ? '#5C6661' : t.ink) + '">' + esc(p.nome) + '</span></button>';
        }).join('') + '</div></div>';
    }
    function listaHtml(todas) {
      var corr = st.aba === 'corr', l = corr ? corrigidas() : porContrato(itensAba(todas));
      if (st.sel && !l.some(function (x) { return x.k === st.sel; })) st.sel = '';
      if (!st.sel && l.length && !ehCel()) st.sel = l[0].k;
      if (ehCel() && st.ver) { var xv = l.filter(function (x) { return x.k === st.ver; })[0]; if (xv) return detHtml(xv, corr); st.ver = ''; }
      var h = filtros(corr ? corrigidas(true) : todas, !corr) + (corr ? '' : pendHtml()) + (corr ? '' : reguaHtml(l));
      var li = '';
      if (corr && !ev.lista) li = ev.erro ? '<div class="ncp-vazio">O registro das corrigidas não carregou agora.<br><button type="button" class="btn small" data-n="ev-tenta">Tentar de novo</button></div>' : '<div class="ncp-vazio">Carregando…</div>';
      else if (!l.length) li = '<div class="ncp-vazio">' + (corr ? 'Nenhuma NC corrigida desde que o registro começou (17/12/2026; antes, só as aprovadas pelo site).' : st.aba === 'co' ? 'Nenhuma NC em correção' + (st.cid || st.serv || st.traf || st.aberta || st.q ? ' com estes filtros.' : '.') : 'Nenhuma NC aberta' + (st.cid || st.serv || st.traf || st.aberta || st.q ? ' com estes filtros.' : '.')) + '</div>';
      else {
        var ultCt = '', ultP = '', multiCt = !st.cid;
        l.forEach(function (x) {
          if (multiCt && !corr && x.cid !== ultCt) { var ci = api.ctInfo(x.cid) || {}; li += '<div class="ncp-ct"><i style="background:' + esc(ci.cor || '#59615D') + '"></i><b>' + esc(x.ct) + '</b><small>' + esc(x.ctNome) + '</small></div>'; ultCt = x.cid; ultP = ''; }
          if (corr) {
            var q = quando(x.em);
            li += item(x, '<span class="ncp-chip-ok">Corrigida</span>', '<small>' + esc(dataBr(q.dia)) + '</small>', multiCt ? x.ct + ' · ' + x.pnome : x.pnome);   // (Neon) na ordem da data, o contrato vai na linha
          } else {
            if (x.cid + '|' + x.pid !== ultP) {
              li += '<div class="ncp-g" data-g="' + esc(x.pid) + '"><b>' + esc(x.pnome) + '</b><span>' + esc(x.kmTxt) + '</span>' + (x.conserva ? trafChip(x.traf, x.trafN) : '') + '</div>';
              ultP = x.cid + '|' + x.pid;
            }
            li += item(x, sitChip(x) + marcas(x), '<small>' + esc(x.desde ? 'desde ' + dataBr(x.desde).slice(0, 5) : 'sem data') + '</small>', '');
          }
        });
      }
      var cx = l.filter(function (x) { return x.k === st.sel; })[0];
      h += '<div class="ncp-split"><div class="ncp-lista" role="list">' + li + '</div>' + (ehCel() ? '' : '<div class="ncp-det">' + (cx ? detCorpo(cx, corr) : '<div class="ncp-vazio">Escolha uma NC na lista.</div>') + '</div>') + '</div>';
      if (!corr) h += '<p class="ncp-nota">Só entram as NC aprovadas. Medição é o serviço feito; não conformidade é o que falta corrigir. As abertas antes de 24/11/2026 não têm data de abertura.</p>';
      return h;
    }
    function item(x, chips, dir, local) {
      var mk = '';
      if (relPode()) {
        var on = !!st.marc[x.k], outro = !on && marcCid() && marcCid() !== x.cid;
        mk = '<button type="button" class="ncp-mk" data-n="marca" data-k="' + esc(x.k) + '" data-cid="' + esc(x.cid) + '" aria-pressed="' + on + '"' + (outro ? ' disabled title="' + esc('O relatório é de um contrato por vez: tire as marcadas do ' + ctRot(marcCid()) + ' para marcar esta.') + '"' : '') +
          ' aria-label="' + esc((on ? 'Tirar do relatório: ' : 'Pôr no relatório: ') + x.pnome + ' · ' + x.slabel) + '"><i aria-hidden="true">' + (on ? '✓' : '') + '</i></button>';
      }
      return '<div class="ncp-itw' + (mk ? ' mk' : '') + '" role="listitem">' + mk + '<button type="button" class="ncp-it" data-n="sel" data-k="' + esc(x.k) + '" aria-current="' + (!ehCel() && st.sel === x.k) + '"><span class="ncp-it-c"><span class="ncp-it-h"><b>' + esc((local ? local + ' · ' : '') + x.slabel) + '</b>' + chips + dir + '</span>' +
        (x.oque ? '<span class="ncp-it-o">' + esc(x.oque) + '</span>' : '') + fts(x.fotos, ehCel() ? 3 : 5) + '</span>' + (ehCel() ? '<span class="ncp-seta" aria-hidden="true">›</span>' : '') + '</button></div>';
    }
    var detAtual = null;
    function detTitulo() { return detAtual ? detAtual.slabel : ''; }
    function detSub() { return detAtual ? [detAtual.ct, detAtual.pnome, detAtual.kmTxt].filter(Boolean).join(' · ') : ''; }
    function detHtml(x, corr) { detAtual = x; return '<div class="ncp-det">' + detCorpo(x, corr) + '</div>'; }
    function detCorpo(x, corr) {
      detAtual = x;
      var i0 = st.fotoI && st.fotoI.k === x.k ? Math.min(st.fotoI.i, x.fotos.length - 1) : 0;
      var h = ehCel() ? '' : '<div class="ncp-dh"><h3>' + esc(x.slabel) + '</h3>' + (corr ? '<span class="ncp-chip-ok">Corrigida</span>' : sitChip(x) + marcas(x)) + '<button type="button" class="btn" data-n="ir" data-cid="' + esc(x.cid) + '" data-pid="' + esc(x.pid) + '">Abrir no contrato ›</button></div>';
      if (ehCel()) h += '<div class="ncp-dh">' + (corr ? '<span class="ncp-chip-ok">Corrigida</span>' : sitChip(x) + marcas(x)) + (x.conserva && !corr ? trafChip(x.traf, x.trafN) : '') + '</div>';
      if (x.fotos.length) {
        h += '<div class="ncp-fotos"><button type="button" class="ncp-big" data-n="foto" data-i="' + i0 + '" aria-label="Ver a foto ' + (i0 + 1) + ' de ' + x.fotos.length + ' em tamanho grande">' + ft(x.fotos[i0]) + '</button>' +
          (x.fotos.length > 1 ? '<div class="ncp-tbs">' + x.fotos.map(function (id, i) { return '<button type="button" data-n="foto-mini" data-i="' + i + '" aria-current="' + (i === i0) + '" aria-label="Foto ' + (i + 1) + '">' + ft(id) + '</button>'; }).join('') + '</div>' : '') + '</div>';
      } else h += '<div class="ncp-semft">Sem fotos nesta NC. As fotos entram pelo cartão do item, em "Tirar foto" ou "Escolher na Galeria do site".</div>';
      var dl = [['Contrato', x.ct + (x.ctNome ? ' · ' + x.ctNome : '')], ['Local', [x.pnome, x.kmTxt].filter(Boolean).join(' · ')]];
      if (x.conserva && !corr) dl.push(['Trafegabilidade', trafChip(x.traf, '') + (x.trafN ? ' ' + esc(x.trafN) : ''), 1]);
      if (x.oque) dl.push(['O quê', x.oque]);
      var ab = abertura(x);
      dl.push(['Aberta', x.desde ? dataBr(x.desde) + ' · ' + haDias(diasDesde(x.desde)) + (ab && ab.por ? ' · ' + ab.por : '') : 'antes de 24/11/2026 (sem data)']);
      if (corr) dl.push(['Corrigida', dataBr(quando(x.em).dia) + (x.e.por ? ' · ' + x.e.por : '') + (x.e.aprov ? ' (aprovou: ' + x.e.aprov + ')' : '')]);
      h += '<dl class="ncp-dl">' + dl.map(function (d) { return '<dt>' + esc(d[0]) + '</dt><dd>' + (d[2] ? d[1] : esc(d[1])) + '</dd>'; }).join('') + '</dl>';
      h += '<h4 class="ncp-h4">Histórico</h4>' + histNc(x.cid, x.pid, x.skey, 'Nenhuma mudança registrada ainda. O registro começou em 17/12/2026; antes, só o que passou por aprovação.');
      if (ehCel()) {
        var pd = relPode() && (!marcCid() || marcCid() === x.cid || st.marc[x.k]);
        h += '<div style="display:flex;gap:8px"><button type="button" class="btn" style="flex:1;min-height:48px;justify-content:center" data-n="ir" data-cid="' + esc(x.cid) + '" data-pid="' + esc(x.pid) + '">Abrir no contrato</button>' +
          (pd ? '<button type="button" class="btn primary" style="flex:1;min-height:48px;justify-content:center" data-n="marca" data-k="' + esc(x.k) + '" data-cid="' + esc(x.cid) + '" aria-pressed="' + !!st.marc[x.k] + '">' + (st.marc[x.k] ? 'Tirar do relatório' : 'Pôr no relatório') + '</button>' : '') + '</div>';
      }
      return h;
    }
    // trafegabilidade: os segmentos com a situação informada (ou com mudança registrada), um quadrado por dia
    function trafHtml() {
      var dias = [], d0 = new Date(); d0.setHours(12, 0, 0, 0);
      for (var i = DIAS_TRAF - 1; i >= 0; i--) { var d = new Date(d0); d.setDate(d0.getDate() - i); dias.push(diaLocal(d)); }
      var cidT = st.cid && (ctDe(st.cid) || {}).conserva ? st.cid : '';   // (Neon) um contrato de OAE escolhido noutra aba não trava esta
      var ctsL = cts().filter(function (c) { return c.conserva && c.temAcomp && (!cidT || c.cid === cidT); }), linhas = [];
      ctsL.forEach(function (c) {
        c.segs.forEach(function (p) {
          var es = evs().filter(function (e) { return e.tipo === 'trafeg' && e.cid === c.cid && e.pid === p.pid && quando(e.em).dia; }).slice().sort(cmpEv);
          if (p.traf === 'NV' && !es.length) return;
          var cel_ = dias.map(function (dia, j) {
            if (j === dias.length - 1) return trafK(p.traf);
            var u = null; es.forEach(function (e) { if (quando(e.em).dia <= dia) u = e; });
            if (u) return trafK(u.depois && u.depois.st);
            return es.length ? trafK(es[0].antes && es[0].antes.st) : null;
          });
          linhas.push({ c: c, p: p, d: cel_ });
        });
      });
      var avT = ev.lista ? '' : ev.erro ? '<p class="ncp-nota">O registro não carregou agora. <button type="button" class="btn small" data-n="ev-tenta">Tentar de novo</button></p>' : '<p class="ncp-nota">Carregando o registro…</p>';
      var h = '<div class="ncp-fil">' + (cts().filter(function (c) { return c.conserva && c.temAcomp; }).length > 1 ? sel('f-cid', 'Contrato', cidT, [['', 'Todos']].concat(cts().filter(function (c) { return c.conserva && c.temAcomp; }).map(function (c) { return [c.cid, jn(c.ct, c.nome)]; }))) : '') + '</div>';
      if (!linhas.length) return h + '<div class="ncp-cx"><div class="ncp-vazio">Nenhum segmento com a trafegabilidade informada' + (cidT ? ' neste contrato.' : '.') + '</div></div>' + avT;
      var nome = function (k) { return (api.traf[k] || api.traf.NV).name; };
      h += '<div class="ncp-cx" style="overflow-x:auto"><table class="ncp-tg"><thead><tr><th scope="col">Segmento</th>' + dias.map(function (dia, j) { return '<th scope="col">' + (j === dias.length - 1 ? 'Hoje' : esc(dataBr(dia).slice(0, 5))) + '</th>'; }).join('') +
        '<th scope="col">Agora</th><th scope="col" class="nt">Nota</th><th scope="col"><span class="sr-only">Abrir</span></th></tr></thead><tbody>' +
        linhas.map(function (r) {
          return '<tr><td><b>' + esc(jn(r.c.ct, r.p.nome)) + '</b><small>' + esc(r.p.kmTxt) + '</small></td>' + r.d.map(function (k, j) {
            var t = k && api.traf[k], tt = esc(dataBr(dias[j]).slice(0, 5)) + ': ' + (k ? esc(nome(k)) : 'sem registro');
            return '<td class="d"><span role="img"' + (k ? ' style="background:' + (k === 'NV' ? '#EEF1F4' : t.fill) + '"' : ' class="nr"') + ' title="' + tt + '" aria-label="' + tt + '"></span></td>';
          }).join('') + '<td>' + trafChip(r.p.traf, r.p.trafN) + '</td><td class="nt">' + esc(r.p.trafN || '') + '</td><td class="ab"><button type="button" class="btn small ghost" data-n="ir" data-cid="' + esc(r.c.cid) + '" data-pid="' + esc(r.p.pid) + '" aria-label="' + esc('Abrir ' + jn(r.c.ct, r.p.nome) + ' no contrato') + '">Abrir ›</button></td></tr>';
        }).join('') + '</tbody></table>' +
        '<div class="ncp-legd">' + ['T', 'R', 'I', 'NV'].map(function (k) { return '<span><i style="background:' + (k === 'NV' ? '#EEF1F4' : api.traf[k].fill) + '"></i>' + esc(nome(k)) + '</span>'; }).join('') +
        '<span><i style="background:repeating-linear-gradient(45deg,#EEF1F4 0 5px,#E2E6EB 5px 10px)"></i>sem registro</span></div></div>' +
        '<p class="ncp-nota">Um quadrado por dia, com a situação no fim do dia. O registro começou em 17/12/2026: antes disso só aparecem as mudanças que passaram por aprovação; os dias sem nada registrado ficam riscados.</p>' + avT;
      return h;
    }
    function histHtml() {
      var l = evs(), cids = [], vistos = {};
      l.forEach(function (e) { if (!vistos[e.cid]) { vistos[e.cid] = 1; cids.push(e.cid); } });
      if (st.hCid && !vistos[st.hCid]) st.hCid = '';
      var h = '<div class="ncp-fil">' + (cids.length > 1 ? sel('h-cid', 'Contrato', st.hCid, [['', 'Todos']].concat(cids.map(function (c) { var i = api.ctInfo(c); return [c, i ? jn(i.ct, i.nome) : c]; }))) : '') +
        sel('h-o', 'O que', st.hO, [['', 'Tudo'], ['nc', 'Não conformidades'], ['trafeg', 'Trafegabilidade']]) +
        sel('h-p', 'Período', st.hP, [['7', 'Últimos 7 dias'], ['30', 'Últimos 30 dias'], ['', 'Tudo']]) + '</div>';
      if (!ev.lista) return h + '<div class="ncp-cx"><div class="ncp-vazio">' + (ev.erro ? 'O histórico não carregou agora.<br><button type="button" class="btn small" data-n="ev-tenta">Tentar de novo</button>' : 'Carregando o histórico…') + '</div></div>';
      var lim = ''; if (st.hP) { var dl0 = new Date(); dl0.setHours(12, 0, 0, 0); dl0.setDate(dl0.getDate() - (+st.hP - 1)); lim = diaLocal(dl0); }
      var fl = l.filter(function (e) { var qd = quando(e.em).dia; return qd && (!st.hCid || e.cid === st.hCid) && (!st.hO || e.tipo === st.hO) && (!lim || qd >= lim); });
      if (!fl.length) return h + '<div class="ncp-cx"><div class="ncp-vazio">Nada registrado' + (st.hP ? ' no período.' : '.') + '</div></div>';
      var dia = null, corpo = '';
      fl.slice(0, 600).forEach(function (e) {
        var q = quando(e.em);
        if (q.dia !== dia) { corpo += (dia !== null ? '</ul>' : '') + '<div class="ncp-dia">' + esc(dataBr(q.dia)) + '</div><ul class="ncp-ev">'; dia = q.dia; }
        corpo += evLi(e, true);
      });
      return h + '<div class="ncp-cx">' + corpo + '</ul></div>' + (fl.length > 600 ? '<p class="ncp-nota">Mostrando as 600 mudanças mais recentes. Escolha um contrato ou um período menor para ver as outras.</p>' : '') +
        '<p class="ncp-nota">O registro começou em 17/12/2026 e é gravado pelo próprio banco a cada mudança de NC ou de trafegabilidade. Antes disso, só aparece o que passou por aprovação.</p>';
    }
    // v436: "Das cartas": contrato e carta no cabeçalho, os registros na ordem do km, o aberto ao lado (no celular, por cima)
    function cartasHtml() {
      var tudo = cartasTodas(), l = cartasFiltra(), cid = cartaCid();
      if (st.sel && !l.some(function (x) { return x.k === st.sel; })) st.sel = '';
      if (!st.sel && l.length && !ehCel()) st.sel = l[0].k;
      if (ehCel() && st.ver) { var xv = l.filter(function (x) { return x.k === st.ver; })[0]; if (xv) { detAtual = xv; return '<div class="ncp-det">' + cartaCorpo(xv) + '</div>'; } st.ver = ''; }
      var cids = [], vC = {}, cats = [], vK = {}, nCt = {};
      tudo.forEach(function (x) {
        if (!vC[x.cid]) { vC[x.cid] = 1; cids.push([x.cid, jn(x.ct, x.ctNome)]); }
        if (x.cat && !vK[x.cat] && (!cid || x.cid === cid)) { vK[x.cat] = 1; cats.push([x.cat, x.cat]); }
      });
      cats.sort(function (a, b) { return a[1].localeCompare(b[1], 'pt-BR'); });
      if (st.cCat && !vK[st.cCat]) cats.push([st.cCat, st.cCat + ' (nenhuma aqui)']);
      l.forEach(function (x) { var q = x.cid + '|' + x.carta.n; nCt[q] = (nCt[q] || 0) + 1; });
      var h = '<div class="ncp-fil">' + (cids.length > 1 ? sel('c-cid', 'Contrato', cid, [['', 'Todos']].concat(cids)) : '') + sel('c-cat', 'Categoria', st.cCat, [['', 'Todas']].concat(cats)) +
        '<div class="bf ncp-busca"><label class="bf-p fl"><span class="bf-t" style="flex:1"><span class="bf-r">Buscar</span><input class="bf-in" type="search" data-n="c-q" value="' + esc(st.cQ) + '" placeholder="km, tipo ou nº da carta" aria-label="Buscar por km, tipo ou número da carta"></span></label></div></div>';
      var li = '', ult = '';
      l.slice(0, st.cN).forEach(function (x) {
        var q = x.cid + '|' + x.carta.n;
        if (q !== ult) {
          var ci = api.ctInfo(x.cid) || {};
          li += '<div class="ncp-ct"><i style="background:' + esc(ci.cor || '#59615D') + '"></i><span><b>' + esc(x.ct) + '</b> · ' + esc(cartaRot(x.carta)) + (dataBr(x.carta.data) ? ' <small>de ' + esc(dataBr(x.carta.data)) + '</small>' : '') + '</span><small style="margin-left:auto;white-space:nowrap">' + nCt[q] + (nCt[q] === 1 ? ' registro' : ' registros') + '</small></div>';
          ult = q;
        }
        li += '<div class="ncp-itw" role="listitem"><button type="button" class="ncp-it" data-n="sel" data-k="' + esc(x.k) + '" aria-current="' + (!ehCel() && st.sel === x.k) + '">' + (x.fotos.length ? '<span class="ncp-fts">' + ft(x.fotos[0]) + '</span>' : '') +
          '<span class="ncp-it-c"><span class="ncp-it-h"><b>' + esc(x.slabel) + '</b></span><span class="ncp-it-o">' + esc(jn(x.kmTxt, dataBr(x.data), x.cat)) + '</span></span>' + (ehCel() ? '<span class="ncp-seta" aria-hidden="true">›</span>' : '') + '</button></div>';
      });
      if (!l.length) li = '<div class="ncp-vazio">Nenhum registro com estes filtros.</div>';
      else if (l.length > st.cN) li += '<div class="ncp-vazio"><button type="button" class="btn" data-n="c-mais">Mostrar mais ' + Math.min(CARTAS_PASSO, l.length - st.cN) + ' de ' + (l.length - st.cN) + '</button></div>';
      var cx = l.filter(function (x) { return x.k === st.sel; })[0];
      return h + '<div class="ncp-split"><div class="ncp-lista" role="list">' + li + '</div>' + (ehCel() ? '' : '<div class="ncp-det">' + (cx ? cartaCorpo(cx) : '<div class="ncp-vazio">Escolha um registro na lista.</div>') + '</div>') + '</div>' +
        '<p class="ncp-nota">Histórico das não conformidades registradas nas cartas da supervisora às construtoras. Não entram na contagem das abertas.</p>';
    }
    function cartaCorpo(x) {
      detAtual = x;
      var h = ehCel() ? '' : '<div class="ncp-dh"><h3>' + esc(x.slabel) + '</h3></div>';
      if (x.fotos.length) h += '<div class="ncp-fotos"><button type="button" class="ncp-big ncp-int" data-n="foto" data-i="0" aria-label="Ver a foto em tamanho grande">' + ft(x.fotos[0]) + '</button></div>';
      var dl = [['Contrato', jn(x.ct, x.ctNome)], ['Carta', jn(cartaRot(x.carta), dataBr(x.carta.data))], ['Registrada em', dataBr(x.data)], ['Local', x.kmTxt], ['Coordenadas', coordBr(x.lat) && coordBr(x.lon) ? coordBr(x.lat) + ' / ' + coordBr(x.lon) : '']];
      if (x.cat) dl.splice(2, 0, ['Categoria', x.cat]);
      dl.push(['Nº na carta', String(x.num == null ? '' : x.num)]);
      dl = dl.filter(function (d) { return d[1]; });
      return h + '<dl class="ncp-dl">' + dl.map(function (d) { return '<dt>' + esc(d[0]) + '</dt><dd>' + esc(d[1]) + '</dd>'; }).join('') + '</dl>';
    }
    function fvHtml() {
      var fo = st.foto, id = fo.ids[fo.i];
      return '<div class="ncp-fv" role="dialog" aria-modal="true" data-esc-proprio aria-label="Foto ' + (fo.i + 1) + ' de ' + fo.ids.length + '"><div class="ncp-fv-h"><b>' + esc(jn(fo.nome, (fo.i + 1) + ' de ' + fo.ids.length)) + '</b><button type="button" class="ncp-x" data-n="fv-x" data-esc-fecha aria-label="Fechar a foto">×</button></div>' +
        '<div class="ncp-fv-c"><button type="button" data-n="fv-ant" aria-label="Foto anterior"' + (fo.i ? '' : ' disabled') + '>‹</button>' + ft(id) + '<button type="button" data-n="fv-prox" aria-label="Próxima foto"' + (fo.i < fo.ids.length - 1 ? '' : ' disabled') + '>›</button></div>' +
        '<div class="ncp-fv-p">' + (api.temGaleria && !api.temGaleria() ? '<span>Miniatura.</span>' : '<span>Miniatura. A foto inteira abre na galeria.</span><button type="button" class="btn small" data-n="fv-gal">Abrir na galeria</button>') + '</div></div>';
    }

    // ---------------- v414: relatório fotográfico das NC marcadas (proposta final F2 e F3)
    function relPode() { return !!(api.relPode && api.relPode()); }
    function nMarc() { return Object.keys(st.marc).length; }
    function marcCid() { var k = Object.keys(st.marc)[0]; return k ? st.marc[k] : ''; }
    // as NC marcadas, na ordem da lista (as abertas na ordem do km; depois as corrigidas); some a que saiu (aprovada como corrigida, apagada)
    function marcadas() {
      var l = api.abertas().filter(function (x) { return st.marc[x.k]; }), ks = {};
      l.forEach(function (x) { ks[x.k] = 1; });
      if (ev.lista) corrigidas(true).forEach(function (x) { if (st.marc[x.k] && !ks[x.k]) { l.push(x); ks[x.k] = 1; } });
      return l;
    }
    function rotSeg(l) {
      var n = {}, ord = [];
      l.forEach(function (x) { if (!n[x.pnome]) { n[x.pnome] = 0; ord.push(x.pnome); } n[x.pnome]++; });
      return ord.slice(0, 8).map(function (p) { return p + (n[p] > 1 ? ' (' + n[p] + ')' : ''); }).join(' · ') + (ord.length > 8 ? ' …' : '');
    }
    function barraMarc() {
      var l = marcadas(), n = l.length;
      return '<div class="ncp-barra" role="region" aria-label="NC marcadas para o relatório"><b>' + n + (n === 1 ? ' NC marcada' : ' NC marcadas') + '</b><span>' + esc(jn(ctRot(marcCid()), rotSeg(l))) + '</span>' +
        '<button type="button" class="btn ncp-bl" data-n="marc-limpa">Limpar</button><button type="button" class="btn" data-n="rel-abre"' + (n ? '' : ' disabled') + '>Montar relatório fotográfico ›</button></div>';
    }
    function relIni() {
      var R = st.rel || st.relGuardado || { passo: 1, juntar: true, resumo: true, sel: {}, desc: {}, todas: {}, gerando: '', pergunta: null };
      marcadas().forEach(function (x) {
        if (!R.sel[x.k]) R.sel[x.k] = x.fotos.slice(0, 6);
        else R.sel[x.k] = R.sel[x.k].filter(function (id) { return x.fotos.indexOf(id) >= 0; });
        if (R.desc[x.k] == null) R.desc[x.k] = x.oque || x.slabel;
      });
      return R;
    }
    function maiusc(t) { return String(t || '').toUpperCase(); }
    function relNc(x) {
      var corr = !!x.e;
      if (st.rel.sel[x.k]) st.rel.sel[x.k] = st.rel.sel[x.k].filter(function (id) { return x.fotos.indexOf(id) >= 0; });
      return { k: x.k, x: x, ids: (st.rel.sel[x.k] || []).slice(), desc: String(st.rel.desc[x.k] != null ? st.rel.desc[x.k] : x.oque || '').trim(),
        curto: maiusc(x.pnome + ' · ' + (x.sshort || x.slabel)),
        titulo: maiusc(jn('NC', x.pnome, x.slabel, (x.kmTxt || '').replace(/–/g, 'A'))) + (corr ? ' (CORRIGIDA EM ' + dataBr(quando(x.em).dia) + ')' : '') };
    }
    function resumoDados(cid, ncsRel) {
      var c = ctDe(cid);
      if (!c || !c.conserva || !c.segs.length) return null;
      var ab = api.abertas().filter(function (x) { return x.cid === cid; }), nc = {}, segsNc = {};
      ab.forEach(function (x) { nc[x.pid] = (nc[x.pid] || 0) + 1; segsNc[x.pid] = 1; });
      var porSt = { R: [], I: [] };
      var linhas = c.segs.map(function (p) {
        var t = api.traf[p.traf] || api.traf.NV, nv = p.traf === 'NV' || !api.traf[p.traf];
        if (porSt[p.traf]) porSt[p.traf].push(p.nome);
        return { seg: p.nome, km: String(p.kmTxt || '').replace(/^km\s*/, ''), traf: t.name, fill: nv ? '#EEF1F4' : t.fill, ink: nv ? '#5C6661' : t.ink, n: nc[p.pid] || 0 };
      });
      var nf = ncsRel.reduce(function (a, r) { return a + r.ids.length; }, 0), nSeg = Object.keys(segsNc).length;
      var nAb = ab.filter(function (x) { return x.st !== 'EX'; }).length, nEx = ab.length - nAb;
      var tx = (ab.length ? nAb + (nAb === 1 ? ' não conformidade aberta' : ' não conformidades abertas') + (nEx ? ' e ' + nEx + ' em correção' : '') + ' em ' + nSeg + (nSeg === 1 ? ' segmento' : ' segmentos') : 'Nenhuma não conformidade aberta ou em correção') + ' (aprovadas, em ' + dataBr(hoje()) + ').' +
        (porSt.R.length ? ' Com restrição: ' + porSt.R.join(', ') + '.' : '') + (porSt.I.length ? ' Interrompido: ' + porSt.I.join(', ') + '.' : '') +
        ' Neste relatório: ' + ncsRel.length + ' NC, ' + nf + (nf === 1 ? ' foto.' : ' fotos.');
      return { titulo: maiusc('RESUMO DO TRECHO · ' + ctRot(cid)), linhas: linhas, texto: tx };
    }
    // as folhas, como o relatorio.js monta (até 6 fotos; com mais, folhas equilibradas; "juntar" divide a folha entre NC)
    function plano(ncsRel, resumo) {
      var pl = [];
      if (resumo) pl.push({ resumo: resumo, n: 0 });
      ncsRel.forEach(function (r) {
        var nf = Math.max(1, Math.ceil(r.ids.length / 6)), i = 0, bls = [];
        for (var j = 0; j < nf; j++) { var q = Math.ceil((r.ids.length - i) / (nf - j)); bls.push(r.ids.slice(i, i + q)); i += q; }
        bls.forEach(function (bl, j) {
          var pd = { r: r, ids: bl, parte: j + 1, partes: bls.length }, ult = pl[pl.length - 1];
          if (st.rel.juntar && bls.length === 1 && ult && !ult.resumo && !ult.div && ult.n + bl.length <= 6) { ult.itens.push(pd); ult.n += bl.length; }
          else pl.push({ itens: [pd], n: bl.length, div: bls.length > 1 });
        });
      });
      return pl;
    }
    function relConta() {
      var ncsRel = marcadas().map(relNc), comFoto = ncsRel.filter(function (r) { return r.ids.length; });
      var cid = marcCid(), rs = st.rel.resumo && comFoto.length ? resumoDados(cid, comFoto) : null, pl = plano(comFoto, rs);
      return { ncs: ncsRel, comFoto: comFoto, rs: rs, pl: pl, nf: comFoto.reduce(function (a, r) { return a + r.ids.length; }, 0), cid: cid };
    }
    function folhaA4(pg, ip, tot, cid, num) {
      var ci = api.relCt ? api.relCt(cid) || {} : {};
      var h = '<div class="ncp-a4" role="img" aria-label="' + esc('Folha ' + (ip + 1) + ' de ' + tot) + '"><div class="cb"><b>DNIT</b><span>MINISTÉRIO DOS TRANSPORTES<br>DEPARTAMENTO NACIONAL DE INFRAESTRUTURA DE TRANSPORTES<br>UNIDADE LOCAL DE ALTAMIRA/PA</span></div>' +
        '<div class="bz">RELATÓRIO FOTOGRÁFICO · NÃO CONFORMIDADES</div>' +
        [['Executora', ci.executora || '-'], ['Supervisora', ci.supervisora || '-'], ['Situação em', dataBr(hoje())]].map(function (a) { return '<div class="if"><b>' + esc(a[0]) + '</b><span>' + esc(a[1]) + '</span></div>'; }).join('');
      if (pg.resumo) {
        var ls = pg.resumo.linhas, mx = 22;
        h += '<div class="tt">' + esc(pg.resumo.titulo) + '</div><div><div class="rs h"><span>Segm.</span><span>km</span><span>Trafegabilidade</span><span>NC</span></div>' + ls.slice(0, mx).map(function (l) {
          return '<div class="rs"><b>' + esc(l.seg) + '</b><span>' + esc(l.km) + '</span><span style="background:' + esc(l.fill) + ';color:' + esc(l.ink) + ';font-weight:700">' + esc(l.traf) + '</span><span>' + (l.n || '–') + '</span></div>';
        }).join('') + (ls.length > mx ? '<div class="rs"><span>…</span><span>+' + (ls.length - mx) + ' segmentos</span><span></span><span></span></div>' : '') + '</div><div class="rt">' + esc(pg.resumo.texto) + '</div>';
      } else {
        var varios = pg.itens.length > 1, um = pg.itens[0], fts_ = [];
        pg.itens.forEach(function (pd) { pd.ids.forEach(function (id) { num.n++; fts_.push({ id: id, leg: 'FOTO ' + pad(num.n) + (varios ? ' – ' + pd.r.curto : '') }); }); });
        h += '<div class="tt">' + esc(varios ? 'NÃO CONFORMIDADES: ' + pg.itens.map(function (pd) { return pd.r.curto; }).join(' · ') : um.r.titulo + (um.partes > 1 ? ' – FOLHA ' + um.parte + '/' + um.partes : '')) + '</div>' +
          '<div class="gr' + (pg.n <= 2 ? ' um' : '') + '">' + fts_.map(function (q) { return '<div>' + ft(q.id) + '<small>' + esc(q.leg) + '</small></div>'; }).join('') + '</div>' +
          '<div class="ds"><b>Não conformidade:</b> ' + esc(varios ? pg.itens.map(function (pd) { return pd.r.curto + ': ' + pd.r.desc; }).join(' · ') : um.r.desc) + '</div>';
      }
      return h + '<div class="pg">' + (ip + 1) + '/' + tot + '</div></div>';
    }
    function relHtml() {
      var R = st.rel, K = relConta(), cel_ = ehCel(), p2 = cel_ && R.passo === 2, ci = api.ctInfo(K.cid) || {};
      var h = '<div class="ncp-top"><span class="ncp-cor" aria-hidden="true"></span><button type="button" class="ncp-volta" data-n="rel-volta">‹ ' + (p2 ? 'Fotos' : cel_ ? 'Voltar' : 'Não conformidades') + '</button>' +
        '<div class="ncp-tt"><h2 id="modalTitle">' + (p2 ? 'As folhas' : 'Relatório fotográfico') + '</h2><small>' + esc(jn(ci.ct, ci.nome, 'modelo DNIT')) + '</small></div>' +
        '<button type="button" class="ncp-x" data-close aria-label="Fechar">×</button></div>';
      var esq = '', dir = '';
      if (!p2) {
        esq = '<div class="ncp-rel-l"><div class="ncp-rel-h"><b>Fotos de cada NC</b><span>toque para pôr ou tirar; o número é a ordem no relatório</span></div>' + K.ncs.map(function (r) {
          var x = r.x, sel_ = R.sel[x.k] || [], todas = R.todas[x.k] || x.fotos.length <= 12, vis = todas ? x.fotos : x.fotos.slice(0, 11);
          var g = vis.map(function (id) {
            var i = sel_.indexOf(id);
            return '<button type="button" data-n="rf-ft" data-k="' + esc(x.k) + '" data-id="' + esc(id) + '" aria-pressed="' + (i >= 0) + '" aria-label="' + esc((i >= 0 ? 'Tirar do relatório a foto ' : 'Pôr no relatório a foto ') + (x.fotos.indexOf(id) + 1)) + '">' + ft(id) + '<span class="n" aria-hidden="true">' + (i >= 0 ? i + 1 : '') + '</span></button>';
          }).join('') + (todas ? '' : '<button type="button" class="ncp-mais" data-n="rf-todas" data-k="' + esc(x.k) + '">+' + (x.fotos.length - vis.length) + ' ›</button>');
          return '<div class="ncp-rn"><div class="ncp-rn-h"><b>' + esc(jn(x.pnome, x.slabel)) + '</b>' + (x.e ? '<span class="ncp-chip-ok">Corrigida</span>' : x.conserva ? trafChip(x.traf, x.trafN) : '') +
            '<span class="q"><b>' + sel_.length + '</b> de ' + x.fotos.length + '</span>' + (x.fotos.length ? (sel_.length < x.fotos.length ? '<button type="button" data-n="rf-tudo" data-k="' + esc(x.k) + '">Todas</button>' : '') + (sel_.length ? '<button type="button" data-n="rf-nada" data-k="' + esc(x.k) + '">Limpar</button>' : '') : '') + '</div>' +
            (x.fotos.length ? '<div class="ncp-pk" role="group" aria-label="' + esc('Fotos: ' + x.pnome + ' · ' + x.slabel) + '">' + g + '</div>' : '<p class="ncp-nota">Sem fotos: esta NC fica fora das folhas (entra só no resumo).</p>') +
            '<label class="ncp-rd"><span>Descrição</span><input type="text" maxlength="300" data-n="rf-desc" data-k="' + esc(x.k) + '" value="' + esc(R.desc[x.k] != null ? R.desc[x.k] : '') + '" aria-label="' + esc('Descrição no relatório: ' + x.pnome + ' · ' + x.slabel) + '"></label></div>';
        }).join('') + '</div>';
      }
      if (!cel_ || p2) {
        var ehCons = !!(ctDe(K.cid) || {}).conserva;
        dir = '<div class="ncp-rel-r"><div class="ncp-op"><div class="ncp-sg" role="group" aria-label="Folhas"><button type="button" data-n="rf-juntar" data-v="1" aria-pressed="' + R.juntar + '">Juntar até 6 fotos</button><button type="button" data-n="rf-juntar" data-v="0" aria-pressed="' + !R.juntar + '">Uma folha por NC</button></div>' +
          (ehCons ? '<label class="ncp-ck"><input type="checkbox" data-n="rf-resumo"' + (R.resumo ? ' checked' : '') + '>Página de resumo do trecho</label>' : '') + '</div>' +
          folhasHtml(K) +
          '<p class="ncp-nota">Prévia das folhas A4, no modelo do relatório fotográfico de hoje. No PDF entram as fotos inteiras (do Drive), com o km de cada uma na legenda.</p></div>';
      }
      h += '<div class="ncp-rel">' + esq + dir + '</div>' + barraRel(K);
      if (st.foto) h += fvHtml();
      return h;
    }
    function folhasHtml(K) {
      var num = { n: 0 };
      return '<div class="ncp-fl" aria-live="polite">' + (K.pl.length ? K.pl.map(function (pg, i) { return folhaA4(pg, i, K.pl.length, K.cid, num); }).join('') :
        '<div class="ncp-cx" style="flex:1"><div class="ncp-vazio">Nenhuma foto escolhida. Toque nas fotos de cada NC para pôr no relatório.</div></div>') + '</div>';
    }
    var flT = null;
    function folhasRefaz() {
      flT = null;
      var fl = f && f.isConnected && f.querySelector('.ncp-fl');
      if (!fl || !st.rel) return;
      var t = document.createElement('div'); t.innerHTML = folhasHtml(relConta());
      fl.innerHTML = t.firstChild.innerHTML; api.minis();
    }
    function barraRel(K) {
      var R = st.rel, p1 = ehCel() && R.passo === 1, nPag = K.pl.length, nR = K.rs ? 1 : 0;
      var h = '<div class="ncp-barra" role="region" aria-label="Relatório"><b>' + esc(jn(K.ncs.length + ' NC', K.nf + (K.nf === 1 ? ' foto' : ' fotos'), nPag + (nPag === 1 ? ' folha' : ' folhas'))) + '</b>';
      if (R.pergunta) return h + '<span role="alert">' + esc(R.pergunta.txt) + '</span><button type="button" class="btn ncp-bl" data-n="rf-p" data-v="0">Não gerar</button><button type="button" class="btn" data-n="rf-p" data-v="1">Gerar assim mesmo</button></div>';
      h += '<span>' + (R.gerando ? esc(R.gerando) : nPag ? esc((nR ? '1 de resumo e ' : '') + (nPag - nR) + (nPag - nR === 1 ? ' de fotos' : ' de fotos')) : 'Escolha ao menos uma foto') + '</span>';
      if (p1 && !R.gerando) return h + '<button type="button" class="btn" data-n="rf-passo">Ver folhas ›</button></div>';
      return h + '<button type="button" class="btn" data-n="rf-pdf"' + (R.gerando || !K.nf ? ' disabled' : '') + '>' + (R.gerando ? 'Gerando…' : 'Baixar PDF') + '</button></div>';
    }
    function barraRelRefaz() {
      var b = f && f.isConnected && f.querySelector('.ncp-rel ~ .ncp-barra');
      if (!b || !st.rel) return;
      var ae = document.activeElement, tinha = ae && b.contains(ae);
      b.outerHTML = barraRel(relConta());
      travaRel();
      if (tinha) { b = f.querySelector('.ncp-rel ~ .ncp-barra'); var bt = b && (b.querySelector('button:not([disabled])') || b); if (bt) { if (bt === b) b.setAttribute('tabindex', '-1'); bt.focus({ preventScroll: true }); } }
    }
    // (Neon) com o PDF saindo, a escolha fica parada (o que está na tela é o que vai no PDF); só a pergunta responde
    function travaRel() {
      if (!f || !st.rel || !st.rel.gerando) return;
      [].forEach.call(f.querySelectorAll('.ncp-rel button, .ncp-rel input'), function (el) { el.disabled = true; });
    }
    var genN = 0;
    function respondeNao() { var R = st.rel, pq = R && R.pergunta; if (!pq) return false; R.pergunta = null; pq.r(false); return true; }
    function gerarPdf() {
      var R = st.rel, K = relConta();
      if (!R || R.gerando || !K.nf) return;
      var meu = ++genN;
      function dono() { return genN === meu && !!f && f.isConnected && st.rel === R; }
      R.gerando = 'Preparando…'; barraRelRefaz();
      api.relPdf({
        cid: K.cid, juntar: R.juntar, resumo: K.rs,
        ncs: K.comFoto.map(function (r) { return { curto: r.curto, titulo: r.titulo, ids: r.ids, desc: r.desc }; }),
        prog: function (t) { if (dono()) { R.gerando = t; barraRelRefaz(); } },
        vivo: dono,
        pergunta: function (t) { return new Promise(function (ok) { if (!dono()) { ok(false); return; } R.pergunta = { txt: t, r: ok }; barraRelRefaz(); }); }
      }).then(function (res) {
        if (genN !== meu) return;
        R.gerando = ''; R.pergunta = null;
        if (st.rel === R) desenha(ehCel() && R.passo === 1 ? '[data-n="rf-passo"]' : '[data-n="rf-pdf"]');
        if (res && res.falhas) api.toast(res.falhas + (res.falhas === 1 ? ' foto não veio do Drive e ficou' : ' fotos não vieram do Drive e ficaram') + ' em branco no PDF.', 7000);
      }, function (e) {
        if (genN !== meu) return;
        R.gerando = ''; R.pergunta = null;
        if (st.rel === R) desenha(ehCel() && R.passo === 1 ? '[data-n="rf-passo"]' : '[data-n="rf-pdf"]');
        if (e && e.parou) return;
        if (window.console) console.error(e);
        api.toast('Não consegui gerar o PDF (sem internet para as fotos ou para a biblioteca do PDF?). Tente de novo.', 7000);
      });
    }

    // ---------------- desenho e ações
    function desenha(foco) {
      if (!f) return;
      var ls = f.querySelector('.ncp-lista, .ncp-rel-l'), dt = f.querySelector('.ncp-det, .ncp-rel-r'), mn = f.querySelector('.ncp-main, .ncp-rel');
      var y = { l: ls ? ls.scrollTop : 0, d: dt ? dt.scrollTop : 0, m: mn ? mn.scrollTop : 0 };
      var ae = document.activeElement, fq = foco === 'topo' ? '' : foco || (ae && f.contains(ae) && ae.getAttribute('data-n') ? '[data-n="' + ae.getAttribute('data-n') + '"]' + ['v', 'k', 'id', 'pid', 'i'].map(function (a) { return ae.dataset[a] != null ? '[data-' + a + '="' + cssEsc(ae.dataset[a]) + '"]' : ''; }).join('') : '');
      var sq = ae && ae.matches && ae.matches('input[data-n="f-q"], input[data-n="c-q"], input[data-n="rf-desc"]') ? [ae.selectionStart, ae.selectionEnd] : null;
      f.innerHTML = html();
      ls = f.querySelector('.ncp-lista, .ncp-rel-l'); dt = f.querySelector('.ncp-det, .ncp-rel-r'); mn = f.querySelector('.ncp-main, .ncp-rel');
      if (foco !== 'topo') { if (ls) ls.scrollTop = y.l; if (dt && !foco) dt.scrollTop = y.d; if (mn) mn.scrollTop = y.m; }
      if (fq) { var el = f.querySelector(fq); if (el) try { el.focus({ preventScroll: true }); if (sq && el.setSelectionRange) el.setSelectionRange(sq[0], sq[1]); } catch (e) { /* sem foco */ } }
      abaVista();
      travaRel();
      api.minis();
    }
    function abaVista() {   // v436: no celular a aba escolhida fica à vista
      var s0 = f && f.querySelector('.ncp-abas [aria-selected=true]'), b0 = s0 && s0.parentNode;
      if (b0 && b0.scrollWidth > b0.clientWidth) b0.scrollLeft = Math.max(0, s0.offsetLeft - b0.offsetLeft - 40);
    }
    function fcs(sel) { var el = f && f.querySelector(sel); if (el) try { el.focus({ preventScroll: true }); } catch (e) { /* sem foco */ } }
    function copiar() {
      var todas = api.abertas(), l = porContrato(itensAba(todas)), t = ['Não conformidades · ' + (st.aba === 'co' ? 'em correção' : 'abertas') + ' · ' + dataBr(hoje()), l.length + (l.length === 1 ? ' NC' : ' NC'), ''], ult = '';
      l.forEach(function (x) {
        if (x.cid !== ult) { if (ult) t.push(''); t.push(jn(x.ct, x.ctNome)); ult = x.cid; }
        t.push('- ' + x.pnome + ' (' + x.kmTxt + ') · ' + x.sshort + (x.pri ? ', prioridade' : '') + (x.ci ? ', correção informada' : '') + (x.oque ? ' · ' + x.oque : '') + (x.desde ? ' · aberta desde ' + dataBr(x.desde) : '') +
          (x.fotos.length ? ' · ' + x.fotos.length + (x.fotos.length === 1 ? ' foto' : ' fotos') : ''));
      });
      if (!l.length) { api.toast('Nada para copiar com estes filtros.', 4000); return; }
      api.copiar(t.join('\n')).then(function () { api.toast(l.length + (l.length === 1 ? ' NC copiada.' : ' NC copiadas.'), 4000); }, function () { api.toast('Não foi possível copiar neste aparelho.', 5000); });
    }
    var fechaJa = false;
    function clique(e) {
      if (e.target.closest && e.target.closest('[data-close]')) { fechaJa = true; return; }   // o × da página (a janela de fora fecha)
      var b = e.target.closest('[data-n]');
      if (!b || !f || !f.contains(b) || b.tagName === 'SELECT' || b.tagName === 'INPUT') return;
      var n = b.getAttribute('data-n');
      if (n === 'aba') { if (st.aba !== b.dataset.v) { st.aba = b.dataset.v; st.sel = ''; st.ver = ''; st.seg = ''; st.cN = CARTAS_PASSO; if (st.aba !== 'ab' && st.aba !== 'co' && st.aba !== 'cartas') carregaEv(); desenha('topo'); var ba = f.querySelector('[data-n="aba"][data-v="' + st.aba + '"]'); if (ba) ba.focus({ preventScroll: true }); } return; }
      if (n === 'sel') { var k = b.dataset.k; st.fotoI = null; if (ehCel()) { st.ver = k; desenha('topo'); var vt = f.querySelector('[data-n="volta"]'); if (vt) vt.focus({ preventScroll: true }); } else { st.sel = k; desenha(); var dt = f.querySelector('.ncp-det'); if (dt) dt.scrollTop = 0; } return; }
      if (n === 'volta') { var k0 = st.ver; st.ver = ''; desenha(); var it = f.querySelector('[data-n="sel"][data-k="' + cssEsc(k0) + '"]'); if (it) { it.focus({ preventScroll: true }); it.scrollIntoView({ block: 'center' }); } return; }
      if (n === 'seg') {
        st.seg = st.seg === b.dataset.pid ? '' : b.dataset.pid;
        var l = itensAba(api.abertas()).filter(function (x) { return x.pid === st.seg; });
        if (l.length && !ehCel()) st.sel = l[0].k;
        desenha();
        var g = st.seg && f.querySelector('.ncp-g[data-g="' + cssEsc(st.seg) + '"]');
        if (g) g.scrollIntoView({ block: 'start', behavior: 'smooth' }); else if (st.seg) api.toast('Nenhuma NC ' + (st.aba === 'co' ? 'em correção' : 'aberta') + ' neste segmento.', 3000);
        return;
      }
      if (n === 'ir') { var cid = b.dataset.cid, pid = b.dataset.pid; api.ir(cid, pid); return; }
      if (n === 'c-mais') { var i0 = st.cN; st.cN += CARTAS_PASSO; desenha(); var nv = f.querySelectorAll('.ncp-lista [data-n="sel"]')[i0]; if (nv) nv.focus({ preventScroll: true }); return; }
      if (n === 'aprovar') { api.aprovar(); return; }
      if (n === 'copiar') { copiar(); return; }
      if (n === 'ev-tenta') { ev.erro = null; carregaEv(true); desenha(); return; }
      if (n === 'foto' || n === 'foto-mini') {
        var x = detAtual; if (!x || !x.fotos.length) return;
        var i = +b.dataset.i || 0;
        if (n === 'foto-mini') { st.fotoI = { k: x.k, i: i }; desenha(); return; }
        st.foto = { ids: x.fotos.slice(), i: i, nome: jn(x.pnome, x.sshort || x.slabel), cid: x.cid }; desenha(); var fx = f.querySelector('[data-n="fv-x"]'); if (fx) fx.focus({ preventScroll: true });
        return;
      }
      if (n === 'fv-x') { fvFecha(); return; }
      if (n === 'fv-ant' || n === 'fv-prox') {
        if (!st.foto) return;
        st.foto.i = Math.max(0, Math.min(st.foto.ids.length - 1, st.foto.i + (n === 'fv-ant' ? -1 : 1)));
        var ponta = n === 'fv-ant' ? st.foto.i === 0 : st.foto.i === st.foto.ids.length - 1;   // (Neon) na ponta o botão some do foco: vai para o outro
        desenha(ponta ? (st.foto.ids.length > 1 ? '[data-n="' + (n === 'fv-ant' ? 'fv-prox' : 'fv-ant') + '"]' : '[data-n="fv-x"]') : '[data-n="' + n + '"]');
        return;
      }
      if (n === 'fv-gal') { var fo = st.foto; st.foto = null; api.galeria(fo.cid, fo.ids, fo.nome); return; }
      // v414: marcar NC e o relatório
      if (n === 'marca') {
        var km = b.dataset.k;
        if (st.marc[km]) delete st.marc[km];
        else if (!marcCid() || marcCid() === b.dataset.cid) st.marc[km] = b.dataset.cid;
        desenha('[data-n="marca"][data-k="' + cssEsc(km) + '"]');
        return;
      }
      if (n === 'marc-limpa') { st.marc = {}; st.rel = null; st.relGuardado = null; desenha('[data-n="aba"][aria-selected="true"]'); return; }
      if (n === 'rel-abre') { if (!marcadas().length) return; st.rel = relIni(); st.rel.passo = 1; st.foto = null; desenha('topo'); var bv = f.querySelector('[data-n="rel-volta"]'); if (bv) bv.focus({ preventScroll: true }); return; }
      if (!st.rel) return;
      var R = st.rel, kk = b.dataset.k;
      if (R.gerando && n !== 'rf-p') { if (n === 'rel-volta') respondeNao(); return; }
      if (n === 'rel-volta') { if (ehCel() && R.passo === 2) { R.passo = 1; desenha('topo'); fcs('[data-n="rf-passo"]'); } else { st.rel.passo = 1; st.relGuardado = st.rel; st.rel = null; desenha('topo'); fcs('[data-n="rel-abre"]'); } return; }
      if (n === 'rf-passo') { R.passo = 2; desenha('topo'); fcs('[data-n="rel-volta"]'); return; }
      if (n === 'rf-ft') {
        var l = R.sel[kk] || (R.sel[kk] = []), i2 = l.indexOf(b.dataset.id);
        if (i2 >= 0) l.splice(i2, 1); else l.push(b.dataset.id);
        desenha('[data-n="rf-ft"][data-k="' + cssEsc(kk) + '"][data-id="' + cssEsc(b.dataset.id) + '"]');
        return;
      }
      if (n === 'rf-todas') { R.todas[kk] = true; desenha('[data-n="rf-ft"][data-k="' + cssEsc(kk) + '"]:nth-child(12)'); return; }
      if (n === 'rf-tudo' || n === 'rf-nada') {
        var xx = marcadas().filter(function (y) { return y.k === kk; })[0];
        if (xx) R.sel[kk] = n === 'rf-nada' ? [] : (R.sel[kk] || []).concat(xx.fotos.filter(function (id) { return (R.sel[kk] || []).indexOf(id) < 0; }));
        desenha('[data-n="' + (n === 'rf-nada' ? 'rf-tudo' : 'rf-nada') + '"][data-k="' + cssEsc(kk) + '"]'); return;
      }
      if (n === 'rf-juntar') { R.juntar = b.dataset.v === '1'; desenha('[data-n="rf-juntar"][data-v="' + b.dataset.v + '"]'); return; }
      if (n === 'rf-pdf') { gerarPdf(); return; }
      if (n === 'rf-p') { var pq = R.pergunta; if (pq) { R.pergunta = null; pq.r(b.dataset.v === '1'); } return; }
    }
    function muda(e) {
      var t = e.target, n = t.getAttribute && t.getAttribute('data-n');
      if (!n) return;
      if (n === 'f-cid') { st.cid = t.value; st.serv = ''; st.seg = ''; st.sel = ''; }
      else if (n === 'c-cid') { st.cCid = t.value; st.cCat = ''; st.sel = ''; st.cN = CARTAS_PASSO; }
      else if (n === 'c-cat') { st.cCat = t.value; st.sel = ''; st.cN = CARTAS_PASSO; }
      else if (n === 'f-serv') { st.serv = t.value; st.sel = ''; }
      else if (n === 'f-traf') { st.traf = t.value; st.sel = ''; }
      else if (n === 'f-ab') { st.aberta = t.value; st.sel = ''; }
      else if (n === 'h-cid') st.hCid = t.value;
      else if (n === 'h-o') st.hO = t.value;
      else if (n === 'h-p') st.hP = t.value;
      else if (n === 'rf-resumo' && st.rel) { if (st.rel.gerando) { t.checked = !!st.rel.resumo; return; } st.rel.resumo = !!t.checked; }
      else if (n === 'rf-desc') return;   // a prévia já acompanha o que se digita (digita); refazer aqui tiraria o foco e o clique seguinte
      else return;
      desenha('[data-n="' + n + '"]');
    }
    var qT = null;
    function digita(e) {
      if (st.rel && e.target.matches && e.target.matches('input[data-n="rf-desc"]')) { if (st.rel.gerando) { e.target.value = st.rel.desc[e.target.dataset.k] || ''; return; } st.rel.desc[e.target.dataset.k] = e.target.value; clearTimeout(flT); flT = setTimeout(folhasRefaz, 300); return; }
      if (e.target.matches && e.target.matches('input[data-n="c-q"]')) { st.cQ = e.target.value; st.sel = ''; st.cN = CARTAS_PASSO; clearTimeout(qT); qT = setTimeout(function () { if (f && f.isConnected) desenha('input[data-n="c-q"]'); }, 220); return; }
      if (!e.target.matches || !e.target.matches('input[data-n="f-q"]')) return;
      st.q = e.target.value; st.sel = ''; clearTimeout(qT);
      qT = setTimeout(function () { if (f && f.isConnected) desenha('input[data-n="f-q"]'); }, 220);
    }
    function fvFecha() { st.foto = null; desenha('[data-n="foto"]'); }
    function tecla(e) {
      if (!st.foto) {
        // (Neon) as abas pelas setas, como uma lista de abas
        var ab = e.target.closest && e.target.closest('[role=tab]');
        if (ab && (e.key === 'ArrowLeft' || e.key === 'ArrowRight' || e.key === 'Home' || e.key === 'End')) {
          e.preventDefault();
          var AB = abas(), i = AB.map(function (a) { return a[0]; }).indexOf(ab.dataset.v), nI = e.key === 'Home' ? 0 : e.key === 'End' ? AB.length - 1 : (i + (e.key === 'ArrowLeft' ? -1 : 1) + AB.length) % AB.length;
          var bt0 = f.querySelector('[data-n="aba"][data-v="' + AB[nI][0] + '"]'); if (bt0) bt0.click();
        }
        return;
      }
      var fv = f.querySelector('.ncp-fv');
      // o visor cuida do Esc e do Tab dele (data-esc-proprio: a janela de fora deixa com ele)
      if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); fvFecha(); return; }
      if (e.key === 'Tab' && fv) {
        var lt = [].filter.call(fv.querySelectorAll('button:not([disabled])'), function (z) { return z.getClientRects().length; });
        if (!lt.length) return;
        var ix = lt.indexOf(document.activeElement);
        if (e.shiftKey && ix <= 0) { e.preventDefault(); lt[lt.length - 1].focus(); } else if (!e.shiftKey && (ix < 0 || ix === lt.length - 1)) { e.preventDefault(); lt[0].focus(); }
        return;
      }
      if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') { e.preventDefault(); var bt = f.querySelector('[data-n="' + (e.key === 'ArrowLeft' ? 'fv-ant' : 'fv-prox') + '"]'); if (bt && !bt.disabled) bt.click(); }
    }
    function mqSolta() { if (cel && mqF) { try { if (cel.removeEventListener) cel.removeEventListener('change', mqF); else cel.removeListener(mqF); } catch (e) { /* segue */ } } mqF = null; }

    function abrir(o) {
      o = o || {};
      if (!o.manter) st.cN = CARTAS_PASSO;
      if (o.cid != null) { st.cid = o.cid; st.cCid = o.cid; st.cCat = ''; st.cQ = ''; st.serv = ''; st.seg = ''; st.sel = ''; }
      if (o.aba) st.aba = o.aba;
      if (st.cid && !ctDe(st.cid)) st.cid = '';
      st.foto = null; if (!o.manter) st.ver = '';
      genN++; respondeNao();   // (Neon) uma geração que ainda corria para aqui
      if (st.rel) { st.relGuardado = st.rel; st.rel = null; st.relGuardado.gerando = ''; st.relGuardado.pergunta = null; }   // reabre na lista (as marcadas e as escolhas ficam)
      carregaEv();
      mqSolta();
      try { cel = window.matchMedia('(max-width:700px)'); mqF = function () { if (f && f.isConnected) { if (!ehCel()) st.ver = ''; desenha(); } }; if (cel.addEventListener) cel.addEventListener('change', mqF); else cel.addListener(mqF); } catch (e) { cel = null; }
      f = api.modal(html(), null, 'ncp-box');
      var m = f.parentNode;
      if (m) {
        // (Neon) por qualquer caminho que a página saia (×, Esc, Voltar, "Abrir no contrato", a coluna, outra janela por cima)
        m._aoFechar = function () {
          f = null; mqSolta(); clearTimeout(qT); clearTimeout(flT);
          genN++;   // (Neon) a geração em andamento para no próximo passo e não mexe na tela reaberta
          if (st.rel) { respondeNao(); st.rel.gerando = ''; }
          if (api.aoFechar) api.aoFechar();
        };
        m.podeFechar = function () {
          var x = fechaJa; fechaJa = false;
          if (respondeNao()) return x;   // (Neon) com a pergunta na barra, Esc e Voltar respondem "Não gerar"; o × responde e fecha
          if (st.rel && st.rel.gerando) { if (x) api.toast('Espere o PDF terminar.', 3000); return false; }   // o PDF está saindo: espera
          if (x) return true;   // o × fecha a página de uma vez (o Voltar e o Esc voltam um passo)
          if (st.foto) { fvFecha(); return false; }   // Esc e Voltar fecham primeiro a foto e depois a NC aberta no celular
          var vb;
          if (st.rel) { vb = f.querySelector('[data-n="rel-volta"]'); if (vb) vb.click(); else { st.rel = null; desenha('topo'); } return false; }
          if (ehCel() && st.ver) { vb = f.querySelector('[data-n="volta"]'); if (vb) vb.click(); else { st.ver = ''; desenha(); } return false; }
          return true;
        };
      }
      f.addEventListener('click', clique);
      f.addEventListener('change', muda);
      f.addEventListener('input', digita);
      f.addEventListener('keydown', tecla);
      abaVista();
      api.minis();
    }
    return {
      abrir: abrir,
      aberta: function () { return !!(f && f.isConnected); },
      gerando: function () { return !!(f && f.isConnected && st.rel && st.rel.gerando && !st.rel.pergunta); },
      refaz: function () { if (f && f.isConnected) desenha(); },
      fechou: function () { f = null; mqSolta(); clearTimeout(qT); clearTimeout(flT); genN++; respondeNao(); if (st.rel) st.rel.gerando = ''; },
      eventosVelhos: function () { ev.em = 0; if (f && f.isConnected) carregaEv(); }
    };
  };
})();
