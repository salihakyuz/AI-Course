import { useCallback, useEffect, useRef, useState } from 'react';
import CodeMirror from '@uiw/react-codemirror';
import { python } from '@codemirror/lang-python';
import { keymap, EditorView } from '@codemirror/view';
import { Prec } from '@codemirror/state';
import { setEx, userKey } from '../lib/progress';
import { useProgress } from '../lib/hooks';
import Icon from './Icon';

export type Exercise = { id: string; file: string; task: string; starter: string; tests: string; solution: string; hint: string; packages?: string[] };
type TestRow = [string, boolean, string, string];
type Result = { stdout: string; error: string; tests: TestRow[] };

const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');
let worker: Worker | null = null, ready = false;
const listeners = new Set<(d: any) => void>();
function getWorker() {
  if (!worker) {
    worker = new Worker(`${BASE}/py-worker.mjs`, { type: 'module' });
    worker.onmessage = (e) => { if (e.data.type === 'ready') ready = true; listeners.forEach((f) => f(e.data)); };
    worker.onerror = () => listeners.forEach((f) => f({ type: 'result', stdout: '', error: 'Python ortamı yüklenemedi. İnternet bağlantını kontrol edip sayfayı yenile.', tests: [] }));
  }
  return worker;
}
function killWorker() { worker?.terminate(); worker = null; ready = false; }

const theme = EditorView.theme({ '&': { color: '#E4E8F5', backgroundColor: '#0E1222' }, '.cm-content': { caretColor: '#fff' }, '.cm-activeLine': { backgroundColor: 'rgba(255,255,255,.03)' }, '.cm-activeLineGutter': { backgroundColor: 'transparent', color: '#A8B0C6' }, '&.cm-focused .cm-selectionBackground, .cm-selectionBackground': { backgroundColor: 'rgba(125,112,255,.35) !important' } }, { dark: true });

