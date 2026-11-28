begin;

-- T031-SEC-04 consolidates the approved application ACL contract from SEC-01
-- and the fail-closed owner/default-ACL guards from SEC-02A. Scope is limited
-- to the 31 public application tables, their owned sequences, and the nine
-- application helper/RPC functions listed below.
--
-- Global postgres anon/auth defaults and PUBLIC EXECUTE are changed because
-- PostgreSQL does not allow a schema-level REVOKE to cancel global defaults.
-- This affects future postgres-created objects in every schema. Existing
-- platform objects, platform-owned defaults, and direct service_role defaults
-- are preserved.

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
  public_read_tables constant text[] := array[
    'seasons', 'teams', 'players', 'staff_members', 'competitions',
    'opponents', 'venues', 'article_categories', 'partner_tiers',
    'team_seasons', 'player_team_memberships', 'team_staff_memberships',
    'competition_editions', 'competition_team_entries', 'matches',
    'standing_entries', 'club_pages', 'galleries', 'gallery_media',
    'partners', 'events', 'redirects'
  ];
  insert_tables constant text[] := array[
    'media_assets', 'seasons', 'teams', 'players', 'staff_members',
    'competitions', 'opponents', 'venues', 'article_categories',
    'partner_tiers', 'team_seasons', 'player_team_memberships',
    'team_staff_memberships', 'competition_editions',
    'competition_team_entries', 'matches', 'standing_entries',
    'club_pages', 'articles', 'galleries', 'gallery_media', 'partners',
    'events', 'redirects', 'roles', 'capabilities', 'role_capabilities',
    'user_roles'
  ];
  update_tables constant text[] := array[
    'media_assets', 'seasons', 'teams', 'players', 'staff_members',
    'competitions', 'opponents', 'venues', 'article_categories',
    'partner_tiers', 'team_seasons', 'player_team_memberships',
    'team_staff_memberships', 'competition_editions',
    'competition_team_entries', 'matches', 'standing_entries',
    'club_pages', 'articles', 'galleries', 'gallery_media', 'partners',
    'events', 'site_settings', 'redirects', 'profiles', 'roles',
    'capabilities', 'role_capabilities', 'user_roles'
  ];
  delete_tables constant text[] := array[
    'media_assets', 'seasons', 'teams', 'players', 'staff_members',
    'competitions', 'opponents', 'venues', 'article_categories',
    'partner_tiers', 'team_seasons', 'player_team_memberships',
    'team_staff_memberships', 'competition_editions',
    'competition_team_entries', 'matches', 'standing_entries',
    'club_pages', 'articles', 'galleries', 'gallery_media', 'partners',
    'events', 'redirects', 'profiles', 'roles', 'capabilities',
    'role_capabilities', 'user_roles'
  ];
  api_roles constant text[] := array['anon', 'authenticated', 'service_role'];
  expected_function_signatures constant text[] := array[
    'public.get_public_matches(text,public.match_status,uuid,uuid,timestamptz,timestamptz,text,integer,integer)',
    'public.is_valid_slug(text)',
    'public.set_updated_at()',
    'public.prevent_audit_log_mutation()',
    'public.set_match_name_snapshots()',
    'private.has_capability(text)',
    'private.is_valid_public_content_link(text)',
    'private.is_valid_public_article_body(jsonb)',
    'private.handle_new_auth_user()'
  ];
  actual_count integer;
  mismatch text;
  object_record record;
  app_table_name text;
  app_function regprocedure;
  target_sequence regclass;
  column_names text;
  schema_name name;
  baseline_service_table_rights text[];
  actual_service_table_rights text[];
  baseline_service_default_acl text[];
  actual_service_default_acl text[];
