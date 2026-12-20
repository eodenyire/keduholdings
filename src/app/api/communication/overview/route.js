import { NextResponse } from 'next/server';
import { getServiceClient, getStaffContext } from '@/lib/kwetu-connect/server';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET() {
  const staff = await getStaffContext();
  if (!staff.configured) return NextResponse.json({ error: 'Admin services are not configured.' }, { status: 503 });
  if (!staff.user || !staff.profile) return NextResponse.json({ error: 'Staff authorization required.' }, { status: 403 });
  const db = getServiceClient();
  let sitesQuery = db.from('kwetu_locations').select('id, slug, name, town, ssid, status, regulatory_approved, upstream_resale_authorized, network_tested').order('name').limit(30);
  let subscriptionsQuery = db.from('kwetu_subscriptions').select('id', { count: 'exact', head: true }).eq('status', 'active');
  let packagesQuery = db.from('kwetu_packages').select('id', { count: 'exact', head: true });
  let paymentsQuery = db.from('kwetu_payments').select('amount_kes, status').gte('payment_verified_at', new Date(new Date().getFullYear(), new Date().getMonth(), 1).toISOString()).limit(5000);
  if (staff.profile.role === 'site_manager' && staff.profile.location_id) {
    sitesQuery = sitesQuery.eq('id', staff.profile.location_id);
    subscriptionsQuery = subscriptionsQuery.eq('location_id', staff.profile.location_id);
    packagesQuery = packagesQuery.eq('location_id', staff.profile.location_id);
    paymentsQuery = paymentsQuery.eq('location_id', staff.profile.location_id);
  }
  const [sites, subscriptions, packages, payments] = await Promise.all([sitesQuery, subscriptionsQuery, packagesQuery, paymentsQuery]);
  if (sites.error || subscriptions.error || packages.error || payments.error) return NextResponse.json({ error: 'Operations data is unavailable.' }, { status: 503 });
  const collected = (payments.data || []).filter((row) => ['active', 'paid_awaiting_network'].includes(row.status)).reduce((sum, row) => sum + Number(row.amount_kes || 0), 0);
  return NextResponse.json({
    locations: sites.data || [],
    metrics: { activeSubscriptions: subscriptions.count || 0, packages: packages.count || 0, verifiedMonthToDateKes: collected },
    scope: staff.profile.role === 'site_manager' ? staff.profile.location_id : 'all',
  }, { headers: { 'Cache-Control': 'no-store' } });
}
