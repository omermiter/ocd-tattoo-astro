import { en, type Key } from './en';
import { he } from './he';

export type Locale = 'en' | 'he';
export const LOCALES: Locale[] = ['en', 'he'];
export const DEFAULT_LOCALE: Locale = 'he';
export const SITE = 'https://ocdtattoo.com';

const dicts: Record<Locale, Record<Key, string>> = { en, he };

export const dirOf = (l: Locale) => (l === 'he' ? 'rtl' : 'ltr');
export const intlLocale = (l: Locale) => (l === 'he' ? 'he-IL' : 'en-US');

/** Which language a URL path belongs to: /en/... is English, everything else Hebrew (the main site). */
export function localeOf(pathname: string): Locale {
  return pathname === '/en' || pathname.startsWith('/en/') ? 'en' : 'he';
}

/** The same path without the language prefix: /en/flash/ -> /flash/ */
export function stripLocale(pathname: string): string {
  return localeOf(pathname) === 'en' ? pathname.replace(/^\/en/, '') || '/' : pathname;
}

/** Link to `path` (language-less, like "/flash/" or "/#drop" or "/flash/?cat=anime") in a language. */
export function lp(locale: Locale, path: string): string {
  if (/^(https?:|mailto:|tel:|#)/.test(path)) return path;
  return locale === 'en' ? `/en${path.startsWith('/') ? path : `/${path}`}` : path;
}

/** Absolute URL of a language-less path in a language. */
export const absoluteUrl = (locale: Locale, path: string) => new URL(lp(locale, path), SITE).href;

// Latin names (drop and design titles, studio name) inside a Hebrew sentence are wrapped in Unicode bidi isolates, so
// "Avatar · 4 עיצובים" stays in reading order instead of the number drifting to the wrong side of the name.
const ISOLATE = new Set(['name', 'title', 'studio']);
const isolate = (v: string) => (/[A-Za-z]/.test(v) ? `\u2068${v}\u2069` : v);
const fill = (s: string, vars?: Record<string, string | number>, locale?: Locale) =>
  vars ? s.replace(/\{(\w+)\}/g, (m, k) => (k in vars ? (locale === 'he' && ISOLATE.has(k) ? isolate(String(vars[k])) : String(vars[k])) : m)) : s;

export function translate(locale: Locale, key: Key, vars?: Record<string, string | number>): string {
  return fill(dicts[locale][key] ?? dicts.en[key] ?? key, vars, locale);
}

/** Plural-aware lookup: uses `${key}.one`, `${key}.two` (Hebrew) or `${key}.other` with {n}. */
export function translateN(locale: Locale, key: string, n: number, vars?: Record<string, string | number>): string {
  const cat = new Intl.PluralRules(intlLocale(locale)).select(n);
  const d = dicts[locale] as Record<string, string>;
  const s = d[`${key}.${cat}`] ?? d[`${key}.other`] ?? (dicts.en as Record<string, string>)[`${key}.other`] ?? key;
  return fill(s, { n, ...vars }, locale);
}

/** Keys that the browser scripts need (everything starting with "c."). Embedded in each page as JSON. */
export function clientDict(locale: Locale): Record<string, string> {
  const out: Record<string, string> = {};
  for (const [k, v] of Object.entries(dicts[locale])) if (k.startsWith('c.')) out[k] = v;
  return out;
}

export function fmtPrice(locale: Locale, n: number): string {
  return locale === 'he'
    ? new Intl.NumberFormat('he-IL', { style: 'currency', currency: 'ILS', maximumFractionDigits: 0 }).format(n)
    : `₪${n.toLocaleString('en-US')}`;
}

export function fmtDate(locale: Locale, d: Date, opts: Intl.DateTimeFormatOptions = { month: 'short', year: 'numeric' }): string {
  return d.toLocaleDateString(intlLocale(locale), opts);
}

/** Hebrew field with English fallback. Records what fell back so the build can list it for Omer. */
export const missingHebrew = new Set<string>();
export function pickLang(locale: Locale, en: string, he: string | undefined, label: string): string {
  if (locale !== 'he') return en;
  if (he && he.trim()) return he.trim();
  missingHebrew.add(label);
  return en;
}

/** Everything a component needs, from the page URL. */
export function useI18n(Astro: { url: URL }) {
  const locale = localeOf(Astro.url.pathname);
  return {
    locale,
    dir: dirOf(locale),
    isHe: locale === 'he',
    t: (key: Key, vars?: Record<string, string | number>) => translate(locale, key, vars),
    tn: (key: string, n: number, vars?: Record<string, string | number>) => translateN(locale, key, n, vars),
    l: (path: string) => lp(locale, path),
    price: (n: number) => fmtPrice(locale, n),
    date: (d: Date, o?: Intl.DateTimeFormatOptions) => fmtDate(locale, d, o),
  };
}
