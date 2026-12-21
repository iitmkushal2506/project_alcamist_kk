export type IngredientAssetKey =
  | 'aloe-leaf-a'
  | 'aloe-leaf-b'
  | 'aloe-slice'
  | 'turmeric-root'
  | 'turmeric-slice'
  | 'turmeric-powder'
  | 'crystal-shard-a'
  | 'crystal-shard-b'
  | 'charcoal-chunk-a'
  | 'charcoal-chunk-b';

/**
 * Generated/updated automatically by `npm run prepare:ingredients`.
 * Entries stay `null` until real licensed cutout photographs are placed in
 * `apps/storefront/public/ingredients/`.
 */
export const INGREDIENT_PHOTO_PATHS: Record<IngredientAssetKey, string | null> = {
  'aloe-leaf-a': null,
  'aloe-leaf-b': null,
  'aloe-slice': null,
  'turmeric-root': null,
  'turmeric-slice': null,
  'turmeric-powder': null,
  'crystal-shard-a': null,
  'crystal-shard-b': null,
  'charcoal-chunk-a': null,
  'charcoal-chunk-b': null,
};
