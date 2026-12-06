# Render de «¿QUIÉN MATÓ A LA RESEÑA?» (9:16, 1080x1920, 30 fps) — cine negro con acentos de color
# Uso:  python3 render.py stills 1.0 5.2 ...  |  python3 render.py video 0 1 ...  |  python3 render.py portada
import sys, math, os, subprocess, json
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
import nfc_common as C
from nfc_common import (W, H, FPS, BW, BH, font, clamp01, ease, ease_out, ease_in, back_out, to_img, arr, over, glow_add,
                        photo, cam, draw_card, draw_phone, ripple, rgb_split, nfc_icon, star, rrect_mask, hud, particles, glitch)
from characters import draw_char
from script_data import SHOTS, TITLES, TOTAL, SPEAKER, LABELS, VOICE, EN_OFF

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


# ------------------------------------------------------------------ pantallas extra del móvil
_base_screen = phone_screen
def phone_screen2(state, p, t):
    if state == "busqueda":   # búsqueda interminable (la escena del «crimen»)
        s = Image.new("RGB", (PW, PH), (250, 250, 252)); d = ImageDraw.Draw(s)
        d.rounded_rectangle([24, 60, PW - 24, 140], 40, fill=WHITE, outline=(200, 200, 210), width=3)
        typed = "bar paco melila"[:int(len("bar paco melila") * clamp01(p / 0.3))]
        d.text((60, 100), typed + ("|" if (t * 3) % 1 < 0.5 else ""), font=font(F_BOLD, 34), fill=(40, 40, 50), anchor="lm")
        off = int(1400 * ease(clamp01((p - 0.3) / 0.7)))
        for k in range(14):
            y = 190 + k * 170 - off
            if -170 < y < PH:
                d.rounded_rectangle([24, y, PW - 24, y + 150], 18, fill=(238, 240, 245))
                d.rounded_rectangle([44, y + 22, 300, y + 46], 10, fill=(170, 175, 190))
                d.rounded_rectangle([44, y + 66, PW - 80, y + 84], 8, fill=(205, 208, 218))
                d.rounded_rectangle([44, y + 100, PW - 160, y + 118], 8, fill=(205, 208, 218))
        if p > 0.85:
            d.rounded_rectangle([40, PH / 2 - 80, PW - 40, PH / 2 + 80], 24, fill=(40, 40, 50))
            d.text((PW / 2, PH / 2), "¿Querías decir…?", font=font(F_BOLD, 38), fill=WHITE, anchor="mm")
        return s
    if state == "resenas":
        s = Image.new("RGB", (PW, PH), (245, 246, 250)); d = ImageDraw.Draw(s)
        d.rectangle([0, 0, PW, 160], fill=(40, 110, 255)); d.text((32, 100), "Reseñas", font=font(F_BOLD, 34), fill=WHITE, anchor="lm")
        d.text((PW / 2, 260), "Bar de Paco", font=font(F_BOLD, 44), fill=(20, 20, 30), anchor="mm")
        d.text((PW / 2, 330), "Valora tu experiencia", font=font(F_BOLD, 30), fill=(90, 90, 100), anchor="mm")
        for k in range(5): star(d, PW / 2 - 168 + k * 84, 430, 36, (210, 210, 220))
        d.rounded_rectangle([40, 520, PW - 40, 760], 20, fill=WHITE, outline=(210, 212, 222), width=3)
        d.text((64, 560), "Escribe tu opinión…", font=font(F_BOLD, 28), fill=(160, 160, 170), anchor="lm")
        d.rounded_rectangle([60, PH - 200, PW - 60, PH - 120], 40, fill=(40, 110, 255)); d.text((PW / 2, PH - 160), "Publicar", font=font(F_BOLD, 30), fill=WHITE, anchor="mm")
        return s
    if state == "carta":
        s = Image.new("RGB", (PW, PH), (250, 244, 232)); d = ImageDraw.Draw(s)
        d.rectangle([0, 0, PW, 160], fill=(150, 60, 40)); d.text((32, 100), "Carta", font=font(F_BOLD, 34), fill=WHITE, anchor="lm")
        for k, sec in enumerate(["Desayunos", "Tapas", "Bebidas"]):
            y = 210 + k * 260
            d.text((40, y), sec, font=font(F_BOLD, 40), fill=(120, 50, 30), anchor="lm")
            for j in range(3):
                d.rounded_rectangle([40, y + 50 + j * 55, PW - 160, y + 76 + j * 55], 10, fill=(225, 215, 195))
                d.rounded_rectangle([PW - 130, y + 50 + j * 55, PW - 40, y + 76 + j * 55], 10, fill=(200, 180, 150))
        return s
    return _base_screen(state, p, t)
