"""Audio de «3 COSAS QUE NO SABÍAS DE MELILLA»: voz de la mascota a ritmo normal + pop mediterráneo + efectos.

Saca de las alineaciones de fonemas de Piper el tiempo de cada palabra (subtítulos karaoke) y la forma de la
boca en cada fotograma (sincronía labial del personaje).
Escribe public/mezcla_melilla.wav, src/timings_melilla.json (60 fps) y subtitulos_melilla.srt.
Uso: python3 audio/make_audio_melilla.py <voz sharvard.onnx>
"""
import json, os, re, sys, wave, warnings
import numpy as np
from scipy.signal import butter, fftconvolve, lfilter, resample_poly, sosfilt

warnings.filterwarnings("ignore")
from piper import PiperVoice  # noqa: E402
from piper.config import SynthesisConfig  # noqa: E402

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
SR, FPS = 48000, 60
G = json.load(open(os.path.join(HERE, "guion_melilla.json"), encoding="utf-8"))["lineas"]
VOZ = PiperVoice.load(sys.argv[1], include_alignments=True)
rng = np.random.default_rng(11)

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


# fonema -> forma de boca: A abierta, E media, I estirada, O redonda, U pequeña, M cerrada
VISEMA = {"a": "A", "e": "E", "ɛ": "E", "i": "I", "j": "I", "o": "O", "ɔ": "O", "u": "U", "w": "U", "m": "M", "b": "M", "p": "M", "β": "M", "f": "I", "v": "I"}


def tts(linea):
    """(audio 48 kHz, palabras [(w, ini, fin)], fonemas [(visema, ini, fin)]) sin silencios en los extremos."""
    cfg = SynthesisConfig(speaker_id=1, length_scale=0.88, noise_scale=0.667, noise_w_scale=0.8)
    palabras_txt = linea["voz"].split()
    audio, tiempos, fon, pos, k = [], [], [], 0, 0
    for ch in VOZ.synthesize(linea["voz"], cfg, include_alignments=True):
        sr = ch.sample_rate
        a = ch.audio_int16_array.astype(np.float64) / 32768
        grupos, actual, t = [], None, pos
        for al in ch.phoneme_alignments or []:
            n = int(al.num_samples)
            es_letra = al.phoneme not in (" ", "^", "$", "_") and not re.match(r"[.,:;!?¡¿]", al.phoneme)
            if al.phoneme == " ":
                if actual:
                    grupos.append(actual)
                actual = None
            elif es_letra:
                actual = [t, t + n] if actual is None else [actual[0], t + n]
                if al.phoneme not in ("ˈ", "ˌ"):
                    fon.append((VISEMA.get(al.phoneme, "c"), t / sr, (t + n) / sr))
            t += n
        if actual:
            grupos.append(actual)
        for g in grupos:
            if k < len(palabras_txt):
                tiempos.append([palabras_txt[k], g[0] / sr, g[1] / sr])
                k += 1
        audio.append(a)
        pos += len(a)
    x = np.concatenate(audio)
    while k < len(palabras_txt):
        u = tiempos[-1][2] if tiempos else 0
        tiempos.append([palabras_txt[k], u, u + 0.2])
        k += 1
    x = resample_poly(x, SR, sr)
    idx = np.where(np.abs(x) > 0.012)[0]
    i0, i1 = max(idx[0] - 300, 0), idx[-1] + 1500
    off = i0 / SR
    tiempos = [[w, max(0, a - off), max(0, b - off)] for w, a, b in tiempos]
    fon = [(v, a - off, b - off) for v, a, b in fon]
    return x[i0:i1], tiempos, fon


# ------------------------------------------------------------ 1. voz
lineas, t = [], 0.0
for l in G:
    x, tw, fo = tts(l)
    t += l["pausa"]
    lineas.append({"l": l, "x": x, "ini": t, "fin": t + len(x) / SR, "palabras": [(w, t + a, t + b) for w, a, b in tw], "fon": [(v, t + a, t + b) for v, a, b in fo]})
    t += len(x) / SR + l["extra"]
TOTAL = t
N = int(TOTAL * SR)
voz = np.zeros(N)
for s in lineas:
    i0 = int(s["ini"] * SR)
    voz[i0:i0 + len(s["x"])] += s["x"][: N - i0]
voz = reverb(hp(voz, 90), 0.4, 0.05, 2)
voz *= 0.9 / np.abs(voz).max()

LEAD = 0.06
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

# boca por fotograma
NF = round(TOTAL * FPS)
boca = ["-"] * NF
for s in lineas:
    for v, a, b in s["fon"]:
        for f in range(round(a * FPS), max(round(a * FPS) + 1, round(b * FPS))):
            if 0 <= f < NF:
                boca[f] = v
boca = "".join(boca)

# ------------------------------------------------------------ 2. música: pop mediterráneo alegre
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
    return np.tanh(1.4 * np.sin(2 * np.pi * np.cumsum(55 + 150 * np.exp(-x * 40)) / SR) * np.exp(-x * 11))


def chasquido():
    x = x_(0.12)
    return hp(rng.standard_normal(len(x)), 2500) * np.exp(-x * 45) * 0.45


