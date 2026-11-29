import type { FlashItem, WorkItem } from './catalog';
import type { Group } from '../components/FilterPanel.astro';
import { SWATCHES, SIZE_BUCKETS } from '../data/taxonomy';

const count = <T,>(items: T[], pick: (i: T) => string | string[] | undefined) => {
  const m = new Map<string, number>();
  for (const i of items) { const v = pick(i); for (const k of Array.isArray(v) ? v : v ? [v] : []) m.set(k, (m.get(k) ?? 0) + 1); }
  return m;
};
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

const colorGroup = (items: { colors: string[] }[]): Group => {
  const c = count(items, (i) => i.colors);
  return { key: 'color', label: 'Color', attr: 'colors', kind: 'colors', options: SWATCHES.filter((s) => c.has(s.name)).map((s) => ({ value: s.name, label: s.name, hex: s.hex })) };
};
const catGroup = (items: { category?: string }[]): Group => {
  const c = count(items, (i) => i.category);
  return { key: 'cat', label: 'Category', attr: 'cat', kind: 'chips', options: [...c.entries()].sort((a, b) => b[1] - a[1]).map(([k, n]) => ({ value: k, label: cap(k), count: n })) };
};

export function flashGroups(flash: FlashItem[]): Group[] {
  const drops = new Map<string, { name: string; start: number; current: boolean }>();
  flash.forEach((f) => drops.set(f.drop.id, { name: f.drop.name, start: f.drop.start.getTime(), current: f.drop.current }));
  const buckets = count(flash, (f) => f.bucket);
  const prices = flash.map((f) => f.price_ils);
  const min = Math.floor(Math.min(...prices, 0) / 50) * 50;
  const max = Math.ceil(Math.max(...prices, 50) / 50) * 50;
  return [
    { key: 'status', label: 'Status', attr: 'status', kind: 'chips', options: [{ value: 'available', label: 'Available' }, { value: 'reserved', label: 'Reserved' }, { value: 'cleared', label: 'Cleared' }] },
    { key: 'drop', label: 'Drop', attr: 'drop', kind: 'chips', options: [...drops.entries()].sort((a, b) => b[1].start - a[1].start).map(([id, d]) => ({ value: id, label: d.current ? `${d.name} (now)` : d.name })) },
    catGroup(flash),
    colorGroup(flash),
    { key: 'size', label: 'Size', attr: 'bucket', kind: 'chips', options: SIZE_BUCKETS.filter((b) => buckets.has(b.id)).map((b) => ({ value: b.id, label: b.label })) },
    { key: 'price', label: 'Price', attr: 'price', kind: 'price', min, max, step: 50 },
  ];
}

export function workGroups(work: WorkItem[]): Group[] {
  const parts = count(work, (w) => w.body_part);
  return [
    { key: 'stage', label: 'Stage', attr: 'stage', kind: 'chips', options: [{ value: 'healed', label: 'Healed' }, { value: 'fresh', label: 'Fresh' }] },
    catGroup(work),
    { key: 'body', label: 'Body part', attr: 'body', kind: 'chips', options: [...parts.entries()].sort((a, b) => b[1] - a[1]).map(([k]) => ({ value: k, label: cap(k) })) },
    colorGroup(work),
    { key: 'linked', label: 'Has a flash design', attr: 'linked', kind: 'chips', options: [{ value: 'yes', label: 'Yes' }, { value: 'no', label: 'No' }] },
  ];
}

export const FLASH_SORTS = [
  { value: 'default', label: 'Current drop first' },
  { value: 'newest', label: 'Newest' },
  { value: 'number', label: 'Number' },
  { value: 'price-asc', label: 'Price: low to high' },
  { value: 'price-desc', label: 'Price: high to low' },
  { value: 'few-left', label: 'Few left first' },
];
export const WORK_SORTS = [
  { value: 'default', label: 'Healed first' },
  { value: 'newest', label: 'Newest' },
  { value: 'oldest', label: 'Oldest' },
];
