import { useState } from 'react';

const T = ['Kedi', 'balığı', 'yedi', 'çünkü', 'o', 'çok', 'açtı'];
const W = [[.55, .10, .20, .03, .05, .02, .05], [.15, .45, .30, .02, .03, .02, .03], [.30, .30, .25, .03, .04, .02, .06], [.05, .05, .30, .35, .10, .05, .10], [.62, .12, .08, .05, .08, .02, .03], [.03, .02, .05, .05, .10, .35, .40], [.35, .05, .10, .08, .22, .12, .08]];
const CAP = ["'Kedi' çoğunlukla kendisine ve yüklemi 'yedi'ye bakıyor.", "'balığı' nesnesi kendisine ve fiile bağlanıyor.", "'yedi' fiili öznesi 'Kedi' ve nesnesi 'balığı' arasında dikkatini paylaştırıyor.", "'çünkü' bağlacı iki yan cümleyi, yani 'yedi' ile kendisini bağlıyor.", "Zamir 'o' dikkatinin büyük kısmını 'Kedi'ye veriyor: model zamirin kime gönderme yaptığını çözüyor (eş gönderim çözümleme).", "'çok' zarfı nitelediği 'açtı'ya bakıyor; ama nedensel maskede gelecekteki 'açtı'yı göremez.", "'açtı' yüklemi öznesini 'o' üzerinden 'Kedi'ye bağlıyor."];

export default function Attention() {
  const [sel, setSel] = useState(4);
  const [causal, setCausal] = useState(false);
  const R = W.map((r, i) => { if (!causal) return r; const m = r.map((v, j) => (j <= i ? v : 0)), s = m.reduce((a, b) => a + b, 0); return m.map((v) => v / s); });
  return (
    <div className="demo">
      <h3>Etkileşimli: attention ağırlıkları</h3>
      <p className="muted small" style={{ margin: 0 }}>Bir token seç: onun sorgusunun (Q) diğer token'ların anahtarlarına (K) ne kadar dikkat ettiğini gör. Ağırlıklar, eğitilmiş modellerde sık görülen davranışı yansıtacak şekilde elle hazırlanmış örneklerdir; her satırın toplamı 1'dir.</p>
      <div className="toks" role="group" aria-label="Sorgu token'ı">{T.map((t, i) => <button key={t} type="button" aria-pressed={i === sel} onClick={() => setSel(i)}>{t}</button>)}</div>
      <label style={{ flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 40 }}>
        <input type="checkbox" checked={causal} onChange={(e) => setCausal(e.target.checked)} style={{ width: 18, height: 18, accentColor: 'var(--accent)' }} />
        Nedensel maskeyi uygula (GPT gibi: gelecekteki token'lar görünmez, satırlar yeniden normalize edilir)
      </label>
      {T.map((t, j) => (
        <div key={t} className={'hbar' + (R[sel][j] === 0 ? ' x' : '')}><span>{t}</span><span className="bar"><i style={{ width: R[sel][j] * 100 + '%' }} /></span><span className="mono small">{(R[sel][j] * 100).toFixed(0)}%</span></div>
      ))}
      <div style={{ overflowX: 'auto' }}>
        <div className="hm" style={{ gridTemplateColumns: `64px repeat(${T.length}, minmax(42px, 1fr))` }} role="img" aria-label="Attention ısı haritası">
          <div />{T.map((t) => <div key={t} style={{ fontWeight: 600 }}>{t}</div>)}
          {R.map((r, i) => [<div key={'h' + i} style={{ fontWeight: 600, justifyItems: 'start', color: i === sel ? 'var(--accent)' : undefined }}>{T[i]}</div>,
            ...r.map((v, j) => <div key={i + '-' + j} style={{ background: `color-mix(in srgb, var(--accent) ${Math.round(v * 140)}%, transparent)`, color: v > .35 ? '#fff' : 'var(--text-2)', outline: i === sel ? '1.5px solid var(--accent)' : undefined }}>{v ? v.toFixed(2) : '·'}</div>)])}
        </div>
      </div>
      <p className="muted small" style={{ marginBottom: 0 }}>Satır = sorgu token'ı, sütun = anahtar token'ı. {CAP[sel]}</p>
    </div>
  );
}
