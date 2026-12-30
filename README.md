# Pulso · Batería paso a paso

V5.1 de una aplicación web instalable para practicar **ejercicios MIDI de batería** con guía visual. Para iPhone, iPad, Android y ordenador. Nombre de trabajo: **Pulso**.

Versión publicada: https://espi04.github.io/PULSO/ · Código: https://github.com/espi04/PULSO

## Nuevo en V5.1 · Editor visual

En **Modo padres → Editar manos y patrones**, el estudio muestra una tira de bloques y una biblioteca A, B, C…; las apariciones con el mismo ritmo y piezas comparten letra y color. La cuadrícula tiene una fila por instrumento y casillas por momento. Las herramientas **Golpes, Mano I, Mano D, Auto y Borrar** permiten pintar directamente. El bombo sigue al pie y se avisa de conflictos de manos.

La cuadrícula ofrece corcheas, semicorcheas, tresillos y fusas. Cambiar su resolución no mueve las notas importadas: los golpes fuera de cuadrícula conservan su posición exacta y se distinguen con un borde discontinuo. La vista «Detalle de un momento» conserva el inspector anterior.

- Bloques de 1–8 compases; seleccionar desde la tira, editar uno o aplicar a todas sus repeticiones o solo a las elegidas.
- Coincidencia exacta por defecto, sin depender de las manos. En «Ajustes del bloque» se puede buscar **parecidos**, con margen de ±0,1 pulso. Este modo es explícito: al aplicar, los bloques elegidos adoptan los tiempos y manos del bloque editado. No se normaliza al importar ni al cambiar la cuadrícula.
- Deshacer, restablecer manos automáticas, guardar y seguir editando o guardar y cerrar. Cerrar sin guardar descarta el borrador.
- Escucha lenta del bloque completo, bucle opcional y cursor de reproducción. La preescucha no suma XP de práctica.
- Nombres de instrumentos fijos y desplazamiento horizontal de la cuadrícula. Los ajustes y el inspector detallado están recogidos para dar prioridad a la edición visual.

## Nuevo en V5.0

- La pantalla inicial muestra **We Will Rock You, Billie Jean, Believer y Golden**, cada una con su MP3 instrumental ya vinculado a su MIDI. No hace falta importar nada para empezar. Los tiempos originales se conservan; Golden tiene su primer golpe reconocido hacia 13,88 s. La transcripción es aproximada y la separación puede dejar restos de voces.
- **Recorrido de práctica**, por canción: la barra mide la unión de los intervalos recorridos, sin contar dos veces el mismo fragmento. Los botones dividen la canción en fragmentos de ocho compases y permiten seleccionarlos con un toque; «Canción completa» restablece toda la región.
- **1 XP por cada 10 segundos de reproducción efectiva**, independiente de la velocidad, más niveles de práctica y minutos acumulados. Cuenta de entrada, carga del audio, pausas, preescucha del editor y saltos largos del reloj no suman. Repetir suma XP, pero no completa fragmentos nuevos.
- Los datos se guardan por canción en este navegador. La barra **no mide dominio, aciertos ni ejecución real**: conectar y evaluar una batería mediante MIDI queda para una versión siguiente. No hay calificaciones manuales ni estrellas de dominio en esta entrega.
- Se preservan las importaciones, los nombres, instrumentos y manos personalizados. Solo se retiran de la biblioteca los antiguos presets que coincidan exactamente con los originales; no se borran registros del dispositivo.
- Audio incluido, progreso y canciones funcionan sin conexión tras la primera carga completa. La caché inicial contiene aproximadamente 20 MB de música; el audio se decodifica bajo demanda y solo se conserva un archivo decodificado a la vez.

## Qué incluye

- Modo padres en Ajustes de práctica, sin contraseña. La importación, el editor y la creación permanecen ocultos en la pantalla habitual. Se conserva solo durante la sesión del navegador.
- Editor por momentos de un compás: añadir/quitar piezas simultáneas, asignar izquierda/derecha/automática y conservar el bombo al pie. Aviso de conflictos, escucha a media velocidad, deshacer (20 cambios), restablecer manos automáticas y guardar.
- Patrones de 1–8 compases; identificación por ritmo y piezas, sin depender de las manos. Aplicar a esta aparición, a todas o a repeticiones seleccionadas, sin solapar bloques. También se editan los ejercicios incluidos.
- Crear ejercicios vacíos en 4/4 de 1–64 compases y 30–240 BPM. El usuario añade sus golpes; se conservan los ejercicios personales.
- Audio de fondo local por ejercicio, con importación de archivos y acompañamientos incluidos: hasta 25 MB y 10 minutos, MP3/WAV recomendados según decodificación del navegador. Se guarda como datos binarios en IndexedDB, conservando el esquema anterior y los ejercicios existentes.
- Música y MIDI usan el mismo reloj de audio: cuenta de entrada, inicio/pausa/reanudación, fragmentos, bucles y cambios de velocidad. Ajuste de inicio de −120 a 120 s, relación de tempo de 50–200 % y volumen independiente. La app no reconoce canciones, elimina voces ni ajusta automáticamente versiones distintas. **Cambiar la velocidad también cambia el tono del acompañamiento.**
- Halo de preparación de toda la pieza, separado del impacto: anticipación de 0,15–1,5 s e intensidad de 20–100 %, configurables en modo padres. Luz simple conserva el aviso sin animación espacial. Son ajustes de uso individual, no parámetros clínicamente validados.

