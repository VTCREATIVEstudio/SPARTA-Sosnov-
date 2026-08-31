begin;

create table public.club_pages (
  id uuid primary key default gen_random_uuid(),
  page_key text not null unique check (page_key in ('about', 'history')),
  slug text not null unique check (public.is_valid_slug(slug)),
  title text not null check (char_length(title) between 2 and 160),
  body jsonb not null default '{}'::jsonb check (jsonb_typeof(body) in ('object', 'array')),
  publication_status public.publication_status not null default 'draft',
  published_at timestamptz,
  meta_title text check (meta_title is null or char_length(meta_title) <= 70),
  meta_description text check (meta_description is null or char_length(meta_description) <= 170),
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  check (publication_status <> 'published' or published_at is not null)
);

create table public.articles (
  id uuid primary key default gen_random_uuid(),
  title text not null check (char_length(title) between 3 and 180),
  slug text not null unique check (public.is_valid_slug(slug)),
  excerpt text not null check (char_length(excerpt) between 20 and 500),
  body jsonb not null check (jsonb_typeof(body) in ('object', 'array')),
  publication_status public.publication_status not null default 'draft',
  published_at timestamptz,
  author_profile_id uuid references public.profiles(id) on delete set null,
  category_id uuid not null references public.article_categories(id) on delete restrict,
  cover_media_id uuid references public.media_assets(id) on delete restrict,
  team_id uuid references public.teams(id) on delete set null,
  match_id uuid references public.matches(id) on delete set null,
  meta_title text check (meta_title is null or char_length(meta_title) <= 70),
  meta_description text check (meta_description is null or char_length(meta_description) <= 170),
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  check (publication_status <> 'published' or published_at is not null)
);
create unique index articles_match_report_idx on public.articles(match_id) where match_id is not null;

create table public.galleries (
  id uuid primary key default gen_random_uuid(),
  title text not null check (char_length(title) between 3 and 180),
  slug text not null unique check (public.is_valid_slug(slug)),
  description text,
  publication_status public.publication_status not null default 'draft',
  published_at timestamptz,
  cover_media_id uuid references public.media_assets(id) on delete restrict,
  team_id uuid references public.teams(id) on delete set null,
  match_id uuid references public.matches(id) on delete set null,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  check (publication_status <> 'published' or published_at is not null)
);

create table public.gallery_media (
  gallery_id uuid not null references public.galleries(id) on delete cascade,
  media_id uuid not null references public.media_assets(id) on delete restrict,
  display_order integer not null check (display_order >= 0),
  alt_text text check (alt_text is null or char_length(alt_text) <= 300),
  created_at timestamptz not null default timezone('utc', now()),
  primary key (gallery_id, media_id),
  unique (gallery_id, display_order)
);

