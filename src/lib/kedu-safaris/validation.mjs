export const SAFARIS_SERVICES = Object.freeze([
  'planning', 'flights', 'hotel', 'safari', 'passport', 'visa', 'travelInfo',
]);

const interestOptions = new Set([
  'Wildlife', 'Landscape', 'Culture', 'Family-friendly', 'Photography', 'Rest and relaxation',
]);
const detailLimits = Object.freeze({
  destination: 180,
  departureFrom: 140,
  dates: 120,
  tripType: 40,
  travelers: 2,
  flightType: 30,
  cabin: 40,
  airlinePreference: 100,
  hotelArea: 140,
  roomCount: 20,
  stayType: 50,
  safariLength: 80,
  budget: 100,
  nationality: 80,
  applicationCountry: 80,
  passportRequest: 80,
  applicationStatus: 100,
  transitCountries: 180,
  visaPurpose: 80,
  informationType: 100,
});
const booleanFields = new Set(['destinationFlexible', 'datesFlexible']);
const allowedDetailKeys = new Set([
  ...Object.keys(detailLimits), ...booleanFields, 'interests',
]);
const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function cleanString(value, maxLength, required = false) {
  if (typeof value !== 'string' || value.length > maxLength) return null;
  const cleaned = value.trim();
  if (required && !cleaned) return null;
  return cleaned;
}

function validateDetails(details) {
  if (!details || typeof details !== 'object' || Array.isArray(details)) return null;
  const keys = Object.keys(details);
  if (keys.length > 24 || keys.some((key) => !allowedDetailKeys.has(key))) return null;

  const result = {};
  for (const [key, limit] of Object.entries(detailLimits)) {
    if (details[key] === undefined) continue;
    const value = cleanString(details[key], limit);
    if (value === null) return null;
    if (key === 'travelers' && value && (!/^\d{1,2}$/.test(value) || Number(value) < 1 || Number(value) > 30)) return null;
    result[key] = value;
  }
  for (const key of booleanFields) {
    if (details[key] === undefined) continue;
    if (typeof details[key] !== 'boolean') return null;
    result[key] = details[key];
  }
  if (details.interests !== undefined) {
    if (!Array.isArray(details.interests) || details.interests.length > interestOptions.size
      || details.interests.some((interest) => typeof interest !== 'string' || !interestOptions.has(interest))) return null;
    result.interests = [...new Set(details.interests)];
  }
  return result;
}

export function validateSafarisSubmission(payload) {
  if (!payload || typeof payload !== 'object' || Array.isArray(payload)) {
    return { ok: false, error: 'Please review the enquiry and try again.' };
  }
  const customerName = cleanString(payload.customerName, 100, true);
  if (!customerName) return { ok: false, error: 'Enter your name (up to 100 characters).' };

  let customerEmail = null;
  if (payload.customerEmail !== undefined && payload.customerEmail !== null && payload.customerEmail !== '') {
    customerEmail = cleanString(payload.customerEmail, 254, true);
    if (!customerEmail || !emailPattern.test(customerEmail)) {
      return { ok: false, error: 'Enter a valid email address or leave the field blank.' };
    }
  }

  if (!Array.isArray(payload.services) || payload.services.length < 1 || payload.services.length > SAFARIS_SERVICES.length
    || payload.services.some((service) => !SAFARIS_SERVICES.includes(service))) {
    return { ok: false, error: 'Choose at least one valid type of travel assistance.' };
  }
  const requestedServices = [...new Set(payload.services)];
  if (requestedServices.length !== payload.services.length) {
    return { ok: false, error: 'Please remove duplicate request types and try again.' };
  }
  const enquiryDetails = validateDetails(payload.details);
  if (!enquiryDetails) return { ok: false, error: 'Some enquiry details are invalid or too long. Please review them and try again.' };
  if (payload.consent !== true) return { ok: false, error: 'Consent is required to save this enquiry.' };

  return {
    ok: true,
    data: { customerName, customerEmail, requestedServices, enquiryDetails, consent: true },
  };
}
