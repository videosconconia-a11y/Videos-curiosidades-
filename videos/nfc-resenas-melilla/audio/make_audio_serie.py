"""Audio genérico de la «serie de 7»: voz Kokoro + tiempos de palabra (DTW contra Piper) + música sintetizada
en uno de siete estilos + efectos por eventos + ducking.
Lee audio/serie/<nombre>.json y escribe public/mezcla_<nombre>.wav, src/serie/timings_<nombre>.json y subtitulos_<nombre>.srt.
Uso: python3 audio/make_audio_serie.py <nombre> <carpeta kokoro> <piper davefx.onnx>
Los eventos se anclan a una palabra con "en": "palabra" (o "palabra#2" para la segunda aparición) o a un tiempo con "t".
"""
import json, os, re, sys, unicodedata, wave, warnings
import numpy as np
from scipy.signal import butter, fftconvolve, lfilter, resample_poly, sosfilt

warnings.filterwarnings("ignore")
import librosa  # noqa: E402
from kokoro_onnx import Kokoro  # noqa: E402
from piper import PiperVoice  # noqa: E402
from piper.config import SynthesisConfig  # noqa: E402

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
NOMBRE = sys.argv[1]
CFG = json.load(open(os.path.join(HERE, "serie", f"{NOMBRE}.json"), encoding="utf-8"))
G = CFG["lineas"]
SR, FPS = 48000, 30
KOKORO = Kokoro(os.path.join(sys.argv[2], "kokoro-v1.0.onnx"), os.path.join(sys.argv[2], "voices-v1.0.bin"))
REF = PiperVoice.load(sys.argv[3], include_alignments=True)
VOZ, VELOCIDAD = CFG["voz"], CFG["velocidad"]
rng = np.random.default_rng(sum(map(ord, NOMBRE)))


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




def norm(w):
    w = unicodedata.normalize("NFD", w.lower())
    return re.sub(r"[^a-z0-9ñ]", "", "".join(c for c in w if unicodedata.category(c) != "Mn"))


# ------------------------------------------------------------ 1. voz
lineas, t = [], 0.0
for l in G:
    x, tw = tts(l)
    t += l.get("pausa", 0.15)
    lineas.append({"l": l, "x": x, "ini": t, "fin": t + len(x) / SR, "palabras": [(w, t + a, t + b) for w, a, b in tw]})
    t += len(x) / SR + l.get("extra", 0.3)
TOTAL = t
N = int(TOTAL * SR)
voz = np.zeros(N)
for s in lineas:
    i0 = int(s["ini"] * SR)
    voz[i0:i0 + len(s["x"])] += s["x"][: N - i0]
voz = hp(voz, 75)
voz = voz + 0.15 * bp(voz, 150, 400)
env_c = lfilter([0.01], [1, -0.99], np.abs(voz))
voz = voz / np.maximum(1, (env_c / (env_c.max() * 0.35)) ** 0.4)
voz = reverb(voz, 0.5, 0.06, 2)
voz *= 0.88 / np.abs(voz).max()

LEAD = 0.12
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
    ws = [norm(w) for w, a, b in s["palabras"]]
    for e in s["l"].get("eventos", []):
        if "en" in e:
            objetivo, _, n = e["en"].partition("#")
            objetivo = norm(objetivo)
            idx = [i for i, w in enumerate(ws) if w == objetivo]
            if not idx:
                raise SystemExit(f"{s['l']['id']}: no encuentro «{e['en']}» en {ws}")
            at = s["palabras"][idx[int(n or 1) - 1]][1]
        elif e.get("desde_fin"):
            at = s["fin"] - e["t"]
        else:
            at = s["ini"] + e.get("t", 0)
        for k in range(e.get("n", 1)):
            eventos.append({"escena": s["l"]["escena"], "linea": s["l"]["id"], "tipo": e["tipo"], "sfx": e.get("sfx", ""), "t": at + k * e.get("paso", 0), "k": k})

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


def sq(f, x, duty=0.5):
    return np.where((f * x) % 1 < duty, 1.0, -1.0)


def env(x, a=0.005, dec=6.0):
    return np.minimum(1, x / a) * np.exp(-x * dec)


_KS = {}


