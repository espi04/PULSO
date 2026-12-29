# Verificación de Pulso

## V4.0 · Preparación y acompañamiento — 29 de diciembre de 2026

**62 pruebas unitarias aprobadas y 87 comprobaciones de WebKit aprobadas sobre `dist/`.** La suite de GitHub ejecuta la misma integración en Chromium y WebKit antes de publicar.

- Regresión completa de importación MIDI, almacenamiento, caché offline, baquetas, pedal, pantalla completa, Wake Lock y vistas de teléfono/tablet.
- Editor en teléfono: modo padres oculto/activado/sin código, manos manuales en ejercicios incluidos y propios, piezas simultáneas, conflictos de manos, bombo al pie, deshacer, restauración automática, escucha lenta y persistencia.
- Reconocimiento de patrones por tiempos y piezas, con manos e intensidades independientes. Pruebas de sustitución selectiva, respeto de otras apariciones, fragmentos sin solapamiento, notas omitidas/remapeadas y límites.
- Audio de prueba **WAV silencioso generado durante el test**, sin canciones ni archivos privados incluidos en el repositorio. Importación, rechazo de archivo inválido sin perder el anterior, guardado binario y restauración tras recargar.
- Observación de las llamadas reales a Web Audio: reloj compartido, desplazamiento de inicio, relación de tempo, espera durante cuenta de entrada, parada al pausar, reanudación, cambio a 50 %, límites exactos del bucle de un compás y recuperación del acompañamiento sin servidor.
- Pruebas unitarias de sincronización de audio: desplazamientos positivos/negativos, clips cortos, pausa/reanudación a media velocidad, mil bucles sin deriva y cancelación de fuentes.
- Halo previo visible antes del golpe; modo de luz simple conserva la señal sin animar las piezas.
- El almacenamiento de V1–V3 se conserva. Los datos de audio se guardan como ArrayBuffer, evitando fallos observados de almacenamiento de Blob/File en WebKit.

**Límites:** sin prueba en teléfono físico; compatibilidad de formatos de audio según navegador (MP3/WAV recomendados), hasta 25 MB/10 min. Cambiar velocidad o ratio de audio cambia también su tono. La app no quita voces ni alinea automáticamente versiones musicales distintas. El editor maneja un único tipo de compás y fragmentos de 1, 2, 4 u 8 compases; no es un transcriptor ni un sistema de evaluación clínica.


## V3.0 · Batería electrónica — 22 de diciembre de 2026

**47 pruebas unitarias y 67 comprobaciones de navegador en WebKit aprobadas localmente** (53 de regresión + 14 nuevas, ejecutadas en dos sesiones sobre `dist/`).

- Batería con cuatro parches de malla, tres platos con campana, estructura y dos pedales; bombo amarillo visible en reposo y golpe. Revisión visual de capturas de escritorio y teléfono vertical.
- Animación de impacto manual y MIDI, golpes repetidos, golpes simultáneos, aro expansivo y compresión del pedal.
- Modo de luz simple conserva color de golpe sin movimiento de piezas ni aro expansivo.
- Distribución alternativa y espejo, con persistencia tras recargar.
- Seis pruebas unitarias de Wake Lock: duplicados, pausa, permisos tardíos, pausa/reanudación rápida, visibilidad, ausencia de soporte, rechazo y liberación por el sistema.
- Integración con Wake Lock simulado: adquisición en reproducción, liberación en pausa, fin natural y pagehide, y reproducción funcional ante un rechazo. La regresión usa la API real del navegador cuando está disponible.
- Regresión completa: importación MIDI, mapeo, biblioteca persistente, sin conexión, bucles, baquetas estables, colores neutros, pantalla completa y vistas de iPhone, iPhone SE e iPad emuladas.
- `npm run check` y `npm run build` correctos. GitHub Actions ejecuta la suite completa en Chromium y WebKit antes de desplegar.

Las pruebas automatizadas no sustituyen una prueba de bloqueo real en un teléfono físico. El sistema puede negar o liberar Wake Lock por ahorro de batería; se informa sin bloquear el ejercicio. No se incorpora grabación MIDI ni reconocimiento de canciones.


## V2.1.2 · Importación móvil — 22 de diciembre de 2026

**41 pruebas unitarias y 53 comprobaciones de navegador en WebKit aprobadas.**

