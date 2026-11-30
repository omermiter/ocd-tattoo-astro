import { getImage } from 'astro:assets';
import { getCatalog } from './catalog';
import { flashSized } from './flashArt';
import { lp, pickLang, translate, type Locale } from '../i18n';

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
  /** body part in the page's language */
  body_label?: string;
  date?: string;
  /** localized words for status, stage, colors, body part and category, so Hebrew visitors can type "פנוי" or "כחול" */
  labels: string;
  thumb: string;
  dominant: string;
}

const t = (loc: Locale, key: string) => {
  const out = translate(loc, key as never);
  return out === key ? '' : out;
};

/** One search index per language: localized titles, links and words, plus the other language's title as an alias. */
export async function buildSearchIndex(locale: Locale): Promise<SearchRecord[]> {
  const other: Locale = locale === 'he' ? 'en' : 'he';
  const { flash, work } = await getCatalog();
  const records: SearchRecord[] = [];
  for (const f of flash) {
    const title = pickLang(locale, f.title, f.title_he, `flash ${f.noLabel} "${f.title}": title_he`);
    const alt = locale === 'he' ? f.title : f.title_he;
    records.push({
      type: 'flash', id: f.slug, url: lp(locale, f.url), number: f.number, title, category: f.category, tags: f.tags,
      aliases: [...f.aliases, ...(alt && alt !== title ? [alt] : [])],
      colors: f.colors, status: f.status, size_cm: f.size_cm, price_ils: f.price_ils,
      drop: pickLang(locale, f.drop.name, f.drop.name_he, `drop "${f.drop.name}": name_he`),
      labels: [t(locale, `status.${f.status}`), f.category ? t(locale, `cat.${f.category}`) : '', ...f.colors.map((c) => t(locale, `color.${c}`)), t(other, `status.${f.status}`)].filter(Boolean).join(' '),
      // Tiny pixel art is served as is; big drawings get a small WebP so the search palette stays light.
      thumb: (await flashSized(f.image, 112)).src, dominant: f.dominant,
    });
  }
  for (const w of work) {
    const img = await getImage({ src: w.images[0], width: 320, format: 'webp' });
    const title = pickLang(locale, w.title, w.title_he, `work "${w.title}": title_he`);
    const alt = locale === 'he' ? w.title : w.title_he;
    records.push({
      type: 'work', id: w.slug, url: lp(locale, w.url), title, category: w.category, tags: w.tags,
      aliases: [...w.aliases, ...(alt && alt !== title ? [alt] : [])], colors: w.colors,
      stage: w.stage, body_part: w.body_part, body_label: w.body_part ? t(locale, `body.${w.body_part}`) || w.body_part : undefined, size_cm: w.size_cm, date: w.date.toISOString().slice(0, 10),
      labels: [t(locale, `stage.${w.stage}`), w.category ? t(locale, `cat.${w.category}`) : '', w.body_part ? t(locale, `body.${w.body_part}`) : '', ...w.colors.map((c) => t(locale, `color.${c}`))].filter(Boolean).join(' '),
      thumb: img.src, dominant: w.dominant,
    });
  }
  return records;
}
