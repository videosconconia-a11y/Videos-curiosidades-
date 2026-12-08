"""Audio de «5 SEÑALES»: voz Kokoro rápida + electrónica a 128 bpm con sidechain + impactos, subidas y redoble.

Kokoro no da tiempos de palabra, así que se alinean con DTW (MFCC) contra una lectura de referencia de Piper,
que sí trae alineaciones de fonemas: así salen los subtítulos palabra a palabra.
Escribe public/mezcla_rapido.wav, src/timings_rapido.json (60 fps) y subtitulos_rapido.srt.
Uso: python3 audio/make_audio_rapido.py <carpeta kokoro (kokoro-v1.0.onnx + voices-v1.0.bin)> <piper davefx.onnx>
"""
import json, os, re, sys, wave, warnings
import numpy as np
from scipy.signal import butter, fftconvolve, lfilter, resample_poly, sosfilt

warnings.filterwarnings("ignore")
import librosa  # noqa: E402
from kokoro_onnx import Kokoro  # noqa: E402
from piper import PiperVoice  # noqa: E402
from piper.config import SynthesisConfig  # noqa: E402

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
SR, FPS = 48000, 60
G = json.load(open(os.path.join(HERE, "guion_rapido.json"), encoding="utf-8"))["lineas"]
KOKORO = Kokoro(os.path.join(sys.argv[1], "kokoro-v1.0.onnx"), os.path.join(sys.argv[1], "voices-v1.0.bin"))
REF = PiperVoice.load(sys.argv[2], include_alignments=True)
VOZ, VELOCIDAD = "em_alex", 1.16
rng = np.random.default_rng(21)


def lp(x, f, o=2):
    return sosfilt(butter(o, f, "low", fs=SR, output="sos"), x)


def hp(x, f, o=2):
    return sosfilt(butter(o, f, "high", fs=SR, output="sos"), x)


def bp(x, a, b, o=2):
    return sosfilt(butter(o, [a, b], "band", fs=SR, output="sos"), x)


def reverb(x, decay, wet, seed):
    r = np.random.default_rng(seed)
    n = int(decay * SR)
    ir = lp(r.standard_normal(n) * np.exp(-np.arange(n) / SR * 6.9 / decay), 5000)
    ir /= np.sqrt(np.sum(ir ** 2))
    return x * (1 - wet) + fftconvolve(x, ir)[: len(x)] * wet


def recorta(x, sr, umbral=0.01):
    idx = np.where(np.abs(x) > umbral)[0]
    i0, i1 = max(idx[0] - int(0.01 * sr), 0), min(idx[-1] + int(0.08 * sr), len(x))
    return x[i0:i1], i0 / sr


def referencia(texto):
    """Lectura de Piper con tiempos de palabra (inicio, fin) en segundos, sin silencio inicial."""
    palabras_txt = texto.split()
    audio, tiempos, pos, k = [], [], 0, 0
    for ch in REF.synthesize(texto, SynthesisConfig(length_scale=1.0), include_alignments=True):
        sr = ch.sample_rate
        grupos, actual, t = [], None, pos
        for al in ch.phoneme_alignments or []:
            n = int(al.num_samples)
            letra = al.phoneme not in (" ", "^", "$", "_") and not re.match(r"[.,:;!?¡¿…]", al.phoneme)
            if al.phoneme == " ":
                if actual:
                    grupos.append(actual)
                actual = None
            elif letra:
                actual = [t, t + n] if actual is None else [actual[0], t + n]
            t += n
        if actual:
            grupos.append(actual)
        for g in grupos:
            if k < len(palabras_txt):
                tiempos.append([palabras_txt[k], g[0] / sr, g[1] / sr])
                k += 1
        a = ch.audio_int16_array.astype(np.float64) / 32768
        audio.append(a)
        pos += len(a)
    while k < len(palabras_txt):
        u = tiempos[-1][2]
        tiempos.append([palabras_txt[k], u, u + 0.2])
        k += 1
    x = np.concatenate(audio)
    x, off = recorta(x, sr)
    return x, sr, [[w, a - off, b - off] for w, a, b in tiempos]


def mfcc(x, sr):
    y = librosa.resample(x.astype(np.float32), orig_sr=sr, target_sr=16000)
    m = librosa.feature.mfcc(y=y, sr=16000, n_mfcc=20, hop_length=160, n_fft=512)[1:]
    return (m - m.mean(axis=1, keepdims=True)) / (m.std(axis=1, keepdims=True) + 1e-6)


