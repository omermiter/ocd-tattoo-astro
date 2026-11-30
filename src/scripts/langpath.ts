/** "/he/flash/x/" -> "/flash/x/" (browser side twin of stripLocale in src/i18n). */
export const stripLangPrefix = (p: string) => (p === '/he' || p.startsWith('/he/') ? p.replace(/^\/he/, '') || '/' : p);
