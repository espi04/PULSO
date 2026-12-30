# V5.1.1 · Navegación durante la escucha

- Cambiar de compás, bloque, longitud o modo de bucle detiene la preescucha para conservar la correspondencia entre cuadrícula y audio.

# V5.1 · Estudio visual de patrones

- Cuadrícula táctil por instrumentos con herramientas para pintar golpes, izquierda, derecha, automática y borrar.
- Biblioteca de bloques por letras y colores, tira de apariciones y aplicación a todas o a repeticiones elegidas.
- Conservación de tiempos importados fuera de cuadrícula y búsqueda opcional de bloques parecidos, con aviso de normalización al aplicar.
- Bloques de 1–8 compases, escucha lenta en bucle con cursor, deshacer y guardar sin salir del editor.
- Conserva las cuatro canciones y el recorrido de práctica de V5; conectar la batería por MIDI sigue previsto para una versión futura.

# V5.0 · Canciones y recorrido de práctica

- Cuatro canciones sustituyen los ejercicios de base, con sus acompañamientos ya vinculados.
- Recorrido por intervalos únicos y fragmentos de ocho compases; XP y minutos por reproducción efectiva.
- Progreso local por canción, sin evaluar golpes ni atribuir dominio. La conexión MIDI se reserva para más adelante.
- Migración conservadora de presets anteriores y audio incluido disponible sin conexión.
- Conserva modo padres, editor de manos/patrones, creación, señales visuales, pantalla completa y pantalla encendida.

# Cambios

## 4.0.0 — 2026-12-29

- Modo padres dentro de Ajustes, sin código: herramientas de preparación ocultas al desactivarlo.
- Editor de golpes y manos por compás, con piezas simultáneas, avisos de conflictos, deshacer, manos automáticas y escucha lenta; también en ejercicios incluidos.
- Creación de patrones y corrección de repeticiones por ritmo/piezas: esta aparición, todas o selección, sobre fragmentos de 1–8 compases sin solapamiento.
- Audio instrumental aportado por el usuario, guardado localmente con el ejercicio. Inicio, ratio de tempo y volumen ajustables. No se incluyen canciones nuevas.
- Acompañamiento programado con el reloj MIDI: pausa, reanudación, cuenta de entrada, bucles, fragmentos y velocidad. La variación de velocidad cambia también el tono.
- Halo previo más visible, con anticipación e intensidad ajustables, manteniendo el impacto diferenciado y el modo de luz simple.
- Conservación del almacenamiento y ejercicios de versiones anteriores; caché offline actualizada.


## 3.0.0 — 2026-12-22

- Batería electrónica siguiendo la foto: cuatro pads con textura de malla y profundidad, tres platos, estructura y dos pedales.
- Distribuciones «Como la foto» y «Aprendizaje», adaptables a vertical y horizontal, con opción espejo y preferencias guardadas.
- Bombo en pedal amarillo visible desde el reposo, iluminación completa y guía de pie lateral.
- Impacto guiado por reloj de audio: aro expansivo, movimiento corto de pad, oscilación leve de plato y presión de pedal. Compatible con golpes simultáneos y repetidos; desactivado en modo de luz simple.
- Screen Wake Lock opcional durante reproducción, con liberación en pausa, fin y salida, manejo de permisos tardíos, cambios de visibilidad y rechazos del sistema.
- Recursos sin conexión y versión de caché actualizados conservando ejercicios importados y preferencias.


## 2.1.2 — 2026-12-22

- Selector de importación sin filtro de tipos: permite elegir MIDI que el teléfono identifica como datos genéricos u otro tipo de audio.
- Validación del contenido MIDI conservada; mensajes específicos para ZIP, PDF, páginas web y archivos vacíos.
- Pruebas del selector real y de archivos MIDI con MIME genérico o extensión no reconocida, además de entradas incorrectas renombradas como .mid.


## 2.1.1 — 2026-12-22

- Baquetas y leyendas I/D en tonos neutros iguales, distintos de los colores de los instrumentos.
- Eliminado el retorno al centro: cada mano conserva el último instrumento tocado durante silencios y pausas.
- Golpe vertical reducido a 8 unidades SVG y cambio directo de elemento solo cuando el siguiente golpe lo requiere.
- Memoria visual limitada a un golpe por mano, independiente de la ventana de eventos y adaptable al giro del teléfono.
- Pruebas de permanencia, pausas, color neutro, cambios de elemento y reinicio.


## 2.1.0 — 2026-12-22

- Dos baquetas animadas con I/D, colores distintos y preparación/contacto/rebote al ritmo del ejercicio.
- Pedal ilustrado para los golpes de bombo.
- Asignación sugerida de manos para charles/caja, redobles y dos elementos simultáneos; mano guía configurable.
- Capas de un mismo elemento se combinan visualmente; se avisa si un patrón pide más de dos manos simultáneas.
- Controles para ocultar las guías; modo de movimiento reducido con posiciones estáticas.
- Nuevas pruebas de asignación, poses exactas, pedal, persistencia y controles visuales.


## 1.1.0 — 2026-12-22

- Pantalla de práctica automática con batería ampliada, pausa, reinicio y salida.
- Pantalla completa nativa al reproducir cuando el navegador la admite; alternativa de viewport para Safari y solicitudes rechazadas.
- Distribución vertical de la batería en teléfonos y ajuste horizontal para pantallas bajas.
- Señales más visibles: relleno del instrumento, aro grueso y puntos más grandes con borde blanco.
- Tema pop de escenario violeta, fucsia y turquesa; ejercicios de Rumi, Mira y Zoey.
- Migración de los nombres originales sin alterar ejercicios importados ni asignaciones personalizadas.
- Caché offline actualizada; nuevas versiones se aplican cuando la práctica está en reposo.


## 1.0.0 — 2026-12-22

Primera versión de Pulso para ejercicios MIDI: batería SVG, señales anticipadas, reproducción sintetizada con reloj de audio, velocidad y repetición, práctica por instrumentos, importación con asignaciones editables, almacenamiento local y modo web instalable offline. Incluye ejercicios originales, tests y despliegue para GitHub Pages.

La importación/análisis de canciones y el acompañamiento de grabaciones quedan fuera de esta versión.
