import type { Env } from './env';
import { hero } from './hero';
import { screen } from './screen';
import { reveals } from './reveals';
import { dissolve } from './dissolve';
import { trail } from './trail';

/**
 * Loads GSAP + plugins on demand (never on the critical path) and wires every effect.
 * Returns ONE cleanup that kills all triggers, tweens, splits and listeners, so
 * View Transition navigation never leaves duplicates behind.
 */
export async function initMotion(): Promise<() => void> {
  const [{ gsap }, { ScrollTrigger }, { SplitText }, { ScrambleTextPlugin }] = await Promise.all([
    import('gsap'),
    import('gsap/ScrollTrigger'),
    import('gsap/SplitText'),
    import('gsap/ScrambleTextPlugin'),
  ]);
  gsap.registerPlugin(ScrollTrigger, SplitText, ScrambleTextPlugin);

  const cleanups: Array<() => void> = [];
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
