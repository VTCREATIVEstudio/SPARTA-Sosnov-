# FD-04 / G-01 isolated restore. Operates only on the verified Restic-restored files.
[CmdletBinding()]
param()
$ErrorActionPreference='Stop'
$PSNativeCommandUseErrorActionPreference=$false
$run='P:\SPARTA-FD04\20261215T033533Z'
$end=[DateTimeOffset]::Parse('2026-12-15T14:35:33+01:00')
$target='sparta-fd04-db-20261215t033533z'
$image='sha256:1fe65f6411963e7aee04b9bbf4dbec784879cf179e447ca54b040454bb01e6a7'
$targetDir=Join-Path $run 'restore-target'
$stage='preflight'
$started=$false
function Check-Window {
  if ([DateTimeOffset]::Now -gt $end) { throw 'WINDOW_CLOSED' }
}
function Docker-Checked([string[]]$arguments) {
  $result=& docker @arguments 2>$null
  if ($LASTEXITCODE -ne 0) { throw 'DOCKER_COMMAND_FAILED' }
  $result
}
try {
  Check-Window
  $status=Get-Content -LiteralPath (Join-Path $run 'capture-status.json') -Raw | ConvertFrom-Json
  if ($env:FD04_SOURCE_PROJECT_REF -notmatch '^[a-z]{20}$' -or $status.status -ne 'RESTIC_RESTORE_VERIFIED' -or $status.source -ne $env:FD04_SOURCE_PROJECT_REF) { throw 'UNVERIFIED_RESTIC' }
  $root=[IO.Path]::GetFullPath([string]$status.restoredRoot)
  $allowed=[IO.Path]::GetFullPath((Join-Path $run 'from-restic'))+[IO.Path]::DirectorySeparatorChar
  if (-not ($root+[IO.Path]::DirectorySeparatorChar).StartsWith($allowed,[StringComparison]::OrdinalIgnoreCase)) { throw 'RESTORED_PATH_INVALID' }
  $manifest=Get-Content -LiteralPath (Join-Path $root 'manifest.json') -Raw | ConvertFrom-Json
  foreach ($file in $manifest.files) {
    if ([IO.Path]::GetFileName([string]$file.name) -ne $file.name) { throw 'MANIFEST_PATH_INVALID' }
    $path=Join-Path $root $file.name
    if ((Get-FileHash -LiteralPath $path -Algorithm SHA256).Hash.ToLowerInvariant() -ne $file.sha256) { throw 'RESTORED_HASH_MISMATCH' }
  }
  $acl=Get-Acl -LiteralPath 'P:\SPARTA-FD04'
  $allowedSids=@([Security.Principal.WindowsIdentity]::GetCurrent().User.Value,'S-1-5-18','S-1-5-32-544')
  if (-not $acl.AreAccessRulesProtected) { throw 'ACL_NOT_PROTECTED' }
  foreach($rule in $acl.Access) {
    if ($rule.AccessControlType -eq 'Allow' -and $rule.IdentityReference.Translate([Security.Principal.SecurityIdentifier]).Value -notin $allowedSids) { throw 'ACL_TOO_BROAD' }
  }
  if (Test-Path -LiteralPath $targetDir) { throw 'TARGET_ALREADY_EXISTS' }
  $null=& docker inspect $target 2>$null
  if ($LASTEXITCODE -eq 0) { throw 'CONTAINER_ALREADY_EXISTS' }
  $stage='target-initialization'
  New-Item -ItemType Directory -Path $targetDir | Out-Null
  $data=Join-Path $targetDir 'pgdata'
  $work=Join-Path $targetDir 'work'
  New-Item -ItemType Directory -Path $data,$work | Out-Null
  $env:FD04_SYNTHETIC_DB_PASSWORD=[Guid]::NewGuid().ToString('N')+[Guid]::NewGuid().ToString('N')
  $shell='set -eu; umask 077; printf "%s\n" "$FD04_SYNTHETIC_DB_PASSWORD" > /tmp/pgpass; chown postgres:postgres /tmp/pgpass /pgdata; chmod 700 /pgdata; su -s /bin/sh postgres -c "initdb -D /pgdata --username=supabase_admin --auth-local=trust --auth-host=scram-sha-256 --pwfile=/tmp/pgpass --no-instructions >/dev/null 2>&1"; exec su -s /bin/sh postgres -c "exec postgres -D /pgdata -c listen_addresses=127.0.0.1 -c unix_socket_directories=/tmp -c shared_preload_libraries=pg_stat_statements -c log_statement=none -c log_min_error_statement=panic -c log_error_verbosity=terse -c log_parameter_max_length_on_error=0"'
  $null=Docker-Checked @('run','-d','--name',$target,'--network','none','--read-only','--log-driver','none','--tmpfs','/tmp:rw,nosuid,nodev,size=256m','--env','FD04_SYNTHETIC_DB_PASSWORD','--mount',"type=bind,source=$data,target=/pgdata",'--mount',"type=bind,source=$work,target=/work",'--mount',"type=bind,source=$root,target=/backup,readonly",'--entrypoint','/bin/sh',$image,'-c',$shell)
  $started=$true
  $ready=$false
  for($n=0;$n -lt 90;$n++) {
    & docker exec $target pg_isready -h /tmp -U supabase_admin 2>$null | Out-Null
    if ($LASTEXITCODE -eq 0) { $ready=$true; break }
    Start-Sleep -Seconds 2
  }
  if (-not $ready) { throw 'TARGET_NOT_READY' }
  $inspection=(& docker inspect $target 2>$null | ConvertFrom-Json)[0]
  if ($inspection.HostConfig.NetworkMode -ne 'none' -or -not $inspection.HostConfig.ReadonlyRootfs -or $inspection.HostConfig.LogConfig.Type -ne 'none' -or $inspection.HostConfig.PortBindings.PSObject.Properties.Count -gt 0) { throw 'TARGET_ISOLATION_INVALID' }
  $stage='roles'
  Get-Content -LiteralPath (Join-Path $root 'roles.sql') | Where-Object { $_ -ne 'CREATE ROLE supabase_admin;' } |
    Set-Content -LiteralPath (Join-Path $work 'roles-restore.sql') -Encoding utf8NoBOM
  $null=Docker-Checked @('exec',$target,'psql','-h','/tmp','-U','supabase_admin','-d','postgres','-X','-q','-v','ON_ERROR_STOP=1','--single-transaction','-f','/work/roles-restore.sql')
  $stage='restore-toc'
  $toc=@(Docker-Checked @('exec',$target,'pg_restore','--list','/backup/database.dump'))
  $toc | Where-Object { $_ -notmatch '^\d+;\s+\d+\s+\d+\s+SCHEMA - public(?:\s|$)' } |
    Set-Content -LiteralPath (Join-Path $work 'toc.list') -Encoding utf8NoBOM
  $stage='database-restore'
  Check-Window
  # Event-trigger ownership requires a superuser in the local PostgreSQL image.
  # Restore the source attribute even if pg_restore fails.
  $sourcePostgres=@(Get-Content -LiteralPath (Join-Path $root 'inventory.jsonl') | ForEach-Object { $_ | ConvertFrom-Json } | Where-Object { $_.kind -eq 'role' -and $_.name -eq 'postgres' })
  if($sourcePostgres.Count -ne 1) { throw 'SOURCE_ROLE_UNKNOWN' }
  if(-not $sourcePostgres[0].super) { $null=Docker-Checked @('exec',$target,'psql','-h','/tmp','-U','supabase_admin','-d','postgres','-X','-q','-v','ON_ERROR_STOP=1','-c','ALTER ROLE postgres SUPERUSER') }
  try {
    $null=Docker-Checked @('exec',$target,'pg_restore','-h','/tmp','-U','supabase_admin','-d','postgres','--exit-on-error','--single-transaction','--use-list=/work/toc.list','/backup/database.dump')
  } finally {
    if(-not $sourcePostgres[0].super) { $null=Docker-Checked @('exec',$target,'psql','-h','/tmp','-U','supabase_admin','-d','postgres','-X','-q','-v','ON_ERROR_STOP=1','-c','ALTER ROLE postgres NOSUPERUSER') }
  }
  $stage='inventory'
  $sql=(Get-Content -LiteralPath (Join-Path $root 'inventory.sql') -Raw) -replace "SET TRANSACTION SNAPSHOT :'snapshot';",''
  $sql=$sql -replace "SET LOCAL timezone = 'UTC';", "SET LOCAL timezone = 'UTC';`nSET LOCAL search_path = public, extensions;"
  $sql | Set-Content -LiteralPath (Join-Path $work 'inventory-target.sql') -Encoding utf8NoBOM
  $lines=& docker exec $target psql -h /tmp -U supabase_admin -d postgres -X -qAt -v ON_ERROR_STOP=1 -f /work/inventory-target.sql 2>$null
  if ($LASTEXITCODE -ne 0) { throw 'TARGET_INVENTORY_FAILED' }
  $lines | Set-Content -LiteralPath (Join-Path $work 'target-inventory.jsonl') -Encoding utf8NoBOM
  $sourceLines=@(Get-Content -LiteralPath (Join-Path $root 'inventory.jsonl'))
  $targetLines=@($lines)
  $sourceSet=[Collections.Generic.HashSet[string]]::new([StringComparer]::Ordinal)
  $targetSet=[Collections.Generic.HashSet[string]]::new([StringComparer]::Ordinal)
  foreach ($line in $sourceLines) { $null=$sourceSet.Add($line) }
  foreach ($line in $targetLines) { $null=$targetSet.Add($line) }
  $missing=@($sourceSet | Where-Object { -not $targetSet.Contains($_) })
  $extra=@($targetSet | Where-Object { -not $sourceSet.Contains($_) })
  $missing | Set-Content -LiteralPath (Join-Path $work 'source-only.jsonl') -Encoding utf8NoBOM
  $extra | Set-Content -LiteralPath (Join-Path $work 'target-only.jsonl') -Encoding utf8NoBOM
  $byKind=@{}
  foreach ($line in $missing) {
    $kind=($line | ConvertFrom-Json).kind
    if (-not $byKind.ContainsKey($kind)) { $byKind[$kind]=0 }
    $byKind[$kind]++
  }
  [pscustomobject]@{
    status='RESTORE_COMPLETED_REVIEW_REQUIRED'; target=$target; sourceSnapshot=$status.snapshotD
    incidentUtc=$status.incidentUtc; databaseRestoredUtc=[DateTimeOffset]::UtcNow.ToString('o')
    sourceRecords=$sourceLines.Count; targetRecords=$targetLines.Count
    sourceOnly=$missing.Count; targetOnly=$extra.Count; sourceOnlyByKind=$byKind
    network='none'; logDriver='none'; image=$image
  } | ConvertTo-Json -Depth 6 | Set-Content -LiteralPath (Join-Path $run 'restore-status.json') -Encoding utf8NoBOM
  Write-Host 'Restore dokončen. Porovnání inventáře vyžaduje vyhodnocení; cílový kontejner zůstává izolovaný.'
} catch {
  [pscustomobject]@{status='BLOCKED';stage=$stage;utc=[DateTimeOffset]::UtcNow.ToString('o')} |
    ConvertTo-Json | Set-Content -LiteralPath (Join-Path $run 'restore-status.json') -Encoding utf8NoBOM
  if ($started) { $null=& docker stop --timeout 15 $target 2>$null }
  throw "FD04 restore stopped at stage $stage. No raw diagnostics were emitted."
} finally {
  [Environment]::SetEnvironmentVariable('FD04_SYNTHETIC_DB_PASSWORD',$null,'Process')
}
