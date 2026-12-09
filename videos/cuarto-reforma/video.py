"""Monta el vídeo 9:16: fotos reales + planos + renders 3D, rótulos y subtítulos. Escribe vídeo sin audio."""
import json, math, os, subprocess, sys
import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont, ImageEnhance

HERE = os.path.dirname(os.path.abspath(__file__)); os.chdir(HERE)
from guion import LINES

W, H, FPS = 1080, 1920, 30
FD = "/usr/share/fonts/opentype/inter/"
def font(n, w="Black"): return ImageFont.truetype(FD + f"InterDisplay-{w}.otf", n)
F_CAP = font(76); F_TAG = font(50, "ExtraBold"); F_SMALL = font(32, "SemiBold"); F_HUGE = font(120)
ACC = (255, 196, 61); BLUE = (64, 140, 230)

# ------------------------------------------------------------------ línea de tiempo
DUR = json.load(open("voz/dur.json"))
PAD = {"hook": 0.25, "cierre": 1.2}
TL = []; t = 0.0
for k, text, tag in LINES:
    start = t + 0.15
    d = DUR[k] + 0.15 + PAD.get(k, 0.35)
    TL.append(dict(id=k, text=text, tag=tag, t0=t, t1=t + d, vstart=start))
    t += d
TOTAL = t

# ------------------------------------------------------------------ imágenes
_cache = {}
def cover(path, scale=1.0):
    key = (path, scale)
    if key not in _cache:
        im = Image.open(path).convert("RGB")
        if path.startswith("renders"):
            im = ImageEnhance.Color(ImageEnhance.Contrast(im).enhance(1.1)).enhance(1.12)
        tw, th = int(W * scale), int(H * scale)
        r = max(tw / im.width, th / im.height)
        im = im.resize((math.ceil(im.width * r), math.ceil(im.height * r)), Image.LANCZOS)
        l = (im.width - tw) // 2; tp = (im.height - th) // 2
        _cache[key] = im.crop((l, tp, l + tw, tp + th))
    return _cache[key]

def kb(path, u, z0=1.0, z1=1.12, cx0=0.5, cy0=0.5, cx1=0.5, cy1=0.5):
    """Ken Burns: zoom z y centro (cx, cy) interpolados con u en [0,1]."""
    im = cover(path, 1.0)
    e = u * u * (3 - 2 * u)
    z = z0 + (z1 - z0) * e; cx = cx0 + (cx1 - cx0) * e; cy = cy0 + (cy1 - cy0) * e
    bw, bh = W / z, H / z
    x0 = min(max(cx * W - bw / 2, 0), W - bw); y0 = min(max(cy * H - bh / 2, 0), H - bh)
    return im.resize((W, H), Image.BILINEAR, box=(x0, y0, x0 + bw, y0 + bh))

def photo(name): return f"fotos/{name}.jpg"
def rnd(name): return f"renders/{name}.png"
def plan(name): return f"planos/{name}.png"

def dolly(u):
    files = sorted(os.listdir("renders/dolly")); n = len(files)
    f = u * (n - 1); i = int(f); a = f - i
    A = Image.open(f"renders/dolly/{files[i]}").convert("RGB")
    if i + 1 < n and a > 0.01:
        A = Image.blend(A, Image.open(f"renders/dolly/{files[i + 1]}").convert("RGB"), a)
    return A.resize((W, H), Image.LANCZOS)

def wipe(a, b, p, soft=6):
    """Barrido vertical de a -> b con línea blanca."""
    x = int(W * p)
    out = a.copy(); out.paste(b.crop((0, 0, x, H)), (0, 0))
    d = ImageDraw.Draw(out); d.rectangle([x - 4, 0, x + 4, H], fill=(255, 255, 255))
    return out

def fade(a, b, p): return Image.blend(a, b, max(0, min(1, p)))

def segs(u, dur, parts):
    """parts: lista de (fracción_inicio, función(u_local)). Fundido corto entre partes."""
    T = u * dur
    starts = [p[0] * dur for p in parts] + [dur]
    for i in range(len(parts)):
        if T < starts[i + 1] or i == len(parts) - 1:
            lu = (T - starts[i]) / max(starts[i + 1] - starts[i], 1e-3)
            img = parts[i][1](min(max(lu, 0), 1))
            if i > 0 and T - starts[i] < 0.25:
                prev = parts[i - 1][1](1.0)
                img = fade(prev, img, (T - starts[i]) / 0.25)
            return img

# ------------------------------------------------------------------ rótulos
def label(img, text, y, bg=(255, 255, 255), fg=(20, 24, 32), f=None, alpha=235):
    f = f or F_TAG
    d = ImageDraw.Draw(img, "RGBA")
    bb = d.textbbox((0, 0), text, font=f)
    w, h = bb[2] - bb[0], bb[3] - bb[1]
    x = (W - w) / 2
    d.rounded_rectangle([x - 34, y - 22, x + w + 34, y + h + 30], 22, fill=bg + (alpha,))
    d.text((x, y - bb[1] + 4), text, font=f, fill=fg)

