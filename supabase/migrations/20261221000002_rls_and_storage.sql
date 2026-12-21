-- Alcamist DTC Platform — Row Level Security (RLS), Grants & Storage Bucket

-- ---------------------------------------------------------------------------
-- 1. Enable RLS on EVERY table
-- ---------------------------------------------------------------------------
ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.store_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.products ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.product_variants ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.product_images ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.promotions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.order_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.order_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.reviews ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.articles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.webhook_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.rate_limits ENABLE ROW LEVEL SECURITY;

-- ---------------------------------------------------------------------------
-- 2. Restrict default table privileges to least privilege
-- ---------------------------------------------------------------------------
REVOKE ALL ON TABLE public.user_roles FROM anon, authenticated;
REVOKE ALL ON TABLE public.store_settings FROM anon, authenticated;
REVOKE ALL ON TABLE public.products FROM anon, authenticated;
REVOKE ALL ON TABLE public.product_variants FROM anon, authenticated;
REVOKE ALL ON TABLE public.product_images FROM anon, authenticated;
REVOKE ALL ON TABLE public.promotions FROM anon, authenticated;
REVOKE ALL ON TABLE public.orders FROM anon, authenticated;
REVOKE ALL ON TABLE public.order_items FROM anon, authenticated;
REVOKE ALL ON TABLE public.order_events FROM anon, authenticated;
REVOKE ALL ON TABLE public.reviews FROM anon, authenticated;
REVOKE ALL ON TABLE public.articles FROM anon, authenticated;
REVOKE ALL ON TABLE public.webhook_events FROM anon, authenticated;
REVOKE ALL ON TABLE public.rate_limits FROM anon, authenticated;

-- Public read grants (further constrained by RLS policies below)
GRANT SELECT ON TABLE public.store_settings TO anon, authenticated;
GRANT SELECT ON TABLE public.products TO anon, authenticated;
GRANT SELECT ON TABLE public.product_variants TO anon, authenticated;
GRANT SELECT ON TABLE public.product_images TO anon, authenticated;
GRANT SELECT ON TABLE public.promotions TO anon, authenticated;
GRANT SELECT ON TABLE public.reviews TO anon, authenticated;
GRANT SELECT ON TABLE public.articles TO anon, authenticated;

-- Signed-in user read grants (further constrained by RLS policies below)
GRANT SELECT ON TABLE public.user_roles TO authenticated;
GRANT SELECT ON TABLE public.orders TO authenticated;
GRANT SELECT ON TABLE public.order_items TO authenticated;
GRANT SELECT ON TABLE public.order_events TO authenticated;

-- Admin mutation grants (RLS still enforces public.is_admin() on every write)
GRANT INSERT, UPDATE, DELETE ON TABLE public.products TO authenticated;
GRANT INSERT, UPDATE, DELETE ON TABLE public.product_variants TO authenticated;
GRANT INSERT, UPDATE, DELETE ON TABLE public.product_images TO authenticated;
GRANT INSERT, UPDATE, DELETE ON TABLE public.promotions TO authenticated;
GRANT INSERT, UPDATE, DELETE ON TABLE public.reviews TO authenticated;
GRANT INSERT, UPDATE, DELETE ON TABLE public.articles TO authenticated;
GRANT UPDATE ON TABLE public.store_settings TO authenticated;
GRANT UPDATE ON TABLE public.orders TO authenticated;
GRANT INSERT ON TABLE public.order_events TO authenticated;

-- Restrict security-definer RPCs strictly to service_role
REVOKE EXECUTE ON FUNCTION public.process_order_payment(TEXT, TEXT, TEXT, TEXT, TEXT, TEXT, BIGINT, TEXT) FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.mark_order_payment_failed(TEXT, TEXT, TEXT, TEXT, TEXT, TEXT, TEXT, TEXT) FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.mark_order_refunded(TEXT, TEXT, TEXT, TEXT, TEXT, BIGINT) FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.record_courier_event(TEXT, TEXT, TEXT, TEXT, TEXT, TEXT, TIMESTAMPTZ, TEXT, JSONB) FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.check_rate_limit(TEXT, INTEGER, INTEGER) FROM PUBLIC, anon, authenticated;

GRANT EXECUTE ON FUNCTION public.process_order_payment(TEXT, TEXT, TEXT, TEXT, TEXT, TEXT, BIGINT, TEXT) TO service_role;
GRANT EXECUTE ON FUNCTION public.mark_order_payment_failed(TEXT, TEXT, TEXT, TEXT, TEXT, TEXT, TEXT, TEXT) TO service_role;
GRANT EXECUTE ON FUNCTION public.mark_order_refunded(TEXT, TEXT, TEXT, TEXT, TEXT, BIGINT) TO service_role;
GRANT EXECUTE ON FUNCTION public.record_courier_event(TEXT, TEXT, TEXT, TEXT, TEXT, TEXT, TIMESTAMPTZ, TEXT, JSONB) TO service_role;
GRANT EXECUTE ON FUNCTION public.check_rate_limit(TEXT, INTEGER, INTEGER) TO service_role;
GRANT EXECUTE ON FUNCTION public.is_admin() TO anon, authenticated, service_role;

