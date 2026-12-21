param(
    [string]$BackupDir = "C:\Backups\ncm_db",
    [int]$RetentionDays = 14
)

$ErrorActionPreference = "Stop"

$BackendDir = Split-Path -Parent $PSScriptRoot
$EnvFile = Join-Path $BackendDir ".env"

function Get-EnvVal([string]$Key, [string]$Default) {
    $envVal = [Environment]::GetEnvironmentVariable($Key)
    if ($envVal) { return $envVal }
    if (Test-Path $EnvFile) {
        $m = Select-String -Path $EnvFile -Pattern "^\s*$Key\s*=\s*(.+)$" | Select-Object -First 1
        if ($m) { return $m.Matches[0].Groups[1].Value.Trim() }
    }
    return $Default
}

$DbName = Get-EnvVal "DB_NAME" "ncm_db"
$DbUser = Get-EnvVal "DB_USER" "ncm_user"
$DbHost = Get-EnvVal "DB_HOST" "localhost"
$DbPort = Get-EnvVal "DB_PORT" "5432"
$DbPassword = Get-EnvVal "DB_PASSWORD" ""

New-Item -ItemType Directory -Path $BackupDir -Force | Out-Null

$Timestamp = Get-Date -Format "yyyyMMdd_HHmmss"
$DumpFile = Join-Path $BackupDir "${DbName}_${Timestamp}.dump"

$env:PGPASSWORD = $DbPassword
try {
    & pg_dump --host=$DbHost --port=$DbPort --username=$DbUser --format=custom --no-owner --file="$DumpFile" $DbName
    if ($LASTEXITCODE -ne 0) {
        throw "pg_dump failed with exit code $LASTEXITCODE"
    }
} finally {
    Remove-Item Env:PGPASSWORD -ErrorAction SilentlyContinue
}

$Hash = (Get-FileHash -Path $DumpFile -Algorithm SHA256).Hash
Set-Content -Path "$DumpFile.sha256" -Value "$Hash  $(Split-Path -Leaf $DumpFile)"

# Retention cleanup
$Cutoff = (Get-Date).AddDays(-$RetentionDays)
Get-ChildItem -Path $BackupDir -Filter "${DbName}_*.dump*" |
    Where-Object { $_.LastWriteTime -lt $Cutoff } |
    Remove-Item -Force

Write-Host "Backup complete: $DumpFile (SHA256: $Hash)"