- Retirado el filtro `accept` del selector: no excluye archivos MIDI por la extensión o por cómo el proveedor del teléfono declara su tipo MIME.
- Se conserva la validación del contenido MIDI y el límite de 5 MB.
- Prueba del selector real: abrir con el botón de importación, comprobar ausencia de filtro e importar un MIDI con extensión .MIDI y tipo genérico application/octet-stream.
- Prueba adicional de un MIDI válido con extensión .bin y tipo audio/sp-midi.
- Se rechazan PDF, ZIP, HTML y archivos vacíos renombrados como .mid con mensajes específicos, sin modificar la biblioteca.
- La prueba de navegador no sustituye una comprobación en el selector nativo de un teléfono físico ni confirma la validez del archivo concreto del usuario.


## V2.1.1 · Baquetas estables y neutras — 22 de diciembre de 2026

- **41 pruebas unitarias aprobadas**. Se comprueba que las baquetas permanezcan junto al último instrumento incluso a los 300 segundos, sin regresar al centro.
- Golpes repetidos en un mismo elemento: coordenada horizontal fija y recorrido vertical limitado a 8 unidades SVG.
- Cambio directo de elemento solo en los últimos 250 ms; la punta mantiene el contacto exacto en el instante del golpe.
- Memoria limitada a un evento por mano para conservar la posición fuera de la ventana visual y durante pausas. Reinicio explícito al reiniciar o cambiar el ejercicio.
- **45 comprobaciones en WebKit aprobadas**, incluidas pruebas de navegador añadidas: ejercicio con silencio largo, posición estable entre fotogramas, posición conservada al pausar y paleta neutra igual para ambas manos y leyendas.

El informe de navegador actualizado está en `validation/`. Las pruebas de ambas familias de navegador se vuelven a ejecutar en GitHub antes de publicar.


## V2.1 · Baquetas — 22 de diciembre de 2026

- **37 pruebas unitarias aprobadas**: incluye manos simultáneas, alternancia de redobles, mano guía invertida, bombo con pie, capas duplicadas y detección de patrones con más de dos elementos de mano simultáneos.
- La posición de la punta en el instante exacto del golpe se comprueba para ambas manos; también preparación, rebote y representación sin movimiento.
- El plan visual no modifica los eventos que alimentan el audio.
- **41 comprobaciones de navegador aprobadas en WebKit**. La integración comprueba las dos baquetas I/D, el pedal coincidiendo con el bombo, mapeo charles/caja, inversión de mano guía, controles para ocultar guías y persistencia de ajustes.
- Se revalidan modo de práctica, pantallas móviles, importación, bucles, offline y alternativas cuando se rechaza la pantalla completa.
- Las asignaciones son sugerencias visuales: no hay información de manos en el MIDI ni evaluación de la técnica del alumno.

Los resultados locales actualizados están en `validation/`; GitHub Actions ejecuta Chromium y WebKit antes de publicar. No se ha probado en un dispositivo iOS físico.


## V1.1 · Pop Stage — 22 de diciembre de 2026

- **29 pruebas unitarias aprobadas**, incluidas migración de presets y conservación de asignaciones y nombres personalizados.
- **36 comprobaciones de navegador aprobadas en WebKit 26.5** sobre el build de publicación.
- Modo de práctica automático: ajustes ocultos, pausa sin salir, salida que detiene audio y recuperación de controles.
- Señal con relleno del instrumento, aro grueso y varios puntos anticipados en el mismo elemento.
- Vistas táctiles iPhone, iPhone SE e iPad; escenario ajustado al viewport y batería reorganizada en vertical.
- Alternativa sin Fullscreen API y con solicitud rechazada; audio y salida continúan funcionando. Escape sale en el modo alternativo.
- Revalidación de importación, persistencia, bucles, velocidad, mapeos y reproducción con el servidor apagado.
- Sintaxis, referencias DOM, manifest y recursos de caché: correctos.

La integración usa el motor WebKit en Linux y no sustituye una prueba en un dispositivo iOS físico. GitHub Actions ejecuta Chromium y WebKit antes de desplegar cada cambio. Los logs de esta versión están en `validation/`.

---

## Historial: pruebas de V1.0


Fecha: 22 de diciembre de 2026.

## Resultado

