[CmdletBinding()]
param()

$ErrorActionPreference = 'Stop'

function Invoke-Supabase {
  param([string[]]$Arguments)
  & supabase @Arguments
  if ($LASTEXITCODE -ne 0) {
    throw "Supabase CLI failed with exit code $LASTEXITCODE. Sanitized logs are in $script:RunRoot."
  }
}

function Set-ScenarioMigrations {
  param(
    [ValidateSet('clean', 'clean-no-fixture', 'owner-mismatch', 'role-inheritance', 'grantor-chain', 'public-grant', 'default-public', 'default-role-inheritance')]
    [string]$Variant,
    [bool]$IncludeCandidate
  )

  Get-ChildItem -LiteralPath $script:MigrationDir -File | ForEach-Object {
    Remove-Item -LiteralPath $_.FullName
  }

  Get-ChildItem -LiteralPath (Join-Path $script:RepoRoot 'supabase\migrations') -Filter '*.sql' | ForEach-Object {
    if ($_.Name -eq $script:SeedMigrationName) {
      [System.IO.File]::WriteAllText(
        (Join-Path $script:MigrationDir $_.Name),
        $script:SyntheticSeed,
        [System.Text.UTF8Encoding]::new($false)
      )
    } elseif ($_.FullName -ne $script:CandidateMigration.FullName) {
      Copy-Item -LiteralPath $_.FullName -Destination $script:MigrationDir
    }
  }

  $fixture = if ($Variant -eq 'clean-no-fixture') { '' } else { Get-Content -LiteralPath $script:AdversarialFixturePath -Raw }
  switch ($Variant) {
    'owner-mismatch' {
      $fixture += "`nGRANT t031_sec02a_alt_owner TO postgres;`nALTER TABLE public.matches OWNER TO t031_sec02a_alt_owner;`nREVOKE t031_sec02a_alt_owner FROM postgres;`n"
    }
    'role-inheritance' {
      $fixture += @'

do $$ begin
  if not exists (select 1 from pg_roles where rolname = 't031_sec02a_privilege_parent') then
    create role t031_sec02a_privilege_parent nologin;
  end if;
end; $$;
grant t031_sec02a_privilege_parent to authenticated;
grant truncate on table public.matches to t031_sec02a_privilege_parent;
'@
    }
    'grantor-chain' {
      $fixture += @'

do $$ begin
  if not exists (select 1 from pg_roles where rolname = 't031_sec02a_grantor') then
    create role t031_sec02a_grantor nologin;
  end if;
end; $$;
grant truncate on table public.matches to t031_sec02a_grantor with grant option;
grant t031_sec02a_grantor to postgres;
set role t031_sec02a_grantor;
grant truncate on table public.matches to authenticated;
reset role;
revoke t031_sec02a_grantor from postgres;
'@
    }
    'public-grant' {
      $fixture += "`nGRANT TRUNCATE ON TABLE public.matches TO PUBLIC;`n"
    }
    'default-public' {
      $fixture += "`nALTER DEFAULT PRIVILEGES FOR ROLE postgres GRANT ALL ON TABLES TO PUBLIC;`nALTER DEFAULT PRIVILEGES FOR ROLE postgres GRANT ALL ON SEQUENCES TO PUBLIC;`nALTER DEFAULT PRIVILEGES FOR ROLE postgres IN SCHEMA public GRANT ALL ON TABLES TO PUBLIC;`nALTER DEFAULT PRIVILEGES FOR ROLE postgres IN SCHEMA public GRANT ALL ON SEQUENCES TO PUBLIC;`nALTER DEFAULT PRIVILEGES FOR ROLE postgres IN SCHEMA private GRANT ALL ON TABLES TO PUBLIC;`nALTER DEFAULT PRIVILEGES FOR ROLE postgres IN SCHEMA private GRANT ALL ON SEQUENCES TO PUBLIC;`n"
    }
    'default-role-inheritance' {
      $fixture += "`nCREATE ROLE t031_sec02a_default_parent NOLOGIN;`nGRANT t031_sec02a_default_parent TO anon, authenticated;`nALTER DEFAULT PRIVILEGES FOR ROLE postgres GRANT ALL ON TABLES TO t031_sec02a_default_parent;`nALTER DEFAULT PRIVILEGES FOR ROLE postgres GRANT ALL ON SEQUENCES TO t031_sec02a_default_parent;`nALTER DEFAULT PRIVILEGES FOR ROLE postgres IN SCHEMA public GRANT ALL ON TABLES TO t031_sec02a_default_parent;`nALTER DEFAULT PRIVILEGES FOR ROLE postgres IN SCHEMA public GRANT ALL ON SEQUENCES TO t031_sec02a_default_parent;`nALTER DEFAULT PRIVILEGES FOR ROLE postgres IN SCHEMA private GRANT ALL ON TABLES TO t031_sec02a_default_parent;`nALTER DEFAULT PRIVILEGES FOR ROLE postgres IN SCHEMA private GRANT ALL ON SEQUENCES TO t031_sec02a_default_parent;`n"
    }
  }

  if ($fixture) {
    [System.IO.File]::WriteAllText(
      (Join-Path $script:MigrationDir $script:AdversarialMigrationName),
      $fixture,
      [System.Text.UTF8Encoding]::new($false)
    )
  }

  if ($IncludeCandidate) {
    Copy-Item -LiteralPath $script:CandidateMigration.FullName -Destination $script:MigrationDir
  }
}

