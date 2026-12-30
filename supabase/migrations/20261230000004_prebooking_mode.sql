-- Pre-booking mode (default ON for launch testing; no payment collected yet)
-- Preserves all Razorpay / paid-checkout functionality intact so switching back needs zero code edits.

-- ---------------------------------------------------------------------------
-- 1. store_settings: live Checkout Mode toggle (default: prebooking)
-- ---------------------------------------------------------------------------
ALTER TABLE public.store_settings
  ADD COLUMN IF NOT EXISTS checkout_mode TEXT NOT NULL DEFAULT 'prebooking';

DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conname = 'store_settings_checkout_mode_check'
      AND conrelid = 'public.store_settings'::regclass
  ) THEN
    ALTER TABLE public.store_settings DROP CONSTRAINT store_settings_checkout_mode_check;
  END IF;
END $$;

ALTER TABLE public.store_settings
  ADD CONSTRAINT store_settings_checkout_mode_check
  CHECK (checkout_mode IN ('prebooking', 'paid'));

-- ---------------------------------------------------------------------------
-- 2. orders: pre-booking status, gateway='none', idempotency & stock flags
-- ---------------------------------------------------------------------------
ALTER TABLE public.orders
  ADD COLUMN IF NOT EXISTS is_prebooking BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS idempotency_key TEXT,
  ADD COLUMN IF NOT EXISTS stock_decremented_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS stock_restored_at TIMESTAMPTZ;

CREATE UNIQUE INDEX IF NOT EXISTS orders_idempotency_key_unique_idx
  ON public.orders (idempotency_key)
  WHERE idempotency_key IS NOT NULL;

CREATE INDEX IF NOT EXISTS orders_prebooking_phone_idx
  ON public.orders (customer_phone, is_prebooking, fulfillment_status)
  WHERE is_prebooking = true;

DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conname = 'orders_payment_status_check'
      AND conrelid = 'public.orders'::regclass
  ) THEN
    ALTER TABLE public.orders DROP CONSTRAINT orders_payment_status_check;
  END IF;
END $$;

ALTER TABLE public.orders
  ADD CONSTRAINT orders_payment_status_check CHECK (
    payment_status IN (
      'pending',
      'paid',
      'not_required',
      'failed',
      'abandoned',
      'needs_review',
      'refund_pending',
      'refunded'
    )
  );

DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conname = 'orders_payment_gateway_check'
      AND conrelid = 'public.orders'::regclass
  ) THEN
    ALTER TABLE public.orders DROP CONSTRAINT orders_payment_gateway_check;
  END IF;
END $$;

ALTER TABLE public.orders
  ADD CONSTRAINT orders_payment_gateway_check CHECK (
    payment_gateway IN ('razorpay', 'cashfree', 'none')
  );

-- ---------------------------------------------------------------------------
-- 3. notification_logs: allow 'order_prebooked' alert type
-- ---------------------------------------------------------------------------
DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conname = 'notification_logs_alert_type_check'
      AND conrelid = 'public.notification_logs'::regclass
  ) THEN
    ALTER TABLE public.notification_logs DROP CONSTRAINT notification_logs_alert_type_check;
  END IF;
END $$;

ALTER TABLE public.notification_logs
  ADD CONSTRAINT notification_logs_alert_type_check CHECK (
    alert_type IN (
      'order_paid',
      'order_prebooked',
      'order_needs_review',
      'order_refunded',
      'test_alert'
    )
  );

