begin;

create extension if not exists pgtap with schema extensions;
select no_plan();

insert into auth.users (id, email, raw_user_meta_data)
values
  ('e5000000-0000-4000-8000-000000000001', 'admin-final-super@example.invalid', '{"display_name":"Synthetic Super"}'),
  ('e5000000-0000-4000-8000-000000000002', 'admin-final-super-two@example.invalid', '{"display_name":"Synthetic Super Two"}'),
  ('e5000000-0000-4000-8000-000000000003', 'admin-final-content@example.invalid', '{"display_name":"Synthetic Content"}');

insert into public.user_roles (user_id, role_id)
select users.user_id, roles.id
from (values
  ('e5000000-0000-4000-8000-000000000001'::uuid, 'super_admin'::text),
  ('e5000000-0000-4000-8000-000000000002'::uuid, 'super_admin'::text),
  ('e5000000-0000-4000-8000-000000000003'::uuid, 'content_admin'::text)
) as users(user_id, role_key)
join public.roles on roles.key = users.role_key;

insert into public.players (
  id, first_name, last_name, display_name, slug, publication_status
)
values (
  'e5100000-0000-4000-8000-000000000001',
  'Synthetic', 'Player', 'Synthetic Player', 'admin-final-synthetic-player', 'draft'
), (
  'e5100000-0000-4000-8000-000000000002',
  'Synthetic', 'Linked', 'Synthetic Linked Player', 'admin-final-linked-player', 'draft'
);

insert into public.player_team_memberships (player_id, team_season_id, position)
values (
  'e5100000-0000-4000-8000-000000000002',
  '33333333-3333-4333-8333-333333333333',
  'forward'
);

insert into public.players (
  id, first_name, last_name, display_name, slug, publication_status
)
values
  ('e5100000-0000-4000-8000-000000000011', 'Temporal', 'Current', 'Temporal Current', 'admin-final-temporal-current', 'published'),
  ('e5100000-0000-4000-8000-000000000012', 'Temporal', 'Future', 'Temporal Future', 'admin-final-temporal-future', 'published'),
  ('e5100000-0000-4000-8000-000000000013', 'Temporal', 'Expired', 'Temporal Expired', 'admin-final-temporal-expired', 'published');

insert into public.player_team_memberships (
  id, player_id, team_season_id, position, starts_on, ends_on
)
values
  ('e5110000-0000-4000-8000-000000000011', 'e5100000-0000-4000-8000-000000000011', '33333333-3333-4333-8333-333333333333', 'forward', timezone('Europe/Prague', now())::date, timezone('Europe/Prague', now())::date),
  ('e5110000-0000-4000-8000-000000000012', 'e5100000-0000-4000-8000-000000000012', '33333333-3333-4333-8333-333333333333', 'forward', timezone('Europe/Prague', now())::date + 1, null),
  ('e5110000-0000-4000-8000-000000000013', 'e5100000-0000-4000-8000-000000000013', '33333333-3333-4333-8333-333333333333', 'forward', null, timezone('Europe/Prague', now())::date - 1);

insert into public.staff_members (id, display_name, publication_status)
values
  ('e5120000-0000-4000-8000-000000000011', 'Temporal Staff Current', 'published'),
  ('e5120000-0000-4000-8000-000000000012', 'Temporal Staff Future', 'published'),
  ('e5120000-0000-4000-8000-000000000013', 'Temporal Staff Expired', 'published');

insert into public.team_staff_memberships (
  id, staff_member_id, team_season_id, role_key, starts_on, ends_on
)
values
  ('e5130000-0000-4000-8000-000000000011', 'e5120000-0000-4000-8000-000000000011', '33333333-3333-4333-8333-333333333333', 'head_coach', timezone('Europe/Prague', now())::date, timezone('Europe/Prague', now())::date),
  ('e5130000-0000-4000-8000-000000000012', 'e5120000-0000-4000-8000-000000000012', '33333333-3333-4333-8333-333333333333', 'head_coach', timezone('Europe/Prague', now())::date + 1, null),
  ('e5130000-0000-4000-8000-000000000013', 'e5120000-0000-4000-8000-000000000013', '33333333-3333-4333-8333-333333333333', 'head_coach', null, timezone('Europe/Prague', now())::date - 1);

