import 'server-only';

import { createClient } from '@supabase/supabase-js';
import { createServerClient } from '@supabase/ssr';
import { cookies } from 'next/headers';
import { createHash, createHmac, randomBytes, timingSafeEqual } from 'node:crypto';

let serviceClient;
let darajaTokenCache;

export function envReady(keys) {
  return keys.every((key) => Boolean(process.env[key]?.trim()));
}

export function databaseReady() {
  return envReady(['NEXT_PUBLIC_SUPABASE_URL', 'NEXT_PUBLIC_SUPABASE_ANON_KEY', 'SUPABASE_SERVICE_ROLE_KEY']);
}

export function getServiceClient() {
  if (!databaseReady()) throw new Error('Kwetu database is not configured.');
  if (!serviceClient) {
    serviceClient = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY, {
      auth: { autoRefreshToken: false, persistSession: false },
      global: { headers: { 'x-application-name': 'kwetu-connect' } },
    });
  }
  return serviceClient;
}

export async function getStaffContext() {
  if (!envReady(['NEXT_PUBLIC_SUPABASE_URL', 'NEXT_PUBLIC_SUPABASE_ANON_KEY', 'SUPABASE_SERVICE_ROLE_KEY'])) {
    return { configured: false, user: null, profile: null };
  }
  const cookieStore = await cookies();
  const authClient = createServerClient(process.env.NEXT_PUBLIC_SUPABASE_URL, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY, {
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(values) {
        try {
          values.forEach(({ name, value, options }) => cookieStore.set(name, value, options));
        } catch {
          // Server components cannot always mutate cookies; API routes can refresh them on the next request.
        }
      },
    },
  });
  const { data: { user }, error } = await authClient.auth.getUser();
  if (error || !user) return { configured: true, user: null, profile: null };
  const admin = getServiceClient();
  const { data: profile } = await admin
    .from('kwetu_staff_profiles')
    .select('user_id, role, location_id, active, display_name')
    .eq('user_id', user.id)
    .eq('active', true)
    .maybeSingle();
  return { configured: true, user, profile };
}

export function safeTokenEqual(candidate, expected) {
  if (!candidate || !expected) return false;
  const a = Buffer.from(String(candidate));
  const b = Buffer.from(String(expected));
  return a.length === b.length && timingSafeEqual(a, b);
}

export function sha256(value) {
  return createHash('sha256').update(String(value)).digest('hex');
}

export function newAccessToken() {
  return randomBytes(32).toString('base64url');
}

export function normalizeKenyanPhone(value) {
  const digits = String(value || '').replace(/[^\d]/g, '');
  const normalized = digits.startsWith('0') ? `254${digits.slice(1)}` : digits.startsWith('254') ? digits : '';
  return /^254[17]\d{8}$/.test(normalized) ? normalized : null;
}

function darajaBaseUrl() {
  return process.env.DARAJA_ENVIRONMENT === 'production'
    ? 'https://api.safaricom.co.ke'
    : 'https://sandbox.safaricom.co.ke';
}

function nairobiTimestamp(date = new Date()) {
  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Africa/Nairobi', year: 'numeric', month: '2-digit', day: '2-digit',
    hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23',
  }).formatToParts(date).reduce((acc, item) => ({ ...acc, [item.type]: item.value }), {});
  return `${parts.year}${parts.month}${parts.day}${parts.hour}${parts.minute}${parts.second}`;
}

async function getDarajaAccessToken() {
  if (darajaTokenCache && darajaTokenCache.expiresAt > Date.now() + 30_000) return darajaTokenCache.value;
  const response = await fetch(`${darajaBaseUrl()}/oauth/v1/generate?grant_type=client_credentials`, {
    headers: { Authorization: `Basic ${Buffer.from(`${process.env.DARAJA_CONSUMER_KEY}:${process.env.DARAJA_CONSUMER_SECRET}`).toString('base64')}` },
    cache: 'no-store',
  });
  const body = await response.json().catch(() => ({}));
  if (!response.ok || !body.access_token) throw new Error('Safaricom authentication failed.');
  darajaTokenCache = { value: body.access_token, expiresAt: Date.now() + Number(body.expires_in || 3600) * 1000 };
  return body.access_token;
}

function darajaPassword(timestamp) {
  return Buffer.from(`${process.env.DARAJA_SHORTCODE}${process.env.DARAJA_PASSKEY}${timestamp}`).toString('base64');
}

