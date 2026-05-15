# start-backend.ps1
# Starts Java Spring Boot backend with auto-reload on code changes.
# Relies on Spring Boot DevTools which auto-restarts when target/classes changes.
#
# Usage: .\scripts\dev\start-backend.ps1
# Stop: Ctrl+C

[Console]::OutputEncoding = [System.Text.Encoding]::UTF8
chcp 65001 | Out-Null

$ScriptDir = Split-Path -Parent $MyInvocation.MyCommand.Path
$ProjectRoot = Resolve-Path (Join-Path $ScriptDir "..\..")

Write-Host "=== Starting Java Backend (auto-reload) ===" -ForegroundColor Cyan
Write-Host "  Project: $ProjectRoot"
Write-Host ""

Set-Location $ProjectRoot

$env:JAVA_TOOL_OPTIONS = "-Dfile.encoding=UTF-8 -Dstdout.encoding=UTF-8"
$env:SPRING_DEVTOOLS_RESTART_ENABLED = "true"
$env:SPRING_DEVTOOLS_RESTART_POLL_INTERVAL = "1000"

# Load .env if present
if (Test-Path ".env") {
    Get-Content ".env" | ForEach-Object {
        if ($_ -match "^\s*([^#=][^=]*)\s*=\s*(.+)$") {
            [System.Environment]::SetEnvironmentVariable($matches[1].Trim(), $matches[2].Trim(), "Process")
        }
    }
}

$watchDir  = Join-Path $ProjectRoot "src\main\java"
$classesDir = Join-Path $ProjectRoot "target\classes"
$lastJavaChange = (Get-Date).AddSeconds(-30)

function Get-LastJavaChange($dir) {
    $gci = Get-ChildItem -Path $dir -Recurse -Include "*.java" -ErrorAction SilentlyContinue
    if ($gci) {
        ($gci | Measure-Object -Property LastWriteTime -Maximum).Maximum
    } else {
        $null
    }
}

# Start the backend process
Write-Host "Starting spring-boot:run (DevTools enabled)..." -ForegroundColor Gray
$proc = Start-Process -FilePath ".\mvnw.cmd" `
    -ArgumentList "spring-boot:run -Dspring-boot.run.profiles=dev" `
    -WorkingDirectory $ProjectRoot `
    -PassThru `
    -NoNewWindow

Start-Sleep -Seconds 8

Write-Host ""
Write-Host "Backend running. Watching: $watchDir" -ForegroundColor Green
Write-Host "  Auto-restart on Java file changes (via mvn compile)" -ForegroundColor Gray
Write-Host "  Press Ctrl+C to stop." -ForegroundColor Yellow

$lastCompile = Get-Date

while (-not $proc.HasExited) {
    try {
        $latest = Get-LastJavaChange $watchDir
        if ($latest -and $latest -gt $lastJavaChange) {
            $elapsed = (New-TimeSpan -Start $latest -End (Get-Date)).TotalSeconds
            if ($elapsed -gt 2) {
                Write-Host ""
                Write-Host "[$(Get-Date -Format 'HH:mm:ss')] Java changed, compiling..." -ForegroundColor Yellow

                $compileProc = Start-Process -FilePath ".\mvnw.cmd" `
                    -ArgumentList "compile -q" `
                    -WorkingDirectory $ProjectRoot `
                    -Wait `
                    -PassThru `
                    -NoNewWindow

                if ($compileProc.ExitCode -eq 0) {
                    Write-Host "[$(Get-Date -Format 'HH:mm:ss')] Compile OK -> DevTools will auto-restart" -ForegroundColor Green
                    $lastJavaChange = $latest
                } else {
                    Write-Host "[$(Get-Date -Format 'HH:mm:ss')] Compile failed, skipping restart" -ForegroundColor Red
                }
            }
        }
    } catch {}

    Start-Sleep -Seconds 3

    if ($proc.HasExited) {
        Write-Host ""
        Write-Host "Backend stopped (exit code: $($proc.ExitCode))" -ForegroundColor Red
        break
    }
}