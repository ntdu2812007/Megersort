# Script PowerShell tự động biên dịch, chạy thí nghiệm và ghi kết quả ra results.csv
$ErrorActionPreference = "Stop"
[Console]::OutputEncoding = [System.Text.Encoding]::UTF8

Write-Host "=======================================================================" -ForegroundColor Cyan
Write-Host "   CHƯƠNG TRÌNH THỰC NGHIỆM MERGESORT CUTOFF (ALGORITHM ANALYSIS 1.3)  " -ForegroundColor Cyan
Write-Host "=======================================================================" -ForegroundColor Cyan
Write-Host ""

$javac = Get-Command javac -ErrorAction SilentlyContinue

if (-not $javac) {
    Write-Host "[THÔNG BÁO] Không tìm thấy 'javac' trong PATH hệ thống." -ForegroundColor Yellow
    Write-Host "Đang tự động chuyển sang runner Node.js để chạy thí nghiệm trên máy..." -ForegroundColor Green
    if (Get-Command node -ErrorAction SilentlyContinue) {
        node run_experiment.js
        exit 0
    } else {
        Write-Host "[LỖI] Cần cài đặt JDK hoặc Node.js để thực thi thí nghiệm." -ForegroundColor Red
        exit 1
    }
}

Write-Host "[1/2] Đang biên dịch Merge.java và MergeSortExperiment.java..." -ForegroundColor Yellow
javac -encoding UTF-8 Merge.java MergeSortExperiment.java

Write-Host "[2/2] Đang chạy thí nghiệm và ghi kết quả ra results.csv..." -ForegroundColor Yellow
java MergeSortExperiment results.csv

Write-Host ""
Write-Host "=======================================================================" -ForegroundColor Cyan
Write-Host "   ĐÃ HOÀN TẤT! Kết quả được lưu tại results.csv" -ForegroundColor Green
Write-Host "=======================================================================" -ForegroundColor Cyan
