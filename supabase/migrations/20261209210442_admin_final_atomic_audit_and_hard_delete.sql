begin;

-- D02: normal editors use the existing archive/status fields. Physical deletes
-- are a distinct operation requiring both the active Super Admin role and the
-- explicit hard-delete.execute capability. RLS stays the final boundary.
create or replace function private.is_active_super_admin()
returns boolean
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select exists (
    select 1
    from public.profiles p
    join public.user_roles ur on ur.user_id = p.id
    join public.roles r on r.id = ur.role_id and r.key = 'super_admin'
    where p.id = (select auth.uid()) and p.is_active
  );
$$;
revoke all on function private.is_active_super_admin() from public, anon;
grant execute on function private.is_active_super_admin() to authenticated;

do $$
declare policy_record record;
begin
  for policy_record in
    select n.nspname, c.relname, p.polname
    from pg_policy p
    join pg_class c on c.oid = p.polrelid
    join pg_namespace n on n.oid = c.relnamespace
    where n.nspname = 'public'
      and c.relname = any(array[
        'media_assets', 'seasons', 'teams', 'players', 'staff_members',
        'competitions', 'opponents', 'venues', 'article_categories',
        'partner_tiers', 'team_seasons', 'player_team_memberships',
        'team_staff_memberships', 'competition_editions',
        'competition_team_entries', 'matches', 'standing_entries',
        'club_pages', 'articles', 'galleries', 'gallery_media', 'partners',
        'events', 'site_settings', 'redirects', 'profiles', 'roles',
        'capabilities', 'role_capabilities', 'user_roles',
        'standing_snapshots', 'standing_participant_crosswalk', 'homepage_versions'
      ])
      and p.polcmd = 'd'
  loop
    execute format('drop policy %I on %I.%I', policy_record.polname, policy_record.nspname, policy_record.relname);
  end loop;
end;
$$;

do $$
declare table_name text;
begin
  foreach table_name in array array[
    'media_assets', 'seasons', 'teams', 'players', 'staff_members',
    'competitions', 'opponents', 'venues', 'article_categories',
    'partner_tiers', 'team_seasons', 'player_team_memberships',
    'team_staff_memberships', 'competition_editions',
    'competition_team_entries', 'matches', 'standing_entries',
    'club_pages', 'articles', 'galleries', 'gallery_media', 'partners',
    'events', 'redirects', 'standing_snapshots', 'standing_participant_crosswalk'
  ]
  loop
    execute format(
      'create policy %I_hard_delete on public.%I for delete to authenticated using ((select private.has_capability(''hard-delete.execute'')) and (select private.is_active_super_admin()))',
      table_name, table_name
    );
  end loop;

  foreach table_name in array array['roles', 'capabilities', 'role_capabilities', 'user_roles']
  loop
    execute format(
      'create policy %I_hard_delete on public.%I for delete to authenticated using ((select private.has_capability(''hard-delete.execute'')) and (select private.is_active_super_admin()))',
      table_name, table_name
    );
  end loop;
end;
$$;

-- DELETE policies remain a defense in depth, but authenticated clients cannot
-- issue direct PostgREST DELETEs. Physical removal goes through a confirmation
-- checked RPC that also relies on the table's foreign-key restrictions.
do $$
declare table_name text;
begin
  foreach table_name in array array[
    'media_assets', 'seasons', 'teams', 'players', 'staff_members',
    'competitions', 'opponents', 'venues', 'article_categories', 'partner_tiers',
    'team_seasons', 'player_team_memberships', 'team_staff_memberships',
    'competition_editions', 'competition_team_entries', 'matches', 'standing_entries',
    'club_pages', 'articles', 'galleries', 'gallery_media', 'partners', 'events',
    'redirects', 'standing_snapshots', 'standing_participant_crosswalk',
    'roles', 'capabilities', 'role_capabilities', 'user_roles'
  ]
  loop
    execute format('revoke delete on public.%I from authenticated', table_name);
  end loop;
end;
$$;

-- Account lifecycle and authorization maps have no direct-table mutation path.
-- Dedicated, audited RPCs below handle only role assignment/revocation and
-- activation state; deleting a profile would orphan its Auth identity.
drop policy if exists profiles_update_super on public.profiles;
drop policy if exists profiles_delete_super on public.profiles;
drop policy if exists user_roles_insert_super on public.user_roles;
drop policy if exists user_roles_update_super on public.user_roles;
drop policy if exists roles_insert_super on public.roles;
drop policy if exists roles_update_super on public.roles;
drop policy if exists capabilities_insert_super on public.capabilities;
drop policy if exists capabilities_update_super on public.capabilities;
drop policy if exists role_capabilities_insert_super on public.role_capabilities;
drop policy if exists role_capabilities_update_super on public.role_capabilities;
revoke insert, update, delete on public.profiles, public.roles, public.capabilities,
  public.role_capabilities, public.user_roles from authenticated;

create or replace function private.guard_last_super_admin()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  target_user_id uuid;
  super_role_id uuid;
  active_super_count bigint;
begin
  perform pg_advisory_xact_lock(hashtext('sparta:super-admin-lifecycle'));
  select id into super_role_id from public.roles where key = 'super_admin';

  if tg_table_name = 'profiles' then
    if tg_op = 'UPDATE' and old.is_active and not new.is_active then
      target_user_id := old.id;
    elsif tg_op = 'DELETE' then
      target_user_id := old.id;
    else
      return new;
    end if;

    if exists (select 1 from public.user_roles where user_id = target_user_id and role_id = super_role_id) then
      select count(*) into active_super_count
      from public.profiles p
      join public.user_roles ur on ur.user_id = p.id and ur.role_id = super_role_id
      where p.is_active;
      if active_super_count <= 1 then
        raise exception 'Nelze deaktivovat posledního aktivního Super Admina.' using errcode = '23514';
      end if;
    end if;
  elsif tg_table_name = 'user_roles' then
    if tg_op = 'UPDATE' and old.user_id = new.user_id and old.role_id = new.role_id then
      return new;
    end if;
    if tg_op = 'INSERT' then return new; end if;
    if old.role_id = super_role_id then
      target_user_id := old.user_id;
      select count(*) into active_super_count
      from public.profiles p
      join public.user_roles ur on ur.user_id = p.id and ur.role_id = super_role_id
      where p.is_active;
      if active_super_count <= 1 then
        raise exception 'Nelze odebrat roli poslednímu aktivnímu Super Adminovi.' using errcode = '23514';
      end if;
    end if;
  end if;
  if tg_op = 'DELETE' then return old; end if;
  return new;
end;
$$;
revoke all on function private.guard_last_super_admin() from public, anon, authenticated;

create trigger profiles_guard_last_super_admin
before update of is_active or delete on public.profiles
for each row execute function private.guard_last_super_admin();
create trigger user_roles_guard_last_super_admin
before update or delete on public.user_roles
for each row execute function private.guard_last_super_admin();

create or replace function public.admin_set_user_role(
  p_user_id uuid,
  p_role_key text,
  p_assign boolean
)
returns boolean
language plpgsql
security definer
set search_path = public, auth, pg_temp
as $$
declare
  actor_id uuid := auth.uid();
  target_role_id uuid;
  affected integer;
begin
  if actor_id is null or not private.has_capability('users.manage') or not private.is_active_super_admin() then
    raise exception 'Oprávnění users.manage je vyžadováno.' using errcode = '42501';
  end if;
  if p_user_id is null or p_role_key is null or p_assign is null then
    raise exception 'Neúplné údaje pro změnu role.' using errcode = '22023';
  end if;

  perform pg_advisory_xact_lock(hashtext('sparta:super-admin-lifecycle'));
  if not exists (select 1 from public.profiles where id = p_user_id) then
    raise exception 'Účet nebyl nalezen.' using errcode = 'P0002';
  end if;
  select id into target_role_id from public.roles where key = p_role_key;
  if target_role_id is null then
    raise exception 'Neznámá role.' using errcode = '22023';
  end if;

  if p_assign then
    insert into public.user_roles (user_id, role_id, assigned_by)
    values (p_user_id, target_role_id, actor_id)
    on conflict (user_id, role_id) do nothing;
  else
    delete from public.user_roles where user_id = p_user_id and role_id = target_role_id;
  end if;
  get diagnostics affected = row_count;
  return affected > 0;
end;
$$;
revoke all on function public.admin_set_user_role(uuid, text, boolean) from public, anon, authenticated;
grant execute on function public.admin_set_user_role(uuid, text, boolean) to authenticated;

create or replace function public.admin_set_profile_active(p_user_id uuid, p_is_active boolean)
returns boolean
language plpgsql
security definer
set search_path = public, auth, pg_temp
as $$
declare
  actor_id uuid := auth.uid();
  affected integer;
begin
  if actor_id is null or not private.has_capability('users.manage') or not private.is_active_super_admin() then
    raise exception 'Oprávnění users.manage je vyžadováno.' using errcode = '42501';
  end if;
  if p_user_id is null or p_is_active is null then
    raise exception 'Neúplné údaje pro změnu stavu účtu.' using errcode = '22023';
  end if;
  if p_user_id = actor_id and not p_is_active then
    raise exception 'Uživatel nemůže deaktivovat vlastní účet.' using errcode = '42501';
  end if;

  perform pg_advisory_xact_lock(hashtext('sparta:super-admin-lifecycle'));
  update public.profiles set is_active = p_is_active where id = p_user_id and is_active is distinct from p_is_active;
  get diagnostics affected = row_count;
  if not exists (select 1 from public.profiles where id = p_user_id) then
    raise exception 'Účet nebyl nalezen.' using errcode = 'P0002';
  end if;
  return affected > 0;
end;
$$;
revoke all on function public.admin_set_profile_active(uuid, boolean) from public, anon, authenticated;
grant execute on function public.admin_set_profile_active(uuid, boolean) to authenticated;

