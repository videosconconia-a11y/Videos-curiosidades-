# «MÓVIL BUSCA PAREJA» — reality de citas para tarjetas NFC de reseñas en Melilla (9:16, 45 s, versión rápida)
# VOICE: (inicio, personaje, texto para la voz, texto del subtítulo)
VOICE = [
    (0.20, "presentador", "Esta noche, en Melilla… ¡un móvil busca pareja!", "Esta noche, en Melilla… ¡un móvil busca pareja!"),
    (2.60, "presentador", "Primera cita: un papelito con la web escrita a mano.", "Primera cita: un papelito con la web escrita a mano."),
    (5.30, "papel", "Hola… apúntame letra a letra: uve doble, uve doble, uve doble, punto, barra…", "Hola… apúntame letra a letra: w, w, w, punto, barra…"),
    (10.20, "movil", "Siguiente.", "Siguiente."),
    (11.00, "presentador", "Segunda cita: la pizarra de la puerta.", "Segunda cita: la pizarra de la puerta."),
    (12.90, "pizarra", "Búscame en Google. Escribe mi nombre… bar Paco… o Paco's bar… ¿o era bar de Paco?", "Búscame en Google. Escribe mi nombre… «bar Paco»… o «Paco's bar»… ¿o era «bar de Paco»?"),
    (16.85, "movil", "¿Y cuál es el bueno?", "¿Y cuál es el bueno?"),
    (17.80, "presentador", "Tercera cita: un código QR.", "Tercera cita: un código QR."),
    (19.50, "qr", "Abre la cámara. Enfócame. Más cerca. ¡No tiembles! ¿Tienes buena luz?", "Abre la cámara. Enfócame. Más cerca. ¡No tiembles! ¿Tienes buena luz?"),
    (23.75, "movil", "Uf… cuántas condiciones.", "Uf… cuántas condiciones."),
    (25.00, "presentador", "Y la última cita… es otra cosa.", "Y la última cita… es otra cosa."),
    (26.50, "tarjeta", "Hola. Solo tienes que acercarte.", "Hola. Solo tienes que acercarte."),
    (29.50, "movil", "¿Ya está? ¿Sin buscar nada? ¡Es el amor de mi vida!", "¿Ya está? ¿Sin buscar nada? ¡Es el amor de mi vida!"),
    (32.40, "presentador", "Desde entonces son inseparables: ella le lleva directo a las reseñas de Google.", "Desde entonces son inseparables: ella le lleva directo a las reseñas de Google."),
    (35.90, "presentador", "¿Y los demás? Siguen buscando pareja.", "¿Y los demás? Siguen buscando pareja."),
    (38.30, "presentador", "Tarjetas NFC para tu negocio, por treinta euros. Llama al seiscientos tres, once, cuarenta y cinco, veintiséis.",
     "Tarjetas NFC para tu negocio, por 30 €. Llama al +34 603 11 45 26."),
]
SPEAKER = {"presentador": "PRESENTADOR", "papel": "EL PAPELITO", "qr": "EL QR", "tarjeta": "LA TARJETA NFC", "pizarra": "LA PIZARRA", "movil": "EL MÓVIL"}
SHOTS = [
    (0.0, 1.3, "intro"),
    (1.3, 2.6, "movil_espera"),
    (2.6, 5.3, "entra_papel"),
    (5.3, 7.6, "cita_papel"),
    (7.6, 10.1, "papel_cerca"),
    (10.1, 11.0, "movil_no1"),
    (11.0, 12.8, "entra_pizarra"),
    (12.8, 14.7, "cita_pizarra"),
    (14.7, 16.6, "pizarra_cerca"),
    (16.6, 17.7, "movil_duda"),
    (17.7, 19.4, "entra_qr"),
    (19.4, 21.4, "cita_qr"),
    (21.4, 23.5, "visor_qr"),
    (23.5, 24.9, "movil_no2"),
    (24.9, 26.4, "entra_tarjeta"),
    (26.4, 28.9, "tarjeta_cerca"),
    (28.9, 29.6, "toque"),
    (29.6, 31.0, "movil_amor"),
    (31.0, 32.4, "pantalla_resenas"),
    (32.4, 33.6, "plaza_espana"),
    (33.6, 34.8, "melilla_vieja"),
    (34.8, 35.9, "avenida"),
    (35.9, 38.3, "perdedores"),
    (38.3, 45.0, "final"),
]
TITLES = [
    (0.15, 2.6, ["MÓVIL", "BUSCA PAREJA"], "logo", 330),
    (2.7, 5.3, ["CITA Nº 1", "EL PAPELITO"], "cita", 1300),
    (9.95, 11.0, ["✗"], "equis", 760),
    (11.1, 12.8, ["CITA Nº 2", "LA PIZARRA"], "cita", 1300),
    (16.6, 17.7, ["✗"], "equis", 760),
    (17.8, 19.4, ["CITA Nº 3", "EL CÓDIGO QR"], "cita", 1300),
    (23.5, 24.9, ["✗"], "equis", 760),
    (25.0, 26.4, ["CITA Nº 4", "LA TARJETA NFC"], "cita", 1300),
    (29.1, 30.6, ["¡MATCH!"], "match", 560),
    (35.95, 38.3, ["SIGUEN", "BUSCANDO…"], "triste", 330),
    (38.3, 45.0, ["TU NEGOCIO,", "*A UN TOQUE*", "DE SUS CLIENTES", "TARJETAS NFC: *30 €*", "*+34 603 11 45 26*"], "final", 1200),
]
LABELS = {"plaza_espana": "1ª CITA · PLAZA DE ESPAÑA", "melilla_vieja": "PASEO · MELILLA LA VIEJA", "avenida": "CENA · AVENIDA JUAN CARLOS I"}
TOTAL = 45.0

def write_srt(path, timing):
    def ts(x):
        ms = int(round(x * 1000)); h, ms = divmod(ms, 3600000); m, ms = divmod(ms, 60000); s, ms = divmod(ms, 1000)
        return f"{h:02}:{m:02}:{s:02},{ms:03}"
    with open(path, "w", encoding="utf-8") as f:
        for i, (a, b, who, c) in enumerate(timing, 1):
            f.write(f"{i}\n{ts(a)} --> {ts(b)}\n{SPEAKER[who]}: {c}\n\n")
