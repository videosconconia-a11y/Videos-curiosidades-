# «MÓVIL BUSCA PAREJA» — reality de citas para tarjetas NFC de reseñas en Melilla (9:16, ~41 s)
# VOICE: (inicio, personaje, texto para la voz, texto del subtítulo)
VOICE = [
    (0.30, "presentador", "Esta noche, en Melilla… un móvil busca pareja.", "Esta noche, en Melilla… un móvil busca pareja."),
    (2.90, "presentador", "Primera cita: un papelito con la web escrita a mano.", "Primera cita: un papelito con la web escrita a mano."),
    (6.00, "papel", "Hola… apúntame letra a letra: uve doble, uve doble, uve doble, punto, barra…", "Hola… apúntame letra a letra: w, w, w, punto, barra…"),
    (12.15, "movil", "Siguiente.", "Siguiente."),
    (13.0, "presentador", "Segunda cita: un código QR.", "Segunda cita: un código QR."),
    (15.2, "qr", "Abre la cámara. Enfócame. Más cerca. ¡No tiembles! ¿Tienes buena luz?", "Abre la cámara. Enfócame. Más cerca. ¡No tiembles! ¿Tienes buena luz?"),
    (20.1, "movil", "Uf… cuántas condiciones.", "Uf… cuántas condiciones."),
    (21.4, "presentador", "Y la tercera cita… es otra cosa.", "Y la tercera cita… es otra cosa."),
    (23.4, "tarjeta", "Hola. Solo tienes que acercarte.", "Hola. Solo tienes que acercarte."),
    (27.0, "movil", "¿Ya está? ¿Sin buscar nada? ¡Es el amor de mi vida!", "¿Ya está? ¿Sin buscar nada? ¡Es el amor de mi vida!"),
    (30.6, "presentador", "Desde entonces son inseparables: ella le lleva directo a las reseñas de Google.", "Desde entonces son inseparables: ella le lleva directo a las reseñas de Google."),
    (35.0, "presentador", "Tarjetas NFC para tu negocio, por treinta euros. Llama al seiscientos tres, once, cuarenta y cinco, veintiséis.",
     "Tarjetas NFC para tu negocio, por 30 €. Llama al +34 603 11 45 26."),
]
SPEAKER = {"presentador": "PRESENTADOR", "papel": "EL PAPELITO", "qr": "EL QR", "tarjeta": "LA TARJETA NFC", "movil": "EL MÓVIL"}
SHOTS = [
    (0.0, 2.9, "intro"),
    (2.9, 5.9, "entra_papel"),
    (5.9, 8.8, "cita_papel"),
    (8.8, 11.8, "papel_cerca"),
    (11.8, 13.0, "movil_no1"),
    (13.0, 15.1, "entra_qr"),
    (15.1, 17.4, "cita_qr"),
    (17.4, 19.7, "visor_qr"),
    (19.7, 21.3, "movil_no2"),
    (21.3, 23.3, "entra_tarjeta"),
    (23.3, 26.0, "tarjeta_cerca"),
    (26.0, 27.0, "toque"),
    (27.0, 28.7, "movil_amor"),
    (28.7, 30.4, "pantalla_resenas"),
    (30.4, 31.9, "plaza_espana"),
    (31.9, 33.4, "melilla_vieja"),
    (33.4, 35.0, "avenida"),
    (35.0, 42.3, "final"),
]
TITLES = [
    (0.2, 2.9, ["MÓVIL", "BUSCA PAREJA"], "logo", 330),
    (3.0, 5.9, ["CITA Nº 1", "EL PAPELITO"], "cita", 1300),
    (11.8, 13.0, ["✗"], "equis", 760),
    (13.1, 15.1, ["CITA Nº 2", "EL CÓDIGO QR"], "cita", 1300),
    (19.7, 21.3, ["✗"], "equis", 760),
    (21.4, 23.3, ["CITA Nº 3", "LA TARJETA NFC"], "cita", 1300),
    (26.3, 27.9, ["¡MATCH!"], "match", 560),
    (35.0, 42.3, ["TU NEGOCIO,", "*A UN TOQUE*", "DE SUS CLIENTES", "TARJETAS NFC: *30 €*", "*+34 603 11 45 26*"], "final", 1200),
]
LABELS = {"plaza_espana": "1ª CITA · PLAZA DE ESPAÑA", "melilla_vieja": "PASEO · MELILLA LA VIEJA", "avenida": "CENA · AVENIDA JUAN CARLOS I"}
TOTAL = 42.3

def write_srt(path, timing):
    def ts(x):
        ms = int(round(x * 1000)); h, ms = divmod(ms, 3600000); m, ms = divmod(ms, 60000); s, ms = divmod(ms, 1000)
        return f"{h:02}:{m:02}:{s:02},{ms:03}"
    with open(path, "w", encoding="utf-8") as f:
        for i, (a, b, who, c) in enumerate(timing, 1):
            f.write(f"{i}\n{ts(a)} --> {ts(b)}\n{SPEAKER[who]}: {c}\n\n")
