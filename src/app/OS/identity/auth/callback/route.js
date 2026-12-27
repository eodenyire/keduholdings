import { createServerClient } from '@supabase/ssr';
import { cookies } from 'next/headers';
import { NextResponse } from 'next/server';
import { syncVerifiedIdentityEmail } from '@/lib/kedu-identity/server';

export const dynamic = 'force-dynamic';

const URL_ENV = 'NEXT_PUBLIC_KEDU_IDENTITY_SUPABASE_URL';
const PUBLISHABLE_KEY_ENV = 'NEXT_PUBLIC_KEDU_IDENTITY_SUPABASE_PUBLISHABLE_KEY';
const NO_STORE = { 'Cache-Control': 'no-store, max-age=0', 'Referrer-Policy': 'no-referrer' };

function identityConfig() {
  const url = process.env[URL_ENV];
  const publishableKey = process.env[PUBLISHABLE_KEY_ENV];
  if (!url || !publishableKey) return null;
  try {
    const parsed = new URL(url);
    if (parsed.protocol !== 'https:' && parsed.hostname !== 'localhost') return null;
    return { url: parsed.origin, publishableKey };
  } catch {
    return null;
  }
}

function returnToIdentity(request, failed = false, recovery = false) {
  const target = new URL('/OS/identity', request.url);
  if (recovery) target.searchParams.set(failed ? 'recovery_error' : 'recovery', '1');
  else if (failed) target.searchParams.set('oauth', 'error');
  return NextResponse.redirect(target, { headers: NO_STORE });
}

export async function GET(request) {
  const requestUrl = new URL(request.url);
  const code = requestUrl.searchParams.get('code');
  const tokenHash = requestUrl.searchParams.get('token_hash');
  const verificationType = requestUrl.searchParams.get('type');
  const allowedTypes = new Set(['signup', 'email', 'email_change', 'recovery']);
  const recovery = requestUrl.searchParams.get('mode') === 'recovery' || verificationType === 'recovery';
  const config = identityConfig();
  const invalidTokenHash = tokenHash && (!/^[A-Za-z0-9_-]{20,256}$/.test(tokenHash)
    || !allowedTypes.has(verificationType)
    || ((verificationType === 'recovery') !== recovery));
  if ((!code && !tokenHash) || invalidTokenHash || requestUrl.searchParams.has('error') || !config) {
    return returnToIdentity(request, true, recovery);
  }

  try {
    const cookieStore = await cookies();
    const client = createServerClient(config.url, config.publishableKey, {
      cookies: {
        getAll() {
          return cookieStore.getAll();
        },
        setAll(values) {
          values.forEach(({ name, value, options }) => cookieStore.set(name, value, options));
        },
      },
    });
    const { data, error } = tokenHash
      ? await client.auth.verifyOtp({ token_hash: tokenHash, type: verificationType })
      : await client.auth.exchangeCodeForSession(code);
    if (error) return returnToIdentity(request, true, recovery);
    if (!recovery && data?.user?.email_confirmed_at) await syncVerifiedIdentityEmail(data.user);
    return returnToIdentity(request, false, recovery);
  } catch {
    return returnToIdentity(request, true, recovery);
  }
}
