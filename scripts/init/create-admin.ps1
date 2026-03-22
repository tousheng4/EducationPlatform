# create-admin.ps1
# Ensures default SYS_ADMIN (admin / Admin@123456) matches backend BCryptPasswordEncoder.
# Run AFTER init-sqlserver.sql (or anytime to repair password hash / missing role).
# Delegates to scripts/fix/repair-login-sqlserver.sql so hashes stay in one place.

[Console]::OutputEncoding = [System.Text.Encoding]::UTF8
$OutputEncoding = [System.Text.Encoding]::UTF8
chcp 65001 | Out-Null

$ScriptDir = Split-Path -Parent $MyInvocation.MyCommand.Path
$ProjectRoot = Resolve-Path (Join-Path $ScriptDir "..\..")

$EnvFile = Join-Path $ProjectRoot ".env"
if (-not (Test-Path $EnvFile)) {
    Write-Host "[ERROR] .env file not found. Copy .env.example to .env and fill in your values." -ForegroundColor Red
    exit 1
}

$Env = @{}
Get-Content $EnvFile | ForEach-Object {
    if ($_ -match "^\s*([^#][^=]*)\s*=\s*(.*)$") {
        $Env[$matches[1].Trim()] = $matches[2].Trim()
    }
}

$DbHost = if ($Env["SQLSERVER_HOST"]) { $Env["SQLSERVER_HOST"] } else { "localhost" }
$DbPort = if ($Env["SQLSERVER_PORT"]) { $Env["SQLSERVER_PORT"] } else { "1433" }
$DbUser = if ($Env["SQLSERVER_USERNAME"]) { $Env["SQLSERVER_USERNAME"] } else { "sa" }
$DbPass = if ($Env["SQLSERVER_PASSWORD"]) { $Env["SQLSERVER_PASSWORD"] } else { "" }

$RepairSql = Join-Path $ProjectRoot "scripts\fix\repair-login-sqlserver.sql"
if (-not (Test-Path $RepairSql)) {
    Write-Host "[ERROR] Missing $RepairSql" -ForegroundColor Red
    exit 1
}

Write-Host "=== Syncing default SYS_ADMIN (repair-login-sqlserver.sql) ===" -ForegroundColor Cyan
Write-Host "  Server: $DbHost,$DbPort"
Write-Host ""

try {
    $Result = sqlcmd -S "$DbHost,$DbPort" -U $DbUser -P $DbPass -f 65001 -i $RepairSql 2>&1
    Write-Host $Result
    if ($LASTEXITCODE -ne 0) {
        Write-Host "[ERROR] sqlcmd exit code $LASTEXITCODE" -ForegroundColor Red
        exit $LASTEXITCODE
    }
    Write-Host ""
    Write-Host "[OK] admin account aligned. Username: admin  Password: Admin@123456" -ForegroundColor Green
    Write-Host "     Change password after first login in production." -ForegroundColor Yellow
} catch {
    Write-Host "[ERROR] sqlcmd failed: $_" -ForegroundColor Red
    exit 1
}
