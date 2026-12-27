# Kedu Identity authenticated E2E runner

This opt-in Playwright suite checks sign-in with MFA and read-only portal access for one Apartments administrator, one non-manager staff member, and one tenant. It targets `https://keduholdings.vercel.app` by default and can target another environment through `KEDU_E2E_BASE_URL`.

## Safety and scope

The suite is intentionally read-only after authentication. It does not submit invitations, create users, accept invitations, change assignments, submit maintenance requests, or write timesheets/payroll. Screenshots, video, and traces are disabled so passwords and authenticated page data are not captured as artifacts. It requires each account to have an active Kedu Identity account and a verified TOTP factor; missing role-account variables cause that journey to be reported as skipped.

Use dedicated non-production test accounts whenever possible. Do not commit credentials, TOTP seeds, browser storage state, or `.env` files. Inject secrets from a secure local secret manager or CI secret store; do not put literal credentials in shell history or chat. The admin account must have the Apartments Administrator assignment; the staff account should be a non-manager with a site-scoped staff assignment; the tenant account must have an active tenant role and lease/portal setup.

## Secure environment variables

Provide the following variables to the test process using the secure environment mechanism used by the runner:

- `KEDU_E2E_ADMIN_EMAIL`, `KEDU_E2E_ADMIN_PASSWORD`, `KEDU_E2E_ADMIN_TOTP_SECRET`
- `KEDU_E2E_STAFF_EMAIL`, `KEDU_E2E_STAFF_PASSWORD`, `KEDU_E2E_STAFF_TOTP_SECRET`
- `KEDU_E2E_TENANT_EMAIL`, `KEDU_E2E_TENANT_PASSWORD`, `KEDU_E2E_TENANT_TOTP_SECRET`
- Optional: `KEDU_E2E_BASE_URL`

The TOTP values are Base32 authenticator seeds, not current one-time codes. The runner calculates a current code at test time. Never print these values or save them in the repository.

## Run

From the repository root, run:

```sh
npx playwright test --config=playwright.kedu-authenticated.config.mjs
```

The suite verifies that the administrator can reach the Kedu Apartments staff-access screen, that a non-manager staff account reaches the work queue without staff-management controls, and that an assigned tenant reaches the tenant portal. It does not test invitation delivery or acceptance because email delivery is not configured in the current staff-access UI and no dedicated test recipients/mailbox have been supplied.

## Current codebase limits

The tenant portal reads tenant profile, active lease/balance, notices, and the tenant's maintenance requests. It has no tenant invoice/receipt screen or tenant billing/payment endpoint. The demo booking flow's invoice/receipt is simulated and is not the same as an authenticated tenant ledger.

The Kedu People schema was applied to the Kedu Holdings production Supabase project in migrations `20261227124049_kedu_people_timesheets_leave_payroll` and `20261227124154_kedu_people_privilege_and_event_key_hardening`. The nine tables have RLS enabled and deny direct `anon`/`authenticated` table access. There are still no corresponding authenticated HR APIs or staff UI workflows in the current route set, and no payroll rules, calculations, or disbursement integration.

The authenticated suite itself has not been run: dedicated staff/tenant test accounts and secure credentials are not configured in this workspace. Unit tests and the production build do not substitute for those authenticated journeys.