- Batería electrónica con parches de malla, aros, platos con relieve, soportes y dos pedales, siguiendo la fotografía de referencia. Distribución «Como la foto» o «Aprendizaje» y opción espejo persistentes.
- Pedal de bombo amarillo desde el reposo, con iluminación de toda la placa al golpear; la guía del pie se coloca a su lado para no taparlo.
- Impacto breve de cada golpe con pulso, compresión del pedal y oscilación pequeña de los platos, sincronizados con el reloj de audio. El modo de luz simple conserva el color sin animación.
- Mantiene la pantalla encendida durante la reproducción mediante Screen Wake Lock cuando el navegador lo permite. Libera el bloqueo al pausar, terminar o salir; un rechazo no interrumpe el ejercicio.

- Dos baquetas grandes sincronizadas con el reloj de audio: I para izquierda y D para derecha, ambas de color neutro marfil/gris. Cada baqueta espera cerca del último instrumento tocado, con un golpe corto y sin regresar al centro.
- Guía visual de pedal para el bombo, sin asignarlo a una baqueta.
- Manos sugeridas con mano guía configurable, alternancia de redobles en un mismo elemento y coordinación de golpes simultáneos.
- Opción de ocultar baquetas y guía del pie; el modo de movimiento reducido usa posiciones estáticas.

- Importación de archivos `.mid` / `.midi` con revisión de cada nota y su instrumento.
- Ocho elementos de batería: bombo, caja, charles, dos toms, tom base, crash y ride.
- Modo de práctica automático: batería a toda pantalla, pausa y salida; solicita Fullscreen nativo si está disponible y usa un modo de ventana completa si no. En vertical reorganiza los instrumentos.
- Estética pop de escenario en violeta, fucsia y turquesa; biblioteca de canciones con acentos de color propios.
- Señal de golpe con relleno completo del instrumento, aro grueso y puntos más grandes.
- Varios puntos simultáneos por instrumento: se acercan antes del golpe y el aro se ilumina al tocar. Los golpes simultáneos iluminan sus respectivos instrumentos juntos.
- Sonido sintetizado de batería, respetando la intensidad de los golpes.
- Velocidad de 25% a 150%, anticipación visual de 0,5 a 3 segundos y ajuste visual de −300 a +300 ms.
- Reproducción, pausa, reinicio, cuenta de entrada de cuatro pulsos, bucle y selección de compases.
- Activar o silenciar instrumentos para practicar por partes.
- Modo de luz simple sin puntos en movimiento; activado por defecto si el dispositivo solicita reducir movimiento.
- Ejercicios importados guardados localmente en IndexedDB, preferencias locales y recursos offline mediante service worker.
- Cuatro canciones incluidas con percusión MIDI editable y acompañamiento instrumental preparado a partir de archivos aportados: We Will Rock You, Billie Jean, Believer y Golden. Los tres antiguos ejercicios de base siguen como fixtures de prueba; las ediciones personales se conservan.
- Tests unitarios e integración con navegador real. Despliegue de GitHub Pages mediante Actions.

**Fuera de esta versión:** analizar canciones, escuchar/puntuar al alumno, grabar o conectar una batería electrónica. Leer las notas del MIDI de un ejercicio sí es necesario para guiarlo; no se realiza separación de audio ni reconocimiento de canciones.

## Probar en el ordenador

Necesitas Node.js 20 o posterior. No hay dependencias de ejecución, CDN, fuentes externas ni compilación obligatoria.

```bash
npm start
```

Abre `http://localhost:4173`. Pulsa Reproducir para autorizar el audio. No abras el HTML directamente con `file://`: los módulos y el modo offline necesitan un servidor HTTP/HTTPS.

## Subir a GitHub y publicar para iPhone/iPad

1. Descomprime el proyecto y entra en la carpeta `pulso` (la que contiene `package.json`).
2. Crea un repositorio vacío en tu cuenta de GitHub, por ejemplo `PULSO`, sin README generado.
3. En esa carpeta, ejecuta:

```bash
git init -b main
git add .
git commit -m "Pulso V1: ejercicios MIDI de batería con guía visual"
git remote add origin https://github.com/TU_USUARIO/PULSO.git
git push -u origin main
```

