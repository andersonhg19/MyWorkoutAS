# Reloj y cinta juntos

## Camino principal (2026-12-16): empezar en el reloj, la cinta obedece

Sin Atajo compartido, sin ntfy y sin iOS 27. Funciona desde iOS 17, que permite poner acciones dentro de la automatización.

```
Apple Watch: "Caminata en interior" ─> iPhone: automatización "Entreno del Apple Watch · Empieza"
   ─> acción "Obtener contenido de URL" (GET) a <enlace propio>/inicio ─> servidor marca la hora
   ─> la web abierta con la cinta conectada lo ve en ≤ 3 s ─> arranca la banda con el plan de Hoy
Al terminar en el reloj ─> automatización "Termina" ─> <enlace propio>/fin ─> la banda para y se guarda
```

- `inicio` y `fin` aceptan GET además de POST: la acción hace GET por defecto y la persona solo pega el enlace. Es la única excepción a "todo POST" y la prueba de seguridad la fija.
- El enlace lleva un token secreto; el servidor solo guarda su huella. Renovarlo invalida el anterior.
- La pantalla Perfil → Mi reloj guía los 5 pasos con botones para copiar cada enlace y comprueba en vivo: espera el aviso de inicio y luego el de fin.
- Requisitos: Tailscale activo en el iPhone ("VPN On Demand"), "Ejecutar inmediatamente" en ambas automatizaciones y la web abierta en la tablet o el iPhone.
- Apple documenta el disparador "Entreno del Apple Watch" (empieza, termina o ambos, por tipo de entreno) como automatización que puede correr sin confirmación.
- Riesgo conocido: hay reportes de que el disparador deja de funcionar tras migrar de iPhone; se arregla borrando y creando la automatización.

Por qué no un Atajo prearmado: los archivos de Atajos deben ir firmados. Firmar exige una Mac con iCloud o extraer llaves con jailbreak (`shortcut-sign`); ninguna opción sirve aquí.

## Camino avanzado: la tablet arranca el reloj


> Investigación del 2026-12-15. Regla de lectura: **confirmado** = hay fuente; **probable** = cada pieza tiene fuente, pero no la cadena completa.

## Conclusión

1. **Arrancar sin tocar el reloj: probable y gratis con iOS 27.** Atajos estrenó el disparador *"Cuando recibo una notificación"*.
   La tablet avisa al servidor, el servidor manda una notificación y el iPhone ejecuta "Iniciar entrenamiento" en el reloj.
2. **Terminar sin tocar nada: no encontramos forma.** Apple no ofrece una acción de fin. Queda un gesto en el reloj.
   No daña los datos: el servidor recorta el pulso con las horas reales de la cinta.
3. El Series 7 se queda en watchOS 26, pero [sigue funcionando con un iPhone en iOS 27](https://www.macrumors.com/2026/06/19/no-watchos-27-apple-watch-still-works-ios-27/).
4. Si una persona no tiene reloj, no se envía nada: solo se avisa a quien vinculó el suyo (`mwas_canal`).

## La cadena

```
Tablet: "Empezar" ─> servidor: ¿quién entrena?, ¿tiene reloj? ─> notificación (ntfy) al iPhone de ESA persona
   ─> Atajos (iOS 27): "Iniciar entrenamiento: Caminata en interior" ─> reloj grabando
   ─> el Atajo avisa al servidor "iniciado" ─> la tablet muestra "Reloj grabando"
Al acabar: aviso "Termina en el reloj" ─> Atajo "Entreno termina" ─> pulso al servidor
```

Si en 10 s no llega "iniciado", la tablet dice "Inícialo en el reloj". No se reenvía solo: podría crear dos entrenos.

## Opciones, de mejor a peor

| Método | Estado | Nota |
|---|---|---|
| Notificación de ntfy o Home Assistant → Atajo (iOS 27) | Disparo [confirmado con Home Assistant](https://www.howtogeek.com/how-i-use-home-assistant-control-iphone-mac-notification-trick/); con ntfy [lo reporta un usuario](https://github.com/binwiederhier/ntfy/issues/1745); con "Iniciar entrenamiento", probable | Hay [reportes de disparos perdidos](https://developer.apple.com/forums/thread/852334) en 27.0.1. Filtrar por **mensaje**, no por título |
| Correo recibido → Atajo | Disparador [confirmado](https://support.apple.com/guide/shortcuts/add-automations-apdfbdbd7123/10.0/ios/27) | Sirve sin iOS 27. Puede tardar minutos |
| Sticker NFC en la cinta | Confirmado | Un gesto con el iPhone |
| Atajo en el propio reloj | [Confirmado](https://www.howtogeek.com/useful-shortcuts-to-run-on-your-apple-watch/) | 1 o 2 toques |
| Pushcut Automation Server | [No sirve](https://pushcut.io/help/automation_server) | Exige la app en pantalla |
| App propia con AltStore o SideStore | No recomendable | Sin soporte fiable para app de reloj ni HealthKit |

Nadie lo ha resuelto del todo: Zwift pide iniciar el reloj aparte y GymKit exige una cinta compatible.

## Cómo queda para cualquier persona

La meta es que nadie arme un Atajo a mano. Alguien lo crea **una vez**, lo comparte por enlace de iCloud y ese enlace va en `ATAJO_URL`.

1. En la web: Perfil → Mi reloj y mis avisos → **Vincular mi reloj**. Crea un canal privado y un enlace propio de esa persona.
2. Instala ntfy y se suscribe a su canal.
3. Toca **Añadir el Atajo**. Al importarlo, iOS pide el enlace propio.
4. **Probar ahora**: la web manda un aviso y espera la respuesta del Atajo. Dice si quedó listo o qué paso falta.

| Pieza | Estado |
|---|---|
| Compartir un Atajo por enlace, con preguntas al importar | Confirmado por Apple |
| Servidor, canal privado, comprobación y pantalla | Hecho y probado sin un iPhone |
| Que la automatización viaje dentro del Atajo compartido (iOS 27) | **Sin confirmar**: lo afirma un tercero |
| Activarla y permitir que corra sin preguntar | iOS lo exige a cada persona, una vez |
| Arrancar el reloj desde una web sin Atajo ni app nativa | No encontramos forma |

El Atajo tiene tres pasos: filtrar el aviso (`MWAS-CAMINAR` o `MWAS-CORRER`), **Iniciar entrenamiento** y un `POST` a `<enlace propio>/inicio`.
Opcional, al terminar: `POST <enlace propio>/pulso` en texto plano, con una línea `fecha ISO,latidos` por muestra.

El canal es una contraseña. El mensaje no lleva nombre ni datos de salud. Del enlace, el servidor solo guarda la huella.

## Pruebas, en este orden

| # | Prueba | Si falla |
|---|---|---|
| R1 | Atajo con solo "Iniciar entrenamiento", ejecutado a mano con el reloj puesto: ¿arranca el reloj? | Se descartan notificación, correo y NFC; queda el Atajo en el reloj |
| R2 | Igual, con disparador "Hora del día" y el iPhone bloqueado | Hay que tener el iPhone desbloqueado |
| R3 | `curl -d "MWAS-CAMINAR" https://ntfy.sh/<tema>` con el iPhone bloqueado, 10 veces | Con menos de 9 aciertos, usar NFC |
| R4 | "Oye Siri, termina el entrenamiento" en el reloj | Terminar con el gesto |
| R5 | Terminar un entreno de 2 min y ver si el Atajo lee el pulso, bloqueado y desbloqueado | Botón "Traer mi pulso" |
