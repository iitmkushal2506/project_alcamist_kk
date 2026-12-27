import {
  DEFAULT_CONTACT_EMAIL,
  formatInr,
  type EmailProvider,
  type MerchantAlertType,
  type MerchantOrderAlertPayload,
  type NotificationProvider,
  type NotificationResult,
} from '@alcamist/shared';
import { createServiceSupabaseClient } from '@/lib/supabase/server';
import { createEmailProvider } from './email';

function escapeHtml(input: string): string {
  return input
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

function getAlertSubject(payload: MerchantOrderAlertPayload): string {
  switch (payload.alertType) {
    case 'order_paid':
      return `Alumist · Paid Order ${payload.orderNumber} (${formatInr(payload.totalPaise)})`;
    case 'order_needs_review':
      return `Alumist · Action Required: ${payload.orderNumber}`;
    case 'order_refunded':
      return `Alumist · Refunded Order ${payload.orderNumber} (${formatInr(payload.totalPaise)})`;
  }
}

export function buildMerchantAlertEmailContent(payload: MerchantOrderAlertPayload): {
  subject: string;
  text: string;
  html: string;
} {
  const subject = getAlertSubject(payload);
  const heading =
    payload.alertType === 'order_paid'
      ? 'New Paid Order'
      : payload.alertType === 'order_needs_review'
        ? 'Order Needs Review'
        : 'Order Refunded';

  const itemsText = payload.items
    .map(
      (i) =>
        `- ${i.name} (${i.variant}) × ${i.quantity} — ${formatInr(i.lineTotalPaise)}`,
    )
    .join('\n');

  // Note: full street address is intentionally omitted from merchant alert emails.
  const textLines = [
    `${heading} — Alumist`,
    `Order: ${payload.orderNumber}`,
    `Total: ${formatInr(payload.totalPaise)}`,
    `Customer: ${payload.customerName} (${payload.customerPhone})`,
    payload.reason ? `Reason: ${payload.reason}` : null,
    '',
    'Items:',
    itemsText || '- (see order in admin)',
    '',
    `Open in admin: ${payload.adminOrderUrl}`,
  ].filter((line): line is string => line !== null);

  const itemsHtml = payload.items
    .map(
      (i) =>
        `<li>${escapeHtml(i.name)} (${escapeHtml(i.variant)}) &times; ${i.quantity} &mdash; <strong>${escapeHtml(formatInr(i.lineTotalPaise))}</strong></li>`,
    )
    .join('');

  const html = `
    <div style="font-family:system-ui,-apple-system,sans-serif;color:#0B0B0F;line-height:1.5;max-width:560px">
      <h2 style="margin:0 0 12px">${escapeHtml(heading)}</h2>
      <p style="margin:4px 0"><strong>Order:</strong> ${escapeHtml(payload.orderNumber)}</p>
      <p style="margin:4px 0"><strong>Total:</strong> ${escapeHtml(formatInr(payload.totalPaise))}</p>
      <p style="margin:4px 0"><strong>Customer:</strong> ${escapeHtml(payload.customerName)} (${escapeHtml(payload.customerPhone)})</p>
      ${payload.reason ? `<p style="margin:8px 0;padding:8px 12px;background:#FFF4E5;border-radius:8px"><strong>Reason:</strong> ${escapeHtml(payload.reason)}</p>` : ''}
      <h3 style="margin:16px 0 6px;font-size:14px">Items</h3>
      <ul style="margin:0;padding-left:20px">${itemsHtml || '<li>See order in admin</li>'}</ul>
      <p style="margin:18px 0 0">
        <a href="${escapeHtml(payload.adminOrderUrl)}" style="display:inline-block;padding:10px 18px;border-radius:999px;background:#0B0B0F;color:#ffffff;text-decoration:none;font-weight:700">Open Order in Admin</a>
      </p>
      <p style="margin:16px 0 0;font-size:12px;color:#555">Full delivery address is intentionally omitted from email alerts. View it inside the protected admin panel.</p>
    </div>
  `.trim();

  return { subject, text: textLines.join('\n'), html };
}

export class MerchantEmailNotificationProvider implements NotificationProvider {
  readonly channel = 'email' as const;

  constructor(
    private readonly emailProvider: EmailProvider,
    private readonly recipient: string,
    private readonly fromAddress: string,
  ) {}

  async sendMerchantOrderAlert(payload: MerchantOrderAlertPayload): Promise<NotificationResult> {
    if (!this.fromAddress) {
      return {
        sent: false,
        channel: 'email',
        provider: this.emailProvider.providerName,
        skippedReason: 'email_from_not_configured',
      };
    }

    const content = buildMerchantAlertEmailContent(payload);
    const result = await this.emailProvider.send({
      from: this.fromAddress,
      to: [this.recipient],
      subject: content.subject,
      html: content.html,
      text: content.text,
      idempotencyKey: payload.idempotencyKey,
    });

    return {
      sent: result.sent,
      channel: 'email',
      provider: result.provider,
      messageId: result.messageId,
      skippedReason: result.skippedReason,
      error: result.error,
    };
  }
}

export function getMerchantAlertRecipient(): string {
  return process.env.MERCHANT_ALERT_EMAIL?.trim() || DEFAULT_CONTACT_EMAIL;
}

export function getAdminOrderUrl(orderNumber: string): string {
  const adminBase = (process.env.ADMIN_APP_URL ?? process.env.NEXT_PUBLIC_ADMIN_URL ?? '').replace(/\/$/, '');
  if (!adminBase) return `/orders?order=${encodeURIComponent(orderNumber)}`;
  return `${adminBase}/orders?order=${encodeURIComponent(orderNumber)}`;
}

/**
 * Send-once merchant email alert backed by `notification_logs.idempotency_key`.
 * Never throws and never affects payment, stock, or order capture.
 */
export async function sendMerchantOrderAlertOnce(
  supabase: ReturnType<typeof createServiceSupabaseClient>,
  params: {
    orderId: string;
    orderNumber: string;
    alertType: MerchantAlertType;
    reason?: string;
    idempotencySuffix?: string;
  },
  overrideProvider?: EmailProvider,
): Promise<NotificationResult> {
  const recipient = getMerchantAlertRecipient();
  const fromAddress = process.env.EMAIL_FROM?.trim() ?? '';
  const emailProvider = overrideProvider ?? createEmailProvider();
  const idempotencyKey = params.idempotencySuffix
    ? `${params.alertType}:${params.orderId}:${params.idempotencySuffix}`
    : `${params.alertType}:${params.orderId}`;

  try {
    // 1. Reserve unique send-once slot before sending
    const { data: existing } = await supabase
      .from('notification_logs')
      .select('id, status')
      .eq('idempotency_key', idempotencyKey)
      .maybeSingle();

    if (existing && (existing.status === 'sent' || existing.status === 'pending')) {
      return {
        sent: false,
        channel: 'email',
        provider: emailProvider.providerName,
        skippedReason: existing.status === 'sent' ? 'already_sent' : 'in_flight',
      };
    }

    let logId: string | null = existing?.id ?? null;

    if (!logId) {
      const { data: inserted, error: insertErr } = await supabase
        .from('notification_logs')
        .insert({
          order_id: params.orderId,
          order_number: params.orderNumber,
          alert_type: params.alertType,
          channel: 'email',
          recipient,
          provider: emailProvider.providerName,
          idempotency_key: idempotencyKey,
          status: 'pending',
        })
        .select('id')
        .single();

      if (insertErr) {
        // Unique constraint violation means a concurrent request already claimed this alert
        return {
          sent: false,
          channel: 'email',
          provider: emailProvider.providerName,
          skippedReason: 'duplicate_claimed',
        };
      }
      logId = inserted.id;
    } else {
      await supabase
        .from('notification_logs')
        .update({ status: 'pending', error_message: null })
        .eq('id', logId);
    }

    // 2. Load minimal order fields (NO full street address!)
    const { data: orderRow } = await supabase
      .from('orders')
      .select(
        'customer_name, customer_phone, total_paise, needs_review_reason, order_items(product_name_snapshot, variant_title_snapshot, quantity, line_total_paise)',
      )
      .eq('id', params.orderId)
      .maybeSingle();

    if (!orderRow) {
      await supabase
        .from('notification_logs')
        .update({ status: 'failed', error_message: 'order_not_found' })
        .eq('id', logId);
      return {
        sent: false,
        channel: 'email',
        provider: emailProvider.providerName,
        error: 'order_not_found',
      };
    }

    const rawItems = (orderRow.order_items ?? []) as Array<{
      product_name_snapshot: string;
      variant_title_snapshot: string;
      quantity: number;
      line_total_paise: number;
    }>;

    const payload: MerchantOrderAlertPayload = {
      alertType: params.alertType,
      orderId: params.orderId,
      orderNumber: params.orderNumber,
      customerName: orderRow.customer_name,
      customerPhone: orderRow.customer_phone,
      totalPaise: Number(orderRow.total_paise),
      items: rawItems.map((i) => ({
        name: i.product_name_snapshot,
        variant: i.variant_title_snapshot,
        quantity: i.quantity,
        lineTotalPaise: Number(i.line_total_paise),
      })),
      adminOrderUrl: getAdminOrderUrl(params.orderNumber),
      reason: params.reason ?? orderRow.needs_review_reason ?? undefined,
      idempotencyKey,
    };

    const notifier = new MerchantEmailNotificationProvider(emailProvider, recipient, fromAddress);
    const sendResult = await notifier.sendMerchantOrderAlert(payload);

    await supabase
      .from('notification_logs')
      .update({
        status: sendResult.sent
          ? 'sent'
          : sendResult.skippedReason
            ? 'skipped'
            : 'failed',
        error_message: sendResult.error ?? sendResult.skippedReason ?? null,
        provider_message_id: sendResult.messageId ?? null,
      })
      .eq('id', logId);

    return sendResult;
  } catch (err) {
    console.error('[merchant-alerts] Alert failed (ignored):', err);
    return {
      sent: false,
      channel: 'email',
      provider: emailProvider.providerName,
      error: err instanceof Error ? err.message : 'alert_unexpected_error',
    };
  }
}

/**
 * Send-once merchant test alert triggered by the protected admin panel.
 * Uses `notification_logs.idempotency_key` = `test_alert:<requestId>` so duplicate
 * retries of the same request never send twice, and logs every outcome.
 */
export async function sendMerchantTestAlert(
  supabase: ReturnType<typeof createServiceSupabaseClient>,
  params: {
    requestId: string;
    requestedBy?: string;
  },
  overrideProvider?: EmailProvider,
): Promise<NotificationResult> {
  const recipient = getMerchantAlertRecipient();
  const fromAddress = process.env.EMAIL_FROM?.trim() ?? '';
  const emailProvider = overrideProvider ?? createEmailProvider();
  const idempotencyKey = `test_alert:${params.requestId}`;

  try {
    const { data: existing } = await supabase
      .from('notification_logs')
      .select('id, status')
      .eq('idempotency_key', idempotencyKey)
      .maybeSingle();

    if (existing && (existing.status === 'sent' || existing.status === 'pending')) {
      return {
        sent: false,
        channel: 'email',
        provider: emailProvider.providerName,
        skippedReason: existing.status === 'sent' ? 'already_sent' : 'in_flight',
      };
    }

    let logId: string | null = existing?.id ?? null;

    if (!logId) {
      const { data: inserted, error: insertErr } = await supabase
        .from('notification_logs')
        .insert({
          order_id: null,
          order_number: null,
          alert_type: 'test_alert',
          channel: 'email',
          recipient,
          provider: emailProvider.providerName,
          idempotency_key: idempotencyKey,
          status: 'pending',
        })
        .select('id')
        .single();

      if (insertErr) {
        return {
          sent: false,
          channel: 'email',
          provider: emailProvider.providerName,
          skippedReason: 'duplicate_claimed',
        };
      }
      logId = inserted.id;
    } else {
      await supabase
        .from('notification_logs')
        .update({ status: 'pending', error_message: null })
        .eq('id', logId);
    }

    if (!fromAddress) {
      await supabase
        .from('notification_logs')
        .update({ status: 'skipped', error_message: 'email_from_not_configured' })
        .eq('id', logId);
      return {
        sent: false,
        channel: 'email',
        provider: emailProvider.providerName,
        skippedReason: 'email_from_not_configured',
      };
    }

    const timestamp = new Date().toLocaleString('en-IN', {
      timeZone: 'Asia/Kolkata',
      dateStyle: 'medium',
      timeStyle: 'medium',
    });
    const requesterLine = params.requestedBy ? `Requested by: ${params.requestedBy}` : 'Requested by: Admin';
    const text = [
      'Test Merchant Alert — Alumist',
      'Your merchant alert email pipeline is connected and working.',
      requesterLine,
      `Time (IST): ${timestamp}`,
      '',
      'No real order was created or modified.',
    ].join('\n');

    const html = `
      <div style="font-family:system-ui,-apple-system,sans-serif;color:#0B0B0F;line-height:1.5;max-width:560px">
        <h2 style="margin:0 0 12px">Test Merchant Alert</h2>
        <p style="margin:4px 0">Your Alumist merchant alert email pipeline is connected and working.</p>
        <p style="margin:8px 0 4px"><strong>${escapeHtml(requesterLine)}</strong></p>
        <p style="margin:4px 0"><strong>Time (IST):</strong> ${escapeHtml(timestamp)}</p>
        <p style="margin:14px 0 0;font-size:12px;color:#555">No real order was created or modified.</p>
      </div>
    `.trim();

    const sendResult = await emailProvider.send({
      from: fromAddress,
      to: [recipient],
      subject: 'Alumist · Test Merchant Alert',
      html,
      text,
      idempotencyKey,
    });

    await supabase
      .from('notification_logs')
      .update({
        status: sendResult.sent
          ? 'sent'
          : sendResult.skippedReason
            ? 'skipped'
            : 'failed',
        error_message: sendResult.error ?? sendResult.skippedReason ?? null,
        provider_message_id: sendResult.messageId ?? null,
      })
      .eq('id', logId);

    return {
      sent: sendResult.sent,
      channel: 'email',
      provider: sendResult.provider,
      messageId: sendResult.messageId,
      skippedReason: sendResult.skippedReason,
      error: sendResult.error,
    };
  } catch (err) {
    console.error('[merchant-alerts] Test alert failed:', err);
    return {
      sent: false,
      channel: 'email',
      provider: emailProvider.providerName,
      error: err instanceof Error ? err.message : 'alert_unexpected_error',
    };
  }
}
