import { NextResponse } from 'next/server';
import { getServiceClient } from '@/lib/kwetu-connect/server';
import { buildBookingSlipPdf } from '@/lib/kedu-apartments/booking-slip-pdf.mjs';
import { canManageApartmentInventory, getApartmentAdminContext, isApartmentStaff } from '@/lib/kedu-apartments/server';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const jsonError = (message, status) => NextResponse.json({ error: message }, { status, headers: { 'Cache-Control': 'private, no-store' } });
const unitLabels = { single_room: 'Single room', studio_bedsitter: 'Studio bedsitter' };

export async function GET(_request, { params }) {
  const context = await getApartmentAdminContext();
  if (!context.configured) return jsonError('Admin services are not configured.', 503);
  if (!context.authenticated) return jsonError('Staff sign-in required.', 401);
  if (!isApartmentStaff(context) || !canManageApartmentInventory(context)) return jsonError('Property manager or group admin access required.', 403);

  const { bookingId } = await params;
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(bookingId || '')) return jsonError('Booking not found.', 404);

  const db = getServiceClient();
  const { data: booking, error: bookingError } = await db
    .from('kedu_apartments_bookings')
    .select('id, booking_code, inventory_id, customer_name, requested_months, monthly_rent_ksh, booking_status, created_at')
    .eq('id', bookingId)
    .maybeSingle();
  if (bookingError) return jsonError('Booking data is unavailable. Confirm the database migration has been applied.', 503);
  if (!booking) return jsonError('Booking not found.', 404);
  if (booking.booking_status !== 'pending_payment') return jsonError('This booking is no longer pending. Use the verified-payment receipt workflow instead.', 409);

  const { data: inventory, error: inventoryError } = await db
    .from('kedu_apartments_inventory')
    .select('id, property_id, unit_type')
    .eq('id', booking.inventory_id)
    .maybeSingle();
  if (inventoryError || !inventory) return jsonError('Room group is unavailable.', 503);
  const { data: property, error: propertyError } = await db
    .from('kedu_apartments_properties')
    .select('property_name, directions')
    .eq('id', inventory.property_id)
    .maybeSingle();
  if (propertyError || !property) return jsonError('Property record is unavailable.', 503);

  let pdf;
  try {
    const createdDate = new Intl.DateTimeFormat('en-GB', { dateStyle: 'medium', timeZone: 'Africa/Nairobi' }).format(new Date(booking.created_at));
    const issueDate = new Intl.DateTimeFormat('en-CA', { timeZone: 'Africa/Nairobi', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());
    pdf = buildBookingSlipPdf({
      slipNumber: booking.booking_code,
      bookingReference: booking.booking_code,
      customerName: booking.customer_name,
      propertyUnit: `${property.property_name} - ${unitLabels[inventory.unit_type] || inventory.unit_type} (unit assignment to be confirmed)`,
      date: createdDate,
      term: `${booking.requested_months} month${booking.requested_months === 1 ? '' : 's'}`,
      agreedAmount: Number(booking.monthly_rent_ksh) * Number(booking.requested_months),
      issueDate,
    });
  } catch {
    return jsonError('The booking slip could not be generated.', 500);
  }

  const safeCode = booking.booking_code.replace(/[^A-Z0-9-]/g, '');
  return new Response(pdf, {
    headers: {
      'Content-Type': 'application/pdf',
      'Content-Disposition': `attachment; filename="kedu-apartments-booking-${safeCode}.pdf"`,
      'Cache-Control': 'private, no-store, max-age=0',
      'X-Content-Type-Options': 'nosniff',
    },
  });
}