insert into public.media_assets (
  id, bucket_id, object_path, original_object_path, original_filename,
  usage_target, mime_type, original_mime_type, size_bytes, width, height, alt_text,
  source_note, rights_status, rights_holder
)
values (
  'e5200000-0000-4000-8000-000000000001',
  'club-public',
  'assets/e5200000-0000-4000-8000-000000000001/public.webp',
  'originals/e5200000-0000-4000-8000-000000000001/source.png',
  'synthetic-player-photo.png', 'player_photo', 'image/webp', 'image/png', 1024, 640, 480,
  'Syntetická fotografie hráče', 'synthetic fixture', 'unknown', null
);

insert into public.media_assets (
  id, bucket_id, object_path, original_object_path, original_filename,
  usage_target, mime_type, original_mime_type, size_bytes, width, height, alt_text,
  source_note, rights_status, rights_holder
)
values (
  'e5210000-0000-4000-8000-000000000001',
  'club-public',
  'assets/e5210000-0000-4000-8000-000000000001/public.webp',
  'originals/e5210000-0000-4000-8000-000000000001/source.png',
  'synthetic-partner-logo.png', 'partner_logo', 'image/webp', 'image/png', 1024, 640, 480,
  'Syntetické logo partnera', 'synthetic fixture', 'approved', 'Synthetic rights holder'
);

-- Synthetic catalog rows must exist before the partner-reference trigger runs;
-- they do not represent or assert the presence of Storage object bytes.
insert into storage.objects (bucket_id, name)
values
  ('club-public', 'assets/e5210000-0000-4000-8000-000000000001/public.webp'),
  ('club-originals', 'originals/e5210000-0000-4000-8000-000000000001/source.png');

insert into public.partner_tiers (id, name, slug, display_order, is_active)
values (
  'e5500000-0000-4000-8000-000000000001',
  'Synthetic active partner tier',
  'admin-final-synthetic-active-partner-tier',
  1,
  true
), (
  'e5500000-0000-4000-8000-000000000002',
  'Synthetic shared active partner tier',
  'admin-final-synthetic-shared-active-partner-tier',
  2,
  true
);

insert into public.partners (
  id, name, slug, partner_tier_id, logo_media_id, is_active
)
values (
  'e5510000-0000-4000-8000-000000000001',
  'Synthetic active partner',
  'admin-final-synthetic-active-partner',
  'e5500000-0000-4000-8000-000000000001',
  'e5210000-0000-4000-8000-000000000001',
  true
), (
  'e5510000-0000-4000-8000-000000000002',
  'Synthetic shared active partner',
  'admin-final-synthetic-shared-active-partner',
  'e5500000-0000-4000-8000-000000000002',
  'e5210000-0000-4000-8000-000000000001',
  true
);

insert into public.admin_external_workflows (
  id, operation_type, entity_id, state, created_by
)
values (
  'e5300000-0000-4000-8000-000000000001', 'media_upload',
  'e5200000-0000-4000-8000-000000000002', 'started',
  'e5000000-0000-4000-8000-000000000001'
);

-- An unresolved participant mapping may intentionally have no competition-team
-- entry. The edition must still be retained so this historical decision is not
-- silently removed by its ON DELETE CASCADE foreign key.
insert into public.competitions (id, name, slug, organizer, category, status)
values (
  'e5400000-0000-4000-8000-000000000001',
  'Synthetic unresolved competition', 'admin-final-unresolved-competition', 'Synthetic', 'Test', 'active'
);
insert into public.competition_editions (
  id, competition_id, season_id, display_name, status
)
values (
  'e5400000-0000-4000-8000-000000000002',
  'e5400000-0000-4000-8000-000000000001',
  '11111111-1111-4111-8111-111111111111',
  'Synthetic unresolved edition', 'active'
);
insert into public.standing_participant_crosswalk (
  id, competition_edition_id, source_name, normalized_source_name, match_method, decision_note
)
values (
  'e5400000-0000-4000-8000-000000000003',
  'e5400000-0000-4000-8000-000000000002',
  'Unknown source participant', 'unknown source participant', 'unresolved', 'Preserve pending source review.'
);

