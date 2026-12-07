"""Banda sonora de «UN TOQUE.» (versión cine).

Narrador (Piper es_ES) + música en tres actos + diseño de sonido sincronizado.
Salidas: public/mezcla_cine.wav, src/timings_cine.json, subtitulos_cine.srt
Uso: python3 audio/make_audio_cine.py <modelo_piper.onnx>
"""
import json, os, subprocess, sys, tempfile, wave
import numpy as np
from scipy.signal import butter, lfilter, resample_poly, sosfilt

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
MODEL = sys.argv[1]
SR, FPS = 48000, 30
GUION = json.load(open(os.path.join(HERE, "guion_cine.json"), encoding="utf-8"))
rng = np.random.default_rng(11)


# ----------------------------------------------------------------- utilidades
def read_wav(path):
    with wave.open(path) as w:
        sr = w.getframerate()
        x = np.frombuffer(w.readframes(w.getnframes()), dtype=np.int16).astype(np.float64) / 32768
    return resample_poly(x, SR, sr) if sr != SR else x


def trim(x, thr=0.012):
    idx = np.where(np.abs(x) > thr)[0]
    return x[max(idx[0] - 500, 0): idx[-1] + 2000] if len(idx) else x


def tts(text, length=0.97):
    with tempfile.TemporaryDirectory() as tmp:
        out = os.path.join(tmp, "v.wav")
        subprocess.run([sys.executable, "-m", "piper", "-m", MODEL, "-f", out, "--length-scale", str(length),
                        "--noise-scale", "0.55", "--noise-w-scale", "0.7", "--sentence-silence", "0.1"],
                       input=text.encode("utf-8"), check=True, capture_output=True)
        x = trim(read_wav(out))
    # narrador algo más grave: bajamos el tono ~5 % (resample) y compensamos
    return resample_poly(x, 100, 95)


def lowpass(x, f, order=2):
    return sosfilt(butter(order, f, "low", fs=SR, output="sos"), x)


def highpass(x, f, order=2):
    return sosfilt(butter(order, f, "high", fs=SR, output="sos"), x)


def reverb(x, decay=2.2, wet=0.3, seed=1):
    """Reverb de convolución con respuesta de ruido decreciente (estéreo-ish mono)."""
    r = np.random.default_rng(seed)
    n = int(decay * SR)
    ir = r.standard_normal(n) * np.exp(-np.arange(n) / SR * (6.9 / decay))
    ir = lowpass(ir, 5000)
    ir /= np.sqrt(np.sum(ir ** 2))
    from scipy.signal import fftconvolve
    y = fftconvolve(x, ir)[: len(x)]
    return x * (1 - wet) + y * wet * 0.9


# ----------------------------------------------------------------- 1. narrador
lineas = []  # cada una: (id, [clips], partes?)
for l in GUION:
    if l["id"] in ("sin", "lema"):
        trozos = [p.strip() for p in l["voz"].split(".") if p.strip()]
        clips = [tts(p + ".", 0.95) for p in trozos]
    else:
        clips = [tts(l["voz"])]
    lineas.append(clips)

t = 0.0
cues = {}
subs, escenas_ini, golpes = [], [], {}
for l, clips in zip(GUION, lineas):
    t += l["pausa"]
    ini = t
    if len(clips) == 1:
        voz_pos = [(t, clips[0])]
        t += len(clips[0]) / SR
    else:
        # cada frase en una "parte" de rejilla rítmica fija
        paso = max(len(c) for c in clips) / SR + 0.18
        voz_pos = [(t + i * paso, c) for i, c in enumerate(clips)]
        golpes[l["id"]] = [round(ini + i * paso, 3) for i in range(len(clips))]
        t = voz_pos[-1][0] + len(clips[-1]) / SR
    subs.append({"id": l["id"], "texto": l["sub"], "inicio": ini, "fin": t, "voz": voz_pos})
    t += l["extra"]
TOTAL = t + 0.2
N = int(TOTAL * SR)
tt = np.arange(N) / SR

voz = np.zeros(N)
for s in subs:
    for (p, c) in s["voz"]:
        i0 = int(p * SR)
        voz[i0:i0 + len(c)] += c[: N - i0]
voz = highpass(voz, 90)
voz = reverb(voz, decay=0.9, wet=0.12, seed=3)
voz *= 0.9 / np.abs(voz).max()

# planos: empiezan un poco antes que su frase (el primero en 0)
LEAD = 0.22
starts = [0.0] + [s["inicio"] - LEAD for s in subs[1:]]
escenas = []
for i, s in enumerate(subs):
    a, b = starts[i], (starts[i + 1] if i + 1 < len(subs) else TOTAL)
    escenas.append({"id": s["id"], "from": round(a * FPS), "dur": round(b * FPS) - round(a * FPS)})
