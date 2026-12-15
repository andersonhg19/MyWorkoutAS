# MyWorkoutAS: motivación y diseño

> Redactado: 2026-12-15. Estado: **PROPUESTA**, pendiente de aprobación.
> Complementa y, donde se indica, propone cambiar §10, §11, §13 y §14 de `plan-maestro.md`.
> Alcance: 2 a 10 personas (familia y amistades), web en tablet, iPhone y Android.

**Cómo leer las marcas**

| Marca | Significa |
|---|---|
| **[V]** | Leído en la fuente primaria, o en su resumen oficial (abstract) |
| **[S]** | Solo visto en resultados de búsqueda o en una fuente secundaria; confirmar antes de apoyarse en ello |
| **[NV]** | No verificado: conocimiento general o dato que hay que medir |
| **[P]** | Propuesta nuestra. Los números son criterio de diseño, no un resultado científico |

Fecha de consulta de todas las URL: 2026-12-15.

---

## 0. Resumen de decisiones

1. **La unidad es la semana, no el día.** Descansar forma parte de cumplir.
2. **MVP con 5 mecánicas**: racha semanal, puntos con tope, tabla de la casa, reto juntos y recordatorio elegido.
3. **Todo tiene tope.** Entrenar más de lo planeado no da puntos. Velocidad, kcal, distancia y pulso nunca puntúan.
4. **La tabla admite varios ganadores.** Quien cumple su propia meta llega a 100.
5. **Cambio al plan maestro**: se reemplaza el marcador de 600 puntos/día y 4.200/semana (§10.4), porque premia pasarse.
6. **Dirección visual "Altimetría"**: el perfil de esfuerzo de cada entreno es la imagen de la app. Azul petróleo, niebla y amarillo señal. El rojo queda reservado para STOP y peligro.
7. **Cuatro pestañas**: Hoy, Planes, Amigos y Perfil. La consola y el resumen van a pantalla completa.
8. **En iPhone hay dos accesos separados**: web en la pantalla de inicio para avisos, Bluefy para controlar la cinta.

---

# PARTE 1. MOTIVACIÓN

## 1. Qué hace Duolingo y qué datos publica

