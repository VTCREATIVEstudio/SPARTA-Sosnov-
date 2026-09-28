begin;

create extension if not exists pgtap with schema extensions;

select plan(12);

insert into public.matches (
  id,
  slug,
  team_season_id,
  opponent_id,
  competition_edition_id,
  venue_id,
  kickoff_at,
  club_side,
  status,
  home_score,
  away_score,
  halftime_home_score,
  halftime_away_score,
  public_note,
  is_public
) values
  (
    'a0240000-0000-4000-8000-000000000001',
    't024-historicky-deaktivovany',
    '33333333-3333-4333-8333-333333333333',
    'cccccccc-cccc-4ccc-8ccc-ccccccccccc1',
    '55555555-5555-4555-8555-555555555555',
    '66666666-6666-4666-8666-666666666666',
    '2025-09-01T15:00:00Z',
    'home',
    'played',
    2,
    1,
    1,
    0,
    null,
    true
  ),
  (
    'a0240000-0000-4000-8000-000000000002',
    't024-neverejny-zapas',
    '33333333-3333-4333-8333-333333333333',
    'cccccccc-cccc-4ccc-8ccc-ccccccccccc1',
    '55555555-5555-4555-8555-555555555555',
    null,
    '2025-09-02T15:00:00Z',
    'home',
    'played',
    0,
    0,
    null,
    null,
    'private note',
    false
  );

insert into public.matches (
  slug, team_season_id, opponent_id, competition_edition_id,
  kickoff_at, club_side, status, is_public
)
select
  't024-bound-' || sequence,
  '33333333-3333-4333-8333-333333333333',
  'cccccccc-cccc-4ccc-8ccc-ccccccccccc1',
  '55555555-5555-4555-8555-555555555555',
  '2025-08-01T15:00:00Z'::timestamptz + sequence * interval '1 day',
  'home',
  'cancelled',
  true
from generate_series(1, 101) as numbers(sequence);

update public.seasons set status = 'archived'
where id = '11111111-1111-4111-8111-111111111111';
update public.teams set status = 'archived'
where id = '22222222-2222-4222-8222-222222222222';
update public.team_seasons set is_active = false
where id = '33333333-3333-4333-8333-333333333333';
update public.opponents set status = 'archived'
where id = 'cccccccc-cccc-4ccc-8ccc-ccccccccccc1';
update public.competition_editions set status = 'archived'
where id = '55555555-5555-4555-8555-555555555555';
update public.venues set status = 'archived'
where id = '66666666-6666-4666-8666-666666666666';

select set_config('request.jwt.claims', '{"role":"anon"}', true);
set local role anon;

select ok(
  has_function_privilege(
    'anon',
    'public.get_public_matches(text, public.match_status, uuid, uuid, timestamptz, timestamptz, text, integer, integer)',
    'execute'
  ),
  'anonymní role smí volat pouze veřejný read model'
);
select ok(
  not has_function_privilege(
    'authenticated',
    'public.get_public_matches(text, public.match_status, uuid, uuid, timestamptz, timestamptz, text, integer, integer)',
    'execute'
  ),
  'read model není implicitně dostupný authenticated roli ani přes PUBLIC grant'
);
select is(
  (public.get_public_matches('t024-historicky-deaktivovany')->>'total')::integer,
  1,
  'veřejný archiv zachová zápas po deaktivaci navázaných entit'
);
select is(
  public.get_public_matches('t024-historicky-deaktivovany')->'items'->0->>'season_name',
  '2026/27'::text,
  'historický zápas zachová název deaktivované sezony'
);
select is(
  public.get_public_matches('t024-historicky-deaktivovany')->'items'->0->>'opponent_name',
  'Brniště'::text,
  'historický zápas zachová název deaktivovaného soupeře'
);
select is(
  public.get_public_matches('t024-historicky-deaktivovany')->'items'->0->>'competition_display_name',
  'MACRON 8. liga — Českolipská 2026/27'::text,
  'historický zápas zachová název deaktivovaného soutěžního ročníku'
);
select is(
  public.get_public_matches('t024-historicky-deaktivovany')->'items'->0->>'team_is_publicly_linkable',
  'false'::text,
  'read model označí archivovaný tým jako nelinkovatelný'
);
select is(
  (public.get_public_matches()->>'total')::integer,
  102,
  'read model nevrací neveřejný zápas'
);
select is(
  jsonb_array_length(public.get_public_matches(p_page_size => 1000)->'items'),
  100,
  'přímý RPC výsledek je databází omezen na nejvýše 100 řádků'
);
select is(
  (select count(*)::integer from public.opponents where id = 'cccccccc-cccc-4ccc-8ccc-ccccccccccc1'),
  0,
  'čtení historického zápasu nerozšiřuje přímé RLS čtení deaktivovaného soupeře'
);
select is(
  (select count(*)::integer from public.seasons where id = '11111111-1111-4111-8111-111111111111'),
  0,
  'čtení historického zápasu nerozšiřuje přímé RLS čtení deaktivované sezony'
);
select is(
  (select count(*)::integer from public.competition_editions where id = '55555555-5555-4555-8555-555555555555'),
  0,
  'čtení historického zápasu nerozšiřuje přímé RLS čtení deaktivovaného ročníku'
);

reset role;
select * from finish();
rollback;
