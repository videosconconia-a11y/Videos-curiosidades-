"""Música lo-fi sintetizada + voz (Piper) con ducking. Salida: mezcla.wav"""
import json, os, wave
import numpy as np
HERE = os.path.dirname(os.path.abspath(__file__)); os.chdir(HERE)

SR = 44100
info = json.load(open("voz/timeline.json")); TOTAL = info["total"] + 0.3
N = int(SR * TOTAL); t = np.arange(N) / SR
rng = np.random.default_rng(5)

def read(path):
    w = wave.open(path); x = np.frombuffer(w.readframes(w.getnframes()), np.int16).astype(np.float32) / 32768
    sr = w.getframerate()
    if sr != SR:
        x = np.interp(np.arange(int(len(x) * SR / sr)) * sr / SR, np.arange(len(x)), x)
    return x

def smooth(x, n):
    k = np.ones(n) / n; return np.convolve(x, k, "same")

# ---------------------------------------------------------------- música
BPM = 84; beat = 60 / BPM; bar = beat * 4
def mtof(m): return 440 * 2 ** ((m - 69) / 12)
prog = [[48, 52, 55, 59, 64], [45, 48, 52, 55, 60], [41, 45, 48, 52, 57], [43, 47, 50, 53, 59]]  # Cmaj7 Am7 Fmaj7 G7
mus = np.zeros(N)
nb = int(TOTAL / bar) + 1
for b in range(nb):
    ch = prog[b % 4]; t0 = b * bar
    i0 = int(t0 * SR); i1 = min(N, int((t0 + bar + 0.3) * SR))
    if i0 >= N: break
    tt = t[i0:i1] - t0
    env = np.minimum(1, tt / 0.25) * np.exp(-tt * 0.6)
    for m in ch:
        f = mtof(m)
        mus[i0:i1] += 0.045 * env * (np.sin(2 * np.pi * f * tt) + 0.3 * np.sin(2 * np.pi * 2 * f * tt + 0.3)) \
                      * (1 + 0.003 * np.sin(2 * np.pi * 5 * tt))
    # bajo
    for k, off in enumerate([0, 2.5]):
        s = t0 + off * beat; j0 = int(s * SR); j1 = min(N, j0 + int(beat * 1.4 * SR))
        if j0 >= N: continue
        tt2 = t[j0:j1] - s
        mus[j0:j1] += 0.16 * np.sin(2 * np.pi * mtof(ch[0] - 12) * tt2) * np.exp(-tt2 * 2.5) * np.minimum(1, tt2 / 0.01)
    # arpegio suave
    for k in range(8):
        s = t0 + k * beat / 2; j0 = int(s * SR); j1 = min(N, j0 + int(0.5 * SR))
        if j0 >= N or rng.random() < 0.25: continue
        tt2 = t[j0:j1] - s; m = ch[[1, 2, 3, 4, 3, 2, 4, 1][k]] + 12
        mus[j0:j1] += 0.035 * np.sin(2 * np.pi * mtof(m) * tt2) * np.exp(-tt2 * 7) * np.minimum(1, tt2 / 0.005)
# batería lo-fi
for k in range(int(TOTAL / beat) + 1):
    s = k * beat; j0 = int(s * SR)
    if j0 >= N: break
    if k % 2 == 0:  # bombo
        j1 = min(N, j0 + int(0.3 * SR)); tt = t[j0:j1] - s
        mus[j0:j1] += 0.32 * np.sin(2 * np.pi * (50 + 90 * np.exp(-tt * 30)) * tt) * np.exp(-tt * 12)
    else:  # caja suave
        j1 = min(N, j0 + int(0.2 * SR)); tt = t[j0:j1] - s
        mus[j0:j1] += 0.07 * rng.standard_normal(j1 - j0) * np.exp(-tt * 22)
    for h in (0, 0.5):  # hats
        jj = int((s + h * beat) * SR); je = min(N, jj + int(0.05 * SR))
        if jj < N:
            noise = rng.standard_normal(je - jj); noise -= smooth(noise, 4)
            mus[jj:je] += 0.03 * noise * np.exp(-(t[jj:je] - t[jj]) * 80)
# vinilo
crack = smooth(rng.standard_normal(N), 30) * 0.02
mus += crack
# fade in/out
mus *= np.minimum(1, t / 0.8) * np.clip((TOTAL - t) / 1.5, 0, 1)

# ---------------------------------------------------------------- voz
voz = np.zeros(N)
for k, st in info["tl"]:
    x = read(f"voz/{k}.wav"); i = int(st * SR)
    voz[i:i + len(x)] += x[: max(0, N - i)]
voz = voz / (np.abs(voz).max() + 1e-6) * 0.9
# ducking
env = smooth(np.abs(voz), int(0.05 * SR)); env = np.clip(env / (env.max() * 0.3), 0, 1)
env = smooth(env, int(0.25 * SR))
music_gain = 0.55 * (1 - 0.65 * np.clip(env, 0, 1))
mix = voz * 1.0 + mus * music_gain
mix = mix / max(1, np.abs(mix).max() / 0.97)
st = np.stack([mix, mix], 1)
with wave.open("mezcla.wav", "wb") as w:
    w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR)
    w.writeframes((st * 32767).astype(np.int16).tobytes())
print("audio ok", TOTAL)
