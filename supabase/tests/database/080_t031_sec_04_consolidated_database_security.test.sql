begin;

create extension if not exists pgtap with schema extensions;
select no_plan();

with app_tables(name) as (values
  ('media_assets'), ('seasons'), ('teams'), ('players'), ('staff_members'),
  ('competitions'), ('opponents'), ('venues'), ('article_categories'),
  ('partner_tiers'), ('team_seasons'), ('player_team_memberships'),
  ('team_staff_memberships'), ('competition_editions'),
  ('competition_team_entries'), ('matches'), ('standing_entries'),
  ('club_pages'), ('articles'), ('galleries'), ('gallery_media'), ('partners'),
  ('events'), ('site_settings'), ('redirects'), ('profiles'), ('roles'),
  ('capabilities'), ('role_capabilities'), ('user_roles'), ('audit_log')
)
select is((select count(*)::integer from app_tables), 31, 'the security contract covers all 31 application tables');

with app_tables(name) as (values
  ('media_assets'), ('seasons'), ('teams'), ('players'), ('staff_members'),
  ('competitions'), ('opponents'), ('venues'), ('article_categories'),
  ('partner_tiers'), ('team_seasons'), ('player_team_memberships'),
  ('team_staff_memberships'), ('competition_editions'),
  ('competition_team_entries'), ('matches'), ('standing_entries'),
  ('club_pages'), ('articles'), ('galleries'), ('gallery_media'), ('partners'),
  ('events'), ('site_settings'), ('redirects'), ('profiles'), ('roles'),
  ('capabilities'), ('role_capabilities'), ('user_roles'), ('audit_log')
), public_reads(name) as (values
  ('seasons'), ('teams'), ('players'), ('staff_members'), ('competitions'),
  ('opponents'), ('venues'), ('article_categories'), ('partner_tiers'),
  ('team_seasons'), ('player_team_memberships'), ('team_staff_memberships'),
  ('competition_editions'), ('competition_team_entries'), ('matches'),
  ('standing_entries'), ('club_pages'), ('galleries'), ('gallery_media'),
  ('partners'), ('events'), ('redirects')
), insert_allow(name) as (values
  ('seasons'), ('teams'), ('players'), ('staff_members'),
  ('competitions'), ('opponents'), ('venues'), ('article_categories'),
  ('partner_tiers'), ('team_seasons'), ('player_team_memberships'),
  ('team_staff_memberships'), ('competition_editions'),
  ('competition_team_entries'), ('matches'), ('standing_entries'),
  ('club_pages'), ('articles'), ('galleries'), ('gallery_media'), ('partners'),
  ('events'), ('redirects')
), update_allow(name) as (
  select name from app_tables where name not in (
    'audit_log', 'media_assets', 'profiles', 'roles', 'capabilities',
    'role_capabilities', 'user_roles'
  )
), delete_allow(name) as (select name from app_tables where false),
expected(role_name, name, privilege, allowed) as (
  select 'anon', t.name, p.privilege, p.privilege = 'SELECT' and r.name is not null
  from app_tables t cross join (values ('SELECT'), ('INSERT'), ('UPDATE'), ('DELETE'),
    ('TRUNCATE'), ('REFERENCES'), ('TRIGGER'), ('MAINTAIN')) p(privilege)
  left join public_reads r on r.name = t.name
  union all
  select 'authenticated', t.name, p.privilege,
    case p.privilege when 'SELECT' then true when 'INSERT' then i.name is not null
      when 'UPDATE' then u.name is not null when 'DELETE' then d.name is not null else false end
  from app_tables t cross join (values ('SELECT'), ('INSERT'), ('UPDATE'), ('DELETE'),
    ('TRUNCATE'), ('REFERENCES'), ('TRIGGER'), ('MAINTAIN')) p(privilege)
  left join insert_allow i on i.name = t.name
  left join update_allow u on u.name = t.name
  left join delete_allow d on d.name = t.name
  union all
  select 'service_role', t.name, p.privilege,
    case
      when t.name = 'audit_log' and p.privilege in ('INSERT', 'UPDATE', 'DELETE', 'TRUNCATE') then false
      when p.privilege in ('DELETE', 'TRUNCATE') then false
      else true
    end
  from app_tables t cross join (values ('SELECT'), ('INSERT'), ('UPDATE'), ('DELETE'),
    ('TRUNCATE'), ('REFERENCES'), ('TRIGGER'), ('MAINTAIN')) p(privilege)
), actual as (
  select e.role_name, e.name, e.privilege, e.allowed,
    case when e.role_name = 'anon'
      then has_table_privilege(e.role_name, format('public.%I', e.name), e.privilege)
      else has_table_privilege(e.role_name, format('public.%I', e.name), e.privilege)
    end as granted
  from expected e
)
select is((select count(*)::integer from actual where allowed is distinct from granted), 0,
  'anon, authenticated and service_role match the final ADMIN FINAL table privilege matrix');

