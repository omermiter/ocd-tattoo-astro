import type { FlashItem, WorkItem } from './catalog';
import type { Group } from '../components/FilterPanel.astro';
import { SWATCHES, SIZE_BUCKETS } from '../data/taxonomy';
import { translate, pickLang, type Locale } from '../i18n';

const count = <T,>(items: T[], pick: (i: T) => string | string[] | undefined) => {
  const m = new Map<string, number>();
  for (const i of items) { const v = pick(i); for (const k of Array.isArray(v) ? v : v ? [v] : []) m.set(k, (m.get(k) ?? 0) + 1); }
  return m;
};
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
/** A label from the dictionary, or the capitalised raw value when it is not a known key (custom categories). */
const label = (loc: Locale, key: string, raw: string) => {
  const out = translate(loc, key as never);
  return out === key ? cap(raw) : out;
};

const colorGroup = (items: { colors: string[] }[], loc: Locale): Group => {
  const c = count(items, (i) => i.colors);
  return { key: 'color', label: translate(loc, 'g.color'), attr: 'colors', kind: 'colors', options: SWATCHES.filter((s) => c.has(s.name)).map((s) => ({ value: s.name, label: translate(loc, `color.${s.name}` as never), hex: s.hex })) };
};
const catGroup = (items: { category?: string }[], loc: Locale): Group => {
  const c = count(items, (i) => i.category);
  return { key: 'cat', label: translate(loc, 'g.category'), attr: 'cat', kind: 'chips', options: [...c.entries()].sort((a, b) => b[1] - a[1]).map(([k, n]) => ({ value: k, label: label(loc, `cat.${k}`, k), count: n })) };
};

export function flashGroups(flash: FlashItem[], loc: Locale = 'en'): Group[] {
  const t = (k: string) => translate(loc, k as never);
  const drops = new Map<string, { name: string; start: number; current: boolean }>();
  flash.forEach((f) => drops.set(f.drop.id, { name: pickLang(loc, f.drop.name, f.drop.name_he, `drop "${f.drop.name}": name_he`), start: f.drop.start.getTime(), current: f.drop.current }));
  const buckets = count(flash, (f) => f.bucket);
  const prices = flash.map((f) => f.price_ils);
  const min = Math.floor(Math.min(...prices, 0) / 50) * 50;
  const max = Math.ceil(Math.max(...prices, 50) / 50) * 50;
  return [
    { key: 'status', label: t('g.status'), attr: 'status', kind: 'chips', options: [{ value: 'available', label: t('status.available') }, { value: 'reserved', label: t('status.reserved') }, { value: 'cleared', label: t('status.cleared') }] },
    { key: 'drop', label: t('g.drop'), attr: 'drop', kind: 'chips', options: [...drops.entries()].sort((a, b) => b[1].start - a[1].start).map(([id, d]) => ({ value: id, label: d.current ? translate(loc, 'drop.now', { name: d.name }) : d.name })) },
    catGroup(flash, loc),
    colorGroup(flash, loc),
    { key: 'size', label: t('g.size'), attr: 'bucket', kind: 'chips', options: SIZE_BUCKETS.filter((b) => buckets.has(b.id)).map((b) => ({ value: b.id, label: t(`size.${b.id}`) })) },
    { key: 'price', label: t('g.price'), attr: 'price', kind: 'price', min, max, step: 50 },
  ];
}

export function workGroups(work: WorkItem[], loc: Locale = 'en'): Group[] {
  const t = (k: string) => translate(loc, k as never);
  const parts = count(work, (w) => w.body_part);
  return [
    { key: 'stage', label: t('g.stage'), attr: 'stage', kind: 'chips', options: [{ value: 'healed', label: t('stage.healed') }, { value: 'fresh', label: t('stage.fresh') }] },
    catGroup(work, loc),
    { key: 'body', label: t('g.body'), attr: 'body', kind: 'chips', options: [...parts.entries()].sort((a, b) => b[1] - a[1]).map(([k]) => ({ value: k, label: label(loc, `body.${k}`, k) })) },
    colorGroup(work, loc),
    { key: 'linked', label: t('g.linked'), attr: 'linked', kind: 'chips', options: [{ value: 'yes', label: t('yes') }, { value: 'no', label: t('no') }] },
  ];
}

export const flashSorts = (loc: Locale = 'en') => [
  { value: 'default', label: translate(loc, 'sort.default') },
  { value: 'newest', label: translate(loc, 'sort.newest') },
  { value: 'number', label: translate(loc, 'sort.number') },
  { value: 'price-asc', label: translate(loc, 'sort.priceAsc') },
  { value: 'price-desc', label: translate(loc, 'sort.priceDesc') },
  { value: 'few-left', label: translate(loc, 'sort.fewLeft') },
];
export const workSorts = (loc: Locale = 'en') => [
  { value: 'default', label: translate(loc, 'sort.healedFirst') },
  { value: 'newest', label: translate(loc, 'sort.newest') },
  { value: 'oldest', label: translate(loc, 'sort.oldest') },
];
