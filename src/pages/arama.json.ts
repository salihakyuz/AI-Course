import { AI_MODS, MCP_REFS, href } from '../data/catalog';

export function GET() {
  const items = [
    { t: 'Panel', s: 'Durumun ve istatistiklerin', h: href(''), i: 'home' },
    { t: 'Yapay zeka mimarisi', s: '9 modül', h: href('dersler/'), i: 'layers' },
    { t: 'MCP eğitimi', s: '6 modül', h: href('mcp/'), i: 'plug' },
    { t: 'Tekrar kartları', s: 'Aralıklı tekrar', h: href('tekrar/'), i: 'cards' },
    { t: 'Projeler', s: '10 proje', h: href('projeler/'), i: 'folder' },
    { t: 'Final sınavı', s: '20 soru', h: href('sinav/'), i: 'exam' },
    { t: 'Kaynaklar', s: 'Makaleler ve kurslar', h: href('kaynaklar/'), i: 'library' },
    { t: 'Gizlilik', s: 'Hangi veri nerede', h: href('gizlilik/'), i: 'shield' },
    ...[...AI_MODS, ...MCP_REFS].filter((m) => !m.soon).flatMap((m) => [
      { t: `${m.track === 'mcp' ? 'MCP ' : ''}Modül ${m.no}: ${m.title}`, s: 'Modül', h: m.href, i: m.track === 'mcp' ? 'plug' : 'layers' },
      ...m.lessons.map((l) => ({ t: `${m.track === 'mcp' ? 'MCP ' : ''}${m.no}.${l.n} ${l.title}`, s: m.short, h: l.href, i: 'book' })),
    ]),
  ];
  return new Response(JSON.stringify(items), { headers: { 'Content-Type': 'application/json' } });
}
