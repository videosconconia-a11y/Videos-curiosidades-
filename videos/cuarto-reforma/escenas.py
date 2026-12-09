"""Modelos 3D del cuarto: estado actual (medidas estimadas) y tres propuestas."""
from rt import Scene

W, L, H = 2.25, 3.70, 2.55   # ancho x largo x alto (estimado a partir de las fotos)
DOOR = (0.30, 1.10)          # hueco de la puerta en la pared y=0
WIN = (0.25, 1.25, 0.95, 2.10)


def base():
    s = Scene(W, L, H)
    s.window = WIN
    s.lamp = ((1.10, 1.90, 2.18), (0.55, 0.45, 0.32))
    # puerta y marco
    x0, x1 = DOOR
    s.box(x0 - 0.06, 0, 0, x1 + 0.06, 0.025, 2.09, "door")
    s.box(x0, 0, 0, x1, 0.035, 2.03, "door", panels=1, rows=(0.9,))
    s.box(x1 - 0.12, 0.035, 0.98, x1 - 0.04, 0.07, 1.0, "metal")
    # alféizar y persiana
    s.box(WIN[0] - 0.05, L - 0.12, WIN[2] - 0.03, WIN[1] + 0.05, L, WIN[2], "white")
    s.box(WIN[0] - 0.05, L - 0.04, WIN[3] + 0.02, WIN[1] + 0.05, L, WIN[3] + 0.30, "blind")
    # lámpara colgante
    s.box(1.095, 1.895, 2.25, 1.105, 1.905, H, "dark")
    s.sphere((1.10, 1.90, 2.20), 0.10, "lamp")
    # rejilla del aire
    s.box(1.25, 0, 2.20, 1.85, 0.015, 2.35, "white", panels=12)
    return s


def bed(s, x0, y0, x1, y1, head_at_window=True, duvet="duvet", drawers=True, base_mat="white"):
    s.box(x0, y0, 0.0, x1, y1, 0.32, base_mat, panels=2 if drawers else 0, rows=(0.04, 0.30) if drawers else ())
    s.box(x0 + 0.03, y0 + 0.03, 0.32, x1 - 0.01, y1 - 0.02, 0.50, duvet)
    s.box(x0 + 0.02, y0 + 0.02, 0.32, x1, y0 + 0.35, 0.53, duvet)   # pliegue
    py = (y1 - 0.42, y1 - 0.06) if head_at_window else (y0 + 0.06, y0 + 0.42)
    s.box(x0 + 0.10, py[0], 0.50, x1 - 0.08, py[1], 0.64, "pillow")
    s.box(x0 + 0.18, py[0] - 0.16, 0.50, x0 + 0.55, py[0] - 0.02, 0.70, "cushion")


def desk(s, x0, x1, y0=3.15, top="oak", chair=True, drawer_unit=True):
    s.box(x0, y0, 0.72, x1, L, 0.76, top)
    s.box(x0, y0 + 0.02, 0, x0 + 0.03, L, 0.72, "white")
    if drawer_unit:
        s.box(x1 - 0.42, y0 + 0.05, 0, x1, L, 0.72, "white", panels=1, rows=(0.24, 0.48))
    else:
        s.box(x1 - 0.03, y0 + 0.02, 0, x1, L, 0.72, "white")
    cx = (x0 + x1) / 2 - 0.1
    s.box(cx - 0.28, L - 0.18, 1.02, cx + 0.28, L - 0.15, 1.36, "black")     # monitor
    s.box(cx - 0.26, L - 0.185, 1.04, cx + 0.26, L - 0.18, 1.34, "screen")
    s.box(cx - 0.03, L - 0.16, 0.76, cx + 0.03, L - 0.12, 1.03, "dark")
    s.box(cx - 0.12, L - 0.20, 0.76, cx + 0.12, L - 0.10, 0.77, "dark")
    s.box(cx - 0.22, L - 0.40, 0.76, cx + 0.22, L - 0.26, 0.785, "dark")    # teclado
    s.box(x0 + 0.08, L - 0.20, 0.76, x0 + 0.20, L - 0.08, 0.90, "pot")      # planta
    s.sphere((x0 + 0.14, L - 0.14, 0.99), 0.11, "green")
    if chair:
        cy = y0 - 0.35
        s.box(cx - 0.24, cy - 0.22, 0.44, cx + 0.24, cy + 0.22, 0.52, "black")
        s.box(cx - 0.22, cy - 0.30, 0.55, cx + 0.22, cy - 0.24, 1.10, "black")
        s.box(cx - 0.03, cy - 0.03, 0.08, cx + 0.03, cy + 0.03, 0.44, "dark")
        s.box(cx - 0.28, cy - 0.03, 0.04, cx + 0.28, cy + 0.03, 0.08, "dark")
        s.box(cx - 0.03, cy - 0.28, 0.04, cx + 0.03, cy + 0.28, 0.08, "dark")