def tag_bottom(img, text):
    d = ImageDraw.Draw(img, "RGBA")
    bb = d.textbbox((0, 0), text, font=F_SMALL)
    d.rounded_rectangle([W - bb[2] - 60, 40, W - 30, 40 + bb[3] + 28], 16, fill=(0, 0, 0, 120))
    d.text((W - bb[2] - 45, 50), text, font=F_SMALL, fill=(255, 255, 255))

def caption_chunks(text, n=3):
    w = text.replace("...", "…").split()
    ch = []; cur = []
    for x in w:
        cur.append(x)
        if len(cur) >= n or x.endswith((".", ",", ":", "?", "…")):
            ch.append(" ".join(cur)); cur = []
    if cur: ch.append(" ".join(cur))
    return ch

def chunk_times(sc):
    ch = caption_chunks(sc["text"]); L_ = sum(len(c) + 3 for c in ch)
    t = sc["vstart"]; out = []
    for c in ch:
        d = DUR[sc["id"]] * (len(c) + 3) / L_
        out.append((t, t + d, c)); t += d
    return out

def caption(img, T, sc):
    for a, b, c in chunk_times(sc):
        if a <= T < b + (0.25 if c == chunk_times(sc)[-1][2] else 0):
            d = ImageDraw.Draw(img, "RGBA")
            lines = [c] if d.textlength(c.upper(), font=F_CAP) < W - 120 else None
            if lines is None:
                ws = c.split(); half = (len(ws) + 1) // 2
                lines = [" ".join(ws[:half]), " ".join(ws[half:])]
            pop = min(1, (T - a) / 0.12)
            y = 1580 if len(lines) == 1 else 1530
            for ln in lines:
                f = font(int(76 * (0.85 + 0.15 * pop)))
                tw = d.textlength(ln.upper(), font=f)
                d.text(((W - tw) / 2, y), ln.upper(), font=f, fill=(255, 255, 255), stroke_width=9, stroke_fill=(10, 12, 20))
                y += 92
            return

def write_srt(path):
    def fmt(s):
        ms = int(round(s * 1000)); return f"{ms//3600000:02d}:{ms//60000%60:02d}:{ms//1000%60:02d},{ms%1000:03d}"
    i = 1; out = []
    for sc in TL:
        for a, b, c in chunk_times(sc):
            out.append(f"{i}\n{fmt(a)} --> {fmt(b)}\n{c}\n"); i += 1
    open(path, "w").write("\n".join(out))

# ------------------------------------------------------------------ escenas
def scene_img(sc, u):
    k = sc["id"]; dur = sc["t1"] - sc["t0"]
    if k == "hook":
        a = kb(photo("desde_puerta"), min(u * 1.6, 1), 1.05, 1.12)
        if u < 0.42:
            img = a.copy(); label(img, "ANTES", 120, bg=(230, 60, 60), fg=(255, 255, 255)); return img
        p = min(1, (u - 0.42) / 0.18)
        b = kb(rnd("op1_puerta"), u, 1.0, 1.08)
        img = wipe(a, b, p)
        if p >= 1: label(img, "DESPUÉS", 120, bg=(40, 170, 90), fg=(255, 255, 255))
        return img
    if k == "antes":
        return segs(u, dur, [(0, lambda v: kb(photo("esquina_armario"), v, 1.08, 1.0)),
                             (0.5, lambda v: kb(photo("hacia_puerta"), v, 1.0, 1.1))])
    if k == "medidas":
        return segs(u, dur, [(0, lambda v: kb(plan("actual"), v, 1.0, 1.06, cy0=0.45, cy1=0.45)),
                             (0.55, lambda v: kb(rnd("actual_techo"), v, 1.0, 1.08))])
    if k == "op1a":
        return segs(u, dur, [(0, lambda v: kb(plan("op1"), v, 1.0, 1.06, cy0=0.45, cy1=0.45)),
                             (0.45, lambda v: kb(rnd("op1_techo"), v, 1.0, 1.1))])
    if k == "op1b":
        return segs(u, dur, [(0, lambda v: dolly(v * 0.62)),
                             (0.6, lambda v: kb(rnd("op1_ventana"), v, 1.0, 1.1, 0.5, 0.5, 0.65, 0.45))])
    if k == "op1c":
        return kb(rnd("op1_puerta"), u, 1.12, 1.0, 0.6, 0.55, 0.5, 0.5)
    if k == "op2":
        return segs(u, dur, [(0, lambda v: kb(plan("op2"), v, 1.0, 1.06, cy0=0.45, cy1=0.45)),
                             (0.3, lambda v: kb(rnd("op2_puerta"), v, 1.0, 1.1, 0.5, 0.45, 0.6, 0.35)),
                             (0.68, lambda v: kb(rnd("op2_techo"), v, 1.06, 1.0))])
    if k == "op3":
        return segs(u, dur, [(0, lambda v: kb(plan("op3"), v, 1.0, 1.06, cy0=0.45, cy1=0.45)),
                             (0.33, lambda v: kb(rnd("op3_puerta"), v, 1.0, 1.1)),
                             (0.7, lambda v: kb(rnd("op3_techo"), v, 1.06, 1.0))])
    if k == "veredicto":
        a = cover(photo("desde_puerta")); b = cover(rnd("op1_puerta"))
        p = 0.5 + 0.38 * math.sin(u * math.pi * 1.5)
        img = wipe(a, b, p)
        d = ImageDraw.Draw(img, "RGBA")
        label(img, "ANTES  |  DESPUÉS", 120)
        return img
    if k == "pregunta":
        img = Image.new("RGB", (W, H), (18, 22, 32))
        for i, n in enumerate(["op1_techo", "op2_techo", "op3_techo"]):
            sub = cover(rnd(n)).resize((W, H)).crop((0, 300, W, 300 + 600)).resize((W - 80, 560))
            app = min(1, max(0, (u * 3 - i * 0.35)))
            if app <= 0: continue
            y = 90 + i * 600
            sub = ImageEnhance.Brightness(sub).enhance(0.4 + 0.6 * app)
            img.paste(sub, (40, y))
            d = ImageDraw.Draw(img, "RGBA")
            d.ellipse([70, y + 30, 190, y + 150], fill=ACC + (255,))
            d.text((130, y + 90), str(i + 1), font=font(80), fill=(20, 20, 20), anchor="mm")
        return img
    if k == "cierre":
        bg = cover(rnd("op1_puerta")).filter(ImageFilter.GaussianBlur(18))
        bg = ImageEnhance.Brightness(bg).enhance(0.55)
        d = ImageDraw.Draw(bg, "RGBA")
        s = 1 + 0.08 * math.sin(u * math.pi * 6) * (1 - u)
        f = font(int(130 * s))
        d.text((W / 2, 760), "♥", font=ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf", int(260 * s)),
               fill=(255, 70, 90), anchor="mm")
        d.text((W / 2, 1010), "DALE LIKE", font=f, fill=(255, 255, 255), anchor="mm", stroke_width=6, stroke_fill=(0, 0, 0))
        d.text((W / 2, 1150), "Y SÍGUENOS", font=f, fill=ACC, anchor="mm", stroke_width=6, stroke_fill=(0, 0, 0))
        return bg
    raise KeyError(k)