S = {s["id"]: s for s in subs}
HIT_HOY = S["hastahoy"]["inicio"] - 0.04              # golpe "Hasta hoy."
TAP = S["toque"]["inicio"] + 0.62                     # el móvil toca la tarjeta
REVEAL = S["presenta"]["inicio"] - LEAD               # aparece la tarjeta
cues = {"hit_hoy": HIT_HOY, "tap": TAP, "reveal": REVEAL,
        "golpes_sin": golpes["sin"], "golpes_lema": golpes["lema"]}

# ----------------------------------------------------------------- 2. música
mus = np.zeros(N)
sfx = np.zeros(N)


def put(buf, sig, at, g=1.0):
    i0 = int(at * SR)
    if i0 < 0:
        sig, i0 = sig[-i0:], 0
    if i0 >= N:
        return
    n = min(len(sig), N - i0)
    buf[i0:i0 + n] += sig[:n] * g


def env_adsr(n, a=0.01, r=0.5):
    x = np.arange(n) / SR
    return np.minimum(1, x / max(a, 1e-4)) * np.exp(-x / r)


def saw(f, dur, harm=24):
    x = np.arange(int(dur * SR)) / SR
    return sum(((-1) ** (k + 1)) * np.sin(2 * np.pi * f * k * x) / k for k in range(1, harm + 1) if f * k < 16000)


def note(f):  # midi -> Hz
    return 440 * 2 ** ((f - 69) / 12)


# --- Acto I: tensión (drone en Re menor, latido, piano de caja de música) ---
A_END = HIT_HOY - 0.5
dr = np.zeros(N)
for m, g in [(38, 0.5), (38.08, 0.4), (45, 0.3), (50, 0.12)]:
    f = note(m)
    dr += np.sin(2 * np.pi * f * tt + rng.uniform(0, 6)) * g
    dr += np.sin(2 * np.pi * 2 * f * tt) * g * 0.25
fade_a = np.clip(tt / 1.0, 0, 1) * np.clip((A_END - tt) / 0.25, 0, 1)
mus += dr * 0.16 * fade_a
# latido
k = 0.25
while k < A_END - 0.3:
    for d, g in [(0, 1.0), (0.24, 0.6)]:
        n = int(0.3 * SR); x = np.arange(n) / SR
        put(mus, np.sin(2 * np.pi * (48 + 30 * np.exp(-x * 25)) * x) * np.exp(-x * 14) * g, k + d, 0.55)
    k += 1.05
# piano "caja de música" que se apaga (estrellas que se escapan)
pn = [74, 77, 81, 79, 74, 72, 69]
for i, m in enumerate(pn):
    at = 0.4 + i * 0.62
    if at > A_END - 0.4:
        break
    n = int(1.6 * SR); x = np.arange(n) / SR; f = note(m)
    tone = (np.sin(2 * np.pi * f * x) + 0.3 * np.sin(4 * np.pi * f * x) + 0.12 * np.sin(6 * np.pi * f * x)) * np.exp(-x * 2.2)
    put(mus, tone * np.minimum(1, x / 0.004), at, 0.12 * (1 - i * 0.07))
# swell inverso hacia el corte
n = int(1.4 * SR); x = np.arange(n) / SR
sw = lowpass(rng.standard_normal(n), 3000) * (x / x[-1]) ** 3
put(sfx, sw, A_END - 1.4 + 0.15, 0.22)

# --- Golpe "Hasta hoy.": braam + sub + crash ---
def braam(dur=3.2):
    x = np.arange(int(dur * SR)) / SR
    s = sum(saw(note(m) * (1 + d), dur, 30) for m in (26, 38) for d in (-0.004, 0.0, 0.005))
    cutoff = 200 + 2400 * np.exp(-x * 3)
    out = np.zeros_like(s)
    # filtro dinámico por bloques
    blk = 1024
    for i in range(0, len(s), blk):
        sos = butter(2, cutoff[i], "low", fs=SR, output="sos")
        out[i:i + blk] = sosfilt(sos, s[i:i + blk])
    return out * env_adsr(len(x), 0.02, 1.2)


def boom(dur=2.0, f0=90, f1=32):
    x = np.arange(int(dur * SR)) / SR
    ph = 2 * np.pi * np.cumsum(f1 + (f0 - f1) * np.exp(-x * 8)) / SR
    return np.sin(ph) * np.exp(-x * 2.2)


def crash(dur=2.5):
    x = np.arange(int(dur * SR)) / SR
    return highpass(rng.standard_normal(len(x)), 3500) * np.exp(-x * 2.0) * 0.35


put(sfx, braam(), HIT_HOY, 0.55)
put(sfx, boom(), HIT_HOY, 0.9)
put(sfx, crash(), HIT_HOY, 0.5)

