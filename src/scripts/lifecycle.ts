/**
 * Page lifecycle for Astro's ClientRouter. Module scripts run once, but the DOM is
 * replaced on every navigation, so each feature registers an `init` that returns its
 * own cleanup. Nothing may leak across navigations (listeners, ScrollTriggers, timers).
 */
type Init = () => void | (() => void);

const inits: Init[] = [];
let cleanups: Array<() => void> = [];
let loaded = false;

function run(fn: Init) {
  const c = fn();
  if (typeof c === 'function') cleanups.push(c);
}
export function teardown() {
  cleanups.splice(0).forEach((c) => { try { c(); } catch { /* ignore */ } });
}
export function onPage(fn: Init) {
  if (!inits.includes(fn)) inits.push(fn);
  if (loaded) run(fn);
}

document.addEventListener('astro:page-load', () => {
  teardown();
  loaded = true;
  inits.forEach(run);
});
document.addEventListener('astro:before-swap', teardown);
