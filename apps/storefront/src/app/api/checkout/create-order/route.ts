import { NextResponse } from 'next/server';
import {
  calculateOrderTotals,
  guestCheckoutSchema,
  isVariantAllowedForSlot,
  splitPaiseAcrossItems,
  UNSERVED_PIN_MESSAGE,
  type ApplicablePromotion,
  type ComboOfferRow,
  type FestivalOfferRow,
  type ProductVariantRow,
  type PromotionRow,
  type StoreSettingsRow,
} from '@alcamist/shared';
import { generateOrderNumber } from '@alcamist/shared/server';
import { getActivePaymentGateway, hasActiveGatewayEnv } from '@/lib/payments';
import { enforceRateLimit, getClientIp } from '@/lib/rate-limit';
import { createServiceSupabaseClient, hasServiceRoleEnv } from '@/lib/supabase/server';

export const dynamic = 'force-dynamic';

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

  // Deduplicate requested quantities across regular items AND combo selections
  const regularQtyByVariant = new Map<string, number>();
  for (const item of input.items) {
    regularQtyByVariant.set(
      item.variantId,
      (regularQtyByVariant.get(item.variantId) ?? 0) + item.quantity,
    );
  }

  const allVariantIdSet = new Set<string>(regularQtyByVariant.keys());
  const requestedComboIds = new Set<string>();
  for (const combo of input.combos) {
    requestedComboIds.add(combo.comboId);
    for (const variantId of combo.selectedVariantIds) {
      allVariantIdSet.add(variantId);
    }
  }
  const variantIds = Array.from(allVariantIdSet);
  const comboIds = Array.from(requestedComboIds);

  // Batch PIN check, authoritative pricing/stock, store settings, optional promo, and festival combos
  // into a single parallel round trip with minimal column projections.
  const [
    { data: serviceablePin },
    { data: settingsRow, error: settingsErr },
    { data: variantRows, error: variantsErr },
    promoQueryResult,
    festivalOfferResult,
    comboRowsResult,
  ] = await Promise.all([
    supabase
      .from('serviceable_pincodes')
      .select('pincode')
      .eq('pincode', input.pincode)
      .eq('is_active', true)
      .maybeSingle(),
    supabase
      .from('store_settings')
      .select('free_shipping_threshold_paise, flat_shipping_fee_paise, tax_enabled, tax_rate_bps, tax_inclusive')
      .eq('id', 1)
      .single(),
    supabase
      .from('product_variants')
      .select('id, product_id, sku, title, pack_quantity, mrp_paise, price_paise, stock_qty, is_active, products!inner(id, name, category, is_active)')
      .in('id', variantIds)
      .eq('is_active', true),
    input.promoCode
      ? supabase
          .from('promotions')
          .select('id, code, discount_type, discount_value, min_order_paise, max_discount_paise, usage_limit, used_count, starts_at, ends_at')
          .eq('code', input.promoCode)
          .eq('is_active', true)
          .maybeSingle()
      : Promise.resolve({ data: null }),
    comboIds.length > 0
      ? supabase
          .from('festival_offers')
          .select('id, festival_name, is_active, ends_at')
          .eq('id', 1)
          .maybeSingle()
      : Promise.resolve({ data: null }),
    comboIds.length > 0
      ? supabase
          .from('combo_offers')
          .select('id, slug, title, combo_price_paise, slots, is_active')
          .in('id', comboIds)
          .eq('is_active', true)
      : Promise.resolve({ data: [] }),
  ]);

  // Enforce serviceable PIN code allowlist strictly server-side before creating any order
  if (!serviceablePin) {
    return NextResponse.json(
      {
        error: UNSERVED_PIN_MESSAGE,
        fieldErrors: { pincode: [UNSERVED_PIN_MESSAGE] },
      },
      { status: 422 },
    );
  }

  if (settingsErr || !settingsRow) {
    return NextResponse.json({ error: 'Could not load store shipping settings.' }, { status: 500 });
  }
  if (variantsErr || !variantRows || variantRows.length !== variantIds.length) {
    return NextResponse.json(
      { error: 'One or more items in your bag are no longer available.' },
      { status: 400 },
    );
  }

  const settings = settingsRow as Pick<
    StoreSettingsRow,
    'free_shipping_threshold_paise' | 'flat_shipping_fee_paise' | 'tax_enabled' | 'tax_rate_bps' | 'tax_inclusive'
  >;
  type VariantWithProduct = Pick<
    ProductVariantRow,
    'id' | 'product_id' | 'sku' | 'title' | 'pack_quantity' | 'mrp_paise' | 'price_paise' | 'stock_qty' | 'is_active'
  > & {
    products: { id: string; name: string; category: string; is_active: boolean };
  };
  const variants = variantRows as unknown as VariantWithProduct[];
  const variantById = new Map(variants.map((v) => [v.id, v]));

  // Validate festival combos strictly server-side (never trusting client combo prices or slots)
  const resolvedOrderItems: Array<{
    product_id: string;
    variant_id: string;
    product_name_snapshot: string;
    variant_title_snapshot: string;
    sku_snapshot: string;
    quantity: number;
    mrp_at_purchase_paise: number;
    price_at_purchase_paise: number;
    line_total_paise: number;
  }> = [];
  const totalDemandByVariant = new Map<string, number>(regularQtyByVariant);

  for (const [variantId, qty] of regularQtyByVariant.entries()) {
    const variant = variantById.get(variantId)!;
    resolvedOrderItems.push({
      product_id: variant.product_id,
      variant_id: variant.id,
      product_name_snapshot: variant.products.name,
      variant_title_snapshot: variant.title,
      sku_snapshot: variant.sku,
      quantity: qty,
      mrp_at_purchase_paise: Number(variant.mrp_paise),
      price_at_purchase_paise: Number(variant.price_paise),
      line_total_paise: Number(variant.price_paise) * qty,
    });
  }

  if (input.combos.length > 0) {
    const festivalOffer = festivalOfferResult.data as Pick<
      FestivalOfferRow,
      'id' | 'festival_name' | 'is_active' | 'ends_at'
    > | null;
    if (
      !festivalOffer ||
      !festivalOffer.is_active ||
      (festivalOffer.ends_at && new Date(festivalOffer.ends_at).getTime() <= Date.now())
    ) {
      return NextResponse.json(
        { error: 'The festival combo offer is no longer active. Please remove combo items and try again.' },
        { status: 400 },
      );
    }

    const comboRows = (comboRowsResult.data ?? []) as Pick<
      ComboOfferRow,
      'id' | 'slug' | 'title' | 'combo_price_paise' | 'slots' | 'is_active'
    >[];
    const comboById = new Map(comboRows.map((c) => [c.id, c]));

    for (const comboInput of input.combos) {
      const combo = comboById.get(comboInput.comboId);
      if (!combo || !combo.is_active) {
        return NextResponse.json(
          { error: 'One of the selected combo offers is no longer available.' },
          { status: 400 },
        );
      }
      if (!Array.isArray(combo.slots) || comboInput.selectedVariantIds.length !== combo.slots.length) {
        return NextResponse.json(
          { error: `Invalid item selection for ${combo.title}.` },
          { status: 400 },
        );
      }

      const unitPrices = splitPaiseAcrossItems(Number(combo.combo_price_paise), combo.slots.length);
      for (let i = 0; i < combo.slots.length; i++) {
        const slot = combo.slots[i]!;
        const variantId = comboInput.selectedVariantIds[i]!;
        const variant = variantById.get(variantId);
        if (
          !variant ||
          !variant.products?.is_active ||
          !isVariantAllowedForSlot(
            {
              category: variant.products.category,
              pack_quantity: variant.pack_quantity,
              is_active: variant.is_active,
            },
            slot,
          )
        ) {
          return NextResponse.json(
            { error: `Selected item is not eligible for "${slot.label}" in ${combo.title}.` },
            { status: 400 },
          );
        }
        totalDemandByVariant.set(
          variant.id,
          (totalDemandByVariant.get(variant.id) ?? 0) + comboInput.quantity,
        );
        const unitPrice = unitPrices[i]!;
        resolvedOrderItems.push({
          product_id: variant.product_id,
          variant_id: variant.id,
          product_name_snapshot: `${variant.products.name} (${combo.title})`,
          variant_title_snapshot: variant.title,
          sku_snapshot: variant.sku,
          quantity: comboInput.quantity,
          mrp_at_purchase_paise: Number(variant.mrp_paise),
          price_at_purchase_paise: unitPrice,
          line_total_paise: unitPrice * comboInput.quantity,
        });
      }
    }
  }

  for (const variant of variants) {
    if (!variant.products?.is_active) {
      return NextResponse.json(
        { error: `${variant.products?.name ?? 'Item'} is currently unavailable.` },
        { status: 400 },
      );
    }
    const requested = totalDemandByVariant.get(variant.id) ?? 0;
    if (requested > variant.stock_qty) {
      return NextResponse.json(
        {
          error: `Only ${variant.stock_qty} left for ${variant.products.name} (${variant.title}).`,
        },
        { status: 409 },
      );
    }
  }

  // Optional promo code validated strictly server-side from batched lookup
  let applicablePromo: ApplicablePromotion | null = null;
  let promoId: string | null = null;
  let promoCode: string | null = null;

  if (input.promoCode) {
    const promoRow = promoQueryResult.data;

    if (!promoRow) {
      return NextResponse.json({ error: 'Promo code is invalid or inactive.' }, { status: 400 });
    }

    const promo = promoRow as Pick<
      PromotionRow,
      | 'id'
      | 'code'
      | 'discount_type'
      | 'discount_value'
      | 'min_order_paise'
      | 'max_discount_paise'
      | 'usage_limit'
      | 'used_count'
      | 'starts_at'
      | 'ends_at'
    >;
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

  const pricingItems = resolvedOrderItems.map((line) => ({
    variantId: line.variant_id,
    unitPricePaise: line.price_at_purchase_paise,
    mrpPaise: line.mrp_at_purchase_paise,
    quantity: line.quantity,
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

  const itemsPayload = resolvedOrderItems.map((line) => ({
    order_id: orderRow.id,
    ...line,
  }));

  // Persist item snapshots and initial order event in parallel
  const [{ error: itemsErr }] = await Promise.all([
    supabase.from('order_items').insert(itemsPayload),
    supabase.from('order_events').insert({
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
    }),
  ]);

  if (itemsErr) {
    console.error('[checkout] Order items insert error:', itemsErr);
    return NextResponse.json({ error: 'Could not save order items.' }, { status: 500 });
  }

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
