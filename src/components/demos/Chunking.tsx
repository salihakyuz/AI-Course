import { useState } from 'react';

const TEXT = "Yıllık ücretli izin hakkı, işçinin işyerinde deneme süresi de içinde olmak üzere en az bir yıl çalışmış olması şartıyla doğar. Hizmet süresi bir yıldan beş yıla kadar olanlara on dört günden, beş yıldan fazla on beş yıldan az olanlara yirmi günden, on beş yıl ve daha fazla olanlara yirmi altı günden az izin verilemez. Ancak on sekiz ve daha küçük yaştaki işçilerle elli ve daha yukarı yaştaki işçilere verilecek yıllık ücretli izin süresi yirmi günden az olamaz. Yıllık izin süreleri iş sözleşmeleri ve toplu iş sözleşmeleri ile artırılabilir. İzin, işveren tarafından bölünemez; ancak taraflar anlaşarak izni bir bölümü on günden aşağı olmamak üzere en çok üçe bölebilir.";
const COLS = ['#5B4CF5', '#0B7FC4', '#0E9F6E', '#C77700', '#DC3B47', '#7A2BBF'];

function chunk(t: string, size: number, ov: number) {
  const out: string[] = []; let i = 0;
  while (i < t.length && out.length < 200) {
    let end = Math.min(i + size, t.length);
    if (end < t.length) { const sp = t.lastIndexOf(' ', end); if (sp > i + size * 0.5) end = sp; }
    out.push(t.slice(i, end).trim());
    if (end >= t.length) break;
    let ni = end - ov;
    if (ov > 0) { const sp = t.indexOf(' ', ni); if (sp > -1 && sp < end) ni = sp + 1; }
    i = ni > i ? ni : end;
  }
  return out;
}

export default function Chunking() {
  const [text, setText] = useState(TEXT), [size, setSize] = useState(220), [ov, setOv] = useState(40);
  const o = Math.min(ov, size - 10);
  const c = chunk(text.replace(/\s+/g, ' ').trim(), size, o);
  return (
    <div className="demo">
      <h3>Etkileşimli: parça boyutu ve örtüşme</h3>
      <p className="muted small" style={{ margin: '0 0 12px' }}>Metni düzenleyebilir veya kendi metnini yapıştırabilirsin. Parçalar kelime sınırından kesilir; örtüşen kısım bir önceki parçanın sonundan tekrar başlar.</p>
      <textarea rows={5} value={text} onChange={(e) => setText(e.target.value)} aria-label="Parçalanacak metin" />
      <div className="ctl">
        <label>Parça boyutu: <b>{size}</b> karakter<input type="range" min={80} max={600} step={10} value={size} onChange={(e) => setSize(+e.target.value)} /></label>
        <label>Örtüşme: <b>{o}</b> karakter<input type="range" min={0} max={150} step={5} value={ov} onChange={(e) => setOv(+e.target.value)} /></label>
      </div>
      <b>{c.length} parça · ortalama {c.length ? Math.round(c.reduce((a, x) => a + x.length, 0) / c.length) : 0} karakter</b>
      <div className="chunks">{c.map((x, i) => <div key={i} style={{ borderColor: COLS[i % 6], background: `color-mix(in srgb, ${COLS[i % 6]} 8%, transparent)` }}><small style={{ color: COLS[i % 6] }}>Parça {i + 1} · {x.length} karakter</small>{x}</div>)}</div>
      <p className="muted small" style={{ marginBottom: 0 }}>Örnek metin, yıllık izin düzenlemesini özetleyen eğitim amaçlı bir paragraftır. Dene: boyutu 100'e indirince "yirmi günden az olamaz" cümlesi hangi yaş grubundan bahsettiğini kaybediyor mu?</p>
    </div>
  );
}
