export type NotificationChannel = 'telegram' | 'email' | 'sms';

export interface OrderPaidNotificationPayload {
  orderNumber: string;
  customerName: string;
  customerPhone: string;
  totalPaise: number;
  itemCount: number;
  city: string;
  state: string;
  trackingUrl: string;
}

export interface OrderAlertNotificationPayload {
  title: string;
  message: string;
  orderNumber?: string;
}

export interface NotificationResult {
  sent: boolean;
  channel: NotificationChannel;
  skippedReason?: string;
  error?: string;
}

/**
 * Notification abstraction. Email/SMS are intentionally disabled for now;
 * optional Telegram merchant alerts plug in here without blocking order capture.
 */
export interface NotificationProvider {
  readonly channel: NotificationChannel;
  sendOrderPaidAlert(payload: OrderPaidNotificationPayload): Promise<NotificationResult>;
  sendMerchantAlert(payload: OrderAlertNotificationPayload): Promise<NotificationResult>;
}
