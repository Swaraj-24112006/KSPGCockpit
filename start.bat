@echo off
setlocal EnableExtensions

rem ============================================================================
rem KSPG Cockpit - Multi-Terminal Infrastructure & Backend Launcher
rem Starts PostgreSQL, Redis (Memurai), MinIO (from Downloads), and all 9
rem Django microservice backends, each backend and MinIO in its own terminal.
rem ============================================================================

set "NO_PAUSE=0"
if /I "%~1"=="--no-pause" set "NO_PAUSE=1"

set "ROOT_DIR=%~dp0"
if "%ROOT_DIR:~-1%"=="\" set "ROOT_DIR=%ROOT_DIR:~0,-1%"

set "PYTHONUTF8=1"
set "PYTHONIOENCODING=utf-8"
set "DJANGO_RUNSERVER_FLAGS=--noreload"

set "PG_SERVICE=postgresql-x64-17"
set "PG_PORT=5432"
set "PG_BIN=C:\Program Files\PostgreSQL\17\bin"

set "REDIS_SERVICE=Memurai"
set "REDIS_PORT=6379"

if not defined MINIO_DIR set "MINIO_DIR=%USERPROFILE%\Downloads"
if not defined MINIO_EXE set "MINIO_EXE=%MINIO_DIR%\minio.exe"
if not defined MINIO_DATA set "MINIO_DATA=.\data"
if not defined MINIO_PORT set "MINIO_PORT=9000"
if not defined MINIO_CONSOLE_PORT set "MINIO_CONSOLE_PORT=9001"

echo ============================================================================
echo   KSPG Cockpit - Backend Services Launcher
echo ============================================================================
echo   Workspace : %ROOT_DIR%
echo.

call :resolve_default_python
if errorlevel 1 (
    echo [ERROR] Could not find a Python interpreter with Django installed.
    echo         Checked PATH python and "%LOCALAPPDATA%\Programs\Python\Python312\python.exe".
    goto :finish_error
)
echo [INFO] Default Python : %DEFAULT_PYTHON%
echo.

echo [1/4] Checking PostgreSQL (:5432) and Redis (:6379)...
call :ensure_postgres
if errorlevel 1 (
    echo [WARN] PostgreSQL on port %PG_PORT% did not become ready. Backends requiring PostgreSQL may fail.
)
call :ensure_service "%REDIS_SERVICE%" "%REDIS_PORT%" "Redis (Memurai)" 0
echo.

echo [2/4] Starting MinIO Object Storage in a dedicated terminal...
call :launch_minio
if errorlevel 1 goto :finish_error
echo.

echo [3/4] Starting all 9 Django backend microservices in separate terminals...
call :launch_backend "KSPG Core Backend"        8000 "Backend"
call :launch_backend "MPS Supply Chain Backend" 8001 "MPS\Backend"
call :launch_backend "Checklist DWM Backend"    8002 "Checklist-main\backend"
call :launch_backend "Red Flag Quality Backend" 8003 "SFC-Final\Backend"
call :launch_backend "Safety Desk Backend"      8004 "Safety\backend"
call :launch_backend "Ford Traceability"        8005 "Ford\backend"
call :launch_backend "NCM Quarantine Backend"   8007 "NCM\Backend"
call :launch_backend "Daily MD Report Backend"  8008 "dailyMDreportnew\backend"
call :launch_backend "5S Central Backend"       8009 "five-s\Backend"
echo.

echo [4/4] Waiting for backend ports to begin listening (up to 20s)...
call :wait_all_backends 20
echo.
call :print_summary

if "%NO_PAUSE%"=="0" echo Press any key to close this launcher window ^(service terminals will stay open^)...
if "%NO_PAUSE%"=="0" pause >nul
exit /b 0

:finish_error
echo.
if "%NO_PAUSE%"=="0" pause
exit /b 1


rem ============================================================================
rem Subroutines
rem ============================================================================

:resolve_default_python
set "DEFAULT_PYTHON="
if not exist "%LOCALAPPDATA%\Programs\Python\Python312\python.exe" goto :rdp_try_path
"%LOCALAPPDATA%\Programs\Python\Python312\python.exe" -c "import django" >nul 2>&1
if errorlevel 1 goto :rdp_try_path
set "DEFAULT_PYTHON=%LOCALAPPDATA%\Programs\Python\Python312\python.exe"
exit /b 0
:rdp_try_path
for /f "delims=" %%P in ('where python 2^>nul') do call :rdp_check_candidate "%%~fP"
if defined DEFAULT_PYTHON exit /b 0
exit /b 1

