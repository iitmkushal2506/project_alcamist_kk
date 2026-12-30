-- Festival Offers & Build-Your-Own Combos
-- Lets a non-tech admin run seasonal festival offers (New Year, Diwali, Holi, Eid, Rakhi, etc.)
-- with customisable headline, colour theme, optional popup, and editable mix-and-match combos.
-- Money convention: integer paise (BIGINT).

-- ---------------------------------------------------------------------------
-- 1. Singleton festival campaign settings (id = 1)
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.festival_offers (
  id INTEGER PRIMARY KEY DEFAULT 1 CHECK (id = 1),
  festival_name TEXT NOT NULL DEFAULT 'New Year Sale',
  headline TEXT NOT NULL DEFAULT 'New Year Freshness Sale',
  subheadline TEXT NOT NULL DEFAULT 'Build your own Alumist combo — pick your favourite variants at special festival prices.',
  badge_text TEXT NOT NULL DEFAULT 'Limited Time · New Year Offer',
  theme_key TEXT NOT NULL DEFAULT 'new-year' CHECK (
    theme_key IN ('new-year', 'diwali', 'holi', 'fresh', 'classic', 'festive-red')
  ),
  is_active BOOLEAN NOT NULL DEFAULT true,
  show_popup BOOLEAN NOT NULL DEFAULT true,
  show_header_link BOOLEAN NOT NULL DEFAULT true,
  ends_at TIMESTAMPTZ,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- ---------------------------------------------------------------------------
-- 2. Editable mix-and-match combo offers
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.combo_offers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  slug TEXT NOT NULL UNIQUE CHECK (slug ~ '^[a-z0-9]+(?:-[a-z0-9]+)*$'),
  title TEXT NOT NULL,
  subtitle TEXT NOT NULL DEFAULT '',
  badge_text TEXT,
  combo_price_paise BIGINT NOT NULL CHECK (combo_price_paise > 0),
  -- Array of { "id": string, "label": string, "category": "roll-on" | "body-bar" | "spray-deo", "packQuantity": 1 | 2 | 3 | null }
  slots JSONB NOT NULL DEFAULT '[]'::jsonb CHECK (jsonb_typeof(slots) = 'array' AND jsonb_array_length(slots) >= 1),
  sort_order INTEGER NOT NULL DEFAULT 0,
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

DROP TRIGGER IF EXISTS trg_festival_offers_updated_at ON public.festival_offers;
CREATE TRIGGER trg_festival_offers_updated_at
  BEFORE UPDATE ON public.festival_offers
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_combo_offers_updated_at ON public.combo_offers;
CREATE TRIGGER trg_combo_offers_updated_at
  BEFORE UPDATE ON public.combo_offers
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ---------------------------------------------------------------------------
-- 3. Row-Level Security & Least-Privilege Grants
-- ---------------------------------------------------------------------------
ALTER TABLE public.festival_offers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.combo_offers ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "public_read_active_festival_offer" ON public.festival_offers;
CREATE POLICY "public_read_active_festival_offer"
  ON public.festival_offers
  FOR SELECT
  USING (is_active = true OR public.is_admin());

DROP POLICY IF EXISTS "admin_manage_festival_offers" ON public.festival_offers;
CREATE POLICY "admin_manage_festival_offers"
  ON public.festival_offers
  FOR ALL
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "public_read_active_combo_offers" ON public.combo_offers;
CREATE POLICY "public_read_active_combo_offers"
  ON public.combo_offers
  FOR SELECT
  USING (is_active = true OR public.is_admin());

DROP POLICY IF EXISTS "admin_manage_combo_offers" ON public.combo_offers;
CREATE POLICY "admin_manage_combo_offers"
  ON public.combo_offers
  FOR ALL
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

GRANT SELECT ON public.festival_offers TO anon, authenticated;
GRANT SELECT ON public.combo_offers TO anon, authenticated;
GRANT ALL ON public.festival_offers TO service_role;
GRANT ALL ON public.combo_offers TO service_role;

-- ---------------------------------------------------------------------------
-- 4. Seed initial New Year Sale & 2 requested combos (idempotent)
-- ---------------------------------------------------------------------------
INSERT INTO public.festival_offers (
  id,
  festival_name,
  headline,
  subheadline,
  badge_text,
  theme_key,
  is_active,
  show_popup,
  show_header_link,
  ends_at
) VALUES (
  1,
  'New Year Sale',
  'New Year Freshness Sale',
  'Build your own Alumist combo — pick your favourite variants at special New Year prices.',
  'Limited Time · New Year Offer',
  'new-year',
  true,
  true,
  true,
  NULL
)
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.combo_offers (
  id,
  slug,
  title,
  subtitle,
  badge_text,
  combo_price_paise,
  slots,
  sort_order,
  is_active
) VALUES
  (
    '55555555-5555-4555-8555-555555555501',
    'new-year-complete-combo',
    'Complete Freshness Combo',
    'Any 1 Roll-On + Any 1 Single Deo Bar (Natural or Aloe Vera) + 1 Alum Spray Deo',
    'Best Value',
    59900,
    '[
      {"id":"roll-on-1","label":"Choose Your Roll-On (60g)","category":"roll-on","packQuantity":1},
      {"id":"body-bar-1","label":"Choose Your Alum Deo Bar (100g)","category":"body-bar","packQuantity":1},
      {"id":"spray-deo-1","label":"Choose Your Spray Deo (100ml)","category":"spray-deo","packQuantity":1}
    ]'::jsonb,
    1,
    true
  ),
  (
    '55555555-5555-4555-8555-555555555502',
    'new-year-trio-roll-on-combo',
    'Pick Any 3 Roll-Ons',
    'Mix & match any 3 Crystal Roll-On Sticks of your choice',
    'Most Popular',
    39900,
    '[
      {"id":"roll-on-1","label":"1st Roll-On (60g)","category":"roll-on","packQuantity":1},
      {"id":"roll-on-2","label":"2nd Roll-On (60g)","category":"roll-on","packQuantity":1},
      {"id":"roll-on-3","label":"3rd Roll-On (60g)","category":"roll-on","packQuantity":1}
    ]'::jsonb,
    2,
    true
  )
ON CONFLICT (slug) DO NOTHING;
