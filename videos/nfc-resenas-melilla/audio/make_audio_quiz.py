"""Audio de «¿VERDADERO O FALSO?»: presentadora Kokoro + música de concurso + cuenta atrás con tictac + efectos.

Kokoro no da tiempos de palabra, así que se alinean con DTW (MFCC) contra una lectura de referencia de Piper,
que sí trae alineaciones de fonemas: así salen los subtítulos palabra a palabra.
Escribe public/mezcla_quiz.wav, src/timings_quiz.json (60 fps) y subtitulos_quiz.srt.
Uso: python3 audio/make_audio_quiz.py <carpeta kokoro (kokoro-v1.0.onnx + voices-v1.0.bin)> <piper davefx.onnx>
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
G = json.load(open(os.path.join(HERE, "guion_quiz.json"), encoding="utf-8"))["lineas"]
KOKORO = Kokoro(os.path.join(sys.argv[1], "kokoro-v1.0.onnx"), os.path.join(sys.argv[1], "voices-v1.0.bin"))
REF = PiperVoice.load(sys.argv[2], include_alignments=True)
VOZ, VELOCIDAD = "ef_dora", 1.04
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

# ------------------------------------------------------------ 2. música de concurso (funk alegre) que se corta en cada cuenta atrás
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


def kick():
    x = x_(0.3)
    return np.tanh(1.5 * np.sin(2 * np.pi * np.cumsum(50 + 140 * np.exp(-x * 35)) / SR) * np.exp(-x * 10))


def palmas():
    x = x_(0.2)
    e = np.exp(-x * 22) + 0.6 * np.exp(-np.maximum(x - 0.012, 0) * 30) * (x > 0.012)
    return bp(rng.standard_normal(len(x)), 900, 6000) * e * 0.5


def charles():
    x = x_(0.05)
    return hp(rng.standard_normal(len(x)), 8000) * np.exp(-x * 90) * 0.18


def bajo(m, d):
    x = x_(d)
    f = hz(m)
    s = np.sin(2 * np.pi * f * x) + 0.4 * np.sin(4 * np.pi * f * x) * np.exp(-x * 8)
    return lp(s, 1200) * np.minimum(1, x / 0.004) * np.minimum(1, (d - x) / 0.02) * 0.6


def metales(notas, d=0.22):  # golpe de metales sintético
    x = x_(d)
    s = sum(lp(np.sign(np.sin(2 * np.pi * hz(m) * x)) * 0.5 + np.sin(2 * np.pi * hz(m) * x), 3000) for m in notas)
    return s * np.exp(-x * 6) * np.minimum(1, x / 0.01) * 0.3


def organo(notas, d):
    x = x_(d)
    s = sum(np.sin(2 * np.pi * hz(m) * x) + 0.4 * np.sin(4 * np.pi * hz(m) * x) for m in notas)
    return s * (1 + 0.1 * np.sin(2 * np.pi * 6 * x)) * np.minimum(1, x / 0.02) * np.minimum(1, (d - x) / 0.05) * 0.08


BPM = 112
B = 60 / BPM
PROG = [(38, [62, 65, 69, 72]), (43, [62, 65, 67, 71]), (36, [60, 64, 67, 71]), (41, [60, 65, 69, 72])]  # Rem7 Sol7 Domaj7 Famaj7
cuentas = [e["t"] for e in eventos if e["tipo"] == "cuenta"]
revelas = [e["t"] for e in eventos if e["tipo"] == "revela"]
silencios = [(c - 0.05, r) for c, r in zip(cuentas, revelas)]
b, i = 0.0, 0
while b < TOTAL - 0.4:
    raiz, ch = PROG[(i // 4) % 4]
    callado = any(a0 <= b < a1 for a0, a1 in silencios)
    if not callado:
        put(mus, kick(), b, 0.6)
        put(mus, kick(), b + B * 0.75, 0.25) if i % 2 else None
        if i % 2 == 1:
            put(mus, palmas(), b, 0.5)
        for h in range(4):
            put(mus, charles(), b + h * B / 4, 0.9 if h % 2 else 0.5)
        for h, off in enumerate([0, 0.75, 1.5]):
            if off < 1:
                put(mus, bajo(raiz - 12 + (12 if h == 1 else 0), B * 0.3), b + off * B, 0.5)
        if i % 4 == 0:
            put(mus, organo(ch, B * 3.8), b, 1.0)
        if i % 8 == 3:
            put(mus, metales([ch[1] + 12, ch[3] + 12]), b + B / 2, 0.6)
    b += B
    i += 1

# ------------------------------------------------------------ 3. cuenta atrás: tictac + tensión
def tic(f=2400):
    x = x_(0.04)
    return bp(rng.standard_normal(len(x)), f * 0.7, f * 1.3) * np.exp(-x * 120) * 0.9


for c, r in zip(cuentas, revelas):
    dur = r - c
    n = int(dur / 0.5)
    for k in range(n):
        put(sfx, tic(2400 if k % 2 == 0 else 1900), c + k * 0.5, 0.5)
    x = x_(dur)
    pad = sum(np.sin(2 * np.pi * hz(m) * x * (1 + 0.012 * x)) for m in (50, 57, 62)) * (x / x[-1]) ** 1.5 * 0.05
    put(sfx, lp(pad, 2000), c, 1.0)


# ------------------------------------------------------------ 4. efectos
def campana(m, d=1.0, g=1.0):
    x = x_(d)
    f = hz(m)
    return (np.sin(2 * np.pi * f * x) + 0.3 * np.sin(2 * np.pi * 2.76 * f * x) * np.exp(-x * 4)) * np.exp(-x * 3.5) * g


def whoosh(d=0.35):
    x = x_(d)
    nz = rng.standard_normal(len(x))
    out = np.zeros_like(nz)
    seg = len(x) // 8
    for q in range(8):
        out[q * seg:(q + 1) * seg] = lp(nz[q * seg:(q + 1) * seg], 500 + 5000 * np.sin(np.pi * (q + 0.5) / 8))
    return out * np.sin(np.pi * x / x[-1]) ** 2 * 0.6


def golpe():
    x = x_(0.7)
    return np.tanh(np.sin(2 * np.pi * np.cumsum(45 + 80 * np.exp(-x * 14)) / SR) * np.exp(-x * 6) * 1.6)


def pop():
    x = x_(0.12)
    return np.sin(2 * np.pi * np.cumsum(np.linspace(300, 800, len(x))) / SR) * np.exp(-x * 30)


def tadaa(acierto=True):  # sintonía de respuesta
    out = np.zeros(int(1.2 * SR))
    notas = [72, 76, 79, 84] if acierto else [72, 76, 79, 84]
    for q, m in enumerate(notas):
        c = metales([m, m + 4], 0.5 if q < 3 else 0.9)
        i0 = int(q * 0.09 * SR)
        out[i0:i0 + len(c)] += c[: len(out) - i0]
    return out


for e in eventos:
    at, ti = e["t"], e["tipo"]
    if ti == "titulo":
        put(sfx, golpe(), at, 0.5)
        put(sfx, metales([72, 76, 79]), at, 0.6)
    elif ti == "aciertas":
        put(sfx, pop(), at, 0.25)
    elif ti == "pregunta":
        put(sfx, whoosh(), at - 0.2, 0.5)
        put(sfx, campana(84, 0.8), at, 0.12)
    elif ti == "revela":
        put(sfx, golpe(), at, 0.55)
        put(sfx, tadaa(), at + 0.02, 0.7)
    elif ti in ("energia", "moviles", "respuesta"):
        put(sfx, campana(91, 0.9), at, 0.1)
        put(sfx, campana(96, 0.9), at + 0.06, 0.07)
    elif ti == "marcador":
        for q in range(3):
            put(sfx, pop(), at + 0.2 + q * 0.18, 0.25)
    elif ti in ("marca", "telefono"):
        put(sfx, whoosh(0.3), at - 0.15, 0.4)
        put(sfx, pop(), at, 0.2)
    elif ti == "like":
        put(sfx, pop(), at, 0.35)
        put(sfx, campana(88, 0.8), at + 0.03, 0.12)
    elif ti == "sigue":
        put(sfx, pop(), at, 0.35)
        put(sfx, campana(93, 0.9), at + 0.03, 0.12)
for e in escenas[1:]:
    put(sfx, whoosh(0.45), e["ini"] - 0.3, 0.45)

# ------------------------------------------------------------ 5. mezcla con ducking suave
mus = reverb(mus, 0.8, 0.08, 5)
sfx = reverb(sfx, 1.0, 0.18, 6)
env = lfilter([0.002], [1, -0.998], np.abs(voz))
env /= max(env.max(), 1e-6)
duck = 1 - 0.45 * np.clip(env * 4, 0, 1)
mix = voz + mus * 0.6 * duck + sfx * 0.8
mix = np.tanh(mix * 1.15) / np.tanh(1.15)
mix *= 0.9 / np.abs(mix).max()
with wave.open(os.path.join(ROOT, "public", "mezcla_quiz.wav"), "w") as w:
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
    open(os.path.join(ROOT, "src", "timings_quiz.json"), "w", encoding="utf-8"),
    ensure_ascii=False,
    indent=1,
)


def ts(x):
    h, r = divmod(x, 3600)
    m, s = divmod(r, 60)
    return f"{int(h):02d}:{int(m):02d}:{int(s):02d},{int(round((s % 1) * 1000)):03d}"


with open(os.path.join(ROOT, "subtitulos_quiz.srt"), "w", encoding="utf-8") as f:
    for i, s in enumerate(lineas, 1):
        f.write(f"{i}\n{ts(s['ini'])} --> {ts(s['fin'] + 0.1)}\n{s['l']['voz']}\n\n")

print(f"TOTAL {TOTAL:.2f}s")
for e in escenas:
    print(f"  {e['id']:10s} {e['from'] / FPS:6.2f}s +{e['dur'] / FPS:5.2f}s")
for s in lineas:
    print("   ", s["l"]["id"], f"[{s['ini']:.2f}-{s['fin']:.2f}]", " ".join(f"{w}@{a:.2f}" for w, a, b in s["palabras"]))
