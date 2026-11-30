import { getCollection, type CollectionEntry } from 'astro:content';
import type { ImageMetadata } from 'astro';
import { flashArt } from './flashArt';
import { extractColors, flushColorCache, fsPathOf } from './colors';
import { sizeBucket, type ColorName } from '../data/taxonomy';

/** Everything the browse pages, detail pages and search index need, computed once per build. */
export interface FlashItem {
  type: 'flash';
  id: string;
  slug: string;
  url: string;
  number: number;
  noLabel: string;
  title: string;
  status: 'available' | 'reserved' | 'cleared';
  size_cm: number;
  bucket: string;
  price_ils: number;
  est_hours?: number;
  category?: string;
  tags: string[];
  aliases: string[];
  colors: ColorName[];
  dominant: string;
  title_he?: string;
  drop: { id: string; name: string; name_he?: string; current: boolean; start: Date; next: Date };
  image: ImageMetadata;
  /** file path of the uploaded original (for build-time tools like the share image) */
  imageFs?: string;
  clearedPhoto?: ImageMetadata;
  clearedDate?: Date;
  featured: boolean;
  order: number;
  similar: string[]; // slugs
  workSlug?: string;
}
export interface WorkItem {
  type: 'work';
  id: string;
  slug: string;
  url: string;
  title: string;
  title_he?: string;
  alt_he?: string;
  placement_he?: string;
  images: ImageMetadata[];
  alt: string;
  stage: 'fresh' | 'healed';
  date: Date;
  placement?: string;
  size_cm?: number;
  body_part?: string;
  category?: string;
  tags: string[];
  aliases: string[];
  colors: ColorName[];
  dominant: string;
  flashSlug?: string;
  featured: boolean;
  similar: string[];
}

const slugify = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');

function score(a: { category?: string; tags: string[]; colors: ColorName[] }, b: typeof a) {
  let s = 0;
  if (a.category && a.category === b.category) s += 3;
  s += 2 * a.tags.filter((t) => b.tags.includes(t)).length;
  const shared = a.colors.filter((c) => b.colors.includes(c)).length;
  s += shared / Math.max(1, Math.max(a.colors.length, b.colors.length)) * 2;
  return s;
}

let cached: Promise<{ flash: FlashItem[]; work: WorkItem[]; drops: CollectionEntry<'drops'>[]; current: CollectionEntry<'drops'> | null }> | null = null;

export function getCatalog() {
  return (cached ??= build());
}

async function build() {
  const [flashE, worksE, dropsE] = await Promise.all([getCollection('flash'), getCollection('works'), getCollection('drops')]);
  const current = dropsE.find((d) => d.data.is_current) ?? null;
  const dropById = new Map(dropsE.map((d) => [d.id, d]));

  const used = new Set<string>();
  const flashSlugById = new Map<string, string>();
  const flash: FlashItem[] = [];
  for (const e of flashE.sort((a, b) => a.data.number - b.data.number)) {
    const d = e.data;
    let slug = `${String(d.number).padStart(2, '0')}-${slugify(d.title)}`;
    if (used.has(slug)) slug += `-${e.data.drop.id}`;
    used.add(slug);
    flashSlugById.set(e.id, slug);
    const fs = fsPathOf(d.image as any);
    const auto = fs ? await extractColors(fs) : { colors: [] as ColorName[], dominant: '#F5EBCD' };
    const drop = dropById.get(d.drop.id);
    flash.push({
      type: 'flash', id: e.id, slug, url: `/flash/${slug}/`, number: d.number, noLabel: `No. ${String(d.number).padStart(2, '0')}`,
      title: d.title, title_he: d.title_he, status: d.status, size_cm: d.size_cm, bucket: sizeBucket(d.size_cm), price_ils: d.price_ils, est_hours: d.est_hours,
      category: d.category, tags: d.tags, aliases: d.search_aliases,
      colors: ((d.colors as ColorName[] | undefined)?.length ? (d.colors as ColorName[]) : auto.colors),
      dominant: auto.dominant,
      drop: { id: d.drop.id, name: drop?.data.name ?? d.drop.id, name_he: drop?.data.name_he, current: d.drop.id === current?.id, start: drop?.data.start_date ?? new Date(0), next: drop?.data.next_drop_date ?? new Date(0) },
      image: flashArt(d.image), imageFs: fs, clearedPhoto: d.cleared_photo, clearedDate: d.cleared_date, featured: d.featured, order: d.order ?? d.number, similar: [],
    });
  }

  const work: WorkItem[] = [];
  const workByFlash = new Map<string, string>();
  for (const e of worksE) {
    const d = e.data;
    const fs = fsPathOf(d.images[0] as any);
    const auto = fs ? await extractColors(fs, 'photo') : { colors: [] as ColorName[], dominant: '#F5EBCD' };
    const flashSlug = d.flash ? flashSlugById.get(d.flash.id) : undefined;
    if (flashSlug) workByFlash.set(flashSlug, e.id);
    work.push({
      type: 'work', id: e.id, slug: e.id, url: `/work/${e.id}/`, title: d.title, title_he: d.title_he, alt_he: d.alt_he, placement_he: d.placement_he, images: d.images.filter((im, i, a) => a.findIndex((x) => x.src === im.src) === i), alt: d.alt, stage: d.stage, date: d.date,
      placement: d.placement, size_cm: d.size_cm, body_part: d.body_part, category: d.category, tags: d.tags, aliases: d.search_aliases,
      colors: auto.colors, dominant: auto.dominant, flashSlug, featured: d.featured, similar: [],
    });
  }
  for (const f of flash) f.workSlug = workByFlash.get(f.slug);
  // Tell Omer what still needs a Hebrew version (the Hebrew pages fall back to the English text meanwhile).
  const needHe: string[] = [];
  for (const f of flash) if (!f.title_he?.trim()) needHe.push(`flash ${f.noLabel} "${f.title}": title_he`);
  for (const d of dropsE) { if (!d.data.name_he?.trim()) needHe.push(`drop "${d.data.name}": name_he`); if (d.data.intro && !d.data.intro_he?.trim()) needHe.push(`drop "${d.data.name}": intro_he`); }
  for (const w of work) { if (!w.title_he?.trim()) needHe.push(`work "${w.title}": title_he`); if (!w.alt_he?.trim()) needHe.push(`work "${w.title}": alt_he (Hebrew image description, matters for SEO)`); }
  if (needHe.length) console.warn(`\n[hebrew] ${needHe.length} items have no Hebrew yet (the Hebrew pages show the English text instead):\n  - ${needHe.join('\n  - ')}\n`);


  for (const f of flash) {
    f.similar = flash.filter((o) => o !== f).map((o) => ({ o, s: score(f, o) })).filter((x) => x.s > 0)
      .sort((a, b) => b.s - a.s || a.o.number - b.o.number).slice(0, 8).map((x) => x.o.slug);
  }
  for (const w of work) {
    w.similar = work.filter((o) => o !== w).map((o) => ({ o, s: score(w, o) + (w.body_part && w.body_part === o.body_part ? 1 : 0) }))
      .filter((x) => x.s > 0).sort((a, b) => b.s - a.s || b.o.date.getTime() - a.o.date.getTime()).slice(0, 8).map((x) => x.o.slug);
  }
  flushColorCache();
  return { flash, work, drops: dropsE, current };
}

export const priceFmt = (n: number) => `₪${n.toLocaleString('en-US')}`;
