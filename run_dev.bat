@echo off
title IN-GRES AI Full-Stack Launcher
echo ========================================================
echo   IN-GRES AI - Starting Full-Stack Development Servers
echo ========================================================
echo.

:: 1. Ensure MongoDB service is running if available
net start MongoDB >nul 2>&1

:: 2. Start FastAPI Backend in a dedicated window
echo [1/2] Starting FastAPI Backend on http://127.0.0.1:8000 ...
start "IN-GRES AI Backend" cmd /k "cd /d %~dp0backend && .venv\Scripts\python.exe -m uvicorn app.main:app --reload --host 0.0.0.0 --port 8000"

:: 3. Start React + Vite Frontend in a dedicated window
echo [2/2] Starting React + Vite Frontend on http://localhost:5173 ...
start "IN-GRES AI Frontend" cmd /k "cd /d %~dp0frontend && npm run dev"

echo.
echo ========================================================
echo   Both Servers Started Successfully!
echo   - Web App : http://localhost:5173
echo   - Backend : http://127.0.0.1:8000/docs
echo ========================================================
pause
