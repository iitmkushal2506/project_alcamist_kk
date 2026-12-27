export const BRAND_NAME = 'Alumist';
export const BRAND_TAGLINE = 'Everyday potassium alum personal care.';
export const CLAIM_VERIFICATION_LABEL = 'Pending review';

export const PLACEHOLDER_DISCLOSURE =
  'Draft content pending review before publishing.';

export const STORAGE_BUCKET_PRODUCT_IMAGES = 'product-images';
export const STORAGE_BUCKET_SOCIAL_VIDEOS = 'social-videos';

/** Fallback contact email used when store_settings.support_email is empty. */
export const DEFAULT_CONTACT_EMAIL = 'contactalumist@gmail.com';

/** Exact public message shown when a PIN code is not serviceable. */
export const UNSERVED_PIN_MESSAGE = "We don't deliver to this PIN code yet";

/**
 * Standard Delhi postal block (110001–110097) used strictly as seed data for
 * serviceable_pincodes. Never display city names derived from this list on
 * public pages.
 */
export const DEFAULT_SEED_PINCODES: readonly string[] = Array.from(
  { length: 97 },
  (_, index) => `1100${String(index + 1).padStart(2, '0')}`,
);
