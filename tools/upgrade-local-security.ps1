param()
$ErrorActionPreference = 'Stop'
$project = Split-Path -Parent $PSScriptRoot
Push-Location $project
try {
    & (Join-Path $PSScriptRoot 'configure-local.ps1')
    $settings = @{}
    Get-Content .env | ForEach-Object {
        if ($_ -match '^([A-Z_]+)=(.*)$') { $settings[$matches[1]] = $matches[2] }
    }
    $backupFolder = Join-Path $project '.local/backups'
    New-Item -ItemType Directory -Force -Path $backupFolder | Out-Null
    $backup = Join-Path $backupFolder ('before-security-' + (Get-Date -Format 'yyyyMMdd-HHmmss') + '.sql')
    docker compose exec -T db pg_dump -U paleo -d paleontology_db --no-owner --no-acl |
        Set-Content -LiteralPath $backup -Encoding utf8
    if ($LASTEXITCODE -ne 0) { throw 'Backup failed; the database was not changed.' }
    $env:SECURITY_ADMIN_SECRET = $settings['DB_ADMIN_PASSWORD']
    Get-Content (Join-Path $project 'deploy/postgres/rotate-admin.sql') -Raw |
        docker compose exec -T -e SECURITY_ADMIN_SECRET db psql -U paleo -d paleontology_db
    if ($LASTEXITCODE -ne 0) { throw 'Database administrator password rotation failed.' }
    Remove-Item Env:\SECURITY_ADMIN_SECRET
    docker compose up --build -d
    if ($LASTEXITCODE -ne 0) { throw 'The updated application could not start.' }
    Write-Host "Database backup: $backup"
} finally {
    Remove-Item Env:\SECURITY_ADMIN_SECRET -ErrorAction SilentlyContinue
    Pop-Location
}
