# MyWorkoutAS — Plan maestro

> Caminadora conectada para la casa (Anderson + Samy): reemplaza a FitShow sin pagar nada, con planes, métricas,
> anillos, rachas y competencia de pareja. Cuarta herramienta de la familia Oh Churus / La Biblioteca.
> Redactado: 2026-12-14. **APROBADO por Anderson el 2026-12-15** (ver §19 y §20, que corrige lo que cambió).
> Investigación de respaldo: `documentación/investigacion-inicial.md` (protocolo, repos, foros, rutas gratuitas, fuentes).

---

## 0. Visión en una frase

Te subes a la caminadora, acercas el iPhone al sticker NFC (o tocas tu cara en la tablet), y la app arranca tu plan:
sube y baja velocidad e inclinación por ti, tu reloj o tu banda miden el pulso, y al bajarte todo queda en el servidor
de casa — distancia real, pulso real, anillos, racha y el marcador de la semana contra Samy — sin apps instaladas,
sin suscripciones y sin que nadie tenga que actualizar nada en los dispositivos.

---

## 1. Lo que aprendimos de FitShow y de las apps especializadas

Fuentes: ~600 reseñas de FitShow (App Store, 10 países), reseñas de QZ, Kinomap, Runna, Peloton, Zwift, iFit,
StrideFree, Treadmill Assistant; foros de QZ/Zwift/Apple; guías de diseño de Apple (Workouts HIG). Detalle en la investigación.

### 1.1 Lo que FitShow tiene y vamos a igualar
| Área | FitShow | Nosotros |
|---|---|---|
| Control | Velocidad, inclinación, inicio/pausa/fin por BLE | Igual, protocolo FitShow propio (§5) |
| Programas | P1–P12 de consola + planes (hoy de pago) | Planes propios + importadores + programas del manual (§9) |
| Métricas | Tiempo, distancia, kcal, pasos, pulso | Igual + desnivel, ritmo, zonas; kcal ACSM con peso propio |
| Estadísticas | Historial, metas | Historial por persona, anillos, rachas, competencia (§10) |
| Apple Watch / Salud | App de reloj como pulsómetro + escribe pasos/distancia | Reloj con la app Entreno nativa + Atajos (§7) |

### 1.2 Lo que las reseñas odian y resolvemos de entrada
1. **Paywall** (desde dic-2024, USD 9,99/mes): nada de pago, nunca.
2. **Control de velocidad escondido** → velocidad, inclinación y **STOP siempre visibles y grandes**.
3. **App y cinta desincronizadas** (si cambias con el control remoto la app no se entera) → la app **lee el estado real** de la cinta cada 0,5–1 s y nunca supone.
4. **Pulso del reloj que se cae** ("9 de cada 10 veces no conecta") → el reloj mide con su propia app Entreno; nosotros solo leemos.
5. **Duplicados en Salud** (52 min → 104 min) → nunca escribimos un entreno en Salud si el reloj ya lo registró.
6. **Exige internet / se corta a los 22 min** → la sesión sigue aunque se caiga el servidor; se sube al volver.
7. De otras apps: pausar o sacar la llave **no termina el entreno** (Runna); **no reenviar velocidades solas tras reconectar** (Zwift arrancó cintas solas); el usuario manda: si cambia a mano, el plan lo respeta (iFit); ajustes avanzados escondidos (QZ); competencia justa (el truco de bajar la meta en Apple).

---

## 2. Requisitos de Anderson (trazabilidad)

| # | Requisito | Dónde se resuelve |
|---|---|---|
| R1 | Controlar la caminadora: velocidad, inclinación, inicio, pausa, fin | §5, Ola 2–3 |
| R2 | Ejecutar planes de entrenamiento | §9, Ola 3 y 7 |
| R3 | Métricas: tiempo, distancia, kcal, pulso, etc. | §10.1 |
| R4 | Estadísticas, metas, anillos, cumplimiento | §10, Ola 6 |
| R5 | Que el Apple Watch también registre | §7, Ola 5 |
| R6 | La misma cuenta en celular y tablet | §4, §6 |
| R7 | Más de un usuario (Samy) | §6, §13 |
| R8 | Rachas y competencia entre miembros | §10.3–10.4 |
| R9 | 100 % gratis, uso personal | §3 (sin Apple Developer, sin APK, sin suscripciones) |
| R10 | Nada instalado: web, iterar en el servidor sin actualizar dispositivos | §3 D2 |
| R11 | Xiaomi Band de Samy | §8 |
| R12 | Entrenar desde la tablet siendo yo, y que mi reloj registre | §6.2, §7.3 |
| R13 | Automatizar al máximo (NFC, Atajos) | §7 |
| R14 | Descargar/importar planes de apps especializadas | §9 |
| R15 | Etapa 2: tabatas, HIIT, planes de más cosas | Ola 10 |
| R16 | No reinventar la rueda: reutilizar repos públicos | §12 |
| R17 | Mismo stack y reglas de Oh Churus / Biblioteca | §3, §17 |

---

## 3. Decisiones de arquitectura (recomendadas)