C.phone_screen = phone_screen2

# ------------------------------------------------------------------ cine negro
GOLDY = (255, 210, 40)
def noir(img, contrast=1.35):
    a = arr(img); g = a @ np.array([0.3, 0.59, 0.11], np.float32)
    g = (g - 110) * contrast + 110
    return to_img(np.repeat(g[..., None], 3, 2) * np.array([1.0, 0.99, 0.96]))

def blinds(img, t, k=0.55, ang=-0.35):
    """sombras de persiana"""
    lay = Image.new("L", (W, H), 0); d = ImageDraw.Draw(lay)
    off = (t * 6) % 120
    for i in range(-10, 30):
        y = i * 120 + off
        d.polygon([(0, y), (W, y + W * ang), (W, y + W * ang + 55), (0, y + 55)], fill=255)
    m = np.asarray(lay.filter(ImageFilter.GaussianBlur(6)), np.float32)[..., None] / 255
    return to_img(arr(img) * (1 - k * m))

def rain(img, t, k=1.0):
    lay = Image.new("RGBA", (W, H), (0, 0, 0, 0)); d = ImageDraw.Draw(lay)
    r = np.random.default_rng(int(t * 30))
    for _ in range(int(150 * k)):
        x = r.uniform(-200, W); y = r.uniform(-100, H); L = r.uniform(50, 120)
        d.line([x, y, x + L * 0.18, y + L], fill=(220, 225, 235, int(r.uniform(50, 130))), width=2)
    return over(img, lay)

def lamp(img, cx, cy, swing, k=0.85):
    """lámpara colgante del interrogatorio (cono de luz)"""
    a = arr(img)
    lx = cx + 160 * swing
    dist = np.sqrt(((xx0 - lx) / (420 + 0.25 * np.clip(yy0 - cy, 0, None))) ** 2) + 0 * yy0
    cone = np.clip(1 - dist, 0, 1) * (yy0 > cy)
    a = a * (1 - k) + a * k * (0.25 + 1.2 * cone[..., None])
    img = to_img(a); d = ImageDraw.Draw(img)
    d.line([cx, 0, lx, cy - 60], fill=(20, 20, 20), width=6)
    d.polygon([(lx - 120, cy), (lx + 120, cy), (lx + 50, cy - 70), (lx - 50, cy - 70)], fill=(30, 30, 30))
    d.ellipse([lx - 40, cy - 25, lx + 40, cy + 25], fill=(255, 250, 220))
    return img

