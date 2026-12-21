@echo off
chcp 65001 >nul 2>nul
setlocal EnableExtensions
title RIFT - disable
cd /d "%~dp0"

echo ============================================================
echo   RIFT - uninstall and restore
echo   version: 2.16.0
echo ============================================================
echo.

set "RIFT_CMD="
if exist "%~dp0bin\rift.js" (
  where node >nul 2>nul
  if not errorlevel 1 (
    set "RIFT_CMD=node bin\rift.js"
    echo [i] engine node
  )
)
if not defined RIFT_CMD if exist "%~dp0rift-console.exe" (
  set "RIFT_CMD="%~dp0rift-console.exe""
  echo [i] engine rift-console.exe
)
if not defined RIFT_CMD if exist "%~dp0dist\rift-console.exe" (
  set "RIFT_CMD="%~dp0dist\rift-console.exe""
  echo [i] engine dist\rift-console.exe
)
if not defined RIFT_CMD goto :nonode

if defined CLAUDE_CONFIG_DIR (
  set "HOME_DIR=%CLAUDE_CONFIG_DIR%"
) else (
  set "HOME_DIR=%USERPROFILE%\.claude"
)
echo [i] target %HOME_DIR%
echo.

echo [1/4] dry-run preview (nothing is written)
call %RIFT_CMD% uninstall --dry-run --purge
echo.

echo [2/4] uninstall: restore originals + settings, strip RIFT
call %RIFT_CMD% uninstall --purge
if errorlevel 1 goto :fail
echo.

echo [3/4] doctor: bypass should be off and no injection left
call %RIFT_CMD% doctor
echo.

echo [4/4] rescan: no RIFT content should be left
call %RIFT_CMD% scan

echo.
echo ============================================================
echo   Done.
echo   - CLAUDE.md / rules / skills: restored or removed
echo   - settings.json: defaultMode / skipPrompt restored to pre-install values
echo   - if settings.json did not exist before, it is removed
echo   - edits made while RIFT was active are not part of the restore
echo   To enable again: run enable.bat
echo ============================================================
pause
exit /b 0

:nonode
echo [x] no engine found: place rift-console.exe next to this script, or install Node.js.
echo     Manual restore is still possible from:
echo     %%USERPROFILE%%\.claude\rift-backups\^<timestamp^>\
echo.
pause
exit /b 1

:fail
echo.
echo [x] uninstall failed. Backups were kept. Manual restore:
echo     %HOME_DIR%\rift-backups\^<timestamp^>\
echo     The folder layout mirrors the target dir; copy files back one by one.
pause
exit /b 1
