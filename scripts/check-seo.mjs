// After the build: checks every page of both languages for the SEO basics, and fails on any problem.
//  - <html lang> and dir match the language of the URL
//  - hreflang en / he / x-default present, absolute, and RECIPROCAL (each page's counterpart links back)
//  - canonical points at the page itself, in its own language (never Hebrew -> English)
//  - title and description exist, and the Hebrew ones really contain Hebrew
//  - JSON-LD parses, has @context/@type, and inLanguage matches
//  - the sitemap lists every indexable page with xhtml:link alternates
import { readdirSync, readFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';

const SITE = 'https://ocdtattoo.com';
const walk = (d) => readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(join(d, e.name)) : e.name.endsWith('.html') ? [join(d, e.name)] : []));
const urlOf = (f) => SITE + f.replace(/^dist/, '').replace(/index\.html$/, '').replace(/\.html$/, '/');
const heb = /[֐-׿]/;

const pages = new Map();
for (const f of walk('dist')) {
  const html = readFileSync(f, 'utf8');
  const url = urlOf(f);
  pages.set(url, {
    f, html,
    noindex: /<meta name="robots" content="noindex"/.test(html),
    lang: html.match(/<html[^>]*\blang="([^"]+)"/)?.[1],
    dir: html.match(/<html[^>]*\bdir="([^"]+)"/)?.[1],
    canonical: html.match(/<link rel="canonical" href="([^"]+)"/)?.[1],
    alt: Object.fromEntries([...html.matchAll(/<link rel="alternate" hreflang="([^"]+)" href="([^"]+)"/g)].map((m) => [m[1], m[2]])),
    title: html.match(/<title>([\s\S]*?)<\/title>/)?.[1]?.trim(),
    desc: html.match(/<meta name="description" content="([^"]*)"/)?.[1],
  });
}

const problems = [];
const bad = (url, msg) => problems.push(`${url.replace(SITE, '')}  ${msg}`);
let indexable = 0;

for (const [url, p] of pages) {
  const he = url.startsWith(SITE + '/he/') || url === SITE + '/he/';
  const want = he ? { lang: 'he', dir: 'rtl' } : { lang: 'en', dir: 'ltr' };
  if (p.lang !== want.lang) bad(url, `html lang is "${p.lang}", expected "${want.lang}"`);
  if (p.dir !== want.dir) bad(url, `html dir is "${p.dir}", expected "${want.dir}"`);
  if (!p.title) bad(url, 'no <title>');
  if (!p.desc) bad(url, 'no meta description');
  if (p.noindex) continue; // 404 pages: no hreflang or canonical needed
  indexable++;
  if (p.canonical !== url) bad(url, `canonical is ${p.canonical}, expected the page itself`);
  if (he && p.title && !heb.test(p.title)) bad(url, 'Hebrew page title has no Hebrew');
  if (he && p.desc && !heb.test(p.desc)) bad(url, 'Hebrew page description has no Hebrew');
  const enUrl = he ? url.replace(SITE + '/he', SITE) : url;
  const heUrl = he ? url : url.replace(SITE, SITE + '/he');
  const expected = { en: enUrl, he: heUrl, 'x-default': enUrl };
  for (const [k, v] of Object.entries(expected)) if (p.alt[k] !== v) bad(url, `hreflang ${k} is ${p.alt[k] ?? 'missing'}, expected ${v}`);
  const counterpart = pages.get(he ? enUrl : heUrl);
  if (!counterpart) bad(url, `has no ${he ? 'English' : 'Hebrew'} counterpart page`);
  else if (counterpart.alt[he ? 'he' : 'en'] !== url) bad(url, 'counterpart does not link back (hreflang not reciprocal)');
  // structured data
  for (const m of p.html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)) {
    try {
      const j = JSON.parse(m[1]);
      if (j['@context'] !== 'https://schema.org' || !j['@type']) bad(url, 'JSON-LD without @context/@type');
      if (j.inLanguage && j.inLanguage !== (he ? 'he-IL' : 'en')) bad(url, `JSON-LD inLanguage ${j.inLanguage} does not match the page`);
      if (j['@type'] === 'BreadcrumbList' && !j.itemListElement?.length) bad(url, 'empty BreadcrumbList');
    } catch (e) { bad(url, `JSON-LD is not valid JSON: ${e.message}`); }
  }
}

// sitemap: every indexable page, each with its alternates
const smFiles = readdirSync('dist').filter((f) => /^sitemap-\d+\.xml$/.test(f));
if (!smFiles.length) bad(SITE, 'no sitemap-N.xml in dist');
const sm = smFiles.map((f) => readFileSync(join('dist', f), 'utf8')).join('\n');
const blocks = [...sm.matchAll(/<url>([\s\S]*?)<\/url>/g)].map((m) => m[1]);
const listed = new Map(blocks.map((b) => [b.match(/<loc>([^<]+)<\/loc>/)[1], b]));
for (const [url, p] of pages) {
  if (p.noindex) continue;
  const b = listed.get(url);
  if (!b) { bad(url, 'missing from the sitemap'); continue; }
  const links = [...b.matchAll(/hreflang="([^"]+)" href="([^"]+)"/g)].map((m) => `${m[1]}=${m[2]}`);
  const other = url.includes('/he/') || url === SITE + '/he/' ? url.replace(SITE + '/he', SITE) : url.replace(SITE, SITE + '/he');
  const needs = [`en=${url.includes(SITE + '/he') ? other : url}`, `he=${url.includes(SITE + '/he') ? url : other}`];
  for (const n of needs) if (![...links].some((l) => l.replace('en-US', 'en').replace('he-IL', 'he') === n)) bad(url, `sitemap entry lacks alternate ${n}`);
}
const robots = existsSync('dist/robots.txt') ? readFileSync('dist/robots.txt', 'utf8') : '';
if (!/Sitemap:\s*https:\/\/ocdtattoo\.com\/sitemap-index\.xml/.test(robots)) bad(SITE, 'robots.txt does not point to the sitemap');

if (problems.length) {
  console.error(`\nSEO check failed (${problems.length}):\n  ${problems.slice(0, 40).join('\n  ')}${problems.length > 40 ? `\n  ...and ${problems.length - 40} more` : ''}\n`);
  process.exit(1);
}
console.log(`SEO check passed: ${indexable} indexable pages, hreflang reciprocal, canonicals self-referencing, sitemap alternates present, JSON-LD valid.`);
