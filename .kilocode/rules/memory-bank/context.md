

## Kedu Rides public Auth UI and readiness update (2026-12-22)

Commit `ad2a6ff` replaces the public `/businesses/kedu-rides` demo booking component with Supabase browser Auth, rider registration/sign-in, authenticated live customer requests, persistent trip polling, rider cancellation, real request references/status labels, and server-controlled payment safety copy. `/api/rides/auth/config` exposes only the Supabase URL and publishable key to the browser. `/api/rides/payments/readiness` reports non-secret Daraja readiness and never sends an STK Push. The existing public component no longer uses demo login, simulated dispatch, fake payment approval, or browser-local trip history.

Vercel project `keduholdings` now has `KEDU_RIDES_LIVE_PAYMENTS_ENABLED=false` for production/preview/development, `DARAJA_ENVIRONMENT=sandbox`, and `DARAJA_CALLBACK_URL=https://keduholdings.vercel.app/api/mpesa/callback`. Daraja consumer credentials, shortcode, passkey, callback token and worker secret remain unset; no payment request or payout was initiated. The public client and readiness endpoint passed ESLint, typecheck, 48 tests, production build and diff checks.

The authorized migration application was attempted through Supabase pooler endpoints on ports 5432 and 6543, but the supplied project user was rejected by each tested pooler region with an `ENOTFOUND tenant/user` error; direct database access remains unavailable because the project hostname resolves only to IPv6 in this sandbox. The foundation and Phase 1 SQL files therefore remain unapplied. Apply both migrations through the Supabase SQL Editor or the project’s exact Database connection-pooler credentials before creating Auth profiles or testing live bookings.
