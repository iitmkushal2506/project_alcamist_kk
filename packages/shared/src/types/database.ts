import type { ComboSlotDefinition, FestivalThemeKey } from '../offers';

export type AppRole = 'customer' | 'admin';

export type PaymentGatewayName = 'razorpay' | 'cashfree' | 'none';

export type CheckoutMode = 'prebooking' | 'paid';

export type PaymentStatus =
  | 'pending'
  | 'paid'
  | 'not_required'
  | 'failed'
  | 'abandoned'
  | 'needs_review'
  | 'refund_pending'
  | 'refunded';

export type FulfillmentStatus =
  | 'unfulfilled'
  | 'confirmed'
  | 'packed'
  | 'shipped'
  | 'in_transit'
  | 'out_for_delivery'
  | 'delivered'
  | 'rto'
  | 'returned'
  | 'cancelled';

export type ProductCategory =
  | 'roll-on'
  | 'body-bar'
  | 'spray-deo'
  | 'mouth-paste'
  | 'bundle'
  | 'accessory';

export type DiscountType = 'percent' | 'fixed_paise' | 'info_only';

export type ReviewStatus = 'pending' | 'approved' | 'rejected';

export type ClaimVerificationStatus = 'needs_verification' | 'verified' | 'draft';

export type OrderEventSource =
  | 'storefront'
  | 'cashfree_webhook'
  | 'razorpay_webhook'
  | 'courier_webhook'
  | 'admin'
  | 'system';

export interface BenefitPill {
  label: string;
  status: ClaimVerificationStatus;
  note?: string;
}

export interface StoreSettingsRow {
  id: number;
  brand_name: string;
  currency: 'INR';
  free_shipping_threshold_paise: number;
  flat_shipping_fee_paise: number;
  checkout_mode?: CheckoutMode;
  tax_enabled: boolean;
  tax_label: string | null;
  tax_rate_bps: number;
  tax_inclusive: boolean;
  seller_legal_name: string;
  seller_address: string;
  country_of_origin_default: string;
  support_phone: string;
  support_email: string;
  grievance_officer_name: string;
  grievance_officer_contact: string;
  updated_at: string;
}

export interface ProductRow {
  id: string;
  slug: string;
  name: string;
  subtitle: string;
  category: ProductCategory;
  description: string;
  ingredients: string[];
  benefit_pills: BenefitPill[];
  usage_notes: string;
  country_of_origin: string;
  is_bestseller: boolean;
  is_active: boolean;
  sort_order: number;
  seo_title: string | null;
  seo_description: string | null;
  created_at: string;
  updated_at: string;
}

export interface ProductVariantRow {
  id: string;
  product_id: string;
  sku: string;
  title: string;
  variant_group: string;
  pack_quantity: number;
  net_weight_g: number | null;
  mrp_paise: number;
  price_paise: number;
  stock_qty: number;
  low_stock_threshold: number;
  is_default: boolean;
  is_active: boolean;
  image_path: string | null;
  sort_order: number;
  created_at: string;
  updated_at: string;
}

export interface ProductImageRow {
  id: string;
  product_id: string;
  variant_id: string | null;
  storage_path: string;
  alt_text: string;
  is_primary: boolean;
  sort_order: number;
  created_at: string;
}

