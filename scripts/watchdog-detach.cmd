@echo off
rem Starts watchdog-start.cmd in its own hidden window so it keeps running.
start "" /min cmd /c "%~dp0watchdog-start.cmd"