| Decisión | Recomendación | Por qué | Descartado |
|---|---|---|---|
| Repo | Monorepo nuevo `MyWorkoutAS` en `Z:\Personales\MyWorkoutAS` | Ciclo de vida propio | Módulo dentro de Oh Churus / Mi Entreno |
| Backend | Spring Boot 3.5 / Java 17, microservicios como Biblioteca (discovery, gateway, auth, **entreno-service**), ResultDTO, POST, Flyway, JaCoCo | Base probada | — |
| Tiempo real | **WebSocket (STOMP) por el gateway** para la sesión en vivo | Espectadores, STOP remoto, telemetría | Polling |
| BD | PostgreSQL 14, contenedor propio | Igual que la casa | — |
| Frontend | **Expo SDK 55 export web** servido por Docker, igual que Biblioteca | R10: se itera en el servidor | APK / app nativa |
| Bluetooth | **Web Bluetooth** del navegador: Chrome (tablet, Android de Samy), **Bluefy** (iPhone) | Gratis, sin instalar apps propias | App nativa con ble-plx (necesita APK o USD 99) |
| Protocolo | **FitShow propio** (FFF0/FFF2/FFF1) para controlar; FTMS solo lectura si existe | Las FitShow ignoran el control por FTMS | Solo FTMS |
| Apple Watch | **App Entreno nativa** + **Atajos** (NFC, "entreno termina", x-callback-url) | Gratis; pulso y anillos reales; sin duplicados | App de reloj propia (USD 99 o Mac) |
| Xiaomi Band | Difusión de pulso BLE (0x180D) leída por Web Bluetooth | Gratis; la Band 10/10 Pro lo soporta oficialmente | Gadgetbridge (APK) |
| Calorías | Ecuaciones ACSM en el backend con peso de cada perfil | Más honestas que las de la consola | Kcal de la cinta |
| Planes | JSON propio versionado `treadmill-workout/1` + importadores | Velocidad e inclinación absolutas | ZWO como interno (sin inclinación) |
| HTTPS | `tailscale serve` → `*.ts.net` (obligatorio para Web Bluetooth) | Gratis en plan Personal | Certificados propios |
| Identidad | Copia propia del módulo auth de Biblioteca (ver D1) | Regla de la casa | Compartir con Oh Churus |
| Puente cinta (opcional) | Si el iPhone/Bluefy falla: **PC de casa** (bleak nativo en Windows, fuera de Docker) o **ESP32** (~CLP 8.000, TreadmillBridge MIT) | Plan B sin pagar suscripciones | — |

---

## 4. Arquitectura

```
 Tablet Samsung (consola)     Android de Samy          iPhone de Anderson        PC
  Chrome + Web Bluetooth      Chrome + Web Bluetooth   Bluefy (BLE) / Safari     navegador
  [CONTROLADOR habitual]      [controlador o espect.]  [controlador o espect.]   [espectador]
        |  BLE: cinta FitShow + banda/HR                     |  Atajos (Salud ↔ servidor)
        \------------------ Tailscale HTTPS (*.ts.net) --------------------------/
                                         |
                              gateway-service (:7061 tailnet)  ←→ WebSocket /ws/sesion
                             /            |             \
                       auth-service   entreno-service    (frontend web :7060 tailnet)
                                       - perfiles, metas, planes, importadores
                                       - sesiones en vivo (controlador/espectadores, lease)
                                       - muestras (cinta, pulso), emparejamiento con reloj
                                       - anillos, rachas, competencia, kcal ACSM
                                       - watchdog de seguridad
                                             |
                                        PostgreSQL (mwas_db)

 Plan B opcional:  [puente-ble Windows nativo (Python bleak)]  o  [ESP32 TreadmillBridge]  →  entreno-service
```

### 4.1 Puertos propuestos (verificar contra `servidor-personal/manifiesto/apps.csv` antes de la Ola 1)
| Servicio | Interno | Expuesto |
|---|---|---|
| discovery-service | 8960 | 127.0.0.1 |
| gateway-service | 8961 | tailnet `:7061` |
| auth-service | 8962 | 127.0.0.1 |
| entreno-service | 8965 | 127.0.0.1 |
| postgres | 5444 | 127.0.0.1 |
| frontend web | 3150 | tailnet `:7060` |

### 4.2 Estructura del repo
```
MyWorkoutAS/
├─ backend/  (pom padre; discovery-service/ gateway-service/ auth-service/ entreno-service/)
├─ frontend/ (Expo SDK 55, TypeScript)
│  ├─ src/cinta/          driver FitShow, driver FTMS, cola de comandos, filtros, simulador
│  ├─ src/sensores/       pulso BLE 0x180D (banda, HeartCast)
│  ├─ src/sesion/         motor de planes, watchdogs, WebSocket
│  ├─ src/screens/{consola,inicio,planes,historial,anillos,competencia,perfil,ajustes,auth}
│  └─ src/components/{atoms,molecules,organisms,anillos}
├─ atajos/                definición documentada de cada Atajo (+ enlace iCloud)
├─ puente-ble/            (plan B, solo si hace falta) Python bleak nativo en Windows
├─ contenido/planes/      planes JSON con su licencia y atribución
├─ documentación/  seguimiento/bitacora.md  docker-compose.yml  .github/workflows/
```

---

## 5. La caminadora: conexión, control y seguridad

### 5.1 Protocolo (Centurfit 3.25 HP / módulo FitShow, por confirmar en P1)
- Servicio `FFF0`, escribir `FFF2`, notificar `FFF1` (variantes `FFE0`/`AE00`). Trama `02 | payload | XOR | 03`.
- `0x50` info (límites; algunos firmwares no responden → valores por defecto), `0x51` estado (cada 0,5–1 s),
  `0x53` control (`01` iniciar, `02` velocidad+inclinación, `03` parar, `06` pausa).
- **Una sola conexión BLE**: el dispositivo que la tiene es el **controlador**.

