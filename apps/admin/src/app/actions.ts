'use server';

import { randomUUID } from 'node:crypto';
import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import {
  adminComboOfferSchema,
  adminCreateReviewSchema,
  adminFestivalOfferSchema,
  adminPromotionSchema,
  adminStoreSettingsSchema,
  deliveryDetailsSchema,
  manualDeliveryStatusSchema,
  mapCourierCheckpointToStatus,
  parsePincodeBulkInput,
  slugifyComboTitle,
  STORAGE_BUCKET_PRODUCT_IMAGES,
  STORAGE_BUCKET_SOCIAL_VIDEOS,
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

  const thresholdRupees = Number(formData.get('freeShippingThresholdRupees') ?? 499);
  const feeRupees = Number(formData.get('flatShippingFeeRupees') ?? 60);
  const taxRatePercent = Number(formData.get('taxRatePercent') ?? 0);
  if (
    !Number.isFinite(thresholdRupees) ||
    !Number.isFinite(feeRupees) ||
    !Number.isFinite(taxRatePercent) ||
    thresholdRupees < 0 ||
    feeRupees < 0 ||
    taxRatePercent < 0
  ) {
    throw new Error('Invalid store settings values.');
  }

  const parsed = adminStoreSettingsSchema.safeParse({
    checkoutMode: String(formData.get('checkoutMode') ?? 'prebooking') === 'paid' ? 'paid' : 'prebooking',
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
      checkout_mode: parsed.data.checkoutMode,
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

  if (
    !variantId ||
    !Number.isInteger(stockQty) ||
    stockQty < 0 ||
    !Number.isFinite(priceRupees) ||
    !Number.isFinite(mrpRupees) ||
    priceRupees <= 0 ||
    mrpRupees < priceRupees
  ) {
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
  const productId = String(formData.get('productId') ?? '').trim();
  const target = String(formData.get('target') ?? 'product').trim();
  const altText = String(formData.get('altText') ?? '').trim();
  const setAsActive = formData.get('setAsActive') === 'on' || formData.get('setAsActive') === 'true';
  const file = formData.get('image');

  if (!productId || !(file instanceof File) || file.size === 0) {
    throw new Error('Select a valid image file.');
  }
  if (file.size > 5 * 1024 * 1024) {
    throw new Error('Image must be smaller than 5 MB.');
  }

  const ext = (file.name.split('.').pop() || 'webp').replace(/[^a-z0-9]/gi, '').toLowerCase();
  const variantId = target && target !== 'product' ? target : null;
  const storagePath = `products/${productId}/${Date.now()}.${ext}`;

  const supabase = createAdminServiceClient();
  const { error: uploadErr } = await supabase.storage
    .from(STORAGE_BUCKET_PRODUCT_IMAGES)
    .upload(storagePath, file, { contentType: file.type, upsert: false });

  if (uploadErr) throw new Error(uploadErr.message);

  if (setAsActive && !variantId) {
    await supabase
      .from('product_images')
      .update({ is_primary: false })
      .eq('product_id', productId);
  }

  const { error: dbErr } = await supabase.from('product_images').insert({
    product_id: productId,
    variant_id: variantId,
    storage_path: storagePath,
    alt_text: altText || 'Alumist product image',
    is_primary: Boolean(setAsActive && !variantId),
  });

  if (dbErr) throw new Error(dbErr.message);

  if (setAsActive && variantId) {
    const { error: vErr } = await supabase
      .from('product_variants')
      .update({ image_path: storagePath })
      .eq('id', variantId)
      .eq('product_id', productId);
    if (vErr) throw new Error(vErr.message);
  }

  revalidatePath('/products');
}

export async function deleteProductImageAction(formData: FormData) {
  await requireAdminOrThrow();
  const imageId = String(formData.get('imageId') ?? '').trim();
  const storagePath = String(formData.get('storagePath') ?? '').trim();

  if (!imageId) {
    throw new Error('Missing image identifier.');
  }

  const supabase = createAdminServiceClient();

  if (storagePath) {
    await supabase
      .from('product_variants')
      .update({ image_path: null })
      .eq('image_path', storagePath);
  }

  const { error: dbErr } = await supabase.from('product_images').delete().eq('id', imageId);
  if (dbErr) throw new Error(dbErr.message);

  if (storagePath) {
    const { error: storageErr } = await supabase.storage
      .from(STORAGE_BUCKET_PRODUCT_IMAGES)
      .remove([storagePath]);
    if (storageErr) {
      console.error('[admin] Storage delete warning:', storageErr.message);
    }
  }

  revalidatePath('/products');
}

export async function setActiveProductImageAction(formData: FormData) {
  await requireAdminOrThrow();
  const productId = String(formData.get('productId') ?? '').trim();
  const imageId = String(formData.get('imageId') ?? '').trim();
  const storagePath = String(formData.get('storagePath') ?? '').trim();
  const target = String(formData.get('target') ?? 'product').trim();

  if (!productId || !imageId || !storagePath) {
    throw new Error('Missing image details.');
  }

  const supabase = createAdminServiceClient();
  if (target === 'product') {
    await supabase
      .from('product_images')
      .update({ is_primary: false })
      .eq('product_id', productId);
    const { error } = await supabase
      .from('product_images')
      .update({ is_primary: true })
      .eq('id', imageId);
    if (error) throw new Error(error.message);
  } else {
    const { error: vErr } = await supabase
      .from('product_variants')
      .update({ image_path: storagePath })
      .eq('id', target)
      .eq('product_id', productId);
    if (vErr) throw new Error(vErr.message);
    await supabase
      .from('product_images')
      .update({ variant_id: target })
      .eq('id', imageId);
  }

  revalidatePath('/products');
}

export async function resetVariantImageAction(formData: FormData) {
  await requireAdminOrThrow();
  const variantId = String(formData.get('variantId') ?? '').trim();
  if (!variantId) throw new Error('Missing variant ID.');

  const supabase = createAdminServiceClient();
  const { error } = await supabase
    .from('product_variants')
    .update({ image_path: null })
    .eq('id', variantId);
  if (error) throw new Error(error.message);

  revalidatePath('/products');
}

function slugifyProductName(value: string): string {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 64);
}

const ALLOWED_CATEGORIES = new Set([
  'roll-on',
  'body-bar',
  'spray-deo',
  'bundle',
  'accessory',
]);

export async function createProductAction(formData: FormData) {
  await requireAdminOrThrow();

  const name = String(formData.get('name') ?? '').trim();
  const rawSlug = String(formData.get('slug') ?? '').trim();
  const slug = slugifyProductName(rawSlug || name);
  const subtitle = String(formData.get('subtitle') ?? '').trim();
  const category = String(formData.get('category') ?? 'accessory').trim();
  const description = String(formData.get('description') ?? '').trim();
  const countryOfOrigin = String(formData.get('countryOfOrigin') ?? 'India').trim() || 'India';
  const ingredientsRaw = String(formData.get('ingredients') ?? '').trim();
  const isBestseller = formData.get('isBestseller') === 'on';

  const variantTitle = String(formData.get('variantTitle') ?? '').trim() || 'Standard';
  const variantSku = String(formData.get('variantSku') ?? '').trim().toUpperCase();
  const packQuantity = Math.max(1, Number(formData.get('packQuantity') ?? 1));
  const netWeightG = Number(formData.get('netWeightG') ?? 100) || null;
  const priceRupees = Number(formData.get('priceRupees') ?? 0);
  const mrpRupees = Number(formData.get('mrpRupees') ?? 0);
  const stockQty = Number(formData.get('stockQty') ?? 0);

  if (!name || name.length < 2) throw new Error('Enter a valid product name.');
  if (!slug || slug.length < 2) throw new Error('Enter a valid URL slug.');
  if (!ALLOWED_CATEGORIES.has(category)) throw new Error('Select a valid category.');
  if (!variantSku) throw new Error('Enter a unique SKU for the first variant.');
  if (!Number.isInteger(stockQty) || stockQty < 0) throw new Error('Stock must be 0 or higher.');
  if (priceRupees <= 0 || mrpRupees < priceRupees) {
    throw new Error('Price must be positive and MRP must be greater than or equal to Price.');
  }

  const ingredients = ingredientsRaw
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);

  const supabase = createAdminServiceClient();
  const { data: maxSortRow } = await supabase
    .from('products')
    .select('sort_order')
    .order('sort_order', { ascending: false })
    .limit(1)
    .maybeSingle();

  const nextSort = Number(maxSortRow?.sort_order ?? 0) + 1;

  const { data: product, error: prodErr } = await supabase
    .from('products')
    .insert({
      slug,
      name,
      subtitle: subtitle || name,
      category,
      description: description || `${name} by Alumist.`,
      ingredients: ingredients.length > 0 ? ingredients : ['Potassium Alum (Phitkari)'],
      benefit_pills: [
        { label: 'Potassium alum (phitkari)', status: 'verified' },
        { label: `Made in ${countryOfOrigin}`, status: 'verified' },
      ],
      usage_notes:
        'Patch test before first full use. Stop immediately if redness, itching, or irritation occurs.',
      country_of_origin: countryOfOrigin,
      is_bestseller: isBestseller,
      is_active: true,
      sort_order: nextSort,
      seo_title: `${name} | Alumist`,
      seo_description: subtitle || `${name} by Alumist.`,
    })
    .select('id')
    .single();

  if (prodErr || !product) {
    throw new Error(prodErr?.message || 'Could not create product (check if slug already exists).');
  }

  const { error: varErr } = await supabase.from('product_variants').insert({
    product_id: product.id,
    sku: variantSku,
    title: variantTitle,
    variant_group: 'pack',
    pack_quantity: packQuantity,
    net_weight_g: netWeightG,
    mrp_paise: Math.round(mrpRupees * 100),
    price_paise: Math.round(priceRupees * 100),
    stock_qty: stockQty,
    low_stock_threshold: 10,
    is_default: true,
    is_active: true,
    sort_order: 1,
  });

  if (varErr) {
    await supabase.from('products').delete().eq('id', product.id);
    throw new Error(`Could not create first variant: ${varErr.message}`);
  }

  revalidatePath('/products');
}

export async function updateProductDetailsAction(formData: FormData) {
  await requireAdminOrThrow();
  const productId = String(formData.get('productId') ?? '').trim();
  const name = String(formData.get('name') ?? '').trim();
  const subtitle = String(formData.get('subtitle') ?? '').trim();
  const description = String(formData.get('description') ?? '').trim();
  const isBestseller = formData.get('isBestseller') === 'on';

  if (!productId || !name) throw new Error('Product name is required.');

  const supabase = createAdminServiceClient();
  const { error } = await supabase
    .from('products')
    .update({
      name,
      subtitle,
      description,
      is_bestseller: isBestseller,
    })
    .eq('id', productId);

  if (error) throw new Error(error.message);
  revalidatePath('/products');
}

export async function deleteProductAction(formData: FormData) {
  await requireAdminOrThrow();
  const productId = String(formData.get('productId') ?? '').trim();
  if (!productId) throw new Error('Missing product ID.');

  const supabase = createAdminServiceClient();

  const { count: orderCount } = await supabase
    .from('order_items')
    .select('id', { count: 'exact', head: true })
    .eq('product_id', productId);

  if ((orderCount ?? 0) > 0) {
    throw new Error(
      `This product appears in ${orderCount} past order item(s) and cannot be permanently deleted. Use "Hide Product" instead to keep order history intact.`,
    );
  }

  const { data: imgs } = await supabase
    .from('product_images')
    .select('storage_path')
    .eq('product_id', productId);

  const storagePaths = (imgs ?? [])
    .map((i) => i.storage_path)
    .filter((p): p is string => Boolean(p));

  if (storagePaths.length > 0) {
    await supabase.storage.from(STORAGE_BUCKET_PRODUCT_IMAGES).remove(storagePaths);
  }

  const { error } = await supabase.from('products').delete().eq('id', productId);
  if (error) throw new Error(error.message);

  revalidatePath('/products');
}

export async function createVariantAction(formData: FormData) {
  await requireAdminOrThrow();
  const productId = String(formData.get('productId') ?? '').trim();
  const title = String(formData.get('title') ?? '').trim();
  const sku = String(formData.get('sku') ?? '').trim().toUpperCase();
  const packQuantity = Math.max(1, Number(formData.get('packQuantity') ?? 1));
  const netWeightG = Number(formData.get('netWeightG') ?? 0) || null;
  const priceRupees = Number(formData.get('priceRupees') ?? 0);
  const mrpRupees = Number(formData.get('mrpRupees') ?? 0);
  const stockQty = Number(formData.get('stockQty') ?? 0);
  const variantGroup = String(formData.get('variantGroup') ?? 'pack').trim();

  if (!productId || !title || !sku) throw new Error('Variant title and SKU are required.');
  if (!Number.isInteger(stockQty) || stockQty < 0) throw new Error('Stock must be 0 or higher.');
  if (priceRupees <= 0 || mrpRupees < priceRupees) {
    throw new Error('Price must be positive and MRP must be greater than or equal to Price.');
  }

  const supabase = createAdminServiceClient();
  const { data: maxRow } = await supabase
    .from('product_variants')
    .select('sort_order')
    .eq('product_id', productId)
    .order('sort_order', { ascending: false })
    .limit(1)
    .maybeSingle();

  const { error } = await supabase.from('product_variants').insert({
    product_id: productId,
    sku,
    title,
    variant_group: variantGroup === 'infusion' ? 'infusion' : 'pack',
    pack_quantity: packQuantity,
    net_weight_g: netWeightG,
    mrp_paise: Math.round(mrpRupees * 100),
    price_paise: Math.round(priceRupees * 100),
    stock_qty: stockQty,
    low_stock_threshold: 10,
    is_default: false,
    is_active: true,
    sort_order: Number(maxRow?.sort_order ?? 0) + 1,
  });

  if (error) throw new Error(error.message);
  revalidatePath('/products');
}

export async function toggleVariantActiveAction(formData: FormData) {
  await requireAdminOrThrow();
  const variantId = String(formData.get('variantId') ?? '').trim();
  const nextActive = formData.get('nextActive') === 'true';
  if (!variantId) throw new Error('Missing variant ID.');

  const supabase = createAdminServiceClient();
  const { error } = await supabase
    .from('product_variants')
    .update({ is_active: nextActive })
    .eq('id', variantId);

  if (error) throw new Error(error.message);
  revalidatePath('/products');
}

export async function deleteVariantAction(formData: FormData) {
  await requireAdminOrThrow();
  const variantId = String(formData.get('variantId') ?? '').trim();
  if (!variantId) throw new Error('Missing variant ID.');

  const supabase = createAdminServiceClient();
  const { count: orderCount } = await supabase
    .from('order_items')
    .select('id', { count: 'exact', head: true })
    .eq('variant_id', variantId);

  if ((orderCount ?? 0) > 0) {
    throw new Error(
      `This variant appears in ${orderCount} past order item(s) and cannot be permanently deleted. Use "Hide" instead to keep order history intact.`,
    );
  }

  const { error } = await supabase.from('product_variants').delete().eq('id', variantId);
  if (error) throw new Error(error.message);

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
  const rawMaxDiscount = String(formData.get('maxDiscountRupees') ?? '').trim();
  const maxDiscountRupees = rawMaxDiscount === '' ? null : Number(rawMaxDiscount);
  const minOrderRupees = Number(formData.get('minOrderRupees') ?? 0);
  if (
    !Number.isFinite(rawValue) ||
    !Number.isFinite(minOrderRupees) ||
    (maxDiscountRupees !== null && (!Number.isFinite(maxDiscountRupees) || maxDiscountRupees < 0))
  ) {
    throw new Error('Invalid promotion fields.');
  }
  const parsed = adminPromotionSchema.safeParse({
    code: String(formData.get('code') ?? '').trim() || null,
    title: String(formData.get('title') ?? ''),
    announcementText: String(formData.get('announcementText') ?? '').trim() || null,
    discountType: rawType,
    discountValue: rawType === 'fixed_paise' ? Math.round(rawValue * 100) : Math.round(rawValue),
    minOrderPaise: Math.round(minOrderRupees * 100),
    maxDiscountPaise:
      maxDiscountRupees !== null && maxDiscountRupees > 0
        ? Math.round(maxDiscountRupees * 100)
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
  revalidatePath(`/orders/${orderId}`);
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
  revalidatePath(`/orders/${parsed.data.orderId}`);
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

const ACCENT_TEXT_BY_BG: Record<string, '#FFFFFF' | '#0B0B0F'> = {
  '#00875A': '#FFFFFF',
  '#FF8A00': '#0B0B0F',
  '#1F5BFF': '#FFFFFF',
  '#6B2BD9': '#FFFFFF',
  '#FF4D5A': '#0B0B0F',
  '#00C2B8': '#0B0B0F',
};

const ALLOWED_VIDEO_TYPES: Record<string, string> = {
  'video/mp4': 'mp4',
  'video/webm': 'webm',
  'video/quicktime': 'mov',
};

const MAX_VIDEO_SIZE_BYTES = 50 * 1024 * 1024; // 50 MB (Supabase Storage limit)

function detectSocialPlatform(rawUrl: string): 'instagram_reel' | 'youtube_short' | null {
  let parsed: URL;
  try {
    parsed = new URL(rawUrl.trim());
  } catch {
    return null;
  }
  const host = parsed.hostname.replace(/^www\./, '').toLowerCase();
  if (host === 'youtube.com' || host === 'm.youtube.com' || host === 'youtu.be') {
    if (
      host === 'youtu.be' ||
      parsed.pathname.startsWith('/shorts/') ||
      (parsed.pathname === '/watch' && parsed.searchParams.get('v'))
    ) {
      return 'youtube_short';
    }
    return null;
  }
  if (host === 'instagram.com' || host === 'm.instagram.com') {
    if (/^\/(?:reel|reels)\/[a-zA-Z0-9_-]+/.test(parsed.pathname)) {
      return 'instagram_reel';
    }
    return null;
  }
  return null;
}

export async function addSocialVideoUrlAction(formData: FormData) {
  await requireAdminOrThrow();

  const videoUrl = String(formData.get('videoUrl') ?? '').trim();
  const caption = String(formData.get('caption') ?? '').trim().slice(0, 180);
  const creatorHandle = String(formData.get('creatorHandle') ?? '').trim().slice(0, 60);
  const accentBg = String(formData.get('accentBg') ?? '#00875A').trim();

  const platform = detectSocialPlatform(videoUrl);
  if (!platform) {
    throw new Error('Paste a valid Instagram Reel or YouTube Shorts / YouTube URL.');
  }
  const safeAccentBg = ACCENT_TEXT_BY_BG[accentBg] ? accentBg : '#00875A';
  const accentText = ACCENT_TEXT_BY_BG[safeAccentBg] ?? '#FFFFFF';

  const supabase = createAdminServiceClient();
  const { data: maxRow } = await supabase
    .from('social_videos')
    .select('sort_order')
    .order('sort_order', { ascending: false })
    .limit(1)
    .maybeSingle();

  const nextSort = typeof maxRow?.sort_order === 'number' ? maxRow.sort_order + 1 : 0;

  const { error } = await supabase.from('social_videos').insert({
    source_type: 'url',
    platform,
    video_url: videoUrl,
    storage_path: null,
    caption,
    creator_handle: creatorHandle,
    accent_bg: safeAccentBg,
    accent_text: accentText,
    sort_order: nextSort,
    is_active: true,
  });

  if (error) throw new Error(error.message);
  revalidatePath('/reviews');
}

export async function createSocialVideoUploadUrlAction(params: {
  contentType: string;
  fileSizeBytes: number;
}): Promise<{ storagePath: string; token: string }> {
  await requireAdminOrThrow();

  const ext = ALLOWED_VIDEO_TYPES[params.contentType];
  if (!ext) {
    throw new Error('Only MP4, WebM, or MOV video files are supported.');
  }
  if (!Number.isFinite(params.fileSizeBytes) || params.fileSizeBytes <= 0 || params.fileSizeBytes > MAX_VIDEO_SIZE_BYTES) {
    throw new Error('Video file must be smaller than 50 MB.');
  }

  const storagePath = `reels/${Date.now()}-${randomUUID()}.${ext}`;
  const supabase = createAdminServiceClient();
  const { data, error } = await supabase.storage
    .from(STORAGE_BUCKET_SOCIAL_VIDEOS)
    .createSignedUploadUrl(storagePath);

  if (error || !data) {
    throw new Error(error?.message ?? 'Could not prepare video upload. Run the social_videos migration first.');
  }

  return { storagePath, token: data.token };
}

export async function saveUploadedSocialVideoAction(params: {
  storagePath: string;
  caption: string;
  creatorHandle: string;
  accentBg: string;
}) {
  await requireAdminOrThrow();

  const storagePath = params.storagePath.trim();
  if (!storagePath || !storagePath.startsWith('reels/') || storagePath.includes('..')) {
    throw new Error('Invalid uploaded video path.');
  }

  const caption = params.caption.trim().slice(0, 180);
  const creatorHandle = params.creatorHandle.trim().slice(0, 60);
  const safeAccentBg = ACCENT_TEXT_BY_BG[params.accentBg] ? params.accentBg : '#00875A';
  const accentText = ACCENT_TEXT_BY_BG[safeAccentBg] ?? '#FFFFFF';

  const supabase = createAdminServiceClient();
  const { data: maxRow } = await supabase
    .from('social_videos')
    .select('sort_order')
    .order('sort_order', { ascending: false })
    .limit(1)
    .maybeSingle();

  const nextSort = typeof maxRow?.sort_order === 'number' ? maxRow.sort_order + 1 : 0;

  const { error } = await supabase.from('social_videos').insert({
    source_type: 'upload',
    platform: 'uploaded_video',
    video_url: null,
    storage_path: storagePath,
    caption,
    creator_handle: creatorHandle,
    accent_bg: safeAccentBg,
    accent_text: accentText,
    sort_order: nextSort,
    is_active: true,
  });

  if (error) throw new Error(error.message);
  revalidatePath('/reviews');
}

export async function toggleSocialVideoActiveAction(formData: FormData) {
  await requireAdminOrThrow();
  const id = String(formData.get('videoId') ?? '').trim();
  const nextActive = formData.get('nextActive') === 'true';
  if (!id) throw new Error('Invalid video ID.');

  const supabase = createAdminServiceClient();
  const { error } = await supabase
    .from('social_videos')
    .update({ is_active: nextActive })
    .eq('id', id);

  if (error) throw new Error(error.message);
  revalidatePath('/reviews');
}

export async function deleteSocialVideoAction(formData: FormData) {
  await requireAdminOrThrow();
  const id = String(formData.get('videoId') ?? '').trim();
  if (!id) throw new Error('Invalid video ID.');

  const supabase = createAdminServiceClient();
  const { data: row } = await supabase
    .from('social_videos')
    .select('id, source_type, storage_path')
    .eq('id', id)
    .maybeSingle();

  if (!row) throw new Error('Video not found.');

  if (row.source_type === 'upload' && row.storage_path) {
    await supabase.storage.from(STORAGE_BUCKET_SOCIAL_VIDEOS).remove([row.storage_path]);
  }

  const { error } = await supabase.from('social_videos').delete().eq('id', id);
  if (error) throw new Error(error.message);
  revalidatePath('/reviews');
}

export async function createAdminReviewAction(formData: FormData) {
  await requireAdminOrThrow();

  const parsed = adminCreateReviewSchema.safeParse({
    productId: String(formData.get('productId') ?? ''),
    authorName: String(formData.get('authorName') ?? ''),
    authorCity: String(formData.get('authorCity') ?? ''),
    rating: Number(formData.get('rating') ?? 5),
    title: String(formData.get('title') ?? ''),
    body: String(formData.get('body') ?? ''),
    isVerifiedPurchase: formData.get('isVerifiedPurchase') === 'on',
    status: formData.get('status') === 'pending' ? 'pending' : 'approved',
  });

  if (!parsed.success) {
    throw new Error(parsed.error.issues[0]?.message ?? 'Please fill in all required review fields.');
  }

  const supabase = createAdminServiceClient();
  const { error } = await supabase.from('reviews').insert({
    product_id: parsed.data.productId,
    author_name: parsed.data.authorName,
    author_city: parsed.data.authorCity || null,
    rating: parsed.data.rating,
    title: parsed.data.title,
    body: parsed.data.body,
    is_verified_purchase: parsed.data.isVerifiedPurchase,
    is_placeholder: false,
    status: parsed.data.status,
  });

  if (error) throw new Error(error.message);
  revalidatePath('/reviews');
}

// ---------------------------------------------------------------------------
// Festival Offers & Mix-and-Match Combos
// ---------------------------------------------------------------------------
function parseOptionalDateTimeToIso(raw: string): string | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;
  const parsed = new Date(trimmed);
  if (Number.isNaN(parsed.getTime())) {
    throw new Error('Please choose a valid offer end date.');
  }
  return parsed.toISOString();
}

export async function updateFestivalOfferAction(formData: FormData) {
  await requireAdminOrThrow();

  const parsed = adminFestivalOfferSchema.safeParse({
    festivalName: String(formData.get('festivalName') ?? ''),
    headline: String(formData.get('headline') ?? ''),
    subheadline: String(formData.get('subheadline') ?? ''),
    badgeText: String(formData.get('badgeText') ?? ''),
    themeKey: String(formData.get('themeKey') ?? 'new-year'),
    isActive: formData.get('isActive') === 'on',
    showPopup: formData.get('showPopup') === 'on',
    showHeaderLink: formData.get('showHeaderLink') === 'on',
    endsAt: parseOptionalDateTimeToIso(String(formData.get('endsAt') ?? '')),
  });

  if (!parsed.success) {
    throw new Error(parsed.error.issues[0]?.message ?? 'Please check the festival offer details.');
  }

  const supabase = createAdminServiceClient();
  const { error } = await supabase.from('festival_offers').upsert(
    {
      id: 1,
      festival_name: parsed.data.festivalName,
      headline: parsed.data.headline,
      subheadline: parsed.data.subheadline,
      badge_text: parsed.data.badgeText,
      theme_key: parsed.data.themeKey,
      is_active: parsed.data.isActive,
      show_popup: parsed.data.showPopup,
      show_header_link: parsed.data.showHeaderLink,
      ends_at: parsed.data.endsAt,
    },
    { onConflict: 'id' },
  );

  if (error) throw new Error(error.message);
  revalidatePath('/offers');
}

function parseComboPayload(formData: FormData) {
  const priceRupees = Number(formData.get('comboPriceRupees') ?? 0);
  const sortOrder = Number(formData.get('sortOrder') ?? 0);
  const rawSlots = String(formData.get('slotsJson') ?? '[]');
  let slots: unknown = [];
  try {
    slots = JSON.parse(rawSlots);
  } catch {
    throw new Error('Could not read combo items list. Please refresh and try again.');
  }

  const parsed = adminComboOfferSchema.safeParse({
    title: String(formData.get('title') ?? ''),
    subtitle: String(formData.get('subtitle') ?? ''),
    badgeText: String(formData.get('badgeText') ?? '').trim() || null,
    comboPricePaise: Math.round(priceRupees * 100),
    slots,
    sortOrder: Number.isFinite(sortOrder) ? Math.round(sortOrder) : 0,
    isActive: formData.get('isActive') === 'on',
  });

  if (!parsed.success) {
    throw new Error(parsed.error.issues[0]?.message ?? 'Please review the combo details.');
  }
  return parsed.data;
}

export async function createComboOfferAction(formData: FormData) {
  await requireAdminOrThrow();
  const data = parseComboPayload(formData);
  const slug = `${slugifyComboTitle(data.title)}-${Math.random().toString(36).slice(2, 6)}`;

  const supabase = createAdminServiceClient();
  const { error } = await supabase.from('combo_offers').insert({
    slug,
    title: data.title,
    subtitle: data.subtitle,
    badge_text: data.badgeText,
    combo_price_paise: data.comboPricePaise,
    slots: data.slots,
    sort_order: data.sortOrder,
    is_active: data.isActive,
  });

  if (error) throw new Error(error.message);
  revalidatePath('/offers');
}

export async function updateComboOfferAction(formData: FormData) {
  await requireAdminOrThrow();
  const comboId = String(formData.get('comboId') ?? '').trim();
  if (!comboId) throw new Error('Invalid combo ID.');
  const data = parseComboPayload(formData);

  const supabase = createAdminServiceClient();
  const { error } = await supabase
    .from('combo_offers')
    .update({
      title: data.title,
      subtitle: data.subtitle,
      badge_text: data.badgeText,
      combo_price_paise: data.comboPricePaise,
      slots: data.slots,
      sort_order: data.sortOrder,
      is_active: data.isActive,
    })
    .eq('id', comboId);

  if (error) throw new Error(error.message);
  revalidatePath('/offers');
}

export async function toggleComboOfferActiveAction(formData: FormData) {
  await requireAdminOrThrow();
  const comboId = String(formData.get('comboId') ?? '').trim();
  const nextActive = formData.get('nextActive') === 'true';
  if (!comboId) throw new Error('Invalid combo ID.');

  const supabase = createAdminServiceClient();
  const { error } = await supabase
    .from('combo_offers')
    .update({ is_active: nextActive })
    .eq('id', comboId);

  if (error) throw new Error(error.message);
  revalidatePath('/offers');
}

export async function deleteComboOfferAction(formData: FormData) {
  await requireAdminOrThrow();
  const comboId = String(formData.get('comboId') ?? '').trim();
  if (!comboId) throw new Error('Invalid combo ID.');

  const supabase = createAdminServiceClient();
  const { error } = await supabase.from('combo_offers').delete().eq('id', comboId);
  if (error) throw new Error(error.message);
  revalidatePath('/offers');
}

export async function toggleFestivalOfferLiveAction(formData: FormData) {
  await requireAdminOrThrow();
  const nextActive = formData.get('nextActive') === 'true';

  const supabase = createAdminServiceClient();
  const { error } = await supabase
    .from('festival_offers')
    .update({ is_active: nextActive })
    .eq('id', 1);

  if (error) throw new Error(error.message);
  revalidatePath('/offers');
}

export async function toggleFestivalPopupAction(formData: FormData) {
  await requireAdminOrThrow();
  const nextShow = formData.get('nextShow') === 'true';

  const supabase = createAdminServiceClient();
  const { error } = await supabase
    .from('festival_offers')
    .update({ show_popup: nextShow })
    .eq('id', 1);

  if (error) throw new Error(error.message);
  revalidatePath('/offers');
}

export async function updateComboPriceQuickAction(formData: FormData) {
  await requireAdminOrThrow();
  const comboId = String(formData.get('comboId') ?? '').trim();
  const priceRupees = Number(formData.get('comboPriceRupees') ?? 0);
  if (!comboId) throw new Error('Invalid combo ID.');
  if (!Number.isFinite(priceRupees) || priceRupees < 1 || priceRupees > 50000) {
    throw new Error('Enter a valid price between ₹1 and ₹50,000.');
  }

  const supabase = createAdminServiceClient();
  const { error } = await supabase
    .from('combo_offers')
    .update({ combo_price_paise: Math.round(priceRupees * 100) })
    .eq('id', comboId);

  if (error) throw new Error(error.message);
  revalidatePath('/offers');
}

export async function duplicateComboOfferAction(formData: FormData) {
  await requireAdminOrThrow();
  const comboId = String(formData.get('comboId') ?? '').trim();
  if (!comboId) throw new Error('Invalid combo ID.');

  const supabase = createAdminServiceClient();
  const { data: source, error: fetchErr } = await supabase
    .from('combo_offers')
    .select('title, subtitle, badge_text, combo_price_paise, slots, sort_order')
    .eq('id', comboId)
    .maybeSingle();

  if (fetchErr || !source) {
    throw new Error('Could not find the combo to duplicate.');
  }

  const copyTitle = `${source.title} (Copy)`.slice(0, 100);
  const slug = `${slugifyComboTitle(source.title)}-copy-${Math.random().toString(36).slice(2, 6)}`;

  const { error: insertErr } = await supabase.from('combo_offers').insert({
    slug,
    title: copyTitle,
    subtitle: source.subtitle,
    badge_text: source.badge_text,
    combo_price_paise: source.combo_price_paise,
    slots: source.slots,
    sort_order: Number(source.sort_order ?? 0) + 1,
    is_active: false, // Start hidden so admin can tweak price/items before showing live
  });

  if (insertErr) throw new Error(insertErr.message);
  revalidatePath('/offers');
}
