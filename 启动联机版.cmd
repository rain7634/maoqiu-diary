@echo off
cd /d "%~dp0"
set "PORT=4176"
set "PET_HOST=127.0.0.1"
set "NODE=node"
where node >nul 2>nul
if errorlevel 1 set "NODE=%USERPROFILE%\.cache\codex-runtimes\codex-primary-runtime\dependencies\node\bin\node.exe"
"%NODE%" -e "require('node:sqlite')" >nul 2>nul
if errorlevel 1 (
  echo Please install Node.js 24 or newer.
  pause
  exit /b 1
)
set "PET_OPEN=yes"
"%NODE%" server.cjs
pause
