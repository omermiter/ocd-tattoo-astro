import { onPage } from './lifecycle';

/**
 * Homepage studio video (in the About section). The video is decoration on top of a poster, never on the critical path.
 *  - Plays when at least half of it is in view, pauses when it leaves (and when the tab is hidden).
 *  - Reduced motion or Save-Data (or a 2g link): poster only, plays when the visitor taps.
 *  - A visible pause/play button (aria-pressed) is always there (WCAG 2.2.2). Autoplay refused: the poster stays.
 */
function holdBack(): boolean {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return true;
  const c = (navigator as any).connection;
  return !!(c?.saveData || /(^|-)2g$/.test(c?.effectiveType ?? ''));
}

onPage(() => {
  const frame = document.querySelector<HTMLElement>('[data-vband]');
  if (!frame) return;
  const vid = frame.querySelector<HTMLVideoElement>('[data-vvid]')!;
  const toggle = frame.querySelector<HTMLButtonElement>('[data-vtoggle]')!;
  const ring = frame.querySelector<HTMLElement>('[data-vring]')!;
  const off: Array<() => void> = [];
  const on = <T extends EventTarget>(t: T, ev: string, fn: (e: any) => void) => { t.addEventListener(ev, fn); off.push(() => t.removeEventListener(ev, fn)); };

  let wants = !holdBack(); // what the visitor (or the defaults) want
  let inView = false;
  let failed = false;

  const paint = (playing: boolean) => {
    frame.dataset.state = playing ? 'playing' : vid.currentTime > 0 ? 'paused' : 'poster';
    toggle.setAttribute('aria-pressed', String(!playing));
    toggle.setAttribute('aria-label', playing ? toggle.dataset.labelPause! : toggle.dataset.labelPlay!);
  };
  const play = async () => {
    if (failed) return;
    try { await vid.play(); paint(true); } catch { paint(false); }
  };
  const pause = () => { vid.pause(); paint(false); };
  const sync = () => (wants && inView && !document.hidden ? play() : vid.paused ? undefined : pause());

  const io = new IntersectionObserver((es) => { inView = es[es.length - 1].isIntersecting; sync(); }, { threshold: 0.5 });
  io.observe(frame);
  off.push(() => io.disconnect());

  on(toggle, 'click', () => { wants = vid.paused; wants ? play() : pause(); });
  on(ring, 'click', () => { wants = true; play(); });
  on(vid, 'error', () => { failed = true; paint(false); });
  on(vid.querySelector('source:last-child') ?? vid, 'error', () => { failed = true; paint(false); });
  on(document, 'visibilitychange', sync);
  paint(false);
  return () => { off.forEach((f) => f()); vid.pause(); };
});