:rdp_check_candidate
if defined DEFAULT_PYTHON exit /b 0
"%~1" -c "import django" >nul 2>&1
if errorlevel 1 exit /b 0
set "DEFAULT_PYTHON=%~1"
exit /b 0


:is_port_listening
set "_PORT=%~1"
netstat -ano -p TCP | findstr /R /C:":%_PORT% .*LISTENING" >nul 2>&1
exit /b %errorlevel%


:wait_for_port
set "_W_PORT=%~1"
set "_W_MAX=%~2"
set /a "_W_I=0"
:wait_port_loop
call :is_port_listening %_W_PORT%
if not errorlevel 1 exit /b 0
if %_W_I% GEQ %_W_MAX% exit /b 1
set /a "_W_I+=1"
ping -n 2 127.0.0.1 >nul
goto :wait_port_loop


:ensure_postgres
call :is_port_listening %PG_PORT%
if not errorlevel 1 goto :pg_verify_ready

echo [START] Starting Windows service %PG_SERVICE%...
call :start_windows_service "%PG_SERVICE%"
call :wait_for_port %PG_PORT% 15
if errorlevel 1 exit /b 1

:pg_verify_ready
if not exist "%PG_BIN%\pg_isready.exe" goto :pg_ready_ok
"%PG_BIN%\pg_isready.exe" -h 127.0.0.1 -p %PG_PORT% >nul 2>&1
if errorlevel 1 call :wait_for_port %PG_PORT% 5
:pg_ready_ok
echo [OK]    PostgreSQL is ready on port %PG_PORT%.
exit /b 0


:ensure_service
set "_SVC_NAME=%~1"
set "_SVC_PORT=%~2"
set "_SVC_LABEL=%~3"
set "_SVC_REQUIRED=%~4"

call :is_port_listening %_SVC_PORT%
if errorlevel 1 goto :es_check_service
echo [OK]    %_SVC_LABEL% is ready on port %_SVC_PORT%.
exit /b 0

:es_check_service
sc query "%_SVC_NAME%" >nul 2>&1
if not errorlevel 1 goto :es_start_service
if "%_SVC_REQUIRED%"=="1" goto :es_missing_required
echo [INFO]  %_SVC_LABEL% not running on port %_SVC_PORT% (optional if USE_FAKEREDIS=True).
exit /b 0

:es_missing_required
echo [WARN]  Service %_SVC_NAME% not found and port %_SVC_PORT% is not listening.
exit /b 1

:es_start_service
echo [START] Starting Windows service %_SVC_NAME%...
call :start_windows_service "%_SVC_NAME%"
call :wait_for_port %_SVC_PORT% 10
if errorlevel 1 goto :es_start_failed
echo [OK]    %_SVC_LABEL% is ready on port %_SVC_PORT%.
exit /b 0

:es_start_failed
echo [WARN]  %_SVC_LABEL% did not start on port %_SVC_PORT%.
if "%_SVC_REQUIRED%"=="1" exit /b 1
exit /b 0


:start_windows_service
set "_S_NAME=%~1"
net start "%_S_NAME%" >nul 2>&1
if not errorlevel 1 exit /b 0
rem If Access Denied (non-admin prompt), request UAC elevation to start the service.
powershell -NoProfile -Command "Start-Process net -ArgumentList 'start %_S_NAME%' -Verb RunAs -Wait" >nul 2>&1
exit /b %errorlevel%


:launch_minio
call :is_port_listening %MINIO_PORT%
if errorlevel 1 goto :lm_check_exe
echo [SKIP]  MinIO is already listening on port %MINIO_PORT%.
exit /b 0

:lm_check_exe
if exist "%MINIO_EXE%" goto :lm_start
echo [ERROR] MinIO executable not found at: "%MINIO_EXE%"
echo         Verify MinIO is placed in "%MINIO_DIR%" or set MINIO_EXE before running.
exit /b 1

:lm_start
if not exist "%MINIO_DIR%\data" mkdir "%MINIO_DIR%\data"

echo [START] MinIO (:%MINIO_PORT% / Console :%MINIO_CONSOLE_PORT%) in "%MINIO_DIR%"...
start "KSPG MinIO (:%MINIO_PORT%)" /D "%MINIO_DIR%" cmd /k "title KSPG MinIO (:%MINIO_PORT% / Console :%MINIO_CONSOLE_PORT%) && ".\minio.exe" server %MINIO_DATA% --console-address ":%MINIO_CONSOLE_PORT%""

