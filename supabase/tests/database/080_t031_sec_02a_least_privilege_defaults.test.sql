begin;

create extension if not exists pgtap with schema extensions;

select plan(17);

-- Effective privilege matrix for every application table. This includes
-- inherited/PUBLIC grants through has_table_privilege, not only raw ACL text.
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
    cross join (values ('TRUNCATE'), ('REFERENCES'), ('TRIGGER')) as p(privilege)
    where has_table_privilege(
      'authenticated', format('public.%I', app_tables.table_name), p.privilege
    )
  ),
  0,
  'authenticated nemá TRUNCATE, REFERENCES ani TRIGGER na žádné z 31 aplikačních tabulek'
);

select is(
  (select count(*)::integer from pg_class c join pg_namespace n on n.oid = c.relnamespace
   where n.nspname = 'public' and c.relkind in ('r', 'p')
     and has_table_privilege('authenticated', c.oid, 'SELECT')),
  31,
  'authenticated zachovává SELECT grant na všech 31 tabulkách; řádky nadále omezuje RLS'
);

select is(
  (select count(*)::integer from pg_class c join pg_namespace n on n.oid = c.relnamespace
   where n.nspname = 'public' and c.relkind in ('r', 'p')
     and has_table_privilege('authenticated', c.oid, 'INSERT')),
  31,
  'authenticated zachovává stávající INSERT granty pro capability-gated RLS toky'
);

select is(
  (select count(*)::integer from pg_class c join pg_namespace n on n.oid = c.relnamespace
   where n.nspname = 'public' and c.relkind in ('r', 'p')
     and has_table_privilege('authenticated', c.oid, 'UPDATE')),
  31,
  'authenticated zachovává stávající UPDATE granty pro capability-gated RLS toky'
);

select is(
  (select count(*)::integer from pg_class c join pg_namespace n on n.oid = c.relnamespace
   where n.nspname = 'public' and c.relkind in ('r', 'p')
     and has_table_privilege('authenticated', c.oid, 'DELETE')),
  31,
  'authenticated zachovává stávající DELETE granty pro capability-gated RLS toky'
);

select is(
  (select count(*)::integer from pg_class c join pg_namespace n on n.oid = c.relnamespace
   where n.nspname = 'public' and c.relkind in ('r', 'p')
     and has_table_privilege('service_role', c.oid, 'SELECT')
     and has_table_privilege('service_role', c.oid, 'INSERT')
     and has_table_privilege('service_role', c.oid, 'UPDATE')
     and has_table_privilege('service_role', c.oid, 'DELETE')
     and has_table_privilege('service_role', c.oid, 'TRUNCATE')
     and has_table_privilege('service_role', c.oid, 'REFERENCES')
     and has_table_privilege('service_role', c.oid, 'TRIGGER')),
  31,
  'stávající efektivní service_role table privileges zůstávají beze změny'
);

select is(
  (select count(*)::integer from pg_class c join pg_namespace n on n.oid = c.relnamespace
   where n.nspname = 'public' and c.relkind in ('r', 'p')
     and has_table_privilege('anon', c.oid, 'SELECT')),
  22,
  'anon zachovává všech 22 existujících tabulkových SELECT grantů'
);

select ok(
  has_column_privilege('anon', 'public.articles', 'body', 'SELECT')
  and has_column_privilege('anon', 'public.media_assets', 'object_path', 'SELECT')
  and has_column_privilege('anon', 'public.site_settings', 'contact', 'SELECT'),
  'tři existující F4 sloupcové SELECT kontrakty zůstávají funkční'
);

set local role anon;
select cmp_ok(
  (select count(*)::integer from public.article_categories),
  '>=',
  1,
  'anonymní veřejné čtení aktivních kategorií zůstává dostupné'
);
reset role;

select is(
  (select count(*)::integer from pg_class c join pg_namespace n on n.oid = c.relnamespace
   where n.nspname = 'public' and c.relkind in ('r', 'p')
     and c.relrowsecurity),
  31,
  'všech 31 aplikačních tabulek si zachovává RLS'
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
  ),
  'veřejný RPC zůstává dostupný anon a nedostupný authenticated'
);

select is(
  (select count(*)::integer from pg_class c join pg_namespace n on n.oid = c.relnamespace
   where n.nspname = 'public' and c.relkind = 'S'
     and has_sequence_privilege('service_role', format('%I.%I', n.nspname, c.relname), 'USAGE')
     and has_sequence_privilege('service_role', format('%I.%I', n.nspname, c.relname), 'SELECT')),
  (select count(*)::integer from pg_class c join pg_namespace n on n.oid = c.relnamespace
   where n.nspname = 'public' and c.relkind = 'S'),
  'service_role zachovává USAGE/SELECT na všech existujících public sekvencích'
);

-- Objects created by postgres after the candidate migration must receive no
-- implicit API grants. These names/data exist only in this rolled-back test.
create table public.t031_sec_02a_default_table_probe (
  id bigint generated always as identity primary key
);
create sequence public.t031_sec_02a_default_sequence_probe;
create function public.t031_sec_02a_default_function_probe()
returns integer language sql as 'select 1';

select is(
  (select count(*)::integer
   from (values ('anon'), ('authenticated'), ('service_role')) as r(role_name)
   cross join (values
     ('SELECT'), ('INSERT'), ('UPDATE'), ('DELETE'),
     ('TRUNCATE'), ('REFERENCES'), ('TRIGGER')
   ) as p(privilege)
   where has_table_privilege(
     r.role_name, 'public.t031_sec_02a_default_table_probe', p.privilege
   )),
  0,
  'nová tabulka postgres v public nemá implicitní práva API rolí'
);

select is(
  (select count(*)::integer
   from (values ('anon'), ('authenticated'), ('service_role')) as r(role_name)
   cross join (values ('USAGE'), ('SELECT'), ('UPDATE')) as p(privilege)
   where has_sequence_privilege(
     r.role_name, 'public.t031_sec_02a_default_sequence_probe', p.privilege
   )),
  0,
  'nová sekvence postgres v public nemá implicitní práva API rolí'
);

select is(
  (select count(*)::integer
   from (values ('anon'), ('authenticated'), ('service_role')) as r(role_name)
   cross join (values ('USAGE'), ('SELECT'), ('UPDATE')) as p(privilege)
   where has_sequence_privilege(
     r.role_name,
     pg_get_serial_sequence('public.t031_sec_02a_default_table_probe', 'id'),
     p.privilege
   )),
  0,
  'identity sekvence nové tabulky také nemá implicitní práva API rolí'
);

select is(
  (select count(*)::integer
   from (values ('anon'), ('authenticated'), ('service_role')) as r(role_name)
   where has_function_privilege(
     r.role_name, 'public.t031_sec_02a_default_function_probe()', 'EXECUTE'
   )),
  0,
  'nová funkce postgres nemá implicitní EXECUTE pro API role ani přes PUBLIC'
);

select ok(
  exists (select 1 from pg_policy where polrelid = 'public.matches'::regclass)
  and exists (select 1 from pg_policy where polrelid = 'public.site_settings'::regclass)
  and exists (select 1 from pg_policy where polrelid = 'public.articles'::regclass),
  'existující veřejné a capability policies zůstávají přítomné'
);

select * from finish();
rollback;
