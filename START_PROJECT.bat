@echo off
setlocal
set "LINHUNG_START_FILE=%~f0"
powershell.exe -NoLogo -NoProfile -ExecutionPolicy Bypass -Command "$f=$env:LINHUNG_START_FILE; $s=[IO.File]::ReadAllText($f); $m='# === POWERSHELL BODY ==='; & ([ScriptBlock]::Create($s.Substring($s.LastIndexOf($m)+$m.Length)))"
set "RC=%ERRORLEVEL%"
if not "%RC%"=="0" (
    echo.
    echo Startup failed. See the error above.
    pause
)
exit /b %RC%
# === POWERSHELL BODY ===
$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent $env:LINHUNG_START_FILE
$front = Join-Path $root 'frontend'
$children = New-Object 'System.Collections.Generic.List[System.Diagnostics.Process]'
$logDir = Join-Path $env:TEMP ('LinhUng-start-' + (Get-Date -Format 'yyyyMMdd-HHmmss-fff'))
$exitCode = 0

function Step([string]$message) {
    Write-Host "`n$message" -ForegroundColor Cyan
}
function Test-Docker {
    $previous = $ErrorActionPreference
    try {
        $ErrorActionPreference = 'Continue'
        & docker.exe info --format '{{.ServerVersion}}' 2>$null | Out-Null
        return ($LASTEXITCODE -eq 0)
    } finally { $ErrorActionPreference = $previous }
}
function Test-Http([string]$url, [bool]$health = $false) {
    try {
        $r = Invoke-WebRequest -Uri $url -UseBasicParsing -TimeoutSec 8 -ErrorAction Stop
        if ($health) { return (($r.Content | ConvertFrom-Json).ok -eq $true) }
        return ($r.StatusCode -eq 200)
    } catch { return $false }
}
function Start-Logged([string]$exe, [string]$arguments, [string]$workingDir, [string]$name) {
    $out = Join-Path $logDir "$name.out.log"
    $err = Join-Path $logDir "$name.err.log"
    $p = Start-Process -FilePath $exe -ArgumentList $arguments -WorkingDirectory $workingDir -NoNewWindow -RedirectStandardOutput $out -RedirectStandardError $err -PassThru
    $children.Add($p)
    return $p
}
function Wait-Http([string]$url, [int]$seconds, [bool]$health, $process, [string]$label) {
    $deadline = (Get-Date).AddSeconds($seconds)
    do {
        if ($null -ne $process -and $process.HasExited) { throw "$label exited. Check its log in $logDir" }
        if (Test-Http $url $health) { return }
        Start-Sleep -Seconds 2
    } while ((Get-Date) -lt $deadline)
    throw "$label did not respond: $url. Check Docker, network or the logs in $logDir"
}
function Get-LanIp {
    $ip = Get-NetIPAddress -AddressFamily IPv4 -ErrorAction SilentlyContinue |
        Where-Object { $_.IPAddress -notlike '127.*' -and $_.IPAddress -notlike '169.254*' -and $_.PrefixOrigin -ne 'WellKnown' } |
        Select-Object -First 1
    if ($ip) { return $ip.IPAddress }
    return '127.0.0.1'
}
function Start-Tunnel([int]$port, [string]$name, [string]$testPath, [bool]$health) {
    $p = Start-Logged $cloudflared "tunnel --protocol http2 --url http://127.0.0.1:$port" $root $name
    $deadline = (Get-Date).AddSeconds(90)
    $url = $null
    do {
        if ($p.HasExited) { throw "$name exited. Check its log in $logDir" }
        foreach ($suffix in @('out', 'err')) {
            $file = Join-Path $logDir "$name.$suffix.log"
            $content = Get-Content -LiteralPath $file -Raw -ErrorAction SilentlyContinue
            if ($content -match 'https://[a-z0-9-]+\.trycloudflare\.com') { $url = $Matches[0]; break }
        }
        if ($url) { break }
        Start-Sleep -Seconds 1
    } while ((Get-Date) -lt $deadline)
    if (-not $url) { throw "No public URL received for $name. Check $logDir" }
    Write-Host "URL: $url"
    Wait-Http ($url + $testPath) 120 $health $p $name
    return $url
}

