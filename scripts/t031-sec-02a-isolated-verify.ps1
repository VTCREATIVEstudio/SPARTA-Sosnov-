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

$repoRoot = Split-Path -Parent $PSScriptRoot
$runId = Get-Date -Format 'yyyyMMddHHmmss'
$projectId = "t31s02a-$(Get-Date -Format 'mmssfff')"
$networkName = "$projectId-net"
$script:RunRoot = Join-Path $env:TEMP $projectId
$sandboxSupabase = Join-Path $script:RunRoot 'supabase'
$migrationDir = Join-Path $sandboxSupabase 'migrations'
$testDir = Join-Path $sandboxSupabase 'tests\database'
$candidateMigration = Get-ChildItem (Join-Path $repoRoot 'supabase\migrations') -Filter '*t031_sec_02a_least_privilege_defaults.sql' | Select-Object -First 1
$seedMigrationName = '20260831164000_seed_confirmed_club_data.sql'
$syntheticSeed = @'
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
$ports = @(57420, 57421, 57422, 57423, 57424, 57427)
$started = $false
$networkCreated = $false

if (-not $candidateMigration) {
  throw 'T031-SEC-02A candidate migration was not found.'
}

foreach ($port in $ports) {
  $listener = Get-NetTCPConnection -State Listen -LocalPort $port -ErrorAction SilentlyContinue
  if ($listener) {
    throw "Required isolated test port $port is already in use; no container was started."
  }
}

New-Item -ItemType Directory -Path $migrationDir -Force | Out-Null
New-Item -ItemType Directory -Path $testDir -Force | Out-Null
New-Item -ItemType Directory -Path (Join-Path $sandboxSupabase 'audit') -Force | Out-Null

