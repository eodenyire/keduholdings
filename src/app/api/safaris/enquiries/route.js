import 'server-only';

import { NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';
import { validateSafarisSubmission } from '@/lib/kedu-safaris/validation.mjs';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
const MAX_BODY_BYTES = 20_000;

function getDatabaseClient() {
  const url = process.env.KEDU_LOGISTICS_SUPABASE_URL?.trim();
  const key = process.env.KEDU_LOGISTICS_SUPABASE_PUBLISHABLE_KEY?.trim();
  if (!url || !key) return null;
  return createClient(url, key, {
    auth: { autoRefreshToken: false, persistSession: false },
    global: { headers: { 'x-application-name': 'kedu-safaris-intake' } },
  });
}

async function readJsonBody(request) {
  const declaredLength = Number(request.headers.get('content-length') || 0);
  if (declaredLength > MAX_BODY_BYTES) return { tooLarge: true };
  if (!request.body) return { invalid: true };

  const reader = request.body.getReader();
  const chunks = [];
  let size = 0;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > MAX_BODY_BYTES) {
        await reader.cancel();
        return { tooLarge: true };
      }
      chunks.push(value);
    }
  } finally {
    reader.releaseLock();
  }
  try {
    const body = new Uint8Array(size);
    let offset = 0;
    for (const chunk of chunks) {
      body.set(chunk, offset);
      offset += chunk.byteLength;
    }
    return { payload: JSON.parse(new TextDecoder().decode(body)) };
  } catch {
    return { invalid: true };
  }
}

export async function POST(request) {
  const body = await readJsonBody(request);
  if (body.tooLarge) {
    return NextResponse.json({ error: 'The enquiry is too large. Shorten the details and try again.' }, { status: 413 });
  }
  if (body.invalid) {
    return NextResponse.json({ error: 'The enquiry could not be read. Please review it and try again.' }, { status: 400 });
  }

  const validated = validateSafarisSubmission(body.payload);
  if (!validated.ok) return NextResponse.json({ error: validated.error }, { status: 400 });

  const database = getDatabaseClient();
  if (!database) {
    return NextResponse.json({ error: 'Online enquiry saving is temporarily unavailable. Please call or WhatsApp Kedu directly.' }, { status: 503 });
  }

  const { data: requestReference, error } = await database.rpc('submit_kedu_safaris_enquiry', {
    p_customer_name: validated.data.customerName,
    p_customer_email: validated.data.customerEmail,
    p_requested_services: validated.data.requestedServices,
    p_enquiry_details: validated.data.enquiryDetails,
    p_consent: validated.data.consent,
  });

  if (error || typeof requestReference !== 'string' || !/^KS-[A-F0-9]{8}$/.test(requestReference)) {
    console.error('Kedu Safaris enquiry storage failed:', error?.code || 'invalid-rpc-result');
    return NextResponse.json({ error: 'We could not save your enquiry just now. Please try again or contact Kedu directly.' }, { status: 503 });
  }

  return NextResponse.json({ requestReference }, {
    status: 201,
    headers: { 'Cache-Control': 'no-store' },
  });
}
