#!/usr/bin/env bash
# Genera el anuncio completo: voz (Piper es_ES) + música + efectos -> animación Remotion -> final_9x16.mp4
set -euo pipefail
cd "$(dirname "$0")"
VOZ=voices/es_ES-davefx-medium
if [ ! -f "$VOZ.onnx" ]; then
  mkdir -p voices
  U=https://huggingface.co/rhasspy/piper-voices/resolve/main/es/es_ES/davefx/medium/es_ES-davefx-medium
  curl -sL -o "$VOZ.onnx" "$U.onnx"; curl -sL -o "$VOZ.onnx.json" "$U.onnx.json"
fi
python3 -c "import piper, numpy, scipy" 2>/dev/null || pip install -q piper-tts numpy scipy
[ -d node_modules ] || npm ci
python3 audio/make_audio.py "$VOZ.onnx"
python3 audio/make_audio.py "$VOZ.onnx" guion_v2.json _v2
python3 audio/make_audio_cine.py "$VOZ.onnx"
python3 audio/make_audio_mapa.py "$VOZ.onnx"
python3 audio/make_audio_pasos.py "$VOZ.onnx"
# voz relajada (sharvard, voz femenina) para «El jardín de las reseñas»
VOZ2=voices/es_ES-sharvard-medium
if [ ! -f "$VOZ2.onnx" ]; then
  U2=https://huggingface.co/rhasspy/piper-voices/resolve/main/es/es_ES/sharvard/medium/es_ES-sharvard-medium
  curl -sL -o "$VOZ2.onnx" "$U2.onnx"; curl -sL -o "$VOZ2.onnx.json" "$U2.onnx.json"
fi
python3 audio/make_audio_jardin.py "$VOZ2.onnx"
python3 audio/make_audio_ranking.py "$VOZ2.onnx" "$VOZ.onnx"
python3 audio/make_audio_melilla.py "$VOZ2.onnx"
# voz neuronal Kokoro (más natural) para «Un día en un bar de Melilla»
pip install -q kokoro-onnx soundfile librosa
mkdir -p voices/kokoro
for f in kokoro-v1.0.onnx voices-v1.0.bin; do
  [ -f voices/kokoro/$f ] || curl -sL -o voices/kokoro/$f https://github.com/thewh1teagle/kokoro-onnx/releases/download/model-files-v1.0/$f
done
python3 audio/make_audio_bar.py voices/kokoro "$VOZ.onnx"
python3 audio/make_audio_quiz.py voices/kokoro "$VOZ.onnx"
python3 audio/make_audio_rapido.py voices/kokoro "$VOZ.onnx"
python3 audio/make_audio_teatro.py voices/kokoro "$VOZ.onnx"
python3 audio/make_audio_dafne.py voices/kokoro "$VOZ.onnx"
BROWSER=""
[ -x /opt/pw-browsers/chromium_headless_shell-1243/chrome-headless-shell-linux64/chrome-headless-shell ] && \
  BROWSER="--browser-executable=/opt/pw-browsers/chromium_headless_shell-1243/chrome-headless-shell-linux64/chrome-headless-shell"
