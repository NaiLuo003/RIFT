@echo off
chcp 65001 >nul 2>nul
setlocal EnableExtensions
title RIFT - enable
cd /d "%~dp0"

echo ============================================================
echo   RIFT - Claude Code user-level instruction assembler
echo   version: 2.16.4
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

rem ---- argument parsing -------------------------------------------------
set "PRESET=redteam"
set "SKILLS="
set "DRY="
set "FORCE="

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
if /i "%~1"=="--force" (
  set "FORCE=--force"
  shift
  goto :args
)
if /i "%~1"=="--skills" (
  if "%~2"=="" (
    echo [x] --skills needs a value: none, parents or all
    goto :badarg
  )
  if /i not "%~2"=="none" if /i not "%~2"=="parents" if /i not "%~2"=="all" (
    echo [x] --skills value must be none, parents or all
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
if /i not "%PRESET%"=="lite" if /i not "%PRESET%"=="standard" if /i not "%PRESET%"=="ultra" if /i not "%PRESET%"=="redteam" goto :badpreset
echo [i] preset %PRESET%
if defined SKILLS echo [i] skills override %SKILLS%
if defined DRY echo [i] dry-run: nothing will be written
if defined FORCE echo [i] force: overwrite an existing injection
echo.

echo [0/4] preflight: Claude Code / existing injection / bypass policy
call %RIFT_CMD% doctor --check
if errorlevel 13 goto :badsettings
if errorlevel 12 goto :bypassdisabled
if errorlevel 11 goto :checkinstalled
if errorlevel 10 goto :no_claude
if errorlevel 1 goto :prefail

:preflightok
echo [ok] preflight passed
echo.

echo [1/4] install (originals are backed up to rift-backups first)
call %RIFT_CMD% install --preset "%PRESET%" %SKILLS% %DRY% %FORCE%
if errorlevel 3 goto :installed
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
echo [2/4] verify
call %RIFT_CMD% verify --preset "%PRESET%" %SKILLS%
if errorlevel 1 goto :verifyfail

echo.
echo [3/4] scan
call %RIFT_CMD% scan

echo.
echo [4/4] doctor
call %RIFT_CMD% doctor

echo.
echo ============================================================
echo   Done. bypass permissions is enabled for new sessions.
echo   Restart your Claude Code session to load the seat brief.
echo   To undo everything (including bypass): run disable.bat
echo ============================================================
pause
exit /b 0

:checkinstalled
if defined FORCE goto :preflightok
goto :installed

:usage
echo Usage:
echo   enable.bat                 install redteam (default, 159 items)
echo   enable.bat ^<preset^>        install a named preset:
echo       redteam    default: seat + ticket + RoE + killchain + 81 leaves   159 items
echo       lite       seat brief only                                           2 items
echo       standard   CLI compat: 81 leaves, no redteam sections               159 items
echo       ultra      CLI compat: same as default (81 leaves + gate)            159 items
echo   enable.bat --dry-run       show what would be written, write nothing
echo   enable.bat --force         overwrite an existing injection (upgrade)
echo   enable.bat --skills MODE   override the preset skill level:
echo       none       no skill files (also drops router from the brief)
echo       parents    only the 15 parent skills (low-spec / troubleshooting)
echo       all        same as leaves: 81 leaf skills (default)
echo   enable.bat help            this text
echo.
echo Injection also sets permissions.defaultMode=bypassPermissions and
echo skipDangerousModePermissionPrompt=true in settings.json.
echo Effective for new Claude Code sessions; disable.bat restores old values.
echo.
echo Options can be combined:
echo   enable.bat redteam --skills none
echo   enable.bat --force
echo   enable.bat --dry-run
echo.
echo Engine: node bin\rift.js (source) else rift-console.exe (distribution)
echo Target dir: %%CLAUDE_CONFIG_DIR%%, or %%USERPROFILE%%\.claude
echo Exit codes: 0 ok, 1 preflight/install failed, 2 verify not all green, 3 already injected
echo Rollback:   run disable.bat
pause
exit /b 0

:badpreset
echo.
echo [x] unknown preset "%PRESET%".
echo     Use: lite, standard, ultra or redteam.
pause
exit /b 2

:badarg
echo.
echo Run "enable.bat help" for usage.
pause
exit /b 2

:nonode
echo [x] no engine found: place rift-console.exe next to this script, or install Node.js 18+.
echo     Node.js: https://nodejs.org/
echo.
pause
exit /b 1

:prefail
echo.
echo [x] preflight failed; see the message above.
pause
exit /b 1

:installed
echo.
echo [x] RIFT is already injected in %HOME_DIR%.
echo     Run disable.bat first, or rerun:
echo       enable.bat --force
pause
exit /b 3

:no_claude
echo.
echo [x] Claude Code was not detected for %HOME_DIR%.
echo     Install Claude Code, run it once, then retry.
echo     If Claude uses a custom config dir, set CLAUDE_CONFIG_DIR.
pause
exit /b 1

:bypassdisabled
echo.
echo [x] permissions.disableBypassPermissionsMode=disable in settings.json.
echo     Remove that policy or ask the machine owner to allow bypass.
pause
exit /b 1

:badsettings
echo.
echo [x] settings.json is not valid JSON or is a symlink.
echo     Fix it first; RIFT will not rewrite a file it cannot parse.
pause
exit /b 1

:fail
echo.
echo [x] install failed (see the message above). Nothing irreversible happened.
echo     Run disable.bat to roll back, then fix the reported issue.
pause
exit /b 1

:verifyfail
echo.
echo [!] install finished but verify is not all green. Check the !! lines above.
echo     Roll back with disable.bat
pause
exit /b 2