def shelf(s, y0, y1, z, depth=0.24, books=True, x_wall=0.0):
    s.box(x_wall, y0, z, x_wall + depth, y1, z + 0.03, "white")
    if books:
        s.box(x_wall + 0.02, y0 + 0.05, z + 0.03, x_wall + 0.20, y0 + (y1 - y0) * 0.55, z + 0.26, "books")
        s.box(x_wall + 0.05, y1 - 0.20, z + 0.03, x_wall + 0.15, y1 - 0.10, z + 0.15, "pot")
        s.sphere((x_wall + 0.10, y1 - 0.15, z + 0.22), 0.08, "green")


def wardrobe_y(s, x0, y0, x1, y1, z1, panels, top=None, handles=True, mat="white"):
    """Armario contra la pared derecha (frente mirando a -x)."""
    rows = (0.06,) + ((top,) if top else ())
    s.box(x0, y0, 0, x1, y1, z1, mat, panels=panels, rows=rows)
    if handles:
        w = (y1 - y0) / panels
        for i in range(panels):
            yc = y0 + w * (i + 0.5)
            off = 0.12 if i % 2 == 0 else -0.12
            yh = yc + w / 2 - 0.05 if i % 2 == 0 else yc - w / 2 + 0.05
            s.box(x0 - 0.015, yh - 0.012, 1.0, x0, yh + 0.012, 1.25, "metal")


# ------------------------------------------------------------------ escenas
def actual():
    s = base()
    # armario actual (2 puertas + 2 cajones azules)
    s.box(1.65, 0.35, 0, 2.25, 1.25, 0.70, "blue", panels=1, rows=(0.35,))
    s.box(1.65, 0.35, 0.70, 2.25, 1.25, 2.05, "white", panels=2)
    s.box(1.635, 0.74, 1.20, 1.65, 0.78, 1.35, "metal"); s.box(1.635, 0.82, 1.20, 1.65, 0.86, 1.35, "metal")
    # cama con nido azul
    s.box(1.25, 1.30, 0, 2.25, 3.25, 0.22, "blue", panels=1)
    s.box(1.25, 1.30, 0.22, 2.25, 3.25, 0.32, "white")
    s.box(1.25, 1.25, 0, 2.25, 1.30, 1.05, "white")
    s.box(2.21, 1.30, 0.3, 2.25, 3.25, 0.95, "white")
    bed(s, 1.27, 1.32, 2.20, 3.22, duvet="duvet_blue", drawers=False)
    # escritorio azul y estantería junto a la ventana
    desk(s, 0.0, 1.30, top="blue", drawer_unit=False)
    s.box(1.30, 3.40, 0, 1.70, L, 1.90, "white", rows=(0.45, 0.85, 1.25, 1.6))
    s.box(1.33, 3.45, 0.47, 1.67, L, 0.75, "books"); s.box(1.33, 3.45, 1.27, 1.67, L, 1.50, "books")
    # baldas en la pared izquierda y espejo
    shelf(s, 1.9, 2.6, 1.75, books=True); shelf(s, 1.9, 2.6, 1.35, books=False)
    s.box(0, 0.25, 0.35, 0.02, 0.85, 1.85, "mirror")
    return s


