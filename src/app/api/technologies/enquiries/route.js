import 'server-only';

import { createClient } from '@supabase/supabase-js';
import { createTechnologiesEnquiryHandler } from '@/lib/kedu-technologies/handler.mjs';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

function getDatabaseClient() {
  // Reuse the existing production-only public Supabase credentials for Kedu customer enquiry intake.
  const url = process.env.KEDU_LOGISTICS_SUPABASE_URL?.trim();
  const key = process.env.KEDU_LOGISTICS_SUPABASE_PUBLISHABLE_KEY?.trim();
  if (!url || !key) return null;
  return createClient(url, key, {
    auth: { autoRefreshToken: false, persistSession: false },
    global: { headers: { 'x-application-name': 'kedu-technologies-intake' } },
  });
}

export const POST = createTechnologiesEnquiryHandler({
  saveEnquiry: async (submission) => {
    const database = getDatabaseClient();
    if (!database) throw new Error('Enquiry database is not configured.');

    const { data: requestReference, error } = await database.rpc('submit_kedu_technologies_enquiry', {
      p_customer_name: submission.customerName,
      p_organisation: submission.organisation,
      p_customer_phone: submission.customerPhone,
      p_customer_email: submission.customerEmail,
      p_request_type: submission.requestType,
      p_service_division: submission.serviceDivision,
      p_preferred_window: submission.preferredWindow,
      p_request_details: submission.requestDetails,
      p_consent: submission.consent,
      p_honeypot: submission.honeypot,
    });

    if (error) {
      console.error('Kedu Technologies enquiry storage failed:', error.code || 'rpc-error');
      throw new Error('Enquiry database could not store the request.');
    }
    return requestReference;
  },
});
