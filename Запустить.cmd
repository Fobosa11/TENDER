@echo off
setlocal
set ELECTRON_RUN_AS_NODE=
set "ROOT=%~dp0"
set "APP=%ROOT%app"
set "EXE=%ROOT%runtime\node_modules\electron\dist\electron.exe"

if not exist "%EXE%" goto browser
if "%~1"=="" (
  start "" "%EXE%" "%APP%"
) else (
  start "" "%EXE%" "%APP%" --open "%~1"
)

rem If the Electron window does not appear in 4 seconds (some corporate Windows
rem builds block it), the same app opens in the default browser.
ping -n 5 127.0.0.1 >nul
tasklist /fi "imagename eq electron.exe" 2>nul | find /i "electron.exe" >nul
if errorlevel 1 goto browser
exit /b 0

:browser
start "" "%ROOT%tender-app.html"
exit /b 0