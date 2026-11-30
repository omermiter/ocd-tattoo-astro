import { getCollection } from 'astro:content';
import { settings } from './settings';
import { type Locale } from '../i18n';

export type LegalDoc = 'terms' | 'privacy' | 'accessibility';
export const LEGAL_DOCS: LegalDoc[] = ['terms', 'privacy', 'accessibility'];

export interface Legal {
  doc: LegalDoc;
  locale: Locale;
  title: string;
  updated: string; // ISO date, e.g. 2026-11-30
  updatedLabel: string; // in the page's language
  draft: boolean;
  html: string;
  toc: { id: string; text: string }[];
  unresolved: string[];
}

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

/** "Google Analytics, Cloudflare Web Analytics" -> "Google Analytics and Cloudflare Web Analytics" / "Google Analytics ו-Cloudflare Web Analytics" */
function joinList(value: string, locale: Locale): string {
  const parts = value.split(',').map((p) => p.trim()).filter(Boolean);
  if (parts.length < 2) return parts[0] ?? '';
  const last = parts.pop()!;
  return `${parts.join(', ')} ${locale === 'he' ? 'ו-' : 'and '}${last}`;
}

/** +972 54-440-9502 for an Israeli mobile number written as 972544409502. */
function phoneLabel(n: string): string {
  return /^9725\d{8}$/.test(n) ? `+972 ${n.slice(3, 5)}-${n.slice(5, 8)}-${n.slice(8)}` : `+${n}`;
}

const MARK_OPEN = '';
const MARK_CLOSE = '';

/** Fill the bold-bracket placeholders. Anything with no value is left marked, and reported. */
function fill(body: string, locale: Locale, unresolved: Set<string>): string {
  const he = locale === 'he';
  const s = settings;
  const analytics = joinList(s.analytics_tool, locale);
  let out = body;

  // The analytics mentions disappear cleanly (with their joining word) when no tool is set.
  const analyticsRules: [RegExp, string, string][] = he
    ? [
        [/ וב-\*\*\[כלי אנליטיקה, אם יש\]\*\*/g, ` וב-**${analytics}**`, ''],
        [/ \*\*\[וכלי האנליטיקה\]\*\*/g, ` **ו-${analytics}**`, ''],
      ]
    : [
        [/ and \*\*\[ANALYTICS TOOL, if any\]\*\*/g, ` and **${analytics}**`, ''],
        [/ \*\*\[and ANALYTICS TOOL\]\*\*/g, ` **and ${analytics}**`, ''],
      ];
  for (const [re, withTool, without] of analyticsRules) out = out.replace(re, analytics ? withTool : without);

  const values: Record<string, string> = he
    ? {
        'שם מלא': s.legal_name_he || s.legal_name,
        'מספר עוסק': s.business_number,
        'כתובת הסטודיו': s.address_he || s.studio_address,
        'כתובת מייל': s.contact_email,
        'מספר וואטסאפ': phoneLabel(s.whatsapp_number),
        'חברת הסליקה, למשל Grow': s.payment_provider,
        'חברת הסליקה': s.payment_provider,
        'מחוז, למשל מחוז מרכז': s.jurisdiction_district_he,
      }
    : {
        'FULL LEGAL NAME': s.legal_name,
        'BUSINESS NUMBER': s.business_number,
        'STUDIO ADDRESS': s.studio_address,
        EMAIL: s.contact_email,
        'WHATSAPP NUMBER': phoneLabel(s.whatsapp_number),
        'PAYMENT PROVIDER, e.g. Grow': s.payment_provider,
        'PAYMENT PROVIDER': s.payment_provider,
        'DISTRICT, e.g. the Central District': s.jurisdiction_district_en,
      };
  const numbers: Record<string, number> = { '60': s.reschedule_window_days, '12': s.contact_retention_months, '3': s.records_retention_years };

  // `[text](url)` is a link, not a placeholder.
  out = out.replace(/\[([^\]\n]+)\](?!\()/g, (m, key: string) => {
    const k = key.trim();
    const v = k in numbers ? String(numbers[k]) : values[k];
    if (v && v.trim()) return v.trim();
    unresolved.add(k);
    return `${MARK_OPEN}${k}${MARK_CLOSE}`;
  });
  return out.replace(/@ocd_tattoo\b/g, s.instagram_handle); // the handle comes from settings too
}

