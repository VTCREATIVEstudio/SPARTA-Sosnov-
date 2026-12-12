begin;

drop policy if exists media_public_read on public.media_assets;
create policy media_public_read on public.media_assets
for select to anon
using (
  bucket_id = 'club-public'
  and status = 'active'
  and rights_status = 'approved'
  and usage_target is not null
  and mime_type = 'image/webp'
  and object_path = 'assets/' || id::text || '/public.webp'
  and original_object_path is not null
  and alt_text is not null and length(btrim(alt_text)) > 0
  and source_note is not null and length(btrim(source_note)) > 0
  and rights_holder is not null and length(btrim(rights_holder)) > 0
  and (
    exists (
      select 1 from public.teams t
      join public.team_seasons ts on ts.team_id = t.id and ts.is_active
      join public.seasons s on s.id = ts.season_id and s.status = 'active' and s.is_current
      where t.default_image_media_id = media_assets.id and t.status = 'active'
    )
    or exists (
      select 1 from public.team_seasons ts
      join public.teams t on t.id = ts.team_id
      join public.seasons s on s.id = ts.season_id
      where ts.image_media_id = media_assets.id and ts.is_active and t.status = 'active'
        and s.status = 'active' and s.is_current
    )
    or exists (
      select 1 from public.players p
      join public.player_team_memberships ptm on ptm.player_id = p.id
      join public.team_seasons ts on ts.id = ptm.team_season_id and ts.is_active
      join public.seasons s on s.id = ts.season_id and s.status = 'active' and s.is_current
      join public.teams t on t.id = ts.team_id and t.status = 'active'
      where p.photo_media_id = media_assets.id and media_assets.usage_target = 'player_photo'
        and p.publication_status = 'published'
        and ptm.status = 'active'
        and (ptm.starts_on is null or ptm.starts_on <= timezone('Europe/Prague', now())::date)
        and (ptm.ends_on is null or ptm.ends_on >= timezone('Europe/Prague', now())::date)
    )
    or exists (
      select 1 from public.staff_members sm
      join public.team_staff_memberships tsm on tsm.staff_member_id = sm.id
      join public.team_seasons ts on ts.id = tsm.team_season_id and ts.is_active
      join public.seasons s on s.id = ts.season_id and s.status = 'active' and s.is_current
      join public.teams t on t.id = ts.team_id and t.status = 'active'
      where sm.photo_media_id = media_assets.id and sm.publication_status = 'published'
        and tsm.status = 'active'
        and (tsm.starts_on is null or tsm.starts_on <= timezone('Europe/Prague', now())::date)
        and (tsm.ends_on is null or tsm.ends_on >= timezone('Europe/Prague', now())::date)
    )
    or exists (
      select 1 from public.matches ma
      join public.opponents o on o.id = ma.opponent_id and o.status = 'active'
      where o.crest_media_id = media_assets.id and ma.is_public and not ma.is_archived
    )
    or exists (
      select 1 from public.articles a
      where a.cover_media_id = media_assets.id and a.publication_status = 'published'
        and a.published_at <= timezone('utc', now())
    )
    or exists (
      select 1 from public.galleries g
      where g.cover_media_id = media_assets.id and g.publication_status = 'published'
        and g.published_at <= timezone('utc', now())
    )
    or exists (
      select 1 from public.gallery_media gm
      join public.galleries g on g.id = gm.gallery_id
      where gm.media_id = media_assets.id and g.publication_status = 'published'
        and g.published_at <= timezone('utc', now())
    )
    or exists (
      select 1 from public.partners p
      join public.partner_tiers t on t.id = p.partner_tier_id and t.is_active
      where p.logo_media_id = media_assets.id and p.is_active and media_assets.usage_target = 'partner_logo'
    )
    or exists (
      select 1 from public.events e
      where e.image_media_id = media_assets.id and e.publication_status = 'published'
        and e.published_at <= timezone('utc', now())
    )
    or exists (select 1 from public.site_settings s where s.singleton and s.favicon_media_id = media_assets.id)
    or exists (
      select 1 from public.homepage_versions hv
      where hv.version_status = 'published'
        and hv.published_at <= timezone('utc', now())
        and (
          (hv.desktop_media_id = media_assets.id and media_assets.usage_target = 'homepage_hero_desktop')
          or (hv.mobile_media_id = media_assets.id and media_assets.usage_target = 'homepage_hero_mobile')
        )
    )
  )
);

commit;
