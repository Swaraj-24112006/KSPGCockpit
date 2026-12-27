param(
    [switch]$WithPurge = $true
)

$ErrorActionPreference = 'Stop'
$backendDir = Split-Path -Parent $PSScriptRoot
$venvPython = Join-Path $backendDir '.venv\Scripts\python.exe'
$pythonExe = if (Test-Path $venvPython) { $venvPython } else { 'python' }
$managePy = Join-Path $backendDir 'manage.py'

Set-Location $backendDir
if ($WithPurge) {
    & $pythonExe $managePy run_five_s_jobs --with-purge
} else {
    & $pythonExe $managePy run_five_s_jobs
}
if ($LASTEXITCODE -ne 0) {
    exit $LASTEXITCODE
}
