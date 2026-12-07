"""Genera la voz (Piper TTS, es_ES), la música, los efectos y la mezcla con ducking.

Salidas:
  public/mezcla.wav     -> pista de audio final que usa Remotion
  src/timings.json      -> inicio/duración de cada escena y de cada subtítulo (en fotogramas)
  subtitulos.srt        -> subtítulos para subir a TikTok
Uso: python3 audio/make_audio.py <modelo_piper.onnx> [guion.json] [sufijo]
     (con sufijo "_v2" escribe mezcla_v2.wav, timings_v2.json y subtitulos_v2.srt)
"""
import json, os, subprocess, sys, tempfile, wave
import numpy as np
from scipy.signal import lfilter, resample_poly

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
MODEL = sys.argv[1]
GUION_FILE = sys.argv[2] if len(sys.argv) > 2 else "guion.json"
SUF = sys.argv[3] if len(sys.argv) > 3 else ""
SR = 48000
FPS = 30
GUION = json.load(open(os.path.join(HERE, GUION_FILE), encoding="utf-8"))
GAP = 0.32          # silencio entre frases
START = 0.12        # la voz empieza casi en el fotograma 0 (gancho inmediato)
TAIL = 2.6          # segundos tras la última frase (número en pantalla)


def read_wav(path):
    with wave.open(path) as w:
        sr = w.getframerate()
        x = np.frombuffer(w.readframes(w.getnframes()), dtype=np.int16).astype(np.float64) / 32768
    return resample_poly(x, SR, sr) if sr != SR else x


def trim(x, thr=0.01):
    idx = np.where(np.abs(x) > thr)[0]
    return x[max(idx[0] - 600, 0): idx[-1] + 2400] if len(idx) else x


# ---------- 1. Voz ----------
voces = []
with tempfile.TemporaryDirectory() as tmp:
    for i, linea in enumerate(GUION):
        out = os.path.join(tmp, f"{i}.wav")
        subprocess.run([sys.executable, "-m", "piper", "-m", MODEL, "-f", out,
                        "--length-scale", "0.86", "--noise-scale", "0.6", "--sentence-silence", "0.12"],
                       input=linea["voz"].encode("utf-8"), check=True, capture_output=True)
        voces.append(trim(read_wav(out)))

t0 = START
escenas, subs = [], []
for i, (linea, v) in enumerate(zip(GUION, voces)):
    dur = len(v) / SR
    subs.append({"id": linea["id"], "texto": linea["sub"], "inicio": t0, "fin": t0 + dur})
    t0 += dur + GAP
TOTAL = subs[-1]["fin"] + TAIL

starts = [0.0] + [s["inicio"] - 0.08 for s in subs[1:]]
for i, s in enumerate(subs):
    a = starts[i]
    b = starts[i + 1] if i + 1 < len(subs) else TOTAL
    escenas.append({"id": s["id"], "from": round(a * FPS), "dur": round(b * FPS) - round(a * FPS)})

N = int(SR * TOTAL)
t = np.arange(N) / SR
voz = np.zeros(N)
for s, v in zip(subs, voces):
    i0 = int(s["inicio"] * SR)
    voz[i0:i0 + len(v)] += v[: N - i0]
voz *= 0.92 / max(1e-6, np.abs(voz).max())

# ---------- 2. Música (pop electrónico, 120 BPM, Do mayor: C-G-Am-F) ----------
rng = np.random.default_rng(3)
BPM = 120
beat = 60 / BPM
mus = np.zeros(N)


def place(sig, at, gain=1.0, buf=None):
    buf = mus if buf is None else buf
    i0 = int(at * SR)
    if i0 >= N:
        return
    n = min(len(sig), N - i0)
    buf[i0:i0 + n] += sig[:n] * gain


def kick():
    tt = np.arange(int(0.32 * SR)) / SR
    ph = 2 * np.pi * np.cumsum(45 + 110 * np.exp(-tt * 30)) / SR
    return np.sin(ph) * np.exp(-tt * 9)


def clap():
    tt = np.arange(int(0.2 * SR)) / SR
    nz = lfilter([1, -1], [1], rng.standard_normal(len(tt)))
    return nz * np.exp(-tt * 22) * 0.25


def hat():
    tt = np.arange(int(0.05 * SR)) / SR
    nz = lfilter([1, -1], [1], lfilter([1, -1], [1], rng.standard_normal(len(tt))))
    return nz * np.exp(-tt * 90) * 0.07


def pluck(freqs, dur):
    tt = np.arange(int(dur * SR)) / SR
    x = sum(np.sign(np.sin(2 * np.pi * f * tt)) * 0.3 + np.sin(2 * np.pi * f * tt) for f in freqs)
    x = lfilter([0.18], [1, -0.82], x)
    return x * np.exp(-tt * 6) / len(freqs)


