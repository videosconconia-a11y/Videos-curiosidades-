"""Audio de «EL JARDÍN DE LAS RESEÑAS»: narradora relajada (sharvard, voz F) + ambiente de kalimba y pad + efectos suaves.

Lee audio/guion_jardin.json (mismos eventos que usa la animación) y escribe:
  public/mezcla_jardin.wav, src/timings_jardin.json (a 60 fps), subtitulos_jardin.srt
Uso: python3 audio/make_audio_jardin.py <modelo_piper.onnx>
"""
import json, os, subprocess, sys, tempfile, wave
import numpy as np
from scipy.signal import butter, fftconvolve, lfilter, resample_poly, sosfilt

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
MODEL = sys.argv[1]
SR, FPS = 48000, 60
TECLA = 0.05                        # segundos entre pulsaciones al teclear
G = json.load(open(os.path.join(HERE, "guion_jardin.json"), encoding="utf-8"))["lineas"]
rng = np.random.default_rng(21)


def read_wav(p):
    with wave.open(p) as w:
        sr = w.getframerate()
        x = np.frombuffer(w.readframes(w.getnframes()), dtype=np.int16).astype(np.float64) / 32768
    return resample_poly(x, SR, sr) if sr != SR else x


def trim(x, thr=0.012):
    i = np.where(np.abs(x) > thr)[0]
    return x[max(i[0] - 400, 0): i[-1] + 1800] if len(i) else x


def tts(text):
    with tempfile.TemporaryDirectory() as tmp:
        out = os.path.join(tmp, "v.wav")
        subprocess.run([sys.executable, "-m", "piper", "-m", MODEL, "-s", "1", "-f", out, "--length-scale", "1.1",
                        "--noise-scale", "0.5", "--noise-w-scale", "0.6", "--sentence-silence", "0.22"],
                       input=text.encode("utf-8"), check=True, capture_output=True)
        return trim(read_wav(out))


def lp(x, f, o=2):
    return sosfilt(butter(o, f, "low", fs=SR, output="sos"), x)


def hp(x, f, o=2):
    return sosfilt(butter(o, f, "high", fs=SR, output="sos"), x)


def reverb(x, decay, wet, seed):
    r = np.random.default_rng(seed)
    n = int(decay * SR)
    ir = lp(r.standard_normal(n) * np.exp(-np.arange(n) / SR * 6.9 / decay), 6000)
    ir /= np.sqrt(np.sum(ir ** 2))
    return x * (1 - wet) + fftconvolve(x, ir)[: len(x)] * wet


# ------------------------------------------------------------ 1. voz y tiempos
clips = [tts(l["voz"]) for l in G]
t, subs = 0.0, []
for l, c in zip(G, clips):
    t += l["pausa"]
    d = len(c) / SR
    subs.append({"id": l["id"], "ini": t, "fin": t + d, "clip": c, "l": l})
    t += d + l["extra"]
TOTAL = t
N = int(TOTAL * SR)
tt = np.arange(N) / SR

voz = np.zeros(N)
for s in subs:
    i0 = int(s["ini"] * SR)
    voz[i0:i0 + len(s["clip"])] += s["clip"][: N - i0]
voz = reverb(lp(hp(voz, 110), 7500), 1.1, 0.14, 2)   # cálida y con algo de sala
voz *= 0.9 / np.abs(voz).max()

LEAD = 0.1
starts = [0.0] + [s["ini"] - LEAD for s in subs[1:]]
escenas = []
for i, s in enumerate(subs):
    a, b = starts[i], (starts[i + 1] if i + 1 < len(subs) else TOTAL)
    escenas.append({"id": s["id"], "from": round(a * FPS), "dur": round(b * FPS) - round(a * FPS)})

# eventos absolutos
eventos = []
for s in subs:
    for e in s["l"]["eventos"]:
        base = s["fin"] if e.get("desde_fin") else s["ini"]
        at = base - e["t"] if e.get("desde_fin") else base + e["t"]
        n = e.get("n", 1)
        for k in range(n):
            ev = {"escena": s["id"], "tipo": e["tipo"], "t": at + k * e.get("paso", 0), "k": k}
            if "texto" in e:
                ev["texto"] = e["texto"]
            eventos.append(ev)

# ------------------------------------------------------------ 2. música
mus = np.zeros(N); sfx = np.zeros(N)


def put(buf, sig, at, g=1.0):
    i0 = int(at * SR)
    if i0 < 0:
        sig, i0 = sig[-i0:], 0
    if i0 >= N:
        return
    n = min(len(sig), N - i0)
    buf[i0:i0 + n] += sig[:n] * g


def x_(d):
    return np.arange(int(d * SR)) / SR


def hz(m):
    return 440 * 2 ** ((m - 69) / 12)


def k808(f=hz(33), d=0.7):
    x = x_(d)
    ph = 2 * np.pi * np.cumsum(f + f * 2.5 * np.exp(-x * 40)) / SR
    return np.tanh(np.sin(ph) * 2.2 * np.exp(-x * 3.2))


