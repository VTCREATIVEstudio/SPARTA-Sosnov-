begin;

create extension if not exists pgcrypto with schema extensions;

create schema if not exists private;
revoke all on schema private from public;

create type public.publication_status as enum ('draft', 'published', 'archived');
create type public.record_status as enum ('active', 'inactive', 'archived');
create type public.match_status as enum ('scheduled', 'postponed', 'cancelled', 'played', 'abandoned');
create type public.club_side as enum ('home', 'away');
create type public.player_position as enum ('goalkeeper', 'defender', 'midfielder', 'forward');

create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = public, pg_temp
as $$
begin
  new.updated_at = timezone('utc', now());
  return new;
end;
$$;

create or replace function public.is_valid_slug(value text)
returns boolean
language sql
immutable
strict
set search_path = public, pg_temp
as $$
  select value ~ '^[a-z0-9]+(?:-[a-z0-9]+)*$';
$$;

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text not null check (char_length(display_name) between 2 and 100),
  is_active boolean not null default true,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create table public.roles (
  id uuid primary key default gen_random_uuid(),
  key text not null unique check (key in ('super_admin', 'content_admin', 'sports_admin')),
  name_cs text not null unique,
  description text,
  created_at timestamptz not null default timezone('utc', now())
);

create table public.capabilities (
  id uuid primary key default gen_random_uuid(),
  key text not null unique check (public.is_valid_slug(replace(key, '.', '-'))),
  description text not null,
  created_at timestamptz not null default timezone('utc', now())
);

create table public.role_capabilities (
  role_id uuid not null references public.roles(id) on delete cascade,
  capability_id uuid not null references public.capabilities(id) on delete cascade,
  created_at timestamptz not null default timezone('utc', now()),
  primary key (role_id, capability_id)
);

create table public.user_roles (
  user_id uuid not null references public.profiles(id) on delete cascade,
  role_id uuid not null references public.roles(id) on delete restrict,
  assigned_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default timezone('utc', now()),
  primary key (user_id, role_id)
);

create index user_roles_role_id_idx on public.user_roles(role_id);
create index user_roles_assigned_by_idx on public.user_roles(assigned_by);
create index role_capabilities_capability_id_idx on public.role_capabilities(capability_id);

create or replace function private.has_capability(requested_capability text)
returns boolean
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select exists (
    select 1
    from public.profiles p
    join public.user_roles ur on ur.user_id = p.id
    join public.role_capabilities rc on rc.role_id = ur.role_id
    join public.capabilities c on c.id = rc.capability_id
    where p.id = (select auth.uid())
      and p.is_active
      and c.key = requested_capability
  );
$$;

revoke all on function private.has_capability(text) from public, anon;
grant usage on schema private to authenticated;
grant execute on function private.has_capability(text) to authenticated;

create or replace function private.handle_new_auth_user()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  insert into public.profiles (id, display_name)
  values (
    new.id,
    coalesce(
      nullif(trim(new.raw_user_meta_data ->> 'display_name'), ''),
      nullif(split_part(coalesce(new.email, ''), '@', 1), ''),
      'Uživatel'
    )
  );
  return new;
end;
$$;

revoke all on function private.handle_new_auth_user() from public, anon, authenticated;

create trigger on_auth_user_created
after insert on auth.users
for each row execute function private.handle_new_auth_user();

create trigger profiles_set_updated_at
before update on public.profiles
for each row execute function public.set_updated_at();

alter table public.profiles enable row level security;
alter table public.roles enable row level security;
alter table public.capabilities enable row level security;
alter table public.role_capabilities enable row level security;
alter table public.user_roles enable row level security;

create policy profiles_read_own_or_super on public.profiles
for select to authenticated
using (id = (select auth.uid()) or (select private.has_capability('users.manage')));

create policy profiles_update_super on public.profiles
for update to authenticated
using ((select private.has_capability('users.manage')))
with check ((select private.has_capability('users.manage')));
create policy profiles_delete_super on public.profiles
for delete to authenticated
using ((select private.has_capability('users.manage')));

create policy authorization_read_authenticated on public.roles
for select to authenticated using (true);
create policy capabilities_read_authenticated on public.capabilities
for select to authenticated using (true);
create policy role_capabilities_read_authenticated on public.role_capabilities
for select to authenticated using (true);
create policy user_roles_read_own_or_super on public.user_roles
for select to authenticated
using (user_id = (select auth.uid()) or (select private.has_capability('users.manage')));

do $$
declare table_name text;
begin
  foreach table_name in array array['roles', 'capabilities', 'role_capabilities', 'user_roles']
  loop
    execute format(
      'create policy %I_insert_super on public.%I for insert to authenticated with check ((select private.has_capability(''users.manage'')))',
      table_name,
      table_name
    );
    execute format(
      'create policy %I_update_super on public.%I for update to authenticated using ((select private.has_capability(''users.manage''))) with check ((select private.has_capability(''users.manage'')))',
      table_name,
      table_name
    );
    execute format(
      'create policy %I_delete_super on public.%I for delete to authenticated using ((select private.has_capability(''users.manage'')))',
      table_name,
      table_name
    );
  end loop;
end;
$$;

insert into public.roles (key, name_cs, description) values
  ('super_admin', 'Superadministrátor', 'Správa všech domén, uživatelů a citlivých operací.'),
  ('content_admin', 'Redaktor', 'Správa obsahu, médií, galerií, partnerů a událostí.'),
  ('sports_admin', 'Sportovní administrátor', 'Správa týmů, hráčů, zápasů, soutěží a tabulek.');

insert into public.capabilities (key, description) values
  ('dashboard.read', 'Čtení administrativního dashboardu.'),
  ('content.read', 'Čtení neveřejného obsahu v administraci.'),
  ('content.manage', 'Správa a publikace článků a klubových stránek.'),
  ('media.read', 'Čtení knihovny médií.'),
  ('media.manage', 'Nahrávání, úprava a archivace médií a galerií.'),
  ('partners.manage', 'Správa partnerů a jejich pořadí.'),
  ('events.manage', 'Správa nezápasových událostí.'),
  ('sports.read', 'Čtení neveřejných sportovních dat.'),
  ('sports.manage', 'Správa týmů, hráčů, staffu, soutěží, zápasů a tabulek.'),
  ('settings.manage', 'Správa globálního nastavení a SEO výchozích hodnot.'),
  ('redirects.manage', 'Správa interních přesměrování.'),
  ('users.manage', 'Správa uživatelů, rolí a capabilities.'),
  ('audit.read', 'Čtení bezpečnostního audit logu.'),
  ('hard-delete.execute', 'Provádění výslovně povolených nevratných operací.');

insert into public.role_capabilities (role_id, capability_id)
select r.id, c.id
from public.roles r
cross join public.capabilities c
where r.key = 'super_admin';

insert into public.role_capabilities (role_id, capability_id)
select r.id, c.id
from public.roles r
join public.capabilities c on c.key in (
  'dashboard.read', 'content.read', 'content.manage', 'media.read', 'media.manage',
  'partners.manage', 'events.manage', 'sports.read'
)
where r.key = 'content_admin';

insert into public.role_capabilities (role_id, capability_id)
select r.id, c.id
from public.roles r
join public.capabilities c on c.key in ('dashboard.read', 'content.read', 'media.read', 'sports.read', 'sports.manage')
where r.key = 'sports_admin';

commit;
