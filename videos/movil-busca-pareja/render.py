# Render de «MÓVIL BUSCA PAREJA» (9:16, 1080x1920, 30 fps) — reality de citas con objetos
# Uso:  python3 render.py stills 1.0 5.2 ...  |  python3 render.py video 0 1 ...  |  python3 render.py portada
import sys, math, os, subprocess, json
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
import nfc_common as C
from nfc_common import (W, H, FPS, BW, BH, font, clamp01, ease, ease_out, ease_in, back_out, to_img, arr, over, glow_add,
                        photo, cam, draw_card, draw_phone, ripple, rgb_split, nfc_icon, star, rrect_mask, hud, particles, glitch)

from script_data import SHOTS, TITLES, TOTAL, SPEAKER, LABELS, VOICE

CYAN = (60, 235, 255); MAG = (255, 60, 200); WHITE = (255, 255, 255); YEL = (255, 225, 60); RED = (255, 60, 70); DARK = (6, 10, 24)
F_BLACK = C.F_BLACK; F_BOLD = C.F_BOLD; F_MONO = C.F_MONO
rng = np.random.default_rng(12)

# ------------------------------------------------------------------ la tarjeta NFC real de reseñas de Google
TW, THh = 600, 604   # tarjeta NFC real de reseñas de Google (assets/tarjeta_resenas.png)
TS = TW
def make_tag():
    img = Image.open(os.path.join(HERE, "assets", "tarjeta_resenas.png")).convert("RGBA").resize((TW, THh), Image.LANCZOS)
    img.putalpha(rrect_mask(TW, THh, 26))
    return img
TAG = make_tag()
def tag_tex(sheen):
    t = TAG.copy()
    yy, xx = np.mgrid[0:THh, 0:TW].astype(np.float32)
    u = (xx / TW + yy / THh * 0.45) / 1.45
    band = np.exp(-((u - sheen) / 0.07) ** 2) * 55
    a = np.asarray(t, np.float32).copy(); a[..., :3] = np.clip(a[..., :3] + band[..., None], 0, 255)
    out = Image.fromarray(a.astype(np.uint8), "RGBA")
    ImageDraw.Draw(out).rounded_rectangle([1, 1, TW - 2, THh - 2], 26, outline=(235, 240, 250, 255), width=4)
    return out
C.card_tex = tag_tex; C.CW = TW; C.CH = THh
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
            d.text((130, y + 48), "Tarjeta NFC", font=font(F_BOLD, 28), fill=(20, 20, 30), anchor="lm")
            d.text((130, y + 92), "Abrir reseñas de Google", font=font(F_BOLD, 26), fill=(90, 90, 100), anchor="lm")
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


