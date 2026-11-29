// Raw JSON on purpose: this file is bundled into the browser, so it must not pull in the validator.
// (Validation runs at build time in lib/settings.ts.)
import settings from '../content/settings.json';

// All of these come from src/content/settings.json (editable in Pages CMS → "Site settings").
export const WHATSAPP_NUMBER = settings.whatsapp_number;
export const INSTAGRAM_HANDLE = settings.instagram_handle;
export const INSTAGRAM_URL = `https://instagram.com/${settings.instagram_handle.replace(/^@/, '')}`;
export const STUDIO_NAME = settings.studio_name;
export const ADDRESS = settings.studio_address;
export const MAPS_URL = settings.google_reviews_url;

// Cloudflare Worker → Resend → omer3107@gmail.com. See worker/README.md.
export const CONTACT_ENDPOINT = 'https://ocd-tattoo-contact.omer3107.workers.dev';

export function whatsappLink(message?: string): string {
  const base = `https://wa.me/${WHATSAPP_NUMBER}`;
  return message ? `${base}?text=${encodeURIComponent(message)}` : base;
}
