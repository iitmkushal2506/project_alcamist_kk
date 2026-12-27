'use server';

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import {
  adminPromotionSchema,
  adminStoreSettingsSchema,
  deliveryDetailsSchema,
  manualDeliveryStatusSchema,
  mapCourierCheckpointToStatus,
  parsePincodeBulkInput,
  STORAGE_BUCKET_PRODUCT_IMAGES,
} from '@alcamist/shared';
import { createAdminAuthServerClient, createAdminServiceClient, requireAdminOrThrow } from '@/lib/auth';
import { getShippingProvider } from '@/lib/shipping/shiprocket';

export async function signOutAction() {
  const supabase = await createAdminAuthServerClient();
  await supabase.auth.signOut();
  redirect('/login');
}

export async function updateStoreSettingsAction(formData: FormData) {
  await requireAdminOrThrow();

  const thresholdRupees = Number(formData.get('freeShippingThresholdRupees') ?? 699);
  const feeRupees = Number(formData.get('flatShippingFeeRupees') ?? 60);
  const taxRatePercent = Number(formData.get('taxRatePercent') ?? 0);

  const parsed = adminStoreSettingsSchema.safeParse({
    freeShippingThresholdPaise: Math.round(thresholdRupees * 100),
    flatShippingFeePaise: Math.round(feeRupees * 100),
    taxEnabled: formData.get('taxEnabled') === 'on',
    taxLabel: String(formData.get('taxLabel') ?? '').trim() || null,
    taxRateBps: Math.round(taxRatePercent * 100),
    taxInclusive: formData.get('taxInclusive') === 'on',
    sellerLegalName: String(formData.get('sellerLegalName') ?? ''),
    sellerAddress: String(formData.get('sellerAddress') ?? ''),
    supportPhone: String(formData.get('supportPhone') ?? ''),
    supportEmail: String(formData.get('supportEmail') ?? 'contactalumist@gmail.com'),
    grievanceOfficerName: String(formData.get('grievanceOfficerName') ?? ''),
    grievanceOfficerContact: String(formData.get('grievanceOfficerContact') ?? ''),
  });

  if (!parsed.success) {
    throw new Error('Invalid store settings values.');
  }

  const supabase = createAdminServiceClient();
  const { error } = await supabase
    .from('store_settings')
    .update({
      free_shipping_threshold_paise: parsed.data.freeShippingThresholdPaise,
      flat_shipping_fee_paise: parsed.data.flatShippingFeePaise,
      tax_enabled: parsed.data.taxEnabled,
      tax_label: parsed.data.taxLabel,
      tax_rate_bps: parsed.data.taxRateBps,
      tax_inclusive: parsed.data.taxInclusive,
      seller_legal_name: parsed.data.sellerLegalName,
      seller_address: parsed.data.sellerAddress,
      support_phone: parsed.data.supportPhone,
      support_email: parsed.data.supportEmail,
      grievance_officer_name: parsed.data.grievanceOfficerName,
      grievance_officer_contact: parsed.data.grievanceOfficerContact,
    })
    .eq('id', 1);

  if (error) throw new Error(error.message);
  revalidatePath('/settings');
}

export async function updateVariantInventoryAction(formData: FormData) {
  await requireAdminOrThrow();

  const variantId = String(formData.get('variantId') ?? '');
  const stockQty = Number(formData.get('stockQty') ?? 0);
  const priceRupees = Number(formData.get('priceRupees') ?? 0);
  const mrpRupees = Number(formData.get('mrpRupees') ?? 0);

  if (!variantId || !Number.isInteger(stockQty) || stockQty < 0 || priceRupees <= 0 || mrpRupees < priceRupees) {
    throw new Error('Invalid inventory or pricing values.');
  }

  const supabase = createAdminServiceClient();
  const { error } = await supabase
    .from('product_variants')
    .update({
      stock_qty: stockQty,
      price_paise: Math.round(priceRupees * 100),
      mrp_paise: Math.round(mrpRupees * 100),
    })
    .eq('id', variantId);

  if (error) throw new Error(error.message);
  revalidatePath('/products');
}

export async function toggleProductActiveAction(formData: FormData) {
  await requireAdminOrThrow();
  const productId = String(formData.get('productId') ?? '');
  const nextActive = formData.get('nextActive') === 'true';

  const supabase = createAdminServiceClient();
  const { error } = await supabase
    .from('products')
    .update({ is_active: nextActive })
    .eq('id', productId);

  if (error) throw new Error(error.message);
  revalidatePath('/products');
}

