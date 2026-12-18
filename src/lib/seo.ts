import { absoluteUrl, translate, SITE, type Locale } from '../i18n';
import { settings } from './settings';
import { INSTAGRAM_URL, STUDIO_NAME } from './contact';

type Ld = Record<string, unknown>;

/** The street part of an address line ("Weizmann St 42, Kfar Saba, Israel" -> "Weizmann St 42"). */
const street = (a: string) => a.split(',')[0].trim();

export function businessLd(locale: Locale): Ld {
  const he = locale === 'he';
  const addr = he && settings.address_he.trim() ? settings.address_he : settings.studio_address;
  return {
    '@context': 'https://schema.org',
    '@type': ['TattooParlor', 'LocalBusiness'],
    '@id': `${SITE}/#business`,
    name: 'OCD Tattoo',
    alternateName: he ? 'OCD Tattoo | קעקועים של דמויות מהילדות' : undefined,
    description: he ? settings.seo_description_he || translate('he', 'seo.business') : settings.seo_description,
    inLanguage: he ? 'he-IL' : 'en',
    url: absoluteUrl(locale, '/'),
    image: `${SITE}/og.png`,
    sameAs: [INSTAGRAM_URL],
    areaServed: he ? ['כפר סבא', 'תל אביב', 'השרון', 'ישראל'] : ['Kfar Saba', 'Tel Aviv', 'Sharon', 'Israel'],
    location: { '@type': 'Place', name: STUDIO_NAME },
    address: { '@type': 'PostalAddress', streetAddress: street(addr), addressLocality: translate(locale, 'seo.area'), addressCountry: 'IL' },
  };
}

export const websiteLd = (locale: Locale): Ld => ({
  '@context': 'https://schema.org',
  '@type': 'WebSite',
  name: 'OCD Tattoo',
  url: absoluteUrl(locale, '/'),
  inLanguage: locale === 'he' ? 'he-IL' : 'en',
  potentialAction: {
    '@type': 'SearchAction',
    // The archive pages read ?q= and filter on it (see scripts/browse.ts), so this is a working search URL.
    target: { '@type': 'EntryPoint', urlTemplate: `${absoluteUrl(locale, '/flash/')}?q={search_term_string}` },
    'query-input': 'required name=search_term_string',
  },
});

export const breadcrumbLd = (items: { name: string; path: string }[], locale: Locale): Ld => ({
  '@context': 'https://schema.org',
  '@type': 'BreadcrumbList',
  inLanguage: locale === 'he' ? 'he-IL' : 'en',
  itemListElement: items.map((it, i) => ({ '@type': 'ListItem', position: i + 1, name: it.name, item: absoluteUrl(locale, it.path) })),
});
