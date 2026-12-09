# Render del vídeo "Diana y Calisto" (16:9, 1920x1080, 30 fps).
# Uso: python3 render.py video        -> video_only.mp4
#      python3 render.py frames t1 t2 -> previews/frame_<t>.png
import sys, os, math, subprocess
import numpy as np
from multiprocessing import Pool
from PIL import Image, ImageDraw, ImageFilter, ImageFont

HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
from script_data import SCENES, total, caption_timeline, shot_timeline

W, H, FPS = 1920, 1080, 30
FONTS = os.environ.get("FONT_DIR", os.path.join(HERE, "assets", "fonts"))
def font(name, size): return ImageFont.truetype(os.path.join(FONTS, name), size)
F_TITLE = font("playfair-display-latin-800-normal.woff", 150)
F_TITLE_S = font("playfair-display-latin-800-normal.woff", 96)
F_ITAL = font("playfair-display-latin-400-italic.woff", 54)
F_CAP = font("playfair-display-latin-700-normal.woff", 52)
F_DATA = font("playfair-display-latin-700-normal.woff", 70)
F_SMALL = font("playfair-display-latin-400-italic.woff", 38)
BEIGE = (224, 214, 204); MAROON = (74, 15, 15); GOLD = (232, 196, 110); CREAM = (250, 242, 228)

PAINT = Image.open(os.path.join(HERE, "assets", "rubens.jpg")).convert("RGB")
PW, PH = PAINT.size

def ease(x): x = min(max(x, 0), 1); return x * x * (3 - 2 * x)
def lerp(a, b, x): return a + (b - a) * x

# ---------------------------------------------------------------- painting camera
# Encuadres en coordenadas normalizadas del cuadro: (centro_x, centro_y, ancho_visible)
CROPS = {
    "p_wide":          ((0.50, 0.50, 1.00), (0.50, 0.50, 0.86)),
    "p_wide_slow":     ((0.50, 0.50, 0.80), (0.50, 0.50, 1.00)),
    "p_nymphs":        ((0.62, 0.42, 0.62), (0.55, 0.45, 0.70)),
    "p_diana":         ((0.25, 0.42, 0.62), (0.22, 0.40, 0.55)),
    "p_left_trees":    ((0.20, 0.30, 0.60), (0.28, 0.35, 0.66)),
    "p_fountain":      ((0.52, 0.30, 0.58), (0.52, 0.42, 0.70)),
    "p_callisto":      ((0.66, 0.42, 0.66), (0.66, 0.38, 0.56)),
    "p_callisto_close":((0.66, 0.36, 0.56), (0.66, 0.32, 0.46)),
    "p_diana_close":   ((0.22, 0.36, 0.55), (0.20, 0.32, 0.46)),
    "p_pan":           ((0.30, 0.50, 0.66), (0.70, 0.50, 0.66)),
    "p_fountain_top":  ((0.55, 0.30, 0.62), (0.55, 0.22, 0.55)),
    "p_dog":           ((0.20, 0.30, 0.62), (0.15, 0.25, 0.55)),
    "p_floor":         ((0.28, 0.80, 0.56), (0.72, 0.80, 0.56)),
    "p_diag":          ((0.40, 0.50, 0.80), (0.60, 0.50, 0.72)),
    "p_red":           ((0.25, 0.72, 0.60), (0.22, 0.76, 0.55)),
    "p_blue":          ((0.45, 0.46, 0.62), (0.45, 0.42, 0.55)),
}
MIN_VW = 0.0 if PW >= 2400 else 0.55   # con la imagen de baja resolución no se hace zoom extremo

def paint_view(cx, cy, vw):
    vw = max(vw, MIN_VW)
    aw = vw * PW; ah = aw * H / W
    if ah > PH: ah = PH; aw = ah * W / H
    x0 = min(max(cx * PW - aw / 2, 0), PW - aw); y0 = min(max(cy * PH - ah / 2, 0), PH - ah)
    return PAINT.resize((W, H), Image.BICUBIC, box=(x0, y0, x0 + aw, y0 + ah), reducing_gap=2.0)

