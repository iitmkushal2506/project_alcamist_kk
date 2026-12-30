import { cache } from 'react';
import { unstable_cache } from 'next/cache';
import {
  DEFAULT_CONTACT_EMAIL,
  STORAGE_BUCKET_SOCIAL_VIDEOS,
  type ArticleRow,
  type ComboOfferRow,
  type FestivalOfferRow,
  type ProductImageRow,
  type ProductRow,
  type ProductVariantRow,
  type ProductWithVariants,
  type PromotionRow,
  type ReviewRow,
  type SocialVideoRow,
  type StoreSettingsRow,
} from '@alcamist/shared';
import type { SocialVideoItem } from './social-videos';
import {
  DEFAULT_ARTICLES,
  DEFAULT_COMBO_OFFERS,
  DEFAULT_FESTIVAL_OFFER,
  DEFAULT_PRODUCTS,
  DEFAULT_PROMOTIONS,
  DEFAULT_REVIEWS,
  DEFAULT_STORE_SETTINGS,
} from './store-data';
import { createPublicSupabaseClient, hasPublicSupabaseEnv } from './supabase/server';

export function getPublicProductImageUrl(storagePath: string | null | undefined): string | null {
  if (!storagePath) return null;
  if (storagePath.startsWith('http://') || storagePath.startsWith('https://')) return storagePath;
  const baseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  if (!baseUrl) return null;
  return `${baseUrl}/storage/v1/object/public/product-images/${storagePath.replace(/^\/+/, '')}`;
}

export function getPublicSocialVideoUrl(storagePath: string | null | undefined): string | null {
  if (!storagePath) return null;
  if (storagePath.startsWith('http://') || storagePath.startsWith('https://')) return storagePath;
  const baseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  if (!baseUrl) return null;
  return `${baseUrl}/storage/v1/object/public/${STORAGE_BUCKET_SOCIAL_VIDEOS}/${storagePath.replace(/^\/+/, '')}`;
}

function getFallbackContactEmail(): string {
  return process.env.NEXT_PUBLIC_CONTACT_EMAIL?.trim() || DEFAULT_CONTACT_EMAIL;
}

const fetchStoreSettingsCached = unstable_cache(
  async (): Promise<StoreSettingsRow> => {
    const fallback: StoreSettingsRow = {
      ...DEFAULT_STORE_SETTINGS,
      support_email: getFallbackContactEmail(),
    };
    if (!hasPublicSupabaseEnv()) return fallback;
    try {
      const supabase = createPublicSupabaseClient();
      const { data, error } = await supabase
        .from('store_settings')
        .select(
          'id, brand_name, currency, free_shipping_threshold_paise, flat_shipping_fee_paise, tax_enabled, tax_label, tax_rate_bps, tax_inclusive, seller_legal_name, seller_address, country_of_origin_default, support_phone, support_email, grievance_officer_name, grievance_officer_contact, updated_at',
        )
        .eq('id', 1)
        .maybeSingle();
      if (error || !data) return fallback;
      const row = data as Partial<StoreSettingsRow>;
      return {
        ...fallback,
        ...row,
        support_email: row.support_email?.trim() || getFallbackContactEmail(),
      };
    } catch {
      return fallback;
    }
  },
  ['store-settings-v1'],
  { revalidate: 300 },
);

/**
 * Deduplicated per-request (React `cache`) and cached across requests (300s)
 * so dynamic page chrome (`/checkout`, `/track-order`, `/order-success`)
 * never pays a live DB round trip just for header/footer display settings.
 * Checkout API routes always query live DB settings directly.
 */
export const getStoreSettings = cache(async (): Promise<StoreSettingsRow> => fetchStoreSettingsCached());

const fetchAnnouncementsCached = unstable_cache(
  async (): Promise<PromotionRow[]> => {
    if (!hasPublicSupabaseEnv()) {
      return DEFAULT_PROMOTIONS.filter((p) => p.is_active && p.show_in_announcement_bar);
    }
    try {
      const supabase = createPublicSupabaseClient();
      const { data, error } = await supabase
        .from('promotions')
        .select('id, title, announcement_text, show_in_announcement_bar, is_active')
        .eq('is_active', true)
        .eq('show_in_announcement_bar', true)
        .order('created_at', { ascending: false })
        .limit(5);
      if (error || !data) return [];
      return data as PromotionRow[];
    } catch {
      return [];
    }
  },
  ['announcement-promotions-v1'],
  { revalidate: 300 },
);

