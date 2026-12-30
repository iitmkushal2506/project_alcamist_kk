-- Expand catalogue to:
-- 1) 12 Crystal Roll-On Stick variants (existing 5 + Musk, Manjistha, Cool Mint, Lavender, Sandalwood, Coffee, Palash)
-- 2) 4 Alum Body Deo Bar variants (existing Normal Single & Pack of 3 + Aloe Vera Single & Pack of 3)
-- Safe and idempotent to re-run (ON CONFLICT (sku) DO NOTHING preserves existing live prices & stock).

INSERT INTO public.product_variants (
  product_id, sku, title, variant_group, pack_quantity, net_weight_g,
  mrp_paise, price_paise, stock_qty, low_stock_threshold, is_default, is_active, sort_order
) VALUES
  -- New Crystal Roll-On Stick variants (7)
  (
    '11111111-1111-4111-8111-111111111101', 'ALC-RO-MSK-60', 'Musk', 'infusion', 1, 60,
    54900, 44900, 25, 8, false, true, 6
  ),
  (
    '11111111-1111-4111-8111-111111111101', 'ALC-RO-MNJ-60', 'Manjistha', 'infusion', 1, 60,
    54900, 44900, 25, 8, false, true, 7
  ),
  (
    '11111111-1111-4111-8111-111111111101', 'ALC-RO-MNT-60', 'Cool Mint', 'infusion', 1, 60,
    54900, 44900, 25, 8, false, true, 8
  ),
  (
    '11111111-1111-4111-8111-111111111101', 'ALC-RO-LAV-60', 'Lavender', 'infusion', 1, 60,
    54900, 44900, 25, 8, false, true, 9
  ),
  (
    '11111111-1111-4111-8111-111111111101', 'ALC-RO-SND-60', 'Sandalwood', 'infusion', 1, 60,
    54900, 44900, 25, 8, false, true, 10
  ),
  (
    '11111111-1111-4111-8111-111111111101', 'ALC-RO-COF-60', 'Coffee', 'infusion', 1, 60,
    54900, 44900, 25, 8, false, true, 11
  ),
  (
    '11111111-1111-4111-8111-111111111101', 'ALC-RO-PLS-60', 'Palash', 'infusion', 1, 60,
    54900, 44900, 25, 8, false, true, 12
  ),
  -- New Aloe Vera Alum Body Deo Bar variants (2)
  (
    '11111111-1111-4111-8111-111111111102', 'ALC-BAR-ALOE-100', 'Aloe Vera Single Bar (100g)', 'pack', 1, 100,
    24900, 19900, 30, 10, false, true, 3
  ),
  (
    '11111111-1111-4111-8111-111111111102', 'ALC-BAR-ALOE-PK3', 'Aloe Vera Pack of 3 (3 × 100g)', 'pack', 3, 300,
    74700, 54900, 25, 8, false, true, 4
  )
ON CONFLICT (sku) DO NOTHING;

UPDATE public.products
SET
  subtitle = 'Solid potassium alum (phitkari) deodorant stick in 12 everyday variants',
  description = 'A solid potassium alum (phitkari) deodorant stick designed for everyday underarm care on clean, freshly washed skin. Unlike antiperspirants that plug sweat ducts, potassium alum sits lightly on the skin surface to help keep odour in check while letting you perspire normally. Choose from Crystal, Aloe Vera, Turmeric, Rose, Charcoal, Musk, Manjistha, Cool Mint, Lavender, Sandalwood, Coffee, or Palash. Note: potassium alum is a mineral salt that naturally contains aluminium.',
  seo_description = 'Solid potassium alum (phitkari) roll-on sticks in 12 variants including Crystal, Aloe Vera, Turmeric, Rose, Charcoal, Musk, Manjistha, Cool Mint, Lavender, Sandalwood, Coffee, and Palash. Free delivery above ₹699.',
  updated_at = now()
WHERE slug = 'crystal-roll-on-stick';

UPDATE public.products
SET
  subtitle = 'Rinse-off solid phitkari body bar in Normal and Aloe Vera (Single & Pack of 3)',
  description = 'A solid rinse-off body bar formulated with potassium alum (phitkari) for daily showering in warm, humid weather. Available in Normal (Classic) and Aloe Vera types, each offered as a Single 100g bar or a Pack of 3 value bundle so you can rotate bars between uses and keep each one firm and dry. Contains potassium alum, a mineral salt that naturally contains aluminium. For external use only; check the outer carton for the full batch ingredient list.',
  seo_description = 'Solid potassium alum (phitkari) body bars in Normal and Aloe Vera. Available as Single 100g bar or Pack of 3 value bundle.',
  updated_at = now()
WHERE slug = 'alum-body-deo-bar';
