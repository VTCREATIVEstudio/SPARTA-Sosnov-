-- Read-only hosted/synthetic catalog inventory for T031-SEC review.
-- Every SELECT is safe to run against a pre-approved read-only snapshot.

-- 1. Application table owners and direct/effective grantors for every API role.
with app_tables(table_name) as (
  values
    ('media_assets'), ('seasons'), ('teams'), ('players'), ('staff_members'),
    ('competitions'), ('opponents'), ('venues'), ('article_categories'),
    ('partner_tiers'), ('team_seasons'), ('player_team_memberships'),
    ('team_staff_memberships'), ('competition_editions'),
    ('competition_team_entries'), ('matches'), ('standing_entries'),
    ('club_pages'), ('articles'), ('galleries'), ('gallery_media'),
    ('partners'), ('events'), ('site_settings'), ('redirects'), ('profiles'),
    ('roles'), ('capabilities'), ('role_capabilities'), ('user_roles'),
    ('audit_log')
), api_roles(role_name, role_oid) as (
  select v.role_name, r.oid
  from (values ('anon'), ('authenticated'), ('service_role')) v(role_name)
  join pg_roles r on r.rolname = v.role_name
), privileges(privilege) as (
  values
    ('SELECT'), ('INSERT'), ('UPDATE'), ('DELETE'), ('TRUNCATE'),
    ('REFERENCES'), ('TRIGGER'), ('MAINTAIN')
)
select
  'application_table_privilege' as record_type,
  format('public.%I', t.table_name) as object_name,
  pg_get_userbyid(c.relowner) as object_owner,
  r.role_name,
  p.privilege,
  has_table_privilege(r.role_oid, c.oid, p.privilege) as effective,
  coalesce(string_agg(distinct case when a.grantee = 0 then 'PUBLIC'
      else a.grantee::regrole::text end, ', ' order by case when a.grantee = 0 then 'PUBLIC'
      else a.grantee::regrole::text end), '') as effective_acl_grantees,
  coalesce(string_agg(distinct a.grantor::regrole::text, ', ' order by a.grantor::regrole::text), '') as direct_grantors
from app_tables t
join pg_namespace n on n.nspname = 'public'
join pg_class c on c.relnamespace = n.oid and c.relname = t.table_name and c.relkind in ('r', 'p')
cross join api_roles r
cross join privileges p
left join lateral aclexplode(c.relacl) a
  on a.privilege_type = p.privilege
 and case when a.grantee = 0 then true
   else pg_has_role(r.role_oid, a.grantee, 'USAGE') end
group by t.table_name, c.relowner, r.role_name, r.role_oid, c.oid, p.privilege
order by object_name, r.role_name, p.privilege;

-- 2. Public relations outside the 31-table application allowlist. These are
-- not modified by the candidate; inspect extension/platform ownership here.
with app_tables(table_name) as (
  values
    ('media_assets'), ('seasons'), ('teams'), ('players'), ('staff_members'),
    ('competitions'), ('opponents'), ('venues'), ('article_categories'),
    ('partner_tiers'), ('team_seasons'), ('player_team_memberships'),
    ('team_staff_memberships'), ('competition_editions'),
    ('competition_team_entries'), ('matches'), ('standing_entries'),
    ('club_pages'), ('articles'), ('galleries'), ('gallery_media'),
    ('partners'), ('events'), ('site_settings'), ('redirects'), ('profiles'),
    ('roles'), ('capabilities'), ('role_capabilities'), ('user_roles'),
    ('audit_log')
)
select
  'public_object_outside_application_allowlist' as record_type,
  format('public.%I', c.relname) as object_name,
  case c.relkind when 'S' then 'sequence' when 'v' then 'view'
    when 'm' then 'materialized view' when 'f' then 'foreign table'
    else 'table' end as object_type,
  pg_get_userbyid(c.relowner) as object_owner,
  coalesce(c.relacl::text, '') as direct_acl
