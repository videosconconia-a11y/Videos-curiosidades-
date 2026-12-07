# Música de reality de citas (pop romántico en Do mayor), tensión en cada cita, efectos de comedia y mezcla con ducking. Salida: mix.wav
import os, sys, wave, json
import numpy as np
from scipy.signal import lfilter, butter
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
from script_data import TOTAL, SHOTS

SR = 48000
N = int(SR * (TOTAL + 0.5)); T = np.arange(N) / SR
rng = np.random.default_rng(51)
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
def piano(notes, at, d=1.4, g=0.06, pan=0.15):
    for m in notes:
        s = tt(d); f = mid(m)
        x = sum(np.sin(2 * np.pi * f * k * s) * np.exp(-s * (2 + k)) / k for k in (1, 2, 3))
        put(mus, x * np.minimum(1, s / 0.004), at, g, pan)
def strings(notes, at, d, g=0.05, fc=2200):
    x = np.zeros(int(d * SR)); s = tt(d)
    for m in notes:
        for det in (-0.004, 0, 0.005):
            x += 2 * ((np.cumsum(mid(m) * (1 + det) * (1 + 0.003 * np.sin(2 * np.pi * 5 * s))) / SR) % 1) - 1
    put(mus, lp(x * np.minimum(1, s / 0.3) * np.minimum(1, (d - s) / 0.3), fc) / len(notes), at, g)
def kick(at, g=0.5):
    s = tt(0.35); put(mus, np.sin(2 * np.pi * np.cumsum(45 + 110 * np.exp(-s * 30)) / SR) * np.exp(-s * 8), at, g)
def clap(at, g=0.2):
    s = tt(0.2); put(mus, hp(rng.standard_normal(len(s)), 1500) * np.exp(-s * 25), at, g, 0.1)
def shaker(at, g=0.03):
    s = tt(0.08); put(mus, hp(rng.standard_normal(len(s)), 6000) * np.sin(np.pi * s / 0.08), at, g, 0.4)
def bass(m, at, d, g=0.3):
    s = tt(d); put(mus, lp(np.sin(2 * np.pi * mid(m) * s) + 0.3 * saw(mid(m), d), 500) * np.minimum(1, (d - s) / 0.03), at, g)
def bell(m, at, g=0.06):
    s = tt(1.2); put(mus, (np.sin(2 * np.pi * mid(m) * s) + 0.4 * np.sin(2 * np.pi * mid(m) * 2.76 * s)) * np.exp(-s * 4), at, g, rng.uniform(-0.4, 0.4))

# Do – Sol – Lam – Fa, 100 BPM
B = 0.6
PROG = [(36, [60, 64, 67]), (43, [59, 62, 67]), (45, [60, 64, 69]), (41, [60, 65, 69])]
def groove(t0, t1, full=True):
    t = t0; bar = 0
    while t < t1 - 0.01:
        root, ch = PROG[bar % 4]
        for k in range(4):
            at = t + k * B
            if at >= t1: break
            if full: kick(at, 0.4 if k % 2 == 0 else 0.0);
            if full and k % 2 == 1: clap(at, 0.15)
            shaker(at); shaker(at + B / 2)
            bass(root + (0 if k < 2 else 7), at, B * 0.9, 0.25 if full else 0.15)
            piano([c + 12 for c in ch], at + B / 2, 0.5, 0.035)
        piano(ch, t, 2.4, 0.05)
        t += 4 * B; bar += 1

groove(0.0, 2.6, full=True)
def tension(t0, d):   # suspense: tic-tac de pizzicatos
    for k in range(int(d / 0.25)):
        piano([48 + (k % 2) * 7], t0 + k * 0.25, 0.25, 0.05, 0)
for (a, b, n) in SHOTS:
    if n in ("entra_papel", "entra_pizarra", "entra_qr"): tension(a, b - a)
groove(5.3, 10.1, full=False)
groove(12.8, 16.6, full=False)
tension(19.4, 4.1)
# última cita: arpa + cuerdas románticas, luego el estribillo
for i, m in enumerate([60, 64, 67, 72, 76, 79, 84, 88]):
    s_ = tt(1.5); put(mus, np.sin(2 * np.pi * mid(m) * s_) * np.exp(-s_ * 3), 24.9 + i * 0.05, 0.07, -0.5 + i * 0.13)
strings([60, 64, 67, 72], 24.9, 4.2, 0.09)
piano([72, 76, 79], 26.4, 2.4, 0.05)
groove(29.1, 35.9, full=True)
for k in range(11): bell([84, 88, 91, 96][k % 4], 29.1 + k * 0.6)
# los rechazados: piano triste en menor
for i, ch in enumerate([[57, 60, 64], [53, 57, 60], [55, 59, 62], [52, 56, 59]]):
    piano(ch, 35.95 + i * 0.6, 1.2, 0.06)
