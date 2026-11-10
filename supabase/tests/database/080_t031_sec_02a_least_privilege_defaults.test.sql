begin;

create extension if not exists pgtap with schema extensions;

select plan(27);

-- Effective rights include direct, PUBLIC, and inherited grants. Do not treat
-- a direct ACL REVOKE as success if an API role still inherits the privilege.
select is(
  (
    select count(*)::integer
    from (values
      ('media_assets'), ('seasons'), ('teams'), ('players'), ('staff_members'),
      ('competitions'), ('opponents'), ('venues'), ('article_categories'),
      ('partner_tiers'), ('team_seasons'), ('player_team_memberships'),
      ('team_staff_memberships'), ('competition_editions'),
      ('competition_team_entries'), ('matches'), ('standing_entries'),
      ('club_pages'), ('articles'), ('galleries'), ('gallery_media'),
      ('partners'), ('events'), ('site_settings'), ('redirects'),
      ('profiles'), ('roles'), ('capabilities'), ('role_capabilities'),
      ('user_roles'), ('audit_log')
    ) as app_tables(table_name)
    cross join (values ('TRUNCATE'), ('REFERENCES'), ('TRIGGER'), ('MAINTAIN')) as p(privilege)
    where has_table_privilege(
      'authenticated', format('public.%I', app_tables.table_name), p.privilege
    )
  ),
  0,
  'authenticated nemá efektivní TRUNCATE, REFERENCES, TRIGGER ani MAINTAIN na 31 aplikačních tabulkách'
);

select is(
  (
    select count(*)::integer
    from (values
      ('media_assets'), ('seasons'), ('teams'), ('players'), ('staff_members'),
      ('competitions'), ('opponents'), ('venues'), ('article_categories'),
      ('partner_tiers'), ('team_seasons'), ('player_team_memberships'),
      ('team_staff_memberships'), ('competition_editions'),
      ('competition_team_entries'), ('matches'), ('standing_entries'),
      ('club_pages'), ('articles'), ('galleries'), ('gallery_media'),
      ('partners'), ('events'), ('site_settings'), ('redirects'),
      ('profiles'), ('roles'), ('capabilities'), ('role_capabilities'),
      ('user_roles'), ('audit_log')
    ) as app_tables(table_name)
    cross join (values ('TRUNCATE'), ('REFERENCES'), ('TRIGGER'), ('MAINTAIN')) as p(privilege)
    where has_table_privilege(
      'anon', format('public.%I', app_tables.table_name), p.privilege
    )
  ),
  0,
  'anon nemá efektivní TRUNCATE, REFERENCES, TRIGGER ani MAINTAIN na 31 aplikačních tabulkách'
);

select is(
  (select count(*)::integer from pg_class c join pg_namespace n on n.oid = c.relnamespace
   where n.nspname = 'public' and c.relname = any (array[
     'media_assets', 'seasons', 'teams', 'players', 'staff_members', 'competitions',
     'opponents', 'venues', 'article_categories', 'partner_tiers', 'team_seasons',
     'player_team_memberships', 'team_staff_memberships', 'competition_editions',
     'competition_team_entries', 'matches', 'standing_entries', 'club_pages',
     'articles', 'galleries', 'gallery_media', 'partners', 'events', 'site_settings',
     'redirects', 'profiles', 'roles', 'capabilities', 'role_capabilities',
     'user_roles', 'audit_log'
   ]) and c.relkind in ('r', 'p')
     and has_table_privilege('authenticated', c.oid, 'SELECT')),
  31,
  'authenticated zachovává SELECT na všech 31 tabulkách; řádky filtruje RLS'
);

select is(
  (select count(*)::integer from pg_class c join pg_namespace n on n.oid = c.relnamespace
   where n.nspname = 'public' and c.relname = any (array[
     'media_assets', 'seasons', 'teams', 'players', 'staff_members', 'competitions',
     'opponents', 'venues', 'article_categories', 'partner_tiers', 'team_seasons',
     'player_team_memberships', 'team_staff_memberships', 'competition_editions',
     'competition_team_entries', 'matches', 'standing_entries', 'club_pages',
     'articles', 'galleries', 'gallery_media', 'partners', 'events', 'site_settings',
     'redirects', 'profiles', 'roles', 'capabilities', 'role_capabilities',
     'user_roles', 'audit_log'
   ]) and c.relkind in ('r', 'p')
     and has_table_privilege('authenticated', c.oid, 'INSERT')),
  31,
  'authenticated zachovává INSERT granty pro capability policies'
);

