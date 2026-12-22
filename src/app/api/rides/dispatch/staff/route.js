import { NextResponse } from 'next/server';
import { getServiceClient } from '@/lib/kwetu-connect/server';
import { getRideAuthContext, staffAllowed } from '@/lib/kedu-rides/server';

function forbidden() { return NextResponse.json({ error: 'Staff authentication required.' }, { status: 401 }); }

export async function GET() {
  const context = await getRideAuthContext();
  if (!staffAllowed(context)) return forbidden();
  const db = getServiceClient();
  const { data, error } = await db.from('kedu_rides_requests')
    .select('*, kedu_rides_trips(*), kedu_rides_dispatch_events(*)')
    .neq('request_mode', 'demo')
    .in('status', ['requested', 'dispatching', 'assigned', 'en_route', 'arrived', 'in_progress'])
    .order('created_at', { ascending: true });
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ requests: data ?? [] });
}

export async function POST(request) {
  const context = await getRideAuthContext();
  if (!staffAllowed(context)) return forbidden();
  const body = await request.json().catch(() => ({}));
  const requestId = String(body.requestId || '').trim();
  const nextStatus = String(body.status || '').trim();
  const driverUserId = body.driverUserId ? String(body.driverUserId).trim() : null;
  const allowed = ['dispatching', 'assigned', 'en_route', 'arrived', 'in_progress', 'completed', 'cancelled', 'needs_review'];
  if (!requestId || !allowed.includes(nextStatus)) return NextResponse.json({ error: 'requestId and a valid status are required.' }, { status: 400 });
  const db = getServiceClient();
  const { data: ride, error: rideError } = await db.from('kedu_rides_requests').select('*').eq('id', requestId).maybeSingle();
  if (rideError || !ride || ride.request_mode === 'demo') return NextResponse.json({ error: 'Live ride request not found.' }, { status: 404 });
  const patch = { status: nextStatus, dispatch_status: nextStatus === 'assigned' ? 'assigned' : ride.dispatch_status };
  const { data: updated, error } = await db.from('kedu_rides_requests').update(patch).eq('id', requestId).select().single();
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  let trip = null;
  if (driverUserId) {
    const result = await db.from('kedu_rides_trips').upsert({ request_id: requestId, rider_user_id: ride.rider_user_id || null, driver_user_id: driverUserId, status: nextStatus === 'assigned' ? 'accepted' : nextStatus }, { onConflict: 'request_id' }).select().single();
    if (result.error) return NextResponse.json({ error: result.error.message }, { status: 500 });
    trip = result.data;
  }
  await db.from('kedu_rides_dispatch_events').insert({
    request_id: requestId,
    event_type: nextStatus === 'assigned' ? 'driver_assigned' : nextStatus === 'cancelled' ? 'cancelled' : 'status_changed',
    from_status: ride.status,
    to_status: nextStatus,
    actor_id: context.user.id,
    note: body.note || '',
  });
  return NextResponse.json({ request: updated, trip });
}