create table public.partners (
  id uuid primary key default gen_random_uuid(),
  name text not null unique check (char_length(name) between 2 and 160),
  slug text not null unique check (public.is_valid_slug(slug)),
  partner_tier_id uuid not null references public.partner_tiers(id) on delete restrict,
  logo_media_id uuid references public.media_assets(id) on delete restrict,
  website_url text check (website_url is null or website_url ~ '^https://'),
  description text,
  display_order integer not null default 0 check (display_order >= 0),
  is_active boolean not null default true,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create table public.events (
  id uuid primary key default gen_random_uuid(),
  title text not null check (char_length(title) between 3 and 180),
  slug text not null unique check (public.is_valid_slug(slug)),
  description text,
  starts_at timestamptz not null,
  ends_at timestamptz,
  venue_id uuid references public.venues(id) on delete set null,
  team_id uuid references public.teams(id) on delete set null,
  image_media_id uuid references public.media_assets(id) on delete restrict,
  publication_status public.publication_status not null default 'draft',
  published_at timestamptz,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  check (ends_at is null or starts_at <= ends_at),
  check (publication_status <> 'published' or published_at is not null)
);

create table public.site_settings (
  singleton boolean primary key default true check (singleton),
  official_name text not null,
  founded_year smallint check (founded_year between 1800 and extract(year from current_date)::integer),
  default_meta_title text not null check (char_length(default_meta_title) <= 70),
  default_meta_description text not null check (char_length(default_meta_description) <= 170),
  contact jsonb not null default '{}'::jsonb check (jsonb_typeof(contact) = 'object'),
  social_links jsonb not null default '[]'::jsonb check (jsonb_typeof(social_links) = 'array'),
  favicon_media_id uuid references public.media_assets(id) on delete restrict,
  featured_article_id uuid references public.articles(id) on delete set null,
  featured_gallery_id uuid references public.galleries(id) on delete set null,
  updated_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create table public.redirects (
  id uuid primary key default gen_random_uuid(),
  source_path text not null unique check (source_path ~ '^/[a-z0-9/_-]*$'),
  target_path text not null check (target_path ~ '^/[a-z0-9/_-]*$'),
  status_code smallint not null default 308 check (status_code in (301, 308)),
  is_active boolean not null default true,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  check (source_path <> target_path)
);

create table public.audit_log (
  id bigint generated always as identity primary key,
  actor_profile_id uuid references public.profiles(id) on delete set null,
  resource_type text not null check (char_length(resource_type) between 2 and 80),
  resource_id uuid,
  action text not null check (action in ('create', 'update', 'archive', 'publish', 'unpublish', 'assign-role', 'revoke-role', 'delete')),
  metadata jsonb not null default '{}'::jsonb check (jsonb_typeof(metadata) = 'object'),
  created_at timestamptz not null default timezone('utc', now())
);

create or replace function public.prevent_audit_log_mutation()
returns trigger
language plpgsql
set search_path = public, pg_temp
as $$
begin
  raise exception 'audit_log je append-only';
end;
$$;

create trigger audit_log_immutable
before update or delete on public.audit_log
for each row execute function public.prevent_audit_log_mutation();

create index articles_status_published_idx on public.articles(publication_status, published_at desc);
create index articles_category_published_idx on public.articles(category_id, published_at desc);
create index galleries_status_published_idx on public.galleries(publication_status, published_at desc);
create index gallery_media_order_idx on public.gallery_media(gallery_id, display_order);
create index partners_tier_order_idx on public.partners(partner_tier_id, display_order);
create index events_status_starts_idx on public.events(publication_status, starts_at);
create index audit_log_resource_idx on public.audit_log(resource_type, resource_id, created_at desc);
create index articles_author_profile_idx on public.articles(author_profile_id);
create index articles_cover_media_idx on public.articles(cover_media_id);
create index articles_team_idx on public.articles(team_id);
create index galleries_cover_media_idx on public.galleries(cover_media_id);
create index galleries_team_idx on public.galleries(team_id);
create index galleries_match_idx on public.galleries(match_id);
create index gallery_media_media_idx on public.gallery_media(media_id);
create index partners_logo_media_idx on public.partners(logo_media_id);
create index events_venue_idx on public.events(venue_id);
create index events_team_idx on public.events(team_id);
create index events_image_media_idx on public.events(image_media_id);
create index site_settings_favicon_media_idx on public.site_settings(favicon_media_id);
create index site_settings_featured_article_idx on public.site_settings(featured_article_id);
create index site_settings_featured_gallery_idx on public.site_settings(featured_gallery_id);
create index site_settings_updated_by_idx on public.site_settings(updated_by);
create index audit_log_actor_profile_idx on public.audit_log(actor_profile_id);

do $$
declare table_name text;
begin
  foreach table_name in array array[
    'club_pages', 'articles', 'galleries', 'partners', 'events', 'site_settings', 'redirects'
  ]
  loop
    execute format(
      'create trigger %I_set_updated_at before update on public.%I for each row execute function public.set_updated_at()',
      table_name,
      table_name
    );
  end loop;
end;
$$;

commit;
