import { NextResponse } from 'next/server';
import { databaseReady, getServiceClient } from '@/lib/kwetu-connect/server';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

function json(data, status = 200) {
  return NextResponse.json(data, { status, headers: { 'Cache-Control': 'public, no-store, max-age=0' } });
}

export async function GET() {
  if (!databaseReady()) return json({ error: 'Kedu Properties listings are temporarily unavailable.' }, 503);
  try {
    const { data, error } = await getServiceClient().from('kedu_properties_register')
      .select('id, property_name, property_type, directions, description, development_status')
      .eq('is_active', true)
      .eq('is_public', true)
      .eq('development_status', 'operational')
      .order('created_at', { ascending: false })
      .limit(100);
    if (error) return json({ error: 'Kedu Properties listings are temporarily unavailable.' }, 503);
    return json({ properties: (data || []).map((record) => ({
      id: record.id,
      name: record.property_name,
      type: record.property_type,
      directions: record.directions,
      description: record.description,
      status: record.development_status,
    })) });
  } catch {
    return json({ error: 'Kedu Properties listings are temporarily unavailable.' }, 503);
  }
}
