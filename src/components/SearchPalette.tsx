import { useEffect, useMemo, useRef, useState } from 'react';
import Icon from './Icon';

type Item = { t: string; s: string; h: string; i: string };
const norm = (s: string) => s.toLocaleLowerCase('tr').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/ı/g, 'i');

export default function SearchPalette({ base }: { base: string }) {
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState('');
  const [items, setItems] = useState<Item[]>([]);
  const [sel, setSel] = useState(0);
  const input = useRef<HTMLInputElement>(null);
  useEffect(() => {
    const show = () => { setOpen(true); setQ(''); setSel(0); };
    const key = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); show(); }
      else if (e.key === '/' && !/input|textarea/i.test((e.target as HTMLElement).tagName) && !(e.target as HTMLElement).isContentEditable) { e.preventDefault(); show(); }
    };
    const click = (e: MouseEvent) => { if ((e.target as HTMLElement).closest('[data-search]')) show(); };
    addEventListener('keydown', key); document.addEventListener('click', click);
    return () => { removeEventListener('keydown', key); document.removeEventListener('click', click); };
  }, []);
  useEffect(() => {
    if (!open) return;
    input.current?.focus();
    if (!items.length) fetch(base + 'arama.json').then((r) => r.json()).then(setItems).catch(() => {});
  }, [open]);
  const res = useMemo(() => {
    const n = norm(q.trim());
    const list = n ? items.filter((x) => norm(x.t + ' ' + x.s).includes(n)) : items.filter((x) => x.i !== 'book');
    return list.slice(0, 40);
  }, [q, items]);
  if (!open) return null;
  const go = (h: string) => { location.href = h; };
  return (
    <div className="palette" role="dialog" aria-modal="true" aria-label="Ara" onClick={(e) => { if (e.target === e.currentTarget) setOpen(false); }}>
      <div className="palette-box">
        <input ref={input} value={q} placeholder="Ders, kavram veya sayfa ara…" aria-label="Arama"
          onChange={(e) => { setQ(e.target.value); setSel(0); }}
          onKeyDown={(e) => {
            if (e.key === 'Escape') setOpen(false);
            else if (e.key === 'ArrowDown') { e.preventDefault(); setSel((s) => Math.min(s + 1, res.length - 1)); }
            else if (e.key === 'ArrowUp') { e.preventDefault(); setSel((s) => Math.max(s - 1, 0)); }
            else if (e.key === 'Enter' && res[sel]) go(res[sel].h);
          }} />
        <div className="palette-list" role="listbox">
          {res.map((x, i) => (
            <a key={x.h} href={x.h} className={i === sel ? 'on' : ''} role="option" aria-selected={i === sel} onMouseEnter={() => setSel(i)}>
              <Icon name={x.i} size={18} /><span>{x.t}</span><small>{x.s}</small>
            </a>
          ))}
          {!res.length && <div className="empty">{items.length ? 'Sonuç yok' : 'Yükleniyor…'}</div>}
        </div>
      </div>
    </div>
  );
}
