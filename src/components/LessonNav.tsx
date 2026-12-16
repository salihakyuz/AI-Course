import { useProgress, useHydrated } from '../lib/hooks';
import { setDone } from '../lib/progress';
import Icon from './Icon';

type L = { id: string; title: string; href: string; n: number; minutes: number };

// Ders listesi: tamamlanan, şimdiki ve sıradaki dersler.
export function Outline({ lessons, current, modNo, extra = [] }: { lessons: L[]; current: string; modNo: number; extra?: { t: string; h: string; i: string }[] }) {
  const s = useProgress();
  return (
    <nav className="lesson-list" aria-label="Modülün dersleri">
      {lessons.map((l) => {
        const cur = l.id === current, d = s.done[l.id];
        return (
          <a key={l.id} className="lesson-link" href={l.href} aria-current={cur ? 'page' : undefined}>
            <Icon name={d ? 'check' : cur ? 'current' : 'circle'} size={18} className={'status-ico ' + (d ? 'done' : cur ? 'cur' : '')} />
            <span>{modNo}.{l.n} {l.title}</span>
          </a>
        );
      })}
      {extra.map((x) => <a key={x.h} className="lesson-link" href={x.h}><Icon name={x.i} size={18} className="status-ico" /><span>{x.t}</span></a>)}
    </nav>
  );
}

export function StepBar({ ids, current }: { ids: string[]; current: string }) {
  const s = useProgress();
  return <span className="steps" aria-hidden="true">{ids.map((id) => <i key={id} className={s.done[id] ? 'd' : id === current ? 'c' : ''} />)}</span>;
}

// "Tamamlandı" düğmesi ve sonraki derse geçiş.
export function DoneButton({ id, next, nextLabel }: { id: string; next?: string; nextLabel?: string }) {
  const s = useProgress();
  const ready = useHydrated();
  const d = !!s.done[id];
  return (
    <div className="row" style={{ flexWrap: 'wrap' }}>
      <button type="button" className={'btn ' + (d ? 'btn-secondary' : 'btn-primary')} disabled={!ready} onClick={() => setDone(id, !d)} aria-pressed={d}>
        <Icon name={d ? 'check' : 'circle'} size={18} />{d ? 'Tamamlandı' : 'Dersi tamamladım'}
      </button>
      {next && <a className="btn btn-secondary" href={next} onClick={() => { if (!d) setDone(id, true); }}>{nextLabel || 'Sonraki ders'}<Icon name="arrow" size={16} /></a>}
    </div>
  );
}

// Modül sayfasındaki ders listesi (durum ve süre ile).
export function ModuleLessons({ lessons, modNo }: { lessons: L[]; modNo: number }) {
  const s = useProgress();
  const firstOpen = lessons.find((l) => !s.done[l.id])?.id;
  return (
    <div className="lesson-list">
      {lessons.map((l) => {
        const d = s.done[l.id], cur = l.id === firstOpen;
        return (
          <a key={l.id} className="lesson-link" href={l.href}>
            <Icon name={d ? 'check' : cur ? 'current' : 'circle'} size={20} className={'status-ico ' + (d ? 'done' : cur ? 'cur' : '')} />
            <span><b style={{ fontWeight: 500 }}>{modNo}.{l.n}</b> {l.title}</span>
            <span className="meta">{s.ex[l.id] ? '✓ alıştırma · ' : ''}~{l.minutes} dk</span>
          </a>
        );
      })}
    </div>
  );
}

export function ModuleProgress({ ids, quizKey, track = 'ai' }: { ids: string[]; quizKey: string; track?: string }) {
  const s = useProgress();
  const d = ids.filter((id) => s.done[id]).length, p = Math.round((d / ids.length) * 100), q = s.quiz[quizKey];
  return (
    <div className="stack" style={{ gap: 8 }}>
      <div className="row" style={{ justifyContent: 'space-between' }}><span className="muted small">{d}/{ids.length} ders</span><b>%{p}</b></div>
      <div className={'bar' + (track === 'mcp' ? ' mcp' : '')}><i style={{ width: p + '%' }} /></div>
      <span className="faint small">Sınav: {q == null ? 'henüz çözülmedi' : `en iyi %${q}`}</span>
    </div>
  );
}
