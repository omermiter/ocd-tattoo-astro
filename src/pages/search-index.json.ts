import type { APIRoute } from 'astro';
import { flashSized } from '../lib/flashArt';
import { getImage } from 'astro:assets';
import { getCatalog } from '../lib/catalog';

export interface SearchRecord {
  type: 'flash' | 'work';
  id: string;
  url: string;
  number?: number;
  title: string;
  category?: string;
  tags: string[];
  aliases: string[];
  colors: string[];
  status?: string;
  drop?: string;
  size_cm?: number;
  price_ils?: number;
  stage?: string;
  body_part?: string;
  date?: string;
  thumb: string;
  dominant: string;
}

export const GET: APIRoute = async () => {
  const { flash, work } = await getCatalog();
  const records: SearchRecord[] = [];
  for (const f of flash) {
    records.push({
      type: 'flash', id: f.slug, url: f.url, number: f.number, title: f.title, category: f.category, tags: f.tags, aliases: f.aliases,
      colors: f.colors, status: f.status, drop: f.drop.name, size_cm: f.size_cm, price_ils: f.price_ils,
      // Tiny pixel art is served as is; big drawings get a small WebP so the search palette stays light.
      thumb: (await flashSized(f.image, 112)).src, dominant: f.dominant,
    });
  }
  for (const w of work) {
    const t = await getImage({ src: w.images[0], width: 320, format: 'webp' });
    records.push({
      type: 'work', id: w.slug, url: w.url, title: w.title, category: w.category, tags: w.tags, aliases: w.aliases, colors: w.colors,
      stage: w.stage, body_part: w.body_part, size_cm: w.size_cm, date: w.date.toISOString().slice(0, 10), thumb: t.src, dominant: w.dominant,
    });
  }
  return new Response(JSON.stringify(records), { headers: { 'Content-Type': 'application/json' } });
};
