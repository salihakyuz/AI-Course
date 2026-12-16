// İlerleme deposu: önce yerel (localStorage), giriş yapılmışsa Supabase ile senkron.
// Veri biçimi eski tek sayfalık sürümle uyumludur (anahtar "ai-kurs-v1").
const KEY = 'ai-kurs-v1';
const SB_URL = 'https://uimjgmjimycrrmyddhcb.supabase.co';
const SB_KEY = 'sb_publishable_qbDaiLurOfHPI44ltTojoA_ADptcuuw'; // herkese açık anahtar; güvenlik RLS ile sağlanır
const AKEY = 'ai-kurs-auth', PKEY = 'ai-kurs-pkce', OKEY = 'ai-kurs-owner';
const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');

export type State = {
  done: Record<string, boolean>;
  quiz: Record<string, number>;
  exam: number | null;
  proj: Record<string, string>;
  ex: Record<string, boolean>;   // geçilen kod alıştırmaları
  t: Record<string, number>;     // değişiklik zamanları: d:ders, p:proje, x:alıştırma, q:sınav
};
type Sess = { at: string; rt: string; exp: number; uid: string; name: string; prov?: string };
export type Provider = 'github' | 'google';
export const PROVIDERS: Record<Provider, string> = { github: 'GitHub', google: 'Google' };
export type SyncState = 'off' | 'sync' | 'ok' | 'err';
export type Auth = { name: string; prov: string; state: SyncState; msg: string } | null;

const empty = (): State => ({ done: {}, quiz: {}, exam: null, proj: {}, ex: {}, t: {} });
const isBrowser = typeof window !== 'undefined';

// Dışarıdan gelen kaydı yalnızca beklenen anahtar ve değerlere indirger.
export function clean(d: any): State {
  const o = empty(), id = /^[a-z0-9-]{1,40}$/, pct = (v: any) => Math.max(0, Math.min(100, Math.round(+v)));
  if (!d || typeof d !== 'object') return o;
  for (const [k, v] of Object.entries(d.done || {})) if (id.test(k)) o.done[k] = v === true;
  for (const [k, v] of Object.entries(d.quiz || {})) if (id.test(k) && v != null && Number.isFinite(+(v as any))) o.quiz[k] = pct(v);
  if (d.exam != null && Number.isFinite(+d.exam)) o.exam = pct(d.exam);
  for (const [k, v] of Object.entries(d.proj || {})) if (id.test(k) && ['', 'devam', 'bitti'].includes(v as string)) o.proj[k] = v as string;
  for (const [k, v] of Object.entries(d.ex || {})) if (id.test(k)) o.ex[k] = v === true;
  for (const [k, v] of Object.entries(d.t || {})) if (/^[dpxq]:[a-z0-9-]{1,40}$/.test(k) && Number.isFinite(+(v as any))) o.t[k] = +(v as any);
  return o;
}

// İki kaydı birleştirir: işaretlerde en son değişiklik, skorlarda en yüksek değer kazanır.
export function merge(a: State, b: State): State {
  const ta = a.t || {}, tb = b.t || {}, o: State = { ...empty(), t: { ...ta } };
  for (const [f, pre] of [['done', 'd:'], ['proj', 'p:'], ['ex', 'x:']] as const) {
    const A: any = a[f] || {}, B: any = b[f] || {};
    for (const id of new Set([...Object.keys(A), ...Object.keys(B)])) {
      const k = pre + id, useB = (tb[k] || 0) > (ta[k] || 0);
      (o[f] as any)[id] = useB ? (B[id] ?? A[id]) : (A[id] ?? B[id]);
      o.t[k] = Math.max(ta[k] || 0, tb[k] || 0);
    }
  }
  for (const [k, v] of Object.entries(tb)) if (k.startsWith('q:')) o.t[k] = Math.max(o.t[k] || 0, v);
  const qa = a.quiz || {}, qb = b.quiz || {};
  for (const id of new Set([...Object.keys(qa), ...Object.keys(qb)])) o.quiz[id] = Math.max(qa[id] ?? -1, qb[id] ?? -1);
  o.exam = a.exam == null ? (b.exam ?? null) : b.exam == null ? a.exam : Math.max(a.exam, b.exam);
  return o;
}

/* ---------------- durum ve abonelik ---------------- */
let S: State = empty();
let sess: Sess | null = null;
let auth: Auth = null;
let syncState: SyncState = 'off', syncMsg = '';
let pushT: any = null, refreshing: Promise<Sess> | null = null, syncing: Promise<void> | null = null;
const subs = new Set<() => void>();
const emit = () => subs.forEach((f) => f());

