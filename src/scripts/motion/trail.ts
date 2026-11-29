import { type Env, on } from './env';

/** A short trail of 4 squares behind the cursor, snapped to an 8px grid, fading in steps. */
export function trail(env: Env) {
  const dots: HTMLElement[] = [];
  const hist: Array<[number, number]> = [];
  for (let i = 0; i < 4; i++) {
    const d = document.createElement('i');
    d.className = 'trail';
    d.setAttribute('aria-hidden', 'true');
    document.body.append(d);
    dots.push(d);
  }
  env.cleanups.push(() => dots.forEach((d) => d.remove()));

  let last = 0, idle: number | undefined;
  const alpha = [0.7, 0.5, 0.3, 0.15];
  on(env, window, 'pointermove', (e: PointerEvent) => {
    const now = performance.now();
    clearTimeout(idle);
    idle = window.setTimeout(() => dots.forEach((d) => (d.style.opacity = '0')), 220);
    if (now - last < 55) return;
    last = now;
    const x = Math.round(e.clientX / 8) * 8, y = Math.round(e.clientY / 8) * 8;
    const prev = hist[0];
    if (prev && prev[0] === x && prev[1] === y) return;
    hist.unshift([x, y]);
    hist.length = Math.min(hist.length, 5);
    dots.forEach((d, i) => {
      const h = hist[i + 1];
      if (!h) return;
      d.style.transform = `translate3d(${h[0] - 4}px, ${h[1] - 4}px, 0)`;
      d.style.opacity = String(alpha[i]);
    });
  });
  env.cleanups.push(() => clearTimeout(idle));
}