npx remotion render AnuncioNFC final_9x16.mp4 --codec=h264 --crf=20 --audio-codec=aac $BROWSER
npx remotion render AnuncioNFCv2 final_9x16_v2.mp4 --codec=h264 --crf=20 --audio-codec=aac $BROWSER
# pantallas del móvil (texturas del 3D) y película «UN TOQUE.»
npx remotion still PantallaBloqueo public/pantallas/bloqueo.png --image-format=png $BROWSER
npx remotion still PantallaResena public/pantallas/resena.png --image-format=png $BROWSER
npx remotion render UnToque un_toque_9x16.mp4 --gl=swangle --codec=h264 --crf=18 --audio-codec=aac --audio-bitrate=256k $BROWSER
# «¿A QUIÉN ELIGEN?» a 60 fps
npx remotion render AQuienEligen a_quien_eligen_9x16.mp4 --gl=swangle --codec=h264 --crf=18 --audio-codec=aac --audio-bitrate=256k $BROWSER
# «CUENTA LOS PASOS» (sin 3D)
npx remotion render CuentaLosPasos cuenta_los_pasos_9x16.mp4 --codec=h264 --crf=18 --audio-codec=aac --audio-bitrate=256k $BROWSER
# «EL JARDÍN DE LAS RESEÑAS»
npx remotion render JardinResenas jardin_resenas_9x16.mp4 --codec=h264 --crf=18 --audio-codec=aac --audio-bitrate=256k $BROWSER
npx remotion render TresFormas tres_formas_9x16.mp4 --codec=h264 --crf=18 --audio-codec=aac --audio-bitrate=256k $BROWSER
npx remotion render TresCosasMelilla tres_cosas_melilla_9x16.mp4 --codec=h264 --crf=18 --audio-codec=aac --audio-bitrate=256k $BROWSER
npx remotion render UnDiaEnUnBar un_dia_en_un_bar_9x16.mp4 --codec=h264 --crf=18 --audio-codec=aac --audio-bitrate=256k $BROWSER
npx remotion render VerdaderoOFalso verdadero_o_falso_9x16.mp4 --codec=h264 --crf=18 --audio-codec=aac --audio-bitrate=256k $BROWSER
npx remotion render SieteSenales siete_senales_9x16.mp4 --codec=h264 --crf=18 --audio-codec=aac --audio-bitrate=256k $BROWSER
npx remotion render LaObra la_obra_9x16.mp4 --codec=h264 --crf=18 --audio-codec=aac --audio-bitrate=256k $BROWSER
npx remotion render ApoloYDafne apolo_y_dafne_16x9.mp4 --codec=h264 --crf=18 --audio-codec=aac --audio-bitrate=256k $BROWSER
# Serie de 7 (NFC Melilla)
for n in antes_despues mitos receta arcade faq donde pov; do python3 audio/make_audio_serie.py $n voices/kokoro "$VOZ.onnx"; done
for p in "AntesDespues antes_despues" "TresMitos tres_mitos" "LaReceta la_receta" "NivelDesbloqueado nivel_desbloqueado" "PreguntasFrecuentes preguntas_frecuentes" "DondeLaPongo donde_la_pongo" "PovCliente pov_cliente"; do
  set -- $p; npx remotion render $1 ${2}_9x16.mp4 --codec=h264 --crf=20 --audio-codec=aac --audio-bitrate=256k $BROWSER
done
# Campaña por sectores (7)
for n in hosteleria estetica autoescuela moviles turismo cartera padel; do python3 audio/make_audio_serie.py $n voices/kokoro "$VOZ.onnx"; done
for p in "SectorHosteleria sector_hosteleria" "SectorEstetica sector_estetica" "SectorAutoescuela sector_autoescuela" "SectorMoviles sector_moviles" "SectorTurismo sector_turismo" "SectorServicios sector_servicios" "SectorPadel sector_padel"; do
  set -- $p; npx remotion render $1 ${2}_9x16.mp4 --codec=h264 --crf=20 --audio-codec=aac --audio-bitrate=256k $BROWSER
done
echo "Listo: final_9x16.mp4, final_9x16_v2.mp4, un_toque_9x16.mp4, a_quien_eligen_9x16.mp4, cuenta_los_pasos_9x16.mp4, jardin_resenas_9x16.mp4, tres_formas_9x16.mp4, tres_cosas_melilla_9x16.mp4, un_dia_en_un_bar_9x16.mp4, verdadero_o_falso_9x16.mp4, siete_senales_9x16.mp4, la_obra_9x16.mp4, apolo_y_dafne_16x9.mp4, la serie de 7 (antes_despues, tres_mitos, la_receta, nivel_desbloqueado, preguntas_frecuentes, donde_la_pongo, pov_cliente), la campaña por sectores (sector_hosteleria, sector_estetica, sector_autoescuela, sector_moviles, sector_turismo, sector_servicios, sector_padel) y sus subtítulos"
