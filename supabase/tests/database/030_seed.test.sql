begin;

select plan(8);

select is(
  (select count(*)::integer from public.players where publication_status = 'published'),
  36,
  'seed obsahuje 36 publikovaných hráčů'
);

select is(
  (
    select count(*)::integer
    from public.player_team_memberships ptm
    join public.team_seasons ts on ts.id = ptm.team_season_id
    join public.teams t on t.id = ts.team_id
    join public.seasons s on s.id = ts.season_id
    where t.slug = 'a-tym' and s.slug = '2026-27' and ptm.status = 'active'
  ),
  36,
  'A-tym ma 36 aktivnich clenu soupisky'
);

select is(
  (
    select ptm.jersey_number::integer
    from public.player_team_memberships ptm
    join public.players p on p.id = ptm.player_id
    where p.slug = 'pavel-bily'
  ),
  47,
  'Pavel Bily ma opravene cislo 47'
);

select is(
  (
    select ptm.jersey_number::integer
    from public.player_team_memberships ptm
    join public.players p on p.id = ptm.player_id
    where p.slug = 'jakub-polacek'
  ),
  13,
  'Jakub Polacek si ponechava cislo 13'
);

select is(
  (
    select p.display_name
    from public.player_team_memberships ptm
    join public.players p on p.id = ptm.player_id
    where ptm.is_captain
  ),
  'Michal Podroužek',
  'Michal Podrouzek je jediny kapitan'
);

select is(
  (select count(*)::integer from public.players where display_name = 'Zdeněk Sameš'),
  2,
  'oba zaznamy Zdenka Samese jsou zachovany'
);

select is(
  (select count(*)::integer from public.team_staff_memberships where status = 'active'),
  2,
  'seed obsahuje prezidenta a hlavniho trenera'
);

select is(
  (select count(*)::integer from public.partners where is_active),
  3,
  'seed obsahuje tri aktivni partnery'
);

select * from finish();

rollback;
