# check-env.ps1
# Validates required variables from .env (aligned with .env.example).
# Run from repo root: .\scripts\init\check-env.ps1
# UTF-8: save this script as UTF-8 (no BOM recommended).

param(
    [string]$EnvFile = ".env",
    [switch]$StrictLlm
)

[Console]::OutputEncoding = [System.Text.Encoding]::UTF8
$OutputEncoding = [System.Text.Encoding]::UTF8

Write-Host "=== EducationPlatform Environment Check ===" -ForegroundColor Cyan

# Names match repository .env.example (SQLSERVER_*, not legacy DB_*).
$required = @(
    "SQLSERVER_HOST",
    "SQLSERVER_DB",
    "SQLSERVER_USERNAME",
    "SQLSERVER_PASSWORD",
    "JWT_SECRET",
    "FILE_STORAGE_ROOT",
    "AI_SERVICE_BASE_URL",
    "AI_INTERNAL_KEY",
    "VITE_API_BASE_URL"
)

if (Test-Path $EnvFile) {
    Get-Content -LiteralPath $EnvFile -Encoding UTF8 | ForEach-Object {
        if ($_ -match '^\s*([^#][^=]*)\s*=\s*(.*)$') {
            $k = $matches[1].Trim()
            $v = $matches[2].Trim()
            [System.Environment]::SetEnvironmentVariable($k, $v)
        }
    }
    Write-Host "Loaded environment from $EnvFile" -ForegroundColor Green
} else {
    Write-Host "WARN: $EnvFile not found. Checking process environment only." -ForegroundColor Yellow
}

$missing = @()
foreach ($var in $required) {
    $val = [System.Environment]::GetEnvironmentVariable($var)
    if ([string]::IsNullOrWhiteSpace($val)) {
        $missing += $var
        Write-Host "  MISSING: $var" -ForegroundColor Red
    } else {
        $display = if ($var -match "PASSWORD|SECRET|KEY") { "***" } else { $val }
        Write-Host "  OK:      $var = $display" -ForegroundColor Green
    }
}

if ($StrictLlm) {
    $llm = [System.Environment]::GetEnvironmentVariable("LLM_API_KEY")
    if ([string]::IsNullOrWhiteSpace($llm)) {
        Write-Host "  STRICT:  LLM_API_KEY missing (needed for real LLM chat)" -ForegroundColor Red
        $missing += "LLM_API_KEY"
    }
} else {
    Write-Host "  INFO:    LLM_API_KEY optional unless -StrictLlm (offline embedding mode may work without it)" -ForegroundColor DarkGray
}

if ($missing.Count -gt 0) {
    Write-Host "`nFAILED: $($missing.Count) required variable(s) missing. See docs/init/check-env.md" -ForegroundColor Red
    exit 1
}

Write-Host "`nAll required environment variables are set." -ForegroundColor Green
exit 0
