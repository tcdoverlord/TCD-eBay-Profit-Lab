param([string]$Root='D:\TCD-Data\ProfitLab\Backups',[switch]$PreUpgrade)
$ErrorActionPreference='Stop'
Set-Location $PSScriptRoot
$cid = docker compose ps -q postgres
if ($LASTEXITCODE -ne 0 -or !$cid) { throw 'PostgreSQL container is not running' }
$kind=if($PreUpgrade){'PreUpgrade'}else{'Snapshots'}
$dir=Join-Path $Root $kind
New-Item -ItemType Directory -Force $dir | Out-Null
$name='profitlab-'+(Get-Date -Format 'yyyyMMdd-HHmmss')+'-'+[guid]::NewGuid().ToString('N').Substring(0,8)+'.dump'
$remote='/tmp/'+$name
$local=Join-Path $dir $name
try {
 docker exec $cid pg_dump -U profitlab -d profitlab -Fc -f $remote
 if($LASTEXITCODE -ne 0){throw 'pg_dump failed'}
 docker exec $cid pg_restore -l $remote | Out-Null
 if($LASTEXITCODE -ne 0){throw 'Archive verification failed'}
 docker cp "${cid}:$remote" "$local.partial"
 if($LASTEXITCODE -ne 0){throw 'Copy failed'}
 Move-Item "$local.partial" $local
 (Get-FileHash $local -Algorithm SHA256).Hash | Set-Content "$local.sha256"
 Write-Host "Backup saved: $local" -ForegroundColor Green
} finally { docker exec $cid rm -f $remote | Out-Null }
