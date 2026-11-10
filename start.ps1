# IN-GRES AI - Full-Stack PowerShell Launcher
Write-Host "==========================================================" -ForegroundColor Cyan
Write-Host "  Starting IN-GRES AI (FastAPI Backend + React Frontend)  " -ForegroundColor Cyan
Write-Host "==========================================================" -ForegroundColor Cyan

$RootPath = Split-Path -Parent $MyInvocation.MyCommand.Path

# 1. Start MongoDB if not running
try {
    $mongoService = Get-Service -Name "*mongo*" -ErrorAction SilentlyContinue
    if ($mongoService -and $mongoService.Status -ne "Running") {
        Write-Host "Starting MongoDB Service..." -ForegroundColor Yellow
        Start-Service $mongoService.Name -ErrorAction SilentlyContinue
    }
} catch {}

# 2. Start Backend in separate window
Write-Host "[1/2] Launching Backend on http://127.0.0.1:8000 ..." -ForegroundColor Green
Start-Process cmd.exe -ArgumentList "/k", "cd /d `"$RootPath\backend`" && .venv\Scripts\python.exe -m uvicorn app.main:app --reload --host 0.0.0.0 --port 8000"

# 3. Start Frontend in separate window
Write-Host "[2/2] Launching Frontend on http://localhost:5173 ..." -ForegroundColor Green
Start-Process cmd.exe -ArgumentList "/k", "cd /d `"$RootPath\frontend`" && npm run dev"

Write-Host ""
Write-Host "Both servers launched successfully!" -ForegroundColor Yellow
Write-Host "Application URL : http://localhost:5173" -ForegroundColor Cyan
Write-Host "Backend API Docs: http://127.0.0.1:8000/docs" -ForegroundColor Cyan
