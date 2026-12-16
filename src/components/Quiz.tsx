import { useMemo, useState } from 'react';
import { setExam, setQuiz } from '../lib/progress';
import { useProgress } from '../lib/hooks';

type Q = { q: string; o: string[]; a: number; e: string };

// Modül sınavı (pass=70) veya final sınavı (pass=75, havuzdan rastgele 20 soru).
export default function Quiz({ qs, quizKey, pass = 70, pool = 0 }: { qs: Q[]; quizKey: string; pass?: number; pool?: number }) {
  const s = useProgress();
  const [seed, setSeed] = useState(0);
  const list = useMemo(() => {
    if (!pool) return qs;
    if (!seed) return [];
    const p = [...qs];
    for (let i = p.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [p[i], p[j]] = [p[j], p[i]]; }
    return p.slice(0, pool);
  }, [qs, pool, seed]);
  const [ans, setAns] = useState<Record<number, number>>({});
  const [graded, setGraded] = useState(false);
  const best = quizKey === 'final' ? s.exam : s.quiz[quizKey];
  const ok = list.filter((q, i) => ans[i] === q.a).length;
  const score = list.length ? Math.round((ok / list.length) * 100) : 0;
  const reset = () => { setAns({}); setGraded(false); };

  if (pool && !seed) return (
    <div className="row" style={{ flexWrap: 'wrap' }}>
      <button className="btn btn-primary" type="button" onClick={() => { setSeed(Date.now()); reset(); }}>Yeni sınav başlat</button>
      <span className="muted small">En iyi skorun: {best == null ? 'henüz yok' : `%${best}`}</span>
    </div>
  );
  return (
    <div>
      {list.map((q, i) => (
        <div className="quiz-q" key={seed + '-' + i}>
          <p className="q" style={{ fontWeight: 500, margin: '0 0 8px' }}>{i + 1}. {q.q}</p>
          {q.o.map((t, j) => {
            const cls = graded ? (j === q.a ? 'ok' : ans[i] === j ? 'bad' : '') : ans[i] === j ? 'sel' : '';
            return <button key={j} type="button" className={'opt ' + cls} disabled={graded} aria-pressed={ans[i] === j} onClick={() => setAns({ ...ans, [i]: j })}><span className="dot" />{t}</button>;
          })}
          {graded && <div className={'explain ' + (ans[i] === q.a ? 'ok' : 'bad')}><b>{ans[i] === q.a ? 'Doğru.' : ans[i] == null ? 'Boş bırakıldı.' : 'Yanlış.'}</b> {q.e}</div>}
        </div>
      ))}
      <div className="row" style={{ marginTop: 24, flexWrap: 'wrap' }}>
        {!graded ? (
          <button className="btn btn-primary" type="button" onClick={() => {
            setGraded(true);
            if (quizKey === 'final') setExam(score); else setQuiz(quizKey, score);
          }}>Cevapları kontrol et ({Object.keys(ans).length}/{list.length})</button>
        ) : (
          <>
            <span className={'score tag ' + (score >= pass ? 'tag-success' : 'tag-danger')}>{ok}/{list.length} · %{score} · {score >= pass ? 'Geçtin' : 'Tekrar et'}</span>
            <button className="btn btn-secondary" type="button" onClick={() => { reset(); if (pool) setSeed(Date.now()); scrollTo({ top: 0 }); }}>{pool ? 'Yeni sınav' : 'Yeniden çöz'}</button>
          </>
        )}
        <span className="muted small">Geçme notu %{pass}{best != null ? ` · en iyi: %${best}` : ''}</span>
      </div>
    </div>
  );
}
