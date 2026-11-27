@echo off
setlocal

rem Ensure we are in the script directory
cd /d "%~dp0"

rem Create output directory
if not exist out mkdir out

rem Compile Java sources
echo Compiling Java sources...
javac -d out Merge.java MergeSortExperiment.java src\generank\GenerateCutoffRanking.java
if errorlevel 1 (
    echo [ERROR] Compilation failed. Ensure JDK (javac) is in PATH.
    pause
    exit /b 1
)

rem Run MergeSort experiment
echo Running MergeSort experiment...
java -cp out MergeSortExperiment
if errorlevel 1 (
    echo [ERROR] MergeSort experiment failed.
    pause
    exit /b 1
)

rem Generate cutoff ranking tables
echo Generating cutoff ranking tables...
java -cp out generank.GenerateCutoffRanking
if errorlevel 1 (
    echo [ERROR] Ranking generation failed.
    pause
    exit /b 1
)

rem Open the ranking chart HTML
echo Opening ranking chart...
start "" "ranking_chart.html"

echo All done.
pause
