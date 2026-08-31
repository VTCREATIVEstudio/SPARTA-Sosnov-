begin;

create table public.media_assets (
  id uuid primary key default gen_random_uuid(),
  bucket_id text not null check (bucket_id in ('club-public', 'club-originals')),
  object_path text not null,
  original_filename text not null,
  mime_type text not null check (mime_type in ('image/jpeg', 'image/png', 'image/webp', 'image/avif', 'image/svg+xml')),
  size_bytes bigint not null check (size_bytes > 0 and size_bytes <= 26214400),
  width integer check (width is null or width > 0),
  height integer check (height is null or height > 0),
  alt_text text check (alt_text is null or char_length(alt_text) <= 300),
  source_note text check (source_note is null or char_length(source_note) <= 500),
  uploaded_by uuid references public.profiles(id) on delete set null,
  status public.record_status not null default 'active',
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  unique (bucket_id, object_path),
  check (object_path !~ '(^|/)\.\.(/|$)' and object_path !~ '^/')
);

create table public.seasons (
  id uuid primary key default gen_random_uuid(),
  name text not null unique check (char_length(name) between 3 and 30),
  slug text not null unique check (public.is_valid_slug(slug)),
  starts_on date not null,
  ends_on date not null,
  is_current boolean not null default false,
  status public.record_status not null default 'active',
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  check (starts_on < ends_on)
);
create unique index seasons_one_current_idx on public.seasons(is_current) where is_current;

