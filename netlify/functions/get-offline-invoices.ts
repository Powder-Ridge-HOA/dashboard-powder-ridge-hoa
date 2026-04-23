import { createClient } from '@libsql/client';

/**
 * Returns non-Stripe (offline) invoices for a given client from the shared
 * Turso database. Shape mirrors the Stripe billing summary so the dashboard
 * can merge both sources into one view. Amounts are preserved in cents;
 * dates are converted from ISO date strings to unix seconds so the UI's
 * existing formatDate() helper works without branching.
 */

interface OfflineInvoice {
  id: string;
  source: 'offline';
  number: string | null;
  amount: number;
  originalAmount: number;
  discountAmount: number;
  currency: 'usd';
  description: string | null;
  status: string;
  created: number;
  dueDate: number | null;
  sentDate: number | null;
  paidAt: number | null;
  paymentMethod: string | null;
  paymentNotes: string | null;
  invoicePdf: string | null;
  hostedInvoiceUrl: string | null;
}

/** Convert "YYYY-MM-DD" or "YYYY-MM-DD HH:MM:SS" to unix seconds. */
function toUnixSeconds(value: unknown): number | null {
  if (!value || typeof value !== 'string') return null;
  // Turso returns local-naive timestamps; treat as UTC to avoid tz drift in display
  const iso = value.includes('T') ? value : value.replace(' ', 'T') + 'Z';
  const t = Date.parse(iso);
  return Number.isNaN(t) ? null : Math.floor(t / 1000);
}

function toNumber(v: unknown): number {
  if (typeof v === 'number') return v;
  if (typeof v === 'bigint') return Number(v);
  if (typeof v === 'string') {
    const n = Number(v);
    return Number.isNaN(n) ? 0 : n;
  }
  return 0;
}

function toString(v: unknown): string | null {
  if (v === null || v === undefined) return null;
  return String(v);
}

export async function handler(event: {
  queryStringParameters: Record<string, string> | null;
  headers: Record<string, string>;
}) {
  const authHeader = event.headers['authorization'] || event.headers['Authorization'];
  if (!authHeader) {
    return { statusCode: 401, body: JSON.stringify({ error: 'Unauthorized' }) };
  }

  const clientId = event.queryStringParameters?.clientId;
  if (!clientId) {
    return { statusCode: 400, body: JSON.stringify({ error: 'Missing clientId' }) };
  }

  const dbUrl = process.env.TURSO_DATABASE_URL;
  const authToken = process.env.TURSO_AUTH_TOKEN;
  if (!dbUrl || !authToken) {
    return {
      statusCode: 500,
      body: JSON.stringify({ error: 'Turso database not configured on the server' }),
    };
  }

  try {
    const db = createClient({ url: dbUrl, authToken });
    const result = await db.execute({
      sql: `SELECT id, stripe_invoice_id, invoice_number, amount, original_amount,
                   discount_amount, status, product_description, due_date,
                   sent_date, paid_date, payment_method, payment_notes, pdf_url,
                   created_at
            FROM offline_invoices
            WHERE client_id = ?
            ORDER BY COALESCE(paid_date, sent_date, created_at) DESC`,
      args: [clientId],
    });

    const invoices: OfflineInvoice[] = result.rows.map((row) => {
      const pdfUrl = toString(row.pdf_url);
      return {
        id: String(row.id),
        source: 'offline',
        number: toString(row.invoice_number),
        amount: toNumber(row.amount),
        originalAmount: toNumber(row.original_amount),
        discountAmount: toNumber(row.discount_amount),
        currency: 'usd',
        description: toString(row.product_description),
        status: toString(row.status) || 'sent',
        created: toUnixSeconds(row.created_at) || 0,
        dueDate: toUnixSeconds(row.due_date),
        sentDate: toUnixSeconds(row.sent_date),
        paidAt: toUnixSeconds(row.paid_date),
        paymentMethod: toString(row.payment_method),
        paymentNotes: toString(row.payment_notes),
        invoicePdf: pdfUrl,
        hostedInvoiceUrl: pdfUrl, // fallback so the UI's "Pay Now" link still renders if a PDF is attached
      };
    });

    const normalizedStatus = (s: string) => s.toLowerCase();
    const outstanding = invoices.filter(
      (i) => !['paid', 'void', 'canceled', 'cancelled'].includes(normalizedStatus(i.status)),
    );
    const paid = invoices.filter((i) => normalizedStatus(i.status) === 'paid');

    return {
      statusCode: 200,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        success: true,
        outstanding,
        paid,
      }),
    };
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Unknown error';
    console.error('[get-offline-invoices]', message);
    return { statusCode: 500, body: JSON.stringify({ error: message }) };
  }
}
