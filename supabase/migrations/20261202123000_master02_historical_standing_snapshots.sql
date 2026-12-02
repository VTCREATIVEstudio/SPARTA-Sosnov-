begin;

create table public.data_import_batches (
  id uuid primary key default gen_random_uuid(),
  source_key text not null unique check (char_length(source_key) between 8 and 220),
  source_file_name text not null check (char_length(source_file_name) between 1 and 255),
  source_sha256 text check (source_sha256 is null or source_sha256 ~ '^[0-9a-f]{64}$'),
  source_captured_at_local timestamp without time zone,
  source_timezone text,
  provenance text not null check (char_length(provenance) between 1 and 4000),
  review_status text not null check (review_status in ('owner_approved', 'legacy_unknown', 'admin_edit')),
  independently_verified boolean not null default false,
  live_synchronized boolean not null default false,
  imported_at timestamp with time zone not null default now(),
  imported_by uuid references public.profiles(id) on delete set null,
  created_at timestamp with time zone not null default now(),
  check (source_timezone is null or char_length(source_timezone) between 1 and 80),
  check (review_status <> 'legacy_unknown' or source_sha256 is null),
  unique (source_sha256, source_file_name)
);

create table public.standing_snapshots (
  id uuid primary key default gen_random_uuid(),
  competition_edition_id uuid not null references public.competition_editions(id) on delete cascade,
  import_batch_id uuid not null references public.data_import_batches(id) on delete restrict,
  contract_version smallint not null default 1 check (contract_version > 0),
  is_published boolean not null default false,
  is_archived boolean not null default false,
  created_at timestamp with time zone not null default now(),
  updated_at timestamp with time zone not null default now(),
  unique (competition_edition_id, import_batch_id, contract_version),
  unique (id, competition_edition_id)
);

alter table public.standing_entries
  add column snapshot_id uuid;

-- Preserve any pre-existing rows as one explicitly unknown legacy snapshot per edition.
insert into public.data_import_batches (
  source_key, source_file_name, source_sha256, provenance, review_status,
  independently_verified, live_synchronized
)
select
  'legacy-standing-entries-' || competition_edition_id::text,
  'UNKNOWN legacy standing_entries',
  null,
  'Legacy rows present before MASTER 02 snapshot versioning. Original source and capture time are unknown.',
  'legacy_unknown', false, false
from public.standing_entries
group by competition_edition_id
on conflict (source_key) do nothing;

insert into public.standing_snapshots (competition_edition_id, import_batch_id, is_published)
select
  e.competition_edition_id,
  b.id,
  bool_or(e.is_public)
from public.standing_entries e
join public.data_import_batches b
  on b.source_key = 'legacy-standing-entries-' || e.competition_edition_id::text
group by e.competition_edition_id, b.id
on conflict (competition_edition_id, import_batch_id, contract_version) do nothing;

update public.standing_entries e
set snapshot_id = s.id
from public.standing_snapshots s
where s.competition_edition_id = e.competition_edition_id
  and s.import_batch_id = (
    select b.id from public.data_import_batches b
    where b.source_key = 'legacy-standing-entries-' || e.competition_edition_id::text
  );

alter table public.standing_entries
  alter column snapshot_id set not null,
  add constraint standing_entries_snapshot_edition_fkey
    foreign key (snapshot_id, competition_edition_id)
    references public.standing_snapshots(id, competition_edition_id) on delete cascade;

alter table public.standing_entries
  drop constraint standing_entries_competition_edition_id_position_key;
drop index if exists public.standings_edition_position_idx;
drop index if exists public.standing_entries_internal_team_idx;
drop index if exists public.standing_entries_opponent_idx;

create unique index standing_entries_snapshot_position_idx
  on public.standing_entries(snapshot_id, position);
create unique index standing_entries_snapshot_internal_team_idx
  on public.standing_entries(snapshot_id, team_season_id)
  where team_season_id is not null;
create unique index standing_entries_snapshot_opponent_idx
  on public.standing_entries(snapshot_id, opponent_id)
  where opponent_id is not null;
create index standing_snapshots_edition_created_idx
  on public.standing_snapshots(competition_edition_id, created_at desc);
create unique index standing_snapshots_one_published_per_edition_idx
  on public.standing_snapshots(competition_edition_id)
  where is_published;

