@echo off
rem Update a 1.0 / 1.1 / 1.2 company folder to 1.3 (backup first). You may also drop the company folder on this file.
set "TARGET=%~1"
cd /d "%~dp0"
for /d %%d in (*) do if exist "%%d\update_company.py" set "PROG=%%d"
if not defined PROG echo Program folder not found. Unzip everything first. & pause & exit /b
cd /d "%PROG%"
set "PYTHONUTF8=1"
set "PY="
python -c "import sys;sys.exit(sys.version_info<(3,9))" >nul 2>nul && set "PY=python"
if not defined PY py -3 -c "import sys;sys.exit(sys.version_info<(3,9))" >nul 2>nul && set "PY=py -3"
if not defined PY start "" python_help.html & exit /b
%PY% update_company.py "%TARGET%"
pause
