begin;

create index if not exists standing_entries_team_season_fk_idx
  on public.standing_entries(team_season_id);

create index if not exists standing_entries_opponent_fk_idx
  on public.standing_entries(opponent_id);

-- Některé hostované projekty obsahují platformní helper v exposed public schematu.
-- Pokud existuje, nesmí být volatelný přes Data API veřejnými rolemi.
do $$
begin
  if to_regprocedure('public.rls_auto_enable()') is not null then
    execute 'revoke all privileges on function public.rls_auto_enable() from public, anon, authenticated';
  end if;
end;
$$;

commit;