create table public.standing_participant_crosswalk (
  id uuid primary key default gen_random_uuid(),
  competition_edition_id uuid not null references public.competition_editions(id) on delete cascade,
  source_name text not null check (char_length(source_name) between 2 and 180),
  normalized_source_name text not null check (normalized_source_name = lower(trim(normalized_source_name))),
  team_season_id uuid references public.team_seasons(id) on delete restrict,
  opponent_id uuid references public.opponents(id) on delete restrict,
  match_method text not null check (match_method in ('exact', 'unique_alias', 'internal_created', 'ambiguous', 'unresolved')),
  decision_note text not null check (char_length(decision_note) between 1 and 1000),
  created_at timestamp with time zone not null default now(),
  updated_at timestamp with time zone not null default now(),
  unique (competition_edition_id, normalized_source_name),
  check (
    (match_method in ('exact', 'unique_alias', 'internal_created') and num_nonnulls(team_season_id, opponent_id) = 1)
    or
    (match_method in ('ambiguous', 'unresolved') and team_season_id is null and opponent_id is null)
  )
);
create unique index standing_crosswalk_team_target_idx
  on public.standing_participant_crosswalk(competition_edition_id, team_season_id)
  where team_season_id is not null;
create unique index standing_crosswalk_opponent_target_idx
  on public.standing_participant_crosswalk(competition_edition_id, opponent_id)
  where opponent_id is not null;

alter table public.matches
  add column import_batch_id uuid references public.data_import_batches(id) on delete set null;
alter table public.player_team_memberships
  add column import_batch_id uuid references public.data_import_batches(id) on delete set null;
alter table public.partners
  add column import_batch_id uuid references public.data_import_batches(id) on delete set null;

create trigger standing_snapshots_set_updated_at
  before update on public.standing_snapshots
  for each row execute function public.set_updated_at();
create trigger standing_crosswalk_set_updated_at
  before update on public.standing_participant_crosswalk
  for each row execute function public.set_updated_at();

alter table public.data_import_batches enable row level security;
alter table public.standing_snapshots enable row level security;
alter table public.standing_participant_crosswalk enable row level security;

revoke all privileges on table public.data_import_batches,
  public.standing_snapshots, public.standing_participant_crosswalk
  from public, anon, authenticated;
grant select on table public.data_import_batches to authenticated;
grant select on table public.standing_snapshots to authenticated;
grant update (is_published, is_archived) on table public.standing_snapshots to authenticated;
grant select, insert, update, delete on table public.standing_participant_crosswalk to authenticated;
grant all privileges on table public.data_import_batches,
  public.standing_snapshots, public.standing_participant_crosswalk to service_role;
grant select on table public.standing_snapshots to anon;

-- Preserve the exact public partner URLs already rendered by the site; the admin can now edit them in DB.
update public.partners
set website_url = case slug
  when 'avej-vending' then 'https://www.avejvending.cz/'
  when 'obec-sosnova' then 'https://www.sosnova.org/'
  else website_url
end
where slug in ('avej-vending', 'obec-sosnova') and website_url is null;

create policy import_batches_admin_read on public.data_import_batches
for select to authenticated
using (
  (select private.has_capability('sports.read'))
  or (select private.has_capability('sports.manage'))
  or (select private.has_capability('content.read'))
  or (select private.has_capability('partners.manage'))
);

create policy standing_snapshots_public_read on public.standing_snapshots
for select to anon using (is_published and not is_archived);
create policy standing_snapshots_admin_read on public.standing_snapshots
for select to authenticated
using ((select private.has_capability('sports.read')) or (select private.has_capability('sports.manage')));
create policy standing_snapshots_admin_update on public.standing_snapshots
for update to authenticated
using ((select private.has_capability('sports.manage')))
with check ((select private.has_capability('sports.manage')));

create policy standing_crosswalk_admin_read on public.standing_participant_crosswalk
for select to authenticated
using ((select private.has_capability('sports.read')) or (select private.has_capability('sports.manage')));
create policy standing_crosswalk_admin_insert on public.standing_participant_crosswalk
for insert to authenticated with check ((select private.has_capability('sports.manage')));
create policy standing_crosswalk_admin_update on public.standing_participant_crosswalk
for update to authenticated
using ((select private.has_capability('sports.manage')))
with check ((select private.has_capability('sports.manage')));
create policy standing_crosswalk_admin_delete on public.standing_participant_crosswalk
for delete to authenticated using ((select private.has_capability('sports.manage')));

