-- Bound the public read RPC without changing its JSON shape or exact total.
-- The matching set remains narrow and inlinable for the independent count and
-- ordered page scan. Related rows and presentation fields are joined only for
-- the at-most-100 identifiers in the requested page.

begin;

do $$
declare
  function_oid oid := to_regprocedure(
    'public.get_public_matches(text,public.match_status,uuid,uuid,timestamptz,timestamptz,text,integer,integer)'
  );
  service_role_execute_before boolean;
begin
  if function_oid is null then
    raise exception 'T035 expected public.get_public_matches to exist before replacement';
  end if;

  if (select pg_get_userbyid(p.proowner) from pg_proc p where p.oid = function_oid) <> 'postgres'
    or (select not p.prosecdef or not coalesce(p.proconfig @> array['search_path=""'], false)
      from pg_proc p where p.oid = function_oid)
  then
    raise exception 'T035 expected the postgres-owned SECURITY DEFINER RPC with an empty search_path';
  end if;

  service_role_execute_before := has_function_privilege('service_role', function_oid, 'EXECUTE');
  perform set_config('t035.service_role_execute_before', service_role_execute_before::text, true);
end;
$$;

-- Partial ordering indexes cover the public list and preserve the established
-- kickoff/id ordering in both directions. The count can use either narrow
-- index without materializing presentation joins.
create index matches_public_kickoff_asc_id_idx
  on public.matches (kickoff_at asc, id asc)
  where is_public;

create index matches_public_kickoff_desc_id_idx
  on public.matches (kickoff_at desc, id asc)
  where is_public;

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
set statement_timeout = '2s'
as $$
  with matching as not materialized (
    select m.id, m.kickoff_at
    from public.matches as m
    where p_match_slug is null
      and m.is_public
      and (p_status is null or m.status = p_status)
      and (p_team_season_id is null or m.team_season_id = p_team_season_id)
      and (p_competition_edition_id is null or m.competition_edition_id = p_competition_edition_id)
      and (p_from is null or m.kickoff_at >= p_from)
      and (p_to is null or m.kickoff_at <= p_to)
    union all
    select m.id, m.kickoff_at
    from public.matches as m
    where p_match_slug is not null
      and m.is_public
      and m.slug = p_match_slug
      and (p_status is null or m.status = p_status)
      and (p_team_season_id is null or m.team_season_id = p_team_season_id)
      and (p_competition_edition_id is null or m.competition_edition_id = p_competition_edition_id)
      and (p_from is null or m.kickoff_at >= p_from)
      and (p_to is null or m.kickoff_at <= p_to)
  ),
  page_ids as materialized (
    (
      select candidate.id, candidate.kickoff_at
      from matching as candidate
      where p_sort_direction = 'asc'
      order by candidate.kickoff_at asc, candidate.id asc
      limit least(greatest(coalesce(p_page_size, 20), 1), 100)
      offset least(greatest(coalesce(p_offset, 0), 0), 1000000)
    )
    union all
    (
      select candidate.id, candidate.kickoff_at
      from matching as candidate
      where p_sort_direction = 'desc'
      order by candidate.kickoff_at desc, candidate.id asc
      limit least(greatest(coalesce(p_page_size, 20), 1), 100)
      offset least(greatest(coalesce(p_offset, 0), 0), 1000000)
    )
    union all
    (
      select candidate.id, candidate.kickoff_at
      from matching as candidate
      where p_sort_direction is distinct from 'asc'
        and p_sort_direction is distinct from 'desc'
      order by candidate.id asc
      limit least(greatest(coalesce(p_page_size, 20), 1), 100)
      offset least(greatest(coalesce(p_offset, 0), 0), 1000000)
    )
  ),
  page_rows as (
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
    from page_ids as page
    join public.matches as m on m.id = page.id
    join public.team_seasons as ts on ts.id = m.team_season_id
    join public.teams as t on t.id = ts.team_id
    join public.opponents as o on o.id = m.opponent_id
    join public.competition_editions as ce on ce.id = m.competition_edition_id
    left join public.seasons as s on s.id = ce.season_id
    left join public.venues as v on v.id = m.venue_id
    where m.is_public
  )
  select jsonb_build_object(
    'items', coalesce(
      (
        select jsonb_agg(to_jsonb(row_data) order by
          case when p_sort_direction = 'asc' then row_data.kickoff_at end asc,
          case when p_sort_direction = 'desc' then row_data.kickoff_at end desc,
          row_data.id asc
        )
        from page_rows as row_data
      ),
      '[]'::jsonb
    ),
    'total', (select count(*) from matching)
  );
$$;

comment on function public.get_public_matches(
  text, public.match_status, uuid, uuid, timestamptz, timestamptz, text, integer, integer
) is 'Bounded anonymous read contract using immutable terminal match name snapshots.';

do $$
begin
  if has_function_privilege(
    'anon',
    'public.get_public_matches(text,public.match_status,uuid,uuid,timestamptz,timestamptz,text,integer,integer)',
    'EXECUTE'
  ) is not true
    or has_function_privilege(
      'authenticated',
      'public.get_public_matches(text,public.match_status,uuid,uuid,timestamptz,timestamptz,text,integer,integer)',
      'EXECUTE'
    )
    or has_function_privilege(
      'service_role',
      'public.get_public_matches(text,public.match_status,uuid,uuid,timestamptz,timestamptz,text,integer,integer)',
      'EXECUTE'
    ) is distinct from current_setting('t035.service_role_execute_before', true)::boolean
  then
    raise exception 'T035 changed the approved get_public_matches EXECUTE matrix';
  end if;

  if exists (
    select 1
    from pg_proc p
    cross join lateral aclexplode(coalesce(p.proacl, acldefault('f', p.proowner))) a
    where p.oid = 'public.get_public_matches(text,public.match_status,uuid,uuid,timestamptz,timestamptz,text,integer,integer)'::regprocedure
      and a.grantee = 0
      and a.privilege_type = 'EXECUTE'
  ) then
    raise exception 'T035 found a PUBLIC EXECUTE grant on get_public_matches';
  end if;
end;
$$;

commit;
