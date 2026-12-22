const PAGE_WIDTH = 595.28;
const PAGE_HEIGHT = 841.89;

function pick(booking, keys) {
  for (const key of keys) {
    const value = booking[key];
    if (value !== undefined && value !== null && String(value).trim() !== '') return String(value).trim();
  }
  return '';
}

function pdfText(value) {
  // Built-in PDF fonts use WinAnsi; keep output predictable by replacing non-ASCII.
  const ascii = String(value).replace(/[^\x20-\x7E]/g, '?');
  return ascii.replace(/\\/g, '\\\\').replace(/\(/g, '\\(').replace(/\)/g, '\\)');
}

function text(x, y, value, size = 10, color = '0.16 0.20 0.24', font = 'F1') {
  return `BT /${font} ${size} Tf ${color} rg 1 0 0 1 ${x} ${y} Tm (${pdfText(value)}) Tj ET\n`;
}

function money(value) {
  const numeric = typeof value === 'number' ? value : Number(String(value).replace(/,/g, ''));
  if (Number.isFinite(numeric) && String(value).trim() !== '') return numeric.toLocaleString('en-US', { maximumFractionDigits: 2 });
  return String(value).trim();
}

/** Build a one-page Kedu Apartments booking slip PDF. */
export function buildBookingSlipPdf(booking) {
  if (!booking || typeof booking !== 'object' || Array.isArray(booking)) {
    throw new TypeError('Booking must be an object with slipNumber, bookingReference, customer, property/unit, date, term, amount, and issueDate.');
  }
  const fields = {
    slipNumber: pick(booking, ['slipNumber', 'slipNo', 'number']),
    bookingReference: pick(booking, ['bookingReference', 'reference', 'bookingRef']),
    customer: pick(booking, ['customerName', 'customer', 'tenantName', 'name']),
    property: pick(booking, ['propertyUnit', 'propertyAndUnit', 'propertyName', 'property', 'unit']),
    date: pick(booking, ['date', 'bookingDate', 'startDate']),
    term: pick(booking, ['term', 'bookingTerm', 'duration']),
    amount: pick(booking, ['agreedAmount', 'amount', 'totalAmount', 'rentAmount']),
    issueDate: pick(booking, ['issueDate', 'issuedAt']),
  };
  const missing = Object.entries(fields).filter(([, value]) => value === '').map(([key]) => key);
  if (missing.length) throw new TypeError(`Missing required booking field${missing.length > 1 ? 's' : ''}: ${missing.join(', ')}.`);

  const c = [];
  // Header and the site's navy square K mark, drawn entirely with PDF vectors.
  c.push('0.04 0.30 0.27 rg 0 0 595.28 841.89 re f\n');
  c.push('0.06 0.10 0.15 rg 48 760 42 42 re f\n');
  c.push(text(59, 769, 'K', 28, '1 1 1', 'F2'));
  c.push(text(119, 789, 'KEDU HOLDINGS', 15, '1 1 1', 'F2'));
  c.push(text(119, 770, 'KEDU APARTMENTS', 10, '0.83 0.91 0.67', 'F2'));
  c.push(text(410, 787, 'BOOKING SLIP', 12, '1 1 1', 'F2'));
  c.push(text(410, 769, `Slip no. ${fields.slipNumber}`, 9, '1 1 1'));

  c.push('0.79 0.88 0.31 rg 48 735 499 2 re f\n');
  c.push(text(48, 711, `Booking reference: ${fields.bookingReference}`, 11, '0.04 0.30 0.27', 'F2'));
  c.push(text(48, 679, 'CUSTOMER', 8, '0.37 0.43 0.43', 'F2'));
  c.push(text(48, 661, fields.customer, 13, '0.12 0.17 0.17', 'F2'));
  c.push(text(48, 625, 'PROPERTY / UNIT', 8, '0.37 0.43 0.43', 'F2'));
  c.push(text(48, 607, fields.property, 12, '0.12 0.17 0.17', 'F2'));

  c.push('0.92 0.96 0.94 rg 48 518 499 62 re f\n');
  c.push(text(64, 559, 'BOOKING DATE', 8, '0.37 0.43 0.43', 'F2'));
  c.push(text(64, 538, fields.date, 11, '0.12 0.17 0.17', 'F2'));
  c.push(text(300, 559, 'TERM', 8, '0.37 0.43 0.43', 'F2'));
  c.push(text(300, 538, fields.term, 11, '0.12 0.17 0.17', 'F2'));
  c.push(text(48, 486, 'AGREED AMOUNT', 8, '0.37 0.43 0.43', 'F2'));
  c.push(text(48, 455, `KSh ${money(fields.amount)}`, 22, '0.04 0.30 0.27', 'F2'));

  c.push('0.99 0.96 0.88 rg 48 306 499 119 re f\n');
  c.push(text(64, 402, 'PAYMENT INSTRUCTIONS', 10, '0.48 0.31 0.07', 'F2'));
  c.push(text(64, 378, 'Please pay via M-PESA Till 155684.', 11, '0.16 0.20 0.24', 'F2'));
  c.push(text(64, 358, 'Payment remains pending until an authorized admin manually', 9, '0.16 0.20 0.24'));
  c.push(text(64, 343, 'verifies the M-PESA receipt. This is not a paid receipt.', 9, '0.16 0.20 0.24', 'F2'));
  c.push(text(64, 325, 'Kedu must confirm availability; this slip does not reserve a', 8, '0.16 0.20 0.24'));
  c.push(text(64, 311, 'specific room or confirm a tenancy.', 8, '0.16 0.20 0.24', 'F2'));

  c.push(text(48, 281, `Issue date: ${fields.issueDate}`, 9, '0.37 0.43 0.43'));
  c.push('0.82 0.86 0.85 RG 48 261 m 547 261 l S\n');
  c.push(text(48, 241, 'CONTACT KEDU APARTMENTS', 9, '0.04 0.30 0.27', 'F2'));
  c.push(text(48, 221, 'Mobile: 0115 036 535', 10));
  c.push(text(48, 203, 'Email: booking@keduholdings.com', 10));
  c.push(text(48, 185, 'M-PESA Till: 155684', 10));
  c.push(text(48, 69, 'KEDU HOLDINGS  |  KEDU APARTMENTS', 8, '0.47 0.54 0.52', 'F2'));
  c.push(text(414, 69, 'Booking slip - payment pending', 8, '0.47 0.54 0.52'));
  const stream = c.join('');

  const objects = [
    '<< /Type /Catalog /Pages 2 0 R >>',
    '<< /Type /Pages /Kids [3 0 R] /Count 1 >>',
    `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${PAGE_WIDTH} ${PAGE_HEIGHT}] /Resources << /Font << /F1 4 0 R /F2 5 0 R >> >> /Contents 6 0 R >>`,
    '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>',
    '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>',
    `<< /Length ${Buffer.byteLength(stream, 'ascii')} >>\nstream\n${stream}endstream`,
  ];
  let pdf = '%PDF-1.4\n%Kedu booking slip\n';
  const offsets = [0];
  for (let i = 0; i < objects.length; i += 1) {
    offsets.push(Buffer.byteLength(pdf, 'ascii'));
    pdf += `${i + 1} 0 obj\n${objects[i]}\nendobj\n`;
  }
  const xrefOffset = Buffer.byteLength(pdf, 'ascii');
  pdf += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
  for (const offset of offsets.slice(1)) pdf += `${String(offset).padStart(10, '0')} 00000 n \n`;
  pdf += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF\n`;
  return Buffer.from(pdf, 'ascii');
}
