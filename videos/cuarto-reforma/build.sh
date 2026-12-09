#!/usr/bin/env bash
# Genera el vídeo completo: planos, renders 3D, montaje, voz+música y versión final.
set -euo pipefail
cd "$(dirname "$0")"
# Requisitos: pip install piper-tts && python3 -m piper.download_voices es_ES-davefx-medium
python3 voz.py "${PIPER_VOICE:-es_ES-davefx-medium.onnx}"
python3 planos.py
python3 render_all.py          # tarda ~40 min en 4 núcleos (se salta lo ya renderizado)
python3 video.py               # vídeo sin audio + subtitulos_cuarto.srt + voz/timeline.json
python3 audio.py               # mezcla.wav (voz Piper + música con ducking)
ffmpeg -y -loglevel error -i video_only.mp4 -i mezcla.wav -map 0:v -map 1:a -c:v copy -c:a aac -b:a 192k \
  -shortest -movflags +faststart final_9x16.mp4
rm -f video_only.mp4
echo "Listo: final_9x16.mp4"
