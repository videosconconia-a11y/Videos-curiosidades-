# Jazz de cine negro (Re menor, swing lento), lluvia, truenos y efectos de investigación; cambia a swing alegre al resolver el caso.
import os, sys, wave, json
import numpy as np
from scipy.signal import lfilter, butter
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
from script_data import TOTAL, SHOTS

SR = 48000
N = int(SR * (TOTAL + 0.5)); T = np.arange(N) / SR
rng = np.random.default_rng(41)
mus = np.zeros((2, N)); sfx = np.zeros((2, N))
def put(buf, x, at, g=1.0, pan=0.0):
    i0 = int(at * SR); n = min(len(x), N - i0)
    if n > 0 and i0 >= 0:
        buf[0, i0:i0 + n] += x[:n] * g * (1 - pan); buf[1, i0:i0 + n] += x[:n] * g * (1 + pan)
def tt(d): return np.arange(int(d * SR)) / SR
def lp(x, fc, o=2): b, a = butter(o, min(fc, SR / 2 - 100) / (SR / 2)); return lfilter(b, a, x)
def hp(x, fc, o=2): b, a = butter(o, fc / (SR / 2), "high"); return lfilter(b, a, x)
def bp(x, f1, f2): b, a = butter(2, [f1 / (SR / 2), f2 / (SR / 2)], "band"); return lfilter(b, a, x)
def mid(m): return 440 * 2 ** ((m - 69) / 12)

def upright(m, at, d, g=0.4):   # contrabajo pizzicato
    s = tt(d); f = mid(m)
    x = (np.sin(2 * np.pi * f * s) + 0.4 * np.sin(4 * np.pi * f * s) + 0.15 * np.sin(6 * np.pi * f * s)) * np.exp(-s * 4.5) * np.minimum(1, s / 0.004)
    put(mus, lp(x, 1200), at, g, -0.1)
def piano(notes, at, d=1.6, g=0.06, pan=0.2):
    for m in notes:
        s = tt(d); f = mid(m)
        x = sum(np.sin(2 * np.pi * f * k * s) * np.exp(-s * (1.8 + k)) / k for k in (1, 2, 3))
        put(mus, x * np.minimum(1, s / 0.004), at + rng.uniform(0, 0.015), g, pan)
def brush(at, d=0.35, g=0.06):
    s = tt(d); put(mus, bp(rng.standard_normal(len(s)), 2000, 9000) * np.sin(np.pi * s / d) ** 2, at, g, 0.3)
def ride(at, g=0.05):
    s = tt(0.5); x = sum(np.sin(2 * np.pi * f * s) for f in (3200, 4570, 5900, 7210)) * np.exp(-s * 7) + hp(rng.standard_normal(len(s)), 6000) * np.exp(-s * 12)
    put(mus, x * 0.3, at, g, 0.45)
def trumpet(notes, at, g=0.07):   # trompeta con sordina: sierra filtrada + vibrato tardío
    cur = at
    for m, d in notes:
        if m is None: cur += d; continue
        s = tt(d); vib = 1 + 0.008 * np.sin(2 * np.pi * 5.5 * s) * np.clip((s - 0.25) / 0.3, 0, 1)
        ph = np.cumsum(mid(m) * vib) / SR
        x = bp(2 * (ph % 1) - 1, 500, 2600) * np.minimum(1, s / 0.05) * np.minimum(1, (d - s) / 0.08)
        put(mus, x, cur, g, -0.25); cur += d

# --------- 0–21.8: noir lento (swing, 72 BPM) en Re menor
B = 60 / 72
prog = [(38, [53, 57, 60, 64]), (43, [53, 58, 62, 65]), (40, [52, 55, 58, 62]), (45, [52, 55, 61, 64])]   # Dm9 Gm7 Em7b5 A7b9
t0 = 0.0; bar = 0
while t0 < 21.8:
    root, ch = prog[bar % 4]
    walk = [root, root + 3, root + 5, root + 7] if bar % 2 == 0 else [root + 7, root + 5, root + 3, root + 1]
    for k in range(4):
        at = t0 + k * B
        if at < 21.8:
            upright(walk[k], at, B * 0.95, 0.32)
            ride(at, 0.04); ride(at + B * 0.66, 0.03)
            if k % 2 == 1: brush(at, 0.3, 0.05)
    piano(ch, t0 + B * 0.66, 2.2, 0.045)
    t0 += 4 * B; bar += 1
