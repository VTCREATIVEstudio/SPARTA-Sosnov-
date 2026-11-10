begin;

-- The application ACL contract is limited to these 31 application tables.
-- Do not REVOKE from every object in public: extensions/platform objects have
-- different owners and grantors and are outside this migration's scope.
do $$
declare
  app_tables constant text[] := array[
    'media_assets', 'seasons', 'teams', 'players', 'staff_members',
    'competitions', 'opponents', 'venues', 'article_categories',
    'partner_tiers', 'team_seasons', 'player_team_memberships',
    'team_staff_memberships', 'competition_editions',
    'competition_team_entries', 'matches', 'standing_entries',
    'club_pages', 'articles', 'galleries', 'gallery_media', 'partners',
    'events', 'site_settings', 'redirects', 'profiles', 'roles',
    'capabilities', 'role_capabilities', 'user_roles', 'audit_log'
  ];
  actual_count integer;
  non_postgres_owned text;
  table_name text;
  remaining_privileges text;
begin
  if current_user <> 'postgres' then
    raise exception 'T031-SEC-02A must run as postgres; current_user is %', current_user
      using errcode = '42501';
  end if;

  select count(*)::integer
  into actual_count
  from pg_class c
  join pg_namespace n on n.oid = c.relnamespace
  where n.nspname = 'public'
    and c.relname = any (app_tables)
    and c.relkind in ('r', 'p');

  if actual_count <> cardinality(app_tables) then
    raise exception 'T031-SEC-02A expected % public application tables, found %',
      cardinality(app_tables), actual_count
      using errcode = '42P01';
  end if;

  select string_agg(format('%I (owner %I)', c.relname, pg_get_userbyid(c.relowner)), ', ' order by c.relname)
  into non_postgres_owned
  from pg_class c
  join pg_namespace n on n.oid = c.relnamespace
  where n.nspname = 'public'
    and c.relname = any (app_tables)
    and c.relkind in ('r', 'p')
    and c.relowner <> 'postgres'::regrole;

  if non_postgres_owned is not null then
    raise exception 'T031-SEC-02A requires postgres ownership of application tables: %',
      non_postgres_owned
      using errcode = '42501';
  end if;

  foreach table_name in array app_tables loop
    execute format(
      'revoke truncate, references, trigger, maintain on table public.%I from anon, authenticated',
      table_name
    );
  end loop;

  -- Verify effective rights after REVOKE. This catches any remaining PUBLIC or
  -- inherited grant and aborts the transaction instead of claiming success.
  select string_agg(format('%s: %s', t.table_name, p.privilege), ', ' order by t.table_name, p.privilege)
  into remaining_privileges
  from unnest(app_tables) as t(table_name)
  cross join (values ('TRUNCATE'), ('REFERENCES'), ('TRIGGER'), ('MAINTAIN')) as p(privilege)
  cross join (values ('anon'), ('authenticated')) as r(role_name)
  where has_table_privilege(r.role_name, format('public.%I', t.table_name), p.privilege);

  if remaining_privileges is not null then
    raise exception 'T031-SEC-02A could not remove effective application table privileges: %',
      remaining_privileges
      using errcode = '42501';
  end if;
end;
$$;

-- Default privileges are owner-specific. Remove legacy global defaults for
-- anon/authenticated and their schema-specific grants: per-schema REVOKE
-- cannot subtract a global GRANT. Preserve service_role defaults and explicit
-- grants on existing objects; new anon/auth access becomes opt-in.
alter default privileges for role postgres
  revoke all on tables from anon, authenticated;

alter default privileges for role postgres
  revoke all on sequences from anon, authenticated;

alter default privileges for role postgres
  revoke all on functions from anon, authenticated;

-- Schema defaults are additive to global defaults. Remove matching overrides
-- in every existing schema where postgres has a default ACL, while leaving
-- other creators and unrelated grantees untouched.
do $$
declare
  schema_name name;
begin
  for schema_name in
    select distinct n.nspname
    from pg_default_acl d
    join pg_namespace n on n.oid = d.defaclnamespace
    where d.defaclrole = 'postgres'::regrole
      and d.defaclnamespace <> 0
      and d.defaclobjtype in ('r', 'S', 'f')
  loop
    execute format(
      'alter default privileges for role postgres in schema %I revoke all on tables from anon, authenticated',
      schema_name
    );
    execute format(
      'alter default privileges for role postgres in schema %I revoke all on sequences from anon, authenticated',
      schema_name
    );
    execute format(
      'alter default privileges for role postgres in schema %I revoke all on functions from anon, authenticated',
      schema_name
    );
    execute format(
      'alter default privileges for role postgres in schema %I revoke execute on functions from public',
      schema_name
    );
  end loop;
end;
$$;

-- PUBLIC EXECUTE is a global default and cannot be removed at schema scope;
-- keep this global revoke even though schema overrides are also removed above.
alter default privileges for role postgres
  revoke execute on functions from public;

commit;