- **26 pruebas unitarias: aprobadas.**
- **25 comprobaciones de integración en WebKit: aprobadas.**
- Sintaxis JavaScript, referencias DOM, manifest y existencia de recursos offline: correctos.
- Build estático para publicar en una subcarpeta como GitHub Pages: generado y comprobado en navegador.

## Qué se probó

| Área | Comprobaciones |
|---|---|
| MIDI | Formatos 0/1; canal de percusión y ejercicios en otro canal; running status; velocidad cero; conservación de intensidad y golpes simultáneos; cambios de tempo; compás 6/8; final de compás; asignaciones personalizadas |
| Archivos no admitidos | Truncamiento en cada posición de un archivo válido; VLQ y bytes inválidos; tempo cero; tipo 2; SMPTE; cambios de compás; archivo sin notas; límites de tamaño y duración |
| Tiempo | Pausa/reanudación; velocidad; bucle; región por compases; ventanas contiguas sin duplicados; reproducción única; 100 000 ciclos calculados sin deriva acumulada |
| Motor de audio | Programación simultánea; no duplicar ventanas; silenciar instrumentos; cancelar sonidos al pausar; terminar una sola vez; cancelar un inicio pendiente mientras se desbloquea el audio |
| Navegador real | Audio Web Audio activado por gesto, cuenta atrás, sonidos simultáneos programados a la misma hora, varios puntos en el mismo instrumento, importación y revisión de mapeo, persistencia tras recargar, correcciones de mapeo, errores visibles y eliminación |
| Offline | Service worker instalado bajo subcarpeta; servidor local apagado; recarga completa; ejercicios importados recuperados desde IndexedDB; reproducción sin servidor |
| Interfaz | Vista de ordenador 1440 × 1000, tamaños táctiles 390 × 844, 375 × 667 y 1024 × 768; sin desbordamiento horizontal de página; reproducción y ayuda; sin errores JavaScript no capturados |

Las pruebas de audio en navegador observan las llamadas originales a Web Audio y las dejan ejecutarse; no sustituyen el motor por un reproductor ficticio. Las pruebas unitarias del transporte sí usan un reloj controlado para comprobar casos límite.

## Entorno y límites de la verificación

- Node.js 24.24.0, Python 3.12.16 y Playwright 1.62.0.
- WebKit 26.5 headless sobre Linux. Es el motor de Safari, pero **no equivale a probar un iPhone o iPad físico**.
- El runtime de WebKit funcionó con el backend headless WPE; se omitió la comprobación de dependencias GTK de la variante gráfica mediante `PLAYWRIGHT_SKIP_VALIDATE_HOST_REQUIREMENTS=1`. No se cambió ni simuló el comportamiento de la app.
- La emulación «offline» de Playwright/WebKit bloqueaba la carga antes de llegar al service worker. Por eso la comprobación offline se hizo apagando el servidor real, recargando y reproduciendo desde caché. El test automatizado conserva este procedimiento.
- Chromium no se ejecutó localmente: su descarga no estaba disponible en esta máquina. El workflow de GitHub incluye Chromium y WebKit para verificar ambos allí.
- No se midió acústicamente la latencia de altavoces, Bluetooth o pantallas físicas. Los tiempos se comprobaron en el reloj de audio; queda por ajustar el desfase en el dispositivo final si hace falta.
- Los MIDI utilizados en esta entrega son ejercicios originales y fixtures de prueba. No se descargó ni redistribuyó ningún paquete de Groove Monkee. Su compatibilidad general se cubre mediante MIDI estándar y mapeo editable; un pack concreto debe probarse al importarlo.
- No se ha ejecutado todavía el workflow en un repositorio remoto ni se ha publicado una URL.

## Comprobación breve en tu iPhone/iPad

1. Publica el proyecto en GitHub Pages y abre la URL HTTPS en Safari.
2. Añádelo a la pantalla de inicio y espera «Disponible sin conexión».
3. Prueba Primer pulso y Rock: verifica sonido, luz, pausa y velocidad.
4. Importa un MIDI que utilices, revisa las notas y recarga para comprobar que se conserva.
5. Activa modo avión, abre de nuevo y reproduce.
6. Ajusta la anticipación y el desfase visual según el dispositivo y la persona que practique.

Los logs de las pruebas están en `validation/`. Las capturas usadas para inspección local no se incluyen en el repositorio.
