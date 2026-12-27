-- Connect the Apartments customer-operations dashboard to Kedu Identity.
-- Authentication, MFA, tenant membership, active assignment, permission and scope checks
-- are performed by the trusted server through the Kedu Identity service configuration.
-- These functions remain executable only by service_role; no customer/browser role gains access.
-- No bookings, payment records, receipts, rates, or Identity assignments are seeded here.

ALTER TABLE public.kedu_apartments_customer_profiles
  ADD COLUMN reviewed_by_identity_principal_id uuid;

ALTER TABLE public.kedu_apartments_customer_booking_requests
  ADD COLUMN reviewed_by_identity_principal_id uuid;

ALTER TABLE public.kedu_apartments_customer_booking_payments
  ADD COLUMN verified_by_identity_principal_id uuid;

COMMENT ON COLUMN public.kedu_apartments_customer_profiles.reviewed_by_identity_principal_id
  IS 'Kedu Identity principal who reviewed this customer application; principal is held in the separate Kedu Identity project.';
COMMENT ON COLUMN public.kedu_apartments_customer_booking_requests.reviewed_by_identity_principal_id
  IS 'Kedu Identity principal who reviewed this booking request; principal is held in the separate Kedu Identity project.';
COMMENT ON COLUMN public.kedu_apartments_customer_booking_payments.verified_by_identity_principal_id
  IS 'Kedu Identity principal who reconciled this customer payment against Till 155684.';

ALTER TABLE public.kedu_apartments_customer_profiles
  DROP CONSTRAINT kedu_apartments_customer_profiles_check,
  ADD CONSTRAINT kedu_apartments_customer_profiles_review_actor_check CHECK (
    (applicant_status = 'pending_review' AND reviewed_by IS NULL AND reviewed_by_identity_principal_id IS NULL AND reviewed_at IS NULL)
    OR (applicant_status <> 'pending_review' AND ((reviewed_by IS NOT NULL) <> (reviewed_by_identity_principal_id IS NOT NULL)) AND reviewed_at IS NOT NULL)
  );

ALTER TABLE public.kedu_apartments_customer_booking_requests
  DROP CONSTRAINT kedu_apartments_customer_booking_requests_check2,
  ADD CONSTRAINT kedu_apartments_customer_booking_requests_review_actor_check CHECK (
    (request_status = 'pending_review' AND quoted_amount_ksh IS NULL AND reviewed_by IS NULL AND reviewed_by_identity_principal_id IS NULL AND reviewed_at IS NULL)
    OR (request_status = 'declined' AND quoted_amount_ksh IS NULL AND ((reviewed_by IS NOT NULL) <> (reviewed_by_identity_principal_id IS NOT NULL)) AND reviewed_at IS NOT NULL)
    OR (request_status IN ('payment_due', 'payment_submitted', 'confirmed') AND quoted_amount_ksh > 0 AND ((reviewed_by IS NOT NULL) <> (reviewed_by_identity_principal_id IS NOT NULL)) AND reviewed_at IS NOT NULL)
  );

ALTER TABLE public.kedu_apartments_customer_booking_payments
  DROP CONSTRAINT kedu_apartments_customer_booking_payments_check,
  ADD CONSTRAINT kedu_apartments_customer_booking_payments_verification_actor_check CHECK (
    (payment_status = 'pending_verification' AND admin_verified_reference IS NULL AND verified_by IS NULL AND verified_by_identity_principal_id IS NULL AND verified_at IS NULL AND receipt_code IS NULL)
    OR (payment_status = 'verified' AND admin_verified_reference IS NOT NULL AND ((verified_by IS NOT NULL) <> (verified_by_identity_principal_id IS NOT NULL)) AND verified_at IS NOT NULL AND receipt_code IS NOT NULL)
  );

-- Keep the legacy auth actor column empty for Identity-authenticated work. Attribute
-- the mutation only to the separately stored Identity principal ID.
CREATE OR REPLACE FUNCTION public.kedu_apartments_append_audit()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, public
AS $$
DECLARE
  v_identity_actor uuid;
  v_auth_actor uuid;
