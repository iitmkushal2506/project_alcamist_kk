import {
  formatInr,
  type NotificationProvider,
  type NotificationResult,
  type OrderAlertNotificationPayload,
  type OrderPaidNotificationPayload,
} from '@alcamist/shared';

/**
 * Optional Telegram Bot merchant alert adapter.
 * Silently skips if TELEGRAM_BOT_TOKEN or TELEGRAM_CHAT_ID is not configured.
 * Email/SMS providers can implement the same NotificationProvider interface later.
 */
export class TelegramNotificationProvider implements NotificationProvider {
  readonly channel = 'telegram' as const;

  constructor(
    private readonly botToken?: string,
    private readonly chatId?: string,
  ) {}

  private async sendMessage(text: string): Promise<NotificationResult> {
    if (!this.botToken || !this.chatId) {
      return {
        sent: false,
        channel: 'telegram',
        skippedReason: 'telegram_not_configured',
      };
    }

    try {
      const response = await fetch(
        `https://api.telegram.org/bot${this.botToken}/sendMessage`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            chat_id: this.chatId,
            text,
            disable_web_page_preview: true,
          }),
        },
      );

      if (!response.ok) {
        return {
          sent: false,
          channel: 'telegram',
          error: `telegram_http_${response.status}`,
        };
      }

      return { sent: true, channel: 'telegram' };
    } catch (err) {
      return {
        sent: false,
        channel: 'telegram',
        error: err instanceof Error ? err.message : 'telegram_fetch_failed',
      };
    }
  }

  async sendOrderPaidAlert(payload: OrderPaidNotificationPayload): Promise<NotificationResult> {
    const lines = [
      `New Paid Order — Alcamist`,
      `Order: ${payload.orderNumber}`,
      `Total: ${formatInr(payload.totalPaise)} (${payload.itemCount} item${payload.itemCount === 1 ? '' : 's'})`,
      `Customer: ${payload.customerName} (${payload.customerPhone})`,
      `Destination: ${payload.city}, ${payload.state}`,
      `Track: ${payload.trackingUrl}`,
    ];
    return this.sendMessage(lines.join('\n'));
  }

  async sendMerchantAlert(payload: OrderAlertNotificationPayload): Promise<NotificationResult> {
    const lines = [
      payload.title,
      payload.orderNumber ? `Order: ${payload.orderNumber}` : null,
      payload.message,
    ].filter(Boolean);
    return this.sendMessage(lines.join('\n'));
  }
}

export function createNotificationProvider(): NotificationProvider {
  return new TelegramNotificationProvider(
    process.env.TELEGRAM_BOT_TOKEN,
    process.env.TELEGRAM_CHAT_ID,
  );
}
