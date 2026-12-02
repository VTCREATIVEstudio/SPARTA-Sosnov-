begin;

create extension if not exists pgtap with schema extensions;

select plan(40);

select is(
  (select pg_get_userbyid(proowner)::text from pg_proc where oid = 'public.get_public_matches(text, public.match_status, uuid, uuid, timestamptz, timestamptz, text, integer, integer)'::regprocedure),
  'postgres'::text,
  'veřejný read model vlastní očekávaná role postgres'
);
select ok(
  (select prosecdef and proconfig @> array['search_path=""'] from pg_proc where oid = 'public.get_public_matches(text, public.match_status, uuid, uuid, timestamptz, timestamptz, text, integer, integer)'::regprocedure),
  'security definer má výslovně prázdný search_path'
);
select ok(
  not exists (
    select 1
    from pg_proc p, lateral aclexplode(coalesce(p.proacl, acldefault('f', p.proowner))) a
    where p.oid = 'public.get_public_matches(text, public.match_status, uuid, uuid, timestamptz, timestamptz, text, integer, integer)'::regprocedure
      and a.grantee = 0 and a.privilege_type = 'EXECUTE'
  ),
  'PUBLIC nemá EXECUTE prostřednictvím přímého ani výchozího ACL'
);

update public.team_seasons
set name_override = 'SPARTA A historický název'
where id = '33333333-3333-4333-8333-333333333333';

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

insert into public.matches (
  slug, team_season_id, opponent_id, competition_edition_id,
  kickoff_at, club_side, status, is_public
) values (
  't024-snapshot-contract',
  '33333333-3333-4333-8333-333333333333',
  'cccccccc-cccc-4ccc-8ccc-ccccccccccc1',
  '55555555-5555-4555-8555-555555555555',
  '2025-09-03T15:00:00Z',
  'home',
  'scheduled',
  true
);

update public.matches
set status = 'played', home_score = 3, away_score = 1
where slug = 't024-snapshot-contract';

update public.team_seasons set name_override = '   '
where id = '33333333-3333-4333-8333-333333333333';
insert into public.matches (
  slug, team_season_id, opponent_id, competition_edition_id,
  kickoff_at, club_side, status, is_public
) values (
  't024-whitespace-override',
  '33333333-3333-4333-8333-333333333333',
  'cccccccc-cccc-4ccc-8ccc-ccccccccccc1',
  '55555555-5555-4555-8555-555555555555',
  '2025-09-04T15:00:00Z', 'home', 'scheduled', true
);
update public.team_seasons set name_override = 'SPARTA A renamed override'
where id = '33333333-3333-4333-8333-333333333333';

insert into public.matches (
  slug, team_season_id, opponent_id, competition_edition_id,
  kickoff_at, club_side, status, is_public
) values (
  't024-abandoned',
  '33333333-3333-4333-8333-333333333333',
  'cccccccc-cccc-4ccc-8ccc-ccccccccccc1',
  '55555555-5555-4555-8555-555555555555',
  '2025-09-05T15:00:00Z', 'home', 'abandoned', true
);

update public.teams set name = 'SPARTA Sosnová renamed'
where id = '22222222-2222-4222-8222-222222222222';
update public.team_seasons set name_override = 'SPARTA A renamed override'
where id = '33333333-3333-4333-8333-333333333333';
update public.opponents
set name = 'Brniště renamed', normalized_name = 'brniště renamed'
where id = 'cccccccc-cccc-4ccc-8ccc-ccccccccccc1';
update public.seasons set name = '2025/26'
where id = '11111111-1111-4111-8111-111111111111';
update public.competition_editions set display_name = 'Soutěž renamed'
where id = '55555555-5555-4555-8555-555555555555';

select throws_ok(
  $$update public.matches set opponent_name_snapshot = 'přepsáno' where slug = 't024-snapshot-contract'$$,
  'P0001',
  'Terminal historical match name snapshots are immutable',
  'terminální snapshot nelze přepsat přímým UPDATE'
);
select throws_ok($$update public.matches set team_season_id = null where slug = 't024-snapshot-contract'$$, 'P0001', 'Terminal historical match relationships and club side are immutable', 'odehraný zápas nemůže změnit team_season_id');
select throws_ok($$update public.matches set opponent_id = null where slug = 't024-snapshot-contract'$$, 'P0001', 'Terminal historical match relationships and club side are immutable', 'odehraný zápas nemůže změnit opponent_id');
select throws_ok($$update public.matches set competition_edition_id = null where slug = 't024-snapshot-contract'$$, 'P0001', 'Terminal historical match relationships and club side are immutable', 'odehraný zápas nemůže změnit competition_edition_id');
select throws_ok($$update public.matches set club_side = 'away' where slug = 't024-snapshot-contract'$$, 'P0001', 'Terminal historical match relationships and club side are immutable', 'odehraný zápas nemůže změnit interpretaci home/away skóre');
select throws_ok($$update public.matches set team_season_id = null where slug = 't024-bound-1'$$, 'P0001', 'Terminal historical match relationships and club side are immutable', 'zrušený zápas nemůže změnit team_season_id');
select throws_ok($$update public.matches set opponent_id = null where slug = 't024-bound-1'$$, 'P0001', 'Terminal historical match relationships and club side are immutable', 'zrušený zápas nemůže změnit opponent_id');
select throws_ok($$update public.matches set competition_edition_id = null where slug = 't024-bound-1'$$, 'P0001', 'Terminal historical match relationships and club side are immutable', 'zrušený zápas nemůže změnit competition_edition_id');
select throws_ok($$update public.matches set club_side = 'away' where slug = 't024-bound-1'$$, 'P0001', 'Terminal historical match relationships and club side are immutable', 'zrušený zápas nemůže změnit club_side');
select throws_ok($$update public.matches set team_season_id = null where slug = 't024-abandoned'$$, 'P0001', 'Terminal historical match relationships and club side are immutable', 'nedohraný zápas nemůže změnit team_season_id');
select throws_ok($$update public.matches set opponent_id = null where slug = 't024-abandoned'$$, 'P0001', 'Terminal historical match relationships and club side are immutable', 'nedohraný zápas nemůže změnit opponent_id');
select throws_ok($$update public.matches set competition_edition_id = null where slug = 't024-abandoned'$$, 'P0001', 'Terminal historical match relationships and club side are immutable', 'nedohraný zápas nemůže změnit competition_edition_id');
select throws_ok($$update public.matches set club_side = 'away' where slug = 't024-abandoned'$$, 'P0001', 'Terminal historical match relationships and club side are immutable', 'nedohraný zápas nemůže změnit club_side');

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

