import { NextResponse } from 'next/server';
import { getApartmentsIdentityAdminContext } from '@/lib/kedu-apartments/server';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const NO_STORE = { 'Cache-Control': 'private, no-store, max-age=0' };
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

function json(data, status = 200) {
  return NextResponse.json(data, { status, headers: NO_STORE });
}

function sameOrigin(request) {
  const origin = request.headers.get('origin');
  if (!origin) return false;
  try { return new URL(origin).origin === new URL(request.url).origin; } catch { return false; }
}

function identityError(status) {
  if (status === 'unauthenticated') return json({ error: 'Sign in with Kedu Identity to continue.' }, 401);
  if (status === 'mfa_required') return json({ error: 'Complete your Kedu Identity authenticator check before continuing.' }, 403);
  if (status === 'forbidden') return json({ error: 'Your active Kedu Identity assignment does not grant this Apartments operation.' }, 403);
  return json({ error: 'Apartments operations are temporarily unavailable.' }, 503);
}

function int(value, min = 1, max = 100_000_000) {
  const parsed = typeof value === 'number' || (typeof value === 'string' && value.trim()) ? Number(value) : Number.NaN;
  return Number.isSafeInteger(parsed) && parsed >= min && parsed <= max ? parsed : null;
}

function databaseError(error) {
  if (error?.code === '42501') return { message: 'Your Identity role is not authorized for this action.', status: 403 };
  if (error?.code === 'P0002') return { message: 'The selected application, request, or inventory item is no longer available.', status: 404 };
  if (error?.code === '55000') return { message: 'This change conflicts with current customer requests or inventory availability.', status: 409 };
  if (error?.code === '22023' || error?.code === '22003') return { message: 'Check the selected stay type, furnishing status, and configured price.', status: 400 };
  return { message: 'The Apartments service could not save this change.', status: 503 };
}

async function currentContext() {
  const context = await getApartmentsIdentityAdminContext();
  return context.status === 'ok' ? { context } : { response: identityError(context.status) };
}

export async function GET() {
  const { context, response } = await currentContext();
  if (response) return response;

  const { db, permissions } = context;
  const [properties, inventory, applicants, customerRequests] = await Promise.all([
    db.from('kedu_apartments_properties')
      .select('id,property_name,directions,shared_amenities,is_active,created_at')
      .order('created_at', { ascending: true }).limit(100),
    db.from('kedu_apartments_inventory')
      .select('id,property_id,unit_type,total_units,available_units,occupied_units,monthly_rent_ksh,booking_mode,furnished,nightly_rate_ksh,is_active')
      .order('created_at', { ascending: true }).limit(200),
    permissions.canReviewCustomers
      ? db.from('kedu_apartments_customer_profiles')
        .select('id,email,full_name,phone,applicant_status,created_at,reviewed_at')
        .order('created_at', { ascending: false }).limit(200)
      : Promise.resolve({ data: [], error: null }),
    permissions.canReviewCustomers
      ? db.from('kedu_apartments_customer_booking_requests')
        .select('id,request_code,customer_profile_id,inventory_id,stay_type,start_date,end_date,requested_months,rate_ksh,quoted_amount_ksh,request_status,created_at,reviewed_at')
        .order('created_at', { ascending: false }).limit(200)
      : Promise.resolve({ data: [], error: null }),
  ]);

  if ([properties, inventory, applicants, customerRequests].some((result) => result.error)) {
    return json({ error: 'Apartments records are unavailable. Confirm the customer-journey database migration is present.' }, 503);
  }

  return json({
    staff: {
      displayName: context.principal.displayName || context.principal.email || 'Apartments staff',
      role: context.assignments.map((assignment) => assignment.roleLabel).filter(Boolean).join(', ') || 'Apartments staff',
    },
    permissions: {
      manageInventory: permissions.canManageInventory,
      reviewApplicants: permissions.canReviewCustomers,
      reviewCustomerRequests: permissions.canReviewCustomers,
    },
    properties: properties.data || [],
    inventory: inventory.data || [],
    applicants: applicants.data || [],
    customerRequests: customerRequests.data || [],
  });
}

export async function POST(request) {
  if (!sameOrigin(request)) return json({ error: 'Cross-origin requests are not allowed.' }, 403);
  const contentLength = Number(request.headers.get('content-length') || 0);
  if (contentLength > 20_000) return json({ error: 'Request is too large.' }, 413);

  const { context, response } = await currentContext();
  if (response) return response;
  let body;
  try { body = await request.json(); } catch { return json({ error: 'Invalid request body.' }, 400); }
  if (!body || typeof body !== 'object' || Array.isArray(body)) return json({ error: 'Invalid request body.' }, 400);

  const { db, principal, permissions } = context;
  let result;
  try {
    if (body.action === 'configure_booking_mode') {
      if (!permissions.canManageInventory) return identityError('forbidden');
      const inventoryId = typeof body.inventoryId === 'string' && UUID.test(body.inventoryId) ? body.inventoryId : null;
      const bookingMode = body.bookingMode === 'monthly' || body.bookingMode === 'short_stay' ? body.bookingMode : null;
      const furnished = body.furnished === true;
      const nightlyRate = body.nightlyRateKsh === '' || body.nightlyRateKsh == null ? null : int(body.nightlyRateKsh);
      if (!inventoryId || !bookingMode || (body.nightlyRateKsh != null && body.nightlyRateKsh !== '' && nightlyRate === null)) {
        return json({ error: 'Choose an inventory item, stay type, furnishing status, and valid nightly rate.' }, 400);
      }
      result = await db.rpc('kedu_apartments_configure_booking_mode', {
        p_actor: principal.id,
        p_inventory_id: inventoryId,
        p_booking_mode: bookingMode,
        p_furnished: furnished,
        p_nightly_rate_ksh: nightlyRate,
      });
    } else if (body.action === 'review_applicant') {
      if (!permissions.canReviewCustomers) return identityError('forbidden');
      const profileId = typeof body.profileId === 'string' && UUID.test(body.profileId) ? body.profileId : null;
      if (!profileId || typeof body.approved !== 'boolean') return json({ error: 'Select a customer application and approve or decline it.' }, 400);
      result = await db.rpc('kedu_apartments_admin_review_applicant', {
        p_actor: principal.id,
        p_profile_id: profileId,
        p_approved: body.approved,
      });
    } else if (body.action === 'review_customer_request') {
      if (!permissions.canReviewCustomers) return identityError('forbidden');
      const requestId = typeof body.requestId === 'string' && UUID.test(body.requestId) ? body.requestId : null;
      if (!requestId || typeof body.approved !== 'boolean') return json({ error: 'Select a customer request and approve or decline it.' }, 400);
      result = await db.rpc('kedu_apartments_admin_review_booking_request', {
        p_actor: principal.id,
        p_request_id: requestId,
        p_approved: body.approved,
      });
    } else {
      return json({ error: 'This legacy or unsupported Apartments action is not available in the Kedu Identity dashboard.' }, 403);
    }
  } catch {
    return json({ error: 'The Apartments service is unavailable. No payment, booking, or inventory change was confirmed.' }, 503);
  }

  if (result.error) {
    const mapped = databaseError(result.error);
    return json({ error: mapped.message }, mapped.status);
  }
  return json({ ok: true, result: result.data });
}
