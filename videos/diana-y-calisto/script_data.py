# Guion del vídeo "Diana y Calisto" (Rubens) — formato 16:9 para proyectar en clase.
# Cada escena: (id, narración, [bloques de subtítulo], [planos visuales])
# Los tiempos se calculan a partir de la duración real de la voz (voice/scene_XX.wav).
import os, json, wave

HERE = os.path.dirname(os.path.abspath(__file__))

SCENES = [
    ("presentacion",
     "Ahora os vamos a presentar un vídeo sobre Diana y Calisto, el cuadro de Rubens, y sobre el mito que se esconde detrás.",
     ["Ahora os vamos a presentar un vídeo", "sobre *Diana y Calisto*, el cuadro de Rubens,", "y sobre el mito que se esconde detrás."],
     ["forest_title"]),
    ("gancho",
     "Un baño en el bosque. Un secreto imposible de ocultar. Y una diosa que no perdona.",
     ["Un baño en el bosque.", "Un secreto imposible de ocultar.", "Y una diosa que no perdona."],
     ["p_wide", "p_callisto"]),
    ("ninfa",
     "Calisto era una de las ninfas de Diana, la diosa de la caza. Como todas ellas, había jurado no enamorarse jamás.",
     ["Calisto era una de las ninfas de Diana,", "la diosa de la caza.", "Como todas ellas, había jurado", "no enamorarse jamás."],
     ["p_nymphs", "p_diana"]),
    ("jupiter",
     "Pero Júpiter, el rey de los dioses, se disfrazó de la propia Diana para acercarse a ella, y la forzó.",
     ["Pero Júpiter, el rey de los dioses,", "se disfrazó de la propia Diana", "para acercarse a ella… y la forzó."],
     ["card_jupiter", "p_left_trees"]),
    ("secreto",
     "Calisto quedó embarazada, y lo escondió durante meses. Hasta el día en que Diana y sus ninfas se bañaron en un manantial.",
     ["Calisto quedó embarazada", "y lo escondió durante meses.", "Hasta el día en que Diana y sus ninfas", "se bañaron en un manantial."],
     ["p_fountain", "p_callisto"]),
    ("escena",
     "Ese es el instante que pinta Rubens. A la derecha, las compañeras desnudan a Calisto a la fuerza, y su secreto queda al descubierto. A la izquierda, Diana extiende los brazos: la expulsa para siempre.",
     ["Ese es el instante que pinta Rubens.", "A la derecha, las compañeras", "desnudan a Calisto a la fuerza", "y su secreto queda al descubierto.", "A la izquierda, *Diana* extiende los brazos:", "la expulsa para siempre."],
     ["p_callisto_close", "p_diana_close", "p_wide"]),
    ("detalles",
     "Fijaos en los detalles: el agua que brota de una fuente de piedra, los perros de caza que saltan entre los árboles, y en el suelo, el carcaj con las flechas y el cuerno. Todo nos recuerda que estamos en el mundo de Diana, la cazadora.",
     ["Fijaos en los detalles:", "el agua que brota de la fuente,", "los *perros de caza* entre los árboles,", "y en el suelo, el carcaj y el cuerno.", "Todo nos recuerda que estamos", "en el mundo de *Diana, la cazadora*."],
     ["p_fountain_top:1.5", "p_dog:1", "p_floor:2.6"]),
    ("barroco",
     "Es puro Barroco: cuerpos en movimiento, líneas en diagonal, la luz resbalando sobre la piel, y el rojo y el azul de las telas, que hacen saltar la vista de un lado a otro del cuadro.",
     ["Es puro *Barroco*:", "cuerpos en movimiento, líneas en diagonal,", "la luz resbalando sobre la piel", "y el *rojo* y el *azul* de las telas", "que hacen saltar la vista por el cuadro."],
     ["p_diag", "p_red", "p_blue"]),
    ("cuadro",
     "Rubens lo pintó hacia mil seiscientos treinta y cinco, para el rey Felipe cuarto, pocos años antes de morir. Mide más de tres metros de ancho, y hoy se puede ver en el Museo del Prado.",
     ["Rubens lo pintó hacia *1635*", "para el rey Felipe IV,", "pocos años antes de morir.", "Mide más de *tres metros* de ancho", "y hoy está en el *Museo del Prado*."],
     ["card_data", "p_pan"]),
    ("tiziano",
     "No era el primero en pintarlo. Casi ochenta años antes, Tiziano había pintado este mismo mito para Felipe segundo, y Rubens, que lo admiraba, quiso darle su propia versión.",
     ["No era el primero en pintarlo.", "Casi ochenta años antes, *Tiziano*", "había pintado este mismo mito", "para Felipe II.", "Rubens, que lo admiraba,", "quiso darle su propia versión."],
     ["card_titian"]),
    ("osa",
     "Pero el mito no acaba en el bosque. Juno, la esposa de Júpiter, celosa, convierte a Calisto en una osa. Años después, su propio hijo, Arcas, está a punto de matarla en una cacería.",
     ["Pero el mito no acaba en el bosque.", "Juno, celosa, convierte a Calisto", "en una *osa*.", "Años después, su propio hijo, Arcas,", "está a punto de matarla en una cacería."],
     ["bear", "hunt"]),
    ("cielo",
     "Pero, en el último momento, Júpiter detiene la flecha, y los sube al cielo, convertidos en estrellas. Calisto es la Osa Mayor.",
     ["En el último momento,", "Júpiter detiene la flecha", "y los sube al cielo, convertidos en estrellas.", "Calisto es la *Osa Mayor*."],
     ["stars", "ursa"]),
    ("tetis",
     "Y Juno aún tuvo su última venganza: que la Osa nunca pudiera bañarse en el mar. Por eso, decían los antiguos, la Osa Mayor gira toda la noche alrededor de la Estrella Polar, sin hundirse jamás en el océano.",
     ["Juno aún tuvo su última venganza:", "que la Osa nunca pudiera bañarse en el mar.", "Por eso, decían los antiguos,", "la Osa Mayor gira alrededor de la Estrella Polar", "sin hundirse jamás en el océano."],
     ["ursa_spin", "sea"]),
    ("dante",
     "Una historia que viajó de Ovidio a Dante, que la recordó en la Divina Comedia, y de Tiziano a Rubens.",
     ["Una historia que viajó de *Ovidio*", "a *Dante*, en la Divina Comedia,", "y de *Tiziano* a *Rubens*."],
     ["card_chain"]),
    ("pregunta",
     "Un baño, un secreto, y un castigo que dura para siempre. Y tú, ¿crees que Diana fue justa con Calisto?",
     ["Un baño, un secreto", "y un castigo que dura para siempre.", "Y tú, ¿crees que Diana", "fue *justa* con Calisto?"],
     ["p_wide_slow", "end_card"]),
]

