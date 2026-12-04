-- Synthetic-only fixture for the isolated MASTER 04 Preview project.
-- Never apply this fixture to production. Every visible opponent, competition,
-- kickoff, score, and note below is test data, not a club record.
begin;

do $master04$
declare
  v_team_season_id uuid;
  v_season_id uuid;
  v_competition_id constant uuid := '4a040000-0000-4000-8000-000000000001';
  v_edition_id constant uuid := '4a040000-0000-4000-8000-000000000002';
  v_opponent_id constant uuid := '4a040000-0000-4000-8000-000000000003';
  v_test_note constant text := 'Syntetická data MASTER 04 pro vizuální QA. Nejde o skutečný zápas ani výsledek.';
  v_opponent_name constant text := 'SYNTHETICKÝ TEST MASTER 04 — Klub s dlouhým názvem pro kontrolu zobrazení skóre na tabletu';
begin
  select team_season.id, team_season.season_id
  into v_team_season_id, v_season_id
  from public.team_seasons as team_season
  join public.teams as team on team.id = team_season.team_id
  join public.seasons as season on season.id = team_season.season_id
  where team.slug = 'a-tym'
    and team.status = 'active'
    and team_season.is_active
    and season.is_current
    and season.status = 'active';

  if not found then
    raise exception 'MASTER 04 synthetic fixture requires exactly one active A-team season';
  end if;

  if (
    select count(*)
    from public.team_seasons as team_season
    join public.teams as team on team.id = team_season.team_id
    join public.seasons as season on season.id = team_season.season_id
    where team.slug = 'a-tym'
      and team.status = 'active'
      and team_season.is_active
      and season.is_current
      and season.status = 'active'
  ) <> 1 then
    raise exception 'MASTER 04 synthetic fixture found an ambiguous active A-team season';
  end if;

  insert into public.competitions (id, name, slug, category, status)
  values (
    v_competition_id,
    'Syntetická testovací soutěž MASTER 04',
    'master04-synthetic-visual-qa',
    'synthetic-test',
    'active'
  )
  on conflict (id) do update set
    name = excluded.name,
    slug = excluded.slug,
    category = excluded.category,
    status = excluded.status;

  insert into public.competition_editions (
    id, competition_id, season_id, display_name, status
  )
  values (
    v_edition_id,
    v_competition_id,
    v_season_id,
    'Syntetická testovací soutěž MASTER 04',
    'active'
  )
  on conflict (id) do update set
    competition_id = excluded.competition_id,
    season_id = excluded.season_id,
    display_name = excluded.display_name,
    status = excluded.status;

  insert into public.competition_team_entries (competition_edition_id, team_season_id)
  values (v_edition_id, v_team_season_id)
  on conflict (competition_edition_id, team_season_id) do nothing;

  insert into public.opponents (id, name, normalized_name, status)
  values (
    v_opponent_id,
    v_opponent_name,
    lower(btrim(v_opponent_name)),
    'active'
  )
  on conflict (id) do update set
    name = excluded.name,
    normalized_name = excluded.normalized_name,
    status = excluded.status;

  insert into public.matches (
    id,
    slug,
    team_season_id,
    opponent_id,
    competition_edition_id,
    kickoff_at,
    club_side,
    status,
    home_score,
    away_score,
    public_note,
    is_public
  )
  values
    (
      '4a040000-0000-4000-8000-000000000004',
      'master04-visual-qa-scheduled',
      v_team_season_id,
      v_opponent_id,
      v_edition_id,
      now() + interval '7 days',
      'home',
      'scheduled',
      null,
      null,
      v_test_note,
      true
    ),
    (
      '4a040000-0000-4000-8000-000000000005',
      'master04-visual-qa-result',
      v_team_season_id,
      v_opponent_id,
      v_edition_id,
      now() - interval '7 days',
      'home',
      'played',
      2,
      1,
      v_test_note,
      true
    )
  on conflict (slug) do update set
    team_season_id = excluded.team_season_id,
    opponent_id = excluded.opponent_id,
    competition_edition_id = excluded.competition_edition_id,
    kickoff_at = excluded.kickoff_at,
    club_side = excluded.club_side,
    status = excluded.status,
    home_score = excluded.home_score,
    away_score = excluded.away_score,
    public_note = excluded.public_note,
    is_public = excluded.is_public;
end
$master04$;

commit;
