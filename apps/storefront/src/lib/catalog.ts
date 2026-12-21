import type {
  ArticleRow,
  ProductImageRow,
  ProductRow,
  ProductVariantRow,
  ProductWithVariants,
  PromotionRow,
  ReviewRow,
  StoreSettingsRow,
} from '@alcamist/shared';
import {
  PLACEHOLDER_ARTICLES,
  PLACEHOLDER_PRODUCTS,
  PLACEHOLDER_PROMOTIONS,
  PLACEHOLDER_REVIEWS,
  PLACEHOLDER_STORE_SETTINGS,
} from './placeholder-data';
import { createPublicSupabaseClient, hasPublicSupabaseEnv } from './supabase/server';

export function getPublicProductImageUrl(storagePath: string | null | undefined): string | null {
  if (!storagePath) return null;
  if (storagePath.startsWith('http://') || storagePath.startsWith('https://')) return storagePath;
  const baseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  if (!baseUrl) return null;
  return `${baseUrl}/storage/v1/object/public/product-images/${storagePath.replace(/^\/+/, '')}`;
}

export async function getStoreSettings(): Promise<StoreSettingsRow> {
  if (!hasPublicSupabaseEnv()) return PLACEHOLDER_STORE_SETTINGS;
  try {
    const supabase = createPublicSupabaseClient();
    const { data, error } = await supabase
      .from('store_settings')
      .select('*')
      .eq('id', 1)
      .maybeSingle();
    if (error || !data) return PLACEHOLDER_STORE_SETTINGS;
    return data as StoreSettingsRow;
  } catch {
    return PLACEHOLDER_STORE_SETTINGS;
  }
}

export async function getAnnouncementPromotions(): Promise<PromotionRow[]> {
  if (!hasPublicSupabaseEnv()) {
    return PLACEHOLDER_PROMOTIONS.filter((p) => p.is_active && p.show_in_announcement_bar);
  }
  try {
    const supabase = createPublicSupabaseClient();
    const { data, error } = await supabase
      .from('promotions')
      .select('*')
      .eq('is_active', true)
      .eq('show_in_announcement_bar', true)
      .order('created_at', { ascending: false });
    if (error || !data) return [];
    return data as PromotionRow[];
  } catch {
    return [];
  }
}

export async function getActiveProducts(): Promise<ProductWithVariants[]> {
  if (!hasPublicSupabaseEnv()) return PLACEHOLDER_PRODUCTS;
  try {
    const supabase = createPublicSupabaseClient();
    const [{ data: products, error: pErr }, { data: variants, error: vErr }, { data: images }] =
      await Promise.all([
        supabase.from('products').select('*').eq('is_active', true).order('sort_order', { ascending: true }),
        supabase.from('product_variants').select('*').eq('is_active', true).order('sort_order', { ascending: true }),
        supabase.from('product_images').select('*').order('sort_order', { ascending: true }),
      ]);

    if (pErr || vErr || !products) return PLACEHOLDER_PRODUCTS;

    const variantRows = (variants ?? []) as ProductVariantRow[];
    const imageRows = (images ?? []) as ProductImageRow[];

    return (products as ProductRow[]).map((product) => ({
      ...product,
      variants: variantRows.filter((v) => v.product_id === product.id),
      images: imageRows.filter((img) => img.product_id === product.id),
    }));
  } catch {
    return PLACEHOLDER_PRODUCTS;
  }
}

export async function getProductBySlug(slug: string): Promise<ProductWithVariants | null> {
  const products = await getActiveProducts();
  return products.find((p) => p.slug === slug) ?? null;
}

export async function getApprovedReviews(productId?: string): Promise<ReviewRow[]> {
  if (!hasPublicSupabaseEnv()) {
    return productId
      ? PLACEHOLDER_REVIEWS.filter((r) => r.product_id === productId)
      : PLACEHOLDER_REVIEWS;
  }
  try {
    const supabase = createPublicSupabaseClient();
    let query = supabase
      .from('reviews')
      .select('*')
      .eq('status', 'approved')
      .order('created_at', { ascending: false });
    if (productId) {
      query = query.eq('product_id', productId);
    }
    const { data, error } = await query;
    if (error || !data) return [];
    return data as ReviewRow[];
  } catch {
    return [];
  }
}

export async function getPublishedArticles(): Promise<ArticleRow[]> {
  if (!hasPublicSupabaseEnv()) return PLACEHOLDER_ARTICLES;
  try {
    const supabase = createPublicSupabaseClient();
    const { data, error } = await supabase
      .from('articles')
      .select('*')
      .eq('is_published', true)
      .order('published_at', { ascending: false });
    if (error || !data) return PLACEHOLDER_ARTICLES;
    return data as ArticleRow[];
  } catch {
    return PLACEHOLDER_ARTICLES;
  }
}

export async function getArticleBySlug(slug: string): Promise<ArticleRow | null> {
  const articles = await getPublishedArticles();
  return articles.find((a) => a.slug === slug) ?? null;
}
