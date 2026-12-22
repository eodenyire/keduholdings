import { NextResponse } from 'next/server';
import { databaseReady, getServiceClient } from '@/lib/kwetu-connect/server';
import { validateRideRequest } from '@/lib/kedu-rides/validation.mjs';
import { getRideAuthContext } from '@/lib/kedu-rides/server';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const NO_STORE = { 'Cache-Control': 'no-store' };

export async function POST(request) {
  if (!databaseReady()) return NextResponse.json({ error: 'Ride request saving is not configured.' }, { status: 503, headers: NO_STORE });
  const length = Number(request.headers.get('content-length') || 0);
  if (length > 20_000) return NextResponse.json({ error: 'The ride request is too large.' }, { status: 413, headers: NO_STORE });

  let body;
  try { body = await request.json(); } catch { return NextResponse.json({ error: 'Invalid ride request.' }, { status: 400, headers: NO_STORE }); }
  const validated = validateRideRequest(body);
  if (!validated.ok) return NextResponse.json({ error: validated.error }, { status: 400, headers: NO_STORE });
  const auth = await getRideAuthContext();
  if (validated.data.requestMode === 'customer' && (!auth.user || auth.profile?.role !== 'rider')) {
    return NextResponse.json({ error: 'Sign in as a rider before requesting a live trip.' }, { status: 401, headers: NO_STORE });
  }

  const { data, error } = await getServiceClient().from('kedu_rides_requests').insert({
    request_mode: validated.data.requestMode,
    rider_user_id: validated.data.requestMode === 'customer' ? auth.user.id : null,
    customer_name: validated.data.customerName,
    customer_phone: validated.data.customerPhone,
    customer_email: validated.data.customerEmail,
    origin: validated.data.origin,
    destination: validated.data.destination,
    pickup_note: validated.data.pickupNote,
    dropoff_note: validated.data.dropoffNote,
    ride_mode: validated.data.rideMode,
    passengers: validated.data.passengers,
    fare_quote_kes: validated.data.fareQuoteKes,
    requested_for: validated.data.requestedFor,
    consent: true,
    source: validated.data.requestMode === 'demo' ? 'website_demo' : 'website',
  }).select('id, request_reference, status, dispatch_status, created_at').single();

  if (error || !data) {
    console.error('Kedu Rides request storage failed:', error?.code || 'unknown');
    return NextResponse.json({ error: 'We could not save the ride request. Please try again.' }, { status: 503, headers: NO_STORE });
  }
  if (validated.data.requestMode === 'customer') {
    const { error: tripError } = await getServiceClient().from('kedu_rides_trips').insert({ request_id: data.id, rider_user_id: auth.user.id, fare_final_kes: validated.data.fareQuoteKes });
    if (tripError) console.error('Kedu Rides trip creation failed:', tripError.message);
  }
  return NextResponse.json({ request: data }, { status: 201, headers: NO_STORE });
}
