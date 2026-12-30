import { z } from 'zod';

/**
 * Normalizes an Indian mobile number input (strips spaces, dashes, +91/91/leading 0)
 * and returns a 10-digit string starting with 6-9.
 */
export function normalizeIndianPhone(input: string): string {
  const digits = input.replace(/\D/g, '');
  if (digits.length === 12 && digits.startsWith('91')) {
    return digits.slice(2);
  }
  if (digits.length === 11 && digits.startsWith('0')) {
    return digits.slice(1);
  }
  return digits;
}

export const indianPhoneSchema = z
  .string()
  .trim()
  .min(10, 'Enter a valid 10-digit Indian mobile number')
  .transform(normalizeIndianPhone)
  .refine((val) => /^[6-9]\d{9}$/.test(val), {
    message: 'Enter a valid 10-digit Indian mobile number starting with 6-9',
  });

export const indianPincodeSchema = z
  .string()
  .trim()
  .transform((val) => val.replace(/\s/g, ''))
  .refine((val) => /^[1-9]\d{5}$/.test(val), {
    message: 'Enter a valid 6-digit Indian PIN code',
  });

export const orderNumberSchema = z
  .string()
  .trim()
  .min(6, 'Enter a valid order number')
  .max(40, 'Order number is too long')
  .transform((val) => val.toUpperCase())
  .refine((val) => /^ALC-\d{8}-[A-Z0-9]{4,10}$/.test(val), {
    message: 'Order number format should look like ALC-20261221-AB12CD',
  });

export const cartItemInputSchema = z.object({
  variantId: z.string().uuid('Invalid product variant'),
  quantity: z.number().int().min(1).max(20),
});

export const cartComboInputSchema = z.object({
  comboId: z.string().uuid('Invalid combo offer'),
  selectedVariantIds: z.array(z.string().uuid('Invalid variant selection')).min(1).max(10),
  quantity: z.number().int().min(1).max(10),
});

/**
 * Guest checkout schema:
 * - Phone number is required
 * - Email is intentionally NOT collected for now
 * - Client totals are NEVER accepted (recomputed server-side from DB)
 * - Orders can contain regular items, festival combos, or both.
 */
export const checkoutModeSchema = z.enum(['prebooking', 'paid']);

export const guestCheckoutSchema = z
  .object({
    customerName: z.string().trim().min(2, 'Enter your full name').max(120),
    customerPhone: indianPhoneSchema,
    addressLine1: z.string().trim().min(5, 'Enter house/flat and street address').max(200),
    addressLine2: z.string().trim().max(200).optional().default(''),
    city: z.string().trim().min(2, 'Enter city').max(80),
    state: z.string().trim().min(2, 'Select state').max(80),
    pincode: indianPincodeSchema,
    promoCode: z
      .string()
      .trim()
      .max(32)
      .optional()
      .transform((v) => (v && v.length > 0 ? v.toUpperCase() : undefined)),
    idempotencyKey: z.string().trim().min(8).max(80).optional(),
    /** Hidden honeypot field — must stay empty for real human visitors. */
    website: z.string().max(200).optional().default(''),
    /** Client form render timestamp (ms) used as a light anti-bot speed check. */
    formStartedAt: z.number().int().positive().optional(),
    items: z.array(cartItemInputSchema).max(30).default([]),
    combos: z.array(cartComboInputSchema).max(15).optional().default([]),
  })
  .refine((data) => data.items.length > 0 || data.combos.length > 0, {
    message: 'Your cart is empty',
    path: ['items'],
  });

export type GuestCheckoutInput = z.infer<typeof guestCheckoutSchema>;

/**
 * Public order tracking lookup uses order number + phone (no email for now).
 */
export const trackOrderLookupSchema = z.object({
  orderNumber: orderNumberSchema,
  phone: indianPhoneSchema,
});

export type TrackOrderLookupInput = z.infer<typeof trackOrderLookupSchema>;

export const submitReviewSchema = z.object({
  productId: z.string().uuid(),
  authorName: z.string().trim().min(2).max(80),
  authorCity: z.string().trim().max(60).optional().default(''),
  rating: z.number().int().min(1).max(5),
  title: z.string().trim().max(120).optional().default(''),
  body: z.string().trim().min(10, 'Please share a few more words').max(1500),
});

export const adminCreateReviewSchema = submitReviewSchema.extend({
  isVerifiedPurchase: z.boolean().optional().default(false),
  status: z.enum(['approved', 'pending']).optional().default('approved'),
});

export const adminStoreSettingsSchema = z.object({
  checkoutMode: checkoutModeSchema.optional().default('prebooking'),
  freeShippingThresholdPaise: z.number().int().min(0).max(10_000_000),
  flatShippingFeePaise: z.number().int().min(0).max(1_000_000),
  taxEnabled: z.boolean(),
  taxLabel: z.string().trim().max(32).nullable(),
  taxRateBps: z.number().int().min(0).max(5000),
  taxInclusive: z.boolean(),
  sellerLegalName: z.string().trim().max(200),
  sellerAddress: z.string().trim().max(500),
  supportPhone: z.string().trim().max(80),
  supportEmail: z.string().trim().email().max(160),
  grievanceOfficerName: z.string().trim().max(120),
  grievanceOfficerContact: z.string().trim().max(200),
});

