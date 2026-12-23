export type SocialVideoPlatform = 'instagram_reel' | 'youtube_short';

export interface SocialVideoItem {
  id: string;
  platform: SocialVideoPlatform;
  /** Paste a real Instagram Reel or YouTube Shorts URL; leave empty for placeholder slots. */
  url: string;
  caption: string;
  creatorHandle: string;
  accentBg: string;
  accentText: '#FFFFFF' | '#0B0B0F';
  isPlaceholder: boolean;
}

export interface ParsedSocialVideo {
  platform: SocialVideoPlatform;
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
 * Placeholder Reels & YouTube Shorts slots for the Reviews section.
 * Replace each `url` with a real published link (and flip `isPlaceholder: false`)
 * once your creator videos are live — no fabricated reviews or creators!
 */
export const SOCIAL_REVIEW_VIDEOS: SocialVideoItem[] = [
  {
    id: 'reel-slot-1',
    platform: 'instagram_reel',
    url: '',
    caption: '[PLACEHOLDER] First-impression Reel slot — Aloe Vera Roll-On.',
    creatorHandle: '@placeholder_creator_1',
    accentBg: '#00875A',
    accentText: '#FFFFFF',
    isPlaceholder: true,
  },
  {
    id: 'short-slot-1',
    platform: 'youtube_short',
    url: '',
    caption: '[PLACEHOLDER] YouTube Short slot — Turmeric Stick routine.',
    creatorHandle: '@placeholder_creator_2',
    accentBg: '#FF8A00',
    accentText: '#0B0B0F',
    isPlaceholder: true,
  },
  {
    id: 'reel-slot-2',
    platform: 'instagram_reel',
    url: '',
    caption: '[PLACEHOLDER] Instagram Reel slot — Natural & Charcoal unboxing.',
    creatorHandle: '@placeholder_creator_3',
    accentBg: '#1F5BFF',
    accentText: '#FFFFFF',
    isPlaceholder: true,
  },
  {
    id: 'short-slot-2',
    platform: 'youtube_short',
    url: '',
    caption: '[PLACEHOLDER] YouTube Short slot — Body Deo Bar Pack of 3.',
    creatorHandle: '@placeholder_creator_4',
    accentBg: '#6B2BD9',
    accentText: '#FFFFFF',
    isPlaceholder: true,
  },
];
