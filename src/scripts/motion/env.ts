import type { gsap as G } from 'gsap';
import type { ScrollTrigger as ST } from 'gsap/ScrollTrigger';
import type { SplitText as SP } from 'gsap/SplitText';

export interface Env {
  gsap: typeof G;
  ScrollTrigger: typeof ST;
  SplitText: typeof SP;
  cleanups: Array<() => void>;
  /** hover-capable fine pointer (desktop) */
  fine: boolean;
}

export const q = <T extends Element = HTMLElement>(sel: string, root: ParentNode = document) => [...root.querySelectorAll<T>(sel)];
export const on = (env: Env, t: EventTarget, ev: string, fn: (e: any) => void, opt?: AddEventListenerOptions) => {
  t.addEventListener(ev, fn, opt);
  env.cleanups.push(() => t.removeEventListener(ev, fn, opt));
};