BEGIN
  v_identity_actor := nullif(current_setting('kedu.identity_principal_id', true), '')::uuid;
  IF v_identity_actor IS NULL THEN
    v_auth_actor := auth.uid();
  END IF;
  INSERT INTO public.kedu_apartments_audit_log (
    table_name, record_id, action, actor_id, actor_identity_principal_id, old_row, new_row
  ) VALUES (
    tg_table_name,
    coalesce((to_jsonb(new)->>'id'), (to_jsonb(old)->>'id'), (to_jsonb(new)->>'user_id'), (to_jsonb(old)->>'user_id')),
    tg_op,
    v_auth_actor,
    v_identity_actor,
    CASE WHEN tg_op IN ('UPDATE', 'DELETE') THEN to_jsonb(old) END,
    CASE WHEN tg_op IN ('INSERT', 'UPDATE') THEN to_jsonb(new) END
  );
  IF tg_op = 'DELETE' THEN RETURN old; END IF;
  RETURN new;
END;
$$;

CREATE OR REPLACE FUNCTION public.kedu_apartments_admin_review_applicant(
  p_actor uuid, p_profile_id uuid, p_approved boolean
) RETURNS uuid
LANGUAGE plpgsql SECURITY DEFINER SET search_path = pg_catalog, public
AS $$
DECLARE v_id uuid;
BEGIN
  IF p_actor IS NULL OR p_profile_id IS NULL OR p_approved IS NULL THEN
    RAISE EXCEPTION 'Identity actor, application, and decision are required' USING errcode = '22023';
  END IF;
  PERFORM set_config('kedu.identity_principal_id', p_actor::text, true);
  UPDATE public.kedu_apartments_customer_profiles
    SET applicant_status = CASE WHEN p_approved THEN 'approved' ELSE 'declined' END,
        reviewed_by = NULL,
        reviewed_by_identity_principal_id = p_actor,
        reviewed_at = clock_timestamp(),
        updated_at = now()
    WHERE id = p_profile_id AND applicant_status = 'pending_review'
    RETURNING id INTO v_id;
  IF v_id IS NULL THEN RAISE EXCEPTION 'Pending customer application not found' USING errcode = 'P0002'; END IF;
  RETURN v_id;
END;
$$;

CREATE OR REPLACE FUNCTION public.kedu_apartments_admin_review_booking_request(
  p_actor uuid, p_request_id uuid, p_approved boolean
) RETURNS TABLE (request_id uuid, quoted_amount_ksh integer)
LANGUAGE plpgsql SECURITY DEFINER SET search_path = pg_catalog, public
AS $$
DECLARE
  v_request public.kedu_apartments_customer_booking_requests%rowtype;
  v_inventory public.kedu_apartments_inventory%rowtype;
  v_applicant_status text;
  v_active_count integer;
  v_amount bigint;
