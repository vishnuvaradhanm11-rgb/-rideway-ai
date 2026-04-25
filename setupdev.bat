@echo off
title RideWay AI - Development Setup
echo ==========================================
echo  RideWay AI - Development Setup
echo ==========================================
echo.

echo [1/6] Checking Python installation...
python --version >nul 2>&1
if errorlevel 1 (
    echo ERROR: Python not found. Install Python 3.9+ from python.org
    pause
    exit /b 1
)
python --version

echo.
echo [2/6] Checking Node.js installation...
node --version >nul 2>&1
if errorlevel 1 (
    echo ERROR: Node.js not found. Install Node.js 16+ from nodejs.org
    pause
    exit /b 1
)
node --version

echo.
echo [3/6] Creating Python virtual environment...
python -m venv env
if errorlevel 1 (
    echo ERROR: Failed to create virtual environment
    pause
    exit /b 1
)

echo.
echo [4/6] Installing backend dependencies...
call env\Scripts\activate
cd backend
pip install -r requirements.txt
if errorlevel 1 (
    echo ERROR: Failed to install backend dependencies
    pause
    exit /b 1
)

echo.
echo [4b] Running Alembic database migrations...
alembic upgrade head
if errorlevel 1 (
    echo WARNING: Alembic migration failed. You may need to run it manually.
)

echo.
echo [4c] Seeding database with sample data...
if exist seed_data.sql (
    sqlite3 rideway.db ^< seed_data.sql >nul 2>&1
    if errorlevel 1 (
        echo NOTE: sqlite3 CLI not found - seed data not loaded automatically.
        echo You can seed manually: sqlite3 rideway.db ^< seed_data.sql
    ) else (
        echo Seed data loaded successfully.
    )
) else (
    echo WARNING: seed_data.sql not found. Skipping seed.
)

cd ..

echo.
echo [5/6] Installing frontend dependencies...
cd frontend
npm install
if errorlevel 1 (
    echo ERROR: npm install failed
    pause
    exit /b 1
)
cd ..

echo.
echo ==========================================
echo  Setup complete!
echo  Run runapplication.bat to start the app.
echo ==========================================
echo.
pause
