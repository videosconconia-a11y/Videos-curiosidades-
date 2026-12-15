# Anuncio TikTok · Tarjeta NFC de reseñas en Google (Melilla)

Vídeo animado con **Remotion** (1080×1920, 30 fps, 32 s) para anunciar la tarjeta NFC de reseñas.

- `final_9x16.mp4`: vídeo final con voz, música y subtítulos integrados.
- `subtitulos.srt`: subtítulos aparte, por si se suben en TikTok.
- `audio/guion.json`: guion. Cambia aquí el texto, ejecuta `./build.sh` y las escenas se reajustan solas a la voz.
- `src/Anuncio.tsx`: escenas y animaciones. `npm run dev` abre Remotion Studio para previsualizar.
- `public/tarjeta.png`: foto de la tarjeta (recortada de la imagen del producto).

## Estructura (cambio visual cada 2–4 s)
1. Gancho (0–3,9 s): "Tu negocio: 5 reseñas" frente a "el de enfrente: 500", con contador animado.
2. "¿Lo haces peor? ¡No!"
3. Los clientes salen contentos… y se olvidan de la reseña.
4. La solución: aparece la tarjeta con un destello.
5. Demostración: el móvil toca la tarjeta, ondas NFC, "¡ZAS!" y se abre la pantalla para valorar.
6. Sin descargar apps · sin buscar tu nombre · en segundos.
7. Dónde ponerla: barra, caja, mesa.
8. + reseñas, + confianza, + gente te encuentra.
9. Llamada a la acción: "¿Quieres la tuya?", teléfono **+34 603 11 45 26** y una pregunta para comentar.

## Notas sobre lo que dice el vídeo
- El "5 frente a 500" es un ejemplo ilustrativo, no un dato real.
- No se usan estadísticas: solo se describe cómo funciona la tarjeta (al acercar un móvil con NFC se abre el enlace grabado en ella, sin instalar apps).
- La pantalla del móvil es un dibujo genérico, no una copia de la interfaz de Google.

## Créditos
- Voz: Piper TTS, voz `es_ES-davefx-medium` (rhasspy/piper-voices).
- Música y efectos: generados por código en `audio/make_audio.py`.
- Remotion: gratis para particulares y empresas de hasta 3 personas.

---

# Versión 2 (`AnuncioNFCv2`, 35 s) · Remotion + GSAP

`final_9x16_v2.mp4` y `subtitulos_v2.srt`. Guion en `audio/guion_v2.json` y escenas en `src/AnuncioV2.tsx`.

**Cómo se sincroniza GSAP con Remotion** (`src/useGsap.ts`): cada escena crea una línea de tiempo GSAP en pausa y, en cada fotograma, la coloca en el segundo exacto (`fotograma / fps`). Así el render sale sin saltos y siempre igual.

Novedades:
- **SplitText**: "MELILLA" cae letra a letra, frases que entran palabra a palabra, letras que "se caen" cuando el cliente se olvida de la reseña.
- **ScrambleText**: "PEOR?" se descifra en "¡NO!" y el teléfono aparece descifrándose como un código.
- **DrawSVG**: silueta de Melilla la Vieja (murallas, faro con haz de luz, palmeras y mar) que se dibuja sola, tachones, bocadillo de pensamiento, ondas NFC, reloj y flechas.
- Tarjeta con giro 3D y destello, estallido de estrellas al tocar con el móvil, polaroids de Melilla (Centro modernista, puerto, Melilla la Vieja), lluvia de estrellas y subtítulos con la palabra activa en dorado.

## Fotos reales de Melilla
El vídeo ya está preparado para usarlas. Copia las fotos en `public/fotos/` con estos nombres y ejecuta `./build.sh`:

| Archivo | Dónde sale |
|---|---|
| `melilla-la-vieja.jpg` | fondo del gancho y polaroid "Melilla la Vieja" |
| `plaza-espana.jpg` | fondo de "salen encantados…" |
| `centro-modernista.jpg` | fondo y polaroid "Centro modernista" |
| `puerto.jpg` | polaroid "El puerto" |
| `atardecer.jpg` | fondo del final (sustituye a la silueta dibujada) |

Si falta alguna foto, se usa la ilustración. Usa solo fotos propias o con licencia libre, y anota aquí el autor y la licencia.

---

# «UN TOQUE.» · película de producto (`UnToque`, 33 s)

`un_toque_9x16.mp4` y `subtitulos_cine.srt`. Guion: `audio/guion_cine.json` · banda sonora: `audio/make_audio_cine.py` · planos: `src/cine/`.

## Tratamiento de dirección
Una película de producto con estética de lanzamiento tecnológico. **La idea:** cada cliente contento que se va sin opinar se lleva sus cinco estrellas. La tarjeta es lo que las recupera.

| # | Plano | Qué se ve | Sonido |
|---|---|---|---|
| 1 | Se escapan (0–3,9 s) | Estrellas doradas 3D que huyen hacia la oscuridad; "SE ESCAPAN" se deshace letra a letra | Latido, dron grave, caja de música que se apaga |
| 2 | La puerta | Interior cálido de un local; un cliente sale a la noche de Melilla y sus 5 estrellas se van con él. Contador "Reseñas nuevas hoy: 0" | Igual, sube la tensión |
| 3 | Hasta hoy. | Silencio, negro, golpe: "HASTA HOY." con destello anamórfico | Medio segundo de silencio + braam, sub y platillo |
| 4 | Presentamos | Las bandas de cine se abren. Órbita de cámara alrededor de la tarjeta 3D de metacrilato, con barrido de luz | Arpegio pulsante que crece |
| 5 | El toque | El móvil baja, toca la tarjeta (onda expansiva y destello), se abre la ficha y las 5 estrellas vuelven volando a su sitio una a una | Subida, impacto, campanas de cristal |
| 6 | Sin apps / Sin códigos / Sin esperas | Tres cortes secos al ritmo: macro del icono NFC, canto de la tarjeta y cenital | Batería; un golpe por palabra |
| 7 | Melilla | Atardecer sobre Melilla la Vieja, faro con haz de luz y reflejo en el mar | La música pasa a modo mayor |
| 8 | Un toque. Cinco estrellas. | Dos golpes de texto y cinco estrellas 3D en arco | Dos impactos |
| 9 | Pide la tuya | Tarjeta 3D girando con estrellas en órbita y teléfono que se descifra | Pad final, sin prisa |

