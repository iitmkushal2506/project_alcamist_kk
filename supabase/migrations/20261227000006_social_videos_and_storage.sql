-- Social videos (Instagram Reels, YouTube Shorts, and direct MP4/WebM/MOV uploads)
-- managed in Admin and displayed on the public storefront when active.
-- Safe and idempotent to re-run.

CREATE TABLE IF NOT EXISTS public.social_videos (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  source_type TEXT NOT NULL CHECK (source_type IN ('url', 'upload')),
  platform TEXT NOT NULL CHECK (platform IN ('instagram_reel', 'youtube_short', 'uploaded_video')),
  video_url TEXT,
  storage_path TEXT,
  caption TEXT NOT NULL DEFAULT '',
  creator_handle TEXT NOT NULL DEFAULT '',
  accent_bg TEXT NOT NULL DEFAULT '#00875A',
  accent_text TEXT NOT NULL DEFAULT '#FFFFFF' CHECK (accent_text IN ('#FFFFFF', '#0B0B0F')),
  sort_order INT NOT NULL DEFAULT 0,
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT social_videos_source_check CHECK (
    (source_type = 'url' AND video_url IS NOT NULL AND length(trim(video_url)) > 0)
    OR (source_type = 'upload' AND storage_path IS NOT NULL AND length(trim(storage_path)) > 0)
  )
);

CREATE INDEX IF NOT EXISTS social_videos_active_sort_idx
  ON public.social_videos (is_active, sort_order ASC, created_at DESC);

ALTER TABLE public.social_videos ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "public_read_active_social_videos" ON public.social_videos;
CREATE POLICY "public_read_active_social_videos"
  ON public.social_videos
  FOR SELECT
  TO anon, authenticated
  USING (is_active = true OR public.is_admin());

DROP POLICY IF EXISTS "admin_manage_social_videos" ON public.social_videos;
CREATE POLICY "admin_manage_social_videos"
  ON public.social_videos
  FOR ALL
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

GRANT ALL ON TABLE public.social_videos TO service_role;
GRANT SELECT ON TABLE public.social_videos TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.social_videos TO authenticated;

DROP TRIGGER IF EXISTS trg_social_videos_updated_at ON public.social_videos;
CREATE TRIGGER trg_social_videos_updated_at
  BEFORE UPDATE ON public.social_videos
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- Public storage bucket for admin-uploaded reels/videos (max 50 MB each)
DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM information_schema.schemata WHERE schema_name = 'storage'
  ) THEN
    INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
    VALUES (
      'social-videos',
      'social-videos',
      true,
      52428800,
      ARRAY['video/mp4', 'video/webm', 'video/quicktime']
    )
    ON CONFLICT (id) DO UPDATE SET
      public = EXCLUDED.public,
      file_size_limit = EXCLUDED.file_size_limit,
      allowed_mime_types = EXCLUDED.allowed_mime_types;

    DROP POLICY IF EXISTS "public_read_social_videos_bucket" ON storage.objects;
    CREATE POLICY "public_read_social_videos_bucket"
      ON storage.objects
      FOR SELECT
      TO anon, authenticated
      USING (bucket_id = 'social-videos');

    DROP POLICY IF EXISTS "admin_insert_social_videos_bucket" ON storage.objects;
    CREATE POLICY "admin_insert_social_videos_bucket"
      ON storage.objects
      FOR INSERT
      TO authenticated
      WITH CHECK (bucket_id = 'social-videos' AND public.is_admin());

    DROP POLICY IF EXISTS "admin_update_social_videos_bucket" ON storage.objects;
    CREATE POLICY "admin_update_social_videos_bucket"
      ON storage.objects
      FOR UPDATE
      TO authenticated
      USING (bucket_id = 'social-videos' AND public.is_admin())
      WITH CHECK (bucket_id = 'social-videos' AND public.is_admin());

    DROP POLICY IF EXISTS "admin_delete_social_videos_bucket" ON storage.objects;
    CREATE POLICY "admin_delete_social_videos_bucket"
      ON storage.objects
      FOR DELETE
      TO authenticated
      USING (bucket_id = 'social-videos' AND public.is_admin());
  END IF;
END $$;
