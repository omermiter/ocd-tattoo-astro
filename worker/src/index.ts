export interface Env {
  RESEND_API_KEY: string;
  ALLOWED_ORIGIN: string;
  /** Where inquiries are delivered. Set as a secret (`wrangler secret put TO_EMAIL`) to keep it out of the public repo. */
  TO_EMAIL?: string;
  /** Cloudflare rate-limit binding (see wrangler.toml). Optional: the worker still runs without it. */
  RATE_LIMITER?: { limit(opts: { key: string }): Promise<{ success: boolean }> };
  /** Google Apps Script web-app URL that appends rows to the inquiries Sheet (see ../sheets/README.md). Optional: without it /inquiry is a no-op. */
  SHEETS_WEBHOOK_URL?: string;
  /** Shared secret the Apps Script checks (`wrangler secret put SHEETS_SECRET`). */
  SHEETS_SECRET?: string;
}

/** One text cell: no control characters, capped, and never starts like a spreadsheet formula (= + - @). */
const cell = (v: unknown, max = 200): string => {
  const t = typeof v === 'string' ? v.replace(/[\u0000-\u001f\u007f]+/g, ' ').trim().slice(0, max) : '';
  return /^[=+\-@]/.test(t) ? `'${t}` : t;
};
const CTA_POSITIONS = new Set(['hero', 'mid', 'about', 'sticky', 'header', 'other']);

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_RE = /^[+\d][\d\s\-().]{5,29}$/;
const BASE64_RE = /^[A-Za-z0-9+/]+={0,2}$/;
const MAX_BODY_BYTES = 8_000_000; // 3 attachments (~6 MB base64) plus text

// The site resizes reference images to ~1600px JPEGs before sending, so
// these caps are generous; they exist to stop abuse of the relay, not to
// police normal use.
const MAX_ATTACHMENTS = 3;
const MAX_ATTACHMENT_B64 = 2_500_000; // ~1.8 MB decoded each
const MAX_TOTAL_B64 = 6_000_000;

interface Attachment {
  filename: string;
  content: string;
}

function cleanAttachments(raw: unknown): Attachment[] | null {
  if (raw === undefined) return [];
  if (!Array.isArray(raw) || raw.length > MAX_ATTACHMENTS) return null;
  const out: Attachment[] = [];
  let total = 0;
  for (const item of raw) {
    if (typeof item !== 'object' || item === null) return null;
    const { filename, content } = item as { filename?: unknown; content?: unknown };
    // '/9j/' is how every JPEG starts once base64-encoded: the site only ever sends JPEGs it made itself.
    if (typeof content !== 'string' || !content || content.length > MAX_ATTACHMENT_B64 || !BASE64_RE.test(content) || !content.startsWith('/9j/')) {
      return null;
    }
    total += content.length;
    if (total > MAX_TOTAL_B64) return null;
    const safe =
      (typeof filename === 'string' ? filename : 'reference.jpg').replace(/[^\w.-]+/g, '_').slice(0, 60) || 'reference.jpg';
    out.push({ filename: safe.endsWith('.jpg') ? safe : `${safe}.jpg`, content });
  }
  return out;
}

const VERSION_RE = /^\d{4}-\d{2}-\d{2}$/;

/**
 * The record of what a visitor confirmed when booking (18+, Terms and cancellation policy, Privacy Policy, optional
 * WhatsApp marketing). Lives in the booking email, with the time the worker received it, not in the browser.
 * A booking without these is still delivered, but the email says the confirmations are missing.
 */
function consentLines(raw: unknown, isBooking: boolean): string {
  if (!isBooking) return '';
  const c = (typeof raw === 'object' && raw !== null ? raw : {}) as Record<string, unknown>;
  const yes = (v: unknown) => (v === true ? 'yes' : 'NO');
  const ver = (v: unknown) => (typeof v === 'string' && VERSION_RE.test(v) ? v : 'unknown');
  const all = c.age18 === true && c.terms === true && c.privacy === true;
  return [
    `\n\nConsent recorded ${new Date().toISOString()}${all ? '' : ' (INCOMPLETE: do not treat as accepted)'}`,
    `- 18 or older: ${yes(c.age18)}`,
    `- Terms of Use incl. cancellation policy (version ${ver(c.terms_version)}): ${yes(c.terms)}`,
    `- Privacy Policy (version ${ver(c.privacy_version)}): ${yes(c.privacy)}`,
    `- Marketing on WhatsApp (optional): ${yes(c.marketing_whatsapp) === 'yes' ? 'yes' : 'no'}`,
  ].join('\n');
}

function baseHeaders(origin: string): Record<string, string> {
  return {
    'Access-Control-Allow-Origin': origin,
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type',
    'Access-Control-Max-Age': '86400',
    Vary: 'Origin',
    'X-Content-Type-Options': 'nosniff',
    'Cache-Control': 'no-store',
  };
}

