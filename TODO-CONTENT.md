# TODO-CONTENT

Nothing here blocks the build. Sample content is clearly marked so it's easy to find and replace.

## Sample content to replace or delete
**One command removes all of it:** `npm run sample:clear` (deletes every `sample-*` file in `src/content/` and `src/assets/uploads/flash/`; your real photos and settings stay). `npm run sample:generate` brings it back for testing.
It is **6 drops, 150 flash designs and 8 works** (one per real photo, so no image repeats anywhere). `npm run sample:generate -- --stress` makes 60 works that reuse the photos, only to load-test filters. Sample flash is placeholder pixel art I drew (recolored copies of 12 shapes); sample works use your 8 real photos once each with made-up titles, body parts and dates; some sample works are linked to sample flash, which is NOT a real link. All sample filenames start with `sample-`.

### Older sample notes (first version)
Regenerate or inspect with `node scripts/generate-sample-content.mjs`. Delete in Pages CMS (or the repo) when real content is in.
- **Drops:** `drop-03` (past) and `drop-04` (current). Their intro text says SAMPLE. Real names, dates, and make sure exactly ONE drop is current.
- **Flash:** 12 designs (`01-extra-life` … `12-lucky-cat`), with **placeholder pixel art I drew** (`src/assets/uploads/flash/*.png`), sample sizes/prices (₪500 / ₪900 / ₪1,400) and made-up statuses. Replace with the real flash and PNGs.
- **Works:** 6 entries, using your existing color photos in `src/assets/uploads/works/` (descriptions are generic; two of them are linked to sample flash designs, which is NOT a real link, so fix or unlink). Two more photos there (`anime-eyes-forearm`, `helmet-head-chest`) are used only as sample "cleared" photos on flash 01 and 03.
- **Reviews:** `sample-review.md` is hidden on the site. Add 2–3 real Google review excerpts, then delete it. With none added, the site shows marked PLACEHOLDER blocks (or live Google reviews if `GOOGLE_PLACES_API_KEY` is set as a build secret).

## Open items
- [ ] **WhatsApp number** — now in `src/content/settings.json` (Pages CMS → Site settings). Currently `972544409502`, carried over from the old site. Confirm.
- [ ] **Final domain** — `public/CNAME`, `site` in `astro.config.mjs`, canonical/OG URLs in `src/layouts/BaseLayout.astro` and `src/pages/index.astro`, and `ALLOWED_ORIGIN` in `worker/wrangler.toml` must all match.
- [ ] **Confirm Instagram handle** `@ocd_tattoo` (Site settings).
- [ ] **Real portfolio photos**, healed when possible.
- [ ] **Worker redeploy** — `worker/src/index.ts` accepts booking requests (phone, no email, custom subject). Run `cd worker && npm run deploy`; until then bookings fall back to WhatsApp. See `worker/README.md`.
- [ ] **Pages CMS** — first sign-in at https://app.pagescms.org (see `ADMIN-GUIDE.md`). The old Decap CMS (`public/admin`) was removed; the `cms-auth/` Cloudflare worker is no longer used and can be deleted when you're ready.
- [ ] **Fill in Category, Tags, Hebrew Search aliases (and Body part on work)** for the real entries. See ADMIN-GUIDE.md.
- [ ] Optional: `GOOGLE_PLACES_API_KEY` repo secret for live reviews (see `.env.example`).
- [ ] Optional: verified Resend sender domain (`worker/README.md`).

## Notes
- Search + browse: `/search-index.json` (built at build time) and MiniSearch load only on first use. Colors are extracted from each PNG at build and cached in `node_modules/.cache/ocd/`. Size buckets (Tiny ≤4 / Small 5–8 / Medium 9–12 / Large 13+ cm) are in `src/data/taxonomy.ts`; adjust to Omer's real sizes.
- Detail pages have no Product structured data on purpose: the price is for a tattoo service, not a product, so it wouldn't be accurate.
- Lighthouse mobile (production build): / 93, /flash 96, /flash/[design] 99, /work 95 performance; accessibility 100, SEO 100. Best-practices 93 locally only because the Cloudflare analytics beacon logs a CORS error on localhost.
- Mono labels are Departure Mono at its native 11px, which Lighthouse's old "legible font size" check flags (it no longer affects the SEO score). Bump `--fs-1` in `src/styles/global.css` to 12px if you'd rather trade crisp pixel edges for size.
- `featured` on a **work** currently sorts it first within its group (healed first, then featured, then newest).
- The `drop` / `flash` reference fields store the entry file name; `src/content.config.ts` accepts either that or the full path Pages CMS writes.
- Hero alternate (`?hero=b`) was not needed: the flash-sheet hero held up in review at 375 / 768 / 1440.
- Lenis was skipped on purpose: native scroll plus ScrollTrigger is smoother on phones.
- Tested locally; the Cloudflare analytics beacon logs a CORS error on `localhost` only.


## Hero video

- The homepage video window uses the old hero clip (`video-source/hero-source.mp4`, taken from the site's git history: a 720x1280, 41s session clip with the old end-card logo). The loop uses 18s to 28.8s, before the logo. Replace it with a fresh clip when you have one (see ADMIN-GUIDE.md, "The homepage video window").
- The clip has no sound, so the full-view window has play/pause and close, but no mute button.