-- ---------------------------------------------------------------------------
-- 3. RLS Policies
-- ---------------------------------------------------------------------------

-- user_roles: signed-in user may read only their own role; no client writes
DROP POLICY IF EXISTS user_roles_select_own ON public.user_roles;
CREATE POLICY user_roles_select_own ON public.user_roles
  FOR SELECT TO authenticated
  USING (user_id = auth.uid());

-- store_settings: public read (non-secret config); admin update only
DROP POLICY IF EXISTS store_settings_public_read ON public.store_settings;
CREATE POLICY store_settings_public_read ON public.store_settings
  FOR SELECT TO anon, authenticated
  USING (true);

DROP POLICY IF EXISTS store_settings_admin_update ON public.store_settings;
CREATE POLICY store_settings_admin_update ON public.store_settings
  FOR UPDATE TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- products: public reads only active products; admin full CRUD
DROP POLICY IF EXISTS products_public_read ON public.products;
CREATE POLICY products_public_read ON public.products
  FOR SELECT TO anon, authenticated
  USING (is_active = true OR public.is_admin());

DROP POLICY IF EXISTS products_admin_insert ON public.products;
CREATE POLICY products_admin_insert ON public.products
  FOR INSERT TO authenticated
  WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS products_admin_update ON public.products;
CREATE POLICY products_admin_update ON public.products
  FOR UPDATE TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS products_admin_delete ON public.products;
CREATE POLICY products_admin_delete ON public.products
  FOR DELETE TO authenticated
  USING (public.is_admin());

-- product_variants: public reads only active variants of active products; admin full CRUD
DROP POLICY IF EXISTS product_variants_public_read ON public.product_variants;
CREATE POLICY product_variants_public_read ON public.product_variants
  FOR SELECT TO anon, authenticated
  USING (
    public.is_admin()
    OR (
      is_active = true
      AND EXISTS (
        SELECT 1 FROM public.products p
        WHERE p.id = product_variants.product_id AND p.is_active = true
      )
    )
  );

DROP POLICY IF EXISTS product_variants_admin_insert ON public.product_variants;
CREATE POLICY product_variants_admin_insert ON public.product_variants
  FOR INSERT TO authenticated
  WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS product_variants_admin_update ON public.product_variants;
CREATE POLICY product_variants_admin_update ON public.product_variants
  FOR UPDATE TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS product_variants_admin_delete ON public.product_variants;
CREATE POLICY product_variants_admin_delete ON public.product_variants
  FOR DELETE TO authenticated
  USING (public.is_admin());

-- product_images: public reads images belonging to active products; admin full CRUD
DROP POLICY IF EXISTS product_images_public_read ON public.product_images;
CREATE POLICY product_images_public_read ON public.product_images
  FOR SELECT TO anon, authenticated
  USING (
    public.is_admin()
    OR EXISTS (
      SELECT 1 FROM public.products p
      WHERE p.id = product_images.product_id AND p.is_active = true
    )
  );

DROP POLICY IF EXISTS product_images_admin_insert ON public.product_images;
CREATE POLICY product_images_admin_insert ON public.product_images
  FOR INSERT TO authenticated
  WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS product_images_admin_update ON public.product_images;
CREATE POLICY product_images_admin_update ON public.product_images
  FOR UPDATE TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS product_images_admin_delete ON public.product_images;
CREATE POLICY product_images_admin_delete ON public.product_images
  FOR DELETE TO authenticated
  USING (public.is_admin());

-- promotions: public reads only active promos inside date window; admin full CRUD
DROP POLICY IF EXISTS promotions_public_read ON public.promotions;
CREATE POLICY promotions_public_read ON public.promotions
  FOR SELECT TO anon, authenticated
  USING (
    public.is_admin()
    OR (
      is_active = true
      AND (starts_at IS NULL OR starts_at <= now())
      AND (ends_at IS NULL OR ends_at > now())
    )
  );

DROP POLICY IF EXISTS promotions_admin_insert ON public.promotions;
CREATE POLICY promotions_admin_insert ON public.promotions
  FOR INSERT TO authenticated
  WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS promotions_admin_update ON public.promotions;
CREATE POLICY promotions_admin_update ON public.promotions
  FOR UPDATE TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS promotions_admin_delete ON public.promotions;
CREATE POLICY promotions_admin_delete ON public.promotions
  FOR DELETE TO authenticated
  USING (public.is_admin());

-- reviews: public reads only approved reviews; admin full CRUD
DROP POLICY IF EXISTS reviews_public_read ON public.reviews;
CREATE POLICY reviews_public_read ON public.reviews
  FOR SELECT TO anon, authenticated
  USING (status = 'approved' OR public.is_admin());