select is((select count(*)::integer from pg_class c join pg_namespace n on n.oid = c.relnamespace
  where n.nspname = 'public' and c.relname = any(array[
    'media_assets','seasons','teams','players','staff_members','competitions','opponents','venues',
    'article_categories','partner_tiers','team_seasons','player_team_memberships','team_staff_memberships',
    'competition_editions','competition_team_entries','matches','standing_entries','club_pages','articles',
    'galleries','gallery_media','partners','events','site_settings','redirects','profiles','roles',
    'capabilities','role_capabilities','user_roles','audit_log'
  ]) and c.relkind in ('r','p') and c.relrowsecurity), 31,
  'all application tables keep RLS enabled');

select ok(not exists (
  select 1 from pg_class c join pg_namespace n on n.oid = c.relnamespace
  cross join lateral aclexplode(coalesce(c.relacl, acldefault('r', c.relowner))) a
  where n.nspname = 'public' and c.relname = any(array[
    'media_assets','seasons','teams','players','staff_members','competitions','opponents','venues',
    'article_categories','partner_tiers','team_seasons','player_team_memberships','team_staff_memberships',
    'competition_editions','competition_team_entries','matches','standing_entries','club_pages','articles',
    'galleries','gallery_media','partners','events','site_settings','redirects','profiles','roles',
    'capabilities','role_capabilities','user_roles','audit_log'
  ]) and c.relkind in ('r','p') and a.grantee = 0
), 'no application table has a direct PUBLIC grant');

select ok(not exists (
  select 1 from pg_class c join pg_namespace n on n.oid = c.relnamespace
  cross join lateral aclexplode(coalesce(c.relacl, acldefault('r', c.relowner))) a
  where n.nspname = 'public' and c.relname = any(array[
    'media_assets','seasons','teams','players','staff_members','competitions','opponents','venues',
    'article_categories','partner_tiers','team_seasons','player_team_memberships','team_staff_memberships',
    'competition_editions','competition_team_entries','matches','standing_entries','club_pages','articles',
    'galleries','gallery_media','partners','events','site_settings','redirects','profiles','roles',
    'capabilities','role_capabilities','user_roles','audit_log'
  ]) and c.relkind in ('r','p') and a.grantee in ('anon'::regrole,'authenticated'::regrole,'service_role'::regrole)
    and a.is_grantable
), 'application API grants carry no grant option');

select ok(not exists (
  select 1 from pg_class c join pg_namespace n on n.oid = c.relnamespace
  join pg_attribute att on att.attrelid = c.oid and att.attnum > 0 and not att.attisdropped
  cross join lateral aclexplode(att.attacl) a
  where n.nspname = 'public' and c.relname = any(array[
    'media_assets','seasons','teams','players','staff_members','competitions','opponents','venues',
    'article_categories','partner_tiers','team_seasons','player_team_memberships','team_staff_memberships',
    'competition_editions','competition_team_entries','matches','standing_entries','club_pages','articles',
    'galleries','gallery_media','partners','events','site_settings','redirects','profiles','roles',
    'capabilities','role_capabilities','user_roles','audit_log'
  ]) and c.relkind in ('r','p') and (a.grantee = 0 or a.grantee = 'authenticated'::regrole
    or (a.grantee = 'anon'::regrole and a.privilege_type <> 'SELECT'))
), 'only anonymous SELECT column ACLs may remain on application tables');

select is((select count(*)::integer from pg_class c join pg_namespace n on n.oid = c.relnamespace
  where n.nspname = 'public' and c.relname in ('media_assets','articles','site_settings')
    and c.relkind in ('r','p') and has_table_privilege('anon', c.oid, 'SELECT')), 0,
  'F4 protected tables have no anonymous table-level SELECT');

