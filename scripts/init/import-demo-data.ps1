# import-demo-data.ps1
# Imports demonstration data into SQL Server for development/demo purposes.
# Run AFTER create-admin.ps1 has been executed.

[Console]::OutputEncoding = [System.Text.Encoding]::UTF8
$OutputEncoding = [System.Text.Encoding]::UTF8
chcp 65001 | Out-Null

$ScriptDir = Split-Path -Parent $MyInvocation.MyCommand.Path
$ProjectRoot = Resolve-Path (Join-Path $ScriptDir "..\..") 

$EnvFile = Join-Path $ProjectRoot ".env"
if (-not (Test-Path $EnvFile)) {
    Write-Host "[ERROR] .env file not found." -ForegroundColor Red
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
$DbName = if ($Env["SQLSERVER_DB"])   { $Env["SQLSERVER_DB"] }   else { "course_ideology_platform" }
$DbUser = if ($Env["SQLSERVER_USERNAME"]) { $Env["SQLSERVER_USERNAME"] } else { "sa" }
$DbPass = if ($Env["SQLSERVER_PASSWORD"]) { $Env["SQLSERVER_PASSWORD"] } else { "" }

Write-Host "=== Importing demo data ===" -ForegroundColor Cyan
Write-Host "  Server  : $DbHost,$DbPort"
Write-Host "  Database: $DbName"
Write-Host ""

# Run each demo SQL file in sample_data/sql/
$SqlFiles = Get-ChildItem (Join-Path $ProjectRoot "sample_data\sql") -Filter "*.sql" | Sort-Object Name

if ($SqlFiles.Count -eq 0) {
    Write-Host "[WARN] No SQL files found in sample_data/sql/. Nothing to import." -ForegroundColor Yellow
    exit 0
}

foreach ($SqlFile in $SqlFiles) {
    Write-Host "  Running: $($SqlFile.Name) ..." -NoNewline
    try {
        $Result = sqlcmd -S "$DbHost,$DbPort" -U $DbUser -P $DbPass -f 65001 -i $SqlFile.FullName 2>&1
        if ($LASTEXITCODE -eq 0) {
            Write-Host " [OK]" -ForegroundColor Green
        } else {
            Write-Host " [WARN]" -ForegroundColor Yellow
            Write-Host $Result
        }
    } catch {
        Write-Host " [ERROR]" -ForegroundColor Red
        Write-Host "  $_" -ForegroundColor Red
    }
}

Write-Host ""
Write-Host "Demo data import complete." -ForegroundColor Green
Write-Host ""
Write-Host "Demo sample_data accounts (see sample_data/sql/01_demo_users.sql):" -ForegroundColor Cyan
Write-Host "  teacher_demo       / Teacher@123456"
Write-Host "  student_demo       / Student@123456"
Write-Host "  course_admin_demo  / Admin@123456"
Write-Host "  (Optional scripts/init/03_seed_demo_data.sql: teacher01 / student01 with same passwords)"
Write-Host "  Course   : SE101 - Software Engineering Introduction"
