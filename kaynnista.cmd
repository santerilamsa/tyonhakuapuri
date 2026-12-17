@echo off
rem Kaynnistaa Tyonhakuapurin: rakentaa sovelluksen, kaynnistaa sen omaan ikkunaan ja avaa selaimen.
cd /d "%~dp0"

call npm run build
if errorlevel 1 (
  echo Build epaonnistui.
  pause
  exit /b 1
)

start "Tyonhakuapuri" cmd /k npm start
timeout /t 3 /nobreak >nul
start "" http://localhost:3001
