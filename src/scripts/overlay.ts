/** Shared modal plumbing: inert background, focus trap, scroll lock, focus return. */
let open = 0;
export const overlayOpen = () => open > 0;

const FOCUSABLE = 'a[href], button:not([disabled]), input:not([disabled]), textarea, select, [tabindex]:not([tabindex="-1"])';

export function openOverlay(el: HTMLElement, opener: HTMLElement | null, onEsc: () => void) {
  open++;
  // Everything that is not the overlay (or one of its ancestors) becomes inert.
  const others: HTMLElement[] = [];
  for (let n: HTMLElement = el; n.parentElement; n = n.parentElement) {
    for (const sib of n.parentElement.children) if (sib !== n && !sib.matches('script, .wipe, .toast, .trail') && !(sib as HTMLElement).inert) others.push(sib as HTMLElement);
    if (n.parentElement === document.body) break;
  }
  others.forEach((o) => { o.inert = true; });
  document.documentElement.style.overflow = 'hidden';

  const onKey = (e: KeyboardEvent) => {
    if (e.key === 'Escape') { e.preventDefault(); onEsc(); return; }
    if (e.key !== 'Tab') return;
    const f = [...el.querySelectorAll<HTMLElement>(FOCUSABLE)].filter((n) => !n.closest('[hidden]') && n.offsetParent !== null);
    if (!f.length) return;
    const first = f[0], last = f[f.length - 1];
    if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
  };
  document.addEventListener('keydown', onKey);

  return function release(returnFocus = true) {
    open = Math.max(0, open - 1);
    document.removeEventListener('keydown', onKey);
    others.forEach((o) => { o.inert = false; });
    if (open === 0) document.documentElement.style.overflow = '';
    // Next frame: the browser must first apply the inert change before the opener is focusable again.
    if (returnFocus && opener) requestAnimationFrame(() => { if (document.contains(opener)) opener.focus(); });
  };
}
