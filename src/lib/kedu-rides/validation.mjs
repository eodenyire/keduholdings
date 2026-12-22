const RIDE_MODES = new Set(['car', 'boda', 'seat', 'van']);
const REQUEST_MODES = new Set(['demo', 'customer']);

function text(value, max, required = true) {
  if (typeof value !== 'string') return required ? null : '';
  const result = value.trim();
  if (!required && result === '') return '';
  return result.length >= (required ? 1 : 0) && result.length <= max ? result : null;
}

export function normalizeKenyanPhone(value) {
  const digits = String(value || '').replace(/\D/g, '');
  const normalized = digits.startsWith('0') ? `254${digits.slice(1)}` : digits.startsWith('254') ? digits : '';
  return /^254[17]\d{8}$/.test(normalized) ? normalized : null;
}

export function validateRideRequest(input) {
  if (!input || typeof input !== 'object' || Array.isArray(input)) return { ok: false, error: 'Invalid ride request.' };
  const requestMode = REQUEST_MODES.has(input.requestMode) ? input.requestMode : 'customer';
  const customerName = text(input.customerName, 120);
  const customerPhone = normalizeKenyanPhone(input.customerPhone);
  const customerEmail = input.customerEmail ? text(input.customerEmail, 254) : '';
  const origin = text(input.origin, 120);
  const destination = text(input.destination, 120);
  const pickupNote = text(input.pickupNote, 240, false);
  const dropoffNote = text(input.dropoffNote, 240, false);
  const rideMode = RIDE_MODES.has(input.rideMode) ? input.rideMode : null;
  const passengers = Number(input.passengers);
  const fareQuoteKes = input.fareQuoteKes == null || input.fareQuoteKes === '' ? null : Number(input.fareQuoteKes);
  const requestedFor = input.requestedFor == null || input.requestedFor === '' ? null : String(input.requestedFor);

  if (!customerName || !customerPhone || !origin || !destination || pickupNote === null || dropoffNote === null || !rideMode) return { ok: false, error: 'Provide valid rider, route, notes, and ride type details.' };
  if (customerEmail === null) return { ok: false, error: 'Enter a valid email address or leave it blank.' };
  if (!Number.isInteger(passengers) || passengers < 1 || passengers > 50) return { ok: false, error: 'Passengers must be a whole number between 1 and 50.' };
  if (fareQuoteKes !== null && (!Number.isInteger(fareQuoteKes) || fareQuoteKes <= 0)) return { ok: false, error: 'Fare quote must be a positive whole number.' };
  if (requestedFor !== null && (Number.isNaN(Date.parse(requestedFor)) || requestedFor.length > 60)) return { ok: false, error: 'Choose a valid requested date and time.' };
  if (input.consent !== true) return { ok: false, error: 'Consent is required before saving a ride request.' };

  return { ok: true, data: { requestMode, customerName, customerPhone, customerEmail: customerEmail || null, origin, destination, pickupNote, dropoffNote, rideMode, passengers, fareQuoteKes, requestedFor, consent: true } };
}
