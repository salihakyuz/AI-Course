import { useEffect, useMemo, useState } from 'react';
import { useAuth, useHydrated, useProgress } from '../lib/hooks';
import { activityDays, lastSeven, streak, type State } from '../lib/progress';
import { dueList, loadSrs, type Card } from '../lib/srs';
import type { LiteMod } from '../data/catalog';
import Icon from './Icon';

type Props = { ai: LiteMod[]; mcp: LiteMod[]; cards: Card[]; base: string };

const pct = (a: number, b: number) => (b ? Math.round((a / b) * 100) : 0);
const doneIn = (m: LiteMod, s: State) => m.lessons.filter((l) => s.done[l.id]).length;

function longest(s: State) {
  const days = [...activityDays(s).keys()].map((k) => { const [y, m, d] = k.split('-').map(Number); return new Date(y, m, d).getTime(); }).sort((a, b) => a - b);
  let best = 0, cur = 0, prev = 0;
  for (const d of days) { cur = prev && Math.round((d - prev) / 864e5) === 1 ? cur + 1 : 1; best = Math.max(best, cur); prev = d; }
  return best;
}

// Kaldığın yer: en son tamamlanan dersin ardından gelen ilk tamamlanmamış ders.
function resume(mods: LiteMod[], s: State) {
  const flat = mods.filter((m) => !m.soon).flatMap((m) => m.lessons.map((l) => ({ m, l })));
  let last = -1, lastT = 0;
  flat.forEach((x, i) => { const t = s.t['d:' + x.l.id] || 0; if (s.done[x.l.id] && t >= lastT) { lastT = t; last = i; } });
  for (let k = 1; k <= flat.length; k++) { const x = flat[(last + k) % flat.length]; if (!s.done[x.l.id]) return { ...x, fresh: last < 0 }; }
  return null;
}

