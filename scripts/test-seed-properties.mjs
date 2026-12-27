const base = 'https://keduholdings.vercel.app';
const email = process.argv[2];
const password = process.argv[3];
if (!email || !password) { console.error('Usage: node scripts/test-seed-properties.mjs <email> <password>'); process.exit(1); }

async function readJson(response) {
  const text = await response.text();
  try { return JSON.parse(text); } catch { return { raw: text }; }
}

const configResponse = await fetch(`${base}/api/rides/auth/config`);
const config = await readJson(configResponse);
const signInResponse = await fetch(`${config.supabaseUrl.replace(/\/$/, '')}/auth/v1/token?grant_type=password`, {
  method: 'POST',
  headers: {
    apikey: config.publishableKey,
    Authorization: `Bearer ${config.publishableKey}`,
    'Content-Type': 'application/json',
  },
  body: JSON.stringify({ email, password }),
});
const session = await readJson(signInResponse);
console.log('SIGNIN', signInResponse.status, Boolean(session.access_token));
if (!session.access_token) process.exit(1);

const cookieValue = encodeURIComponent(JSON.stringify({
  access_token: session.access_token,
  refresh_token: session.refresh_token,
  expires_at: session.expires_at,
  expires_in: session.expires_in,
  token_type: session.token_type,
  user: session.user,
}));
const cookieName = `sb-${new URL(config.supabaseUrl).hostname.split('.')[0]}-auth-token`;
const cookie = `${cookieName}=${cookieValue}`;
const headers = { 'Content-Type': 'application/json', Cookie: cookie, Origin: base };

const listings = [
  {
    action: 'create',
    propertyName: '[TEST] Kedu Voi Test Apartments',
    propertyType: 'residential',
    directions: 'Test listing — Voi town, Taita Taveta (seeded for UI verification)',
    description: 'TEST LISTING seeded to verify the public Properties UI. Not a real property. Safe to archive after verification.',
    developmentStatus: 'operational',
    isPublic: true,
  },
  {
    action: 'create',
    propertyName: '[TEST] Kedu Mwatate Test Offices',
    propertyType: 'commercial',
    directions: 'Test listing — Mwatate, Taita Taveta (seeded for UI verification)',
    description: 'TEST LISTING seeded to verify the public Properties UI. Not a real property. Safe to archive after verification.',
    developmentStatus: 'operational',
    isPublic: true,
  },
];

for (const listing of listings) {
  const response = await fetch(`${base}/api/kedu-properties/admin`, {
    method: 'POST',
    headers,
    body: JSON.stringify(listing),
  });
  console.log('CREATE', listing.propertyName, response.status, JSON.stringify(await readJson(response)));
}

const publicResponse = await fetch(`${base}/api/kedu-properties/listings`);
const publicData = await readJson(publicResponse);
console.log('PUBLIC_LISTINGS', publicResponse.status, JSON.stringify({
  count: publicData.properties?.length,
  names: publicData.properties?.map((p) => p.name),
  error: publicData.error,
}));
