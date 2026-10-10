begin;

create extension if not exists pgtap with schema extensions;

select plan(38);

select ok(
  not has_table_privilege('anon', format('public.%I', table_name), 'SELECT'),
  format('anon nemá tabulkový SELECT na %s', table_name)
)
from (values ('media_assets'), ('articles'), ('site_settings')) as tables(table_name);

-- has_column_privilege checks effective access, including PUBLIC and inherited
-- grants. Checking the ACL entry alone would miss either source of access.
select ok(
  not has_column_privilege('anon', format('public.%I', table_name), column_name, 'SELECT'),
  format('anon nemá SELECT na %s.%s', table_name, column_name)
)
from (values
  ('media_assets', 'original_filename'),
  ('media_assets', 'size_bytes'),
  ('media_assets', 'source_note'),
  ('media_assets', 'uploaded_by'),
  ('media_assets', 'created_at'),
  ('media_assets', 'updated_at'),
  ('articles', 'author_profile_id'),
  ('articles', 'created_at'),
  ('articles', 'updated_at'),
  ('site_settings', 'updated_by'),
  ('site_settings', 'created_at'),
  ('site_settings', 'updated_at')
) as blocked(table_name, column_name);

select ok(
  has_column_privilege('anon', format('public.%I', table_name), column_name, 'SELECT'),
  format('anon může číst veřejný sloupec %s.%s', table_name, column_name)
)
from (values
  ('media_assets', 'id'),
  ('media_assets', 'object_path'),
  ('media_assets', 'bucket_id'),
  ('articles', 'slug'),
  ('articles', 'body'),
  ('articles', 'cover_media_id'),
  ('site_settings', 'official_name'),
  ('site_settings', 'contact'),
  ('site_settings', 'favicon_media_id')
) as allowed(table_name, column_name);

select ok(
  has_column_privilege(role_name, format('public.%I', table_name), column_name, 'SELECT'),
  format('%s si zachová interní SELECT na %s.%s', role_name, table_name, column_name)
)
from (values
  ('authenticated', 'media_assets', 'uploaded_by'),
  ('authenticated', 'articles', 'author_profile_id'),
  ('authenticated', 'site_settings', 'updated_by'),
  ('service_role', 'media_assets', 'uploaded_by'),
  ('service_role', 'articles', 'author_profile_id'),
  ('service_role', 'site_settings', 'updated_by')
) as internal(role_name, table_name, column_name);

select set_config('request.jwt.claims', '{"role":"anon"}', true);
set local role anon;

select throws_ok(
  $$select original_filename from public.media_assets limit 1$$,
  '42501', null, 'přímý anon SELECT původního názvu média je odmítnut'
);
select throws_ok(
  $$select author_profile_id from public.articles limit 1$$,
  '42501', null, 'přímý anon SELECT profilu autora je odmítnut'
);
select throws_ok(
  $$select updated_by from public.site_settings limit 1$$,
  '42501', null, 'přímý anon SELECT autora změny nastavení je odmítnut'
);

select lives_ok(
  $$select a.title, c.slug
    from public.articles a
    join public.article_categories c on c.id = a.category_id
    where a.publication_status = 'published'
    order by a.published_at desc, a.id asc limit 1$$,
  'veřejný seznam článků zachová kategorii, filtr a pořadí'
);
select lives_ok(
  $$select a.slug, m.object_path
    from public.articles a
    left join public.media_assets m on m.id = a.cover_media_id
    where a.publication_status = 'published' limit 1$$,
  'veřejný detail článku zachová cover embed'
);
select lives_ok(
  $$select s.official_name, m.object_path
    from public.site_settings s
    left join public.media_assets m on m.id = s.favicon_media_id
    where s.singleton$$,
  'homepage a kontakt zachovají nastavení a favicon embed'
);
select lives_ok(
  $$select g.slug, m.object_path
    from public.galleries g
    join public.gallery_media gm on gm.gallery_id = g.id
    join public.media_assets m on m.id = gm.media_id
    where m.bucket_id = 'club-public' and m.status = 'active' limit 1$$,
  'galerie zachová veřejný media embed'
);
select lives_ok(
  $$select p.slug, m.object_path
    from public.partners p
    left join public.media_assets m on m.id = p.logo_media_id
    where p.is_active limit 1$$,
  'partneři zachovají veřejný logo embed'
);

reset role;
select * from finish();
rollback;
