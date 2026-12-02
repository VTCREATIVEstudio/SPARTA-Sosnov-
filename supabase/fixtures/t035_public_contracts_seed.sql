-- Synthetic-only data for the six Supabase public contract integration tests.
-- Apply only to a fresh isolated local Supabase project.
begin;

truncate table
  public.audit_log,
  public.redirects,
  public.site_settings,
  public.events,
  public.partners,
  public.gallery_media,
  public.galleries,
  public.articles,
  public.club_pages,
  public.standing_entries,
  public.standing_snapshots,
  public.matches,
  public.competition_team_entries,
  public.competition_editions,
  public.team_staff_memberships,
  public.player_team_memberships,
  public.team_seasons,
  public.teams,
  public.players,
  public.staff_members,
  public.article_categories,
  public.partner_tiers,
  public.seasons,
  public.competitions,
  public.data_import_batches,
  public.opponents,
  public.venues,
  public.media_assets
restart identity cascade;

insert into public.seasons (id, name, slug, starts_on, ends_on, is_current, status)
values ('30000000-0000-4000-8000-000000000001', 'Synthetic 2026/27', 'synthetic-2026-27', '2026-07-01', '2027-06-30', true, 'active');

insert into public.teams (id, name, slug, category, status)
values ('30000000-0000-4000-8000-000000000002', 'Testovací tým', 'a-tym', 'seniori', 'active');

insert into public.team_seasons (id, team_id, season_id, is_active, display_order)
values ('30000000-0000-4000-8000-000000000003', '30000000-0000-4000-8000-000000000002', '30000000-0000-4000-8000-000000000001', true, 1);

insert into public.players (id, first_name, last_name, display_name, slug, bio, publication_status)
select
  ('30000000-0000-4000-8000-' || lpad(n::text, 12, '0'))::uuid,
  'Testovací',
  'Hráč ' || n::text,
  'Testovací hráč ' || n::text,
  case when n = 1 then 't035-synthetic-player' else 't035-synthetic-player-' || n::text end,
  'Synthetic fixture only.',
  'published'
from generate_series(1, 3) as n;

insert into public.player_team_memberships (
  player_id, team_season_id, jersey_number, position, is_captain, display_order, status
)
select
  p.id,
  '30000000-0000-4000-8000-000000000003',
  n,
  case n when 1 then 'midfielder'::public.player_position when 2 then 'defender'::public.player_position else 'goalkeeper'::public.player_position end,
  n = 1,
  n,
  'active'
from generate_series(1, 3) as n
join public.players p on p.slug = case when n = 1 then 't035-synthetic-player' else 't035-synthetic-player-' || n::text end;

insert into public.staff_members (id, display_name, slug, publication_status)
values ('30000000-0000-4000-8000-000000000004', 'Syntetický trenér', 't035-synthetic-coach', 'published');

insert into public.team_staff_memberships (staff_member_id, team_season_id, role_key, display_order, status)
values ('30000000-0000-4000-8000-000000000004', '30000000-0000-4000-8000-000000000003', 'head_coach', 1, 'active');

insert into public.competitions (id, name, slug, status)
values ('30000000-0000-4000-8000-000000000005', 'Synthetic competition', 't035-synthetic-competition', 'active');

insert into public.competition_editions (id, competition_id, season_id, display_name, status)
values ('30000000-0000-4000-8000-000000000006', '30000000-0000-4000-8000-000000000005', '30000000-0000-4000-8000-000000000001', 'Synthetic 2026/27', 'active');

insert into public.competition_team_entries (competition_edition_id, team_season_id)
values ('30000000-0000-4000-8000-000000000006', '30000000-0000-4000-8000-000000000003');

insert into public.data_import_batches (
  id, source_key, source_file_name, provenance, review_status,
  independently_verified, live_synchronized
)
values (
  '30000000-0000-4000-8000-000000000011',
  't035-synthetic-public-contracts',
  't035_public_contracts_seed.sql',
  'Synthetic-only test fixture; not imported club data or source evidence.',
  'admin_edit', false, false
);

insert into public.standing_snapshots (id, competition_edition_id, import_batch_id)
values (
  '30000000-0000-4000-8000-000000000012',
  '30000000-0000-4000-8000-000000000006',
  '30000000-0000-4000-8000-000000000011'
);

insert into public.opponents (id, name, normalized_name, status)
values ('30000000-0000-4000-8000-000000000007', 'Synthetic opponent', 'synthetic opponent', 'active');

insert into public.venues (id, name, slug, city, status)
values ('30000000-0000-4000-8000-000000000008', 'Synthetic ground', 't035-synthetic-ground', 'Sosnová', 'active');