select is(
  (select count(*)::integer from pg_class c join pg_namespace n on n.oid = c.relnamespace
   where n.nspname = 'public' and c.relname = any (array[
     'media_assets', 'seasons', 'teams', 'players', 'staff_members', 'competitions',
     'opponents', 'venues', 'article_categories', 'partner_tiers', 'team_seasons',
     'player_team_memberships', 'team_staff_memberships', 'competition_editions',
     'competition_team_entries', 'matches', 'standing_entries', 'club_pages',
     'articles', 'galleries', 'gallery_media', 'partners', 'events', 'site_settings',
     'redirects', 'profiles', 'roles', 'capabilities', 'role_capabilities',
     'user_roles', 'audit_log'
   ]) and c.relkind in ('r', 'p')
     and has_table_privilege('authenticated', c.oid, 'UPDATE')),
  31,
  'authenticated zachovává UPDATE granty pro capability policies'
);

select is(
  (select count(*)::integer from pg_class c join pg_namespace n on n.oid = c.relnamespace
   where n.nspname = 'public' and c.relname = any (array[
     'media_assets', 'seasons', 'teams', 'players', 'staff_members', 'competitions',
     'opponents', 'venues', 'article_categories', 'partner_tiers', 'team_seasons',
     'player_team_memberships', 'team_staff_memberships', 'competition_editions',
     'competition_team_entries', 'matches', 'standing_entries', 'club_pages',
     'articles', 'galleries', 'gallery_media', 'partners', 'events', 'site_settings',
     'redirects', 'profiles', 'roles', 'capabilities', 'role_capabilities',
     'user_roles', 'audit_log'
   ]) and c.relkind in ('r', 'p')
     and has_table_privilege('authenticated', c.oid, 'DELETE')),
  31,
  'authenticated zachovává DELETE granty pro capability policies'
);

select is(
  (select count(*)::integer from pg_class c join pg_namespace n on n.oid = c.relnamespace
   where n.nspname = 'public' and c.relname = any (array[
     'media_assets', 'seasons', 'teams', 'players', 'staff_members', 'competitions',
     'opponents', 'venues', 'article_categories', 'partner_tiers', 'team_seasons',
     'player_team_memberships', 'team_staff_memberships', 'competition_editions',
     'competition_team_entries', 'matches', 'standing_entries', 'club_pages',
     'articles', 'galleries', 'gallery_media', 'partners', 'events', 'site_settings',
     'redirects', 'profiles', 'roles', 'capabilities', 'role_capabilities',
     'user_roles', 'audit_log'
   ]) and c.relkind in ('r', 'p')
     and has_table_privilege('service_role', c.oid, 'SELECT')
     and has_table_privilege('service_role', c.oid, 'INSERT')
     and has_table_privilege('service_role', c.oid, 'UPDATE')
     and has_table_privilege('service_role', c.oid, 'DELETE')
     and has_table_privilege('service_role', c.oid, 'TRUNCATE')
     and has_table_privilege('service_role', c.oid, 'REFERENCES')
     and has_table_privilege('service_role', c.oid, 'TRIGGER')
     and has_table_privilege('service_role', c.oid, 'MAINTAIN')),
  31,
  'service_role si zachovává všechna dosavadní efektivní tabulková oprávnění'
);

select is(
  (select count(*)::integer from pg_class c join pg_namespace n on n.oid = c.relnamespace
   where n.nspname = 'public' and c.relname = any (array[
     'media_assets', 'seasons', 'teams', 'players', 'staff_members', 'competitions',
     'opponents', 'venues', 'article_categories', 'partner_tiers', 'team_seasons',
     'player_team_memberships', 'team_staff_memberships', 'competition_editions',
     'competition_team_entries', 'matches', 'standing_entries', 'club_pages',
     'articles', 'galleries', 'gallery_media', 'partners', 'events', 'site_settings',
     'redirects', 'profiles', 'roles', 'capabilities', 'role_capabilities',
     'user_roles', 'audit_log'
   ]) and c.relkind in ('r', 'p')
     and has_table_privilege('anon', c.oid, 'SELECT')),
  22,
  'anon zachovává všech 22 tabulkových SELECT grantů'
);

