@echo off
chcp 65001 >nul
echo ========================================================
echo   Dubai Nad Al Sheba Sundial Bridge - 3D Web Showcase
echo   Starting local HTTP server at http://127.0.0.1:8765/
echo ========================================================
cd /d "%~dp0"
start "" "http://127.0.0.1:8765/"
"%LOCALAPPDATA%\Programs\Python312\python.exe" -m http.server 8765
if errorlevel 1 (
  python -m http.server 8765
)
pause
