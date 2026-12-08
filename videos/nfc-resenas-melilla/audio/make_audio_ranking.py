"""Audio de «3 FORMAS DE PEDIR RESEÑAS»: narradora a ritmo normal + personaje + beat 124 bpm + efectos por eventos.

Usa las alineaciones de fonemas de Piper para sacar el tiempo exacto de cada palabra (subtítulos karaoke).
Escribe public/mezcla_ranking.wav, src/timings_ranking.json (60 fps) y subtitulos_ranking.srt.
Uso: python3 audio/make_audio_ranking.py <voz_narradora sharvard.onnx> <voz_personaje davefx.onnx>
"""
import json, os, re, sys, warnings
import numpy as np
from scipy.signal import butter, fftconvolve, lfilter, resample_poly, sosfilt

warnings.filterwarnings("ignore")
from piper import PiperVoice  # noqa: E402
from piper.config import SynthesisConfig  # noqa: E402

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
SR, FPS = 48000, 60
G = json.load(open(os.path.join(HERE, "guion_ranking.json"), encoding="utf-8"))["lineas"]
NARRA = PiperVoice.load(sys.argv[1], include_alignments=True)
PERSONAJE = PiperVoice.load(sys.argv[2], include_alignments=True)
rng = np.random.default_rng(7)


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


def tts(linea):
    """Devuelve (audio a 48 kHz, [(palabra, ini_s, fin_s)]) recortando el silencio inicial y final."""
    personaje = linea.get("personaje", False)
    voz = PERSONAJE if personaje else NARRA
    cfg = SynthesisConfig(speaker_id=None if personaje else 1, length_scale=0.86 if personaje else 0.88, noise_scale=0.667, noise_w_scale=0.8)
    palabras_txt = linea["voz"].split()
    audio, tiempos, pos, k = [], [], 0, 0
    for ch in voz.synthesize(linea["voz"], cfg, include_alignments=True):
        sr = ch.sample_rate
        a = ch.audio_int16_array.astype(np.float64) / 32768
        if ch.phoneme_alignments:
            # agrupa fonemas en palabras separadas por espacio
            grupos, actual, t = [], None, pos
            for al in ch.phoneme_alignments:
                n = int(al.num_samples)
                es_letra = al.phoneme not in (" ", "^", "$", "_") and not re.match(r"[.,:;!?¡¿]", al.phoneme)
                if al.phoneme == " ":
                    if actual:
                        grupos.append(actual)
                    actual = None
                elif es_letra:
                    if actual is None:
                        actual = [t, t + n]
                    else:
                        actual[1] = t + n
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
    # palabras sobrantes (si espeak juntó alguna): se reparten al final
    while k < len(palabras_txt):
        u = tiempos[-1][2] if tiempos else 0
        tiempos.append([palabras_txt[k], u, u + 0.2])
        k += 1
    x = resample_poly(x, SR, sr)
    idx = np.where(np.abs(x) > 0.012)[0]
    i0, i1 = max(idx[0] - 300, 0), idx[-1] + 1500
    off = i0 / SR
    tiempos = [[w, max(0, a - off), max(0, b - off)] for w, a, b in tiempos]
    x = x[i0:i1]
    if personaje:  # efecto «teléfono/otra persona»: banda estrecha
        x = hp(lp(x, 3800, 4), 350, 2) * 1.4
    return x, tiempos


# ------------------------------------------------------------ 1. voz, palabras y escenas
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
        base = s["fin"] if e.get("desde_fin") else s["ini"]
        at = base - e["t"] if e.get("desde_fin") else base + e["t"]
        for k in range(e.get("n", 1)):
            eventos.append({"escena": s["l"]["escena"], "linea": s["l"]["id"], "tipo": e["tipo"], "t": at + k * e.get("paso", 0), "k": k})

# ------------------------------------------------------------ 2. beat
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
    x = x_(0.32)
    return np.tanh(1.6 * np.sin(2 * np.pi * np.cumsum(50 + 170 * np.exp(-x * 38)) / SR) * np.exp(-x * 9))


def clap():
    x = x_(0.22)
    e = np.exp(-x * 20) + 0.5 * np.exp(-np.maximum(x - 0.01, 0) * 35) * (x > 0.01)
    return hp(rng.standard_normal(len(x)), 1200) * e * 0.5


