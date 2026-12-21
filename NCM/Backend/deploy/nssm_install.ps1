param(
    [string]$PythonExe = "python.exe",
    [string]$NssmExe = "nssm.exe"
)

$ErrorActionPreference = "Stop"

$BackendDir = Split-Path -Parent $PSScriptRoot
$LogDir = Join-Path $BackendDir "logs"
$PortCheckScript = Join-Path $PSScriptRoot "check_port.ps1"

# Read NCM_PORT from environment or .env (must be 8007)
$NcmPort = if ($env:NCM_PORT) { [int]$env:NCM_PORT } else { 8007 }
$EnvFile = Join-Path $BackendDir ".env"
if (Test-Path $EnvFile) {
    $Match = Select-String -Path $EnvFile -Pattern "^\s*NCM_PORT\s*=\s*(\d+)" | Select-Object -First 1
    if ($Match) {
        $NcmPort = [int]$Match.Matches[0].Groups[1].Value
    }
}
if ($NcmPort -ne 8007) {
    throw "Refusing to install NSSM service: NCM_PORT must be 8007 (found $NcmPort)."
}

# Verify port 8007 is free before registering/starting
& $PortCheckScript -Port $NcmPort
if ($LASTEXITCODE -ne 0) {
    throw "Port check failed for port $NcmPort."
}

New-Item -ItemType Directory -Path $LogDir -Force | Out-Null

# 1. KSPG_NCM_Backend (Waitress bound to 127.0.0.1:8007 behind IIS)
$BackendSvc = "KSPG_NCM_Backend"
& $NssmExe stop $BackendSvc 2>$null
& $NssmExe remove $BackendSvc confirm 2>$null
& $NssmExe install $BackendSvc $PythonExe "-m waitress --listen=127.0.0.1:$NcmPort --threads=8 config.wsgi:application"
& $NssmExe set $BackendSvc AppDirectory $BackendDir
& $NssmExe set $BackendSvc Start SERVICE_AUTO_START
& $NssmExe set $BackendSvc AppStdout (Join-Path $LogDir "ncm_backend_stdout.log")
& $NssmExe set $BackendSvc AppStderr (Join-Path $LogDir "ncm_backend_stderr.log")
& $NssmExe set $BackendSvc AppRotateFiles 1
& $NssmExe set $BackendSvc AppRotateBytes 10485760

# 2. KSPG_NCM_SLA_Monitor (60s ageing SLA evaluator)
$MonitorSvc = "KSPG_NCM_SLA_Monitor"
& $NssmExe stop $MonitorSvc 2>$null
& $NssmExe remove $MonitorSvc confirm 2>$null
& $NssmExe install $MonitorSvc $PythonExe "manage.py run_sla_monitor --interval 60"
& $NssmExe set $MonitorSvc AppDirectory $BackendDir
& $NssmExe set $MonitorSvc Start SERVICE_AUTO_START
& $NssmExe set $MonitorSvc AppStdout (Join-Path $LogDir "ncm_sla_monitor_stdout.log")
& $NssmExe set $MonitorSvc AppStderr (Join-Path $LogDir "ncm_sla_monitor_stderr.log")
& $NssmExe set $MonitorSvc AppRotateFiles 1
& $NssmExe set $MonitorSvc AppRotateBytes 10485760

& $NssmExe start $BackendSvc
& $NssmExe start $MonitorSvc

Write-Host "Installed and started $BackendSvc (127.0.0.1:$NcmPort) and $MonitorSvc."
