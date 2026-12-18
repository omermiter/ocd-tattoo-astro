import { onPage } from './lifecycle';

/** "View all work": opens the remaining tiles in place (and closes them again). Without JS the button is a link to /work/. */
onPage(() => {
  const btn = document.querySelector<HTMLAnchorElement>('[data-more]');
  const extra = [...document.querySelectorAll<HTMLElement>('[data-extra]')];
  if (!btn || !extra.length) return;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const onClick = (e: Event) => {
    e.preventDefault();
    const open = btn.getAttribute('aria-expanded') === 'true';
    if (open) {
      extra.forEach((li) => { li.hidden = true; li.classList.remove('pop'); });
      document.getElementById('works-h')?.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'start' });
    } else {
      extra.forEach((li, i) => { li.hidden = false; li.style.setProperty('--d', `${(i % 3) * 0.08}s`); li.classList.add('pop'); });
    }
    btn.setAttribute('aria-expanded', String(!open));
    btn.textContent = open ? btn.dataset.labelMore! : btn.dataset.labelLess!;
  };
  btn.addEventListener('click', onClick);
  return () => btn.removeEventListener('click', onClick);
});
