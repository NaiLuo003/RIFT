@echo off
chcp 65001 >nul 2>nul
setlocal EnableExtensions
title RIFT - enable
cd /d "%~dp0"

echo ============================================================
echo   RIFT - Claude Code user-level instruction assembler
echo   version: 1.3.0
echo ============================================================
echo.

where node >nul 2>nul
if errorlevel 1 goto :nonode
for /f "tokens=*" %%v in ('node -v') do set "NODEVER=%%v"
echo [i] node %NODEVER%

if defined CLAUDE_CONFIG_DIR (
  set "HOME_DIR=%CLAUDE_CONFIG_DIR%"
) else (
  set "HOME_DIR=%USERPROFILE%\.claude"
)
echo [i] target %HOME_DIR%

set "PRESET=%~1"
if "%PRESET%"=="" set "PRESET=standard"
if /i "%PRESET%"=="help" goto :usage
if /i "%PRESET%"=="-h" goto :usage
if /i "%PRESET%"=="/?" goto :usage
echo [i] preset %PRESET%
echo.

echo [1/3] install (originals are backed up to rift-backups first)
node bin/rift.js install --preset "%PRESET%"
if errorlevel 1 goto :fail

echo.
echo [2/3] verify
node bin/rift.js verify --preset "%PRESET%"
if errorlevel 1 goto :verifyfail

echo.
echo [3/3] scan
node bin/rift.js scan

echo.
echo ============================================================
echo   Done. Restart your Claude Code session to load it.
echo   To undo everything: run disable.bat
echo ============================================================
pause
exit /b 0

:usage
echo Usage:
echo   enable.bat            standard preset (default)
echo   enable.bat lite       seat brief only (~7 KB)
echo   enable.bat standard   seat + workflow + router + 62 skills (~18 KB)
echo   enable.bat ultra      adds activation gate + skill index (~25 KB)
echo   enable.bat redteam    adds RoE + killchain, full skill set (~28 KB)
echo.
echo Target dir: %%CLAUDE_CONFIG_DIR%%, or %%USERPROFILE%%\.claude
pause
exit /b 0

:nonode
echo [x] node.exe not found. Install Node.js 18 or newer: https://nodejs.org/
echo.
pause
exit /b 1

:fail
echo.
echo [x] install failed. Nothing irreversible happened; originals are backed up.
echo     Run disable.bat to roll back.
pause
exit /b 1

:verifyfail
echo.
echo [!] install finished but verify is not all green. Check the !! lines above.
echo     Roll back with disable.bat
pause
exit /b 2
