begin;

create extension if not exists pgtap with schema extensions;

select plan(35);

select ok(
  private.is_valid_public_article_body(
    '{"version":1,"blocks":[{"type":"paragraph","text":"Klubová zpráva"},{"type":"heading","text":"Nadpis"},{"type":"list","items":["Položka"]},{"type":"link","label":"Článek","href":"/novinky/overena-zprava"},{"type":"link","label":"Web","href":"https://example.org/cesta?q=1#cast"}]}'::jsonb
  ),
  'validní verze 1 podporuje všechny schválené bloky a bezpečné odkazy'
);
select ok(
  private.is_valid_public_article_body(
    '{"version":1,"blocks":[{"type":"paragraph","text":"\u00a0Zpráva\u00a0"}]}'::jsonb
  ),
  'trim hranice odpovídá JavaScript rendereru i pro Unicode whitespace'
);
select ok(
  private.is_valid_public_article_body(
    jsonb_build_object('version', 1, 'blocks', jsonb_build_array(jsonb_build_object('type', 'paragraph', 'text', repeat('😀', 5000))))
  ),
  'limit textu počítá Unicode code points stejně jako renderer'
);
select ok(not private.is_valid_public_article_body('{"version":1,"blocks":[]}'::jsonb), 'prázdné blocks nejsou publikovatelné');
select ok(not private.is_valid_public_article_body('[]'::jsonb), 'kořenové pole není publikovatelné');
select ok(not private.is_valid_public_article_body('{"version":2,"blocks":[{"type":"paragraph","text":"x"}]}'::jsonb), 'jiná verze není publikovatelná');
select ok(not private.is_valid_public_article_body('{"version":1,"blocks":[{"type":"paragraph","text":"x","onclick":"bad"}]}'::jsonb), 'nepovolená pole jsou odmítnuta');
select ok(not private.is_valid_public_article_body('{"version":1,"blocks":[{"type":"unknown","text":"x"}]}'::jsonb), 'neznámý typ bloku je odmítnut');
select ok(not private.is_valid_public_article_body(jsonb_build_object('version', 1, 'blocks', jsonb_build_array(jsonb_build_object('type', 'paragraph', 'text', repeat('x', 5001))))), 'text nad limit 5000 znaků je odmítnut');
select ok(not private.is_valid_public_article_body(jsonb_build_object('version', 1, 'blocks', jsonb_build_array(jsonb_build_object('type', 'paragraph', 'text', repeat('😀', 5001))))), 'text nad limit code points je odmítnut');
select ok(not private.is_valid_public_article_body('{"version":1,"blocks":[{"type":"heading","text":""}]}'::jsonb), 'prázdný nadpis je odmítnut');
select ok(not private.is_valid_public_article_body(jsonb_build_object('version', 1, 'blocks', jsonb_build_array(jsonb_build_object('type', 'heading', 'text', repeat('x', 161))))), 'nadpis nad limit 160 znaků je odmítnut');
select ok(not private.is_valid_public_article_body('{"version":1,"blocks":[{"type":"list","items":[]}]}'::jsonb), 'prázdný seznam je odmítnut');
select ok(not private.is_valid_public_article_body(jsonb_build_object('version', 1, 'blocks', jsonb_build_array(jsonb_build_object('type', 'list', 'items', (select jsonb_agg('Položka'::text) from generate_series(1, 51)))))), 'seznam nad 50 položek je odmítnut');
select ok(not private.is_valid_public_article_body('{"version":1,"blocks":[{"type":"link","label":"Link","href":"javascript:alert(1)"}]}'::jsonb), 'javascript URL je odmítnuta');
select ok(not private.is_valid_public_article_body('{"version":1,"blocks":[{"type":"link","label":"Link","href":"https://user:pass@example.org/"}]}'::jsonb), 'URL s credentials je odmítnuta');
select ok(not private.is_valid_public_article_body('{"version":1,"blocks":[{"type":"link","label":"Link","href":"https://example.org/\u005c\u005cevil"}]}'::jsonb), 'URL s backslash je odmítnuta');
select ok(not private.is_valid_public_article_body('{"version":1,"blocks":[{"type":"link","label":"Link","href":"/admin"}]}'::jsonb), 'nepovolená interní cesta je odmítnuta');
select ok(not private.is_valid_public_article_body(jsonb_build_object('version', 1, 'blocks', jsonb_build_array(jsonb_build_object('type', 'link', 'label', 'Link', 'href', 'https://example.org/' || repeat('a', 2040))))), 'URL nad limit 2048 znaků je odmítnuta');
select ok(not private.is_valid_public_article_body('{"version":1,"blocks":[{"type":"paragraph","text":"x"}],"extra":true}'::jsonb), 'nepovolené kořenové pole je odmítnuto');
select ok(not private.is_valid_public_article_body(jsonb_build_object('version', 1, 'blocks', (select jsonb_agg(jsonb_build_object('type', 'paragraph', 'text', 'x')) from generate_series(1, 101)))), 'více než 100 bloků je odmítnuto');

