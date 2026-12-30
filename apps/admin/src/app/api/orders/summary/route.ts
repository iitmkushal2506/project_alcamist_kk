import { NextResponse } from 'next/server';
import { createAdminServiceClient, requireAdminOrThrow } from '@/lib/auth';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    await requireAdminOrThrow();
  } catch {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const supabase = createAdminServiceClient();
  const [{ count: newOrdersCount }, { count: needsReviewCount }] = await Promise.all([
    supabase
      .from('orders')
      .select('id', { count: 'exact', head: true })
      .in('payment_status', ['paid', 'not_required'])
      .eq('fulfillment_status', 'unfulfilled'),
    supabase
      .from('orders')
      .select('id', { count: 'exact', head: true })
      .eq('payment_status', 'needs_review'),
  ]);

  return NextResponse.json(
    {
      newOrdersCount: newOrdersCount ?? 0,
      needsReviewCount: needsReviewCount ?? 0,
    },
    { headers: { 'Cache-Control': 'no-store' } },
  );
}
