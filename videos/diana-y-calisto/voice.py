# Narración con Kokoro-82M (Apache-2.0, ONNX). Uso:
#   python3 voice.py <kokoro.onnx> <voices.npz> [voz] [velocidad]
# voices.npz: voces de https://huggingface.co/onnx-community/Kokoro-82M-v1.0-ONNX (p. ej. em_alex, ef_dora)
import os, sys, wave
import numpy as np
from kokoro_onnx import Kokoro
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
from script_data import SCENES
model, voices = sys.argv[1], sys.argv[2]
voice = sys.argv[3] if len(sys.argv) > 3 else "em_alex"
speed = float(sys.argv[4]) if len(sys.argv) > 4 else 0.95
outdir = sys.argv[5] if len(sys.argv) > 5 else os.path.join(HERE, "voice")
k = Kokoro(model, voices)
os.makedirs(outdir, exist_ok=True)
for i, (sid, text, _c, _v) in enumerate(SCENES):
    a, sr = k.create(text, voice=voice, speed=speed, lang="es", sentence_pause=0.35, clause_pause=0.12)
    # limpieza: quitar continua, fundido de 10 ms y normalizar a -1 dBFS
    a = a - a.mean(); f = int(sr * 0.01); a[:f] *= np.linspace(0, 1, f); a[-f:] *= np.linspace(1, 0, f)
    a = a / (np.abs(a).max() + 1e-9) * 0.89
    with wave.open(os.path.join(outdir, f"scene_{i:02d}.wav"), "w") as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(sr); w.writeframes((a * 32767).astype(np.int16).tobytes())
    print(f"{i:02d} {sid:10s} {len(a)/sr:5.1f}s")
