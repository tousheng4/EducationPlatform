# start-frontend.ps1
# Starts the React/Vite frontend in development mode.

[Console]::OutputEncoding = [System.Text.Encoding]::UTF8
chcp 65001 | Out-Null

$ScriptDir = Split-Path -Parent $MyInvocation.MyCommand.Path
$ProjectRoot = Resolve-Path (Join-Path $ScriptDir "..\..") 
$FrontendDir = Join-Path $ProjectRoot "frontend"

Write-Host "=== Starting Frontend (Vite dev server) ===" -ForegroundColor Cyan
Write-Host "  Directory: $FrontendDir"
Write-Host "  Port: 5173"
Write-Host ""

if (-not (Test-Path $FrontendDir)) {
    Write-Host "[ERROR] frontend directory not found at: $FrontendDir" -ForegroundColor Red
    exit 1
}

Set-Location $FrontendDir

# Check node_modules
if (-not (Test-Path "node_modules")) {
    Write-Host "node_modules not found. Running npm install first..." -ForegroundColor Yellow
    npm install
    Write-Host ""
}

Write-Host "Starting: npm run dev" -ForegroundColor Gray
Write-Host ""
npm run dev
