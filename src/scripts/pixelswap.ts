/**
 * Hover cross-dissolve in pixel squares.
 *  - Work tiles: tattoo photo → original flash design (when linked)
 *  - Cleared flash tiles: pixel design → tattoo photo
 * Plain canvas + rAF, no animation library. Instant under reduced motion.
 */
const CELL = 24;
const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

type Source = () => Promise<CanvasImageSource | null>;

function bind(host: HTMLElement, trigger: HTMLElement, canvas: HTMLCanvasElement, source: Source, off: Array<() => void>) {
  const ctx = canvas.getContext('2d')!;
  let comp: CanvasImageSource | null = null;
  let order: number[] = [], cols = 0, w = 0, h = 0;
  let p = 0, target = 0, raf = 0, last = 0;

  const prep = async () => {
    const s = await source();
    if (!s) return false;
    w = host.clientWidth; h = host.clientHeight;
    canvas.width = w; canvas.height = h;
    cols = Math.ceil(w / CELL);
    order = [...Array(cols * Math.ceil(h / CELL)).keys()].sort(() => Math.random() - 0.5);
    comp = s;
    return true;
  };
  const paint = () => {
    if (!comp) return;
    ctx.clearRect(0, 0, w, h);
    const n = Math.round(p * order.length);
    for (let i = 0; i < n; i++) {
      const x = (order[i] % cols) * CELL, y = Math.floor(order[i] / cols) * CELL;
      ctx.drawImage(comp, x, y, CELL, CELL, x, y, CELL, CELL);
    }
  };
  const step = (t: number) => {
    if (t - last >= 40) { // 10 stepped frames over ~400ms
      last = t;
      p = Math.max(0, Math.min(1, p + Math.sign(target - p) * 0.1));
      paint();
    }
    raf = Math.abs(target - p) > 0.001 ? requestAnimationFrame(step) : 0;
  };
  const go = async (to: number) => {
    if (to && !comp && !(await prep())) return;
    target = to;
    if (reduced()) { p = to; paint(); return; }
    if (!raf) raf = requestAnimationFrame(step);
  };
  const enter = () => void go(1), leave = () => void go(0);
  for (const [t, f] of [['pointerenter', enter], ['pointerleave', leave], ['focusin', enter], ['focusout', leave]] as const) {
    trigger.addEventListener(t, f); off.push(() => trigger.removeEventListener(t, f));
  }
  off.push(() => cancelAnimationFrame(raf));
}

const loadImg = (src: string) => new Promise<HTMLImageElement>((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = src; });

export function bindSwaps(root: ParentNode, fine: boolean): () => void {
  const off: Array<() => void> = [];
  if (!fine) return () => {};

  // Work tiles → flash design
  root.querySelectorAll<HTMLElement>('[data-art][data-flash-src]').forEach((frame) => {
    const canvas = frame.querySelector<HTMLCanvasElement>('[data-dissolve]');
    const trigger = frame.closest<HTMLElement>('[data-hit]');
    if (!canvas || !trigger) return;
    bind(frame, trigger, canvas, async () => {
      const img = await loadImg(frame.dataset.flashSrc!).catch(() => null);
      if (!img) return null;
      const w = frame.clientWidth, h = frame.clientHeight;
      const c = document.createElement('canvas'); c.width = w; c.height = h;
      const g = c.getContext('2d')!;
      g.fillStyle = getComputedStyle(document.documentElement).getPropertyValue('--panel').trim() || 'transparent';
      g.fillRect(0, 0, w, h);
      // Real pixel art: whole-number upscale, crisp. Bigger images (drawings, photos): smooth fit at the same 70% box.
      const big = Math.max(img.naturalWidth, img.naturalHeight) > 128;
      g.imageSmoothingEnabled = big;
      const k = big ? (Math.min(w, h) * 0.7) / Math.max(img.naturalWidth, img.naturalHeight) : Math.max(1, Math.floor((Math.min(w, h) * 0.7) / img.naturalWidth));
      const iw = Math.round(img.naturalWidth * k), ih = Math.round(img.naturalHeight * k);
      g.drawImage(img, Math.round((w - iw) / 2), Math.round((h - ih) / 2), iw, ih);
      return c;
    }, off);
  });

  // Cleared flash tiles → tattoo photo
  root.querySelectorAll<HTMLElement>('[data-hit][data-swap-src]').forEach((hit) => {
    const art = hit.querySelector<HTMLElement>('[data-art]');
    const photo = hit.querySelector<HTMLImageElement>('.swap img');
    const canvas = hit.querySelector<HTMLCanvasElement>('[data-swap]');
    if (!art || !photo || !canvas) return;
    bind(art, hit, canvas, async () => {
      if (!photo.complete) await new Promise((r) => { photo.onload = photo.onerror = () => r(null); });
      if (!photo.naturalWidth) return null;
      const w = art.clientWidth, h = art.clientHeight;
      const c = document.createElement('canvas'); c.width = w; c.height = h;
      const g = c.getContext('2d')!;
      const s = Math.max(w / photo.naturalWidth, h / photo.naturalHeight); // object-fit: cover, no filtering of the photo
      const iw = photo.naturalWidth * s, ih = photo.naturalHeight * s;
      g.drawImage(photo, (w - iw) / 2, (h - ih) / 2, iw, ih);
      return c;
    }, off);
  });

  return () => off.forEach((f) => f());
}
