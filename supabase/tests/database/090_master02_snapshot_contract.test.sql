begin;

create extension if not exists pgtap with schema extensions;

select plan(41);

select has_table('public', 'data_import_batches', 'importní evidence existuje');
select has_table('public', 'standing_snapshots', 'historické snapshoty existují');
select has_table('public', 'standing_participant_crosswalk', 'crosswalk účastníků existuje');
select has_column('public', 'standing_snapshots', 'is_archived', 'snapshot lze archivovat bez mazání historie');
select has_column('public', 'standing_entries', 'snapshot_id', 'řádek tabulky odkazuje na snapshot');
select col_not_null('public', 'standing_entries', 'snapshot_id', 'řádek nemůže být bez snapshotu');
select has_index('public', 'standing_entries', 'standing_entries_snapshot_position_idx', 'pozice je unikátní v rámci snapshotu');
select has_index('public', 'standing_entries', 'standing_entries_snapshot_internal_team_idx', 'interní tým je unikátní v rámci snapshotu');
select has_index('public', 'standing_entries', 'standing_entries_snapshot_opponent_idx', 'soupeř je unikátní v rámci snapshotu');
select has_index('public', 'standing_snapshots', 'standing_snapshots_one_published_per_edition_idx', 'edice má nejvýše jeden publikovaný snapshot');
select ok(
  (select data_type = 'timestamp without time zone'
   from information_schema.columns
   where table_schema = 'public' and table_name = 'data_import_batches'
     and column_name = 'source_captured_at_local'),
  'čas zachycení se ukládá bez nedoloženého pásma'
);
select ok(
  (select data_type = 'timestamp with time zone'
   from information_schema.columns
   where table_schema = 'public' and table_name = 'data_import_batches'
     and column_name = 'imported_at'),
  'čas importu je samostatný zonovaný instant'
);
select ok(
  (select is_nullable = 'YES'
   from information_schema.columns
   where table_schema = 'public' and table_name = 'data_import_batches'
     and column_name = 'source_timezone'),
  'neznámé zdrojové pásmo lze uložit jako NULL'
);
select ok(
  (select relrowsecurity from pg_class where oid = 'public.data_import_batches'::regclass)
  and (select relrowsecurity from pg_class where oid = 'public.standing_snapshots'::regclass)
  and (select relrowsecurity from pg_class where oid = 'public.standing_participant_crosswalk'::regclass),
  'všechny nové tabulky mají RLS'
);
select ok(not has_table_privilege('anon', 'public.data_import_batches', 'SELECT'), 'anon nečte provenienci importů');
select ok(has_table_privilege('authenticated', 'public.data_import_batches', 'SELECT'), 'ověřený správce může číst provenienci');
select ok(not has_table_privilege('authenticated', 'public.standing_snapshots', 'INSERT'), 'správce nemůže ručně falšovat metadata zdroje snapshotu');
select ok(has_table_privilege('anon', 'public.standing_snapshots', 'SELECT'), 'veřejný web může číst publikované snapshoty pod RLS');
select ok(not has_table_privilege('anon', 'public.standing_participant_crosswalk', 'SELECT'), 'veřejnost nečte interní crosswalk');
select ok(has_function_privilege('authenticated', 'public.publish_standing_snapshot(uuid)', 'EXECUTE'), 'publikování snapshotu vyžaduje ověřenou roli');
select ok(not has_function_privilege('anon', 'public.publish_standing_snapshot(uuid)', 'EXECUTE'), 'anon nemůže publikovat snapshot');
select ok(has_function_privilege('authenticated', 'public.clone_standing_snapshot(uuid)', 'EXECUTE'), 'správce může vytvořit verzovaný pracovní klon');
select ok(not has_function_privilege('anon', 'public.clone_standing_snapshot(uuid)', 'EXECUTE'), 'anon nemůže klonovat snapshot');
select ok(
  to_regprocedure('public.admin_create_initial_standing_snapshot(uuid)') is not null,
  'administrace má úzkou databázovou cestu pro první prázdný koncept tabulky'
);
select ok(
  has_function_privilege('authenticated', 'public.admin_create_initial_standing_snapshot(uuid)', 'EXECUTE'),
  'ověřený správce může vytvořit první koncept přes autorizovanou RPC'
);
select ok(
  not has_function_privilege('anon', 'public.admin_create_initial_standing_snapshot(uuid)', 'EXECUTE'),
  'veřejnost nemůže zakládat koncepty historických tabulek'
);
select ok(
  not has_function_privilege('anon', 'public.guard_published_standing_entry_mutation()', 'EXECUTE')
  and not has_function_privilege('authenticated', 'public.guard_published_standing_entry_mutation()', 'EXECUTE')
  and not has_function_privilege('service_role', 'public.guard_published_standing_entry_mutation()', 'EXECUTE'),
  'trigger guard zůstává neveřejná funkce bez klientského EXECUTE'
);
select is(
  (select pg_get_userbyid(proowner) from pg_proc where oid = 'public.guard_published_standing_entry_mutation()'::regprocedure),
  'postgres'::name,
  'vlastníkem trigger guard je omezená migrační role postgres'
);
select ok(has_function_privilege('authenticated', 'public.admin_create_roster_player(text,text,text,text,uuid,smallint,public.player_position,integer,boolean)', 'EXECUTE'), 'správce může atomicky přidat hráče a členství');
select ok(not has_function_privilege('anon', 'public.admin_create_roster_player(text,text,text,text,uuid,smallint,public.player_position,integer,boolean)', 'EXECUTE'), 'anon nemůže přidávat hráče');
select ok(has_function_privilege('authenticated', 'public.admin_update_roster_membership(uuid,text,smallint,public.player_position,integer,boolean,boolean)', 'EXECUTE'), 'správce může atomicky upravit hráče a členství');
select ok(not has_function_privilege('anon', 'public.admin_update_roster_membership(uuid,text,smallint,public.player_position,integer,boolean,boolean)', 'EXECUTE'), 'anon nemůže upravovat hráče');
select ok(has_function_privilege('authenticated', 'public.admin_create_match_for_edition(text,uuid,uuid,uuid,timestamp without time zone,public.club_side,public.match_status,smallint,smallint,text,boolean)', 'EXECUTE'), 'správce může vytvořit zápas svázaný s edicí a lokálním časem klubu');
select ok(not has_function_privilege('anon', 'public.admin_create_match_for_edition(text,uuid,uuid,uuid,timestamp without time zone,public.club_side,public.match_status,smallint,smallint,text,boolean)', 'EXECUTE'), 'anon nemůže vytvářet zápasy');
select ok(has_function_privilege('authenticated', 'public.admin_update_match(uuid,timestamp without time zone,public.match_status,smallint,smallint,text,boolean)', 'EXECUTE'), 'správce může upravit zápas');
select ok(not has_function_privilege('anon', 'public.admin_update_match(uuid,timestamp without time zone,public.match_status,smallint,smallint,text,boolean)', 'EXECUTE'), 'anon nemůže upravovat zápasy');
select ok(
  exists (select 1 from pg_trigger where tgrelid = 'public.standing_entries'::regclass and tgname = 'standing_entries_immutable_published' and not tgisinternal),
  'publikované řádky tabulky jsou databázově neměnné'
);

select set_config(
  'request.jwt.claims',
  '{"sub":"e0000000-0000-4000-8000-000000000002","role":"authenticated"}',
  true
);
set local role authenticated;
select throws_ok(
  $$select public.admin_create_roster_player('Test', 'Hráč', 'Test Hráč', 'test-hrac', '33333333-3333-4333-8333-333333333333', null, 'defender', 0, false)$$,
  '42501', null, 'content správce bez sports.manage hráče nevytvoří'
);
select throws_ok(
  $$select public.admin_update_roster_membership('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', 'Test hráč', null, 'defender', 0, false, true)$$,
  '42501', null, 'content správce bez sports.manage hráče neupraví'
);
select throws_ok(
  $$select public.admin_create_match('test-zapas', 'cccccccc-cccc-4ccc-8ccc-ccccccccccc1', '2026-09-01 15:00', 'home', 'scheduled', null, null, null)$$,
  '42501', null, 'content správce bez sports.manage zápas nevytvoří'
);
select throws_ok(
  $$select public.admin_update_match('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', '2026-09-01 15:00', 'scheduled', null, null, null, true)$$,
  '42501', null, 'content správce bez sports.manage zápas neupraví'
);
reset role;

select * from finish();
rollback;
