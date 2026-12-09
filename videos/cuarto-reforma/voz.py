"""Locución con Piper TTS (voz es_ES-davefx-medium). Uso: python3 voz.py RUTA_MODELO.onnx"""
import json, subprocess, sys, wave, os
os.chdir(os.path.dirname(os.path.abspath(__file__)))
from guion import LINES
M = sys.argv[1]; os.makedirs("voz", exist_ok=True); d = {}
for k, t, _ in LINES:
    subprocess.run(["python3", "-m", "piper", "-m", M, "--length-scale", "0.93", "--sentence-silence", "0.15",
                    "-f", f"voz/{k}.wav"], input=t.encode(), check=True, capture_output=True)
    w = wave.open(f"voz/{k}.wav"); d[k] = w.getnframes() / w.getframerate()
json.dump(d, open("voz/dur.json", "w")); print("voz ok", round(sum(d.values()), 1), "s")
