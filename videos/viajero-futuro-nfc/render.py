# Render de «VENGO DEL FUTURO» (9:16, 1080x1920, 30 fps)
# Uso:  python3 render.py stills 1.0 5.2 ...  |  python3 render.py video 0 1 ...  |  python3 render.py portada
import sys, math, os, subprocess, json
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
import nfc_common as C
from nfc_common import (W, H, FPS, BW, BH, font, clamp01, ease, ease_out, ease_in, back_out, to_img, arr, over, glow_add,
                        photo, cam, draw_card, draw_phone, ripple, rgb_split, nfc_icon, star, rrect_mask, hud, particles, glitch)
from characters import draw_char
from script_data import SHOTS, TITLES, TOTAL, SPEAKER, LABELS

CYAN = (60, 235, 255); MAG = (255, 60, 200); WHITE = (255, 255, 255); YEL = (255, 225, 60); RED = (255, 60, 70); DARK = (6, 10, 24)
F_BLACK = C.F_BLACK; F_BOLD = C.F_BOLD; F_MONO = C.F_MONO
rng = np.random.default_rng(12)

# ------------------------------------------------------------------ la etiqueta NFC (pegatina redonda) en lugar de la tarjeta
TS = 600
def make_tag():
    img = Image.new("RGBA", (TS, TS), (0, 0, 0, 0)); d = ImageDraw.Draw(img)
    yy, xx = np.mgrid[0:TS, 0:TS].astype(np.float32)
    g = 245 - 25 * (yy / TS) - 10 * (xx / TS)
    base = to_img(np.stack([g, g, g + 4], 2)).convert("RGBA")
    mask = Image.new("L", (TS, TS), 0); ImageDraw.Draw(mask).ellipse([4, 4, TS - 5, TS - 5], fill=255)
    img.paste(base, (0, 0), mask); d = ImageDraw.Draw(img)
    d.ellipse([4, 4, TS - 5, TS - 5], outline=(200, 205, 215, 255), width=6)
    d.ellipse([40, 40, TS - 41, TS - 41], outline=(30, 140, 220, 255), width=10)
    nfc_icon(d, TS / 2 - 20, TS / 2 - 40, 170, (20, 30, 50, 255))
    d.text((TS / 2, TS / 2 + 150), "NFC", font=font(F_BLACK, 90), fill=(20, 30, 50, 255), anchor="mm")
    return img
TAG = make_tag()
def tag_tex(sheen):
    t = TAG.copy()
    yy, xx = np.mgrid[0:TS, 0:TS].astype(np.float32)
    u = (xx / TS + yy / TS * 0.45) / 1.45
    band = np.exp(-((u - sheen) / 0.07) ** 2) * 60
    a = np.asarray(t, np.float32).copy(); a[..., :3] = np.clip(a[..., :3] + band[..., None], 0, 255)
    return Image.fromarray(a.astype(np.uint8), "RGBA")
C.card_tex = tag_tex; C.CW = TS; C.CH = TS
def draw_tag(img, cx, cy, scale, rx, ry, rz, sheen=0.5, glow=0.8, shadow=True, reflect=False):
    return draw_card(img, cx, cy, scale, rx, ry, rz, sheen, glow, shadow, reflect)

