@echo off
chcp 65001 >nul
title Morocco Documentary AI Studio
cd /d "%~dp0"
echo.
echo  === Morocco Documentary AI Studio ===
echo.
where node >nul 2>nul || (
  echo Installation de Node.js (une autorisation Windows peut vous etre demandee)...
  winget install -e --id OpenJS.NodeJS.LTS --accept-source-agreements --accept-package-agreements
  set "PATH=%PATH%;%ProgramFiles%\nodejs"
)
where ffmpeg >nul 2>nul || (
  echo Installation de FFmpeg...
  winget install -e --id Gyan.FFmpeg --accept-source-agreements --accept-package-agreements
)
where python >nul 2>nul || (
  echo Installation de Python (voix de previsualisation)...
  winget install -e --id Python.Python.3.12 --accept-source-agreements --accept-package-agreements
)
python -m pip install --quiet --upgrade edge-tts 2>nul
if not exist node_modules ( call npm install --no-audit --no-fund )
start "" http://localhost:4310
call npm start
pause