-- D03: each application-table mutation writes its audit row in the same
-- transaction. Metadata contains operation and changed column names only.
create or replace function public.audit_application_mutation()
returns trigger
language plpgsql
security definer
set search_path = public, auth, pg_temp
as $$
declare
  before_row jsonb;
  after_row jsonb;
  row_data jsonb;
  changed_columns jsonb := '[]'::jsonb;
  column_name text;
  event_action text;
  target_id uuid;
  actor_id uuid;
begin
  if tg_op = 'INSERT' then
    before_row := '{}'::jsonb;
    after_row := to_jsonb(new);
    row_data := after_row;
    event_action := 'create';
  elsif tg_op = 'DELETE' then
    before_row := to_jsonb(old);
    after_row := '{}'::jsonb;
    row_data := before_row;
    event_action := 'delete';
  else
    before_row := to_jsonb(old);
    after_row := to_jsonb(new);
    row_data := after_row;
    if before_row = after_row then return new; end if;
    event_action := 'update';
  end if;

  if tg_table_name = 'user_roles' then
    event_action := case when tg_op = 'DELETE' then 'revoke-role' else 'assign-role' end;
  elsif tg_op = 'UPDATE' then
    if (after_row -> 'status') = '"archived"'::jsonb and (before_row -> 'status') is distinct from (after_row -> 'status') then
      event_action := 'archive';
    elsif (after_row -> 'publication_status') = '"published"'::jsonb and (before_row -> 'publication_status') is distinct from (after_row -> 'publication_status') then
      event_action := 'publish';
    elsif (before_row -> 'publication_status') = '"published"'::jsonb and (after_row -> 'publication_status') is distinct from (before_row -> 'publication_status') then
      event_action := 'unpublish';
    elsif (after_row -> 'is_published') = 'true'::jsonb and (before_row -> 'is_published') is distinct from (after_row -> 'is_published') then
      event_action := 'publish';
    elsif (before_row -> 'is_published') = 'true'::jsonb and (after_row -> 'is_published') is distinct from (before_row -> 'is_published') then
      event_action := 'unpublish';
    elsif (after_row -> 'is_archived') = 'true'::jsonb and (before_row -> 'is_archived') is distinct from (after_row -> 'is_archived') then
      event_action := 'archive';
    elsif (after_row -> 'version_status') = '"published"'::jsonb and (before_row -> 'version_status') is distinct from (after_row -> 'version_status') then
      event_action := 'publish';
    elsif (after_row -> 'version_status') = '"archived"'::jsonb and (before_row -> 'version_status') is distinct from (after_row -> 'version_status') then
      event_action := 'archive';
    end if;
  end if;

  if tg_op = 'UPDATE' then
    for column_name in select jsonb_object_keys(after_row)
    loop
      if before_row -> column_name is distinct from after_row -> column_name then
        changed_columns := changed_columns || jsonb_build_array(column_name);
      end if;
    end loop;
  else
    changed_columns := coalesce((select jsonb_agg(key order by key) from jsonb_object_keys(row_data) as keys(key)), '[]'::jsonb);
  end if;

  begin
    target_id := nullif(row_data ->> 'id', '')::uuid;
  exception when invalid_text_representation then
    target_id := null;
  end;
  if target_id is null and tg_table_name = 'user_roles' then
    begin
      target_id := nullif(row_data ->> 'user_id', '')::uuid;
    exception when invalid_text_representation then
      target_id := null;
    end;
  end if;
  if tg_table_name = 'gallery_media' then
    begin
      target_id := nullif(row_data ->> 'media_id', '')::uuid;
    exception when invalid_text_representation then
      target_id := null;
    end;
  end if;
  actor_id := auth.uid();
  if actor_id is null then
    begin
      actor_id := nullif(row_data ->> 'uploaded_by', '')::uuid;
    exception when invalid_text_representation then
      actor_id := null;
    end;
  end if;
  if actor_id is null and tg_table_name = 'admin_external_workflows' then
    begin
      actor_id := nullif(row_data ->> 'created_by', '')::uuid;
    exception when invalid_text_representation then
      actor_id := null;
    end;
  end if;

  insert into public.audit_log (actor_profile_id, resource_type, resource_id, action, metadata)
  values (
    actor_id,
    tg_table_name,
    target_id,
    event_action,
    jsonb_build_object(
      'operation', tg_op,
      'changed_columns', changed_columns,
      'related_ids', jsonb_strip_nulls(case
        when tg_table_name = 'user_roles' then jsonb_build_object('user_id', row_data ->> 'user_id', 'role_id', row_data ->> 'role_id')
        when tg_table_name = 'gallery_media' then jsonb_build_object('gallery_id', row_data ->> 'gallery_id', 'media_id', row_data ->> 'media_id')
        when tg_table_name = 'admin_external_workflows' then jsonb_build_object('entity_id', row_data ->> 'entity_id')
        else '{}'::jsonb
      end)
    )
  );
  if tg_op = 'DELETE' then return old; end if;
  return new;
end;
$$;
revoke all on function public.audit_application_mutation() from public, anon, authenticated, service_role;

do $$
declare table_name text;
begin
  foreach table_name in array array[
    'media_assets', 'seasons', 'teams', 'players', 'staff_members',
    'competitions', 'opponents', 'venues', 'article_categories', 'partner_tiers',
    'team_seasons', 'player_team_memberships', 'team_staff_memberships',
    'competition_editions', 'competition_team_entries', 'matches', 'standing_entries',
    'club_pages', 'articles', 'galleries', 'gallery_media', 'partners', 'events',
    'site_settings', 'redirects', 'profiles', 'roles', 'capabilities',
    'role_capabilities', 'user_roles', 'data_import_batches', 'standing_snapshots',
    'standing_participant_crosswalk'
  ]
  loop
    execute format(
      'create trigger %I_audit_mutation after insert or update or delete on public.%I for each row execute function public.audit_application_mutation()',
      table_name, table_name
    );
  end loop;
end;
$$;