export async function sendStkPush({ phone, amount, accountReference, description }) {
  const timestamp = nairobiTimestamp();
  const accessToken = await getDarajaAccessToken();
  const response = await fetch(`${darajaBaseUrl()}/mpesa/stkpush/v1/processrequest`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${accessToken}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      BusinessShortCode: process.env.DARAJA_SHORTCODE,
      Password: darajaPassword(timestamp),
      Timestamp: timestamp,
      TransactionType: process.env.DARAJA_TRANSACTION_TYPE || 'CustomerPayBillOnline',
      Amount: amount,
      PartyA: phone,
      PartyB: process.env.DARAJA_SHORTCODE,
      PhoneNumber: phone,
      CallBackURL: process.env.DARAJA_CALLBACK_URL,
      AccountReference: accountReference,
      TransactionDesc: description.slice(0, 13),
    }),
    cache: 'no-store',
  });
  const body = await response.json().catch(() => ({}));
  if (!response.ok || body.ResponseCode !== '0' || !body.CheckoutRequestID) {
    throw new Error(body.errorMessage || body.ResponseDescription || 'M-PESA could not start the payment request.');
  }
  return body;
}

export async function queryStkPayment(checkoutRequestId) {
  const timestamp = nairobiTimestamp();
  const accessToken = await getDarajaAccessToken();
  const response = await fetch(`${darajaBaseUrl()}/mpesa/stkpushquery/v1/query`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${accessToken}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      BusinessShortCode: process.env.DARAJA_SHORTCODE,
      Password: darajaPassword(timestamp),
      Timestamp: timestamp,
      CheckoutRequestID: checkoutRequestId,
    }),
    cache: 'no-store',
  });
  const body = await response.json().catch(() => ({}));
  if (!response.ok || body.ResponseCode !== '0') throw new Error('M-PESA transaction status could not be verified.');
  return body;
}

export async function activateNetworkService({ payment, packageInfo, location }) {
  if (!envReady(['NETWORK_ACTIVATION_URL', 'NETWORK_ACTIVATION_SECRET'])) {
    throw new Error('Network activation is not configured.');
  }
  const payload = {
    event: 'kwetu.subscription.activate',
    eventId: `activate:${payment.id}`,
    paymentId: payment.id,
    location: { id: location.id, slug: location.slug },
    subscriber: { phone: payment.phone_e164 },
    service: {
      packageId: packageInfo.id,
      name: packageInfo.name,
      serviceType: packageInfo.service_type,
      durationMinutes: packageInfo.duration_minutes,
      dataLimitMb: packageInfo.data_limit_mb,
      downloadMbps: packageInfo.download_mbps,
      uploadMbps: packageInfo.upload_mbps,
    },
  };
  const raw = JSON.stringify(payload);
  const signature = createHmac('sha256', process.env.NETWORK_ACTIVATION_SECRET).update(raw).digest('hex');
  const response = await fetch(process.env.NETWORK_ACTIVATION_URL, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'X-Kwetu-Event': 'kwetu.subscription.activate',
      'X-Kwetu-Event-Id': payload.eventId,
      'X-Kwetu-Signature': `sha256=${signature}`,
    },
    body: raw,
    signal: AbortSignal.timeout(8_000),
    cache: 'no-store',
  });
  const body = await response.json().catch(() => ({}));
  if (!response.ok || body.status !== 'active') throw new Error('The network gateway has not confirmed activation.');
  return body;
}

export function paymentReadiness() {
  const missing = [];
  const groups = {
    database: ['NEXT_PUBLIC_SUPABASE_URL', 'NEXT_PUBLIC_SUPABASE_ANON_KEY', 'SUPABASE_SERVICE_ROLE_KEY'],
    daraja: ['DARAJA_CONSUMER_KEY', 'DARAJA_CONSUMER_SECRET', 'DARAJA_SHORTCODE', 'DARAJA_PASSKEY', 'DARAJA_CALLBACK_URL', 'DARAJA_CALLBACK_TOKEN'],
    network: ['NETWORK_ACTIVATION_URL', 'NETWORK_ACTIVATION_SECRET'],
  };
  const ready = {};
  for (const [group, keys] of Object.entries(groups)) {
    ready[group] = keys.every((key) => Boolean(process.env[key]?.trim()));
    if (!ready[group]) missing.push(...keys.filter((key) => !process.env[key]?.trim()));
  }
  ready.worker = Boolean(process.env.KWETU_WORKER_TOKEN?.trim() || process.env.CRON_SECRET?.trim());
  if (!ready.worker) missing.push('KWETU_WORKER_TOKEN or CRON_SECRET');
  return { ready, missing };
}
