# Stops every tunnel watchdog and cloudflared, then starts one clean watchdog.
$state = Join-Path $env:LOCALAPPDATA 'raffletanaw'
$lock = Join-Path $state 'watchdog.lock'
if (Test-Path $lock) { Remove-Item $lock -Recurse -Force }

$me = $PID
Get-CimInstance Win32_Process -Filter "Name='bash.exe'" |
  Where-Object { $_.CommandLine -match 'api-tunnel\.sh' } |
  ForEach-Object { Stop-Process -Id $_.ProcessId -Force -ErrorAction SilentlyContinue }
Get-Process cloudflared -ErrorAction SilentlyContinue | Stop-Process -Force -ErrorAction SilentlyContinue
Start-Sleep -Seconds 3
Write-Output 'stopped old watchdogs and cloudflared'

& powershell.exe -NoProfile -ExecutionPolicy Bypass -File 'C:\laragon\www\chrieljhon\scripts\stack-ensure.ps1'
Start-Sleep -Seconds 5
Get-Content (Join-Path $state 'stack.log') -ErrorAction SilentlyContinue | Select-Object -Last 3