BEGIN
  IF p_actor IS NULL OR p_request_id IS NULL OR p_approved IS NULL THEN
    RAISE EXCEPTION 'Identity actor, request, and decision are required' USING errcode = '22023';
  END IF;
  SELECT * INTO v_request FROM public.kedu_apartments_customer_booking_requests WHERE id = p_request_id FOR UPDATE;
  IF NOT FOUND OR v_request.request_status <> 'pending_review' THEN RAISE EXCEPTION 'Pending booking request not found' USING errcode = 'P0002'; END IF;
  PERFORM set_config('kedu.identity_principal_id', p_actor::text, true);
  IF NOT p_approved THEN
    UPDATE public.kedu_apartments_customer_booking_requests
      SET request_status = 'declined', reviewed_by = NULL,
          reviewed_by_identity_principal_id = p_actor, reviewed_at = clock_timestamp(), updated_at = now()
      WHERE id = v_request.id;
    RETURN QUERY SELECT v_request.id, NULL::integer;
    RETURN;
  END IF;
  SELECT applicant_status INTO v_applicant_status FROM public.kedu_apartments_customer_profiles
    WHERE id = v_request.customer_profile_id;
  IF v_applicant_status IS DISTINCT FROM 'approved' THEN
    RAISE EXCEPTION 'Customer application must be approved before a room request can be approved' USING errcode = '55000';
  END IF;
  SELECT * INTO v_inventory FROM public.kedu_apartments_inventory WHERE id = v_request.inventory_id AND is_active FOR UPDATE;
  IF NOT FOUND OR NOT EXISTS (SELECT 1 FROM public.kedu_apartments_properties p WHERE p.id = v_inventory.property_id AND p.is_active) THEN
    RAISE EXCEPTION 'Selected inventory is unavailable' USING errcode = 'P0002';
  END IF;
  IF v_request.stay_type = 'short_stay' THEN
    IF v_inventory.booking_mode <> 'short_stay' OR NOT v_inventory.furnished OR v_inventory.nightly_rate_ksh IS NULL OR v_inventory.occupied_units <> 0 THEN
      RAISE EXCEPTION 'Short-stay inventory is not configured' USING errcode = '55000';
    END IF;
    SELECT coalesce(max((
      SELECT count(*) FROM public.kedu_apartments_customer_booking_requests r
      WHERE r.inventory_id = v_inventory.id AND r.id <> v_request.id
        AND r.request_status IN ('payment_due','payment_submitted','confirmed')
        AND r.start_date <= candidate.start_on AND r.end_date > candidate.start_on
    )), 0)::integer INTO v_active_count
    FROM (
      SELECT v_request.start_date AS start_on
      UNION
      SELECT r.start_date FROM public.kedu_apartments_customer_booking_requests r
      WHERE r.inventory_id = v_inventory.id AND r.id <> v_request.id
        AND r.request_status IN ('payment_due','payment_submitted','confirmed')
        AND r.start_date > v_request.start_date AND r.start_date < v_request.end_date
    ) candidate;
    IF v_active_count >= v_inventory.total_units THEN RAISE EXCEPTION 'No capacity for the selected dates' USING errcode = '55000'; END IF;
    v_amount := v_inventory.nightly_rate_ksh * (v_request.end_date - v_request.start_date);
  ELSE
    IF v_inventory.booking_mode <> 'monthly' THEN RAISE EXCEPTION 'Monthly rental inventory is not configured' USING errcode = '55000'; END IF;
    SELECT coalesce(max((
      SELECT count(*) FROM public.kedu_apartments_customer_booking_requests r
      WHERE r.inventory_id = v_inventory.id AND r.id <> v_request.id
        AND r.request_status IN ('payment_due','payment_submitted')
        AND r.start_date <= candidate.start_on AND r.end_date > candidate.start_on
    )), 0)::integer INTO v_active_count
    FROM (
      SELECT v_request.start_date AS start_on
      UNION
      SELECT r.start_date FROM public.kedu_apartments_customer_booking_requests r
      WHERE r.inventory_id = v_inventory.id AND r.id <> v_request.id
        AND r.request_status IN ('payment_due','payment_submitted')
        AND r.start_date > v_request.start_date AND r.start_date < v_request.end_date
    ) candidate;
    IF v_active_count >= v_inventory.available_units THEN RAISE EXCEPTION 'No monthly capacity for the selected dates' USING errcode = '55000'; END IF;
    v_amount := v_inventory.monthly_rent_ksh * v_request.requested_months;
  END IF;
  IF v_amount <= 0 OR v_amount > 100000000 THEN RAISE EXCEPTION 'Approved amount is outside the supported range' USING errcode = '22003'; END IF;
  UPDATE public.kedu_apartments_customer_booking_requests
    SET request_status = 'payment_due',
        rate_ksh = CASE WHEN v_request.stay_type = 'short_stay' THEN v_inventory.nightly_rate_ksh ELSE v_inventory.monthly_rent_ksh END,
        quoted_amount_ksh = v_amount::integer,
        reviewed_by = NULL,
        reviewed_by_identity_principal_id = p_actor,
        reviewed_at = clock_timestamp(),
        updated_at = now()
    WHERE id = v_request.id;
  RETURN QUERY SELECT v_request.id, v_amount::integer;
