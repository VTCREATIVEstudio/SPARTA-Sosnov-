begin;

drop policy if exists categories_public_read on public.article_categories;

create policy categories_public_read on public.article_categories
for select to anon
using (
  is_active
  or exists (
    select 1
    from public.articles a
    where a.category_id = article_categories.id
      and a.publication_status = 'published'
      and a.published_at <= timezone('utc', now())
  )
);

commit;
