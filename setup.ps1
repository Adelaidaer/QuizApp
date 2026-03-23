# =============================================================
# QuizApp — Автоматическая установка зависимостей
# Windows 10 Home (PowerShell от имени Администратора)
# =============================================================

$ErrorActionPreference = "Stop"

function Write-Step($msg) {
    Write-Host "`n==> $msg" -ForegroundColor Cyan
}
function Write-OK($msg) {
    Write-Host "    [OK] $msg" -ForegroundColor Green
}
function Write-Warn($msg) {
    Write-Host "    [!]  $msg" -ForegroundColor Yellow
}
function Write-Fail($msg) {
    Write-Host "    [X]  $msg" -ForegroundColor Red
}

Write-Host ""
Write-Host "  ╔══════════════════════════════════════╗" -ForegroundColor Magenta
Write-Host "  ║     QuizApp — Setup для Windows 10   ║" -ForegroundColor Magenta
Write-Host "  ╚══════════════════════════════════════╝" -ForegroundColor Magenta
Write-Host ""

# ── Проверка прав администратора ─────────────────────────────
if (-NOT ([Security.Principal.WindowsPrincipal][Security.Principal.WindowsIdentity]::GetCurrent()).IsInRole([Security.Principal.WindowsBuiltInRole]"Administrator")) {
    Write-Fail "Запустите PowerShell от имени Администратора!"
    Write-Host "  ПКМ на 'Windows PowerShell' -> 'Запуск от имени администратора'" -ForegroundColor Yellow
    pause
    exit 1
}
Write-OK "Права администратора подтверждены"

# ── Проверка версии Windows ───────────────────────────────────
Write-Step "Проверка версии Windows..."
$build = (Get-ItemProperty "HKLM:\SOFTWARE\Microsoft\Windows NT\CurrentVersion").CurrentBuild
if ([int]$build -lt 19041) {
    Write-Fail "Требуется Windows 10 сборка 19041+. У вас: $build"
    Write-Warn "Обновите Windows через Центр обновления"
    pause
    exit 1
}
Write-OK "Windows 10 сборка $build — подходит"

# ── Включение WSL ────────────────────────────────────────────
Write-Step "Включение WSL и Virtual Machine Platform..."
$wslFeature = (Get-WindowsOptionalFeature -Online -FeatureName Microsoft-Windows-Subsystem-Linux).State
$vmFeature  = (Get-WindowsOptionalFeature -Online -FeatureName VirtualMachinePlatform).State

if ($wslFeature -ne "Enabled") {
    Write-Warn "Включаю WSL..."
    dism.exe /online /enable-feature /featurename:Microsoft-Windows-Subsystem-Linux /all /norestart | Out-Null
    Write-OK "WSL включён (требуется перезагрузка)"
    $needReboot = $true
} else {
    Write-OK "WSL уже включён"
}

if ($vmFeature -ne "Enabled") {
    Write-Warn "Включаю Virtual Machine Platform..."
    dism.exe /online /enable-feature /featurename:VirtualMachinePlatform /all /norestart | Out-Null
    Write-OK "VirtualMachinePlatform включён (требуется перезагрузка)"
    $needReboot = $true
} else {
    Write-OK "VirtualMachinePlatform уже включён"
}

if ($needReboot) {
    Write-Host "`n  Требуется перезагрузка. После перезагрузки запустите скрипт снова." -ForegroundColor Yellow
    pause
    Restart-Computer -Force
    exit
}

# ── Обновление ядра WSL2 ──────────────────────────────────────
Write-Step "Обновление ядра WSL 2..."
wsl --update 2>&1 | Out-Null
wsl --set-default-version 2 2>&1 | Out-Null
Write-OK "WSL 2 установлен как версия по умолчанию"

# ── Установка Ubuntu ──────────────────────────────────────────
Write-Step "Проверка Ubuntu..."
$ubuntuInstalled = wsl --list --quiet 2>&1 | Where-Object { $_ -match "Ubuntu" }
if (-not $ubuntuInstalled) {
    Write-Warn "Устанавливаю Ubuntu (может занять несколько минут)..."
    wsl --install -d Ubuntu 2>&1 | Out-Null
    Write-OK "Ubuntu установлена"
} else {
    Write-OK "Ubuntu уже установлена"
}

# ── Node.js ───────────────────────────────────────────────────
Write-Step "Проверка Node.js..."
$nodeVersion = $null
try { $nodeVersion = node --version 2>&1 } catch {}

$needNode = $true
if ($nodeVersion -match "v(\d+)") {
    $major = [int]$Matches[1]
    if ($major -ge 20) {
        Write-OK "Node.js $nodeVersion уже установлен"
        $needNode = $false
    } else {
        Write-Warn "Node.js $nodeVersion слишком старый, устанавливаю новую версию..."
    }
}

