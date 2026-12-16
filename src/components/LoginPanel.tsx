import { useEffect, useState } from 'react';
import { login, safeNext, type Provider } from '../lib/progress';
import Icon from './Icon';

const Google = () => (
  <svg width="18" height="18" viewBox="0 0 48 48" aria-hidden="true">
    <path fill="#FFC107" d="M43.6 20.1H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 8 3l5.7-5.7C34 6.1 29.3 4 24 4 13 4 4 13 4 24s9 20 20 20 20-9 20-20c0-1.3-.1-2.6-.4-3.9z" />
    <path fill="#FF3D00" d="m6.3 14.7 6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 8 3l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z" />
    <path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44z" />
    <path fill="#1976D2" d="M43.6 20.1H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.6-.4-3.9z" />
  </svg>
);

export default function LoginPanel({ base }: { base: string }) {
  const [busy, setBusy] = useState<Provider | null>(null);
  const [next, setNext] = useState(base);
  useEffect(() => {
    const n = safeNext(new URLSearchParams(location.search).get('next'));
    // Zaten giriş yapılmışsa doğrudan derslere geç.
    try { if (JSON.parse(localStorage.getItem('ai-kurs-auth') || 'null')?.rt) { location.replace(n); return; } } catch {}
    setNext(n);
  }, []);
  const go = (p: Provider) => {
    setBusy(p);
    login(p, next).catch((e) => { setBusy(null); alert('Giriş başlatılamadı: ' + e.message); });
  };
  return (
    <div className="stack" style={{ gap: 10 }}>
      <button className="btn btn-oauth" type="button" disabled={!!busy} onClick={() => go('google')}>
        <Google />{busy === 'google' ? 'Google\'a yönlendiriliyor…' : 'Google ile devam et'}
      </button>
      <button className="btn btn-oauth" type="button" disabled={!!busy} onClick={() => go('github')}>
        <Icon name="github" size={18} />{busy === 'github' ? 'GitHub\'a yönlendiriliyor…' : 'GitHub ile devam et'}
      </button>
    </div>
  );
}
