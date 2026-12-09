# Guion de "Dánae recibiendo la lluvia de oro" (Tiziano). Vídeo 16:9 de ~1:30, edición sencilla a propósito.
# Cada bloque: (texto de la voz, plano). Plano = "titulo:<texto>" o un recorte del cuadro (x0, y0, x1, y1) en 0–1.
FULL = (0.0, 0.0, 1.0, 1.0)
DANAE = (0.0, 0.3, 0.55, 0.95)
VIEJA = (0.5, 0.2, 1.0, 0.85)
NUBE = (0.25, 0.0, 0.9, 0.5)

SCENES = [
    ("En este cuadro llueve dinero. Literalmente.", "titulo:Dánae recibiendo la lluvia de oro\nTiziano"),
    ("Es Dánae recibiendo la lluvia de oro, de Tiziano, el gran pintor de Venecia del siglo dieciséis.", FULL),
    ("Lo pintó para Felipe Segundo, dentro de una serie de cuadros mitológicos que el propio Tiziano llamaba poesías, "
     "porque contaban historias de los poetas clásicos, sobre todo de Ovidio.", "titulo:Para Felipe II\nLas «poesías»"),
    ("La historia es esta. Acrisio, rey de Argos, recibió un oráculo: su nieto lo mataría. "
     "Para evitarlo, encerró a su hija Dánae en una cámara de bronce, donde ningún hombre pudiera entrar.", "titulo:El mito"),
    ("Pero Zeus, el rey de los dioses, se enamoró de ella. Y encontró la manera de entrar: convertido en una lluvia de oro.", NUBE),
    ("Eso es justo lo que vemos. A la izquierda, Dánae, tumbada en la cama, mira hacia la nube de la que cae el oro.", DANAE),
    ("A la derecha, una anciana sirvienta intenta coger las monedas con su delantal. Ella no ve a un dios. Solo ve dinero.", VIEJA),
    ("Por eso muchos lo interpretan como un contraste: la belleza y el amor de Dánae, frente a la avaricia de la vieja.", FULL),
    ("Fíjate también en cómo está pintado: pinceladas sueltas, colores cálidos y una luz dorada que lo envuelve todo. "
     "Es el estilo de la escuela veneciana.", NUBE),
    ("Tiziano pintó varias versiones de este tema. En una anterior, que está en Nápoles, en lugar de la anciana aparece Cupido.",
     "titulo:Varias versiones"),
    ("¿Y cómo acaba el mito? De la lluvia de oro nació Perseo, el héroe que mató a Medusa. "
     "Años después, sin querer, golpeó a su abuelo Acrisio con un disco. Y el oráculo se cumplió.", "titulo:Final del mito:\nPerseo"),
    ("Hoy puedes ver este cuadro en el Museo del Prado, en Madrid.", FULL),
    ("Y tú, ¿te habrías fijado antes en el oro o en la anciana? Dale like y síguenos si te gustan nuestros vídeos.",
     "titulo:¿El oro o la anciana?\n\nDale like y síguenos"),
]