def kick():
    x = x_(0.3)
    return np.sin(2 * np.pi * np.cumsum(48 + 140 * np.exp(-x * 35)) / SR) * np.exp(-x * 10)


def clap():
    x = x_(0.28)
    nz = hp(rng.standard_normal(len(x)), 1000)
    e = np.exp(-x * 16) + 0.6 * np.exp(-np.maximum(x - 0.012, 0) * 30) * (x > 0.012)
    return nz * e * 0.45


def hat(open_=False):
    x = x_(0.25 if open_ else 0.05)
    return hp(rng.standard_normal(len(x)), 8000) * np.exp(-x * (9 if open_ else 85)) * 0.22


def pluck(m, d=0.35, bright=4000):
    x = x_(d); f = hz(m)
    s = np.sign(np.sin(2 * np.pi * f * x)) * 0.35 + np.sin(2 * np.pi * f * x) + 0.25 * np.sin(4 * np.pi * f * x)
    return lp(s, bright) * np.exp(-x * 9) * np.minimum(1, x / 0.003)


def pad(ms, d):
    x = x_(d)
    s = sum(np.sin(2 * np.pi * hz(m) * x + i) + 0.3 * np.sin(2 * np.pi * hz(m) * 1.003 * x) for i, m in enumerate(ms))
    return lp(s, 1600) * np.minimum(1, x / 0.3) * np.minimum(1, (d - x) / 0.3)


BPM = 76
B = 60 / BPM
S = {s["id"]: s for s in subs}
VIENTO = S["viento"]["ini"]
FLORECE = S["tarjeta"]["ini"] - 0.2


def kalimba(m, d=1.6, g=1.0):
    x = x_(d); f = hz(m)
    s = np.sin(2 * np.pi * f * x) + 0.4 * np.sin(2 * np.pi * f * 5.4 * x) * np.exp(-x * 18) + 0.15 * np.sin(2 * np.pi * f * 2 * x) * np.exp(-x * 4)
    return s * np.exp(-x * 2.6) * np.minimum(1, x / 0.004) * g


def soft_kick():
    x = x_(0.35)
    return lp(np.sin(2 * np.pi * np.cumsum(46 + 50 * np.exp(-x * 25)) / SR) * np.exp(-x * 9), 400)


def brush():
    x = x_(0.18)
    return lp(hp(rng.standard_normal(len(x)), 2500), 7000) * np.sin(np.pi * x / x[-1]) ** 2 * 0.12


