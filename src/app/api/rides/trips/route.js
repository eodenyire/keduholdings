import { NextResponse } from 'next/server';
import { getServiceClient } from '@/lib/kwetu-connect/server';
import { getRideAuthContext } from '@/lib/kedu-rides/server';

async function rider() {
  const context = await getRideAuthContext();
  return context.user && context.profile?.role === 'rider' && context.profile.status === 'active' ? context : null;
}

export async function GET() {
  const context = await rider();
  if (!context) return NextResponse.json({ error: 'Rider authentication required.' }, { status: 401 });
  const { data, error } = await getServiceClient().from('kedu_rides_trips').select('*, kedu_rides_requests(*), kedu_rides_payments(*)').eq('rider_user_id', context.user.id).order('created_at', { ascending: false });
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ trips: data || [] });
}

export async function PATCH(request) {
  const context = await rider();
  if (!context) return NextResponse.json({ error: 'Rider authentication required.' }, { status: 401 });
  const body = await request.json().catch(() => ({}));
  const tripId = String(body.tripId || '').trim();
  if (!tripId) return NextResponse.json({ error: 'tripId is required.' }, { status: 400 });
  const db = getServiceClient();
  const { data: trip } = await db.from('kedu_rides_trips').select('*').eq('id', tripId).eq('rider_user_id', context.user.id).maybeSingle();
  if (!trip) return NextResponse.json({ error: 'Trip not found.' }, { status: 404 });
  if (!['requested', 'accepted'].includes(trip.status)) return NextResponse.json({ error: 'This trip can no longer be cancelled.' }, { status: 409 });
  const now = new Date().toISOString();
  const { data, error } = await db.from('kedu_rides_trips').update({ status: 'cancelled', cancelled_at: now, updated_at: now }).eq('id', tripId).select().single();
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  await db.from('kedu_rides_requests').update({ status: 'cancelled', dispatch_status: 'closed', cancelled_at: now, cancelled_by: context.user.id, cancellation_reason: String(body.reason || 'Cancelled by rider').slice(0, 240), updated_at: now }).eq('id', trip.request_id);
  await db.from('kedu_rides_trip_events').insert({ trip_id: tripId, actor_id: context.user.id, from_status: trip.status, to_status: 'cancelled', note: body.reason || 'Cancelled by rider' });
  return NextResponse.json({ trip: data });
}
