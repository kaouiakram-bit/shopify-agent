#!/usr/bin/env bash
# Lanceur Mac / Linux : installe ce qui manque puis ouvre le studio dans le navigateur.
set -e
cd "$(dirname "$0")"
echo "=== Morocco Documentary AI Studio ==="
install() {
  if [[ "$OSTYPE" == darwin* ]]; then
    command -v brew >/dev/null || /bin/bash -c "$(curl -fsSL https://raw.githubusercontent.com/Homebrew/install/HEAD/install.sh)"
    brew install "$1"
  else
    sudo apt-get update -y && sudo apt-get install -y "$2"
  fi
}
command -v node >/dev/null || install node nodejs
# FFmpeg : fourni par le projet (ffmpeg-static) si absent du système, rien à installer.
command -v python3 >/dev/null || install python python3-pip
python3 -m pip install --quiet --upgrade edge-tts 2>/dev/null || python3 -m pip install --quiet --user --break-system-packages edge-tts || true
[ -d node_modules ] || npm install --no-audit --no-fund
( sleep 4; (open http://localhost:4310 2>/dev/null || xdg-open http://localhost:4310 2>/dev/null) ) &
npm start
