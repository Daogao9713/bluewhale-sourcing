@echo off
setlocal
chcp 65001 >nul
where node >nul 2>nul
if errorlevel 1 (
 echo Please install Node.js 22 or 24 LTS.
 pause
 exit /b 1
)
node "%~dp0upgrade.mjs" rollback "%~1"
set "result=%errorlevel%"
pause
exit /b %result%