function load() {
  try { S = clean(JSON.parse(localStorage.getItem(KEY) || 'null')); } catch { S = empty(); }
  try { sess = JSON.parse(localStorage.getItem(AKEY) || 'null'); } catch { sess = null; }
  if (sess) migrateLocal(sess.uid);
  syncState = sess ? 'sync' : 'off';
  refreshAuth();
}
// Yalnızca tarayıcıda tutulan veriler (tekrar kartları, alıştırma kodu, lab adımları) hesap başına ayrı anahtarda durur.
const LOCAL_ONLY = /^ai-kurs-(srs|code:[a-z0-9-]+|lab:[a-z0-9-]+)$/;
export function userKey(k: string) {
  let uid = sess?.uid;
  if (!uid) try { uid = JSON.parse(localStorage.getItem(AKEY) || 'null')?.uid; } catch {}
  return uid ? `${k}@${uid}` : k;
}
// Eski, hesaba bağlı olmayan anahtarları bu hesabın anahtarlarına taşır (başka hesaba aitse siler).
function migrateLocal(uid: string) {
  try {
    const owner = localStorage.getItem(OKEY);
    for (const k of Object.keys(localStorage)) {
      if (!LOCAL_ONLY.test(k)) continue;
      if (!owner || owner === uid) { const v = localStorage.getItem(k); if (v != null && localStorage.getItem(`${k}@${uid}`) == null) localStorage.setItem(`${k}@${uid}`, v); }
      localStorage.removeItem(k);
    }
    localStorage.setItem(OKEY, uid);
  } catch {}
}
// Bu tarayıcıdaki ilerlemeyi siler; buluttaki kayıt yerinde kalır ve sonraki girişte geri gelir.
function clearLocal(uid?: string) {
  S = empty();
  try {
    localStorage.removeItem(KEY); localStorage.removeItem(OKEY);
    if (uid) for (const k of Object.keys(localStorage)) if (k.endsWith('@' + uid) && k.startsWith('ai-kurs-')) localStorage.removeItem(k);
  } catch {}
  emit();
}
function refreshAuth() { auth = sess ? { name: sess.name, prov: PROVIDERS[sess.prov as Provider] || '', state: syncState, msg: syncMsg } : null; }
const localSave = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch {} };

export const subscribe = (f: () => void) => { subs.add(f); return () => subs.delete(f); };
export const getState = () => S;
export const getAuth = () => auth;
export const EMPTY = empty();

function update(fn: (s: State) => void) {
  const n: State = JSON.parse(JSON.stringify(S));
  fn(n); S = n; localSave(); emit(); schedulePush();
}
export const setDone = (id: string, v: boolean) => update((s) => { s.done[id] = v; s.t['d:' + id] = Date.now(); });
export const setEx = (id: string) => update((s) => { if (!s.ex[id]) { s.ex[id] = true; s.t['x:' + id] = Date.now(); } });
export const setProj = (id: string, v: string) => update((s) => { s.proj[id] = v; s.t['p:' + id] = Date.now(); });
export const setQuiz = (key: string, pct: number) => update((s) => {
  if (s.quiz[key] == null || pct > s.quiz[key]) s.quiz[key] = pct;
  s.t['q:' + key] = Date.now();
});
export const setExam = (pct: number) => update((s) => {
  if (s.exam == null || pct > s.exam) s.exam = pct;
  s.t['q:final'] = Date.now();
});

