import { onPage } from './lifecycle';
import { openOverlay } from './overlay';
import { normalizeText, parseNumberQuery } from '../lib/normalize';
import { whatsappLink } from '../lib/contact';
import { tick } from './sound';
import type MiniSearchT from 'minisearch';
import type { SearchRecord } from '../lib/searchIndex';
import { ct, ctn, lp, fmtPrice } from './i18n';

export type Rec = SearchRecord & { uid: string; text: string };

// The index + MiniSearch are fetched the first time search is used, never on initial load.
let ready: Promise<{ ms: MiniSearchT<Rec>; recs: Rec[] }> | null = null;
export function ensureIndex() {
  return (ready ??= (async () => {
    const [{ default: MiniSearch }, recs] = await Promise.all([
      import('minisearch'),
      fetch(lp('/search-index.json')).then((r) => r.json() as Promise<SearchRecord[]>),
    ]);
    const docs: Rec[] = recs.map((r) => ({
      ...r,
      uid: `${r.type}:${r.id}`,
      // plain-words fields so "healed", "available", "blue", "07" all match
      text: [r.status, r.stage, r.colors.join(' '), r.body_part, r.drop, r.labels, r.number != null ? `no ${r.number}` : ''].filter(Boolean).join(' '),
    }));
    const ms = new MiniSearch<Rec>({
      idField: 'uid',
      fields: ['title', 'aliases', 'tags', 'category', 'text'],
      storeFields: ['uid'],
      extractField: (d, f) => {
        const v = (d as any)[f];
        return Array.isArray(v) ? v.join(' ') : v == null ? '' : String(v);
      },
      processTerm: (t) => normalizeText(t) || null,
      searchOptions: { boost: { title: 3, aliases: 3, tags: 1.5, category: 1, text: 0.8 }, fuzzy: 0.2, prefix: true, processTerm: (t) => normalizeText(t) || null },
    });
    ms.addAll(docs);
    return { ms, recs: docs };
  })());
}

const RECENT = 'ocd-recent';
const recents = (): string[] => { try { return JSON.parse(localStorage.getItem(RECENT) || '[]'); } catch { return []; } };
const saveRecent = (q: string) => {
  const v = q.trim(); if (!v) return;
  try { localStorage.setItem(RECENT, JSON.stringify([v, ...recents().filter((x) => x !== v)].slice(0, 5))); } catch { /* storage unavailable */ }
};
const clearRecents = () => { try { localStorage.removeItem(RECENT); } catch { /* storage unavailable */ } };

const badge = (r: Rec) =>
  r.type === 'flash' ? { label: ct(`c.pal.badge.${r.status === 'available' ? 'available' : r.status === 'reserved' ? 'reserved' : 'cleared'}`), hot: r.status === 'available' }
    : { label: ct(r.stage === 'healed' ? 'c.pal.badge.healed' : 'c.pal.badge.fresh'), hot: r.stage === 'healed' };

function highlight(text: string, tokens: string[]): Node[] {
  const lower = text.toLowerCase();
  const mark = new Array(text.length).fill(false);
  for (const t of tokens) {
    if (!t) continue;
    let i = lower.indexOf(t);
    while (i > -1) { for (let k = i; k < i + t.length; k++) mark[k] = true; i = lower.indexOf(t, i + t.length); }
  }
  const out: Node[] = [];
  let buf = '', on = false;
  const flush = () => { if (!buf) return; if (on) { const m = document.createElement('mark'); m.textContent = buf; out.push(m); } else out.push(document.createTextNode(buf)); buf = ''; };
  [...text].forEach((ch, i) => { if (mark[i] !== on) { flush(); on = mark[i]; } buf += ch; });
  flush();
  return out;
}