def ks(f, d, brillo=0.5, decae=0.996):
    clave = (round(f, 2), round(d, 3), brillo, decae)
    if clave not in _KS:
        _KS[clave] = _ks(f, d, brillo, decae)
    return _KS[clave]


def _ks(f, d, brillo=0.5, decae=0.996):
    n = int(d * SR)
    p = max(2, int(SR / f))
    buf = rng.uniform(-1, 1, p)
    buf = lp(buf, 1500 + 8000 * brillo, 1) if p > 16 else buf
    out = np.zeros(n)
    for i in range(n):
        out[i] = buf[i % p]
        buf[i % p] = decae * 0.5 * (buf[i % p] + buf[(i + 1) % p])
    return out


def kick(f0=50, golpe=160, dec=11):
    x = x_(0.3)
    return np.tanh(2.0 * np.sin(2 * np.pi * np.cumsum(f0 + golpe * np.exp(-x * 40)) / SR) * np.exp(-x * dec))


def snare(g=0.6):
    x = x_(0.2)
    return (bp(rng.standard_normal(len(x)), 1200, 7000) * 0.8 + np.sin(2 * np.pi * 185 * x) * 0.5) * np.exp(-x * 22) * g


def clap():
    x = x_(0.22)
    e = sum(np.exp(-np.maximum(x - d, 0) * 40) * (x >= d) for d in (0, 0.01, 0.022)) / 2
    return bp(rng.standard_normal(len(x)), 1000, 7000) * e * 0.6


def hat(abierto=False, g=0.2):
    x = x_(0.18 if abierto else 0.04)
    return hp(rng.standard_normal(len(x)), 7500) * np.exp(-x * (18 if abierto else 110)) * g


def rhodes(notas, d):
    x = x_(d)
    s = sum(np.sin(2 * np.pi * hz(m) * x + 0.6 * np.sin(2 * np.pi * hz(m) * 2 * x) * np.exp(-x * 3)) for m in notas)
    return s * env(x, 0.01, 1.6) * 0.07


def pad(notas, d):
    x = x_(d)
    s = sum(saw(hz(m), x) + saw(hz(m) * 1.005, x) for m in notas)
    return lp(s, 1400) * np.minimum(1, x / 0.3) * np.minimum(1, (d - x) / 0.3).clip(0) * 0.03


M = CFG["musica"]
ESTILO, BPM = M["estilo"], M["bpm"]
B = 60 / BPM
PROGS = {
    "lofi": [(50, [62, 65, 69, 72]), (43, [62, 65, 67, 71]), (48, [60, 64, 67, 71]), (45, [60, 64, 67, 69])],  # Rem9 Sol13 Do7M Lam7
    "funk": [(40, [64, 67, 71, 74]), (40, [64, 67, 71, 74]), (45, [64, 69, 72, 76]), (47, [66, 71, 74, 78])],
    "chip": [(48, [72, 76, 79]), (45, [69, 72, 76]), (41, [69, 72, 77]), (43, [67, 71, 74])],
    "swing": [(41, [64, 69, 72, 76]), (38, [62, 65, 69, 72]), (43, [65, 69, 71, 74]), (36, [64, 67, 71, 74])],
    "techno": [(45, [69, 72, 76]), (45, [69, 72, 76]), (41, [69, 72, 77]), (43, [67, 71, 74])],
    "pop": [(48, [64, 67, 72]), (43, [62, 67, 71]), (45, [64, 69, 72]), (41, [65, 69, 72])],
    "trap": [(44, [68, 71, 75]), (40, [64, 68, 71]), (47, [66, 71, 75]), (42, [66, 69, 73])],
    "rumba": [(45, [57, 60, 64, 69]), (43, [55, 59, 62, 67]), (41, [53, 57, 60, 65]), (40, [52, 56, 59, 64])],  # cadencia andaluza
    "house": [(41, [65, 68, 72]), (37, [65, 68, 73]), (39, [67, 70, 75]), (36, [67, 72, 75])],
    "dembow": [(45, [69, 72, 76]), (41, [65, 69, 72]), (43, [67, 71, 74]), (40, [64, 67, 71])],
}
PROG = PROGS[ESTILO]
b, i = 0.0, 0
side = np.ones(N)


