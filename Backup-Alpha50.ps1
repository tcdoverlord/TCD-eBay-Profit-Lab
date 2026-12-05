$ErrorActionPreference='Stop'
$container='tcd-ebay-profit-lab-postgres-1'
$dest=Join-Path 'D:\TCD-Data\ProfitLab\Backups\Snapshots' ('Alpha50-'+(Get-Date -Format 'yyyyMMdd-HHmmss-fff'))
New-Item -ItemType Directory -Path $dest -Force | Out-Null
foreach($db in @('profitlab_planning','profitlab_sales','profitlab_inventory','profitlab_core')){
  $remote='/tmp/'+$db+'-'+[guid]::NewGuid().ToString('N')+'.dump'
  try {
    docker exec $container pg_dump -U profitlab -Fc -f $remote $db
    if($LASTEXITCODE -ne 0){throw "Dump failed: $db"}
    docker exec $container pg_restore -l $remote | Out-Null
    if($LASTEXITCODE -ne 0){throw "Archive validation failed: $db"}
    docker cp "${container}:$remote" (Join-Path $dest "$db.dump")
    if($LASTEXITCODE -ne 0){throw "Copy failed: $db"}
  } finally {docker exec $container rm -f $remote | Out-Null}
}
Write-Host "Four database backups: $dest"
