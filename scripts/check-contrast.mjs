// WCAG contrast check for the "Burnt sienna" tokens in src/styles/global.css.
// Fails (exit 1) if any TEXT pair is below AA 4.5:1. Non-text UI pairs need 3:1.
// Runs as part of `npm run build`.
import { readFileSync } from 'node:fs';

const css = readFileSync(new URL('../src/styles/global.css', import.meta.url), 'utf8');
const block = (start) => {
  const i = css.indexOf(start);
  if (i < 0) throw new Error(`token block not found: ${start}`);
  const body = css.slice(css.indexOf('{', i) + 1, css.indexOf('}', i));
  return Object.fromEntries([...body.matchAll(/--([\w-]+):\s*(#[0-9a-fA-F]{6})/g)].map((m) => [m[1], m[2]]));
};
const paper = block(':root {');
const screen = { ...paper, ...block('.screen,') }; // screen overrides paper

const lin = (c) => { c /= 255; return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; };
const lum = (h) => { const [r, g, b] = [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)); return 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b); };
const ratio = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };

// [foreground, background, minimum, what it is, (optional) 'paper' = only check on the paper table]
const TEXT = 4.5, UI = 3;
const pairs = [
  ['text', 'bg', TEXT, 'body text'], ['text', 'panel', TEXT, 'text on tiles/cards/fields'],
  ['text-dim', 'bg', TEXT, 'secondary text'], ['text-dim', 'panel', TEXT, 'secondary text on panels'],
  ['detail-text', 'bg', TEXT, 'sienna text (Reserved, Cleared, tile numbers)'], ['detail-text', 'panel', TEXT, 'sienna text on panels'],
  ['accent-ink', 'accent-strong', TEXT, 'button label on terracotta fill'], ['accent-ink', 'accent-hover', TEXT, 'button label on hover fill'],
  ['detail-ink', 'detail', TEXT, 'text on sandy fills (drop pill, tags)'],
  ['accent-strong', 'bg', TEXT, 'link / active-nav text on page'], ['accent-strong', 'panel', TEXT, 'link / active-nav text on panels'],
  ['accent', 'bg', UI, 'terracotta as UI element (outline, selector, focus ring)'], ['accent', 'panel', UI, 'terracotta as UI element on panels'],
  ['danger', 'bg', TEXT, 'form error on page'], ['danger', 'panel', TEXT, 'form error on panel'],
  ['focus', 'bg', UI, 'focus ring'],
  ['detail', 'bg', 0, 'XP bar / ticker / decorative marks: informational only'],
  // Homepage (landing page). Paper-only: on the .screen table `bg` is itself the dark brown, so these names mean something else there.
  ['cta-ink', 'cta', TEXT, 'homepage booking-button label on terracotta', 'paper'],
  ['cta-ink', 'detail', TEXT, 'homepage booking-button label on the sandy hover fill', 'paper'],
  ['bg', 'ink-deep', TEXT, 'beige text on the dark bands (video, mid CTA, footer)', 'paper'],
  ['line', 'ink-deep', TEXT, '#E0CCB0 meta text on the dark bands', 'paper'],
  ['detail', 'ink-deep', TEXT, '#F4A460 highlight text on the dark bands', 'paper'],
  // Deliberately NOT checked: the giant footer wordmark (sienna #A0522D on --ink-deep = 2.98:1). It is decorative and aria-hidden.
];

let bad = 0;
for (const [name, t] of [['paper', paper], ['screen', screen]]) {
  for (const [fg, bg, min, what, only] of pairs) {
    if (only && only !== name) continue;
    if (!t[fg] || !t[bg]) { console.error(`✗ ${name}: missing token --${fg} or --${bg}`); bad++; continue; }
    const r = ratio(t[fg], t[bg]);
    const ok = r >= min;
    if (!ok) bad++;
    console.log(`${ok ? '✓' : '✗'} ${name.padEnd(6)} ${('--' + fg).padEnd(14)} on ${('--' + bg).padEnd(13)} ${r.toFixed(2).padStart(5)}:1 (min ${min})  ${what}`);
  }
}
if (bad) { console.error(`\n${bad} contrast pair(s) failed. Darken the text color (or lighten it inside the screen). Never whiten the paper.`); process.exit(1); }
console.log('\nAll contrast pairs pass.');