# --- Acto II: revelación, arpegio pulsante que crece hasta el toque ---
B0, B1 = REVEAL + 0.3, TAP - 0.12
prog = [(50, [62, 65, 69]), (46, [58, 62, 65]), (41, [57, 60, 65]), (48, [60, 64, 67])]  # Dm Bb F C
step = 60 / 112 / 4
k, i = B0, 0
while k < B1:
    bajo, ac = prog[(i // 16) % 4]
    prog_amt = (k - B0) / max(B1 - B0, 1e-3)
    f = note(ac[i % 3] + (12 if (i // 3) % 2 else 0))
    n = int(step * 0.9 * SR); x = np.arange(n) / SR
    pl = lowpass(np.sign(np.sin(2 * np.pi * f * x)) * 0.4 + np.sin(2 * np.pi * f * x), 900 + 5000 * prog_amt)
    put(mus, pl * np.exp(-x * 9), k, 0.09 + 0.08 * prog_amt)
    if i % 4 == 0:
        n = int(step * 4 * SR); x = np.arange(n) / SR
        put(mus, np.sin(2 * np.pi * note(bajo) * x) * np.exp(-x * 1.5), k, 0.22 * (0.4 + prog_amt))
    k += step
    i += 1
# pad de revelación
padn = int((B1 - REVEAL) * SR); x = np.arange(padn) / SR
pad = sum(np.sin(2 * np.pi * note(m) * x + j) for j, m in enumerate([50, 57, 62, 65, 69]))
put(mus, lowpass(pad, 1500) * np.minimum(1, x / 1.5) * 0.05, REVEAL, 1.0)
# riser hacia el toque
n = int(1.6 * SR); x = np.arange(n) / SR
rs = highpass(rng.standard_normal(n), 800) * (x / x[-1]) ** 2.5
rs += np.sin(2 * np.pi * np.cumsum(200 + 1800 * (x / x[-1]) ** 2) / SR) * (x / x[-1]) ** 2 * 0.3
put(sfx, rs, TAP - 1.6 - 0.12, 0.25)

# --- EL TOQUE: impacto + campanas de cristal + estrellas que vuelven ---
put(sfx, boom(1.6, 120, 40), TAP, 0.9)
for j, m in enumerate([88, 93, 96, 100, 105]):
    n = int(1.8 * SR); x = np.arange(n) / SR; f = note(m)
    put(sfx, (np.sin(2 * np.pi * f * x) + 0.4 * np.sin(2 * np.pi * f * 2.76 * x)) * np.exp(-x * 3.2), TAP + j * 0.07, 0.10)
n = int(1.3 * SR); x = np.arange(n) / SR
gl = np.sin(2 * np.pi * np.cumsum(600 + 2600 * (x / x[-1])) / SR) * np.sin(np.pi * x / x[-1]) * 0.25
put(sfx, gl, TAP + 0.25, 0.35)

# --- Acto III: ritmo (anclado a los golpes de "Sin apps / Sin códigos / Sin esperas") ---
gs = golpes["sin"]
P = (gs[1] - gs[0]) / 2          # 2 negras por golpe
C0 = TAP + 0.6
C1 = S["lema"]["inicio"] - 0.5
beat0 = gs[0] - P * np.ceil((gs[0] - C0) / P)


def kick():
    n = int(0.35 * SR); x = np.arange(n) / SR
    return np.sin(2 * np.pi * np.cumsum(45 + 120 * np.exp(-x * 32)) / SR) * np.exp(-x * 8)


def clap():
    n = int(0.25 * SR); x = np.arange(n) / SR
    return highpass(rng.standard_normal(n), 1200) * np.exp(-x * 18) * 0.5


def hat():
    n = int(0.06 * SR); x = np.arange(n) / SR
    return highpass(rng.standard_normal(n), 7000) * np.exp(-x * 80) * 0.25


b, i = beat0, 0
chords = [(50, [62, 65, 69]), (46, [58, 62, 65]), (41, [57, 60, 65]), (48, [60, 64, 67])]
mel_start = S["melilla"]["inicio"] - 0.3
while b < C1:
    put(mus, kick(), b, 0.75)
    if i % 2 == 1:
        put(mus, clap(), b, 0.6)
    put(mus, hat(), b + P / 2, 0.8)
    bajo, ac = chords[(i // 4) % 4]
    if b >= mel_start:  # en "Melilla" pasamos a modo mayor, luminoso (F C Dm Bb -> F)
        bajo, ac = [(41, [65, 69, 72]), (48, [64, 67, 72]), (50, [62, 65, 69]), (46, [62, 65, 70])][(i // 4) % 4]
    n = int(P * SR); x = np.arange(n) / SR
    put(mus, lowpass(saw(note(bajo), P, 12), 400) * np.exp(-x * 3), b, 0.3)
    for h in range(2):
        f = note(ac[(i * 2 + h) % 3] + 12)
        n = int(P / 2 * SR); x = np.arange(n) / SR
        put(mus, lowpass(saw(f, P / 2, 10), 2500) * np.exp(-x * 10), b + h * P / 2, 0.06)
    b += P
    i += 1
for g in gs:  # golpes de montaje
    put(sfx, boom(0.9, 140, 50), g - 0.02, 0.7)
    n = int(0.4 * SR); x = np.arange(n) / SR
    put(sfx, lowpass(rng.standard_normal(n), 4000) * np.sin(np.pi * x / x[-1]) ** 2 * 0.5, g - 0.2, 0.6)

# --- Lema: dos golpes enormes + cola, luego CTA con pad suave ---
for j, g in enumerate(golpes["lema"]):
    put(sfx, braam(2.4) if j == 1 else boom(1.6, 100, 35), g - 0.03, 0.5 if j == 1 else 0.85)
    put(sfx, crash(2.0), g - 0.03, 0.35)
cta0 = S["cta"]["inicio"] - 0.4
n = int((TOTAL - cta0) * SR); x = np.arange(n) / SR
pad = sum(np.sin(2 * np.pi * note(m) * x + j) for j, m in enumerate([53, 60, 65, 69, 72]))
put(mus, lowpass(pad, 1800) * np.minimum(1, x / 0.8) * np.clip((x[-1] - x) / 1.5, 0, 1) * 0.06, cta0, 1.0)
put(sfx, (np.sin(2 * np.pi * note(96) * x[: SR * 2]) * np.exp(-x[: SR * 2] * 2.5)), TOTAL - 2.3, 0.12)

# whooshes suaves en cada corte (excepto los ya acentuados)
acentuados = {"hastahoy", "toque", "sin", "lema"}
for e in escenas[1:]:
    if e["id"] in acentuados:
        continue
    n = int(0.45 * SR); x = np.arange(n) / SR
    put(sfx, lowpass(rng.standard_normal(n), 2500) * np.sin(np.pi * x / x[-1]) ** 2 * 0.4, e["from"] / FPS - 0.25, 0.5)

# silencio dramático antes de "Hasta hoy."
gate = np.ones(N)
g0, g1 = int((HIT_HOY - 0.5) * SR), int(HIT_HOY * SR)
gate[g0:g1] = 0.0
mus *= gate

# ----------------------------------------------------------------- 3. mezcla
mus = reverb(mus, 2.4, 0.25, seed=5)
sfx = reverb(sfx, 2.8, 0.3, seed=7)
ev = lfilter([0.003], [1, -0.997], np.abs(voz))
ev /= max(ev.max(), 1e-6)
duck = 1 - 0.6 * np.clip(ev * 4, 0, 1)
mix = voz + mus * 0.75 * duck + sfx * 0.7 * (1 - 0.35 * np.clip(ev * 4, 0, 1))
mix = np.tanh(mix * 1.3) / np.tanh(1.3)  # pegamento suave
mix *= 0.93 / np.abs(mix).max()

with wave.open(os.path.join(ROOT, "public", "mezcla_cine.wav"), "w") as w:
    w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR)
    w.writeframes((mix * 32767).astype(np.int16).tobytes())

F = lambda s: round(s * FPS)
json.dump({
    "fps": FPS, "total": F(TOTAL), "escenas": escenas,
    "cues": {"hit_hoy": F(cues["hit_hoy"]), "tap": F(cues["tap"]), "reveal": F(cues["reveal"]),
             "golpes_sin": [F(g) for g in cues["golpes_sin"]], "golpes_lema": [F(g) for g in cues["golpes_lema"]]},
    "subs": [{"texto": s["texto"], "from": F(s["inicio"]), "dur": F(s["fin"] - s["inicio"]) + 8} for s in subs],
}, open(os.path.join(ROOT, "src", "timings_cine.json"), "w", encoding="utf-8"), ensure_ascii=False, indent=1)


def ts(x):
    h, r = divmod(x, 3600); m, s = divmod(r, 60)
    return f"{int(h):02d}:{int(m):02d}:{int(s):02d},{int(round((s % 1) * 1000)):03d}"


with open(os.path.join(ROOT, "subtitulos_cine.srt"), "w", encoding="utf-8") as f:
    for i, s in enumerate(subs, 1):
        f.write(f"{i}\n{ts(s['inicio'])} --> {ts(s['fin'] + 0.25)}\n{s['texto']}\n\n")

print(f"TOTAL {TOTAL:.2f}s  hit_hoy {HIT_HOY:.2f}  tap {TAP:.2f}  sin {gs}  lema {golpes['lema']}")
for e in escenas:
    print(f"  {e['id']:9s} {e['from']/FPS:6.2f}s  +{e['dur']/FPS:4.2f}s")
