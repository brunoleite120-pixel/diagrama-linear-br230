/*
 * Atualização do app (iPhone e Android) pelo servidor, sem compilar de novo: o app confere no site se há uma versão mais
 * nova do conteúdo (as páginas e os scripts), baixa em segundo plano e troca sem avisar (v453, pedido do usuário):
 *   1. quando o app é aberto de novo, antes de ele começar, por baixo da tela de abertura (index.html, #cobreApp);
 *   2. quando ele volta à tela depois de 30 min ou mais fora dela, se não há nada a perder (Unifilar.livre).
 * Nunca troca no meio do uso (no Android, abrir a câmera põe o app em segundo plano; trocar ali perderia a foto).
 * Quem quiser trocar já tem "Atualizar agora" no fim do Menu. O aviso na tela ficou só para emergência: <site>/app-aviso.json
 * { minimo, texto }: quem roda um pacote de ordem menor que o mínimo vê o texto, com "Atualizar agora".
 * Só age no app nativo com o plugin @capgo/capacitor-updater (modo manual, sem a nuvem deles, sem estatísticas: veja
 * capacitor.config.json). No navegador não faz nada: o site já se atualiza sozinho.
 *
 *   <site>/app/versao.json (oficial) e <site>/previa/app/versao.json (prévia), montados pelo pages.yml. O <site> é o
 *   Cloudflare Pages (via-230.pages.dev); se ele não responder, o GitHub Pages (os dois recebem o mesmo pacote):
 *     { ambiente, versao (commit curto), ordem (data do commit, em segundos), arquivo, sha256, tamanho, texto }
 *   Só troca por uma versão do MESMO ambiente e MAIS NOVA (ordem maior) que a que está rodando (AMBIENTE.pacote e
 *   AMBIENTE.ordem, gravados por ferramentas/montar-app.sh). O plugin confere o SHA-256 do arquivo baixado.
 *   Se a versão nova não abrir direito (app.js não chega ao fim em 15 s), o plugin volta para a anterior e esta versão
 *   não é baixada de novo. As fotos e dados guardados no aparelho continuam (o endereço interno do app não muda).
 */
