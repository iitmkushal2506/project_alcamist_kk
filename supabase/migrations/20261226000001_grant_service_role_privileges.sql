-- ALUMIST — Ensure service_role has explicit table & sequence grants
-- Needed on Supabase projects created with "Grant API access to new tables automatically" OFF.
-- Does NOT grant any extra permissions to anon or authenticated.

GRANT USAGE ON SCHEMA public TO service_role;

GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE
  public.user_roles,
  public.store_settings,
  public.products,
  public.product_variants,
  public.product_images,
  public.promotions,
  public.orders,
  public.order_items,
  public.order_events,
  public.reviews,
  public.articles,
  public.webhook_events,
  public.rate_limits
TO service_role;

GRANT USAGE, SELECT, UPDATE ON ALL SEQUENCES IN SCHEMA public TO service_role;
