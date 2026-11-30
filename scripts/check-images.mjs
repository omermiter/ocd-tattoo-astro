// After `astro build`: makes sure no page ships an original, un-resized PNG/JPEG (over 100 KB) as an <img>.
// Every upload should go through the image pipeline (FlashImg / <Image>), which makes resized WebP files.
// Fails the build (so a slow page never goes live by accident) and says which page and file.
import { readdirSync, readFileSync, statSync, existsSync } from 'node:fs';
import { join } from 'node:path';

const walk = (d) => readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(join(d, e.name)) : e.name.endsWith('.html') ? [join(d, e.name)] : []));
const LIMIT = 100 * 1024;
const bad = [];
let imgs = 0, bytes = 0;
for (const f of walk('dist')) {
  const html = readFileSync(f, 'utf8');
  for (const m of html.matchAll(/<img\b[^>]*>/g)) {
    const src = m[0].match(/\ssrc="(\/[^"]+)"/)?.[1];
    if (!src) continue;
    const p = join('dist', src.split('?')[0]);
    if (!existsSync(p)) continue;
    const size = statSync(p).size;
    imgs++; bytes += size;
    if (/\.(png|jpe?g)$/i.test(p) && size > LIMIT) bad.push(`${f.replace(/^dist/, '').replace(/index\.html$/, '') || '/'}  ${src.split('/').pop()}  ${Math.round(size / 1024)} KB`);
  }
}
if (bad.length) {
  console.error('\nImage check failed: these pages use an original image that was not resized:\n  ' + [...new Set(bad)].join('\n  '));
  console.error('\nUse <FlashImg> (flash art) or <Image> from astro:assets (photos) so it becomes a small WebP.');
  process.exit(1);
}
console.log(`Image check passed: ${imgs} <img> tags, none ship an un-resized original over 100 KB.`);
