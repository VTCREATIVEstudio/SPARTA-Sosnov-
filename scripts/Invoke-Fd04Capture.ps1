# FD-04 / G-01 one-time owner-operated capture. No credentials are persisted.
[CmdletBinding()]
param()
$ErrorActionPreference = 'Stop'
$PSNativeCommandUseErrorActionPreference = $false
$run = 'P:\SPARTA-FD04\20261215T033533Z'
$start = [DateTimeOffset]::Parse('2026-12-15T04:35:33+01:00')
$end = [DateTimeOffset]::Parse('2026-12-15T14:35:33+01:00')
$work = Split-Path -Parent $PSScriptRoot
$restic = Join-Path $run 'tools\restic\restic_0.20.0_windows_amd64.exe'
$source = 'sparta-fd04-capture-20261215t033533z'
$sourceProject = $env:FD04_SOURCE_PROJECT_REF
$poolerHost = $env:FD04_SOURCE_POOLER_HOST
$preflight = 'sparta-fd04-isolation-preflight-20261215t033533z'
$capture = Join-Path $run 'capture'
$restored = Join-Path $run 'from-restic'
$destD = 'D:\SPARTA_BACKUPS\SPARTA_SOSNOVA\FD-04\20261215T033533Z'
$destE = 'E:\SPARTA_BACKUPS\SPARTA_SOSNOVA\FD-04\20261215T033533Z'
$image = 'sha256:1fe65f6411963e7aee04b9bbf4dbec784879cf179e447ca54b040454bb01e6a7'
$stage = 'preflight'
$sourceStarted = $false
$exporter = $null
$dbSecret = $null
$apiSecret = $null
$resticSecret = $null
function Save-Progress([string]$state,[string]$phase,[string]$category='') {
  [pscustomobject]@{status=$state;stage=$phase;category=$category;utc=[DateTimeOffset]::UtcNow.ToString('o')} |
    ConvertTo-Json | Set-Content -LiteralPath (Join-Path $run 'capture-progress.json') -Encoding utf8NoBOM
}function Assert-Window {
  $now = [DateTimeOffset]::Now
  if ($now -lt $start -or $now -gt $end) { throw 'WINDOW_CLOSED' }
}
function Reveal-Local([Security.SecureString]$value) {
  $ptr = [Runtime.InteropServices.Marshal]::SecureStringToBSTR($value)
  try { [Runtime.InteropServices.Marshal]::PtrToStringBSTR($ptr) }
  finally { [Runtime.InteropServices.Marshal]::ZeroFreeBSTR($ptr) }
}
function Invoke-DockerChecked([string[]]$arguments) {
  $result = & docker @arguments 2>$null
  if ($LASTEXITCODE -ne 0) { throw 'DOCKER_COMMAND_FAILED' }
  $result
}
function Invoke-ResticChecked([string[]]$arguments) {
  $result = & $restic --no-cache @arguments 2>$null
  if ($LASTEXITCODE -ne 0) { throw 'RESTIC_COMMAND_FAILED' }
  $result
}
function Get-StorageInventory([string]$key) {
  $headers = @{ apikey = $key }
  if ($key -match '^eyJ') { $headers.Authorization = 'Bearer ' + $key }
  $base = "https://${sourceProject}.supabase.co"
  $buckets = @()
  for ($offset=0; ; $offset+=1000) {
    $response = Invoke-RestMethod -Method Get -Uri "$base/storage/v1/bucket?limit=1000&offset=$offset" -Headers $headers
    $page = @(foreach ($item in $response) { if ($null -ne $item) { $item } })
    $buckets += $page
    if ($page.Count -lt 1000) { break }
    if ($offset -ge 100000) { throw 'BUCKET_PAGINATION_LIMIT' }
  }
  $entries = 0
  foreach ($bucket in $buckets) {
    $uri = "$base/storage/v1/object/list/" + [Uri]::EscapeDataString([string]$bucket.id)
    $response = Invoke-RestMethod -Method Post -Uri $uri -Headers $headers -ContentType 'application/json' -Body '{"prefix":"","limit":1000,"offset":0}'
    $page = @(foreach ($item in $response) { if ($null -ne $item) { $item } })
    $entries += $page.Count
  }
  [pscustomobject]@{ bucketCount=$buckets.Count; rootEntries=$entries; bucketIds=(($buckets.id | Sort-Object) -join '|') }
}
try {
  Assert-Window
  if($sourceProject -notmatch '^[a-z]{20}$' -or $poolerHost -notmatch '^[a-z0-9.-]+\.pooler\.supabase\.com$') { throw 'SOURCE_CONFIGURATION_REQUIRED' }
  if (-not (Test-Path -LiteralPath $restic)) { throw 'RESTIC_MISSING' }
  if ((Get-FileHash -LiteralPath $restic -Algorithm SHA256).Hash.Length -ne 64) { throw 'RESTIC_INVALID' }
  if ((Test-Path -LiteralPath $capture) -or (Test-Path -LiteralPath $restored) -or (Test-Path -LiteralPath $destD) -or (Test-Path -LiteralPath $destE)) { throw 'RUN_ALREADY_EXISTS' }
  $dev = Get-CimInstance Win32_SystemDriver -Filter "Name='veracrypt'" -ErrorAction Stop
  if ($dev.State -ne 'Running') { throw 'VERACRYPT_NOT_RUNNING' }
  $code = 'using System; using System.Runtime.InteropServices; using System.Text; public static class Fd04Dos { [DllImport("kernel32.dll",CharSet=CharSet.Unicode)] public static extern uint QueryDosDevice(string n,StringBuilder b,int s); }'
  Add-Type -TypeDefinition $code
  $buffer = New-Object Text.StringBuilder 4096
  if ([Fd04Dos]::QueryDosDevice('P:',$buffer,$buffer.Capacity) -eq 0 -or $buffer.ToString() -notmatch 'VeraCryptVolumeP') { throw 'P_NOT_VERACRYPT' }
  $acl = Get-Acl -LiteralPath 'P:\SPARTA-FD04'
  $allowed = @([Security.Principal.WindowsIdentity]::GetCurrent().User.Value,'S-1-5-18','S-1-5-32-544')
  if (-not $acl.AreAccessRulesProtected) { throw 'ACL_NOT_PROTECTED' }
  foreach ($rule in $acl.Access) {
    if ($rule.AccessControlType -eq 'Allow' -and $rule.IdentityReference.Translate([Security.Principal.SecurityIdentifier]).Value -notin $allowed) { throw 'ACL_TOO_BROAD' }
  }
  $inspection = (& docker inspect $preflight 2>$null | ConvertFrom-Json)[0]
  if ($LASTEXITCODE -ne 0 -or $inspection.HostConfig.NetworkMode -ne 'none' -or -not $inspection.HostConfig.ReadonlyRootfs -or $inspection.HostConfig.LogConfig.Type -ne 'none') { throw 'ISOLATION_PREFLIGHT_INVALID' }
  Save-Progress 'WAITING' 'storage-key-prompt'
  $apiSecret = Read-Host 'Existující produkční Supabase secret/service_role klíč pro read-only Storage inventář' -AsSecureString
  $apiPlain = Reveal-Local $apiSecret
  $stage = 'storage-read-preflight'
  Save-Progress 'RUNNING' $stage
  $storageBefore = Get-StorageInventory $apiPlain
  if ($storageBefore.rootEntries -ne 0) { throw 'NONEMPTY_STORAGE_REQUIRES_TARGETED_CAPTURE' }
  Save-Progress 'WAITING' 'database-password-prompt'
  $dbSecret = Read-Host 'Existující heslo produkční PostgreSQL databáze' -AsSecureString
  Save-Progress 'WAITING' 'restic-password-prompt'
  $resticSecret = Read-Host 'Nové heslo šifrovaných Restic repozitářů (uložte bezpečně mimo tento počítač)' -AsSecureString
  Save-Progress 'WAITING' 'restic-confirm-prompt'
  $confirm = Read-Host 'Zopakujte heslo Restic' -AsSecureString
  $resticPlain = Reveal-Local $resticSecret
  $confirmPlain = Reveal-Local $confirm
  if ($resticPlain.Length -lt 12 -or $resticPlain -cne $confirmPlain) { throw 'RESTIC_PASSPHRASE_INVALID' }
  $confirmPlain = $null
  Assert-Window
  $stage = 'source-start'
  New-Item -ItemType Directory -Path $capture | Out-Null
  Copy-Item -LiteralPath (Join-Path $PSScriptRoot 'fd04-inventory.sql') -Destination (Join-Path $capture 'inventory.sql')
  $null = Invoke-DockerChecked @('run','-d','--name',$source,'--read-only','--log-driver','none','--tmpfs','/tmp:rw,nosuid,nodev,size=128m','--mount',"type=bind,source=$capture,target=/capture",'--mount',"type=bind,source=$run\tools,target=/ca,readonly",$image,'sleep','infinity')
  $sourceStarted = $true
  $env:PGPASSWORD = Reveal-Local $dbSecret
  $env:PGOPTIONS = '-c default_transaction_read_only=on'
  $env:PGSSLMODE = 'verify-full'
  $env:PGSSLROOTCERT = '/ca/prod-ca-2021.crt'
  $env:PGAPPNAME = 'sparta-fd04-readonly'
  $connection = @('-h',$poolerHost,'-p','5432','-U',"postgres.$sourceProject",'-d','postgres','-w')
  $prefix = @('exec','-i','--env','PGPASSWORD','--env','PGOPTIONS','--env','PGSSLMODE','--env','PGSSLROOTCERT','--env','PGAPPNAME',$source)
  $stage = 'source-snapshot'
  $psi = New-Object Diagnostics.ProcessStartInfo
  $psi.FileName = (Get-Command docker -ErrorAction Stop).Source
  $psi.UseShellExecute = $false
  $psi.CreateNoWindow = $true
  $psi.RedirectStandardInput = $true
  $psi.RedirectStandardOutput = $true
  $psi.RedirectStandardError = $true
  foreach ($arg in ($prefix + @('psql','-X','-qAt','-v','ON_ERROR_STOP=1') + $connection)) { $psi.ArgumentList.Add($arg) }
  $exporter = [Diagnostics.Process]::Start($psi)
  $errorRead = $exporter.StandardError.ReadToEndAsync()
  $exporter.StandardInput.WriteLine('BEGIN ISOLATION LEVEL REPEATABLE READ READ ONLY;')
  $exporter.StandardInput.WriteLine('SELECT pg_export_snapshot();')
  $exporter.StandardInput.WriteLine("SELECT current_database() || '|' || current_user || '|' || current_setting('transaction_read_only') || '|' || clock_timestamp()::text;")
  $exporter.StandardInput.Flush()
  $line1 = $exporter.StandardOutput.ReadLineAsync()
  if (-not $line1.Wait(30000)) { throw 'SNAPSHOT_TIMEOUT' }
  $snapshot = $line1.Result
  if ($snapshot -notmatch '^[0-9A-Fa-f]+-[0-9A-Fa-f]+-[0-9]+$') { throw 'SNAPSHOT_UNAVAILABLE' }
  $line2 = $exporter.StandardOutput.ReadLineAsync()
  if (-not $line2.Wait(30000)) { throw 'SOURCE_ID_TIMEOUT' }
  $identity = $line2.Result
  if ($identity -notmatch '^postgres\|postgres\|on\|') { throw 'SOURCE_ID_OR_READONLY_INVALID' }
  $captureTime = [DateTimeOffset]::UtcNow.ToString('o')
  $stage = 'database-dump'
  Assert-Window
  $null = Invoke-DockerChecked ($prefix + @('pg_dump','--format=custom','--snapshot',$snapshot,'--file=/capture/database.dump') + $connection)
  $stage = 'inventory'
  $inventory = & docker @prefix psql -X -qAt -v ON_ERROR_STOP=1 -v "snapshot=$snapshot" @connection -f /capture/inventory.sql 2>$null
  if ($LASTEXITCODE -ne 0) { throw 'INVENTORY_FAILED' }
  $inventory | Set-Content -LiteralPath (Join-Path $capture 'inventory.jsonl') -Encoding utf8NoBOM
  $stage = 'role-inventory'
  $null = Invoke-DockerChecked ($prefix + @('pg_dumpall','--roles-only','--no-role-passwords','--file=/capture/roles.sql','-h',$poolerHost,'-p','5432','-U',"postgres.$sourceProject",'-w','-l','postgres'))
  $exporter.StandardInput.WriteLine('ROLLBACK;')
  $exporter.StandardInput.WriteLine('\q')
  $exporter.StandardInput.Close()
  if (-not $exporter.WaitForExit(30000)) { throw 'SNAPSHOT_CLOSE_TIMEOUT' }
  $exporter.Dispose()
  $exporter = $null
  foreach ($name in @('PGPASSWORD','PGOPTIONS','PGSSLMODE','PGSSLROOTCERT','PGAPPNAME')) { [Environment]::SetEnvironmentVariable($name,$null,'Process') }
  $stage = 'storage-consistency'
  $storageAfter = Get-StorageInventory $apiPlain
  if ($storageAfter.rootEntries -ne 0 -or $storageAfter.bucketIds -ne $storageBefore.bucketIds) { throw 'STORAGE_CHANGED' }
  $records = @(Get-Content -LiteralPath (Join-Path $capture 'inventory.jsonl') | ForEach-Object { $_ | ConvertFrom-Json })
  $obj = @($records | Where-Object { $_.kind -eq 'table' -and $_.schema -eq 'storage' -and $_.name -eq 'objects' })
  $buckets = @($records | Where-Object { $_.kind -eq 'table' -and $_.schema -eq 'storage' -and $_.name -eq 'buckets' })
  if ($obj.Count -ne 1 -or $obj[0].count -ne 0 -or $buckets.Count -ne 1 -or $buckets[0].count -ne $storageBefore.bucketCount) { throw 'STORAGE_SQL_API_MISMATCH' }
  $stage = 'manifest'
  $files = @(Get-ChildItem -LiteralPath $capture -File | Sort-Object Name | ForEach-Object {
    [pscustomobject]@{ name=$_.Name; size=$_.Length; sha256=(Get-FileHash -LiteralPath $_.FullName -Algorithm SHA256).Hash.ToLowerInvariant() }
  })
  $manifest = [pscustomobject]@{
    source=$sourceProject; projectSha='3c3b81159e68951ebf266ca726f308cec7ae0438'
    snapshot=$snapshot; captureUtc=$captureTime; captureCompletedUtc=[DateTimeOffset]::UtcNow.ToString('o')
    pgImage=$image; storageBuckets=$storageBefore.bucketCount; storageObjects=0; files=$files
  }
  $manifest | ConvertTo-Json -Depth 6 | Set-Content -LiteralPath (Join-Path $capture 'manifest.json') -Encoding utf8NoBOM
  $env:RESTIC_PASSWORD = $resticPlain
  $ids = @{}
  foreach ($destination in @($destD,$destE)) {
    Assert-Window
    $stage = 'encrypted-backup'
    New-Item -ItemType Directory -Path $destination | Out-Null
    $repo = Join-Path $destination 'repo'
    $null = Invoke-ResticChecked @('-r',$repo,'init')
    Push-Location -LiteralPath $capture
    try { $output = @(Invoke-ResticChecked @('-r',$repo,'backup','.','--json')) }
    finally { Pop-Location }
    $summary = @($output | ForEach-Object { $_ | ConvertFrom-Json } | Where-Object { $_.message_type -eq 'summary' })
    if ($summary.Count -ne 1 -or $summary[0].snapshot_id -notmatch '^[0-9a-f]{8,64}$') { throw 'SNAPSHOT_ID_MISSING' }
    $ids[$destination] = $summary[0].snapshot_id
    $null = Invoke-ResticChecked @('-r',$repo,'check','--read-data')
  }
  Assert-Window
  $stage = 'restic-restore'
  $incident = [DateTimeOffset]::UtcNow.ToString('o')
  $null = Invoke-ResticChecked @('-r',(Join-Path $destD 'repo'),'restore',$ids[$destD],'--target',$restored,'--verify')
  $manifests = @(Get-ChildItem -LiteralPath $restored -Recurse -File -Filter 'manifest.json')
  if ($manifests.Count -ne 1) { throw 'RESTORE_MANIFEST_NOT_UNIQUE' }
  $restoredRoot = $manifests[0].DirectoryName
  $restoredManifest = Get-Content -LiteralPath $manifests[0].FullName -Raw | ConvertFrom-Json
  foreach ($file in $restoredManifest.files) {
    $candidate = Join-Path $restoredRoot $file.name
    if (-not (Test-Path -LiteralPath $candidate) -or (Get-FileHash -LiteralPath $candidate -Algorithm SHA256).Hash.ToLowerInvariant() -ne $file.sha256) { throw 'RESTORE_HASH_MISMATCH' }
  }
  [pscustomobject]@{ status='RESTIC_RESTORE_VERIFIED'; source=$sourceProject; captureUtc=$captureTime; incidentUtc=$incident; restoredFilesUtc=[DateTimeOffset]::UtcNow.ToString('o'); snapshotD=$ids[$destD]; snapshotE=$ids[$destE]; restoredRoot=$restoredRoot } |
    ConvertTo-Json | Set-Content -LiteralPath (Join-Path $run 'capture-status.json') -Encoding utf8NoBOM
  Save-Progress 'PASS' 'restic-restore'
  Write-Host 'PASS: šifrované kopie a soubory obnovené z Restic snapshotu. Pokračujte v Codexu.'
} catch {
  $httpStatus=$null
  if ($null -ne $_.Exception.Response -and $null -ne $_.Exception.Response.StatusCode) {
    try { $httpStatus=[int]$_.Exception.Response.StatusCode } catch {}
  }
  $category=$_.Exception.GetType().Name; if($null -ne $httpStatus){$category="HTTP_$httpStatus"}
  Save-Progress 'STOP' $stage $category
  Write-Host "STOP: fáze $stage. Podklady zůstaly zachované. Neopakujte běh; oznamte pouze název fáze."
  exit 1
} finally {
  if ($null -ne $exporter) {
    try { $exporter.StandardInput.WriteLine('ROLLBACK;'); $exporter.StandardInput.Close(); $null=$exporter.WaitForExit(30000); $exporter.Dispose() } catch {}
  }
  if ($sourceStarted) { $null = & docker stop --timeout 15 $source 2>$null }
  foreach ($name in @('PGPASSWORD','PGOPTIONS','PGSSLMODE','PGSSLROOTCERT','PGAPPNAME','RESTIC_PASSWORD')) { [Environment]::SetEnvironmentVariable($name,$null,'Process') }
  $dbSecret=$null; $apiSecret=$null; $resticSecret=$null; $apiPlain=$null; $resticPlain=$null; $confirmPlain=$null
}
