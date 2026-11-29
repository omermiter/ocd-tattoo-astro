# OCD Tattoo — Single Player

Static Astro 5 site for OCD Tattoo (`@ocd_tattoo`): color pixel art tattoos, one-of-one flash. English only. Deploys to GitHub Pages (`public/CNAME`).

| Command | Action |
|---|---|
| `npm install` | Install dependencies |
| `npm run dev` | Dev server, `localhost:4321` |
| `npm run build` | Build to `./dist/` |
| `node scripts/make-brand-assets.mjs` | Regenerate favicon + OG image (pixel OCD mark) |

## Edit content (no code)
Use **Pages CMS** (https://app.pagescms.org). Step-by-step in `ADMIN-GUIDE.md`. Content lives in `src/content/`
(`flash`, `drops`, `works`, `reviews`, `settings.json`); `.pages.yml` maps the editor to those schemas
(`npm run check:cms` verifies they match). Uploads go to `src/assets/uploads/` and are resized at build time.
A build check rejects HEIC photos and files over 15 MB with a plain-English message.

## Browse + search
`/flash/` and `/work/` are fully rendered at build time (crawlable, work without JS); JS adds filters, sort, search and animated reordering, all kept in the URL
(`/flash/?status=available&cat=anime`). `/flash/[slug]/` and `/work/[slug]/` are the detail pages. Press `/` or ⌘K / Ctrl+K anywhere for the search palette.
Categories, body parts, color swatches and size buckets: `src/data/taxonomy.ts`. `npm run sample:generate` / `sample:clear` add or remove the test content.

## Themes
Paper is the whole site; the drop section is a dark "screen" that powers on as you scroll to it.
**Night mode** switches everything to the dark palette: header toggle, or ↑ ↑ ↓ ↓ ← → ← → B A. It's remembered in localStorage.

## Structure
`src/components/` sections · `src/content/` CMS content · `src/lib/` content queries, contact + form helpers · `src/scripts/` lifecycle, sound, theme; `src/scripts/motion/` lazy-loaded GSAP effects · `worker/` contact relay (Cloudflare → Resend) · `cms-auth/` (obsolete: Decap OAuth, replaced by Pages CMS).

Fonts (self-hosted, OFL/MIT): Geist Pixel + Geist Sans (Vercel), Departure Mono (Helena Zhang).
