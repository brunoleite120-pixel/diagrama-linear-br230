// push-enviar (Edge Function do Supabase), migração 31 (07/12/2026): manda os avisos no celular.
// O pg_cron chama esta função a cada minuto quando há aviso para sair (public.push_tem_pendente()).
// Ela pega o lote no banco (public.push_lote(), que já marca como entregue), monta o texto e manda:
//   Android pelo Firebase Cloud Messaging (FCM, API v1);  iPhone direto pela Apple (APNs).
// Segredos (Supabase > Edge Functions > Secrets), postos pelo dono das contas; esta função só lê:
//   FCM_SA          o JSON inteiro da conta de serviço do Firebase (Configurações do projeto > Contas de serviço)
//   APNS_KEY        o conteúdo do arquivo AuthKey_XXXXXXXXXX.p8 (chave de push da Apple)
//   APNS_KEY_ID     os 10 caracteres do nome da chave
//   APNS_TEAM_ID    o ID do time da Apple
// SUPABASE_URL e SUPABASE_SERVICE_ROLE_KEY o próprio Supabase fornece.
// Sem os segredos de um lado, aquele lado não manda (e diz no retorno); o outro segue.

const BUNDLE = 'br.com.magnaenecon.diagrama230';
const SB_URL = Deno.env.get('SUPABASE_URL') ?? '';
const SB_KEY = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '';

type Item = { token: string; plataforma: 'android' | 'ios'; autor: string | null; papel: string | null; contrato_id: string | null;
  contrato: string; fotos: number; ncs: number; pontos: string[]; ids: string[]; de: string; ate: string };
type Teste = { token: string; plataforma: 'android' | 'ios'; nome: string | null };
type Msg = { token: string; plataforma: 'android' | 'ios'; titulo: string; corpo: string; dados: Record<string, string>; grupo: string };

async function rpc(fn: string, args: unknown = {}) {
  const r = await fetch(`${SB_URL}/rest/v1/rpc/${fn}`, {
    method: 'POST',
    headers: { apikey: SB_KEY, Authorization: `Bearer ${SB_KEY}`, 'Content-Type': 'application/json' },
    body: JSON.stringify(args),
  });
  if (!r.ok) throw new Error(`${fn}: ${r.status} ${await r.text()}`);
  return r.json();
}

// ------------------------------------------------------------------ texto do aviso
function papelNome(p: string | null) {
  return p === 'fiscal' ? 'fiscal' : p === 'engenheiro' ? 'engenheiro' : p === 'auxiliar' || p === 'equipe' ? 'auxiliar'
    : p === 'criador' || p === 'responsavel' ? 'Administrador' : p === 'analista' ? 'analista' : '';
}
function lista(xs: string[]) {
  const l = xs.slice().sort((a, b) => a.localeCompare(b, 'pt-BR', { numeric: true }));
  if (l.length <= 3) return l.length < 2 ? l.join('') : l.slice(0, -1).join(', ') + ' e ' + l[l.length - 1];
  return l.slice(0, 3).join(', ') + ' e mais ' + (l.length - 3);
}
function texto(it: Item): Msg {
  const f = it.fotos, n = it.ncs;
  const qf = f === 1 ? '1 foto' : `${f} fotos`, qn = n === 1 ? '1 NC' : `${n} NC`;
  const titulo = `${it.contrato} · ${f && n ? qf + ' e ' + qn : f ? qf : qn}`;
  const quem = (it.autor || 'Alguém') + (papelNome(it.papel) ? ` (${papelNome(it.papel)})` : '');
  const fez = f && n ? `enviou ${qf} e abriu ${qn}` : f ? `enviou ${qf}` : `abriu ${qn}`;
  const onde = it.pontos && it.pontos.length ? ' · ' + lista(it.pontos) : '';
  return {
    token: it.token, plataforma: it.plataforma, titulo, corpo: `${quem} ${fez}${onde}.`,
    grupo: `${it.contrato_id || 'sem'}`,
    dados: {
      tipo: 'lote', ct: it.contrato_id || '', fotos: String(f), ncs: String(n), autor: it.autor || '',
      de: it.de || '', ate: it.ate || '', ids: (it.ids || []).join(','),
    },
  };
}
function textoTeste(t: Teste): Msg {
  return { token: t.token, plataforma: t.plataforma, titulo: 'VIA-230 · aviso de teste',
    corpo: 'Os avisos estão chegando neste celular.', grupo: 'teste', dados: { tipo: 'teste' } };
}

