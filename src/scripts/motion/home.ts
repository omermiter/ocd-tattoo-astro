import { type HomeEnv, q } from './env';

/**
 * Homepage motion: section reveals only (the H1 colour-in and the window light are pure CSS).
 * Everything below the fold is hidden by CSS only under html.js-motion, which the layout sets before first paint
 * (and removes after 5s if this file never loads), so nothing is ever left invisible.
 */
export function home(env: HomeEnv) {
  const { gsap, ScrollTrigger, cleanups } = env;
  clearTimeout((window as any).__jsMotionT); // we are running: the failsafe is no longer needed
  const to = { y: 0, opacity: 1, duration: 0.8, ease: 'power3.out' };

  // Hero photo drifts slowly against the scroll (the image is 8% oversize, so it never shows an edge)
  q('[data-hero-img] picture').forEach((pic) => {
    gsap.fromTo(pic, { yPercent: -3 }, { yPercent: 3, ease: 'none', scrollTrigger: { trigger: pic.closest('[data-hero-img]')!, start: 'top bottom', end: 'bottom top', scrub: 0.6 } });
  });

  // Headings, text blocks, the photo
  q('[data-reveal]').forEach((el) => {
    gsap.to(el, { ...to, scrollTrigger: { trigger: el, start: 'top 90%', once: true } });
  });

  // Work tiles: staggered per row of arrivals
  ScrollTrigger.batch(q('[data-tile]'), {
    start: 'top 92%',
    once: true,
    onEnter: (tiles) => { gsap.to(tiles, { ...to, stagger: 0.08, overwrite: true }); },
  });

  // Images load lazily and shift the page: keep the trigger positions honest.
  const refresh = () => ScrollTrigger.refresh();
  window.addEventListener('load', refresh);
  cleanups.push(() => window.removeEventListener('load', refresh));
}
