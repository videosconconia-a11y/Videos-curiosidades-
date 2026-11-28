# Música de expectación + synthwave, efectos de ciencia ficción y de comedia, mezcla con voces (ducking). Salida: mix.wav
import os, sys, wave, json
import numpy as np
from scipy.signal import lfilter, butter
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
from script_data import TOTAL, SHOTS

SR = 48000
N = int(SR * (TOTAL + 0.5)); T = np.arange(N) / SR
rng = np.random.default_rng(31)
mus = np.zeros((2, N)); sfx = np.zeros((2, N))
def put(buf, x, at, g=1.0, pan=0.0):
    i0 = int(at * SR); n = min(len(x), N - i0)
    if n > 0 and i0 >= 0:
        buf[0, i0:i0 + n] += x[:n] * g * (1 - pan); buf[1, i0:i0 + n] += x[:n] * g * (1 + pan)
def tt(d): return np.arange(int(d * SR)) / SR
def lp(x, fc, o=2): b, a = butter(o, min(fc, SR / 2 - 100) / (SR / 2)); return lfilter(b, a, x)
def hp(x, fc, o=2): b, a = butter(o, fc / (SR / 2), "high"); return lfilter(b, a, x)
def mid(m): return 440 * 2 ** ((m - 69) / 12)
def saw(f, d, det=0.0): s = tt(d); return 2 * ((s * f * (1 + det)) % 1) - 1

def pad(notes, at, d, g=0.05, fc=1800):
    x = np.zeros(int(d * SR))
    for m in notes:
        for det in (-0.006, 0, 0.006): x += saw(mid(m), d, det)
    s = tt(d); env = np.minimum(1, s / 0.4) * np.minimum(1, (d - s) / 0.4)
    put(mus, lp(x * env, fc), at, g / len(notes), 0)

def kick(at, g=0.8):
    s = tt(0.4); f = 45 + 120 * np.exp(-s * 30)
    put(mus, np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-s * 7), at, g)
def snare(at, g=0.3):
    s = tt(0.25); put(mus, hp(rng.standard_normal(len(s)), 1200) * np.exp(-s * 20) + np.sin(2 * np.pi * 190 * s) * np.exp(-s * 30) * 0.5, at, g, 0.1)
def hat(at, g=0.07):
    s = tt(0.06); put(mus, hp(rng.standard_normal(len(s)), 7000) * np.exp(-s * 70), at, g, 0.3)
def bass(m, at, d, g=0.35, fc=600):
    s = tt(d); x = saw(mid(m), d) * 0.6 + np.sin(2 * np.pi * mid(m) * s)
    put(mus, lp(x * np.minimum(1, (d - s) / 0.02), fc), at, g)
def pluck(m, at, g=0.05, pan=0.0):
    s = tt(0.18); x = np.sign(np.sin(2 * np.pi * mid(m) * s)) * np.exp(-s * 25)
    put(mus, lp(x, 4500), at, g, pan)

# ---------- 0–10 s: expectación (ostinato en La menor, 110 BPM)
B = 60 / 110
prog = [(45, [57, 60, 64]), (41, [57, 60, 65]), (43, [55, 59, 62]), (44, [56, 59, 64])]
t0 = 0.3
while t0 < 10.0:
    bar = int((t0 - 0.3) / (4 * B)) % 4
    root, ch = prog[bar]
    for k in range(16):
        at = t0 + k * B / 4
        if at >= 10.0: break
        bass(root + (12 if k % 4 == 2 else 0), at, B / 4 * 0.9, 0.22, 500)
        if k % 2 == 0: hat(at, 0.04)
        if at > 2.6 and k % 4 == 0: kick(at, 0.55)
    pad(ch, t0, 4 * B, 0.06, 1400)
    t0 += 4 * B
