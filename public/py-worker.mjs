// Pyodide çalışanı: kullanıcının Python kodunu ve testleri ana iş parçacığını kilitlemeden çalıştırır.
import { loadPyodide } from 'https://cdn.jsdelivr.net/pyodide/v314.0.8/full/pyodide.mjs';

const HARNESS = `
import json as _json
_r = []
for _n, _f in list(globals().items()):
    if _n.startswith('test_') and callable(_f):
        _d = (_f.__doc__ or '').strip()
        try:
            _f(); _r.append([_n, True, '', _d])
        except AssertionError as _e:
            _r.append([_n, False, str(_e), _d])
        except Exception as _e:
            _r.append([_n, False, type(_e).__name__ + ': ' + str(_e), _d])
_json.dumps(_r)
`;

let py = null;
const ready = (async () => {
  self.postMessage({ type: 'status', msg: 'Python yükleniyor (ilk seferde ~10 MB)…' });
  py = await loadPyodide();
  self.postMessage({ type: 'ready' });
  return py;
})();

// Python hata metninden çalışanın iç satırlarını ayıklar, kullanıcı koduyla ilgili kısmı bırakır.
const tidy = (m) => {
  const lines = String(m).split('\n');
  const i = lines.findIndex((l) => l.includes('File "<exec>"'));
  return (i >= 0 ? lines.slice(i) : lines.slice(-6)).join('\n').replace(/File "<exec>", /g, '').trim();
};

self.onmessage = async ({ data }) => {
  const { id, code, tests, packages = [] } = data;
  const p = await ready;
  const out = [];
  p.setStdout({ batched: (s) => out.push(s) });
  p.setStderr({ batched: (s) => out.push(s) });
  try {
    if (packages.length) { self.postMessage({ type: 'status', msg: 'Paketler yükleniyor: ' + packages.join(', ') }); await p.loadPackage(packages, { messageCallback: () => {} }); }
    self.postMessage({ type: 'status', msg: 'Çalışıyor…' });
    const ns = p.globals.get('dict')();
    try { await p.runPythonAsync(code, { globals: ns }); }
    catch (e) { self.postMessage({ type: 'result', id, stdout: out.join('\n'), error: tidy(e.message), tests: [] }); ns.destroy(); return; }
    let res = [];
    if (tests) {
      await p.runPythonAsync(tests, { globals: ns });
      res = JSON.parse(await p.runPythonAsync(HARNESS, { globals: ns }));
    }
    ns.destroy();
    self.postMessage({ type: 'result', id, stdout: out.join('\n'), error: '', tests: res });
  } catch (e) {
    self.postMessage({ type: 'result', id, stdout: out.join('\n'), error: tidy(e.message), tests: [] });
  }
};
