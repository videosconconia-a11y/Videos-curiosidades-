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
