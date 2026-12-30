-- Update Free Delivery threshold from ₹699 to ₹499
-- Updates store_settings singleton and any existing ₹699 announcement bar promotion copy.

UPDATE public.store_settings
SET free_shipping_threshold_paise = 49900,
    updated_at = now()
WHERE id = 1;

UPDATE public.promotions
SET title = replace(title, '₹699', '₹499'),
    announcement_text = replace(announcement_text, '₹699', '₹499'),
    min_order_paise = CASE WHEN min_order_paise = 69900 THEN 49900 ELSE min_order_paise END,
    updated_at = now()
WHERE title LIKE '%₹699%'
   OR announcement_text LIKE '%₹699%'
   OR min_order_paise = 69900;
