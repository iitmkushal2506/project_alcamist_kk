import { PGlite } from '@electric-sql/pglite';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

const ADMIN_ID = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
const CUSTOMER_A_ID = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb';
const CUSTOMER_B_ID = 'cccccccc-cccc-4ccc-8ccc-cccccccccccc';
const VARIANT_NAT_ID = '22222222-2222-4222-8222-222222222201';
const VARIANT_BAR_PK3_ID = '22222222-2222-4222-8222-222222222206';
const PROMO_FIRST10_ID = '33333333-3333-4333-8333-333333333302';

async function execAsRole(
  db: PGlite,
  role: 'anon' | 'authenticated' | 'service_role' | 'postgres',
  userId: string | null,
  sql: string,
) {
  await db.exec('BEGIN;');
  try {
    await db.exec(`SET LOCAL ROLE ${role};`);
    if (userId) {
      await db.exec(`SELECT set_config('request.jwt.claim.sub', '${userId}', true);`);
    } else {
      await db.exec(`SELECT set_config('request.jwt.claim.sub', '', true);`);
    }
    const res = await db.exec(sql);
    await db.exec('COMMIT;');
    return res;
  } catch (err) {
    await db.exec('ROLLBACK;');
    throw err;
  }
}

async function queryAsRole<T = Record<string, unknown>>(
  db: PGlite,
  role: 'anon' | 'authenticated' | 'service_role' | 'postgres',
  userId: string | null,
  sql: string,
  params: unknown[] = [],
) {
  await db.exec('BEGIN;');
  try {
    await db.exec(`SET LOCAL ROLE ${role};`);
    await db.exec(`SELECT set_config('request.jwt.claim.sub', '${userId ?? ''}', true);`);
    const res = await db.query<T>(sql, params);
    await db.exec('COMMIT;');
    return res;
  } catch (err) {
    await db.exec('ROLLBACK;');
    throw err;
  }
}