def hat(o=False):
    x = x_(0.2 if o else 0.045)
    return hp(rng.standard_normal(len(x)), 8500) * np.exp(-x * (12 if o else 95)) * 0.22


def bass(m, d):
    x = x_(d)
    f = hz(m)
    s = np.sin(2 * np.pi * f * x) + 0.35 * np.sign(np.sin(2 * np.pi * f * x))
    return lp(s, 900) * np.minimum(1, x / 0.005) * np.minimum(1, (d - x) / 0.02) * 0.6


def pluck(m, d=0.22):
    x = x_(d)
    f = hz(m)
    s = (2 * ((f * x) % 1) - 1) * 0.5 + np.sin(2 * np.pi * f * x)
    return lp(s, 5200) * np.exp(-x * 13) * np.minimum(1, x / 0.002)


BPM = 124
B = 60 / BPM
# Do mayor brillante: C G Am F
PROG = [(36, [72, 76, 79]), (43, [71, 74, 79]), (45, [72, 76, 81]), (41, [72, 77, 81])]
cta_ini = [s for s in lineas if s["l"]["id"] == "cta"][0]["ini"]
rangos = [e["t"] for e in eventos if e["tipo"] == "rango"]
pump = np.ones(N)
b, i = 0.0, 0
while b < TOTAL - 0.4:
    bajo, ch = PROG[(i // 8) % 4]
    hueco = any(r - 0.45 <= b < r - 0.02 for r in rangos)  # pequeño silencio antes de cada número
    final = b >= cta_ini + 0.4
    if not hueco:
        put(mus, kick(), b, 0.75 if not final else 0.5)
        pi_ = int(b * SR)
        n = int(0.2 * SR)
        pump[pi_:pi_ + n] = np.minimum(pump[pi_:pi_ + n], 0.45 + 0.55 * (np.arange(n) / n) ** 0.7)
        put(mus, hat(), b + B / 2, 0.8)
        put(mus, hat(True), b + B / 2, 0.15)
        if i % 2 == 1:
            put(mus, clap(), b, 0.5)
        put(mus, bass(bajo - 12 + (12 if i % 2 else 0), B / 2 * 0.9), b + B / 2, 0.45)
        for h, st in enumerate([0, 2, 1, 2]):
            put(mus, pluck(ch[st] + 12), b + h * B / 4, 0.085)
    b += B
    i += 1
mus *= pump

# ------------------------------------------------------------ 3. efectos
def whoosh(d=0.3):
    x = x_(d)
    nz = rng.standard_normal(len(x))
    out = np.zeros_like(nz)
    seg = len(x) // 8
    for q in range(8):
        out[q * seg:(q + 1) * seg] = lp(nz[q * seg:(q + 1) * seg], 500 + 5000 * np.sin(np.pi * (q + 0.5) / 8))
    return out * np.sin(np.pi * x / x[-1]) ** 2 * 0.6


def impacto():
    x = x_(0.9)
    sub = np.sin(2 * np.pi * np.cumsum(40 + 90 * np.exp(-x * 14)) / SR) * np.exp(-x * 5)
    return np.tanh(sub * 1.8) + hp(rng.standard_normal(len(x)), 2000) * np.exp(-x * 18) * 0.5


def blip(f0, f1, d=0.08):
    x = x_(d)
    return np.sin(2 * np.pi * np.cumsum(np.linspace(f0, f1, len(x))) / SR) * np.exp(-x * 28)


def campana(m, d=0.7, g=1.0):
    x = x_(d)
    f = hz(m)
    return (np.sin(2 * np.pi * f * x) + 0.35 * np.sin(4 * np.pi * f * x) + 0.12 * np.sin(6.02 * np.pi * f * x)) * np.exp(-x * 6) * g


def zumbador():
    x = x_(0.55)
    s = np.sign(np.sin(2 * np.pi * 110 * x)) + np.sign(np.sin(2 * np.pi * 116 * x))
    return lp(s, 1800) * np.minimum(1, (0.55 - x) / 0.05) * 0.35


def riser(d):
    x = x_(d)
    return hp(rng.standard_normal(len(x)), 1500) * (x / x[-1]) ** 2.5 * 0.35


for e in eventos:
    at, ti = e["t"], e["tipo"]
    if ti == "rango":
        put(sfx, riser(0.45), at - 0.45, 0.8)
        put(sfx, impacto(), at, 0.9)
    elif ti == "punch":
        put(sfx, whoosh(0.25), at - 0.12, 0.5)
    elif ti == "burbuja":
        put(sfx, blip(500, 1300), at, 0.4)
    elif ti == "error":
        put(sfx, zumbador(), at, 0.9)
        put(sfx, impacto(), at, 0.35)
    elif ti == "enlace":
        put(sfx, blip(900, 1400, 0.06), at, 0.4)
        put(sfx, blip(1400, 1800, 0.06), at + 0.07, 0.3)
    elif ti == "audio":
        put(sfx, blip(600 + 60 * e["k"], 900 + 60 * e["k"], 0.05), at, 0.3)
    elif ti == "hundido":
        x = x_(0.7)
        put(sfx, np.sin(2 * np.pi * np.cumsum(np.linspace(600, 120, len(x))) / SR) * np.exp(-x * 4) * 0.5, at, 0.6)
    elif ti == "brillo":
        for q, m in enumerate([84, 88, 91, 96]):
            put(sfx, campana(m, 0.8, 0.6), at + q * 0.05, 0.22)
    elif ti == "nfc":
        put(sfx, campana(96, 1.0), at, 0.22)
        put(sfx, campana(103, 0.8), at + 0.05, 0.14)
        put(sfx, impacto(), at, 0.25)
    elif ti == "estrella":
        put(sfx, blip(900 + 180 * e["k"], 1700 + 240 * e["k"], 0.07), at, 0.35)
    elif ti == "check":
        for q, m in enumerate([76, 79, 84]):
            put(sfx, campana(m, 0.6, 0.6), at + q * 0.06, 0.25)
    elif ti == "golpe":
        put(sfx, impacto(), at, 0.9)
# cortes con barrido
for e in escenas[1:]:
    put(sfx, whoosh(), e["ini"] - 0.15, 0.6)

# ------------------------------------------------------------ 4. mezcla
mus = reverb(mus, 0.8, 0.08, 5)
sfx = reverb(sfx, 0.7, 0.1, 6)
env = lfilter([0.003], [1, -0.997], np.abs(voz))
env /= max(env.max(), 1e-6)
mix = voz + mus * 0.55 * (1 - 0.5 * np.clip(env * 4, 0, 1)) + sfx * 0.75
mix = np.tanh(mix * 1.3) / np.tanh(1.3)
mix *= 0.93 / np.abs(mix).max()
import wave  # noqa: E402

with wave.open(os.path.join(ROOT, "public", "mezcla_ranking.wav"), "w") as w:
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
        "lineas": [{"id": s["l"]["id"], "escena": s["l"]["escena"], "from": F(s["ini"]), "to": F(s["fin"]), "personaje": s["l"].get("personaje", False)} for s in lineas],
        "palabras": [{"w": w, "from": F(a), "to": F(b), "linea": s["l"]["id"]} for s in lineas for w, a, b in s["palabras"]],
    },
    open(os.path.join(ROOT, "src", "timings_ranking.json"), "w", encoding="utf-8"),
    ensure_ascii=False,
    indent=1,
)


def ts(x):
    h, r = divmod(x, 3600)
    m, s = divmod(r, 60)
    return f"{int(h):02d}:{int(m):02d}:{int(s):02d},{int(round((s % 1) * 1000)):03d}"


with open(os.path.join(ROOT, "subtitulos_ranking.srt"), "w", encoding="utf-8") as f:
    for i, s in enumerate(lineas, 1):
        texto = s["l"]["voz"] if s["l"]["id"] != "cta" else "Pídela en NFC Melilla: +34 603 11 45 26"
        f.write(f"{i}\n{ts(s['ini'])} --> {ts(s['fin'] + 0.1)}\n{texto}\n\n")

print(f"TOTAL {TOTAL:.2f}s")
for e in escenas:
    print(f"  {e['id']:7s} {e['from'] / FPS:6.2f}s +{e['dur'] / FPS:5.2f}s")
for s in lineas:
    print("   ", s["l"]["id"], " ".join(f"{w}@{a:.2f}" for w, a, b in s["palabras"]))
