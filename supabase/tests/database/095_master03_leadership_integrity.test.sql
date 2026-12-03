begin;

create extension if not exists pgtap with schema extensions;

select plan(10);

select is(
  (select display_name from public.staff_members where slug = 'otomar-nemecek'),
  'Otomar Němeček'::text,
  'owner-confirmed name is used for the honorary president'
);
select is(
  (select publication_status::text from public.staff_members where slug = 'otomar-nemecek'),
  'published'::text,
  'owner-confirmed leadership profile remains published'
);
select is(
  (select role_key from public.team_staff_memberships membership
   join public.staff_members staff_member on staff_member.id = membership.staff_member_id
   where staff_member.slug = 'otomar-nemecek' and membership.status = 'active'),
  'honorary_president'::text,
  'Otomar has the approved honorary-president role'
);
select is(
  (select role_key from public.team_staff_memberships membership
   join public.staff_members staff_member on staff_member.id = membership.staff_member_id
   where staff_member.slug = 'pavel-kosik' and membership.status = 'active'),
  'president'::text,
  'Pavel retains the approved chairman role'
);
select is(
  (select publication_status::text from public.staff_members where slug = 'otakar-nemecek'),
  'archived'::text,
  'the misspelled duplicate record is not public'
);
select is(
  (select count(*) from public.team_staff_memberships membership
   join public.staff_members staff_member on staff_member.id = membership.staff_member_id
   where staff_member.slug = 'otakar-nemecek' and membership.status = 'active'),
  0::bigint,
  'the misspelled duplicate has no active team membership'
);
select is(
  (select count(*) from public.team_staff_memberships membership
   join public.staff_members staff_member on staff_member.id = membership.staff_member_id
   where staff_member.slug in ('pavel-kosik', 'otomar-nemecek')
     and membership.status = 'active'
     and membership.team_season_id = (
       select team_season.id
       from public.team_seasons as team_season
       join public.teams as team on team.id = team_season.team_id
       join public.seasons as season on season.id = team_season.season_id
       where team.slug = 'a-tym' and season.slug = '2026-27'
     )),
  2::bigint,
  'exactly the two owner-confirmed leadership roles are active for this season'
);

set local role anon;
select is(
  (select count(*) from public.staff_members where slug = 'otomar-nemecek'),
  1::bigint,
  'anonymous readers can see the owner-confirmed public profile'
);
select is(
  (select count(*) from public.staff_members where slug = 'otakar-nemecek'),
  0::bigint,
  'anonymous readers cannot see the archived typo record'
);
select is(
  (select count(*) from public.team_staff_memberships membership
   join public.staff_members staff_member on staff_member.id = membership.staff_member_id
   where staff_member.slug = 'otomar-nemecek'
     and membership.role_key = 'honorary_president'
     and membership.status = 'active'),
  1::bigint,
  'anonymous readers see the corrected public role through RLS'
);
reset role;

select * from finish();
rollback;
