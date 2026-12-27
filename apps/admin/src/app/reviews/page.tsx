import { type ReviewRow } from '@alcamist/shared';
import { moderateReviewAction } from '@/app/actions';
import { AdminShell } from '@/components/AdminShell';
import { ConfirmActionForm } from '@/components/ConfirmActionForm';
import { createAdminServiceClient, requireAdminPage } from '@/lib/auth';

export const dynamic = 'force-dynamic';

export default async function AdminReviewsPage() {
  const admin = await requireAdminPage();
  const supabase = createAdminServiceClient();
  const { data: reviews } = await supabase
    .from('reviews')
    .select('*')
    .order('created_at', { ascending: false });
  const rows = (reviews ?? []) as ReviewRow[];

  return (
    <AdminShell adminEmail={admin.email}>
      <h1 className="text-2xl font-semibold text-espresso">Review Moderation</h1>
      <p className="mt-1 text-sm text-espresso/70">
        Only <strong>approved</strong> reviews appear on the public storefront.
      </p>

      <div className="mt-6 space-y-4">
        {rows.length === 0 ? (
          <div className="rounded-2xl border border-border-warm bg-surface p-8 text-sm text-espresso/70">
            No customer reviews submitted yet. Approved reviews will appear on the storefront.
          </div>
        ) : (
          rows.map((review) => (
          <article key={review.id} className="rounded-2xl border border-border-warm bg-surface p-5">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div className="max-w-2xl">
                <div className="flex flex-wrap items-center gap-2 text-xs">
                  <span className="font-semibold text-espresso">{review.author_name}</span>
                  <span>· {review.rating}/5</span>
                  <span className="rounded-full bg-cream px-2 py-0.5 font-medium uppercase">
                    {review.status}
                  </span>
                  {review.is_placeholder && (
                    <span className="rounded-full bg-terracotta/12 px-2 py-0.5 font-semibold text-terracotta">
                      Hidden (legacy sample)
                    </span>
                  )}
                </div>
                {review.title && <h2 className="mt-2 text-sm font-semibold">{review.title}</h2>}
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
                    <button type="submit" className="min-h-[44px] rounded-full bg-espresso px-4 py-2 text-xs font-semibold text-cream">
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
                    <button type="submit" className="min-h-[44px] rounded-full border border-border-warm px-4 py-2 text-xs font-medium">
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
                  <button type="submit" className="min-h-[44px] rounded-full border border-terracotta/40 px-4 py-2 text-xs font-medium text-terracotta">
                    Delete
                  </button>
                </ConfirmActionForm>
              </div>
            </div>
          </article>
          ))
        )}
      </div>
    </AdminShell>
  );
}
