"""Planos 2D (vista cenital) con medidas estimadas."""
from PIL import Image, ImageDraw, ImageFont
from escenas import W, L, DOOR, WIN

FB = "/usr/share/fonts/opentype/inter/InterDisplay-Bold.otf"
def font(n): return ImageFont.truetype(FB, n)

BG = (246, 243, 236); WALL = (40, 48, 62); TXT = (30, 36, 48)
C_ARM = (236, 168, 72); C_CAMA = (120, 170, 220); C_MESA = (196, 150, 104); C_EST = (170, 190, 170)
C_ESP = (190, 215, 235); C_OLD = (205, 205, 210)

PLANS = {
    "actual": [
        (1.65, 0.35, 2.25, 1.25, C_OLD, "Armario\n0,90 m"),
        (1.25, 1.30, 2.25, 3.25, C_OLD, "Cama"),
        (0.0, 3.15, 1.30, 3.70, C_OLD, "Mesa"),
        (1.30, 3.40, 1.70, 3.70, C_OLD, ""),
        (0.0, 0.25, 0.04, 0.85, C_ESP, ""),
    ],
    "op1": [
        (1.65, 0.0, 2.25, 1.62, C_ARM, "Armario\nen L\na techo"),
        (1.18, 0.0, 1.65, 0.60, C_ARM, ""),
        (1.30, 1.68, 2.25, 3.66, C_CAMA, "Cama\ncon\ncajones"),
        (0.0, 3.15, 1.22, 3.70, C_MESA, "Escritorio"),
        (0.0, 2.20, 0.24, 3.10, C_EST, ""),
        (0.30, 1.05, 1.20, 2.55, (232, 228, 220), "Alfombra"),
    ],
    "op2": [
        (1.65, 0.0, 2.25, 1.05, C_ARM, "Armario"),
        (1.30, 1.10, 2.25, 3.10, C_CAMA, "Cama"),
        (1.90, 1.05, 2.25, 3.25, (236, 168, 72, 120), ""),
        (1.45, 3.25, 2.25, 3.70, C_EST, "Estantes"),
        (0.0, 3.15, 1.45, 3.70, C_MESA, "Escritorio"),
    ],
    "op3": [
        (1.65, 0.0, 2.25, 1.00, C_ARM, "Armario"),
        (1.65, 1.00, 2.25, 2.06, C_CAMA, "Cama\nabatible"),
        (1.65, 2.06, 2.25, 3.15, C_ARM, "Armario"),
        (0.0, 3.15, 1.60, 3.70, C_MESA, "Escritorio"),
        (0.30, 0.95, 1.45, 2.55, (232, 228, 220), "Suelo libre"),
    ],
}


def draw_plan(name, size=(1080, 1920), title=None, s=280):
    img = Image.new("RGB", size, BG); d = ImageDraw.Draw(img, "RGBA")
    ox = (size[0] - W * s) / 2; oy = 250
    P = lambda x, y: (ox + x * s, oy + (L - y) * s)
    # suelo
    d.rectangle([*P(0, L), *P(W, 0)], fill=(255, 253, 248))
    for x0, y0, x1, y1, col, lab in PLANS[name]:
        a, b = P(x0, y1), P(x1, y0)
        d.rounded_rectangle([a, b], 8, fill=col if len(col) == 4 else col + (255,), outline=(60, 60, 70, 180), width=3)
        if lab:
            f = font(34 if len(lab) < 12 else 30)
            d.multiline_text(((a[0] + b[0]) / 2, (a[1] + b[1]) / 2), lab, font=f, fill=TXT, anchor="mm", align="center", spacing=4)
    if name == "op2":
        a, b = P(1.90, 3.25), P(2.25, 1.05)
        d.text(((a[0] + b[0]) / 2, a[1] - 22), "altillos ↑", font=font(26), fill=(150, 90, 20), anchor="mm")
    # muros
    t = 22
    d.rectangle([P(0, L)[0] - t, P(0, L)[1] - t, P(W, L)[0] + t, P(W, L)[1]], fill=WALL)
    d.rectangle([P(0, 0)[0] - t, P(0, 0)[1], P(W, 0)[0] + t, P(W, 0)[1] + t], fill=WALL)
    d.rectangle([P(0, L)[0] - t, P(0, L)[1] - t, P(0, 0)[0], P(0, 0)[1] + t], fill=WALL)
    d.rectangle([P(W, L)[0], P(W, L)[1] - t, P(W, 0)[0] + t, P(W, 0)[1] + t], fill=WALL)
    # ventana
    a, b = P(WIN[0], L), P(WIN[1], L)
    d.rectangle([a[0], a[1] - t, b[0], a[1]], fill=(170, 215, 245))
    d.line([a[0], a[1] - t / 2, b[0], b[1] - t / 2], fill=(255, 255, 255), width=3)
    d.text(((a[0] + b[0]) / 2, a[1] - 48), "ventana", font=font(30), fill=TXT, anchor="mm")
    # puerta con arco
    a, b = P(DOOR[0], 0), P(DOOR[1], 0)
    d.rectangle([a[0], a[1], b[0], a[1] + t], fill=BG)
    r = b[0] - a[0]
    d.arc([a[0] - r, a[1] - r, a[0] + r, a[1] + r], 270, 360, fill=(120, 80, 40), width=3)
    d.line([a[0], a[1], a[0], a[1] - r], fill=(120, 80, 40), width=5)
    d.text(((a[0] + b[0]) / 2, a[1] + 52), "puerta", font=font(30), fill=TXT, anchor="mm")
    # cotas
    y = P(0, 0)[1] + 105
    d.line([P(0, 0)[0], y, P(W, 0)[0], y], fill=TXT, width=3)
    for xx in (P(0, 0)[0], P(W, 0)[0]): d.line([xx, y - 14, xx, y + 14], fill=TXT, width=3)
    d.text(((P(0, 0)[0] + P(W, 0)[0]) / 2, y + 36), "≈ 2,25 m", font=font(40), fill=TXT, anchor="mm")
    x = P(W, 0)[0] + 70
    d.line([x, P(W, L)[1], x, P(W, 0)[1]], fill=TXT, width=3)
    for yy in (P(W, L)[1], P(W, 0)[1]): d.line([x - 14, yy, x + 14, yy], fill=TXT, width=3)
    lab = Image.new("RGBA", (260, 60), (0, 0, 0, 0))
    ImageDraw.Draw(lab).text((130, 30), "≈ 3,70 m", font=font(40), fill=TXT, anchor="mm")
    lab = lab.rotate(90, expand=True)
    img.paste(lab, (int(x + 8), int((P(W, L)[1] + P(W, 0)[1]) / 2 - 130)), lab)
    return img


if __name__ == "__main__":
    import os
    os.makedirs("planos", exist_ok=True)
    for n in PLANS:
        draw_plan(n).save(f"planos/{n}.png")
