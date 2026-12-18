import { onPage } from './lifecycle';

/**
 * Mobile sticky booking bar: hidden while the hero, mid or about button is on screen (they are the same action),
 * shown the rest of the time. Works without GSAP, so it also runs under reduced motion.
 */
onPage(() => {
  const bar = document.querySelector<HTMLElement>('[data-sticky]');
  if (!bar) return;
  const targets = document.querySelectorAll<HTMLElement>('[data-cta="hero"], [data-cta="mid"], [data-cta="about"]');
  const seen = new Set<Element>();
  const show = (v: boolean) => {
    bar.dataset.show = String(v);
    v ? bar.removeAttribute('inert') : bar.setAttribute('inert', '');
  };
  show(false);
  const io = new IntersectionObserver((es) => {
    for (const e of es) e.isIntersecting ? seen.add(e.target) : seen.delete(e.target);
    show(seen.size === 0);
  });
  targets.forEach((t) => io.observe(t));
  return () => io.disconnect();
});
