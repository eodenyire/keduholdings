export const KEDU_TECHNOLOGIES_DIVISIONS = Object.freeze([
  'Software engineering & application development',
  'Artificial intelligence & automation',
  'Cloud, infrastructure & platform engineering',
  'Cybersecurity & information security',
  'Data engineering, analytics & data science',
  'Networking & telecommunications',
  'Digital experiences & web solutions',
  'IT support & managed technology services',
  'Technology consulting & digital transformation',
  'Technology training & capacity building',
]);

export const KEDU_TECHNOLOGIES_REQUEST_TYPES = Object.freeze([
  'Digital product or package',
  'Professional service',
  'Recurring subscription',
  'Hardware procurement',
  'Consultation or advice',
  'Support for an existing project',
]);

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const phonePattern = /^[+0-9().\s-]+$/;
const allowedKeys = new Set([
  'name', 'organisation', 'phone', 'email', 'requestType', 'division',
  'preferredWindow', 'details', 'consent', 'website',
]);

function cleanString(value, maxLength, { required = false } = {}) {
  if (typeof value !== 'string' || value.length > maxLength) return null;
  const cleaned = value.trim();
  if (required && !cleaned) return null;
  return cleaned;
}

export function validateTechnologiesSubmission(payload) {
  if (!payload || typeof payload !== 'object' || Array.isArray(payload)) {
    return { ok: false, error: 'Please review the enquiry and try again.' };
  }
  if (Object.keys(payload).some((key) => !allowedKeys.has(key))) {
    return { ok: false, error: 'The enquiry contains an unsupported field. Please review it and try again.' };
  }

  const customerName = cleanString(payload.name, 100, { required: true });
  if (!customerName) return { ok: false, error: 'Enter your name (up to 100 characters).' };

  const organisation = cleanString(payload.organisation ?? '', 120);
  if (organisation === null) return { ok: false, error: 'Organisation must be no more than 120 characters.' };

  const customerPhone = cleanString(payload.phone, 30, { required: true });
  const phoneDigits = customerPhone?.replace(/\D/g, '') || '';
  if (!customerPhone || !phonePattern.test(customerPhone) || phoneDigits.length < 7 || phoneDigits.length > 15) {
    return { ok: false, error: 'Enter a valid contact phone number.' };
  }

  let customerEmail = null;
  if (payload.email !== undefined && payload.email !== null && payload.email !== '') {
    customerEmail = cleanString(payload.email, 254, { required: true });
    if (!customerEmail || !emailPattern.test(customerEmail)) {
      return { ok: false, error: 'Enter a valid email address or leave the field blank.' };
    }
  }

  const requestType = cleanString(payload.requestType, 60, { required: true });
  if (!KEDU_TECHNOLOGIES_REQUEST_TYPES.includes(requestType)) {
    return { ok: false, error: 'Choose a valid enquiry type.' };
  }

  const serviceDivision = cleanString(payload.division, 100, { required: true });
  if (!KEDU_TECHNOLOGIES_DIVISIONS.includes(serviceDivision)) {
    return { ok: false, error: 'Choose one of the listed service divisions.' };
  }

  const preferredWindow = cleanString(payload.preferredWindow ?? '', 100);
  if (preferredWindow === null) return { ok: false, error: 'Preferred consultation time must be no more than 100 characters.' };

  const requestDetails = cleanString(payload.details, 1200, { required: true });
  if (!requestDetails) return { ok: false, error: 'Describe what you need (up to 1,200 characters).' };

  if (payload.consent !== true) {
    return { ok: false, error: 'Consent is required to save this enquiry.' };
  }

  const honeypot = cleanString(payload.website ?? '', 200);
  if (honeypot === null) return { ok: false, error: 'Please review the enquiry and try again.' };

  return {
    ok: true,
    data: {
      customerName,
      organisation,
      customerPhone,
      customerEmail,
      requestType,
      serviceDivision,
      preferredWindow,
      requestDetails,
      consent: true,
      honeypot,
    },
  };
}
