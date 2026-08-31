begin;

-- Schválená produkční klubová data. Zápasy zůstávají mimo migraci,
-- dokud nejsou ověřeny přesné časy výkopů z oficiálního zdroje FAČR.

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
on conflict (id) do update set name = excluded.name, status = excluded.status;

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
on conflict (id) do update set
  name = excluded.name,
  normalized_name = excluded.normalized_name,
  status = excluded.status;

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

with player_data(first_name, last_name, display_name, slug) as (
  values
    ('Jiří', 'Bečvářík', 'Jiří Bečvářík', 'jiri-becvarik'),
    ('David', 'Bílý', 'David Bílý', 'david-bily'),
    ('Pavel', 'Bílý', 'Pavel Bílý', 'pavel-bily'),
    ('Václav', 'Bradáč', 'Václav Bradáč', 'vaclav-bradac'),
    ('David', 'Černý', 'David Černý', 'david-cerny'),
    ('Jaroslav', 'Dvořák', 'Jaroslav Dvořák', 'jaroslav-dvorak'),
    ('Michal', 'Fialka', 'Michal Fialka', 'michal-fialka'),
    ('Antonín', 'Gavlík', 'Antonín Gavlík', 'antonin-gavlik'),
    ('Tomáš', 'Hamata', 'Tomáš Hamata', 'tomas-hamata'),
    ('Tomáš', 'Hřebřina', 'Tomáš Hřebřina', 'tomas-hrebrina'),
    ('Radek', 'Chyna', 'Radek Chyna', 'radek-chyna'),
    ('Ondřej', 'Kočí', 'Ondřej Kočí', 'ondrej-koci'),
    ('Jiří', 'Koleřík', 'Jiří Koleřík', 'jiri-kolerik'),
    ('Jaroslav', 'Kolínský', 'Jaroslav Kolínský', 'jaroslav-kolinsky'),
    ('Pavel', 'Kolík', 'Pavel Kolík', 'pavel-kolik'),
    ('David', 'Kůha', 'David Kůha', 'david-kuha'),
    ('Daniel', 'Kýček', 'Daniel Kýček', 'daniel-kycek'),
    ('Martin', 'Mandík', 'Martin Mandík', 'martin-mandik'),
    ('Jakub', 'Miner', 'Jakub Miner', 'jakub-miner'),
    ('Pavel', 'Nedbal', 'Pavel Nedbal', 'pavel-nedbal'),
    ('Jakub', 'Němec', 'Jakub Němec', 'jakub-nemec'),
    ('Miroslav', 'Novák', 'Miroslav Novák', 'miroslav-novak'),
    ('Šimon', 'Ota', 'Šimon Ota', 'simon-ota'),
    ('Michal', 'Podroužek', 'Michal Podroužek', 'michal-podrouzek'),
    ('Jakub', 'Poláček', 'Jakub Poláček', 'jakub-polacek'),
    ('Kamil', 'Ritschel', 'Kamil Ritschel', 'kamil-ritschel'),
    ('Ondřej', 'Ritschel', 'Ondřej Ritschel', 'ondrej-ritschel'),
    ('Jakub', 'Říha', 'Jakub Říha', 'jakub-riha'),
    ('Zdeněk', 'Sameš', 'Zdeněk Sameš', 'zdenek-sames-8'),
    ('Zdeněk', 'Sameš', 'Zdeněk Sameš', 'zdenek-sames-22'),
    ('Miroslav', 'Sellner', 'Miroslav Sellner', 'miroslav-sellner'),
    ('Milan', 'Stipčanko', 'Milan Stipčanko', 'milan-stipcanko'),
    ('Robert', 'Stipčanko', 'Robert Stipčanko', 'robert-stipcanko'),
    ('Václav', 'Tima', 'Václav Tima', 'vaclav-tima'),
    ('Jakub', 'Trmečka', 'Jakub Trmečka', 'jakub-trmecka'),
    ('Bohumil', 'Živý', 'Bohumil Živý', 'bohumil-zivy')
)
insert into public.players (first_name, last_name, display_name, slug, publication_status)
select first_name, last_name, display_name, slug, 'published'::public.publication_status
from player_data
on conflict (slug) do update set
  first_name = excluded.first_name,
  last_name = excluded.last_name,
  display_name = excluded.display_name,
  publication_status = excluded.publication_status;

