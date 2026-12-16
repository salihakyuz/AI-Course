import { useEffect, useRef } from 'react';
import { useAuth, useHydrated } from '../lib/hooks';
import { loginUrl, logout, sync, deleteAccount } from '../lib/progress';

const LBL = { ok: 'Senkronize', sync: 'Senkronize ediliyor…', err: 'Senkron hatası', off: '' } as const;
const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');

export default function AuthMenu() {
  const auth = useAuth();
  const ready = useHydrated();
  const ref = useRef<HTMLDetailsElement>(null);
  useEffect(() => {
    const f = (e: MouseEvent) => { const d = ref.current; if (d?.open && !d.contains(e.target as Node)) d.open = false; };
    document.addEventListener('click', f); return () => document.removeEventListener('click', f);
  }, []);
  if (!ready) return <div className="login-card" aria-hidden="true" style={{ minHeight: 98 }} />;
  if (!auth) return (
    <div className="login-card">
      <span>Derslere erişmek için giriş yap.</span>
      <a className="btn btn-primary btn-sm" href={loginUrl(BASE + '/')}>Giriş yap</a>
    </div>
  );
  return (
    <details className="acct" ref={ref}>
      <summary>
        <span className="avatar">{auth.name.slice(0, 2)}</span>
        <span className="who"><b>{auth.name}</b><small><span className={`sdot ${auth.state}`} aria-hidden="true" />{LBL[auth.state] || 'Yerel'}</small></span>
      </summary>
      <div className="acct-menu">
        <p>{auth.prov && <>{auth.prov} ile giriş yapıldı<br /></>}{auth.msg || LBL[auth.state]}</p>
        <button type="button" onClick={() => sync()}>Şimdi senkronize et</button>
        <a href={`${BASE}/gizlilik/`}>Gizlilik</a>
        <button type="button" onClick={() => logout()}>Çıkış yap</button>
        <button type="button" className="danger" onClick={() => deleteAccount()}>Hesabımı ve bulut verilerimi sil</button>
      </div>
    </details>
  );
}
