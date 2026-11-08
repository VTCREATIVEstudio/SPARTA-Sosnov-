begin;

-- T031-SEC-01: reduce app-role grants without changing RLS policies or
-- anonymous column-level read contracts. PUBLIC function EXECUTE is global
-- in PostgreSQL and cannot be revoked for one schema only. This global
-- default change applies only to future functions created by postgres; each
-- future callable function must receive an explicit grant in its migration.
alter default privileges for role postgres
  revoke execute on functions from public;

alter default privileges for role postgres in schema public
  revoke all on tables from anon, authenticated, service_role;
alter default privileges for role postgres in schema public
  revoke usage, select, update on sequences from anon, authenticated, service_role;
alter default privileges for role postgres in schema public
  revoke execute on functions from anon, authenticated, service_role;

-- Do not touch supabase_admin defaults. It is platform-owned/superuser, and
-- changing its ACL is outside this application's authority and migration.

-- RLS does not govern TRUNCATE, REFERENCES, TRIGGER or MAINTAIN. No app role
-- needs those privileges. Preserve existing anon SELECT/table and column ACLs.
revoke truncate, references, trigger, maintain
  on all tables in schema public from public, anon, authenticated;

-- Keep authenticated SELECT and its RLS policies; replace broad DML grants
-- with the operations represented by current authenticated policies.
revoke insert, update, delete on all tables in schema public from public, anon, authenticated;
grant insert, update, delete on all tables in schema public to authenticated;
revoke insert, delete on table public.site_settings from authenticated;
revoke insert on table public.profiles from authenticated;
revoke insert, update, delete on table public.audit_log from authenticated;

-- service_role is an elevated server-only role. Preserve its existing table
-- grants; it is deliberately not intended for browser/client use.

-- No API role needs sequence mutation. Existing server-side inserts retain
-- USAGE/SELECT while sequence UPDATE is removed.
revoke all privileges on all sequences in schema public from public, anon, authenticated;
revoke update on all sequences in schema public from service_role;

-- Keep the public match read model callable only by anon. The helper is
-- SECURITY DEFINER with an empty search_path and an allowlisted JSON contract.
revoke all on function public.get_public_matches(
  text, public.match_status, uuid, uuid, timestamptz, timestamptz, text, integer, integer
) from public, anon, authenticated, service_role;
grant execute on function public.get_public_matches(
  text, public.match_status, uuid, uuid, timestamptz, timestamptz, text, integer, integer
) to anon;

-- Constraint helpers must remain callable by roles that write application
-- rows. Trigger functions do not need direct API EXECUTE grants.
revoke all on function public.is_valid_slug(text)
  from public, anon, authenticated, service_role;
grant execute on function public.is_valid_slug(text) to authenticated, service_role;

revoke all on function public.set_updated_at()
  from public, anon, authenticated, service_role;
revoke all on function public.prevent_audit_log_mutation()
  from public, anon, authenticated, service_role;
revoke all on function public.set_match_name_snapshots()
  from public, anon, authenticated, service_role;

-- Private schema is not exposed through the Data API. Preserve only the
-- authenticated RLS capability helper and the write-time content validators.
revoke all on function private.has_capability(text)
  from public, anon, authenticated, service_role;
grant execute on function private.has_capability(text) to authenticated;

revoke all on function private.is_valid_public_content_link(text)
  from public, anon, authenticated, service_role;
grant execute on function private.is_valid_public_content_link(text)
  to authenticated, service_role;
revoke all on function private.is_valid_public_article_body(jsonb)
  from public, anon, authenticated, service_role;
grant execute on function private.is_valid_public_article_body(jsonb)
  to authenticated, service_role;

revoke all on function private.handle_new_auth_user()
  from public, anon, authenticated, service_role;

commit;
