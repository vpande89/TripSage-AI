# Run this script AFTER closing Cursor/VS Code and any terminals in this project.
# Open PowerShell, cd to repo root, then: .\scripts\windows-reinstall.ps1
# Or: powershell -ExecutionPolicy Bypass -File scripts\windows-reinstall.ps1

$ErrorActionPreference = "Stop"
Set-Location $PSScriptRoot\..

Write-Host "Removing node_modules (this can take a minute on Windows)..." -ForegroundColor Yellow
if (Test-Path node_modules) {
    cmd /c "rmdir /s /q node_modules"
    if (Test-Path node_modules) {
        Write-Host "ERROR: Could not remove node_modules. Close Cursor, all terminals, and try again." -ForegroundColor Red
        exit 1
    }
}
if (Test-Path package-lock.json) { Remove-Item -Force package-lock.json }

Write-Host "Installing pnpm if needed..." -ForegroundColor Yellow
$pnpm = Get-Command pnpm -ErrorAction SilentlyContinue
if (-not $pnpm) { npm install -g pnpm }

Write-Host "Running pnpm install..." -ForegroundColor Yellow
pnpm install
if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }

Write-Host "Done. Run: pnpm dev" -ForegroundColor Green
