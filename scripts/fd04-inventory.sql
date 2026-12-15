\set ON_ERROR_STOP on
BEGIN ISOLATION LEVEL REPEATABLE READ READ ONLY;
SET TRANSACTION SNAPSHOT :'snapshot';
SET LOCAL row_security = off;
SET LOCAL timezone = 'UTC';
SELECT json_build_object('kind','table','schema',n.nspname,'name',c.relname)::text
FROM pg_class c JOIN pg_namespace n ON n.oid=c.relnamespace
WHERE false;
SELECT format(
  'SELECT json_build_object(''kind'',''table'',''schema'',%L,''name'',%L,''count'',count(*),''sha256'',encode(sha256(convert_to(coalesce(string_agg(h, '''' ORDER BY h), ''''), ''UTF8'')),''hex''))::text FROM (SELECT encode(sha256(convert_to(row_to_json(t)::text,''UTF8'')),''hex'') AS h FROM %I.%I t) r;',
  n.nspname,c.relname,n.nspname,c.relname)
FROM pg_class c JOIN pg_namespace n ON n.oid=c.relnamespace
WHERE c.relkind IN ('r','p','m') AND n.nspname !~ '^pg_' AND n.nspname <> 'information_schema'
ORDER BY n.nspname,c.relname
\gexec
SELECT json_build_object('kind','relation','schema',n.nspname,'name',c.relname,'type',c.relkind,'owner',pg_get_userbyid(c.relowner),'acl',c.relacl::text,'rls',c.relrowsecurity,'force_rls',c.relforcerowsecurity)::text
FROM pg_class c JOIN pg_namespace n ON n.oid=c.relnamespace
WHERE c.relkind IN ('r','p','m','v','S','f') AND n.nspname !~ '^pg_' AND n.nspname <> 'information_schema'
ORDER BY n.nspname,c.relname;
SELECT json_build_object('kind','policy','schema',schemaname,'table',tablename,'name',policyname,'permissive',permissive,'roles',roles,'command',cmd,'using',qual,'check',with_check)::text
FROM pg_policies ORDER BY schemaname,tablename,policyname;
SELECT json_build_object('kind','constraint','schema',n.nspname,'table',c.relname,'name',x.conname,'definition',pg_get_constraintdef(x.oid,true))::text
FROM pg_constraint x JOIN pg_class c ON c.oid=x.conrelid JOIN pg_namespace n ON n.oid=c.relnamespace
WHERE n.nspname !~ '^pg_' AND n.nspname <> 'information_schema' ORDER BY n.nspname,c.relname,x.conname;
SELECT json_build_object('kind','trigger','schema',n.nspname,'table',c.relname,'name',t.tgname,'definition',pg_get_triggerdef(t.oid,true),'enabled',t.tgenabled)::text
FROM pg_trigger t JOIN pg_class c ON c.oid=t.tgrelid JOIN pg_namespace n ON n.oid=c.relnamespace
WHERE NOT t.tgisinternal AND n.nspname !~ '^pg_' AND n.nspname <> 'information_schema' ORDER BY n.nspname,c.relname,t.tgname;
SELECT json_build_object('kind','function','schema',n.nspname,'name',p.proname,'args',pg_get_function_identity_arguments(p.oid),'owner',pg_get_userbyid(p.proowner),'acl',p.proacl::text,'definition_sha256',encode(sha256(convert_to(pg_get_functiondef(p.oid),'UTF8')),'hex'))::text
FROM pg_proc p JOIN pg_namespace n ON n.oid=p.pronamespace
WHERE p.prokind IN ('f','p','w') AND n.nspname !~ '^pg_' AND n.nspname <> 'information_schema'
ORDER BY n.nspname,p.proname,pg_get_function_identity_arguments(p.oid);
SELECT json_build_object('kind','default_acl','owner',pg_get_userbyid(d.defaclrole),'schema',coalesce(n.nspname,'<global>'),'type',d.defaclobjtype,'acl',d.defaclacl::text)::text
FROM pg_default_acl d LEFT JOIN pg_namespace n ON n.oid=d.defaclnamespace
ORDER BY pg_get_userbyid(d.defaclrole),n.nspname,d.defaclobjtype;
SELECT json_build_object('kind','role','name',rolname,'super',rolsuper,'inherit',rolinherit,'createrole',rolcreaterole,'createdb',rolcreatedb,'login',rolcanlogin,'replication',rolreplication,'bypassrls',rolbypassrls)::text
FROM pg_roles ORDER BY rolname;
SELECT json_build_object('kind','membership','role',r.rolname,'member',m.rolname,'grantor',g.rolname,'admin',a.admin_option,'inherit',a.inherit_option,'set',a.set_option)::text
FROM pg_auth_members a JOIN pg_roles r ON r.oid=a.roleid JOIN pg_roles m ON m.oid=a.member JOIN pg_roles g ON g.oid=a.grantor
ORDER BY r.rolname,m.rolname,g.rolname;
SELECT json_build_object('kind','schema','schema',n.nspname,'owner',pg_get_userbyid(n.nspowner),'acl',n.nspacl::text)::text
FROM pg_namespace n WHERE n.nspname !~ '^pg_' AND n.nspname <> 'information_schema' ORDER BY n.nspname;
SELECT json_build_object('kind','column','schema',n.nspname,'table',c.relname,'name',a.attname,'type',format_type(a.atttypid,a.atttypmod),'not_null',a.attnotnull,'acl',a.attacl::text,'default',pg_get_expr(d.adbin,d.adrelid))::text
FROM pg_attribute a JOIN pg_class c ON c.oid=a.attrelid JOIN pg_namespace n ON n.oid=c.relnamespace
LEFT JOIN pg_attrdef d ON d.adrelid=a.attrelid AND d.adnum=a.attnum
WHERE c.relkind IN ('r','p','m','v','f') AND a.attnum>0 AND NOT a.attisdropped AND n.nspname !~ '^pg_' AND n.nspname <> 'information_schema'
ORDER BY n.nspname,c.relname,a.attnum;
SELECT json_build_object('kind','index','schema',n.nspname,'name',c.relname,'definition',pg_get_indexdef(c.oid))::text
FROM pg_class c JOIN pg_namespace n ON n.oid=c.relnamespace WHERE c.relkind IN ('i','I') AND n.nspname !~ '^pg_' AND n.nspname <> 'information_schema'
ORDER BY n.nspname,c.relname;
SELECT json_build_object('kind','effective_table','schema',n.nspname,'name',c.relname,'role',r.rolname,'select',has_table_privilege(r.oid,c.oid,'SELECT'),'insert',has_table_privilege(r.oid,c.oid,'INSERT'),'update',has_table_privilege(r.oid,c.oid,'UPDATE'),'delete',has_table_privilege(r.oid,c.oid,'DELETE'))::text
FROM pg_class c JOIN pg_namespace n ON n.oid=c.relnamespace CROSS JOIN pg_roles r
WHERE c.relkind IN ('r','p','m','v','f') AND n.nspname IN ('public','private','auth','storage') AND r.rolname IN ('anon','authenticated','service_role')
ORDER BY n.nspname,c.relname,r.rolname;
SELECT json_build_object('kind','effective_function','schema',n.nspname,'name',p.proname,'args',pg_get_function_identity_arguments(p.oid),'role',r.rolname,'execute',has_function_privilege(r.oid,p.oid,'EXECUTE'))::text
FROM pg_proc p JOIN pg_namespace n ON n.oid=p.pronamespace CROSS JOIN pg_roles r
WHERE p.prokind IN ('f','p','w') AND n.nspname IN ('public','private') AND r.rolname IN ('anon','authenticated','service_role')
ORDER BY n.nspname,p.proname,pg_get_function_identity_arguments(p.oid),r.rolname;
COMMIT;
