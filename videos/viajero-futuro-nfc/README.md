# «VENGO DEL FUTURO» — cortometraje publicitario de etiquetas NFC en Melilla (9:16, 43,6 s)

Comedia de ciencia ficción: un viajero del año 2050 se teletransporta a una tienda de Melilla para dar una advertencia
terrible… y Lola, la dependienta, lo despacha con una etiqueta NFC de 30 €.

## Entregables
| Archivo | Qué es |
|---|---|
| `final_9x16.mp4` | Vídeo final 1080×1920, 30 fps, audio a −14 LUFS |
| `portada.jpg` | Portada para TikTok (se genera con `python3 render.py portada`) |
| `storyboard.jpg` | Storyboard con un fotograma por plano |
| `subtitulos.srt` | Subtítulos (además van grabados en el vídeo, palabra a palabra) |
| `build.sh` | Lo regenera todo: `voice.py` → `audio.py` → `render.py` → unión |

## Reparto (ilustrado, personajes ficticios)
- **Viajero de 2050**: pelo plateado de punta, visor holográfico y traje con circuitos. Voz Piper `es_ES-sharvard` masculina con filtro «futurista».
- **Lola**, la dependienta: mandil, aros y una calma absoluta. Voz `es_ES-sharvard` femenina.
- **Narrador** (cierre): voz `es_ES-davefx`.

## Storyboard, planos y diálogos
| Tiempo | Plano | Imagen | Audio / diálogo |
|---|---|---|---|
| 0,0–2,6 | Teletransporte (plano general de la tienda) | Columna de luz, barrido de escaneo, onda expansiva y glitch. Por el escaparate se ve una calle real de Melilla. Rótulo HUD «MELILLA · 2026». | Zap ascendente, chispas, «braam». VIAJERO: «¡Vengo del futuro! ¡Tengo que advertiros de algo!» |
| 2,6–4,0 | Primer plano del viajero gritando | Zoom y temblor de cámara | (continúa) |
| 4,0–5,5 | Plano medio de Lola | Tranquila tras el mostrador | LOLA: «¿Se acaba el mundo?» |
| 5,5–7,6 | Viajero: primer plano → primerísimo plano | Zoom brusco con destello | «Braam». VIAJERO: «¡Peor! ¡En 2050 todavía hay negocios…» |
| 7,6–10,0 | Holograma desde el futuro | Skyline de 2050 y panel rojo «ALERTA · 2050 · NEGOCIOS SIN NFC DETECTADOS» | Alarma. «…que no utilizan NFC!» |
| 10,0–12,0 | Lola, ceja levantada | Plano medio, empuje lento | Solo un reloj. LOLA: «Has viajado 25 años para que te explique…» |
| 12,0–14,1 | Viajero confundido | Signos «¿?¿» flotando | «…algo que cuesta solo 30 euros». |
| 14,1–15,4 | Viajero en shock | «30 € SOLO» gigante | Disco rayado + caja registradora |
| 15,4–17,4 | Revelación de la etiqueta | Etiqueta NFC girando con rayos y partículas | Brillo mágico. LOLA: «Mira. Acercas un móvil compatible a la etiqueta…» |
| 17,4–19,0 | El toque (detalle sobre el mostrador) | El móvil toca la etiqueta, ondas y aviso «Etiqueta NFC · Abrir enlace» | Clic + «ding» |
| 19,0–24,0 | Usos (pantalla del móvil) | WEB → CATÁLOGO → PROMOCIONES → CONTACTO | Arranca el synthwave. LOLA: «…y se abre tu web, tu catálogo, tus promociones o tu contacto». |
| 24,0–26,4 | Viajero admirando la etiqueta | Ojos brillantes | VIAJERO: «¿Esto funciona ya en 2026?» |
| 26,4–30,0 | Lola, remate seco | Se oscurece al final | LOLA: «Claro. Lo raro es que hayas tardado tanto en venir». ¡Ba‑dum‑tss! |
| 30,0–38,6 | Montaje de Melilla (fotos reales, HUD de escaneo) | Plaza de España (Palacio de la Asamblea) → Melilla la Vieja → Avenida Juan Carlos I → calles comerciales → arquitectura modernista. «NO NECESITAS VIAJAR AL FUTURO» / «ETIQUETAS NFC POR SOLO 30 €» | NARRADOR: «No necesitas viajar al futuro para modernizar tu negocio. Consigue tus etiquetas NFC por solo 30 euros». |
| 38,6–43,6 | Pantalla final | «EL FUTURO DE TU NEGOCIO EMPIEZA HOY» · «ETIQUETAS NFC: 30 €» · «CONTACTA: +34 603 11 45 26». El viajero se despide y se teletransporta de vuelta a 2050. | NARRADOR: «Llama al 603 11 45 26». Zap descendente. |

