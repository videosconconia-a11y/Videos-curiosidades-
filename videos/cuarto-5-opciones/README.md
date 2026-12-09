# 5 ideas para organizar mi cuarto (todas con un armario más grande)

Vídeo 9:16 de ~88 s. Reutiliza el modelo 3D, el renderizador y las fotos de `../cuarto-reforma`
(`fotos` y `renders` son enlaces a esa carpeta). Medidas estimadas del cuarto: ≈ 2,25 × 3,70 m.

| Idea | Distribución | Armario (frente) |
|---|---|---|
| Ahora | armario de 2 puertas + cajones | ≈ 0,90 m |
| 1 · Armario en L | L a techo en la esquina de la puerta, cama con cajones junto a la ventana | ≈ 2,10 m |
| 2 · Pared de armario | armario en toda la pared derecha, cama atravesada bajo la ventana, mesa en la pared izquierda | ≈ 2,70 m |
| 3 · Pasillo vestidor | armario de 3,15 m, cama en la pared izquierda, mesa al fondo (pasillo ≈ 70 cm → puertas correderas) | ≈ 3,15 m |
| 4 · Cama alta | cama alta con escritorio debajo + armario en L + banco con cajones bajo la ventana | ≈ 2,10 m |
| 5 · Cama abatible | pared de armario con cama abatible vertical; suelo libre de día | ≈ 2,10 m + cama |

Regenerar: `python3 voz.py <voz.onnx> && python3 planos5.py && python3 video5.py && python3 audio.py`
y unir con ffmpeg (ver `../cuarto-reforma/build.sh`). Renders nuevos: `../cuarto-reforma/render_5.py`.
