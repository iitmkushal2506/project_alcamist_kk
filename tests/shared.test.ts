import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import {
  calculateOrderTotals,
  canAdvanceFulfillmentStatus,
  computeDiscountPercent,
  DEFAULT_FLAT_SHIPPING_FEE_PAISE,
  DEFAULT_FREE_SHIPPING_THRESHOLD_PAISE,
  formatInr,
  guestCheckoutSchema,
  indianPhoneSchema,
  indianPincodeSchema,
  mapCourierCheckpointToStatus,
  trackOrderLookupSchema,
} from '@alcamist/shared';

describe('shared money & pricing logic', () => {
  it('formats INR in integer paise cleanly', () => {
    expect(formatInr(69900)).toBe('₹699');
    expect(formatInr(6000)).toBe('₹60');
    expect(formatInr(129950)).toBe('₹1,299.50');
  });

  it('computes discount percent accurately', () => {
    expect(computeDiscountPercent(49900, 39900)).toBe(20);
    expect(computeDiscountPercent(74700, 54900)).toBe(27);
    expect(computeDiscountPercent(50000, 50000)).toBe(0);
  });

  it('charges ₹60 shipping below ₹699 and free shipping at/above ₹699 with tax OFF', () => {
    const shipping = {
      freeShippingThresholdPaise: DEFAULT_FREE_SHIPPING_THRESHOLD_PAISE,
      flatShippingFeePaise: DEFAULT_FLAT_SHIPPING_FEE_PAISE,
    };

    const belowThreshold = calculateOrderTotals({
      items: [{ variantId: 'v1', unitPricePaise: 44900, mrpPaise: 54900, quantity: 1 }],
      shipping,
      tax: { taxEnabled: false, taxRateBps: 1800, taxInclusive: false },
    });

    expect(belowThreshold.subtotalPaise).toBe(44900);
    expect(belowThreshold.shippingPaise).toBe(6000);
    expect(belowThreshold.taxPaise).toBe(0);
    expect(belowThreshold.totalPaise).toBe(50900);
    expect(belowThreshold.amountToFreeShippingPaise).toBe(25000);
    expect(belowThreshold.qualifiesForFreeShipping).toBe(false);

    const exactThreshold = calculateOrderTotals({
      items: [{ variantId: 'v2', unitPricePaise: 69900, mrpPaise: 89900, quantity: 1 }],
      shipping,
      tax: { taxEnabled: false, taxRateBps: 0, taxInclusive: true },
    });

    expect(exactThreshold.shippingPaise).toBe(0);
    expect(exactThreshold.taxPaise).toBe(0);
    expect(exactThreshold.totalPaise).toBe(69900);
    expect(exactThreshold.qualifiesForFreeShipping).toBe(true);
  });

  it('applies percentage promotion with max cap before checking shipping threshold', () => {
    const totals = calculateOrderTotals({
      items: [{ variantId: 'v1', unitPricePaise: 70000, mrpPaise: 90000, quantity: 1 }],
      promotion: {
        id: 'p1',
        code: 'FIRST10',
        discountType: 'percent',
        discountValue: 10,
        minOrderPaise: 50000,
        maxDiscountPaise: 5000,
      },
      shipping: {
        freeShippingThresholdPaise: 69900,
        flatShippingFeePaise: 6000,
      },
    });

    expect(totals.discountPaise).toBe(5000); // capped at ₹50
    // 700 - 50 = 650 (< 699 threshold, so ₹60 shipping applies)
    expect(totals.shippingPaise).toBe(6000);
    expect(totals.totalPaise).toBe(71000);
  });
});

describe('shared Indian validation schemas', () => {
  it('normalizes valid Indian mobile numbers and rejects invalid ones', () => {
    expect(indianPhoneSchema.parse('+91 98765-43210')).toBe('9876543210');
    expect(indianPhoneSchema.parse('09876543210')).toBe('9876543210');
    expect(() => indianPhoneSchema.parse('5123456789')).toThrow();
    expect(() => indianPhoneSchema.parse('98765')).toThrow();
  });

  it('validates Indian 6-digit PIN codes', () => {
    expect(indianPincodeSchema.parse('400001')).toBe('400001');
    expect(indianPincodeSchema.parse('560 034')).toBe('560034');
    expect(() => indianPincodeSchema.parse('012345')).toThrow();
    expect(() => indianPincodeSchema.parse('40001')).toThrow();
  });

  it('accepts phone-only guest checkout without email', () => {
    const parsed = guestCheckoutSchema.parse({
      customerName: 'Aarav Sharma',
      customerPhone: '+91 9876543210',
      addressLine1: '12 Linking Road, Bandra West',
      city: 'Mumbai',
      state: 'Maharashtra',
      pincode: '400050',
      items: [{ variantId: '22222222-2222-4222-8222-222222222201', quantity: 2 }],
    });

    expect(parsed.customerPhone).toBe('9876543210');
    expect('customerEmail' in parsed).toBe(false);
  });

  it('validates order tracking lookup by order number + phone', () => {
    const parsed = trackOrderLookupSchema.parse({
      orderNumber: 'alc-20261221-ab12cd',
      phone: '98765 43210',
    });

    expect(parsed.orderNumber).toBe('ALC-20261221-AB12CD');
    expect(parsed.phone).toBe('9876543210');
  });
});