## Técnica
- **3D real** con React Three Fiber (`@remotion/three`): tarjeta de metacrilato con la impresión real (material con transmisión y barniz), móvil genérico con pantallas diseñadas en Remotion (`PantallaBloqueo`, `PantallaResena`), estrellas extruidas metálicas e iluminación de estudio con *Lightformers* (reflejos sin descargar HDRI). Todo animado con `useCurrentFrame()` para que cada fotograma sea determinista.
- **GSAP** (`src/useGsap.ts`): SplitText, ScrambleText y DrawSVG sincronizados fotograma a fotograma.
- **Postproducción**: bandas de cine 2.39 que se abren en la revelación, grano de película, viñeta, destellos anamórficos, flashes de impacto, fundidos y subtítulos de cine con la palabra activa en oro.
- **Sonido**: narrador Piper es_ES con el tono un 5 % más grave y una reverberación corta. La música y los efectos están compuestos por código y se calculan a partir de los tiempos exactos de la voz, así que cada golpe cae justo en su corte. La música baja automáticamente mientras habla la voz (ducking).
- El render 3D necesita `--gl=swangle`. El bloom de `@react-three/postprocessing` no funciona en este modo de render: los brillos se hacen con materiales emisivos y capas 2D.

## Notas
- La pantalla del móvil es una interfaz genérica, no la de Google. El logo de Google solo aparece en la foto real de la tarjeta.
- "Reseñas nuevas hoy: 0" y el resto de textos son ilustrativos: no hay estadísticas en el vídeo.
- Para usar una foto real de Melilla la Vieja en el plano 7, guárdala como `public/fotos/melilla-la-vieja.jpg`. Usa una foto propia o con licencia libre y anota aquí el autor.

# «¿A QUIÉN ELIGEN?» · anuncio TikTok a 60 fps (`AQuienEligen`, 36 s)

`a_quien_eligen_9x16.mp4` y `subtitulos_mapa.srt`. Guion y eventos: `audio/guion_mapa.json` · audio: `audio/make_audio_mapa.py` · escenas: `src/mapa/`.

**La idea:** el espectador se pone en el lugar del cliente. Ante dos restaurantes, casi todo el mundo elige el que tiene más reseñas. El vídeo hace la pregunta, deja que el espectador responda mentalmente y después le da la vuelta: «aunque tú cocines igual de bien».

| # | Escena | Qué se ve |
|---|---|---|
| 1 | Gancho | Mapa nocturno de Melilla; se escribe «cenar en Melilla» tecla a tecla y aparece «¿A QUIÉN eligen?» |
| 2 | La duda | Zoom a dos pines; las fichas aparecen al ritmo del sonido: 4,8 (512) frente a 4,3 (9). «¿Cuál elige? 🤔» |
| 3 | El veredicto | Un dedo toca la del 512, sello «EL DE 500 RESEÑAS», la tuya se apaga |
| 4 | Ciudad 3D | Vuelo nocturno sobre una ciudad 3D: la columna de luz de cada local mide sus reseñas |
| 5 | El olvido | Chat de clientes («luego te pongo la reseña…»), sello rojo «NUNCA LLEGÓ» con sacudida |
| 6 | La solución | La tarjeta NFC 3D cae y rebota sobre una barra de madera, con bokeh cálido |
| 7 | El toque | El móvil 3D toca la tarjeta (ondas NFC), se abre una ficha genérica, se llenan las 5 estrellas, «Publicar» y lluvia de estrellas |
| 8 | Crece | La cámara orbita la ciudad: llegan notificaciones de reseñas y tu columna sube con cada una |
| 9 | Llamada a la acción | Marca «NFC MELILLA», tarjeta 3D girando, teléfono que se descifra y pregunta para comentarios |

## Mejoras respecto a los anteriores
- **60 fps** para un movimiento más fluido en TikTok.
- **Eventos sincronizados:** cada golpe, tecla, estrella y notificación se define una sola vez en el guion. El script de audio coloca el efecto de sonido y Remotion anima la imagen en el mismo fotograma.
- Transiciones *whip* con desenfoque de movimiento entre escenas, físicas de muelle, subtítulos estilo TikTok en grupos de 2–3 palabras con palabras clave en oro, y titulares con SplitText de GSAP.
- La música cambia de un lo-fi en menor (el problema) a un ritmo brillante en mayor con *pumping* justo cuando aparece la tarjeta.
- Las fuentes (Bricolage Grotesque e Instrument Serif, licencia OFL) están incluidas en `public/fuentes/` para que el render no dependa de internet.

## Datos y fuentes
- La idea de que el número de reseñas y la puntuación influyen en la posición en Google Maps viene de la ayuda oficial de Google: *Consejos para mejorar el posicionamiento local en Google*. Esa página dice que «la cantidad de reseñas y las puntuaciones positivas» pueden mejorar el posicionamiento local de una empresa. https://support.google.com/business/answer/7091
- Los negocios, cifras (512 / 9 reseñas), mensajes y nombres del vídeo son **ilustrativos**, no datos reales. Por eso el vídeo no presenta ninguna estadística como hecho.
- Las interfaces de móvil y de mapa son genéricas (no imitan Google). El logo de Google solo aparece en la foto real de la tarjeta.

# «CUENTA LOS PASOS» · un solo plano continuo (`CuentaLosPasos`, 32 s, 60 fps)

`cuenta_los_pasos_9x16.mp4` y `subtitulos_pasos.srt`. Guion y eventos: `audio/guion_pasos.json` · audio: `audio/make_audio_pasos.py` · animación: `src/pasos/`.

**La idea:** el problema no es que al cliente no le haya gustado, sino que dejar una reseña cuesta demasiados pasos. El vídeo los cuenta uno a uno. En el quinto llega un mensaje y el cliente lo deja para luego. Después la cámara se aleja y enseña los siete pasos frente a un único toque con la tarjeta NFC.

| Momento | Qué se ve |
|---|---|
| Gancho | «¿Por qué tus clientes no te dejan reseñas?» palabra a palabra y golpe con «Cuenta los pasos.» |
| Pasos 1–5 | La cámara baja por una ruta. Un punto azul (el cliente) avanza de estación en estación: abrir la app de mapas, escribir «Bar de Melilla», elegir «Tu Bar», bajar por la ficha y llegar a «Escribir una reseña». La barra superior se llena como unas historias de Instagram |
| El mensaje | Llega un mensaje de «Mamá»: la música se corta, el móvil se aparta y la ruta se rompe en rojo: «Luego lo hago.» / «Y nunca lo hace.» |
| Giro | La cámara se aleja y se ve todo el mundo: «7 pasos.» a la izquierda y «Un toque.» a la derecha, junto a la tarjeta real |
| Toque | El móvil se acerca a la tarjeta, salen las ondas NFC, se abre la ficha y se rellenan las 5 estrellas |
| Llamada a la acción | La tarjeta se centra: «NFC Melilla», teléfono y «Etiqueta a un negocio de Melilla que la necesite 👇» |

