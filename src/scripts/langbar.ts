import { onPage } from './lifecycle';
import { ct, pageLang } from './i18n';
import { stripLangPrefix } from './langpath';

/**
 * First visit to an English page from a Hebrew browser: a small, dismissible bar offers the Hebrew version.
 * Never a redirect (that hurts search and annoys people). Dismissing it, or switching language once, is remembered.
 */
const KEY = 'ocd-langbar';
const get = (k: string) => { try { return localStorage.getItem(k); } catch { return null; } };
const set = (k: string, v: string) => { try { localStorage.setItem(k, v); } catch { /* storage unavailable */ } };

onPage(() => {
  if (pageLang() !== 'en') return;
  if (!(navigator.languages ?? [navigator.language]).some((l) => /^he\b/i.test(l || ''))) return;
  if (get(KEY) === 'dismissed' || get('ocd-lang')) return;
  if (document.querySelector('[data-langbar]')) return;

  const bar = document.createElement('div');
  bar.className = 'langbar';
  bar.dataset.langbar = '';
  bar.lang = 'he';
  bar.dir = 'rtl';
  bar.setAttribute('role', 'region');
  bar.setAttribute('aria-label', 'עברית');

  const text = document.createElement('span');
  text.textContent = ct('c.langbar.text');
  const go = document.createElement('a');
  go.className = 'langbar-go';
  go.hreflang = 'he';
  go.href = '/he' + stripLangPrefix(location.pathname) + location.search + location.hash;
  go.textContent = ct('c.langbar.go');
  go.addEventListener('click', () => set('ocd-lang', 'he'));
  const close = document.createElement('button');
  close.type = 'button';
  close.className = 'langbar-x';
  close.setAttribute('aria-label', ct('c.langbar.close'));
  close.textContent = '×';
  close.addEventListener('click', () => { set(KEY, 'dismissed'); bar.remove(); });

  bar.append(text, go, close);
  document.body.append(bar);
  return () => bar.remove();
});
