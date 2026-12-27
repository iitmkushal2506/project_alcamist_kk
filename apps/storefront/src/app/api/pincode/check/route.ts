import { NextResponse } from 'next/server';
import { z } from 'zod';
import { indianPincodeSchema, UNSERVED_PIN_MESSAGE } from '@alcamist/shared';
import { enforceRateLimit, getClientIp } from '@/lib/rate-limit';
import { createServiceSupabaseClient, hasServiceRoleEnv } from '@/lib/supabase/server';

const bodySchema = z.object({
  pincode: indianPincodeSchema,
});

export const dynamic = 'force-dynamic';

export async function POST(request: Request) {
  const ip = getClientIp(request);
  const limit = await enforceRateLimit(`pincode:${ip}`, 60, 40);
  if (!limit.allowed) {
    return NextResponse.json(
      { serviceable: false, message: 'Too many checks. Please wait a moment.' },
      { status: 429 },
    );
  }

  let rawBody: unknown;
  try {
    rawBody = await request.json();
  } catch {
    return NextResponse.json(
      { serviceable: false, message: 'Enter a valid 6-digit PIN code' },
      { status: 400 },
    );
  }

  const parsed = bodySchema.safeParse(rawBody);
  if (!parsed.success) {
    return NextResponse.json(
      { serviceable: false, message: 'Enter a valid 6-digit PIN code' },
      { status: 400 },
    );
  }

  if (!hasServiceRoleEnv()) {
    return NextResponse.json(
      { serviceable: false, message: 'Delivery check is temporarily unavailable.' },
      { status: 503 },
    );
  }

  const supabase = createServiceSupabaseClient();
  const { data } = await supabase
    .from('serviceable_pincodes')
    .select('pincode')
    .eq('pincode', parsed.data.pincode)
    .eq('is_active', true)
    .maybeSingle();

  if (!data) {
    return NextResponse.json({
      serviceable: false,
      pincode: parsed.data.pincode,
      message: UNSERVED_PIN_MESSAGE,
    });
  }

  return NextResponse.json({
    serviceable: true,
    pincode: parsed.data.pincode,
    message: 'Delivery available',
  });
}