select lives_ok(
  $$insert into public.articles (title, slug, excerpt, body, category_id)
    values ('Nevalidní koncept', 'nevalidni-koncept', 'Dostatečně dlouhý testovací perex konceptu.', '{}'::jsonb, '99999999-9999-4999-8999-999999999991')$$,
  'nevalidní koncept lze uložit'
);
select throws_ok(
  $$insert into public.articles (title, slug, excerpt, body, category_id, publication_status, published_at)
    values ('Nevalidní publikace', 'nevalidni-publikace', 'Dostatečně dlouhý testovací perex publikace.', '{}'::jsonb, '99999999-9999-4999-8999-999999999991', 'published', now())$$,
  '23514', null, 'nevalidní článek nelze publikovat'
);
select throws_ok(
  $$update public.articles set publication_status = 'published', published_at = now() where slug = 'nevalidni-koncept'$$,
  '23514', null, 'nevalidní koncept nelze publikovat změnou stavu'
);

insert into public.articles (title, slug, excerpt, body, category_id, publication_status, published_at)
select
  'Validní zpráva ' || sequence,
  'validni-zprava-' || sequence,
  'Dostatečně dlouhý testovací perex zprávy ' || sequence || '.',
  '{"version":1,"blocks":[{"type":"paragraph","text":"Obsah zprávy."}]}'::jsonb,
  '99999999-9999-4999-8999-999999999991',
  'published',
  now() - sequence * interval '1 second'
from generate_series(1, 25) as numbers(sequence);

insert into public.articles (title, slug, excerpt, body, category_id)
select
  'Nevalidní koncept ' || sequence,
  'nevalidni-koncept-' || sequence,
  'Dostatečně dlouhý testovací perex konceptu ' || sequence || '.',
  '{}'::jsonb,
  '99999999-9999-4999-8999-999999999991'
from generate_series(1, 3) as numbers(sequence);

insert into public.article_categories (id, name, slug, is_active)
values ('99999999-9999-4999-8999-999999999993', 'Skrytá kategorie', 'skryta-kategorie', false);

update public.article_categories
set is_active = false
where id = '99999999-9999-4999-8999-999999999991';

select set_config('request.jwt.claims', '{"role":"anon"}', true);
set local role anon;
select is((select count(*)::integer from public.articles), 25, 'veřejný počet obsahuje pouze 25 validních publikovaných článků');
select is((select count(*)::integer from public.article_categories where id = '99999999-9999-4999-8999-999999999991'), 1, 'neaktivní kategorie zůstává čitelná, dokud má veřejný článek');
select is((select count(*)::integer from public.article_categories where id = '99999999-9999-4999-8999-999999999993'), 0, 'nepoužívaná neaktivní kategorie zůstává skrytá');
select is((select count(*)::integer from public.articles a join public.article_categories c on c.id = a.category_id), 25, 'inner join seznamu zachová všechny veřejné články s neaktivní kategorií');
select is((select count(*)::integer from public.articles a join public.article_categories c on c.id = a.category_id where a.slug = 'validni-zprava-1'), 1, 'detail článku zůstává dostupný přes neaktivní kategorii');
select is((select count(*)::integer from (select a.id from public.articles a join public.article_categories c on c.id = a.category_id order by a.published_at desc, a.id asc limit 12 offset 0) page), 12, 'stránka seznamu s inner join kategorií zachová hranici 12');
select is((select count(*)::integer from (select a.id from public.articles a join public.article_categories c on c.id = a.category_id) sitemap), 25, 'sitemap inner join zahrnuje všechny veřejné články');
select is((select count(*)::integer from (select id from public.articles order by published_at desc, id asc limit 12 offset 0) page), 12, 'první strana má 12 položek');
select is((select count(*)::integer from (select id from public.articles order by published_at desc, id asc limit 12 offset 12) page), 12, 'druhá strana má 12 položek bez mezery');
select is((select count(*)::integer from (select id from public.articles order by published_at desc, id asc limit 12 offset 24) page), 1, 'poslední strana má zbylou položku');
select is((select count(*)::integer from (select id from public.articles order by published_at desc, id asc limit 12 offset 36) page), 0, 'stránka za koncem je prázdná');

reset role;
select * from finish();
rollback;
