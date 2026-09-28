begin;

-- Match slugs share the /zapasy/[match-slug] namespace with static routes.
-- Preserve every existing match before reserving the archive path. The UUID
-- suffix makes the replacement stable and unique among match IDs; the loop
-- also handles a preexisting user slug that happens to equal that candidate.
do $$
declare
  conflicting_match record;
  base_slug text;
  candidate_slug text;
  suffix integer;
begin
  for conflicting_match in
    select id
    from public.matches
    where slug = 'archiv'
  loop
    base_slug := 'zapas-' || replace(conflicting_match.id::text, '-', '');
    candidate_slug := base_slug;
    suffix := 0;

    while exists (
      select 1
      from public.matches
      where slug = candidate_slug
        and id <> conflicting_match.id
    ) loop
      suffix := suffix + 1;
      candidate_slug := base_slug || '-' || suffix::text;
    end loop;

    update public.matches
    set slug = candidate_slug
    where id = conflicting_match.id;
  end loop;
end;
$$;

-- Reserve the archive path at the authoritative database boundary.
alter table public.matches
  add constraint matches_slug_not_reserved_check check (slug <> 'archiv');

-- This narrowly projected RPC keeps public historical presentation data
-- available when referenced entities are deactivated without widening their
-- table-level RLS policies or exposing unrelated columns.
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
      ts.name_override as team_season_name_override,
      t.id as team_id,
      t.name as team_name,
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
      o.name as opponent_name,
      ce.id as competition_edition_id,
      ce.display_name as competition_display_name,
      s.name as season_name,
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
) is 'Bounded anonymous read contract for public matches and historical presentation fields.';

commit;
