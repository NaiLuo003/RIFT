@echo off
chcp 65001 >nul 2>nul
setlocal EnableExtensions
title RIFT - enable
cd /d "%~dp0"

echo ============================================================
echo   RIFT - Claude Code user-level instruction assembler
echo   version: 1.3.1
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

rem ---- argument parsing -------------------------------------------------
set "PRESET=standard"
set "SKILLS="
set "DRY="

:args
if "%~1"=="" goto :argsdone
if /i "%~1"=="help" goto :usage
if /i "%~1"=="-h" goto :usage
if /i "%~1"=="/?" goto :usage
if /i "%~1"=="--dry-run" (
  set "DRY=--dry-run"
  shift
  goto :args
)
if /i "%~1"=="--skills" (
  if "%~2"=="" (
    echo [x] --skills needs a value: none, parents or all
    goto :badarg
  )
  set "SKILLS=--skills %~2"
  shift
  shift
  goto :args
)
set "PRESET=%~1"
shift
goto :args

:argsdone
echo [i] preset %PRESET%
if defined SKILLS echo [i] skills override %SKILLS%
if defined DRY echo [i] dry-run: nothing will be written
echo.

echo [1/3] install (originals are backed up to rift-backups first)
node bin/rift.js install --preset "%PRESET%" %SKILLS% %DRY%
if errorlevel 1 goto :fail

if defined DRY (
  echo.
  echo ============================================================
  echo   Dry-run finished. Nothing was written.
  echo   Remove --dry-run to apply.
  echo ============================================================
  pause
  exit /b 0
)

echo.
echo [2/3] verify
node bin/rift.js verify --preset "%PRESET%" %SKILLS%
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
echo   enable.bat                 install with the standard preset (default)
echo   enable.bat ^<preset^>        install with the named preset:
echo       lite       seat brief only                     1 item,   ~7 KB
echo       standard   seat + workflow + router + skills   64 items, ~18 KB
echo       ultra      adds activation gate + skill index  64 items, ~25 KB
echo       redteam    adds RoE + killchain (8 phases)    64 items, ~28 KB
echo   enable.bat --dry-run       show what would be written, write nothing
echo   enable.bat --skills MODE   override the preset skill level:
echo       none       no skill files (also drops router/index from the brief)
echo       parents    only the 12 parent skills
echo       all        full library (62 skills, default for standard/ultra/redteam)
echo   enable.bat help            this text
echo.
echo Options can be combined:
echo   enable.bat redteam --skills none
echo   enable.bat ultra --dry-run
echo.
echo Target dir: %%CLAUDE_CONFIG_DIR%%, or %%USERPROFILE%%\.claude
echo Exit codes: 0 ok, 1 install failed, 2 verify not all green
echo Rollback:   run disable.bat
pause
exit /b 0

:badarg
echo.
echo Run "enable.bat help" for usage.
pause
exit /b 2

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
