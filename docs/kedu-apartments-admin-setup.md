# Kedu Apartments admin setup

## Current release boundary

The admin dashboard is implemented at `/os/apartments-admin` and staff sign-in is at `/os/apartments-admin/login`. The feature branch can deploy a Vercel preview, but the database migration has not been applied and no staff accounts have been provisioned. The dashboard is not operational until the database, server environment, and staff access are configured.

The site has no customer self-service account, booking, or payment API. Staff can create monthly rental records and download a pending booking slip. A slip is not a paid receipt, tenancy confirmation, or room reservation. There is no paid invoice or receipt PDF. Payment evidence and customer-supplied references stay pending until an authorized finance or group admin checks the Till record and confirms the reference. Only that verification counts revenue and moves a room from available to occupied.

## Apply the database migration

1. Use a staging Supabase project first. Back up any existing project data and review `supabase/migrations/20261222085000_kedu_apartments_operations.sql` before applying it.
2. In that staging project, run the migration once through the Supabase Dashboard SQL Editor. This repository does not currently contain a linked Supabase CLI project configuration.
3. Check `kedu_apartments_properties` and `kedu_apartments_inventory`. The seed should show 10 Chala single rooms at KSh 1,200/month, nine Taveta bedsitters at KSh 4,500/month, and 10 Half London single rooms at KSh 1,200/month.
4. Exercise staff sign-in, role-denied actions, booking-slip downloads, pending payment evidence, manual verification, inventory decrement, archive, and expenses in staging before configuring a deployment. Do not run this migration against production without explicit owner approval.

## Configure server and sign-in

Set these deployment variables for the intended Vercel preview environment:

- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_ANON_KEY`
- `SUPABASE_SERVICE_ROLE_KEY`

The service-role key must remain server-side. Never prefix it with `NEXT_PUBLIC_`, put it in browser code, or commit it. The dashboard verifies the signed-in Supabase Auth user, then looks up an active row in `kedu_apartment_staff_access`. The service client handles protected database reads and RPC calls; database table access and operational RPC execution are restricted to `service_role`.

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

The protected PDF endpoint produces a Kedu-branded **pending booking slip** with mobile `0115 036 535`, email `booking@keduholdings.com`, and Till `155684`. It intentionally says that it is not a paid receipt and does not reserve a room. Do not describe the current feature as issuing paid receipts or invoices.

## Release checks

Run `npm test`, `npm run typecheck`, `npm run build`, and `git diff --check`. Validate a generated slip with `pdfinfo` and `pdftotext`. Deploy this feature branch to a protected Vercel preview first. Keep production `main` and the production database unchanged until the owner approves a separately reviewed release and migration.