@echo off
cd /d "%~dp0"
where node >nul 2>nul
if errorlevel 1 (
  echo Node.js is not installed. Opening the download page - install the LTS version, then double-click this file again.
  start https://nodejs.org
  pause
  exit /b
)
for /f "tokens=1 delims=." %%v in ('node -v') do set NV=%%v
set NV=%NV:v=%
if %NV% LSS 22 (
  echo Your Node.js is too old - the dashboard needs version 22 or newer. Install the latest LTS from nodejs.org, then try again.
  start https://nodejs.org
  pause
  exit /b
)
if not exist data\dashboard.sqlite (
  if exist import\buffer-sent-posts.json (
    echo First run: loading your 29 real Buffer posts...
    node --no-warnings scripts\import-posts.js import\buffer-sent-posts.json
  )
)
start "" http://127.0.0.1:3000
echo Dashboard running at http://127.0.0.1:3000   (close this window to stop it)
node --no-warnings server.js
pause
