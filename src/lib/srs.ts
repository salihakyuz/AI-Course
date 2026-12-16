import { userKey } from './progress';
// Aralıklı tekrar (SM-2'nin sadeleştirilmiş hâli). Kart durumu bu tarayıcıda saklanır.
const KEY = 'ai-kurs-srs';
export type Rec = { due: number; iv: number; ef: number; n: number };
export type Card = { id: string; mod: string; lessonIds: string[]; q: string; a: string; e: string };
const DAY = 864e5;

export function loadSrs(): Record<string, Rec> {
  try { return JSON.parse(localStorage.getItem(userKey(KEY)) || '{}') || {}; } catch { return {}; }
}
export function saveSrs(s: Record<string, Rec>) { try { localStorage.setItem(userKey(KEY), JSON.stringify(s)); } catch {} }

// Kart, ait olduğu modülden en az bir ders tamamlanınca açılır.
export const unlocked = (c: Card, done: Record<string, boolean>) => c.lessonIds.some((id) => done[id]);

export function dueList(cards: Card[], srs: Record<string, Rec>, done: Record<string, boolean>, now = Date.now(), newLimit = 15) {
  const open = cards.filter((c) => unlocked(c, done));
  const due = open.filter((c) => srs[c.id] && srs[c.id].due <= now).sort((a, b) => srs[a.id].due - srs[b.id].due);
  const fresh = open.filter((c) => !srs[c.id]).slice(0, newLimit);
  return { due, fresh, open: open.length, list: [...due, ...fresh] };
}

// g: 0 = tekrar, 1 = zor, 2 = iyi, 3 = kolay
export function grade(r: Rec | undefined, g: number, now = Date.now()): Rec {
  let { iv, ef, n } = r || { iv: 0, ef: 2.5, n: 0 };
  if (g === 0) { n = 0; iv = 0; ef = Math.max(1.3, ef - 0.2); return { due: now + 10 * 60e3, iv, ef, n }; }
  ef = Math.max(1.3, ef + [0, -0.15, 0, 0.15][g]);
  n += 1;
  iv = n === 1 ? (g === 3 ? 3 : 1) : n === 2 ? (g === 1 ? 3 : 6) : Math.round(iv * (g === 1 ? 1.2 : g === 3 ? ef * 1.3 : ef));
  return { due: now + iv * DAY, iv, ef, n };
}
export const preview = (r: Rec | undefined, g: number) => {
  const x = grade(r, g, 0);
  return g === 0 ? '10 dk' : `${Math.round(x.due / DAY)} gün`;
};