describe('courier status mapping & monotonic transitions', () => {
  it('maps courier checkpoint names accurately', () => {
    expect(mapCourierCheckpointToStatus('PICKED UP')).toBe('shipped');
    expect(mapCourierCheckpointToStatus('In Transit - Mumbai Hub')).toBe('in_transit');
    expect(mapCourierCheckpointToStatus('OUT FOR DELIVERY')).toBe('out_for_delivery');
    expect(mapCourierCheckpointToStatus('Delivered')).toBe('delivered');
    expect(mapCourierCheckpointToStatus('RTO Initiated')).toBe('rto');
    expect(mapCourierCheckpointToStatus('Manifest Generated')).toBeNull();
  });

  it('only allows Returned from Delivered and never moves Delivered, Returned, or Cancelled backwards', () => {
    expect(canAdvanceFulfillmentStatus('delivered', 'rto')).toBe(false);
    expect(canAdvanceFulfillmentStatus('delivered', 'in_transit')).toBe(false);
    expect(canAdvanceFulfillmentStatus('delivered', 'delivered')).toBe(false);
    expect(canAdvanceFulfillmentStatus('delivered', 'confirmed')).toBe(false);
    expect(canAdvanceFulfillmentStatus('delivered', 'cancelled')).toBe(false);
    expect(canAdvanceFulfillmentStatus('delivered', 'returned')).toBe(true);
    expect(canAdvanceFulfillmentStatus('returned', 'packed')).toBe(false);
    expect(canAdvanceFulfillmentStatus('returned', 'delivered')).toBe(false);
    expect(canAdvanceFulfillmentStatus('cancelled', 'confirmed')).toBe(false);
    expect(canAdvanceFulfillmentStatus('cancelled', 'returned')).toBe(false);
    expect(canAdvanceFulfillmentStatus('unfulfilled', 'returned')).toBe(false);
    expect(canAdvanceFulfillmentStatus('packed', 'returned')).toBe(false);
    expect(canAdvanceFulfillmentStatus('out_for_delivery', 'returned')).toBe(false);
    expect(canAdvanceFulfillmentStatus('unfulfilled', 'confirmed')).toBe(true);
    expect(canAdvanceFulfillmentStatus('confirmed', 'packed')).toBe(true);
    expect(canAdvanceFulfillmentStatus('packed', 'out_for_delivery')).toBe(true);
    expect(canAdvanceFulfillmentStatus('in_transit', 'out_for_delivery')).toBe(true);
    expect(canAdvanceFulfillmentStatus('out_for_delivery', 'in_transit')).toBe(false);
    expect(canAdvanceFulfillmentStatus('out_for_delivery', 'delivered')).toBe(true);
  });
});

describe('shared browser-safe boundary', () => {
  it('contains zero server secrets or Node built-in imports in browser-safe files', () => {
    const browserFiles = [
      'packages/shared/src/index.ts',
      'packages/shared/src/constants.ts',
      'packages/shared/src/money.ts',
      'packages/shared/src/order-status.ts',
      'packages/shared/src/validation.ts',
      'packages/shared/src/types/database.ts',
      'packages/shared/src/contracts/payment.ts',
      'packages/shared/src/contracts/notification.ts',
      'packages/shared/src/contracts/shipping.ts',
    ];
    const forbidden = [
      'SUPABASE_SERVICE_ROLE_KEY',
      'RAZORPAY_KEY_SECRET',
      'RAZORPAY_WEBHOOK_SECRET',
      'SHIPROCKET_PASSWORD',
      'COURIER_WEBHOOK_TOKEN',
      'TELEGRAM_BOT_TOKEN',
      'node:crypto',
      'process.env',
    ];

    for (const rel of browserFiles) {
      const content = readFileSync(path.resolve(process.cwd(), rel), 'utf8');
      for (const token of forbidden) {
        expect(content, `${rel} must not contain ${token}`).not.toContain(token);
      }
    }
  });
});
