-- Alumist update brief migration:
-- 1) Brand name -> 'Alumist', neutral announcement text
-- 2) Orders default gateway -> 'razorpay', add manual delivery columns & 'confirmed'/'returned' statuses
-- 3) Serviceable PIN codes table seeded with standard Delhi PIN block (110001-110097)
-- 4) notification_logs table for send-once merchant email alerts & failure visibility
-- 5) Atomic record_manual_order_status RPC enforcing strict status ordering
-- Safe and idempotent to re-run.

UPDATE public.store_settings
SET
  brand_name = 'Alumist',
  updated_at = now()
WHERE id = 1;

UPDATE public.promotions
SET
  announcement_text = 'Free delivery above ₹699',
  updated_at = now()
WHERE id = '33333333-3333-4333-8333-333333333301'
  AND announcement_text ILIKE '%across India%';

-- ---------------------------------------------------------------------------
-- Orders: Razorpay default, manual delivery columns, expanded status constraint
-- ---------------------------------------------------------------------------
ALTER TABLE public.orders
  ALTER COLUMN payment_gateway SET DEFAULT 'razorpay';

ALTER TABLE public.orders
  ADD COLUMN IF NOT EXISTS delivery_person_name TEXT,
  ADD COLUMN IF NOT EXISTS delivery_person_phone TEXT,
  ADD COLUMN IF NOT EXISTS expected_delivery_time TEXT;

DO $$
BEGIN
  IF EXISTS (
    SELECT 1
    FROM pg_constraint
    WHERE conname = 'orders_fulfillment_status_check'
      AND conrelid = 'public.orders'::regclass
  ) THEN
    ALTER TABLE public.orders DROP CONSTRAINT orders_fulfillment_status_check;
  END IF;
END $$;

ALTER TABLE public.orders
  ADD CONSTRAINT orders_fulfillment_status_check CHECK (
    fulfillment_status IN (
      'unfulfilled',
      'confirmed',
      'packed',
      'shipped',
      'in_transit',
      'out_for_delivery',
      'delivered',
      'rto',
      'returned',
      'cancelled'
    )
  );

-- ---------------------------------------------------------------------------
-- Serviceable PIN codes (admin-editable; enforced server-side at checkout)
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.serviceable_pincodes (
  pincode TEXT PRIMARY KEY CHECK (pincode ~ '^[1-9][0-9]{5}$'),
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.serviceable_pincodes ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "admin_manage_serviceable_pincodes" ON public.serviceable_pincodes;
CREATE POLICY "admin_manage_serviceable_pincodes"
  ON public.serviceable_pincodes
  FOR ALL
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

GRANT ALL ON TABLE public.serviceable_pincodes TO service_role;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.serviceable_pincodes TO authenticated;

-- Seed standard Delhi postal block (110001-110097)
INSERT INTO public.serviceable_pincodes (pincode, is_active)
SELECT '1100' || lpad(n::text, 2, '0'), true
FROM generate_series(1, 97) AS n
ON CONFLICT (pincode) DO NOTHING;

-- ---------------------------------------------------------------------------
-- Notification logs (send-once guard + admin visibility into failures)
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.notification_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id UUID REFERENCES public.orders(id) ON DELETE SET NULL,
  order_number TEXT,
  alert_type TEXT NOT NULL CHECK (alert_type IN ('order_paid', 'order_needs_review', 'order_refunded')),
  channel TEXT NOT NULL CHECK (channel IN ('email', 'whatsapp', 'sms')),
  recipient TEXT NOT NULL,
  provider TEXT NOT NULL,
  idempotency_key TEXT NOT NULL UNIQUE,
  status TEXT NOT NULL CHECK (status IN ('pending', 'sent', 'failed', 'skipped')),
  error_message TEXT,
  provider_message_id TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS notification_logs_created_idx
  ON public.notification_logs (created_at DESC);

CREATE INDEX IF NOT EXISTS notification_logs_status_idx
  ON public.notification_logs (status, created_at DESC);

ALTER TABLE public.notification_logs ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "admin_read_notification_logs" ON public.notification_logs;
CREATE POLICY "admin_read_notification_logs"
  ON public.notification_logs
  FOR SELECT
  TO authenticated
  USING (public.is_admin());

GRANT ALL ON TABLE public.notification_logs TO service_role;
GRANT SELECT ON TABLE public.notification_logs TO authenticated;

DROP TRIGGER IF EXISTS trg_notification_logs_updated_at ON public.notification_logs;
CREATE TRIGGER trg_notification_logs_updated_at
  BEFORE UPDATE ON public.notification_logs
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ---------------------------------------------------------------------------
-- Atomic manual delivery status transition RPC
-- Enforces monotonic status order (never backwards after delivered/returned/cancelled)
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
      'note', NULLIF(trim(p_note), '')
    ),
    now()
  )
  RETURNING id INTO v_inserted_event_id;

  RETURN jsonb_build_object(
    'status', 'updated',
    'order_id', v_order.id,
    'previous_status', v_order.fulfillment_status,
    'fulfillment_status', p_next_status,
    'event_id', v_inserted_event_id
  );
END;
$$;

REVOKE ALL ON FUNCTION public.record_manual_order_status(UUID, TEXT, TEXT, TEXT, TEXT, TEXT, TEXT) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.record_manual_order_status(UUID, TEXT, TEXT, TEXT, TEXT, TEXT, TEXT) TO service_role;
