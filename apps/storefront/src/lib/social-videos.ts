export type SocialVideoPlatform = 'instagram_reel' | 'youtube_short' | 'uploaded_video';

export interface SocialVideoItem {
  id: string;
  sourceType?: 'url' | 'upload';
  platform: SocialVideoPlatform;
  url: string;
  videoSrc?: string | null;
  caption: string;
  creatorHandle: string;
  accentBg: string;
  accentText: '#FFFFFF' | '#0B0B0F';
}

export interface ParsedSocialVideo {
  platform: 'instagram_reel' | 'youtube_short';
  embedUrl: string;
  thumbnailUrl: string | null;
  externalUrl: string;
}

/**
 * Safely parses Instagram Reel or YouTube Shorts URLs into privacy-friendly
 * embed URLs. Returns null for empty or unsupported URLs.
 */
export function parseSocialVideoUrl(rawUrl: string): ParsedSocialVideo | null {
  const trimmed = rawUrl.trim();
  if (!trimmed) return null;

  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    return null;
  }

  const host = parsed.hostname.replace(/^www\./, '').toLowerCase();

  // YouTube Shorts / watch / youtu.be
  if (host === 'youtube.com' || host === 'm.youtube.com' || host === 'youtu.be') {
    let videoId = '';
    if (host === 'youtu.be') {
      videoId = parsed.pathname.split('/').filter(Boolean)[0] ?? '';
    } else if (parsed.pathname.startsWith('/shorts/')) {
      videoId = parsed.pathname.split('/')[2] ?? '';
    } else if (parsed.pathname === '/watch') {
      videoId = parsed.searchParams.get('v') ?? '';
    }

    if (/^[a-zA-Z0-9_-]{11}$/.test(videoId)) {
      return {
        platform: 'youtube_short',
        embedUrl: `https://www.youtube-nocookie.com/embed/${videoId}?autoplay=1&rel=0&playsinline=1`,
        thumbnailUrl: `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`,
        externalUrl: `https://www.youtube.com/shorts/${videoId}`,
      };
    }
    return null;
  }

  // Instagram Reels
  if (host === 'instagram.com' || host === 'm.instagram.com') {
    const match = parsed.pathname.match(/^\/(?:reel|reels)\/([a-zA-Z0-9_-]+)/);
    const code = match?.[1];
    if (code) {
      return {
        platform: 'instagram_reel',
        embedUrl: `https://www.instagram.com/reel/${code}/embed/`,
        thumbnailUrl: null,
        externalUrl: `https://www.instagram.com/reel/${code}/`,
      };
    }
    return null;
  }

  return null;
}

/**
 * Fallback static list (empty — reels and uploaded videos are now managed in Admin
 * via the `social_videos` table and `social-videos` Supabase Storage bucket).
 */
export const SOCIAL_REVIEW_VIDEOS: SocialVideoItem[] = [];
