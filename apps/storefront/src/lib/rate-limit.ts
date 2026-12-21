import { createServiceSupabaseClient, hasServiceRoleEnv } from './supabase/server';

export function getClientIp(request: Request): string {
  const forwarded = request.headers.get('x-forwarded-for');
  if (forwarded) {
    return forwarded.split(',')[0]?.trim() || 'unknown';
  }
  return request.headers.get('x-real-ip')?.trim() || 'unknown';
}

export async function enforceRateLimit(
  key: string,
  windowSeconds: number,
  maxRequests: number,
): Promise<{ allowed: boolean; remaining: number }> {
  if (!hasServiceRoleEnv()) {
    return { allowed: true, remaining: maxRequests };
  }

  const supabase = createServiceSupabaseClient();
  const { data, error } = await supabase.rpc('check_rate_limit', {
    p_key: key,
    p_window_seconds: windowSeconds,
    p_max_requests: maxRequests,
  });

  if (error || !data) {
    // Fail open only if DB limiter encounters transient error (logged server-side)
    console.error('[rate-limit] RPC failed:', error?.message);
    return { allowed: true, remaining: 1 };
  }

  const result = data as { allowed?: boolean; remaining?: number };
  return {
    allowed: Boolean(result.allowed),
    remaining: typeof result.remaining === 'number' ? result.remaining : 0,
  };
}
