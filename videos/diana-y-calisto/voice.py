# Genera la narración con Piper TTS (voz es_ES). Uso: python3 voice.py /ruta/a/es_ES-xxx.onnx
import os, sys, subprocess, wave
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
from script_data import SCENES
model = sys.argv[1] if len(sys.argv) > 1 else os.environ.get("PIPER_VOICE", "es_ES-davefx-medium.onnx")
os.makedirs(os.path.join(HERE, "voice"), exist_ok=True)
for i, (sid, text, _c, _v) in enumerate(SCENES):
    out = os.path.join(HERE, "voice", f"scene_{i:02d}.wav")
    subprocess.run([sys.executable, "-m", "piper", "-m", model, "-f", out, "--length-scale", "1.08",
                    "--sentence-silence", "0.35"], input=text.encode(), check=True, capture_output=True)
    with wave.open(out) as w: print(f"{i:02d} {sid:10s} {w.getnframes()/w.getframerate():5.1f}s")