const json = (data: unknown, status: number, headers: Record<string, string>) =>
  new Response(JSON.stringify(data), { status, headers: { ...headers, 'Content-Type': 'application/json' } });

export default {
  async fetch(request: Request, env: Env, ctx?: { waitUntil(p: Promise<unknown>): void }): Promise<Response> {
    const headers = baseHeaders(env.ALLOWED_ORIGIN);

    // CORS only stops other websites in a browser; this also stops everything else from using the relay.
    if (request.headers.get('Origin') !== env.ALLOWED_ORIGIN) {
      return new Response('Forbidden', { status: 403, headers: { 'X-Content-Type-Options': 'nosniff', 'Cache-Control': 'no-store' } });
    }

    if (request.method === 'OPTIONS') {
      return new Response(null, { status: 204, headers });
    }

    if (request.method !== 'POST') {
      return new Response('Method not allowed', { status: 405, headers });
    }

    if (!(request.headers.get('Content-Type') ?? '').toLowerCase().startsWith('application/json')) {
      return json({ error: 'Invalid request' }, 415, headers);
    }
    if (Number(request.headers.get('Content-Length') ?? 0) > MAX_BODY_BYTES) {
      return json({ error: 'Too large' }, 413, headers);
    }

    // Per-visitor limit (5 requests a minute). Skipped when the binding is not configured.
    if (env.RATE_LIMITER) {
      const ip = request.headers.get('CF-Connecting-IP') ?? 'unknown';
      const { success } = await env.RATE_LIMITER.limit({ key: ip });
      if (!success) return json({ error: 'Too many requests' }, 429, { ...headers, 'Retry-After': '60' });
    }

    let body: { name?: unknown; email?: unknown; phone?: unknown; message?: unknown; subject?: unknown; attachments?: unknown; website?: unknown; lang?: unknown; consent?: unknown };
    try {
      const text = await request.text();
      if (text.length > MAX_BODY_BYTES) return json({ error: 'Too large' }, 413, headers);
      body = JSON.parse(text);
    } catch {
      return json({ error: 'Invalid JSON' }, 400, headers);
    }
    if (typeof body !== 'object' || body === null || Array.isArray(body)) return json({ error: 'Invalid JSON' }, 400, headers);

    // Homepage lead form: name + phone (+ email). Saved to the Sheet AND emailed; it only succeeds if at least one of the two worked,
    // so a lead is never silently lost (the page then tells the visitor to use WhatsApp instead).
    if (new URL(request.url).pathname === '/lead') {
      const b = body as Record<string, unknown>;
      if (typeof b.website === 'string' && b.website.trim() !== '') return json({ ok: true }, 200, headers);
      const name = cell(b.name, 100);
      const phone = typeof b.phone === 'string' ? b.phone.trim().slice(0, 30) : '';
      const email = typeof b.email === 'string' ? b.email.trim().slice(0, 200) : '';
      if (!name || !PHONE_RE.test(phone) || (email && !EMAIL_RE.test(email)) || b.consent !== true) return json({ error: 'Missing or invalid fields' }, 400, headers);
      const lang = b.lang === 'he' ? 'he' : 'en';
      const page = cell(b.page, 200);
      const ver = typeof b.privacy_version === 'string' && VERSION_RE.test(b.privacy_version) ? b.privacy_version : 'unknown';
      const time = new Date().toISOString();

      let saved = false;
      if (env.SHEETS_WEBHOOK_URL && env.SHEETS_SECRET) {
        try {
          const r = await fetch(env.SHEETS_WEBHOOK_URL, {
            method: 'POST',
            headers: { 'Content-Type': 'text/plain;charset=utf-8' },
            body: JSON.stringify({ kind: 'lead', time, name, phone: cell(phone, 30), email: cell(email, 200), lang, page, privacy_version: ver, secret: env.SHEETS_SECRET }),
          });
          saved = r.ok;
        } catch (e) { console.error('Sheets lead failed', e); }
      }
      let mailed = false;
      if (env.RESEND_API_KEY) {
        try {
          const r = await fetch('https://api.resend.com/emails', {
            method: 'POST',
            headers: { Authorization: `Bearer ${env.RESEND_API_KEY}`, 'Content-Type': 'application/json' },
            body: JSON.stringify({
              from: 'OCD Tattoo Contact <onboarding@resend.dev>',
              to: [env.TO_EMAIL || 'omer3107@gmail.com'],
              ...(email && { reply_to: email }),
              subject: `New homepage lead: ${name}${lang === 'he' ? ' [עברית]' : ''}`,
              text: `Name: ${name}\nPhone / WhatsApp: ${phone}${email ? `\nEmail: ${email}` : ''}\nLanguage: ${lang === 'he' ? 'Hebrew (עברית): reply in Hebrew' : 'English'}\nPage: ${page}\n\nAgreed to be contacted (Privacy Policy version ${ver}), ${time}`,
            }),
          });
          mailed = r.ok;
          if (!r.ok) console.error('Resend lead error', r.status);
        } catch (e) { console.error('Resend lead failed', e); }
      }
      return saved || mailed ? json({ ok: true }, 200, headers) : json({ error: 'Failed to save' }, 502, headers);
    }

    // WhatsApp inquiry log: the site tells us a visitor tapped a WhatsApp button; we append one row to the Google Sheet.
    // No names, phone numbers, IPs or cookies are stored: only what the site itself knows about the click.
    if (new URL(request.url).pathname === '/inquiry') {
      const b = body as Record<string, unknown>;
      if (typeof b.website === 'string' && b.website.trim() !== '') return json({ ok: true }, 200, headers);
      const row = {
        time: new Date().toISOString(),
        cta: CTA_POSITIONS.has(String(b.cta)) ? String(b.cta) : 'other',
        page: cell(b.page, 200),
        lang: b.lang === 'he' ? 'he' : 'en',
        message: cell(b.message, 300), // the text the button prefilled (it says which page / design the click came from)
        campaign: cell(b.campaign, 200), // utm_*, only sent when the visitor accepted analytics
        referrer: cell(b.referrer, 100),
      };
      if (env.SHEETS_WEBHOOK_URL && env.SHEETS_SECRET) {
        const send = fetch(env.SHEETS_WEBHOOK_URL, {
          method: 'POST',
          headers: { 'Content-Type': 'text/plain;charset=utf-8' }, // Apps Script reads the raw body; text/plain avoids a pointless preflight
          body: JSON.stringify({ ...row, secret: env.SHEETS_SECRET }),
        }).then((r) => { if (!r.ok) console.error('Sheets webhook', r.status); }).catch((e) => console.error('Sheets webhook failed', e));
        if (ctx) ctx.waitUntil(send); else await send;
      }
      return json({ ok: true }, 200, headers);
    }

    // Honeypot: a hidden field no person ever fills. Bots do. Answer "ok" so they don't learn they were caught.
    if (typeof body.website === 'string' && body.website.trim() !== '') return json({ ok: true }, 200, headers);

    const name = typeof body.name === 'string' ? body.name.replace(/[\r\n\t]+/g, ' ').trim().slice(0, 200) : '';
    const email = typeof body.email === 'string' ? body.email.trim().slice(0, 200) : '';
    const phone = typeof body.phone === 'string' ? body.phone.trim().slice(0, 30) : '';
    const message = typeof body.message === 'string' ? body.message.trim().slice(0, 5000) : '';
    // Booking requests ("Insert coin") have no email: phone/WhatsApp is the contact. Email stays
    // required for the general contact form, which never sends a `subject`.
    const subject = typeof body.subject === 'string' ? body.subject.replace(/[\r\n]+/g, ' ').trim().slice(0, 120) : '';
    // The language of the page the visitor wrote from, so you know which language to reply in.
    const lang = body.lang === 'he' ? 'he' : 'en';
    const consentNote = consentLines(body.consent, subject !== '');
    const attachments = cleanAttachments(body.attachments);
    const isBooking = subject !== '';

    if (!name || !message || (isBooking ? !phone : !email) || (email && !EMAIL_RE.test(email)) || (phone && !PHONE_RE.test(phone)) || attachments === null) {
      return json({ error: 'Missing or invalid fields' }, 400, headers);
    }

    const resendRes = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${env.RESEND_API_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        // TODO(client): swap for a verified-domain sender once set up in
        // Resend (e.g. "OCD Tattoo <contact@ocdtattoo.com>") — onboarding@
        // resend.dev works immediately with no domain setup but has weaker
        // deliverability.
        from: 'OCD Tattoo Contact <onboarding@resend.dev>',
        to: [env.TO_EMAIL || 'omer3107@gmail.com'],
        ...(email && { reply_to: email }),
        subject: `${subject || `New commission inquiry — ${name}`}${lang === 'he' ? ' [עברית]' : ''}`,
        text: `From: ${name}${email ? ` <${email}>` : ''}${phone ? `\nPhone / WhatsApp: ${phone}` : ''}\nLanguage: ${lang === 'he' ? 'Hebrew (עברית): reply in Hebrew' : 'English'}${
          attachments.length ? `\nReference images attached: ${attachments.length}` : ''
        }\n\n${message}${consentNote}`,
        ...(attachments.length && { attachments }),
      }),
    });

    if (!resendRes.ok) {
      const detail = await resendRes.text();
      console.error('Resend error', resendRes.status, detail);
      return json({ error: 'Failed to send' }, 502, headers);
    }

    return json({ ok: true }, 200, headers);
  },
};