-- A durable row tracks non-transactional Auth and Storage workflows. Each state
-- transition is itself covered by the same transaction-coupled audit trigger.
create table public.admin_external_workflows (
  id uuid primary key default gen_random_uuid(),
  operation_type text not null check (operation_type in (
    'auth_invite', 'auth_activate', 'auth_deactivate', 'media_upload', 'media_publish'
  )),
  entity_id uuid,
  state text not null default 'started' check (state in ('started', 'completed', 'compensated', 'failed')),
  created_by uuid not null default auth.uid() references public.profiles(id) on delete restrict,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table public.admin_external_workflows enable row level security;
alter table public.admin_external_workflows force row level security;
revoke all on table public.admin_external_workflows from public, anon, authenticated;
grant all on public.admin_external_workflows to service_role;
-- Workflow rows are private server state. Authenticated clients cannot create,
-- inspect, alter, or finalize effects; server handlers bind them to auth.uid().
revoke all on public.admin_external_workflows from authenticated, anon, public;
create trigger admin_external_workflows_set_updated_at
before update on public.admin_external_workflows
for each row execute function public.set_updated_at();
create or replace function public.guard_admin_external_workflow_transition()
returns trigger
language plpgsql
set search_path = public, pg_temp
as $$
begin
  if new.operation_type is distinct from old.operation_type
    or new.created_by is distinct from old.created_by
    or new.created_at is distinct from old.created_at
    or (old.entity_id is not null and new.entity_id is distinct from old.entity_id)
    or old.state <> 'started'
    or new.state not in ('started', 'completed', 'compensated', 'failed') then
    raise exception 'Záznam workflow lze pouze uzavřít, jeho identita je neměnná.' using errcode = '23514';
  end if;
  return new;
end;
$$;
revoke all on function public.guard_admin_external_workflow_transition() from public, anon, authenticated, service_role;
create trigger admin_external_workflows_guard_transition
before update on public.admin_external_workflows
for each row execute function public.guard_admin_external_workflow_transition();
create trigger admin_external_workflows_audit_mutation
after insert or update or delete on public.admin_external_workflows
for each row execute function public.audit_application_mutation();
create index admin_external_workflows_created_at_idx
  on public.admin_external_workflows(created_at desc);

-- The public DB contract already uses Europe/Prague's civil date in application
-- code; anon row access now enforces the same time window at the RLS boundary.
drop policy if exists player_memberships_public_read on public.player_team_memberships;
create policy player_memberships_public_read on public.player_team_memberships
for select to anon using (
  status = 'active'
  and (starts_on is null or starts_on <= (timezone('Europe/Prague', now()))::date)
  and (ends_on is null or ends_on >= (timezone('Europe/Prague', now()))::date)
  and exists (
    select 1 from public.players p
    join public.team_seasons ts on ts.id = team_season_id
    join public.teams t on t.id = ts.team_id
    join public.seasons s on s.id = ts.season_id
    where p.id = player_id and p.publication_status = 'published' and ts.is_active
      and t.status = 'active' and s.status = 'active' and s.is_current
  )
);
drop policy if exists staff_memberships_public_read on public.team_staff_memberships;
create policy staff_memberships_public_read on public.team_staff_memberships
for select to anon using (
  status = 'active'
  and (starts_on is null or starts_on <= (timezone('Europe/Prague', now()))::date)
  and (ends_on is null or ends_on >= (timezone('Europe/Prague', now()))::date)
  and exists (
    select 1 from public.staff_members sm
    join public.team_seasons ts on ts.id = team_season_id
    join public.teams t on t.id = ts.team_id
    join public.seasons s on s.id = ts.season_id
    where sm.id = staff_member_id and sm.publication_status = 'published' and ts.is_active
      and t.status = 'active' and s.status = 'active' and s.is_current
  )
);

-- Close the one-sided NULL and impossible half-time score cases that PostgreSQL
-- CHECK three-valued logic allowed in the previous predicate.
alter table public.matches add column is_archived boolean not null default false;
alter table public.matches add constraint matches_archived_not_public_check
  check (not is_archived or not is_public);
drop policy if exists matches_public_read on public.matches;
create policy matches_public_read on public.matches
for select to anon using (is_public and not is_archived);

alter table public.matches add constraint matches_halftime_pair_and_bound_check
check (
  (halftime_home_score is null and halftime_away_score is null)
  or (
    status = 'played'
    and halftime_home_score is not null
    and halftime_away_score is not null
    and halftime_home_score >= 0
    and halftime_away_score >= 0
    and halftime_home_score <= home_score
    and halftime_away_score <= away_score
  )
);

-- Remove client-side account-table mutation and profile deletion privileges.
revoke delete on public.profiles from authenticated;

-- The admin form and database must agree on this existing leadership role.
alter table public.team_staff_memberships
  drop constraint if exists team_staff_memberships_role_key_check,
  add constraint team_staff_memberships_role_key_check
    check (role_key in ('honorary_president', 'president', 'head_coach', 'assistant_coach', 'goalkeeper_coach', 'team_manager', 'medical'));

-- Stronger provenance and rights state for media. Existing assets remain
-- UNKNOWN until their source and permission are explicitly reviewed.
alter table public.media_assets
  add column original_object_path text,
  add column original_mime_type text check (original_mime_type is null or original_mime_type in ('image/jpeg', 'image/png', 'image/webp', 'image/avif')),
  add column usage_target text
    check (usage_target in ('homepage_hero_desktop', 'homepage_hero_mobile', 'player_photo', 'partner_logo')),
  add column rights_status text not null default 'unknown'
    check (rights_status in ('unknown', 'approved', 'rejected')),
  add column rights_holder text check (rights_holder is null or char_length(rights_holder) <= 180);

create table public.homepage_versions (
  id uuid primary key default gen_random_uuid(),
  version_number bigint generated always as identity unique,
  version_status text not null default 'draft' check (version_status in ('draft', 'published', 'archived')),
  eyebrow text not null default 'Oficiální klubový web' check (char_length(trim(eyebrow)) between 3 and 80),
  title text not null default 'SPARTA Sosnová' check (char_length(trim(title)) between 3 and 80),
  lead text not null default 'Aktuální a ověřené informace fotbalového klubu TJ Sparta Sosnová.' check (char_length(trim(lead)) between 10 and 300),
  cta_label text not null default 'Poznat klub' check (char_length(trim(cta_label)) between 2 and 40),
  cta_href text not null default '/klub' check (cta_href in ('/klub', '/zapasy', '/kontakt', '/tym/a-tym')),
  desktop_media_id uuid references public.media_assets(id) on delete restrict,
  mobile_media_id uuid references public.media_assets(id) on delete restrict,
  restored_from_id uuid references public.homepage_versions(id) on delete restrict,
  created_by uuid not null default auth.uid() references public.profiles(id) on delete restrict,
  created_at timestamptz not null default now(),
  published_at timestamptz,
  check ((version_status = 'draft' and published_at is null) or (version_status in ('published', 'archived') and published_at is not null))
);
create unique index homepage_versions_single_draft_idx
  on public.homepage_versions(version_status) where version_status = 'draft';
create unique index homepage_versions_single_published_idx
  on public.homepage_versions(version_status) where version_status = 'published';
alter table public.homepage_versions enable row level security;
alter table public.homepage_versions force row level security;
revoke all on public.homepage_versions from public, anon, authenticated;
grant select on public.homepage_versions to anon, authenticated;
create policy homepage_versions_public_read on public.homepage_versions
for select to anon using (version_status = 'published' and published_at <= timezone('utc', now()));
create policy homepage_versions_admin_read on public.homepage_versions
for select to authenticated using ((select private.has_capability('content.read')));
create policy homepage_versions_hard_delete on public.homepage_versions
for delete to authenticated using (
  (select private.has_capability('hard-delete.execute'))
  and (select private.is_active_super_admin())
);
revoke insert, update, delete on public.homepage_versions from authenticated;
create trigger homepage_versions_audit_mutation
after insert or update or delete on public.homepage_versions
for each row execute function public.audit_application_mutation();

create or replace function private.media_is_publicly_referenced(p_media_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select exists (
    select 1 from public.media_assets m
    where m.id = p_media_id and m.bucket_id = 'club-public'
      and m.status = 'active' and m.rights_status = 'approved'
      and m.usage_target is not null
      and m.mime_type = 'image/webp'
      and m.object_path = 'assets/' || m.id::text || '/public.webp'
      and m.original_object_path is not null
      and m.alt_text is not null and length(btrim(m.alt_text)) > 0
      and m.source_note is not null and length(btrim(m.source_note)) > 0
      and m.rights_holder is not null and length(btrim(m.rights_holder)) > 0
      and (
        exists (
          select 1 from public.teams t
          join public.team_seasons ts on ts.team_id = t.id and ts.is_active
          join public.seasons s on s.id = ts.season_id and s.status = 'active' and s.is_current
          where t.default_image_media_id = m.id and t.status = 'active'
        )
        or
        exists (
          select 1 from public.team_seasons ts
          join public.teams t on t.id = ts.team_id
          join public.seasons s on s.id = ts.season_id
          where ts.image_media_id = m.id and ts.is_active and t.status = 'active'
            and s.status = 'active' and s.is_current
        )
        or exists (
          select 1 from public.players p
          join public.player_team_memberships ptm on ptm.player_id = p.id
          join public.team_seasons ts on ts.id = ptm.team_season_id and ts.is_active
          join public.seasons s on s.id = ts.season_id and s.status = 'active' and s.is_current
          join public.teams t on t.id = ts.team_id and t.status = 'active'
          where p.photo_media_id = m.id and m.usage_target = 'player_photo'
            and p.publication_status = 'published'
            and ptm.status = 'active'
            and (ptm.starts_on is null or ptm.starts_on <= timezone('Europe/Prague', now())::date)
            and (ptm.ends_on is null or ptm.ends_on >= timezone('Europe/Prague', now())::date)
        )
        or exists (
          select 1 from public.staff_members sm
          join public.team_staff_memberships tsm on tsm.staff_member_id = sm.id
          join public.team_seasons ts on ts.id = tsm.team_season_id and ts.is_active
          join public.seasons s on s.id = ts.season_id and s.status = 'active' and s.is_current
          join public.teams t on t.id = ts.team_id and t.status = 'active'
          where sm.photo_media_id = m.id and sm.publication_status = 'published'
            and tsm.status = 'active'
            and (tsm.starts_on is null or tsm.starts_on <= timezone('Europe/Prague', now())::date)
            and (tsm.ends_on is null or tsm.ends_on >= timezone('Europe/Prague', now())::date)
        )
        or exists (
          select 1 from public.matches ma
          join public.opponents o on o.id = ma.opponent_id and o.status = 'active'
          where o.crest_media_id = m.id and ma.is_public
        )
        or exists (
          select 1 from public.articles a
          where a.cover_media_id = m.id and a.publication_status = 'published'
            and a.published_at <= timezone('utc', now())
        )
        or exists (
          select 1 from public.galleries g
          where g.cover_media_id = m.id and g.publication_status = 'published'
            and g.published_at <= timezone('utc', now())
        )
        or exists (
          select 1 from public.gallery_media gm
          join public.galleries g on g.id = gm.gallery_id
          where gm.media_id = m.id and g.publication_status = 'published'
            and g.published_at <= timezone('utc', now())
        )
        or exists (
          select 1 from public.partners p
          where p.logo_media_id = m.id and p.is_active and m.usage_target = 'partner_logo'
        )
        or exists (
          select 1 from public.events e
          where e.image_media_id = m.id and e.publication_status = 'published'
            and e.published_at <= timezone('utc', now())
        )
        or exists (select 1 from public.site_settings s where s.singleton and s.favicon_media_id = m.id)
        or exists (
          select 1 from public.homepage_versions hv
          where hv.version_status = 'published'
            and hv.published_at <= timezone('utc', now())
            and (
              (hv.desktop_media_id = m.id and m.usage_target = 'homepage_hero_desktop')
              or (hv.mobile_media_id = m.id and m.usage_target = 'homepage_hero_mobile')
            )
        )
      )
  );
$$;

create or replace function private.media_is_referenced(p_media_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select exists (
    select 1 from public.teams where default_image_media_id = p_media_id
    union all select 1 from public.team_seasons where image_media_id = p_media_id
    union all select 1 from public.players where photo_media_id = p_media_id
    union all select 1 from public.staff_members where photo_media_id = p_media_id
    union all select 1 from public.opponents where crest_media_id = p_media_id
    union all select 1 from public.articles where cover_media_id = p_media_id
    union all select 1 from public.galleries where cover_media_id = p_media_id
    union all select 1 from public.gallery_media where media_id = p_media_id
    union all select 1 from public.partners where logo_media_id = p_media_id
    union all select 1 from public.events where image_media_id = p_media_id
    union all select 1 from public.site_settings where favicon_media_id = p_media_id
    union all select 1 from public.homepage_versions where desktop_media_id = p_media_id or mobile_media_id = p_media_id
  );
$$;
revoke all on function private.media_is_referenced(uuid) from public;
revoke all on function private.media_is_publicly_referenced(uuid) from public, anon, authenticated;

create or replace function private.assert_approved_media_asset(p_media_id uuid, p_usage_target text)
returns boolean
language plpgsql
security definer
set search_path = public, private, storage, pg_temp
as $$
begin
  if p_media_id is null or p_usage_target is null or p_usage_target not in (
    'homepage_hero_desktop', 'homepage_hero_mobile', 'player_photo', 'partner_logo'
  ) or not exists (
    select 1 from public.media_assets m
    where m.id = p_media_id and m.usage_target = p_usage_target
      and m.bucket_id = 'club-public' and m.status = 'active' and m.rights_status = 'approved'
      and m.mime_type = 'image/webp'
      and m.object_path = 'assets/' || m.id::text || '/public.webp'
      and m.original_object_path is not null
      and m.alt_text is not null and length(btrim(m.alt_text)) > 0
      and m.source_note is not null and length(btrim(m.source_note)) > 0
      and m.rights_holder is not null and length(btrim(m.rights_holder)) > 0
  ) or not exists (
    select 1 from public.media_assets m
    join storage.objects output_object
      on output_object.bucket_id = m.bucket_id and output_object.name = m.object_path
    join storage.objects original_object
      on original_object.bucket_id = 'club-originals' and original_object.name = m.original_object_path
    where m.id = p_media_id
  ) then
    raise exception 'Médium není ověřené, schválené nebo dostupné v soukromém Storage.' using errcode = '23514';
  end if;
  return true;
end;
$$;
revoke all on function private.assert_approved_media_asset(uuid, text) from public, anon, authenticated;

create or replace function private.validate_player_media_reference()
returns trigger
language plpgsql
security definer
set search_path = public, private, pg_temp
as $$
begin
  if tg_op = 'INSERT' then
    if new.photo_media_id is not null then
      perform private.assert_approved_media_asset(new.photo_media_id, 'player_photo');
    end if;
  elsif new.photo_media_id is not null and new.photo_media_id is distinct from old.photo_media_id then
    perform private.assert_approved_media_asset(new.photo_media_id, 'player_photo');
  end if;
  return new;
end;
$$;
revoke all on function private.validate_player_media_reference() from public, anon, authenticated;
create trigger players_validate_photo_reference
before insert or update of photo_media_id on public.players
for each row execute function private.validate_player_media_reference();

create or replace function private.validate_partner_media_reference()
returns trigger
language plpgsql
security definer
set search_path = public, private, pg_temp
as $$
begin
  if tg_op = 'INSERT' then
    if new.logo_media_id is not null then
      perform private.assert_approved_media_asset(new.logo_media_id, 'partner_logo');
    end if;
  elsif new.logo_media_id is not null and new.logo_media_id is distinct from old.logo_media_id then
    perform private.assert_approved_media_asset(new.logo_media_id, 'partner_logo');
  end if;
  return new;
end;
$$;
revoke all on function private.validate_partner_media_reference() from public, anon, authenticated;
create trigger partners_validate_logo_reference
before insert or update of logo_media_id on public.partners
for each row execute function private.validate_partner_media_reference();

create or replace function public.admin_update_roster_membership_with_media(
  p_membership_id uuid,
  p_display_name text,
  p_jersey_number smallint,
  p_position public.player_position,
  p_display_order integer,
  p_is_captain boolean,
  p_is_active boolean,
  p_photo_media_id uuid
)
returns uuid
language plpgsql
security definer
set search_path = public, private, pg_temp
as $$
declare
  target_player_id uuid;
  current_photo_media_id uuid;
begin
  if auth.uid() is null or not private.has_capability('sports.manage') then
    raise exception 'Oprávnění sports.manage je vyžadováno.' using errcode = '42501';
  end if;
  if p_membership_id is null
    or p_display_name is null or char_length(trim(p_display_name)) not between 2 and 160
    or p_display_order is null or p_display_order < 0
    or p_is_captain is null or p_is_active is null then
    raise exception 'Údaje hráče nebo členství nejsou platné.' using errcode = '22023';
  end if;

  select membership.player_id, player.photo_media_id
  into target_player_id, current_photo_media_id
  from public.player_team_memberships membership
  join public.players player on player.id = membership.player_id
  where membership.id = p_membership_id
  for update of membership;
  if not found then raise exception 'Členství hráče nebylo nalezeno.' using errcode = 'P0002'; end if;

  if p_photo_media_id is not null and p_photo_media_id is distinct from current_photo_media_id then
    perform private.assert_approved_media_asset(p_photo_media_id, 'player_photo');
  end if;
  update public.players
  set display_name = trim(p_display_name), photo_media_id = p_photo_media_id
  where id = target_player_id;
  update public.player_team_memberships
  set jersey_number = p_jersey_number,
      position = p_position,
      display_order = p_display_order,
      is_captain = p_is_captain,
      status = case when p_is_active then 'active'::public.record_status else 'inactive'::public.record_status end
  where id = p_membership_id;
  return p_membership_id;
end;
$$;
revoke all on function public.admin_update_roster_membership_with_media(uuid, text, smallint, public.player_position, integer, boolean, boolean, uuid)
  from public, anon, authenticated;
grant execute on function public.admin_update_roster_membership_with_media(uuid, text, smallint, public.player_position, integer, boolean, boolean, uuid)
  to authenticated;

drop policy if exists media_public_read on public.media_assets;
create policy media_public_read on public.media_assets
for select to anon
using (
  bucket_id = 'club-public'
  and status = 'active'
  and rights_status = 'approved'
  and usage_target is not null
  and mime_type = 'image/webp'
  and object_path = 'assets/' || id::text || '/public.webp'
  and original_object_path is not null
  and alt_text is not null and length(btrim(alt_text)) > 0
  and source_note is not null and length(btrim(source_note)) > 0
  and rights_holder is not null and length(btrim(rights_holder)) > 0
  and (
    exists (
      select 1 from public.teams t
      join public.team_seasons ts on ts.team_id = t.id and ts.is_active
      join public.seasons s on s.id = ts.season_id and s.status = 'active' and s.is_current
      where t.default_image_media_id = media_assets.id and t.status = 'active'
    )
    or exists (
      select 1 from public.team_seasons ts
      join public.teams t on t.id = ts.team_id
      join public.seasons s on s.id = ts.season_id
      where ts.image_media_id = media_assets.id and ts.is_active and t.status = 'active'
        and s.status = 'active' and s.is_current
    )
    or exists (
      select 1 from public.players p
      join public.player_team_memberships ptm on ptm.player_id = p.id
      join public.team_seasons ts on ts.id = ptm.team_season_id and ts.is_active
      join public.seasons s on s.id = ts.season_id and s.status = 'active' and s.is_current
      join public.teams t on t.id = ts.team_id and t.status = 'active'
      where p.photo_media_id = media_assets.id and media_assets.usage_target = 'player_photo'
        and p.publication_status = 'published'
        and ptm.status = 'active'
        and (ptm.starts_on is null or ptm.starts_on <= timezone('Europe/Prague', now())::date)
        and (ptm.ends_on is null or ptm.ends_on >= timezone('Europe/Prague', now())::date)
    )
    or exists (
      select 1 from public.staff_members sm
      join public.team_staff_memberships tsm on tsm.staff_member_id = sm.id
      join public.team_seasons ts on ts.id = tsm.team_season_id and ts.is_active
      join public.seasons s on s.id = ts.season_id and s.status = 'active' and s.is_current
      join public.teams t on t.id = ts.team_id and t.status = 'active'
      where sm.photo_media_id = media_assets.id and sm.publication_status = 'published'
        and tsm.status = 'active'
        and (tsm.starts_on is null or tsm.starts_on <= timezone('Europe/Prague', now())::date)
        and (tsm.ends_on is null or tsm.ends_on >= timezone('Europe/Prague', now())::date)
    )
    or exists (
      select 1 from public.matches ma
      join public.opponents o on o.id = ma.opponent_id and o.status = 'active'
      where o.crest_media_id = media_assets.id and ma.is_public and not ma.is_archived
    )
    or exists (
      select 1 from public.articles a
      where a.cover_media_id = media_assets.id and a.publication_status = 'published'
        and a.published_at <= timezone('utc', now())
    )
    or exists (
      select 1 from public.galleries g
      where g.cover_media_id = media_assets.id and g.publication_status = 'published'
        and g.published_at <= timezone('utc', now())
    )
    or exists (
      select 1 from public.gallery_media gm
      join public.galleries g on g.id = gm.gallery_id
      where gm.media_id = media_assets.id and g.publication_status = 'published'
        and g.published_at <= timezone('utc', now())
    )
    or exists (
      select 1 from public.partners p
      where p.logo_media_id = media_assets.id and p.is_active and media_assets.usage_target = 'partner_logo'
    )
    or exists (
      select 1 from public.events e
      where e.image_media_id = media_assets.id and e.publication_status = 'published'
        and e.published_at <= timezone('utc', now())
    )
    or exists (select 1 from public.site_settings s where s.singleton and s.favicon_media_id = media_assets.id)
    or exists (
      select 1 from public.homepage_versions hv
      where hv.version_status = 'published'
        and hv.published_at <= timezone('utc', now())
        and (
          (hv.desktop_media_id = media_assets.id and media_assets.usage_target = 'homepage_hero_desktop')
          or (hv.mobile_media_id = media_assets.id and media_assets.usage_target = 'homepage_hero_mobile')
        )
    )
  )
);
drop policy if exists media_admin_insert on public.media_assets;
drop policy if exists media_admin_update on public.media_assets;
drop policy if exists media_admin_delete on public.media_assets;
revoke insert, update on public.media_assets from authenticated;

-- Storage is private. Client writes are disabled by the RLS boundary; Supabase
-- may retain platform-managed table grants. The validated server workflow uses service_role;
-- anonymous reads use private-bucket RLS and approved, live media references.
update storage.buckets
set public = false,
    file_size_limit = 26214400,
    allowed_mime_types = array['image/jpeg', 'image/png', 'image/webp', 'image/avif']
where id in ('club-public', 'club-originals');
drop policy if exists storage_public_variants_read on storage.objects;
create policy storage_public_variants_read on storage.objects
for select to anon
using (
  bucket_id = 'club-public'
  and exists (
    select 1 from public.media_assets m
    where m.bucket_id = 'club-public' and m.object_path = storage.objects.name
  )
);
drop policy if exists storage_media_admin_insert on storage.objects;
drop policy if exists storage_media_admin_update on storage.objects;
drop policy if exists storage_media_admin_delete on storage.objects;
drop policy if exists storage_media_hard_delete on storage.objects;

create or replace function public.admin_register_media_asset(
  p_id uuid,
  p_usage_target text,
  p_original_filename text,
  p_original_mime_type text,
  p_original_object_path text,
  p_object_path text,
  p_size_bytes bigint,
  p_width integer,
  p_height integer,
  p_alt_text text,
  p_source_note text,
  p_rights_holder text,
  p_rights_status text,
  p_rights_confirmed boolean
)
returns uuid
language plpgsql
security definer
set search_path = public, private, auth, storage, pg_temp
as $$
declare actor_id uuid := auth.uid();
begin
  if actor_id is null or not private.has_capability('media.manage') then
    raise exception 'Oprávnění media.manage je vyžadováno.' using errcode = '42501';
  end if;
  if not exists (
    select 1 from public.admin_external_workflows
    where operation_type = 'media_upload' and entity_id = p_id
      and created_by = actor_id and state = 'started'
  ) then
    raise exception 'Upload musí pocházet z aktivního serverového workflow.' using errcode = '42501';
  end if;
  if p_id is null or p_usage_target is null or p_usage_target not in ('homepage_hero_desktop', 'homepage_hero_mobile', 'player_photo', 'partner_logo')
    or p_original_mime_type is null or p_original_mime_type not in ('image/jpeg', 'image/png', 'image/webp', 'image/avif')
    or p_size_bytes is null or p_size_bytes < 1 or p_size_bytes > 26214400
    or p_width is null or p_height is null or p_width < 1 or p_height < 1 or p_width > 20000 or p_height > 20000
    or (p_usage_target = 'homepage_hero_desktop' and (p_width < 1280 or p_height < 560 or p_width <= p_height))
    or (p_usage_target = 'homepage_hero_mobile' and (p_width < 640 or p_height < 800 or p_width > p_height))
    or p_rights_status is null or p_rights_status not in ('unknown', 'approved', 'rejected')
    or (p_rights_status = 'approved' and p_rights_confirmed is not true)
    or nullif(trim(coalesce(p_alt_text, '')), '') is null
    or (p_rights_status = 'approved' and (
      nullif(trim(coalesce(p_source_note, '')), '') is null
      or nullif(trim(coalesce(p_rights_holder, '')), '') is null
    ))
    or p_original_filename is null or char_length(trim(p_original_filename)) not between 1 and 255
    or p_object_path is null or p_original_object_path is null
    or char_length(coalesce(p_alt_text, '')) > 300
    or char_length(coalesce(p_source_note, '')) > 500
    or char_length(coalesce(p_rights_holder, '')) > 180
    or p_object_path <> 'assets/' || p_id::text || '/public.webp'
    or p_original_object_path !~ ('^originals/' || p_id::text || '/source\.(jpg|png|webp|avif)$') then
    raise exception 'Metadata média neprošla validací.' using errcode = '22023';
  end if;
  if not exists (select 1 from storage.objects where bucket_id = 'club-public' and name = p_object_path)
    or not exists (select 1 from storage.objects where bucket_id = 'club-originals' and name = p_original_object_path) then
    raise exception 'Chybí validovaný originál nebo veřejná varianta v soukromém Storage.' using errcode = '23503';
  end if;

  insert into public.media_assets (
    id, bucket_id, object_path, original_object_path, original_filename, original_mime_type,
    usage_target,
    mime_type, size_bytes, width, height, alt_text, source_note,
    rights_status, rights_holder, status, uploaded_by
  ) values (
    p_id, 'club-public', p_object_path, p_original_object_path, p_original_filename, p_original_mime_type,
    p_usage_target,
    'image/webp', p_size_bytes, p_width, p_height, nullif(trim(p_alt_text), ''),
    nullif(trim(p_source_note), ''), p_rights_status, nullif(trim(p_rights_holder), ''),
    'active', actor_id
  );
  return p_id;
end;
$$;
revoke all on function public.admin_register_media_asset(uuid, text, text, text, text, text, bigint, integer, integer, text, text, text, text, boolean)
  from public, anon, authenticated;
grant execute on function public.admin_register_media_asset(uuid, text, text, text, text, text, bigint, integer, integer, text, text, text, text, boolean)
  to authenticated;

create or replace function public.admin_update_media_asset(
  p_media_id uuid,
  p_alt_text text,
  p_source_note text,
  p_rights_holder text,
  p_rights_status text,
  p_rights_confirmed boolean
)
returns boolean
language plpgsql
security definer
set search_path = public, private, auth, pg_temp
as $$
declare affected integer;
begin
  if auth.uid() is null or not private.has_capability('media.manage') then
    raise exception 'Oprávnění media.manage je vyžadováno.' using errcode = '42501';
  end if;
  if p_media_id is null or p_rights_status is null or p_rights_status not in ('unknown', 'approved', 'rejected')
    or (p_rights_status = 'approved' and p_rights_confirmed is not true)
    or nullif(trim(coalesce(p_alt_text, '')), '') is null
    or (p_rights_status = 'approved' and (
      nullif(trim(coalesce(p_source_note, '')), '') is null
      or nullif(trim(coalesce(p_rights_holder, '')), '') is null
    ))
    or char_length(coalesce(p_alt_text, '')) > 300
    or char_length(coalesce(p_source_note, '')) > 500
    or char_length(coalesce(p_rights_holder, '')) > 180 then
    raise exception 'Metadata médií neprošla validací.' using errcode = '22023';
  end if;
  update public.media_assets
  set alt_text = nullif(trim(p_alt_text), ''),
      source_note = nullif(trim(p_source_note), ''),
      rights_holder = nullif(trim(p_rights_holder), ''),
      rights_status = p_rights_status
  where id = p_media_id;
  get diagnostics affected = row_count;
  return affected > 0;
end;
$$;
revoke all on function public.admin_update_media_asset(uuid, text, text, text, text, boolean) from public, anon, authenticated;
grant execute on function public.admin_update_media_asset(uuid, text, text, text, text, boolean) to authenticated;

create or replace function public.admin_archive_media_asset(p_media_id uuid)
returns boolean
language plpgsql
security definer
set search_path = public, private, auth, pg_temp
as $$
declare affected integer;
begin
  if auth.uid() is null or not private.has_capability('media.manage') then
    raise exception 'Oprávnění media.manage je vyžadováno.' using errcode = '42501';
  end if;
  if (select private.media_is_referenced(p_media_id)) then
    raise exception 'Používané médium nejprve nahraďte nebo odpojte.' using errcode = '23503';
  end if;
  update public.media_assets set status = 'archived' where id = p_media_id and status = 'active';
  get diagnostics affected = row_count;
  return affected > 0;
end;
$$;
revoke all on function public.admin_archive_media_asset(uuid) from public, anon, authenticated;
grant execute on function public.admin_archive_media_asset(uuid) to authenticated;

create or replace function public.admin_create_homepage_draft()
returns uuid
language plpgsql
security definer
set search_path = public, private, auth, pg_temp
as $$
declare
  draft_id uuid;
  source_row public.homepage_versions%rowtype;
  actor_id uuid := auth.uid();
begin
  if actor_id is null or not private.has_capability('content.manage') then
    raise exception 'Oprávnění content.manage je vyžadováno.' using errcode = '42501';
  end if;

  perform pg_advisory_xact_lock(hashtext('sparta:homepage-version'));
  select id into draft_id from public.homepage_versions where version_status = 'draft' for update;
  if draft_id is not null then return draft_id; end if;

  select * into source_row
  from public.homepage_versions
  where version_status = 'published'
  order by version_number desc
  limit 1;

  if found then
    insert into public.homepage_versions (
      eyebrow, title, lead, cta_label, cta_href, desktop_media_id,
      mobile_media_id, created_by
    ) values (
      source_row.eyebrow, source_row.title, source_row.lead, source_row.cta_label,
      source_row.cta_href, source_row.desktop_media_id, source_row.mobile_media_id, actor_id
    ) returning id into draft_id;
  else
    insert into public.homepage_versions (created_by)
    values (actor_id) returning id into draft_id;
  end if;
  return draft_id;
end;
$$;
revoke all on function public.admin_create_homepage_draft() from public, anon, authenticated;
grant execute on function public.admin_create_homepage_draft() to authenticated;

create or replace function public.admin_save_homepage_draft(
  p_version_id uuid,
  p_eyebrow text,
  p_title text,
  p_lead text,
  p_cta_label text,
  p_cta_href text,
  p_desktop_media_id uuid,
  p_mobile_media_id uuid
)
returns boolean
language plpgsql
security definer
set search_path = public, private, auth, pg_temp
as $$
declare affected integer;
begin
  if auth.uid() is null or not private.has_capability('content.manage') then
    raise exception 'Oprávnění content.manage je vyžadováno.' using errcode = '42501';
  end if;
  if p_version_id is null
    or p_eyebrow is null or char_length(trim(p_eyebrow)) not between 3 and 80
    or p_title is null or char_length(trim(p_title)) not between 3 and 80
    or p_lead is null or char_length(trim(p_lead)) not between 10 and 300
    or p_cta_label is null or char_length(trim(p_cta_label)) not between 2 and 40
    or p_cta_href is null or p_cta_href not in ('/klub', '/zapasy', '/kontakt', '/tym/a-tym') then
    raise exception 'Texty homepage nebo interní cíl CTA nejsou platné.' using errcode = '22023';
  end if;
  if p_desktop_media_id is not null then
    perform private.assert_approved_media_asset(p_desktop_media_id, 'homepage_hero_desktop');
  end if;
  if p_mobile_media_id is not null then
    perform private.assert_approved_media_asset(p_mobile_media_id, 'homepage_hero_mobile');
  end if;

  update public.homepage_versions
  set eyebrow = trim(p_eyebrow), title = trim(p_title), lead = trim(p_lead),
      cta_label = trim(p_cta_label), cta_href = p_cta_href,
      desktop_media_id = p_desktop_media_id, mobile_media_id = p_mobile_media_id
  where id = p_version_id and version_status = 'draft';
  get diagnostics affected = row_count;
  if affected = 0 and not exists (select 1 from public.homepage_versions where id = p_version_id) then
    raise exception 'Návrh homepage nebyl nalezen.' using errcode = 'P0002';
  end if;
  if exists (select 1 from public.homepage_versions where id = p_version_id and version_status <> 'draft') then
    raise exception 'Publikovaná verze je neměnná; vytvořte nový návrh.' using errcode = '23514';
  end if;
  return affected > 0;
end;
$$;
revoke all on function public.admin_save_homepage_draft(uuid, text, text, text, text, text, uuid, uuid) from public, anon, authenticated;
grant execute on function public.admin_save_homepage_draft(uuid, text, text, text, text, text, uuid, uuid) to authenticated;

create or replace function public.admin_publish_homepage_draft(p_version_id uuid, p_confirmation text)
returns boolean
language plpgsql
security definer
set search_path = public, private, auth, pg_temp
as $$
declare draft_row public.homepage_versions%rowtype;
begin
  if auth.uid() is null or not private.has_capability('content.manage') then
    raise exception 'Oprávnění content.manage je vyžadováno.' using errcode = '42501';
  end if;
  if p_confirmation is distinct from 'PUBLIKOVAT' then
    raise exception 'Publikaci je nutné výslovně potvrdit.' using errcode = '22023';
  end if;
  perform pg_advisory_xact_lock(hashtext('sparta:homepage-version'));
  select * into draft_row from public.homepage_versions
  where id = p_version_id and version_status = 'draft' for update;
  if not found then raise exception 'Aktivní návrh homepage nebyl nalezen.' using errcode = 'P0002'; end if;
  if draft_row.desktop_media_id is null then
    raise exception 'Publikace vyžaduje schválenou desktopovou grafiku.' using errcode = '23514';
  end if;
  perform private.assert_approved_media_asset(draft_row.desktop_media_id, 'homepage_hero_desktop');
  if draft_row.mobile_media_id is not null then
    perform private.assert_approved_media_asset(draft_row.mobile_media_id, 'homepage_hero_mobile');
  end if;

  update public.homepage_versions set version_status = 'archived'
  where version_status = 'published';
  update public.homepage_versions set version_status = 'published', published_at = timezone('utc', now())
  where id = p_version_id and version_status = 'draft';
  return found;
end;
$$;
revoke all on function public.admin_publish_homepage_draft(uuid, text) from public, anon, authenticated;
grant execute on function public.admin_publish_homepage_draft(uuid, text) to authenticated;

create or replace function public.admin_restore_homepage_version(p_version_id uuid)
returns uuid
language plpgsql
security definer
set search_path = public, private, auth, pg_temp
as $$
declare
  source_row public.homepage_versions%rowtype;
  new_id uuid;
  actor_id uuid := auth.uid();
begin
  if actor_id is null or not private.has_capability('content.manage') then
    raise exception 'Oprávnění content.manage je vyžadováno.' using errcode = '42501';
  end if;
  perform pg_advisory_xact_lock(hashtext('sparta:homepage-version'));
  if exists (select 1 from public.homepage_versions where version_status = 'draft') then
    raise exception 'Nejprve dokončete nebo publikujte aktuální návrh.' using errcode = '23514';
  end if;
  select * into source_row from public.homepage_versions
  where id = p_version_id and version_status in ('published', 'archived');
  if not found then raise exception 'Historická verze nebyla nalezena.' using errcode = 'P0002'; end if;
  if source_row.desktop_media_id is null then
    raise exception 'Verzi nelze obnovit, protože její grafika nemá platná schválení práv.' using errcode = '23514';
  end if;
  perform private.assert_approved_media_asset(source_row.desktop_media_id, 'homepage_hero_desktop');
  if source_row.mobile_media_id is not null then
    perform private.assert_approved_media_asset(source_row.mobile_media_id, 'homepage_hero_mobile');
  end if;
  insert into public.homepage_versions (
    eyebrow, title, lead, cta_label, cta_href, desktop_media_id,
    mobile_media_id, restored_from_id, created_by
  ) values (
    source_row.eyebrow, source_row.title, source_row.lead, source_row.cta_label,
    source_row.cta_href, source_row.desktop_media_id, source_row.mobile_media_id,
    source_row.id, actor_id
  ) returning id into new_id;
  return new_id;
end;
$$;
revoke all on function public.admin_restore_homepage_version(uuid) from public, anon, authenticated;
grant execute on function public.admin_restore_homepage_version(uuid) to authenticated;

-- Preserve season identity across linked sporting rows even for direct DML.
create unique index if not exists team_seasons_id_season_unique on public.team_seasons(id, season_id);
create unique index if not exists competition_editions_id_season_unique on public.competition_editions(id, season_id);

alter table public.competition_team_entries add column season_id uuid;
update public.competition_team_entries cte set season_id = ce.season_id
from public.competition_editions ce where ce.id = cte.competition_edition_id;
alter table public.competition_team_entries alter column season_id set not null;
alter table public.competition_team_entries alter column season_id set default gen_random_uuid();
alter table public.competition_team_entries
  add constraint competition_team_entries_edition_season_fkey
    foreign key (competition_edition_id, season_id) references public.competition_editions(id, season_id) on delete cascade,
  add constraint competition_team_entries_team_season_fkey
    foreign key (team_season_id, season_id) references public.team_seasons(id, season_id) on delete restrict;
create unique index competition_team_entries_edition_team_season_unique
  on public.competition_team_entries(competition_edition_id, team_season_id, season_id);

alter table public.matches add column season_id uuid;
update public.matches m set season_id = ce.season_id
from public.competition_editions ce where ce.id = m.competition_edition_id;
alter table public.matches alter column season_id set not null;
alter table public.matches alter column season_id set default gen_random_uuid();
alter table public.matches
  add constraint matches_competition_season_fkey
    foreign key (competition_edition_id, season_id) references public.competition_editions(id, season_id) on delete restrict,
  add constraint matches_team_season_fkey
    foreign key (team_season_id, season_id) references public.team_seasons(id, season_id) on delete restrict,
  add constraint matches_competition_participant_fkey
    foreign key (competition_edition_id, team_season_id, season_id)
    references public.competition_team_entries(competition_edition_id, team_season_id, season_id) on delete restrict;

create or replace function public.set_linked_competition_season()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare edition_season uuid; team_season_season uuid;
begin
  select season_id into edition_season from public.competition_editions where id = new.competition_edition_id;
  if new.team_season_id is not null then
    select season_id into team_season_season from public.team_seasons where id = new.team_season_id;
  end if;
  if edition_season is null or (new.team_season_id is not null and (team_season_season is null or edition_season <> team_season_season)) then
    raise exception 'Tým a soutěž musí patřit do stejné sezony.' using errcode = '23514';
  end if;
  new.season_id := edition_season;
  return new;
end;
$$;
revoke all on function public.set_linked_competition_season() from public, anon, authenticated, service_role;
create trigger competition_team_entries_set_season
before insert or update of competition_edition_id, team_season_id on public.competition_team_entries
for each row execute function public.set_linked_competition_season();
create trigger matches_set_season
before insert or update of competition_edition_id, team_season_id on public.matches
for each row execute function public.set_linked_competition_season();

alter table public.standing_entries add column season_id uuid;
-- Backfill this new relational key without changing the historical content or
-- timestamp. The migration is one transaction; the immutable and timestamp
-- triggers are restored before it commits. The audit trigger stays enabled.
alter table public.standing_entries disable trigger standing_entries_immutable_published;
alter table public.standing_entries disable trigger standing_entries_set_updated_at;
update public.standing_entries se set season_id = ce.season_id
from public.competition_editions ce where ce.id = se.competition_edition_id;
alter table public.standing_entries enable trigger standing_entries_immutable_published;
alter table public.standing_entries enable trigger standing_entries_set_updated_at;
alter table public.standing_entries alter column season_id set not null;
alter table public.standing_entries alter column season_id set default gen_random_uuid();
alter table public.standing_entries
  add constraint standing_entries_edition_season_fkey
    foreign key (competition_edition_id, season_id) references public.competition_editions(id, season_id) on delete cascade,
  add constraint standing_entries_team_season_fkey
    foreign key (team_season_id, season_id) references public.team_seasons(id, season_id) on delete restrict,
  add constraint standing_entries_competition_participant_fkey
    foreign key (competition_edition_id, team_season_id, season_id)
    references public.competition_team_entries(competition_edition_id, team_season_id, season_id) on delete restrict;
alter table public.standing_entries add column is_archived boolean not null default false;
drop index if exists public.standing_entries_snapshot_position_idx;
drop index if exists public.standing_entries_snapshot_internal_team_idx;
drop index if exists public.standing_entries_snapshot_opponent_idx;
create unique index standing_entries_snapshot_position_idx
  on public.standing_entries(snapshot_id, position) where not is_archived;
create unique index standing_entries_snapshot_internal_team_idx
  on public.standing_entries(snapshot_id, team_season_id)
  where team_season_id is not null and not is_archived;
create unique index standing_entries_snapshot_opponent_idx
  on public.standing_entries(snapshot_id, opponent_id)
  where opponent_id is not null and not is_archived;
drop policy if exists standings_public_read on public.standing_entries;
create policy standings_public_read on public.standing_entries
for select to anon using (
  is_public and not is_archived and exists (
    select 1 from public.standing_snapshots s
    where s.id = snapshot_id and s.is_published and not s.is_archived
  )
);
create trigger standing_entries_set_season
before insert or update of competition_edition_id, team_season_id on public.standing_entries
for each row execute function public.set_linked_competition_season();

alter table public.standing_participant_crosswalk add column season_id uuid;
update public.standing_participant_crosswalk c set season_id = ce.season_id
from public.competition_editions ce where ce.id = c.competition_edition_id;
alter table public.standing_participant_crosswalk alter column season_id set not null;
alter table public.standing_participant_crosswalk alter column season_id set default gen_random_uuid();
alter table public.standing_participant_crosswalk
  add constraint standing_crosswalk_edition_season_fkey
    foreign key (competition_edition_id, season_id) references public.competition_editions(id, season_id) on delete cascade,
  add constraint standing_crosswalk_team_season_fkey
    foreign key (team_season_id, season_id) references public.team_seasons(id, season_id) on delete restrict,
  add constraint standing_crosswalk_competition_participant_fkey
    foreign key (competition_edition_id, team_season_id, season_id)
    references public.competition_team_entries(competition_edition_id, team_season_id, season_id) on delete restrict;
create trigger standing_crosswalk_set_season
before insert or update of competition_edition_id, team_season_id on public.standing_participant_crosswalk
for each row execute function public.set_linked_competition_season();

create or replace function public.admin_create_match_for_edition(
  p_slug text,
  p_team_season_id uuid,
  p_competition_edition_id uuid,
  p_opponent_id uuid,
  p_kickoff_at_local timestamp without time zone,
  p_club_side public.club_side,
  p_status public.match_status,
  p_home_score smallint,
  p_away_score smallint,
  p_public_note text,
  p_is_public boolean
)
returns uuid
language plpgsql
security definer
set search_path = public, private, auth, pg_temp
as $$
declare
  target_venue_id uuid;
  new_match_id uuid;
begin
  if auth.uid() is null or not private.has_capability('sports.manage') then
    raise exception 'Oprávnění sports.manage je vyžadováno.' using errcode = '42501';
  end if;
  if p_slug is null or p_slug !~ '^[a-z0-9]+(-[a-z0-9]+)*$'
    or p_team_season_id is null or p_competition_edition_id is null or p_opponent_id is null
    or p_kickoff_at_local is null or p_club_side is null or p_status is null or p_is_public is null
    or (p_public_note is not null and char_length(p_public_note) > 1000)
    or (p_status = 'played' and (p_home_score is null or p_away_score is null))
    or (p_status <> 'played' and (p_home_score is not null or p_away_score is not null))
    or (p_home_score is not null and p_home_score < 0)
    or (p_away_score is not null and p_away_score < 0) then
    raise exception 'Údaje zápasu neprošly validací.' using errcode = '22023';
  end if;
  if not exists (select 1 from public.opponents where id = p_opponent_id and status = 'active') then
    raise exception 'Soupeř nebyl nalezen.' using errcode = 'P0002';
  end if;
  if not exists (
    select 1 from public.competition_team_entries cte
    where cte.team_season_id = p_team_season_id
      and cte.competition_edition_id = p_competition_edition_id
  ) then
    raise exception 'Zvolený tým nepatří do této soutěžní edice.' using errcode = '23514';
  end if;
  if p_club_side = 'home' then
    select id into target_venue_id
    from public.venues
    where slug = 'hriste-sparta-sosnova' and status = 'active';
  end if;
  insert into public.matches (
    slug, team_season_id, opponent_id, competition_edition_id, venue_id,
    kickoff_at, club_side, status, home_score, away_score, public_note, is_public
  ) values (
    p_slug, p_team_season_id, p_opponent_id, p_competition_edition_id,
    target_venue_id, p_kickoff_at_local at time zone 'Europe/Prague', p_club_side,
    p_status, p_home_score, p_away_score, p_public_note, p_is_public
  ) returning id into new_match_id;
  return new_match_id;
end;
$$;
revoke all on function public.admin_create_match_for_edition(text, uuid, uuid, uuid, timestamp without time zone, public.club_side, public.match_status, smallint, smallint, text, boolean)
  from public, anon, authenticated;
grant execute on function public.admin_create_match_for_edition(text, uuid, uuid, uuid, timestamp without time zone, public.club_side, public.match_status, smallint, smallint, text, boolean)
  to authenticated;
revoke all on function public.admin_create_match(text, uuid, timestamp without time zone, public.club_side, public.match_status, smallint, smallint, text)
  from public, anon, authenticated;

create or replace function public.admin_update_match(
  p_match_id uuid,
  p_kickoff_at_local timestamp without time zone,
  p_status public.match_status,
  p_home_score smallint,
  p_away_score smallint,
  p_public_note text,
  p_is_public boolean
)
returns uuid
language plpgsql
security definer
set search_path = public, private, auth, pg_temp
as $$
declare updated_id uuid;
begin
  if auth.uid() is null or not private.has_capability('sports.manage') then
    raise exception 'Oprávnění sports.manage je vyžadováno.' using errcode = '42501';
  end if;
  if p_match_id is null or p_kickoff_at_local is null or p_status is null or p_is_public is null
    or (p_public_note is not null and char_length(p_public_note) > 1000)
    or (p_status = 'played' and (p_home_score is null or p_away_score is null))
    or (p_status <> 'played' and (p_home_score is not null or p_away_score is not null))
    or (p_home_score is not null and p_home_score < 0)
    or (p_away_score is not null and p_away_score < 0) then
    raise exception 'Údaje zápasu neprošly validací.' using errcode = '22023';
  end if;
  update public.matches
  set kickoff_at = p_kickoff_at_local at time zone 'Europe/Prague',
      status = p_status,
      home_score = p_home_score,
      away_score = p_away_score,
      public_note = p_public_note,
      is_public = p_is_public
  where id = p_match_id and not is_archived
  returning id into updated_id;
  if updated_id is null then
    raise exception 'Aktivní zápas nebyl nalezen.' using errcode = 'P0002';
  end if;
  return updated_id;
end;
$$;
revoke all on function public.admin_update_match(uuid, timestamp without time zone, public.match_status, smallint, smallint, text, boolean)
  from public, anon, authenticated;
grant execute on function public.admin_update_match(uuid, timestamp without time zone, public.match_status, smallint, smallint, text, boolean)
  to authenticated;

create or replace function public.admin_set_match_archived(p_match_id uuid, p_is_archived boolean)
returns uuid
language plpgsql
security definer
set search_path = public, private, auth, pg_temp
as $$
declare updated_id uuid;
begin
  if auth.uid() is null or not private.has_capability('sports.manage') then
    raise exception 'Oprávnění sports.manage je vyžadováno.' using errcode = '42501';
  end if;
  if p_match_id is null or p_is_archived is null then
    raise exception 'Chybí zápas nebo jeho archivní stav.' using errcode = '22023';
  end if;
  update public.matches
  set is_archived = p_is_archived,
      is_public = case when p_is_archived then false else false end
  where id = p_match_id and is_archived is distinct from p_is_archived
  returning id into updated_id;
  if updated_id is null then
    if not exists (select 1 from public.matches where id = p_match_id) then
      raise exception 'Zápas nebyl nalezen.' using errcode = 'P0002';
    end if;
    return p_match_id;
  end if;
  return updated_id;
end;
$$;
revoke all on function public.admin_set_match_archived(uuid, boolean) from public, anon, authenticated;
grant execute on function public.admin_set_match_archived(uuid, boolean) to authenticated;

create or replace function public.admin_hard_delete_record(
  p_resource_type text,
  p_resource_id uuid,
  p_confirmation text
)
returns boolean
language plpgsql
security definer
set search_path = public, private, auth, pg_temp
as $$
declare affected integer; target_found boolean;
begin
  if auth.uid() is null or not private.has_capability('hard-delete.execute')
    or not private.is_active_super_admin() then
    raise exception 'Hard delete vyžaduje aktivního Super Admina a capability hard-delete.execute.' using errcode = '42501';
  end if;
  if p_resource_type is null or p_resource_id is null or p_confirmation is distinct from 'SMAZAT NAVŽDY' then
    raise exception 'Chybí typ záznamu, ID nebo potvrzení SMAZAT NAVŽDY.' using errcode = '22023';
  end if;
  if p_resource_type = 'media_assets' then
    raise exception 'Média lze fyzicky odstranit pouze řízeným workflow Storage.' using errcode = '0A000';
  end if;
  if p_resource_type not in (
    'seasons', 'teams', 'players', 'staff_members', 'competitions', 'opponents',
    'venues', 'article_categories', 'partner_tiers', 'team_seasons',
    'player_team_memberships', 'team_staff_memberships', 'competition_editions',
    'competition_team_entries', 'matches', 'standing_entries', 'club_pages',
    'articles', 'galleries', 'partners', 'events', 'redirects',
    'standing_snapshots', 'standing_participant_crosswalk', 'homepage_versions',
    'roles', 'capabilities'
  ) then
    raise exception 'Fyzické odstranění tohoto typu záznamu není podporováno.' using errcode = '22023';
  end if;

  execute format('select true from public.%I where id = $1 for update', p_resource_type)
    into target_found using p_resource_id;
  if target_found is not true then raise exception 'Záznam nebyl nalezen.' using errcode = 'P0002'; end if;

  if p_resource_type = 'standing_entries' and not exists (
    select 1 from public.standing_entries se
    join public.standing_snapshots ss on ss.id = se.snapshot_id
    where se.id = p_resource_id and se.is_archived and not ss.is_published
  ) then
    raise exception 'Odstranit lze pouze archivovaný řádek z nepublikované tabulky.' using errcode = '23514';
  end if;
  if p_resource_type = 'standing_snapshots' and exists (
    select 1 from public.standing_snapshots ss
    where ss.id = p_resource_id and (ss.is_published or exists (
      select 1 from public.standing_entries se where se.snapshot_id = ss.id
    ))
  ) then
    raise exception 'Tabulka s publikovanou nebo navázanou historií musí zůstat zachována.' using errcode = '23514';
  end if;
  if p_resource_type = 'homepage_versions' and exists (
    select 1 from public.homepage_versions where id = p_resource_id and version_status = 'published'
  ) then
    raise exception 'Aktuálně publikovanou verzi homepage nelze fyzicky odstranit.' using errcode = '23514';
  end if;
  if p_resource_type = 'competition_editions' and (
    exists (select 1 from public.competition_team_entries where competition_edition_id = p_resource_id)
    or exists (select 1 from public.standing_snapshots where competition_edition_id = p_resource_id)
    or exists (select 1 from public.standing_participant_crosswalk where competition_edition_id = p_resource_id)
    or exists (select 1 from public.matches where competition_edition_id = p_resource_id)
  ) then
    raise exception 'Edici se sportovní historií nelze fyzicky odstranit.' using errcode = '23514';
  end if;
  if p_resource_type = 'team_seasons' and (
    exists (select 1 from public.competition_team_entries where team_season_id = p_resource_id)
    or exists (select 1 from public.player_team_memberships where team_season_id = p_resource_id)
    or exists (select 1 from public.team_staff_memberships where team_season_id = p_resource_id)
    or exists (select 1 from public.matches where team_season_id = p_resource_id)
    or exists (select 1 from public.standing_entries where team_season_id = p_resource_id)
    or exists (select 1 from public.standing_participant_crosswalk where team_season_id = p_resource_id)
  ) then
    raise exception 'Týmová sezona má navázanou soupisku, vedení nebo soutěžní historii.' using errcode = '23514';
  end if;
  if p_resource_type = 'seasons' and (
    exists (select 1 from public.team_seasons where season_id = p_resource_id)
    or exists (select 1 from public.competition_editions where season_id = p_resource_id)
  ) then
    raise exception 'Sezona s navázanými týmovými nebo soutěžními daty musí zůstat zachována.' using errcode = '23514';
  end if;
  if p_resource_type = 'teams' and exists (select 1 from public.team_seasons where team_id = p_resource_id) then
    raise exception 'Klubový tým s historickými sezonami musí zůstat zachován.' using errcode = '23514';
  end if;
  if p_resource_type = 'players' and exists (select 1 from public.player_team_memberships where player_id = p_resource_id) then
    raise exception 'Hráč s historickým členstvím musí zůstat zachován.' using errcode = '23514';
  end if;
  if p_resource_type = 'staff_members' and exists (select 1 from public.team_staff_memberships where staff_member_id = p_resource_id) then
    raise exception 'Člen vedení s historickou vazbou musí zůstat zachován.' using errcode = '23514';
  end if;
  if p_resource_type = 'competitions' and exists (select 1 from public.competition_editions where competition_id = p_resource_id) then
    raise exception 'Soutěž s edicemi musí zůstat zachována.' using errcode = '23514';
  end if;
  if p_resource_type = 'galleries' and exists (select 1 from public.gallery_media where gallery_id = p_resource_id) then
    raise exception 'Galerie s navázanými médii musí zůstat zachována.' using errcode = '23514';
  end if;
  if p_resource_type = 'matches' and (
    exists (select 1 from public.galleries where match_id = p_resource_id)
    or exists (select 1 from public.articles where match_id = p_resource_id)
  ) then
    raise exception 'Zápas s navázaným článkem nebo galerií musí zůstat zachován.' using errcode = '23514';
  end if;
  if p_resource_type = 'venues' and (
    exists (select 1 from public.matches where venue_id = p_resource_id)
    or exists (select 1 from public.events where venue_id = p_resource_id)
  ) then
    raise exception 'Místo s navázaným zápasem nebo událostí musí zůstat zachováno.' using errcode = '23514';
  end if;
  if p_resource_type = 'opponents' and (
    exists (select 1 from public.matches where opponent_id = p_resource_id)
    or exists (select 1 from public.standing_entries where opponent_id = p_resource_id)
    or exists (select 1 from public.standing_participant_crosswalk where opponent_id = p_resource_id)
  ) then
    raise exception 'Soupeř s navázanou soutěžní historií musí zůstat zachován.' using errcode = '23514';
  end if;
  if p_resource_type = 'article_categories' and exists (
    select 1 from public.articles where category_id = p_resource_id
  ) then
    raise exception 'Kategorie s navázanými články musí zůstat zachována.' using errcode = '23514';
  end if;
  if p_resource_type = 'partner_tiers' and exists (
    select 1 from public.partners where partner_tier_id = p_resource_id
  ) then
    raise exception 'Partnerská úroveň s navázanými profily musí zůstat zachována.' using errcode = '23514';
  end if;
  if p_resource_type = 'articles' and exists (
    select 1 from public.site_settings where featured_article_id = p_resource_id
  ) then
    raise exception 'Článek vybraný v nastavení webu musí zůstat zachován.' using errcode = '23514';
  end if;
  if p_resource_type = 'galleries' and exists (
    select 1 from public.site_settings where featured_gallery_id = p_resource_id
  ) then
    raise exception 'Galerie vybraná v nastavení webu musí zůstat zachována.' using errcode = '23514';
  end if;
  if p_resource_type = 'roles' and (
    exists (select 1 from public.user_roles where role_id = p_resource_id)
    or exists (select 1 from public.role_capabilities where role_id = p_resource_id)
  ) then
    raise exception 'Role s přiřazenými správci nebo capability musí zůstat zachována.' using errcode = '23514';
  end if;
  if p_resource_type = 'capabilities' and exists (select 1 from public.role_capabilities where capability_id = p_resource_id) then
    raise exception 'Capability přiřazená roli musí zůstat zachována.' using errcode = '23514';
  end if;

  execute format('delete from public.%I where id = $1', p_resource_type) using p_resource_id;
  get diagnostics affected = row_count;
  if affected = 0 then raise exception 'Záznam nebyl nalezen.' using errcode = 'P0002'; end if;
  return true;
end;
$$;
revoke all on function public.admin_hard_delete_record(text, uuid, text) from public, anon, authenticated;
grant execute on function public.admin_hard_delete_record(text, uuid, text) to authenticated;

-- service_role is a trusted server credential, but application routes must use
-- the authenticated, capability-checked hard-delete RPC. Keep broad server
-- reads/writes where existing workflows need them while removing direct SQL
-- DELETE and TRUNCATE from every application entity, including durable
-- external workflows. TRUNCATE bypasses row-level policies and audit triggers.
do $$
declare table_name text;
begin
  foreach table_name in array array[
    'media_assets', 'seasons', 'teams', 'players', 'staff_members',
    'competitions', 'opponents', 'venues', 'article_categories', 'partner_tiers',
    'team_seasons', 'player_team_memberships', 'team_staff_memberships',
    'competition_editions', 'competition_team_entries', 'matches', 'standing_entries',
    'club_pages', 'articles', 'galleries', 'gallery_media', 'partners', 'events',
    'site_settings', 'redirects', 'profiles', 'roles', 'capabilities',
    'role_capabilities', 'user_roles', 'data_import_batches', 'standing_snapshots',
    'standing_participant_crosswalk', 'homepage_versions', 'admin_external_workflows'
  ]
  loop
    execute format('revoke delete, truncate on public.%I from service_role', table_name);
  end loop;
end;
$$;

-- Audit rows are produced only by transaction-coupled SECURITY DEFINER
-- triggers. The server API key cannot forge entries, alter history, or TRUNCATE.
revoke insert, update, delete, truncate on public.audit_log from service_role;

-- A manual standings table must be able to start with an empty draft when no
-- non-archived snapshot exists for the edition. Existing active versions are
-- edited through their draft or a clone of the published snapshot. The source batch is explicitly marked as an
-- unverified administrative draft; no rows or public state are created here.
-- Both inserts use the normal transaction-coupled audit triggers, so a failed
-- audit leaves neither the batch nor the draft behind.
create or replace function public.admin_create_initial_standing_snapshot(
  p_competition_edition_id uuid
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  new_batch_id uuid;
  new_snapshot_id uuid;
begin
  if auth.uid() is null or not private.has_capability('sports.manage') then
    raise exception 'insufficient privilege' using errcode = '42501';
  end if;
  if p_competition_edition_id is null or not exists (
    select 1
    from public.competition_editions
    where id = p_competition_edition_id
  ) then
    raise exception 'competition edition not found' using errcode = 'P0002';
  end if;

  perform pg_catalog.pg_advisory_xact_lock(
    pg_catalog.hashtextextended('admin-standing-initial:' || p_competition_edition_id::text, 0)
  );
  if exists (
    select 1
    from public.standing_snapshots s
    where s.competition_edition_id = p_competition_edition_id
      and not s.is_archived
  ) then
    raise exception 'An active standings snapshot already exists for this competition edition.'
      using errcode = '23505';
  end if;

  insert into public.data_import_batches (
    source_key,
    source_file_name,
    source_sha256,
    provenance,
    review_status,
    independently_verified,
    live_synchronized,
    imported_by
  ) values (
    'admin-standing-draft-' || gen_random_uuid()::text,
    'Ruční administrativní koncept',
    null,
    'Prázdný pracovní koncept historické tabulky pro soutěžní edici '
      || p_competition_edition_id::text
      || '. Neobsahuje ověřené řádky; před publikací doplňte pouze ověřené údaje.',
    'admin_edit',
    false,
    false,
    auth.uid()
  ) returning id into new_batch_id;

  insert into public.standing_snapshots (
    competition_edition_id,
    import_batch_id,
    contract_version,
    is_published,
    is_archived
  ) values (
    p_competition_edition_id,
    new_batch_id,
    1,
    false,
    false
  ) returning id into new_snapshot_id;

  return new_snapshot_id;
end;
$$;
revoke all on function public.admin_create_initial_standing_snapshot(uuid) from public, anon, authenticated;
grant execute on function public.admin_create_initial_standing_snapshot(uuid) to authenticated;

commit;