VIG = None
def vignette(img, k=0.55):
    global VIG
    if VIG is None:
        yy, xx = np.mgrid[0:H, 0:W]
        d = np.sqrt(((xx - W / 2) / (W / 2)) ** 2 + ((yy - H / 2) / (H / 2)) ** 2)
        VIG = np.clip(1 - (d - 0.55) * 0.6, 0.35, 1)[..., None]
    a = np.asarray(img, float)
    return Image.fromarray(np.clip(a * (1 - k + k * VIG), 0, 255).astype(np.uint8))

def text_c(d, xy, s, f, fill, anchor="mm", **kw): d.text(xy, s, font=f, fill=fill, anchor=anchor, **kw)

# ---------------------------------------------------------------- stars
STARS_UMA = [("Dubhe", 11.062, 61.75), ("Merak", 11.031, 56.38), ("Phecda", 11.897, 53.69),
             ("Megrez", 12.257, 57.03), ("Alioth", 12.900, 55.96), ("Mizar", 13.399, 54.93),
             ("Alkaid", 13.792, 49.31)]
LINES = [(0, 1), (1, 2), (2, 3), (3, 0), (3, 4), (4, 5), (5, 6)]
rngs = np.random.default_rng(5)
FIELD = [(rngs.uniform(0, 24), np.degrees(np.arcsin(rngs.uniform(-0.9, 1))), rngs.uniform(0.2, 1)) for _ in range(2200)]

def proj(ra, dec, rot, cx, cy, scale):
    r = (90 - dec) * scale; a = math.radians(ra * 15 + rot)
    return cx + r * math.sin(a), cy - r * math.cos(a)

def sky(t, rot, cx, cy, scale, lines_p=0.0, label_p=0.0, horizon=None, trails=0.0):
    a = np.zeros((H, W, 3)); yy = np.linspace(0, 1, H)[:, None, None]
    a += np.array([4, 8, 22]) + np.array([14, 26, 50]) * yy
    img = Image.fromarray(a.astype(np.uint8)); d = ImageDraw.Draw(img)
    for ra, dec, m in FIELD:
        x, y = proj(ra, dec, rot, cx, cy, scale)
        if -5 < x < W + 5 and -5 < y < H + 5:
            tw = 0.75 + 0.25 * math.sin(t * 3 + ra * 7)
            c = int(90 + 150 * m * tw); r = 1 + m * 1.4
            d.ellipse([x - r, y - r, x + r, y + r], fill=(c, c, min(255, c + 20)))
    px, py = proj(2.53, 89.26, rot, cx, cy, scale)
    pts = [proj(ra, dec, rot, cx, cy, scale) for _n, ra, dec in STARS_UMA]
    if lines_p > 0:
        segs = len(LINES) * lines_p
        for k, (i, j) in enumerate(LINES):
            f = min(1, max(0, segs - k))
            if f <= 0: break
            x0, y0 = pts[i]; x1, y1 = pts[j]
            d.line([x0, y0, lerp(x0, x1, f), lerp(y0, y1, f)], fill=(232, 196, 110), width=3)
    glow = Image.new("RGB", (W, H)); dg = ImageDraw.Draw(glow)
    for (x, y) in pts + [(px, py)]:
        dg.ellipse([x - 16, y - 16, x + 16, y + 16], fill=(200, 210, 255))
    img = Image.fromarray(np.clip(np.asarray(img, float) + np.asarray(glow.filter(ImageFilter.GaussianBlur(14)), float) * 0.8, 0, 255).astype(np.uint8))
    d = ImageDraw.Draw(img)
    for j, (x, y) in enumerate(pts + [(px, py)]):
        L = 14 + 10 * (0.5 + 0.5 * math.sin(t * 2.5 + j * 1.7))
        d.line([x - L, y, x + L, y], fill=(200, 215, 255), width=2); d.line([x, y - L, x, y + L], fill=(200, 215, 255), width=2)
        d.ellipse([x - 5, y - 5, x + 5, y + 5], fill=(255, 255, 255))
    if label_p > 0:
        al = int(255 * label_p)
        lay = Image.new("RGBA", (W, H), (0, 0, 0, 0)); dl = ImageDraw.Draw(lay)
        mx = sum(p[0] for p in pts) / 7; my = sum(p[1] for p in pts) / 7
        dx, dy = mx - px, my - py; nn = math.hypot(dx, dy) or 1
        lx, ly = mx + dx / nn * 330, my + dy / nn * 260
        lx = min(max(lx, 260), W - 260); ly = min(max(ly, 60), H - 230)
        text_c(dl, (lx, ly), "OSA MAYOR", F_DATA, GOLD + (al,))
        text_c(dl, (px, py - 40), "Estrella Polar", F_SMALL, CREAM + (al,))
        img.paste(lay, (0, 0), lay)
    if horizon is not None:
        d = ImageDraw.Draw(img)
        for k in range(H - horizon):
            y = horizon + k; f = k / (H - horizon)
            d.line([0, y, W, y], fill=(int(8 + 20 * f), int(20 + 30 * f), int(40 + 40 * f)))
        # reflejo
        for i in range(60):
            x = W / 2 + rngs.normal(0, 300); y = horizon + 10 + i * (H - horizon) / 60
            d.line([x - 40, y, x + 40, y], fill=(60, 80, 120), width=2)
    return img

