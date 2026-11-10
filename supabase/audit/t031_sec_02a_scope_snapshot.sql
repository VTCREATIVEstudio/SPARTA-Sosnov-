select
  c.relname as object_name,
  c.relkind as object_kind,
  pg_get_userbyid(c.relowner) as object_owner,
  coalesce(c.relacl::text, '') as direct_acl,
  has_table_privilege('anon', c.oid, 'TRUNCATE') as anon_truncate,
  has_table_privilege('anon', c.oid, 'REFERENCES') as anon_references,
  has_table_privilege('anon', c.oid, 'TRIGGER') as anon_trigger,
  has_table_privilege('anon', c.oid, 'MAINTAIN') as anon_maintain,
  has_table_privilege('authenticated', c.oid, 'TRUNCATE') as authenticated_truncate,
  has_table_privilege('authenticated', c.oid, 'REFERENCES') as authenticated_references,
  has_table_privilege('authenticated', c.oid, 'TRIGGER') as authenticated_trigger,
  has_table_privilege('authenticated', c.oid, 'MAINTAIN') as authenticated_maintain
from pg_class c
join pg_namespace n on n.oid = c.relnamespace
where n.nspname = 'public' and c.relkind in ('r', 'p', 'v', 'm', 'f')
order by c.relname;
