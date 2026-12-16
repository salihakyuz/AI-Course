import { useState } from 'react';

const C = ['güzel', 'sıcak', 'soğuk', 'yağmurlu', 'kötü', 'mavi'], LG = [3.2, 2.8, 2.1, 1.5, 1.0, -1.0];

export default function Sampling() {
  const [T, setT] = useState(1), [P, setP] = useState(1), [K, setK] = useState(0);
  const [last, setLast] = useState<{ w: string; p: number } | null>(null);
  const z = LG.map((l) => l / T), mx = Math.max(...z), e = z.map((v) => Math.exp(v - mx)), s = e.reduce((a, b) => a + b, 0), p = e.map((v) => v / s);
  const ord = p.map((_, i) => i).sort((a, b) => p[b] - p[a]);
  const keep = new Set<number>(); let cum = 0;
  ord.forEach((i, r) => { if (K && r >= K) return; if (cum < P - 1e-9 || keep.size === 0) { keep.add(i); cum += p[i]; } });
  const ks = [...keep].reduce((a, i) => a + p[i], 0), f = p.map((v, i) => (keep.has(i) ? v / ks : 0));
  const H = -f.reduce((a, v) => a + (v > 0 ? v * Math.log2(v) : 0), 0);
  const sample = () => { let r = Math.random(), k = ord[0]; for (const i of ord) { r -= f[i]; if (r <= 0) { k = i; break; } } setLast({ w: C[k], p: f[k] }); };
  return (
    <div className="demo">
      <h3>Etkileşimli: temperature, top-k ve top-p</h3>
      <p className="muted small" style={{ margin: 0 }}>Bağlam: <b>"Bugün hava çok …"</b>. Logitler örnek değerlerdir; olasılıklar gerçek softmax ile hesaplanır. Soluk çubuklar örneklemeden çıkarılan adaylardır.</p>
      <div className="ctl">
        <label>Temperature: <b>{T.toFixed(2)}</b><input type="range" min={0.1} max={2} step={0.05} value={T} onChange={(e) => { setT(+e.target.value); setLast(null); }} /></label>
        <label>Top-p: <b>{P.toFixed(2)}</b><input type="range" min={0.1} max={1} step={0.05} value={P} onChange={(e) => { setP(+e.target.value); setLast(null); }} /></label>
        <label>Top-k<select value={K} onChange={(e) => { setK(+e.target.value); setLast(null); }}><option value={0}>Kapalı</option>{[1, 2, 3, 5].map((k) => <option key={k} value={k}>{k}</option>)}</select></label>
        <button className="btn btn-primary" type="button" onClick={sample}>Bir token örnekle</button>
      </div>
      {ord.map((i) => <div key={i} className={'hbar' + (keep.has(i) ? '' : ' x')}><span>{C[i]}</span><span className="bar"><i style={{ width: f[i] * 100 + '%' }} /></span><span className="mono small">{(f[i] * 100).toFixed(1)}%</span></div>)}
      <p style={{ marginBottom: 0 }} aria-live="polite">{last ? <>Örneklenen: "Bugün hava çok <b style={{ color: 'var(--accent)' }}>{last.w}</b>" (olasılık %{(last.p * 100).toFixed(1)})</> : <span className="muted">{keep.size} aday kaldı · entropi {H.toFixed(2)} bit</span>}</p>
    </div>
  );
}
