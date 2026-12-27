import type { EmailMessage, EmailProvider, EmailSendResult } from '@alcamist/shared';

/**
 * Resend REST API email provider (official docs: https://resend.com/docs/api-reference/emails/send-email).
 * Endpoint: POST https://api.resend.com/emails
 * Headers: Authorization: Bearer <RESEND_API_KEY>, Content-Type: application/json,
 *          User-Agent (required on direct HTTP calls), Idempotency-Key (optional, 24h dedup).
 */
export class ResendEmailProvider implements EmailProvider {
  readonly providerName = 'resend';

  constructor(private readonly apiKey?: string) {}

  async send(message: EmailMessage): Promise<EmailSendResult> {
    if (!this.apiKey) {
      return {
        sent: false,
        provider: this.providerName,
        skippedReason: 'resend_api_key_not_configured',
      };
    }
    if (!message.from) {
      return {
        sent: false,
        provider: this.providerName,
        skippedReason: 'email_from_not_configured',
      };
    }

    const headers: Record<string, string> = {
      Authorization: `Bearer ${this.apiKey}`,
      'Content-Type': 'application/json',
      'User-Agent': 'alumist-storefront/1.0',
    };
    if (message.idempotencyKey) {
      headers['Idempotency-Key'] = message.idempotencyKey.slice(0, 256);
    }

    try {
      const response = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers,
        body: JSON.stringify({
          from: message.from,
          to: message.to,
          subject: message.subject,
          html: message.html,
          text: message.text,
        }),
      });

      if (!response.ok) {
        const bodyText = await response.text().catch(() => '');
        return {
          sent: false,
          provider: this.providerName,
          error: `resend_http_${response.status}${bodyText ? `: ${bodyText.slice(0, 240)}` : ''}`,
        };
      }

      const data = (await response.json()) as { id?: string };
      return {
        sent: true,
        provider: this.providerName,
        messageId: data.id,
      };
    } catch (err) {
      return {
        sent: false,
        provider: this.providerName,
        error: err instanceof Error ? err.message : 'resend_fetch_failed',
      };
    }
  }
}
