// After `astro build`: adds a strict Content-Security-Policy to every page.
// GitHub Pages cannot send security headers, so the policy goes in as a <meta> tag. What it does:
//  - scripts may only run if they are our own files, or an inline script whose exact content we hashed here
//    (so an injected <script> or javascript: link cannot run), plus Google Analytics and Cloudflare analytics
//  - nothing can be framed, no plugins (object-src), no <base> tricks, forms only post to this site
//  - the contact form may only talk to our worker
// The same policy (one hash set for the whole site) goes on every page, because page-to-page navigation keeps the first page's policy.
import { createHash } from 'node:crypto';
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const walk = (d) => readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(join(d, e.name)) : e.name.endsWith('.html') ? [join(d, e.name)] : []));
const files = walk('dist');

// Anti-framing: CSP frame-ancestors only works as a header, so this hides the page and breaks out if someone frames it.
const FRAMEBUST = `if (self !== top) { document.documentElement.style.display = 'none'; try { top.location.href = self.location.href; } catch (e) {} }`;

const hashes = new Set([createHash('sha256').update(FRAMEBUST).digest('base64')]);
for (const f of files) {
  for (const m of readFileSync(f, 'utf8').matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/g)) {
    const attrs = m[1];
    if (/\bsrc=/.test(attrs) || /application\/(ld\+)?json/.test(attrs)) continue; // files are covered by 'self'; JSON blocks are data, never executed
    hashes.add(createHash('sha256').update(m[2]).digest('base64'));
  }
}

const worker = readFileSync('src/lib/contact.ts', 'utf8').match(/CONTACT_ENDPOINT\s*=\s*'([^']+)'/)?.[1];
if (!worker) { console.error('CSP: could not find CONTACT_ENDPOINT in src/lib/contact.ts'); process.exit(1); }

// Meta Pixel domains are allowed only when a Pixel ID is set in the settings; the pixel itself only loads after consent.
const settings = JSON.parse(readFileSync('src/content/settings.json', 'utf8'));
const META = settings.meta_pixel_id ? ['https://connect.facebook.net', 'https://www.facebook.com'] : [];
const GA = ['https://www.googletagmanager.com', 'https://*.google-analytics.com', 'https://*.analytics.google.com', 'https://*.g.doubleclick.net'];
const policy = [
  `default-src 'self'`,
  `script-src 'self' ${[...hashes].map((h) => `'sha256-${h}'`).join(' ')} https://www.googletagmanager.com https://static.cloudflareinsights.com ${META.filter((m) => m.includes('connect')).join(' ')}`.trim(),
  `style-src 'self' 'unsafe-inline'`, // Astro writes style attributes; styles cannot run code
  `img-src 'self' data: blob: ${[...GA, ...META].join(' ')}`,
  `font-src 'self'`,
  `media-src 'self'`,
  `connect-src 'self' ${new URL(worker).origin} ${GA.join(' ')} https://cloudflareinsights.com ${META.join(' ')}`.trim(),
  `object-src 'none'`,
  `frame-src 'none'`,
  `base-uri 'self'`,
  `form-action 'self'`,
  `manifest-src 'self'`,
  `upgrade-insecure-requests`,
].join('; ');

const tags =
  `<meta http-equiv="Content-Security-Policy" content="${policy}">` +
  `<meta name="referrer" content="strict-origin-when-cross-origin">` +
  `<script>${FRAMEBUST}</script>`;

let n = 0;
for (const f of files) {
  const html = readFileSync(f, 'utf8');
  if (html.includes('http-equiv="Content-Security-Policy"')) continue;
  // After the charset meta when there is one: the browser must see the charset in the first 1024 bytes, and the policy is long.
  const charset = /<meta charset=[^>]*>/i;
  const next = charset.test(html) ? html.replace(charset, (m) => `${m}${tags}`) : html.replace(/<head([^>]*)>/i, (m) => `${m}${tags}`);
  if (next === html) { console.error(`CSP: no <head> in ${f}`); process.exit(1); }
  writeFileSync(f, next);
  n++;
}
console.log(`CSP added to ${n} pages (${hashes.size} script hashes).`);