insert into public.competitions (id, name, slug, organizer, category, status)
values (
  'e5400000-0000-4000-8000-000000000004',
  'Synthetic audit rollback competition',
  'admin-final-audit-rollback-competition',
  'Synthetic',
  'Test',
  'active'
);
insert into public.competition_editions (
  id, competition_id, season_id, display_name, status
)
values (
  'e5400000-0000-4000-8000-000000000005',
  'e5400000-0000-4000-8000-000000000004',
  '11111111-1111-4111-8111-111111111111',
  'Synthetic audit rollback edition',
  'active'
);

select ok(
  not has_table_privilege('authenticated', 'public.players', 'DELETE')
  and not has_table_privilege('authenticated', 'public.matches', 'DELETE')
  and not has_table_privilege('authenticated', 'public.standing_entries', 'DELETE')
  and not has_table_privilege('authenticated', 'public.homepage_versions', 'DELETE')
  and not has_table_privilege('authenticated', 'public.media_assets', 'DELETE'),
  'authenticated clients have no direct hard-delete privilege on content tables'
);
select ok(
  not exists (
    select 1
    from unnest(array[
      'media_assets', 'seasons', 'teams', 'players', 'staff_members',
      'competitions', 'opponents', 'venues', 'article_categories', 'partner_tiers',
      'team_seasons', 'player_team_memberships', 'team_staff_memberships',
      'competition_editions', 'competition_team_entries', 'matches', 'standing_entries',
      'club_pages', 'articles', 'galleries', 'gallery_media', 'partners', 'events',
      'site_settings', 'redirects', 'profiles', 'roles', 'capabilities',
      'role_capabilities', 'user_roles', 'data_import_batches', 'standing_snapshots',
      'standing_participant_crosswalk', 'homepage_versions', 'admin_external_workflows'
    ]::text[]) as application_tables(table_name)
    where has_table_privilege('service_role', format('public.%I', table_name), 'DELETE')
      or has_table_privilege('service_role', format('public.%I', table_name), 'TRUNCATE')
  )
  and not has_table_privilege('service_role', 'public.audit_log', 'INSERT')
  and not has_table_privilege('service_role', 'public.audit_log', 'UPDATE')
  and not has_table_privilege('service_role', 'public.audit_log', 'DELETE')
  and not has_table_privilege('service_role', 'public.audit_log', 'TRUNCATE'),
  'service role cannot directly hard-delete app rows or alter/forge/truncate audit history'
);
select ok(
  not has_table_privilege('authenticated', 'public.admin_external_workflows', 'SELECT')
  and not has_table_privilege('authenticated', 'public.admin_external_workflows', 'INSERT')
  and not has_table_privilege('authenticated', 'public.admin_external_workflows', 'UPDATE')
  and has_table_privilege('service_role', 'public.admin_external_workflows', 'UPDATE'),
  'external workflow rows are writable only by the server service role'
);
select ok(
  (select relrowsecurity from pg_class where oid = 'storage.objects'::regclass)
  and not exists (
    select 1 from pg_policies
    where schemaname = 'storage' and tablename = 'objects'
      and cmd in ('INSERT', 'UPDATE', 'DELETE', 'ALL')
      and roles && array['public', 'anon', 'authenticated']::name[]
  ),
  'Storage writes are fail-closed for API roles through RLS'
);
select ok(
  not (select public from storage.buckets where id = 'club-public')
  and not exists (
    select 1 from pg_policies
    where schemaname = 'storage' and tablename = 'objects'
      and cmd in ('SELECT', 'ALL')
      and roles && array['public', 'anon', 'authenticated']::name[]
  ),
  'club-public is private and no API role can read Storage objects directly'
);
select ok(
  has_function_privilege('authenticated', 'public.admin_hard_delete_record(text,uuid,text)', 'EXECUTE')
  and not has_function_privilege('anon', 'public.admin_hard_delete_record(text,uuid,text)', 'EXECUTE'),
  'hard delete is exposed only through the authenticated guarded RPC'
);
select ok(
  not exists (
    select 1
    from pg_proc p
    join pg_namespace n on n.oid = p.pronamespace
    where n.nspname = 'public'
      and p.proname like 'admin\_%' escape '\'
      and has_function_privilege('service_role', p.oid, 'EXECUTE')
  ),
  'service role cannot execute public admin RPCs'
);
select ok(
  exists (
    select 1 from pg_proc p
    join pg_namespace n on n.oid = p.pronamespace
    where n.nspname = 'public' and left(p.proname, 6) = 'admin_'
  )
  and not exists (
    select 1
    from pg_proc p
    join pg_namespace n on n.oid = p.pronamespace
    where n.nspname = 'public'
      and left(p.proname, 6) = 'admin_'
      and has_function_privilege('anon', p.oid, 'EXECUTE')
  ),
  'anonymous callers have no effective EXECUTE on any public admin RPC overload, including PUBLIC grants'
);
select ok(
  has_function_privilege(
    'authenticated',
    'public.admin_update_media_asset(uuid,text,text,text,text,boolean)',
    'EXECUTE'
  ),
  'authenticated retains the media metadata update RPC'
);
select ok(
  has_function_privilege(
    'authenticated',
    'public.admin_register_media_asset(uuid,text,text,text,text,text,bigint,integer,integer,text,text,text,text,boolean)',
    'EXECUTE'
  )
  and has_function_privilege('authenticated', 'public.admin_archive_media_asset(uuid)', 'EXECUTE'),
  'authenticated retains both guarded media workflow RPC grants'
);
select ok(
  exists (
    select 1 from pg_trigger
    where tgrelid = 'public.players'::regclass
      and tgname = 'players_audit_mutation'
      and not tgisinternal
  )
  and exists (
    select 1 from pg_trigger
    where tgrelid = 'public.homepage_versions'::regclass
      and tgname = 'homepage_versions_audit_mutation'
      and not tgisinternal
  )
  and exists (
    select 1 from pg_trigger
    where tgrelid = 'public.admin_external_workflows'::regclass
      and tgname = 'admin_external_workflows_audit_mutation'
      and not tgisinternal
  ),
  'content, homepage versions, and external workflows have transaction-coupled audit triggers'
);
select ok(
  exists (
    select 1 from pg_policies
    where schemaname = 'public' and tablename = 'player_team_memberships'
      and policyname = 'player_memberships_public_read'
      and roles && array['anon']::name[]
      and qual like '%Europe/Prague%' and qual like '%starts_on%' and qual like '%ends_on%'
  )
  and exists (
    select 1 from pg_policies
    where schemaname = 'public' and tablename = 'team_staff_memberships'
      and policyname = 'staff_memberships_public_read'
      and roles && array['anon']::name[]
      and qual like '%Europe/Prague%' and qual like '%starts_on%' and qual like '%ends_on%'
  ),
  'anonymous membership RLS uses explicit Europe/Prague start and end date boundaries'
);

