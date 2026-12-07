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