END;
$$;

CREATE OR REPLACE FUNCTION public.kedu_apartments_admin_verify_customer_payment(
  p_actor uuid, p_payment_id uuid, p_verified_reference text
) RETURNS uuid
LANGUAGE plpgsql SECURITY DEFINER SET search_path = pg_catalog, public
AS $$
DECLARE
  v_payment public.kedu_apartments_customer_booking_payments%rowtype;
  v_request public.kedu_apartments_customer_booking_requests%rowtype;
  v_receipt text;
BEGIN
  IF p_actor IS NULL OR p_payment_id IS NULL THEN RAISE EXCEPTION 'Identity actor and payment are required' USING errcode = '22023'; END IF;
  IF p_verified_reference IS NULL OR char_length(btrim(p_verified_reference)) NOT BETWEEN 1 AND 200 THEN
    RAISE EXCEPTION 'Verified Till reference is required' USING errcode = '22023';
  END IF;
  SELECT * INTO v_payment FROM public.kedu_apartments_customer_booking_payments WHERE id = p_payment_id FOR UPDATE;
  IF NOT FOUND OR v_payment.payment_status <> 'pending_verification' THEN RAISE EXCEPTION 'Unverified customer payment not found' USING errcode = 'P0002'; END IF;
  SELECT * INTO v_request FROM public.kedu_apartments_customer_booking_requests WHERE id = v_payment.booking_request_id FOR UPDATE;
  IF NOT FOUND OR v_request.request_status <> 'payment_submitted' OR v_request.quoted_amount_ksh <> v_payment.amount_ksh THEN
    RAISE EXCEPTION 'Payment does not match an approved request' USING errcode = '55000';
  END IF;
  PERFORM set_config('kedu.identity_principal_id', p_actor::text, true);
  IF v_request.stay_type = 'monthly' THEN
    UPDATE public.kedu_apartments_customer_booking_requests SET request_status = 'confirmed', updated_at = now() WHERE id = v_request.id;
    UPDATE public.kedu_apartments_inventory SET available_units = available_units - 1, occupied_units = occupied_units + 1, updated_at = now()
      WHERE id = v_request.inventory_id AND is_active AND available_units > 0 AND booking_mode = 'monthly';
    IF NOT FOUND THEN RAISE EXCEPTION 'No monthly unit is available; verification rolled back' USING errcode = '55000'; END IF;
  ELSE
    UPDATE public.kedu_apartments_customer_booking_requests SET request_status = 'confirmed', updated_at = now() WHERE id = v_request.id;
  END IF;
  v_receipt := 'KAP-' || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 12));
  UPDATE public.kedu_apartments_customer_booking_payments
    SET payment_status = 'verified', admin_verified_reference = btrim(p_verified_reference),
        verified_by = NULL, verified_by_identity_principal_id = p_actor,
        verified_at = clock_timestamp(), receipt_code = v_receipt
    WHERE id = v_payment.id;
  RETURN v_payment.id;
END;
$$;

