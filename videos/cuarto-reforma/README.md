# Cómo podría quedar mi cuarto (reforma con armario en L)

Vídeo 9:16 (~57 s) que compara el cuarto actual (fotos reales) con tres propuestas
modeladas en 3D. Los renders salen de un pequeño trazador de rayos propio (`rt.py`), con
las medidas estimadas a partir de las fotos.

## Medidas estimadas (¡mídelas antes de comprar nada!)
Calculadas por proporción con la cama individual (≈ 90 × 190 cm) y las baldosas del suelo:

| | aprox. |
|---|---|
| Ancho (pared del espejo → pared de la cama) | 2,25 m |
| Largo (pared de la puerta → ventana) | 3,70 m |
| Alto | 2,55 m |
| Superficie | ≈ 8,3 m² |
| Puerta | ≈ 80 cm, a ≈ 30 cm de la pared del espejo |
| Armario actual | ≈ 90 cm de ancho × 60 cm de fondo |

## Opciones
1. **Armario en L a techo (recomendada).** Tramo de ≈ 1,60 m en la pared de la cama
   + tramo de ≈ 0,45 m en la pared de la puerta, hasta el marco. Unos 2 m de frente
   frente a los 0,90 m del actual (más del doble), con altillos hasta el techo y la puerta del
   rincón con espejo (se quita el espejo de la pared). La cama pasa a ir pegada a la ventana
   con cajones debajo; el escritorio queda de 1,20 m bajo la ventana con baldas encima.
   *Ojo:* deja ≈ 10 cm entre el armario y el marco de la puerta, y hay un enchufe y el
   interruptor en esa pared: hay que comprobarlo en obra o usar puertas correderas.
2. **Armario a techo + puente sobre la cama.** Armario de ≈ 1 m junto a la puerta, altillos
   de 35 cm de fondo sobre la cama con tira LED y una columna de estantes junto a la ventana.
   Es la que más guarda, pero el puente encima de la cama recarga un cuarto estrecho.
3. **Cama abatible vertical.** Toda la pared derecha se convierte en armario + cama plegable
   (fondo 60 cm). De día deja ≈ 1,65 × 3,10 m de suelo libre. Es la más cara y obliga a
   plegar la cama todos los días.

## Archivos
- `final_9x16.mp4`: vídeo final. `subtitulos_cuarto.srt`: subtítulos.
- `fotos/`: fotos originales (orientación corregida). `planos/`: planos cenitales.
- `renders/`: imágenes 3D (actual + 3 opciones × 3 cámaras) y el recorrido `dolly/`.
- `escenas.py`: modelo 3D de cada opción (cajas en metros, fácil de ajustar a tus medidas reales).
- `./build.sh`: regenera todo (voz con Piper `es_ES-davefx-medium`).

Las imágenes son una simulación orientativa, no un proyecto de carpintería.
