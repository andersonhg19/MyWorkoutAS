# Mac para compilar la app nativa

`preparar.sh` deja una Mac lista para que la app de iPhone y reloj se compile e instale a distancia.
Lo corre una sola vez la dueña de la Mac, pegando en Terminal:

```bash
curl -fsSL https://raw.githubusercontent.com/andersonhg19/MyWorkoutAS/main/herramientas/mac/preparar.sh -o /tmp/preparar.sh && bash /tmp/preparar.sh
```

Se descarga a un archivo y luego se corre (no `curl | bash`) porque el script hace preguntas por teclado.

| Paso | Qué hace | Por qué |
|---|---|---|
| 0 | Exige chip Apple y macOS 26.6+ | Xcode 27 (el de iOS 27) no corre en Intel ni en macOS anteriores |
| 1 | Usuario `myworkoutas`, estándar (no administrador) | Aísla todo del usuario de la dueña |
| 2 | SSH solo a ese usuario, solo con llave (`000-myworkoutas.conf` antes del `100-macos.conf` de Apple) | Nadie entra con clave |
| 3 | Tailscale, aprobado con un QR | La Mac se alcanza sin abrir puertos del router |
| 4 | `pmset repeat wakeorpoweron` a las 3:30 y Xcode listo | La firma gratuita dura 7 días: se renueva de madrugada |

`bash /tmp/preparar.sh --deshacer` quita el usuario, la regla de SSH, el despertar programado y la sesión de Tailscale.
La llave pública que trae es la del equipo de la casa; la privada nunca sale de ese equipo.
