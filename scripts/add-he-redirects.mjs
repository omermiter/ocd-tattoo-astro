// Hebrew used to live at /he/... and is now the main site at /... . GitHub Pages cannot send real 301s, so every old
// /he/ URL gets a small page that sends visitors (and tells search engines) to the new address: meta refresh + canonical + noindex.
// Runs after the build; the SEO check treats these pages as noindex.
import { readdirSync, readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { join, dirname } from 'node:path';

const SITE = 'https://ocdtattoo.com';
const walk = (d) => readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(join(d, e.name)) : e.name.endsWith('.html') ? [join(d, e.name)] : []));

let n = 0;
for (const f of walk('dist')) {
  const rel = f.replace(/^dist\//, '');
  if (rel.startsWith('en/') || rel.startsWith('he/') || rel === '404.html') continue;
  const path = '/' + rel.replace(/index\.html$/, '');
  const to = SITE + path;
  const html = `<!doctype html>
<html lang="he" dir="rtl">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>OCD Tattoo | עוברים לכתובת החדשה</title>
<meta name="description" content="הדף עבר לכתובת חדשה.">
<meta name="robots" content="noindex">
<link rel="canonical" href="${to}">
<meta http-equiv="refresh" content="0; url=${path}">
<script>location.replace(${JSON.stringify(path)} + location.search + location.hash);</script>
</head>
<body><p><a href="${path}">הדף עבר לכתובת החדשה</a></p></body>
</html>
`;
  const out = join('dist', 'he', rel);
  mkdirSync(dirname(out), { recursive: true });
  writeFileSync(out, html);
  n++;
}
console.log(`Redirect pages from the old /he/ URLs: ${n}`);