# ------------------------------------------------------------------ estética «reality de citas»
PINK = (255, 70, 140); RED = (230, 30, 60); CREAM = (255, 244, 230); WHITE = (255, 255, 255); DARK = (25, 10, 25); GOLD = (255, 205, 80)
SPK_COL = {"presentador": GOLD, "pizarra": (230, 200, 150), "papel": (120, 170, 255), "qr": (140, 230, 140), "tarjeta": PINK, "movil": (120, 220, 255)}
yy0, xx0 = np.mgrid[0:H, 0:W].astype(np.float32)
VIG = np.clip(1.2 - (((xx0 - W / 2) / (W * 0.65)) ** 2 + ((yy0 - H / 2) / (H * 0.6)) ** 2) * 0.55, 0.3, 1)[..., None]
GRAIN = [rng.standard_normal((H // 2, W // 2)).astype(np.float32) * 4 for _ in range(4)]
HEARTS = rng.random((60, 5))

ENV = {k: (np.load(os.path.join(HERE, "tmp", f"env_{k}.npy")) if os.path.exists(os.path.join(HERE, "tmp", f"env_{k}.npy")) else np.zeros(1))
       for k in ("presentador", "papel", "pizarra", "qr", "tarjeta", "movil")}
def mouth(who, t):
    e = ENV[who]; i = int(t * FPS)
    if i >= len(e): return 0.0
    return float(np.clip((e[i] - 0.12) * 1.3, 0, 1.0)) * (0.75 + 0.25 * math.sin(t * 37))

def heart(d, cx, cy, r, col):
    d.ellipse([cx - r, cy - r * 0.9, cx, cy + r * 0.1], fill=col); d.ellipse([cx, cy - r * 0.9, cx + r, cy + r * 0.1], fill=col)
    d.polygon([(cx - r * 0.98, cy - r * 0.25), (cx + r * 0.98, cy - r * 0.25), (cx, cy + r * 1.05)], fill=col)

def face(d, cx, cy, s, expr="neutral", m=0.0, look=(0, 0), t=0.0, lid=None, lashes=False):
    """cara de dibujos para los objetos. s = escala (≈ medio ancho de la cara)"""
    blink = (t * 0.37) % 1 < 0.035 and expr not in ("heart",)
    for sx in (-1, 1):
        ex, ey = cx + sx * 0.36 * s, cy
        if expr == "heart":
            heart(d, ex, ey, 0.24 * s * (1 + 0.12 * math.sin(t * 12)), RED); continue
        if expr == "wink" and sx > 0 or blink:
            d.arc([ex - 0.2 * s, ey - 0.12 * s, ex + 0.2 * s, ey + 0.12 * s], 200, 340, fill=DARK, width=max(3, int(0.06 * s))); continue
        d.ellipse([ex - 0.21 * s, ey - 0.26 * s, ex + 0.21 * s, ey + 0.26 * s], fill=WHITE, outline=DARK, width=max(2, int(0.03 * s)))
        px, py = ex + look[0] * 0.08 * s, ey + look[1] * 0.1 * s
        d.ellipse([px - 0.1 * s, py - 0.12 * s, px + 0.1 * s, py + 0.12 * s], fill=DARK)
        d.ellipse([px - 0.05 * s, py - 0.08 * s, px, py - 0.03 * s], fill=WHITE)
        if expr in ("bored", "tired") and lid:
            d.rectangle([ex - 0.24 * s, ey - 0.3 * s, ex + 0.24 * s, ey - (0.02 if expr == "bored" else 0.08) * s], fill=lid)
            d.line([ex - 0.22 * s, ey - (0.02 if expr == "bored" else 0.08) * s, ex + 0.22 * s, ey - (0.02 if expr == "bored" else 0.08) * s], fill=DARK, width=max(2, int(0.04 * s)))
        if lashes:
            for k in range(3):
                a = math.radians(200 + k * 35); r0 = 0.26 * s
                d.line([ex + r0 * 0.8 * math.cos(a), ey + r0 * math.sin(a), ex + (r0 + 0.12 * s) * 0.8 * math.cos(a), ey + (r0 + 0.12 * s) * math.sin(a)], fill=DARK, width=max(2, int(0.035 * s)))
        if expr in ("sad", "tired"):
            d.line([ex - sx * 0.2 * s, ey - 0.38 * s, ex + sx * 0.18 * s, ey - 0.3 * s], fill=DARK, width=max(2, int(0.05 * s)))
        if expr == "angry":
            d.line([ex - sx * 0.2 * s, ey - 0.3 * s, ex + sx * 0.18 * s, ey - 0.4 * s], fill=DARK, width=max(2, int(0.06 * s)))
    my = cy + 0.5 * s
    if m > 0.08:
        h = (0.05 + 0.2 * m) * s
        d.ellipse([cx - 0.2 * s, my - h, cx + 0.2 * s, my + h], fill=(120, 20, 40), outline=DARK, width=max(2, int(0.03 * s)))
        d.ellipse([cx - 0.11 * s, my + h * 0.2, cx + 0.11 * s, my + h * 0.9], fill=(240, 100, 120))
    elif expr in ("happy", "heart", "wink"):
        d.chord([cx - 0.25 * s, my - 0.18 * s, cx + 0.25 * s, my + 0.22 * s], 0, 180, fill=(120, 20, 40), outline=DARK, width=max(2, int(0.03 * s)))
    elif expr in ("sad", "tired"):
        d.arc([cx - 0.2 * s, my, cx + 0.2 * s, my + 0.25 * s], 200, 340, fill=DARK, width=max(3, int(0.05 * s)))
    elif expr == "bored":
        d.line([cx - 0.16 * s, my + 0.05 * s, cx + 0.16 * s, my + 0.02 * s], fill=DARK, width=max(3, int(0.05 * s)))
    else:
        d.arc([cx - 0.18 * s, my - 0.12 * s, cx + 0.18 * s, my + 0.12 * s], 20, 160, fill=DARK, width=max(3, int(0.05 * s)))
    if expr in ("heart", "happy", "wink") or lashes:
        for sx in (-1, 1): d.ellipse([cx + sx * 0.55 * s - 0.1 * s, cy + 0.28 * s, cx + sx * 0.55 * s + 0.1 * s, cy + 0.38 * s], fill=(255, 120, 150, 160))

def limbs(d, cx, top, bot, w, s, t, arms="down", legs=True, col=DARK, shoe=DARK, wave=0.0):
    lw = max(4, int(0.09 * s))
    for sx in (-1, 1):
        sh = (cx + sx * w / 2, top + (bot - top) * 0.45)
        if arms == "up":
            hand = (cx + sx * (w / 2 + 0.5 * s), top - 0.2 * s + 0.1 * s * math.sin(t * 9 + sx))
        elif arms == "heart":
            hand = (cx + sx * 0.12 * s, top + (bot - top) * 0.2)
        elif arms == "wave" and sx > 0:
            hand = (cx + w / 2 + 0.45 * s, top + 0.1 * s + 0.25 * s * math.sin(t * 10))
        else:
            hand = (cx + sx * (w / 2 + 0.35 * s), top + (bot - top) * 0.75)
        el = ((sh[0] + hand[0]) / 2 + sx * 0.15 * s, (sh[1] + hand[1]) / 2 + 0.1 * s)
        d.line([sh, el, hand], fill=col, width=lw, joint="curve")
        d.ellipse([hand[0] - 0.11 * s, hand[1] - 0.11 * s, hand[0] + 0.11 * s, hand[1] + 0.11 * s], fill=WHITE, outline=col, width=max(2, lw // 2))
        if legs:
            hip = (cx + sx * w * 0.22, bot)
            ft = (cx + sx * w * 0.3, bot + 0.6 * s)
            d.line([hip, ft], fill=col, width=lw)
            d.ellipse([ft[0] - 0.18 * s + sx * 0.06 * s, ft[1] - 0.08 * s, ft[0] + 0.18 * s + sx * 0.06 * s, ft[1] + 0.1 * s], fill=shoe)

# ---------- personajes
def movil_char(img, cx, cy, s, t, expr="neutral", m=0.0, look=(0, 0), screen=None, arms="down", legs=False, sweat=False):
    d = ImageDraw.Draw(img, "RGBA")
    w, h = 1.15 * s, 2.15 * s
    x0, y0 = cx - w / 2, cy - h * 0.42
    limbs(d, cx, y0, y0 + h, w, s, t, arms, legs)
    d.rounded_rectangle([x0, y0, x0 + w, y0 + h], 0.2 * s, fill=(28, 28, 36), outline=(140, 145, 160), width=max(3, int(0.04 * s)))
    sx0, sy0, sx1, sy1 = x0 + 0.07 * s, y0 + 0.09 * s, x0 + w - 0.07 * s, y0 + h - 0.09 * s
    if screen == "resenas":
        scr = C.phone_screen("resenas", 0, t).resize((int(sx1 - sx0), int(sy1 - sy0)), Image.LANCZOS)
        img.paste(scr, (int(sx0), int(sy0)), rrect_mask(scr.width, scr.height, int(0.14 * s)))
        d = ImageDraw.Draw(img, "RGBA")
    else:
        top = (255, 200, 220) if expr == "heart" else (190, 225, 255)
        d.rounded_rectangle([sx0, sy0, sx1, sy1], 0.14 * s, fill=top)
        d.rounded_rectangle([cx - 0.18 * s, sy0 + 0.06 * s, cx + 0.18 * s, sy0 + 0.16 * s], 0.05 * s, fill=(28, 28, 36))
        face(d, cx, cy - 0.15 * s, 0.5 * s, expr, m, look, t, lid=top)
        if sweat:
            d.ellipse([cx + 0.35 * s, cy - 0.65 * s, cx + 0.48 * s, cy - 0.45 * s], fill=(120, 190, 255))
            # batería baja
            d.rounded_rectangle([cx - 0.2 * s, sy1 - 0.3 * s, cx + 0.15 * s, sy1 - 0.14 * s], 0.03 * s, outline=DARK, width=3)
            d.rectangle([cx - 0.18 * s, sy1 - 0.28 * s, cx - 0.13 * s, sy1 - 0.16 * s], fill=RED)
    return img

def papel_char(img, cx, cy, s, t, expr="neutral", m=0.0, look=(0, 0), arms="down", legs=False):
    d = ImageDraw.Draw(img, "RGBA")
    w, h = 1.35 * s, 1.75 * s
    x0, y0 = cx - w / 2, cy - h * 0.4
    limbs(d, cx, y0, y0 + h, w, s, t, arms, legs)
    r = np.random.default_rng(7)
    pts = []
    for k in range(5): pts.append((x0 + w * k / 4, y0 + r.uniform(-0.04, 0.04) * s))
    for k in range(1, 5): pts.append((x0 + w + r.uniform(-0.04, 0.04) * s, y0 + h * k / 4))
    for k in range(3, -1, -1): pts.append((x0 + w * k / 4, y0 + h + r.uniform(-0.04, 0.04) * s))
    for k in range(3, 0, -1): pts.append((x0 + r.uniform(-0.04, 0.04) * s, y0 + h * k / 4))
    d.polygon(pts, fill=(250, 248, 238), outline=(170, 165, 150))
    for k in range(6): d.line([x0 + 0.05 * s, y0 + 0.25 * s + k * 0.26 * s, x0 + w - 0.05 * s, y0 + 0.25 * s + k * 0.26 * s], fill=(170, 200, 235), width=2)
    hand = font("/usr/share/fonts/truetype/freefont/FreeSerifItalic.ttf", max(10, int(0.17 * s)))
    d.text((x0 + 0.12 * s, y0 + 1.25 * s), "www.barpaco-", font=hand, fill=(30, 60, 170))
    d.text((x0 + 0.12 * s, y0 + 1.48 * s), "melila.es/carta?", font=hand, fill=(30, 60, 170))
    face(d, cx, cy - 0.12 * s, 0.5 * s, expr, m, look, t, lid=(250, 248, 238))
    return img

CHALK = "/usr/share/fonts/truetype/freefont/FreeSerifBoldItalic.ttf"
def pizarra_char(img, cx, cy, s, t, expr="neutral", m=0.0, look=(0, 0), arms="down", legs=False, nombres=0.0):
    d = ImageDraw.Draw(img, "RGBA")
    w, h = 1.5 * s, 1.8 * s
    x0, y0 = cx - w / 2, cy - h * 0.42
    limbs(d, cx, y0, y0 + h, w, s, t, arms, False, col=(110, 70, 35))
    if legs:   # patas de caballete
        for sx in (-1, 1): d.line([cx + sx * w * 0.35, y0 + h, cx + sx * w * 0.55, y0 + h + 0.7 * s], fill=(110, 70, 35), width=max(6, int(0.12 * s)))
    d.polygon([(x0 + 0.06 * w, y0), (x0 + 0.94 * w, y0), (x0 + w, y0 + h), (x0, y0 + h)], fill=(120, 78, 40))
    bx0, by0, bx1, by1 = x0 + 0.1 * w, y0 + 0.06 * h, x0 + 0.9 * w, y0 + 0.94 * h
    d.rectangle([bx0, by0, bx1, by1], fill=(36, 60, 48))
    fc = font(CHALK, max(10, int(0.17 * s)))
    d.text((cx, by0 + 0.16 * s), "BÚSCANOS", font=fc, fill=(240, 240, 230), anchor="mm")
    d.text((cx, by0 + 0.36 * s), "EN GOOGLE", font=fc, fill=(240, 240, 230), anchor="mm")
    face(d, cx, cy + 0.05 * s, 0.45 * s, expr, m, look, t, lid=(36, 60, 48))
    # nombres que se va inventando, tachados
    if nombres > 0:
        fn = font(CHALK, max(10, int(0.13 * s)))
        for k, nm in enumerate(["bar Paco", "Paco's bar", "bar de Paco"]):
            q = clamp01(nombres * 3 - k)
            if q <= 0: continue
            y = by1 - 0.42 * s + k * 0.0 - (2 - k) * 0.0
            yy = by1 - (0.55 - k * 0.17) * s
            d.text((bx0 + 0.08 * s, yy), nm[:int(len(nm) * q)], font=fn, fill=(250, 230, 120), anchor="lm")
            if q >= 1 and k < 2: d.line([bx0 + 0.06 * s, yy, bx0 + 0.08 * s + d.textlength(nm, font=fn), yy], fill=(255, 90, 90), width=max(3, int(0.03 * s)))
    return img

def qr_modules():
    r = np.random.default_rng(21); g = r.random((25, 25)) > 0.5
    for (oy, ox) in ((0, 0), (0, 18), (18, 0)):
        g[oy:oy + 7, ox:ox + 7] = True; g[oy + 1:oy + 6, ox + 1:ox + 6] = False; g[oy + 2:oy + 5, ox + 2:ox + 5] = True
    return g
QRM = qr_modules()
def qr_char(img, cx, cy, s, t, expr="neutral", m=0.0, look=(0, 0), arms="down", legs=False, blur=0):
    lay = Image.new("RGBA", img.size, (0, 0, 0, 0)); d = ImageDraw.Draw(lay)
    w = 1.7 * s; x0, y0 = cx - w / 2, cy - w * 0.45
    limbs(d, cx, y0, y0 + w, w, s, t, arms, legs)
    d.rounded_rectangle([x0 - 0.08 * s, y0 - 0.08 * s, x0 + w + 0.08 * s, y0 + w + 0.08 * s], 0.08 * s, fill=WHITE, outline=(60, 60, 60), width=3)
    c = w / 25
    for i in range(25):
        for j in range(25):
            if QRM[i, j]: d.rectangle([x0 + j * c, y0 + i * c, x0 + (j + 1) * c, y0 + (i + 1) * c], fill=(15, 15, 20))
    d.rounded_rectangle([cx - 0.62 * s, cy - 0.45 * s, cx + 0.62 * s, cy + 0.6 * s], 0.15 * s, fill=WHITE)
    face(d, cx, cy - 0.05 * s, 0.5 * s, expr, m, look, t, lid=WHITE)
    # monóculo de «exigente»
    d.ellipse([cx + 0.1 * s, cy - 0.3 * s, cx + 0.42 * s + 0.2 * s, cy + 0.2 * s], outline=GOLD, width=max(3, int(0.04 * s)))
    if blur: lay = lay.filter(ImageFilter.GaussianBlur(blur))
    return over(img, lay)

CARDIMG = TAG
def tarjeta_char(img, cx, cy, s, t, expr="wink", m=0.0, look=(0, 0), arms="down", legs=False, sheen=None):
    d = ImageDraw.Draw(img, "RGBA")
    w = 1.6 * s; hh = w * THh / TW
    x0, y0 = cx - w / 2, cy - hh * 0.45
    limbs(d, cx, y0, y0 + hh, w, s, t, arms, legs, shoe=RED)
    tex = tag_tex(sheen if sheen is not None else ((t * 0.4) % 1.6 - 0.3)).resize((int(w), int(hh)), Image.LANCZOS)
    img.paste(tex, (int(x0), int(y0)), tex)
    d = ImageDraw.Draw(img, "RGBA")
    # ojos a los lados de la «G», boquita bajo ella
    s2 = 0.42 * s
    fy = y0 + hh * 0.47
    for sx, fx in ((-1, x0 + w * 0.22), (1, x0 + w * 0.78)):
        if expr == "wink" and sx > 0 and (t % 2.2) < 0.5:
            d.arc([fx - 0.2 * s2, fy - 0.1 * s2, fx + 0.2 * s2, fy + 0.12 * s2], 200, 340, fill=DARK, width=max(3, int(0.08 * s2))); continue
        if expr == "heart": heart(d, fx, fy, 0.3 * s2 * (1 + 0.12 * math.sin(t * 12)), RED); continue
        d.ellipse([fx - 0.26 * s2, fy - 0.32 * s2, fx + 0.26 * s2, fy + 0.32 * s2], fill=WHITE, outline=DARK, width=max(2, int(0.05 * s2)))
        px, py = fx + look[0] * 0.1 * s2, fy + look[1] * 0.12 * s2
        d.ellipse([px - 0.13 * s2, py - 0.15 * s2, px + 0.13 * s2, py + 0.15 * s2], fill=DARK)
        d.ellipse([px - 0.06 * s2, py - 0.1 * s2, px, py - 0.04 * s2], fill=WHITE)
        for k in range(3):
            a = math.radians(205 + k * 32); r0 = 0.32 * s2
            d.line([fx + r0 * 0.8 * math.cos(a), fy + r0 * math.sin(a), fx + (r0 + 0.16 * s2) * 0.8 * math.cos(a), fy + (r0 + 0.16 * s2) * math.sin(a)], fill=DARK, width=max(2, int(0.06 * s2)))
        d.ellipse([fx - 0.2 * s2, fy + 0.4 * s2, fx + 0.2 * s2, fy + 0.55 * s2], fill=(255, 120, 150, 150))
    my = y0 + hh * 0.605
    if m > 0.08:
        hm = (0.03 + 0.1 * m) * s2 * 2
        d.ellipse([cx - 0.18 * s2, my - hm, cx + 0.18 * s2, my + hm], fill=(200, 20, 60), outline=DARK, width=2)
    else:
        d.arc([cx - 0.2 * s2, my - 0.12 * s2, cx + 0.2 * s2, my + 0.1 * s2], 20, 160, fill=(200, 20, 60), width=max(3, int(0.08 * s2)))
    return img

# ---------- fondos
def bg_restaurante():
    img = to_img(grad((95, 22, 45), (45, 10, 25))); d = ImageDraw.Draw(img)
    # ventana con la Avenida de Melilla de noche
    win = photo("avenida").resize((760, 560), Image.LANCZOS, box=(150, 700, 1150, 1437))
    img.paste(win, (270, 230)); d.rectangle([270, 230, 1030, 790], outline=(60, 20, 20), width=22); d.line([650, 230, 650, 790], fill=(60, 20, 20), width=14)
    for sx, x in ((-1, 270), (1, 1030)):   # cortinas
        d.polygon([(x - sx * 30, 200), (x + sx * 150, 200), (x + sx * 90, 900), (x - sx * 30, 900)], fill=(150, 20, 45))
    # guirnalda de luces
    lights = Image.new("RGB", (BW, BH)); dl = ImageDraw.Draw(lights)
    for k in range(16):
        x = 40 + k * 82; y = 140 + 40 * math.sin(k * 0.8)
        d.ellipse([x - 10, y - 10, x + 10, y + 10], fill=(255, 230, 160)); dl.ellipse([x - 40, y - 40, x + 40, y + 40], fill=(255, 200, 120))
    img = to_img(arr(img) + arr(lights.filter(ImageFilter.GaussianBlur(30))) * 0.5)
    return img

def mesa(img, t, rose=True):
    d = ImageDraw.Draw(img, "RGBA")
    d.rectangle([60, 1420, W - 60, H], fill=(245, 240, 232)); d.ellipse([60, 1330, W - 60, 1510], fill=(255, 250, 244))
    for k in range(8): d.line([100 + k * 125, 1480, 90 + k * 125, H], fill=(225, 218, 208), width=4)
    # vela
    d.rectangle([W / 2 - 22, 1300, W / 2 + 22, 1420], fill=(250, 240, 210))
    fl = 1 + 0.12 * math.sin(t * 17)
    glow = Image.new("RGBA", (W, H), (0, 0, 0, 0)); ImageDraw.Draw(glow).ellipse([W / 2 - 120, 1150, W / 2 + 120, 1390], fill=(255, 180, 80, 120))
    img = over(img, glow.filter(ImageFilter.GaussianBlur(40)))
    d = ImageDraw.Draw(img, "RGBA")
    d.ellipse([W / 2 - 16, 1300 - 70 * fl, W / 2 + 16, 1300], fill=(255, 200, 60)); d.ellipse([W / 2 - 8, 1300 - 40 * fl, W / 2 + 8, 1300], fill=(255, 250, 200))
    if rose:
        d.rectangle([W / 2 + 160, 1330, W / 2 + 200, 1420], fill=(180, 220, 230, 200))
        d.line([W / 2 + 180, 1330, W / 2 + 175, 1230], fill=(40, 120, 50), width=6); heart(d, W / 2 + 175, 1215, 26, RED)
    return img

BG = {}
def bg(name):
    if name not in BG: BG[name] = {"restaurante": bg_restaurante}[name]()
    return BG[name]

def hearts_fx(img, t, n=40, k=1.0, burst=None):
    lay = Image.new("RGBA", (W, H), (0, 0, 0, 0)); d = ImageDraw.Draw(lay)
    for x, y, s, ph, sp in HEARTS[:n]:
        if burst is not None:
            a = ph * 2 * math.pi; r = 80 + burst * (300 + 700 * sp)
            px, py = W / 2 + r * math.cos(a), burst_c[1] + r * math.sin(a) - burst * 200
            al = int(255 * clamp01(1.3 - burst))
        else:
            px = (x * W + 40 * math.sin(t + ph * 6)) % W; py = (y * H - t * (60 + 100 * sp)) % H; al = int(150 * k)
        heart(d, px, py, 14 + 26 * s, (255, 60 + int(80 * sp), 120, al))
    return over(img, lay)
burst_c = (W / 2, 1100)

def spotlight(img, cx, k=0.7):
    a = arr(img)
    cone = np.clip(1 - np.abs(xx0 - cx) / (150 + yy0 * 0.25), 0, 1)
    return to_img(a * (1 - k) + a * k * (0.25 + 1.3 * cone[..., None]))

def zoomed(img, z, cx=W / 2, cy=H / 2):
    if z <= 1.001: return img
    cw, ch = W / z, H / z
    cx = min(max(cx, cw / 2), W - cw / 2); cy = min(max(cy, ch / 2), H - ch / 2)
    return img.resize((W, H), Image.BILINEAR, box=(cx - cw / 2, cy - ch / 2, cx + cw / 2, cy + ch / 2))

def resto(p, z0=1.0, z1=1.05, blur=0):
    img = cam(bg("restaurante"), p, z0, z1)
    return img.filter(ImageFilter.GaussianBlur(blur)) if blur else img

# ------------------------------------------------------------------ rótulos
def pill(d, cx, cy, txt, f, bg_, fg, pad=26, r=None):
    tw = d.textlength(txt, font=f)
    d.rounded_rectangle([cx - tw / 2 - pad, cy - f.size * 0.68, cx + tw / 2 + pad, cy + f.size * 0.68], r or f.size, fill=bg_)
    d.text((cx, cy), txt, font=f, fill=fg, anchor="mm")

def title_layer(t):
    cur = [x for x in TITLES if x[0] <= t < x[1]]
    if not cur: return None
    a, b, lines, style, yc = cur[0]
    age = t - a; fade = min(clamp01(age / 0.12), clamp01((b - t) / 0.15))
    lay = Image.new("RGBA", (W, H), (0, 0, 0, 0)); d = ImageDraw.Draw(lay)
    al = int(255 * fade)
    if style == "logo":
        sc = 0.6 + 0.4 * back_out(age / 0.3)
        heart(d, W / 2, yc + 60, 300 * sc, PINK + (int(230 * fade),))
        d.text((W / 2, yc - 20), lines[0], font=font(F_BLACK, int(120 * sc)), fill=WHITE + (al,), anchor="mm", stroke_width=6, stroke_fill=(150, 0, 60, al))
        d.text((W / 2, yc + 110), lines[1], font=font(F_BLACK, int(96 * sc)), fill=WHITE + (al,), anchor="mm", stroke_width=6, stroke_fill=(150, 0, 60, al))
        return lay
    if style == "cita":
        x = -700 + 760 * ease_out(age / 0.35)
        d.rounded_rectangle([x, yc - 70, x + 640, yc - 10], 20, fill=PINK + (al,))
        d.text((x + 24, yc - 40), lines[0], font=font(F_BLACK, 44), fill=WHITE + (al,), anchor="lm")
        d.rounded_rectangle([x, yc, x + 900, yc + 110], 24, fill=WHITE + (al,))
        d.text((x + 24, yc + 55), lines[1], font=font(F_BLACK, 76), fill=DARK + (al,), anchor="lm")
        return lay
    if style == "equis":
        sc = 2.0 - 1.0 * ease_out(age / 0.15)
        r_ = 230 * sc; w_ = int(70 * sc)
        d.line([W / 2 - r_, yc - r_, W / 2 + r_, yc + r_], fill=RED + (al,), width=w_); d.line([W / 2 + r_, yc - r_, W / 2 - r_, yc + r_], fill=RED + (al,), width=w_)
        return lay
    if style == "match":
        sc = 0.4 + 0.6 * back_out(age / 0.25)
        f = font(F_BLACK, int(200 * sc))
        d.text((W / 2, yc), lines[0], font=f, fill=WHITE + (al,), anchor="mm", stroke_width=int(14 * sc), stroke_fill=PINK + (al,))
        return lay
    if style == "triste":
        y = yc
        for i, ln in enumerate(lines):
            li = clamp01((age - i * 0.2) / 0.3) * fade
            d.text((W / 2, y + i * 120), ln, font=font(F_BLACK, 110), fill=(200, 210, 230, int(255 * li)), anchor="mm", stroke_width=8, stroke_fill=(30, 30, 60, int(255 * li)))
        return lay
    if style == "final":
        y = yc - 380
        for i, ln in enumerate(lines):
            li = clamp01((age - i * 0.15) / 0.22) * fade
            hl = "*" in ln; txt = ln.replace("*", "")
            f = font(F_BLACK, 110 if hl else 84)
            while d.textlength(txt, font=f) > W - 90: f = font(F_BLACK, f.size - 4)
            f2 = font(F_BLACK, max(10, int(f.size * (0.75 + 0.25 * back_out(li)))))
            if hl:
                tw = d.textlength(txt, font=f2)
                col = PINK if i == 1 else (GOLD if i == 3 else WHITE)
                d.rounded_rectangle([W / 2 - tw / 2 - 24, y + 4, W / 2 + tw / 2 + 24, y + f2.size * 1.15], 30, fill=col + (int(245 * li),))
                d.text((W / 2, y + f2.size * 0.6), txt, font=f2, fill=(WHITE if i == 1 else DARK) + (int(255 * li),), anchor="mm")
            else:
                d.text((W / 2, y + f2.size * 0.6), txt, font=f2, fill=WHITE + (int(255 * li),), anchor="mm", stroke_width=6, stroke_fill=(120, 0, 50, int(230 * li)))
            y += (140 if hl else 105)
        return lay
    return None

def subtitle_layer(t, timing):
    for a, b, who, text in timing:
        if a <= t < b + 0.1:
            words = text.split(" ")
            groups = []; cur = []
            for w_ in words:
                cur.append(w_)
                if len(cur) >= 4 or w_.endswith(("…", ".", "?", "!", ",", ":")): groups.append(cur); cur = []
            if cur: groups.append(cur)
            flat = [w_ for g in groups for w_ in g]
            wl = np.array([len(w_) + 2 for w_ in flat], float)
            edges = a + np.concatenate([[0], np.cumsum(wl) / wl.sum() * (b - a)])
            wi = int(min(len(flat) - 1, max(0, np.searchsorted(edges, t, "right") - 1)))
            acc = 0
            for g in groups:
                if wi < acc + len(g): break
                acc += len(g)
            lay = Image.new("RGBA", (W, H), (0, 0, 0, 0)); d = ImageDraw.Draw(lay)
            f = font(F_BLACK, 74)
            full = " ".join(g)
            while d.textlength(full, font=f) > W - 110: f = font(F_BLACK, f.size - 4)
            y = 1640; col = SPK_COL[who]
            pill(d, W / 2, y - 100, SPEAKER[who], font(F_BOLD, 34), col + (240,), DARK)
            sp = d.textlength(" ", font=f) + 6
            x = (W - d.textlength(full, font=f) - sp * (len(g) - 1)) / 2
            for j, w_ in enumerate(g):
                gi = acc + j; on = gi == wi; age = t - edges[gi]
                k = 0.12 * math.exp(-age * 12) if on and age >= 0 else 0
                ff = font(F_BLACK, int(f.size * (1 + k))); wb = d.textlength(w_, font=f)
                d.text((x + wb / 2, y), w_, font=ff, fill=(col if on else WHITE) + (255,), anchor="mm", stroke_width=8, stroke_fill=(0, 0, 0, 255))
                x += wb + sp
            return lay
    return None

# ------------------------------------------------------------------ planos
ML, MR = 270, 800     # posiciones en la mesa: móvil (izq.) y cita (dcha.)
def shot_frame(name, t, a, b):
    p = clamp01((t - a) / (b - a))
    if name == "intro":
        img = resto(p, 1.08, 1.0)
        img = movil_char(img, ML, 1010, 225, t, "happy", 0, (0.6, 0), arms="wave")
        img = mesa(img, t)
        return hearts_fx(img, t, 30, 0.8)
    if name == "movil_espera":
        img = resto(0.5, 1.4, 1.4, 10)
        img = movil_char(img, W / 2, 960, 360 + 40 * p, t, "happy", mouth("presentador", t) * 0, (math.sin(t * 6), 0), arms="up")
        return hearts_fx(img, t, 30, 0.8)
    if name == "cita_pizarra":
        img = resto(p, 1.0, 1.06)
        img = movil_char(img, ML, 1010, 225, t, "neutral", 0, (1, 0.2))
        img = pizarra_char(img, MR, 970, 200, t, "happy", mouth("pizarra", t), (-1, 0))
        return mesa(img, t)
    if name == "pizarra_cerca":
        img = resto(0.5, 1.5, 1.5, 12)
        return pizarra_char(img, W / 2, 900, 420 + 30 * p, t, "sad" if p > 0.7 else "neutral", mouth("pizarra", t), (0.5 * math.sin(t * 5), -0.5), arms="up", nombres=p)
    if name == "movil_duda":
        img = resto(0.5, 1.45, 1.45, 10)
        img = movil_char(img, W / 2, 960, 390, t, "sad", mouth("movil", t), (0.8 * math.sin(t * 7), -0.5), arms="up")
        d = ImageDraw.Draw(img, "RGBA")
        for i, q in enumerate("¿?¿"):
            d.text((W / 2 - 260 + i * 260, 330 - 30 * math.sin(t * 5 + i)), q, font=font(F_BLACK, 150), fill=(255, 230, 120, 230), anchor="mm", stroke_width=6, stroke_fill=DARK)
        return img
    if name == "perdedores":
        img = to_img(arr(resto(0.5, 1.2, 1.25, 8)) * 0.45 * np.array([0.8, 0.85, 1.1]))
        img = papel_char(img, 220, 1050, 150, t, "sad", 0, (0, 0.5))
        img = pizarra_char(img, 540, 1030, 150, t, "sad", 0, (0, 0.5))
        img = qr_char(img, 860, 1040, 130, t, "sad", 0, (0, 0.5))
        d = ImageDraw.Draw(img, "RGBA")
        d.rectangle([0, 1300, W, H], fill=(70, 40, 30)); d.rectangle([0, 1300, W, 1340], fill=(110, 70, 45))   # barra
        for x in (220, 540, 860):   # vasos
            d.rectangle([x - 30, 1220, x + 30, 1300], fill=(200, 220, 230, 160))
        # lluvia de tristeza
        r = np.random.default_rng(int(t * 30))
        for _ in range(60):
            x = r.uniform(0, W); y = r.uniform(0, H)
            d.line([x, y, x + 6, y + 40], fill=(180, 200, 255, 110), width=2)
        return img
    if name in ("entra_papel", "entra_pizarra", "entra_qr", "entra_tarjeta"):
        img = resto(0.5, 1.0, 1.0)
        if name == "entra_tarjeta":
            img = to_img(arr(img) * 0.45); img = spotlight(img, MR, 0.8)
        x = W + 300 - (W + 300 - MR) * ease_out(p / (0.7 if name == "entra_tarjeta" else 0.4))
        bob = 20 * abs(math.sin(t * 9)) if p < 0.4 else 0
        img = movil_char(img, ML, 1010, 225, t, "heart" if (name == "entra_tarjeta" and p > 0.5) else "neutral", 0, (1, 0))
        if name == "entra_papel": img = papel_char(img, x, 980 - bob, 225, t, "happy", mouth("papel", t), (-1, 0), arms="wave", legs=True)
        if name == "entra_qr": img = qr_char(img, x, 980 - bob, 190, t, "neutral", 0, (-1, 0), legs=True)
        if name == "entra_pizarra": img = pizarra_char(img, x, 960 - bob, 200, t, "happy", 0, (-1, 0), arms="wave", legs=True)
        if name == "entra_tarjeta":
            img = tarjeta_char(img, x, 950 - bob, 215, t, "wink", 0, (-1, 0), arms="wave", legs=True)
            img = hearts_fx(img, t, 40, 0.9)
        img = mesa(img, t)
        return img
    if name == "cita_papel":
        img = resto(p, 1.0, 1.06)
        img = movil_char(img, ML, 1010, 225, t, "bored", 0, (1, 0.2))
        img = papel_char(img, MR, 980, 225, t, "happy", mouth("papel", t), (-1, 0))
        return mesa(img, t)
    if name == "papel_cerca":
        img = resto(0.5, 1.5, 1.5, 12)
        img = papel_char(img, W / 2, 900, 380 + 40 * p, t, "happy", mouth("papel", t), (0, 0), arms="up")
        d = ImageDraw.Draw(img, "RGBA")
        for k, ch in enumerate("www./barpaco-melila"):
            ang = k * 0.9 + t * 1.5; r = 480 + 40 * math.sin(t * 3 + k)
            d.text((W / 2 + r * math.cos(ang), 950 + r * math.sin(ang) * 1.1), ch, font=font("/usr/share/fonts/truetype/freefont/FreeSerifItalic.ttf", 90),
                   fill=(40, 70, 180, 230), anchor="mm", stroke_width=3, stroke_fill=WHITE)
        return img
    if name in ("movil_no1", "movil_no2"):
        img = resto(0.5, 1.45, 1.45, 10)
        img = movil_char(img, W / 2, 960, 380 + 30 * p, t, "bored" if name == "movil_no1" else "tired", mouth("movil", t), (0, 0), sweat=(name == "movil_no2"))
        return img
    if name == "cita_qr":
        img = resto(p, 1.0, 1.06)
        tilt = 25 * math.sin(t * 7)
        img = movil_char(img, ML + tilt, 1010, 225, t, "tired", 0, (1, 0), arms="up")
        img = qr_char(img, MR, 980, 190, t, "angry", mouth("qr", t), (-1, 0))
        return mesa(img, t)
    if name == "visor_qr":
        img = resto(0.5, 1.3, 1.3, 16)
        jx, jy = 40 * math.sin(t * 11), 30 * math.cos(t * 13)
        blur = 10 * abs(math.sin(t * 2.5))
        img = qr_char(img, W / 2 + jx, 960 + jy, 330, t, "angry", mouth("qr", t), (0, 0), blur=blur)
        d = ImageDraw.Draw(img, "RGBA")
        L = 120; m_ = 140
        for (x, y, sx, sy) in [(m_, 300, 1, 1), (W - m_, 300, -1, 1), (m_, 1450, 1, -1), (W - m_, 1450, -1, -1)]:
            d.line([x, y, x + sx * L, y], fill=(255, 220, 0), width=10); d.line([x, y, x, y + sy * L], fill=(255, 220, 0), width=10)
        pill(d, W / 2, 210, "Enfocando…" if (t * 2) % 1 < 0.7 else "Enfocando", font(F_BOLD, 46), (0, 0, 0, 170), WHITE)
        d.ellipse([W / 2 - 55, 1720 - 55, W / 2 + 55, 1720 + 55], outline=WHITE, width=10)
        return img
    if name == "tarjeta_cerca":
        img = to_img(arr(resto(0.5, 1.4, 1.4, 14)) * 0.55); img = spotlight(img, W / 2, 0.6)
        img = tarjeta_char(img, W / 2, 920, 380 + 40 * ease(p), t, "wink", mouth("tarjeta", t), (0, 0), arms="heart")
        return hearts_fx(img, t, 40, 0.9)
    if name == "toque":
        img = resto(0.5, 1.15, 1.15, 6)
        lean = ease(p / 0.3)
        img = tarjeta_char(img, 730, 980, 230, t, "heart" if p > 0.3 else "wink", 0, (-1, 0))
        img = movil_char(img, 280 + 200 * lean, 1010, 230, t, "heart" if p > 0.3 else "happy", 0, (1, 0), arms="up" if p > 0.3 else "down")
        if p > 0.3:
            img = ripple(img, 560, 1000, (p - 0.3) * 1.5, col=PINK, n=3)
            global burst_c
            burst_c = (W / 2, 1000)
            img = hearts_fx(img, t, 50, 1, burst=(p - 0.3) / 0.7)
        if 0.3 < p < 0.38: img = to_img(arr(img) + 120)
        return mesa(img, t, rose=False)
    if name == "movil_amor":
        img = resto(0.5, 1.45, 1.45, 10)
        img = movil_char(img, W / 2, 960, 400, t, "heart", mouth("movil", t), (0, 0), arms="up")
        return hearts_fx(img, t, 50, 1.0)
    if name == "pantalla_resenas":
        img = resto(0.5, 1.45, 1.45, 14)
        img = movil_char(img, W / 2, 900, 470 - 40 * p, t, "heart", 0, (0, 0), screen="resenas", arms="heart")
        return hearts_fx(img, t, 30, 0.7)
    if name in LABELS:
        img = cam(photo(name), ease_out(p), 1.25, 1.05, 0.3, 0)
        # marco en forma de corazón (bordes en rosa)
        mask = Image.new("L", (W, H), 0); dm = ImageDraw.Draw(mask); heart(dm, W / 2, 900, 600, 255)
        mask = mask.filter(ImageFilter.GaussianBlur(25))
        rosa = to_img(np.zeros((H, W, 3)) + np.array([255, 120, 170]))
        img = Image.composite(img, rosa, mask)
        walk = (t * 2) % 1
        img = movil_char(img, W / 2 - 150, 1330 - 12 * abs(math.sin(t * 8)), 95, t, "heart", 0, (1, 0), arms="down", legs=True)
        img = tarjeta_char(img, W / 2 + 120, 1320 - 12 * abs(math.cos(t * 8)), 95, t, "heart", 0, (-1, 0), legs=True)
        d = ImageDraw.Draw(img, "RGBA")
        pill(d, W / 2, 230, LABELS[name], font(F_BLACK, 52), WHITE + (235,), (150, 0, 60))
        return hearts_fx(img, t, 25, 0.6)
    if name == "final":
        a_ = grad((255, 110, 160), (150, 20, 80), W, H)
        img = to_img(a_); img = hearts_fx(img, t, 50, 0.6)
        img = movil_char(img, 370, 430, 150, t, "heart", 0, (1, 0), arms="down")
        img = tarjeta_char(img, 710, 420, 150, t, "heart", 0, (-1, 0))
        d = ImageDraw.Draw(img, "RGBA"); heart(d, 540, 250 - 15 * math.sin(t * 5), 50, RED)
        return img
    raise KeyError(name)

FLASH = [10.1, 16.6, 23.5, 29.1, 32.4, 38.3]
TIMING = json.load(open(os.path.join(HERE, "tmp", "voice_timing.json"))) if os.path.exists(os.path.join(HERE, "tmp", "voice_timing.json")) else []

def frame(t, fi):
    idx = [i for i, s in enumerate(SHOTS) if s[0] <= t < s[1]]
    i = idx[0] if idx else len(SHOTS) - 1
    a, b, name = SHOTS[i]
    img = shot_frame(name, t, a, b)
    if i + 1 < len(SHOTS) and t > b - 0.1:
        img = zoomed(img, 1 + 0.15 * (t - (b - 0.1)) / 0.1)
    x = arr(img)
    lum = x.mean(2, keepdims=True) / 255
    x = x + lum * np.array([10, 0, 6]) + (1 - lum) * np.array([6, -4, 10])          # tono cálido-rosado de «reality»
    x = x * VIG
    for h in FLASH:
        u = t - h
        if 0 <= u < 0.12: x = x + (1 - u / 0.12) * 100
    x += np.repeat(np.repeat(GRAIN[fi % 4], 2, 0), 2, 1)[..., None]
    if t < 0.12: x *= t / 0.12
    img = to_img(x)
    for lay in (title_layer(t), subtitle_layer(t, TIMING)):
        if lay is not None: img = over(img, lay)
    if t > TOTAL - 0.3: img = to_img(arr(img) * max(0, (TOTAL - t) / 0.3))
    return img

def portada():
    img = resto(0.5, 1.12, 1.12, 3)
    img = movil_char(img, 330, 1050, 210, 1.0, "heart", 0, (1, 0), arms="up")
    img = tarjeta_char(img, 780, 1020, 200, 1.0, "wink", 0, (-1, 0), arms="wave")
    img = mesa(img, 1.0)
    img = hearts_fx(img, 1.0, 40, 1.0)
    img = to_img(arr(img) * VIG)
    d = ImageDraw.Draw(img, "RGBA")
    heart(d, W / 2, 330, 330, PINK + (235,))
    d.text((W / 2, 250), "MÓVIL", font=font(F_BLACK, 140), fill=WHITE, anchor="mm", stroke_width=8, stroke_fill=(150, 0, 60))
    d.text((W / 2, 400), "BUSCA PAREJA", font=font(F_BLACK, 104), fill=WHITE, anchor="mm", stroke_width=8, stroke_fill=(150, 0, 60))
    pill(d, W / 2, 1800, "¿QUIÉN SE LLEVA LA CITA? 💘".replace(" 💘", ""), font(F_BLACK, 62), (255, 255, 255, 240), (150, 0, 60))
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
