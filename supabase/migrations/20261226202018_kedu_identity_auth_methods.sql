-- Allow Identity accounts to use Supabase Auth email/password or optional Google OAuth.
-- Provider identities are Supabase Auth subjects; the credential method is not the subject.
-- Apply only to the dedicated Kedu Identity Pilot project.

do $$
declare
  v_signature regprocedure;
  v_definition text;
  v_signatures regprocedure[] := array[
    'public.kedu_identity_bootstrap_first_admin(uuid,text,text,text,text)'::regprocedure,
    'public.kedu_identity_accept_invitation(text,uuid,text,text,text)'::regprocedure
  ];
begin
  foreach v_signature in array v_signatures loop
    v_definition := pg_catalog.pg_get_functiondef(v_signature);
    if pg_catalog.strpos(v_definition, '''google''') = 0 then
      raise exception 'Expected Google-only provider marker was not found in %', v_signature;
    end if;
    v_definition := pg_catalog.replace(v_definition, '''google''', '''supabase_auth''');
    execute v_definition;
  end loop;
end;
$$;
