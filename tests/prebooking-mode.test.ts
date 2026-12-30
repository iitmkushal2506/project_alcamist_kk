import { PGlite } from '@electric-sql/pglite';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import {
  adminStoreSettingsSchema,
  guestCheckoutSchema,
  PAYMENT_STATUS_LABELS,
} from '@alcamist/shared';
import { buildMerchantAlertEmailContent } from '../apps/storefront/src/lib/notifications/merchant-alerts';

const VARIANT_NAT_ID = '22222222-2222-4222-8222-222222222201';
const VARIANT_ALOE_ID = '22222222-2222-4222-8222-222222222202';

function readMigration(name: string) {
  return readFileSync(path.resolve(process.cwd(), 'supabase/migrations', name), 'utf8');
}

describe('Pre-booking mode: email template, schemas & admin/copy invariants', () => {
  it('labels not_required payment status clearly and defaults admin schema to prebooking', () => {
    expect(PAYMENT_STATUS_LABELS.not_required).toBe('Pre-booking, payment not taken');
    const parsed = adminStoreSettingsSchema.parse({
      freeShippingThresholdPaise: 49900,
      flatShippingFeePaise: 6000,
      taxEnabled: false,
      taxLabel: null,
      taxRateBps: 0,
      taxInclusive: true,
      sellerLegalName: '',
      sellerAddress: '',
      supportPhone: '',
      supportEmail: 'contactalumist@gmail.com',
      grievanceOfficerName: '',
      grievanceOfficerContact: '',
    });
    expect(parsed.checkoutMode).toBe('prebooking');
  });

  it('supports honeypot, formStartedAt, and idempotencyKey fields in checkout schema', () => {
    const parsed = guestCheckoutSchema.safeParse({
      customerName: 'TEST User',
      customerPhone: '9876543210',
      addressLine1: '123 Test Lane',
      city: 'Delhi',
      state: 'Delhi',
      pincode: '110001',
      idempotencyKey: 'idem-key-12345678',
      website: '',
      formStartedAt: Date.now() - 5000,
      items: [{ variantId: VARIANT_NAT_ID, quantity: 1 }],
    });
    expect(parsed.success).toBe(true);
  });

  it('builds pre-booking merchant alert email marked Pre-booking with no street address', () => {
    const content = buildMerchantAlertEmailContent({
      alertType: 'order_prebooked',
      orderId: '99999999-9999-4999-8999-999999999999',
      orderNumber: 'ALC-20261230-PRE001',
      customerName: 'TEST Buyer',
      customerPhone: '9876543210',
      totalPaise: 45900,
      items: [
        {
          name: 'Crystal Roll-On Stick',
          variant: 'Crystal',
          quantity: 1,
          lineTotalPaise: 39900,
        },
      ],
      adminOrderUrl: 'https://admin.example.com/orders?order=ALC-20261230-PRE001',
      idempotencyKey: 'order_prebooked:99999999-9999-4999-8999-999999999999',
    });

    expect(content.subject).toContain('Pre-booking');
    expect(content.subject).toContain('ALC-20261230-PRE001');
    expect(content.text).toContain('Payment: not taken (pre-booking)');
    expect(content.html).toContain('Payment:</strong> not taken (pre-booking)');
    expect(content.text).toContain('TEST Buyer');
    expect(content.text).toContain('9876543210');
    expect(content.text).toContain('https://admin.example.com/orders?order=ALC-20261230-PRE001');
    expect(content.text).not.toContain('Street');
  });

  it('keeps checkout route free of gateway calls in prebooking mode, enforces rate limits & bot checks, and excludes pre-bookings from revenue', () => {
    const createOrderSrc = readFileSync(
      path.resolve(process.cwd(), 'apps/storefront/src/app/api/checkout/create-order/route.ts'),
      'utf8',
    );
    expect(createOrderSrc).toContain('checkout_mode');
    expect(createOrderSrc).toContain("liveCheckoutMode === 'prebooking'");
    expect(createOrderSrc).toContain('prebook_ip:');
    expect(createOrderSrc).toContain('prebook_phone:');
    expect(createOrderSrc).toContain('input.website');
    expect(createOrderSrc).toContain('formStartedAt');
    expect(createOrderSrc).toContain('create_prebooking_order');
    expect(createOrderSrc).toContain("alertType: 'order_prebooked'");
    // Gateway env check & call occur strictly AFTER the prebooking branch returns
    const prebookReturnIdx = createOrderSrc.indexOf("mode: 'prebooking'");
    const gatewayCallIdx = createOrderSrc.indexOf('gateway.createOrder(');
    expect(prebookReturnIdx).toBeGreaterThan(0);
    expect(gatewayCallIdx).toBeGreaterThan(prebookReturnIdx);

    const trackSrc = readFileSync(
      path.resolve(process.cwd(), 'apps/storefront/src/app/api/orders/track/route.ts'),
      'utf8',
    );
    expect(trackSrc).toContain("'not_required'");
    expect(trackSrc).not.toContain('shipping_address_line1');
    expect(trackSrc).not.toContain('customerPhone:');

    const overviewSrc = readFileSync(
      path.resolve(process.cwd(), 'apps/admin/src/app/page.tsx'),
      'utf8',
    );
    expect(overviewSrc).toContain('Pre-booked value, not collected');
    expect(overviewSrc).toContain(".eq('payment_status', 'paid')");

    const successSrc = readFileSync(
      path.resolve(process.cwd(), 'apps/storefront/src/app/order-success/page.tsx'),
      'utf8',
    );
    expect(successSrc).not.toMatch(/Payment received/i);
    expect(successSrc).toContain('Pre-booking Confirmed');

    const checkoutUiSrc = readFileSync(
      path.resolve(process.cwd(), 'apps/storefront/src/components/CheckoutClient.tsx'),
      'utf8',
    );
    expect(checkoutUiSrc).toContain('Pre-book now');
    expect(checkoutUiSrc).toContain("No payment is taken now. We'll contact you to confirm your order.");
  });
});

