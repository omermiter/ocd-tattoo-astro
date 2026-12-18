import { onPage } from './lifecycle';

/**
 * Homepage header behaviour (CSS does the animation, this only sets states):
 *  - data-scrolled: solid paper + hairline once the page has moved
 *  - data-hidden: slides away while scrolling down, returns on any scroll up (or when focus enters it)
 *  - --p: reading progress for the thin line under the header
 * Reduced motion: the header just stays put and the progress line is off.
 */
onPage(() => {
  const hh = document.querySelector<HTMLElement>('[data-hh]');
  if (!hh) return;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let last = scrollY, ticking = false;

  const update = () => {
    ticking = false;
    const y = Math.max(0, scrollY);
    hh.dataset.scrolled = String(y > 8);
    if (!reduced) {
      const max = document.documentElement.scrollHeight - innerHeight;
      hh.style.setProperty('--p', String(max > 0 ? Math.min(1, y / max) : 0));
      const dy = y - last;
      if (y < 160 || dy < -4) hh.dataset.hidden = 'false';
      else if (dy > 6) hh.dataset.hidden = 'true';
    }
    if (Math.abs(y - last) > 4) last = y;
  };
  const onScroll = () => { if (!ticking) { ticking = true; requestAnimationFrame(update); } };
  const reveal = () => { hh.dataset.hidden = 'false'; };

  update();
  addEventListener('scroll', onScroll, { passive: true });
  hh.addEventListener('focusin', reveal);
  return () => { removeEventListener('scroll', onScroll); hh.removeEventListener('focusin', reveal); };
});
