begin;

create extension if not exists pgtap with schema extensions;

select plan(35);

insert into auth.users (id, email, raw_user_meta_data)
values
  ('e0000000-0000-4000-8000-000000000001', 'super@example.invalid', '{"display_name":"Test Super"}'),
  ('e0000000-0000-4000-8000-000000000002', 'content@example.invalid', '{"display_name":"Test Content"}'),
  ('e0000000-0000-4000-8000-000000000003', 'sports@example.invalid', '{"display_name":"Test Sports"}'),
  ('e0000000-0000-4000-8000-000000000004', 'member@example.invalid', '{"display_name":"Test Member"}');

insert into public.user_roles (user_id, role_id)
select 'e0000000-0000-4000-8000-000000000001', id from public.roles where key = 'super_admin';
insert into public.user_roles (user_id, role_id)
select 'e0000000-0000-4000-8000-000000000002', id from public.roles where key = 'content_admin';
insert into public.user_roles (user_id, role_id)
select 'e0000000-0000-4000-8000-000000000003', id from public.roles where key = 'sports_admin';

insert into public.players (id, first_name, last_name, display_name, slug, publication_status)
values
  (
    'e1000000-0000-4000-8000-000000000001',
    'Test',
    'Draft',
    'Test Draft',
    'test-draft',
    'draft'
  ),
  (
    'e1000000-0000-4000-8000-000000000002',
    'Test',
    'Published',
    'Test Published',
    'test-published',
    'published'
  );

-- Super Admin: všechny domény, audit a správa rolí.
select set_config(
  'request.jwt.claims',
  '{"sub":"e0000000-0000-4000-8000-000000000001","role":"authenticated"}',
  true
);
set local role authenticated;

select ok(private.has_capability('users.manage'), 'Super spravuje uživatele');
select ok(private.has_capability('content.manage'), 'Super spravuje obsah');
select ok(private.has_capability('sports.manage'), 'Super spravuje sport');
select ok(private.has_capability('settings.manage'), 'Super spravuje kontakty');
select lives_ok(
  $$update public.site_settings
    set contact = contact || '{"email":"super@example.invalid"}'::jsonb
    where singleton$$,
  'Super může změnit veřejné kontakty'
);
select lives_ok(
  $$select count(*) from public.audit_log$$,
  'Super může číst audit log'
);
select throws_ok(
  $$insert into public.audit_log (resource_type, action) values ('direct-write', 'create')$$,
  '42501',
  null,
  'Přímý zápis do audit logu blokuje RLS'
);
select lives_ok(
  $$
    insert into public.user_roles (user_id, role_id, assigned_by)
    select
      'e0000000-0000-4000-8000-000000000004',
      id,
      'e0000000-0000-4000-8000-000000000001'
    from public.roles where key = 'content_admin'
  $$,
  'Super může přiřadit klubovou roli'
);

reset role;

-- Content Admin: obsah ano, sport a role ne.
select set_config(
  'request.jwt.claims',
  '{"sub":"e0000000-0000-4000-8000-000000000002","role":"authenticated"}',
  true
);
set local role authenticated;

select ok(private.has_capability('content.manage'), 'Content spravuje obsah');
select ok(private.has_capability('media.manage'), 'Content spravuje média');
select ok(not private.has_capability('sports.manage'), 'Content nespravuje sport');
select ok(not private.has_capability('users.manage'), 'Content nespravuje role');
select ok(not private.has_capability('settings.manage'), 'Content nespravuje globální kontaktní nastavení');
update public.site_settings
set contact = site_settings.contact || '{"city":"master03-denied-contacts"}'::jsonb
where singleton;
select is(
  (select count(*)::integer
   from public.site_settings
   where contact->>'city' = 'master03-denied-contacts'),
  0,
  'Content nemůže změnit veřejné kontakty'
);
select lives_ok(
  $$
    insert into public.articles (title, slug, excerpt, body, category_id)
    values (
      'Testovací článek',
      'testovaci-clanek',
      'Dostatečně dlouhý testovací perex článku.',
      '{}'::jsonb,
      '99999999-9999-4999-8999-999999999991'
    )
  $$,
  'Content může vytvořit koncept článku'
);
select throws_ok(
  $$
    insert into public.matches (
      slug, team_season_id, opponent_id, competition_edition_id,
      kickoff_at, club_side, status
    ) values (
      'content-nesmi-zapas',
      '33333333-3333-4333-8333-333333333333',
      'cccccccc-cccc-4ccc-8ccc-ccccccccccc1',
      '55555555-5555-4555-8555-555555555555',
      '2026-09-01 15:00:00+02',
      'home',
      'scheduled'
    )
  $$,
  '42501',
  null,
  'Content nemůže vytvořit zápas'
);
select throws_ok(
  $$
    insert into public.user_roles (user_id, role_id)
    select 'e0000000-0000-4000-8000-000000000002', id
    from public.roles where key = 'sports_admin'
  $$,
  '42501',
  null,
  'Content nemůže přiřadit roli'
);
select throws_ok(
  $$insert into public.staff_members (display_name, slug, publication_status)
    values ('Test Content', 'pgtap-content-staff', 'draft')$$,
  '42501',
  null,
  'Content nemůže měnit vedení'
);

