import type { FulfillmentStatus, PaymentStatus } from './types/database';

export type MappedCourierStatus = 'shipped' | 'in_transit' | 'out_for_delivery' | 'delivered' | 'rto';

export const MANUAL_FULFILLMENT_STATUSES = [
  'confirmed',
  'packed',
  'out_for_delivery',
  'delivered',
  'cancelled',
  'returned',
] as const;

export type ManualFulfillmentStatus = (typeof MANUAL_FULFILLMENT_STATUSES)[number];

const FULFILLMENT_RANK: Record<FulfillmentStatus, number> = {
  unfulfilled: 10,
  confirmed: 15,
  packed: 20,
  shipped: 30,
  in_transit: 40,
  out_for_delivery: 50,
  rto: 90,
  cancelled: 95,
  delivered: 100,
  returned: 110,
};

export function getFulfillmentRank(status: FulfillmentStatus): number {
  return FULFILLMENT_RANK[status] ?? 0;
}

/**
 * Enforces monotonic fulfillment transitions:
 * - Only a 'delivered' order may become 'returned'.
 * - A 'delivered' order NEVER moves backwards (or to any status other than 'returned').
 * - 'cancelled' and 'returned' are terminal and cannot move to another status.
 */
export function canAdvanceFulfillmentStatus(
  current: FulfillmentStatus,
  next: FulfillmentStatus,
): boolean {
  if (current === 'returned' || current === 'cancelled') return false;
  if (next === 'returned') return current === 'delivered';
  if (current === 'delivered') return false;
  return getFulfillmentRank(next) > getFulfillmentRank(current);
}

/**
 * Maps courier scan strings (e.g. Shiprocket webhook current_status / activity)
 * to Alumist's canonical fulfillment statuses.
 */
export function mapCourierCheckpointToStatus(rawStatus: string): MappedCourierStatus | null {
  const normalized = rawStatus.trim().toUpperCase().replace(/[_-]+/g, ' ');

  if (normalized === 'DELIVERED' || normalized.includes('DELIVERED')) {
    return 'delivered';
  }
  if (normalized === 'OUT FOR DELIVERY' || normalized.includes('OUT FOR DELIVERY')) {
    return 'out_for_delivery';
  }
  if (
    normalized === 'RTO' ||
    normalized.startsWith('RTO ') ||
    normalized.includes('RETURN TO ORIGIN') ||
    normalized.includes('RTO INITIATED') ||
    normalized.includes('RTO DELIVERED')
  ) {
    return 'rto';
  }
  if (
    normalized === 'PICKED UP' ||
    normalized === 'SHIPPED' ||
    normalized.includes('PICKED UP') ||
    normalized.includes('PICKUP COMPLETE')
  ) {
    return 'shipped';
  }
  if (
    normalized === 'IN TRANSIT' ||
    normalized.includes('IN TRANSIT') ||
    normalized.includes('REACHED AT') ||
    normalized.includes('DISPATCHED')
  ) {
    return 'in_transit';
  }

  return null;
}

export const PAYMENT_STATUS_LABELS: Record<PaymentStatus, string> = {
  pending: 'Awaiting Payment',
  paid: 'Paid',
  not_required: 'Pre-booking, payment not taken',
  failed: 'Payment Failed',
  abandoned: 'Abandoned',
  needs_review: 'Under Review',
  refund_pending: 'Refund Pending',
  refunded: 'Refunded',
};

export const FULFILLMENT_STATUS_LABELS: Record<FulfillmentStatus, string> = {
  unfulfilled: 'Preparing Order',
  confirmed: 'Confirmed',
  packed: 'Packed',
  shipped: 'Picked Up',
  in_transit: 'In Transit',
  out_for_delivery: 'Out for Delivery',
  delivered: 'Delivered',
  rto: 'Return to Origin',
  returned: 'Returned',
  cancelled: 'Cancelled',
};

export const MANUAL_STATUS_BUTTON_LABELS: Record<ManualFulfillmentStatus, string> = {
  confirmed: 'Confirmed',
  packed: 'Packed',
  out_for_delivery: 'Out for delivery',
  delivered: 'Delivered',
  cancelled: 'Cancelled',
  returned: 'Returned',
};

/**
 * Builds a prefilled WhatsApp link for admin to send a manual status update.
 * Nothing is sent automatically.
 */
export function buildWhatsAppOrderUpdateUrl(params: {
  phone: string;
  orderNumber: string;
  status: FulfillmentStatus;
  trackingUrl: string;
}): string {
  const digits = params.phone.replace(/\D/g, '');
  const intlPhone = digits.length === 10 ? `91${digits}` : digits;
  const statusLabel = FULFILLMENT_STATUS_LABELS[params.status] ?? params.status;
  const message = [
    `Hi! Here is an update on your Alumist order ${params.orderNumber}.`,
    `Status: ${statusLabel}`,
    `Track your order: ${params.trackingUrl}`,
  ].join('\n');
  return `https://wa.me/${intlPhone}?text=${encodeURIComponent(message)}`;
}

/**
 * Builds a WhatsApp share link for customers on the order success page.
 */
export function buildOrderShareWhatsAppUrl(params: {
  orderNumber: string;
  trackingUrl: string;
}): string {
  const message = [
    `My Alumist order number: ${params.orderNumber}`,
    `Track status: ${params.trackingUrl}`,
  ].join('\n');
  return `https://wa.me/?text=${encodeURIComponent(message)}`;
}
