const base = 'https://keduholdings.vercel.app';
const stamp = Math.floor(Date.now() / 1000);
const email = `rider-test-${stamp}@example.com`;
const password = 'KeduTest123456';
const payload = {
  email,
  password,
  fullName: 'Kedu Rider Test',
  phone: '254712345678',
  role: 'rider',
};

async function readJson(response) {
  const text = await response.text();
  try { return JSON.parse(text); } catch { return { raw: text }; }
}

const registerResponse = await fetch(`${base}/api/rides/auth/register`, {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify(payload),
});
const registered = await readJson(registerResponse);
console.log('REGISTER', registerResponse.status, JSON.stringify(registered));
console.log('TEST_EMAIL', email);
if (!registerResponse.ok) process.exit(1);

const configResponse = await fetch(`${base}/api/rides/auth/config`);
const config = await readJson(configResponse);
console.log('CONFIG', configResponse.status, JSON.stringify({ configured: config.configured, hasUrl: Boolean(config.supabaseUrl), hasKey: Boolean(config.publishableKey) }));
if (!config.supabaseUrl || !config.publishableKey) process.exit(1);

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
console.log('SIGNIN', signInResponse.status, JSON.stringify({
  hasAccessToken: Boolean(session.access_token),
  hasRefreshToken: Boolean(session.refresh_token),
  userId: session.user?.id,
  error: session.error || session.msg || session.message,
}));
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

const tripResponse = await fetch(`${base}/api/rides/requests`, {
  method: 'POST',
  headers: { 'Content-Type': 'application/json', Cookie: cookie },
  body: JSON.stringify({
    requestMode: 'customer',
    customerName: 'Kedu Rider Test',
    customerPhone: '254712345678',
    origin: 'Voi',
    destination: 'Mwatate',
    rideMode: 'car',
    passengers: 1,
    fareQuoteKes: 550,
    consent: true,
  }),
});
const trip = await readJson(tripResponse);
console.log('CUSTOMER_REQUEST', tripResponse.status, JSON.stringify(trip));
if (!tripResponse.ok) process.exit(1);

const tripsResponse = await fetch(`${base}/api/rides/trips`, { headers: { Cookie: cookie } });
const trips = await readJson(tripsResponse);
console.log('TRIPS', tripsResponse.status, JSON.stringify({
  count: Array.isArray(trips.trips) ? trips.trips.length : null,
  first: trips.trips?.[0] ? {
    id: trips.trips[0].id,
    status: trips.trips[0].status,
    requestReference: trips.trips[0].kedu_rides_requests?.request_reference,
    riderUserId: trips.trips[0].rider_user_id,
  } : null,
  error: trips.error,
}));
if (!tripsResponse.ok) process.exit(1);

console.log('RESULT', JSON.stringify({
  email,
  userId: registered.userId || session.user?.id,
  requestReference: trip.request?.request_reference,
  tripId: trips.trips?.[0]?.id,
}));