def op1():
    """Armario en L a techo en la esquina de la puerta + cama con cajones + escritorio de madera."""
    s = base()
    # tramo largo sobre la pared derecha (frente a -x) y tramo corto sobre la pared de la puerta (frente a +y)
    wardrobe_y(s, 1.65, 0.0, 2.25, 1.62, H, panels=3, top=2.12)
    s.box(1.18, 0.0, 0, 1.65, 0.60, H, "white", panels=1, rows=(0.06, 2.12))
    s.box(1.20, 0.60, 0.10, 1.63, 0.61, 2.08, "mirror")
    # cama con cajones, cabecero de madera
    bed(s, 1.30, 1.68, 2.25, 3.66)
    s.box(1.30, 3.66, 0.30, 2.25, L, 1.05, "oak")
    s.box(1.50, 3.62, 0.80, 2.05, 3.66, 0.82, "led")
    # escritorio y baldas
    desk(s, 0.0, 1.22)
    shelf(s, 2.2, 3.1, 1.30); shelf(s, 2.2, 3.1, 1.70, books=False)
    s.box(0.02, 2.35, 1.73, 0.14, 2.45, 1.95, "pot")
    # perchero de pared junto a la puerta y alfombra
    s.box(0, 0.25, 1.62, 0.04, 0.95, 1.70, "oak")
    for yy in (0.35, 0.55, 0.75):
        s.box(0.04, yy, 1.60, 0.09, yy + 0.03, 1.64, "metal")
    s.box(0.30, 1.05, 0, 1.20, 2.55, 0.012, "rug")
    return s


def op2():
    """Armario a techo + puente de altillos sobre la cama + columna de estantes."""
    s = base()
    wardrobe_y(s, 1.65, 0.0, 2.25, 1.05, H, panels=2, top=2.12)
    bed(s, 1.30, 1.10, 2.25, 3.10)
    s.box(1.90, 1.05, 1.85, 2.25, 3.25, H, "oak", panels=4)
    s.box(1.90, 1.05, 1.83, 1.93, 3.25, 1.85, "led")
    # columna de estantes junto a la ventana
    s.box(1.45, 3.25, 0, 2.25, L, 0.03, "white")
    for z in (0.0, 0.45, 0.90, 1.35, 1.80, 2.25):
        s.box(1.45, 3.25, z, 2.25, L, z + 0.03, "white")
    s.box(1.45, 3.25, 0, 1.48, L, H, "white")
    for z in (0.45, 1.35):
        s.box(1.52, 3.32, z + 0.03, 2.10, L, z + 0.30, "books")
    s.box(1.55, 3.35, 0.93, 1.75, 3.60, 1.10, "blue")
    s.box(1.55, 3.35, 0.03, 2.20, L, 0.40, "white", panels=2)
    desk(s, 0.0, 1.45)
    shelf(s, 1.9, 3.1, 1.35); shelf(s, 1.9, 3.1, 1.75, books=False)
    s.box(0, 0.25, 0.35, 0.02, 0.85, 1.85, "mirror")
    s.box(0.30, 1.0, 0, 1.15, 2.5, 0.012, "rug")
    return s


def op3():
    """Pared de armarios con cama abatible vertical: suelo libre de día."""
    s = base()
    wardrobe_y(s, 1.65, 0.0, 2.25, 1.00, H, panels=2, top=2.12)
    # módulo de cama abatible (cerrada)
    s.box(1.65, 1.00, 0, 2.25, 2.06, 2.12, "oak", panels=1, rows=(0.06,))
    s.box(1.65, 1.00, 2.12, 2.25, 2.06, H, "white", panels=2)
    s.box(1.635, 1.40, 1.05, 1.65, 1.66, 1.08, "metal")
    wardrobe_y(s, 1.65, 2.06, 2.25, 3.15, H, panels=2, top=2.12)
    desk(s, 0.0, 1.60)
    shelf(s, 1.9, 3.1, 1.35); shelf(s, 1.9, 3.1, 1.75, books=False)
    s.box(0, 0.25, 0.35, 0.02, 0.85, 1.85, "mirror")
    s.box(0.30, 0.95, 0, 1.45, 2.55, 0.012, "rug")
    s.sphere((0.45, 2.30, 0.20), 0.20, "cushion")   # puf
    return s


