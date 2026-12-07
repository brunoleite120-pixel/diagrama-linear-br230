/*
 * Avisos no celular (push), v304 (07/12/2026, migração 31 do banco; canvas "Avisos no celular").
 * Só no app do Android e do iPhone, para o Administrador, o engenheiro e o auxiliar. No navegador não faz nada.
 *
 *   var av = window.Avisos(api)   api: {
 *     cred(), papelOk(), toast(msg, ms), modal(html, onSubmit, cls), closeModal(), esc(s),
 *     contratos() -> [{id, nome}], abrirAviso(dados), mudou()   (o Menu redesenha o rótulo)
 *   }
 *   av.disponivel()   o app tem a peça de avisos (versão nova das lojas)
 *   av.atualiza()     depois de entrar/sair: cadastra o celular ou tira do cadastro
 *   av.rotulo()       texto pequeno do Menu ("Ligados · espera de 10 min")
 *   av.abrir()        a folha de ajustes (Menu › Avisos no celular)
 *
 * O banco junta os envios: o aviso sai quando quem enviou fica N minutos sem nada novo (N escolhido aqui).
 */
(function () {
  'use strict';
  var KEY = 'diagrama-linear.avisos';
  var ESPERAS = [2, 5, 10, 15, 30];
  var PADRAO = { ligado: true, espera_min: 10, foto_fiscal: true, nc: true, foto_equipe: true, contratos: null, silencio: false };

  function ler() { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { return {}; } }
  function grava(s) { try { localStorage.setItem(KEY, JSON.stringify(s)); } catch (e) { /* sem espaço: fica na memória */ } }

  window.Avisos = function (api) {
    var C = window.Capacitor;
    var nativo = !!(C && C.isNativePlatform && C.isNativePlatform());
    var plat = nativo && C.getPlatform ? C.getPlatform() : '';
    var P = nativo && C.Plugins ? C.Plugins.PushNotifications : null;
    var st = ler();               // {token, prefs, pediu, registrado}
    var perm = '';                // granted | denied | prompt | prompt-with-rationale
    var ouvindo = false, salvando = null, aberto = null;

    function disponivel() { return !!P && (plat === 'android' || plat === 'ios'); }
    function prefs() { return Object.assign({}, PADRAO, st.prefs || {}); }

    function ouvir() {
      if (ouvindo || !P) return;
      ouvindo = true;
      P.addListener('registration', function (t) {
        var tok = t && t.value;
        if (!tok) return;
        st.token = tok; grava(st);
        cadastra();
      });
      P.addListener('registrationError', function () { st.registrado = false; grava(st); api.mudou(); });
      // com o app aberto: no Android o sistema não mostra o aviso, então vai um recado na tela; no iPhone o sistema mostra
      P.addListener('pushNotificationReceived', function (n) {
        if (plat !== 'android' || !n) return;
        api.toast((n.title ? n.title + ': ' : '') + (n.body || ''), 7000);
      });
      P.addListener('pushNotificationActionPerformed', function (a) {
        var d = a && a.notification && a.notification.data;
        if (d) api.abrirAviso(d);
      });
    }

    function cadastra() {
      if (!st.token || !api.papelOk() || !window.Banco || !window.Banco.pushRegistrar) return;
      window.Banco.pushRegistrar(api.cred(), st.token, plat).then(function (r) {
        if (r && r.ok) { st.registrado = true; st.prefs = soPrefs(r); }
        else st.registrado = false;
        grava(st); api.mudou(); redesenha();
      }, function () { /* sem sinal: tenta na próxima abertura */ });
    }
    function soPrefs(r) {
      var p = {};
      Object.keys(PADRAO).forEach(function (k) { if (r[k] !== undefined) p[k] = r[k]; });
      return p;
    }

    // pede a permissão uma vez (na primeira vez que a pessoa entra com acesso de equipe); depois só registra
    function atualiza(forcarPedido) {
      if (!disponivel()) return Promise.resolve();
      ouvir();
      if (!api.papelOk()) {
        if (st.token && st.registrado && window.Banco && window.Banco.pushSair) window.Banco.pushSair(st.token).catch(function () {});
        st.registrado = false; grava(st); api.mudou();
        return Promise.resolve();
      }
      var canal = plat === 'android' && P.createChannel
        ? P.createChannel({ id: 'avisos', name: 'Fotos e NC da equipe', description: 'Fotos enviadas e não conformidades abertas nos contratos', importance: 4, visibility: 1 }).catch(function () {})
        : Promise.resolve();
      return canal.then(function () { return P.checkPermissions(); }).then(function (p) {
        perm = p && p.receive || '';
        if (perm === 'granted') return P.register();
        if (perm === 'denied' || (st.pediu && !forcarPedido)) { api.mudou(); return; }
        st.pediu = true; grava(st);
        return P.requestPermissions().then(function (q) {
          perm = q && q.receive || '';
          api.mudou();
          if (perm === 'granted') return P.register();
        });
      }).catch(function () { api.mudou(); });
    }

    function rotulo() {
      if (perm === 'denied') return 'Bloqueados nos ajustes do celular';
      if (!st.registrado) return perm === 'granted' ? 'Ligando…' : 'Toque para ligar';
      var p = prefs();
      return p.ligado ? 'Ligados · espera de ' + p.espera_min + ' min' : 'Desligados';
    }

    // ---------------------------------------------------------------- folha de ajustes
    function salva(mud) {
      st.prefs = Object.assign(prefs(), mud); grava(st); api.mudou();
      if (!st.token || !window.Banco || !window.Banco.pushPrefs) return;
      var meu = salvando = window.Banco.pushPrefs(api.cred(), st.token, mud).then(function (r) {
        if (meu !== salvando) return;
        if (r && r.ok) { st.prefs = soPrefs(r); grava(st); estado('Salvo.'); }
        else estado('Não consegui salvar: este celular não está cadastrado. Feche e abra o app.');
      }, function () { if (meu === salvando) estado('Sem sinal: a escolha fica neste celular e vai quando voltar o sinal.'); st.pendente = true; grava(st); });
      estado('Salvando…');
    }
    function estado(t) { var e = aberto && aberto.querySelector('.av-st'); if (e) e.textContent = t; }

    function html() {
      var p = prefs(), esc = api.esc, cts = api.contratos(), todos = !p.contratos;
      var bloq = perm === 'denied';
      return '<h2 id="modalTitle">Avisos no celular</h2>' +
        (bloq ? '<p class="av-av">O celular está bloqueando os avisos do VIA-230. Para ligar: Ajustes do celular › Apps › VIA-230 › Notificações.</p>'
          : !st.registrado ? '<p class="av-av">Este celular ainda não está cadastrado para receber avisos.' + (perm === 'granted' ? ' Precisa de sinal.' : '') +
            ' <button type="button" class="btn small" data-av="ligar">Ligar agora</button></p>' : '') +
        '<label class="av-lin av-sw"><span><b>Receber avisos</b><small>Fotos e não conformidades dos seus contratos</small></span>' +
          '<input type="checkbox" data-av="ligado"' + (p.ligado ? ' checked' : '') + '></label>' +
        '<fieldset class="av-g"' + (p.ligado ? '' : ' disabled') + '><legend>Esperar antes de avisar</legend>' +
          '<div class="av-seg">' + ESPERAS.map(function (n) {
            return '<label><input type="radio" name="av-esp" value="' + n + '"' + (p.espera_min === n ? ' checked' : '') + '><span>' + n + ' min</span></label>';
          }).join('') + '</div>' +
          '<small>Minutos sem nada novo de quem enviou. Um lote de 30 fotos vira um aviso só. Se a pessoa não parar de enviar, chega um resumo a cada 30 minutos.</small>' +
        '</fieldset>' +
        '<fieldset class="av-g"' + (p.ligado ? '' : ' disabled') + '><legend>Avisar quando</legend>' +
          '<label class="av-lin"><input type="checkbox" data-av="foto_fiscal"' + (p.foto_fiscal ? ' checked' : '') + '><span>Fiscal enviar fotos</span></label>' +
          '<label class="av-lin"><input type="checkbox" data-av="nc"' + (p.nc ? ' checked' : '') + '><span>Alguém abrir uma não conformidade</span></label>' +
          '<label class="av-lin"><input type="checkbox" data-av="foto_equipe"' + (p.foto_equipe ? ' checked' : '') + '><span>Engenheiro, auxiliar ou Administrador enviar fotos</span></label>' +
        '</fieldset>' +
        '<fieldset class="av-g"' + (p.ligado ? '' : ' disabled') + '><legend>Contratos</legend>' +
          '<label class="av-lin"><input type="checkbox" data-av="todos"' + (todos ? ' checked' : '') + '><span>Todos os seus (' + cts.length + ')</span></label>' +
          '<div class="av-cts"' + (todos ? ' hidden' : '') + '>' + cts.map(function (c) {
            var on = todos || p.contratos.indexOf(c.id) >= 0;
            return '<label class="av-lin"><input type="checkbox" data-av-ct="' + esc(c.id) + '"' + (on ? ' checked' : '') + '><span>' + esc(c.nome) + '</span></label>';
          }).join('') + '</div>' +
        '</fieldset>' +
        '<label class="av-lin"' + (p.ligado ? '' : ' hidden') + '><input type="checkbox" data-av="silencio"' + (p.silencio ? ' checked' : '') + '><span>Silêncio das 22h às 6h<small>o que chegar à noite vem às 6h, num aviso por pessoa e contrato</small></span></label>' +
        '<p class="av-st" aria-live="polite"></p>' +
        '<div class="modal-foot">' +
          (st.registrado ? '<button type="button" class="btn" data-av="teste">Mandar um aviso de teste</button>' : '') +
          '<button type="button" class="btn primary" data-close>Fechar</button></div>';
    }
    function redesenha() {
      if (!aberto || !aberto.isConnected) { aberto = null; return; }
      var y = aberto.scrollTop;
      aberto.innerHTML = html();
      aberto.scrollTop = y;
    }
    function abrir() {
      if (!disponivel()) { api.toast('Os avisos chegam só no app do celular, na versão nova das lojas.', 6000); return; }
      var f = aberto = api.modal(html(), null, 'av-box');
      f.addEventListener('change', function (e) {
        var t = e.target, k = t.getAttribute('data-av');
        if (t.name === 'av-esp') { salva({ espera_min: Number(t.value) }); return; }
        if (k === 'ligado' || k === 'foto_fiscal' || k === 'nc' || k === 'foto_equipe' || k === 'silencio') {
          var m = {}; m[k] = t.checked; salva(m);
          if (k === 'ligado') redesenha();
          return;
        }
        if (k === 'todos') {
          if (t.checked) salva({ contratos: null });
          else salva({ contratos: api.contratos().map(function (c) { return c.id; }) });
          redesenha();
          return;
        }
        if (t.hasAttribute('data-av-ct')) {
          var ids = [].filter.call(f.querySelectorAll('[data-av-ct]'), function (x) { return x.checked; }).map(function (x) { return x.getAttribute('data-av-ct'); });
          salva({ contratos: ids });
        }
      });
      f.addEventListener('click', function (e) {
        var b = e.target.closest('button[data-av]');
        if (!b) return;
        var a = b.getAttribute('data-av');
        if (a === 'ligar') { estado('Ligando…'); atualiza(true).then(function () { setTimeout(redesenha, 1500); }); }
        if (a === 'teste') {
          if (!st.token) return;
          b.disabled = true;
          window.Banco.pushTeste(api.cred(), st.token).then(function (ok) {
            estado(ok ? 'Pedido. O aviso de teste chega em até 1 minuto.' : 'Este celular não está cadastrado. Feche e abra o app.');
          }, function () { estado('Sem sinal. Tente de novo quando tiver.'); }).then(function () { setTimeout(function () { b.disabled = false; }, 60000); });
        }
      });
      // a escolha feita sem sinal vai agora
      if (st.pendente && st.token) { st.pendente = false; salva(prefs()); }
    }

    return { disponivel: disponivel, atualiza: atualiza, rotulo: rotulo, abrir: abrir, _st: function () { return st; } };
  };
})();