select set_config('request.jwt.claims', '{"role":"anon"}', true);
set local role anon;
select throws_ok(
  $$insert into storage.objects (bucket_id, name)
    values ('club-originals', 'admin-final-synthetic/anon-upload-denied')$$,
  '42501', null,
  'anonymous clients cannot upload Storage objects directly'
);
select is(
  (select count(*)::integer from public.player_team_memberships where id = 'e5110000-0000-4000-8000-000000000011'),
  1,
  'anonymous RLS includes memberships whose Prague start and end dates are today'
);
select is(
  (select count(*)::integer from public.player_team_memberships where id = 'e5110000-0000-4000-8000-000000000012'),
  0,
  'anonymous RLS hides memberships that start tomorrow in Europe/Prague'
);
select is(
  (select count(*)::integer from public.player_team_memberships where id = 'e5110000-0000-4000-8000-000000000013'),
  0,
  'anonymous RLS hides memberships that ended before today in Europe/Prague'
);
select is(
  (select count(*)::integer from public.team_staff_memberships where id = 'e5130000-0000-4000-8000-000000000011'),
  1,
  'anonymous staff RLS includes memberships whose Prague start and end dates are today'
);
select is(
  (select count(*)::integer from public.team_staff_memberships where id = 'e5130000-0000-4000-8000-000000000012'),
  0,
  'anonymous staff RLS hides memberships that start tomorrow in Europe/Prague'
);
select is(
  (select count(*)::integer from public.team_staff_memberships where id = 'e5130000-0000-4000-8000-000000000013'),
  0,
  'anonymous staff RLS hides memberships that ended before today in Europe/Prague'
);
reset role;