pump = np.ones(N)
# acordes: Fmaj7 · Am7 · Dm9 · Cadd9 (cálidos, sin tensión)
CH = [(41, [60, 64, 67, 69]), (45, [60, 64, 67, 71]), (38, [62, 65, 69, 72]), (36, [62, 64, 67, 71])]
ARP = [0, 2, 1, 3, 2, 1]
b, i = 0.0, 0
fin_m = S["cta"]["ini"] - 0.2
while b < TOTAL - 0.5:
    bass, ch = CH[(i // 4) % 4]
    seccion = 0 if b < VIENTO else (1 if b < FLORECE else 2)
    if b >= fin_m:
        seccion = 3
    if i % 4 == 0:
        put(mus, pad([m - 12 for m in ch], 4 * B + 0.4), b, 0.05 if seccion != 1 else 0.035)
        put(mus, kalimba(bass, 3.0), b, 0.22)
    if seccion != 1:
        for h in range(2):
            m = ch[ARP[(2 * i + h) % 6]] + 12
            put(mus, kalimba(m, 1.4), b + h * B / 2 + rng.uniform(-0.01, 0.01), 0.11 if seccion == 0 else 0.13)
    else:
        if i % 2 == 0:
            put(mus, kalimba(ch[3] + 12, 2.2), b, 0.07)
    if seccion == 2:
        if i % 2 == 0:
            put(mus, soft_kick(), b, 0.35)
        put(mus, brush(), b + B / 2, 1.0)
    if seccion == 3 and i % 2 == 0:
        put(mus, brush(), b + B / 2, 0.6)
    b += B; i += 1
# viento ambiente de fondo (muy bajo) y ráfaga en «viento»
x = x_(TOTAL)
aire = lp(rng.standard_normal(len(x)), 700) * (0.5 + 0.5 * np.sin(2 * np.pi * x / 7.3)) * 0.02
put(mus, aire, 0, 1.0)
mus = mus * pump

# ------------------------------------------------------------ 3. efectos por evento
def blip(f0, f1, d=0.09):
    x = x_(d)
    return np.sin(2 * np.pi * np.cumsum(np.linspace(f0, f1, len(x))) / SR) * np.exp(-x * 30)


def clic():
    x = x_(0.03)
    return hp(rng.standard_normal(len(x)), 2500) * np.exp(-x * 220) * 0.6


def thud(f=70, d=0.4):
    x = x_(d)
    return np.sin(2 * np.pi * np.cumsum(f + f * 1.5 * np.exp(-x * 30)) / SR) * np.exp(-x * 11)


def campana(m, d=0.9, g=1.0):
    x = x_(d); f = hz(m)
    return (np.sin(2 * np.pi * f * x) + 0.35 * np.sin(2 * np.pi * f * 2.0 * x) + 0.15 * np.sin(2 * np.pi * f * 3.01 * x)) * np.exp(-x * 5) * g


def whoosh(d=0.34):
    x = x_(d)
    nz = rng.standard_normal(len(x))
    out = np.zeros_like(nz)
    seg = len(x) // 8
    for q in range(8):
        f = 400 + 3800 * np.sin(np.pi * (q + 0.5) / 8)
        out[q * seg:(q + 1) * seg] = lp(nz[q * seg:(q + 1) * seg], f)
    return out * np.sin(np.pi * x / x[-1]) ** 2 * 0.5


for e in eventos:
    at, ti = e["t"], e["tipo"]
    if ti == "flor":
        for q, m in enumerate([72, 76, 79, 83, 86]):
            put(sfx, kalimba(m, 1.6, 0.6), at + q * 0.09, 0.22)
    elif ti == "semilla":
        put(sfx, campana(91 + [0, 3, 5, 7, 10][e["k"]], 1.2, 0.6), at, 0.1)
    elif ti == "viento":
        x = x_(2.6); env = np.sin(np.pi * x / x[-1]) ** 2
        nz = rng.standard_normal(len(x)); out = np.zeros_like(nz); seg = len(x) // 16
        for q in range(16):
            out[q * seg:(q + 1) * seg] = lp(nz[q * seg:(q + 1) * seg], 300 + 1500 * np.sin(np.pi * (q + 0.5) / 16))
        put(sfx, out * env, at, 0.5)
    elif ti == "clava":
        put(sfx, lp(thud(80, 0.4), 900), at, 0.7)
    elif ti == "nfc":
        put(sfx, campana(96, 1.6, 0.8), at, 0.16); put(sfx, campana(100, 1.4, 0.6), at + 0.07, 0.12)
    elif ti == "brote":
        x = x_(0.5); put(sfx, np.sin(2 * np.pi * np.cumsum(np.linspace(300, 900, len(x))) / SR) * np.exp(-x * 6) * 0.3, at, 0.5)
    elif ti == "petalo":
        put(sfx, kalimba(79 + [0, 2, 4, 7, 9][e["k"]], 1.2), at, 0.2)
    elif ti == "crece":
        for q in range(14):
            put(sfx, kalimba([72, 74, 76, 79, 81, 84, 86][q % 7] + 12 * (q // 7), 1.0, 0.7), at + 0.12 + q * 0.13, 0.08)
    elif ti == "final":
        put(sfx, pad([60, 64, 67, 71, 74], 3.0), at, 0.05)

# ------------------------------------------------------------ 4. mezcla
mus = reverb(mus, 1.4, 0.15, 5)
sfx = reverb(sfx, 1.0, 0.12, 6)
ev = lfilter([0.003], [1, -0.997], np.abs(voz)); ev /= max(ev.max(), 1e-6)
mix = voz + mus * 0.7 * (1 - 0.45 * np.clip(ev * 4, 0, 1)) + sfx * 0.8
mix = np.tanh(mix * 1.25) / np.tanh(1.25)
mix *= 0.93 / np.abs(mix).max()
with wave.open(os.path.join(ROOT, "public", "mezcla_jardin.wav"), "w") as w:
    w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR)
    w.writeframes((mix * 32767).astype(np.int16).tobytes())

F = lambda s: round(s * FPS)
json.dump({
    "fps": FPS, "total": F(TOTAL), "tecla": TECLA, "escenas": escenas,
    "eventos": [{**e, "f": F(e["t"])} for e in eventos],
    "subs": [{"id": s["id"], "texto": s["l"]["sub"], "from": F(s["ini"]), "dur": F(s["fin"] - s["ini"]) + 12} for s in subs],
}, open(os.path.join(ROOT, "src", "timings_jardin.json"), "w", encoding="utf-8"), ensure_ascii=False, indent=1)


def ts(x):
    h, r = divmod(x, 3600); m, s = divmod(r, 60)
    return f"{int(h):02d}:{int(m):02d}:{int(s):02d},{int(round((s % 1) * 1000)):03d}"


with open(os.path.join(ROOT, "subtitulos_jardin.srt"), "w", encoding="utf-8") as f:
    for i, s in enumerate(subs, 1):
        f.write(f"{i}\n{ts(s['ini'])} --> {ts(s['fin'] + 0.2)}\n{s['l']['sub']}\n\n")

print(f"TOTAL {TOTAL:.2f}s")
for e in escenas:
    print(f"  {e['id']:9s} {e['from']/FPS:6.2f}s +{e['dur']/FPS:4.2f}s")
for e in eventos:
    print(f"     {e['escena']:9s} {e['tipo']:9s} {e['t']:6.2f}s")