CREATE OR REPLACE FUNCTION public.kedu_apartments_configure_booking_mode(
  p_actor uuid, p_inventory_id uuid, p_booking_mode text, p_furnished boolean, p_nightly_rate_ksh integer
) RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path = pg_catalog, public
AS $$
DECLARE v_current_mode text;
BEGIN
  IF p_actor IS NULL OR p_inventory_id IS NULL THEN RAISE EXCEPTION 'Identity actor and inventory are required' USING errcode = '22023'; END IF;
  IF p_booking_mode IS NULL OR p_booking_mode NOT IN ('monthly','short_stay') THEN RAISE EXCEPTION 'Invalid booking mode' USING errcode = '22023'; END IF;
  IF p_booking_mode = 'short_stay' AND (p_furnished IS DISTINCT FROM true OR p_nightly_rate_ksh IS NULL OR p_nightly_rate_ksh < 1) THEN
    RAISE EXCEPTION 'Short-stay inventory must be furnished and have a configured nightly price' USING errcode = '22023';
  END IF;
  IF p_booking_mode = 'monthly' AND p_nightly_rate_ksh IS NOT NULL THEN RAISE EXCEPTION 'Monthly-only inventory cannot have a nightly rate' USING errcode = '22023'; END IF;
  PERFORM set_config('kedu.identity_principal_id', p_actor::text, true);
  SELECT booking_mode INTO v_current_mode FROM public.kedu_apartments_inventory WHERE id = p_inventory_id AND is_active FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'Active inventory not found' USING errcode = 'P0002'; END IF;
  IF p_booking_mode IS DISTINCT FROM v_current_mode AND EXISTS (
    SELECT 1 FROM public.kedu_apartments_customer_booking_requests r
    WHERE r.inventory_id = p_inventory_id
      AND (r.request_status IN ('pending_review','payment_due','payment_submitted')
        OR (r.request_status = 'confirmed' AND r.end_date > (now() AT TIME ZONE 'Africa/Nairobi')::date))
  ) THEN RAISE EXCEPTION 'Resolve active customer requests before changing inventory booking mode' USING errcode = '55000'; END IF;
  UPDATE public.kedu_apartments_inventory
    SET booking_mode = p_booking_mode,
        furnished = (p_booking_mode = 'short_stay' AND p_furnished),
        nightly_rate_ksh = CASE WHEN p_booking_mode = 'short_stay' THEN p_nightly_rate_ksh ELSE NULL END,
        updated_at = now()
    WHERE id = p_inventory_id AND is_active AND (p_booking_mode <> 'short_stay' OR occupied_units = 0);
  IF NOT FOUND THEN RAISE EXCEPTION 'Inventory not found or occupied monthly units cannot be converted to short stay' USING errcode = '55000'; END IF;
END;
$$;

REVOKE ALL ON FUNCTION public.kedu_apartments_admin_review_applicant(uuid,uuid,boolean) FROM public, anon, authenticated;
REVOKE ALL ON FUNCTION public.kedu_apartments_admin_review_booking_request(uuid,uuid,boolean) FROM public, anon, authenticated;
REVOKE ALL ON FUNCTION public.kedu_apartments_admin_verify_customer_payment(uuid,uuid,text) FROM public, anon, authenticated;
REVOKE ALL ON FUNCTION public.kedu_apartments_configure_booking_mode(uuid,uuid,text,boolean,integer) FROM public, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.kedu_apartments_admin_review_applicant(uuid,uuid,boolean) TO service_role;
GRANT EXECUTE ON FUNCTION public.kedu_apartments_admin_review_booking_request(uuid,uuid,boolean) TO service_role;
GRANT EXECUTE ON FUNCTION public.kedu_apartments_admin_verify_customer_payment(uuid,uuid,text) TO service_role;
GRANT EXECUTE ON FUNCTION public.kedu_apartments_configure_booking_mode(uuid,uuid,text,boolean,integer) TO service_role;

COMMENT ON FUNCTION public.kedu_apartments_admin_review_applicant(uuid,uuid,boolean)
  IS 'Service-role-only mutation. The application server must authenticate Kedu Identity AAL2 and verify the scoped Apartments review permission before calling.';
COMMENT ON FUNCTION public.kedu_apartments_admin_review_booking_request(uuid,uuid,boolean)
  IS 'Service-role-only mutation. The application server must authenticate Kedu Identity AAL2 and verify the scoped Apartments review permission before calling.';
COMMENT ON FUNCTION public.kedu_apartments_admin_verify_customer_payment(uuid,uuid,text)
  IS 'Service-role-only mutation. The application server must authenticate Kedu Identity AAL2 and verify apartments.finance.verify before calling.';
COMMENT ON FUNCTION public.kedu_apartments_configure_booking_mode(uuid,uuid,text,boolean,integer)
  IS 'Service-role-only mutation. The application server must authenticate Kedu Identity AAL2 and verify apartments.inventory.manage before calling.';