function Invoke-ExpectedMigrationFailure {
  param([string]$Variant)

  Set-ScenarioMigrations -Variant $Variant -IncludeCandidate $true
  $log = Join-Path $script:RunRoot "expected-$Variant-failure.log"
  & supabase db reset --local --no-seed --workdir $script:RunRoot *> $log
  $exitCode = $LASTEXITCODE
  if ($exitCode -eq 0) {
    throw "Expected T031-SEC-02A migration to fail closed for '$Variant', but db reset succeeded."
  }

  $failureText = Get-Content -LiteralPath $log -Raw
  if ($failureText -notmatch 'T031-SEC-02A') {
    throw "The '$Variant' reset failed before the expected T031-SEC-02A guard. See $log."
  }

  $statePath = Join-Path $script:RunRoot "failed-$Variant-state.csv"
  & supabase db query --local --workdir $script:RunRoot --file $script:FailureStatePath -o csv | Out-File -LiteralPath $statePath -Encoding utf8
  if ($LASTEXITCODE -ne 0) {
    throw "Could not inspect rolled-back '$Variant' scenario. See $log."
  }
  $stateRows = @(Import-Csv -LiteralPath $statePath)
  if ($stateRows.Count -ne 1 -or $stateRows[0].authenticated_truncate -ne 'true') {
    throw "The '$Variant' failed migration did not preserve the pre-migration ACL state. See $log."
  }
  if ($Variant -eq 'owner-mismatch' -and $stateRows[0].object_owner -ne 't031_sec02a_alt_owner') {
    throw "The owner-mismatch fixture did not retain its alternate owner after rollback. See $log."
  }
  if ($Variant -eq 'public-grant' -and $stateRows[0].anon_truncate -ne 'true') {
    throw "The PUBLIC-grant fixture did not retain its effective anon grant after rollback. See $log."
  }
  if ($Variant -eq 'default-public' -and $stateRows[0].public_table_default -ne 'true') {
    throw "The PUBLIC default-ACL fixture did not retain its grant after rollback. See $log."
  }
  if ($Variant -eq 'default-role-inheritance' -and $stateRows[0].inherited_default -ne 'true') {
    throw "The inherited-role default-ACL fixture did not retain its grant after rollback. See $log."
  }
  Write-Output "PASS: '$Variant' hostile owner/grantor/inheritance variant failed closed and rolled back."
}