select set_config(
  'request.jwt.claims',
  '{"sub":"e5000000-0000-4000-8000-000000000003","role":"authenticated"}',
  true
);
set local role authenticated;
select throws_ok(
  $$insert into storage.objects (bucket_id, name)
    values ('club-originals', 'admin-final-synthetic/content-upload-denied')$$,
  '42501', null,
  'content administrators cannot upload Storage objects directly'
);
select throws_ok(
  $$delete from public.players where id = 'e5100000-0000-4000-8000-000000000001'$$,
  '42501', null,
  'content administrators cannot call direct DELETE'
);
select throws_ok(
  $$select public.admin_hard_delete_record('players', 'e5100000-0000-4000-8000-000000000001', 'SMAZAT NAVŽDY')$$,
  '42501', null,
  'content administrators cannot invoke hard delete'
);
select throws_ok(
  $$select public.admin_set_user_role('e5000000-0000-4000-8000-000000000003', 'sports_admin', true)$$,
  '42501', null,
  'content administrators cannot assign roles'
);
select throws_ok(
  $$select public.admin_create_initial_standing_snapshot('e5400000-0000-4000-8000-000000000002')$$,
  '42501', null,
  'content administrators without sports.manage cannot create standings drafts'
);
reset role;

set local role service_role;
select throws_ok(
  $$delete from public.players where id = 'e5100000-0000-4000-8000-000000000001'$$,
  '42501', null,
  'service role cannot bypass the guarded hard-delete RPC with direct SQL'
);
select throws_ok(
  $$truncate table public.players$$,
  '42501', null,
  'service role cannot bypass hard-delete or audit with direct TRUNCATE'
);
select throws_ok(
  $$insert into public.audit_log (resource_type, action)
    values ('players', 'DELETE')$$,
  '42501', null,
  'service role cannot forge audit rows directly'
);
select throws_ok(
  $$truncate table public.audit_log$$,
  '42501', null,
  'service role cannot truncate append-only audit history'
);
reset role;

