$ErrorActionPreference = "Stop"
$pgBin = "C:\Users\CAD4\.postgres16\pgsql\bin"
$pgData = "C:\Users\CAD4\.postgres16\data"
$pgLog = "C:\Users\CAD4\.postgres16\pg.log"

$pgRunning = Get-NetTCPConnection -LocalPort 5432 -State Listen -ErrorAction SilentlyContinue
if (-not $pgRunning) {
  Write-Host "Starting PostgreSQL 16 on port 5432..."
  & "$pgBin\pg_ctl.exe" -D $pgData -l $pgLog -o "-p 5432" start
} else {
  Write-Host "PostgreSQL 16 already listening on port 5432."
}

Set-Location $PSScriptRoot
Write-Host "Starting MPR Portal on http://localhost:3000 ..."
npm run start