## Skills consultadas para este vídeo
El buscador de skills.sh no responde desde este entorno. Las skills se localizaron por internet, se descargaron a una carpeta temporal y se leyeron antes de usarlas. No están instaladas en el proyecto.
- **cinematic-camera** (Liamrjohnston/remotion-motion-graphics-skill): un único mundo más grande que la pantalla y una cámara compartida con fotogramas clave de foco y zoom. Patrón: mantener → viajar → mantener, cerrar con un plano estable y evitar el neón y los brillos.
- **frontend-design** (anthropics/skills): una sola familia tipográfica (Archivo, en cortes expandido, semiexpandido y normal), una paleta propia sacada del azul de la tarjeta, nada de una palabra suelta en cursiva o en otro color y numeración solo porque el contenido es de verdad una secuencia.
- **motion-director** (tarouco/motion-design-agent-skills): cada movimiento tiene una función (explicar causa, escala o cambio de estado), no es decoración.

## Datos y fuentes
- Pasos para dejar una reseña según la ayuda oficial de Google Maps: abrir Maps, buscar el sitio, abrir su ficha, ir a la sección de reseñas, tocar las estrellas, escribir y publicar. https://support.google.com/maps/answer/6230175 · Android Authority describe la misma ruta en Android, bajando por la ficha hasta «Escribir una reseña»: https://www.androidauthority.com/how-to-leave-a-google-review-3262531/
  El «7 pasos» del vídeo agrupa esa ruta de forma ilustrativa (abrir app, buscar, elegir, bajar, pulsar, puntuar, publicar). El número exacto depende del móvil y de la versión de la app.
- NFC: Apple documenta que los iPhone XS y posteriores leen etiquetas NFC con una URL en segundo plano, sin abrir ninguna app (el móvil debe estar en uso y desbloqueado). https://developer.apple.com/documentation/corenfc/adding-support-for-background-tag-reading · En Android hace falta tener el NFC activado. Los móviles sin NFC necesitan otra vía, como un código QR.
- El bar, los nombres, el mensaje de «Mamá» y las pantallas son ilustrativos y genéricos (no imitan ninguna app). El logo de Google solo aparece en la foto real de la tarjeta.

# «EL JARDÍN DE LAS RESEÑAS» · relajante, con voz nueva (`JardinResenas`, 35 s, 60 fps)

`jardin_resenas_9x16.mp4` y `subtitulos_jardin.srt`. Guion y eventos: `audio/guion_jardin.json` · audio: `audio/make_audio_jardin.py` · animación: `src/jardin/Jardin.tsx`.

**La idea:** una metáfora tranquila. Cada cliente contento trae una semilla, pero «luego te pongo la reseña» y el viento se la lleva. La tarjeta NFC es el cartel del jardín: un toque y la semilla cae donde tiene que caer. Toque a toque, el negocio florece.

| Momento | Qué se ve |
|---|---|
| Gancho (en plena acción) | Primer plano de una flor abriéndose: sus cinco pétalos se vuelven dorados, uno por estrella. «Este jardín crece con cada reseña que te dejan.» La flor se rebobina hasta volver a ser semilla |
| Semillas | Semillas de diente de león llegan flotando, una por cliente contento |
| El viento | Una ráfaga se las lleva fuera del plano: «Luego te pongo la reseña»… y nunca se planta |
| La tarjeta | La tarjeta real cae clavada en la tierra como cartel del jardín |
| El toque | Un móvil la toca, salen ondas doradas, una semilla brillante cae, brota y se abre la flor con 5 pétalos dorados |
| Florece | El jardín se llena de flores generadas por código, el cielo pasa a la hora dorada y aparece polen flotando |
| Final | «NFC Melilla», «Tarjetas NFC de reseñas para tu negocio» y el teléfono, con el jardín al atardecer (una sola petición, sin pedir nada más) |

**Voz:** Piper `es_ES-sharvard-medium`, voz femenina (speaker F), un 10 % más lenta, con pausas más largas entre frases, ecualización cálida y algo de sala. **Música:** kalimba y pad en acordes abiertos (Fa maj7 · La m7 · Re m9 · Do add9) a 76 bpm. En el viento solo quedan notas sueltas, y cuando florece el jardín entra un pulso suave con escobillas.

