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
