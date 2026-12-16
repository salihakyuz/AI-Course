import { useEffect, useState } from 'react';
import { setDone, userKey } from '../lib/progress';
import { useProgress } from '../lib/hooks';

// Lab adımları: her adım işaretlenebilir; hepsi bitince ders tamamlandı sayılır.
export default function LabChecklist({ id, steps }: { id: string; steps: string[] }) {
  const key = userKey('ai-kurs-lab:' + id);
  const s = useProgress();
  const [on, setOn] = useState<boolean[]>(() => steps.map(() => false));
  useEffect(() => { try { const v = JSON.parse(localStorage.getItem(key) || '[]'); if (Array.isArray(v)) setOn(steps.map((_, i) => !!v[i])); } catch {} }, []);
  const n = on.filter(Boolean).length;
  const toggle = (i: number) => {
    const next = on.map((v, j) => (j === i ? !v : v));
    setOn(next); try { localStorage.setItem(key, JSON.stringify(next)); } catch {}
    if (next.every(Boolean) && !s.done[id]) setDone(id, true);
  };
  return (
    <div>
      <div className="row" style={{ justifyContent: 'space-between' }}>
        <span className="overline" style={{ color: 'var(--mcp)' }}>Lab ilerlemesi</span>
        <span className={'tag ' + (n === steps.length ? 'tag-success' : 'tag-mcp')}>{n}/{steps.length} adım</span>
      </div>
      <div className="checklist">
        {steps.map((t, i) => (
          <label key={i} className={on[i] ? 'on' : ''}>
            <input type="checkbox" checked={on[i]} onChange={() => toggle(i)} />
            <span dangerouslySetInnerHTML={{ __html: t }} />
          </label>
        ))}
      </div>
      {n === steps.length && <p className="explain ok" style={{ margin: 0 }}><b>Lab tamamlandı.</b> Ders tamamlandı olarak işaretlendi.</p>}
    </div>
  );
}
