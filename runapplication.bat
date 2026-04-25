@echo off
title RideWay - Smart Carpooling Platform
echo ===================================================
echo  RideWay - Starting Application
echo ===================================================
echo.

REM Activate virtual environment
call env\Scripts\activate.bat
if errorlevel 1 (
    echo ERROR: Failed to activate virtual environment
    echo Please run setupdev.bat first
    pause
    exit /b 1
)

echo.
echo Starting backend server on port 8000...
echo Opening new terminal window for backend...
start "RideWay Backend" cmd /k "cd backend && python main.py"

REM Wait for backend to initialize
timeout /t 3 /nobreak

echo.
echo Starting frontend development server on port 3000...
echo Opening new terminal window for frontend...
cd frontend
start "RideWay Frontend" cmd /k "npm start"
cd ..

echo.
echo ===================================================
echo  RideWay is starting...
echo ===================================================
echo.
echo Backend:   http://localhost:8000
echo Frontend:  http://localhost:3000
echo Swagger:   http://localhost:8000/docs
echo.
echo Both servers should open automatically in your browser.
echo.
echo Press any key to continue or close this window.
pause