4. En GitHub → **Settings → Pages → Source**, selecciona **GitHub Actions**. Si la primera ejecución falla porque Pages no estaba habilitado, vuelve a ejecutar el workflow desde Actions.
5. El workflow ejecuta tests, genera `dist/` y lo publica. Revisa la pestaña **Actions** y abre la URL que aparece en el despliegue. Normalmente será `https://TU_USUARIO.github.io/PULSO/`.
6. En el iPhone/iPad, abre esa URL en **Safari → Compartir → Añadir a pantalla de inicio**. Espera a que aparezca «Disponible sin conexión» antes de desconectarte.

No se publica en App Store y no necesita cuota Apple Developer. La URL debe servirse por HTTPS para instalar el service worker. Un servidor local HTTP en la IP de tu ordenador puede permitir ver la app, pero no garantiza el modo instalable/offline en iOS. `localhost` se permite para las pruebas de desarrollo.

El proyecto ya está publicado en `espi04/PULSO`. Los pasos anteriores sirven para crear tu propia copia. Puedes usar GitHub Desktop en lugar de los comandos.

## Importar ejercicios

1. Descarga y, si viene en ZIP, descomprime el ejercicio MIDI. En iPhone, puedes hacerlo desde Archivos.
2. Pulsa **Importar ejercicio MIDI** y selecciona un archivo `.mid` o `.midi`.
El selector muestra todos los archivos para que iOS/Android no deshabiliten MIDI identificados como datos genéricos. Pulso comprueba el contenido al abrirlo, independientemente de su extensión o tipo MIME. Si se selecciona un ZIP, PDF, página web o archivo vacío, muestra cómo corregirlo.

3. Comprueba nombre y asignaciones: por ejemplo, nota 36 → bombo, 38 → caja, 42 → charles. Las asignaciones se pueden corregir o dejar como «Omitir».
4. Guarda el ejercicio y practica. **Instrumentos ↗** permite cambiar las asignaciones o eliminar un ejercicio importado.