def duck_kick(at, fuerza=0.6):
    i0 = int(at * SR)
    if i0 >= N:
        return
    n = min(int(B * SR), N - i0)
    side[i0:i0 + n] = np.minimum(side[i0:i0 + n], 1 - fuerza * np.exp(-np.arange(n) / SR * 9))


while b < TOTAL - 0.2:
    raiz, ch = PROG[(i // 4) % 4]
    cmp = i % 4  # pulso dentro del compás
    if ESTILO == "lofi":
        sw = B / 2 * 0.62
        if cmp in (0, 2):
            put(mus, kick(48, 90, 14), b, 0.55)
        if cmp in (1, 3):
            put(mus, snare(0.35), b, 1)
        put(mus, hat(g=0.12), b, 1)
        put(mus, hat(g=0.08), b + sw, 1)
        if cmp == 0:
            put(mus, rhodes(ch, B * 4), b, 1)
            put(mus, lp(np.sin(2 * np.pi * hz(raiz - 12) * x_(B * 2)), 300) * env(x_(B * 2), 0.01, 1.2) * 0.35, b, 1)
    elif ESTILO == "funk":
        if cmp in (0,) or (cmp == 2 and i % 8 == 6):
            put(mus, kick(), b, 0.7)
        if cmp == 2 and i % 8 != 6:
            put(mus, kick(), b + B / 2, 0.5)
        if cmp in (1, 3):
            put(mus, snare(0.6), b, 1)
        for h in range(4):
            put(mus, hat(h == 2, 0.15), b + h * B / 4, 1)
        for h, o in ((0, 0), (0.75, 12), (1.5, 7)):
            if h < 1 or cmp % 2:
                xb = x_(B / 4)
                put(mus, lp(saw(hz(raiz - 12 + o), xb), 700) * env(xb, 0.002, 14) * 0.5, b + (h % 1) * B, 1)
        if cmp in (1, 3):
            put(mus, hp(sum(saw(hz(m), x_(0.09)) for m in ch), 600) * env(x_(0.09), 0.002, 30) * 0.05, b + B / 2, 1)
    elif ESTILO == "chip":
        if cmp in (0, 2):
            put(mus, sq(hz(raiz - 12), x_(0.08)) * np.exp(-x_(0.08) * 30) * 0.25, b, 1)
            put(mus, kick(60, 200, 20), b, 0.4)
        if cmp in (1, 3):
            put(mus, hp(rng.standard_normal(int(0.08 * SR)), 2000) * np.exp(-x_(0.08) * 35) * 0.3, b, 1)
        for h in range(4):
            m = ch[(cmp * 4 + h) % len(ch)] + (12 if (i // 2) % 2 else 0)
            xb = x_(B / 4 * 0.9)
            put(mus, sq(hz(m), xb, 0.25) * env(xb, 0.002, 6) * 0.05, b + h * B / 4, 1)
        xb = x_(B * 0.9)
        put(mus, sq(hz(raiz), xb, 0.5) * 0.06 * np.minimum(1, (B * 0.9 - xb) / 0.01), b, 1)
    elif ESTILO == "swing":
        sw = B * 2 / 3
        put(mus, hat(g=0.1), b, 1)
        put(mus, hat(g=0.06), b + sw, 1)
        if cmp in (1, 3):
            put(mus, hp(rng.standard_normal(int(0.15 * SR)), 2500) * np.exp(-x_(0.15) * 18) * 0.12, b, 1)
        paso = [0, 4, 7, 9][cmp]
        put(mus, lp(ks(hz(raiz - 12 + paso), B, 0.2, 0.995), 800) * 0.5, b, 1)
        if cmp in (0, 2) and i % 2 == 0:
            for m in ch:
                put(mus, ks(hz(m), B * 1.5, 0.6, 0.997) * 0.07, b + (sw if cmp == 2 else 0), 1)
    elif ESTILO == "techno":
        put(mus, kick(48, 170, 10), b, 0.75)
        duck_kick(b, 0.7)
        put(mus, hat(True, 0.12), b + B / 2, 1)
        if cmp in (1, 3):
            put(mus, clap(), b, 0.45)
        for h in (0.25, 0.75):
            m = ch[(i * 7 + int(h * 4)) % len(ch)] + 12
            xb = x_(B / 4)
            put(mus, lp(saw(hz(m), xb) + sq(hz(m) * 0.5, xb), 2500) * env(xb, 0.002, 18) * 0.06, b + h * B, 1)
        xb = x_(B / 2)
        put(mus, lp(saw(hz(raiz - 12), xb), 400) * env(xb, 0.002, 8) * 0.4, b + B / 2, 1)
    elif ESTILO == "pop":
        if cmp in (0, 2):
            put(mus, kick(52, 120, 13), b, 0.55)
        if cmp in (1, 3):
            put(mus, clap(), b, 0.5)
        for h in range(2):
            put(mus, hat(g=0.08), b + h * B / 2, 1)
        for h, m in enumerate([ch[0], ch[1], ch[2], ch[1]]):
            put(mus, ks(hz(m + 12), B / 2 * 1.6, 0.7, 0.994) * 0.12, b + h * B / 4 if h < 2 else b + B / 2 + (h - 2) * B / 4, 1)
        if cmp == 0:
            put(mus, pad(ch, B * 4), b, 1)
            put(mus, lp(np.sin(2 * np.pi * hz(raiz - 12) * x_(B * 3.8)), 300) * env(x_(B * 3.8), 0.02, 0.8) * 0.3, b, 1)
    elif ESTILO == "trap":
        if cmp == 0 or (cmp == 2 and i % 8 == 2):
            x8 = x_(B * 1.8)
            put(mus, np.tanh(np.sin(2 * np.pi * np.cumsum(hz(raiz - 12) + 60 * np.exp(-x8 * 30)) / SR) * 1.6) * np.exp(-x8 * 1.2) * 0.45, b, 1)
        if cmp == 2:
            put(mus, snare(0.7), b, 1)
            put(mus, clap(), b, 0.4)
        rollo = (i % 8 == 7)
        for h in range(8 if rollo else 4):
            put(mus, hat(g=0.12), b + h * B / (8 if rollo else 4), 1)
        if cmp == 0:
            put(mus, pad([m + 12 for m in ch], B * 4) * 1.4, b, 1)
            for h, m in enumerate(ch):
                put(mus, np.sin(2 * np.pi * hz(m + 24) * x_(0.4)) * env(x_(0.4), 0.003, 7) * 0.05, b + h * B / 2 + B, 1)
    elif ESTILO == "rumba":
        # cajón (grave en 1 y 3, golpe agudo en 2 y 4), palmas a contratiempo y rasgueo de guitarra
        if cmp in (0, 2):
            put(mus, kick(70, 140, 18), b, 0.5)
        if cmp in (1, 3):
            put(mus, hp(snare(0.5), 900), b, 0.8)
        for h in (0.5, 0.75):
            put(mus, clap(), b + h * B, 0.22 if h == 0.5 else 0.12)
        for h, (dirn, g) in enumerate(((1, 0.10), (-1, 0.06), (1, 0.08), (1, 0.05))):
            notas = ch if dirn > 0 else ch[::-1]
            for j, m in enumerate(notas):
                put(mus, ks(hz(m), B * 0.9, 0.55, 0.993) * g, b + h * B / 4 + j * 0.012, 1)
        if cmp == 0:
            put(mus, lp(ks(hz(raiz - 12), B * 2, 0.2, 0.996), 500) * 0.6, b, 1)
    elif ESTILO == "house":
        put(mus, kick(50, 150, 12), b, 0.7)
        duck_kick(b, 0.55)
        put(mus, hat(True, 0.13), b + B / 2, 1)
        put(mus, hat(g=0.06), b + B / 4, 1)
        put(mus, hat(g=0.06), b + 3 * B / 4, 1)
        if cmp in (1, 3):
            put(mus, clap(), b, 0.45)
        if cmp in (0, 2):
            xb = x_(B / 3)
            put(mus, sum(ks(hz(m + 12), B / 3, 0.8, 0.99) for m in ch) * 0.06 + lp(sum(sq(hz(m), xb) for m in ch), 1800) * env(xb, 0.002, 12) * 0.02, b + B / 2, 1)
        xb = x_(B / 2)
        put(mus, lp(saw(hz(raiz - 12), xb), 300) * env(xb, 0.005, 6) * 0.45, b + B / 2, 1)
        if cmp == 0:
            put(mus, pad(ch, B * 4) * 0.7, b, 1)
    elif ESTILO == "dembow":
        put(mus, kick(50, 130, 9), b, 0.65)
        duck_kick(b, 0.4)
        for h in (0.75, 1.5) if cmp % 2 == 0 else ():
            put(mus, snare(0.55), b + h * B, 0.9)
        for h in range(2):
            put(mus, hat(g=0.09), b + h * B / 2, 1)
        if cmp == 0:
            x8 = x_(B * 3.6)
            put(mus, np.sin(2 * np.pi * hz(raiz - 12) * x8) * np.exp(-x8 * 0.7) * 0.45, b, 1)
            put(mus, pad([m + 12 for m in ch], B * 4), b, 1)
        if cmp in (1, 3):
            for j, m in enumerate(ch):
                put(mus, np.sin(2 * np.pi * hz(m + 12) * x_(0.25)) * env(x_(0.25), 0.003, 10) * 0.05, b + B / 2 + j * 0.04, 1)
    b += B
    i += 1
mus *= side
fin = np.minimum(1, (TOTAL - np.arange(N) / SR) / 1.2).clip(0, 1)
mus *= fin * np.minimum(1, np.arange(N) / SR / 0.05)


# ------------------------------------------------------------ 3. efectos
def impacto():
    x = x_(0.9)
    sub = np.sin(2 * np.pi * np.cumsum(30 + 90 * np.exp(-x * 10)) / SR) * np.exp(-x * 4)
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


def error():
    x = x_(0.35)
    return lp(saw(110, x) + saw(116, x), 1500) * np.exp(-x * 6) * 0.4


def sello():
    x = x_(0.35)
    return np.tanh((lp(rng.standard_normal(len(x)), 800) * np.exp(-x * 25) + np.sin(2 * np.pi * 70 * x) * np.exp(-x * 12)) * 2.5) * 0.8


def moneda():
    x1, x2 = x_(0.07), x_(0.35)
    return np.concatenate([sq(988, x1, 0.5) * 0.25, sq(1319, x2, 0.5) * np.exp(-x2 * 8) * 0.25])


def laser():
    x = x_(0.25)
    return sq(1, np.cumsum(np.linspace(1400, 200, len(x))) / SR, 0.5) * np.exp(-x * 9) * 0.2


def click():
    x = x_(0.03)
    return hp(rng.standard_normal(len(x)), 3000) * np.exp(-x * 200) * 0.6


def ding():
    return campana(96, 1.0) * 0.6 + np.pad(campana(103, 0.8), (0, int(0.2 * SR) + 1))[: int(1.0 * SR)] * 0.3


def burbuja():
    x = x_(0.12)
    return np.sin(2 * np.pi * np.cumsum(np.linspace(500, 1500, len(x))) / SR) * np.exp(-x * 25) * 0.6


def nota_sfx(k):
    return campana(84 + [0, 4, 7, 12, 16, 19][k % 6], 0.5)


SFX = {"impacto": lambda e: put(sfx, impacto(), e["t"], 0.6),
       "subida": lambda e: (put(sfx, subida(0.5), e["t"] - 0.5, 0.5), put(sfx, impacto(), e["t"], 0.45)),
       "whoosh": lambda e: put(sfx, whoosh(), e["t"] - 0.12, 0.5),
       "pop": lambda e: put(sfx, pop(), e["t"], 0.35),
       "error": lambda e: put(sfx, error(), e["t"], 0.45),
       "campana": lambda e: put(sfx, campana(91, 0.8), e["t"], 0.15),
       "sello": lambda e: put(sfx, sello(), e["t"], 0.7),
       "moneda": lambda e: put(sfx, moneda(), e["t"], 0.6),
       "laser": lambda e: put(sfx, laser(), e["t"], 0.6),
       "click": lambda e: put(sfx, click(), e["t"], 0.5),
       "ding": lambda e: put(sfx, ding(), e["t"], 0.25),
       "burbuja": lambda e: put(sfx, burbuja(), e["t"], 0.35),
       "nota": lambda e: put(sfx, nota_sfx(e["k"]), e["t"], 0.14),
       "toque": lambda e: (put(sfx, pop(600, 1400), e["t"], 0.4), put(sfx, campana(96, 0.9), e["t"] + 0.04, 0.15)),
       "like": lambda e: (put(sfx, pop(500, 1200), e["t"], 0.4), put(sfx, campana(91, 0.7), e["t"] + 0.03, 0.13)),
       "sigue": lambda e: (put(sfx, pop(500, 1200), e["t"], 0.4), put(sfx, campana(95, 0.7), e["t"] + 0.03, 0.13))}
for e in eventos:
    if e["sfx"] in SFX:
        SFX[e["sfx"]](e)
TRANS = {"lofi": "whoosh", "funk": "whoosh", "chip": "laser", "swing": "whoosh", "techno": "whoosh", "pop": "burbuja", "trap": "whoosh", "rumba": "whoosh", "house": "whoosh", "dembow": "whoosh"}[ESTILO]
for e in escenas[1:]:
    if TRANS == "laser":
        put(sfx, laser(), e["ini"] - 0.05, 0.35)
    elif TRANS == "burbuja":
        put(sfx, burbuja(), e["ini"] - 0.05, 0.3)
    else:
        put(sfx, whoosh(0.22), e["ini"] - 0.18, 0.45)
if ESTILO == "lofi":
    crep = np.zeros(N)
    pos = rng.integers(0, N, int(TOTAL * 18))
    crep[pos] = rng.standard_normal(len(pos)) * 0.5
    mus += hp(crep, 2000) * 0.25

# ------------------------------------------------------------ 4. mezcla con ducking
mus = reverb(mus, 0.8, 0.08, 5)
sfx = reverb(sfx, 0.6, 0.1, 6)
envv = lfilter([0.002], [1, -0.998], np.abs(voz))
envv /= max(envv.max(), 1e-6)
duck = 1 - 0.5 * np.clip(envv * 4, 0, 1)
mix = voz + mus * M.get("volumen", 0.5) * duck + sfx * 0.8
mix = np.tanh(mix * 1.15) / np.tanh(1.15)
mix *= 0.9 / np.abs(mix).max()
with wave.open(os.path.join(ROOT, "public", f"mezcla_{NOMBRE}.wav"), "w") as w:
    w.setnchannels(1)
    w.setsampwidth(2)
    w.setframerate(SR)
    w.writeframes((mix * 32767).astype(np.int16).tobytes())

F = lambda s: round(s * FPS)  # noqa: E731
os.makedirs(os.path.join(ROOT, "src", "serie"), exist_ok=True)
json.dump(
    {
        "fps": FPS,
        "total": F(TOTAL),
        "escenas": [{"id": e["id"], "from": e["from"], "dur": e["dur"]} for e in escenas],
        "eventos": [{"escena": e["escena"], "linea": e["linea"], "tipo": e["tipo"], "k": e["k"], "f": F(e["t"])} for e in eventos],
        "lineas": [{"id": s["l"]["id"], "escena": s["l"]["escena"], "from": F(s["ini"]), "to": F(s["fin"])} for s in lineas],
        "palabras": [{"w": w, "from": F(a), "to": F(b), "linea": s["l"]["id"]} for s in lineas for w, a, b in s["palabras"]],
    },
    open(os.path.join(ROOT, "src", "serie", f"timings_{NOMBRE}.json"), "w", encoding="utf-8"),
    ensure_ascii=False,
    indent=1,
)


def ts(x):
    h, r = divmod(x, 3600)
    m, s = divmod(r, 60)
    return f"{int(h):02d}:{int(m):02d}:{int(s):02d},{int(round((s % 1) * 1000)):03d}"


with open(os.path.join(ROOT, f"subtitulos_{NOMBRE}.srt"), "w", encoding="utf-8") as f:
    for i, s in enumerate(lineas, 1):
        f.write(f"{i}\n{ts(s['ini'])} --> {ts(s['fin'] + 0.1)}\n{s['l']['voz']}\n\n")

print(f"{NOMBRE}: TOTAL {TOTAL:.2f}s")
for e in escenas:
    print(f"  {e['id']:10s} {e['from'] / FPS:6.2f}s +{e['dur'] / FPS:5.2f}s")
