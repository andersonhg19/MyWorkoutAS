# Auditoría de pantallas: menos ruido, menos toques (2026-12-16)

Objetivo: que cada pantalla sea **óptima, bonita y práctica**. La idea viene del punto de venta: la caja buena es la que
cobra con la menor cantidad de toques **sin** llenar la pantalla de botones. FitShow lo hace en sus planes: si ya
elegiste un plan de 28 días, "Plan de entreno" no te muestra todos los planes, te muestra "Empezar el día X".

## Cómo se decide qué va en una pantalla

| Método | Qué aporta | Cómo lo usamos |
|---|---|---|
| **Una tarea principal por pantalla** (*jobs to be done*) | Cada pantalla responde a una sola pregunta | Hoy: "¿qué hago hoy?". Planes: "¿cómo voy en mi plan?". Cuerpo: "¿cómo voy de peso?" |
| **Conteo de toques** (KLM, el método de las cajas) | Mide el costo real de una tarea: toques, desplazamientos, esperas | Contamos toques y desplazamientos de las 5 tareas más frecuentes, antes y después |
| **Ley de Hick** | Más opciones a la vista = más tiempo para decidir | Una sola acción principal (en degradado); lo demás, plano o plegado |
| **Revelación progresiva** (Nielsen) | Lo que se usa poco va cerrado, pero visible | Acordeones con **resumen de una línea** ("Nivel 1 · 30 min · Superior, Core") |
| **Lo elegido se recuerda** | No volver a elegir lo mismo cada vez | Fuerza recuerda implementos y zonas; Planes recuerda la pestaña al volver |
| **Pestañas deslizables** en lugar de listas largas | Se ve una categoría a la vez | Planes: Planes · Series · Fuerza · En casa · Sueltos. Cuerpo: Medidas · Fotos · Registro |
| **Carrusel** para lo secundario | Ocupa una fila, no una pantalla | Hoy: "¿Otra cosa hoy?" (libre, sin cinta, fuerza, ver todo) |

Regla práctica que quedó: **si algo se usa menos de una vez por semana, va plegado. Si se usa a diario, se ve sin
desplazarse.**

## Medición antes y después (iPhone, 390 × 844)

"Pantallas" = alto total ÷ alto del teléfono. "Botones" = botones a la vista sin abrir nada.

| Pantalla | Pantallas antes → después | Botones antes → después | Qué cambió |
|---|---|---|---|
| Hoy | 2,3 → 1,4 | 9 → 8 | "Empezar" sube a la primera pantalla. La cinta pasa a una tarjeta con la mascota y sus opciones plegadas (Empezar ya conecta sola). Libre, sin cinta y fuerza van en un carrusel |
| Planes | 3,8 → 1,8 | 41 → 18 | Arriba **tu plan**: semana, sesión, barra de avance y "Empezar sesión N". Abajo pestañas: una categoría a la vez. El plan recomendado va en tarjeta; los demás en filas compactas. Filtro de minutos plegado |
| Detalle de plan | 2,0 → 1,6 | 19 → 19 | Datos en pastillas, semanas en una fila deslizable (la tuya marcada con ●), "Qué esperar" plegado, "Dejar este plan" al final |
| Fuerza en casa | 1,9 → 1,1 | 13 → 4 | Primero la rutina con su animación por ejercicio y "Empezar". Los ajustes van plegados con su resumen |
| Mi cuerpo | 2,7 → 1,4 | 13 → 6 | Arriba peso, cambio, ritmo, avance a la meta y gráfica, con "Anotar peso". Medidas, fotos y registro en pestañas. Meta y unidades plegadas |
| Mis datos y mi meta | 3,0 → 1,0 | 42 → 5 | Al editar, cada parte va cerrada con su resumen. "Guardar" aparece solo si algo cambió. La primera vez, todo abierto |
| Ayuno (en curso) | — | — | "15 min antes / después" y "Lo empecé por error" van plegados en "Corregir" |
| Amigos (sin grupo) | 1,0 → 1,0 | 2 → 2 | "Crear un grupo" plegado: lo común es entrar con un código |
| Perfil | 1,0 → 1,2 | 11 → 11 | Récords en grande arriba. Idioma en una fila (un toque cambia). Nueva entrada: "Ícono en tu pantalla" |

## Tareas frecuentes: toques antes y después

| Tarea | Antes | Después |
|---|---|---|
| Hacer la sesión de hoy (cinta apagada) | 3 toques + 2 desplazamientos (Conectar estaba al final de Hoy, Empezar arriba) | **1 toque** sin desplazar: Empezar conecta y arranca |
| Seguir mi plan desde Planes | 3 toques (Sigues con → detalle → Elegir) | **1 toque**: "Empezar sesión N" |
| Rutina de fuerza | 3 toques + 3 desplazamientos | **2 toques** desde Hoy (carrusel → Empezar rutina) |
| Anotar el peso | 2 toques + 1 desplazamiento | 3 toques sin desplazar (el formulario ya no ocupa la pantalla) |
| Cambiar idioma | 1 toque, pero 2 botones siempre a la vista | 1 toque en una fila |

## Consejos de salud: apagados en casa, listos para compartir

Los avisos médicos y los consejos aportan cuando la app la usa gente que no conocemos. En casa saturan. Quedaron detrás
de un interruptor que se fija al construir la web:

- `.env`: `CONSEJOS=no` (casa) o `CONSEJOS=si` (compartir). Llega a la web como `EXPO_PUBLIC_CONSEJOS`.
- Con `no` se ocultan: el aviso previo del ayuno y sus notas, el aviso de protocolos avanzados, la nota del IMC, la
  cintura/estatura, "bajas muy rápido", la meta sugerida, el consejo para pesarse, "en qué se basa" cada plan y su
  estudio, "plan exigente: falta revisión", "termina cada serie con 2 o 3 de reserva", la base del ACSM, la nota de fuerza
  en Hoy, los avisos de pulso de las sesiones y el bloque "Salud (opcional)" de Mis datos.
- Se quedan siempre: lo que responde a algo que la persona reporta (dolor en el pecho al terminar) y los límites de
  seguridad del motor de planes (velocidad, inclinación, rampas). Esos no son texto: protegen igual con el interruptor
  apagado.
- `PREGUNTAS_DE_SALUD=si` sigue abriendo las preguntas de salud desde el principio.

## Piezas nuevas

- `Acordeon`: título, resumen de una línea y flecha que gira. Con `plano` va dentro de otro panel.
- `FilaConArte` y `Pastillas`: la versión compacta de las tarjetas, para listas largas.
- `Guia` (Copiable, Toque, PasoGuia): las guías paso a paso del reloj y del ícono comparten piezas.
- Ícono nuevo con el degradado de la marca y el perfil escalonado de los entrenos (192, 512 y 180 para iPhone).

## Lo que queda por pulir

- Consola en curso: revisar que todo lo vital (velocidad, inclinación, STOP, tiempo) quepa en una pantalla de iPhone.
- Historial: agrupar por semana y plegar los detalles.
- Resumen al terminar: la sensación y el guardado en una sola tarjeta.
- Mi reloj: se rehace con el nuevo enfoque (ver `reloj-automatico.md`).
