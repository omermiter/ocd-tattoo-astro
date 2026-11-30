import { onPage } from './lifecycle';
import { openOverlay, overlayOpen } from './overlay';
import { isRtl } from './i18n';

const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const GLYPHS = '01#/▮';

// ScrambleText is part of the lazily loaded animation layer, so it's only fetched on first hover/focus.
let gsapReady: Promise<any> | null = null;
function loadGsap() {
  return (gsapReady ??= Promise.all([import('gsap'), import('gsap/ScrambleTextPlugin')]).then(([g, s]) => {
    g.gsap.registerPlugin(s.ScrambleTextPlugin);
    return g.gsap;
  }));
}

onPage(() => {
  const hud = document.querySelector<HTMLElement>('[data-hud]');
  if (!hud) return;
  const bar = hud.querySelector<HTMLElement>('[data-bar]')!;
  const linksEl = hud.querySelector<HTMLElement>('[data-links]')!;
  const sel = hud.querySelector<HTMLElement>('[data-sel]')!;
  const links = [...linksEl.querySelectorAll<HTMLAnchorElement>('[data-link]')];
  const xpBlocks = [...hud.querySelectorAll<HTMLElement>('[data-xp] i')];
  const menuBtn = hud.querySelector<HTMLButtonElement>('[data-menu]')!;
  const pause = document.getElementById('pause') as HTMLElement;
  const off: Array<() => void> = [];
  const on = <T extends EventTarget>(t: T, ev: string, fn: (e: any) => void, o?: AddEventListenerOptions) => { t.addEventListener(ev, fn, o); off.push(() => t.removeEventListener(ev, fn, o)); };
  const home = hud.dataset.current === 'home';

  // ── Selector cursor ▶ (hops in 4 CSS steps) ─────────────────────────────────────
  let activeId: string | null = null;
  const place = (el: HTMLElement | null) => {
    if (!el) { sel.style.setProperty('--so', '0'); return; }
    // Left-to-right the cursor sits at the link's left edge; right-to-left it sits at the right edge and hops the other way.
    const x = isRtl() ? -(linksEl.clientWidth - el.offsetLeft - el.offsetWidth) : el.offsetLeft;
    sel.style.setProperty('--sx', `${x}px`);
    sel.style.setProperty('--so', '1');
  };
  const current = () => links.find((l) => l.dataset.link === activeId) ?? links.find((l) => l.getAttribute('aria-current') === 'page') ?? null;
  const settle = () => place(current());
  links.forEach((l) => {
    on(l, 'pointerenter', () => place(l));
    on(l, 'focus', () => place(l));
    on(l, 'pointerleave', settle);
    on(l, 'blur', settle);
    // Label scrambles through 2–3 glyphs and resolves (<250ms). Not under reduced motion.
    const label = l.querySelector<HTMLElement>('[data-label]')!;
    const scramble = async () => {
      const text = label.dataset.text ?? (label.dataset.text = label.textContent ?? '');
      if (reduced()) return;
      const gsap = await loadGsap();
      gsap.to(label, { duration: 0.22, overwrite: true, scrambleText: { text, chars: GLYPHS, speed: 1.2 } });
    };
    on(l, 'pointerenter', scramble);
    on(l, 'focus', scramble);
  });

  // ── Language switch: stay on the same page (filters, search and #section included) and remember the choice ──
  const langLinks = [...document.querySelectorAll<HTMLAnchorElement>('[data-lang-switch]')];
  for (const a of langLinks) {
    const label = a.querySelector<HTMLElement>('[data-label]');
    const sync = () => { a.href = (a.dataset.base ?? a.getAttribute('href') ?? '/') + location.search + location.hash; };
    on(a, 'pointerenter', sync); on(a, 'focus', sync); on(a, 'touchstart', sync);
    on(a, 'click', () => {
      sync();
      try { localStorage.setItem('ocd-lang', a.dataset.langSwitch ?? 'en'); } catch { /* storage unavailable */ }
    });
    if (label) {
      const text = label.textContent ?? '';
      const scramble = async () => {
        if (reduced() || a.getAttribute('aria-current') === 'true') return;
        const gsap = await loadGsap();
        gsap.to(label, { duration: 0.22, overwrite: true, scrambleText: { text, chars: GLYPHS, speed: 1.2 } });
      };
      on(a, 'pointerenter', scramble);
      on(a, 'focus', scramble);
    }
  }

  // ── Scroll spy (home only): which section is under the middle of the viewport ──────
  let io: IntersectionObserver | null = null;
  if (home) {
    const map: Record<string, string | null> = { top: null, drop: 'drop', cleared: 'cleared', rules: 'rules', reviews: 'reviews', continue: 'continue' };
    io = new IntersectionObserver((entries) => {
      for (const e of entries) {
        if (!e.isIntersecting) continue;
        activeId = map[e.target.id] ?? null;
        links.forEach((l) => (l.dataset.link === activeId ? l.setAttribute('aria-current', 'true') : l.getAttribute('aria-current') === 'true' && l.removeAttribute('aria-current')));
        settle();
      }
    }, { rootMargin: '-45% 0px -50% 0px' });
    Object.keys(map).forEach((id) => { const s = document.getElementById(id); if (s) io!.observe(s); });
  }
  settle();
  on(window, 'resize', settle);
  if (document.fonts) document.fonts.ready.then(settle);

  // ── Scroll states: compact after 80px, hide on scroll down, XP bar, dark-screen theme ─
  let lastY = scrollY, ticking = false, compact = false, hidden = false, onScreen = false;
  const screenSec = document.querySelector<HTMLElement>('[data-screen]');
  const focusInside = () => hud.contains(document.activeElement) && document.activeElement !== document.body;

  const update = () => {
    ticking = false;
    const y = scrollY, dy = y - lastY;
    const doc = document.documentElement;
    const max = Math.max(1, doc.scrollHeight - innerHeight);

    const c = y > (compact ? 50 : 80);
    if (c !== compact) { compact = c; hud.classList.toggle('is-compact', c); }

    const atEnd = y + innerHeight >= doc.scrollHeight - 4;
    const locked = overlayOpen() || focusInside();
    let h = hidden;
    if (y < 80 || atEnd || locked || dy < -6) h = false;
    else if (dy > 6) h = true;
    if (h !== hidden) { hidden = h; hud.classList.toggle('is-hidden', h); }
    if (Math.abs(dy) > 6 || y < 80) lastY = y;

    const n = Math.round((y / max) * xpBlocks.length);
    xpBlocks.forEach((b, i) => b.classList.toggle('on', i < n));

    if (screenSec) {
      const r = screenSec.getBoundingClientRect();
      const mid = 36; // the bar's vertical centre
      const s = r.top <= mid && r.bottom >= mid;
      if (s !== onScreen) {
        onScreen = s;
        hud.classList.remove('on-screen'); // restart the 2-frame flicker on every change
        if (s) { void hud.offsetWidth; hud.classList.add('on-screen'); }
      }
    }
  };
  const onScroll = () => { if (!ticking) { ticking = true; requestAnimationFrame(update); } };
  on(window, 'scroll', onScroll, { passive: true });
  on(hud, 'focusin', () => hud.classList.remove('is-hidden'));
  update();

  // Mark: click scrolls to top (SPA-safe).
  const mark = hud.querySelector<HTMLAnchorElement>('[data-mark]')!;
  on(mark, 'click', (e: MouseEvent) => {
    if (home) { e.preventDefault(); scrollTo({ top: 0, behavior: reduced() ? 'auto' : 'smooth' }); }
  });

  // ── Mobile "pause menu" ──────────────────────────────────────────────────────────
  // Back (Android gesture / browser) closes the menu instead of leaving the site. Astro's router treats any popstate
  // that lands on an entry with state as a navigation (and swaps the page), so while the menu is open the base entry's
  // state is parked: Astro ignores popstates whose state is null. It is restored the moment we're back on that entry.
  let release: ((r?: boolean) => void) | null = null;
  let pushed = false;
  let parked: unknown = null;
  let afterPop: (() => void) | null = null;
  const isOpen = () => !pause.hidden;

  function hideMenu(returnFocus: boolean) {
    pause.hidden = true;
    menuBtn.setAttribute('aria-expanded', 'false');
    release?.(returnFocus); release = null;
  }
  function openMenu() {
    if (isOpen()) return;
    pause.hidden = false;
    menuBtn.setAttribute('aria-expanded', 'true');
    release = openOverlay(pause, menuBtn, closeMenu);
    parked = history.state;
    history.replaceState(null, '', location.href);
    history.pushState({ ocdPause: true }, '', location.href);
    pushed = true;
    pause.querySelector<HTMLElement>('[data-resume]')!.focus();
    pause.scrollTop = 0;
  }
  /** Close from the UI (Resume / Esc / link): pop our entry; the popstate handler finishes the job. */
  function closeMenu(then?: () => void) {
    if (!isOpen()) return;
    hideMenu(!then);
    afterPop = typeof then === 'function' ? then : null;
    if (pushed) history.back();
  }
  on(window, 'popstate', () => {
    if (!pushed || history.state !== null) return; // not ours
    pushed = false;
    history.replaceState(parked, '', location.href); // hand the base entry back to Astro
    if (isOpen()) hideMenu(true); // closed by the back gesture
    const f = afterPop; afterPop = null; f?.();
  });
  on(menuBtn, 'click', openMenu);
  on(pause.querySelector('[data-resume]')!, 'click', () => closeMenu());
  // Following a link: pop our history entry first, then navigate, so the base entry is restored before Astro sees it.
  pause.querySelectorAll<HTMLAnchorElement>('a[href^="/"]').forEach((a) => on(a, 'click', (e: MouseEvent) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey) return;
    e.preventDefault();
    const href = a.getAttribute('href')!;
    closeMenu(async () => { const { navigate } = await import('astro:transitions/client'); navigate(href); });
  }));
  pause.querySelectorAll<HTMLAnchorElement>('a[target="_blank"]').forEach((a) => on(a, 'click', () => closeMenu()));
  on(window, 'resize', () => { if (isOpen() && innerWidth >= 900) closeMenu(); });

  return () => {
    off.forEach((f) => f());
    io?.disconnect();
    if (isOpen()) { pause.hidden = true; release?.(false); }
    if (pushed) { pushed = false; history.replaceState(parked, '', location.href); }
  };
});
