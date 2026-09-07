begin;

do $$
begin
  update storage.buckets
  set public = true
  where id = 'club-public';

  if not found then
    raise exception 'Required Storage bucket club-public does not exist';
  end if;

  update storage.buckets
  set public = false
  where id = 'club-originals';

  if not found then
    raise exception 'Required Storage bucket club-originals does not exist';
  end if;
end;
$$;

commit;
