# IN-GRES AI - One Command Launcher
Write-Host "==========================================================" -ForegroundColor Cyan
Write-Host "  Starting IN-GRES AI (FastAPI Backend + React Frontend)  " -ForegroundColor Cyan
Write-Host "==========================================================" -ForegroundColor Cyan

$RootPath = Split-Path -Parent $MyInvocation.MyCommand.Path

# 1. Start Backend in background process or separate window
Write-Host "[1/2] Launching Backend on http://127.0.0.1:8000 ..." -ForegroundColor Green
Start-Process powershell -ArgumentList "-NoExit", "-Command", "cd '$RootPath\backend'; .\.venv\Scripts\Activate.ps1; uvicorn app.main:app --reload --port 8000"

# 2. Start Frontend in separate window
Write-Host "[2/2] Launching Frontend on http://localhost:5173 ..." -ForegroundColor Green
Start-Process powershell -ArgumentList "-NoExit", "-Command", "cd '$RootPath\frontend'; npm run dev"

Write-Host ""
Write-Host "Both servers launched successfully!" -ForegroundColor Yellow
Write-Host "Application URL : http://localhost:5173" -ForegroundColor Cyan
Write-Host "Backend API Docs: http://127.0.0.1:8000/docs" -ForegroundColor Cyan
