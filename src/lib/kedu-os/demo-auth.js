import 'server-only';

import { cookies } from 'next/headers';
import { createHmac, timingSafeEqual } from 'node:crypto';
import { DEMO_ACCOUNTS } from './demo-users';

export const KEDU_OS_DEMO_COOKIE = 'kedu_os_demo_session';
const SESSION_SECONDS = 4 * 60 * 60;
// This fallback is intentionally only for the public, fictional demo sandbox. Never use it for live staff accounts or business data.
const DEMO_SIGNING_KEY = process.env.KEDU_OS_DEMO_SECRET || 'kedu-os-public-demo-only-no-live-data-v1';

function sign(value) {
  return createHmac('sha256', DEMO_SIGNING_KEY).update(value).digest('base64url');
}

function equalSignature(candidate, expected) {
  const a = Buffer.from(String(candidate || ''));
  const b = Buffer.from(String(expected || ''));
  return a.length === b.length && timingSafeEqual(a, b);
}

export function createDemoSessionToken(account) {
  const payload = Buffer.from(JSON.stringify({ sub: account.id, aud: 'kedu-os-demo', exp: Math.floor(Date.now() / 1000) + SESSION_SECONDS })).toString('base64url');
  return `${payload}.${sign(payload)}`;
}

export function verifyDemoSessionToken(token) {
  if (typeof token !== 'string' || token.length > 2048) return null;
  const [payload, signature, extra] = token.split('.');
  if (!payload || !signature || extra || !equalSignature(signature, sign(payload))) return null;
  try {
    const value = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8'));
    if (value.aud !== 'kedu-os-demo' || !Number.isInteger(value.exp) || value.exp <= Math.floor(Date.now() / 1000)) return null;
    const account = DEMO_ACCOUNTS.find((item) => item.id === value.sub);
    if (!account) return null;
    return { id: account.id, name: account.name, email: account.email, role: account.role, portal: account.portal, title: account.title };
  } catch {
    return null;
  }
}

export async function getKeduOsDemoSession() {
  const cookieStore = await cookies();
  return verifyDemoSessionToken(cookieStore.get(KEDU_OS_DEMO_COOKIE)?.value);
}

export function getDemoCookieOptions() {
  return {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
    maxAge: SESSION_SECONDS,
  };
}
