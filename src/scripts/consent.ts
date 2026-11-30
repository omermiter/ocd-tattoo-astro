// Cookie consent: a small panel, no third-party platform.
//  - Essential storage (language, night mode, intro seen, booking hold) is always on.
//  - "Analytics and advertising" is OFF until the visitor accepts. hasConsent('marketing') is the one switch every
//    tracking script must check; tracking.ts only starts after it says yes.
//  - The choice (flags, time, policy version) lives in localStorage and expires after 12 months, or when the
//    Privacy Policy's "updated" date changes.
import { onPage } from './lifecycle';
import { loadTrackers, stopTrackers, trackPageView } from './tracking';

const KEY = 'ocd-consent';
const MAX_AGE_MS = 365 * 24 * 60 * 60 * 1000;

export type Category = 'essential' | 'marketing';
interface Stored { v: 1; policy: string; t: string; essential: true; marketing: boolean }

const policy = () => document.documentElement.dataset.privacyV ?? '';

function read(): Stored | null {
  try {
    const s = JSON.parse(localStorage.getItem(KEY) || 'null') as Stored | null;
    if (!s || s.v !== 1 || s.policy !== policy()) return null; // the policy changed: ask again
    const age = Date.now() - Date.parse(s.t);
    if (!Number.isFinite(age) || age < 0 || age > MAX_AGE_MS) return null; // older than 12 months: ask again
    return s;
  } catch { return null; }
}

/** Has the visitor agreed to this category? Essential is always true. Use this wherever tracking code lives. */
export function hasConsent(category: Category): boolean {
  return category === 'essential' ? true : !!read()?.marketing;
}

function write(marketing: boolean) {
  const s: Stored = { v: 1, policy: policy(), t: new Date().toISOString(), essential: true, marketing };
  try { localStorage.setItem(KEY, JSON.stringify(s)); } catch { /* storage unavailable: the choice lasts for this page only */ }
  document.dispatchEvent(new CustomEvent('ocd:consent', { detail: { marketing } }));
}

const panel = () => document.getElementById('consent');
let opener: HTMLElement | null = null;
let userOpened = false;

function view(name: 'main' | 'settings') {
  const p = panel();
  if (!p) return;
  p.querySelectorAll<HTMLElement>('[data-view]').forEach((v) => { v.hidden = v.dataset.view !== name; });
  if (name === 'settings') {
    (p.querySelector('[data-consent-marketing]') as HTMLInputElement).checked = hasConsent('marketing');
  }
}

function show(focus: boolean) {
  const p = panel();
  if (!p) return;
  view('main');
  p.hidden = false;
  document.documentElement.classList.add('consent-open');
  userOpened = focus;
  if (focus) (p.querySelector('[data-consent-title]') as HTMLElement)?.focus();
}

function hide() {
  const p = panel();
  if (p) p.hidden = true;
  document.documentElement.classList.remove('consent-open');
  if (userOpened && opener && document.contains(opener)) opener.focus();
  userOpened = false;
  opener = null;
}

function decide(marketing: boolean) {
  const was = hasConsent('marketing');
  write(marketing);
  if (marketing) loadTrackers(true);
  else if (was) stopTrackers();
  hide();
}

// The footer's "Cookie settings" link reopens the panel from any page. One listener for the whole session.
document.addEventListener('click', (e) => {
  const t = e.target instanceof Element ? e.target.closest<HTMLElement>('[data-consent-open]') : null;
  if (!t) return;
  e.preventDefault();
  // From the pause menu: close the menu first, or the panel would open underneath it.
  document.querySelector<HTMLElement>('[data-pause]:not([hidden]) [data-resume]')?.click();
  opener = t;
  show(true);
});

onPage(() => {
  const p = panel();
  if (!p) return;
  const off: Array<() => void> = [];
  const on = <T extends EventTarget>(t: T, ev: string, fn: (e: any) => void) => { t.addEventListener(ev, fn); off.push(() => t.removeEventListener(ev, fn)); };

  on(p, 'click', (e: Event) => {
    const b = e.target instanceof Element ? e.target.closest<HTMLElement>('[data-consent]') : null;
    if (!b) return;
    const a = b.dataset.consent;
    if (a === 'accept') decide(true);
    else if (a === 'decline') decide(false);
    else if (a === 'settings') { view('settings'); (p.querySelector('[data-consent-marketing]') as HTMLElement).focus(); }
    else if (a === 'back') { view('main'); (p.querySelector('[data-consent="settings"]') as HTMLElement).focus(); }
    else if (a === 'save') decide((p.querySelector('[data-consent-marketing]') as HTMLInputElement).checked);
  });
  // Escape closes the panel only when the visitor opened it themselves (a first-visit choice is never skipped silently).
  on(document, 'keydown', (e: KeyboardEvent) => { if (e.key === 'Escape' && !p.hidden && userOpened) hide(); });

  if (read()) {
    if (hasConsent('marketing')) { loadTrackers(false); trackPageView(); }
  } else {
    show(false);
  }

  return () => off.forEach((f) => f());
});
