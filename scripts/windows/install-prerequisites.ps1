# install-prerequisites.ps1
# Checks and guides installation of prerequisites for Windows Server deployment.
# Run as Administrator.

[Console]::OutputEncoding = [System.Text.Encoding]::UTF8
$OutputEncoding = [System.Text.Encoding]::UTF8
chcp 65001 | Out-Null

Write-Host "=== Prerequisites Check for Course Ideology Platform ===" -ForegroundColor Cyan
Write-Host ""

$AllOk = $true

function Check-Tool {
    param($Name, $Command, $MinVersion, $InstallHint)
    Write-Host -NoNewline "  Checking $Name ... "
    try {
        $VerOutput = & $Command 2>&1 | Select-Object -First 1
        Write-Host "[OK] $VerOutput" -ForegroundColor Green
    } catch {
        Write-Host "[MISSING]" -ForegroundColor Red
        Write-Host "    Install: $InstallHint" -ForegroundColor Yellow
        $script:AllOk = $false
    }
}

Check-Tool "Java 17+" "java" "17" "https://adoptium.net/ or: winget install EclipseAdoptium.Temurin.17.JDK"
Check-Tool "Maven / mvnw" ".\mvnw.cmd" "3.8" "(included in project as mvnw.cmd)"
Check-Tool "Python 3.9+" "python" "3.9" "https://www.python.org/downloads/ or: winget install Python.Python.3.11"
Check-Tool "Node.js 18+" "node" "18" "https://nodejs.org/ or: winget install OpenJS.NodeJS.LTS"
Check-Tool "npm" "npm" "9" "(bundled with Node.js)"
Check-Tool "Docker" "docker" "20" "https://www.docker.com/products/docker-desktop"
Check-Tool "sqlcmd" "sqlcmd" "" "Install SQL Server tools: https://aka.ms/sqlcmdinstall or via mssql-tools package"

Write-Host ""

# Check JAVA_TOOL_OPTIONS
Write-Host -NoNewline "  Checking JAVA_TOOL_OPTIONS encoding ... "
if ($env:JAVA_TOOL_OPTIONS -like "*UTF-8*") {
    Write-Host "[OK] $($env:JAVA_TOOL_OPTIONS)" -ForegroundColor Green
} else {
    Write-Host "[WARN] Not set to UTF-8" -ForegroundColor Yellow
    Write-Host "    Add to system env: JAVA_TOOL_OPTIONS=-Dfile.encoding=UTF-8 -Dstdout.encoding=UTF-8" -ForegroundColor Yellow
}

Write-Host ""
if ($AllOk) {
    Write-Host "All prerequisites satisfied. You can proceed with deployment." -ForegroundColor Green
} else {
    Write-Host "Some prerequisites are missing. Install them before proceeding." -ForegroundColor Red
    exit 1
}
