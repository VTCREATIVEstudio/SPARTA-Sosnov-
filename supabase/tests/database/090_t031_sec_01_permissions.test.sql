begin;

create extension if not exists pgtap with schema extensions;

select plan(26);

-- Four API roles are intentionally described per the production model. These
-- checks cover the current 31 application tables; RLS policy behavior remains
-- covered by the existing permissions and public-contract suites.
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
    cross join (values ('anon'), ('authenticated')) as app_roles(role_name)
    where has_table_privilege(app_roles.role_name,
      format('public.%I', app_tables.table_name), p.privilege)
  ),
  0,
  'anon/authenticated nemají TRUNCATE, REFERENCES, TRIGGER ani MAINTAIN na aplikačních tabulkách'
);

select is(
  (select count(*)::integer from pg_class c join pg_namespace n on n.oid = c.relnamespace
   where n.nspname = 'public' and c.relkind in ('r', 'p')
     and has_table_privilege('anon', c.oid, 'SELECT')),
  22,
  'anon zachovává 22 veřejných tabulkových SELECT grantů; tři F4 tabulky zůstávají sloupcové'
);

select ok(
  has_column_privilege('anon', 'public.articles', 'body', 'SELECT')
  and has_column_privilege('anon', 'public.media_assets', 'object_path', 'SELECT')
  and has_column_privilege('anon', 'public.site_settings', 'contact', 'SELECT'),
  'stávající sloupcové veřejné čtení zůstává zachováno'
);

select is(
  (select count(*)::integer
   from pg_attribute a
   join pg_class c on c.oid = a.attrelid
   join pg_namespace n on n.oid = c.relnamespace
   where n.nspname = 'public'
     and c.relname in ('profiles', 'roles', 'capabilities', 'role_capabilities', 'user_roles', 'audit_log')
     and a.attnum > 0 and not a.attisdropped
     and case when c.relkind in ('r', 'p') then has_column_privilege('anon', c.oid, a.attnum, 'SELECT') else false end),
  0,
  'anon nemá sloupcový SELECT na interních profile/authorization/audit tabulkách'
);

select is(
  (select count(*)::integer from pg_class c join pg_namespace n on n.oid = c.relnamespace
   where n.nspname = 'public' and c.relkind in ('r', 'p')
     and has_table_privilege('authenticated', c.oid, 'SELECT')),
  31,
  'authenticated zachovává SELECT na všech aplikačních tabulkách s RLS'
);

select is(
  (select count(*)::integer from pg_class c join pg_namespace n on n.oid = c.relnamespace
   where n.nspname = 'public' and c.relkind in ('r', 'p')
     and has_table_privilege('authenticated', c.oid, 'INSERT')),
  28,
  'authenticated INSERT je omezen na tabulky s odpovídajícími capability policies'
);
select is(
  (select count(*)::integer from pg_class c join pg_namespace n on n.oid = c.relnamespace
   where n.nspname = 'public' and c.relkind in ('r', 'p')
     and has_table_privilege('authenticated', c.oid, 'UPDATE')),
  30,
  'authenticated UPDATE zůstává mimo pouze audit_log'
);
select is(
  (select count(*)::integer from pg_class c join pg_namespace n on n.oid = c.relnamespace
   where n.nspname = 'public' and c.relkind in ('r', 'p')
     and has_table_privilege('authenticated', c.oid, 'DELETE')),
  29,
  'authenticated DELETE je odebrán site_settings a audit_log'
);

select is(
  (select count(*)::integer
   from pg_class c
   join pg_namespace n on n.oid = c.relnamespace
   where n.nspname = 'public' and c.relkind in ('r', 'p')
     and not (
       has_table_privilege('service_role', c.oid, 'SELECT')
       and has_table_privilege('service_role', c.oid, 'INSERT')
       and has_table_privilege('service_role', c.oid, 'UPDATE')
       and has_table_privilege('service_role', c.oid, 'DELETE')
       and has_table_privilege('service_role', c.oid, 'TRUNCATE')
       and has_table_privilege('service_role', c.oid, 'REFERENCES')
       and has_table_privilege('service_role', c.oid, 'TRIGGER')
       and has_table_privilege('service_role', c.oid, 'MAINTAIN')
     )),
  0,
  'service_role zachovává současné ALL table privileges na 31 aplikačních tabulkách'
);

select ok(not has_table_privilege('authenticated', 'public.profiles', 'INSERT'),
  'authenticated nevytváří profily přímo; jejich vznik obstarává Auth trigger');
select ok(not has_table_privilege('authenticated', 'public.site_settings', 'INSERT'),
  'authenticated nemění identitu singleton nastavení vložením');
select ok(not has_table_privilege('authenticated', 'public.audit_log', 'INSERT'),
  'authenticated nemůže přímo zapisovat audit_log');
select ok(not has_table_privilege('authenticated', 'public.audit_log', 'UPDATE'),
  'authenticated nemůže upravovat audit_log');
select ok(not has_table_privilege('authenticated', 'public.audit_log', 'DELETE'),
  'authenticated nemůže mazat audit_log');

set local role anon;
select throws_ok($$truncate table public.audit_log$$, '42501', null,
  'anon nemůže provést TRUNCATE ani bez tabulkového SELECT');