-- ---------------------------------------------------------------------------
-- 4. Atomic RPC: create_prebooking_order
--    - Strictly idempotent per idempotency_key
--    - Enforces max open pre-bookings per phone under advisory lock
--    - Locks variants deterministically & prevents negative stock
--    - Decrements stock exactly once in the same transaction
--    - Never creates any payment gateway order
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.create_prebooking_order(
  p_order_number TEXT,
  p_idempotency_key TEXT,
  p_customer_name TEXT,
  p_customer_phone TEXT,
  p_address_line1 TEXT,
  p_address_line2 TEXT,
  p_city TEXT,
  p_state TEXT,
  p_pincode TEXT,
  p_subtotal_paise BIGINT,
  p_discount_paise BIGINT,
  p_shipping_paise BIGINT,
  p_tax_paise BIGINT,
  p_total_paise BIGINT,
  p_promo_id UUID,
  p_promo_code TEXT,
  p_items JSONB,
  p_max_open_per_phone INTEGER DEFAULT 3
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_existing public.orders%ROWTYPE;
  v_open_count INTEGER;
  v_order_id UUID;
  v_req RECORD;
  v_stock INTEGER;
  v_sku TEXT;
BEGIN
  -- Serialize per-phone and per-idempotency-key checks safely
  PERFORM pg_advisory_xact_lock(hashtext('prebooking_phone:' || p_customer_phone));

  -- 1. Idempotency check
  IF NULLIF(trim(COALESCE(p_idempotency_key, '')), '') IS NOT NULL THEN
    SELECT * INTO v_existing
    FROM public.orders
    WHERE idempotency_key = trim(p_idempotency_key)
    LIMIT 1;

    IF FOUND THEN
      RETURN jsonb_build_object(
        'status', 'duplicate',
        'order_id', v_existing.id,
        'order_number', v_existing.order_number,
        'total_paise', v_existing.total_paise,
        'payment_status', v_existing.payment_status
      );
    END IF;
  END IF;

  -- 2. Limit open pre-bookings per phone number
  SELECT COUNT(*)::INTEGER INTO v_open_count
  FROM public.orders
  WHERE customer_phone = p_customer_phone
    AND is_prebooking = true
    AND fulfillment_status NOT IN ('delivered', 'cancelled', 'returned');

  IF v_open_count >= GREATEST(COALESCE(p_max_open_per_phone, 3), 1) THEN
    RETURN jsonb_build_object(
      'status', 'phone_limit_reached',
      'open_count', v_open_count,
      'max_allowed', GREATEST(COALESCE(p_max_open_per_phone, 3), 1)
    );
  END IF;

  -- 3. Lock all requested variants in deterministic order & verify stock
  FOR v_req IN
    SELECT
      (item->>'variant_id')::UUID AS variant_id,
      SUM((item->>'quantity')::INTEGER)::INTEGER AS required_qty,
      MIN(item->>'sku_snapshot') AS sku_snapshot
    FROM jsonb_array_elements(p_items) AS item
    GROUP BY (item->>'variant_id')::UUID
    ORDER BY (item->>'variant_id')::UUID
  LOOP
    SELECT stock_qty, sku INTO v_stock, v_sku
    FROM public.product_variants
    WHERE id = v_req.variant_id
      AND is_active = true
    FOR UPDATE;

    IF NOT FOUND THEN
      RETURN jsonb_build_object(
        'status', 'variant_unavailable',
        'sku', COALESCE(v_req.sku_snapshot, '')
      );
    END IF;

    IF v_stock < v_req.required_qty THEN
      RETURN jsonb_build_object(
        'status', 'insufficient_stock',
        'sku', v_sku,
        'available_qty', v_stock,
        'requested_qty', v_req.required_qty
      );
    END IF;
  END LOOP;

  -- 4. Decrement stock atomically (safe: stock_qty >= required_qty verified under row lock)
  FOR v_req IN
    SELECT
      (item->>'variant_id')::UUID AS variant_id,
      SUM((item->>'quantity')::INTEGER)::INTEGER AS required_qty
    FROM jsonb_array_elements(p_items) AS item
    GROUP BY (item->>'variant_id')::UUID
    ORDER BY (item->>'variant_id')::UUID
  LOOP
    UPDATE public.product_variants
    SET stock_qty = stock_qty - v_req.required_qty,
        updated_at = now()
    WHERE id = v_req.variant_id;
  END LOOP;

  -- 5. Create pre-booking order record (no gateway order ID, payment not required)
  INSERT INTO public.orders (
    order_number,
    customer_name,
    customer_phone,
    shipping_address_line1,
    shipping_address_line2,
    shipping_city,
    shipping_state,
    shipping_pincode,
    payment_gateway,
    payment_status,
    fulfillment_status,
    gateway_order_id,
    gateway_payment_id,
    currency,
    subtotal_paise,
    discount_paise,
    shipping_paise,
    tax_paise,
    total_paise,
    applied_promotion_id,
    applied_promotion_code,
    is_prebooking,
    idempotency_key,
    stock_decremented_at
  ) VALUES (
    upper(trim(p_order_number)),
    p_customer_name,
    p_customer_phone,
    p_address_line1,
    NULLIF(trim(COALESCE(p_address_line2, '')), ''),
    p_city,
    p_state,
    p_pincode,
    'none',
    'not_required',
    'unfulfilled',
    NULL,
    NULL,
    'INR',
    p_subtotal_paise,
    p_discount_paise,
    p_shipping_paise,
    p_tax_paise,
    p_total_paise,
    p_promo_id,
    p_promo_code,
    true,
    NULLIF(trim(COALESCE(p_idempotency_key, '')), ''),
    now()
  )
  RETURNING id INTO v_order_id;

  -- 6. Insert order items
  INSERT INTO public.order_items (
    order_id,
    product_id,
    variant_id,
    product_name_snapshot,
    variant_title_snapshot,
    sku_snapshot,
    quantity,
    mrp_at_purchase_paise,
    price_at_purchase_paise,
    line_total_paise
  )
  SELECT
    v_order_id,
    NULLIF(item->>'product_id', '')::UUID,
    (item->>'variant_id')::UUID,
    item->>'product_name_snapshot',
    item->>'variant_title_snapshot',
    item->>'sku_snapshot',
    (item->>'quantity')::INTEGER,
    (item->>'mrp_at_purchase_paise')::BIGINT,
    (item->>'price_at_purchase_paise')::BIGINT,
    (item->>'line_total_paise')::BIGINT
  FROM jsonb_array_elements(p_items) AS item;

  -- 7. Increment promotion usage count if applied
  IF p_promo_id IS NOT NULL AND p_discount_paise > 0 THEN
    UPDATE public.promotions
    SET used_count = used_count + 1,
        updated_at = now()
    WHERE id = p_promo_id;
  END IF;

  -- 8. Record append-only creation event
  INSERT INTO public.order_events (
    order_id,
    event_type,
    source,
    status_from,
    status_to,
    message,
    event_key,
    metadata
  ) VALUES (
    v_order_id,
    'prebooking_created',
    'storefront',
    NULL,
    'not_required',
    'Pre-booking received. Payment not taken; awaiting confirmation call.',
    'prebooking_created:' || v_order_id::text,
    jsonb_build_object('is_prebooking', true, 'stock_decremented', true)
  );

  RETURN jsonb_build_object(
    'status', 'created',
    'order_id', v_order_id,
    'order_number', upper(trim(p_order_number)),
    'total_paise', p_total_paise,
    'payment_status', 'not_required'
  );
END;
$$;

REVOKE ALL ON FUNCTION public.create_prebooking_order(
  TEXT, TEXT, TEXT, TEXT, TEXT, TEXT, TEXT, TEXT, TEXT,
  BIGINT, BIGINT, BIGINT, BIGINT, BIGINT, UUID, TEXT, JSONB, INTEGER
) FROM PUBLIC, anon, authenticated;

GRANT EXECUTE ON FUNCTION public.create_prebooking_order(
  TEXT, TEXT, TEXT, TEXT, TEXT, TEXT, TEXT, TEXT, TEXT,
  BIGINT, BIGINT, BIGINT, BIGINT, BIGINT, UUID, TEXT, JSONB, INTEGER
) TO service_role;

-- ---------------------------------------------------------------------------
-- 5. Update record_manual_order_status to restore stock ONCE when cancelling
--    a pre-booking whose stock was decremented on creation.
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.record_manual_order_status(
  p_order_id UUID,
  p_next_status TEXT,
  p_note TEXT DEFAULT NULL,
  p_delivery_person_name TEXT DEFAULT NULL,
  p_delivery_person_phone TEXT DEFAULT NULL,
  p_expected_delivery_time TEXT DEFAULT NULL,
  p_event_key TEXT DEFAULT NULL
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_order public.orders%ROWTYPE;
  v_current_rank INT;
  v_next_rank INT;
  v_allowed BOOLEAN := false;
  v_event_key TEXT;
  v_message TEXT;
  v_inserted_event_id UUID;
  v_item RECORD;
  v_stock_restored BOOLEAN := false;
BEGIN
  IF p_next_status NOT IN ('confirmed', 'packed', 'out_for_delivery', 'delivered', 'cancelled', 'returned') THEN
    RETURN jsonb_build_object('status', 'invalid_status');
  END IF;

  SELECT * INTO v_order
  FROM public.orders
  WHERE id = p_order_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RETURN jsonb_build_object('status', 'order_not_found');
  END IF;

  v_event_key := COALESCE(
    NULLIF(trim(p_event_key), ''),
    'manual:' || p_order_id::text || ':' || p_next_status || ':' || extract(epoch from clock_timestamp())::text
  );

  IF EXISTS (SELECT 1 FROM public.order_events WHERE event_key = v_event_key) THEN
    RETURN jsonb_build_object(
      'status', 'duplicate_event',
      'order_id', v_order.id,
      'fulfillment_status', v_order.fulfillment_status
    );
  END IF;

  v_current_rank := CASE v_order.fulfillment_status
    WHEN 'unfulfilled' THEN 10
    WHEN 'confirmed' THEN 15
    WHEN 'packed' THEN 20
    WHEN 'shipped' THEN 30
    WHEN 'in_transit' THEN 40
    WHEN 'out_for_delivery' THEN 50
    WHEN 'rto' THEN 90
    WHEN 'cancelled' THEN 95
    WHEN 'delivered' THEN 100
    WHEN 'returned' THEN 110
    ELSE 0
  END;

  v_next_rank := CASE p_next_status
    WHEN 'confirmed' THEN 15
    WHEN 'packed' THEN 20
    WHEN 'out_for_delivery' THEN 50
    WHEN 'cancelled' THEN 95
    WHEN 'delivered' THEN 100
    WHEN 'returned' THEN 110
    ELSE 0
  END;

  IF v_order.fulfillment_status IN ('returned', 'cancelled') THEN
    v_allowed := false;
  ELSIF p_next_status = 'returned' THEN
    v_allowed := (v_order.fulfillment_status = 'delivered');
  ELSIF v_order.fulfillment_status = 'delivered' THEN
    v_allowed := false;
  ELSE
    v_allowed := (v_next_rank > v_current_rank);
  END IF;

  IF NOT v_allowed THEN
    RETURN jsonb_build_object(
      'status', 'transition_blocked',
      'order_id', v_order.id,
      'current_status', v_order.fulfillment_status,
      'requested_status', p_next_status
    );
  END IF;

  -- Restore stock exactly once if cancelling a pre-booking
  IF p_next_status = 'cancelled'
     AND v_order.is_prebooking = true
     AND v_order.stock_decremented_at IS NOT NULL
     AND v_order.stock_restored_at IS NULL THEN
    FOR v_item IN
      SELECT oi.variant_id, SUM(oi.quantity)::INTEGER AS restore_qty
      FROM public.order_items oi
      WHERE oi.order_id = v_order.id
        AND oi.variant_id IS NOT NULL
      GROUP BY oi.variant_id
      ORDER BY oi.variant_id
    LOOP
      UPDATE public.product_variants
      SET stock_qty = stock_qty + v_item.restore_qty,
          updated_at = now()
      WHERE id = v_item.variant_id;
    END LOOP;
    v_stock_restored := true;
  END IF;

  UPDATE public.orders
  SET
    fulfillment_status = p_next_status,
    delivery_person_name = COALESCE(NULLIF(trim(p_delivery_person_name), ''), delivery_person_name),
    delivery_person_phone = COALESCE(NULLIF(trim(p_delivery_person_phone), ''), delivery_person_phone),
    expected_delivery_time = COALESCE(NULLIF(trim(p_expected_delivery_time), ''), expected_delivery_time),
    shipped_at = CASE
      WHEN p_next_status = 'out_for_delivery' THEN COALESCE(shipped_at, now())
      ELSE shipped_at
    END,
    delivered_at = CASE
      WHEN p_next_status = 'delivered' THEN COALESCE(delivered_at, now())
      ELSE delivered_at
    END,
    stock_restored_at = CASE
      WHEN v_stock_restored THEN now()
      ELSE stock_restored_at
    END,
    updated_at = now()
  WHERE id = v_order.id;

  v_message := CASE
    WHEN NULLIF(trim(p_note), '') IS NOT NULL THEN
      'Order marked ' || replace(p_next_status, '_', ' ') || ' — ' || trim(p_note)
    ELSE
      'Order marked ' || replace(p_next_status, '_', ' ') || '.'
  END;

  INSERT INTO public.order_events (
    order_id, event_type, source, status_from, status_to,
    message, event_key, metadata, occurred_at
  ) VALUES (
    v_order.id,
    'manual_status_' || p_next_status,
    'admin',
    v_order.fulfillment_status,
    p_next_status,
    v_message,
    v_event_key,
    jsonb_build_object(
      'manual', true,
      'note', NULLIF(trim(p_note), ''),
      'stock_restored', v_stock_restored
    ),
    now()
  )
  RETURNING id INTO v_inserted_event_id;

  IF v_stock_restored THEN
    INSERT INTO public.order_events (
      order_id, event_type, source, status_from, status_to,
      message, event_key, metadata, occurred_at
    ) VALUES (
      v_order.id,
      'stock_restored',
      'system',
      v_order.fulfillment_status,
      p_next_status,
      'Pre-booking cancelled: reserved stock restored once.',
      'stock_restored:' || v_order.id::text,
      jsonb_build_object('is_prebooking', true),
      now()
    )
    ON CONFLICT (event_key) DO NOTHING;
  END IF;

  RETURN jsonb_build_object(
    'status', 'updated',
    'order_id', v_order.id,
    'previous_status', v_order.fulfillment_status,
    'fulfillment_status', p_next_status,
    'stock_restored', v_stock_restored,
    'event_id', v_inserted_event_id
  );
END;
$$;

REVOKE ALL ON FUNCTION public.record_manual_order_status(UUID, TEXT, TEXT, TEXT, TEXT, TEXT, TEXT) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.record_manual_order_status(UUID, TEXT, TEXT, TEXT, TEXT, TEXT, TEXT) TO service_role;
