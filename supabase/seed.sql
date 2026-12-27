-- ALUMIST DTC Platform — Seed Data (Verified factual copy, zero fake reviews or placeholder brackets)
-- Safe to re-run (uses ON CONFLICT / fixed UUIDs).

-- ---------------------------------------------------------------------------
-- 1. Store settings (GST OFF, shipping free above ₹699, ₹60 below)
-- Legal/seller contact strings start empty until provided by the merchant.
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
  'Alumist',
  'INR',
  69900,
  6000,
  false,
  NULL,
  0,
  true,
  '',
  '',
  'India',
  '',
  '',
  ''
) ON CONFLICT (id) DO NOTHING;

-- ---------------------------------------------------------------------------
-- 2. Products (Potassium alum / phitkari personal care — factual non-medical copy)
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
  'Solid potassium alum (phitkari) deodorant stick in five everyday variants',
  'roll-on',
  'A solid potassium alum (phitkari) deodorant stick designed for everyday underarm care on clean, freshly washed skin. Unlike antiperspirants that plug sweat ducts, potassium alum sits lightly on the skin surface to help keep odour in check while letting you perspire normally. Choose from Crystal, Aloe Vera, Turmeric, Rose, or Charcoal. Note: potassium alum is a mineral salt that naturally contains aluminium.',
  ARRAY['Potassium Alum (Phitkari)', 'Purified Water', 'Variant-specific botanical extract'],
  '[{"label":"Potassium alum (phitkari)","status":"verified","note":"Mineral salt deodorant stick"},{"label":"Solid mineral stick","status":"verified","note":"Low-residue surface application"},{"label":"Contains natural alum salt","status":"verified","note":"Not aluminium-free; does not plug sweat ducts"},{"label":"Made in India","status":"verified"}]'::jsonb,
  'Patch test on the inner forearm or elbow crease twice daily for 7 to 10 days before first full use. Lightly dampen the crystal tip with clean water and glide gently over clean underarm skin—do not scrub or apply to broken or freshly shaved skin. Rinse the tip, pat dry with a clean cloth, and air out before capping. Stop using immediately and wash off with plain water if irritation, redness, itching, or stinging occurs.',
  'India',
  true,
  true,
  1,
  'Crystal Roll-On Stick — Potassium Alum Deodorant | Alumist',
  'Solid potassium alum (phitkari) roll-on sticks in Crystal, Aloe Vera, Turmeric, Rose, and Charcoal. Free delivery above ₹699.'
),
(
  '11111111-1111-4111-8111-111111111102',
  'alum-body-deo-bar',
  'Alum Body Deo Bar',
  'Rinse-off solid phitkari body bar in Single and Pack of 3',
  'body-bar',
  'A solid rinse-off body bar formulated with potassium alum (phitkari) for daily showering in warm, humid weather. Available as a single 100g bar to try or a Pack of 3 value bundle so you can rotate bars between uses and keep each one firm and dry. Contains potassium alum, a mineral salt that naturally contains aluminium. For external use only; check the outer carton for the full batch ingredient list.',
  ARRAY['Potassium Alum (Phitkari)', 'Glycerin', 'Cleansing Soap Base'],
  '[{"label":"Potassium alum (phitkari)","status":"verified","note":"Solid rinse-off cleansing bar"},{"label":"Solid bar format","status":"verified","note":"100g per bar"},{"label":"Pack of 3 option","status":"verified","note":"Value bundle for bar rotation"},{"label":"Made in India","status":"verified"}]'::jsonb,
  'Patch test on a small patch of skin before regular use. Lather onto wet skin during your shower, massage briefly, and rinse thoroughly with plain water. Store on a slotted, well-drained soap dish away from direct shower spray so the bar dries completely between uses. Avoid eye contact and broken skin; stop using immediately if redness, itching, or irritation occurs.',
  'India',
  true,
  true,
  2,
  'Alum Body Deo Bar (Single & Pack of 3) | Alumist',
  'Solid potassium alum (phitkari) body bars for everyday showering. Available as a Single 100g bar or Pack of 3 value bundle.'
),
(
  '11111111-1111-4111-8111-111111111103',
  'alum-spray-deo',
  'Alum Spray Deo',
  'Liquid potassium alum (phitkari) mist deodorant in Pack of 2 (and Single)',
  'spray-deo',
  'A fine-mist liquid deodorant made with dissolved potassium alum (phitkari) and purified water for quick, touch-free application on clean skin. Designed as an everyday odour-control deodorant—unlike antiperspirants that plug sweat ducts, it leaves a light mineral layer on the skin surface while allowing normal perspiration. Offered as a Pack of 2 (2 × 100ml) everyday bundle or a single 100ml bottle. Note: potassium alum is a mineral salt that naturally contains aluminium.',
  ARRAY['Potassium Alum (Phitkari)', 'Purified Water'],
  '[{"label":"Potassium alum (phitkari)","status":"verified","note":"Liquid mineral deodorant mist"},{"label":"Touch-free spray","status":"verified","note":"Quick, even mist on clean skin"},{"label":"Pack of 2 option","status":"verified","note":"2 × 100ml value bundle"},{"label":"Made in India","status":"verified"}]'::jsonb,
  'Patch test on the inner forearm or elbow crease twice daily for 7 to 10 days before first full use. Spray 2 to 3 light mists onto clean, dry underarms from about 15 cm away and let air-dry before dressing. For external use only. Avoid eyes, broken skin, or freshly shaved skin, and wipe the nozzle dry before capping. Stop using immediately and wash off with plain water if redness, itching, stinging, or irritation occurs.',
  'India',
  false,
  true,
  3,
  'Alum Spray Deo (Pack of 2 & Single) | Alumist',
  'Liquid potassium alum (phitkari) spray deodorant in Pack of 2 (2 × 100ml) and Single 100ml bottle. Touch-free mineral mist made in India.'
)
ON CONFLICT (id) DO NOTHING;

