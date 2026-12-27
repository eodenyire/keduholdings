import { NextResponse } from 'next/server';
import { getApartmentsCustomerContext } from '@/lib/kedu-apartments/customer-auth';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const HEADERS = { 'Cache-Control': 'private, no-store, max-age=0', 'Referrer-Policy': 'no-referrer' };
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const DATE = /^\d{4}-\d{2}-\d{2}$/;
function json(data, status = 200) { return NextResponse.json(data, { status, headers: HEADERS }); }
function sameOrigin(request) {
  const origin = request.headers.get('origin');
  if (!origin) return false;
  try { return new URL(origin).origin === new URL(request.url).origin; } catch { return false; }
}
function clean(value, max) { return typeof value === 'string' && value.trim().length <= max ? value.trim() : ''; }
function authResponse(status) {
  if (status === 'unauthenticated') return json({ status, error: 'Sign in to Kedu Identity to continue.' }, 401);
  if (status === 'verification_required') return json({ status, error: 'Confirm your email address before continuing.' }, 403);
  if (status === 'mfa_required') return json({ status, error: 'Complete your Kedu Identity authenticator check before continuing.' }, 403);
  return json({ status, error: 'The Apartments customer service is unavailable.' }, 503);
}
function databaseError(error) {
  if (error?.code === '42501') return 'Your customer application must be approved before you can request a room.';
  if (error?.code === '55000') return error.message || 'This request cannot be completed in its current state.';
  if (error?.code === 'P0002') return 'The selected listing or request is no longer available.';
  if (error?.code === '22023') return error.message || 'Check the request details and try again.';
  return 'The request could not be saved. No payment or booking was confirmed.';
}

export async function GET() {
  const context = await getApartmentsCustomerContext();
  if (context.status !== 'ok') return authResponse(context.status);
  try {
    const { data: profile, error: profileError } = await context.db.from('kedu_apartments_customer_profiles')
      .select('id,email,full_name,phone,applicant_status,created_at,reviewed_at')
      .eq('identity_auth_user_id', context.user.id).maybeSingle();
    if (profileError) return authResponse('unavailable');
    if (!profile) return json({ status: 'ok', profile: null, requests: [] });
    const { data: requests, error: requestError } = await context.db.from('kedu_apartments_customer_booking_requests')
      .select('id,request_code,inventory_id,stay_type,start_date,end_date,requested_months,rate_ksh,quoted_amount_ksh,request_status,created_at,reviewed_at')
      .eq('customer_profile_id', profile.id).order('created_at', { ascending: false }).limit(50);
    if (requestError) return authResponse('unavailable');
    const requestIds = (requests || []).map((request) => request.id);
    const inventoryIds = [...new Set((requests || []).map((request) => request.inventory_id))];
    const [{ data: payments, error: paymentError }, { data: inventory, error: inventoryError }] = await Promise.all([
      requestIds.length ? context.db.from('kedu_apartments_customer_booking_payments')
        .select('id,booking_request_id,amount_ksh,payment_proof,customer_supplied_reference,payment_status,till_number,admin_verified_reference,verified_at,receipt_code,created_at')
        .in('booking_request_id', requestIds).limit(50) : Promise.resolve({ data: [], error: null }),
      inventoryIds.length ? context.db.from('kedu_apartments_inventory')
        .select('id,property_id,unit_type,booking_mode').in('id', inventoryIds).limit(100) : Promise.resolve({ data: [], error: null }),
    ]);
    if (paymentError || inventoryError) return authResponse('unavailable');
    const propertyIds = [...new Set((inventory || []).map((item) => item.property_id))];
    const { data: properties, error: propertyError } = propertyIds.length
      ? await context.db.from('kedu_apartments_properties').select('id,property_name').in('id', propertyIds).limit(100)
      : { data: [], error: null };
    if (propertyError) return authResponse('unavailable');
    const paymentByRequest = new Map((payments || []).map((payment) => [payment.booking_request_id, payment]));
    const inventoryById = new Map((inventory || []).map((item) => [item.id, item]));
    const propertyById = new Map((properties || []).map((property) => [property.id, property]));
    return json({
      status: 'ok',
      profile,
      requests: (requests || []).map((request) => {
        const item = inventoryById.get(request.inventory_id);
        return {
          ...request,
          property_name: propertyById.get(item?.property_id)?.property_name || 'Kedu Apartments',
          unit_type: item?.unit_type || null,
          payment: paymentByRequest.get(request.id) || null,
        };
      }),
    });
  } catch {
    return authResponse('unavailable');
  }
}