$script:RepoRoot = Split-Path -Parent $PSScriptRoot
$script:ProjectId = "t31s02a-$(Get-Date -Format 'mmssfff')"
$script:NetworkName = "$($script:ProjectId)-net"
$script:RunRoot = Join-Path $env:TEMP $script:ProjectId
$script:SandboxSupabase = Join-Path $script:RunRoot 'supabase'
$script:MigrationDir = Join-Path $script:SandboxSupabase 'migrations'
$script:TestDir = Join-Path $script:SandboxSupabase 'tests\database'
$script:SeedMigrationName = '20260831164000_seed_confirmed_club_data.sql'
$script:AdversarialMigrationName = '20261110174336_t031_sec02a_adversarial_acl_seed.sql'
$script:CandidateMigration = Get-ChildItem -LiteralPath (Join-Path $script:RepoRoot 'supabase\migrations') -Filter '*t031_sec_02a_least_privilege_defaults.sql' | Select-Object -First 1
$script:AdversarialFixturePath = Join-Path $script:RepoRoot 'supabase\audit\t031_sec_02a_adversarial_default_acl_seed.sql'
$script:SyntheticSeed = @'
begin;
insert into public.seasons (id, name, slug, starts_on, ends_on, is_current, status)
values ('11111111-1111-4111-8111-111111111111', 'Synthetic Season', 'synthetic-season', '2026-07-01', '2027-06-30', true, 'active');
insert into public.teams (id, name, slug, category, status)
values ('22222222-2222-4222-8222-222222222222', 'Synthetic Team', 'synthetic-team', 'Men', 'active');
insert into public.team_seasons (id, team_id, season_id, is_active)
values ('33333333-3333-4333-8333-333333333333', '22222222-2222-4222-8222-222222222222', '11111111-1111-4111-8111-111111111111', true);
insert into public.competitions (id, name, slug, status)
values ('44444444-4444-4444-8444-444444444444', 'Synthetic Competition', 'synthetic-competition', 'active');
insert into public.competition_editions (id, competition_id, season_id, display_name, status)
values ('55555555-5555-4555-8555-555555555555', '44444444-4444-4444-8444-444444444444', '11111111-1111-4111-8111-111111111111', 'Synthetic Edition', 'active');
insert into public.opponents (id, name, normalized_name, status)
values ('cccccccc-cccc-4ccc-8ccc-ccccccccccc1', 'Synthetic Opponent', 'synthetic opponent', 'active');
insert into public.partner_tiers (id, name, slug, display_order, is_active)
values ('77777777-7777-4777-8777-777777777771', 'Synthetic Tier', 'synthetic-tier', 10, true);
insert into public.article_categories (id, name, slug, display_order, is_active)
values ('99999999-9999-4999-8999-999999999991', 'Synthetic category', 'synthetic-category', 10, true);
commit;
'@
$script:FailureStatePath = Join-Path $script:RunRoot 'failure-state.sql'
$failureStateSql = @'
select
  pg_get_userbyid(c.relowner) as object_owner,
  has_table_privilege('authenticated', c.oid, 'TRUNCATE') as authenticated_truncate,
  has_table_privilege('anon', c.oid, 'TRUNCATE') as anon_truncate,
  exists (
    select 1 from pg_default_acl d
    cross join lateral aclexplode(d.defaclacl) a
    where d.defaclrole = 'postgres'::regrole and d.defaclobjtype = 'r' and a.grantee = 0
  ) as public_table_default,
  exists (
    select 1 from pg_default_acl d
    cross join lateral aclexplode(d.defaclacl) a
    join pg_roles r on r.rolname = 't031_sec02a_default_parent' and a.grantee = r.oid
    where d.defaclrole = 'postgres'::regrole and d.defaclobjtype = 'r'
  ) as inherited_default
from pg_class c join pg_namespace n on n.oid = c.relnamespace
where n.nspname = 'public' and c.relname = 'matches';
'@
$ports = @(57420, 57421, 57422, 57423, 57424, 57427)
$started = $false
$networkCreated = $false

if (-not $script:CandidateMigration) { throw 'T031-SEC-02A candidate migration was not found.' }
if (-not (Test-Path -LiteralPath $script:AdversarialFixturePath -PathType Leaf)) { throw 'Adversarial ACL fixture was not found.' }
if (Test-Path -LiteralPath $script:RunRoot) { throw "Unique test work directory already exists: $script:RunRoot" }
foreach ($port in $ports) {
  $listener = Get-NetTCPConnection -State Listen -LocalPort $port -ErrorAction SilentlyContinue
  $publishedPorts = & docker ps --format '{{.Ports}}' | Where-Object { $_ -match ":$port->" }
  if ($listener -or $publishedPorts) { throw "Required isolated test port $port is already in use; no container was started." }
}

