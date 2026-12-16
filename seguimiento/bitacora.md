# Bitácora — MyWorkoutAS

## 2026-12-15 (2) — Cuerpo, rutinas en casa, metas, reloj al revés y Chadacami

- **Mi cuerpo**: peso y 7 medidas por día, gráfica, IMC, cintura/estatura, meta de peso, figura con medidas y fotos de antes y después (privadas, achicadas en el teléfono). kg/lb y cm/in. El último peso actualiza el perfil.
- **Rutinas sin cinta**: 9 rutinas (tabata sin saltos, fuerza nivel 1–3, abdomen, cardio en casa, movilidad) con voz, pitidos y mascota. Cuentan para la racha.
- **Entreno libre con meta**: tiempo, distancia, calorías o pasos estimados por la zancada.
- **Reloj al revés**: empezar en el reloj → el Atajo avisa → la web con la cinta conectada la arranca; al terminar en el reloj, la para y guarda.
- **Racha compartida**: cada quien ve la racha de los demás y la racha del equipo.
- **Chadacami**: la mascota rediseñada como cocker con cuerpo de atleta.
- **Cinta**: identificadores largos de servicio, segundo intento con todos los equipos y el error real en pantalla.

## 2026-12-15 — Estilo nuevo y Coco

- **Estilo "Fuego"**: fondo oscuro, degradado naranja→fucsia, botones con brillo, paneles que aparecen con movimiento.
- **Coco**, la mascota: cocker spaniel con ropa de gimnasio, dibujado en SVG con animación (saluda, corre, celebra, pesas, descansa).
- **"¿No aparece? Ver todos los equipos"**: Anderson no veía su cinta en la lista de Bluefy. Este botón muestra cualquier equipo cercano.

## 2026-12-15 — De 8 a 20 planes

- **12 planes nuevos** y 24 entrenos sueltos a la medida de cada persona. Cada ficha dice en qué se basa y qué parte es progresión propia.
- **Planes que nadie podía seguir**: «Mejorar tus 5 km» e «Intervalos 4×4» pedían ritmos que la app no preguntaba. Ahora los pregunta en «Mis datos».
- **El plan nunca subía el ritmo**: faltaba la respuesta «Muy fácil».
- Al terminar un plan se propone el siguiente, no el mismo. En Planes se ve qué falta para cada uno.

Pendiente: revisión profesional de los planes marcados como exigentes; probar con la cinta real.

## 2026-12-15 — Servidor, planes, racha y pantallas (Olas 1 a 5)

- **Arranque a 0,8 con 3,0 pedidos** (lo vio Anderson con StrideFree): si la banda recién arrancada se queda en su mínimo, se repite la orden. Probado en simulador.
- **Backend** con la base de La Biblioteca: discovery, gateway, auth (con administración e idiomas) y entreno.
- **Web**: cuentas, "¿Quién entrena?", perfil con preguntas de salud, 8 planes, racha, grupo, historial, reloj, recordatorio, administración, importadores, inglés y apertura sin red.
- Las kcal de un trote a 6–8 km/h salían como caminata: ahora decide lo que pide el plan.
- Recorrido real en navegador contra el servidor: entrar, llenar datos, seguir un plan, entrenar con el simulador, subir un pendiente, grupo, reloj, inglés y sin red.

Una revisión independiente encontró 12 fallos, ya corregidos y con prueba. Los principales:

- Se podía salir de la consola con la banda por arrancar, y quedarse sin STOP. Ahora salir la para, y Hoy muestra STOP si la banda anda.
- Un entreno rechazado una vez no se reintentaba. Ahora solo es definitivo un dato inválido.
- Una respuesta lenta podía mostrar el perfil de una persona en la cuenta de otra.
- Si la página se cerraba, se perdía el entreno. Ahora hay un borrador cada 20 s que pasa solo al historial.
- El recordatorio contaba el mismo aviso ignorado varias veces y se apagaba solo.

| Decisión | Elección | Motivo |
|---|---|---|
| Racha, puntos, tabla y reto | Se calculan, no se guardan | Una corrección se refleja sola |
| Id del entreno | Lo pone el dispositivo | Reintentar no duplica |
| Cinta de prueba | No sube, no cuenta, no avisa al reloj | No falsear la racha |
| Reloj | Un Atajo compartido y comprobación automática | Debe servir a cualquier persona |
| Navegación | Dirección en `#`, sin librería | Menos peso; el botón atrás funciona |

**No probado todavía:** la cinta real con esta web, Bluefy, el Atajo con un reloj, la entrega de avisos en un teléfono.
**Pendiente:** publicar el Atajo, traducir los textos de los planes, revisión profesional de los planes P5 a P7.

## 2026-12-15 — Plan aprobado y primera versión que maneja la cinta

Hecho:
- Driver de la cinta con FTMS y FitShow, simulador que habla los dos protocolos byte a byte, motor de planes y calorías ACSM.
- Primera web usable: conectar, consola en vivo, resumen e historial local. Diseño "Altimetría".
- 63 pruebas en verde. Probada en Chrome con el simulador a 1333×690, 393×700 y 360×640.
- Investigación: arquitectura común, reloj automático, planes con fuentes, motivación y diseño.

**No probado todavía:** la cinta real con esta web, Bluefy en el iPhone, el Atajo con el reloj.

| Decisión | Elección | Motivo |
|---|---|---|
| Protocolo | FTMS primero, FitShow de respaldo | La cinta de la casa se anuncia como FTMS |
| Página oculta 10 s con la banda andando | Pausar; al cerrarla, parar | Nadie está mirando la pantalla |
| Velocidad tras reconectar | Nunca se reenvía | Seguridad |
| Alguien cambia la velocidad en la máquina | Manda la máquina | Seguridad |
| Puertos tailnet | 7060 web, 7061 API | 7050 y 7051 son de La Biblioteca |

Pendiente: cobertura por encima de 90/80, backend (Ola 1), pasar los 8 planes a JSON, subconjunto de fuentes (hoy 306 KB).

## 2026-12-14 — Investigación y plan maestro (propuesta)

Contexto: FitShow bloqueó los entrenos tras su premium (desde dic-2024). Se investigó cómo reemplazarla gratis.
Documentos: `documentación/investigacion-inicial.md`, `documentación/plan-maestro.md`.

| Decisión | Elección | Motivo |
|---|---|---|
| Referencias del proyecto | Oh Churus y Biblioteca (no `entreno`) | Indicado por Anderson |
| Costo | 100 % gratis (sin Apple Developer, sin suscripciones) | Uso personal, no justifica pagar |
| Distribución | Web en Docker por Tailscale, sin APK | Iterar en el servidor sin actualizar dispositivos |
| Bluetooth | Web Bluetooth (Chrome Android, Bluefy iPhone) | Única vía gratis sin instalar apps propias |
| Protocolo | FitShow propio (FFF0) para controlar | Las FitShow ignoran el control por FTMS |
| Apple Watch | App Entreno nativa + Atajos (NFC, fin de entreno, x-callback) | Pulso y anillos reales, sin duplicados, gratis |
| Banda de Samy | Xiaomi Band 10 / 10 Pro (difusión de pulso) | Band 9 y anteriores no transmiten |
| Planes | JSON propio + importadores (QZ XML, ZWO, intervals.icu, FIT) | Velocidad e inclinación absolutas |

Pendiente: aprobación del plan; pruebas físicas P1–P9 (Ola 0); decisiones D1, D3–D8.
