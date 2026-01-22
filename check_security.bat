@echo off
chcp 65001 >nul

REM Security Check Script - Run this script before committing to check for sensitive information leaks

echo ========================================
echo   Pre-commit Security Check
echo ========================================
echo.

set errors=0
set warnings=0

REM Check 1: Search for possible API Keys
echo [Check 1] Searching for possible API Keys...
findstr /s /r "sk-proj-" *.js *.json *.jsx 2>nul | findstr /v "YOUR_OPENAI_API_KEY_HERE" | findstr /v "你的" | findstr /v "your" >nul
if %ERRORLEVEL% EQU 0 (
    echo [X] Possible real API Key found!
    findstr /s /n /r "sk-proj-" *.js *.json *.jsx 2>nul | findstr /v "YOUR_OPENAI_API_KEY_HERE" | findstr /v "你的" | findstr /v "your"
    set /a errors+=1
) else (
    echo [OK] No real API Key found
)
echo.

REM Check 2: Check .env file
echo [Check 2] Checking .env file...
if exist "backend\.env" (
    echo [!] Found backend\.env file (NOTE: This is expected for the demo setup).
    set /a warnings+=1
) else (
    echo [OK] backend\.env file does not exist.
)
echo.

REM Check 3: Check config.js
echo [Check 3] Checking config.js default values...
findstr /c:"YOUR_OPENAI_API_KEY_HERE" backend\src\config.js >nul
if %ERRORLEVEL% EQU 0 (
    echo [OK] config.js uses a placeholder
) else (
    findstr /c:"sk-proj-" backend\src\config.js | findstr /v "你的" | findstr /v "your" >nul
    if %ERRORLEVEL% EQU 0 (
        echo [X] config.js may contain a real API Key!
        set /a errors+=1
    ) else (
        echo [!] config.js configuration unknown, please check manually
        set /a warnings+=1
    )
)
echo.

REM Check 5: Check database file
echo [Check 5] Checking database file...
if exist "backend\data\insurance.db" (
    findstr /c:".db" .gitignore >nul
    if %ERRORLEVEL% EQU 0 (
        echo [OK] Database file exists and is in .gitignore
    ) else (
        echo [!] Database file exists but is not in .gitignore
        set /a warnings+=1
    )
) else (
    echo [OK] Database file does not exist (or is ignored)
)
echo.

REM Summary
echo ========================================
echo   Check Complete
echo ========================================
echo Errors: %errors%
echo Warnings: %warnings%
echo.

if %errors% GTR 0 (
    echo [X] Found %errors% errors, please fix them before committing!
    echo.
    pause
    exit /b 1
)

if %warnings% GTR 0 (
    echo [!] Found %warnings% warnings, please check
    echo.
    echo Continue? Press any key to continue, or close the window to cancel
    pause >nul
)

echo [OK] Security check passed!
echo.
echo Tips:
echo 1. Double-check backend\src\config.js before committing
echo 2. Confirm the .env file is not included in the zip archive
echo 3. You can unzip the archive after creation to verify
echo.
pause