select ok(
  has_column_privilege('anon', 'public.media_assets', 'object_path', 'SELECT')
  and has_column_privilege('anon', 'public.articles', 'body', 'SELECT')
  and has_column_privilege('anon', 'public.site_settings', 'contact', 'SELECT')
  and not has_column_privilege('anon', 'public.media_assets', 'original_filename', 'SELECT')
  and not has_column_privilege('anon', 'public.articles', 'author_profile_id', 'SELECT')
  and not has_column_privilege('anon', 'public.site_settings', 'updated_by', 'SELECT'),
  'F4 approved anonymous columns remain readable and internal columns remain denied'
);

with expected(table_name, column_name) as (values
  ('media_assets','id'), ('media_assets','bucket_id'), ('media_assets','object_path'),
  ('media_assets','mime_type'), ('media_assets','width'), ('media_assets','height'),
  ('media_assets','alt_text'), ('media_assets','status'),
  ('articles','id'), ('articles','title'), ('articles','slug'), ('articles','excerpt'),
  ('articles','body'), ('articles','publication_status'), ('articles','published_at'),
  ('articles','category_id'), ('articles','cover_media_id'), ('articles','team_id'),
  ('articles','match_id'), ('articles','meta_title'), ('articles','meta_description'),
  ('site_settings','singleton'), ('site_settings','official_name'), ('site_settings','founded_year'),
  ('site_settings','default_meta_title'), ('site_settings','default_meta_description'),
  ('site_settings','contact'), ('site_settings','social_links'), ('site_settings','favicon_media_id'),
  ('site_settings','featured_article_id'), ('site_settings','featured_gallery_id')
), actual(table_name, column_name) as (
  select c.relname, att.attname
  from pg_class c join pg_namespace n on n.oid = c.relnamespace
  join pg_attribute att on att.attrelid = c.oid and att.attnum > 0 and not att.attisdropped
  cross join lateral aclexplode(att.attacl) a
  where n.nspname = 'public' and c.relname in ('media_assets','articles','site_settings')
    and c.relkind in ('r','p') and a.grantee = 'anon'::regrole and a.privilege_type = 'SELECT'
)
select is((select count(*)::integer from (
  (select * from expected except select * from actual)
  union all
  (select * from actual except select * from expected)
) diff), 0, 'anonymous column grants exactly match the F4 allowlist');

with app_tables(name) as (values
  ('media_assets'), ('seasons'), ('teams'), ('players'), ('staff_members'), ('competitions'),
  ('opponents'), ('venues'), ('article_categories'), ('partner_tiers'), ('team_seasons'),
  ('player_team_memberships'), ('team_staff_memberships'), ('competition_editions'),
  ('competition_team_entries'), ('matches'), ('standing_entries'), ('club_pages'), ('articles'),
  ('galleries'), ('gallery_media'), ('partners'), ('events'), ('site_settings'), ('redirects'),
  ('profiles'), ('roles'), ('capabilities'), ('role_capabilities'), ('user_roles'), ('audit_log')
), app_sequences as (
  select distinct s.oid, s.oid::regclass::text as name
  from app_tables t join pg_namespace n on n.nspname='public'
  join pg_class c on c.relnamespace=n.oid and c.relname=t.name and c.relkind in ('r','p')
  join pg_depend d on d.refclassid='pg_class'::regclass and d.refobjid=c.oid
    and d.classid='pg_class'::regclass and d.deptype in ('a','i')
  join pg_class s on s.oid=d.objid and s.relkind='S'
)
select is((select count(*)::integer from app_sequences s
  where has_sequence_privilege('anon', s.oid, 'USAGE')
    or has_sequence_privilege('anon', s.oid, 'SELECT')
    or has_sequence_privilege('anon', s.oid, 'UPDATE')
    or has_sequence_privilege('authenticated', s.oid, 'USAGE')
    or has_sequence_privilege('authenticated', s.oid, 'SELECT')
    or has_sequence_privilege('authenticated', s.oid, 'UPDATE')
    or not has_sequence_privilege('service_role', s.oid, 'USAGE')
    or not has_sequence_privilege('service_role', s.oid, 'SELECT')
    or has_sequence_privilege('service_role', s.oid, 'UPDATE')), 0,
  'application sequences deny anon/authenticated and preserve service_role USAGE/SELECT only');

