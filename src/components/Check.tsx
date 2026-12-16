import { useState } from 'react';

// Ders içi kontrol sorusu: seçim anında geri bildirim verir, puana sayılmaz.
export default function Check({ q, o, a, e, label = 'Kontrol sorusu' }: { q: string; o: string[]; a: number; e: string; label?: string }) {
  const [sel, setSel] = useState<number | null>(null);
  const done = sel !== null;
  return (
    <div className="check">
      <span className="overline" style={{ color: 'var(--accent)' }}>{label}</span>
      <p className="q">{q}</p>
      {o.map((t, i) => {
        const cls = !done ? '' : i === a ? 'ok' : i === sel ? 'bad' : '';
        return (
          <button key={i} type="button" className={'opt ' + cls} disabled={done} onClick={() => setSel(i)} aria-pressed={sel === i}>
            <span className="dot" />{t}
          </button>
        );
      })}
      {done && (
        <div className={'explain ' + (sel === a ? 'ok' : 'bad')} role="status">
          <b>{sel === a ? 'Doğru. ' : 'Tam değil. '}</b>{e}{' '}
          {sel !== a && <button type="button" className="btn btn-ghost btn-sm" onClick={() => setSel(null)}>Tekrar dene</button>}
        </div>
      )}
    </div>
  );
}
