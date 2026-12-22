import { NextResponse } from 'next/server';
import { getServiceClient } from '@/lib/kwetu-connect/server';
import { driverAllowed, getRideAuthContext } from '@/lib/kedu-rides/server';

const transitions = {
  accept: { status: 'accepted', requestStatus: 'assigned' },
  decline: { status: 'cancelled', requestStatus: 'requested' },
  en_route: { status: 'driver_en_route', requestStatus: 'en_route' },
  arrived: { status: 'driver_arrived', requestStatus: 'arrived' },
  start: { status: 'in_progress', requestStatus: 'in_progress' },
  complete: { status: 'completed', requestStatus: 'completed' },
};

export async function POST(request) {
  const context = await getRideAuthContext();
  if (!driverAllowed(context)) return NextResponse.json({ error: 'Approved driver authentication required.' }, { status: 401 });
  const body = await request.json().catch(() => ({}));
  const action = String(body.action || '').trim();
  const tripId = String(body.tripId || '').trim();
  if (!tripId || !transitions[action]) return NextResponse.json({ error: 'tripId and a valid action are required.' }, { status: 400 });
  const db = getServiceClient();
  const { data: trip, error: tripError } = await db.from('kedu_rides_trips').select('*').eq('id', tripId).eq('driver_user_id', context.user.id).maybeSingle();
  if (tripError || !trip) return NextResponse.json({ error: 'Trip not found for this driver.' }, { status: 404 });
  if (['completed', 'cancelled'].includes(trip.status)) return NextResponse.json({ error: 'This trip is already closed.' }, { status: 409 });
  if (action === 'accept' && trip.status !== 'requested') return NextResponse.json({ error: 'Only requested trips can be accepted.' }, { status: 409 });
  if (action === 'decline' && !['requested', 'accepted'].includes(trip.status)) return NextResponse.json({ error: 'This trip can no longer be declined.' }, { status: 409 });
  const next = transitions[action];
  const now = new Date().toISOString();
  const patch = { status: next.status, updated_at: now };
  if (action === 'accept') patch.accepted_at = now;
  if (action === 'arrived') patch.arrived_at = now;
  if (action === 'start') patch.started_at = now;
  if (action === 'complete') {
    patch.completed_at = now;
    patch.fare_final_kes = trip.fare_final_kes || body.fareFinalKes || null;
    const gross = Number(patch.fare_final_kes || 0);
    patch.driver_earnings_kes = gross > 0 ? Math.round(gross * 0.8) : null;
  }
  if (action === 'decline') patch.cancelled_at = now;
  const { data: updated, error } = await db.from('kedu_rides_trips').update(patch).eq('id', tripId).select().single();
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  const requestPatch = { status: next.requestStatus, updated_at: now };
  if (action === 'decline') requestPatch.dispatch_status = 'declined';
  await db.from('kedu_rides_requests').update(requestPatch).eq('id', trip.request_id);
  await db.from('kedu_rides_trip_events').insert({ trip_id: tripId, actor_id: context.user.id, from_status: trip.status, to_status: next.status, note: body.note || '' });
  await db.from('kedu_rides_dispatch_events').insert({ request_id: trip.request_id, event_type: action === 'decline' ? 'driver_declined' : action === 'complete' ? 'completed' : 'status_changed', from_status: trip.status, to_status: next.status, actor_id: context.user.id, note: body.note || '' });
  if (action === 'accept') await db.from('kedu_rides_driver_profiles').update({ availability_status: 'busy', updated_at: now }).eq('user_id', context.user.id);
  if (action === 'complete' || action === 'decline') await db.from('kedu_rides_driver_profiles').update({ availability_status: 'available', updated_at: now }).eq('user_id', context.user.id);
  return NextResponse.json({ trip: updated });
}
