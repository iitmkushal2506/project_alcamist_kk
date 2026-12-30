import { NextResponse } from 'next/server';
import { getLiveCheckoutMode } from '@/lib/checkout-mode';

export const dynamic = 'force-dynamic';

export async function GET() {
  const checkoutMode = await getLiveCheckoutMode();
  return NextResponse.json(
    { checkoutMode },
    {
      headers: {
        'Cache-Control': 'private, no-store, max-age=0, must-revalidate',
      },
    },
  );
}