/* ---------------- Supabase ---------------- */
const b64u = (buf: ArrayBuffer) => btoa(String.fromCharCode(...new Uint8Array(buf))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
function setSess(s: Sess | null) {
  sess = s;
  try { s ? localStorage.setItem(AKEY, JSON.stringify(s)) : localStorage.removeItem(AKEY); } catch {}
  if (!s) { syncState = 'off'; clearTimeout(pushT); pushT = null; }
  refreshAuth(); emit();
  if (!s) toLogin();
}

/* ---------------- giriş kapısı ---------------- */
// Korunan sayfalar <html data-gate> ile işaretlidir (AppShell). Oturum biterse giriş sayfasına dönülür.
export const loginUrl = (next = location.pathname + location.hash) => `${BASE}/giris/?next=${encodeURIComponent(next)}`;
function toLogin() { if (isBrowser && document.documentElement.hasAttribute('data-gate')) location.replace(loginUrl()); }
// Yalnızca bu sitenin içindeki bir yola dönülür (açık yönlendirme olmasın).
export function safeNext(n: string | null) {
  if (!n || !n.startsWith(BASE + '/') || n.startsWith('//') || /[\\\s]/.test(n) || n.startsWith(BASE + '/giris')) return BASE + '/';
  return n;
}
function setSync(st: SyncState, msg?: string) { syncState = st; if (msg !== undefined) syncMsg = msg; refreshAuth(); emit(); }

export async function login(provider: Provider = 'github', next = location.pathname + location.hash) {
  const v = b64u(crypto.getRandomValues(new Uint8Array(48)).buffer);
  const ch = b64u(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(v)));
  sessionStorage.setItem(PKEY, JSON.stringify({ v, next: safeNext(next) }));
  // Dönüş adresi her zaman sitenin köküdür (Supabase'te izinli adres); giriş sonrası kaldığın sayfaya dönülür.
  location.href = `${SB_URL}/auth/v1/authorize?` + new URLSearchParams({
    provider, redirect_to: location.origin + BASE + '/', code_challenge: ch, code_challenge_method: 's256',
    // Sağlayıcı açık oturumla sessizce devam etmesin; her girişte hesap seçme ekranı gelsin.
    prompt: 'select_account',
  });
}
async function tokenReq(grant: string, body: object): Promise<Sess> {
  const r = await fetch(`${SB_URL}/auth/v1/token?grant_type=${grant}`, { method: 'POST', headers: { apikey: SB_KEY, 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw Object.assign(new Error(j.msg || j.error_description || j.message || 'HTTP ' + r.status), { status: r.status });
  const md = j.user?.user_metadata || {};
  const name = md.user_name || md.preferred_username || md.full_name || md.name || (md.email || '').split('@')[0] || 'hesap';
  return { at: j.access_token, rt: j.refresh_token, exp: Date.now() + j.expires_in * 1000, uid: j.user.id, name, prov: j.user.app_metadata?.provider || sess?.prov };
}
async function accessToken() {
  if (!sess) throw new Error('Oturum yok');
  if (Date.now() > sess.exp - 60e3) {
    refreshing = refreshing || tokenReq('refresh_token', { refresh_token: sess.rt })
      .then((s) => { setSess(s); return s; }, (e) => { if (e.status >= 400 && e.status < 500) setSess(null); throw e; })
      .finally(() => { refreshing = null; });
    await refreshing;
  }
  return sess!.at;
}
async function api(path: string, opt: RequestInit = {}, retried = false): Promise<any> {
  const at = await accessToken();
  const r = await fetch(SB_URL + path, { ...opt, headers: { apikey: SB_KEY, Authorization: 'Bearer ' + at, 'Content-Type': 'application/json', ...(opt.headers || {}) } });
  if (r.status === 401 && !retried && sess) { sess.exp = 0; return api(path, opt, true); }
  if (!r.ok) {
    const t = await r.text(); let m;
    try { const j = JSON.parse(t); m = j.message || j.msg || j.error_description; } catch {}
    throw new Error(m || t.slice(0, 160) || 'HTTP ' + r.status);
  }
  const t = await r.text(); return t ? JSON.parse(t) : null;
}
function schedulePush() { if (!sess) return; clearTimeout(pushT); pushT = setTimeout(sync, 2000); }

// Buluttaki kaydı çeker, yerel kayıtla birleştirir ve sonucu iki tarafa da yazar.
export function sync(): Promise<void> {
  clearTimeout(pushT); pushT = null;
  if (!sess) return Promise.resolve();
  if (syncing) return syncing.then(() => sync());
  setSync('sync');
  syncing = (async () => {
    try {
      const rows = await api(`/rest/v1/progress?select=data&user_id=eq.${encodeURIComponent(sess!.uid)}`);
      if (rows && rows[0] && rows[0].data) {
        const m = merge(clean(S), clean(rows[0].data));
        if (JSON.stringify(m) !== JSON.stringify(S)) { S = m; localSave(); emit(); }
      }
      await api('/rest/v1/progress', { method: 'POST', headers: { Prefer: 'resolution=merge-duplicates,return=minimal' }, body: JSON.stringify({ user_id: sess!.uid, data: S, updated_at: new Date().toISOString() }) });
      setSync('ok', 'Son senkron: ' + new Date().toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' }));
    } catch (e: any) {
      setSync(sess ? 'err' : 'off', sess ? 'Senkron başarısız: ' + e.message : '');
      console.warn('senkron', e);
    } finally { syncing = null; }
  })();
  return syncing;
}
export async function logout() {
  if (!sess) return;
  // Son değişiklikleri buluta gönder; gönderilemezse kullanıcıya sor, çünkü yerel kopya silinecek.
  await sync();
  if (syncState === 'err' && !confirm('Son değişikliklerin buluta gönderilemedi. Çıkış yaparsan bu tarayıcıdaki gönderilmemiş ilerleme silinir. Yine de çıkılsın mı?')) return;
  try { await api('/auth/v1/logout?scope=local', { method: 'POST' }); } catch {}
  clearLocal();
  setSess(null);
}
export async function deleteAccount() {
  const uid = sess?.uid;
  if (!confirm('Hesabın, buluttaki ilerlemen ve bu tarayıcıdaki verilerin (tekrar kartları, alıştırma kodların) kalıcı olarak silinecek. Bu işlem geri alınamaz. Devam edilsin mi?')) return;
  try { await api('/rest/v1/rpc/delete_me', { method: 'POST', body: '{}' }); clearLocal(uid); syncMsg = ''; alert('Hesabın ve bütün verilerin silindi.'); setSess(null); }
  catch (e: any) { alert('Silinemedi: ' + e.message); }
}

/* ---------------- başlatma ---------------- */
let started = false;
export function start() {
  if (!isBrowser || started) return; started = true;
  load(); emit();
  // Başka sekmedeki değişiklikleri yansıt.
  addEventListener('storage', (e) => { if (e.key === KEY || e.key === AKEY) { load(); emit(); if (e.key === AKEY && !sess) toLogin(); } });
  // Sekme gizlenirken bekleyen değişikliği hemen gönder.
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden' && pushT && sess && Date.now() < sess.exp - 60e3) {
      clearTimeout(pushT); pushT = null;
      fetch(SB_URL + '/rest/v1/progress', { method: 'POST', keepalive: true, headers: { apikey: SB_KEY, Authorization: 'Bearer ' + sess.at, 'Content-Type': 'application/json', Prefer: 'resolution=merge-duplicates,return=minimal' }, body: JSON.stringify({ user_id: sess.uid, data: S, updated_at: new Date().toISOString() }) }).catch(() => {});
    }
  });
  // GitHub'dan dönüş (?code=...): adresi temizle, kodu oturuma çevir, kaldığın sayfaya dön.
  const q = new URLSearchParams(location.search), hq = new URLSearchParams(location.hash.slice(1));
  const code = q.get('code'), err = q.get('error_description') || hq.get('error_description');
  (async () => {
    if (code || err) {
      let st: any = {}; try { st = JSON.parse(sessionStorage.getItem(PKEY) || '{}'); } catch {}
      sessionStorage.removeItem(PKEY);
      history.replaceState(null, '', location.pathname);
      if (code && st.v) {
        try {
          const s = await tokenReq('pkce', { auth_code: code, code_verifier: st.v });
          // Bu tarayıcıdaki yerel ilerleme başka bir hesaba aitse yeni hesaba karıştırılmaz.
          const owner = localStorage.getItem(OKEY);
          if (owner && owner !== s.uid) { S = empty(); localSave(); emit(); }
          migrateLocal(s.uid);
          setSess(s);
        }
        catch (e: any) { alert('Giriş tamamlanamadı: ' + e.message); }
      } else if (err) alert('Giriş başarısız: ' + err);
      if (!sess) { toLogin(); return; }
      await sync();
      const next = safeNext(st.next || null);
      if (next !== location.pathname) location.replace(next);
      return;
    }
    if (sess) sync();
  })();
}

/* ---------------- türetilmiş istatistikler ---------------- */
const dayKey = (ms: number) => { const d = new Date(ms); return `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`; };
export function activityDays(s: State) {
  const m = new Map<string, number>();
  for (const v of Object.values(s.t)) m.set(dayKey(v), (m.get(dayKey(v)) || 0) + 1);
  return m;
}
export function streak(s: State) {
  const days = activityDays(s); let n = 0; const d = new Date();
  if (!days.has(dayKey(d.getTime()))) d.setDate(d.getDate() - 1); // bugün henüz çalışmadıysan seri dünden sayılır
  while (days.has(dayKey(d.getTime()))) { n++; d.setDate(d.getDate() - 1); }
  return n;
}
export function lastSeven(s: State) {
  const days = activityDays(s), out: { label: string; n: number; today: boolean }[] = [];
  const names = ['Paz', 'Pzt', 'Sal', 'Çar', 'Per', 'Cum', 'Cmt'];
  for (let i = 6; i >= 0; i--) {
    const d = new Date(); d.setDate(d.getDate() - i);
    out.push({ label: names[d.getDay()], n: days.get(dayKey(d.getTime())) || 0, today: i === 0 });
  }
  return out;
}