-- ---------------------------------------------------------------------------
-- 3. Variants (INR prices in integer paise)
-- ---------------------------------------------------------------------------
INSERT INTO public.product_variants (
  id, product_id, sku, title, variant_group, pack_quantity, net_weight_g,
  mrp_paise, price_paise, stock_qty, low_stock_threshold, is_default, is_active, sort_order
) VALUES
-- Crystal Roll-On Stick variants
('22222222-2222-4222-8222-222222222201', '11111111-1111-4111-8111-111111111101', 'ALC-RO-NAT-60', 'Crystal', 'infusion', 1, 60, 49900, 39900, 50, 10, true, true, 1),
('22222222-2222-4222-8222-222222222202', '11111111-1111-4111-8111-111111111101', 'ALC-RO-ALOE-60', 'Aloe Vera', 'infusion', 1, 60, 54900, 44900, 40, 10, false, true, 2),
('22222222-2222-4222-8222-222222222203', '11111111-1111-4111-8111-111111111101', 'ALC-RO-TUR-60', 'Turmeric', 'infusion', 1, 60, 54900, 44900, 35, 10, false, true, 3),
('22222222-2222-4222-8222-222222222209', '11111111-1111-4111-8111-111111111101', 'ALC-RO-ROS-60', 'Rose', 'infusion', 1, 60, 54900, 44900, 35, 10, false, true, 4),
('22222222-2222-4222-8222-222222222204', '11111111-1111-4111-8111-111111111101', 'ALC-RO-CHA-60', 'Charcoal', 'infusion', 1, 60, 59900, 47900, 30, 10, false, true, 5),
-- Alum Body Deo Bar variants
('22222222-2222-4222-8222-222222222205', '11111111-1111-4111-8111-111111111102', 'ALC-BAR-SGL-100', 'Single Bar (100g)', 'pack', 1, 100, 24900, 19900, 60, 15, false, true, 1),
('22222222-2222-4222-8222-222222222206', '11111111-1111-4111-8111-111111111102', 'ALC-BAR-PK3-300', 'Pack of 3 (3 × 100g)', 'pack', 3, 300, 74700, 54900, 45, 10, true, true, 2),
-- Alum Spray Deo variants
('22222222-2222-4222-8222-222222222207', '11111111-1111-4111-8111-111111111103', 'ALC-SP-SGL-100', 'Single Bottle (100ml)', 'pack', 1, 100, 34900, 27900, 50, 10, false, true, 1),
('22222222-2222-4222-8222-222222222208', '11111111-1111-4111-8111-111111111103', 'ALC-SP-PK2-200', 'Pack of 2 (2 × 100ml)', 'pack', 2, 200, 69800, 49900, 40, 10, true, true, 2)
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
  'Free delivery above ₹699',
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
  'Welcome Offer',
  NULL,
  'percent',
  10,
  50000,
  15000,
  false,
  false
)
ON CONFLICT (id) DO NOTHING;

-- ---------------------------------------------------------------------------
-- 5. Reviews — Intentionally empty. Add/approve only real customer reviews.
-- ---------------------------------------------------------------------------

INSERT INTO public.serviceable_pincodes (pincode, is_active)
SELECT '1100' || lpad(n::text, 2, '0'), true
FROM generate_series(1, 97) AS n
ON CONFLICT (pincode) DO NOTHING;

