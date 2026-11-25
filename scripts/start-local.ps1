param(
    [ValidateRange(1024,65535)][int]$Port = 8080,
    [ValidateRange(1024,65535)][int]$DbPort = 55433,
    [string]$Java = 'java',
    [string]$YandexMapsKey = $env:YANDEX_MAPS_KEY
)
$ErrorActionPreference = 'Stop'
$project = Split-Path -Parent $PSScriptRoot
$jar = Join-Path $project 'build/libs/paleoregistry-1.0.0.jar'
if (!(Test-Path -LiteralPath $jar -PathType Leaf)) {
    throw 'Сначала соберите интерфейс и JAR по инструкции в README.md.'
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
    $env:DB_URL = "jdbc:postgresql://127.0.0.1:$DbPort/postgres"
    $env:DB_USER = 'paleo'
    $env:DB_PASSWORD = (Get-Content -LiteralPath $passwordFile -Raw).Trim()
    $env:DEMO_DATA = 'true'
    $env:PORT = "$Port"
    $env:SERVER_ADDRESS = '127.0.0.1'
    $env:YANDEX_MAPS_KEY = $YandexMapsKey
    Write-Host "Палеореестр: http://localhost:$Port"
    & $Java -jar $jar
    if ($LASTEXITCODE) { throw 'Сервер приложения завершился с ошибкой.' }
} finally {
    pg_ctl -D $cluster -m fast -w stop
}
