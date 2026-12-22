' Runs stack-ensure.cmd with no window (style 0 = hidden).
' The Windows task RaffleTanawStack calls this file through wscript.exe,
' so no cmd or PowerShell window shows up.
Set sh = CreateObject("WScript.Shell")
root = Left(WScript.ScriptFullName, InStrRev(WScript.ScriptFullName, "\"))
target = Chr(34) & root & "stack-ensure.cmd" & Chr(34)
sh.Run target, 0, False
