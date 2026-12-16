// İki eğitimi (AI mimarisi ve MCP) tek bir yapıda toplar; sayfalar ve istemci bileşenleri buradan beslenir.
import { MODS, EXAMX, PROJ, RES } from './course.js';
import { MCP_MODS } from './mcp.js';

export { MODS, EXAMX, PROJ, RES, MCP_MODS };

export const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');
export const href = (p = '') => `${BASE}/${p.replace(/^\//, '')}`;

export type Question = { q: string; o: string[]; a: number; e: string };
export type LessonRef = {
  id: string;          // ilerleme kimliği: "transformer-1", "mcp-giris-0"
  track: 'ai' | 'mcp';
  mod: string;         // modül kimliği
  modNo: number;
  idx: number;         // 0 tabanlı
  n: number;           // 1 tabanlı (adres ve gösterim)
  title: string;
  href: string;
  minutes: number;
  lab?: boolean;
};
export type ModRef = {
  id: string; key: string; track: 'ai' | 'mcp'; no: number; title: string; short: string;
  href: string; lessons: LessonRef[]; quizKey: string; soon?: boolean; meta?: string; desc?: string;
};

const words = (h = '') => h.replace(/<[^>]+>/g, ' ').split(/\s+/).filter(Boolean).length;

export const AI_MODS: ModRef[] = MODS.map((m: any) => ({
  id: m.id, key: m.id, track: 'ai', no: m.no, title: m.t, short: m.short, quizKey: m.id,
  href: href(`dersler/${m.id}/`), desc: m.goal,
  lessons: m.L.map((L: any, i: number) => ({
    id: `${m.id}-${i}`, track: 'ai', mod: m.id, modNo: m.no, idx: i, n: i + 1, title: L.t,
    href: href(`dersler/${m.id}/${i + 1}/`),
    minutes: Math.max(5, Math.round(words(L.h) / 150 + (L.c || []).length * 4)),
  })),
}));

export const MCP_REFS: ModRef[] = MCP_MODS.map((m: any) => ({
  id: m.id, key: `mcp-${m.id}`, track: 'mcp', no: m.no, title: m.t, short: m.short, quizKey: `mcp-${m.id}`,
  href: href(`mcp/${m.id}/`), soon: m.soon, meta: m.meta, desc: m.d,
  lessons: m.L.map((L: any, i: number) => ({
    id: `mcp-${m.id}-${i}`, track: 'mcp', mod: m.id, modNo: m.no, idx: i, n: i + 1, title: L.t,
    href: href(`mcp/${m.id}/${i + 1}/`), minutes: L.min, lab: !!L.lab,
  })),
}));

export const ALL_LESSONS: LessonRef[] = [...AI_MODS, ...MCP_REFS].flatMap((m) => m.lessons);

// İstemci bileşenlerine gönderilecek hafif özet (ders gövdeleri olmadan).
export const lite = (mods: ModRef[]) =>
  mods.map((m) => ({
    id: m.id, key: m.key, track: m.track, no: m.no, title: m.title, short: m.short, href: m.href, quizKey: m.quizKey, soon: !!m.soon,
    lessons: m.lessons.map((l) => ({ id: l.id, title: l.title, href: l.href, n: l.n, minutes: l.minutes })),
  }));
export type LiteMod = ReturnType<typeof lite>[number];

// Tekrar kartları: her modül sorusu bir karta dönüşür (soru → doğru cevap + açıklama).
export function quizCards() {
  const out: { id: string; mod: string; lessonIds: string[]; q: string; a: string; e: string }[] = [];
  for (const m of MODS as any[]) m.Q.forEach((q: Question, i: number) =>
    out.push({ id: `${m.id}-q${i}`, mod: `${m.no}. ${m.short}`, lessonIds: m.L.map((_: any, j: number) => `${m.id}-${j}`), q: q.q, a: q.o[q.a], e: q.e }));
  for (const m of MCP_MODS as any[]) (m.Q || []).forEach((q: Question, i: number) =>
    out.push({ id: `mcp-${m.id}-q${i}`, mod: `MCP · ${m.short}`, lessonIds: m.L.map((_: any, j: number) => `mcp-${m.id}-${j}`), q: q.q, a: q.o[q.a], e: q.e }));
  return out;
}
