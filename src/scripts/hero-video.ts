import { onPage } from './lifecycle';
import { ct } from './i18n';

/**
 * Hero "Now playing" window: the video is decoration on top of a poster, never on the critical path.
 *  - Loads only after window `load` + idle. Never auto-loads for reduced motion, Save-Data or 2g.
 *  - Pauses when the hero is off-screen or the tab is hidden; a visible pause button (WCAG 2.2.2) remembers the choice.
 *  - Autoplay blocked / file fails: the poster stays, with a ▶ button. Never a broken player.
 *  - Click / tap opens a full view (<dialog>); back gesture or Esc closes it.
 */
const KEY = 'ocd-hero-video';
const store = {
  get: () => { try { return localStorage.getItem(KEY); } catch { return null; } },
  set: (v: string | null) => { try { v === null ? localStorage.removeItem(KEY) : localStorage.setItem(KEY, v); } catch { /* storage unavailable */ } },
};
const idle = (fn: () => void) => ('requestIdleCallback' in window ? (window as any).requestIdleCallback(fn, { timeout: 2000 }) : setTimeout(fn, 200));

function holdBack(): string | null {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return 'reduced-motion';
  const c = (navigator as any).connection;
  if (c?.saveData) return 'save-data';
  if (c && /(^|-)2g$/.test(c.effectiveType ?? '')) return 'slow-connection';
  return null;
}

onPage(() => {
  const wrap = document.querySelector<HTMLElement>('[data-vwin-wrap]');
  if (!wrap) return;
  const vid = wrap.querySelector<HTMLVideoElement>('[data-vvid]')!;
  const pauseBtn = wrap.querySelector<HTMLButtonElement>('[data-vpause]')!;
  const openBtn = wrap.querySelector<HTMLButtonElement>('[data-vopen]')!;
  const hero = wrap.closest<HTMLElement>('[data-hero]')!;
  const dlg = hero.querySelector<HTMLDialogElement>('[data-vfull]');
  const off: Array<() => void> = [];
  const on = <T extends EventTarget>(t: T, ev: string, fn: (e: any) => void, o?: AddEventListenerOptions) => { t.addEventListener(ev, fn, o); off.push(() => t.removeEventListener(ev, fn, o)); };

  const blocked = holdBack();
  let wantsPlay = !blocked && store.get() !== 'paused'; // what the visitor (or the defaults) want
  let started = false;
  let failed = false;
  let inView = true;

  const setState = (s: 'playing' | 'paused' | 'poster' | 'none') => {
    wrap.dataset.state = s;
    pauseBtn.setAttribute('aria-pressed', String(s !== 'playing'));
    pauseBtn.setAttribute('aria-label', s === 'playing' ? ct('c.video.pause') : ct('c.video.play'));
  };
  const fail = () => { failed = true; setState('none'); };

  async function play() {
    if (failed) return;
    try {
      started = true;
      await vid.play();
      setState('playing');
    } catch {
      // Autoplay blocked (e.g. iOS low-power mode): keep the poster and the ▶ button.
      setState('poster');
    }
  }
  const pause = () => { if (!vid.paused) vid.pause(); };
  const sync = () => {
    const hidden = document.hidden || !inView || dlg?.open;
    if (hidden) { pause(); return; }
    if (wantsPlay && vid.paused) play();
  };

  setState('poster');
  on(vid, 'error', fail);
  vid.querySelectorAll('source').forEach((s) => on(s, 'error', () => { if (!vid.currentSrc) fail(); }));
  on(vid, 'playing', () => { if (wrap.dataset.state !== 'none') setState('playing'); });
  on(vid, 'pause', () => { if (!failed && wrap.dataset.state === 'playing') setState('paused'); });

  on(pauseBtn, 'click', () => {
    if (wrap.dataset.state === 'playing') { wantsPlay = false; store.set('paused'); pause(); setState('paused'); }
    else { wantsPlay = true; store.set(null); play(); }
  });

  // Start after `load` + idle so the poster and wordmark stay the LCP.
  let timer: number | undefined;
  const begin = () => { timer = idle(() => { if (wantsPlay) sync(); }) as unknown as number; };
  if (document.readyState === 'complete') begin(); else on(window, 'load', begin, { once: true });

  const io = new IntersectionObserver(([e]) => { inView = e.isIntersecting; sync(); }, { threshold: 0.15 });
  io.observe(hero);
  on(document, 'visibilitychange', sync);

  // ── Full view ────────────────────────────────────────────────────────────────────
  let pushed = false;
  let parked: unknown = null;
  if (dlg) {
    const fv = dlg.querySelector<HTMLVideoElement>('[data-vfull-video]')!;
    const fplay = dlg.querySelector<HTMLButtonElement>('[data-vfull-play]')!;
    const paintPlay = () => { const p = !fv.paused; fplay.textContent = p ? ct('c.video.btnPause') : ct('c.video.btnPlay'); fplay.setAttribute('aria-pressed', String(!p)); };
    const pickSources = () => {
      if (fv.querySelector('source')) return;
      // The full view always wants the bigger file.
      for (const s of vid.querySelectorAll('source')) {
        if (s.media) continue;
        const c = document.createElement('source'); c.src = s.src; c.type = s.type; fv.append(c);
      }
    };
    const openFull = () => {
      if (failed || dlg.open) return;
      pickSources();
      if (!fv.poster && fv.dataset.poster) fv.poster = fv.dataset.poster;
      parked = history.state;
      history.replaceState(null, '', location.href); // park Astro's state so Back is ours (see nav.ts)
      history.pushState({ ocdVideo: true }, '', location.href);
      pushed = true;
      pause();
      dlg.showModal();
      document.documentElement.style.overflow = 'hidden';
      if (!blocked) fv.play().catch(() => {});
      paintPlay();
    };
    const afterClose = () => {
      fv.pause();
      document.documentElement.style.overflow = '';
      if (pushed) history.back(); // the popstate handler restores the base entry
      requestAnimationFrame(() => { openBtn.focus(); sync(); });
    };
    on(openBtn, 'click', openFull);
    on(dlg, 'close', afterClose);
    on(dlg, 'click', (e: MouseEvent) => { if (e.target === dlg) dlg.close(); });
    on(dlg.querySelector('[data-vclose]')!, 'click', () => dlg.close());
    on(fplay, 'click', () => { fv.paused ? fv.play().catch(() => {}) : fv.pause(); });
    on(fv, 'play', paintPlay); on(fv, 'pause', paintPlay);
    on(window, 'popstate', () => {
      if (!pushed || history.state !== null) return;
      pushed = false;
      history.replaceState(parked, '', location.href);
      if (dlg.open) { document.documentElement.style.overflow = ''; dlg.close(); }
    });
    off.push(() => {
      if (dlg.open) { dlg.close(); }
      if (pushed) { pushed = false; history.replaceState(parked, '', location.href); }
      document.documentElement.style.overflow = '';
    });
  } else {
    openBtn.hidden = true;
  }

  return () => { off.forEach((f) => f()); io.disconnect(); clearTimeout(timer); pause(); };
});