export const getAnnouncementPromotions = cache(
  async (): Promise<PromotionRow[]> => fetchAnnouncementsCached(),
);

export const getActiveProducts = cache(async (): Promise<ProductWithVariants[]> => {
  if (!hasPublicSupabaseEnv()) return DEFAULT_PRODUCTS;
  try {
    const supabase = createPublicSupabaseClient();
    const [{ data: products, error: pErr }, { data: variants, error: vErr }, { data: images }] =
      await Promise.all([
        supabase
          .from('products')
          .select(
            'id, slug, name, subtitle, category, description, ingredients, benefit_pills, usage_notes, country_of_origin, is_bestseller, is_active, sort_order, seo_title, seo_description, created_at, updated_at',
          )
          .eq('is_active', true)
          .order('sort_order', { ascending: true }),
        supabase
          .from('product_variants')
          .select(
            'id, product_id, sku, title, variant_group, pack_quantity, net_weight_g, mrp_paise, price_paise, stock_qty, low_stock_threshold, is_default, is_active, image_path, sort_order, created_at, updated_at',
          )
          .eq('is_active', true)
          .order('sort_order', { ascending: true }),
        supabase
          .from('product_images')
          .select('id, product_id, variant_id, storage_path, alt_text, is_primary, sort_order, created_at')
          .order('sort_order', { ascending: true }),
      ]);

    if (pErr || vErr || !products) return DEFAULT_PRODUCTS;

    const variantRows = (variants ?? []) as ProductVariantRow[];
    const imageRows = (images ?? []) as ProductImageRow[];

    return (products as ProductRow[]).map((product) => ({
      ...product,
      variants: variantRows.filter((v) => v.product_id === product.id),
      images: imageRows.filter((img) => img.product_id === product.id),
    }));
  } catch {
    return DEFAULT_PRODUCTS;
  }
});

export const getProductBySlug = cache(async (slug: string): Promise<ProductWithVariants | null> => {
  const products = await getActiveProducts();
  return products.find((p) => p.slug === slug) ?? null;
});

/**
 * Only returns real approved reviews (`is_placeholder = false`).
 * When no real approved reviews exist, returns `[]` so the UI hides the section cleanly.
 */
export const getApprovedReviews = cache(async (productId?: string): Promise<ReviewRow[]> => {
  if (!hasPublicSupabaseEnv()) {
    return productId
      ? DEFAULT_REVIEWS.filter((r) => r.product_id === productId)
      : DEFAULT_REVIEWS;
  }
  try {
    const supabase = createPublicSupabaseClient();
    let query = supabase
      .from('reviews')
      .select(
        'id, product_id, author_name, author_city, rating, title, body, is_verified_purchase, is_placeholder, status, media_path, created_at, updated_at',
      )
      .eq('status', 'approved')
      .eq('is_placeholder', false)
      .order('created_at', { ascending: false })
      .limit(12);
    if (productId) {
      query = query.eq('product_id', productId);
    }
    const { data, error } = await query;
    if (error || !data) return [];
    return data as ReviewRow[];
  } catch {
    return [];
  }
});

export const getPublishedArticles = cache(async (): Promise<ArticleRow[]> => {
  if (!hasPublicSupabaseEnv()) return DEFAULT_ARTICLES;
  try {
    const supabase = createPublicSupabaseClient();
    const { data, error } = await supabase
      .from('articles')
      .select(
        'id, slug, title, excerpt, category, cover_image_path, reading_time_min, is_placeholder, has_unverified_claims, is_published, published_at, seo_title, seo_description, created_at, updated_at',
      )
      .eq('is_published', true)
      .eq('is_placeholder', false)
      .order('published_at', { ascending: false })
      .limit(20);
    if (error || !data || data.length === 0) return DEFAULT_ARTICLES;
    return data.map((row) => ({ ...row, content_markdown: '' })) as ArticleRow[];
  } catch {
    return DEFAULT_ARTICLES;
  }
});