(function () {
  'use strict';
  var C = window.Capacitor, A = window.AMBIENTE || {};
  var U = C && C.isNativePlatform && C.isNativePlatform() && C.Plugins && C.Plugins.CapacitorUpdater;
  if (!U || !A.ordem) return;

  var SUB = (A.previa ? 'previa/' : '') + 'app/';
  var BASES = ['https://via-230.pages.dev/' + SUB, 'https://brunoleite120-pixel.github.io/diagrama-linear-br230/' + SUB];
  var BASE = BASES[0];
  var K_PRONTA = 'diagrama-linear.app-pronta';   // { id, versao, ordem, texto }: baixada, esperando o app abrir de novo
  var K_TENTOU = 'diagrama-linear.app-tentou';   // versão que acabou de ser posta: se não for a que está rodando, falhou
  var K_FALHOU = 'diagrama-linear.app-falhou';   // versão que não abriu: não baixa de novo
  var INTERVALO = 30 * 60000, FORA = 30 * 60000, saiu = 0, ultima = 0, baixando = false;

  function ler(k) { try { return JSON.parse(localStorage.getItem(k) || 'null'); } catch (e) { return null; } }
  function gravar(k, v) { try { if (v == null) localStorage.removeItem(k); else localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* segue */ } }

  // K_FALHOU guarda { versao, n } (antes, só o texto da versão). A versão só deixa de ser baixada depois de não abrir 2 vezes:
  // quem fecha o app logo depois de atualizar também cai aqui, e uma vez só não pode prender a pessoa na versão anterior
  function falhou() { var f = ler(K_FALHOU); return typeof f === 'string' ? { versao: f, n: 2 } : f && f.versao ? f : null; }
  function contaFalha(versao) { var f = falhou(); gravar(K_FALHOU, { versao: versao, n: f && f.versao === versao ? (f.n || 1) + 1 : 1 }); }
  function pulada(versao) { var f = falhou(); return !!f && f.versao === versao && f.n >= 2; }

  // a última troca deu certo? (o plugin volta para a anterior quando a nova não abre). Rodando a versão posta, a marca fica
  // até ela confirmar que abriu (pronto): apagada já aqui, a versão que travasse depois voltava para a anterior sem deixar
  // sinal, e a anterior baixava e punha a mesma de novo, a cada abertura
  var t = ler(K_TENTOU);
  if (t && t.versao !== A.pacote) { contaFalha(t.versao); gravar(K_TENTOU, null); }

  // ---------------------------------------------------------------- aviso na tela
  function aviso(html, botao, acao) {
    var el = document.getElementById('avisoApp');
    if (!el) {
      el = document.createElement('div');
      el.id = 'avisoApp';
      el.setAttribute('role', 'status');
      el.style.cssText = 'position:fixed;left:12px;right:12px;bottom:calc(12px + env(safe-area-inset-bottom, 0px));z-index:3000;' +
        'display:flex;gap:10px;align-items:center;padding:10px 12px;border-radius:10px;background:#1D4F91;color:#fff;' +
        'font-size:14px;line-height:1.3;box-shadow:0 6px 24px rgba(0,0,0,.25)';
      document.body.appendChild(el);
    }
    el.innerHTML = '<span style="flex:1;min-width:0">' + html + '</span>' +
      (botao ? '<button type="button" data-a="ok" style="border:0;border-radius:8px;background:#fff;color:#1D4F91;font-weight:700;padding:8px 12px;font-size:14px">' + botao + '</button>' : '') +
      '<button type="button" data-a="x" aria-label="Fechar" style="border:0;background:none;color:#fff;font-size:20px;padding:4px 6px">×</button>';
    el.onclick = function (e) {
      var b = e.target.closest('button');
      if (!b) return;
      if (b.getAttribute('data-a') === 'ok' && acao) acao();
      else el.remove();
    };
  }
  // a tela de abertura (a mesma do index.html, com o ícone do app): sem texto, para a troca não parecer uma parada
  function cobrir() {
    var el = document.getElementById('cobreApp');
    if (el) return;
    el = document.createElement('div');
    el.id = 'cobreApp';
    el.setAttribute('role', 'status'); el.setAttribute('aria-label', 'Abrindo o VIA-230');
    el.style.cssText = 'position:fixed;inset:0;z-index:2147482000;display:flex;align-items:center;justify-content:center;background:#1D4F91';
    el.innerHTML = '<img src="icons/icon-192.png" alt="" width="144" height="144">';
    document.body.appendChild(el);
  }
  function descobrir() { var el = document.getElementById('cobreApp'); if (el) el.remove(); }

  // ---------------------------------------------------------------- trocar
  function pacotes() { return U.list().then(function (r) { return (r && r.bundles) || []; }, function () { return []; }); }
  // vale (opcional): ainda pode? Conferido depois da resposta do plugin, que pode demorar; se não, a versão fica pronta para a próxima abertura
  function trocar(p, vale) {
    return pacotes().then(function (bs) {
      if (vale && !vale()) return false;
      var b = bs.filter(function (x) { return x.id === p.id; })[0];
      if (!b || /error|delet/.test(b.status)) {   // sumiu ou falhou: esquece; a próxima conferência baixa de novo se for o caso
        if (b && b.status === 'error') contaFalha(p.versao);
        gravar(K_PRONTA, null);
        return false;
      }
      cobrir(); setTimeout(descobrir, 12000);   // o plugin não respondeu: o app não fica coberto para sempre
      gravar(K_TENTOU, { versao: p.versao });
      gravar(K_PRONTA, null);
      return U.set({ id: p.id }).then(function () {
        setTimeout(function () { if (!vale || vale()) location.reload(); }, 5000);   // reserva: a troca valeu e a página não recarregou
        return true;
      }, function () {   // set() recarrega a página; só volta aqui se falhar
        gravar(K_TENTOU, null);
        return false;
      });
    }).then(function (trocou) { if (!trocou) { descobrir(); menu(); } return trocou; });
  }
  // a versão nova já baixada e mais nova que esta, se houver
  function pronta() {
    var p = ler(K_PRONTA);
    if (p && !(p.ordem > A.ordem)) { gravar(K_PRONTA, null); p = null; }
    return p;
  }
  // ao abrir: esta versão já estava confirmada; diz isso ao plugin antes de sair, como sempre foi, para ele não a contar como falha
  // (se ela mesma acabou de ser posta e ainda não abriu bem uma vez, não: só o pronto() confirma)
  function trocarAoAbrir(p) {
    var fim = false, venceu = false, nova = t && t.versao === A.pacote;
    return new Promise(function (ok) {
      var acaba = function (v) { if (!fim) { fim = true; ok(v); } };
      setTimeout(function () { if (!fim) { venceu = true; descobrir(); acaba(false); } }, 8000);   // o plugin não respondeu: o app abre na versão de agora, e a troca atrasada não vale mais
      (nova ? Promise.resolve() : U.notifyAppReady().catch(function () { /* segue */ })).then(function () { return trocar(p, function () { return !venceu; }); }).then(acaba, function () { descobrir(); acaba(false); });
    });
  }

  // ---------------------------------------------------------------- conferir e baixar
  // no fim do Menu: a versão que espera o app abrir de novo e o botão para quem não quer esperar
  function menu() {
    var v = document.getElementById('versaoSite'), el = document.getElementById('versaoPronta'), p = pronta();
    if (!p) { if (el) el.remove(); return; }
    if (!v || el) return;
    el = document.createElement('div'); el.id = 'versaoPronta'; el.className = 'menu-versao';
    el.innerHTML = 'Versão nova pronta: entra quando o app abrir de novo. <button type="button" class="btn small" style="margin-top:4px">Atualizar agora</button>';
    el.querySelector('button').addEventListener('click', function () { var q = pronta(); if (q) trocar(q); });
    v.parentNode.appendChild(el);
  }
  // só em emergência (uma mudança que faça a versão antiga parar de funcionar): o app-aviso.json do site diz a ordem mínima
  function emergencia(p, base) {
    return fetch(base.replace(/app\/$/, '') + 'app-aviso.json?t=' + Date.now(), { cache: 'no-store' }).then(function (r) { return r.ok ? r.json() : null; }).then(function (a) {
      if (!a || !(a.minimo > A.ordem) || !(p.ordem >= a.minimo)) return;
      var t = document.createElement('span'); t.textContent = a.texto || 'Esta versão do app deixou de funcionar. Atualize para continuar.';
      aviso(t.innerHTML, 'Atualizar agora', function () { var q = pronta(); if (q) trocar(q); });
    }).catch(function () { /* sem o arquivo, não há emergência */ });
  }
  // versao.json do primeiro endereço que responder (Cloudflare; senão GitHub)
  function versaoEm(i) {
    if (i >= BASES.length) return Promise.resolve(null);
    return fetch(BASES[i] + 'versao.json?t=' + Date.now(), { cache: 'no-store' })
      .then(function (r) { return r.ok ? r.json() : null; }, function () { return null; })
      .then(function (v) { return v && v.arquivo ? { v: v, base: BASES[i] } : versaoEm(i + 1); }, function () { return versaoEm(i + 1); });
  }
  function conferir(forcar) {
    // com a câmera do app aberta não busca versão nova (o app.js marca o html); a próxima conferência pega
    if (baixando || navigator.onLine === false || document.documentElement.classList.contains('camera-aberta')) return;
    if (!forcar && Date.now() - ultima < INTERVALO) return;
    ultima = Date.now();
    var base = BASES[0];
    versaoEm(0).then(function (achou) {
      var v = achou && achou.v;
      if (achou) base = achou.base;
      // v281: a versão que não abriu já não é a que o site oferece: o registro não serve mais (ficava no Menu para sempre)
      var f0 = falhou();
      if (v && v.ambiente === A.nome && v.versao && f0 && f0.versao !== v.versao) {
        gravar(K_FALHOU, null);
        var sf = document.getElementById('versaoFalha');
        if (sf) sf.remove();
      }
      if (!v || v.ambiente !== A.nome || !(v.ordem > A.ordem) || !v.arquivo || !v.sha256 || pulada(v.versao)) return;
      var p = ler(K_PRONTA);
      if (p && p.versao === v.versao) { menu(); return emergencia(p, base); }
      baixando = true;
      var baixa = function (b0) { return U.download({ url: b0 + v.arquivo, version: v.versao, checksum: String(v.sha256).toLowerCase() }); };
      // o pacote não veio do primeiro endereço: tenta o outro (mesmo commit, mesmo arquivo)
      return baixa(base).catch(function (e) { var outro = BASES.filter(function (x) { return x !== base; })[0]; if (!outro) throw e; return baixa(outro); }).then(function (b) {
        if (p && p.id && p.id !== b.id) U.delete({ id: p.id }).catch(function () { /* já foi */ });
        var nova = { id: b.id, versao: v.versao, ordem: v.ordem, texto: v.texto || v.versao };
        gravar(K_PRONTA, nova);
        menu();
        return emergencia(nova, base);
      });
    }).catch(function () { /* sem rede ou servidor fora do ar: tenta de novo mais tarde */ }).then(function () { baixando = false; });
  }

  // ---------------------------------------------------------------- início
  // confirma ao plugin que esta versão abriu bem. O app.js chama isto assim que o init chega ao fim; antes era só no
  // "load" da página, que com sinal fraco ou o iPhone abrindo o app em segundo plano podia passar dos 15 s, e o plugin
  // desfazia a atualização (o app voltava para o pacote de fábrica, sem as Medições)
  var confirmado = false;
  function pronto() {
    if (confirmado) return;
    confirmado = true;
    descobrir();   // v453: o app abriu; a tela de abertura sai
    U.notifyAppReady().then(function () {
      // esta versão abriu bem: sai a marca da troca e a falha anotada dela (se tinha travado uma vez)
      var t2 = ler(K_TENTOU), f = falhou();
      if (t2 && t2.versao === A.pacote) gravar(K_TENTOU, null);
      if (f && f.versao === A.pacote) gravar(K_FALHOU, null);
    }).catch(function () { confirmado = false; });
  }
  // no fim do menu Dados: a versão baixada que não abriu (para saber no aparelho por que ficou na anterior)
  document.addEventListener('DOMContentLoaded', function () {
    var f = falhou(), v = document.getElementById('versaoSite');
    if (f && v) { var sf = document.createElement('span'); sf.id = 'versaoFalha'; sf.textContent = ' · a ' + f.versao + ' não abriu' + (f.n < 2 ? ' uma vez (vai tentar de novo)' : ''); v.appendChild(sf); }
    menu();
  });
  // v453: troca já aqui, antes dos outros arquivos: o app.js espera (AtualizarApp.espera) e só começa se a troca não acontecer
  var p0 = pronta(), espera = p0 ? trocarAoAbrir(p0) : null;
  // tela de abertura de uma troca que não deu certo (o plugin voltou para esta): não há o que esperar por baixo dela
  if (!p0 && !(t && t.versao === A.pacote)) descobrir();

  function voltou() {
    var fora = saiu ? Date.now() - saiu : 0, p = pronta(); saiu = 0;
    var livre = function () { return !document.documentElement.classList.contains('camera-aberta') && !!(window.Unifilar && window.Unifilar.livre && window.Unifilar.livre()); };
    if (p && fora >= FORA && livre()) { trocar(p, livre).then(function (trocou) { if (!trocou) conferir(false); }); return; }
    conferir(false);
  }
  window.addEventListener('load', function () {
    // só confirma quando o app.js chegou ao fim (senão o plugin volta para a anterior)
    if (window.Unifilar && window.Unifilar.pronto) pronto();
    (espera || Promise.resolve(false)).then(function (trocou) {
      if (trocou) return;
      setTimeout(function () { conferir(true); }, 3000);
      document.addEventListener('visibilitychange', function () { if (document.visibilityState === 'visible') voltou(); else saiu = Date.now(); });
      window.addEventListener('online', function () { conferir(false); });
    });
  });

  window.AtualizarApp = { espera: espera, conferir: function () { conferir(true); }, pronto: pronto, base: BASE, bases: BASES };
})();
