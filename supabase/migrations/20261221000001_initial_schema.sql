-- Alcamist DTC Platform — Initial Schema, Constraints, Triggers & Atomic RPCs
-- Money convention: ALL monetary amounts are stored as integer paise (BIGINT).
-- Tax convention: GST is disabled by default (store_settings.tax_enabled = false).

-- ---------------------------------------------------------------------------
-- 1. User roles (server-managed only; admin accounts created manually)
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.user_roles (
  user_id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  role TEXT NOT NULL CHECK (role IN ('customer', 'admin')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- ---------------------------------------------------------------------------
-- 2. Store settings (singleton row id = 1; editable in admin app)
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.store_settings (
  id INTEGER PRIMARY KEY DEFAULT 1 CHECK (id = 1),
  brand_name TEXT NOT NULL DEFAULT 'Alcamist',
  currency TEXT NOT NULL DEFAULT 'INR' CHECK (currency = 'INR'),
  free_shipping_threshold_paise BIGINT NOT NULL DEFAULT 69900 CHECK (free_shipping_threshold_paise >= 0),
  flat_shipping_fee_paise BIGINT NOT NULL DEFAULT 6000 CHECK (flat_shipping_fee_paise >= 0),
  -- Tax settings kept dormant/off until GST registration
  tax_enabled BOOLEAN NOT NULL DEFAULT false,
  tax_label TEXT,
  tax_rate_bps INTEGER NOT NULL DEFAULT 0 CHECK (tax_rate_bps >= 0 AND tax_rate_bps <= 5000),
  tax_inclusive BOOLEAN NOT NULL DEFAULT true,
  -- Business & India legal placeholders (legal review required)
  seller_legal_name TEXT NOT NULL DEFAULT '[PLACEHOLDER: Legal Entity Name — Legal Review Required]',
  seller_address TEXT NOT NULL DEFAULT '[PLACEHOLDER: Registered Business Address, India — Legal Review Required]',
  country_of_origin_default TEXT NOT NULL DEFAULT 'India',
  support_phone TEXT NOT NULL DEFAULT '[PLACEHOLDER: +91 XXXXX XXXXX]',
  grievance_officer_name TEXT NOT NULL DEFAULT '[PLACEHOLDER: Grievance Officer Name — Legal Review Required]',
  grievance_officer_contact TEXT NOT NULL DEFAULT '[PLACEHOLDER: Grievance Officer Phone / Contact — Legal Review Required]',
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- ---------------------------------------------------------------------------
-- 3. Products, Variants & Images
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.products (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  slug TEXT NOT NULL UNIQUE CHECK (slug ~ '^[a-z0-9]+(?:-[a-z0-9]+)*$'),
  name TEXT NOT NULL,
  subtitle TEXT NOT NULL DEFAULT '',
  category TEXT NOT NULL CHECK (category IN ('roll-on', 'body-bar', 'mouth-paste', 'bundle', 'accessory')),
  description TEXT NOT NULL DEFAULT '',
  ingredients TEXT[] NOT NULL DEFAULT '{}',
  -- Array of { "label": string, "status": "needs_verification" | "verified" | "draft", "note"?: string }
  benefit_pills JSONB NOT NULL DEFAULT '[]'::jsonb CHECK (jsonb_typeof(benefit_pills) = 'array'),
  usage_notes TEXT NOT NULL DEFAULT '',
  country_of_origin TEXT NOT NULL DEFAULT 'India',
  is_bestseller BOOLEAN NOT NULL DEFAULT false,
  is_active BOOLEAN NOT NULL DEFAULT true,
  sort_order INTEGER NOT NULL DEFAULT 0,
  seo_title TEXT,
  seo_description TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.product_variants (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id UUID NOT NULL REFERENCES public.products(id) ON DELETE CASCADE,
  sku TEXT NOT NULL UNIQUE,
  title TEXT NOT NULL,
  variant_group TEXT NOT NULL DEFAULT 'variant',
  pack_quantity INTEGER NOT NULL DEFAULT 1 CHECK (pack_quantity > 0),
  net_weight_g INTEGER CHECK (net_weight_g IS NULL OR net_weight_g > 0),
  mrp_paise BIGINT NOT NULL CHECK (mrp_paise > 0),
  price_paise BIGINT NOT NULL CHECK (price_paise > 0 AND price_paise <= mrp_paise),
  stock_qty INTEGER NOT NULL DEFAULT 0 CHECK (stock_qty >= 0),
  low_stock_threshold INTEGER NOT NULL DEFAULT 10 CHECK (low_stock_threshold >= 0),
  is_default BOOLEAN NOT NULL DEFAULT false,
  is_active BOOLEAN NOT NULL DEFAULT true,
  image_path TEXT,
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.product_images (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id UUID NOT NULL REFERENCES public.products(id) ON DELETE CASCADE,
  variant_id UUID REFERENCES public.product_variants(id) ON DELETE SET NULL,
  storage_path TEXT NOT NULL,
  alt_text TEXT NOT NULL DEFAULT '',
  is_primary BOOLEAN NOT NULL DEFAULT false,
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- ---------------------------------------------------------------------------
-- 4. Promotions (also drives storefront announcement bar)
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.promotions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  code TEXT UNIQUE CHECK (code IS NULL OR code = upper(code)),
  title TEXT NOT NULL,
  announcement_text TEXT,
  discount_type TEXT NOT NULL CHECK (discount_type IN ('percent', 'fixed_paise', 'info_only')),
  discount_value BIGINT NOT NULL DEFAULT 0 CHECK (discount_value >= 0),
  min_order_paise BIGINT NOT NULL DEFAULT 0 CHECK (min_order_paise >= 0),
  max_discount_paise BIGINT CHECK (max_discount_paise IS NULL OR max_discount_paise >= 0),
  usage_limit INTEGER CHECK (usage_limit IS NULL OR usage_limit > 0),
  used_count INTEGER NOT NULL DEFAULT 0 CHECK (used_count >= 0),
  show_in_announcement_bar BOOLEAN NOT NULL DEFAULT false,
  is_active BOOLEAN NOT NULL DEFAULT true,
  starts_at TIMESTAMPTZ,
  ends_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CHECK (
    (discount_type = 'percent' AND discount_value <= 100)
    OR discount_type IN ('fixed_paise', 'info_only')
  ),
  CHECK (ends_at IS NULL OR starts_at IS NULL OR ends_at > starts_at)
);

-- ---------------------------------------------------------------------------
-- 5. Orders, Order Items & Append-Only Order Events
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.orders (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_number TEXT NOT NULL UNIQUE CHECK (order_number = upper(order_number)),
  -- Optional user link for future accounts; guest checkout leaves this NULL
  user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  -- Customer details (phone required; email intentionally omitted/nullable for now)
  customer_name TEXT NOT NULL,
  customer_phone TEXT NOT NULL CHECK (customer_phone ~ '^[6-9][0-9]{9}$'),
  customer_email TEXT,
  -- Indian shipping address
  shipping_address_line1 TEXT NOT NULL,
  shipping_address_line2 TEXT,
  shipping_city TEXT NOT NULL,
  shipping_state TEXT NOT NULL,
  shipping_pincode TEXT NOT NULL CHECK (shipping_pincode ~ '^[1-9][0-9]{5}$'),
  -- Payment & gateway tracking (prepaid only)
  payment_gateway TEXT NOT NULL DEFAULT 'razorpay' CHECK (payment_gateway IN ('razorpay', 'cashfree')),
  payment_status TEXT NOT NULL DEFAULT 'pending' CHECK (
    payment_status IN ('pending', 'paid', 'failed', 'abandoned', 'needs_review', 'refund_pending', 'refunded')
  ),
  fulfillment_status TEXT NOT NULL DEFAULT 'unfulfilled' CHECK (
    fulfillment_status IN ('unfulfilled', 'packed', 'shipped', 'in_transit', 'out_for_delivery', 'delivered', 'rto', 'cancelled')
  ),
  gateway_order_id TEXT UNIQUE,
  gateway_payment_id TEXT,
  currency TEXT NOT NULL DEFAULT 'INR' CHECK (currency = 'INR'),
  -- Monetary totals (integer paise)
  subtotal_paise BIGINT NOT NULL CHECK (subtotal_paise >= 0),
  discount_paise BIGINT NOT NULL DEFAULT 0 CHECK (discount_paise >= 0),
  shipping_paise BIGINT NOT NULL DEFAULT 0 CHECK (shipping_paise >= 0),
  tax_paise BIGINT NOT NULL DEFAULT 0 CHECK (tax_paise >= 0),
  total_paise BIGINT NOT NULL CHECK (total_paise >= 0),
  applied_promotion_id UUID REFERENCES public.promotions(id) ON DELETE SET NULL,
  applied_promotion_code TEXT,
  -- Courier / Shiprocket fields (updated by admin app & courier webhook)
  awb_tracking_code TEXT,
  courier_name TEXT,
  shiprocket_order_id TEXT,
  shiprocket_shipment_id TEXT,
  label_url TEXT,
  -- Review / audit notes
  needs_review_reason TEXT,
  internal_notes TEXT,
  -- Key timestamps
  paid_at TIMESTAMPTZ,
  shipped_at TIMESTAMPTZ,
  delivered_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CHECK (total_paise = GREATEST(subtotal_paise - discount_paise, 0) + shipping_paise + tax_paise)
);

CREATE TABLE IF NOT EXISTS public.order_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id UUID NOT NULL REFERENCES public.orders(id) ON DELETE CASCADE,
  product_id UUID REFERENCES public.products(id) ON DELETE SET NULL,
  variant_id UUID REFERENCES public.product_variants(id) ON DELETE SET NULL,
  product_name_snapshot TEXT NOT NULL,
  variant_title_snapshot TEXT NOT NULL,
  sku_snapshot TEXT NOT NULL,
  quantity INTEGER NOT NULL CHECK (quantity > 0),
  mrp_at_purchase_paise BIGINT NOT NULL CHECK (mrp_at_purchase_paise >= 0),
  price_at_purchase_paise BIGINT NOT NULL CHECK (price_at_purchase_paise >= 0),
  line_total_paise BIGINT NOT NULL CHECK (line_total_paise = price_at_purchase_paise * quantity),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.order_events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id UUID NOT NULL REFERENCES public.orders(id) ON DELETE CASCADE,
  event_type TEXT NOT NULL,
  source TEXT NOT NULL CHECK (source IN ('storefront', 'razorpay_webhook', 'courier_webhook', 'admin', 'system')),
  status_from TEXT,
  status_to TEXT,
  message TEXT NOT NULL,
  courier_checkpoint TEXT,
  courier_location TEXT,
  event_key TEXT UNIQUE,
  metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
  occurred_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- ---------------------------------------------------------------------------
-- 6. Reviews (moderated; public reads only status = 'approved')
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.reviews (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id UUID NOT NULL REFERENCES public.products(id) ON DELETE CASCADE,
  author_name TEXT NOT NULL,
  author_city TEXT,
  rating INTEGER NOT NULL CHECK (rating BETWEEN 1 AND 5),
  title TEXT NOT NULL DEFAULT '',
  body TEXT NOT NULL,
  is_verified_purchase BOOLEAN NOT NULL DEFAULT false,
  is_placeholder BOOLEAN NOT NULL DEFAULT false,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected')),
  media_path TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- ---------------------------------------------------------------------------
-- 7. Articles / SEO Guides (clearly labelled placeholders when seeded)
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.articles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  slug TEXT NOT NULL UNIQUE CHECK (slug ~ '^[a-z0-9]+(?:-[a-z0-9]+)*$'),
  title TEXT NOT NULL,
  excerpt TEXT NOT NULL DEFAULT '',
  content_markdown TEXT NOT NULL DEFAULT '',
  category TEXT NOT NULL DEFAULT 'guide',
  cover_image_path TEXT,
  reading_time_min INTEGER NOT NULL DEFAULT 3 CHECK (reading_time_min > 0),
  is_placeholder BOOLEAN NOT NULL DEFAULT false,
  has_unverified_claims BOOLEAN NOT NULL DEFAULT true,
  is_published BOOLEAN NOT NULL DEFAULT false,
  published_at TIMESTAMPTZ,
  seo_title TEXT,
  seo_description TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- ---------------------------------------------------------------------------
-- 8. Webhook Idempotency & Rate Limits (service-role only)
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.webhook_events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  provider TEXT NOT NULL CHECK (provider IN ('razorpay', 'cashfree', 'courier')),
  event_id TEXT NOT NULL,
  event_type TEXT NOT NULL,
  payload_sha256 TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'processing' CHECK (status IN ('processing', 'processed', 'ignored', 'failed')),
  error_message TEXT,
  received_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  processed_at TIMESTAMPTZ,
  UNIQUE (provider, event_id)
);

CREATE TABLE IF NOT EXISTS public.rate_limits (
  key TEXT PRIMARY KEY,
  window_start TIMESTAMPTZ NOT NULL,
  count INTEGER NOT NULL CHECK (count >= 0),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- ---------------------------------------------------------------------------
-- 9. Indexes
-- ---------------------------------------------------------------------------
CREATE INDEX IF NOT EXISTS idx_products_active_sort ON public.products (is_active, sort_order, created_at);
CREATE INDEX IF NOT EXISTS idx_product_variants_product_active ON public.product_variants (product_id, is_active, sort_order);
CREATE INDEX IF NOT EXISTS idx_product_images_product_sort ON public.product_images (product_id, sort_order);
CREATE INDEX IF NOT EXISTS idx_promotions_active_window ON public.promotions (is_active, starts_at, ends_at);
CREATE INDEX IF NOT EXISTS idx_orders_lookup_phone ON public.orders (order_number, customer_phone);
CREATE INDEX IF NOT EXISTS idx_orders_user_id ON public.orders (user_id) WHERE user_id IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_orders_awb ON public.orders (awb_tracking_code) WHERE awb_tracking_code IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_orders_queue ON public.orders (payment_status, fulfillment_status, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_order_items_order ON public.order_items (order_id);
CREATE INDEX IF NOT EXISTS idx_order_events_order_occurred ON public.order_events (order_id, occurred_at ASC, created_at ASC);
CREATE INDEX IF NOT EXISTS idx_reviews_product_status ON public.reviews (product_id, status, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_articles_published ON public.articles (is_published, published_at DESC);

-- ---------------------------------------------------------------------------
-- 10. Utility Triggers (updated_at + append-only order_events)
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at := now();
  RETURN NEW;
END;
$$;

CREATE OR REPLACE FUNCTION public.prevent_order_events_mutation()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  RAISE EXCEPTION 'order_events is append-only; % is not permitted', TG_OP;
END;
$$;

DROP TRIGGER IF EXISTS trg_user_roles_updated_at ON public.user_roles;
CREATE TRIGGER trg_user_roles_updated_at BEFORE UPDATE ON public.user_roles FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_store_settings_updated_at ON public.store_settings;
CREATE TRIGGER trg_store_settings_updated_at BEFORE UPDATE ON public.store_settings FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_products_updated_at ON public.products;
CREATE TRIGGER trg_products_updated_at BEFORE UPDATE ON public.products FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_product_variants_updated_at ON public.product_variants;
CREATE TRIGGER trg_product_variants_updated_at BEFORE UPDATE ON public.product_variants FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_promotions_updated_at ON public.promotions;
CREATE TRIGGER trg_promotions_updated_at BEFORE UPDATE ON public.promotions FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_orders_updated_at ON public.orders;
CREATE TRIGGER trg_orders_updated_at BEFORE UPDATE ON public.orders FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_reviews_updated_at ON public.reviews;
CREATE TRIGGER trg_reviews_updated_at BEFORE UPDATE ON public.reviews FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_articles_updated_at ON public.articles;
CREATE TRIGGER trg_articles_updated_at BEFORE UPDATE ON public.articles FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_order_events_no_update ON public.order_events;
CREATE TRIGGER trg_order_events_no_update BEFORE UPDATE ON public.order_events FOR EACH ROW EXECUTE FUNCTION public.prevent_order_events_mutation();

DROP TRIGGER IF EXISTS trg_order_events_no_delete ON public.order_events;
CREATE TRIGGER trg_order_events_no_delete BEFORE DELETE ON public.order_events FOR EACH ROW EXECUTE FUNCTION public.prevent_order_events_mutation();

-- ---------------------------------------------------------------------------
-- 11. Role Helper & Transactional RPC Functions
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.user_roles
    WHERE user_id = auth.uid()
      AND role = 'admin'
  );
$$;

CREATE OR REPLACE FUNCTION public.fulfillment_status_rank(p_status TEXT)
RETURNS INTEGER
LANGUAGE sql
IMMUTABLE
AS $$
  SELECT CASE p_status
    WHEN 'unfulfilled' THEN 10
    WHEN 'packed' THEN 20
    WHEN 'shipped' THEN 30
    WHEN 'in_transit' THEN 40
    WHEN 'out_for_delivery' THEN 50
    WHEN 'delivered' THEN 100
    WHEN 'rto' THEN 90
    WHEN 'cancelled' THEN 95
    ELSE 0
  END;
$$;

-- Atomically marks an order paid, decrements stock, increments promo usage,
-- and appends an order_events row. Strictly idempotent per (provider, event_id).
CREATE OR REPLACE FUNCTION public.process_order_payment(
  p_provider TEXT,
  p_event_id TEXT,
  p_event_type TEXT,
  p_payload_sha256 TEXT,
  p_gateway_order_id TEXT,
  p_gateway_payment_id TEXT,
  p_amount_paise BIGINT,
  p_currency TEXT
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_order public.orders%ROWTYPE;
  v_webhook_inserted INTEGER;
  v_item RECORD;
  v_stock INTEGER;
  v_shortage_sku TEXT := NULL;
BEGIN
  -- Idempotency gate: insert webhook event if unseen
  INSERT INTO public.webhook_events (provider, event_id, event_type, payload_sha256, status)
  VALUES (p_provider, p_event_id, p_event_type, p_payload_sha256, 'processing')
  ON CONFLICT (provider, event_id) DO NOTHING;

  GET DIAGNOSTICS v_webhook_inserted = ROW_COUNT;
  IF v_webhook_inserted = 0 THEN
    RETURN jsonb_build_object('status', 'duplicate_webhook');
  END IF;

  -- Lock order row
  SELECT * INTO v_order
  FROM public.orders
  WHERE gateway_order_id = p_gateway_order_id
  FOR UPDATE;

  IF NOT FOUND THEN
    UPDATE public.webhook_events
    SET status = 'ignored', error_message = 'order_not_found', processed_at = now()
    WHERE provider = p_provider AND event_id = p_event_id;
    RETURN jsonb_build_object('status', 'order_not_found');
  END IF;

  -- Verify currency and exact amount in integer paise
  IF upper(p_currency) <> v_order.currency OR p_amount_paise <> v_order.total_paise THEN
    UPDATE public.orders
    SET payment_status = 'needs_review',
        needs_review_reason = format(
          'Payment mismatch: expected %s %s, received %s %s',
          v_order.currency, v_order.total_paise, upper(p_currency), p_amount_paise
        )
    WHERE id = v_order.id;

    INSERT INTO public.order_events (
      order_id, event_type, source, status_from, status_to, message, event_key, metadata
    ) VALUES (
      v_order.id,
      'payment_mismatch',
      CASE WHEN p_provider = 'razorpay' THEN 'razorpay_webhook' ELSE 'system' END,
      v_order.payment_status,
      'needs_review',
      'Payment amount or currency did not match order total; flagged for manual review.',
      format('%s:%s:mismatch', p_provider, p_event_id),
      jsonb_build_object(
        'expected_amount_paise', v_order.total_paise,
        'received_amount_paise', p_amount_paise,
        'expected_currency', v_order.currency,
        'received_currency', upper(p_currency),
        'gateway_payment_id', p_gateway_payment_id
      )
    );

    UPDATE public.webhook_events
    SET status = 'processed', error_message = 'amount_or_currency_mismatch', processed_at = now()
    WHERE provider = p_provider AND event_id = p_event_id;

    RETURN jsonb_build_object('status', 'amount_mismatch', 'order_id', v_order.id, 'order_number', v_order.order_number);
  END IF;

  -- Already paid/refunded: do not decrement stock again
  IF v_order.payment_status IN ('paid', 'refund_pending', 'refunded') THEN
    UPDATE public.webhook_events
    SET status = 'ignored', error_message = 'already_processed_status:' || v_order.payment_status, processed_at = now()
    WHERE provider = p_provider AND event_id = p_event_id;

    RETURN jsonb_build_object('status', 'already_paid', 'order_id', v_order.id, 'order_number', v_order.order_number);
  END IF;

  -- Lock all variant rows in deterministic variant_id order to prevent deadlocks
  FOR v_item IN
    SELECT oi.variant_id, oi.sku_snapshot, SUM(oi.quantity)::INTEGER AS required_qty
    FROM public.order_items oi
    WHERE oi.order_id = v_order.id
    GROUP BY oi.variant_id, oi.sku_snapshot
    ORDER BY oi.variant_id NULLS LAST
  LOOP
    IF v_item.variant_id IS NULL THEN
      v_shortage_sku := v_item.sku_snapshot;
      EXIT;
    END IF;

    SELECT stock_qty INTO v_stock
    FROM public.product_variants
    WHERE id = v_item.variant_id
    FOR UPDATE;

    IF NOT FOUND OR v_stock < v_item.required_qty THEN
      v_shortage_sku := v_item.sku_snapshot;
      EXIT;
    END IF;
  END LOOP;

  -- Stock ran out between checkout and capture: never go negative; flag for refund/review
  IF v_shortage_sku IS NOT NULL THEN
    UPDATE public.orders
    SET payment_status = 'needs_review',
        gateway_payment_id = p_gateway_payment_id,
        needs_review_reason = format('Insufficient stock at capture for SKU %s', v_shortage_sku)
    WHERE id = v_order.id;

    INSERT INTO public.order_events (
      order_id, event_type, source, status_from, status_to, message, event_key, metadata
    ) VALUES (
      v_order.id,
      'stock_shortage_after_payment',
      CASE WHEN p_provider = 'razorpay' THEN 'razorpay_webhook' ELSE 'system' END,
      v_order.payment_status,
      'needs_review',
      format('Payment captured but stock unavailable for %s. Flagged for refund or review.', v_shortage_sku),
      format('%s:%s:shortage', p_provider, p_event_id),
      jsonb_build_object('sku', v_shortage_sku, 'gateway_payment_id', p_gateway_payment_id)
    );

    UPDATE public.webhook_events
    SET status = 'processed', error_message = 'insufficient_stock', processed_at = now()
    WHERE provider = p_provider AND event_id = p_event_id;

    RETURN jsonb_build_object(
      'status', 'insufficient_stock',
      'order_id', v_order.id,
      'order_number', v_order.order_number,
      'sku', v_shortage_sku
    );
  END IF;

  -- Decrement stock atomically (safe because rows are locked & verified above)
  UPDATE public.product_variants pv
  SET stock_qty = pv.stock_qty - agg.required_qty
  FROM (
    SELECT variant_id, SUM(quantity)::INTEGER AS required_qty
    FROM public.order_items
    WHERE order_id = v_order.id
    GROUP BY variant_id
  ) agg
  WHERE pv.id = agg.variant_id;

  -- Increment promotion usage count if applicable
  IF v_order.applied_promotion_id IS NOT NULL THEN
    UPDATE public.promotions
    SET used_count = used_count + 1
    WHERE id = v_order.applied_promotion_id;
  END IF;

  -- Mark order paid
  UPDATE public.orders
  SET payment_status = 'paid',
      gateway_payment_id = p_gateway_payment_id,
      paid_at = COALESCE(paid_at, now()),
      needs_review_reason = NULL
  WHERE id = v_order.id;

  INSERT INTO public.order_events (
    order_id, event_type, source, status_from, status_to, message, event_key, metadata
  ) VALUES (
    v_order.id,
    'payment_captured',
    CASE WHEN p_provider = 'razorpay' THEN 'razorpay_webhook' ELSE 'system' END,
    v_order.payment_status,
    'paid',
    'Payment verified and captured. Order confirmed for fulfillment.',
    format('%s:%s:paid', p_provider, p_event_id),
    jsonb_build_object('gateway_payment_id', p_gateway_payment_id, 'amount_paise', p_amount_paise)
  );

  UPDATE public.webhook_events
  SET status = 'processed', processed_at = now()
  WHERE provider = p_provider AND event_id = p_event_id;

  RETURN jsonb_build_object('status', 'paid', 'order_id', v_order.id, 'order_number', v_order.order_number);
END;
$$;

-- Handles failed or abandoned payment notifications without overwriting paid/refunded orders
CREATE OR REPLACE FUNCTION public.mark_order_payment_failed(
  p_provider TEXT,
  p_event_id TEXT,
  p_event_type TEXT,
  p_payload_sha256 TEXT,
  p_gateway_order_id TEXT,
  p_gateway_payment_id TEXT,
  p_reason TEXT,
  p_target_status TEXT DEFAULT 'failed'
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_order public.orders%ROWTYPE;
  v_webhook_inserted INTEGER;
BEGIN
  IF p_target_status NOT IN ('failed', 'abandoned') THEN
    RAISE EXCEPTION 'Invalid failure status: %', p_target_status;
  END IF;

  INSERT INTO public.webhook_events (provider, event_id, event_type, payload_sha256, status)
  VALUES (p_provider, p_event_id, p_event_type, p_payload_sha256, 'processing')
  ON CONFLICT (provider, event_id) DO NOTHING;

  GET DIAGNOSTICS v_webhook_inserted = ROW_COUNT;
  IF v_webhook_inserted = 0 THEN
    RETURN jsonb_build_object('status', 'duplicate_webhook');
  END IF;

  SELECT * INTO v_order
  FROM public.orders
  WHERE gateway_order_id = p_gateway_order_id
  FOR UPDATE;

  IF NOT FOUND THEN
    UPDATE public.webhook_events
    SET status = 'ignored', error_message = 'order_not_found', processed_at = now()
    WHERE provider = p_provider AND event_id = p_event_id;
    RETURN jsonb_build_object('status', 'order_not_found');
  END IF;

  IF v_order.payment_status IN ('paid', 'needs_review', 'refund_pending', 'refunded') THEN
    UPDATE public.webhook_events
    SET status = 'ignored', error_message = 'status_protected:' || v_order.payment_status, processed_at = now()
    WHERE provider = p_provider AND event_id = p_event_id;
    RETURN jsonb_build_object('status', 'ignored', 'order_id', v_order.id);
  END IF;

  UPDATE public.orders
  SET payment_status = p_target_status,
      gateway_payment_id = COALESCE(p_gateway_payment_id, gateway_payment_id)
  WHERE id = v_order.id;

  INSERT INTO public.order_events (
    order_id, event_type, source, status_from, status_to, message, event_key, metadata
  ) VALUES (
    v_order.id,
    'payment_' || p_target_status,
    CASE WHEN p_provider = 'razorpay' THEN 'razorpay_webhook' ELSE 'system' END,
    v_order.payment_status,
    p_target_status,
    COALESCE(NULLIF(p_reason, ''), 'Payment was not completed.'),
    format('%s:%s:%s', p_provider, p_event_id, p_target_status),
    jsonb_build_object('gateway_payment_id', p_gateway_payment_id)
  );

  UPDATE public.webhook_events
  SET status = 'processed', processed_at = now()
  WHERE provider = p_provider AND event_id = p_event_id;

  RETURN jsonb_build_object('status', p_target_status, 'order_id', v_order.id, 'order_number', v_order.order_number);
END;
$$;

-- Handles idempotent refund webhook updates
CREATE OR REPLACE FUNCTION public.mark_order_refunded(
  p_provider TEXT,
  p_event_id TEXT,
  p_event_type TEXT,
  p_payload_sha256 TEXT,
  p_gateway_payment_id TEXT,
  p_amount_paise BIGINT
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_order public.orders%ROWTYPE;
  v_webhook_inserted INTEGER;
BEGIN
  INSERT INTO public.webhook_events (provider, event_id, event_type, payload_sha256, status)
  VALUES (p_provider, p_event_id, p_event_type, p_payload_sha256, 'processing')
  ON CONFLICT (provider, event_id) DO NOTHING;

  GET DIAGNOSTICS v_webhook_inserted = ROW_COUNT;
  IF v_webhook_inserted = 0 THEN
    RETURN jsonb_build_object('status', 'duplicate_webhook');
  END IF;

  SELECT * INTO v_order
  FROM public.orders
  WHERE gateway_payment_id = p_gateway_payment_id
  FOR UPDATE;

  IF NOT FOUND THEN
    UPDATE public.webhook_events
    SET status = 'ignored', error_message = 'order_not_found', processed_at = now()
    WHERE provider = p_provider AND event_id = p_event_id;
    RETURN jsonb_build_object('status', 'order_not_found');
  END IF;

  IF v_order.payment_status = 'refunded' THEN
    UPDATE public.webhook_events
    SET status = 'ignored', error_message = 'already_refunded', processed_at = now()
    WHERE provider = p_provider AND event_id = p_event_id;
    RETURN jsonb_build_object('status', 'already_refunded', 'order_id', v_order.id);
  END IF;

  UPDATE public.orders
  SET payment_status = 'refunded'
  WHERE id = v_order.id;

  INSERT INTO public.order_events (
    order_id, event_type, source, status_from, status_to, message, event_key, metadata
  ) VALUES (
    v_order.id,
    'payment_refunded',
    CASE WHEN p_provider = 'razorpay' THEN 'razorpay_webhook' ELSE 'system' END,
    v_order.payment_status,
    'refunded',
    'Refund processed for this order.',
    format('%s:%s:refunded', p_provider, p_event_id),
    jsonb_build_object('gateway_payment_id', p_gateway_payment_id, 'amount_paise', p_amount_paise)
  );

  UPDATE public.webhook_events
  SET status = 'processed', processed_at = now()
  WHERE provider = p_provider AND event_id = p_event_id;

  RETURN jsonb_build_object('status', 'refunded', 'order_id', v_order.id, 'order_number', v_order.order_number);
END;
$$;

-- Idempotent & monotonic courier scan processor.
-- Delivered orders NEVER move backwards; out-of-order scans still append timeline events.
CREATE OR REPLACE FUNCTION public.record_courier_event(
  p_awb_tracking_code TEXT,
  p_event_key TEXT,
  p_mapped_status TEXT,
  p_checkpoint TEXT,
  p_location TEXT,
  p_message TEXT,
  p_occurred_at TIMESTAMPTZ,
  p_source TEXT DEFAULT 'courier_webhook',
  p_metadata JSONB DEFAULT '{}'::jsonb
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_order public.orders%ROWTYPE;
  v_current_rank INTEGER;
  v_next_rank INTEGER;
  v_status_updated BOOLEAN := false;
BEGIN
  IF p_mapped_status NOT IN ('shipped', 'in_transit', 'out_for_delivery', 'delivered', 'rto') THEN
    RAISE EXCEPTION 'Invalid mapped courier status: %', p_mapped_status;
  END IF;

  IF p_source NOT IN ('courier_webhook', 'admin', 'system') THEN
    RAISE EXCEPTION 'Invalid event source: %', p_source;
  END IF;

  -- Check duplicate event_key early
  IF EXISTS (SELECT 1 FROM public.order_events WHERE event_key = p_event_key) THEN
    RETURN jsonb_build_object('status', 'duplicate_event');
  END IF;

  SELECT * INTO v_order
  FROM public.orders
  WHERE awb_tracking_code = p_awb_tracking_code
  FOR UPDATE;

  IF NOT FOUND THEN
    RETURN jsonb_build_object('status', 'order_not_found');
  END IF;

  v_current_rank := public.fulfillment_status_rank(v_order.fulfillment_status);
  v_next_rank := public.fulfillment_status_rank(p_mapped_status);

  -- Append immutable tracking checkpoint (deduped by event_key)
  INSERT INTO public.order_events (
    order_id, event_type, source, status_from, status_to, message,
    courier_checkpoint, courier_location, event_key, metadata, occurred_at
  ) VALUES (
    v_order.id,
    'courier_scan',
    p_source,
    v_order.fulfillment_status,
    CASE
      WHEN v_order.fulfillment_status = 'delivered' THEN 'delivered'
      WHEN v_next_rank > v_current_rank THEN p_mapped_status
      ELSE v_order.fulfillment_status
    END,
    p_message,
    p_checkpoint,
    p_location,
    p_event_key,
    COALESCE(p_metadata, '{}'::jsonb),
    COALESCE(p_occurred_at, now())
  )
  ON CONFLICT (event_key) DO NOTHING;

  -- Advance fulfillment_status ONLY if strictly moving forward and NOT already delivered
  IF v_order.fulfillment_status <> 'delivered' AND v_next_rank > v_current_rank THEN
    UPDATE public.orders
    SET fulfillment_status = p_mapped_status,
        shipped_at = CASE
          WHEN p_mapped_status IN ('shipped', 'in_transit', 'out_for_delivery', 'delivered')
            THEN COALESCE(shipped_at, COALESCE(p_occurred_at, now()))
          ELSE shipped_at
        END,
        delivered_at = CASE
          WHEN p_mapped_status = 'delivered'
            THEN COALESCE(delivered_at, COALESCE(p_occurred_at, now()))
          ELSE delivered_at
        END
    WHERE id = v_order.id;
    v_status_updated := true;
  END IF;

  RETURN jsonb_build_object(
    'status', 'recorded',
    'order_id', v_order.id,
    'order_number', v_order.order_number,
    'status_updated', v_status_updated,
    'fulfillment_status', CASE WHEN v_status_updated THEN p_mapped_status ELSE v_order.fulfillment_status END
  );
END;
$$;

-- Atomic fixed-window rate limiter for public storefront endpoints
CREATE OR REPLACE FUNCTION public.check_rate_limit(
  p_key TEXT,
  p_window_seconds INTEGER,
  p_max_requests INTEGER
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_now TIMESTAMPTZ := now();
  v_window_start TIMESTAMPTZ;
  v_count INTEGER;
BEGIN
  IF p_window_seconds <= 0 OR p_max_requests <= 0 THEN
    RAISE EXCEPTION 'Invalid rate limit window or max';
  END IF;

  INSERT INTO public.rate_limits (key, window_start, count, updated_at)
  VALUES (p_key, v_now, 1, v_now)
  ON CONFLICT (key) DO UPDATE
  SET
    window_start = CASE
      WHEN public.rate_limits.window_start + make_interval(secs => p_window_seconds) <= v_now
        THEN v_now
      ELSE public.rate_limits.window_start
    END,
    count = CASE
      WHEN public.rate_limits.window_start + make_interval(secs => p_window_seconds) <= v_now
        THEN 1
      ELSE public.rate_limits.count + 1
    END,
    updated_at = v_now
  RETURNING window_start, count INTO v_window_start, v_count;

  RETURN jsonb_build_object(
    'allowed', v_count <= p_max_requests,
    'remaining', GREATEST(p_max_requests - v_count, 0),
    'reset_at', v_window_start + make_interval(secs => p_window_seconds)
  );
END;
$$;
