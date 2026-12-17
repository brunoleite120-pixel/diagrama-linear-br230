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
 *   oque(cid, chave, sv), ctInfo(cid) -> {ct, nome, cor}, traf: {T, R, I, NV: {name, fill, ink}}, copiar(texto) -> Promise
 */
(function () {
  'use strict';

  var CSS = [
    '.modal-box.ncp-box{max-width:1280px;height:calc(100% - 24px);max-height:none;padding:0;gap:0;overflow:hidden;display:flex;flex-direction:column;background:var(--ground)}',
    '@media (min-width:701px){.modal:has(.ncp-box){left:var(--col-w);padding:0;background:rgba(23,32,28,.18)}.modal-box.ncp-box{max-width:none;height:100%;border-radius:0;box-shadow:none}}',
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
    '}'
  ].join('\n');

  var DIAS_TRAF = 8;
  var ABAS = [['ab', 'Abertas'], ['co', 'Em correção'], ['corr', 'Corrigidas'], ['traf', 'Trafegabilidade'], ['hist', 'Histórico']];
  var COR_EV = { abriu: '#D93025', em_correcao: '#1D4F91', reabriu: '#D93025', corrigida: '#1E9E55', saiu: '#8A938E', mudou: '#5C6661' };

  window.NcPagina = function (api) {
    var esc = api.esc, f = null, cel = null, mqF = null;
    var st = { aba: 'ab', cid: '', serv: '', traf: '', aberta: '', q: '', sel: '', ver: '', seg: '', hCid: '', hO: '', hP: '7', foto: null };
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
      if (st.q) {
        var t = [x.ct, x.ctNome, x.pnome, x.kmTxt, x.slabel, x.sshort, x.oque].join(' ').toLowerCase();
        if (st.q.toLowerCase().split(/\s+/).some(function (w) { return w && t.indexOf(w) < 0; })) return false;
      }
      return true;
    }
    function itensAba(todas) { return todas.filter(function (x) { return (st.aba === 'co' ? x.st === 'EX' : x.st === 'DN') && passa(x); }); }
    // as NC corrigidas: os eventos "corrigida" do registro, a mais recente primeiro (com o que a NC tinha antes de fechar)
    function corrigidas() {
      var l0 = evs();
      return l0.filter(function (e) { return e.tipo === 'nc' && e.acao === 'corrigida' && !desfeita(e, l0); }).map(function (e) {
        var a = e.antes || {}, c = ctDe(e.cid), sg = c && c.segs.filter(function (p) { return p.pid === e.pid; })[0];
        return { k: 'e' + e.id, e: e, cid: e.cid, ct: ctRot(e.cid), ctNome: (api.ctInfo(e.cid) || {}).nome || '', pid: e.pid, pnome: e.nome || '', skey: e.campo, slabel: api.servNome(e.cid, e.campo),
          oque: api.oque(e.cid, e.campo, a), fotos: Array.isArray(a.fotos) ? a.fotos : [], desde: /^\d{4}-\d{2}-\d{2}$/.test(a.desde || '') ? a.desde : '', em: e.em, pri: !!a.pri, ci: !!a.ci, kmTxt: sg ? sg.kmTxt : '', conserva: !!(c && c.conserva) };
      }).filter(function (x) { return (!st.cid || x.cid === st.cid) && (!st.serv || x.skey === st.serv) && (!st.q || [x.ct, x.pnome, x.slabel, x.oque].join(' ').toLowerCase().indexOf(st.q.toLowerCase()) >= 0); });
    }
    // (Neon, migração 42) "Corrigida" desfeita logo depois pelo Desfazer: a mesma NC (o mesmo nid) volta aberta; não conta como corrigida
    function desfeita(e, l) {
      var nid = e.antes && e.antes.nid;
      return !!nid && l.some(function (x) { return x.cid === e.cid && x.pid === e.pid && x.campo === e.campo && x.acao === 'abriu' && (x.em > e.em || (x.em === e.em && x.id > e.id)) && x.depois && x.depois.nid === nid; });
    }
    function evsDaNc(cid, pid, campo) { return evs().filter(function (e) { return e.cid === cid && e.pid === pid && e.campo === campo; }); }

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
    function mudou(a, d) {
      var m = [], fa = (a.fotos || []).length, fd = (d.fotos || []).length;
      if (a.q !== d.q) m.push('quantidade');
      if (String(a.n || '').trim() !== String(d.n || '').trim()) m.push('nota');
      if (JSON.stringify(a.itens || null) !== JSON.stringify(d.itens || null) || JSON.stringify(a.elem || null) !== JSON.stringify(d.elem || null)) m.push('itens');
      if (fa !== fd) m.push(fd > fa ? 'fotos (+' + (fd - fa) + ')' : 'fotos (−' + (fa - fd) + ')');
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
    function html() {
      var todas = api.abertas(), ab = todas.filter(function (x) { return x.st === 'DN'; }).length, co = todas.length - ab;
      var nCorr = ev.lista ? evs().filter(function (e) { return e.tipo === 'nc' && e.acao === 'corrigida' && !desfeita(e, evs()); }).length : null;
      var nTraf = 0; cts().forEach(function (c) { if (c.conserva) c.segs.forEach(function (p) { if (p.traf !== 'NV') nTraf++; }); });
      var cont = { ab: ab, co: co, corr: nCorr, traf: nTraf, hist: null };
      var det = ehCel() && st.ver;
      if (det) { detAtual = itemPor(st.ver); if (!detAtual) { st.ver = ''; det = ''; } }
      var sub = det ? '' : todas.length ? (ehCel() ? '' : todas.length + (todas.length === 1 ? ' não conformidade' : ' não conformidades') + ' · ') + ab + (ab === 1 ? ' aberta' : ' abertas') + ' · ' + co + ' em correção · só as aprovadas' : 'Nenhuma aberta ou em correção · só as aprovadas';
      var h = '<div class="ncp-top"><span class="ncp-cor" aria-hidden="true"></span>' +
        (det ? '<button type="button" class="ncp-volta" data-n="volta">‹ Voltar</button>' : '') +
        '<div class="ncp-tt"><h2 id="modalTitle">' + (det ? esc(detTitulo()) : 'Não conformidades') + '</h2>' + (sub ? '<small>' + esc(sub) + '</small>' : det ? '<small>' + esc(detSub()) + '</small>' : '') + '</div>' +
        (!det && (st.aba === 'ab' || st.aba === 'co') ? '<button type="button" class="btn ncp-copiar" data-n="copiar">Copiar lista</button>' : '') +
        '<button type="button" class="ncp-x" data-close aria-label="Fechar">×</button></div>';
      if (!det) h += '<div class="ncp-abas" role="tablist" aria-label="Não conformidades">' + ABAS.map(function (a) {
        var n = cont[a[0]];
        return '<button type="button" role="tab" data-n="aba" data-v="' + a[0] + '" aria-selected="' + (st.aba === a[0]) + '">' + a[1] + (n != null ? '<small>' + n + '</small>' : '') + '</button>';
      }).join('') + '</div>';
      if (st.aba === 'traf') h += '<div class="ncp-main rola">' + trafHtml() + '</div>';
      else if (st.aba === 'hist') h += '<div class="ncp-main rola">' + histHtml() + '</div>';
      else h += '<div class="ncp-main">' + listaHtml(todas) + '</div>';
      if (st.foto) h += fvHtml();
      return h;
    }
    function filtros(lista, comTraf) {
      var ctsL = cts().filter(function (c) { return c.temAcomp; }), servs = [], vistos = {};
      lista.forEach(function (x) { if (!vistos[x.skey] && (!st.cid || x.cid === st.cid)) { vistos[x.skey] = 1; servs.push([x.skey, x.slabel]); } });
      servs.sort(function (a, b) { return a[1].localeCompare(b[1], 'pt-BR'); });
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
      var corr = st.aba === 'corr', l = corr ? corrigidas() : itensAba(todas);
      if (st.sel && !l.some(function (x) { return x.k === st.sel; })) st.sel = '';
      if (!st.sel && l.length && !ehCel()) st.sel = l[0].k;
      if (ehCel() && st.ver) { var xv = l.filter(function (x) { return x.k === st.ver; })[0]; if (xv) return detHtml(xv, corr); st.ver = ''; }
      var h = filtros(corr ? corrigidas().concat([]) : todas, !corr) + (corr ? '' : pendHtml()) + (corr ? '' : reguaHtml(todas));
      var li = '';
      if (corr && !ev.lista) li = ev.erro ? '<div class="ncp-vazio">O registro das corrigidas não carregou agora.<br><button type="button" class="btn small" data-n="ev-tenta">Tentar de novo</button></div>' : '<div class="ncp-vazio">Carregando…</div>';
      else if (!l.length) li = '<div class="ncp-vazio">' + (corr ? 'Nenhuma NC corrigida desde que o registro começou (17/12/2026; antes, só as aprovadas pelo site).' : st.aba === 'co' ? 'Nenhuma NC em correção' + (st.cid || st.serv || st.traf || st.aberta || st.q ? ' com estes filtros.' : '.') : 'Nenhuma NC aberta' + (st.cid || st.serv || st.traf || st.aberta || st.q ? ' com estes filtros.' : '.')) + '</div>';
      else {
        var ultCt = '', ultP = '', multiCt = !st.cid;
        l.forEach(function (x) {
          if (multiCt && x.cid !== ultCt) { var ci = api.ctInfo(x.cid) || {}; li += '<div class="ncp-ct"><i style="background:' + esc(ci.cor || '#59615D') + '"></i><b>' + esc(x.ct) + '</b><small>' + esc(x.ctNome) + '</small></div>'; ultCt = x.cid; ultP = ''; }
          if (corr) {
            var q = quando(x.em);
            li += item(x, '<span class="ncp-chip-ok">Corrigida</span>', '<small>' + esc(dataBr(q.dia)) + '</small>', x.pnome);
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
      return '<button type="button" class="ncp-it" role="listitem" data-n="sel" data-k="' + esc(x.k) + '" aria-current="' + (!ehCel() && st.sel === x.k) + '"><span class="ncp-it-c"><span class="ncp-it-h"><b>' + esc((local ? local + ' · ' : '') + x.slabel) + '</b>' + chips + dir + '</span>' +
        (x.oque ? '<span class="ncp-it-o">' + esc(x.oque) + '</span>' : '') + fts(x.fotos, ehCel() ? 3 : 5) + '</span>' + (ehCel() ? '<span class="ncp-seta" aria-hidden="true">›</span>' : '') + '</button>';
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
      var ab = evsDaNc(x.cid, x.pid, x.skey).filter(function (e) { return e.acao === 'abriu'; })[0];
      dl.push(['Aberta', x.desde ? dataBr(x.desde) + ' · ' + haDias(diasDesde(x.desde)) + (ab && ab.por ? ' · ' + ab.por : '') : 'antes de 24/11/2026 (sem data)']);
      if (corr) dl.push(['Corrigida', dataBr(quando(x.em).dia) + (x.e.por ? ' · ' + x.e.por : '') + (x.e.aprov ? ' (aprovou: ' + x.e.aprov + ')' : '')]);
      h += '<dl class="ncp-dl">' + dl.map(function (d) { return '<dt>' + esc(d[0]) + '</dt><dd>' + (d[2] ? d[1] : esc(d[1])) + '</dd>'; }).join('') + '</dl>';
      h += '<h4 class="ncp-h4">Histórico</h4>' + histNc(x.cid, x.pid, x.skey, 'Nenhuma mudança registrada ainda. O registro começou em 17/12/2026; antes, só o que passou por aprovação.');
      if (ehCel()) h += '<button type="button" class="btn primary" style="min-height:48px;justify-content:center" data-n="ir" data-cid="' + esc(x.cid) + '" data-pid="' + esc(x.pid) + '">Abrir no contrato ›</button>';
      return h;
    }
    // trafegabilidade: os segmentos com a situação informada (ou com mudança registrada), um quadrado por dia
    function trafHtml() {
      var dias = [], d0 = new Date(); d0.setHours(12, 0, 0, 0);
      for (var i = DIAS_TRAF - 1; i >= 0; i--) { var d = new Date(d0); d.setDate(d0.getDate() - i); dias.push(diaLocal(d)); }
      var ctsL = cts().filter(function (c) { return c.conserva && c.temAcomp && (!st.cid || c.cid === st.cid); }), linhas = [];
      ctsL.forEach(function (c) {
        c.segs.forEach(function (p) {
          var es = evs().filter(function (e) { return e.tipo === 'trafeg' && e.cid === c.cid && e.pid === p.pid; }).slice().sort(function (a, b) { return a.em < b.em ? -1 : a.em > b.em ? 1 : a.id - b.id; });
          if (p.traf === 'NV' && !es.length) return;
          var cel_ = dias.map(function (dia, j) {
            if (j === dias.length - 1) return p.traf;
            var u = null; es.forEach(function (e) { if (quando(e.em).dia <= dia) u = e; });
            if (u) return (u.depois && u.depois.st) || 'NV';
            return es.length ? ((es[0].antes && es[0].antes.st) || 'NV') : null;
          });
          linhas.push({ c: c, p: p, d: cel_ });
        });
      });
      var h = '<div class="ncp-fil">' + (cts().filter(function (c) { return c.conserva && c.temAcomp; }).length > 1 ? sel('f-cid', 'Contrato', st.cid, [['', 'Todos']].concat(cts().filter(function (c) { return c.conserva && c.temAcomp; }).map(function (c) { return [c.cid, jn(c.ct, c.nome)]; }))) : '') + '</div>';
      if (!linhas.length) return h + '<div class="ncp-cx"><div class="ncp-vazio">Nenhum segmento com a trafegabilidade informada' + (st.cid ? ' neste contrato.' : '.') + '</div></div>';
      var nome = function (k) { return (api.traf[k] || api.traf.NV).name; };
      h += '<div class="ncp-cx" style="overflow-x:auto"><table class="ncp-tg"><thead><tr><th scope="col">Segmento</th>' + dias.map(function (dia, j) { return '<th scope="col">' + (j === dias.length - 1 ? 'Hoje' : esc(dataBr(dia).slice(0, 5))) + '</th>'; }).join('') +
        '<th scope="col">Agora</th><th scope="col" class="nt">Nota</th><th scope="col"><span class="sr-only">Abrir</span></th></tr></thead><tbody>' +
        linhas.map(function (r) {
          return '<tr><td><b>' + esc(jn(r.c.ct, r.p.nome)) + '</b><small>' + esc(r.p.kmTxt) + '</small></td>' + r.d.map(function (k, j) {
            var t = k && api.traf[k], tt = esc(dataBr(dias[j]).slice(0, 5)) + ': ' + (k ? esc(nome(k)) : 'sem registro');
            return '<td class="d"><span' + (k ? ' style="background:' + (k === 'NV' ? '#EEF1F4' : t.fill) + '"' : ' class="nr"') + ' title="' + tt + '" aria-label="' + tt + '"></span></td>';
          }).join('') + '<td>' + trafChip(r.p.traf, r.p.trafN) + '</td><td class="nt">' + esc(r.p.trafN || '') + '</td><td class="ab"><button type="button" class="btn small ghost" data-n="ir" data-cid="' + esc(r.c.cid) + '" data-pid="' + esc(r.p.pid) + '">Abrir ›</button></td></tr>';
        }).join('') + '</tbody></table>' +
        '<div class="ncp-legd">' + ['T', 'R', 'I', 'NV'].map(function (k) { return '<span><i style="background:' + (k === 'NV' ? '#EEF1F4' : api.traf[k].fill) + '"></i>' + esc(nome(k)) + '</span>'; }).join('') +
        '<span><i style="background:repeating-linear-gradient(45deg,#EEF1F4 0 5px,#E2E6EB 5px 10px)"></i>sem registro</span></div></div>' +
        '<p class="ncp-nota">Um quadrado por dia, com a situação no fim do dia. O registro começou em 17/12/2026: antes disso só aparecem as mudanças que passaram por aprovação; os dias sem nada registrado ficam riscados.' + (ev.lista ? '' : ev.erro ? ' O registro não carregou agora.' : ' Carregando o registro…') + '</p>';
      return h;
    }
    function histHtml() {
      var l = evs(), cids = [], vistos = {};
      l.forEach(function (e) { if (!vistos[e.cid]) { vistos[e.cid] = 1; cids.push(e.cid); } });
      var h = '<div class="ncp-fil">' + (cids.length > 1 ? sel('h-cid', 'Contrato', st.hCid, [['', 'Todos']].concat(cids.map(function (c) { var i = api.ctInfo(c); return [c, i ? jn(i.ct, i.nome) : c]; }))) : '') +
        sel('h-o', 'O que', st.hO, [['', 'Tudo'], ['nc', 'Não conformidades'], ['trafeg', 'Trafegabilidade']]) +
        sel('h-p', 'Período', st.hP, [['7', 'Últimos 7 dias'], ['30', 'Últimos 30 dias'], ['', 'Tudo']]) + '</div>';
      if (!ev.lista) return h + '<div class="ncp-cx"><div class="ncp-vazio">' + (ev.erro ? 'O histórico não carregou agora.<br><button type="button" class="btn small" data-n="ev-tenta">Tentar de novo</button>' : 'Carregando o histórico…') + '</div></div>';
      var lim = st.hP ? diaLocal(new Date(Date.now() - (+st.hP - 1) * 864e5)) : '';
      var fl = l.filter(function (e) { return (!st.hCid || e.cid === st.hCid) && (!st.hO || e.tipo === st.hO) && (!lim || quando(e.em).dia >= lim); });
      if (!fl.length) return h + '<div class="ncp-cx"><div class="ncp-vazio">Nada registrado' + (st.hP ? ' no período.' : '.') + '</div></div>';
      var dia = '', corpo = '';
      fl.slice(0, 600).forEach(function (e) {
        var q = quando(e.em);
        if (q.dia !== dia) { corpo += (dia ? '</ul>' : '') + '<div class="ncp-dia">' + esc(dataBr(q.dia)) + '</div><ul class="ncp-ev">'; dia = q.dia; }
        corpo += evLi(e, true);
      });
      return h + '<div class="ncp-cx">' + corpo + '</ul></div>' + (fl.length > 600 ? '<p class="ncp-nota">Mostrando as 600 mudanças mais recentes. Escolha um contrato ou um período menor para ver as outras.</p>' : '') +
        '<p class="ncp-nota">O registro começou em 17/12/2026 e é gravado pelo próprio banco a cada mudança de NC ou de trafegabilidade. Antes disso, só aparece o que passou por aprovação.</p>';
    }
    function fvHtml() {
      var fo = st.foto, id = fo.ids[fo.i];
      return '<div class="ncp-fv" role="dialog" aria-label="Foto ' + (fo.i + 1) + ' de ' + fo.ids.length + '"><div class="ncp-fv-h"><b>' + esc(fo.nome) + ' · ' + (fo.i + 1) + ' de ' + fo.ids.length + '</b><button type="button" class="ncp-x" data-n="fv-x" aria-label="Fechar a foto">×</button></div>' +
        '<div class="ncp-fv-c"><button type="button" data-n="fv-ant" aria-label="Foto anterior"' + (fo.i ? '' : ' disabled') + '>‹</button>' + ft(id) + '<button type="button" data-n="fv-prox" aria-label="Próxima foto"' + (fo.i < fo.ids.length - 1 ? '' : ' disabled') + '>›</button></div>' +
        '<div class="ncp-fv-p"><span>Miniatura. A foto inteira abre na galeria.</span><button type="button" class="btn small" data-n="fv-gal">Abrir na galeria</button></div></div>';
    }

    // ---------------- desenho e ações
    function desenha(foco) {
      if (!f) return;
      var ls = f.querySelector('.ncp-lista'), dt = f.querySelector('.ncp-det'), mn = f.querySelector('.ncp-main');
      var y = { l: ls ? ls.scrollTop : 0, d: dt ? dt.scrollTop : 0, m: mn ? mn.scrollTop : 0 };
      var ae = document.activeElement, fq = foco || (ae && f.contains(ae) && ae.getAttribute('data-n') ? '[data-n="' + ae.getAttribute('data-n') + '"]' + (ae.dataset.v ? '[data-v="' + ae.dataset.v + '"]' : '') + (ae.dataset.k ? '[data-k="' + ae.dataset.k + '"]' : '') : '');
      var sq = ae && ae.matches && ae.matches('input[data-n="f-q"]') ? [ae.selectionStart, ae.selectionEnd] : null;
      f.innerHTML = html();
      ls = f.querySelector('.ncp-lista'); dt = f.querySelector('.ncp-det'); mn = f.querySelector('.ncp-main');
      if (foco !== 'topo') { if (ls) ls.scrollTop = y.l; if (dt && !foco) dt.scrollTop = y.d; if (mn) mn.scrollTop = y.m; }
      if (fq) { var el = f.querySelector(fq); if (el) try { el.focus({ preventScroll: true }); if (sq && el.setSelectionRange) el.setSelectionRange(sq[0], sq[1]); } catch (e) { /* sem foco */ } }
      api.minis();
    }
    function itemPor(k) {
      var todas = api.abertas();
      return todas.filter(function (x) { return x.k === k; })[0] || corrigidas().filter(function (x) { return x.k === k; })[0] || null;
    }
    function copiar() {
      var todas = api.abertas(), l = itensAba(todas), t = ['Não conformidades · ' + (st.aba === 'co' ? 'em correção' : 'abertas') + ' · ' + dataBr(hoje()), l.length + (l.length === 1 ? ' NC' : ' NC'), ''], ult = '';
      l.forEach(function (x) {
        if (x.cid !== ult) { if (ult) t.push(''); t.push(jn(x.ct, x.ctNome)); ult = x.cid; }
        t.push('- ' + x.pnome + ' (' + x.kmTxt + ') · ' + x.sshort + (x.pri ? ', prioridade' : '') + (x.ci ? ', correção informada' : '') + (x.oque ? ' · ' + x.oque : '') + (x.desde ? ' · aberta desde ' + dataBr(x.desde) : '') +
          (x.fotos.length ? ' · ' + x.fotos.length + (x.fotos.length === 1 ? ' foto' : ' fotos') : ''));
      });
      if (!l.length) { api.toast('Nada para copiar com estes filtros.', 4000); return; }
      api.copiar(t.join('\n')).then(function () { api.toast(l.length + (l.length === 1 ? ' NC copiada.' : ' NC copiadas.'), 4000); }, function () { api.toast('Não foi possível copiar neste aparelho.', 5000); });
    }
    function clique(e) {
      var b = e.target.closest('[data-n]');
      if (!b || !f || !f.contains(b) || b.tagName === 'SELECT' || b.tagName === 'INPUT') return;
      var n = b.getAttribute('data-n');
      if (n === 'aba') { if (st.aba !== b.dataset.v) { st.aba = b.dataset.v; st.sel = ''; st.ver = ''; st.seg = ''; if (st.aba !== 'ab' && st.aba !== 'co') carregaEv(); desenha('topo'); var ba = f.querySelector('[data-n="aba"][data-v="' + st.aba + '"]'); if (ba) ba.focus({ preventScroll: true }); } return; }
      if (n === 'sel') { var k = b.dataset.k; st.fotoI = null; if (ehCel()) { st.ver = k; desenha('topo'); var vt = f.querySelector('[data-n="volta"]'); if (vt) vt.focus({ preventScroll: true }); } else { st.sel = k; desenha(); var dt = f.querySelector('.ncp-det'); if (dt) dt.scrollTop = 0; } return; }
      if (n === 'volta') { var k0 = st.ver; st.ver = ''; desenha(); var it = f.querySelector('[data-n="sel"][data-k="' + k0 + '"]'); if (it) { it.focus({ preventScroll: true }); it.scrollIntoView({ block: 'center' }); } return; }
      if (n === 'seg') {
        st.seg = st.seg === b.dataset.pid ? '' : b.dataset.pid;
        var l = itensAba(api.abertas()).filter(function (x) { return x.pid === st.seg; });
        if (l.length && !ehCel()) st.sel = l[0].k;
        desenha();
        var g = st.seg && f.querySelector('.ncp-g[data-g="' + st.seg + '"]');
        if (g) g.scrollIntoView({ block: 'start', behavior: 'smooth' }); else if (st.seg) api.toast('Nenhuma NC ' + (st.aba === 'co' ? 'em correção' : 'aberta') + ' neste segmento.', 3000);
        return;
      }
      if (n === 'ir') { var cid = b.dataset.cid, pid = b.dataset.pid; api.ir(cid, pid); return; }
      if (n === 'aprovar') { api.aprovar(); return; }
      if (n === 'copiar') { copiar(); return; }
      if (n === 'ev-tenta') { ev.erro = null; carregaEv(true); desenha(); return; }
      if (n === 'foto' || n === 'foto-mini') {
        var x = detAtual; if (!x || !x.fotos.length) return;
        var i = +b.dataset.i || 0;
        if (n === 'foto-mini') { st.fotoI = { k: x.k, i: i }; desenha(); return; }
        st.foto = { ids: x.fotos.slice(), i: i, nome: x.pnome + ' · ' + x.sshort, cid: x.cid }; desenha(); var fx = f.querySelector('[data-n="fv-x"]'); if (fx) fx.focus({ preventScroll: true });
        return;
      }
      if (n === 'fv-x') { st.foto = null; desenha(); return; }
      if (n === 'fv-ant' || n === 'fv-prox') { if (st.foto) { st.foto.i = Math.max(0, Math.min(st.foto.ids.length - 1, st.foto.i + (n === 'fv-ant' ? -1 : 1))); desenha('[data-n="' + n + '"]'); } return; }
      if (n === 'fv-gal') { var fo = st.foto; st.foto = null; api.galeria(fo.cid, fo.ids, fo.nome); return; }
    }
    function muda(e) {
      var t = e.target, n = t.getAttribute && t.getAttribute('data-n');
      if (!n) return;
      if (n === 'f-cid') { st.cid = t.value; st.serv = ''; st.seg = ''; st.sel = ''; }
      else if (n === 'f-serv') { st.serv = t.value; st.sel = ''; }
      else if (n === 'f-traf') { st.traf = t.value; st.sel = ''; }
      else if (n === 'f-ab') { st.aberta = t.value; st.sel = ''; }
      else if (n === 'h-cid') st.hCid = t.value;
      else if (n === 'h-o') st.hO = t.value;
      else if (n === 'h-p') st.hP = t.value;
      else return;
      desenha('[data-n="' + n + '"]');
    }
    var qT = null;
    function digita(e) {
      if (!e.target.matches || !e.target.matches('input[data-n="f-q"]')) return;
      var v = e.target.value; clearTimeout(qT);
      qT = setTimeout(function () { if (!f) return; st.q = v.trim(); st.sel = ''; desenha('input[data-n="f-q"]'); }, 220);
    }
    function tecla(e) {
      if (!st.foto) return;
      if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') { e.preventDefault(); var bt = f.querySelector('[data-n="' + (e.key === 'ArrowLeft' ? 'fv-ant' : 'fv-prox') + '"]'); if (bt && !bt.disabled) bt.click(); }
    }
    function mqSolta() { if (cel && mqF) { try { if (cel.removeEventListener) cel.removeEventListener('change', mqF); else cel.removeListener(mqF); } catch (e) { /* segue */ } } mqF = null; }

    function abrir(o) {
      o = o || {};
      if (o.cid != null) { st.cid = o.cid; st.serv = ''; st.seg = ''; st.sel = ''; }
      if (o.aba) st.aba = o.aba;
      if (st.cid && !ctDe(st.cid)) st.cid = '';
      st.foto = null; if (!o.manter) st.ver = '';
      carregaEv();
      mqSolta();
      try { cel = window.matchMedia('(max-width:700px)'); mqF = function () { if (f) { if (!ehCel()) st.ver = ''; desenha(); } }; if (cel.addEventListener) cel.addEventListener('change', mqF); else cel.addListener(mqF); } catch (e) { cel = null; }
      f = api.modal(html(), null, 'ncp-box', function () { f = null; mqSolta(); if (api.aoFechar) api.aoFechar(); });
      var m = f.parentNode;
      if (m) m.podeFechar = function () {
        if (st.foto) { st.foto = null; desenha(); return false; }   // Esc e Voltar fecham primeiro a foto e depois a NC aberta no celular
        if (ehCel() && st.ver) { f.querySelector('[data-n="volta"]').click(); return false; }
        return true;
      };
      f.addEventListener('click', clique);
      f.addEventListener('change', muda);
      f.addEventListener('input', digita);
      f.addEventListener('keydown', tecla);
      api.minis();
    }
    return {
      abrir: abrir,
      aberta: function () { return !!(f && f.isConnected); },
      refaz: function () { if (f && f.isConnected) desenha(); },
      fechou: function () { f = null; mqSolta(); },
      eventosVelhos: function () { ev.em = 0; if (f && f.isConnected) carregaEv(); }
    };
  };
})();
