begin;

select plan(7);

insert into public.media_assets (
  id, bucket_id, object_path, original_filename, mime_type, size_bytes, width, height, status
) values
  ('aaaaaaaa-aaaa-4aaa-8aaa-000000000027', 'club-public', 't027/public.webp', 'public.webp', 'image/webp', 1000, 1200, 800, 'active'),
  ('aaaaaaaa-aaaa-4aaa-8aaa-000000000028', 'club-originals', 't027/private.webp', 'private.webp', 'image/webp', 1000, 1200, 800, 'active'),
  ('aaaaaaaa-aaaa-4aaa-8aaa-000000000029', 'club-public', 't027/inactive.webp', 'inactive.webp', 'image/webp', 1000, 1200, 800, 'inactive');

insert into public.galleries (id, title, slug, publication_status, published_at) values
  ('bbbbbbbb-bbbb-4bbb-8bbb-000000000027', 'T027 publikovaná galerie', 't027-publikovana', 'published', timezone('utc', now()) - interval '1 day'),
  ('bbbbbbbb-bbbb-4bbb-8bbb-000000000028', 'T027 prázdná galerie', 't027-prazdna', 'published', timezone('utc', now()) - interval '1 day'),
  ('bbbbbbbb-bbbb-4bbb-8bbb-000000000029', 'T027 koncept', 't027-koncept', 'draft', null),
  ('bbbbbbbb-bbbb-4bbb-8bbb-000000000030', 'T027 budoucí galerie', 't027-budouci', 'published', timezone('utc', now()) + interval '1 day');

insert into public.gallery_media (gallery_id, media_id, display_order, alt_text) values
  ('bbbbbbbb-bbbb-4bbb-8bbb-000000000027', 'aaaaaaaa-aaaa-4aaa-8aaa-000000000027', 0, 'Veřejná varianta'),
  ('bbbbbbbb-bbbb-4bbb-8bbb-000000000027', 'aaaaaaaa-aaaa-4aaa-8aaa-000000000028', 1, 'Privátní originál'),
  ('bbbbbbbb-bbbb-4bbb-8bbb-000000000027', 'aaaaaaaa-aaaa-4aaa-8aaa-000000000029', 2, 'Neaktivní médium'),
  ('bbbbbbbb-bbbb-4bbb-8bbb-000000000029', 'aaaaaaaa-aaaa-4aaa-8aaa-000000000027', 0, 'Koncept');

set local role anon;

select is(
  (select count(*)::integer from public.galleries where slug like 't027-%'),
  2,
  'anonym vidí pouze publikovaná alba s dosaženým published_at, včetně prázdného'
);
select is(
  (select count(*)::integer from public.media_assets where object_path like 't027/%'),
  1,
  'anonym vidí jen aktivní metadata club-public'
);
select is(
  (select count(*)::integer from public.media_assets where bucket_id = 'club-originals' and object_path like 't027/%'),
  0,
  'metadata privátního club-originals nejsou anonymovi dostupná'
);
select is(
  (select count(*)::integer from public.media_assets where status <> 'active' and object_path like 't027/%'),
  0,
  'neaktivní metadata média nejsou anonymovi dostupná'
);
select is(
  (select count(*)::integer from public.gallery_media where gallery_id = 'bbbbbbbb-bbbb-4bbb-8bbb-000000000027'),
  3,
  'RLS dovoluje přečíst členství publikovaného alba bez odhalení mediálních metadat'
);
select is(
  (select count(*)::integer
   from public.gallery_media gm
   join public.media_assets ma on ma.id = gm.media_id
   where gm.gallery_id = 'bbbbbbbb-bbbb-4bbb-8bbb-000000000027'),
  1,
  'anonymní inner join propustí jen aktivní veřejnou fotografii'
);
select is(
  (select count(*)::integer from public.gallery_media where gallery_id = 'bbbbbbbb-bbbb-4bbb-8bbb-000000000029'),
  0,
  'členství konceptuální galerie není anonymovi dostupné'
);

select * from finish();
rollback;
