"""Audio de «APOLO Y DAFNE: DEL LAUREL AL MÁRMOL» (proyecto de clase, 16:9).
Voz Kokoro serena + música barroca suave sintetizada (clave, cuerdas y arpa) con ducking.
Escribe public/mezcla_dafne.wav, src/timings_dafne.json (30 fps) y subtitulos_dafne.srt.
Uso: python3 audio/make_audio_dafne.py <carpeta kokoro> <piper davefx.onnx>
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
SR, FPS = 48000, 30
G = json.load(open(os.path.join(HERE, "guion_dafne.json"), encoding="utf-8"))["lineas"]
KOKORO = Kokoro(os.path.join(sys.argv[1], "kokoro-v1.0.onnx"), os.path.join(sys.argv[1], "voices-v1.0.bin"))
REF = PiperVoice.load(sys.argv[2], include_alignments=True)
VOZ, VELOCIDAD = "em_alex", 0.92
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
voz = reverb(voz, 1.1, 0.1, 2)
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

# ------------------------------------------------------------ 2. música barroca suave: clave, cuerdas y arpa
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


def clave(m, d):  # clavecín: cuerda pulsada brillante y algo nasal
    s = ks(hz(m), d, 0.9, 0.9965)
    return hp(s, 180) * 0.5


def cuerdas(notas, d):
    x = x_(d)
    s = sum(saw(hz(m), x) + saw(hz(m) * 1.004, x) + saw(hz(m) * 0.996, x) for m in notas)
    vib = 1 + 0.03 * np.sin(2 * np.pi * 5 * x)
    return lp(s * vib, 1400) * np.minimum(1, x / 0.8) * np.minimum(1, (d - x) / 0.9) * 0.035


def campana(m, d=2.0):
    x = x_(d)
    f = hz(m)
    return (np.sin(2 * np.pi * f * x) + 0.25 * np.sin(2 * np.pi * 2.76 * f * x) * np.exp(-x * 3)) * np.exp(-x * 2.2)


# progresión en re menor, tipo pasacalle: Rem – Do – Sib – La
PROG = [(50, [62, 65, 69]), (48, [60, 64, 67]), (46, [58, 62, 65]), (45, [57, 61, 64]),
        (50, [62, 65, 69]), (43, [58, 62, 67]), (45, [57, 61, 64]), (50, [57, 62, 65])]
BPM = 66
B = 60 / BPM
COMPAS = 4 * B
t, k = 0.0, 0
while t < TOTAL - 1.0:
    raiz, ch = PROG[k % 8]
    put(mus, cuerdas([raiz] + ch, COMPAS + 0.4), t, 1.0)
    put(mus, lp(ks(hz(raiz - 12), COMPAS, 0.3, 0.998), 500), t, 0.5)
    arp = ch + [ch[0] + 12] + ch[::-1][1:] + [ch[0]]
    for h in range(8):
        if k >= 1:
            put(mus, clave(arp[h % len(arp)] + 12, B), t + h * B / 2, 0.22 if h % 2 == 0 else 0.15)
    t += COMPAS
    k += 1
fin = np.minimum(1, (TOTAL - np.arange(N) / SR) / 2.5).clip(0, 1)
ini = np.minimum(1, np.arange(N) / SR / 1.5)
mus *= fin * ini

# ------------------------------------------------------------ 3. efectos: campanillas discretas en los momentos clave
NOTA = {"dedos": 86, "corteza": 74, "alcanza": 81, "siglos": 77, "laura": 88, "cancionero": 84, "poemas": 81, "lauro": 91, "brisa": 93, "oro": 96,
        "simbolo": 89, "transforma": 86, "dafne": 84, "poesia": 89, "capitolio": 79, "corona": 91, "gloria": 96, "eterno": 86,
        "veintitres": 81, "metros": 77, "barberini": 84, "amargas": 74, "espana": 79, "garcilaso": 84, "verso": 88, "llorar": 81}
for e in eventos:
    m = NOTA.get(e["tipo"])
    if m:
        put(sfx, campana(m, 2.2), e["t"], 0.06)
for e in escenas[1:]:
    x = x_(1.4)
    nz = rng.standard_normal(len(x))
    put(sfx, lp(nz, 900) * np.sin(np.pi * x / x[-1]) ** 2 * 0.25, e["ini"] - 0.9, 1.0)

# ------------------------------------------------------------ 5. mezcla con ducking suave
mus = reverb(mus, 2.0, 0.25, 5)
sfx = reverb(sfx, 2.5, 0.35, 6)
env = lfilter([0.002], [1, -0.998], np.abs(voz))
env /= max(env.max(), 1e-6)
duck = 1 - 0.45 * np.clip(env * 4, 0, 1)
mix = voz + mus * 0.8 * duck + sfx * 0.8
mix = np.tanh(mix * 1.15) / np.tanh(1.15)
mix *= 0.9 / np.abs(mix).max()
with wave.open(os.path.join(ROOT, "public", "mezcla_dafne.wav"), "w") as w:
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
    open(os.path.join(ROOT, "src", "timings_dafne.json"), "w", encoding="utf-8"),
    ensure_ascii=False,
    indent=1,
)


def ts(x):
    h, r = divmod(x, 3600)
    m, s = divmod(r, 60)
    return f"{int(h):02d}:{int(m):02d}:{int(s):02d},{int(round((s % 1) * 1000)):03d}"


with open(os.path.join(ROOT, "subtitulos_dafne.srt"), "w", encoding="utf-8") as f:
    for i, s in enumerate(lineas, 1):
        f.write(f"{i}\n{ts(s['ini'])} --> {ts(s['fin'] + 0.1)}\n{s['l']['voz']}\n\n")

print(f"TOTAL {TOTAL:.2f}s")
for e in escenas:
    print(f"  {e['id']:10s} {e['from'] / FPS:6.2f}s +{e['dur'] / FPS:5.2f}s")
for s in lineas:
    print("   ", s["l"]["id"], f"[{s['ini']:.2f}-{s['fin']:.2f}]", " ".join(f"{w}@{a:.2f}" for w, a, b in s["palabras"]))