select set_config(
  'request.jwt.claims',
  '{"sub":"e5000000-0000-4000-8000-000000000001","role":"authenticated"}',
  true
);
set local role authenticated;
select ok(private.has_capability('hard-delete.execute'), 'Super Admin retains explicit hard-delete capability');
select lives_ok(
  $$select public.admin_set_user_role('e5000000-0000-4000-8000-000000000003', 'sports_admin', true)$$,
  'Super Admin can assign an existing role through the audited RPC'
);
select is(
  (select count(*)::integer
   from public.user_roles ur join public.roles r on r.id = ur.role_id
   where ur.user_id = 'e5000000-0000-4000-8000-000000000003' and r.key = 'sports_admin'),
  1,
  'role assignment is committed'
);
select lives_ok(
  $$select public.admin_set_profile_active('e5000000-0000-4000-8000-000000000002', false)$$,
  'Super Admin can disable one account while another active Super remains'
);
select throws_ok(
  $$select public.admin_set_profile_active('e5000000-0000-4000-8000-000000000001', false)$$,
  '42501', 'Uživatel nemůže deaktivovat vlastní účet.',
  'Super Admin cannot deactivate their own account through the direct RPC'
);
select throws_ok(
  $$select public.admin_set_user_role(
    'e5000000-0000-4000-8000-000000000001', 'super_admin', false
  )$$,
  '23514', 'Nelze odebrat roli poslednímu aktivnímu Super Adminovi.',
  'the last active Super Admin role cannot be revoked'
);
select throws_ok(
  $$select public.admin_hard_delete_record('players', 'e5100000-0000-4000-8000-000000000001', 'wrong')$$,
  '22023', null,
  'hard delete requires the explicit confirmation phrase'
);
select lives_ok(
  $$select public.admin_hard_delete_record(
    'players', 'e5100000-0000-4000-8000-000000000001', 'SMAZAT NAVŽDY'
  )$$,
  'Super Admin with the capability can hard delete an unreferenced record after confirmation'
);
select is(
  (select count(*)::integer from public.players
   where id = 'e5100000-0000-4000-8000-000000000001'),
  0,
  'confirmed hard delete removes the unreferenced row'
);
select throws_ok(
  $$select public.admin_hard_delete_record(
    'players', 'e5100000-0000-4000-8000-000000000002', 'SMAZAT NAVŽDY'
  )$$,
  '23514', 'Hráč s historickým členstvím musí zůstat zachován.',
  'hard delete refuses to remove a player with a season membership'
);
select ok(
  not exists (select 1 from public.competition_team_entries where competition_edition_id = 'e5400000-0000-4000-8000-000000000002')
  and not exists (select 1 from public.standing_snapshots where competition_edition_id = 'e5400000-0000-4000-8000-000000000002')
  and not exists (select 1 from public.matches where competition_edition_id = 'e5400000-0000-4000-8000-000000000002')
  and exists (select 1 from public.standing_participant_crosswalk where competition_edition_id = 'e5400000-0000-4000-8000-000000000002'),
  'crosswalk hard-delete fixture has no other protected edition references'
);
select throws_ok(
  $$select public.admin_hard_delete_record(
    'competition_editions', 'e5400000-0000-4000-8000-000000000002', 'SMAZAT NAVŽDY'
  )$$,
  '23514', 'Edici se sportovní historií nelze fyzicky odstranit.',
  'hard delete refuses to cascade-delete an unresolved historical participant mapping'
);
select is(
  (select count(*)::integer from public.standing_participant_crosswalk
   where id = 'e5400000-0000-4000-8000-000000000003'),
  1,
  'unresolved crosswalk decision remains after the rejected edition delete'
);

