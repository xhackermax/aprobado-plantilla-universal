@echo off
rem Abre la app en este equipo: http://127.0.0.1:8080/ con Python o, si no hay Python,
rem http://localhost:8080/ con PowerShell (incluido en Windows). Cierra esta ventana para pararla.
cd /d "%~dp0"
where py >nul 2>nul && (
  start "" "http://127.0.0.1:8080/"
  py -3 -m http.server 8080 --bind 127.0.0.1 --directory public
  goto :fin
)
where python >nul 2>nul && (
  python -c "import sys; sys.exit(0 if sys.version_info[0]==3 else 1)" >nul 2>nul && (
    start "" "http://127.0.0.1:8080/"
    python -m http.server 8080 --bind 127.0.0.1 --directory public
    goto :fin
  )
)
echo No hay Python: uso el servidor de PowerShell incluido en Windows.
start "" "http://localhost:8080/"
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0tools\servidor-local.ps1" -Puerto 8080
:fin
pause
