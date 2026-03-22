# start-backend.ps1
# Starts the Java Spring Boot backend in development mode.

[Console]::OutputEncoding = [System.Text.Encoding]::UTF8
chcp 65001 | Out-Null

$ScriptDir = Split-Path -Parent $MyInvocation.MyCommand.Path
$ProjectRoot = Resolve-Path (Join-Path $ScriptDir "..\..") 

Write-Host "=== Starting Java Backend (dev profile) ===" -ForegroundColor Cyan
Write-Host "  Project root: $ProjectRoot"
Write-Host "  Profile: dev"
Write-Host "  Port: 8080"
Write-Host ""

Set-Location $ProjectRoot

# Set encoding for JVM
$env:JAVA_TOOL_OPTIONS = "-Dfile.encoding=UTF-8 -Dstdout.encoding=UTF-8"

# Load .env if present
if (Test-Path ".env") {
    Get-Content ".env" | ForEach-Object {
        if ($_ -match "^\s*([^#=][^=]*)\s*=\s*(.+)$") {
            [System.Environment]::SetEnvironmentVariable($matches[1].Trim(), $matches[2].Trim(), "Process")
        }
    }
}

Write-Host "Starting: .\mvnw.cmd spring-boot:run -Dspring-boot.run.profiles=dev" -ForegroundColor Gray
Write-Host ""
& ".\mvnw.cmd" spring-boot:run "-Dspring-boot.run.profiles=dev"