if ($needNode) {
    Write-Warn "Устанавливаю Node.js LTS..."
    winget install --id OpenJS.NodeJS.LTS --accept-source-agreements --accept-package-agreements --silent 2>&1 | Out-Null

    # Обновляем PATH в текущей сессии
    $env:PATH = [System.Environment]::GetEnvironmentVariable("PATH", "Machine") + ";" + [System.Environment]::GetEnvironmentVariable("PATH", "User")

    $nodeVersion = node --version 2>&1
    Write-OK "Node.js $nodeVersion установлен"
}

# ── PostgreSQL 17 ─────────────────────────────────────────────
Write-Step "Проверка PostgreSQL..."
$pgPath = "C:\Program Files\PostgreSQL\17\bin"
$pgInstalled = Test-Path "$pgPath\psql.exe"

if (-not $pgInstalled) {
    Write-Warn "Устанавливаю PostgreSQL 17 (может занять несколько минут)..."
    winget install --id PostgreSQL.PostgreSQL.17 --accept-source-agreements --accept-package-agreements --silent 2>&1 | Out-Null
    Write-OK "PostgreSQL 17 установлен"
} else {
    Write-OK "PostgreSQL 17 уже установлен"
}

# Добавляем PostgreSQL в PATH текущей сессии
if ($env:PATH -notlike "*PostgreSQL*") {
    $env:PATH += ";$pgPath"
}

# Добавляем в системный PATH постоянно
$machinePath = [System.Environment]::GetEnvironmentVariable("PATH", "Machine")
if ($machinePath -notlike "*PostgreSQL\17\bin*") {
    [System.Environment]::SetEnvironmentVariable("PATH", "$machinePath;$pgPath", "Machine")
    Write-OK "PostgreSQL добавлен в системный PATH"
}

# ── Настройка pg_hba.conf (trust для localhost) ───────────────
Write-Step "Настройка аутентификации PostgreSQL..."
$hbaPath = "C:\Program Files\PostgreSQL\17\data\pg_hba.conf"

if (Test-Path $hbaPath) {
    $hba = Get-Content $hbaPath -Raw
    if ($hba -match "scram-sha-256") {
        $hbaNew = $hba `
            -replace "^(host\s+all\s+all\s+127\.0\.0\.1/32\s+)scram-sha-256", '${1}md5' `
            -replace "^(host\s+all\s+all\s+::1/128\s+)scram-sha-256", '${1}md5'
        Set-Content $hbaPath $hbaNew -Encoding UTF8
        Write-OK "pg_hba.conf обновлён (md5 auth)"
    } else {
        Write-OK "pg_hba.conf уже настроен"
    }

    # Перезапускаем службу PostgreSQL
    try {
        Restart-Service "postgresql-x64-17" -Force 2>&1 | Out-Null
        Start-Sleep -Seconds 3
        Write-OK "Служба PostgreSQL перезапущена"
    } catch {
        Write-Warn "Не удалось перезапустить службу автоматически. Перезапустите вручную."
    }
} else {
    Write-Warn "pg_hba.conf не найден — настройте PostgreSQL вручную"
}

# ── Создание БД и пользователя ────────────────────────────────
Write-Step "Настройка базы данных quizapp..."
$pgBin = "$pgPath\psql.exe"

try {
    # Задаём пароль для postgres
    $env:PGPASSWORD = ""
    & $pgBin -U postgres -h localhost -c "ALTER USER postgres WITH PASSWORD 'postgres';" 2>&1 | Out-Null

    # Создаём базу если нет
    $dbExists = & $pgBin -U postgres -h localhost -lqt 2>&1 | Select-String "quizapp"
    $env:PGPASSWORD = "postgres"
    if (-not $dbExists) {
        & $pgBin -U postgres -h localhost -c "CREATE DATABASE quizapp OWNER postgres;" 2>&1 | Out-Null
        Write-OK "База данных 'quizapp' создана"
    } else {
        Write-OK "База данных 'quizapp' уже существует"
    }
} catch {
    Write-Warn "Настройте БД вручную: psql -U postgres -> ALTER USER postgres WITH PASSWORD 'postgres'; CREATE DATABASE quizapp;"
}

# ── Итог ─────────────────────────────────────────────────────
Write-Host ""
Write-Host "  ╔══════════════════════════════════════════════╗" -ForegroundColor Green
Write-Host "  ║   Установка завершена! Что дальше:           ║" -ForegroundColor Green
Write-Host "  ║                                              ║" -ForegroundColor Green
Write-Host "  ║  1. Закройте PowerShell и откройте новый     ║" -ForegroundColor Green
Write-Host "  ║  2. Следуйте инструкции в START.md           ║" -ForegroundColor Green
Write-Host "  ╚══════════════════════════════════════════════╝" -ForegroundColor Green
Write-Host ""
pause