| Mecánica | Cifra publicada | Qué tipo de dato es | Fuente |
|---|---|---|---|
| Racha separada de la meta diaria | +3,3 % de retención al día 14; +1 % de personas activas al día; más de 40 % de aumento en quienes tienen racha de 7 o más días | Resultado del cambio de producto | [Improving the streak](https://blog.duolingo.com/improving-the-streak), 2020-11-19 [V] |
| Racha de 7 días | 2,4 veces más probabilidad de volver al día siguiente | Correlación | Misma fuente [V] |
| Racha de 7 días | 3,6 veces más probabilidad de terminar el curso | Correlación | [How the streak builds habit](https://blog.duolingo.com/how-duolingo-streak-builds-habit), 2022-01-31 [V] |
| Animación de hito | +1,7 puntos porcentuales de personas nuevas activas a los 7 días | Resultado de producto | Misma fuente [V] |
| Hasta 2 protectores | +0,38 % relativo de personas activas al día | Resultado de producto | Misma fuente [V] |
| Racha de amigos (máximo 5) | 22 % más probabilidad de completar la lección; 57 % tiene al menos una amistad | Correlación | [Friend Streak](https://blog.duolingo.com/product-lessons-friend-streak/), 2024-09-20 [V] |
| Tablas y ligas | +17 % de tiempo de aprendizaje; se triplicó el grupo muy activo (1 h/día, 5 días/semana) | Relato del exdirector de producto | [How Duolingo reignited user growth](https://www.lennysnewsletter.com/p/how-duolingo-reignited-user-growth), 2023-02-28 [V] |
| Reglas de liga | 10 ligas, ciclo semanal, emparejamiento por hábitos y zona horaria similares; se retira a quien suma XP ilegítimo | Regla publicada | [Leagues](https://blog.duolingo.com/duolingo-leagues-leaderboards/), 2023-05-03 [V] |
| Recordatorios optimizados | +0,5 % de personas activas al día; +0,4 % de lecciones; +2 % de retención de personas nuevas | Prueba A/B en línea | [Yancey y Settles, KDD 2020](https://research.duolingo.com/papers/yancey.kdd20.pdf) [V] |
| Widget | La mitad de quienes lo usan tiene racha de 6 meses o más | Correlación con fuerte autoselección | [Widget](https://blog.duolingo.com/widget-feature), 2023-08-29 [V] |
| Misiones con amigos | No encontramos una cifra oficial de efecto | Solo descripción | [Friends Quests](https://blog.duolingo.com/friends-quests/) [S] |
| Experimentos de rachas | Más de 600. Atar la racha al XP confundía; "Me comprometo con mi meta" funcionó mejor que "Continuar" | Entrevista | [Behind the product](https://www.lennysnewsletter.com/p/behind-the-product-duolingo-streaks), 2024-12-15 [V] |

### 1.1 Lectura crítica

- **No suman.** "2,4 veces", "3,6 veces" y "22 %" comparan personas que ya eran distintas. No prueban causa.
- **Los efectos causales son pequeños** (entre 0,38 % y 3,3 %). Rinden con millones de personas; con 10 no los notaremos ni podremos medirlos.
- **Lo transferible es el diseño**: una regla de una frase, un protector automático y un compromiso elegido.
- **Lo que no copiamos**: el búho que entra en pánico al acercarse la medianoche, las monedas para recuperar la racha y el ascenso o descenso de liga. Una lección extra no lesiona; correr con dolor sí puede hacerlo.

Las críticas también están documentadas. Una columnista cuenta que acortaba lecciones solo para salvar la racha
([Android Authority](https://www.androidauthority.com/reasons-give-up-duolingo-streak-3543009)) y otra persona describe como
liberador perder una racha de 1.200 días ([PCWorld](https://www.pcworld.com/article/2924235/why-i-fell-out-of-love-with-duolingo.html)) [S].

## 2. Evidencia en ejercicio

| Pregunta | Resultado | Fuente |
|---|---|---|
| ¿Funciona la gamificación? | Efecto pequeño a mediano: g = 0,42 (IC 95 %: 0,14 a 0,69), 16 estudios y 2.407 participantes | [Mazeas et al., JMIR](https://www.jmir.org/2022/1/e26779/), 2022-01-04 [V] |
| ¿Y frente a otro programa activo sin juego? | Menor: g = 0,23 (0,05 a 0,41) | Misma fuente [V] |
| ¿Cuánto en pasos? | +1.610 pasos/día (372 a 2.847); intervalo muy ancho | Misma fuente [S] |
| ¿Dura al retirarla? | Se debilita: g = 0,15 (0,07 a 0,23), unas 14 semanas después | Misma fuente [S] |
| ¿Y en personas con enfermedad cardiovascular? | g = 0,32 a corto plazo y 0,20 unos 2,5 meses después, 6 ensayos | [Metaanálisis 2025](https://pubmed.ncbi.nlm.nih.gov/39854099/) [S] |

### 2.1 STEP UP: el ensayo más parecido a lo que queremos

602 personas adultas con IMC de 25 o más, 24 semanas de juego y 12 de seguimiento
([Patel et al., JAMA Internal Medicine](https://pmc.ncbi.nlm.nih.gov/articles/PMC6735420), 2019) [V].

| Grupo | Pasos/día frente a control, durante el juego | Tras retirarlo |
|---|---|---|
| Apoyo de una persona cercana | +689 (267 a 977) | +428 (19 a 837), P = 0,04 |
| Colaboración, equipos de 3 | +637 (258 a 1.017) | +126, sin diferencia significativa |
| Competencia, grupos de 3 | +920 (513 a 1.328) | +569 (142 a 996) |

- El resumen del estudio solo considera sostenido el efecto de **competencia**.
- No hubo diferencias significativas **entre** los tres grupos de juego. "La competencia gana" es una lectura demasiado fuerte.
- El diseño usaba puntos semanales que se **pierden** (70 el lunes, −10 por día fallado), niveles y reinicio semanal.
- Casi todo el grupo tenía estudios universitarios, trabajaba en una consultora y competía con desconocidos. Una familia es otro contexto.
- **Decisión**: copiamos el reinicio semanal y los grupos pequeños. No copiamos la pérdida de puntos.

### 2.2 Tablas y apoyo social

| Hallazgo | Qué implica | Fuente |
|---|---|---|
| Las tablas de Fitbit se asociaron con +370 pasos/día, pero con efectos opuestos: +1.300 en personas sedentarias y **−630 en las muy activas**, sobre todo en tablas pequeñas | Una tabla pequeña puede frenar a la persona más activa. Necesita metas propias, no solo el puesto | [Hydari et al., Management Science](https://arxiv.org/abs/2301.02767), 2022-12-19, observacional [V] |
| La posición en la tabla cambia cómo te ves, pero no hubo diferencia directa clara en la motivación (P = 0,28), con respuestas muy variadas | No suponer que el último lugar motiva, ni que siempre hunde | [Harsora et al., JMIR](https://www.jmir.org/2026/1/e85823), 2026-12-03, encuesta con 1.510 personas [V] |
| Grupos de 6 con comparación asistieron 90 % más que los grupos sin comparación | La comparación puede ayudar; el "apoyo" por sí solo no bastó | [Zhang et al.](https://pmc.ncbi.nlm.nih.gov/articles/PMC5008041/), 2016-08-08, 790 estudiantes [V] |
| En 1,1 millones de corredores, la persona menos activa influye en la más activa, no al revés | Mostrar los avances de quien empieza también mueve a quien corre mucho | [Aral y Nicolaides, Nature Communications](https://www.nature.com/articles/ncomms14753), 2017-04-18 [V] |
| Efecto Köhler: entrenar con alguien algo más capaz puede aumentar la persistencia | Las cifras de las fuentes secundarias se contradicen; no las usamos | [Revisión](https://pmc.ncbi.nlm.nih.gov/articles/PMC4991586) [S] |

### 2.3 Planes concretos, margen y regreso

| Hallazgo | Decisión | Fuente |
|---|---|---|
| **Intención de implementación** ("si pasa X, haré Y"): efecto 0,31 al terminar y 0,24 en el seguimiento, 26 estudios. Mejora si se planean los obstáculos | El recordatorio se ata a un momento que elige la persona e incluye un plan B | [Bélanger-Gravel et al.](https://www.mcmasteroptimalaging.org/full-article/he/meta-analytic-review-effect-implementation-intentions-physical-activity-25322), 2013 [S] |
| **Reserva de emergencia**: en un ensayo de pasos, la persistencia tras fallar fue 55 % con reserva semanal y 37 % con meta rígida | Comodín limitado y visible | [Sharif y Shu, UCLA](https://anderson-review.ucla.edu/emergency-reserves/), sin fecha visible en la búsqueda [S] |
| **Racha rota**: verla rota reduce el interés posterior; poder repararla atenúa el daño; culparse lo agrava | Semana de regreso y lenguaje sin culpa | [Silverman y Barasch, JCR](https://www.insead.edu/faculty-research/publications/journal-articles/or-track-how-broken-streaks-affect-consumer), 2023 [V] |
| **Megaestudio de gimnasios**: 61.293 personas y 54 programas. El mejor premiaba **volver** tras faltar. Solo 8 % dejó un efecto medible después de 4 semanas | Celebrar el regreso. No prometer hábitos permanentes | [Milkman et al., Nature](https://www.nature.com/articles/s41586-021-04128-4), 2021-12-08 [V] |

### 2.4 Carga y lesión

- La OMS recomienda 150 a 300 min semanales moderados, o 75 a 150 vigorosos, y empezar poco a poco si se parte de cero
  ([OMS](https://www.who.int/news/item/25-11-2020-every-move-counts-towards-better-health-says-who), 2020-11-25) [S].
- En 5.205 corredores, una sesión **más de 10 % más larga** que la mayor de los últimos 30 días se asoció con más lesiones:
  riesgo relativo 1,64 entre 10 y 30 %, 1,52 entre 30 y 100 %, y 2,28 por encima de 100 %
  ([BJSM](https://pmc.ncbi.nlm.nih.gov/articles/PMC12421110), 2025-08-26) [V, la última cifra S].
- Ese estudio es observacional y usa datos de Garmin. No sabemos si aplica igual a caminar o a una cinta. Lo usamos como **aviso**, no como bloqueo.

## 3. Qué hacen otras apps

| App | Patrón útil | Queja o límite | Fuente |
|---|---|---|---|
| **Apple Fitness** | Anillos; pausa de hasta 90 días desde watchOS 11 | Hasta entonces, un solo día perdido rompía la racha | [Apple](https://support.apple.com/en-us/guide/watch/apd9c3cfe913/11/watchos), [9to5Mac](https://9to5mac.com/2024/07/16/close-your-ringsbut-in-watchos-11-its-okay-if-you-dont/) 2024-07-16 [S] |
| **Apple, competencias** | 7 días; 1 punto por cada 1 % de anillo, hasta 600/día | Bajar la meta propia infla los puntos | [Apple](https://support.apple.com/en-al/guide/watch/apd68a69f5c7), [queja](https://discussions.apple.com/thread/8558212) [S] |
| **Strava** | Racha **semanal**, lunes a domingo; basta una actividad de 60 s; cuenta el día en que empezó | No se pueden apagar los avisos de racha | [Strava](https://support.strava.com/en-us/articles/15401580-streaks-on-strava), 2026-09-17 [V] |
| **Peloton** | Rachas diarias y semanales, insignias | Lo hecho en otras apps aparece en el calendario, pero no cuenta para la racha | [Peloton](https://www.onepeloton.com/blog/secret-to-workout-streaks) [S] |
| **Zwift** | Racha semanal; protector automático cada 12 semanas, máximo 2 | Errores en el XP de racha con actividades al aire libre | [Zwift Insider](https://zwiftinsider.com/week-streaks), act. 2026-10-01 [V]; [foro](https://forums.zwift.com/t/not-getting-streak-xp/652111) [S] |
| **Fitbit** | Retos entre amistades; puntuación de preparación diaria | Quitó retos y aventuras el 2023-03-27; el hilo de protesta superó 1.500 comentarios | [9to5Google](https://9to5google.com/2023/03/27/fitbit-challenges-groups-removed/) [S] |
| **Garmin** | Insignias, retos, preparación para entrenar | Sospechas de trampa en pasos; insignias que no llegan; retos que ignoran la edad | [Trampas](https://forums.garmin.com/apps-software/mobile-apps-web/f/garmin-connect-web/129596/step-goal-cheater), [equidad](https://forums.garmin.com/apps-software/mobile-apps-web/f/garmin-connect-web/426533/weekly-steps-challenge-rules-aren-t-fair/1995523) [S] |
| **Gentler Streak** | El descanso mantiene la racha; compara con tu propio historial | Reseñas critican el muro de pago | [Apple Design Awards 2024](https://developer.apple.com/design/awards/2024/) [V]; [App Store](https://apps.apple.com/us/app/gentler-streak-fitness-tracker/id1576857102) [S] |
| **Streaks** | Hasta 24 hábitos y lectura automática de Salud | La página consultada no explica los días de descanso | [App Store](https://apps.apple.com/us/app/streaks/id963034692) [S] |

**Cuatro lecciones**: una racha semanal no necesita excusas; las metas propias deben congelarse; un reto que desaparece duele;
los errores de conteo destruyen la confianza más rápido que cualquier insignia la construye.

## 4. Diseño para nosotros

### 4.1 Las 5 mecánicas del MVP

| # | Mecánica | Frase que ve la persona |
|---|---|---|
| M1 | **Racha semanal** con comodín, pausa y regreso | "Cumple tus días de la semana. Los demás son de descanso." |
| M2 | **Puntos con tope**, 0 a 100 por semana | "Tu semana vale 100. No hay puntos extra por pasarte." |
| M3 | **Tabla de la casa** | "Cada quien contra su propia meta." |
| M4 | **Reto juntos**, uno por semana | "Entre todos, 10 días activos." |
| M5 | **Recordatorio elegido** | "Después de cenar, camino 20 minutos." |

La celebración es la respuesta visual de M1 y M4, no una mecánica aparte.

**Después del MVP**, en este orden y de una en una: reacciones, racha de pareja, retos entre amistades, misiones, niveles.
Cada una entra solo si la anterior se usa durante 4 semanas.

### 4.2 Definiciones exactas [P]

| Concepto | Regla |
|---|---|
| **Minuto activo** | 60 s con la cinta a 1,0 km/h o más, según el valor leído de la máquina. Las pausas no cuentan |
| **Día activo** | 10 minutos activos o más en el día, sumando sesiones |
| **Semana** | Lunes 00:00 a domingo 23:59, en la zona horaria del grupo |
| **N, meta de días** | 3 por defecto. Se elige entre 2 y 5. El máximo deja dos días libres |
| **M, meta de minutos** | Al empezar, `20 × N`. Después, la fórmula de abajo |
| **Semana cumplida** | Días activos ≥ N. Los minutos no rompen la racha |
| **Congelación** | N y M quedan fijos el lunes a las 00:00. Los cambios rigen el lunes siguiente |

**Actualización de M** cada lunes, si hay 4 semanas sin pausa:

```
base  = mediana de minutos activos de las últimas 4 semanas sin pausa
subida = limitar(10 % de M anterior, entre 5 y 15 minutos)
techo = mínimo(M anterior + subida ; 40 × N ; 150)
piso  = máximo(10 × N ; M anterior × 0,80)
M     = base limitada entre piso y techo, redondeada a 5 hacia abajo, nunca menor que 10 × N
```

- La persona puede rechazar una subida. La app no sube M dos semanas seguidas.
- El tope de `40 × N` permite llegar a 100 con sesiones normales, sin días de paliza.
- Si la persona cambia N, M se ajusta ese lunes para quedar entre `10 × N` y `40 × N`.
- 150 es el tope de lo que **puntúa**, no un límite médico.
- Tras una pausa por lesión, la regla de regreso (§4.9) manda sobre el piso.

### 4.3 M1: racha semanal

**Cierre**: provisional el lunes a las 00:00, definitivo el lunes a las 12:00. Se evalúa en este orden:

1. Días activos ≥ N: la racha suma 1.
2. La semana tuvo al menos 1 día en pausa: queda **neutra**. No suma ni rompe.
3. Hay un comodín: se usa solo y la semana queda neutra.
4. Nada de lo anterior: la racha entra **en regreso**.

| Elemento | Regla |
|---|---|
| **Comodín** | Se empieza con 1. Se gana otro cada 4 semanas cumplidas. Máximo 2. No se compra ni se regala |
| **Regreso** | Si la semana siguiente se cumple la meta normal, la racha se recupera y suma 1. No exige entrenar más. Disponible una vez cada 12 semanas; si no está disponible, la racha se archiva directamente |
| **Fin de racha** | Si tampoco se cumple, la racha se archiva. Se muestra "Tu mejor racha: 14 semanas" y la nueva empieza con la próxima semana cumplida |
| **Pausa** | De 1 a 90 días. Puede empezar hasta 7 días atrás. El motivo es opcional y privado. Se termina cuando la persona quiera |
| **Cumplir durante una pausa** | Suma. La pausa protege, no castiga |

Textos:
- Comodín: "Usamos un comodín. Tu racha de 8 semanas sigue."
- Regreso: "Esta semana puedes retomar tu racha de 8. Con tu meta de siempre basta."
- Fin: "Cumpliste 8 semanas. Empezamos otra cuando quieras."

**Cambio a §10.3**: el comodín deja de ser mensual y pasa a ganarse cada 4 semanas cumplidas, con máximo 2.

### 4.4 M2: puntos con tope

```
puntos = redondear( 70 × mínimo(días activos, N) / N
                  + 30 × mínimo(minutos que cuentan, M) / M )
```

- Cada día cuentan como máximo **60 minutos**.
- Se redondea una sola vez, al final; 0,5 sube.
- No hay puntos por velocidad, kcal, distancia, desnivel, pulso, peso ni hora del día.

| Caso | N | M | Días | Minutos | Puntos |
|---|---:|---:|---:|---:|---:|
| Empieza y cumple | 2 | 40 | 2 | 40 | 100 |
| Se queda a un día | 3 | 60 | 2 | 45 | 69 |
| Cumple justo | 3 | 60 | 3 | 60 | 100 |
| Entrena 7 días | 3 | 60 | 7 | 420 | **100** |
| Dos días muy largos: 180 min, cuentan 120 | 4 | 150 | 2 | 120 | 59 |
| Muchos días cortos | 4 | 150 | 4 | 120 | 94 |

La constancia pesa más que la paliza del domingo.

### 4.5 M3: tabla de la casa, de 2 a 10 personas

- Una sola tabla. Sin divisiones, ascensos ni descensos: con 10 personas, una división de 3 sería ruido.
- Muestra nombre, puntos y días cumplidos (`2 de 3`). No muestra peso, kcal, pulso, velocidad, minutos ni motivo de pausa.
- **100 es meta, no primer puesto.** Todas las personas con 100 ganan la semana.
- **Empate**: mismo lugar, orden alfabético y sin desempate. Con 100, 100 y 77, los lugares son 1, 1 y 3.
- La persona en pausa aparece al final como "En pausa", sin puntos ni lugar.
- Quien llega a mitad de semana aparece como "Primera semana", sin lugar.
- Con una sola persona activa, la tabla se oculta y se muestra "Tus últimas 4 semanas".
- Se puede salir de la tabla sin perder la racha ni el reto juntos.
- No se envía un aviso cuando alguien te supera.

**Por qué así**: conserva algo de comparación, que ayudó en STEP UP, y reduce el daño posible de una tabla pequeña. No hay
evidencia directa de que esta fórmula concreta funcione. La revisaremos a las 8 semanas.

### 4.6 M4: reto juntos

```
meta   = redondear hacia arriba( 0,80 × suma de N de las personas sin pausa )
avance = suma de mínimo(días activos de cada persona, su N)
```

| Grupo | Suma de N | Meta |
|---|---:|---:|
| 2 personas (3 + 3) | 6 | 5 |
| 4 personas (3 + 3 + 2 + 4) | 12 | 10 |
| 10 personas con 3 | 30 | 24 |

- Nadie puede aportar más que su N, así que la persona más fuerte no carga con el grupo ni gana por excederse.
- Participan 2 o más personas sin pausa. Si no las hay, no hay reto.
- Si alguien pausa a mitad de semana, la meta se recalcula y **solo puede bajar**.
- Al no lograrlo: "Sumamos 8 de 10 días. El lunes hay otro." Nunca se dice quién faltó.
- Al lograrlo, todo el grupo recibe la misma silueta de la semana.

### 4.7 M5: recordatorio elegido

Se configura con tres respuestas: **cuándo** ("después de cenar"), **qué** ("20 minutos, caminar suave") y **plan B**
("si llego tarde, 10 minutos"). La hora se guarda aparte porque la web no puede detectar que la persona terminó de cenar.

| Regla | Valor |
|---|---|
| Estado inicial | Apagado. Se ofrece después de la **primera sesión**, no al registrarse |
| Máximo | 1 aviso al día y N a la semana |
| Horario silencioso | 21:00 a 08:00 en la hora de la persona. Si elige una hora ahí, se confirma una vez |
| No se envía si | Ya hubo un día activo hoy, la semana está cumplida, hay pausa o hay una sesión en curso |
| Se apaga solo | Tras 4 avisos seguidos sin sesión en las 3 horas siguientes. La app pregunta: "¿Cambiamos la hora?" |
| Caducidad | 60 minutos (`TTL: 3600`) |
| Aviso social | Solo "Lo logramos: 10 días juntos", una vez por semana y si se activó |

Texto: **"Tu caminata de 20 min"** / "Si hoy no va, también cuenta descansar."
No decimos "tu racha está en peligro" ni incluimos pulso, peso o lesiones en la pantalla bloqueada.

#### Avisos en iPhone sin app nativa

| Requisito | Estado |
|---|---|
| iOS/iPadOS **16.4 o posterior** | [WebKit](https://webkit.org/blog/13878/web-push-for-web-apps-on-ios-and-ipados/), 2023-02-16 [V] |
| La persona debe **añadir la web a la pantalla de inicio**; una pestaña no basta | Misma fuente [V] |
| Manifest con `display: standalone` o `fullscreen` | Misma fuente [V] |
| Permiso pedido al tocar un botón | Misma fuente [V] |
| HTTPS, service worker y claves VAPID estables. No hace falta cuenta Apple Developer | [Apple](https://developer.apple.com/documentation/usernotifications/sending-web-push-notifications-in-web-apps-and-browsers) [V] |
| El servidor debe poder salir a `https://*.push.apple.com` | Misma fuente [V] |
| Carga máxima de 4 KB; `410` significa suscripción vencida y se borra | Misma fuente [V] |
| Todo aviso debe ser visible. Los silenciosos pueden anular el permiso | Misma fuente [V] |
| Desde iOS 18.4, Declarative Web Push permite avisos sin service worker | [WebKit](https://webkit.org/blog/16535/meet-declarative-web-push/), 2025-03-27 [V] |

**Consecuencias para este proyecto**

1. Safari en iOS no ofrece Web Bluetooth ([Can I use](https://caniuse.com/web-bluetooth)) [S]. La web de inicio sirve para Hoy, Amigos y avisos; **Bluefy** sirve para controlar la cinta.
2. Es probable que haya que iniciar sesión por separado en cada una, porque no comparten almacenamiento [NV]. Hay que probarlo en un iPhone.
3. El aviso puede llegar sin Tailscale activo, pero al tocarlo no abrirá la web `*.ts.net`. El texto debe servir por sí solo.
4. En Android, Chrome usa Web Push estándar. Hay que probar que el ahorro de batería del Samsung A56 no retrase los avisos [NV].
5. Una web no puede poner un widget en la pantalla de inicio del iPhone [NV]. No usaremos el globo numérico del icono para presionar.
6. **Plan B**: evento repetido en el calendario (`.ics`) o una automatización de Atajos.

**Límite de acceso**: el plan Personal gratuito de Tailscale admite **6 usuarios** ([precios](https://tailscale.com/pricing)) [V].
Para llegar a 10 hay que probar el uso compartido de nodos o elegir otra entrada. Además, Tailscale se instala en cada
dispositivo, lo que contradice "nada instalado" para las amistades.

### 4.8 Después del MVP

| Orden | Mecánica | Regla propuesta |
|---|---|---|
| D1 | **Reacciones** | 4 fijas: Bien hecho, Qué subida, Buen regreso, A descansar. Una por persona y sesión. Sin comentarios ni contador público. Se agrupan en un aviso al día como máximo |
| D2 | **Racha de pareja** | Invitación aceptada por ambas personas. Hasta 3 por persona. Suma si cada una cumple **su** semana. La pausa o el comodín de una la dejan neutra. Salir no avisa con reproche |
| D3 | **Reto entre amistades** | 2 a 10 personas, 3 a 7 días, con aceptación. Solo "días activos" o "% de mi meta", máximo 100 %. Empate compartido. Máximo 1 a la vez |
| D4 | **Misión semanal** | Se elige 1 de 3: "prueba un plan", "camina con alguien" o "haz tu sesión suave". Sin puntos para la tabla |
| D5 | **Misión diaria** | Solo en días planeados. En los demás dice "Hoy toca descansar" y ya está cumplida |
| D6 | **Niveles** | Por semanas cumplidas en total: Valle 1, Ladera 4, Collado 8, Cresta 13, Cima 26, Cordillera 52. Nunca se pierden ni dan ventaja |

No habrá ligas con descenso, cofres, monedas, sorteos, cuentas regresivas, XP doble ni ranking de kcal o de peso.

### 4.9 Cuidado: descanso, carga y lesión

| Situación | Qué hace la app |
|---|---|
| Ya cumplió N | "Semana cumplida. Lo que sigue es por gusto." Deja de recordar |
| 3 días seguidos con carrera | Sugiere descanso o caminata suave. No bloquea |
| Sesión de carrera más de 10 % más larga que la mayor de 30 días, con 4 sesiones previas o más | Antes de empezar: "Es más larga que tus últimas. ¿La dejamos en 22 min?" Opciones: "Acortar" y "Seguir así" |
| Más de 60 min en el día | Sigue registrando. Los puntos ya no suben y el resumen no lo celebra |
| Al terminar | Pregunta opcional: "¿Cómo te sentó?" Bien, Cansancio o Dolor |
| Marca **Dolor** | Ofrece pausa de 3, 7 o 14 días. No sugiere otra sesión ese día. Solo lo ve la persona |
| Vuelve tras 14 días o más de pausa por lesión | Durante 2 semanas, N = 2 y M = 50 % de la anterior, con mínimo 20. Propone caminar |
| Dolor en el pecho, mareo o falta de aire inusual | "Detente. Si no pasa o es intenso, busca atención médica de urgencia." No intenta diagnosticar |

El aviso fijo de ayuda dirá: "La app no sustituye el consejo médico."

### 4.10 Anti-trampas sin convertir la casa en un tribunal

1. Los puntos salen de los datos **leídos de la cinta**, nunca de lo que se pidió.
2. N y M se congelan el lunes. Esto cierra el truco de bajar la meta.
3. Dos sesiones solapadas de la misma persona se cuentan una vez, por unión de intervalos. Las manuales se suman aparte: solo se conoce su día, no su hora.
4. Una cinta no puede tener dos personas a la vez. Para cambiar, se cierra la sesión o se reasigna.
5. Una sesión manual vale para la racha y lleva la etiqueta "manual". No vale para la tabla ni para el reto.
6. Una sesión de más de 4 h, o con velocidad fuera del rango de la máquina, queda "por revisar" para la persona que la hizo.
7. Si la cinta informa pasos y marca cero durante 2 minutos con la banda en marcha, se pregunta "¿Sigues ahí?" y se deja de contar. Depende de que la Centurfit envíe pasos [NV].
8. La falta de pulso no es sospechosa.
9. Las correcciones quedan en un historial visible para esa persona. Nunca se acusa en público.

### 4.11 Casos borde

| Caso | Regla |
|---|---|
| **Sesión que cruza medianoche** | Toda la sesión pertenece al día en que empezó. Domingo 23:50 a lunes 00:20 cuenta para el domingo |
| **Cambio de zona horaria de una persona** | La semana y la tabla usan la zona del grupo. Los recordatorios usan la de la persona |
| **Cambio de zona del grupo** | Rige el lunes siguiente. Cada sesión guarda su día local ya calculado y el pasado no se mueve |
| **Horario de verano** | Se calcula con zona IANA, no con 168 horas fijas. La semana puede durar 167 o 169 h |
| **Persona nueva a mitad de semana** | `N temporal = máximo(1, redondear hacia arriba(días que quedan × N / 7))`, contando hoy. Con N = 3: lunes 3, jueves 2, domingo 1. Si cumple, es su semana 1. Si no, no gasta comodín |
| **Puntos de la primera semana** | No se muestran puntos ni lugar. Sus días no entran en el reto hasta el lunes. Quien llega un lunes empieza una semana normal |
| **Lesión avisada tarde** | La pausa admite hasta 7 días atrás. Se recalcula la racha y se devuelve el comodín usado |
| **Sesión subida sin conexión** | Antes del lunes a las 12:00 entra en todo. Después, y hasta 7 días, corrige racha y puntos propios. El reto puede pasar a logrado. Nadie pierde algo ya celebrado |
| **Empate** | Se comparte el lugar, sin desempate |
| **Todas las personas en pausa** | Sin tabla ni reto. La pantalla dice "La casa está descansando" |
| **Persona que sale del grupo** | Desaparece de la semana actual, la meta del reto baja y su historial personal sigue siendo suyo |
| **Sesión reasignada** | Se recalculan ambas personas. Plazo de 7 días y PIN de quien la recibe |
| **Reloj del dispositivo mal puesto** | Se usa la hora del servidor. Sin conexión, se corrige con el desfase medido al volver |
| **Semana bajo mantenimiento** | Si el servidor falla más de 24 h en la semana, queda neutra para quien no haya cumplido |

### 4.12 Celebraciones

| Momento | Respuesta |
|---|---|
| Fin de sesión | Se dibuja la silueta del entreno en 900 ms. Sin confeti |
| Semana cumplida | El pico de hoy se une a la cordillera de la semana en 1.600 ms. Una vez |
| Reto juntos | Las siluetas del grupo aparecen como capas de una misma sierra |
| 4, 12, 26 y 52 semanas | Lámina para guardar o compartir, sin datos de salud |
| Regreso tras fallar | Mismo nivel de celebración que la semana cumplida |

Nunca se celebra con la banda en movimiento. Todo se puede saltar con un toque y el sonido viene apagado.

### 4.13 Cómo sabremos si sirve

Con 10 personas no hay pruebas A/B útiles. A las 8 semanas miramos, sin exponer a nadie:
- Semanas cumplidas por persona, comparadas con sus primeras 2 semanas.
- Regresos tras una semana fallada.
- Personas que apagaron avisos o salieron de la tabla.
- Días con "Dolor". **Si suben, se quita presión antes de añadir mecánicas.**
- Una pregunta: "¿La app te anima o te presiona?" Si 2 personas responden que presiona, se revisa M3.

### 4.14 Efecto en el modelo de datos

| Tabla de §13 | Cambio |
|---|---|
| `mwas_meta` | Añadir `dias_semana`, `minutos_semana` y `vigente_desde` (siempre lunes) |
| `mwas_racha` | Estado `activa`, `en_regreso`, `archivada`; longitud, mejor marca, último regreso |
| `mwas_comodin` | Semana en que se ganó, semana en que se usó y devolución |
| `mwas_resumen_diario` | `dia_local`, `zona`, `minutos_activos` y `minutos_que_cuentan` |
| `mwas_puntaje_diario` | Reemplazar por `mwas_resultado_semanal`: puntos 0 a 100, estado provisional o definitivo, versión de reglas |
| `mwas_meta_cooperativa` | Meta y avance en **días activos**, no en km |
| Nuevas | `mwas_pausa`, `mwas_recordatorio`, `mwas_suscripcion_push` |

Los puntos se **recalculan** desde las sesiones. No se guardan como sumas sueltas. La versión de reglas evita cambiar semanas pasadas.

---

# PARTE 2. DISEÑO

## 5. Referencias visuales 2024-2026

| Referencia | Reconocimiento | Qué tomamos |
|---|---|---|
| **Gentler Streak** | Ganadora, Impacto Social, [ADA 2024](https://developer.apple.com/design/awards/2024/) [V] | Lenguaje visual discreto; progreso frente a tu historia, no comparación dura |
| **The Outsiders: Athlete Tracker** | Finalista, Interacción, [ADA 2026](https://developer.apple.com/design/awards/) [V] | Equilibrio entre intensidad y recuperación; carga y descanso en una visualización |
| **Tide Guide** | Ganadora, Visuales, [ADA 2026](https://developer.apple.com/design/awards/) [V] | Un gráfico a pantalla completa puede **ser** la identidad. No es de fitness |
| **Moonlitt** | Ganadora, Interacción, [ADA 2026](https://developer.apple.com/design/awards/) [V] | Una utilidad simple, centrada en un solo objeto. No es de fitness |
| **Train Fitness** | Finalista, Inclusividad, [ADA 2025](https://www.apple.com/newsroom/2025/06/apple-unveils-winners-and-finalists-of-the-2025-apple-design-awards/) [V] | Solo confirmamos el reconocimiento; Apple no comenta allí su diseño |
| **Watch Duty** | Ganadora, Impacto Social, [ADA 2025](https://www.apple.com/newsroom/2025/06/apple-unveils-winners-and-finalists-of-the-2025-apple-design-awards/) [V] | Recordatorio de que, en seguridad, la claridad vale más que el adorno |

No encontramos una app de entrenamiento físico entre los ganadores de Google Play 2025 revisados
([Google](https://blog.google/products/google-play/best-apps-games-2025/), 2025-11) [S]. No pudimos confirmar premios de la App Store para Runna, Strava o Ladder.

## 6. Dirección visual: "Altimetría"

**Idea.** Cada entreno deja un perfil, como el de una etapa de montaña. La semana es una cordillera de siete tramos y el reto
juntos es una sierra hecha con las siluetas de todo el grupo. Un día de descanso es un valle: **parte del paisaje, no un hueco**.

**Personalidad.** Señal de sendero y lámina de ruta: formas planas, números grandes, color con función y una sola línea protagonista.

**Regla de verdad.** La altura de la silueta es el **esfuerzo ACSM** (combina velocidad e inclinación), no metros reales. Así
una caminata plana también tiene forma. El gráfico lleva el rótulo "Perfil de esfuerzo" y el desnivel real aparece aparte.

**Lo que no haremos**: degradados decorativos, vidrio esmerilado, sombras difusas, tarjetas dentro de tarjetas, emojis como
iconos, mascotas tristes, anillos copiados de Apple ni fotos de gimnasio.

**Cambio propuesto a §10.2**: en Hoy, la cordillera semanal reemplaza a los tres anillos diarios. Minutos, distancia y desnivel
quedan en el resumen y el historial. Si se quieren conservar los anillos (R4), recomendamos **uno**, el de minutos de hoy.

### 6.1 Color

| Token | Claro | Oscuro | Uso |
|---|---|---|---|
| `fondo` | `#E9F0F3` | `#0D1E26` | Lienzo |
| `superficie` | `#FFFFFF` | `#162C36` | Paneles |
| `hundido` | `#D7E2E7` | `#213C48` | Pistas, campos, valles |
| `linea` | `#6B818C` | `#6C8793` | Bordes con función |
| `tinta` | `#10262F` | `#F1F6F8` | Texto principal |
| `tinta-2` | `#455C67` | `#A9BEC8` | Texto secundario |
| `accion` | `#0B5E73` | `#FFC234` | Botón principal, enlace, foco |
| `sobre-accion` | `#FFFFFF` | `#10262F` | Texto del botón principal |
| `senal` | `#FFC234` | `#FFC234` | Pico de hoy y logro. Solo relleno, con texto o borde oscuro |
| `caminar` | `#1F6FA8` | `#6CB8EE` | Fase |
| `correr` | `#B4480F` | `#FF9A5C` | Fase |
| `recuperar` | `#25754F` | `#6FD3A2` | Fase y éxito |
| `aviso` | `#855700` | `#FFD37A` | Atención no urgente |
| `stop` | `#C4161C` | `#C4161C` | **Solo** STOP y peligro |
| `sobre-stop` | `#FFFFFF` | `#FFFFFF` | Texto y borde de STOP |

**Contraste calculado** con la fórmula de luminancia relativa de WCAG. Mínimos AA: 4,5 para texto; 3 para texto grande y gráficos.

| Par | Claro: fondo / superficie / hundido | Oscuro: fondo / superficie / hundido |
|---|---|---|
| `tinta` | 13,60 / 15,67 / 11,88 | 15,66 / 13,32 / 10,68 |
| `tinta-2` | 6,12 / 7,05 / 5,34 | 8,84 / 7,52 / 6,03 |
| `accion` | 6,37 / 7,34 / 5,56 | 10,58 / 8,99 / 7,21 |
| `caminar` | 4,68 / 5,39 / **4,09** | 7,90 / 6,72 / 5,39 |
| `correr` | 4,70 / 5,42 / **4,11** | 8,15 / 6,93 / 5,56 |
| `recuperar` | 4,88 / 5,62 / **4,26** | 9,36 / 7,95 / 6,38 |
| `aviso` | 5,42 / 6,25 / 4,74 | 12,07 / 10,26 / 8,23 |
| `linea` | 3,54 / 4,08 / 3,10 | 4,49 / 3,82 / 3,06 |
| `stop` como relleno | 5,24 / 6,04 / 4,58 | **2,83 / 2,40 / 1,93** |

| Texto sobre relleno | Contraste |
|---|---:|
| Blanco sobre `stop` | 6,04 |
| `#10262F` sobre `senal` | 9,71 |
| Blanco sobre `accion` claro | 7,34 |

Reglas derivadas:
- En claro, los colores de fase **no** se usan como texto normal sobre `hundido`.
- `senal` sobre claro solo da entre 1,22 y 1,61. Nunca es texto, línea ni icono suelto.
- En oscuro, STOP lleva siempre **borde blanco de 3 px** (17,06 sobre el fondo), porque su relleno no llega a 3:1.
- Los tres colores de fase tienen casi la misma luminosidad. **La fase siempre lleva palabra e icono**, y en la silueta, una trama distinta.
- La consola empieza en oscuro. El resto sigue al sistema. Ambos temas se pueden fijar a mano.

### 6.2 Tipografía

**Archivo**, licencia libre SIL OFL 1.1 ([repositorio](https://github.com/Omnibus-Type/Archivo)) [V]. Revisamos el archivo:
tiene cifras tabulares (`tnum`) y cero con barra (`zero`), y cubre el español. Una sola familia para todo.

| Archivo servido | Contenido | Peso medido |
|---|---|---:|
| `archivo-texto.woff2` | Ancho 100, peso variable 400 a 800, latín | 26,7 KB |
| `archivo-cifras.woff2` | Ancho 75, peso 700, solo cifras y signos | 2,0 KB |

Dos archivos en lugar del variable completo: es más ligero y evita depender de los ejes variables en React Native Web.
Alternativa del sistema: `system-ui, sans-serif`.

| Estilo | Tablet, consola | Teléfono, consola | Resto de la app |
|---|---|---|---|
| Cifra principal | 160/160, cifras 700 | 112/112 | 64/64 |
| Cifra secundaria | 96/96 | 64/64 | 40/44 |
| Rótulo de métrica | 32/36, peso 600 | 24/28 | 14/20 |
| Título | 32/40, peso 700 | 24/32 | 28/34 |
| Texto | 24/32, peso 500 | 18/26 | 17/26 |
| Nota | 24/32 | 16/22 | 14/20 |

Todas las cifras que cambian usan `fontVariant: ['tabular-nums']`. La unidad va más pequeña y separada: `6.5 km/h`.
El separador decimal sigue la configuración regional. Nada de mayúsculas sostenidas, salvo **STOP**.

### 6.3 Espacio, forma e iconos

| Token | Valor |
|---|---|
| Espaciado | 4, 8, 12, 16, 24, 32, 48, 64 |
| Margen de pantalla | 16 en teléfono; 24 en tablet |
| Radio | 4 en barras y silueta; 12 en controles; 20 en paneles. Nada de píldoras, salvo el estado de conexión |
| Borde | 1 px; 2 px en selección; 3 px en foco y en STOP |
| Sombra | Ninguna. La jerarquía sale del color de superficie |
| Toque | 48 mínimo; 72 en consola de teléfono; 80 en tablet; STOP 88 y 112 |
| Separación en consola | 16 entre controles |
| Iconos | [Lucide](https://github.com/lucide-icons/lucide), licencia ISC [V]. Trazo 2 px; 24 en app y 40 en consola. Importados uno a uno, máximo 24 |

### 6.4 Movimiento

| Token | Valor | Uso |
|---|---|---|
| `toque` | 80 ms, lineal | Botón presionado |
| `cambio` | 180 ms, `cubic-bezier(0.2, 0, 0, 1)` | Paneles y pestañas |
| `silueta` | 900 ms, misma curva | Dibujo al terminar |
| `semana` | 1.600 ms, misma curva | Semana cumplida |
| STOP | **0 ms** | Sin animación de entrada ni retardo |

- Solo se animan `transform` y `opacity`. Máximo 1 animación grande a la vez.
- Los números en vivo **no** ruedan ni parpadean: cambian.
- Con `prefers-reduced-motion: reduce`, la silueta y la semana aparecen terminadas, sin desplazamientos. El aviso de conexión no parpadea.
- El ajuste también está en Perfil, porque la tablet es compartida. El criterio de WCAG sobre animación por interacción es AAA ([W3C](https://www.w3.org/WAI/WCAG22/Understanding/animation-from-interactions.html), 2025-09-16) [V]; lo adoptamos igual.

## 7. Mapa mínimo de pantallas

```
Tablet de la casa ─> ¿Quién entrena? ─┐
                                      v
 [Hoy] [Planes] [Amigos] [Perfil] ─> Consola en vivo ─> Resumen ─> Hoy
            │                │
            └ Detalle        └ Historial · Metas y pausa · Avisos · Cinta y límites
```

Son 4 pestañas, 3 pantallas completas y los detalles necesarios. No hay bandeja de avisos, tienda, muro social ni panel de estadísticas.
El historial vive en Perfil porque se consulta menos que el plan de hoy.

## 8. Wireframes

### 8.1 Hoy, teléfono

```
┌──────────────────────────────────┐
│ Viernes 18                 (AN)  │
│                                  │
│ Llevas 2 de 3 días               │
│                                  │
│       /\                         │
│      /  \       /\               │
│ ____/    \_____/  \____. . . . . │
│  L    M    X    J    V    S   D  │
│     Los valles también cuentan   │
│                                  │
│ Racha: 8 semanas     1 comodín   │
│──────────────────────────────────│
│ Hoy te propongo                  │
│ Cuestas suaves                   │
│ 20 min · Caminar                 │
│ ▁▁▂▂▄▄▂▂▅▅▂▂▁▁                   │
│ ┌──────────────────────────────┐ │
│ │           Empezar            │ │
│ └──────────────────────────────┘ │
│  Elegir otro      Hoy descanso   │
│──────────────────────────────────│
│ Juntos: 5 de 8 días              │
│ ████████████░░░░░░░░             │
├──────────────────────────────────┤
│   Hoy    Planes   Amigos  Perfil │
└──────────────────────────────────┘
```

La imagen es esquemática: en la app, el día actual lleva `senal` y los días futuros no tienen pico.
"Hoy descanso" quita la propuesta y el recordatorio de hoy. No gasta nada.

### 8.2 Consola en vivo, Galaxy Tab S6 Lite en horizontal

Lienzo de diseño: **1333 × 800 px CSS** (2000 × 1200 a densidad 1,5, 10,4"). La altura útil debe soportar **690 px** si Chrome muestra sus barras [NV, medir en la tablet].

```
┌───────────────────────────────────────────────────┬────────────────────────┐
│ Anderson · Cuestas 30 · Tramo 4 de 9   ● Conectada│ Velocidad              │
│                                                   │ ┌────┐          ┌────┐ │
│ Tiempo                    Distancia               │ │ −  │   6.5    │ +  │ │
│                                                   │ └────┘   km/h   └────┘ │
│  18:42                     2.31 km                │                        │
│                                                   │ Inclinación            │
│                                                   │ ┌────┐          ┌────┐ │
│ Pulso                     Caminar                 │ │ −  │    5     │ +  │ │
│  128                      1:12 para el cambio     │ └────┘    %     └────┘ │
│                                                   │ ┌────────────────────┐ │
│ Perfil de esfuerzo                                │ │       Pausa        │ │
│               ▄▄▄▄                                │ └────────────────────┘ │
│     ▂▂▂▂▄▄▄▄██████▄▄▄▄  |  ▃▃▃▃▅▅▅▅▂▂▂▂           │ ╔════════════════════╗ │
│ ▁▁▁▁██████████████████  |  ▁▁▁▁▁▁▁▁▁▁▁▁           │ ║        STOP        ║ │
│ Sigue: correr a 8.0 km/h, 2 %                     │ ╚════════════════════╝ │
└───────────────────────────────────────────────────┴────────────────────────┘
```

- Panel derecho fijo de 384 px. STOP ocupa todo su ancho y 112 px de alto.
- Reparto vertical del panel: dos controles de 196, pausa de 72, STOP de 112, separaciones y márgenes: 656 px. **Cabe en 690**.
- Cuatro datos: tiempo, distancia, pulso y fase. Desnivel y kcal pasan al resumen. Sin pulso, ese lugar muestra el ritmo.
- Se muestra la velocidad **leída**. Mientras el cambio se confirma: "6.5 → 7.0".
- Mantener presionado `+` no acelera de forma continua. Cada toque es un paso y los saltos grandes siguen §5.3 del plan.
- Los valores rápidos salen al tocar la cifra. No ocupan sitio permanente.

### 8.3 Consola, iPhone

```
┌──────────────────────────────────┐
│ Cuestas 30 · 4 de 9  ● Conectada │
│                                  │
│ Tiempo                           │
│  18:42                           │
│                                  │
│ Distancia          Pulso         │
│  2.31 km            128          │
│                                  │
│ Caminar · cambia en 1:12         │
│ ▁▁▂▂▄▄▅▅██▅▅|▂▂▄▄▂▂▁▁            │
│                                  │
│ Velocidad          Inclinación   │
│  6.5 km/h           5 %          │
│ ┌──────┐┌──────┐ ┌──────┐┌─────┐ │
│ │  −   ││  +   │ │  −   ││  +  │ │
│ └──────┘└──────┘ └──────┘└─────┘ │
│ ┌──────────────────────────────┐ │
│ │            Pausa             │ │
│ └──────────────────────────────┘ │
│ ╔══════════════════════════════╗ │
│ ║             STOP             ║ │
│ ╚══════════════════════════════╝ │
└──────────────────────────────────┘
```

STOP mide 88 px más el área segura inferior. Con menos de 780 px de alto útil (habitual con las barras del navegador), se oculta
el perfil, la fase pasa a la cabecera y el tiempo baja a 96 px. Esa versión necesita unos 624 px y cabe en 640. La misma composición sirve para el Samsung A56 (6,7", 1080 × 2340). Su ancho CSS
puede rondar 384 px [NV]; se prueba desde 360. En horizontal, los datos van a la izquierda y STOP a la derecha.

### 8.4 Resumen

```
┌──────────────────────────────────┐
│ Cerrar                           │
│ Buen regreso, Anderson           │
│                                  │
│           /\      /\             │
│      /\  /  \    /  \            │
│ ____/  \/    \__/    \______     │
│ Perfil de esfuerzo               │
│                                  │
│  30:04        3.42 km            │
│  Tiempo       Distancia          │
│  86 m         ≈ 214 kcal         │
│  Desnivel     Activas            │
│                                  │
│ Ya son 3 de 3. Semana cumplida.  │
│                                  │
│ ¿Cómo te sentó?                  │
│ [ Bien ] [ Cansancio ] [ Dolor ] │
│ ┌──────────────────────────────┐ │
│ │            Listo             │ │
│ └──────────────────────────────┘ │
│ Guardado en este dispositivo     │
└──────────────────────────────────┘
```

Aparece cuando la banda está detenida. La última línea dice la verdad: "Guardado" o "Guardado en este dispositivo".

### 8.5 Amigos

```
┌──────────────────────────────────┐
│ Esta semana                      │
│ Cierra el domingo a las 23:59    │
│                                  │
│ Juntos: 8 de 8 días. Logrado.    │
│    /\  /\/\    /\                │
│ __/  \/    \__/  \_______        │
│                                  │
│ 1  Anderson      3 de 3     100  │
│ 1  Samy          3 de 3     100  │
│ 3  Luz           2 de 3      77  │
│ –  Teo         Primera semana    │
│ –  Mar            En pausa       │
│                                  │
│ ¿Cómo se cuentan los puntos?     │
│ Invitar                          │
├──────────────────────────────────┤
│   Hoy    Planes   Amigos  Perfil │
└──────────────────────────────────┘
```

Luz, Teo y Mar son nombres de ejemplo. La meta es 8 porque solo cuentan tres personas con N = 3: 0,80 × 9, hacia arriba.

### 8.6 Planes

```
┌──────────────────────────────────┐
│ Planes                  Importar │
│ [10-20 min] [Caminar] [Correr]   │
│                                  │
│ Sigues con                       │
│ De cero a 5K                     │
│ Semana 2 · sesión 1              │
│ ▁▁▅▅▁▁▅▅▁▁▅▅▁▁         Continuar │
│──────────────────────────────────│
│ Cuestas suaves          20 min   │
│ Caminar · hasta 5.5 km/h y 6 %   │
│ ▁▁▂▂▄▄▂▂▅▅▂▂▁▁                   │
│──────────────────────────────────│
│ Intervalos 60/60        24 min   │
│ Correr · hasta 9 km/h y 1 %      │
│ ▁▁▆▁▆▁▆▁▆▁▆▁▆▁▁                  │
├──────────────────────────────────┤
│   Hoy    Planes   Amigos  Perfil │
└──────────────────────────────────┘
```

Cada plan muestra lo que importa antes de subirse: duración, velocidad máxima, inclinación máxima y forma.

### 8.7 Perfil

```
┌──────────────────────────────────┐
│ Anderson                         │
│ 21 semanas cumplidas             │
│ Mejor racha: 14                  │
│──────────────────────────────────│
│ Historial                      > │
│ Mi meta        3 días · 60 min > │
│ Pausar mi racha                > │
│ Recordatorio   L, X, V · 19:30 > │
│ Mis límites    9 km/h · 8 %    > │
│ Cinta y pulso                  > │
│ Privacidad     En la tabla     > │
│ Pantalla       Automática      > │
│──────────────────────────────────│
│ Cerrar sesión                    │
├──────────────────────────────────┤
│   Hoy    Planes   Amigos  Perfil │
└──────────────────────────────────┘
```

En tablet, las pestañas pasan a una barra lateral de 96 px y Hoy usa dos columnas: semana a la izquierda, plan a la derecha.
"¿Quién entrena?" son caras de 160 px como mínimo con el nombre debajo, sin puntos ni rachas a la vista de las visitas.

## 9. Estados y textos

### 9.1 Vacíos

| Lugar | Texto | Acción |
|---|---|---|
| Hoy, primer uso | "Tu primera cumbre puede ser de 10 minutos." | Empezar suave |
| Historial | "Aquí quedarán tus recorridos." | Ver planes |
| Amigos, sin grupo | "Entrenar en compañía es opcional. Aquí verás a tu gente." | Invitar |
| Planes, filtro sin resultados | "No hay planes con esos filtros." | Quitar filtros |
| Pulso | "Sin pulso. Tu entreno se registra igual." | Conectar pulso |
| Semana sin sesiones | "La semana está abierta." | Ver el plan de hoy |

### 9.2 Cargando

- Menos de 300 ms: no se muestra nada. Después, formas fijas del tamaño real, sin brillo en movimiento.
- Más de 5 s: "Está tardando más de lo normal." y botón "Reintentar".
- Si hay datos guardados, se muestran al instante con "Actualizado a las 18:40".
- "Buscando la cinta…" → "Conectando…" → "Leyendo velocidad…" → "Conectada". Nunca "Conectada" sin una lectura real.

### 9.3 Conexión y errores

| Situación | Texto | Comportamiento |
|---|---|---|
| Sin servidor, en reposo | "Sin conexión con la casa. Puedes ver lo guardado." | Banda superior; no tapa |
| Sin servidor, entrenando en el controlador | "Seguimos sin conexión. Tu entreno se guarda aquí." | Consola y STOP por BLE siguen activos |
| **Cinta desconectada con la banda en marcha** | "**Perdimos la cinta.** Usa el botón de parar de la máquina o la llave de seguridad." | Pantalla completa. Al volver no se envía velocidad |
| Cinta no encontrada | "No vemos la cinta. Enciéndela y cierra FitShow." | Buscar otra vez |
| Cinta ocupada | "Otro dispositivo está usando la cinta." | Ver en vivo |
| Permiso de Bluetooth negado | "El navegador no tiene permiso para usar Bluetooth." | Cómo activarlo |
| Navegador sin Bluetooth | "Este navegador no puede manejar la cinta. En iPhone, ábrela en Bluefy." | Abrir en Bluefy |
| Cambio no confirmado | "La cinta no confirmó el cambio. Sigue a 6.5 km/h." | Reintentar |
| **STOP sin confirmar en 2 s** | "**No pudimos confirmar la parada.** Usa el botón de la máquina o la llave." | Pantalla completa, `role="alert"` |
| Espectador sin conexión | "Desde aquí no podemos parar la cinta. Usa el botón de la máquina." | STOP conserva su lugar, pero no finge funcionar |
| Error al guardar | "Tu entreno está a salvo en este dispositivo. Lo subiremos después." | Reintento automático |
| Sesión vencida | "Vuelve a entrar para guardar en tu cuenta." | Nunca interrumpe un entreno |
| Avisos bloqueados | "Los avisos están apagados en los ajustes del teléfono." | Cómo activarlos |
| iPhone sin añadir a inicio | "Para recibir avisos, añade esta web a tu pantalla de inicio." | Ver cómo |
| Error desconocido | "Algo falló y no fue por ti. Código: A12." | Reintentar |

## 10. STOP siempre visible

1. Es un componente global, montado fuera del navegador de pantallas. Si hay sesión activa, está en **todas** las pantallas.
2. Fuera de la consola aparece una barra fija de 88 px sobre las pestañas: "En marcha · 6.5 km/h" y STOP.
3. Nada lo tapa: ni diálogos, ni teclado, ni avisos. En la pantalla de desconexión se reemplaza por la instrucción física.
4. Actúa **al presionar**, sin confirmar ni mantener. Aceptamos paradas accidentales; un retraso es peor.
5. Estados: "STOP" → "Deteniendo…" → "Banda detenida". El último solo sale al leer velocidad cero.
6. Tiene prioridad en la cola de comandos. Repetir el toque es seguro.
7. Atajo de teclado: `Espacio` detiene mientras la consola está abierta. `Escape` no hace nada crítico.
8. No depende del color: palabra, forma, borde y posición fija.
9. **El STOP de la app no es una parada de emergencia certificada.** La llave física va siempre puesta.

## 11. Legibilidad a un metro

Altura angular calculada para Archivo, cuya mayúscula mide 0,686 del cuerpo, a un metro:

| Texto | Tab S6 Lite | iPhone 6,1" | Samsung A56* |
|---:|---:|---:|---:|
| 160 px | 64′ | 63′ | 70′ |
| 112 px | 45′ | 44′ | 49′ |
| 96 px | 38′ | 38′ | 42′ |
| 64 px | 26′ | 25′ | 28′ |
| 56 px | 22′ | 22′ | 25′ |
| 32 px | 13′ | 13′ | 14′ |

*Si su ancho CSS es 384 px.

- La referencia habitual es 20 a 22 minutos de arco ([capítulo de Taylor & Francis](https://www.taylorfrancis.com/books/e/9781315098128/chapters/10.1201/b22361-52)) [S].
- En la cinta, leer mejora con letra más grande y más interlineado ([Kwon et al., Human Factors](https://doi.org/10.1177/0018720813485089), 2013, 15 personas) [V].
- Regla [P]: lo que se lee **corriendo** tiene 64 px o más en teléfono y 96 o más en tablet.
- Los rótulos de 24 a 32 px **no** alcanzan esa regla a un metro. Se aprenden por posición, y por eso nunca cambian de lugar. A 60 cm, 32 px sube a 21′.
- Todo cambio de plan se dice también con voz y pitido.
- Prueba: 3 personas, a 1 m y a su velocidad habitual. Deben decir tiempo, distancia y velocidad sin error en 1 s por dato. Se hace con otra persona junto a la cinta.

## 12. Accesibilidad

- Objetivo: **WCAG 2.2 AA**. Su mínimo táctil es 24 × 24 px ([W3C](https://www.w3.org/WAI/WCAG22/Understanding/target-size-minimum.html)) [V]; el nuestro es 48 o más.
- Texto al 200 % sin pérdida en las pantallas normales. En la consola, al agrandar, se quita el perfil antes que un dato o un botón.
- Foco visible de 3 px. Orden de lectura: estado, datos, controles, STOP. STOP se alcanza también con un atajo.
- La silueta tiene descripción: "30 minutos, 9 tramos, esfuerzo máximo en el minuto 18".
- Los números en vivo **no** se anuncian cada segundo. Se anuncian cambios de fase, pausa y conexión con `role="status"`; peligro y fallo de STOP con `role="alert"`, reservado para lo urgente ([MDN](https://developer.mozilla.org/docs/Web/Accessibility/ARIA/Reference/Roles/alert_role)) [S].
- Voz, sonido y movimiento se apagan por separado. Nada parpadea más de tres veces por segundo.
- Lenguaje por nombre o "la persona"; nunca se deduce el género.
- Pruebas manuales: TalkBack en el A56, VoiceOver en iPhone, zoom, alto contraste y simulación de daltonismo.

## 13. Presupuesto de rendimiento

La **Tab S6 Lite es el equipo que manda**: gama media y 4 GB de RAM en la versión revisada ([Laptop Mag](https://www.laptopmag.com/reviews/samsung-galaxy-tab-s6-lite)) [S].
Hay versiones de 2020, 2022 y 2024; falta anotar cuál es la de la casa.

| Medida, en la tablet real | Límite |
|---|---|
| JavaScript inicial comprimido | 500 KB; objetivo 420 |
| JavaScript de cada ruta adicional | 80 KB |
| Fuentes | 35 KB, 2 archivos |
| Imágenes en Hoy y consola | 0; las siluetas son SVG |
| LCP, primera visita | 2,5 s o menos |
| Segunda visita desde caché | 1,5 s o menos |
| INP | 200 ms o menos |
| CLS | 0,1 o menos |
| Respuesta visual al tocar | 100 ms o menos |
| Envío de STOP al BLE desde el toque | 50 ms o menos en la app, sin contar la máquina |
| Tareas largas durante la consola | Ninguna de más de 50 ms |
| Memoria tras 60 min | Crecimiento menor de 30 MB |

LCP, INP y CLS son los umbrales "buenos" de [web.dev](https://web.dev/articles/defining-core-web-vitals-thresholds) [S]. Los demás son metas propias [P].
Un proyecto vacío de Expo Router con SDK 49 ya pesaba casi 400 KB comprimido ([Theodo](https://blog.theodo.com/2023/12/expo-router-visualizing-bundle-size), 2023-12) [S].
**Hay que medir el SDK 55 vacío en la Ola 1** y ajustar el límite si hace falta.

**Cómo cumplirlo**
1. Rutas asíncronas activadas a mano: hasta el SDK 57 no vienen por defecto ([Expo](https://docs.expo.dev/router/web/async-routes)) [S]. La consola y STOP van **precargados** antes de empezar.
2. Revisar el paquete con [Expo Atlas](https://docs.expo.dev/guides/web-performance), act. 2026-11-02 [V], en cada ola.
3. Sin `backdrop-filter`, `blur`, sombras, Lottie, vídeo ni librería de gráficos. Una silueta es un `path` de 120 puntos como máximo.
4. Datos en vivo a 1 Hz. Solo se redibuja la cifra que cambió. El avance mueve una línea con `transform`; no recalcula la silueta.
5. Las muestras se guardan en IndexedDB cada 5 s y no se acumulan en el estado de React.
6. El service worker guarda la interfaz, los planes y las fuentes. Nunca comandos, estado de la cinta ni respuestas de control.
7. Una versión nueva **no** se activa durante una sesión.
8. El bloqueo de pantalla activa funciona en webs de inicio desde iOS 18.4 ([Apple](https://developer.apple.com/documentation/safari-release-notes/safari-18_4-release-notes)) [S]. En Bluefy hay que probarlo.

## 14. Criterios de aceptación

| # | Criterio |
|---|---|
| CM1 | Con N = 3, entrenar 3 o 7 días da la misma racha y, con M cumplida, los mismos 100 puntos |
| CM2 | Bajar N un miércoles no cambia la tabla de esa semana |
| CM3 | Una sesión de domingo 23:50 a lunes 00:20 cuenta completa para el domingo |
| CM4 | Una pausa registrada 5 días tarde recupera la racha y devuelve el comodín |
| CM5 | Dos personas con 100 comparten el lugar 1 y la siguiente aparece en el 3 |
| CM6 | Ningún recordatorio sale en pausa, con la semana cumplida o tras entrenar ese día |
| CM7 | Un iPhone con la web en inicio recibe un aviso con la web cerrada |
| CD1 | STOP se ve sin desplazarse en 1333 × 690, 360 × 640 y con texto al 200 % |
| CD2 | Las pruebas automáticas verifican los pares de color de §6.1 |
| CD3 | Una sesión simulada de 60 min en la Tab S6 Lite cumple §13 |
| CD4 | Con movimiento reducido no hay desplazamientos ni dibujo progresivo |
| CD5 | Cada texto de §9.3 se puede provocar desde el simulador |

## 15. Decisiones abiertas

| # | Pregunta | Recomendación |
|---|---|---|
| A1 | ¿Reemplazar los 3 anillos por la cordillera? Afecta R4 y CA11 | Sí. Si se extrañan, conservar uno |
| A2 | ¿Reemplazar los 4.200 puntos por una semana de 0 a 100? Afecta CA12 | Sí |
| A3 | ¿Puede la tabla ser demasiado suave? | Probar 8 semanas. Si falta emoción, añadir D3, no puntos por exceso |
| A4 | ¿Máximo de 5 días por semana? Puede quedarse corto para quien camina suave a diario | Mantener 5 como meta; caminar más sigue permitido |
| A5 | ¿Las sesiones manuales o al aire libre cuentan en la tabla? | Solo para la racha, por ahora |
| A6 | ¿Cómo entran más de 6 personas sin pagar Tailscale? | Probar uso compartido antes de invitar |
| A7 | ¿STOP al presionar o al soltar? | Al presionar |
| A8 | ¿Zona horaria del grupo? | Resolver D5 del plan antes de programar rachas |
| A9 | ¿Nombre visible de la app? | Pendiente (D8). "Altimetría" es la dirección visual, no el nombre |

## 16. Lo que no pudimos verificar

- Comportamiento de Bluefy con avisos, sesión iniciada y bloqueo de pantalla.
- Ancho CSS real del A56 y altura útil de Chrome en la Tab S6 Lite.
- Peso base de Expo SDK 55 en web.
- Entrega puntual de avisos en el A56 con ahorro de batería.
- Si la Centurfit envía pasos.
- Texto completo de varios estudios marcados [S], y el efecto de las misiones de Duolingo.
- Eficacia de nuestra combinación exacta de reglas. Ningún estudio la ha probado.