try {
    Write-Host 'LINH UNG - AUTOMATIC STARTUP' -ForegroundColor Green
    if (-not (Test-Path -LiteralPath (Join-Path $root 'docker-compose.yml') -PathType Leaf) -or -not (Test-Path -LiteralPath (Join-Path $front 'package.json') -PathType Leaf)) {
        throw 'Put START_PROJECT.bat next to docker-compose.yml (not inside frontend).'
    }
    if (-not (Test-Path -LiteralPath (Join-Path $root '.env') -PathType Leaf)) { throw 'Missing root .env. Restore your working Docker configuration first.' }
    if (-not (Test-Path -LiteralPath (Join-Path $front 'node_modules\.bin\expo.cmd') -PathType Leaf)) { throw 'Frontend dependencies missing. Run npm.cmd install inside frontend first.' }
    $null = Get-Command docker.exe -ErrorAction Stop
    $null = Get-Command npm.cmd -ErrorAction Stop
    $cloudflared = (Get-Command cloudflared.exe -ErrorAction Stop).Source
    $portUsed = Get-NetTCPConnection -LocalPort 8081 -State Listen -ErrorAction SilentlyContinue
    if ($portUsed) { throw 'Port 8081 is busy. Stop the old Expo terminal (Ctrl+C), then run this file again.' }
    $null = New-Item -ItemType Directory -Path $logDir -Force
    Write-Host "Logs: $logDir"
    Set-Location -LiteralPath $root
    [Net.ServicePointManager]::SecurityProtocol = [Net.ServicePointManager]::SecurityProtocol -bor [Net.SecurityProtocolType]::Tls12

    Step '[1/5] Starting Docker Desktop and backend...'
    if (-not (Test-Docker)) {
        $desktop = Join-Path $env:ProgramFiles 'Docker\Docker\Docker Desktop.exe'
        if (-not (Test-Path -LiteralPath $desktop)) { throw 'Start Docker Desktop manually, then run this file again.' }
        Start-Process -FilePath $desktop
        $deadline = (Get-Date).AddSeconds(180)
        do {
            Start-Sleep -Seconds 3
            if (Test-Docker) { break }
        } while ((Get-Date) -lt $deadline)
        if (-not (Test-Docker)) { throw 'Docker engine is not ready. Open Docker Desktop and check its status.' }
    }
    & docker.exe compose up -d
    if ($LASTEXITCODE -ne 0) { throw 'docker compose up -d failed. Check the Docker output above.' }
    Wait-Http 'http://127.0.0.1:3001/api/health' 90 $true $null 'Local API'

    Step '[2/5] Starting public API tunnel...'
    $api = $null
    try { $api = Start-Tunnel 3001 'api-tunnel' '/api/health' $true }
    catch {
        # Cloudflare gioi han quick tunnel (429) -> van chay duoc trong LAN.
        Write-Host "Khong tao duoc tunnel API: $($_.Exception.Message)" -ForegroundColor Yellow
    }
    if (-not $api) {
        $api = 'http://' + (Get-LanIp) + ':3001'
        Write-Host "Chay o che do LAN: $api" -ForegroundColor Yellow
    }

    Step '[3/5] Updating frontend/.env and starting Expo...'
    $envPath = Join-Path $front '.env'
    $lines = @()
    if (Test-Path -LiteralPath $envPath) {
        $lines = @([IO.File]::ReadAllLines($envPath) | Where-Object { $_ -notmatch '^\s*(?:export\s+)?EXPO_PUBLIC_API_URL\s*=' })
    }
    $lines += "EXPO_PUBLIC_API_URL=$api"
    [IO.File]::WriteAllLines($envPath, [string[]]$lines, (New-Object System.Text.UTF8Encoding($false)))
    $env:EXPO_PUBLIC_API_URL = $api
    $env:CI = '1'
    $expo = Start-Logged $env:ComSpec '/d /c npm.cmd start -- --web --clear --port 8081' $front 'expo-web'
    Wait-Http 'http://127.0.0.1:8081/admin/login' 180 $false $expo 'Expo Web'

    Step '[4/5] Starting public website tunnel...'
    $web = $null
    try { $web = Start-Tunnel 8081 'web-tunnel' '/user' $false }
    catch {
        Write-Host "Khong tao duoc tunnel web: $($_.Exception.Message)" -ForegroundColor Yellow
    }
    if ($web) { $userUrl = "$web/user" }
    else { $userUrl = 'http://' + (Get-LanIp) + ':8081/user' }

    Step '[5/5] Ready - opening Admin...'
    Write-Host "API : $api" -ForegroundColor Green
    Write-Host "USER: $userUrl" -ForegroundColor Green
    Write-Host "ADMIN: http://localhost:8081/admin/login"
    try { Set-Clipboard -Value $userUrl; Write-Host 'USER URL copied. Paste it into the QR field (Ctrl+V).' } catch { Write-Host 'Copy the USER URL above into the QR field.' }
    Start-Process 'http://localhost:8081/admin/login'
    Write-Host 'Keep this window open. Press Enter here to stop Expo and both tunnels.' -ForegroundColor Yellow
    Write-Host 'Docker and database will stay running. Do not use the demo admin password on a public site.'
    $null = Read-Host 'Press Enter to STOP'
} catch {
    $exitCode = 1
    Write-Host "`nERROR: $($_.Exception.Message)" -ForegroundColor Red
    Write-Host "Logs: $logDir"
} finally {
    foreach ($p in $children) {
        try {
            if (-not $p.HasExited) { & taskkill.exe /PID $p.Id /T /F 2>$null | Out-Null }
        } catch {}
    }
    Write-Host 'Startup processes stopped. Docker data was not deleted.'
}
exit $exitCode
