$Root = Split-Path -Parent $MyInvocation.MyCommand.Path
$PidFile = Join-Path $Root ".incidentiq.pids.json"

if (-not (Test-Path $PidFile)) {
    Write-Host "No running IncidentIQ AI PID file found." -ForegroundColor Yellow
    exit 0
}

$pids = Get-Content $PidFile | ConvertFrom-Json
foreach ($procId in @($pids.hindsight_pid, $pids.backend_pid, $pids.frontend_pid)) {
    if ($procId) {
        try {
            Stop-Process -Id $procId -Force -ErrorAction SilentlyContinue
            Write-Host "Stopped process ID $procId" -ForegroundColor Green
        } catch {
            Write-Host "Process ID $procId already stopped." -ForegroundColor DarkGray
        }
    }
}

Remove-Item $PidFile -Force -ErrorAction SilentlyContinue
Write-Host "IncidentIQ AI stopped." -ForegroundColor Cyan