/** Inline Markdown: **bold**, [text](url), plus plain URLs/emails. Everything else is escaped. */
function inline(text: string, locale: Locale): string {
  let h = esc(text);
  h = h.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
  h = h.replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, (_m, label: string, url: string) => {
    const [pathPart, hash] = url.split('#');
    const internal = pathPart.startsWith('/');
    const href = internal ? `${pathPart.endsWith('/') ? pathPart : `${pathPart}/`}${hash ? `#${hash}` : ''}` : url;
    return `<a href="${href}">${label}</a>`;
  });
  h = h.replace(/(^|[\s>(])([\w.+-]+@[\w-]+(?:\.[\w-]+)+)/g, (_m, pre: string, mail: string) => `${pre}<a href="mailto:${mail}"><bdi dir="ltr">${mail}</bdi></a>`);
  if (locale === 'he') {
    // Latin handles and phone numbers keep their own direction inside Hebrew text.
    h = h.replace(/(^|[\s>(])(@[\w.]+|\+\d[\d\s-]{7,}\d)(?![^<]*<\/a>)/g, (_m, pre: string, v: string) => `${pre}<bdi dir="ltr">${v}</bdi>`);
  }
  return h.split(MARK_OPEN).join('<mark class="ph">[').split(MARK_CLOSE).join(']</mark>');
}

function render(body: string, locale: Locale) {
  const toc: { id: string; text: string }[] = [];
  const out: string[] = [];
  let para: string[] = [];
  let list: string[] = [];
  const flush = () => {
    if (para.length) out.push(`<p>${para.map((l) => inline(l, locale)).join('<br>')}</p>`);
    if (list.length) out.push(`<ul>${list.map((l) => `<li>${inline(l, locale)}</li>`).join('')}</ul>`);
    para = [];
    list = [];
  };
  for (const raw of body.split('\n')) {
    const line = raw.trimEnd();
    if (!line.trim()) { flush(); continue; }
    if (/^# /.test(line)) continue; // the page title comes from the front matter
    if (/^\*\*(Last updated|עודכן לאחרונה)/.test(line)) continue; // the date comes from the front matter too
    const h2 = line.match(/^## (.+)$/);
    if (h2) {
      flush();
      const text = h2[1].replace(new RegExp(`[${MARK_OPEN}${MARK_CLOSE}]`, 'g'), '');
      const n = text.match(/^(\d+)\./)?.[1];
      const id = n ? `s${n}` : `s-${toc.length + 1}`;
      toc.push({ id, text });
      out.push(`<h2 id="${id}">${inline(h2[1], locale)}</h2>`);
      continue;
    }
    const li = line.match(/^- (.+)$/);
    if (li) { if (para.length) flush(); list.push(li[1]); continue; }
    if (list.length) flush();
    para.push(line);
  }
  flush();
  return { html: out.join('\n'), toc };
}

const fmt = (d: Date, locale: Locale) =>
  new Intl.DateTimeFormat(locale === 'he' ? 'he-IL' : 'en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }).format(d);

const docOf = (filePath: string): LegalDoc => filePath.split('/').pop()!.split('.')[0] as LegalDoc;

async function entries() {
  return getCollection('legal');
}

/** Metadata only (no rendering, never fails): used for the version stamp consent is tied to. */
export async function legalVersion(doc: LegalDoc): Promise<string> {
  const e = (await entries()).filter((x) => docOf(x.filePath ?? '') === doc);
  return e.map((x) => x.data.updated.toISOString().slice(0, 10)).sort().pop() ?? '';
}

const allowDraft = () => process.env.LEGAL_DRAFT === '1' || !import.meta.env.PROD;

export async function getLegal(doc: LegalDoc, locale: Locale): Promise<Legal> {
  const e = (await entries()).find((x) => docOf(x.filePath ?? '') === doc && x.data.lang === locale);
  if (!e) throw new Error(`Missing legal text: src/content/legal/${doc}.${locale}.md`);
  const unresolved = new Set<string>();
  const filled = fill(e.body ?? '', locale, unresolved);
  const { html, toc } = render(filled, locale);
  if (unresolved.size && !allowDraft()) {
    // List everything that is missing across all the legal pages, so it can be fixed in one go.
    const all = new Set<string>();
    for (const x of await entries()) fill(x.body ?? '', x.data.lang, all);
    throw new Error(
      `\n\nLegal details missing: ${[...all].map((u) => `[${u}]`).join(', ')}\n` +
        `Fill them in Pages CMS → Site settings → "Legal ·" fields (or src/content/settings.json), then build again.\n` +
        `(For a draft build only: LEGAL_DRAFT=1 npm run build)\n`,
    );
  }
  return {
    doc,
    locale,
    title: e.data.title,
    updated: e.data.updated.toISOString().slice(0, 10),
    updatedLabel: fmt(e.data.updated, locale),
    draft: e.data.draft,
    html,
    toc,
    unresolved: [...unresolved],
  };
}