yy0, xx0 = np.mgrid[0:H, 0:W].astype(np.float32)
VIG = np.clip(1.25 - (((xx0 - W / 2) / (W * 0.58)) ** 2 + ((yy0 - H / 2) / (H * 0.55)) ** 2) * 0.75, 0.15, 1)[..., None]
GRAIN = [rng.standard_normal((H // 2, W // 2)).astype(np.float32) * 9 for _ in range(4)]

def bg_bar():
    img = to_img(grad((70, 55, 45), (40, 30, 25))); d = ImageDraw.Draw(img)
    for r_ in range(3):                                  # botellero
        y = 380 + r_ * 260
        d.rectangle([60, y + 180, BW - 60, y + 200], fill=(90, 60, 35))
        for k in range(10):
            x = 90 + k * 115; hgt = 130 + (k * 29 + r_ * 13) % 60
            d.rounded_rectangle([x + 20, y + 180 - hgt, x + 70, y + 180], 18, fill=[(60, 110, 70), (120, 40, 30), (150, 120, 60), (50, 60, 90)][(k + r_) % 4])
            d.rectangle([x + 35, y + 180 - hgt - 40, x + 55, y + 180 - hgt], fill=(40, 40, 40))
    d.rounded_rectangle([700, 150, 1200, 330], 20, fill=(30, 25, 20), outline=(200, 170, 90), width=8)
    d.text((950, 240), "BAR PACO", font=font(F_BLACK, 80), fill=(230, 200, 120), anchor="mm")
    d.rectangle([0, 1420, BW, BH], fill=(85, 55, 32)); d.rectangle([0, 1420, BW, 1460], fill=(120, 80, 45))
    return img

def bg_comisaria():
    img = to_img(grad((60, 62, 66), (30, 30, 34))); d = ImageDraw.Draw(img)
    for k in range(0, BW, 120): d.line([k, 0, k, BH], fill=(52, 54, 58), width=3)
    d.rectangle([0, 1450, BW, BH], fill=(40, 34, 30))
    return img

def bg_tablon():
    a = grad((150, 110, 70), (120, 85, 55))
    n = np.asarray(Image.fromarray((np.random.default_rng(2).random((BH // 6, BW // 6)) * 255).astype(np.uint8)).resize((BW, BH)), np.float32)[..., None]
    a += (n - 128) * 0.12
    return to_img(a)

def bg_suelo():
    a = grad((90, 90, 92), (60, 60, 62))
    n = np.asarray(Image.fromarray((np.random.default_rng(3).random((BH // 8, BW // 8)) * 255).astype(np.uint8)).resize((BW, BH)), np.float32)[..., None]
    img = to_img(a + (n - 128) * 0.15); d = ImageDraw.Draw(img)
    for k in range(0, BH, 260): d.line([0, k, BW, k], fill=(50, 50, 52), width=6)
    for k in range(0, BW, 260): d.line([k, 0, k, BH], fill=(50, 50, 52), width=6)
    return img

BG = {}
def bg(name):
    if name not in BG: BG[name] = {"bar": bg_bar, "comisaria": bg_comisaria, "tablon": bg_tablon, "suelo": bg_suelo}[name]()
    return BG[name]

ENV = {k: (np.load(os.path.join(HERE, "tmp", f"env_{k}.npy")) if os.path.exists(os.path.join(HERE, "tmp", f"env_{k}.npy")) else np.zeros(1)) for k in ("inspector", "paco", "marta")}
def mouth(who, t):
    e = ENV[who]; i = int(t * FPS)
    if i >= len(e): return 0.0
    return float(np.clip((e[i] - 0.12) * 1.3, 0, 1.0)) * (0.75 + 0.25 * math.sin(t * 37))

def zoomed(img, z, cx=W / 2, cy=H / 2):
    if z <= 1.001: return img
    cw, ch = W / z, H / z
    cx = min(max(cx, cw / 2), W - cw / 2); cy = min(max(cy, ch / 2), H - ch / 2)
    return img.resize((W, H), Image.BILINEAR, box=(cx - cw / 2, cy - ch / 2, cx + cw / 2, cy + ch / 2))

def tape(img, y, ang, t, txt="NO PASAR · ESCENA DEL CRIMEN · "):
    band = Image.new("RGBA", (2400, 120), GOLDY + (255,)); d = ImageDraw.Draw(band)
    s = (txt * 8); off = (t * 120) % 600
    d.text((-off, 60), s, font=font(F_BLACK, 62), fill=(15, 15, 15), anchor="lm")
    band = band.rotate(ang, expand=True, resample=Image.BICUBIC)
    img = img.convert("RGB"); lay = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    lay.alpha_composite(band, (int(W / 2 - band.width / 2), int(y - band.height / 2)))
    return over(img, lay)

def chalk_star(img, cx, cy, r, p):
    lay = Image.new("RGBA", (W, H), (0, 0, 0, 0)); d = ImageDraw.Draw(lay)
    pts = []
    for k in range(11):
        rr = r if k % 2 == 0 else r * 0.45; a = -math.pi / 2 + k * math.pi / 5
        pts.append((cx + rr * math.cos(a), cy + rr * math.sin(a)))
    n = max(2, int(len(pts) * p))
    d.line(pts[:n], fill=(245, 245, 240, 235), width=16, joint="curve")
    # marcadores de prueba
    for i, (x, y) in enumerate([(cx - r * 1.1, cy + r * 0.9), (cx + r * 1.0, cy - r * 0.9)]):
        d.polygon([(x - 45, y + 40), (x + 45, y + 40), (x + 30, y - 40), (x - 30, y - 40)], fill=GOLDY + (255,))
        d.text((x, y), str(i + 1), font=font(F_BLACK, 56), fill=(10, 10, 10), anchor="mm")
    return over(img, lay.filter(ImageFilter.GaussianBlur(1.2)))

def evidence_card(img, x, y, rot, title, sub, p, t):
    if p <= 0: return img
    card = Image.new("RGBA", (560, 300), (0, 0, 0, 0)); d = ImageDraw.Draw(card)
    d.rectangle([0, 0, 559, 299], fill=(245, 240, 225, 255))
    d.text((24, 40), "PRUEBA", font=font(F_MONO, 30), fill=(150, 20, 30, 255), anchor="lm")
    n = int(len(title) * clamp01(p / 0.6))
    d.text((24, 130), title[:n], font=font(F_MONO, 46), fill=(20, 20, 20, 255), anchor="lm")
    d.text((24, 220), sub, font=font(F_MONO, 26), fill=(90, 90, 90, 255) if p > 0.6 else (0, 0, 0, 0), anchor="lm")
    d.ellipse([260, -10, 300, 30], fill=(200, 30, 40, 255))   # chincheta
    sc = 1.4 - 0.4 * ease_out(p / 0.25)
    card = card.resize((int(560 * sc), int(300 * sc))).rotate(rot, expand=True, resample=Image.BICUBIC)
    lay = Image.new("RGBA", (W, H), (0, 0, 0, 0)); lay.alpha_composite(card, (int(x - card.width / 2), int(y - card.height / 2)))
    sh = Image.new("RGBA", (W, H), (0, 0, 0, 0)); sh.paste((0, 0, 0, 140), (0, 0), lay.getchannel("A").point(lambda v: v * 0.5))
    img = over(img, Image.fromarray(np.roll(np.asarray(sh), (18, 14), (0, 1))).filter(ImageFilter.GaussianBlur(10)))
    return over(img, lay)

# ------------------------------------------------------------------ rótulos
def title_layer(t):
    cur = [x for x in TITLES if x[0] <= t < x[1]]
    if not cur: return None
    a, b, lines, style, yc = cur[0]
    age = t - a; fade = min(clamp01(age / 0.15), clamp01((b - t) / 0.15))
    lay = Image.new("RGBA", (W, H), (0, 0, 0, 0)); d = ImageDraw.Draw(lay)
    if style == "noir":
        y = yc - len(lines) * 75
        for i, ln in enumerate(lines):
            li = clamp01((age - i * 0.35) / 0.25) * fade
            hl = "*" in ln; txt = ln.replace("*", "")
            f = font(F_BLACK, 136)
            while d.textlength(txt, font=f) > W - 80: f = font(F_BLACK, f.size - 4)
            n = int(len(txt) * clamp01((age - i * 0.35) / 0.3))
            if hl:
                pre, rest = txt.split(ln.replace("*", "").split()[-1])[0] if False else ("", txt)
            d.text((W / 2, y + 70), txt[:n] if n < len(txt) else txt, font=f, fill=((220, 30, 40) if hl else WHITE) + (int(255 * li),), anchor="mm",
                   stroke_width=8, stroke_fill=(0, 0, 0, int(255 * li)))
            y += 160
        return lay
    if style == "uso":
        txt = lines[0].replace("*", ""); sc = 0.7 + 0.3 * back_out(age / 0.12)
        f = font(F_BLACK, int(130 * sc)); tw = d.textlength(txt, font=f)
        d.rounded_rectangle([W / 2 - tw / 2 - 30, yc - 90 * sc, W / 2 + tw / 2 + 30, yc + 90 * sc], 24, fill=GOLDY + (int(245 * fade),))
        d.text((W / 2, yc), txt, font=f, fill=(15, 15, 15, int(255 * fade)), anchor="mm")
        return lay
    if style == "sello":
        p = clamp01(age / 0.18); sc = 2.4 - 1.4 * ease_in(p) if p < 1 else 1.0
        st = Image.new("RGBA", (980, 300), (0, 0, 0, 0)); ds = ImageDraw.Draw(st)
        ds.rounded_rectangle([10, 10, 970, 290], 30, outline=(220, 30, 40, 235), width=18)
        ds.text((490, 150), lines[0], font=font(F_BLACK, 120), fill=(220, 30, 40, 235), anchor="mm")
        n = np.asarray(st).copy(); r = np.random.default_rng(5).random(n.shape[:2]) > 0.82; n[r, 3] = n[r, 3] // 3   # tinta gastada
        st = Image.fromarray(n).resize((int(980 * sc), int(300 * sc))).rotate(-12, expand=True, resample=Image.BICUBIC)
        a_ = np.asarray(st).copy(); a_[..., 3] = (a_[..., 3] * fade).astype(np.uint8); st = Image.fromarray(a_)
        lay.alpha_composite(st, (int(W / 2 - st.width / 2), int(yc - st.height / 2)))
        return lay
    if style == "final":
        y = yc - 330
        for i, ln in enumerate(lines):
            li = clamp01((age - i * 0.15) / 0.22) * fade
            hl = "*" in ln; txt = ln.replace("*", "")
            f = font(F_BLACK, 110 if hl else 80)
            while d.textlength(txt, font=f) > W - 90: f = font(F_BLACK, f.size - 4)
            f2 = font(F_BLACK, max(10, int(f.size * (0.75 + 0.25 * back_out(li)))))
            if hl:
                tw = d.textlength(txt, font=f2)
                col = (220, 30, 40) if i == 1 else GOLDY
                d.rounded_rectangle([W / 2 - tw / 2 - 24, y + 4, W / 2 + tw / 2 + 24, y + f2.size * 1.15], 18, fill=col + (int(245 * li),))
                d.text((W / 2, y + f2.size * 0.6), txt, font=f2, fill=(WHITE if i == 1 else (15, 15, 15)) + (int(255 * li),), anchor="mm")
            else:
                d.text((W / 2, y + f2.size * 0.6), txt, font=f2, fill=WHITE + (int(255 * li),), anchor="mm", stroke_width=6, stroke_fill=(0, 0, 0, int(230 * li)))
            y += (140 if hl else 100)
        return lay
    return None

def subtitle_layer(t, timing):
    """subtítulos de máquina de escribir sobre franja negra"""
    for idx, (a, b, who, text) in enumerate(timing):
        if a <= t < b + 0.3:
            n = int(len(text) * clamp01((t - a) / max(0.4, (b - a) * 0.92)))
            shown = text[:n]
            lay = Image.new("RGBA", (W, H), (0, 0, 0, 0)); d = ImageDraw.Draw(lay)
            f = font(F_MONO, 44)
            # partir en líneas
            words = text.split(" "); lines = []; cur = ""
            for w_ in words:
                if d.textlength((cur + " " + w_).strip(), font=f) > W - 120: lines.append(cur); cur = w_
                else: cur = (cur + " " + w_).strip()
            lines.append(cur)
            y0 = 1600 - (len(lines) - 1) * 30
            d.rectangle([0, y0 - 110, W, y0 + len(lines) * 62 + 20], fill=(0, 0, 0, 175))
            tag = SPEAKER[who] + ("  (en off)" if idx in EN_OFF else "")
            d.text((60, y0 - 68), tag, font=font(F_MONO, 30), fill=GOLDY + (255,), anchor="lm")
            left = n; cursor_done = False
            for k, ln in enumerate(lines):
                part = ln[:max(0, left)]
                typing = (not cursor_done) and left <= len(ln) and n < len(text)
                if typing: cursor_done = True
                left -= len(ln) + 1
                if part or typing:
                    d.text((60, y0 + k * 62), part + ("█" if typing and (t * 4) % 1 < 0.6 else ""), font=f, fill=WHITE + (255,), anchor="lm")
            return lay
    return None

# ------------------------------------------------------------------ planos
def shot_frame(name, t, a, b):
    p = clamp01((t - a) / (b - a))
    if name == "escena_crimen":
        img = cam(bg("suelo"), p, 1.25, 1.0, 0, 0.2)
        img = chalk_star(img, W / 2, 1050, 330, clamp01((p - 0.05) / 0.4))
        img = noir(img)
        img = tape(img, 560, 14, t); img = tape(img, 1470, -9, t + 3)
        if (p * 6) % 1 < 0.06 and p < 0.75: img = to_img(arr(img) + 150)       # flashes de la policía científica
        img = rain(img, t, 0.5)
        return img
    if name == "inspector_calle":
        img = cam(photo("noche_medieval"), p, 1.15, 1.25, -0.2, 0)
        img = noir(img, 1.5)
        lay = Image.new("RGBA", (W, H), (0, 0, 0, 0))
        draw_char(lay, W / 2 + 40, 980, 170, "inspector", "chulesca", 0, (0.4, 0), 0, t)
        sil = np.asarray(lay).copy(); sil[..., :3] = (sil[..., :3] * 0.42).astype(np.uint8)   # silueta a contraluz
        img = over(img, Image.fromarray(sil))
        return rain(img, t, 1.0)
    if name == "inspector_cara":
        img = noir(cam(photo("noche_medieval"), 0.5, 1.6, 1.6).filter(ImageFilter.GaussianBlur(10)), 1.3)
        draw_char(img, W / 2, 900, 330 + 40 * ease(p), "inspector", "chulesca", 0, (0.7, 0), 0, t)
        img = noir(img, 1.2)
        img = blinds(img, t, 0.5)
        return rain(img, t, 0.5)
    if name == "paco_bar":
        img = cam(bg("bar"), p, 1.0, 1.08)
        draw_char(img, W / 2, 900, 200 + 20 * ease(p), "paco", "preocupado", mouth("paco", t), (0, 0), 0, t)
        return blinds(noir(img), t, 0.4)
    if name == "movil_busqueda":
        img = noir(cam(bg("bar"), 0.5, 1.5, 1.5).filter(ImageFilter.GaussianBlur(14)))
        img = draw_phone(img, W / 2 + 30, 1050, 1.15, 2, "busqueda", p, t)
        return noir(img, 1.1)
    if name == "marta_interrogatorio":
        img = cam(bg("comisaria"), p, 1.0, 1.06)
        d = ImageDraw.Draw(img); d.rectangle([150, 1330, 930, 1400], fill=(70, 60, 50))
        draw_char(img, W / 2, 940, 190, "marta", "triste", mouth("marta", t), (0, 0.3), 0, t)
        return noir(lamp(img, W / 2, 330, math.sin(t * 1.6)))
    if name == "marta_lagrima":
        img = noir(cam(bg("comisaria"), 0.5, 1.4, 1.4).filter(ImageFilter.GaussianBlur(8)))
        draw_char(img, W / 2, 930, 380 + 80 * ease(p), "marta", "triste", mouth("marta", t), (0, 0.4), ease(p / 0.6), t)
        return noir(lamp(img, W / 2, 260, 0.3 * math.sin(t * 1.6), 0.6))
    if name == "tablon_pistas":
        img = cam(bg("tablon"), p, 1.0, 1.1, 0, -0.2)
        # fotos de Melilla clavadas en el tablón
        for (k, x, y, r_) in [("calle_san_miguel", 220, 360, 6), ("lopez_moreno", 860, 380, -5)]:
            ph = photo(k).resize((330, 440), Image.BILINEAR, box=(300, 500, 1000, 1433))
            fr = Image.new("RGB", (360, 470), (240, 238, 230)); fr.paste(ph, (15, 15))
            fr = fr.convert("RGBA").rotate(r_, expand=True, resample=Image.BICUBIC)
            img.paste(fr, (int(x - fr.width / 2), int(y - fr.height / 2)), fr)
        img = noir(img, 1.2)
        cards = [(17.9, 300, 860, -4, "DEMASIADOS PASOS", "buscar, abrir, bajar, bajar…"),
                 (19.2, 780, 740, 5, "NOMBRE MAL ESCRITO", "«bar paco melila»"),
                 (20.4, 760, 1000, -3, "ENLACE PERDIDO", "nadie lo encuentra")]
        d = ImageDraw.Draw(img)
        center = (W / 2, 1190)
        for (t0, x, y, r_, ti, su) in cards:
            if t >= t0:
                q = clamp01((t - t0) / 0.5)
                d.line([center, (center[0] + (x - center[0]) * q, center[1] + (y - center[1]) * q)], fill=(200, 20, 30), width=7)
        d.line([(W / 2, 1190), (220, 360)], fill=(200, 20, 30), width=7); d.line([(W / 2, 1190), (860, 380)], fill=(200, 20, 30), width=7)
        for (t0, x, y, r_, ti, su) in cards:
            img = evidence_card(img, x, y, r_, ti, su, clamp01((t - t0) / 0.7), t)
        d = ImageDraw.Draw(img)
        d.rounded_rectangle([W / 2 - 300, 1110, W / 2 + 300, 1270], 10, fill=(20, 20, 20), outline=(200, 20, 30), width=6)
        d.text((W / 2, 1155), "SOSPECHOSO", font=font(F_MONO, 34), fill=GOLDY, anchor="mm")
        d.text((W / 2, 1220), "LOS PASOS DE MÁS", font=font(F_MONO, 46), fill=WHITE, anchor="mm")
        return zoomed(img, 1 + 0.1 * p, W / 2, 900)
    if name == "lupa":
        img = cam(bg("bar"), 0.5, 1.6, 1.6, 0, 0.6)
        img = noir(to_img(arr(img) * 0.45))
        lx = 220 + 360 * ease(p / 0.8); ly = 1150 - 120 * math.sin(clamp01(p / 0.8) * 3.1)
        # dentro de la lupa: la etiqueta en color
        inner = to_img(arr(cam(bg("bar"), 0.5, 1.6, 1.6, 0, 0.6)) * 0.9)
        inner, q = draw_tag(inner, W / 2 + 40, 1150, 0.55, 0.9, 0, 0, sheen=p, glow=1.0, shadow=False)
        inner = zoomed(inner, 1.6, lx, ly)
        mask = Image.new("L", (W, H), 0); ImageDraw.Draw(mask).ellipse([lx - 230, ly - 230, lx + 230, ly + 230], fill=255)
        # la lupa amplía en torno a su centro: recolocamos el recorte ampliado
        big = inner
        img.paste(big, (0, 0), mask)
        d = ImageDraw.Draw(img)
        d.ellipse([lx - 240, ly - 240, lx + 240, ly + 240], outline=(30, 30, 30), width=26)
        d.ellipse([lx - 228, ly - 228, lx + 228, ly + 228], outline=(170, 170, 170), width=4)
        d.line([lx + 170, ly + 170, lx + 400, ly + 400], fill=(40, 30, 20), width=60)
        return img
    if name == "etiqueta_color":
        img = noir(cam(bg("bar"), p, 1.3, 1.4, 0, 0.5).filter(ImageFilter.GaussianBlur(10)))
        img = to_img(arr(img) * 0.5)
        lay = Image.new("RGBA", (W, H), (0, 0, 0, 0)); d = ImageDraw.Draw(lay)
        for k in range(12):
            ang = k * math.pi / 6 + t * 0.4
            d.line([W / 2, 960, W / 2 + 1200 * math.cos(ang), 960 + 1200 * math.sin(ang)], fill=GOLDY + (35,), width=70)
        img = over(img, lay.filter(ImageFilter.GaussianBlur(20)))
        img = particles(img, t, 80, GOLDY, 25, 3)
        img, q = draw_tag(img, W / 2, 960, 0.9 + 0.1 * ease(p), 0.15, -0.6 + 1.0 * ease(p), 0.05, sheen=-0.2 + 1.4 * p, glow=1.3, shadow=False)
        return img
    if name == "toque":
        img = cam(bg("bar"), 0.5, 1.0, 1.0); img = to_img(arr(img.filter(ImageFilter.GaussianBlur(10))) * 0.6)
        d = ImageDraw.Draw(img); d.polygon([(0, 1050), (W, 1050), (W, H), (0, H)], fill=(110, 72, 42))
        for k in range(10): d.line([0, 1100 + k * 85, W, 1090 + k * 85], fill=(95, 62, 36), width=4)
        img, q = draw_tag(img, W / 2, 1300, 0.75, 0.95, 0.0, 0.0, sheen=p * 1.3 - 0.2, glow=0.9)
        tap = ease(p / 0.35)
        st = "home" if p < 0.35 else "banner"
        img = draw_phone(img, W / 2 + 30, 1950 - 760 * tap + (0 if p < 0.35 else -300 * ease((p - 0.5) / 0.5)), 0.95, 8 - 6 * tap, st, clamp01((p - 0.35) / 0.65), t)
        if p > 0.35: img = ripple(img, W / 2, 1300, (p - 0.35) * 1.6, n=3)
        if 0.35 < p < 0.4: img = to_img(arr(img) + 110)
        return img
    if name == "usos":
        img = noir(cam(bg("bar"), p, 1.4, 1.5).filter(ImageFilter.GaussianBlur(12)))
        img = to_img(arr(img) * 0.6)
        sub = [(27.8, "resenas"), (28.8, "carta"), (29.2, "web"), (29.6, "contacto")]
        st = [s for (s0, s) in sub if t >= s0][-1] if t >= sub[0][0] else "resenas"
        s0 = [s0 for (s0, s) in sub if s == st][0]
        k = clamp01((t - s0) / 0.12)
        img = draw_phone(img, W / 2 + 30, 1060 + 30 * (1 - k), 1.12, 3, st, 0, t)
        return img
    if name in LABELS:
        # el color vuelve a Melilla
        dirs = {"plaza_espana": (0.4, 0), "avenida": (-0.4, 0), "calle_comercial": (0, 0.4), "modernista1": (0.3, -0.3)}.get(name, (0, 0))
        img = cam(photo(name), ease_out(p), 1.3, 1.05, *dirs)
        if name == "plaza_espana":
            k = clamp01(p / 0.6)
            img = Image.blend(noir(img), img, k)
        d = ImageDraw.Draw(img)
        lab = LABELS[name]; f = font(F_MONO, 36); tw = d.textlength(lab, font=f)
        d.rectangle([50, 1350, 50 + tw + 40, 1420], fill=(0, 0, 0)); d.text((70, 1385), lab, font=f, fill=GOLDY, anchor="lm")
        return img
    if name == "expediente":
        img = cam(bg("tablon"), p, 1.05, 1.12)
        img = to_img(arr(img) * 0.55)
        d = ImageDraw.Draw(img)
        d.rounded_rectangle([110, 160, 970, 760], 18, fill=(210, 180, 120)); d.rectangle([110, 120, 420, 180], fill=(210, 180, 120))
        d.text((150, 220), "EXPEDIENTE Nº 1 · MELILLA", font=font(F_MONO, 36), fill=(60, 40, 20), anchor="lm")
        img, q = draw_tag(img, 700, 470, 0.42, 0.1, 0.25 * math.sin(t * 1.3), 0.08, sheen=(p * 2) % 1.4 - 0.2, glow=1.0, shadow=True)
        lay = Image.new("RGBA", (W, H), (0, 0, 0, 0))
        draw_char(lay, 300, 520, 105, "inspector", "chulesca", 0, (0.6, 0), 0, t)
        img = over(img, lay)
        return img
    raise KeyError(name)

FLASH = [4.3, 8.3, 13.0, 16.8, 21.8, 23.8, 30.2, 31.3, 35.0]
TIMING = json.load(open(os.path.join(HERE, "tmp", "voice_timing.json"))) if os.path.exists(os.path.join(HERE, "tmp", "voice_timing.json")) else []

def frame(t, fi):
    idx = [i for i, s in enumerate(SHOTS) if s[0] <= t < s[1]]
    i = idx[0] if idx else len(SHOTS) - 1
    a, b, name = SHOTS[i]
    img = shot_frame(name, t, a, b)
    if i + 1 < len(SHOTS) and t > b - 0.2 and SHOTS[i + 1][2] in ("inspector_calle", "tablon_pistas", "expediente"):
        a2, b2, n2 = SHOTS[i + 1]
        img = Image.blend(img, shot_frame(n2, t, a2, b2), (t - (b - 0.2)) / 0.2)
    x = arr(img)
    x = (x - 128) * 1.08 + 128
    x = x * VIG
    for h in FLASH:
        u = t - h
        if 0 <= u < 0.1: x = x + (1 - u / 0.1) * 80
    x += np.repeat(np.repeat(GRAIN[fi % 4], 2, 0), 2, 1)[..., None]
    if (fi * 7) % 23 == 0: x[:, int((fi * 37) % W)] += 40    # rayas de película
    if t < 0.15: x *= t / 0.15
    img = to_img(x)
    for lay in (title_layer(t), subtitle_layer(t, TIMING)):
        if lay is not None: img = over(img, lay)
    if t > TOTAL - 0.3: img = to_img(arr(img) * max(0, (TOTAL - t) / 0.3))
    return img

def portada():
    img = cam(bg("suelo"), 0.3, 1.15, 1.15)
    img = chalk_star(img, W / 2, 1150, 300, 1.0)
    img = noir(img)
    img = tape(img, 640, 12, 0.5)
    lay = Image.new("RGBA", (W, H), (0, 0, 0, 0)); draw_char(lay, 820, 1500, 150, "inspector", "chulesca", 0, (-0.6, 0.4), 0, 1.0)
    img = over(img, lay)
    img, q = draw_tag(img, 260, 1560, 0.38, 0.2, 0.3, 0.1, sheen=0.5, glow=1.4, shadow=False)
    img = to_img(arr(img) * VIG)
    d = ImageDraw.Draw(img)
    d.text((W / 2, 230), "¿QUIÉN MATÓ", font=font(F_BLACK, 140), fill=WHITE, anchor="mm", stroke_width=10, stroke_fill=(0, 0, 0))
    d.text((W / 2, 400), "A LA RESEÑA?", font=font(F_BLACK, 140), fill=(220, 30, 40), anchor="mm", stroke_width=10, stroke_fill=(0, 0, 0))
    d.rounded_rectangle([140, 1780, W - 140, 1880], 20, fill=GOLDY)
    d.text((W / 2, 1830), "EXPEDIENTE NFC · MELILLA", font=font(F_BLACK, 54), fill=(15, 15, 15), anchor="mm")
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
