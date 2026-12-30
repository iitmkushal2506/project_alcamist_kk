export type NotificationChannel = 'email' | 'whatsapp' | 'sms';

export type MerchantAlertType =
  | 'order_paid'
  | 'order_prebooked'
  | 'order_needs_review'
  | 'order_refunded';

export interface EmailMessage {
  from: string;
  to: string[];
  subject: string;
  html: string;
  text: string;
  idempotencyKey?: string;
}

export interface EmailSendResult {
  sent: boolean;
  provider: string;
  messageId?: string;
  skippedReason?: string;
  error?: string;
}

/**
 * Provider-neutral email abstraction so Resend (default) can be swapped
 * for another transactional email API without changing alert callers.
 */
export interface EmailProvider {
  readonly providerName: string;
  send(message: EmailMessage): Promise<EmailSendResult>;
}

export interface MerchantOrderAlertItem {
  name: string;
  variant: string;
  quantity: number;
  lineTotalPaise: number;
}

/**
 * Merchant order alert payload — intentionally excludes full street address.
 */
export interface MerchantOrderAlertPayload {
  alertType: MerchantAlertType;
  orderId: string;
  orderNumber: string;
  customerName: string;
  customerPhone: string;
  totalPaise: number;
  items: MerchantOrderAlertItem[];
  adminOrderUrl: string;
  reason?: string;
  idempotencyKey: string;
}

export interface NotificationResult {
  sent: boolean;
  channel: NotificationChannel;
  provider?: string;
  messageId?: string;
  skippedReason?: string;
  error?: string;
}

/**
 * Extensible notification interface for future customer email, WhatsApp, or SMS.
 * Customers receive NO emails today; only merchant email alerts are active.
 */
export interface NotificationProvider {
  readonly channel: NotificationChannel;
  sendMerchantOrderAlert(payload: MerchantOrderAlertPayload): Promise<NotificationResult>;
}
