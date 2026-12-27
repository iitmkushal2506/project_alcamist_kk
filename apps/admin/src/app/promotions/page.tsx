import { type PromotionRow } from '@alcamist/shared';
import { createPromotionAction, togglePromotionActiveAction } from '@/app/actions';
import { AdminShell } from '@/components/AdminShell';
import { ConfirmActionForm } from '@/components/ConfirmActionForm';
import { createAdminServiceClient, requireAdminPage } from '@/lib/auth';

export const dynamic = 'force-dynamic';

export default async function AdminPromotionsPage() {
  const admin = await requireAdminPage();
  const supabase = createAdminServiceClient();
  const { data: promos } = await supabase
    .from('promotions')
    .select('*')
    .order('created_at', { ascending: false });
  const rows = (promos ?? []) as PromotionRow[];

  return (
    <AdminShell adminEmail={admin.email}>
      <h1 className="text-2xl font-semibold text-espresso">Promotions &amp; Announcement Bar</h1>

      <ConfirmActionForm
        action={createPromotionAction}
        confirmTitle="Create Promotion"
        confirmDescription="Review these promotion details before adding it to the live store."
        confirmButtonLabel="Confirm & Save Changes"
        className="mt-6 grid gap-4 rounded-2xl border border-border-warm bg-surface p-4 sm:grid-cols-2 sm:p-5"
      >
        <h2 className="text-sm font-semibold text-espresso sm:col-span-2">Create Promotion</h2>
        <input name="title" required placeholder="Promotion title" className="min-h-[44px] rounded-xl border border-border-warm px-3 py-2 text-base" />
        <input name="code" placeholder="Optional code (e.g. SAVE10)" className="min-h-[44px] rounded-xl border border-border-warm px-3 py-2 text-base uppercase" />
        <input name="announcementText" placeholder="Announcement bar message" className="min-h-[44px] rounded-xl border border-border-warm px-3 py-2 text-base sm:col-span-2" />
        <select name="discountType" className="min-h-[44px] rounded-xl border border-border-warm px-3 py-2 text-base">
          <option value="info_only">Announcement Only</option>
          <option value="percent">Percent Off</option>
          <option value="fixed_paise">Flat ₹ Off</option>
        </select>
        <input name="discountValue" type="number" inputMode="numeric" min={0} defaultValue={0} placeholder="Discount value (% or ₹)" className="min-h-[44px] rounded-xl border border-border-warm px-3 py-2 text-base" />
        <input name="minOrderRupees" type="number" inputMode="numeric" min={0} defaultValue={0} placeholder="Min order (₹)" className="min-h-[44px] rounded-xl border border-border-warm px-3 py-2 text-base" />
        <input name="maxDiscountRupees" type="number" inputMode="numeric" min={0} placeholder="Max discount cap (₹, optional)" className="min-h-[44px] rounded-xl border border-border-warm px-3 py-2 text-base" />
        <label className="flex min-h-[44px] items-center gap-2 text-sm">
          <input type="checkbox" name="showInAnnouncementBar" className="h-4 w-4" /> Show in announcement bar
        </label>
        <label className="flex min-h-[44px] items-center gap-2 text-sm">
          <input type="checkbox" name="isActive" defaultChecked className="h-4 w-4" /> Active
        </label>
        <button type="submit" className="min-h-[44px] rounded-full bg-espresso px-5 py-2.5 text-sm font-semibold text-cream hover:bg-terracotta sm:col-span-2 sm:w-fit">
          Save Changes
        </button>
      </ConfirmActionForm>

      <div className="mt-6 space-y-3">
        {rows.map((p) => (
          <div key={p.id} className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-border-warm bg-surface p-4 text-sm">
            <div className="min-w-0 break-words">
              <p className="font-semibold text-espresso">
                {p.title}{' '}
                {p.code && <span className="ml-1 rounded bg-cream px-2 py-0.5 font-mono text-xs">{p.code}</span>}
              </p>
              <p className="text-xs text-espresso/65">
                {p.show_in_announcement_bar ? 'Announcement Bar · ' : ''}
                {p.discount_type} · {p.is_active ? 'Active' : 'Inactive'} · Used {p.used_count}×
              </p>
            </div>
            <ConfirmActionForm
              action={togglePromotionActiveAction}
              confirmTitle={`${p.is_active ? 'Disable' : 'Enable'} "${p.title}"?`}
              confirmDescription={
                p.is_active
                  ? 'This promotion/announcement will stop showing and cannot be applied.'
                  : 'This promotion/announcement will become active immediately.'
              }
              confirmButtonLabel={p.is_active ? 'Confirm Disable' : 'Confirm Enable'}
              destructive={p.is_active}
            >
              <input type="hidden" name="id" value={p.id} />
              <input type="hidden" name="nextActive" value={String(!p.is_active)} />
              <button type="submit" className="min-h-[44px] rounded-full border border-border-warm px-4 py-2 text-xs font-medium hover:border-espresso">
                {p.is_active ? 'Disable' : 'Enable'}
              </button>
            </ConfirmActionForm>
          </div>
        ))}
      </div>
    </AdminShell>
  );
}