select set_config(
  'master02.expected_public_match_total',
  (select count(*)::text from public.matches where is_public),
  true
);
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
select ok(
  (select coalesce(p.proconfig @> array['statement_timeout=2s'], false)
   from pg_proc p
   where p.oid = 'public.get_public_matches(text, public.match_status, uuid, uuid, timestamptz, timestamptz, text, integer, integer)'::regprocedure),
  'anonymní RPC má přísný function-level statement timeout'
);
select is(
  (public.get_public_matches('t024-historicky-deaktivovany')->>'total')::integer,
  1,
  'veřejný archiv zachová zápas po deaktivaci navázaných entit'
);
select is(
  public.get_public_matches('t024-historicky-deaktivovany')->'items'->0->>'season_name_snapshot',
  '2026/27'::text,
  'historický zápas zachová název deaktivované sezony'
);
select is(
  public.get_public_matches('t024-historicky-deaktivovany')->'items'->0->>'opponent_name_snapshot',
  'Brniště'::text,
  'historický zápas zachová název deaktivovaného soupeře'
);
select is(
  public.get_public_matches('t024-historicky-deaktivovany')->'items'->0->>'competition_name_snapshot',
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
  current_setting('master02.expected_public_match_total')::integer,
  'read model nevrací neveřejný zápas'
);
select is(
  (public.get_public_matches('t024-neverejny-zapas')->>'total')::integer,
  0,
  'přímý dotaz na slug neveřejného zápasu nevrátí záznam'
);
select is(
  (public.get_public_matches($$t024-neverejny-zapas' OR true --$$)->>'total')::integer,
  0,
  'text parametru slugu se neinterpretuje jako SQL'
);
select is(
  jsonb_array_length(public.get_public_matches(p_page_size => -1, p_offset => -1)->'items'),
  1,
  'záporné stránkování je omezeno na bezpečné minimum'
);
select is(
  public.get_public_matches('t024-snapshot-contract')->'items'->0->>'team_name_snapshot',
  'SPARTA A historický název'::text,
  'public RPC zachová sezónní název týmu při rename'
);
select is(
  public.get_public_matches('t024-whitespace-override')->'items'->0->>'team_name_snapshot',
  'SPARTA Sosnová A'::text,
  'whitespace-only override použije autoritativní název týmu'
);
select is(
  public.get_public_matches('t024-snapshot-contract')->'items'->0->>'opponent_name_snapshot',
  'Brniště'::text,
  'public RPC zachová název soupeře při rename'
);
select is(
  public.get_public_matches('t024-snapshot-contract')->'items'->0->>'season_name_snapshot',
  '2026/27'::text,
  'public RPC zachová název sezony při rename'
);
select is(
  public.get_public_matches('t024-snapshot-contract')->'items'->0->>'competition_name_snapshot',
  'MACRON 8. liga — Českolipská 2026/27'::text,
  'public RPC zachová název soutěžního ročníku při rename'
);
select is(
  (
    select jsonb_object_agg(key, true)
    from jsonb_object_keys(public.get_public_matches('t024-snapshot-contract')) as keys(key)
  ),
  '{"items":true,"total":true}'::jsonb,
  'RPC vrací přesně schválené top-level JSON klíče'
);
select is(
  (
    select jsonb_object_agg(key, true)
    from jsonb_object_keys(public.get_public_matches('t024-snapshot-contract')->'items'->0) as keys(key)
  ),
  '{"id":true,"slug":true,"kickoff_at":true,"club_side":true,"status":true,"home_score":true,"away_score":true,"halftime_home_score":true,"halftime_away_score":true,"public_note":true,"team_season_id":true,"team_name_snapshot":true,"team_id":true,"team_slug":true,"team_is_publicly_linkable":true,"opponent_id":true,"opponent_name_snapshot":true,"competition_edition_id":true,"competition_name_snapshot":true,"season_name_snapshot":true,"season_slug":true,"venue_id":true,"venue_name":true,"venue_city":true}'::jsonb,
  'RPC vrací přesně schválenou úplnou sadu klíčů položky; žádný další klíč se nestává veřejným API'
);
select is(
  public.get_public_matches('t024-snapshot-contract')->'total',
  '1'::jsonb,
  'veřejný terminální zápas zůstává dostupný po deaktivaci relací'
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
