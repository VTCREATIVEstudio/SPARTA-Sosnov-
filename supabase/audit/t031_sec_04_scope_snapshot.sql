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
), app_sequences(sequence_oid) as (
  select distinct s.oid
  from app_tables t
  join pg_namespace tn on tn.nspname = 'public'
  join pg_class c on c.relnamespace = tn.oid and c.relname = t.table_name and c.relkind in ('r', 'p')
  join pg_depend d on d.refclassid = 'pg_class'::regclass and d.refobjid = c.oid
    and d.classid = 'pg_class'::regclass and d.deptype in ('a', 'i')
  join pg_class s on s.oid = d.objid and s.relkind = 'S'
)
select
  c.relname as object_name,
  c.relkind as object_kind,
  pg_get_userbyid(c.relowner) as object_owner,
  coalesce(c.relacl::text, '') as direct_acl,
  has_table_privilege('anon', c.oid, 'TRUNCATE') as anon_truncate,
  has_table_privilege('anon', c.oid, 'REFERENCES') as anon_references,
  has_table_privilege('anon', c.oid, 'TRIGGER') as anon_trigger,
  has_table_privilege('anon', c.oid, 'MAINTAIN') as anon_maintain,
  has_table_privilege('authenticated', c.oid, 'TRUNCATE') as authenticated_truncate,
  has_table_privilege('authenticated', c.oid, 'REFERENCES') as authenticated_references,
  has_table_privilege('authenticated', c.oid, 'TRIGGER') as authenticated_trigger,
  has_table_privilege('authenticated', c.oid, 'MAINTAIN') as authenticated_maintain
from pg_class c
join pg_namespace n on n.oid = c.relnamespace
where n.nspname = 'public' and c.relkind in ('r', 'p', 'v', 'm', 'f', 'S')
  and not (c.relname = any (select table_name from app_tables))
  and c.oid not in (select sequence_oid from app_sequences)
order by c.relname;
