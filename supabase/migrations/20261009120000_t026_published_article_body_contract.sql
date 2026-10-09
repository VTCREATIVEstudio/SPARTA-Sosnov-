begin;

create or replace function private.is_valid_public_content_link(value text)
returns boolean
language plpgsql
immutable
set search_path = pg_catalog, private, pg_temp
as $$
declare
  trim_chars constant text := E' \t\n\r\f\013' || U&'\00A0\1680\2000\2001\2002\2003\2004\2005\2006\2007\2008\2009\200A\2028\2029\202F\205F\3000\FEFF';
  normalized text;
  authority text;
  host text;
  port_text text;
  ip_part text;
  position_index integer;
begin
  if value is null then
    return false;
  end if;

  normalized := btrim(value, trim_chars);
  if char_length(normalized) = 0 or char_length(normalized) > 2048 then
    return false;
  end if;

  if normalized in ('/', '/klub', '/kontakt', '/novinky', '/#aktualne', '/#novinky', '/#partneri')
    or normalized ~ '^/(novinky|tymy|zapasy)/[a-z0-9]+(-[a-z0-9]+)*$' then
    return true;
  end if;

  if lower(normalized) not like 'https://%' or position(chr(92) in normalized) > 0 then
    return false;
  end if;

  for position_index in 1..char_length(trim_chars) loop
    if position(substr(trim_chars, position_index, 1) in normalized) > 0 then
      return false;
    end if;
  end loop;

  authority := split_part(split_part(split_part(substr(normalized, 9), '/', 1), '?', 1), '#', 1);
  if authority = '' or position('@' in authority) > 0 then
    return false;
  end if;

  if authority ~ ':[0-9]+$' then
    port_text := substring(authority from ':([0-9]+)$');
    if char_length(port_text) > 5 or port_text::numeric > 65535 then
      return false;
    end if;
    host := regexp_replace(authority, ':[0-9]+$', '');
  elsif position(':' in authority) > 0 then
    return false;
  else
    host := authority;
  end if;

  if host ~ '^[0-9.]+$' then
    if host !~ '^[0-9]{1,3}(\.[0-9]{1,3}){3}$' then
      return false;
    end if;
    foreach ip_part in array string_to_array(host, '.') loop
      if ip_part::integer > 255 then
        return false;
      end if;
    end loop;
    return true;
  end if;

  return host ~ '^[A-Za-z0-9]([A-Za-z0-9-]*[A-Za-z0-9])?(\.[A-Za-z0-9]([A-Za-z0-9-]*[A-Za-z0-9])?)*$';
end;
$$;

create or replace function private.is_valid_public_article_body(body jsonb)
returns boolean
language plpgsql
immutable
set search_path = pg_catalog, private, pg_temp
as $$
declare
  trim_chars constant text := E' \t\n\r\f\013' || U&'\00A0\1680\2000\2001\2002\2003\2004\2005\2006\2007\2008\2009\200A\2028\2029\202F\205F\3000\FEFF';
  block jsonb;
  item jsonb;
  block_type text;
  text_value text;
begin
  if body is null or jsonb_typeof(body) is distinct from 'object' then
    return false;
  end if;
  if (select count(*) from jsonb_object_keys(body)) <> 2 then
    return false;
  end if;
  if not (body ? 'version') or not (body ? 'blocks') then
    return false;
  end if;
  if body->'version' <> '1'::jsonb or jsonb_typeof(body->'blocks') is distinct from 'array' then
    return false;
  end if;
  if jsonb_array_length(body->'blocks') < 1 or jsonb_array_length(body->'blocks') > 100 then
    return false;
  end if;

  for block in select value from jsonb_array_elements(body->'blocks') as blocks(value) loop
    if jsonb_typeof(block) is distinct from 'object'
      or jsonb_typeof(block->'type') is distinct from 'string' then
      return false;
    end if;
    block_type := block->>'type';

    if block_type in ('paragraph', 'heading') then
      if (select count(*) from jsonb_object_keys(block)) <> 2 or not (block ? 'text')
        or jsonb_typeof(block->'text') is distinct from 'string' then
        return false;
      end if;
      text_value := btrim(block->>'text', trim_chars);
      if char_length(text_value) < 1
        or char_length(text_value) > (case when block_type = 'heading' then 160 else 5000 end) then
        return false;
      end if;
    elsif block_type = 'list' then
      if (select count(*) from jsonb_object_keys(block)) <> 2 or not (block ? 'items')
        or jsonb_typeof(block->'items') is distinct from 'array' then
        return false;
      end if;
      if jsonb_array_length(block->'items') < 1 or jsonb_array_length(block->'items') > 50 then
        return false;
      end if;
      for item in select value from jsonb_array_elements(block->'items') as items(value) loop
        if jsonb_typeof(item) is distinct from 'string' then
          return false;
        end if;
        text_value := btrim(item #>> '{}', trim_chars);
        if char_length(text_value) < 1 or char_length(text_value) > 5000 then
          return false;
        end if;
      end loop;
    elsif block_type = 'link' then
      if (select count(*) from jsonb_object_keys(block)) <> 3
        or not (block ? 'label')
        or not (block ? 'href')
        or jsonb_typeof(block->'label') is distinct from 'string'
        or jsonb_typeof(block->'href') is distinct from 'string' then
        return false;
      end if;
      text_value := btrim(block->>'label', trim_chars);
      if char_length(text_value) < 1 or char_length(text_value) > 160
        or not private.is_valid_public_content_link(block->>'href') then
        return false;
      end if;
    else
      return false;
    end if;
  end loop;

  return true;
end;
$$;

revoke all on function private.is_valid_public_content_link(text) from public, anon;
revoke all on function private.is_valid_public_article_body(jsonb) from public, anon;
grant usage on schema private to authenticated, service_role;
grant execute on function private.is_valid_public_content_link(text) to authenticated, service_role;
grant execute on function private.is_valid_public_article_body(jsonb) to authenticated, service_role;

lock table public.articles in access exclusive mode;

do $$
declare
  invalid_count bigint;
begin
  select count(*) into invalid_count
  from public.articles
  where publication_status = 'published'
    and not private.is_valid_public_article_body(body);

  if invalid_count > 0 then
    raise exception 'T026 article body contract blocked migration: % published row(s) are invalid; no article data was changed.', invalid_count
      using errcode = '23514';
  end if;
end;
$$;

alter table public.articles
  add constraint articles_published_body_contract_check
  check (publication_status <> 'published' or private.is_valid_public_article_body(body));

commit;