### 5.2 Rarezas que el driver maneja desde el día 1
| Rareza (documentada por otros) | Manejo |
|---|---|
| Ignora velocidad por FTMS | Control siempre por FitShow |
| No acepta cambios en la cuenta regresiva 3-2-1 | Encolar hasta estado "corriendo" |
| Tramas fantasma con velocidad doble | Filtro: mínimo en ventana de 1,5 s |
| Inclinación en pasos de 1 o 0,5; "0 % se reporta como 1 %" | Redondeo configurable por cinta |
| Comandos simultáneos fallan | Cola: uno a la vez, esperar respuesta, reintentar hasta 6 |
| No responde a `0x50` | Límites por defecto del perfil de la cinta |
| Cambios desde la consola o el control remoto | La app adopta el estado leído (el usuario manda) |

### 5.3 Seguridad (no negociable)
1. **STOP** visible siempre, en todas las pantallas y en todos los dispositivos (espectadores incluidos).
2. **Límites por perfil**: velocidad e inclinación máximas; saltos > 2 km/h piden confirmación; subidas en rampa.
3. **Nunca reenviar** un objetivo tras reconectar sin confirmación.
4. Pausa o llave de seguridad = **pausa con "Reanudar"**, nunca fin.
5. **Watchdogs**: pestaña oculta en sesión activa → bajar a velocidad mínima o parar (configurable); controlador sin
   latido > 5 s → alerta a espectadores; desconexión BLE → aviso a pantalla completa "usa el STOP físico".
6. **Bloqueo con PIN** para iniciar la cinta (como Peloton Tread Lock).
7. **Prueba física P2** antes de cualquier uso real (§16 Ola 0): qué hace la cinta si se pierde el BLE.
8. La llave magnética de seguridad va siempre puesta. La app nunca es el único freno.

### 5.4 Controlador y espectadores (WebSocket)
- Un solo controlador (lease de 5 s renovado por latido). Los demás ven la sesión en vivo y mandan comandos al servidor,
  que los reenvía al controlador. STOP tiene prioridad sobre todo. Cada comando lleva `seq`; gana el último.
- Si el controlador cae, otro dispositivo puede tomar el control (requiere un toque: Web Bluetooth pide gesto).

---

## 6. Personas, dispositivos y escenarios

### 6.1 Matriz
| Escenario | Quién controla la cinta | Pulso | Salud / anillos |
|---|---|---|---|
| A. Anderson desde su iPhone | iPhone (Bluefy) | Apple Watch (Entreno) | Reloj nativo; pulso → servidor por Atajo |
| B. **Anderson desde la tablet** (R12) | Tablet | Apple Watch (Entreno, por NFC o a mano) + opcional HeartCast en vivo | Igual que A; el servidor empareja por horario (§7.3) |
| C. Samy desde la tablet | Tablet | Xiaomi Band 10 (difusión) leída por la tablet | Su banda registra en Mi Fitness por su lado |
| D. Samy desde su Android | Su Android (Chrome) | Band 10 leída por su Android | Igual que C |
| E. Sin reloj / sin banda | Cualquiera | Sin pulso (o sensores de agarre si la cinta los manda) | Solo nuestra app; kcal ACSM sin pulso |
| F. Uno entrena y el otro mira | El que entrena | — | El otro ve en vivo desde su teléfono |

### 6.2 La tablet como consola compartida
- Queda iniciada como **dispositivo de la casa**; al abrir muestra **"¿Quién entrena?"** con las caras de Anderson y Samy (PIN opcional, D3).
- La sesión se guarda a nombre de quien se eligió, nunca del dispositivo.
- Modo consola: horizontal, pantalla siempre encendida (Wake Lock), app fijada (Fijar app de Samsung), PWA a pantalla completa.

---

## 7. Apple Watch y Atajos (Anderson)

### 7.1 Flujo automatizado (≈ 2 toques)
| # | Paso | Nivel |
|---|---|---|
| 1 | iPhone al **sticker NFC** de la cinta → Atajo **MWAS Empezar** (ejecutar de inmediato) | 1 toque |
| 2 | El Atajo hace `POST /v1/sesiones/intencion` (quién, hora) | Automático |
| 3 | El Atajo lanza **"Iniciar entrenamiento: Caminata en interior"** en el reloj | Automático (confirmar en P5); plan B: complicación del reloj |
| 4 | El Atajo abre la web en Bluefy (`bluefy://open?url=…`, confirmar en P6) | Automático o 1 toque |
| 5 | La web conecta la cinta y carga el plan del día | Automático (o 1 toque si Bluefy pide el dispositivo) |
| 6 | Entrenas; la web guía velocidad e inclinación | Automático |
| 7 | Terminas el entreno en el reloj | 1 toque (no existe "terminar entreno" por Atajo) |
| 8 | Automatización "Entreno de Apple Watch → Termina" → Atajo **MWAS Pulso**: espera 30–60 s, busca pulso (fuente Apple Watch) en la ventana, `POST /v1/pulso` | Automático |
| 9 | Servidor empareja pulso ↔ sesión, recalcula, actualiza anillos/racha/competencia | Automático |

Si el iPhone estaba bloqueado (Salud cifrada) o el disparador no corrió: botón **"Traer mi pulso"** en la web
(`shortcuts://x-callback-url/run-shortcut?name=MWAS%20Pulso…`) y Atajo **MWAS Reenviar 48 h** al abrir una app de uso diario.
El servidor deduplica por `(usuario, inicio, fin)`.

### 7.2 Atajos que entregamos (carpeta `atajos/`, compartidos por enlace iCloud)
| Atajo | Disparador | Hace |
|---|---|---|
| MWAS Empezar | NFC de la cinta | intención → iniciar entreno en reloj → abrir web en Bluefy |
| MWAS Pulso | Entreno de Apple Watch termina / botón web | pulso de la ventana → POST |
| MWAS Reenviar 48 h | "App se abre" (p. ej. WhatsApp) | pulso y ventanas de 48 h → POST idempotente |