insert into public.matches (
  id, slug, team_season_id, opponent_id, competition_edition_id, venue_id,
  kickoff_at, club_side, status, is_public
)
values (
  '30000000-0000-4000-8000-000000000009', 't035-synthetic-match',
  '30000000-0000-4000-8000-000000000003', '30000000-0000-4000-8000-000000000007',
  '30000000-0000-4000-8000-000000000006', '30000000-0000-4000-8000-000000000008',
  '2026-12-20T14:00:00Z', 'home', 'scheduled', true
);

insert into public.standing_entries (
  snapshot_id, competition_edition_id, team_season_id, position, played, won, drawn, lost,
  goals_for, goals_against, points, is_public
)
values (
  '30000000-0000-4000-8000-000000000012',
  '30000000-0000-4000-8000-000000000006',
  '30000000-0000-4000-8000-000000000003',
  1, 0, 0, 0, 0, 0, 0, 0, true
);

update public.standing_snapshots
set is_published = true
where id = '30000000-0000-4000-8000-000000000012';

insert into public.article_categories (id, name, slug, display_order, is_active)
values ('30000000-0000-4000-8000-000000000010', 'Synthetic category', 't035-synthetic-category', 1, true);

insert into public.articles (
  id, title, slug, excerpt, body, publication_status, published_at,
  category_id, team_id, match_id
)
select
  ('30000000-0000-4000-8000-' || lpad((100 + n)::text, 12, '0'))::uuid,
  'Synthetic article ' || n::text,
  't035-synthetic-article-' || lpad(n::text, 2, '0'),
  'Synthetic public integration article number ' || n::text || '.',
  '{"version":1,"blocks":[{"type":"paragraph","text":"Synthetic integration fixture only."}]}'::jsonb,
  'published',
  '2026-10-08T12:00:00Z',
  '30000000-0000-4000-8000-000000000010',
  '30000000-0000-4000-8000-000000000002',
  case
    when n = 1 then '30000000-0000-4000-8000-000000000009'::uuid
    else null
  end
from generate_series(1, 13) as n;

insert into public.media_assets (
  id, bucket_id, object_path, original_filename, mime_type, size_bytes,
  width, height, alt_text, status
)
select
  ('30000000-0000-4000-8000-' || lpad((200 + n)::text, 12, '0'))::uuid,
  'club-public',
  'galleries/t035-synthetic-album-' || lpad(n::text, 2, '0') || '/synthetic.webp',
  'synthetic-fixture.webp',
  'image/webp',
  64,
  1200,
  800,
  'Synthetic test image ' || n::text,
  'active'
from generate_series(1, 13) as n;

insert into public.galleries (id, title, slug, description, publication_status, published_at)
select
  ('30000000-0000-4000-8000-' || lpad((300 + n)::text, 12, '0'))::uuid,
  'Synthetic album ' || n::text,
  't035-synthetic-gallery-' || lpad(n::text, 2, '0'),
  'Synthetic gallery fixture ' || n::text || '.',
  'published',
  '2026-10-08T12:00:00Z'
from generate_series(1, 13) as n;

insert into public.gallery_media (gallery_id, media_id, display_order, alt_text)
select
  g.id,
  m.id,
  1,
  'Synthetic gallery image ' || n::text
from generate_series(1, 13) as n
join public.galleries g on g.slug = 't035-synthetic-gallery-' || lpad(n::text, 2, '0')
join public.media_assets m on m.object_path = 'galleries/t035-synthetic-album-' || lpad(n::text, 2, '0') || '/synthetic.webp';

insert into public.partner_tiers (id, name, slug, display_order, is_active)
values ('30000000-0000-4000-8000-000000000011', 'Synthetic tier', 't035-synthetic-tier', 1, true);

insert into public.partners (name, slug, partner_tier_id, description, display_order, is_active)
values ('Synthetic partner', 't035-synthetic-partner', '30000000-0000-4000-8000-000000000011', 'Synthetic public integration fixture.', 1, true);

insert into public.events (title, slug, description, starts_at, publication_status, published_at, team_id)
values ('Synthetic club event', 't035-synthetic-event', 'Synthetic public event fixture.', '2026-12-21T10:00:00Z', 'published', '2026-10-08T12:00:00Z', '30000000-0000-4000-8000-000000000002');

insert into public.site_settings (
  singleton, official_name, default_meta_title, default_meta_description, contact, social_links
)
values (
  true, 'SPARTA Sosnová', 'SPARTA Sosnová — synthetic test', 'Synthetic integration settings.', '{}'::jsonb, '[]'::jsonb
);

commit;
