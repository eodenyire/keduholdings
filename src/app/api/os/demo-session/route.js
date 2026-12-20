import { NextResponse } from 'next/server';
import { getKeduOsDemoSession } from '../../../../lib/kedu-os/demo-auth';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET() {
  const session = await getKeduOsDemoSession();
  const isCustomer = session?.role === 'customer';
  return NextResponse.json({
    authenticated: Boolean(isCustomer),
    account: isCustomer ? { id: session.id, name: session.name, email: session.email, role: session.role } : null,
  }, { headers: { 'Cache-Control': 'no-store' } });
}
