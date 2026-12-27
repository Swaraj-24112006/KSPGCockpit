param(
    [string]$TaskName = 'FiveS-Maintenance-10Min',
    [switch]$WhatIf
)

$ErrorActionPreference = 'Stop'
$runnerScript = Join-Path $PSScriptRoot 'run_scheduled_jobs.ps1'
$cmd = "powershell.exe -NoProfile -ExecutionPolicy Bypass -WindowStyle Hidden -File `"$runnerScript`""

if ($WhatIf) {
    Write-Host "Planned Task Scheduler registration:"
    Write-Host "  TaskName : $TaskName"
    Write-Host "  Schedule : Every 10 minutes"
    Write-Host "  Command  : $cmd"
    exit 0
}

schtasks /Create /TN $TaskName /SC MINUTE /MO 10 /TR $cmd /F
if ($LASTEXITCODE -ne 0) {
    exit $LASTEXITCODE
}
Write-Host "Registered scheduled task '$TaskName' cleanly."
