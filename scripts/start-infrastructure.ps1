param(
    [ValidateRange(1, 10)][int]$Attempts = 3,
    [switch]$UseEcrMirror
)
$ErrorActionPreference = 'Stop'
$workspace = Split-Path $PSScriptRoot -Parent
Push-Location $workspace
try {
    docker info --format '{{.ServerVersion}}'
    if ($LASTEXITCODE -ne 0) { throw 'Start Docker Desktop before running this script.' }
    $tags = @{ redis = '7.2'; mysql = '8.4' }
    foreach ($service in @('redis', 'mysql')) {
        for ($attempt = 1; $attempt -le $Attempts; $attempt++) {
            Write-Host "Pulling $service (attempt $attempt/$Attempts)"
            if ($UseEcrMirror) {
                $image = "${service}:$($tags[$service])"
                docker pull "public.ecr.aws/docker/library/$image"
            } else {
                docker compose --parallel 1 --progress plain pull $service
            }
            if ($LASTEXITCODE -eq 0) { break }
            if ($attempt -eq $Attempts) { throw "Image download failed for $service. Retry when registry connectivity recovers." }
            Start-Sleep -Seconds 5
        }
        if ($UseEcrMirror) {
            docker tag "public.ecr.aws/docker/library/$image" $image
            if ($LASTEXITCODE -ne 0) { throw "Could not tag verified mirror image $image." }
        }
    }
    docker compose up -d --pull never --wait --wait-timeout 180 mysql redis
    if ($LASTEXITCODE -ne 0) { throw 'Infrastructure startup failed. Inspect docker compose logs.' }
    docker compose ps
} finally {
    Pop-Location
}
