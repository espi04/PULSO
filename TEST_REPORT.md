# Verificación V5.0

- 71 pruebas unitarias superadas, incluidas nueve pruebas nuevas del recorrido, XP, pausas, cuenta de entrada, bucles, velocidad y límites del final.
- Comprobaciones de sintaxis, referencias DOM, manifest y assets offline superadas; build estático correcto.
- WebKit local: 87 comprobaciones de regresión con los MIDI originales como fixtures, más 10 comprobaciones del catálogo real de V5: cuatro acompañamientos correctos, progreso persistente, pausa sin XP, modo offline de las cuatro canciones, vista móvil y migración que conserva ediciones personales.
- El workflow de GitHub ejecuta ambas suites en Chromium y WebKit antes de publicar. Los resultados remotos se consultan en Actions.
- No se ha medido exactitud musical de las transcripciones ni probado una batería electrónica física. Los XP reflejan reproducción, no golpes acertados.

Los informes se generan en `test-results/`. Las pruebas de regresión usan una copia temporal del build con el catálogo de tres pequeños MIDI originales; la suite `browser_songs.py` usa sin cambios el catálogo publicado de cuatro canciones.
