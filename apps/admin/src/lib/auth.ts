import { cache } from 'react';
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { createServerClient } from '@supabase/ssr';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';

let cachedAdminServiceClient: SupabaseClient | null = null;

export function hasAdminSupabaseEnv(): boolean {
  return Boolean(
    process.env.NEXT_PUBLIC_SUPABASE_URL &&
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY &&
      process.env.SUPABASE_SERVICE_ROLE_KEY,
  );
}

export function createAdminServiceClient(): SupabaseClient {
  if (cachedAdminServiceClient) return cachedAdminServiceClient;
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !serviceKey) {
    throw new Error('Admin Supabase service-role environment variables are missing.');
  }
  cachedAdminServiceClient = createClient(url, serviceKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  return cachedAdminServiceClient;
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

type AuthCheckResult =
  | { status: 'unconfigured' }
  | { status: 'unauthenticated' }
  | { status: 'unauthorized' }
  | { status: 'ok'; admin: VerifiedAdmin };

/**
 * Per-request memoized admin verification so layout, pages, and helpers
 * share a single Auth + user_roles lookup per render pass.
 */
const getCachedAuthCheck = cache(async (): Promise<AuthCheckResult> => {
  if (!hasAdminSupabaseEnv()) return { status: 'unconfigured' };

  const supabase = await createAdminAuthServerClient();
  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();

  if (error || !user) return { status: 'unauthenticated' };

  const service = createAdminServiceClient();
  const { data: roleRow } = await service
    .from('user_roles')
    .select('role')
    .eq('user_id', user.id)
    .maybeSingle();

  if (roleRow?.role !== 'admin') return { status: 'unauthorized' };

  return {
    status: 'ok',
    admin: { userId: user.id, email: user.email ?? 'admin' },
  };
});

/**
 * Server-verified admin check.
 * Checks Supabase Auth JWT via getUser() AND verifies role === 'admin' in public.user_roles.
 * Never relies on hidden routes or client claims.
 */
export async function getVerifiedAdmin(): Promise<VerifiedAdmin | null> {
  const result = await getCachedAuthCheck();
  return result.status === 'ok' ? result.admin : null;
}

export async function requireAdminPage(): Promise<VerifiedAdmin> {
  const result = await getCachedAuthCheck();
  if (result.status === 'unconfigured') redirect('/login?reason=unconfigured');
  if (result.status === 'unauthenticated') redirect('/login');
  if (result.status === 'unauthorized') redirect('/login?reason=unauthorized');
  return result.admin;
}

export async function requireAdminOrThrow(): Promise<VerifiedAdmin> {
  const admin = await getVerifiedAdmin();
  if (!admin) {
    throw new Error('Unauthorized: verified admin role required.');
  }
  return admin;
}