export const comboSlotSchema = z.object({
  id: z.string().trim().min(1).max(60),
  label: z.string().trim().min(2, 'Enter a slot label').max(80),
  category: z.enum(['roll-on', 'body-bar', 'spray-deo']),
  packQuantity: z.union([z.literal(1), z.literal(2), z.literal(3), z.null()]),
});

export const adminFestivalOfferSchema = z.object({
  festivalName: z.string().trim().min(2, 'Enter a festival name').max(80),
  headline: z.string().trim().min(2, 'Enter a main headline').max(120),
  subheadline: z.string().trim().max(260).default(''),
  badgeText: z.string().trim().max(60).default(''),
  themeKey: z.enum(['new-year', 'diwali', 'holi', 'fresh', 'classic', 'festive-red']),
  isActive: z.boolean(),
  showPopup: z.boolean(),
  showHeaderLink: z.boolean(),
  endsAt: z.string().datetime().nullable(),
});

export const adminComboOfferSchema = z.object({
  title: z.string().trim().min(2, 'Enter a combo name').max(100),
  subtitle: z.string().trim().max(220).default(''),
  badgeText: z
    .string()
    .trim()
    .max(40)
    .nullable()
    .transform((v) => (v && v.length > 0 ? v : null)),
  comboPricePaise: z.number().int().min(100, 'Price must be at least ₹1').max(5_000_000),
  slots: z.array(comboSlotSchema).min(1, 'Add at least 1 item to the combo').max(8),
  sortOrder: z.number().int().min(0).max(999).default(0),
  isActive: z.boolean(),
});

export const adminBenefitPillSchema = z.object({
  label: z.string().trim().min(2).max(60),
  status: z.enum(['needs_verification', 'verified', 'draft']),
  note: z.string().trim().max(240).optional(),
});

export const adminPromotionSchema = z.object({
  code: z
    .string()
    .trim()
    .max(32)
    .nullable()
    .transform((v) => (v && v.length > 0 ? v.toUpperCase() : null)),
  title: z.string().trim().min(2).max(120),
  announcementText: z.string().trim().max(180).nullable(),
  discountType: z.enum(['percent', 'fixed_paise', 'info_only']),
  discountValue: z.number().int().min(0),
  minOrderPaise: z.number().int().min(0),
  maxDiscountPaise: z.number().int().min(0).nullable(),
  usageLimit: z.number().int().positive().nullable(),
  showInAnnouncementBar: z.boolean(),
  isActive: z.boolean(),
  startsAt: z.string().datetime().nullable(),
  endsAt: z.string().datetime().nullable(),
});

export const manualDeliveryStatusSchema = z.enum([
  'confirmed',
  'packed',
  'out_for_delivery',
  'delivered',
  'cancelled',
  'returned',
]);

export const deliveryDetailsSchema = z.object({
  orderId: z.string().uuid('Invalid order ID'),
  deliveryPersonName: z.string().trim().max(120).optional().default(''),
  deliveryPersonPhone: z
    .string()
    .trim()
    .max(20)
    .optional()
    .default('')
    .transform((v) => (v ? normalizeIndianPhone(v) : ''))
    .refine((v) => v === '' || /^[6-9]\d{9}$/.test(v), {
      message: 'Enter a valid 10-digit Indian mobile number or leave blank',
    }),
  expectedDeliveryTime: z.string().trim().max(120).optional().default(''),
});

export function parsePincodeBulkInput(raw: string): string[] {
  const tokens = raw
    .split(/[\s,;]+/)
    .map((t) => t.trim())
    .filter(Boolean);
  const unique = new Set<string>();
  for (const token of tokens) {
    if (/^[1-9]\d{5}$/.test(token)) {
      unique.add(token);
    }
  }
  return Array.from(unique);
}

export const INDIAN_STATES_AND_UTS = [
  'Andhra Pradesh',
  'Arunachal Pradesh',
  'Assam',
  'Bihar',
  'Chhattisgarh',
  'Goa',
  'Gujarat',
  'Haryana',
  'Himachal Pradesh',
  'Jharkhand',
  'Karnataka',
  'Kerala',
  'Madhya Pradesh',
  'Maharashtra',
  'Manipur',
  'Meghalaya',
  'Mizoram',
  'Nagaland',
  'Odisha',
  'Punjab',
  'Rajasthan',
  'Sikkim',
  'Tamil Nadu',
  'Telangana',
  'Tripura',
  'Uttar Pradesh',
  'Uttarakhand',
  'West Bengal',
  'Andaman and Nicobar Islands',
  'Chandigarh',
  'Dadra and Nagar Haveli and Daman and Diu',
  'Delhi',
  'Jammu and Kashmir',
  'Ladakh',
  'Lakshadweep',
  'Puducherry',
] as const;
