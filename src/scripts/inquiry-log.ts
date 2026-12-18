import { CONTACT_ENDPOINT } from '../lib/contact';
import { hasConsent } from './consent';

/**
 * Every tap on a WhatsApp button is logged as one row in Omer's Google Sheet (see /sheets/README.md).
 * The tap only: WhatsApp itself is outside the site, so names, numbers and messages are never seen.
 * Sent: which button, page path, language, the text the button prefilled. The ad campaign (utm) and referrer host are
 * added only when the visitor accepted analytics. No cookies, no IDs, no IP stored. Failures are silent: the link always opens.
 */
document.addEventListener('click', (e) => {
  const a = e.target instanceof Element ? e.target.closest<HTMLAnchorElement>('a[href*="wa.me"]') : null;
  if (!a) return;
  let message = '';
  try { message = new URL(a.href).searchParams.get('text') ?? ''; } catch { /* keep empty */ }
  const payload: Record<string, string> = {
    cta: a.dataset.cta ?? 'other',
    page: location.pathname,
    lang: document.documentElement.lang === 'he' ? 'he' : 'en',
    message,
  };
  if (hasConsent('marketing')) {
    const q = new URLSearchParams(location.search);
    const utm = ['utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'utm_term'].filter((k) => q.get(k)).map((k) => `${k.slice(4)}=${q.get(k)}`).join('&');
    if (utm) payload.campaign = utm;
    try { if (document.referrer) payload.referrer = new URL(document.referrer).hostname; } catch { /* ignore */ }
  }
  try {
    void fetch(`${CONTACT_ENDPOINT}/inquiry`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload), keepalive: true }).catch(() => {});
  } catch { /* never block the link */ }
});
