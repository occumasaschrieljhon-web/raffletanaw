# Test: start mysqld the way stack-ensure.ps1 does, and show what it says.
$mysql = 'C:\laragon\bin\mysql\mysql-8.4.3-winx64'
$err = Join-Path $env:LOCALAPPDATA 'raffletanaw\mysqld-try.err'
$out = Join-Path $env:LOCALAPPDATA 'raffletanaw\mysqld-try.out'
foreach ($p in @($err, $out)) { if (Test-Path $p) { Remove-Item $p -Force } }

$args = @("--defaults-file=$mysql\my.ini", "--basedir=$($mysql -replace '\\','/')")
Write-Output ("args: " + ($args -join ' | '))

$p = Start-Process -FilePath "$mysql\bin\mysqld.exe" -ArgumentList $args `
  -WorkingDirectory "$mysql\bin" -WindowStyle Hidden -PassThru `
  -RedirectStandardError $err -RedirectStandardOutput $out

Start-Sleep -Seconds 6
if ($p.HasExited) {
  Write-Output "mysqld exited with code $($p.ExitCode)"
} else {
  Write-Output "mysqld is running as pid $($p.Id)"
  Stop-Process -Id $p.Id -Force
  Write-Output "stopped test instance"
}
if (Test-Path $err) { Write-Output '--- stderr ---'; Get-Content $err | Select-Object -First 10 }
