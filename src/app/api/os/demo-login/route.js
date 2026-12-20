import { NextResponse } from 'next/server';
import { DEMO_ACCOUNTS } from '../../../../lib/kedu-os/demo-users';
import { createDemoSessionToken, getDemoCookieOptions } from '../../../../lib/kedu-os/demo-auth';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function POST(request) {
  const origin = request.headers.get('origin');
  const requestUrl = new URL(request.url);
  const requestHost = request.headers.get('host')?.split(',')[0].trim();
  const forwardedHost = request.headers.get('x-forwarded-host')?.split(',')[0].trim();
  let originHost;
  try {
    originHost = origin ? new URL(origin).host : null;
  } catch {
    originHost = null;
  }
  const allowedHosts = new Set([requestHost, forwardedHost, requestUrl.host].filter(Boolean));
  if (origin && (!originHost || !allowedHosts.has(originHost))) {
    return NextResponse.json({ error: 'Sign-in request was not accepted.' }, { status: 403, headers: { 'Cache-Control': 'no-store' } });
  }
  let body;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Enter a valid demo account.' }, { status: 400, headers: { 'Cache-Control': 'no-store' } });
  }
  const account = DEMO_ACCOUNTS.find((item) => item.id === body?.accountId && item.passcode === body?.passcode);
  if (!account) {
    return NextResponse.json({ error: 'Demo account was not recognized. Choose one of the listed demo identities.' }, { status: 401, headers: { 'Cache-Control': 'no-store' } });
  }
  const response = NextResponse.json({ ok: true, portal: account.portal }, { headers: { 'Cache-Control': 'no-store' } });
  response.cookies.set('kedu_os_demo_session', createDemoSessionToken(account), getDemoCookieOptions());
  return response;
}