with membership_data(slug, jersey_number, position, is_captain, display_order) as (
  values
    ('jiri-becvarik', 5, 'forward', false, 10),
    ('david-bily', 15, 'forward', false, 20),
    ('pavel-bily', 47, 'midfielder', false, 30),
    ('vaclav-bradac', 88, 'goalkeeper', false, 40),
    ('david-cerny', 20, 'midfielder', false, 50),
    ('jaroslav-dvorak', 12, 'defender', false, 60),
    ('michal-fialka', 16, 'midfielder', false, 70),
    ('antonin-gavlik', 2, 'midfielder', false, 80),
    ('tomas-hamata', 4, 'midfielder', false, 90),
    ('tomas-hrebrina', 6, 'defender', false, 100),
    ('radek-chyna', 99, 'forward', false, 110),
    ('ondrej-koci', 42, 'defender', false, 120),
    ('jiri-kolerik', 40, 'defender', false, 130),
    ('jaroslav-kolinsky', 30, 'defender', false, 140),
    ('pavel-kolik', 17, 'midfielder', false, 150),
    ('david-kuha', 21, 'midfielder', false, 160),
    ('daniel-kycek', null, 'forward', false, 170),
    ('martin-mandik', 26, 'midfielder', false, 180),
    ('jakub-miner', 41, 'midfielder', false, 190),
    ('pavel-nedbal', 3, 'defender', false, 200),
    ('jakub-nemec', 10, 'midfielder', false, 210),
    ('miroslav-novak', 25, 'midfielder', false, 220),
    ('simon-ota', 24, 'defender', false, 230),
    ('michal-podrouzek', 11, 'midfielder', true, 240),
    ('jakub-polacek', 13, 'goalkeeper', false, 250),
    ('kamil-ritschel', 44, 'defender', false, 260),
    ('ondrej-ritschel', 14, 'defender', false, 270),
    ('jakub-riha', 23, 'defender', false, 280),
    ('zdenek-sames-8', 8, 'defender', false, 290),
    ('zdenek-sames-22', 22, 'defender', false, 300),
    ('miroslav-sellner', 7, 'midfielder', false, 310),
    ('milan-stipcanko', 9, 'midfielder', false, 320),
    ('robert-stipcanko', 1, 'forward', false, 330),
    ('vaclav-tima', 18, 'forward', false, 340),
    ('jakub-trmecka', 37, 'goalkeeper', false, 350),
    ('bohumil-zivy', 19, 'defender', false, 360)
)
insert into public.player_team_memberships (
  player_id, team_season_id, jersey_number, position, is_captain, display_order, status
)
select
  p.id,
  ts.id,
  m.jersey_number,
  m.position::public.player_position,
  m.is_captain,
  m.display_order,
  'active'::public.record_status
from membership_data m
join public.players p on p.slug = m.slug
join public.teams t on t.slug = 'a-tym'
join public.seasons s on s.slug = '2026-27'
join public.team_seasons ts on ts.team_id = t.id and ts.season_id = s.id
on conflict (player_id, team_season_id) do update set
  jersey_number = excluded.jersey_number,
  position = excluded.position,
  is_captain = excluded.is_captain,
  display_order = excluded.display_order,
  status = excluded.status;

with staff_data(display_name, slug) as (
  values
    ('Otomar Němeček', 'otomar-nemecek'),
    ('Daniel Kýček', 'daniel-kycek-trener')
)
insert into public.staff_members (display_name, slug, publication_status)
select display_name, slug, 'published'::public.publication_status
from staff_data
on conflict (slug) do update set
  display_name = excluded.display_name,
  publication_status = excluded.publication_status;

with staff_membership_data(slug, role_key, display_order) as (
  values
    ('otomar-nemecek', 'president', 10),
    ('daniel-kycek-trener', 'head_coach', 20)
)
insert into public.team_staff_memberships (
  staff_member_id, team_season_id, role_key, display_order, status
)
select
  sm.id,
  ts.id,
  d.role_key,
  d.display_order,
  'active'::public.record_status
from staff_membership_data d
join public.staff_members sm on sm.slug = d.slug
join public.teams t on t.slug = 'a-tym'
join public.seasons s on s.slug = '2026-27'
join public.team_seasons ts on ts.team_id = t.id and ts.season_id = s.id
on conflict (staff_member_id, team_season_id, role_key) do update set
  display_order = excluded.display_order,
  status = excluded.status;

insert into public.partners (
  name, slug, partner_tier_id, description, display_order, is_active
)
select
  data.name,
  data.slug,
  tier.id,
  data.description,
  data.display_order,
  true
from (
  values
    ('Obec Sosnová', 'obec-sosnova', 'Partner fotbalového klubu SPARTA Sosnová.', 20),
    ('VT CREATIVE studio', 'vt-creative-studio', 'Autor návrhu a vývoje nového klubového webu.', 30)
) as data(name, slug, description, display_order)
join public.partner_tiers tier on tier.slug = 'oficialni-partner'
on conflict (slug) do update set
  name = excluded.name,
  partner_tier_id = excluded.partner_tier_id,
  description = excluded.description,
  display_order = excluded.display_order,
  is_active = excluded.is_active;

update public.venues
set
  address_line = 'Sosnová 54',
  postal_code = '470 02',
  city = 'Česká Lípa'
where slug = 'hriste-sparta-sosnova';

update public.site_settings
set contact = jsonb_build_object(
  'addressLine', 'Sosnová 54',
  'postalCode', '470 02',
  'city', 'Česká Lípa',
  'email', 'vencl.k1992@gmail.com'
)
where singleton;

commit;
