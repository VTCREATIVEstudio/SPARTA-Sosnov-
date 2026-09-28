begin;

create extension if not exists pgtap with schema extensions;

select plan(9);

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

-- Simulate a row accepted by the pre-T024 schema, then run the same targeted
-- deterministic migration backfill before restoring the new constraint.
alter table public.matches drop constraint matches_slug_not_reserved_check;

insert into public.matches (
  id, slug, team_season_id, opponent_id, competition_edition_id,
  kickoff_at, club_side, status
) values (
  'a0240000-0000-4000-8000-000000000098', 'archiv',
  '33333333-3333-4333-8333-333333333333',
  'cccccccc-cccc-4ccc-8ccc-ccccccccccc1',
  '55555555-5555-4555-8555-555555555555',
  now(), 'home', 'scheduled'
);

do $$
declare
  conflicting_match record;
  base_slug text;
  candidate_slug text;
  suffix integer;
begin
  for conflicting_match in
    select id from public.matches where slug = 'archiv'
  loop
    base_slug := 'zapas-' || replace(conflicting_match.id::text, '-', '');
    candidate_slug := base_slug;
    suffix := 0;
    while exists (
      select 1 from public.matches
      where slug = candidate_slug and id <> conflicting_match.id
    ) loop
      suffix := suffix + 1;
      candidate_slug := base_slug || '-' || suffix::text;
    end loop;
    update public.matches set slug = candidate_slug where id = conflicting_match.id;
  end loop;
end;
$$;

select is(
  (select slug from public.matches where id = 'a0240000-0000-4000-8000-000000000098'),
  'zapas-a0240000000040008000000000000098'::text,
  'existující archivní slug dostane deterministický validní slug a zápas zůstane zachován'
);
select ok(
  public.is_valid_slug((select slug from public.matches where id = 'a0240000-0000-4000-8000-000000000098')),
  'náhradní slug existujícího zápasu splňuje databázovou slug validaci'
);

alter table public.matches
  add constraint matches_slug_not_reserved_check check (slug <> 'archiv');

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