export default function CodeExercise({ ex }: { ex: Exercise }) {
  const key = userKey('ai-kurs-code:' + ex.id);
  const s = useProgress();
  const [code, setCode] = useState(ex.starter);
  const [tab, setTab] = useState<'code' | 'tests' | 'solution'>('code');
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState('');
  const [res, setRes] = useState<Result | null>(null);
  const [hint, setHint] = useState(false);
  const [fails, setFails] = useState(0);
  const runId = useRef(0);
  useEffect(() => { try { const c = localStorage.getItem(key); if (c) setCode(c); } catch {} }, []);
  useEffect(() => { const t = setTimeout(() => { try { localStorage.setItem(key, code); } catch {} }, 400); return () => clearTimeout(t); }, [code]);

  const run = useCallback(() => {
    if (busy) return;
    const id = ++runId.current;
    setBusy(true); setRes(null); setStatus(ready ? 'Çalışıyor…' : 'Python yükleniyor (ilk seferde ~10 MB)…');
    let timer: any = null;
    const arm = () => { clearTimeout(timer); timer = setTimeout(() => { done(); killWorker(); setRes({ stdout: '', error: 'Süre doldu (10 sn). Kodunda sonsuz döngü olabilir; Python ortamı yeniden başlatıldı.', tests: [] }); }, 10000); };
    const on = (d: any) => {
      if (d.type === 'status') setStatus(d.msg);
      if (d.type === 'ready') arm();
      if (d.type === 'result' && (d.id === id || d.id === undefined)) {
        done(); setRes(d);
        const all = d.tests.length > 0 && !d.error && d.tests.every((t: TestRow) => t[1]);
        if (all) setEx(ex.id); else setFails((f) => f + 1);
      }
    };
    const done = () => { clearTimeout(timer); listeners.delete(on); setBusy(false); setStatus(''); };
    listeners.add(on);
    const w = getWorker();
    if (ready) arm();
    w.postMessage({ id, code, tests: ex.tests, packages: ex.packages || [] });
  }, [busy, code, ex]);

  const keys = Prec.highest(keymap.of([{ key: 'Mod-Enter', run: () => { run(); return true; } }]));
  const passed = res?.tests.filter((t) => t[1]).length || 0;
  const total = res?.tests.length || 0;
  const solved = !!s.ex[ex.id];

  return (
    <div className="ex" aria-label="Kod alıştırması">
      <div className="ex-tabs" role="tablist">
        <button className="ex-tab" role="tab" aria-selected={tab === 'code'} onClick={() => setTab('code')}><Icon name="code" size={14} />{ex.file}</button>
        <button className="ex-tab" role="tab" aria-selected={tab === 'tests'} onClick={() => setTab('tests')}><Icon name="check" size={14} />testler.py</button>
        {(solved || fails >= 2) && <button className="ex-tab" role="tab" aria-selected={tab === 'solution'} onClick={() => setTab('solution')}><Icon name="bulb" size={14} />çözüm</button>}
        <span className="info">Python · Pyodide · tarayıcında çalışır</span>
      </div>
      <div className="ex-task"><span dangerouslySetInnerHTML={{ __html: ex.task }} />{solved && <span className="tag tag-success" style={{ marginLeft: 8 }}>Geçildi</span>}</div>
      <div className="ex-editor">
        {tab === 'code' && <CodeMirror value={code} onChange={setCode} theme={theme} extensions={[python(), keys]} basicSetup={{ foldGutter: false, highlightActiveLine: true }} aria-label="Python kodu" />}
        {tab === 'tests' && <CodeMirror value={ex.tests.trim()} theme={theme} extensions={[python()]} editable={false} basicSetup={{ foldGutter: false }} />}
        {tab === 'solution' && <CodeMirror value={ex.solution.trim()} theme={theme} extensions={[python()]} editable={false} basicSetup={{ foldGutter: false }} />}
      </div>
      <div className="ex-actions">
        <button className="btn btn-primary" type="button" onClick={run} disabled={busy}><Icon name="play" size={14} />{busy ? 'Çalışıyor…' : 'Çalıştır ve test et'}</button>
        <button className="btn btn-dark" type="button" onClick={() => { if (confirm('Kodun başlangıç hâline dönsün mü?')) { setCode(ex.starter); setRes(null); setTab('code'); } }}><Icon name="reset" size={15} />Sıfırla</button>
        <button className="btn btn-dark" type="button" onClick={() => setHint((h) => !h)} aria-expanded={hint}><Icon name="bulb" size={15} />İpucu</button>
        <span className="hint">Ctrl/⌘ + Enter</span>
      </div>
      <div className="ex-out" aria-live="polite">
        <div className="row"><span className="overline">Test sonuçları</span>
          {res && !res.error && total > 0 && <span className={'tag ' + (passed === total ? 'tag-success' : 'tag-warning')}>{passed}/{total} geçti</span>}
          {res?.error && <span className="tag tag-danger">Hata</span>}
        </div>
        {!res && !busy && <div className="note">Kodu yazıp "Çalıştır ve test et" düğmesine bas. Testler, fonksiyonunun beklenen şekilde davranıp davranmadığını kontrol eder.</div>}
        {busy && <div className="note">{status}</div>}
        {res?.tests.map((t) => (
          <div key={t[0]} className={'t ' + (t[1] ? 'ok' : 'bad')}>{t[1] ? '✓' : '✗'} {t[3] || t[0]}{!t[1] && t[2] ? ` — ${t[2]}` : ''}</div>
        ))}
        {res?.error && <pre style={{ color: '#F2626C' }}>{res.error}</pre>}
        {res?.stdout && <><div className="note">Çıktı</div><pre>{res.stdout}</pre></>}
        {res && total > 0 && passed === total && !res.error && <div className="note" style={{ color: '#34C48D' }}>Harika! Bütün testler geçti. İlerlemene kaydedildi.</div>}
        {hint && <div className="note" style={{ color: '#F0A93B' }}>İpucu: <span dangerouslySetInnerHTML={{ __html: ex.hint }} /></div>}
        {fails >= 2 && !solved && tab !== 'solution' && <div className="note">Takıldıysan "çözüm" sekmesinden örnek çözüme bakabilirsin; ama önce ipucunu dene.</div>}
      </div>
    </div>
  );
}