def tts(linea):
    texto = linea["voz"]
    a, sr = KOKORO.create(texto, voice=VOZ, speed=VELOCIDAD, lang="es")
    a = np.asarray(a, dtype=np.float64)
    a, _ = recorta(a, sr)
    ref, rsr, tw = referencia(texto)
    # DTW referencia -> Kokoro
    _, camino = librosa.sequence.dtw(X=mfcc(ref, rsr), Y=mfcc(a, sr), metric="cosine")
    camino = camino[::-1]
    tr, tk = camino[:, 0] * 0.01, camino[:, 1] * 0.01
    mapa = lambda t: float(np.interp(t, tr, tk))  # noqa: E731
    dur = len(a) / sr
    palabras = [[w, min(mapa(i), dur), min(max(mapa(f), mapa(i) + 0.06), dur)] for w, i, f in tw]
    return resample_poly(a, SR, sr), palabras


# ------------------------------------------------------------ 1. voz
lineas, t = [], 0.0
for l in G:
    x, tw = tts(l)
    t += l["pausa"]
    lineas.append({"l": l, "x": x, "ini": t, "fin": t + len(x) / SR, "palabras": [(w, t + a, t + b) for w, a, b in tw]})
    t += len(x) / SR + l["extra"]
TOTAL = t
N = int(TOTAL * SR)
voz = np.zeros(N)
for s in lineas:
    i0 = int(s["ini"] * SR)
    voz[i0:i0 + len(s["x"])] += s["x"][: N - i0]
# cadena de voz cálida: paso alto, un poco de cuerpo, compresión suave y sala pequeña
voz = hp(voz, 75)
voz = voz + 0.15 * bp(voz, 150, 400)
env_c = lfilter([0.01], [1, -0.99], np.abs(voz))
voz = voz / np.maximum(1, (env_c / (env_c.max() * 0.35)) ** 0.4)
voz = reverb(voz, 0.5, 0.07, 2)
voz *= 0.88 / np.abs(voz).max()

LEAD = 0.1
escenas = []
for s in lineas:
    e = s["l"]["escena"]
    if not escenas or escenas[-1]["id"] != e:
        escenas.append({"id": e, "ini": 0.0 if not escenas else s["ini"] - LEAD})
for i, e in enumerate(escenas):
    fin = escenas[i + 1]["ini"] if i + 1 < len(escenas) else TOTAL
    e["from"], e["dur"] = round(e["ini"] * FPS), round(fin * FPS) - round(e["ini"] * FPS)

eventos = []
for s in lineas:
    for e in s["l"]["eventos"]:
        if "palabra" in e:
            at = s["palabras"][e["palabra"]][1]
        elif e.get("desde_fin"):
            at = s["fin"] - e["t"]
        else:
            at = s["ini"] + e["t"]
        for k in range(e.get("n", 1)):
            eventos.append({"escena": s["l"]["escena"], "linea": s["l"]["id"], "tipo": e["tipo"], "t": at + k * e.get("paso", 0), "k": k, "valor": e.get("valor", "")})

# ------------------------------------------------------------ 2. música electrónica a 128 bpm con sidechain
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


def x_(d):
    return np.arange(int(d * SR)) / SR


def hz(m):
    return 440 * 2 ** ((m - 69) / 12)


def kick():
    x = x_(0.28)
    return np.tanh(2.0 * np.sin(2 * np.pi * np.cumsum(48 + 170 * np.exp(-x * 40)) / SR) * np.exp(-x * 11))


def clap():
    x = x_(0.22)
    e = sum(np.exp(-np.maximum(x - d, 0) * 40) * (x >= d) for d in (0, 0.01, 0.022)) / 2
    return bp(rng.standard_normal(len(x)), 1000, 7000) * e * 0.6


def hat(abierto=False):
    x = x_(0.18 if abierto else 0.04)
    return hp(rng.standard_normal(len(x)), 7500) * np.exp(-x * (18 if abierto else 110)) * 0.2


def saw(f, x):
    return 2 * ((f * x) % 1) - 1


def bajo(m, d):
    x = x_(d)
    f = hz(m)
    s = lp(saw(f, x) + saw(f * 1.006, x), 900) + 0.6 * np.sin(2 * np.pi * f * x)
    return s * np.minimum(1, x / 0.003) * np.minimum(1, (d - x) / 0.01) * 0.35


