-- Alcamist DTC Platform — Seed Data (ALL REVIEWS, PRESS, GUIDES & CLAIMS ARE PLACEHOLDERS)
-- Safe to re-run (uses ON CONFLICT / fixed UUIDs).

-- ---------------------------------------------------------------------------
-- 1. Store settings (GST OFF, shipping free above ₹699, ₹60 below)
-- ---------------------------------------------------------------------------
INSERT INTO public.store_settings (
  id,
  brand_name,
  currency,
  free_shipping_threshold_paise,
  flat_shipping_fee_paise,
  tax_enabled,
  tax_label,
  tax_rate_bps,
  tax_inclusive,
  seller_legal_name,
  seller_address,
  country_of_origin_default,
  support_phone,
  grievance_officer_name,
  grievance_officer_contact
) VALUES (
  1,
  'Alcamist',
  'INR',
  69900,
  6000,
  false,
  NULL,
  0,
  true,
  '[PLACEHOLDER: Legal Entity Name — Legal Review Required]',
  '[PLACEHOLDER: Registered Office Address, City, State, PIN — Legal Review Required]',
  'India',
  '[PLACEHOLDER: +91 XXXXX XXXXX]',
  '[PLACEHOLDER: Grievance Officer Name — Legal Review Required]',
  '[PLACEHOLDER: Grievance Officer Contact Number — Legal Review Required]'
) ON CONFLICT (id) DO NOTHING;

-- ---------------------------------------------------------------------------
-- 2. Products (Alum / Phitkari personal care)
-- All claims flagged "needs_verification" per project rules.
-- ---------------------------------------------------------------------------
INSERT INTO public.products (
  id, slug, name, subtitle, category, description, ingredients, benefit_pills,
  usage_notes, country_of_origin, is_bestseller, is_active, sort_order,
  seo_title, seo_description
) VALUES
(
  '11111111-1111-4111-8111-111111111101',
  'crystal-roll-on-stick',
  'Crystal Roll-On Stick',
  'Mineral alum deodorant stick in four everyday infusions',
  'roll-on',
  '[PLACEHOLDER COPY] A minimalist crystal alum (phitkari) roll-on stick crafted for daily underarm care. Edit full ingredient ratios, batch disclosures, and verified product copy inside the admin dashboard before launch.',
  ARRAY['Potassium Alum (Phitkari)', 'Purified Water', 'Botanical Extract (Variant-specific)'],
  '[
    {"label": "Natural origin", "status": "needs_verification", "note": "Verify percentage and supplier COA"},
    {"label": "Chemical-free", "status": "needs_verification", "note": "Replace with exact free-from list before publishing"},
    {"label": "24-hour protection", "status": "needs_verification", "note": "Substantiate with lab/wear-test data before claiming"}
  ]'::jsonb,
  'Moisten the crystal tip lightly with clean water and glide onto clean, dry skin. Rinse the tip and pat dry after use. [PLACEHOLDER: Confirm patch-test guidance.]',
  'India',
  true,
  true,
  1,
  'Crystal Roll-On Stick — Alum Deodorant | Alcamist',
  'Explore Alcamist Crystal Roll-On Sticks in Natural, Aloe Vera, Turmeric, and Charcoal. Free shipping above ₹699. Prepaid orders across India.'
),
(
  '11111111-1111-4111-8111-111111111102',
  'alum-body-deo-bar',
  'Alum Body Deo Bar',
  'Solid phitkari body bar built for humid Indian commutes',
  'body-bar',
  '[PLACEHOLDER COPY] Solid alum-based body bar offered as a single bar and value Pack of 3. Edit full INCI list, shelf life, and verified copy in the admin app before launch.',
  ARRAY['Potassium Alum (Phitkari)', 'Glycerin (Placeholder — verify INCI)', 'Mild Cleansing Base (Placeholder)'],
  '[
    {"label": "Natural origin", "status": "needs_verification", "note": "Verify full INCI list"},
    {"label": "Tan removal", "status": "needs_verification", "note": "Requires clinical substantiation before publishing as proven"},
    {"label": "Brightening", "status": "needs_verification", "note": "Requires substantiation before publishing as proven"}
  ]'::jsonb,
  'Use in the shower on wet skin, massage briefly, and rinse thoroughly. Keep bar dry between uses on a draining soap dish. [PLACEHOLDER: Confirm usage instructions.]',
  'India',
  true,
  true,
  2,
  'Alum Body Deo Bar (Single & Pack of 3) | Alcamist',
  'Minimalist alum body deo bars from Alcamist. Available in Single and Pack of 3 value bundles.'
),
(
  '11111111-1111-4111-8111-111111111103',
  'alum-mouth-paste',
  'Alum Mouth Paste',
  'Everyday oral freshness ritual with traditional phitkari',
  'mouth-paste',
  '[PLACEHOLDER COPY] Alum-infused mouth paste available individually and as a Pack of 2. Finalize regulatory classification, exact formulation, and dental disclaimers before going live.',
  ARRAY['Purified Alum (Placeholder — verify grade)', 'Peppermint Oil (Placeholder)', 'Calcium Carbonate Base (Placeholder)'],
  '[
    {"label": "Chemical-free", "status": "needs_verification", "note": "Confirm exact free-from wording for oral care compliance"},
    {"label": "Natural origin", "status": "needs_verification", "note": "Verify raw material certificates"}
  ]'::jsonb,
  'Apply a pea-sized amount to a soft toothbrush. Brush gently for two minutes and rinse well. [PLACEHOLDER: Add dentist/age disclaimer pending review.]',
  'India',
  false,
  true,
  3,
  'Alum Mouth Paste (Single & Pack of 2) | Alcamist',
  'Alcamist Alum Mouth Paste in Single and Pack of 2 value bundles. Made in India.'
)
ON CONFLICT (id) DO NOTHING;

