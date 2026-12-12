begin;

-- Every non-secret media download must pass through an application endpoint
-- that checks current publication state or the caller's capability on each
-- request. A private bucket alone is not enough while an API role can read
-- storage.objects directly or reuse a previously known authenticated URL.
do $$
begin
  if not exists (select 1 from storage.buckets where id = 'club-public') then
    raise exception 'Required Storage bucket club-public does not exist';
  end if;
end;
$$;

update storage.buckets
set public = false
where id = 'club-public';

drop policy if exists storage_public_variants_read on storage.objects;
drop policy if exists storage_media_admin_read on storage.objects;

commit;
