'use client';

import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { createClient } from '@supabase/supabase-js';
import { CheckCircle2, Upload, X } from 'lucide-react';
import { STORAGE_BUCKET_SOCIAL_VIDEOS } from '@alcamist/shared';
import {
  createSocialVideoUploadUrlAction,
  saveUploadedSocialVideoAction,
} from '@/app/actions';

const ACCENT_OPTIONS = [
  { value: '#00875A', label: 'Aloe Green' },
  { value: '#FF8A00', label: 'Turmeric Orange' },
  { value: '#1F5BFF', label: 'Crystal Blue' },
  { value: '#6B2BD9', label: 'Charcoal Violet' },
  { value: '#FF4D5A', label: 'Coral Red' },
  { value: '#00C2B8', label: 'Teal' },
];

const MAX_BYTES = 50 * 1024 * 1024;
const ALLOWED_TYPES = ['video/mp4', 'video/webm', 'video/quicktime'];

export function SocialVideoUploadForm() {
  const router = useRouter();
  const [file, setFile] = useState<File | null>(null);
  const [caption, setCaption] = useState('');
  const [creatorHandle, setCreatorHandle] = useState('');
  const [accentBg, setAccentBg] = useState('#00875A');
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [savedMsg, setSavedMsg] = useState<string | null>(null);
  const [uploading, startTransition] = useTransition();

  const handleOpenConfirm = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSavedMsg(null);
    if (!file) {
      setErrorMsg('Choose an MP4, WebM, or MOV video file first.');
      return;
    }
    if (!ALLOWED_TYPES.includes(file.type)) {
      setErrorMsg('Only MP4, WebM, or MOV video files are supported.');
      return;
    }
    if (file.size > MAX_BYTES) {
      setErrorMsg('Video file must be smaller than 50 MB.');
      return;
    }
    setConfirmOpen(true);
  };

  const handleUploadConfirm = () => {
    if (!file) return;
    setErrorMsg(null);
    startTransition(async () => {
      try {
        const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
        const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
        if (!supabaseUrl || !anonKey) {
          throw new Error('Supabase public environment variables are missing.');
        }

        // 1. Server verifies admin role & generates signed upload URL (bypasses Vercel 4.5 MB limit)
        const { storagePath, token } = await createSocialVideoUploadUrlAction({
          contentType: file.type,
          fileSizeBytes: file.size,
        });

        // 2. Upload video directly from browser to Supabase Storage
        const client = createClient(supabaseUrl, anonKey, {
          auth: { persistSession: false, autoRefreshToken: false },
        });
        const { error: uploadErr } = await client.storage
          .from(STORAGE_BUCKET_SOCIAL_VIDEOS)
          .uploadToSignedUrl(storagePath, token, file, {
            contentType: file.type,
          });

        if (uploadErr) {
          throw new Error(uploadErr.message || 'Video upload failed.');
        }

        // 3. Save DB row
        await saveUploadedSocialVideoAction({
          storagePath,
          caption,
          creatorHandle,
          accentBg,
        });

        setFile(null);
        setCaption('');
        setCreatorHandle('');
        setConfirmOpen(false);
        setSavedMsg('Video uploaded and published.');
        router.refresh();
      } catch (err) {
        setErrorMsg(err instanceof Error ? err.message : 'Could not upload video.');
        setConfirmOpen(false);
      }
    });
  };

  return (
    <>
      <form onSubmit={handleOpenConfirm} className="space-y-3">
        <div className="flex flex-wrap items-center gap-3">
          <label className="inline-flex min-h-[42px] cursor-pointer items-center gap-2 rounded-full border border-espresso bg-white px-4 text-xs font-semibold text-espresso transition-colors hover:bg-cream">
            <Upload className="h-3.5 w-3.5" />
            <span>{file ? 'Change Video' : 'Choose Video File'}</span>
            <input
              type="file"
              accept="video/mp4,video/webm,video/quicktime"
              className="sr-only"
              onChange={(e) => {
                setErrorMsg(null);
                setSavedMsg(null);
                setFile(e.target.files?.[0] ?? null);
              }}
            />
          </label>
          <span className="text-xs text-espresso/70">
            {file
              ? `${file.name} (${(file.size / (1024 * 1024)).toFixed(1)} MB)`
              : 'MP4, WebM, or MOV · up to 50 MB'}
          </span>
        </div>

        <div className="grid gap-3 sm:grid-cols-3">
          <input
            type="text"
            value={creatorHandle}
            onChange={(e) => setCreatorHandle(e.target.value)}
            maxLength={60}
            placeholder="Creator / label (e.g. @alumist)"
            className="min-h-[42px] rounded-xl border border-border-warm bg-white px-3 text-base sm:text-xs"
          />
          <input
            type="text"
            value={caption}
            onChange={(e) => setCaption(e.target.value)}
            maxLength={180}
            placeholder="Short caption"
            className="min-h-[42px] rounded-xl border border-border-warm bg-white px-3 text-base sm:text-xs"
          />
          <select
            value={accentBg}
            onChange={(e) => setAccentBg(e.target.value)}
            aria-label="Card colour"
            className="min-h-[42px] rounded-xl border border-border-warm bg-white px-3 text-base sm:text-xs"
          >
            {ACCENT_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
        </div>

        {errorMsg && (
          <p role="alert" className="rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs font-medium text-red-800">
            {errorMsg}
          </p>
        )}
        {savedMsg && (
          <p role="status" className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-medium text-emerald-900">
            <CheckCircle2 className="h-3.5 w-3.5" />
            {savedMsg}
          </p>
        )}

        <button
          type="submit"
          disabled={uploading}
          className="inline-flex min-h-[42px] items-center rounded-full bg-espresso px-5 text-xs font-semibold text-cream hover:bg-terracotta disabled:opacity-60"
        >
          {uploading ? 'Uploading...' : 'Upload & Add Video'}
        </button>
      </form>

      {confirmOpen && file && (
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="upload-reel-title"
        >
          <div
            className="fixed inset-0 bg-black/55 backdrop-blur-[2px]"
            onClick={() => {
              if (!uploading) setConfirmOpen(false);
            }}
          />
          <div className="relative z-10 w-full max-w-md rounded-2xl border border-border-warm bg-white p-5 text-espresso shadow-2xl sm:p-6">
            <div className="flex items-start justify-between gap-3">
              <h2 id="upload-reel-title" className="text-lg font-semibold">
                Upload Reel / Video?
              </h2>
              <button
                type="button"
                disabled={uploading}
                onClick={() => setConfirmOpen(false)}
                aria-label="Close dialog"
                className="inline-flex h-8 w-8 items-center justify-center rounded-full text-espresso/60 hover:bg-cream"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <p className="mt-2 text-xs text-espresso/75">
              This uploads the video directly to Supabase Storage and displays it in the storefront Reels carousel.
            </p>
            <ul className="mt-4 space-y-1.5 rounded-xl border border-border-warm bg-cream/60 p-3.5 text-xs">
              <li>
                <strong>File:</strong> {file.name} ({(file.size / (1024 * 1024)).toFixed(1)} MB)
              </li>
              {creatorHandle && (
                <li>
                  <strong>Creator:</strong> {creatorHandle}
                </li>
              )}
              {caption && (
                <li>
                  <strong>Caption:</strong> {caption}
                </li>
              )}
            </ul>
            <div className="mt-5 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
              <button
                type="button"
                disabled={uploading}
                onClick={() => setConfirmOpen(false)}
                className="min-h-[42px] rounded-full border border-border-warm bg-white px-5 text-xs font-semibold text-espresso"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={uploading}
                onClick={handleUploadConfirm}
                className="min-h-[42px] rounded-full bg-espresso px-5 text-xs font-semibold text-white hover:bg-terracotta disabled:opacity-60"
              >
                {uploading ? 'Uploading...' : 'Confirm & Upload'}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