# ---------- 10–15.4: seco (solo reloj), corte en «30 euros»
for k in range(int((14.1 - 10.0) / 0.5)):
    s = tt(0.03); put(mus, hp(rng.standard_normal(len(s)), 3000) * np.exp(-s * 200), 10.0 + k * 0.5, 0.12, 0.4 * (-1) ** k)
# ---------- 15.4–19: revelación
pad([57, 64, 69, 72], 15.4, 3.6, 0.08, 3500)
for i, m in enumerate([69, 72, 76, 81, 84, 88]): pluck(m, 15.45 + i * 0.12, 0.05, -0.5 + i * 0.2)
# ---------- 19–38.6: synthwave 120 BPM (más filtrado bajo los diálogos 24–30)
B2 = 0.5
prog2 = [(45, [57, 60, 64, 69]), (41, [53, 57, 60, 65]), (48, [55, 60, 64, 67]), (43, [55, 59, 62, 67])]
t0 = 19.0
while t0 < 38.6:
    bar = int((t0 - 19.0) / (4 * B2)) % 4
    root, ch = prog2[bar]
    soft = 24.0 <= t0 < 30.0
    for k in range(8):
        at = t0 + k * B2 / 2
        if at >= 38.6: break
        if k % 2 == 0: kick(at, 0.5 if soft or at >= 30 else 0.75)
        if k in (2, 6) and not soft: snare(at, 0.3)
        hat(at + B2 / 4, 0.05)
        bass(root + (12 if k % 2 else 0), at, B2 / 2 * 0.85, 0.28, 350 if soft else 900)
        if not soft: pluck(ch[k % 4] + 12, at, 0.035, 0.4 if k % 2 else -0.4)
    pad(ch, t0, 4 * B2, 0.06, 1000 if soft else 2600)
    t0 += 4 * B2
# ---------- 38.6–43.6: cierre
pad([57, 64, 69, 72, 76], 38.6, 4.6, 0.09, 3000)
kick(38.6, 0.9)

# ---------------- efectos
def whoosh(d=0.4, up=True):
    x = rng.standard_normal(int(d * SR)); y = np.zeros_like(x); seg = 2400
    for i in range(0, len(x), seg):
        fr = i / len(x); y[i:i + seg] = lp(x[i:i + seg], 400 + 6000 * (fr if up else 1 - fr))
    return y * np.sin(np.pi * tt(d) / d) ** 2
def braam(at, g=0.5, m=33):
    s = tt(2.4); x = sum(saw(mid(m + o), 2.4, det) for o in (0, 12, 19) for det in (-0.01, 0, 0.01))
    put(sfx, lp(x, 700) * np.minimum(1, s / 0.03) * np.exp(-s * 1.1) / 6, at, g)
def zap(at, d=1.0, g=0.25, up=True):
    s = tt(d); f = (300 + 2500 * (s / d)) if up else (2800 - 2500 * (s / d))
    x = np.sign(np.sin(2 * np.pi * np.cumsum(f) / SR)) * 0.4 + hp(rng.standard_normal(len(s)), 3000) * 0.3 * (rng.random(len(s)) > 0.7)
    put(sfx, lp(x, 6000) * np.sin(np.pi * s / d), at, g)
def boom(at, g=0.6):
    s = tt(1.6); f = 30 + 80 * np.exp(-s * 6)
    put(sfx, np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-s * 2.5) + lp(rng.standard_normal(len(s)), 300) * np.exp(-s * 6), at, g)
def ding(at, notes, g=0.2):
    for i, m in enumerate(notes):
        s = tt(1.0); put(sfx, (np.sin(2 * np.pi * mid(m) * s) + 0.3 * np.sin(4 * np.pi * mid(m) * s)) * np.exp(-s * 5), at + i * 0.05, g)
def beep(at, f=1400, d=0.12, g=0.08):
    s = tt(d); put(sfx, np.sign(np.sin(2 * np.pi * f * s)) * np.minimum(1, (d - s) / 0.01), at, g)

