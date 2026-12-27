import { NextResponse } from 'next/server';
import {
  calculateOrderTotals,
  guestCheckoutSchema,
  UNSERVED_PIN_MESSAGE,
  type ApplicablePromotion,
  type ProductVariantRow,
  type PromotionRow,
  type StoreSettingsRow,
} from '@alcamist/shared';
import { generateOrderNumber } from '@alcamist/shared/server';
import { getActivePaymentGateway, hasActiveGatewayEnv } from '@/lib/payments';
import { enforceRateLimit, getClientIp } from '@/lib/rate-limit';
import { createServiceSupabaseClient, hasServiceRoleEnv } from '@/lib/supabase/server';

export async function POST(request: Request) {
  const ip = getClientIp(request);
  const limit = await enforceRateLimit(`checkout:${ip}`, 60, 10);
  if (!limit.allowed) {
    return NextResponse.json(
      { error: 'Too many checkout attempts. Please wait a minute and try again.' },
      { status: 429 },
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON request body.' }, { status: 400 });
  }

  const parsed = guestCheckoutSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error: 'Please review your shipping details.',
        fieldErrors: parsed.error.flatten().fieldErrors,
      },
      { status: 400 },
    );
  }

  if (!hasServiceRoleEnv() || !hasActiveGatewayEnv()) {
    return NextResponse.json(
      {
        error: 'Online checkout is not configured yet. Please try again later.',
      },
      { status: 503 },
    );
  }

  const input = parsed.data;
  const supabase = createServiceSupabaseClient();

  // Enforce serviceable PIN code allowlist strictly server-side before creating any order
  const { data: serviceablePin } = await supabase
    .from('serviceable_pincodes')
    .select('pincode')
    .eq('pincode', input.pincode)
    .eq('is_active', true)
    .maybeSingle();

  if (!serviceablePin) {
    return NextResponse.json(
      {
        error: UNSERVED_PIN_MESSAGE,
        fieldErrors: { pincode: [UNSERVED_PIN_MESSAGE] },
      },
      { status: 422 },
    );
  }

  // Deduplicate requested quantities per variant
  const qtyByVariant = new Map<string, number>();
  for (const item of input.items) {
    qtyByVariant.set(item.variantId, (qtyByVariant.get(item.variantId) ?? 0) + item.quantity);
  }
  const variantIds = Array.from(qtyByVariant.keys());

  // Re-fetch authoritative prices, stock, store settings, and promo from DB
  const [
    { data: settingsRow, error: settingsErr },
    { data: variantRows, error: variantsErr },
  ] = await Promise.all([
    supabase.from('store_settings').select('*').eq('id', 1).single(),
    supabase
      .from('product_variants')
      .select('*, products!inner(id, name, is_active)')
      .in('id', variantIds)
      .eq('is_active', true),
  ]);

  if (settingsErr || !settingsRow) {
    return NextResponse.json({ error: 'Could not load store shipping settings.' }, { status: 500 });
  }
  if (variantsErr || !variantRows || variantRows.length !== variantIds.length) {
    return NextResponse.json(
      { error: 'One or more items in your bag are no longer available.' },
      { status: 400 },
    );
  }

  const settings = settingsRow as StoreSettingsRow;
  type VariantWithProduct = ProductVariantRow & {
    products: { id: string; name: string; is_active: boolean };
  };
  const variants = variantRows as unknown as VariantWithProduct[];

  for (const variant of variants) {
    if (!variant.products?.is_active) {
      return NextResponse.json(
        { error: `${variant.products?.name ?? 'Item'} is currently unavailable.` },
        { status: 400 },
      );
    }
    const requested = qtyByVariant.get(variant.id) ?? 0;
    if (requested > variant.stock_qty) {
      return NextResponse.json(
        {
          error: `Only ${variant.stock_qty} left for ${variant.products.name} (${variant.title}).`,
        },
        { status: 409 },
      );
    }
  }

  // Optional promo code validated strictly server-side
  let applicablePromo: ApplicablePromotion | null = null;
  let promoId: string | null = null;
  let promoCode: string | null = null;

  if (input.promoCode) {
    const { data: promoRow } = await supabase
      .from('promotions')
      .select('*')
      .eq('code', input.promoCode)
      .eq('is_active', true)
      .maybeSingle();

    if (!promoRow) {
      return NextResponse.json({ error: 'Promo code is invalid or inactive.' }, { status: 400 });
    }

    const promo = promoRow as PromotionRow;
    const now = Date.now();
    if (promo.starts_at && new Date(promo.starts_at).getTime() > now) {
      return NextResponse.json({ error: 'Promo code is not active yet.' }, { status: 400 });
    }
    if (promo.ends_at && new Date(promo.ends_at).getTime() <= now) {
      return NextResponse.json({ error: 'Promo code has expired.' }, { status: 400 });
    }
    if (promo.usage_limit !== null && promo.used_count >= promo.usage_limit) {
      return NextResponse.json({ error: 'Promo code usage limit reached.' }, { status: 400 });
    }

    applicablePromo = {
      id: promo.id,
      code: promo.code,
      discountType: promo.discount_type,
      discountValue: Number(promo.discount_value),
      minOrderPaise: Number(promo.min_order_paise),
      maxDiscountPaise: promo.max_discount_paise !== null ? Number(promo.max_discount_paise) : null,
    };
    promoId = promo.id;
    promoCode = promo.code;
  }

  const pricingItems = variants.map((v) => ({
    variantId: v.id,
    unitPricePaise: Number(v.price_paise),
    mrpPaise: Number(v.mrp_paise),
    quantity: qtyByVariant.get(v.id) ?? 0,
  }));

  const totals = calculateOrderTotals({
    items: pricingItems,
    promotion: applicablePromo,
    shipping: {
      freeShippingThresholdPaise: Number(settings.free_shipping_threshold_paise),
      flatShippingFeePaise: Number(settings.flat_shipping_fee_paise),
    },
    tax: {
      taxEnabled: settings.tax_enabled,
      taxRateBps: settings.tax_rate_bps,
      taxInclusive: settings.tax_inclusive,
    },
  });

  if (totals.discountPaise === 0) {
    promoId = null;
    promoCode = null;
  }

  const orderNumber = generateOrderNumber();
  const siteUrl = (
    process.env.NEXT_PUBLIC_SITE_URL || new URL(request.url).origin
  ).replace(/\/$/, '');

  let gatewayResult;
  try {
    const gateway = getActivePaymentGateway();
    gatewayResult = await gateway.createOrder({
      orderNumber,
      amountPaise: totals.totalPaise,
      currency: 'INR',
      customerName: input.customerName,
      customerPhone: input.customerPhone,
      returnUrl: `${siteUrl}/order-success?order={order_id}`,
      notifyUrl: `${siteUrl}/api/webhooks/${gateway.name}`,
      notes: {
        order_number: orderNumber,
        phone: input.customerPhone,
      },
    });
  } catch (err) {
    console.error('[checkout] Gateway error:', err);
    return NextResponse.json(
      { error: 'Unable to initiate payment right now. Please try again.' },
      { status: 502 },
    );
  }

  // Persist pending order + item snapshots
  const { data: orderRow, error: orderErr } = await supabase
    .from('orders')
    .insert({
      order_number: orderNumber,
      customer_name: input.customerName,
      customer_phone: input.customerPhone,
      shipping_address_line1: input.addressLine1,
      shipping_address_line2: input.addressLine2 || null,
      shipping_city: input.city,
      shipping_state: input.state,
      shipping_pincode: input.pincode,
      payment_gateway: gatewayResult.gateway,
      payment_status: 'pending',
      fulfillment_status: 'unfulfilled',
      gateway_order_id: gatewayResult.gatewayOrderId,
      currency: 'INR',
      subtotal_paise: totals.subtotalPaise,
      discount_paise: totals.discountPaise,
      shipping_paise: totals.shippingPaise,
      tax_paise: totals.taxPaise,
      total_paise: totals.totalPaise,
      applied_promotion_id: promoId,
      applied_promotion_code: promoCode,
    })
    .select('id, order_number')
    .single();

  if (orderErr || !orderRow) {
    console.error('[checkout] Order insert error:', orderErr);
    return NextResponse.json({ error: 'Could not save order record.' }, { status: 500 });
  }

  const itemsPayload = variants.map((v) => {
    const qty = qtyByVariant.get(v.id) ?? 0;
    const unitPrice = Number(v.price_paise);
    return {
      order_id: orderRow.id,
      product_id: v.product_id,
      variant_id: v.id,
      product_name_snapshot: v.products.name,
      variant_title_snapshot: v.title,
      sku_snapshot: v.sku,
      quantity: qty,
      mrp_at_purchase_paise: Number(v.mrp_paise),
      price_at_purchase_paise: unitPrice,
      line_total_paise: unitPrice * qty,
    };
  });

  const { error: itemsErr } = await supabase.from('order_items').insert(itemsPayload);
  if (itemsErr) {
    console.error('[checkout] Order items insert error:', itemsErr);
    return NextResponse.json({ error: 'Could not save order items.' }, { status: 500 });
  }

  await supabase.from('order_events').insert({
    order_id: orderRow.id,
    event_type: 'order_created',
    source: 'storefront',
    status_from: null,
    status_to: 'pending',
    message: 'Order initiated and awaiting prepaid payment confirmation.',
    event_key: `order_created:${orderRow.id}`,
    metadata: {
      gateway: gatewayResult.gateway,
      provider_reference_id: gatewayResult.providerReferenceId ?? null,
    },
  });

  return NextResponse.json({
    orderNumber: orderRow.order_number,
    gateway: gatewayResult.gateway,
    gatewayOrderId: gatewayResult.gatewayOrderId,
    paymentSessionId: gatewayResult.paymentSessionId,
    checkoutMode: gatewayResult.checkoutMode,
    amountPaise: gatewayResult.amountPaise,
    currency: gatewayResult.currency,
    publicCheckoutKey: gatewayResult.publicCheckoutKey,
    totals,
  });
}