def acorde(notas, d):
    x = x_(d)
    s = sum(saw(hz(m), x) + saw(hz(m) * 1.004, x) for m in notas)
    return lp(s, 2600) * np.minimum(1, x / 0.005) * np.exp(-x * 7) * 0.06


BPM = 128
B = 60 / BPM
PROG = [(45, [69, 72, 76]), (41, [69, 72, 77]), (36, [67, 72, 76]), (43, [67, 71, 74])]  # Lam Fa Do Sol
redoble = [e["t"] for e in eventos if e["tipo"] == "redoble"][0]
drop = [e["t"] for e in eventos if e["tipo"] == "tarjeta"][0]
side = np.ones(N)
b, i = 0.0, 0
while b < TOTAL - 0.3:
    raiz, ch = PROG[(i // 8) % 4]
    callado = redoble - 0.05 <= b < drop - 0.05
    if not callado:
        put(mus, kick(), b, 0.75)
        i0 = int(b * SR)
        n = min(int(B * SR), N - i0)
        side[i0:i0 + n] = np.minimum(side[i0:i0 + n], 1 - 0.75 * np.exp(-np.arange(n) / SR * 9))
        if i % 2 == 1:
            put(mus, clap(), b, 0.55)
        for h in range(4):
            put(mus, hat(h == 2), b + h * B / 4, 0.8 if h % 2 else 0.4)
        for h in range(4):
            put(mus, bajo(raiz - 12 + (12 if h % 2 else 0), B / 4 * 0.9), b + h * B / 4, 0.9)
        for h in (0, 0.75, 1.5):
            if (i % 2 == 0 and h < 1) or (i % 2 == 1 and h >= 0.75):
                put(mus, acorde([m + 12 if (i // 2) % 2 else m for m in ch], B * 0.5), b + (h % 1) * B, 1.0)
    b += B
    i += 1
mus *= side


# ------------------------------------------------------------ 3. efectos de ritmo rápido
def impacto():
    x = x_(1.0)
    sub = np.sin(2 * np.pi * np.cumsum(30 + 90 * np.exp(-x * 10)) / SR) * np.exp(-x * 3.5)
    nz = lp(rng.standard_normal(len(x)), 3000) * np.exp(-x * 14) * 0.6
    return np.tanh((sub + nz) * 1.8)


def subida(d=0.6):
    x = x_(d)
    nz = rng.standard_normal(len(x))
    out = np.zeros_like(nz)
    k = 12
    seg = len(x) // k
    for q in range(k):
        out[q * seg:(q + 1) * seg] = bp(nz[q * seg:(q + 1) * seg], 300 + q * 500, 900 + q * 900)
    return out * (x / x[-1]) ** 2 * 0.5


def whoosh(d=0.25):
    x = x_(d)
    nz = rng.standard_normal(len(x))
    out = np.zeros_like(nz)
    seg = len(x) // 8
    for q in range(8):
        out[q * seg:(q + 1) * seg] = lp(nz[q * seg:(q + 1) * seg], 600 + 6000 * np.sin(np.pi * (q + 0.5) / 8))
    return out * np.sin(np.pi * x / x[-1]) ** 2 * 0.6


def pop(f0=350, f1=900):
    x = x_(0.1)
    return np.sin(2 * np.pi * np.cumsum(np.linspace(f0, f1, len(x))) / SR) * np.exp(-x * 35)


def campana(m, d=0.8):
    x = x_(d)
    f = hz(m)
    return (np.sin(2 * np.pi * f * x) + 0.3 * np.sin(2 * np.pi * 2.76 * f * x) * np.exp(-x * 4)) * np.exp(-x * 4)


def caja():
    x = x_(0.12)
    return (bp(rng.standard_normal(len(x)), 1500, 6000) * 0.7 + np.sin(2 * np.pi * 190 * x) * 0.5) * np.exp(-x * 30)


def error():
    x = x_(0.35)
    return lp(saw(110, x) + saw(116, x), 1500) * np.exp(-x * 6) * 0.4


for e in eventos:
    at, ti = e["t"], e["tipo"]
    if ti == "golpe":
        put(sfx, impacto(), at, 0.7)
    elif ti == "numero":
        put(sfx, subida(0.45), at - 0.45, 0.5)
        put(sfx, impacto(), at, 0.55)
    elif ti in ("perdiendo", "nadie", "espoiler", "buscar", "vacia", "meses"):
        put(sfx, error(), at, 0.45)
    elif ti in ("encantados", "estrellas", "mejor", "luego", "clientes", "ojo", "chip"):
        put(sfx, pop(), at, 0.35)
    elif ti == "duele":
        put(sfx, impacto(), at, 0.45)
    elif ti == "cafe":
        put(sfx, campana(88, 0.6), at, 0.15)
    elif ti == "redoble":
        d = drop - at
        k, tt = 0, at
        while tt < drop - 0.02:
            put(sfx, caja(), tt, 0.25 + 0.45 * (tt - at) / d)
            tt += max(0.035, 0.12 - 0.085 * (tt - at) / d)
        put(sfx, subida(d), at, 0.6)
    elif ti == "tarjeta":
        put(sfx, impacto(), at, 0.8)
    elif ti == "toque":
        put(sfx, pop(600, 1400), at, 0.4)
        put(sfx, campana(96, 0.9), at + 0.04, 0.15)
    elif ti == "estrella":
        put(sfx, campana(84 + [0, 4, 7, 12, 16][e["k"]], 0.5), at, 0.13)
    elif ti in ("marca", "telefono"):
        put(sfx, whoosh(), at - 0.12, 0.45)
        put(sfx, pop(), at, 0.25)
    elif ti in ("like", "sigue"):
        put(sfx, pop(500, 1200), at, 0.4)
        put(sfx, campana(91 if ti == "like" else 95, 0.7), at + 0.03, 0.13)
for e in escenas[1:]:
    put(sfx, whoosh(0.22), e["ini"] - 0.18, 0.5)

# ------------------------------------------------------------ 5. mezcla con ducking suave
mus = reverb(mus, 0.5, 0.05, 5)
sfx = reverb(sfx, 0.6, 0.1, 6)
env = lfilter([0.002], [1, -0.998], np.abs(voz))
env /= max(env.max(), 1e-6)
duck = 1 - 0.4 * np.clip(env * 4, 0, 1)
mix = voz + mus * 0.55 * duck + sfx * 0.8
mix = np.tanh(mix * 1.15) / np.tanh(1.15)
mix *= 0.9 / np.abs(mix).max()
with wave.open(os.path.join(ROOT, "public", "mezcla_rapido.wav"), "w") as w:
    w.setnchannels(1)
    w.setsampwidth(2)
    w.setframerate(SR)
    w.writeframes((mix * 32767).astype(np.int16).tobytes())

F = lambda s: round(s * FPS)  # noqa: E731
json.dump(
    {
        "fps": FPS,
        "total": F(TOTAL),
        "escenas": [{"id": e["id"], "from": e["from"], "dur": e["dur"]} for e in escenas],
        "eventos": [{**e, "f": F(e["t"])} for e in eventos],
        "lineas": [{"id": s["l"]["id"], "escena": s["l"]["escena"], "from": F(s["ini"]), "to": F(s["fin"])} for s in lineas],
        "palabras": [{"w": w, "from": F(a), "to": F(b), "linea": s["l"]["id"]} for s in lineas for w, a, b in s["palabras"]],
    },
    open(os.path.join(ROOT, "src", "timings_rapido.json"), "w", encoding="utf-8"),
    ensure_ascii=False,
    indent=1,
)


def ts(x):
    h, r = divmod(x, 3600)
    m, s = divmod(r, 60)
    return f"{int(h):02d}:{int(m):02d}:{int(s):02d},{int(round((s % 1) * 1000)):03d}"


with open(os.path.join(ROOT, "subtitulos_rapido.srt"), "w", encoding="utf-8") as f:
    for i, s in enumerate(lineas, 1):
        f.write(f"{i}\n{ts(s['ini'])} --> {ts(s['fin'] + 0.1)}\n{s['l']['voz']}\n\n")

print(f"TOTAL {TOTAL:.2f}s")
for e in escenas:
    print(f"  {e['id']:10s} {e['from'] / FPS:6.2f}s +{e['dur'] / FPS:5.2f}s")
for s in lineas:
    print("   ", s["l"]["id"], f"[{s['ini']:.2f}-{s['fin']:.2f}]", " ".join(f"{w}@{a:.2f}" for w, a, b in s["palabras"]))
