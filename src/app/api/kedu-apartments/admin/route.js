import { NextResponse } from 'next/server';
import { getServiceClient } from '@/lib/kwetu-connect/server';
import {
  canManageApartmentFinance,
  canManageApartmentInventory,
  getApartmentAdminContext,
  isApartmentStaff,
  summarizeApartmentOperations,
} from '@/lib/kedu-apartments/server';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const NO_STORE = { 'Cache-Control': 'private, no-store, max-age=0' };
const PAYMENT_ROLES = new Set(['group_admin', 'finance']);
const EXPENSE_CATEGORIES = new Set(['repairs', 'utilities', 'cleaning', 'security', 'supplies', 'staff_pay', 'taxes_fees', 'other']);
const UNIT_TYPES = new Set(['single_room', 'studio_bedsitter']);

function json(data, status = 200) {
  return NextResponse.json(data, { status, headers: NO_STORE });
}

async function staffContext() {
  const context = await getApartmentAdminContext();
  if (!context.configured) return { response: json({ error: 'Admin services are not configured.' }, 503) };
  if (!context.authenticated || !context.user) return { response: json({ error: 'Staff sign-in required.' }, 401) };
  if (!isApartmentStaff(context)) return { response: json({ error: 'Authorized Apartments staff required.' }, 403) };
  return { context };
}

function roleAllowed(context, predicate) {
  return Boolean(predicate(context));
}

function sameOrigin(request) {
  const origin = request.headers.get('origin');
  if (!origin) return false;
  try {
    return new URL(origin).origin === new URL(request.url).origin;
  } catch {
    return false;
  }
}

function int(value, min = 0, max = 1_000_000_000) {
  const number = Number(value);
  return Number.isSafeInteger(number) && number >= min && number <= max ? number : null;
}

function text(value, maxLength) {
  if (typeof value !== 'string') return null;
  const cleaned = value.trim();
  return cleaned.length && cleaned.length <= maxLength ? cleaned : null;
}

function isUuid(value) {
  return typeof value === 'string' && /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(value);
}

function errorMessage(error) {
  if (error?.code === '42501') return 'Your staff role is not authorized for this action.';
  if (error?.code === '23505') return 'A property with that name already exists.';
  if (error?.code === 'P0002') return 'The requested property, room group, booking, or payment is unavailable.';
  if (error?.code === '55000') return error.message || 'The requested change conflicts with current inventory or payment status.';
  return 'The request could not be saved. Check the details and try again.';
}

