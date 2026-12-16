@echo off
rem Kaynnistaa Tyonhakuapurin: API omaan ikkunaan, frontend tahan ja selain auki.
cd /d "%~dp0"

call npm run build -w @tyonhakuapuri/core -w @tyonhakuapuri/api
if errorlevel 1 (
  echo Build epaonnistui.
  pause
  exit /b 1
)

start "Tyonhakuapuri API" cmd /k npm start -w @tyonhakuapuri/api
call npm run dev -w @tyonhakuapuri/web -- --open
pause