-- ---------------------------------------------------------------------------
-- 6. SEO Guides / Articles (7 full non-medical editorial guides)
-- ---------------------------------------------------------------------------
INSERT INTO public.articles (
  id, slug, title, excerpt, content_markdown, category,
  reading_time_min, is_placeholder, has_unverified_claims, is_published, published_at,
  seo_title, seo_description
) VALUES
(
  '55555555-5555-4555-8555-555555555501',
  'getting-started-with-phitkari-care',
  'Getting Started with Phitkari Personal Care',
  'A practical step-by-step introduction to potassium alum sticks: how to dampen, apply, dry, store, and patch test in your everyday routine.',
  '## What Changes When You Switch to a Crystal Stick

If you have only ever used scented sprays or creamy roll-ons, a solid potassium alum (*phitkari*) stick feels surprisingly simple at first. There is no aerosol hiss, no thick white layer, and no heavy fragrance fighting with your perfume. Instead, you are working with a hard, water-soluble mineral salt crystal housed in a clean stick format.

Because potassium alum leaves a very thin, invisible salt film on the surface of the skin rather than plugging sweat ducts, you should expect a different experience. You will still perspire naturally when you step into the afternoon heat or climb metro stairs—a deodorant helps manage odour-causing bacteria on the skin surface, whereas an antiperspirant reduces wetness.

## Step 1: Patch Test First

Even simple mineral ingredients can irritate freshly shaved, broken, or reactive skin. Before using a crystal stick on your underarms every morning, take a few minutes to patch test following standard dermatology guidance:

- Apply a light layer of dampened crystal to a small area on the inside of your forearm or the bend of your elbow.
- Repeat twice a day for 7 to 10 days using the same light pressure you would use under your arms.
- Watch for redness, itching, stinging, swelling, or a worsening rash.
- Stop using the product immediately and wash the area with plain water if irritation occurs.

Never apply a crystal stick right after shaving, waxing, or onto cracked or inflamed skin. Wait until the skin feels calm and intact.

## Step 2: Apply onto Clean, Freshly Washed Skin

Crystal alum works best when applied right after a shower. Because it does not mask existing odour with heavy perfume, starting with clean skin makes a noticeable difference.

- Wash with a mild cleanser and rinse thoroughly.
- Lightly dampen the rounded tip of the crystal stick with clean tap water—it should feel slightly slick, not dripping wet.
- Glide smoothly over clean underarm skin for several gentle passes. Avoid pressing hard or scrubbing, which can cause friction irritation.
- Let the thin moisture layer air-dry for about a minute before pulling on dark or fitted shirts.

If you prefer a stick that already glides effortlessly after a quick spritz, wipe off any excess water pooling near the plastic rim or collar of the base.

## Step 3: Dry and Store It Properly

Water dissolves potassium alum slowly over time, which is why good drying habits make a single stick last much longer.

- After each use, briefly rinse the tip under clean running water to wash away skin oils and sweat residue.
- Pat the crystal dry with a clean towel or tissue before putting the cap back on.
- If your bathroom stays steamy after hot showers, leave the stick uncapped for 10 to 15 minutes on a dry counter so trapped moisture evaporates.
- Store it on a dressing table or bedroom drawer rather than inside a wet shower niche.

Wet alum crystals are slippery, so always keep a firm grip when handling them over ceramic tiles.

## Step 4: Choosing a Variant & Building the Habit

Alumist offers the Crystal Roll-On Stick in five everyday options: Crystal (plain mineral crystal), Aloe Vera, Turmeric, Rose, and Charcoal. Start with one variant at a time for your first two weeks so you know exactly how your skin responds before rotating or pairing with other products.

Keep your expectations grounded and practical: a mineral stick is designed to fit neatly into daily hygiene alongside regular bathing, breathable cotton clothing, and clean towels. If you ever experience persistent irritation, discomfort, or unusual skin changes, discontinue use and consult a qualified dermatologist.

## Quick Care Checklist

- Always apply after bathing on clean skin.
- Wet lightly, glide gently—do not scrub.
- Rinse, pat dry, and air out before capping.
- Keep away from standing water and humid shower steam.
- Stop immediately if redness, stinging, or itching develops.',
  'routine',
  4,
  false,
  false,
  true,
  now(),
  'Getting Started with Phitkari Personal Care | Alumist',
  'Step-by-step guide to using, patch testing, drying, and storing a potassium alum (phitkari) crystal roll-on stick.'
),
(
  '55555555-5555-4555-8555-555555555502',
  'how-to-store-solid-deo-bars',
  'How to Store Solid Deo Bars & Crystal Sticks in Humid Weather',
  'Practical monsoon-ready storage habits that keep solid body bars firm and crystal alum sticks dry, clean, and free from pitting.',
  '## Why Indian Humidity Wears Down Solid Products Faster

Most solid personal care products share one trait: they are designed to interact with water. Solid body bars soften whenever they sit in a puddle, and crystal alum (*phitkari*) sticks are made of a water-soluble mineral salt that gradually dissolves if trapped inside a damp cap. During monsoons or in humid coastal areas, high ambient humidity slows down evaporation so products never fully dry between morning and evening showers.

The result is familiar to anyone who has tried solid bars—a soft, mushy base on the soap dish, or a crystal stick that pits unevenly and locks inside its twist-up collar. A few simple layout changes solve almost all of that.

## Caring for Your Solid Body Deo Bar

How you store a bar between showers matters more than how you use it during the shower.

### 1. Switch to High-Drainage Support
Flat ceramic dishes and shallow plastic trays trap a thin film of water directly under the bar. Replace them with a dish that has wide slats, deep drainage grooves, or an open wire rack so air reaches the underside of the bar. Porous wood (such as cedar) or slotted stone helps water run off quickly instead of pooling.

### 2. Move the Bar Outside Direct Shower Spray
Even a draining dish cannot save a bar that gets splashed every time someone else showers. Place your dish on a dry ledge, sink shelf, or wall caddy away from the showerhead stream. If your bathroom has almost zero airflow, keeping the active bar on a vented tray just outside the wet zone makes a dramatic difference.

### 3. Try the Two-Bar Rotation
If you buy a Pack of 3, keep one unused bar sealed in a dry cupboard and alternate the other two in weekly cycles. While Bar A rests on a dry rack outside the bathroom for a few days to harden back up, Bar B stays in use. Alternating bars extends the life of both and keeps each bar firm to the touch.

### 4. Store Unopened Backups in a Cool, Dry Drawer
Never stack spare bars under the bathroom sink where steam and dampness build up. Keep unopened bars in a bedroom closet or wardrobe wrapped in breathable paper or their original carton rather than airtight plastic, which can trap condensation and cause surface moisture droplets.

## Caring for Your Crystal Roll-On Stick

Because potassium alum is readily soluble in water (about 14 g per 100 mL at 20°C), moisture inside the cap is the main enemy of a clean crystal surface.

- **Wipe before capping:** After gliding the dampened stick on clean skin and rinsing the tip, blot it dry with a clean cloth or tissue before closing it.
- **Let it breathe:** Whenever your morning schedule allows, leave the cap off for 10 to 15 minutes in a dry room so residual surface water evaporates completely.
- **Keep water out of the base:** Avoid submerging the plastic base under the tap. Water trapped inside the collar dries into tiny salt crystals that can make twisting or pulling the cap stiff.
- **Prevent drops on hard tile:** Wet alum crystals become very slippery. Set your stick down on a flat, dry counter away from the basin edge so it does not roll onto the bathroom floor and chip or crack.

## Boosting Airflow in Compact Bathrooms

- Run the exhaust fan during your shower and leave it on for at least 20 to 30 minutes afterward.
- If your bathroom has no exhaust fan, crack a window or prop the door slightly open once you step out so steam disperses quickly.
- Avoid crowding bars and sticks inside closed shower cabinets immediately after use.

## Packing Solid Care for Travel

When heading out on a work trip or weekend getaway, air-dry your bar or stick for at least an hour—ideally overnight—before packing it. Use a small ventilated travel tin or breathable cotton pouch instead of a sealed wet zip-bag. On arrival, take the product out onto a dry sink shelf so it stays crisp throughout the trip.

Good storage costs nothing extra, keeps surfaces tidy, and lets every stick and bar perform cleanly from first use to last.',
  'care',
  4,
  false,
  false,
  true,
  now(),
  'How to Store Solid Deo Bars & Crystal Sticks in Humid Weather | Alumist',
  'Monsoon-proof tips to keep solid body bars firm and potassium alum crystal sticks dry, clean, and long-lasting.'
),
(
  '55555555-5555-4555-8555-555555555503',
  'potassium-alum-vs-antiperspirant',
  'Potassium Alum Deodorant vs. Conventional Antiperspirant',
  'An honest, science-grounded look at how mineral alum sticks differ from antiperspirants—including why alum is not "aluminium-free."',
  '## Clearing Up the Biggest Label Confusion First

Scroll through personal care feeds and you will often see crystal alum sticks marketed as "chemical-free" or "aluminium-free." Neither phrase is accurate. **Potassium alum** (*phitkari*) is a chemical compound—specifically **potassium aluminium sulfate dodecahydrate** (KAl(SO₄)₂·12H₂O). It naturally contains aluminium ions as part of a larger mineral double-salt crystal.

Saying a product is "aluminium-free" when potassium alum is its primary ingredient is misleading. At Alumist, we prefer plain, accurate wording: our sticks and bars use potassium alum, a traditional mineral salt, and we describe how it works without vague fear-based claims.

## Deodorant vs. Antiperspirant: Two Different Jobs

The real difference between a potassium alum stick and a conventional antiperspirant comes down to **what each product tries to do** and **which ingredients it uses**.

### How Potassium Alum Deodorant Works
Fresh human sweat itself is mostly water and salts and carries very little odour. Underarm odour develops when resident skin bacteria (such as *Corynebacterium* and *Staphylococcus* species) break down apocrine sweat secretions.

When you dampen a potassium alum crystal and glide it over clean skin, it leaves a microscopic, mildly acidic mineral salt film strictly on the outer surface of the skin (*stratum corneum*). That surface environment helps limit odour-causing bacterial growth and acts as a mild astringent. Crucially:

- **Primary role:** Odour control (deodorant).
- **Sweat output:** Normal perspiration continues—your sweat ducts are not blocked.
- **Residue & fabric marks:** Because it does not contain heavy waxes or thick creams, a clean alum layer generally leaves minimal visible residue on clothing.

### How Conventional Antiperspirants Work
Conventional antiperspirants rely on smaller synthetic aluminium coordination complexes, most commonly **aluminium chlorohydrate** or **aluminium zirconium tetrachlorohydrex gly**. When those salts dissolve inside moisture in the upper portion of the eccrine sweat duct, they react with skin electrolytes and proteins to form a temporary gel-like plug.

- **Primary role:** Sweat reduction (antiperspirant), with odour control as a secondary benefit.
- **Sweat output:** Physically reduced until normal skin shedding clears the surface plugs.
- **Residue & staining:** Antiperspirant salts mixed with sweat proteins can contribute to yellowish marks on light cotton shirts over time.

## Which Option Fits Your Routine?

Neither category is universally "better"—they serve different preferences and climates:

- **Consider a potassium alum deodorant** if you prefer a low-residue, lightly scented or unscented mineral stick, want to keep odour in check while sweating naturally, or want to avoid thick sprays and heavy perfumes.
- **Consider a conventional antiperspirant** if reducing visible sweat wetness (for instance, during formal presentations or intense humidity) is your main priority.

## Skin Feel & Friction Considerations

Major cosmetic safety bodies recognize both potassium alum and standard cosmetic aluminium salts as safe for routine topical use on intact skin. Still, how you apply a solid stick matters. Pressing a hard crystal too firmly onto dry or freshly shaved skin can cause tiny surface abrasions and stinging. Dampen the stick lightly, use gentle passes, avoid broken skin, and perform a patch test before making it a daily habit.

## Quick Comparison Summary

- **Potassium alum deodorant:** Contains mineral aluminium salt (KAl(SO₄)₂·12H₂O); sits on the skin surface to help curb odour-causing bacteria; sweat output continues normally; low residue on most fabrics.
- **Conventional antiperspirant:** Contains smaller synthetic aluminium complexes (such as aluminium chlorohydrate); forms temporary plugs inside upper sweat ducts; reduces wetness as well as odour.
- **Best shared rule:** Apply either option to intact, clean skin, avoid heavy friction right after shaving, and pause immediately if persistent redness or itching shows up.

## What to Remember When Reading Labels

- Potassium alum **is** a mineral salt that contains aluminium—never treat it as "aluminium-free."
- Nothing you apply to skin is "chemical-free," since water, botanical extracts, and minerals are all chemical substances.
- Choose products based on clear function (odour control vs. wetness reduction), transparent ingredients, and how comfortably your skin tolerates them.

If you have excessive sweating (*hyperhidrosis*), chronic rashes, or persistent skin irritation, speak with a dermatologist rather than relying on over-the-counter cosmetic products alone.',
  'ingredients',
  5,
  false,
  false,
  true,
  now(),
  'Potassium Alum Deodorant vs Antiperspirant | Alumist',
  'Learn how potassium alum (phitkari) deodorants differ from conventional antiperspirants, how each works, and why alum is not aluminium-free.'
),
(
  '55555555-5555-4555-8555-555555555504',
  'what-is-potassium-alum-phitkari',
  'What Is Potassium Alum (Phitkari)? A Plain-Language Guide',
  'Origins, chemical structure, solubility, and everyday cosmetic uses of potassium alum—explained cleanly without hype or medical claims.',
  '## A Mineral Salt You Have Probably Seen Before

Across Indian households, *phitkari* (also spelled *fitkari* or potash alum) is instantly recognizable: a translucent white crystalline block often tucked inside bathroom cabinets, barber kits, or traditional spice cupboards. Despite its long everyday history, plenty of confusion surrounds what it actually is and what it can—and cannot—do.

## Chemical Identity in Plain English

Chemically, potassium alum is **potassium aluminium sulfate dodecahydrate**, written as **KAl(SO₄)₂·12H₂O**. It is cataloged on PubChem (CID 24856 for the anhydrous salt; CAS 7784-24-9 for the dodecahydrate crystal).

- **Appearance:** Clear to translucent white crystalline solid with a cubic/octahedral crystal lattice.
- **Odour:** Practically odourless.
- **Solubility:** Dissolves readily in water (roughly 14 g per 100 mL at 20°C, rising higher in warm water), which is why dampening a stick deposits a thin layer effortlessly. It is insoluble in ethanol and acetone.
- **Melting point:** Softens and melts in its own water of hydration around 92–95°C.

## Honest Terminology Matters

Because *phitkari* occurs as a mineral double salt, people often attach sweeping labels like "100% chemical-free" or "aluminium-free." Those labels do not match reality:

- Potassium alum **is a chemical compound**, just like water (H₂O) or table salt (NaCl).
- Potassium alum **contains aluminium** bound inside a large hydrated ionic salt complex. It behaves differently from smaller synthetic antiperspirant complexes, which is why we distinguish deodorant use from antiperspirant use rather than claiming it contains no aluminium.

## Why It Has Been Used in Personal Care

Potassium alum acts primarily as a **mild astringent** and **surface salt**. In practical personal care contexts, it shows up in three familiar roles:

1. **After-shave styptic blocks:** Barbers have long dabbed dampened alum blocks over minor razor nicks because its astringent effect causes superficial tissue proteins to tighten briefly.
2. **Crystal deodorant sticks:** When wiped onto clean, damp skin, the dissolved salt film helps create a less hospitable surface environment for odour-causing bacteria without heavy perfumes.
3. **Spray deodorants and solid cleansing bars:** Formulated for convenient everyday external use—either as a liquid mineral mist or a rinse-off solid bar.

Beyond cosmetics, potassium alum also has well-known industrial and household roles—as a water-treatment flocculant, a textile dye mordant, and a food additive (E522) in specific regulated uses such as pickling or baking buffers.

## Safe Everyday Boundaries

Using potassium alum sensibly means respecting its physical limits:

- **Topical use only for sticks and bars:** Avoid applying solid crystal blocks aggressively onto raw, abraded, or freshly shaved skin, where high salt concentration can sting.
- **Patch test first:** Test any new variant on a small area of your inner forearm for several days before routine underarm use.
- **Avoid eyes and open cuts:** Keep both solid sticks and liquid spray deodorants away from eyes, mucous membranes, and freshly shaved or broken skin.
- **Stop if irritated:** Redness, persistent dryness, itching, or burning is your cue to stop immediately and wash off with water.

## Common Questions About Raw vs. Formulated Alum

People often ask whether a raw grocery-store block of *phitkari* is interchangeable with a finished stick or body bar. Both rely on the same core potassium aluminium sulfate crystal, though shaped personal care formats smooth the edges so they glide comfortably without scratching skin. Raw blocks broken from larger lumps can have sharp corners or surface dust, so rinsing and checking for rough edges matters before touching skin. Whether you buy a shaped stick or handle a solid crystal block, always keep it clean, dry, and away from standing water between uses.

## What Alum Is Not

Potassium alum is not a medicine, not a skin-bleaching treatment, and not a substitute for dermatologist or dentist care. When you strip away exaggerated online promises, what remains is a straightforward, low-fragrance mineral salt that fits cleanly into simple daily hygiene—provided you store it dry and use it gently.',
  'ingredients',
  4,
  false,
  false,
  true,
  now(),
  'What Is Potassium Alum (Phitkari)? Plain-Language Guide | Alumist',
  'A clear, non-medical overview of potassium alum (phitkari)—chemistry, solubility, everyday personal care uses, and honest safety notes.'
),
(
  '55555555-5555-4555-8555-555555555505',
  'how-to-patch-test-mineral-care',
  'How to Patch Test New Personal Care Products Before Daily Use',
  'A practical 7–10 day home patch-testing routine adapted from dermatology guidelines to catch irritation early before applying to sensitive areas.',
  '## Why Skipping a Patch Test Backfires

Underarm skin is thin, warm, folded, and frequently exposed to friction, sweat, and shaving. Applying a brand-new product straight to both underarms—or switching soap, roll-on stick, and spray deodorant all on the same Monday—makes it hard to tell what caused stinging, redness, or flaking if a reaction appears.

Skin irritation and allergic contact reactions do not always show up in the first ten minutes. Some delayed reactions take several days of repeated contact to appear. Following a structured home patch test, adapted from **American Academy of Dermatology (AAD)** guidance, helps you test carefully with almost zero effort.

## Step-by-Step Home Patch Test

### 1. Pick One Discreet Test Spot
Choose a small, quarter-sized patch of skin where clothing friction and constant hand-washing will not rub the product away:

- The inside of your forearm, or
- The bend of your elbow.

### 2. Apply Just as You Normally Would
Use the same light amount and contact time you plan to use daily:

- **For leave-on Crystal Roll-On Sticks:** Dampen the crystal tip lightly, glide gently across the test patch, and leave it on without wiping away.
- **For rinse-off Body Deo Bars:** Lather briefly with water on the test patch, leave it in contact for a short period (up to a few minutes as instructed), then rinse thoroughly with plain water and pat dry.

### 3. Repeat Twice Daily for 7 to 10 Days
One clean pass does not rule out delayed sensitivity. Apply the single test product to the same spot twice a day for **7 to 10 days**. Keep the rest of your routine unchanged during that window.

### 4. Introduce Only One New Product at a Time
If you bought a Crystal Roll-On Stick *and* a Body Deo Bar together, test them one after the other—or clearly mark two separate test zones (left forearm vs. right forearm). Testing multiple products in one spot leaves you guessing if irritation pops up.

### 5. Watch for Early Signs of a Reaction
Check the test area each evening in good lighting for:

- Persistent redness or blotchiness
- Itching or tightness
- Burning, stinging, or warmth
- Swelling, tiny bumps, or a worsening rash

## What to Do If Skin Reacts

- **Wash off immediately** with plain, cool water and a mild, fragrance-free cleanser.
- **Stop using the product right away**—do not try to "push through" irritation hoping skin will adapt.
- Apply a cool, damp cloth compress to soothe mild discomfort.
- Avoid applying the product to larger or more sensitive areas such as underarms or freshly shaved skin.
- If swelling, blistering, severe pain, or a spreading rash develops—or if mild irritation does not settle within a few days—consult a qualified dermatologist.

## Extra Care Around Shaving & Waxing

Even products you normally tolerate can sting when applied onto freshly shaved or waxed skin because hair removal creates tiny microscopic breaks in the skin barrier. Give skin time to calm down before applying a mineral alum stick, and never apply onto visible cuts, rashes, or active eczema patches.

## Keeping a Quick Skin Note During Your Test

You do not need a complicated journal. A quick two-line note in your phone on Day 1, Day 4, and Day 10—noting whether the patch looks calm, slightly dry, or irritated—makes it easy to compare variants later. If you are testing after returning from heavy sun exposure, swimming, or a long trip with unfamiliar hard water, wait a couple of days until your skin barrier feels settled first so external stress does not skew your test result.

## The Simple Rule

Seven calm days on a small spot saves weeks of uncomfortable guesswork. Take your time with new variants—especially if you have reactive skin or are switching from a different personal care format.',
  'care',
  4,
  false,
  false,
  true,
  now(),
  'How to Patch Test New Personal Care Products | Alumist',
  'Follow this simple 7–10 day home patch-testing guide before introducing crystal alum roll-on sticks or solid body bars into your daily routine.'
),
(
  '55555555-5555-4555-8555-555555555506',
  'alum-spray-deo-vs-roll-on-stick',
  'Alum Spray Deo vs. Crystal Roll-On Stick: Which Fits Your Day?',
  'Compare touch-free liquid potassium alum mist with a solid crystal stick—application distance, drying time, travel habits, and nozzle care.',
  '## Two Formats, One Mineral Ingredient

Whether you pick up an Alumist Crystal Roll-On Stick or an Alum Spray Deo bottle, the core ingredient working on your skin is the same: **potassium alum** (*phitkari*), dissolved in purified water at the moment of application. Both are deodorants rather than antiperspirants—meaning they sit lightly on the skin surface to help curb odour-causing bacteria while allowing normal perspiration to continue.

The real difference comes down to **format, feel, and convenience** across a busy day.

## How a Liquid Alum Spray Deo Works

A liquid alum spray keeps potassium alum already dissolved inside a fine-mist pump bottle. Instead of wetting a stone under the tap first, you press the nozzle and apply a light, even mist straight onto clean skin.

- **Touch-free application:** Nothing physically rubs against the skin, which makes it a convenient option if you dislike the glide of a solid stone.
- **Even coverage with zero friction:** A fine mist settles gently over the underarm area without needing multiple passes.
- **Easy sharing or travel placement:** Because the nozzle never touches your skin, keeping one bottle at home and a second from a Pack of 2 inside your gym or office bag stays neat and hygienic.

## How to Apply Alum Spray Deo Properly

1. **Start with clean, dry skin:** Just like crystal sticks, alum spray does not mask existing odour with heavy fragrance—it performs best right after a shower.
2. **Hold the bottle about 15 cm away:** Spray 2 to 3 light mists per side. Drenching the skin does not make it last longer; it only takes longer to dry.
3. **Air-dry before dressing:** Give the water mist about a minute to evaporate so your skin feels dry and comfortable under fitted cotton shirts.
4. **Never spray directly into eyes or onto freshly shaved skin:** Wait until freshly shaved or waxed skin feels calm before applying any alum product, and avoid spraying into closed eyes or onto cuts.

## Preventing Salt Buildup on the Spray Nozzle

Because potassium alum is a dissolved mineral salt, tiny droplets left on the tip of the spray nozzle dry into white powdery crystals over time. That is completely normal—and takes five seconds to prevent:

- **Wipe the nozzle tip** with a clean tissue or damp cloth once in a while so dried crystals do not partially block the fine mist.
- **Keep the cap snapped on** between uses, and store the bottle upright on a dry shelf.
- If the spray ever feels slightly clogged, rinse only the removable nozzle head under warm tap water for a few seconds, pump once or twice with warm water to clear it, and wipe dry.

## Spray Deo vs. Crystal Roll-On Stick: Side by Side

- **Choose the Crystal Roll-On Stick** if you want a solid, spill-proof stone for hand luggage, prefer zero liquid bottles on your shelf, or want to pick between Crystal, Aloe Vera, Turmeric, Rose, and Charcoal variants.
- **Choose the Alum Spray Deo (Pack of 2)** if you want fast, touch-free morning application, prefer keeping one bottle at home and one in a work/gym bag, or dislike wetting a stick under the tap before each use.
- **Can you keep both?** Yes—many people use the solid stick calmly at home after showering and keep a liquid spray bottle handy as a quick travel or backup option.

## Patch Test & Safety Notes

Even a gentle liquid mist should be patch tested before everyday use. Spray a small amount onto the inside of your forearm or bend of your elbow twice daily for 7 to 10 days and watch for redness, itching, stinging, swelling, or a rash. Stop using immediately and rinse thoroughly with plain water if irritation occurs. For external use only; keep bottles out of reach of young children so they are not sprayed toward eyes or face.',
  'routine',
  4,
  false,
  false,
  true,
  now(),
  'Alum Spray Deo vs Crystal Roll-On Stick | Alumist',
  'Compare touch-free liquid potassium alum spray deo (Pack of 2) with a solid crystal roll-on stick—application tips, nozzle care, and safety notes.'
),
(
  '55555555-5555-4555-8555-555555555507',
  'building-a-minimal-daily-routine',
  'Building a Simple Everyday Routine for Warm, Humid Weather',
  'How to pair a crystal alum roll-on stick, solid body bar, and spray deo mist in a clutter-free daily routine built for Indian summers and monsoons.',
  '## Less Clutter on the Shelf, More Consistency Daily

Warm weather and long commutes make it tempting to buy a dozen heavily fragranced sprays, scrubs, and lotions. In practice, consistency usually comes from a smaller shelf of products you actually enjoy reaching for every morning. Here is how a three-piece alum personal care lineup fits together calmly—without unnecessary steps or unrealistic promises.

## Morning: Start Clean and Dry

1. **Shower with the Body Deo Bar:** Use on wet skin in the shower, massage briefly, and rinse thoroughly with clean water. Place the bar immediately onto a well-drained slatted dish outside direct shower spray.
2. **Pat dry, then choose your deodorant format:** Lightly dampen the Crystal Roll-On Stick dome with clean water and glide gently over clean underarms—*or* spray 2 to 3 light mists of Alum Spray Deo from about 15 cm away for a quick touch-free finish. Let the skin air-dry before dressing.
3. **Dry the stick or cap the bottle:** If you used the crystal stick, rinse the tip briefly under clean water, pat dry with a clean cloth, and let it sit uncapped while you get dressed before storing it dry. For the spray bottle, wipe any mist off the nozzle rim and click the cap closed.

Notice what is missing: no heavy waiting layers, no overpowering aerosol clouds filling a small bathroom, and no complicated layering schedule.

## Midday: Practical Commute Tips for Indian Weather

Even on a clean morning routine, humid train rides, auto commutes, and afternoon walks bring sweat. A few non-product habits help more than re-spraying perfume over sweat:

- Wear breathable fabrics like cotton or linen on hot, humid days.
- Carry a clean cotton handkerchief or spare undershirt if you commute long distances in peak summer.
- If you want to reapply midday with your second Alum Spray Deo bottle, wash or blot the skin clean first so you are applying onto fresh skin.

## Evening: Reset Gently

After getting home from work or a workout, a quick lukewarm shower washes away sweat, dust, and surface salt buildup. Let skin breathe overnight—there is usually no need to load heavy occlusive products onto calm skin unless a dermatologist recommends otherwise.

If you shave in the evening, give the skin time to settle before applying a crystal stick or spray again the next morning.

## Switching Variants Without Confusing Your Skin

When you want to try a different stick variant—say moving from Crystal to Aloe Vera, Turmeric, Rose, or Charcoal—avoid swapping your entire shelf on the same day. Patch test the new product on your inner forearm first (twice daily for 7 to 10 days) and rotate one product at a time. That way you immediately know which format feels best for your skin and climate.

## Travel Kit Checklist

- One air-dried Crystal Roll-On Stick stored inside a dry, zipped side pocket (kept separate from damp towels).
- One rested Body Deo Bar wrapped in breathable paper or a vented travel tin.
- One capped 100ml Alum Spray Deo bottle upright inside a leak-safe pouch (keep the spare bottle from your Pack of 2 at home).

## Seasonal Adjustments: Summer vs. Monsoon vs. Winter

Indian climates shift sharply across the year, and small routine tweaks help your products stay comfortable. In peak summer heat, focus on post-shower application and breathable fabrics. During heavy monsoons, move active bars and sticks out of steamy bathrooms onto a dry counter so they dry completely overnight. In cooler, drier winter air, you may notice less sweat overall and slightly drier skin—use lighter passes with the crystal stick or fewer mists of spray deo, and pause if your underarm skin ever feels tight or flaky.

## Know When to Pause

Every person''s skin reacts differently across seasons, hard-water cities, and workouts. Stop using any product immediately if you notice redness, itching, stinging, burning, or a rash, and rinse thoroughly with plain water. For ongoing skin concerns or persistent body odour changes, check in with a qualified doctor or dermatologist rather than switching products repeatedly.

Simple habits, clean drying surfaces, and honest product expectations go a long way across hot summers and humid monsoons.',
  'routine',
  4,
  false,
  false,
  true,
  now(),
  'Minimal Daily Alum Personal Care Routine for Humid Weather | Alumist',
  'Put together a clutter-free morning, commute, and travel routine using a crystal alum roll-on stick, solid body bar, and Alum Spray Deo.'
)
ON CONFLICT (id) DO NOTHING;
