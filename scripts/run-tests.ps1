@echo off
REM run-tests.ps1 - Run Playwright tests (PowerShell version)

Write-Host "================================" -ForegroundColor Green
Write-Host "Running Playwright Tests" -ForegroundColor Green
Write-Host "================================" -ForegroundColor Green
Write-Host ""

Write-Host "Available test commands:" -ForegroundColor Blue
Write-Host "  1. npm test              - Run all tests"
Write-Host "  2. npm run test:ui       - Run tests with UI"
Write-Host "  3. npm run test:headed   - Run tests in headed mode"
Write-Host "  4. npm run test:debug    - Run tests in debug mode"
Write-Host ""

# Parse command line arguments
if ($args[0] -eq "ui") {
    Write-Host "Running tests with UI..." -ForegroundColor Green
    npm run test:ui
} elseif ($args[0] -eq "headed") {
    Write-Host "Running tests in headed mode..." -ForegroundColor Green
    npm run test:headed
} elseif ($args[0] -eq "debug") {
    Write-Host "Running tests in debug mode..." -ForegroundColor Green
    npm run test:debug
} else {
    Write-Host "Running all tests..." -ForegroundColor Green
    npm test
}

Write-Host "Tests completed!" -ForegroundColor Green
Write-Host "View reports in: playwright-report/" -ForegroundColor Blue
