# create-storage-dirs.ps1
# Creates the runtime storage directory structure required by the platform.
# Run this once before starting any service for the first time.

[Console]::OutputEncoding = [System.Text.Encoding]::UTF8
$OutputEncoding = [System.Text.Encoding]::UTF8

$ScriptDir = Split-Path -Parent $MyInvocation.MyCommand.Path
$ProjectRoot = Resolve-Path (Join-Path $ScriptDir "..\..") 

# Load .env if present
$EnvFile = Join-Path $ProjectRoot ".env"
$StorageRoot = ".\storage"

if (Test-Path $EnvFile) {
    Get-Content $EnvFile | ForEach-Object {
        if ($_ -match "^\s*FILE_STORAGE_ROOT\s*=\s*(.+)$") {
            $StorageRoot = $matches[1].Trim()
        }
    }
}

Write-Host "=== Creating storage directories under: $StorageRoot ===" -ForegroundColor Cyan

$Dirs = @(
    "uploads",
    "previews",
    "processed",
    "exports",
    "vector_index"
)

foreach ($Dir in $Dirs) {
    $FullPath = Join-Path $ProjectRoot (Join-Path $StorageRoot $Dir)
    if (-not (Test-Path $FullPath)) {
        New-Item -ItemType Directory -Path $FullPath -Force | Out-Null
        Write-Host "  [CREATED] $FullPath" -ForegroundColor Green
    } else {
        Write-Host "  [EXISTS]  $FullPath" -ForegroundColor Gray
    }
}

Write-Host ""
Write-Host "Storage directories ready." -ForegroundColor Green
Write-Host "Note: The 'storage/' directory is git-ignored. Re-run this script on each new environment." -ForegroundColor Yellow
