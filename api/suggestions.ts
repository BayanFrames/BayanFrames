const DEFAULT_SUGGESTIONS_EMAIL = 'bayanframes@gmail.com';
const SUGGESTION_CATEGORIES = new Set(['feature', 'reciter', 'design', 'bug']);
const EMAIL_RE = /^[a-zA-Z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-zA-Z0-9-]+(?:\.[a-zA-Z0-9-]+)+$/;

interface ApiReq {
  method?: string;
  body?: unknown;
  headers?: Record<string, string | string[] | undefined>;
}

interface ApiRes {
  status(code: number): ApiRes;
  setHeader(name: string, value: string): void;
  json(body: unknown): void;
  end(): void;
}

function escapeHtml(raw: string): string {
  return raw
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function cleanControlChars(raw: string, allowNewlines: boolean): string {
  return allowNewlines
    ? raw.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '').trim()
    : raw.replace(/[\u0000-\u001F\u007F]/g, '').trim();
}

function headerValue(req: ApiReq, name: string): string {
  const val = req.headers?.[name] ?? req.headers?.[name.toLowerCase()];
  if (Array.isArray(val)) return val[0] || '';
  return typeof val === 'string' ? val : '';
}

function parseBody(body: unknown): Record<string, unknown> | null {
  if (!body) return null;
  if (typeof body === 'object' && !Array.isArray(body)) {
    return body as Record<string, unknown>;
  }
  if (typeof body === 'string') {
    try {
      const parsed = JSON.parse(body);
      return parsed && typeof parsed === 'object' && !Array.isArray(parsed)
        ? (parsed as Record<string, unknown>)
        : null;
    } catch {
      return null;
    }
  }
  return null;
}

export default async function handler(req: ApiReq, res: ApiRes): Promise<void> {
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('X-Content-Type-Options', 'nosniff');

  if (req.method === 'OPTIONS') {
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization, X-CSRF-Token');
    res.status(204).end();
    return;
  }

  if (req.method === 'GET') {
    res.status(200).json({ suggestions: [], isOwner: false });
    return;
  }

  if (req.method !== 'POST') {
    res.status(405).json({ error: 'Method not allowed.' });
    return;
  }

  const originHeader = headerValue(req, 'origin').trim();
  const hostHeader = (headerValue(req, 'x-forwarded-host') || headerValue(req, 'host'))
    .split(',')[0]
    .trim()
    .toLowerCase();
  if (originHeader && hostHeader) {
    try {
      const parsedOrigin = new URL(originHeader);
      if (parsedOrigin.host.toLowerCase() !== hostHeader) {
        res.status(403).json({ error: 'Cross-origin request blocked.' });
        return;
      }
    } catch {
      res.status(403).json({ error: 'Invalid origin header.' });
      return;
    }
  }

  const data = parseBody(req.body);
  if (!data) {
    res.status(400).json({ error: 'Invalid request payload.' });
    return;
  }

  const honeypot = typeof data.website === 'string' ? data.website.trim() : '';
  if (honeypot.length > 0) {
    res.status(403).json({ error: 'Automated submission rejected.' });
    return;
  }

  const rawCategory =
    typeof data.category === 'string' ? data.category.trim().toLowerCase() : 'feature';
  const category = SUGGESTION_CATEGORIES.has(rawCategory) ? rawCategory : 'feature';
  const rawMessage =
    typeof data.message === 'string' ? cleanControlChars(data.message, true) : '';
  const rawContact =
    typeof data.contact === 'string' ? cleanControlChars(data.contact, false) : '';
  const consentAccepted = data.consentAccepted === true;

  if (!consentAccepted) {
    res.status(400).json({ error: 'Please confirm privacy consent before submitting feedback.' });
    return;
  }
  if (rawMessage.length < 5 || rawMessage.length > 1000) {
    res.status(400).json({ error: 'Please write a suggestion between 5 and 1000 characters.' });
    return;
  }
  if (rawContact.length > 120) {
    res.status(400).json({ error: 'Contact field is too long.' });
    return;
  }

  const recipientEmail =
    String(
      process.env.SUGGESTIONS_TO_EMAIL ||
        process.env.ADMIN_EMAIL ||
        DEFAULT_SUGGESTIONS_EMAIL
    )
      .trim()
      .toLowerCase() || DEFAULT_SUGGESTIONS_EMAIL;

  const deliveredVia: string[] = [];
  const createdAt = new Date().toISOString();
  const id = `sug_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 10)}`;

  const resendKey = process.env.RESEND_API_KEY?.trim();
  if (resendKey && EMAIL_RE.test(recipientEmail)) {
    try {
      const emailFrom = process.env.EMAIL_FROM?.trim() || 'BayanFrames <onboarding@resend.dev>';
      const replyToEmail = rawContact && EMAIL_RE.test(rawContact) ? rawContact : undefined;
      const emailRes = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${resendKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          from: emailFrom,
          to: [recipientEmail],
          subject: `[BayanFrames Suggestion · ${category}]`,
          html: `<p><strong>Category:</strong> ${escapeHtml(category)}</p><p><strong>From:</strong> ${escapeHtml(rawContact || 'Anonymous visitor')}</p><p><strong>Message:</strong></p><blockquote style="border-left:3px solid #D4A853;padding-left:12px;margin:8px 0;">${escapeHtml(rawMessage).replace(/\n/g, '<br/>')}</blockquote><p style="color:#666;font-size:12px;">Submitted at ${createdAt}</p>`,
          text: `Category: ${category}\nFrom: ${rawContact || 'Anonymous visitor'}\n\n${rawMessage}`,
          ...(replyToEmail ? { reply_to: replyToEmail } : {}),
        }),
        signal: AbortSignal.timeout(6000),
      });
      if (emailRes.ok) {
        deliveredVia.push('email');
      }
    } catch {
      // Fall back to client mailto handoff
    }
  }

  const webhookUrlRaw = process.env.SUGGESTIONS_WEBHOOK_URL?.trim();
  if (webhookUrlRaw) {
    try {
      const wh = new URL(webhookUrlRaw);
      if (wh.protocol === 'https:' && !['localhost', '127.0.0.1', '::1'].includes(wh.hostname)) {
        const whRes = await fetch(wh.toString(), {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            content: `**New BayanFrames Suggestion (${category})**\nFrom: ${rawContact || 'Visitor'}\n> ${rawMessage}`,
            text: `New BayanFrames Suggestion (${category}) from ${rawContact || 'Visitor'}: ${rawMessage}`,
            category,
            message: rawMessage,
            contact: rawContact || undefined,
          }),
          signal: AbortSignal.timeout(5000),
        });
        if (whRes.ok) {
          deliveredVia.push('webhook');
        }
      }
    } catch {
      // Non-fatal
    }
  }

  res.status(201).json({
    ok: true,
    id,
    recipientEmail,
    deliveredVia,
    suggestion: {
      id,
      category,
      message: rawMessage,
      contact: rawContact || undefined,
      createdAt,
      deliveredVia,
    },
  });
}