onPage(() => {
  const palEl = document.getElementById('palette');
  if (!palEl) return;
  const pal: HTMLElement = palEl;
  const input = pal.querySelector<HTMLInputElement>('#pal-input')!;
  const quick = pal.querySelector<HTMLElement>('[data-quick]')!;
  const results = pal.querySelector<HTMLElement>('[data-results]')!;
  const list = pal.querySelector<HTMLElement>('[data-list]')!;
  const empty = pal.querySelector<HTMLElement>('[data-empty]')!;
  const live = pal.querySelector<HTMLElement>('[data-pal-live]')!;
  const recentBox = pal.querySelector<HTMLElement>('[data-recent]')!;
  const recentList = pal.querySelector<HTMLElement>('[data-recent-list]')!;
  const cats: string[] = JSON.parse(pal.dataset.cats || '[]');
  const custom = pal.querySelector<HTMLAnchorElement>('[data-custom]')!;

  let release: ((r?: boolean) => void) | null = null;
  let opener: HTMLElement | null = null;
  let active = -1;
  let timer = 0;
  const off: Array<() => void> = [];
  const on = <T extends EventTarget>(t: T, ev: string, fn: (e: any) => void) => { t.addEventListener(ev, fn); off.push(() => t.removeEventListener(ev, fn)); };

  const options = () => [...list.querySelectorAll<HTMLElement>('[role="option"]')];
  const setActive = (i: number) => {
    const opts = options();
    active = opts.length ? (i + opts.length) % opts.length : -1;
    opts.forEach((o, k) => o.setAttribute('aria-selected', String(k === active)));
    if (active >= 0) { input.setAttribute('aria-activedescendant', opts[active].id); opts[active].scrollIntoView({ block: 'nearest' }); }
    else input.removeAttribute('aria-activedescendant');
  };

  function paintRecents() {
    const r = recents();
    recentBox.hidden = r.length === 0;
    recentList.replaceChildren(...r.map((q) => {
      const b = document.createElement('button');
      b.type = 'button'; b.className = 'chip'; b.textContent = q;
      b.addEventListener('click', () => { input.value = q; input.focus(); run(); });
      return b;
    }));
  }

  function show(which: 'quick' | 'results' | 'empty') {
    quick.hidden = which !== 'quick'; results.hidden = which !== 'results'; empty.hidden = which !== 'empty';
    input.setAttribute('aria-expanded', String(which === 'results'));
  }

  async function run() {
    const raw = input.value;
    const q = normalizeText(raw);
    if (!q) { list.replaceChildren(); live.textContent = ''; show('quick'); paintRecents(); active = -1; return; }
    const { ms, recs } = await ensureIndex();
    if (normalizeText(input.value) !== q) return; // stale
    const num = parseNumberQuery(raw);
    let hits: Rec[] = [];
    const jump = num != null ? recs.find((r) => r.type === 'flash' && r.number === num) : undefined;
    const res = ms.search(q, { combineWith: 'AND' });
    const found = res.length ? res : ms.search(q, { combineWith: 'OR' });
    const byUid = new Map(recs.map((r) => [r.uid, r]));
    hits = found.map((f) => byUid.get(f.id)!).filter(Boolean);
    if (jump) hits = [jump, ...hits.filter((h) => h !== jump)];
    const flash = hits.filter((h) => h.type === 'flash').slice(0, 7);
    const work = hits.filter((h) => h.type === 'work').slice(0, 5);

    list.replaceChildren();
    const tokens = q.split(' ');
    let n = 0;
    const group = (label: string, items: Rec[]) => {
      if (!items.length) return;
      const g = document.createElement('div');
      g.setAttribute('role', 'group'); g.setAttribute('aria-label', label); g.className = 'group';
      const h = document.createElement('span'); h.className = 'mono dim'; h.textContent = label; h.setAttribute('aria-hidden', 'true');
      g.append(h);
      for (const r of items) {
        const a = document.createElement('a');
        a.className = 'opt'; a.href = r.url; a.setAttribute('role', 'option'); a.id = `pal-opt-${n++}`; a.setAttribute('aria-selected', 'false');
        const sel = document.createElement('i'); sel.className = 'sel'; sel.setAttribute('aria-hidden', 'true');
        const img = document.createElement('img');
        img.className = r.type === 'flash' ? 'thumb px' : 'thumb'; img.src = r.thumb; img.alt = ''; img.width = 56; img.height = 56; img.loading = 'lazy';
        img.style.backgroundColor = r.dominant;
        const body = document.createElement('span');
        const t = document.createElement('span'); t.className = 't';
        const prefix = r.type === 'flash' ? `No. ${String(r.number).padStart(2, '0')} · ` : '';
        t.append(prefix, ...highlight(r.title, tokens));
        const m = document.createElement('span'); m.className = 'meta';
        m.textContent = r.type === 'flash' ? `${ct('c.pal.cm', { n: r.size_cm ?? 0 })} · ${fmtPrice(r.price_ils ?? 0)}` : [r.body_label || r.body_part, r.size_cm ? ct('c.pal.cm', { n: r.size_cm }) : ''].filter(Boolean).join(' · ');
        body.append(t, m);
        const b = badge(r);
        const bd = document.createElement('span'); bd.className = `badge${b.hot ? ' hot' : ''}`; bd.textContent = b.label;
        a.append(sel, img, body, bd);
        a.addEventListener('mousemove', () => setActive(options().indexOf(a)));
        g.append(a);
      }
      list.append(g);
    };
    if (jump) group(ct('c.pal.goto'), [jump]);
    group(ct('c.pal.flash'), jump ? flash.filter((f) => f !== jump) : flash);
    group(ct('c.pal.work'), work);

    const count = options().length;
    live.textContent = count ? ctn('c.pal.count', count) : ct('c.pal.none');
    if (!count) {
      show('empty');
      const chips = pal.querySelector<HTMLElement>('[data-empty-chips]')!;
      chips.replaceChildren(...cats.slice(0, 5).map((c) => { const a = document.createElement('a'); a.className = 'chip'; a.href = `/flash/?cat=${encodeURIComponent(c)}`; a.textContent = c; return a; }));
      custom.href = whatsappLink(ct('c.pal.custom.msg', { q: raw.trim() }));
      return;
    }
    show('results');
    setActive(0);
  }

  function openPal(from?: HTMLElement | null) {
    if (!pal || !pal.hidden) return;
    opener = from ?? (document.activeElement as HTMLElement | null);
    pal.hidden = false;
    release = openOverlay(pal, opener, closePal);
    tick();
    input.value = '';
    show('quick'); paintRecents();
    input.focus();
    void ensureIndex(); // warm the index while the user is typing
  }
  function closePal(returnFocus = true) {
    if (pal.hidden) return;
    pal.hidden = true;
    release?.(returnFocus); release = null;
  }

  on(document, 'keydown', (e: KeyboardEvent) => {
    const t = e.target as HTMLElement;
    const typing = t && (/INPUT|TEXTAREA|SELECT/.test(t.tagName) || t.isContentEditable);
    if (e.key === '/' && !typing && !e.metaKey && !e.ctrlKey && !e.altKey) { e.preventDefault(); openPal(); }
    else if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); pal.hidden ? openPal() : closePal(); }
  });
  document.querySelectorAll<HTMLElement>('[data-open-search]').forEach((b) => {
    on(b, 'click', () => openPal(b));
    on(b, 'pointerenter', () => void ensureIndex());
    on(b, 'focus', () => void ensureIndex());
  });
  pal.querySelectorAll('[data-pal-close]').forEach((b) => on(b, 'click', () => closePal()));
  on(pal.querySelector('[data-clear]')!, 'click', () => { clearRecents(); paintRecents(); input.focus(); });
  on(input, 'input', () => { clearTimeout(timer); timer = window.setTimeout(run, 50); });
  on(input, 'keydown', (e: KeyboardEvent) => {
    if (e.key === 'ArrowDown') { e.preventDefault(); setActive(active + 1); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); setActive(active - 1); }
    else if (e.key === 'Enter') {
      const o = options()[active];
      if (o) { e.preventDefault(); saveRecent(input.value); closePal(false); o.click(); }
      else if (input.value.trim()) saveRecent(input.value);
    }
  });
  // Close when a result / chip is followed (SPA navigation keeps the DOM until swap).
  on(pal, 'click', (e: MouseEvent) => {
    const a = (e.target as HTMLElement).closest('a.opt, a.chip');
    if (a) { saveRecent(input.value); closePal(false); }
  });

  return () => { off.forEach((f) => f()); clearTimeout(timer); if (!pal.hidden) { pal.hidden = true; release?.(false); } };
});
