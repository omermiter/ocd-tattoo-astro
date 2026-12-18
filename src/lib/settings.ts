import { z } from 'astro/zod';
import raw from '../content/settings.json';

const schema = z.object({
  whatsapp_number: z.string().regex(/^\d{8,15}$/, 'whatsapp_number must be digits only, international format, no "+"'),
  instagram_handle: z.string(),
  studio_name: z.string(),
  studio_address: z.string(),
  google_reviews_url: z.string().url(),
  google_place_id: z.string().optional(),
  google_rating: z.number().min(1).max(5).optional(), // shown on the homepage when no live Google data (update by hand: Google Maps listing)
  google_review_count: z.number().int().positive().optional(),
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
  // Legal details: fill the Terms and Privacy Policy. The production build fails while a required one is empty.
  contact_email: z.string().default(''),
  legal_name: z.string().default(''),
  legal_name_he: z.string().default(''),
  business_number: z.string().default(''),
  payment_provider: z.string().default(''),
  jurisdiction_district_en: z.string().default(''),
  jurisdiction_district_he: z.string().default(''),
  analytics_tool: z.string().default(''),
  reschedule_window_days: z.number().int().positive().default(60),
  contact_retention_months: z.number().int().positive().default(12),
  records_retention_years: z.number().int().positive().default(3),
  meta_pixel_id: z.string().regex(/^\d{8,20}$|^$/, 'meta_pixel_id must be digits only (or empty)').default(''),
});

// Fails the build with a readable message if a CMS edit breaks the settings.
export const settings = schema.parse(raw);
export const instagramUrl = `https://instagram.com/${settings.instagram_handle.replace(/^@/, '')}`;