Cada Atajo lleva un token personal de solo escritura de pulso (no la contraseña).

### 7.3 Emparejamiento sesión ↔ reloj (escenario B)
- Sesión de cinta `[t0,t1]` (hora del servidor); ventana de pulso `[w0,w1]` (hora del iPhone, ISO-8601 con zona).
- Se emparejan si se solapan ≥ 50 % o |t0−w0| < 3 min, mismo usuario. Varios candidatos → el de mayor solape.
- Sin pareja → "pulso huérfano" visible en el historial para unir con un toque.
- **Nunca** escribimos el entreno en Salud (el reloj ya lo hizo). La distancia de Salud será la del reloj; en la app manda la de la cinta (limitación aceptada).

### 7.4 Pulso en vivo en la tablet (opcional)
HeartCast (gratis) en el iPhone emite el pulso del reloj como banda estándar; la tablet lo lee por Web Bluetooth.
Requiere iPhone cerca con HeartCast al frente. Útil para entrenar por zonas.

---

## 8. Samy y la Xiaomi Band

- **Comprar Band 10 o Band 10 Pro** (difusión de pulso oficial). Band 9 y anteriores: no o dudoso.
- Activar en la banda "Compartir/Difusión de FC"; la tablet o su Android la conectan con un segundo botón "Conectar pulso".
- Chrome sostiene cinta + banda a la vez (cola de escrituras por dispositivo).
- Por confirmar (P8): si emite fuera de un entreno, si necesita emparejamiento.
- Su historial de Mi Fitness no es accesible desde la web (sin APK). El pulso que vale para nuestra app es el que se lee en vivo.
- Opcional futuro (D6): Strava como puente de histórico — su contrato API impide mostrar datos de un usuario al otro.

---

## 9. Planes y contenido

### 9.1 Formato interno `treadmill-workout/1` (JSON)
Pasos `steady`, `ramp`, `repeat` (anidable), `hr` (por zona con límites de velocidad); duración por tiempo o distancia;
velocidad en km/h e inclinación absolutas o relativas al perfil (`pace: {ref:"5k", pct:0.9}`); `intent` (caminar/correr/recuperar)
para color y voz; `cues` con desfase; bloque `source` con origen, **licencia** y URL. Fase 2 añade `exercise` (trabajo/descanso/rondas).

### 9.2 Importadores (orden)
1. **QZ XML** (`<rows><row duration speed inclination …>`, `<repeat>`): casi 1:1. Leer el formato no contagia la GPL.
2. **ZWO de running**: ritmos relativos → velocidad con los ritmos del perfil; sin inclinación.
3. **Texto de intervals.icu** (parser MIT `hhopke/intervals-icu-workout-parser`).
4. **FIT workout** (`@garmin/fitsdk`, revisar licencia).
5. Exportar a ZWO/FIT/QZ para compartir.

### 9.3 Contenido inicial (transcrito, con atribución)
| Plan | Fuente | Licencia |
|---|---|---|
| "De cero a 5K" 9 semanas (sin usar la marca "Couch to 5K") | NHS Couch to 5K | OGL v3.0 (contenido adaptado, sin atribuir al NHS como autor) |
| Brisk Walk, HIIT 20, Hill Climb, 12-3-30, 5K Prep, Pyramid, Fat Burn | StrideFree `lib/models.dart` | MIT (atribución) |
| 12-3-30 | Hecho público | — |
| Noruego 4×4 | Helgerud 2007 (protocolo) | Hecho científico |
| Pirámides, cuestas, intervalos 30/90 y 60/60 | Propios | Propios |
| P1–P12 de la consola | Manual Centurfit 47779 (pendiente del PDF) | Datos numéricos |
- **Tabata 20/10 no se hace en la cinta** (la banda no acelera/frena en 2–3 s): en cinta, 30/90 o 60/60; Tabata va con peso corporal (Ola 10).

### 9.4 Motor de planes
Cuenta regresiva 3-2-1 con voz y pitido antes de cada cambio; color de pantalla por fase; si el usuario cambia a mano,
el tramo actual respeta su ajuste y el siguiente pregunta "¿volver al plan?"; voz breve y silenciable; planes funcionan sin servidor (caché local).

---

## 10. Métricas, anillos, rachas y competencia

### 10.1 Métricas
- Tiempo, distancia (de la cinta), velocidad, ritmo, inclinación, **desnivel** (distancia × inclinación), pasos (si la cinta los manda), pulso y zonas.
- **Kcal ACSM** (activas, mostradas con "≈"): caminar VO₂ = 0,1·v + 1,8·v·G + 3,5; correr VO₂ = 0,2·v + 0,9·v·G + 3,5
  (v en m/min, G fracción); kcal/min = VO₂·kg/200. Caminar < 8 km/h, correr ≥ 8 km/h (o según `intent`).
- Las kcal **no cuentan** para competir.

### 10.2 Anillos (por persona, diarios)
| Anillo | Mide | Meta por defecto |
|---|---|---|
| Minutos | Minutos activos en la cinta | 30 |
| Distancia | km | 3 |
| Desnivel | metros subidos | 50 |
- Metas por día de la semana, "solo hoy", sugeridas por las últimas 4 semanas. Se ven sobre 100 % (como Apple).

### 10.3 Rachas
- **Racha semanal**: cumplir N días de entreno a la semana (por defecto 3), no diaria.
- 1 **comodín** al mes; **pausa** por enfermedad o viaje (hasta 90 días) sin romper la racha.
- Sin notificaciones de culpa.

