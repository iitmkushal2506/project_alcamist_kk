import {
  STORAGE_BUCKET_SOCIAL_VIDEOS,
  type ProductRow,
  type ReviewRow,
  type SocialVideoRow,
} from '@alcamist/shared';
import {
  addSocialVideoUrlAction,
  createAdminReviewAction,
  deleteSocialVideoAction,
  moderateReviewAction,
  toggleSocialVideoActiveAction,
} from '@/app/actions';
import { AdminShell } from '@/components/AdminShell';
import { ConfirmActionForm } from '@/components/ConfirmActionForm';
import { SocialVideoUploadForm } from '@/components/SocialVideoUploadForm';
import { createAdminServiceClient, requireAdminPage } from '@/lib/auth';

export const dynamic = 'force-dynamic';

const ACCENT_OPTIONS = [
  { value: '#00875A', label: 'Aloe Green' },
  { value: '#FF8A00', label: 'Turmeric Orange' },
  { value: '#1F5BFF', label: 'Crystal Blue' },
  { value: '#6B2BD9', label: 'Charcoal Violet' },
  { value: '#FF4D5A', label: 'Coral Red' },
  { value: '#00C2B8', label: 'Teal' },
];

function getPublicVideoUrl(storagePath: string | null): string | null {
  if (!storagePath) return null;
  const baseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  if (!baseUrl) return null;
  return `${baseUrl}/storage/v1/object/public/${STORAGE_BUCKET_SOCIAL_VIDEOS}/${storagePath.replace(/^\/+/, '')}`;
}

