import { useState } from 'react';

// Tarayıcıda çalışan sahte bir MCP sunucusu: istekleri düzenleyip gönder, gerçek biçimde yanıtları incele.
const V = '2026-07-28';
const META = { 'io.modelcontextprotocol/protocolVersion': V, 'io.modelcontextprotocol/clientInfo': { name: 'ai-akademi-oyun-alani', version: '1.0.0' }, 'io.modelcontextprotocol/clientCapabilities': {} };
const TOOLS = [
  { name: 'hava_durumu', title: 'Hava durumu', description: 'Bir şehrin güncel hava durumunu döndürür', inputSchema: { type: 'object', properties: { sehir: { type: 'string', description: 'Şehir adı' } }, required: ['sehir'] } },
  { name: 'topla', title: 'Toplama', description: 'İki sayıyı toplar', inputSchema: { type: 'object', properties: { a: { type: 'number' }, b: { type: 'number' } }, required: ['a', 'b'] } },
];
const WEATHER: Record<string, string> = { istanbul: '14°C, parçalı bulutlu', izmir: '18°C, güneşli', ankara: '6°C, rüzgârlı', trabzon: '11°C, yağmurlu' };

const PRESETS: [string, any][] = [
  ['server/discover', { jsonrpc: '2.0', id: 1, method: 'server/discover', params: { _meta: META } }],
  ['tools/list', { jsonrpc: '2.0', id: 2, method: 'tools/list', params: { _meta: META } }],
  ['tools/call', { jsonrpc: '2.0', id: 3, method: 'tools/call', params: { name: 'hava_durumu', arguments: { sehir: 'İzmir' }, _meta: META } }],
  ['Eksik argüman', { jsonrpc: '2.0', id: 4, method: 'tools/call', params: { name: 'topla', arguments: { a: 2 }, _meta: META } }],
  ['Bilinmeyen araç', { jsonrpc: '2.0', id: 5, method: 'tools/call', params: { name: 'ucus_ara', arguments: {}, _meta: META } }],
];
const fmt = (o: any) => JSON.stringify(o, null, 2);

function serve(raw: string): any {
  let m: any;
  try { m = JSON.parse(raw); } catch { return { jsonrpc: '2.0', id: null, error: { code: -32700, message: 'Parse error: geçerli bir JSON değil' } }; }
  const id = m?.id ?? null;
  const err = (code: number, message: string) => ({ jsonrpc: '2.0', id, error: { code, message } });
  const ok = (result: any) => ({ jsonrpc: '2.0', id, result: { resultType: 'complete', ...result } });
  if (m?.jsonrpc !== '2.0' || typeof m?.method !== 'string') return err(-32600, 'Invalid Request: jsonrpc "2.0" ve method alanları gerekli');
  const v = m.params?._meta?.['io.modelcontextprotocol/protocolVersion'];
  if (m.method !== 'server/discover' && v && v !== V) return err(-32602, `Unsupported protocol version: ${v}. Desteklenen: ${V}`);
  switch (m.method) {
    case 'server/discover':
      return ok({ supportedVersions: [V], capabilities: { tools: {} }, _meta: { 'io.modelcontextprotocol/serverInfo': { name: 'hava-sunucusu', version: '0.1.0' } }, instructions: 'Hava durumu ve basit hesaplama araçları sunar.', ttlMs: 3600000, cacheScope: 'public' });
    case 'tools/list':
      return ok({ tools: TOOLS, ttlMs: 300000, cacheScope: 'public' });
    case 'tools/call': {
      const { name, arguments: a = {} } = m.params || {};
      if (name === 'hava_durumu') {
        if (typeof a.sehir !== 'string' || !a.sehir) return ok({ content: [{ type: 'text', text: 'sehir (metin) argümanı gerekli.' }], isError: true });
        const k = a.sehir.toLocaleLowerCase('tr').replace('i̇', 'i');
        const w = WEATHER[k.normalize('NFD').replace(/[̀-ͯ]/g, '')] || WEATHER[k];
        return w ? ok({ content: [{ type: 'text', text: `${a.sehir}: ${w}` }] }) : ok({ content: [{ type: 'text', text: `"${a.sehir}" için veri yok. Denenebilecek şehirler: İstanbul, İzmir, Ankara, Trabzon.` }], isError: true });
      }
      if (name === 'topla') {
        if (typeof a.a !== 'number' || typeof a.b !== 'number') return ok({ content: [{ type: 'text', text: 'a ve b sayı olmalı; örnek: {"a": 2, "b": 3}' }], isError: true });
        return ok({ content: [{ type: 'text', text: String(a.a + a.b) }] });
      }
      return err(-32602, `Unknown tool: ${name}`);
    }
    default:
      return err(-32601, `Method not found: ${m.method}`);
  }
}

export default function RpcPlayground() {
  const [req, setReq] = useState(fmt(PRESETS[0][1]));
  const [res, setRes] = useState('');
  let method = '', name = '';
  try { const j = JSON.parse(req); method = j.method || ''; name = j.params?.name || ''; } catch {}
  return (
    <div className="demo">
      <h3>Etkileşimli: JSON-RPC oyun alanı</h3>
      <p className="muted small" style={{ margin: 0 }}>Tarayıcında çalışan küçük bir sahte MCP sunucusu. Hazır isteklerden birini seç veya JSON'u kendin düzenle, sonra gönder. Dene: şehri değiştir, <code>id</code>'yi sil, yöntem adını boz.</p>
      <div className="toks" role="group" aria-label="Hazır istekler">
        {PRESETS.map(([l, o]) => <button key={l} type="button" onClick={() => { setReq(fmt(o)); setRes(''); }}>{l}</button>)}
      </div>
      <div className="term" style={{ margin: '0 0 12px', fontSize: 12 }}>
        <div><span className="p">POST</span> /mcp HTTP/1.1</div>
        <div className="o">MCP-Protocol-Version: {V}</div>
        <div className="o">Mcp-Method: {method || '…'}</div>
        {name && <div className="o">Mcp-Name: {name}</div>}
      </div>
      <div className="rpc">
        <label style={{ gap: 6 }}><span className="overline">İstek</span><textarea value={req} onChange={(e) => setReq(e.target.value)} spellCheck={false} aria-label="JSON-RPC isteği" /></label>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}><span className="overline">Yanıt</span><pre aria-live="polite">{res || '// "Gönder" ile isteği sunucuya yolla'}</pre></div>
      </div>
      <div className="row" style={{ marginTop: 12 }}><button className="btn btn-mcp" type="button" onClick={() => setRes(fmt(serve(req)))}>Gönder</button>
        {res && <span className="small muted">{res.includes('"error"') ? 'Protokol hatası (JSON-RPC error)' : res.includes('"isError": true') ? 'Araç hatası (isError: true)' : 'Başarılı yanıt'}</span>}</div>
    </div>
  );
}