export async function POST(request) {
  if (!sameOrigin(request)) return json({ error: 'Cross-origin requests are not allowed.' }, 403);
  const contentLength = Number(request.headers.get('content-length') || 0);
  if (contentLength > 12_000) return json({ error: 'Request is too large.' }, 413);
  const context = await getApartmentsCustomerContext();
  if (context.status !== 'ok') return authResponse(context.status);
  let body;
  try { body = await request.json(); } catch { return json({ error: 'Invalid request body.' }, 400); }
  if (!body || typeof body !== 'object' || Array.isArray(body)) return json({ error: 'Invalid request body.' }, 400);

  try {
    let result;
    if (body.action === 'apply') {
      const name = clean(body.fullName, 160);
      const phone = clean(body.phone, 30);
      if (name.length < 1 || phone.length < 7) return json({ error: 'Enter your name and a reachable phone number.' }, 400);
      result = await context.db.rpc('kedu_apartments_customer_submit_profile', {
        p_identity_auth_user_id: context.user.id, p_email: context.user.email, p_full_name: name, p_phone: phone,
      });
    } else if (body.action === 'create_request') {
      const inventoryId = typeof body.inventoryId === 'string' && UUID.test(body.inventoryId) ? body.inventoryId : null;
      const stayType = body.stayType === 'short_stay' || body.stayType === 'monthly' ? body.stayType : null;
      const startDate = typeof body.startDate === 'string' && DATE.test(body.startDate) ? body.startDate : null;
      const endDate = typeof body.endDate === 'string' && DATE.test(body.endDate) ? body.endDate : null;
      const months = body.months === null || body.months === '' ? null : Number(body.months);
      if (!inventoryId || !stayType || !startDate || !endDate || (months !== null && (!Number.isSafeInteger(months) || months < 1 || months > 36))) return json({ error: 'Select a listing and enter valid stay dates or rental term.' }, 400);
      result = await context.db.rpc('kedu_apartments_customer_create_request', {
        p_identity_auth_user_id: context.user.id, p_inventory_id: inventoryId, p_stay_type: stayType,
        p_start_date: startDate, p_end_date: endDate, p_requested_months: months,
      });
    } else if (body.action === 'submit_payment') {
      const requestId = typeof body.requestId === 'string' && UUID.test(body.requestId) ? body.requestId : null;
      const proof = clean(body.paymentProof, 2000);
      const reference = body.customerReference ? clean(body.customerReference, 200) : null;
      if (!requestId || proof.length < 1 || (body.customerReference && !reference)) return json({ error: 'Enter the payment evidence and optional customer-supplied reference.' }, 400);
      result = await context.db.rpc('kedu_apartments_customer_submit_payment', {
        p_identity_auth_user_id: context.user.id, p_request_id: requestId, p_payment_proof: proof, p_customer_reference: reference,
      });
    } else {
      return json({ error: 'Unknown customer operation.' }, 400);
    }
    if (result.error) return json({ error: databaseError(result.error) }, result.error.code === '42501' ? 403 : 400);
    return json({ ok: true, result: result.data });
  } catch {
    return json({ error: 'The Apartments customer service is unavailable. No booking or payment status was confirmed.' }, 503);
  }
}