GAP = 0.72        # silencio tras cada escena
LEAD = 0.6        # silencio al principio

def voice_len(i):
    p = os.path.join(HERE, "voice", f"scene_{i:02d}.wav")
    with wave.open(p) as w:
        return w.getnframes() / w.getframerate()

def timings():
    """[(inicio, fin, inicio_voz, dur_voz)] por escena."""
    out = []; t = 0.0
    for i, _ in enumerate(SCENES):
        d = voice_len(i)
        lead = LEAD if i == 0 else 0.25
        a = t; v0 = a + lead; b = v0 + d + GAP
        if i == len(SCENES) - 1:
            b += 2.0      # cartela final
        out.append((a, b, v0, d)); t = b
    return out

def total():
    return timings()[-1][1]

def caption_timeline():
    out = []
    for (sid, _n, chunks, _v), (a, b, v0, d) in zip(SCENES, timings()):
        w = [len(c.replace("*", "")) + 6 for c in chunks]
        tot = sum(w); t = v0
        for c, wi in zip(chunks, w):
            dd = d * wi / tot
            out.append((t, t + dd + 0.25, c)); t += dd
    return out

def shot_timeline():
    out = []
    for (sid, _n, _c, shots), (a, b, v0, d) in zip(SCENES, timings()):
        ws = [float(s.split(":")[1]) if ":" in s else 1.0 for s in shots]
        t = a
        for s, w in zip(shots, ws):
            d = (b - a) * w / sum(ws); out.append((t, t + d, s.split(":")[0])); t += d
    return out

def write_srt(path):
    def ts(x):
        ms = int(round(x * 1000)); h, ms = divmod(ms, 3600000); m, ms = divmod(ms, 60000); s, ms = divmod(ms, 1000)
        return f"{h:02}:{m:02}:{s:02},{ms:03}"
    with open(path, "w", encoding="utf-8") as f:
        for i, (a, b, c) in enumerate(caption_timeline(), 1):
            f.write(f"{i}\n{ts(a)} --> {ts(b)}\n{c.replace('*','')}\n\n")
