import { type Env, q, on } from './env';
import { ct } from '../i18n';

export function hero(env: Env) {
  const { gsap, ScrollTrigger } = env;
  const root = document.documentElement;
  const sec = document.querySelector<HTMLElement>('[data-hero]');
  if (!sec) { root.classList.remove('intro'); return; }
  const sheet = sec.querySelector<HTMLElement>('.sheet')!;
  const wm = sec.querySelector<HTMLElement>('[data-wm]')!;
  const h1 = sec.querySelector<HTMLElement>('h1')!;
  const tiles = q<HTMLElement>('[data-ht]', sec);
  const inners = q<HTMLElement>('[data-ht-in]', sec);
  const vwrap = sec.querySelector<HTMLElement>('[data-vwin-wrap]'); // the video window: the heaviest sticker
  const vwin = sec.querySelector<HTMLElement>('[data-vwin]');

  const finish = () => {
    root.classList.remove('intro');
    root.classList.add('intro-done', 'grid-on');
    try { localStorage.setItem('ocd-booted', '1'); } catch { /* storage unavailable */ }
  };

  // ── Intro (first visit only, ≤1.4s, skippable). Wordmark + tile stamps are pure CSS (see Hero.astro);
  //    here we only add the tagline decode and the bookkeeping. ───────────────────────────────────────────────
  if (root.classList.contains('intro')) {
    const text = h1.textContent ?? '';
    const tw = gsap.to(h1, { duration: 0.6, delay: 0.7, scrambleText: { text, chars: '01#/▮', speed: 0.7, revealDelay: 0.1 } });
    const done = gsap.delayedCall(1.4, finish);
    const skip = () => {
      root.classList.add('skip');
      tw.progress(1);
      done.kill();
      finish();
    };
    on(env, window, 'pointerdown', skip, { once: true });
    on(env, window, 'keydown', skip, { once: true });
    env.cleanups.push(() => { tw.kill(); done.kill(); });
  } else {
    root.classList.add('grid-on');
  }

  // ── Counters tick up in stepped frames ─────────────────────────────────────────
  q<HTMLElement>('[data-count]').forEach((el) => {
    const end = Number(el.dataset.count);
    if (!Number.isFinite(end) || end <= 0) return;
    const o = { v: 0 };
    el.textContent = '0';
    gsap.to(o, { v: end, duration: 0.18 * Math.min(end, 10) + 0.2, ease: `steps(${Math.max(1, Math.min(end, 14))})`, delay: root.classList.contains('intro') ? 1.2 : 0.2, onUpdate: () => { el.textContent = String(Math.round(o.v)); } });
  });

  // ── Cursor parallax: tiles drift by depth, snapped to whole pixels ──────────────
  if (env.fine) {
    const max = 28;
    const move = (e: PointerEvent) => {
      const r = sheet.getBoundingClientRect();
      const nx = (e.clientX - r.left) / r.width - 0.5;
      const ny = (e.clientY - r.top) / r.height - 0.5;
      if (vwrap) gsap.to(vwrap, { x: Math.round(-nx * max * 0.25 * 2), y: Math.round(-ny * max * 0.25 * 2), duration: 0.5, ease: 'steps(5)', overwrite: 'auto', snap: { x: 1, y: 1 } });
      tiles.forEach((t) => {
        const d = Number(t.dataset.depth || 0.5);
        gsap.to(t, { x: Math.round(-nx * max * d * 2), y: Math.round(-ny * max * d * 2), duration: 0.5, ease: 'steps(5)', overwrite: 'auto', snap: { x: 1, y: 1 } });
      });
    };
    const leave = () => [...tiles, ...(vwrap ? [vwrap] : [])].forEach((t) => gsap.to(t, { x: 0, y: 0, duration: 0.4, ease: 'steps(4)', overwrite: 'auto' }));
    on(env, sheet, 'pointermove', move);
    on(env, sheet, 'pointerleave', leave);
  }

  // ── Scrolling out: wordmark scales and slides; tiles move at different speeds ────
  const trig = { trigger: sec, start: 'top top', end: 'bottom top', scrub: true };
  gsap.to(wm, { yPercent: -14, scale: 1.1, ease: 'none', scrollTrigger: trig });
  // The window scales down a little and rises faster than the wordmark.
  if (vwin) gsap.to(vwin, { y: -150, scale: 0.92, ease: 'none', scrollTrigger: trig });
  tiles.forEach((t) => {
    const d = Number(t.dataset.depth || 0.5);
    gsap.to(t.querySelector('[data-ht-in]'), { y: -160 * d, ease: 'none', scrollTrigger: trig });
  });

  // ── Hovering the window: the title scrambles to "WATCH FULL" ─────────────────────
  const vopen = vwrap?.querySelector<HTMLElement>('[data-vopen]');
  const vtitle = vwrap?.querySelector<HTMLElement>('[data-vtitle]');
  if (env.fine && vopen && vtitle) {
    const label = vtitle.dataset.label ?? vtitle.textContent ?? '';
    const to = (text: string) => gsap.to(vtitle, { duration: 0.45, overwrite: true, scrambleText: { text, chars: '01#/▮', speed: 0.8 } });
    on(env, vopen, 'pointerenter', () => to(ct('c.video.watch')));
    on(env, vopen, 'pointerleave', () => to(label));
    on(env, vopen, 'focus', () => to(ct('c.video.watch')));
    on(env, vopen, 'blur', () => to(label));
  }

  // ── Ticker: slow, reacts to scroll velocity, pauses on hover ────────────────────
  const track = sec.querySelector<HTMLElement>('[data-ticker-track]');
  const ticker = sec.querySelector<HTMLElement>('[data-ticker]');
  if (track && ticker) {
    const set = track.firstElementChild as HTMLElement;
    // Left-to-right the band slides left; in right-to-left it mirrors and slides right (the track itself stays ltr so the maths is the same).
    const rtl = document.documentElement.dir === 'rtl';
    const loop = rtl
      ? gsap.fromTo(track, { x: () => -set.offsetWidth }, { x: 0, duration: () => set.offsetWidth / 48, ease: 'none', repeat: -1, snap: { x: 1 } })
      : gsap.to(track, { x: () => -set.offsetWidth, duration: () => set.offsetWidth / 48, ease: 'none', repeat: -1, snap: { x: 1 } });
    let target = 1, hover = false;
    const tick = () => {
      const v = Math.abs(ScrollTrigger.getAll()[0]?.getVelocity?.() ?? 0);
      target = hover ? 0 : 1 + Math.min(v / 500, 5);
      loop.timeScale(loop.timeScale() + (target - loop.timeScale()) * 0.12);
    };
    gsap.ticker.add(tick);
    env.cleanups.push(() => gsap.ticker.remove(tick));
    on(env, ticker, 'pointerenter', () => (hover = true));
    on(env, ticker, 'pointerleave', () => (hover = false));
  }
}