// ------------------------------------------------------------------ assinaturas (JWT)
const b64u = (b: ArrayBuffer | Uint8Array) => btoa(String.fromCharCode(...new Uint8Array(b))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const b64uTxt = (s: string) => b64u(new TextEncoder().encode(s));
function pemBytes(pem: string) {
  const b = atob(pem.replace(/-----[^-]+-----/g, '').replace(/\s+/g, ''));
  return Uint8Array.from(b, (c) => c.charCodeAt(0));
}
async function jwt(header: object, claims: object, key: CryptoKey, alg: AlgorithmIdentifier | EcdsaParams) {
  const corpo = b64uTxt(JSON.stringify(header)) + '.' + b64uTxt(JSON.stringify(claims));
  const sig = await crypto.subtle.sign(alg, key, new TextEncoder().encode(corpo));
  return corpo + '.' + b64u(sig);
}

// ------------------------------------------------------------------ Android: FCM v1
let fcmCache: { token: string; ate: number; projeto: string } | null = null;
async function fcmAcesso() {
  if (fcmCache && fcmCache.ate > Date.now() + 60000) return fcmCache;
  const sa = JSON.parse(Deno.env.get('FCM_SA') || 'null');
  if (!sa || !sa.private_key || !sa.client_email || !sa.project_id) return null;
  const key = await crypto.subtle.importKey('pkcs8', pemBytes(sa.private_key), { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' }, false, ['sign']);
  const agora = Math.floor(Date.now() / 1000);
  const a = await jwt({ alg: 'RS256', typ: 'JWT' }, {
    iss: sa.client_email, scope: 'https://www.googleapis.com/auth/firebase.messaging',
    aud: 'https://oauth2.googleapis.com/token', iat: agora, exp: agora + 3600,
  }, key, { name: 'RSASSA-PKCS1-v1_5' });
  const r = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: 'grant_type=' + encodeURIComponent('urn:ietf:params:oauth:grant-type:jwt-bearer') + '&assertion=' + a,
  });
  if (!r.ok) throw new Error('FCM token: ' + r.status + ' ' + (await r.text()));
  const j = await r.json();
  fcmCache = { token: j.access_token, ate: Date.now() + (j.expires_in || 3600) * 1000, projeto: sa.project_id };
  return fcmCache;
}
async function enviaAndroid(m: Msg): Promise<'ok' | 'invalido' | string> {
  const ac = await fcmAcesso();
  if (!ac) return 'sem FCM_SA';
  const r = await fetch(`https://fcm.googleapis.com/v1/projects/${ac.projeto}/messages:send`, {
    method: 'POST', headers: { Authorization: 'Bearer ' + ac.token, 'Content-Type': 'application/json' },
    body: JSON.stringify({ message: {
      token: m.token,
      notification: { title: m.titulo, body: m.corpo },
      data: m.dados,
      android: { priority: 'HIGH', notification: { channel_id: 'avisos', tag: 'via230-' + m.grupo + '-' + Date.now() } },
    } }),
  });
  if (r.ok) return 'ok';
  const t = await r.text();
  if (r.status === 404 || /UNREGISTERED|registration-token-not-registered/.test(t)) return 'invalido';
  if (r.status === 400 && /INVALID_ARGUMENT/.test(t) && /token/i.test(t)) return 'invalido';
  return 'FCM ' + r.status + ' ' + t.slice(0, 200);
}

// ------------------------------------------------------------------ iPhone: APNs
let apnsCache: { jwt: string; em: number } | null = null;
async function apnsJwt() {
  if (apnsCache && apnsCache.em > Date.now() - 40 * 60000) return apnsCache.jwt;   // a Apple aceita até 1 h
  const p8 = Deno.env.get('APNS_KEY'), kid = Deno.env.get('APNS_KEY_ID'), team = Deno.env.get('APNS_TEAM_ID');
  if (!p8 || !kid || !team) return null;
  const key = await crypto.subtle.importKey('pkcs8', pemBytes(p8), { name: 'ECDSA', namedCurve: 'P-256' }, false, ['sign']);
  const t = await jwt({ alg: 'ES256', kid }, { iss: team, iat: Math.floor(Date.now() / 1000) }, key, { name: 'ECDSA', hash: 'SHA-256' });
  apnsCache = { jwt: t, em: Date.now() };
  return t;
}
async function enviaIos(m: Msg): Promise<'ok' | 'invalido' | string> {
  const j = await apnsJwt();
  if (!j) return 'sem APNS_KEY';
  const corpo = JSON.stringify({ aps: { alert: { title: m.titulo, body: m.corpo }, sound: 'default', 'thread-id': 'via230-' + m.grupo }, ...m.dados });
  // o app do TestFlight e da App Store usa o servidor de produção; o de desenvolvimento (Xcode), o sandbox
  for (const host of ['api.push.apple.com', 'api.sandbox.push.apple.com']) {
    const r = await fetch(`https://${host}/3/device/${m.token}`, {
      method: 'POST',
      headers: { authorization: 'bearer ' + j, 'apns-topic': BUNDLE, 'apns-push-type': 'alert', 'apns-priority': '10', 'content-type': 'application/json' },
      body: corpo,
    });
    if (r.ok) return 'ok';
    const t = await r.text();
    if (r.status === 400 && /BadDeviceToken/.test(t) && host === 'api.push.apple.com') continue;
    if (r.status === 410 || /BadDeviceToken|Unregistered/.test(t)) return 'invalido';
    return 'APNs ' + r.status + ' ' + t.slice(0, 200);
  }
  return 'invalido';
}

// ------------------------------------------------------------------
Deno.serve(async (req) => {
  if (req.method !== 'POST') return new Response('use POST', { status: 405 });
  // sem nenhum dos dois segredos o lote não é pego (pegar já marca como entregue)
  if (!Deno.env.get('FCM_SA') && !Deno.env.get('APNS_KEY')) {
    return new Response(JSON.stringify({ avisos: 0, semSegredos: true }), { headers: { 'Content-Type': 'application/json' } });
  }
  try {
    const r = await rpc('push_lote');
    const msgs: Msg[] = [...(r.lote || []).map(texto), ...(r.testes || []).map(textoTeste)];
    const invalidos: string[] = [], erros: string[] = [];
    let ok = 0;
    await Promise.all(msgs.map(async (m) => {
      try {
        const s = m.plataforma === 'ios' ? await enviaIos(m) : await enviaAndroid(m);
        if (s === 'ok') ok++;
        else if (s === 'invalido') invalidos.push(m.token);
        else erros.push(s);
      } catch (e) { erros.push(String(e).slice(0, 200)); }
    }));
    if (invalidos.length) await rpc('push_invalidos', { p_tokens: invalidos });
    const res = { avisos: msgs.length, enviados: ok, invalidos: invalidos.length, erros: [...new Set(erros)].slice(0, 5), ocupado: !!r.ocupado };
    if (erros.length) console.error(JSON.stringify(res));
    return new Response(JSON.stringify(res), { headers: { 'Content-Type': 'application/json' } });
  } catch (e) {
    console.error(String(e));
    return new Response(JSON.stringify({ erro: String(e).slice(0, 300) }), { status: 500, headers: { 'Content-Type': 'application/json' } });
  }
});