reset role;

-- Sports Admin: sport ano, obsah a partneři ne.
select set_config(
  'request.jwt.claims',
  '{"sub":"e0000000-0000-4000-8000-000000000003","role":"authenticated"}',
  true
);
set local role authenticated;

select ok(private.has_capability('sports.manage'), 'Sports spravuje sport');
select ok(private.has_capability('content.read'), 'Sports čte veřejný obsah');
select ok(not private.has_capability('content.manage'), 'Sports nespravuje obsah');
select ok(not private.has_capability('users.manage'), 'Sports nespravuje role');
select ok(not private.has_capability('settings.manage'), 'Sports nespravuje globální kontaktní nastavení');
select lives_ok(
  $$insert into public.opponents (name, normalized_name) values ('Test soupeř', 'test soupeř')$$,
  'Sports může vytvořit soupeře'
);
select lives_ok(
  $$insert into public.staff_members (display_name, slug, publication_status)
    values ('Test Sports Staff', 'pgtap-sports-staff', 'draft')$$,
  'Sports může založit skrytý koncept osoby vedení'
);
select lives_ok(
  $$insert into public.team_staff_memberships (staff_member_id, team_season_id, role_key, status)
    select id, '33333333-3333-4333-8333-333333333333', 'team_manager', 'inactive'
    from public.staff_members where slug = 'pgtap-sports-staff'$$,
  'Sports může založit neaktivní sezonní roli vedení'
);
select throws_ok(
  $$
    insert into public.articles (title, slug, excerpt, body, category_id)
    values (
      'Sports článek',
      'sports-clanek',
      'Dostatečně dlouhý testovací perex článku.',
      '{}'::jsonb,
      '99999999-9999-4999-8999-999999999991'
    )
  $$,
  '42501',
  null,
  'Sports nemůže vytvořit článek'
);
select throws_ok(
  $$
    insert into public.partners (name, slug, partner_tier_id)
    values ('Sports partner', 'sports-partner', '77777777-7777-4777-8777-777777777771')
  $$,
  '42501',
  null,
  'Sports nemůže vytvořit partnera'
);

update public.profiles set display_name = 'Neoprávněná změna' where id = auth.uid();
reset role;
select is(
  (select display_name from public.profiles where id = 'e0000000-0000-4000-8000-000000000003'),
  'Test Sports',
  'Uživatel nemůže obejít správu profilu vlastním UPDATE'
);

update public.profiles
set is_active = false
where id = 'e0000000-0000-4000-8000-000000000003';
set local role authenticated;
select ok(not private.has_capability('sports.manage'), 'Neaktivní profil okamžitě ztrácí capability');

reset role;

-- Anonym: jen veřejná data, žádné zápisy ani capabilities.
select set_config('request.jwt.claims', '{"role":"anon"}', true);
set local role anon;

select throws_ok(
  $$select private.has_capability('content.manage')$$,
  '42501',
  null,
  'Anonym nemůže capability helper přímo volat'
);
select cmp_ok(
  (select count(*)::integer from public.players where publication_status = 'published'),
  '>=',
  1,
  'Anonym vidí publikované hráče'
);
select is(
  (select count(*)::integer from public.players where publication_status = 'draft'),
  0,
  'Anonym nevidí koncept hráče'
);
select throws_ok(
  $$
    insert into public.partners (name, slug, partner_tier_id)
    values ('Anon partner', 'anon-partner', '77777777-7777-4777-8777-777777777771')
  $$,
  '42501',
  null,
  'Anonym nemůže vytvořit partnera'
);
select throws_ok(
  $$update public.site_settings set contact = '{"email":"zmena@example.invalid"}'::jsonb where singleton$$,
  '42501',
  null,
  'Anonym nemůže měnit kontaktní údaje'
);

reset role;
select * from finish();
rollback;
