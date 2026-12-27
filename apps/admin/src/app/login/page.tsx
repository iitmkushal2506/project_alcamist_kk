import { hasAdminSupabaseEnv } from '@/lib/auth';
import { LoginForm } from '@/components/LoginForm';

export const dynamic = 'force-dynamic';

export default async function AdminLoginPage({
  searchParams,
}: {
  searchParams: Promise<{ reason?: string }>;
}) {
  const { reason } = await searchParams;
  return (
    <main className="flex min-h-screen items-center justify-center bg-cream px-4 py-12">
      <LoginForm
        isConfigured={hasAdminSupabaseEnv()}
        supabaseUrl={process.env.NEXT_PUBLIC_SUPABASE_URL ?? ''}
        supabaseAnonKey={process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? ''}
        reason={reason}
      />
    </main>
  );
}
