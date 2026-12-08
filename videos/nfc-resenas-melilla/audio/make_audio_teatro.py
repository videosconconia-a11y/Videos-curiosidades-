"""Audio de «LA OBRA»: voz Kokoro rápida (la de «7 señales») + una banda sonora distinta en cada acto
(telón orquestal, jazz negro con lluvia, ragtime de cine mudo, western, synthwave, musical de Broadway y aplausos)
y un tratamiento de voz por acto (sala de teatro, gramófono, eco de western, coro futurista).

Kokoro no da tiempos de palabra, así que se alinean con DTW (MFCC) contra una lectura de referencia de Piper,
que sí trae alineaciones de fonemas: así salen los subtítulos palabra a palabra.
Escribe public/mezcla_teatro.wav, src/timings_teatro.json (60 fps) y subtitulos_teatro.srt.
Uso: python3 audio/make_audio_teatro.py <carpeta kokoro (kokoro-v1.0.onnx + voices-v1.0.bin)> <piper davefx.onnx>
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
G = json.load(open(os.path.join(HERE, "guion_teatro.json"), encoding="utf-8"))["lineas"]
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
def fx_voz(x, escena):
    if escena == "mudo":  # gramófono: banda estrecha y algo de saturación
        y = bp(x, 350, 3200, 3)
        return np.tanh(y * 2.2) / 1.6
    if escena == "noir":
        return reverb(x, 1.2, 0.16, 11)
    if escena == "oeste":  # eco de cañón
        y = x.copy()
        d = int(0.23 * SR)
        y[d:] += 0.28 * lp(x[:-d], 2500)
        return y
    if escena == "futuro":  # coro con ligero barrido
        t = np.arange(len(x)) / SR
        idx = np.clip(np.arange(len(x)) - (0.012 + 0.004 * np.sin(2 * np.pi * 0.6 * t)) * SR, 0, len(x) - 1)
        return 0.8 * x + 0.35 * np.interp(idx, np.arange(len(x)), x)
    if escena == "entreacto":  # voz de megafonía cálida
        return bp(x, 180, 5000, 2) * 1.1
    if escena in ("telon", "musical", "fin", "like"):
        return reverb(x, 1.6, 0.12, 12)
    return x


for s in lineas:
    i0 = int(s["ini"] * SR)
    xs = fx_voz(s["x"], s["l"]["escena"])
    voz[i0:i0 + len(xs)] += xs[: N - i0]
# cadena de voz cálida: paso alto, un poco de cuerpo, compresión suave y sala pequeña
voz = hp(voz, 75)
voz = voz + 0.15 * bp(voz, 150, 400)
env_c = lfilter([0.01], [1, -0.99], np.abs(voz))
voz = voz / np.maximum(1, (env_c / (env_c.max() * 0.35)) ** 0.4)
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

# ------------------------------------------------------------ 2. banda sonora: un género musical por acto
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


def saw(f, x):
    return 2 * ((f * x) % 1) - 1


def ks(f, d, brillo=0.5, decae=0.996):
    """Cuerda pulsada Karplus-Strong (guitarra, piano de saloon, contrabajo)."""
    n = int(d * SR)
    p = max(2, int(SR / f))
    buf = rng.uniform(-1, 1, p)
    buf = lfilter([brillo, 1 - brillo], [1], buf)
    out = np.zeros(n)
    for i in range(n):
        v = buf[i % p]
        out[i] = v
        buf[i % p] = decae * 0.5 * (v + buf[(i + 1) % p])
    return out


def ruido(d):
    return rng.standard_normal(int(d * SR))


def kick(g=1.0):
    x = x_(0.28)
    return np.tanh(2.0 * np.sin(2 * np.pi * np.cumsum(48 + 160 * np.exp(-x * 38)) / SR) * np.exp(-x * 11)) * g


def caja(d=0.15, tono=190):
    x = x_(d)
    return (bp(ruido(d), 1500, 6500) * 0.7 + np.sin(2 * np.pi * tono * x) * 0.5) * np.exp(-x * 28)


def hat(d=0.05):
    x = x_(d)
    return hp(ruido(d), 7500) * np.exp(-x * (110 if d < 0.1 else 14)) * 0.22


def timbal(m=40, d=1.2):
    x = x_(d)
    return np.sin(2 * np.pi * hz(m) * x * (1 + 0.04 * np.exp(-x * 8))) * np.exp(-x * 3) + lp(ruido(d), 300) * np.exp(-x * 20) * 0.4


def metal(notas, d, ataque=0.03, brillo=2500):
    x = x_(d)
    s = sum(saw(hz(m), x) + saw(hz(m) * 1.005, x) for m in notas)
    return lp(s, brillo) * np.minimum(1, x / ataque) * np.minimum(1, (d - x) / 0.08) * 0.12


def cuerda(notas, d):
    x = x_(d)
    s = sum(saw(hz(m), x) + saw(hz(m) * 1.003, x) + saw(hz(m) * 0.997, x) for m in notas)
    return lp(s, 1800) * np.minimum(1, x / 0.3) * np.minimum(1, (d - x) / 0.3) * 0.05


def silbido(m, d):
    x = x_(d)
    f = hz(m) * (1 + 0.012 * np.sin(2 * np.pi * 5.5 * x))
    return (np.sin(2 * np.pi * np.cumsum(f) / SR) + 0.05 * bp(ruido(d), 1500, 4000)) * np.minimum(1, x / 0.05) * np.minimum(1, (d - x) / 0.08) * 0.3


def trompeta_sorda(m, d):
    x = x_(d)
    f = hz(m) * (1 + 0.008 * np.sin(2 * np.pi * 5 * x))
    ph = 2 * np.pi * np.cumsum(f) / SR
    s = sum(np.sin(k * ph) / k for k in range(1, 7))
    return bp(s, 500, 2200) * np.minimum(1, x / 0.04) * np.minimum(1, (d - x) / 0.06) * 0.35


def campana(m, d=0.8):
    x = x_(d)
    f = hz(m)
    return (np.sin(2 * np.pi * f * x) + 0.3 * np.sin(2 * np.pi * 2.76 * f * x) * np.exp(-x * 4)) * np.exp(-x * 4)


def whoosh(d=0.45):
    x = x_(d)
    nz = ruido(d)
    out = np.zeros_like(nz)
    seg = len(x) // 10
    for q in range(10):
        out[q * seg:(q + 1) * seg] = lp(nz[q * seg:(q + 1) * seg], 400 + 4000 * np.sin(np.pi * (q + 0.5) / 10))
    return out * np.sin(np.pi * x / x[-1]) ** 2 * 0.6


def aplauso(d):
    out = np.zeros(int(d * SR))
    t = 0.0
    while t < d - 0.05:
        c = bp(ruido(0.03), 800, 5000) * np.exp(-x_(0.03) * 120)
        i0 = int(t * SR)
        out[i0:i0 + len(c)] += c[: len(out) - i0] * rng.uniform(0.3, 1)
        t += rng.exponential(0.006)
    env = np.minimum(1, np.arange(len(out)) / SR / 0.4) * np.minimum(1, (d - np.arange(len(out)) / SR) / 0.8)
    return out * env * 0.5


ini = {e["id"]: e["ini"] for e in escenas}
orden = [e["id"] for e in escenas]
fin_de = {e: (ini[orden[i + 1]] if i + 1 < len(orden) else TOTAL) for i, e in enumerate(orden)}
EV = {}
for e in eventos:
    EV.setdefault(e["tipo"], []).append(e["t"])


def tramo(esc):
    return ini[esc], fin_de[esc]


# --- telón: redoble de timbal que crece y acorde orquestal al abrirse
a, b = tramo("telon")
abre = EV["abre"][0]
t = a
while t < abre - 0.05:
    put(mus, timbal(38, 0.25), t, 0.15 + 0.5 * (t - a) / (abre - a))
    t += 0.07
put(mus, timbal(33, 2.0), abre, 1.0)
put(mus, metal([50, 57, 62, 66, 69], b - abre + 0.3, 0.02, 3200), abre, 1.0)
put(mus, cuerda([62, 66, 69, 74], b - abre + 0.4), abre, 1.0)

# --- cine negro: jazz con swing, contrabajo andante, trompeta con sordina y lluvia
a, b = tramo("noir")
BPM = 132
B = 60 / BPM
lluvia = hp(lp(ruido(b - a + 0.6), 6000), 900) * 0.12
put(mus, lluvia, a - 0.1, 1.0)
paseo = [38, 41, 43, 44, 45, 43, 41, 40]
k = 0
t = a
while t < b:
    put(mus, lp(ks(hz(paseo[k % 8]), B, 0.2, 0.995), 700), t, 0.9)
    put(mus, hat(0.25), t, 0.4)
    put(mus, hat(0.05), t + B * 0.66, 0.4)
    if k % 2:
        put(mus, lp(ruido(0.25), 3000) * np.exp(-x_(0.25) * 10) * 0.25, t, 1.0)
    k += 1
    t += B
frase = [(62, 0.5), (65, 0.25), (67, 0.75), (70, 0.4), (69, 1.0)]
t = a + 2 * B
for m, d in frase:
    put(mus, trompeta_sorda(m, d * B * 2), t, 0.8)
    t += d * B * 2

# --- cine mudo: ragtime de piano con proyector y crujidos (todo «enlatado»)
a, b = tramo("mudo")
BPM = 150
B = 60 / BPM
mudo = np.zeros(int((b - a + 0.5) * SR))
ACORDES = [(43, [62, 67, 71]), (43, [62, 67, 71]), (38, [60, 66, 69]), (43, [62, 67, 71])]
mel = [74, 76, 79, 76, 74, 71, 74, 79, 81, 79, 76, 74, 72, 71, 69, 67]
k = 0
t = 0.0
while t < b - a:
    raiz, ch = ACORDES[(k // 4) % 4]
    i0 = int(t * SR)

    def p_(sig, off=0.0, g=1.0):
        j = int((t + off) * SR)
        n = min(len(sig), len(mudo) - j)
        if n > 0:
            mudo[j:j + n] += sig[:n] * g

    if k % 2 == 0:
        p_(ks(hz(raiz), B, 0.6, 0.994), 0, 0.8)
    else:
        for m in ch:
            p_(ks(hz(m), B, 0.7, 0.993), 0, 0.35)
    p_(ks(hz(mel[k % 16]), B * 0.5, 0.8, 0.993), B * (0.5 if k % 3 == 1 else 0), 0.5)
    k += 1
    t += B
mudo = bp(mudo, 250, 3500, 3)
cl = np.zeros_like(mudo)
for j in range(0, len(cl), int(SR / 24)):
    cl[j:j + 30] += 0.12
crujido = (rng.random(len(mudo)) < 0.0007) * rng.uniform(-0.5, 0.5, len(mudo))
mudo = mudo + hp(cl, 2000) + crujido + lp(ruido(len(mudo) / SR), 2000) * 0.02
put(mus, mudo, a, 0.9)

# --- western: viento, guitarra con eco, silbido y trote
a, b = tramo("oeste")
put(mus, bp(ruido(b - a + 0.3), 300, 1200) * (0.6 + 0.4 * np.sin(2 * np.pi * 0.3 * x_(b - a + 0.3))) * 0.12, a, 1.0)
BPM = 110
B = 60 / BPM
k = 0
t = a
while t < b:
    put(mus, bp(ruido(0.04), 1500, 3500) * np.exp(-x_(0.04) * 80), t, 0.35)
    put(mus, bp(ruido(0.04), 900, 2500) * np.exp(-x_(0.04) * 80), t + B * 0.33, 0.25)
    if k % 2 == 0:
        g = ks(hz([40, 47, 52][k // 2 % 3]), 1.2, 0.9, 0.997)
        put(mus, g, t, 0.5)
        put(mus, g, t + 0.33, 0.2)
    k += 1
    t += B
t = a + 0.3
for m, d in [(76, 0.9), (83, 0.4), (81, 0.3), (79, 0.3), (76, 1.0)]:
    put(mus, silbido(m, d), t, 0.6)
    t += d

# --- entreacto: bossa de ascensor con guitarra, aro y shaker
a, b = tramo("entreacto")
BPM = 128
B = 60 / BPM
k = 0
t = a
while t < b:
    put(mus, hp(ruido(0.06), 5000) * np.exp(-x_(0.06) * 40) * 0.25, t, 1.0)
    put(mus, hp(ruido(0.06), 5000) * np.exp(-x_(0.06) * 40) * 0.15, t + B / 2, 1.0)
    if k % 4 in (0, 3) or k % 8 == 6:
        put(mus, bp(ruido(0.03), 1800, 4000) * np.exp(-x_(0.03) * 90), t + (B / 2 if k % 2 else 0), 0.4)
    if k % 2 == 0:
        for m in ([57, 60, 64, 67] if (k // 4) % 2 == 0 else [55, 59, 62, 65]):
            put(mus, ks(hz(m), 0.6, 0.3, 0.993), t + (B * 0.5 if k % 4 == 2 else 0), 0.18)
    put(mus, lp(ks(hz(45 if (k // 4) % 2 == 0 else 43), B, 0.2, 0.995), 600), t, 0.6 if k % 2 == 0 else 0)
    k += 1
    t += B

# --- ciencia ficción: synthwave con arpegio, caja con reverb y bajo
a, b = tramo("futuro")
BPM = 120
B = 60 / BPM
arp = [57, 60, 64, 69, 64, 60]
k = 0
t = a
while t < b:
    put(mus, kick(0.7), t, 1.0)
    if k % 2:
        put(mus, reverb(caja(0.3, 200), 1.0, 0.5, 3), t, 0.4)
    for h in range(4):
        x = x_(B / 4)
        put(mus, lp(saw(hz(arp[(k * 4 + h) % 6] + 12), x), 3500) * np.exp(-x * 9) * 0.12, t + h * B / 4, 1.0)
        put(mus, lp(saw(hz(45 - 12 + (0 if (k // 4) % 2 == 0 else 5)), x), 600) * 0.25 * np.exp(-x * 4), t + h * B / 4, 1.0)
    if k % 4 == 0:
        put(mus, cuerda([69, 72, 76] if (k // 4) % 2 == 0 else [65, 69, 72], 4 * B), t, 1.4)
    k += 1
    t += B

# --- musical de Broadway: big band con metales y swing
a, b = tramo("musical")
BPM = 150
B = 60 / BPM
k = 0
t = a
CH = [[60, 64, 67, 70], [65, 69, 72, 75], [60, 64, 67, 70], [67, 71, 74, 77]]
while t < b:
    put(mus, kick(0.5), t, 1.0)
    put(mus, hat(0.05), t + B * 0.66, 0.6)
    if k % 2:
        put(mus, caja(0.12), t, 0.35)
    put(mus, lp(ks(hz(36 + [0, 4, 7, 9][k % 4] + (5 if (k // 4) % 4 == 1 else 0)), B, 0.3, 0.995), 800), t, 0.8)
    if k % 4 in (1, 3):
        put(mus, metal(CH[(k // 4) % 4], B * 0.45, 0.01, 4000), t + B * 0.66, 1.0)
    k += 1
    t += B
put(mus, metal([60, 64, 67, 72], 0.5, 0.01, 4500), a + 0.02, 1.4)

# --- fin y aplausos
a, b = tramo("fin")
put(mus, timbal(33, 1.8), a, 0.9)
put(mus, metal([48, 55, 60, 64, 67, 72], 1.6, 0.02, 3500), a + 0.02, 1.2)
put(mus, cuerda([60, 64, 67, 72], b - a), a + 0.2, 0.8)
a2, b2 = tramo("like")
put(mus, aplauso(b2 - a + 0.2), a + 1.0, 0.5)
put(mus, cuerda([60, 65, 69, 72], b2 - a2), a2, 0.7)

# ------------------------------------------------------------ 3. efectos
for e in eventos:
    at, ti = e["t"], e["tipo"]
    if ti == "golpe":
        put(sfx, timbal(31, 1.5), at, 0.6)
    elif ti == "abre":
        put(sfx, whoosh(0.8), at - 0.2, 0.7)
    elif ti == "acto":
        put(sfx, campana(72, 1.2), at - 0.05, 0.12)
    elif ti == "desaparece":
        put(sfx, reverb(whoosh(0.5), 1.5, 0.4, 7), at, 0.5)
    elif ti == "suplica":
        put(sfx, ks(hz(84), 0.4, 0.8, 0.99), at, 0.3)
    elif ti == "rival":
        put(sfx, campana(52, 2.0), at, 0.25)
    elif ti == "estrellas":
        x = x_(0.5)
        put(sfx, np.sin(2 * np.pi * np.cumsum(3500 - 2500 * x / 0.5) / SR) * np.exp(-x * 5) * 0.3, at, 0.6)
    elif ti == "tarjeta":
        x = x_(0.8)
        put(sfx, np.sin(2 * np.pi * np.cumsum(200 + 1600 * (x / 0.8) ** 2) / SR) * (x / 0.8) * 0.2, at - 0.8, 1.0)
        put(sfx, kick(1.0), at, 0.8)
    elif ti == "chip":
        x = x_(0.25)
        put(sfx, np.sin(2 * np.pi * np.cumsum(2400 - 1800 * x / 0.25) / SR) * np.exp(-x * 12) * 0.3, at, 0.8)
    elif ti == "idea":
        put(sfx, campana(93, 0.7), at, 0.15)
    elif ti == "pagar":
        put(sfx, campana(100, 0.25), at, 0.12)
        put(sfx, campana(105, 0.4), at + 0.09, 0.12)
    elif ti == "toque":
        put(sfx, campana(96, 0.6), at, 0.2)
    elif ti == "resena":
        for q in range(4):
            put(sfx, campana(88 + q * 4, 0.6), at + q * 0.06, 0.1)
    elif ti == "estrella":
        put(sfx, campana(84 + [0, 4, 7, 12, 16][e["k"]], 0.9), at, 0.18)
    elif ti == "brilla":
        put(sfx, reverb(hp(ruido(1.5), 5000) * np.exp(-x_(1.5) * 2) * 0.3, 1.0, 0.3, 4), at, 0.7)
    elif ti in ("marca", "telefono"):
        put(sfx, whoosh(0.3), at - 0.15, 0.4)
    elif ti in ("like", "sigue"):
        put(sfx, campana(91 if ti == "like" else 95, 0.7), at, 0.15)
for e in escenas[1:]:
    put(sfx, whoosh(0.5), e["ini"] - 0.35, 0.5)

# ------------------------------------------------------------ 5. mezcla con ducking suave
mus = reverb(mus, 0.9, 0.1, 5)
sfx = reverb(sfx, 0.6, 0.1, 6)
env = lfilter([0.002], [1, -0.998], np.abs(voz))
env /= max(env.max(), 1e-6)
duck = 1 - 0.4 * np.clip(env * 4, 0, 1)
mix = voz + mus * 0.55 * duck + sfx * 0.8
mix = np.tanh(mix * 1.15) / np.tanh(1.15)
mix *= 0.9 / np.abs(mix).max()
with wave.open(os.path.join(ROOT, "public", "mezcla_teatro.wav"), "w") as w:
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
    open(os.path.join(ROOT, "src", "timings_teatro.json"), "w", encoding="utf-8"),
    ensure_ascii=False,
    indent=1,
)


def ts(x):
    h, r = divmod(x, 3600)
    m, s = divmod(r, 60)
    return f"{int(h):02d}:{int(m):02d}:{int(s):02d},{int(round((s % 1) * 1000)):03d}"


with open(os.path.join(ROOT, "subtitulos_teatro.srt"), "w", encoding="utf-8") as f:
    for i, s in enumerate(lineas, 1):
        f.write(f"{i}\n{ts(s['ini'])} --> {ts(s['fin'] + 0.1)}\n{s['l']['voz']}\n\n")

print(f"TOTAL {TOTAL:.2f}s")
for e in escenas:
    print(f"  {e['id']:10s} {e['from'] / FPS:6.2f}s +{e['dur'] / FPS:5.2f}s")
for s in lineas:
    print("   ", s["l"]["id"], f"[{s['ini']:.2f}-{s['fin']:.2f}]", " ".join(f"{w}@{a:.2f}" for w, a, b in s["palabras"]))
