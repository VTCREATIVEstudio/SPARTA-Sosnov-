-- Synthetic-only schema for scripts/t035-public-matches-benchmark.mjs.
-- Run only inside its network-none, tmpfs PostgreSQL container.

create type public.record_status as enum ('active', 'inactive', 'archived');
create type public.match_status as enum ('scheduled', 'postponed', 'cancelled', 'played', 'abandoned');
create type public.club_side as enum ('home', 'away');

create table public.seasons (
  id uuid primary key,
  slug text not null,
  is_current boolean not null,
  status public.record_status not null
);

create table public.teams (
  id uuid primary key,
  slug text not null,
  status public.record_status not null
);

create table public.team_seasons (
  id uuid primary key,
  team_id uuid not null references public.teams(id),
  season_id uuid not null references public.seasons(id),
  is_active boolean not null
);

create table public.opponents (
  id uuid primary key
);

create table public.competition_editions (
  id uuid primary key,
  season_id uuid not null references public.seasons(id)
);

create table public.venues (
  id uuid primary key,
  name text not null,
  city text not null
);

create table public.matches (
  id uuid primary key,
  slug text not null unique,
  team_season_id uuid not null references public.team_seasons(id),
  opponent_id uuid not null references public.opponents(id),
  competition_edition_id uuid not null references public.competition_editions(id),
  venue_id uuid references public.venues(id),
  kickoff_at timestamptz not null,
  club_side public.club_side not null,
  status public.match_status not null,
  home_score smallint,
  away_score smallint,
  halftime_home_score smallint,
  halftime_away_score smallint,
  public_note text,
  is_public boolean not null,
  team_name_snapshot text not null,
  opponent_name_snapshot text not null,
  competition_name_snapshot text not null,
  season_name_snapshot text not null
);

insert into public.seasons(id, slug, is_current, status)
select md5('season:' || n)::uuid, 'season-' || n, n = 1,
  case when n = 1 then 'active'::public.record_status else 'archived'::public.record_status end
from generate_series(1, 12) as series(n);

insert into public.teams(id, slug, status)
select md5('team:' || n)::uuid, 'team-' || n,
  case when n % 5 = 0 then 'archived'::public.record_status else 'active'::public.record_status end
from generate_series(1, 24) as series(n);

insert into public.team_seasons(id, team_id, season_id, is_active)
select md5('team-season:' || n)::uuid,
  md5('team:' || n)::uuid,
  md5('season:' || ((n - 1) % 12 + 1))::uuid,
  n % 4 <> 0
from generate_series(1, 24) as series(n);

insert into public.opponents(id)
select md5('opponent:' || n)::uuid from generate_series(1, 32) as series(n);

insert into public.competition_editions(id, season_id)
select md5('competition:' || n)::uuid,
  md5('season:' || ((n - 1) % 12 + 1))::uuid
from generate_series(1, 12) as series(n);

insert into public.venues(id, name, city)
select md5('venue:' || n)::uuid, 'Venue ' || n, 'City ' || n
from generate_series(1, 8) as series(n);

create index matches_team_kickoff_idx on public.matches(team_season_id, kickoff_at desc);
create index matches_opponent_idx on public.matches(opponent_id);
create index matches_venue_idx on public.matches(venue_id);
create index matches_status_kickoff_idx on public.matches(status, kickoff_at);
create index matches_competition_kickoff_idx on public.matches(competition_edition_id, kickoff_at);

create function public.t035_seed_matches(p_count integer)
returns void
language sql
as $$
  insert into public.matches(
    id, slug, team_season_id, opponent_id, competition_edition_id, venue_id,
    kickoff_at, club_side, status, home_score, away_score,
    halftime_home_score, halftime_away_score, public_note, is_public,
    team_name_snapshot, opponent_name_snapshot, competition_name_snapshot,
    season_name_snapshot
  )
  select
    md5('match:' || n)::uuid,
    'match-' || n,
    md5('team-season:' || ((n - 1) % 24 + 1))::uuid,
    md5('opponent:' || ((n - 1) % 32 + 1))::uuid,
    md5('competition:' || ((n - 1) % 12 + 1))::uuid,
    md5('venue:' || ((n - 1) % 8 + 1))::uuid,
    timestamptz '2020-01-01 12:00:00+00' + ((n - 1) / 16) * interval '1 minute',
    case when n % 2 = 0 then 'home'::public.club_side else 'away'::public.club_side end,
    (array['scheduled','postponed','cancelled','played','abandoned']::public.match_status[])[((n - 1) % 5 + 1)],
    case when (n - 1) % 5 = 3 then (n % 8)::smallint end,
    case when (n - 1) % 5 = 3 then ((n + 2) % 8)::smallint end,
    case when (n - 1) % 5 = 3 then (n % 4)::smallint end,
    case when (n - 1) % 5 = 3 then ((n + 1) % 4)::smallint end,
    repeat('synthetic public match note; ', 3),
    n % 10 <> 0,
    'Synthetic team ' || ((n - 1) % 24 + 1),
    'Synthetic opponent ' || ((n - 1) % 32 + 1),
    'Synthetic competition ' || ((n - 1) % 12 + 1),
    'Synthetic season ' || ((n - 1) % 12 + 1)
  from generate_series(1, p_count) as series(n);
$$;
