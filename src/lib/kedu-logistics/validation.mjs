const requestTypes = new Set([
  'Transport / delivery order request',
  'Vehicle hire request',
  'Price and availability enquiry',
]);

const vehicleCategories = new Set(['tractor-trailer', 'isuzu-frr', 'tuk-tuk', 'double-cab']);

function boundedText(value, maxLength) {
  if (typeof value !== 'string') return null;
  const normalized = value.trim();
  if (!normalized || normalized.length > maxLength) return null;
  return normalized;
}

function isValidIsoDate(value) {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (!match) return false;
  const [, yearText, monthText, dayText] = match;
  const year = Number(yearText);
  const month = Number(monthText);
  const day = Number(dayText);
  const date = new Date(Date.UTC(year, month - 1, day));
  return date.getUTCFullYear() === year && date.getUTCMonth() === month - 1 && date.getUTCDate() === day;
}

function isValidTime(value) {
  return /^(?:[01]\d|2[0-3]):[0-5]\d$/.test(value);
}

export function normalizeKenyanMobile(value) {
  const digits = String(value ?? '').replace(/\D/g, '');
  if (/^0[17]\d{8}$/.test(digits)) return `254${digits.slice(1)}`;
  if (/^254[17]\d{8}$/.test(digits)) return digits;
  if (/^[17]\d{8}$/.test(digits)) return `254${digits}`;
  return null;
}

export function validateLogisticsSubmission(input) {
  if (!input || typeof input !== 'object' || Array.isArray(input)) {
    return { ok: false, error: 'Enter your request details and try again.' };
  }

  const requestType = boundedText(input.requestType, 60);
  const vehicleCategory = boundedText(input.vehicleCategory, 30);
  const customerName = boundedText(input.name, 100);
  const customerPhone = normalizeKenyanMobile(input.phone);
  const pickupLocation = boundedText(input.pickup, 160);
  const destination = boundedText(input.destination, 160);
  const loadDetails = typeof input.loadDetails === 'string' ? input.loadDetails.trim() : '';
  const notes = typeof input.notes === 'string' ? input.notes.trim() : '';
  const rawDate = input.preferredDate ?? '';
  const dateText = typeof rawDate === 'string' ? rawDate.trim() : '';
  const rawTime = input.preferredTime ?? '';
  const timeText = typeof rawTime === 'string' ? rawTime.trim() : '';
  const invalidDate = rawDate !== '' && (typeof rawDate !== 'string' || !isValidIsoDate(dateText));
  const invalidTime = rawTime !== '' && (typeof rawTime !== 'string' || !isValidTime(timeText));
  const preferredDate = dateText && !invalidDate ? dateText : null;
  const preferredTime = timeText && !invalidTime ? timeText : null;

  if (!requestTypes.has(requestType) || !vehicleCategories.has(vehicleCategory) || !customerName || !customerPhone || !pickupLocation || !destination || input.consent !== true || invalidDate || invalidTime || loadDetails.length > 800 || notes.length > 800) {
    return { ok: false, error: 'Check the required fields, phone number and storage consent, then try again.' };
  }

  return {
    ok: true,
    data: {
      requestType,
      vehicleCategory,
      customerName,
      customerPhone,
      pickupLocation,
      destination,
      preferredDate,
      preferredTime,
      loadDetails,
      notes,
      consent: true,
    },
  };
}
