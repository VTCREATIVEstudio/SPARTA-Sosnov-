begin;

do $$
declare table_name text;
begin
  foreach table_name in array array[
    'media_assets', 'seasons', 'teams', 'players', 'staff_members', 'competitions',
    'opponents', 'venues', 'article_categories', 'partner_tiers', 'team_seasons',
    'player_team_memberships', 'team_staff_memberships', 'competition_editions',
    'competition_team_entries', 'matches', 'standing_entries', 'club_pages',
    'articles', 'galleries', 'gallery_media', 'partners', 'events', 'site_settings',
    'redirects', 'audit_log'
  ]
  loop
    execute format('alter table public.%I enable row level security', table_name);
    execute format('alter table public.%I force row level security', table_name);
  end loop;
end;
$$;

create policy media_public_read on public.media_assets
for select to anon
using (bucket_id = 'club-public' and status = 'active');
create policy media_admin_read on public.media_assets
for select to authenticated using ((select private.has_capability('media.read')));
create policy media_admin_insert on public.media_assets
for insert to authenticated
with check ((select private.has_capability('media.manage')));
create policy media_admin_update on public.media_assets
for update to authenticated
using ((select private.has_capability('media.manage')))
with check ((select private.has_capability('media.manage')));
create policy media_admin_delete on public.media_assets
for delete to authenticated
using ((select private.has_capability('media.manage')));

create policy seasons_public_read on public.seasons
for select to anon using (status = 'active');
create policy teams_public_read on public.teams
for select to anon using (status = 'active');
create policy players_public_read on public.players
for select to anon using (publication_status = 'published');
create policy staff_public_read on public.staff_members
for select to anon using (publication_status = 'published');
create policy competitions_public_read on public.competitions
for select to anon using (status = 'active');
create policy opponents_public_read on public.opponents
for select to anon using (status = 'active');
create policy venues_public_read on public.venues
for select to anon using (status = 'active');
create policy categories_public_read on public.article_categories
for select to anon using (is_active);
create policy partner_tiers_public_read on public.partner_tiers
for select to anon using (is_active);
create policy team_seasons_public_read on public.team_seasons
for select to anon using (is_active);

create policy player_memberships_public_read on public.player_team_memberships
for select to anon
using (
  status = 'active'
  and exists (
    select 1 from public.players p
    join public.team_seasons ts on ts.id = team_season_id
    where p.id = player_id and p.publication_status = 'published' and ts.is_active
  )
);

create policy staff_memberships_public_read on public.team_staff_memberships
for select to anon
using (
  status = 'active'
  and exists (
    select 1 from public.staff_members sm
    join public.team_seasons ts on ts.id = team_season_id
    where sm.id = staff_member_id and sm.publication_status = 'published' and ts.is_active
  )
);

create policy competition_editions_public_read on public.competition_editions
for select to anon using (status = 'active');
create policy competition_entries_public_read on public.competition_team_entries
for select to anon
using (
  exists (select 1 from public.competition_editions ce where ce.id = competition_edition_id and ce.status = 'active')
);
create policy matches_public_read on public.matches
for select to anon using (is_public);
create policy standings_public_read on public.standing_entries
for select to anon using (is_public);

do $$
declare table_name text;
begin
  foreach table_name in array array[
    'seasons', 'teams', 'players', 'staff_members', 'competitions', 'opponents',
    'venues', 'team_seasons', 'player_team_memberships', 'team_staff_memberships',
    'competition_editions', 'competition_team_entries', 'matches', 'standing_entries'
  ]
  loop
    execute format(
      'create policy %I_admin_read on public.%I for select to authenticated using ((select private.has_capability(''sports.read'')))',
      table_name,
      table_name
    );
    execute format(
      'create policy %I_admin_insert on public.%I for insert to authenticated with check ((select private.has_capability(''sports.manage'')))',
      table_name,
      table_name
    );
    execute format(
      'create policy %I_admin_update on public.%I for update to authenticated using ((select private.has_capability(''sports.manage''))) with check ((select private.has_capability(''sports.manage'')))',
      table_name,
      table_name
    );
    execute format(
      'create policy %I_admin_delete on public.%I for delete to authenticated using ((select private.has_capability(''sports.manage'')))',
      table_name,
      table_name
    );
  end loop;
end;
$$;

create policy categories_admin_read on public.article_categories
for select to authenticated using ((select private.has_capability('content.read')));
create policy categories_admin_insert on public.article_categories
for insert to authenticated with check ((select private.has_capability('content.manage')));
create policy categories_admin_update on public.article_categories
for update to authenticated
using ((select private.has_capability('content.manage')))
with check ((select private.has_capability('content.manage')));
create policy categories_admin_delete on public.article_categories
for delete to authenticated using ((select private.has_capability('content.manage')));

create policy partner_tiers_admin_read on public.partner_tiers
for select to authenticated using ((select private.has_capability('content.read')));
create policy partner_tiers_admin_insert on public.partner_tiers
for insert to authenticated with check ((select private.has_capability('partners.manage')));
create policy partner_tiers_admin_update on public.partner_tiers
for update to authenticated
using ((select private.has_capability('partners.manage')))
with check ((select private.has_capability('partners.manage')));
create policy partner_tiers_admin_delete on public.partner_tiers
for delete to authenticated using ((select private.has_capability('partners.manage')));

