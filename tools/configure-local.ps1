param()
$ErrorActionPreference = 'Stop'
$project = Split-Path -Parent $PSScriptRoot
$path = Join-Path $project '.env'
$values = [ordered]@{}
if (Test-Path -LiteralPath $path) {
    foreach ($line in Get-Content -LiteralPath $path) {
        if ($line -match '^([A-Z_]+)=(.*)$') { $values[$matches[1]] = $matches[2] }
    }
}
foreach ($key in @('DB_ADMIN_PASSWORD','DB_RUNTIME_PASSWORD','DB_MIGRATION_PASSWORD')) {
    if (!$values[$key]) { $values[$key] = [Convert]::ToHexString([Security.Cryptography.RandomNumberGenerator]::GetBytes(32)) }
}
if (!$values['JWT_SECRET']) { $values['JWT_SECRET'] = [Convert]::ToBase64String([Security.Cryptography.RandomNumberGenerator]::GetBytes(32)) }
$values['APP_PROFILE'] = 'local'
$values['DEMO_DATA'] = 'true'
$content = ($values.GetEnumerator() | ForEach-Object { "$($_.Key)=$($_.Value)" }) -join "`n"
[IO.File]::WriteAllText($path, $content + "`n", [Text.UTF8Encoding]::new($false))
Write-Host 'Local configuration saved to .env. Secrets were not printed.'