DROP POLICY IF EXISTS reviews_admin_insert ON public.reviews;
CREATE POLICY reviews_admin_insert ON public.reviews
  FOR INSERT TO authenticated
  WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS reviews_admin_update ON public.reviews;
CREATE POLICY reviews_admin_update ON public.reviews
  FOR UPDATE TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS reviews_admin_delete ON public.reviews;
CREATE POLICY reviews_admin_delete ON public.reviews
  FOR DELETE TO authenticated
  USING (public.is_admin());

-- articles: public reads only published guides; admin full CRUD
DROP POLICY IF EXISTS articles_public_read ON public.articles;
CREATE POLICY articles_public_read ON public.articles
  FOR SELECT TO anon, authenticated
  USING (is_published = true OR public.is_admin());

DROP POLICY IF EXISTS articles_admin_insert ON public.articles;
CREATE POLICY articles_admin_insert ON public.articles
  FOR INSERT TO authenticated
  WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS articles_admin_update ON public.articles;
CREATE POLICY articles_admin_update ON public.articles
  FOR UPDATE TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS articles_admin_delete ON public.articles;
CREATE POLICY articles_admin_delete ON public.articles
  FOR DELETE TO authenticated
  USING (public.is_admin());

-- orders: signed-in shopper reads only own orders; admin reads/updates; guest lookup is server-side only
DROP POLICY IF EXISTS orders_select_own_or_admin ON public.orders;
CREATE POLICY orders_select_own_or_admin ON public.orders
  FOR SELECT TO authenticated
  USING (user_id = auth.uid() OR public.is_admin());

DROP POLICY IF EXISTS orders_admin_update ON public.orders;
CREATE POLICY orders_admin_update ON public.orders
  FOR UPDATE TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- order_items: signed-in shopper reads only items on own orders; admin reads all
DROP POLICY IF EXISTS order_items_select_own_or_admin ON public.order_items;
CREATE POLICY order_items_select_own_or_admin ON public.order_items
  FOR SELECT TO authenticated
  USING (
    public.is_admin()
    OR EXISTS (
      SELECT 1 FROM public.orders o
      WHERE o.id = order_items.order_id AND o.user_id = auth.uid()
    )
  );

-- order_events: signed-in shopper reads events on own orders; admin reads & appends only
DROP POLICY IF EXISTS order_events_select_own_or_admin ON public.order_events;
CREATE POLICY order_events_select_own_or_admin ON public.order_events
  FOR SELECT TO authenticated
  USING (
    public.is_admin()
    OR EXISTS (
      SELECT 1 FROM public.orders o
      WHERE o.id = order_events.order_id AND o.user_id = auth.uid()
    )
  );

DROP POLICY IF EXISTS order_events_admin_insert ON public.order_events;
CREATE POLICY order_events_admin_insert ON public.order_events
  FOR INSERT TO authenticated
  WITH CHECK (public.is_admin());

-- webhook_events and rate_limits: NO anon/authenticated policies (service_role bypasses RLS)

-- ---------------------------------------------------------------------------
-- 4. Storage Bucket: product-images (guarded for local Postgres without storage schema)
-- ---------------------------------------------------------------------------
DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM information_schema.tables
    WHERE table_schema = 'storage' AND table_name = 'buckets'
  ) THEN
    INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
    VALUES (
      'product-images',
      'product-images',
      true,
      5242880,
      ARRAY['image/jpeg', 'image/png', 'image/webp', 'image/avif']
    )
    ON CONFLICT (id) DO NOTHING;
  END IF;

  IF EXISTS (
    SELECT 1 FROM information_schema.tables
    WHERE table_schema = 'storage' AND table_name = 'objects'
  ) THEN
    DROP POLICY IF EXISTS product_images_bucket_public_read ON storage.objects;
    CREATE POLICY product_images_bucket_public_read ON storage.objects
      FOR SELECT TO anon, authenticated
      USING (bucket_id = 'product-images');

    DROP POLICY IF EXISTS product_images_bucket_admin_insert ON storage.objects;
    CREATE POLICY product_images_bucket_admin_insert ON storage.objects
      FOR INSERT TO authenticated
      WITH CHECK (bucket_id = 'product-images' AND public.is_admin());

    DROP POLICY IF EXISTS product_images_bucket_admin_update ON storage.objects;
    CREATE POLICY product_images_bucket_admin_update ON storage.objects
      FOR UPDATE TO authenticated
      USING (bucket_id = 'product-images' AND public.is_admin())
      WITH CHECK (bucket_id = 'product-images' AND public.is_admin());

    DROP POLICY IF EXISTS product_images_bucket_admin_delete ON storage.objects;
    CREATE POLICY product_images_bucket_admin_delete ON storage.objects
      FOR DELETE TO authenticated
      USING (bucket_id = 'product-images' AND public.is_admin());
  END IF;
END;
$$;
