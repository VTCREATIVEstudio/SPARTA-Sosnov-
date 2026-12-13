-- Admin RPCs are called through the authenticated SSR client after capability
-- checks. Keep the Supabase service role for server table/Storage workflows,
-- but remove its unnecessary direct EXECUTE grant on public admin functions.
do $$
declare
  admin_rpc regprocedure;
begin
  for admin_rpc in
    select p.oid::regprocedure
    from pg_proc p
    join pg_namespace n on n.oid = p.pronamespace
    where n.nspname = 'public'
      and left(p.proname, 6) = 'admin_'
  loop
    execute format('revoke execute on function %s from service_role', admin_rpc);
  end loop;
end;
$$;
