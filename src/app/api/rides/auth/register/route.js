import { NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';
import { databaseReady, getServiceClient } from '@/lib/kwetu-connect/server';

export async function POST(request) {
  if (!databaseReady()) return NextResponse.json({ error: 'Authentication is not configured.' }, { status: 503 });
  const body = await request.json().catch(() => ({}));
  const email = String(body.email || '').trim().toLowerCase();
  const password = String(body.password || '');
  const fullName = String(body.fullName || '').trim();
  const phone = String(body.phone || '').replace(/\D/g, '');
  const role = body.role === 'driver' ? 'driver' : 'rider';
  if (!email || password.length < 8 || !fullName || !/^254[17][0-9]{8}$/.test(phone)) return NextResponse.json({ error: 'Provide a valid name, Kenyan phone number, email, and password of at least 8 characters.' }, { status: 400 });
  const auth = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_PUBLISHABLE_KEY, { auth: { autoRefreshToken: false, persistSession: false } });
  const { data, error } = await auth.auth.signUp({ email, password, options: { data: { full_name: fullName, phone, role } } });
  if (error || !data.user) return NextResponse.json({ error: error?.message || 'Registration failed.' }, { status: 400 });
  const db = getServiceClient();
  const { error: profileError } = await db.from('kedu_rides_profiles').insert({ id: data.user.id, role, full_name: fullName, phone });
  if (profileError) return NextResponse.json({ error: 'Account was created but rider setup failed. Contact support.' }, { status: 503 });
  if (role === 'driver') {
    const { error: driverError } = await db.from('kedu_rides_driver_profiles').insert({ user_id: data.user.id, license_reference: body.licenseReference ? String(body.licenseReference).slice(0, 120) : null });
    if (driverError) return NextResponse.json({ error: 'Account was created but driver onboarding failed. Contact support.' }, { status: 503 });
  }
  return NextResponse.json({ userId: data.user.id, role, emailConfirmationRequired: !data.session }, { status: 201 });
}
