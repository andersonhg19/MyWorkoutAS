# Investigación inicial — MyWorkoutAS

> Fecha: 2026-12-14 · Estado: investigación cerrada, **pendiente decisión de arquitectura (A/B/C)**.
> Objetivo: reemplazar la app FitShow (bloqueada por premium) con una app propia que controle la caminadora, registre métricas, soporte varios usuarios (rachas, metas, anillos, competencia) y, en una segunda etapa, planes tipo tabata.

## 1. Hardware y dispositivos

| Elemento | Dato |
|---|---|
| Caminadora | Centurfit "Caminadora 3.25 HP", modelo/SKU 47779 (manual de 14 págs. en ManualsLib id 715151, no leído aún: bloquea descargas automáticas), app compatible FitShow, Bluetooth, inclinación motorizada (se controla desde FitShow) |
| Módulo Bluetooth esperado | FitShow `FS-xxxxxx` (otros Centurfit anuncian p. ej. `FS-CE8EDA-A`) — **por confirmar con nRF Connect** |
| Anderson | iPhone + Apple Watch Series 7 (watchOS al día) |
| Esposa | Celular Android |
| Tablet | Samsung (Android) |

## 2. Protocolo de la caminadora

**Protocolo propietario FitShow** (vía principal de control):
- Servicio `FFF0`, notify `FFF1`, write `FFF2` (variantes: `FFE0`/`FFE1`/`FFE4`, `AE00`/`AE01`/`AE02`).
- Trama: `0x02 | payload | XOR(payload) | 0x03`, máx. 25 bytes.
- Comandos: `0x50` info (límites velocidad/inclinación, unidades), `0x51` estado (polling ~200 ms), `0x52` datos, `0x53` control (`01` iniciar, `02` objetivo velocidad+inclinación, `03` parar, `06` pausa), `0x54` tecla.
- Ejemplos: estado `02 51 51 03` · 5.0 km/h y 0 % `02 53 02 32 00 63 03` · parar `02 53 03 50 03`.
- Estado (byte): 0 normal, 1 fin, 2 cuenta regresiva, 3 corriendo, 4 detenida, 5 error, 6 llave de seguridad, 10 pausa.
- Respuesta de estado: velocidad ÷10, inclinación, segundos, distancia ÷10, kcal, pasos, pulso.
- Inclinación: redondear a pasos de 0,5 o 1 (otros valores hacen pitar la máquina, según QZ).

**FTMS estándar** (`0x1826`, datos `2ACD`, control `2AD9`): muchos módulos FitShow lo exponen, pero suelen **rechazar control** ("Control Not Permitted"). Plan: leer por FTMS o FFF0, controlar por FFF0.

**Restricciones:** una sola conexión Bluetooth a la vez (cerrar FitShow). La app debe poder **parar siempre** la banda y parar al desconectarse.

### Cómo confirmar (pendiente)
1. Cerrar y forzar detención de FitShow.
2. nRF Connect → escanear → anotar nombre `FS-…` y servicios.
3. Notify en `FFF1`, escribir `02 51 51 03` en `FFF2` → si responde `02 51 …` queda confirmado.
4. Alternativa sin técnica: probar StrideFree o QZ (App Store) o la demo web de StrideFree en Chrome de la tablet.

## 3. Apple Watch, Apple Health, Health Connect

- El Apple Watch **no se puede emparejar** con Android (tablet).
- **No existe API web de HealthKit**: escribir en Apple Health / anillos exige app nativa iOS con entitlement HealthKit → **Apple Developer Program USD 99/año** (la cuenta gratuita no habilita HealthKit de forma práctica).
- Pulso en vivo + anillos "como FitShow": app watchOS con `HKWorkoutSession` + `HKLiveWorkoutBuilder`, espejo al iPhone (watchOS 10+). Se escribe en Swift.
- Alternativa sin código nativo: apps que emiten el pulso del reloj por Bluetooth (HeartCast, BlueHeart, ECHO; open source: tankbottoms/HeartRateBroadcaster) → la tablet lo lee como banda de pulso (`0x180D`).
- Health Connect (Android de la esposa): solo SDK nativo Android, sin API web.
- GymKit: no aplica a caminadoras domésticas tipo FitShow.
- Web Bluetooth: Chrome en Android ✅ (tablet y celular de la esposa). Safari iPhone ❌ (workaround: navegador Bluefy).

## 4. Repos de referencia

