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
), app_roles(role_name) as (
  values ('anon'), ('authenticated'), ('service_role')
), table_privileges(privilege) as (
  values
    ('SELECT'), ('INSERT'), ('UPDATE'), ('DELETE'),
  ('TRUNCATE'), ('REFERENCES'), ('TRIGGER'), ('MAINTAIN')
)
select
  'table' as object_type,
  format('public.%I', t.table_name) as object_name,
  r.role_name,
  string_agg(p.privilege, ',' order by p.privilege)
    filter (where has_table_privilege(r.role_name, format('public.%I', t.table_name), p.privilege))
    as effective_privileges
from app_tables t
cross join app_roles r
cross join table_privileges p
group by t.table_name, r.role_name
union all
select
  'sequence', format('%I.%I', n.nspname, c.relname), r.role_name,
  string_agg(p.privilege, ',' order by p.privilege)
    filter (where has_sequence_privilege(r.role_name, c.oid, p.privilege))
from pg_class c
join pg_namespace n on n.oid = c.relnamespace
cross join app_roles r
cross join (values ('USAGE'), ('SELECT'), ('UPDATE')) p(privilege)
where n.nspname = 'public' and c.relkind = 'S'
group by n.nspname, c.relname, r.role_name
union all
select
  'function', p.oid::regprocedure::text, r.role_name,
  case when has_function_privilege(r.role_name, p.oid, 'EXECUTE') then 'EXECUTE' else '' end
from pg_proc p
join pg_namespace n on n.oid = p.pronamespace
cross join app_roles r
where (n.nspname = 'public' and p.proname in (
  'get_public_matches', 'is_valid_slug', 'set_updated_at',
  'prevent_audit_log_mutation', 'set_match_name_snapshots'
)) or (n.nspname = 'private' and p.proname in (
  'has_capability', 'is_valid_public_content_link',
  'is_valid_public_article_body', 'handle_new_auth_user'
))
order by object_type, object_name, role_name;
