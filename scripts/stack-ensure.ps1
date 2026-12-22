# Keeps the local API stack alive: MySQL, Apache and the tunnel watchdog.
# Run by the Windows task "RaffleTanawStack" every minute.
# It starts a part only when that part is not already running.
# Processes are made with Win32_Process.Create so they do not die when the task ends.

$mysql = 'C:\laragon\bin\mysql\mysql-8.4.3-winx64'
$apache = 'C:\laragon\bin\apache\httpd-2.4.68-260617-Win64-VS18'
$bash = 'C:\Program Files\Git\bin\bash.exe'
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

if (-not (Get-Process mysqld -ErrorAction SilentlyContinue)) {
  $cmd = "$mysql\bin\mysqld.exe --defaults-file=`"$mysql\my.ini`" --basedir=`"$($mysql -replace '\\','/')`""
  $rc = Start-Detached $cmd
  Write-Log "started mysqld (rc=$rc)"
}

if (-not (Get-Process httpd -ErrorAction SilentlyContinue)) {
  $cmd = "$apache\bin\httpd.exe -f `"$($apache -replace '\\','/')/conf/httpd.conf`""
  $rc = Start-Detached $cmd
  Write-Log "started httpd (rc=$rc)"
}

$watchdog = Get-CimInstance Win32_Process -ErrorAction SilentlyContinue |
  Where-Object { $_.CommandLine -match 'api-tunnel\.sh' }
if (-not $watchdog) {
  $cmd = "cmd.exe /c `"C:\laragon\www\chrieljhon\scripts\watchdog-detach.cmd`""
  $rc = Start-Detached $cmd
  Write-Log "started watchdog (rc=$rc)"
}
