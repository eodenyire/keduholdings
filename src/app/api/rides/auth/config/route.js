import { NextResponse } from 'next/server';
import { databaseReady } from '@/lib/kwetu-connect/server';

export const dynamic = 'force-dynamic';

export async function GET() {
  if (!databaseReady()) return NextResponse.json({ configured: false }, { headers: { 'Cache-Control': 'no-store' } });
  return NextResponse.json({ configured: true, supabaseUrl: process.env.SUPABASE_URL, publishableKey: process.env.SUPABASE_PUBLISHABLE_KEY }, { headers: { 'Cache-Control': 'no-store' } });
}
