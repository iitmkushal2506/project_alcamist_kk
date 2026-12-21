/**
 * Optimizes real ingredient photographs from `scripts/ingredients-raw/` into
 * mobile-ready transparent WebP cutouts in `apps/storefront/public/ingredients/`
 * and updates `apps/storefront/src/lib/ingredient-photos.ts`.
 *
 * Expected filenames (png, webp, jpg, or jpeg):
 *   aloe-leaf-a, aloe-leaf-b, aloe-slice,
 *   turmeric-root, turmeric-slice, turmeric-powder,
 *   crystal-shard-a, crystal-shard-b,
 *   charcoal-chunk-a, charcoal-chunk-b
 *
 * Usage:
 *   npm run prepare:ingredients
 *   npm run prepare:ingredients -- --cutout-white   # flood-fills near-white bg & defringes edges
 */
import { existsSync, mkdirSync, readdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';

const EXPECTED_KEYS = [
  'aloe-leaf-a',
  'aloe-leaf-b',
  'aloe-slice',
  'turmeric-root',
  'turmeric-slice',
  'turmeric-powder',
  'crystal-shard-a',
  'crystal-shard-b',
  'charcoal-chunk-a',
  'charcoal-chunk-b',
];

const RAW_DIR = path.resolve(process.cwd(), 'scripts/ingredients-raw');
const OUT_DIR = path.resolve(process.cwd(), 'apps/storefront/public/ingredients');
const MAP_FILE = path.resolve(process.cwd(), 'apps/storefront/src/lib/ingredient-photos.ts');
const cutoutWhite = process.argv.includes('--cutout-white');

mkdirSync(OUT_DIR, { recursive: true });
mkdirSync(RAW_DIR, { recursive: true });

function removeWhiteBackground(rgba, width, height, threshold = 240, softBand = 24) {
  const visited = new Uint8Array(width * height);
  const queue = [];

  const isNearWhite = (idx) => {
    const p = idx * 4;
    const r = rgba[p];
    const g = rgba[p + 1];
    const b = rgba[p + 2];
    const a = rgba[p + 3];
    if (a < 16) return true;
    return r >= threshold - softBand && g >= threshold - softBand && b >= threshold - softBand;
  };

  // Seed flood fill strictly from outer border pixels
  for (let x = 0; x < width; x++) {
    for (const y of [0, height - 1]) {
      const idx = y * width + x;
      if (!visited[idx] && isNearWhite(idx)) {
        visited[idx] = 1;
        queue.push(idx);
      }
    }
  }
  for (let y = 0; y < height; y++) {
    for (const x of [0, width - 1]) {
      const idx = y * width + x;
      if (!visited[idx] && isNearWhite(idx)) {
        visited[idx] = 1;
        queue.push(idx);
      }
    }
  }

  let head = 0;
  while (head < queue.length) {
    const idx = queue[head++];
    const p = idx * 4;
    const minC = Math.min(rgba[p], rgba[p + 1], rgba[p + 2]);

    if (minC >= threshold) {
      rgba[p + 3] = 0;
    } else {
      // Soft feather & slight colour defringe to prevent white halos
      const alphaFactor = Math.max(0, Math.min(1, (threshold - minC) / softBand));
      rgba[p + 3] = Math.round(rgba[p + 3] * alphaFactor);
    }

    const x = idx % width;
    const y = (idx - x) / width;
    const neighbors = [
      x > 0 ? idx - 1 : -1,
      x < width - 1 ? idx + 1 : -1,
      y > 0 ? idx - width : -1,
      y < height - 1 ? idx + width : -1,
    ];
    for (const n of neighbors) {
      if (n >= 0 && !visited[n] && isNearWhite(n)) {
        visited[n] = 1;
        queue.push(n);
      }
    }
  }
}

async function run() {
  const rawFiles = existsSync(RAW_DIR) ? readdirSync(RAW_DIR) : [];
  const mapping = {};

  for (const key of EXPECTED_KEYS) {
    const match = rawFiles.find((f) => {
      const lower = f.toLowerCase();
      return (
        lower === `${key}.png` ||
        lower === `${key}.webp` ||
        lower === `${key}.jpg` ||
        lower === `${key}.jpeg`
      );
    });

    if (!match) {
      const existingOut = path.join(OUT_DIR, `${key}.webp`);
      mapping[key] = existsSync(existingOut) ? `/ingredients/${key}.webp` : null;
      continue;
    }

    const inputPath = path.join(RAW_DIR, match);
    const outPath = path.join(OUT_DIR, `${key}.webp`);

    let pipeline = sharp(inputPath).rotate().ensureAlpha();

    if (cutoutWhite) {
      const { data, info } = await pipeline.raw().toBuffer({ resolveWithObject: true });
      removeWhiteBackground(data, info.width, info.height);
      pipeline = sharp(data, {
        raw: { width: info.width, height: info.height, channels: 4 },
      });
    }

    const result = await pipeline
      .trim({ threshold: 10 })
      .resize({ width: 640, height: 640, fit: 'inside', withoutEnlargement: true })
      .webp({ quality: 86, alphaQuality: 95, effort: 6 })
      .toFile(outPath);

    console.log(`Processed ${match} -> ${key}.webp (${result.width}x${result.height}, ${Math.round(result.size / 1024)} KB)`);
    mapping[key] = `/ingredients/${key}.webp`;
  }

  const lines = EXPECTED_KEYS.map(
    (k) => `  '${k}': ${mapping[k] ? `'${mapping[k]}'` : 'null'},`,
  ).join('\n');

  const tsContent = `export type IngredientAssetKey =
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
 * Generated/updated automatically by \`npm run prepare:ingredients\`.
 * Entries stay \`null\` until real licensed cutout photographs are placed in
 * \`apps/storefront/public/ingredients/\`.
 */
export const INGREDIENT_PHOTO_PATHS: Record<IngredientAssetKey, string | null> = {
${lines}
};
`;

  writeFileSync(MAP_FILE, tsContent, 'utf8');
  const activeCount = Object.values(mapping).filter(Boolean).length;
  console.log(`Updated ingredient-photos.ts (${activeCount}/${EXPECTED_KEYS.length} real photos configured).`);
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
