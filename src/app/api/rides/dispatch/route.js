import { NextResponse } from 'next/server';
import { databaseReady, getServiceClient, safeTokenEqual } from '@/lib/kwetu-connect/server';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const NO_STORE = { 'Cache-Control': 'private, no-store, max-age=0' };
const STATUSES = new Set(['dispatching', 'assigned', 'en_route', 'arrived', 'in_progress', 'completed', 'cancelled', 'needs_review']);
const EVENTS = new Set(['dispatch_started', 'driver_assigned', 'status_changed', 'cancelled', 'completed', 'manual_review']);

function json(data, status = 200) {
  return NextResponse.json(data, { status, headers: NO_STORE });
}

function authorized(request) {
  const expected = process.env.RIDE_DISPATCH_TOKEN;
  const supplied = request.headers.get('authorization')?.replace(/^Bearer\s+/i, '') || '';
  return safeTokenEqual(supplied, expected);
}

function uuid(value) {
  return typeof value === 'string' && /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(value);
}

export async function GET(request) {
  if (!authorized(request)) return json({ error: 'Dispatch authorization required.' }, 401);
  if (!databaseReady()) return json({ error: 'Ride dispatch is not configured.' }, 503);
  const { data, error } = await getServiceClient().from('kedu_rides_requests')
    .select('id, request_reference, request_mode, customer_name, customer_phone, origin, destination, pickup_note, dropoff_note, ride_mode, passengers, requested_for, fare_quote_kes, status, dispatch_status, assigned_driver_id, assigned_vehicle_id, created_at, updated_at')
    .in('status', ['requested', 'dispatching', 'assigned', 'en_route', 'arrived', 'in_progress', 'needs_review'])
    .order('created_at', { ascending: true }).limit(100);
  if (error) return json({ error: 'Dispatch queue is unavailable.' }, 503);
  return json({ requests: data || [] });
}

export async function POST(request) {
  if (!authorized(request)) return json({ error: 'Dispatch authorization required.' }, 401);
  if (!databaseReady()) return json({ error: 'Ride dispatch is not configured.' }, 503);
  let body;
  try { body = await request.json(); } catch { return json({ error: 'Invalid dispatch request.' }, 400); }

  const requestId = uuid(body?.requestId) ? body.requestId : null;
  const nextStatus = STATUSES.has(body?.status) ? body.status : null;
  const eventType = EVENTS.has(body?.eventType) ? body.eventType : 'status_changed';
  const driverId = body?.driverId == null || body.driverId === '' ? null : uuid(body.driverId) ? body.driverId : undefined;
  const vehicleId = body?.vehicleId == null || body.vehicleId === '' ? null : uuid(body.vehicleId) ? body.vehicleId : undefined;
  const note = typeof body?.note === 'string' ? body.note.trim().slice(0, 1000) : '';
  if (!requestId || !nextStatus || driverId === undefined || vehicleId === undefined) return json({ error: 'Provide a valid request, status, driver, and vehicle.' }, 400);
  if ((nextStatus === 'assigned' || nextStatus === 'en_route' || nextStatus === 'arrived' || nextStatus === 'in_progress') && (!driverId || !vehicleId)) {
    return json({ error: 'An active driver and vehicle are required for this dispatch state.' }, 400);
  }

  const db = getServiceClient();
  const { data: current, error: currentError } = await db.from('kedu_rides_requests')
    .select('id, request_mode, status, dispatch_status, ride_mode, passengers, assigned_driver_id, assigned_vehicle_id')
    .eq('id', requestId).maybeSingle();
  if (currentError || !current) return json({ error: 'Ride request was not found.' }, 404);
  if (current.request_mode === 'demo') return json({ error: 'Demo requests can never enter dispatch.' }, 409);
  if (nextStatus !== 'cancelled' && nextStatus !== 'needs_review' && nextStatus !== 'dispatching' && !driverId) return json({ error: 'A driver is required for this state.' }, 400);

  if (driverId && vehicleId) {
    const [{ data: driver }, { data: vehicle }] = await Promise.all([
      db.from('kedu_rides_drivers').select('id, status, ride_modes').eq('id', driverId).eq('status', 'eligible').maybeSingle(),
      db.from('kedu_rides_vehicles').select('id, status, vehicle_type, capacity').eq('id', vehicleId).eq('status', 'ready').maybeSingle(),
    ]);
    if (!driver) return json({ error: 'The selected driver is not eligible for dispatch.' }, 409);
    if (!vehicle || vehicle.vehicle_type !== current.ride_mode || vehicle.capacity < current.passengers) {
      return json({ error: 'The selected vehicle is not ready, compatible, or large enough.' }, 409);
    }
    if (Array.isArray(driver.ride_modes) && driver.ride_modes.length > 0 && !driver.ride_modes.includes(current.ride_mode)) {
      return json({ error: 'The selected driver is not approved for this ride mode.' }, 409);
    }
  }

  const update = {
    status: nextStatus,
    dispatch_status: nextStatus === 'cancelled' || nextStatus === 'completed' ? 'closed' : driverId ? 'assigned' : 'unassigned',
    assigned_driver_id: driverId,
    assigned_vehicle_id: vehicleId,
    updated_at: new Date().toISOString(),
  };
  const { data: updated, error: updateError } = await db.from('kedu_rides_requests')
    .update(update).eq('id', requestId).eq('status', current.status)
    .select('id, request_reference, status, dispatch_status, assigned_driver_id, assigned_vehicle_id, updated_at').maybeSingle();
  if (updateError) return json({ error: 'Ride request could not be updated.' }, 503);
  if (!updated) return json({ error: 'Ride request changed before this dispatch update; reload the queue.' }, 409);

  const { error: eventError } = await db.from('kedu_rides_dispatch_events').insert({
    request_id: requestId, event_type: eventType, from_status: current.status, to_status: nextStatus, note,
  });
  if (eventError) return json({ error: 'Ride status changed but the dispatch event could not be recorded.' }, 503);
  return json({ request: updated });
}
