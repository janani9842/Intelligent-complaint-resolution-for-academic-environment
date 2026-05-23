# start-all.ps1 - SmartResolve AI (sem 6 FSD) Launcher

Write-Host "Initializing SmartResolve AI (Unique Version)..." -ForegroundColor Cyan

# Set location to the script's directory to avoid relative path issues
Set-Location $PSScriptRoot

# 1. Start Backend Server (Node/Express/MongoDB)
Write-Host "Firing up Backend Server on http://localhost:5000..." -ForegroundColor Green
Start-Process powershell -ArgumentList "-NoExit", "-Command", "Set-Location '$PSScriptRoot\server'; npm start" -WindowStyle Normal

# 2. Start Frontend Client (Vite/React)
Write-Host "Igniting Frontend UI on http://localhost:5173..." -ForegroundColor Green
Start-Process powershell -ArgumentList "-NoExit", "-Command", "Set-Location '$PSScriptRoot\client'; npm run dev" -WindowStyle Normal

Write-Host "All systems operational! The Dashboards are coming online." -ForegroundColor Yellow
