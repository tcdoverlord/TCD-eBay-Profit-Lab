$ErrorActionPreference = 'Stop'
Set-Location $PSScriptRoot
if (!(Test-Path .env)) {
    $bytes = New-Object byte[] 32
    $rng = [System.Security.Cryptography.RandomNumberGenerator]::Create()
    $rng.GetBytes($bytes)
    $rng.Dispose()
    $password = [BitConverter]::ToString($bytes).Replace('-', '').ToLowerInvariant()
    Set-Content -Path .env -Value "POSTGRES_PASSWORD=$password" -Encoding ASCII
}
docker compose up -d --wait
if ($LASTEXITCODE -ne 0) { throw 'Docker startup failed' }
npm install
if ($LASTEXITCODE -ne 0) { throw 'npm install failed' }
npm start
