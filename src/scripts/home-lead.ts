import { CONTACT_ENDPOINT } from '../lib/contact';
import { onPage } from './lifecycle';

/**
 * Homepage lead form: name + phone (+ optional email) -> Worker /lead -> Google Sheet and an email to Omer.
 * The form is the secondary option; WhatsApp stays the main one. On failure the visitor is told to use WhatsApp.
 */
const PHONE = /^[+\d][\d\s\-().]{5,29}$/;
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

onPage(() => {
  const root = document.querySelector<HTMLElement>('[data-lead]');
  if (!root) return;
  const open = root.querySelector<HTMLButtonElement>('[data-lead-open]')!;
  const form = root.querySelector<HTMLFormElement>('[data-lead-form]')!;
  const msg = root.querySelector<HTMLElement>('[data-lead-msg]')!;
  const send = form.querySelector<HTMLButtonElement>('.lead-send')!;

  const toggle = () => {
    const show = form.hidden;
    form.hidden = !show;
    open.setAttribute('aria-expanded', String(show));
    if (show) form.querySelector<HTMLInputElement>('input[name=name]')?.focus();
  };
  const submit = async (e: Event) => {
    e.preventDefault();
    const f = new FormData(form);
    const v = (k: string) => String(f.get(k) ?? '').trim();
    const name = v('name'), phone = v('phone'), email = v('email');
    msg.dataset.kind = '';
    if (!name || !PHONE.test(phone) || (email && !EMAIL.test(email)) || !form.querySelector<HTMLInputElement>('[name=consent]')!.checked) {
      msg.textContent = form.dataset.invalid ?? '';
      msg.dataset.kind = 'err';
      return;
    }
    send.disabled = true;
    send.textContent = form.dataset.sending ?? '';
    try {
      const res = await fetch(`${CONTACT_ENDPOINT}/lead`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name, phone, email, website: v('website'),
          lang: document.documentElement.lang === 'he' ? 'he' : 'en',
          page: location.pathname,
          consent: true,
          privacy_version: document.documentElement.dataset.privacyV ?? '',
        }),
      });
      if (!res.ok) throw new Error(String(res.status));
      form.reset();
      msg.textContent = form.dataset.ok ?? '';
      msg.dataset.kind = 'ok';
      send.hidden = true;
      const dlg = root.querySelector<HTMLDialogElement>('[data-lead-dialog]');
      if (dlg && typeof dlg.showModal === 'function' && !dlg.open) dlg.showModal();
    } catch {
      msg.textContent = form.dataset.err ?? '';
      msg.dataset.kind = 'err';
      send.disabled = false;
      send.textContent = form.dataset.send ?? '';
    }
  };
  // Every booking button (hero, mid, about, sticky, header) lands here: open the form, scroll to it, focus the name.
  const goto = (e: Event) => {
    e.preventDefault();
    if (form.hidden) toggle();
    const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
    root.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'center' });
    form.querySelector<HTMLInputElement>('input[name=name]')?.focus({ preventScroll: true });
  };
  const ctas = [...document.querySelectorAll<HTMLAnchorElement>('a[data-cta]')];
  ctas.forEach((a) => a.addEventListener('click', goto));
  const dlg = root.querySelector<HTMLDialogElement>('[data-lead-dialog]');
  const closeDlg = () => dlg?.close();
  const onDlgClick = (e: MouseEvent) => { if (e.target === dlg) dlg.close(); }; // backdrop click
  dlg?.querySelector('[data-lead-dialog-close]')?.addEventListener('click', closeDlg);
  dlg?.querySelector('[data-lead-dialog-wa]')?.addEventListener('click', () => setTimeout(closeDlg, 0));
  dlg?.addEventListener('click', onDlgClick);
  if (location.hash === '#lead' && form.hidden) { toggle(); root.scrollIntoView({ block: 'center' }); }
  open.addEventListener('click', toggle);
  form.addEventListener('submit', submit);
  return () => { ctas.forEach((a) => a.removeEventListener('click', goto)); open.removeEventListener('click', toggle); form.removeEventListener('submit', submit); };
});
