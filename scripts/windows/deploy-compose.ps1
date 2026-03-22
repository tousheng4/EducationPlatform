# deploy-compose.ps1
# Windows Server deployment script using Docker Compose.
# Run from project root as Administrator.

[Console]::OutputEncoding = [System.Text.Encoding]::UTF8
chcp 65001 | Out-Null

$ProjectRoot = Split-Path -Parent (Split-Path -Parent $MyInvocation.MyCommand.Path)
Set-Location $ProjectRoot

Write-Host "=== Docker Compose Deployment ===" -ForegroundColor Cyan
Write-Host "  Project root: $ProjectRoot"
Write-Host ""

# Check .env
if (-not (Test-Path ".env")) {
    Write-Host "[ERROR] .env not found. Copy .env.example to .env and configure it." -ForegroundColor Red
    exit 1
}

# Create storage dirs
Write-Host "Creating storage directories..." -ForegroundColor Gray
& ".\scripts\init\create-storage-dirs.ps1"

# Pull images
Write-Host ""
Write-Host "Pulling Docker images..." -ForegroundColor Gray
docker-compose pull

# Build services
Write-Host ""
Write-Host "Building service images..." -ForegroundColor Gray
docker-compose build

# Start services
Write-Host ""
Write-Host "Starting services..." -ForegroundColor Gray
docker-compose up -d

Write-Host ""
Write-Host "Waiting for SQL Server to be ready (30s)..." -ForegroundColor Yellow
Start-Sleep -Seconds 30

# Initialize database
Write-Host ""
Write-Host "Initializing database..." -ForegroundColor Gray
& ".\scripts\init\create-admin.ps1"

Write-Host ""
Write-Host "=== Deployment Complete ===" -ForegroundColor Green
Write-Host ""
Write-Host "Services:"
Write-Host "  Frontend  : http://localhost:5173"
Write-Host "  Backend   : http://localhost:8080"
Write-Host "  AI Service: http://localhost:8000"
Write-Host ""
Write-Host "Check status: docker-compose ps"
Write-Host "View logs:    docker-compose logs -f"
