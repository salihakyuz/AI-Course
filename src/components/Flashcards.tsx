import { useEffect, useMemo, useState } from 'react';
import { useHydrated, useProgress } from '../lib/hooks';
import { dueList, grade, loadSrs, preview, saveSrs, type Card, type Rec } from '../lib/srs';
import Icon from './Icon';

const LABELS = ['Tekrar', 'Zor', 'İyi', 'Kolay'];

export default function Flashcards({ cards, base }: { cards: Card[]; base: string }) {
  const s = useProgress();
  const ready = useHydrated();
  const [srs, setSrs] = useState<Record<string, Rec>>({});
  const [show, setShow] = useState(false);
  const [count, setCount] = useState(0);
  const [queue, setQueue] = useState<Card[] | null>(null);
  useEffect(() => setSrs(loadSrs()), []);
  const d = useMemo(() => dueList(cards, srs, s.done), [cards, srs, s.done]);
  useEffect(() => { if (ready && queue === null && Object.keys(s.done).length >= 0) setQueue(d.list); }, [ready, d.list.length]);
  useEffect(() => {
    const k = (e: KeyboardEvent) => {
      if (!queue?.length || /input|textarea|select/i.test((e.target as HTMLElement).tagName)) return;
      if (e.key === ' ') { e.preventDefault(); setShow(true); }
      else if (show && ['1', '2', '3', '4'].includes(e.key)) rate(+e.key - 1);
    };
    addEventListener('keydown', k); return () => removeEventListener('keydown', k);
  });
  if (!ready || queue === null) return <div className="card flash-card" aria-busy="true" />;
  const card = queue[0];
  function rate(g: number) {
    const n = { ...srs, [card.id]: grade(srs[card.id], g) };
    setSrs(n); saveSrs(n); setShow(false); setCount((c) => c + 1);
    setQueue((q) => { const rest = q!.slice(1); return g === 0 ? [...rest, card] : rest; });
  }
  if (!d.open) return (
    <div className="card empty stack" style={{ alignItems: 'center' }}>
      <Icon name="lock" size={28} />
      <p style={{ margin: 0 }}>Henüz açık kartın yok. Bir modülden en az bir dersi tamamladığında o modülün kartları açılır.</p>
      <a className="btn btn-primary" href={base + 'dersler/'}>Derslere git</a>
    </div>
  );
  if (!card) return (
    <div className="card empty stack" style={{ alignItems: 'center' }}>
      <Icon name="check" size={32} className="status-ico done" />
      <p className="h3" style={{ margin: 0, color: 'var(--text)' }}>Bugünlük bu kadar!</p>
      <p style={{ margin: 0 }}>{count ? `${count} kart tekrar ettin. ` : ''}Sıradaki tekrarlar zamanı gelince burada olacak. {d.open} kart açık.</p>
      <a className="btn btn-secondary" href={base}>Panele dön</a>
    </div>
  );
  return (
    <div className="flash">
      <div className="row" style={{ justifyContent: 'space-between', marginBottom: 12 }}>
        <span className="tag tag-accent">{card.mod}</span>
        <span className="faint small">Kalan: {queue.length} · {srs[card.id] ? 'tekrar' : 'yeni kart'}</span>
      </div>
      <div className="card flash-card">
        <span className="overline">Soru</span>
        <p className="q" style={{ margin: 0 }}>{card.q}</p>
        {show ? (
          <>
            <hr style={{ border: 0, borderTop: '1px solid var(--border)', width: '100%', margin: '8px 0' }} />
            <span className="overline" style={{ color: 'var(--success)' }}>Cevap</span>
            <p className="h3" style={{ margin: 0 }}>{card.a}</p>
            <p className="a" style={{ margin: 0 }}>{card.e}</p>
          </>
        ) : (
          <div><button className="btn btn-primary" type="button" onClick={() => setShow(true)}>Cevabı göster <span className="kbd" style={{ background: 'rgba(255,255,255,.2)', color: '#fff' }}>boşluk</span></button></div>
        )}
      </div>
      {show && (
        <div className="flash-grade" role="group" aria-label="Ne kadar iyi hatırladın?">
          {LABELS.map((l, g) => (
            <button key={l} type="button" className={'btn ' + (g === 0 ? 'btn-secondary' : g === 2 ? 'btn-primary' : 'btn-secondary')} onClick={() => rate(g)}>
              {l}<small>{preview(srs[card.id], g)} · {g + 1}</small>
            </button>
          ))}
        </div>
      )}
      <p className="faint small" style={{ textAlign: 'center', marginTop: 16 }}>Önce kendi cevabını düşün, sonra göster. Ne kadar zorlandığına göre kartın bir sonraki tekrar zamanı belirlenir.</p>
    </div>
  );
}
