# Lisää Windowsiin ajastetun tehtävän, joka julkaisee sarjataulukon
# 10 minuutin välein klo 7-24, kun olet kirjautuneena koneelle.
# Poisto: Unregister-ScheduledTask -TaskName Sarjataulukko
$ErrorActionPreference = 'Stop'
$node = (Get-Command node.exe).Source

# conhost --headless ajaa skriptin ilman ruudulla välähtävää ikkunaa.
$action = New-ScheduledTaskAction -Execute "$env:SystemRoot\System32\conhost.exe" `
    -Argument "--headless `"$node`" `"$PSScriptRoot\publish.mjs`"" -WorkingDirectory $PSScriptRoot

$trigger = New-ScheduledTaskTrigger -Daily -At '07:04'
$trigger.Repetition = (New-ScheduledTaskTrigger -Once -At '07:04' `
    -RepetitionInterval (New-TimeSpan -Minutes 10) `
    -RepetitionDuration (New-TimeSpan -Hours 16 -Minutes 55)).Repetition

$settings = New-ScheduledTaskSettingsSet -StartWhenAvailable -RunOnlyIfNetworkAvailable `
    -AllowStartIfOnBatteries -DontStopIfGoingOnBatteries `
    -ExecutionTimeLimit (New-TimeSpan -Minutes 5) -MultipleInstances IgnoreNew

$user = [Security.Principal.WindowsIdentity]::GetCurrent().Name
$principal = New-ScheduledTaskPrincipal -UserId $user -LogonType Interactive -RunLevel Limited

Register-ScheduledTask -TaskName 'Sarjataulukko' -Action $action -Trigger $trigger `
    -Settings $settings -Principal $principal -Force `
    -Description 'Hakee jääkiekkotulokset ja julkaisee sarjataulukon GitHub Pagesiin.' | Out-Null
Get-ScheduledTask -TaskName 'Sarjataulukko' | Get-ScheduledTaskInfo |
    Select-Object TaskName, NextRunTime
