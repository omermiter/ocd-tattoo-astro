// @ts-check
import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';
import { readdir, stat } from 'node:fs/promises';
import { extname, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

const MAX_BYTES = 15 * 1024 * 1024;
const UPLOADS = 'src/assets/uploads';

/**
 * Walk a folder, returning every file path (empty if the folder doesn't exist yet).
 * @param {string} dir
 * @returns {Promise<string[]>}
 */
async function walk(dir) {
  const out = /** @type {string[]} */ ([]);
  let entries;
  try { entries = await readdir(dir, { withFileTypes: true }); } catch { return out; }
  for (const e of entries) {
    const p = join(dir, e.name);
    if (e.isDirectory()) out.push(...(await walk(p)));
    else out.push(p);
  }
  return out;
}

// Fails the build with a plain-English message when an upload would break or bloat the site.
function checkUploads() {
  return {
    name: 'check-uploads',
    hooks: {
      'astro:config:setup': async (/** @type {any} */ { config }) => {
        const root = fileURLToPath(config.root);
        const files = await walk(join(root, UPLOADS));
        const problems = [];
        for (const f of files) {
          const ext = extname(f).toLowerCase();
          const rel = relative(root, f);
          if (ext === '.heic' || ext === '.heif') {
            problems.push(`${rel}: HEIC photos don't work on the web. On iPhone set Settings → Camera → Formats → "Most Compatible" (JPG), or export the photo as JPG, then upload it again.`);
          } else if (!['.jpg', '.jpeg', '.png', '.webp', '.gitkeep'].includes(ext)) {
            problems.push(`${rel}: unsupported file type "${ext}". Use jpg, jpeg, png or webp.`);
          }
          const size = (await stat(f)).size;
          if (size > MAX_BYTES) {
            problems.push(`${rel}: ${(size / 1024 / 1024).toFixed(1)} MB is over the 15 MB limit. Export a smaller JPG (about 2000 px on the long side is plenty) and upload it again.`);
          }
        }
        if (problems.length) {
          throw new Error(`\n\nImage check failed:\n - ${problems.join('\n - ')}\n`);
        }
      },
    },
  };
}

// Custom domain (see public/CNAME), served from the root.
export default defineConfig({
  base: '/',
  trailingSlash: 'always',
  site: 'https://ocdtattoo.com',
  build: { inlineStylesheets: 'always' },
  // Hebrew at / (the main site), English at /en/ (no automatic redirects; every page exists in both languages).
  // Old /he/... URLs get redirect stubs after the build (scripts/add-he-redirects.mjs).
  i18n: {
    locales: ['he', 'en'],
    defaultLocale: 'he',
    routing: { prefixDefaultLocale: false },
  },
  integrations: [
    checkUploads(),
    // Each URL lists its other-language version (xhtml:link alternates), so Google pairs the two versions.
    sitemap({
      filter: (page) => !page.includes('/404'),
      i18n: { defaultLocale: 'he', locales: { he: 'he-IL', en: 'en-US' } },
    }),
  ],
});
