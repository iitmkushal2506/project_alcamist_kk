import { NextResponse } from 'next/server';
import { mapCourierCheckpointToStatus } from '@alcamist/shared';
import { safeEqualString, sha256Hex } from '@alcamist/shared/server';
import { createServiceSupabaseClient, hasServiceRoleEnv } from '@/lib/supabase/server';

interface CourierScanItem {
  date?: string;
  activity?: string;
  location?: string;
}

interface CourierWebhookPayload {
  awb?: string;
  awb_code?: string;
  current_status?: string;
  status?: string;
  current_timestamp?: string;
  location?: string;
  scans?: CourierScanItem[];
}

function extractToken(request: Request): string {
  const headerToken = request.headers.get('x-api-key')?.trim();
  if (headerToken) return headerToken;
  const auth = request.headers.get('authorization')?.trim() ?? '';
  if (auth.toLowerCase().startsWith('bearer ')) {
    return auth.slice(7).trim();
  }
  return '';
}

export async function POST(request: Request) {
  const expectedToken = process.env.COURIER_WEBHOOK_TOKEN;
  if (!expectedToken || !hasServiceRoleEnv()) {
    return NextResponse.json({ error: 'Courier webhook is not configured.' }, { status: 503 });
  }

  const providedToken = extractToken(request);
  if (!providedToken || !safeEqualString(providedToken, expectedToken)) {
    return NextResponse.json({ error: 'Unauthorized.' }, { status: 401 });
  }

  const rawBody = await request.text();
  let payload: CourierWebhookPayload;
  try {
    payload = JSON.parse(rawBody) as CourierWebhookPayload;
  } catch {
    return NextResponse.json({ error: 'Invalid JSON payload.' }, { status: 400 });
  }

  const awb = (payload.awb ?? payload.awb_code ?? '').trim();
  const rawStatus = (payload.current_status ?? payload.status ?? '').trim();
  if (!awb || !rawStatus) {
    return NextResponse.json({ error: 'Missing awb or status.' }, { status: 400 });
  }

  const mappedStatus = mapCourierCheckpointToStatus(rawStatus);
  if (!mappedStatus) {
    return NextResponse.json({ ok: true, ignored: true, reason: 'unmapped_status' });
  }

  const latestScan = payload.scans?.[0];
  const location = (latestScan?.location ?? payload.location ?? '').trim() || null;
  const message = (latestScan?.activity ?? rawStatus).trim();
  const occurredAtRaw = latestScan?.date ?? payload.current_timestamp;
  const occurredAtIso =
    occurredAtRaw && !Number.isNaN(Date.parse(occurredAtRaw))
      ? new Date(occurredAtRaw).toISOString()
      : new Date().toISOString();

  const eventKey = `courier:${awb}:${sha256Hex(`${rawStatus}|${occurredAtIso}|${location ?? ''}`)}`;

  const supabase = createServiceSupabaseClient();
  const { data, error } = await supabase.rpc('record_courier_event', {
    p_awb_tracking_code: awb,
    p_event_key: eventKey,
    p_mapped_status: mappedStatus,
    p_checkpoint: rawStatus.toUpperCase(),
    p_location: location,
    p_message: message,
    p_occurred_at: occurredAtIso,
    p_source: 'courier_webhook',
    p_metadata: { raw_status: rawStatus },
  });

  if (error) {
    console.error('[courier-webhook] RPC error:', error.message);
    return NextResponse.json({ error: 'Could not record courier checkpoint.' }, { status: 500 });
  }

  return NextResponse.json({ ok: true, result: data });
}