groove(38.3, 44.4, full=True)
strings([60, 64, 67, 72, 76], 38.3, 6.4, 0.06)
piano([48, 60, 64, 67, 72], 43.9, 1.8, 0.07)

# ---------- efectos
def whoosh(d=0.4):
    x = rng.standard_normal(int(d * SR)); y = np.zeros_like(x); seg = 2400
    for i in range(0, len(x), seg): y[i:i + seg] = lp(x[i:i + seg], 400 + 5000 * np.sin(np.pi * i / len(x)))
    return y * np.sin(np.pi * tt(d) / d) ** 2
for (a, b, n) in SHOTS[1:]: put(sfx, whoosh(0.35), a - 0.2, 0.08, rng.uniform(-0.4, 0.4))
def buzzer(at, g=0.18):   # «¡MEEEC!»
    s = tt(0.32); put(sfx, lp(np.sign(np.sin(2 * np.pi * 110 * s)) + np.sign(np.sin(2 * np.pi * 116 * s)), 1800) * np.minimum(1, (0.32 - s) / 0.04), at, g)
buzzer(9.95); buzzer(16.5); buzzer(23.4)
def steps(t0, d, g=0.12):   # pasitos de entrada
    for k in range(int(d / 0.18)):
        s = tt(0.06); put(sfx, lp(rng.standard_normal(len(s)), 900) * np.exp(-s * 60), t0 + k * 0.18, g, 0.4)
steps(2.65, 1.0); steps(11.05, 0.8); steps(17.75, 0.7)
s = tt(0.5); put(sfx, np.sin(2 * np.pi * np.cumsum(300 + 900 * (s / 0.5) ** 2) / SR) * np.exp(-s * 3), 21.5, 0.04)   # «beep» del enfoque
for k in range(6):   # disparos de cámara fallidos en el visor
    s = tt(0.08); put(sfx, hp(rng.standard_normal(len(s)), 2500) * np.exp(-s * 60), 21.6 + k * 0.3, 0.05)
s = tt(0.35); put(sfx, hp(np.sin(2 * np.pi * np.cumsum(1500 - 1200 * s / 0.35) / SR), 300) * np.exp(-s * 6), 28.6, 0.06)   # «muac»
TAP = 29.1
s = tt(0.03); put(sfx, hp(rng.standard_normal(len(s)), 2000) * np.exp(-s * 250), TAP, 0.5)
for i, m in enumerate([84, 88, 91, 96, 100]):
    s = tt(1.0); put(sfx, np.sin(2 * np.pi * mid(m) * s) * np.exp(-s * 5), TAP + 0.03 + i * 0.06, 0.13)
s = tt(1.2); put(sfx, lp(rng.standard_normal(len(s)), 3000) * np.exp(-s * 3) * 0.5, TAP + 0.1, 0.15)   # aplausos/«oooh»
for k in range(25):
    s = tt(0.05); put(sfx, hp(rng.standard_normal(len(s)), 1200) * np.exp(-s * 80), TAP + 0.1 + rng.uniform(0, 1.5), 0.1, rng.uniform(-0.6, 0.6))

# ---------- mezcla + ducking
with wave.open(os.path.join(HERE, "voice.wav")) as w:
    v = np.frombuffer(w.readframes(w.getnframes()), np.int16).astype(float) / 32768
v = np.pad(v, (0, max(0, N - len(v))))[:N]
env = lfilter([1 - 0.9995], [1, -0.9995], np.abs(v)); env = np.convolve(env, np.ones(7200) / 7200, "same")
k = np.clip(env / (env.max() * 0.2), 0, 1)
music = mus * (1 - 0.86 * k)[None] * 0.8 + sfx * (1 - 0.45 * k)[None] * 0.85
for a, b, who, _ in json.load(open(os.path.join(HERE, "tmp", "voice_timing.json"))):
    i0, i1 = int(a * SR), int(b * SR)
    print(f"  voz/fondo {a:5.1f}s [{who}]: {20 * np.log10(np.sqrt(np.mean(v[i0:i1] ** 2)) / (np.sqrt(np.mean(music[:, i0:i1] ** 2)) + 1e-9)):+.1f} dB")
mix = music + v[None]
mix *= np.clip((TOTAL + 0.2 - T) / 0.5, 0, 1)[None]
mix = np.tanh(mix * 1.2) / np.tanh(1.2); mix /= np.abs(mix).max() / 0.92
with wave.open(os.path.join(HERE, "mix.wav"), "wb") as w:
    w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes((mix.T * 32767).astype(np.int16).tobytes())
print("ok", N / SR)
