# FD-04 / G-01: isolated application/Auth smoke.
[CmdletBinding()]
param()
$ErrorActionPreference='Stop'
$PSNativeCommandUseErrorActionPreference=$false
$run='P:\SPARTA-FD04\20261215T033533Z'
$db='sparta-fd04-db-resume-20261215t033533z'
$rest='sparta-fd04-rest-v3-20261215t033533z'
$auth='sparta-fd04-auth-v3-20261215t033533z'
$work=Split-Path -Parent $PSScriptRoot
$modules=if($env:FD04_NODE_MODULES){$env:FD04_NODE_MODULES}else{Join-Path $work 'node_modules'}
$started=@()
$stage='preflight'
try {
  if(-not (Test-Path -LiteralPath (Join-Path $modules 'typescript'))) { throw 'NODE_MODULES_UNAVAILABLE' }
  $status=Get-Content -LiteralPath (Join-Path $run 'restore-status.json') -Raw | ConvertFrom-Json
  if ($status.status -ne 'RESTORE_COMPLETED_REVIEW_REQUIRED') { throw 'RESTORE_NOT_READY' }
  $inspection=(& docker inspect $db 2>$null | ConvertFrom-Json)[0]
  if ($LASTEXITCODE -ne 0 -or $inspection.HostConfig.NetworkMode -ne 'none' -or -not $inspection.HostConfig.ReadonlyRootfs -or $inspection.HostConfig.LogConfig.Type -ne 'none') { throw 'ISOLATION_INVALID' }
  foreach($name in @($rest,$auth)) {
    $null=& docker inspect $name 2>$null
    if ($LASTEXITCODE -eq 0) { throw 'SERVICE_ALREADY_EXISTS' }
  }
  $env:FD04_JWT_SECRET=[Guid]::NewGuid().ToString('N')+[Guid]::NewGuid().ToString('N')
  $pw=[Guid]::NewGuid().ToString('N')+[Guid]::NewGuid().ToString('N')
  $stage='synthetic-service-credentials'
  $sql="ALTER ROLE authenticator PASSWORD '$pw';" + [Environment]::NewLine + "ALTER ROLE supabase_auth_admin PASSWORD '$pw';"
  $null=$sql | & docker exec -i $db psql -h /tmp -U supabase_admin -d postgres -X -q -v ON_ERROR_STOP=1 2>$null
  if ($LASTEXITCODE -ne 0) { throw 'LOCAL_ROLE_SETUP_FAILED' }
  $env:PGRST_DB_URI="postgres://authenticator:$pw@127.0.0.1:5432/postgres"
  $env:PGRST_DB_SCHEMAS='public'
  $env:PGRST_DB_ANON_ROLE='anon'
  $env:PGRST_JWT_SECRET=$env:FD04_JWT_SECRET
  $env:PGRST_SERVER_HOST='127.0.0.1'
  $env:PGRST_SERVER_PORT='3000'
  $env:PGRST_DB_CHANNEL_ENABLED='false'
  $env:GOTRUE_DB_DRIVER='postgres'
  $env:GOTRUE_DB_DATABASE_URL="postgres://supabase_auth_admin:$pw@127.0.0.1:5432/postgres?sslmode=disable"
  $env:GOTRUE_API_HOST='127.0.0.1'
  $env:GOTRUE_API_PORT='9999'
  $env:GOTRUE_API_EXTERNAL_URL='http://127.0.0.1:8000'
  $env:API_EXTERNAL_URL='http://127.0.0.1:8000'
  $env:GOTRUE_SITE_URL='http://127.0.0.1:8000'
  $env:GOTRUE_JWT_SECRET=$env:FD04_JWT_SECRET
  $env:GOTRUE_JWT_AUD='authenticated'
  $env:GOTRUE_JWT_DEFAULT_GROUP_NAME='authenticated'
  $env:GOTRUE_JWT_ADMIN_ROLES='service_role'
  $env:GOTRUE_EXTERNAL_EMAIL_ENABLED='true'
  $env:GOTRUE_MAILER_AUTOCONFIRM='true'
  $env:GOTRUE_DISABLE_SIGNUP='true'
  $env:GOTRUE_TRACING_ENABLED='false'
  $stage='postgrest-start'
  $restEnv=@('PGRST_DB_URI','PGRST_DB_SCHEMAS','PGRST_DB_ANON_ROLE','PGRST_JWT_SECRET','PGRST_SERVER_HOST','PGRST_SERVER_PORT','PGRST_DB_CHANNEL_ENABLED')
  $args=@('run','-d','--name',$rest,'--network',"container:$db",'--read-only','--log-driver','none','--tmpfs','/tmp:rw,nosuid,nodev,size=64m')
  foreach($key in $restEnv){$args+=@('--env',$key)}
  $restImage=(& docker image inspect public.ecr.aws/supabase/postgrest:v16.6 --format '{{.Id}}' 2>$null)
  if ($LASTEXITCODE -ne 0 -or $restImage -notmatch '^sha256:[0-9a-f]{64}$') { throw 'POSTGREST_IMAGE_UNAVAILABLE' }
  $args+=@($restImage)
  $null=& docker @args 2>$null
  if ($LASTEXITCODE -ne 0) { throw 'POSTGREST_START_FAILED' }
  $started+= $rest
  $stage='auth-start'
  $authEnv=@('GOTRUE_DB_DRIVER','GOTRUE_DB_DATABASE_URL','GOTRUE_API_HOST','GOTRUE_API_PORT','GOTRUE_API_EXTERNAL_URL','API_EXTERNAL_URL','GOTRUE_SITE_URL','GOTRUE_JWT_SECRET','GOTRUE_JWT_AUD','GOTRUE_JWT_DEFAULT_GROUP_NAME','GOTRUE_JWT_ADMIN_ROLES','GOTRUE_EXTERNAL_EMAIL_ENABLED','GOTRUE_MAILER_AUTOCONFIRM','GOTRUE_DISABLE_SIGNUP','GOTRUE_TRACING_ENABLED')
  $args=@('run','-d','--name',$auth,'--network',"container:$db",'--read-only','--log-driver','none','--tmpfs','/tmp:rw,nosuid,nodev,size=64m')
  foreach($key in $authEnv){$args+=@('--env',$key)}
  $authImage=(& docker image inspect public.ecr.aws/supabase/gotrue:v2.199.0 --format '{{.Id}}' 2>$null)
  if ($LASTEXITCODE -ne 0 -or $authImage -notmatch '^sha256:[0-9a-f]{64}$') { throw 'AUTH_IMAGE_UNAVAILABLE' }
  $args+=@($authImage,'auth','serve')
  $null=& docker @args 2>$null
  if ($LASTEXITCODE -ne 0) { throw 'AUTH_START_FAILED' }
  $started+= $auth
  $stage='application-smoke'
  $nodeImage=(& docker image inspect node:24-bookworm --format '{{.Id}}' 2>$null)
  if ($LASTEXITCODE -ne 0 -or $nodeImage -notmatch '^sha256:[0-9a-f]{64}$') { throw 'NODE_IMAGE_UNAVAILABLE' }
  $out=& docker run --name sparta-fd04-smoke-v3-20261215t033533z --network "container:$db" --read-only --log-driver none --tmpfs /tmp:rw,nosuid,nodev,size=128m --mount "type=bind,source=$work,target=/app,readonly" --mount "type=bind,source=$modules,target=/modules,readonly" --env NODE_PATH=/modules --env FD04_APP_ROOT=/app --env FD04_JWT_SECRET $nodeImage node /app/scripts/fd04-smoke.cjs 2>$null
  $code=$LASTEXITCODE
  $result=$null
  try {$result=($out -join [Environment]::NewLine) | ConvertFrom-Json} catch {}
  if ($code -ne 0 -or -not $result) {
    $failure=if($result.failure -in @('SERVICE_NOT_READY','APPLICATION_READ_FAILED','SYNTHETIC_CREATE_FAILED','SYNTHETIC_LOGIN_FAILED','CONTRACT_OR_RUNTIME_FAILED','HARNESS_START_FAILED')){$result.failure}else{'UNCLASSIFIED'}
    [pscustomobject]@{status='BLOCKED';stage=$stage;failure=$failure;utc=[DateTimeOffset]::UtcNow.ToString('o')} | ConvertTo-Json | Set-Content -LiteralPath (Join-Path $run 'smoke-diagnostic.json') -Encoding utf8NoBOM
    throw 'SMOKE_FAILED'
  }
  [pscustomobject]@{status='PASS';applicationPublicRead=$result.applicationPublicRead;anonymousRestricted=$result.anonymousRestricted;syntheticLogin=$result.syntheticLogin;syntheticLogout=$result.syntheticLogout;authenticatedRpcDenied=$result.authenticatedRpcDenied;authenticatedOwnProfile=$result.authenticatedOwnProfile;completedUtc=[DateTimeOffset]::UtcNow.ToString('o')} |
    ConvertTo-Json | Set-Content -LiteralPath (Join-Path $run 'smoke-status.json') -Encoding utf8NoBOM
  Write-Host 'FD04 isolated application smoke PASS'
} catch {
  [pscustomobject]@{status='BLOCKED';stage=$stage;utc=[DateTimeOffset]::UtcNow.ToString('o')} |
    ConvertTo-Json | Set-Content -LiteralPath (Join-Path $run 'smoke-status.json') -Encoding utf8NoBOM
  Write-Host "FD04 smoke stopped at $stage. No raw diagnostics emitted."
} finally {
  foreach($name in @($started)+@($db)) { $null=& docker stop --timeout 15 $name 2>$null }
  foreach($key in @('FD04_JWT_SECRET','PGRST_DB_URI','PGRST_DB_SCHEMAS','PGRST_DB_ANON_ROLE','PGRST_JWT_SECRET','PGRST_SERVER_HOST','PGRST_SERVER_PORT','PGRST_DB_CHANNEL_ENABLED','GOTRUE_DB_DRIVER','GOTRUE_DB_DATABASE_URL','GOTRUE_API_HOST','GOTRUE_API_PORT','GOTRUE_API_EXTERNAL_URL','API_EXTERNAL_URL','GOTRUE_SITE_URL','GOTRUE_JWT_SECRET','GOTRUE_JWT_AUD','GOTRUE_JWT_DEFAULT_GROUP_NAME','GOTRUE_JWT_ADMIN_ROLES','GOTRUE_EXTERNAL_EMAIL_ENABLED','GOTRUE_MAILER_AUTOCONFIRM','GOTRUE_DISABLE_SIGNUP','GOTRUE_TRACING_ENABLED')) {
    [Environment]::SetEnvironmentVariable($key,$null,'Process')
  }
}
