import type { FulfillmentStatus, PaymentStatus } from './types/database';

export type MappedCourierStatus = 'shipped' | 'in_transit' | 'out_for_delivery' | 'delivered' | 'rto';

const FULFILLMENT_RANK: Record<FulfillmentStatus, number> = {
  unfulfilled: 10,
  packed: 20,
  shipped: 30,
  in_transit: 40,
  out_for_delivery: 50,
  rto: 90,
  cancelled: 95,
  delivered: 100,
};

export function getFulfillmentRank(status: FulfillmentStatus): number {
  return FULFILLMENT_RANK[status] ?? 0;
}

/**
 * Ensures monotonic fulfillment transitions: delivered orders NEVER move backwards.
 */
export function canAdvanceFulfillmentStatus(
  current: FulfillmentStatus,
  next: FulfillmentStatus,
): boolean {
  if (current === 'delivered') return false;
  return getFulfillmentRank(next) > getFulfillmentRank(current);
}

/**
 * Maps courier scan strings (e.g. Shiprocket webhook current_status / activity)
 * to Alcamist's canonical fulfillment statuses.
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
  failed: 'Payment Failed',
  abandoned: 'Abandoned',
  needs_review: 'Under Review',
  refund_pending: 'Refund Pending',
  refunded: 'Refunded',
};

export const FULFILLMENT_STATUS_LABELS: Record<FulfillmentStatus, string> = {
  unfulfilled: 'Preparing Order',
  packed: 'Packed',
  shipped: 'Picked Up',
  in_transit: 'In Transit',
  out_for_delivery: 'Out for Delivery',
  delivered: 'Delivered',
  rto: 'Return to Origin',
  cancelled: 'Cancelled',
};
