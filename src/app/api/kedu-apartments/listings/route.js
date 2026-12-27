import { NextResponse } from 'next/server';
import { databaseReady, getServiceClient } from '@/lib/kwetu-connect/server';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const NO_STORE = { 'Cache-Control': 'public, no-store, max-age=0' };

function json(data, status = 200) {
  return NextResponse.json(data, { status, headers: NO_STORE });
}

export async function GET() {
  if (!databaseReady()) return json({ error: 'Apartments listings are temporarily unavailable.' }, 503);

  try {
    const db = getServiceClient();
    const { data: properties, error: propertyError } = await db
      .from('kedu_apartments_properties')
      .select('id, property_name, directions, shared_amenities, created_at')
      .eq('is_active', true)
      .order('created_at', { ascending: true })
      .limit(100);
    if (propertyError) return json({ error: 'Apartments listings are temporarily unavailable.' }, 503);

    if (!properties?.length) return json({ properties: [] });
    const propertyIds = properties.map((property) => property.id);
    const { data: inventory, error: inventoryError } = await db
      .from('kedu_apartments_inventory')
      .select('id, property_id, unit_type, total_units, available_units, monthly_rent_ksh, booking_mode, furnished, nightly_rate_ksh')
      .eq('is_active', true)
      .in('property_id', propertyIds)
      .order('created_at', { ascending: true })
      .limit(200);
    if (inventoryError) return json({ error: 'Apartments listings are temporarily unavailable.' }, 503);

    const propertiesWithInventory = properties.map((property) => ({
      id: property.id,
      name: property.property_name,
      directions: property.directions,
      amenities: Array.isArray(property.shared_amenities) ? property.shared_amenities : [],
      inventory: (inventory || [])
        .filter((group) => group.property_id === property.id)
        .map((group) => ({
          id: group.id,
          unitType: group.unit_type,
          totalUnits: Number(group.total_units),
          availableUnits: Number(group.available_units),
          monthlyRentKsh: Number(group.monthly_rent_ksh),
          bookingMode: group.booking_mode,
          furnished: group.furnished === true,
          nightlyRateKsh: group.nightly_rate_ksh === null ? null : Number(group.nightly_rate_ksh),
        })),
    }));

    return json({ properties: propertiesWithInventory });
  } catch {
    return json({ error: 'Apartments listings are temporarily unavailable.' }, 503);
  }
}