| Repo | Stack | Licencia | Uso para nosotros |
|---|---|---|---|
| [alisenn/stridefree](https://github.com/alisenn/stridefree) | Flutter | MIT | La más parecida: FTMS + FitShow, programas, metas, rachas, gráficas. Sin multiusuario ni salud. Muy nueva (1 mes). |
| [cagnulein/qdomyos-zwift](https://github.com/cagnulein/qdomyos-zwift) (QZ) | Qt/C++ | GPL-3.0 | Referencia autoritativa del protocolo (`src/devices/fitshowtreadmill/`). **No copiar código.** |
| [Octanum/OctTread](https://github.com/Octanum/OctTread) | JS Web Bluetooth | sin licencia | Controlador FitShow en navegador, ~150 líneas (`js/treadmill.js`). Solo lectura de referencia. |
| [morzsakutyam/merach-t14-walking-pad-controller](https://github.com/morzsakutyam/merach-t14-walking-pad-controller) | HTML/JS | MIT | FitShow por Web Bluetooth en Android. |
| [janposselt/treadmill-monitor](https://github.com/janposselt/treadmill-monitor) | JS | MIT | Control FTMS en navegador. |
| [sstjohn/milltender](https://github.com/sstjohn/milltender) | Python | AGPL-3.0 | Segunda implementación FitShow + programas de intervalos. |
| [abordage/unixfit-sb990-ble](https://github.com/abordage/unixfit-sb990-ble) | docs | — | Copias de los PDF del protocolo FitShow v1.1 (propiedad de FitShow). |
| [a-mabe/OpenHIIT](https://github.com/a-mabe/OpenHIIT) | Flutter | MIT | Etapa 2: tabata/HIIT. |
| [tankbottoms/HeartRateBroadcaster](https://github.com/tankbottoms/HeartRateBroadcaster) | Swift | MIT | Emitir pulso del Apple Watch por BLE. |
| [WouterJN/TreadmillBridge](https://github.com/WouterJN/TreadmillBridge) | ESP32 | MIT | Plan C de hardware: compartir la única conexión con varias apps. |

Nada encontrado trae multiusuario + competencia entre miembros: eso es nuestro.

## 5. Choque con las reglas de la casa

Las reglas de `entreno` / Oh Churus / Biblioteca dicen: PWA sin build, sin apps nativas, sin Supabase/Firebase ni backends gratuitos que se duermen, backend propio en el PC de la casa (Docker + Tailscale), todo en español.

- La caminadora **sí** se puede controlar desde una PWA en Android (tablet y celular de la esposa) → encaja con la casa.
- El iPhone y Apple Health/anillos **no** se pueden cubrir sin app nativa (USD 99/año) → choca con la regla "sin apps nativas".

## 6. Opciones de arquitectura (decisión pendiente)

| | A. PWA de la casa | B. App Expo nativa | C. Fork de StrideFree (Flutter) |
|---|---|---|---|
| Caminadora | Tablet y Android ✅ · iPhone solo con Bluefy | Los 3 dispositivos ✅ | Los 3 dispositivos ✅ |
| Apple Health / anillos | ❌ (solo vía app emisora de pulso + Entreno manual en el reloj) | ✅ al terminar; reloj en vivo con módulo Swift después | ✅ al terminar (paquete `health`); reloj en vivo con módulo Swift |
| Health Connect esposa | ❌ | ✅ | ✅ |
| Multiusuario / rachas / competencia | Backend propio en casa (patrón Oh Churus) | Igual | Igual |
| Costo | USD 0 | USD 99/año | USD 99/año |
| Encaje con tus reglas | Total | Stack conocido (Expo), rompe "sin nativas" | Lenguaje nuevo (Dart) |
| Velocidad para tener algo andando | Media | Media | Alta (70 % ya hecho) |

### Ajuste tras aclaración del usuario (2026-12-14)
Las referencias son **Oh Churus y Biblioteca**, no `entreno`. Propuesta alineada: backend Spring Boot (microservicios, PostgreSQL + Flyway, JWT) en el PC de la casa con Docker + Tailscale, y frontend **Expo** como en esos proyectos. Diferencia: además de exportar Expo a web, se compila como app instalable (APK Android gratis; iPhone requiere USD 99/año) porque Bluetooth en iPhone y Apple Health/Health Connect exigen app instalada.

## 6b. Investigación profunda #2 (foros + repos, 2026-12-14)

### Apps para probar ya (cerrar FitShow antes; una sola conexión)
| App | Precio | Control vel/incl | Apple Watch | Link |
|---|---|---|---|---|
| StrideFree | Gratis, open source MIT | Sí (FitShow con poca prueba real; inclinación FitShow sin probar) | No | iOS https://apps.apple.com/app/id6836717829 · web https://alisenn.github.io/stridefree/ |
| Treadmill Assistant | Gratis control; Premium para programas/Health | Sí, "Built for FitShow" | Sí (app de reloj) | https://apps.apple.com/app/id6754576110 |
| QZ | ~$7.990 CLP pago único | Sí (si no obedece: desactivar "FTMS treadmill") | Sí | https://apps.apple.com/app/id1543684531 |
| Kinomap | Suscripción | Sí en casos FitShow | — | — |
| Zwift | — | Solo lectura | — | — |

Centurfit/MKZ: **ningún reporte público** con apps de terceros. Otros MKZ con FitShow anuncian `FS-xxxxxx-A`.
Paywall FitShow: desde dic-2024 (v4.7.8), USD 9,99/mes o 59,99/año.

### Rarezas del firmware FitShow (diseñar para ellas)
- Ignora set-speed por FTMS → controlar por FFF0 (FitShow). Algunas responden "Control Not Permitted" a FTMS.
- No acepta cambios durante la cuenta regresiva 3-2-1.
- Tramas "fantasma" con velocidad doble → filtrar (mínimo en ventana 1,5 s, WalkFit).
- Algunos firmwares no responden `0x50` (límites) → usar valores por defecto.
- Paso de inclinación 1,0 o 0,5 según modelo; "0 % reportado como 1 %".
- Comandos de a uno, esperar ACK, reintentar (QZ hasta 6). Polling estado 0,5–1 s.

### Código reutilizable
| Repo | Licencia | Qué tomamos |
|---|---|---|
| [media980/ljj-treadmill-walkpad-0811fe-web-interface](https://github.com/media980/ljj-treadmill-walkpad-0811fe-web-interface) | MIT | Tabla de comandos FitShow + **simulador de caminadora** para tests → portar a TS |
| [WouterJN/TreadmillBridge](https://github.com/WouterJN/TreadmillBridge) | MIT | **Puente ESP32**: una conexión BLE con la cinta (FitShow incl.), WebSocket :81, HTTP API, MQTT |
| [ronaldlokers/WalkFit](https://github.com/ronaldlokers/WalkFit) | ? | Ideas: híbrido FTMS/FitShow, filtros |
| [dwyschka/treadmill_hacs](https://github.com/dwyschka/treadmill_hacs) | ? | Cola de comandos con ACK; simulador |
| [thecodehunter/react-native-activity-rings](https://github.com/thecodehunter/react-native-activity-rings) | MIT | Anillos (luego Skia propio para >100 %) |
| [EvanBacon/expo-apple-targets](https://github.com/EvanBacon/expo-apple-targets) | MIT | Target watchOS (SwiftUI) dentro del proyecto Expo |
| [kingstinct/react-native-healthkit](https://github.com/kingstinct/react-native-healthkit) | MIT | `saveWorkoutSample` desde iPhone (sin sesiones en vivo) |
| QZ (GPL) | GPL-3.0 | Solo especificación del protocolo y formato XML de planes; no copiar |
| Loop Habit Tracker (GPL) | — | Idea "fuerza del hábito" para rachas tolerantes |

Planes: JSON propio con semántica de QZ (`steady`, `ramp`, `repeat`) → tabata = `repeat`.
Calorías: ecuaciones ACSM (caminar VO₂=0,1·v+1,8·v·G+3,5; correr 0,2·v+0,9·v·G+3,5; kcal/min=VO₂·kg/1000·5), calculadas en backend.

### iPhone
- Safari nunca tendrá Web Bluetooth (WebKit WONTFIX). Alternativas gratis frágiles: Bluefy, extensión Safari beacio (iOS 26).
- Sin pagar: exige Mac + renovar cada 7 días → descartado.
- USD 99: todo desde Windows con EAS Build + TestFlight (`npx testflight`).
- **ESP32 puente** (~USD 10): iPhone controla la cinta desde Safari vía red/Tailscale, sin app nativa.

### Apple Watch Series 7
- Se queda en **watchOS 26** (watchOS 27 lo deja fuera; además 27 tiene bug de pulso).
- No se empareja con Android. Para pulso en tablet: app propia de reloj (SwiftUI, `HKWorkoutSession`) que mande pulso por HTTP a Spring Boot cada 1–2 s → tablet lo recibe del backend. Plan B sin código: HeartCast (iPhone en primer plano, tablet lee 0x180D).
- Anillos: `HKWorkoutSession` en el reloj siempre mueve anillos. Guardar workout después es poco fiable para anillos.
- Distancia real: desactivar distancia propia del reloj e inyectar la de la cinta en el mismo builder → un solo entreno, sin duplicados (propuesta, no vista probada).

## 6c. Arquitectura propuesta (alineada con Oh Churus / Biblioteca)
- **Backend**: Spring Boot (gateway, auth, servicio de entrenos), PostgreSQL+Flyway, JWT, WebSocket/STOMP para datos en vivo, Docker en casa + Tailscale.
- **Frontend**: Expo. Capa `TreadmillDriver` con implementaciones FitShow y FTMS; transporte `ble.web.ts` (Web Bluetooth) / `ble.native.ts` (ble-plx) / `puente` (WebSocket al ESP32).
- **Fases**: 0 probar apps → 1 Expo web en tablet/Android con Web Bluetooth + backend multiusuario (USD 0) → 1.5 puente ESP32 para que el iPhone controle (≈USD 10) → 2 app de reloj + Apple Health (USD 99/año) → 3 tabatas/planes.

## 6d. Ruta 100 % gratuita (requisito del usuario, 2026-12-14)

**Veredicto: todo es posible gratis sin app nativa iOS.** Ningún pago a Apple.

| Necesidad | Solución gratis | Fiabilidad | Pendiente probar |
|---|---|---|---|
| Control de la cinta desde cualquier dispositivo (iPhone incluido, Safari normal) | **PC de casa como dueño del BLE** (tiene Intel Bluetooth LE, verificado): puente nativo en Windows (Python bleak o Node `@stoprocent/noble`), **fuera de Docker** (Docker en Windows no ve Bluetooth) → Spring Boot → WebSocket a todos | Alta si PC ≤ ~10 m de la cinta | Distancia PC–cinta |
| Alternativa si PC lejos | ESP32 (~CLP 8.000) + firmware [TreadmillBridge](https://github.com/WouterJN/TreadmillBridge) MIT (habla FitShow; creado 2026-12-07 → beta) o firmware propio basado en su `fitshow.cpp`; o dongle USB BT (~CLP 5–10K) | Alta hardware / beta software | — |
| Respaldo sin nada | Tablet Android en Chrome (Web Bluetooth) como dueña, pantalla encendida y pestaña al frente; Bluefy en iPhone para sesiones cortas | Media | — |
| Anillos, pulso, Apple Health | App **Entreno** nativa del reloj (Caminata en interior) | Alta | — |
| Pulso en vivo en la tablet | **HeartCast** (gratis real) en iPhone emite 0x180D → Chrome tablet lo lee | Media-alta | Que la Samsung lo detecte |
| Pulso/entreno hacia el backend | **Atajos iOS**: automatización "Entreno de Apple Watch → Termina" (ejecutar de inmediato) → "Buscar muestras de salud" (FC entre inicio y fin) → POST JSON al backend. Respaldo: automatización "App se abre" reenvía 48 h; backend idempotente | Media-baja (iPhone bloqueado = Salud cifrada) | Si existe tipo "Entrenamientos"; si corre bloqueado |
| Esposa Android | Web en Chrome; opcional [health-connect-webhook](https://github.com/mcnaveen/health-connect-webhook) para enviar Health Connect al backend | Media | — |
| HTTPS (requerido por Web Bluetooth) | `tailscale serve` → `*.ts.net` (plan Personal gratis) | Alta | — |

**Limitación aceptada:** la distancia del entreno en Apple Health es la estimada por el reloj (watchOS 26 no permite editarla). En nuestra app manda la de la cinta. No usar "Registrar entreno" en Atajos (duplica).

**App nativa propia gratis — descartada:** solo iPhone sería técnicamente posible (IPA sin firmar en GitHub Actions macOS, gratis en repo público + `xtool install` con Apple ID gratis desde WSL, HealthKit permitido según tabla oficial de Apple), pero re-firmar cada 7 días a mano, sin herramienta de auto-renovación que conserve HealthKit. App de Watch con HKWorkoutSession sin Mac: no realista. Además el Series 7 queda en watchOS 26.

## 6e. Navegador/app intermedia en iPhone (idea del usuario, 2026-12-14)

- **Bluetooth:** Bluefy (gratis) da Web Bluetooth a nuestra web en el iPhone → controla la cinta directo, sin PC puente. Prueba sin desarrollo: abrir https://alisenn.github.io/stridefree/ en Bluefy.
- **Salud:** no existe navegador ni app gratis que exponga HealthKit a JavaScript. Puente gratis = **Atajos vía `shortcuts://x-callback-url/run-shortcut?name=…&input=text&text=<json>&x-success=…`** (documentado por Apple para iOS 26; devuelve `?result=`). Atajo lee ("Buscar muestras de salud") o escribe ("Registrar entrenamiento"/"Registrar muestra de salud"); para datos grandes el atajo hace POST/GET al servidor. Salto visible de 1–3 s a Atajos y vuelta; permisos solo la primera vez. Usar en pestaña (Safari/Bluefy), no como PWA instalada.
- Apps de pago único que solo LEEN Salud y envían a servidor: Health Auto Export (24,99 USD vida), Health Bridge (19,99), HealthPost (1,99). Ninguna escribe por HTTP.
- **Diseño sin duplicados:** el reloj (app Entreno) es la fuente de pulso/anillos; nuestra app es la fuente de la cinta; el atajo solo LEE el pulso hacia nuestra app. No escribir entreno en Salud si el reloj ya lo registró.

### FitShow y el reloj (≈600 reseñas App Store, 10 países)
FitShow declara solo "pasos y distancia" a Salud; usa el reloj principalmente como pulsómetro, con conexión muy inestable; distancia/kcal vienen de la cinta + fórmula no publicada; duplicados frecuentes (52 min → 104 min) si se usa con el reloj; quejas de nov-2026 de que dejó de sincronizar con Salud. No hace nada que no podamos igualar.

## 6f. Flujo más automatizado posible, gratis (diseño propuesto 2026-12-14)

| # | Paso | Nivel | Cómo |
|---|---|---|---|
| 1 | Acercar iPhone al **sticker NFC** de la cinta | 1 toque | Automatización NFC → "Ejecutar de inmediato" (verificado) |
| 2 | Inicia "Caminata en interior" en el reloj | Automático (por confirmar en S7/watchOS 26) | Acción "Iniciar entrenamiento" de Atajos. Plan B: complicación en el reloj (1 toque) |
| 3 | Abre nuestra web en Bluefy con `?inicio=<fecha>&perfil=anderson` | Automático si `bluefy://open?url=` funciona (sin verificar); si no, 1 toque | "Abrir URLs" |
| 4 | Conecta a la cinta y carga el plan del día | Automático si Bluefy recuerda el dispositivo; si no, 1 toque | Web Bluetooth + backend |
| 5 | Entreno guiado: la web cambia velocidad/inclinación según el plan | Automático | Driver FitShow |
| 6 | Terminar en el reloj (o en la web) | Manual (1 toque) | No existe acción "terminar entreno" |
| 7 | Atajo "Termina" → espera 30 s → FC entre inicio y fin (fuente Apple Watch) → POST al servidor | Automático (riesgo: iPhone bloqueado) | Mantener Bluefy en pantalla (Wake Lock) para que no se bloquee; botón de respaldo |
| 8 | Servidor detiene la cinta si sigue andando, une FC + datos de cinta, actualiza rachas/anillos/competencia | Automático | Spring Boot |

Total: **~2 toques** (NFC al llegar, terminar en el reloj). Esposa/tablet: sticker NFC no aplica igual en Android sin app; abre web en Chrome (1–2 toques), sin pasos de Salud.

Pruebas pendientes del usuario: (a) automatización NFC + "Iniciar entrenamiento" arranca en el S7; (b) `bluefy://open?url=https%3A%2F%2Falisenn.github.io%2Fstridefree%2F` abre en Bluefy; (c) disparador "Entreno de Apple Watch → Termina" corre con Bluefy en pantalla.

## 7. Fuentes adicionales
- FTMS spec: https://files.bluetooth.com/download/ftms_v1-0-1
- HealthKit multi-dispositivo: https://developer.apple.com/tutorials/data/documentation/healthkit/building-a-multidevice-workout-app.md
- Health Connect workouts: https://developer.android.com/health-and-fitness/health-connect/experiences/workouts
- Web Bluetooth soporte: https://caniuse.com/web-bluetooth
- Apple Developer Program: https://developer.apple.com/support/compare-memberships
