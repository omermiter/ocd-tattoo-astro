/** "/en/flash/x/" -> "/flash/x/" (browser side twin of stripLocale in src/i18n). */
export const stripLangPrefix = (p: string) => (p === '/en' || p.startsWith('/en/') ? p.replace(/^\/en/, '') || '/' : p);