export async function GET() {
  const { context, response } = await staffContext();
  if (response) return response;
  const db = getServiceClient();
  const financialAccess = canManageApartmentFinance(context);
  const propertyManagerAccess = canManageApartmentInventory(context);
  const monthParts = new Intl.DateTimeFormat('en-CA', { timeZone: 'Africa/Nairobi', year: 'numeric', month: '2-digit' })
    .formatToParts(new Date()).reduce((parts, part) => ({ ...parts, [part.type]: part.value }), {});
  const monthStart = new Date(`${monthParts.year}-${monthParts.month}-01T00:00:00+03:00`).toISOString();

  const [properties, inventory, bookings, payments, expenses, financeSummary, applicants, customerRequests, customerPayments] = await Promise.all([
    db.from('kedu_apartments_properties')
      .select('id, property_name, directions, shared_amenities, is_active, created_at')
      .order('created_at', { ascending: true }).limit(100),
    db.from('kedu_apartments_inventory')
      .select('id, property_id, unit_type, total_units, available_units, occupied_units, monthly_rent_ksh, booking_mode, furnished, nightly_rate_ksh, is_active')
      .order('created_at', { ascending: true }).limit(200),
    db.from('kedu_apartments_bookings')
      .select('id, booking_code, inventory_id, customer_name, customer_phone, customer_email, requested_months, monthly_rent_ksh, booking_status, created_at')
      .order('created_at', { ascending: false }).limit(100),
    financialAccess
      ? db.from('kedu_apartments_payments')
        .select('id, booking_id, receipt_code, amount_ksh, payment_proof, customer_supplied_reference, admin_verified_reference, payment_status, verified_by, verified_at, created_at')
        .order('created_at', { ascending: false }).limit(100)
      : Promise.resolve({ data: [], error: null }),
    financialAccess
      ? db.from('kedu_apartments_expenses')
        .select('id, property_id, expense_category, payee, amount_ksh, description, incurred_on, created_at')
        .order('incurred_on', { ascending: false }).limit(100)
      : Promise.resolve({ data: [], error: null }),
    financialAccess
      ? db.rpc('kedu_apartments_finance_summary', { p_actor: context.user.id, p_month_start: monthStart })
      : Promise.resolve({ data: [], error: null }),
    propertyManagerAccess
      ? db.from('kedu_apartments_customer_profiles')
        .select('id,email,full_name,phone,applicant_status,created_at,reviewed_at')
        .order('created_at', { ascending: false }).limit(200)
      : Promise.resolve({ data: [], error: null }),
    propertyManagerAccess
      ? db.from('kedu_apartments_customer_booking_requests')
        .select('id,request_code,customer_profile_id,inventory_id,stay_type,start_date,end_date,requested_months,rate_ksh,quoted_amount_ksh,request_status,created_at,reviewed_at')
        .order('created_at', { ascending: false }).limit(200)
      : financialAccess
        ? db.from('kedu_apartments_customer_booking_requests')
          .select('id,request_code,customer_profile_id,inventory_id,stay_type,start_date,end_date,requested_months,rate_ksh,quoted_amount_ksh,request_status,created_at,reviewed_at')
          .in('request_status', ['payment_submitted', 'confirmed']).order('created_at', { ascending: false }).limit(200)
        : Promise.resolve({ data: [], error: null }),
    financialAccess
      ? db.from('kedu_apartments_customer_booking_payments')
        .select('id,booking_request_id,amount_ksh,payment_proof,customer_supplied_reference,payment_status,till_number,admin_verified_reference,verified_by,verified_at,receipt_code,created_at')
        .order('created_at', { ascending: false }).limit(200)
      : Promise.resolve({ data: [], error: null }),
  ]);

  const allResults = [properties, inventory, bookings, payments, expenses, financeSummary, applicants, customerRequests, customerPayments];
  if (allResults.some((result) => result.error)) {
    return json({ error: 'Apartments records are unavailable. Confirm the database migration has been applied.' }, 503);
  }

  let customerProfiles = applicants.data || [];
  if (!propertyManagerAccess && financialAccess && customerRequests.data?.length) {
    const profileIds = [...new Set(customerRequests.data.map((request) => request.customer_profile_id))];
    const { data, error } = await db.from('kedu_apartments_customer_profiles')
      .select('id,email,full_name,phone,applicant_status,created_at,reviewed_at')
      .in('id', profileIds).limit(200);
    if (error) return json({ error: 'Apartments payment reconciliation records are unavailable.' }, 503);
    customerProfiles = data || [];
  }

  const verifiedExpenses = expenses.data || [];
  const roomMetrics = summarizeApartmentOperations({ inventory: inventory.data || [] });
  const financial = financeSummary.data?.[0] || {};
  const metrics = {
    totalRooms: roomMetrics.totalRooms,
    availableRooms: roomMetrics.availableRooms,
    occupiedRooms: roomMetrics.occupiedRooms,
    verifiedRevenueKsh: financialAccess ? Number(financial.verified_revenue_ksh || 0) : null,
    monthToDateRevenueKsh: financialAccess ? Number(financial.month_to_date_revenue_ksh || 0) : null,
    recordedExpensesKsh: financialAccess ? Number(financial.recorded_expenses_ksh || 0) : null,
    pendingPaymentChecks: financialAccess ? Number(financial.pending_payment_checks || 0) : null,
  };

  return json({
    staff: { displayName: context.staff.display_name || context.user.email || 'Staff', role: context.staff.role },
    permissions: {
      manageInventory: propertyManagerAccess,
      manageFinance: financialAccess,
      verifyPayments: financialAccess && PAYMENT_ROLES.has(context.staff.role),
      createBookings: propertyManagerAccess,
      reviewApplicants: propertyManagerAccess,
      reviewCustomerRequests: propertyManagerAccess,
    },
    metrics,
    properties: properties.data || [],
    inventory: inventory.data || [],
    bookings: bookings.data || [],
    payments: payments.data || [],
    applicants: customerProfiles,
    customerRequests: customerRequests.data || [],
    customerPayments: customerPayments.data || [],
    expenses: verifiedExpenses,
  });
}

