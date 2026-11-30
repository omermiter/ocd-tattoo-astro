import { onPage } from './lifecycle';
import { openOverlay } from './overlay';
import { bindSwaps } from './pixelswap';
import { ensureIndex } from './search';
import { normalizeText } from '../lib/normalize';
import { tick } from './sound';
import { ct, fmtPrice, isRtl } from './i18n';

const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const mobileSheet = () => matchMedia('(max-width: 899px)').matches;

interface State { sel: Record<string, Set<string>>; price: [number, number] | null; sort: string; q: string }

onPage(() => {
  const root = document.querySelector<HTMLElement>('[data-browse]');
  if (!root) return;
  const kind = root.dataset.browse as 'flash' | 'work';
  const grid = root.querySelector<HTMLElement>('[data-grid]')!;
  const tiles = [...grid.querySelectorAll<HTMLElement>('[data-tile]')];
  const fp = root.querySelector<HTMLElement>('[data-filters]')!;
  const groupEls = [...fp.querySelectorAll<HTMLElement>('[data-group]')];
  const sortEl = fp.querySelector<HTMLSelectElement>('[data-sort]')!;
  const countEl = root.querySelector<HTMLElement>('[data-count]')!;
  const activeBar = root.querySelector<HTMLElement>('[data-activebar]')!;
  const activeList = root.querySelector<HTMLElement>('[data-active]')!;
  const none = root.querySelector<HTMLElement>('[data-none]')!;
  const fbadge = root.querySelector<HTMLElement>('[data-fbadge]')!;
  const showCount = fp.querySelector<HTMLElement>('[data-show-count]')!;
  const qInput = root.querySelector<HTMLInputElement>('[data-q]')!;
  const total = tiles.length;

  const off: Array<() => void> = [];
  const on = <T extends EventTarget>(t: T, ev: string, fn: (e: any) => void, o?: AddEventListenerOptions) => { t.addEventListener(ev, fn, o); off.push(() => t.removeEventListener(ev, fn, o)); };

  // ── Reveal the JS-only UI ─────────────────────────────────────────────────────────
  fp.hidden = false;
  root.querySelector<HTMLElement>('[data-qbox]')!.hidden = false;
  root.querySelector<HTMLElement>('[data-surprise]')?.removeAttribute('hidden');
  root.querySelector<HTMLElement>('[data-sheet-open]')!.hidden = false;

  const groups = groupEls.map((g) => ({ el: g, key: g.dataset.group!, attr: g.dataset.attr!, kind: g.dataset.kind! }));
  const priceG = groups.find((g) => g.kind === 'price');
  const pr = priceG?.el.querySelector<HTMLElement>('[data-price-range]');
  const pMin = pr ? Number(pr.dataset.min) : 0, pMax = pr ? Number(pr.dataset.max) : 0;
  const minIn = pr?.querySelector<HTMLInputElement>('[data-price-min]');
  const maxIn = pr?.querySelector<HTMLInputElement>('[data-price-max]');
  const pOut = pr?.querySelector<HTMLElement>('[data-price-out]');

  // Order filters were added in (for "Remove last filter").
  let added: Array<{ g: string; v: string }> = [];

  // ── URL ⇄ state ────────────────────────────────────────────────────────────────────
  const parse = (): State => {
    const sp = new URLSearchParams(location.search);
    const sel: State['sel'] = {};
    for (const g of groups) if (g.kind !== 'price') sel[g.key] = new Set((sp.get(g.key) ?? '').split(',').filter(Boolean));
    let price: State['price'] = null;
    const pm = (sp.get('price') ?? '').match(/^(\d+)-(\d+)$/);
    if (pm && priceG) price = [Math.max(pMin, +pm[1]), Math.min(pMax, +pm[2])];
    return { sel, price, sort: sp.get('sort') || 'default', q: sp.get('q') || '' };
  };
  const toQuery = (s: State) => {
    const sp = new URLSearchParams();
    for (const g of groups) if (g.kind !== 'price' && s.sel[g.key]?.size) sp.set(g.key, [...s.sel[g.key]].join(','));
    if (s.price && (s.price[0] > pMin || s.price[1] < pMax)) sp.set('price', `${s.price[0]}-${s.price[1]}`);
    if (s.sort !== 'default') sp.set('sort', s.sort);
    if (s.q.trim()) sp.set('q', s.q.trim());
    const q = sp.toString();
    return q ? `?${q}` : '';
  };

  let state = parse();
  let matchRank: Map<string, number> | null = null; // q → uid → relevance rank

  // ── Filtering + sorting ───────────────────────────────────────────────────────────
  const matches = (t: HTMLElement, s: State) => {
    for (const g of groups) {
      if (g.kind === 'price') {
        if (s.price) { const p = Number(t.dataset.price); if (p < s.price[0] || p > s.price[1]) return false; }
        continue;
      }
      const want = s.sel[g.key];
      if (!want?.size) continue;
      const have = (t.dataset[g.attr] ?? '').split('|');
      if (!have.some((v) => want.has(v))) return false;
    }
    if (s.q.trim() && matchRank && !matchRank.has(t.dataset.uid!)) return false;
    return true;
  };
  const num = (t: HTMLElement, k: string) => Number(t.dataset[k] ?? 0);
  const rankStatus = (t: HTMLElement) => ({ available: 0, reserved: 1, cleared: 2 })[t.dataset.status as 'available'] ?? 3;
  const sorters: Record<string, (a: HTMLElement, b: HTMLElement) => number> = kind === 'flash'
    ? {
        default: (a, b) => num(b, 'current') - num(a, 'current') || num(b, 'dropstart') - num(a, 'dropstart') || (num(a, 'current') ? rankStatus(a) - rankStatus(b) : 0) || num(a, 'number') - num(b, 'number'),
        newest: (a, b) => num(b, 'dropstart') - num(a, 'dropstart') || num(b, 'number') - num(a, 'number'),
        number: (a, b) => num(a, 'number') - num(b, 'number'),
        'price-asc': (a, b) => num(a, 'price') - num(b, 'price') || num(a, 'number') - num(b, 'number'),
        'price-desc': (a, b) => num(b, 'price') - num(a, 'price') || num(a, 'number') - num(b, 'number'),
        'few-left': (a, b) => fewKey(a) - fewKey(b) || num(a, 'number') - num(b, 'number'),
      }
    : {
        default: (a, b) => Number(b.dataset.stage === 'healed') - Number(a.dataset.stage === 'healed') || num(b, 'date') - num(a, 'date'),
        newest: (a, b) => num(b, 'date') - num(a, 'date'),
        oldest: (a, b) => num(a, 'date') - num(b, 'date'),
      };
  function fewKey(t: HTMLElement) { return num(t, 'current') && t.dataset.status === 'available' ? 0 : num(t, 'current') ? 1 : 2; }
  const order = (s: State) => {
    const cmp = sorters[s.sort] ?? sorters.default;
    const byRel = s.q.trim() && matchRank && s.sort === 'default';
    return [...tiles].sort(byRel ? (a, b) => (matchRank!.get(a.dataset.uid!) ?? 0) - (matchRank!.get(b.dataset.uid!) ?? 0) : cmp);
  };

  // ── Rendering ─────────────────────────────────────────────────────────────────────
  const label = (g: string, v: string) => groups.find((x) => x.key === g)?.el.querySelector<HTMLElement>(`[data-value="${CSS.escape(v)}"]`)?.dataset.label ?? v;
  const fmt = (n: number) => fmtPrice(n);

  function paintControls(visible: number) {
    for (const g of groups) {
      if (g.kind === 'price') continue;
      g.el.querySelectorAll<HTMLElement>('[data-value]').forEach((b) => b.setAttribute('aria-pressed', String(state.sel[g.key].has(b.dataset.value!))));
    }
    if (pr && minIn && maxIn && pOut) {
      const lo = state.price?.[0] ?? pMin, hi = state.price?.[1] ?? pMax;
      minIn.value = String(lo); maxIn.value = String(hi);
      pOut.textContent = `${fmt(lo)} – ${fmt(hi)}`;
    }
    sortEl.value = state.sort;
    if (document.activeElement !== qInput) qInput.value = state.q;

    // active chips (in the order they were added, then anything else from the URL)
    const items: Array<{ g: string; v: string; text: string }> = [];
    const seen = new Set<string>();
    for (const a of added) if (state.sel[a.g]?.has(a.v) && !seen.has(a.g + a.v)) { items.push({ ...a, text: label(a.g, a.v) }); seen.add(a.g + a.v); }
    for (const g of groups) if (g.kind !== 'price') for (const v of state.sel[g.key]) if (!seen.has(g.key + v)) { items.push({ g: g.key, v, text: label(g.key, v) }); seen.add(g.key + v); }
    if (state.price && (state.price[0] > pMin || state.price[1] < pMax)) items.push({ g: 'price', v: '', text: `${fmt(state.price[0])}–${fmt(state.price[1])}` });
    if (state.q.trim()) items.push({ g: 'q', v: '', text: `“${state.q.trim()}”` });
    activeList.replaceChildren(...items.map((i) => {
      const li = document.createElement('li');
      const b = document.createElement('button');
      b.type = 'button'; b.className = 'rm'; b.dataset.g = i.g; b.dataset.v = i.v;
      b.setAttribute('aria-label', ct('c.browse.remove', { text: i.text }));
      b.append(i.text, Object.assign(document.createElement('span'), { textContent: '×', ariaHidden: 'true' }));
      li.append(b); return li;
    }));
    activeBar.hidden = items.length === 0;
    fbadge.hidden = items.length === 0; fbadge.textContent = String(items.length);
    countEl.textContent = visible === total ? ct('c.browse.showingAll', { n: total }) : ct('c.browse.showing', { a: visible, b: total });
    showCount.textContent = String(visible);
    none.hidden = visible !== 0;
  }

  const commit = (s: State) => {
    const ordered = order(s);
    ordered.forEach((t) => grid.append(t)); // real DOM order = visual order (screen readers + keyboard)
    let visible = 0;
    for (const t of tiles) { const m = matches(t, s); t.hidden = !m; if (m) visible++; }
    return visible;
  };

  let flipMod: Promise<any> | null = null;
  const loadFlip = () => (flipMod ??= Promise.all([import('gsap'), import('gsap/Flip')]).then(([g, f]) => { g.gsap.registerPlugin(f.Flip); return { gsap: g.gsap, Flip: f.Flip }; }));

  async function render(animate: boolean) {
    const nearViewport = (t: HTMLElement) => { const r = t.getBoundingClientRect(); return !t.hidden && r.bottom > -200 && r.top < innerHeight + 400; };
    if (!animate || reduced()) { paintControls(commit(state)); relayoutRoving(); return; }
    const { gsap, Flip } = await loadFlip();
    Flip.killFlipsOf(tiles);
    // Animate only what's near the viewport (keeps 150-tile grids smooth on a mid-range phone).
    const moving = tiles.filter(nearViewport);
    const snap = Flip.getState(moving);
    const visible = commit(state);
    paintControls(visible);
    relayoutRoving();
    Flip.from(snap, {
      duration: 0.34, ease: 'power2.inOut', absolute: true, nested: false,
      onEnter: (els: HTMLElement[]) => gsap.fromTo(els, { opacity: 0, y: -12 }, { opacity: 1, y: 0, duration: 0.24, ease: 'steps(3)', clearProps: 'opacity,transform', stagger: Math.min(0.02, 0.2 / Math.max(1, els.length)) }),
      onLeave: (els: HTMLElement[]) => pixelOut(gsap, els),
    });
  }

  function pixelOut(gsap: any, els: HTMLElement[]) {
    const tl = gsap.timeline();
    const cover = els.slice(0, 24);
    const rest = els.slice(24);
    if (rest.length) tl.to(rest, { opacity: 0, duration: 0.2 }, 0);
    for (const el of cover) {
      const c = document.createElement('div');
      c.style.cssText = 'position:absolute;inset:0;display:grid;grid-template-columns:repeat(6,1fr);grid-template-rows:repeat(8,1fr);pointer-events:none;z-index:3';
      const cells: HTMLElement[] = [];
      for (let i = 0; i < 48; i++) { const d = document.createElement('i'); d.style.background = 'var(--bg)'; d.style.opacity = '0'; c.append(d); cells.push(d); }
      el.style.position ||= 'relative';
      el.append(c);
      tl.to(cells, { opacity: 1, duration: 0.001, ease: 'steps(1)', stagger: { amount: 0.28, from: 'random' }, onComplete: () => c.remove() }, 0);
    }
    return tl;
  }

  // ── URL sync ───────────────────────────────────────────────────────────────────────
  // `pending` = the top history entry came from continuous input (typing / dragging) and can be replaced.
  let pending = false;
  function sync(push: boolean) {
    const q = toQuery(state);
    const url = `${location.pathname}${q}${location.hash}`;
    if (url === `${location.pathname}${location.search}${location.hash}`) return;
    const st = { ...(history.state ?? {}) };
    const continuous = !push;
    if (continuous && pending) history.replaceState(st, '', url);
    else history.pushState(st, '', url);
    pending = continuous;
  }
  const update = (animate = true, push = true) => { void render(animate); sync(push); };

  // ── Controls ───────────────────────────────────────────────────────────────────────
  for (const g of groups) {
    if (g.kind === 'price') continue;
    g.el.querySelectorAll<HTMLElement>('[data-value]').forEach((b) => on(b, 'click', () => {
      const v = b.dataset.value!, set = state.sel[g.key];
      if (set.has(v)) { set.delete(v); added = added.filter((a) => !(a.g === g.key && a.v === v)); } else { set.add(v); added.push({ g: g.key, v }); }
      tick();
      pending = false;
      update();
    }));
  }
  const onPrice = () => {
    let lo = Number(minIn!.value), hi = Number(maxIn!.value);
    if (lo > hi) { if (document.activeElement === minIn) lo = hi; else hi = lo; }
    state.price = lo <= pMin && hi >= pMax ? null : [lo, hi];
    update(true, false);
  };
  if (minIn && maxIn) { on(minIn, 'input', onPrice); on(maxIn, 'input', onPrice); on(minIn, 'change', () => (pending = false)); on(maxIn, 'change', () => (pending = false)); }
  on(sortEl, 'change', () => { state.sort = sortEl.value; pending = false; update(); });

  let qTimer = 0;
  on(qInput, 'input', () => {
    clearTimeout(qTimer);
    qTimer = window.setTimeout(async () => { state.q = qInput.value; await runQuery(); update(true, false); }, 160);
  });
  on(qInput, 'change', () => (pending = false));

  async function runQuery() {
    const q = normalizeText(state.q);
    if (!q) { matchRank = null; return; }
    const { ms } = await ensureIndex();
    let res = ms.search(q, { combineWith: 'AND' });
    if (!res.length) res = ms.search(q, { combineWith: 'OR' });
    matchRank = new Map(res.map((r, i) => [r.id as string, i]));
  }

  const removeFilter = (g: string, v: string) => {
    if (g === 'price') state.price = null;
    else if (g === 'q') { state.q = ''; matchRank = null; }
    else { state.sel[g]?.delete(v); added = added.filter((a) => !(a.g === g && a.v === v)); }
    pending = false; update();
  };
  const clearAll = () => {
    for (const k of Object.keys(state.sel)) state.sel[k].clear();
    state.price = null; state.q = ''; matchRank = null; added = [];
    pending = false; update();
  };
  on(root, 'click', (e: MouseEvent) => {
    const t = e.target as HTMLElement;
    const rm = t.closest<HTMLElement>('.rm');
    if (rm) { removeFilter(rm.dataset.g!, rm.dataset.v!); return; }
    if (t.closest('[data-clear-all]')) { clearAll(); return; }
    if (t.closest('[data-undo]')) { const last = added.pop(); if (last) removeFilter(last.g, last.v); else clearAll(); return; }
  });

  const pagePath = location.pathname;
  on(window, 'popstate', async (e: PopStateEvent) => {
    // Filter changes only touch the query string: handle them here, without Astro swapping the page.
    if (location.pathname !== pagePath) return;
    e.stopImmediatePropagation();
    state = parse(); added = [];
    await runQuery();
    pending = false;
    void render(true);
  }, { capture: true });

  // ── Mobile bottom sheet ───────────────────────────────────────────────────────────
  let release: ((r?: boolean) => void) | null = null;
  const opener = root.querySelector<HTMLElement>('[data-sheet-open]')!;
  const openSheet = () => {
    if (!mobileSheet() || fp.classList.contains('is-open')) return;
    fp.classList.add('is-open');
    release = openOverlay(fp, opener, closeSheet);
    fp.querySelector<HTMLElement>('[data-sheet-close]')!.focus();
  };
  const closeSheet = () => { fp.classList.remove('is-open'); release?.(); release = null; };
  on(opener, 'click', openSheet);
  fp.querySelectorAll('[data-sheet-close]').forEach((b) => on(b, 'click', () => fp.classList.contains('is-open') && closeSheet()));
  on(window, 'resize', () => { if (!mobileSheet() && fp.classList.contains('is-open')) closeSheet(); });

  // ── Roving tabindex + character-select arrow navigation ──────────────────────────
  // Read the live DOM so the order follows the current sort.
  const hits = () => [...grid.querySelectorAll<HTMLElement>('[data-tile]:not([hidden]) [data-hit]')];
  let rove: HTMLElement | null = null;
  function relayoutRoving() {
    const list = hits();
    if (!list.length) return;
    if (!rove || !list.includes(rove)) rove = list[0];
    list.forEach((h) => h.setAttribute('tabindex', h === rove ? '0' : '-1'));
    tiles.filter((t) => t.hidden).forEach((t) => t.querySelector('[data-hit]')?.removeAttribute('tabindex'));
  }
  on(grid, 'focusin', (e: FocusEvent) => {
    const h = (e.target as HTMLElement).closest<HTMLElement>('[data-hit]');
    if (h && h !== rove) { rove = h; relayoutRoving(); }
  });
  on(grid, 'keydown', (e: KeyboardEvent) => {
    const keys = ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Home', 'End'];
    if (!keys.includes(e.key)) return;
    const list = hits();
    const cur = (document.activeElement as HTMLElement).closest<HTMLElement>('[data-hit]');
    const i = cur ? list.indexOf(cur) : -1;
    if (i < 0) return;
    e.preventDefault();
    let next = i;
    // Right-to-left grids read from the right, so Left moves on and Right goes back.
    const fwd = isRtl() ? 'ArrowLeft' : 'ArrowRight', back = isRtl() ? 'ArrowRight' : 'ArrowLeft';
    if (e.key === fwd) next = Math.min(list.length - 1, i + 1);
    else if (e.key === back) next = Math.max(0, i - 1);
    else if (e.key === 'Home') next = 0;
    else if (e.key === 'End') next = list.length - 1;
    else {
      const r = list[i].getBoundingClientRect();
      const down = e.key === 'ArrowDown';
      const cands = list.filter((h) => { const b = h.getBoundingClientRect(); return down ? b.top > r.bottom - 8 : b.bottom < r.top + 8; });
      if (cands.length) {
        const rows = [...new Set(cands.map((h) => Math.round(h.getBoundingClientRect().top)))].sort((a, b) => (down ? a - b : b - a));
        const row = cands.filter((h) => Math.round(h.getBoundingClientRect().top) === rows[0]);
        next = list.indexOf(row.reduce((best, h) => Math.abs(h.getBoundingClientRect().left - r.left) < Math.abs(best.getBoundingClientRect().left - r.left) ? h : best));
      }
    }
    list[next].focus();
    tick();
  });

  // ── Surprise me ───────────────────────────────────────────────────────────────────
  const surprise = root.querySelector<HTMLElement>('[data-surprise]');
  if (surprise) {
    const die = surprise.querySelector<SVGElement>('.die')!;
    let rolling = false;
    on(surprise, 'click', async () => {
      if (rolling) return;
      rolling = true;
      const avail = tiles.filter((t) => t.dataset.status === 'available');
      const pool = avail.length ? avail : tiles;
      const pick = pool[Math.floor(Math.random() * pool.length)].querySelector<HTMLAnchorElement>('[data-hit]')!;
      if (!reduced()) {
        const frames = 4 + Math.floor(Math.random() * 3);
        for (let f = 0; f < frames; f++) { die.setAttribute('data-face', String(1 + Math.floor(Math.random() * 6))); await new Promise((r) => setTimeout(r, 90)); }
      }
      die.setAttribute('data-face', '5');
      rolling = false;
      sessionStorageSafe(pick.href);
      const { navigate } = await import('astro:transitions/client');
      navigate(pick.getAttribute('href')!);
    });
  }

  // Remember which tile was opened so the detail page's hero can morph back into it.
  on(grid, 'click', (e: MouseEvent) => {
    const t = (e.target as HTMLElement).closest<HTMLElement>('[data-tile]');
    if (t) {
      try { sessionStorage.setItem('ocd-vt', t.dataset.slug!); } catch { /* storage unavailable */ }
      t.querySelector<HTMLElement>('[data-art]')?.style.setProperty('view-transition-name', 'hero-img');
    }
  });
  const back = (() => { try { return sessionStorage.getItem('ocd-vt'); } catch { return null; } })();
  if (back) grid.querySelector<HTMLElement>(`[data-slug="${CSS.escape(back)}"] [data-art]`)?.style.setProperty('view-transition-name', 'hero-img');

  const unswap = bindSwaps(grid, matchMedia('(hover: hover) and (pointer: fine)').matches);

  // ── Boot ─────────────────────────────────────────────────────────────────────────
  (async () => {
    await runQuery().catch(() => {});
    paintControls(commit(state));
    relayoutRoving();
  })();

  return () => { off.forEach((f) => f()); unswap(); clearTimeout(qTimer); Flip_kill(); if (fp.classList.contains('is-open')) { fp.classList.remove('is-open'); release?.(false); } };
  function Flip_kill() { flipMod?.then(({ Flip }) => Flip.killFlipsOf(tiles)).catch(() => {}); }
});

function sessionStorageSafe(href: string) {
  try { sessionStorage.setItem('ocd-vt', new URL(href, location.href).pathname.split('/').filter(Boolean).pop() ?? ''); } catch { /* storage unavailable */ }
}
