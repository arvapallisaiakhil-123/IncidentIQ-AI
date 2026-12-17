$ErrorActionPreference = "Stop"
$Root = Split-Path -Parent $MyInvocation.MyCommand.Path
$BackendDir = Join-Path $Root "backend"
$FrontendDir = Join-Path $Root "frontend"
$HindsightExe = Join-Path $Root "hindsight_venv\Scripts\hindsight-api.exe"
$PidFile = Join-Path $Root ".incidentiq.pids.json"

if (-not (Test-Path $BackendDir) -or -not (Test-Path $FrontendDir)) {
    Write-Error "Backend or Frontend directory not found under $Root"
    exit 1
}

$UvicornExe = Join-Path $BackendDir ".venv\Scripts\uvicorn.exe"
if (-not (Test-Path $UvicornExe)) {
    Write-Error "Python virtual environment not found at $UvicornExe"
    exit 1
}

if (-not (Get-Command node -ErrorAction SilentlyContinue)) {
    Write-Error "Node.js is not installed or not in PATH."
    exit 1
}

if (Test-Path $PidFile) {
    Write-Host "Existing PID file found. Run .\stop.ps1 first if servers are already running." -ForegroundColor Yellow
}

# 1. Ensure Ollama is running on 127.0.0.1:11434
$OllamaReady = $false
try {
    Invoke-RestMethod -Uri "http://127.0.0.1:11434/api/tags" -TimeoutSec 2 | Out-Null
    $OllamaReady = $true
    Write-Host "Ollama: Ready at http://127.0.0.1:11434" -ForegroundColor Green
} catch {
    $OllamaBin = if (Get-Command ollama -ErrorAction SilentlyContinue) { "ollama" } else { "$env:LOCALAPPDATA\Programs\Ollama\ollama.exe" }
    if (Test-Path $OllamaBin) {
        Write-Host "Starting Ollama server..." -ForegroundColor Cyan
        Start-Process -FilePath $OllamaBin -ArgumentList "serve" -WindowStyle Hidden
        Start-Sleep -Seconds 3
        try {
            Invoke-RestMethod -Uri "http://127.0.0.1:11434/api/tags" -TimeoutSec 3 | Out-Null
            $OllamaReady = $true
            Write-Host "Ollama: Started" -ForegroundColor Green
        } catch {
            Write-Host "Ollama: Still starting (local LLM may take a moment)" -ForegroundColor Yellow
        }
    } else {
        Write-Host "Ollama: Not found (deterministic fallback will be used)" -ForegroundColor Yellow
    }
}

# 2. Start Native Hindsight API on 127.0.0.1:8888 with Ollama env vars
$HindsightProcId = $null
if (Test-Path $HindsightExe) {
    try {
        Invoke-RestMethod -Uri "http://127.0.0.1:8888/health" -TimeoutSec 2 | Out-Null
        Write-Host "Hindsight: Already running at http://127.0.0.1:8888" -ForegroundColor Green
    } catch {
        Write-Host "Starting Native Hindsight API on http://127.0.0.1:8888 (Ollama/llama3.2:latest)..." -ForegroundColor Cyan
        $env:HINDSIGHT_API_LLM_PROVIDER = "ollama"
        $env:HINDSIGHT_API_LLM_MODEL = "llama3.2:latest"
        $env:HINDSIGHT_API_LLM_BASE_URL = "http://127.0.0.1:11434/v1"
        $env:HINDSIGHT_API_LLM_API_KEY = "ollama"
        $HindsightProc = Start-Process -FilePath $HindsightExe -ArgumentList "--host 127.0.0.1 --port 8888" -WorkingDirectory $Root -PassThru -WindowStyle Hidden
        $HindsightProcId = $HindsightProc.Id
    }
} else {
    Write-Host "Hindsight executable not found at $HindsightExe" -ForegroundColor Yellow
}

# 3. Start FastAPI Backend on 127.0.0.1:8000
Write-Host "Starting IncidentIQ AI Backend on http://127.0.0.1:8000 ..." -ForegroundColor Cyan
$BackendProc = Start-Process -FilePath $UvicornExe -ArgumentList "app.main:app --host 127.0.0.1 --port 8000" -WorkingDirectory $BackendDir -PassThru -WindowStyle Hidden

# 4. Start React Frontend on localhost:5173
Write-Host "Starting IncidentIQ AI Frontend on http://localhost:5173 ..." -ForegroundColor Cyan
$FrontendProc = Start-Process -FilePath "cmd.exe" -ArgumentList "/c npm run dev" -WorkingDirectory $FrontendDir -PassThru -WindowStyle Hidden

@{
    hindsight_pid = $HindsightProcId
    backend_pid = $BackendProc.Id
    frontend_pid = $FrontendProc.Id
} | ConvertTo-Json | Set-Content -Path $PidFile -Encoding UTF8

Start-Sleep -Seconds 3
try {
    $health = Invoke-RestMethod -Uri "http://127.0.0.1:8000/api/health" -TimeoutSec 5
    Write-Host "Backend Health: $($health.status) ($($health.phase))" -ForegroundColor Green
} catch {
    Write-Host "Backend is still starting up..." -ForegroundColor Yellow
}

Start-Process "http://localhost:5173"
Write-Host "IncidentIQ AI launched. Run .\stop.ps1 to stop application processes." -ForegroundColor Green
