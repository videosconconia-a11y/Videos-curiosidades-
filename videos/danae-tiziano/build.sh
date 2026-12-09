#!/usr/bin/env bash
# Uso: ./build.sh <cuadro.jpg> <voz_es_ES.onnx>   (requiere piper-tts y ffmpeg)
set -euo pipefail
cd "$(dirname "$0")"
LENGTH_SCALE=${LENGTH_SCALE:-0.92} python3 make_video.py "$1" "$2"
rm -rf build