export async function POST(request) {
  if (!sameOrigin(request)) return json({ error: 'Cross-origin requests are not allowed.' }, 403);
  const contentLength = Number(request.headers.get('content-length') || 0);
  if (contentLength > 20_000) return json({ error: 'Request is too large.' }, 413);
  const { context, response } = await staffContext();
  if (response) return response;

  let body;
  try {
    body = await request.json();
  } catch {
    return json({ error: 'Invalid request body.' }, 400);
  }
  if (!body || typeof body !== 'object' || Array.isArray(body)) return json({ error: 'Invalid request body.' }, 400);

  const db = getServiceClient();
  const actorId = context.user.id;
  const action = body.action;
  let result;

  try {
    if (action === 'register_property') {
      if (!roleAllowed(context, canManageApartmentInventory)) return json({ error: 'Property manager or group admin role required.' }, 403);
      const propertyName = text(body.propertyName, 120);
      const directions = text(body.directions, 500);
      const unitType = UNIT_TYPES.has(body.unitType) ? body.unitType : null;
      const units = int(body.units, 0, 100_000);
      const monthlyRent = int(body.monthlyRentKsh, 1, 100_000_000);
      if (!propertyName || !directions || !unitType || units === null || monthlyRent === null) return json({ error: 'Provide a property name, location, room type, non-negative room count, and monthly rent.' }, 400);
      result = await db.rpc('kedu_apartments_register_property', {
        p_actor: actorId,
        p_property_name: propertyName,
        p_directions: directions,
        p_unit_type: unitType,
        p_units: units,
        p_monthly_rent_ksh: monthlyRent,
        p_shared_amenities: Array.isArray(body.sharedAmenities) ? body.sharedAmenities.map((v) => String(v).trim()).filter(Boolean).slice(0, 12) : ['Gated fence', 'Borehole', 'Solar-powered lights'],
      });
    } else if (action === 'update_property') {
      if (!roleAllowed(context, canManageApartmentInventory)) return json({ error: 'Property manager or group admin role required.' }, 403);
      const propertyId = isUuid(body.propertyId) ? body.propertyId : null;
      const propertyName = text(body.propertyName, 120);
      const directions = text(body.directions, 500);
      const rawAmenities = body.sharedAmenities;
      const amenities = Array.isArray(rawAmenities) && rawAmenities.length <= 12
        ? rawAmenities.map((value) => text(value, 80))
        : null;
      if (!propertyId || !propertyName || !directions || !amenities || amenities.some((value) => !value)) {
        return json({ error: 'Provide a property name, location, and up to 12 valid amenities.' }, 400);
      }
      result = await db.rpc('kedu_apartments_update_property', {
        p_actor: actorId,
        p_property_id: propertyId,
        p_property_name: propertyName,
        p_directions: directions,
        p_shared_amenities: amenities,
      });
    } else if (action === 'update_inventory') {
      if (!roleAllowed(context, canManageApartmentInventory)) return json({ error: 'Property manager or group admin role required.' }, 403);
      const inventoryId = isUuid(body.inventoryId) ? body.inventoryId : null;
      const units = int(body.totalUnits, 0, 100_000);
      const monthlyRent = int(body.monthlyRentKsh, 1, 100_000_000);
      if (!inventoryId || units === null || monthlyRent === null) return json({ error: 'Select a room group and enter a valid room count and monthly rent.' }, 400);
      result = await db.rpc('kedu_apartments_update_inventory', {
        p_actor: actorId, p_inventory_id: inventoryId, p_total_units: units, p_monthly_rent_ksh: monthlyRent,
      });
    } else if (action === 'configure_booking_mode') {
      if (!roleAllowed(context, canManageApartmentInventory)) return json({ error: 'Property manager or group admin role required.' }, 403);
      const inventoryId = isUuid(body.inventoryId) ? body.inventoryId : null;
      const bookingMode = body.bookingMode === 'short_stay' || body.bookingMode === 'monthly' ? body.bookingMode : null;
      const furnished = body.furnished === true;
      const nightlyRate = body.nightlyRateKsh === '' || body.nightlyRateKsh == null ? null : int(body.nightlyRateKsh, 1, 100_000_000);
      if (!inventoryId || !bookingMode || (body.nightlyRateKsh != null && body.nightlyRateKsh !== '' && nightlyRate === null)) return json({ error: 'Choose a valid inventory item, booking mode, furnishing status, and nightly rate.' }, 400);
      result = await db.rpc('kedu_apartments_configure_booking_mode', {
        p_actor: actorId, p_inventory_id: inventoryId, p_booking_mode: bookingMode,
        p_furnished: furnished, p_nightly_rate_ksh: nightlyRate,
      });
    } else if (action === 'archive_property' || action === 'archive_inventory') {
      if (!roleAllowed(context, canManageApartmentInventory)) return json({ error: 'Property manager or group admin role required.' }, 403);
      const id = isUuid(body.id) ? body.id : null;
      if (!id) return json({ error: 'A valid property or inventory id is required.' }, 400);
      result = action === 'archive_property'
        ? await db.rpc('kedu_apartments_archive_property', { p_property_id: id, p_actor: actorId })
        : await db.rpc('kedu_apartments_archive_inventory', { p_inventory_id: id, p_actor: actorId });
    } else if (action === 'create_booking') {
      if (!roleAllowed(context, canManageApartmentInventory)) return json({ error: 'Property manager or group admin role required.' }, 403);
      const inventoryId = isUuid(body.inventoryId) ? body.inventoryId : null;
      const customerName = text(body.customerName, 120);
      const customerPhone = text(body.customerPhone, 30);
      const customerEmail = body.customerEmail ? text(body.customerEmail, 254) : null;
      const months = int(body.months, 1, 36);
      if (!inventoryId || !customerName || !customerPhone || (body.customerEmail && !customerEmail) || months === null) return json({ error: 'Provide valid customer, room group, and monthly term details.' }, 400);
      result = await db.rpc('kedu_apartments_create_booking', {
        p_actor: actorId, p_inventory_id: inventoryId, p_customer_name: customerName,
        p_customer_phone: customerPhone, p_customer_email: customerEmail, p_requested_months: months,
      });
    } else if (action === 'record_payment_evidence') {
      if (!roleAllowed(context, canManageApartmentFinance) && !roleAllowed(context, canManageApartmentInventory)) return json({ error: 'Authorized staff role required.' }, 403);
      const bookingId = isUuid(body.bookingId) ? body.bookingId : null;
      const proof = text(body.paymentProof, 2000);
      const customerReference = body.customerReference ? text(body.customerReference, 200) : null;
      if (!bookingId || !proof || (body.customerReference && !customerReference)) return json({ error: 'Provide the booking and payment evidence.' }, 400);
      result = await db.rpc('kedu_apartments_submit_payment_proof', {
        p_actor: actorId, p_booking_id: bookingId, p_payment_proof: proof, p_customer_reference: customerReference,
      });
    } else if (action === 'verify_payment') {
      if (!roleAllowed(context, canManageApartmentFinance)) return json({ error: 'Finance or group admin role required.' }, 403);
      const paymentId = isUuid(body.paymentId) ? body.paymentId : null;
      const tillReference = text(body.tillReference, 200);
      if (!paymentId || !tillReference || body.reconciled !== true) return json({ error: 'Confirm that the matching payment was checked against the Till record and enter its verified receipt reference.' }, 400);
      result = await db.rpc('kedu_apartments_verify_payment', { p_payment_id: paymentId, p_verified_reference: tillReference, p_verified_by: actorId });
    } else if (action === 'review_applicant') {
      if (!roleAllowed(context, canManageApartmentInventory)) return json({ error: 'Property manager or group admin role required.' }, 403);
      const profileId = isUuid(body.profileId) ? body.profileId : null;
      if (!profileId || typeof body.approved !== 'boolean') return json({ error: 'Select a customer application and approve or decline it.' }, 400);
      result = await db.rpc('kedu_apartments_admin_review_applicant', { p_actor: actorId, p_profile_id: profileId, p_approved: body.approved });
    } else if (action === 'review_customer_request') {
      if (!roleAllowed(context, canManageApartmentInventory)) return json({ error: 'Property manager or group admin role required.' }, 403);
      const requestId = isUuid(body.requestId) ? body.requestId : null;
      if (!requestId || typeof body.approved !== 'boolean') return json({ error: 'Select a customer request and approve or decline it.' }, 400);
      result = await db.rpc('kedu_apartments_admin_review_booking_request', { p_actor: actorId, p_request_id: requestId, p_approved: body.approved });
    } else if (action === 'verify_customer_payment') {
      if (!roleAllowed(context, canManageApartmentFinance)) return json({ error: 'Finance or group admin role required.' }, 403);
      const paymentId = isUuid(body.paymentId) ? body.paymentId : null;
      const tillReference = text(body.tillReference, 200);
      if (!paymentId || !tillReference || body.reconciled !== true) return json({ error: 'Check the amount and payment against the Kedu Till statement and enter the verified Till reference.' }, 400);
      result = await db.rpc('kedu_apartments_admin_verify_customer_payment', { p_actor: actorId, p_payment_id: paymentId, p_verified_reference: tillReference });
    } else if (action === 'record_expense') {
      if (!roleAllowed(context, canManageApartmentFinance)) return json({ error: 'Finance or group admin role required.' }, 403);
      const category = EXPENSE_CATEGORIES.has(body.category) ? body.category : null;
      const payee = text(body.payee, 160);
      const description = text(body.description, 2000);
      const amount = int(body.amountKsh, 1, 100_000_000);
      const incurredOn = typeof body.incurredOn === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(body.incurredOn) ? body.incurredOn : null;
      const propertyId = body.propertyId === '' || body.propertyId == null ? null : isUuid(body.propertyId) ? body.propertyId : undefined;
      if (!category || !payee || !description || amount === null || !incurredOn || propertyId === undefined) return json({ error: 'Provide a valid category, payee, amount, description, and date.' }, 400);
      result = await db.rpc('kedu_apartments_record_expense', {
        p_actor: actorId, p_property_id: propertyId, p_category: category, p_payee: payee,
        p_amount_ksh: amount, p_description: description, p_incurred_on: incurredOn,
      });
    } else {
      return json({ error: 'Unknown Apartments operation.' }, 400);
    }
  } catch {
    return json({ error: 'The Apartments service is unavailable. No payment status or inventory change was confirmed.' }, 503);
  }

  if (result.error) return json({ error: errorMessage(result.error) }, result.error.code === '42501' ? 403 : 400);
  return json({ ok: true, result: result.data });
}
