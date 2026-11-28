-- Synthetic-only fixture copied by the isolated verifier as a temporary
-- pre-candidate migration. Never add this file to supabase/migrations.
do $$
begin
  if not exists (select 1 from pg_roles where rolname = 't031_sec02a_alt_owner') then
    create role t031_sec02a_alt_owner nologin;
  end if;
end;
$$;

grant usage, create on schema public to t031_sec02a_alt_owner;

-- Adversarial global defaults: schema-only REVOKEs cannot remove these.
alter default privileges for role postgres
  grant all on tables to anon, authenticated, service_role;
alter default privileges for role postgres
  grant all on sequences to anon, authenticated, service_role;
alter default privileges for role postgres
  grant execute on functions to anon, authenticated, service_role, public;

-- Adversarial schema defaults: these must be removed separately from global.
alter default privileges for role postgres in schema public
  grant all on tables to anon, authenticated, service_role;
alter default privileges for role postgres in schema public
  grant all on sequences to anon, authenticated, service_role;
alter default privileges for role postgres in schema public
  grant execute on functions to anon, authenticated, service_role;
alter default privileges for role postgres in schema private
  grant all on tables to anon, authenticated, service_role;
alter default privileges for role postgres in schema private
  grant all on sequences to anon, authenticated, service_role;
alter default privileges for role postgres in schema private
  grant execute on functions to anon, authenticated, service_role;
alter default privileges for role postgres in schema private
  grant execute on functions to public;


-- A different object creator keeps its own default ACL; the candidate must
-- neither mutate it nor revoke its out-of-scope object privileges.
grant t031_sec02a_alt_owner to postgres;
set role t031_sec02a_alt_owner;
alter default privileges grant all on tables to anon, authenticated, service_role;
alter default privileges grant all on sequences to anon, authenticated, service_role;
alter default privileges grant execute on functions to anon, authenticated, service_role, public;
create table public.t031_sec_02a_out_of_scope_probe (id integer primary key);
reset role;
revoke t031_sec02a_alt_owner from postgres;
