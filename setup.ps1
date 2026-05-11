# 🚀 NeuralChat — Quick Setup Script (Windows PowerShell)
# Run this file once to set up the entire environment.
# Usage: Right-click → "Run with PowerShell"  OR  open terminal and run:
#        powershell -ExecutionPolicy Bypass -File setup.ps1

Write-Host ""
Write-Host "========================================" -ForegroundColor Cyan
Write-Host "  NeuralChat — DialoGPT Chatbot Setup  " -ForegroundColor Cyan
Write-Host "========================================" -ForegroundColor Cyan
Write-Host ""

# 1. Check Python
try {
    $pyVersion = python --version 2>&1
    Write-Host "[OK] Python found: $pyVersion" -ForegroundColor Green
} catch {
    Write-Host "[ERROR] Python not found. Please install Python 3.9+ from https://python.org" -ForegroundColor Red
    exit 1
}

# 2. Create virtual environment
if (-not (Test-Path "venv")) {
    Write-Host "[...] Creating virtual environment..." -ForegroundColor Yellow
    python -m venv venv
    Write-Host "[OK] Virtual environment created." -ForegroundColor Green
} else {
    Write-Host "[OK] Virtual environment already exists." -ForegroundColor Green
}

# 3. Activate venv and install dependencies
Write-Host "[...] Installing dependencies (this may take a few minutes)..." -ForegroundColor Yellow
& .\venv\Scripts\pip install -r requirements.txt

Write-Host ""
Write-Host "[OK] All dependencies installed!" -ForegroundColor Green
Write-Host ""
Write-Host "========================================" -ForegroundColor Cyan
Write-Host "  To START the chatbot:" -ForegroundColor Cyan
Write-Host "  1. .\venv\Scripts\activate" -ForegroundColor White
Write-Host "  2. python app.py" -ForegroundColor White
Write-Host "  3. Open http://127.0.0.1:5000" -ForegroundColor White
Write-Host "========================================" -ForegroundColor Cyan
Write-Host ""
