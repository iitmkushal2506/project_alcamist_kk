import { isMockShiprocketMode } from '@/lib/shipping/shiprocket';
import { AdminNav } from './AdminNav';

export function AdminShell({
  adminEmail,
  children,
}: {
  adminEmail: string;
  children: React.ReactNode;
}) {
  const mockMode = isMockShiprocketMode();

  return (
    <div className="flex min-h-[100dvh] flex-col bg-cream lg:flex-row">
      <AdminNav adminEmail={adminEmail} mockMode={mockMode} />

      <div className="flex min-w-0 flex-1 flex-col">
        {mockMode && (
          <div className="border-b border-amber-300/70 bg-amber-50 px-4 py-2 text-xs text-amber-950 sm:px-5">
            <strong>MOCK SHIPROCKET MODE ACTIVE:</strong> AWB creation, labels, and tracking sync
            are simulated locally because Shiprocket credentials are not live yet. Set{' '}
            <code>SHIPROCKET_MODE=live</code> with API credentials to switch to production.
          </div>
        )}
        <main className="mx-auto w-full max-w-6xl min-w-0 flex-1 px-4 py-6 pb-[max(2rem,env(safe-area-inset-bottom))] sm:px-6 sm:py-8">
          {children}
        </main>
      </div>
    </div>
  );
}
