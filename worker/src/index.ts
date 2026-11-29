export interface Env {
  RESEND_API_KEY: string;
  ALLOWED_ORIGIN: string;
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_RE = /^[+\d][\d\s\-().]{5,29}$/;
const BASE64_RE = /^[A-Za-z0-9+/]+={0,2}$/;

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
    if (typeof content !== 'string' || !content || content.length > MAX_ATTACHMENT_B64 || !BASE64_RE.test(content)) {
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

function cors(origin: string): HeadersInit {
  return {
    'Access-Control-Allow-Origin': origin,
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type',
  };
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const headers = cors(env.ALLOWED_ORIGIN);

    if (request.method === 'OPTIONS') {
      return new Response(null, { headers });
    }

    if (request.method !== 'POST') {
      return new Response('Method not allowed', { status: 405, headers });
    }

    let body: { name?: unknown; email?: unknown; phone?: unknown; message?: unknown; subject?: unknown; attachments?: unknown };
    try {
      body = await request.json();
    } catch {
      return new Response(JSON.stringify({ error: 'Invalid JSON' }), {
        status: 400,
        headers: { ...headers, 'Content-Type': 'application/json' },
      });
    }

    const name = typeof body.name === 'string' ? body.name.trim().slice(0, 200) : '';
    const email = typeof body.email === 'string' ? body.email.trim().slice(0, 200) : '';
    const phone = typeof body.phone === 'string' ? body.phone.trim().slice(0, 30) : '';
    const message = typeof body.message === 'string' ? body.message.trim().slice(0, 5000) : '';
    // Booking requests ("Insert coin") have no email: phone/WhatsApp is the contact. Email stays
    // required for the general contact form, which never sends a `subject`.
    const subject = typeof body.subject === 'string' ? body.subject.replace(/[\r\n]+/g, ' ').trim().slice(0, 120) : '';
    const attachments = cleanAttachments(body.attachments);
    const isBooking = subject !== '';

    if (!name || !message || (isBooking ? !phone : !email) || (email && !EMAIL_RE.test(email)) || (phone && !PHONE_RE.test(phone)) || attachments === null) {
      return new Response(JSON.stringify({ error: 'Missing or invalid fields' }), {
        status: 400,
        headers: { ...headers, 'Content-Type': 'application/json' },
      });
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
        to: ['omer3107@gmail.com'],
        ...(email && { reply_to: email }),
        subject: subject || `New commission inquiry — ${name}`,
        text: `From: ${name}${email ? ` <${email}>` : ''}${phone ? `\nPhone / WhatsApp: ${phone}` : ''}${
          attachments.length ? `\nReference images attached: ${attachments.length}` : ''
        }\n\n${message}`,
        ...(attachments.length && { attachments }),
      }),
    });

    if (!resendRes.ok) {
      const detail = await resendRes.text();
      console.error('Resend error', resendRes.status, detail);
      return new Response(JSON.stringify({ error: 'Failed to send' }), {
        status: 502,
        headers: { ...headers, 'Content-Type': 'application/json' },
      });
    }

    return new Response(JSON.stringify({ ok: true }), {
      status: 200,
      headers: { ...headers, 'Content-Type': 'application/json' },
    });
  },
};