# teletransporte
zap(0.0, 1.1, 0.3, True); braam(0.75, 0.4); boom(0.75, 0.5)
for at in np.arange(0.2, 1.6, 0.07): put(sfx, hp(rng.standard_normal(400), 2500), at + rng.uniform(0, 0.05), 0.15, rng.uniform(-0.6, 0.6))  # chispas
# cortes
for (a, b, n) in SHOTS[1:]: put(sfx, whoosh(0.35), a - 0.2, 0.1, rng.uniform(-0.4, 0.4))
braam(5.55, 0.45, 31)                                       # «¡Peor!»
for k in range(8): beep(7.7 + k * 0.28, 1200 if k % 2 else 900, 0.14, 0.06)   # alarma holograma
# «30 euros»: rayado de disco + caja registradora
s = tt(0.5); put(sfx, lp(np.sin(2 * np.pi * np.cumsum(800 * (1 - s / 0.5) ** 2 + 80) / SR) * (1 + rng.standard_normal(len(s)) * 0.3), 3000), 13.6, 0.25)
s = tt(0.8); put(sfx, hp(rng.standard_normal(len(s)), 4000) * np.exp(-s * 30) * 0.6 + np.sin(2 * np.pi * 2637 * s) * np.exp(-s * 4) + np.sin(2 * np.pi * 3520 * s) * np.exp(-s * 5), 14.15, 0.18)
ding(15.45, [81, 88, 93], 0.1)                              # aparece la etiqueta
TAP = 17.88
s = tt(0.03); put(sfx, hp(rng.standard_normal(len(s)), 2000) * np.exp(-s * 250), TAP, 0.5)
ding(TAP + 0.02, [84, 88, 91, 96], 0.16)
for at in (19.0, 20.0, 20.8, 21.8): beep(at, 1800, 0.05, 0.08); ding(at + 0.02, [96], 0.05)   # pantallas
# ba-dum-tss tras el remate
for i, (f, g) in enumerate([(180, 0.35), (140, 0.35)]):
    s = tt(0.2); put(sfx, np.sin(2 * np.pi * f * s) * np.exp(-s * 18), 29.75 + i * 0.16, g)
s = tt(0.9); put(sfx, hp(rng.standard_normal(len(s)), 5000) * np.exp(-s * 4), 30.07, 0.18)
boom(30.0, 0.25); boom(38.6, 0.55)
zap(42.4, 0.9, 0.25, False)                                 # vuelve a 2050

# ---------------- mezcla + ducking
with wave.open(os.path.join(HERE, "voice.wav")) as w:
    v = np.frombuffer(w.readframes(w.getnframes()), np.int16).astype(float) / 32768
v = np.pad(v, (0, max(0, N - len(v))))[:N]
env = lfilter([1 - 0.9995], [1, -0.9995], np.abs(v)); env = np.convolve(env, np.ones(7200) / 7200, "same")
k = np.clip(env / (env.max() * 0.2), 0, 1)
music = mus * (1 - 0.86 * k)[None] * 0.75 + sfx * (1 - 0.55 * k)[None] * 0.85
for a, b, who, _ in json.load(open(os.path.join(HERE, "tmp", "voice_timing.json"))):
    i0, i1 = int(a * SR), int(b * SR)
    print(f"  voz/fondo {a:5.1f}s: {20 * np.log10(np.sqrt(np.mean(v[i0:i1] ** 2)) / (np.sqrt(np.mean(music[:, i0:i1] ** 2)) + 1e-9)):+.1f} dB")
mix = music + v[None]
mix *= np.clip((TOTAL + 0.2 - T) / 0.5, 0, 1)[None]
mix = np.tanh(mix * 1.2) / np.tanh(1.2); mix /= np.abs(mix).max() / 0.92
with wave.open(os.path.join(HERE, "mix.wav"), "wb") as w:
    w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes((mix.T * 32767).astype(np.int16).tobytes())
print("ok", N / SR)