trumpet([(69, 1.2), (70, 0.4), (69, 0.4), (65, 1.8), (None, 0.8), (62, 0.5), (64, 0.5), (65, 0.5), (64, 0.6), (61, 1.6)], 4.4, 0.06)
trumpet([(74, 0.8), (72, 0.4), (70, 0.4), (69, 1.4)], 13.2, 0.05)
# suspense del tablón: reloj
for k in range(int((21.8 - 16.8) / 0.5)):
    s = tt(0.03); put(sfx, hp(rng.standard_normal(len(s)), 3000) * np.exp(-s * 200), 16.8 + k * 0.5, 0.1, 0.35 * (-1) ** k)
# --------- 21.8–25.8: revelación (vibráfono + acorde mayor)
for i, m in enumerate([62, 66, 69, 73, 74, 78, 81]):
    s = tt(1.6); f = mid(m)
    put(mus, np.sin(2 * np.pi * f * s) * np.exp(-s * 2.2) * (1 + 0.3 * np.sin(2 * np.pi * 5 * s)), 21.85 + i * 0.12, 0.06, -0.4 + i * 0.12)
piano([50, 57, 62, 66, 69], 23.8, 2.5, 0.06)
# --------- 25.8–42.5: swing alegre en Re mayor (126 BPM)
B2 = 60 / 126
prog2 = [(38, [54, 57, 61, 64]), (47, [54, 57, 59, 62]), (40, [55, 59, 62, 64]), (45, [55, 57, 61, 64])]   # Dmaj9 Bm7 Em9 A13
t0 = 25.8; bar = 0
while t0 < 42.0:
    root, ch = prog2[bar % 4]
    walk = [root, root + 4, root + 7, root + 9]
    for k in range(4):
        at = t0 + k * B2
        if at < 42.0:
            upright(walk[k], at, B2 * 0.9, 0.34)
            ride(at, 0.045); ride(at + B2 * 0.66, 0.035)
            if k % 2 == 1: brush(at, 0.2, 0.07)
        if k in (1, 3) and at < 42.0: piano(ch, at + B2 * 0.66, 0.5, 0.04, 0.25)
    t0 += 4 * B2; bar += 1
trumpet([(74, 0.3), (76, 0.3), (78, 0.3), (81, 0.9), (78, 0.3), (76, 0.6)], 30.3, 0.06)
piano([50, 57, 62, 66, 69, 74], 41.4, 2.0, 0.07)

# --------- efectos
s = tt(TOTAL)
r_ = hp(lp(rng.standard_normal(len(s)), 7000), 900) * 0.25
put(sfx, r_ * np.clip((21.8 - s) / 1.0, 0, 1), 0, 0.22)                           # lluvia (la parte en blanco y negro)
def thunder(at, g=0.5):
    s = tt(3.0); x = lp(rng.standard_normal(len(s)), 220) * (np.exp(-s * 1.2) + 0.6 * np.exp(-((s - 0.5) * 4) ** 2)) * 4
    put(sfx, x + hp(rng.standard_normal(len(s)), 2000) * np.exp(-s * 25) * 0.6, at, g)
thunder(0.0, 0.35); thunder(4.3, 0.3)
def flash(at, g=0.18):   # flash de cámara de la científica
    s = tt(0.5); put(sfx, hp(rng.standard_normal(len(s)), 3000) * np.exp(-s * 40) + np.sin(2 * np.pi * (2000 + 3000 * s) * s) * np.exp(-s * 6) * 0.3, at, g)
