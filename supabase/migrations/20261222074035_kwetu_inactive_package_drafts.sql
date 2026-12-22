-- Mirror the eight inactive Kedu Connect package drafts inserted in Supabase
-- on 2026-12-22: two owner-provided terms across the four agreed locations.
-- This creates catalogue drafts only; it does not activate sites, packages, or checkout.
-- Speed and data-cap fields intentionally remain NULL pending owner clarification.
-- Chala is excluded because it is not one of the four currently agreed locations.
--
-- IMPORTANT: The remote Supabase migration ledger contains generated Connect versions
-- 20261222064013, 20261222064025, 20261222064037, and 20261222064049, which do not
-- match the local Connect migration filenames. Reconcile that history before running
-- `supabase db push`; do not use this file as a reason to reapply earlier migrations.

DO $$
DECLARE
  missing_locations integer;
BEGIN
  SELECT count(*)
    INTO missing_locations
  FROM (VALUES ('taveta'), ('voi'), ('wundanyi'), ('mwatate')) AS expected(slug)
  WHERE NOT EXISTS (
    SELECT 1
    FROM public.kwetu_locations AS l
    WHERE l.slug = expected.slug
  );

  IF missing_locations <> 0 THEN
    RAISE EXCEPTION
      'Cannot seed Kedu Connect package drafts: % of the four agreed location slugs are missing',
      missing_locations;
  END IF;
END;
$$;

INSERT INTO public.kwetu_packages (
  location_id,
  name,
  service_type,
  price_kes,
  duration_minutes,
  data_limit_mb,
  download_mbps,
  upload_mbps,
  active
)
SELECT
  l.id,
  package.name,
  'hotspot',
  package.price_kes,
  package.duration_minutes,
  NULL,
  NULL,
  NULL,
  false
FROM public.kwetu_locations AS l
CROSS JOIN (
  VALUES
    ('30 Minutes'::text, 10, 30),
    ('24 Hours'::text, 40, 1440)
) AS package(name, price_kes, duration_minutes)
WHERE l.slug IN ('taveta', 'voi', 'wundanyi', 'mwatate')
ON CONFLICT (location_id, name) DO NOTHING;

-- Do not silently accept a conflicting pre-existing row or an incomplete location set.
DO $$
BEGIN
  IF EXISTS (
    SELECT 1
    FROM public.kwetu_locations AS l
    CROSS JOIN (
      VALUES
        ('30 Minutes'::text, 10, 30),
        ('24 Hours'::text, 40, 1440)
    ) AS expected(name, price_kes, duration_minutes)
    LEFT JOIN public.kwetu_packages AS p
      ON p.location_id = l.id
     AND p.name = expected.name
    WHERE l.slug IN ('taveta', 'voi', 'wundanyi', 'mwatate')
      AND (
        p.id IS NULL
        OR p.service_type IS DISTINCT FROM 'hotspot'
        OR p.price_kes IS DISTINCT FROM expected.price_kes
        OR p.duration_minutes IS DISTINCT FROM expected.duration_minutes
        OR p.data_limit_mb IS NOT NULL
        OR p.download_mbps IS NOT NULL
        OR p.upload_mbps IS NOT NULL
        OR p.active IS DISTINCT FROM false
      )
  ) THEN
    RAISE EXCEPTION
      'Kedu Connect package draft seed mismatch: resolve existing rows manually; no conflicting row was overwritten';
  END IF;
END;
$$;