New-Item -ItemType Directory -Path $script:MigrationDir -Force | Out-Null
New-Item -ItemType Directory -Path $script:TestDir -Force | Out-Null
New-Item -ItemType Directory -Path (Join-Path $script:SandboxSupabase 'audit') -Force | Out-Null
[System.IO.File]::WriteAllText($script:FailureStatePath, $failureStateSql, [System.Text.UTF8Encoding]::new($false))

$config = Get-Content -LiteralPath (Join-Path $script:RepoRoot 'supabase\config.toml') -Raw
$config = $config -replace 'project_id = "sparta-sosnova"', "project_id = `"$($script:ProjectId)`""
$config = $config -replace '(?m)^port = 54321\r?$', 'port = 57421'
$config = $config -replace '(?m)^port = 54322\r?$', 'port = 57422'
$config = $config -replace '(?m)^shadow_port = 54320\r?$', 'shadow_port = 57420'
$config = $config -replace '(?m)^port = 54323\r?$', 'port = 57423'
$config = $config -replace '(?m)(\[db\.seed\]\r?\n)enabled = true', '$1enabled = false'
[System.IO.File]::WriteAllText((Join-Path $script:SandboxSupabase 'config.toml'), $config, [System.Text.UTF8Encoding]::new($false))

foreach ($testName in @('000_schema.test.sql', '010_permissions.test.sql', '080_t031_sec_02a_least_privilege_defaults.test.sql')) {
  Copy-Item -LiteralPath (Join-Path $script:RepoRoot "supabase\tests\database\$testName") -Destination $script:TestDir
}
$matrixPath = Join-Path $script:SandboxSupabase 'audit\t031_sec_02a_privilege_matrix.sql'
$scopePath = Join-Path $script:SandboxSupabase 'audit\t031_sec_02a_scope_snapshot.sql'
$catalogPath = Join-Path $script:SandboxSupabase 'audit\t031_sec_02b_catalog_preflight.sql'
Copy-Item -LiteralPath (Join-Path $script:RepoRoot 'supabase\audit\t031_sec_02a_privilege_matrix.sql') -Destination $matrixPath
Copy-Item -LiteralPath (Join-Path $script:RepoRoot 'supabase\audit\t031_sec_02a_scope_snapshot.sql') -Destination $scopePath
Copy-Item -LiteralPath (Join-Path $script:RepoRoot 'supabase\audit\t031_sec_02b_catalog_preflight.sql') -Destination $catalogPath

$startLog = Join-Path $script:RunRoot 'supabase-start.log'
try {
  $existingNetwork = & docker network ls -q --filter "name=^$($script:NetworkName)$"
  if ($existingNetwork) { throw "Isolated Docker network already exists: $($script:NetworkName)" }
  & docker network create $script:NetworkName *> (Join-Path $script:RunRoot 'docker-network.log')
  if ($LASTEXITCODE -ne 0) { throw "Could not create dedicated test network. See $script:RunRoot\docker-network.log." }
  $networkCreated = $true

  $exclude = 'gotrue,realtime,storage-api,imgproxy,kong,mailpit,postgrest,postgres-meta,studio,edge-runtime,logflare,vector,supavisor'
  $started = $true
  & supabase start --workdir $script:RunRoot --network-id $script:NetworkName --exclude $exclude *> $startLog
  if ($LASTEXITCODE -ne 0) { throw "Isolated Supabase start failed. See $startLog." }

  Set-ScenarioMigrations -Variant clean -IncludeCandidate $false
  Invoke-Supabase @('db', 'reset', '--local', '--no-seed', '--workdir', $script:RunRoot)
  $baselinePath = Join-Path $script:RunRoot 'baseline-matrix.csv'
  $baselineScopePath = Join-Path $script:RunRoot 'baseline-public-scope.csv'
  & supabase db query --local --workdir $script:RunRoot --file $matrixPath -o csv | Out-File -LiteralPath $baselinePath -Encoding utf8
  if ($LASTEXITCODE -ne 0) { throw "Baseline ACL snapshot failed. See $baselinePath." }
  & supabase db query --local --workdir $script:RunRoot --file $scopePath -o csv | Out-File -LiteralPath $baselineScopePath -Encoding utf8
  if ($LASTEXITCODE -ne 0) { throw "Baseline public-scope snapshot failed. See $baselineScopePath." }

  Set-ScenarioMigrations -Variant clean -IncludeCandidate $true
  Invoke-Supabase @('db', 'reset', '--local', '--no-seed', '--workdir', $script:RunRoot)
  $candidatePath = Join-Path $script:RunRoot 'candidate-matrix.csv'
  $candidateScopePath = Join-Path $script:RunRoot 'candidate-public-scope.csv'
  & supabase db query --local --workdir $script:RunRoot --file $matrixPath -o csv | Out-File -LiteralPath $candidatePath -Encoding utf8
  if ($LASTEXITCODE -ne 0) { throw "Candidate ACL snapshot failed. See $candidatePath." }
  & supabase db query --local --workdir $script:RunRoot --file $scopePath -o csv | Out-File -LiteralPath $candidateScopePath -Encoding utf8
  if ($LASTEXITCODE -ne 0) { throw "Candidate public-scope snapshot failed. See $candidateScopePath." }

  $beforeRows = Import-Csv -LiteralPath $baselinePath
  $afterRows = Import-Csv -LiteralPath $candidatePath
  $beforeTables = @($beforeRows | Where-Object object_type -eq 'table')
  if (($beforeTables | Select-Object -ExpandProperty object_name -Unique).Count -ne 31 -or $beforeTables.Count -ne 93) {
    throw "Baseline matrix did not contain exactly 31 tables x 3 roles. See $baselinePath."
  }
  foreach ($beforeRow in $beforeRows) {
    $afterRow = $afterRows | Where-Object {
      $_.object_type -eq $beforeRow.object_type -and $_.object_name -eq $beforeRow.object_name -and $_.role_name -eq $beforeRow.role_name
    } | Select-Object -First 1
    if (-not $afterRow) { throw "Candidate matrix omitted $($beforeRow.object_type) $($beforeRow.object_name) / $($beforeRow.role_name)." }
    $before = @($beforeRow.effective_privileges -split ',' | Where-Object { $_ -and $_ -ne 'NULL' } | Sort-Object)
    $expected = @($before)
    if ($beforeRow.object_type -eq 'table' -and $beforeRow.role_name -in @('anon', 'authenticated')) {
      $expected = @($before | Where-Object { $_ -notin @('TRUNCATE', 'REFERENCES', 'TRIGGER', 'MAINTAIN') })
    }
    $after = @($afterRow.effective_privileges -split ',' | Where-Object { $_ -and $_ -ne 'NULL' } | Sort-Object)
    if (($expected -join ',') -cne ($after -join ',')) {
      throw "Unexpected effective ACL change on $($beforeRow.object_type) $($beforeRow.object_name) / $($beforeRow.role_name). Compare matrix CSVs."
    }
  }

  $beforeScope = Import-Csv -LiteralPath $baselineScopePath
  $afterScope = Import-Csv -LiteralPath $candidateScopePath
  $appTableNames = @(
    'media_assets', 'seasons', 'teams', 'players', 'staff_members', 'competitions',
    'opponents', 'venues', 'article_categories', 'partner_tiers', 'team_seasons',
    'player_team_memberships', 'team_staff_memberships', 'competition_editions',
    'competition_team_entries', 'matches', 'standing_entries', 'club_pages', 'articles',
    'galleries', 'gallery_media', 'partners', 'events', 'site_settings', 'redirects',
    'profiles', 'roles', 'capabilities', 'role_capabilities', 'user_roles', 'audit_log'
  )
  $unaffectedRows = @($beforeScope | Where-Object { $_.object_name -notin $appTableNames })
  foreach ($row in $unaffectedRows) {
    $candidateCanary = $afterScope | Where-Object object_name -eq $row.object_name | Select-Object -First 1
    if (-not $candidateCanary -or ($row | ConvertTo-Json -Compress) -cne ($candidateCanary | ConvertTo-Json -Compress)) {
      throw "Out-of-scope public relation '$($row.object_name)' changed; the REVOKE scope is broader than the 31 application tables."
    }
  }
  if ($unaffectedRows.Count -eq 0) { throw 'All-public scope snapshot did not contain any out-of-scope relation.' }
  if (($beforeScope | Where-Object object_name -eq 't031_sec_02a_out_of_scope_probe').Count -ne 1) {
    throw 'Out-of-scope alternate-owner canary was absent from the all-public-objects snapshot.'
  }

  Invoke-Supabase @('test', 'db', '--local', '--workdir', $script:RunRoot)
  $catalogOutput = Join-Path $script:RunRoot 'catalog-preflight.csv'
  $catalogSql = Get-Content -LiteralPath $catalogPath -Raw
  $catalogSql = $catalogSql -replace '(?m)^[ \t]*--[^\r\n]*(?:\r?\n|$)', ''
  $catalogStatements = @($catalogSql -split ';' | Where-Object { $_.Trim() })
  for ($index = 0; $index -lt $catalogStatements.Count; $index++) {
    $statementPath = Join-Path $script:RunRoot "catalog-preflight-$($index + 1).sql"
    [System.IO.File]::WriteAllText($statementPath, "$($catalogStatements[$index]);`n", [System.Text.UTF8Encoding]::new($false))
    & supabase db query --local --workdir $script:RunRoot --file $statementPath -o csv | Out-File -LiteralPath $catalogOutput -Append -Encoding utf8
    if ($LASTEXITCODE -ne 0) { throw "Catalog preflight statement $($index + 1) failed against the synthetic database. See $catalogOutput and $statementPath." }
  }
  Write-Output "PASS: $($catalogStatements.Count) catalog preflight statements execute against the synthetic database."
  Write-Output 'PASS: full 31-table x 3-role matrix including MAINTAIN; only intended app ACLs changed.'
  Write-Output "PASS: all-public-relation pre/post snapshot confirms $($unaffectedRows.Count) out-of-scope relations and the alternate-owner canary were untouched."
  Write-Output 'PASS: synthetic global + schema default ACLs were removed for postgres-owned public/private objects.'

  foreach ($variant in @('owner-mismatch', 'role-inheritance', 'grantor-chain', 'public-grant', 'default-public', 'default-role-inheritance')) {
    Invoke-ExpectedMigrationFailure -Variant $variant
  }

  Write-Output 'PASS: wrong-owner, inherited-role, alternate-grantor, PUBLIC object/default grant and inherited-default variants all failed closed with transaction rollback.'

  Set-ScenarioMigrations -Variant 'clean-no-fixture' -IncludeCandidate $true
  Invoke-Supabase @('db', 'reset', '--local', '--no-seed', '--workdir', $script:RunRoot)
  Invoke-Supabase @('test', 'db', '--local', '--workdir', $script:RunRoot)
  Write-Output 'PASS: CI-like no-adversarial-fixture database reset and discovered pgTAP suite.'
  Write-Output "Artifacts: $script:RunRoot"
} finally {
  if ($started) {
    & supabase stop --project-id $script:ProjectId --workdir $script:RunRoot --no-backup *> (Join-Path $script:RunRoot 'supabase-stop.log')
    if ($LASTEXITCODE -ne 0) { Write-Warning "Could not stop only this synthetic project. See $script:RunRoot\supabase-stop.log." }
    $remainingContainers = & docker ps -a -q --filter "label=com.supabase.cli.project=$($script:ProjectId)"
    $remainingVolumes = & docker volume ls -q --filter "name=supabase_db_$($script:ProjectId)"
    if ($remainingContainers -or $remainingVolumes) { Write-Warning "Synthetic project resources remain: $($script:ProjectId)." }
  }
  if ($networkCreated) {
    $remainingContainers = & docker ps -a -q --filter "label=com.supabase.cli.project=$($script:ProjectId)"
    if (-not $remainingContainers) {
      & docker network rm $script:NetworkName *> (Join-Path $script:RunRoot 'docker-network-stop.log')
      if ($LASTEXITCODE -ne 0) { Write-Warning "Could not remove synthetic network $($script:NetworkName)." }
    }
  }
}
