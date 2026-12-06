# «¿QUIÉN MATÓ A LA RESEÑA?» — cine negro / true crime para etiquetas NFC en Melilla (9:16, ~42 s)
# VOICE: (inicio, personaje, texto para la voz, texto del subtítulo)
# TITLES: (inicio, fin, líneas, estilo, y_centro)    SHOTS: (inicio, fin, plano)

VOICE = [
    (0.35, "inspector", "Melilla. Seis de la tarde. Alguien ha matado una reseña.", "Melilla. 18:00. Alguien ha matado una reseña."),
    (4.60, "inspector", "Soy el inspector Garrido. Y este caso me iba a quitar el sueño.", "Soy el inspector Garrido. Y este caso me iba a quitar el sueño."),
    (8.40, "paco", "Inspector, la clienta quería dejarnos su opinión… pero no encontraba nuestro perfil.", "Inspector, la clienta quería dejarnos su opinión… pero no encontraba nuestro perfil."),
    (13.2, "marta", "Busqué el nombre, abrí el mapa, bajé, bajé… y me rendí.", "Busqué el nombre, abrí el mapa, bajé, bajé… y me rendí."),
    (16.9, "inspector", "Las pistas: demasiados pasos, nombres mal escritos, enlaces que nadie encuentra.", "Las pistas: demasiados pasos, nombres mal escritos, enlaces que nadie encuentra."),
    (22.0, "inspector", "Hasta que encontré la pieza que faltaba: una etiqueta NFC.", "Hasta que encontré la pieza que faltaba: una etiqueta NFC."),
    (26.0, "inspector", "Acercas el móvil… y se abre directamente tu enlace: reseñas, carta, web o contacto.", "Acercas el móvil… y se abre directamente tu enlace: reseñas, carta, web o contacto."),
    (31.2, "inspector", "Caso cerrado. Que en tu negocio no vuelva a morir ninguna reseña.", "Caso cerrado. Que en tu negocio no vuelva a morir ninguna reseña."),
    (35.4, "inspector", "Etiquetas NFC por treinta euros. Llama al seiscientos tres, once, cuarenta y cinco, veintiséis.", "Etiquetas NFC por 30 €. Llama al +34 603 11 45 26."),
]
SPEAKER = {"inspector": "INSPECTOR GARRIDO", "paco": "PACO · dueño del bar", "marta": "MARTA · la testigo"}
EN_OFF = {0, 4, 5, 6, 7, 8}       # índices de VOICE que van en off (voz del narrador-inspector)
SHOTS = [
    (0.0, 4.3, "escena_crimen"),
    (4.3, 6.2, "inspector_calle"),
    (6.2, 8.3, "inspector_cara"),
    (8.3, 10.6, "paco_bar"),
    (10.6, 13.0, "movil_busqueda"),
    (13.0, 15.0, "marta_interrogatorio"),
    (15.0, 16.8, "marta_lagrima"),
    (16.8, 21.8, "tablon_pistas"),
    (21.8, 23.8, "lupa"),
    (23.8, 25.8, "etiqueta_color"),
    (25.8, 27.8, "toque"),
    (27.8, 30.2, "usos"),
    (30.2, 31.4, "plaza_espana"),
    (31.4, 32.6, "avenida"),
    (32.6, 33.8, "calle_comercial"),
    (33.8, 35.0, "modernista1"),
    (35.0, 42.5, "expediente"),
]
TITLES = [
    (0.4, 4.3, ["¿QUIÉN MATÓ", "A LA *RESEÑA*?"], "noir", 330),
    (21.9, 23.8, ["LA PIEZA", "QUE *FALTABA*"], "noir", 330),
    (27.8, 28.8, ["*RESEÑAS*"], "uso", 300),
    (28.8, 29.2, ["*CARTA*"], "uso", 300),
    (29.2, 29.6, ["*WEB*"], "uso", 300),
    (29.6, 30.2, ["*CONTACTO*"], "uso", 300),
    (31.3, 35.0, ["CASO CERRADO"], "sello", 960),
    (35.0, 42.5, ["QUE NO MUERA", "*NI UNA RESEÑA MÁS*", "ETIQUETAS NFC: *30 €*", "LLAMA AL", "*+34 603 11 45 26*"], "final", 1180),
]
TOTAL = 42.5
LABELS = {"noche_medieval": "MELILLA LA VIEJA", "lopez_moreno": "CENTRO MODERNISTA", "plaza_espana": "PLAZA DE ESPAÑA",
          "melilla_vieja": "MELILLA LA VIEJA", "avenida": "AVENIDA JUAN CARLOS I", "calle_comercial": "CALLES COMERCIALES",
          "modernista1": "ARQUITECTURA MODERNISTA", "calle_san_miguel": "CALLE DE SAN MIGUEL"}

def write_srt(path, timing):
    def ts(x):
        ms = int(round(x * 1000)); h, ms = divmod(ms, 3600000); m, ms = divmod(ms, 60000); s, ms = divmod(ms, 1000)
        return f"{h:02}:{m:02}:{s:02},{ms:03}"
    with open(path, "w", encoding="utf-8") as f:
        for i, (a, b, who, c) in enumerate(timing, 1):
            f.write(f"{i}\n{ts(a)} --> {ts(b)}\n{SPEAKER[who].split(' ·')[0]}: {c}\n\n")