## Skills nuevas consultadas
Se descargaron y se leyeron antes de usarlas, pero no se instalaron.
- **viral-tiktok-content** y **viral-hooks** ([vyralcontent/content-skills](https://github.com/vyralcontent/content-skills), MIT):
  - Gancho «en plena acción» con imagen, voz y texto en el primer segundo.
  - Estructura de 21–34 s: gancho → escalada unida con «pero» → recompensa visible → una sola petición.
  - Primera frase de la descripción con la idea principal y solo 3–5 hashtags concretos.
  - Nada de «sígueme para más».
- **algorithmic-art** ([anthropics/skills](https://github.com/anthropics/skills)): primero una filosofía generativa y luego el código. Aquí la filosofía es «Crecimiento recursivo»:
  - Plantas con ramificación recursiva y azar sembrado, así que cada fotograma es reproducible.
  - Semillas en un campo de ruido.
  - Referencia escondida: cada flor tiene 5 pétalos que se vuelven dorados, como las 5 estrellas.

## Datos y fuentes
- La idea de que «quien te busca en Google lo ve» se apoya en la ayuda de Google Business Profile: el número de reseñas y las puntuaciones positivas pueden mejorar el posicionamiento local. https://support.google.com/business/answer/7091
- El vídeo no muestra cifras. El jardín es una metáfora, no una estadística.
- El móvil es genérico. El logo de Google solo aparece en la foto real de la tarjeta.

---

# Vídeo 7 · «3 FORMAS DE PEDIR RESEÑAS (de peor a mejor)» — `TresFormas`

Ranking rápido de 28 s con cortes secos y mucho ritmo:
- **#3 Pedirla de palabra:** «¡Sí, sí! Luego te la pongo». Spoiler: no la pone.
- **#2 Mandar el enlace por WhatsApp:** se queda enterrado entre los audios del grupo de la familia.
- **#1 La tarjeta NFC:** acercan el móvil, se abre la ficha y dejan la reseña en segundos.
- **Cierre:** llamada a la acción con el teléfono.

- **Voz:** Piper `es_ES-sharvard-medium` (voz femenina) a ritmo normal (`length_scale` 0.88). La frase del cliente la dice `es_ES-davefx-medium` con filtro de «voz de otra persona».
- **Música:** house-pop a 124 bpm con sidechain, generada en Python. La música baja cuando habla la voz (ducking).
- **SFX:** cada efecto va sincronizado con su evento del guion (subidón + impacto en cada número, zumbido de error, globitos de mensaje, campanitas y estrellas).
- **Subtítulos karaoke palabra a palabra:** salen de los alineamientos de fonemas de Piper; se resalta la palabra activa.
- **Archivos:** guion en `audio/guion_ranking.json`, audio en `audio/make_audio_ranking.py`, escenas en `src/ranking/Ranking.tsx`.

## Skills consultadas para este vídeo
Se leyeron como referencia; no se instalaron.
- `iart-ai/tiktok-video-skills` → **short-form-video**:
  - texto del gancho en pantalla desde el fotograma 1, sin fundido;
  - interrupción de patrón cada 2–4 s (zoom de golpe, sacudida, pegatinas);
  - una sola petición al final;
  - zonas seguras de TikTok.
- `iart-ai/tiktok-video-skills` → **caption-animation**:
  - subtítulos de 1–3 palabras por página, con la palabra activa resaltada;
  - letra gruesa con contorno negro, a ~65 % de la altura.
- `thecraighewitt/skills` → **youtube/retention-editing**: formato ranking de peor a mejor (bucle abierto: el espectador se queda hasta el #1).

## Datos y fuentes
El vídeo no usa estadísticas, solo describe cómo funciona:
- **NFC:** comunicación inalámbrica de corto alcance, a unos pocos centímetros; los móviles actuales leen etiquetas NFC sin app. NFC Forum: https://nfc-forum.org/learn/nfc-technology/
- **Lectura en iPhone:** desde el iPhone XS lee etiquetas NFC en segundo plano. Soporte de Apple: https://support.apple.com/es-es/guide/iphone/iph5f7e2f9e2/ios
- **Enlace de reseñas:** Google ofrece a los negocios un enlace directo para pedir reseñas. Ayuda de Google Business Profile: https://support.google.com/business/answer/3474122

---

# Vídeo 8 · «3 COSAS QUE NO SABÍAS DE MELILLA» — `TresCosasMelilla`

Vídeo de curiosidades de 45 s presentado por **Nefi**, una mascota animada: una tarjeta NFC con brazos y piernas que cambia de sombrero en cada dato (explorador, boina, casco de minero).
- **Dato 1:** Melilla es española desde 1497, quince años antes de que Castilla conquistara Navarra (1512).
- **Dato 2:** después de Barcelona, es la ciudad de España con más edificios modernistas. Muchos los diseñó el arquitecto catalán Enrique Nieto.
- **Dato 3:** bajo Melilla la Vieja están las Cuevas del Conventico, excavadas en la roca. Servían de refugio en los asedios y los soldados tallaron nichos para dormir entre ataque y ataque.
- **Extra:** la tarjeta NFC de reseñas. La mascota se revela como la tarjeta y un móvil la toca.
- **Cierre:** teléfono y pregunta para comentarios.

**Personaje** (`src/melilla/Mascota.tsx`):
- Rig 2D en SVG con piezas y pivotes propios: cuerpo, brazos, piernas, ojos, pupilas, cejas y boca.
- Biblioteca de poses (`idle`, `saluda`, `señala`, `sorpresa`, `feliz`, `piensa`, `presume`, `preocupa`) que se mezclan con muelle.
- Parpadeo, respiración y squash & stretch al aterrizar.
- **Sincronía labial:** la boca se elige en cada fotograma a partir de los fonemas reales de la voz (alineaciones de Piper → visemas A/E/I/O/U/M).

**Audio** (`audio/make_audio_melilla.py`):
- Voz Piper `es_ES-sharvard-medium` a ritmo normal (`length_scale` 0.88).
- Pop mediterráneo a 114 bpm (ukelele, marimba, bajo y shaker), con ducking bajo la voz.
- Efectos por evento: «boing», olas, lápiz, silbato de bajada, cañonazos, ronquido, campanitas NFC y estrellas.

**Transiciones:** iris circular entre escenas.

**Subtítulos:** karaoke palabra a palabra.

## Skills consultadas para este vídeo
Del repositorio `calesthio/OpenMontage`. Se leyeron como referencia; no se instalaron.
- **svg-character-animation:** animar con transformaciones y pivotes estables; animación guiada por el fotograma en Remotion.
- **character-rigging:** personaje dividido en piezas con pivotes, jerarquía y ojos/pupilas/boca separados.
- **pose-library-design:** biblioteca de poses y emociones; secuencia anticipación → acción → pausa (con pausas para que se lea la actuación).
- **character-animation-qa:** revisión por muestreo de fotogramas (extremidades unidas, capas, expresiones legibles) y ffprobe del MP4 final.

## Datos y fuentes
- **Conquista de Melilla:** 17 de septiembre de 1497, por Pedro de Estopiñán (Casa de Medina Sidonia).
  - Real Academia de la Historia: https://dbe.rah.es/biografias/39372/pedro-de-estopinan-y-virues
  - Wikipedia: https://en.wikipedia.org/wiki/Conquest_of_Melilla
- **Conquista de Navarra:** en 1512; se incorporó a la Corona de Castilla en 1515.
  - Universidad de Zaragoza: https://zaguan.unizar.es/record/97833/files/TAZ-TFG-2020-3717.pdf
  - Kiddle: https://ninos.kiddle.co/Conquista_de_Navarra
- **Patrimonio modernista:** Melilla es la segunda ciudad española con más patrimonio modernista, tras Barcelona.
  - Directo al Paladar: https://www.directoalpaladar.com/viajes/inesperada-ciudad-patrimonio-modernista-espana-solo-detras-barcelona
  - Baleària: https://www.balearia.com/en/blog/modernismo-melilla
- **Enrique Nieto:** arquitecto catalán, autor de numerosos edificios de Melilla.
  - Wikipedia: https://en.wikipedia.org/wiki/Enrique_Nieto_(architect)
  - No se usa la frase «discípulo de Gaudí» porque está discutida.
- **Cuevas del Conventico:** excavadas en la roca de Melilla la Vieja. Fueron refugio durante los asedios y conservan nichos excavados por los soldados para dormir entre ataques.
  - spain.info: https://www.spain.info/es/lugares-interes/cuevas-conventico/
  - Lonely Planet: https://www.lonelyplanet.com/pois/1144836

---

# Vídeo 9 · «UN DÍA EN UN BAR DE MELILLA» — `UnDiaEnUnBar`

Historia tranquila de 46 s, del amanecer a la noche:
1. **7:00:** Lola sube la persiana de su bar frente al mar.
2. **Desayuno:** café, tostada con tomate y charla.
3. **Cliente nuevo:** entra alguien, prueba el café y sonríe… pero se va y nadie se entera.
4. **La tarjeta NFC:** junto a la caja está la tarjeta; el cliente acerca el móvil y deja cinco estrellas.
5. **Por la tarde:** alguien que pasea por el puerto encuentra el bar con esa reseña.
6. **Cierre:** NFC Melilla, el teléfono en pantalla y una pregunta para comentar.

«Bar Lola» y su reseña son ficticios, parte del cuento.

**Voz:**
- **Kokoro (`em_alex`):** modelo neuronal más reciente y mucho más natural que Piper (más entonación y ritmo de habla real), a velocidad normal.
- **Tratamiento:** cadena cálida (paso alto, cuerpo, compresión suave y sala pequeña).
- **Subtítulos:** Kokoro no da tiempos de palabra, así que se alinean con DTW sobre MFCC contra una lectura de referencia de Piper. El teléfono no se dice en voz alta: aparece en pantalla.

**Audio:**
- **Música:** lo-fi a 78 bpm (Rhodes con trémolo, escobillas, bajo y crepitar de vinilo).
- **Ambiente:** olas al principio y al final, murmullo de bar en el centro.
- **Efectos suaves:** persiana, cucharilla, crujido de tostada, campanilla de puerta, campanitas NFC y estrellas.
- **Ducking:** la música y el ambiente bajan suavemente bajo la voz.

**Diseño y movimiento** (`src/bar/Bar.tsx`):
- **Estética:** degradados malla que cambian con la hora del día, tarjetas de cristal líquido (`backdrop-filter`) y grano de película.
- **Tipografía:** Bricolage Grotesque con Instrument Serif cursiva.
- **Movimiento:** cámara que respira (push-in lento) y entradas con desenfoque a nítido.
- **Transiciones:**
  - `@remotion/transitions` en `TransitionSeries`: `slide` con `springTiming`, `fade` y `wipe`.
  - Destellos de luz cálida (fuga de luz) como `TransitionSeries.Overlay` en el paso del amanecer al desayuno y de la tarjeta al atardecer.
  - El `lightLeak` de `@remotion/effects` necesita WebGPU y en el render sin GPU salía en blanco, así que el destello se hace con degradados en modo *screen*.

## Skills consultadas para este vídeo
- **`remotion-best-practices`** (instalada en el proyecto): reglas `transitions`, `light-leaks` y `motion-blur`. Recomiendan `TransitionSeries`, transiciones y overlays alternados, y `springTiming` para un movimiento orgánico.
- **`frontend-design`** de Anthropic (leída antes): una dirección estética clara y tipografía con carácter en vez de fuentes genéricas.
- **`launch-video`** (estética *Liquid Glass*, solo como referencia de búsqueda): cristal esmerilado y entradas con muelle, nunca lineales.

## Datos
No hay datos ni estadísticas: es una historia de ficción para enseñar cómo funciona la tarjeta.

---

# Vídeo 10 · ¿VERDADERO O FALSO? (concurso)

`npx remotion render VerdaderoOFalso verdadero_o_falso_9x16.mp4` · 56,9 s · 60 fps · subtítulos en `subtitulos_quiz.srt`.

**Idea:** un concurso de televisión con tres preguntas sobre las tarjetas NFC. Después de cada pregunta hay una cuenta atrás de 3 segundos para que el espectador piense antes de la respuesta, lo que lo mantiene mirando. Termina con un marcador «¿Cuántas has acertado?», que invita a comentar, la tarjeta y el teléfono, y una escena final de **«dale like y síguenos»** (a partir de ahora va al final de todos los vídeos).

**Voz:** Kokoro `ef_dora`, voz femenina de presentadora con un tono natural, a velocidad 1,04. Los tiempos de palabra se alinean con DTW contra una lectura de referencia de Piper. El teléfono no se dice en voz alta: solo aparece en pantalla.

**Audio** (`audio/make_audio_quiz.py`):
- **Música:** funk de concurso a 112 bpm (bombo, palmas, órgano y metales). Se calla durante cada cuenta atrás.
- **Cuenta atrás:** tictac cada medio segundo y una nota de tensión que sube.
- **Efectos:** golpe y fanfarria «tadaa» al revelar la respuesta, campanas, pops y *whoosh* en los cambios de escena.
- **Ducking:** la música baja bajo la voz.

**Skills aplicadas (leídas, no instaladas):**
- **`countdown-video`:** la cuenta atrás se calcula a partir del fotograma, no de temporizadores. El anillo se vacía y cambia de color (cian, oro, rojo), y los dígitos ruedan como un cuentakilómetros.
- **`lower-thirds`:** los rótulos de explicación entran escalonados (barra, título, subtítulo) y salen más rápido de lo que entran.
- **`remotion-best-practices` / transitions:** `clockWipe` entre preguntas (el propio reloj hace de transición), `slide` con `springTiming` y `wipe`.

**Diseño:**
- **Plató:** focos que barren, suelo LED en perspectiva y bombillas de marco que parpadean.
- **Respuestas:** botones VERDADERO y FALSO; al revelar, el correcto se ilumina y el incorrecto se apaga, con confeti, destello y sacudida.
- **Progreso:** indicador de pregunta 1, 2 y 3 en la parte superior.

## Fuentes de los datos
1. **Las etiquetas NFC pasivas no llevan pila:** se alimentan del campo electromagnético del lector (el móvil).
   - NXP, *NFC Forum Type tags*.
   - STMicroelectronics, *NFC tags*.
   - Android Central, «Do NFC tags need power?».
2. **El iPhone XS/XR (2018) y posteriores leen etiquetas NFC en segundo plano sin app** (*Background Tag Reading*).
   - Apple Developer, *Adding Support for Background Tag Reading*.
   - MacRumors.
   - En Android, la mayoría de móviles con NFC activado abren el enlace de la etiqueta sin instalar nada.
3. **Los propietarios pueden responder a las reseñas desde su Perfil de Empresa de Google** y la respuesta es pública.
   - Ayuda de Google Business Profile, «Leer y responder a las reseñas» (support.google.com/business/answer/3474122).

La reseña de la clienta que aparece en pantalla es ilustrativa.

---

# Vídeo 11 · 7 SEÑALES DE QUE TU NEGOCIO PIERDE RESEÑAS (ritmo rápido)

`npx remotion render SieteSenales siete_senales_9x16.mp4` · 43 s · 60 fps · subtítulos en `subtitulos_rapido.srt`.

**Idea:** una cuenta atrás rápida del 7 al 1 en la que cada señal dura unos 3 segundos. Tiene cortes secos al ritmo, la número 1 llega con redoble y caída de la música (*drop*) y luego viene la solución. Termina con la llamada a la acción y la escena de **like y síguenos**. Es más corto que los anteriores porque se pidió más velocidad.

**Formato:**
- **Estilo:** neo-brutalista, con colores planos que cambian en cada corte, bordes negros gruesos, sombras duras y una trama de puntos en movimiento.
- **Texto:** los subtítulos son el elemento principal. Van en mayúsculas gigantes y cada palabra entra de golpe.

**Voz y audio:**
- **Voz:** Kokoro `em_alex` a velocidad 1,16, con energía.
- **Música:** electrónica a 128 bpm con *sidechain* (el bajo «respira» con el bombo).
- **Efectos:**
  - Subidas e impactos en cada número.
  - Zumbido de error en las malas noticias.
  - Redoble que acelera antes de la número 1.
  - Campanas en las estrellas.
- **Ducking:** la música baja bajo la voz.
- Script: `audio/make_audio_rapido.py`.

**Skills nuevas (de `remotion-best-practices`):**
- **`audio-visualization`:** `useWindowedAudioData` + `visualizeAudio` leen la propia mezcla. El bajo hace latir la imagen y la trama, y hay barras de espectro abajo.
- **`motion-blur`:** `<CameraMotionBlur>` de `@remotion/motion-blur` da un desenfoque de movimiento real a los números que entran disparados.
- **`text-highlights`:** `@remotion/rough-notation` dibuja a mano un resaltado en las palabras clave, un tachón en «¡Luego lo hago!» y un círculo en «Tú».
- **`@remotion/paths`:** `evolvePath` dibuja la gráfica de reseñas que cae.
- **Montaje:** cortes secos con zoom de entrada y un destello de 3 fotogramas, en lugar de transiciones suaves. Sacudida de cámara en cada impacto.

## Datos
Las señales son situaciones habituales y no se dan cifras.

Los dos datos técnicos ya están verificados en el vídeo 10:
- **La tarjeta no lleva pilas:** NXP, STMicroelectronics.
- **Se lee sin aplicación en iPhone (desde 2018) y en la mayoría de Android con NFC:** Apple Developer, *Background Tag Reading*.

El mes de la «última reseña», el gráfico y las estrellas son ilustrativos.

---

# Vídeo 12 · LA OBRA (tragicomedia en cinco actos)

`npx remotion render LaObra la_obra_9x16.mp4` · 44,4 s · 60 fps · subtítulos en `subtitulos_teatro.srt`.

**Idea de dirección:**
- La historia de un negocio perfecto sin reseñas, contada como una obra de teatro.
- Cada acto es un género de cine distinto, con su propia luz, paleta, tipografía, música, tratamiento de voz, movimiento de cámara y transición de salida.
- La misma foto de Melilla la Vieja hace de **decorado** en todos los actos. Como en un teatro, la iluminación la transforma: cálida, blanco y negro, sepia, contraluz, neón y oro.
- Voz y ritmo iguales que en «7 señales»: Kokoro `em_alex` a 1,16.

| Acto | Luz y paleta | Tipografía | Cámara / perspectiva | Música | Voz | Transición de entrada |
|---|---|---|---|---|---|---|
| Telón | Terciopelo rojo, foco cálido, candilejas | Playfair Display cursiva, IM Fell | Empuje lento, público en silueta | Redoble de timbal y acorde orquestal | Sala de teatro | — |
| I · Cine negro | Blanco y negro, sombras de persiana, lluvia | Special Elite (máquina de escribir) | Plano holandés y contrapicado | Jazz con contrabajo y trompeta con sordina | Reverb larga | Fundido a negro |
| II · Cine mudo | Sepia, parpadeo, rayas, polvo, perforaciones | IM Fell English (rótulos intercalados) | Cámara acelerada (15 imágenes/s) y vaivén | Ragtime de piano «enlatado» con proyector | Gramófono | Iris |
| III · Western | Atardecer naranja, contraluz | Rye | Zum de golpe y duelo de miradas en franjas | Silbido, guitarra con eco, trote | Eco de cañón | Película quemada |
| Entreacto | Años 50 en crema, turquesa y coral | Playfair + Abril Fatface | Isométrico | Bossa de ascensor | Megafonía | Telón |
| IV · Ciencia ficción | Synthwave neón, sol de rayas, rejilla 3D | Monoton + Orbitron | Órbita 3D | Synthwave con arpegio | Coro con barrido | Apagado de tele antigua |
| V · Musical | Focos de colores, marquesina de bombillas | Limelight | Grúa que baja | Big band con metales | Sala | Destello dorado |
| Fin | Telón que se cierra, rosas | UnifrakturMaguntia + Abril Fatface | — | Acorde final y aplausos | Sala | Telón |
| Like | Foco y entradas de teatro selladas | Abril Fatface + IM Fell | Público aplaudiendo | Aplausos | Sala | Telón |

**Técnicas y skills:**
- `remotion-best-practices`: secuencias y transiciones a medida, una por cambio de acto.
- Fuentes locales con `FontFace` y `delayRender`.
- Grano de película con `feTurbulence`.
- Perspectiva CSS 3D: rejilla, órbita, isométrico y contrapicado.
- `random()` determinista para la lluvia, el polvo y el confeti.
- Muelles físicos.
- Síntesis de instrumentos en numpy: cuerda Karplus-Strong para el piano, la guitarra y el contrabajo; metales, timbales y aplausos granulares.

## Créditos
**Foto del decorado:**
- «Melilla La Vieja 7», de **MONUMENTA**, licencia **CC BY-SA 4.0** ([Wikimedia Commons](https://commons.wikimedia.org/wiki/File:Melilla_La_Vieja_7.jpg)).
- Se usa recortada y con filtros de color. El crédito aparece en pantalla en la escena final.
- Wikimedia limitó las descargas (error 429), así que solo se usó esta foto.

**Tipografías:** Google Fonts, licencia SIL OFL (Playfair Display, Special Elite, IM Fell English, Rye, Monoton, Orbitron, Limelight, Abril Fatface y UnifrakturMaguntia).

## Datos
- **Sin pilas y sin aplicaciones:** verificado en el vídeo 10 (NXP, STMicroelectronics, Apple Developer).
- **Pagar con el móvil usa NFC:** Apple Pay y Google Pay funcionan por NFC en los datáfonos *contactless*.
  - Apple, «Apple Pay security and privacy overview».
  - Google, «Google Wallet: pagar sin contacto».
- **Lo ilustrativo:** el cliente, el dueño, la competencia y las estrellas son ficción, parte de la obra.

---

# Extra · APOLO Y DAFNE: DEL LAUREL AL MÁRMOL (proyecto de clase, 16:9)

`npx remotion render ApoloYDafne apolo_y_dafne_16x9.mp4` · 1:59 · 1920×1080 · 30 fps · subtítulos aparte en `subtitulos_dafne.srt` (no van incrustados, para dejar la imagen limpia).

Es un recurso audiovisual para una exposición oral de Literatura Universal, proyectado en la pizarra digital. Relaciona *Apolo y Dafne* de Bernini con el *Cancionero* de Petrarca y con el soneto XIII de Garcilaso de la Vega.

**Ampliación a 1:59:** se añaden dos escenas.
- **«El taller»:** Bernini tenía 23 años; la escultura mide 2,43 m; y en la base está la cartela latina de Barberini («Quisquis amans sequitur fugitivae gaudia formae…»): quien persigue la belleza que huye se queda con hojas o bayas amargas.
- **«España»:** el laurel de Petrarca llega a Garcilaso, que en su soneto XIII («A Dafne ya los brazos le crecían») hace que Apolo, a fuerza de llorar, riegue el árbol que le hace llorar.

- **Hilo conductor:** el amor imposible que se convierte en laurel, y el laurel convertido en símbolo de la gloria poética.
- **Estructura encuadrada:** empieza y termina en la escultura.
- **Texto en pantalla mínimo:** lugar y fecha, el juego *Laura / lauro / l'aura / l'auro*, una cita y la frase final.
- **Imágenes:** ilustraciones animadas de estilo museo.
  - Dafne de mármol sobre un pedestal, con laurel que brota y corteza que sube.
  - Apolo como boceto dorado que se dibuja solo.
  - Petrarca de perfil con su capucha roja, un manuscrito iluminado, el Capitolio dibujado a línea y la corona de laurel.
  - No hay fotos porque Wikimedia limitó las descargas (error 429). La foto real de la escultura puede ir en las diapositivas de la exposición.
- **Capa de efectos** (`src/dafne/efectos.tsx`, versión con más detalle visual):
  - **En todo el vídeo:**
    - grano de película y parpadeo de proyector;
    - cámara que «respira»;
    - fugas de luz doradas en cada cambio de escena;
    - rayos volumétricos y bokeh.
  - **Sala:** la Galleria Borghese, con hornacinas, pilastras y suelo en perspectiva con paralaje, y destellos que recorren el mármol.
  - **El taller:** maza y cincel que golpean, chispas y esquirlas, y brillos sobre la cartela.
  - **Apolo:** estela de copias fantasma y ráfagas de viento, destello en el instante en que la alcanza, y línea del tiempo con siglos.
  - **Aviñón:** vela con luz parpadeante y pétalos que caen.
  - **La clave:** onda de luz verde cuando *Laura* se vuelve *lauro*.
  - **La metamorfosis:** hilo de luz entre Petrarca y Dafne, y halo giratorio.
  - **El Capitolio:** público que se levanta y aplaude, lluvia de hojas doradas y halo de gloria.
  - **España:** ruta Aviñón → Roma → Toledo (esquema, no a escala) y ondas donde caen las lágrimas.
  - **Cierre:** ornamento dorado que se dibuja en la cartela.
- **Voz:** Kokoro `em_alex` a 0,92, serena.
- **Música:** barroca sintetizada en re menor (clavecín, cuerdas y bajo), con *ducking*.

## Fuentes de los datos
- **Bernini, *Apolo y Dafne*:**
  - Hecha entre 1622 y 1625 para el cardenal Scipione Borghese. Está en la Galleria Borghese de Roma.
  - El dístico moralizante de la base es de Maffeo Barberini.
  - [Galleria Borghese, ficha de la obra](https://www.collezionegalleriaborghese.it/en/opere/apollo-and-daphne) · [Wikipedia](https://en.wikipedia.org/wiki/Apollo_and_Daphne_(Bernini)) · [Finestre sull'Arte](https://www.finestresullarte.info/en/works-and-artists/gian-lorenzo-bernini-s-apollo-and-daphne-the-most-spectacular-of-the-bourgeois-groups)
- **Petrarca:**
  - Vio a Laura por primera vez el 6 de abril de 1327 en la iglesia de Santa Clara de Aviñón.
  - Fue coronado poeta con laurel en el Capitolio el 8 de abril de 1341.
  - El *Cancionero* tiene 366 poemas.
  - [Britannica](https://www.britannica.com/biography/Petrarch) · [EBSCO Research Starters](https://ebsco.com/research-starters/history/petrarch-meets-laura) · [Università di Milano, Carte Romanze](https://riviste.unimi.it/index.php/carteromanze/article/download/29601/25350/90291)
- **Canción 23, la «canción de las metamorfosis»:**
  - El poeta se transforma en laurel: «facendomi d'uom vivo un lauro verde».
  - [ICI Berlin, «Shape of desire»](https://press.ici-berlin.org/doi/10.37050/ci-18/shape-of-desire.html) (cita el verso) · [Manifold, *The Complete Canzoniere*](https://cuny.manifoldapp.org/read/the-complete-canzoniere/section/19896f8f-7f69-433a-88cf-2b09be0db631) · [Wikisource, traducción española](https://es.wikisource.org/wiki/Cancionero_(Petrarca)/Al_dulce_tiempo_de_la_edad_primera)
- **Bernini (ampliación):**
  - Empezó la obra hacia los 23 años (nació en 1598). Es de mármol de Carrara y mide 243 cm.
  - La cartela de la base lleva el dístico de Maffeo Barberini, el futuro Urbano VIII. Solo se muestra el primer verso, porque la grafía del segundo varía entre fuentes.
  - [Galleria Borghese](https://www.collezionegalleriaborghese.it/en/opere/apollo-and-daphne) · [Wikipedia](https://en.wikipedia.org/wiki/Apollo_and_Daphne_(Bernini)) · [Finestre sull'Arte](https://www.finestresullarte.info/en/works-and-artists/gian-lorenzo-bernini-s-apollo-and-daphne-the-most-spectacular-of-the-bourgeois-groups)
- **Garcilaso de la Vega, soneto XIII:**
  - Es uno de sus sonetos más petrarquistas y recrea la metamorfosis de Ovidio.
  - En los tercetos, Apolo hace crecer con sus lágrimas el árbol por el que llora.
  - Texto en dominio público. La grafía «qu'el oro» varía según la edición.
  - [UCM, Didáctica (Lengua y Literatura)](https://revistas.ucm.es/index.php/DIDA/article/download/DIDA9292110267A/20272/21215) · [Cultura Genial](https://www.culturagenial.com/es/garcilaso-de-la-vega/) · [Tesis, Università di Padova](https://thesis.unipd.it/retrieve/132dc262-8963-409e-87d6-32e6e77e93d6/TESI%20BERALDO%201222940.pdf)
- **El manuscrito de la escena 3** muestra los primeros versos reales de la canción 23 (dominio público).

**Tipografías:** Cinzel y Cormorant Garamond (Google Fonts, licencia SIL OFL).

# Serie de 7 · ideas distintas para NFC Melilla (9:16, 30 fps, 43–46 s)

Hay un solo motor para los 7 vídeos.
- **Audio:** `audio/make_audio_serie.py <nombre>` lee `audio/serie/<nombre>.json` y produce la voz Kokoro, los tiempos de palabra, la música (siete estilos sintetizados), los efectos y el *ducking*.
- **Imagen:** `src/serie/Serie.tsx` pinta cada línea con su *layout* y aplica el tema del vídeo: paleta, tipografías, fondo, transición, subtítulos y cámara.
- **Final común:** todos terminan con una pregunta para comentar, la tarjeta real con el teléfono (solo en pantalla, nunca en la voz) y el cierre **«dale like y síguenos»**.

| Vídeo | Composición | Idea | Estética | Voz | Música | Transición |
|---|---|---|---|---|---|---|
| `antes_despues_9x16.mp4` | AntesDespues | Pantalla partida ANTES/DESPUÉS | Azul noche + naranja, Bebas, grano lo-fi | ef_dora | lo-fi 82 bpm con crepitar de vinilo | cortina |
| `tres_mitos_9x16.mp4` | TresMitos | 3 mitos con sello de goma | Periódico: papel, tramado, Anton + máquina de escribir | em_santa | funk 108 bpm | zoom con desenfoque |
| `la_receta_9x16.mp4` | LaReceta | Receta: ingredientes y pasos | Mantel de cuadros, Pacifico + Fraunces | ef_dora | swing 132 bpm (bajo caminante, piano pulsado) | giro 3D |
| `nivel_desbloqueado_9x16.mp4` | NivelDesbloqueado | Videojuego: enemigos, power-up, combo y jefe final | Arcade 8 bits, Press Start 2P, rejilla en perspectiva | em_alex | chiptune 140 bpm | pixelado |
| `preguntas_frecuentes_9x16.mp4` | PreguntasFrecuentes | FAQ con tarjetas que giran | Menta y azul marino, Bungee, manchas de color | ef_dora | pop con punteos 100 bpm | barrido |
| `donde_la_pongo_9x16.mp4` | DondeLaPongo | Plano isométrico del local con 4 sitios | Violeta/turquesa, Archivo Expanded, cámara que vuela al sitio | em_santa | techno minimal 122 bpm | zoom |
| `pov_cliente_9x16.mp4` | PovCliente | POV en primera persona en la mesa | Neón nocturno, Bebas con brillo | em_alex | trap 140 bpm | corte con destello RGB |

## Datos que se usan y sus fuentes
- **No hay que instalar nada:**
  - Los iPhone XS y posteriores leen etiquetas NFC con URL en segundo plano.
  - En Android hace falta tener el NFC activado.
  - [Apple Developer, *Background Tag Reading*](https://developer.apple.com/documentation/corenfc/adding-support-for-background-tag-reading)
- **Sin pilas, a pocos centímetros:**
  - Las etiquetas NFC pasivas reciben la energía del campo del lector (el móvil).
  - Funcionan a unos 4 cm o menos.
  - [Wikipedia, Near-field communication](https://en.wikipedia.org/wiki/Near-field_communication) · [NXP, RFID/NFC](https://www.nxp.com/docs/en/brochure/make-your-products-smarter-with-RFID-NFC.pdf)
- **Incentivos prohibidos:**
  - Google prohíbe ofrecer incentivos (productos o descuentos gratis) a cambio de reseñas.
  - Sí permite pedirlas compartiendo el enlace del negocio.
  - [Google, Política de contenido de Perfil de Empresa](https://support.google.com/business/answer/3474122) · [Google, Consejos para conseguir reseñas](https://support.google.com/business/answer/7035772)
- **Responder a las reseñas:** lo permite el Perfil de Empresa de Google ([Consejos para conseguir reseñas](https://support.google.com/business/answer/7035772)).

No se usan estadísticas inventadas. Los ejemplos («mismo barrio, mismo café», el POV) son situaciones ilustrativas. La pantalla de reseña es una maqueta genérica («Tu Negocio»), sin marca de Google. El logo de Google solo aparece en la foto real de la tarjeta.

**Tipografías nuevas** (Google Fonts, SIL OFL): Anton, Bebas Neue, Press Start 2P, Pacifico, Space Grotesk, Bungee y Caveat.

---

# Campaña por sectores: 7 vídeos animados (uno por sector)

Basados en los guiones de [`campana_21_guiones.md`](campana_21_guiones.md). De cada sector se ha animado el concepto más visual. Duran entre 25 y 31 s: el briefing pedía 15–25 s y se suman el CTA y el cierre de like. Se generan con el mismo motor (`src/serie/Serie.tsx` + `audio/make_audio_serie.py`), al que se han añadido escenas, fondos, subtítulos, transiciones y ritmos nuevos.

| Vídeo | Composición | Sector · concepto | Escena nueva | Estética | Voz | Música | Transición |
|---|---|---|---|---|---|---|---|
| `sector_hosteleria_9x16.mp4` | SectorHosteleria | Hostelería · «La cuenta y la reseña» | Carrera con cronómetro: buscar a mano vs. un toque; notificaciones en pantalla de bloqueo | Pizarra de bar con marco de madera, Permanent Marker, subtítulos de tiza | em_alex | rumba (cajón, palmas, rasgueo, cadencia andaluza) 104 bpm | persiana |
| `sector_estetica_9x16.mp4` | SectorEstetica | Centro de uñas · «El toque final» | Plano macro a cámara lenta con visor REC, destello y purpurina | Rosa con brillos, Lobster | ef_dora | house 122 bpm | iris |
| `sector_autoescuela_9x16.mp4` | SectorAutoescuela | Autoescuela · «¡Aprobado!» | Volante que gira, sello y confeti | Asfalto con líneas de carretera, Russo One, subtítulos tipo matrícula | em_santa | dembow 96 bpm | volante (giro) |
| `sector_moviles_9x16.mp4` | SectorMoviles | Reparación de móviles · «30 móviles, 0 reseñas» | Contadores; búsqueda con dos fichas (ejemplo ficticio) | Placa de circuito con pulsos de luz, Orbitron, subtítulos LCD | em_alex | techno 124 bpm | corte RGB |
| `sector_turismo_9x16.mp4` | SectorTurismo | Alquiler de coches/alojamiento · «Melilla en 10 segundos» | Ruta en un esquema de Melilla (no a escala) con paradas | Postal de correo aéreo, Abril Fatface | ef_dora | pop 112 bpm | barrido |
| `sector_servicios_9x16.mp4` | SectorServicios | Servicios a domicilio · «La cartera» | Cartera de cuero que se abre y deja salir la tarjeta | Cuero con costuras, Bebas | em_santa | funk 104 bpm | giro 3D |
| `sector_padel_9x16.mp4` | SectorPadel | Pádel · «Punto de oro» | Marcador de pádel: 40-40, punto de oro, juego | Pista azul con red y líneas, Russo One | em_alex | trap 140 bpm | zoom |

**Normas de Google respetadas** (detalle en la sección 0 de los guiones):
- No se promete ninguna puntuación: el cliente elige las estrellas.
- No hay incentivos.
- No se pide reseña solo a los contentos: la autoescuela dice expresamente «aprueben o no».
- No sale competencia real; las fichas son genéricas y llevan la etiqueta «Ejemplo ficticio».
- Las notificaciones son genéricas, sin la interfaz de Google.

**Tipografías nuevas** (Google Fonts, SIL OFL): Permanent Marker, Russo One y Lobster.
