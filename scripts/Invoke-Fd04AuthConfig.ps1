# Supplement the checkpoint with a secret-free, read-only Auth configuration inventory.
[CmdletBinding()]
param()
$ErrorActionPreference='Stop'
$run='P:\SPARTA-FD04\20261215T033533Z'
$end=[DateTimeOffset]::Parse('2026-12-15T14:35:33+01:00')
$token=$null; $plain=$null; $headers=$null; $config=$null
function Reveal-Local([Security.SecureString]$value) {
  $ptr=[Runtime.InteropServices.Marshal]::SecureStringToBSTR($value)
  try { [Runtime.InteropServices.Marshal]::PtrToStringBSTR($ptr) }
  finally { [Runtime.InteropServices.Marshal]::ZeroFreeBSTR($ptr) }
}
try {
  if([DateTimeOffset]::Now -gt $end) { throw 'WINDOW_CLOSED' }
  $sourceProject=$env:FD04_SOURCE_PROJECT_REF
  if($sourceProject -notmatch '^[a-z]{20}$') { throw 'SOURCE_CONFIGURATION_REQUIRED' }
  if(Test-Path -LiteralPath "$run\auth-config-inventory.json") { throw 'INVENTORY_ALREADY_EXISTS' }
  $token=Read-Host 'Existující Supabase Management token s přístupem auth_config_read pro produkční projekt (prázdné = přeskočit)' -AsSecureString
  if($token.Length -eq 0) { throw 'SKIPPED_BY_OPERATOR' }
  $plain=Reveal-Local $token
  $headers=@{Authorization='Bearer '+$plain}
  $config=Invoke-RestMethod -Method Get -Uri "https://api.supabase.com/v1/projects/$sourceProject/config/auth" -Headers $headers -MaximumRedirection 0
  $fields=@('disable_signup','external_email_enabled','external_phone_enabled','external_anonymous_users_enabled','mailer_autoconfirm','sms_autoconfirm','jwt_exp','refresh_token_rotation_enabled','security_refresh_token_reuse_interval','security_update_password_require_reauthentication','security_manual_linking_enabled')
  $safe=@{}
  foreach($field in $fields) {
    $property=$config.PSObject.Properties[$field]
    if($null -ne $property -and ($property.Value -is [bool] -or $property.Value -is [ValueType])) { $safe[$field]=$property.Value }
  }
  $providers=@{}
  foreach($property in $config.PSObject.Properties) {
    if($property.Name -match '^external_[a-z0-9_]+_enabled$' -and $property.Value -is [bool]) { $providers[$property.Name]=$property.Value }
  }
  $redirectCount=if($config.uri_allow_list -is [string]) {@($config.uri_allow_list.Split(',')|Where-Object {$_.Trim()}).Count} elseif($config.uri_allow_list -is [array]) {$config.uri_allow_list.Count} else {$null}
  $siteHttps=$null
  try { $siteHttps=([Uri]$config.site_url).Scheme -eq 'https' } catch {}
  [pscustomobject]@{status='PASS';capturedUtc=[DateTimeOffset]::UtcNow.ToString('o');settings=$safe;providerFlags=$providers;siteUrlHttps=$siteHttps;redirectCount=$redirectCount;limits='Allowlisted settings and provider flags only. URLs, credentials, signing keys and provider secrets excluded.'} |
    ConvertTo-Json -Depth 6 | Set-Content -LiteralPath "$run\auth-config-inventory.json" -Encoding utf8NoBOM
  Write-Host 'PASS: read-only inventář nastavení Auth byl uložen v šifrovaném prostoru. Vraťte se do Codexu.'
} catch {
  $code='UNAVAILABLE'
  if($_.Exception.Message -in @('WINDOW_CLOSED','SOURCE_CONFIGURATION_REQUIRED','INVENTORY_ALREADY_EXISTS','SKIPPED_BY_OPERATOR')) {$code=$_.Exception.Message}
  if($null -ne $_.Exception.Response -and $null -ne $_.Exception.Response.StatusCode) { $code='HTTP_'+[int]$_.Exception.Response.StatusCode }
  [pscustomobject]@{status='NOT_TESTED';category=$code;utc=[DateTimeOffset]::UtcNow.ToString('o')}|ConvertTo-Json|Set-Content -LiteralPath "$run\auth-config-status.json" -Encoding utf8NoBOM
  Write-Host "Auth config inventory unavailable: $code. No credentials were recorded."
} finally {
  $token=$null; $plain=$null; $headers=$null; $config=$null
}
