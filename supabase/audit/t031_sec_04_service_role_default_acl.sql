-- Read-only snapshot for the isolated verifier: the consolidated migration
-- must preserve every existing direct service_role default ACL entry.
select
  d.defaclrole::regrole::text as creator_role,
  case when d.defaclnamespace = 0 then '<global>' else d.defaclnamespace::regnamespace::text end as scope,
  d.defaclobjtype as object_type,
  a.privilege_type,
  a.is_grantable,
  a.grantor::regrole::text as grantor
from pg_default_acl d
cross join lateral aclexplode(d.defaclacl) a
where a.grantee = 'service_role'::regrole
order by creator_role, scope, object_type, privilege_type, is_grantable, grantor;
