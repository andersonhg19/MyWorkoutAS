# MyWorkoutAS

Web para manejar una caminadora Bluetooth desde el navegador: velocidad, inclinación, entrenos guiados y resumen.
Gratis, sin suscripciones y sin instalar una app propia. Proyecto personal y familiar.

Funciona con caminadoras **FTMS** (el estándar) y con módulos **FitShow**.

| Dispositivo | Navegador |
|---|---|
| Android y computador | Chrome |
| iPhone | Bluefy (Safari no permite Bluetooth en la web) |

## Seguridad

El STOP de la app **no es una parada de emergencia**. Usa siempre la llave de seguridad y ten a mano el botón de la máquina.
Esto no es consejo médico.

## Qué hace

- Maneja la cinta: velocidad, inclinación, pausa y STOP, con entrenos guiados por tramos. Avisa vibrando para no quitarle el sonido a tu música; la voz se enciende aparte.
- 20 planes de caminar y correr y 24 entrenos sueltos, que se ajustan a edad, peso, altura, ritmo, nivel, límites y salud declarada.
- Metas del día en anillos (minutos, calorías, pasos y distancia), con valores de partida que se editan. Cerrarlos hace contar el día.
- Racha por días con descansos: se toca y sale el calendario; cada medalla da un protector que la salva. Pausa, reto del grupo y una tabla en la que cada quien compite contra su propia meta.
- Varias personas en la misma tablet: "¿Quién entrena?".
- Funciona sin conexión: el entreno se guarda en el dispositivo y sube después, sin duplicarse.
- Ayuno con un solo botón según el momento, hora exacta de inicio y fin, calendario del mes y racha.
- Cinco colores para elegir en el perfil: verde lima, azul, morado, rojo y rosado.
- Peso, medidas, fotos, ciclo, fuerza y medallas. En español y en inglés.
- Tus datos son tuyos: descárgalos completos o borra la cuenta desde el perfil.
- Importa entrenos de Zwift (`.zwo`), QZ (`.xml`) y el formato propio (`.json`).
- Avisos al teléfono con [ntfy](https://ntfy.sh) y arranque del Apple Watch mediante un Atajo ([estado](documentación/reloj-automatico.md)).

## Arquitectura

| Pieza | Puerto local | Función |
|---|---|---|
| `frontend` | 3150 | Web (Expo + React Native Web) |
| `gateway-service` | 8961 | Única entrada a la API |
| `auth-service` | interno | Cuentas, roles, administración, auditoría e idiomas |
| `entreno-service` | interno | Perfil, entrenos, racha, grupo, reloj y recordatorios |
| `discovery-service` | interno | Registro de servicios (Eureka) |
| PostgreSQL 14 | 5444 | Bases `auth_db` y `entreno_db` |

La API es toda `POST /…/v1/…` y responde `{ correct, message, errorCode, object }`. Contratos en `documentación/api`.

## Ponerla a andar

```bash
cp .env.ejemplo .env      # completa las claves: las instrucciones están dentro
docker compose up -d --build
```

Abre `http://localhost:3150`. Para usarla desde otros equipos hace falta HTTPS (Bluetooth lo exige). Con Tailscale:

```bash
tailscale serve --bg --https=7060 http://127.0.0.1:3150
tailscale serve --bg --https=7061 http://127.0.0.1:8961
```

La web busca la API en el mismo nombre de equipo, puerto 7061. Para otro destino, compila con `EXPO_PUBLIC_API_URL`.

## Desarrollo

```bash
cd frontend && npm ci && npm run web   # "Probar sin cinta" usa el simulador
npm run qa                             # lint, formato, tipos y pruebas
cd ../backend && mvn clean verify      # necesita Docker: las pruebas usan un PostgreSQL de verdad
```

## Documentos

- [Plan maestro](documentación/plan-maestro.md) y [bitácora](seguimiento/bitacora.md)
- [Motivación y diseño](documentación/motivacion-y-diseno.md)
- [Reloj automático](documentación/reloj-automatico.md)
- [Investigación inicial](documentación/investigacion-inicial.md)

Créditos de código y protocolos en [NOTICIAS.md](NOTICIAS.md).
