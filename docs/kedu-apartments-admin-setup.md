# Kedu Apartments admin setup

## Current release boundary

The admin dashboard is implemented at `/os/apartments-admin` and staff sign-in is at `/os/apartments-admin/login`. The follow-up property-editing implementation is on `feature/apartments-admin-config` and has not been released to production. This session has not verified that either migration is applied or that staff access is provisioned. Production's existing admin endpoint returned HTTP 503; the dashboard is not operational until database, deployment environment, and staff access are verified.

The site has no customer self-service account, booking, or payment API. Staff can create monthly rental records and download a pending booking slip. A slip is not a paid receipt, tenancy confirmation, or room reservation. There is no paid invoice or receipt PDF. Payment evidence and customer-supplied references stay pending until an authorized finance or group admin checks the Till record and confirms the reference. Only that verification counts revenue and moves a room from available to occupied.

## Apply the database migration

1. Use a staging Supabase project first. Back up any existing project data and review both `supabase/migrations/20261222085000_kedu_apartments_operations.sql` and `supabase/migrations/20261222110000_kedu_apartments_property_configuration.sql`.
2. Apply the operations migration first, then the property-configuration migration, through the Supabase Dashboard SQL Editor. This repository does not currently contain a linked Supabase CLI project configuration. Do not rerun the seed migration against a database where its tables already exist.
3. Check `kedu_apartments_properties` and `kedu_apartments_inventory`. The initial register should show 10 Chala single rooms at KSh 1,200/month, nine Taveta bedsitters at KSh 4,500/month, and 10 Half London single rooms at KSh 1,200/month. Confirm actual values in the database rather than relying on these seed expectations.
4. In staging, verify `/api/kedu-apartments/listings` returns active register rows; save name, directions, and amenity edits from the staff dashboard and confirm the database and public response change. Also exercise staff sign-in, role-denied actions, booking-slip downloads, payment verification, inventory decrement, archive, and expenses. Do not apply migrations to production without explicit owner approval.

## Configure server and sign-in

Set these deployment variables for the intended Vercel preview environment:

- `SUPABASE_URL`
- `SUPABASE_PUBLISHABLE_KEY`
- `SUPABASE_SECRET_KEY`
- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_ANON_KEY`

The first three are exact server-side names used by the service and auth clients. The `NEXT_PUBLIC_` URL and anon key are used by the browser sign-in client. `SUPABASE_SECRET_KEY` must remain server-only; never prefix it with `NEXT_PUBLIC_`, put it in browser code, or commit it. The dashboard verifies the signed-in Supabase Auth user, then looks up an active row in `kedu_apartment_staff_access`. The service client handles protected database reads and RPC calls.

Create or invite staff accounts through the trusted Supabase Auth administration interface. After confirming each user's Auth UUID and the requested role, provision access in the SQL Editor:

```sql
insert into public.kedu_apartment_staff_access (user_id, display_name, role)
values ('<AUTH_USER_UUID>'::uuid, '<STAFF_DISPLAY_NAME>', '<group_admin|property_manager|finance>')
on conflict (user_id) do update
set display_name = excluded.display_name,
    role = excluded.role,
    is_active = true,
    updated_at = now();
```

Only provision people the owner has authorized. Remove access by setting `is_active = false`; do not delete staff or operational history. The repository contains no seeded staff identities. The login page does not offer open registration.

Roles are separate by design. `property_manager` can manage inventory and staff-assisted monthly bookings, but cannot view finance data or verify payments. `finance` can review finance records, record expenses, and verify payments, but cannot manage inventory. `group_admin` can do both. The dashboard records a staff expense, including the `staff_pay` category; it does not transfer money, calculate payroll, or manage employee records.

## Payment and document handling

The configured payment instruction is M-PESA Till `155684`. Staff must match payment evidence to the Till record before entering the admin-confirmed reference. Entering a customer-supplied reference alone does not verify payment. The database locks verification and inventory changes in one transaction, rejects duplicate verified Till references, and permits an idempotent retry by the same verifier with the same reference.

The protected PDF endpoint produces a Kedu-branded **pending booking slip** with mobile `0115 036 535`, email `booking@keduholdings.com`, and Till `155684`. It intentionally says that it is not a paid receipt and does not reserve a room. Do not describe the current feature as issuing paid receipts or invoices. Customer-side booking, payment, and booking history remain simulated/browser-local; only the staff admin operations described above write to Supabase.

The public listing endpoint reads active properties, active inventory, monthly rents, counts, directions, and amenities from Supabase. The storefront does not substitute the seeded examples or other hard-coded listing facts if the endpoint is unavailable: it displays an unavailable message instead. Illustrative images are not evidence of actual property conditions.

## Release checks

Run `npm test`, `npm run typecheck`, `npm run build`, and `git diff --check`. Validate a generated slip with `pdfinfo` and `pdftotext`. Deploy this feature branch to a protected Vercel preview first. Keep production `main` and the production database unchanged until the owner approves a separately reviewed release and migration.

## Separate Kedu Properties portfolio register

Kedu Properties is a distinct portfolio register, not part of the Kedu Apartments rental inventory. Its staff page is `/os/kedu-properties-admin`, and its public register is backed by `/api/kedu-properties/listings`. The migration is `supabase/migrations/20261222130000_kedu_properties_register.sql`; it creates `kedu_properties_register`, `kedu_properties_staff_access`, and append-only `kedu_properties_audit_log`, with no property records seeded. Do not copy Apartments inventory or add unconfirmed Kedu Properties facts.

Review the migration and the existing target tables before applying it in the intended Supabase project. Use staging first and verify all three tables plus the RPCs exist afterward. Configure server-side `SUPABASE_URL`, `SUPABASE_PUBLISHABLE_KEY`, and `SUPABASE_SECRET_KEY`, and browser sign-in `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY` in the appropriate deployment environment. Keep the secret key server-only. These properties endpoints return unavailable responses when server configuration or the schema is absent; a successful UI build does not prove database connectivity or persistence.

Create/invite each staff identity through Supabase Auth. After the migration is applied, provision only owner-authorized accounts by Auth UUID using the separate role table:

```sql
insert into public.kedu_properties_staff_access (user_id, display_name, role)
values ('<AUTH_USER_UUID>'::uuid, '<STAFF_DISPLAY_NAME>', 'properties_admin')
on conflict (user_id) do update
set display_name = excluded.display_name,
    role = excluded.role,
    is_active = true,
    updated_at = now();
```

This grants portfolio-register access only; it does not grant Kedu Apartments roles. To remove access, set `is_active = false` rather than deleting the staff row. Admin actions use protected RPCs and are audited. Public responses include only active, explicitly public, operational properties, and the admin validation also prevents non-operational records from being made public. Confirm records in the admin API/database after a successful save before describing persistence as verified. No database connection or existing-table inspection was available during the current implementation session; table status is therefore unknown, and the migration has not been applied.
