# IN-GRES AI - Full-Stack PowerShell Launcher
Write-Host "==========================================================" -ForegroundColor Cyan
Write-Host "  Starting IN-GRES AI (MongoDB + FastAPI + React Frontend) " -ForegroundColor Cyan
Write-Host "==========================================================" -ForegroundColor Cyan

$RootPath = Split-Path -Parent $MyInvocation.MyCommand.Path

# 1. Ensure db directory exists
$dbDir = Join-Path $RootPath "backend\data\db_store"
if (-not (Test-Path $dbDir)) {
    New-Item -ItemType Directory -Path $dbDir -Force | Out-Null
}

# 2. Check & start MongoDB if port 27017 is not listening
$mongoPort = Get-NetTCPConnection -LocalPort 27017 -ErrorAction SilentlyContinue
if (-not $mongoPort) {
    Write-Host "[1/3] Launching MongoDB on port 27017..." -ForegroundColor Yellow
    Start-Process cmd.exe -ArgumentList "/k", "mongod --dbpath `"$dbDir`" --bind_ip 127.0.0.1 --port 27017"
    Start-Sleep -Seconds 2
} else {
    Write-Host "[1/3] MongoDB is already listening on port 27017." -ForegroundColor Green
}

# 3. Start Backend in separate window
Write-Host "[2/3] Launching FastAPI Backend on http://127.0.0.1:8000 ..." -ForegroundColor Green
Start-Process cmd.exe -ArgumentList "/k", "cd /d `"$RootPath\backend`" && .venv\Scripts\python.exe -m uvicorn app.main:app --reload --host 0.0.0.0 --port 8000"

# 4. Start Frontend in separate window
Write-Host "[3/3] Launching React + Vite Frontend on http://localhost:5173 ..." -ForegroundColor Green
Start-Process cmd.exe -ArgumentList "/k", "cd /d `"$RootPath\frontend`" && npm run dev"

Write-Host ""
Write-Host "==========================================================" -ForegroundColor Cyan
Write-Host "  All Services Started Successfully!" -ForegroundColor Yellow
Write-Host "  - Web App : http://localhost:5173" -ForegroundColor Cyan
Write-Host "  - Backend : http://127.0.0.1:8000/docs" -ForegroundColor Cyan
Write-Host "  - Admin   : Username: admin | Password: admin" -ForegroundColor Green
Write-Host "==========================================================" -ForegroundColor Cyan