$config = Get-Content (Join-Path $repoRoot 'supabase\config.toml') -Raw
$config = $config -replace 'project_id = "sparta-sosnova"', "project_id = `"$projectId`""
$config = $config -replace '(?m)^port = 54321\r?$', 'port = 57421'
$config = $config -replace '(?m)^port = 54322\r?$', 'port = 57422'
$config = $config -replace '(?m)^shadow_port = 54320\r?$', 'shadow_port = 57420'
$config = $config -replace '(?m)^port = 54323\r?$', 'port = 57423'
$config = $config -replace '(?m)(\[db\.seed\]\r?\n)enabled = true', '$1enabled = false'
[System.IO.File]::WriteAllText((Join-Path $sandboxSupabase 'config.toml'), $config, [System.Text.UTF8Encoding]::new($false))

Get-ChildItem (Join-Path $repoRoot 'supabase\migrations') -Filter '*.sql' | ForEach-Object {
  $destination = Join-Path $migrationDir $_.Name
  if ($_.Name -eq $seedMigrationName) {
    [System.IO.File]::WriteAllText($destination, $syntheticSeed, [System.Text.UTF8Encoding]::new($false))
  } elseif ($_.FullName -ne $candidateMigration.FullName) {
    Copy-Item -LiteralPath $_.FullName -Destination $destination
  }
}

foreach ($testName in @(
  '000_schema.test.sql',
  '010_permissions.test.sql',
  '080_t031_sec_02a_least_privilege_defaults.test.sql'
)) {
  Copy-Item -LiteralPath (Join-Path $repoRoot "supabase\tests\database\$testName") -Destination $testDir
}
Copy-Item -LiteralPath (Join-Path $repoRoot 'supabase\audit\t031_sec_02a_privilege_matrix.sql') -Destination (Join-Path $sandboxSupabase 'audit')

$logPath = Join-Path $script:RunRoot 'supabase-start.log'
$matrixPath = Join-Path $sandboxSupabase 'audit\t031_sec_02a_privilege_matrix.sql'
$baselinePath = Join-Path $script:RunRoot 'baseline-matrix.csv'
$candidatePath = Join-Path $script:RunRoot 'candidate-matrix.csv'

try {
  $existingNetwork = & docker network ls -q --filter "name=^$networkName$"
  if ($existingNetwork) {
    throw "Isolated Docker network name $networkName already exists; no resources were started."
  }
  & docker network create $networkName *> (Join-Path $script:RunRoot 'docker-network.log')
  if ($LASTEXITCODE -ne 0) { throw "Could not create the isolated internal Docker network. See $script:RunRoot\docker-network.log." }
  $networkCreated = $true

  $exclude = 'gotrue,realtime,storage-api,imgproxy,kong,mailpit,postgrest,postgres-meta,studio,edge-runtime,logflare,vector,supavisor'
  $started = $true
  & supabase start --workdir $script:RunRoot --network-id $networkName --exclude $exclude *> $logPath
  if ($LASTEXITCODE -ne 0) {
    throw "Isolated Supabase start failed. Sanitized startup log: $logPath"
  }
  # Baseline contains only schema migrations and a synthetic category row.
  Invoke-Supabase @('db', 'reset', '--local', '--no-seed', '--workdir', $script:RunRoot)
  & supabase db query --local --workdir $script:RunRoot --file $matrixPath -o csv | Out-File -LiteralPath $baselinePath -Encoding utf8
  if ($LASTEXITCODE -ne 0) { throw "Baseline ACL snapshot failed. See $script:RunRoot." }

  Copy-Item -LiteralPath $candidateMigration.FullName -Destination $migrationDir
  Invoke-Supabase @('db', 'reset', '--local', '--no-seed', '--workdir', $script:RunRoot)
  & supabase db query --local --workdir $script:RunRoot --file $matrixPath -o csv | Out-File -LiteralPath $candidatePath -Encoding utf8
  if ($LASTEXITCODE -ne 0) { throw "Candidate ACL snapshot failed. See $script:RunRoot." }

  $beforeRows = Import-Csv -LiteralPath $baselinePath
  $afterRows = Import-Csv -LiteralPath $candidatePath
  $beforeTables = @($beforeRows | Where-Object object_type -eq 'table')
  if (($beforeTables | Select-Object -ExpandProperty object_name -Unique).Count -ne 31 -or $beforeTables.Count -ne 93) {
    throw "Baseline ACL snapshot did not contain the expected 31 tables x 3 API roles. See $baselinePath."
  }
  foreach ($beforeRow in $beforeRows) {
    $afterRow = $afterRows | Where-Object {
      $_.object_type -eq $beforeRow.object_type -and
      $_.object_name -eq $beforeRow.object_name -and
      $_.role_name -eq $beforeRow.role_name
    } | Select-Object -First 1
    if (-not $afterRow) {
      throw "Candidate ACL snapshot omitted $($beforeRow.object_type) $($beforeRow.object_name) / $($beforeRow.role_name)."
    }
    $beforePrivileges = @($beforeRow.effective_privileges -split ',' | Where-Object { $_ -and $_ -ne 'NULL' } | Sort-Object)
    $expectedPrivileges = @($beforePrivileges)
    if ($beforeRow.object_type -eq 'table' -and $beforeRow.role_name -eq 'authenticated') {
      $expectedPrivileges = @($beforePrivileges | Where-Object { $_ -notin @('TRUNCATE', 'REFERENCES', 'TRIGGER') })
    }
    $actualPrivileges = @($afterRow.effective_privileges -split ',' | Where-Object { $_ -and $_ -ne 'NULL' } | Sort-Object)
    if (($expectedPrivileges -join ',') -cne ($actualPrivileges -join ',')) {
      throw "Unexpected ACL change on $($beforeRow.object_type) $($beforeRow.object_name) / $($beforeRow.role_name). Compare $baselinePath and $candidatePath."
    }
  }

  Invoke-Supabase @('test', 'db', '--local', '--workdir', $script:RunRoot)
  Write-Output 'PASS: baseline/candidate matrix; only authenticated TRUNCATE, REFERENCES and TRIGGER were removed on existing tables.'
  Write-Output 'PASS: synthetic schema, capability, ACL and default-privilege pgTAP suite.'
  Write-Output "Artifacts: $script:RunRoot"
} finally {
  if ($started) {
    & supabase stop --project-id $projectId --workdir $script:RunRoot --no-backup *> (Join-Path $script:RunRoot 'supabase-stop.log')
    if ($LASTEXITCODE -ne 0) {
      Write-Warning "Could not stop only the T031-SEC-02A project. Inspect $script:RunRoot\supabase-stop.log."
    }
    $remainingContainers = & docker ps -a -q --filter "label=com.supabase.cli.project=$projectId"
    $remainingVolumes = & docker volume ls -q --filter "name=supabase_db_$projectId"
    if ($remainingContainers -or $remainingVolumes) {
      Write-Warning "T031-SEC-02A resources remain after stop. Inspect Docker resources with project ID $projectId."
    }
  }
  if ($networkCreated) {
    $remainingContainers = & docker ps -a -q --filter "label=com.supabase.cli.project=$projectId"
    if (-not $remainingContainers) {
      & docker network rm $networkName *> (Join-Path $script:RunRoot 'docker-network-stop.log')
      if ($LASTEXITCODE -ne 0) {
        Write-Warning "Could not remove only the T031-SEC-02A internal network $networkName."
      }
    }
  }
}
