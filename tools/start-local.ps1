param(
    [ValidateRange(1024,65535)][int]$Port = 8080,
    [ValidateRange(1024,65535)][int]$DbPort = 55433,
    [string]$Java,
    [string]$YandexMapsKey = $env:YANDEX_MAPS_KEY
)
$ErrorActionPreference = 'Stop'
$project = Split-Path -Parent $PSScriptRoot
$jar = Join-Path $project 'build/libs/paleoregistry-1.0.0.jar'
if (!(Test-Path -LiteralPath $jar -PathType Leaf)) {
    throw 'Сначала соберите интерфейс и JAR по инструкции в README.md.'
}

function Test-JavaVersion([string]$Executable) {
    $command = Get-Command $Executable -CommandType Application -ErrorAction SilentlyContinue |
        Select-Object -First 1
    if (!$command) { return $false }
    $version = & $command.Source --version 2>$null | Select-Object -First 1
    return ($version -match '^\S+ (\d+)(?:[.\s+-]|$)' -and [int]$Matches[1] -ge 21)
}

if (!$Java) {
    $candidates = @(
        if ($env:JAVA_HOME) { Join-Path $env:JAVA_HOME 'bin/java.exe' }
        'java'
        Get-ChildItem (Join-Path $env:ProgramFiles 'Eclipse Adoptium') -Directory -Filter 'jdk-*' -ErrorAction SilentlyContinue |
            ForEach-Object { Join-Path $_.FullName 'bin/java.exe' }
    )
    $Java = $candidates | Where-Object { Test-JavaVersion $_ } | Select-Object -First 1
} elseif (!(Test-JavaVersion $Java)) {
    throw "По указанному пути не найдена Java 21 или новее. Проверьте параметр -Java."
}
if (!$Java) {
    throw 'Для запуска нужна Java 21 или новее. Укажите JAVA_HOME или передайте путь к java.exe через -Java.'
}

if (!(Test-Path (Join-Path $project '.env')) -or !(Select-String -LiteralPath (Join-Path $project '.env') -Pattern '^JWT_SECRET=.+$' -Quiet)) {
    & (Join-Path $PSScriptRoot 'configure-local.ps1')
}

$local = Join-Path $project '.local'
$cluster = Join-Path $local 'demo-db'
$passwordFile = Join-Path $local 'demo-db.password'
$logFile = Join-Path $local 'demo-db.log'
New-Item -ItemType Directory -Force $local | Out-Null
if (!(Test-Path -LiteralPath $cluster -PathType Container)) {
    if (!(Test-Path -LiteralPath $passwordFile -PathType Leaf)) {
        [Convert]::ToHexString([Security.Cryptography.RandomNumberGenerator]::GetBytes(24)) |
            Set-Content -LiteralPath $passwordFile -Encoding utf8NoBOM
    }
    initdb -D $cluster -U paleo -A scram-sha-256 --pwfile=$passwordFile -E UTF8 --locale=C
    if ($LASTEXITCODE) { throw 'Не удалось подготовить PostgreSQL.' }
}
if (!(Test-Path -LiteralPath $passwordFile -PathType Leaf)) {
    throw "Отсутствует пароль для локальной тестовой базы $cluster."
}

pg_ctl -D $cluster -l $logFile -o "-p $DbPort -h 127.0.0.1" -w start
if ($LASTEXITCODE) { throw "Не удалось запустить PostgreSQL. Проверьте $logFile." }
try {
    foreach ($entry in @(@('DB_RUNTIME_PASSWORD','runtime-db.password'), @('DB_MIGRATION_PASSWORD','migration-db.password'))) {
        $secretPath = Join-Path $local $entry[1]
        if (!(Test-Path -LiteralPath $secretPath)) {
            [IO.File]::WriteAllText($secretPath, [Convert]::ToHexString([Security.Cryptography.RandomNumberGenerator]::GetBytes(32)))
        }
        [Environment]::SetEnvironmentVariable($entry[0], [IO.File]::ReadAllText($secretPath).Trim(), 'Process')
    }
    $env:PGHOST='127.0.0.1'; $env:PGPORT="$DbPort"; $env:PGDATABASE='postgres'; $env:PGUSER='paleo'
    $env:PGPASSWORD=(Get-Content -LiteralPath $passwordFile -Raw).Trim()
    psql -f (Join-Path $project 'deploy/postgres/roles.sql')
    if ($LASTEXITCODE) { throw 'Не удалось настроить отдельные роли PostgreSQL.' }
    Remove-Item Env:\PGPASSWORD
    $env:DB_URL = "jdbc:postgresql://127.0.0.1:$DbPort/postgres"
    $env:DB_USER = 'paleo_app'
    $env:DB_PASSWORD = $env:DB_RUNTIME_PASSWORD
    $env:DB_MIGRATION_USER = 'paleo_migrator'
    $env:SPRING_PROFILES_ACTIVE = 'local'
    $env:DEMO_DATA = 'true'
    $env:PORT = "$Port"
    $env:SERVER_ADDRESS = '127.0.0.1'
    if ([string]::IsNullOrWhiteSpace($YandexMapsKey)) {
        Remove-Item Env:\YANDEX_MAPS_KEY -ErrorAction SilentlyContinue
    } else {
        $env:YANDEX_MAPS_KEY = $YandexMapsKey
    }
    Write-Host "Палеореестр: http://localhost:$Port"
    $mapsConfig = (Join-Path $project '.env').Replace('\', '/')
    & $Java -jar $jar "--spring.config.import=optional:file:$mapsConfig[.properties]"
    if ($LASTEXITCODE) { throw 'Сервер приложения завершился с ошибкой.' }
} finally {
    pg_ctl -D $cluster -m fast -w stop
}
