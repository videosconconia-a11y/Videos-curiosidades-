"""Audio de «¿A QUIÉN ELIGEN?»: narrador + beat en dos partes + efectos por eventos.

Lee audio/guion_mapa.json (mismos eventos que usa la animación) y escribe:
  public/mezcla_mapa.wav, src/timings_mapa.json (a 60 fps), subtitulos_mapa.srt
Uso: python3 audio/make_audio_mapa.py <modelo_piper.onnx>
"""
import json, os, subprocess, sys, tempfile, wave
import numpy as np
from scipy.signal import butter, fftconvolve, lfilter, resample_poly, sosfilt

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
MODEL = sys.argv[1]
SR, FPS = 48000, 60
TECLA = 0.075                       # segundos entre pulsaciones al teclear
G = json.load(open(os.path.join(HERE, "guion_mapa.json"), encoding="utf-8"))["lineas"]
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

LEAD = 0.18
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


BPM = 98
B = 60 / BPM
S = {s["id"]: s for s in subs}
DROP = S["solucion"]["ini"] - 0.05          # entra el beat completo con la solución
PRE = DROP - 0.6                             # medio compás de silencio antes

# Parte A: lo-fi tenso en La menor (Am F C G), filtrado
A = [(45, [69, 72, 76]), (41, [65, 69, 72]), (48, [67, 72, 76]), (43, [67, 71, 74])]
b, i = 0.0, 0
pump = np.ones(N)
while b < PRE:
    bass, ch = A[(i // 4) % 4]
    if i % 4 in (0, 2):
        put(mus, kick(), b, 0.55)
    if i % 4 == 0:
        put(mus, k808(hz(bass - 12)), b, 0.35)
    if i % 2 == 1:
        put(mus, clap(), b, 0.25)
    for h in range(2):
        put(mus, hat(), b + h * B / 2, 0.5)
    put(mus, pluck(ch[i % 3] + 12, 0.3, 1800), b + B / 2, 0.11)
    if i % 4 == 0:
        put(mus, pad(ch, 4 * B), b, 0.035)
    b += B; i += 1
# subida antes del drop
x = x_(1.4)
put(sfx, hp(rng.standard_normal(len(x)), 1500) * (x / x[-1]) ** 3, PRE - 1.4, 0.18)

# Parte B: luminosa en Do mayor (C G Am F), beat completo con sidechain
Bc = [(48, [72, 76, 79]), (43, [71, 74, 79]), (45, [72, 76, 81]), (41, [72, 77, 81])]
fin_beat = S["cta"]["ini"] - 0.1
b, i = DROP, 0
while b < fin_beat:
    bass, ch = Bc[(i // 4) % 4]
    put(mus, kick(), b, 0.8)
    pump_i = int(b * SR); n = int(0.25 * SR)
    pump[pump_i:pump_i + n] = np.minimum(pump[pump_i:pump_i + n], 0.35 + 0.65 * (np.arange(n) / n) ** 0.6)
    if i % 4 == 0:
        put(mus, k808(hz(bass - 12), 0.9), b, 0.5)
    if i % 2 == 1:
        put(mus, clap(), b, 0.5)
    for h in range(4 if i % 8 == 7 else 2):
        put(mus, hat(), b + h * B / (4 if i % 8 == 7 else 2), 0.6)
    put(mus, hat(True), b + B / 2, 0.25)
    for h, st in enumerate([0, 2, 1, 2]):
        put(mus, pluck(ch[st] + 12, 0.22, 5500), b + h * B / 4, 0.09)
    if i % 4 == 0:
        put(mus, pad(ch, 4 * B), b, 0.05)
    b += B; i += 1
# CTA: golpe + pad final
cta = S["cta"]["ini"]
put(mus, pad([60, 64, 67, 72, 76], TOTAL - cta + 0.2), cta - 0.2, 0.06)
k, j = cta, 0
while k < TOTAL - 1.5:
    put(mus, kick(), k, 0.35 if j % 2 == 0 else 0)
    put(mus, hat(), k + B / 2, 0.3)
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


# notificaciones con tono ascendente
for q, e in enumerate([e for e in eventos if e["tipo"] == "noti"]):
    e["k"] = q
for e in eventos:
    at, ti = e["t"], e["tipo"]
    if ti == "teclear":
        for c in range(len(e["texto"])):
            put(sfx, clic(), at + c * TECLA + rng.uniform(-0.008, 0.008), 0.5)
    elif ti == "pop":
        put(sfx, blip(500, 1200), at, 0.35)
    elif ti == "tap":
        put(sfx, clic(), at, 0.9); put(sfx, thud(110, 0.15), at, 0.35)
    elif ti == "sello":
        put(sfx, thud(60, 0.5), at, 0.9)
        x = x_(0.12); put(sfx, lp(rng.standard_normal(len(x)), 2500) * np.exp(-x * 40), at, 0.6)
    elif ti == "mensaje":
        put(sfx, blip(700, 1100, 0.06), at, 0.3); put(sfx, blip(1100, 1500, 0.06), at + 0.06, 0.25)
    elif ti == "caida":
        put(sfx, thud(85, 0.35), at, 1.0); put(sfx, clic(), at, 0.5); put(sfx, thud(140, 0.12), at + 0.12, 0.3)
    elif ti == "nfc":
        put(sfx, campana(96, 1.2), at, 0.22); put(sfx, campana(103, 1.0), at + 0.05, 0.14); put(sfx, thud(90, 0.3), at, 0.6)
    elif ti == "estrella":
        put(sfx, blip(800 + 160 * e["k"], 1600 + 220 * e["k"], 0.08), at, 0.35); put(sfx, clic(), at, 0.3)
    elif ti == "publicar":
        for q, m in enumerate([72, 76, 79, 84, 88]):
            put(sfx, campana(m, 0.8, 0.5), at + q * 0.05, 0.25)
        x = x_(1.0); put(sfx, hp(rng.standard_normal(len(x)), 6000) * np.exp(-x * 4) * 0.15, at, 1.0)
    elif ti == "noti":
        put(sfx, campana(88 + e.get("k", 0), 0.5), at, 0.18); put(sfx, campana(93, 0.6), at + 0.09, 0.16)
    elif ti == "golpe":
        put(sfx, thud(55, 1.2), at, 1.0)
        x = x_(1.6); put(sfx, hp(rng.standard_normal(len(x)), 3500) * np.exp(-x * 2.5) * 0.3, at, 0.8)

# barridos (whip) en cada corte
for e in escenas[1:]:
    put(sfx, whoosh(), e["from"] / FPS - 0.17, 0.55)

# ------------------------------------------------------------ 4. mezcla
mus = reverb(mus, 1.4, 0.15, 5)
sfx = reverb(sfx, 1.0, 0.12, 6)
ev = lfilter([0.003], [1, -0.997], np.abs(voz)); ev /= max(ev.max(), 1e-6)
mix = voz + mus * 0.62 * (1 - 0.55 * np.clip(ev * 4, 0, 1)) + sfx * 0.75
mix = np.tanh(mix * 1.25) / np.tanh(1.25)
mix *= 0.93 / np.abs(mix).max()
with wave.open(os.path.join(ROOT, "public", "mezcla_mapa.wav"), "w") as w:
    w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR)
    w.writeframes((mix * 32767).astype(np.int16).tobytes())

F = lambda s: round(s * FPS)
json.dump({
    "fps": FPS, "total": F(TOTAL), "tecla": TECLA, "escenas": escenas,
    "eventos": [{**e, "f": F(e["t"])} for e in eventos],
    "subs": [{"id": s["id"], "texto": s["l"]["sub"], "from": F(s["ini"]), "dur": F(s["fin"] - s["ini"]) + 12} for s in subs],
}, open(os.path.join(ROOT, "src", "timings_mapa.json"), "w", encoding="utf-8"), ensure_ascii=False, indent=1)


def ts(x):
    h, r = divmod(x, 3600); m, s = divmod(r, 60)
    return f"{int(h):02d}:{int(m):02d}:{int(s):02d},{int(round((s % 1) * 1000)):03d}"


with open(os.path.join(ROOT, "subtitulos_mapa.srt"), "w", encoding="utf-8") as f:
    for i, s in enumerate(subs, 1):
        f.write(f"{i}\n{ts(s['ini'])} --> {ts(s['fin'] + 0.2)}\n{s['l']['sub']}\n\n")

print(f"TOTAL {TOTAL:.2f}s  DROP {DROP:.2f}s")
for e in escenas:
    print(f"  {e['id']:9s} {e['from']/FPS:6.2f}s +{e['dur']/FPS:4.2f}s")
for e in eventos:
    print(f"     {e['escena']:9s} {e['tipo']:9s} {e['t']:6.2f}s")
