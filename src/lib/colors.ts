import sharp from 'sharp';
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, writeFileSync, statSync } from 'node:fs';
import { SWATCHES, type ColorName } from '../data/taxonomy';

const CACHE_DIR = 'node_modules/.cache/ocd';
const CACHE_FILE = `${CACHE_DIR}/colors.json`;
type Entry = { colors: ColorName[]; dominant: string };
let cache: Record<string, Entry> | null = null;
let dirty = false;

const load = () => {
  if (cache) return cache;
  try { cache = JSON.parse(readFileSync(CACHE_FILE, 'utf8')); } catch { cache = {}; }
  return cache!;
};
export function flushColorCache() {
  if (!dirty || !cache) return;
  mkdirSync(CACHE_DIR, { recursive: true });
  writeFileSync(CACHE_FILE, JSON.stringify(cache));
  dirty = false;
}

const hex = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const SW = SWATCHES.map((s) => ({ name: s.name, rgb: hex(s.hex) }));
const nearest = (r: number, g: number, b: number): ColorName =>
  (Math.max(r, g, b) - Math.min(r, g, b)) / (Math.max(r, g, b) || 1) < 0.18 ? 'black/gray' : SW.reduce((best, s) => {
    const d = (s.rgb[0] - r) ** 2 + (s.rgb[1] - g) ** 2 + (s.rgb[2] - b) ** 2;
    return d < best.d ? { d, name: s.name } : best;
  }, { d: Infinity, name: 'black/gray' as ColorName }).name;

/**
 * 3–5 dominant colours (named swatches) + one dominant hex for the placeholder.
 * Reads the file once at 48px, skips transparent pixels, buckets to 4-bit RGB, snaps the top buckets
 * to named swatches. Cached by path + size + mtime so builds stay fast.
 */
export async function extractColors(fsPath: string, kind: 'flash' | 'photo' = 'flash'): Promise<Entry> {
  const c = load();
  const st = statSync(fsPath);
  const key = createHash('md5').update(`${kind}:${fsPath}:${st.size}:${st.mtimeMs}`).digest('hex');
  if (c[key]) return c[key];

  const { data, info } = await sharp(fsPath).resize(48, 48, { fit: 'inside', kernel: 'nearest' }).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  const buckets = new Map<number, { n: number; r: number; g: number; b: number }>();
  let tr = 0, tg = 0, tb = 0, tn = 0;
  for (let i = 0; i < info.width * info.height; i++) {
    const [r, g, b, a] = [data[i * 4], data[i * 4 + 1], data[i * 4 + 2], data[i * 4 + 3]];
    if (a < 128) continue;
    tr += r; tg += g; tb += b; tn++;
    const mx = Math.max(r, g, b), mn = Math.min(r, g, b);
    const v = mx / 255, sat = mx ? (mx - mn) / mx : 0;
    // Flash art: ignore the dark outline. Photos: ignore skin tones and flat/low-saturation background, so the ink colours win.
    if (kind === 'flash' && v < 0.3) continue;
    if (kind === 'photo') {
      const h = mx === mn ? 0 : mx === r ? (((g - b) / (mx - mn)) * 60 + 360) % 360 : mx === g ? ((b - r) / (mx - mn)) * 60 + 120 : ((r - g) / (mx - mn)) * 60 + 240;
      const skin = h <= 50 && sat < 0.7 && v > 0.3;
      if (skin || sat < 0.18 && v > 0.35) continue;
    }
    const k = ((r >> 4) << 8) | ((g >> 4) << 4) | (b >> 4);
    const e = buckets.get(k) ?? { n: 0, r: 0, g: 0, b: 0 };
    e.n++; e.r += r; e.g += g; e.b += b;
    buckets.set(k, e);
  }
  const named = new Map<ColorName, number>();
  for (const e of buckets.values()) {
    const name = nearest(e.r / e.n, e.g / e.n, e.b / e.n);
    named.set(name, (named.get(name) ?? 0) + e.n);
  }
  const total = [...named.values()].reduce((a, b) => a + b, 0) || 1;
  // Keep swatches covering >=4% of opaque pixels; 3–5 of them.
  let colors = [...named.entries()].sort((a, b) => b[1] - a[1]).filter(([, n]) => n / total >= 0.04).map(([k]) => k).slice(0, 5);
  if (colors.length < 3) colors = [...named.entries()].sort((a, b) => b[1] - a[1]).map(([k]) => k).slice(0, 3);
  const dominant = tn ? `#${[tr, tg, tb].map((v) => Math.round(v / tn).toString(16).padStart(2, '0')).join('')}` : '#F5EBCD';
  const entry = { colors, dominant };
  c[key] = entry;
  dirty = true;
  return entry;
}

export const fsPathOf = (img: { fsPath?: string; src: string }): string | undefined => {
  const p = img.fsPath ?? img.src.replace(/\?.*$/, '').replace(/^\/@fs/, '');
  return p && existsSync(p) ? p : undefined;
};
