import { NextResponse } from 'next/server';
import { getDemoCookieOptions } from '../../../../lib/kedu-os/demo-auth';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function POST(request) {
  const origin = request.headers.get('origin');
  if (origin && origin !== new URL(request.url).origin) {
    return NextResponse.json({ error: 'Sign-out request was not accepted.' }, { status: 403, headers: { 'Cache-Control': 'no-store' } });
  }
  const response = NextResponse.json({ ok: true }, { headers: { 'Cache-Control': 'no-store' } });
  response.cookies.set('kedu_os_demo_session', '', { ...getDemoCookieOptions(), maxAge: 0 });
  return response;
}