select set_config(
  'request.jwt.claims',
  '{"sub":"e5000000-0000-4000-8000-000000000001","role":"authenticated"}',
  true
);
set local role authenticated;
select set_config(
  'admin_final.initial_standing_snapshot_id',
  public.admin_create_initial_standing_snapshot('e5400000-0000-4000-8000-000000000002')::text,
  true
);
reset role;
select is(
  (select count(*)::integer
   from public.standing_snapshots
   where id = current_setting('admin_final.initial_standing_snapshot_id')::uuid
     and not is_published and not is_archived),
  1,
  'úzká RPC vytvoří pouze pracovní, nepublikovaný snapshot'
);
select is(
  (select count(*)::integer
   from public.standing_entries
   where snapshot_id = current_setting('admin_final.initial_standing_snapshot_id')::uuid),
  0,
  'první snapshot je prázdný a nedoplňuje žádné smyšlené řádky'
);
select is(
  (select count(*)::integer
   from public.data_import_batches b
   join public.standing_snapshots s on s.import_batch_id = b.id
   where s.id = current_setting('admin_final.initial_standing_snapshot_id')::uuid
     and b.review_status = 'admin_edit'
     and b.source_sha256 is null
     and not b.independently_verified
     and not b.live_synchronized
     and b.imported_by = 'e5000000-0000-4000-8000-000000000001'
     and b.provenance like '%e5400000-0000-4000-8000-000000000002%'),
  1,
  'prázdný snapshot má výslovnou neověřenou ruční provenienci a autora'
);
select is(
  (select count(*)::integer
   from public.audit_log a
   join public.standing_snapshots s on a.resource_type = 'standing_snapshots' and a.resource_id = s.id
   where s.id = current_setting('admin_final.initial_standing_snapshot_id')::uuid)
  +
  (select count(*)::integer
   from public.audit_log a
   join public.standing_snapshots s on a.resource_type = 'data_import_batches' and a.resource_id = s.import_batch_id
   where s.id = current_setting('admin_final.initial_standing_snapshot_id')::uuid),
  2,
  'vytvoření provenience i snapshotu zanechá transakční audit'
);
select throws_ok(
  $$select public.publish_standing_snapshot(current_setting('admin_final.initial_standing_snapshot_id')::uuid)$$,
  '23514',
  'empty standing snapshot cannot be published',
  'prázdný koncept nelze publikovat'
);
select throws_ok(
  $$select public.admin_create_initial_standing_snapshot('e5400000-0000-4000-8000-000000000002')$$,
  '23505',
  'An active standings snapshot already exists for this competition edition.',
  'pro stejnou edici nelze nechtěně založit druhý prázdný koncept'
);
insert into public.opponents (id, name, normalized_name)
values (
  'e5400000-0000-4000-8000-000000000006',
  'Synthetic standings participant',
  'synthetic standings participant'
);
insert into public.standing_entries (
  competition_edition_id, snapshot_id, season_id, opponent_id, position,
  played, won, drawn, lost, goals_for, goals_against, points, is_public
)
values (
  'e5400000-0000-4000-8000-000000000002',
  current_setting('admin_final.initial_standing_snapshot_id')::uuid,
  '11111111-1111-4111-8111-111111111111',
  'e5400000-0000-4000-8000-000000000006',
  1, 1, 1, 0, 0, 1, 0, 3, false
);
select throws_ok(
  $$select public.admin_create_initial_standing_snapshot('e5400000-0000-4000-8000-000000000002')$$,
  '23505',
  'An active standings snapshot already exists for this competition edition.',
  'po zahájení vyplňování historie se nezaloží další prázdný koncept'
);
select throws_ok(
  $$select public.admin_update_media_asset(
    'e5200000-0000-4000-8000-000000000001', '', null, null, 'unknown', false
  )$$,
  '22023', null,
  'database rejects empty alternate text'
);
select throws_ok(
  $$select public.admin_update_media_asset(
    'e5200000-0000-4000-8000-000000000001', 'Syntetická fotografie', null, null, 'approved', true
  )$$,
  '22023', null,
  'database rejects approved media without provenance and rights holder'
);
select throws_ok(
  $$select public.admin_register_media_asset(
    'e5200000-0000-4000-8000-000000000002', 'partner_logo', 'synthetic.png', 'image/png',
    'originals/e5200000-0000-4000-8000-000000000002/source.png',
    'assets/e5200000-0000-4000-8000-000000000002/public.webp', 1024, 640, 480,
    'Syntetické logo', null, null, 'approved', true
  )$$,
  '22023', null,
  'database rejects approved media registration without provenance and rights holder'
);

update public.site_settings
set contact = contact || '{"audit_final_probe":"not-a-real-person@example.invalid"}'::jsonb
where singleton;
reset role;
select is(
  (select count(*)::integer
   from public.audit_log
   where actor_profile_id = 'e5000000-0000-4000-8000-000000000001'
     and resource_type = 'site_settings'
     and metadata->'changed_columns' ? 'contact'),
  1,
  'database mutation writes its audit row in the same transaction'
);
select ok(
  not exists (
    select 1 from public.audit_log
    where metadata::text like '%not-a-real-person@example.invalid%'
  ),
  'audit metadata excludes changed values'
);

create function public.admin_final_test_reject_audit_insert()
returns trigger
language plpgsql
set search_path = public, pg_temp
as $$
begin
  if (
    new.resource_type = 'site_settings'
    and (new.metadata->'changed_columns' ? 'contact')
  ) or new.resource_type = 'standing_snapshots' then
    raise exception 'synthetic audit sink failure' using errcode = '23514';
  end if;
  return new;
end;
$$;
create trigger admin_final_test_reject_audit_insert
before insert on public.audit_log
for each row execute function public.admin_final_test_reject_audit_insert();