-- ---------------------------------------------------------------------------
-- 3. Variants (placeholder INR prices in integer paise)
-- ---------------------------------------------------------------------------
INSERT INTO public.product_variants (
  id, product_id, sku, title, variant_group, pack_quantity, net_weight_g,
  mrp_paise, price_paise, stock_qty, low_stock_threshold, is_default, is_active, sort_order
) VALUES
-- Crystal Roll-On Stick variants
('22222222-2222-4222-8222-222222222201', '11111111-1111-4111-8111-111111111101', 'ALC-RO-NAT-60', 'Natural', 'infusion', 1, 60, 49900, 39900, 50, 10, true, true, 1),
('22222222-2222-4222-8222-222222222202', '11111111-1111-4111-8111-111111111101', 'ALC-RO-ALOE-60', 'Aloe Vera', 'infusion', 1, 60, 54900, 44900, 40, 10, false, true, 2),
('22222222-2222-4222-8222-222222222203', '11111111-1111-4111-8111-111111111101', 'ALC-RO-TUR-60', 'Turmeric', 'infusion', 1, 60, 54900, 44900, 35, 10, false, true, 3),
('22222222-2222-4222-8222-222222222204', '11111111-1111-4111-8111-111111111101', 'ALC-RO-CHA-60', 'Charcoal', 'infusion', 1, 60, 59900, 47900, 30, 10, false, true, 4),
-- Alum Body Deo Bar variants
('22222222-2222-4222-8222-222222222205', '11111111-1111-4111-8111-111111111102', 'ALC-BAR-SGL-100', 'Single Bar (100g)', 'pack', 1, 100, 24900, 19900, 60, 15, false, true, 1),
('22222222-2222-4222-8222-222222222206', '11111111-1111-4111-8111-111111111102', 'ALC-BAR-PK3-300', 'Pack of 3 (3 × 100g)', 'pack', 3, 300, 74700, 54900, 45, 10, true, true, 2),
-- Alum Mouth Paste variants
('22222222-2222-4222-8222-222222222207', '11111111-1111-4111-8111-111111111103', 'ALC-MP-SGL-100', 'Single Tube (100g)', 'pack', 1, 100, 34900, 27900, 50, 10, false, true, 1),
('22222222-2222-4222-8222-222222222208', '11111111-1111-4111-8111-111111111103', 'ALC-MP-PK2-200', 'Pack of 2 (2 × 100g)', 'pack', 2, 200, 69800, 49900, 40, 10, true, true, 2)
ON CONFLICT (id) DO NOTHING;

