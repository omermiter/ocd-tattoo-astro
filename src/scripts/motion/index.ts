import type { Env } from './env';
import { hero } from './hero';
import { screen } from './screen';
import { reveals } from './reveals';
import { dissolve } from './dissolve';
import { trail } from './trail';
import { home } from './home';

/**
 * Loads GSAP + plugins on demand (never on the critical path) and wires every effect.
 * Returns ONE cleanup that kills all triggers, tweens, splits and listeners, so
 * View Transition navigation never leaves duplicates behind.
 */
export async function initMotion(): Promise<() => void> {
  const cleanups: Array<() => void> = [];

  // Other landing-design pages (policies): nothing to animate, so no GSAP at all.
  if (document.documentElement.hasAttribute('data-landing') && !document.querySelector('[data-home]')) return () => {};

  // Homepage (landing page): quiet reveals only. No pixel effects, cursor trail or SplitText / Scramble.
  if (document.querySelector('[data-home]')) {
    const [{ gsap }, { ScrollTrigger }] = await Promise.all([import('gsap'), import('gsap/ScrollTrigger')]);
    gsap.registerPlugin(ScrollTrigger);
    const ctx = gsap.context(() => home({ gsap, ScrollTrigger, cleanups, fine: false }));
    return () => {
      cleanups.splice(0).forEach((c) => { try { c(); } catch { /* ignore */ } });
      ctx.revert();
      ScrollTrigger.getAll().forEach((t) => t.kill());
    };
  }

  const [{ gsap }, { ScrollTrigger }, { SplitText }, { ScrambleTextPlugin }] = await Promise.all([
    import('gsap'),
    import('gsap/ScrollTrigger'),
    import('gsap/SplitText'),
    import('gsap/ScrambleTextPlugin'),
  ]);
  gsap.registerPlugin(ScrollTrigger, SplitText, ScrambleTextPlugin);

  const env: Env = { gsap, ScrollTrigger, SplitText, cleanups, fine: matchMedia('(hover: hover) and (pointer: fine)').matches };

  const ctx = gsap.context(() => {
    hero(env);
    screen(env);
    reveals(env);
    dissolve(env);
    if (env.fine) trail(env);
  });

  return () => {
    cleanups.splice(0).forEach((c) => { try { c(); } catch { /* ignore */ } });
    ctx.revert();
    ScrollTrigger.getAll().forEach((t) => t.kill());
  };
}