with functions(signature, anon_allowed, authenticated_allowed, service_allowed) as (values
  ('public.get_public_matches(text,public.match_status,uuid,uuid,timestamptz,timestamptz,text,integer,integer)', true, false, true),
  ('public.is_valid_slug(text)', false, true, true),
  ('public.set_updated_at()', false, false, false),
  ('public.prevent_audit_log_mutation()', false, false, false),
  ('public.set_match_name_snapshots()', false, false, false),
  ('private.has_capability(text)', false, true, false),
  ('private.is_valid_public_content_link(text)', false, true, true),
  ('private.is_valid_public_article_body(jsonb)', false, true, true),
  ('private.handle_new_auth_user()', false, false, false)
), roles(role_name, role_column) as (values
  ('anon','anon_allowed'), ('authenticated','authenticated_allowed'), ('service_role','service_allowed')
)
select is((select count(*)::integer
  from functions f cross join roles r
  where has_function_privilege(r.role_name, to_regprocedure(f.signature), 'EXECUTE')
    is distinct from case r.role_column when 'anon_allowed' then f.anon_allowed
      when 'authenticated_allowed' then f.authenticated_allowed else f.service_allowed end), 0,
  'application functions match the exact anon/authenticated/service_role EXECUTE matrix');

select ok(not has_function_privilege('authenticated',
  'public.get_public_matches(text,public.match_status,uuid,uuid,timestamptz,timestamptz,text,integer,integer)', 'EXECUTE')
  and has_function_privilege('anon',
  'public.get_public_matches(text,public.match_status,uuid,uuid,timestamptz,timestamptz,text,integer,integer)', 'EXECUTE')
  and has_function_privilege('service_role',
  'public.get_public_matches(text,public.match_status,uuid,uuid,timestamptz,timestamptz,text,integer,integer)', 'EXECUTE'),
  'get_public_matches remains callable by anon and service_role only');

select ok(not exists (
  select 1 from pg_proc p
  cross join lateral aclexplode(coalesce(p.proacl, acldefault('f', p.proowner))) a
  where p.oid in (
    'public.get_public_matches(text,public.match_status,uuid,uuid,timestamptz,timestamptz,text,integer,integer)'::regprocedure,
    'public.is_valid_slug(text)'::regprocedure, 'public.set_updated_at()'::regprocedure,
    'public.prevent_audit_log_mutation()'::regprocedure, 'public.set_match_name_snapshots()'::regprocedure,
    'private.has_capability(text)'::regprocedure, 'private.is_valid_public_content_link(text)'::regprocedure,
    'private.is_valid_public_article_body(jsonb)'::regprocedure, 'private.handle_new_auth_user()'::regprocedure
  ) and a.grantee = 0
), 'application functions have no direct PUBLIC EXECUTE grants');

select ok(not exists (
  select 1 from pg_default_acl d
  cross join lateral aclexplode(d.defaclacl) a
  where d.defaclrole = 'postgres'::regrole and d.defaclnamespace = 0
    and d.defaclobjtype = 'f' and a.grantee = 0 and a.privilege_type = 'EXECUTE'
), 'postgres-created functions no longer receive implicit global PUBLIC EXECUTE');

select ok(not exists (
  select 1 from pg_default_acl d join pg_namespace n on n.oid=d.defaclnamespace
  cross join lateral aclexplode(d.defaclacl) a
  where d.defaclrole='postgres'::regrole and n.nspname in ('public','private')
    and d.defaclobjtype in ('r','S','f') and a.grantee in (0,'anon'::regrole,'authenticated'::regrole)
), 'postgres app-schema defaults have no PUBLIC/anon/authenticated grants');

create table public.t031_sec_04_default_table_probe(id bigint generated always as identity primary key);
create sequence public.t031_sec_04_default_sequence_probe;
create function public.t031_sec_04_default_function_probe() returns integer language sql as 'select 1';
create table private.t031_sec_04_default_table_probe(id integer);
create sequence private.t031_sec_04_default_sequence_probe;
create function private.t031_sec_04_default_function_probe() returns integer language sql as 'select 1';

select ok(not has_table_privilege('anon','public.t031_sec_04_default_table_probe','SELECT')
  and not has_table_privilege('authenticated','public.t031_sec_04_default_table_probe','SELECT'),
  'new postgres app tables use opt-in anon/auth grants');
select ok(not has_sequence_privilege('anon','public.t031_sec_04_default_sequence_probe','USAGE')
  and not has_sequence_privilege('authenticated','public.t031_sec_04_default_sequence_probe','USAGE'),
  'new postgres app sequences use opt-in anon/auth grants');