export async function uploadProductImageAction(formData: FormData) {
  await requireAdminOrThrow();
  const productId = String(formData.get('productId') ?? '');
  const altText = String(formData.get('altText') ?? '').trim();
  const file = formData.get('image');

  if (!productId || !(file instanceof File) || file.size === 0) {
    throw new Error('Select a valid image file.');
  }
  if (file.size > 5 * 1024 * 1024) {
    throw new Error('Image must be smaller than 5 MB.');
  }

  const ext = (file.name.split('.').pop() || 'webp').replace(/[^a-z0-9]/gi, '').toLowerCase();
  const storagePath = `products/${productId}/${Date.now()}.${ext}`;

  const supabase = createAdminServiceClient();
  const { error: uploadErr } = await supabase.storage
    .from(STORAGE_BUCKET_PRODUCT_IMAGES)
    .upload(storagePath, file, { contentType: file.type, upsert: false });

  if (uploadErr) throw new Error(uploadErr.message);

  const { error: dbErr } = await supabase.from('product_images').insert({
    product_id: productId,
    storage_path: storagePath,
    alt_text: altText || 'ALUMIST product image',
    is_primary: false,
  });

  if (dbErr) throw new Error(dbErr.message);
  revalidatePath('/products');
}

export async function moderateReviewAction(formData: FormData) {
  await requireAdminOrThrow();
  const reviewId = String(formData.get('reviewId') ?? '');
  const decision = String(formData.get('decision') ?? '');

  if (!reviewId || !['approved', 'rejected', 'delete'].includes(decision)) {
    throw new Error('Invalid review moderation action.');
  }

  const supabase = createAdminServiceClient();
  if (decision === 'delete') {
    const { error } = await supabase.from('reviews').delete().eq('id', reviewId);
    if (error) throw new Error(error.message);
  } else {
    const { error } = await supabase.from('reviews').update({ status: decision }).eq('id', reviewId);
    if (error) throw new Error(error.message);
  }
  revalidatePath('/reviews');
  revalidatePath('/');
}

export async function createPromotionAction(formData: FormData) {
  await requireAdminOrThrow();

  const rawType = String(formData.get('discountType') ?? 'info_only');
  const rawValue = Number(formData.get('discountValue') ?? 0);
  const parsed = adminPromotionSchema.safeParse({
    code: String(formData.get('code') ?? '').trim() || null,
    title: String(formData.get('title') ?? ''),
    announcementText: String(formData.get('announcementText') ?? '').trim() || null,
    discountType: rawType,
    discountValue: rawType === 'fixed_paise' ? Math.round(rawValue * 100) : Math.round(rawValue),
    minOrderPaise: Math.round(Number(formData.get('minOrderRupees') ?? 0) * 100),
    maxDiscountPaise: formData.get('maxDiscountRupees')
      ? Math.round(Number(formData.get('maxDiscountRupees')) * 100)
      : null,
    usageLimit: null,
    showInAnnouncementBar: formData.get('showInAnnouncementBar') === 'on',
    isActive: formData.get('isActive') === 'on',
    startsAt: null,
    endsAt: null,
  });

  if (!parsed.success) throw new Error('Invalid promotion fields.');

  const supabase = createAdminServiceClient();
  const { error } = await supabase.from('promotions').insert({
    code: parsed.data.code,
    title: parsed.data.title,
    announcement_text: parsed.data.announcementText,
    discount_type: parsed.data.discountType,
    discount_value: parsed.data.discountValue,
    min_order_paise: parsed.data.minOrderPaise,
    max_discount_paise: parsed.data.maxDiscountPaise,
    show_in_announcement_bar: parsed.data.showInAnnouncementBar,
    is_active: parsed.data.isActive,
  });

  if (error) throw new Error(error.message);
  revalidatePath('/promotions');
}

export async function togglePromotionActiveAction(formData: FormData) {
  await requireAdminOrThrow();
  const id = String(formData.get('id') ?? '');
  const nextActive = formData.get('nextActive') === 'true';

  const supabase = createAdminServiceClient();
  const { error } = await supabase.from('promotions').update({ is_active: nextActive }).eq('id', id);
  if (error) throw new Error(error.message);
  revalidatePath('/promotions');
}