### 10.4 Competencia de pareja (lunes a domingo)
- Puntos = % cerrado de **sus propios** anillos, tope 200 por anillo → máximo 600/día, 4.200/semana.
- **Metas congeladas el lunes** y con piso mínimo (no se puede bajar la meta para ganar).
- Además una **meta cooperativa** (p. ej. 30 km juntos esta semana).
- Historial de semanas ganadas, medallas mensuales (Ola 6+).

---

## 11. Diseño

### 11.1 Consola (tablet en horizontal)
```
┌───────────────────────────────────────────────┬──────────────────────┐
│  Anderson · Plan "Cuestas 30"   tramo 4/9  1:12│  VELOCIDAD  6.5 km/h  │
│                                               │   [−]  [+]   4 6 8    │
│   TIEMPO 18:42     DISTANCIA 2.31 km           │  INCLINACIÓN  5 %     │
│   PULSO ♥ 128      DESNIVEL 61 m   ≈ 214 kcal  │   [−]  [+]   0 4 8    │
│   ▓▓▓▓▓▓▓░░░ perfil del plan                    │  [ PAUSA ]            │
│                                               │  [■ STOP ] (rojo, fijo)│
└───────────────────────────────────────────────┴──────────────────────┘
```
- Cifras principales ≥ 72–96 px, dígitos monoespaciados; botones ≥ 64 px separados ≥ 12 px (manos sudadas, una mano en la baranda).
- Máximo 4–5 métricas por vista; modo oscuro por defecto; contraste AA (pruebas heredadas de Oh Churus).
- Banner a pantalla completa ante desconexión.

### 11.2 Celular
Inicio (anillos de hoy + racha + marcador semanal), Planes, Historial, Competencia, Perfil. Durante una sesión: vista de
espectador o de control compacta (mismo STOP).

### 11.3 Por definir con `ui-ux-pro-max` en la Ola 3: paleta, tipografía, colores por fase (caminar/correr/recuperar), estilo de anillos.

---

## 12. Repos y qué tomamos de cada uno