def shaker():
    x = x_(0.07)
    return hp(rng.standard_normal(len(x)), 6000) * np.sin(np.pi * x / x[-1]) * 0.12


def marimba(m, d=0.35):
    x = x_(d)
    f = hz(m)
    return (np.sin(2 * np.pi * f * x) + 0.25 * np.sin(2 * np.pi * 3.9 * f * x) * np.exp(-x * 30)) * np.exp(-x * 9) * np.minimum(1, x / 0.002)


def ukelele(m, d=0.3):
    x = x_(d)
    f = hz(m)
    s = (2 * ((f * x) % 1) - 1) * 0.4 + np.sin(2 * np.pi * f * x)
    return lp(s, 3500) * np.exp(-x * 10) * np.minimum(1, x / 0.003)


def bajo(m, d):
    x = x_(d)
    return lp(np.sin(2 * np.pi * hz(m) * x) + 0.2 * np.sin(4 * np.pi * hz(m) * x), 700) * np.minimum(1, x / 0.005) * np.minimum(1, (d - x) / 0.02) * 0.6


BPM = 114
B = 60 / BPM
PROG = [(43, [67, 71, 74]), (38, [66, 69, 74]), (40, [67, 71, 76]), (36, [67, 72, 76])]  # Sol Re Mim Do
MEL = [79, 81, 83, 81, 79, 76, 74, 76, 79, 81, 83, 86, 83, 81, 79, 0]
cta_ini = [s for s in lineas if s["l"]["id"] == "cta"][0]["ini"]
nums = [e["t"] for e in eventos if e["tipo"] == "num"]
b, i = 0.0, 0
while b < TOTAL - 0.3:
    raiz, ch = PROG[(i // 4) % 4]
    hueco = any(r - 0.4 <= b < r - 0.02 for r in nums)
    if not hueco:
        put(mus, kick(), b, 0.6 if i % 2 == 0 else 0.35)
        if i % 2 == 1:
            put(mus, chasquido(), b, 0.6)
        for q in range(4):
            put(mus, shaker(), b + q * B / 4, 0.8 if q % 2 else 0.5)
        put(mus, bajo(raiz - 12, B * 0.45), b, 0.5)
        put(mus, bajo(raiz - 5, B * 0.4), b + B / 2, 0.35)
        for q, st in enumerate([0, 1, 2, 1]):
            put(mus, ukelele(ch[st], 0.25), b + q * B / 4 + 0.008 * st, 0.12)
        m = MEL[(i * 2) % 16]
        if m and i % 4 in (0, 1, 2):
            put(mus, marimba(m), b + B / 2, 0.16)
    b += B
    i += 1

# ------------------------------------------------------------ 3. efectos


def whoosh(d=0.3):
    x = x_(d)
    nz = rng.standard_normal(len(x))
    out = np.zeros_like(nz)
    seg = len(x) // 8
    for q in range(8):
        out[q * seg:(q + 1) * seg] = lp(nz[q * seg:(q + 1) * seg], 500 + 5000 * np.sin(np.pi * (q + 0.5) / 8))
    return out * np.sin(np.pi * x / x[-1]) ** 2 * 0.6


def impacto(g=1.0):
    x = x_(0.8)
    sub = np.sin(2 * np.pi * np.cumsum(40 + 90 * np.exp(-x * 14)) / SR) * np.exp(-x * 5)
    return (np.tanh(sub * 1.8) + hp(rng.standard_normal(len(x)), 2000) * np.exp(-x * 18) * 0.5) * g


def blip(f0, f1, d=0.08):
    x = x_(d)
    return np.sin(2 * np.pi * np.cumsum(np.linspace(f0, f1, len(x))) / SR) * np.exp(-x * 28)


def campana(m, d=0.7, g=1.0):
    x = x_(d)
    f = hz(m)
    return (np.sin(2 * np.pi * f * x) + 0.35 * np.sin(4 * np.pi * f * x) + 0.12 * np.sin(6.02 * np.pi * f * x)) * np.exp(-x * 6) * g


def muelle_sfx():  # «boing»
    x = x_(0.45)
    f = 180 + 260 * (1 - np.exp(-x * 9)) + 40 * np.sin(2 * np.pi * 14 * x) * np.exp(-x * 4)
    return np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-x * 6) * 0.7


def olas(d=1.4):
    x = x_(d)
    return lp(rng.standard_normal(len(x)), 1400) * np.sin(np.pi * x / x[-1]) ** 2 * 0.5


def lapiz(d):
    x = x_(d)
    raspa = hp(rng.standard_normal(len(x)), 3000) * (0.5 + 0.5 * np.sign(np.sin(2 * np.pi * 7 * x)))
    return raspa * 0.18 * np.minimum(1, (d - x) / 0.1)


def silbato(f0, f1, d=0.6):
    x = x_(d)
    f = np.linspace(f0, f1, len(x))
    return np.sin(2 * np.pi * np.cumsum(f) / SR) * np.minimum(1, x / 0.03) * np.minimum(1, (d - x) / 0.08) * 0.4


def ronquido(d=1.4):
    x = x_(d)
    lfo = np.clip(np.sin(2 * np.pi * x / d * 1.0), 0, 1) ** 2
    s = lp(rng.standard_normal(len(x)) + np.sign(np.sin(2 * np.pi * 38 * x)) * 0.5, 600)
    return s * lfo * 0.5


def brillo(at, g=0.25):
    for q, m in enumerate([84, 88, 91, 96, 100]):
        put(sfx, campana(m, 0.8, 0.6), at + q * 0.05, g)


for e in eventos:
    at, ti = e["t"], e["tipo"]
    if ti == "salto":
        put(sfx, muelle_sfx(), at + 0.02, 0.6)
    elif ti == "tercera":
        put(sfx, blip(700, 1100, 0.1), at, 0.3)
    elif ti == "num":
        put(sfx, whoosh(0.35), at - 0.3, 0.6)
        put(sfx, impacto(0.7), at, 0.8)
        put(sfx, campana(91, 0.5, 0.5), at, 0.2)
    elif ti == "barco":
        put(sfx, olas(), at - 0.2, 0.5)
    elif ti == "anio":
        for q in range(6):
            put(sfx, blip(1200, 900, 0.03), at + q * 0.07, 0.25)
    elif ti == "linea":
        put(sfx, whoosh(0.4), at, 0.5)
    elif ti == "navarra":
        put(sfx, campana(84, 0.6), at, 0.25)
    elif ti == "podio":
        put(sfx, impacto(0.5), at, 0.5)
        put(sfx, campana(79, 0.5), at, 0.2)
    elif ti == "edificios":
        brillo(at, 0.18)
    elif ti == "dibujo":
        put(sfx, lapiz(1.6), at, 0.6)
    elif ti == "baja":
        put(sfx, silbato(1400, 300, 0.7), at - 0.1, 0.35)
    elif ti == "canon":
        put(sfx, impacto(0.8), at, 0.6)
    elif ti == "soldado":
        put(sfx, blip(400, 800, 0.1), at, 0.35)
    elif ti == "ronquido":
        put(sfx, ronquido(), at, 0.5)
        put(sfx, ronquido(), at + 1.4, 0.4)
    elif ti == "transforma":
        put(sfx, whoosh(0.5), at - 0.2, 0.5)
        brillo(at, 0.28)
    elif ti == "toque":
        put(sfx, blip(900, 1500, 0.07), at, 0.35)
    elif ti == "nfc":
        put(sfx, campana(96, 1.0), at, 0.22)
        put(sfx, campana(103, 0.8), at + 0.05, 0.14)
    elif ti == "estrella":
        put(sfx, blip(900 + 180 * e["k"], 1700 + 240 * e["k"], 0.07), at, 0.35)
    elif ti == "check":
        for q, m in enumerate([76, 79, 84]):
            put(sfx, campana(m, 0.6, 0.6), at + q * 0.06, 0.25)
    elif ti == "golpe":
        put(sfx, impacto(), at, 0.8)
    elif ti == "pregunta":
        put(sfx, muelle_sfx(), at, 0.4)
for e in escenas[1:]:
    put(sfx, whoosh(), e["ini"] - 0.15, 0.55)

# ------------------------------------------------------------ 4. mezcla con ducking
mus = reverb(mus, 0.9, 0.1, 5)
sfx = reverb(sfx, 0.7, 0.1, 6)
env = lfilter([0.003], [1, -0.997], np.abs(voz))
env /= max(env.max(), 1e-6)
mix = voz + mus * 0.6 * (1 - 0.55 * np.clip(env * 4, 0, 1)) + sfx * 0.75
mix = np.tanh(mix * 1.3) / np.tanh(1.3)
mix *= 0.93 / np.abs(mix).max()
with wave.open(os.path.join(ROOT, "public", "mezcla_melilla.wav"), "w") as w:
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
        "boca": boca,
    },
    open(os.path.join(ROOT, "src", "timings_melilla.json"), "w", encoding="utf-8"),
    ensure_ascii=False,
    indent=1,
)


def ts(x):
    h, r = divmod(x, 3600)
    m, s = divmod(r, 60)
    return f"{int(h):02d}:{int(m):02d}:{int(s):02d},{int(round((s % 1) * 1000)):03d}"


with open(os.path.join(ROOT, "subtitulos_melilla.srt"), "w", encoding="utf-8") as f:
    for i, s in enumerate(lineas, 1):
        texto = {"d1a": "Uno: Melilla es española desde 1497.", "cta": "Pídela en NFC Melilla: +34 603 11 45 26"}.get(s["l"]["id"], s["l"]["voz"])
        f.write(f"{i}\n{ts(s['ini'])} --> {ts(s['fin'] + 0.1)}\n{texto}\n\n")

print(f"TOTAL {TOTAL:.2f}s")
for e in escenas:
    print(f"  {e['id']:7s} {e['from'] / FPS:6.2f}s +{e['dur'] / FPS:5.2f}s")
for s in lineas:
    print("   ", s["l"]["id"], " ".join(f"{w}@{a:.2f}" for w, a, b in s["palabras"]))
print(boca[:400])