export async function createShipmentAwbAction(formData: FormData) {
  await requireAdminOrThrow();
  const orderId = String(formData.get('orderId') ?? '');
  if (!orderId) throw new Error('Missing orderId.');

  const supabase = createAdminServiceClient();
  const { data: order } = await supabase
    .from('orders')
    .select('*, order_items(*)')
    .eq('id', orderId)
    .single();

  if (!order) throw new Error('Order not found.');

  const { provider, isMock } = getShippingProvider();
  const items = (order.order_items ?? []) as Array<{
    product_name_snapshot: string;
    sku_snapshot: string;
    quantity: number;
    price_at_purchase_paise: number;
  }>;

  const shipment = await provider.createShipmentAndAwb({
    orderNumber: order.order_number,
    orderDateIso: order.created_at,
    customerName: order.customer_name,
    customerPhone: order.customer_phone,
    addressLine1: order.shipping_address_line1,
    addressLine2: order.shipping_address_line2 ?? undefined,
    city: order.shipping_city,
    state: order.shipping_state,
    pincode: order.shipping_pincode,
    subtotalPaise: Number(order.subtotal_paise),
    weightKg: 0.35,
    lengthCm: 15,
    breadthCm: 10,
    heightCm: 8,
    items: items.map((i) => ({
      name: i.product_name_snapshot,
      sku: i.sku_snapshot,
      units: i.quantity,
      sellingPriceRupees: Number((i.price_at_purchase_paise / 100).toFixed(2)),
    })),
  });

  const { error: updateErr } = await supabase
    .from('orders')
    .update({
      awb_tracking_code: shipment.awbCode,
      courier_name: shipment.courierName,
      shiprocket_order_id: shipment.providerOrderId,
      shiprocket_shipment_id: shipment.shipmentId,
      label_url: shipment.labelUrl,
      fulfillment_status: 'shipped',
      shipped_at: new Date().toISOString(),
    })
    .eq('id', orderId);

  if (updateErr) throw new Error(updateErr.message);

  await supabase.from('order_events').insert({
    order_id: orderId,
    event_type: 'awb_created',
    source: 'admin',
    status_from: order.fulfillment_status,
    status_to: 'shipped',
    message: `${isMock ? '[MOCK] ' : ''}AWB ${shipment.awbCode} generated via ${shipment.courierName}.`,
    courier_checkpoint: 'PICKED UP',
    event_key: `awb_created:${orderId}:${shipment.awbCode}`,
  });

  revalidatePath('/orders');
  revalidatePath('/');
}

export async function syncOrderTrackingAction(formData: FormData) {
  await requireAdminOrThrow();
  const awbCode = String(formData.get('awbCode') ?? '').trim();
  if (!awbCode) throw new Error('Order has no AWB code yet.');

  const { provider, isMock } = getShippingProvider();
  const events = await provider.fetchTracking(awbCode);
  const supabase = createAdminServiceClient();

  for (const event of events) {
    const mapped = mapCourierCheckpointToStatus(event.checkpoint);
    if (!mapped) continue;
    await supabase.rpc('record_courier_event', {
      p_awb_tracking_code: awbCode,
      p_event_key: event.eventKey,
      p_mapped_status: mapped,
      p_checkpoint: event.checkpoint.toUpperCase(),
      p_location: event.location,
      p_message: `${isMock ? '[MOCK SYNC] ' : ''}${event.message}`,
      p_occurred_at: event.occurredAtIso,
      p_source: 'admin',
      p_metadata: { mock: isMock },
    });
  }

  revalidatePath('/orders');
}

export async function recordManualDeliveryStatusAction(formData: FormData) {
  await requireAdminOrThrow();
  const awbCode = String(formData.get('awbCode') ?? '').trim();
  const status = String(formData.get('status') ?? '');
  if (!awbCode || !['delivered', 'rto', 'out_for_delivery', 'in_transit'].includes(status)) {
    throw new Error('Invalid manual status update.');
  }

  const supabase = createAdminServiceClient();
  const { error } = await supabase.rpc('record_courier_event', {
    p_awb_tracking_code: awbCode,
    p_event_key: `admin:${awbCode}:${status}:${Date.now()}`,
    p_mapped_status: status,
    p_checkpoint: status.replaceAll('_', ' ').toUpperCase(),
    p_location: null,
    p_message: `Status manually marked as ${status.replaceAll('_', ' ')} by admin.`,
    p_occurred_at: new Date().toISOString(),
    p_source: 'admin',
    p_metadata: { manual: true },
  });

  if (error) throw new Error(error.message);
  revalidatePath('/orders');
  revalidatePath('/');
}

