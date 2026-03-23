param(
    [ValidateSet('menu', 'web', 'mobile', 'stop')]
    [string]$Mode = 'menu'
)

$workspace = Split-Path -Parent $MyInvocation.MyCommand.Path
$backendDir = Join-Path $workspace 'expense-tracker-backend'
$uiDir = Join-Path $workspace 'expense-tracker-ui'
$mobileDir = Join-Path $workspace 'expense-tracker-mobile'
$managedTitles = @('Expense Backend', 'Expense UI Server', 'Expense Mobile')

function Open-NewTerminal {
    param(
        [string]$Title,
        [string]$Command
    )

    $escapedCommand = $Command.Replace('"', '`"')
    Start-Process -FilePath 'powershell.exe' -ArgumentList '-NoExit', '-Command', "`$Host.UI.RawUI.WindowTitle = '$Title'; $escapedCommand" | Out-Null
}

function Start-Backend {
    Open-NewTerminal -Title 'Expense Backend' -Command "Set-Location '$backendDir'; mvn spring-boot:run"
}

function Start-WebUi {
    $uiCommand = "Set-Location '$uiDir'; " +
        "if (Get-Command py -ErrorAction SilentlyContinue) { py -m http.server 5500 } " +
        "elseif (Get-Command python -ErrorAction SilentlyContinue) { python -m http.server 5500 } " +
        "else { npx --yes http-server . -p 5500 -c-1 }"

    Open-NewTerminal -Title 'Expense UI Server' -Command $uiCommand
}

function Open-WebApp {
    Start-Sleep -Seconds 2
    $stamp = [DateTimeOffset]::UtcNow.ToUnixTimeSeconds()
    Start-Process "http://localhost:5500/index.html?cb=$stamp"
}

function Start-Mobile {
    Open-NewTerminal -Title 'Expense Mobile' -Command "Set-Location '$mobileDir'; npm run sync; npm run open:android"
}

function Run-WebMode {
    Start-Backend
    Start-WebUi
    Open-WebApp
    Write-Host 'Web mode started.' -ForegroundColor Green
    Write-Host 'Browser: http://localhost:5500' -ForegroundColor Green
}

function Run-MobileMode {
    Start-Backend
    Start-Mobile
    Write-Host 'Mobile mode started.' -ForegroundColor Green
    Write-Host 'In app Settings, set Backend host to 10.0.2.2 for emulator.' -ForegroundColor Yellow
}

function Stop-AppTerminals {
    $stoppedCount = 0

    Get-Process -Name powershell,pwsh -ErrorAction SilentlyContinue |
        Where-Object { $_.MainWindowTitle -and ($managedTitles -contains $_.MainWindowTitle) } |
        ForEach-Object {
            try {
                Stop-Process -Id $_.Id -Force -ErrorAction Stop
                $stoppedCount++
            }
            catch {
                Write-Host "Could not stop process $($_.Id): $($_.Exception.Message)" -ForegroundColor Yellow
            }
        }

    if ($stoppedCount -gt 0) {
        Write-Host "Stopped $stoppedCount app terminal(s)." -ForegroundColor Green
    }
    else {
        Write-Host 'No managed app terminals were running.' -ForegroundColor Yellow
    }
}

switch ($Mode) {
    'web' {
        Run-WebMode
        exit 0
    }
    'mobile' {
        Run-MobileMode
        exit 0
    }
    'stop' {
        Stop-AppTerminals
        exit 0
    }
    default {
        Write-Host ''
        Write-Host 'Choose mode:' -ForegroundColor Cyan
        Write-Host '1. Web/Desktop (browser + backend)'
        Write-Host '2. Mobile (Android + backend)'
        Write-Host '3. Stop app terminals'
        Write-Host ''

        $choice = Read-Host 'Enter 1, 2, or 3'

        if ($choice -eq '1') {
            Run-WebMode
        }
        elseif ($choice -eq '2') {
            Run-MobileMode
        }
        elseif ($choice -eq '3') {
            Stop-AppTerminals
        }
        else {
            Write-Host 'Invalid selection. Nothing started.' -ForegroundColor Red
            exit 1
        }
    }
}
