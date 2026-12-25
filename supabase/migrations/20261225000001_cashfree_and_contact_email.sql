-- ALUMIST — Make Cashfree active default payment gateway & add single contact email
-- Safe and idempotent to re-run on existing Supabase databases.

-- 1. Single contact email column in store_settings (no customer emails collected)
ALTER TABLE public.store_settings
  ADD COLUMN IF NOT EXISTS support_email TEXT NOT NULL DEFAULT 'contactalumist@gmail.com';

UPDATE public.store_settings
SET support_email = 'contactalumist@gmail.com'
WHERE id = 1 AND (support_email IS NULL OR btrim(support_email) = '');

-- 2. Default payment_gateway on new orders -> cashfree (razorpay stays supported)
ALTER TABLE public.orders
  ALTER COLUMN payment_gateway SET DEFAULT 'cashfree';

-- 3. Allow cashfree_webhook as an order_events source
ALTER TABLE public.order_events DROP CONSTRAINT IF EXISTS order_events_source_check;
ALTER TABLE public.order_events
  ADD CONSTRAINT order_events_source_check
  CHECK (source IN ('storefront', 'cashfree_webhook', 'razorpay_webhook', 'courier_webhook', 'admin', 'system'));

-- 4. Update atomic payment RPCs to record accurate webhook source for Cashfree and Razorpay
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
  v_item RECORD;
  v_stock INTEGER;
  v_shortage_sku TEXT := NULL;
  v_webhook_inserted INTEGER;
  v_source TEXT;
BEGIN
  v_source := CASE
    WHEN p_provider = 'cashfree' THEN 'cashfree_webhook'
    WHEN p_provider = 'razorpay' THEN 'razorpay_webhook'
    ELSE 'system'
  END;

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
      v_source,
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

  IF v_order.payment_status IN ('paid', 'refund_pending', 'refunded') THEN
    UPDATE public.webhook_events
    SET status = 'ignored', error_message = 'already_processed_status:' || v_order.payment_status, processed_at = now()
    WHERE provider = p_provider AND event_id = p_event_id;

    RETURN jsonb_build_object('status', 'already_paid', 'order_id', v_order.id, 'order_number', v_order.order_number);
  END IF;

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
      v_source,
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

  UPDATE public.product_variants pv
  SET stock_qty = pv.stock_qty - agg.required_qty
  FROM (
    SELECT variant_id, SUM(quantity)::INTEGER AS required_qty
    FROM public.order_items
    WHERE order_id = v_order.id
    GROUP BY variant_id
  ) agg
  WHERE pv.id = agg.variant_id;

  IF v_order.applied_promotion_id IS NOT NULL THEN
    UPDATE public.promotions
    SET used_count = used_count + 1
    WHERE id = v_order.applied_promotion_id;
  END IF;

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
    v_source,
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
  v_source TEXT;
BEGIN
  IF p_target_status NOT IN ('failed', 'abandoned') THEN
    RAISE EXCEPTION 'Invalid failure status: %', p_target_status;
  END IF;

  v_source := CASE
    WHEN p_provider = 'cashfree' THEN 'cashfree_webhook'
    WHEN p_provider = 'razorpay' THEN 'razorpay_webhook'
    ELSE 'system'
  END;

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
    v_source,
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
  v_source TEXT;
BEGIN
  v_source := CASE
    WHEN p_provider = 'cashfree' THEN 'cashfree_webhook'
    WHEN p_provider = 'razorpay' THEN 'razorpay_webhook'
    ELSE 'system'
  END;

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
    v_source,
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