from pg_class c
join pg_namespace n on n.oid = c.relnamespace
where n.nspname = 'public'
  and c.relkind in ('r', 'p', 'v', 'm', 'f', 'S')
  and not (c.relname = any (select table_name from app_tables))
order by object_name;

-- 3. Defaults are separated by creator and by global (namespace 0) vs schema.
select
  'default_acl' as record_type,
  d.defaclrole::regrole::text as creator_role,
  case when d.defaclnamespace = 0 then '<global>' else d.defaclnamespace::regnamespace::text end as scope,
  case d.defaclobjtype when 'r' then 'tables' when 'S' then 'sequences'
    when 'f' then 'functions' when 'T' then 'types' when 'n' then 'schemas' end as object_type,
  case a.grantee when 0 then 'PUBLIC' else a.grantee::regrole::text end as grantee,
  a.privilege_type,
  a.is_grantable,
  a.grantor::regrole::text as grantor
from pg_default_acl d
cross join lateral aclexplode(d.defaclacl) a
order by creator_role, scope, object_type, grantee, privilege_type;

-- 4. Effective role inheritance paths that can add privileges after a direct
-- REVOKE. PostgreSQL 16+ membership options are included for hosted PG17.
with recursive role_paths(api_role, reached_role, role_path, depth) as (
  select r.rolname, r.oid, array[r.rolname]::text[], 0
  from pg_roles r
  where r.rolname in ('anon', 'authenticated', 'service_role')
  union all
  select rp.api_role, m.roleid,
    rp.role_path || parent.rolname, rp.depth + 1
  from role_paths rp
  join pg_auth_members m on m.member = rp.reached_role
  join pg_roles parent on parent.oid = m.roleid
  where not parent.rolname = any (rp.role_path)
)
select
  'role_inheritance' as record_type,
  rp.api_role,
  rp.role_path,
  parent.rolname as inherited_role,
  m.admin_option,
  m.inherit_option,
  m.set_option
from role_paths rp
join pg_roles parent on parent.oid = rp.reached_role
left join pg_auth_members m on m.member = (
  select child.oid from pg_roles child where child.rolname = rp.role_path[array_length(rp.role_path, 1) - 1]
)
and m.roleid = rp.reached_role
where rp.depth > 0
order by rp.api_role, rp.depth, rp.role_path;

-- 5. Existing public sequences and the application RPC/helper EXECUTE allowlist.
select
  'public_sequence' as record_type,
  format('%I.%I', n.nspname, c.relname) as object_name,
  pg_get_userbyid(c.relowner) as object_owner,
  coalesce(c.relacl::text, '') as direct_acl,
  has_sequence_privilege('anon', c.oid, 'USAGE') as anon_usage,
  has_sequence_privilege('authenticated', c.oid, 'USAGE') as authenticated_usage,
  has_sequence_privilege('service_role', c.oid, 'USAGE') as service_role_usage
from pg_class c
join pg_namespace n on n.oid = c.relnamespace
where n.nspname = 'public' and c.relkind = 'S'
order by object_name;

select
  'application_function' as record_type,
  p.oid::regprocedure::text as object_name,
  n.nspname as schema_name,
  pg_get_userbyid(p.proowner) as object_owner,
  p.prosecdef as security_definer,
  coalesce(array_to_string(p.proconfig, ', '), '') as function_settings,
  coalesce(p.proacl::text, '') as direct_acl,
  has_function_privilege('anon', p.oid, 'EXECUTE') as anon_execute,
  has_function_privilege('authenticated', p.oid, 'EXECUTE') as authenticated_execute,
  has_function_privilege('service_role', p.oid, 'EXECUTE') as service_role_execute
from pg_proc p
join pg_namespace n on n.oid = p.pronamespace
where (n.nspname = 'public' and p.proname in (
  'get_public_matches', 'is_valid_slug', 'set_updated_at',
  'prevent_audit_log_mutation', 'set_match_name_snapshots'
)) or (n.nspname = 'private' and p.proname in (
  'has_capability', 'is_valid_public_content_link',
  'is_valid_public_article_body', 'handle_new_auth_user'
))
order by object_name;