export default async function AdminReelsAndReviewsPage() {
  const admin = await requireAdminPage();
  const supabase = createAdminServiceClient();

  const [
    { data: reviews },
    { data: products },
    { data: videos, error: videosErr },
  ] = await Promise.all([
    supabase
      .from('reviews')
      .select('id, product_id, author_name, author_city, rating, title, body, is_verified_purchase, is_placeholder, status, created_at')
      .order('created_at', { ascending: false }),
    supabase
      .from('products')
      .select('id, name, is_active')
      .order('sort_order', { ascending: true }),
    supabase
      .from('social_videos')
      .select('id, source_type, platform, video_url, storage_path, caption, creator_handle, accent_bg, accent_text, sort_order, is_active, created_at')
      .order('sort_order', { ascending: true })
      .order('created_at', { ascending: false }),
  ]);

  const reviewRows = (reviews ?? []) as ReviewRow[];
  const productRows = (products ?? []) as Array<Pick<ProductRow, 'id' | 'name' | 'is_active'>>;
  const productNameById = new Map(productRows.map((p) => [p.id, p.name]));
  const videoRows = (videos ?? []) as SocialVideoRow[];
  const videosTableMissing = Boolean(videosErr);

  return (
    <AdminShell adminEmail={admin.email}>
      <h1 className="text-2xl font-semibold text-espresso">Reels &amp; Reviews</h1>
      <p className="mt-1 text-sm text-espresso/70">
        Manage homepage Reels/Shorts (YouTube/Instagram links or direct video uploads) and customer reviews.
        The storefront automatically hides empty sections until real content is active.
      </p>

      {/* ===================== REELS & VIDEOS ===================== */}
      <section className="mt-8 space-y-5">
        <div>
          <h2 className="text-lg font-semibold text-espresso">1. Reels &amp; Videos</h2>
          <p className="mt-0.5 text-xs text-espresso/65">
            Paste an Instagram Reel or YouTube Shorts link, or upload an MP4/WebM/MOV file (up to 50 MB).
          </p>
        </div>

        {videosTableMissing && (
          <div className="rounded-2xl border border-amber-300 bg-amber-50 px-4 py-3 text-xs text-amber-950">
            <strong>Setup required:</strong> Run{' '}
            <code className="font-mono">supabase/migrations/20261227000006_social_videos_and_storage.sql</code>{' '}
            in your Supabase SQL Editor to enable Reels &amp; video uploads.
          </div>
        )}

        <div className="grid gap-5 lg:grid-cols-2">
          {/* Option A: Paste YT/IG link */}
          <div className="rounded-2xl border border-border-warm bg-surface p-5">
            <h3 className="text-sm font-semibold text-espresso">Add YouTube Short / Instagram Reel Link</h3>
            <p className="mt-1 text-xs text-espresso/65">
              Zero heavy video files stored — loads as a lightweight click-to-play embed.
            </p>
            <ConfirmActionForm
              action={addSocialVideoUrlAction}
              confirmTitle="Add Reel / Short Link?"
              confirmDescription="This adds the video link directly to the storefront Reels carousel."
              confirmButtonLabel="Confirm & Add Link"
              className="mt-4 space-y-3"
            >
              <input
                type="url"
                name="videoUrl"
                required
                placeholder="https://www.instagram.com/reel/... or https://www.youtube.com/shorts/..."
                className="min-h-[42px] w-full rounded-xl border border-border-warm bg-white px-3 text-base sm:text-xs"
              />
              <div className="grid gap-3 sm:grid-cols-3">
                <input
                  type="text"
                  name="creatorHandle"
                  maxLength={60}
                  placeholder="@handle or label"
                  className="min-h-[42px] rounded-xl border border-border-warm bg-white px-3 text-base sm:text-xs"
                />
                <input
                  type="text"
                  name="caption"
                  maxLength={180}
                  placeholder="Short caption"
                  className="min-h-[42px] rounded-xl border border-border-warm bg-white px-3 text-base sm:text-xs"
                />
                <select
                  name="accentBg"
                  defaultValue="#00875A"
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
              <button
                type="submit"
                className="inline-flex min-h-[42px] items-center rounded-full bg-espresso px-5 text-xs font-semibold text-cream hover:bg-terracotta"
              >
                Add Link
              </button>
            </ConfirmActionForm>
          </div>

          {/* Option B: Upload video file directly to Supabase Storage */}
          <div className="rounded-2xl border border-border-warm bg-surface p-5">
            <h3 className="text-sm font-semibold text-espresso">Upload Reel / Video File</h3>
            <p className="mt-1 text-xs text-espresso/65">
              Uploads straight to Supabase Storage (<code className="font-mono">social-videos</code> bucket) to support large clips.
            </p>
            <div className="mt-4">
              <SocialVideoUploadForm />
            </div>
          </div>
        </div>

        {/* Existing videos */}
        {videoRows.length === 0 ? (
          <div className="rounded-2xl border border-border-warm bg-surface p-6 text-sm text-espresso/70">
            No reels or videos added yet. The storefront hides the Reels carousel until at least one active video exists.
          </div>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {videoRows.map((video) => {
              const publicVideoUrl = video.source_type === 'upload' ? getPublicVideoUrl(video.storage_path) : null;
              const badgeLabel =
                video.platform === 'instagram_reel'
                  ? 'IG Reel'
                  : video.platform === 'youtube_short'
                    ? 'YT Short'
                    : 'Uploaded Video';

              return (
                <article
                  key={video.id}
                  className="flex flex-col justify-between gap-3 rounded-2xl border border-border-warm bg-surface p-4"
                >
                  <div>
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span
                        className="rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase"
                        style={{ backgroundColor: video.accent_bg, color: video.accent_text }}
                      >
                        {badgeLabel}
                      </span>
                      <span
                        className={`rounded-full px-2 py-0.5 text-[10px] font-bold uppercase ${
                          video.is_active
                            ? 'bg-emerald-100 text-emerald-900'
                            : 'bg-cream text-espresso/60'
                        }`}
                      >
                        {video.is_active ? 'Visible' : 'Hidden'}
                      </span>
                    </div>

                    {publicVideoUrl ? (
                      <video
                        src={publicVideoUrl}
                        controls
                        muted
                        preload="metadata"
                        className="mt-3 aspect-[9/16] max-h-56 w-full rounded-xl bg-black object-cover"
                      />
                    ) : (
                      <a
                        href={video.video_url ?? '#'}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="mt-3 block truncate rounded-xl border border-border-warm bg-cream/60 px-3 py-2 text-xs font-mono text-espresso underline-offset-2 hover:underline"
                      >
                        {video.video_url}
                      </a>
                    )}

                    {video.creator_handle && (
                      <p className="mt-2.5 text-xs font-semibold text-espresso">
                        {video.creator_handle}
                      </p>
                    )}
                    {video.caption && (
                      <p className="mt-0.5 text-xs text-espresso/75">{video.caption}</p>
                    )}
                  </div>

                  <div className="flex flex-wrap gap-2 border-t border-border-warm pt-3">
                    <ConfirmActionForm
                      action={toggleSocialVideoActiveAction}
                      confirmTitle={video.is_active ? 'Hide Video?' : 'Show Video on Storefront?'}
                      confirmDescription="Changes take effect after the storefront cache refreshes (up to 5 min)."
                      confirmButtonLabel={video.is_active ? 'Confirm Hide' : 'Confirm Show'}
                    >
                      <input type="hidden" name="videoId" value={video.id} />
                      <input type="hidden" name="nextActive" value={String(!video.is_active)} />
                      <button
                        type="submit"
                        className="min-h-[38px] rounded-full border border-border-warm bg-cream px-3.5 text-xs font-semibold text-espresso hover:border-espresso"
                      >
                        {video.is_active ? 'Hide' : 'Show'}
                      </button>
                    </ConfirmActionForm>

                    <ConfirmActionForm
                      action={deleteSocialVideoAction}
                      confirmTitle="Delete Video?"
                      confirmDescription={
                        video.source_type === 'upload'
                          ? 'This permanently removes the database entry and the uploaded video file from storage.'
                          : 'This permanently removes the video link from the database.'
                      }
                      confirmButtonLabel="Confirm Delete"
                      destructive
                    >
                      <input type="hidden" name="videoId" value={video.id} />
                      <button
                        type="submit"
                        className="min-h-[38px] rounded-full border border-terracotta/40 px-3.5 text-xs font-semibold text-terracotta hover:bg-terracotta/10"
                      >
                        Delete
                      </button>
                    </ConfirmActionForm>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      {/* ===================== CUSTOMER REVIEWS ===================== */}
      <section className="mt-12 space-y-5 border-t border-border-warm pt-8">
        <div>
          <h2 className="text-lg font-semibold text-espresso">2. Customer Reviews</h2>
          <p className="mt-0.5 text-xs text-espresso/65">
            Add real customer reviews received over WhatsApp/Instagram (with permission) and approve or moderate submissions. Only <strong>approved</strong> reviews appear publicly.
          </p>
        </div>

        {/* Add Review Form */}
        <details className="rounded-2xl border border-border-warm bg-surface p-5">
          <summary className="cursor-pointer text-sm font-semibold text-espresso">
            + Add Customer Review
          </summary>
          <ConfirmActionForm
            action={createAdminReviewAction}
            confirmTitle="Save Customer Review?"
            confirmDescription="Only add genuine customer feedback received with permission. Approved reviews appear on the storefront."
            confirmButtonLabel="Confirm & Save Review"
            className="mt-4 space-y-3"
          >
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <label className="text-xs">
                <span className="font-medium text-espresso/75">Product *</span>
                <select
                  name="productId"
                  required
                  defaultValue={productRows[0]?.id ?? ''}
                  className="mt-1 min-h-[42px] w-full rounded-xl border border-border-warm bg-white px-3 text-base sm:text-xs"
                >
                  {productRows.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name}
                    </option>
                  ))}
                </select>
              </label>

              <label className="text-xs">
                <span className="font-medium text-espresso/75">Customer name *</span>
                <input
                  type="text"
                  name="authorName"
                  required
                  minLength={2}
                  maxLength={80}
                  placeholder="e.g. Priya S."
                  className="mt-1 min-h-[42px] w-full rounded-xl border border-border-warm bg-white px-3 text-base sm:text-xs"
                />
              </label>

              <label className="text-xs">
                <span className="font-medium text-espresso/75">City (optional)</span>
                <input
                  type="text"
                  name="authorCity"
                  maxLength={60}
                  placeholder="Optional"
                  className="mt-1 min-h-[42px] w-full rounded-xl border border-border-warm bg-white px-3 text-base sm:text-xs"
                />
              </label>

              <label className="text-xs">
                <span className="font-medium text-espresso/75">Rating *</span>
                <select
                  name="rating"
                  required
                  defaultValue="5"
                  className="mt-1 min-h-[42px] w-full rounded-xl border border-border-warm bg-white px-3 text-base sm:text-xs"
                >
                  <option value="5">5 / 5</option>
                  <option value="4">4 / 5</option>
                  <option value="3">3 / 5</option>
                  <option value="2">2 / 5</option>
                  <option value="1">1 / 5</option>
                </select>
              </label>
            </div>

            <label className="block text-xs">
              <span className="font-medium text-espresso/75">Headline (optional)</span>
              <input
                type="text"
                name="title"
                maxLength={120}
                placeholder="Short review headline"
                className="mt-1 min-h-[42px] w-full rounded-xl border border-border-warm bg-white px-3 text-base sm:text-xs"
              />
            </label>

            <label className="block text-xs">
              <span className="font-medium text-espresso/75">Review text *</span>
              <textarea
                name="body"
                required
                minLength={10}
                maxLength={1500}
                rows={3}
                placeholder="Exact feedback shared by the customer (min 10 characters)"
                className="mt-1 w-full rounded-xl border border-border-warm bg-white px-3 py-2 text-base sm:text-xs"
              />
            </label>

            <div className="flex flex-wrap items-center gap-4">
              <label className="inline-flex items-center gap-2 text-xs font-medium text-espresso">
                <input type="checkbox" name="isVerifiedPurchase" defaultChecked className="h-4 w-4" />
                Verified purchase
              </label>

              <label className="inline-flex items-center gap-2 text-xs font-medium text-espresso">
                Status:
                <select
                  name="status"
                  defaultValue="approved"
                  className="min-h-[38px] rounded-xl border border-border-warm bg-white px-2.5 text-xs"
                >
                  <option value="approved">Approved (publish now)</option>
                  <option value="pending">Pending (review later)</option>
                </select>
              </label>
            </div>

            <button
              type="submit"
              className="inline-flex min-h-[42px] items-center rounded-full bg-espresso px-5 text-xs font-semibold text-cream hover:bg-terracotta"
            >
              Save Review
            </button>
          </ConfirmActionForm>
        </details>

        {/* Review Moderation Queue */}
        <div className="space-y-4">
          {reviewRows.length === 0 ? (
            <div className="rounded-2xl border border-border-warm bg-surface p-8 text-sm text-espresso/70">
              No customer reviews yet. Use &ldquo;+ Add Customer Review&rdquo; above to add verified feedback.
            </div>
          ) : (
            reviewRows.map((review) => (
              <article key={review.id} className="rounded-2xl border border-border-warm bg-surface p-5">
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div className="max-w-2xl">
                    <div className="flex flex-wrap items-center gap-2 text-xs">
                      <span className="font-semibold text-espresso">{review.author_name}</span>
                      {review.author_city && (
                        <span className="text-espresso/60">({review.author_city})</span>
                      )}
                      <span>· {review.rating}/5</span>
                      <span className="rounded-full bg-cream px-2 py-0.5 font-medium uppercase">
                        {review.status}
                      </span>
                      {review.is_verified_purchase && (
                        <span className="rounded-full bg-emerald-100 px-2 py-0.5 font-semibold text-emerald-900">
                          Verified
                        </span>
                      )}
                      {productNameById.get(review.product_id) && (
                        <span className="text-espresso/60">
                          · {productNameById.get(review.product_id)}
                        </span>
                      )}
                      {review.is_placeholder && (
                        <span className="rounded-full bg-terracotta/12 px-2 py-0.5 font-semibold text-terracotta">
                          Hidden (legacy sample)
                        </span>
                      )}
                    </div>
                    {review.title && <h3 className="mt-2 text-sm font-semibold">{review.title}</h3>}
                    <p className="mt-1 text-sm text-espresso/80">{review.body}</p>
                  </div>

                  <div className="flex flex-wrap gap-2">
                    {review.status !== 'approved' && (
                      <ConfirmActionForm
                        action={moderateReviewAction}
                        confirmTitle={`Approve review by ${review.author_name}?`}
                        confirmDescription="Approved reviews become visible on the public storefront."
                        confirmButtonLabel="Confirm Approve"
                      >
                        <input type="hidden" name="reviewId" value={review.id} />
                        <input type="hidden" name="decision" value="approved" />
                        <button
                          type="submit"
                          className="min-h-[42px] rounded-full bg-espresso px-4 py-2 text-xs font-semibold text-cream"
                        >
                          Approve
                        </button>
                      </ConfirmActionForm>
                    )}
                    {review.status !== 'rejected' && (
                      <ConfirmActionForm
                        action={moderateReviewAction}
                        confirmTitle={`Reject review by ${review.author_name}?`}
                        confirmDescription="This review will stay hidden from the public storefront."
                        confirmButtonLabel="Confirm Reject"
                      >
                        <input type="hidden" name="reviewId" value={review.id} />
                        <input type="hidden" name="decision" value="rejected" />
                        <button
                          type="submit"
                          className="min-h-[42px] rounded-full border border-border-warm px-4 py-2 text-xs font-medium"
                        >
                          Reject
                        </button>
                      </ConfirmActionForm>
                    )}
                    <ConfirmActionForm
                      action={moderateReviewAction}
                      confirmTitle={`Delete review by ${review.author_name}?`}
                      confirmDescription="This permanently removes the review from the database."
                      confirmButtonLabel="Confirm Delete"
                      destructive
                    >
                      <input type="hidden" name="reviewId" value={review.id} />
                      <input type="hidden" name="decision" value="delete" />
                      <button
                        type="submit"
                        className="min-h-[42px] rounded-full border border-terracotta/40 px-4 py-2 text-xs font-medium text-terracotta"
                      >
                        Delete
                      </button>
                    </ConfirmActionForm>
                  </div>
                </div>
              </article>
            ))
          )}
        </div>
      </section>
    </AdminShell>
  );
}
