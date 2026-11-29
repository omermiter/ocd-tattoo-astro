import { type Env, q } from './env';

/** CRT power-on for the dark "game screen" (the drop section). Scroll-scrubbed, once per page view. */
export function screen(env: Env) {
  const { gsap, ScrollTrigger } = env;
  const sec = document.querySelector<HTMLElement>('[data-screen]');
  if (!sec) return;
  const bg = sec.querySelector<HTMLElement>('[data-screen-bg]')!;
  const inner = sec.querySelector<HTMLElement>('[data-screen-in]')!;
  const crt = sec.querySelector<HTMLElement>('[data-crt]')!;
  const line = crt.querySelector<HTMLElement>('.crt-line')!;
  const scan = sec.querySelector<HTMLElement>('.crt-scan')!;
  const tiles = q('[data-tile]', sec);
  const stamps = q('[data-stamp]', sec);

  const clip = (h: number, total: number) => (bg.style.clipPath = `inset(0 0 ${Math.max(0, total - h)}px 0)`);
  const finalize = () => {
    bg.style.clipPath = 'none';
    crt.style.visibility = 'hidden';
    gsap.set(inner, { opacity: 1, visibility: 'visible' });
    gsap.set(scan, { opacity: 0 });
  };

  const total = () => sec.offsetHeight;
  gsap.set(inner, { opacity: 0 });
  gsap.set(tiles, { opacity: 0 });
  crt.style.visibility = 'visible';
  clip(4, total());

  let tilesIn = false;
  const showTiles = () => {
    if (tilesIn) return;
    tilesIn = true;
    gsap.to(tiles, { opacity: 1, y: 0, duration: 0.2, ease: 'steps(3)', stagger: 0.05 });
    gsap.fromTo(tiles, { y: 12 }, { y: 0, duration: 0.2, ease: 'steps(3)', stagger: 0.05 });
    // Cleared stamps: small stepped shake once their tile is in.
    gsap.fromTo(stamps, { x: -4 }, { x: 0, duration: 0.3, ease: 'steps(5)', delay: 0.5, stagger: 0.08 });
  };

  const p = { v: 0 };
  const st = ScrollTrigger.create({
    trigger: sec,
    start: 'top 85%',
    end: 'top 15%',
    scrub: 0.3,
    onUpdate: (self) => {
      const v = self.progress;
      p.v = v;
      // line of light → expands vertically into the screen
      const h = 4 + Math.pow(v, 1.6) * (Math.max(total(), innerHeight * 1.4) - 4);
      clip(h, total());
      gsap.set(line, { opacity: v < 0.12 ? 1 : 0 });
      // one frame of scanlines
      gsap.set(scan, { opacity: v > 0.45 && v < 0.55 ? 1 : 0 });
      if (v > 0.6) { gsap.set(inner, { opacity: Math.min(1, (v - 0.6) / 0.25) }); showTiles(); }
      if (v >= 1) { finalize(); st.kill(); }
    },
  });
  // If we land past the section (reload / anchor), skip straight to the final state.
  if (st.progress >= 1) { finalize(); tilesIn = true; gsap.set(tiles, { opacity: 1 }); st.kill(); }
  env.cleanups.push(() => { st.kill(); finalize(); });
}