begin
  if current_user <> 'postgres' then
    raise exception 'T031-SEC-04 must run as postgres; current_user is %', current_user
      using errcode = '42501';
  end if;

  if exists (
    with recursive role_paths(api_role, reached_role, path) as (
      select r.rolname, r.oid, array[r.rolname]::text[]
      from pg_roles r where r.rolname = any(api_roles)
      union all
      select p.api_role, m.roleid, p.path || parent.rolname
      from role_paths p
      join pg_auth_members m on m.member = p.reached_role
      join pg_roles parent on parent.oid = m.roleid
      where not parent.rolname = any(p.path)
    )
    select 1 from role_paths where cardinality(path) > 1
  ) then
    raise exception 'T031-SEC-04 expected anon, authenticated and service_role to have no inherited memberships';
  end if;

  select count(*)::integer into actual_count
  from pg_class c
  join pg_namespace n on n.oid = c.relnamespace
  where n.nspname = 'public' and c.relname = any(app_tables) and c.relkind in ('r', 'p');
  if actual_count <> cardinality(app_tables) then
    raise exception 'T031-SEC-04 expected % public application tables, found %',
      cardinality(app_tables), actual_count using errcode = '42P01';
  end if;

  select string_agg(format('%I owner=%I', c.relname, pg_get_userbyid(c.relowner)), ', ' order by c.relname)
  into mismatch
  from pg_class c
  join pg_namespace n on n.oid = c.relnamespace
  where n.nspname = 'public' and c.relname = any(app_tables)
    and c.relkind in ('r', 'p') and c.relowner <> 'postgres'::regrole;
  if mismatch is not null then
    raise exception 'T031-SEC-04 requires postgres ownership of application tables: %', mismatch
      using errcode = '42501';
  end if;

  -- Revoke must be issued by the actual grantor/owner. Alternate grantors and
  -- grant options fail closed instead of relying on REVOKE CASCADE behavior.
  select string_agg(format('%I grantee=%s grantor=%s grant-option=%s', c.relname,
      case when a.grantee = 0 then 'PUBLIC' else a.grantee::regrole::text end,
      a.grantor::regrole::text, a.is_grantable), ', ' order by c.relname)
  into mismatch
  from pg_class c
  join pg_namespace n on n.oid = c.relnamespace
  cross join lateral aclexplode(coalesce(c.relacl, acldefault('r', c.relowner))) a
  where n.nspname = 'public' and c.relname = any(app_tables)
    and c.relkind in ('r', 'p')
    and (a.grantee = 0 or a.grantee in ('anon'::regrole, 'authenticated'::regrole, 'service_role'::regrole))
    and (a.grantor <> 'postgres'::regrole or a.is_grantable);
  if mismatch is not null then
    raise exception 'T031-SEC-04 found unexpected table grantor/grant option: %', mismatch
      using errcode = '42501';
  end if;

  select string_agg(format('%I.%I grantee=%s grantor=%s grant-option=%s', c.relname, att.attname,
      case when a.grantee = 0 then 'PUBLIC' else a.grantee::regrole::text end,
      a.grantor::regrole::text, a.is_grantable), ', ' order by c.relname, att.attnum)
  into mismatch
  from pg_class c
  join pg_namespace n on n.oid = c.relnamespace
  join pg_attribute att on att.attrelid = c.oid and att.attnum > 0 and not att.attisdropped
  cross join lateral aclexplode(att.attacl) a
  where n.nspname = 'public' and c.relname = any(app_tables)
    and c.relkind in ('r', 'p')
    and (a.grantee = 0 or a.grantee in ('anon'::regrole, 'authenticated'::regrole))
    and (a.grantor <> 'postgres'::regrole or a.is_grantable);
  if mismatch is not null then
    raise exception 'T031-SEC-04 found unexpected column grantor/grant option: %', mismatch
      using errcode = '42501';
  end if;

  -- Preserve the previously approved service_role effective table matrix.
  select array_agg(format('%s:%s', c.relname, p.privilege) order by c.relname, p.privilege)
  into baseline_service_table_rights
  from pg_class c
  join pg_namespace n on n.oid = c.relnamespace
  cross join (values ('SELECT'), ('INSERT'), ('UPDATE'), ('DELETE'),
    ('TRUNCATE'), ('REFERENCES'), ('TRIGGER'), ('MAINTAIN')) p(privilege)
  where n.nspname = 'public' and c.relname = any(app_tables)
    and c.relkind in ('r', 'p')
    and has_table_privilege('service_role', c.oid, p.privilege);
  if cardinality(baseline_service_table_rights) <> cardinality(app_tables) * 8 then
    raise exception 'T031-SEC-04 expected the established service_role table contract on all 31 application tables';
  end if;

  select array_agg(format('%s/%s/%s/%s/%s/%s', d.defaclrole::regrole::text,
      case when d.defaclnamespace = 0 then '<global>' else d.defaclnamespace::regnamespace::text end,
      d.defaclobjtype, a.privilege_type, a.is_grantable, a.grantor::regrole::text)
      order by d.defaclrole, d.defaclnamespace, d.defaclobjtype, a.privilege_type, a.is_grantable, a.grantor)
  into baseline_service_default_acl
  from pg_default_acl d
  cross join lateral aclexplode(d.defaclacl) a
  where a.grantee = 'service_role'::regrole;

  -- Validate the exact nine-function application allowlist and owners.
  select count(*)::integer into actual_count
  from unnest(expected_function_signatures) as u(signature)
  where to_regprocedure(u.signature) is not null;
  if actual_count <> cardinality(expected_function_signatures) then
    raise exception 'T031-SEC-04 expected % application functions, found %',
      cardinality(expected_function_signatures), actual_count using errcode = '42883';
  end if;

  select string_agg(format('%s owner=%I', p.oid::regprocedure, pg_get_userbyid(p.proowner)), ', ' order by p.oid::regprocedure::text)
  into mismatch
  from pg_proc p
  where p.oid in (select to_regprocedure(u.signature) from unnest(expected_function_signatures) as u(signature))
    and p.proowner <> 'postgres'::regrole;
  if mismatch is not null then
    raise exception 'T031-SEC-04 requires postgres ownership of application functions: %', mismatch
      using errcode = '42501';
  end if;

  select string_agg(format('%s grantee=%s grantor=%s grant-option=%s', p.oid::regprocedure,
      case when a.grantee = 0 then 'PUBLIC' else a.grantee::regrole::text end,
      a.grantor::regrole::text, a.is_grantable), ', ' order by p.oid::regprocedure::text)
  into mismatch
  from pg_proc p
  cross join lateral aclexplode(coalesce(p.proacl, acldefault('f', p.proowner))) a
  where p.oid in (select to_regprocedure(u.signature) from unnest(expected_function_signatures) as u(signature))
    and (a.grantee = 0 or a.grantee in ('anon'::regrole, 'authenticated'::regrole, 'service_role'::regrole))
    and (a.grantor <> 'postgres'::regrole or a.is_grantable);
  if mismatch is not null then
    raise exception 'T031-SEC-04 found unexpected function grantor/grant option: %', mismatch
      using errcode = '42501';
  end if;

  -- Sequence scope is derived only from owned sequences attached to the 31
  -- allowlisted application tables. Platform and extension sequences are not
  -- selected by this query.
  for object_record in
    select distinct s.oid, s.relname, s.relowner, s.relacl
    from pg_class t
    join pg_namespace tn on tn.oid = t.relnamespace and tn.nspname = 'public'
    join pg_depend d on d.refclassid = 'pg_class'::regclass and d.refobjid = t.oid
      and d.classid = 'pg_class'::regclass and d.deptype in ('a', 'i')
    join pg_class s on s.oid = d.objid and s.relkind = 'S'
    where t.relname = any(app_tables) and t.relkind in ('r', 'p')
  loop
    if object_record.relowner <> 'postgres'::regrole then
      raise exception 'T031-SEC-04 requires postgres ownership of application sequence % (owner %)',
        object_record.relname, pg_get_userbyid(object_record.relowner) using errcode = '42501';
    end if;

    select string_agg(format('%I grantee=%s grantor=%s grant-option=%s', object_record.relname,
        case when a.grantee = 0 then 'PUBLIC' else a.grantee::regrole::text end,
        a.grantor::regrole::text, a.is_grantable), ', ' order by a.grantee::regrole::text)
    into mismatch
    from aclexplode(coalesce(object_record.relacl, acldefault('S', object_record.relowner))) a
    where (a.grantee = 0 or a.grantee in ('anon'::regrole, 'authenticated'::regrole, 'service_role'::regrole))
      and (a.grantor <> 'postgres'::regrole or a.is_grantable);
    if mismatch is not null then
      raise exception 'T031-SEC-04 found unexpected sequence grantor/grant option: %', mismatch
        using errcode = '42501';
    end if;
  end loop;

  -- Existing app-object ACLs are reset only for PUBLIC and the two client
  -- roles, then rebuilt from explicit allowlists. service_role keeps ALL.
  foreach app_table_name in array app_tables loop
    execute format('revoke all privileges on table public.%I from public, anon, authenticated', app_table_name);
    select string_agg(format('%I', attname), ', ' order by attnum)
    into column_names
    from pg_attribute
    where attrelid = format('public.%I', app_table_name)::regclass
      and attnum > 0 and not attisdropped;
    execute format('revoke all privileges (%s) on table public.%I from public, anon, authenticated',
      column_names, app_table_name);
  end loop;

  foreach app_table_name in array public_read_tables loop
    execute format('grant select on table public.%I to anon', app_table_name);
  end loop;
  grant select (id, bucket_id, object_path, mime_type, width, height, alt_text, status)
    on table public.media_assets to anon;
  grant select (id, title, slug, excerpt, body, publication_status, published_at,
    category_id, cover_media_id, team_id, match_id, meta_title, meta_description)
    on table public.articles to anon;
  grant select (singleton, official_name, founded_year, default_meta_title,
    default_meta_description, contact, social_links, favicon_media_id,
    featured_article_id, featured_gallery_id)
    on table public.site_settings to anon;

  foreach app_table_name in array app_tables loop
    execute format('grant select on table public.%I to authenticated', app_table_name);
  end loop;
  foreach app_table_name in array insert_tables loop
    execute format('grant insert on table public.%I to authenticated', app_table_name);
  end loop;
  foreach app_table_name in array update_tables loop
    execute format('grant update on table public.%I to authenticated', app_table_name);
  end loop;
  foreach app_table_name in array delete_tables loop
    execute format('grant delete on table public.%I to authenticated', app_table_name);
  end loop;

  -- Preserve server table access explicitly after removing any PUBLIC path.
  foreach app_table_name in array app_tables loop
    execute format('grant all privileges on table public.%I to service_role', app_table_name);
  end loop;

  -- Normalize only the app-owned sequence set. UPDATE is unnecessary for
  -- nextval and is not part of the approved service_role contract.
  for target_sequence in
    select distinct s.oid::regclass
    from pg_class t
    join pg_namespace tn on tn.oid = t.relnamespace and tn.nspname = 'public'
    join pg_depend d on d.refclassid = 'pg_class'::regclass and d.refobjid = t.oid
      and d.classid = 'pg_class'::regclass and d.deptype in ('a', 'i')
    join pg_class s on s.oid = d.objid and s.relkind = 'S'
    where t.relname = any(app_tables) and t.relkind in ('r', 'p')
  loop
    execute format('revoke all privileges on sequence %s from public, anon, authenticated, service_role', target_sequence);
    execute format('grant usage, select on sequence %s to service_role', target_sequence);
  end loop;

  -- Tight function allowlist. Explicit service_role EXECUTE on the public RPC
  -- preserves its required effective server contract after PUBLIC is revoked.
  foreach app_function in array array[
    'public.get_public_matches(text,public.match_status,uuid,uuid,timestamptz,timestamptz,text,integer,integer)'::regprocedure,
    'public.is_valid_slug(text)'::regprocedure,
    'public.set_updated_at()'::regprocedure,
    'public.prevent_audit_log_mutation()'::regprocedure,
    'public.set_match_name_snapshots()'::regprocedure,
    'private.has_capability(text)'::regprocedure,
    'private.is_valid_public_content_link(text)'::regprocedure,
    'private.is_valid_public_article_body(jsonb)'::regprocedure,
    'private.handle_new_auth_user()'::regprocedure
  ] loop
    execute format('revoke all privileges on function %s from public, anon, authenticated, service_role', app_function);
  end loop;

  grant execute on function public.get_public_matches(
    text, public.match_status, uuid, uuid, timestamptz, timestamptz, text, integer, integer
  ) to anon, service_role;
  grant execute on function public.is_valid_slug(text) to authenticated, service_role;
  grant execute on function private.has_capability(text) to authenticated;
  grant execute on function private.is_valid_public_content_link(text) to authenticated, service_role;
  grant execute on function private.is_valid_public_article_body(jsonb) to authenticated, service_role;

  -- Remove postgres-created anon/auth defaults and preserve direct
  -- service_role defaults. Global revokes affect future postgres-created
  -- objects across schemas; schema-specific REVOKEs cover app schemas. The
  -- PUBLIC function default is global because PostgreSQL has no schema-level
  -- override.
  alter default privileges for role postgres revoke all on tables from anon, authenticated;
  alter default privileges for role postgres revoke all on sequences from anon, authenticated;
  alter default privileges for role postgres revoke all on functions from anon, authenticated;
  alter default privileges for role postgres revoke execute on functions from public;

  foreach schema_name in array array['public'::name, 'private'::name] loop
    if exists (select 1 from pg_namespace where nspname = schema_name) then
      execute format('alter default privileges for role postgres in schema %I revoke all on tables from anon, authenticated', schema_name);
      execute format('alter default privileges for role postgres in schema %I revoke all on sequences from anon, authenticated', schema_name);
      execute format('alter default privileges for role postgres in schema %I revoke all on functions from anon, authenticated', schema_name);
      execute format('alter default privileges for role postgres in schema %I revoke execute on functions from public', schema_name);
    end if;
  end loop;

  select array_agg(format('%s/%s/%s/%s/%s/%s', d.defaclrole::regrole::text,
      case when d.defaclnamespace = 0 then '<global>' else d.defaclnamespace::regnamespace::text end,
      d.defaclobjtype, a.privilege_type, a.is_grantable, a.grantor::regrole::text)
      order by d.defaclrole, d.defaclnamespace, d.defaclobjtype, a.privilege_type, a.is_grantable, a.grantor)
  into actual_service_default_acl
  from pg_default_acl d
  cross join lateral aclexplode(d.defaclacl) a
  where a.grantee = 'service_role'::regrole;
  if actual_service_default_acl is distinct from baseline_service_default_acl then
    raise exception 'T031-SEC-04 changed the direct service_role default-ACL contract';
  end if;

  -- Fail closed on remaining effective forbidden grants, inherited rights,
  -- wrong owners, missing app objects or disabled application RLS.
  select string_agg(format('%s/%s/%s', t.name, r.name, p.privilege), ', ' order by t.name, r.name, p.privilege)
  into mismatch
  from unnest(app_tables) t(name)
  cross join (values ('anon'), ('authenticated')) r(name)
  cross join (values ('INSERT'), ('UPDATE'), ('DELETE'), ('TRUNCATE'), ('REFERENCES'), ('TRIGGER'), ('MAINTAIN')) p(privilege)
  where has_table_privilege(r.name, format('public.%I', t.name), p.privilege)
    and not (r.name = 'authenticated' and
      ((p.privilege = 'INSERT' and t.name = any(insert_tables)) or
       (p.privilege = 'UPDATE' and t.name = any(update_tables)) or
       (p.privilege = 'DELETE' and t.name = any(delete_tables))));
  if mismatch is not null then
    raise exception 'T031-SEC-04 found unapproved effective table rights: %', mismatch using errcode = '42501';
  end if;

  select string_agg(format('%I.%I.%I', table_name, column_name, role_name), ', ' order by table_name, column_name, role_name)
  into mismatch
  from (values
    ('media_assets', 'original_filename'), ('media_assets', 'size_bytes'),
    ('media_assets', 'source_note'), ('media_assets', 'uploaded_by'),
    ('media_assets', 'created_at'), ('media_assets', 'updated_at'),
    ('articles', 'author_profile_id'), ('articles', 'created_at'), ('articles', 'updated_at'),
    ('site_settings', 'updated_by'), ('site_settings', 'created_at'), ('site_settings', 'updated_at')
  ) blocked(table_name, column_name)
  cross join (values ('anon'), ('public')) roles(role_name)
  where has_column_privilege(role_name, format('public.%I', table_name), column_name, 'SELECT');
  if mismatch is not null then
    raise exception 'T031-SEC-04 found F4 restricted-column SELECT: %', mismatch using errcode = '42501';
  end if;

  select string_agg(format('%s/%s/%s expected=%s actual=%s', t.name, r.name, p.privilege,
      case when r.name = 'anon' then
        case when p.privilege = 'SELECT' and t.name = any(public_read_tables) then 'yes' else 'no' end
        else case when p.privilege = 'SELECT' or
          (p.privilege = 'INSERT' and t.name = any(insert_tables)) or
          (p.privilege = 'UPDATE' and t.name = any(update_tables)) or
          (p.privilege = 'DELETE' and t.name = any(delete_tables)) then 'yes' else 'no' end end,
      case when has_table_privilege(r.name, format('public.%I', t.name), p.privilege) then 'yes' else 'no' end),
      ', ' order by t.name, r.name, p.privilege)
  into mismatch
  from unnest(app_tables) t(name)
  cross join (values ('anon'), ('authenticated')) r(name)
  cross join (values ('SELECT'), ('INSERT'), ('UPDATE'), ('DELETE')) p(privilege)
  where has_table_privilege(r.name, format('public.%I', t.name), p.privilege)
      is distinct from case
        when r.name = 'anon' then p.privilege = 'SELECT' and t.name = any(public_read_tables)
        when p.privilege = 'SELECT' then true
        when p.privilege = 'INSERT' then t.name = any(insert_tables)
        when p.privilege = 'UPDATE' then t.name = any(update_tables)
        when p.privilege = 'DELETE' then t.name = any(delete_tables)
      end;
  if mismatch is not null then
    raise exception 'T031-SEC-04 application table matrix failed: %', mismatch using errcode = '42501';
  end if;

  select string_agg(format('%s/%s expected=yes actual=%s', t.name, p.privilege,
      case when has_table_privilege('service_role', format('public.%I', t.name), p.privilege) then 'yes' else 'no' end),
      ', ' order by t.name, p.privilege)
  into mismatch
  from unnest(app_tables) t(name)
  cross join (values ('SELECT'), ('INSERT'), ('UPDATE'), ('DELETE'),
    ('TRUNCATE'), ('REFERENCES'), ('TRIGGER'), ('MAINTAIN')) p(privilege)
  where has_table_privilege('service_role', format('public.%I', t.name), p.privilege) is distinct from true;
  if mismatch is not null then
    raise exception 'T031-SEC-04 service_role table matrix failed: %', mismatch using errcode = '42501';
  end if;

  if exists (
    select 1 from pg_class c
    join pg_namespace n on n.oid = c.relnamespace
    cross join lateral aclexplode(coalesce(c.relacl, acldefault('r', c.relowner))) a
    where n.nspname = 'public' and c.relname = any(app_tables)
      and c.relkind in ('r', 'p') and a.grantee = 0
  ) then
    raise exception 'T031-SEC-04 left a PUBLIC table grant on an application table';
  end if;

  if exists (
    select 1 from pg_class c
    join pg_namespace n on n.oid = c.relnamespace
    cross join lateral aclexplode(coalesce(c.relacl, acldefault('r', c.relowner))) a
    where n.nspname = 'public' and c.relname = any(app_tables)
      and c.relkind in ('r', 'p')
      and a.grantee in ('anon'::regrole, 'authenticated'::regrole, 'service_role'::regrole)
      and a.is_grantable
  ) then
    raise exception 'T031-SEC-04 left a grant option on an application table API grant';
  end if;

  if exists (
    select 1 from pg_class c
    join pg_namespace n on n.oid = c.relnamespace
    join pg_attribute att on att.attrelid = c.oid and att.attnum > 0 and not att.attisdropped
    cross join lateral aclexplode(att.attacl) a
    where n.nspname = 'public' and c.relname = any(app_tables)
      and c.relkind in ('r', 'p')
      and (
        a.grantee = 0
        or a.grantee = 'authenticated'::regrole
        or (a.grantee = 'anon'::regrole and (
          a.privilege_type <> 'SELECT' or not exists (
            select 1 from (values
              ('media_assets', 'id'), ('media_assets', 'bucket_id'), ('media_assets', 'object_path'),
              ('media_assets', 'mime_type'), ('media_assets', 'width'), ('media_assets', 'height'),
              ('media_assets', 'alt_text'), ('media_assets', 'status'),
              ('articles', 'id'), ('articles', 'title'), ('articles', 'slug'), ('articles', 'excerpt'),
              ('articles', 'body'), ('articles', 'publication_status'), ('articles', 'published_at'),
              ('articles', 'category_id'), ('articles', 'cover_media_id'), ('articles', 'team_id'),
              ('articles', 'match_id'), ('articles', 'meta_title'), ('articles', 'meta_description'),
              ('site_settings', 'singleton'), ('site_settings', 'official_name'), ('site_settings', 'founded_year'),
              ('site_settings', 'default_meta_title'), ('site_settings', 'default_meta_description'),
              ('site_settings', 'contact'), ('site_settings', 'social_links'), ('site_settings', 'favicon_media_id'),
              ('site_settings', 'featured_article_id'), ('site_settings', 'featured_gallery_id')
            ) allowed(table_name, column_name)
            where allowed.table_name = c.relname and allowed.column_name = att.attname
          )
        ))
      )
  ) then
    raise exception 'T031-SEC-04 left a direct PUBLIC/anon/authenticated column grant on an application table';
  end if;

  for target_sequence in
    select distinct s.oid::regclass
    from pg_class t
    join pg_namespace tn on tn.oid = t.relnamespace and tn.nspname = 'public'
    join pg_depend d on d.refclassid = 'pg_class'::regclass and d.refobjid = t.oid
      and d.classid = 'pg_class'::regclass and d.deptype in ('a', 'i')
    join pg_class s on s.oid = d.objid and s.relkind = 'S'
    where t.relname = any(app_tables) and t.relkind in ('r', 'p')
  loop
    if has_sequence_privilege('anon', target_sequence, 'USAGE')
      or has_sequence_privilege('anon', target_sequence, 'SELECT')
      or has_sequence_privilege('anon', target_sequence, 'UPDATE')
      or has_sequence_privilege('authenticated', target_sequence, 'USAGE')
      or has_sequence_privilege('authenticated', target_sequence, 'SELECT')
      or has_sequence_privilege('authenticated', target_sequence, 'UPDATE')
      or not has_sequence_privilege('service_role', target_sequence, 'USAGE')
      or not has_sequence_privilege('service_role', target_sequence, 'SELECT')
      or has_sequence_privilege('service_role', target_sequence, 'UPDATE') then
      raise exception 'T031-SEC-04 sequence contract failed for %', target_sequence using errcode = '42501';
    end if;
  end loop;

  if has_function_privilege('anon', 'public.get_public_matches(text,public.match_status,uuid,uuid,timestamptz,timestamptz,text,integer,integer)', 'EXECUTE') is not true
    or has_function_privilege('authenticated', 'public.get_public_matches(text,public.match_status,uuid,uuid,timestamptz,timestamptz,text,integer,integer)', 'EXECUTE')
    or has_function_privilege('service_role', 'public.get_public_matches(text,public.match_status,uuid,uuid,timestamptz,timestamptz,text,integer,integer)', 'EXECUTE') is not true
    or has_function_privilege('authenticated', 'private.has_capability(text)', 'EXECUTE') is not true
    or has_function_privilege('anon', 'private.has_capability(text)', 'EXECUTE') then
    raise exception 'T031-SEC-04 function allowlist failed closed';
  end if;

  select string_agg(format('%s/%s expected=%s actual=%s', expected.signature, r.name,
      case when expected.allowed then 'yes' else 'no' end,
      case when has_function_privilege(r.name, to_regprocedure(expected.signature), 'EXECUTE') then 'yes' else 'no' end),
      ', ' order by expected.signature, r.name)
  into mismatch
  from (values
    ('public.get_public_matches(text,public.match_status,uuid,uuid,timestamptz,timestamptz,text,integer,integer)', 'anon', true),
    ('public.get_public_matches(text,public.match_status,uuid,uuid,timestamptz,timestamptz,text,integer,integer)', 'authenticated', false),
    ('public.get_public_matches(text,public.match_status,uuid,uuid,timestamptz,timestamptz,text,integer,integer)', 'service_role', true),
    ('public.is_valid_slug(text)', 'anon', false), ('public.is_valid_slug(text)', 'authenticated', true), ('public.is_valid_slug(text)', 'service_role', true),
    ('public.set_updated_at()', 'anon', false), ('public.set_updated_at()', 'authenticated', false), ('public.set_updated_at()', 'service_role', false),
    ('public.prevent_audit_log_mutation()', 'anon', false), ('public.prevent_audit_log_mutation()', 'authenticated', false), ('public.prevent_audit_log_mutation()', 'service_role', false),
    ('public.set_match_name_snapshots()', 'anon', false), ('public.set_match_name_snapshots()', 'authenticated', false), ('public.set_match_name_snapshots()', 'service_role', false),
    ('private.has_capability(text)', 'anon', false), ('private.has_capability(text)', 'authenticated', true), ('private.has_capability(text)', 'service_role', false),
    ('private.is_valid_public_content_link(text)', 'anon', false), ('private.is_valid_public_content_link(text)', 'authenticated', true), ('private.is_valid_public_content_link(text)', 'service_role', true),
    ('private.is_valid_public_article_body(jsonb)', 'anon', false), ('private.is_valid_public_article_body(jsonb)', 'authenticated', true), ('private.is_valid_public_article_body(jsonb)', 'service_role', true),
    ('private.handle_new_auth_user()', 'anon', false), ('private.handle_new_auth_user()', 'authenticated', false), ('private.handle_new_auth_user()', 'service_role', false)
  ) expected(signature, role_name, allowed)
  join (values ('anon'), ('authenticated'), ('service_role')) r(name) on r.name = expected.role_name
  where has_function_privilege(r.name, to_regprocedure(expected.signature), 'EXECUTE') is distinct from expected.allowed;
  if mismatch is not null then
    raise exception 'T031-SEC-04 function allowlist matrix failed: %', mismatch using errcode = '42501';
  end if;

  if exists (
    select 1 from pg_proc p
    cross join lateral aclexplode(coalesce(p.proacl, acldefault('f', p.proowner))) a
    where p.oid in (select to_regprocedure(u.signature) from unnest(expected_function_signatures) as u(signature))
      and a.grantee in (0, 'anon'::regrole, 'authenticated'::regrole, 'service_role'::regrole)
      and a.is_grantable
  ) then
    raise exception 'T031-SEC-04 left a PUBLIC/API function grant option';
  end if;

  if exists (
    select 1 from pg_default_acl d
    cross join lateral aclexplode(d.defaclacl) a
    where d.defaclrole = 'postgres'::regrole
      and (d.defaclnamespace = 0 or d.defaclnamespace in (
        select oid from pg_namespace where nspname in ('public', 'private')
      ))
      and d.defaclobjtype in ('r', 'S', 'f')
      and (
        a.grantee in ('anon'::regrole, 'authenticated'::regrole)
        or (a.grantee = 0 and (d.defaclnamespace = 0 or d.defaclnamespace in (
          select oid from pg_namespace where nspname in ('public', 'private')
        )))
      )
  ) then
    raise exception 'T031-SEC-04 left unapproved postgres defaults for PUBLIC/anon/authenticated in the app/global scopes';
  end if;

  if exists (
    select 1 from pg_class c join pg_namespace n on n.oid = c.relnamespace
    where n.nspname = 'public' and c.relname = any(app_tables)
      and not c.relrowsecurity
  ) then
    raise exception 'T031-SEC-04 found an application table without RLS enabled';
  end if;

  select array_agg(format('%s:%s', c.relname, p.privilege) order by c.relname, p.privilege)
  into actual_service_table_rights
  from pg_class c join pg_namespace n on n.oid = c.relnamespace
  cross join (values ('SELECT'), ('INSERT'), ('UPDATE'), ('DELETE'),
    ('TRUNCATE'), ('REFERENCES'), ('TRIGGER'), ('MAINTAIN')) p(privilege)
  where n.nspname = 'public' and c.relname = any(app_tables)
    and c.relkind in ('r', 'p')
    and has_table_privilege('service_role', c.oid, p.privilege);
  if actual_service_table_rights is distinct from baseline_service_table_rights then
    raise exception 'T031-SEC-04 changed the effective service_role table contract';
  end if;
end;
$$;

commit;