# ---------------------------------------------------------------- bear & forest
def forest_night(moon=True, seed=2):
    r = np.random.default_rng(seed)
    a = np.zeros((H, W, 3)); yy = np.linspace(0, 1, H)[:, None, None]
    a += np.array([10, 16, 30]) + np.array([30, 40, 50]) * yy
    img = Image.fromarray(a.astype(np.uint8))
    if moon:
        m = Image.new("RGB", (W, H)); dm = ImageDraw.Draw(m); dm.ellipse([1450, 140, 1600, 290], fill=(240, 235, 210))
        img = Image.fromarray(np.clip(np.asarray(img, float) + np.asarray(m.filter(ImageFilter.GaussianBlur(60)), float) * 0.8 + np.asarray(m, float), 0, 255).astype(np.uint8))
    mist = Image.new("RGB", (W, H)); dmi = ImageDraw.Draw(mist); dmi.ellipse([500, 620, 1700, 1080], fill=(70, 80, 95))
    img = Image.fromarray(np.clip(np.asarray(img, float) + np.asarray(mist.filter(ImageFilter.GaussianBlur(120)), float) * 0.9, 0, 255).astype(np.uint8))
    d = ImageDraw.Draw(img)
    for layer, col in enumerate([(22, 34, 34), (12, 20, 20)][:1]):
        for x in np.sort(r.uniform(-100, W + 100, 14)):
            h = r.uniform(500, 850) * (1 + layer * 0.25); base = 900 + layer * 80
            for i in range(6):
                y0 = base - h * i / 6; ww = h * 0.38 * (1 - i / 7)
                d.polygon([(x - ww / 2, y0), (x + ww / 2, y0), (x, y0 - h * 0.3)], fill=col)
        d.rectangle([0, 980 + layer * 80, W, H], fill=col)
    return img

def bear(d, x, y, s, col):
    e = lambda cx, cy, rx, ry: d.ellipse([x + (cx - rx) * s, y + (cy - ry) * s, x + (cx + rx) * s, y + (cy + ry) * s], fill=col)
    e(0, 0, 170, 95)                      # cuerpo
    e(-60, -40, 110, 75)                  # joroba
    for lx in (-120, -50, 70, 130):       # patas
        d.rounded_rectangle([x + (lx - 28) * s, y + 20 * s, x + (lx + 28) * s, y + 150 * s], 14 * s, fill=col)
    e(195, -20, 70, 55)                   # cabeza
    e(255, 5, 40, 28)                     # hocico
    e(175, -70, 20, 20)                   # oreja