## Música y efectos
- 0–10 s: ostinato de expectación en La menor (110 BPM), bajo en semicorcheas y pad oscuro.
- 10–15 s: silencio cómico, solo un reloj, cortado por el disco rayado y la caja registradora en «30 euros».
- 15–19 s: revelación (pad luminoso y arpegio) y el «ding» del toque NFC.
- 19–38,6 s: synthwave a 120 BPM, filtrado durante los diálogos y con fuerza en el montaje de Melilla.
- Efectos: zap de teletransporte, chispas, «braam», onda expansiva, alarma del holograma, «pops» de interfaz, ba‑dum‑tss y zap de regreso.
- La música baja sola cuando alguien habla (ducking).

## Subtítulos y montaje
- Subtítulos dinámicos de 3 o 4 palabras: la palabra que suena se resalta (cian para el viajero, amarillo para Lola y el narrador) y da un pequeño rebote. Encima, la etiqueta del personaje que habla.
- Cortes cada 1,3–2,5 s, zoom rápido al final de cada plano, aberración cromática y destellos en los cortes, etalonaje «teal & orange», líneas de escaneo y grano.

## Portada
`portada.jpg`: el viajero gritando dentro del haz de luz, Lola con cara de «otra vez no», la etiqueta brillando,
el título «¡VENGO DEL FUTURO!» y una banda amarilla con «ETIQUETAS NFC · 30 €».

## Tres ganchos alternativos (primeros 2–3 s)
1. **«POV: un cliente de 2050 entra en tu tienda…»**: texto en pantalla sobre la imagen congelada del teletransporte. Funciona muy bien como formato POV.
2. **El viajero, mirando a cámara: «Si tu negocio no tiene esto en 2026… en 2050 se ríen de ti».** Se corta en seco a la etiqueta. Es más directo y apela al orgullo del dueño.
3. **Lola, impasible, a cámara: «Este señor ha viajado 25 años para decirme una sola cosa».** Luego el haz de luz y el grito. Lleva el humor seco desde el primer segundo.

## Comprobaciones
- **Qué hace una etiqueta NFC:** al acercar un móvil con NFC abre un enlace (web, catálogo, promociones, contacto…). No lleva batería.
- **Móviles compatibles:** en iPhone, desde el XS se lee sin abrir ninguna app (aparece un aviso que hay que tocar, como en el vídeo); los iPhone 7 a X necesitan una app lectora. En Android el NFC tiene que estar activado. Por eso el guion dice «móvil compatible».
- **Precio y contacto:** 30 € y +34 603 11 45 26, tal como los ha dado el cliente.
- **Ejemplos genéricos:** las pantallas del móvil (web, catálogo, promoción, contacto) son ejemplos de un negocio genérico y la promoción lleva la palabra «(ejemplo)». No se inventan cifras ni testimonios.
- **Lugares reales:** solo se usan fotos de Melilla con su nombre real. Se descartó una foto etiquetada como «Plaza de España» porque era la de Sevilla.

## Fotografías
Ver `assets/photos/CREDITOS.md` (fotos CC BY‑SA 2.0 de Flickr de GonzalezNovo/Miguel González Novo y fernand0). Hay que citar a los autores al publicar.
Los modelos de voz se descargan de https://huggingface.co/rhasspy/piper-voices (`es/es_ES/davefx/medium` y `es/es_ES/sharvard/medium`) en `voices/`.

## Texto para publicar
**Título:** Vino desde 2050 para avisarnos… 😳🚀

**Descripción:**
Un viajero del futuro entra en una tienda de Melilla con una advertencia terrible… y la respuesta cuesta 30 € 😂
Etiquetas NFC: el cliente acerca el móvil y abre tu web, tu catálogo, tus promociones o tu contacto.
📲 Etiquetas NFC por 30 € · Contacta: +34 603 11 45 26
Fotos de Melilla: GonzalezNovo y fernand0 (Flickr, CC BY‑SA 2.0).

**Hashtags:** #Melilla #NFC #ViajeroDelFuturo #NegociosMelilla #ComercioLocal #Tecnología #Humor #Emprendedores #Marketing #TikTokMelilla
