# Música (sintetizada) + voz con "ducking": la música baja mientras habla la voz.
import os, sys, wave
import numpy as np
from scipy.signal import lfilter, resample_poly
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
from script_data import SCENES, timings, total

SR = 48000
TOT = total() + 0.5
N = int(SR * TOT); t = np.arange(N) / SR
rng = np.random.default_rng(4)
L = np.zeros(N); R = np.zeros(N)

def note(f, at, dur, g, pan=0.0, kind="pad"):
    i0 = int(at * SR); n = min(int(dur * SR), N - i0)
    if n <= 0: return
    tt = np.arange(n) / SR
    if kind == "pad":
        env = np.minimum(1, tt / 1.2) * np.minimum(1, (dur - tt) / 1.5).clip(0)
        x = sum(np.sin(2 * np.pi * f * k * (1 + 0.002 * d) * tt + rng.uniform(0, 6)) / k ** 1.6
                for k in range(1, 6) for d in (-1, 1)) * 0.5
    else:  # arpa / clave
        env = np.minimum(1, tt / 0.004) * np.exp(-tt * 3.2)
        x = sum(np.sin(2 * np.pi * f * k * tt) * np.exp(-tt * k * 1.5) / k for k in range(1, 7))
    x = x * env * g
    L[i0:i0 + n] += x * (1 - pan); R[i0:i0 + n] += x * (1 + pan)

def hz(m): return 440 * 2 ** ((m - 69) / 12)

# Progresión en re menor, estilo barroco: Dm – Bb – C – A  /  Gm – Dm – A – Dm
prog = [(50, [62, 65, 69]), (46, [62, 65, 70]), (48, [64, 67, 72]), (45, [61, 64, 69]),
        (43, [62, 67, 70]), (50, [62, 65, 69]), (45, [61, 64, 69]), (50, [62, 65, 69])]
BAR = 4.0
k = 0; at = 0.0
while at < TOT:
    bass, ch = prog[k % len(prog)]
    note(hz(bass - 12), at, BAR + 0.8, 0.10)
    for m in ch: note(hz(m - 12), at, BAR + 0.8, 0.035, pan=rng.uniform(-0.4, 0.4))
    arp = [bass, ch[0], ch[1], ch[2], ch[1] + 12, ch[2], ch[1], ch[0]]
    for j, m in enumerate(arp):
        note(hz(m), at + j * BAR / 8, 1.6, 0.05, pan=-0.3 + 0.6 * (j % 2), kind="harp")
    at += BAR; k += 1

# Reverb sencilla (varios ecos filtrados)
def verb(x):
    y = x.copy()
    for d, g in [(0.031, 0.5), (0.047, 0.45), (0.071, 0.4), (0.113, 0.3), (0.173, 0.25)]:
        y += np.concatenate([np.zeros(int(d * SR)), x[:-int(d * SR)]]) * g
    return lfilter([0.3], [1, -0.7], y)
L = verb(L); R = verb(R)
music = np.stack([L, R], 1); music /= np.abs(music).max() + 1e-9

# Voz
voice = np.zeros(N); duck = np.zeros(N)
for i, (a, b, v0, d) in enumerate(timings()):
    with wave.open(os.path.join(HERE, "voice", f"scene_{i:02d}.wav")) as w:
        sr = w.getframerate(); x = np.frombuffer(w.readframes(w.getnframes()), np.int16).astype(float) / 32768
    x = resample_poly(x, SR, sr)
    i0 = int(v0 * SR); n = min(len(x), N - i0)
    voice[i0:i0 + n] += x[:n]
    duck[max(0, i0 - int(0.25 * SR)):i0 + n + int(0.2 * SR)] = 1
# suavizar la envolvente del ducking
duck = lfilter([1 - 0.9997], [1, -0.9997], duck); duck = duck / duck.max()
gain = 0.55 - 0.40 * duck            # música: 0.55 sin voz, 0.15 con voz
fade = np.minimum(1, t / 1.5) * np.minimum(1, (TOT - t) / 2.5).clip(0)
mix = music * (gain * fade)[:, None] + voice[:, None] * 0.95
mix /= max(1.0, np.abs(mix).max() / 0.95)
with wave.open(os.path.join(HERE, "audio_mix.wav"), "w") as w:
    w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR)
    w.writeframes((mix * 32767).astype(np.int16).tobytes())
print("audio_mix.wav", round(TOT, 1), "s")