SCENES = dict(actual=actual, op1=op1, op2=op2, op3=op3)


# ------------------------------------------------------------------ vídeo de 5 opciones
def bed_x(s, x0, y0, x1, y1, duvet="duvet"):
    """Cama atravesada (cabecero en x1)."""
    s.box(x0, y0, 0.0, x1, y1, 0.32, "white", panels=2, rows=(0.04, 0.30))
    s.box(x0 + 0.02, y0 + 0.03, 0.32, x1 - 0.03, y1 - 0.01, 0.50, duvet)
    s.box(x0 + 0.02, y0 + 0.02, 0.32, x0 + 0.35, y1, 0.53, duvet)
    s.box(x1 - 0.42, y0 + 0.10, 0.50, x1 - 0.06, y1 - 0.08, 0.64, "pillow")
    s.box(x1 - 0.58, y0 + 0.18, 0.50, x1 - 0.44, y0 + 0.55, 0.70, "cushion")


def pared():
    """Pared entera de armario (2,70 m) + cama atravesada bajo la ventana + escritorio en la pared izquierda."""
    s = base()
    wardrobe_y(s, 1.65, 0.0, 2.25, 2.70, H, panels=5, top=2.12)
    s.box(1.635, 0.06, 0.10, 1.65, 0.52, 2.06, "mirror")
    bed_x(s, 0.25, 2.78, 2.25, 3.70)
    s.box(2.20, 2.78, 0.30, 2.25, 3.70, 1.05, "oak")
    s.box(0.0, 2.78, 0, 0.25, 3.70, 0.50, "white", panels=1, rows=(0.25,))   # mesilla
    s.box(0.05, 3.30, 0.50, 0.17, 3.42, 0.62, "pot"); s.sphere((0.11, 3.36, 0.70), 0.08, "green")
    # escritorio en la pared izquierda (mira a +x)
    s.box(0.0, 1.15, 0.72, 0.60, 2.55, 0.76, "oak")
    s.box(0.0, 1.15, 0, 0.58, 1.18, 0.72, "white"); s.box(0.0, 2.12, 0, 0.58, 2.55, 0.72, "white", panels=1, rows=(0.24, 0.48))
    s.box(0.12, 1.55, 1.02, 0.15, 2.11, 1.36, "black"); s.box(0.15, 1.57, 1.04, 0.155, 2.09, 1.34, "screen")
    s.box(0.12, 1.80, 0.76, 0.18, 1.86, 1.03, "dark"); s.box(0.30, 1.61, 0.76, 0.44, 2.05, 0.785, "dark")
    cx, cy = 0.78, 1.83
    s.box(cx - 0.22, cy - 0.24, 0.44, cx + 0.22, cy + 0.24, 0.52, "black")
    s.box(cx + 0.24, cy - 0.22, 0.55, cx + 0.30, cy + 0.22, 1.10, "black")
    s.box(cx - 0.03, cy - 0.03, 0.08, cx + 0.03, cy + 0.03, 0.44, "dark")
    s.box(cx - 0.28, cy - 0.03, 0.04, cx + 0.28, cy + 0.03, 0.08, "dark"); s.box(cx - 0.03, cy - 0.28, 0.04, cx + 0.03, cy + 0.28, 0.08, "dark")
    shelf(s, 1.25, 2.45, 1.50); shelf(s, 1.25, 2.45, 1.90, books=False)
    s.box(0, 0.25, 1.62, 0.04, 0.95, 1.70, "oak")
    s.box(0.75, 0.95, 0, 1.55, 2.65, 0.012, "rug")
    return s


