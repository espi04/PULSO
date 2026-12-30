# Verificación V5.1

- 76 pruebas unitarias superadas: parser, transporte, música sincronizada, manos, patrones, recorrido/XP y cinco casos nuevos de factorizar bloques exactos o parecidos sin modificar la importación.
- Sintaxis, DOM, manifest y assets offline comprobados; build estático correcto.
- WebKit local: suites de regresión (87 comprobaciones), catálogo de canciones/progreso (10) y editor visual (9). La suite visual comprueba pintura I/D/pie, aplicación por bloques, guardar sin cerrar, cursor/bucle sin XP, deshacer, cancelación, tiempos importados, agrupación aproximada explícita y orientación móvil.
- El workflow de GitHub ejecuta las tres suites en Chromium y WebKit antes de publicar.
- No se ha medido exactitud musical de las transcripciones ni probado una batería electrónica física. Los XP reflejan reproducción, no golpes acertados.

Los informes se generan en `test-results/`. Las pruebas de regresión usan una copia temporal del build con el catálogo de tres pequeños MIDI originales; las suites de canciones y editor usan sin cambios el catálogo publicado de cuatro canciones.