select ok(
  has_column_privilege('anon', 'public.articles', 'body', 'SELECT')
  and has_column_privilege('anon', 'public.media_assets', 'object_path', 'SELECT')
  and has_column_privilege('anon', 'public.site_settings', 'contact', 'SELECT'),
  'tři F4 sloupcové SELECT kontrakty zůstávají funkční'
);

set local role anon;
select cmp_ok(
  (select count(*)::integer from public.article_categories),
  '>=',
  1,
  'anonymní veřejné čtení kategorií zůstává dostupné'
);
reset role;

select is(
  (select count(*)::integer from pg_class c join pg_namespace n on n.oid = c.relnamespace
   where n.nspname = 'public' and c.relname = any (array[
     'media_assets', 'seasons', 'teams', 'players', 'staff_members', 'competitions',
     'opponents', 'venues', 'article_categories', 'partner_tiers', 'team_seasons',
     'player_team_memberships', 'team_staff_memberships', 'competition_editions',
     'competition_team_entries', 'matches', 'standing_entries', 'club_pages',
     'articles', 'galleries', 'gallery_media', 'partners', 'events', 'site_settings',
     'redirects', 'profiles', 'roles', 'capabilities', 'role_capabilities',
     'user_roles', 'audit_log'
   ]) and c.relkind in ('r', 'p') and c.relrowsecurity),
  31,
  'všech 31 aplikačních tabulek si zachovává RLS'
);

select ok(
  exists (select 1 from pg_policy where polrelid = 'public.matches'::regclass)
  and exists (select 1 from pg_policy where polrelid = 'public.site_settings'::regclass)
  and exists (select 1 from pg_policy where polrelid = 'public.articles'::regclass),
  'existující veřejné a capability policies zůstávají přítomné'
);

select ok(
  has_function_privilege(
    'anon',
    'public.get_public_matches(text, public.match_status, uuid, uuid, timestamptz, timestamptz, text, integer, integer)',
    'EXECUTE'
  )
  and not has_function_privilege(
    'authenticated',
    'public.get_public_matches(text, public.match_status, uuid, uuid, timestamptz, timestamptz, text, integer, integer)',
    'EXECUTE'
  )
  and has_function_privilege(
    'service_role',
    'public.get_public_matches(text, public.match_status, uuid, uuid, timestamptz, timestamptz, text, integer, integer)',
    'EXECUTE'
  ),
  'get_public_matches zachovává anon allowlist, blokuje authenticated a zachovává service_role inheritance'
);

select is(
  has_sequence_privilege('service_role', 'public.audit_log_id_seq', 'USAGE')
  and has_sequence_privilege('service_role', 'public.audit_log_id_seq', 'SELECT')
  and has_sequence_privilege('service_role', 'public.audit_log_id_seq', 'UPDATE'),
  true,
  'service_role zachovává USAGE/SELECT/UPDATE na aplikační auditní sekvenci'
);

-- The adversarial pre-migration fixture grants global and schema defaults to
-- the three API roles. New objects in public and private must remain opt-in.
create table public.t031_sec_02a_default_table_probe (
  id bigint generated always as identity primary key
);
create sequence public.t031_sec_02a_default_sequence_probe;
create function public.t031_sec_02a_default_function_probe()
returns integer language sql as 'select 1';
create table private.t031_sec_02a_default_table_probe (id integer);
create sequence private.t031_sec_02a_default_sequence_probe;
create function private.t031_sec_02a_default_function_probe()
returns integer language sql as 'select 1';

