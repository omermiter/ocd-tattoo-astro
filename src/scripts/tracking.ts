// Everything that measures visitors or ads lives here, and NOTHING in this file runs until the visitor has said yes
// in the cookie panel (see consent.ts). Before that, the site makes no analytics, advertising or Meta requests at all.
import settings from '../content/settings.json';

const GA_ID = 'G-L9DVDZ3Q3F';
const CF_TOKEN = '34c31e0adcca4b61b893e5ae41a28f17';
const PIXEL_ID: string = settings.meta_pixel_id || '';

type W = Window & Record<string, any>;
const w = window as W;

let started = false;
let lastView = ''; // URL the Pixel last counted
let clickListener: ((e: Event) => void) | null = null;

function addScript(src: string, attrs: Record<string, string> = {}) {
  const s = document.createElement('script');
  s.async = true;
  s.src = src;
  for (const [k, v] of Object.entries(attrs)) s.setAttribute(k, v);
  document.head.appendChild(s);
}

function startAnalytics() {
  w.dataLayer = w.dataLayer || [];
  w.gtag = function gtag() { w.dataLayer.push(arguments); };
  w.gtag('js', new Date());
  w.gtag('config', GA_ID);
  clickListener = clicks;
  document.addEventListener('click', clicks);
  addScript(`https://www.googletagmanager.com/gtag/js?id=${GA_ID}`);
  addScript('https://static.cloudflareinsights.com/beacon.min.js', { 'data-cf-beacon': JSON.stringify({ token: CF_TOKEN }) });
}

function clicks(e: Event) {
  const a = e.target instanceof Element ? e.target.closest('a') : null;
  if (!a) return;
  const h = a.getAttribute('href') || '';
  if (h.indexOf('wa.me') > -1) {
    // The homepage booking buttons say where they are (hero | mid | about | sticky | header).
    const pos = a.getAttribute('data-cta');
    w.gtag('event', 'whatsapp_click', pos ? { page_path: location.pathname, cta_position: pos } : { page_path: location.pathname });
  }
  else if (h.indexOf('instagram.com') > -1) w.gtag('event', 'instagram_click', { page_path: location.pathname });
}

function startPixel() {
  if (!PIXEL_ID) return;
  const fbq: any = function (...args: unknown[]) { fbq.callMethod ? fbq.callMethod(...args) : fbq.queue.push(args); };
  w.fbq = w._fbq = fbq;
  fbq.push = fbq;
  fbq.loaded = true;
  fbq.version = '2.0';
  fbq.queue = [];
  addScript('https://connect.facebook.net/en_US/fbevents.js');
  fbq('init', PIXEL_ID);
  fbq('track', 'PageView');
  lastView = location.href;
}

/** Start the tools. `soon` loads them now (the visitor just accepted); otherwise they wait for idle time, like before. */
export function loadTrackers(soon = false) {
  w[`ga-disable-${GA_ID}`] = false;
  if (started) {
    // Accepted again after withdrawing in the same visit: the scripts are already loaded, just switch them back on.
    if (w.fbq) w.fbq('consent', 'grant');
    if (!clickListener) { clickListener = clicks; document.addEventListener('click', clicks); }
    return;
  }
  const go = () => {
    if (started) return;
    started = true;
    startAnalytics();
    startPixel();
  };
  if (soon) go();
  else (w.requestIdleCallback || ((f: () => void) => setTimeout(f, 1)))(go, { timeout: 4000 });
}

/** Withdrawal: switch the tools off now and clear what they stored. (Fully gone on the next page load.) */
export function stopTrackers() {
  w[`ga-disable-${GA_ID}`] = true;
  if (w.fbq) w.fbq('consent', 'revoke');
  if (clickListener) { document.removeEventListener('click', clickListener); clickListener = null; }
  const host = location.hostname;
  const bits = host.split('.');
  const domains = ['', host, `.${host}`, bits.length > 2 ? `.${bits.slice(-2).join('.')}` : `.${host}`];
  for (const part of document.cookie.split(';')) {
    const name = part.split('=')[0].trim();
    if (!/^(_ga|_gid|_gat|_fb[pc])/.test(name)) continue;
    for (const d of domains) document.cookie = `${name}=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/${d ? `; domain=${d}` : ''}`;
  }
}

/** Single-page navigations: tell the Pixel about each new page. */
export function trackPageView() {
  if (!started || !w.fbq || location.href === lastView) return;
  lastView = location.href;
  w.fbq('track', 'PageView');
}