create policy club_pages_public_read on public.club_pages
for select to anon
using (publication_status = 'published' and published_at <= timezone('utc', now()));
create policy articles_public_read on public.articles
for select to anon
using (publication_status = 'published' and published_at <= timezone('utc', now()));
create policy galleries_public_read on public.galleries
for select to anon
using (publication_status = 'published' and published_at <= timezone('utc', now()));
create policy gallery_media_public_read on public.gallery_media
for select to anon
using (
  exists (
    select 1 from public.galleries g
    where g.id = gallery_id
      and g.publication_status = 'published'
      and g.published_at <= timezone('utc', now())
  )
);
create policy partners_public_read on public.partners
for select to anon using (is_active);
create policy events_public_read on public.events
for select to anon
using (publication_status = 'published' and published_at <= timezone('utc', now()));
create policy site_settings_public_read on public.site_settings
for select to anon, authenticated using (true);
create policy redirects_public_read on public.redirects
for select to anon using (is_active);

do $$
declare table_name text;
begin
  foreach table_name in array array['club_pages', 'articles', 'galleries', 'gallery_media']
  loop
    execute format(
      'create policy %I_admin_read on public.%I for select to authenticated using ((select private.has_capability(''content.read'')))',
      table_name,
      table_name
    );
    execute format(
      'create policy %I_admin_insert on public.%I for insert to authenticated with check ((select private.has_capability(''content.manage'')))',
      table_name,
      table_name
    );
    execute format(
      'create policy %I_admin_update on public.%I for update to authenticated using ((select private.has_capability(''content.manage''))) with check ((select private.has_capability(''content.manage'')))',
      table_name,
      table_name
    );
    execute format(
      'create policy %I_admin_delete on public.%I for delete to authenticated using ((select private.has_capability(''content.manage'')))',
      table_name,
      table_name
    );
  end loop;
end;
$$;

create policy partners_admin_read on public.partners
for select to authenticated using ((select private.has_capability('content.read')));
create policy partners_admin_insert on public.partners
for insert to authenticated with check ((select private.has_capability('partners.manage')));
create policy partners_admin_update on public.partners
for update to authenticated
using ((select private.has_capability('partners.manage')))
with check ((select private.has_capability('partners.manage')));
create policy partners_admin_delete on public.partners
for delete to authenticated using ((select private.has_capability('partners.manage')));

create policy events_admin_read on public.events
for select to authenticated using ((select private.has_capability('content.read')));
create policy events_admin_insert on public.events
for insert to authenticated with check ((select private.has_capability('events.manage')));
create policy events_admin_update on public.events
for update to authenticated
using ((select private.has_capability('events.manage')))
with check ((select private.has_capability('events.manage')));
create policy events_admin_delete on public.events
for delete to authenticated using ((select private.has_capability('events.manage')));

create policy settings_admin_update on public.site_settings
for update to authenticated
using ((select private.has_capability('settings.manage')))
with check ((select private.has_capability('settings.manage')));
create policy redirects_admin_read on public.redirects
for select to authenticated using ((select private.has_capability('redirects.manage')));
create policy redirects_admin_insert on public.redirects
for insert to authenticated with check ((select private.has_capability('redirects.manage')));
create policy redirects_admin_update on public.redirects
for update to authenticated
using ((select private.has_capability('redirects.manage')))
with check ((select private.has_capability('redirects.manage')));
create policy redirects_admin_delete on public.redirects
for delete to authenticated using ((select private.has_capability('redirects.manage')));
create policy audit_super_read on public.audit_log
for select to authenticated using ((select private.has_capability('audit.read')));

-- Data API grants are explicit. Supabase no longer guarantees automatic
-- exposure of newly created public tables, and grants are separate from RLS.
grant usage on schema public to anon, authenticated, service_role;

-- Local and hosted projects may have historical default grants. Reset the
-- anonymous role first so the allow-list below is deterministic.
revoke all privileges on all tables in schema public from anon;
revoke all privileges on all sequences in schema public from anon;

grant select on table
  public.media_assets,
  public.seasons,
  public.teams,
  public.players,
  public.staff_members,
  public.competitions,
  public.opponents,
  public.venues,
  public.article_categories,
  public.partner_tiers,
  public.team_seasons,
  public.player_team_memberships,
  public.team_staff_memberships,
  public.competition_editions,
  public.competition_team_entries,
  public.matches,
  public.standing_entries,
  public.club_pages,
  public.articles,
  public.galleries,
  public.gallery_media,
  public.partners,
  public.events,
  public.site_settings,
  public.redirects
to anon;

grant select, insert, update, delete on all tables in schema public to authenticated;
grant all privileges on all tables in schema public to service_role;
grant usage, select on all sequences in schema public to service_role;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values
  ('club-public', 'club-public', false, 26214400, array['image/jpeg', 'image/png', 'image/webp', 'image/avif', 'image/svg+xml']),
  ('club-originals', 'club-originals', false, 26214400, array['image/jpeg', 'image/png', 'image/webp', 'image/avif', 'image/svg+xml'])
on conflict (id) do update set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

create policy storage_public_variants_read on storage.objects
for select to anon
using (bucket_id = 'club-public');

create policy storage_media_admin_read on storage.objects
for select to authenticated
using (bucket_id in ('club-public', 'club-originals') and (select private.has_capability('media.read')));

create policy storage_media_admin_insert on storage.objects
for insert to authenticated
with check (bucket_id in ('club-public', 'club-originals') and (select private.has_capability('media.manage')));

create policy storage_media_admin_update on storage.objects
for update to authenticated
using (bucket_id in ('club-public', 'club-originals') and (select private.has_capability('media.manage')))
with check (bucket_id in ('club-public', 'club-originals') and (select private.has_capability('media.manage')));

create policy storage_media_admin_delete on storage.objects
for delete to authenticated
using (bucket_id in ('club-public', 'club-originals') and (select private.has_capability('media.manage')));

commit;