select ok(
  not exists (select 1 from pg_roles where rolname = 't031_sec02a_alt_owner')
  or ((select count(*) = 0
   from (values ('SELECT'), ('INSERT'), ('UPDATE'), ('DELETE'),
     ('TRUNCATE'), ('REFERENCES'), ('TRIGGER'), ('MAINTAIN')) as p(privilege)
   where not has_table_privilege('service_role', 'public.t031_sec_02a_default_table_probe', p.privilege))
  and (select count(*) = 0
   from (values ('SELECT'), ('INSERT'), ('UPDATE'), ('DELETE'),
     ('TRUNCATE'), ('REFERENCES'), ('TRIGGER'), ('MAINTAIN')) as p(privilege)
   where not has_table_privilege('service_role', 'private.t031_sec_02a_default_table_probe', p.privilege))
  and (select count(*) = 0
   from (values ('USAGE'), ('SELECT'), ('UPDATE')) as p(privilege)
   where not has_sequence_privilege('service_role', 'public.t031_sec_02a_default_sequence_probe', p.privilege))
  and (select count(*) = 0
   from (values ('USAGE'), ('SELECT'), ('UPDATE')) as p(privilege)
   where not has_sequence_privilege('service_role', 'private.t031_sec_02a_default_sequence_probe', p.privilege))
  and has_function_privilege('service_role', 'public.t031_sec_02a_default_function_probe()', 'EXECUTE')
  and has_function_privilege('service_role', 'private.t031_sec_02a_default_function_probe()', 'EXECUTE')),
  'postgres default grants for service_role remain effective in public and private'
);

select ok(
  not exists (select 1 from pg_roles where rolname = 't031_sec02a_alt_owner')
  or (exists (
    select 1 from pg_default_acl d
    cross join lateral aclexplode(d.defaclacl) a
    where d.defaclrole = to_regrole('t031_sec02a_alt_owner')
      and d.defaclobjtype = 'r'
      and a.grantee in ('anon'::regrole, 'authenticated'::regrole, 'service_role'::regrole)
  )
  and exists (
    select 1 from pg_default_acl d
    cross join lateral aclexplode(d.defaclacl) a
    where d.defaclrole = to_regrole('t031_sec02a_alt_owner')
      and d.defaclobjtype = 'S'
      and a.grantee in ('anon'::regrole, 'authenticated'::regrole, 'service_role'::regrole)
  )
  and exists (
    select 1 from pg_default_acl d
    cross join lateral aclexplode(d.defaclacl) a
    where d.defaclrole = to_regrole('t031_sec02a_alt_owner')
      and d.defaclobjtype = 'f'
      and (a.grantee in ('anon'::regrole, 'authenticated'::regrole, 'service_role'::regrole)
        or (a.grantee = 0 and a.privilege_type = 'EXECUTE'))
  )),
  'default ACL alternativního vlastníka včetně PUBLIC zůstává beze změny'
);

select is(
  (select count(*)::integer
   from (values ('anon'), ('authenticated')) as r(role_name)
   cross join (values ('SELECT'), ('INSERT'), ('UPDATE'), ('DELETE'),
     ('TRUNCATE'), ('REFERENCES'), ('TRIGGER'), ('MAINTAIN')) as p(privilege)
   where has_table_privilege(r.role_name, 'public.t031_sec_02a_default_table_probe', p.privilege)),
  0,
  'nová public tabulka postgres nemá implicitní práva API rolí včetně MAINTAIN'
);

select is(
  (select count(*)::integer
   from (values ('anon'), ('authenticated')) as r(role_name)
   cross join (values ('USAGE'), ('SELECT'), ('UPDATE')) as p(privilege)
   where has_sequence_privilege(r.role_name, 'public.t031_sec_02a_default_sequence_probe', p.privilege)),
  0,
  'nová public sekvence postgres nemá implicitní práva API rolí'
);

select is(
  (select count(*)::integer
   from (values ('anon'), ('authenticated')) as r(role_name)
   cross join (values ('USAGE'), ('SELECT'), ('UPDATE')) as p(privilege)
   where has_sequence_privilege(r.role_name,
     pg_get_serial_sequence('public.t031_sec_02a_default_table_probe', 'id'), p.privilege)),
  0,
  'identity sekvence veřejné tabulky také nemá implicitní práva API rolí'
);

