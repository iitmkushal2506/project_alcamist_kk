import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { createServerClient } from '@supabase/ssr';
import { createClient } from '@supabase/supabase-js';

export function hasAdminSupabaseEnv(): boolean {
  return Boolean(
    process.env.NEXT_PUBLIC_SUPABASE_URL &&
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY &&
      process.env.SUPABASE_SERVICE_ROLE_KEY,
  );
}

export function createAdminServiceClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !serviceKey) {
    throw new Error('Admin Supabase service-role environment variables are missing.');
  }
  return createClient(url, serviceKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

export async function createAdminAuthServerClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !anonKey) {
    throw new Error('Admin Supabase public environment variables are missing.');
  }

  const cookieStore = await cookies();
  return createServerClient(url, anonKey, {
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(cookiesToSet) {
        try {
          for (const { name, value, options } of cookiesToSet) {
            cookieStore.set(name, value, options);
          }
        } catch {
          // Ignore cookie writes when invoked from a Server Component render
        }
      },
    },
  });
}

export interface VerifiedAdmin {
  userId: string;
  email: string;
}

/**
 * Server-verified admin check.
 * Checks Supabase Auth JWT via getUser() AND verifies role === 'admin' in public.user_roles.
 * Never relies on hidden routes or client claims.
 */
export async function getVerifiedAdmin(): Promise<VerifiedAdmin | null> {
  if (!hasAdminSupabaseEnv()) return null;

  const supabase = await createAdminAuthServerClient();
  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();

  if (error || !user) return null;

  const service = createAdminServiceClient();
  const { data: roleRow } = await service
    .from('user_roles')
    .select('role')
    .eq('user_id', user.id)
    .maybeSingle();

  if (roleRow?.role !== 'admin') return null;

  return { userId: user.id, email: user.email ?? 'admin' };
}

export async function requireAdminPage(): Promise<VerifiedAdmin> {
  if (!hasAdminSupabaseEnv()) {
    redirect('/login?reason=unconfigured');
  }
  const supabase = await createAdminAuthServerClient();
  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();

  if (error || !user) {
    redirect('/login');
  }

  const service = createAdminServiceClient();
  const { data: roleRow } = await service
    .from('user_roles')
    .select('role')
    .eq('user_id', user.id)
    .maybeSingle();

  if (roleRow?.role !== 'admin') {
    redirect('/login?reason=unauthorized');
  }

  return { userId: user.id, email: user.email ?? 'admin' };
}

export async function requireAdminOrThrow(): Promise<VerifiedAdmin> {
  const admin = await getVerifiedAdmin();
  if (!admin) {
    throw new Error('Unauthorized: verified admin role required.');
  }
  return admin;
}
