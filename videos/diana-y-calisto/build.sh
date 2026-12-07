#!/usr/bin/env bash
# Genera el vídeo completo (16:9, para proyectar en clase): voz, música con ducking, imagen y subtítulos.
# Requisitos: pip install numpy pillow scipy piper-tts  +  ffmpeg  +  una voz Piper es_ES (.onnx)
set -euo pipefail
cd "$(dirname "$0")"
python3 voice.py "${PIPER_VOICE:-es_ES-davefx-medium.onnx}"
python3 audio.py
python3 -c "from script_data import write_srt; write_srt('subtitulos.srt')"
python3 render.py video
ffmpeg -y -loglevel error -i video_only.mp4 -i audio_mix.wav -map 0:v -map 1:a -c:v copy -c:a aac -b:a 192k \
  -shortest -movflags +faststart final_16x9.mp4
rm -f video_only.mp4
echo "Listo: final_16x9.mp4 y subtitulos.srt"
