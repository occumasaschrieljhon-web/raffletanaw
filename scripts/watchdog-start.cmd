@echo off
rem Starts the API tunnel watchdog. The log goes to %LOCALAPPDATA%\raffletanaw.
setlocal
cd /d "%~dp0.."
if not exist "%LOCALAPPDATA%\raffletanaw" mkdir "%LOCALAPPDATA%\raffletanaw"
"C:\Program Files\Git\bin\bash.exe" scripts/api-tunnel.sh >> "%LOCALAPPDATA%\raffletanaw\watchdog.log" 2>&1
