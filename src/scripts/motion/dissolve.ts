import { type Env, q, on } from './env';

/** Portfolio hover: pixel-square cross-dissolve from the tattoo photo to its original flash design. */
export function dissolve(env: Env) {
  if (!env.fine) return;
  const { gsap } = env;

  q('[data-frame][data-flash-src]').forEach((frame) => {
    const canvas = frame.querySelector<HTMLCanvasElement>('[data-dissolve]');
    const src = frame.dataset.flashSrc;
    if (!canvas || !src) return;
    const ctx = canvas.getContext('2d')!;
    let comp: HTMLCanvasElement | null = null;
    let order: number[] = [];
    let cols = 0, rows = 0, cs = 0;
    const state = { p: 0 };
    let tween: gsap.core.Tween | null = null;
    let img: HTMLImageElement | null = null;

    const build = () => {
      const w = frame.clientWidth, h = frame.clientHeight;
      canvas.width = w; canvas.height = h;
      cs = 24;
      cols = Math.ceil(w / cs); rows = Math.ceil(h / cs);
      order = [...Array(cols * rows).keys()].sort(() => Math.random() - 0.5);
      comp = document.createElement('canvas');
      comp.width = w; comp.height = h;
      const c = comp.getContext('2d')!;
      c.fillStyle = getComputedStyle(frame).getPropertyValue('--panel') || 'transparent';
      c.fillRect(0, 0, w, h);
      const n = img!.naturalWidth, nh = img!.naturalHeight;
      // Real pixel art: whole-number upscale, crisp. Bigger images (drawings, photos): smooth fit at the same 70% box.
      const big = Math.max(n, nh) > 128;
      c.imageSmoothingEnabled = big;
      const k = big ? (Math.min(w, h) * 0.7) / Math.max(n, nh) : Math.max(1, Math.floor((Math.min(w, h) * 0.7) / n));
      const iw = Math.round(n * k), ih = Math.round(nh * k);
      c.drawImage(img!, Math.round((w - iw) / 2), Math.round((h - ih) / 2), iw, ih);
    };

    const paint = () => {
      if (!comp) return;
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      const count = Math.round(state.p * order.length);
      for (let i = 0; i < count; i++) {
        const idx = order[i];
        const x = (idx % cols) * cs, y = Math.floor(idx / cols) * cs;
        ctx.drawImage(comp, x, y, cs, cs, x, y, cs, cs);
      }
    };

    const go = (to: number) => {
      tween?.kill();
      tween = gsap.to(state, { p: to, duration: 0.5, ease: 'steps(10)', onUpdate: paint });
    };
    const enter = () => {
      if (!img) {
        img = new Image();
        img.onload = () => { build(); go(1); };
        img.src = src;
      } else { if (!comp) build(); go(1); }
    };
    on(env, frame, 'pointerenter', enter);
    on(env, frame, 'pointerleave', () => go(0));
    on(env, frame, 'focusin', enter);
    on(env, frame, 'focusout', () => go(0));
    env.cleanups.push(() => tween?.kill());
  });
}
