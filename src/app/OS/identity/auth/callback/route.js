import { createServerClient } from '@supabase/ssr';
import { cookies } from 'next/headers';
import { NextResponse } from 'next/server';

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
  const recovery = requestUrl.searchParams.get('mode') === 'recovery';
  const config = identityConfig();
  if (!code || requestUrl.searchParams.has('error') || !config) return returnToIdentity(request, true, recovery);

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
    const { error } = await client.auth.exchangeCodeForSession(code);
    if (error) return returnToIdentity(request, true, recovery);
    return returnToIdentity(request, false, recovery);
  } catch {
    return returnToIdentity(request, true, recovery);
  }
}
