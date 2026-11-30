import { getCollection, type CollectionEntry } from 'astro:content';
import { settings } from './settings';
import { flashArt } from './flashArt';
import { fmtPrice, translate, type Locale } from '../i18n';

export type Flash = CollectionEntry<'flash'>;
export type Drop = CollectionEntry<'drops'>;
export type Work = CollectionEntry<'works'>;

export const priceLabel = (f: Flash, locale: Locale = 'en') => fmtPrice(locale, f.data.price_ils);
export const noLabel = (f: Flash) => `No. ${String(f.data.number).padStart(2, '0')}`;
export const sizeLabel = (f: Flash, locale: Locale = 'en') => translate(locale, 'cm', { n: f.data.size_cm });

const byOrder = (a: Flash, b: Flash) =>
  (a.data.order ?? a.data.number) - (b.data.order ?? b.data.number) || a.data.number - b.data.number;

/** Whole days from `now` to `date` (never negative). */
export function daysUntil(date: Date | undefined, now = new Date()): number | null {
  if (!date) return null;
  const end = new Date(date); end.setHours(0, 0, 0, 0);
  const start = new Date(now); start.setHours(0, 0, 0, 0);
  return Math.max(0, Math.round((end.getTime() - start.getTime()) / 86_400_000));
}

export async function getSiteContent() {
  const [drops, flashRaw, works, reviews] = await Promise.all([
    getCollection('drops'),
    getCollection('flash'),
    getCollection('works'),
    getCollection('reviews'),
  ]);
  // Flash art with a transparent background where we have one (scripts/make-cutouts.mjs).
  const flash = flashRaw.map((f) => ({ ...f, data: { ...f.data, image: flashArt(f.data.image) } })) as typeof flashRaw;

  // At most one current drop. With none marked current the site simply has no drop open (past drops stay in the
  // archive), so a forgotten switch never stops the build. Two or more is ambiguous, so that one fails loudly.
  const current = drops.filter((d) => d.data.is_current);
  if (current.length > 1) {
    throw new Error(`${current.length} drops are marked current (${current.map((d) => d.data.name).join(', ')}). Only one drop can be current. Switch "Current drop" OFF on the others.`);
  }
  // The drop shown on the home page is the current one when it has designs. Otherwise (no current drop, or the current
  // drop has no designs yet) it is the most recent drop that has designs, as a read-only "Last drop" with booking closed.
  const hasDesigns = (id: string) => flash.some((f) => f.data.drop.id === id);
  const newest = [...drops].sort((a, b) => b.data.start_date.getTime() - a.data.start_date.getTime());
  const cur = current[0] ?? null;
  const drop = cur && hasDesigns(cur.id) ? cur : newest.find((d) => d.id !== cur?.id && hasDesigns(d.id)) ?? cur ?? newest[0] ?? null;
  const archive = !!drop && drop.id !== cur?.id;
  // A current drop that has no designs yet: the page says it is on the way instead of showing an empty grid.
  const pending = cur && !hasDesigns(cur.id) ? cur : null;

  const designs = drop ? flash.filter((f) => f.data.drop.id === drop.id).sort(byOrder) : [];
  const left = designs.filter((d) => d.data.status === 'available').length;

  // Hero tiles: featured designs of the current drop (3–6). Fall back to the first available ones.
  let heroFlash = designs.filter((d) => d.data.featured);
  if (heroFlash.length < 3) {
    heroFlash = [...heroFlash, ...designs.filter((d) => !d.data.featured && d.data.status !== 'cleared')].slice(0, 3);
  }
  heroFlash = heroFlash.slice(0, 6);

  // Earlier drops' cleared designs prove scarcity.
  const retired = flash
    .filter((f) => f.data.status === 'cleared' && (!drop || f.data.drop.id !== drop.id))
    .sort((a, b) => (b.data.cleared_date?.getTime() ?? 0) - (a.data.cleared_date?.getTime() ?? 0) || b.data.number - a.data.number);

  // Portfolio: works (healed first, then newest), plus cleared designs that have a photo but no work entry yet.
  const linked = new Set(works.map((w) => w.data.flash?.id).filter(Boolean));
  const flashById = new Map(flash.map((f) => [f.id, f]));
  const portfolio = [
    ...works.map((w) => ({
      key: w.id,
      title: w.data.title,
      title_he: w.data.title_he,
      images: w.data.images,
      alt: w.data.alt,
      alt_he: w.data.alt_he,
      placement_he: w.data.placement_he,
      stage: w.data.stage,
      date: w.data.date,
      placement: w.data.placement,
      size_cm: w.data.size_cm,
      featured: w.data.featured,
      flash: w.data.flash ? flashById.get(w.data.flash.id) : undefined,
    })),
    ...flash
      .filter((f) => f.data.cleared_photo && !linked.has(f.id) && f.data.status === 'cleared')
      .map((f) => ({
        key: `flash-${f.id}`,
        title: `${f.data.title} (${noLabel(f)})`,
        title_he: f.data.title_he ? `${f.data.title_he} (${noLabel(f)})` : undefined,
        images: [f.data.cleared_photo!],
        alt: translate('en', 'work.derived.alt', { title: f.data.title, no: noLabel(f) }),
        alt_he: translate('he', 'work.derived.alt', { title: f.data.title_he || f.data.title, no: noLabel(f) }),
        placement_he: undefined as string | undefined,
        stage: 'fresh' as const,
        date: f.data.cleared_date ?? new Date(0),
        placement: undefined as string | undefined,
        size_cm: f.data.size_cm,
        featured: false,
        flash: f,
      })),
  ].sort((a, b) => Number(b.stage === 'healed') - Number(a.stage === 'healed') || b.date.getTime() - a.date.getTime());

  return {
    settings,
    drop,
    designs,
    left,
    total: designs.length,
    nextDropDate: drop?.data.next_drop_date,
    days: archive ? null : daysUntil(drop?.data.next_drop_date),
    archive,
    pending,
    pendingDays: pending ? daysUntil(pending.data.next_drop_date) : null,
    heroFlash,
    retired,
    portfolio,
    reviews: reviews.filter((r) => !r.data.sample).sort((a, b) => (b.data.date?.getTime() ?? 0) - (a.data.date?.getTime() ?? 0)),
  };
}
export type SiteContent = Awaited<ReturnType<typeof getSiteContent>>;
