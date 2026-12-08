"""Audio de «CUENTA LOS PASOS»: narrador + marimba que se corta con el mensaje + groove cálido con la tarjeta.

Lee audio/guion_pasos.json (mismos eventos que usa la animación) y escribe:
  public/mezcla_pasos.wav, src/timings_pasos.json (a 60 fps), subtitulos_pasos.srt
Uso: python3 audio/make_audio_pasos.py <modelo_piper.onnx>
"""
import json, os, subprocess, sys, tempfile, wave
import numpy as np
from scipy.signal import butter, fftconvolve, lfilter, resample_poly, sosfilt

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
MODEL = sys.argv[1]
SR, FPS = 48000, 60
TECLA = 0.05                        # segundos entre pulsaciones al teclear
G = json.load(open(os.path.join(HERE, "guion_pasos.json"), encoding="utf-8"))["lineas"]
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
        subprocess.run([sys.executable, "-m", "piper", "-m", MODEL, "-f", out, "--length-scale", "0.9",
                        "--noise-scale", "0.6", "--noise-w-scale", "0.75", "--sentence-silence", "0.08"],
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
voz = reverb(hp(voz, 85), 0.6, 0.08, 2)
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


BPM = 112
B = 60 / BPM
S = {s["id"]: s for s in subs}
CORTE = [e["t"] for e in eventos if e["tipo"] == "mensaje"][0]   # la música se corta con el mensaje
VUELTA = S["giro"]["ini"] - 0.1                                    # vuelve con la tarjeta


def marimba(m, d=0.5, g=1.0):
    x = x_(d); f = hz(m)
    s = np.sin(2 * np.pi * f * x) + 0.25 * np.sin(2 * np.pi * f * 3.93 * x) * np.exp(-x * 30) + 0.12 * np.sin(2 * np.pi * f * 9.2 * x) * np.exp(-x * 60)
    return s * np.exp(-x * 7) * np.minimum(1, x / 0.002) * g


def shaker():
    x = x_(0.07)
    return hp(rng.standard_normal(len(x)), 6000) * np.sin(np.pi * x / x[-1]) * 0.18


def tick():
    x = x_(0.025)
    return hp(rng.standard_normal(len(x)), 3000) * np.exp(-x * 300) * 0.5


pump = np.ones(N)
# Parte A: marimba juguetona en Sol mayor (G D Em C), ligera, con reloj
A = [(43, [67, 71, 74]), (38, [66, 69, 74]), (40, [67, 71, 76]), (36, [67, 72, 76])]
patron = [0, 2, 1, 2, 0, 2, 1, 0]
b, i = 0.0, 0
while b < CORTE - 0.02:
    bass, ch = A[(i // 4) % 4]
    for h in range(2):
        nota = ch[patron[(2 * i + h) % 8]] + 12
        put(mus, marimba(nota, 0.4), b + h * B / 2, 0.16)
    if i % 2 == 0:
        put(mus, marimba(bass, 0.9), b, 0.32)
    put(mus, shaker(), b + B / 2, 0.7)
    put(mus, tick(), b, 0.35)
    if i % 4 == 2:
        put(mus, kick(), b, 0.25)
    b += B; i += 1
# corte seco tipo "cinta que se para"
x = x_(0.35)
put(sfx, np.sin(2 * np.pi * np.cumsum(220 * np.exp(-x * 6)) / SR) * np.exp(-x * 6) * 0.35, CORTE, 1.0)
# silencio incómodo: solo el reloj
k = CORTE + 0.4
while k < VUELTA - 0.3:
    put(mus, tick(), k, 0.3)
    k += 2 * B
# subida antes de la vuelta
x = x_(0.9)
put(sfx, hp(rng.standard_normal(len(x)), 1800) * (x / x[-1]) ** 3, VUELTA - 0.9, 0.16)

# Parte B: groove cálido en Do mayor (C Am F G) con bajo, palmas y marimba
Bc = [(36, [72, 76, 79]), (45, [72, 76, 81]), (41, [72, 77, 81]), (43, [71, 74, 79])]
fin_beat = S["cta"]["ini"] - 0.1
b, i = VUELTA, 0
while b < fin_beat:
    bass, ch = Bc[(i // 4) % 4]
    put(mus, kick(), b, 0.75)
    pi_ = int(b * SR); n = int(0.22 * SR)
    pump[pi_:pi_ + n] = np.minimum(pump[pi_:pi_ + n], 0.4 + 0.6 * (np.arange(n) / n) ** 0.6)
    if i % 2 == 0:
        put(mus, k808(hz(bass - 12), 0.8), b, 0.4)
    if i % 2 == 1:
        put(mus, clap(), b, 0.45)
    put(mus, shaker(), b + B / 2, 0.9)
    put(mus, hat(), b + B / 4, 0.4); put(mus, hat(), b + 3 * B / 4, 0.4)
    for h, st in enumerate([0, 1, 2, 1]):
        put(mus, marimba(ch[st] + 12, 0.35), b + h * B / 4, 0.12)
    if i % 4 == 0:
        put(mus, pad(ch, 4 * B), b, 0.04)
    b += B; i += 1
cta = S["cta"]["ini"]
put(mus, pad([60, 64, 67, 72, 76], TOTAL - cta + 0.2), cta - 0.2, 0.06)
k, j = cta, 0
while k < TOTAL - 1.5:
    put(mus, marimba([72, 76, 79, 84][j % 4], 0.6), k, 0.12)
    put(mus, shaker(), k + B / 2, 0.5)
    k += B; j += 1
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


for q, e in enumerate([e for e in eventos if e["tipo"] == "paso"]):
    e["k"] = q
for e in eventos:
    at, ti = e["t"], e["tipo"]
    if ti == "paso":
        put(sfx, marimba(79 + [0, 2, 4, 5, 7][e["k"]], 0.5), at, 0.35); put(sfx, clic(), at, 0.5); put(sfx, thud(120, 0.12), at, 0.3)
    elif ti == "teclear":
        for c in range(len(e["texto"])):
            put(sfx, clic(), at + c * TECLA + rng.uniform(-0.008, 0.008), 0.45)
    elif ti == "tap":
        put(sfx, clic(), at, 0.9); put(sfx, thud(110, 0.15), at, 0.35)
    elif ti == "mensaje":
        put(sfx, blip(880, 1320, 0.07), at, 0.4); put(sfx, blip(1320, 1760, 0.07), at + 0.09, 0.35)
    elif ti == "rotura":
        for q, m in enumerate([67, 66, 65, 62]):
            put(sfx, marimba(m, 0.5 if q < 3 else 1.0), at + q * 0.17, 0.3)
    elif ti == "zoom":
        put(sfx, whoosh(0.6), at - 0.1, 0.7)
    elif ti == "uno":
        put(sfx, thud(60, 0.6), at, 1.0); put(sfx, campana(84, 1.0), at, 0.2); put(sfx, whoosh(0.4), at - 0.25, 0.5)
    elif ti == "nfc":
        put(sfx, campana(96, 1.2), at, 0.22); put(sfx, campana(103, 1.0), at + 0.05, 0.14); put(sfx, thud(90, 0.3), at, 0.6)
    elif ti == "estrella":
        put(sfx, blip(800 + 160 * e["k"], 1600 + 220 * e["k"], 0.08), at, 0.35); put(sfx, clic(), at, 0.3)
    elif ti == "publicar":
        for q, m in enumerate([72, 76, 79, 84, 88]):
            put(sfx, campana(m, 0.8, 0.5), at + q * 0.05, 0.25)
    elif ti == "golpe":
        put(sfx, thud(55, 1.0), at, 0.9)
        x = x_(1.2); put(sfx, hp(rng.standard_normal(len(x)), 3500) * np.exp(-x * 3) * 0.25, at, 0.7)

# ------------------------------------------------------------ 4. mezcla
mus = reverb(mus, 1.4, 0.15, 5)
sfx = reverb(sfx, 1.0, 0.12, 6)
ev = lfilter([0.003], [1, -0.997], np.abs(voz)); ev /= max(ev.max(), 1e-6)
mix = voz + mus * 0.62 * (1 - 0.55 * np.clip(ev * 4, 0, 1)) + sfx * 0.75
mix = np.tanh(mix * 1.25) / np.tanh(1.25)
mix *= 0.93 / np.abs(mix).max()
with wave.open(os.path.join(ROOT, "public", "mezcla_pasos.wav"), "w") as w:
    w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR)
    w.writeframes((mix * 32767).astype(np.int16).tobytes())

F = lambda s: round(s * FPS)
json.dump({
    "fps": FPS, "total": F(TOTAL), "tecla": TECLA, "escenas": escenas,
    "eventos": [{**e, "f": F(e["t"])} for e in eventos],
    "subs": [{"id": s["id"], "texto": s["l"]["sub"], "from": F(s["ini"]), "dur": F(s["fin"] - s["ini"]) + 12} for s in subs],
}, open(os.path.join(ROOT, "src", "timings_pasos.json"), "w", encoding="utf-8"), ensure_ascii=False, indent=1)


def ts(x):
    h, r = divmod(x, 3600); m, s = divmod(r, 60)
    return f"{int(h):02d}:{int(m):02d}:{int(s):02d},{int(round((s % 1) * 1000)):03d}"


with open(os.path.join(ROOT, "subtitulos_pasos.srt"), "w", encoding="utf-8") as f:
    for i, s in enumerate(subs, 1):
        f.write(f"{i}\n{ts(s['ini'])} --> {ts(s['fin'] + 0.2)}\n{s['l']['sub']}\n\n")

print(f"TOTAL {TOTAL:.2f}s  CORTE {CORTE:.2f}s  VUELTA {VUELTA:.2f}s")
for e in escenas:
    print(f"  {e['id']:9s} {e['from']/FPS:6.2f}s +{e['dur']/FPS:4.2f}s")
for e in eventos:
    print(f"     {e['escena']:9s} {e['tipo']:9s} {e['t']:6.2f}s")
