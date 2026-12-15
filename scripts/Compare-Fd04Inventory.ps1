[CmdletBinding()]
param([Parameter(Mandatory)][string]$Source, [Parameter(Mandatory)][string]$Target)
$ErrorActionPreference='Stop'
function Get-RecordKey($record) {
  $fields=switch($record.kind) {
    'default_acl' { @('owner','schema','type') }
    'membership' { @('role','member','grantor') }
    {$_ -in @('column','constraint','trigger','policy')} { @('schema','table','name') }
    'function' { @('schema','name','args') }
    'effective_function' { @('schema','name','args','role') }
    'effective_table' { @('schema','name','role') }
    'schema' { @('schema') }
    default { @('schema','name') }
  }
  $record.kind+'|'+(($fields|ForEach-Object {[string]$record[$_]}) -join '|')
}
function Get-Comparable($record,[string]$field) {
  $value=$record[$field]
  if ($field -eq 'acl' -and $value -is [string] -and $value.StartsWith('{')) {
    return (($value.Trim('{','}').Split(',')|Sort-Object) -join ',')
  }
  $value|ConvertTo-Json -Depth 8 -Compress
}
function Read-Inventory([string]$path) {
  $records=@{}
  foreach($line in Get-Content -LiteralPath $path) {
    $record=$line|ConvertFrom-Json -AsHashtable
    $key=Get-RecordKey $record
    if ($records.ContainsKey($key)) { throw 'DUPLICATE_INVENTORY_KEY' }
    $records[$key]=$record
  }
  $records
}
$src=Read-Inventory $Source
$dst=Read-Inventory $Target
$differences=@(foreach($key in $src.Keys) {
  $record=$src[$key]
  $scope=if($record.schema -in @('public','private','auth','storage')){$record.schema}else{'other'}
  if(-not $dst.ContainsKey($key)) {
    [pscustomobject]@{kind=$record.kind;scope=$scope;fields='source_only_identity'}
    continue
  }
  $other=$dst[$key]
  $fields=@(foreach($field in $record.Keys) {
    if((Get-Comparable $record $field) -cne (Get-Comparable $other $field)) { $field }
  })
  if($fields.Count) { [pscustomobject]@{kind=$record.kind;scope=$scope;fields=(($fields|Sort-Object) -join ',')} }
})
$differences+=@(foreach($key in $dst.Keys) {
  if(-not $src.ContainsKey($key)) {
    $record=$dst[$key]
    $scope=if($record.schema -in @('public','private','auth','storage')){$record.schema}else{'other'}
    [pscustomobject]@{kind=$record.kind;scope=$scope;fields='target_only_identity'}
  }
})
[pscustomobject]@{
  sourceRecords=$src.Count;targetRecords=$dst.Count;differenceCount=$differences.Count
  groups=@($differences|Group-Object kind,scope,fields|Select-Object Name,Count)
  sourceKinds=@($src.Values|Group-Object kind|Select-Object Name,Count)
} | ConvertTo-Json -Depth 6
