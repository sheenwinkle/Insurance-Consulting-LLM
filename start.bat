@echo off
chcp 65001 >nul
echo ================================================================
echo            Australian Health Insurance AI Recommendation System - Starting...
echo ================================================================
echo.

REM Check if Node.js is installed
where node >nul 2>nul
if %ERRORLEVEL% NEQ 0 (
    echo [ERROR] Node.js not detected!
    echo Please install Node.js 18+ first: https://nodejs.org/
    echo.
    pause
    exit /b 1
)

echo [CHECK] Node.js version:
node --version
echo.

REM Create data directory
if not exist "backend\data" mkdir "backend\data"

echo ================================================================
echo [Step 1/4] Installing backend dependencies...
echo ================================================================
cd backend
if not exist "node_modules" (
    echo Installing dependencies, please wait...
    call npm install --silent
    if %ERRORLEVEL% NEQ 0 (
        echo [ERROR] Backend dependency installation failed!
        cd ..
        pause
        exit /b 1
    )
    echo ✓ Backend dependencies installed successfully
) else (
    echo ✓ Backend dependencies already exist, skipping installation
)
echo.

echo ================================================================
echo [Step 2/4] Initializing database...
echo ================================================================
if not exist "data\insurance.db" (
    echo Seeding database with sample data...
    call npm run seed
    if %ERRORLEVEL% NEQ 0 (
        echo [WARNING] Database initialization failed, but continuing startup...
    ) else (
        echo ✓ Database initialized successfully
    )
) else (
    echo ✓ Database already exists, skipping initialization
)
echo.

echo ================================================================
echo [Step 3/4] Starting backend service...
echo ================================================================
start "Insurance Backend" cmd /k "npm start"
echo ✓ Backend service started (http://localhost:3000)
cd ..
timeout /t 3 /nobreak >nul

echo ================================================================
echo [Step 4/4] Starting frontend service...
echo ================================================================
cd frontend
if not exist "node_modules" (
    echo Installing dependencies, please wait...
    call npm install --silent
    if %ERRORLEVEL% NEQ 0 (
        echo [ERROR] Frontend dependency installation failed!
        cd ..
        pause
        exit /b 1
    )
    echo ✓ Frontend dependencies installed successfully
) else (
    echo ✓ Frontend dependencies already exist, skipping installation
)
echo.

start "Insurance Frontend" cmd /k "npm run dev"
echo ✓ Frontend service started (http://localhost:5173)
cd ..

timeout /t 3 /nobreak >nul

echo.
echo ================================================================
echo                    ✓ System started successfully!
echo ================================================================
echo.
echo   Frontend URL: http://localhost:5173
echo   Backend URL: http://localhost:3000
echo.
echo   Test Account:
echo   Username: demo
echo   Password: 123456
echo.
echo ================================================================
echo.

REM Automatically open browser
timeout /t 2 /nobreak >nul
start http://localhost:5173

echo Press any key to exit this window (will not affect the services)...
pause >nul