drop policy partners_admin_read on public.partners;
create policy partners_admin_read on public.partners
for select to authenticated
using ((select private.has_capability('content.read')) or (select private.has_capability('partners.manage')));
drop policy partner_tiers_admin_read on public.partner_tiers;
create policy partner_tiers_admin_read on public.partner_tiers
for select to authenticated
using ((select private.has_capability('content.read')) or (select private.has_capability('partners.manage')));

drop policy standings_public_read on public.standing_entries;
create policy standings_public_read on public.standing_entries
for select to anon
using (
  is_public and exists (
    select 1 from public.standing_snapshots s
    where s.id = snapshot_id and s.is_published and not s.is_archived
  )
);

-- The recovered production role cannot CREATE in private. Keep this internal
-- trigger helper in public with an empty search_path and revoke client EXECUTE
-- below so the migration remains compatible with that owner/ACL baseline.
create function public.guard_published_standing_entry_mutation()
returns trigger
language plpgsql
set search_path = ''
as $$
declare guarded_snapshot_id uuid;
begin
  guarded_snapshot_id := case when tg_op = 'DELETE' then old.snapshot_id else new.snapshot_id end;
  if exists (
    select 1 from public.standing_snapshots s
    where s.id = guarded_snapshot_id and s.is_published
  ) then
    raise exception 'published standing snapshots are immutable; clone the snapshot before editing'
      using errcode = '55000';
  end if;
  if tg_op = 'UPDATE' and exists (
    select 1 from public.standing_snapshots s
    where s.id = old.snapshot_id and s.is_published
  ) then
    raise exception 'published standing snapshots are immutable; clone the snapshot before editing'
      using errcode = '55000';
  end if;
  if tg_op = 'DELETE' then
    return old;
  end if;
  return new;
end;
$$;

create trigger standing_entries_immutable_published
  before insert or update or delete on public.standing_entries
  for each row execute function public.guard_published_standing_entry_mutation();

create function public.clone_standing_snapshot(p_snapshot_id uuid)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  source_snapshot public.standing_snapshots%rowtype;
  new_batch_id uuid;
  new_snapshot_id uuid;
begin
  if not (select private.has_capability('sports.manage')) then
    raise exception 'insufficient privilege' using errcode = '42501';
  end if;

  select * into source_snapshot
  from public.standing_snapshots
  where id = p_snapshot_id and not is_archived
  for update;
  if source_snapshot.id is null then
    raise exception 'standing snapshot not found' using errcode = 'P0002';
  end if;
  if not exists (select 1 from public.standing_entries where snapshot_id = p_snapshot_id) then
    raise exception 'empty standing snapshot cannot be cloned' using errcode = '23514';
  end if;

  insert into public.data_import_batches (
    source_key, source_file_name, source_sha256, provenance, review_status,
    independently_verified, live_synchronized, imported_by
  ) values (
    'admin-edit-' || gen_random_uuid()::text,
    'Manual administration edit',
    null,
    'Admin-edit clone of standing snapshot ' || p_snapshot_id::text || '. Historical source evidence is retained on the prior snapshot; this edited copy is not independently verified or live synchronized.',
    'admin_edit', false, false, auth.uid()
  ) returning id into new_batch_id;

  insert into public.standing_snapshots (competition_edition_id, import_batch_id, contract_version)
  values (source_snapshot.competition_edition_id, new_batch_id, source_snapshot.contract_version)
  returning id into new_snapshot_id;

  insert into public.standing_entries (
    snapshot_id, competition_edition_id, team_season_id, opponent_id,
    position, played, won, drawn, lost, goals_for, goals_against, points, is_public
  )
  select
    new_snapshot_id, competition_edition_id, team_season_id, opponent_id,
    position, played, won, drawn, lost, goals_for, goals_against, points, is_public
  from public.standing_entries
  where snapshot_id = p_snapshot_id;

  return new_snapshot_id;
end;
$$;

revoke all privileges on function public.guard_published_standing_entry_mutation()
  from public, anon, authenticated, service_role;
revoke all privileges on function public.clone_standing_snapshot(uuid)
  from public, anon, authenticated, service_role;
grant execute on function public.clone_standing_snapshot(uuid) to authenticated;