export const getArticleBySlug = cache(async (slug: string): Promise<ArticleRow | null> => {
  if (!hasPublicSupabaseEnv()) {
    return DEFAULT_ARTICLES.find((a) => a.slug === slug) ?? null;
  }
  try {
    const supabase = createPublicSupabaseClient();
    const { data, error } = await supabase
      .from('articles')
      .select(
        'id, slug, title, excerpt, content_markdown, category, cover_image_path, reading_time_min, is_placeholder, has_unverified_claims, is_published, published_at, seo_title, seo_description, created_at, updated_at',
      )
      .eq('slug', slug)
      .eq('is_published', true)
      .eq('is_placeholder', false)
      .maybeSingle();
    if (error || !data) {
      return DEFAULT_ARTICLES.find((a) => a.slug === slug) ?? null;
    }
    return data as ArticleRow;
  } catch {
    return DEFAULT_ARTICLES.find((a) => a.slug === slug) ?? null;
  }
});

/**
 * Loads active Instagram Reels, YouTube Shorts, and direct video uploads
 * managed inside Admin (`public.social_videos`). Gracefully returns `[]` if
 * the table has not been migrated yet or has no active videos.
 */
export const getActiveSocialVideos = cache(async (): Promise<SocialVideoItem[]> => {
  if (!hasPublicSupabaseEnv()) return [];
  try {
    const supabase = createPublicSupabaseClient();
    const { data, error } = await supabase
      .from('social_videos')
      .select(
        'id, source_type, platform, video_url, storage_path, caption, creator_handle, accent_bg, accent_text, sort_order',
      )
      .eq('is_active', true)
      .order('sort_order', { ascending: true })
      .order('created_at', { ascending: false })
      .limit(20);

    if (error || !data) return [];
    const rows = data as SocialVideoRow[];
    return rows
      .map((row): SocialVideoItem | null => {
        if (row.source_type === 'upload') {
          const src = getPublicSocialVideoUrl(row.storage_path);
          if (!src) return null;
          return {
            id: row.id,
            sourceType: 'upload',
            platform: 'uploaded_video',
            url: '',
            videoSrc: src,
            caption: row.caption,
            creatorHandle: row.creator_handle,
            accentBg: row.accent_bg || '#00875A',
            accentText: row.accent_text === '#0B0B0F' ? '#0B0B0F' : '#FFFFFF',
          };
        }
        if (!row.video_url) return null;
        return {
          id: row.id,
          sourceType: 'url',
          platform: row.platform,
          url: row.video_url,
          videoSrc: null,
          caption: row.caption,
          creatorHandle: row.creator_handle,
          accentBg: row.accent_bg || '#00875A',
          accentText: row.accent_text === '#0B0B0F' ? '#0B0B0F' : '#FFFFFF',
        };
      })
      .filter((v): v is SocialVideoItem => v !== null);
  } catch {
    return [];
  }
});

export interface ActiveFestivalOfferBundle {
  offer: FestivalOfferRow;
  combos: ComboOfferRow[];
}

const fetchActiveFestivalOfferCached = unstable_cache(
  async (): Promise<ActiveFestivalOfferBundle | null> => {
    const fallback: ActiveFestivalOfferBundle = {
      offer: DEFAULT_FESTIVAL_OFFER,
      combos: DEFAULT_COMBO_OFFERS,
    };
    if (!hasPublicSupabaseEnv()) return fallback;
    try {
      const supabase = createPublicSupabaseClient();
      const [{ data: offerRow, error: offerErr }, { data: comboRows, error: comboErr }] =
        await Promise.all([
          supabase
            .from('festival_offers')
            .select(
              'id, festival_name, headline, subheadline, badge_text, theme_key, is_active, show_popup, show_header_link, ends_at, updated_at',
            )
            .eq('id', 1)
            .maybeSingle(),
          supabase
            .from('combo_offers')
            .select(
              'id, slug, title, subtitle, badge_text, combo_price_paise, slots, sort_order, is_active, created_at, updated_at',
            )
            .eq('is_active', true)
            .order('sort_order', { ascending: true }),
        ]);

      // If migration has not been applied yet on Supabase, gracefully show default New Year combos
      if (offerErr || comboErr) return fallback;
      if (!offerRow || !offerRow.is_active) return null;

      const offer = offerRow as FestivalOfferRow;
      if (offer.ends_at && new Date(offer.ends_at).getTime() <= Date.now()) {
        return null;
      }
      const combos = (comboRows ?? []) as ComboOfferRow[];
      if (combos.length === 0) return null;
      return { offer, combos };
    } catch {
      return fallback;
    }
  },
  ['festival-offers-v1'],
  { revalidate: 15 },
);

export const getActiveFestivalOffer = cache(
  async (): Promise<ActiveFestivalOfferBundle | null> => fetchActiveFestivalOfferCached(),
);
