$ErrorActionPreference = 'Stop'
$Root = Split-Path -Parent $MyInvocation.MyCommand.Path
$Version = '1.0.0'
$Dist = Join-Path $Root 'dist'
$Zip = Join-Path $Dist "TCD-eBay-Pocket-Profit-$Version.zip"
$Files = @('index.html','styles.css','core.js','app.js','README.md','PROFILE-TEMPLATE.json','TERMS-AND-DISCLAIMER.md','LICENSE')
if (-not (Get-Command node -ErrorAction SilentlyContinue)) { throw 'Node.js is required to run calculation tests before packaging.' }
Push-Location $Root
try { node --test .\test\core.test.js; if ($LASTEXITCODE -ne 0) { throw 'Calculation tests failed. ZIP was not created.' } }
finally { Pop-Location }
New-Item -ItemType Directory -Force -Path $Dist | Out-Null
if (Test-Path $Zip) { Remove-Item -Force $Zip }
$Payload = foreach ($File in $Files) { $Path = Join-Path $Root $File; if (-not (Test-Path $Path -PathType Leaf)) { throw "Missing package file: $File" }; $Path }
Compress-Archive -Path $Payload -DestinationPath $Zip -CompressionLevel Optimal
$Hash = (Get-FileHash -LiteralPath $Zip -Algorithm SHA256).Hash
Set-Content -LiteralPath "$Zip.sha256" -Value "$Hash  $(Split-Path -Leaf $Zip)" -Encoding ASCII
Write-Host "Created: $Zip" -ForegroundColor Green
Write-Host "SHA-256: $Hash" -ForegroundColor Green
Write-Host 'Manually open and review the product before uploading to Payhip.' -ForegroundColor Yellow