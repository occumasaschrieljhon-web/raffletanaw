@echo off
rem Starts watchdog-start.cmd in a hidden window so it keeps running.
start "" /b wscript.exe //nologo "%~dp0watchdog-hidden.vbs"