| Repo | Licencia | Qué tomamos | ¿Copiar código? |
|---|---|---|---|
| [alisenn/stridefree](https://github.com/alisenn/stridefree) | MIT | Driver FitShow probado en campo, programas integrados, ideas de UI | Sí (portar a TS, con atribución) |
| [media980/ljj-treadmill-walkpad-0811fe-web-interface](https://github.com/media980/ljj-treadmill-walkpad-0811fe-web-interface) | MIT | Tabla de comandos FitShow en JS + **simulador de cinta** para pruebas | Sí |
| [cagnulein/qdomyos-zwift](https://github.com/cagnulein/qdomyos-zwift) (QZ) | GPL-3.0 | Especificación del protocolo, rarezas por modelo, formato XML de planes | **No** (solo leer) |
| [ronaldlokers/WalkFit](https://github.com/ronaldlokers/WalkFit) | sin licencia | Filtro de tramas fantasma, espera de cuenta regresiva | Solo ideas |
| [dwyschka/treadmill_hacs](https://github.com/dwyschka/treadmill_hacs) | sin licencia | Cola de comandos con ACK | Solo ideas |
| [janposselt/treadmill-monitor](https://github.com/janposselt/treadmill-monitor) | MIT | Parser FTMS, control por pulso | Sí |
| [WouterJN/TreadmillBridge](https://github.com/WouterJN/TreadmillBridge) | MIT | Plan B ESP32; su `fitshow.cpp` como segunda referencia | Sí (si se usa) |
| [thecodehunter/react-native-activity-rings](https://github.com/thecodehunter/react-native-activity-rings) | MIT | Anillos iniciales | Sí |
| [hhopke/intervals-icu-workout-parser](https://github.com/hhopke/intervals-icu-workout-parser) | MIT | Importador intervals.icu | Sí |
| [macgrrl/zwift-workouts](https://github.com/macgrrl/zwift-workouts) | Unlicense | Planes ZWO de ejemplo | Sí |
| [breiko83/zwo-editor](https://github.com/breiko83/zwo-editor) | MIT | Parser/escritor ZWO | Sí |
| [a-mabe/OpenHIIT](https://github.com/a-mabe/OpenHIIT) | MIT | Motor de intervalos y UX (Ola 10) | Ideas/portar |
| [yuhonas/free-exercise-db](https://github.com/yuhonas/free-exercise-db) | Unlicense (datos; imágenes no) | Ejercicios Ola 10 | Datos sí |
| [wger](https://wger.de/api/v2/exerciseinfo/) | Por entrada (CC-BY-SA/CC0…) | Ejercicios Ola 10 con atribución | Datos con atribución |
| [mcnaveen/health-connect-webhook](https://github.com/mcnaveen/health-connect-webhook) | — | Solo si un día se acepta un APK | No por ahora |
| Loop Habit Tracker | GPL | Idea de rachas tolerantes | No |

---

## 13. Modelo de datos (entreno-service, prefijo `mwas_`)
- `mwas_hogar`, `mwas_perfil` (usuario, peso, altura, edad, límites de velocidad/inclinación, ritmos de referencia, zonas FC, PIN).
- `mwas_dispositivo` (tablet de la casa, iPhone, Android; desfase de reloj).
- `mwas_cinta` (modelo, límites reales, paso de inclinación, unidades, protocolo detectado).
- `mwas_plan` (JSON `treadmill-workout/1`, origen, licencia, dueño), `mwas_plan_asignado` (calendario).
- `mwas_sesion` (perfil, cinta, plan, controlador, estado, inicio/fin, totales) + `mwas_muestra` (t, velocidad, inclinación, distancia, pulso, fuente).
- `mwas_pulso_externo` (ventana, muestras, fuente: AppleWatch/XiaomiBand/HeartCast; `sesion_id` nullable = huérfano).
- `mwas_meta` (anillo, valor, día de la semana, vigencia), `mwas_resumen_diario`, `mwas_racha`, `mwas_comodin`.
- `mwas_competencia` (semana, metas congeladas), `mwas_puntaje_diario`, `mwas_meta_cooperativa`.
- `mwas_token_atajo` (por usuario, solo escritura de pulso, revocable).
- Auditoría heredada (`active`, `creation`, `lastUpdate`, `idModifiedBy`). Ningún endpoint recibe `userId` en el cuerpo.

---

## 14. Casos borde (y qué hacemos)

| # | Caso | Respuesta |
|---|---|---|
| CB1 | Se pierde el BLE con la banda corriendo | Aviso pantalla completa + "usa el STOP físico"; reintento con backoff; al reconectar no reenvía velocidad; comportamiento real de la cinta medido en P2 |
| CB2 | Se cierra la pestaña / se apaga la pantalla | Wake Lock + fijar app; `visibilitychange` → bajar a mínima/parar (config.); watchdog del servidor |
| CB3 | Otro teléfono tiene tomada la cinta | Error claro: "¿hay otro dispositivo conectado? ciérralo"; FitShow debe estar cerrado |
| CB4 | Dos dispositivos quieren controlar | Un controlador con lease; los demás mandan por servidor; STOP siempre gana |
| CB5 | Se cambia velocidad con el control remoto o la consola | La app adopta el valor leído; el plan pregunta "¿volver al plan?" |
| CB6 | Se saca la llave de seguridad / pausa en consola | Sesión en pausa con "Reanudar"; no se termina |
| CB7 | Reloj no conectado, no puesto o bloqueado | El Atajo no puede saberlo; el servidor marca "sin pulso" si no llega en N min y ofrece "Traer mi pulso" |
| CB8 | iPhone bloqueado al terminar (Salud cifrada) | Atajo falla → "Reenviar 48 h" al abrir una app; botón en la web |
| CB9 | El disparador "Termina" no corre | Igual que CB8; la sesión se cierra por la cinta |
| CB10 | Anderson entrena en la tablet con su reloj | Emparejamiento por horario §7.3; huérfano unible a mano |
| CB11 | Samy elige mal el perfil (entrena como Anderson) | "Reasignar sesión" desde el historial (con PIN del dueño) |
| CB12 | Se cae el servidor o Tailscale a mitad | La sesión sigue local (motor de planes en el navegador); se sube al volver |
| CB13 | La cinta no responde a `0x50` (límites) | Límites por defecto del perfil de cinta |
| CB14 | Tramas fantasma / 0 % leído como 1 % | Filtros §5.2 |
| CB15 | Bluefy en segundo plano | Avisar en pantalla; no confiar en BLE de fondo en iPhone; preferir la tablet como controlador |
| CB16 | Chrome resetea los flags de reconexión | Botón grande "Conectar cinta" siempre disponible |
| CB17 | Duplicado de pulso (atajo corrió dos veces) | Idempotencia por (usuario, inicio, fin) |
| CB18 | Cambio de horario/zona; entreno que cruza medianoche | Fechas ISO con zona; el día del entreno = día de inicio en la zona del hogar (D5) |
| CB19 | Alguien baja su meta para ganar la semana | Metas congeladas el lunes + piso mínimo |
| CB20 | Sin pulso (sin reloj ni banda) | Sesión válida; kcal ACSM por velocidad/inclinación/peso; sin zonas |
| CB21 | Plan importado con velocidad sobre el límite del perfil | Se recorta al límite y se avisa al importar |
| CB22 | Un niño o visita toca la tablet | PIN para iniciar la cinta |
| CB23 | Band de Samy no emite fuera de entreno | Instrucción: iniciar entreno en la banda primero (confirmar en P8) |
| CB24 | La tablet sin batería a mitad | Siempre enchufada; si muere = CB1/CB2 |

---

## 15. Criterios de aceptación (por historia)

- **CA1 Conectar**: dado que FitShow está cerrado y la cinta encendida, cuando toco "Conectar cinta" y elijo `FS-…`, entonces en ≤ 10 s veo velocidad e inclinación reales actualizándose cada ≤ 1 s.
- **CA2 Controlar**: cuando toco +0,5 km/h, la cinta cambia en ≤ 2 s y la pantalla muestra el valor leído (no el pedido).
- **CA3 STOP**: desde cualquier pantalla y cualquier dispositivo conectado a la sesión, STOP detiene la banda en ≤ 2 s.
- **CA4 Plan**: un plan de 9 tramos cambia velocidad e inclinación en cada tramo con cuenta 3-2-1; si cambio a mano, el tramo respeta mi ajuste.
- **CA5 Pausa/llave**: sacar la llave deja la sesión en pausa con "Reanudar"; los datos previos se conservan.
- **CA6 Desconexión**: al cortar el BLE aparece el aviso en ≤ 2 s; al reconectar no se envía ninguna velocidad sin confirmar.
- **CA7 Multiusuario**: en la tablet elijo "Samy"; la sesión aparece solo en el historial de Samy y en su celular.
- **CA8 Misma cuenta**: una sesión hecha en la tablet aparece en mi iPhone en ≤ 5 s tras terminar.
- **CA9 Reloj (A/B)**: tras terminar el entreno del reloj, mi sesión muestra el pulso del Apple Watch en ≤ 2 min (o tras "Traer mi pulso"), sin duplicados en Salud.
- **CA10 Banda Samy**: con la Band 10 emitiendo, la consola muestra su pulso en vivo mientras controla la cinta.
- **CA11 Anillos/racha**: al cumplir 30 min, el anillo de Minutos se cierra; la racha semanal suma el día; un comodín evita romperla.
- **CA12 Competencia**: el marcador semanal usa % de metas congeladas el lunes; bajar la meta a mitad de semana no cambia el puntaje.
- **CA13 Importar**: un XML de QZ y un ZWO de running se importan, se previsualizan y se recortan a mis límites.
- **CA14 Sin servidor**: si apago el gateway a mitad de sesión, la cinta sigue el plan y la sesión se sube al volver.
- **CA15 Seguridad física (P2)**: está documentado qué hace la cinta al perder el BLE y la app actúa en consecuencia.

---

## 16. Olas de desarrollo (cada ola termina usable, probada y registrada en la bitácora)

### Ola 0 — Pruebas físicas, sin código (Anderson, 1–2 días)
| # | Prueba | Decide |
|---|---|---|
| P1 | StrideFree (App Store o demo web en Chrome de la tablet) conecta a `FS-…` y mueve velocidad **e inclinación** | Viabilidad total |
| P2 | A 1–2 km/h: cerrar la pestaña / modo avión / matar Chrome → ¿se detiene la banda? | Watchdogs y seguridad |
| P3 | Demo web de StrideFree en **Bluefy** (iPhone) controla la cinta | iPhone como controlador |
| P4 | nRF Connect: nombre `FS-…`, servicios FFF0 / 1826 | Driver |
| P5 | Automatización NFC + "Iniciar entrenamiento" arranca en el Series 7 | Paso 3 del flujo |
| P6 | `bluefy://open?url=…` abre en Bluefy | Paso 4 del flujo |
| P7 | Atajos: "Buscar muestras de salud" de pulso + automatización "Entreno termina" | Pasos 8–9 |
| P8 | (Cuando Samy tenga la Band 10) la tablet ve su pulso en Chrome | §8 |
| P9 | Manual en PDF: rango de velocidad, niveles de inclinación (¿son %?), P1–P12 | Límites y contenido |

### Ola 1 — Cimientos
Repo, git, estructura §4.2, CLAUDE.md/AGENTS.md, bitácora; copiar de Biblioteca: pom padre, discovery, gateway, auth,
JWT, ResultDTO, pruebas de arquitectura, JaCoCo; Expo web, contextos, átomos; docker-compose; `tailscale serve`.
**Hecho cuando**: login de anderson y samy en la tablet, el Android y el iPhone (Bluefy) por HTTPS ts.net; CI verde.

### Ola 2 — Driver de la cinta + simulador
Driver FitShow en TS (portado de StrideFree/ljj, MIT), cola de comandos, filtros §5.2, driver FTMS de solo lectura,
**simulador de cinta** para pruebas sin subirse. Pantalla técnica de diagnóstico.
**Hecho cuando**: CA1, CA2, CA3, CA6 en la cinta real y en el simulador.

### Ola 3 — Consola y motor de planes
Pantalla consola §11.1, STOP fijo, presets, PIN, Wake Lock, watchdogs, motor de planes con voz y colores, planes iniciales §9.3.
Diseño con `ui-ux-pro-max`. **Hecho cuando**: CA4, CA5, CA14; 30 min reales siguiendo un plan sin tocar nada.

### Ola 4 — Multiusuario, sesión compartida e historial
Selector "¿Quién entrena?", sesiones en servidor, WebSocket controlador/espectadores, historial y detalle con gráficas, reasignar sesión.
**Hecho cuando**: CA7, CA8, CB4, CB11.

### Ola 5 — Apple Watch y Atajos
Endpoints de intención y pulso, tokens de Atajo, emparejamiento §7.3, huérfanos, los 3 Atajos documentados y compartidos, sticker NFC.
**Hecho cuando**: CA9 en escenarios A y B; CB7–CB10, CB17.

### Ola 6 — Anillos, rachas y competencia
Metas, anillos, resumen diario, racha semanal con comodines y pausa, competencia con metas congeladas, meta cooperativa, kcal ACSM.
**Hecho cuando**: CA11, CA12, CB19.

### Ola 7 — Planes avanzados e importadores
Editor de planes, calendario/plan asignado, importadores QZ XML → ZWO → intervals.icu → FIT, exportar; P1–P12 del manual; ritmos de referencia.
**Hecho cuando**: CA13.

### Ola 8 — Samy: Xiaomi Band y pulso en vivo
Segundo dispositivo BLE (0x180D) en la consola y en su Android; HeartCast para Anderson en la tablet; zonas FC y plan por pulso.
**Hecho cuando**: CA10.

### Ola 9 — Producción en casa
Imágenes Docker, despliegue igual que Biblioteca (build → `docker save` → `scp` → `load`), puertos §4.1 registrados en
`apps.csv`, respaldo nocturno de la BD, humo de solo lectura, tablet configurada en modo consola.

### Ola 10 — Etapa 2: tabatas, HIIT y más planes
Temporizador HIIT/Tabata (peso corporal) estilo OpenHIIT, base de ejercicios (free-exercise-db / wger con atribución),
planes de fuerza simples, sesiones que combinan cinta + circuito. Los anillos y la competencia los cuentan.

---

## 17. Calidad y pruebas (heredado de Oh Churus / Biblioteca)
- Backend: JUnit 5, Mockito, Testcontainers PostgreSQL, Karate por gateway, JaCoCo (líneas ≥ 0,90, ramas ≥ 0,80).
- Frontend: Jest + Testing Library; **driver probado contra el simulador** (tramas reales grabadas, fantasmas, cuenta regresiva, desconexiones).
- Pruebas de arquitectura heredadas (`LaIdentidadNoVuelveAlCuerpo`) + nuevas: "STOP siempre visible en cada pantalla",
  "ninguna velocidad se envía tras reconectar sin confirmación", "kcal nunca suman puntos".
- Pruebas transversales de contraste y tamaño táctil (≥ 64 px en consola).
- Conventional commits en español, gitleaks, sin secretos (solo `.env.ejemplo`).

## 18. Riesgos
| Riesgo | Mitigación |
|---|---|
| La Centurfit no obedece a apps de terceros | P1 antes de escribir código; plan B: ESP32/PC puente con firmware propio |
| La cinta sigue andando al perder BLE | P2; watchdogs; llave siempre puesta; nunca la app como único freno |
| Bluefy deja de funcionar o se abandona | Tablet como controlador principal; iPhone como espectador |
| Apple cambia Atajos o los disparadores fallan | Botón "Traer mi pulso" y reenvío 48 h idempotente |
| Series 7 sin watchOS 27 | Solo usamos lo que ya existe en watchOS 26 |
| Band 10 no emite como promete | P8 antes de comprar o con derecho a devolución |
| StrideFree (fuente del driver) cambia de licencia | Copiamos ya, versión fijada, con atribución MIT |
| Chrome Android cambia Web Bluetooth | Mismo código sirve con un puente PC/ESP32 (transporte intercambiable) |

## 19. Decisiones
Abiertas (recomendación entre paréntesis):
- **D1 Identidad**: copia propia del módulo auth de Biblioteca, cuentas anderson y samy *(recomendado)*, o reutilizar la instancia de Biblioteca.
- **D2 Distribución**: web en Docker, sin APK ni app nativa *(decidido por Anderson 2026-12-14)*.
- **D3 Tablet compartida**: selector de caras sin PIN para elegir quién entrena, PIN solo para iniciar la cinta *(recomendado)*.
- **D4 Controlador principal**: la tablet *(recomendado)*; iPhone y Android como alternativa.
- **D5 Zona horaria del hogar**: el estándar de la casa dice America/Bogota; confirmar si viven en Chile (America/Santiago) — afecta rachas y días.
- **D6 Strava como puente de histórico**: no por ahora *(recomendado)*; reconsiderar si Samy quiere su histórico de Mi Fitness.
- **D7 Banda de Samy**: Xiaomi Smart Band 10 o 10 Pro *(recomendado)*.
- **D8 Nombre de la app** visible en las pantallas (MyWorkoutAS u otro).

## 20. Cambios tras la aprobación (2026-12-15)

Esta sección manda sobre lo anterior cuando se contradigan.

| # | Antes | Ahora | Motivo |
|---|---|---|---|
| E1 | Controlar solo por FitShow; FTMS de solo lectura | **FTMS primero, FitShow de respaldo**, elegible a mano | StrideFree detectó la cinta de la casa como FTMS y ese es el camino que usa |
| E2 | Pausa FitShow `06` | `0A` y, si no hace efecto, `06` | La orden cambió entre versiones del módulo (TreadmillBridge frente a StrideFree) |
| E3 | Reloj: NFC y unos 2 toques | Notificación → Atajo (iOS 27), NFC de respaldo | `reloj-automatico.md` |
| E4 | Puertos 7050 y 7051 | **7060 y 7061** | La Biblioteca ya usa 7050 y 7051 |
| E5 | Auth aparte, sin administración ni idiomas | **auth-service agrupa auth, administración y language** en paquetes separados, con sus rutas propias en el gateway | Mismo estándar de la casa con menos memoria; se pueden separar después sin tocar el front |
| E6 | Tres anillos diarios | **Cordillera semanal y un anillo de minutos de hoy** | `motivacion-y-diseno.md` §6 |
| E7 | Hasta 4.200 puntos por semana | **0 a 100 por semana**, contra la meta propia | El sistema anterior premiaba el exceso |
| E8 | Comodín mensual | Uno cada 4 semanas cumplidas, máximo 2 | Se gana con constancia |
| E9 | Kcal con el reposo incluido | Kcal activas: se restan 3,5 ml/kg/min | Es lo que dice el rótulo |
| E10 | Entrenos inventados por la app | Ocho planes con fuentes, por perfil y objetivo | `planes-entrenamiento.md` |
| E11 | Ocho planes; tres pedían ritmos que nadie preguntaba | 20 planes y 24 entrenos sueltos; la app pregunta los ritmos y dice qué falta para cada plan | Había planes imposibles de seguir. Las tabatas de 20 segundos no entran: la cinta no acelera tan rápido |
| E12 | «Bien», «Cansancio» o «Dolor» | También «Muy fácil» | Sin esa respuesta el plan nunca subía el ritmo |

**Decisiones cerradas:** D1 copia propia del auth de Biblioteca · D3 caras sin PIN y PIN para arrancar · D4 la tablet controla ·
D5 America/Bogota · D6 sin Strava · D7 Band 10 o 10 Pro · D8 MyWorkoutAS · D9 repo público en la cuenta personal.

**Por decidir:** confirmar saltos mayores de 2 km/h una sola vez al iniciar un plan de intervalos, y no en cada cambio;
separar caminar y correr por la intención del tramo y no por el corte fijo de 8 km/h en las kcal.
