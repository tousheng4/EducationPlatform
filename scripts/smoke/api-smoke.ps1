# api-smoke.ps1 — HTTP smoke checks for local or deployed stack (PowerShell, UTF-8).
# Usage (repo root):
#   .\scripts\smoke\api-smoke.ps1
#   .\scripts\smoke\api-smoke.ps1 -BackendBase "http://localhost:8080" -AiBase "http://localhost:8000"
#
# Verifies: Java actuator + public system health + AI /health + optional X-Request-Id echo.

param(
    [string]$BackendBase = "http://localhost:8080",
    [string]$AiBase = "http://localhost:8000"
)

$ErrorActionPreference = "Stop"
[Console]::OutputEncoding = [System.Text.Encoding]::UTF8

function Invoke-JsonGet([string]$Url, [hashtable]$Headers = @{}) {
    return Invoke-RestMethod -Uri $Url -Method Get -Headers $Headers
}

Write-Host "=== API smoke ===" -ForegroundColor Cyan
Write-Host "Backend: $BackendBase"
Write-Host "AI:      $AiBase"

$rid = "smoke-$(Get-Random)"
$h = @{ "X-Request-Id" = $rid }

$actuator = Invoke-JsonGet "$BackendBase/actuator/health"
if ($actuator.status -ne "UP") { throw "actuator health not UP: $($actuator | ConvertTo-Json -Compress)" }
Write-Host "[OK] actuator/health" -ForegroundColor Green

$sys = Invoke-JsonGet "$BackendBase/api/v1/system/health" -Headers $h
if ($sys.code -ne 0) { throw "system health code $($sys.code)" }
if ($sys.requestId -ne $rid) { throw "requestId not echoed: expected $rid got $($sys.requestId)" }
Write-Host "[OK] api/v1/system/health + X-Request-Id" -ForegroundColor Green

$ai = Invoke-JsonGet "$AiBase/health"
if ($ai.status -notin @("ok", "degraded")) { throw "AI health unexpected: $($ai | ConvertTo-Json -Compress)" }
Write-Host "[OK] AI /health" -ForegroundColor Green

Write-Host "`nAll smoke checks passed." -ForegroundColor Green
