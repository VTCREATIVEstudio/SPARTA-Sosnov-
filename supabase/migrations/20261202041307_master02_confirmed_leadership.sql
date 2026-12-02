begin;

alter table public.team_staff_memberships
  drop constraint team_staff_memberships_role_key_check;

alter table public.team_staff_memberships
  add constraint team_staff_memberships_role_key_check
  check (
    role_key in (
      'president',
      'honorary_president',
      'head_coach',
      'assistant_coach',
      'goalkeeper_coach',
      'team_manager',
      'medical'
    )
  );

update public.team_staff_memberships as membership
set status = 'inactive'
from public.staff_members as staff_member
join public.teams as team on team.slug = 'a-tym'
join public.seasons as season on season.slug = '2026-27'
join public.team_seasons as team_season
  on team_season.team_id = team.id
  and team_season.season_id = season.id
where membership.staff_member_id = staff_member.id
  and membership.team_season_id = team_season.id
  and staff_member.slug = 'otomar-nemecek'
  and membership.role_key = 'president'
  and membership.status = 'active';

insert into public.staff_members (display_name, slug, publication_status)
values
  ('Pavel Košík', 'pavel-kosik', 'published'),
  ('Otakar Němeček', 'otakar-nemecek', 'published')
on conflict (slug) do update
set
  display_name = excluded.display_name,
  publication_status = excluded.publication_status;

with membership_data(slug, role_key, display_order) as (
  values
    ('pavel-kosik', 'president', 10),
    ('otakar-nemecek', 'honorary_president', 15)
)
insert into public.team_staff_memberships (
  staff_member_id,
  team_season_id,
  role_key,
  display_order,
  status
)
select
  staff_member.id,
  team_season.id,
  membership_data.role_key,
  membership_data.display_order,
  'active'::public.record_status
from membership_data
join public.staff_members as staff_member on staff_member.slug = membership_data.slug
join public.teams as team on team.slug = 'a-tym'
join public.seasons as season on season.slug = '2026-27'
join public.team_seasons as team_season
  on team_season.team_id = team.id
  and team_season.season_id = season.id
on conflict (staff_member_id, team_season_id, role_key) do update
set
  display_order = excluded.display_order,
  status = excluded.status;

commit;
