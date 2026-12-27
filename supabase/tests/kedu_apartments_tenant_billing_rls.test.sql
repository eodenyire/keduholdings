begin;

select plan(42);

-- Each assertion is catalog-only; no application rows are read or modified.
select is(
  (select c.relrowsecurity
   from pg_class as c
   join pg_namespace as n on n.oid = c.relnamespace
   where n.nspname = 'public' and c.relname = 'kedu_apartments_tenant_payment_ledger'),
  true,
  'tenant payment ledger has row-level security enabled'
);
select is(
  (select count(*)
   from pg_policies
   where schemaname = 'public' and tablename = 'kedu_apartments_tenant_payment_ledger'),
  0::bigint,
  'tenant payment ledger has no policies (fail-closed)'
);
select is(has_table_privilege('anon', 'public.kedu_apartments_tenant_payment_ledger', 'SELECT'), false, 'anon lacks SELECT on tenant payment ledger');
select is(has_table_privilege('anon', 'public.kedu_apartments_tenant_payment_ledger', 'INSERT'), false, 'anon lacks INSERT on tenant payment ledger');
select is(has_table_privilege('anon', 'public.kedu_apartments_tenant_payment_ledger', 'UPDATE'), false, 'anon lacks UPDATE on tenant payment ledger');
select is(has_table_privilege('anon', 'public.kedu_apartments_tenant_payment_ledger', 'DELETE'), false, 'anon lacks DELETE on tenant payment ledger');
select is(has_table_privilege('authenticated', 'public.kedu_apartments_tenant_payment_ledger', 'SELECT'), false, 'authenticated lacks SELECT on tenant payment ledger');
select is(has_table_privilege('authenticated', 'public.kedu_apartments_tenant_payment_ledger', 'INSERT'), false, 'authenticated lacks INSERT on tenant payment ledger');
select is(has_table_privilege('authenticated', 'public.kedu_apartments_tenant_payment_ledger', 'UPDATE'), false, 'authenticated lacks UPDATE on tenant payment ledger');
select is(has_table_privilege('authenticated', 'public.kedu_apartments_tenant_payment_ledger', 'DELETE'), false, 'authenticated lacks DELETE on tenant payment ledger');
select is(has_table_privilege('service_role', 'public.kedu_apartments_tenant_payment_ledger', 'SELECT'), true, 'service_role has SELECT on tenant payment ledger');
select is(has_table_privilege('service_role', 'public.kedu_apartments_tenant_payment_ledger', 'INSERT'), true, 'service_role has INSERT on tenant payment ledger');
select is(has_table_privilege('service_role', 'public.kedu_apartments_tenant_payment_ledger', 'UPDATE'), true, 'service_role has UPDATE on tenant payment ledger');
select is(has_table_privilege('service_role', 'public.kedu_apartments_tenant_payment_ledger', 'DELETE'), false, 'service_role lacks DELETE on tenant payment ledger');

