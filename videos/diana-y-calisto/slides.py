# Diapositivas (PNG 1920x1080) con el estilo de la presentación de Canva: fondo beige, títulos granate.
import os
from PIL import Image, ImageDraw, ImageFont
HERE = os.path.dirname(os.path.abspath(__file__)); FD = os.path.join(HERE, "assets", "fonts")
f = lambda n, s: ImageFont.truetype(os.path.join(FD, n), s)
TIT = f("playfair-display-latin-800-normal.woff", 130); SUB = f("playfair-display-latin-400-italic.woff", 56)
TXT = f("playfair-display-latin-700-normal.woff", 44); IT = f("playfair-display-latin-400-italic.woff", 42)
BEIGE = (224, 214, 204); MAROON = (74, 15, 15); BROWN = (110, 60, 50)
W, H = 1920, 1080
paint = Image.open(os.path.join(HERE, "assets", "rubens.jpg")).convert("RGB")
os.makedirs(os.path.join(HERE, "diapositivas"), exist_ok=True)

def base(title, sub):
    im = Image.new("RGB", (W, H), BEIGE); d = ImageDraw.Draw(im)
    d.text((140, 110), title, font=TIT, fill=MAROON); d.text((145, 270), sub, font=SUB, fill=MAROON)
    return im, d

def crop(cx, cy, vw, size):
    pw, ph = paint.size; aw = vw * pw; ah = aw * size[1] / size[0]
    x0 = min(max(cx * pw - aw / 2, 0), pw - aw); y0 = min(max(cy * ph - ah / 2, 0), ph - ah)
    return paint.resize(size, Image.LANCZOS, box=(x0, y0, x0 + aw, y0 + ah))

# 1. Relación con una obra literaria
im, d = base("RELACIÓN LITERARIA", "Dante Alighieri · Divina Comedia (h. 1308-1321)")
y = 420
for line in ["Purgatorio, canto XXV (vv. 130-132)", "", "«Al bosco / si tenne Diana, ed Elice caccionne",
             "che di Venere avea sentito il tòsco»"]:
    d.text((145, y), line, font=TXT if line.startswith(("Purg",)) else IT, fill=MAROON if line.startswith("Purg") else BROWN); y += 62
d.text((145, y + 30), "«Diana se quedó en el bosque y expulsó a Hélice,", font=IT, fill=BROWN)
d.text((145, y + 90), "que había probado el veneno de Venus»", font=IT, fill=BROWN)
d.text((145, y + 190), "Hélice = Calisto: el instante que pinta Rubens", font=TXT, fill=MAROON)
d.line([145, 990, 520, 990], fill=MAROON, width=2)
im.paste(crop(0.24, 0.45, 0.45, (480, 600)), (1300, 380))
im.save(os.path.join(HERE, "diapositivas", "relacion_literaria.png"))

# 2. Conclusión
im, d = base("CONCLUSIÓN", "Más que un baño en el bosque")
pts = ["Una historia oculta: engaño, secreto y castigo", "Rubens elige el instante de máxima tensión",
       "Un mito que viaja de Ovidio a Dante y a Rubens", "…y que sigue en el cielo: la Osa Mayor"]
for k, p in enumerate(pts):
    yy = 440 + k * 120; d.ellipse([150, yy + 18, 166, yy + 34], fill=MAROON); d.text((195, yy), p, font=TXT, fill=MAROON)
d.text((145, 930), "¿Fue justa Diana con Calisto?", font=SUB, fill=BROWN)
im.paste(crop(0.66, 0.38, 0.40, (480, 600)), (1300, 380))
im.save(os.path.join(HERE, "diapositivas", "conclusion.png"))
print("ok")
