"""Vídeo «5 ideas para mi cuarto»: fotos reales + planos + renders 3D. Escribe vídeo sin audio."""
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

DUR = json.load(open("voz/dur.json"))
PAD = {"hook": 0.25, "cierre": 1.2, "tabla": 0.8}
TL = []; t = 0.0
for k, text, opt in LINES:
    d = DUR[k] + 0.15 + PAD.get(k, 0.35)
    TL.append(dict(id=k, text=text, opt=opt, t0=t, t1=t + d, vstart=t + 0.15))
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
NAMES = {1: "ARMARIO EN L", 2: "PARED DE ARMARIO", 3: "PASILLO VESTIDOR", 4: "CAMA ALTA", 5: "CAMA ABATIBLE"}
LOW = {1: "Armario en L", 2: "Pared de armario", 3: "Pasillo vestidor", 4: "Cama alta", 5: "Cama abatible"}
SCN = {1: "op1", 2: "pared", 3: "vestidor", 4: "alta", 5: "op3"}
ARM = {1: 2.1, 2: 2.7, 3: 3.15, 4: 2.1, 5: 2.1}
SUELO = {1: 2.2, 2: 1.9, 3: 1.6, 4: 2.6, 5: 4.0}   # m² de suelo libre aprox.

def number_card(n, v):
    img = cover(plan(f"idea{n}")).copy()
    img = ImageEnhance.Brightness(img.filter(ImageFilter.GaussianBlur(14))).enhance(0.45)
    d = ImageDraw.Draw(img)
    s = 1 + 0.25 * (1 - min(1, v * 3)) ** 2
    d.text((W / 2, 820), "IDEA", font=font(int(90 * s)), fill=(255, 255, 255), anchor="mm")
    d.text((W / 2, 1010), str(n), font=font(int(300 * s)), fill=ACC, anchor="mm")
    d.text((W / 2, 1210), NAMES[n], font=font(70), fill=(255, 255, 255), anchor="mm")
    return img

def bars(u):
    img = Image.new("RGB", (W, H), (18, 22, 32)); d = ImageDraw.Draw(img)
    d.text((W / 2, 170), "METROS DE ARMARIO", font=font(64), fill=(255, 255, 255), anchor="mm")
    rows = [("Ahora", 0.9, (150, 150, 160))] + [(f"{i}. {LOW[i]}", ARM[i], ACC if i in (1, 3) else (90, 160, 235)) for i in range(1, 6)]
    for j, (lab, v, col) in enumerate(rows):
        y = 300 + j * 175
        p = min(1, max(0, u * 2.2 - j * 0.12)); p = p * p * (3 - 2 * p)
        d.text((80, y), lab, font=font(44, "ExtraBold"), fill=(230, 232, 240))
        bw = int(700 * v / 3.2 * p)
        d.rounded_rectangle([80, y + 62, 80 + max(bw, 12), y + 122], 14, fill=col)
        if p > 0.5: d.text((100 + bw, y + 92), f"{v:.2f} m".replace(".", ","), font=font(44), fill=(255, 255, 255), anchor="lm")
    tags = [(0.30, "MÁS ARMARIO: LA 3"), (0.55, "MÁS EQUILIBRADA: LA 1"), (0.78, "MÁS ESPACIO: LA 5")]
    for k, (ut, txt) in enumerate(tags):
        if u > ut: label(img, txt, 1390 + k * 120, bg=ACC, f=font(46, "ExtraBold"))
    return img

