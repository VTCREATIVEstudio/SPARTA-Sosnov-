-- MASTER 04 read-only schema parity snapshot for migration-owned objects.
-- Includes the public/private application schemas, the app-owned auth.users
-- trigger, Storage policies and the two club bucket settings. It does not
-- inspect Auth users or Storage object rows.
select jsonb_pretty(jsonb_build_object(
  'format_version', 1,
  'tables', coalesce((
    select jsonb_object_agg(n.nspname || '.' || c.relname, jsonb_build_object(
      'kind', c.relkind,
      'row_security', c.relrowsecurity,
      'force_row_security', c.relforcerowsecurity
    ) order by n.nspname, c.relname)
    from pg_class as c
    join pg_namespace as n on n.oid = c.relnamespace
    where n.nspname in ('public', 'private') and c.relkind in ('r', 'p')
  ), '{}'::jsonb),
  'columns', coalesce((
    select jsonb_object_agg(n.nspname || '.' || c.relname || '.' || a.attname, jsonb_build_object(
      'ordinal', a.attnum,
      'type', pg_catalog.format_type(a.atttypid, a.atttypmod),
      'not_null', a.attnotnull,
      'default', pg_get_expr(d.adbin, d.adrelid, true),
      'identity', a.attidentity,
      'generated', a.attgenerated
    ) order by n.nspname, c.relname, a.attnum)
    from pg_attribute as a
    join pg_class as c on c.oid = a.attrelid
    join pg_namespace as n on n.oid = c.relnamespace
    left join pg_attrdef as d on d.adrelid = c.oid and d.adnum = a.attnum
    where n.nspname in ('public', 'private') and c.relkind in ('r', 'p')
      and a.attnum > 0 and not a.attisdropped
  ), '{}'::jsonb),
  'constraints', coalesce((
    select jsonb_object_agg(n.nspname || '.' || c.relname || '.' || con.conname, jsonb_build_object(
      'type', con.contype,
      'definition', pg_get_constraintdef(con.oid, true),
      'validated', con.convalidated,
      'deferrable', con.condeferrable,
      'initially_deferred', con.condeferred
    ) order by n.nspname, c.relname, con.conname)
    from pg_constraint as con
    join pg_class as c on c.oid = con.conrelid
    join pg_namespace as n on n.oid = c.relnamespace
    where n.nspname in ('public', 'private') and c.relkind in ('r', 'p')
  ), '{}'::jsonb),
  'indexes', coalesce((
    select jsonb_object_agg(n.nspname || '.' || t.relname || '.' || i.relname, jsonb_build_object(
      'definition', pg_get_indexdef(i.oid),
      'unique', x.indisunique,
      'primary', x.indisprimary,
      'valid', x.indisvalid,
      'ready', x.indisready
    ) order by n.nspname, t.relname, i.relname)
    from pg_index as x
    join pg_class as t on t.oid = x.indrelid
    join pg_class as i on i.oid = x.indexrelid
    join pg_namespace as n on n.oid = t.relnamespace
    where n.nspname in ('public', 'private')
  ), '{}'::jsonb),
  'policies', coalesce((
    select jsonb_object_agg(schemaname || '.' || tablename || '.' || policyname, jsonb_build_object(
      'command', cmd,
      'roles', roles,
      'using', qual,
      'with_check', with_check
    ) order by schemaname, tablename, policyname)
    from pg_policies
    where schemaname in ('public', 'private')
       or (schemaname = 'storage' and left(policyname, 8) = 'storage_')
  ), '{}'::jsonb),
  'triggers', coalesce((
    select jsonb_object_agg(n.nspname || '.' || c.relname || '.' || t.tgname, jsonb_build_object(
      'enabled', t.tgenabled,
      'definition', pg_get_triggerdef(t.oid, true)
    ) order by n.nspname, c.relname, t.tgname)
    from pg_trigger as t
    join pg_class as c on c.oid = t.tgrelid
    join pg_namespace as n on n.oid = c.relnamespace
    where not t.tgisinternal
      and (n.nspname in ('public', 'private')
        or (n.nspname = 'auth' and c.relname = 'users' and t.tgname = 'on_auth_user_created'))
  ), '{}'::jsonb),
  'functions', coalesce((
    select jsonb_object_agg(n.nspname || '.' || p.proname || '(' || pg_get_function_identity_arguments(p.oid) || ')', jsonb_build_object(
      'result', pg_get_function_result(p.oid),
      'language', l.lanname,
      'volatility', p.provolatile,
      'security_definer', p.prosecdef,
      'owner', pg_get_userbyid(p.proowner),
      'definition_hash', md5(regexp_replace(pg_get_functiondef(p.oid), E'\\s+', ' ', 'g')),
      'acl', coalesce(p.proacl::text, ''),
      'configuration', to_jsonb(p.proconfig)
    ) order by n.nspname, p.proname, pg_get_function_identity_arguments(p.oid))
    from pg_proc as p
    join pg_namespace as n on n.oid = p.pronamespace
    join pg_language as l on l.oid = p.prolang
    where n.nspname in ('public', 'private') and p.prokind in ('f', 'p')
  ), '{}'::jsonb),
  'views', coalesce((
    select jsonb_object_agg(n.nspname || '.' || c.relname, jsonb_build_object(
      'kind', c.relkind,
      'definition_hash', md5(regexp_replace(pg_get_viewdef(c.oid, true), E'\\s+', ' ', 'g')),
      'owner', pg_get_userbyid(c.relowner),
      'acl', coalesce(c.relacl::text, ''),
      'row_security', c.relrowsecurity,
      'force_row_security', c.relforcerowsecurity
    ) order by n.nspname, c.relname)
    from pg_class as c
    join pg_namespace as n on n.oid = c.relnamespace
    where n.nspname in ('public', 'private') and c.relkind in ('v', 'm')
  ), '{}'::jsonb),
  'types', coalesce((
    select jsonb_object_agg(n.nspname || '.' || t.typname, jsonb_build_object(
      'kind', t.typtype,
      'base_type', case when t.typtype = 'd' then format_type(t.typbasetype, t.typtypmod) else null end,
      'not_null', t.typnotnull,
      'default', t.typdefault,
      'enum_labels', coalesce((
        select jsonb_agg(e.enumlabel order by e.enumsortorder)
        from pg_enum as e where e.enumtypid = t.oid
      ), '[]'::jsonb),
      'acl', coalesce(t.typacl::text, '')
    ) order by n.nspname, t.typname)
    from pg_type as t
    join pg_namespace as n on n.oid = t.typnamespace
    where n.nspname in ('public', 'private') and t.typtype in ('e', 'd') and t.typcategory <> 'A'
  ), '{}'::jsonb),
  'schema_acl', coalesce((
    select jsonb_object_agg(n.nspname, coalesce(n.nspacl::text, '') order by n.nspname)
    from pg_namespace as n where n.nspname in ('public', 'private')
  ), '{}'::jsonb),
  'relation_acl', coalesce((
    select jsonb_object_agg(n.nspname || '.' || c.relname, coalesce(c.relacl::text, '') order by n.nspname, c.relname)
    from pg_class as c
    join pg_namespace as n on n.oid = c.relnamespace
    where (n.nspname in ('public', 'private') and c.relkind in ('r', 'p', 'v', 'm', 'S'))
       or (n.nspname = 'auth' and c.relname = 'users')
       or (n.nspname = 'storage' and c.relname in ('buckets', 'objects'))
  ), '{}'::jsonb),
  'column_acl', coalesce((
    select jsonb_agg(jsonb_build_object(
      'table', n.nspname || '.' || c.relname,
      'column', a.attname,
      'grantee', case when acl.grantee = 0 then 'PUBLIC' else pg_get_userbyid(acl.grantee) end,
      'privilege', acl.privilege_type,
      'grantable', acl.is_grantable
    ) order by n.nspname, c.relname, a.attnum, acl.grantee, acl.privilege_type)
    from pg_attribute as a
    join pg_class as c on c.oid = a.attrelid
    join pg_namespace as n on n.oid = c.relnamespace
    cross join lateral aclexplode(a.attacl) as acl
    where n.nspname in ('public', 'private') and c.relkind in ('r', 'p')
      and a.attnum > 0 and not a.attisdropped and a.attacl is not null
  ), '[]'::jsonb),
  'default_acl', coalesce((
    select jsonb_agg(jsonb_build_object(
      'schema', case when d.defaclnamespace = 0 then 'GLOBAL' else d.defaclnamespace::regnamespace::text end,
      'object_type', d.defaclobjtype,
      'acl', coalesce(d.defaclacl::text, '')
    ) order by d.defaclnamespace, d.defaclobjtype)
    from pg_default_acl as d
    where d.defaclnamespace = 0 or d.defaclnamespace in (
      select n.oid from pg_namespace as n where n.nspname in ('public', 'private')
    )
  ), '[]'::jsonb),
  'storage_bucket_config', coalesce((
    select jsonb_agg(jsonb_build_object(
      'id', b.id,
      'name', b.name,
      'public', b.public,
      'file_size_limit', b.file_size_limit,
      'allowed_mime_types', b.allowed_mime_types
    ) order by b.id)
    from storage.buckets as b where b.id in ('club-public', 'club-originals')
  ), '[]'::jsonb)
));
