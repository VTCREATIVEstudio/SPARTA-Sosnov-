begin;

do $$
declare
  otomar_id uuid;
  a_team_season_id uuid;
begin
  select id
  into otomar_id
  from public.staff_members
  where slug = 'otomar-nemecek';

  select team_season.id
  into a_team_season_id
  from public.team_seasons as team_season
  join public.teams as team on team.id = team_season.team_id
  join public.seasons as season on season.id = team_season.season_id
  where team.slug = 'a-tym'
    and season.slug = '2026-27';

  if otomar_id is null or a_team_season_id is null then
    raise exception 'MASTER 03 leadership correction could not resolve the owner-confirmed A-team source';
  end if;

  update public.staff_members
  set publication_status = 'archived'
  where slug = 'otakar-nemecek';

  update public.team_staff_memberships as membership
  set status = 'inactive'
  from public.staff_members as staff_member
  where membership.staff_member_id = staff_member.id
    and staff_member.slug = 'otakar-nemecek';

  update public.staff_members
  set display_name = 'Otomar Němeček',
      publication_status = 'published'
  where id = otomar_id;

  update public.team_staff_memberships
  set status = 'inactive'
  where staff_member_id = otomar_id
    and team_season_id = a_team_season_id
    and role_key = 'president';

  insert into public.team_staff_memberships (
    staff_member_id,
    team_season_id,
    role_key,
    display_order,
    status
  )
  values (
    otomar_id,
    a_team_season_id,
    'honorary_president',
    15,
    'active'
  )
  on conflict (staff_member_id, team_season_id, role_key)
  do update set
    display_order = excluded.display_order,
    status = excluded.status;
end;
$$;

commit;