select is(
  (select count(*)::integer
   from (values ('anon'), ('authenticated')) as r(role_name)
   where has_function_privilege(r.role_name,
     'public.t031_sec_02a_default_function_probe()', 'EXECUTE')),
  0,
  'nová public funkce postgres nemá implicitní EXECUTE ani přes PUBLIC'
);

select is(
  (select count(*)::integer
   from (values ('anon'), ('authenticated')) as r(role_name)
   cross join (values ('SELECT'), ('INSERT'), ('UPDATE'), ('DELETE'),
     ('TRUNCATE'), ('REFERENCES'), ('TRIGGER'), ('MAINTAIN')) as p(privilege)
   where has_table_privilege(r.role_name, 'private.t031_sec_02a_default_table_probe', p.privilege)),
  0,
  'globální table defaults jsou odstraněny i pro nové postgres objekty v private'
);

select is(
  (select count(*)::integer
   from (values ('anon'), ('authenticated')) as r(role_name)
   cross join (values ('USAGE'), ('SELECT'), ('UPDATE')) as p(privilege)
   where has_sequence_privilege(r.role_name,
     'private.t031_sec_02a_default_sequence_probe', p.privilege)),
  0,
  'globální sequence defaults jsou odstraněny i v private'
);

select is(
  (select count(*)::integer
   from (values ('anon'), ('authenticated')) as r(role_name)
   where has_function_privilege(r.role_name,
     'private.t031_sec_02a_default_function_probe()', 'EXECUTE')),
  0,
  'globální function defaults jsou odstraněny i v private'
);

select is(
  (select count(*)::integer
   from pg_default_acl d
   cross join lateral aclexplode(d.defaclacl) a
   where d.defaclrole = 'postgres'::regrole
     and a.grantee in ('anon'::regrole, 'authenticated'::regrole)
     and ((d.defaclobjtype = 'r' and a.privilege_type in
            ('SELECT', 'INSERT', 'UPDATE', 'DELETE', 'TRUNCATE', 'REFERENCES', 'TRIGGER', 'MAINTAIN'))
       or (d.defaclobjtype = 'S' and a.privilege_type in ('USAGE', 'SELECT', 'UPDATE'))
       or (d.defaclobjtype = 'f' and a.privilege_type = 'EXECUTE'))),
  0,
  'žádný globální ani schema pg_default_acl postgres neuděluje API rolím object grants'
);

select is(
  (select count(*)::integer
   from pg_default_acl d
   cross join lateral aclexplode(d.defaclacl) a
   where d.defaclrole = 'postgres'::regrole
     and d.defaclobjtype = 'f'
     and a.grantee = 0
     and a.privilege_type = 'EXECUTE'),
  0,
  'globální i schema default EXECUTE pro PUBLIC je odebráno pro postgres-owned funkce'
);

select is(
  (select count(*)::integer from pg_class c join pg_namespace n on n.oid = c.relnamespace
   where n.nspname = 'public' and c.relname = any (array[
     'media_assets', 'seasons', 'teams', 'players', 'staff_members', 'competitions',
     'opponents', 'venues', 'article_categories', 'partner_tiers', 'team_seasons',
     'player_team_memberships', 'team_staff_memberships', 'competition_editions',
     'competition_team_entries', 'matches', 'standing_entries', 'club_pages',
     'articles', 'galleries', 'gallery_media', 'partners', 'events', 'site_settings',
     'redirects', 'profiles', 'roles', 'capabilities', 'role_capabilities',
     'user_roles', 'audit_log'
   ]) and c.relkind in ('r', 'p') and c.relowner = 'postgres'::regrole),
  31,
  'všech 31 aplikačních tabulek má očekávaného postgres ownera'
);

select is(
  (select count(*)::integer from pg_class c join pg_namespace n on n.oid = c.relnamespace
   where n.nspname = 'public' and c.relname = 't031_sec_02a_out_of_scope_probe'
     and c.relowner = to_regrole('t031_sec02a_alt_owner')
     and has_table_privilege('authenticated', c.oid, 'TRUNCATE')
     and has_table_privilege('anon', c.oid, 'MAINTAIN')),
  (select count(*)::integer from pg_roles where rolname = 't031_sec02a_alt_owner'),
  'mimo allowlist zůstává alternate-owner extension probe beze změny'
);

select * from finish();
rollback;
