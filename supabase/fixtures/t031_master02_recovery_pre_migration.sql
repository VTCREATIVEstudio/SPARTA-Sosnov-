-- Synthetic-only data for restoring the main (14-migration) schema before MASTER 02.
-- The standings row intentionally has no snapshot or import provenance yet.
begin;

insert into public.seasons (id, name, slug, starts_on, ends_on, is_current, status)
values (
  '30000000-0000-4000-8000-000000000001',
  'Synthetic recovery season',
  '2026-27',
  '2026-07-01',
  '2027-06-30',
  true,
  'active'
);

insert into public.teams (id, name, slug, category, status)
values (
  '30000000-0000-4000-8000-000000000002',
  'Synthetic recovery team',
  'a-tym',
  'seniori',
  'active'
);

insert into public.team_seasons (id, team_id, season_id, is_active, display_order)
values (
  '30000000-0000-4000-8000-000000000003',
  '30000000-0000-4000-8000-000000000002',
  '30000000-0000-4000-8000-000000000001',
  true,
  1
);

insert into public.staff_members (id, display_name, slug, publication_status)
values (
  '30000000-0000-4000-8000-000000000004',
  'Synthetic recovery coach',
  't031-synthetic-recovery-coach',
  'published'
);

insert into public.team_staff_memberships (staff_member_id, team_season_id, role_key, display_order, status)
values (
  '30000000-0000-4000-8000-000000000004',
  '30000000-0000-4000-8000-000000000003',
  'head_coach',
  1,
  'active'
);

-- Owner-confirmed leadership state expected by the MASTER 03 correction migration.
insert into public.staff_members (id, display_name, slug, publication_status)
values (
  '30000000-0000-4000-8000-000000000010',
  'Otomar Němeček',
  'otomar-nemecek',
  'published'
);

insert into public.team_staff_memberships (staff_member_id, team_season_id, role_key, display_order, status)
values (
  '30000000-0000-4000-8000-000000000010',
  '30000000-0000-4000-8000-000000000003',
  'president',
  15,
  'active'
);

insert into public.competitions (id, name, slug, status)
values (
  '30000000-0000-4000-8000-000000000005',
  'Synthetic recovery competition',
  't031-synthetic-recovery-competition',
  'active'
);

insert into public.competition_editions (id, competition_id, season_id, display_name, status)
values (
  '30000000-0000-4000-8000-000000000006',
  '30000000-0000-4000-8000-000000000005',
  '30000000-0000-4000-8000-000000000001',
  'Synthetic recovery 2026/27',
  'active'
);

insert into public.competition_team_entries (competition_edition_id, team_season_id)
values (
  '30000000-0000-4000-8000-000000000006',
  '30000000-0000-4000-8000-000000000003'
);

insert into public.opponents (id, name, normalized_name, status)
values (
  '30000000-0000-4000-8000-000000000007',
  'Synthetic recovery opponent',
  'synthetic recovery opponent',
  'active'
);

insert into public.venues (id, name, slug, city, status)
values (
  '30000000-0000-4000-8000-000000000008',
  'Synthetic recovery ground',
  't031-synthetic-recovery-ground',
  'Sosnová',
  'active'
);

insert into public.matches (
  id, slug, team_season_id, opponent_id, competition_edition_id, venue_id,
  kickoff_at, club_side, status, is_public
)
values (
  '30000000-0000-4000-8000-000000000009',
  't031-synthetic-recovery-match',
  '30000000-0000-4000-8000-000000000003',
  '30000000-0000-4000-8000-000000000007',
  '30000000-0000-4000-8000-000000000006',
  '30000000-0000-4000-8000-000000000008',
  '2026-12-20T14:00:00Z',
  'home',
  'scheduled',
  true
);

insert into public.standing_entries (
  competition_edition_id, team_season_id, position, played, won, drawn, lost,
  goals_for, goals_against, points, is_public
)
values (
  '30000000-0000-4000-8000-000000000006',
  '30000000-0000-4000-8000-000000000003',
  1,
  2,
  1,
  0,
  1,
  3,
  2,
  3,
  true
);

commit;