for k in range(5): flash(k * 4.3 / 6 + 0.02, 0.09)
def sting(at, g=0.35):   # golpe dramático de piano grave
    s = tt(2.0); x = sum(np.sin(2 * np.pi * mid(m) * s) * np.exp(-s * 1.5) for m in (26, 38, 39, 45))
    put(mus, x, at, g)
sting(0.05, 0.18); sting(16.25, 0.35)          # «…y me rendí»
def typekey(at, g=0.08):
    s = tt(0.04); put(sfx, hp(rng.standard_normal(len(s)), 1500) * np.exp(-s * 160) + np.sin(2 * np.pi * 1300 * s) * np.exp(-s * 120) * 0.4, at, g, rng.uniform(-0.3, 0.3))
for t0 in (17.9, 19.2, 20.4):                 # tarjetas de pruebas a máquina
    for k in range(10): typekey(t0 + k * 0.045)
    s = tt(0.6); put(sfx, np.sin(2 * np.pi * 2093 * s) * np.exp(-s * 8), t0 + 0.5, 0.05)
for t0 in (0.4, 21.9):                         # títulos a máquina
    for k in range(14): typekey(t0 + k * 0.05, 0.06)
TAP = 26.5
s = tt(0.03); put(sfx, hp(rng.standard_normal(len(s)), 2000) * np.exp(-s * 250), TAP, 0.5)
for i, m in enumerate([84, 88, 91, 96]):
    s = tt(1.0); put(sfx, np.sin(2 * np.pi * mid(m) * s) * np.exp(-s * 5), TAP + 0.03 + i * 0.05, 0.13)
for at in (27.8, 28.8, 29.2, 29.6):
    s = tt(0.1); put(sfx, np.sin(2 * np.pi * 1800 * s) * np.exp(-s * 40), at, 0.06)
s = tt(0.6); put(sfx, lp(rng.standard_normal(len(s)), 400) * np.exp(-s * 14) * 3 + np.sin(2 * np.pi * 70 * s) * np.exp(-s * 10), 31.3, 0.45)   # ¡PUM! sello
def whoosh(d=0.4):
    x = rng.standard_normal(int(d * SR)); y = np.zeros_like(x); seg = 2400
    for i in range(0, len(x), seg): y[i:i + seg] = lp(x[i:i + seg], 400 + 5000 * np.sin(np.pi * i / len(x)))
    return y * np.sin(np.pi * tt(d) / d) ** 2
for (a, b, n) in SHOTS[1:]: put(sfx, whoosh(0.35), a - 0.2, 0.08, rng.uniform(-0.4, 0.4))

# --------- mezcla + ducking
with wave.open(os.path.join(HERE, "voice.wav")) as w:
    v = np.frombuffer(w.readframes(w.getnframes()), np.int16).astype(float) / 32768
v = np.pad(v, (0, max(0, N - len(v))))[:N]
env = lfilter([1 - 0.9995], [1, -0.9995], np.abs(v)); env = np.convolve(env, np.ones(7200) / 7200, "same")
k = np.clip(env / (env.max() * 0.2), 0, 1)
music = mus * (1 - 0.75 * k)[None] * 0.85 + sfx * (1 - 0.5 * k)[None] * 0.85
for a, b, who, _ in json.load(open(os.path.join(HERE, "tmp", "voice_timing.json"))):
    i0, i1 = int(a * SR), int(b * SR)
    print(f"  voz/fondo {a:5.1f}s: {20 * np.log10(np.sqrt(np.mean(v[i0:i1] ** 2)) / (np.sqrt(np.mean(music[:, i0:i1] ** 2)) + 1e-9)):+.1f} dB")
mix = music + v[None]
mix *= np.clip((TOTAL + 0.2 - T) / 0.5, 0, 1)[None]
mix = np.tanh(mix * 1.2) / np.tanh(1.2); mix /= np.abs(mix).max() / 0.92
with wave.open(os.path.join(HERE, "mix.wav"), "wb") as w:
    w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes((mix.T * 32767).astype(np.int16).tobytes())
print("ok", N / SR)