export async function updateManualOrderStatusAction(formData: FormData) {
  await requireAdminOrThrow();
  const orderId = String(formData.get('orderId') ?? '').trim();
  const rawStatus = String(formData.get('status') ?? '').trim();
  const note = String(formData.get('note') ?? '').trim();

  const parsedStatus = manualDeliveryStatusSchema.safeParse(rawStatus);
  if (!orderId || !parsedStatus.success) {
    throw new Error('Invalid delivery status update.');
  }

  const supabase = createAdminServiceClient();
  const { data, error } = await supabase.rpc('record_manual_order_status', {
    p_order_id: orderId,
    p_next_status: parsedStatus.data,
    p_note: note || null,
    p_delivery_person_name: null,
    p_delivery_person_phone: null,
    p_expected_delivery_time: null,
    p_event_key: `manual:${orderId}:${parsedStatus.data}:${Date.now()}`,
  });

  if (error) throw new Error(error.message);
  const result = (data ?? {}) as { status?: string };
  if (result.status === 'transition_blocked') {
    throw new Error('Order cannot move backwards from its current status.');
  }

  revalidatePath('/orders');
  revalidatePath('/');
}

export async function updateDeliveryDetailsAction(formData: FormData) {
  await requireAdminOrThrow();
  const parsed = deliveryDetailsSchema.safeParse({
    orderId: String(formData.get('orderId') ?? '').trim(),
    deliveryPersonName: String(formData.get('deliveryPersonName') ?? ''),
    deliveryPersonPhone: String(formData.get('deliveryPersonPhone') ?? ''),
    expectedDeliveryTime: String(formData.get('expectedDeliveryTime') ?? ''),
  });

  if (!parsed.success) {
    throw new Error(parsed.error.issues[0]?.message ?? 'Invalid delivery details.');
  }

  const supabase = createAdminServiceClient();
  const { error } = await supabase
    .from('orders')
    .update({
      delivery_person_name: parsed.data.deliveryPersonName || null,
      delivery_person_phone: parsed.data.deliveryPersonPhone || null,
      expected_delivery_time: parsed.data.expectedDeliveryTime || null,
    })
    .eq('id', parsed.data.orderId);

  if (error) throw new Error(error.message);
  revalidatePath('/orders');
}

export async function addServiceablePincodesAction(formData: FormData) {
  await requireAdminOrThrow();
  const raw = String(formData.get('pincodes') ?? '');
  const codes = parsePincodeBulkInput(raw);
  if (codes.length === 0) {
    throw new Error('Enter one or more valid 6-digit PIN codes.');
  }

  const supabase = createAdminServiceClient();
  const { error } = await supabase
    .from('serviceable_pincodes')
    .upsert(
      codes.map((pincode) => ({ pincode, is_active: true })),
      { onConflict: 'pincode' },
    );

  if (error) throw new Error(error.message);
  revalidatePath('/pincodes');
}

export async function toggleServiceablePincodeAction(formData: FormData) {
  await requireAdminOrThrow();
  const pincode = String(formData.get('pincode') ?? '').trim();
  const nextActive = formData.get('nextActive') === 'true';
  if (!/^[1-9]\d{5}$/.test(pincode)) throw new Error('Invalid PIN code.');

  const supabase = createAdminServiceClient();
  const { error } = await supabase
    .from('serviceable_pincodes')
    .update({ is_active: nextActive })
    .eq('pincode', pincode);

  if (error) throw new Error(error.message);
  revalidatePath('/pincodes');
}

export async function deleteServiceablePincodeAction(formData: FormData) {
  await requireAdminOrThrow();
  const pincode = String(formData.get('pincode') ?? '').trim();
  if (!/^[1-9]\d{5}$/.test(pincode)) throw new Error('Invalid PIN code.');

  const supabase = createAdminServiceClient();
  const { error } = await supabase
    .from('serviceable_pincodes')
    .delete()
    .eq('pincode', pincode);

  if (error) throw new Error(error.message);
  revalidatePath('/pincodes');
}
