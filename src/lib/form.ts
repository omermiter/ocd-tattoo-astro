import { CONTACT_ENDPOINT, whatsappLink } from './contact';

export const PHONE_RE = /^[+\d][\d\s\-().]{5,29}$/;
export const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
export const IG_RE = /^@?[A-Za-z0-9._]{1,30}$/;

export type Rule = (value: string) => string | null;
export const required = (msg: string): Rule => (v) => (v.trim() ? null : msg);
export const pattern = (re: RegExp, msg: string): Rule => (v) => (!v.trim() || re.test(v.trim()) ? null : msg);

/** Posts to the Cloudflare Worker (→ Resend). Resolves false on ANY failure so the caller can fall back to WhatsApp. */
export async function sendToWorker(payload: Record<string, unknown>, timeoutMs = 10000): Promise<boolean> {
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    // Honeypot: a hidden field that people never see or fill; bots do, and the worker quietly drops those.
    const website = [...document.querySelectorAll<HTMLInputElement>('input[name="website"]')].map((i) => i.value).find(Boolean) ?? '';
    const res = await fetch(CONTACT_ENDPOINT, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(website ? { ...payload, website } : payload),
      signal: ctrl.signal,
    });
    return res.ok;
  } catch {
    return false;
  } finally {
    clearTimeout(t);
  }
}

/** Wire up inline validation on a form. Returns validate(): true when valid (and focuses the first invalid field). */
export function attachValidation(form: HTMLFormElement, rules: Record<string, Rule[]>) {
  const check = (name: string): boolean => {
    const el = form.elements.namedItem(name) as HTMLInputElement | HTMLTextAreaElement | null;
    if (!el) return true;
    let msg: string | null = null;
    for (const r of rules[name]) { msg = r(el.value); if (msg) break; }
    const err = form.querySelector<HTMLElement>(`[data-err="${name}"]`);
    if (err) err.textContent = msg ?? '';
    el.toggleAttribute('aria-invalid', !!msg);
    if (msg) el.setAttribute('aria-invalid', 'true'); else el.removeAttribute('aria-invalid');
    return !msg;
  };
  for (const name of Object.keys(rules)) {
    const el = form.elements.namedItem(name) as HTMLElement | null;
    el?.addEventListener('blur', () => { if ((el as HTMLInputElement).value) check(name); });
    el?.addEventListener('input', () => { if (el.getAttribute('aria-invalid')) check(name); });
  }
  return () => {
    let first: HTMLElement | null = null;
    for (const name of Object.keys(rules)) {
      if (!check(name) && !first) first = form.elements.namedItem(name) as HTMLElement;
    }
    first?.focus();
    return !first;
  };
}

export { whatsappLink };
