begin;

-- T031-SEC-02A: remove only the three table privileges that no application
-- API role needs. RLS does not constrain TRUNCATE, and these DDL privileges
-- are unrelated to the existing capability-gated DML contract.
revoke truncate, references, trigger
  on all tables in schema public
  from authenticated;

-- Future objects created by the normal migration owner must remain closed
-- until an application migration grants the exact access they need. The
-- schema-scoped table/sequence/function revokes remove Supabase's role ACL
-- defaults for postgres-owned public objects while leaving existing objects
-- and platform-owned defaults untouched.
alter default privileges for role postgres in schema public
  revoke all on tables from anon, authenticated, service_role;

alter default privileges for role postgres in schema public
  revoke all on sequences from anon, authenticated, service_role;

alter default privileges for role postgres in schema public
  revoke all on functions from anon, authenticated, service_role;

-- PostgreSQL's PUBLIC EXECUTE default is global. A schema-scoped REVOKE
-- cannot cancel it, so future postgres-created functions in every schema
-- require an explicit grant. Existing function ACLs are unchanged.
alter default privileges for role postgres
  revoke execute on functions from public;

commit;