create table public.teams (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 2 and 100),
  slug text not null unique check (public.is_valid_slug(slug)),
  category text not null check (char_length(category) between 2 and 50),
  description text,
  default_image_media_id uuid references public.media_assets(id) on delete restrict,
  status public.record_status not null default 'active',
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create table public.players (
  id uuid primary key default gen_random_uuid(),
  first_name text not null check (char_length(first_name) between 1 and 80),
  last_name text not null check (char_length(last_name) between 1 and 80),
  display_name text not null check (char_length(display_name) between 2 and 160),
  slug text not null unique check (public.is_valid_slug(slug)),
  photo_media_id uuid references public.media_assets(id) on delete restrict,
  bio text,
  publication_status public.publication_status not null default 'draft',
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create table public.staff_members (
  id uuid primary key default gen_random_uuid(),
  display_name text not null check (char_length(display_name) between 2 and 160),
  slug text unique check (slug is null or public.is_valid_slug(slug)),
  photo_media_id uuid references public.media_assets(id) on delete restrict,
  bio text,
  publication_status public.publication_status not null default 'draft',
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create table public.competitions (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 2 and 150),
  slug text not null unique check (public.is_valid_slug(slug)),
  organizer text,
  category text,
  status public.record_status not null default 'active',
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create table public.opponents (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 2 and 150),
  normalized_name text not null unique check (normalized_name = lower(trim(normalized_name))),
  crest_media_id uuid references public.media_assets(id) on delete restrict,
  status public.record_status not null default 'active',
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create table public.venues (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 2 and 150),
  slug text not null unique check (public.is_valid_slug(slug)),
  address_line text,
  postal_code text,
  city text,
  latitude numeric(9, 6) check (latitude is null or latitude between -90 and 90),
  longitude numeric(9, 6) check (longitude is null or longitude between -180 and 180),
  status public.record_status not null default 'active',
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create table public.article_categories (
  id uuid primary key default gen_random_uuid(),
  name text not null unique check (char_length(name) between 2 and 80),
  slug text not null unique check (public.is_valid_slug(slug)),
  display_order integer not null default 0 check (display_order >= 0),
  is_active boolean not null default true,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create table public.partner_tiers (
  id uuid primary key default gen_random_uuid(),
  name text not null unique check (char_length(name) between 2 and 80),
  slug text not null unique check (public.is_valid_slug(slug)),
  display_order integer not null default 0 check (display_order >= 0),
  is_active boolean not null default true,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create table public.team_seasons (
  id uuid primary key default gen_random_uuid(),
  team_id uuid not null references public.teams(id) on delete restrict,
  season_id uuid not null references public.seasons(id) on delete restrict,
  name_override text,
  description text,
  image_media_id uuid references public.media_assets(id) on delete restrict,
  is_active boolean not null default true,
  display_order integer not null default 0 check (display_order >= 0),
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  unique (team_id, season_id)
);

create table public.player_team_memberships (
  id uuid primary key default gen_random_uuid(),
  player_id uuid not null references public.players(id) on delete restrict,
  team_season_id uuid not null references public.team_seasons(id) on delete restrict,
  jersey_number smallint check (jersey_number between 1 and 99),
  position public.player_position not null,
  is_captain boolean not null default false,
  display_order integer not null default 0 check (display_order >= 0),
  starts_on date,
  ends_on date,
  status public.record_status not null default 'active',
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  unique (player_id, team_season_id),
  check (starts_on is null or ends_on is null or starts_on <= ends_on)
);
create unique index player_team_memberships_active_jersey_idx
  on public.player_team_memberships(team_season_id, jersey_number)
  where status = 'active' and jersey_number is not null;
create unique index player_team_memberships_one_captain_idx
  on public.player_team_memberships(team_season_id)
  where status = 'active' and is_captain;

create table public.team_staff_memberships (
  id uuid primary key default gen_random_uuid(),
  staff_member_id uuid not null references public.staff_members(id) on delete restrict,
  team_season_id uuid not null references public.team_seasons(id) on delete restrict,
  role_key text not null check (role_key in ('president', 'head_coach', 'assistant_coach', 'goalkeeper_coach', 'team_manager', 'medical')),
  display_order integer not null default 0 check (display_order >= 0),
  starts_on date,
  ends_on date,
  status public.record_status not null default 'active',
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  unique (staff_member_id, team_season_id, role_key),
  check (starts_on is null or ends_on is null or starts_on <= ends_on)
);

create table public.competition_editions (
  id uuid primary key default gen_random_uuid(),
  competition_id uuid not null references public.competitions(id) on delete restrict,
  season_id uuid not null references public.seasons(id) on delete restrict,
  display_name text not null check (char_length(display_name) between 2 and 180),
  external_id text,
  external_url text check (external_url is null or external_url ~ '^https://'),
  status public.record_status not null default 'active',
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  unique (competition_id, season_id)
);
create unique index competition_editions_external_id_idx
  on public.competition_editions(external_id)
  where external_id is not null;

create table public.competition_team_entries (
  id uuid primary key default gen_random_uuid(),
  competition_edition_id uuid not null references public.competition_editions(id) on delete cascade,
  team_season_id uuid not null references public.team_seasons(id) on delete restrict,
  created_at timestamptz not null default timezone('utc', now()),
  unique (competition_edition_id, team_season_id)
);

create table public.matches (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (public.is_valid_slug(slug)),
  team_season_id uuid not null references public.team_seasons(id) on delete restrict,
  opponent_id uuid not null references public.opponents(id) on delete restrict,
  competition_edition_id uuid not null references public.competition_editions(id) on delete restrict,
  venue_id uuid references public.venues(id) on delete restrict,
  kickoff_at timestamptz not null,
  club_side public.club_side not null,
  status public.match_status not null default 'scheduled',
  home_score smallint,
  away_score smallint,
  halftime_home_score smallint,
  halftime_away_score smallint,
  external_id text,
  public_note text,
  is_public boolean not null default true,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  check (
    (status = 'played' and home_score is not null and away_score is not null and home_score >= 0 and away_score >= 0)
    or
    (status <> 'played' and home_score is null and away_score is null)
  ),
  check (
    (halftime_home_score is null and halftime_away_score is null)
    or
    (status = 'played' and halftime_home_score >= 0 and halftime_away_score >= 0)
  )
);
create unique index matches_external_id_idx
  on public.matches(competition_edition_id, external_id)
  where external_id is not null;

create table public.standing_entries (
  id uuid primary key default gen_random_uuid(),
  competition_edition_id uuid not null references public.competition_editions(id) on delete cascade,
  team_season_id uuid references public.team_seasons(id) on delete restrict,
  opponent_id uuid references public.opponents(id) on delete restrict,
  position smallint not null check (position > 0),
  played smallint not null default 0 check (played >= 0),
  won smallint not null default 0 check (won >= 0),
  drawn smallint not null default 0 check (drawn >= 0),
  lost smallint not null default 0 check (lost >= 0),
  goals_for smallint not null default 0 check (goals_for >= 0),
  goals_against smallint not null default 0 check (goals_against >= 0),
  points smallint not null default 0 check (points >= 0),
  goal_difference smallint generated always as (goals_for - goals_against) stored,
  is_public boolean not null default true,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  unique (competition_edition_id, position),
  check (num_nonnulls(team_season_id, opponent_id) = 1),
  check (played = won + drawn + lost)
);
create unique index standing_entries_internal_team_idx
  on public.standing_entries(competition_edition_id, team_season_id)
  where team_season_id is not null;
create unique index standing_entries_opponent_idx
  on public.standing_entries(competition_edition_id, opponent_id)
  where opponent_id is not null;

create index media_assets_created_at_idx on public.media_assets(created_at desc);
create index media_assets_uploaded_by_idx on public.media_assets(uploaded_by);
create index teams_default_image_media_idx on public.teams(default_image_media_id);
create index players_photo_media_idx on public.players(photo_media_id);
create index staff_members_photo_media_idx on public.staff_members(photo_media_id);
create index opponents_crest_media_idx on public.opponents(crest_media_id);
create index team_seasons_season_id_idx on public.team_seasons(season_id);
create index team_seasons_image_media_idx on public.team_seasons(image_media_id);
create index player_memberships_team_idx on public.player_team_memberships(team_season_id, status, display_order);
create index player_memberships_player_idx on public.player_team_memberships(player_id);
create index staff_memberships_team_idx on public.team_staff_memberships(team_season_id, status, display_order);
create index competition_editions_season_idx on public.competition_editions(season_id);
create index competition_team_entries_team_idx on public.competition_team_entries(team_season_id);
create index matches_team_kickoff_idx on public.matches(team_season_id, kickoff_at desc);
create index matches_opponent_idx on public.matches(opponent_id);
create index matches_venue_idx on public.matches(venue_id);
create index matches_status_kickoff_idx on public.matches(status, kickoff_at);
create index matches_competition_kickoff_idx on public.matches(competition_edition_id, kickoff_at);
create index standings_edition_position_idx on public.standing_entries(competition_edition_id, position);

do $$
declare table_name text;
begin
  foreach table_name in array array[
    'media_assets', 'seasons', 'teams', 'players', 'staff_members', 'competitions',
    'opponents', 'venues', 'article_categories', 'partner_tiers', 'team_seasons',
    'player_team_memberships', 'team_staff_memberships', 'competition_editions',
    'matches', 'standing_entries'
  ]
  loop
    execute format(
      'create trigger %I_set_updated_at before update on public.%I for each row execute function public.set_updated_at()',
      table_name,
      table_name
    );
  end loop;
end;
$$;

commit;