describe('Pre-booking database RPCs, atomic stock, idempotency & phone cap (PGlite)', () => {
  let db: PGlite;

  beforeAll(async () => {
    db = new PGlite();
    await db.exec(`
      CREATE SCHEMA IF NOT EXISTS auth;
      CREATE TABLE IF NOT EXISTS auth.users (id UUID PRIMARY KEY, email TEXT);
      CREATE OR REPLACE FUNCTION auth.uid() RETURNS UUID LANGUAGE sql STABLE AS $$
        SELECT NULLIF(current_setting('request.jwt.claim.sub', true), '')::UUID;
      $$;
      DO $$ BEGIN
        IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'anon') THEN CREATE ROLE anon NOLOGIN; END IF;
        IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'authenticated') THEN CREATE ROLE authenticated NOLOGIN; END IF;
        IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'service_role') THEN CREATE ROLE service_role NOLOGIN BYPASSRLS; END IF;
      END $$;
      GRANT USAGE ON SCHEMA public TO anon, authenticated, service_role;
      GRANT USAGE ON SCHEMA auth TO anon, authenticated, service_role;
    `);

    const preSeed = [
      '20261221000001_initial_schema.sql',
      '20261221000002_rls_and_storage.sql',
      '20261223000001_remove_placeholders.sql',
      '20261223000002_replace_mouth_paste_with_spray_deo.sql',
      '20261225000001_cashfree_and_contact_email.sql',
      '20261226000001_grant_service_role_privileges.sql',
      '20261227000001_add_rose_rename_crystal.sql',
      '20261227000002_update_brief_manual_razorpay_alerts.sql',
      '20261227000003_normalize_copy_and_markdown.sql',
      '20261227000004_add_ncr_pincodes.sql',
      '20261227000005_allow_test_alert_type.sql',
    ];
    for (const file of preSeed) {
      await db.exec(readMigration(file));
    }
    await db.exec(readFileSync(path.resolve(process.cwd(), 'supabase/seed.sql'), 'utf8'));
    await db.exec(readMigration('20261230000001_add_rollon_and_aloevera_bar_variants.sql'));
    await db.exec(readMigration('20261230000003_free_shipping_499.sql'));
    await db.exec(readMigration('20261230000004_prebooking_mode.sql'));
    await db.exec(`UPDATE public.product_variants SET stock_qty = 5 WHERE id = '${VARIANT_NAT_ID}';`);
    await db.exec(`UPDATE public.product_variants SET stock_qty = 10 WHERE id = '${VARIANT_ALOE_ID}';`);
  });

  afterAll(async () => {
    await db.close();
  });

  it('defaults store_settings.checkout_mode to prebooking', async () => {
    const res = await db.query<{ checkout_mode: string }>(
      'SELECT checkout_mode FROM public.store_settings WHERE id = 1;',
    );
    expect(res.rows[0]?.checkout_mode).toBe('prebooking');
  });

  it('decrements stock atomically once, deduplicates by idempotency_key, rejects over-stock, enforces 3-per-phone cap, and restores stock once on cancel', async () => {
    const itemJson = JSON.stringify([
      {
        product_id: '11111111-1111-4111-8111-111111111101',
        variant_id: VARIANT_NAT_ID,
        product_name_snapshot: 'Crystal Roll-On Stick',
        variant_title_snapshot: 'Crystal',
        sku_snapshot: 'ALC-RO-NAT-60',
        quantity: 2,
        mrp_at_purchase_paise: 49900,
        price_at_purchase_paise: 39900,
        line_total_paise: 79800,
      },
    ]);

    // 1. Create first pre-booking (qty 2 from stock 5 -> stock 3)
    const createRes = await db.query<{ result: Record<string, unknown> }>(
      `SELECT public.create_prebooking_order(
        'ALC-20261230-PB0001', 'idem-pb-001', 'TEST Buyer', '9876543210',
        '123 Test Street', '', 'Delhi', 'Delhi', '110001',
        79800, 0, 0, 0, 79800, NULL, NULL, $1::jsonb, 3
      ) AS result;`,
      [itemJson],
    );
    expect(createRes.rows[0]?.result.status).toBe('created');
    expect(createRes.rows[0]?.result.payment_status).toBe('not_required');
    const orderId = String(createRes.rows[0]?.result.order_id);

    const stockAfter1 = await db.query<{ stock_qty: number }>(
      `SELECT stock_qty FROM public.product_variants WHERE id = '${VARIANT_NAT_ID}';`,
    );
    expect(stockAfter1.rows[0]?.stock_qty).toBe(3);

    // Confirm no gateway order ID was stored
    const savedOrder = await db.query<{
      gateway_order_id: string | null;
      payment_gateway: string;
      is_prebooking: boolean;
    }>(`SELECT gateway_order_id, payment_gateway, is_prebooking FROM public.orders WHERE id = '${orderId}';`);
    expect(savedOrder.rows[0]?.gateway_order_id).toBeNull();
    expect(savedOrder.rows[0]?.payment_gateway).toBe('none');
    expect(savedOrder.rows[0]?.is_prebooking).toBe(true);

    // 2. Repeat exact same idempotency_key -> duplicate returned, stock stays 3!
    const dupRes = await db.query<{ result: Record<string, unknown> }>(
      `SELECT public.create_prebooking_order(
        'ALC-20261230-PB9999', 'idem-pb-001', 'TEST Buyer', '9876543210',
        '123 Test Street', '', 'Delhi', 'Delhi', '110001',
        79800, 0, 0, 0, 79800, NULL, NULL, $1::jsonb, 3
      ) AS result;`,
      [itemJson],
    );
    expect(dupRes.rows[0]?.result.status).toBe('duplicate');
    expect(dupRes.rows[0]?.result.order_number).toBe('ALC-20261230-PB0001');
    const stockAfterDup = await db.query<{ stock_qty: number }>(
      `SELECT stock_qty FROM public.product_variants WHERE id = '${VARIANT_NAT_ID}';`,
    );
    expect(stockAfterDup.rows[0]?.stock_qty).toBe(3);

    // 3. Reject quantity above stock (qty 4 when stock is 3) -> stock stays 3
    const overStockJson = JSON.stringify([
      { ...JSON.parse(itemJson)[0], quantity: 4, line_total_paise: 159600 },
    ]);
    const overRes = await db.query<{ result: Record<string, unknown> }>(
      `SELECT public.create_prebooking_order(
        'ALC-20261230-PB0002', 'idem-pb-over', 'TEST Buyer', '9111111111',
        '123 Test Street', '', 'Delhi', 'Delhi', '110001',
        159600, 0, 0, 0, 159600, NULL, NULL, $1::jsonb, 3
      ) AS result;`,
      [overStockJson],
    );
    expect(overRes.rows[0]?.result.status).toBe('insufficient_stock');
    const stockAfterOver = await db.query<{ stock_qty: number }>(
      `SELECT stock_qty FROM public.product_variants WHERE id = '${VARIANT_NAT_ID}';`,
    );
    expect(stockAfterOver.rows[0]?.stock_qty).toBe(3);

    // 4. Advance order statuses cleanly (confirmed -> packed) then cancel -> restores stock ONCE to 5
    const confirmRes = await db.query<{ result: Record<string, unknown> }>(
      `SELECT public.record_manual_order_status('${orderId}', 'confirmed', 'Called buyer', NULL, NULL, NULL, 'ev-c1') AS result;`,
    );
    expect(confirmRes.rows[0]?.result.status).toBe('updated');

    const cancelRes = await db.query<{ result: Record<string, unknown> }>(
      `SELECT public.record_manual_order_status('${orderId}', 'cancelled', 'Buyer cancelled', NULL, NULL, NULL, 'ev-x1') AS result;`,
    );
    expect(cancelRes.rows[0]?.result.status).toBe('updated');
    expect(cancelRes.rows[0]?.result.stock_restored).toBe(true);

    const stockAfterCancel = await db.query<{ stock_qty: number }>(
      `SELECT stock_qty FROM public.product_variants WHERE id = '${VARIANT_NAT_ID}';`,
    );
    expect(stockAfterCancel.rows[0]?.stock_qty).toBe(5);

    // Second cancel attempt is blocked & stock never double-restores (still 5)
    const cancelAgain = await db.query<{ result: Record<string, unknown> }>(
      `SELECT public.record_manual_order_status('${orderId}', 'cancelled', 'Retry', NULL, NULL, NULL, 'ev-x2') AS result;`,
    );
    expect(cancelAgain.rows[0]?.result.status).toBe('transition_blocked');
    const stockAfterCancel2 = await db.query<{ stock_qty: number }>(
      `SELECT stock_qty FROM public.product_variants WHERE id = '${VARIANT_NAT_ID}';`,
    );
    expect(stockAfterCancel2.rows[0]?.stock_qty).toBe(5);

    // 5. Enforce max 3 open pre-bookings per phone number
    const oneAloe = JSON.stringify([
      {
        product_id: '11111111-1111-4111-8111-111111111101',
        variant_id: VARIANT_ALOE_ID,
        product_name_snapshot: 'Crystal Roll-On Stick',
        variant_title_snapshot: 'Aloe Vera',
        sku_snapshot: 'ALC-RO-ALOE-60',
        quantity: 1,
        mrp_at_purchase_paise: 54900,
        price_at_purchase_paise: 44900,
        line_total_paise: 44900,
      },
    ]);
    for (let i = 1; i <= 3; i++) {
      const r = await db.query<{ result: Record<string, unknown> }>(
        `SELECT public.create_prebooking_order(
          'ALC-20261230-CAP00${i}', 'idem-cap-${i}', 'Cap Buyer', '9222222222',
          '123 Test Street', '', 'Delhi', 'Delhi', '110001',
          44900, 0, 6000, 0, 50900, NULL, NULL, $1::jsonb, 3
        ) AS result;`,
        [oneAloe],
      );
      expect(r.rows[0]?.result.status).toBe('created');
    }
    const fourth = await db.query<{ result: Record<string, unknown> }>(
      `SELECT public.create_prebooking_order(
        'ALC-20261230-CAP004', 'idem-cap-4', 'Cap Buyer', '9222222222',
        '123 Test Street', '', 'Delhi', 'Delhi', '110001',
        44900, 0, 6000, 0, 50900, NULL, NULL, $1::jsonb, 3
      ) AS result;`,
      [oneAloe],
    );
    expect(fourth.rows[0]?.result.status).toBe('phone_limit_reached');
  });
});