reset role;
set local role authenticated;
select throws_ok($$truncate table public.audit_log$$, '42501', null,
  'authenticated nemůže provést TRUNCATE bez ohledu na RLS');
reset role;

select is(
  (select count(*)::integer from pg_class c join pg_namespace n on n.oid = c.relnamespace
   where n.nspname = 'public'
     and case when c.relkind = 'S' then
       has_sequence_privilege('anon', c.oid, 'USAGE')
       or has_sequence_privilege('anon', c.oid, 'SELECT')
       or has_sequence_privilege('anon', c.oid, 'UPDATE')
       or has_sequence_privilege('authenticated', c.oid, 'USAGE')
       or has_sequence_privilege('authenticated', c.oid, 'SELECT')
       or has_sequence_privilege('authenticated', c.oid, 'UPDATE')
     else false end),
  0,
  'anon/authenticated nemají žádné oprávnění k aplikačním sekvencím'
);
select ok(
  (select count(*) > 0 from pg_class c join pg_namespace n on n.oid = c.relnamespace
   where n.nspname = 'public'
     and case when c.relkind = 'S' then
       has_sequence_privilege('service_role', c.oid, 'USAGE')
       and has_sequence_privilege('service_role', c.oid, 'SELECT')
       and not has_sequence_privilege('service_role', c.oid, 'UPDATE')
     else false end),
  'service_role ponechává USAGE/SELECT sekvencí, bez přímého UPDATE'
);

select ok(not has_function_privilege('authenticated',
  'public.get_public_matches(text,public.match_status,uuid,uuid,timestamptz,timestamptz,text,integer,integer)', 'EXECUTE'),
  'get_public_matches není dostupné authenticated ani přes PUBLIC');
select ok(not has_function_privilege('service_role',
  'public.get_public_matches(text,public.match_status,uuid,uuid,timestamptz,timestamptz,text,integer,integer)', 'EXECUTE'),
  'get_public_matches je omezené na veřejného klienta anon');
select ok(has_function_privilege('anon',
  'public.get_public_matches(text,public.match_status,uuid,uuid,timestamptz,timestamptz,text,integer,integer)', 'EXECUTE'),
  'veřejný match API kontrakt zůstává dostupný anonymně');
select ok(not has_function_privilege('anon', 'public.set_updated_at()', 'EXECUTE')
  and not has_function_privilege('authenticated', 'public.set_updated_at()', 'EXECUTE')
  and not has_function_privilege('service_role', 'public.set_updated_at()', 'EXECUTE'),
  'trigger helper není přímo volatelný přes Data API role');

select is(
  (select count(*)::integer
   from pg_default_acl d
   join pg_namespace n on n.oid = d.defaclnamespace
   cross join lateral aclexplode(d.defaclacl) acl
   join pg_roles grantee on grantee.oid = acl.grantee
   where pg_get_userbyid(d.defaclrole) = 'supabase_admin'
     and n.nspname = 'public'
     and grantee.rolname in ('anon', 'authenticated', 'service_role')
     and ((d.defaclobjtype = 'r' and acl.privilege_type in ('SELECT', 'INSERT', 'UPDATE', 'DELETE', 'TRUNCATE', 'REFERENCES', 'TRIGGER', 'MAINTAIN'))
       or (d.defaclobjtype = 'S' and acl.privilege_type in ('USAGE', 'SELECT', 'UPDATE'))
       or (d.defaclobjtype = 'f' and acl.privilege_type = 'EXECUTE'))),
  36,
  'CI reprodukuje 36 system-owned supabase_admin default ACL grantů z hostovaného read-only katalogu; tato migrace je nemění'
);

-- Objects created by postgres after this migration must receive no implicit
-- application grants. All objects are inside this rolled-back pgTAP transaction.
create table public.t031_sec_01_default_table_probe (id integer);
create sequence public.t031_sec_01_default_sequence_probe;
create function public.t031_sec_01_default_function_probe()
returns integer language sql as $$ select 1 $$;

select ok(not has_table_privilege('anon', 'public.t031_sec_01_default_table_probe', 'SELECT')
  and not has_table_privilege('authenticated', 'public.t031_sec_01_default_table_probe', 'SELECT')
  and not has_table_privilege('service_role', 'public.t031_sec_01_default_table_probe', 'SELECT'),
  'nová postgres public tabulka nedostává implicitní app grants');
select ok(not has_sequence_privilege('anon', 'public.t031_sec_01_default_sequence_probe', 'USAGE')
  and not has_sequence_privilege('authenticated', 'public.t031_sec_01_default_sequence_probe', 'USAGE')
  and not has_sequence_privilege('service_role', 'public.t031_sec_01_default_sequence_probe', 'USAGE'),
  'nová postgres public sekvence nedostává implicitní app grants');
select ok(not has_function_privilege('anon', 'public.t031_sec_01_default_function_probe()', 'EXECUTE')
  and not has_function_privilege('authenticated', 'public.t031_sec_01_default_function_probe()', 'EXECUTE')
  and not has_function_privilege('service_role', 'public.t031_sec_01_default_function_probe()', 'EXECUTE'),
  'nová postgres public funkce nedostává implicitní EXECUTE');

select * from finish();
rollback;
