-- T029-F4-02 read-only catalog snapshot for the public schema.
-- Run with psql -X -A -t -v ON_ERROR_STOP=1 -f this-file.
-- This query reads PostgreSQL catalogs only; it does not inspect application rows.
select jsonb_pretty(jsonb_build_object(
  'format_version', 1,
  'tables', coalesce((
    select jsonb_object_agg(c.relname, jsonb_build_object(
      'kind', c.relkind,
      'row_security', c.relrowsecurity,
      'force_row_security', c.relforcerowsecurity
    ) order by c.relname)
    from pg_class as c
    join pg_namespace as n on n.oid = c.relnamespace
    where n.nspname = 'public' and c.relkind in ('r', 'p')
  ), '{}'::jsonb),
  'views', coalesce((
    select jsonb_object_agg(c.relname, jsonb_build_object(
      'kind', c.relkind,
      'definition', pg_get_viewdef(c.oid, true),
      'options', to_jsonb(c.reloptions)
    ) order by c.relname)
    from pg_class as c
    join pg_namespace as n on n.oid = c.relnamespace
    where n.nspname = 'public' and c.relkind in ('v', 'm')
  ), '{}'::jsonb),
  'schema_acl', coalesce((
    select jsonb_agg(jsonb_build_object(
      'grantee', case when acl.grantee = 0 then 'PUBLIC' else pg_get_userbyid(acl.grantee) end,
      'privilege', acl.privilege_type,
      'grantable', acl.is_grantable
    ) order by grantee, privilege_type)
    from pg_namespace as n
    cross join lateral aclexplode(coalesce(n.nspacl, acldefault('n', n.nspowner))) as acl
    where n.nspname = 'public'
  ), '[]'::jsonb),
  'columns', coalesce((
    select jsonb_object_agg(c.relname || '.' || a.attname, jsonb_build_object(
      'ordinal', a.attnum,
      'type', pg_catalog.format_type(a.atttypid, a.atttypmod),
      'not_null', a.attnotnull,
      'default', pg_get_expr(d.adbin, d.adrelid, true),
      'identity', a.attidentity,
      'generated', a.attgenerated
    ) order by c.relname, a.attnum)
    from pg_attribute as a
    join pg_class as c on c.oid = a.attrelid
    join pg_namespace as n on n.oid = c.relnamespace
    left join pg_attrdef as d on d.adrelid = c.oid and d.adnum = a.attnum
    where n.nspname = 'public' and c.relkind in ('r', 'p')
      and a.attnum > 0 and not a.attisdropped
  ), '{}'::jsonb),
  'constraints', coalesce((
    select jsonb_object_agg(c.relname || '.' || con.conname, jsonb_build_object(
      'type', con.contype,
      'definition', pg_get_constraintdef(con.oid, true),
      'validated', con.convalidated,
      'deferrable', con.condeferrable,
      'initially_deferred', con.condeferred
    ) order by c.relname, con.conname)
    from pg_constraint as con
    join pg_class as c on c.oid = con.conrelid
    join pg_namespace as n on n.oid = c.relnamespace
    where n.nspname = 'public' and c.relkind in ('r', 'p')
  ), '{}'::jsonb),
  'policies', coalesce((
    select jsonb_object_agg(c.relname || '.' || p.polname, jsonb_build_object(
      'command', p.polcmd,
      'permissive', p.polpermissive,
      'roles', (select jsonb_agg(case when role_oid = 0 then 'PUBLIC' else pg_get_userbyid(role_oid) end order by role_oid)
                from unnest(p.polroles) as role_oid),
      'using', pg_get_expr(p.polqual, p.polrelid, true),
      'with_check', pg_get_expr(p.polwithcheck, p.polrelid, true)
    ) order by c.relname, p.polname)
    from pg_policy as p
    join pg_class as c on c.oid = p.polrelid
    join pg_namespace as n on n.oid = c.relnamespace
    where n.nspname = 'public' and c.relkind in ('r', 'p')
  ), '{}'::jsonb),
  'table_acl', coalesce((
    select jsonb_agg(jsonb_build_object(
      'table', c.relname,
      'grantee', case when acl.grantee = 0 then 'PUBLIC' else pg_get_userbyid(acl.grantee) end,
      'privilege', acl.privilege_type,
      'grantable', acl.is_grantable
    ) order by c.relname, grantee, privilege_type)
    from pg_class as c
    join pg_namespace as n on n.oid = c.relnamespace
    cross join lateral aclexplode(coalesce(c.relacl, acldefault('r', c.relowner))) as acl
    where n.nspname = 'public' and c.relkind in ('r', 'p')
  ), '[]'::jsonb),
  'column_acl', coalesce((
    select jsonb_agg(jsonb_build_object(
      'table', c.relname,
      'column', a.attname,
      'grantee', case when acl.grantee = 0 then 'PUBLIC' else pg_get_userbyid(acl.grantee) end,
      'privilege', acl.privilege_type,
      'grantable', acl.is_grantable
    ) order by c.relname, a.attnum, grantee, privilege_type)
    from pg_attribute as a
    join pg_class as c on c.oid = a.attrelid
    join pg_namespace as n on n.oid = c.relnamespace
    cross join lateral aclexplode(a.attacl) as acl
    where n.nspname = 'public' and c.relkind in ('r', 'p')
      and a.attnum > 0 and not a.attisdropped and a.attacl is not null
  ), '[]'::jsonb),
  'anon_effective_table_privileges', coalesce((
    select jsonb_agg(jsonb_build_object(
      'table', c.relname,
      'select', has_table_privilege('anon', c.oid, 'SELECT'),
      'insert', has_table_privilege('anon', c.oid, 'INSERT'),
      'update', has_table_privilege('anon', c.oid, 'UPDATE'),
      'delete', has_table_privilege('anon', c.oid, 'DELETE'),
      'truncate', has_table_privilege('anon', c.oid, 'TRUNCATE'),
      'references', has_table_privilege('anon', c.oid, 'REFERENCES'),
      'trigger', has_table_privilege('anon', c.oid, 'TRIGGER')
    ) order by c.relname)
    from pg_class as c
    join pg_namespace as n on n.oid = c.relnamespace
    where n.nspname = 'public' and c.relkind in ('r', 'p')
  ), '[]'::jsonb),
  'anon_effective_column_select', coalesce((
    select jsonb_object_agg(c.relname || '.' || a.attname,
      has_column_privilege('anon', c.oid, a.attnum, 'SELECT') order by c.relname, a.attnum)
    from pg_attribute as a
    join pg_class as c on c.oid = a.attrelid
    join pg_namespace as n on n.oid = c.relnamespace
    where n.nspname = 'public' and c.relkind in ('r', 'p')
      and a.attnum > 0 and not a.attisdropped
  ), '{}'::jsonb),
  'functions', coalesce((
    select jsonb_object_agg(p.proname || '(' || pg_get_function_identity_arguments(p.oid) || ')', jsonb_build_object(
      'result', pg_get_function_result(p.oid),
      'language', l.lanname,
      'volatility', p.provolatile,
      'security_definer', p.prosecdef,
      'configuration', to_jsonb(p.proconfig),
      -- Normalize checkout/platform line endings so the same function body
      -- hashes identically on Windows-created and Linux-hosted databases.
      'body_md5', md5(replace(replace(p.prosrc, E'\r\n', E'\n'), E'\r', E'\n')),
      'acl', coalesce((
        select jsonb_agg(jsonb_build_object(
          'grantee', case when acl.grantee = 0 then 'PUBLIC' else pg_get_userbyid(acl.grantee) end,
          'privilege', acl.privilege_type,
          'grantable', acl.is_grantable
        ) order by grantee, privilege_type)
        from aclexplode(coalesce(p.proacl, acldefault('f', p.proowner))) as acl
      ), '[]'::jsonb),
      'anon_execute', has_function_privilege('anon', p.oid, 'EXECUTE'),
      'authenticated_execute', has_function_privilege('authenticated', p.oid, 'EXECUTE')
    ) order by p.proname, pg_get_function_identity_arguments(p.oid))
    from pg_proc as p
    join pg_namespace as n on n.oid = p.pronamespace
    join pg_language as l on l.oid = p.prolang
    where n.nspname = 'public' and p.prokind in ('f', 'p')
  ), '{}'::jsonb)
));