def bassnote(f, dur):
    tt = np.arange(int(dur * SR)) / SR
    x = np.sin(2 * np.pi * f * tt) + 0.3 * np.sin(4 * np.pi * f * tt)
    return x * np.minimum(1, tt / 0.005) * np.exp(-tt * 3)


CHORDS = [  # (bajo, acorde)
    (65.41, [261.63, 329.63, 392.00]),   # C
    (98.00, [246.94, 293.66, 392.00]),   # G
    (110.0, [261.63, 329.63, 440.00]),   # Am
    (87.31, [261.63, 349.23, 440.00]),   # F
]
k, bar = 0.0, 0
while k < TOTAL:
    bajo, acorde = CHORDS[bar % 4]
    for b in range(4):
        tb = k + b * beat
        place(kick(), tb, 0.85)
        if b in (1, 3):
            place(clap(), tb, 1.0)
        for h in range(2):
            place(hat(), tb + h * beat / 2, 1.0 if h else 0.6)
        for e in range(2):
            place(bassnote(bajo, beat / 2 * 0.95), tb + e * beat / 2, 0.35)
        place(pluck(acorde, beat * 0.9), tb + beat / 2, 0.22)
    k += 4 * beat
    bar += 1

# arranque suave en la intro y final con fade
mus *= np.clip(t / 0.25, 0, 1) * np.clip((TOTAL - t) / 1.2, 0, 1)

# ---------- 3. Efectos ----------
sfx = np.zeros(N)


def whoosh(dur=0.35):
    tt = np.arange(int(dur * SR)) / SR
    nz = rng.standard_normal(len(tt))
    out, a = np.zeros_like(nz), 0.0
    cut = np.linspace(0.02, 0.35, len(tt))
    for i in range(len(nz)):
        a += cut[i] * (nz[i] - a)
        out[i] = a
    return out * np.sin(np.pi * tt / dur) ** 2 * 0.35


def ding(f=1318.5):
    tt = np.arange(int(0.9 * SR)) / SR
    return (np.sin(2 * np.pi * f * tt) + 0.4 * np.sin(2 * np.pi * 2 * f * tt)) * np.exp(-tt * 5) * 0.3


for e in escenas[1:]:
    place(whoosh(), e["from"] / FPS - 0.18, 1.0, sfx)
toque = next(e for e in escenas if e["id"] == "toque")
place(ding(), toque["from"] / FPS + 1.25, 1.0, sfx)        # el móvil toca la tarjeta
place(ding(1568), toque["from"] / FPS + 1.35, 0.6, sfx)
cta = next(e for e in escenas if e["id"] == "cta")
place(ding(1046.5), cta["from"] / FPS + 0.1, 0.8, sfx)

# ---------- 4. Mezcla con ducking ----------
envv = lfilter([0.002], [1, -0.998], np.abs(voz))
envv = envv / max(envv.max(), 1e-6)
duck = 1 - 0.72 * np.clip(envv * 4, 0, 1)
mix = voz * 1.0 + mus * 0.5 * duck + sfx * 0.8
mix *= 0.95 / np.abs(mix).max()

os.makedirs(os.path.join(ROOT, "public"), exist_ok=True)
with wave.open(os.path.join(ROOT, "public", f"mezcla{SUF}.wav"), "w") as w:
    w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR)
    w.writeframes((mix * 32767).astype(np.int16).tobytes())

json.dump({"fps": FPS, "total": round(TOTAL * FPS),
           "escenas": escenas,
           "subs": [{"texto": s["texto"], "from": round(s["inicio"] * FPS),
                     "dur": round((s["fin"] - s["inicio"]) * FPS) + 6} for s in subs]},
          open(os.path.join(ROOT, "src", f"timings{SUF}.json"), "w", encoding="utf-8"), ensure_ascii=False, indent=1)


def ts(x):
    h, r = divmod(x, 3600); m, s = divmod(r, 60)
    return f"{int(h):02d}:{int(m):02d}:{int(s):02d},{int(round((s % 1) * 1000)):03d}"


with open(os.path.join(ROOT, f"subtitulos{SUF}.srt"), "w", encoding="utf-8") as f:
    for i, s in enumerate(subs, 1):
        f.write(f"{i}\n{ts(s['inicio'])} --> {ts(s['fin'] + 0.2)}\n{s['texto']}\n\n")

print(f"Duración total: {TOTAL:.2f} s")
for e in escenas:
    print(f"  {e['id']:9s} desde {e['from']/FPS:5.2f}s  dura {e['dur']/FPS:4.2f}s")
