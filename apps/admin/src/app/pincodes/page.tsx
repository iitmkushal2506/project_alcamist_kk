import { type ServiceablePincodeRow } from '@alcamist/shared';
import {
  addServiceablePincodesAction,
  deleteServiceablePincodeAction,
  toggleServiceablePincodeAction,
} from '@/app/actions';
import { AdminShell } from '@/components/AdminShell';
import { createAdminServiceClient, requireAdminPage } from '@/lib/auth';

export const dynamic = 'force-dynamic';

export default async function AdminPincodesPage() {
  const admin = await requireAdminPage();
  const supabase = createAdminServiceClient();

  const { data } = await supabase
    .from('serviceable_pincodes')
    .select('*')
    .order('pincode', { ascending: true });

  const rows = (data ?? []) as ServiceablePincodeRow[];
  const activeCount = rows.filter((r) => r.is_active).length;

  return (
    <AdminShell adminEmail={admin.email}>
      <h1 className="text-2xl font-semibold text-espresso">Serviceable PIN Codes</h1>
      <p className="mt-1 text-sm text-espresso/70">
        Enforced server-side at checkout and checked in the cart drawer. Currently{' '}
        <strong>{activeCount}</strong> active PIN codes ({rows.length} total).
      </p>

      <form
        action={addServiceablePincodesAction}
        className="mt-6 rounded-2xl border border-border-warm bg-surface p-4 sm:p-5"
      >
        <label className="block text-sm">
          <span className="font-semibold text-espresso">Add PIN codes (single or bulk)</span>
          <p className="mt-0.5 text-xs text-espresso/65">
            Separate multiple 6-digit PIN codes with commas, spaces, or new lines.
          </p>
          <textarea
            name="pincodes"
            rows={3}
            required
            placeholder="110001, 110002, 110003"
            className="mt-2 w-full rounded-xl border border-border-warm bg-white px-3 py-2 font-mono text-base sm:text-sm"
          />
        </label>
        <button
          type="submit"
          className="mt-3 min-h-[44px] rounded-full bg-espresso px-5 text-xs font-semibold text-cream hover:bg-terracotta"
        >
          Add / Enable PIN Codes
        </button>
      </form>

      <section className="mt-6 rounded-2xl border border-border-warm bg-surface p-4 sm:p-5">
        <div className="grid gap-2 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
          {rows.map((row) => (
            <div
              key={row.pincode}
              className="flex items-center justify-between gap-2 rounded-xl border border-border-warm bg-cream/60 px-3 py-2"
            >
              <span
                className={`font-mono text-sm font-semibold ${
                  row.is_active ? 'text-espresso' : 'text-espresso/40 line-through'
                }`}
              >
                {row.pincode}
              </span>
              <div className="flex items-center gap-1.5">
                <form action={toggleServiceablePincodeAction}>
                  <input type="hidden" name="pincode" value={row.pincode} />
                  <input
                    type="hidden"
                    name="nextActive"
                    value={row.is_active ? 'false' : 'true'}
                  />
                  <button
                    type="submit"
                    className="min-h-[32px] rounded-full border border-border-warm bg-white px-2.5 text-[11px] font-medium text-espresso hover:border-espresso"
                  >
                    {row.is_active ? 'Pause' : 'Enable'}
                  </button>
                </form>
                <form action={deleteServiceablePincodeAction}>
                  <input type="hidden" name="pincode" value={row.pincode} />
                  <button
                    type="submit"
                    className="min-h-[32px] rounded-full border border-red-200 bg-red-50 px-2.5 text-[11px] font-medium text-red-700 hover:bg-red-100"
                  >
                    Remove
                  </button>
                </form>
              </div>
            </div>
          ))}
        </div>
      </section>
    </AdminShell>
  );
}
