@echo off
chcp 65001 >nul 2>nul
setlocal EnableExtensions
title RIFT - disable
cd /d "%~dp0"

echo ============================================================
echo   RIFT - uninstall and restore
echo   version: 1.1.2
echo ============================================================
echo.

where node >nul 2>nul
if errorlevel 1 goto :nonode

if defined CLAUDE_CONFIG_DIR (
  set "HOME_DIR=%CLAUDE_CONFIG_DIR%"
) else (
  set "HOME_DIR=%USERPROFILE%\.claude"
)
echo [i] target %HOME_DIR%
echo.

echo [1/3] dry-run preview (nothing is written)
node bin/rift.js uninstall --dry-run --purge
echo.

echo [2/3] uninstall: restore originals, strip marker blocks, drop RIFT dirs
node bin/rift.js uninstall --purge
if errorlevel 1 goto :fail
echo.

echo [3/3] rescan: no RIFT content should be left
node bin/rift.js scan

echo.
echo ============================================================
echo   Done.
echo   - files that existed before: restored from the original copy
echo   - files that did not exist:  removed (block, rules, skills, backups)
echo   - edits made while RIFT was active are not part of the restore
echo   To enable again: run enable.bat
echo ============================================================
pause
exit /b 0

:nonode
echo [x] node.exe not found; cannot run the uninstaller.
echo     Install Node.js, or restore by hand from:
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
