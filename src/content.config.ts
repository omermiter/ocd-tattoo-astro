import { defineCollection, reference, z } from 'astro:content';
import { glob } from 'astro/loaders';
import { CATEGORIES, BODY_PARTS, COLOR_NAMES } from './data/taxonomy';

const category = z.enum(CATEGORIES).optional();
const words = z.array(z.string()).default([]);

/**
 * Pages CMS stores a reference as the entry's file path (e.g. "src/content/drops/drop-04.md").
 * Astro wants the entry id ("drop-04"). Normalise either form to the id.
 */
const refId = (v: unknown) =>
  typeof v === 'string' ? v.split('/').pop()!.replace(/\.(md|json|ya?ml)$/i, '') : v;
const ref = (collection: 'drops' | 'flash') => z.preprocess(refId, reference(collection));

const entries = (dir: string) => glob({ pattern: '**/*.{md,json}', base: `./src/content/${dir}` });

// One file per design: src/content/flash/{number}-{title}.md
const flash = defineCollection({
  loader: entries('flash'),
  schema: ({ image }) =>
    z.object({
      number: z.number().int().positive(),
      title: z.string(),
      title_he: z.string().optional(), // Hebrew name (falls back to `title` with a build warning)
      image: image(),
      size_cm: z.number().positive(),
      price_ils: z.number().nonnegative(),
      status: z.enum(['available', 'reserved', 'cleared']).default('available'),
      drop: ref('drops'),
      cleared_photo: image().optional(),
      cleared_date: z.coerce.date().optional(),
      featured: z.boolean().default(false),
      order: z.number().int().optional(),
      category: category,
      tags: words,
      search_aliases: words, // extra search words, Hebrew is fine
      colors: z.array(z.enum(COLOR_NAMES as [string, ...string[]])).optional(), // manual override of the auto colours
      est_hours: z.number().positive().optional(),
    }),
});

const drops = defineCollection({
  loader: entries('drops'),
  schema: z.object({
    name: z.string(),
    name_he: z.string().optional(),
    start_date: z.coerce.date(),
    next_drop_date: z.coerce.date(),
    is_current: z.boolean().default(false),
    intro: z.string().optional(),
    intro_he: z.string().optional(),
  }),
});

const works = defineCollection({
  loader: entries('works'),
  schema: ({ image }) =>
    z.object({
      title: z.string(),
      title_he: z.string().optional(),
      images: z.array(image()).min(1),
      stage: z.enum(['fresh', 'healed']).default('fresh'),
      date: z.coerce.date(),
      placement: z.string().optional(),
      placement_he: z.string().optional(),
      size_cm: z.number().positive().optional(),
      flash: ref('flash').optional(),
      featured: z.boolean().default(false),
      alt: z.string().min(3),
      alt_he: z.string().optional(), // Hebrew image description (alt text on the Hebrew pages)
      category: category,
      tags: words,
      search_aliases: words,
      body_part: z.enum(BODY_PARTS).optional(),
    }),
});

const reviews = defineCollection({
  loader: entries('reviews'),
  schema: z.object({
    name: z.string(),
    text: z.string(),
    lang: z.enum(['en', 'he']).default('en'), // the language the review was written in; all reviews show on both versions
    rating: z.number().int().min(1).max(5).default(5),
    date: z.coerce.date().optional(),
    sample: z.boolean().default(false), // sample entries are never shown on the site
  }),
});

// Terms of Use, Privacy Policy and Accessibility Statement: src/content/legal/{terms,privacy,accessibility}.{en,he}.md.
// Placeholders in bold brackets (like [FULL LEGAL NAME]) are filled from settings.json by src/lib/legal.ts.
const legal = defineCollection({
  loader: entries('legal'),
  schema: z.object({
    title: z.string(),
    lang: z.enum(['en', 'he']),
    updated: z.coerce.date(),
    draft: z.boolean().default(false), // shows a "needs review" note in dev
  }),
});

export const collections = { flash, drops, works, reviews, legal };