# ------------------------------------------------------------------ pantallas del móvil (ejemplos genéricos de un negocio)
PW, PH = 520 - 36, 1060 - 36
def phone_screen(state, p, t):
    s = Image.new("RGB", (PW, PH), (245, 246, 250)); d = ImageDraw.Draw(s)
    fb = font(F_BOLD, 34); fs = font(F_BOLD, 26)
    if state in ("home", "banner"):
        a = np.zeros((PH, PW, 3), np.float32) + np.linspace(0, 1, PH)[:, None, None] * np.array([30, 60, 90]) + np.array([8, 14, 40])
        s = to_img(a); d = ImageDraw.Draw(s)
        d.text((PW / 2, 210), "10:41", font=font(F_BOLD, 120), fill=WHITE, anchor="mm")
        if state == "banner":
            y = -150 + 230 * ease_out(p / 0.3)
            d.rounded_rectangle([18, y, PW - 18, y + 140], 34, fill=(250, 250, 252))
            nfc_icon(d, 80, y + 70, 40, (40, 110, 255))
            d.text((130, y + 48), "Etiqueta NFC", font=font(F_BOLD, 28), fill=(20, 20, 30), anchor="lm")
            d.text((130, y + 92), "Abrir enlace", font=font(F_BOLD, 26), fill=(90, 90, 100), anchor="lm")
        return s
    # barra superior común
    col = {"web": (40, 110, 255), "catalogo": (20, 150, 120), "promo": (230, 60, 90), "contacto": (120, 70, 220)}[state]
    d.rectangle([0, 0, PW, 160], fill=col)
    d.text((32, 100), {"web": "tunegocio.es", "catalogo": "Catálogo", "promo": "Promociones", "contacto": "Contacto"}[state], font=fb, fill=WHITE, anchor="lm")
    if state == "web":
        d.rounded_rectangle([30, 200, PW - 30, 520], 26, fill=(220, 228, 245))
        d.polygon([(60, 490), (180, 330), (270, 430), (340, 360), (PW - 60, 490)], fill=(150, 170, 210))
        d.ellipse([PW - 140, 230, PW - 80, 290], fill=(255, 210, 90))
        d.text((32, 580), "Bienvenido", font=font(F_BOLD, 44), fill=(20, 20, 30), anchor="lm")
        for k in range(4): d.rounded_rectangle([32, 640 + k * 50, PW - 32 - k * 50, 664 + k * 50], 10, fill=(215, 218, 228))
        d.rounded_rectangle([60, PH - 200, PW - 60, PH - 120], 40, fill=col); d.text((PW / 2, PH - 160), "Ver más", font=fs, fill=WHITE, anchor="mm")
    if state == "catalogo":
        for k in range(6):
            x = 30 + (k % 2) * (PW / 2 - 15); y = 190 + (k // 2) * 260
            d.rounded_rectangle([x, y, x + PW / 2 - 45, y + 240], 22, fill=WHITE, outline=(220, 222, 230), width=3)
            d.rounded_rectangle([x + 20, y + 20, x + PW / 2 - 65, y + 150], 16, fill=[(250, 200, 120), (140, 200, 240), (200, 160, 230)][k % 3])
            d.rounded_rectangle([x + 20, y + 170, x + 150, y + 190], 8, fill=(200, 202, 212))
            d.rounded_rectangle([x + 20, y + 205, x + 100, y + 222], 8, fill=col)
    if state == "promo":
        d.rounded_rectangle([30, 200, PW - 30, 600], 30, fill=col)
        d.text((PW / 2, 330), "PROMO", font=font(F_BLACK, 90), fill=WHITE, anchor="mm")
        d.text((PW / 2, 450), "de la semana", font=font(F_BOLD, 40), fill=WHITE, anchor="mm")
        for k in range(3): d.rounded_rectangle([32, 650 + k * 60, PW - 32 - k * 60, 680 + k * 60], 12, fill=(215, 218, 228))
        d.text((PW / 2, PH - 120), "(ejemplo)", font=fs, fill=(150, 150, 160), anchor="mm")
    if state == "contacto":
        d.ellipse([PW / 2 - 90, 200, PW / 2 + 90, 380], fill=(220, 215, 240)); nfc_icon(d, PW / 2 - 10, 290, 70, col)
        for k, lab in enumerate(["Llamar", "WhatsApp", "Cómo llegar", "Horario"]):
            y = 440 + k * 120
            d.rounded_rectangle([40, y, PW - 40, y + 95], 30, fill=WHITE, outline=col, width=4)
            d.text((PW / 2, y + 47), lab, font=fb, fill=col, anchor="mm")
    return s
C.phone_screen = phone_screen

# ------------------------------------------------------------------ fondos
def grad(c1, c2, w=BW, h=BH):
    y = np.linspace(0, 1, h)[:, None, None]
    return np.broadcast_to(np.array(c1, np.float32) + (np.array(c2, np.float32) - np.array(c1, np.float32)) * y, (h, w, 3)).copy()

def bg_tienda():
    img = to_img(grad((225, 205, 175), (190, 165, 135))); d = ImageDraw.Draw(img)
    # escaparate con la calle real de Melilla
    win = photo("escaparate").resize((640, 900), Image.LANCZOS, box=(200, 500, 1100, 1766))
    img.paste(win, (60, 330)); d.rectangle([60, 330, 700, 1230], outline=(70, 50, 35), width=26)
    d.line([380, 330, 380, 1230], fill=(70, 50, 35), width=16)
    refl = Image.new("RGBA", (640, 900), (0, 0, 0, 0)); ImageDraw.Draw(refl).polygon([(60, 0), (230, 0), (0, 600), (0, 300)], fill=(255, 255, 255, 50))
    img.paste(refl, (60, 330), refl)
    d.rounded_rectangle([170, 360, 380, 430], 14, fill=(30, 150, 90)); d.text((275, 395), "ABIERTO", font=font(F_BOLD, 40), fill=WHITE, anchor="mm")
    # estanterías con productos
    for r_ in range(4):
        y = 420 + r_ * 230
        d.rectangle([780, y + 170, BW, y + 190], fill=(110, 75, 45))
        for k in range(5):
            x = 800 + k * 100; hgt = 90 + (k * 31 + r_ * 17) % 70
            colr = [(220, 80, 60), (60, 140, 200), (240, 190, 60), (90, 170, 110), (170, 90, 170)][(k + r_) % 5]
            d.rounded_rectangle([x, y + 170 - hgt, x + 75, y + 170], 10, fill=colr)
    d.rectangle([0, 1380, BW, BH], fill=(120, 78, 45))                      # mostrador
    d.rectangle([0, 1380, BW, 1420], fill=(150, 100, 60))
    for k in range(10): d.line([0, 1460 + k * 85, BW, 1450 + k * 85], fill=(105, 68, 40), width=4)
    lamp = Image.new("RGB", (BW, BH)); ImageDraw.Draw(lamp).ellipse([300, -200, 1100, 500], fill=(255, 220, 160))
    return to_img(arr(img) + arr(lamp.filter(ImageFilter.GaussianBlur(170))) * 0.3)

def bg_futuro():
    a = grad((4, 6, 20), (20, 10, 40)); img = to_img(a); d = ImageDraw.Draw(img)
    for k in range(14):   # skyline 2050
        x = k * 100 - 20; h_ = 500 + (k * 137) % 700
        d.rectangle([x, 1500 - h_, x + 85, 1500], fill=(12, 16, 36))
        for j in range(0, h_ - 40, 60):
            for i in range(3):
                if (k + j + i) % 4: d.rectangle([x + 10 + i * 25, 1500 - h_ + 30 + j, x + 22 + i * 25, 1500 - h_ + 48 + j], fill=(60, 235, 255) if (k * j + i) % 3 else (255, 60, 200))
    return img

BG = {}
def bg(name):
    if name not in BG: BG[name] = {"tienda": bg_tienda, "futuro": bg_futuro}[name]()
    return BG[name]

ENV = {k: (np.load(os.path.join(HERE, "tmp", f"env_{k}.npy")) if os.path.exists(os.path.join(HERE, "tmp", f"env_{k}.npy")) else np.zeros(1)) for k in ("viajero", "lola", "narr")}
def mouth(who, t):
    e = ENV[who]; i = int(t * FPS)
    if i >= len(e): return 0.0
    return float(np.clip((e[i] - 0.12) * 1.3, 0, 1.0)) * (0.75 + 0.25 * math.sin(t * 37))

# ------------------------------------------------------------------ efectos
yy0, xx0 = np.mgrid[0:H, 0:W].astype(np.float32)
VIG = np.clip(1.2 - (((xx0 - W / 2) / (W * 0.62)) ** 2 + ((yy0 - H / 2) / (H * 0.6)) ** 2) * 0.6, 0.25, 1)[..., None]
GRAIN = [rng.standard_normal((H // 2, W // 2)).astype(np.float32) * 5 for _ in range(4)]
SCAN = ((np.arange(H) % 4) < 2).astype(np.float32)[:, None, None]

def grade(img):
    a = arr(img)
    lum = a.mean(2, keepdims=True) / 255
    a = a + (1 - lum) * np.array([-10, 6, 18]) + lum * np.array([14, 4, -12])     # teal & orange
    g = arr(img.resize((W // 4, H // 4), Image.BILINEAR).filter(ImageFilter.GaussianBlur(8)).resize((W, H), Image.BILINEAR))
    return a + np.clip(g - 140, 0, None) * 0.35

def beam(img, cx, p, t):
    """columna de teletransporte: p 0..1 (sube, destella y se apaga)"""
    k = math.sin(math.pi * clamp01(p)) if p < 1 else 0
    if k <= 0: return img
    lay = Image.new("RGBA", (W, H), (0, 0, 0, 0)); d = ImageDraw.Draw(lay)
    wdt = 120 + 140 * k + 20 * math.sin(t * 40)
    d.rectangle([cx - wdt, 0, cx + wdt, H], fill=CYAN + (int(120 * k),))
    d.rectangle([cx - wdt * 0.25, 0, cx + wdt * 0.25, H], fill=(230, 255, 255, int(220 * k)))
    for i in range(40):
        y = (H - ((t * 900 + i * 97) % H)); x = cx + (rng.random() - 0.5) * wdt * 2
        d.ellipse([x - 5, y - 5, x + 5, y + 5], fill=(220, 255, 255, int(255 * k)))
    lay = lay.filter(ImageFilter.GaussianBlur(18))
    return glow_add(over(img, lay), lay, 40, 1.0 * k)

def shockwave(img, cx, cy, p):
    if not 0 < p < 1: return img
    lay = Image.new("RGBA", (W, H), (0, 0, 0, 0)); d = ImageDraw.Draw(lay)
    r = 50 + p * 1100
    d.ellipse([cx - r, cy - r * 0.35, cx + r, cy + r * 0.35], outline=CYAN + (int(255 * (1 - p)),), width=int(30 * (1 - p) + 4))
    return glow_add(over(img, lay), lay, 20, 1.2)

def materialize(layer, p, t):
    """revela al personaje con barrido de escaneo + glitch"""
    if p >= 1: return layer
    a = np.asarray(layer).copy()
    cut = int(H * (1 - p))
    a[:cut, :, 3] = 0
    band = slice(max(0, cut - 6), min(H, cut + 6))
    a[band, :, :3] = np.array(CYAN, np.uint8);
    r = np.random.default_rng(int(t * 100))
    for _ in range(8):
        y = r.integers(cut, H - 30) if cut < H - 30 else H - 30; hgt = r.integers(6, 30)
        a[y:y + hgt] = np.roll(a[y:y + hgt], int(r.integers(-60, 60) * (1 - p)), axis=1)
    a[..., 3] = (a[..., 3] * (0.4 + 0.6 * p)).astype(np.uint8)
    return Image.fromarray(a, "RGBA")

def hologram(img, x0, y0, w, h, t, lines, col=RED, p=1.0):
    lay = Image.new("RGBA", (W, H), (0, 0, 0, 0)); d = ImageDraw.Draw(lay)
    hh = h * ease_out(p)
    d.rounded_rectangle([x0, y0 + h - hh, x0 + w, y0 + h], 24, fill=col + (60,), outline=col + (230,), width=6)
    if p > 0.6:
        yy_ = y0 + 290
        for i, (txt, sz) in enumerate(lines):
            if txt == "!":
                cx_, cy_ = x0 + w / 2, y0 + 140
                d.polygon([(cx_, cy_ - 100), (cx_ + 110, cy_ + 80), (cx_ - 110, cy_ + 80)], outline=col + (255,), width=12)
                d.text((cx_, cy_ + 15), "!", font=font(F_BLACK, 120), fill=col + (255,), anchor="mm")
                continue
            d.text((x0 + w / 2, yy_ + sz / 2), txt, font=font(F_MONO, sz), fill=WHITE + (240,), anchor="mm"); yy_ += sz + 34
    for y in range(int(y0 + h - hh), int(y0 + h), 8): d.line([x0, y, x0 + w, y], fill=col + (40,), width=2)
    jitter = 6 * math.sin(t * 50)
    out = Image.new("RGBA", (W, H), (0, 0, 0, 0)); out.alpha_composite(lay, (int(jitter), 0))
    return glow_add(over(img, out), out, 16, 0.9)

def zoomed(img, z, cx=W / 2, cy=H / 2):
    if z <= 1.001: return img
    cw, ch = W / z, H / z
    cx = min(max(cx, cw / 2), W - cw / 2); cy = min(max(cy, ch / 2), H - ch / 2)
    return img.resize((W, H), Image.BILINEAR, box=(cx - cw / 2, cy - ch / 2, cx + cw / 2, cy + ch / 2))

def shake(img, amt, t):
    if amt <= 0: return img
    out = Image.new("RGB", (W, H)); out.paste(img, (int(amt * math.sin(t * 91)), int(amt * math.cos(t * 77)))); return out

def tienda(p, z0=1.0, z1=1.06, blur=0):
    img = cam(bg("tienda"), p, z0, z1)
    return img.filter(ImageFilter.GaussianBlur(blur)) if blur else img

# ------------------------------------------------------------------ rótulos
def title_layer(t):
    cur = [x for x in TITLES if x[0] <= t < x[1]]
    if not cur: return None
    a, b, lines, style, yc = cur[0]
    age = t - a; fade = min(clamp01(age / 0.15), clamp01((b - t) / 0.15))
    lay = Image.new("RGBA", (W, H), (0, 0, 0, 0)); d = ImageDraw.Draw(lay)
    if style == "hud":
        txt = lines[0][:int(len(lines[0]) * clamp01(age / 0.6))]
        d.text((W / 2, yc), txt + ("▌" if (t * 4) % 1 < 0.5 else " "), font=font(F_MONO, 58), fill=CYAN + (int(255 * fade),), anchor="mm")
        return glow_add(Image.new("RGB", (W, H)), lay, 8, 1.0).convert("RGBA") if False else lay
    if style == "precio":
        sc = 2.2 - 1.2 * back_out(age / 0.25)
        f = font(F_BLACK, int(330 * sc))
        d.text((W / 2, yc), "30 €", font=f, fill=YEL + (int(255 * fade),), anchor="mm", stroke_width=14, stroke_fill=(20, 10, 0, int(255 * fade)))
        d.text((W / 2, yc + 230), "SOLO", font=font(F_BLACK, 80), fill=WHITE + (int(255 * fade),), anchor="mm", stroke_width=6, stroke_fill=(0, 0, 0, 255))
        return lay
    if style == "uso":
        txt = lines[0].replace("*", ""); sc = 0.7 + 0.3 * back_out(age / 0.18)
        f = font(F_BLACK, int(130 * sc)); tw = d.textlength(txt, font=f)
        d.rounded_rectangle([W / 2 - tw / 2 - 30, yc - 90 * sc, W / 2 + tw / 2 + 30, yc + 90 * sc], 30, fill=CYAN + (int(240 * fade),))
        d.text((W / 2, yc), txt, font=f, fill=DARK + (int(255 * fade),), anchor="mm")
        return lay
    if style in ("neon", "final"):
        y = yc - (sum(130 if "*" in l else 100 for l in lines)) / 2
        for i, ln in enumerate(lines):
            li = clamp01((age - i * 0.14) / 0.22) * fade
            hl = "*" in ln; txt = ln.replace("*", "")
            s = 118 if hl else 84
            if style == "final" and i == 0: s = 74
            f = font(F_BLACK, s)
            while d.textlength(txt, font=f) > W - 90: f = font(F_BLACK, f.size - 4)
            sc = 0.75 + 0.25 * back_out(li)
            f2 = font(F_BLACK, max(10, int(f.size * sc)))
            if hl:
                tw = d.textlength(txt, font=f2)
                d.rounded_rectangle([W / 2 - tw / 2 - 24, y + 4, W / 2 + tw / 2 + 24, y + f2.size * 1.12], 24, fill=(CYAN if i != 4 else YEL) + (int(245 * li),))
                d.text((W / 2, y + f2.size * 0.58), txt, font=f2, fill=DARK + (int(255 * li),), anchor="mm")
            else:
                d.text((W / 2, y + f2.size * 0.58), txt, font=f2, fill=WHITE + (int(255 * li),), anchor="mm", stroke_width=6, stroke_fill=(0, 0, 0, int(230 * li)))
            y += (130 if hl else 100) + (20 if style == "final" and i in (1, 2) else 0)
        return lay
    return None

def subtitle_layer(t, timing):
    """subtítulos dinámicos: 3-4 palabras, la palabra que suena resaltada y con rebote"""
    for a, b, who, text in timing:
        if a <= t < b + 0.1:
            words = text.split(" ")
            groups = []; cur = []
            for w_ in words:
                cur.append(w_)
                if len(cur) >= 4 or w_.endswith(("…", ".", "?", "!", ",")): groups.append(cur); cur = []
            if cur: groups.append(cur)
            flat = [w_ for g in groups for w_ in g]
            wl = np.array([len(w_) + 2 for w_ in flat], float)
            edges = a + np.concatenate([[0], np.cumsum(wl) / wl.sum() * (b - a)])
            wi = int(min(len(flat) - 1, max(0, np.searchsorted(edges, t, "right") - 1)))
            # grupo de la palabra actual
            acc = 0
            for g in groups:
                if wi < acc + len(g): break
                acc += len(g)
            lay = Image.new("RGBA", (W, H), (0, 0, 0, 0)); d = ImageDraw.Draw(lay)
            f = font(F_BLACK, 74)
            full = " ".join(g)
            while d.textlength(full, font=f) > W - 110: f = font(F_BLACK, f.size - 4)
            y = 1640
            if SPEAKER[who]:
                tag = SPEAKER[who]; tw = d.textlength(tag, font=font(F_MONO, 34))
                colr = CYAN if who == "viajero" else YEL
                d.rounded_rectangle([W / 2 - tw / 2 - 18, y - 120, W / 2 + tw / 2 + 18, y - 70], 12, fill=colr + (230,))
                d.text((W / 2, y - 95), tag, font=font(F_MONO, 34), fill=DARK, anchor="mm")
            sp = d.textlength(" ", font=f) + 6
            x = (W - d.textlength(full, font=f) - sp * len(g)) / 2
            for j, w_ in enumerate(g):
                gi = acc + j
                on = gi == wi
                age = t - edges[gi]
                k = 0.12 * math.exp(-age * 12) if on and age >= 0 else 0
                ff = font(F_BLACK, int(f.size * (1 + k)))
                col = ((YEL if who == "lola" else CYAN) if who != "narr" else YEL) if on else WHITE
                wb = d.textlength(w_, font=f); wf = d.textlength(w_, font=ff)
                d.text((x + wb / 2, y), w_, font=ff, fill=col + (255,), anchor="mm", stroke_width=8, stroke_fill=(0, 0, 0, 255))
                x += wb + sp
            return lay
    return None

# ------------------------------------------------------------------ planos
def shot_frame(name, t, a, b):
    p = clamp01((t - a) / (b - a))
    if name == "teletransporte":
        img = tienda(p, 1.0, 1.05)
        img = beam(img, W / 2 + 120, p / 0.75, t)
        lay = Image.new("RGBA", (W, H), (0, 0, 0, 0))
        draw_char(lay, W / 2 + 120, 760, 150, "viajero", "grito" if t > 0.85 else "shock", mouth("viajero", t), (0, 0), 0, t)
        img = over(img, materialize(lay, clamp01((p - 0.1) / 0.35), t))
        draw_char(img, 200, 1180, 115, "lola", "shock", 0, (1, -0.3), 0, t)
        img = shockwave(img, W / 2 + 120, 1350, (p - 0.4) / 0.4)
        if 0.38 < p < 0.46: img = to_img(arr(img) + 160)
        return glitch(img, t, max(0, 0.6 - abs(p - 0.42) * 4))
    if name == "viajero_grito":
        img = tienda(0.5, 1.4, 1.4, 10)
        u = 330 + 80 * ease(p)
        draw_char(img, W / 2, 860, u, "viajero", "grito" if mouth("viajero", t) > 0.25 else "shock", mouth("viajero", t), (0, 0), 0, t)
        return shake(img, 10, t)
    if name in ("lola_pregunta", "lola_seca", "lola_remate"):
        img = tienda(p, 1.15, 1.22, 6)
        u = {"lola_pregunta": 230, "lola_seca": 260, "lola_remate": 250}[name] * (1 + 0.12 * ease(p))
        expr = "chulesca" if name != "lola_pregunta" else "neutral"
        draw_char(img, W / 2 - 40, 840, u, "lola", expr, mouth("lola", t), (0.6 if name != "lola_pregunta" else -0.4, 0), 0, t)
        if name == "lola_remate" and p > 0.85:   # el viajero se queda «pillado»
            img = to_img(arr(img) * 0.6)
        return img
    if name == "viajero_peor":
        img = tienda(0.5, 1.3, 1.3, 8)
        k = 0 if p < 0.45 else 1
        u = [260, 460][k]
        draw_char(img, W / 2, 880 if k == 0 else 950, u, "viajero", "grito" if mouth("viajero", t) > 0.3 else "preocupado", mouth("viajero", t), (0, 0), 0, t)
        if k == 1 and p < 0.52: img = to_img(arr(img) + 90)
        return shake(img, 8 * k, t)
    if name == "holograma_2050":
        img = cam(bg("futuro"), p, 1.0, 1.08)
        draw_char(img, 260, 1300, 150, "viajero", "preocupado", mouth("viajero", t), (1, -0.5), 0, t)
        img = hologram(img, 380, 380, 640, 820, t, [("!", 0), ("ALERTA · 2050", 46), ("NEGOCIOS", 44), ("SIN NFC", 70), ("DETECTADOS", 44)], RED, clamp01(p / 0.25))
        return glitch(img, t, 0.25 if (t * 3) % 1 < 0.1 else 0)
    if name == "viajero_duda":
        img = tienda(0.5, 1.3, 1.36, 8)
        draw_char(img, W / 2, 900, 300 + 30 * p, "viajero", "preocupado", 0, (0.6 * math.sin(t * 3), 0), 0, t)
        d = ImageDraw.Draw(img, "RGBA")
        for i, q in enumerate("¿?¿"):
            y = 380 - 40 * math.sin(t * 4 + i)
            d.text((W / 2 - 220 + i * 220, y), q, font=font(F_BLACK, 140), fill=CYAN + (220,), anchor="mm", stroke_width=6, stroke_fill=DARK)
        return img
    if name == "viajero_30":
        img = tienda(0.5, 1.4, 1.4, 14)
        img = to_img(arr(img) * 0.55)
        draw_char(img, W / 2, 1250, 230, "viajero", "shock", 0, (0, 0), 0, t)
        return shake(img, 14 * (1 - p), t)
    if name == "etiqueta_reveal":
        img = tienda(0.5, 1.25, 1.3, 16); img = to_img(arr(img) * 0.5)
        lay = Image.new("RGBA", (W, H), (0, 0, 0, 0)); d = ImageDraw.Draw(lay)
        for k in range(10):
            ang = k * math.pi / 5 + t
            d.line([W / 2, 900, W / 2 + 900 * math.cos(ang), 900 + 900 * math.sin(ang)], fill=CYAN + (40,), width=60)
        img = over(img, lay.filter(ImageFilter.GaussianBlur(20)))
        img = particles(img, t, 80, CYAN, 30, 4)
        img, q = draw_tag(img, W / 2, 900, 0.9 + 0.15 * ease(p), 0.15, -0.7 + 1.1 * ease(p), 0.05, sheen=-0.2 + 1.4 * p, glow=1.2, shadow=False)
        d = ImageDraw.Draw(img)   # dedos que la sujetan
        sk = (205, 150, 112)
        d.rounded_rectangle([W / 2 - 360, 1150, W / 2 - 180, 1260], 50, fill=sk); d.rounded_rectangle([W / 2 + 180, 1150, W / 2 + 360, 1260], 50, fill=sk)
        return img
    if name == "toque":
        img = tienda(0.5, 1.0, 1.0); img = to_img(arr(img.filter(ImageFilter.GaussianBlur(10))) * 0.7)
        d = ImageDraw.Draw(img); d.polygon([(0, 1050), (W, 1050), (W, H), (0, H)], fill=(120, 78, 45))
        for k in range(10): d.line([0, 1100 + k * 85, W, 1090 + k * 85], fill=(105, 68, 40), width=4)
        img, q = draw_tag(img, W / 2, 1300, 0.75, 0.95, 0.0, 0.0, sheen=p * 1.3 - 0.2, glow=0.9)
        tap = ease(p / 0.3)
        st = "home" if p < 0.3 else "banner"
        img = draw_phone(img, W / 2 + 30, 1950 - 760 * tap + (0 if p < 0.3 else -300 * ease((p - 0.45) / 0.5)), 0.95, 8 - 6 * tap, st, clamp01((p - 0.3) / 0.7), t)
        if p > 0.3: img = ripple(img, W / 2, 1300, (p - 0.3) * 1.6, n=3)
        if 0.3 < p < 0.36: img = to_img(arr(img) + 110)
        return img
    if name == "usos":
        img = cam(bg("futuro"), p, 1.0, 1.1); img = to_img(arr(img) * 0.7)
        sub = [(19.0, "web"), (20.0, "catalogo"), (20.8, "promo"), (21.8, "contacto")]
        st = [s for (s0, s) in sub if t >= s0][-1] if t >= 19.0 else "web"
        s0 = [s0 for (s0, s) in sub if s == st][0]
        k = clamp01((t - s0) / 0.18)
        img = particles(img, t, 60, CYAN, 40, 3)
        img = draw_phone(img, W / 2 + 30, 1050 + 40 * (1 - k), 1.12, 3, st, 0, t)
        if k < 1: img = to_img(arr(img) + (1 - k) * 60)
        return img
    if name == "viajero_pregunta":
        img = tienda(p, 1.2, 1.28, 8)
        draw_char(img, W / 2, 820, 260, "viajero", "devocion", mouth("viajero", t), (0.2, 1), 0, t)
        img, q = draw_tag(img, W / 2 + 60, 1430, 0.42, 0.2, 0.4 * math.sin(t * 2), 0, sheen=p, glow=1.2, shadow=False)
        return img
    if name in LABELS:
        dirs = {"plaza_espana": (0.4, 0), "melilla_vieja": (0, -0.4), "avenida": (-0.4, 0), "calle_comercial": (0, 0.4), "modernista1": (0.3, -0.3)}[name]
        img = cam(photo(name), ease_out(p), 1.3, 1.05, *dirs)
        img = hud(img, t, LABELS[name], "MELILLA · 2026", grid=False, scan=True, col=CYAN)
        return rgb_split(img, 16 * max(0, 1 - p / 0.15))
    if name == "final":
        img = cam(bg("futuro"), p, 1.05, 1.15); img = to_img(arr(img) * 0.45)
        img = particles(img, t, 100, CYAN, 30, 3)
        img, q = draw_tag(img, W / 2, 560, 0.62, 0.12, 0.6 * math.sin(t * 1.4), 0, sheen=(p * 2) % 1.4 - 0.2, glow=1.4, shadow=False)
        img = ripple(img, W / 2, 560, (p * 2) % 1, n=3)
        # el viajero se despide y vuelve a 2050
        lay = Image.new("RGBA", (W, H), (0, 0, 0, 0))
        draw_char(lay, 160, 1560, 85, "viajero", "devocion", 0, (1, -1), 0, t)
        if p > 0.82: lay = materialize(lay, 1 - (p - 0.82) / 0.18, t)
        img = over(img, lay)
        img = beam(img, 160, (p - 0.8) / 0.2, t)
        return img
    raise KeyError(name)

FLASH = [2.6, 5.5, 10.0, 14.1, 15.4, 19.0, 24.0, 30.0, 38.6]
TIMING = json.load(open(os.path.join(HERE, "tmp", "voice_timing.json"))) if os.path.exists(os.path.join(HERE, "tmp", "voice_timing.json")) else []

def frame(t, fi):
    idx = [i for i, s in enumerate(SHOTS) if s[0] <= t < s[1]]
    i = idx[0] if idx else len(SHOTS) - 1
    a, b, name = SHOTS[i]
    img = shot_frame(name, t, a, b)
    if i + 1 < len(SHOTS) and t > b - 0.1:     # corte con zoom rápido
        k = (t - (b - 0.1)) / 0.1
        img = zoomed(img, 1 + 0.2 * k)
    if t - a < 0.12 and i > 0: img = rgb_split(img, 20 * (1 - (t - a) / 0.12))
    x = grade(img) * VIG
    for h in FLASH:
        u = t - h
        if 0 <= u < 0.12: x = x + (1 - u / 0.12) * 90
    x = x * (0.94 + 0.06 * SCAN)
    x += np.repeat(np.repeat(GRAIN[fi % 4], 2, 0), 2, 1)[..., None]
    if t < 0.15: x *= t / 0.15
    img = to_img(x)
    for lay in (title_layer(t), subtitle_layer(t, TIMING)):
        if lay is not None: img = over(img, lay)
    if t > TOTAL - 0.3: img = to_img(arr(img) * max(0, (TOTAL - t) / 0.3))
    return img

def portada():
    img = tienda(0.5, 1.12, 1.12, 4)
    img = beam(img, W / 2 + 150, 0.5, 1.3)
    draw_char(img, W / 2 + 170, 900, 230, "viajero", "grito", 1, (0, 0), 0, 1.0)
    draw_char(img, 210, 1330, 150, "lola", "chulesca", 0, (1, -0.3), 0, 1.0)
    img, q = draw_tag(img, 830, 1480, 0.45, 0.15, 0.3, 0.1, sheen=0.5, glow=1.4, shadow=False)
    img = to_img(grade(img) * VIG)
    d = ImageDraw.Draw(img)
    for i, (txt, col, s) in enumerate([("¡VENGO DEL", WHITE, 130), ("FUTURO!", CYAN, 170)]):
        d.text((W / 2, 250 + i * 160), txt, font=font(F_BLACK, s), fill=col, anchor="mm", stroke_width=10, stroke_fill=DARK)
    d.rounded_rectangle([90, 1690, W - 90, 1850], 40, fill=YEL)
    d.text((W / 2, 1770), "ETIQUETAS NFC · 30 €", font=font(F_BLACK, 78), fill=DARK, anchor="mm")
    img.save(os.path.join(HERE, "portada.jpg"), quality=92)

def render_shot(si, path):
    a, b, _ = SHOTS[si]
    f0, f1 = int(round(a * FPS)), int(round(b * FPS))
    tmp = path.replace(".mp4", ".part.mp4")
    p = subprocess.Popen(["ffmpeg", "-y", "-loglevel", "error", "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", f"{W}x{H}", "-r", str(FPS),
                          "-i", "-", "-c:v", "libx264", "-preset", "veryfast", "-crf", "17", "-pix_fmt", "yuv420p", tmp], stdin=subprocess.PIPE)
    for fi in range(f0, f1):
        p.stdin.write(frame(fi / FPS, fi).tobytes())
    p.stdin.close(); p.wait()
    if p.returncode == 0: os.replace(tmp, path)

if __name__ == "__main__":
    if sys.argv[1] == "stills":
        os.makedirs(os.path.join(HERE, "stills"), exist_ok=True)
        for tt in [float(x) for x in sys.argv[2:]]:
            frame(tt, 0).save(os.path.join(HERE, "stills", f"still_{tt:05.2f}.jpg"), quality=85)
    elif sys.argv[1] == "portada":
        portada()
    else:
        for si in [int(x) for x in sys.argv[2:]]:
            render_shot(si, os.path.join(HERE, f"shot_{si:02}.mp4")); print("shot", si, flush=True)
