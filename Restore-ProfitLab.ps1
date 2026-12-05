param([Parameter(Mandatory=$true)][string]$Dump)
$ErrorActionPreference='Stop'
Set-Location $PSScriptRoot
if(!(Test-Path $Dump)){throw 'Dump missing'}
if(!(Test-Path "$Dump.sha256")){throw 'Checksum missing'}
if((Get-FileHash $Dump -Algorithm SHA256).Hash -ne (Get-Content "$Dump.sha256" -Raw).Trim()){throw 'Checksum mismatch'}
$cid=docker compose ps -q postgres
if($LASTEXITCODE -ne 0 -or !$cid){throw 'Database unavailable'}
$db='profitlab_recovery_'+(Get-Date -Format 'yyyyMMddHHmmss')
$remote='/tmp/recovery-'+[guid]::NewGuid().ToString('N')+'.dump'
try {
 docker cp $Dump "${cid}:$remote"
 if($LASTEXITCODE -ne 0){throw 'Copy failed'}
 docker exec $cid createdb -U profitlab $db
 if($LASTEXITCODE -ne 0){throw 'Create recovery DB failed'}
 docker exec $cid pg_restore -U profitlab -d $db --exit-on-error --single-transaction $remote
 if($LASTEXITCODE -ne 0){throw 'Restore failed; live database unchanged'}
 docker exec $cid psql -U profitlab -d $db -v ON_ERROR_STOP=1 -c 'SELECT jsonb_array_length(payload->''rows'') AS listing_count FROM lab_state WHERE id=1;'
 if($LASTEXITCODE -ne 0){throw 'Recovery validation failed'}
 Write-Host "Restored into separate database $db. Live database unchanged." -ForegroundColor Green
} finally { docker exec $cid rm -f $remote | Out-Null }
