begin;

create extension if not exists pgtap with schema extensions;

select plan(51);

select has_schema('private', 'neveřejné helpery mají vlastní schema');

select has_table('public', 'profiles', 'profiles existuje');
select has_table('public', 'roles', 'roles existuje');
select has_table('public', 'capabilities', 'capabilities existuje');
select has_table('public', 'user_roles', 'user_roles existuje');
select has_table('public', 'players', 'players existuje');
select has_table('public', 'teams', 'teams existuje');
select has_table('public', 'staff_members', 'staff_members existuje');
select has_table('public', 'seasons', 'seasons existuje');
select has_table('public', 'competitions', 'competitions existuje');
select has_table('public', 'competition_editions', 'competition_editions existuje');
select has_table('public', 'matches', 'matches existuje');
select has_table('public', 'standing_entries', 'standing_entries existuje');
select has_table('public', 'articles', 'articles existuje');
select has_table('public', 'galleries', 'galleries existuje');
select has_table('public', 'partners', 'partners existuje');
select has_table('public', 'media_assets', 'media_assets existuje');
select has_table('public', 'audit_log', 'audit_log existuje');

select hasnt_table('public', 'results', 'samostatná results tabulka nesmí existovat');
select col_is_pk('public', 'profiles', 'id', 'profile používá auth user id jako PK');
select col_is_fk('public', 'profiles', 'id', 'profile id odkazuje na auth.users');
select col_is_fk('public', 'player_team_memberships', 'player_id', 'membership odkazuje na hráče');
select col_is_fk('public', 'player_team_memberships', 'team_season_id', 'membership odkazuje na týmovou sezonu');
select col_is_fk('public', 'matches', 'competition_edition_id', 'zápas odkazuje na soutěžní ročník');
select has_index('public', 'matches', 'matches_team_kickoff_idx', 'zápasy mají team/time index');
select has_index('public', 'standing_entries', 'standing_entries_snapshot_position_idx', 'tabulka má snapshot/position index');
select has_index(
  'public',
  'standing_entries',
  'standing_entries_team_season_fk_idx',
  'FK týmové sezony má samostatný index'
);
select has_index(
  'public',
  'standing_entries',
  'standing_entries_opponent_fk_idx',
  'FK soupeře má samostatný index'
);

select ok((select relrowsecurity from pg_class where oid = 'public.profiles'::regclass), 'profiles má RLS');
select ok((select relrowsecurity from pg_class where oid = 'public.players'::regclass), 'players má RLS');
select ok((select relrowsecurity from pg_class where oid = 'public.matches'::regclass), 'matches má RLS');
select ok((select relrowsecurity from pg_class where oid = 'public.articles'::regclass), 'articles má RLS');
select ok((select relrowsecurity from pg_class where oid = 'public.galleries'::regclass), 'galleries má RLS');
select ok((select relrowsecurity from pg_class where oid = 'public.partners'::regclass), 'partners má RLS');
select ok((select relrowsecurity from pg_class where oid = 'public.audit_log'::regclass), 'audit_log má RLS');

select is(
  (select count(*)::integer from public.roles),
  3,
  'existují přesně tři schválené role'
);
select is(
  (select count(*)::integer from storage.buckets where id in ('club-public', 'club-originals')),
  2,
  'existují oba schválené Storage buckety'
);
select ok(
  not (select public from storage.buckets where id = 'club-public'),
  'club-public zůstává privátní a veřejné soubory servíruje pouze kontrolovaný aplikační endpoint'
);
select ok(
  not (select public from storage.buckets where id = 'club-originals'),
  'club-originals zůstává privátní'
);

select ok(
  to_regprocedure('private.has_capability(text)') is not null,
  'capability helper existuje v private schematu'
);
select ok(
  to_regprocedure('public.has_capability(text)') is null,
  'capability helper není vystavený v public schematu'
);
select ok(
  to_regprocedure('private.handle_new_auth_user()') is not null,
  'auth trigger helper existuje v private schematu'
);
select ok(
  to_regprocedure('public.handle_new_auth_user()') is null,
  'security definer auth helper není v public schematu'
);
select ok(
  (select relforcerowsecurity from pg_class where oid = 'public.players'::regclass),
  'players vynucuje RLS i pro vlastníka tabulky'
);
select ok(has_table_privilege('anon', 'public.players', 'SELECT'), 'anon má Data API SELECT na veřejné hráče');
select ok(not has_table_privilege('anon', 'public.profiles', 'SELECT'), 'anon nemá Data API přístup k profilům');
select ok(has_table_privilege('authenticated', 'public.matches', 'INSERT'), 'authenticated má Data API grant před RLS');
select ok(not has_table_privilege('anon', 'public.matches', 'INSERT'), 'anon nemá zápisový grant na zápasy');
select ok(not has_table_privilege('service_role', 'public.audit_log', 'INSERT'), 'service role nemůže obejít auditovaný trigger přímým zápisem');
select ok(
  not has_schema_privilege('anon', 'private', 'USAGE'),
  'anon nemá přístup do private schematu'
);
select ok(
  case
    when to_regprocedure('public.rls_auto_enable()') is null then true
    else not has_function_privilege('anon', to_regprocedure('public.rls_auto_enable()'), 'EXECUTE')
  end,
  'platformní RLS helper není volatelný anonymní rolí'
);

select * from finish();
rollback;
