"""Audio de «UN DÍA EN UN BAR DE MELILLA»: voz neuronal Kokoro (más natural) + lo-fi relajado + ambiente + efectos.

Kokoro no da tiempos de palabra, así que se alinean con DTW (MFCC) contra una lectura de referencia de Piper,
que sí trae alineaciones de fonemas: así salen los subtítulos palabra a palabra.
Escribe public/mezcla_bar.wav, src/timings_bar.json (60 fps) y subtitulos_bar.srt.
Uso: python3 audio/make_audio_bar.py <carpeta kokoro (kokoro-v1.0.onnx + voices-v1.0.bin)> <piper davefx.onnx>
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
G = json.load(open(os.path.join(HERE, "guion_bar.json"), encoding="utf-8"))["lineas"]
KOKORO = Kokoro(os.path.join(sys.argv[1], "kokoro-v1.0.onnx"), os.path.join(sys.argv[1], "voices-v1.0.bin"))
REF = PiperVoice.load(sys.argv[2], include_alignments=True)
VOZ, VELOCIDAD = "em_alex", 1.0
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
            eventos.append({"escena": s["l"]["escena"], "linea": s["l"]["id"], "tipo": e["tipo"], "t": at + k * e.get("paso", 0), "k": k})

# ------------------------------------------------------------ 2. lo-fi relajado
mus = np.zeros(N)
amb = np.zeros(N)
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


def rhodes(m, d):
    x = x_(d)
    f = hz(m) * (1 + rng.uniform(-0.002, 0.002))
    s = np.sin(2 * np.pi * f * x + 0.6 * np.sin(2 * np.pi * f * x) * np.exp(-x * 3)) + 0.18 * np.sin(4 * np.pi * f * x) * np.exp(-x * 5)
    trem = 1 + 0.12 * np.sin(2 * np.pi * 4.5 * x)
    return s * trem * np.exp(-x * 0.9) * np.minimum(1, x / 0.01) * np.minimum(1, (d - x) / 0.15)


def kick():
    x = x_(0.35)
    return np.sin(2 * np.pi * np.cumsum(48 + 70 * np.exp(-x * 30)) / SR) * np.exp(-x * 9)


def caja():  # caja con escobilla
    x = x_(0.25)
    return bp(rng.standard_normal(len(x)), 900, 5000) * np.exp(-x * 16) * 0.35


def charles(o=False):
    x = x_(0.08)
    return hp(rng.standard_normal(len(x)), 7000) * np.exp(-x * 60) * 0.12


def bajo(m, d):
    x = x_(d)
    return np.sin(2 * np.pi * hz(m) * x) * np.minimum(1, x / 0.01) * np.minimum(1, (d - x) / 0.05) * 0.5


BPM = 78
B = 60 / BPM
# Fmaj7 Em7 Dm7 Cmaj7
ACORDES = [(41, [57, 60, 64, 69]), (40, [55, 59, 62, 67]), (38, [53, 57, 60, 65]), (36, [52, 55, 59, 64])]
MEL = [76, 0, 74, 72, 0, 69, 72, 0, 74, 0, 72, 71, 0, 67, 69, 0]
b, i = 0.6, 0
while b < TOTAL - 1.0:
    compas = i // 4
    raiz, ch = ACORDES[compas % 4]
    tiempo = i % 4
    sw = 0.07 * B  # swing
    if tiempo == 0:
        for q, n in enumerate(ch):
            put(mus, rhodes(n, B * 3.9), b + q * 0.012, 0.11)
        put(mus, bajo(raiz, B * 1.7), b, 0.55)
    if tiempo == 2:
        put(mus, bajo(raiz + 7 if compas % 2 else raiz, B * 1.6), b, 0.45)
    if tiempo in (0, 2) or (tiempo == 3 and compas % 2):
        put(mus, kick(), b + (0.5 * B if tiempo == 3 else 0), 0.5)
    if tiempo in (1, 3):
        put(mus, caja(), b, 0.55)
    for h in range(2):
        put(mus, charles(), b + h * B / 2 + (sw if h else 0), 0.7 if h else 0.45)
    m = MEL[(i * 2 + compas) % 16]
    if m and compas >= 2:
        put(mus, rhodes(m + 12, B * 0.9), b + B / 2 + sw, 0.045)
    b += B
    i += 1
mus = lp(mus, 4200, 2)
# crepitar de vinilo
crep = np.zeros(N)
for _ in range(int(TOTAL * 9)):
    p = rng.integers(0, N - 200)
    crep[p:p + 40] += rng.standard_normal(40) * np.exp(-np.arange(40) / 8) * rng.uniform(0.05, 0.3)
mus += hp(crep, 2000) * 0.25 + lp(rng.standard_normal(N), 6000) * 0.004
mus *= np.minimum(1, np.arange(N) / (1.2 * SR)) * np.minimum(1, (N - np.arange(N)) / (2.0 * SR))

# ------------------------------------------------------------ 3. ambiente
def olas(ini, fin, g):
    n0, n1 = int(ini * SR), int(min(fin, TOTAL) * SR)
    x = np.arange(n1 - n0) / SR
    ruido = lp(rng.standard_normal(n1 - n0), 900)
    vaiven = 0.55 + 0.45 * np.sin(2 * np.pi * x / 6.5) ** 2
    fundido = np.minimum(1, x / 1.0) * np.minimum(1, (x[-1] - x) / 1.0)
    amb[n0:n1] += ruido * vaiven * fundido * g


def murmullo(ini, fin, g):
    n0, n1 = int(ini * SR), int(min(fin, TOTAL) * SR)
    x = np.arange(n1 - n0) / SR
    voces = bp(rng.standard_normal(n1 - n0), 250, 1800)
    mod = 0.6 + 0.4 * np.abs(np.sin(2 * np.pi * x * 1.7) * np.sin(2 * np.pi * x * 0.63))
    fundido = np.minimum(1, x / 0.8) * np.minimum(1, (x[-1] - x) / 0.8)
    amb[n0:n1] += voces * mod * fundido * g


E = {e["id"]: e for e in escenas}
fin_esc = lambda k: E[k]["ini"] + E[k]["dur"] / FPS  # noqa: E731
olas(0, fin_esc("amanecer") + 0.5, 0.05)
murmullo(E["cafe"]["ini"], fin_esc("tarjeta"), 0.03)
olas(E["atardecer"]["ini"] - 0.3, TOTAL, 0.045)

# ------------------------------------------------------------ 4. efectos suaves
def campana(m, d=1.2, g=1.0, brillo=1.0):
    x = x_(d)
    f = hz(m)
    return (np.sin(2 * np.pi * f * x) + 0.3 * brillo * np.sin(2 * np.pi * 2.76 * f * x) * np.exp(-x * 4) + 0.15 * np.sin(2 * np.pi * 5.4 * f * x) * np.exp(-x * 8)) * np.exp(-x * 3) * g


def tintineo():  # cuchara contra taza
    out = np.zeros(int(0.5 * SR))
    for k, (m, at) in enumerate([(96, 0), (98, 0.09)]):
        c = campana(m, 0.4, 0.6, 1.5)
        out[int(at * SR):int(at * SR) + len(c)] += c[: len(out) - int(at * SR)]
    return out


def persiana(d=1.1):
    out = np.zeros(int(d * SR))
    n = 26
    for k in range(n):
        at = d * (k / n) ** 0.8
        c = bp(rng.standard_normal(int(0.03 * SR)), 1500, 6000) * np.exp(-np.arange(int(0.03 * SR)) / SR * 120)
        i0 = int(at * SR)
        out[i0:i0 + len(c)] += c[: len(out) - i0] * (0.6 + 0.4 * rng.random())
    return lp(out, 5000) * 0.6


def crujido():
    out = np.zeros(int(0.35 * SR))
    for k in range(7):
        i0 = int(rng.uniform(0, 0.3) * SR)
        c = hp(rng.standard_normal(int(0.02 * SR)), 2500) * np.exp(-np.arange(int(0.02 * SR)) / SR * 150)
        out[i0:i0 + len(c)] += c[: len(out) - i0]
    return out * 0.5


def soplo(d=0.6):
    x = x_(d)
    return bp(rng.standard_normal(len(x)), 400, 3000) * np.sin(np.pi * x / x[-1]) ** 2 * 0.3


def pop():
    x = x_(0.12)
    return np.sin(2 * np.pi * np.cumsum(np.linspace(300, 700, len(x))) / SR) * np.exp(-x * 30)


for e in eventos:
    at, ti = e["t"], e["tipo"]
    if ti == "persiana":
        put(sfx, persiana(), at, 0.35)
    elif ti == "taza":
        put(sfx, tintineo(), at, 0.25)
    elif ti == "tostada":
        put(sfx, crujido(), at, 0.35)
    elif ti == "campanilla":
        put(sfx, campana(88, 1.4, 1, 1.2), at, 0.12)
        put(sfx, campana(84, 1.4, 1, 1.2), at + 0.14, 0.1)
    elif ti == "sonrisa":
        put(sfx, campana(84, 1.0), at, 0.07)
        put(sfx, campana(91, 1.0), at + 0.08, 0.05)
    elif ti == "sevan":
        put(sfx, campana(84, 1.4, 1, 1.2), at, 0.07)
        put(sfx, soplo(0.8), at - 0.1, 0.3)
    elif ti == "tarjeta":
        for q, m in enumerate([84, 88, 91, 96]):
            put(sfx, campana(m, 1.0, 0.6), at + q * 0.07, 0.06)
    elif ti == "nfc":
        put(sfx, campana(96, 1.2), at, 0.1)
        put(sfx, campana(103, 1.0), at + 0.06, 0.06)
    elif ti == "estrella":
        put(sfx, campana(84 + [0, 2, 4, 7, 9][e["k"]], 0.8), at, 0.07)
    elif ti == "check":
        for q, m in enumerate([72, 76, 79, 84]):
            put(sfx, campana(m, 1.4, 0.6), at + q * 0.05, 0.07)
    elif ti in ("busca", "marca"):
        put(sfx, soplo(0.7), at - 0.2, 0.3)
    elif ti in ("pin", "telefono", "pregunta"):
        put(sfx, pop(), at, 0.12)
        put(sfx, campana(91, 0.8), at + 0.03, 0.05)
for e in escenas[1:]:
    put(sfx, soplo(0.9), e["ini"] - 0.45, 0.22)

# ------------------------------------------------------------ 5. mezcla con ducking suave
mus = reverb(mus, 1.2, 0.12, 5)
sfx = reverb(sfx, 1.0, 0.18, 6)
env = lfilter([0.002], [1, -0.998], np.abs(voz))
env /= max(env.max(), 1e-6)
duck = 1 - 0.45 * np.clip(env * 4, 0, 1)
mix = voz + mus * 0.75 * duck + amb * duck + sfx
mix = np.tanh(mix * 1.15) / np.tanh(1.15)
mix *= 0.9 / np.abs(mix).max()
with wave.open(os.path.join(ROOT, "public", "mezcla_bar.wav"), "w") as w:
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
    open(os.path.join(ROOT, "src", "timings_bar.json"), "w", encoding="utf-8"),
    ensure_ascii=False,
    indent=1,
)


def ts(x):
    h, r = divmod(x, 3600)
    m, s = divmod(r, 60)
    return f"{int(h):02d}:{int(m):02d}:{int(s):02d},{int(round((s % 1) * 1000)):03d}"


with open(os.path.join(ROOT, "subtitulos_bar.srt"), "w", encoding="utf-8") as f:
    for i, s in enumerate(lineas, 1):
        f.write(f"{i}\n{ts(s['ini'])} --> {ts(s['fin'] + 0.1)}\n{s['l']['voz']}\n\n")

print(f"TOTAL {TOTAL:.2f}s")
for e in escenas:
    print(f"  {e['id']:10s} {e['from'] / FPS:6.2f}s +{e['dur'] / FPS:5.2f}s")
for s in lineas:
    print("   ", s["l"]["id"], f"[{s['ini']:.2f}-{s['fin']:.2f}]", " ".join(f"{w}@{a:.2f}" for w, a, b in s["palabras"]))
