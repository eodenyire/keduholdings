import 'server-only';

import { NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';
import { validateLogisticsSubmission } from '@/lib/kedu-logistics/validation.mjs';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

function getDatabaseClient() {
  const url = process.env.KEDU_LOGISTICS_SUPABASE_URL?.trim();
  const key = process.env.KEDU_LOGISTICS_SUPABASE_PUBLISHABLE_KEY?.trim();
  if (!url || !key) return null;
  return createClient(url, key, {
    auth: { autoRefreshToken: false, persistSession: false },
    global: { headers: { 'x-application-name': 'kedu-logistics-intake' } },
  });
}

export async function POST(request) {
  const contentLength = Number(request.headers.get('content-length') || 0);
  if (contentLength > 20_000) {
    return NextResponse.json({ error: 'The request is too large. Shorten the details and try again.' }, { status: 413 });
  }

  let payload;
  try {
    payload = await request.json();
  } catch {
    return NextResponse.json({ error: 'The request could not be read. Please try again.' }, { status: 400 });
  }

  const validated = validateLogisticsSubmission(payload);
  if (!validated.ok) return NextResponse.json({ error: validated.error }, { status: 400 });

  const database = getDatabaseClient();
  if (!database) {
    return NextResponse.json({ error: 'Online request saving is temporarily unavailable. Please call or WhatsApp Kedu directly.' }, { status: 503 });
  }

  const { data: requestReference, error } = await database.rpc('submit_kedu_logistics_request', {
    p_request_type: validated.data.requestType,
    p_vehicle_category: validated.data.vehicleCategory,
    p_customer_name: validated.data.customerName,
    p_customer_phone: validated.data.customerPhone,
    p_pickup_location: validated.data.pickupLocation,
    p_destination: validated.data.destination,
    p_preferred_date: validated.data.preferredDate,
    p_preferred_time: validated.data.preferredTime,
    p_load_details: validated.data.loadDetails,
    p_notes: validated.data.notes,
    p_consent: validated.data.consent,
  });

  if (error || typeof requestReference !== 'string' || !requestReference.startsWith('KL-')) {
    console.error('Kedu Logistics request storage failed:', error?.code || 'invalid-rpc-result');
    return NextResponse.json({ error: 'We could not save your request just now. Please try again or contact Kedu directly.' }, { status: 503 });
  }

  return NextResponse.json({ requestReference }, {
    status: 201,
    headers: { 'Cache-Control': 'no-store' },
  });
}
