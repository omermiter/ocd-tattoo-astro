// Flash designs uploaded as JPEG (or any image with an opaque white background) get a transparent-background copy:
//   src/assets/uploads/flash/<name>.<ext>  ->  src/assets/cutouts/<name>.<ext>.png
// Your originals are never changed. The site uses the cutout when one exists (see src/lib/flashArt.ts).
// Only white that is connected to the image border is removed, so white INSIDE a design (eyes, teeth) stays.
// Runs automatically before `npm run dev` and `npm run build`. Images that already have transparency are skipped.
import sharp from 'sharp';
import { readdirSync, mkdirSync, existsSync, statSync, rmSync } from 'node:fs';
import { join } from 'node:path';

const SRC = 'src/assets/uploads/flash';
const OUT = 'src/assets/cutouts';
const WHITE = 236;  // every channel >= this counts as background
const SOFT = 200;   // pixels touching the background and brighter than this fade out (keeps edges smooth)
mkdirSync(OUT, { recursive: true });

const files = existsSync(SRC) ? readdirSync(SRC).filter((f) => /\.(jpe?g|png|webp|gif|avif)$/i.test(f)) : [];
const wanted = new Set();
let made = 0, skipped = 0;

for (const f of files) {
  const out = join(OUT, `${f}.png`);
  const src = join(SRC, f);
  wanted.add(`${f}.png`);
  if (existsSync(out) && statSync(out).mtimeMs >= statSync(src).mtimeMs) continue;

  const { data, info } = await sharp(src).rotate().ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  const { width: w, height: h } = info;
  const n = w * h;
  // Already transparent? Leave it alone (no cutout file; the original is used).
  let transparent = 0;
  for (let i = 0; i < n; i++) if (data[i * 4 + 3] < 250) transparent++;
  if (transparent > n * 0.01) { wanted.delete(`${f}.png`); skipped++; continue; }

  const isBg = (i) => data[i * 4] >= WHITE && data[i * 4 + 1] >= WHITE && data[i * 4 + 2] >= WHITE;
  const bg = new Uint8Array(n);
  const stack = [];
  const seed = (i) => { if (!bg[i] && isBg(i)) { bg[i] = 1; stack.push(i); } };
  for (let x = 0; x < w; x++) { seed(x); seed((h - 1) * w + x); }
  for (let y = 0; y < h; y++) { seed(y * w); seed(y * w + w - 1); }
  while (stack.length) {
    const i = stack.pop(), x = i % w, y = (i / w) | 0;
    if (x > 0) seed(i - 1);
    if (x < w - 1) seed(i + 1);
    if (y > 0) seed(i - w);
    if (y < h - 1) seed(i + w);
  }
  const touches = (i) => {
    const x = i % w, y = (i / w) | 0;
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
      const xx = x + dx, yy = y + dy;
      if (xx >= 0 && xx < w && yy >= 0 && yy < h && bg[yy * w + xx]) return true;
    }
    return false;
  };
  const alpha = new Uint8Array(n).fill(255);
  for (let i = 0; i < n; i++) {
    if (bg[i]) { alpha[i] = 0; continue; }
    const m = Math.min(data[i * 4], data[i * 4 + 1], data[i * 4 + 2]);
    if (m > SOFT && touches(i)) alpha[i] = Math.round((255 * (255 - m)) / (255 - SOFT));
  }
  for (let i = 0; i < n; i++) data[i * 4 + 3] = alpha[i];
  await sharp(data, { raw: info }).png({ compressionLevel: 9 }).toFile(out);
  made++;
}

// Drop cutouts whose original was deleted.
for (const f of readdirSync(OUT)) if (f.endsWith('.png') && !wanted.has(f)) rmSync(join(OUT, f));
console.log(`cutouts: ${made} made, ${skipped} already transparent, ${files.length - made - skipped} up to date`);
