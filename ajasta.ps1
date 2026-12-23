# Lisää Windowsiin ajastetun tehtävän, joka julkaisee sarjataulukon
# pelipäivää seuraavana aamuna klo 8. Jos kone on silloin kiinni tai levossa,
# tehtävä ajetaan, kun kone on taas käytössä ja olet kirjautuneena.
# Poisto: Unregister-ScheduledTask -TaskName Sarjataulukko
$ErrorActionPreference = 'Stop'
$node = (Get-Command node.exe).Source

# conhost --headless ajaa skriptin ilman ruudulla välähtävää ikkunaa.
$action = New-ScheduledTaskAction -Execute "$env:SystemRoot\System32\conhost.exe" `
    -Argument "--headless `"$node`" `"$PSScriptRoot\publish.mjs`"" -WorkingDirectory $PSScriptRoot

# Tehtävä käynnistyy joka aamu, mutta skripti hakee tulokset vain pelipäivän jälkeen.
$trigger = New-ScheduledTaskTrigger -Daily -At '08:00'

$settings = New-ScheduledTaskSettingsSet -StartWhenAvailable `
    -AllowStartIfOnBatteries -DontStopIfGoingOnBatteries `
    -ExecutionTimeLimit (New-TimeSpan -Minutes 15) -MultipleInstances IgnoreNew

$user = [Security.Principal.WindowsIdentity]::GetCurrent().Name
$principal = New-ScheduledTaskPrincipal -UserId $user -LogonType Interactive -RunLevel Limited

Register-ScheduledTask -TaskName 'Sarjataulukko' -Action $action -Trigger $trigger `
    -Settings $settings -Principal $principal -Force `
    -Description 'Hakee jääkiekkotulokset ja julkaisee sarjataulukon GitHub Pagesiin.' | Out-Null
Get-ScheduledTask -TaskName 'Sarjataulukko' | Get-ScheduledTaskInfo |
    Select-Object TaskName, NextRunTime
