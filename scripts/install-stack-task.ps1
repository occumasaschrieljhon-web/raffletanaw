# Registers the Windows task that keeps the local API stack alive.
# Run once:  powershell -NoProfile -ExecutionPolicy Bypass -File scripts\install-stack-task.ps1
# Remove with:  Unregister-ScheduledTask -TaskName 'RaffleTanawStack' -Confirm:$false

# wscript runs the .cmd through stack-ensure-hidden.vbs, so the task never
# shows a cmd or PowerShell window.
$script = 'C:\laragon\www\chrieljhon\scripts\stack-ensure-hidden.vbs'
$action = New-ScheduledTaskAction -Execute 'wscript.exe' -Argument "//nologo `"$script`"" -WorkingDirectory 'C:\laragon\www\chrieljhon\scripts'

$atLogon = New-ScheduledTaskTrigger -AtLogOn
$repeat = New-ScheduledTaskTrigger -Once -At (Get-Date).Date.AddMinutes(1) `
  -RepetitionInterval (New-TimeSpan -Minutes 1)

$settings = New-ScheduledTaskSettingsSet -AllowStartIfOnBatteries `
  -DontStopIfGoingOnBatteries -StartWhenAvailable -MultipleInstances IgnoreNew

Register-ScheduledTask -TaskName 'RaffleTanawStack' `
  -Action $action -Trigger @($atLogon, $repeat) -Settings $settings -Force `
  -ErrorAction Stop | Out-Null

Write-Output 'task RaffleTanawStack registered'
