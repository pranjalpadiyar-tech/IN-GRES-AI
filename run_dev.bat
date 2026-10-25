@echo off
echo ========================================================
echo   IN-GRES AI - Starting Full-Stack Development Servers
echo ========================================================
echo.

:: Start Backend in a new window
echo [1/2] Starting FastAPI Backend on http://127.0.0.1:8000 ...
start "IN-GRES AI Backend" cmd /k "cd /d %~dp0backend && .venv\Scripts\activate && uvicorn app.main:app --reload --port 8000"

:: Start Frontend in current window
echo [2/2] Starting React + Vite Frontend on http://localhost:5173 ...
cd /d %~dp0frontend
npm run dev
