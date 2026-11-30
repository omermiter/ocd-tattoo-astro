/** Browser side of the i18n system: strings come from the JSON block each page embeds (#i18n-data, keys "c.*"). */
export type Lang = 'en' | 'he';

let cache: { el: Element | null; data: Record<string, string> } = { el: null, data: {} };
function data(): Record<string, string> {
  const el = document.getElementById('i18n-data');
  if (el !== cache.el) {
    let parsed: Record<string, string> = {};
    try { parsed = JSON.parse(el?.textContent || '{}'); } catch { /* use keys as text */ }
    cache = { el, data: parsed };
  }
  return cache.data;
}

export const pageLang = (): Lang => (document.documentElement.lang === 'he' ? 'he' : 'en');
export const isRtl = () => document.documentElement.dir === 'rtl';
const fill = (s: string, vars?: Record<string, string | number>) => (vars ? s.replace(/\{(\w+)\}/g, (m, k) => (k in vars ? String(vars[k]) : m)) : s);

/** Translate a "c.*" key. */
export const ct = (key: string, vars?: Record<string, string | number>) => fill(data()[key] ?? key, vars);

/** Plural-aware: uses `${key}.one`, `.two` or `.other`. */
export function ctn(key: string, n: number, vars?: Record<string, string | number>) {
  const cat = new Intl.PluralRules(pageLang() === 'he' ? 'he-IL' : 'en-US').select(n);
  const d = data();
  return fill(d[`${key}.${cat}`] ?? d[`${key}.other`] ?? key, { n, ...vars });
}

/** A language-less path ("/flash/x/") as a link in the page's language. */
export const lp = (path: string) => (pageLang() === 'he' ? `/he${path}` : path);

export const fmtPrice = (n: number) =>
  pageLang() === 'he'
    ? new Intl.NumberFormat('he-IL', { style: 'currency', currency: 'ILS', maximumFractionDigits: 0 }).format(n)
    : `₪${n.toLocaleString('en-US')}`;