# ---------------------------------------------------------------- cards
def card_bg():
    a = np.full((H, W, 3), BEIGE, float)
    n = np.random.default_rng(1).normal(0, 4, (H, W, 1)); return Image.fromarray(np.clip(a + n, 0, 255).astype(np.uint8))
CARD = None

def shot(name, t, p):
    """p = progreso 0..1 dentro del plano."""
    global CARD
    if name in CROPS:
        (a, b) = CROPS[name]; x = ease(p)
        return vignette(paint_view(*[lerp(a[i], b[i], x) for i in range(3)]), 0.45)
    if name == "forest_title":
        img = paint_view(0.5, 0.5, lerp(0.55, 0.45, p)).filter(ImageFilter.GaussianBlur(lerp(14, 6, p)))
        img = Image.fromarray((np.asarray(img, float) * 0.45).astype(np.uint8)); d = ImageDraw.Draw(img)
        al = int(255 * ease(p * 3))
        lay = Image.new("RGBA", (W, H)); dl = ImageDraw.Draw(lay)
        text_c(dl, (W / 2, H / 2 - 70), "DIANA Y CALISTO", F_TITLE, CREAM + (al,))
        # barrido de luz sobre el título
        sx = lerp(-400, W + 400, (p * 1.6) % 1.0)
        band = Image.new("L", (W, H)); db = ImageDraw.Draw(band)
        db.polygon([(sx - 60, 0), (sx + 60, 0), (sx - 140, H), (sx - 260, H)], fill=255)
        band = band.filter(ImageFilter.GaussianBlur(30))
        shine = Image.new("RGBA", (W, H), (255, 240, 200, 0)); shine.putalpha(Image.fromarray((np.asarray(band, np.float32) * np.asarray(lay.split()[3], np.float32) / 255 * 0.9).astype(np.uint8)))
        text_c(dl, (W / 2, H / 2 + 60), "Pedro Pablo Rubens · hacia 1635 · Museo del Prado", F_ITAL, GOLD + (al,))
        img.paste(lay, (0, 0), lay); img.paste(shine, (0, 0), shine); return vignette(img)
    if name == "card_jupiter":
        img = Image.fromarray(np.clip(np.zeros((H, W, 3)) + np.array([20, 16, 30]), 0, 255).astype(np.uint8))
        if CARD is None: pass
        flash = max(0, 1 - abs(p - 0.25) * 8)
        lay = Image.new("RGB", (W, H)); dl = ImageDraw.Draw(lay)
        bolt = [(990, 100), (880, 460), (970, 460), (900, 850), (1100, 390), (1000, 390), (1090, 100)]
        dl.polygon(bolt, fill=(255, 230, 150))
        a = np.asarray(img, float) + np.asarray(lay.filter(ImageFilter.GaussianBlur(30)), float) * (0.6 + flash) + np.asarray(lay, float) * 0.9
        a += flash * 120
        img = Image.fromarray(np.clip(a, 0, 255).astype(np.uint8)); d = ImageDraw.Draw(img)
        text_c(d, (W * 0.22, H / 2), "JÚPITER", F_TITLE_S, GOLD)
        text_c(d, (W * 0.78, H / 2), "disfrazado", F_ITAL, CREAM)
        text_c(d, (W * 0.78, H / 2 + 70), "de Diana", F_ITAL, CREAM)
        return vignette(img)
    if name == "card_titian":
        if CARD is None: CARD = card_bg()
        img = CARD.copy(); d = ImageDraw.Draw(img)
        cols = [(W * 0.25, "TIZIANO", "1556 – 1559", "para Felipe II"), (W * 0.75, "RUBENS", "hacia 1635", "para Felipe IV")]
        for k, (x, a1, a2, a3) in enumerate(cols):
            al = ease((p - 0.05 - k * 0.35) * 5)
            if al <= 0: continue
            lay = Image.new("RGBA", (W, H)); dl = ImageDraw.Draw(lay); A = int(255 * al)
            text_c(dl, (x, 330), a1, F_TITLE_S, MAROON + (A,)); text_c(dl, (x, 470), a2, F_DATA, MAROON + (A,))
            text_c(dl, (x, 560), a3, F_ITAL, (110, 60, 50, A))
            if k == 1:
                th = paint_view(0.5, 0.5, 1.0).resize((400, 225), Image.LANCZOS).convert("RGBA"); th.putalpha(A)
                lay.paste(th, (int(x - 200), 610), th)
            img.paste(lay, (0, 0), lay)
        al = ease((p - 0.3) * 4)
        if al > 0:
            lay = Image.new("RGBA", (W, H)); dl = ImageDraw.Draw(lay); A = int(255 * al)
            x0, x1 = W * 0.40, lerp(W * 0.40, W * 0.60, al)
            dl.line([x0, 470, x1, 470], fill=MAROON + (A,), width=4)
            dl.polygon([(x1, 456), (x1 + 26, 470), (x1, 484)], fill=MAROON + (A,))
            text_c(dl, (W / 2, 420), "casi 80 años", F_SMALL, (110, 60, 50, A))
            img.paste(lay, (0, 0), lay)
        return img
    if name == "card_chain":
        if CARD is None: CARD = card_bg()
        img = CARD.copy(); d = ImageDraw.Draw(img)
        items = [("OVIDIO", "Metamorfosis", "siglo I"), ("DANTE", "Divina Comedia", "siglo XIV"),
                 ("TIZIANO", "pintura", "siglo XVI"), ("RUBENS", "pintura", "siglo XVII")]
        xs = [W * (0.14 + 0.24 * k) for k in range(4)]
        for k, (a1, a2, a3) in enumerate(items):
            al = ease((p - k * 0.2) * 5)
            if al <= 0: continue
            lay = Image.new("RGBA", (W, H)); dl = ImageDraw.Draw(lay); A = int(255 * al); x = xs[k]
            dl.ellipse([x - 14, 520 - 14, x + 14, 520 + 14], fill=MAROON + (A,))
            if k > 0:
                dl.line([xs[k - 1] + 20, 520, lerp(xs[k - 1] + 20, x - 20, al), 520], fill=MAROON + (A,), width=3)
            text_c(dl, (x, 420), a1, F_DATA, MAROON + (A,))
            text_c(dl, (x, 600), a2, F_ITAL, (110, 60, 50, A)); text_c(dl, (x, 670), a3, F_SMALL, (110, 60, 50, A))
            img.paste(lay, (0, 0), lay)
        text_c(d, (W / 2, 200), "UN MITO QUE VIAJA", F_TITLE_S, MAROON)
        return img
    if name in ("card_data", "end_card"):
        if CARD is None: CARD = card_bg()
        img = CARD.copy(); d = ImageDraw.Draw(img)
        if name == "card_data":
            text_c(d, (W / 2, 190), "LA OBRA", F_TITLE_S, MAROON)
            rows = [("hacia 1635", "encargo del rey Felipe IV"), ("202,6 × 325,5 cm", "óleo sobre lienzo"), ("Museo del Prado", "Madrid · nº de catálogo P001671")]
            for k, (big, small) in enumerate(rows):
                al = ease((p - 0.08 - k * 0.12) * 5)
                if al <= 0: continue
                lay = Image.new("RGBA", (W, H)); dl = ImageDraw.Draw(lay); y = 370 + k * 180 + (1 - al) * 30
                text_c(dl, (W / 2, y), big, F_DATA, MAROON + (int(255 * al),))
                text_c(dl, (W / 2, y + 70), small, F_SMALL, (110, 60, 50, int(255 * al)))
                img.paste(lay, (0, 0), lay)
            d.line([W / 2 - 200, 280, W / 2 + 200, 280], fill=MAROON, width=2)
        else:
            thumb = paint_view(0.5, 0.5, 1.0).resize((800, 450), Image.LANCZOS)
            img.paste(thumb, (W - 800 - 140, (H - 450) // 2))
            text_c(d, (140, 380), "¿Fue justa", F_TITLE_S, MAROON, anchor="lm")
            text_c(d, (140, 500), "Diana?", F_TITLE_S, MAROON, anchor="lm")
            text_c(d, (140, 620), "Diana y Calisto · Rubens", F_ITAL, (110, 60, 50), anchor="lm")
            d.line([140, 700, 600, 700], fill=MAROON, width=2)
        return img
    if name in ("bear", "hunt"):
        img = forest_night(); d = ImageDraw.Draw(img)
        if name == "bear":
            bx = lerp(1300, 1050, ease(p)); bear(d, bx, 700, 1.25, (6, 8, 10))
        else:
            bear(d, 1250, 720, 1.1, (6, 8, 10))
            # Arcas: arco y flecha tensados (silueta) a la izquierda
            hx = 380
            d.ellipse([hx - 35, 520, hx + 35, 590], fill=(6, 8, 10))
            d.polygon([(hx - 45, 590), (hx + 45, 590), (hx + 30, 800), (hx - 30, 800)], fill=(6, 8, 10))
            d.line([hx - 20, 800, hx - 50, 980], fill=(6, 8, 10), width=28); d.line([hx + 20, 800, hx + 50, 980], fill=(6, 8, 10), width=28)
            d.line([hx + 30, 620, hx + 150, 640], fill=(6, 8, 10), width=22)
            d.arc([hx + 100, 470, hx + 220, 810], -80, 80, fill=(6, 8, 10), width=10)
            d.line([hx + 210, 475, hx + 120, 640, hx + 210, 805], fill=(150, 150, 150), width=2)
            ax = lerp(hx + 120, hx + 380, ease(max(0, p - 0.6) * 2.5))
            d.line([ax, 640, ax + 230, 640], fill=(200, 190, 170), width=5)
            d.polygon([(ax + 230, 628), (ax + 265, 640), (ax + 230, 652)], fill=(200, 190, 170))
        return vignette(img)
    if name == "stars":
        return sky(t, 20 + p * 6, W / 2, -200, 34, lines_p=0, label_p=0)
    if name == "ursa":
        return sky(t, 26 + p * 6, W * 0.62, 120, 26, lines_p=ease(p * 1.6), label_p=ease((p - 0.5) * 3))
    if name == "ursa_spin":
        return sky(t, 32 + p * 90, W / 2, H * 0.44, 8, lines_p=1, label_p=1)
    if name == "sea":
        return sky(t, 122 + p * 70, W / 2, 400, 7, lines_p=1, label_p=1, horizon=880)
    raise ValueError(name)

# ---------------------------------------------------------------- captions
CAPS = caption_timeline(); SHOTS = shot_timeline()

def draw_caption(img, t):
    cur = [c for c in CAPS if c[0] <= t < c[1]]
    if not cur: return img
    a, b, txt = cur[-1]
    al = min(1, (t - a) / 0.2, (b - t) / 0.2)
    parts = []; hl = False
    for k, s in enumerate(txt.split("*")):
        if s: parts.append((s, hl))
        hl = not hl
    widths = [F_CAP.getlength(s) for s, _ in parts]; tw = sum(widths)
    lay = Image.new("RGBA", (W, H), (0, 0, 0, 0)); d = ImageDraw.Draw(lay)
    y = H - 110
    d.rounded_rectangle([W / 2 - tw / 2 - 34, y - 46, W / 2 + tw / 2 + 34, y + 40], 18, fill=(0, 0, 0, int(150 * al)))
    x = W / 2 - tw / 2
    for (s, h), w in zip(parts, widths):
        d.text((x, y), s, font=F_CAP, fill=(GOLD if h else (255, 255, 255)) + (int(255 * al),), anchor="lm"); x += w
    img = img.convert("RGB"); img.paste(lay, (0, 0), lay); return img

# ---------------------------------------------------------------- efectos visuales
from script_data import timings as _timings
SCENE_STARTS = [a for (a, b, v0, d) in _timings()][1:]
_fr = np.random.default_rng(9)
def _sprite(r, soft=0.55):
    yy, xx = np.mgrid[-r:r + 1, -r:r + 1]; d = np.sqrt(xx ** 2 + yy ** 2) / r
    return np.clip(1 - d, 0, 1) ** (1 / soft) * (0.75 + 0.25 * (d > 0.8))
SPRITES = {r: _sprite(r) for r in (3, 5, 8, 12, 18, 26)}
DUST = [dict(x=_fr.uniform(0, W), y=_fr.uniform(0, H), vx=_fr.uniform(-14, 14), vy=_fr.uniform(-30, -6),
             r=int(_fr.choice(list(SPRITES), p=[.3, .25, .2, .12, .08, .05])), ph=_fr.uniform(0, 6.28),
             a=_fr.uniform(0.25, 0.8)) for _ in range(70)]
GRAIN = [(_fr.normal(0, 1, (H // 2, W // 2)) * 6).astype(np.float32) for _ in range(6)]

def add_particles(a, t, color, n=70, gain=1.0, fireflies=False):
    col = np.array(color, np.float32)
    for q in DUST[:n]:
        x = (q["x"] + q["vx"] * t + 40 * np.sin(t * 0.5 + q["ph"])) % (W + 60) - 30
        y = (q["y"] + q["vy"] * t) % (H + 60) - 30
        tw = 0.5 + 0.5 * np.sin(t * (3.5 if fireflies else 1.3) + q["ph"] * 3)
        if fireflies: tw = tw ** 3
        sp = SPRITES[q["r"]]; r = q["r"]; x0, y0 = int(x) - r, int(y) - r
        xa, ya = max(x0, 0), max(y0, 0); xb, yb = min(x0 + 2 * r + 1, W), min(y0 + 2 * r + 1, H)
        if xa >= xb or ya >= yb: continue
        s_ = sp[ya - y0:yb - y0, xa - x0:xb - x0, None]
        a[ya:yb, xa:xb] += s_ * col * q["a"] * tw * gain

def light_leak(a, t, strength=0.22):
    yy, xx = np.mgrid[0:27, 0:48] / np.array([27, 48])[:, None, None]
    f = np.zeros((27, 48, 3), np.float32)
    for k, (c, sp) in enumerate([((255, 170, 80), 0.07), ((255, 120, 60), 0.05), ((255, 225, 160), 0.09)]):
        cx = 0.5 + 0.55 * np.sin(t * sp * 6.28 + k * 2.1); cy = 0.3 + 0.35 * np.cos(t * sp * 4 + k)
        g = np.exp(-(((xx - cx) * 1.7) ** 2 + (yy - cy) ** 2) / 0.09)
        f += g[..., None] * np.array(c, np.float32)
    big = np.asarray(Image.fromarray(np.clip(f, 0, 255).astype(np.uint8)).resize((W, H), Image.BICUBIC), np.float32)
    a += big * strength * (0.75 + 0.25 * np.sin(t * 0.9))

def shooting_star(a, t, period=4.5):
    k = int(t // period); ph = (t % period) / 1.1
    if ph > 1: return
    r = np.random.default_rng(100 + k)
    x0, y0 = r.uniform(200, W - 300), r.uniform(60, 500); ang = r.uniform(0.25, 0.6); L = 900
    hx, hy = x0 + L * ph * np.cos(ang), y0 + L * ph * np.sin(ang)
    lay = Image.new("L", (W, H)); d = ImageDraw.Draw(lay)
    for i in range(12):
        f0 = i / 12; tx, ty = hx - 260 * f0 * np.cos(ang), hy - 260 * f0 * np.sin(ang)
        tx1, ty1 = hx - 260 * (f0 + 1 / 12) * np.cos(ang), hy - 260 * (f0 + 1 / 12) * np.sin(ang)
        d.line([tx, ty, tx1, ty1], fill=int(255 * (1 - f0) * (1 - ph * 0.6)), width=3)
    m = np.asarray(lay.filter(ImageFilter.GaussianBlur(1.2)), np.float32)[..., None] / 255
    a += m * np.array([255, 245, 225], np.float32)

def fx(img, t, name, p):
    a = np.asarray(img, np.float32)
    painting = name.startswith("p_") or name == "forest_title"
    if painting:
        light_leak(a, t, 0.28); add_particles(a, t, (255, 215, 150), 70, 1.5)
    elif name in ("bear", "hunt"):
        add_particles(a, t, (200, 255, 120), 40, 1.3, fireflies=True)
    elif name in ("stars", "ursa", "ursa_spin", "sea"):
        shooting_star(a, t)
    elif name.startswith("card") or name == "end_card":
        add_particles(a, t, (180, 120, 60), 30, 0.35)
    # destello suave al empezar cada escena
    for s0 in SCENE_STARTS:
        dt = t - s0
        if 0 <= dt < 0.45:
            a += (1 - dt / 0.45) ** 2 * 85
    g = GRAIN[int(t * 24) % len(GRAIN)]
    a += np.repeat(np.repeat(g, 2, 0), 2, 1)[..., None]
    return Image.fromarray(np.clip(a, 0, 255).astype(np.uint8))

def punch(img, x, amt=0.05):
    """zoom de entrada: empieza un poco más cerca y se abre."""
    z = 1 + amt * (1 - ease(x))
    if z <= 1.0005: return img
    w, h = W / z, H / z; x0, y0 = (W - w) / 2, (H - h) / 2
    return img.resize((W, H), Image.BILINEAR, box=(x0, y0, x0 + w, y0 + h))

def frame(t):
    TOT = total()
    for k, (a, b, name) in enumerate(SHOTS):
        if a <= t < b or k == len(SHOTS) - 1: break
    p = (t - a) / (b - a)
    img = shot(name, t, p)
    if t - a < 0.8: img = punch(img, (t - a) / 0.8)
    # fundido cruzado corto entre planos
    XF = 0.35
    if k > 0 and t - a < XF:
        pa, pb, pn = SHOTS[k - 1]
        prev = shot(pn, t, (t - pa) / (pb - pa))
        img = Image.blend(prev, img, ease((t - a) / XF))
    if t < 0.5: img = Image.blend(Image.new("RGB", (W, H)), img, t / 0.5)
    if TOT - t < 1.0: img = Image.blend(Image.new("RGB", (W, H)), img, max(0, (TOT - t) / 1.0))
    return fx(img, t, name, p)

def render_range(args):
    i0, i1, path = args
    p = subprocess.Popen(["ffmpeg", "-y", "-loglevel", "error", "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", f"{W}x{H}",
                          "-r", str(FPS), "-i", "-", "-c:v", "libx264", "-preset", "medium", "-crf", "18", "-pix_fmt", "yuv420p", path],
                         stdin=subprocess.PIPE)
    for i in range(i0, i1):
        p.stdin.write(frame(i / FPS).tobytes())
    p.stdin.close(); p.wait(); return path

if __name__ == "__main__":
    if sys.argv[1] == "frames":
        os.makedirs(os.path.join(HERE, "previews"), exist_ok=True)
        for s in sys.argv[2:]:
            frame(float(s)).save(os.path.join(HERE, "previews", f"frame_{float(s):05.1f}.png"))
    else:
        n = int(total() * FPS); parts = 4; step = math.ceil(n / parts)
        jobs = [(k * step, min(n, (k + 1) * step), os.path.join(HERE, f"part_{k}.mp4")) for k in range(parts)]
        with Pool(parts) as pool: paths = pool.map(render_range, jobs)
        with open(os.path.join(HERE, "list.txt"), "w") as f:
            for pth in paths: f.write(f"file '{pth}'\n")
        subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-f", "concat", "-safe", "0", "-i", os.path.join(HERE, "list.txt"),
                        "-c", "copy", os.path.join(HERE, "video_only.mp4")], check=True)
        for pth in paths: os.remove(pth)
        os.remove(os.path.join(HERE, "list.txt"))