select ok(not has_function_privilege('anon','public.t031_sec_04_default_function_probe()','EXECUTE')
  and not has_function_privilege('authenticated','public.t031_sec_04_default_function_probe()','EXECUTE'),
  'new postgres app functions use opt-in client grants');
select ok(not has_table_privilege('anon','private.t031_sec_04_default_table_probe','SELECT')
  and not has_table_privilege('authenticated','private.t031_sec_04_default_table_probe','SELECT'),
  'new private tables keep anon/auth defaults revoked');
select ok(not has_sequence_privilege('anon','private.t031_sec_04_default_sequence_probe','USAGE')
  and not has_sequence_privilege('authenticated','private.t031_sec_04_default_sequence_probe','USAGE'),
  'new private sequences keep anon/auth defaults revoked');
select ok(not has_function_privilege('anon','private.t031_sec_04_default_function_probe()','EXECUTE')
  and not has_function_privilege('authenticated','private.t031_sec_04_default_function_probe()','EXECUTE'),
  'new private functions keep anon/auth defaults revoked');

-- ALTER DEFAULT PRIVILEGES is creator-wide when no schema is specified. This
-- scratch namespace proves the same opt-in default applies outside app schemas.
create schema t035_default_acl_probe;
create table t035_default_acl_probe.future_table(id bigint generated always as identity primary key);
create sequence t035_default_acl_probe.future_sequence;
create function t035_default_acl_probe.future_function() returns integer language sql as 'select 1';

select is((select pg_get_userbyid(c.relowner) from pg_class c join pg_namespace n on n.oid=c.relnamespace
  where n.nspname='t035_default_acl_probe' and c.relname='future_table'), 'postgres'::name,
  'future object in another schema uses the actual postgres migration creator');
select ok(not has_table_privilege('anon','t035_default_acl_probe.future_table','SELECT')
  and not has_table_privilege('authenticated','t035_default_acl_probe.future_table','SELECT')
  and not exists(select 1 from pg_class c join pg_namespace n on n.oid=c.relnamespace
    cross join lateral aclexplode(coalesce(c.relacl,acldefault('r',c.relowner))) a
    where n.nspname='t035_default_acl_probe' and c.relname='future_table' and a.grantee=0),
  'global table defaults deny effective anon/auth/PUBLIC reads outside app schemas');
select ok(not has_sequence_privilege('anon','t035_default_acl_probe.future_sequence','USAGE')
  and not has_sequence_privilege('authenticated','t035_default_acl_probe.future_sequence','USAGE')
  and not exists(select 1 from pg_class c join pg_namespace n on n.oid=c.relnamespace
    cross join lateral aclexplode(coalesce(c.relacl,acldefault('S',c.relowner))) a
    where n.nspname='t035_default_acl_probe' and c.relname='future_sequence' and a.grantee=0),
  'global sequence defaults deny effective anon/auth/PUBLIC use outside app schemas');
select ok(not has_function_privilege('anon','t035_default_acl_probe.future_function()','EXECUTE')
  and not has_function_privilege('authenticated','t035_default_acl_probe.future_function()','EXECUTE')
  and not exists(select 1 from pg_proc p join pg_namespace n on n.oid=p.pronamespace
    cross join lateral aclexplode(coalesce(p.proacl,acldefault('f',p.proowner))) a
    where n.nspname='t035_default_acl_probe' and p.proname='future_function' and a.grantee=0),
  'global function defaults deny effective anon/auth/PUBLIC execution outside app schemas');
grant select on t035_default_acl_probe.future_table to authenticated;
select ok(has_table_privilege('authenticated','t035_default_acl_probe.future_table','SELECT'),
  'explicit grants still enable the intended access outside app schemas');
drop schema t035_default_acl_probe cascade;

select is((select count(*)::integer from pg_class c join pg_namespace n on n.oid=c.relnamespace
  where n.nspname='public' and c.relname=any(array[
    'media_assets','seasons','teams','players','staff_members','competitions','opponents','venues',
    'article_categories','partner_tiers','team_seasons','player_team_memberships','team_staff_memberships',
    'competition_editions','competition_team_entries','matches','standing_entries','club_pages','articles',
    'galleries','gallery_media','partners','events','site_settings','redirects','profiles','roles',
    'capabilities','role_capabilities','user_roles','audit_log'
  ]) and exists(select 1 from pg_policy p where p.polrelid=c.oid)), 31,
  'existing RLS policies remain present for all application tables');

select * from finish();
rollback;