-- ---------------------------------------------------------------------------
-- 4. Promotions (announcement bar driven by DB)
-- ---------------------------------------------------------------------------
INSERT INTO public.promotions (
  id, code, title, announcement_text, discount_type, discount_value,
  min_order_paise, max_discount_paise, show_in_announcement_bar, is_active
) VALUES
(
  '33333333-3333-4333-8333-333333333301',
  NULL,
  'Free Shipping Above ₹699',
  'Free shipping on prepaid orders above ₹699 · Ships across India',
  'info_only',
  0,
  69900,
  NULL,
  true,
  true
),
(
  '33333333-3333-4333-8333-333333333302',
  'FIRST10',
  'Sample Welcome Offer (Placeholder)',
  NULL,
  'percent',
  10,
  50000,
  15000,
  false,
  true
)
ON CONFLICT (id) DO NOTHING;

-- ---------------------------------------------------------------------------
-- 5. Reviews (STRICTLY PLACEHOLDERS — replace before launch!)
-- ---------------------------------------------------------------------------
INSERT INTO public.reviews (
  id, product_id, author_name, author_city, rating, title, body,
  is_verified_purchase, is_placeholder, status
) VALUES
(
  '44444444-4444-4444-8444-444444444401',
  '11111111-1111-4111-8111-111111111101',
  '[PLACEHOLDER] Customer A',
  'Mumbai',
  5,
  '[PLACEHOLDER REVIEW]',
  'Replace this entry with a real customer review approved in the admin dashboard. Do not launch with placeholder testimonials.',
  false,
  true,
  'approved'
),
(
  '44444444-4444-4444-8444-444444444402',
  '11111111-1111-4111-8111-111111111102',
  '[PLACEHOLDER] Customer B',
  'Bengaluru',
  4,
  '[PLACEHOLDER REVIEW]',
  'Sample approved review card used solely to preview the editorial layout. Replace with verified buyer feedback.',
  false,
  true,
  'approved'
),
(
  '44444444-4444-4444-8444-444444444403',
  '11111111-1111-4111-8111-111111111103',
  '[PLACEHOLDER] Pending Customer C',
  'Delhi',
  5,
  '[PLACEHOLDER PENDING REVIEW]',
  'This sample review starts in pending status so you can test the admin approval queue.',
  false,
  true,
  'pending'
)
ON CONFLICT (id) DO NOTHING;

-- ---------------------------------------------------------------------------
-- 6. SEO Guides / Articles (clearly labelled placeholders)
-- ---------------------------------------------------------------------------
INSERT INTO public.articles (
  id, slug, title, excerpt, content_markdown, category,
  reading_time_min, is_placeholder, has_unverified_claims, is_published, published_at,
  seo_title, seo_description
) VALUES
(
  '55555555-5555-4555-8555-555555555501',
  'getting-started-with-phitkari-care',
  '[PLACEHOLDER GUIDE] Getting Started with Phitkari Personal Care',
  'Draft editorial guide explaining how crystal alum sticks fit into a minimalist daily routine. Pending factual review.',
  '## Draft Guide (Placeholder)\n\nReplace this draft with reviewed, non-medical editorial copy explaining how to store, dampen, and care for a crystal alum roll-on stick.\n\n> **Editorial Note:** Any claims regarding odour duration, brightening, or tan removal must be verified before publishing.',
  'routine',
  3,
  true,
  true,
  true,
  now(),
  'Getting Started with Phitkari Care (Draft) | Alcamist',
  'Draft guide to using and caring for a crystal alum stick in your daily routine.'
),
(
  '55555555-5555-4555-8555-555555555502',
  'how-to-store-solid-deo-bars',
  '[PLACEHOLDER GUIDE] How to Store Solid Deo Bars in Humid Weather',
  'Practical tips for keeping solid bars firm and long-lasting across Indian monsoons.',
  '## Draft Guide (Placeholder)\n\nKeep solid bars on a well-drained soap dish away from standing shower spray. Replace with brand photography and final tips before launch.',
  'care',
  2,
  true,
  false,
  true,
  now(),
  'How to Store Solid Deo Bars (Draft) | Alcamist',
  'Simple care tips for keeping solid body bars dry and lasting longer in humid climates.'
)
ON CONFLICT (id) DO NOTHING;
