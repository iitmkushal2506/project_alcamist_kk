import { createAdminServiceClient } from '@/lib/auth';
import { isManualShippingMode, isMockShiprocketMode } from '@/lib/shipping/shiprocket';
import { AdminNav } from './AdminNav';

export async function AdminShell({
  adminEmail,
  children,
}: {
  adminEmail: string;
  children: React.ReactNode;
}) {
  const manualMode = isManualShippingMode();
  const mockMode = !manualMode && isMockShiprocketMode();

  let initialNewOrdersCount = 0;
  try {
    const supabase = createAdminServiceClient();
    const { count } = await supabase
      .from('orders')
      .select('id', { count: 'exact', head: true })
      .eq('payment_status', 'paid')
      .eq('fulfillment_status', 'unfulfilled');
    initialNewOrdersCount = count ?? 0;
  } catch {
    initialNewOrdersCount = 0;
  }

  return (
    <div className="flex min-h-[100dvh] flex-col bg-cream lg:flex-row">
      <AdminNav
        adminEmail={adminEmail}
        mockMode={mockMode}
        initialNewOrdersCount={initialNewOrdersCount}
      />

      <div className="flex min-w-0 flex-1 flex-col">
        {mockMode && (
          <div className="border-b border-amber-300/70 bg-amber-50 px-4 py-2 text-xs text-amber-950 sm:px-5">
            <strong>Shiprocket Sandbox Mode:</strong> AWB creation and tracking sync are simulated
            until live credentials are enabled.
          </div>
        )}
        <main className="mx-auto w-full max-w-6xl min-w-0 flex-1 px-4 py-6 pb-[max(2rem,env(safe-area-inset-bottom))] sm:px-6 sm:py-8">
          {children}
        </main>
      </div>
    </div>
  );
}
