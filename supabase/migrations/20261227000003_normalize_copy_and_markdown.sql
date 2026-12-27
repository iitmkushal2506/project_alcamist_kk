-- Alumist — Normalize brand casing, CRLF markdown line endings, 5-variant copy, and neutral delivery wording.
-- Safe and idempotent on both fresh empty databases and existing live databases (never deletes rows).

-- 1. Store settings brand casing
UPDATE public.store_settings
SET brand_name = 'Alumist',
    updated_at = NOW()
WHERE brand_name = 'ALUMIST';

-- 2. Active shipping announcement: neutral wording (no "across India")
UPDATE public.promotions
SET announcement_text = 'Free delivery above ₹699',
    updated_at = NOW()
WHERE announcement_text ILIKE '%across India%'
  AND discount_type = 'info_only';

-- 3. Product SEO titles & 5-variant Roll-On copy
UPDATE public.products
SET seo_title = REPLACE(seo_title, '| ALUMIST', '| Alumist'),
    updated_at = NOW()
WHERE seo_title LIKE '%| ALUMIST%';

UPDATE public.products
SET subtitle = 'Solid potassium alum (phitkari) deodorant stick in five everyday variants',
    description = 'A solid potassium alum (phitkari) deodorant stick designed for everyday underarm care on clean, freshly washed skin. Unlike antiperspirants that plug sweat ducts, potassium alum sits lightly on the skin surface to help keep odour in check while letting you perspire normally. Choose from Crystal, Aloe Vera, Turmeric, Rose, or Charcoal. Note: potassium alum is a mineral salt that naturally contains aluminium.',
    seo_description = 'Solid potassium alum (phitkari) roll-on sticks in Crystal, Aloe Vera, Turmeric, Rose, and Charcoal. Free delivery above ₹699.',
    updated_at = NOW()
WHERE slug = 'crystal-roll-on-stick';

-- 4. Articles: normalize CRLF/CR to LF, replace ALUMIST -> Alumist, remove city names, update 5-variant copy
UPDATE public.articles
SET content_markdown = REPLACE(
      REPLACE(
        REPLACE(
          REPLACE(
            REPLACE(
              REPLACE(
                REPLACE(
                  REPLACE(content_markdown, E'\r\n', E'\n'),
                  E'\r', E'\n'
                ),
                'ALUMIST', 'Alumist'
              ),
              'four everyday options: Natural (simple mineral crystal), Aloe Vera, Turmeric, and Charcoal',
              'five everyday options: Crystal (plain mineral crystal), Aloe Vera, Turmeric, Rose, and Charcoal'
            ),
            'coastal cities like Mumbai, Kochi, and Chennai',
            'humid coastal areas'
          ),
          'Natural, Aloe Vera, Turmeric, and Charcoal variants',
          'Crystal, Aloe Vera, Turmeric, Rose, and Charcoal variants'
        ),
        'moving from Natural to Aloe Vera, Turmeric, or Charcoal',
        'moving from Crystal to Aloe Vera, Turmeric, Rose, or Charcoal'
      ),
      'Natural (plain mineral crystal), Aloe Vera, Turmeric, or Charcoal',
      'Crystal, Aloe Vera, Turmeric, Rose, or Charcoal'
    ),
    seo_title = REPLACE(seo_title, '| ALUMIST', '| Alumist'),
    updated_at = NOW()
WHERE content_markdown LIKE '%' || E'\r' || '%'
   OR content_markdown LIKE '%ALUMIST%'
   OR content_markdown LIKE '%four everyday options%'
   OR content_markdown LIKE '%Mumbai, Kochi, and Chennai%'
   OR content_markdown LIKE '%Natural, Aloe Vera, Turmeric, and Charcoal%'
   OR content_markdown LIKE '%moving from Natural to Aloe Vera%'
   OR seo_title LIKE '%| ALUMIST%';