create or replace function public.publish_standing_snapshot(p_snapshot_id uuid)
returns void
language plpgsql
set search_path = ''
as $$
declare target_edition_id uuid;
begin
  if not (select private.has_capability('sports.manage')) then
    raise exception 'insufficient privilege' using errcode = '42501';
  end if;

  select competition_edition_id into target_edition_id
  from public.standing_snapshots
  where id = p_snapshot_id
  for update;

  if target_edition_id is null then
    raise exception 'standing snapshot not found' using errcode = 'P0002';
  end if;
  if exists (select 1 from public.standing_snapshots where id = p_snapshot_id and is_archived) then
    raise exception 'archived standing snapshot cannot be published' using errcode = '23514';
  end if;
  if not exists (select 1 from public.standing_entries where snapshot_id = p_snapshot_id) then
    raise exception 'empty standing snapshot cannot be published' using errcode = '23514';
  end if;

  update public.standing_snapshots
  set is_published = false
  where competition_edition_id = target_edition_id and is_published and id <> p_snapshot_id;

  update public.standing_snapshots
  set is_published = true
  where id = p_snapshot_id;
end;
$$;

create function public.admin_create_roster_player(
  p_first_name text,
  p_last_name text,
  p_display_name text,
  p_slug text,
  p_team_season_id uuid,
  p_jersey_number smallint,
  p_position public.player_position,
  p_display_order integer,
  p_is_captain boolean
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare new_player_id uuid; new_membership_id uuid;
begin
  if not (select private.has_capability('sports.manage')) then
    raise exception 'insufficient privilege' using errcode = '42501';
  end if;
  if p_first_name is null or char_length(trim(p_first_name)) not between 1 and 80
     or p_last_name is null or char_length(trim(p_last_name)) not between 1 and 80
     or p_display_name is null or char_length(trim(p_display_name)) not between 2 and 160
     or p_slug is null or p_slug !~ '^[a-z0-9]+(-[a-z0-9]+)*$'
     or p_display_order is null or p_display_order < 0 then
    raise exception 'invalid roster input' using errcode = '22023';
  end if;
  if not exists (select 1 from public.team_seasons where id = p_team_season_id and is_active) then
    raise exception 'team season not found' using errcode = 'P0002';
  end if;

  insert into public.players (first_name, last_name, display_name, slug, publication_status)
  values (trim(p_first_name), trim(p_last_name), trim(p_display_name), p_slug, 'published')
  returning id into new_player_id;

  insert into public.player_team_memberships (
    player_id, team_season_id, jersey_number, position, is_captain,
    display_order, status
  ) values (
    new_player_id, p_team_season_id, p_jersey_number, p_position, p_is_captain,
    p_display_order, 'active'
  ) returning id into new_membership_id;

  return new_membership_id;
end;
$$;

create function public.admin_update_roster_membership(
  p_membership_id uuid,
  p_display_name text,
  p_jersey_number smallint,
  p_position public.player_position,
  p_display_order integer,
  p_is_captain boolean,
  p_is_active boolean
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare target_player_id uuid;
begin
  if not (select private.has_capability('sports.manage')) then
    raise exception 'insufficient privilege' using errcode = '42501';
  end if;
  if p_display_name is null or char_length(trim(p_display_name)) not between 2 and 160
     or p_display_order is null or p_display_order < 0 then
    raise exception 'invalid roster input' using errcode = '22023';
  end if;

  select player_id into target_player_id
  from public.player_team_memberships
  where id = p_membership_id
  for update;
  if target_player_id is null then
    raise exception 'roster membership not found' using errcode = 'P0002';
  end if;

  update public.players
  set display_name = trim(p_display_name)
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

create function public.admin_create_match(
  p_slug text,
  p_opponent_id uuid,
  p_kickoff_at_local timestamp without time zone,
  p_club_side public.club_side,
  p_status public.match_status,
  p_home_score smallint,
  p_away_score smallint,
  p_public_note text
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  target_team_season_id uuid;
  target_competition_edition_id uuid;
  target_venue_id uuid;
  edition_count integer;
  new_match_id uuid;
begin
  if not (select private.has_capability('sports.manage')) then
    raise exception 'insufficient privilege' using errcode = '42501';
  end if;
  if p_slug is null or p_slug !~ '^[a-z0-9]+(-[a-z0-9]+)*$'
     or p_kickoff_at_local is null
     or (p_public_note is not null and char_length(p_public_note) > 1000) then
    raise exception 'invalid match input' using errcode = '22023';
  end if;
  if not exists (select 1 from public.opponents where id = p_opponent_id and status = 'active') then
    raise exception 'opponent not found' using errcode = 'P0002';
  end if;

  select count(*) into edition_count
  from public.team_seasons ts
  join public.teams t on t.id = ts.team_id
  join public.seasons s on s.id = ts.season_id
  join public.competition_team_entries cte on cte.team_season_id = ts.id
  join public.competition_editions ce on ce.id = cte.competition_edition_id
  where t.slug = 'a-tym' and s.slug = '2026-27'
    and ts.is_active and ce.status = 'active';
  if edition_count <> 1 then
    raise exception 'active A-team competition edition is not unique' using errcode = '23514';
  end if;
  select ts.id, ce.id into target_team_season_id, target_competition_edition_id
  from public.team_seasons ts
  join public.teams t on t.id = ts.team_id
  join public.seasons s on s.id = ts.season_id
  join public.competition_team_entries cte on cte.team_season_id = ts.id
  join public.competition_editions ce on ce.id = cte.competition_edition_id
  where t.slug = 'a-tym' and s.slug = '2026-27'
    and ts.is_active and ce.status = 'active';

  if p_club_side = 'home' then
    select id into target_venue_id
    from public.venues
    where slug = 'hriste-sparta-sosnova' and status = 'active';
  end if;
  insert into public.matches (
    slug, team_season_id, opponent_id, competition_edition_id, venue_id,
    kickoff_at, club_side, status, home_score, away_score, public_note, is_public
  ) values (
    p_slug, target_team_season_id, p_opponent_id, target_competition_edition_id,
    target_venue_id, p_kickoff_at_local at time zone 'Europe/Prague', p_club_side,
    p_status, p_home_score, p_away_score, p_public_note, true
  ) returning id into new_match_id;
  return new_match_id;
end;
$$;

create function public.admin_update_match(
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
set search_path = ''
as $$
declare updated_match_id uuid;
begin
  if not (select private.has_capability('sports.manage')) then
    raise exception 'insufficient privilege' using errcode = '42501';
  end if;
  if p_kickoff_at_local is null or p_is_public is null
     or (p_public_note is not null and char_length(p_public_note) > 1000) then
    raise exception 'invalid match input' using errcode = '22023';
  end if;
  update public.matches
  set kickoff_at = p_kickoff_at_local at time zone 'Europe/Prague',
      status = p_status,
      home_score = p_home_score,
      away_score = p_away_score,
      public_note = p_public_note,
      is_public = p_is_public
  where id = p_match_id
  returning id into updated_match_id;
  if updated_match_id is null then
    raise exception 'match not found' using errcode = 'P0002';
  end if;
  return updated_match_id;
end;
$$;

revoke all privileges on function public.publish_standing_snapshot(uuid)
  from public, anon, authenticated, service_role;
grant execute on function public.publish_standing_snapshot(uuid) to authenticated;
revoke all privileges on function public.admin_create_roster_player(text, text, text, text, uuid, smallint, public.player_position, integer, boolean)
  from public, anon, authenticated, service_role;
revoke all privileges on function public.admin_update_roster_membership(uuid, text, smallint, public.player_position, integer, boolean, boolean)
  from public, anon, authenticated, service_role;
grant execute on function public.admin_create_roster_player(text, text, text, text, uuid, smallint, public.player_position, integer, boolean) to authenticated;
grant execute on function public.admin_update_roster_membership(uuid, text, smallint, public.player_position, integer, boolean, boolean) to authenticated;
revoke all privileges on function public.admin_create_match(text, uuid, timestamp without time zone, public.club_side, public.match_status, smallint, smallint, text)
  from public, anon, authenticated, service_role;
revoke all privileges on function public.admin_update_match(uuid, timestamp without time zone, public.match_status, smallint, smallint, text, boolean)
  from public, anon, authenticated, service_role;
grant execute on function public.admin_create_match(text, uuid, timestamp without time zone, public.club_side, public.match_status, smallint, smallint, text) to authenticated;
grant execute on function public.admin_update_match(uuid, timestamp without time zone, public.match_status, smallint, smallint, text, boolean) to authenticated;

commit;
