import { type Env, q } from './env';

/** Layout/scroll moments: smooth, confident easing. Label decodes + counters are stepped. */
export function reveals(env: Env) {
  const { gsap, SplitText } = env;

  // Section headings: masked line-by-line reveal
  q('[data-split]').forEach((el) => {
    const inScreen = !!el.closest('[data-screen]');
    SplitText.create(el, {
      type: 'lines',
      mask: 'lines',
      autoSplit: true,
      onSplit: (self) =>
        gsap.from(self.lines, {
          yPercent: 110,
          duration: 0.85,
          ease: 'expo.out',
          stagger: 0.09,
          scrollTrigger: { trigger: el, start: inScreen ? 'top 65%' : 'top 88%', once: true },
        }),
    });
  });

  // Small Departure Mono labels decode (scramble → lock)
  q('[data-decode]').forEach((el) => {
    const text = el.textContent ?? '';
    if (!text.trim()) return;
    gsap.to(el, {
      duration: 0.9,
      scrambleText: { text, chars: '01/#▮', speed: 0.5, revealDelay: 0.15 },
      scrollTrigger: { trigger: el, start: el.closest('[data-screen]') ? 'top 60%' : 'top 92%', once: true },
    });
  });

  // Rules + review cards
  const items = q('[data-rule]');
  if (items.length) {
    gsap.from(items, {
      y: 28, opacity: 0, duration: 0.8, ease: 'expo.out', stagger: 0.08,
      scrollTrigger: { trigger: items[0], start: 'top 88%', once: true },
    });
  }

  // Portfolio images: pixel-dissolve reveal, once per image
  q('[data-frame]').forEach((frame) => {
    const cols = 8, rows = 10;
    const cover = document.createElement('div');
    cover.className = 'px-cover';
    cover.setAttribute('aria-hidden', 'true');
    cover.style.cssText = `grid-template-columns:repeat(${cols},1fr);grid-template-rows:repeat(${rows},1fr)`;
    const cells: HTMLElement[] = [];
    for (let i = 0; i < cols * rows; i++) { const c = document.createElement('i'); cover.append(c); cells.push(c); }
    frame.append(cover);
    gsap.to(cells, {
      opacity: 0, duration: 0.001, ease: 'steps(1)', stagger: { amount: 0.55, from: 'random' },
      scrollTrigger: { trigger: frame, start: 'top 90%', once: true },
      onComplete: () => cover.remove(),
    });
    env.cleanups.push(() => cover.remove());
  });
}