def vestidor():
    """Pasillo vestidor: armario de 3,15 m en la pared derecha, cama en la pared izquierda."""
    s = base()
    wardrobe_y(s, 1.65, 0.0, 2.25, 3.15, H, panels=6, top=2.12)
    s.box(1.635, 0.06, 0.10, 1.65, 0.50, 2.06, "mirror")
    bed(s, 0.0, 1.15, 0.95, 3.10)
    s.box(0.0, 1.15, 0.30, 0.04, 3.10, 0.95, "oak")
    s.box(0.0, 1.12, 0.0, 0.95, 1.15, 0.75, "white")
    desk(s, 0.98, 2.25)
    shelf(s, 1.5, 2.9, 1.45)
    s.box(0.02, 1.6, 1.35, 0.05, 2.7, 1.37, "led")
    return s


def alta():
    """Cama alta con escritorio debajo + armario en L + rincón de lectura bajo la ventana."""
    s = base()
    wardrobe_y(s, 1.65, 0.0, 2.25, 1.62, H, panels=3, top=2.12)
    s.box(1.18, 0.0, 0, 1.65, 0.60, H, "white", panels=1, rows=(0.06, 2.12))
    s.box(1.20, 0.60, 0.10, 1.63, 0.61, 2.08, "mirror")
    # estructura de la cama alta
    for x in (1.25, 2.20):
        for y in (1.68, 3.65):
            s.box(x, y, 0, x + 0.05, y + 0.05, 1.95, "white")
    s.box(1.25, 1.68, 1.40, 2.25, 3.70, 1.52, "white", rows=(1.46,))
    s.box(1.28, 1.71, 1.52, 2.23, 3.67, 1.70, "duvet")
    s.box(1.36, 3.25, 1.70, 2.15, 3.62, 1.84, "pillow")
    s.box(1.25, 2.45, 1.52, 1.30, 3.70, 1.95, "white")               # barandilla
    for z in (0.30, 0.60, 0.90, 1.20):                                 # escalera
        s.box(1.18, 1.73, z, 1.25, 2.13, z + 0.04, "oak")
    s.box(1.18, 1.68, 0, 1.25, 1.73, 1.95, "oak"); s.box(1.18, 2.13, 0, 1.25, 2.18, 1.95, "oak")
    # escritorio bajo la cama
    s.box(1.62, 2.30, 0.72, 2.25, 3.65, 0.76, "oak")
    s.box(2.05, 2.55, 1.00, 2.08, 3.25, 1.30, "black"); s.box(2.045, 2.57, 1.02, 2.05, 3.23, 1.28, "screen")
    s.box(1.62, 2.30, 1.38, 2.25, 3.65, 1.40, "led")
    s.box(1.40, 2.75, 0.44, 1.80, 3.15, 0.52, "black"); s.box(1.34, 2.77, 0.55, 1.40, 3.13, 1.05, "black")
    s.box(1.57, 2.92, 0.08, 1.63, 2.98, 0.44, "dark")
    # rincón de lectura bajo la ventana
    s.box(0.0, 3.15, 0, 1.15, 3.70, 0.42, "white", panels=2, rows=(0.04,))
    s.box(0.02, 3.17, 0.42, 1.13, 3.68, 0.52, "cushion")
    s.box(0.05, 3.50, 0.52, 0.40, 3.68, 0.85, "pillow")
    shelf(s, 1.9, 3.0, 1.30); shelf(s, 1.9, 3.0, 1.70, books=False)
    s.box(0.25, 1.0, 0, 1.05, 2.6, 0.012, "rug")
    return s


SCENES.update(pared=pared, vestidor=vestidor, alta=alta)

# cámaras: (posición, punto de mira, fov vertical)
CAMS = {
    "puerta": ((0.72, 0.12, 1.62), (1.20, 3.70, 0.80), 80),
    "ventana": ((0.75, 3.05, 1.65), (1.55, 0.0, 0.95), 80),
    "techo": ((0.22, 0.42, 2.46), (1.55, 2.55, 0.0), 95),
    "ventana_op3": ((0.60, 3.00, 1.65), (1.70, 0.6, 0.95), 82),
}