TAGS = {"op1a": "OPCIÓN 1 · ARMARIO EN L", "op1b": "OPCIÓN 1 · ARMARIO EN L", "op1c": "OPCIÓN 1 · ARMARIO EN L",
        "op2": "OPCIÓN 2 · PUENTE", "op3": "OPCIÓN 3 · CAMA ABATIBLE", "medidas": "TU CUARTO EN 3D",
        "antes": "ASÍ ESTÁ AHORA", "pregunta": "¿CUÁL ELEGIRÍAS TÚ?", "veredicto": "MI ELECCIÓN: LA 1"}

def frame(T):
    sc = next(s for s in TL if T < s["t1"]) if T < TOTAL else TL[-1]
    u = (T - sc["t0"]) / (sc["t1"] - sc["t0"])
    img = scene_img(sc, min(max(u, 0), 1))
    k = sc["id"]
    if k in TAGS and not (k == "veredicto"):
        if k == "medidas" and u < 0.55: label(img, "MEDIDAS APROX.", 110)
        else: label(img, TAGS[k], 110 if k != "pregunta" else 1750,
                    bg=(255, 255, 255) if k != "pregunta" else ACC)
    if k in ("medidas", "op1a", "op1b", "op1c", "op2", "op3"):
        tag_bottom(img, "Simulación 3D · medidas aprox.")
        tag_bottom  # noqa
    if k not in ("cierre", "pregunta"):
        caption(img, T, sc)
    return img

if __name__ == "__main__":
    if len(sys.argv) > 1 and sys.argv[1] == "test":
        os.makedirs("prev", exist_ok=True)
        for T in map(float, sys.argv[2:]):
            frame(T).save(f"prev/f_{T:05.1f}.png")
        print("TOTAL", TOTAL); sys.exit()
    write_srt("subtitulos_cuarto.srt")
    json.dump(dict(total=TOTAL, tl=[(s["id"], s["vstart"]) for s in TL]), open("voz/timeline.json", "w"))
    p = subprocess.Popen(["ffmpeg", "-y", "-loglevel", "error", "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", f"{W}x{H}",
                          "-r", str(FPS), "-i", "-", "-c:v", "libx264", "-preset", "veryfast", "-crf", "18",
                          "-pix_fmt", "yuv420p", "video_only.mp4"], stdin=subprocess.PIPE)
    n = int(TOTAL * FPS)
    for i in range(n):
        p.stdin.write(frame(i / FPS).tobytes())
        if i % 150 == 0: print(f"{i}/{n}", flush=True)
    p.stdin.close(); p.wait()
    print("ok", TOTAL)
