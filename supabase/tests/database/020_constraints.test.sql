begin;

create extension if not exists pgtap with schema extensions;

select plan(7);

select throws_ok(
  $$insert into public.seasons (name, slug, starts_on, ends_on, is_current) values ('Test 1', 'test-1', '2026-01-02', '2026-01-01', false)$$,
  '23514',
  null,
  'sezona odmítne neplatný interval'
);

select throws_ok(
  $$insert into public.seasons (name, slug, starts_on, ends_on, is_current) values ('Test current', 'test-current', '2027-07-01', '2028-06-30', true)$$,
  '23505',
  null,
  'databáze povolí jen jednu aktuální sezonu'
);

select throws_ok(
  $$insert into public.players (first_name, last_name, display_name, slug) values ('Test', 'Hráč', 'Test Hráč', 'Neplatný Slug')$$,
  '23514',
  null,
  'veřejný slug musí být normalizovaný'
);

select throws_ok(
  $$insert into public.matches (
    slug, team_season_id, opponent_id, competition_edition_id,
    kickoff_at, club_side, status
  ) values (
    'archiv',
    '33333333-3333-4333-8333-333333333333',
    'cccccccc-cccc-4ccc-8ccc-ccccccccccc1',
    '55555555-5555-4555-8555-555555555555',
    now(), 'home', 'scheduled'
  )$$,
  '23514',
  null,
  'zápas odmítne slug rezervovaný statickou routou archivu'
);

select throws_ok(
  $$
    insert into public.matches (
      slug, team_season_id, opponent_id, competition_edition_id, kickoff_at,
      club_side, status, home_score, away_score
    ) values (
      'invalid-played-score',
      '33333333-3333-4333-8333-333333333333',
      'cccccccc-cccc-4ccc-8ccc-ccccccccccc1',
      '55555555-5555-4555-8555-555555555555',
      now(), 'home', 'played', null, null
    )
  $$,
  '23514',
  null,
  'odehraný zápas vyžaduje skóre'
);

select throws_ok(
  $$
    insert into public.matches (
      slug, team_season_id, opponent_id, competition_edition_id, kickoff_at,
      club_side, status, home_score, away_score
    ) values (
      'scheduled-with-score',
      '33333333-3333-4333-8333-333333333333',
      'cccccccc-cccc-4ccc-8ccc-ccccccccccc1',
      '55555555-5555-4555-8555-555555555555',
      now(), 'home', 'scheduled', 1, 0
    )
  $$,
  '23514',
  null,
  'naplánovaný zápas nesmí mít skóre'
);

insert into public.audit_log (resource_type, action, metadata)
values ('test-resource', 'create', '{}'::jsonb);

select throws_ok(
  $$update public.audit_log set action = 'update' where resource_type = 'test-resource'$$,
  'P0001',
  'audit_log je append-only',
  'audit log nelze měnit'
);

select * from finish();
rollback;
