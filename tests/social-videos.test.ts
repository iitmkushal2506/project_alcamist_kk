import { describe, expect, it } from 'vitest';
import { parseSocialVideoUrl } from '../apps/storefront/src/lib/social-videos';

describe('parseSocialVideoUrl (Reels & YouTube Shorts)', () => {
  it('parses YouTube Shorts URLs into privacy-friendly nocookie embed + thumbnail', () => {
    const res = parseSocialVideoUrl('https://www.youtube.com/shorts/dQw4w9WgXcQ');
    expect(res).toEqual({
      platform: 'youtube_short',
      embedUrl: 'https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ?autoplay=1&rel=0&playsinline=1',
      thumbnailUrl: 'https://i.ytimg.com/vi/dQw4w9WgXcQ/hqdefault.jpg',
      externalUrl: 'https://www.youtube.com/shorts/dQw4w9WgXcQ',
    });
  });

  it('parses youtu.be short links', () => {
    const res = parseSocialVideoUrl('https://youtu.be/dQw4w9WgXcQ?si=abc');
    expect(res?.platform).toBe('youtube_short');
    expect(res?.embedUrl).toContain('youtube-nocookie.com/embed/dQw4w9WgXcQ');
  });

  it('parses Instagram Reel URLs safely', () => {
    const res = parseSocialVideoUrl('https://www.instagram.com/reel/C8xAbCd1234/?igsh=xyz');
    expect(res).toEqual({
      platform: 'instagram_reel',
      embedUrl: 'https://www.instagram.com/reel/C8xAbCd1234/embed/',
      thumbnailUrl: null,
      externalUrl: 'https://www.instagram.com/reel/C8xAbCd1234/',
    });
  });

  it('returns null for empty, invalid, or non-video URLs', () => {
    expect(parseSocialVideoUrl('')).toBeNull();
    expect(parseSocialVideoUrl('not a url')).toBeNull();
    expect(parseSocialVideoUrl('https://evil.example.com/reel/123')).toBeNull();
  });
});
