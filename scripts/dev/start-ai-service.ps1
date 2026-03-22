# start-ai-service.ps1
# Starts the Python FastAPI AI service in development mode with auto-reload.

[Console]::OutputEncoding = [System.Text.Encoding]::UTF8
chcp 65001 | Out-Null

$ScriptDir = Split-Path -Parent $MyInvocation.MyCommand.Path
$ProjectRoot = Resolve-Path (Join-Path $ScriptDir "..\..") 
$AiServiceDir = Join-Path $ProjectRoot "ai-service"

Write-Host "=== Starting Python AI Service (dev mode) ===" -ForegroundColor Cyan
Write-Host "  Directory: $AiServiceDir"
Write-Host "  Port: 8000"
Write-Host ""

if (-not (Test-Path $AiServiceDir)) {
    Write-Host "[ERROR] ai-service directory not found at: $AiServiceDir" -ForegroundColor Red
    exit 1
}

Set-Location $AiServiceDir

# Set Python encoding
$env:PYTHONUTF8 = "1"
$env:PYTHONIOENCODING = "utf-8"

# Load .env
if (Test-Path ".env") {
    Get-Content ".env" | ForEach-Object {
        if ($_ -match "^\s*([^#=][^=]*)\s*=\s*(.+)$") {
            [System.Environment]::SetEnvironmentVariable($matches[1].Trim(), $matches[2].Trim(), "Process")
        }
    }
} elseif (Test-Path (Join-Path $ProjectRoot ".env")) {
    Get-Content (Join-Path $ProjectRoot ".env") | ForEach-Object {
        if ($_ -match "^\s*([^#=][^=]*)\s*=\s*(.+)$") {
            [System.Environment]::SetEnvironmentVariable($matches[1].Trim(), $matches[2].Trim(), "Process")
        }
    }
}

# Check for virtual environment
$VenvPython = ".venv\Scripts\python.exe"
if (Test-Path $VenvPython) {
    Write-Host "Using virtual environment: .venv" -ForegroundColor Gray
    $PythonExe = Resolve-Path $VenvPython
} else {
    Write-Host "[WARN] No .venv found. Using system Python." -ForegroundColor Yellow
    Write-Host "       Run: python -m venv .venv && .venv\Scripts\activate && pip install -r requirements.txt" -ForegroundColor Yellow
    Write-Host ""
    $PythonExe = "python"
}

Write-Host "Starting: uvicorn main:app --host 0.0.0.0 --port 8000 --reload" -ForegroundColor Gray
Write-Host ""
& $PythonExe -m uvicorn main:app --host 0.0.0.0 --port 8000 --reload
