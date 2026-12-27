-- Alumist: Align Crystal Roll-On Stick catalog with the official 5-variant lineup poster
-- 1) Rename Natural -> Crystal (preserving UUID & SKU ALC-RO-NAT-60 for FK/order history compatibility)
-- 2) Insert/upsert the 5th variant: Rose (ALC-RO-ROS-60) if the parent product already exists
-- 3) Reorder Charcoal to sort_order = 5
-- 4) Update Roll-On product copy/SEO and article mentions from 4 -> 5 variants
-- Safe and idempotent on both fresh (pre-seed) and existing databases.

UPDATE public.product_variants
SET
  title = 'Crystal',
  sort_order = 1,
  updated_at = now()
WHERE id = '22222222-2222-4222-8222-222222222201';

DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM public.products WHERE id = '11111111-1111-4111-8111-111111111101') THEN
    INSERT INTO public.product_variants (
      id, product_id, sku, title, variant_group, pack_quantity, net_weight_g,
      mrp_paise, price_paise, stock_qty, low_stock_threshold, is_default, is_active, sort_order
    ) VALUES (
      '22222222-2222-4222-8222-222222222209',
      '11111111-1111-4111-8111-111111111101',
      'ALC-RO-ROS-60',
      'Rose',
      'infusion',
      1,
      60,
      54900,
      44900,
      35,
      10,
      false,
      true,
      4
    )
    ON CONFLICT (id) DO UPDATE SET
      title = EXCLUDED.title,
      sku = EXCLUDED.sku,
      variant_group = EXCLUDED.variant_group,
      pack_quantity = EXCLUDED.pack_quantity,
      net_weight_g = EXCLUDED.net_weight_g,
      is_active = EXCLUDED.is_active,
      sort_order = EXCLUDED.sort_order,
      updated_at = now();
  END IF;
END $$;

UPDATE public.product_variants
SET
  sort_order = 5,
  updated_at = now()
WHERE id = '22222222-2222-4222-8222-222222222204';

UPDATE public.products
SET
  subtitle = 'Solid potassium alum (phitkari) deodorant stick in five everyday variants',
  description = 'A solid potassium alum (phitkari) deodorant stick designed for everyday underarm care on clean, freshly washed skin. Unlike antiperspirants that plug sweat ducts, potassium alum sits lightly on the skin surface to help keep odour in check while letting you perspire normally. Choose from Crystal, Aloe Vera, Turmeric, Rose, or Charcoal. Note: potassium alum is a mineral salt that naturally contains aluminium.',
  seo_description = 'Solid potassium alum (phitkari) roll-on sticks in Crystal, Aloe Vera, Turmeric, Rose, and Charcoal. Free delivery above ₹699.',
  updated_at = now()
WHERE id = '11111111-1111-4111-8111-111111111101';

-- Sync the 3 articles that list Roll-On variants
UPDATE public.articles
SET
  content_markdown = replace(
    content_markdown,
    'four everyday options: Natural (simple mineral crystal), Aloe Vera, Turmeric, and Charcoal.',
    'five everyday options: Crystal (plain mineral crystal), Aloe Vera, Turmeric, Rose, and Charcoal.'
  ),
  updated_at = now()
WHERE id = '55555555-5555-4555-8555-555555555501';

UPDATE public.articles
SET
  content_markdown = replace(
    content_markdown,
    'Natural, Aloe Vera, Turmeric, and Charcoal variants.',
    'Crystal, Aloe Vera, Turmeric, Rose, and Charcoal variants.'
  ),
  updated_at = now()
WHERE id = '55555555-5555-4555-8555-555555555506';

UPDATE public.articles
SET
  content_markdown = replace(
    content_markdown,
    'moving from Natural to Aloe Vera, Turmeric, or Charcoal',
    'moving from Crystal to Aloe Vera, Turmeric, Rose, or Charcoal'
  ),
  updated_at = now()
WHERE id = '55555555-5555-4555-8555-555555555507';
