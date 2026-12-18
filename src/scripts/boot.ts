import { onPage } from './lifecycle';
import { setSound, soundOn, coin } from './sound';
import { ct } from './i18n';
import './consent';
import './inquiry-log';
import './langbar';
import './nav';
import './search';
import './hero-video';

const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

// ── Sound + night toggles (always available, no animation library needed) ──────────
function theme(night: boolean) {
  const root = document.documentElement;
  if (night) root.setAttribute('data-theme', 'night'); else root.removeAttribute('data-theme');
  try { localStorage.setItem('ocd-theme', night ? 'night' : 'paper'); } catch { /* storage unavailable */ }
  document.getElementById('night')?.setAttribute('aria-pressed', String(night));
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', night ? '#2A1A14' : '#F5F5DC');
}

onPage(() => {
  const off: Array<() => void> = [];
  const on = <T extends EventTarget>(t: T, ev: string, fn: (e: any) => void) => { t.addEventListener(ev, fn); off.push(() => t.removeEventListener(ev, fn)); };

  const snd = document.getElementById('snd');
  const sndState = document.getElementById('snd-state');
  const paintSnd = () => {
    snd?.setAttribute('aria-pressed', String(soundOn()));
    if (sndState) sndState.textContent = soundOn() ? ct('c.on') : ct('c.off');
  };
  paintSnd();
  if (snd) on(snd, 'click', () => { setSound(!soundOn()); paintSnd(); if (soundOn()) coin(); });

  const nightBtn = document.getElementById('night');
  nightBtn?.setAttribute('aria-pressed', String(document.documentElement.getAttribute('data-theme') === 'night'));
  if (nightBtn) on(nightBtn, 'click', () => theme(document.documentElement.getAttribute('data-theme') !== 'night'));

  // Easter egg: ↑ ↑ ↓ ↓ ← → ← → B A switches to Night mode (and back).
  const seq = ['ArrowUp', 'ArrowUp', 'ArrowDown', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'ArrowLeft', 'ArrowRight', 'b', 'a'];
  let pos = 0;
  on(window, 'keydown', (e: KeyboardEvent) => {
    const t = e.target as HTMLElement;
    if (t && /INPUT|TEXTAREA|SELECT/.test(t.tagName)) return;
    const k = e.key.length === 1 ? e.key.toLowerCase() : e.key;
    pos = k === seq[pos] ? pos + 1 : k === seq[0] ? 1 : 0;
    if (pos === seq.length) {
      pos = 0;
      const night = document.documentElement.getAttribute('data-theme') !== 'night';
      theme(night);
      const toast = document.createElement('p');
      toast.className = 'toast';
      toast.setAttribute('role', 'status');
      toast.textContent = night ? ct('c.toast.night') : ct('c.toast.paper');
      document.body.append(toast);
      setTimeout(() => toast.remove(), 2200);
    }
  });

  return () => off.forEach((f) => f());
});

// ── Animation layer: lazy, and skipped entirely for reduced motion ────────────────
let cleanupMotion: (() => void) | null = null;
let seq = 0;
onPage(() => {
  const mine = ++seq;
  // Reduced motion, and the calm document pages (terms, privacy, accessibility): no intro, cursor trail or parallax.
  if (reduced() || document.documentElement.hasAttribute('data-calm')) { document.documentElement.classList.remove('intro'); return; }
  import('./motion/index').then(async (m) => {
    const c = await m.initMotion();
    if (mine !== seq) { c(); return; } // navigated away while loading
    cleanupMotion = c;
  });
  return () => { cleanupMotion?.(); cleanupMotion = null; seq++; };
});

// ── Page transitions: pixel wipe ────────────────────────────────────────────────
let wipeBusy = false;
function wipeCells() {
  const el = document.getElementById('wipe');
  if (!el) return null;
  if (!el.childElementCount) {
    const cols = innerWidth < 600 ? 6 : 12;
    const rows = Math.ceil(innerHeight / (innerWidth / cols));
    el.style.gridTemplateColumns = `repeat(${cols}, 1fr)`;
    el.style.gridTemplateRows = `repeat(${rows}, 1fr)`;
    for (let i = 0; i < cols * rows; i++) el.append(document.createElement('i'));
  }
  return [...el.children] as HTMLElement[];
}
document.addEventListener('astro:before-preparation', (e: any) => {
  // Browsers with native View Transitions morph the hero image; the pixel wipe is the fallback for the rest.
  if (reduced() || wipeBusy || 'startViewTransition' in document) return;
  const cells = wipeCells();
  if (!cells) return;
  wipeBusy = true;
  const orig = e.loader;
  e.loader = async () => {
    await import('./motion/wipe').then((w) => w.wipeIn(cells));
    await orig();
  };
});
document.addEventListener('astro:after-swap', () => { document.getElementById('wipe')?.replaceChildren(); });
document.addEventListener('astro:page-load', () => {
  if (!wipeBusy) return;
  const cells = wipeCells();
  wipeBusy = false;
  if (cells) import('./motion/wipe').then((w) => w.wipeOut(cells));
});
