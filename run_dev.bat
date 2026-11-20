@echo off
title IN-GRES AI Full-Stack Launcher
echo ========================================================
echo   IN-GRES AI - Starting Full-Stack Development Servers
echo ========================================================
echo.

:: 1. Ensure db directory exists
if not exist "%~dp0backend\data\db_store" mkdir "%~dp0backend\data\db_store"

:: 2. Start MongoDB if port 27017 is not listening
netstat -ano | findstr /R /C:":27017 .*LISTENING" >nul 2>&1
if errorlevel 1 (
    echo [1/3] Starting MongoDB Database on port 27017...
    start "IN-GRES AI MongoDB" cmd /k "mongod --dbpath ""%~dp0backend\data\db_store"" --bind_ip 127.0.0.1 --port 27017"
    timeout /t 2 /nobreak >nul
) else (
    echo [1/3] MongoDB is already running on port 27017.
)

:: 3. Start FastAPI Backend in a dedicated window
echo [2/3] Starting FastAPI Backend on http://127.0.0.1:8000 ...
start "IN-GRES AI Backend" cmd /k "cd /d %~dp0backend && .venv\Scripts\python.exe -m uvicorn app.main:app --reload --host 0.0.0.0 --port 8000"

:: 4. Start React + Vite Frontend in a dedicated window
echo [3/3] Starting React + Vite Frontend on http://localhost:5173 ...
start "IN-GRES AI Frontend" cmd /k "cd /d %~dp0frontend && npm run dev"

echo.
echo ========================================================
echo   All Services Started Successfully!
echo   - Web App : http://localhost:5173
echo   - Backend : http://127.0.0.1:8000/docs
echo   - Admin   : Username: admin | Password: admin
echo ========================================================
echo.
pause
