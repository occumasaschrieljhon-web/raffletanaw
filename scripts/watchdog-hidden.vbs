' Runs watchdog-start.cmd with no window (style 0 = hidden).
' stack-ensure.ps1 starts this file through wscript.exe, so the tunnel
' watchdog runs without a cmd or bash window.
Set sh = CreateObject("WScript.Shell")
root = Left(WScript.ScriptFullName, InStrRev(WScript.ScriptFullName, "\"))
target = Chr(34) & root & "watchdog-start.cmd" & Chr(34)
sh.Run target, 0, False
