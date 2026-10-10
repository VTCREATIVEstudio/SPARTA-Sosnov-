begin;

-- RLS limits rows, but the original table-level SELECT also exposed every
-- column of a visible row through PostgREST. Remove both table grants and any
-- historical column grants before restoring the columns used by public reads.
revoke select on table public.media_assets, public.articles, public.site_settings
from anon, public;

do $$
declare
  table_name text;
  column_names text;
begin
  foreach table_name in array array['media_assets', 'articles', 'site_settings'] loop
    select string_agg(format('%I', attname), ', ' order by attnum)
    into column_names
    from pg_attribute
    where attrelid = format('public.%I', table_name)::regclass
      and attnum > 0
      and not attisdropped;

    execute format(
      'revoke select (%s) on table public.%I from anon, public',
      column_names,
      table_name
    );
  end loop;
end;
$$;

-- FK keys and ids remain available where PostgREST embeds, filters and stable
-- pagination need them. Private provenance, author and audit columns do not.
grant select (
  id, bucket_id, object_path, mime_type, width, height, alt_text, status
) on table public.media_assets to anon;

grant select (
  id, title, slug, excerpt, body, publication_status, published_at,
  category_id, cover_media_id, team_id, match_id, meta_title, meta_description
) on table public.articles to anon;

grant select (
  singleton, official_name, founded_year, default_meta_title,
  default_meta_description, contact, social_links, favicon_media_id,
  featured_article_id, featured_gallery_id
) on table public.site_settings to anon;

-- Effective checks include inherited roles and PUBLIC grants. A hosted project
-- with an unexpected extra grant must abort rather than leave metadata exposed.
do $$
declare
  item record;
begin
  for item in
    select table_name, column_name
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
    ) as blocked(table_name, column_name)
  loop
    if has_column_privilege(
      'anon',
      format('public.%I', item.table_name),
      item.column_name,
      'select'
    ) then
      raise exception 'anon SELECT remains on %.%', item.table_name, item.column_name;
    end if;
  end loop;
end;
$$;

commit;
