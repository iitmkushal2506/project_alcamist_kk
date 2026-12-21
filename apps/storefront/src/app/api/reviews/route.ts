import { NextResponse } from 'next/server';
import { submitReviewSchema } from '@alcamist/shared';
import { enforceRateLimit, getClientIp } from '@/lib/rate-limit';
import { createServiceSupabaseClient, hasServiceRoleEnv } from '@/lib/supabase/server';

export async function POST(request: Request) {
  const ip = getClientIp(request);
  const limit = await enforceRateLimit(`review:${ip}`, 300, 5);
  if (!limit.allowed) {
    return NextResponse.json({ error: 'Too many submissions. Please try later.' }, { status: 429 });
  }

  if (!hasServiceRoleEnv()) {
    return NextResponse.json(
      { error: 'Review submission requires Supabase server configuration.' },
      { status: 503 },
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON body.' }, { status: 400 });
  }

  const parsed = submitReviewSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: 'Please complete all review fields.', fieldErrors: parsed.error.flatten().fieldErrors },
      { status: 400 },
    );
  }

  const supabase = createServiceSupabaseClient();
  const { error } = await supabase.from('reviews').insert({
    product_id: parsed.data.productId,
    author_name: parsed.data.authorName,
    author_city: parsed.data.authorCity || null,
    rating: parsed.data.rating,
    title: parsed.data.title,
    body: parsed.data.body,
    is_placeholder: false,
    is_verified_purchase: false,
    status: 'pending',
  });

  if (error) {
    return NextResponse.json({ error: 'Could not submit review.' }, { status: 500 });
  }

  return NextResponse.json({
    ok: true,
    message: 'Thank you! Your review has been submitted for approval.',
  });
}
