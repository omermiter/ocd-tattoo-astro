export async function wipeIn(cells: HTMLElement[]) {
  const { gsap } = await import('gsap');
  return new Promise<void>((resolve) => {
    gsap.fromTo(cells, { opacity: 0 }, { opacity: 1, duration: 0.001, ease: 'steps(1)', stagger: { amount: 0.32, from: 'random' }, onComplete: resolve });
  });
}
export async function wipeOut(cells: HTMLElement[]) {
  const { gsap } = await import('gsap');
  gsap.set(cells, { opacity: 1 });
  gsap.to(cells, { opacity: 0, duration: 0.001, ease: 'steps(1)', stagger: { amount: 0.32, from: 'random' }, onComplete: () => cells[0]?.parentElement?.replaceChildren() });
}