def scene_img(sc, u):
    k = sc["id"]; dur = sc["t1"] - sc["t0"]; n = sc["opt"]
    if k == "hook":
        a = kb(photo("desde_puerta"), min(u * 1.6, 1), 1.05, 1.12)
        if u < 0.35:
            img = a.copy(); label(img, "ANTES", 120, bg=(230, 60, 60), fg=(255, 255, 255)); return img
        # mosaico de las 5 ideas
        img = Image.new("RGB", (W, H), (18, 22, 32))
        cells = [(0, 0), (540, 0), (0, 640), (540, 640), (0, 1280), (540, 1280)]
        for i, (x, y) in enumerate(cells):
            if u < 0.35 + i * 0.07: continue
            src = photo("desde_puerta") if i == 0 else rnd(f"{SCN[i]}_puerta")
            im = cover(src).resize((540, 960)).crop((0, 160, 540, 800))
            img.paste(im, (x, y))
            dd = ImageDraw.Draw(img, "RGBA")
            dd.rounded_rectangle([x + 20, y + 20, x + 120 if i else x + 200, y + 100], 18, fill=(230, 60, 60, 230) if i == 0 else ACC + (240,))
            dd.text((x + (70 if i else 110), y + 60), str(i) if i else "AHORA", font=font(50 if i else 36), fill=(20, 20, 20) if i else (255, 255, 255), anchor="mm")
        return img
    if k == "antes":
        return segs(u, dur, [(0, lambda v: kb(photo("esquina_armario"), v, 1.08, 1.0)),
                             (0.5, lambda v: kb(photo("hacia_puerta"), v, 1.0, 1.1))])
    if k == "medidas":
        return segs(u, dur, [(0, lambda v: kb(plan("actual"), v, 1.0, 1.05, cy0=0.42, cy1=0.42)),
                             (0.55, lambda v: kb(rnd("actual_techo"), v, 1.0, 1.08))])
    if n and k.endswith("a"):
        return segs(u, dur, [(0, lambda v: number_card(n, v)),
                             (0.3, lambda v: kb(plan(f"idea{n}"), v, 1.0, 1.05, cy0=0.42, cy1=0.42))])
    if n and k.endswith("b"):
        s = SCN[n]
        if n == 1:
            return segs(u, dur, [(0, lambda v: dolly(v * 0.62)), (0.4, lambda v: kb(rnd("op1_ventana"), v, 1.0, 1.1)),
                                 (0.72, lambda v: kb(rnd("op1_puerta"), v, 1.08, 1.0))])
        return segs(u, dur, [(0, lambda v: kb(rnd(f"{s}_puerta"), v, 1.0, 1.1)),
                             (0.36, lambda v: kb(rnd(f"{s}_ventana"), v, 1.08, 1.0)),
                             (0.68, lambda v: kb(rnd(f"{s}_techo"), v, 1.0, 1.08))])
    if k == "tabla":
        return bars(u)
    if k == "pregunta":
        img = Image.new("RGB", (W, H), (18, 22, 32))
        cells = [(0, 0), (540, 0), (0, 600), (540, 600), (270, 1200)]
        for i, (x, y) in enumerate(cells):
            if u * 2.5 < i * 0.3: continue
            im = cover(rnd(f"{SCN[i + 1]}_techo")).resize((540, 960)).crop((0, 180, 540, 780))
            img.paste(im, (x, y))
            dd = ImageDraw.Draw(img, "RGBA")
            dd.ellipse([x + 20, y + 20, x + 120, y + 120], fill=ACC + (255,))
            dd.text((x + 70, y + 70), str(i + 1), font=font(60), fill=(20, 20, 20), anchor="mm")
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

def frame(T):
    sc = next(s for s in TL if T < s["t1"]) if T < TOTAL else TL[-1]
    u = min(max((T - sc["t0"]) / (sc["t1"] - sc["t0"]), 0), 1)
    img = scene_img(sc, u); k = sc["id"]; n = sc["opt"]
    card = n and k.endswith("a") and u < 0.3
    if k == "antes": label(img, "ASÍ ESTÁ AHORA", 110)
    if k == "medidas": label(img, "MEDIDAS APROX." if u < 0.55 else "MI CUARTO EN 3D", 110)
    if n and not card:
        label(img, f"IDEA {n} · {NAMES[n]}", 110)
        label(img, f"Armario: {ARM[n]:.2f} m  (antes 0,90)".replace(".", ","), 1775, bg=ACC, f=font(40, "ExtraBold"))
        if not k.endswith("a"): tag_bottom(img, "Simulación 3D · medidas aprox.")
    if k == "pregunta": label(img, "¿CUÁL ELEGIRÍAS TÚ?", 1820 - 60, bg=ACC)
    if k not in ("cierre", "pregunta", "tabla") and not card:
        caption(img, T, sc)
    return img

if __name__ == "__main__":
    if len(sys.argv) > 1 and sys.argv[1] == "test":
        os.makedirs("prev", exist_ok=True)
        for T in map(float, sys.argv[2:]): frame(T).save(f"prev/f_{T:05.1f}.png")
        print("TOTAL", TOTAL); sys.exit()
    write_srt("subtitulos_5_ideas.srt")
    json.dump(dict(total=TOTAL, tl=[(s["id"], s["vstart"]) for s in TL]), open("voz/timeline.json", "w"))
    p = subprocess.Popen(["ffmpeg", "-y", "-loglevel", "error", "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", f"{W}x{H}",
                          "-r", str(FPS), "-i", "-", "-c:v", "libx264", "-preset", "veryfast", "-crf", "18",
                          "-pix_fmt", "yuv420p", "video_only.mp4"], stdin=subprocess.PIPE)
    n = int(TOTAL * FPS)
    for i in range(n):
        p.stdin.write(frame(i / FPS).tobytes())
        if i % 300 == 0: print(f"{i}/{n}", flush=True)
    p.stdin.close(); p.wait(); print("ok", TOTAL)
