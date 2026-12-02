-- Read-only, deterministic baseline for review and rollback planning of
-- T031-SEC-04. Contains no password hashes, sessions, or application rows.
-- Run against an authorized source snapshot and its isolated restore; compare
-- the JSON object before considering any migration or rollback rehearsal.

with app_tables(table_name) as (
  values
    ('media_assets'), ('seasons'), ('teams'), ('players'), ('staff_members'),
    ('competitions'), ('opponents'), ('venues'), ('article_categories'),
    ('partner_tiers'), ('team_seasons'), ('player_team_memberships'),
    ('team_staff_memberships'), ('competition_editions'),
    ('competition_team_entries'), ('matches'), ('standing_entries'),
    ('club_pages'), ('articles'), ('galleries'), ('gallery_media'),
    ('partners'), ('events'), ('site_settings'), ('redirects'), ('profiles'),
    ('roles'), ('capabilities'), ('role_capabilities'), ('user_roles'),
    ('audit_log')
), app_functions(signature) as (
  values
    ('public.get_public_matches(text,public.match_status,uuid,uuid,timestamptz,timestamptz,text,integer,integer)'),
    ('public.is_valid_slug(text)'),
    ('public.set_updated_at()'),
    ('public.prevent_audit_log_mutation()'),
    ('public.set_match_name_snapshots()'),
    ('private.has_capability(text)'),
    ('private.is_valid_public_content_link(text)'),
    ('private.is_valid_public_article_body(jsonb)'),
    ('private.handle_new_auth_user()')
), table_objects as (
  select c.oid, c.relname, c.relkind, c.relowner, c.relacl
  from pg_class c
  join pg_namespace n on n.oid = c.relnamespace and n.nspname = 'public'
  join app_tables a on a.table_name = c.relname
  where c.relkind in ('r', 'p')
), sequence_objects as (
  select distinct s.oid, s.relname, s.relowner, s.relacl
  from table_objects t
  join pg_depend d on d.refclassid = 'pg_class'::regclass
    and d.refobjid = t.oid and d.classid = 'pg_class'::regclass
    and d.deptype in ('a', 'i')
  join pg_class s on s.oid = d.objid and s.relkind = 'S'
), function_objects as (
  select p.oid, p.proowner, p.proacl, p.prosecdef, p.proconfig
  from pg_proc p
  where p.oid in (
    select to_regprocedure(signature)
    from app_functions
  )
)
select jsonb_build_object(
  'roles', (
    select jsonb_agg(jsonb_build_object(
      'name', r.rolname,
      'superuser', r.rolsuper,
      'inherit', r.rolinherit,
      'create_role', r.rolcreaterole,
      'create_db', r.rolcreatedb,
      'login', r.rolcanlogin,
      'replication', r.rolreplication,
      'bypass_rls', r.rolbypassrls,
      'connection_limit', r.rolconnlimit,
      'settings', coalesce(to_jsonb(r.rolconfig), '[]'::jsonb)
    ) order by r.rolname)
    from pg_roles r
    where r.rolname not like 'pg\_%' escape '\'
  ),
  'memberships', (
    select coalesce(jsonb_agg(jsonb_build_object(
      'role', granted.rolname,
      'member', member.rolname,
      'grantor', grantor.rolname,
      'admin_option', m.admin_option,
      'inherit_option', m.inherit_option,
      'set_option', m.set_option
    ) order by granted.rolname, member.rolname, grantor.rolname), '[]'::jsonb)
    from pg_auth_members m
    join pg_roles granted on granted.oid = m.roleid
    join pg_roles member on member.oid = m.member
    join pg_roles grantor on grantor.oid = m.grantor
  ),
  'tables', (
    select coalesce(jsonb_agg(jsonb_build_object(
      'object', format('public.%I', t.relname),
      'kind', t.relkind,
      'owner', pg_get_userbyid(t.relowner),
      'raw_acl', t.relacl::text,
      'entries', coalesce((
        select jsonb_agg(jsonb_build_object(
          'grantee', case a.grantee when 0 then 'PUBLIC' else a.grantee::regrole::text end,
          'grantor', a.grantor::regrole::text,
          'privilege', a.privilege_type,
          'grantable', a.is_grantable
        ) order by a.grantee, a.privilege_type, a.grantor)
        from aclexplode(t.relacl) a
      ), '[]'::jsonb)
    ) order by t.relname), '[]'::jsonb)
    from table_objects t
  ),
  'column_acls', (
    select coalesce(jsonb_agg(jsonb_build_object(
      'object', format('public.%I.%I', t.relname, a.attname),
      'raw_acl', a.attacl::text,
      'entries', coalesce((
        select jsonb_agg(jsonb_build_object(
          'grantee', case x.grantee when 0 then 'PUBLIC' else x.grantee::regrole::text end,
          'grantor', x.grantor::regrole::text,
          'privilege', x.privilege_type,
          'grantable', x.is_grantable
        ) order by x.grantee, x.privilege_type, x.grantor)
        from aclexplode(a.attacl) x
      ), '[]'::jsonb)
    ) order by t.relname, a.attnum), '[]'::jsonb)
    from table_objects t
    join pg_attribute a on a.attrelid = t.oid and a.attnum > 0 and not a.attisdropped
    where a.attacl is not null
  ),
  'owned_sequences', (
    select coalesce(jsonb_agg(jsonb_build_object(
      'object', format('public.%I', s.relname),
      'owner', pg_get_userbyid(s.relowner),
      'raw_acl', s.relacl::text,
      'entries', coalesce((
        select jsonb_agg(jsonb_build_object(
          'grantee', case a.grantee when 0 then 'PUBLIC' else a.grantee::regrole::text end,
          'grantor', a.grantor::regrole::text,
          'privilege', a.privilege_type,
          'grantable', a.is_grantable
        ) order by a.grantee, a.privilege_type, a.grantor)
        from aclexplode(s.relacl) a
      ), '[]'::jsonb)
    ) order by s.relname), '[]'::jsonb)
    from sequence_objects s
  ),
  'functions', (
    select coalesce(jsonb_agg(jsonb_build_object(
      'signature', p.oid::regprocedure::text,
      'owner', pg_get_userbyid(p.proowner),
      'security_definer', p.prosecdef,
      'settings', coalesce(to_jsonb(p.proconfig), '[]'::jsonb),
      'raw_acl', p.proacl::text,
      'entries', coalesce((
        select jsonb_agg(jsonb_build_object(
          'grantee', case a.grantee when 0 then 'PUBLIC' else a.grantee::regrole::text end,
          'grantor', a.grantor::regrole::text,
          'privilege', a.privilege_type,
          'grantable', a.is_grantable
        ) order by a.grantee, a.privilege_type, a.grantor)
        from aclexplode(p.proacl) a
      ), '[]'::jsonb)
    ) order by p.oid::regprocedure::text), '[]'::jsonb)
    from function_objects p
  ),
  'default_acls', (
    select coalesce(jsonb_agg(jsonb_build_object(
      'creator', d.defaclrole::regrole::text,
      'schema', case when d.defaclnamespace = 0 then '<global>'
        else d.defaclnamespace::regnamespace::text end,
      'object_type', d.defaclobjtype,
      'raw_acl', d.defaclacl::text,
      'entries', coalesce((
        select jsonb_agg(jsonb_build_object(
          'grantee', case a.grantee when 0 then 'PUBLIC' else a.grantee::regrole::text end,
          'grantor', a.grantor::regrole::text,
          'privilege', a.privilege_type,
          'grantable', a.is_grantable
        ) order by a.grantee, a.privilege_type, a.grantor)
        from aclexplode(d.defaclacl) a
      ), '[]'::jsonb)
    ) order by d.defaclrole, d.defaclnamespace, d.defaclobjtype), '[]'::jsonb)
    from pg_default_acl d
  )
) as t031_sec_04_rollback_snapshot;
