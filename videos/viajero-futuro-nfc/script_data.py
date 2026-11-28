# «VENGO DEL FUTURO» — cortometraje publicitario de etiquetas NFC en Melilla (9:16, ~43 s)
# VOICE: (inicio, personaje, texto para la voz, texto para el subtítulo)
# TITLES: (inicio, fin, líneas, estilo, y_centro)   *palabra* = resaltada
# SHOTS: (inicio, fin, plano)

VOICE = [
    (0.85, "viajero", "¡Vengo del futuro! ¡Tengo que advertiros de algo!", "¡Vengo del futuro! ¡Tengo que advertiros de algo!"),
    (4.05, "lola", "¿Se acaba el mundo?", "¿Se acaba el mundo?"),
    (5.55, "viajero", "¡Peor! ¡En dos mil cincuenta todavía hay negocios que no utilizan NFC!", "¡Peor! ¡En 2050 todavía hay negocios que no utilizan NFC!"),
    (10.1, "lola", "Has viajado veinticinco años para que te explique algo que cuesta solo treinta euros.", "Has viajado 25 años para que te explique algo que cuesta solo 30 euros."),
    (15.2, "lola", "Mira. Acercas un móvil compatible a la etiqueta…", "Mira. Acercas un móvil compatible a la etiqueta…"),
    (18.7, "lola", "y se abre tu web, tu catálogo, tus promociones o tu contacto.", "y se abre tu web, tu catálogo, tus promociones o tu contacto."),
    (24.25, "viajero", "¿Esto funciona ya en dos mil veintiséis?", "¿Esto funciona ya en 2026?"),
    (26.55, "lola", "Claro. Lo raro es que hayas tardado tanto en venir.", "Claro. Lo raro es que hayas tardado tanto en venir."),
    (30.4, "narr", "No necesitas viajar al futuro para modernizar tu negocio. Consigue tus etiquetas NFC por solo treinta euros.",
     "No necesitas viajar al futuro para modernizar tu negocio. Consigue tus etiquetas NFC por solo 30 €."),
    (38.7, "narr", "Llama al seiscientos tres, once, cuarenta y cinco, veintiséis.", "Llama al +34 603 11 45 26."),
]
SPEAKER = {"narr": "", "viajero": "VIAJERO 2050", "lola": "LOLA"}

TITLES = [
    (0.1, 2.5, ["MELILLA · 2026"], "hud", 250),
    (14.1, 15.4, ["30 €"], "precio", 760),
    (19.0, 20.0, ["*WEB*"], "uso", 300),
    (20.0, 20.8, ["*CATÁLOGO*"], "uso", 300),
    (20.8, 21.8, ["*PROMOCIONES*"], "uso", 300),
    (21.8, 24.0, ["*CONTACTO*"], "uso", 300),
    (30.2, 34.2, ["NO NECESITAS", "VIAJAR AL *FUTURO*"], "neon", 330),
    (34.2, 38.4, ["ETIQUETAS NFC", "POR SOLO *30 €*"], "neon", 330),
    (38.6, 43.6, ["EL FUTURO DE TU NEGOCIO", "*EMPIEZA HOY*", "ETIQUETAS NFC: *30 €*", "CONTACTA:", "*+34 603 11 45 26*"], "final", 1180),
]

SHOTS = [
    (0.0, 2.6, "teletransporte"),
    (2.6, 4.0, "viajero_grito"),
    (4.0, 5.5, "lola_pregunta"),
    (5.5, 7.6, "viajero_peor"),
    (7.6, 10.0, "holograma_2050"),
    (10.0, 12.0, "lola_seca"),
    (12.0, 14.1, "viajero_duda"),
    (14.1, 15.4, "viajero_30"),
    (15.4, 17.4, "etiqueta_reveal"),
    (17.4, 19.0, "toque"),
    (19.0, 24.0, "usos"),
    (24.0, 26.4, "viajero_pregunta"),
    (26.4, 30.0, "lola_remate"),
    (30.0, 31.7, "plaza_espana"),
    (31.7, 33.4, "melilla_vieja"),
    (33.4, 35.1, "avenida"),
    (35.1, 36.8, "calle_comercial"),
    (36.8, 38.6, "modernista1"),
    (38.6, 43.6, "final"),
]
TOTAL = 43.6

LABELS = {"plaza_espana": "PLAZA DE ESPAÑA", "melilla_vieja": "MELILLA LA VIEJA", "avenida": "AVENIDA JUAN CARLOS I",
          "calle_comercial": "CALLES COMERCIALES", "modernista1": "ARQUITECTURA MODERNISTA"}

def write_srt(path, timing):
    def ts(x):
        ms = int(round(x * 1000)); h, ms = divmod(ms, 3600000); m, ms = divmod(ms, 60000); s, ms = divmod(ms, 1000)
        return f"{h:02}:{m:02}:{s:02},{ms:03}"
    with open(path, "w", encoding="utf-8") as f:
        for i, (a, b, who, c) in enumerate(timing, 1):
            name = SPEAKER[who]
            f.write(f"{i}\n{ts(a)} --> {ts(b)}\n{(name + ': ') if name else ''}{c}\n\n")
