import type { Context } from '@netlify/functions';

// Notification sink for client dashboard support/contact requests.
// Sends via Resend's REST API (no SDK dependency) to Eric's inbox.
// Optionally also POSTs to SUPPORT_WEBHOOK_URL if set, for future client-dashboard
// ingestion (e.g., a PWS admin dashboard that aggregates requests across clients).

const RESEND_API_KEY = process.env.RESEND_API_KEY;
const TO_EMAIL = process.env.SUPPORT_TO_EMAIL || 'eric@ericphifer.tech';
const FROM_EMAIL = process.env.SUPPORT_FROM_EMAIL || 'Powder Ridge Dashboard <dashboard@powderridgegrandmesa.com>';
const WEBHOOK_URL = process.env.SUPPORT_WEBHOOK_URL;

const CATEGORY_LABELS: Record<string, string> = {
  bug: 'Bug Report',
  update: 'Update Request',
  question: 'Question',
  other: 'Other',
};

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' },
  });

function escapeHtml(str: unknown): string {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

interface SupportPayload {
  name?: string;
  email?: string;
  subject?: string;
  category?: string;
  message?: string;
  clientName?: string;
  clientDomain?: string;
  timestamp?: string;
}

export default async (req: Request, _ctx: Context) => {
  if (req.method !== 'POST') return json({ error: 'Method not allowed' }, 405);
  if (!RESEND_API_KEY) return json({ error: 'RESEND_API_KEY not configured on server' }, 500);

  let payload: SupportPayload;
  try {
    payload = (await req.json()) as SupportPayload;
  } catch {
    return json({ error: 'Invalid JSON body' }, 400);
  }

  const { name, email, subject, category, message, clientName, clientDomain } = payload;
  if (!subject?.trim() || !message?.trim()) {
    return json({ error: 'Subject and message are required' }, 400);
  }

  const categoryLabel = CATEGORY_LABELS[category || ''] || category || 'Other';
  const whenISO = payload.timestamp || new Date().toISOString();
  const emailSubject = `[${clientName || 'Dashboard'}] [${categoryLabel}] ${subject}`;

  const html = `
    <div style="font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Helvetica,Arial,sans-serif; max-width:640px; margin:0 auto;">
      <h2 style="color:#016b37; margin:0 0 24px;">Support Request</h2>
      <table style="width:100%; border-collapse:collapse; font-size:14px;">
        <tr><td style="padding:8px 12px; font-weight:600; color:#4b5563; vertical-align:top; width:130px;">Client</td>
            <td style="padding:8px 12px; color:#1f2937;">${escapeHtml(clientName)} (${escapeHtml(clientDomain)})</td></tr>
        <tr><td style="padding:8px 12px; font-weight:600; color:#4b5563; vertical-align:top;">Category</td>
            <td style="padding:8px 12px; color:#1f2937;">${escapeHtml(categoryLabel)}</td></tr>
        <tr><td style="padding:8px 12px; font-weight:600; color:#4b5563; vertical-align:top;">Name</td>
            <td style="padding:8px 12px; color:#1f2937;">${escapeHtml(name)}</td></tr>
        <tr><td style="padding:8px 12px; font-weight:600; color:#4b5563; vertical-align:top;">Email</td>
            <td style="padding:8px 12px; color:#1f2937;"><a href="mailto:${escapeHtml(email)}" style="color:#016b37;">${escapeHtml(email)}</a></td></tr>
        <tr><td style="padding:8px 12px; font-weight:600; color:#4b5563; vertical-align:top;">Subject</td>
            <td style="padding:8px 12px; color:#1f2937;">${escapeHtml(subject)}</td></tr>
        <tr><td style="padding:8px 12px; font-weight:600; color:#4b5563; vertical-align:top;">Message</td>
            <td style="padding:8px 12px; color:#1f2937; white-space:pre-wrap;">${escapeHtml(message)}</td></tr>
        <tr><td style="padding:8px 12px; font-weight:600; color:#4b5563; vertical-align:top;">Submitted</td>
            <td style="padding:8px 12px; color:#6b7280; font-size:12px;">${escapeHtml(whenISO)}</td></tr>
      </table>
    </div>
  `;

  try {
    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${RESEND_API_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from: FROM_EMAIL,
        to: [TO_EMAIL],
        reply_to: email || undefined,
        subject: emailSubject,
        html,
      }),
    });
    if (!res.ok) {
      const errText = await res.text().catch(() => '');
      console.error('[receive-support-request] Resend failed:', res.status, errText);
      return json({ error: `Email send failed: ${res.status}` }, 502);
    }
  } catch (err) {
    console.error('[receive-support-request] Unhandled error:', err);
    return json({ error: err instanceof Error ? err.message : 'send failed' }, 500);
  }

  // Fire-and-forget webhook for future client-dashboard ingestion
  if (WEBHOOK_URL) {
    fetch(WEBHOOK_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    }).catch((e) => console.warn('[receive-support-request] webhook forward failed:', e));
  }

  return json({ success: true });
};
