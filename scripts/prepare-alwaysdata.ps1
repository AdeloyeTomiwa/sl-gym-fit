param(
    [string]$SiteUrl = 'https://slgymfit.alwaysdata.net'
)

$ErrorActionPreference = 'Stop'
$projectRoot = (Resolve-Path (Join-Path $PSScriptRoot '..')).Path
$frontendRoot = Join-Path $projectRoot 'frontend'
$stagingRoot = Join-Path $projectRoot '.deploy\alwaysdata\sl_gym'
$archivePath = Join-Path $projectRoot '.deploy\alwaysdata\sl-gym-alwaysdata.tar.gz'

$env:VITE_SITE_URL = $SiteUrl.TrimEnd('/')
Push-Location $frontendRoot
try {
    npm.cmd run build
    if ($LASTEXITCODE -ne 0) {
        throw "Frontend production build failed with exit code $LASTEXITCODE."
    }
}
finally {
    Pop-Location
}

if (Test-Path -LiteralPath $stagingRoot) {
    Remove-Item -LiteralPath $stagingRoot -Recurse -Force
}
New-Item -ItemType Directory -Path $stagingRoot | Out-Null

$backendTarget = Join-Path $stagingRoot 'backend'
$frontendTarget = Join-Path $stagingRoot 'frontend\dist'
New-Item -ItemType Directory -Path $backendTarget | Out-Null
New-Item -ItemType Directory -Path $frontendTarget | Out-Null

Copy-Item (Join-Path $projectRoot 'backend\app') $backendTarget -Recurse
Copy-Item (Join-Path $projectRoot 'backend\migrations') $backendTarget -Recurse
Copy-Item (Join-Path $projectRoot 'backend\alwaysdata_wsgi.py') $backendTarget
Copy-Item (Join-Path $projectRoot 'backend\manage.py') $backendTarget
Copy-Item (Join-Path $projectRoot 'backend\requirements.txt') $backendTarget
Copy-Item (Join-Path $projectRoot 'backend\requirements-production.txt') $backendTarget
Copy-Item (Join-Path $projectRoot 'backend\pyproject.toml') $backendTarget
Copy-Item (Join-Path $frontendRoot 'dist\*') $frontendTarget -Recurse

Get-ChildItem -LiteralPath $stagingRoot -Directory -Recurse -Force |
    Where-Object { $_.Name -eq '__pycache__' } |
    Remove-Item -Recurse -Force
Get-ChildItem -LiteralPath $stagingRoot -File -Recurse -Force |
    Where-Object { $_.Extension -in '.pyc', '.pyo' } |
    Remove-Item -Force

if (Test-Path -LiteralPath $archivePath) {
    Remove-Item -LiteralPath $archivePath -Force
}
tar.exe -czf $archivePath -C (Split-Path $stagingRoot -Parent) 'sl_gym'
if ($LASTEXITCODE -ne 0) {
    throw "Deployment archive creation failed with exit code $LASTEXITCODE."
}

Write-Output $archivePath
