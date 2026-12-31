@echo off
rem AI company: page server (8777) + AI helper (8778). Keep this window open.
cd /d "%~dp0"
rem the program folder has a Korean name that cannot be typed in a batch file, so find it
for /d %%d in (*) do if exist "%%d\start_helper.py" set "PROG=%%d"
if not defined PROG echo Program folder not found. Unzip everything first. & pause & exit /b
cd /d "%PROG%"
set "PATH=%PATH%;%USERPROFILE%\.local\bin;%APPDATA%\npm;%LOCALAPPDATA%\agy\bin"
set "PYTHONUTF8=1"
set "PY="
python -c "import sys;sys.exit(sys.version_info<(3,9))" >nul 2>nul && set "PY=python"
if not defined PY py -3 -c "import sys;sys.exit(sys.version_info<(3,9))" >nul 2>nul && set "PY=py -3"
if not defined PY start "" python_help.html & exit /b
start "company page 8777" /min %PY% serve8777.py
ping -n 3 127.0.0.1 >nul
if not defined NOOPEN start "" http://localhost:8777/index.html
%PY% start_helper.py
pause
