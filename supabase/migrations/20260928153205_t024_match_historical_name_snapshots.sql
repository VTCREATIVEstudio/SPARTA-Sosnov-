begin;

alter table public.matches
  add column team_name_snapshot text,
  add column opponent_name_snapshot text,
  add column season_name_snapshot text,
  add column competition_name_snapshot text;

-- The existing foreign keys make the source path unique. Fail the migration
-- with the affected match IDs if that invariant is not true in a target DB.
do $$
declare
  missing_sources text;
begin
  select string_agg(m.id::text, ', ' order by m.id::text)
  into missing_sources
  from public.matches as m
  left join public.team_seasons as ts on ts.id = m.team_season_id
  left join public.teams as t on t.id = ts.team_id
  left join public.opponents as o on o.id = m.opponent_id
  left join public.competition_editions as ce on ce.id = m.competition_edition_id
  left join public.seasons as s on s.id = ce.season_id
  where ts.id is null or t.id is null or o.id is null or ce.id is null or s.id is null;

  if missing_sources is not null then
    raise exception 'T024 snapshot backfill lacks authoritative relations for matches: %', missing_sources;
  end if;
end;
$$;

-- Backfill captures the best currently available authoritative labels. It
-- cannot reconstruct names overwritten before this migration existed.
update public.matches as m
set team_name_snapshot = (
      select coalesce(nullif(btrim(ts.name_override), ''), t.name)
      from public.team_seasons as ts
      join public.teams as t on t.id = ts.team_id
      where ts.id = m.team_season_id
    ),
    opponent_name_snapshot = (
      select o.name from public.opponents as o where o.id = m.opponent_id
    ),
    season_name_snapshot = (
      select s.name
      from public.competition_editions as ce
      join public.seasons as s on s.id = ce.season_id
      where ce.id = m.competition_edition_id
    ),
    competition_name_snapshot = (
      select ce.display_name
      from public.competition_editions as ce
      where ce.id = m.competition_edition_id
    );

alter table public.matches
  alter column team_name_snapshot set not null,
  alter column opponent_name_snapshot set not null,
  alter column season_name_snapshot set not null,
  alter column competition_name_snapshot set not null;

create function public.set_match_name_snapshots()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if pg_trigger_depth() = 0 then
    raise exception 'Match name snapshots are managed by the database';
  end if;

  if tg_op = 'UPDATE' and old.status in ('played', 'cancelled', 'abandoned') then
    if new.status not in ('played', 'cancelled', 'abandoned') then
      raise exception 'A terminal historical match cannot return to a mutable status';
    end if;

    if new.team_name_snapshot is distinct from old.team_name_snapshot
      or new.opponent_name_snapshot is distinct from old.opponent_name_snapshot
      or new.season_name_snapshot is distinct from old.season_name_snapshot
      or new.competition_name_snapshot is distinct from old.competition_name_snapshot then
      raise exception 'Terminal historical match name snapshots are immutable';
    end if;

    if new.team_season_id is distinct from old.team_season_id
      or new.opponent_id is distinct from old.opponent_id
      or new.competition_edition_id is distinct from old.competition_edition_id
      or new.club_side is distinct from old.club_side then
      raise exception 'Terminal historical match relationships and club side are immutable';
    end if;

    return new;
  end if;

  select coalesce(nullif(btrim(ts.name_override), ''), t.name), o.name, s.name, ce.display_name
  into new.team_name_snapshot,
       new.opponent_name_snapshot,
       new.season_name_snapshot,
       new.competition_name_snapshot
  from public.team_seasons as ts
  join public.teams as t on t.id = ts.team_id
  join public.opponents as o on o.id = new.opponent_id
  join public.competition_editions as ce on ce.id = new.competition_edition_id
  join public.seasons as s on s.id = ce.season_id
  where ts.id = new.team_season_id;

  if not found then
    raise exception 'Match name snapshots require all authoritative relations';
  end if;

  return new;
end;
$$;

revoke all on function public.set_match_name_snapshots() from public, anon, authenticated;
create trigger matches_set_name_snapshots
before insert or update on public.matches
for each row execute function public.set_match_name_snapshots();

create or replace function public.get_public_matches(
  p_match_slug text default null,
  p_status public.match_status default null,
  p_team_season_id uuid default null,
  p_competition_edition_id uuid default null,
  p_from timestamptz default null,
  p_to timestamptz default null,
  p_sort_direction text default 'desc',
  p_page_size integer default 20,
  p_offset integer default 0
)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  with matched as materialized (
    select
      m.id,
      m.slug,
      m.kickoff_at,
      m.club_side,
      m.status,
      m.home_score,
      m.away_score,
      m.halftime_home_score,
      m.halftime_away_score,
      m.public_note,
      ts.id as team_season_id,
      m.team_name_snapshot,
      t.id as team_id,
      t.slug as team_slug,
      (
        t.status = 'active'
        and exists (
          select 1
          from public.team_seasons as active_team_season
          join public.seasons as active_season on active_season.id = active_team_season.season_id
          where active_team_season.team_id = t.id
            and active_team_season.is_active
            and active_season.is_current
            and active_season.status = 'active'
        )
      ) as team_is_publicly_linkable,
      o.id as opponent_id,
      m.opponent_name_snapshot,
      ce.id as competition_edition_id,
      m.competition_name_snapshot,
      m.season_name_snapshot,
      s.slug as season_slug,
      v.id as venue_id,
      v.name as venue_name,
      v.city as venue_city
    from public.matches as m
    join public.team_seasons as ts on ts.id = m.team_season_id
    join public.teams as t on t.id = ts.team_id
    join public.opponents as o on o.id = m.opponent_id
    join public.competition_editions as ce on ce.id = m.competition_edition_id
    left join public.seasons as s on s.id = ce.season_id
    left join public.venues as v on v.id = m.venue_id
    where m.is_public
      and (p_match_slug is null or m.slug = p_match_slug)
      and (p_status is null or m.status = p_status)
      and (p_team_season_id is null or m.team_season_id = p_team_season_id)
      and (p_competition_edition_id is null or m.competition_edition_id = p_competition_edition_id)
      and (p_from is null or m.kickoff_at >= p_from)
      and (p_to is null or m.kickoff_at <= p_to)
  ),
  page_rows as (
    select *
    from matched
    order by
      case when p_sort_direction = 'asc' then kickoff_at end asc,
      case when p_sort_direction = 'desc' then kickoff_at end desc,
      id asc
    limit least(greatest(coalesce(p_page_size, 20), 1), 100)
    offset least(greatest(coalesce(p_offset, 0), 0), 1000000)
  )
  select jsonb_build_object(
    'items', coalesce(
      (select jsonb_agg(to_jsonb(row_data) order by
        case when p_sort_direction = 'asc' then row_data.kickoff_at end asc,
        case when p_sort_direction = 'desc' then row_data.kickoff_at end desc,
        row_data.id asc
      ) from page_rows as row_data),
      '[]'::jsonb
    ),
    'total', (select count(*) from matched)
  );
$$;

revoke all on function public.get_public_matches(
  text, public.match_status, uuid, uuid, timestamptz, timestamptz, text, integer, integer
) from public, anon, authenticated;
grant execute on function public.get_public_matches(
  text, public.match_status, uuid, uuid, timestamptz, timestamptz, text, integer, integer
) to anon;
comment on function public.get_public_matches(
  text, public.match_status, uuid, uuid, timestamptz, timestamptz, text, integer, integer
) is 'Bounded anonymous read contract using immutable terminal match name snapshots.';

commit;
