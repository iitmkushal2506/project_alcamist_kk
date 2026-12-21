import type { DiscountType } from './types/database';

export const DEFAULT_FREE_SHIPPING_THRESHOLD_PAISE = 69900;
export const DEFAULT_FLAT_SHIPPING_FEE_PAISE = 6000;

export interface PricingLineItem {
  variantId: string;
  unitPricePaise: number;
  mrpPaise: number;
  quantity: number;
}

export interface ApplicablePromotion {
  id: string;
  code: string | null;
  discountType: DiscountType;
  discountValue: number;
  minOrderPaise: number;
  maxDiscountPaise: number | null;
}

export interface ShippingConfig {
  freeShippingThresholdPaise: number;
  flatShippingFeePaise: number;
}

export interface TaxConfig {
  taxEnabled: boolean;
  taxRateBps: number;
  taxInclusive: boolean;
}

export interface OrderTotalsBreakdown {
  mrpTotalPaise: number;
  subtotalPaise: number;
  discountPaise: number;
  shippingPaise: number;
  taxPaise: number;
  totalPaise: number;
  savingsFromMrpPaise: number;
  amountToFreeShippingPaise: number;
  qualifiesForFreeShipping: boolean;
}

export function formatInr(paise: number, options?: { showDecimals?: boolean }): string {
  const safePaise = Number.isFinite(paise) ? Math.round(paise) : 0;
  const rupees = safePaise / 100;
  const showDecimals = options?.showDecimals ?? safePaise % 100 !== 0;

  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    minimumFractionDigits: showDecimals ? 2 : 0,
    maximumFractionDigits: showDecimals ? 2 : 0,
  }).format(rupees);
}

export function computeDiscountPercent(mrpPaise: number, pricePaise: number): number {
  if (mrpPaise <= 0 || pricePaise >= mrpPaise) return 0;
  return Math.round(((mrpPaise - pricePaise) / mrpPaise) * 100);
}

export function calculatePromotionDiscountPaise(
  subtotalPaise: number,
  promo: ApplicablePromotion | null,
): number {
  if (!promo || subtotalPaise <= 0) return 0;
  if (promo.discountType === 'info_only') return 0;
  if (subtotalPaise < promo.minOrderPaise) return 0;

  let rawDiscount = 0;
  if (promo.discountType === 'percent') {
    rawDiscount = Math.floor((subtotalPaise * promo.discountValue) / 100);
  } else if (promo.discountType === 'fixed_paise') {
    rawDiscount = promo.discountValue;
  }

  if (promo.maxDiscountPaise !== null && rawDiscount > promo.maxDiscountPaise) {
    rawDiscount = promo.maxDiscountPaise;
  }

  return Math.min(Math.max(rawDiscount, 0), subtotalPaise);
}

export function calculateShippingPaise(
  discountedSubtotalPaise: number,
  config: ShippingConfig,
): number {
  if (discountedSubtotalPaise <= 0) return 0;
  if (discountedSubtotalPaise >= config.freeShippingThresholdPaise) return 0;
  return Math.max(Math.round(config.flatShippingFeePaise), 0);
}

/**
 * Pure server-recomputable order pricing engine.
 * Tax stays 0 when taxConfig.taxEnabled is false (current Alcamist state: GST not registered).
 */
export function calculateOrderTotals(params: {
  items: PricingLineItem[];
  promotion?: ApplicablePromotion | null;
  shipping: ShippingConfig;
  tax?: TaxConfig;
}): OrderTotalsBreakdown {
  let mrpTotalPaise = 0;
  let subtotalPaise = 0;

  for (const item of params.items) {
    if (!Number.isInteger(item.quantity) || item.quantity <= 0) {
      throw new Error('Line item quantity must be a positive integer');
    }
    if (!Number.isInteger(item.unitPricePaise) || item.unitPricePaise < 0) {
      throw new Error('Line item unitPricePaise must be a non-negative integer');
    }
    if (!Number.isInteger(item.mrpPaise) || item.mrpPaise < 0) {
      throw new Error('Line item mrpPaise must be a non-negative integer');
    }

    mrpTotalPaise += item.mrpPaise * item.quantity;
    subtotalPaise += item.unitPricePaise * item.quantity;
  }

  const discountPaise = calculatePromotionDiscountPaise(subtotalPaise, params.promotion ?? null);
  const discountedSubtotalPaise = Math.max(subtotalPaise - discountPaise, 0);
  const shippingPaise = calculateShippingPaise(discountedSubtotalPaise, params.shipping);

  const taxConfig = params.tax;
  let taxPaise = 0;
  if (taxConfig?.taxEnabled && taxConfig.taxRateBps > 0 && !taxConfig.taxInclusive) {
    taxPaise = Math.round((discountedSubtotalPaise * taxConfig.taxRateBps) / 10000);
  }

  const totalPaise = discountedSubtotalPaise + shippingPaise + taxPaise;
  const amountToFreeShippingPaise = Math.max(
    params.shipping.freeShippingThresholdPaise - discountedSubtotalPaise,
    0,
  );

  return {
    mrpTotalPaise,
    subtotalPaise,
    discountPaise,
    shippingPaise,
    taxPaise,
    totalPaise,
    savingsFromMrpPaise: Math.max(mrpTotalPaise - discountedSubtotalPaise, 0),
    amountToFreeShippingPaise,
    qualifiesForFreeShipping: discountedSubtotalPaise > 0 && amountToFreeShippingPaise === 0,
  };
}
