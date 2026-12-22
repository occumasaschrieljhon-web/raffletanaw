# Keeps the local API stack alive: MySQL, Apache and the tunnel watchdog.
# Run by the Windows task "RaffleTanawStack" every minute.
# It starts a part only when that part is not already running.
# Processes are made with Win32_Process.Create so they do not die when the task ends.
# Each program starts from its own bin folder: mysqld cannot load its plugin
# DLLs when it starts from C:\Windows\System32.

$mysql = 'C:\laragon\bin\mysql\mysql-8.4.3-winx64'
$apache = 'C:\laragon\bin\apache\httpd-2.4.68-260617-Win64-VS18'
$state = Join-Path $env:LOCALAPPDATA 'raffletanaw'
$log = Join-Path $state 'stack.log'

New-Item -ItemType Directory -Force -Path $state | Out-Null

function Write-Log($msg) {
  Add-Content -Path $log -Value "$(Get-Date -Format 'HH:mm:ss') $msg"
}

function Start-Detached($cmdLine) {
  $r = Invoke-CimMethod -ClassName Win32_Process -MethodName Create -Arguments @{ CommandLine = $cmdLine }
  return $r.ReturnValue
}

# Start-Process -WindowStyle Hidden gives the program its own folder and no
# window. A window here is what used to flash on the screen every minute.
function Start-FromDir($exe, $exeArgs, $dir) {
  try {
    Start-Process -FilePath $exe -ArgumentList $exeArgs -WorkingDirectory $dir `
      -WindowStyle Hidden -ErrorAction Stop | Out-Null
    return 0
  } catch {
    Write-Log "start failed for $exe : $($_.Exception.Message)"
    return 1
  }
}

if (-not (Get-Process mysqld -ErrorAction SilentlyContinue)) {
  $rc = Start-FromDir "$mysql\bin\mysqld.exe" "--defaults-file=`"$mysql\my.ini`"" "$mysql\bin"
  Write-Log "started mysqld (rc=$rc)"
}

if (-not (Get-Process httpd -ErrorAction SilentlyContinue)) {
  $conf = "$apache/conf/httpd.conf"
  $rc = Start-FromDir "$apache\bin\httpd.exe" "-f `"$conf`"" "$apache\bin"
  Write-Log "started httpd (rc=$rc)"
}

$watchdog = Get-CimInstance Win32_Process -ErrorAction SilentlyContinue |
  Where-Object { $_.CommandLine -match 'api-tunnel\.sh' }
if (-not $watchdog) {
  # wscript runs the watchdog-start.cmd launcher hidden, so no window shows.
  $vbs = 'C:\laragon\www\chrieljhon\scripts\watchdog-hidden.vbs'
  $rc = Start-Detached "wscript.exe //nologo `"$vbs`""
  Write-Log "started watchdog (rc=$rc)"
}
