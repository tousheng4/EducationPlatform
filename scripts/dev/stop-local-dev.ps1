# stop-local-dev.ps1
# Stops all locally running development services by port.

[Console]::OutputEncoding = [System.Text.Encoding]::UTF8

Write-Host "=== Stopping local development services ===" -ForegroundColor Cyan

$Ports = @(8080, 8000, 5173)

foreach ($Port in $Ports) {
    $Connections = netstat -ano | Select-String ":$Port\s" | Where-Object { $_ -match "LISTENING" }
    if ($Connections) {
        foreach ($Conn in $Connections) {
            $Pid = ($Conn -split "\s+")[-1]
            if ($Pid -match "^\d+$" -and $Pid -ne "0") {
                try {
                    Stop-Process -Id $Pid -Force -ErrorAction SilentlyContinue
                    Write-Host "  [STOPPED] Port $Port (PID $Pid)" -ForegroundColor Green
                } catch {
                    Write-Host "  [WARN] Could not stop PID $Pid on port $Port" -ForegroundColor Yellow
                }
            }
        }
    } else {
        Write-Host "  [IDLE]    Port $Port not in use" -ForegroundColor Gray
    }
}

Write-Host ""
Write-Host "Done." -ForegroundColor Green
