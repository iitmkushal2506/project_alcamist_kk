'use client';

import { resendOrderAlertAction, sendTestAlertAction } from '@/app/actions';
import { AlertActionButton } from './AlertActionButton';

export function SendTestAlertButton() {
  return (
    <AlertActionButton
      label="Send test alert"
      confirmTitle="Send Test Merchant Alert"
      confirmDescription="This calls the storefront server route to send a test email to MERCHANT_ALERT_EMAIL and logs the result in notification_logs. No real order is created."
      confirmButtonLabel="Confirm & Send Test"
      variant="primary"
      onConfirm={() => sendTestAlertAction()}
    />
  );
}

export function ResendOrderAlertButton({
  orderId,
  orderNumber,
  alertType,
  variant = 'secondary',
}: {
  orderId: string;
  orderNumber: string;
  alertType?: 'order_paid' | 'order_needs_review' | 'order_refunded';
  variant?: 'primary' | 'secondary' | 'compact';
}) {
  return (
    <AlertActionButton
      label="Resend alert"
      confirmTitle={`Resend Alert (${orderNumber})`}
      confirmDescription="This sends a fresh merchant alert email via the storefront server route (without the full street address) and logs the outcome in notification_logs."
      confirmButtonLabel="Confirm & Resend"
      variant={variant}
      onConfirm={() => resendOrderAlertAction(orderId, alertType)}
    />
  );
}