export default function Dashboard({ ai, mcp, cards, base }: Props) {
  const s = useProgress();
  const auth = useAuth();
  const ready = useHydrated();
  const [srs, setSrs] = useState<Record<string, any>>({});
  useEffect(() => setSrs(loadSrs()), []);

  const all = [...ai, ...mcp];
  const total = ai.reduce((a, m) => a + m.lessons.length, 0);
  const doneAi = ai.reduce((a, m) => a + doneIn(m, s), 0);
  const mcpTotal = mcp.reduce((a, m) => a + m.lessons.length, 0);
  const doneMcp = mcp.reduce((a, m) => a + doneIn(m, s), 0);
  const quizVals = Object.values(s.quiz).filter((v) => v >= 0);
  const avg = quizVals.length ? Math.round(quizVals.reduce((a, b) => a + b, 0) / quizVals.length) : null;
  const week = lastSeven(s);
  const weekN = week.reduce((a, d) => a + d.n, 0);
  const weekAgo = Date.now() - 7 * 864e5;
  const doneWeek = Object.entries(s.t).filter(([k, v]) => k.startsWith('d:') && v > weekAgo && s.done[k.slice(2)]).length;
  const st = streak(s), best = Math.max(st, longest(s));
  const r = useMemo(() => resume(all, s), [s]);
  const rMod = r?.m;
  const rDone = rMod ? doneIn(rMod, s) : 0;
  const isMcp = rMod?.key.startsWith('mcp');
  const due = dueList(cards, srs, s.done);
  const exCount = Object.values(s.ex).filter(Boolean).length;
  const anyProgress = doneAi + doneMcp > 0 || quizVals.length > 0;
  const maxDay = Math.max(1, ...week.map((d) => d.n));
  const modsDone = ai.filter((m) => doneIn(m, s) === m.lessons.length).length;

  const ach = [
    { t: 'İlk adım', s: 'İlk dersi tamamla', on: doneAi + doneMcp > 0, i: 'sparkles' },
    { t: 'Kodla öğren', s: 'Bir kod alıştırmasını geç', on: exCount > 0, i: 'code' },
    { t: 'Sınav geçildi', s: 'Bir modül sınavında %70+', on: quizVals.some((v) => v >= 70), i: 'target' },
    { t: '5 günlük seri', s: '5 gün üst üste çalış', on: best >= 5, i: 'flame' },
    { t: 'Modül bitti', s: 'Bir modülün bütün derslerini bitir', on: modsDone > 0, i: 'trophy' },
    { t: 'MCP kaşifi', s: 'MCP eğitimine başla', on: doneMcp > 0, i: 'plug' },
  ];

  const name = auth?.name;
  return (
    <div className="dash">
      <div className="dash-main">
        <div className="greet">
          <div className="stack" style={{ gap: 4 }}>
            <h1 className="h1">{!ready ? 'Panel' : anyProgress ? `Tekrar hoş geldin${name ? ', ' + name : ''}` : `Hoş geldin${name ? ', ' + name : ''}`}</h1>
            <p className="muted" style={{ margin: 0 }}>
              {!ready ? ' ' : anyProgress
                ? `${total} dersin ${doneAi} tanesini bitirdin${st ? ` · ${st} günlük serin var` : ''}. ${due.list.length ? `Bugün ${due.list.length} tekrar kartın seni bekliyor.` : 'Bugün tekrar edecek kartın yok.'}`
                : 'Matematikten transformer\'a, LLM eğitiminden RAG ve ajanlara uzanan yolculuğa ilk dersle başla.'}
            </p>
          </div>
        </div>

        {r && rMod && (
          <section className="resume" aria-label="Kaldığın yerden devam et" style={isMcp ? { background: 'var(--mcp)' } : undefined}>
            <div className="stack" style={{ gap: 12, position: 'relative', zIndex: 1 }}>
              <span className="overline">{r.fresh ? 'Buradan başla' : 'Kaldığın yerden devam et'}</span>
              <h2 className="h1" style={{ color: '#fff' }}>{rMod.no}.{r.l.n} {r.l.title}</h2>
              <span style={{ opacity: .85, fontSize: 14 }}>{isMcp ? 'MCP · ' : ''}{rMod.short} · Ders {r.l.n}/{rMod.lessons.length} · ~{r.l.minutes} dk</span>
              <div className="bar" style={{ maxWidth: 420 }}><i style={{ width: pct(rDone, rMod.lessons.length) + '%' }} /></div>
              <div><a className="btn btn-secondary" href={r.l.href}>{r.fresh ? 'Derse başla' : 'Derse devam et'}<Icon name="arrow" size={16} /></a></div>
            </div>
            <div className="resume-code" aria-hidden="true">
              {isMcp ? (
                <>{'{\n  "jsonrpc": "2.0",\n  "method": "tools/call",\n  "params": {\n    "name": "hava_durumu",\n    "arguments": {"sehir": "İzmir"}\n  }\n}'}</>
              ) : (
                <><span className="k">def</span>{' attention(Q, K, V):\n    d_k = Q.shape[-1]\n    s = Q @ K.T / np.sqrt(d_k)\n    w = softmax(s, axis=-1)\n    '}<span className="k">return</span>{' w @ V  '}<span className="c"># (T, d_v)</span></>
              )}
            </div>
          </section>
        )}

        <section className="stats" aria-label="İstatistikler">
          <Stat icon="flame" tone="warning" title="Çalışma serisi" value={`${st} gün`} sub={`En uzun: ${best} gün`} />
          <Stat icon="check" tone="success" title="Tamamlanan ders" value={`${doneAi}/${total}`} sub={doneWeek ? `+${doneWeek} bu hafta` : 'Bu hafta henüz yok'} />
          <Stat icon="target" tone="accent" title="Sınav ortalaması" value={avg == null ? '–' : `%${avg}`} sub={`${quizVals.length} sınav${s.exam != null ? ` · final %${s.exam}` : ''}`} />
          <Stat icon="code" tone="mcp" title="Bu hafta" value={`${weekN} etkinlik`} sub={`${exCount} alıştırma geçildi`} />
        </section>

        <section className="card" aria-labelledby="act">
          <div className="row" style={{ justifyContent: 'space-between' }}>
            <h2 className="h3" id="act">Haftalık aktivite</h2>
            <span className="faint small">Son 7 gün · ders, alıştırma, sınav</span>
          </div>
          <div className="chart" role="img" aria-label={`Son yedi günde ${weekN} etkinlik`}>
            {week.map((d, i) => (
              <div key={i} className={'col' + (d.today ? ' today' : '')} title={`${d.label}: ${d.n} etkinlik`}>
                <span className="small" style={{ color: 'var(--text-2)' }}>{d.n || ''}</span>
                <i style={{ height: `${(d.n / maxDay) * 100}%` }} />
                <span>{d.label}</span>
              </div>
            ))}
          </div>
        </section>

        <section className="card" aria-labelledby="mods">
          <div className="row" style={{ justifyContent: 'space-between', marginBottom: 8 }}>
            <h2 className="h3" id="mods">Modül ilerlemesi</h2>
            <a className="btn btn-ghost btn-sm" href={base + 'dersler/'}>Tümü<Icon name="arrow" size={14} /></a>
          </div>
          {ai.map((m) => {
            const d = doneIn(m, s), p = pct(d, m.lessons.length), q = s.quiz[m.quizKey];
            return (
              <a key={m.id} className={'mod-row' + (p === 100 ? ' done' : '')} href={m.href}>
                <span className="mod-no">{p === 100 ? <Icon name="check" size={18} /> : m.no}</span>
                <span style={{ minWidth: 0 }}>
                  <b style={{ fontWeight: 500, display: 'block', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{m.title}</b>
                  <span className="faint small">{d}/{m.lessons.length} ders{q != null ? ` · sınav %${q}` : ''}</span>
                </span>
                <span className={'bar' + (p === 100 ? ' ok' : '')}><i style={{ width: p + '%' }} /></span>
                <span className="pct">%{p}</span>
              </a>
            );
          })}
        </section>
      </div>

      <aside className="dash-side">
        <section className="card stack" aria-labelledby="paths">
          <h2 className="h3" id="paths">Öğrenme yolları</h2>
          <a className="path" href={base + 'dersler/'}>
            <span className="row" style={{ justifyContent: 'space-between' }}><b style={{ fontWeight: 500 }}>Yapay zeka mimarisi</b><span className="small muted">%{pct(doneAi, total)}</span></span>
            <span className="bar"><i style={{ width: pct(doneAi, total) + '%' }} /></span>
            <span className="faint small">9 modül · {total} ders · 10 proje</span>
          </a>
          <a className="path" href={base + 'mcp/'}>
            <span className="row" style={{ justifyContent: 'space-between' }}><b style={{ fontWeight: 500 }}>MCP ile ajan geliştirme</b><span className="tag tag-mcp">Yeni</span></span>
            <span className="bar mcp"><i style={{ width: pct(doneMcp, mcpTotal) + '%' }} /></span>
            <span className="faint small">6 modül · Modül 1 yayında · %{pct(doneMcp, mcpTotal)}</span>
          </a>
        </section>

        <section className="card stack" aria-labelledby="rev">
          <div className="row">
            <span className="icon-box" style={{ background: 'var(--accent-soft)', color: 'var(--accent)' }}><Icon name="cards" /></span>
            <div><h2 className="h3" id="rev">Bugün tekrar et</h2><span className="faint small">Aralıklı tekrar ile kalıcı öğren</span></div>
          </div>
          {due.open ? (
            <>
              <p style={{ margin: 0 }}><b style={{ fontSize: 26 }}>{due.list.length}</b> <span className="muted">kart · {due.due.length} tekrar, {due.fresh.length} yeni</span></p>
              <a className="btn btn-primary" href={base + 'tekrar/'}>{due.list.length ? 'Tekrara başla' : 'Kartlara göz at'}</a>
            </>
          ) : <p className="muted small" style={{ margin: 0 }}>Bir dersi tamamladığında o modülün kartları burada açılır.</p>}
        </section>

        <section className="card" aria-labelledby="achs">
          <h2 className="h3" id="achs" style={{ marginBottom: 8 }}>Başarımlar</h2>
          {ach.map((a) => (
            <div key={a.t} className={'ach' + (a.on ? '' : ' locked')}>
              <span className="icon-box" style={{ width: 34, height: 34, background: a.on ? 'var(--warning-soft)' : 'var(--bg-subtle)', color: a.on ? 'var(--warning)' : 'var(--text-3)' }}><Icon name={a.on ? a.i : 'lock'} size={17} /></span>
              <span><b style={{ fontWeight: 500, fontSize: 14, display: 'block' }}>{a.t}</b><span className="faint small">{a.s}</span></span>
            </div>
          ))}
        </section>
      </aside>
    </div>
  );
}

function Stat({ icon, tone, title, value, sub }: { icon: string; tone: string; title: string; value: string; sub: string }) {
  return (
    <div className="card stat">
      <div className="row">
        <span className="muted small" style={{ fontWeight: 500 }}>{title}</span>
        <span className="icon-box" style={{ width: 34, height: 34, background: `var(--${tone}-soft)`, color: `var(--${tone})` }}><Icon name={icon} size={18} /></span>
      </div>
      <b>{value}</b>
      <span className="faint small">{sub}</span>
    </div>
  );
}
