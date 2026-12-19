# Ayuno y comidas: "Voy a comer" y "Terminé de comer"

Dos botones independientes. Ninguno depende del otro: se puede marcar uno solo, los dos, o ninguno.

- **Voy a comer**: empiezo a comer ahora (o hace un rato). Si estaba ayunando, el ayuno termina en ese momento.
- **Terminé de comer**: acabé de comer. Desde ese momento empieza un ayuno nuevo, solo. Si vuelvo a comer, se corta
  y empieza otra vez cuando termine.

Así la app sabe cuánto duró cada comida, cuánto duró cada ayuno y cuál es la ventana de comida del día, sin tener que
darle a "empezar ayuno".

## Reglas

| Regla | Valor | Por qué |
|---|---|---|
| Comida abierta sin "Terminé" | a las **2 h** se cierra sola, con fin **1 h** después de "Voy a comer" | Nadie come 2 h seguidas; si se olvidó, 1 h es una estimación razonable. Queda marcada como "cerrada sola" y se puede corregir. |
| Ayuno que empezó solo (tras comer) y se corta pronto | si dura menos de **la mitad de la meta** (mínimo 1 h), no se guarda: es una pausa dentro de la ventana | Entre el almuerzo y la merienda no hay un "ayuno de 3 h" que ensucie el historial. |
| Ayuno empezado a mano | menos de **1 h** no se guarda (toque por error) | Igual que antes. |
| Meta del ayuno automático | la del horario; si no hay, la del último ayuno; si no, 16 h | La persona ya la eligió. |
| Comida más larga | **6 h** | Evita fechas absurdas. |
| Hacia atrás | "Voy a comer" y "Terminé" hasta **12 h**; comidas olvidadas hasta **7 días** | Corregir olvidos sin reescribir la historia. |
| Bebida sin calorías | se anota, **nunca** corta el ayuno | Agua, café o té solos no rompen el ayuno. |
| Ayuno de más de 72 h | se cierra solo a las 72 h | Igual que antes: más allá, con un médico. |

Todo esto lo decide el **servidor** (no el teléfono), así el teléfono y la tablet ven siempre lo mismo. El cierre
automático de las 2 h se aplica cada vez que alguno de los dos consulta o marca algo.

## Escenarios

| # | Situación | Qué hace la app |
|---|---|---|
| 1 | Ayunando, toca **Voy a comer** | Termina el ayuno ahora (o a la hora elegida) y abre la comida. |
| 2 | Comiendo, toca **Terminé de comer** | Cierra la comida (se ve cuánto tardó) y empieza un ayuno nuevo desde ahí. |
| 3 | Comiendo y **no** marca Terminé | A las 2 h de empezar, la comida se cierra sola a la hora 1 y el ayuno cuenta desde esa hora 1. La pantalla avisa antes: "si no lo marcas, a las 14:05 la cierro como terminada a las 13:05". |
| 4 | No marcó "Voy a comer" y toca **Terminé** (ayunando) | Pregunta, opcional, cuándo empezó (hace 15, 30 o 60 min; "no sé" = ahora). El ayuno termina cuando empezó a comer, se guarda la comida y empieza el ayuno nuevo. |
| 5 | Sin ayuno ni comida abierta, toca **Terminé** | Guarda la comida y empieza el ayuno desde ahí. |
| 6 | Sin ayuno, toca **Voy a comer** | Abre la comida; no hay ayuno que terminar. |
| 7 | Comiendo, intenta **Voy a comer** otra vez | No se puede: el botón que se ve es "Terminé de comer". El servidor también lo rechaza. |
| 8 | Come varias veces en la ventana (desayuno, almuerzo, merienda) | Cada "Terminé" empieza un ayuno; cada "Voy a comer" lo corta. Los cortos (menos de la mitad de la meta) no se guardan: son pausas. El ayuno largo de la noche sí. |
| 9 | Se equivocó al tocar **Voy a comer** | "Me equivoqué, no comí": borra la comida y el ayuno vuelve tal como estaba (misma hora de inicio). |
| 10 | Se equivocó al tocar **Terminé** | "Deshacer": la comida vuelve a estar abierta (o se borra si no tenía "Voy a comer") y se quita el ayuno que había empezado. |
| 11 | La comida duró más de lo que se marcó / se cerró sola mal | Se corrige la hora de inicio y fin de esa comida. Si es la última, el ayuno en marcha se mueve con ella. |
| 12 | Olvidó marcar una comida de ayer | "Anotar una comida que no marqué": inicio y fin. Si cae dentro del ayuno en marcha, ese ayuno se corta y vuelve a empezar al terminar esa comida. Si cae dentro de un ayuno ya guardado, se rechaza: primero hay que corregir ese ayuno. |
| 13 | Toma agua, café o té solo | "Tomé algo sin calorías": queda anotado y el ayuno sigue. |
| 14 | Marca con hora en el futuro, o un "Terminé" antes de su "Voy a comer" | Se rechaza con un mensaje claro. |
| 15 | Teléfono y tablet a la vez | El servidor manda: si uno ya abrió la comida, el otro ve "Comiendo" al refrescar; un segundo "Voy a comer" se rechaza. |
| 16 | Empezar un ayuno a mano mientras come | No se ofrece: primero "Terminé de comer" (que ya empieza el ayuno). |
| 17 | Borra una comida ya cerrada | Se borra solo la comida; el ayuno que vino después sigue (si no comió, el ayuno es real). |
| 18 | Ayuno que llega a 72 h | Se cierra solo a las 72 h, como antes. |
