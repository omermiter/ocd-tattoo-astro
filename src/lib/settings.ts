import { z } from 'astro/zod';
import raw from '../content/settings.json';

const schema = z.object({
  whatsapp_number: z.string().regex(/^\d{8,15}$/, 'whatsapp_number must be digits only, international format, no "+"'),
  instagram_handle: z.string(),
  studio_name: z.string(),
  studio_address: z.string(),
  google_reviews_url: z.string().url(),
  google_place_id: z.string().optional(),
  hero_tagline: z.string().min(1),
  hero_tagline_he: z.string().default(''),
  seo_title_he: z.string().default(''),
  seo_description_he: z.string().default(''),
  hero_video_caption_he: z.string().default(''),
  address_he: z.string().default(''),
  seo_title: z.string(),
  seo_description: z.string(),
  booking_open: z.boolean(),
  hero_video: z.boolean().default(true),
  hero_video_caption: z.string().default(''),
});

// Fails the build with a readable message if a CMS edit breaks the settings.
export const settings = schema.parse(raw);
export const instagramUrl = `https://instagram.com/${settings.instagram_handle.replace(/^@/, '')}`;