export interface PromotionRow {
  id: string;
  code: string | null;
  title: string;
  announcement_text: string | null;
  discount_type: DiscountType;
  discount_value: number;
  min_order_paise: number;
  max_discount_paise: number | null;
  usage_limit: number | null;
  used_count: number;
  show_in_announcement_bar: boolean;
  is_active: boolean;
  starts_at: string | null;
  ends_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface OrderRow {
  id: string;
  order_number: string;
  user_id: string | null;
  customer_name: string;
  customer_phone: string;
  customer_email: string | null;
  shipping_address_line1: string;
  shipping_address_line2: string | null;
  shipping_city: string;
  shipping_state: string;
  shipping_pincode: string;
  payment_gateway: PaymentGatewayName;
  payment_status: PaymentStatus;
  fulfillment_status: FulfillmentStatus;
  is_prebooking?: boolean;
  idempotency_key?: string | null;
  stock_decremented_at?: string | null;
  stock_restored_at?: string | null;
  gateway_order_id: string | null;
  gateway_payment_id: string | null;
  currency: 'INR';
  subtotal_paise: number;
  discount_paise: number;
  shipping_paise: number;
  tax_paise: number;
  total_paise: number;
  applied_promotion_id: string | null;
  applied_promotion_code: string | null;
  awb_tracking_code: string | null;
  courier_name: string | null;
  shiprocket_order_id: string | null;
  shiprocket_shipment_id: string | null;
  label_url: string | null;
  delivery_person_name: string | null;
  delivery_person_phone: string | null;
  expected_delivery_time: string | null;
  needs_review_reason: string | null;
  internal_notes: string | null;
  paid_at: string | null;
  shipped_at: string | null;
  delivered_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface OrderItemRow {
  id: string;
  order_id: string;
  product_id: string | null;
  variant_id: string | null;
  product_name_snapshot: string;
  variant_title_snapshot: string;
  sku_snapshot: string;
  quantity: number;
  mrp_at_purchase_paise: number;
  price_at_purchase_paise: number;
  line_total_paise: number;
  created_at: string;
}

export interface OrderEventRow {
  id: string;
  order_id: string;
  event_type: string;
  source: OrderEventSource;
  status_from: string | null;
  status_to: string | null;
  message: string;
  courier_checkpoint: string | null;
  courier_location: string | null;
  event_key: string | null;
  metadata: Record<string, unknown>;
  occurred_at: string;
  created_at: string;
}

export interface ReviewRow {
  id: string;
  product_id: string;
  author_name: string;
  author_city: string | null;
  rating: number;
  title: string;
  body: string;
  is_verified_purchase: boolean;
  is_placeholder: boolean;
  status: ReviewStatus;
  media_path: string | null;
  created_at: string;
  updated_at: string;
}

export interface ArticleRow {
  id: string;
  slug: string;
  title: string;
  excerpt: string;
  content_markdown: string;
  category: string;
  cover_image_path: string | null;
  reading_time_min: number;
  is_placeholder: boolean;
  has_unverified_claims: boolean;
  is_published: boolean;
  published_at: string | null;
  seo_title: string | null;
  seo_description: string | null;
  created_at: string;
  updated_at: string;
}

export interface ProductWithVariants extends ProductRow {
  variants: ProductVariantRow[];
  images: ProductImageRow[];
}

export interface ServiceablePincodeRow {
  pincode: string;
  is_active: boolean;
  created_at: string;
}

export type NotificationLogStatus = 'pending' | 'sent' | 'failed' | 'skipped';

export type NotificationLogAlertType =
  | 'order_paid'
  | 'order_prebooked'
  | 'order_needs_review'
  | 'order_refunded'
  | 'test_alert';

export interface NotificationLogRow {
  id: string;
  order_id: string | null;
  order_number: string | null;
  alert_type: NotificationLogAlertType;
  channel: 'email' | 'whatsapp' | 'sms';
  recipient: string;
  provider: string;
  idempotency_key: string;
  status: NotificationLogStatus;
  error_message: string | null;
  provider_message_id: string | null;
  created_at: string;
  updated_at: string;
}

export type SocialVideoSourceType = 'url' | 'upload';
export type SocialVideoDbPlatform = 'instagram_reel' | 'youtube_short' | 'uploaded_video';

export interface SocialVideoRow {
  id: string;
  source_type: SocialVideoSourceType;
  platform: SocialVideoDbPlatform;
  video_url: string | null;
  storage_path: string | null;
  caption: string;
  creator_handle: string;
  accent_bg: string;
  accent_text: '#FFFFFF' | '#0B0B0F';
  sort_order: number;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface FestivalOfferRow {
  id: number;
  festival_name: string;
  headline: string;
  subheadline: string;
  badge_text: string;
  theme_key: FestivalThemeKey;
  is_active: boolean;
  show_popup: boolean;
  show_header_link: boolean;
  ends_at: string | null;
  updated_at: string;
}

export interface ComboOfferRow {
  id: string;
  slug: string;
  title: string;
  subtitle: string;
  badge_text: string | null;
  combo_price_paise: number;
  slots: ComboSlotDefinition[];
  sort_order: number;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}