describe('PostgreSQL schema, RLS, atomic payments, courier events & rate limiting', () => {
  let db: PGlite;

  beforeAll(async () => {
    db = new PGlite();

    // Minimal Supabase auth & role bootstrap for local PostgreSQL verification
    await db.exec(`
      DO $$
      BEGIN
        IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'anon') THEN CREATE ROLE anon NOLOGIN; END IF;
        IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'authenticated') THEN CREATE ROLE authenticated NOLOGIN; END IF;
        IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'service_role') THEN CREATE ROLE service_role NOLOGIN BYPASSRLS; END IF;
      END $$;

      GRANT USAGE ON SCHEMA public TO anon, authenticated, service_role;
      ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT ALL ON TABLES TO service_role;
      ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT ALL ON SEQUENCES TO service_role;

      CREATE SCHEMA IF NOT EXISTS auth;
      GRANT USAGE ON SCHEMA auth TO anon, authenticated, service_role;

      CREATE TABLE IF NOT EXISTS auth.users (
        id UUID PRIMARY KEY,
        email TEXT
      );

      CREATE OR REPLACE FUNCTION auth.uid()
      RETURNS UUID
      LANGUAGE sql
      STABLE
      AS $$
        SELECT NULLIF(current_setting('request.jwt.claim.sub', true), '')::UUID;
      $$;

      INSERT INTO auth.users (id, email) VALUES
        ('${ADMIN_ID}', 'admin@alcamist.test'),
        ('${CUSTOMER_A_ID}', 'a@alcamist.test'),
        ('${CUSTOMER_B_ID}', 'b@alcamist.test');
    `);

    const schemaSql = readFileSync(
      path.resolve(process.cwd(), 'supabase/migrations/20261221000001_initial_schema.sql'),
      'utf8',
    );
    const rlsSql = readFileSync(
      path.resolve(process.cwd(), 'supabase/migrations/20261221000002_rls_and_storage.sql'),
      'utf8',
    );
    const migration2Sql = readFileSync(
      path.resolve(process.cwd(), 'supabase/migrations/20261223000001_remove_placeholders.sql'),
      'utf8',
    );
    const migration3Sql = readFileSync(
      path.resolve(
        process.cwd(),
        'supabase/migrations/20261223000002_replace_mouth_paste_with_spray_deo.sql',
      ),
      'utf8',
    );
    const migration4Sql = readFileSync(
      path.resolve(
        process.cwd(),
        'supabase/migrations/20261225000001_cashfree_and_contact_email.sql',
      ),
      'utf8',
    );
    const migration5Sql = readFileSync(
      path.resolve(
        process.cwd(),
        'supabase/migrations/20261226000001_grant_service_role_privileges.sql',
      ),
      'utf8',
    );
    const migration6Sql = readFileSync(
      path.resolve(
        process.cwd(),
        'supabase/migrations/20261227000001_add_rose_rename_crystal.sql',
      ),
      'utf8',
    );
    const migration7Sql = readFileSync(
      path.resolve(
        process.cwd(),
        'supabase/migrations/20261227000002_update_brief_manual_razorpay_alerts.sql',
      ),
      'utf8',
    );
    const migration8Sql = readFileSync(
      path.resolve(
        process.cwd(),
        'supabase/migrations/20261227000005_allow_test_alert_type.sql',
      ),
      'utf8',
    );
    const migration9Sql = readFileSync(
      path.resolve(
        process.cwd(),
        'supabase/migrations/20261227000006_social_videos_and_storage.sql',
      ),
      'utf8',
    );
    const migration10Sql = readFileSync(
      path.resolve(
        process.cwd(),
        'supabase/migrations/20261230000001_add_rollon_and_aloevera_bar_variants.sql',
      ),
      'utf8',
    );
    const migration11Sql = readFileSync(
      path.resolve(
        process.cwd(),
        'supabase/migrations/20261230000003_free_shipping_499.sql',
      ),
      'utf8',
    );
    const seedSql = readFileSync(path.resolve(process.cwd(), 'supabase/seed.sql'), 'utf8');

    await db.exec(schemaSql);
    await db.exec(rlsSql);
    await db.exec(migration2Sql);
    await db.exec(migration3Sql);
    await db.exec(migration4Sql);
    await db.exec(migration5Sql);
    await db.exec(migration7Sql);
    await db.exec(migration8Sql);
    await db.exec(migration9Sql);
    await db.exec(seedSql);
    await db.exec(migration6Sql);
    await db.exec(migration10Sql);
    await db.exec(migration11Sql);

    // Grant admin role manually just as documented in README
    await db.exec(
      `INSERT INTO public.user_roles (user_id, role) VALUES ('${ADMIN_ID}', 'admin');`,
    );

    // Seed two orders for RLS and payment/courier tests
    await db.exec(`
      INSERT INTO public.orders (
        id, order_number, user_id, customer_name, customer_phone,
        shipping_address_line1, shipping_city, shipping_state, shipping_pincode,
        gateway_order_id, subtotal_paise, discount_paise, shipping_paise, tax_paise, total_paise,
        applied_promotion_id, applied_promotion_code, awb_tracking_code
      ) VALUES
      (
        '90000000-0000-4000-8000-000000000001',
        'ALC-20261221-AAAA01',
        '${CUSTOMER_A_ID}',
        'Customer A',
        '9876543210',
        '10 MG Road',
        'Bengaluru',
        'Karnataka',
        '560001',
        'order_rzp_test_001',
        79800, 7900, 0, 0, 71900,
        '${PROMO_FIRST10_ID}', 'FIRST10', 'AWB100001'
      ),
      (
        '90000000-0000-4000-8000-000000000002',
        'ALC-20261221-BBBB02',
        '${CUSTOMER_B_ID}',
        'Customer B',
        '9123456789',
        '22 Park Street',
        'Kolkata',
        'West Bengal',
        '700016',
        'order_rzp_test_002',
        54900, 0, 6000, 0, 60900,
        NULL, NULL, 'AWB100002'
      );

      INSERT INTO public.order_items (
        order_id, product_id, variant_id, product_name_snapshot, variant_title_snapshot,
        sku_snapshot, quantity, mrp_at_purchase_paise, price_at_purchase_paise, line_total_paise
      ) VALUES
      (
        '90000000-0000-4000-8000-000000000001',
        '11111111-1111-4111-8111-111111111101',
        '${VARIANT_NAT_ID}',
        'Crystal Roll-On Stick',
        'Natural',
        'ALC-RO-NAT-60',
        2, 49900, 39900, 79800
      ),
      (
        '90000000-0000-4000-8000-000000000002',
        '11111111-1111-4111-8111-111111111102',
        '${VARIANT_BAR_PK3_ID}',
        'Alum Body Deo Bar',
        'Pack of 3 (3 × 100g)',
        'ALC-BAR-PK3-300',
        1, 74700, 54900, 54900
      );
    `);

    // Add one inactive product & draft article to verify RLS hides them
    await db.exec(`
      INSERT INTO public.products (id, slug, name, category, is_active)
      VALUES ('11111111-1111-4111-8111-111111111199', 'hidden-draft-item', 'Hidden Draft', 'accessory', false);

      INSERT INTO public.articles (id, slug, title, is_published)
      VALUES ('55555555-5555-4555-8555-555555555599', 'hidden-draft-guide', 'Hidden Draft Guide', false);
    `);
  });

  afterAll(async () => {
    await db.close();
  });

  it('seeds store_settings with GST OFF and ₹499/₹60 shipping defaults', async () => {
    const res = await db.query<{
      tax_enabled: boolean;
      free_shipping_threshold_paise: string;
      flat_shipping_fee_paise: string;
    }>('SELECT tax_enabled, free_shipping_threshold_paise, flat_shipping_fee_paise FROM public.store_settings WHERE id = 1;');

    expect(res.rows[0]?.tax_enabled).toBe(false);
    expect(Number(res.rows[0]?.free_shipping_threshold_paise)).toBe(49900);
    expect(Number(res.rows[0]?.flat_shipping_fee_paise)).toBe(6000);
  });

  it('seeds 18 active variants including 12 roll-ons and 4 body deo bars (Normal + Aloe Vera)', async () => {
    const res = await queryAsRole<{ sku: string; title: string; sort_order: number }>(
      db,
      'anon',
      null,
      `SELECT sku, title, sort_order FROM public.product_variants ORDER BY product_id, sort_order;`,
    );
    expect(res.rows.length).toBe(18);
    const rollOnTitles = res.rows
      .filter((r) => r.sku.startsWith('ALC-RO-'))
      .map((r) => r.title);
    expect(rollOnTitles).toEqual([
      'Crystal',
      'Aloe Vera',
      'Turmeric',
      'Rose',
      'Charcoal',
      'Musk',
      'Manjistha',
      'Cool Mint',
      'Lavender',
      'Sandalwood',
      'Coffee',
      'Palash',
    ]);
    const barTitles = res.rows
      .filter((r) => r.sku.startsWith('ALC-BAR-'))
      .map((r) => r.title);
    expect(barTitles).toEqual([
      'Single Bar (100g)',
      'Pack of 3 (3 × 100g)',
      'Aloe Vera Single Bar (100g)',
      'Aloe Vera Pack of 3 (3 × 100g)',
    ]);
  });

  it('seeds verified factual product tags with no placeholder or prohibited claims', async () => {
    const res = await db.query<{
      description: string;
      benefit_pills: Array<{ label: string; status: string }>;
    }>('SELECT description, benefit_pills FROM public.products WHERE is_active = true;');
    expect(res.rows.length).toBe(3);
    for (const row of res.rows) {
      expect(row.description).not.toMatch(/PLACEHOLDER|chemical-free|aluminium-free/i);
      for (const pill of row.benefit_pills) {
        expect(pill.status).toBe('verified');
        expect(pill.label).not.toMatch(/chemical-free|aluminium-free|24-hour|tan removal|brightening/i);
      }
    }
  });

  it('enforces RLS for anon (public catalog/approved reviews only, no orders or internal tables)', async () => {
    const products = await queryAsRole(db, 'anon', null, 'SELECT slug FROM public.products;');
    expect(products.rows.length).toBe(3); // excludes hidden-draft-item

    // Seed starts with 0 fabricated reviews; insert 1 approved + 1 pending temporarily to verify RLS
    await db.exec(`
      INSERT INTO public.reviews (id, product_id, author_name, rating, body, is_placeholder, status) VALUES
        ('44444444-4444-4444-8444-444444444491', '11111111-1111-4111-8111-111111111101', 'Test Approved', 5, 'Approved body', false, 'approved'),
        ('44444444-4444-4444-8444-444444444492', '11111111-1111-4111-8111-111111111101', 'Test Pending', 4, 'Pending body', false, 'pending');
    `);
    const reviews = await queryAsRole(db, 'anon', null, 'SELECT status FROM public.reviews;');
    expect(reviews.rows.length).toBe(1); // excludes pending review
    expect(reviews.rows.every((r) => r.status === 'approved')).toBe(true);

    const articles = await queryAsRole(db, 'anon', null, 'SELECT slug FROM public.articles;');
    expect(articles.rows.length).toBe(7); // 7 published guides; excludes hidden-draft-guide

    await expect(
      queryAsRole(db, 'anon', null, 'SELECT * FROM public.orders;'),
    ).rejects.toThrow();

    await expect(
      queryAsRole(db, 'anon', null, 'SELECT * FROM public.webhook_events;'),
    ).rejects.toThrow();

    await expect(
      queryAsRole(db, 'anon', null, 'SELECT * FROM public.rate_limits;'),
    ).rejects.toThrow();

    await expect(
      execAsRole(
        db,
        'anon',
        null,
        `UPDATE public.store_settings SET flat_shipping_fee_paise = 0 WHERE id = 1;`,
      ),
    ).rejects.toThrow();
  });

  it('isolates signed-in shopper orders and blocks non-admin writes', async () => {
    const ordersA = await queryAsRole<{ order_number: string }>(
      db,
      'authenticated',
      CUSTOMER_A_ID,
      'SELECT order_number FROM public.orders;',
    );
    expect(ordersA.rows.map((r) => r.order_number)).toEqual(['ALC-20261221-AAAA01']);

    const itemsA = await queryAsRole(
      db,
      'authenticated',
      CUSTOMER_A_ID,
      'SELECT id FROM public.order_items;',
    );
    expect(itemsA.rows.length).toBe(1);

    // Non-admin UPDATE affects 0 rows or throws due to RLS
    const updateRes = await queryAsRole(
      db,
      'authenticated',
      CUSTOMER_A_ID,
      `UPDATE public.store_settings SET flat_shipping_fee_paise = 100 WHERE id = 1 RETURNING flat_shipping_fee_paise;`,
    );
    expect(updateRes.rows.length).toBe(0);

    // Non-admin cannot execute payment RPC
    await expect(
      queryAsRole(
        db,
        'authenticated',
        CUSTOMER_A_ID,
        `SELECT public.process_order_payment('razorpay','evt_x','payment.captured','abc','order_rzp_test_001','pay_x',71900,'INR');`,
      ),
    ).rejects.toThrow();
  });

  it('allows verified admin to read all orders, moderate reviews, and edit shipping settings', async () => {
    const orders = await queryAsRole(db, 'authenticated', ADMIN_ID, 'SELECT id FROM public.orders;');
    expect(orders.rows.length).toBe(2);

    const updated = await queryAsRole<{ flat_shipping_fee_paise: string }>(
      db,
      'authenticated',
      ADMIN_ID,
      `UPDATE public.store_settings SET flat_shipping_fee_paise = 7000 WHERE id = 1 RETURNING flat_shipping_fee_paise;`,
    );
    expect(Number(updated.rows[0]?.flat_shipping_fee_paise)).toBe(7000);

    // Restore default ₹60 shipping
    await queryAsRole(
      db,
      'authenticated',
      ADMIN_ID,
      `UPDATE public.store_settings SET flat_shipping_fee_paise = 6000 WHERE id = 1;`,
    );
  });

  it('processes payment atomically, rejects amount mismatch, stays idempotent, and never goes negative on stock', async () => {
    // 1. Tampered/mismatched amount flags needs_review & does NOT decrement stock
    const mismatchRes = await queryAsRole<{ result: { status: string } }>(
      db,
      'service_role',
      null,
      `SELECT public.process_order_payment(
        'razorpay', 'evt_mismatch_1', 'payment.captured', 'sha_1',
        'order_rzp_test_002', 'pay_bad_1', 100, 'INR'
      ) AS result;`,
    );
    expect(mismatchRes.rows[0]?.result.status).toBe('amount_mismatch');

    const order2Status = await db.query<{ payment_status: string }>(
      `SELECT payment_status FROM public.orders WHERE order_number = 'ALC-20261221-BBBB02';`,
    );
    expect(order2Status.rows[0]?.payment_status).toBe('needs_review');

    // 2. Valid payment marks order paid, decrements stock 50 -> 48, increments promo used_count 0 -> 1
    const paidRes = await queryAsRole<{ result: { status: string } }>(
      db,
      'service_role',
      null,
      `SELECT public.process_order_payment(
        'razorpay', 'evt_paid_1', 'payment.captured', 'sha_2',
        'order_rzp_test_001', 'pay_ok_1', 71900, 'INR'
      ) AS result;`,
    );
    expect(paidRes.rows[0]?.result.status).toBe('paid');

    const stockAfterPaid = await db.query<{ stock_qty: number }>(
      `SELECT stock_qty FROM public.product_variants WHERE id = $1;`,
      [VARIANT_NAT_ID],
    );
    expect(stockAfterPaid.rows[0]?.stock_qty).toBe(48);

    const promoAfterPaid = await db.query<{ used_count: number }>(
      `SELECT used_count FROM public.promotions WHERE id = $1;`,
      [PROMO_FIRST10_ID],
    );
    expect(promoAfterPaid.rows[0]?.used_count).toBe(1);

    // 3. Duplicate webhook does NOT decrement stock again
    const dupRes = await queryAsRole<{ result: { status: string } }>(
      db,
      'service_role',
      null,
      `SELECT public.process_order_payment(
        'razorpay', 'evt_paid_1', 'payment.captured', 'sha_2',
        'order_rzp_test_001', 'pay_ok_1', 71900, 'INR'
      ) AS result;`,
    );
    expect(dupRes.rows[0]?.result.status).toBe('duplicate_webhook');

    const stockAfterDup = await db.query<{ stock_qty: number }>(
      `SELECT stock_qty FROM public.product_variants WHERE id = $1;`,
      [VARIANT_NAT_ID],
    );
    expect(stockAfterDup.rows[0]?.stock_qty).toBe(48);

    // 4. Insufficient stock at capture flags needs_review & stock never goes negative
    await db.query(`UPDATE public.product_variants SET stock_qty = 0 WHERE id = $1;`, [
      VARIANT_BAR_PK3_ID,
    ]);
    await db.exec(
      `UPDATE public.orders SET payment_status = 'pending' WHERE order_number = 'ALC-20261221-BBBB02';`,
    );

    const shortageRes = await queryAsRole<{ result: { status: string } }>(
      db,
      'service_role',
      null,
      `SELECT public.process_order_payment(
        'razorpay', 'evt_shortage_1', 'payment.captured', 'sha_3',
        'order_rzp_test_002', 'pay_short_1', 60900, 'INR'
      ) AS result;`,
    );
    expect(shortageRes.rows[0]?.result.status).toBe('insufficient_stock');

    const barStock = await db.query<{ stock_qty: number }>(
      `SELECT stock_qty FROM public.product_variants WHERE id = $1;`,
      [VARIANT_BAR_PK3_ID],
    );
    expect(barStock.rows[0]?.stock_qty).toBe(0);
  });

  it('supports Cashfree atomic lifecycle: pending -> paid, duplicate ignored, tampered amount, insufficient stock, failed/abandoned/refunded, and contact email', async () => {
    const settingsRes = await db.query<{ support_email: string }>(
      `SELECT support_email FROM public.store_settings WHERE id = 1;`,
    );
    expect(settingsRes.rows[0]?.support_email).toBe('contactalumist@gmail.com');

    // Create a pending Cashfree order for 1x Natural Roll-On (₹399 + ₹60 shipping = ₹459 = 45900 paise)
    await db.exec(`
      INSERT INTO public.orders (
        id, order_number, customer_name, customer_phone,
        shipping_address_line1, shipping_city, shipping_state, shipping_pincode,
        gateway_order_id, subtotal_paise, discount_paise, shipping_paise, tax_paise, total_paise
      ) VALUES (
        '90000000-0000-4000-8000-000000000003',
        'ALC-20261225-CF0001',
        'Cashfree Tester',
        '9898989898',
        '1 Test Street',
        'Mumbai',
        'Maharashtra',
        '400001',
        'ALC-20261225-CF0001',
        39900, 0, 6000, 0, 45900
      );
      INSERT INTO public.order_items (
        order_id, product_id, variant_id, product_name_snapshot, variant_title_snapshot,
        sku_snapshot, quantity, mrp_at_purchase_paise, price_at_purchase_paise, line_total_paise
      ) VALUES (
        '90000000-0000-4000-8000-000000000003',
        '11111111-1111-4111-8111-111111111101',
        '${VARIANT_NAT_ID}',
        'Crystal Roll-On Stick',
        'Natural',
        'ALC-RO-NAT-60',
        1, 49900, 39900, 39900
      );
    `);

    const defaultCheck = await db.query<{ payment_gateway: string; payment_status: string }>(
      `SELECT payment_gateway, payment_status FROM public.orders WHERE order_number = 'ALC-20261225-CF0001';`,
    );
    expect(defaultCheck.rows[0]?.payment_gateway).toBe('razorpay');
    expect(defaultCheck.rows[0]?.payment_status).toBe('pending');

    // Failed webhook transitions pending -> failed
    const failRes = await queryAsRole<{ result: { status: string } }>(
      db,
      'service_role',
      null,
      `SELECT public.mark_order_payment_failed(
        'cashfree', 'cf_evt_fail_1', 'PAYMENT_FAILED_WEBHOOK', 'cf_sha_f1',
        'ALC-20261225-CF0001', 'cf_pay_fail_1', 'Bank declined', 'failed'
      ) AS result;`,
    );
    expect(failRes.rows[0]?.result.status).toBe('failed');

    // Retried payment succeeds (failed -> paid), decrements stock by 1, records cashfree_webhook source
    const stockBefore = (
      await db.query<{ stock_qty: number }>(
        `SELECT stock_qty FROM public.product_variants WHERE id = $1;`,
        [VARIANT_NAT_ID],
      )
    ).rows[0]!.stock_qty;

    const paidRes = await queryAsRole<{ result: { status: string } }>(
      db,
      'service_role',
      null,
      `SELECT public.process_order_payment(
        'cashfree', 'cf_evt_paid_1', 'PAYMENT_SUCCESS_WEBHOOK', 'cf_sha_p1',
        'ALC-20261225-CF0001', 'cf_pay_ok_1', 45900, 'INR'
      ) AS result;`,
    );
    expect(paidRes.rows[0]?.result.status).toBe('paid');

    const stockAfter = (
      await db.query<{ stock_qty: number }>(
        `SELECT stock_qty FROM public.product_variants WHERE id = $1;`,
        [VARIANT_NAT_ID],
      )
    ).rows[0]!.stock_qty;
    expect(stockAfter).toBe(stockBefore - 1);

    // Duplicate Cashfree webhook ignored (stock unchanged)
    const dupRes = await queryAsRole<{ result: { status: string } }>(
      db,
      'service_role',
      null,
      `SELECT public.process_order_payment(
        'cashfree', 'cf_evt_paid_1', 'PAYMENT_SUCCESS_WEBHOOK', 'cf_sha_p1',
        'ALC-20261225-CF0001', 'cf_pay_ok_1', 45900, 'INR'
      ) AS result;`,
    );
    expect(dupRes.rows[0]?.result.status).toBe('duplicate_webhook');
    const stockAfterDup = (
      await db.query<{ stock_qty: number }>(
        `SELECT stock_qty FROM public.product_variants WHERE id = $1;`,
        [VARIANT_NAT_ID],
      )
    ).rows[0]!.stock_qty;
    expect(stockAfterDup).toBe(stockAfter);

    // Refund webhook transitions paid -> refunded
    const refundRes = await queryAsRole<{ result: { status: string } }>(
      db,
      'service_role',
      null,
      `SELECT public.mark_order_refunded(
        'cashfree', 'cf_evt_ref_1', 'REFUND_STATUS_WEBHOOK', 'cf_sha_r1',
        'cf_pay_ok_1', 45900
      ) AS result;`,
    );
    expect(refundRes.rows[0]?.result.status).toBe('refunded');

    // Verify order_events captured source = 'cashfree_webhook'
    const eventsRes = await db.query<{ event_type: string; source: string }>(
      `SELECT event_type, source FROM public.order_events WHERE order_id = '90000000-0000-4000-8000-000000000003' ORDER BY created_at ASC;`,
    );
    expect(eventsRes.rows.every((e) => e.source === 'cashfree_webhook')).toBe(true);
    expect(eventsRes.rows.map((e) => e.event_type)).toEqual([
      'payment_failed',
      'payment_captured',
      'payment_refunded',
    ]);
  });

  it('keeps order_events strictly append-only (blocks UPDATE and DELETE)', async () => {
    await expect(
      db.exec(`UPDATE public.order_events SET message = 'tampered';`),
    ).rejects.toThrow(/append-only/i);

    await expect(db.exec(`DELETE FROM public.order_events;`)).rejects.toThrow(/append-only/i);
  });

  it('handles duplicate & out-of-order courier events and never regresses a delivered order', async () => {
    // Move directly to in_transit
    const scan1 = await queryAsRole<{ result: { status: string; fulfillment_status: string } }>(
      db,
      'service_role',
      null,
      `SELECT public.record_courier_event(
        'AWB100001', 'awb1-in-transit', 'in_transit', 'IN TRANSIT', 'Pune Hub',
        'Arrived at Pune hub', '2026-12-21T10:00:00Z'
      ) AS result;`,
    );
    expect(scan1.rows[0]?.result.fulfillment_status).toBe('in_transit');

    // Duplicate scan ignored
    const dup = await queryAsRole<{ result: { status: string } }>(
      db,
      'service_role',
      null,
      `SELECT public.record_courier_event(
        'AWB100001', 'awb1-in-transit', 'in_transit', 'IN TRANSIT', 'Pune Hub',
        'Arrived at Pune hub', '2026-12-21T10:00:00Z'
      ) AS result;`,
    );
    expect(dup.rows[0]?.result.status).toBe('duplicate_event');

    // Out-of-order earlier scan ('shipped') records event but does NOT regress status
    const outOfOrder = await queryAsRole<{
      result: { status_updated: boolean; fulfillment_status: string };
    }>(
      db,
      'service_role',
      null,
      `SELECT public.record_courier_event(
        'AWB100001', 'awb1-picked-up', 'shipped', 'PICKED UP', 'Mumbai',
        'Picked up from warehouse', '2026-12-21T06:00:00Z'
      ) AS result;`,
    );
    expect(outOfOrder.rows[0]?.result.status_updated).toBe(false);
    expect(outOfOrder.rows[0]?.result.fulfillment_status).toBe('in_transit');

    // Delivered
    const delivered = await queryAsRole<{ result: { fulfillment_status: string } }>(
      db,
      'service_role',
      null,
      `SELECT public.record_courier_event(
        'AWB100001', 'awb1-delivered', 'delivered', 'DELIVERED', 'Bengaluru',
        'Delivered to customer', '2026-12-22T14:00:00Z'
      ) AS result;`,
    );
    expect(delivered.rows[0]?.result.fulfillment_status).toBe('delivered');

    // Attempted regression after delivery ('rto') MUST NOT change fulfillment_status
    const afterDelivered = await queryAsRole<{
      result: { status_updated: boolean; fulfillment_status: string };
    }>(
      db,
      'service_role',
      null,
      `SELECT public.record_courier_event(
        'AWB100001', 'awb1-late-rto', 'rto', 'RTO INITIATED', 'Bengaluru',
        'Late stale RTO ping', '2026-12-22T15:00:00Z'
      ) AS result;`,
    );
    expect(afterDelivered.rows[0]?.result.status_updated).toBe(false);
    expect(afterDelivered.rows[0]?.result.fulfillment_status).toBe('delivered');
  });

  it('enforces Delhi serviceable PIN codes and blocks manual status regressions in PostgreSQL', async () => {
    const countRes = await db.query<{ count: string }>(
      `SELECT count(*)::text AS count FROM public.serviceable_pincodes WHERE is_active = true;`,
    );
    expect(Number(countRes.rows[0]?.count)).toBe(97);

    const servedRes = await db.query<{ pincode: string }>(
      `SELECT pincode FROM public.serviceable_pincodes WHERE pincode = '110001' AND is_active = true;`,
    );
    expect(servedRes.rows).toHaveLength(1);

    const unservedRes = await db.query<{ pincode: string }>(
      `SELECT pincode FROM public.serviceable_pincodes WHERE pincode = '400001' AND is_active = true;`,
    );
    expect(unservedRes.rows).toHaveLength(0);

    // Create a fresh order and test monotonic manual delivery transitions
    await db.exec(`
      INSERT INTO public.orders (
        id, order_number, customer_name, customer_phone,
        shipping_address_line1, shipping_city, shipping_state, shipping_pincode,
        subtotal_paise, discount_paise, shipping_paise, tax_paise, total_paise,
        payment_status
      ) VALUES (
        '90000000-0000-4000-8000-000000000009',
        'ALC-20261227-MAN001',
        'Manual Tester',
        '9876543210',
        '10 Main Road',
        'Locality',
        'Delhi',
        '110001',
        39900, 0, 6000, 0, 45900,
        'paid'
      );
    `);

    const step1 = await queryAsRole<{ result: { status: string; fulfillment_status: string } }>(
      db,
      'service_role',
      null,
      `SELECT public.record_manual_order_status(
        '90000000-0000-4000-8000-000000000009', 'confirmed', 'Verified payment', NULL, NULL, NULL, 'man-1'
      ) AS result;`,
    );
    expect(step1.rows[0]?.result.fulfillment_status).toBe('confirmed');

    // Returned BEFORE Delivered MUST be blocked
    const prematureReturn = await queryAsRole<{ result: { status: string } }>(
      db,
      'service_role',
      null,
      `SELECT public.record_manual_order_status(
        '90000000-0000-4000-8000-000000000009', 'returned', 'Too early', NULL, NULL, NULL, 'man-early-ret'
      ) AS result;`,
    );
    expect(prematureReturn.rows[0]?.result.status).toBe('transition_blocked');

    const step2 = await queryAsRole<{ result: { status: string; fulfillment_status: string } }>(
      db,
      'service_role',
      null,
      `SELECT public.record_manual_order_status(
        '90000000-0000-4000-8000-000000000009', 'delivered', 'Handed over', 'Ravi', '9811112222', '5 PM', 'man-2'
      ) AS result;`,
    );
    expect(step2.rows[0]?.result.fulfillment_status).toBe('delivered');

    // Moving backwards from delivered MUST be blocked
    const stepBack = await queryAsRole<{ result: { status: string } }>(
      db,
      'service_role',
      null,
      `SELECT public.record_manual_order_status(
        '90000000-0000-4000-8000-000000000009', 'packed', 'Oops', NULL, NULL, NULL, 'man-3'
      ) AS result;`,
    );
    expect(stepBack.rows[0]?.result.status).toBe('transition_blocked');

    // Delivered -> Returned IS allowed
    const returnedAfterDelivered = await queryAsRole<{
      result: { status: string; fulfillment_status: string };
    }>(
      db,
      'service_role',
      null,
      `SELECT public.record_manual_order_status(
        '90000000-0000-4000-8000-000000000009', 'returned', 'Item damaged in transit', NULL, NULL, NULL, 'man-4'
      ) AS result;`,
    );
    expect(returnedAfterDelivered.rows[0]?.result.fulfillment_status).toBe('returned');

    // Returned is terminal
    const afterReturned = await queryAsRole<{ result: { status: string } }>(
      db,
      'service_role',
      null,
      `SELECT public.record_manual_order_status(
        '90000000-0000-4000-8000-000000000009', 'delivered', 'Retry', NULL, NULL, NULL, 'man-5'
      ) AS result;`,
    );
    expect(afterReturned.rows[0]?.result.status).toBe('transition_blocked');

    // Cancelled cannot move to Returned
    await db.exec(`
      INSERT INTO public.orders (
        id, order_number, customer_name, customer_phone,
        shipping_address_line1, shipping_city, shipping_state, shipping_pincode,
        subtotal_paise, discount_paise, shipping_paise, tax_paise, total_paise,
        payment_status, fulfillment_status
      ) VALUES (
        '90000000-0000-4000-8000-000000000010',
        'ALC-20261227-CAN001',
        'Cancelled Tester',
        '9876543210',
        '10 Main Road',
        'Locality',
        'Delhi',
        '110001',
        39900, 0, 6000, 0, 45900,
        'paid', 'cancelled'
      );
    `);
    const cancelToReturn = await queryAsRole<{ result: { status: string } }>(
      db,
      'service_role',
      null,
      `SELECT public.record_manual_order_status(
        '90000000-0000-4000-8000-000000000010', 'returned', 'Invalid', NULL, NULL, NULL, 'man-6'
      ) AS result;`,
    );
    expect(cancelToReturn.rows[0]?.result.status).toBe('transition_blocked');

    // Verify notification_logs UNIQUE idempotency_key enforces send-once
    await db.exec(`
      INSERT INTO public.notification_logs (
        order_id, order_number, alert_type, channel, recipient, provider, idempotency_key, status
      ) VALUES (
        '90000000-0000-4000-8000-000000000009', 'ALC-20261227-MAN001', 'order_paid',
        'email', 'contactalumist@gmail.com', 'resend', 'order_paid:90000000-0000-4000-8000-000000000009', 'sent'
      );
    `);
    await expect(
      db.exec(`
        INSERT INTO public.notification_logs (
          order_id, order_number, alert_type, channel, recipient, provider, idempotency_key, status
        ) VALUES (
          '90000000-0000-4000-8000-000000000009', 'ALC-20261227-MAN001', 'order_paid',
          'email', 'contactalumist@gmail.com', 'resend', 'order_paid:90000000-0000-4000-8000-000000000009', 'sent'
        );
      `),
    ).rejects.toThrow();

    // Verify test_alert is permitted in notification_logs with NULL order_id (migration 20261227000005)
    await db.exec(`
      INSERT INTO public.notification_logs (
        order_id, order_number, alert_type, channel, recipient, provider, idempotency_key, status
      ) VALUES (
        NULL, NULL, 'test_alert',
        'email', 'contactalumist@gmail.com', 'resend', 'test_alert:req-00000001', 'sent'
      );
    `);
    const testAlertRow = await db.query<{ alert_type: string; status: string }>(
      `SELECT alert_type, status FROM public.notification_logs WHERE idempotency_key = 'test_alert:req-00000001';`,
    );
    expect(testAlertRow.rows[0]).toEqual({ alert_type: 'test_alert', status: 'sent' });
  });

  it('enforces atomic fixed-window rate limits', async () => {
    const r1 = await queryAsRole<{ result: { allowed: boolean; remaining: number } }>(
      db,
      'service_role',
      null,
      `SELECT public.check_rate_limit('track:ip:127.0.0.1', 60, 2) AS result;`,
    );
    const r2 = await queryAsRole<{ result: { allowed: boolean; remaining: number } }>(
      db,
      'service_role',
      null,
      `SELECT public.check_rate_limit('track:ip:127.0.0.1', 60, 2) AS result;`,
    );
    const r3 = await queryAsRole<{ result: { allowed: boolean; remaining: number } }>(
      db,
      'service_role',
      null,
      `SELECT public.check_rate_limit('track:ip:127.0.0.1', 60, 2) AS result;`,
    );

    expect(r1.rows[0]?.result.allowed).toBe(true);
    expect(r2.rows[0]?.result.allowed).toBe(true);
    expect(r3.rows[0]?.result.allowed).toBe(false);
    expect(r3.rows[0]?.result.remaining).toBe(0);
  });

  it('enforces RLS and source constraints on social_videos (anon reads active only, cannot mutate)', async () => {
    // Upload row without storage_path MUST fail CHECK constraint
    await expect(
      queryAsRole(
        db,
        'authenticated',
        ADMIN_ID,
        `INSERT INTO public.social_videos (source_type, platform, video_url, caption, creator_handle, is_active)
         VALUES ('upload', 'uploaded_video', NULL, 'Invalid upload', '@alumist', false);`,
      ),
    ).rejects.toThrow();

    await queryAsRole(
      db,
      'authenticated',
      ADMIN_ID,
      `INSERT INTO public.social_videos (source_type, platform, video_url, caption, creator_handle, is_active)
       VALUES ('url', 'youtube_short', 'https://www.youtube.com/shorts/dQw4w9WgXcQ', 'Active short', '@alumist', true);`,
    );
    await queryAsRole(
      db,
      'authenticated',
      ADMIN_ID,
      `INSERT INTO public.social_videos (source_type, platform, storage_path, caption, creator_handle, is_active)
       VALUES ('upload', 'uploaded_video', 'reels/sample.mp4', 'Hidden upload', '@alumist', false);`,
    );

    const anonRows = await queryAsRole<{ caption: string }>(
      db,
      'anon',
      null,
      `SELECT caption FROM public.social_videos;`,
    );
    expect(anonRows.rows.map((r) => r.caption)).toEqual(['Active short']);

    await expect(
      execAsRole(
        db,
        'anon',
        null,
        `INSERT INTO public.social_videos (source_type, platform, video_url) VALUES ('url', 'instagram_reel', 'https://www.instagram.com/reel/ABC/');`,
      ),
    ).rejects.toThrow();

    const adminRows = await queryAsRole<{ caption: string }>(
      db,
      'authenticated',
      ADMIN_ID,
      `SELECT caption FROM public.social_videos ORDER BY caption ASC;`,
    );
    expect(adminRows.rows.map((r) => r.caption)).toEqual(['Active short', 'Hidden upload']);
  });
});
