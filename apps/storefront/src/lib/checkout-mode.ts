import type { CheckoutMode } from '@alcamist/shared';
import {
  createPublicSupabaseClient,
  createServiceSupabaseClient,
  hasPublicSupabaseEnv,
  hasServiceRoleEnv,
} from './supabase/server';

/**
 * Reads `store_settings.checkout_mode` LIVE (never cached) so switching between
 * Pre-booking and Paid checkout takes effect immediately on every request.
 * Defaults safely to `'prebooking'` if the column has not been migrated yet.
 */
export async function getLiveCheckoutMode(): Promise<CheckoutMode> {
  if (!hasServiceRoleEnv() && !hasPublicSupabaseEnv()) {
    return 'prebooking';
  }
  try {
    const supabase = hasServiceRoleEnv()
      ? createServiceSupabaseClient()
      : createPublicSupabaseClient();
    const { data, error } = await supabase
      .from('store_settings')
      .select('checkout_mode')
      .eq('id', 1)
      .maybeSingle();
    if (error || !data) return 'prebooking';
    const mode = (data as { checkout_mode?: string }).checkout_mode;
    return mode === 'paid' ? 'paid' : 'prebooking';
  } catch {
    return 'prebooking';
  }
}