select is(
  (select c.relrowsecurity
   from pg_class as c
   join pg_namespace as n on n.oid = c.relnamespace
   where n.nspname = 'public' and c.relname = 'kedu_apartments_tenant_invoices'),
  true,
  'tenant invoices has row-level security enabled'
);
select is(
  (select count(*)
   from pg_policies
   where schemaname = 'public' and tablename = 'kedu_apartments_tenant_invoices'),
  0::bigint,
  'tenant invoices has no policies (fail-closed)'
);
select is(has_table_privilege('anon', 'public.kedu_apartments_tenant_invoices', 'SELECT'), false, 'anon lacks SELECT on tenant invoices');
select is(has_table_privilege('anon', 'public.kedu_apartments_tenant_invoices', 'INSERT'), false, 'anon lacks INSERT on tenant invoices');
select is(has_table_privilege('anon', 'public.kedu_apartments_tenant_invoices', 'UPDATE'), false, 'anon lacks UPDATE on tenant invoices');
select is(has_table_privilege('anon', 'public.kedu_apartments_tenant_invoices', 'DELETE'), false, 'anon lacks DELETE on tenant invoices');
select is(has_table_privilege('authenticated', 'public.kedu_apartments_tenant_invoices', 'SELECT'), false, 'authenticated lacks SELECT on tenant invoices');
select is(has_table_privilege('authenticated', 'public.kedu_apartments_tenant_invoices', 'INSERT'), false, 'authenticated lacks INSERT on tenant invoices');
select is(has_table_privilege('authenticated', 'public.kedu_apartments_tenant_invoices', 'UPDATE'), false, 'authenticated lacks UPDATE on tenant invoices');
select is(has_table_privilege('authenticated', 'public.kedu_apartments_tenant_invoices', 'DELETE'), false, 'authenticated lacks DELETE on tenant invoices');
select is(has_table_privilege('service_role', 'public.kedu_apartments_tenant_invoices', 'SELECT'), true, 'service_role has SELECT on tenant invoices');
select is(has_table_privilege('service_role', 'public.kedu_apartments_tenant_invoices', 'INSERT'), true, 'service_role has INSERT on tenant invoices');
select is(has_table_privilege('service_role', 'public.kedu_apartments_tenant_invoices', 'UPDATE'), true, 'service_role has UPDATE on tenant invoices');
select is(has_table_privilege('service_role', 'public.kedu_apartments_tenant_invoices', 'DELETE'), false, 'service_role lacks DELETE on tenant invoices');

select is(
  (select c.relrowsecurity
   from pg_class as c
   join pg_namespace as n on n.oid = c.relnamespace
   where n.nspname = 'public' and c.relname = 'kedu_apartments_tenant_invoice_lines'),
  true,
  'tenant invoice lines has row-level security enabled'
);
select is(
  (select count(*)
   from pg_policies
   where schemaname = 'public' and tablename = 'kedu_apartments_tenant_invoice_lines'),
  0::bigint,
  'tenant invoice lines has no policies (fail-closed)'
);
select is(has_table_privilege('anon', 'public.kedu_apartments_tenant_invoice_lines', 'SELECT'), false, 'anon lacks SELECT on tenant invoice lines');
select is(has_table_privilege('anon', 'public.kedu_apartments_tenant_invoice_lines', 'INSERT'), false, 'anon lacks INSERT on tenant invoice lines');
select is(has_table_privilege('anon', 'public.kedu_apartments_tenant_invoice_lines', 'UPDATE'), false, 'anon lacks UPDATE on tenant invoice lines');
select is(has_table_privilege('anon', 'public.kedu_apartments_tenant_invoice_lines', 'DELETE'), false, 'anon lacks DELETE on tenant invoice lines');
select is(has_table_privilege('authenticated', 'public.kedu_apartments_tenant_invoice_lines', 'SELECT'), false, 'authenticated lacks SELECT on tenant invoice lines');
select is(has_table_privilege('authenticated', 'public.kedu_apartments_tenant_invoice_lines', 'INSERT'), false, 'authenticated lacks INSERT on tenant invoice lines');
select is(has_table_privilege('authenticated', 'public.kedu_apartments_tenant_invoice_lines', 'UPDATE'), false, 'authenticated lacks UPDATE on tenant invoice lines');
select is(has_table_privilege('authenticated', 'public.kedu_apartments_tenant_invoice_lines', 'DELETE'), false, 'authenticated lacks DELETE on tenant invoice lines');
select is(has_table_privilege('service_role', 'public.kedu_apartments_tenant_invoice_lines', 'SELECT'), true, 'service_role has SELECT on tenant invoice lines');
select is(has_table_privilege('service_role', 'public.kedu_apartments_tenant_invoice_lines', 'INSERT'), true, 'service_role has INSERT on tenant invoice lines');
select is(has_table_privilege('service_role', 'public.kedu_apartments_tenant_invoice_lines', 'UPDATE'), true, 'service_role has UPDATE on tenant invoice lines');
select is(has_table_privilege('service_role', 'public.kedu_apartments_tenant_invoice_lines', 'DELETE'), false, 'service_role lacks DELETE on tenant invoice lines');

select * from finish();
rollback;