call :wait_for_port %MINIO_PORT% 15
if errorlevel 1 goto :minio_still_starting
echo [OK]    MinIO is listening on port %MINIO_PORT% (Console :%MINIO_CONSOLE_PORT%).
exit /b 0

:minio_still_starting
echo [WARN]  MinIO terminal opened, but port %MINIO_PORT% is still initializing.
exit /b 0


:pick_python
set "_P_DIR=%~1"
set "PY_EXE="
if exist "%_P_DIR%\.venv\Scripts\python.exe" set "PY_EXE=%_P_DIR%\.venv\Scripts\python.exe"
if defined PY_EXE exit /b 0
if exist "%_P_DIR%\venv\Scripts\python.exe" set "PY_EXE=%_P_DIR%\venv\Scripts\python.exe"
if defined PY_EXE exit /b 0
if exist "%ROOT_DIR%\.venv\Scripts\python.exe" set "PY_EXE=%ROOT_DIR%\.venv\Scripts\python.exe"
if defined PY_EXE exit /b 0
set "PY_EXE=%DEFAULT_PYTHON%"
exit /b 0


:launch_backend
set "_B_TITLE=%~1"
set "_B_PORT=%~2"
set "_B_REL=%~3"
set "_B_DIR=%ROOT_DIR%\%_B_REL%"

if exist "%_B_DIR%\manage.py" goto :lb_check_port
echo [ERROR] Missing manage.py in "%_B_DIR%" [%_B_TITLE%].
exit /b 1

:lb_check_port
call :is_port_listening %_B_PORT%
if errorlevel 1 goto :lb_start
echo [SKIP]  %_B_TITLE% is already listening on port %_B_PORT%.
exit /b 0

:lb_start
call :pick_python "%_B_DIR%"
echo [START] %_B_TITLE% (:%_B_PORT%) [%_B_REL%]
start "%_B_TITLE% (:%_B_PORT%)" /D "%_B_DIR%" cmd /k "title %_B_TITLE% (:%_B_PORT%) && "%PY_EXE%" manage.py runserver 0.0.0.0:%_B_PORT% %DJANGO_RUNSERVER_FLAGS%"
exit /b 0


:wait_all_backends
set "_WA_MAX=%~1"
set /a "_WA_I=0"
:wait_all_loop
set "_ALL_UP=1"
for %%P in (8000 8001 8002 8003 8004 8005 8007 8008 8009) do call :check_one_port %%P
if "%_ALL_UP%"=="1" exit /b 0
if %_WA_I% GEQ %_WA_MAX% exit /b 0
set /a "_WA_I+=1"
ping -n 2 127.0.0.1 >nul
goto :wait_all_loop

:check_one_port
call :is_port_listening %~1
if errorlevel 1 set "_ALL_UP=0"
exit /b 0


:print_status_row
set "_R_NAME=%~1"
set "_R_PORT=%~2"
call :is_port_listening %_R_PORT%
if errorlevel 1 goto :psr_down
echo   [UP]   %_R_NAME% - http://127.0.0.1:%_R_PORT%
exit /b 0
:psr_down
echo   [DOWN] %_R_NAME% - port %_R_PORT% (check its terminal window)
exit /b 0


:print_summary
echo ============================================================================
echo   Service Status Summary
echo ============================================================================
call :print_status_row "PostgreSQL (%PG_SERVICE%)   " %PG_PORT%
call :print_status_row "Redis (%REDIS_SERVICE%)               " %REDIS_PORT%
call :print_status_row "MinIO S3 API                   " %MINIO_PORT%
call :print_status_row "MinIO Web Console              " %MINIO_CONSOLE_PORT%
call :print_status_row "Core Cockpit Backend           " 8000
call :print_status_row "MPS Supply Chain Backend       " 8001
call :print_status_row "Checklist / DWM Backend        " 8002
call :print_status_row "Red Flag Quality Backend       " 8003
call :print_status_row "Safety Desk Backend            " 8004
call :print_status_row "Ford FG Traceability Backend   " 8005
call :print_status_row "NCM Quarantine Backend         " 8007
call :print_status_row "Daily MD Report Backend        " 8008
call :print_status_row "5S Central Backend             " 8009
echo ============================================================================
echo   Frontend (start separately if needed):
echo     cd Frontend ^&^& npm run dev   -^> http://localhost:5173
echo ============================================================================
echo.
exit /b 0