Puedes descargar ejercicios desde [Groove Monkee](https://groovemonkee.com/pages/free-midi-loops). Sus archivos **no están incluidos** en este proyecto ni fueron usados en los tests locales. Usa los MIDI de acuerdo con sus condiciones, especialmente antes de redistribuirlos. Los tres pequeños MIDI de prueba se generaron expresamente para Pulso. Las cuatro canciones proceden de audios aportados por el usuario; no son copias de Groove Monkee.

### Compatibilidad MIDI

- Standard MIDI File tipo 0 o 1, con tiempo PPQN. Eventos Note On de velocidad mayor que cero, running status y cambios de tempo.
- Si existe el canal 10, se toman sus notas de percusión; si no existe, se muestran todas las notas y se advierte para revisar el mapeo.
- Un único compás musical por ejercicio (4/4, 3/4, 6/8, etc.). No se admiten cambios de compás dentro del mismo archivo, SMPTE ni tipo 2; se muestra una explicación.
- Hasta 5 MB, 256 pistas, 50 000 golpes, 200 000 eventos y 30 minutos, con lectura acotada y comprobación de archivos incompletos.
- Las notas General MIDI conocidas se preasignan. Otras notas requieren asignación manual; por ejemplo, articulaciones especiales de bibliotecas propietarias.
- Se conserva el silencio inicial y final hasta el siguiente límite de compás. Usa Desde/Hasta compás para reducir el fragmento.
- Los BPM mostrados son los iniciales multiplicados por la velocidad; si hay cambios de tempo se indica «variable».
- Los golpes abiertos/cerrados de charles se representan en el mismo elemento. Los sonidos son una aproximación sintetizada, no un banco de muestras realista.

## Baquetas y manos sugeridas

Las baquetas son una propuesta de ejecución, no una transcripción de las manos de un baterista: un MIDI estándar no las indica. Por defecto el charles/ride usan la mano guía y la caja la contraria. Un redoble rápido en un mismo tambor alterna manos. Dos elementos simultáneos se asignan a manos distintas; el bombo siempre se representa con un pie. Cambia la mano guía a Izquierda en ajustes para invertir la propuesta.

La animación y el sonido usan el mismo reloj. La punta de la baqueta llega al elemento en el instante programado, permanece cerca del último elemento tocado entre golpes. Un descenso y recuperación de solo 8 unidades SVG marca el contacto; cambia directamente de elemento únicamente en los últimos 250 ms antes de necesitarlo. Las etiquetas I/D distinguen las baquetas neutras. La posición se conserva también durante silencios largos y pausas, y se reinicia al reiniciar o cambiar de ejercicio. Las asignaciones se recalculan al silenciar instrumentos. Las capas MIDI que coinciden en el mismo elemento se representan con un solo golpe visual, conservando el audio original. Si coinciden más de dos elementos de mano, los adicionales conservan su iluminación y aparece una indicación para simplificar; no se dibujan manos adicionales.

## Pantalla de práctica

Al pulsar Reproducir se abre el escenario automáticamente. Solo se ven batería, título, compás y controles de pausa, reinicio y salida. Pausar mantiene el escenario abierto; Salir detiene el ejercicio y recupera los ajustes. Escape también permite salir.

La solicitud nativa de pantalla completa se hace desde el gesto de reproducción. Si no está disponible o el navegador la rechaza, el escenario ocupa todo el viewport sin interrumpir el audio. En iPhone, instala desde Safari en la pantalla de inicio para ocultar las barras del navegador. La casilla «Pantalla de práctica al empezar» permite desactivarlo.

Las actualizaciones del service worker recargan la app cuando está en reposo; si se está practicando, esperan hasta salir o detener la práctica. El nombre de los presets de V1 se actualiza sin modificar los MIDI, las asignaciones guardadas ni los nombres personalizados.

## Uso y sincronización

La posición se obtiene del reloj de Web Audio. Los sonidos se programan con una ventana de 120 ms, revisada cada 25 ms. Las animaciones consultan el mismo origen temporal mediante `requestAnimationFrame`. El bucle no acumula intervalos visuales para calcular su tiempo.

Cambiar velocidad, región o instrumentos durante la reproducción pausa el ejercicio para cancelar sonidos ya programados; pulsa Reproducir para continuar. Cambiar de ejercicio lo reinicia. Al salir de la app o interrumpirse el audio, se pausa la práctica.

El ajuste **Adelanto de la luz** corrige el desfase entre señal y audio: valores positivos adelantan la imagen. Si el sonido Bluetooth llega tarde, normalmente hará falta un valor negativo para retrasar la imagen; ajústalo escuchando y mirando. Esto es independiente de **Anticipación**, que determina cuánto antes se ven los puntos aproximándose. Para empezar, usa altavoz o cable.

La anticipación es una preferencia pedagógica, no una calibración clínica. La app no presupone un retraso fijo por síndrome de Down ni mide capacidades. Para el primer uso, prueba un solo instrumento a una velocidad cómoda y adapta la cantidad de información visual.

## Datos y modo offline

Sin cuentas, servidor de datos, analítica, micrófono ni envío de los MIDI. Los recursos y ejercicios se guardan en el navegador de este dispositivo. Borrar los datos de Safari o una eliminación del almacenamiento por el sistema puede borrar la biblioteca: conserva los MIDI originales. No hay sincronización entre dispositivos ni copias de seguridad automáticas.

El modo offline necesita una primera carga correcta desde HTTPS. Los archivos recién importados se guardan antes de mostrarlos como guardados; si falta espacio o falla el almacenamiento, se informa. El servidor de desarrollo no es un servicio de producción.

## Verificación

```bash
npm test
npm run check
npm run build
```

Las pruebas de navegador son adicionales y requieren Python 3.12 y Playwright:

```bash
python -m pip install -r tests/requirements.txt
python -m playwright install --with-deps chromium webkit
python tests/browser_smoke.py --browsers chromium webkit --root dist
```

El test inicia y cierra su propio servidor, sirve la app en una subcarpeta como GitHub Pages y comprueba importación, persistencia, audio real, señales visuales, bucles, offline y tamaños de pantalla. Produce un informe y capturas temporales en `test-results/` (ignoradas por Git). Consulta `TEST_REPORT.md` para los resultados obtenidos al preparar esta entrega.

## Estructura

| Ruta | Función |
|---|---|
| `src/midi.js` | Lector MIDI, asignaciones y conversiones de tiempo |
| `src/timeline.js` | Posición, bucles y ventanas de eventos; funciones puras |
| `src/audio.js` | Síntesis y transporte con reloj de audio |
| `src/kit.js` | Batería SVG, baquetas, pedal, señales y disposición vertical |
| `src/sticking.js` | Asignación sugerida de manos y poses con reloj de audio |
| `src/focus.js` | Modo de práctica y pantalla completa con alternativa |
| `src/presets.js` | Nombres de ejercicios incluidos y migración de V1 |
| `src/storage.js` | Persistencia local |
| `src/app.js` | Interfaz, importación y ajustes |
| `sw.js` | Caché offline de recursos propios |
| `tests/` | Pruebas unitarias e integración |
| `.github/workflows/pages.yml` | Validación y despliegue |

Para publicar actualizaciones, incrementa la versión de caché en `sw.js` junto con la versión de la app. Sin dependencias runtime; licencia MIT para el código y los tres ejercicios originales de prueba. Esa licencia no concede derechos sobre las cuatro canciones; ver `songs/README.md`.