select set_config(
  'request.jwt.claims',
  '{"sub":"e5000000-0000-4000-8000-000000000001","role":"authenticated"}',
  true
);
set local role authenticated;
select throws_ok(
  $$update public.site_settings
    set contact = contact || '{"audit_rollback_probe":"must-not-persist"}'::jsonb
    where singleton$$,
  '23514', 'synthetic audit sink failure',
  'audit write failure rejects the approved content mutation'
);
reset role;
select ok(
  not exists (
    select 1 from public.site_settings
    where contact ? 'audit_rollback_probe'
  ),
  'audit failure rolls back the content mutation'
);

select set_config(
  'request.jwt.claims',
  '{"sub":"e5000000-0000-4000-8000-000000000001","role":"authenticated"}',
  true
);
set local role authenticated;
select throws_ok(
  $$select public.admin_create_initial_standing_snapshot('e5400000-0000-4000-8000-000000000005')$$,
  '23514',
  'synthetic audit sink failure',
  'selhání auditu odmítne založení ručního standings snapshotu'
);
reset role;
select ok(
  not exists (
    select 1
    from public.standing_snapshots s
    where s.competition_edition_id = 'e5400000-0000-4000-8000-000000000005'
  )
  and not exists (
    select 1
    from public.data_import_batches b
    where b.provenance like '%e5400000-0000-4000-8000-000000000005%'
  ),
  'selhání snapshot auditu vrátí i vloženou provenienci'
);

select set_config('request.jwt.claims', '{"role":"anon"}', true);
set local role anon;
select is(
  (select count(*)::integer
   from public.media_assets
   where id = 'e5210000-0000-4000-8000-000000000001'),
  1,
  'approved logo metadata is public while its partner and tier are active'
);
select is(
  (select count(*)::integer
   from storage.objects
   where bucket_id = 'club-public'
     and name = 'assets/e5210000-0000-4000-8000-000000000001/public.webp'),
  0,
  'public clients cannot use direct Storage object access even while the logo is published'
);
reset role;

update public.partner_tiers
set is_active = false
where id = 'e5500000-0000-4000-8000-000000000001';
select set_config('request.jwt.claims', '{"role":"anon"}', true);
set local role anon;
select is(
  (select count(*)::integer
   from public.media_assets
   where id = 'e5210000-0000-4000-8000-000000000001'),
  1,
  'a shared logo remains public while another partner has an active tier'
);
select is(
  (select count(*)::integer
   from storage.objects
   where bucket_id = 'club-public'
     and name = 'assets/e5210000-0000-4000-8000-000000000001/public.webp'),
  0,
  'direct Storage access stays disabled when another partner still publishes the shared logo'
);
reset role;

update public.partners
set is_active = false
where id = 'e5510000-0000-4000-8000-000000000002';
select set_config('request.jwt.claims', '{"role":"anon"}', true);
set local role anon;
select is(
  (select count(*)::integer
   from public.media_assets
   where id = 'e5210000-0000-4000-8000-000000000001'),
  0,
  'deactivated partner references do not keep an otherwise unreferenced logo public'
);
select is(
  (select count(*)::integer
   from storage.objects
   where bucket_id = 'club-public'
     and name = 'assets/e5210000-0000-4000-8000-000000000001/public.webp'),
  0,
  'deactivated partner references keep the shared logo inaccessible through direct Storage access'
);
reset role;

update public.partners
set is_active = true
where id = 'e5510000-0000-4000-8000-000000000002';
update public.partner_tiers
set is_active = true
where id = 'e5500000-0000-4000-8000-000000000001';
update public.media_assets
set rights_status = 'rejected'
where id = 'e5210000-0000-4000-8000-000000000001';
select set_config('request.jwt.claims', '{"role":"anon"}', true);
set local role anon;
select is(
  (select count(*)::integer
   from public.media_assets
   where id = 'e5210000-0000-4000-8000-000000000001'),
  0,
  'revoked media rights immediately hide partner-logo metadata from anonymous readers'
);
reset role;

select * from finish();
rollback;
