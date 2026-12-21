param(
    [int]$Port = 0
)

$ErrorActionPreference = "Stop"

$BackendDir = Split-Path -Parent $PSScriptRoot
$EnvFile = Join-Path $BackendDir ".env"

if ($Port -le 0) {
    if ($env:NCM_PORT) {
        $Port = [int]$env:NCM_PORT
    } elseif (Test-Path $EnvFile) {
        $Match = Select-String -Path $EnvFile -Pattern "^\s*NCM_PORT\s*=\s*(\d+)" | Select-Object -First 1
        if ($Match) {
            $Port = [int]$Match.Matches[0].Groups[1].Value
        }
    }
}

if ($Port -le 0) {
    $Port = 8007
}

if ($Port -ne 8007) {
    Write-Error "NCM backend must run on port 8007 only (configured NCM_PORT=$Port)."
    exit 1
}

try {
    $Listeners = [System.Net.NetworkInformation.IPGlobalProperties]::GetIPGlobalProperties().GetActiveTcpListeners()
    if ($Listeners | Where-Object { $_.Port -eq $Port }) {
        Write-Error "PORT CONFLICT: Port $Port is already in use. Stop the conflicting process before starting KSPG_NCM_Backend."
        exit 1
    }
} catch {
    # Restricted environments may block global listener enumeration; TcpListener bind check below still enforces availability.
}

try {
    $Listener = [System.Net.Sockets.TcpListener]::new([System.Net.IPAddress]::Loopback, $Port)
    $Listener.ExclusiveAddressUse = $true
    $Listener.Start()
    $Listener.Stop()
} catch {
    Write-Error "PORT CONFLICT: Unable to bind 127.0.0.1:$Port - $($_.Exception.Message)"
    exit 1
}

Write-Host "OK: 127.0.0.1:$Port is available for KSPG_NCM_Backend."
exit 0
