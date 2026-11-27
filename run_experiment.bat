@echo off
chcp 65001 > nul
echo =======================================================================
echo   CHƯƠNG TRÌNH THỰC NGHIỆM MERGESORT CUTOFF (ALGORITHM ANALYSIS 1.3)
echo =======================================================================
echo.

where javac >nul 2>nul
if %errorlevel% neq 0 (
    echo [THÔNG BÁO] Không tìm thấy lệnh javac trong PATH hệ thống.
    echo Vui lòng cài đặt JDK hoặc cấu hình JAVA_HOME trỏ đến thư mục JDK.
    echo.
    echo Nếu máy tính đang có Node.js, bạn có thể chạy thí nghiệm ngay bằng lệnh:
    echo   node run_experiment.js
    echo.
    pause
    exit /b 1
)

echo [1/2] Đang biên dịch Merge.java và MergeSortExperiment.java...
javac -encoding UTF-8 Merge.java MergeSortExperiment.java
if %errorlevel% neq 0 (
    echo [LỖI] Quá trình biên dịch thất bại!
    pause
    exit /b 1
)

echo [2/2] Đang chạy thí nghiệm và ghi kết quả ra results.csv...
java MergeSortExperiment results.csv

echo.
echo =======================================================================
echo   ĐÃ HOÀN TẤT! Kết quả được lưu tại results.csv
echo =======================================================================
pause
