begin;

insert into public.seasons (id, name, slug, starts_on, ends_on, is_current, status)
values ('11111111-1111-4111-8111-111111111111', '2026/27', '2026-27', '2026-07-01', '2027-06-30', true, 'active')
on conflict (id) do update set
  name = excluded.name,
  slug = excluded.slug,
  starts_on = excluded.starts_on,
  ends_on = excluded.ends_on,
  is_current = excluded.is_current,
  status = excluded.status;

insert into public.teams (id, name, slug, category, description, status)
values (
  '22222222-2222-4222-8222-222222222222',
  'SPARTA Sosnová A',
  'a-tym',
  'Muži',
  'A-tým fotbalového klubu SPARTA Sosnová.',
  'active'
)
on conflict (id) do update set
  name = excluded.name,
  slug = excluded.slug,
  category = excluded.category,
  description = excluded.description,
  status = excluded.status;

insert into public.team_seasons (id, team_id, season_id, is_active, display_order)
values (
  '33333333-3333-4333-8333-333333333333',
  '22222222-2222-4222-8222-222222222222',
  '11111111-1111-4111-8111-111111111111',
  true,
  10
)
on conflict (id) do update set is_active = excluded.is_active, display_order = excluded.display_order;

insert into public.competitions (id, name, slug, organizer, category, status)
values (
  '44444444-4444-4444-8444-444444444444',
  'MACRON 8. liga — Českolipská',
  'macron-8-liga-ceskolipska',
  'FAČR',
  'Muži',
  'active'
)
on conflict (id) do update set name = excluded.name, organizer = excluded.organizer, category = excluded.category;

insert into public.competition_editions (
  id, competition_id, season_id, display_name, external_id, external_url, status
)
values (
  '55555555-5555-4555-8555-555555555555',
  '44444444-4444-4444-8444-444444444444',
  '11111111-1111-4111-8111-111111111111',
  'MACRON 8. liga — Českolipská 2026/27',
  'fd1bb506-89b7-41ce-a984-e1865d4fd6f5',
  'https://www.fotbal.cz/souteze/turnaje/hlavni/fd1bb506-89b7-41ce-a984-e1865d4fd6f5',
  'active'
)
on conflict (id) do update set
  display_name = excluded.display_name,
  external_id = excluded.external_id,
  external_url = excluded.external_url,
  status = excluded.status;

insert into public.competition_team_entries (id, competition_edition_id, team_season_id)
values (
  '56565656-5656-4565-8565-565656565656',
  '55555555-5555-4555-8555-555555555555',
  '33333333-3333-4333-8333-333333333333'
)
on conflict (competition_edition_id, team_season_id) do nothing;

insert into public.venues (id, name, slug, status)
values (
  '66666666-6666-4666-8666-666666666666',
  'Hřiště SPARTA Sosnová',
  'hriste-sparta-sosnova',
  'active'
)
on conflict (id) do update set
  name = excluded.name,
  status = excluded.status;

insert into public.partner_tiers (id, name, slug, display_order, is_active)
values
  ('77777777-7777-4777-8777-777777777771', 'Hlavní partner', 'hlavni-partner', 10, true),
  ('77777777-7777-4777-8777-777777777772', 'Oficiální partner', 'oficialni-partner', 20, true)
on conflict (id) do update set
  name = excluded.name,
  slug = excluded.slug,
  display_order = excluded.display_order,
  is_active = excluded.is_active;

insert into public.partners (
  id, name, slug, partner_tier_id, description, display_order, is_active
)
values (
  '88888888-8888-4888-8888-888888888888',
  'Avej VENDING s.r.o.',
  'avej-vending',
  '77777777-7777-4777-8777-777777777771',
  'Hlavní partner fotbalového klubu SPARTA Sosnová.',
  10,
  true
)
on conflict (id) do update set
  name = excluded.name,
  partner_tier_id = excluded.partner_tier_id,
  description = excluded.description,
  display_order = excluded.display_order,
  is_active = excluded.is_active;

insert into public.article_categories (id, name, slug, display_order, is_active)
values
  ('99999999-9999-4999-8999-999999999991', 'Klub', 'klub', 10, true),
  ('99999999-9999-4999-8999-999999999992', 'A-tým', 'a-tym', 20, true),
  ('99999999-9999-4999-8999-999999999993', 'Výsledky', 'vysledky', 30, true)
on conflict (id) do update set
  name = excluded.name,
  slug = excluded.slug,
  display_order = excluded.display_order,
  is_active = excluded.is_active;

insert into public.opponents (id, name, normalized_name, status)
values
  ('cccccccc-cccc-4ccc-8ccc-ccccccccccc1', 'Brniště', 'brniště', 'active'),
  ('cccccccc-cccc-4ccc-8ccc-ccccccccccc2', 'Zahrádky', 'zahrádky', 'active')
on conflict (id) do update set name = excluded.name, normalized_name = excluded.normalized_name, status = excluded.status;

insert into public.site_settings (
  singleton, official_name, founded_year, default_meta_title,
  default_meta_description, contact, social_links
)
values (
  true,
  'SPARTA Sosnová',
  1965,
  'SPARTA Sosnová — oficiální klubový web',
  'Oficiální web fotbalového klubu SPARTA Sosnová. Zápasy, výsledky, novinky a dění v klubu.',
  '{}'::jsonb,
  '[]'::jsonb
)
on conflict (singleton) do update set
  official_name = excluded.official_name,
  founded_year = excluded.founded_year,
  default_meta_title = excluded.default_meta_title,
  default_meta_description = excluded.default_meta_description,
  contact = excluded.contact,
  social_links = excluded.social_links;

commit;
