import { useProgress, useHydrated } from '../lib/hooks';
import { setProj } from '../lib/progress';
const ST: Record<string, string> = { '': 'Başlamadım', devam: 'Devam ediyor', bitti: 'Bitti' };
export default function ProjStatus({ id }: { id: string }) {
  const s = useProgress(); const ready = useHydrated();
  const v = s.proj[id] || '';
  return (
    <label className="row small muted" style={{ marginTop: 'auto', paddingTop: 12 }}>
      Durum
      <select className="field" value={v} disabled={!ready} onChange={(e) => setProj(id, e.target.value)}>{Object.entries(ST).map(([k, t]) => <option key={k} value={k}>{t}</option>)}</select>
      {v && <span className={'tag ' + (v === 'bitti' ? 'tag-success' : 'tag-warning')}>{ST[v]}</span>}
    </label>
  );
}
